"""
AgriOrchard AI - Data Preprocessing & Pipeline Module

This module provides a reusable end-to-end data preprocessing pipeline for
ingesting crop, soil, and climate datasets, performing feature engineering,
encoding categorical variables, scaling numeric features, and splitting data
for model training and evaluation.
"""

import os
from typing import Tuple, List, Dict, Optional, Union
import numpy as np
import pandas as pd
import joblib
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, MinMaxScaler, OneHotEncoder, LabelEncoder
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split


# Standard column mappings to normalize arbitrary dataset column names
COLUMN_MAPPING = {
    'best_crop': 'crop',
    'recommended_crop': 'crop',
    'target_crop': 'crop',
    'n': 'n_level_mg_kg',
    'n_level': 'n_level_mg_kg',
    'p': 'p_level_mg_kg',
    'p_level': 'p_level_mg_kg',
    'k': 'k_level_mg_kg',
    'k_level': 'k_level_mg_kg',
    'ph': 'soil_ph',
    'ph_level': 'soil_ph',
    'ec': 'soil_ec_dS_per_m',
    'moisture': 'soil_moisture_percent',
    'temperature': 'air_temperature_c',
    'temp': 'air_temperature_c',
    'humidity': 'relative_humidity_percent',
    'rainfall': 'rainfall_mm_last_24h',
    'yield': 'yield_prediction_t_per_acre',
    'expected_yield': 'yield_prediction_t_per_acre',
}


def load_dataset(file_path: str) -> pd.DataFrame:
    """
    Loads raw dataset from CSV or Excel file into a pandas DataFrame.
    
    Parameters
    ----------
    file_path : str
        Path to the dataset (.csv, .xlsx, .xls)
        
    Returns
    -------
    pd.DataFrame
        Loaded raw DataFrame
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"Dataset file not found at: {file_path}")
        
    ext = os.path.splitext(file_path)[1].lower()
    if ext == '.csv':
        df = pd.read_csv(file_path)
    elif ext in ['.xlsx', '.xls']:
        df = pd.read_excel(file_path)
    else:
        raise ValueError(f"Unsupported file format '{ext}'. Expected .csv, .xlsx, or .xls.")
        
    print(f"Successfully loaded dataset from '{file_path}' with shape: {df.shape}")
    return df


def clean_raw_data(df: pd.DataFrame, drop_duplicates: bool = True) -> pd.DataFrame:
    """
    Cleans raw dataframe:
    - Standardizes column headers (lowercase, stripped, column mappings applied)
    - Trims leading/trailing whitespaces in string columns
    - Unifies string case formatting
    - Removes duplicate records
    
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
    df_clean = df.copy()
    
    # 1. Clean column names
    df_clean.columns = [col.strip().lower().replace(' ', '_') for col in df_clean.columns]
    
    # Apply standard column mappings
    df_clean = df_clean.rename(columns=COLUMN_MAPPING)
    
    # 2. Clean string values
    for col in df_clean.select_dtypes(include=['object', 'string']).columns:
        df_clean[col] = df_clean[col].astype(str).str.strip().str.title()
        # Replace string 'Nan' or 'None' with actual NaN
        df_clean[col] = df_clean[col].replace({'Nan': np.nan, 'None': np.nan, 'Null': np.nan, '': np.nan})
        
    # 3. Remove duplicates
    if drop_duplicates:
        before_count = len(df_clean)
        df_clean = df_clean.drop_duplicates()
        dropped = before_count - len(df_clean)
        if dropped > 0:
            print(f"Removed {dropped} duplicate rows.")
            
    return df_clean


