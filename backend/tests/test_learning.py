from tests.conftest import QUESTIONS, build_course, correct_answers, client_for


def test_catalogue_search_filter_and_pagination(world):
    build_course(world)
    l = world["learner"]
    assert l.get("/api/courses?q=excel").json()["total"] == 1
    assert l.get("/api/courses?q=zzzz").json()["total"] == 0
    assert l.get("/api/courses?level=advanced").json()["total"] == 0
    assert l.get(f"/api/courses?category_id={world['category']}").json()["total"] == 1
    assert l.get("/api/courses?page_size=1&sort=duration").json()["page_size"] == 1
    assert l.get("/api/courses?level=nonsense").status_code == 422


def test_enrolment_is_created_once(world):
    c = build_course(world)
    l = world["learner"]
    assert l.post(f"/api/courses/{c['id']}/enrol").status_code == 201
    assert l.post(f"/api/courses/{c['id']}/enrol").status_code == 201
    assert len(l.get("/api/me/enrolments").json()) == 1


def test_self_enrolment_can_be_disabled_by_admin(world):
    c = build_course(world)
    world["admin"].put("/api/admin/settings", json={"organisation_name": "Org", "certificate_signatory": "Boss", "allow_self_enrolment": False})
    assert world["learner"].post(f"/api/courses/{c['id']}/enrol").status_code == 403


def test_lesson_progress_persists_across_sessions(world):
    c = build_course(world)
    l = world["learner"]
    l.post(f"/api/courses/{c['id']}/enrol")
    lesson = c["lessons"][0]["id"]
    assert l.get(f"/api/lessons/{lesson}").json()["status"] == "not_started"
    l.post(f"/api/lessons/{lesson}/visit")
    assert l.get(f"/api/lessons/{lesson}").json()["status"] == "in_progress"
    r = l.post(f"/api/lessons/{lesson}/complete").json()
    assert r["progress"]["lessons_completed"] == 1 and r["progress"]["percent"] == 33  # 1 of (2 lessons + 1 final quiz)
    fresh = client_for("learner@t.test")  # a brand-new session, as if the learner left and came back
    assert fresh.get(f"/api/lessons/{lesson}").json()["status"] == "completed"
    assert fresh.get(f"/api/courses/{c['id']}/progress").json()["progress"]["completed_lesson_ids"] == [lesson]
    d = fresh.get("/api/me/dashboard").json()
    assert d["stats"]["lessons_completed"] == 1 and d["continue"]["lesson"]["id"] == c["lessons"][1]["id"]


def test_lesson_navigation_links(world):
    c = build_course(world)
    world["learner"].post(f"/api/courses/{c['id']}/enrol")
    first = world["learner"].get(f"/api/lessons/{c['lessons'][0]['id']}").json()
    assert first["prev_id"] is None and first["next_id"] == c["lessons"][1]["id"] and first["position"] == 1


def test_exercise_must_pass_before_lesson_can_complete(world):
    c = build_course(world)
    t, l = world["trainer"], world["learner"]
    lesson = c["lessons"][0]["id"]
    cfg = {"instructions": ["Total B1:B2 in B3"], "dataset": {"B1": 2, "B2": 3},
           "checks": [{"id": "sum", "type": "value", "cell": "B3", "expected": 5, "description": "B3 shows 5"}, {"id": "fn", "type": "function", "cell": "B3", "function": "SUM", "description": "B3 uses SUM"}]}
    ex = t.post(f"/api/trainer/lessons/{lesson}/exercises", json={"title": "Total", "kind": "excel", "config": cfg}).json()
    l.post(f"/api/courses/{c['id']}/enrol")
    view = l.get(f"/api/lessons/{lesson}").json()["exercises"][0]
    assert "expected" not in str(view["config"]["checks"]), "expected answers must not reach the learner"
    assert l.post(f"/api/lessons/{lesson}/complete").status_code == 409
    bad = l.post(f"/api/exercises/{ex['id']}/submissions", json={"cells": {"B1": "2", "B2": "3", "B3": "5"}}).json()
    assert bad["passed"] is False and [r["passed"] for r in bad["results"]] == [True, False]  # typed 5 but did not use SUM
    wrong = l.post(f"/api/exercises/{ex['id']}/submissions", json={"cells": {"B1": "2", "B2": "3", "B3": "=SUM(B1:B1)"}}).json()
    assert wrong["passed"] is False
    good = l.post(f"/api/exercises/{ex['id']}/submissions", json={"cells": {"B1": "2", "B2": "3", "B3": "=SUM(B1:B2)"}}).json()
    assert good["passed"] is True and good["attempt_no"] == 3
    assert l.post(f"/api/lessons/{lesson}/complete").status_code == 200


def test_staff_preview_does_not_record_progress(world):
    c = build_course(world)
    t = world["trainer"]
    lesson = c["lessons"][0]["id"]
    assert t.get(f"/api/lessons/{lesson}").json()["preview"] is True
    assert t.post(f"/api/lessons/{lesson}/complete").status_code == 400


def test_dashboard_numbers_come_from_data(world):
    c = build_course(world)
    l = world["learner"]
    empty = l.get("/api/me/dashboard").json()
    assert empty["stats"]["enrolled"] == 0 and empty["courses"] == [] and len(empty["recommended"]) == 1
    l.post(f"/api/courses/{c['id']}/enrol")
    d = l.get("/api/me/dashboard").json()
    assert d["stats"]["enrolled"] == 1 and d["stats"]["overall_progress"] == 0 and d["recommended"] == []


def test_assignment_auto_enrols_and_appears_on_dashboard(world):
    c = build_course(world)
    r = world["trainer"].post(f"/api/trainer/courses/{c['id']}/assignments", json={"learner_ids": [world["learner_id"]], "due_date": "2030-01-31", "note": "Please finish"})
    assert r.status_code == 201
    d = world["learner"].get("/api/me/dashboard").json()
    assert d["assignments"][0]["due_date"] == "2030-01-31" and d["stats"]["enrolled"] == 1
    assert world["trainer"].post(f"/api/trainer/courses/{c['id']}/assignments", json={"learner_ids": [world["trainer_id"]]}).status_code == 422
