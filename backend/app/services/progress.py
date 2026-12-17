import secrets
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Certificate, Course, Enrolment, LessonProgress, QuizAttempt, User, utcnow


def course_progress(db: Session, user_id: str, course: Course) -> dict:
    """Progress = required lessons completed + final assessments passed, over the total of both."""
    required = [l.id for l in course.lessons if l.required]
    done = set(
        db.scalars(
            select(LessonProgress.lesson_id).where(
                LessonProgress.user_id == user_id, LessonProgress.status == "completed", LessonProgress.lesson_id.in_(required or [""])
            )
        )
    )
    finals = [q.id for q in course.quizzes if q.is_final]
    passed = set(
        db.scalars(
            select(QuizAttempt.quiz_id).where(QuizAttempt.user_id == user_id, QuizAttempt.passed.is_(True), QuizAttempt.quiz_id.in_(finals or [""]))
        )
    )
    total = len(required) + len(finals)
    complete_units = len(done) + len(passed)
    next_lesson = next((l.id for l in course.lessons if l.id not in done), None)
    return {
        "lessons_required": len(required),
        "lessons_completed": len(done),
        "assessments_required": len(finals),
        "assessments_passed": len(passed),
        "percent": round(100 * complete_units / total) if total else 0,
        "complete": total > 0 and complete_units == total,
        "completed_lesson_ids": sorted(done),
        "next_lesson_id": next_lesson,
    }


def touch_enrolment(db: Session, user: User, course: Course, lesson_id: str | None = None) -> Enrolment | None:
    enrol = db.scalar(select(Enrolment).where(Enrolment.user_id == user.id, Enrolment.course_id == course.id))
    if enrol:
        enrol.last_activity_at = utcnow()
        if lesson_id:
            enrol.last_lesson_id = lesson_id
    return enrol


def issue_certificate(db: Session, user_id: str, course_id: str, issued_at: datetime | None = None) -> Certificate:
    cert = db.scalar(select(Certificate).where(Certificate.user_id == user_id, Certificate.course_id == course_id))
    if not cert:
        cert = Certificate(user_id=user_id, course_id=course_id, reference="ACAD-" + secrets.token_hex(5).upper(), issued_at=issued_at or utcnow())
        db.add(cert)
    return cert


def maybe_complete_course(db: Session, user: User, course: Course) -> bool:
    """Mark the enrolment complete and issue a certificate when every rule is met. Caller commits."""
    enrol = db.scalar(select(Enrolment).where(Enrolment.user_id == user.id, Enrolment.course_id == course.id))
    if not enrol or enrol.status == "completed":
        return False
    if not course_progress(db, user.id, course)["complete"]:
        return False
    enrol.status, enrol.completed_at = "completed", utcnow()
    issue_certificate(db, user.id, course.id, enrol.completed_at)
    return True


def final_quiz_ids(course: Course) -> list[str]:
    return [q.id for q in course.quizzes if q.is_final]


def best_final_percent(db: Session, user_id: str, course: Course) -> float | None:
    ids = final_quiz_ids(course)
    if not ids:
        return None
    rows = db.scalars(select(QuizAttempt.percent).where(QuizAttempt.user_id == user_id, QuizAttempt.quiz_id.in_(ids))).all()
    return max(rows) if rows else None

