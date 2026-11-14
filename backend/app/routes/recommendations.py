"""Recommendation route — triggers orchestrator to produce ranked crop recommendations."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional

from ..deps import get_current_user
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


from .farm_profile import get_farm, get_farm_doc, is_owner


@router.post("/recommendations", response_model=OrchestratorResponse)
async def get_recommendations(req: RecommendationRequest, current_user: dict = Depends(get_current_user)):
    """Get ranked fruit crop recommendations for a farm profile.

    Uses the multi-agent orchestrator to:
    - Enrich location context
    - Score crop suitability
    - Predict yield and economics
    - Assess disease risk
    - Generate ranked recommendations with explanations
    """
    doc = get_farm_doc(req.farm_id)
    if not doc:
        raise HTTPException(
            status_code=404,
            detail=f"Farm profile '{req.farm_id}' not found. Create it first via POST /farm-profile.",
        )
    if not is_owner(current_user, doc.get("owner_id"), doc.get("user_id")):
        raise HTTPException(status_code=403, detail="You do not have access to this farm profile")
    farm = get_farm(req.farm_id)

    try:
        result = orchestrator.process(farm, season=req.season)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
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
    try:
        result = orchestrator.process(farm, season=req.season)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return result
