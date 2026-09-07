"""AgriOrchard AI backend configuration — auto-loads from .env file."""

import os
from functools import lru_cache

from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    """Backend settings loaded from .env file and environment variables."""

    INFLUX_URL: str = Field(default="http://localhost:8086")
    INFLUX_TOKEN: str = Field(default="dev-token-12345")
    INFLUX_ORG: str = Field(default="agriorchard")
    INFLUX_BUCKET: str = Field(default="orchard")

    MQTT_BROKER: str = Field(default="localhost")
    MQTT_PORT: int = Field(default=1883)

    MONGODB_URL: str = Field(default="mongodb://localhost:27017")
    MONGODB_DB: str = Field(default="agriorchard")

    JWT_SECRET: str = Field(default="dev-secret-change-me")
    JWT_ALGORITHM: str = Field(default="HS256")
    JWT_EXPIRE_MINUTES: int = Field(default=10080)

    BACKEND_HOST: str = Field(default="0.0.0.0")
    BACKEND_PORT: int = Field(default=8000)

    FRONTEND_URL: str = Field(default="http://localhost:8501")

    @property
    def HOST(self):
        return self.BACKEND_HOST

    @property
    def PORT(self):
        return self.BACKEND_PORT

    model_config = {
        "env_file": os.path.join(os.path.dirname(__file__), "..", "..", ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
