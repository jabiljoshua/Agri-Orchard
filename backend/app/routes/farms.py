"""Farm CRUD routes — create, read, update, delete farms stored in MongoDB, scoped per user."""

import re
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status

from shared.config.tamil_nadu import (
    canonical_district,
    is_tamil_nadu_district,
    is_tamil_nadu_state,
)

from ..database import farm_profiles_collection
from ..deps import get_current_user
from ..schemas.farm_profile import FarmProfile, FarmProfileCreate, FarmProfileUpdate, LocationInput, SoilProfile, IrrigationInfo

router = APIRouter()


def _is_tamil_nadu_doc(doc: dict) -> bool:
    location = doc.get("location") if isinstance(doc.get("location"), dict) else {}
    state = doc.get("state") or location.get("state")
    if state and not is_tamil_nadu_state(state):
        return False
    district = doc.get("district") or location.get("district")
    if district and not is_tamil_nadu_district(canonical_district(district)):
        return False
    return True


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _next_id() -> str:
    """Generate the next farm_id like FARM-0001, based on the highest existing sequence."""
    col = farm_profiles_collection()
    seq = 0
    for doc in col.find({}, {"farm_id": 1}):
        m = re.fullmatch(r"FARM-(\d+)", doc.get("farm_id") or "")
        if m:
            seq = max(seq, int(m.group(1)))
    return f"FARM-{seq + 1:04d}"


def _migrate_doc(doc: dict) -> dict:
    """Migrate legacy farm document to new flat format."""
    # Handle user_id / owner_id
    if "user_id" not in doc and "owner_id" in doc:
        doc["user_id"] = doc["owner_id"]

    # Migrate location nested object to flat fields
    if "location" in doc and isinstance(doc["location"], dict):
        loc = doc["location"]
        doc.setdefault("village", loc.get("village"))
        doc.setdefault("district", loc.get("district"))
        doc.setdefault("state", loc.get("state"))
        doc.setdefault("pincode", loc.get("pincode"))
        doc.setdefault("elevation_m", loc.get("elevation_m"))
        doc.setdefault("agro_climatic_zone", loc.get("agro_climatic_zone"))
        # Convert latitude/longitude strings to float
        if loc.get("latitude"):
            try:
                doc.setdefault("latitude", float(loc["latitude"]))
            except (ValueError, TypeError):
                pass
        if loc.get("longitude"):
            try:
                doc.setdefault("longitude", float(loc["longitude"]))
            except (ValueError, TypeError):
                pass

    # Migrate soil nested object to flat fields
    if "soil" in doc and isinstance(doc["soil"], dict):
        soil = doc["soil"]
        doc.setdefault("soil_type", soil.get("soil_type"))

    # Migrate irrigation nested object to flat fields
    if "irrigation" in doc and isinstance(doc["irrigation"], dict):
        irr = doc["irrigation"]
        doc.setdefault("irrigation_type", irr.get("type"))
        doc.setdefault("water_source", irr.get("source"))

    # Set defaults for new fields if missing
    doc.setdefault("farm_name", doc.get("farmer_name"))
    doc.setdefault("area_acres", doc.get("area_acres", 0))
    doc.setdefault("elevation_m", None)
    doc.setdefault("agro_climatic_zone", None)
    doc.setdefault("area_hectares", None)
    doc.setdefault("area_square_meters", None)
    doc.setdefault("perimeter_meters", None)
    doc.setdefault("polygon_coordinates", None)
    doc.setdefault("previous_crop", None)
    doc.setdefault("preferred_season", None)
    doc.setdefault("notes", doc.get("notes"))
    doc.setdefault("created_at", doc.get("created_at"))
    doc.setdefault("updated_at", doc.get("updated_at"))

    return doc


def _doc_to_farm(doc: dict) -> FarmProfile:
    """Convert document to FarmProfile, handling both old and new formats."""
    doc = _migrate_doc(doc)
    return FarmProfile.model_validate(doc)


def get_farm_doc(farm_id: str) -> Optional[dict]:
    """Return the raw farm document by globally unique farm_id."""
    return farm_profiles_collection().find_one({"farm_id": farm_id})


def get_farm(farm_id: str) -> Optional[FarmProfile]:
    """Return a farm profile model by farm_id, or None if not found."""
    doc = get_farm_doc(farm_id)
    if not doc:
        return None
    return _doc_to_farm(doc)


def _get_user_farms_query(current_user: dict) -> dict:
    """Get query filter for current user's farms (handles both user_id and owner_id)."""
    user_id = str(current_user["_id"])
    if current_user.get("role") == "Admin":
        return {}
    # Match either user_id (new) or owner_id (legacy)
    return {"$or": [{"user_id": user_id}, {"owner_id": user_id}]}


