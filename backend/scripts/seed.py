"""Seed the starter curriculum (always) and fictional demo accounts + activity (development only).

Usage (from backend/, after `alembic upgrade head`):  python -m scripts.seed
"""
import sys
from datetime import date, timedelta
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.database.session import SessionLocal
from app.models import (AnswerOption, Course, CourseAnnouncement, CourseCategory, CourseModule, Enrolment, Exercise, Lesson, LessonProgress,
                        LessonResource, Question, Quiz, QuizAttempt, TrainingAssignment, User, UserProfile, utcnow)
from app.schemas.assessment import QuizIn
from app.schemas.course import Block, ExerciseIn
from app.services import assessment as qs
from app.services.common import audit
from app.services.progress import course_progress, issue_certificate
from scripts.content import excel, powerpoint, teams, word

COURSES = [excel.COURSE, word.COURSE, powerpoint.COURSE, teams.COURSE]
APP_KEYS = {"Microsoft Excel": "excel", "Microsoft Word": "word", "Microsoft PowerPoint": "powerpoint", "Teams and OneDrive": "teams"}
MIME = {".csv": "text/csv", ".md": "text/markdown", ".txt": "text/plain"}

DEMO_LEARNERS = [  # fictional people only
    ("Priya Nair", "priya.nair", "Learning and Development", "Learning Coordinator"), ("Tom Brennan", "tom.brennan", "Facilities", "Facilities Officer"),
    ("Aoife Gallagher", "aoife.gallagher", "Communications", "Communications Officer"), ("Marcus Reid", "marcus.reid", "Finance", "Finance Assistant"),
    ("Sana Malik", "sana.malik", "IT Support", "Service Desk Analyst"), ("Ciaran Doyle", "ciaran.doyle", "Facilities", "Site Supervisor"),
    ("Leila Haddad", "leila.haddad", "Communications", "Engagement Officer"), ("Owen Price", "owen.price", "Finance", "Budget Analyst"),
]


def validate_content() -> None:
    """Fail fast if any seed content would be rejected by the API's own schemas."""
    for c in COURSES:
        for m in c["modules"]:
            for l in m["lessons"]:
                for b in l["content"]:
                    Block.model_validate(b)
                for e in l.get("exercises", []):
                    ExerciseIn.model_validate(e)
                if l.get("quiz"):
                    QuizIn.model_validate(l["quiz"])
        QuizIn.model_validate(c["final_quiz"])


def write_resource_files(resource: dict) -> str:
    d = get_settings().storage_dir
    d.mkdir(parents=True, exist_ok=True)
    (d / resource["filename"]).write_text(resource["text"], encoding="utf-8")
    return resource["filename"]


def add_quiz(db: Session, course: Course, spec: dict, lesson: Lesson | None = None) -> Quiz:
    q = Quiz(course_id=course.id, lesson_id=lesson.id if lesson else None, title=spec["title"], description=spec["description"], pass_percent=spec["pass_percent"],
             is_final=spec["is_final"], allow_retries=spec["allow_retries"], shuffle_questions=spec["shuffle_questions"])
    for n, qd in enumerate(spec["questions"]):
        qq = Question(text=qd["text"], scenario=qd["scenario"], qtype=qd["qtype"], points=qd["points"], explanation=qd["explanation"], sort_order=n)
        qq.options = [AnswerOption(text=o["text"], is_correct=o["is_correct"], sort_order=i) for i, o in enumerate(qd["options"])]
        q.questions.append(qq)
    db.add(q)
    return q


