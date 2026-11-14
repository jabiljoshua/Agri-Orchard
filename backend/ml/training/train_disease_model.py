#!/usr/bin/env python3
"""
Train disease risk classification models.
Predicts risk level (low/medium/high) based on environmental features.
"""

import argparse
import json
import warnings
from pathlib import Path
from typing import Dict, Any, Tuple, List

import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score, StratifiedKFold
from sklearn.metrics import classification_report, accuracy_score, f1_score

try:
    from xgboost import XGBClassifier
    XGBOOST_AVAILABLE = True
except ImportError:
    XGBOOST_AVAILABLE = False
    warnings.warn("XGBoost not available")

from backend.ml.etl.transform import load_preprocessor
from pathlib import Path


def generate_disease_training_data(n_samples_per_crop: int = 20) -> Tuple[pd.DataFrame, np.ndarray]:
    """Generate synthetic disease risk training data based on known risk factors."""
    from shared.config.crop_data import CROPS
    from backend.app.agents.disease_agent import DISEASE_PROFILES, _calculate_risk, _risk_level
    
    np.random.seed(42)
    
    rows = []
    labels = []
    
    for crop_id, crop in CROPS.items():
        if crop.get("category") != "fruit":
            continue
            
        profile = DISEASE_PROFILES.get(crop_id, {})
        
        for _ in range(n_samples_per_crop):
            # Generate environmental conditions
            # Temperature: 15-40°C
            temp = np.random.uniform(15, 40)
            # Humidity: 30-95%
            humidity = np.random.uniform(30, 95)
            # Soil moisture: 20-80%
            soil_moisture = np.random.uniform(20, 80)
            # Drainage
            drainage = np.random.choice(["well-drained", "moderate", "poor"], p=[0.6, 0.3, 0.1])
            # Rainfall: 0-300mm
            rainfall = np.random.uniform(0, 300)
            
            # Create context-like object for risk calculation
            class MockContext:
                def __init__(self):
                    self.moisture = soil_moisture
                    self.drainage = drainage
            
            class MockLocation:
                def __init__(self, temp, hum, rain):
                    self.avg_temp_c = temp
                    self.avg_humidity_pct = hum
                    self.avg_rainfall_mm = rain
            
            ctx = MockContext()
            loc = MockLocation(temp, humidity, rainfall)
            
            # Calculate risk using existing rule-based logic
            risk_score = _calculate_risk(ctx, loc)
            risk_lvl = _risk_level(risk_score)
            
            # Map to numeric label
            label_map = {"low": 0, "moderate": 1, "high": 2}
            
            rows.append({
                "crop_id": crop_id,
                "crop_category": crop["category"],
                "season": crop["season"],
                "district": "Madurai",
                "soil_type": "loamy",
                "irrigation_type": "drip",
                "demand_level": crop["market_demand"],
                "previous_crop": "rice",
                "soil_ph": np.random.uniform(5.5, 7.5),
                "nitrogen": np.random.uniform(80, 180),
                "phosphorus": np.random.uniform(20, 60),
                "potassium": np.random.uniform(100, 200),
                "organic_carbon": np.random.uniform(0.5, 2.0),
                "electrical_conductivity": np.random.uniform(0.2, 1.0),
                "soil_moisture": soil_moisture,
                "temperature": temp,
                "humidity": humidity,
                "rainfall": rainfall,
                "land_area": np.random.uniform(1, 10),
                "sowing_month": crop["sowing_months"][0] if crop["sowing_months"] else 6,
                "harvest_month": crop["harvest_months"][0] if crop["harvest_months"] else 10,
                "expected_yield": crop["yield_per_acre_tons"],
                "market_price": crop["market_price_per_quintal"],
                "latitude": 9.9252,
                "longitude": 78.1198,
            })
            labels.append(label_map[risk_lvl])
    
    X = pd.DataFrame(rows)
    y = np.array(labels)
    
    print(f"Generated {len(X)} samples")
    print(f"Class distribution: {pd.Series(y).value_counts().sort_index()}")
    print(f"Classes: 0=low, 1=moderate, 2=high")
    
    return X, y


