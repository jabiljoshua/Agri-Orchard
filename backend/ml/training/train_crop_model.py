#!/usr/bin/env python3
"""
Crop Recommendation Model Training Module for AgriOrchard AI.

Trains Random Forest and XGBoost classifiers for multi-class crop recommendation.
Handles class imbalance, evaluates on validation set, and saves the best model.
"""

import os
import sys
import argparse
import logging
import json
import joblib
import warnings
from typing import Dict, Any, Tuple, Optional
from datetime import datetime

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report, top_k_accuracy_score
)
from sklearn.model_selection import cross_val_score, StratifiedKFold
from sklearn.utils.class_weight import compute_class_weight

# Add project root to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')))

try:
    import xgboost as xgb
    XGBOOST_AVAILABLE = True
except ImportError:
    XGBOOST_AVAILABLE = False
    logging.warning("XGBoost not installed. Only Random Forest will be trained.")

warnings.filterwarnings('ignore')

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


def load_data(processed_dir: str) -> Tuple:
    """Load train/val/test splits from processed data directory."""
    X_train = pd.read_csv(os.path.join(processed_dir, 'X_train.csv'))
    X_val = pd.read_csv(os.path.join(processed_dir, 'X_val.csv'))
    X_test = pd.read_csv(os.path.join(processed_dir, 'X_test.csv'))
    y_train = pd.read_csv(os.path.join(processed_dir, 'y_train.csv')).squeeze()
    y_val = pd.read_csv(os.path.join(processed_dir, 'y_val.csv')).squeeze()
    y_test = pd.read_csv(os.path.join(processed_dir, 'y_test.csv')).squeeze()

    # Ensure y is 1D array
    if isinstance(y_train, pd.DataFrame):
        y_train = y_train.iloc[:, 0].values
    if isinstance(y_val, pd.DataFrame):
        y_val = y_val.iloc[:, 0].values
    if isinstance(y_test, pd.DataFrame):
        y_test = y_test.iloc[:, 0].values

    logger.info(f"Loaded data: X_train={X_train.shape}, X_val={X_val.shape}, X_test={X_test.shape}")
    logger.info(f"y_train={y_train.shape}, y_val={y_val.shape}, y_test={y_test.shape}")

    return X_train, X_val, X_test, y_train, y_val, y_test


def load_label_encoder(models_dir: str):
    """Load label encoder for class name mapping."""
    le_path = os.path.join(models_dir, 'label_encoder.pkl')
    return joblib.load(le_path)


def compute_class_weights(y: np.ndarray) -> Dict[int, float]:
    """Compute balanced class weights for handling class imbalance."""
    classes = np.unique(y)
    weights = compute_class_weight('balanced', classes=classes, y=y)
    return dict(zip(classes, weights))


def train_random_forest(
    X_train: np.ndarray,
    y_train: np.ndarray,
    X_val: np.ndarray,
    y_val: np.ndarray,
    class_weights: Optional[Dict] = None,
    n_estimators: int = 500,
    max_depth: Optional[int] = None,
    min_samples_split: int = 5,
    min_samples_leaf: int = 2,
    max_features: str = 'sqrt',
    random_state: int = 42,
    n_jobs: int = -1
) -> Tuple[RandomForestClassifier, Dict[str, float]]:
    """Train Random Forest classifier."""
    logger.info("Training Random Forest...")

    rf_params = {
        'n_estimators': n_estimators,
        'max_depth': max_depth,
        'min_samples_split': min_samples_split,
        'min_samples_leaf': min_samples_leaf,
        'max_features': max_features,
        'class_weight': class_weights,
        'random_state': random_state,
        'n_jobs': n_jobs,
        'verbose': 1
    }

    rf = RandomForestClassifier(**rf_params)
    rf.fit(X_train, y_train)

    # Evaluate on validation set
    y_val_pred = rf.predict(X_val)
    y_val_proba = rf.predict_proba(X_val)

    metrics = evaluate_predictions(y_val, y_val_pred, y_val_proba, "Random Forest")
    return rf, metrics


