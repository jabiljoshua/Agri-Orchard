"""Crop recommendation routes — the core new API endpoints."""

from datetime import timedelta

from fastapi import APIRouter, HTTPException, Query

from shared.config.crop_data import CROPS, CATEGORY_META, SOIL_TYPES
from shared.config.tamil_nadu import (
    TAMIL_NADU_STATE,
    is_in_tamil_nadu_bounds,
    validate_tamil_nadu_location,
)
from shared.schemas.crop_recommendation import (
    RecommendRequest,
    RecommendResponse,
    SuitabilityRequest,
    SuitabilityResponse,
    ClimateSummaryResponse,
    MarketSummaryResponse,
    AdviceRequest,
    AdviceResponse,
)

from ..services.recommendation_service import recommend_crops, get_single_crop_suitability
from ..services.climate_service import get_climate_summary
from ..services.market_service import get_market_summary
from ..services.explanation_service import generate_advice

router = APIRouter()


def _validated_location(location):
    try:
        return validate_tamil_nadu_location(location.state, location.district)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/crops/recommend")
async def get_crop_recommendations(req: RecommendRequest):
    """Get top-N crop recommendations based on land location and conditions."""
    state, district = _validated_location(req.location)

    land = {}
    if req.land:
        if req.land.soil_type:
            land["soil_type"] = req.land.soil_type
        if req.land.soil_ph is not None:
            land["soil_ph"] = req.land.soil_ph
        if req.land.moisture is not None:
            land["moisture"] = req.land.moisture

    climate = {}
    if req.climate:
        if req.climate.temperature is not None:
            climate["temperature"] = req.climate.temperature
        if req.climate.humidity is not None:
            climate["humidity"] = req.climate.humidity
        if req.climate.rainfall_mm is not None:
            climate["rainfall_mm"] = req.climate.rainfall_mm

    _lat = req.location.lat if req.location.lat is not None else 11.1271
    _lon = req.location.lon if req.location.lon is not None else 78.6569
    if not is_in_tamil_nadu_bounds(_lat, _lon):
        raise HTTPException(status_code=400, detail="Coordinates must be within Tamil Nadu")

    result = recommend_crops(
        lat=_lat,
        lon=_lon,
        season=req.season,
        land_conditions=land,
        climate_info=climate,
        top_n=req.top_n,
        elevation_m=req.location.elevation_m,
        agro_climatic_zone=req.location.agro_climatic_zone,
    )

    if "meta" not in result or not isinstance(result["meta"], dict):
        result["meta"] = {}
    result["meta"]["season"] = req.season or "Rainy Season"

    result["location"] = {
        "lat": _lat,
        "lon": _lon,
        "village": req.location.village,
        "district": district,
        "state": state,
        "pincode": req.location.pincode,
    }

    return result


@router.post("/crops/suitability")
async def get_crop_suitability(req: SuitabilityRequest):
    """Get suitability score for a specific crop at a location."""
    _validated_location(req.location)

    land = {}
    if req.land:
        if req.land.soil_type:
            land["soil_type"] = req.land.soil_type
        if req.land.soil_ph is not None:
            land["soil_ph"] = req.land.soil_ph
        if req.land.moisture is not None:
            land["moisture"] = req.land.moisture

    climate = {}
    if req.climate:
        if req.climate.temperature is not None:
            climate["temperature"] = req.climate.temperature
        if req.climate.humidity is not None:
            climate["humidity"] = req.climate.humidity
        if req.climate.rainfall_mm is not None:
            climate["rainfall_mm"] = req.climate.rainfall_mm

    _lat = req.location.lat if req.location.lat is not None else 11.1271
    _lon = req.location.lon if req.location.lon is not None else 78.6569
    if not is_in_tamil_nadu_bounds(_lat, _lon):
        raise HTTPException(status_code=400, detail="Coordinates must be within Tamil Nadu")

    result = get_single_crop_suitability(
        crop_id=req.crop_id,
        lat=_lat,
        lon=_lon,
        land_conditions=land,
        climate_info=climate,
        elevation_m=req.location.elevation_m,
        agro_climatic_zone=req.location.agro_climatic_zone,
    )

    if result is None:
        return {"error": f"Crop '{req.crop_id}' not found", "available_crops": list(CROPS.keys())}

    return result


