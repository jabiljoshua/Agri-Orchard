"""
FastAPI Crop Recommendation Endpoint for AgriOrchard AI.

Provides POST /recommend endpoint that accepts soil/climate/location data
and returns top-3 crop recommendations with confidence scores and cultivation advice.
"""

import os
import sys
import joblib
import warnings
from typing import Optional, List, Dict, Any
from datetime import datetime

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

# Add project root to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')))

from shared.config.crop_data import CROPS, CATEGORY_META, SEASONS
from backend.app.services.eligibility_service import evaluate_crop

warnings.filterwarnings('ignore')

# Global model artifacts
model = None
preprocessor = None
label_encoder = None
feature_names = None


class LandConditions(BaseModel):
    """Soil and land conditions"""
    soil_type: str = Field(..., description="Soil type (e.g., loamy, clay, sandy, alluvial, black, red, laterite)")
    soil_ph: float = Field(..., ge=3.0, le=10.0, description="Soil pH (3.0-10.0)")
    nitrogen: float = Field(..., ge=0, le=500, description="Nitrogen level (mg/kg)")
    phosphorus: float = Field(..., ge=0, le=500, description="Phosphorus level (mg/kg)")
    potassium: float = Field(..., ge=0, le=500, description="Potassium level (mg/kg)")
    organic_carbon: Optional[float] = Field(0.5, ge=0, le=5.0, description="Organic carbon (%)")
    electrical_conductivity: Optional[float] = Field(0.5, ge=0, le=5.0, description="EC (dS/m)")
    soil_moisture: Optional[float] = Field(50, ge=0, le=100, description="Soil moisture (%)")
    land_area: Optional[float] = Field(1.0, gt=0, le=1000, description="Land area (acres)")
    irrigation_type: Optional[str] = Field("rainfed", description="Irrigation type (drip, sprinkler, flood, rainfed, furrow)")
    previous_crop: Optional[str] = Field("", description="Previous crop grown")


class ClimateInfo(BaseModel):
    """Climate and weather conditions"""
    temperature: float = Field(..., ge=-5, le=50, description="Air temperature (°C)")
    humidity: float = Field(..., ge=0, le=100, description="Relative humidity (%)")
    rainfall_mm: float = Field(..., ge=0, le=500, description="Rainfall (mm)")


class LocationInfo(BaseModel):
    """Location information"""
    state: str = Field(..., description="Indian state")
    district: str = Field(..., description="District")
    village: Optional[str] = Field("", description="Village (optional)")
    lat: Optional[float] = Field(None, ge=6, le=38, description="Latitude")
    lon: Optional[float] = Field(None, ge=68, le=98, description="Longitude")
    elevation_m: Optional[float] = Field(None, ge=0, le=9000, description="Site elevation in metres")
    agro_climatic_zone: Optional[str] = Field(None, max_length=120, description="Agro-climatic zone")


class RecommendationRequest(BaseModel):
    """Crop recommendation request"""
    season: str = Field(..., description="Season (Rainy Season, Winter, Summer, Spring, Perennial, Kharif, Rabi, Zaid)")
    land_conditions: LandConditions
    climate_info: ClimateInfo
    location: LocationInfo
    top_n: int = Field(3, ge=1, le=10, description="Number of recommendations to return")


class CropRecommendation(BaseModel):
    """Single crop recommendation"""
    crop_name: str
    category: str
    category_label: str
    confidence_score: float = Field(..., description="Confidence score (0-100)")
    suitability_reason: str
    expected_season: str
    cultivation_advice: str
    maturity_days: int
    expected_yield_tons_per_acre: float
    market_price_per_quintal: int
    water_requirement: str
    eligibility: Optional[Dict[str, Any]] = None


class RecommendationResponse(BaseModel):
    """Crop recommendation response"""
    location: Dict[str, Any]
    recommendations: List[CropRecommendation]
    meta: Dict[str, Any]