def seed_course(db: Session, spec: dict, owner: User, categories: dict[str, CourseCategory]) -> Course:
    c = Course(slug=spec["slug"], title=spec["title"], summary=spec["summary"], description=spec["description"], level=spec["level"], status="published",
               category_id=categories[spec["category"]].id, owner_id=owner.id, estimated_minutes=spec["minutes"], objectives=spec["objectives"],
               prerequisites=spec["prerequisites"], published_at=utcnow(), reviewed_at=utcnow())
    db.add(c)
    for mi, m in enumerate(spec["modules"]):
        mod = CourseModule(title=m["title"], description=m["description"], sort_order=mi)
        c.modules.append(mod)
        for li, l in enumerate(m["lessons"]):
            lesson = Lesson(title=l["title"], summary=l["summary"], objectives=l["objectives"], content=l["content"], estimated_minutes=l["minutes"], sort_order=li)
            mod.lessons.append(lesson)
            for r in l.get("resources", []):
                fname = write_resource_files(r)
                lesson.resources.append(LessonResource(name=r["name"], description=r["description"], kind="file", storage_name=fname,
                                                       mime_type=MIME[Path(fname).suffix], size_bytes=len(r["text"].encode())))
            for e in l.get("exercises", []):
                lesson.exercises.append(Exercise(title=e["title"], kind=e["kind"], config=e["config"]))
    db.flush()
    for m, mspec in zip(c.modules, spec["modules"]):
        for lesson, lspec in zip(m.lessons, mspec["lessons"]):
            if lspec.get("quiz"):
                add_quiz(db, c, lspec["quiz"], lesson)
    add_quiz(db, c, spec["final_quiz"])
    db.flush()
    return c


def seed_content(db: Session, owner: User) -> list[Course]:
    validate_content()
    cats = {}
    for i, (name, key) in enumerate(APP_KEYS.items()):
        cat = db.scalar(select(CourseCategory).where(CourseCategory.name == name)) or CourseCategory(name=name, app_key=key, sort_order=i, description=f"{name} training")
        db.add(cat)
        cats[name] = cat
    db.flush()
    out = []
    for spec in COURSES:
        if not db.scalar(select(Course.id).where(Course.slug == spec["slug"])):
            out.append(seed_course(db, spec, owner, cats))
    db.commit()
    return out


# ---------- demo activity (development only) ----------
def _user(db: Session, email: str, name: str, role: str, password: str, dept="", title="") -> User:
    u = db.scalar(select(User).where(User.email == email))
    if u:
        return u
    u = User(email=email, password_hash=hash_password(password), role=role)
    u.profile = UserProfile(full_name=name, department=dept, job_title=title)
    db.add(u)
    db.flush()
    return u


def _enrol(db, user, course, days_ago: int) -> Enrolment:
    e = db.scalar(select(Enrolment).where(Enrolment.user_id == user.id, Enrolment.course_id == course.id))
    if not e:
        when = utcnow() - timedelta(days=days_ago)
        e = Enrolment(user_id=user.id, course_id=course.id, enrolled_at=when, last_activity_at=when)
        db.add(e)
        db.flush()
    return e


def _lessons(db, user, course, n: int, last_days_ago: int) -> None:
    for i, l in enumerate([x for x in course.lessons if x.required][:n]):
        when = utcnow() - timedelta(days=last_days_ago + (n - i))
        db.add(LessonProgress(user_id=user.id, lesson_id=l.id, status="completed", completed_at=when, last_viewed_at=when))
    e = _enrol(db, user, course, 30)
    e.last_activity_at = utcnow() - timedelta(days=last_days_ago)
    db.flush()


def _attempt(db, user, course, fraction: float, days_ago: int) -> None:
    quiz = next(q for q in course.quizzes if q.is_final)
    qs_ = list(quiz.questions)
    right = round(fraction * len(qs_))
    answers = {}
    for i, q in enumerate(qs_):
        pick = [o.id for o in q.options if o.is_correct] if i < right else [next(o.id for o in q.options if not o.is_correct)]
        answers[q.id] = pick[:1] if q.qtype != "multiple" else pick
    a = qs.submit_attempt(db, user, quiz, answers)
    a.submitted_at = utcnow() - timedelta(days=days_ago)
    e = _enrol(db, user, course, 30)
    e.last_activity_at = a.submitted_at
    if e.status == "completed":
        e.completed_at = a.submitted_at
        cert = issue_certificate(db, user.id, course.id)
        cert.issued_at = a.submitted_at
    db.commit()


