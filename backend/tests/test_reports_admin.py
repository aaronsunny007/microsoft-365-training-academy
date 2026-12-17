import io

from tests.conftest import PASSWORD, build_course, correct_answers, client_for


def test_trainer_overview_and_report_reflect_real_records(world):
    c = build_course(world)
    l, l2 = world["learner"], world["learner2"]
    for cl in (l, l2):
        cl.post(f"/api/courses/{c['id']}/enrol")
    for lesson in c["lessons"]:
        l.post(f"/api/lessons/{lesson['id']}/complete")
    l.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": correct_answers(c["quiz"])})
    l2.post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": {}})
    ov = world["trainer"].get("/api/trainer/overview").json()
    t = ov["totals"]
    assert (t["learners"], t["courses"], t["active_enrolments"], t["completed_enrolments"]) == (2, 1, 1, 1)
    assert t["completion_rate"] == 50 and t["pass_rate"] == 50 and t["avg_score"] == 50.0
    rep = world["trainer"].get(f"/api/trainer/courses/{c['id']}/report").json()
    by = {r["name"]: r for r in rep["learners"]}
    assert by["Lena Learner"]["status"] == "completed" and by["Lena Learner"]["best_score"] == 100.0
    assert by["Liam Learner"]["needs_support"] is True and "Latest final assessment attempt not passed" in by["Liam Learner"]["support_reasons"]
    assert rep["question_difficulty"][0]["percent_correct"] <= rep["question_difficulty"][-1]["percent_correct"]
    assert world["trainer2"].get("/api/trainer/overview").json()["totals"]["learners"] == 0  # other trainers see none of this


def test_csv_export_is_scoped_and_formula_safe(world):
    c = build_course(world)
    from app.database.session import SessionLocal
    from app.models import UserProfile
    with SessionLocal() as db:
        p = db.query(UserProfile).filter_by(user_id=world["learner_id"]).one()
        p.full_name = "=HYPERLINK(\"http://evil\")"
        db.commit()
    world["learner"].post(f"/api/courses/{c['id']}/enrol")
    r = world["trainer"].get(f"/api/trainer/courses/{c['id']}/report.csv")
    assert r.status_code == 200 and r.headers["content-type"].startswith("text/csv") and "attachment" in r.headers["content-disposition"]
    lines = r.text.strip().splitlines()
    assert lines[0].startswith("Learner,Email") and len(lines) == 2
    assert "'=HYPERLINK" in lines[1] and ",=HYPERLINK" not in lines[1]
    assert world["trainer2"].get(f"/api/trainer/courses/{c['id']}/report.csv").status_code == 403


def test_publish_validation_and_unpublish(world):
    t = world["trainer"]
    c = t.post("/api/trainer/courses", json={"title": "Empty course"}).json()
    r = t.post(f"/api/trainer/courses/{c['id']}/publish")
    assert r.status_code == 422 and "learning objective" in r.json()["error"]["message"]
    built = build_course(world)
    assert t.post(f"/api/trainer/courses/{built['id']}/unpublish").json()["status"] == "draft"
    assert world["learner"].get(f"/api/courses/{built['id']}").status_code == 404


def test_unpublish_preserves_learner_records_but_blocks_access(world):
    c = build_course(world)
    l = world["learner"]
    l.post(f"/api/courses/{c['id']}/enrol")
    l.post(f"/api/lessons/{c['lessons'][0]['id']}/complete")
    world["trainer"].post(f"/api/trainer/courses/{c['id']}/unpublish")
    assert l.get(f"/api/lessons/{c['lessons'][0]['id']}").status_code == 403
    assert len(l.get("/api/me/enrolments").json()) == 1
    assert world["trainer"].get(f"/api/trainer/courses/{c['id']}/report").json()["learners"][0]["lessons_completed"] == 1


def test_lesson_content_blocks_are_validated(world):
    c = build_course(world)
    t = world["trainer"]
    mod = c["module"]
    bad = t.post(f"/api/trainer/modules/{mod}/lessons", json={"title": "Bad", "content": [{"type": "link", "label": "x", "url": "javascript:alert(1)"}]})
    assert bad.status_code == 422
    assert t.post(f"/api/trainer/modules/{mod}/lessons", json={"title": "Bad", "content": [{"type": "image", "url": "https://x.test/a.png"}]}).status_code == 422


def test_reorder_lessons_and_modules(world):
    c = build_course(world, publish=False)
    t = world["trainer"]
    l1, l2 = c["lessons"]
    t.post(f"/api/trainer/lessons/{l2['id']}/move", json={"direction": "up"})
    titles = [l["title"] for l in t.get(f"/api/trainer/courses/{c['id']}").json()["modules"][0]["lessons"]]
    assert titles == ["Lesson 2", "Lesson 1"]


