"""API routes for querying the AI+IoT agri dataset."""

from fastapi import APIRouter, Query
from typing import Optional

from ..services.dataset_service import (
    list_farms,
    get_farm_summary,
    get_farm_timeseries,
    get_farm_sensors_latest,
    get_crop_summary,
)

router = APIRouter()


@router.get("/dataset/farms")
async def api_list_farms():
    """List all farm IDs available in the dataset."""
    return {"farms": list_farms(), "count": len(list_farms())}


@router.get("/dataset/farm/{farm_id}/summary")
async def api_farm_summary(farm_id: str):
    """Get aggregated AI index averages for a farm."""
    summary = get_farm_summary(farm_id)
    if summary is None:
        return {"error": f"Farm '{farm_id}' not found in dataset"}
    return summary


@router.get("/dataset/farm/{farm_id}/timeseries")
async def api_farm_timeseries(
    farm_id: str,
    limit: Optional[int] = Query(None, description="Max records to return"),
):
    """Get raw timeseries records for a farm."""
    return get_farm_timeseries(farm_id, limit=limit)


@router.get("/dataset/farm/{farm_id}/sensors/latest")
async def api_farm_sensors_latest(
    farm_id: str,
    limit: Optional[int] = Query(6, description="Number of latest readings"),
):
    """Get the most recent IoT sensor readings for a farm."""
    return get_farm_sensors_latest(farm_id, limit=limit)


@router.get("/dataset/crop/{crop}/summary")
async def api_crop_summary(
    crop: str,
    state: Optional[str] = Query(None, description="Filter by state"),
):
    """Get crop-level averages across all farms, optionally by state."""
    result = get_crop_summary(crop, state=state)
    if result is None:
        return {"error": f"No data for crop '{crop}'" + (f" in state '{state}'" if state else "")}
    return result
