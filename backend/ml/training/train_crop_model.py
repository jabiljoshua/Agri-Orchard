#!/usr/bin/env python3
"""
Training script for Tamil Nadu crop recommendation model.
Supports Random Forest and XGBoost with cross-validation and hyperparameter tuning.
"""

import argparse
import sys
import json
import warnings
from pathlib import Path
from typing import Dict, Any, Tuple

import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score, StratifiedKFold, GridSearchCV
from sklearn.metrics import (classification_report, confusion_matrix,
                            accuracy_score, f1_score, top_k_accuracy_score)
from sklearn.utils.class_weight import compute_class_weight

try:
    from xgboost import XGBClassifier
    XGBOOST_AVAILABLE = True
except ImportError:
    XGBOOST_AVAILABLE = False
    warnings.warn("XGBoost not available. Install with: pip install xgboost")


def load_data_and_preprocessor(data_dir: Path, models_dir: Path) -> Tuple:
    """Load training data and fitted preprocessor."""
    # Load splits
    X_train = pd.read_csv(data_dir / "X_train.csv")
    X_val = pd.read_csv(data_dir / "X_val.csv")
    X_test = pd.read_csv(data_dir / "X_test.csv")
    y_train = pd.read_csv(data_dir / "y_train.csv").values.ravel()
    y_val = pd.read_csv(data_dir / "y_val.csv").values.ravel()
    y_test = pd.read_csv(data_dir / "y_test.csv").values.ravel()

    # Load preprocessor
    encoders = joblib.load(models_dir / "encoders.joblib")
    scaler = joblib.load(models_dir / "scaler.joblib")
    label_encoder = joblib.load(models_dir / "label_encoder.joblib")

    with open(models_dir / "preprocessor_metadata.json") as f:
        metadata = json.load(f)

    return (X_train, X_val, X_test, y_train, y_val, y_test,
            encoders, scaler, label_encoder, metadata)


def compute_class_weights(y: np.ndarray) -> Dict[int, float]:
    """Compute balanced class weights for imbalanced dataset."""
    classes = np.unique(y)
    weights = compute_class_weight('balanced', classes=classes, y=y)
    return dict(zip(classes, weights))


def train_random_forest(X_train: pd.DataFrame, y_train: np.ndarray,
                       class_weights: Dict[int, float] = None,
                       n_estimators: int = 500,
                       max_depth: int = None,
                       min_samples_split: int = 2,
                       min_samples_leaf: int = 1,
                       random_state: int = 42) -> RandomForestClassifier:
    """Train Random Forest classifier."""
    rf = RandomForestClassifier(
        n_estimators=n_estimators,
        max_depth=max_depth,
        min_samples_split=min_samples_split,
        min_samples_leaf=min_samples_leaf,
        class_weight=class_weights or 'balanced',
        random_state=random_state,
        n_jobs=-1,
        verbose=1
    )
    rf.fit(X_train, y_train)
    return rf


def train_xgboost(X_train: pd.DataFrame, y_train: np.ndarray,
                 class_weights: Dict[int, float] = None,
                 n_estimators: int = 500,
                 max_depth: int = 6,
                 learning_rate: float = 0.1,
                 subsample: float = 0.8,
                 colsample_bytree: float = 0.8,
                 random_state: int = 42) -> Any:
    """Train XGBoost classifier."""
    if not XGBOOST_AVAILABLE:
        raise ImportError("XGBoost not available")

    # Prepare sample weights for class balancing
    sample_weight = None
    if class_weights:
        sample_weight = np.array([class_weights[cls] for cls in y_train])

    xgb = XGBClassifier(
        n_estimators=n_estimators,
        max_depth=max_depth,
        learning_rate=learning_rate,
        subsample=subsample,
        colsample_bytree=colsample_bytree,
        random_state=random_state,
        n_jobs=-1,
        verbosity=1,
        eval_metric='mlogloss',
        objective='multi:softprob',
        num_class=len(np.unique(y_train))
    )
    xgb.fit(X_train, y_train, sample_weight=sample_weight)
    return xgb


def evaluate_model(model, X: pd.DataFrame, y: np.ndarray,
                  label_encoder, split_name: str) -> Dict[str, Any]:
    """Evaluate model on given split."""
    y_pred = model.predict(X)
    y_proba = model.predict_proba(X) if hasattr(model, "predict_proba") else None

    accuracy = accuracy_score(y, y_pred)
    macro_f1 = f1_score(y, y_pred, average='macro')
    weighted_f1 = f1_score(y, y_pred, average='weighted')

    # Top-k accuracy
    top_k_scores = {}
    if y_proba is not None:
        for k in [1, 3, 5]:
            if k <= y_proba.shape[1]:
                top_k_scores[f"top_{k}_accuracy"] = float(
                    top_k_accuracy_score(y, y_proba, k=k)
                )

    # Per-class metrics
    report = classification_report(y, y_pred, output_dict=True, zero_division=0)

    results = {
        "split": split_name,
        "accuracy": float(accuracy),
        "macro_f1": float(macro_f1),
        "weighted_f1": float(weighted_f1),
        "top_k_accuracy": top_k_scores,
        "classification_report": report,
    }

    print(f"\n{split_name} Evaluation:")
    print(f"  Accuracy:  {accuracy:.4f}")
    print(f"  Macro F1:  {macro_f1:.4f}")
    print(f"  Weighted F1: {weighted_f1:.4f}")
    for k, v in top_k_scores.items():
        print(f"  {k}: {v:.4f}")

    return results


