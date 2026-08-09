"""
AgriOrchard AI - FastAPI Backend Model Inference Service

This module demonstrates how to load serialized preprocessor and trained models
inside a FastAPI backend service to provide real-time crop recommendations.
"""

import os
import joblib
import pandas as pd
import numpy as np
from typing import List, Dict, Optional
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

# Define Request Schema matching typical soil and climate inputs
class CropRecommendationRequest(BaseModel):
    # Location fields
    state: str = Field(..., example="Nagaland")
    district: str = Field(..., example="Kohima")
    
    # Soil fields
    soil_ph: float = Field(..., example=6.5, description="Soil pH value (0-14)")
    n_level_mg_kg: float = Field(..., example=90.0, description="Nitrogen content in mg/kg")
    p_level_mg_kg: float = Field(..., example=45.0, description="Phosphorus content in mg/kg")
    k_level_mg_kg: float = Field(..., example=120.0, description="Potassium content in mg/kg")
    soil_moisture_percent: float = Field(..., example=55.0, description="Soil moisture percentage")
    soil_ec_dS_per_m: float = Field(..., example=1.2, description="Electrical Conductivity")
    
    # Climate fields
    air_temperature_c: float = Field(..., example=24.5, description="Air temperature in Celsius")
    relative_humidity_percent: float = Field(..., example=65.0, description="Relative humidity percentage")
    rainfall_mm_last_24h: float = Field(..., example=85.0, description="Rainfall in mm")
    wind_speed_m_s: Optional[float] = Field(default=2.5, description="Wind speed in m/s")
    ndvi_index: Optional[float] = Field(default=0.75, description="NDVI vegetation index")

    # Farm management fields
    category: Optional[str] = Field(default="fruit", example="fruit")
    irrigation_on: Optional[int] = Field(default=0, example=0)
    fertilizer_applied: Optional[int] = Field(default=0, example=0)
    fertilizer_type: Optional[str] = Field(default="None", example="None")
    pesticide_applied: Optional[int] = Field(default=0, example=0)
    growth_stage: Optional[str] = Field(default="vegetative", example="vegetative")


# Response Schema
class AlternativeCrop(BaseModel):
    crop: str
    probability: float

class CropRecommendationResponse(BaseModel):
    primary_recommended_crop: str
    confidence_score: float
    top_3_recommendations: List[AlternativeCrop]
    status: str = "success"


# Global Model Holder
class ModelManager:
    def __init__(self):
        self.preprocessor = None
        self.label_encoder = None
        self.model = None
        self.is_loaded = False

    def load_artifacts(self, models_dir: str):
        preprocessor_path = os.path.join(models_dir, 'preprocessor.pkl')
        label_encoder_path = os.path.join(models_dir, 'label_encoder.pkl')
        best_model_path = os.path.join(models_dir, 'best_crop_recommender.pkl')

        if not os.path.exists(best_model_path):
            # Fallback to random forest if best model doesn't exist
            best_model_path = os.path.join(models_dir, 'crop_recommender_rf.pkl')

        if not (os.path.exists(preprocessor_path) and os.path.exists(best_model_path)):
            print(f"Warning: Model files missing in directory '{models_dir}'. Please run model training script first.")
            return False

        try:
            self.preprocessor = joblib.load(preprocessor_path)
            self.label_encoder = joblib.load(label_encoder_path)
            self.model = joblib.load(best_model_path)
            self.is_loaded = True
            print("All ML models and preprocessors successfully loaded into memory!")
            return True
        except Exception as e:
            print(f"Error loading ML artifacts: {e}")
            return False

    def predict(self, request_data: CropRecommendationRequest) -> CropRecommendationResponse:
        if not self.is_loaded:
            raise HTTPException(status_code=500, detail="ML Model artifacts are not loaded.")

        # Convert request JSON data into pandas DataFrame
        input_dict = request_data.model_dump()
        input_df = pd.DataFrame([input_dict])

        # Preprocess input using loaded pipeline
        X_trans = self.preprocessor.transform(input_df)

        # Predict probabilities
        if hasattr(self.model, "predict_proba"):
            probs = self.model.predict_proba(X_trans)[0]
            top_k_indices = np.argsort(probs)[::-1][:3]
            
            top_crops = [
                AlternativeCrop(
                    crop=str(self.label_encoder.inverse_transform([idx])[0]),
                    probability=round(float(probs[idx]), 4)
                )
                for idx in top_k_indices
            ]
            
            primary_crop = top_crops[0].crop
            confidence = top_crops[0].probability
        else:
            pred_idx = self.model.predict(X_trans)[0]
            primary_crop = str(self.label_encoder.inverse_transform([pred_idx])[0])
            confidence = 1.0
            top_crops = [AlternativeCrop(crop=primary_crop, probability=1.0)]

        return CropRecommendationResponse(
            primary_recommended_crop=primary_crop,
            confidence_score=confidence,
            top_3_recommendations=top_crops
        )


# Instantiate Model Manager
model_manager = ModelManager()

# FastAPI App setup
app = FastAPI(
    title="AgriOrchard AI - Crop Recommendation API",
    description="Real-time crop recommendation microservice based on soil and climate analysis.",
    version="1.0.0"
)

@app.on_event("startup")
def startup_event():
    # Path to models directory inside backend
    models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '../models'))
    model_manager.load_artifacts(models_dir)

@app.get("/health")
def health_check():
    return {
        "status": "online",
        "model_loaded": model_manager.is_loaded
    }

@app.post("/predict-crop", response_model=CropRecommendationResponse)
def predict_crop(request: CropRecommendationRequest):
    return model_manager.predict(request)
