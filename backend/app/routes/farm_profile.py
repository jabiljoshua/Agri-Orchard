"""Farm profile CRUD routes — create, read, update farm profiles."""

from typing import Optional

from fastapi import APIRouter, HTTPException

from ..schemas.farm_profile import FarmProfile, FarmProfileCreate, FarmProfileUpdate

router = APIRouter()

_store: dict[str, FarmProfile] = {}
_counter = 0


def _next_id() -> str:
    global _counter
    _counter += 1
    return f"FARM-{_counter:04d}"


@router.post("/farm-profile", response_model=FarmProfile, status_code=201)
async def create_farm_profile(profile: FarmProfileCreate):
    """Create a new farm profile with manual location and soil data."""
    global _counter
    farm_id = _next_id()
    from datetime import datetime, timezone
    farm = FarmProfile(
        farm_id=farm_id,
        farmer_name=profile.farmer_name,
        location=profile.location,
        soil=profile.soil,
        area_acres=profile.area_acres,
        irrigation=profile.irrigation,
        crop_history=profile.crop_history,
        notes=profile.notes,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    _store[farm_id] = farm
    return farm


@router.get("/farm-profile/{farm_id}", response_model=FarmProfile)
async def get_farm_profile(farm_id: str):
    """Retrieve an existing farm profile by ID."""
    farm = _store.get(farm_id)
    if not farm:
        raise HTTPException(status_code=404, detail=f"Farm profile '{farm_id}' not found")
    return farm


@router.put("/farm-profile/{farm_id}", response_model=FarmProfile)
async def update_farm_profile(farm_id: str, update: FarmProfileUpdate):
    """Update an existing farm profile."""
    existing = _store.get(farm_id)
    if not existing:
        raise HTTPException(status_code=404, detail=f"Farm profile '{farm_id}' not found")

    updated = existing.model_copy(deep=True)
    if update.farmer_name is not None:
        updated.farmer_name = update.farmer_name
    if update.location is not None:
        updated.location = update.location
    if update.soil is not None:
        updated.soil = update.soil
    if update.area_acres is not None:
        updated.area_acres = update.area_acres
    if update.irrigation is not None:
        updated.irrigation = update.irrigation
    if update.crop_history is not None:
        updated.crop_history = update.crop_history
    if update.notes is not None:
        updated.notes = update.notes

    _store[farm_id] = updated
    return updated


@router.get("/farm-profiles")
async def list_farm_profiles():
    """List all farm profiles."""
    return {"count": len(_store), "profiles": list(_store.values())}


@router.delete("/farm-profile/{farm_id}")
async def delete_farm_profile(farm_id: str):
    """Delete a farm profile."""
    if farm_id not in _store:
        raise HTTPException(status_code=404, detail=f"Farm profile '{farm_id}' not found")
    del _store[farm_id]
    return {"status": "deleted", "farm_id": farm_id}
