"""Orchestrator Agent — receives farm profile, routes tasks to specialized agents, and aggregates results."""

from typing import Optional

from ..schemas.farm_profile import FarmProfile
from ..schemas.agent_models import AgentContext, OrchestratorResponse

from . import location_agent
from . import crop_suitability_agent
from . import yield_agent
from . import disease_agent
from . import recommendation_agent


def process(farm: FarmProfile, season: Optional[str] = None) -> OrchestratorResponse:
    context = AgentContext(
        farm_id=farm.farm_id,
        state=farm.location.state,
        district=farm.location.district,
        village=farm.location.village,
        soil_type=farm.soil.soil_type,
        soil_ph=farm.soil.soil_ph,
        nitrogen=farm.soil.nitrogen_mg_kg,
        phosphorus=farm.soil.phosphorus_mg_kg,
        potassium=farm.soil.potassium_mg_kg,
        organic_carbon=farm.soil.organic_carbon_pct,
        moisture=farm.soil.moisture_pct,
        drainage=farm.soil.drainage,
        area_acres=farm.area_acres,
        irrigation_type=farm.irrigation.type,
        irrigation_source=farm.irrigation.source,
        water_availability=farm.irrigation.availability,
        previous_crops=farm.crop_history.previous_crops if farm.crop_history else None,
        season=season,
    )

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
