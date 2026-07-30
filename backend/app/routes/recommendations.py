"""Recommendation route — triggers orchestrator to produce ranked crop recommendations."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional

from ..schemas.agent_models import OrchestratorResponse
from ..schemas.farm_profile import FarmProfile, FarmProfileCreate
from ..agents import orchestrator

from datetime import datetime, timezone

router = APIRouter()


class RecommendationRequest(BaseModel):
    farm_id: str = Field(..., description="Farm profile ID to generate recommendations for")
    season: Optional[str] = Field(None, description="Preferred season: Kharif, Rabi, or Perennial")


class InlineRecommendationRequest(BaseModel):
    farm: FarmProfileCreate = Field(..., description="Inline farm profile (no storage needed)")
    season: Optional[str] = Field(None, description="Preferred season")


from .farm_profile import _store as farm_profile_store


@router.post("/recommendations", response_model=OrchestratorResponse)
async def get_recommendations(req: RecommendationRequest):
    """Get ranked fruit crop recommendations for a farm profile.

    Uses the multi-agent orchestrator to:
    - Enrich location context
    - Score crop suitability
    - Predict yield and economics
    - Assess disease risk
    - Generate ranked recommendations with explanations
    """
    farm = farm_profile_store.get(req.farm_id)
    if not farm:
        raise HTTPException(
            status_code=404,
            detail=f"Farm profile '{req.farm_id}' not found. Create it first via POST /farm-profile.",
        )

    result = orchestrator.process(farm, season=req.season)
    return result


@router.post("/recommendations/inline", response_model=OrchestratorResponse)
async def get_recommendations_inline(req: InlineRecommendationRequest):
    """Get recommendations using an inline farm profile (no storage needed)."""
    farm = FarmProfile(
        farm_id="inline",
        location=req.farm.location,
        soil=req.farm.soil,
        area_acres=req.farm.area_acres,
        irrigation=req.farm.irrigation,
        crop_history=req.farm.crop_history,
        notes=req.farm.notes,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    result = orchestrator.process(farm, season=req.season)
    return result
