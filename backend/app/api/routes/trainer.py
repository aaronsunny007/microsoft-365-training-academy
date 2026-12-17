import re
import uuid
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile
from sqlalchemy import func, select

from app.core.config import get_settings
from app.core.deps import DB, Staff
from app.models import (AnswerOption, Course, CourseAnnouncement, CourseCategory, CourseModule, Enrolment, Exercise, Lesson,
                        LessonResource, Question, Quiz, QuizAttempt, TrainingAssignment, User, utcnow)
from app.schemas.assessment import QuizIn
from app.schemas.course import (AnnouncementIn, AssignmentIn, CourseIn, ExerciseIn, LessonIn, LinkResourceIn, ModuleIn, MoveIn)
from app.services import analytics
from app.services.common import assert_manage, audit, get_course_or_404
from app.services.presenters import course_card, lesson_resource_out, quiz_staff_view

router = APIRouter(prefix="/trainer", tags=["trainer"])

ALLOWED_UPLOADS = {
    ".csv": "text/csv", ".txt": "text/plain", ".md": "text/markdown", ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
}


def _slug(db, title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:60] or "course"
    slug, n = base, 2
    while db.scalar(select(Course.id).where(Course.slug == slug)):
        slug, n = f"{base}-{n}", n + 1
    return slug


def _check_category(db, category_id):
    if category_id and not db.get(CourseCategory, category_id):
        raise HTTPException(422, "Unknown category.")


def _own(db, user, course_id: str) -> Course:
    course = get_course_or_404(db, course_id)
    assert_manage(user, course)
    return course


def _module(db, user, module_id: str) -> CourseModule:
    m = db.get(CourseModule, module_id)
    if not m:
        raise HTTPException(404, "Module not found.")
    assert_manage(user, m.course)
    return m


def _lesson(db, user, lesson_id: str) -> Lesson:
    l = db.get(Lesson, lesson_id)
    if not l:
        raise HTTPException(404, "Lesson not found.")
    assert_manage(user, l.module.course)
    return l


# ---------- courses ----------
def _editor_view(db, course: Course) -> dict:
    enrolled = db.scalar(select(func.count()).select_from(Enrolment).where(Enrolment.course_id == course.id)) or 0
    return course_card(db, course) | {
        "description": course.description, "objectives": course.objectives, "prerequisites": course.prerequisites,
        "category_id": course.category_id, "enrolment_count": enrolled, "reviewed_at": course.reviewed_at,
        "modules": [{"id": m.id, "title": m.title, "description": m.description, "lessons": [
            {"id": l.id, "title": l.title, "summary": l.summary, "estimated_minutes": l.estimated_minutes, "required": l.required,
             "blocks": len(l.content), "exercises": len(l.exercises), "resources": len(l.resources), "quizzes": len(l.quizzes)} for l in m.lessons]}
            for m in course.modules],
        "quizzes": [{"id": q.id, "title": q.title, "is_final": q.is_final, "lesson_id": q.lesson_id, "questions": len(q.questions), "pass_percent": q.pass_percent} for q in course.quizzes],
    }


@router.get("/courses")
def my_courses(db: DB, user: Staff):
    return [_editor_view(db, c) for c in analytics.scoped_courses(db, user)]


@router.post("/courses", status_code=201)
def create_course(body: CourseIn, db: DB, user: Staff):
    _check_category(db, body.category_id)
    course = Course(**body.model_dump(), slug=_slug(db, body.title), owner_id=user.id, status="draft")
    db.add(course)
    audit(db, user, "course.create", "course", course.id, title=course.title)
    db.commit()
    return _editor_view(db, course)


@router.get("/courses/{course_id}")
def get_course(course_id: str, db: DB, user: Staff):
    return _editor_view(db, _own(db, user, course_id))


@router.patch("/courses/{course_id}")
def update_course(course_id: str, body: CourseIn, db: DB, user: Staff):
    course = _own(db, user, course_id)
    _check_category(db, body.category_id)
    for k, v in body.model_dump().items():
        setattr(course, k, v)
    db.commit()
    return _editor_view(db, course)


def _publish_problems(course: Course) -> list[str]:
    p = []
    if not course.objectives:
        p.append("add at least one learning objective")
    if not course.summary.strip():
        p.append("add a course summary")
    if not course.category_id:
        p.append("choose a category")
    if not course.lessons:
        p.append("add at least one module with a lesson")
    for l in course.lessons:
        if not l.content and not l.exercises:
            p.append(f"lesson '{l.title}' has no content")
    for q in course.quizzes:
        if not q.questions:
            p.append(f"assessment '{q.title}' has no questions")
    return p


