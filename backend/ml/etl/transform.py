#!/usr/bin/env python3
"""
Transform module for Tamil Nadu crop dataset.
Handles feature engineering, encoding, scaling, and ML-ready data preparation.
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path
from typing import Dict, List, Tuple, Optional, Any
from sklearn.preprocessing import StandardScaler, LabelEncoder, OneHotEncoder
from sklearn.impute import SimpleImputer
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
import joblib


# Season mapping for standardization
SEASON_MAPPING = {
    "kharif": "Rainy Season",
    "monsoon": "Rainy Season",
    "rainy season": "Rainy Season",
    "rabi": "Winter",
    "winter": "Winter",
    "zaid": "Summer",
    "hot season": "Summer",
    "summer": "Summer",
    "spring": "Spring",
    "perennial": "Perennial",
}

# Official Tamil Nadu districts (38)
TN_DISTRICTS = [
    "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore",
    "Dharmapuri", "Dindigul", "Erode", "Kallakurichi", "Kanchipuram",
    "Kanniyakumari", "Karur", "Krishnagiri", "Madurai", "Mayiladuthurai",
    "Nagapattinam", "Namakkal", "Nilgiris", "Perambalur", "Pudukkottai",
    "Ramanathapuram", "Ranipet", "Salem", "Sivaganga", "Tenkasi",
    "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
    "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Vellore",
    "Viluppuram", "Virudhunagar"
]

# District centroids (approximate) for lat/lon
DISTRICT_CENTROIDS = {
    "Coimbatore": (11.0168, 76.9558),
    "Erode": (11.3410, 77.7172),
    "Madurai": (9.9252, 78.1198),
    "Salem": (11.6643, 78.1460),
    "Tiruchirappalli": (10.7905, 78.7047),
    # Add more as needed
}


def standardize_season(season: str) -> str:
    """Standardize season names."""
    if pd.isna(season):
        return "Unknown"
    s_lower = str(season).strip().lower()
    return SEASON_MAPPING.get(s_lower, str(season).strip().title())


def standardize_text(val: str) -> str:
    """Standardize text: strip, title case."""
    if pd.isna(val):
        return "Unknown"
    return str(val).strip().title()


def add_latitude_longitude(df: pd.DataFrame) -> pd.DataFrame:
    """Add latitude and longitude based on district centroids."""
    df = df.copy()
    df["latitude"] = df["district"].map(lambda d: DISTRICT_CENTROIDS.get(d, (np.nan, np.nan))[0])
    df["longitude"] = df["district"].map(lambda d: DISTRICT_CENTROIDS.get(d, (np.nan, np.nan))[1])
    return df


def create_features(df: pd.DataFrame) -> pd.DataFrame:
    """Create engineered features."""
    df = df.copy()

    # Total NPK
    df["total_npk"] = df["nitrogen"] + df["phosphorus"] + df["potassium"]

    # NPK ratios
    eps = 1e-6
    df["npk_ratio_n"] = df["nitrogen"] / (df["total_npk"] + eps)
    df["npk_ratio_p"] = df["phosphorus"] / (df["total_npk"] + eps)
    df["npk_ratio_k"] = df["potassium"] / (df["total_npk"] + eps)

    # Nutrient balance score (1 - CV of NPK)
    npk_mean = df[["nitrogen", "phosphorus", "potassium"]].mean(axis=1)
    npk_std = df[["nitrogen", "phosphorus", "potassium"]].std(axis=1)
    df["nutrient_balance_score"] = 1 - (npk_std / (npk_mean + eps))
    df["nutrient_balance_score"] = df["nutrient_balance_score"].clip(0, 1)

    # Rainfall category
    df["rainfall_category"] = pd.cut(
        df["rainfall"],
        bins=[-np.inf, 50, 150, 300, np.inf],
        labels=["Low", "Medium", "High", "Very_High"]
    )

    # Temperature category
    df["temperature_category"] = pd.cut(
        df["temperature"],
        bins=[-np.inf, 15, 25, 35, np.inf],
        labels=["Cool", "Mild", "Warm", "Hot"]
    )

    # Land size category
    df["land_size_category"] = pd.cut(
        df["land_area"],
        bins=[-np.inf, 2, 5, 20, np.inf],
        labels=["Small", "Medium", "Large", "Very_Large"]
    )

    # Soil moisture category
    df["soil_moisture_category"] = pd.cut(
        df["soil_moisture"],
        bins=[-np.inf, 30, 70, np.inf],
        labels=["Dry", "Optimal", "Wet"]
    )

    # Season encoding (ordinal)
    season_order = {"Spring": 1, "Summer": 2, "Rainy Season": 3, "Winter": 4, "Perennial": 5}
    df["season_encoded"] = df["season"].map(season_order).fillna(0).astype(int)

    # THI (Temperature-Humidity Index)
    df["thi_index"] = df["temperature"] - (0.55 - 0.55 * df["humidity"] / 100) * (df["temperature"] - 14.5)

    # Market profitability score
    df["market_profitability_score"] = np.clip(
        (df["expected_yield"] * df["market_price"] * 10) / 100000, 0, 1
    )

    return df


def encode_categorical_features(df: pd.DataFrame, encoders: Optional[Dict] = None) -> Tuple[pd.DataFrame, Dict]:
    """Encode categorical features. If encoders provided, use them; else fit new ones."""
    df = df.copy()

    # Identify categorical columns (original + engineered)
    cat_cols = [
        "crop_category", "season", "district", "soil_type",
        "irrigation_type", "demand_level", "previous_crop",
        "rainfall_category", "temperature_category", "land_size_category", "soil_moisture_category"
    ]
    cat_cols = [c for c in cat_cols if c in df.columns]

    if encoders is None:
        encoders = {}
        for col in cat_cols:
            le = LabelEncoder()
            # Handle unseen values by adding "Unknown" class
            values = df[col].fillna("Unknown").astype(str).unique().tolist()
            if "Unknown" not in values:
                values.append("Unknown")
            le.fit(values)
            df[col] = le.transform(df[col].fillna("Unknown").astype(str))
            encoders[col] = le
    else:
        for col in cat_cols:
            if col in encoders:
                le = encoders[col]
                # Transform with handling for unseen values
                df[col] = df[col].fillna("Unknown").astype(str).apply(
                    lambda x: le.transform([x])[0] if x in le.classes_ else le.transform(["Unknown"])[0]
                )

    return df, encoders


def scale_numeric_features(df: pd.DataFrame, scaler: Optional[StandardScaler] = None,
                          exclude_cols: Optional[List[str]] = None) -> Tuple[pd.DataFrame, StandardScaler]:
    """Scale numeric features using StandardScaler."""
    df = df.copy()

    if exclude_cols is None:
        exclude_cols = []

    # Identify numeric columns (excluding target and already encoded)
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    numeric_cols = [c for c in numeric_cols if c not in exclude_cols]

    if scaler is None:
        scaler = StandardScaler()
        df[numeric_cols] = scaler.fit_transform(df[numeric_cols])
    else:
        df[numeric_cols] = scaler.transform(df[numeric_cols])

    return df, scaler


def prepare_target(df: pd.DataFrame, target_col: str = "crop") -> Tuple[pd.DataFrame, LabelEncoder, np.ndarray]:
    """Prepare target variable with LabelEncoder."""
    df = df.copy()

    if target_col not in df.columns:
        raise ValueError(f"Target column '{target_col}' not found")

    le = LabelEncoder()
    y = le.fit_transform(df[target_col].astype(str))
    df["target_encoded"] = y

    return df, le, y


def drop_unused_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Drop columns not needed for ML."""
    drop_cols = [
        "crop_name", "recommended_crop", "recommendation_label",  # Target aliases
        "crop",  # Original target column (string labels)
        "village",  # Too many unique values, not useful
        "state",    # Constant (Tamil Nadu)
    ]
    drop_cols = [c for c in drop_cols if c in df.columns]
    return df.drop(columns=drop_cols)