def load_artifacts(models_dir: str = None):
    """Load model artifacts on startup."""
    global model, preprocessor, label_encoder, feature_names

    if models_dir is None:
        models_dir = os.path.join(os.path.dirname(__file__), '../models')

    try:
        # Load model
        model_path = os.path.join(models_dir, 'crop_recommender_best.pkl')
        model_data = joblib.load(model_path)
        if isinstance(model_data, dict) and 'model' in model_data:
            model = model_data['model']
        else:
            model = model_data

        # Load preprocessor
        prep_path = os.path.join(models_dir, 'preprocessor.pkl')
        preprocessor = joblib.load(prep_path)

        # Load label encoder
        le_path = os.path.join(models_dir, 'label_encoder.pkl')
        label_encoder = joblib.load(le_path)

        # Get feature names from preprocessor if available
        if hasattr(preprocessor, 'feature_names_out'):
            feature_names = list(preprocessor.feature_names_out)
        elif hasattr(preprocessor, 'named_transformers_'):
            # Reconstruct feature names
            num_features = []
            cat_features = []
            for name, trans in preprocessor.named_transformers_.items():
                if name == 'num':
                    # We don't have original names here, use generic
                    pass
            feature_names = None

        print(f"✅ Model artifacts loaded successfully from {models_dir}")
        print(f"   Model type: {type(model).__name__}")
        print(f"   Classes: {len(label_encoder.classes_)}")
        return True

    except Exception as e:
        print(f"❌ Failed to load model artifacts: {e}")
        return False


def normalize_season(season: str) -> str:
    """Normalize season to standard format."""
    season_lower = season.lower().strip()
    season_map = {
        "kharif": "Rainy Season",
        "monsoon": "Rainy Season",
        "rainy": "Rainy Season",
        "rainy season": "Rainy Season",
        "rabi": "Winter",
        "winter": "Winter",
        "zaid": "Summer",
        "summer": "Summer",
        "spring": "Spring",
        "perennial": "Perennial",
    }
    return season_map.get(season_lower, season.title())


def build_suitability_reason(crop_name: str, confidence: float, season_match: bool, crop_info: dict) -> str:
    """Generate human-readable suitability reason."""
    reasons = []

    if confidence >= 90:
        reasons.append("Excellent match for your conditions")
    elif confidence >= 75:
        reasons.append("Very good match for your conditions")
    elif confidence >= 60:
        reasons.append("Good match for your conditions")
    else:
        reasons.append("Moderate match - consider with caution")

    if season_match:
        reasons.append(f"ideal for {crop_info['season']} season")
    else:
        reasons.append(f"typically grown in {crop_info['season']} season")

    reasons.append(f"{crop_info['water_requirement']} water requirement")
    reasons.append(f"matures in ~{crop_info['growth_duration_days']} days")

    return ". ".join(reasons) + "."


def build_cultivation_advice(crop_name: str, crop_info: dict, conditions: dict) -> str:
    """Generate basic cultivation advice."""
    advice = []

    # Soil advice
    soil_types = ", ".join(crop_info['soil_type'])
    advice.append(f"Prefers {soil_types} soil with pH {crop_info['soil_ph_range'][0]}-{crop_info['soil_ph_range'][1]}")

    # Sowing/harvest
    sow_months = ", ".join(str(m) for m in crop_info['sowing_months'])
    harvest_months = ", ".join(str(m) for m in crop_info['harvest_months'])
    advice.append(f"Sow in months {sow_months}, harvest in months {harvest_months}")

    # Water
    if crop_info['water_requirement'] == 'high':
        advice.append("Requires frequent irrigation - ensure adequate water supply")
    elif crop_info['water_requirement'] == 'low':
        advice.append("Drought tolerant - minimal irrigation needed")
    else:
        advice.append("Moderate irrigation required - monitor soil moisture")

    # NPK
    advice.append(f"NPK requirement: N={crop_info.get('nitrogen_req', 'moderate')}, P={crop_info.get('phosphorus_req', 'moderate')}, K={crop_info.get('potassium_req', 'moderate')}")

    return ". ".join(advice) + "."


