"""Trainer/admin analytics. Every number is derived from stored enrolments, progress and attempts."""
import csv
import io
from datetime import timedelta

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.models import Course, Enrolment, Question, QuizAttempt, QuizResponse, User, utcnow
from app.services.progress import course_progress, final_quiz_ids

SUPPORT_SCORE = 60.0
INACTIVE_DAYS = 14

METRIC_DEFINITIONS = {
    "completion_rate": "Completed enrolments divided by all enrolments, across your courses.",
    "pass_rate": "Passed final-assessment attempts divided by all final-assessment attempts.",
    "avg_score": "Mean percentage across all final-assessment attempts.",
    "support": f"Active learners whose latest final attempt failed, whose best score is under {int(SUPPORT_SCORE)}%, or with no activity for {INACTIVE_DAYS}+ days.",
}


def _aware(dt):
    return dt if dt is None or dt.tzinfo else dt.replace(tzinfo=utcnow().tzinfo)


def scoped_courses(db: Session, user: User) -> list[Course]:
    q = select(Course).order_by(Course.title)
    if user.role != "admin":
        q = q.where(Course.owner_id == user.id)
    return list(db.scalars(q))


def learner_rows(db: Session, course: Course) -> list[dict]:
    finals = final_quiz_ids(course)
    rows = []
    now = utcnow()
    for e in db.scalars(select(Enrolment).where(Enrolment.course_id == course.id)):
        u = e.user
        prog = course_progress(db, u.id, course)
        attempts = list(db.scalars(select(QuizAttempt).where(QuizAttempt.user_id == u.id, QuizAttempt.quiz_id.in_(finals or [""])).order_by(QuizAttempt.submitted_at)))
        best = max((a.percent for a in attempts), default=None)
        last = attempts[-1] if attempts else None
        reasons = []
        if e.status != "completed":
            if last and not last.passed:
                reasons.append("Latest final assessment attempt not passed")
            if best is not None and best < SUPPORT_SCORE:
                reasons.append(f"Best score under {int(SUPPORT_SCORE)}%")
            if now - _aware(e.last_activity_at) > timedelta(days=INACTIVE_DAYS):
                reasons.append(f"No activity for {INACTIVE_DAYS}+ days")
        rows.append({
            "user_id": u.id, "name": u.full_name, "email": u.email, "department": u.profile.department if u.profile else "",
            "status": e.status, "progress_percent": 100 if e.status == "completed" else prog["percent"],
            "lessons_completed": prog["lessons_completed"], "lessons_required": prog["lessons_required"],
            "best_score": best, "attempts": len(attempts), "enrolled_at": e.enrolled_at, "completed_at": e.completed_at,
            "last_activity_at": e.last_activity_at, "needs_support": bool(reasons), "support_reasons": reasons,
        })
    return sorted(rows, key=lambda r: r["name"].lower())


def overview(db: Session, user: User) -> dict:
    courses = scoped_courses(db, user)
    ids = [c.id for c in courses] or [""]
    enrols = list(db.scalars(select(Enrolment).where(Enrolment.course_id.in_(ids))))
    final_ids = [q.id for c in courses for q in c.quizzes if q.is_final] or [""]
    attempts = list(db.scalars(select(QuizAttempt).where(QuizAttempt.quiz_id.in_(final_ids))))
    per_course, support, buckets = [], [], {"Not started": 0, "1–49%": 0, "50–99%": 0, "Completed": 0}
    for c in courses:
        rows = learner_rows(db, c)
        c_att = [a for a in attempts if a.quiz_id in final_quiz_ids(c)]
        per_course.append({
            "course_id": c.id, "title": c.title, "status": c.status, "enrolments": len(rows),
            "completed": sum(r["status"] == "completed" for r in rows),
            "avg_progress": round(sum(r["progress_percent"] for r in rows) / len(rows)) if rows else 0,
            "avg_score": round(sum(a.percent for a in c_att) / len(c_att), 1) if c_att else None,
            "pass_rate": round(100 * sum(a.passed for a in c_att) / len(c_att)) if c_att else None,
        })
        for r in rows:
            p = r["progress_percent"]
            buckets["Completed" if p >= 100 else "50–99%" if p >= 50 else "1–49%" if p > 0 else "Not started"] += 1
            if r["needs_support"]:
                support.append({**r, "course_id": c.id, "course_title": c.title})
    return {
        "totals": {
            "learners": len({e.user_id for e in enrols}), "courses": len(courses), "published_courses": sum(c.status == "published" for c in courses),
            "active_enrolments": sum(e.status == "active" for e in enrols), "completed_enrolments": sum(e.status == "completed" for e in enrols),
            "completion_rate": round(100 * sum(e.status == "completed" for e in enrols) / len(enrols)) if enrols else None,
            "pass_rate": round(100 * sum(a.passed for a in attempts) / len(attempts)) if attempts else None,
            "avg_score": round(sum(a.percent for a in attempts) / len(attempts), 1) if attempts else None,
        },
        "courses": per_course, "progress_distribution": [{"label": k, "value": v} for k, v in buckets.items()],
        "support": support, "definitions": METRIC_DEFINITIONS,
    }


def question_difficulty(db: Session, course: Course) -> list[dict]:
    ids = final_quiz_ids(course)
    if not ids:
        return []
    rows = db.execute(
        select(Question.id, Question.text, func.count(QuizResponse.id), func.sum(case((QuizResponse.is_correct.is_(True), 1), else_=0)))
        .join(QuizResponse, QuizResponse.question_id == Question.id).where(Question.quiz_id.in_(ids)).group_by(Question.id, Question.text)
    ).all()
    out = [{"question_id": qid, "text": text, "answered": n, "correct": int(c or 0), "percent_correct": round(100 * int(c or 0) / n)} for qid, text, n, c in rows if n]
    return sorted(out, key=lambda r: r["percent_correct"])


def course_report(db: Session, course: Course) -> dict:
    rows = learner_rows(db, course)
    return {
        "course": {"id": course.id, "title": course.title, "status": course.status},
        "summary": {
            "enrolments": len(rows), "completed": sum(r["status"] == "completed" for r in rows),
            "needs_support": sum(r["needs_support"] for r in rows),
            "avg_progress": round(sum(r["progress_percent"] for r in rows) / len(rows)) if rows else 0,
        },
        "learners": rows, "question_difficulty": question_difficulty(db, course),
    }


def _safe(v) -> str:
    s = "" if v is None else str(v)
    return "'" + s if s[:1] in ("=", "+", "-", "@", "\t", "\r") else s  # block CSV/Excel formula injection


def report_csv(db: Session, course: Course) -> str:
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Learner", "Email", "Department", "Status", "Progress %", "Lessons completed", "Lessons required", "Best final score %", "Final attempts", "Enrolled", "Completed", "Last activity", "Needs support"])
    for r in learner_rows(db, course):
        d = lambda x: x.strftime("%Y-%m-%d") if x else ""
        w.writerow([_safe(x) for x in [r["name"], r["email"], r["department"], r["status"], r["progress_percent"], r["lessons_completed"], r["lessons_required"],
                                       r["best_score"], r["attempts"], d(r["enrolled_at"]), d(r["completed_at"]), d(r["last_activity_at"]), "yes" if r["needs_support"] else "no"]])
    return buf.getvalue()

