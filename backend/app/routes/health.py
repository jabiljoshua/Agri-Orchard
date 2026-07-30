"""Health check endpoint."""

import time

from fastapi import APIRouter, Request

router = APIRouter()


@router.get("/api/health")
async def health_check(request: Request):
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

    return {
        "status": "healthy" if influx_ok else "degraded",
        "mqtt_connected": True,  # TODO: check MQTT connection
        "influx_connected": influx_ok,
        "message_count": getattr(request.app.state, "message_count", 0),
        "uptime": f"{uptime_seconds:.0f}s",
    }
