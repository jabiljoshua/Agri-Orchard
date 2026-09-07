"""Dashboard routes — per-user dashboard state stored in MongoDB (one doc per user)."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from ..database import dashboards_collection
from ..deps import get_current_user
from ..models import dashboard as dashboard_model
from ..schemas.dashboard import (
    DashboardPreferencesUpdate,
    DashboardSnapshotUpdate,
    DashboardStateOut,
    WidgetLayoutUpdate,
)

router = APIRouter()

VALID_SEASONS = {"Summer", "Winter", "Spring", "Rainy Season"}
VALID_LANGS = {"en", "ta"}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _get_or_create_dashboard(owner_id: str) -> dict:
    """Return the user's dashboard doc, creating a default one on first access."""
    col = dashboards_collection()
    doc = col.find_one({"owner_id": owner_id})
    if doc is None:
        doc = dashboard_model.new_dashboard_doc(owner_id)
        col.insert_one(doc)
    return doc


def _persist(owner_id: str, update: dict) -> DashboardStateOut:
    """Apply a partial update, bump updated_at, and return the refreshed state."""
    col = dashboards_collection()
    update["updated_at"] = _now()
    col.update_one({"owner_id": owner_id}, {"$set": update})
    return DashboardStateOut(**dashboard_model.doc_to_out(col.find_one({"owner_id": owner_id})))


@router.get("/dashboard", response_model=DashboardStateOut)
async def get_dashboard(current_user: dict = Depends(get_current_user)):
    """Return the current user's dashboard state, creating a default if none exists."""
    doc = _get_or_create_dashboard(str(current_user["_id"]))
    return DashboardStateOut(**dashboard_model.doc_to_out(doc))


@router.put("/dashboard/preferences", response_model=DashboardStateOut)
async def update_dashboard_preferences(
    payload: DashboardPreferencesUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Update the current user's dashboard preferences (farm, season, language)."""
    owner_id = str(current_user["_id"])
    _get_or_create_dashboard(owner_id)

    changes: dict = {}
    if payload.season is not None:
        if payload.season not in VALID_SEASONS:
            raise HTTPException(status_code=422, detail="Invalid season")
        changes["preferences.season"] = payload.season
    if payload.language is not None:
        if payload.language not in VALID_LANGS:
            raise HTTPException(status_code=422, detail="Invalid language")
        changes["preferences.language"] = payload.language
    if payload.selected_farm_id is not None:
        changes["preferences.selected_farm_id"] = payload.selected_farm_id

    if not changes:
        return DashboardStateOut(**dashboard_model.doc_to_out(_get_or_create_dashboard(owner_id)))
    return _persist(owner_id, changes)


@router.put("/dashboard/layout", response_model=DashboardStateOut)
async def update_dashboard_layout(
    payload: WidgetLayoutUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Replace the current user's dashboard widget layout (visibility + order)."""
    owner_id = str(current_user["_id"])
    _get_or_create_dashboard(owner_id)
    widgets = [w.model_dump() for w in payload.widgets]
    return _persist(owner_id, {"widgets": widgets})


@router.put("/dashboard/snapshot", response_model=DashboardStateOut)
async def save_dashboard_snapshot(
    payload: DashboardSnapshotUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Save a point-in-time copy of the dashboard results for the selected farm."""
    owner_id = str(current_user["_id"])
    _get_or_create_dashboard(owner_id)
    snapshot = payload.snapshot.model_dump()
    snapshot["generated_at"] = _now()
    return _persist(owner_id, {"snapshot": snapshot})


@router.delete("/dashboard")
async def reset_dashboard(current_user: dict = Depends(get_current_user)):
    """Reset the current user's dashboard state back to defaults."""
    owner_id = str(current_user["_id"])
    col = dashboards_collection()
    _get_or_create_dashboard(owner_id)
    defaults = dashboard_model.new_dashboard_doc(owner_id)
    col.update_one(
        {"owner_id": owner_id},
        {"$set": {
            "preferences": defaults["preferences"],
            "widgets": defaults["widgets"],
            "snapshot": None,
            "updated_at": _now(),
        }},
    )
    return DashboardStateOut(**dashboard_model.doc_to_out(col.find_one({"owner_id": owner_id})))
