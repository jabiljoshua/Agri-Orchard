"""ETL Pipeline orchestrator for crop recommendation data pipeline."""

import os
import sys
import argparse
import logging
from typing import Dict, Any, Optional
import pandas as pd
import numpy as np
import joblib

# Add project root to path for imports
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')))

from backend.ml.etl.extract import load_csv, extract_all
from backend.ml.etl.transform import (
    clean_raw_data,
    validate_data,
    normalize_crop_names,
    normalize_seasons,
    feature_engineering,
    prepare_features,
    stratified_split,
    get_preprocessing_pipeline,
)
from backend.ml.etl.load import (
    save_cleaned_data,
    save_ml_ready_data,
    save_metadata,
    save_crop_distribution,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


def run_etl(
    input_path: str,
    output_dir: str,
    target_col: str = 'crop',
    test_size: float = 0.15,
    val_size: float = 0.15,
    scaler_type: str = 'standard',
    random_state: int = 42
) -> Dict[str, Any]:
    """
    Run the complete ETL pipeline.

    Parameters
    ----------
    input_path : str
        Path to raw input dataset
    output_dir : str
        Output directory for processed data
    target_col : str, optional
        Target column name in raw data (e.g., 'recommended_crop', 'crop_name'), by default 'crop'
    test_size : float, optional
        Test split proportion, by default 0.15
    val_size : float, optional
        Validation split proportion, by default 0.15
    scaler_type : str, optional
        'standard' or 'minmax', by default 'standard'
    random_state : int, optional
        Random seed, by default 42

    Returns
    -------
    Dict[str, Any]
        Pipeline results and metadata
    """
    logger.info("=" * 60)
    logger.info("Starting ETL Pipeline")
    logger.info("=" * 60)

    os.makedirs(output_dir, exist_ok=True)

    # 1. EXTRACT
    logger.info("Step 1/5: Extracting data...")
    raw_df = load_csv(input_path)
    raw_shape = raw_df.shape
    raw_columns = list(raw_df.columns)

    # Determine the target column name after cleaning
    # The ML pipeline's clean_raw_data maps 'recommended_crop', 'crop_name', 'target_crop', 'best_crop' -> 'crop'
    target_after_clean = 'crop'
    if target_col in ['recommended_crop', 'crop_name', 'target_crop', 'best_crop', 'crop']:
        target_after_clean = 'crop'

    # 2. CLEAN & NORMALIZE
    logger.info("Step 2/5: Cleaning and normalizing data...")
    df = clean_raw_data(raw_df)
    df = normalize_crop_names(df)
    df = normalize_seasons(df)

    # 3. VALIDATE
    logger.info("Step 3/5: Validating data...")
    df = validate_data(df)

    # 4. FEATURE ENGINEERING
    logger.info("Step 4/5: Feature engineering...")
    df = feature_engineering(df)

    # Save cleaned dataset
    clean_path = os.path.join(output_dir, 'clean_crop_dataset.csv')
    save_cleaned_data(df, clean_path)

    # 5. PREPARE ML SPLITS
    logger.info("Step 5/5: Preparing ML-ready splits...")
    X, y = prepare_features(df, target_col=target_after_clean)

    X_train, X_val, X_test, y_train, y_val, y_test = stratified_split(
        X, y, test_size=test_size, val_size=val_size, random_state=random_state
    )

    # Build and fit preprocessing pipeline on training data only (no leakage)
    logger.info("Fitting preprocessing pipeline on training data...")
    preprocessor, numeric_features, categorical_features = get_preprocessing_pipeline(X_train, scaler_type)
    preprocessor.fit(X_train)

    # Transform all splits
    X_train_trans = preprocessor.transform(X_train)
    X_val_trans = preprocessor.transform(X_val)
    X_test_trans = preprocessor.transform(X_test)

    # Encode labels
    from sklearn.preprocessing import LabelEncoder
    label_encoder = LabelEncoder()
    y_train_enc = label_encoder.fit_transform(y_train)
    y_val_enc = label_encoder.transform(y_val)
    y_test_enc = label_encoder.transform(y_test)

    # Save ML-ready splits
    splits = save_ml_ready_data(
        pd.DataFrame(X_train_trans),
        pd.DataFrame(X_val_trans),
        pd.DataFrame(X_test_trans),
        pd.Series(y_train_enc),
        pd.Series(y_val_enc),
        pd.Series(y_test_enc),
        output_dir
    )

    # Save preprocessor and label encoder
    model_dir = os.path.join(os.path.dirname(output_dir), 'models')
    os.makedirs(model_dir, exist_ok=True)

    preprocessor_path = os.path.join(model_dir, 'preprocessor.pkl')
    label_encoder_path = os.path.join(model_dir, 'label_encoder.pkl')

    joblib.dump(preprocessor, preprocessor_path)
    joblib.dump(label_encoder, label_encoder_path)
    logger.info(f"Saved preprocessor: {preprocessor_path}")
    logger.info(f"Saved label encoder: {label_encoder_path}")

    # Also sync to backend/models for API access
    backend_models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../models'))
    os.makedirs(backend_models_dir, exist_ok=True)
    import shutil
    shutil.copy2(preprocessor_path, os.path.join(backend_models_dir, 'preprocessor.pkl'))
    shutil.copy2(label_encoder_path, os.path.join(backend_models_dir, 'label_encoder.pkl'))
    logger.info(f"Synced artifacts to: {backend_models_dir}")

    # Generate metadata report
    metadata = {
        'pipeline_version': '1.0',
        'input_path': input_path,
        'output_dir': output_dir,
        'raw_shape': raw_shape,
        'raw_columns': raw_columns,
        'cleaned_shape': df.shape,
        'cleaned_columns': list(df.columns),
        'target_column': target_col,
        'num_classes': len(label_encoder.classes_),
        'classes': list(label_encoder.classes_),
        'split_sizes': {
            'train': int(len(X_train)),
            'val': int(len(X_val)),
            'test': int(len(X_test)),
        },
        'feature_info': {
            'numeric_features': numeric_features,
            'categorical_features': categorical_features,
            'n_numeric': len(numeric_features),
            'n_categorical': len(categorical_features),
        },
        'split_params': {
            'test_size': test_size,
            'val_size': val_size,
            'random_state': random_state,
            'scaler_type': scaler_type,
        },
    }

    metadata_path = os.path.join(output_dir, 'data_quality_report.json')
    save_metadata(metadata, metadata_path)

    # Save crop distribution (use 'crop' column which is the normalized target)
    dist_path = os.path.join(output_dir, 'crop_distribution_report.csv')
    save_crop_distribution(df, dist_path, crop_col='crop')

    logger.info("=" * 60)
    logger.info("ETL Pipeline Completed Successfully!")
    logger.info("=" * 60)

    return {
        'metadata': metadata,
        'clean_data_path': clean_path,
        'splits': splits,
        'preprocessor_path': preprocessor_path,
        'label_encoder_path': label_encoder_path,
    }


def main():
    parser = argparse.ArgumentParser(description="Run AgriOrchard AI ETL Pipeline")
    parser.add_argument('--input', type=str, required=True, help="Path to input dataset")
    parser.add_argument('--output', type=str, required=True, help="Output directory")
    parser.add_argument('--target', type=str, default='crop', help="Target column name")
    parser.add_argument('--test-size', type=float, default=0.15, help="Test split size")
    parser.add_argument('--val-size', type=float, default=0.15, help="Validation split size")
    parser.add_argument('--scaler', type=str, default='standard', choices=['standard', 'minmax'], help="Scaler type")
    parser.add_argument('--seed', type=int, default=42, help="Random seed")

    args = parser.parse_args()

    run_etl(
        input_path=args.input,
        output_dir=args.output,
        target_col=args.target,
        test_size=args.test_size,
        val_size=args.val_size,
        scaler_type=args.scaler,
        random_state=args.seed
    )


if __name__ == '__main__':
    main()