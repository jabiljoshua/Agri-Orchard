"""Pydantic schemas for multi-agent inputs, outputs, and orchestrator responses."""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class AgentContext(BaseModel):
    farm_id: str
    state: str
    district: str
    village: Optional[str] = None
    soil_type: str
    soil_ph: float
    nitrogen: Optional[float] = None
    phosphorus: Optional[float] = None
    potassium: Optional[float] = None
    organic_carbon: Optional[float] = None
    moisture: Optional[float] = None
    drainage: Optional[str] = None
    area_acres: float
    irrigation_type: str
    irrigation_source: Optional[str] = None
    water_availability: Optional[str] = None
    previous_crops: Optional[List[str]] = None
    season: Optional[str] = None


class LocationEnrichment(BaseModel):
    state: str
    district: str
    climate_type: str
    avg_temp_c: float
    avg_humidity_pct: float
    avg_rainfall_mm: float
    typical_season: str
    major_crops: List[str]


class CropSuitabilityScore(BaseModel):
    crop_id: str
    crop_name: str
    suitability_pct: float
    climate_score: float
    soil_score: float
    water_score: float
    overall_score: float


class YieldPrediction(BaseModel):
    crop_id: str
    crop_name: str
    predicted_yield_tons_per_acre: float
    min_expected_tons: float
    max_expected_tons: float
    confidence: str
    revenue_estimate_per_acre: Optional[float] = None
    cost_estimate_per_acre: Optional[float] = None


class DiseaseRisk(BaseModel):
    crop_id: str
    crop_name: str
    risk_level: str
    risk_score: float
    common_diseases: List[str]
    prevention_tips: List[str]


class RankedRecommendation(BaseModel):
    rank: int
    crop_id: str
    crop_name: str
    suitability_pct: float
    score_breakdown: Dict[str, float]
    yield_prediction: YieldPrediction
    disease_risk: DiseaseRisk
    key_reasons: List[str]
    explanation: str


class OrchestratorResponse(BaseModel):
    farm_id: str
    location: LocationEnrichment
    recommendations: List[RankedRecommendation]
    total_crops_evaluated: int
    generated_at: str


class AnalyticsData(BaseModel):
    farm_id: str
    crop_scores: List[Dict[str, Any]]
    yield_predictions: List[Dict[str, Any]]
    risk_assessments: List[Dict[str, Any]]
    top_recommendations: List[str]
