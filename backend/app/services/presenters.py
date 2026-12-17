"""Turn ORM objects into API dictionaries."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Course, Enrolment, Lesson, LessonProgress, Quiz, User
from app.services import exercises as ex_svc
from app.services.assessment import attempt_count
from app.services.progress import course_progress


def user_brief(u: User) -> dict:
    p = u.profile
    return {"id": u.id, "name": p.full_name if p else u.email, "job_title": p.job_title if p else ""}


def category_out(c) -> dict | None:
    return {"id": c.id, "name": c.name, "app_key": c.app_key} if c else None


def course_card(db: Session, course: Course, user: User | None = None) -> dict:
    lessons = course.lessons
    out = {
        "id": course.id, "slug": course.slug, "title": course.title, "summary": course.summary, "level": course.level,
        "status": course.status, "estimated_minutes": course.estimated_minutes, "lesson_count": len(lessons),
        "category": category_out(course.category), "trainer": user_brief(course.owner), "published_at": course.published_at,
        "enrolment": None,
    }
    if user:
        enrol = db.scalar(select(Enrolment).where(Enrolment.user_id == user.id, Enrolment.course_id == course.id))
        if enrol:
            prog = course_progress(db, user.id, course)
            out["enrolment"] = {"status": enrol.status, "progress_percent": 100 if enrol.status == "completed" else prog["percent"],
                                "completed_at": enrol.completed_at, "last_lesson_id": enrol.last_lesson_id}
    return out


def course_detail(db: Session, course: Course, user: User) -> dict:
    out = course_card(db, course, user)
    quizzes = course.quizzes
    final = next((q for q in quizzes if q.is_final), None)
    done = set(course_progress(db, user.id, course)["completed_lesson_ids"])
    out |= {
        "description": course.description, "objectives": course.objectives, "prerequisites": course.prerequisites,
        "reviewed_at": course.reviewed_at,
        "completion_rules": [
            f"Complete all {sum(l.required for l in course.lessons)} required lessons (including any practical exercises).",
            *([f"Pass the final assessment '{final.title}' with {final.pass_percent}% or more."] if final else []),
        ],
        "final_quiz": {"id": final.id, "title": final.title, "pass_percent": final.pass_percent} if final else None,
        "modules": [
            {"id": m.id, "title": m.title, "description": m.description,
             "lessons": [{"id": l.id, "title": l.title, "summary": l.summary, "estimated_minutes": l.estimated_minutes,
                          "required": l.required, "completed": l.id in done} for l in m.lessons]}
            for m in course.modules
        ],
        "announcements": [{"id": a.id, "title": a.title, "body": a.body, "created_at": a.created_at, "author": user_brief(a.author)}
                          for a in course.announcements[:5]],
    }
    return out


def lesson_resource_out(r) -> dict:
    return {"id": r.id, "name": r.name, "description": r.description, "kind": r.kind, "url": r.url if r.kind == "link" else None,
            "size_bytes": r.size_bytes, "mime_type": r.mime_type}


def lesson_out(db: Session, user: User, lesson: Lesson, course: Course, preview: bool) -> dict:
    lessons = course.lessons
    idx = next(i for i, l in enumerate(lessons) if l.id == lesson.id)
    prog = db.scalar(select(LessonProgress).where(LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson.id))
    exercises = [ex_svc.learner_view(e) | {"passed": ex_svc.has_passed(db, user.id, e.id)} for e in lesson.exercises]
    quizzes = [{"id": q.id, "title": q.title, "pass_percent": q.pass_percent, "attempts": attempt_count(db, q.id, user.id)}
               for q in lesson.quizzes]
    return {
        "id": lesson.id, "title": lesson.title, "summary": lesson.summary, "objectives": lesson.objectives, "content": lesson.content,
        "estimated_minutes": lesson.estimated_minutes, "required": lesson.required, "module": {"id": lesson.module.id, "title": lesson.module.title},
        "course": {"id": course.id, "slug": course.slug, "title": course.title}, "preview": preview,
        "status": prog.status if prog else "not_started",
        "resources": [lesson_resource_out(r) for r in lesson.resources], "exercises": exercises, "quizzes": quizzes,
        "prev_id": lessons[idx - 1].id if idx > 0 else None, "next_id": lessons[idx + 1].id if idx + 1 < len(lessons) else None,
        "position": idx + 1, "total_lessons": len(lessons),
    }


def quiz_staff_view(q: Quiz) -> dict:
    return {
        "id": q.id, "course_id": q.course_id, "lesson_id": q.lesson_id, "title": q.title, "description": q.description,
        "is_final": q.is_final, "pass_percent": q.pass_percent, "allow_retries": q.allow_retries, "max_attempts": q.max_attempts,
        "shuffle_questions": q.shuffle_questions, "version": q.version,
        "questions": [{"id": x.id, "text": x.text, "scenario": x.scenario, "qtype": x.qtype, "points": x.points, "explanation": x.explanation,
                       "options": [{"id": o.id, "text": o.text, "is_correct": o.is_correct} for o in x.options]} for x in q.questions],
    }