def full_transform_pipeline(df: pd.DataFrame,
                           encoders: Optional[Dict] = None,
                           scaler: Optional[StandardScaler] = None,
                           target_col: str = "crop") -> Tuple[pd.DataFrame, Dict, StandardScaler, LabelEncoder, np.ndarray]:
    """
    Complete transformation pipeline:
    1. Standardize column names and values
    2. Add lat/lon
    3. Create features
    4. Encode categorical
    5. Prepare target
    6. Scale numeric
    """
    df = df.copy()

    # 1. Standardize column names to lowercase snake_case
    df.columns = [c.lower().strip().replace(" ", "_") for c in df.columns]

    # 2. Ensure target column exists
    if target_col not in df.columns and "crop_name" in df.columns:
        df[target_col] = df["crop_name"]
    if "recommendation_label" not in df.columns and "recommended_crop" in df.columns:
        df["recommendation_label"] = df["recommended_crop"]

    # 3. Standardize text columns
    text_cols = ["crop_name", "crop_category", "season", "district",
                 "soil_type", "irrigation_type", "demand_level", "previous_crop"]
    for col in text_cols:
        if col in df.columns:
            df[col] = df[col].apply(standardize_text)

    # 4. Standardize season
    if "season" in df.columns:
        df["season"] = df["season"].apply(standardize_season)

    # 5. Add latitude/longitude
    df = add_latitude_longitude(df)

    # 6. Create engineered features
    df = create_features(df)

    # 7. Encode categorical features
    df, encoders = encode_categorical_features(df, encoders)

    # 8. Prepare target BEFORE scaling (to get label encoder)
    df, label_encoder, y = prepare_target(df, target_col)

    # 9. Drop unused columns (including original target column)
    df = drop_unused_columns(df)

    # 10. Scale numeric features (exclude target_encoded)
    exclude_from_scaling = ["target_encoded"] + [c for c in df.columns if "encoded" in c.lower()]
    df, scaler = scale_numeric_features(df, scaler, exclude_cols=exclude_from_scaling)

    return df, encoders, scaler, label_encoder, y


