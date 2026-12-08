import json
import random
import time
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from uuid import uuid4

from app.schemas.department_tests import (
    Difficulty,
    PublicTestQuestion,
    TestAttemptResponse,
    TestDepartmentSummary,
    TestQuestion,
    TestQuestionResult,
    TestResultResponse,
    TestStartRequest,
    TestSubmitRequest,
    TestTopicSummary,
    TopicPerformance,
)
from app.services.aws_content import get_aws_topics
from app.services.azure_admin_content import get_admin_topics
from app.services.linux_content import get_topics

CONTENT_PATH = Path(__file__).resolve().parents[1] / "content" / "department_mcqs.json"
DEPARTMENT_NAMES = {"linux": "Linux Administration", "aws": "AWS Cloud", "azure": "Microsoft Azure Administration"}
DEPARTMENT_DESCRIPTIONS = {
    "linux": "Check practical command-line and systems administration knowledge.",
    "aws": "Test core AWS identity, compute, networking, storage, and database concepts.",
    "azure": "Assess Azure administration and operations. AZ-900 certification practice stays separate.",
}

# Attempt state is intentionally held server-side. Question keys are never serialized
# in a start response and are only included in a result after the attempt is submitted.
_attempts: dict[str, dict[str, object]] = {}


@lru_cache(maxsize=1)
def get_test_questions() -> dict[str, tuple[TestQuestion, ...]]:
    with CONTENT_PATH.open(encoding="utf-8") as source:
        raw: dict[str, list[dict[str, object]]] = json.load(source)
    if set(raw) != set(DEPARTMENT_NAMES):
        raise ValueError("MCQ content must include Linux, AWS, and Azure departments")
    bank: dict[str, tuple[TestQuestion, ...]] = {}
    for department, records in raw.items():
        questions = tuple(TestQuestion.model_validate(record) for record in records)
        if not questions or len({question.id for question in questions}) != len(questions):
            raise ValueError(f"{department} MCQ IDs must be unique and content cannot be empty")
        topic_records = {"linux": get_topics, "aws": get_aws_topics, "azure": get_admin_topics}[department]()
        topic_names = {topic.id: topic.name for topic in topic_records}
        if any(question.topic_id not in topic_names or question.topic != topic_names.get(question.topic_id) for question in questions):
            raise ValueError(f"{department} MCQs must reference existing department topics")
        bank[department] = questions
    return bank


def _difficulty_counts(questions: tuple[TestQuestion, ...] | list[TestQuestion]) -> dict[Difficulty, int]:
    return {level: sum(question.difficulty == level for question in questions) for level in ("easy", "medium", "hard")}


def list_departments() -> list[TestDepartmentSummary]:
    summaries: list[TestDepartmentSummary] = []
    bank = get_test_questions()
    for department in ("linux", "aws", "azure"):
        questions = bank[department]
        topic_groups: dict[str, list[TestQuestion]] = {}
        for question in questions:
            topic_groups.setdefault(question.topic_id, []).append(question)
        topics = [
            TestTopicSummary(id=topic_id, name=group[0].topic, question_count=len(group), difficulty_counts=_difficulty_counts(group))
            for topic_id, group in topic_groups.items()
        ]
        summaries.append(TestDepartmentSummary(
            id=department, name=DEPARTMENT_NAMES[department], description=DEPARTMENT_DESCRIPTIONS[department],
            question_count=len(questions), topic_count=len(topics), topics=topics,
            difficulty_counts=_difficulty_counts(questions),
        ))
    return summaries


def start_test(configuration: TestStartRequest) -> TestAttemptResponse:
    bank = get_test_questions()[configuration.department]
    available = [question for question in bank if (configuration.topic_id is None or question.topic_id == configuration.topic_id) and (configuration.difficulty == "mixed" or question.difficulty == configuration.difficulty)]
    if configuration.topic_id and not any(question.topic_id == configuration.topic_id for question in bank):
        raise ValueError("Selected topic is not available for this department")
    if not available:
        raise ValueError("No questions match this test configuration")
    if configuration.question_count > len(available):
        raise ValueError(f"Only {len(available)} questions are available for this configuration")

    selected = random.SystemRandom().sample(available, configuration.question_count)
    attempt_id = uuid4().hex
    started_at = datetime.now(timezone.utc)
    record: dict[str, object] = {
        "id": attempt_id,
        "department": configuration.department,
        "question_ids": [question.id for question in selected],
        "started_at": started_at,
        "started_monotonic": time.monotonic(),
        "time_limit_minutes": configuration.time_limit_minutes,
        "status": "in_progress",
        "result": None,
    }
    _attempts[attempt_id] = record
    return _public_attempt(record, selected)


