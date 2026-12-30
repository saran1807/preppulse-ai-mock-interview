"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "PrepPulse AI Mock Interview API"
    APP_VERSION: str = "1.0.0"
    DATABASE_URL: str = "sqlite:///./mock_interview.db"
    SECRET_KEY: str = "preppulse-local-dev-secret-key-change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Optional external LLM providers (falls back cleanly to built-in rubric AI engine)
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.0-flash"
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def active_ai_provider(self) -> str:
        if self.GEMINI_API_KEY.strip():
            return "gemini"
        if self.OPENAI_API_KEY.strip():
            return "openai"
        return "local-rubric-ai"


@lru_cache
def get_settings() -> Settings:
    return Settings()