@router.post("/courses/{course_id}/publish")
def publish(course_id: str, db: DB, user: Staff):
    course = _own(db, user, course_id)
    problems = _publish_problems(course)
    if problems:
        raise HTTPException(422, "This course cannot be published yet. Please " + "; ".join(problems) + ".")
    course.status, course.published_at = "published", course.published_at or utcnow()
    course.reviewed_at = utcnow()
    audit(db, user, "course.publish", "course", course.id, title=course.title)
    db.commit()
    return _editor_view(db, course)


@router.post("/courses/{course_id}/unpublish")
def unpublish(course_id: str, db: DB, user: Staff):
    course = _own(db, user, course_id)
    course.status = "draft"
    audit(db, user, "course.unpublish", "course", course.id, title=course.title)
    db.commit()
    return _editor_view(db, course)


@router.post("/courses/{course_id}/archive")
def archive(course_id: str, db: DB, user: Staff):
    course = _own(db, user, course_id)
    course.status = "archived"
    audit(db, user, "course.archive", "course", course.id, title=course.title)
    db.commit()
    return _editor_view(db, course)


# ---------- modules & lessons ----------
def _next_order(db, model, col, value) -> int:
    top = db.scalar(select(func.max(model.sort_order)).where(col == value))
    return 0 if top is None else top + 1


def _swap(items: list, item, direction: str) -> None:
    i = items.index(item)
    j = i - 1 if direction == "up" else i + 1
    if 0 <= j < len(items):
        items[i].sort_order, items[j].sort_order = items[j].sort_order, items[i].sort_order
        if items[i].sort_order == items[j].sort_order:  # defensive: legacy duplicate orders
            for n, it in enumerate(items):
                it.sort_order = n
            items[i].sort_order, items[j].sort_order = j, i


@router.post("/courses/{course_id}/modules", status_code=201)
def add_module(course_id: str, body: ModuleIn, db: DB, user: Staff):
    course = _own(db, user, course_id)
    m = CourseModule(course_id=course.id, sort_order=_next_order(db, CourseModule, CourseModule.course_id, course.id), **body.model_dump())
    db.add(m)
    db.commit()
    return _editor_view(db, course)


@router.patch("/modules/{module_id}")
def update_module(module_id: str, body: ModuleIn, db: DB, user: Staff):
    m = _module(db, user, module_id)
    m.title, m.description = body.title, body.description
    db.commit()
    return _editor_view(db, m.course)


@router.post("/modules/{module_id}/move")
def move_module(module_id: str, body: MoveIn, db: DB, user: Staff):
    m = _module(db, user, module_id)
    _swap(list(m.course.modules), m, body.direction)
    db.commit()
    db.refresh(m.course)
    return _editor_view(db, m.course)


@router.delete("/modules/{module_id}")
def delete_module(module_id: str, db: DB, user: Staff):
    m = _module(db, user, module_id)
    course = m.course
    if db.scalar(select(func.count()).select_from(Enrolment).where(Enrolment.course_id == course.id)) and course.status == "published":
        raise HTTPException(409, "Unpublish the course before deleting content that learners may be using.")
    db.delete(m)
    db.commit()
    db.refresh(course)
    return _editor_view(db, course)


@router.post("/modules/{module_id}/lessons", status_code=201)
def add_lesson(module_id: str, body: LessonIn, db: DB, user: Staff):
    m = _module(db, user, module_id)
    data = body.model_dump(exclude={"module_id", "content"})
    l = Lesson(module_id=m.id, sort_order=_next_order(db, Lesson, Lesson.module_id, m.id), content=[b.model_dump(exclude_none=True) for b in body.content], **data)
    db.add(l)
    db.commit()
    return _lesson_view(l)


def _lesson_view(l: Lesson) -> dict:
    return {
        "id": l.id, "module_id": l.module_id, "course_id": l.module.course_id, "title": l.title, "summary": l.summary, "objectives": l.objectives,
        "content": l.content, "estimated_minutes": l.estimated_minutes, "required": l.required,
        "resources": [lesson_resource_out(r) for r in l.resources],
        "exercises": [{"id": e.id, "title": e.title, "kind": e.kind, "config": e.config} for e in l.exercises],
        "quizzes": [{"id": q.id, "title": q.title, "questions": len(q.questions)} for q in l.quizzes],
    }


@router.get("/lessons/{lesson_id}")
def get_lesson(lesson_id: str, db: DB, user: Staff):
    return _lesson_view(_lesson(db, user, lesson_id))


