"""AgriOrchard AI - Data Preprocessing Pipeline Script

Cleans, feature-engineers, scales/encodes, and splits the raw crop
recommendation dataset into ready-to-use artifacts:

Outputs (data/crop_recommendation/processed/):
1. ai_iot_agri_dataset_processed.csv - cleaned + engineered full dataset
2. X_train.csv / X_val.csv / X_test.csv - engineered feature splits (pre-scaler)
3. y_train.csv / y_val.csv / y_test.csv - crop label splits

Model artifacts:
- ml/models/preprocessor.pkl  (+ synced to backend/models/)
- ml/models/label_encoder.pkl (+ synced to backend/models/)

Usage:
    python scripts/preprocess_data.py [--data_path PATH] [--seed N]
"""

import os
import sys
import shutil
import argparse

import numpy as np
import pandas as pd

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, PROJECT_ROOT)

from ml.pipelines.preprocess import (
    clean_raw_data,
    AgriCropPreprocessor,
    AgriFeatureEngineer,
    prepare_train_val_test_splits,
)

# Columns that carry no predictive signal for crop classification
NON_PREDICTIVE_COLS = [
    "farm_id",
    "timestamp",
    "fertilizer_type",  # 85% missing
]

# Columns that are near-proxies of the target (label leakage)
LEAKAGE_COLS = [
    "suitability_score",
    "recommendation_score",
    "yield_prediction_t_per_acre",
    "soil_health_index",
    "water_stress_index",
    "disease_risk_index",
]

TARGET_COL = "crop"


def build_output_paths():
    processed_dir = os.path.join(PROJECT_ROOT, "data", "crop_recommendation", "processed")
    os.makedirs(processed_dir, exist_ok=True)
    return processed_dir


def report_missing(df: pd.DataFrame, label: str):
    missing = df.isnull().sum()
    total = len(df)
    if missing.sum() == 0:
        print(f"[{label}] missing values: 0")
        return
    for col in missing[missing > 0].index:
        print(f"[{label}] missing {col}: {missing[col]} ({missing[col] / total:.2%})")


def main(data_path: str, seed: int):
    np.random.seed(seed)

    print("=" * 60)
    print("AgriOrchard AI - Data Preprocessing Pipeline")
    print("=" * 60)

    # 1. Load
    raw = pd.read_csv(data_path)
    print(f"\nLoaded dataset: {raw.shape[0]} rows x {raw.shape[1]} cols")
    report_missing(raw, "raw")

    # 2. Clean
    cleaned = clean_raw_data(raw, drop_duplicates=True)
    print(f"\nAfter cleaning: {cleaned.shape[0]} rows x {cleaned.shape[1]} cols")

    # 3. Drop non-predictive + leakage columns
    drop_cols = [c for c in NON_PREDICTIVE_COLS + LEAKAGE_COLS if c in cleaned.columns]
    cleaned = cleaned.drop(columns=drop_cols)
    print(f"Dropped {len(drop_cols)} columns: {drop_cols}")

    # 4. Feature engineering (human-readable, pre-scaler)
    engineer = AgriFeatureEngineer()
    engineered = engineer.transform(cleaned)

    y = engineered[TARGET_COL].astype(str)
    X = engineered.drop(columns=[TARGET_COL])

    print(f"\nFeature matrix: {X.shape[0]} rows x {X.shape[1]} cols (target: '{TARGET_COL}')")
    print(f"Numeric features: {len(X.select_dtypes(include=['int64', 'float64', 'int32', 'float32']).columns)}")
    print(f"Categorical features: {len(X.select_dtypes(include=['object', 'string', 'category']).columns)}")

    # 5. Stratified 70/15/15 split on engineered (pre-scaler) data
    X_train, X_val, X_test, y_train, y_val, y_test = prepare_train_val_test_splits(
        X, y, test_size=0.15, val_size=0.15, random_state=seed
    )

    # 6. Fit preprocessor on train split only (avoids leakage)
    preprocessor = AgriCropPreprocessor(scaler_type="standard")
    preprocessor.fit_transform(X_train, y_train)
    print(f"\nPreprocessor fitted on train split with {len(preprocessor.feature_names_out)} features.")

    # 7. Save processed dataset + splits
    processed_dir = build_output_paths()

    full = engineered.copy()
    full["crop_code"] = preprocessor.label_encoder.transform(y)
    full_path = os.path.join(processed_dir, "ai_iot_agri_dataset_processed.csv")
    full.to_csv(full_path, index=False)
    print(f"\nSaved processed dataset: {full_path}")

    split_files = {
        "X_train": X_train, "X_val": X_val, "X_test": X_test,
        "y_train": y_train, "y_val": y_val, "y_test": y_test,
    }
    for name, df in split_files.items():
        out_path = os.path.join(processed_dir, f"{name}.csv")
        if name.startswith("y"):
            df = pd.DataFrame({TARGET_COL: df})
        df.to_csv(out_path, index=False)
        print(f"Saved split: {out_path} ({len(df)} rows)")

    # 8. Save model artifacts (ml/models + sync to backend/models)
    ml_models_dir = os.path.join(PROJECT_ROOT, "ml", "models")
    backend_models_dir = os.path.join(PROJECT_ROOT, "backend", "models")
    os.makedirs(ml_models_dir, exist_ok=True)
    os.makedirs(backend_models_dir, exist_ok=True)

    preproc_path = os.path.join(ml_models_dir, "preprocessor.pkl")
    label_path = os.path.join(ml_models_dir, "label_encoder.pkl")
    preprocessor.save(preproc_path, label_path)
    for dest in [backend_models_dir]:
        shutil.copy2(preproc_path, os.path.join(dest, "preprocessor.pkl"))
        shutil.copy2(label_path, os.path.join(dest, "label_encoder.pkl"))
    print(f"Synced preprocessor + label encoder to {backend_models_dir}")

    # 9. Summary report
    print("\n" + "=" * 60)
    print("Preprocessing Report")
    print("=" * 60)
    print(f"Raw rows:            {len(raw)}")
    print(f"Final rows:          {len(engineered)}")
    print(f"Numeric features:    {len(preprocessor.numeric_features)}")
    print(f"Categorical features:{len(preprocessor.categorical_features)}")
    print(f"Total model features:{len(preprocessor.feature_names_out)}")
    print(f"Crop classes:        {len(preprocessor.label_encoder.classes_)}")
    print("\nTarget distribution:")
    for cls, count in y.value_counts().items():
        print(f"  {cls:14s} {count:6d} ({count / len(y):6.2%})")
    print("\nPreprocessing completed successfully!")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AgriOrchard AI data preprocessing pipeline")
    parser.add_argument(
        "--data_path",
        type=str,
        default=os.path.join(PROJECT_ROOT, "data", "crop_recommendation", "ai_iot_agri_dataset.csv"),
        help="Path to raw dataset CSV",
    )
    parser.add_argument("--seed", type=int, default=42, help="Random seed for reproducibility")
    args = parser.parse_args()
    main(data_path=args.data_path, seed=args.seed)
