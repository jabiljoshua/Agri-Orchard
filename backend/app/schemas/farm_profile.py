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
    farmer_name: Optional[str] = Field(None, description="Farmer or owner name")
    location: LocationInput
    soil: SoilProfile
    area_acres: float = Field(..., gt=0, description="Farm area in acres")
    irrigation: IrrigationInfo
    crop_history: Optional[CropHistory] = None
    notes: Optional[str] = Field(None, description="Additional notes")
    created_at: Optional[str] = Field(None, description="ISO timestamp of creation")
    updated_at: Optional[str] = Field(None, description="ISO timestamp of last update")


class FarmProfileCreate(BaseModel):
    farmer_name: Optional[str] = Field(None, description="Farmer or owner name")
    location: LocationInput
    soil: SoilProfile
    area_acres: float = Field(..., gt=0, description="Farm area in acres")
    irrigation: IrrigationInfo
    crop_history: Optional[CropHistory] = None
    notes: Optional[str] = Field(None, description="Additional notes")


class FarmProfileUpdate(BaseModel):
    farmer_name: Optional[str] = None
    location: Optional[LocationInput] = None
    soil: Optional[SoilProfile] = None
    area_acres: Optional[float] = Field(None, gt=0)
    irrigation: Optional[IrrigationInfo] = None
    crop_history: Optional[CropHistory] = None
    notes: Optional[str] = None
