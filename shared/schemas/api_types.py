"""AgriOrchard AI — shared API request/response types."""

from typing import List, Optional, Tuple
from pydantic import BaseModel, Field


class SensorDataPoint(BaseModel):
    """A single orchard sensor data point."""

    timestamp: str
    node_id: str
    soil_moisture: Optional[float] = None
    canopy_temp: Optional[float] = None
    ambient_temp: Optional[float] = None
    humidity: Optional[float] = None
    light_lux: Optional[float] = None
    fruit_brix: Optional[float] = None
    leaf_chlorophyll: Optional[float] = None
    drip_flow: Optional[float] = None
    battery: Optional[float] = None
    lat: Optional[float] = None
    lon: Optional[float] = None


class SensorDataResponse(BaseModel):
    """Response from GET /api/sensors."""

    nodes: List[str]
    time_range: dict
    count: int
    data: List[SensorDataPoint]


class ForecastRequest(BaseModel):
    """Request body for POST /api/forecast."""

    node_id: str = Field("orchard_01", description="Orchard node to forecast")
    target: str = Field("soil_moisture", description="Sensor to forecast")
    steps: int = Field(168, ge=1, le=720, description="Forecast steps in hours")
    order: Tuple[int, int, int] = Field((2, 1, 2), description="ARIMA (p,d,q)")


class ForecastPoint(BaseModel):
    """Single forecast data point."""

    timestamp: str
    value: float


class ConfidenceInterval(BaseModel):
    """Confidence interval for a forecast point."""

    lower: float
    upper: float


class ForecastResponse(BaseModel):
    """Response from POST /api/forecast."""

    node_id: str
    target: str
    metrics: Optional[dict] = None
    forecast: List[ForecastPoint] = []
    confidence_intervals: List[ConfidenceInterval] = []


class HealthResponse(BaseModel):
    """Health check response."""

    status: str
    mqtt_connected: bool
    influx_connected: bool
    message_count: int
    uptime: str


class FruitCropRecommendation(BaseModel):
    """A single fruit crop recommendation."""

    crop: str
    suitability: int
    matching_params: List[str]
    season: str = ""
    market_demand: str = ""
    estimated_yield: str = ""


class OrchardRecommendationResponse(BaseModel):
    """Response from GET /api/orchard/recommendation."""

    node_id: str
    status: str
    current_reading: Optional[dict] = None
    environment_assessment: Optional[dict] = None
    recommendations: List[FruitCropRecommendation] = []
