"""Orchestrator Agent — receives farm profile, routes tasks to specialized agents, and aggregates results."""

from typing import Optional

from shared.config.tamil_nadu import (
    TAMIL_NADU_STATE,
    canonical_district,
    normalize_state,
)

from ..schemas.farm_profile import FarmProfile
from ..schemas.agent_models import AgentContext, OrchestratorResponse

from . import location_agent
from . import crop_suitability_agent
from . import yield_agent
from . import disease_agent
from . import recommendation_agent


def build_context(farm: FarmProfile, season: Optional[str] = None) -> AgentContext:
    """Build agent context from either legacy nested or new flat farm fields."""
    location = farm.location
    soil = farm.soil
    irrigation = farm.irrigation
    crop_history = farm.crop_history

    if crop_history and crop_history.previous_crops:
        previous_crops = crop_history.previous_crops
    elif farm.previous_crop:
        previous_crops = [farm.previous_crop]
    else:
        previous_crops = None

    state = normalize_state((location.state if location else farm.state) or TAMIL_NADU_STATE)
    if state != TAMIL_NADU_STATE:
        raise ValueError("Only Tamil Nadu farm locations are supported")

    district = canonical_district(location.district if location else farm.district) or "Unknown"

    return AgentContext(
        farm_id=farm.farm_id,
        state=state,
        district=district,
        village=location.village if location else farm.village,
        elevation_m=(
            location.elevation_m
            if location and location.elevation_m is not None
            else farm.elevation_m
        ),
        agro_climatic_zone=(
            location.agro_climatic_zone
            if location and location.agro_climatic_zone
            else farm.agro_climatic_zone
        ),
        soil_type=(soil.soil_type if soil else farm.soil_type) or "loamy",
        soil_ph=soil.soil_ph if soil and soil.soil_ph is not None else 6.5,
        nitrogen=soil.nitrogen_mg_kg if soil else None,
        phosphorus=soil.phosphorus_mg_kg if soil else None,
        potassium=soil.potassium_mg_kg if soil else None,
        organic_carbon=soil.organic_carbon_pct if soil else None,
        moisture=soil.moisture_pct if soil else None,
        drainage=soil.drainage if soil else None,
        area_acres=farm.area_acres,
        irrigation_type=(irrigation.type if irrigation else farm.irrigation_type) or "rainfed",
        irrigation_source=irrigation.source if irrigation else farm.water_source,
        water_availability=(irrigation.availability if irrigation else None) or "moderate",
        previous_crops=previous_crops,
        season=season,
    )


def process(farm: FarmProfile, season: Optional[str] = None) -> OrchestratorResponse:
    context = build_context(farm, season=season)

    location = location_agent.process(context)

    suitability_scores = crop_suitability_agent.process(context, location)

    yield_predictions = yield_agent.process(context, location, suitability_scores)

    disease_risks = disease_agent.process(context, location, suitability_scores)

    result = recommendation_agent.process(
        context=context,
        location=location,
        suitability_scores=suitability_scores,
        yield_predictions=yield_predictions,
        disease_risks=disease_risks,
    )

    return result