def prepare_disease_features(X: pd.DataFrame, feature_names: List[str], 
                            encoders: Dict, scaler) -> pd.DataFrame:
    """Prepare features for disease risk prediction."""
    # Engineered features
    X = X.copy()
    
    total_npk = X["nitrogen"] + X["phosphorus"] + X["potassium"]
    eps = 1e-6
    X["total_npk"] = total_npk
    X["npk_ratio_n"] = X["nitrogen"] / (total_npk + eps)
    X["npk_ratio_p"] = X["phosphorus"] / (total_npk + eps)
    X["npk_ratio_k"] = X["potassium"] / (total_npk + eps)
    
    npk_mean = X[["nitrogen", "phosphorus", "potassium"]].mean(axis=1)
    npk_std = X[["nitrogen", "phosphorus", "potassium"]].std(axis=1)
    X["nutrient_balance_score"] = np.clip(1 - (npk_std / (npk_mean + eps)), 0, 1)
    
    # Rainfall category
    rf = X["rainfall"]
    X["rainfall_category"] = pd.cut(rf, bins=[-np.inf, 50, 150, 300, np.inf], 
                                     labels=["Low", "Medium", "High", "Very_High"])
    
    # Temperature category
    temp = X["temperature"]
    X["temperature_category"] = pd.cut(temp, bins=[-np.inf, 15, 25, 35, np.inf], 
                                        labels=["Cool", "Mild", "Warm", "Hot"])
    
    # Land size category
    area = X["land_area"]
    X["land_size_category"] = pd.cut(area, bins=[-np.inf, 2, 5, 20, np.inf], 
                                      labels=["Small", "Medium", "Large", "Very_Large"])
    
    # Soil moisture category
    sm = X["soil_moisture"]
    X["soil_moisture_category"] = pd.cut(sm, bins=[-np.inf, 30, 70, np.inf], 
                                          labels=["Dry", "Optimal", "Wet"])
    
    # Season encoded
    season_order = {"Spring": 1, "Summer": 2, "Rainy Season": 3, "Winter": 4, "Perennial": 5}
    X["season_encoded"] = X["season"].map(season_order).fillna(3).astype(int)
    
    # THI index
    X["thi_index"] = X["temperature"] - (0.55 - 0.55 * X["humidity"] / 100) * (X["temperature"] - 14.5)
    
    # Market profitability
    X["market_profitability_score"] = np.clip(
        (X["expected_yield"] * X["market_price"] * 10) / 100000, 0, 1
    )
    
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
    
    return X


def train_disease_models(output_dir: Path) -> Dict[str, Any]:
    """Train disease risk classification models."""
    output_dir.mkdir(parents=True, exist_ok=True)
    
    # Load preprocessor
    encoders, scaler, label_encoder, feature_names = load_preprocessor(Path("backend/ml/data/models"))
    
    # Generate training data
    X, y = generate_disease_training_data(n_samples_per_crop=30)
    
    # Prepare features
    X = prepare_disease_features(X, feature_names, encoders, scaler)
    
    print(f"Feature matrix: {X.shape}")
    print(f"Labels: {y.shape}")
    
    # Train models
    models = {
        "random_forest": RandomForestClassifier(n_estimators=300, max_depth=10, 
                                                 class_weight="balanced", random_state=42, n_jobs=-1),
        "gradient_boosting": GradientBoostingClassifier(n_estimators=200, max_depth=5, random_state=42),
        "logistic": LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42, n_jobs=-1),
    }
    if XGBOOST_AVAILABLE:
        models["xgboost"] = XGBClassifier(n_estimators=300, max_depth=6, learning_rate=0.1, 
                                           random_state=42, n_jobs=-1, eval_metric="mlogloss")
    
    results = {}
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    
    for name, model in models.items():
        print(f"\nTraining {name}...")
        
        # Cross-validation
        cv_acc = cross_val_score(model, X, y, cv=cv, scoring='accuracy', n_jobs=-1)
        cv_f1_macro = cross_val_score(model, X, y, cv=cv, scoring='f1_macro', n_jobs=-1)
        cv_f1_weighted = cross_val_score(model, X, y, cv=cv, scoring='f1_weighted', n_jobs=-1)
        
        # Fit on full data
        model.fit(X, y)
        
        # Predictions
        y_pred = model.predict(X)
        acc = accuracy_score(y, y_pred)
        f1_macro = f1_score(y, y_pred, average='macro')
        f1_weighted = f1_score(y, y_pred, average='weighted')
        
        results[name] = {
            "cv_accuracy_mean": float(cv_acc.mean()),
            "cv_accuracy_std": float(cv_acc.std()),
            "cv_f1_macro_mean": float(cv_f1_macro.mean()),
            "cv_f1_macro_std": float(cv_f1_macro.std()),
            "cv_f1_weighted_mean": float(cv_f1_weighted.mean()),
            "cv_f1_weighted_std": float(cv_f1_weighted.std()),
            "train_accuracy": float(acc),
            "train_f1_macro": float(f1_macro),
            "train_f1_weighted": float(f1_weighted),
        }
        
        print(f"  CV Acc: {results[name]['cv_accuracy_mean']:.3f} (+/- {results[name]['cv_accuracy_std']:.3f})")
        print(f"  CV F1-macro: {results[name]['cv_f1_macro_mean']:.3f} (+/- {results[name]['cv_f1_macro_std']:.3f})")
        print(f"  Train Acc: {acc:.3f}, F1-macro: {f1_macro:.3f}")
        
        # Save model
        joblib.dump(model, output_dir / f"disease_{name}.joblib")
    
    # Save results
    with open(output_dir / "disease_training_results.json", "w") as f:
        json.dump(results, f, indent=2)
    
    return results


def main():
    parser = argparse.ArgumentParser(description="Train disease risk models")
    parser.add_argument("--output-dir", default="backend/ml/models", help="Output directory")
    args = parser.parse_args()
    
    output_dir = Path(args.output_dir)
    
    print("=" * 60)
    print("DISEASE RISK MODEL TRAINING")
    print("=" * 60)
    
    results = train_disease_models(output_dir)
    
    print("\n" + "=" * 60)
    print("TRAINING COMPLETED")
    print("=" * 60)
    for name, res in results.items():
        print(f"{name}: CV Acc={res['cv_accuracy_mean']:.3f}, CV F1-macro={res['cv_f1_macro_mean']:.3f}")


if __name__ == "__main__":
    main()