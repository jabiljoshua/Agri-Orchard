"""ML Disease Service — loads trained disease risk models and provides inference."""

import os
import joblib
import numpy as np
import pandas as pd
from typing import Dict, List, Optional, Tuple
from functools import lru_cache

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "ml", "models")
MODELS_DIR_ETL = os.path.join(os.path.dirname(__file__), "..", "..", "ml", "data", "models")


@lru_cache()
def load_disease_model():
    """Load the best disease risk model (Gradient Boosting by CV F1-macro)."""
    for name in ["disease_gradient_boosting.joblib", "disease_xgboost.joblib", "disease_random_forest.joblib", "disease_logistic.joblib"]:
        model_path = os.path.join(MODEL_DIR, name)
        if os.path.exists(model_path):
            return joblib.load(model_path)
    raise FileNotFoundError(f"No disease model found at {MODEL_DIR}")


@lru_cache()
def load_preprocessor():
    """Load preprocessor components."""
    from pathlib import Path
    encoders = joblib.load(os.path.join(MODELS_DIR_ETL, "encoders.joblib"))
    scaler = joblib.load(os.path.join(MODELS_DIR_ETL, "scaler.joblib"))
    label_encoder = joblib.load(os.path.join(MODELS_DIR_ETL, "label_encoder.joblib"))
    
    with open(os.path.join(MODELS_DIR_ETL, "preprocessor_metadata.json")) as f:
        import json
        metadata = json.load(f)
    
    return encoders, scaler, label_encoder, metadata["feature_names"]


def prepare_disease_features(context: "AgentContext", location: "LocationEnrichment", crop_id: str) -> pd.DataFrame:
    """Prepare features for disease risk prediction for a specific crop."""
    from shared.config.crop_data import CROPS
    
    crop = CROPS.get(crop_id)
    if not crop:
        raise ValueError(f"Unknown crop: {crop_id}")
    
    feature_dict = {
        "crop_category": crop["category"],
        "season": crop["season"],
        "district": context.district,
        "soil_type": context.soil_type,
        "irrigation_type": context.irrigation_type,
        "demand_level": crop["market_demand"],
        "previous_crop": context.previous_crops[0] if context.previous_crops else "rice",
        "soil_ph": context.soil_ph,
        "nitrogen": context.nitrogen or 120,
        "phosphorus": context.phosphorus or 30,
        "potassium": context.potassium or 150,
        "organic_carbon": context.organic_carbon or 0.8,
        "electrical_conductivity": 0.5,
        "soil_moisture": context.moisture or 50,
        "temperature": location.avg_temp_c,
        "humidity": location.avg_humidity_pct,
        "rainfall": location.avg_rainfall_mm,
        "land_area": context.area_acres,
        "sowing_month": crop["sowing_months"][0] if crop["sowing_months"] else 6,
        "harvest_month": crop["harvest_months"][0] if crop["harvest_months"] else 10,
        "expected_yield": crop["yield_per_acre_tons"],
        "market_price": crop["market_price_per_quintal"],
        "latitude": 0.0,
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
    
    rf = feature_dict["rainfall"]
    if rf <= 50:
        feature_dict["rainfall_category"] = "Low"
    elif rf <= 150:
        feature_dict["rainfall_category"] = "Medium"
    elif rf <= 300:
        feature_dict["rainfall_category"] = "High"
    else:
        feature_dict["rainfall_category"] = "Very_High"
    
    temp = feature_dict["temperature"]
    if temp < 15:
        feature_dict["temperature_category"] = "Cool"
    elif temp < 25:
        feature_dict["temperature_category"] = "Mild"
    elif temp < 35:
        feature_dict["temperature_category"] = "Warm"
    else:
        feature_dict["temperature_category"] = "Hot"
    
    area = feature_dict["land_area"]
    if area < 2:
        feature_dict["land_size_category"] = "Small"
    elif area < 5:
        feature_dict["land_size_category"] = "Medium"
    elif area < 20:
        feature_dict["land_size_category"] = "Large"
    else:
        feature_dict["land_size_category"] = "Very_Large"
    
    sm = feature_dict["soil_moisture"]
    if sm < 30:
        feature_dict["soil_moisture_category"] = "Dry"
    elif sm < 70:
        feature_dict["soil_moisture_category"] = "Optimal"
    else:
        feature_dict["soil_moisture_category"] = "Wet"
    
    season_order = {"Spring": 1, "Summer": 2, "Rainy Season": 3, "Winter": 4, "Perennial": 5}
    feature_dict["season_encoded"] = season_order.get(feature_dict["season"], 3)
    
    feature_dict["thi_index"] = temp - (0.55 - 0.55 * feature_dict["humidity"] / 100) * (temp - 14.5)
    
    feature_dict["market_profitability_score"] = np.clip(
        (feature_dict["expected_yield"] * feature_dict["market_price"] * 10) / 100000, 0, 1
    )
    
    encoders, scaler, label_encoder, feature_names = load_preprocessor()
    
    df = pd.DataFrame([feature_dict])
    
    # Encode categorical
    cat_cols = ["crop_category", "season", "district", "soil_type", 
                "irrigation_type", "demand_level", "previous_crop",
                "rainfall_category", "temperature_category", "land_size_category", "soil_moisture_category"]
    
    for col in cat_cols:
        if col in df.columns and col in encoders:
            le = encoders[col]
            df[col] = df[col].astype(str).apply(
                lambda x: le.transform([x])[0] if x in le.classes_ else le.transform(["Unknown"])[0]
            )
    
    # Ensure all feature columns
    for fn in feature_names:
        if fn not in df.columns:
            df[fn] = 0.0
    
    df = df[feature_names]
    
    # Scale (exclude encoded)
    exclude_from_scaling = [c for c in df.columns if "encoded" in c.lower()]
    numeric_cols = [c for c in df.columns if c not in exclude_from_scaling]
    df[numeric_cols] = scaler.transform(df[numeric_cols])
    
    return df


def predict_disease_risk(context: "AgentContext", location: "LocationEnrichment", crop_id: str) -> Dict:
    """Predict disease risk level and probability for a specific crop."""
    model = load_disease_model()
    df = prepare_disease_features(context, location, crop_id)
    
    # Predict class and probabilities
    pred_class = model.predict(df)[0]
    proba = model.predict_proba(df)[0]
    
    # Map class to risk level
    risk_map = {0: "low", 1: "moderate", 2: "high"}
    risk_level = risk_map.get(pred_class, "moderate")
    risk_score = round(proba[pred_class] * 100, 1)
    
    return {
        "risk_level": risk_level,
        "risk_score": risk_score,
        "probabilities": {risk_map[i]: round(p * 100, 1) for i, p in enumerate(proba)},
    }


if __name__ == "__main__":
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
    
    for crop_id in ["mango", "banana", "pomegranate", "papaya"]:
        risk = predict_disease_risk(ctx, loc, crop_id)
        print(f"{crop_id}: {risk['risk_level']} ({risk['risk_score']}%) - probs: {risk['probabilities']}")