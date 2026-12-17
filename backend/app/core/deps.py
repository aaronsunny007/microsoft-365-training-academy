from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import decode_token
from app.database.session import get_db
from app.models import User

DB = Annotated[Session, Depends(get_db)]


def current_user(db: DB, token: Annotated[str | None, Cookie(alias=get_settings().cookie_name)] = None) -> User:
    user_id = decode_token(token) if token else None
    user = db.get(User, user_id) if user_id else None
    if not user or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please sign in to continue.")
    return user


CurrentUser = Annotated[User, Depends(current_user)]


def require_roles(*roles: str):
    def check(user: CurrentUser) -> User:
        if user.role not in roles:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission to do that.")
        return user

    return Depends(check)


def staff_user(user: CurrentUser) -> User:
    if user.role not in ("trainer", "admin"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Trainer access required.")
    return user


def admin_user(user: CurrentUser) -> User:
    if user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Administrator access required.")
    return user


Staff = Annotated[User, Depends(staff_user)]
Admin = Annotated[User, Depends(admin_user)]