def test_upload_rules_and_download_access(world):
    c = build_course(world)
    t, l, l2 = world["trainer"], world["learner"], world["learner2"]
    lesson = c["lessons"][0]["id"]
    url = f"/api/trainer/lessons/{lesson}/resources/file"
    assert t.post(url, files={"file": ("virus.exe", b"MZ", "application/octet-stream")}).status_code == 415
    assert t.post(url, files={"file": ("big.csv", b"a" * 2048, "text/csv")}).status_code == 413  # test limit is 1 KB
    assert t.post(url, files={"file": ("../../evil.csv", b"", "text/csv")}).status_code == 422
    ok = t.post(url, files={"file": ("../../data.csv", b"a,b\n1,2\n", "text/csv")}, data={"name": "Sample data"})
    assert ok.status_code == 201 and ok.json()["name"] == "Sample data"
    rid = ok.json()["id"]
    l.post(f"/api/courses/{c['id']}/enrol")
    d = l.get(f"/api/resources/{rid}/download")
    assert d.status_code == 200 and d.content == b"a,b\n1,2\n" and d.headers["x-content-type-options"] == "nosniff"
    assert l2.get(f"/api/resources/{rid}/download").status_code == 403  # not enrolled
    assert "storage_name" not in l.get(f"/api/lessons/{lesson}").text
    assert world["trainer2"].post(f"/api/trainer/lessons/{lesson}/resources/link", json={"name": "x link", "url": "https://learn.microsoft.com"}).status_code == 403


def test_admin_user_management_and_audit(world):
    a = world["admin"]
    r = a.post("/api/admin/users", json={"email": "new.person@example.org", "full_name": "New Person", "role": "trainer", "password": "Valid-Passw0rd-1"})
    assert r.status_code == 201 and r.json()["role"] == "trainer"
    assert a.post("/api/admin/users", json={"email": "new.person@example.org", "full_name": "New Person", "password": "Valid-Passw0rd-1"}).status_code == 409
    assert a.post("/api/admin/users", json={"email": "weak@example.org", "full_name": "Weak Pass", "password": "weakpass"}).status_code == 422
    uid = r.json()["id"]
    assert a.patch(f"/api/admin/users/{uid}", json={"role": "learner"}).json()["role"] == "learner"
    assert a.patch(f"/api/admin/users/{uid}", json={"is_active": False}).json()["is_active"] is False
    actions = [e["action"] for e in a.get("/api/admin/audit").json()["items"]]
    assert {"user.create", "user.role_change", "user.deactivate"} <= set(actions)
    assert "password" not in a.get("/api/admin/audit").text.lower().replace("password_reset", "")
    assert a.get("/api/admin/users?q=new.person").json()["total"] == 1
    assert a.get("/api/admin/stats").json()["users_by_role"]["learner"] >= 2


def test_admin_categories_and_settings(world):
    a = world["admin"]
    assert a.post("/api/admin/categories", json={"name": "Microsoft Excel"}).status_code == 409
    cat = a.post("/api/admin/categories", json={"name": "Security basics", "app_key": "general"}).json()
    assert any(x["name"] == "Security basics" for x in world["learner"].get("/api/categories").json())
    assert a.delete(f"/api/admin/categories/{cat['id']}").status_code == 204
    build_course(world)
    assert a.delete(f"/api/admin/categories/{world['category']}").status_code == 409
    assert a.put("/api/admin/settings", json={"organisation_name": "Demo Org", "certificate_signatory": "A. Signer", "allow_self_enrolment": True}).status_code == 200
    assert a.get("/api/admin/settings").json()["organisation_name"] == "Demo Org"


def test_course_attempts_list_is_scoped_to_the_owner(world):
    c = build_course(world)
    world["learner"].post(f"/api/courses/{c['id']}/enrol")
    world["learner"].post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": {}})
    world["learner"].post(f"/api/quizzes/{c['quiz']['id']}/attempts", json={"answers": correct_answers(c["quiz"])})
    rows = world["trainer"].get(f"/api/trainer/courses/{c['id']}/attempts").json()
    assert [(r["attempt_no"], r["passed"]) for r in rows] == [(2, True), (1, False)]  # newest first
    assert rows[0]["learner"] == "Lena Learner" and rows[0]["is_final"] is True
    assert world["trainer2"].get(f"/api/trainer/courses/{c['id']}/attempts").status_code in (403, 404)
    assert world["learner"].get(f"/api/trainer/courses/{c['id']}/attempts").status_code == 403
