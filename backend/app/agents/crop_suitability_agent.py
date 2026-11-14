"""Crop Suitability Agent — scores fruit crops against soil and climate parameters."""

import csv
import os
from typing import List, Optional

from ..schemas.agent_models import AgentContext, CropSuitabilityScore, LocationEnrichment, ScoreFormulaBreakdown
from ..weights import (
    PRIMARY_WEIGHTS,
    CLIMATE_SUB_WEIGHTS,
    SOIL_SUB_WEIGHTS,
    BLENDING_WEIGHTS,
    SEASON_MODIFIERS,
    SUITABILITY_CUTOFF,
)

from shared.config.crop_data import CROPS
from ..services.dataset_service import get_crop_priors
from ..services.recommendation_service import _season_match_score
from ..services.model_service import predict_crop_probabilities
from ..services.eligibility_service import evaluate_crop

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

    # Get ML model probabilities for all crops (once per request)
    try:
        ml_probs = predict_crop_probabilities(context, location)
    except Exception as e:
        print(f"[WARN] ML model prediction failed: {e}")
        ml_probs = {}

    for crop_id, crop in fruit_crops.items():
        crop_rules = [r for r in rules if r["crop_id"] == crop_id]

        if crop_rules:
            climate_score = _calculate_climate_score(crop, context, location)
            soil_score = _calculate_soil_score(crop, context, location, crop_rules)
            water_score = _calculate_water_score(crop, context)
            pre_blend_score = round(
                climate_score * PRIMARY_WEIGHTS["climate"]
                + soil_score * PRIMARY_WEIGHTS["soil"]
                + water_score * PRIMARY_WEIGHTS["water"]
            )
        else:
            temp_score = _range_score(location.avg_temp_c, *crop["temp_range"])
            ph_score = _range_score(context.soil_ph, *crop["soil_ph_range"])
            m_score = _range_score(context.moisture or 50, *crop["soil_moisture_range"])
            st_score = _soil_type_match(context.soil_type, crop.get("soil_type", []))
            rh_score = _range_score(location.avg_humidity_pct, *crop.get("humidity_range", (40, 80)))

            climate_score = round(temp_score * 0.6 + rh_score * 0.4)
            soil_score = round(ph_score * 0.4 + m_score * 0.3 + st_score * 0.3)
            water_score = round(_range_score(context.moisture or 50, *crop["soil_moisture_range"]))
            pre_blend_score = round(
                climate_score * PRIMARY_WEIGHTS["climate"]
                + soil_score * PRIMARY_WEIGHTS["soil"]
                + water_score * PRIMARY_WEIGHTS["water"]
            )

        # Cross-reference with dataset priors
        priors = get_crop_priors(state=context.state, crop_id=crop_id)
        prior_rec_score = None
        post_prior_score = pre_blend_score
        if priors and priors["record_count"] > 0:
            prior_rec_score = priors["prior_recommendation_score"] * 100
            post_prior_score = round(
                pre_blend_score * (1 - BLENDING_WEIGHTS["priors_suitability"])
                + prior_rec_score * BLENDING_WEIGHTS["priors_suitability"]
            )

        # Cross-reference with ML model prediction (NEW)
        ml_score = None
        post_ml_score = post_prior_score
        if crop_id in ml_probs:
            ml_score = ml_probs[crop_id] * 100  # Convert probability to percentage
            post_ml_score = round(
                post_prior_score * (1 - BLENDING_WEIGHTS["suitability_ml_vs_rules"]["ml"])
                + ml_score * BLENDING_WEIGHTS["suitability_ml_vs_rules"]["ml"]
            )

        # Season suitability modifier
        season_mod = SEASON_MODIFIERS["match"]
        if context.season:
            crop_season = crop.get("season", "Perennial")
            season_match = _season_match_score(crop_season, context.season)
            season_mod = season_match / 100.0

        final_score = int(_clamp(round(post_ml_score * season_mod), 0, 100))

        score_formula = ScoreFormulaBreakdown(
            climate_score=round(climate_score, 2),
            soil_score=round(soil_score, 2),
            water_score=round(water_score, 2),
            climate_weight=PRIMARY_WEIGHTS["climate"],
            soil_weight=PRIMARY_WEIGHTS["soil"],
            water_weight=PRIMARY_WEIGHTS["water"],
            dataset_prior_score=round(prior_rec_score, 2) if prior_rec_score is not None else None,
            prior_weight=BLENDING_WEIGHTS["priors_suitability"],
            ml_score=round(ml_score, 2) if ml_score is not None else None,
            ml_weight=BLENDING_WEIGHTS["suitability_ml_vs_rules"]["ml"],
            pre_blend_score=round(pre_blend_score, 2),
            post_prior_score=round(post_prior_score, 2) if priors and priors["record_count"] > 0 else None,
            post_ml_score=round(post_ml_score, 2) if ml_score is not None else None,
            season_modifier=round(season_mod, 4),
            final_score=float(final_score),
        )

        results.append(CropSuitabilityScore(
            crop_id=crop_id,
            crop_name=crop["name"],
            suitability_pct=final_score,
            climate_score=float(climate_score),
            soil_score=float(soil_score),
            water_score=float(water_score),
            overall_score=float(final_score),
            score_formula=score_formula,
            eligibility=evaluate_crop(
                crop_id,
                elevation_m=context.elevation_m,
                agro_climatic_zone=context.agro_climatic_zone,
            ),
        ))

    results.sort(key=lambda x: x.overall_score, reverse=True)
    return results


def _calculate_climate_score(crop: dict, context: AgentContext, location: LocationEnrichment) -> float:
    temp_score = _range_score(location.avg_temp_c, *crop["temp_range"])
    hum_score = _range_score(location.avg_humidity_pct, *crop.get("humidity_range", (40, 80)))
    rain_score = _range_score(location.avg_rainfall_mm, *crop["rainfall_range_mm"])
    return (
        temp_score * CLIMATE_SUB_WEIGHTS["temperature"]
        + hum_score * CLIMATE_SUB_WEIGHTS["humidity"]
        + rain_score * CLIMATE_SUB_WEIGHTS["rainfall"]
    )


def _calculate_soil_score(crop: dict, context: AgentContext, location: LocationEnrichment, rules: list) -> float:
    ph_score = _range_score(context.soil_ph, *crop["soil_ph_range"])

    preferred_types = set()
    for r in rules:
        preferred_types.add(r["soil_type"])
    st_score = _soil_type_match(context.soil_type, list(preferred_types))

    m_score = _range_score(context.moisture or 50, *crop["soil_moisture_range"])
    return (
        ph_score * SOIL_SUB_WEIGHTS["ph"]
        + m_score * SOIL_SUB_WEIGHTS["moisture"]
        + st_score * SOIL_SUB_WEIGHTS["soil_type"]
    )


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
