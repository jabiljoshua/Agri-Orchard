"""Recommendation & Explanation Agent — aggregates agent outputs into ranked recommendations with explanations."""

from typing import List
from datetime import datetime, timezone

from ..schemas.agent_models import (
    AgentContext,
    LocationEnrichment,
    CropSuitabilityScore,
    YieldPrediction,
    DiseaseRisk,
    RankedRecommendation,
    OrchestratorResponse,
)

from shared.config.crop_data import CROPS


def process(
    context: AgentContext,
    location: LocationEnrichment,
    suitability_scores: List[CropSuitabilityScore],
    yield_predictions: List[YieldPrediction],
    disease_risks: List[DiseaseRisk],
) -> OrchestratorResponse:
    yield_map = {y.crop_id: y for y in yield_predictions}
    risk_map = {r.crop_id: r for r in disease_risks}

    recommendations = []
    for idx, score in enumerate(suitability_scores):
        if score.overall_score < 5:
            continue

        yield_pred = yield_map.get(score.crop_id)
        disease_risk = risk_map.get(score.crop_id)

        if not yield_pred or not disease_risk:
            continue

        key_reasons = _generate_reasons(score, yield_pred, disease_risk, location)
        explanation = _generate_explanation(score, yield_pred, disease_risk, location, context)

        recommendations.append(RankedRecommendation(
            rank=idx + 1,
            crop_id=score.crop_id,
            crop_name=score.crop_name,
            suitability_pct=score.overall_score,
            score_breakdown={
                "climate": score.climate_score,
                "soil": score.soil_score,
                "water": score.water_score,
            },
            yield_prediction=yield_pred,
            disease_risk=disease_risk,
            key_reasons=key_reasons,
            explanation=explanation,
        ))

    return OrchestratorResponse(
        farm_id=context.farm_id,
        location=location,
        recommendations=recommendations,
        total_crops_evaluated=len(suitability_scores),
        generated_at=datetime.now(timezone.utc).isoformat(),
    )


def _generate_reasons(
    score: CropSuitabilityScore,
    yield_pred: YieldPrediction,
    disease_risk: DiseaseRisk,
    location: LocationEnrichment,
) -> List[str]:
    reasons = []

    if score.climate_score >= 75:
        reasons.append(f"Well-suited to {location.state}'s climate ({location.climate_type})")
    elif score.climate_score >= 50:
        reasons.append(f"Moderate climate match for {location.state}")
    else:
        reasons.append(f"Climate in {location.state} may be challenging")

    if score.soil_score >= 75:
        reasons.append("Soil conditions are highly favorable")
    elif score.soil_score >= 50:
        reasons.append("Soil conditions are adequate")

    if score.water_score >= 75:
        reasons.append("Water availability matches crop needs well")
    elif score.water_score < 50:
        reasons.append("Water requirements need careful management")

    if yield_pred.confidence == "high":
        reasons.append(f"Expected yield: {yield_pred.predicted_yield_tons_per_acre} tons/acre (high confidence)")
    else:
        reasons.append(f"Expected yield: {yield_pred.predicted_yield_tons_per_acre} tons/acre")

    if disease_risk.risk_level == "low":
        reasons.append("Low disease/pest risk")
    elif disease_risk.risk_level == "moderate":
        reasons.append("Moderate disease risk — standard precautions recommended")
    else:
        reasons.append("Higher disease risk — active management needed")

    if yield_pred.revenue_estimate_per_acre and yield_pred.revenue_estimate_per_acre > 50000:
        reasons.append(f"Good revenue potential (₹{yield_pred.revenue_estimate_per_acre:,.0f}/acre)")

    return reasons[:5]


def _generate_explanation(
    score: CropSuitabilityScore,
    yield_pred: YieldPrediction,
    disease_risk: DiseaseRisk,
    location: LocationEnrichment,
    context: AgentContext,
) -> str:
    crop = CROPS.get(score.crop_id, {})
    crop_name = score.crop_name
    state = location.state

    season_text = f"the {context.season} season and " if context.season else ""

    if score.overall_score >= 80:
        template = (
            f"Based on {season_text}your {context.soil_type} soil, {crop_name} is an excellent choice for your farm in {state}. "
            f"It scores {score.overall_score:.0f}% overall suitability. "
            f"Your field conditions provide good growing conditions for this crop. "
        )
    elif score.overall_score >= 60:
        template = (
            f"Based on {season_text}your farm profile in {state}, {crop_name} is a suitable option ({score.overall_score:.0f}% score). "
            f"With proper management of soil {'' if score.soil_score >= 60 else 'and water '}conditions, "
            f"good yields can be achieved. "
        )
    elif score.overall_score >= 40:
        template = (
            f"Based on {season_text}your conditions in {state}, {crop_name} shows moderate suitability ({score.overall_score:.0f}%). "
            f"Consider soil amendments and careful water management to improve outcomes. "
        )
    else:
        template = (
            f"Based on {season_text}your farm, {crop_name} has limited suitability ({score.overall_score:.0f}%). "
            f"The climate and soil conditions in {state} may not be optimal for this crop during this season. "
        )

    if crop.get("description"):
        template += f"{crop['description']} "

    template += f"Disease risk is {disease_risk.risk_level}. "

    if yield_pred.cost_estimate_per_acre:
        template += f"Estimated establishment cost: ₹{yield_pred.cost_estimate_per_acre:,.0f}/acre."

    return template
