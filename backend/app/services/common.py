from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AuditLog, Course, Enrolment, Lesson, PlatformSetting, User

SETTING_DEFAULTS = {
    "organisation_name": "Fictional Training Academy",
    "certificate_signatory": "Head of Digital Skills",
    "allow_self_enrolment": "true",
}


def audit(db: Session, actor: User | None, action: str, target_type: str, target_id: str = "", **detail) -> None:
    """Record a sensitive action. Never pass passwords or tokens in `detail`."""
    db.add(AuditLog(actor_id=actor.id if actor else None, action=action, target_type=target_type, target_id=target_id, detail=detail))


def get_settings_map(db: Session) -> dict[str, str]:
    stored = {s.key: s.value for s in db.scalars(select(PlatformSetting))}
    return {**SETTING_DEFAULTS, **stored}


def get_course_or_404(db: Session, key: str) -> Course:
    course = db.scalar(select(Course).where((Course.id == key) | (Course.slug == key)))
    if not course:
        raise HTTPException(404, "Course not found.")
    return course


def can_manage(user: User, course: Course) -> bool:
    return user.role == "admin" or (user.role == "trainer" and course.owner_id == user.id)


def assert_manage(user: User, course: Course) -> None:
    if not can_manage(user, course):
        raise HTTPException(403, "You can only manage your own courses.")


def visible_course(db: Session, user: User, key: str) -> Course:
    """A course the user may read about: published, or one they manage. Others get a 404 (no leaking drafts)."""
    course = get_course_or_404(db, key)
    if course.status != "published" and not can_manage(user, course):
        raise HTTPException(404, "Course not found.")
    return course


def get_enrolment(db: Session, user_id: str, course_id: str) -> Enrolment | None:
    return db.scalar(select(Enrolment).where(Enrolment.user_id == user_id, Enrolment.course_id == course_id))


def lesson_access(db: Session, user: User, lesson: Lesson) -> tuple[Course, bool]:
    """Return (course, is_preview). Raises 403 if the user may not study this lesson."""
    course = lesson.module.course
    if can_manage(user, course):
        return course, True
    if course.status != "published":
        raise HTTPException(403, "This course is not currently available.")
    if not get_enrolment(db, user.id, course.id):
        raise HTTPException(403, "Enrol in this course to access its lessons.")
    return course, False
