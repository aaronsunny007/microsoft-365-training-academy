from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import func, or_, select

from app.core.deps import DB, Admin
from app.core.security import hash_password
from app.models import (AuditLog, Certificate, Course, CourseCategory, Enrolment, PlatformSetting, QuizAttempt, User, UserProfile)
from app.schemas.user import CategoryIn, PasswordReset, SettingsIn, UserAdminUpdate, UserCreate, UserOut
from app.services.common import audit, get_course_or_404, get_settings_map
from app.services.presenters import course_card

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats")
def stats(db: DB, admin: Admin):
    count = lambda col: dict(db.execute(select(col, func.count()).group_by(col)).all())
    return {
        "users_by_role": count(User.role), "active_users": db.scalar(select(func.count()).select_from(User).where(User.is_active.is_(True))),
        "inactive_users": db.scalar(select(func.count()).select_from(User).where(User.is_active.is_(False))),
        "courses_by_status": count(Course.status), "enrolments": db.scalar(select(func.count()).select_from(Enrolment)),
        "completions": db.scalar(select(func.count()).select_from(Enrolment).where(Enrolment.status == "completed")),
        "certificates": db.scalar(select(func.count()).select_from(Certificate)),
        "quiz_attempts": db.scalar(select(func.count()).select_from(QuizAttempt)),
        "quiz_pass_rate": (lambda p, t: round(100 * p / t) if t else None)(
            db.scalar(select(func.count()).select_from(QuizAttempt).where(QuizAttempt.passed.is_(True))), db.scalar(select(func.count()).select_from(QuizAttempt))),
        "categories": db.scalar(select(func.count()).select_from(CourseCategory)),
    }


# ---------- users ----------
@router.get("/users")
def list_users(db: DB, admin: Admin, q: str = Query("", max_length=100), role: str | None = Query(None, pattern="^(learner|trainer|admin)$"),
               page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)):
    stmt = select(User).join(UserProfile, UserProfile.user_id == User.id)
    if q.strip():
        like = f"%{q.strip().lower()}%"
        stmt = stmt.where(or_(func.lower(User.email).like(like), func.lower(UserProfile.full_name).like(like)))
    if role:
        stmt = stmt.where(User.role == role)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(UserProfile.full_name).offset((page - 1) * page_size).limit(page_size)).all()
    return {"items": [_out(u) for u in rows],
            "total": total, "page": page, "page_size": page_size}


def _out(u: User) -> UserOut:
    return UserOut(id=u.id, email=u.email, role=u.role, is_active=u.is_active, full_name=u.full_name, job_title=u.profile.job_title,
                   department=u.profile.department, last_login_at=u.last_login_at)


@router.post("/users", status_code=201, response_model=UserOut)
def create_user(body: UserCreate, db: DB, admin: Admin):
    email = body.email.lower()
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(409, "A user with that email already exists.")
    u = User(email=email, password_hash=hash_password(body.password), role=body.role)
    u.profile = UserProfile(full_name=body.full_name.strip(), job_title=body.job_title, department=body.department)
    db.add(u)
    db.flush()
    audit(db, admin, "user.create", "user", u.id, role=u.role)
    db.commit()
    return _out(u)


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(user_id: str, body: UserAdminUpdate, db: DB, admin: Admin):
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(404, "User not found.")
    if u.id == admin.id and (body.role not in (None, "admin") or body.is_active is False):
        raise HTTPException(409, "You cannot remove your own administrator access or deactivate your own account.")
    if body.role is not None and body.role != u.role:
        audit(db, admin, "user.role_change", "user", u.id, old=u.role, new=body.role)
        u.role = body.role
    if body.is_active is not None and body.is_active != u.is_active:
        audit(db, admin, "user.activate" if body.is_active else "user.deactivate", "user", u.id)
        u.is_active = body.is_active
    for f in ("full_name", "job_title", "department"):
        if getattr(body, f) is not None:
            setattr(u.profile, f, getattr(body, f).strip())
    db.commit()
    return _out(u)


@router.post("/users/{user_id}/reset-password", status_code=204)
def reset_password(user_id: str, body: PasswordReset, db: DB, admin: Admin):
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(404, "User not found.")
    u.password_hash = hash_password(body.new_password)
    audit(db, admin, "user.password_reset", "user", u.id)
    db.commit()