def cross_validate_model(model, X: pd.DataFrame, y: np.ndarray,
                        cv: int = 5, random_state: int = 42) -> Dict[str, Any]:
    """Perform cross-validation."""
    cv_strategy = StratifiedKFold(n_splits=cv, shuffle=True, random_state=random_state)

    cv_scores = cross_val_score(model, X, y, cv=cv_strategy,
                                scoring='accuracy', n_jobs=-1)
    cv_f1_macro = cross_val_score(model, X, y, cv=cv_strategy,
                                   scoring='f1_macro', n_jobs=-1)
    cv_f1_weighted = cross_val_score(model, X, y, cv=cv_strategy,
                                      scoring='f1_weighted', n_jobs=-1)

    results = {
        "cv_accuracy_mean": float(cv_scores.mean()),
        "cv_accuracy_std": float(cv_scores.std()),
        "cv_f1_macro_mean": float(cv_f1_macro.mean()),
        "cv_f1_macro_std": float(cv_f1_macro.std()),
        "cv_f1_weighted_mean": float(cv_f1_weighted.mean()),
        "cv_f1_weighted_std": float(cv_f1_weighted.std()),
    }

    print(f"\nCross-Validation ({cv}-fold):")
    print(f"  Accuracy:  {results['cv_accuracy_mean']:.4f} (+/- {results['cv_accuracy_std']:.4f})")
    print(f"  Macro F1:  {results['cv_f1_macro_mean']:.4f} (+/- {results['cv_f1_macro_std']:.4f})")
    print(f"  Weighted F1: {results['cv_f1_weighted_mean']:.4f} (+/- {results['cv_f1_weighted_std']:.4f})")

    return results


def hyperparameter_tuning_rf(X_train: pd.DataFrame, y_train: np.ndarray,
                            cv: int = 3, random_state: int = 42) -> Dict[str, Any]:
    """Hyperparameter tuning for Random Forest using GridSearchCV."""
    param_grid = {
        'n_estimators': [200, 500, 800],
        'max_depth': [10, 20, None],
        'min_samples_split': [2, 5],
        'min_samples_leaf': [1, 2],
    }

    rf = RandomForestClassifier(
        class_weight='balanced',
        random_state=random_state,
        n_jobs=-1
    )

    grid_search = GridSearchCV(
        rf, param_grid, cv=StratifiedKFold(n_splits=cv, shuffle=True, random_state=random_state),
        scoring='f1_macro', n_jobs=-1, verbose=1
    )

    grid_search.fit(X_train, y_train)

    print(f"\nBest RF params: {grid_search.best_params_}")
    print(f"Best CV score: {grid_search.best_score_:.4f}")

    return {
        "best_params": grid_search.best_params_,
        "best_score": float(grid_search.best_score_),
        "best_estimator": grid_search.best_estimator_,
    }


def hyperparameter_tuning_xgb(X_train: pd.DataFrame, y_train: np.ndarray,
                             cv: int = 3, random_state: int = 42) -> Dict[str, Any]:
    """Hyperparameter tuning for XGBoost using GridSearchCV."""
    if not XGBOOST_AVAILABLE:
        raise ImportError("XGBoost not available")

    param_grid = {
        'n_estimators': [200, 500],
        'max_depth': [4, 6, 8],
        'learning_rate': [0.05, 0.1, 0.2],
        'subsample': [0.8, 1.0],
        'colsample_bytree': [0.8, 1.0],
    }

    xgb = XGBClassifier(
        random_state=random_state,
        n_jobs=-1,
        verbosity=0,
        eval_metric='mlogloss',
        objective='multi:softprob',
        num_class=len(np.unique(y_train))
    )

    grid_search = GridSearchCV(
        xgb, param_grid, cv=StratifiedKFold(n_splits=cv, shuffle=True, random_state=random_state),
        scoring='f1_macro', n_jobs=-1, verbose=1
    )

    grid_search.fit(X_train, y_train)

    print(f"\nBest XGB params: {grid_search.best_params_}")
    print(f"Best CV score: {grid_search.best_score_:.4f}")

    return {
        "best_params": grid_search.best_params_,
        "best_score": float(grid_search.best_score_),
        "best_estimator": grid_search.best_estimator_,
    }


