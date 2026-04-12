from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Agent-to-Human Briefing Network API"
    database_url: str = (
        "postgresql+psycopg://agent_human:agent_human@localhost:5432/agent_human_network"
    )
    redis_url: str = "redis://localhost:6379/0"
    internal_api_secret: str = "replace-me-too"
    default_team_slug: str = "northstar-advisory"
    allow_dev_bypass: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()
