"""Tests for per-user dashboard state endpoints (/api/dashboard)."""

from conftest import auth_headers, register_user


def test_dashboard_requires_authentication(client):
    resp = client.get("/api/dashboard")
    assert resp.status_code == 401


def test_get_dashboard_creates_default_state(client):
    token, _ = register_user(client, "dash-default@example.com")
    resp = client.get("/api/dashboard", headers=auth_headers(token))
    assert resp.status_code == 200
    body = resp.json()
    assert body["preferences"]["season"] == "Rainy Season"
    assert body["preferences"]["selected_farm_id"] is None
    assert len(body["widgets"]) == 7
    assert body["snapshot"] is None


def test_dashboard_state_is_scoped_per_user(client):
    token_a, _ = register_user(client, "dash-user-a@example.com")
    token_b, _ = register_user(client, "dash-user-b@example.com")
    client.put(
        "/api/dashboard/preferences",
        json={"season": "Summer"},
        headers=auth_headers(token_a),
    )
    resp_a = client.get("/api/dashboard", headers=auth_headers(token_a))
    resp_b = client.get("/api/dashboard", headers=auth_headers(token_b))
    assert resp_a.json()["preferences"]["season"] == "Summer"
    assert resp_b.json()["preferences"]["season"] == "Rainy Season"


def test_update_preferences_persists_across_get(client):
    token, _ = register_user(client, "dash-prefs@example.com")
    resp = client.put(
        "/api/dashboard/preferences",
        json={"season": "Winter", "language": "ta", "selected_farm_id": "FARM-0001"},
        headers=auth_headers(token),
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["preferences"]["season"] == "Winter"
    assert body["preferences"]["language"] == "ta"
    assert body["preferences"]["selected_farm_id"] == "FARM-0001"

    fresh = client.get("/api/dashboard", headers=auth_headers(token)).json()
    assert fresh["preferences"]["season"] == "Winter"
    assert fresh["preferences"]["language"] == "ta"
    assert fresh["preferences"]["selected_farm_id"] == "FARM-0001"


def test_update_preferences_rejects_invalid_season(client):
    token, _ = register_user(client, "dash-season@example.com")
    resp = client.put(
        "/api/dashboard/preferences",
        json={"season": "Monsoon"},
        headers=auth_headers(token),
    )
    assert resp.status_code == 422


def test_update_preferences_rejects_invalid_language(client):
    token, _ = register_user(client, "dash-lang@example.com")
    resp = client.put(
        "/api/dashboard/preferences",
        json={"language": "fr"},
        headers=auth_headers(token),
    )
    assert resp.status_code == 422


def test_update_layout_replaces_widgets(client):
    token, _ = register_user(client, "dash-layout@example.com")
    widgets = [
        {"id": "top_crop", "visible": False, "order": 0},
        {"id": "disease_overview", "visible": True, "order": 1},
    ]
    resp = client.put(
        "/api/dashboard/layout",
        json={"widgets": widgets},
        headers=auth_headers(token),
    )
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["widgets"]) == 2
    assert body["widgets"][0] == {"id": "top_crop", "visible": False, "order": 0}


def test_layout_rejects_empty_widget_list(client):
    token, _ = register_user(client, "dash-layout-empty@example.com")
    resp = client.put(
        "/api/dashboard/layout",
        json={"widgets": []},
        headers=auth_headers(token),
    )
    assert resp.status_code == 422


def test_save_snapshot_persists(client):
    token, _ = register_user(client, "dash-snapshot@example.com")
    resp = client.put(
        "/api/dashboard/snapshot",
        json={
            "snapshot": {
                "farm_id": "FARM-0001",
                "season": "Rainy Season",
                "generated_at": "2026-01-01T00:00:00Z",
                "recommendations": [{"crop_id": "MNG", "crop_name": "Mango"}],
                "analytics": {"crop_scores": [], "yield_predictions": []},
                "risk_assessments": [],
            }
        },
        headers=auth_headers(token),
    )
    assert resp.status_code == 200
    snap = resp.json()["snapshot"]
    assert snap["farm_id"] == "FARM-0001"
    assert snap["recommendations"][0]["crop_name"] == "Mango"
    assert snap["generated_at"] != "2026-01-01T00:00:00Z"

    fresh = client.get("/api/dashboard", headers=auth_headers(token)).json()
    assert fresh["snapshot"]["farm_id"] == "FARM-0001"


def test_reset_dashboard_restores_defaults(client):
    token, _ = register_user(client, "dash-reset@example.com")
    client.put(
        "/api/dashboard/preferences",
        json={"season": "Summer", "selected_farm_id": "FARM-0001"},
        headers=auth_headers(token),
    )
    client.put(
        "/api/dashboard/snapshot",
        json={
            "snapshot": {
                "farm_id": "FARM-0001",
                "season": "Summer",
                "generated_at": "2026-01-01T00:00:00Z",
            }
        },
        headers=auth_headers(token),
    )
    resp = client.delete("/api/dashboard", headers=auth_headers(token))
    assert resp.status_code == 200
    body = resp.json()
    assert body["preferences"]["season"] == "Rainy Season"
    assert body["preferences"]["selected_farm_id"] is None
    assert len(body["widgets"]) == 7
    assert body["snapshot"] is None
