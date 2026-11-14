"""AgriOrchard AI backend configuration — auto-loads from .env file."""

import os
from functools import lru_cache

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings


DEFAULT_JWT_SECRET = "dev-secret-change-me"
DEFAULT_INFLUX_TOKEN = "dev-token-12345"
DEFAULT_DEMO_ADMIN_PASSWORD = "Admin@123"


class Settings(BaseSettings):
    """Backend settings loaded from .env file and environment variables."""

    ENVIRONMENT: str = Field(default="development")

    INFLUX_URL: str = Field(default="http://localhost:8086")
    INFLUX_TOKEN: str = Field(default=DEFAULT_INFLUX_TOKEN)
    INFLUX_ORG: str = Field(default="agriorchard")
    INFLUX_BUCKET: str = Field(default="orchard")

    MQTT_BROKER: str = Field(default="localhost")
    MQTT_PORT: int = Field(default=1883)

    MONGODB_URL: str = Field(default="mongodb://localhost:27017")
    MONGODB_DB: str = Field(default="agriorchard")

    JWT_SECRET: str = Field(default=DEFAULT_JWT_SECRET)
    JWT_ALGORITHM: str = Field(default="HS256")
    JWT_EXPIRE_MINUTES: int = Field(default=10080)

    BACKEND_HOST: str = Field(default="0.0.0.0")
    BACKEND_PORT: int = Field(default=8000)

    FRONTEND_URL: str = Field(default="http://localhost:8501")
    CORS_ORIGINS: str = Field(default="http://localhost:5173,http://localhost:8501")

    SEED_DEMO_ADMIN: bool = Field(default=True)
    DEMO_ADMIN_EMAIL: str = Field(default="admin@agriorchard.ai")
    DEMO_ADMIN_PASSWORD: str = Field(default=DEFAULT_DEMO_ADMIN_PASSWORD)

    @property
    def HOST(self):
        return self.BACKEND_HOST

    @property
    def PORT(self):
        return self.BACKEND_PORT

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() in {"production", "prod"}

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @model_validator(mode="after")
    def validate_production_settings(self):
        if not self.is_production:
            return self

        if self.JWT_SECRET == DEFAULT_JWT_SECRET or len(self.JWT_SECRET) < 32:
            raise ValueError("JWT_SECRET must be set to a strong value in production")
        if self.INFLUX_TOKEN == DEFAULT_INFLUX_TOKEN:
            raise ValueError("INFLUX_TOKEN must not use the development default in production")
        if not self.cors_origins or "*" in self.cors_origins:
            raise ValueError("CORS_ORIGINS must list explicit trusted origins in production")
        if self.SEED_DEMO_ADMIN and self.DEMO_ADMIN_PASSWORD == DEFAULT_DEMO_ADMIN_PASSWORD:
            raise ValueError(
                "DEMO_ADMIN_PASSWORD must be changed or SEED_DEMO_ADMIN disabled in production"
            )
        return self

    model_config = {
        "env_file": os.path.join(os.path.dirname(__file__), "..", "..", ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
