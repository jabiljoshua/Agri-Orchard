"""Phase 2 tests for runtime crop eligibility gating."""

from conftest import auth_headers, register_user

from app.agents import orchestrator
from app.schemas.farm_profile import FarmProfile, LocationInput, SoilProfile
from app.services.eligibility_service import evaluate_crop
from shared.schemas.crop_eligibility import CropEligibilityStatus


FARM_PAYLOAD = {
    "farmer_name": "Eligibility Runtime Farm",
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

LEGACY_HILL_PAYLOAD = {
    **FARM_PAYLOAD,
    "farmer_name": "Eligibility Hill Farm",
    "location": {
        **FARM_PAYLOAD["location"],
        "district": "Dindigul",
        "elevation_m": 1500,
        "agro_climatic_zone": "High Altitude and Hilly Zone",
    },
}


def _create_farm(client, token, payload):
    resp = client.post("/api/farm-profile", json=payload, headers=auth_headers(token))
    assert resp.status_code == 201, resp.text
    return resp.json()


def _excluded_map(body):
    return {item["crop_id"]: item for item in body["meta"]["excluded_crops"]}


def test_verified_crop_is_eligible():
    decision = evaluate_crop("rice")
    assert decision.status == CropEligibilityStatus.VERIFIED
    assert decision.eligible is True


def test_apple_requires_documented_elevation():
    plains = evaluate_crop("apple")
    hills = evaluate_crop("apple", elevation_m=1500)
    low_hills = evaluate_crop("apple", elevation_m=500)

    assert plains.status == CropEligibilityStatus.CONDITIONAL
    assert plains.eligible is False
    assert "1200 and 2000" in plains.reason
    assert hills.eligible is True
    assert low_hills.eligible is False


def test_conditional_zone_mismatch_is_rejected():
    decision = evaluate_crop(
        "apple",
        elevation_m=1500,
        agro_climatic_zone="Cauvery Delta Zone",
    )
    assert decision.eligible is False
    assert "does not match" in decision.reason


def test_mustard_requires_hilly_zone():
    assert evaluate_crop("mustard").eligible is False
    assert evaluate_crop(
        "mustard",
        agro_climatic_zone="High Altitude and Hilly Zone",
    ).eligible is True


def test_unverified_crop_is_withheld_not_marked_unsupported():
    decision = evaluate_crop("barley")
    assert decision.status == CropEligibilityStatus.UNVERIFIED
    assert decision.eligible is False
    assert "not classified as unsupported" in decision.reason


def test_orchestrator_context_carries_site_elevation_and_zone():
    farm = FarmProfile(
        farm_id="FARM-TEST",
        area_acres=1,
        location=LocationInput(
            state="Tamil Nadu",
            district="Dindigul",
            elevation_m=1500,
            agro_climatic_zone="High Altitude and Hilly Zone",
        ),
        soil=SoilProfile(soil_type="red", soil_ph=6.0),
    )
    context = orchestrator.build_context(farm)
    assert context.elevation_m == 1500
    assert context.agro_climatic_zone == "High Altitude and Hilly Zone"


def test_orchestrator_excludes_apple_on_plains_farm(client):
    token, _ = register_user(client, "eligibility-plains@example.com")
    farm = _create_farm(client, token, FARM_PAYLOAD)

    resp = client.post(
        "/api/recommendations",
        json={"farm_id": farm["farm_id"], "season": "Winter"},
        headers=auth_headers(token),
    )

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert "apple" not in {item["crop_id"] for item in body["recommendations"]}
    excluded = {item["crop_id"]: item for item in body["excluded_crops"]}
    assert excluded["apple"]["status"] == "conditional"
    assert excluded["apple"]["eligible"] is False


def test_orchestrator_keeps_apple_eligible_on_hill_farm(client):
    token, _ = register_user(client, "eligibility-hills@example.com")
    farm = _create_farm(client, token, LEGACY_HILL_PAYLOAD)

    resp = client.post(
        "/api/recommendations",
        json={"farm_id": farm["farm_id"], "season": "Winter"},
        headers=auth_headers(token),
    )

    assert resp.status_code == 200, resp.text
    excluded = {item["crop_id"] for item in resp.json()["excluded_crops"]}
    assert "apple" not in excluded


def test_legacy_recommendation_endpoint_filters_ineligible_crops(client):
    resp = client.post(
        "/api/crops/recommend",
        json={
            "location": {
                "state": "Tamil Nadu",
                "district": "Coimbatore",
                "lat": 11.0168,
                "lon": 76.9558,
            },
            "top_n": 20,
        },
    )

    assert resp.status_code == 200, resp.text
    body = resp.json()
    recommended = {item["crop_id"] for item in body["recommendations"]}
    excluded = _excluded_map(body)
    assert "apple" not in recommended
    assert "barley" not in recommended
    assert excluded["apple"]["status"] == "conditional"
    assert excluded["barley"]["status"] == "unverified"


def test_legacy_recommendation_endpoint_accepts_hill_site(client):
    resp = client.post(
        "/api/crops/recommend",
        json={
            "location": {
                "state": "Tamil Nadu",
                "district": "Dindigul",
                "lat": 10.3673,
                "lon": 77.9803,
                "elevation_m": 1500,
                "agro_climatic_zone": "High Altitude and Hilly Zone",
            },
            "top_n": 20,
        },
    )

    assert resp.status_code == 200, resp.text
    assert "apple" not in _excluded_map(resp.json())


def test_single_crop_suitability_returns_eligibility_context(client):
    resp = client.post(
        "/api/crops/suitability",
        json={
            "location": {
                "state": "Tamil Nadu",
                "district": "Coimbatore",
                "lat": 11.0168,
                "lon": 76.9558,
            },
            "crop_id": "apple",
        },
    )

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["eligibility"]["status"] == "conditional"
    assert body["eligibility"]["eligible"] is False
    assert "1200 and 2000" in body["eligibility"]["reason"]