def split_data(df: pd.DataFrame, target_col: str = "target_encoded",
               test_size: float = 0.15, val_size: float = 0.15,
               random_state: int = 42) -> Tuple:
    """Split data into train/val/test with stratification.

    Handles classes with very few samples by using a custom approach:
    - Classes with 1 sample: training only
    - Classes with 2 samples: 1 train, 1 test (or train+val)
    - Classes with >=3 samples: normal stratified split

    Uses iterative stratification to ensure each split has minimum samples per class.
    """
    from sklearn.model_selection import train_test_split
    import warnings

    X = df.drop(columns=[target_col])
    y = df[target_col]

    # Get class counts
    class_counts = y.value_counts()
    n_classes = len(class_counts)

    # Identify classes with too few samples for full stratification
    # Need at least 3 samples per class for train/val/test (1 each)
    min_for_full_stratify = 3
    small_classes = class_counts[class_counts < min_for_full_stratify].index.tolist()

    if small_classes:
        warnings.warn(
            f"Classes with < {min_for_full_stratify} samples cannot be fully stratified: "
            f"{small_classes}. These will be placed in training set only."
        )

    # Separate small classes (put all in training)
    if small_classes:
        small_mask = y.isin(small_classes)
        X_small = X[small_mask]
        y_small = y[small_mask]
        X_main = X[~small_mask]
        y_main = y[~small_mask]
    else:
        X_small = pd.DataFrame(columns=X.columns)
        y_small = pd.Series(dtype=y.dtype)
        X_main = X
        y_main = y

    # Split main data with stratification
    if len(y_main) > 0:
        main_class_counts = y_main.value_counts()
        n_main_classes = len(main_class_counts)

        # Ensure test_size provides at least 1 sample per class in test
        min_test_samples = max(int(len(X_main) * test_size), n_main_classes)
        actual_test_size = min(min_test_samples / len(X_main), 0.5)  # Cap at 50%

        if actual_test_size > test_size:
            warnings.warn(
                f"test_size adjusted from {test_size:.2f} to {actual_test_size:.2f} "
                f"for stratification ({n_main_classes} classes in main split)."
            )

        # First split: train+val vs test
        X_temp, X_test, y_temp, y_test = train_test_split(
            X_main, y_main, test_size=actual_test_size,
            random_state=random_state, stratify=y_main
        )

        # For val split, ensure we have enough samples per class
        val_class_counts = y_temp.value_counts()
        min_val_samples = max(int(len(X_temp) * val_size), len(val_class_counts))
        actual_val_size = min(min_val_samples / len(X_temp), 0.5)

        if actual_val_size > val_size:
            warnings.warn(
                f"val_size adjusted from {val_size:.2f} to {actual_val_size:.2f} "
                f"for stratification."
            )

        # Second split: train vs val
        X_train, X_val, y_train, y_val = train_test_split(
            X_temp, y_temp, test_size=actual_val_size,
            random_state=random_state, stratify=y_temp
        )
    else:
        # No main data to split
        X_train = X_main.iloc[:0]
        y_train = y_main.iloc[:0]
        X_val = X_main.iloc[:0]
        y_val = y_main.iloc[:0]
        X_test = X_main.iloc[:0]
        y_test = y_main.iloc[:0]

    # Add small class samples to training set
    if len(X_small) > 0:
        X_train = pd.concat([X_train, X_small], ignore_index=True)
        y_train = pd.concat([y_train, y_small], ignore_index=True)

    return X_train, X_val, X_test, y_train, y_val, y_test


