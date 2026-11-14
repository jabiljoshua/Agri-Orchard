"""Crop recommendation service — scores all crop types against field conditions."""

import math
from datetime import datetime
from typing import Optional, Dict, Any, List

from shared.config.crop_data import CROPS, CATEGORY_META
from ..weights import CLIMATE_SUB_WEIGHTS, SOIL_SUB_WEIGHTS
from .eligibility_service import dataset_version, evaluate_crop


def _clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


def _range_score(value: float, lo: float, hi: float, margin: float = 5.0) -> float:
    """Score how well a value fits within a range. Returns 0-100."""
    if value is None:
        return 50.0
    if lo <= value <= hi:
        return 100.0
    dist = lo - value if value < lo else value - hi
    if dist <= margin:
        return 60.0
    if dist <= margin * 2:
        return 30.0
    return max(0.0, 100.0 - dist * 5)


def _soil_type_score(soil_type: str, preferred: list) -> float:
    """Score soil type match."""
    if not soil_type:
        return 50.0
    soil_lower = soil_type.lower()
    for p in preferred:
        if p.lower() in soil_lower or soil_lower in p.lower():
            return 100.0
    return 30.0


SEASON_ALIASES = {
    "summer": ["summer", "zaid", "perennial"],
    "winter": ["winter", "rabi", "perennial"],
    "spring": ["spring", "rabi", "zaid", "perennial"],
    "rainy season": ["rainy season", "rainy", "monsoon", "kharif", "perennial"],
    "kharif": ["kharif", "rainy season", "monsoon", "rainy", "perennial"],
    "rabi": ["rabi", "winter", "spring", "perennial"],
    "zaid": ["zaid", "summer", "spring", "perennial"],
    "perennial": ["perennial", "summer", "winter", "spring", "rainy season", "kharif", "rabi", "zaid"],
}


def _season_match_score(crop_season: str, user_season: str) -> float:
    """Check if crop season matches user preference."""
    if not user_season:
        return 70.0

    crop_s = crop_season.lower().strip()
    user_s = user_season.lower().strip()

    if crop_s == user_s:
        return 100.0

    aliases = SEASON_ALIASES.get(user_s, [user_s])
    if crop_s in aliases:
        return 95.0

    if crop_s == "perennial":
        return 85.0

    return 45.0


def _market_score(demand: str, price: int) -> float:
    """Score based on market demand and price."""
    demand_map = {"high": 90, "medium": 60, "low": 30}
    demand_score = demand_map.get(demand.lower(), 50)
    price_score = _clamp(price / 200, 0, 100)
    return demand_score * 0.6 + price_score * 0.4


def _water_score(crop_requirement: str, moisture: Optional[float]) -> float:
    """Score water availability match."""
    req_map = {"high": 70, "moderate": 50, "low": 30}
    ideal = req_map.get(crop_requirement, 50)
    if moisture is None:
        return 50.0
    diff = abs(moisture - ideal)
    return _clamp(100 - diff * 1.5, 0, 100)