def recommend_crops_ml(
    season: str,
    land_conditions: LandConditions,
    climate_info: ClimateInfo,
    location: LocationInfo,
    top_n: int = 3
) -> Dict[str, Any]:
    """
    Get top-N crop recommendations using the trained ML model.
    """
    if model is None or preprocessor is None or label_encoder is None:
        raise RuntimeError("Model not loaded. Call load_artifacts() first.")

    # Normalize season
    norm_season = normalize_season(season)

    # Build input feature dictionary matching training features
    # We need to create a DataFrame with the same structure as training data
    input_data = {
        # Original features (before feature engineering)
        'crop_name': 'Unknown',  # placeholder
        'crop_category': 'Unknown',
        'season': norm_season,
        'state': location.state,
        'district': location.district,
        'village': location.village or 'Unknown',
        'soil_type': land_conditions.soil_type.lower(),
        'soil_ph': land_conditions.soil_ph,
        'nitrogen': land_conditions.nitrogen,
        'phosphorus': land_conditions.phosphorus,
        'potassium': land_conditions.potassium,
        'organic_carbon': land_conditions.organic_carbon,
        'electrical_conductivity': land_conditions.electrical_conductivity,
        'soil_moisture': land_conditions.soil_moisture,
        'air_temperature_c': climate_info.temperature,
        'relative_humidity_percent': climate_info.humidity,
        'rainfall_mm_last_24h': climate_info.rainfall_mm,
        'irrigation_type': land_conditions.irrigation_type,
        'land_area': land_conditions.land_area,
        'previous_crop': land_conditions.previous_crop or 'None',
        'sowing_month': 6,  # default, will be overridden by crop-specific
        'harvest_month': 10,  # default
        'market_price': 2000,  # default
        'demand_level': 'medium',
    }

    # Create DataFrame
    df = pd.DataFrame([input_data])

    # Apply the same feature engineering as training
    from backend.ml.etl.transform import feature_engineering, normalize_seasons, normalize_crop_names
    from backend.ml.pipelines.preprocess import AgriFeatureEngineer

    # Normalize season
    df = normalize_seasons(df)

    # Feature engineering
    engineer = AgriFeatureEngineer(add_npk_ratios=True, add_thi=True, add_rainfall_bins=True)
    df = engineer.transform(df)

    # Additional derived features (from transform.py feature_engineering)
    eps = 1e-5
    n = pd.to_numeric(df['nitrogen'], errors='coerce').fillna(0)
    p = pd.to_numeric(df['phosphorus'], errors='coerce').fillna(0)
    k = pd.to_numeric(df['potassium'], errors='coerce').fillna(0)
    npk_total = n + p + k
    df['nutrient_balance_score'] = np.clip(npk_total / 300.0, 0, 1)

    temp = pd.to_numeric(df['air_temperature_c'], errors='coerce').fillna(25)
    df['temperature_category'] = pd.cut(
        temp, bins=[-np.inf, 15, 25, 35, np.inf], labels=['Cool', 'Mild', 'Warm', 'Hot']
    ).astype(str)

    area = pd.to_numeric(df['land_area'], errors='coerce').fillna(1)
    df['land_size_category'] = pd.cut(
        area, bins=[-np.inf, 2, 5, 20, np.inf], labels=['Small', 'Medium', 'Large', 'Very_Large']
    ).astype(str)

    # Season suitability - we'll compute for each crop later
    # Market profitability
    yield_val = 2.0  # default
    price = 2000.0  # default
    revenue = yield_val * price * 10
    df['market_profitability_score'] = np.clip(revenue / 100000.0, 0, 1)

    # Transform using preprocessor
    try:
        X_trans = preprocessor.transform(df)
    except Exception as e:
        # If transformation fails due to missing columns, pad with zeros
        print(f"Preprocessor transform warning: {e}")
        X_trans = preprocessor.transform(df)

    # Get prediction probabilities
    probas = model.predict_proba(X_trans)[0]

    # Get top-N predictions
    sorted_indices = np.argsort(probas)[::-1]

    # Build recommendations with crop info
    recommendations = []
    excluded = []
    for idx in sorted_indices:
        crop_name = label_encoder.inverse_transform([idx])[0]
        confidence = float(probas[idx])

        crop_id = None
        for cid, cinfo in CROPS.items():
            if cinfo['name'] == crop_name:
                crop_id = cid
                crop_info = cinfo
                break

        if crop_id is None:
            continue

        eligibility = evaluate_crop(
            crop_id,
            elevation_m=location.elevation_m,
            agro_climatic_zone=location.agro_climatic_zone,
        )
        if not eligibility.eligible:
            excluded.append(eligibility.model_dump(mode="json"))
            continue

        # Check season match
        season_match = crop_info['season'] == norm_season or crop_info['season'] == 'Perennial'

        # Build recommendation
        rec = CropRecommendation(
            crop_name=crop_name,
            category=crop_info['category'],
            category_label=CATEGORY_META.get(crop_info['category'], {}).get('label', crop_info['category']),
            confidence_score=round(confidence * 100, 2),
            suitability_reason=build_suitability_reason(crop_name, confidence * 100, season_match, crop_info),
            expected_season=crop_info['season'],
            cultivation_advice=build_cultivation_advice(crop_name, crop_info, {
                'soil_type': land_conditions.soil_type,
                'soil_ph': land_conditions.soil_ph,
                'temperature': climate_info.temperature,
                'humidity': climate_info.humidity,
                'rainfall': climate_info.rainfall_mm,
            }),
            maturity_days=crop_info['growth_duration_days'],
            expected_yield_tons_per_acre=crop_info['yield_per_acre_tons'],
            market_price_per_quintal=crop_info['market_price_per_quintal'],
            water_requirement=crop_info['water_requirement'],
            eligibility=eligibility.model_dump(mode="json"),
        )
        recommendations.append(rec)
        if len(recommendations) >= top_n:
            break

    return {
        "location": {
            "lat": location.lat,
            "lon": location.lon,
            "village": location.village,
            "district": location.district,
            "state": location.state,
        },
        "recommendations": recommendations,
        "meta": {
            "model": type(model).__name__,
            "total_crops_evaluated": len(label_encoder.classes_),
            "excluded_crops": excluded,
            "timestamp": datetime.utcnow().isoformat(),
        }
    }


