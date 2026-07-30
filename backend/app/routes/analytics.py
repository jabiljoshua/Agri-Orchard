"""Analytics route — returns dashboard data for charts and visualizations."""

from fastapi import APIRouter, HTTPException

from ..schemas.agent_models import AnalyticsData
from ..agents import orchestrator

from .farm_profile import _store as farm_profile_store

router = APIRouter()


@router.get("/analytics/{farm_id}", response_model=AnalyticsData)
async def get_farm_analytics(farm_id: str):
    """Return dashboard analytics for a farm profile.

    Includes:
    - Suitability scores per crop (for bar/radar charts)
    - Yield predictions (for comparison charts)
    - Risk levels (for heatmap/indicators)
    - Top recommended crops
    """
    farm = farm_profile_store.get(farm_id)
    if not farm:
        raise HTTPException(status_code=404, detail=f"Farm profile '{farm_id}' not found")

    result = orchestrator.process(farm)

    crop_scores = [
        {
            "crop": r.crop_name,
            "crop_id": r.crop_id,
            "suitability": r.suitability_pct,
            "climate": r.score_breakdown["climate"],
            "soil": r.score_breakdown["soil"],
            "water": r.score_breakdown["water"],
        }
        for r in result.recommendations
    ]

    yield_predictions = [
        {
            "crop": r.crop_name,
            "crop_id": r.crop_id,
            "predicted": r.yield_prediction.predicted_yield_tons_per_acre,
            "min": r.yield_prediction.min_expected_tons,
            "max": r.yield_prediction.max_expected_tons,
            "confidence": r.yield_prediction.confidence,
            "revenue": r.yield_prediction.revenue_estimate_per_acre,
        }
        for r in result.recommendations
    ]

    risk_assessments = [
        {
            "crop": r.crop_name,
            "crop_id": r.crop_id,
            "risk_level": r.disease_risk.risk_level,
            "risk_score": r.disease_risk.risk_score,
            "diseases": r.disease_risk.common_diseases,
        }
        for r in result.recommendations
    ]

    top = [r.crop_name for r in result.recommendations[:3]]

    return AnalyticsData(
        farm_id=farm_id,
        crop_scores=crop_scores,
        yield_predictions=yield_predictions,
        risk_assessments=risk_assessments,
        top_recommendations=top,
    )