class AgriFeatureEngineer(BaseEstimator, TransformerMixin):
    """
    Custom scikit-learn transformer for agricultural feature engineering:
    - NPK total sum ($N + P + K$)
    - NPK ratios ($N/P$, $N/K$, $P/K$)
    - Temperature-Humidity Index (THI)
    - Soil Moisture / Rainfall ratio
    - Rainfall Bins
    """
    
    def __init__(self, add_npk_ratios: bool = True, add_thi: bool = True, add_rainfall_bins: bool = True):
        self.add_npk_ratios = add_npk_ratios
        self.add_thi = add_thi
        self.add_rainfall_bins = add_rainfall_bins
        
    def fit(self, X, y=None):
        return self
        
    def transform(self, X):
        X_df = X.copy()
        if not isinstance(X_df, pd.DataFrame):
            X_df = pd.DataFrame(X_df)
            
        eps = 1e-5  # Epsilon to prevent division by zero
        
        # 1. NPK Sum & Ratios
        n_col = next((c for c in ['n_level_mg_kg', 'n', 'nitrogen'] if c in X_df.columns), None)
        p_col = next((c for c in ['p_level_mg_kg', 'p', 'phosphorus'] if c in X_df.columns), None)
        k_col = next((c for c in ['k_level_mg_kg', 'k', 'potassium'] if c in X_df.columns), None)
        
        if self.add_npk_ratios and n_col and p_col and k_col:
            n_vals = pd.to_numeric(X_df[n_col], errors='coerce').fillna(0)
            p_vals = pd.to_numeric(X_df[p_col], errors='coerce').fillna(0)
            k_vals = pd.to_numeric(X_df[k_col], errors='coerce').fillna(0)
            
            X_df['npk_sum'] = n_vals + p_vals + k_vals
            X_df['np_ratio'] = n_vals / (p_vals + eps)
            X_df['nk_ratio'] = n_vals / (k_vals + eps)
            X_df['pk_ratio'] = p_vals / (k_vals + eps)
            
        # 2. Temperature-Humidity Index (THI)
        temp_col = next((c for c in ['air_temperature_c', 'temperature', 'temp'] if c in X_df.columns), None)
        rh_col = next((c for c in ['relative_humidity_percent', 'humidity', 'rh'] if c in X_df.columns), None)
        
        if self.add_thi and temp_col and rh_col:
            t = pd.to_numeric(X_df[temp_col], errors='coerce').fillna(25.0)
            rh = pd.to_numeric(X_df[rh_col], errors='coerce').fillna(60.0)
            # THI Formula: T - (0.55 - 0.55 * (RH / 100)) * (T - 14.5)
            X_df['thi_index'] = t - (0.55 - 0.55 * (rh / 100.0)) * (t - 14.5)
            
        # 3. Rainfall Bins
        rain_col = next((c for c in ['rainfall_mm_last_24h', 'rainfall', 'rain'] if c in X_df.columns), None)
        if self.add_rainfall_bins and rain_col:
            rain = pd.to_numeric(X_df[rain_col], errors='coerce').fillna(0)
            # Bin into Low (0-50), Medium (50-150), High (150-300), Very High (>300)
            X_df['rainfall_category'] = pd.cut(
                rain,
                bins=[-np.inf, 50, 150, 300, np.inf],
                labels=['Low', 'Medium', 'High', 'Very_High']
            ).astype(str)
            
        return X_df


def build_preprocessing_pipeline(
    numeric_features: List[str],
    categorical_features: List[str],
    scaler_type: str = 'standard'
) -> ColumnTransformer:
    """
    Creates a scikit-learn ColumnTransformer for numerical scaling and categorical encoding.
    
    Parameters
    ----------
    numeric_features : List[str]
        List of numerical feature names
    categorical_features : List[str]
        List of categorical feature names
    scaler_type : str, optional
        'standard' for StandardScaler, 'minmax' for MinMaxScaler, by default 'standard'
        
    Returns
    -------
    ColumnTransformer
        Fitted or unfitted scikit-learn ColumnTransformer
    """
    # Select scaler
    if scaler_type.lower() == 'minmax':
        scaler = MinMaxScaler()
    else:
        scaler = StandardScaler()
        
    # Numerical pipeline: Median Imputation -> Scaling
    numeric_transformer = Pipeline(steps=[
        ('imputer', SimpleImputer(strategy='median')),
        ('scaler', scaler)
    ])
    
    # Categorical pipeline: Mode Imputation -> One-Hot Encoding
    categorical_transformer = Pipeline(steps=[
        ('imputer', SimpleImputer(strategy='most_frequent')),
        ('onehot', OneHotEncoder(handle_unknown='ignore', sparse_output=False))
    ])
    
    # Bundle transformers into a ColumnTransformer
    preprocessor = ColumnTransformer(
        transformers=[
            ('num', numeric_transformer, numeric_features),
            ('cat', categorical_transformer, categorical_features)
        ],
        remainder='drop'  # Drop unlisted columns (e.g. metadata/IDs)
    )
    
    return preprocessor


