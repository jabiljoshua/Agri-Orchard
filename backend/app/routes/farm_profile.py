"""Farm profile CRUD routes — create, read, update, delete farm profiles stored in MongoDB, scoped per user."""

import re
from datetime import datetime, timezone
from typing import List, Optional, Any, Dict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator

from shared.config.tamil_nadu import (
    canonical_district,
    is_tamil_nadu_district,
    is_tamil_nadu_state,
    validate_tamil_nadu_location,
)

from ..database import farm_profiles_collection
from ..deps import get_current_user
from ..schemas.farm_profile import FarmProfile, FarmProfileCreate, FarmProfileUpdate, LocationInput, SoilProfile, IrrigationInfo, CropHistory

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


# Legacy request schemas for backwards compatibility with frontend
class LegacyLocationInput(BaseModel):
    country: str = "India"
    state: str
    district: str
    village: Optional[str] = None
    latitude: Optional[str] = None
    longitude: Optional[str] = None
    pincode: Optional[str] = None
    elevation_m: Optional[float] = Field(None, ge=0, le=9000)
    agro_climatic_zone: Optional[str] = Field(None, max_length=120)


class LegacySoilProfile(BaseModel):
    soil_type: str
    soil_ph: float
    nitrogen_mg_kg: Optional[float] = None
    phosphorus_mg_kg: Optional[float] = None
    potassium_mg_kg: Optional[float] = None
    organic_carbon_pct: Optional[float] = None
    moisture_pct: Optional[float] = None
    drainage: Optional[str] = None


class LegacyIrrigationInfo(BaseModel):
    type: str
    source: Optional[str] = None
    availability: Optional[str] = None


class LegacyCropHistory(BaseModel):
    previous_crops: Optional[List[str]] = None
    last_crop: Optional[str] = None
    past_yield_tons_per_acre: Optional[float] = None


class LegacyFarmProfileCreate(BaseModel):
    """Legacy format accepted by frontend - nested objects."""
    farmer_name: Optional[str] = None
    location: LegacyLocationInput
    soil: LegacySoilProfile
    area_acres: float = Field(..., gt=0)
    irrigation: LegacyIrrigationInfo
    crop_history: Optional[LegacyCropHistory] = None
    notes: Optional[str] = None


class LegacyFarmProfileUpdate(BaseModel):
    """Legacy format for updates."""
    farmer_name: Optional[str] = None
    location: Optional[LegacyLocationInput] = None
    soil: Optional[LegacySoilProfile] = None
    area_acres: Optional[float] = Field(None, gt=0)
    irrigation: Optional[LegacyIrrigationInfo] = None
    crop_history: Optional[LegacyCropHistory] = None
    notes: Optional[str] = None


def _validate_legacy_location(location: LegacyLocationInput) -> None:
    try:
        validate_tamil_nadu_location(location.state, location.district)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


def _legacy_to_new(legacy: LegacyFarmProfileCreate, user_id: str) -> FarmProfile:
    """Convert legacy nested format to new flat FarmProfile."""
    loc = legacy.location
    soil = legacy.soil
    irr = legacy.irrigation
    
    # Convert lat/lon strings to float
    lat = None
    lon = None
    if loc.latitude:
        try:
            lat = float(loc.latitude)
        except (ValueError, TypeError):
            pass
    if loc.longitude:
        try:
            lon = float(loc.longitude)
        except (ValueError, TypeError):
            pass
    
    return FarmProfile(
        farm_id=_next_id(),
        user_id=user_id,
        farm_name=legacy.farmer_name,
        village=loc.village,
        district=canonical_district(loc.district),
        state="Tamil Nadu",
        pincode=loc.pincode,
        latitude=lat,
        longitude=lon,
        elevation_m=loc.elevation_m,
        agro_climatic_zone=loc.agro_climatic_zone,
        area_acres=legacy.area_acres,
        soil_type=soil.soil_type,
        irrigation_type=irr.type,
        water_source=irr.source,
        previous_crop=legacy.crop_history.last_crop if legacy.crop_history else None,
        notes=legacy.notes,
        # Keep legacy nested objects for backwards compatibility
        location=LocationInput(**loc.model_dump()),
        soil=SoilProfile(**soil.model_dump()),
        irrigation=IrrigationInfo(**irr.model_dump()),
        crop_history=CropHistory(
            previous_crops=legacy.crop_history.previous_crops if legacy.crop_history else None,
            last_crop=legacy.crop_history.last_crop if legacy.crop_history else None,
            past_yield_tons_per_acre=legacy.crop_history.past_yield_tons_per_acre if legacy.crop_history else None,
        ) if legacy.crop_history else None,
    )


