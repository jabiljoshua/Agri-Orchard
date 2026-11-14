"""Route smoke tests for the health endpoint."""

from app.routes import health as health_module
from app.services import influx_service


class _InfluxClient:
    def __init__(self, reachable: bool):
        self.reachable = reachable

    def ping(self):
        if not self.reachable:
            raise ConnectionError("influx unavailable")


def test_health_reports_degraded_when_dependencies_are_down(client, monkeypatch):
    monkeypatch.setattr(health_module, "_port_reachable", lambda host, port: False)
    monkeypatch.setattr(influx_service, "get_influx_client", lambda: _InfluxClient(False))

    resp = client.get("/api/health")

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "degraded"
    assert body["mqtt_connected"] is False
    assert body["influx_connected"] is False
    assert "uptime" in body


def test_health_reports_healthy_when_dependencies_are_up(client, monkeypatch):
    monkeypatch.setattr(health_module, "_port_reachable", lambda host, port: True)
    monkeypatch.setattr(influx_service, "get_influx_client", lambda: _InfluxClient(True))

    resp = client.get("/api/health")

    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "healthy"
    assert body["mqtt_connected"] is True
    assert body["influx_connected"] is True
