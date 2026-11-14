"""Health check endpoint."""

import socket
import time

from fastapi import APIRouter, Request

from ..config import settings

router = APIRouter()


def _port_reachable(host: str, port: int, timeout: float = 1.0) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


@router.get("/api/health")
def health_check(request: Request):
    """System health check — verifies MQTT and InfluxDB connectivity."""
    from ..services.influx_service import get_influx_client

    uptime_seconds = time.time() - getattr(request.app.state, "start_time", time.time())

    # Check InfluxDB
    influx_ok = False
    try:
        client = get_influx_client()
        client.ping()
        influx_ok = True
    except Exception:
        pass

    mqtt_ok = _port_reachable(settings.MQTT_BROKER, settings.MQTT_PORT)

    return {
        "status": "healthy" if influx_ok and mqtt_ok else "degraded",
        "mqtt_connected": mqtt_ok,
        "influx_connected": influx_ok,
        "message_count": getattr(request.app.state, "message_count", 0),
        "uptime": f"{uptime_seconds:.0f}s",
    }
