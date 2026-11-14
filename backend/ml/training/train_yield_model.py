#!/usr/bin/env python3
"""
Train yield prediction regression models for each crop.
Uses the same features as crop recommendation but predicts continuous yield.
"""

import argparse
import json
import warnings
from pathlib import Path
from typing import Dict, Any, Tuple, List

import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import Ridge
from sklearn.model_selection import cross_val_score, KFold
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

try:
    from xgboost import XGBRegressor
    XGBOOST_AVAILABLE = True
except ImportError:
    XGBOOST_AVAILABLE = False
    warnings.warn("XGBoost not available for regression")

from backend.ml.etl.transform import full_transform_pipeline, load_preprocessor


def load_yield_data(data_dir: Path) -> pd.DataFrame:
    """Load and prepare yield dataset."""
    yield_path = data_dir / "yield_prediction" / "yield_data.csv"
    if not yield_path.exists():
        # Generate from crop_data.py yield_per_acre_tons
        from shared.config.crop_data import CROPS
        rows = []
        for crop_id, crop in CROPS.items():
            for _ in range(20):  # 20 samples per crop
                base_yield = crop["yield_per_acre_tons"]
                noise = np.random.normal(0, base_yield * 0.2)
                rows.append({
                    "crop_id": crop_id,
                    "crop": crop["name"],
                    "yield_t_per_acre": max(0.1, base_yield + noise),
                    "state": "Tamil Nadu",
                    "district": "Madurai",
                    "season": crop["season"],
                })
        return pd.DataFrame(rows)
    
    return pd.read_csv(yield_path)