def _public_question(question: TestQuestion) -> PublicTestQuestion:
    return PublicTestQuestion(
        id=question.id, topic_id=question.topic_id, topic=question.topic,
        difficulty=question.difficulty, question=question.question, options=question.options,
    )


def _public_attempt(record: dict[str, object], questions: list[TestQuestion] | tuple[TestQuestion, ...]) -> TestAttemptResponse:
    started_monotonic = record["started_monotonic"]
    duration = record["time_limit_minutes"]
    remaining = max(0, int(duration * 60 - (time.monotonic() - started_monotonic))) if isinstance(duration, int) else None
    department = str(record["department"])
    return TestAttemptResponse(
        id=str(record["id"]), department=department, department_name=DEPARTMENT_NAMES[department],
        question_count=len(questions), started_at=record["started_at"], time_limit_minutes=duration,
        remaining_seconds=remaining, status=record["status"], questions=[_public_question(question) for question in questions],
    )


def get_attempt(attempt_id: str) -> TestAttemptResponse | None:
    record = _attempts.get(attempt_id)
    if record is None or record["status"] != "in_progress":
        return None
    bank = get_test_questions()[str(record["department"])]
    selected_ids = set(record["question_ids"])
    questions = [question for question in bank if question.id in selected_ids]
    order = {question_id: index for index, question_id in enumerate(record["question_ids"])}
    questions.sort(key=lambda question: order[question.id])
    return _public_attempt(record, questions)


def submit_test(attempt_id: str, submission: TestSubmitRequest) -> TestResultResponse | None:
    record = _attempts.get(attempt_id)
    if record is None:
        return None
    if record["status"] == "submitted":
        stored_result = record.get("result")
        return stored_result if isinstance(stored_result, TestResultResponse) else None

    department = str(record["department"])
    bank = {question.id: question for question in get_test_questions()[department]}
    question_ids = list(record["question_ids"])
    if set(submission.answers) - set(question_ids) or set(submission.marked_for_review) - set(question_ids):
        raise ValueError("Submission contains a question outside this test")

    results: list[TestQuestionResult] = []
    for question_id in question_ids:
        question = bank[question_id]
        selected_values = submission.answers.get(question_id, [])
        if len(selected_values) > 1:
            raise ValueError("Each department MCQ accepts one answer")
        selected = selected_values[0] if selected_values else None
        correct = bool(selected and selected == question.correct_answers[0])
        results.append(TestQuestionResult(
            id=question.id, topic_id=question.topic_id, topic=question.topic,
            difficulty=question.difficulty, question=question.question, options=question.options,
            selected_answer=selected, correct_answer=question.correct_answers[0], is_correct=correct,
            explanation=question.explanation, marked_for_review=question_id in submission.marked_for_review,
        ))

    topic_groups: dict[str, list[TestQuestionResult]] = {}
    for result in results:
        topic_groups.setdefault(result.topic_id, []).append(result)
    topic_performance = [TopicPerformance(
        topic_id=topic_id, topic=items[0].topic,
        correct=sum(item.is_correct for item in items), total=len(items),
        percentage=round(sum(item.is_correct for item in items) / len(items) * 100),
    ) for topic_id, items in topic_groups.items()]
    correct_count = sum(result.is_correct for result in results)
    unanswered_count = sum(result.selected_answer is None for result in results)
    started = record["started_monotonic"]
    elapsed = max(0, int(time.monotonic() - started))
    submitted_at = datetime.now(timezone.utc)
    response = TestResultResponse(
        id=attempt_id, department=department, department_name=DEPARTMENT_NAMES[department],
        submitted_at=submitted_at, question_count=len(results), correct=correct_count,
        incorrect=len(results) - correct_count - unanswered_count, unanswered=unanswered_count,
        percentage=round(correct_count / len(results) * 100) if results else 0,
        earned_marks=correct_count, available_marks=len(results), time_taken_seconds=elapsed,
        topic_performance=topic_performance, questions=results,
    )
    record["status"] = "submitted"
    record["result"] = response
    return response


def get_result(attempt_id: str) -> TestResultResponse | None:
    record = _attempts.get(attempt_id)
    if record is None or record["status"] != "submitted":
        return None
    stored_result = record.get("result")
    return stored_result if isinstance(stored_result, TestResultResponse) else None
