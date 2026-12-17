from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    env: str = "development"  # development | production | test
    database_url: str = f"sqlite:///{(BASE_DIR / 'academy.db').as_posix()}"
    secret_key: str = ""
    access_token_minutes: int = 60 * 8
    cookie_name: str = "academy_session"
    cookie_secure: bool = False
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    storage_dir: Path = BASE_DIR / "storage" / "resources"
    max_upload_bytes: int = 5 * 1024 * 1024
    login_max_attempts: int = 5
    login_window_seconds: int = 900

    # Demo accounts: only seeded when env == "development". Credentials come from the environment.
    demo_password: str = Field(default="", repr=False)
    demo_admin_email: str = "admin@academy.test"
    demo_trainer_email: str = "trainer@academy.test"
    demo_learner_email: str = "learner@academy.test"

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.env == "production"


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    if not s.secret_key:
        if s.is_production:
            raise RuntimeError("SECRET_KEY must be set in production")
        s.secret_key = "dev-only-secret-change-me-" + "x" * 16  # shortcut: dev default, never used in production
    return s
