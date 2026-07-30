"""Manual data ingestion endpoint."""

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any

from ..services.influx_service import write_sensor_message

router = APIRouter()


class IngestPayload(BaseModel):
    """Manual sensor data ingestion payload."""

    node_id: str
    timestamp: Optional[str] = None
    lat: float
    lon: float
    battery: float
    sensors: Dict[str, Optional[float]]


@router.post("/ingest")
async def ingest_data(payload: IngestPayload, request: Request):
    """Manually ingest a sensor reading into InfluxDB."""
    # Use provided timestamp or current time
    ts = payload.timestamp or datetime.now(timezone.utc).isoformat()

    message = {
        "node_id": payload.node_id,
        "timestamp": ts,
        "lat": payload.lat,
        "lon": payload.lon,
        "battery": payload.battery,
        "sensors": payload.sensors,
    }

    try:
        write_sensor_message(message)
        request.app.state.message_count += 1
        return {"status": "ok", "message": "Data ingested", "node_id": payload.node_id}
    except Exception as e:
        return {"status": "error", "message": str(e)}
