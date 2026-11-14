"""Tests covering the Tamil Nadu-only application scope."""

from conftest import auth_headers, register_user
from app.services.dataset_service import get_dataset_filter_summary


LEGACY_FARM_PAYLOAD = {
    "farmer_name": "Scope Test Farm",
    "location": {
        "state": "Tamil Nadu",
        "district": "Coimbatore",
        "village": "Test Village",
        "latitude": "11.0168",
        "longitude": "76.9558",
    },
    "soil": {
        "soil_type": "red",
        "soil_ph": 6.5,
        "drainage": "well-drained",
    },
    "area_acres": 2.5,
    "irrigation": {
        "type": "drip",
        "source": "borewell",
        "availability": "moderate",
    },
}


def test_dataset_service_loads_tamil_nadu_rows_only():
    summary = get_dataset_filter_summary()

    assert summary["tamil_nadu_rows"] == 5000
    assert summary["source_rows"] == 200000
    assert summary["excluded_rows"] == 195000


def test_location_endpoints_only_expose_tamil_nadu(client):
    states = client.get("/api/locations/states")
    districts = client.get("/api/locations/districts", params={"state": "Tamil Nadu"})
    non_tn_districts = client.get("/api/locations/districts", params={"state": "Maharashtra"})

    assert states.status_code == 200
    assert states.json() == ["Tamil Nadu"]
    assert districts.status_code == 200
    assert "Coimbatore" in districts.json()
    assert "Mumbai" not in districts.json()
    assert non_tn_districts.json() == []


def test_crop_reference_only_exposes_tamil_nadu(client):
    resp = client.get("/api/crops/reference")

    assert resp.status_code == 200
    assert resp.json()["states"] == ["Tamil Nadu"]


def test_coordinate_endpoints_reject_locations_outside_tamil_nadu(client):
    resp = client.get("/api/climate/summary", params={"lat": 19.076, "lon": 72.8777})

    assert resp.status_code == 400
    assert "Tamil Nadu" in resp.json()["detail"]


def test_registration_rejects_non_tamil_nadu_state(client):
    resp = client.post(
        "/api/auth/register",
        json={
            "name": "Non TN User",
            "email": "non-tn-register@example.com",
            "password": "TestPass123",
            "state": "Maharashtra",
        },
    )

    assert resp.status_code == 422


def test_new_farm_route_rejects_non_tamil_nadu_location(client):
    token, _ = register_user(client, "non-tn-new-farm@example.com")
    resp = client.post(
        "/api/farms",
        json={
            "farm_name": "Non TN Farm",
            "state": "Karnataka",
            "district": "Bengaluru",
            "area_acres": 2.5,
            "soil_type": "red",
            "irrigation_type": "drip",
            "preferred_season": "Kharif",
        },
        headers=auth_headers(token),
    )

    assert resp.status_code == 422


def test_legacy_farm_route_rejects_non_tamil_nadu_location(client):
    token, _ = register_user(client, "non-tn-legacy-farm@example.com")
    payload = {
        **LEGACY_FARM_PAYLOAD,
        "location": {**LEGACY_FARM_PAYLOAD["location"], "state": "Maharashtra", "district": "Pune"},
    }
    resp = client.post(
        "/api/farm-profile",
        json=payload,
        headers=auth_headers(token),
    )

    assert resp.status_code == 400
    assert "Tamil Nadu" in resp.json()["detail"]
