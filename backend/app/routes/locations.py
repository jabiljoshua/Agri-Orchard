"""Location API Routes — Provides state, district, and dependent village dropdown lists."""

from typing import List, Optional
from fastapi import APIRouter, Query
from shared.config.location_data import (
    LOCATION_DATA,
    get_all_districts,
    get_villages_for_district,
)

router = APIRouter()


@router.get("/locations/states")
async def get_states() -> List[str]:
    """Get list of supported states."""
    return sorted(list(LOCATION_DATA.keys()))


@router.get("/locations/districts")
async def get_districts(state: Optional[str] = Query(None, description="Optional state filter")) -> List[str]:
    """Get list of districts, optionally filtered by state."""
    return get_all_districts(state=state)


@router.get("/locations/villages")
async def get_villages(
    district: str = Query(..., description="District name"),
    state: Optional[str] = Query(None, description="Optional state filter"),
) -> List[str]:
    """Get list of villages/taluks for a selected district."""
    return get_villages_for_district(district=district, state=state)


@router.get("/locations/hierarchy")
async def get_location_hierarchy():
    """Get full state -> district -> village hierarchy."""
    return LOCATION_DATA