def score_crop(crop_id: str, crop: dict, conditions: dict) -> dict:
    """Calculate suitability score for a single crop against conditions."""
    temp = conditions.get("temperature")
    humidity = conditions.get("humidity")
    moisture = conditions.get("moisture")
    soil_type = conditions.get("soil_type")
    soil_ph = conditions.get("soil_ph")
    season = conditions.get("season")
    rainfall = conditions.get("rainfall_mm")

    # Climate score (temperature + humidity)
    t_score = _range_score(temp, *crop["temp_range"]) if temp is not None else 50.0
    h_score = _range_score(humidity, *crop["humidity_range"]) if humidity is not None else 50.0
    r_score = _range_score(rainfall, *crop["rainfall_range_mm"]) if rainfall is not None else 50.0
    climate = round(
        t_score * CLIMATE_SUB_WEIGHTS["temperature"]
        + h_score * CLIMATE_SUB_WEIGHTS["humidity"]
        + r_score * CLIMATE_SUB_WEIGHTS["rainfall"]
    )

    # Soil score (pH + moisture + type)
    ph_score = _range_score(soil_ph, *crop["soil_ph_range"]) if soil_ph is not None else 50.0
    m_score = _range_score(moisture, *crop["soil_moisture_range"]) if moisture is not None else 50.0
    st_score = _soil_type_score(soil_type or "", crop.get("soil_type", []))
    soil = round(
        ph_score * SOIL_SUB_WEIGHTS["ph"]
        + m_score * SOIL_SUB_WEIGHTS["moisture"]
        + st_score * SOIL_SUB_WEIGHTS["soil_type"]
    )

    # Water score
    water = round(_water_score(crop["water_requirement"], moisture))

    # Market score
    market = round(_market_score(crop["market_demand"], crop["market_price_per_quintal"]))

    # Season modifier
    season_mod = _season_match_score(crop["season"], season)

    # Overall: weighted average with season modifier
    overall = round(climate * 0.30 + soil * 0.25 + water * 0.20 + market * 0.25)
    if season_mod < 50:
        overall = round(overall * (season_mod / 100 + 0.5))

    overall = _clamp(overall, 0, 100)

    return {
        "crop_id": crop_id,
        "crop": crop["name"],
        "category": crop["category"],
        "category_label": CATEGORY_META.get(crop["category"], {}).get("label", crop["category"]),
        "season": crop["season"],
        "suitability": overall,
        "score_breakdown": {
            "climate": climate,
            "soil": soil,
            "water": water,
            "market": market,
        },
        "maturity_days": crop["growth_duration_days"],
        "expected_yield_tons_per_acre": crop["yield_per_acre_tons"],
        "market_price_per_quintal": crop["market_price_per_quintal"],
        "water_requirement": crop["water_requirement"],
        "description": crop.get("description", ""),
    }


def recommend_crops(
    lat: float,
    lon: float,
    season: Optional[str] = None,
    land_conditions: Optional[dict] = None,
    climate_info: Optional[dict] = None,
    top_n: int = 5,
    elevation_m: Optional[float] = None,
    agro_climatic_zone: Optional[str] = None,
) -> dict:
    """Score all crops and return top-N recommendations."""
    conditions = {}
    if land_conditions:
        conditions.update(land_conditions)
    if climate_info:
        conditions.update(climate_info)

    results = []
    excluded = []
    for crop_id, crop in CROPS.items():
        eligibility = evaluate_crop(
            crop_id,
            elevation_m=elevation_m,
            agro_climatic_zone=agro_climatic_zone,
        )
        if not eligibility.eligible:
            excluded.append(eligibility.model_dump(mode="json"))
            continue

        scored = score_crop(crop_id, crop, conditions)
        scored["eligibility"] = eligibility.model_dump(mode="json")
        results.append(scored)

    results.sort(key=lambda x: x["suitability"], reverse=True)
    top = results[:top_n]

    return {
        "location": {"lat": lat, "lon": lon, "village": None, "district": None, "state": None, "pincode": None},
        "recommendations": top,
        "meta": {
            "model": "rule-based-v1",
            "total_crops_evaluated": len(CROPS),
            "eligible_crops_evaluated": len(results),
            "eligibility_dataset_version": dataset_version(),
            "excluded_crops": excluded,
            "timestamp": datetime.utcnow().isoformat(),
        },
    }


def get_single_crop_suitability(
    crop_id: str,
    lat: float,
    lon: float,
    land_conditions: Optional[dict] = None,
    climate_info: Optional[dict] = None,
    elevation_m: Optional[float] = None,
    agro_climatic_zone: Optional[str] = None,
) -> Optional[dict]:
    """Get suitability score for a single crop."""
    if crop_id not in CROPS:
        return None

    crop = CROPS[crop_id]
    conditions = {}
    if land_conditions:
        conditions.update(land_conditions)
    if climate_info:
        conditions.update(climate_info)

    eligibility = evaluate_crop(
        crop_id,
        elevation_m=elevation_m,
        agro_climatic_zone=agro_climatic_zone,
    )
    scored = score_crop(crop_id, crop, conditions)
    scored["eligibility"] = eligibility.model_dump(mode="json")
    return scored
