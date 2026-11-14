"""Action Logic API routes — converts forecasts into actionable agricultural advice."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from ..services.forecast_service import run_arima_forecast
from ..services.action_logic import generate_actions_for_crop, generate_actions_for_recommendations
from ..services.recommendation_service import recommend_crops

router = APIRouter()


class ActionRequest(BaseModel):
    """Request for generating actions from forecasts."""
    node_id: str = Field("orchard_01", description="Orchard node to forecast")
    crop_id: Optional[str] = Field(None, description="Specific crop to generate actions for (optional)")
    season: Optional[str] = Field(None, description="Season for crop recommendations")
    steps: int = Field(168, ge=1, le=720, description="Forecast horizon in hours")
    order: tuple = Field((2, 1, 2), description="ARIMA (p,d,q) order")
    land_conditions: Optional[Dict[str, Any]] = Field(None, description="Land conditions for recommendations")
    climate_info: Optional[Dict[str, Any]] = Field(None, description="Climate info for recommendations")
    lat: Optional[float] = Field(None, description="Latitude for recommendations")
    lon: Optional[float] = Field(None, description="Longitude for recommendations")


class ActionItem(BaseModel):
    """Single action item."""
    variable: str
    forecast_value: Optional[float]
    threshold: str
    status: str
    explanation: str
    confidence: float
    source: str
    crop_id: Optional[str] = None
    crop_name: Optional[str] = None
    recommendation_rank: Optional[int] = None


class ActionResponse(BaseModel):
    """Response with action items."""
    node_id: str
    crop_id: Optional[str]
    actions: List[ActionItem]
    prototype_note: str = Field(
        default="Action Logic is a PROTOTYPE feature. The system compares forecast values with crop-specific "
                "acceptable ranges before generating an advisory status. This is NOT automatic irrigation control. "
                "Thresholds marked with '*' require agronomist validation.",
        description="Prototype disclaimer"
    )
    generated_at: str


@router.post("/forecast/actions", response_model=ActionResponse)
async def generate_forecast_actions(req: ActionRequest):
    """
    Generate actionable agricultural advice from forecast data.

    If crop_id is provided, generates actions for that specific crop.
    If crop_id is not provided, generates actions for top recommended crops
    based on location/conditions (requires lat/lon or land_conditions).
    """
    from datetime import datetime, timezone

    # Sensors to forecast
    sensors = [
        "ambient_temp", "canopy_temp", "soil_moisture",
        "humidity", "rainfall", "light_lux"
    ]

    # Fetch forecasts for all relevant sensors
    forecast_data = {}
    forecast_metrics = {}

    for sensor in sensors:
        result = run_arima_forecast(
            node_id=req.node_id,
            target=sensor,
            steps=req.steps,
            order=req.order,
        )
        forecast_data[sensor] = result
        if result.get("metrics"):
            # Use the first sensor's metrics as representative
            if not forecast_metrics:
                forecast_metrics = result["metrics"]

    actions = []

    if req.crop_id:
        # Generate actions for specific crop
        crop_actions = generate_actions_for_crop(
            req.crop_id,
            forecast_data,
            forecast_metrics
        )
        actions.extend(crop_actions)
    else:
        # Need to get recommendations first
        if not req.lat or not req.lon:
            raise HTTPException(
                status_code=400,
                detail="Either crop_id must be provided, or lat/lon for automatic recommendations"
            )

        rec_result = recommend_crops(
            lat=req.lat,
            lon=req.lon,
            season=req.season,
            land_conditions=req.land_conditions,
            climate_info=req.climate_info,
            top_n=5
        )

        recommendations = rec_result.get("recommendations", [])
        if not recommendations:
            raise HTTPException(
                status_code=404,
                detail="No crop recommendations found for the given conditions"
            )

        # Generate actions for all recommended crops
        all_actions = generate_actions_for_recommendations(
            recommendations,
            forecast_data,
            forecast_metrics
        )
        actions.extend(all_actions)

    return ActionResponse(
        node_id=req.node_id,
        crop_id=req.crop_id,
        actions=actions,
        generated_at=datetime.now(timezone.utc).isoformat()
    )


@router.get("/forecast/actions/{node_id}")
async def get_cached_actions(node_id: str):
    """Get cached actions for an orchard node (placeholder)."""
    return {"node_id": node_id, "status": "no cached actions available"}