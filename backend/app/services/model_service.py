"""ML Model Service — loads trained models and provides inference."""

import os
import joblib
import numpy as np
import pandas as pd
from typing import Dict, List, Optional, Tuple
from functools import lru_cache

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "ml", "models")
MODELS_DIR_ETL = os.path.join(os.path.dirname(__file__), "..", "..", "ml", "data", "models")


@lru_cache()
def load_crop_model():
    """Load the best crop recommendation model (XGBoost)."""
    model_path = os.path.join(MODEL_DIR, "crop_recommender_best.pkl")
    if not os.path.exists(model_path):
        # Fallback to RF
        model_path = os.path.join(MODEL_DIR, "random_forest.joblib")
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"No model found at {MODEL_DIR}")
    return joblib.load(model_path)


@lru_cache()
def load_preprocessor():
    """Load preprocessor components (encoders, scaler, label_encoder)."""
    encoders = joblib.load(os.path.join(MODELS_DIR_ETL, "encoders.joblib"))
    scaler = joblib.load(os.path.join(MODELS_DIR_ETL, "scaler.joblib"))
    label_encoder = joblib.load(os.path.join(MODELS_DIR_ETL, "label_encoder.joblib"))
    
    with open(os.path.join(MODELS_DIR_ETL, "preprocessor_metadata.json")) as f:
        metadata = json.load(f)
    
    return encoders, scaler, label_encoder, metadata["feature_names"]


import json


def prepare_features_for_model(context: "AgentContext", location: "LocationEnrichment") -> pd.DataFrame:
    """
    Prepare a single sample DataFrame with the 36 features expected by the model.
    
    The model expects features in this exact order (from preprocessor_metadata.json):
    crop_category, season, district, soil_type, soil_ph, nitrogen, phosphorus,
    potassium, organic_carbon, electrical_conductivity, soil_moisture, temperature,
    humidity, rainfall, irrigation_type, land_area, previous_crop, sowing_month,
    harvest_month, expected_yield, market_price, demand_level, latitude, longitude,
    total_npk, npk_ratio_n, npk_ratio_p, npk_ratio_k, nutrient_balance_score,
    rainfall_category, temperature_category, land_size_category, soil_moisture_category,
    season_encoded, thi_index, market_profitability_score
    """
    from shared.config.crop_data import CROPS
    
    # Build feature vector from context (single sample)
    # Use the EXACT order expected by the model
    feature_dict = {
        # Categorical (will be encoded)
        "crop_category": "unknown",  # Not applicable for inference
        "season": context.season or "Kharif",
        "district": context.district,
        "soil_type": context.soil_type,
        "irrigation_type": context.irrigation_type,
        "demand_level": "medium",  # Default
        "previous_crop": context.previous_crops[0] if context.previous_crops else "rice",
        
        # Numeric
        "soil_ph": context.soil_ph,
        "nitrogen": context.nitrogen or 100,
        "phosphorus": context.phosphorus or 30,
        "potassium": context.potassium or 150,
        "organic_carbon": context.organic_carbon or 0.8,
        "electrical_conductivity": 0.5,  # Default
        "soil_moisture": context.moisture or 50,
        "temperature": location.avg_temp_c,
        "humidity": location.avg_humidity_pct,
        "rainfall": location.avg_rainfall_mm,
        "land_area": context.area_acres,
        "sowing_month": 6,  # Default Kharif
        "harvest_month": 10,  # Default Kharif
        "expected_yield": 5.0,  # Default
        "market_price": 2000,  # Default
        "latitude": 0.0,  # Will be filled if available
        "longitude": 0.0,
    }
    
    # Engineered features
    total_npk = feature_dict["nitrogen"] + feature_dict["phosphorus"] + feature_dict["potassium"]
    eps = 1e-6
    feature_dict["total_npk"] = total_npk
    feature_dict["npk_ratio_n"] = feature_dict["nitrogen"] / (total_npk + eps)
    feature_dict["npk_ratio_p"] = feature_dict["phosphorus"] / (total_npk + eps)
    feature_dict["npk_ratio_k"] = feature_dict["potassium"] / (total_npk + eps)
    
    npk_mean = np.mean([feature_dict["nitrogen"], feature_dict["phosphorus"], feature_dict["potassium"]])
    npk_std = np.std([feature_dict["nitrogen"], feature_dict["phosphorus"], feature_dict["potassium"]])
    feature_dict["nutrient_balance_score"] = np.clip(1 - (npk_std / (npk_mean + eps)), 0, 1)
    
    # Rainfall category
    rf = feature_dict["rainfall"]
    if rf <= 50:
        feature_dict["rainfall_category"] = "Low"
    elif rf <= 150:
        feature_dict["rainfall_category"] = "Medium"
    elif rf <= 300:
        feature_dict["rainfall_category"] = "High"
    else:
        feature_dict["rainfall_category"] = "Very_High"
    
    # Temperature category
    temp = feature_dict["temperature"]
    if temp < 15:
        feature_dict["temperature_category"] = "Cool"
    elif temp < 25:
        feature_dict["temperature_category"] = "Mild"
    elif temp < 35:
        feature_dict["temperature_category"] = "Warm"
    else:
        feature_dict["temperature_category"] = "Hot"
    
    # Land size category
    area = feature_dict["land_area"]
    if area < 2:
        feature_dict["land_size_category"] = "Small"
    elif area < 5:
        feature_dict["land_size_category"] = "Medium"
    elif area < 20:
        feature_dict["land_size_category"] = "Large"
    else:
        feature_dict["land_size_category"] = "Very_Large"
    
    # Soil moisture category
    sm = feature_dict["soil_moisture"]
    if sm < 30:
        feature_dict["soil_moisture_category"] = "Dry"
    elif sm < 70:
        feature_dict["soil_moisture_category"] = "Optimal"
    else:
        feature_dict["soil_moisture_category"] = "Wet"
    
    # Season encoded
    season_order = {"Spring": 1, "Summer": 2, "Rainy Season": 3, "Winter": 4, "Perennial": 5}
    feature_dict["season_encoded"] = season_order.get(feature_dict["season"], 3)
    
    # THI index
    feature_dict["thi_index"] = temp - (0.55 - 0.55 * feature_dict["humidity"] / 100) * (temp - 14.5)
    
    # Market profitability
    feature_dict["market_profitability_score"] = np.clip(
        (feature_dict["expected_yield"] * feature_dict["market_price"] * 10) / 100000, 0, 1
    )
    
    # Create DataFrame with single row, ensuring exact column order
    _, _, _, feature_names = load_preprocessor()
    df = pd.DataFrame([feature_dict])
    
    # Ensure all feature columns exist
    for fn in feature_names:
        if fn not in df.columns:
            df[fn] = 0.0
    
    # Reorder to match model's expected order
    df = df[feature_names]
    
    return df