def seed_demo(db: Session, courses: dict[str, Course], trainer: User, password: str, s) -> None:
    exc, wrd, ppt, tms = (courses[k] for k in ("excel-fundamentals", "word-professional-documents", "powerpoint-effective-presentations", "teams-onedrive-collaboration"))
    people = {slug: _user(db, f"{slug}@academy.test", name, "learner", password, dept, title) for name, slug, dept, title in DEMO_LEARNERS}
    alex = db.scalar(select(User).where(User.email == s.demo_learner_email))
    n = lambda c: sum(l.required for l in c.lessons)
    # Priya: Excel complete, Word half way
    _lessons(db, people["priya.nair"], exc, n(exc), 21); _attempt(db, people["priya.nair"], exc, 1.0, 20); _lessons(db, people["priya.nair"], wrd, 3, 3)
    _lessons(db, people["tom.brennan"], exc, 5, 2)
    _lessons(db, people["aoife.gallagher"], exc, n(exc), 12); _attempt(db, people["aoife.gallagher"], exc, 0.5, 11); _attempt(db, people["aoife.gallagher"], exc, 0.75, 9)
    _lessons(db, people["marcus.reid"], exc, 2, 20)  # inactive
    _lessons(db, people["sana.malik"], exc, n(exc), 6); _attempt(db, people["sana.malik"], exc, 0.375, 5)
    _lessons(db, people["ciaran.doyle"], ppt, 3, 4)
    _lessons(db, people["leila.haddad"], tms, n(tms), 15); _attempt(db, people["leila.haddad"], tms, 0.875, 14)
    _lessons(db, people["owen.price"], wrd, n(wrd), 7); _attempt(db, people["owen.price"], wrd, 0.625, 6)
    # the demo learner: finished Teams (certificate visible), partly through Excel, Word assigned
    _lessons(db, alex, tms, n(tms), 10); _attempt(db, alex, tms, 1.0, 9)
    _lessons(db, alex, exc, 2, 1)
    _enrol(db, alex, wrd, 1)
    for who, c, days in (("tom.brennan", exc, 7), ("marcus.reid", exc, 5)):
        db.add(TrainingAssignment(course_id=c.id, assigned_to_id=people[who].id, assigned_by_id=trainer.id, due_date=date.today() + timedelta(days=days), note="Please complete before the team workshop."))
    db.add(TrainingAssignment(course_id=wrd.id, assigned_to_id=alex.id, assigned_by_id=trainer.id, due_date=date.today() + timedelta(days=14), note="Part of your onboarding digital skills plan."))
    db.add(CourseAnnouncement(course_id=exc.id, author_id=trainer.id, title="Welcome to Excel Fundamentals", body="Work through the lessons in order. The interactive lab checks your formulas and explains any mistakes. Ask in the team channel if you get stuck."))
    audit(db, trainer, "seed.demo", "system", "", note="fictional demo data")
    db.commit()


def main() -> None:
    s = get_settings()
    with SessionLocal() as db:
        owner = None
        if s.env == "development":
            if not s.demo_password:
                sys.exit("Set DEMO_PASSWORD in backend/.env (see .env.example) to create the development demo accounts.")
            _user(db, s.demo_admin_email, "Morgan Admin", "admin", s.demo_password, "Digital Skills", "Platform Administrator")
            owner = _user(db, s.demo_trainer_email, "Jordan Trainer", "trainer", s.demo_password, "Digital Skills", "IT Trainer")
            _user(db, s.demo_learner_email, "Alex Learner", "learner", s.demo_password, "Communications", "Project Officer")
            db.commit()
        else:
            owner = db.scalar(select(User).where(User.role == "admin"))
            if not owner:
                sys.exit("No administrator exists to own the starter courses. Create one first.")
        fresh = seed_content(db, owner)
        print(f"Starter courses added: {len(fresh)}")
        if s.env == "development" and fresh and not db.scalar(select(QuizAttempt.id)):
            courses = {c.slug: c for c in db.scalars(select(Course))}
            seed_demo(db, courses, owner, s.demo_password, s)
            print("Fictional demo learners and activity added (development only).")
        print("Done.")


if __name__ == "__main__":
    main()