@router.patch("/lessons/{lesson_id}")
def update_lesson(lesson_id: str, body: LessonIn, db: DB, user: Staff):
    l = _lesson(db, user, lesson_id)
    l.title, l.summary, l.objectives, l.estimated_minutes, l.required = body.title, body.summary, [o for o in body.objectives if o.strip()], body.estimated_minutes, body.required
    l.content = [b.model_dump(exclude_none=True) for b in body.content]
    if body.module_id and body.module_id != l.module_id:
        target = db.get(CourseModule, body.module_id)
        if not target or target.course_id != l.module.course_id:
            raise HTTPException(422, "Choose a module from the same course.")
        l.module_id, l.sort_order = target.id, _next_order(db, Lesson, Lesson.module_id, target.id)
    db.commit()
    db.refresh(l)
    return _lesson_view(l)


@router.post("/lessons/{lesson_id}/move")
def move_lesson(lesson_id: str, body: MoveIn, db: DB, user: Staff):
    l = _lesson(db, user, lesson_id)
    _swap(list(l.module.lessons), l, body.direction)
    db.commit()
    db.refresh(l.module.course)
    return _editor_view(db, l.module.course)


@router.delete("/lessons/{lesson_id}")
def delete_lesson(lesson_id: str, db: DB, user: Staff):
    l = _lesson(db, user, lesson_id)
    course = l.module.course
    if course.status == "published":
        raise HTTPException(409, "Unpublish the course before deleting lessons that learners may be using.")
    db.delete(l)
    db.commit()
    db.refresh(course)
    return _editor_view(db, course)


# ---------- resources ----------
@router.post("/lessons/{lesson_id}/resources/link", status_code=201)
def add_link(lesson_id: str, body: LinkResourceIn, db: DB, user: Staff):
    l = _lesson(db, user, lesson_id)
    r = LessonResource(lesson_id=l.id, kind="link", **body.model_dump())
    db.add(r)
    db.commit()
    return lesson_resource_out(r)


@router.post("/lessons/{lesson_id}/resources/file", status_code=201)
async def upload_file(lesson_id: str, db: DB, user: Staff, file: UploadFile = File(...), name: str = Form(""), description: str = Form("")):
    l = _lesson(db, user, lesson_id)
    s = get_settings()
    original = Path(file.filename or "file").name  # strip any client-supplied path
    ext = Path(original).suffix.lower()
    if ext not in ALLOWED_UPLOADS:
        raise HTTPException(415, f"File type '{ext or 'unknown'}' is not allowed. Allowed: " + ", ".join(sorted(ALLOWED_UPLOADS)))
    data = bytearray()
    while chunk := await file.read(64 * 1024):
        data += chunk
        if len(data) > s.max_upload_bytes:
            raise HTTPException(413, f"File is too large. The limit is {s.max_upload_bytes // (1024 * 1024)} MB.")
    if not data:
        raise HTTPException(422, "The file is empty.")
    s.storage_dir.mkdir(parents=True, exist_ok=True)
    storage_name = f"{uuid.uuid4().hex}{ext}"  # never use the client's name on disk
    (s.storage_dir / storage_name).write_bytes(bytes(data))
    r = LessonResource(lesson_id=l.id, kind="file", name=(name.strip() or original)[:160], description=description.strip()[:300],
                       storage_name=storage_name, mime_type=ALLOWED_UPLOADS[ext], size_bytes=len(data))
    db.add(r)
    db.commit()
    return lesson_resource_out(r)


@router.delete("/resources/{resource_id}", status_code=204)
def delete_resource(resource_id: str, db: DB, user: Staff):
    r = db.get(LessonResource, resource_id)
    if not r:
        raise HTTPException(404, "Resource not found.")
    assert_manage(user, r.lesson.module.course)
    if r.storage_name and not db.scalar(select(func.count()).select_from(LessonResource).where(LessonResource.storage_name == r.storage_name, LessonResource.id != r.id)):
        (get_settings().storage_dir / r.storage_name).unlink(missing_ok=True)
    db.delete(r)
    db.commit()


# ---------- exercises ----------
@router.post("/lessons/{lesson_id}/exercises", status_code=201)
def add_exercise(lesson_id: str, body: ExerciseIn, db: DB, user: Staff):
    l = _lesson(db, user, lesson_id)
    e = Exercise(lesson_id=l.id, **body.model_dump())
    db.add(e)
    db.commit()
    return {"id": e.id, "title": e.title, "kind": e.kind, "config": e.config}


