"""Location API Routes — Provides state, district, and dependent village dropdown lists."""

from typing import List, Optional
from fastapi import APIRouter, Query

from shared.config.location_data import (
    LOCATION_DATA,
    get_all_districts,
    get_villages_for_district,
)
from shared.config.tamil_nadu import (
    TAMIL_NADU_STATE,
    canonical_district,
    is_tamil_nadu_state,
)

router = APIRouter()

TAMIL_NADU_LOCATION_DATA = {TAMIL_NADU_STATE: LOCATION_DATA[TAMIL_NADU_STATE]}


@router.get("/locations/states")
async def get_states() -> List[str]:
    """Get the supported state list (Tamil Nadu only)."""
    return [TAMIL_NADU_STATE]


@router.get("/locations/districts")
async def get_districts(state: Optional[str] = Query(None, description="Optional state filter")) -> List[str]:
    """Get Tamil Nadu districts."""
    if state and not is_tamil_nadu_state(state):
        return []
    return get_all_districts(state=TAMIL_NADU_STATE)


@router.get("/locations/villages")
async def get_villages(
    district: str = Query(..., description="District name"),
    state: Optional[str] = Query(None, description="Optional state filter"),
) -> List[str]:
    """Get list of villages/taluks for a selected Tamil Nadu district."""
    if state and not is_tamil_nadu_state(state):
        return []
    district_name = canonical_district(district) or district
    return get_villages_for_district(district=district_name, state=TAMIL_NADU_STATE)


@router.get("/locations/hierarchy")
async def get_location_hierarchy():
    """Get the Tamil Nadu state -> district -> village hierarchy."""
    return TAMIL_NADU_LOCATION_DATA
