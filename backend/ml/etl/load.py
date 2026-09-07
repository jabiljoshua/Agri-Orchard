"""Data loading module for crop recommendation ETL pipeline."""

import os
import json
import logging
from typing import Dict, Any, Optional
import pandas as pd
import numpy as np

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


def save_cleaned_data(
    df: pd.DataFrame,
    output_path: str,
    include_index: bool = False
) -> str:
    """
    Save cleaned dataset to CSV.

    Parameters
    ----------
    df : pd.DataFrame
        Cleaned DataFrame
    output_path : str
        Output file path
    include_index : bool, optional
        Whether to include index in output, by default False

    Returns
    -------
    str
        Path to saved file
    """
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=include_index)
    logger.info(f"Saved cleaned data: {output_path} | Shape: {df.shape}")
    return output_path


def save_ml_ready_data(
    X_train: pd.DataFrame,
    X_val: pd.DataFrame,
    X_test: pd.DataFrame,
    y_train: pd.Series,
    y_val: pd.Series,
    y_test: pd.Series,
    output_dir: str
) -> Dict[str, str]:
    """
    Save ML-ready train/val/test splits.

    Parameters
    ----------
    X_train, X_val, X_test : pd.DataFrame
        Feature splits
    y_train, y_val, y_test : pd.Series
        Target splits
    output_dir : str
        Output directory

    Returns
    -------
    Dict[str, str]
        Dictionary of saved file paths
    """
    os.makedirs(output_dir, exist_ok=True)

    files = {
        'X_train': os.path.join(output_dir, 'X_train.csv'),
        'X_val': os.path.join(output_dir, 'X_val.csv'),
        'X_test': os.path.join(output_dir, 'X_test.csv'),
        'y_train': os.path.join(output_dir, 'y_train.csv'),
        'y_val': os.path.join(output_dir, 'y_val.csv'),
        'y_test': os.path.join(output_dir, 'y_test.csv'),
    }

    X_train.to_csv(files['X_train'], index=False)
    X_val.to_csv(files['X_val'], index=False)
    X_test.to_csv(files['X_test'], index=False)
    y_train.to_csv(files['y_train'], index=False)
    y_val.to_csv(files['y_val'], index=False)
    y_test.to_csv(files['y_test'], index=False)

    for name, path in files.items():
        logger.info(f"Saved {name}: {path}")

    return files


def save_metadata(
    metadata: Dict[str, Any],
    output_path: str
) -> str:
    """
    Save metadata and data quality report as JSON.

    Parameters
    ----------
    metadata : Dict[str, Any]
        Metadata dictionary
    output_path : str
        Output file path

    Returns
    -------
    str
        Path to saved file
    """
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    # Convert numpy types to Python native for JSON serialization
    def convert(obj):
        if isinstance(obj, (np.integer, np.floating)):
            return float(obj)
        elif isinstance(obj, np.ndarray):
            return obj.tolist()
        elif isinstance(obj, pd.Timestamp):
            return obj.isoformat()
        elif isinstance(obj, dict):
            return {k: convert(v) for k, v in obj.items()}
        elif isinstance(obj, list):
            return [convert(v) for v in obj]
        return obj

    metadata = convert(metadata)

    with open(output_path, 'w') as f:
        json.dump(metadata, f, indent=2)

    logger.info(f"Saved metadata: {output_path}")
    return output_path


def save_crop_distribution(
    df: pd.DataFrame,
    output_path: str,
    crop_col: str = 'crop'
) -> str:
    """
    Save crop category distribution report as CSV.

    Parameters
    ----------
    df : pd.DataFrame
        DataFrame with crop column
    output_path : str
        Output file path
    crop_col : str, optional
        Name of crop column, by default 'crop'

    Returns
    -------
    str
        Path to saved file
    """
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    if crop_col not in df.columns:
        logger.warning(f"Crop column '{crop_col}' not found, skipping distribution report")
        return output_path

    # Count per crop
    crop_counts = df[crop_col].value_counts().reset_index()
    crop_counts.columns = ['crop', 'count']
    crop_counts['percentage'] = (crop_counts['count'] / len(df) * 100).round(2)

    # Add category if available
    if 'category' in df.columns:
        crop_category = df.groupby(crop_col)['category'].first().reset_index()
        crop_counts = crop_counts.merge(crop_category, on='crop', how='left')

    crop_counts.to_csv(output_path, index=False)
    logger.info(f"Saved crop distribution: {output_path} | {len(crop_counts)} crops")
    return output_path


def save_model_evaluation_report(
    metrics: Dict[str, Any],
    output_path: str
) -> str:
    """
    Save model evaluation report as JSON.

    Parameters
    ----------
    metrics : Dict[str, Any]
        Evaluation metrics dictionary
    output_path : str
        Output file path

    Returns
    -------
    str
        Path to saved file
    """
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    def convert(obj):
        if isinstance(obj, (np.integer, np.floating)):
            return float(obj)
        elif isinstance(obj, np.ndarray):
            return obj.tolist()
        elif isinstance(obj, dict):
            return {k: convert(v) for k, v in obj.items()}
        elif isinstance(obj, list):
            return [convert(v) for v in obj]
        return obj

    metrics = convert(metrics)

    with open(output_path, 'w') as f:
        json.dump(metrics, f, indent=2)

    logger.info(f"Saved model evaluation report: {output_path}")
    return output_path


def save_confusion_matrix(
    cm: np.ndarray,
    labels: list,
    output_path: str
) -> str:
    """
    Save confusion matrix as CSV.

    Parameters
    ----------
    cm : np.ndarray
        Confusion matrix
    labels : list
        Class labels
    output_path : str
        Output file path

    Returns
    -------
    str
        Path to saved file
    """
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    cm_df = pd.DataFrame(cm, index=labels, columns=labels)
    cm_df.to_csv(output_path)
    logger.info(f"Saved confusion matrix: {output_path}")
    return output_path


def load_preprocessor(preprocessor_path: str):
    """Load fitted preprocessor from file."""
    import joblib
    return joblib.load(preprocessor_path)


def load_label_encoder(label_encoder_path: str):
    """Load label encoder from file."""
    import joblib
    return joblib.load(label_encoder_path)