def save_preprocessor(encoders: Dict, scaler: StandardScaler, label_encoder: LabelEncoder,
                     feature_names: List[str], output_dir: Path) -> None:
    """Save fitted preprocessor components."""
    output_dir.mkdir(parents=True, exist_ok=True)

    joblib.dump(encoders, output_dir / "encoders.joblib")
    joblib.dump(scaler, output_dir / "scaler.joblib")
    joblib.dump(label_encoder, output_dir / "label_encoder.joblib")

    # Save feature names and metadata
    metadata = {
        "feature_names": feature_names,
        "target_classes": label_encoder.classes_.tolist(),
        "n_features": len(feature_names),
        "n_classes": len(label_encoder.classes_),
    }
    with open(output_dir / "preprocessor_metadata.json", "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"Preprocessor saved to: {output_dir}")


def load_preprocessor(input_dir: Path) -> Tuple[Dict, StandardScaler, LabelEncoder, List[str]]:
    """Load fitted preprocessor components."""
    encoders = joblib.load(input_dir / "encoders.joblib")
    scaler = joblib.load(input_dir / "scaler.joblib")
    label_encoder = joblib.load(input_dir / "label_encoder.joblib")

    with open(input_dir / "preprocessor_metadata.json") as f:
        metadata = json.load(f)

    return encoders, scaler, label_encoder, metadata["feature_names"]


def save_feature_mapping(encoders: Dict, label_encoder: LabelEncoder,
                        feature_names: List[str], output_path: Path) -> None:
    """Save feature mapping documentation."""
    mapping = {
        "target_encoding": {str(cls): int(idx) for idx, cls in enumerate(label_encoder.classes_)},
        "categorical_encodings": {
            col: {str(cls): int(idx) for idx, cls in enumerate(le.classes_)}
            for col, le in encoders.items()
        },
        "feature_names": feature_names,
        "numeric_features": [f for f in feature_names if f not in encoders],
        "categorical_features": list(encoders.keys()),
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w") as f:
        json.dump(mapping, f, indent=2, default=str)
    print(f"Feature mapping saved: {output_path}")


if __name__ == "__main__":
    # Test with current dataset
    df = pd.read_csv("backend/ml/data/processed/tamil_nadu_filtered_dataset.csv")
    df = df.rename(columns={"crop_name": "crop", "recommended_crop": "recommendation_label"})

    print("Running full transform pipeline...")
    df_transformed, encoders, scaler, label_encoder, y = full_transform_pipeline(df)

    print(f"\nTransformed shape: {df_transformed.shape}")
    print(f"Features: {list(df_transformed.columns)}")
    print(f"Target classes: {label_encoder.classes_}")
    print(f"Encoded target shape: {y.shape}")

    # Split data
    X_train, X_val, X_test, y_train, y_val, y_test = split_data(df_transformed)
    print(f"\nTrain: {X_train.shape}, Val: {X_val.shape}, Test: {X_test.shape}")

    # Save preprocessor
    save_preprocessor(encoders, scaler, label_encoder,
                     [c for c in df_transformed.columns if c != "target_encoded"],
                     Path("backend/ml/data/models"))

    # Save feature mapping
    save_feature_mapping(encoders, label_encoder,
                        [c for c in df_transformed.columns if c != "target_encoded"],
                        Path("backend/ml/data/reports/feature_mapping.json"))
