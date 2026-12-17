import re
from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

Level = Literal["beginner", "intermediate", "advanced"]
BlockType = Literal["heading", "text", "steps", "callout", "image", "diagram", "video", "link", "task", "table", "example"]
_URL = re.compile(r"^(https://|http://localhost|/)[^\s]*$")


class Block(BaseModel):
    """One piece of lesson content. Rendered as plain text by the client (never as HTML)."""

    type: BlockType
    text: str | None = Field(default=None, max_length=6000)
    title: str | None = Field(default=None, max_length=160)
    level: int | None = Field(default=None, ge=2, le=3)
    items: list[str] | None = Field(default=None, max_length=30)
    variant: Literal["info", "tip", "warning"] | None = None
    url: str | None = Field(default=None, max_length=500)
    alt: str | None = Field(default=None, max_length=300)
    caption: str | None = Field(default=None, max_length=300)
    label: str | None = Field(default=None, max_length=160)
    headers: list[str] | None = Field(default=None, max_length=10)
    rows: list[list[str]] | None = Field(default=None, max_length=30)

    @field_validator("url")
    @classmethod
    def _safe_url(cls, v: str | None) -> str | None:
        if v and not _URL.match(v):
            raise ValueError("Links must start with https://")
        return v

    @model_validator(mode="after")
    def _required(self) -> "Block":
        need = {
            "heading": ("text",), "text": ("text",), "steps": ("items",), "callout": ("text",), "image": ("url", "alt"),
            "diagram": ("items",), "video": ("url", "title"), "link": ("url", "label"), "task": ("items",),
            "table": ("headers", "rows"), "example": ("text",),
        }[self.type]
        for f in need:
            if not getattr(self, f):
                raise ValueError(f"A '{self.type}' block needs '{f}'.")
        return self


class CourseIn(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    summary: str = Field(default="", max_length=300)
    description: str = Field(default="", max_length=5000)
    level: Level = "beginner"
    category_id: str | None = None
    estimated_minutes: int = Field(default=60, ge=5, le=2400)
    objectives: list[str] = Field(default_factory=list, max_length=12)
    prerequisites: str = Field(default="", max_length=1000)

    @field_validator("objectives")
    @classmethod
    def _clean(cls, v: list[str]) -> list[str]:
        return [o.strip()[:300] for o in v if o.strip()]


class ModuleIn(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str = Field(default="", max_length=400)


class LessonIn(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    summary: str = Field(default="", max_length=400)
    objectives: list[str] = Field(default_factory=list, max_length=6)
    content: list[Block] = Field(default_factory=list, max_length=60)
    estimated_minutes: int = Field(default=10, ge=1, le=240)
    required: bool = True
    module_id: str | None = None  # move to another module of the same course


class MoveIn(BaseModel):
    direction: Literal["up", "down"]


class LinkResourceIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str = Field(default="", max_length=300)
    url: str = Field(max_length=500)

    @field_validator("url")
    @classmethod
    def _u(cls, v: str) -> str:
        if not re.match(r"^https://[^\s]+$", v):
            raise ValueError("Links must start with https://")
        return v


class ExerciseIn(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    kind: Literal["excel", "sequence", "checklist"]
    config: dict

    @model_validator(mode="after")
    def _shape(self) -> "ExerciseIn":
        c = self.config
        if self.kind == "excel":
            if not isinstance(c.get("checks"), list) or not c["checks"]:
                raise ValueError("An Excel exercise needs at least one check.")
            for chk in c["checks"]:
                if not isinstance(chk, dict) or chk.get("type") not in ("value", "formula", "function", "bold", "chart", "filled"):
                    raise ValueError("Each check needs a valid type.")
        elif self.kind == "sequence":
            items = c.get("items")
            if not isinstance(items, list) or len(items) < 2 or not all(isinstance(i, dict) and i.get("id") and i.get("text") for i in items):
                raise ValueError("A sequence exercise needs at least two items with id and text.")
        else:
            items = c.get("items")
            if not isinstance(items, list) or not items or not all(isinstance(i, dict) and i.get("id") and i.get("text") for i in items):
                raise ValueError("A checklist exercise needs items with id and text.")
        return self


class ExerciseSubmitIn(BaseModel):
    cells: dict[str, str | float | int | None] | None = None
    bold: list[str] | None = None
    chart: dict | None = None
    order: list[str] | None = None
    checked: list[str] | None = None

    @field_validator("cells")
    @classmethod
    def _limit(cls, v):
        if v is not None and len(v) > 1600:
            raise ValueError("Too many cells.")
        return v


class AssignmentIn(BaseModel):
    learner_ids: list[str] = Field(min_length=1, max_length=200)
    due_date: date | None = None
    note: str = Field(default="", max_length=500)


class AnnouncementIn(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    body: str = Field(min_length=2, max_length=3000)
