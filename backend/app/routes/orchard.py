"""Orchard recommendation route — fruit crop selection and environment assessment."""

from datetime import timedelta

from fastapi import APIRouter, Query

from ..services.influx_service import query_sensor_data
from shared.utils.sensor_config import FRUIT_CROPS

router = APIRouter()


def _assess_environment(reading):
    """Assess current environment conditions for orchard health."""
    issues = []
    strengths = []

    m = reading.get("soil_moisture")
    t = reading.get("canopy_temp")
    h = reading.get("humidity")
    lux = reading.get("light_lux")
    brix = reading.get("fruit_brix")
    chlorophyll = reading.get("leaf_chlorophyll")
    drip = reading.get("drip_flow")

    if m is not None:
        if m < 30:
            issues.append("Low soil moisture — increase irrigation")
        elif m > 80:
            issues.append("High soil moisture — risk of root rot, reduce irrigation")
        else:
            strengths.append("Soil moisture is optimal")

    if t is not None:
        if t > 40:
            issues.append("Canopy temperature too high — apply shade nets or misting")
        elif t < 5:
            issues.append("Frost risk — activate frost protection")
        else:
            strengths.append("Canopy temperature is within range")

    if h is not None:
        if h > 85:
            issues.append("High humidity — risk of fungal disease, improve ventilation")
        elif h < 30:
            issues.append("Low humidity — increase misting or evaporation pads")
        else:
            strengths.append("Humidity levels are healthy")

    if lux is not None and lux > 100000:
        issues.append("Excessive light — consider shade netting")

    if drip is not None and drip < 1:
        issues.append("Drip irrigation flow critically low — check system")
    elif drip is not None and drip > 0:
        strengths.append("Drip irrigation system operational")

    if brix is not None and brix > 0:
        if brix < 8:
            issues.append("Fruit Brix low — may need more sunlight or nutrition")
        elif brix > 12:
            strengths.append("Excellent fruit sugar content")

    if chlorophyll is not None and chlorophyll > 0:
        if chlorophyll < 30:
            issues.append("Low leaf chlorophyll — possible nitrogen deficiency")
        elif chlorophyll > 45:
            strengths.append("Good leaf health (chlorophyll)")

    return strengths, issues


def _recommend_fruits(reading, available_crops=None):
    """Score fruit crops against current environment conditions."""
    if available_crops is None:
        available_crops = FRUIT_CROPS

    results = []
    m = reading.get("soil_moisture")
    t = reading.get("canopy_temp")
    h = reading.get("humidity")
    ambient = reading.get("ambient_temp")

    for crop_id, crop in available_crops.items():
        score = 0
        total = 0
        matching = []

        temp_ref = ambient if ambient is not None else t

        checks = [
            ("soil_moisture", m, crop["moisture_range"]),
            ("temperature", temp_ref, crop["temp_range"]),
            ("humidity", h, crop["humidity_range"]),
        ]

        for param, val, (lo, hi) in checks:
            if val is not None:
                total += 1
                if lo <= val <= hi:
                    score += 1
                    matching.append(param)
                elif lo - 5 <= val <= hi + 5:
                    score += 0.5
                    matching.append(f"{param} (marginal)")

        if total > 0:
            pct = round(score / total * 100)
            results.append({
                "crop": crop["name"],
                "crop_id": crop_id,
                "suitability": pct,
                "matching_params": matching,
                "season": crop["season"],
                "market_demand": crop["market_demand"],
                "estimated_yield": f"{crop['yield_per_acre_tons']} tons/acre",
                "maturity": f"{crop['maturity_years']} year(s)",
                "cost_per_acre": crop["establishment_cost_per_acre"],
            })

    results.sort(key=lambda x: x["suitability"], reverse=True)
    return results


@router.get("/orchard/recommendation")
async def get_orchard_recommendation(
    node_id: str = Query("orchard_01", description="Orchard node to analyze"),
):
    """Get fruit crop recommendation and environment assessment for an orchard node."""
    df = query_sensor_data([node_id], timedelta(hours=24))

    if df.empty:
        return {
            "node_id": node_id,
            "status": "no data",
            "message": "No sensor data available. Start the data pipeline first.",
            "environment_assessment": None,
            "recommendations": [],
        }

    latest = df.iloc[-1]
    reading = {}
    for field in [
        "soil_moisture", "canopy_temp", "ambient_temp", "humidity",
        "light_lux", "fruit_brix", "leaf_chlorophyll", "drip_flow",
    ]:
        if field in df.columns:
            val = latest[field]
            reading[field] = float(val) if val is not None else None

    strengths, issues = _assess_environment(reading)
    recommendations = _recommend_fruits(reading)

    return {
        "node_id": node_id,
        "status": "ok",
        "current_reading": reading,
        "environment_assessment": {
            "strengths": strengths,
            "issues": issues,
            "overall": "Good" if len(issues) == 0 else "Needs Attention",
        },
        "recommendations": recommendations[:5],
    }


@router.get("/orchard/crops")
async def list_fruit_crops():
    """List all available fruit crops with their requirements."""
    return {
        "count": len(FRUIT_CROPS),
        "crops": [
            {
                "id": cid,
                "name": c["name"],
                "category": c["category"],
                "season": c["season"],
                "temp_range": c["temp_range"],
                "moisture_range": c["moisture_range"],
                "market_demand": c["market_demand"],
                "yield_per_acre_tons": c["yield_per_acre_tons"],
                "maturity_years": c["maturity_years"],
                "cost_per_acre": c["establishment_cost_per_acre"],
            }
            for cid, c in FRUIT_CROPS.items()
        ],
    }
