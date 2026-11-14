"""Authorization and provenance tests for pipeline transparency traces."""

from conftest import admin_auth_headers, auth_headers, register_user
from app.routes import transparency as transparency_module


FARM_PAYLOAD = {
    "farmer_name": "Transparency Test Farm",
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


def create_farm(client, headers):
    resp = client.post(
        "/api/farm-profile",
        json=FARM_PAYLOAD,
        headers=headers,
    )
    assert resp.status_code == 201, resp.text
    return resp.json()["farm_id"]


def test_transparency_requires_authentication(client):
    resp = client.get("/api/transparency/model-metrics")
    assert resp.status_code == 401

    resp = client.get(
        "/api/transparency/pipeline-execution",
        params={"farm_id": "FARM-0001"},
    )
    assert resp.status_code == 401


def test_transparency_rejects_farmer_accounts(client):
    token, _ = register_user(client, "transparency-farmer@example.com")
    headers = auth_headers(token)

    for path in (
        "/api/transparency/model-metrics",
        "/api/transparency/full-report",
        "/api/transparency/pipeline-execution",
    ):
        resp = client.get(path, headers=headers)
        assert resp.status_code == 403, path


def test_pipeline_execution_returns_labelled_demo_for_admin(client):
    resp = client.get(
        "/api/transparency/pipeline-execution",
        headers=admin_auth_headers(client),
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["is_demo"] is True
    assert body["data_provenance"] == "simulated"


def test_pipeline_execution_returns_admin_owned_farm_trace(client, monkeypatch):
    monkeypatch.setattr(
        transparency_module,
        "_execute_pipeline_with_timing",
        lambda context: {"farm_id": context.farm_id, "agents": []},
    )
    headers = admin_auth_headers(client)
    farm_id = create_farm(client, headers)

    resp = client.get(
        "/api/transparency/pipeline-execution",
        params={"farm_id": farm_id},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["farm_id"] == farm_id
    assert body["is_demo"] is False
    assert body["data_provenance"] == "simulated"


def test_full_report_requires_admin(client):
    assert client.get("/api/transparency/full-report").status_code == 401

    token, _ = register_user(client, "transparency-report-farmer@example.com")
    farmer_resp = client.get(
        "/api/transparency/full-report",
        headers=auth_headers(token),
    )
    assert farmer_resp.status_code == 403

    admin_resp = client.get(
        "/api/transparency/full-report",
        headers=admin_auth_headers(client),
    )
    assert admin_resp.status_code == 200
    pipeline = admin_resp.json()["pipeline_execution"]
    assert pipeline["is_demo"] is True
    assert pipeline["data_provenance"] == "simulated"


def test_pipeline_execution_unknown_farm_returns_404_for_admin(client):
    resp = client.get(
        "/api/transparency/pipeline-execution",
        params={"farm_id": "FARM-DOES-NOT-EXIST"},
        headers=admin_auth_headers(client),
    )
    assert resp.status_code == 404