def train_xgboost(
    X_train: np.ndarray,
    y_train: np.ndarray,
    X_val: np.ndarray,
    y_val: np.ndarray,
    class_weights: Optional[Dict] = None,
    n_estimators: int = 500,
    max_depth: int = 8,
    learning_rate: float = 0.1,
    subsample: float = 0.8,
    colsample_bytree: float = 0.8,
    reg_alpha: float = 0.1,
    reg_lambda: float = 1.0,
    random_state: int = 42,
    n_jobs: int = -1,
    early_stopping_rounds: int = 50
) -> Tuple[Any, Dict[str, float]]:
    """Train XGBoost classifier."""
    if not XGBOOST_AVAILABLE:
        logger.warning("XGBoost not available, skipping...")
        return None, {}

    logger.info("Training XGBoost...")

    # Prepare class weights for XGBoost
    sample_weight = None
    if class_weights:
        sample_weight = np.array([class_weights.get(c, 1.0) for c in y_train])

    xgb_params = {
        'n_estimators': n_estimators,
        'max_depth': max_depth,
        'learning_rate': learning_rate,
        'subsample': subsample,
        'colsample_bytree': colsample_bytree,
        'reg_alpha': reg_alpha,
        'reg_lambda': reg_lambda,
        'objective': 'multi:softprob',
        'eval_metric': 'mlogloss',
        'random_state': random_state,
        'n_jobs': n_jobs,
        'verbosity': 1,
        'tree_method': 'hist',
        'early_stopping_rounds': early_stopping_rounds,
    }

    xgb_model = xgb.XGBClassifier(**xgb_params)

    # Train with early stopping on validation set
    xgb_model.fit(
        X_train, y_train,
        sample_weight=sample_weight,
        eval_set=[(X_val, y_val)],
        verbose=False
    )

    # Evaluate on validation set
    y_val_pred = xgb_model.predict(X_val)
    y_val_proba = xgb_model.predict_proba(X_val)

    metrics = evaluate_predictions(y_val, y_val_pred, y_val_proba, "XGBoost")
    return xgb_model, metrics


def evaluate_predictions(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_proba: np.ndarray,
    model_name: str
) -> Dict[str, float]:
    """Compute comprehensive evaluation metrics."""
    metrics = {
        'model': model_name,
        'accuracy': float(accuracy_score(y_true, y_pred)),
        'precision_macro': float(precision_score(y_true, y_pred, average='macro', zero_division=0)),
        'recall_macro': float(recall_score(y_true, y_pred, average='macro', zero_division=0)),
        'f1_macro': float(f1_score(y_true, y_pred, average='macro', zero_division=0)),
        'precision_weighted': float(precision_score(y_true, y_pred, average='weighted', zero_division=0)),
        'recall_weighted': float(recall_score(y_true, y_pred, average='weighted', zero_division=0)),
        'f1_weighted': float(f1_score(y_true, y_pred, average='weighted', zero_division=0)),
    }

    # Top-k accuracy
    for k in [1, 2, 3, 5]:
        if y_proba.shape[1] >= k:
            try:
                metrics[f'top_{k}_accuracy'] = float(top_k_accuracy_score(y_true, y_proba, k=k))
            except Exception:
                metrics[f'top_{k}_accuracy'] = 0.0

    logger.info(f"{model_name} Metrics:")
    for k, v in metrics.items():
        if k != 'model':
            logger.info(f"  {k}: {v:.4f}")

    return metrics


def cross_validate_model(model, X: np.ndarray, y: np.ndarray, cv: int = 5) -> Dict[str, float]:
    """Perform cross-validation."""
    logger.info(f"Running {cv}-fold cross-validation...")
    # For XGBoost with early stopping, we need to clone without early stopping for CV
    from sklearn.base import clone
    try:
        cv_model = clone(model)
        # Remove early stopping for CV if present
        if hasattr(cv_model, 'early_stopping_rounds'):
            cv_model.set_params(early_stopping_rounds=None)
        cv_scores = cross_val_score(cv_model, X, y, cv=StratifiedKFold(cv, shuffle=True, random_state=42),
                                    scoring='accuracy', n_jobs=-1, error_score='raise')
    except Exception as e:
        logger.warning(f"Cross-validation failed: {e}. Skipping CV.")
        return {
            'cv_accuracy_mean': 0.0,
            'cv_accuracy_std': 0.0,
        }
    return {
        'cv_accuracy_mean': float(cv_scores.mean()),
        'cv_accuracy_std': float(cv_scores.std()),
    }


def save_model(model, model_path: str, metadata: Dict[str, Any]):
    """Save trained model with metadata."""
    os.makedirs(os.path.dirname(model_path), exist_ok=True)
    model_data = {
        'model': model,
        'metadata': metadata,
        'saved_at': datetime.utcnow().isoformat(),
    }
    joblib.dump(model_data, model_path)
    logger.info(f"Saved model to {model_path}")


def save_evaluation_report(metrics: Dict[str, Any], output_path: str):
    """Save evaluation report as JSON."""
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, 'w') as f:
        json.dump(metrics, f, indent=2)
    logger.info(f"Saved evaluation report to {output_path}")