@router.put("/exercises/{exercise_id}")
def update_exercise(exercise_id: str, body: ExerciseIn, db: DB, user: Staff):
    e = db.get(Exercise, exercise_id)
    if not e:
        raise HTTPException(404, "Exercise not found.")
    assert_manage(user, e.lesson.module.course)
    e.title, e.kind, e.config = body.title, body.kind, body.config
    db.commit()
    return {"id": e.id, "title": e.title, "kind": e.kind, "config": e.config}


@router.delete("/exercises/{exercise_id}", status_code=204)
def delete_exercise(exercise_id: str, db: DB, user: Staff):
    e = db.get(Exercise, exercise_id)
    if not e:
        raise HTTPException(404, "Exercise not found.")
    assert_manage(user, e.lesson.module.course)
    db.delete(e)
    db.commit()


# ---------- quizzes ----------
def _apply_quiz(db, quiz: Quiz, body: QuizIn) -> None:
    course = quiz.course
    if body.lesson_id:
        lesson = db.get(Lesson, body.lesson_id)
        if not lesson or lesson.module.course_id != course.id:
            raise HTTPException(422, "Choose a lesson from this course.")
    if body.is_final and body.lesson_id:
        raise HTTPException(422, "A final assessment belongs to the course, not a single lesson.")
    if body.is_final and any(q.is_final and q.id != quiz.id for q in course.quizzes):
        raise HTTPException(409, "This course already has a final assessment.")
    before = [(q.id, q.text, q.qtype, q.points, [(o.id, o.text, o.is_correct) for o in q.options]) for q in quiz.questions]
    for f in ("title", "description", "lesson_id", "is_final", "pass_percent", "allow_retries", "max_attempts", "shuffle_questions"):
        setattr(quiz, f, getattr(body, f))
    existing = {q.id: q for q in quiz.questions}
    keep: set[str] = set()
    for n, qi in enumerate(body.questions):
        q = existing.get(qi.id) if qi.id else None
        if q is None:
            q = Question(quiz_id=quiz.id)
            quiz.questions.append(q)
        q.text, q.scenario, q.qtype, q.points, q.explanation, q.sort_order = qi.text, qi.scenario, qi.qtype, qi.points, qi.explanation, n
        old = {o.id: o for o in q.options}
        new_opts = []
        for m, oi in enumerate(qi.options):
            o = old.get(oi.id) if oi.id else None
            if o is None:
                o = AnswerOption()
            o.text, o.is_correct, o.sort_order = oi.text, oi.is_correct, m
            new_opts.append(o)
        q.options = new_opts
        if qi.id in existing:
            keep.add(qi.id)
    for qid, q in existing.items():
        if qid not in keep:
            quiz.questions.remove(q)
    db.flush()
    after = [(q.id, q.text, q.qtype, q.points, [(o.id, o.text, o.is_correct) for o in q.options]) for q in quiz.questions]
    if before and before != after:
        quiz.version += 1  # attempts keep the version they were taken against


def _quiz(db, user, quiz_id) -> Quiz:
    q = db.get(Quiz, quiz_id)
    if not q:
        raise HTTPException(404, "Assessment not found.")
    assert_manage(user, q.course)
    return q


@router.post("/courses/{course_id}/quizzes", status_code=201)
def create_quiz(course_id: str, body: QuizIn, db: DB, user: Staff):
    course = _own(db, user, course_id)
    quiz = Quiz(course_id=course.id, title=body.title)
    db.add(quiz)
    db.flush()
    db.refresh(quiz)
    _apply_quiz(db, quiz, body)
    audit(db, user, "quiz.create", "quiz", quiz.id, title=quiz.title)
    db.commit()
    return quiz_staff_view(quiz)


@router.get("/quizzes/{quiz_id}")
def get_quiz(quiz_id: str, db: DB, user: Staff):
    return quiz_staff_view(_quiz(db, user, quiz_id))


@router.put("/quizzes/{quiz_id}")
def update_quiz(quiz_id: str, body: QuizIn, db: DB, user: Staff):
    quiz = _quiz(db, user, quiz_id)
    _apply_quiz(db, quiz, body)
    db.commit()
    db.refresh(quiz)
    return quiz_staff_view(quiz)


@router.delete("/quizzes/{quiz_id}", status_code=204)
def delete_quiz(quiz_id: str, db: DB, user: Staff):
    quiz = _quiz(db, user, quiz_id)
    audit(db, user, "quiz.delete", "quiz", quiz.id, title=quiz.title)
    db.delete(quiz)
    db.commit()


# ---------- reporting ----------
@router.get("/overview")
def overview(db: DB, user: Staff):
    return analytics.overview(db, user)