def _can_access_or_404(current_user: dict, farm_id: str) -> dict:
    """Fetch a farm doc, raising 404 if missing or 403 if not owned."""
    doc = get_farm_doc(farm_id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Farm '{farm_id}' not found")
    doc = _migrate_doc(doc)
    user_id = str(current_user["_id"])
    if str(doc.get("user_id")) != user_id and str(doc.get("owner_id")) != user_id and current_user.get("role") != "Admin":
        raise HTTPException(status_code=403, detail="You do not have access to this farm")
    return doc


@router.post("/farms", response_model=FarmProfile, status_code=201)
async def create_farm(
    farm_data: FarmProfileCreate,
    current_user: dict = Depends(get_current_user),
):
    """Create a new farm profile owned by the current user."""
    timestamp = _now()

    # Check if user has any existing farms
    col = farm_profiles_collection()
    user_id = str(current_user["_id"])
    existing_count = col.count_documents({"$or": [{"user_id": user_id}, {"owner_id": user_id}]})
    is_first_farm = existing_count == 0

    farm = FarmProfile(
        farm_id=_next_id(),
        user_id=user_id,
        farm_name=farm_data.farm_name,
        village=farm_data.village,
        district=farm_data.district,
        state=farm_data.state,
        pincode=farm_data.pincode,
        latitude=farm_data.latitude,
        longitude=farm_data.longitude,
        elevation_m=farm_data.elevation_m,
        agro_climatic_zone=farm_data.agro_climatic_zone,
        polygon_coordinates=farm_data.polygon_coordinates,
        area_square_meters=farm_data.area_square_meters,
        area_acres=farm_data.area_acres,
        area_hectares=farm_data.area_hectares,
        perimeter_meters=farm_data.perimeter_meters,
        soil_type=farm_data.soil_type,
        irrigation_type=farm_data.irrigation_type,
        water_source=farm_data.water_source,
        previous_crop=farm_data.previous_crop,
        preferred_season=farm_data.preferred_season,
        notes=farm_data.notes,
        is_active=is_first_farm,
        created_at=timestamp,
        updated_at=timestamp,
    )
    doc = farm.model_dump()
    col.insert_one(doc)
    return farm


@router.get("/farms", response_model=dict)
async def list_farms(current_user: dict = Depends(get_current_user)):
    """List all farms for the current user (all farms for admins)."""
    col = farm_profiles_collection()
    query = _get_user_farms_query(current_user)
    docs = col.find(query).sort("created_at", 1)
    farms: List[FarmProfile] = [_doc_to_farm(d) for d in docs if _is_tamil_nadu_doc(d)]
    return {"count": len(farms), "farms": farms}


@router.get("/farms/{farm_id}", response_model=FarmProfile)
async def get_farm_by_id(farm_id: str, current_user: dict = Depends(get_current_user)):
    """Retrieve a farm by ID (owner or admin only)."""
    _can_access_or_404(current_user, farm_id)
    return get_farm(farm_id)


@router.put("/farms/{farm_id}", response_model=FarmProfile)
async def update_farm(
    farm_id: str,
    update: FarmProfileUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Update a farm profile (owner or admin only)."""
    _can_access_or_404(current_user, farm_id)
    existing = get_farm(farm_id)

    update_data = update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(existing, field, value)

    existing.updated_at = _now()
    new_doc = existing.model_dump()
    farm_profiles_collection().update_one({"farm_id": farm_id}, {"$set": new_doc})
    return existing


@router.delete("/farms/{farm_id}")
async def delete_farm(farm_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a farm profile (owner or admin only)."""
    _can_access_or_404(current_user, farm_id)
    farm_profiles_collection().delete_one({"farm_id": farm_id})
    return {"status": "deleted", "farm_id": farm_id}


@router.post("/farms/{farm_id}/activate", response_model=FarmProfile)
async def activate_farm(farm_id: str, current_user: dict = Depends(get_current_user)):
    """Set a farm as the active farm for the current user (deactivates all others)."""
    _can_access_or_404(current_user, farm_id)

    col = farm_profiles_collection()
    user_id = str(current_user["_id"])

    # Deactivate all user's farms
    col.update_many(
        {"$or": [{"user_id": user_id}, {"owner_id": user_id}]},
        {"$set": {"is_active": False, "updated_at": _now()}}
    )

    # Activate the target farm
    col.update_one(
        {"farm_id": farm_id},
        {"$set": {"is_active": True, "updated_at": _now()}}
    )

    # Return updated farm
    return get_farm(farm_id)
