"""Data transformation module for crop recommendation ETL pipeline."""

import os
import sys
import logging
import numpy as np
import pandas as pd
from typing import List, Dict, Tuple, Optional, Any

# Import from existing ML pipeline
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')))
from ml.pipelines.preprocess import (
    clean_raw_data as ml_clean_raw_data,
    AgriFeatureEngineer,
    COLUMN_MAPPING as ML_COLUMN_MAPPING,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Extended column mapping for crop recommendation datasets
COLUMN_MAPPING = {
    **ML_COLUMN_MAPPING,
    'crop_name': 'crop',
    'crop_id': 'crop',
    'target_crop': 'crop',
    'recommended_crop': 'crop',
    'crop_category': 'category',
    'season_name': 'season',
    'state_name': 'state',
    'district_name': 'district',
    'village_name': 'village',
    'soil_type': 'soil_type',
    'ph': 'soil_ph',
    'soil_ph': 'soil_ph',
    'n': 'nitrogen',
    'nitrogen': 'nitrogen',
    'n_level_mg_kg': 'nitrogen',
    'p': 'phosphorus',
    'phosphorus': 'phosphorus',
    'p_level_mg_kg': 'phosphorus',
    'k': 'potassium',
    'potassium': 'potassium',
    'k_level_mg_kg': 'potassium',
    'organic_carbon': 'organic_carbon',
    'organic_carbon_pct': 'organic_carbon',
    'electrical_conductivity': 'electrical_conductivity',
    'ec': 'electrical_conductivity',
    'soil_moisture': 'soil_moisture',
    'soil_moisture_percent': 'soil_moisture',
    'moisture': 'soil_moisture',
    'temperature': 'temperature',
    'air_temperature_c': 'temperature',
    'air_temp_c': 'temperature',
    'humidity': 'humidity',
    'relative_humidity_percent': 'humidity',
    'rainfall': 'rainfall',
    'rainfall_mm': 'rainfall',
    'rainfall_mm_last_24h': 'rainfall',
    'irrigation_type': 'irrigation_type',
    'irrigation': 'irrigation_type',
    'land_area': 'land_area',
    'area_acres': 'land_area',
    'previous_crop': 'previous_crop',
    'prev_crop': 'previous_crop',
    'sowing_month': 'sowing_month',
    'harvest_month': 'harvest_month',
    'expected_yield': 'expected_yield',
    'yield': 'expected_yield',
    'yield_t_per_acre': 'expected_yield',
    'market_price': 'market_price',
    'price_per_quintal': 'market_price',
    'demand_level': 'demand_level',
    'market_demand': 'demand_level',
}

# Crop name normalization aliases
CROP_ALIASES = {
    "rice": "Rice", "paddy": "Rice", "paddy rice": "Rice",
    "wheat": "Wheat", "maize": "Maize", "corn": "Maize",
    "sorghum": "Sorghum", "jowar": "Sorghum",
    "pearl_millet": "Pearl Millet", "bajra": "Pearl Millet",
    "finger_millet": "Finger Millet", "ragi": "Finger Millet",
    "barley": "Barley", "jau": "Barley",
    "chickpea": "Chickpea", "chana": "Chickpea", "gram": "Chickpea",
    "pigeonpea": "Pigeonpea", "arhar": "Pigeonpea", "tur": "Pigeonpea",
    "mung_bean": "Green Gram", "moong": "Green Gram", "green gram": "Green Gram",
    "black_gram": "Black Gram", "urad": "Black Gram",
    "lentil": "Lentil", "masoor": "Lentil",
    "soybean": "Soybean",
    "cowpea": "Cowpea", "lobia": "Cowpea",
    "horse_gram": "Horse Gram", "kulthi": "Horse Gram",
    "groundnut": "Groundnut", "peanut": "Groundnut",
    "mustard": "Mustard", "sarson": "Mustard",
    "sunflower": "Sunflower",
    "sesame": "Sesame", "til": "Sesame",
    "tomato": "Tomato",
    "potato": "Potato",
    "onion": "Onion",
    "brinjal": "Brinjal", "eggplant": "Brinjal",
    "okra": "Okra", "lady finger": "Okra", "ladies finger": "Okra",
    "cabbage": "Cabbage",
    "cauliflower": "Cauliflower",
    "spinach": "Spinach", "palak": "Spinach",
    "carrot": "Carrot",
    "beans": "French Beans", "french beans": "French Beans",
    "cucumber": "Cucumber", "kheera": "Cucumber",
    "pumpkin": "Pumpkin", "kaddu": "Pumpkin",
    "bitter_gourd": "Bitter Gourd", "karela": "Bitter Gourd",
    "bottle_gourd": "Bottle Gourd", "lauki": "Bottle Gourd",
    "radish": "Radish", "mooli": "Radish",
    "amaranth": "Amaranth", "chaulai": "Amaranth",
    "mango": "Mango",
    "banana": "Banana",
    "guava": "Guava",
    "papaya": "Papaya",
    "orange": "Orange", "citrus": "Orange",
    "lemon": "Lemon",
    "pomegranate": "Pomegranate",
    "apple": "Apple",
    "watermelon": "Watermelon", "tarbooz": "Watermelon",
    "muskmelon": "Muskmelon", "kharbooja": "Muskmelon",
    "grapes": "Grapes", "angoor": "Grapes",
    "pineapple": "Pineapple", "ananas": "Pineapple",
    "sapota": "Sapota", "chikoo": "Sapota",
    "sugarcane": "Sugarcane",
    "cotton": "Cotton",
    "coconut": "Coconut", "nariyal": "Coconut",
    "chilli": "Chilli", "chili": "Chilli",
    "turmeric": "Turmeric", "haldi": "Turmeric",
    "ginger": "Ginger", "adrak": "Ginger",
    "coriander": "Coriander", "dhania": "Coriander",
    "black_pepper": "Black Pepper", "pepper": "Black Pepper", "kali mirch": "Black Pepper",
    "cardamom": "Cardamom", "elaichi": "Cardamom",
}

# Season normalization
SEASON_NORMALIZE = {
    "kharif": "Rainy Season", "monsoon": "Rainy Season", "rainy": "Rainy Season",
    "rabi": "Winter", "winter": "Winter",
    "zaid": "Summer", "summer": "Summer",
    "spring": "Spring",
    "perennial": "Perennial",
}

VALID_SEASONS = ["Rainy Season", "Winter", "Summer", "Spring", "Perennial"]
VALID_SOIL_TYPES = ["alluvial", "black", "red", "laterite", "sandy", "loamy", "clay", "sandy_loam", "clay_loam"]
VALID_DEMAND_LEVELS = ["high", "medium", "low"]
VALID_IRRIGATION_TYPES = ["drip", "sprinkler", "flood", "rainfed", "furrow"]


def clean_raw_data(df: pd.DataFrame, drop_duplicates: bool = True) -> pd.DataFrame:
    """
    Clean raw dataframe using the ML pipeline's clean_raw_data.

    Parameters
    ----------
    df : pd.DataFrame
        Input DataFrame
    drop_duplicates : bool, optional
        Whether to drop duplicate rows, by default True

    Returns
    -------
    pd.DataFrame
        Cleaned DataFrame
    """
    return ml_clean_raw_data(df, drop_duplicates=drop_duplicates)


def validate_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    Validate data and flag invalid rows.

    Parameters
    ----------
    df : pd.DataFrame
        Input DataFrame

    Returns
    -------
    pd.DataFrame
        DataFrame with added 'data_quality_flag' column
    """
    df_val = df.copy()
    flags = []

    # Check numeric ranges
    if 'soil_ph' in df_val.columns:
        invalid_ph = (df_val['soil_ph'] < 0) | (df_val['soil_ph'] > 14)
        if invalid_ph.any():
            flags.append(f"Invalid pH: {invalid_ph.sum()} rows")

    if 'rainfall' in df_val.columns:
        invalid_rain = df_val['rainfall'] < 0
        if invalid_rain.any():
            flags.append(f"Negative rainfall: {invalid_rain.sum()} rows")

    if 'nitrogen' in df_val.columns:
        invalid_n = df_val['nitrogen'] < 0
        if invalid_n.any():
            flags.append(f"Negative nitrogen: {invalid_n.sum()} rows")

    if 'phosphorus' in df_val.columns:
        invalid_p = df_val['phosphorus'] < 0
        if invalid_p.any():
            flags.append(f"Negative phosphorus: {invalid_p.sum()} rows")

    if 'potassium' in df_val.columns:
        invalid_k = df_val['potassium'] < 0
        if invalid_k.any():
            flags.append(f"Negative potassium: {invalid_k.sum()} rows")

    if 'soil_moisture' in df_val.columns:
        invalid_moist = (df_val['soil_moisture'] < 0) | (df_val['soil_moisture'] > 100)
        if invalid_moist.any():
            flags.append(f"Invalid soil moisture: {invalid_moist.sum()} rows")

    if 'temperature' in df_val.columns:
        invalid_temp = (df_val['temperature'] < -10) | (df_val['temperature'] > 60)
        if invalid_temp.any():
            flags.append(f"Invalid temperature: {invalid_temp.sum()} rows")

    if 'humidity' in df_val.columns:
        invalid_hum = (df_val['humidity'] < 0) | (df_val['humidity'] > 100)
        if invalid_hum.any():
            flags.append(f"Invalid humidity: {invalid_hum.sum()} rows")

    if 'land_area' in df_val.columns:
        invalid_area = df_val['land_area'] <= 0
        if invalid_area.any():
            flags.append(f"Invalid land area: {invalid_area.sum()} rows")

    # Validate categorical values
    if 'season' in df_val.columns:
        invalid_season = ~df_val['season'].str.lower().isin([s.lower() for s in VALID_SEASONS])
        if invalid_season.any():
            flags.append(f"Invalid season: {invalid_season.sum()} rows")

    if 'soil_type' in df_val.columns:
        invalid_soil = ~df_val['soil_type'].str.lower().isin(VALID_SOIL_TYPES)
        if invalid_soil.any():
            flags.append(f"Invalid soil type: {invalid_soil.sum()} rows")

    if 'demand_level' in df_val.columns:
        invalid_demand = ~df_val['demand_level'].str.lower().isin(VALID_DEMAND_LEVELS)
        if invalid_demand.any():
            flags.append(f"Invalid demand level: {invalid_demand.sum()} rows")

    if 'irrigation_type' in df_val.columns:
        invalid_irrig = ~df_val['irrigation_type'].str.lower().isin(VALID_IRRIGATION_TYPES)
        if invalid_irrig.any():
            flags.append(f"Invalid irrigation type: {invalid_irrig.sum()} rows")

    # Create flag column
    df_val['data_quality_flag'] = ''
    if flags:
        df_val['data_quality_flag'] = '; '.join(flags)
        logger.warning(f"Data quality issues found: {flags}")
    else:
        logger.info("Data validation passed - no issues found")

    return df_val


def normalize_crop_names(df: pd.DataFrame) -> pd.DataFrame:
    """
    Normalize crop names using aliases mapping.

    Parameters
    ----------
    df : pd.DataFrame
        Input DataFrame

    Returns
    -------
    pd.DataFrame
        DataFrame with normalized crop names
    """
    df_norm = df.copy()

    if 'crop' not in df_norm.columns:
        logger.warning("No 'crop' column found, skipping crop name normalization")
        return df_norm

    original_crops = df_norm['crop'].nunique()
    df_norm['crop'] = df_norm['crop'].astype(str).str.strip().str.lower()
    df_norm['crop'] = df_norm['crop'].map(CROP_ALIASES).fillna(df_norm['crop'].str.title())
    normalized_crops = df_norm['crop'].nunique()

    logger.info(f"Crop names normalized: {original_crops} -> {normalized_crops} unique crops")
    return df_norm


def normalize_seasons(df: pd.DataFrame) -> pd.DataFrame:
    """
    Normalize season names to standard values.

    Parameters
    ----------
    df : pd.DataFrame
        Input DataFrame

    Returns
    -------
    pd.DataFrame
        DataFrame with normalized season names
    """
    df_norm = df.copy()

    if 'season' not in df_norm.columns:
        logger.warning("No 'season' column found, skipping season normalization")
        return df_norm

    df_norm['season'] = df_norm['season'].astype(str).str.strip().str.lower()
    df_norm['season'] = df_norm['season'].map(SEASON_NORMALIZE).fillna(
        df_norm['season'].str.title()
    )

    # Ensure only valid seasons
    df_norm['season'] = df_norm['season'].apply(
        lambda x: x if x in VALID_SEASONS else "Rainy Season"
    )

    logger.info(f"Seasons normalized: {df_norm['season'].value_counts().to_dict()}")
    return df_norm


def feature_engineering(df: pd.DataFrame) -> pd.DataFrame:
    """
    Apply feature engineering using the ML pipeline's AgriFeatureEngineer
    plus additional derived features.

    Parameters
    ----------
    df : pd.DataFrame
        Input DataFrame

    Returns
    -------
    pd.DataFrame
        DataFrame with engineered features
    """
    df_eng = df.copy()

    # Use existing AgriFeatureEngineer for NPK ratios, THI, rainfall bins
    engineer = AgriFeatureEngineer(
        add_npk_ratios=True,
        add_thi=True,
        add_rainfall_bins=True
    )
    df_eng = engineer.transform(df_eng)

    # Additional derived features
    eps = 1e-5

    # Nutrient balance score (normalized NPK sum)
    if all(c in df_eng.columns for c in ['nitrogen', 'phosphorus', 'potassium']):
        n = pd.to_numeric(df_eng['nitrogen'], errors='coerce').fillna(0)
        p = pd.to_numeric(df_eng['phosphorus'], errors='coerce').fillna(0)
        k = pd.to_numeric(df_eng['potassium'], errors='coerce').fillna(0)
        npk_total = n + p + k
        df_eng['nutrient_balance_score'] = np.clip(npk_total / 300.0, 0, 1)

    # Temperature category
    if 'temperature' in df_eng.columns:
        temp = pd.to_numeric(df_eng['temperature'], errors='coerce').fillna(25)
        df_eng['temperature_category'] = pd.cut(
            temp,
            bins=[-np.inf, 15, 25, 35, np.inf],
            labels=['Cool', 'Mild', 'Warm', 'Hot']
        ).astype(str)

    # Land size category
    if 'land_area' in df_eng.columns:
        area = pd.to_numeric(df_eng['land_area'], errors='coerce').fillna(1)
        df_eng['land_size_category'] = pd.cut(
            area,
            bins=[-np.inf, 2, 5, 20, np.inf],
            labels=['Small', 'Medium', 'Large', 'Very_Large']
        ).astype(str)

    # Season suitability score
    if 'season' in df_eng.columns and 'crop' in df_eng.columns:
        # Load crop seasons from config
        try:
            from shared.config.crop_data import CROPS
            crop_seasons = {v['name']: v['season'] for v in CROPS.values()}
            df_eng['season_suitability_score'] = df_eng.apply(
                lambda row: 1.0 if crop_seasons.get(row['crop'], '') == row['season'] else 0.3,
                axis=1
            )
        except ImportError:
            logger.warning("Could not load crop seasons for suitability scoring")

    # Market profitability score
    if all(c in df_eng.columns for c in ['expected_yield', 'market_price']):
        yield_val = pd.to_numeric(df_eng['expected_yield'], errors='coerce').fillna(1)
        price = pd.to_numeric(df_eng['market_price'], errors='coerce').fillna(1000)
        # Revenue per acre = yield (t/acre) * price (per quintal) * 10
        revenue = yield_val * price * 10
        df_eng['market_profitability_score'] = np.clip(revenue / 100000.0, 0, 1)

    logger.info(f"Feature engineering completed. New columns: {[c for c in df_eng.columns if c not in df.columns]}")
    return df_eng


def prepare_features(
    df: pd.DataFrame,
    target_col: str = 'crop',
    drop_cols: Optional[List[str]] = None
) -> Tuple[pd.DataFrame, pd.Series]:
    """
    Separate features (X) and target (y).

    Parameters
    ----------
    df : pd.DataFrame
        Input DataFrame
    target_col : str, optional
        Target column name, by default 'crop'
    drop_cols : List[str], optional
        Additional columns to drop

    Returns
    -------
    Tuple[pd.DataFrame, pd.Series]
        Features X and target y
    """
    if target_col not in df.columns:
        raise KeyError(f"Target column '{target_col}' not found. Available: {list(df.columns)}")

    if drop_cols is None:
        drop_cols = [
            'farm_id', 'timestamp', 'recommendation_score', 'suitability_score',
            'yield_prediction_t_per_acre', 'soil_health_index', 'water_stress_index',
            'disease_risk_index', 'data_quality_flag'
        ]

    y = df[target_col].astype(str)
    cols_to_drop = [target_col] + [c for c in drop_cols if c in df.columns]
    X = df.drop(columns=cols_to_drop)

    logger.info(f"Prepared features: X shape={X.shape}, y shape={y.shape}")
    return X, y


def stratified_split(
    X: Union[pd.DataFrame, np.ndarray],
    y: Union[pd.Series, np.ndarray],
    test_size: float = 0.15,
    val_size: float = 0.15,
    random_state: int = 42
) -> Tuple:
    """
    Perform stratified Train/Validation/Test split.

    Parameters
    ----------
    X : Features
    y : Target
    test_size : Proportion for test split
    val_size : Proportion for validation split
    random_state : Random seed

    Returns
    -------
    Tuple: (X_train, X_val, X_test, y_train, y_val, y_test)
    """
    from sklearn.model_selection import train_test_split

    # First split out Test set
    X_temp, X_test, y_temp, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )

    # Adjust val_size relative to remaining
    relative_val_size = val_size / (1.0 - test_size)

    X_train, X_val, y_train, y_val = train_test_split(
        X_temp, y_temp, test_size=relative_val_size,
        random_state=random_state, stratify=y_temp
    )

    logger.info(f"Data split: Train={len(X_train)}, Val={len(X_val)}, Test={len(X_test)}")
    return X_train, X_val, X_test, y_train, y_val, y_test


def get_preprocessing_pipeline(
    X: pd.DataFrame,
    scaler_type: str = 'standard'
):
    """
    Build and return a fitted preprocessing pipeline.

    Parameters
    ----------
    X : pd.DataFrame
        Training features
    scaler_type : str
        'standard' or 'minmax'

    Returns
    -------
    tuple: (fitted_pipeline, label_encoder, numeric_features, categorical_features, feature_names_out)
    """
    from sklearn.compose import ColumnTransformer
    from sklearn.impute import SimpleImputer
    from sklearn.preprocessing import StandardScaler, MinMaxScaler, OneHotEncoder, LabelEncoder
    from sklearn.pipeline import Pipeline

    # Identify feature types
    numeric_features = list(X.select_dtypes(include=['int64', 'float64', 'int32', 'float32']).columns)
    categorical_features = list(X.select_dtypes(include=['object', 'string', 'category']).columns)

    logger.info(f"Numeric features ({len(numeric_features)}): {numeric_features}")
    logger.info(f"Categorical features ({len(categorical_features)}): {categorical_features}")

    # Select scaler
    scaler = StandardScaler() if scaler_type == 'standard' else MinMaxScaler()

    # Numeric pipeline
    numeric_transformer = Pipeline([
        ('imputer', SimpleImputer(strategy='median')),
        ('scaler', scaler)
    ])

    # Categorical pipeline
    categorical_transformer = Pipeline([
        ('imputer', SimpleImputer(strategy='most_frequent')),
        ('onehot', OneHotEncoder(handle_unknown='ignore', sparse_output=False))
    ])

    # ColumnTransformer
    preprocessor = ColumnTransformer(
        transformers=[
            ('num', numeric_transformer, numeric_features),
            ('cat', categorical_transformer, categorical_features)
        ],
        remainder='drop'
    )

    return preprocessor, numeric_features, categorical_features