@router.get("/courses/{course_id}/report")
def report(course_id: str, db: DB, user: Staff):
    return analytics.course_report(db, _own(db, user, course_id))


@router.get("/courses/{course_id}/report.csv")
def report_csv(course_id: str, db: DB, user: Staff):
    course = _own(db, user, course_id)
    audit(db, user, "report.export", "course", course.id, title=course.title)
    db.commit()
    fname = re.sub(r"[^a-z0-9]+", "-", course.title.lower()).strip("-") + "-report.csv"
    return Response(analytics.report_csv(db, course), media_type="text/csv; charset=utf-8", headers={"Content-Disposition": f'attachment; filename="{fname}"'})


@router.get("/courses/{course_id}/attempts")
def course_attempts(course_id: str, db: DB, user: Staff):
    """Every assessment attempt on this course (newest first), for the trainer's results view."""
    course = _own(db, user, course_id)
    rows = db.scalars(select(QuizAttempt).join(Quiz, Quiz.id == QuizAttempt.quiz_id).where(Quiz.course_id == course.id).order_by(QuizAttempt.submitted_at.desc()).limit(500)).all()
    return [{"id": a.id, "learner_id": a.user_id, "learner": a.user.full_name, "quiz_title": a.quiz.title, "is_final": a.quiz.is_final, "attempt_no": a.attempt_no,
             "score": a.score, "max_score": a.max_score, "percent": a.percent, "passed": a.passed, "submitted_at": a.submitted_at} for a in rows]


@router.get("/learners")
def list_learners(db: DB, user: Staff):
    rows = db.scalars(select(User).where(User.role == "learner", User.is_active.is_(True))).all()
    return sorted(({"id": u.id, "name": u.full_name, "email": u.email, "department": u.profile.department if u.profile else ""} for u in rows), key=lambda r: r["name"].lower())


# ---------- assignments & announcements ----------
@router.get("/courses/{course_id}/assignments")
def list_assignments(course_id: str, db: DB, user: Staff):
    course = _own(db, user, course_id)
    rows = db.scalars(select(TrainingAssignment).where(TrainingAssignment.course_id == course.id).order_by(TrainingAssignment.due_date)).all()
    return [{"id": a.id, "learner": {"id": a.assigned_to.id, "name": a.assigned_to.full_name}, "due_date": a.due_date, "note": a.note} for a in rows]


@router.post("/courses/{course_id}/assignments", status_code=201)
def assign(course_id: str, body: AssignmentIn, db: DB, user: Staff):
    course = _own(db, user, course_id)
    if course.status != "published":
        raise HTTPException(409, "Publish the course before assigning it.")
    learners = db.scalars(select(User).where(User.id.in_(body.learner_ids), User.role == "learner", User.is_active.is_(True))).all()
    if len(learners) != len(set(body.learner_ids)):
        raise HTTPException(422, "Some selected learners could not be found.")
    created = 0
    for u in learners:
        a = db.scalar(select(TrainingAssignment).where(TrainingAssignment.course_id == course.id, TrainingAssignment.assigned_to_id == u.id))
        if a:
            a.due_date, a.note = body.due_date, body.note
        else:
            db.add(TrainingAssignment(course_id=course.id, assigned_to_id=u.id, assigned_by_id=user.id, due_date=body.due_date, note=body.note))
            created += 1
        if not db.scalar(select(Enrolment.id).where(Enrolment.user_id == u.id, Enrolment.course_id == course.id)):
            db.add(Enrolment(user_id=u.id, course_id=course.id))
    audit(db, user, "assignment.create", "course", course.id, learners=len(learners))
    db.commit()
    return {"assigned": len(learners), "new": created}


@router.delete("/assignments/{assignment_id}", status_code=204)
def delete_assignment(assignment_id: str, db: DB, user: Staff):
    a = db.get(TrainingAssignment, assignment_id)
    if not a:
        raise HTTPException(404, "Assignment not found.")
    assert_manage(user, a.course)
    db.delete(a)
    db.commit()


@router.get("/courses/{course_id}/announcements")
def list_announcements(course_id: str, db: DB, user: Staff):
    return [{"id": a.id, "title": a.title, "body": a.body, "created_at": a.created_at} for a in _own(db, user, course_id).announcements]


@router.post("/courses/{course_id}/announcements", status_code=201)
def post_announcement(course_id: str, body: AnnouncementIn, db: DB, user: Staff):
    course = _own(db, user, course_id)
    a = CourseAnnouncement(course_id=course.id, author_id=user.id, **body.model_dump())
    db.add(a)
    db.commit()
    return {"id": a.id, "title": a.title, "body": a.body, "created_at": a.created_at}
