import pytest
from types import SimpleNamespace as NS

from app.services.assessment import grade
from tests.conftest import QUESTIONS, build_course, correct_answers


def q(id, qtype, correct, wrong, points=1):
    opts = [NS(id=f"{id}-c{i}", is_correct=True) for i in range(correct)] + [NS(id=f"{id}-w{i}", is_correct=False) for i in range(wrong)]
    return NS(id=id, qtype=qtype, options=opts, points=points)


def test_grade_single_multiple_and_truefalse():
    qs = [q("a", "single", 1, 2), q("b", "multiple", 2, 1), q("c", "truefalse", 1, 1)]
    full = grade(qs, {"a": ["a-c0"], "b": ["b-c0", "b-c1"], "c": ["c-c0"]})
    assert [g["is_correct"] for g in full] == [True, True, True]
    partial = grade(qs, {"a": ["a-w0"], "b": ["b-c0"], "c": ["c-c0"]})  # multiple is all-or-nothing
    assert [g["is_correct"] for g in partial] == [False, False, True]
    assert grade(qs, {})[0]["points"] == 0  # unanswered scores zero


def test_grade_rejects_tampered_submissions():
    qs = [q("a", "single", 1, 2)]
    with pytest.raises(ValueError):
        grade(qs, {"nope": ["x"]})
    with pytest.raises(ValueError):
        grade(qs, {"a": ["not-an-option"]})
    with pytest.raises(ValueError):
        grade(qs, {"a": ["a-c0", "a-w0"]})


def test_quiz_view_never_reveals_answers(world):
    c = build_course(world)
    world["learner"].post(f"/api/courses/{c['id']}/enrol")
    body = world["learner"].get(f"/api/quizzes/{c['quiz']['id']}").text
    assert "is_correct" not in body and "explanation" not in body and "SUM adds" not in body


def test_submit_scores_on_server_and_returns_feedback(world):
    c = build_course(world)  # 5 points, pass mark 60%
    l = world["learner"]
    l.post(f"/api/courses/{c['id']}/enrol")
    qid = c["quiz"]["questions"][0]["id"]
    r = l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": correct_answers(c["quiz"], wrong=(qid,))}).json()
    assert (r["score"], r["max_score"], r["percent"], r["passed"], r["attempt_no"]) == (3, 5, 60.0, True, 1)  # 3/5 is exactly the pass mark
    first = r["questions"][0]
    assert first["is_correct"] is False and first["explanation"] == "SUM adds." and any(o["is_correct"] for o in first["options"])
    r2 = l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": {}}).json()
    assert (r2["score"], r2["passed"], r2["attempt_no"]) == (0, False, 2)
    history = l.get(f"/api/quizzes/{c['quiz']['id']}/attempts").json()
    assert [a["attempt_no"] for a in history] == [2, 1]


def test_client_cannot_supply_score_or_foreign_options(world):
    c = build_course(world)
    l = world["learner"]
    l.post(f"/api/courses/{c['id']}/enrol")
    r = l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": {}, "score": 5, "passed": True}).json()
    assert r["score"] == 0 and r["passed"] is False
    assert l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": {c["quiz"]["questions"][0]["id"]: ["bogus"]}}).status_code == 422


def test_retry_rules(world):
    c = build_course(world)
    t, l = world["trainer"], world["learner"]
    body = {**{k: c["quiz"][k] for k in ("title", "is_final", "pass_percent", "shuffle_questions")}, "allow_retries": False, "questions": c["quiz"]["questions"]}
    assert t.put(f"/api/trainer/quizzes/{c['quiz']['id']}", json=body).status_code == 200
    l.post(f"/api/courses/{c['id']}/enrol")
    assert l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": {}}).status_code == 201
    assert l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": {}}).status_code == 409
    assert l.get(f"/api/quizzes/{c['quiz']['id']}").json()["blocked_reason"]


