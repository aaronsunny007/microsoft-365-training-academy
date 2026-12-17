import os
import tempfile
from pathlib import Path

_tmp = Path(tempfile.mkdtemp(prefix="academy-test-"))
os.environ.update(ENV="test", DATABASE_URL=f"sqlite:///{(_tmp / 'test.db').as_posix()}", SECRET_KEY="test-secret-" + "k" * 32,
                  STORAGE_DIR=str(_tmp / "files"), MAX_UPLOAD_BYTES="1024")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

import app.models  # noqa: E402,F401
from app.core.security import hash_password, login_limiter  # noqa: E402
from app.database.session import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import CourseCategory, User, UserProfile  # noqa: E402

PASSWORD = "Test-Passw0rd-2026"
HEADERS = {"X-Requested-With": "XMLHttpRequest"}


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    login_limiter.clear_all()
    yield


def make_user(email: str, role: str, name: str = "Test User", active: bool = True) -> str:
    with SessionLocal() as db:
        u = User(email=email, password_hash=hash_password(PASSWORD), role=role, is_active=active)
        u.profile = UserProfile(full_name=name, department="Testing")
        db.add(u)
        db.commit()
        return u.id


def client_for(email: str | None = None) -> TestClient:
    c = TestClient(app, headers=HEADERS)
    if email:
        r = c.post("/api/auth/login", json={"email": email, "password": PASSWORD})
        assert r.status_code == 200, r.text
    return c


@pytest.fixture
def world():
    ids = {
        "admin_id": make_user("admin@t.test", "admin", "Ada Admin"), "trainer_id": make_user("trainer@t.test", "trainer", "Tara Trainer"),
        "trainer2_id": make_user("trainer2@t.test", "trainer", "Theo Trainer"), "learner_id": make_user("learner@t.test", "learner", "Lena Learner"),
        "learner2_id": make_user("learner2@t.test", "learner", "Liam Learner"),
    }
    with SessionLocal() as db:
        cat = CourseCategory(name="Microsoft Excel", app_key="excel")
        db.add(cat)
        db.commit()
        ids["category"] = cat.id
    return ids | {c: client_for(f"{c}@t.test") for c in ("admin", "trainer", "trainer2", "learner", "learner2")}


QUESTIONS = [
    {"text": "Which function adds numbers?", "qtype": "single", "points": 2, "explanation": "SUM adds.", "options": [{"text": "SUM", "is_correct": True}, {"text": "MIN"}, {"text": "IF"}]},
    {"text": "Select the counting functions.", "qtype": "multiple", "points": 2, "explanation": "COUNT and COUNTA count.", "options": [{"text": "COUNT", "is_correct": True}, {"text": "COUNTA", "is_correct": True}, {"text": "SUM"}]},
    {"text": "A workbook can hold several worksheets.", "qtype": "truefalse", "points": 1, "explanation": "Yes.", "options": [{"text": "True", "is_correct": True}, {"text": "False"}]},
]


def build_course(w, publish=True, final=True) -> dict:
    t = w["trainer"]
    c = t.post("/api/trainer/courses", json={"title": "Test Excel Course", "summary": "Summary", "objectives": ["Do a thing"], "category_id": w["category"], "level": "beginner"}).json()
    t.post(f"/api/trainer/courses/{c['id']}/modules", json={"title": "Module one"})
    mod = t.get(f"/api/trainer/courses/{c['id']}").json()["modules"][0]
    lessons = [t.post(f"/api/trainer/modules/{mod['id']}/lessons", json={"title": f"Lesson {i}", "content": [{"type": "text", "text": "Hello"}]}).json() for i in (1, 2)]
    quiz = None
    if final:
        quiz = t.post(f"/api/trainer/courses/{c['id']}/quizzes", json={"title": "Final", "is_final": True, "pass_percent": 60, "questions": QUESTIONS}).json()
        assert quiz.get("id"), quiz
    if publish:
        r = t.post(f"/api/trainer/courses/{c['id']}/publish")
        assert r.status_code == 200, r.text
    return {"id": c["id"], "lessons": lessons, "quiz": quiz, "module": mod["id"]}


def correct_answers(quiz: dict, wrong=()) -> dict:
    out = {}
    for q in quiz["questions"]:
        opts = q["options"]
        out[q["id"]] = [next(o["id"] for o in opts if not o["is_correct"])] if q["id"] in wrong else [o["id"] for o in opts if o["is_correct"]]
    return out
