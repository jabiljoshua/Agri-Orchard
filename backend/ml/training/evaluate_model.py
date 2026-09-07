#!/usr/bin/env python3
"""
Model Evaluation Module for AgriOrchard AI Crop Recommendation.

Evaluates trained models on test set with comprehensive metrics:
- Accuracy, Precision, Recall, F1-score (macro, weighted, per-class)
- Confusion Matrix
- Top-K Accuracy (K=1,2,3,5)
- Per-class performance report
- Saves confusion matrix as CSV
"""

import os
import sys
import argparse
import logging
import json
import joblib
from typing import Dict, Any, List, Tuple
from datetime import datetime

import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report, top_k_accuracy_score
)

# Add project root to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


def load_data(processed_dir: str) -> Tuple:
    """Load train/val/test splits from processed data directory."""
    X_test = pd.read_csv(os.path.join(processed_dir, 'X_test.csv'))
    y_test = pd.read_csv(os.path.join(processed_dir, 'y_test.csv')).squeeze()

    if isinstance(y_test, pd.DataFrame):
        y_test = y_test.iloc[:, 0].values

    logger.info(f"Loaded test data: X_test={X_test.shape}, y_test={y_test.shape}")
    return X_test, y_test


def load_model(model_path: str):
    """Load trained model from file."""
    model_data = joblib.load(model_path)
    # Handle both old format (just model) and new format (dict with 'model' key)
    if isinstance(model_data, dict) and 'model' in model_data:
        return model_data['model']
    return model_data


def load_label_encoder(models_dir: str):
    """Load label encoder for class name mapping."""
    le_path = os.path.join(models_dir, 'label_encoder.pkl')
    return joblib.load(le_path)





def evaluate_model(
    model,
    X_test: np.ndarray,
    y_test: np.ndarray,
    class_names: List[str]
) -> Dict[str, Any]:
    """Comprehensive model evaluation on test set."""
    logger.info("Evaluating model on test set...")

    # Predictions
    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)

    # Basic metrics
    metrics = {
        'test_accuracy': float(accuracy_score(y_test, y_pred)),
        'test_precision_macro': float(precision_score(y_test, y_pred, average='macro', zero_division=0)),
        'test_recall_macro': float(recall_score(y_test, y_pred, average='macro', zero_division=0)),
        'test_f1_macro': float(f1_score(y_test, y_pred, average='macro', zero_division=0)),
        'test_precision_weighted': float(precision_score(y_test, y_pred, average='weighted', zero_division=0)),
        'test_recall_weighted': float(recall_score(y_test, y_pred, average='weighted', zero_division=0)),
        'test_f1_weighted': float(f1_score(y_test, y_pred, average='weighted', zero_division=0)),
    }

    # Top-K accuracy
    n_classes = len(class_names)
    for k in [1, 2, 3, 5]:
        if n_classes >= k:
            try:
                metrics[f'test_top_{k}_accuracy'] = float(top_k_accuracy_score(y_test, y_proba, k=k))
            except Exception as e:
                logger.warning(f"Top-{k} accuracy failed: {e}")
                metrics[f'test_top_{k}_accuracy'] = 0.0

    # Per-class metrics
    logger.info("Computing per-class metrics...")
    precision_per_class = precision_score(y_test, y_pred, average=None, zero_division=0)
    recall_per_class = recall_score(y_test, y_pred, average=None, zero_division=0)
    f1_per_class = f1_score(y_test, y_pred, average=None, zero_division=0)

    per_class_metrics = {}
    for i, class_name in enumerate(class_names):
        per_class_metrics[class_name] = {
            'precision': float(precision_per_class[i]),
            'recall': float(recall_per_class[i]),
            'f1': float(f1_per_class[i]),
            'support': int(np.sum(y_test == i)),
        }

    # Confusion matrix
    logger.info("Computing confusion matrix...")
    cm = confusion_matrix(y_test, y_pred)

    # Classification report
    cls_report = classification_report(y_test, y_pred, target_names=class_names, output_dict=True, zero_division=0)

    results = {
        'metrics': metrics,
        'per_class': per_class_metrics,
        'confusion_matrix': cm.tolist(),
        'classification_report': cls_report,
        'class_names': class_names,
    }

    logger.info(f"Test Accuracy: {metrics['test_accuracy']:.4f}")
    logger.info(f"Test Macro F1: {metrics['test_f1_macro']:.4f}")
    logger.info(f"Test Top-3 Accuracy: {metrics.get('test_top_3_accuracy', 0):.4f}")

    return results


def save_confusion_matrix_csv(cm: np.ndarray, class_names: List[str], output_path: str):
    """Save confusion matrix as CSV."""
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    cm_df = pd.DataFrame(cm, index=class_names, columns=class_names)
    cm_df.to_csv(output_path)
    logger.info(f"Saved confusion matrix to {output_path}")


