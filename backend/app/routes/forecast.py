"""Forecast API routes."""

from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional, List, Tuple

from ..services.forecast_service import run_arima_forecast

router = APIRouter()


class ForecastRequest(BaseModel):
    node_id: str = Field("orchard_01", description="Orchard node to forecast")
    target: str = Field("soil_moisture", description="Sensor to forecast")
    steps: int = Field(168, ge=1, le=720, description="Forecast steps (hours)")
    order: Tuple[int, int, int] = Field((2, 1, 2), description="ARIMA (p,d,q)")


@router.post("/forecast")
async def create_forecast(req: ForecastRequest):
    """Generate ARIMA forecast for an orchard sensor."""
    result = run_arima_forecast(
        node_id=req.node_id,
        target=req.target,
        steps=req.steps,
        order=req.order,
    )
    return result


@router.get("/forecast/{node_id}")
async def get_cached_forecast(node_id: str):
    """Get cached forecast for an orchard node (if available)."""
    return {"node_id": node_id, "status": "no cached forecast available"}
