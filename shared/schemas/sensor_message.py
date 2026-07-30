"""Orchard sensor message schemas for MQTT payloads."""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class SensorReading(BaseModel):
    """Orchard sensor reading from an IoT node."""

    soil_moisture: Optional[float] = Field(None, ge=0, le=100, description="Root zone soil moisture %")
    canopy_temp: Optional[float] = Field(None, ge=0, le=60, description="Canopy temperature C")
    ambient_temp: Optional[float] = Field(None, ge=-10, le=55, description="Ambient air temperature C")
    humidity: Optional[float] = Field(None, ge=0, le=100, description="Relative humidity %")
    light_lux: Optional[float] = Field(None, ge=0, le=120000, description="Light intensity lux")
    fruit_brix: Optional[float] = Field(None, ge=0, le=35, description="Fruit sugar content Brix")
    leaf_chlorophyll: Optional[float] = Field(None, ge=0, le=100, description="Leaf chlorophyll SPAD")
    drip_flow: Optional[float] = Field(None, ge=0, le=50, description="Drip irrigation flow L/hr")


class SensorMessage(BaseModel):
    """MQTT payload from an orchard IoT node."""

    node_id: str = Field(..., description="Unique node identifier")
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    lat: float = Field(..., description="GPS latitude")
    lon: float = Field(..., description="GPS longitude")
    battery: float = Field(..., ge=0, le=100, description="Battery percentage")
    sensors: SensorReading = Field(default_factory=SensorReading)
