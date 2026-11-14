"""Regression tests for recommendation and analytics response generation."""

from conftest import auth_headers, register_user


FARM_PAYLOAD = {
    "farmer_name": "Recommendation Test Farm",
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


def create_farm(client, token, payload=None):
    resp = client.post(
        "/api/farm-profile",
        json=payload or FARM_PAYLOAD,
        headers=auth_headers(token),
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_first_farm_is_active_and_subsequent_farm_is_not(client):
    token, _ = register_user(client, "farm-active@example.com")

    first = create_farm(client, token)
    second = create_farm(client, token, {**FARM_PAYLOAD, "farmer_name": "Second Farm"})

    assert first["is_active"] is True
    assert second["is_active"] is False


def test_recommendations_include_illustrative_score_factors(client):
    token, _ = register_user(client, "recommendations@example.com")
    farm = create_farm(client, token)

    resp = client.post(
        "/api/recommendations",
        json={"farm_id": farm["farm_id"]},
        headers=auth_headers(token),
    )

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["farm_id"] == farm["farm_id"]
    assert body["recommendations"]
    for recommendation in body["recommendations"]:
        assert recommendation["score_formula"]["illustrative_factors"] is not None


def test_analytics_succeeds_for_own_farm(client):
    token, _ = register_user(client, "analytics@example.com")
    farm = create_farm(client, token)

    resp = client.get(
        f"/api/analytics/{farm['farm_id']}",
        headers=auth_headers(token),
    )

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["farm_id"] == farm["farm_id"]
    assert body["crop_scores"]


def test_analytics_succeeds_for_farm_created_through_new_route(client):
    token, _ = register_user(client, "analytics-new-route@example.com")
    resp = client.post(
        "/api/farms",
        json={
            "farm_name": "New Route Farm",
            "state": "Tamil Nadu",
            "district": "Coimbatore",
            "village": "Test Village",
            "area_acres": 2.5,
            "soil_type": "red",
            "irrigation_type": "drip",
            "water_source": "borewell",
        },
        headers=auth_headers(token),
    )
    assert resp.status_code == 201, resp.text
    farm = resp.json()

    resp = client.get(
        f"/api/analytics/{farm['farm_id']}",
        headers=auth_headers(token),
    )

    assert resp.status_code == 200, resp.text
    assert resp.json()["farm_id"] == farm["farm_id"]
