from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class AzureLesson(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    title: str
    notes: str
    example: str
    learn_more: str


class AzureSection(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    number: int = Field(ge=1)
    title: str
    domain: str
    objective_note: str
    estimated_minutes: int = Field(ge=1)
    objectives: list[str] = Field(min_length=1)
    terminology: list[str] = Field(min_length=1)
    revision_notes: list[str] = Field(min_length=1)
    related_sections: list[str]
    lessons: list[AzureLesson] = Field(min_length=1)


class AzureCourse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str
    description: str
    disclaimer: str
    exam_objectives_as_of: str
    exam_domains: list[dict[str, str]]
    official_study_guide: str
    sections: list[AzureSection] = Field(min_length=20, max_length=20)


class MCQOption(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str = Field(min_length=1, max_length=12)
    text: str = Field(min_length=1)


class AzurePracticeQuestion(BaseModel):
    """Trusted question-bank record, including the grading key."""
    model_config = ConfigDict(extra="forbid")
    id: str
    department: str
    topic: str
    question: str
    question_type: Literal["single", "multiple"]
    options: list[MCQOption] = Field(min_length=2)
    correct_answers: list[str] = Field(min_length=1)
    explanation: str
    difficulty: Literal["easy", "medium", "hard"]
    marks: int = Field(ge=1)
    section_id: str
    tags: list[str] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_answer_key(self):
        option_ids = [option.id for option in self.options]
        if len(option_ids) != len(set(option_ids)):
            raise ValueError("option IDs must be unique")
        if len(self.correct_answers) != len(set(self.correct_answers)):
            raise ValueError("correct_answers must not contain duplicates")
        if not set(self.correct_answers).issubset(option_ids):
            raise ValueError("correct_answers must reference existing option IDs")
        if self.question_type == "single" and len(self.correct_answers) != 1:
            raise ValueError("single-answer questions require exactly one correct answer")
        if self.question_type == "multiple" and len(self.correct_answers) < 2:
            raise ValueError("multiple-answer questions require at least two correct answers")
        return self


class PublicMCQQuestion(BaseModel):
    """Question payload safe to send before submission; intentionally omits keys."""
    model_config = ConfigDict(extra="forbid")
    id: str
    department: str
    topic: str
    question: str
    question_type: Literal["single", "multiple"]
    options: list[MCQOption]
    marks: int
    section_id: str
    tags: list[str]


class MCQSubmissionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question_ids: list[str] = Field(min_length=1, max_length=100)
    answers: dict[str, list[str]] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_unique_selections(self):
        if len(self.question_ids) != len(set(self.question_ids)):
            raise ValueError("question_ids must be unique")
        if any(len(selected) != len(set(selected)) for selected in self.answers.values()):
            raise ValueError("an option cannot be selected more than once")
        return self


class MCQQuestionResult(BaseModel):
    id: str
    question: str
    question_type: Literal["single", "multiple"]
    options: list[MCQOption]
    selected_answers: list[str]
    correct_answers: list[str]
    is_correct: bool
    earned_marks: int
    marks: int
    explanation: str
    section_id: str
    topic: str


class MCQSubmissionResponse(BaseModel):
    results: list[MCQQuestionResult]
    total: int
    correct: int
    incorrect: int
    skipped: int
    earned_marks: int
    available_marks: int
    percentage: int

