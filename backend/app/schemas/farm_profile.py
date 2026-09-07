"""Pydantic schemas for farm profile and manual location input."""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class LocationInput(BaseModel):
    country: str = Field(default="India", description="Country")
    state: str = Field(..., description="State or province")
    district: str = Field(..., description="District name")
    village: Optional[str] = Field(None, description="Village or locality")
    latitude: Optional[str] = Field(None, description="Latitude as text (optional)")
    longitude: Optional[str] = Field(None, description="Longitude as text (optional)")
    pincode: Optional[str] = Field(None, description="Pincode")


class SoilProfile(BaseModel):
    soil_type: str = Field(..., description="Soil type: alluvial, black, red, loamy, sandy, clay, laterite, sandy_loam, clay_loam")
    soil_ph: float = Field(..., ge=0, le=14, description="Soil pH level")
    nitrogen_mg_kg: Optional[float] = Field(None, ge=0, description="Nitrogen content in mg/kg")
    phosphorus_mg_kg: Optional[float] = Field(None, ge=0, description="Phosphorus content in mg/kg")
    potassium_mg_kg: Optional[float] = Field(None, ge=0, description="Potassium content in mg/kg")
    organic_carbon_pct: Optional[float] = Field(None, ge=0, le=10, description="Organic carbon percentage")
    moisture_pct: Optional[float] = Field(None, ge=0, le=100, description="Current soil moisture percentage")
    drainage: Optional[str] = Field(None, description="Drainage: well-drained, moderate, poor")


class IrrigationInfo(BaseModel):
    type: str = Field(..., description="Irrigation type: drip, sprinkler, flood, rainfed, furrow")
    source: Optional[str] = Field(None, description="Water source: borewell, canal, river, tank, other")
    availability: Optional[str] = Field(None, description="Water availability: abundant, moderate, scarce")


class CropHistory(BaseModel):
    previous_crops: Optional[List[str]] = Field(None, description="List of crops grown previously")
    last_crop: Optional[str] = Field(None, description="Most recent crop grown")
    past_yield_tons_per_acre: Optional[float] = Field(None, ge=0, description="Average past yield")


class FarmProfile(BaseModel):
    farm_id: str = Field(..., description="Unique farm identifier")
    user_id: Optional[str] = Field(None, description="Owner user ID (new format)")
    owner_id: Optional[str] = Field(None, description="Owner user ID (legacy format)")
    farm_name: Optional[str] = Field(None, description="Farm name")
    village: Optional[str] = Field(None, description="Village")
    district: Optional[str] = Field(None, description="District")
    state: Optional[str] = Field(None, description="State")
    pincode: Optional[str] = Field(None, description="Pincode")
    latitude: Optional[float] = Field(None, description="Latitude")
    longitude: Optional[float] = Field(None, description="Longitude")
    polygon_coordinates: Optional[List[List[float]]] = Field(None, description="Polygon coordinates as [[lat, lng], ...]")
    area_square_meters: Optional[float] = Field(None, ge=0, description="Area in square meters")
    area_acres: float = Field(..., gt=0, description="Farm area in acres")
    area_hectares: Optional[float] = Field(None, ge=0, description="Area in hectares")
    perimeter_meters: Optional[float] = Field(None, ge=0, description="Perimeter in meters")
    soil_type: Optional[str] = Field(None, description="Soil type")
    irrigation_type: Optional[str] = Field(None, description="Irrigation type")
    water_source: Optional[str] = Field(None, description="Water source")
    previous_crop: Optional[str] = Field(None, description="Previous crop")
    preferred_season: Optional[str] = Field(None, description="Preferred season")
    notes: Optional[str] = Field(None, description="Additional notes")
    created_at: Optional[str] = Field(None, description="ISO timestamp of creation")
    updated_at: Optional[str] = Field(None, description="ISO timestamp of last update")
    
    # Legacy nested fields (for backwards compatibility)
    location: Optional[LocationInput] = None
    soil: Optional[SoilProfile] = None
    irrigation: Optional[IrrigationInfo] = None
    crop_history: Optional[CropHistory] = None


class FarmProfileCreate(BaseModel):
    farm_name: str = Field(..., min_length=1, max_length=100, description="Farm name (required)")
    village: Optional[str] = Field(None, max_length=100, description="Village")
    district: Optional[str] = Field(None, max_length=100, description="District")
    state: Optional[str] = Field(None, max_length=100, description="State")
    pincode: Optional[str] = Field(None, max_length=10, description="Pincode")
    latitude: Optional[float] = Field(None, ge=-90, le=90, description="Latitude")
    longitude: Optional[float] = Field(None, ge=-180, le=180, description="Longitude")
    polygon_coordinates: Optional[List[List[float]]] = Field(None, description="Polygon coordinates as [[lat, lng], ...]")
    area_square_meters: Optional[float] = Field(None, ge=0, description="Area in square meters")
    area_acres: float = Field(..., gt=0, description="Farm area in acres (required)")
    area_hectares: Optional[float] = Field(None, ge=0, description="Area in hectares")
    perimeter_meters: Optional[float] = Field(None, ge=0, description="Perimeter in meters")
    soil_type: Optional[str] = Field(None, description="Soil type")
    irrigation_type: Optional[str] = Field(None, description="Irrigation type")
    water_source: Optional[str] = Field(None, description="Water source")
    previous_crop: Optional[str] = Field(None, description="Previous crop")
    preferred_season: Optional[str] = Field(None, description="Preferred season")
    notes: Optional[str] = Field(None, description="Additional notes")


class FarmProfileUpdate(BaseModel):
    farm_name: Optional[str] = Field(None, min_length=1, max_length=100)
    village: Optional[str] = Field(None, max_length=100)
    district: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=10)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    polygon_coordinates: Optional[List[List[float]]] = None
    area_square_meters: Optional[float] = Field(None, ge=0)
    area_acres: Optional[float] = Field(None, gt=0)
    area_hectares: Optional[float] = Field(None, ge=0)
    perimeter_meters: Optional[float] = Field(None, ge=0)
    soil_type: Optional[str] = None
    irrigation_type: Optional[str] = None
    water_source: Optional[str] = None
    previous_crop: Optional[str] = None
    preferred_season: Optional[str] = None
    notes: Optional[str] = None
