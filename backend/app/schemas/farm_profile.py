"""Pydantic schemas for farm profile and manual location input."""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, field_validator

from shared.config.tamil_nadu import (
    canonical_district,
    is_tamil_nadu_district,
    normalize_state,
)


def _validate_tamil_nadu_state(value):
    if value is None or str(value).strip() == "":
        return None
    normalized = normalize_state(value)
    if normalized != "Tamil Nadu":
        raise ValueError("Only Tamil Nadu locations are supported")
    return normalized


def _validate_tamil_nadu_district(value):
    if value is None or str(value).strip() == "":
        return None
    district = canonical_district(value)
    if not is_tamil_nadu_district(district):
        raise ValueError(f"'{value}' is not a recognised Tamil Nadu district")
    return district


class LocationInput(BaseModel):
    country: str = Field(default="India", description="Country")
    state: str = Field(..., description="State or province")
    district: str = Field(..., description="District name")
    village: Optional[str] = Field(None, description="Village or locality")
    block: Optional[str] = Field(None, description="Block/taluk")
    latitude: Optional[str] = Field(None, description="Latitude as text (optional)")
    longitude: Optional[str] = Field(None, description="Longitude as text (optional)")
    pincode: Optional[str] = Field(None, description="Pincode")
    elevation_m: Optional[float] = Field(None, ge=0, le=9000, description="Site elevation in metres")
    agro_climatic_zone: Optional[str] = Field(None, max_length=120, description="Agro-climatic zone")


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
    block: Optional[str] = Field(None, description="Block/taluk")
    district: Optional[str] = Field(None, description="District")
    state: Optional[str] = Field(None, description="State")
    pincode: Optional[str] = Field(None, description="Pincode")
    latitude: Optional[float] = Field(None, description="Latitude")
    longitude: Optional[float] = Field(None, description="Longitude")
    elevation_m: Optional[float] = Field(None, ge=0, le=9000, description="Site elevation in metres")
    agro_climatic_zone: Optional[str] = Field(None, max_length=120, description="Agro-climatic zone")
    polygon_coordinates: Optional[List[List[float]]] = Field(None, description="Polygon coordinates as [[lat, lng], ...]")
    area_square_meters: Optional[float] = Field(None, ge=0, description="Area in square meters")
    area_acres: float = Field(..., gt=0, description="Farm area in acres")
    area_hectares: Optional[float] = Field(None, ge=0, description="Area in hectares")
    perimeter_meters: Optional[float] = Field(None, ge=0, description="Perimeter in meters")
    soil_type: Optional[str] = Field(None, description="Soil type")
    soil_ph: Optional[float] = Field(None, ge=0, le=14, description="Soil pH")
    ph_class: Optional[str] = Field(None, description="Soil pH class label")
    ph_match_level: Optional[str] = Field(None, description="How pH was matched (village_exact/village_fuzzy/block/district/state/manual)")
    ph_confidence: Optional[str] = Field(None, description="Confidence of pH match (high/medium/low)")
    ph_source: Optional[str] = Field(None, description="Source of pH value (manual/dataset/unavailable)")
    ph_matched_name: Optional[str] = Field(None, description="Matched location name from dataset")
    ph_sample_count: Optional[int] = Field(None, ge=0, description="Number of samples used for pH")
    ph_data_year: Optional[int] = Field(None, description="Year of soil data sample")
    irrigation_type: Optional[str] = Field(None, description="Irrigation type")
    water_source: Optional[str] = Field(None, description="Water source")
    previous_crop: Optional[str] = Field(None, description="Previous crop")
    preferred_season: Optional[str] = Field(None, description="Preferred season")
    notes: Optional[str] = Field(None, description="Additional notes")
    created_at: Optional[str] = Field(None, description="ISO timestamp of creation")
    updated_at: Optional[str] = Field(None, description="ISO timestamp of last update")
    is_active: bool = Field(default=False, description="Whether this is the active farm for the user")
    
    # Legacy nested fields (for backwards compatibility)
    location: Optional[LocationInput] = None
    soil: Optional[SoilProfile] = None
    irrigation: Optional[IrrigationInfo] = None
    crop_history: Optional[CropHistory] = None


