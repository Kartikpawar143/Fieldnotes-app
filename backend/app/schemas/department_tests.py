from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


Difficulty = Literal["easy", "medium", "hard"]
TestDifficulty = Literal["mixed", "easy", "medium", "hard"]


class TestOption(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: Literal["A", "B", "C", "D"]
    text: str = Field(min_length=1)


class TestQuestion(BaseModel):
    """Trusted question record. Answer keys stay inside the API process."""
    model_config = ConfigDict(extra="forbid")
    id: str
    topic_id: str
    topic: str
    difficulty: Difficulty
    question: str = Field(min_length=1)
    options: list[TestOption] = Field(min_length=4, max_length=4)
    correct_answers: list[Literal["A", "B", "C", "D"]] = Field(min_length=1, max_length=1)
    explanation: str = Field(min_length=1)

    @model_validator(mode="after")
    def validate_question(self):
        option_ids = [option.id for option in self.options]
        if option_ids != ["A", "B", "C", "D"]:
            raise ValueError("department tests require options A, B, C, and D in order")
        return self


class TestTopicSummary(BaseModel):
    id: str
    name: str
    question_count: int
    difficulty_counts: dict[Difficulty, int]


class TestDepartmentSummary(BaseModel):
    id: Literal["linux", "aws", "azure"]
    name: str
    description: str
    question_count: int
    topic_count: int
    topics: list[TestTopicSummary]
    difficulty_counts: dict[Difficulty, int]


class TestStartRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    department: Literal["linux", "aws", "azure"]
    topic_id: str | None = None
    difficulty: TestDifficulty = "mixed"
    question_count: int = Field(ge=1, le=100)
    time_limit_minutes: int | None = Field(default=None, ge=1, le=180)


class PublicTestQuestion(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    topic_id: str
    topic: str
    difficulty: Difficulty
    question: str
    options: list[TestOption]


class TestAttemptResponse(BaseModel):
    id: str
    department: str
    department_name: str
    question_count: int
    started_at: datetime
    time_limit_minutes: int | None
    remaining_seconds: int | None
    status: Literal["in_progress", "submitted"]
    questions: list[PublicTestQuestion]


class TestSubmitRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    answers: dict[str, list[Literal["A", "B", "C", "D"]]] = Field(default_factory=dict)
    marked_for_review: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_unique_answers(self):
        if any(len(answer) != len(set(answer)) for answer in self.answers.values()):
            raise ValueError("an answer option cannot be selected more than once")
        if len(self.marked_for_review) != len(set(self.marked_for_review)):
            raise ValueError("review question IDs must be unique")
        return self


class TestQuestionResult(BaseModel):
    id: str
    topic_id: str
    topic: str
    difficulty: Difficulty
    question: str
    options: list[TestOption]
    selected_answer: str | None
    correct_answer: str
    is_correct: bool
    explanation: str
    marked_for_review: bool


class TopicPerformance(BaseModel):
    topic_id: str
    topic: str
    correct: int
    total: int
    percentage: int


class TestResultResponse(BaseModel):
    id: str
    department: str
    department_name: str
    submitted_at: datetime
    question_count: int
    correct: int
    incorrect: int
    unanswered: int
    percentage: int
    earned_marks: int
    available_marks: int
    time_taken_seconds: int
    topic_performance: list[TopicPerformance]
    questions: list[TestQuestionResult]
