"""Tests for environment-aware production configuration safeguards."""

import pytest
from pydantic import ValidationError

from app.config import (
    DEFAULT_DEMO_ADMIN_PASSWORD,
    DEFAULT_INFLUX_TOKEN,
    DEFAULT_JWT_SECRET,
    Settings,
)

BASE_PRODUCTION = {
    "_env_file": None,
    "ENVIRONMENT": "production",
    "JWT_SECRET": "x" * 48,
    "INFLUX_TOKEN": "production-influx-token",
    "CORS_ORIGINS": "https://app.example.com",
    "SEED_DEMO_ADMIN": False,
    "DEMO_ADMIN_PASSWORD": "StrongDemoPass!2026",
}


def production_settings(**overrides):
    return Settings(**{**BASE_PRODUCTION, **overrides})


def test_development_allows_defaults():
    settings = Settings(
        _env_file=None,
        ENVIRONMENT="development",
        JWT_SECRET=DEFAULT_JWT_SECRET,
        INFLUX_TOKEN=DEFAULT_INFLUX_TOKEN,
    )
    assert settings.is_production is False


def test_production_accepts_secure_settings():
    settings = production_settings()
    assert settings.is_production is True
    assert settings.cors_origins == ["https://app.example.com"]


def test_production_rejects_default_jwt_secret():
    with pytest.raises(ValidationError, match="JWT_SECRET"):
        production_settings(JWT_SECRET=DEFAULT_JWT_SECRET)


def test_production_rejects_short_jwt_secret():
    with pytest.raises(ValidationError, match="JWT_SECRET"):
        production_settings(JWT_SECRET="too-short")


def test_production_rejects_default_influx_token():
    with pytest.raises(ValidationError, match="INFLUX_TOKEN"):
        production_settings(INFLUX_TOKEN=DEFAULT_INFLUX_TOKEN)


def test_production_rejects_wildcard_cors():
    with pytest.raises(ValidationError, match="CORS_ORIGINS"):
        production_settings(CORS_ORIGINS="*")


def test_production_rejects_empty_cors():
    with pytest.raises(ValidationError, match="CORS_ORIGINS"):
        production_settings(CORS_ORIGINS="")


def test_production_rejects_default_demo_admin_password():
    with pytest.raises(ValidationError, match="DEMO_ADMIN_PASSWORD"):
        production_settings(
            SEED_DEMO_ADMIN=True,
            DEMO_ADMIN_PASSWORD=DEFAULT_DEMO_ADMIN_PASSWORD,
        )


def test_cors_origins_are_trimmed_and_split():
    settings = Settings(
        _env_file=None,
        CORS_ORIGINS="http://localhost:5173, https://app.example.com ,",
    )
    assert settings.cors_origins == [
        "http://localhost:5173",
        "https://app.example.com",
    ]
