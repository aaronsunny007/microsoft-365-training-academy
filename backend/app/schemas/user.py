import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

Role = Literal["learner", "trainer", "admin"]


def _strong(pw: str) -> str:
    if len(pw) < 10 or not re.search(r"[A-Za-z]", pw) or not re.search(r"\d", pw):
        raise ValueError("Password must be at least 10 characters and include letters and numbers.")
    return pw


class LoginIn(BaseModel):
    # Plain string on purpose: login is only a lookup, and demo accounts use reserved *.test domains.
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def _norm(cls, v: str) -> str:
        return v.strip().lower()


class ProfileUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    job_title: str = Field(default="", max_length=120)
    department: str = Field(default="", max_length=120)


class PasswordChange(BaseModel):
    current_password: str = Field(max_length=128)
    new_password: str = Field(max_length=128)

    _v = field_validator("new_password")(_strong)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    role: Role
    is_active: bool
    full_name: str
    job_title: str = ""
    department: str = ""
    last_login_at: datetime | None = None


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    role: Role = "learner"
    password: str = Field(max_length=128)
    job_title: str = Field(default="", max_length=120)
    department: str = Field(default="", max_length=120)

    _v = field_validator("password")(_strong)


class UserAdminUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    role: Role | None = None
    is_active: bool | None = None
    job_title: str | None = Field(default=None, max_length=120)
    department: str | None = Field(default=None, max_length=120)


class PasswordReset(BaseModel):
    new_password: str = Field(max_length=128)

    _v = field_validator("new_password")(_strong)


class CategoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=300)
    app_key: Literal["excel", "word", "powerpoint", "teams", "general"] = "general"
    sort_order: int = 0
    is_active: bool = True


class SettingsIn(BaseModel):
    organisation_name: str = Field(min_length=2, max_length=100)
    certificate_signatory: str = Field(min_length=2, max_length=100)
    allow_self_enrolment: bool
