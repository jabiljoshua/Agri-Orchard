"""
AgriOrchard AI - Crop Model Training & Evaluation Script

This script executes the complete machine learning pipeline:
1. Loads raw crop/soil/climate dataset
2. Runs cleaning, feature engineering, scaling, and categorical encoding
3. Splits data into Train, Validation, and Test sets with stratification
4. Trains multiple ML algorithms (Random Forest, XGBoost, Gradient Boosting)
5. Performs hyperparameter tuning using GridSearchCV / RandomizedSearchCV
6. Evaluates models on Test set using Accuracy, Macro F1, Confusion Matrix, and Top-3 Crop Accuracy
7. Serializes fitted preprocessor and trained models to `ml/models/` and `backend/models/`
"""

import os
import sys
import time
import argparse
import shutil
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple

from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    classification_report,
    confusion_matrix,
    top_k_accuracy_score
)
from sklearn.model_selection import GridSearchCV, RandomizedSearchCV

# Try importing XGBoost & LightGBM with graceful fallbacks
try:
    from xgboost import XGBClassifier
    HAS_XGB = True
except ImportError:
    HAS_XGB = False
    print("Notice: XGBoost not installed. Training will proceed with Scikit-Learn models.")

try:
    from lightgbm import LGBMClassifier
    HAS_LGBM = True
except ImportError:
    HAS_LGBM = False

# Import local preprocessing pipeline
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))
from ml.pipelines.preprocess import AgriCropPreprocessor, prepare_train_val_test_splits


def evaluate_model(
    model: Any,
    X_val: np.ndarray,
    y_val: np.ndarray,
    X_test: np.ndarray,
    y_test: np.ndarray,
    label_encoder: Any,
    model_name: str = "Model"
) -> Dict[str, Any]:
    """
    Evaluates a trained classifier on Validation and Test sets.
    Computes Accuracy, F1-scores, Confusion Matrix, and Top-3 Crop Accuracy.
    """
    print(f"\n==========================================")
    print(f"   Evaluating {model_name}")
    print(f"==========================================")
    
    # Predict on Validation Set
    val_preds = model.predict(X_val)
    val_acc = accuracy_score(y_val, val_preds)
    val_f1_macro = f1_score(y_val, val_preds, average='macro')
    
    # Predict on Test Set
    test_preds = model.predict(X_test)
    test_acc = accuracy_score(y_test, test_preds)
    test_f1_macro = f1_score(y_test, test_preds, average='macro')
    test_f1_weighted = f1_score(y_test, test_preds, average='weighted')
    
    # Top-3 Accuracy score (if model supports predict_proba)
    top3_acc = None
    if hasattr(model, "predict_proba"):
        try:
            test_probs = model.predict_proba(X_test)
            top3_acc = top_k_accuracy_score(y_test, test_probs, k=min(3, test_probs.shape[1]))
        except Exception as e:
            print(f"Could not compute top-3 accuracy: {e}")
            
    print(f"Val Accuracy:       {val_acc * 100:.2f}%")
    print(f"Val F1 (Macro):     {val_f1_macro:.4f}")
    print(f"Test Accuracy:      {test_acc * 100:.2f}%")
    print(f"Test F1 (Macro):    {test_f1_macro:.4f}")
    print(f"Test F1 (Weighted): {test_f1_weighted:.4f}")
    if top3_acc is not None:
        print(f"Test Top-3 Acc:     {top3_acc * 100:.2f}%")
        
    class_names = [str(cls) for cls in label_encoder.classes_]
    print("\nClassification Report (Test Set):")
    print(classification_report(y_test, test_preds, target_names=class_names, zero_division=0))
    
    cm = confusion_matrix(y_test, test_preds)
    
    metrics = {
        'model_name': model_name,
        'val_accuracy': val_acc,
        'val_f1_macro': val_f1_macro,
        'test_accuracy': test_acc,
        'test_f1_macro': test_f1_macro,
        'test_f1_weighted': test_f1_weighted,
        'top3_accuracy': top3_acc,
        'confusion_matrix': cm
    }
    return metrics


