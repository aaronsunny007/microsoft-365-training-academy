import pytest

from tests.conftest import build_course, client_for


@pytest.mark.parametrize("path", ["/api/trainer/courses", "/api/trainer/overview", "/api/trainer/learners", "/api/admin/users", "/api/admin/stats", "/api/admin/audit", "/api/admin/settings"])
def test_learner_is_blocked_from_staff_and_admin_endpoints(world, path):
    assert world["learner"].get(path).status_code == 403


@pytest.mark.parametrize("path", ["/api/admin/users", "/api/admin/stats", "/api/admin/audit", "/api/admin/courses"])
def test_trainer_is_blocked_from_admin_endpoints(world, path):
    assert world["trainer"].get(path).status_code == 403


def test_trainer_cannot_change_roles_or_create_admins(world):
    t = world["trainer"]
    me = t.get("/api/auth/me").json()
    assert t.patch(f"/api/admin/users/{me['id']}", json={"role": "admin"}).status_code == 403
    assert t.post("/api/admin/users", json={"email": "x@t.test", "full_name": "Xx Yy", "role": "admin", "password": "Valid-Passw0rd-1"}).status_code == 403
    assert t.get("/api/auth/me").json()["role"] == "trainer"


def test_trainer_cannot_edit_another_trainers_course(world):
    course = build_course(world)
    other = world["trainer2"]
    assert other.get(f"/api/trainer/courses/{course['id']}").status_code == 403
    assert other.patch(f"/api/trainer/courses/{course['id']}", json={"title": "Hijacked"}).status_code == 403
    assert other.post(f"/api/trainer/courses/{course['id']}/unpublish").status_code == 403
    assert other.get(f"/api/trainer/courses/{course['id']}/report").status_code == 403
    assert other.get(f"/api/trainer/lessons/{course['lessons'][0]['id']}").status_code == 403
    assert other.get(f"/api/trainer/quizzes/{course['quiz']['id']}").status_code == 403


def test_admin_can_manage_any_course(world):
    course = build_course(world)
    assert world["admin"].get(f"/api/trainer/courses/{course['id']}").status_code == 200
    assert world["admin"].post(f"/api/admin/courses/{course['id']}/status", json={"status": "draft"}).status_code == 200


def test_draft_course_is_hidden_from_learners(world):
    course = build_course(world, publish=False)
    l = world["learner"]
    assert l.get(f"/api/courses/{course['id']}").status_code == 404
    assert l.get("/api/courses").json()["total"] == 0
    assert l.post(f"/api/courses/{course['id']}/enrol").status_code == 404


def test_lessons_need_enrolment(world):
    course = build_course(world)
    lesson = course["lessons"][0]["id"]
    assert world["learner"].get(f"/api/lessons/{lesson}").status_code == 403
    assert world["learner"].post(f"/api/lessons/{lesson}/complete").status_code == 403


def test_learner_cannot_read_another_learners_attempt(world):
    course = build_course(world)
    l1, l2 = world["learner"], world["learner2"]
    l1.post(f"/api/courses/{course['id']}/enrol")
    from tests.conftest import correct_answers
    quiz = l1.get(f"/api/quizzes/{course['quiz']['id']}").json()
    a = l1.post(f"/api/quizzes/{quiz['id']}/attempts", json={"answers": correct_answers(course["quiz"])}).json()
    assert l1.get(f"/api/attempts/{a['id']}").status_code == 200
    assert l2.get(f"/api/attempts/{a['id']}").status_code == 404
    assert world["trainer"].get(f"/api/attempts/{a['id']}").status_code == 200
    assert world["trainer2"].get(f"/api/attempts/{a['id']}").status_code == 404


def test_admin_cannot_demote_or_deactivate_themselves(world):
    me = world["admin"].get("/api/auth/me").json()
    assert world["admin"].patch(f"/api/admin/users/{me['id']}", json={"role": "learner"}).status_code == 409
    assert world["admin"].patch(f"/api/admin/users/{me['id']}", json={"is_active": False}).status_code == 409


def test_no_public_registration():
    c = client_for()
    assert c.post("/api/auth/register", json={"email": "a@b.test", "password": "x"}).status_code in (404, 405)