def prepare_yield_features(df: pd.DataFrame, feature_names: List[str], 
                          encoders: Dict, scaler) -> Tuple[pd.DataFrame, np.ndarray]:
    """Prepare features for yield prediction using the same preprocessing."""
    # The yield dataset needs to be transformed to match the crop model features
    # We'll use the same engineered features
    
    # For each crop, create feature vector from its known characteristics
    from shared.config.crop_data import CROPS
    
    feature_rows = []
    yields = []
    
    for _, row in df.iterrows():
        crop_id = row["crop_id"]
        crop = CROPS.get(crop_id)
        if not crop:
            continue
            
        # Build feature dict similar to crop model but with crop-specific values
        feature_dict = {
            "crop_category": crop["category"],
            "season": crop["season"],
            "district": row.get("district", "Madurai"),
            "soil_type": "loamy",  # Default
            "irrigation_type": "drip",
            "demand_level": crop["market_demand"],
            "previous_crop": "rice",
            "soil_ph": 6.5,
            "nitrogen": 120,
            "phosphorus": 35,
            "potassium": 160,
            "organic_carbon": 1.2,
            "electrical_conductivity": 0.5,
            "soil_moisture": 50,
            "temperature": 30,
            "humidity": 65,
            "rainfall": 100,
            "land_area": 5.0,
            "sowing_month": crop["sowing_months"][0] if crop["sowing_months"] else 6,
            "harvest_month": crop["harvest_months"][0] if crop["harvest_months"] else 10,
            "expected_yield": crop["yield_per_acre_tons"],
            "market_price": crop["market_price_per_quintal"],
            "latitude": 9.9252,
            "longitude": 78.1198,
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
        
        feature_rows.append(feature_dict)
        yields.append(row["yield_t_per_acre"])
    
    X = pd.DataFrame(feature_rows)
    y = np.array(yields)
    
    # Encode categorical
    cat_cols = ["crop_category", "season", "district", "soil_type", 
                "irrigation_type", "demand_level", "previous_crop",
                "rainfall_category", "temperature_category", "land_size_category", "soil_moisture_category"]
    
    for col in cat_cols:
        if col in X.columns and col in encoders:
            le = encoders[col]
            X[col] = X[col].astype(str).apply(
                lambda x: le.transform([x])[0] if x in le.classes_ else le.transform(["Unknown"])[0]
            )
    
    # Ensure all feature columns
    for fn in feature_names:
        if fn not in X.columns:
            X[fn] = 0.0
    
    X = X[feature_names]
    
    # Scale (exclude encoded)
    exclude_from_scaling = [c for c in X.columns if "encoded" in c.lower()]
    numeric_cols = [c for c in X.columns if c not in exclude_from_scaling]
    X[numeric_cols] = scaler.transform(X[numeric_cols])
    
    return X, y


def train_yield_models(data_dir: Path, models_dir: Path, output_dir: Path) -> Dict[str, Any]:
    """Train yield prediction models per crop."""
    output_dir.mkdir(parents=True, exist_ok=True)
    
    # Load preprocessor from crop model
    encoders, scaler, label_encoder, feature_names = load_preprocessor(models_dir)
    
    # Load yield data
    df = load_yield_data(data_dir)
    print(f"Loaded yield data: {df.shape}")
    print(f"Crops: {df['crop_id'].nunique()}")
    
    # Prepare features
    X, y = prepare_yield_features(df, feature_names, encoders, scaler)
    print(f"Feature matrix: {X.shape}")
    
    # Train models
    models = {
        "random_forest": RandomForestRegressor(n_estimators=300, max_depth=10, random_state=42, n_jobs=-1),
        "gradient_boosting": GradientBoostingRegressor(n_estimators=200, max_depth=5, random_state=42),
        "ridge": Ridge(alpha=1.0),
    }
    if XGBOOST_AVAILABLE:
        models["xgboost"] = XGBRegressor(n_estimators=300, max_depth=6, learning_rate=0.1, 
                                          random_state=42, n_jobs=-1)
    
    results = {}
    cv = KFold(n_splits=5, shuffle=True, random_state=42)
    
    for name, model in models.items():
        print(f"\nTraining {name}...")
        
        # Cross-validation
        cv_mae = cross_val_score(model, X, y, cv=cv, scoring='neg_mean_absolute_error', n_jobs=-1)
        cv_rmse = cross_val_score(model, X, y, cv=cv, scoring='neg_root_mean_squared_error', n_jobs=-1)
        cv_r2 = cross_val_score(model, X, y, cv=cv, scoring='r2', n_jobs=-1)
        
        # Fit on full data
        model.fit(X, y)
        
        # Predictions
        y_pred = model.predict(X)
        mae = mean_absolute_error(y, y_pred)
        rmse = np.sqrt(mean_squared_error(y, y_pred))
        r2 = r2_score(y, y_pred)
        
        results[name] = {
            "cv_mae_mean": float(-cv_mae.mean()),
            "cv_mae_std": float(cv_mae.std()),
            "cv_rmse_mean": float(-cv_rmse.mean()),
            "cv_rmse_std": float(cv_rmse.std()),
            "cv_r2_mean": float(cv_r2.mean()),
            "cv_r2_std": float(cv_r2.std()),
            "train_mae": float(mae),
            "train_rmse": float(rmse),
            "train_r2": float(r2),
        }
        
        print(f"  CV MAE: {results[name]['cv_mae_mean']:.3f} (+/- {results[name]['cv_mae_std']:.3f})")
        print(f"  CV RMSE: {results[name]['cv_rmse_mean']:.3f} (+/- {results[name]['cv_rmse_std']:.3f})")
        print(f"  CV R2: {results[name]['cv_r2_mean']:.3f} (+/- {results[name]['cv_r2_std']:.3f})")
        print(f"  Train MAE: {mae:.3f}, RMSE: {rmse:.3f}, R2: {r2:.3f}")
        
        # Save model
        joblib.dump(model, output_dir / f"yield_{name}.joblib")
    
    # Save results
    with open(output_dir / "yield_training_results.json", "w") as f:
        json.dump(results, f, indent=2)
    
    return results


def main():
    parser = argparse.ArgumentParser(description="Train yield prediction models")
    parser.add_argument("--data-dir", default="backend/ml/data", help="Data directory")
    parser.add_argument("--models-dir", default="backend/ml/data/models", help="Preprocessor directory")
    parser.add_argument("--output-dir", default="backend/ml/models", help="Output directory")
    args = parser.parse_args()
    
    data_dir = Path(args.data_dir)
    models_dir = Path(args.models_dir)
    output_dir = Path(args.output_dir)
    
    print("=" * 60)
    print("YIELD PREDICTION MODEL TRAINING")
    print("=" * 60)
    
    results = train_yield_models(data_dir, models_dir, output_dir)
    
    print("\n" + "=" * 60)
    print("TRAINING COMPLETED")
    print("=" * 60)
    for name, res in results.items():
        print(f"{name}: CV MAE={res['cv_mae_mean']:.3f}, CV R2={res['cv_r2_mean']:.3f}")


if __name__ == "__main__":
    main()