"""Tests for the user preferences endpoint ``PUT /auth/preferences``.

Covers the default language on registration, updating to Tamil, persisting
across ``GET /auth/me``, auth enforcement, and schema validation.
"""

from conftest import auth_headers, register_user


def test_new_user_defaults_to_english(client):
    _, user = register_user(client, "pref-default@example.com")
    assert user["language"] == "en"


def test_update_preferences_to_tamil(client):
    token, _ = register_user(client, "pref-update@example.com")
    resp = client.put(
        "/api/auth/preferences", json={"language": "ta"}, headers=auth_headers(token)
    )
    assert resp.status_code == 200
    assert resp.json()["language"] == "ta"


def test_preference_persists_across_me(client):
    token, _ = register_user(client, "pref-persist@example.com")
    client.put("/api/auth/preferences", json={"language": "ta"}, headers=auth_headers(token))
    resp = client.get("/api/auth/me", headers=auth_headers(token))
    assert resp.status_code == 200
    assert resp.json()["language"] == "ta"


def test_preferences_requires_authentication(client):
    resp = client.put("/api/auth/preferences", json={"language": "ta"})
    assert resp.status_code == 401


def test_preferences_rejects_unknown_language(client):
    token, _ = register_user(client, "pref-invalid@example.com")
    resp = client.put(
        "/api/auth/preferences", json={"language": "fr"}, headers=auth_headers(token)
    )
    assert resp.status_code == 422