def main():
    parser = argparse.ArgumentParser(description="Train crop recommendation models")
    parser.add_argument('--processed-dir', type=str, required=True,
                        help="Directory with processed train/val/test splits")
    parser.add_argument('--models-dir', type=str, required=True,
                        help="Directory to save trained models")
    parser.add_argument('--reports-dir', type=str, required=True,
                        help="Directory to save evaluation reports")
    parser.add_argument('--rf-estimators', type=int, default=500,
                        help="Number of trees for Random Forest")
    parser.add_argument('--xgb-estimators', type=int, default=500,
                        help="Number of estimators for XGBoost")
    parser.add_argument('--xgb-max-depth', type=int, default=8,
                        help="Max depth for XGBoost")
    parser.add_argument('--xgb-lr', type=float, default=0.1,
                        help="Learning rate for XGBoost")
    parser.add_argument('--cv-folds', type=int, default=5,
                        help="Cross-validation folds")
    parser.add_argument('--seed', type=int, default=42,
                        help="Random seed")
    parser.add_argument('--no-class-weights', action='store_true',
                        help="Disable class weight balancing")

    args = parser.parse_args()

    logger.info("=" * 60)
    logger.info("Starting Model Training")
    logger.info("=" * 60)

    # Load data
    X_train, X_val, X_test, y_train, y_val, y_test = load_data(args.processed_dir)

    # Load label encoder
    label_encoder = load_label_encoder(args.models_dir)
    class_names = label_encoder.classes_
    n_classes = len(class_names)
    logger.info(f"Number of classes: {n_classes}")

    # Compute class weights for handling imbalance
    if not args.no_class_weights:
        class_weights = compute_class_weights(y_train)
        logger.info(f"Computed class weights for {len(class_weights)} classes")
    else:
        class_weights = None
        logger.info("Class weights disabled")

    results = {
        'timestamp': datetime.utcnow().isoformat(),
        'n_classes': n_classes,
        'class_names': class_names.tolist(),
        'train_size': len(X_train),
        'val_size': len(X_val),
        'test_size': len(X_test),
        'class_weights_used': class_weights is not None,
        'models': {}
    }

    # Train Random Forest
    rf_model, rf_metrics = train_random_forest(
        X_train, y_train, X_val, y_val,
        class_weights=class_weights,
        n_estimators=args.rf_estimators,
        random_state=args.seed
    )

    # Cross-validate RF
    rf_cv = cross_validate_model(rf_model, X_train, y_train, cv=args.cv_folds)
    rf_metrics.update(rf_cv)

    results['models']['random_forest'] = rf_metrics
    rf_metadata = {
        'model_type': 'RandomForestClassifier',
        'params': rf_model.get_params(),
        'metrics': rf_metrics,
        'feature_importance': dict(zip(
            [f'feat_{i}' for i in range(X_train.shape[1])],
            rf_model.feature_importances_.tolist()
        ))
    }
    save_model(rf_model, os.path.join(args.models_dir, 'crop_recommender_rf.pkl'), rf_metadata)

    # Train XGBoost
    if XGBOOST_AVAILABLE:
        xgb_model, xgb_metrics = train_xgboost(
            X_train, y_train, X_val, y_val,
            class_weights=class_weights,
            n_estimators=args.xgb_estimators,
            max_depth=args.xgb_max_depth,
            learning_rate=args.xgb_lr,
            random_state=args.seed
        )

        if xgb_model:
            # Cross-validate XGB
            xgb_cv = cross_validate_model(xgb_model, X_train, y_train, cv=args.cv_folds)
            xgb_metrics.update(xgb_cv)

            results['models']['xgboost'] = xgb_metrics
            xgb_metadata = {
                'model_type': 'XGBClassifier',
                'params': xgb_model.get_params(),
                'metrics': xgb_metrics,
            }
            save_model(xgb_model, os.path.join(args.models_dir, 'crop_recommender_xgb.pkl'), xgb_metadata)

    # Determine best model (based on validation macro F1)
    best_model_name = max(results['models'].keys(),
                          key=lambda k: results['models'][k].get('f1_macro', 0))

    # Map model names to file suffixes
    model_file_map = {
        'random_forest': 'rf',
        'xgboost': 'xgb'
    }
    model_suffix = model_file_map.get(best_model_name, best_model_name)
    best_model_path = os.path.join(args.models_dir, f'crop_recommender_{model_suffix}.pkl')

    # Copy best model as the default
    import shutil
    best_model_dest = os.path.join(args.models_dir, 'crop_recommender_best.pkl')
    if os.path.exists(best_model_path):
        shutil.copy2(best_model_path, best_model_dest)
        logger.info(f"Copied best model to {best_model_dest}")
    else:
        logger.warning(f"Best model file not found at {best_model_path}, saving current best directly")
        # Save the best model directly
        if best_model_name == 'random_forest':
            save_model(rf_model, best_model_dest, rf_metadata)
        elif best_model_name == 'xgboost' and XGBOOST_AVAILABLE:
            save_model(xgb_model, best_model_dest, xgb_metadata)
    logger.info(f"Best model: {best_model_name} (macro F1: {results['models'][best_model_name].get('f1_macro', 0):.4f})")

    results['best_model'] = best_model_name
    results['best_model_path'] = best_model_dest

    # Save evaluation report
    save_evaluation_report(results, os.path.join(args.reports_dir, 'model_evaluation_report.json'))

    logger.info("=" * 60)
    logger.info("Model Training Completed Successfully!")
    logger.info("=" * 60)

    return results


if __name__ == '__main__':
    main()