class FarmProfileCreate(BaseModel):
    farm_name: str = Field(..., min_length=1, max_length=100, description="Farm name (required)")
    village: Optional[str] = Field(None, max_length=100, description="Village")
    block: Optional[str] = Field(None, max_length=100, description="Block/taluk")
    district: Optional[str] = Field(None, max_length=100, description="District")
    state: Optional[str] = Field(None, max_length=100, description="State")
    pincode: Optional[str] = Field(None, max_length=10, description="Pincode")
    latitude: Optional[float] = Field(None, ge=-90, le=90, description="Latitude")
    longitude: Optional[float] = Field(None, ge=-180, le=180, description="Longitude")
    elevation_m: Optional[float] = Field(None, ge=0, le=9000, description="Site elevation in metres")
    agro_climatic_zone: Optional[str] = Field(None, max_length=120, description="Agro-climatic zone")
    polygon_coordinates: Optional[List[List[float]]] = Field(None, description="Polygon coordinates as [[lat, lng], ...]")
    area_square_meters: Optional[float] = Field(None, ge=0, le=1e9, description="Area in square meters")
    area_acres: float = Field(..., gt=0, le=1e6, description="Farm area in acres (required)")
    area_hectares: Optional[float] = Field(None, ge=0, le=1e6, description="Area in hectares")
    perimeter_meters: Optional[float] = Field(None, ge=0, le=1e7, description="Perimeter in meters")
    soil_type: Optional[str] = Field(None, description="Soil type")
    soil_ph: Optional[float] = Field(None, ge=0, le=14, description="Soil pH (manual override)")
    ph_class: Optional[str] = Field(None, description="Soil pH class")
    ph_match_level: Optional[str] = Field(None, description="pH match level")
    ph_confidence: Optional[str] = Field(None, description="pH confidence")
    ph_source: Optional[str] = Field(None, description="pH source")
    irrigation_type: Optional[str] = Field(None, description="Irrigation type")
    water_source: Optional[str] = Field(None, description="Water source")
    previous_crop: Optional[str] = Field(None, description="Previous crop")
    preferred_season: Optional[str] = Field(None, description="Preferred season")
    notes: Optional[str] = Field(None, description="Additional notes")

    @field_validator("polygon_coordinates", mode="before")
    @classmethod
    def validate_polygon_coordinates(cls, v):
        if v is not None:
            if not isinstance(v, list):
                raise ValueError("polygon_coordinates must be a list of [lat, lng] pairs")
            if len(v) < 3:
                raise ValueError("Polygon must have at least 3 points")
            for i, pt in enumerate(v):
                if not isinstance(pt, (list, tuple)) or len(pt) != 2:
                    raise ValueError(f"Point {i} must be a [lat, lng] pair")
                lat, lng = pt
                if not isinstance(lat, (int, float)) or not isinstance(lng, (int, float)):
                    raise ValueError(f"Point {i} coordinates must be numbers")
                if not (-90 <= lat <= 90):
                    raise ValueError(f"Point {i} latitude {lat} out of range (-90 to 90)")
                if not (-180 <= lng <= 180):
                    raise ValueError(f"Point {i} longitude {lng} out of range (-180 to 180)")
        return v

    @field_validator("area_square_meters", "area_acres", "area_hectares", "perimeter_meters", mode="before")
    @classmethod
    def validate_non_negative(cls, v):
        if v is not None and v < 0:
            raise ValueError("Measurement values must be non-negative")
        return v

    @field_validator("state")
    @classmethod
    def validate_state(cls, v):
        return _validate_tamil_nadu_state(v)

    @field_validator("district")
    @classmethod
    def validate_district(cls, v):
        return _validate_tamil_nadu_district(v)


class FarmProfileUpdate(BaseModel):
    farm_name: Optional[str] = Field(None, min_length=1, max_length=100)
    village: Optional[str] = Field(None, max_length=100)
    block: Optional[str] = Field(None, max_length=100)
    district: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=10)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    elevation_m: Optional[float] = Field(None, ge=0, le=9000)
    agro_climatic_zone: Optional[str] = Field(None, max_length=120)
    polygon_coordinates: Optional[List[List[float]]] = None
    area_square_meters: Optional[float] = Field(None, ge=0, le=1e9)
    area_acres: Optional[float] = Field(None, gt=0, le=1e6)
    area_hectares: Optional[float] = Field(None, ge=0, le=1e6)
    perimeter_meters: Optional[float] = Field(None, ge=0, le=1e7)
    soil_type: Optional[str] = None
    soil_ph: Optional[float] = Field(None, ge=0, le=14)
    ph_class: Optional[str] = None
    ph_match_level: Optional[str] = None
    ph_confidence: Optional[str] = None
    ph_source: Optional[str] = None
    irrigation_type: Optional[str] = None
    water_source: Optional[str] = None
    previous_crop: Optional[str] = None
    preferred_season: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None

    @field_validator("polygon_coordinates", mode="before")
    @classmethod
    def validate_polygon_coordinates(cls, v):
        if v is not None:
            if not isinstance(v, list):
                raise ValueError("polygon_coordinates must be a list of [lat, lng] pairs")
            if len(v) < 3:
                raise ValueError("Polygon must have at least 3 points")
            for i, pt in enumerate(v):
                if not isinstance(pt, (list, tuple)) or len(pt) != 2:
                    raise ValueError(f"Point {i} must be a [lat, lng] pair")
                lat, lng = pt
                if not isinstance(lat, (int, float)) or not isinstance(lng, (int, float)):
                    raise ValueError(f"Point {i} coordinates must be numbers")
                if not (-90 <= lat <= 90):
                    raise ValueError(f"Point {i} latitude {lat} out of range (-90 to 90)")
                if not (-180 <= lng <= 180):
                    raise ValueError(f"Point {i} longitude {lng} out of range (-180 to 180)")
        return v

    @field_validator("area_square_meters", "area_acres", "area_hectares", "perimeter_meters", mode="before")
    @classmethod
    def validate_non_negative(cls, v):
        if v is not None and v < 0:
            raise ValueError("Measurement values must be non-negative")
        return v

    @field_validator("state")
    @classmethod
    def validate_state(cls, v):
        return _validate_tamil_nadu_state(v)

    @field_validator("district")
    @classmethod
    def validate_district(cls, v):
        return _validate_tamil_nadu_district(v)