def test_max_attempts_enforced(world):
    c = build_course(world)
    t, l = world["trainer"], world["learner"]
    body = {"title": "Final", "is_final": True, "pass_percent": 60, "max_attempts": 2, "questions": c["quiz"]["questions"]}
    t.put(f"/api/trainer/quizzes/{c['quiz']['id']}", json=body)
    l.post(f"/api/courses/{c['id']}/enrol")
    assert [l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": {}}).status_code for _ in range(3)] == [201, 201, 409]


def test_editing_questions_bumps_version_and_keeps_history(world):
    c = build_course(world)
    t, l = world["trainer"], world["learner"]
    l.post(f"/api/courses/{c['id']}/enrol")
    a = l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": correct_answers(c["quiz"])}).json()
    assert a["quiz_version"] == 1
    quiz = t.get(f"/api/trainer/quizzes/{c['quiz']['id']}").json()
    quiz["questions"][0]["text"] = "Which function totals numbers?"
    updated = t.put(f"/api/trainer/quizzes/{quiz['id']}", json=quiz).json()
    assert updated["version"] == 2 and updated["questions"][0]["id"] == quiz["questions"][0]["id"]
    assert l.get(f"/api/attempts/{a['id']}").json()["quiz_version"] == 1


def test_question_validation(world):
    c = build_course(world, final=False)
    t = world["trainer"]
    bad = {"title": "Bad quiz", "questions": [{"text": "Two correct for single?", "qtype": "single", "options": [{"text": "a", "is_correct": True}, {"text": "b", "is_correct": True}]}]}
    assert t.post(f"/api/trainer/courses/{c['id']}/quizzes", json=bad).status_code == 422
    bad["questions"][0] = {"text": "Multiple needs two", "qtype": "multiple", "options": [{"text": "a", "is_correct": True}, {"text": "b"}]}
    assert t.post(f"/api/trainer/courses/{c['id']}/quizzes", json=bad).status_code == 422


def test_course_completion_issues_certificate_only_when_all_rules_met(world):
    c = build_course(world)
    l = world["learner"]
    l.post(f"/api/courses/{c['id']}/enrol")
    for lesson in c["lessons"]:
        assert l.post(f"/api/lessons/{lesson['id']}/complete").json()["course_completed"] is False
    assert l.get("/api/me/certificates").json() == []
    qid = c["quiz"]["questions"][0]["id"]
    fail = l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": {}}).json()
    assert fail["passed"] is False and fail["course_completed"] is False and l.get("/api/me/certificates").json() == []
    ok = l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": correct_answers(c["quiz"])}).json()
    assert ok["passed"] and ok["course_completed"] and ok["certificate_id"]
    card = l.get(f"/api/courses/{c['id']}").json()["enrolment"]
    assert card["status"] == "completed" and card["progress_percent"] == 100 and card["completed_at"]
    cert = l.get(f"/api/certificates/{ok['certificate_id']}").json()
    assert cert["learner_name"] == "Lena Learner" and cert["reference"].startswith("ACAD-") and "not a Microsoft certification" in cert["disclaimer"]
    assert world["learner2"].get(f"/api/certificates/{ok['certificate_id']}").status_code == 404
    assert world["trainer"].get(f"/api/certificates/{ok['certificate_id']}").status_code == 200
    again = l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": correct_answers(c["quiz"])}).json()
    assert again["certificate_id"] == ok["certificate_id"] and len(l.get("/api/me/certificates").json()) == 1


def test_passing_quiz_first_then_finishing_lessons_also_completes(world):
    c = build_course(world)
    l = world["learner"]
    l.post(f"/api/courses/{c['id']}/enrol")
    l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": correct_answers(c["quiz"])})
    l.post(f"/api/lessons/{c['lessons'][0]['id']}/complete")
    last = l.post(f"/api/lessons/{c['lessons'][1]['id']}/complete").json()
    assert last["course_completed"] is True and last["certificate_id"]


def test_course_without_final_quiz_completes_on_lessons(world):
    c = build_course(world, final=False)
    l = world["learner"]
    l.post(f"/api/courses/{c['id']}/enrol")
    l.post(f"/api/lessons/{c['lessons'][0]['id']}/complete")
    assert l.post(f"/api/lessons/{c['lessons'][1]['id']}/complete").json()["course_completed"] is True