def save_evaluation_report(results: Dict[str, Any], output_path: str):
    """Save evaluation report as JSON."""
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    # Convert numpy types to Python native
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

    results = convert(results)

    with open(output_path, 'w') as f:
        json.dump(results, f, indent=2)

    logger.info(f"Saved evaluation report to {output_path}")


def print_summary(results: Dict[str, Any]):
    """Print evaluation summary to console."""
    metrics = results['metrics']

    print("\n" + "=" * 60)
    print("MODEL EVALUATION SUMMARY")
    print("=" * 60)
    print(f"Test Accuracy:           {metrics['test_accuracy']:.4f}")
    print(f"Test Precision (Macro):  {metrics['test_precision_macro']:.4f}")
    print(f"Test Recall (Macro):     {metrics['test_recall_macro']:.4f}")
    print(f"Test F1 (Macro):         {metrics['test_f1_macro']:.4f}")
    print(f"Test Precision (Weighted): {metrics['test_precision_weighted']:.4f}")
    print(f"Test Recall (Weighted):  {metrics['test_recall_weighted']:.4f}")
    print(f"Test F1 (Weighted):      {metrics['test_f1_weighted']:.4f}")
    print(f"Test Top-1 Accuracy:     {metrics.get('test_top_1_accuracy', 0):.4f}")
    print(f"Test Top-2 Accuracy:     {metrics.get('test_top_2_accuracy', 0):.4f}")
    print(f"Test Top-3 Accuracy:     {metrics.get('test_top_3_accuracy', 0):.4f}")
    print(f"Test Top-5 Accuracy:     {metrics.get('test_top_5_accuracy', 0):.4f}")
    print("-" * 60)

    # Show worst performing classes
    per_class = results['per_class']
    sorted_classes = sorted(per_class.items(), key=lambda x: x[1]['f1'])
    print("\nWorst 5 classes by F1-score:")
    for class_name, m in sorted_classes[:5]:
        print(f"  {class_name:30s} - F1: {m['f1']:.4f} (Support: {m['support']})")

    print("\nBest 5 classes by F1-score:")
    for class_name, m in sorted_classes[-5:]:
        print(f"  {class_name:30s} - F1: {m['f1']:.4f} (Support: {m['support']})")

    print("=" * 60 + "\n")


def main():
    parser = argparse.ArgumentParser(description="Evaluate crop recommendation model on test set")
    parser.add_argument('--processed-dir', type=str, required=True,
                        help="Directory with processed test splits")
    parser.add_argument('--models-dir', type=str, required=True,
                        help="Directory with trained models and label encoder")
    parser.add_argument('--reports-dir', type=str, required=True,
                        help="Directory to save evaluation reports")
    parser.add_argument('--model-name', type=str, default='best',
                        choices=['best', 'rf', 'xgb', 'random_forest', 'xgboost'],
                        help="Which model to evaluate")

    args = parser.parse_args()

    logger.info("=" * 60)
    logger.info("Starting Model Evaluation")
    logger.info("=" * 60)

    # Load test data (already transformed by ETL pipeline)
    X_test, y_test = load_data(args.processed_dir)

    # Load label encoder
    label_encoder = load_label_encoder(args.models_dir)
    class_names = label_encoder.classes_

    # Test data is already transformed by ETL pipeline - use directly
    X_test_trans = X_test.values if isinstance(X_test, pd.DataFrame) else X_test
    logger.info(f"Test data shape (transformed): {X_test_trans.shape}")

    # Determine model file
    model_map = {
        'best': 'crop_recommender_best.pkl',
        'rf': 'crop_recommender_rf.pkl',
        'random_forest': 'crop_recommender_rf.pkl',
        'xgb': 'crop_recommender_xgb.pkl',
        'xgboost': 'crop_recommender_xgb.pkl',
    }
    model_file = model_map.get(args.model_name, 'crop_recommender_best.pkl')
    model_path = os.path.join(args.models_dir, model_file)

    if not os.path.exists(model_path):
        logger.error(f"Model file not found: {model_path}")
        sys.exit(1)

    # Load model
    model = load_model(model_path)
    logger.info(f"Loaded model: {model_file}")

    # Evaluate
    results = evaluate_model(model, X_test_trans, y_test, class_names)

    # Save confusion matrix
    cm = np.array(results['confusion_matrix'])
    save_confusion_matrix_csv(cm, class_names, os.path.join(args.reports_dir, 'confusion_matrix.csv'))

    # Save evaluation report
    eval_report = {
        'timestamp': datetime.utcnow().isoformat(),
        'model_file': model_file,
        'test_size': len(y_test),
        'n_classes': len(class_names),
        'metrics': results['metrics'],
        'per_class': results['per_class'],
        'confusion_matrix': results['confusion_matrix'],
        'classification_report': results['classification_report'],
    }
    save_evaluation_report(eval_report, os.path.join(args.reports_dir, 'test_evaluation_report.json'))

    # Print summary
    print_summary(results)

    logger.info("=" * 60)
    logger.info("Model Evaluation Completed Successfully!")
    logger.info("=" * 60)

    return results


if __name__ == '__main__':
    main()