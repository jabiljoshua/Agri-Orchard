"""Soil pH API routes."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from ..deps import get_current_user
from ..routes.farms import _get_user_farms_query, _migrate_doc
from ..database import farm_profiles_collection
from ..services.soil_ph_service import get_soil_ph, get_villages

router = APIRouter()


@router.get("/soil/ph")
async def soil_ph_lookup(
    state: str = Query(..., description="State name"),
    district: str = Query(..., description="District name"),
    village: Optional[str] = Query(None, description="Village name"),
    block: Optional[str] = Query(None, description="Block/taluk name"),
):
    """Lookup soil pH for a location using village->block->district->state fallback."""
    try:
        return get_soil_ph(state=state, district=district, village=village, block=block)
    except Exception:
        return {
            "ph": None, "ph_class": None, "match_level": None, "matched_name": None,
            "sample_count": 0, "data_year": None, "confidence": None, "ph_source": "unavailable",
        }


@router.get("/soil/villages")
async def soil_villages(
    state: str = Query(..., description="State name"),
    district: str = Query(..., description="District name"),
):
    """List village names available in the soil dataset for a district."""
    try:
        return get_villages(state=state, district=district)
    except Exception:
        return []


@router.get("/farm-profiles/ph-summary")
async def farm_profiles_ph_summary(current_user: dict = Depends(get_current_user)):
    """Return soil pH summary for all farm profiles owned by the current user."""
    try:
        col = farm_profiles_collection()
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc

    try:
        query = _get_user_farms_query(current_user)
        docs = list(col.find(query).sort("created_at", 1))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not load farm profiles: {exc}") from exc

    items = []
    for doc in docs:
        try:
            doc = _migrate_doc(doc)
            ph = doc.get("soil_ph")
            ph_source = doc.get("ph_source")
            meta = None
            if ph is None or not ph_source:
                try:
                    meta = get_soil_ph(
                        state=doc.get("state"),
                        district=doc.get("district"),
                        village=doc.get("village"),
                        block=doc.get("block"),
                    )
                except Exception:
                    meta = None
            items.append({
                "farm_id": doc.get("farm_id"),
                "farm_name": doc.get("farm_name") or doc.get("farmer_name"),
                "village": doc.get("village"),
                "district": doc.get("district"),
                "state": doc.get("state"),
                "soil_ph": ph if ph is not None else (meta or {}).get("ph"),
                "ph_class": doc.get("ph_class") or (meta or {}).get("ph_class"),
                "ph_match_level": doc.get("ph_match_level") or (meta or {}).get("match_level"),
                "ph_confidence": doc.get("ph_confidence") or (meta or {}).get("confidence"),
                "ph_source": ph_source or (meta or {}).get("ph_source") or "unavailable",
                "ph_data_year": doc.get("ph_data_year") or (meta or {}).get("data_year"),
            })
        except Exception:
            # Skip malformed records rather than fail the whole summary.
            continue
    return {"count": len(items), "items": items}
