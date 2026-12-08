from fastapi.testclient import TestClient

from app.main import app
from app.services.department_tests import get_test_questions


client = TestClient(app)


def test_department_test_catalog_uses_the_mcq_data_counts_and_topics() -> None:
    response = client.get("/api/tests/departments")
    assert response.status_code == 200
    departments = response.json()
    assert [item["id"] for item in departments] == ["linux", "aws", "azure"]
    for item in departments:
        assert item["question_count"] == len(get_test_questions()[item["id"]])
        assert item["topic_count"] == len(item["topics"])
        assert sum(item["difficulty_counts"].values()) == item["question_count"]
        assert item["question_count"] >= 10


def test_start_hides_answer_keys_and_submission_returns_review_details() -> None:
    response = client.post("/api/tests/start", json={
        "department": "linux", "topic_id": None, "difficulty": "mixed",
        "question_count": 1, "time_limit_minutes": None,
    })
    assert response.status_code == 200
    started = response.json()
    question = started["questions"][0]
    assert len(question["options"]) == 4
    assert "correct_answer" not in question
    assert "correct_answers" not in question
    assert "explanation" not in question

    trusted = next(item for item in get_test_questions()["linux"] if item.id == question["id"])
    submitted = client.post(f"/api/tests/attempts/{started['id']}/submit", json={
        "answers": {question["id"]: trusted.correct_answers},
        "marked_for_review": [question["id"]],
    })
    assert submitted.status_code == 200
    result = submitted.json()
    assert result["correct"] == 1
    assert result["percentage"] == 100
    assert result["questions"][0]["correct_answer"] == trusted.correct_answers[0]
    assert result["questions"][0]["explanation"] == trusted.explanation
    assert result["questions"][0]["marked_for_review"] is True

    reviewed = client.get(f"/api/tests/attempts/{started['id']}/result")
    assert reviewed.status_code == 200
    assert reviewed.json() == result


def test_test_results_score_wrong_and_unanswered_answers_and_keep_az900_separate() -> None:
    for department in ("linux", "aws", "azure"):
        started = client.post("/api/tests/start", json={
            "department": department, "topic_id": None, "difficulty": "mixed",
            "question_count": 1, "time_limit_minutes": 1,
        }).json()
        question = started["questions"][0]
        trusted = next(item for item in get_test_questions()[department] if item.id == question["id"])
        wrong_option = next(option.id for option in trusted.options if option.id != trusted.correct_answers[0])
        submitted = client.post(f"/api/tests/attempts/{started['id']}/submit", json={
            "answers": {question["id"]: [wrong_option]},
            "marked_for_review": [],
        })
        assert submitted.status_code == 200
        body = submitted.json()
        assert body["correct"] == 0 and body["incorrect"] == 1 and body["unanswered"] == 0
        assert body["department"] == department

    started = client.post("/api/tests/start", json={
        "department": "azure", "topic_id": None, "difficulty": "mixed",
        "question_count": 1, "time_limit_minutes": None,
    }).json()
    result = client.post(f"/api/tests/attempts/{started['id']}/submit", json={"answers": {}, "marked_for_review": []}).json()
    assert result["unanswered"] == 1 and result["incorrect"] == 0
    assert client.get("/api/azure/az-900/course").status_code == 200


def test_test_configuration_rejects_unavailable_topic_and_question_count() -> None:
    no_topic = client.post("/api/tests/start", json={
        "department": "aws", "topic_id": "not-a-topic", "difficulty": "mixed",
        "question_count": 1,
    })
    assert no_topic.status_code == 422
    too_many = client.post("/api/tests/start", json={
        "department": "linux", "difficulty": "easy", "question_count": 100,
    })
    assert too_many.status_code == 422
