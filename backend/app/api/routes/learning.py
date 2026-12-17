from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy import func, or_, select

from app.core.config import get_settings
from app.core.deps import DB, CurrentUser
from app.models import (Certificate, Course, CourseCategory, Enrolment, Exercise, ExerciseSubmission, Lesson, LessonProgress,
                        LessonResource, Quiz, QuizAttempt, TrainingAssignment, utcnow)
from app.schemas.assessment import AttemptIn
from app.schemas.course import ExerciseSubmitIn
from app.services import assessment as qs
from app.services import exercises as ex_svc
from app.services.common import (can_manage, get_course_or_404, get_enrolment, get_settings_map, lesson_access, visible_course)
from app.services.presenters import category_out, course_card, course_detail, lesson_out
from app.services.progress import course_progress, maybe_complete_course, touch_enrolment

router = APIRouter(tags=["learning"])


# ---------- catalogue ----------
@router.get("/categories")
def categories(db: DB, user: CurrentUser):
    rows = db.scalars(select(CourseCategory).where(CourseCategory.is_active.is_(True)).order_by(CourseCategory.sort_order, CourseCategory.name))
    return [category_out(c) for c in rows]


@router.get("/courses")
def list_courses(
    db: DB, user: CurrentUser, q: str = Query("", max_length=100), category_id: str | None = None,
    level: str | None = Query(None, pattern="^(beginner|intermediate|advanced)$"),
    sort: str = Query("title", pattern="^(title|duration|newest)$"), page: int = Query(1, ge=1), page_size: int = Query(12, ge=1, le=50),
):
    stmt = select(Course).where(Course.status == "published")
    if q.strip():
        like = f"%{q.strip().lower()}%"
        stmt = stmt.where(or_(func.lower(Course.title).like(like), func.lower(Course.summary).like(like), func.lower(Course.description).like(like)))
    if category_id:
        stmt = stmt.where(Course.category_id == category_id)
    if level:
        stmt = stmt.where(Course.level == level)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    order = {"title": Course.title, "duration": Course.estimated_minutes, "newest": Course.published_at.desc()}[sort]
    items = db.scalars(stmt.order_by(order).offset((page - 1) * page_size).limit(page_size)).all()
    return {"items": [course_card(db, c, user) for c in items], "total": total, "page": page, "page_size": page_size}


@router.get("/courses/{key}")
def get_course(key: str, db: DB, user: CurrentUser):
    return course_detail(db, visible_course(db, user, key), user)


@router.post("/courses/{key}/enrol", status_code=201)
def enrol(key: str, db: DB, user: CurrentUser):
    course = visible_course(db, user, key)
    if course.status != "published":
        raise HTTPException(409, "Only published courses can be enrolled in.")
    existing = get_enrolment(db, user.id, course.id)
    if existing:
        return course_card(db, course, user)
    if get_settings_map(db)["allow_self_enrolment"] != "true":
        raise HTTPException(403, "Self-enrolment is turned off. Ask your trainer to enrol you.")
    db.add(Enrolment(user_id=user.id, course_id=course.id))
    db.commit()
    return course_card(db, course, user)


@router.get("/courses/{key}/progress")
def my_course_progress(key: str, db: DB, user: CurrentUser):
    course = visible_course(db, user, key)
    prog = course_progress(db, user.id, course)
    quizzes = []
    for qz in course.quizzes:
        atts = db.scalars(select(QuizAttempt).where(QuizAttempt.quiz_id == qz.id, QuizAttempt.user_id == user.id).order_by(QuizAttempt.attempt_no)).all()
        quizzes.append({"id": qz.id, "title": qz.title, "is_final": qz.is_final, "pass_percent": qz.pass_percent, "attempts": [qs.attempt_summary(a) for a in atts]})
    cert = db.scalar(select(Certificate).where(Certificate.user_id == user.id, Certificate.course_id == course.id))
    return {"progress": prog, "quizzes": quizzes, "certificate": {"id": cert.id, "reference": cert.reference, "issued_at": cert.issued_at} if cert else None}


