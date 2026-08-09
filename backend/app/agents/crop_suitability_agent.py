"""Crop Suitability Agent — scores fruit crops against soil and climate parameters."""

import csv
import os
from typing import List, Optional

from ..schemas.agent_models import AgentContext, CropSuitabilityScore, LocationEnrichment

from shared.config.crop_data import CROPS
from ..services.dataset_service import get_crop_priors
from ..services.recommendation_service import _season_match_score

_possible_rules_paths = [
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "soil_rules", "soil_crop_rules.csv"),
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "soil_crop_rules.csv"),
]
RULES_PATH = next((p for p in _possible_rules_paths if os.path.exists(p)), _possible_rules_paths[0])


def _load_rules() -> list:
    rules = []
    with open(RULES_PATH, encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            rules.append(row)
    return rules


def _clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


def _range_score(value: float, lo: float, hi: float, margin: float = 5.0) -> float:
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


def _soil_type_match(soil_type: str, preferred: list) -> float:
    if not soil_type:
        return 50.0
    soil_lower = soil_type.lower().replace("_", " ").replace("-", " ").strip()
    for p in preferred:
        p_lower = p.lower().replace("_", " ").replace("-", " ").strip()
        if p_lower in soil_lower or soil_lower in p_lower:
            return 100.0
    return 30.0


def process(context: AgentContext, location: LocationEnrichment) -> List[CropSuitabilityScore]:
    rules = _load_rules()
    results = []

    fruit_crops = {k: v for k, v in CROPS.items() if v.get("category") == "fruit"}

    for crop_id, crop in fruit_crops.items():
        crop_rules = [r for r in rules if r["crop_id"] == crop_id]

        if crop_rules:
            climate_score = _calculate_climate_score(crop, context, location)
            soil_score = _calculate_soil_score(crop, context, location, crop_rules)
            water_score = _calculate_water_score(crop, context)
            overall = round(climate_score * 0.35 + soil_score * 0.35 + water_score * 0.30)
        else:
            temp_score = _range_score(location.avg_temp_c, *crop["temp_range"])
            ph_score = _range_score(context.soil_ph, *crop["soil_ph_range"])
            m_score = _range_score(context.moisture or 50, *crop["soil_moisture_range"])
            st_score = _soil_type_match(context.soil_type, crop.get("soil_type", []))
            rh_score = _range_score(location.avg_humidity_pct, *crop.get("humidity_range", (40, 80)))

            climate_score = round(temp_score * 0.6 + rh_score * 0.4)
            soil_score = round(ph_score * 0.4 + m_score * 0.3 + st_score * 0.3)
            water_score = round(_range_score(context.moisture or 50, *crop["soil_moisture_range"]))
            overall = round(climate_score * 0.35 + soil_score * 0.35 + water_score * 0.30)

        # Cross-reference with dataset priors
        priors = get_crop_priors(state=context.state, crop_id=crop_id)
        if priors and priors["record_count"] > 0:
            prior_rec_score = priors["prior_recommendation_score"] * 100
            overall = round(overall * 0.7 + prior_rec_score * 0.3)

        # Season suitability modifier
        if context.season:
            crop_season = crop.get("season", "Perennial")
            season_mod = _season_match_score(crop_season, context.season)
            overall = round(overall * (season_mod / 100.0))

        overall = int(_clamp(overall, 0, 100))

        results.append(CropSuitabilityScore(
            crop_id=crop_id,
            crop_name=crop["name"],
            suitability_pct=overall,
            climate_score=float(climate_score),
            soil_score=float(soil_score),
            water_score=float(water_score),
            overall_score=float(overall),
        ))

    results.sort(key=lambda x: x.overall_score, reverse=True)
    return results


def _calculate_climate_score(crop: dict, context: AgentContext, location: LocationEnrichment) -> float:
    temp_score = _range_score(location.avg_temp_c, *crop["temp_range"])
    hum_score = _range_score(location.avg_humidity_pct, *crop.get("humidity_range", (40, 80)))
    rain_score = _range_score(location.avg_rainfall_mm, *crop["rainfall_range_mm"])
    return temp_score * 0.5 + hum_score * 0.25 + rain_score * 0.25


def _calculate_soil_score(crop: dict, context: AgentContext, location: LocationEnrichment, rules: list) -> float:
    ph_score = _range_score(context.soil_ph, *crop["soil_ph_range"])

    preferred_types = set()
    for r in rules:
        preferred_types.add(r["soil_type"])
    st_score = _soil_type_match(context.soil_type, list(preferred_types))

    m_score = _range_score(context.moisture or 50, *crop["soil_moisture_range"])
    return ph_score * 0.4 + m_score * 0.3 + st_score * 0.3


def _calculate_water_score(crop: dict, context: AgentContext) -> float:
    req = crop.get("water_requirement", "moderate")
    avail = context.water_availability or "moderate"

    match = {
        ("high", "abundant"): 100,
        ("high", "moderate"): 60,
        ("high", "scarce"): 20,
        ("moderate", "abundant"): 80,
        ("moderate", "moderate"): 100,
        ("moderate", "scarce"): 50,
        ("low", "abundant"): 70,
        ("low", "moderate"): 100,
        ("low", "scarce"): 90,
    }
    return float(match.get((req, avail), 60))
