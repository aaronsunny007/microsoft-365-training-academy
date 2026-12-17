from typing import Literal

from pydantic import BaseModel, Field, model_validator


class OptionIn(BaseModel):
    id: str | None = None
    text: str = Field(min_length=1, max_length=400)
    is_correct: bool = False


class QuestionIn(BaseModel):
    id: str | None = None
    text: str = Field(min_length=3, max_length=1500)
    scenario: str | None = Field(default=None, max_length=2000)
    qtype: Literal["single", "multiple", "truefalse", "scenario"] = "single"
    points: int = Field(default=1, ge=1, le=20)
    explanation: str = Field(default="", max_length=1500)
    options: list[OptionIn] = Field(min_length=2, max_length=8)

    @model_validator(mode="after")
    def _check(self) -> "QuestionIn":
        correct = sum(o.is_correct for o in self.options)
        if self.qtype == "multiple":
            if correct < 2:
                raise ValueError("A multiple-answer question needs at least two correct options.")
        elif correct != 1:
            raise ValueError("This question type needs exactly one correct option.")
        if self.qtype == "truefalse" and len(self.options) != 2:
            raise ValueError("True/false questions have exactly two options.")
        if self.qtype == "scenario" and not self.scenario:
            raise ValueError("A scenario question needs a scenario description.")
        return self


class QuizIn(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(default="", max_length=400)
    lesson_id: str | None = None
    is_final: bool = False
    pass_percent: int = Field(default=70, ge=1, le=100)
    allow_retries: bool = True
    max_attempts: int | None = Field(default=None, ge=1, le=50)
    shuffle_questions: bool = False
    questions: list[QuestionIn] = Field(min_length=1, max_length=60)


class AttemptIn(BaseModel):
    answers: dict[str, list[str]] = Field(default_factory=dict, max_length=100)
