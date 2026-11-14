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
    IllustrativeFactors,
)

from shared.config.crop_data import CROPS


def _build_illustrative_factors(yield_pred: YieldPrediction, disease_risk: DiseaseRisk) -> IllustrativeFactors:
    """Build illustrative factors from yield prediction and disease risk data."""
    # Map yield confidence to score
    confidence_scores = {"high": 85.0, "medium": 65.0, "low": 45.0}
    yield_score = confidence_scores.get(yield_pred.confidence.lower() if yield_pred.confidence else "low", 50.0)

    # Map revenue to economics score
    revenue = yield_pred.revenue_estimate_per_acre or 0
    if revenue > 150000:
        economics_score = 85.0
    elif revenue > 100000:
        economics_score = 70.0
    elif revenue > 50000:
        economics_score = 55.0
    else:
        economics_score = 50.0

    # Use disease risk score directly
    disease_risk_score = disease_risk.risk_score or 50.0

    return IllustrativeFactors(
        yield_score=round(yield_score, 2),
        yield_weight=0.10,
        economics_score=round(economics_score, 2),
        economics_weight=0.10,
        disease_risk_score=round(disease_risk_score, 2),
        disease_risk_weight=0.15,
    )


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
    excluded_crops = []
    for score in suitability_scores:
        if score.eligibility is not None and not score.eligibility.eligible:
            excluded_crops.append(score.eligibility)
            continue
        if score.overall_score < 5:
            continue

        yield_pred = yield_map.get(score.crop_id)
        disease_risk = risk_map.get(score.crop_id)

        if not yield_pred or not disease_risk:
            continue

        key_reasons = _generate_reasons(score, yield_pred, disease_risk, location)
        explanation = _generate_explanation(score, yield_pred, disease_risk, location, context)

        # Attach illustrative factors to score_formula if present
        score_formula = score.score_formula
        if score_formula is not None:
            score_formula = score_formula.model_copy(
                update={"illustrative_factors": _build_illustrative_factors(yield_pred, disease_risk)}
            )

        recommendations.append(RankedRecommendation(
            rank=len(recommendations) + 1,
            crop_id=score.crop_id,
            crop_name=score.crop_name,
            suitability_pct=score.overall_score,
            score_breakdown={
                "climate": score.climate_score,
                "soil": score.soil_score,
                "water": score.water_score,
            },
            score_formula=score_formula,
            eligibility=score.eligibility,
            yield_prediction=yield_pred,
            disease_risk=disease_risk,
            key_reasons=key_reasons,
            explanation=explanation,
        ))

    return OrchestratorResponse(
        farm_id=context.farm_id,
        location=location,
        recommendations=recommendations,
        excluded_crops=excluded_crops,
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