class AgriCropPreprocessor:
    """
    Complete AgriOrchard AI Preprocessing Manager that encapsulates data loading,
    cleaning, feature engineering, pipeline fitting, target encoding, and splits.
    """
    
    def __init__(self, scaler_type: str = 'standard'):
        self.scaler_type = scaler_type
        self.feature_engineer = AgriFeatureEngineer()
        self.pipeline: Optional[ColumnTransformer] = None
        self.label_encoder = LabelEncoder()
        self.numeric_features: List[str] = []
        self.categorical_features: List[str] = []
        self.feature_names_out: List[str] = []
        
    def prepare_data(
        self,
        df: pd.DataFrame,
        target_col: str = 'crop',
        drop_cols: Optional[List[str]] = None
    ) -> Tuple[pd.DataFrame, pd.Series]:
        """
        Cleans dataframe, applies feature engineering, separates features (X) and label (y).
        """
        if drop_cols is None:
            drop_cols = ['farm_id', 'timestamp', 'recommendation_score', 'suitability_score']
            
        # Clean data
        cleaned_df = clean_raw_data(df)
        
        if target_col not in cleaned_df.columns:
            raise KeyError(f"Target column '{target_col}' not found in dataset columns: {list(cleaned_df.columns)}")
            
        # Apply feature engineering
        engineered_df = self.feature_engineer.transform(cleaned_df)
        
        # Separate y and X
        y = engineered_df[target_col].astype(str)
        
        cols_to_drop = [target_col] + [c for c in drop_cols if c in engineered_df.columns]
        X = engineered_df.drop(columns=cols_to_drop)
        
        return X, y

    def fit_transform(
        self,
        X: pd.DataFrame,
        y: pd.Series
    ) -> Tuple[np.ndarray, np.ndarray]:
        """
        Fits feature transformer and target label encoder, then transforms X and y.
        """
        # Automatically identify numeric and categorical columns
        self.numeric_features = list(X.select_dtypes(include=['int64', 'float64', 'int32', 'float32']).columns)
        self.categorical_features = list(X.select_dtypes(include=['object', 'string', 'category']).columns)
        
        print(f"Identified {len(self.numeric_features)} numeric features and {len(self.categorical_features)} categorical features.")
        
        # Build and fit pipeline
        self.pipeline = build_preprocessing_pipeline(
            self.numeric_features,
            self.categorical_features,
            scaler_type=self.scaler_type
        )
        
        X_trans = self.pipeline.fit_transform(X)
        y_encoded = self.label_encoder.fit_transform(y)
        
        # Capture transformed feature names
        num_names = self.numeric_features
        cat_names = []
        if self.categorical_features:
            cat_encoder = self.pipeline.named_transformers_['cat'].named_steps['onehot']
            cat_names = list(cat_encoder.get_feature_names_out(self.categorical_features))
        self.feature_names_out = num_names + cat_names
        
        return X_trans, y_encoded

    def transform(self, X: pd.DataFrame) -> np.ndarray:
        """
        Transforms new incoming X features using fitted preprocessing pipeline.
        Auto-pads any missing feature columns with NaN for imputer compatibility.
        """
        if self.pipeline is None:
            raise RuntimeError("Preprocessor has not been fitted yet! Call fit_transform first.")
            
        # Run feature engineer on new inputs if columns exist
        X_eng = self.feature_engineer.transform(X)
        
        # Ensure all fitted numeric features exist in X_eng
        for col in self.numeric_features:
            if col not in X_eng.columns:
                X_eng[col] = np.nan
                
        # Ensure all fitted categorical features exist in X_eng
        for col in self.categorical_features:
            if col not in X_eng.columns:
                X_eng[col] = np.nan
                
        return self.pipeline.transform(X_eng)

    def save(self, preprocessor_path: str, label_encoder_path: str):
        """
        Saves the fitted pipeline and label encoder to pickle/joblib files.
        """
        os.makedirs(os.path.dirname(preprocessor_path), exist_ok=True)
        os.makedirs(os.path.dirname(label_encoder_path), exist_ok=True)
        
        joblib.dump(self, preprocessor_path)
        joblib.dump(self.label_encoder, label_encoder_path)
        print(f"Saved preprocessor to '{preprocessor_path}'")
        print(f"Saved label encoder to '{label_encoder_path}'")

    @classmethod
    def load(cls, preprocessor_path: str) -> 'AgriCropPreprocessor':
        """
        Loads fitted preprocessor from file.
        """
        return joblib.load(preprocessor_path)


def prepare_train_val_test_splits(
    X: Union[pd.DataFrame, np.ndarray],
    y: Union[pd.Series, np.ndarray],
    test_size: float = 0.15,
    val_size: float = 0.15,
    random_state: int = 42
) -> Tuple:
    """
    Performs stratified Train/Validation/Test split.
    
    Parameters
    ----------
    X : Features array or DataFrame
    y : Target array or Series
    test_size : Proportion for test split (e.g. 0.15)
    val_size : Proportion for validation split (e.g. 0.15)
    random_state : Random seed for reproducibility
    
    Returns
    -------
    Tuple: (X_train, X_val, X_test, y_train, y_val, y_test)
    """
    # 1. First split out Test set
    X_temp, X_test, y_temp, y_test = train_test_split(
        X, y,
        test_size=test_size,
        random_state=random_state,
        stratify=y
    )
    
    # 2. Adjust val_size relative to remaining X_temp
    relative_val_size = val_size / (1.0 - test_size)
    
    X_train, X_val, y_train, y_val = train_test_split(
        X_temp, y_temp,
        test_size=relative_val_size,
        random_state=random_state,
        stratify=y_temp
    )
    
    print(f"Data split summary:")
    print(f"  Train set: {len(X_train)} samples ({len(X_train)/len(X):.1%})")
    print(f"  Val set:   {len(X_val)} samples ({len(X_val)/len(X):.1%})")
    print(f"  Test set:  {len(X_test)} samples ({len(X_test)/len(X):.1%})")
    
    return X_train, X_val, X_test, y_train, y_val, y_test
