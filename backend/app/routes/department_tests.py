from typing import Annotated

from fastapi import APIRouter, HTTPException, Path

from app.schemas.department_tests import TestAttemptResponse, TestDepartmentSummary, TestResultResponse, TestStartRequest, TestSubmitRequest
from app.services.department_tests import get_attempt, get_result, list_departments, start_test, submit_test

router = APIRouter(prefix="/tests", tags=["Department MCQ tests"])


@router.get("/departments", response_model=list[TestDepartmentSummary])
def departments() -> list[TestDepartmentSummary]:
    return list_departments()


@router.post("/start", response_model=TestAttemptResponse)
def start(configuration: TestStartRequest) -> TestAttemptResponse:
    try:
        return start_test(configuration)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@router.get("/attempts/{attempt_id}", response_model=TestAttemptResponse)
def attempt(attempt_id: Annotated[str, Path(min_length=32, max_length=32)]) -> TestAttemptResponse:
    result = get_attempt(attempt_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Active test attempt not found")
    return result


@router.post("/attempts/{attempt_id}/submit", response_model=TestResultResponse)
def submit(attempt_id: Annotated[str, Path(min_length=32, max_length=32)], submission: TestSubmitRequest) -> TestResultResponse:
    try:
        result = submit_test(attempt_id, submission)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    if result is None:
        raise HTTPException(status_code=404, detail="Test attempt not found")
    return result


@router.get("/attempts/{attempt_id}/result", response_model=TestResultResponse)
def result(attempt_id: Annotated[str, Path(min_length=32, max_length=32)]) -> TestResultResponse:
    stored = get_result(attempt_id)
    if stored is None:
        raise HTTPException(status_code=404, detail="Submitted test result not found")
    return stored