def train_random_forest(
    X_train: np.ndarray,
    y_train: np.ndarray,
    tune_hyperparams: bool = True
) -> RandomForestClassifier:
    """
    Trains and tunes a Random Forest Classifier.
    """
    print("\n--- Training Random Forest Classifier ---")
    if not tune_hyperparams:
        rf = RandomForestClassifier(n_estimators=100, max_depth=15, random_state=42, n_jobs=-1)
        rf.fit(X_train, y_train)
        return rf
        
    param_grid = {
        'n_estimators': [50, 100, 150],
        'max_depth': [10, 15, 20, None],
        'min_samples_split': [2, 5],
        'criterion': ['gini', 'entropy']
    }
    
    rf_base = RandomForestClassifier(random_state=42, n_jobs=-1)
    grid_search = GridSearchCV(
        estimator=rf_base,
        param_grid=param_grid,
        cv=3,
        scoring='f1_macro',
        n_jobs=-1,
        verbose=1
    )
    grid_search.fit(X_train, y_train)
    print(f"Best Random Forest Parameters: {grid_search.best_params_}")
    return grid_search.best_estimator_


def train_xgboost(
    X_train: np.ndarray,
    y_train: np.ndarray,
    tune_hyperparams: bool = True
) -> Any:
    """
    Trains and tunes an XGBoost Classifier.
    """
    if not HAS_XGB:
        return None
        
    print("\n--- Training XGBoost Classifier ---")
    num_classes = len(np.unique(y_train))
    
    xgb_base = XGBClassifier(
        objective='multi:softprob' if num_classes > 2 else 'binary:logistic',
        eval_metric='mlogloss' if num_classes > 2 else 'logloss',
        random_state=42,
        tree_method='hist',
        n_jobs=-1
    )
    
    if not tune_hyperparams:
        xgb_base.fit(X_train, y_train)
        return xgb_base
        
    param_distributions = {
        'n_estimators': [50, 100, 150],
        'max_depth': [3, 6, 9],
        'learning_rate': [0.03, 0.1, 0.2],
        'subsample': [0.8, 1.0],
        'colsample_bytree': [0.8, 1.0]
    }
    
    search = RandomizedSearchCV(
        estimator=xgb_base,
        param_distributions=param_distributions,
        n_iter=6,
        cv=3,
        scoring='f1_macro',
        n_jobs=-1,
        random_state=42,
        verbose=1
    )
    search.fit(X_train, y_train)
    print(f"Best XGBoost Parameters: {search.best_params_}")
    return search.best_estimator_


def train_gradient_boosting(
    X_train: np.ndarray,
    y_train: np.ndarray
) -> HistGradientBoostingClassifier:
    """
    Trains a Scikit-Learn HistGradientBoostingClassifier (optimized for large datasets).
    """
    print("\n--- Training HistGradientBoosting Classifier ---")
    gb = HistGradientBoostingClassifier(max_iter=100, max_depth=10, random_state=42)
    gb.fit(X_train, y_train)
    return gb