def save_model(model, output_path: Path) -> None:
    """Save trained model."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, output_path)
    print(f"Model saved: {output_path}")


def save_results(results: Dict[str, Any], output_path: Path) -> None:
    """Save evaluation results."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w") as f:
        json.dump(results, f, indent=2, default=str)
    print(f"Results saved: {output_path}")


def main():
    parser = argparse.ArgumentParser(description="Train crop recommendation model")
    parser.add_argument("--data-dir", default="backend/ml/data/processed", help="Processed data directory")
    parser.add_argument("--models-dir", default="backend/ml/data/models", help="Preprocessor/models directory")
    parser.add_argument("--output-dir", default="backend/ml/models", help="Output directory for trained models")
    parser.add_argument("--model", choices=["rf", "xgb", "both"], default="both", help="Model to train")
    parser.add_argument("--tune", action="store_true", help="Run hyperparameter tuning")
    parser.add_argument("--cv", type=int, default=3, help="CV folds for tuning")
    parser.add_argument("--random-state", type=int, default=42, help="Random seed")

    args = parser.parse_args()

    data_dir = Path(args.data_dir)
    models_dir = Path(args.models_dir)
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 60)
    print("CROP RECOMMENDATION MODEL TRAINING")
    print("=" * 60)

    # Load data and preprocessor
    (X_train, X_val, X_test, y_train, y_val, y_test,
     encoders, scaler, label_encoder, metadata) = load_data_and_preprocessor(
        data_dir, models_dir
    )

    print(f"Train: {X_train.shape}, Val: {X_val.shape}, Test: {X_test.shape}")
    print(f"Classes: {label_encoder.classes_}")

    # Compute class weights
    class_weights = compute_class_weights(y_train)
    print(f"Class weights computed for {len(class_weights)} classes")

    all_results = {"metadata": metadata}

    # Train Random Forest
    if args.model in ["rf", "both"]:
        print("\n" + "=" * 60)
        print("TRAINING RANDOM FOREST")
        print("=" * 60)

        if args.tune:
            print("Running hyperparameter tuning...")
            rf_tune = hyperparameter_tuning_rf(X_train, y_train, cv=args.cv, random_state=args.random_state)
            rf = rf_tune["best_estimator"]
        else:
            rf = train_random_forest(X_train, y_train, class_weights=class_weights, random_state=args.random_state)

        # Cross-validation
        rf_cv = cross_validate_model(rf, X_train, y_train, cv=5, random_state=args.random_state)

        # Evaluate on splits
        rf_train = evaluate_model(rf, X_train, y_train, label_encoder, "Train")
        rf_val = evaluate_model(rf, X_val, y_val, label_encoder, "Validation")
        rf_test = evaluate_model(rf, X_test, y_test, label_encoder, "Test")

        # Save model
        save_model(rf, output_dir / "random_forest.joblib")

        all_results["random_forest"] = {
            "cv": rf_cv,
            "train": rf_train,
            "val": rf_val,
            "test": rf_test,
        }

    # Train XGBoost
    if args.model in ["xgb", "both"] and XGBOOST_AVAILABLE:
        print("\n" + "=" * 60)
        print("TRAINING XGBOOST")
        print("=" * 60)

        if args.tune:
            print("Running hyperparameter tuning...")
            xgb_tune = hyperparameter_tuning_xgb(X_train, y_train, cv=args.cv, random_state=args.random_state)
            xgb = xgb_tune["best_estimator"]
        else:
            xgb = train_xgboost(X_train, y_train, class_weights=class_weights, random_state=args.random_state)

        # Cross-validation
        xgb_cv = cross_validate_model(xgb, X_train, y_train, cv=5, random_state=args.random_state)

        # Evaluate on splits
        xgb_train = evaluate_model(xgb, X_train, y_train, label_encoder, "Train")
        xgb_val = evaluate_model(xgb, X_val, y_val, label_encoder, "Validation")
        xgb_test = evaluate_model(xgb, X_test, y_test, label_encoder, "Test")

        # Save model
        save_model(xgb, output_dir / "xgboost.joblib")

        all_results["xgboost"] = {
            "cv": xgb_cv,
            "train": xgb_train,
            "val": xgb_val,
            "test": xgb_test,
        }

    elif args.model in ["xgb", "both"] and not XGBOOST_AVAILABLE:
        print("\nSkipping XGBoost: not installed")

    # Save results
    save_results(all_results, output_dir / "training_results.json")

    print("\n" + "=" * 60)
    print("TRAINING COMPLETED")
    print("=" * 60)
    print(f"Models saved to: {output_dir}")
    print(f"Results saved to: {output_dir / 'training_results.json'}")


if __name__ == "__main__":
    main()
