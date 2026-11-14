"""Pydantic schemas for multi-agent inputs, outputs, and orchestrator responses."""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field

from .eligibility import CropEligibilityInfo


class AgentContext(BaseModel):
    farm_id: str
    state: str
    district: str
    village: Optional[str] = None
    elevation_m: Optional[float] = None
    agro_climatic_zone: Optional[str] = None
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


class IllustrativeFactors(BaseModel):
    """Illustrative factors shown in breakdown but NOT used in final ranking."""
    yield_score: Optional[float] = Field(None, description="Yield potential score 0-100 (from confidence)")
    yield_weight: float = Field(0.10, description="Illustrative weight for yield")
    economics_score: Optional[float] = Field(None, description="Economic potential score 0-100 (from revenue)")
    economics_weight: float = Field(0.10, description="Illustrative weight for economics")
    disease_risk_score: Optional[float] = Field(None, description="Disease risk score 0-100 (from risk_score)")
    disease_risk_weight: float = Field(0.15, description="Illustrative weight for disease risk (penalty)")


class ScoreFormulaBreakdown(BaseModel):
    climate_score: float = Field(..., description="Climate suitability score (0-100)")
    soil_score: float = Field(..., description="Soil suitability score (0-100)")
    water_score: float = Field(..., description="Water suitability score (0-100)")
    climate_weight: float = Field(..., description="Weight for climate factor")
    soil_weight: float = Field(..., description="Weight for soil factor")
    water_weight: float = Field(..., description="Weight for water factor")
    dataset_prior_score: Optional[float] = Field(None, description="Dataset prior recommendation score (0-100)")
    prior_weight: float = Field(0.3, description="Weight for dataset prior blend")
    ml_score: Optional[float] = Field(None, description="ML model prediction score (0-100)")
    ml_weight: float = Field(0.4, description="Weight for ML model blend")
    pre_blend_score: float = Field(..., description="Score before prior/ML blending")
    post_prior_score: Optional[float] = Field(None, description="Score after dataset prior blending")
    post_ml_score: Optional[float] = Field(None, description="Score after ML model blending")
    season_modifier: float = Field(1.0, description="Season suitability modifier (0-1)")
    final_score: float = Field(..., description="Final overall suitability score (0-100)")
    illustrative_factors: Optional[IllustrativeFactors] = Field(None, description="Illustrative factors NOT used in final ranking")


class CropSuitabilityScore(BaseModel):
    crop_id: str
    crop_name: str
    suitability_pct: float
    climate_score: float
    soil_score: float
    water_score: float
    overall_score: float
    score_formula: Optional[ScoreFormulaBreakdown] = None
    eligibility: Optional[CropEligibilityInfo] = None


class RankedRecommendation(BaseModel):
    rank: int
    crop_id: str
    crop_name: str
    suitability_pct: float
    score_breakdown: Dict[str, float]
    score_formula: Optional[ScoreFormulaBreakdown] = None
    eligibility: Optional[CropEligibilityInfo] = None
    yield_prediction: YieldPrediction
    disease_risk: DiseaseRisk
    key_reasons: List[str]
    explanation: str


class OrchestratorResponse(BaseModel):
    farm_id: str
    location: LocationEnrichment
    recommendations: List[RankedRecommendation]
    excluded_crops: List[CropEligibilityInfo] = Field(default_factory=list)
    total_crops_evaluated: int
    generated_at: str


class AnalyticsData(BaseModel):
    farm_id: str
    crop_scores: List[Dict[str, Any]]
    yield_predictions: List[Dict[str, Any]]
    risk_assessments: List[Dict[str, Any]]
    top_recommendations: List[str]
