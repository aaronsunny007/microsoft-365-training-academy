from sqlalchemy import select

from app.database.session import SessionLocal
from app.models import User
from tests.conftest import HEADERS, PASSWORD, client_for, make_user


def test_login_sets_http_only_cookie_and_returns_role(world):
    c = client_for()
    r = c.post("/api/auth/login", json={"email": "learner@t.test", "password": PASSWORD})
    assert r.status_code == 200 and r.json()["role"] == "learner"
    assert "httponly" in r.headers["set-cookie"].lower() and "samesite=lax" in r.headers["set-cookie"].lower()
    assert c.get("/api/auth/me").json()["email"] == "learner@t.test"


def test_passwords_are_hashed(world):
    with SessionLocal() as db:
        u = db.scalar(select(User).where(User.email == "learner@t.test"))
        assert PASSWORD not in u.password_hash and u.password_hash.startswith("$argon2")


def test_wrong_password_gives_generic_error(world):
    c = client_for()
    for email in ("learner@t.test", "nobody@t.test"):
        r = c.post("/api/auth/login", json={"email": email, "password": "wrong"})
        assert r.status_code == 401 and r.json()["error"]["message"] == "Incorrect email or password."


def test_login_rate_limit(world):
    c = client_for()
    codes = [c.post("/api/auth/login", json={"email": "learner@t.test", "password": "bad"}).status_code for _ in range(7)]
    assert codes[:5] == [401] * 5 and codes[5] == 429
    # even the right password is refused while blocked
    assert c.post("/api/auth/login", json={"email": "learner@t.test", "password": PASSWORD}).status_code == 429


def test_deactivated_account_cannot_sign_in(world):
    make_user("off@t.test", "learner", active=False)
    r = client_for().post("/api/auth/login", json={"email": "off@t.test", "password": PASSWORD})
    assert r.status_code == 403


def test_deactivation_ends_existing_sessions(world):
    assert world["admin"].patch(f"/api/admin/users/{world['learner_id']}", json={"is_active": False}).status_code == 200
    assert world["learner"].get("/api/auth/me").status_code == 401  # the old cookie stops working immediately
    assert client_for().post("/api/auth/login", json={"email": "learner@t.test", "password": PASSWORD}).status_code == 403


def test_unauthenticated_requests_rejected():
    c = client_for()
    assert c.get("/api/auth/me").status_code == 401
    assert c.get("/api/courses").status_code == 401


def test_csrf_header_required_for_writes(world):
    from fastapi.testclient import TestClient
    from app.main import app
    c = TestClient(app)  # no X-Requested-With
    assert c.post("/api/auth/login", json={"email": "learner@t.test", "password": PASSWORD}).status_code == 403


def test_logout_clears_session(world):
    c = world["learner"]
    assert c.post("/api/auth/logout").status_code == 204
    c.cookies.clear()
    assert c.get("/api/auth/me").status_code == 401


def test_change_password_validates_strength_and_current(world):
    c = world["learner"]
    assert c.post("/api/auth/change-password", json={"current_password": "nope", "new_password": "BrandNew-Pass-1"}).status_code == 400
    assert c.post("/api/auth/change-password", json={"current_password": PASSWORD, "new_password": "short"}).status_code == 422
    assert c.post("/api/auth/change-password", json={"current_password": PASSWORD, "new_password": "BrandNew-Pass-1"}).status_code == 204


def test_validation_errors_use_consistent_shape(world):
    r = client_for().post("/api/auth/login", json={"email": "ab", "password": "x"})
    body = r.json()
    assert r.status_code == 422 and body["error"]["code"] == "validation_error" and body["error"]["details"][0]["field"] == "email"