# ---------- my learning ----------
@router.get("/me/enrolments")
def my_enrolments(db: DB, user: CurrentUser):
    rows = db.scalars(select(Enrolment).where(Enrolment.user_id == user.id).order_by(Enrolment.last_activity_at.desc())).all()
    return [course_card(db, e.course, user) for e in rows]


@router.get("/me/dashboard")
def dashboard(db: DB, user: CurrentUser):
    enrols = db.scalars(select(Enrolment).where(Enrolment.user_id == user.id).order_by(Enrolment.last_activity_at.desc())).all()
    cards = [course_card(db, e.course, user) for e in enrols]
    attempts = db.scalars(select(QuizAttempt).where(QuizAttempt.user_id == user.id).order_by(QuizAttempt.submitted_at.desc())).all()
    recent = db.execute(
        select(LessonProgress, Lesson).join(Lesson, Lesson.id == LessonProgress.lesson_id)
        .where(LessonProgress.user_id == user.id).order_by(LessonProgress.last_viewed_at.desc()).limit(5)
    ).all()
    assignments = db.scalars(select(TrainingAssignment).where(TrainingAssignment.assigned_to_id == user.id).order_by(TrainingAssignment.due_date)).all()
    open_ids = {e.course_id for e in enrols if e.status != "completed"}
    enrolled_ids = {e.course_id for e in enrols}
    cat_ids = {e.course.category_id for e in enrols}
    recs = db.scalars(select(Course).where(Course.status == "published", Course.id.not_in(enrolled_ids or [""]))).all()
    recs.sort(key=lambda c: (c.category_id not in cat_ids, c.title))
    cont = next((c for c in cards if c["enrolment"] and c["enrolment"]["status"] == "active"), None)
    next_lesson = None
    if cont:
        course = get_course_or_404(db, cont["id"])
        nxt = course_progress(db, user.id, course)["next_lesson_id"] or cont["enrolment"]["last_lesson_id"]
        if nxt:
            l = db.get(Lesson, nxt)
            next_lesson = {"id": l.id, "title": l.title}
    return {
        "stats": {
            "enrolled": len(cards), "completed": sum(e.status == "completed" for e in enrols), "in_progress": len(open_ids),
            "overall_progress": round(sum(c["enrolment"]["progress_percent"] for c in cards) / len(cards)) if cards else 0,
            "lessons_completed": db.scalar(select(func.count()).select_from(LessonProgress).where(LessonProgress.user_id == user.id, LessonProgress.status == "completed")) or 0,
            "avg_quiz_percent": round(sum(a.percent for a in attempts) / len(attempts)) if attempts else None,
            "quizzes_passed": sum(a.passed for a in attempts), "attempts": len(attempts),
        },
        "continue": {"course": cont, "lesson": next_lesson} if cont else None,
        "courses": cards,
        "recent_lessons": [{"lesson_id": l.id, "title": l.title, "course_title": l.module.course.title, "status": p.status, "last_viewed_at": p.last_viewed_at} for p, l in recent],
        "assignments": [{"id": a.id, "course_id": a.course_id, "course_title": a.course.title, "due_date": a.due_date, "note": a.note,
                         "done": a.course_id in enrolled_ids and a.course_id not in open_ids} for a in assignments],
        "recent_attempts": [{"id": a.id, "quiz_title": a.quiz.title, "course_title": a.quiz.course.title, "percent": a.percent, "passed": a.passed, "submitted_at": a.submitted_at} for a in attempts[:5]],
        "recommended": [course_card(db, c, user) for c in recs[:3]],
    }


@router.get("/me/results")
def my_results(db: DB, user: CurrentUser):
    rows = db.scalars(select(QuizAttempt).where(QuizAttempt.user_id == user.id).order_by(QuizAttempt.submitted_at.desc())).all()
    return [qs.attempt_summary(a) | {"quiz_id": a.quiz_id, "quiz_title": a.quiz.title, "course_title": a.quiz.course.title, "is_final": a.quiz.is_final} for a in rows]