def _legacy_update_to_dict(legacy: LegacyFarmProfileUpdate) -> dict:
    """Convert legacy update to flat dict for MongoDB update."""
    update_data = {}
    if legacy.farmer_name is not None:
        update_data["farm_name"] = legacy.farmer_name
        update_data["farmer_name"] = legacy.farmer_name
    if legacy.location is not None:
        loc = legacy.location
        lat = None
        lon = None
        if loc.latitude:
            try:
                lat = float(loc.latitude)
            except (ValueError, TypeError):
                pass
        if loc.longitude:
            try:
                lon = float(loc.longitude)
            except (ValueError, TypeError):
                pass
        update_data.update({
            "village": loc.village,
            "district": canonical_district(loc.district),
            "state": "Tamil Nadu",
            "pincode": loc.pincode,
            "latitude": lat,
            "longitude": lon,
            "elevation_m": loc.elevation_m,
            "agro_climatic_zone": loc.agro_climatic_zone,
            "location": LocationInput(**loc.model_dump()),
        })
    if legacy.soil is not None:
        update_data["soil_type"] = legacy.soil.soil_type
        update_data["soil"] = SoilProfile(**legacy.soil.model_dump())
    if legacy.area_acres is not None:
        update_data["area_acres"] = legacy.area_acres
    if legacy.irrigation is not None:
        update_data["irrigation_type"] = legacy.irrigation.type
        update_data["water_source"] = legacy.irrigation.source
        update_data["irrigation"] = IrrigationInfo(**legacy.irrigation.model_dump())
    if legacy.crop_history is not None:
        update_data["crop_history"] = CropHistory(**legacy.crop_history.model_dump())
    if legacy.notes is not None:
        update_data["notes"] = legacy.notes
    return update_data


def _doc_to_farm(doc: dict) -> FarmProfile:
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


def is_owner(current_user: dict, owner_id: Optional[str], user_id: Optional[str] = None) -> bool:
    """True if the current user owns the farm or is an admin.

    Farm documents created through the legacy route store ``owner_id`` while
    the newer ``/farms`` route stores ``user_id``. Check both for compatibility.
    """
    owner_ids = {str(value) for value in (owner_id, user_id) if value}
    if not owner_ids:
        return False
    return str(current_user["_id"]) in owner_ids or current_user.get("role") == "Admin"


def _can_access_or_404(current_user: dict, farm_id: str) -> dict:
    """Fetch a farm doc, raising 404 if missing or 403 if not owned."""
    doc = get_farm_doc(farm_id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Farm profile '{farm_id}' not found")
    if not is_owner(current_user, doc.get("owner_id"), doc.get("user_id")):
        raise HTTPException(status_code=403, detail="You do not have access to this farm profile")
    return doc


@router.post("/farm-profile", response_model=FarmProfile, status_code=201)
async def create_farm_profile(profile: LegacyFarmProfileCreate, current_user: dict = Depends(get_current_user)):
    """Create a new farm profile owned by the current user (legacy format)."""
    timestamp = _now()
    user_id = str(current_user["_id"])
    _validate_legacy_location(profile.location)
    col = farm_profiles_collection()
    is_first_farm = col.count_documents({"$or": [{"user_id": user_id}, {"owner_id": user_id}]}) == 0
    farm = _legacy_to_new(profile, user_id)
    farm.is_active = is_first_farm
    farm.created_at = timestamp
    farm.updated_at = timestamp
    doc = farm.model_dump()
    doc["owner_id"] = user_id
    col.insert_one(doc)
    return farm


@router.get("/farm-profile/{farm_id}", response_model=FarmProfile)
async def get_farm_profile(farm_id: str, current_user: dict = Depends(get_current_user)):
    """Retrieve an existing farm profile by ID (owner or admin only)."""
    _can_access_or_404(current_user, farm_id)
    return get_farm(farm_id)


@router.put("/farm-profile/{farm_id}", response_model=FarmProfile)
async def update_farm_profile(
    farm_id: str,
    update: LegacyFarmProfileUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Update an existing farm profile (owner or admin only)."""
    _can_access_or_404(current_user, farm_id)
    existing = get_farm(farm_id)

    if update.location is not None:
        _validate_legacy_location(update.location)

    update_data = _legacy_update_to_dict(update)
    update_data["updated_at"] = _now()
    
    new_doc = existing.model_dump()
    new_doc.update(update_data)
    farm_profiles_collection().update_one({"farm_id": farm_id}, {"$set": new_doc})
    return get_farm(farm_id)


@router.get("/farm-profiles")
async def list_farm_profiles(current_user: dict = Depends(get_current_user)):
    """List farm profiles for the current user (all farms for admins)."""
    col = farm_profiles_collection()
    if current_user.get("role") == "Admin":
        docs = col.find().sort("created_at", 1)
    else:
        docs = col.find({"owner_id": str(current_user["_id"])}).sort("created_at", 1)
    farms: List[FarmProfile] = [_doc_to_farm(d) for d in docs if _is_tamil_nadu_doc(d)]
    return {"count": len(farms), "profiles": farms}


@router.delete("/farm-profile/{farm_id}")
async def delete_farm_profile(farm_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a farm profile (owner or admin only)."""
    _can_access_or_404(current_user, farm_id)
    farm_profiles_collection().delete_one({"farm_id": farm_id})
    return {"status": "deleted", "farm_id": farm_id}
