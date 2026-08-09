"""Farm profile CRUD routes — create, read, update, delete farm profiles, persisted to disk."""

import json
import os
import re
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException

from ..schemas.farm_profile import FarmProfile, FarmProfileCreate, FarmProfileUpdate

router = APIRouter()

_DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "data")
_DATA_FILE = os.path.join(_DATA_DIR, "farm_profiles.json")

_store: dict[str, FarmProfile] = {}
_counter = 0


def _sequence_of(farm_id: str) -> int:
    m = re.fullmatch(r"FARM-(\d+)", farm_id or "")
    return int(m.group(1)) if m else 0


def _load_store() -> None:
    """Load persisted profiles from disk into memory, or seed default profile if empty."""
    global _counter
    _store.clear()
    if os.path.exists(_DATA_FILE):
        try:
            with open(_DATA_FILE, "r", encoding="utf-8") as fh:
                data = json.load(fh)
            for item in data.get("profiles", []):
                farm = FarmProfile.model_validate(item)
                _store[farm.farm_id] = farm
                _counter = max(_counter, _sequence_of(farm.farm_id))
        except (json.JSONDecodeError, ValueError, OSError):
            _store.clear()

    if not _store:
        # Seed initial sample farm profile (FARM-0001) for instant dashboard functionality
        timestamp = _now()
        sample_farm = FarmProfile(
            farm_id="FARM-0001",
            farmer_name="Rajesh Kumar (Sample Orchard)",
            location={
                "country": "India",
                "state": "Tamil Nadu",
                "district": "Madurai",
                "village": "Melur",
                "latitude": "9.9252",
                "longitude": "78.1198",
                "pincode": "625001",
            },
            soil={
                "soil_type": "loamy",
                "soil_ph": 6.5,
                "nitrogen_mg_kg": 120.0,
                "phosphorus_mg_kg": 35.0,
                "potassium_mg_kg": 160.0,
                "organic_carbon_pct": 1.2,
                "moisture_pct": 45.0,
                "drainage": "well-drained",
            },
            area_acres=5.0,
            irrigation={
                "type": "drip",
                "source": "borewell",
                "availability": "abundant",
            },
            notes="Default seeded orchard profile for dashboard demonstration",
            created_at=timestamp,
            updated_at=timestamp,
        )
        _store[sample_farm.farm_id] = sample_farm
        _counter = max(_counter, 1)
        _save_store()


def _save_store() -> None:
    """Persist in-memory profiles to disk."""
    os.makedirs(_DATA_DIR, exist_ok=True)
    payload = {"profiles": [f.model_dump() for f in _store.values()]}
    with open(_DATA_FILE, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, indent=2, ensure_ascii=False)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


_load_store()


def _next_id() -> str:
    global _counter
    _counter += 1
    return f"FARM-{_counter:04d}"


@router.post("/farm-profile", response_model=FarmProfile, status_code=201)
async def create_farm_profile(profile: FarmProfileCreate):
    """Create a new farm profile with manual location and soil data."""
    timestamp = _now()
    farm = FarmProfile(
        farm_id=_next_id(),
        farmer_name=profile.farmer_name,
        location=profile.location,
        soil=profile.soil,
        area_acres=profile.area_acres,
        irrigation=profile.irrigation,
        crop_history=profile.crop_history,
        notes=profile.notes,
        created_at=timestamp,
        updated_at=timestamp,
    )
    _store[farm.farm_id] = farm
    _save_store()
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

    updated.updated_at = _now()
    _store[farm_id] = updated
    _save_store()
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
    _save_store()
    return {"status": "deleted", "farm_id": farm_id}
