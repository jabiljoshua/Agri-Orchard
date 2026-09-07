"""Dashboard model helpers — build and serialize MongoDB dashboard documents."""

from datetime import datetime, timezone
from typing import List

from ..schemas.dashboard import DEFAULT_SEASON, DEFAULT_WIDGETS, DashboardPreferences, DashboardState, WidgetConfig


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def default_widgets() -> List[WidgetConfig]:
    """Build the default ordered widget layout."""
    return [WidgetConfig(id=wid, visible=True, order=i) for i, wid in enumerate(DEFAULT_WIDGETS)]


def new_dashboard_doc(owner_id: str, season: str = DEFAULT_SEASON) -> dict:
    """Build a fresh dashboard document for insertion into MongoDB."""
    timestamp = now_iso()
    return {
        "owner_id": owner_id,
        "preferences": DashboardPreferences(season=season).model_dump(),
        "widgets": [w.model_dump() for w in default_widgets()],
        "snapshot": None,
        "created_at": timestamp,
        "updated_at": timestamp,
    }


def doc_to_state(doc: dict) -> DashboardState:
    """Parse a raw Mongo document into a DashboardState model."""
    prefs = doc.get("preferences") or {}
    widgets = [
        WidgetConfig.model_validate(w)
        for w in (doc.get("widgets") or [])
    ]
    return DashboardState(
        owner_id=doc["owner_id"],
        preferences=DashboardPreferences(
            selected_farm_id=prefs.get("selected_farm_id"),
            season=prefs.get("season", DEFAULT_SEASON),
            language=prefs.get("language", "en"),
        ),
        widgets=widgets,
        snapshot=doc.get("snapshot"),
        created_at=doc.get("created_at"),
        updated_at=doc.get("updated_at"),
    )


def doc_to_out(doc: dict) -> dict:
    """Serialize a dashboard document into a safe public shape."""
    state = doc_to_state(doc)
    return state.model_dump()