@router.get("/me/certificates")
def my_certificates(db: DB, user: CurrentUser):
    rows = db.scalars(select(Certificate).where(Certificate.user_id == user.id).order_by(Certificate.issued_at.desc())).all()
    return [{"id": c.id, "reference": c.reference, "issued_at": c.issued_at, "course_title": c.course.title, "course_id": c.course_id} for c in rows]


@router.get("/certificates/{cert_id}")
def certificate(cert_id: str, db: DB, user: CurrentUser):
    c = db.get(Certificate, cert_id)
    if not c or not (c.user_id == user.id or can_manage(user, c.course)):
        raise HTTPException(404, "Certificate not found.")
    s = get_settings_map(db)
    return {
        "id": c.id, "reference": c.reference, "issued_at": c.issued_at, "learner_name": c.user.full_name, "course_title": c.course.title,
        "course_minutes": c.course.estimated_minutes, "organisation": s["organisation_name"], "signatory": s["certificate_signatory"],
        "disclaimer": "This is a completion record for a course on this training platform. It is not a Microsoft certification or an accredited qualification.",
    }


# ---------- lessons ----------
def _lesson(db, lesson_id: str) -> Lesson:
    lesson = db.get(Lesson, lesson_id)
    if not lesson:
        raise HTTPException(404, "Lesson not found.")
    return lesson


@router.get("/lessons/{lesson_id}")
def get_lesson(lesson_id: str, db: DB, user: CurrentUser):
    lesson = _lesson(db, lesson_id)
    course, preview = lesson_access(db, user, lesson)
    return lesson_out(db, user, lesson, course, preview)


@router.post("/lessons/{lesson_id}/visit", status_code=204)
def visit_lesson(lesson_id: str, db: DB, user: CurrentUser):
    """Save 'where I am' so the learner can resume later."""
    lesson = _lesson(db, lesson_id)
    course, preview = lesson_access(db, user, lesson)
    if preview:
        return
    prog = db.scalar(select(LessonProgress).where(LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson.id))
    if prog:
        prog.last_viewed_at = utcnow()
    else:
        db.add(LessonProgress(user_id=user.id, lesson_id=lesson.id, status="in_progress"))
    touch_enrolment(db, user, course, lesson.id)
    db.commit()


@router.post("/lessons/{lesson_id}/complete")
def complete_lesson(lesson_id: str, db: DB, user: CurrentUser):
    lesson = _lesson(db, lesson_id)
    course, preview = lesson_access(db, user, lesson)
    if preview:
        raise HTTPException(400, "Preview mode does not record progress.")
    pending = [e.title for e in lesson.exercises if not ex_svc.has_passed(db, user.id, e.id)]
    if pending:
        raise HTTPException(409, "Complete the practical exercise first: " + ", ".join(pending))
    prog = db.scalar(select(LessonProgress).where(LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson.id))
    if not prog:
        prog = LessonProgress(user_id=user.id, lesson_id=lesson.id)
        db.add(prog)
    if prog.status != "completed":
        prog.status, prog.completed_at = "completed", utcnow()
    prog.last_viewed_at = utcnow()
    touch_enrolment(db, user, course, lesson.id)
    db.flush()
    done = maybe_complete_course(db, user, course)
    db.commit()
    cert = db.scalar(select(Certificate).where(Certificate.user_id == user.id, Certificate.course_id == course.id)) if done else None
    return {"progress": course_progress(db, user.id, course), "course_completed": done, "certificate_id": cert.id if cert else None}


@router.get("/resources/{resource_id}/download")
def download_resource(resource_id: str, db: DB, user: CurrentUser):
    r = db.get(LessonResource, resource_id)
    if not r or r.kind != "file" or not r.storage_name:
        raise HTTPException(404, "Resource not found.")
    lesson_access(db, user, _lesson(db, r.lesson_id))
    path = get_settings().storage_dir / r.storage_name
    if not path.is_file():
        raise HTTPException(404, "This file is no longer available.")
    return FileResponse(path, filename=r.name, media_type=r.mime_type or "application/octet-stream", headers={"X-Content-Type-Options": "nosniff"})


# ---------- exercises ----------
def _exercise(db, exercise_id: str):
    ex = db.get(Exercise, exercise_id)
    if not ex:
        raise HTTPException(404, "Exercise not found.")
    return ex


