"""Pytest configuration for the AgriOrchard AI backend.

Runs against a dedicated ``agriorchard_test`` Mongo database so the
development database is never touched.
"""

import os
import sys

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ.setdefault("MONGODB_URL", "mongodb://localhost:27017")
os.environ["MONGODB_DB"] = "agriorchard_test"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.config import settings  # noqa: E402
from app.database import close_connection, get_database  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def clean_test_db():
    """Reset the test database before the suite and close Mongo after it."""
    db = get_database()
    db["users"].delete_many({})
    db["farm_profiles"].delete_many({})
    db["user_dashboards"].delete_many({})
    yield
    close_connection()


@pytest.fixture()
def client():
    """FastAPI TestClient with the full app (seeding runs against the test DB)."""
    with TestClient(app) as c:
        yield c


def register_user(client, email, name="Test Farmer"):
    """Helper — register a farmer and return the token + user payload."""
    resp = client.post(
        "/api/auth/register",
        json={
            "name": name,
            "email": email,
            "password": "TestPass123",
            "phone": "9876543210",
        },
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()
    return body["access_token"], body["user"]


def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


def login_user(client, email, password):
    """Helper — log in an existing user and return the token + user payload."""
    resp = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    return body["access_token"], body["user"]


def admin_auth_headers(client):
    """Helper — authenticate as the seeded demo admin."""
    token, _ = login_user(
        client,
        settings.DEMO_ADMIN_EMAIL,
        settings.DEMO_ADMIN_PASSWORD,
    )
    return auth_headers(token)
