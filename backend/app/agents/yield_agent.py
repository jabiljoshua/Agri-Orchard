"""Yield & Economics Agent — predicts yield and estimates revenue/cost for fruit crops."""

import csv
import os
from typing import List

from ..schemas.agent_models import AgentContext, YieldPrediction, CropSuitabilityScore, LocationEnrichment

_possible_yield_paths = [
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "yield_prediction", "yield_data.csv"),
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "yield_data.csv"),
]
YIELD_DATA_PATH = next((p for p in _possible_yield_paths if os.path.exists(p)), _possible_yield_paths[0])

from shared.config.crop_data import CROPS
from ..services.dataset_service import get_crop_priors


def _load_yield_data() -> dict:
    data = {}
    with open(YIELD_DATA_PATH, encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            crop = row["crop_id"]
            state = row["state"]
            if crop not in data:
                data[crop] = {}
            data[crop][state] = {
                "avg_yield": float(row["avg_yield_tons_per_acre"]),
                "min_yield": float(row["min_yield"]),
                "max_yield": float(row["max_yield"]),
            }
    return data


def process(
    context: AgentContext,
    location: LocationEnrichment,
    suitability_scores: List[CropSuitabilityScore],
) -> List[YieldPrediction]:
    yield_data = _load_yield_data()
    results = []

    for score in suitability_scores:
        crop_id = score.crop_id
        crop = CROPS.get(crop_id)
        if not crop:
            continue

        state_yields = yield_data.get(crop_id, {})
        state_data = state_yields.get(context.state)

        if state_data:
            base_yield = state_data["avg_yield"]
            min_yield = state_data["min_yield"]
            max_yield = state_data["max_yield"]
        else:
            national_data = yield_data.get(crop_id, {})
            all_yields = [d["avg_yield"] for d in national_data.values()]
            base_yield = sum(all_yields) / len(all_yields) if all_yields else crop.get("yield_per_acre_tons", 5.0)
            min_yield = crop.get("yield_per_acre_tons", 5.0) * 0.6
            max_yield = crop.get("yield_per_acre_tons", 5.0) * 1.4

        suitability_modifier = 0.5 + (score.overall_score / 100.0) * 0.5
        predicted = round(base_yield * suitability_modifier, 2)

        # Cross-reference with dataset yield priors
        priors = get_crop_priors(state=context.state, crop_id=crop_id)
        if priors and priors["record_count"] > 0:
            prior_yield = priors["prior_yield_t_per_acre"]
            predicted = round(predicted * 0.6 + prior_yield * 0.4, 2)

        price = crop.get("market_price_per_quintal", 0)
        revenue = round(predicted * price * 10, 2)
        cost = crop.get("establishment_cost_per_acre", 0)

        if score.overall_score >= 75:
            confidence = "high"
        elif score.overall_score >= 50:
            confidence = "medium"
        else:
            confidence = "low"

        results.append(YieldPrediction(
            crop_id=crop_id,
            crop_name=crop["name"],
            predicted_yield_tons_per_acre=predicted,
            min_expected_tons=round(min_yield * suitability_modifier, 2),
            max_expected_tons=round(max_yield * suitability_modifier, 2),
            confidence=confidence,
            revenue_estimate_per_acre=revenue,
            cost_estimate_per_acre=float(cost) if cost else None,
        ))

    return results
