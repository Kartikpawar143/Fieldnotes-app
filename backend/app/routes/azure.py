from fastapi import APIRouter, HTTPException

from app.schemas.azure import AzureCourse, MCQQuestionResult, MCQSubmissionRequest, MCQSubmissionResponse, PublicMCQQuestion
from app.services.azure_content import get_course, get_questions

router = APIRouter(prefix="/azure/az-900", tags=["AZ-900 course"])


@router.get("/course", response_model=AzureCourse)
def course() -> AzureCourse:
    return get_course()


@router.get("/sections/{section_id}")
def section(section_id: str) -> dict[str, object]:
    item = next((section for section in get_course().sections if section.id == section_id), None)
    if item is None:
        raise HTTPException(status_code=404, detail="AZ-900 section not found")
    return item.model_dump()


@router.get("/questions", response_model=list[PublicMCQQuestion])
def questions(section_id: str | None = None) -> list[PublicMCQQuestion]:
    items = get_questions()
    if section_id is not None and section_id not in {section.id for section in get_course().sections}:
        raise HTTPException(status_code=404, detail="AZ-900 section not found")
    return [
        PublicMCQQuestion(
            id=item.id, department=item.department, topic=item.topic, question=item.question,
            question_type=item.question_type, options=item.options, marks=item.marks,
            section_id=item.section_id, tags=item.tags,
        )
        for item in items if section_id is None or item.section_id == section_id
    ]


@router.post("/tests/submit", response_model=MCQSubmissionResponse)
def submit_test(submission: MCQSubmissionRequest) -> MCQSubmissionResponse:
    question_bank = {item.id: item for item in get_questions()}
    unknown_ids = set(submission.question_ids) - question_bank.keys()
    if unknown_ids:
        raise HTTPException(status_code=422, detail="Submission contains an unknown question ID")
    if set(submission.answers) - set(submission.question_ids):
        raise HTTPException(status_code=422, detail="Answers may only be submitted for included questions")

    results: list[MCQQuestionResult] = []
    for question_id in submission.question_ids:
        question = question_bank[question_id]
        selected = submission.answers.get(question_id, [])
        valid_options = {option.id for option in question.options}
        if not set(selected).issubset(valid_options):
            raise HTTPException(status_code=422, detail=f"Submission contains an invalid option for {question_id}")
        if question.question_type == "single" and len(selected) > 1:
            raise HTTPException(status_code=422, detail=f"Single-answer question {question_id} accepts one option")

        is_correct = score_mcq_answer(question.question_type, selected, question.correct_answers)
        earned = question.marks if is_correct else 0
        results.append(MCQQuestionResult(
            id=question.id, question=question.question, question_type=question.question_type,
            options=question.options, selected_answers=selected, correct_answers=question.correct_answers,
            is_correct=is_correct, earned_marks=earned, marks=question.marks,
            explanation=question.explanation, section_id=question.section_id, topic=question.topic,
        ))

    total = len(results)
    correct = sum(result.is_correct for result in results)
    skipped = sum(not result.selected_answers for result in results)
    earned_marks = sum(result.earned_marks for result in results)
    available_marks = sum(result.marks for result in results)
    return MCQSubmissionResponse(
        results=results, total=total, correct=correct, incorrect=total - correct - skipped,
        skipped=skipped, earned_marks=earned_marks, available_marks=available_marks,
        percentage=round(earned_marks / available_marks * 100) if available_marks else 0,
    )


MULTIPLE_ANSWER_SCORING = "all_or_nothing"


def score_mcq_answer(question_type: str, selected: list[str], correct: list[str]) -> bool:
    """Scoring policy is centralized for a future partial-credit mode."""
    if question_type == "single":
        return len(selected) == 1 and selected[0] == correct[0]
    if MULTIPLE_ANSWER_SCORING == "all_or_nothing":
        return set(selected) == set(correct)
    return set(selected) == set(correct)