def main(data_path: str, target_col: str = 'crop', tune: bool = True):
    """
    Main training workflow execution.
    """
    print(f"Starting AgriOrchard AI Training Pipeline...")
    print(f"Dataset path: {data_path}")
    
    # 1. Load Data
    raw_df = pd.read_csv(data_path) if data_path.endswith('.csv') else pd.read_excel(data_path)
    
    # 2. Preprocess & Feature Engineering
    preprocessor = AgriCropPreprocessor(scaler_type='standard')
    X_raw, y_raw = preprocessor.prepare_data(raw_df, target_col=target_col)
    
    X_trans, y_encoded = preprocessor.fit_transform(X_raw, y_raw)
    
    # 3. Train/Val/Test Split
    X_train, X_val, X_test, y_train, y_val, y_test = prepare_train_val_test_splits(
        X_trans, y_encoded, test_size=0.15, val_size=0.15, random_state=42
    )
    
    # 4. Train Models
    models_dict = {}
    train_times = {}
    
    # Model 1: Random Forest
    _t0 = time.perf_counter()
    rf_model = train_random_forest(X_train, y_train, tune_hyperparams=tune)
    train_times['Random Forest'] = time.perf_counter() - _t0
    models_dict['Random Forest'] = (rf_model, 'crop_recommender_rf.pkl')
    
    # Model 2: XGBoost
    if HAS_XGB:
        _t0 = time.perf_counter()
        xgb_model = train_xgboost(X_train, y_train, tune_hyperparams=tune)
        train_times['XGBoost'] = time.perf_counter() - _t0
        if xgb_model is not None:
            models_dict['XGBoost'] = (xgb_model, 'crop_recommender_xgb.pkl')
            
    # Model 3: Gradient Boosting
    _t0 = time.perf_counter()
    gb_model = train_gradient_boosting(X_train, y_train)
    train_times['Gradient Boosting'] = time.perf_counter() - _t0
    models_dict['Gradient Boosting'] = (gb_model, 'crop_recommender_gb.pkl')
    
    # 5. Evaluate All Models
    best_model_name = None
    best_f1 = -1.0
    best_model_obj = None
    
    eval_results = []
    for m_name, (m_obj, file_name) in models_dict.items():
        metrics = evaluate_model(m_obj, X_val, y_val, X_test, y_test, preprocessor.label_encoder, model_name=m_name)
        eval_results.append(metrics)
        
        # Track overall best model
        if metrics['test_f1_macro'] > best_f1:
            best_f1 = metrics['test_f1_macro']
            best_model_name = m_name
            best_model_obj = m_obj

    print(f"\n==========================================")
    print(f"   BEST MODEL SELECTED: {best_model_name}")
    print(f"   Test Macro F1: {best_f1:.4f}")
    print(f"==========================================")

    print("\n--- TRAIN TIME (wall-clock, incl. hyperparameter search) ---")
    for m_name, t_sec in train_times.items():
        print(f"{m_name}: {t_sec:.2f} s ({t_sec / 60:.2f} min)")

    # 6. Save Artifacts to ml/models/ and backend/models/
    ml_models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '../models'))
    backend_models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../backend/models'))
    
    os.makedirs(ml_models_dir, exist_ok=True)
    os.makedirs(backend_models_dir, exist_ok=True)
    
    # Save Preprocessor and Label Encoder
    preprocessor_file = os.path.join(ml_models_dir, 'preprocessor.pkl')
    label_encoder_file = os.path.join(ml_models_dir, 'label_encoder.pkl')
    preprocessor.save(preprocessor_file, label_encoder_file)
    
    # Save individual models
    for m_name, (m_obj, file_name) in models_dict.items():
        ml_dest = os.path.join(ml_models_dir, file_name)
        joblib.dump(m_obj, ml_dest)
        print(f"Saved {m_name} to '{ml_dest}'")

    # Save Best Model as best_crop_recommender.pkl
    best_model_dest = os.path.join(ml_models_dir, 'best_crop_recommender.pkl')
    joblib.dump(best_model_obj, best_model_dest)
    print(f"Saved Best Model ({best_model_name}) to '{best_model_dest}'")
    
    # Sync all files to backend/models/
    for item in os.listdir(ml_models_dir):
        s_path = os.path.join(ml_models_dir, item)
        d_path = os.path.join(backend_models_dir, item)
        if os.path.isfile(s_path):
            shutil.copy2(s_path, d_path)
            print(f"Synced '{item}' to backend/models/")
            
    print("\nTraining Pipeline Completed Successfully!")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="AgriOrchard AI Crop Model Trainer")
    parser.add_argument('--data_path', type=str, default=None, help="Path to input dataset CSV/Excel")
    parser.add_argument('--target_col', type=str, default='crop', help="Target crop recommendation column")
    parser.add_argument('--no_tune', action='store_true', help="Disable hyperparameter grid search for faster run")
    
    args = parser.parse_args()
    
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
    
    if args.data_path is None:
        possible_paths = [
            os.path.join(project_root, 'data', 'crop_recommendation', 'ai_iot_agri_dataset.csv'),
            os.path.join(project_root, 'data', 'ai_iot_agri_dataset.csv'),
        ]
        dataset_full_path = next((p for p in possible_paths if os.path.exists(p)), possible_paths[0])
    else:
        dataset_full_path = os.path.join(project_root, args.data_path) if not os.path.isabs(args.data_path) else args.data_path
    
    main(data_path=dataset_full_path, target_col=args.target_col, tune=not args.no_tune)
