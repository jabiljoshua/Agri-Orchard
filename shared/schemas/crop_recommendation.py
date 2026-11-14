"""Pydantic schemas for crop recommendation, climate, market, and advice endpoints."""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


# ─── REQUEST SCHEMAS ──────────────────────────────────────────

class LandLocation(BaseModel):
    """User land location details."""
    lat: Optional[float] = Field(None, ge=-90, le=90, description="Latitude (optional for manual entry)")
    lon: Optional[float] = Field(None, ge=-180, le=180, description="Longitude (optional for manual entry)")
    village: Optional[str] = Field(None, description="Village or locality")
    district: Optional[str] = Field(None, description="District name")
    state: Optional[str] = Field(None, description="State name")
    pincode: Optional[str] = Field(None, description="Pincode")
    elevation_m: Optional[float] = Field(None, ge=0, le=9000, description="Site elevation in metres")
    agro_climatic_zone: Optional[str] = Field(None, max_length=120, description="Agro-climatic zone")


class LandConditions(BaseModel):
    """Soil and field conditions."""
    soil_type: Optional[str] = Field(None, description="Soil type (loamy, sandy, clay, etc.)")
    soil_ph: Optional[float] = Field(None, ge=0, le=14, description="Soil pH level")
    moisture: Optional[float] = Field(None, ge=0, le=100, description="Soil moisture percentage")
    drainage: Optional[str] = Field(None, description="Drainage type (well-drained, moderate, poor)")


class ClimateInfo(BaseModel):
    """Current climate data at the location."""
    temperature: Optional[float] = Field(None, description="Current temperature in C")
    humidity: Optional[float] = Field(None, ge=0, le=100, description="Humidity percentage")
    rainfall_mm: Optional[float] = Field(None, ge=0, description="Rainfall in mm")


class RecommendRequest(BaseModel):
    """Request body for POST /api/crops/recommend."""
    location: LandLocation
    land: Optional[LandConditions] = None
    climate: Optional[ClimateInfo] = None
    season: Optional[str] = Field(None, description="Preferred season: kharif, rabi, or perennial")
    farm_size_acres: Optional[float] = Field(None, gt=0, description="Farm size in acres")
    top_n: int = Field(5, ge=1, le=20, description="Number of top recommendations")


class SuitabilityRequest(BaseModel):
    """Request body for POST /api/crops/suitability."""
    location: LandLocation
    land: Optional[LandConditions] = None
    climate: Optional[ClimateInfo] = None
    crop_id: str = Field(..., description="Crop identifier (e.g. rice, wheat, tomato)")


class AdviceRequest(BaseModel):
    """Request body for POST /api/crops/advice."""
    crop_id: str = Field(..., description="Crop identifier")
    crop_name: str = Field(..., description="Display name of the crop")
    suitability_score: int = Field(..., ge=0, le=100, description="Suitability score (0-100)")
    field_conditions: Optional[Dict[str, Any]] = Field(None, description="Field conditions")
    season: Optional[str] = Field(None, description="Season for sowing")
    location: Optional[LandLocation] = None


# ─── RESPONSE SCHEMAS ─────────────────────────────────────────

class ScoreBreakdown(BaseModel):
    """Score breakdown by factor."""
    climate: int = Field(0, ge=0, le=100, description="Climate suitability score")
    soil: int = Field(0, ge=0, le=100, description="Soil suitability score")
    water: int = Field(0, ge=0, le=100, description="Water availability score")
    market: int = Field(0, ge=0, le=100, description="Market demand score")


class CropRecommendation(BaseModel):
    """A single crop recommendation in the response."""
    crop_id: str
    crop: str
    category: str
    category_label: str
    season: str
    suitability: int = Field(..., ge=0, le=100, description="Overall suitability 0-100")
    score_breakdown: ScoreBreakdown
    maturity_days: int
    expected_yield_tons_per_acre: float
    market_price_per_quintal: int
    water_requirement: str
    description: str


class RecommendResponse(BaseModel):
    """Response from POST /api/crops/recommend."""
    location: LandLocation
    recommendations: List[CropRecommendation]
    meta: Dict[str, Any] = Field(
        default_factory=dict,
        description="Metadata: model type, crops evaluated, timestamp"
    )


class SuitabilityResponse(BaseModel):
    """Response from POST /api/crops/suitability."""
    crop_id: str
    crop_name: str
    category: str
    suitability: int = Field(..., ge=0, le=100)
    score_breakdown: ScoreBreakdown
    season: str
    maturity_days: int
    water_requirement: str
    description: str


# ─── CLIMATE SCHEMAS ──────────────────────────────────────────

class DailyForecast(BaseModel):
    """Single day forecast."""
    date: str
    temp_high: float
    temp_low: float
    humidity: float
    rain_prob: float


class ClimateSummaryResponse(BaseModel):
    """Response from GET /api/climate/summary."""
    location: LandLocation
    current: Dict[str, Any]
    forecast_7day: List[DailyForecast]
    trend: str
    alert: str


# ─── MARKET SCHEMAS ───────────────────────────────────────────

class CropMarketInfo(BaseModel):
    """Market info for a single crop."""
    crop: str
    category: str
    demand: str
    price_range: str
    trend: str
    market_price_per_quintal: int


class MarketSummaryResponse(BaseModel):
    """Response from GET /api/market/summary."""
    location: LandLocation
    market: str
    crops: List[CropMarketInfo]
    top_recommended: List[str]


# ─── ADVICE SCHEMAS ───────────────────────────────────────────

class AdviceResponse(BaseModel):
    """Response from POST /api/crops/advice."""
    crop: str
    summary: str
    soil_prep: str
    sowing: str
    irrigation: str
    fertilizer: str
    market_timing: str
    additional_tips: List[str]