def predict_crop_probabilities(context: "AgentContext", location: "LocationEnrichment") -> Dict[str, float]:
    """
    Get model prediction probabilities for all crops given farm context.
    
    Returns dict mapping crop_id (lowercase) to probability.
    """
    model = load_crop_model()
    encoders, scaler, label_encoder, feature_names = load_preprocessor()
    
    # Prepare features
    df = prepare_features_for_model(context, location)
    
    # Encode categorical features
    cat_cols = ["crop_category", "season", "district", "soil_type", 
                "irrigation_type", "demand_level", "previous_crop",
                "rainfall_category", "temperature_category", "land_size_category", "soil_moisture_category"]
    
    for col in cat_cols:
        if col in df.columns and col in encoders:
            le = encoders[col]
            df[col] = df[col].astype(str).apply(
                lambda x: le.transform([x])[0] if x in le.classes_ else le.transform(["Unknown"])[0]
            )
    
    # Ensure all feature columns exist in correct order
    for fn in feature_names:
        if fn not in df.columns:
            df[fn] = 0.0
    
    df = df[feature_names]
    
    # Scale numeric features (EXCLUDE encoded columns like the ETL pipeline does)
    # The scaler was fit on 35 features (excluding season_encoded)
    exclude_from_scaling = [c for c in df.columns if "encoded" in c.lower()]
    numeric_cols = [c for c in df.columns if c not in exclude_from_scaling]
    
    # Scale only non-encoded numeric columns
    df[numeric_cols] = scaler.transform(df[numeric_cols])
    
    # Predict probabilities
    proba = model.predict_proba(df)[0]
    
    # Map to crop IDs (lowercase)
    crop_probs = {}
    for idx, prob in enumerate(proba):
        crop_name = label_encoder.inverse_transform([idx])[0]
        # Map to crop_id (lowercase key from CROPS)
        from shared.config.crop_data import CROPS
        for cid, cinfo in CROPS.items():
            if cinfo["name"] == crop_name:
                crop_probs[cid] = float(prob)
                break
    
    return crop_probs


def get_model_feature_importance() -> Dict[str, float]:
    """Get feature importance from the trained model."""
    model = load_crop_model()
    encoders, scaler, label_encoder, feature_names = load_preprocessor()
    
    if hasattr(model, "feature_importances_"):
        importances = model.feature_importances_
        return dict(zip(feature_names, importances.tolist()))
    return {}


if __name__ == "__main__":
    # Test
    from ..schemas.agent_models import AgentContext, LocationEnrichment
    
    ctx = AgentContext(
        farm_id="test",
        state="Tamil Nadu",
        district="Madurai",
        soil_type="loamy",
        soil_ph=6.5,
        nitrogen=120,
        phosphorus=35,
        potassium=160,
        organic_carbon=1.2,
        moisture=45,
        drainage="well-drained",
        area_acres=5.0,
        irrigation_type="drip",
        irrigation_source="borewell",
        water_availability="abundant",
        season="Kharif",
    )
    
    loc = LocationEnrichment(
        state="Tamil Nadu",
        district="Madurai",
        climate_type="tropical",
        avg_temp_c=30.0,
        avg_humidity_pct=65.0,
        avg_rainfall_mm=100.0,
        typical_season="Kharif",
        major_crops=["mango", "banana", "coconut"],
    )
    
    probs = predict_crop_probabilities(ctx, loc)
    print("Top 10 predictions:")
    for cid, prob in sorted(probs.items(), key=lambda x: -x[1])[:10]:
        print(f"  {cid}: {prob:.4f}")