# ---------- categories ----------
@router.post("/categories", status_code=201)
def create_category(body: CategoryIn, db: DB, admin: Admin):
    if db.scalar(select(CourseCategory.id).where(func.lower(CourseCategory.name) == body.name.lower())):
        raise HTTPException(409, "A category with that name already exists.")
    c = CourseCategory(**body.model_dump())
    db.add(c)
    db.flush()
    audit(db, admin, "category.create", "category", c.id, name=c.name)
    db.commit()
    return {"id": c.id, "name": c.name, "app_key": c.app_key}


@router.get("/categories")
def all_categories(db: DB, admin: Admin):
    rows = db.scalars(select(CourseCategory).order_by(CourseCategory.sort_order, CourseCategory.name)).all()
    used = dict(db.execute(select(Course.category_id, func.count()).group_by(Course.category_id)).all())
    return [{"id": c.id, "name": c.name, "description": c.description, "app_key": c.app_key, "sort_order": c.sort_order, "is_active": c.is_active, "courses": used.get(c.id, 0)} for c in rows]


@router.put("/categories/{cat_id}")
def update_category(cat_id: str, body: CategoryIn, db: DB, admin: Admin):
    c = db.get(CourseCategory, cat_id)
    if not c:
        raise HTTPException(404, "Category not found.")
    clash = db.scalar(select(CourseCategory.id).where(func.lower(CourseCategory.name) == body.name.lower(), CourseCategory.id != c.id))
    if clash:
        raise HTTPException(409, "A category with that name already exists.")
    for k, v in body.model_dump().items():
        setattr(c, k, v)
    audit(db, admin, "category.update", "category", c.id, name=c.name)
    db.commit()
    return {"id": c.id, "name": c.name}


@router.delete("/categories/{cat_id}", status_code=204)
def delete_category(cat_id: str, db: DB, admin: Admin):
    c = db.get(CourseCategory, cat_id)
    if not c:
        raise HTTPException(404, "Category not found.")
    if db.scalar(select(func.count()).select_from(Course).where(Course.category_id == c.id)):
        raise HTTPException(409, "This category has courses. Deactivate it instead, or move the courses first.")
    audit(db, admin, "category.delete", "category", c.id, name=c.name)
    db.delete(c)
    db.commit()


# ---------- courses ----------
@router.get("/courses")
def all_courses(db: DB, admin: Admin, status: str | None = Query(None, pattern="^(draft|published|archived)$")):
    stmt = select(Course).order_by(Course.title)
    if status:
        stmt = stmt.where(Course.status == status)
    counts = dict(db.execute(select(Enrolment.course_id, func.count()).group_by(Enrolment.course_id)).all())
    return [course_card(db, c) | {"enrolment_count": counts.get(c.id, 0)} for c in db.scalars(stmt)]


@router.post("/courses/{course_id}/status")
def set_course_status(course_id: str, body: dict, db: DB, admin: Admin):
    status = body.get("status")
    if status not in ("draft", "archived"):
        raise HTTPException(422, "Admins can move a course to 'draft' (unpublish) or 'archived'. Publishing is done by the course owner after review.")
    course = get_course_or_404(db, course_id)
    course.status = status
    audit(db, admin, f"course.{'unpublish' if status == 'draft' else 'archive'}", "course", course.id, title=course.title)
    db.commit()
    return course_card(db, course)


# ---------- settings & audit ----------
@router.get("/settings")
def get_settings(db: DB, admin: Admin):
    s = get_settings_map(db)
    return {"organisation_name": s["organisation_name"], "certificate_signatory": s["certificate_signatory"], "allow_self_enrolment": s["allow_self_enrolment"] == "true"}


@router.put("/settings")
def put_settings(body: SettingsIn, db: DB, admin: Admin):
    values = {"organisation_name": body.organisation_name.strip(), "certificate_signatory": body.certificate_signatory.strip(),
              "allow_self_enrolment": "true" if body.allow_self_enrolment else "false"}
    for k, v in values.items():
        row = db.get(PlatformSetting, k)
        if row:
            row.value = v
        else:
            db.add(PlatformSetting(key=k, value=v))
    audit(db, admin, "settings.update", "settings", "", keys=sorted(values))
    db.commit()
    return body


@router.get("/audit")
def audit_log(db: DB, admin: Admin, page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=100), action: str | None = Query(None, max_length=60)):
    stmt = select(AuditLog)
    if action:
        stmt = stmt.where(AuditLog.action == action)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(AuditLog.created_at.desc()).offset((page - 1) * page_size).limit(page_size)).all()
    return {"items": [{"id": a.id, "actor": a.actor.full_name if a.actor else "System", "action": a.action, "target_type": a.target_type,
                       "target_id": a.target_id, "detail": a.detail, "created_at": a.created_at} for a in rows], "total": total, "page": page, "page_size": page_size}