# FastAPI App
app = FastAPI(
    title="AgriOrchard AI - Crop Recommendation API",
    description="Smart agriculture crop recommendation based on soil, climate, and location data",
    version="1.0.0"
)


@app.on_event("startup")
async def startup_event():
    """Load model artifacts on startup."""
    models_dir = os.getenv("MODELS_DIR", os.path.join(os.path.dirname(__file__), '../models'))
    load_artifacts(models_dir)


@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "service": "AgriOrchard AI Crop Recommendation",
        "version": "1.0.0",
        "status": "healthy",
        "model_loaded": model is not None
    }


@app.get("/health")
async def health_check():
    """Detailed health check."""
    return {
        "status": "healthy" if model is not None else "degraded",
        "model_type": type(model).__name__ if model else None,
        "n_classes": len(label_encoder.classes_) if label_encoder else 0,
        "classes": label_encoder.classes_.tolist() if label_encoder else [],
    }


@app.post("/recommend", response_model=RecommendationResponse)
async def recommend_crops(request: RecommendationRequest):
    """
    Get top-N crop recommendations based on soil, climate, and location conditions.

    Returns top 3 crops with:
    - Crop name and category
    - Confidence score (0-100)
    - Suitability reason
    - Expected growing season
    - Basic cultivation advice
    """
    try:
        result = recommend_crops_ml(
            season=request.season,
            land_conditions=request.land_conditions,
            climate_info=request.climate_info,
            location=request.location,
            top_n=request.top_n
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Recommendation failed: {str(e)}")


@app.get("/crops")
async def list_crops():
    """List all available crops in the database."""
    crops_list = []
    for crop_id, crop_info in CROPS.items():
        crops_list.append({
            "crop_id": crop_id,
            "name": crop_info['name'],
            "category": crop_info['category'],
            "season": crop_info['season'],
            "water_requirement": crop_info['water_requirement'],
        })
    return {"crops": crops_list, "total": len(crops_list)}


@app.get("/categories")
async def list_categories():
    """List all crop categories."""
    return {"categories": CATEGORY_META}


@app.get("/seasons")
async def list_seasons():
    """List all supported seasons."""
    return {"seasons": SEASONS}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)