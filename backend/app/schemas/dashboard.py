"""Pydantic schemas for per-user dashboard state stored in MongoDB."""

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

DEFAULT_SEASON = "Rainy Season"
DEFAULT_WIDGETS = [
    "top_crop",
    "soil_ph",
    "irrigation",
    "avg_suitability",
    "top_fruit_crops",
    "yield_outlook",
    "disease_overview",
]


class WidgetConfig(BaseModel):
    """Visibility and ordering of a single dashboard widget."""

    id: str = Field(..., description="Widget identifier, e.g. top_crop")
    visible: bool = Field(True, description="Whether the widget is shown on the dashboard")
    order: int = Field(0, description="Display position (lower comes first)")


class DashboardPreferences(BaseModel):
    """User dashboard preferences — restored on the next login."""

    selected_farm_id: Optional[str] = Field(None, description="Farm profile currently selected on the dashboard")
    season: str = Field(DEFAULT_SEASON, description="Selected season, e.g. Rainy Season")
    language: str = Field("en", description="UI language code, e.g. en or ta")


class DashboardSnapshot(BaseModel):
    """A point-in-time copy of the dashboard results for the selected farm."""

    farm_id: str = Field(..., description="Farm profile this snapshot belongs to")
    season: str = Field(DEFAULT_SEASON, description="Season the snapshot was generated for")
    generated_at: str = Field(..., description="ISO timestamp when the snapshot was captured")
    recommendations: Optional[List[Dict[str, Any]]] = Field(None, description="Ranked crop recommendations")
    analytics: Optional[Dict[str, Any]] = Field(None, description="Crop scores / yield / risk analytics")
    risk_assessments: Optional[List[Dict[str, Any]]] = Field(None, description="Disease risk assessments")


class DashboardState(BaseModel):
    """The persisted dashboard state of a single user (one doc per user)."""

    owner_id: str = Field(..., description="User ID that owns this dashboard state")
    preferences: DashboardPreferences = Field(default_factory=DashboardPreferences)
    widgets: List[WidgetConfig] = Field(default_factory=list)
    snapshot: Optional[DashboardSnapshot] = Field(None, description="Last saved dashboard results")
    created_at: Optional[str] = Field(None, description="ISO timestamp of creation")
    updated_at: Optional[str] = Field(None, description="ISO timestamp of last update")


class DashboardStateOut(BaseModel):
    """Public shape returned to the client (includes owner id, excludes _id)."""

    owner_id: str
    preferences: DashboardPreferences
    widgets: List[WidgetConfig]
    snapshot: Optional[DashboardSnapshot] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class DashboardPreferencesUpdate(BaseModel):
    """Partial update for dashboard preferences."""

    selected_farm_id: Optional[str] = None
    season: Optional[str] = None
    language: Optional[str] = None


class WidgetLayoutUpdate(BaseModel):
    """Full widget layout replacement for the dashboard."""

    widgets: List[WidgetConfig] = Field(..., min_length=1, description="Full ordered widget list")


class DashboardSnapshotUpdate(BaseModel):
    """Payload used to save a new dashboard results snapshot."""

    snapshot: DashboardSnapshot
