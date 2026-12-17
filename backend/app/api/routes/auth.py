from fastapi import APIRouter, HTTPException, Request, Response
from sqlalchemy import select

from app.core.config import get_settings
from app.core.deps import DB, CurrentUser
from app.core.security import create_token, hash_password, login_limiter, verify_password
from app.models import User, utcnow
from app.schemas.user import LoginIn, PasswordChange, ProfileUpdate, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])
_DUMMY_HASH = hash_password("not-a-real-password-0")  # keeps timing similar when the email is unknown


@router.post("/login", response_model=UserOut)
def login(body: LoginIn, request: Request, response: Response, db: DB):
    s = get_settings()
    key = f"{request.client.host if request.client else '?'}|{body.email.lower()}"
    if login_limiter.blocked(key):
        raise HTTPException(429, "Too many failed sign-in attempts. Please wait a few minutes and try again.")
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    ok = verify_password(body.password, user.password_hash if user else _DUMMY_HASH)
    if not user or not ok:
        login_limiter.fail(key)
        raise HTTPException(401, "Incorrect email or password.")
    if not user.is_active:
        raise HTTPException(403, "This account has been deactivated. Please contact your administrator.")
    login_limiter.reset(key)
    user.last_login_at = utcnow()
    db.commit()
    response.set_cookie(
        s.cookie_name, create_token(user.id), httponly=True, samesite="lax", secure=s.cookie_secure,
        max_age=s.access_token_minutes * 60, path="/",
    )
    return user


@router.post("/logout", status_code=204)
def logout(response: Response):
    response.delete_cookie(get_settings().cookie_name, path="/")


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return user


@router.patch("/me", response_model=UserOut)
def update_me(body: ProfileUpdate, user: CurrentUser, db: DB):
    user.profile.full_name, user.profile.job_title, user.profile.department = body.full_name.strip(), body.job_title.strip(), body.department.strip()
    db.commit()
    return user


@router.post("/change-password", status_code=204)
def change_password(body: PasswordChange, user: CurrentUser, db: DB):
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(400, "Your current password is incorrect.")
    user.password_hash = hash_password(body.new_password)
    db.commit()
