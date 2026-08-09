# AgriOrchard AI - Machine Learning Pipeline Documentation

This directory contains the machine learning pipeline for **AgriOrchard AI** (Smart Crop Recommendation & Land Analysis System).

## 📁 Directory Structure

```
ml/
├── data/
│   ├── raw/                           # Raw input datasets (.csv, .xlsx)
│   └── processed/                     # Cleaned, engineered feature datasets
├── notebooks/
│   └── eda_and_training.ipynb         # Jupyter notebook for EDA and exploratory training
├── pipelines/
│   ├── __init__.py
│   └── preprocess.py                  # Reusable preprocessing & feature engineering pipeline
├── models/                            # Serialized fitted pipeline and model weights (.pkl)
│   ├── preprocessor.pkl
│   ├── label_encoder.pkl
│   ├── crop_recommender_rf.pkl
│   ├── crop_recommender_xgb.pkl
│   └── best_crop_recommender.pkl
└── training/
    ├── __init__.py
    └── train_crop_model.py            # End-to-end model training, tuning, & evaluation script
```

---

## 🛠️ Requirements & Installation

Make sure required Python packages are installed (defined in `backend/requirements.txt`):

```bash
pip install pandas numpy scipy scikit-learn joblib xgboost lightgbm fastapi uvicorn pydantic
```

---

## 🚀 How to Run Model Training

To train all crop recommendation models (Random Forest, XGBoost, Gradient Boosting), perform hyperparameter tuning, evaluate metrics, and export artifacts:

```bash
# Run training on default dataset (data/ai_iot_agri_dataset.csv)
python ml/training/train_crop_model.py

# Run quick training without hyperparameter search (for fast testing)
python ml/training/train_crop_model.py --no_tune

# Train on a new custom dataset path and target column
python ml/training/train_crop_model.py --data_path data/new_dataset.csv --target_col best_crop
```

---

## 🔄 How to Ingest a New Dataset Later

1. Place your new dataset CSV or Excel file in `data/` or `ml/data/raw/`.
2. Ensure it contains soil parameters ($N, P, K, \text{pH}, \text{moisture}, \text{EC}$), climate data ($T, \text{RH}, \text{rainfall}$), and a target column (e.g. `crop`, `best_crop`, or `recommended_crop`).
3. The `clean_raw_data()` method in `ml/pipelines/preprocess.py` automatically handles column name mapping, whitespace trimming, casing unification, missing value imputation, and feature engineering.
4. Execute `python ml/training/train_crop_model.py --data_path <path-to-new-file>` to train models on the updated dataset.

---

## 📊 Model Evaluation Metrics

The training script automatically evaluates models on stratified Test sets and prints:
- **Accuracy**: Overall classification accuracy.
- **Macro F1-Score**: Evaluates performance across balanced crop classes.
- **Weighted F1-Score**: Overall class-weighted performance.
- **Top-3 Accuracy**: Measures whether the true best crop is within the top-3 predicted model recommendations.
- **Confusion Matrix**: Full breakdown of true vs predicted crops.

---

## 🔌 FastAPI Microservice Integration

Model weights are automatically synced to `backend/models/`. You can use `backend/app/api_recommendation_example.py` to serve real-time predictions:

```bash
uvicorn backend.app.api_recommendation_example:app --reload --port 8000
```

### Example Endpoint Call (`POST /predict-crop`):

```json
{
  "state": "Nagaland",
  "district": "Kohima",
  "soil_ph": 6.5,
  "n_level_mg_kg": 90.0,
  "p_level_mg_kg": 45.0,
  "k_level_mg_kg": 120.0,
  "soil_moisture_percent": 55.0,
  "soil_ec_dS_per_m": 1.2,
  "air_temperature_c": 24.5,
  "relative_humidity_percent": 65.0,
  "rainfall_mm_last_24h": 85.0
}
```

### Example Response:

```json
{
  "primary_recommended_crop": "Papaya",
  "confidence_score": 0.845,
  "top_3_recommendations": [
    { "crop": "Papaya", "probability": 0.845 },
    { "crop": "Pomegranate", "probability": 0.120 },
    { "crop": "Banana", "probability": 0.035 }
  ],
  "status": "success"
}
```

---

## 📈 Updating Models with New Data

When fresh field measurements or new dataset releases arrive:
1. Re-run `python ml/training/train_crop_model.py`.
2. The script will re-fit feature scalers, categorical encoders, and crop classifiers.
3. Updated pickle weights will automatically replace `ml/models/*.pkl` and `backend/models/*.pkl`.
4. Restart your FastAPI backend server to load the updated models into memory.