@router.post("/exercises/{exercise_id}/submissions")
def submit_exercise(exercise_id: str, body: ExerciseSubmitIn, db: DB, user: CurrentUser):
    ex = _exercise(db, exercise_id)
    _, preview = lesson_access(db, user, ex.lesson)
    if preview:  # staff can try it out; nothing is stored
        results = ex_svc.validate(ex, body)
        return {"passed": all(r["passed"] for r in results), "results": results, "attempt_no": 0, "preview": True}
    row = ex_svc.submit(db, user, ex, body)
    return {"passed": row.passed, "results": row.results, "attempt_no": row.attempt_no, "preview": False}


@router.get("/exercises/{exercise_id}/submissions")
def my_exercise_submissions(exercise_id: str, db: DB, user: CurrentUser):
    ex = _exercise(db, exercise_id)
    lesson_access(db, user, ex.lesson)
    rows = db.scalars(select(ExerciseSubmission).where(ExerciseSubmission.exercise_id == ex.id, ExerciseSubmission.user_id == user.id).order_by(ExerciseSubmission.attempt_no.desc())).all()
    return [{"id": r.id, "attempt_no": r.attempt_no, "passed": r.passed, "submitted_at": r.created_at, "passed_checks": sum(x["passed"] for x in r.results), "total_checks": len(r.results)} for r in rows]


# ---------- quizzes ----------
def _quiz(db, quiz_id: str) -> Quiz:
    q = db.get(Quiz, quiz_id)
    if not q:
        raise HTTPException(404, "Assessment not found.")
    return q


def _quiz_access(db, user, quiz: Quiz) -> bool:
    course = quiz.course
    if can_manage(user, course):
        return True
    if course.status != "published" or not get_enrolment(db, user.id, course.id):
        raise HTTPException(403, "Enrol in this course to take its assessments.")
    return False


@router.get("/quizzes/{quiz_id}")
def get_quiz(quiz_id: str, db: DB, user: CurrentUser):
    quiz = _quiz(db, quiz_id)
    preview = _quiz_access(db, user, quiz)
    used = qs.attempt_count(db, quiz.id, user.id)
    blocked = None
    if not preview and used and not quiz.allow_retries:
        blocked = "Retries are not allowed for this assessment."
    elif not preview and quiz.max_attempts and used >= quiz.max_attempts:
        blocked = f"You have used all {quiz.max_attempts} attempts."
    return qs.learner_view(quiz) | {"attempts_used": used, "blocked_reason": blocked, "preview": preview}


@router.post("/quizzes/{quiz_id}/attempts", status_code=201)
def submit_quiz(quiz_id: str, body: AttemptIn, db: DB, user: CurrentUser):
    quiz = _quiz(db, quiz_id)
    if _quiz_access(db, user, quiz):
        raise HTTPException(400, "Preview mode does not record attempts.")
    attempt = qs.submit_attempt(db, user, quiz, body.answers)
    cert = db.scalar(select(Certificate).where(Certificate.user_id == user.id, Certificate.course_id == quiz.course_id))
    return qs.review(attempt) | {"course_completed": bool(cert and attempt.passed and quiz.is_final), "certificate_id": cert.id if cert else None}


@router.get("/quizzes/{quiz_id}/attempts")
def my_attempts(quiz_id: str, db: DB, user: CurrentUser):
    quiz = _quiz(db, quiz_id)
    _quiz_access(db, user, quiz)
    rows = db.scalars(select(QuizAttempt).where(QuizAttempt.quiz_id == quiz.id, QuizAttempt.user_id == user.id).order_by(QuizAttempt.attempt_no.desc())).all()
    return [qs.attempt_summary(a) for a in rows]


@router.get("/attempts/{attempt_id}")
def get_attempt(attempt_id: str, db: DB, user: CurrentUser):
    a = db.get(QuizAttempt, attempt_id)
    if not a or not (a.user_id == user.id or can_manage(user, a.quiz.course)):
        raise HTTPException(404, "Attempt not found.")
    return qs.review(a) | {"learner": {"id": a.user.id, "name": a.user.full_name}}
