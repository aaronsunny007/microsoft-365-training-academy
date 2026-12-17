from sqlalchemy import JSON, Boolean, CheckConstraint, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.base import IdMixin, TimestampMixin
from datetime import datetime
from sqlalchemy import DateTime

LEVELS = ("beginner", "intermediate", "advanced")
COURSE_STATUSES = ("draft", "published", "archived")


class CourseCategory(IdMixin, TimestampMixin, Base):
    __tablename__ = "course_categories"

    name: Mapped[str] = mapped_column(String(80), unique=True)
    description: Mapped[str] = mapped_column(String(300), default="")
    app_key: Mapped[str] = mapped_column(String(20), default="general")  # drives thumbnail colour/icon
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Course(IdMixin, TimestampMixin, Base):
    __tablename__ = "courses"
    __table_args__ = (
        CheckConstraint("status in ('draft','published','archived')", name="ck_courses_status"),
        CheckConstraint("level in ('beginner','intermediate','advanced')", name="ck_courses_level"),
        Index("ix_courses_status_category", "status", "category_id"),
    )

    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(160))
    summary: Mapped[str] = mapped_column(String(300), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    level: Mapped[str] = mapped_column(String(20), default="beginner")
    status: Mapped[str] = mapped_column(String(20), default="draft")
    category_id: Mapped[str | None] = mapped_column(ForeignKey("course_categories.id", ondelete="SET NULL"), nullable=True)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), index=True)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=60)
    objectives: Mapped[list] = mapped_column(JSON, default=list)
    prerequisites: Mapped[str] = mapped_column(Text, default="")
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    category: Mapped[CourseCategory | None] = relationship()
    owner = relationship("User")
    modules: Mapped[list["CourseModule"]] = relationship(
        back_populates="course", cascade="all, delete-orphan", order_by="CourseModule.sort_order"
    )
    quizzes = relationship("Quiz", back_populates="course", cascade="all, delete-orphan")
    announcements: Mapped[list["CourseAnnouncement"]] = relationship(
        cascade="all, delete-orphan", order_by="CourseAnnouncement.created_at.desc()"
    )

    @property
    def lessons(self) -> list["Lesson"]:
        return [l for m in self.modules for l in m.lessons]


class CourseModule(IdMixin, TimestampMixin, Base):
    __tablename__ = "course_modules"

    course_id: Mapped[str] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(String(400), default="")
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    course: Mapped[Course] = relationship(back_populates="modules")
    lessons: Mapped[list["Lesson"]] = relationship(
        back_populates="module", cascade="all, delete-orphan", order_by="Lesson.sort_order"
    )


class Lesson(IdMixin, TimestampMixin, Base):
    __tablename__ = "lessons"

    module_id: Mapped[str] = mapped_column(ForeignKey("course_modules.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(160))
    summary: Mapped[str] = mapped_column(String(400), default="")
    objectives: Mapped[list] = mapped_column(JSON, default=list)
    content: Mapped[list] = mapped_column(JSON, default=list)  # ordered content blocks
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=10)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    required: Mapped[bool] = mapped_column(Boolean, default=True)

    module: Mapped[CourseModule] = relationship(back_populates="lessons")
    resources: Mapped[list["LessonResource"]] = relationship(cascade="all, delete-orphan", order_by="LessonResource.created_at")
    exercises: Mapped[list["Exercise"]] = relationship(cascade="all, delete-orphan", order_by="Exercise.created_at")
    quizzes = relationship("Quiz", back_populates="lesson", cascade="all, delete-orphan")


class LessonResource(IdMixin, TimestampMixin, Base):
    __tablename__ = "lesson_resources"

    lesson_id: Mapped[str] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(String(300), default="")
    kind: Mapped[str] = mapped_column(String(10), default="file")  # file | link
    url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    storage_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    mime_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    size_bytes: Mapped[int] = mapped_column(Integer, default=0)


class Exercise(IdMixin, TimestampMixin, Base):
    __tablename__ = "exercises"
    __table_args__ = (CheckConstraint("kind in ('excel','sequence','checklist')", name="ck_exercises_kind"),)

    lesson_id: Mapped[str] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(160))
    kind: Mapped[str] = mapped_column(String(20))
    config: Mapped[dict] = mapped_column(JSON, default=dict)

    lesson: Mapped[Lesson] = relationship(back_populates="exercises")


class ExerciseSubmission(IdMixin, TimestampMixin, Base):
    __tablename__ = "exercise_submissions"
    __table_args__ = (Index("ix_exsub_user_exercise", "user_id", "exercise_id"),)

    exercise_id: Mapped[str] = mapped_column(ForeignKey("exercises.id", ondelete="CASCADE"))
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    attempt_no: Mapped[int] = mapped_column(Integer, default=1)
    payload: Mapped[dict] = mapped_column(JSON, default=dict)
    results: Mapped[list] = mapped_column(JSON, default=list)
    passed: Mapped[bool] = mapped_column(Boolean, default=False)


class CourseAnnouncement(IdMixin, TimestampMixin, Base):
    __tablename__ = "course_announcements"

    course_id: Mapped[str] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    author_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(160))
    body: Mapped[str] = mapped_column(Text)

    author = relationship("User")