@router.get("/climate/summary")
async def get_climate(
    lat: float = Query(..., ge=-90, le=90, description="Latitude"),
    lon: float = Query(..., ge=-180, le=180, description="Longitude"),
):
    """Get climate and weather summary for a Tamil Nadu location."""
    if not is_in_tamil_nadu_bounds(lat, lon):
        raise HTTPException(status_code=400, detail="Coordinates must be within Tamil Nadu")
    return get_climate_summary(lat, lon)


@router.get("/market/summary")
async def get_market(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    crop_ids: str = Query(None, description="Comma-separated crop IDs"),
):
    """Get market intelligence for crops at a Tamil Nadu location."""
    if not is_in_tamil_nadu_bounds(lat, lon):
        raise HTTPException(status_code=400, detail="Coordinates must be within Tamil Nadu")
    ids = [c.strip() for c in crop_ids.split(",")] if crop_ids else None
    return get_market_summary(lat, lon, crop_ids=ids)


@router.post("/crops/advice")
async def get_crop_advice(req: AdviceRequest):
    """Generate actionable farming advice for a specific crop."""
    return generate_advice(
        crop_id=req.crop_id,
        crop_name=req.crop_name,
        suitability_score=req.suitability_score,
        field_conditions=req.field_conditions,
        season=req.season,
        location=req.location.model_dump() if req.location else None,
    )


@router.get("/crops/catalog")
async def list_all_crops():
    """List all available crops with their requirements."""
    result = []
    for crop_id, crop in CROPS.items():
        meta = CATEGORY_META.get(crop["category"], {})
        result.append({
            "id": crop_id,
            "name": crop["name"],
            "category": crop["category"],
            "category_label": meta.get("label", crop["category"]),
            "category_icon": meta.get("icon", ""),
            "season": crop["season"],
            "temp_range": crop["temp_range"],
            "moisture_range": crop["soil_moisture_range"],
            "rainfall_range_mm": crop["rainfall_range_mm"],
            "soil_ph_range": crop["soil_ph_range"],
            "water_requirement": crop["water_requirement"],
            "growth_duration_days": crop["growth_duration_days"],
            "yield_per_acre_tons": crop["yield_per_acre_tons"],
            "market_price_per_quintal": crop["market_price_per_quintal"],
            "market_demand": crop["market_demand"],
            "establishment_cost_per_acre": crop["establishment_cost_per_acre"],
            "description": crop.get("description", ""),
        })
    return {"count": len(result), "crops": result}


@router.get("/crops/categories")
async def list_categories():
    """List crop categories with crop counts."""
    from collections import Counter
    counts = Counter(c["category"] for c in CROPS.values())
    result = []
    for cat_id, meta in CATEGORY_META.items():
        result.append({
            "id": cat_id,
            "label": meta["label"],
            "color": meta["color"],
            "icon": meta["icon"],
            "count": counts.get(cat_id, 0),
        })
    return {"count": len(result), "categories": result}


@router.get("/crops/reference")
async def get_reference_data():
    """Return reference data for form dropdowns (states, soil types, seasons)."""
    return {
        "states": [TAMIL_NADU_STATE],
        "soil_types": SOIL_TYPES,
        "seasons": [
            {"value": "Summer", "label": "Summer (Hot/Dry)", "months": "Mar-May"},
            {"value": "Winter", "label": "Winter (Cool/Dry)", "months": "Nov-Feb"},
            {"value": "Spring", "label": "Spring (Moderate)", "months": "Feb-Apr"},
            {"value": "Rainy Season", "label": "Rainy Season (Monsoon)", "months": "Jun-Oct"},
        ],
    }
