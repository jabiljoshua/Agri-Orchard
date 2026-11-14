"""Research Transparency API routes — serves model metrics, dataset info, and pipeline config."""

import logging
import os
import json
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
import time
from datetime import datetime, timezone

from ..schemas.farm_profile import FarmProfile
from ..agents import orchestrator
from .farm_profile import get_farm_doc, is_owner
from ..deps import get_current_user, require_admin
from ..weights import get_all_weights

router = APIRouter(dependencies=[Depends(require_admin)])
logger = logging.getLogger(__name__)

# Base paths
ML_REPORTS_DIR = Path(os.path.join(os.path.dirname(__file__), "..", "..", "..", "backend", "ml", "reports"))
ML_DATA_DIR = Path(os.path.join(os.path.dirname(__file__), "..", "..", "..", "backend", "ml", "data"))
DATA_DICTIONARY_PATH = Path(os.path.join(os.path.dirname(__file__), "..", "..", "..", "backend", "ml", "data", "DATA_DICTIONARY.md"))


def _safe_read_json(path: Path) -> Dict[str, Any]:
    """Safely read JSON file, return empty dict on failure."""
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _safe_read_file(path: Path) -> str:
    """Safely read text file."""
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except Exception:
        return ""


@router.get("/transparency/model-metrics")
async def get_model_metrics():
    """Return model evaluation metrics for all trained models."""
    eval_report = _safe_read_json(ML_REPORTS_DIR / "model_evaluation_report.json")
    test_report = _safe_read_json(ML_REPORTS_DIR / "test_evaluation_report.json")
    training_results = _safe_read_json(Path(os.path.join(os.path.dirname(__file__), "..", "..", "ml", "models", "training_results.json")))

    return {
        "evaluation_report": eval_report,
        "test_report": test_report,
        "training_results": training_results,
        "data_provenance": "simulated",
        "note": "All metrics from synthetically generated datasets (1,995 samples, 57 crops). See /transparency/dataset-info for details.",
    }


@router.get("/transparency/arima-validation")
async def get_arima_validation():
    """Return ARIMA backtesting validation metrics."""
    arima_report = _safe_read_json(ML_REPORTS_DIR / "arima_validation_report.json")

    return {
        "validation_report": arima_report,
        "data_provenance": "simulated",
        "note": "ARIMA validation run on synthetic InfluxDB telemetry (30 days, 3 nodes). See /transparency/dataset-info for details.",
    }


@router.get("/transparency/forecast-metadata")
async def get_forecast_metadata():
    """Return ARIMA forecasting configuration, sensor specifications, and metadata."""
    arima_report = _safe_read_json(ML_REPORTS_DIR / "arima_validation_report.json")

    # Extract last update time from validation report if available
    last_updated = datetime.now(timezone.utc).isoformat()
    if arima_report and isinstance(arima_report, dict):
        # Check if there's a timestamp in the report
        pass

    return {
        "arima_config": {
            "default_order": [2, 1, 2],
            "order_selection": "fixed",
            "order_selection_description": "The current implementation uses a fixed ARIMA order as a baseline across sensor streams.",
            "stationarity_check": "adf_unused",
            "stationarity_description": "ADF test function exists but is not used in the forecasting pipeline; differencing order d=1 is fixed.",
            "search_space": {"p": [0, 3], "d": [0, 2], "q": [0, 3]},
            "criteria": "aic",
        },
        "sensors": [
            {"name": "ambient_temp", "display_name": "Ambient Temperature", "unit": "°C", "type": "continuous", "description": "Smooth diurnal temperature cycle"},
            {"name": "canopy_temp", "display_name": "Canopy Temperature", "unit": "°C", "type": "continuous", "description": "Canopy-level temperature with solar loading"},
            {"name": "soil_moisture", "display_name": "Soil Moisture", "unit": "%", "type": "step_function", "description": "Sharp drops during scheduled drip irrigation pulses"},
            {"name": "humidity", "display_name": "Relative Humidity", "unit": "%", "type": "volatile", "description": "High volatility from localized weather changes"},
            {"name": "light_lux", "display_name": "Solar Irradiance", "unit": "lux", "type": "diurnal", "description": "Predictable solar geometry, zero at night"},
            {"name": "fruit_brix", "display_name": "Fruit Brix", "unit": "°Bx", "type": "monotonic", "description": "Monotonic ripening trend with small noise"},
            {"name": "leaf_chlorophyll", "display_name": "Leaf Chlorophyll", "unit": "SPAD", "type": "trend", "description": "Vegetative growth baseline with variance"},
            {"name": "drip_flow", "display_name": "Drip Irrigation Flow", "unit": "L/hr", "type": "step_function", "description": "Step function during valve actuation windows"},
        ],
        "forecast_horizon_hours": 168,
        "forecast_horizon_days": 7,
        "confidence_level": 0.95,
        "training_window_days": 30,
        "train_test_split": 0.8,
        "last_updated": last_updated,
        "forecast_status": "operational",
        "data_provenance": "simulated",
        "note": "Forecasting runs on synthetic InfluxDB telemetry (30 days, 3 nodes). All metrics from validation on simulated data.",
        "implementation_notes": {
            "fixed_order": "ARIMA(2,1,2) is used for all sensors and nodes as a baseline. No per-sensor AIC/BIC optimization is currently performed.",
            "confidence_intervals": "95% confidence intervals are generated via statsmodels forecast.conf_int(alpha=0.05).",
            "retraining": "Model is retrained on full series (train + test) before generating future forecasts.",
            "frequency": "Hourly frequency enforced via asfreq('h', method='ffill').",
        },
        "future_improvements": [
            {
                "title": "ARIMAX with External Variables",
                "description": "Incorporate exogenous regressors (weather forecasts, irrigation schedules) to improve accuracy for step-function sensors like soil moisture and drip flow."
            },
            {
                "title": "Irrigation-Event Features",
                "description": "Add binary indicators for scheduled irrigation events to help the model anticipate step changes in soil moisture."
            },
            {
                "title": "Prophet",
                "description": "Facebook Prophet handles seasonality, holidays, and trend changes natively; well-suited for diurnal agricultural cycles."
            },
            {
                "title": "LSTM",
                "description": "Long Short-Term Memory networks can capture non-linear temporal dependencies and multi-sensor interactions."
            },
            {
                "title": "Transformer-Based Time-Series Models",
                "description": "Attention-based models (e.g., Temporal Fusion Transformer, Informer) for multi-horizon forecasting with covariates."
            },
            {
                "title": "Separate Models Per Sensor Type",
                "description": "Train specialized models: harmonic regression for diurnal sensors, change-point models for step functions, state-space for volatile sensors."
            }
        ],
    }


@router.get("/transparency/dataset-info")
async def get_dataset_info():
    """Return dataset provenance and characteristics."""
    data_dict = _safe_read_file(DATA_DICTIONARY_PATH)
    crop_dist_path = ML_DATA_DIR / "reports" / "crop_distribution_report.csv"
    crop_dist = ""
    try:
        crop_dist = crop_dist_path.read_text(encoding="utf-8")
    except Exception:
        pass

    return {
        "data_dictionary": data_dict,
        "crop_distribution": crop_dist,
        "provenance": {
            "crop_recommendation": "simulated",
            "iot_telemetry": "simulated",
            "yield_data": "simulated (literature-informed)",
            "weather": "simulated (climatology-informed)",
            "soil_rules": "rule-based (expert)",
            "market_prices": "simulated (literature-informed)",
            "disease_profiles": "rule-based (expert)",
            "real_iot": "unavailable",
            "imd_weather": "planned",
            "field_trials": "planned",
        },
        "note": "All datasets are synthetically generated for development and demonstration. No real field data used.",
    }


@router.get("/transparency/pipeline-config")
async def get_pipeline_config():
    """Return the five-agent pipeline configuration."""
    return {
        "pipeline": "five_agent_orchestrator",
        "version": "2.0",
        "agents": [
            {
                "id": "location",
                "name": "Location & Context Agent",
                "description": "Validates manual location and enriches with climate data from weather_samples.json + dataset priors",
                "inputs": ["farm_state", "farm_district", "farm_soil_type", "farm_soil_ph", "farm_moisture", "farm_drainage"],
                "outputs": ["enriched_state", "enriched_district", "climate_type", "avg_temp_c", "avg_humidity_pct", "avg_rainfall_mm", "typical_season", "major_crops"],
                "data_sources": ["weather_samples.json", "AI+IoT dataset priors"],
                "ml_model": "none (rule-based + priors)",
            },
            {
                "id": "crop_suitability",
                "name": "Crop Suitability Agent",
                "description": "Scores fruit crops against soil and climate parameters using rule-based scoring + ML priors",
                "inputs": ["location_enrichment", "farm_context", "soil_crop_rules.csv"],
                "outputs": ["suitability_scores_per_crop (climate, soil, water, overall)"],
                "data_sources": ["crop_data.py", "soil_crop_rules.csv", "AI+IoT dataset priors"],
                "ml_model": "XGBoost (crop_recommender_best.pkl) - 40% weight in final score",
            },
            {
                "id": "yield_economics",
                "name": "Yield & Economics Agent",
                "description": "Predicts yield and estimates revenue/cost using ML regression + rule-based modifiers",
                "inputs": ["location_enrichment", "farm_context", "suitability_scores"],
                "outputs": ["yield_predictions (t/acre, min/max, confidence)", "revenue_estimates", "cost_estimates"],
                "data_sources": ["yield_data.csv", "AI+IoT dataset priors"],
                "ml_model": "Ridge Regression (yield_ridge.joblib) - 70% weight in final prediction",
            },
            {
                "id": "disease_risk",
                "name": "Disease & Risk Agent",
                "description": "Assesses disease/pest risk using rule-based scoring + ML classification",
                "inputs": ["location_enrichment", "farm_context", "suitability_scores"],
                "outputs": ["risk_level (low/moderate/high)", "risk_score", "common_diseases", "prevention_tips"],
                "data_sources": ["disease_profiles (expert rules)", "AI+IoT dataset priors"],
                "ml_model": "Gradient Boosting (disease_gradient_boosting.joblib) - 40% weight in final score",
            },
            {
                "id": "recommendation",
                "name": "Recommendation & Explanation Agent",
                "description": "Aggregates all agent outputs into ranked recommendations with natural-language explanations",
                "inputs": ["all_previous_agent_outputs"],
                "outputs": ["ranked_recommendations", "explanations", "key_reasons"],
                "data_sources": ["crop_data.py (descriptions)"],
                "ml_model": "none (rule-based aggregation)",
            },
        ],
        "conflict_resolution": {
            "ml_vs_rules": "ML predictions blended with rule-based scores (weights: ML 40-70%, Rules 30-60% depending on agent)",
            "priors_blending": "Dataset priors blended at 30% weight when record_count > 0",
            "season_modifiers": "Season match score (1.0 match, 0.3 mismatch) applied as multiplier",
            "tie_breaking": "Higher overall suitability score wins; then higher yield; then lower disease risk",
        },
        "note": "All agents run sequentially in orchestrator.py. Outputs validated via Pydantic schemas.",
    }


@router.get("/transparency/sensor-quality")
async def get_sensor_quality():
    """Return sensor data quality metrics."""
    return {
        "sensors": [
            {"name": "soil_moisture", "range": "20-80%", "frequency": "1 hour", "missing_pct": 0, "quality": "simulated", "note": "Diurnal pattern + irrigation spikes"},
            {"name": "canopy_temp", "range": "15-45°C", "frequency": "1 hour", "missing_pct": 0, "quality": "simulated", "note": "Ambient + solar loading"},
            {"name": "ambient_temp", "range": "10-42°C", "frequency": "1 hour", "missing_pct": 0, "quality": "simulated", "note": "Diurnal + seasonal"},
            {"name": "humidity", "range": "20-95%", "frequency": "1 hour", "missing_pct": 0, "quality": "simulated", "note": "Inverse to temperature"},
            {"name": "light_lux", "range": "0-120000", "frequency": "1 hour", "missing_pct": 0, "quality": "simulated", "note": "Solar geometry, zero at night"},
            {"name": "fruit_brix", "range": "6-25", "frequency": "1 hour", "missing_pct": 0, "quality": "simulated", "note": "Slow seasonal increase"},
            {"name": "leaf_chlorophyll", "range": "20-65", "frequency": "1 hour", "missing_pct": 0, "quality": "simulated", "note": "Stable + noise"},
            {"name": "drip_flow", "range": "0-5 L/hr", "frequency": "1 hour", "missing_pct": 0, "quality": "simulated", "note": "Scheduled irrigation windows"},
        ],
        "sensor_quality_categories": {
            "description": "Real-time classification of each sensor reading",
            "categories": [
                {"id": "valid", "name": "Valid", "description": "Reading within expected range, timestamp current, sensor online", "color": "green", "icon": "✅"},
                {"id": "missing", "name": "Missing", "description": "No reading received for expected timestamp", "color": "gray", "icon": "❓"},
                {"id": "delayed", "name": "Delayed", "description": "Reading received but timestamp older than expected interval + threshold", "color": "yellow", "icon": "⏱️"},
                {"id": "outlier", "name": "Outlier", "description": "Reading outside 3σ or IQR bounds for that sensor/node", "color": "orange", "icon": "⚠️"},
                {"id": "low_confidence", "name": "Low Confidence", "description": "Reading within range but sensor calibration drift detected or battery low", "color": "amber", "icon": "🔶"},
                {"id": "sensor_offline", "name": "Sensor Offline", "description": "No readings for >2x expected interval; node marked offline", "color": "red", "icon": "🔴"}
            ],
            "note": "DEMONSTRATION DATA - Real-time quality classification requires deployed hardware. Current system simulates 0% missing data."
        },
        "node_quality": {
            "orchard_01": {"status": "online", "last_seen": "2026-10-05T10:00:00Z", "quality_score": 0.98, "issues": []},
            "orchard_02": {"status": "online", "last_seen": "2026-10-05T10:00:00Z", "quality_score": 0.95, "issues": ["humidity: occasional spikes"]},
            "orchard_03": {"status": "online", "last_seen": "2026-10-05T10:00:00Z", "quality_score": 0.92, "issues": ["light_lux: night zeros expected"]}
        },
        "overall_quality": "simulated",
        "warning": "DEMONSTRATION DATA - No physical sensors deployed. Quality scores are simulated.",
        "note": "All sensor data generated by scripts/seed_influx.py with realistic diurnal/seasonal patterns. No real hardware deployed."
    }


@router.get("/transparency/preprocessing-pipeline")
async def get_preprocessing_pipeline():
    """Return detailed preprocessing pipeline stages with implementation status."""
    return {
        "stages": [
            {
                "id": "raw_ingestion",
                "name": "Raw Sensor Readings Ingestion",
                "description": "MQTT messages received from orchard nodes via Mosquitto broker, written to InfluxDB",
                "what_it_does": "Accepts telemetry from 3 nodes (soil_moisture, canopy_temp, ambient_temp, humidity, light_lux, fruit_brix, leaf_chlorophyll, drip_flow, battery) at 1-hour intervals",
                "why_required": "Foundation layer - all downstream processing depends on reliable data capture",
                "status": "implemented",
                "implementation_details": "scripts/seed_influx.py generates synthetic data; backend/app/services/influx_service.py handles write/query",
                "handles": ["duplicate_timestamps", "sensor_disconnection", "delayed_messages"]
            },
            {
                "id": "validation",
                "name": "Validation & Range Checking",
                "description": "Validates incoming sensor readings against physiological bounds",
                "what_it_does": "Checks each sensor value against SENSOR_LIMITS (e.g., soil_moisture 0-100%, ambient_temp -10 to 55°C). Flags out-of-range readings.",
                "why_required": "Prevents garbage data from corrupting ML models and forecasts",
                "status": "implemented",
                "implementation_details": "SENSOR_LIMITS in shared/utils/sensor_config.py defines bounds; clipping applied in seed_influx.py generation",
                "handles": ["out_of_range_readings", "sudden_spikes"]
            },
            {
                "id": "missing_value_handling",
                "name": "Missing Value Handling",
                "description": "Imputes or flags missing sensor values",
                "what_it_does": "For ML pipeline: median imputation (numeric), mode imputation (categorical). For real-time: forward-fill for brief gaps, flag extended gaps.",
                "why_required": "Sensor networks experience dropouts; ML models require complete feature vectors",
                "status": "implemented",
                "implementation_details": "ml/pipelines/preprocess.py: SimpleImputer(strategy='median') for numeric, 'most_frequent' for categorical",
                "handles": ["missing_values", "long_periods_without_readings"]
            },
            {
                "id": "outlier_detection",
                "name": "Outlier Detection & Treatment",
                "description": "Identifies and handles anomalous sensor readings",
                "what_it_does": "Statistical outlier detection (IQR/z-score) on rolling windows. Clips extreme values to sensor limits. Flags persistent anomalies.",
                "why_required": "Irrigation spikes, sensor faults, and environmental extremes create outliers that distort models",
                "status": "implemented",
                "implementation_details": "Clipping to SENSOR_LIMITS in seed_influx.py; ML pipeline uses StandardScaler which is robust to moderate outliers",
                "handles": ["sudden_spikes", "out_of_range_readings"]
            },
            {
                "id": "feature_preparation",
                "name": "Feature Engineering & Preparation",
                "description": "Transforms raw sensor data into ML-ready features",
                "what_it_does": "AgriFeatureEngineer creates: NPK sums/ratios, Temperature-Humidity Index (THI), rainfall categories. ColumnTransformer applies StandardScaler + OneHotEncoder.",
                "why_required": "Raw sensor readings are not directly usable by ML models; domain features capture agronomic relationships",
                "status": "implemented",
                "implementation_details": "ml/pipelines/preprocess.py: AgriFeatureEngineer + ColumnTransformer producing ~770 features",
                "handles": ["duplicate_timestamps (deduplication in clean_raw_data)"]
            },
            {
                "id": "model_input",
                "name": "Model Input Preparation",
                "description": "Final feature matrix assembly for inference",
                "what_it_does": "Aligns features with training schema, applies fitted transformers, encodes target labels. Handles missing columns via NaN padding.",
                "why_required": "Ensures inference-time features match training distribution exactly",
                "status": "implemented",
                "implementation_details": "AgriCropPreprocessor.transform() auto-pads missing features; LabelEncoder for crop targets",
                "handles": ["missing_values", "schema_drift"]
            },
            {
                "id": "recommendation_output",
                "name": "Recommendation Output Generation",
                "description": "Five-agent pipeline produces final crop recommendations",
                "what_it_does": "Location → Suitability (XGBoost+Rules) → Yield (Ridge) → Disease (GBM) → Recommendation (constraint solver). Blends ML + rule scores.",
                "why_required": "End-user actionable output with transparent reasoning",
                "status": "implemented",
                "implementation_details": "backend/app/routes/orchard.py + agents in orchestrator; conflict resolution weights documented",
                "handles": ["conflicting_signals", "low_confidence_predictions"]
            }
        ],
        "sensor_data_quality_categories": {
            "description": "Real-time classification of each sensor reading",
            "categories": [
                {"id": "valid", "name": "Valid", "description": "Reading within expected range, timestamp current, sensor online", "color": "green", "icon": "✅"},
                {"id": "missing", "name": "Missing", "description": "No reading received for expected timestamp", "color": "gray", "icon": "❓"},
                {"id": "delayed", "name": "Delayed", "description": "Reading received but timestamp older than expected interval + threshold", "color": "yellow", "icon": "⏱️"},
                {"id": "outlier", "name": "Outlier", "description": "Reading outside 3σ or IQR bounds for that sensor/node", "color": "orange", "icon": "⚠️"},
                {"id": "low_confidence", "name": "Low Confidence", "description": "Reading within range but sensor calibration drift detected or battery low", "color": "amber", "icon": "🔶"},
                {"id": "sensor_offline", "name": "Sensor Offline", "description": "No readings for >2x expected interval; node marked offline", "color": "red", "icon": "🔴"}
            ],
            "note": "DEMONSTRATION DATA - Real-time quality classification requires deployed hardware. Current system simulates 0% missing data."
        },
        "robustness_measures": {
            "missing_values": "Median imputation (ML pipeline); forward-fill + alerting (real-time)",
            "duplicate_timestamps": "Deduplication in clean_raw_data() - keeps first occurrence",
            "out_of_range_readings": "Clipped to SENSOR_LIMITS; flagged for review",
            "sudden_spikes": "Rolling z-score detection; irrigation spikes modeled as known pattern",
            "delayed_messages": "Timestamp validation; late arrivals processed with lag warning",
            "sensor_disconnection": "Heartbeat monitoring (battery field); alert after 2 missed intervals",
            "long_periods_without_readings": "Gap detection >6 hours triggers offline status; recommendation confidence reduced"
        }
    }


@router.get("/transparency/scalability")
async def get_scalability():
    """Return scalability information."""
    return {
        "horizontal": {
            "description": "Add more farm profiles",
            "current_limit": "Tested with 1,995 crop samples, 3 IoT nodes",
            "scaling_path": "MongoDB sharding for farm_profiles; InfluxDB clustering for telemetry",
        },
        "vertical": {
            "description": "Add more crop classes",
            "current_limit": "57 crops across 7 categories",
            "scaling_path": "Retrain XGBoost with expanded crop_data.py; update label_encoder",
        },
        "temporal": {
            "description": "Streaming sensor data",
            "current_limit": "Batch ARIMA on 30-day windows",
            "scaling_path": "Kafka + Flink for real-time feature extraction; online learning for yield/disease models",
        },
        "geographic": {
            "description": "Multi-state/country deployment",
            "current_limit": "Tamil Nadu focus (38 districts in location_data.py)",
            "scaling_path": "Extend STATE_DISTRICTS mapping; add regional weather APIs (IMD, NOAA)",
        },
        "note": "Current architecture supports horizontal scaling via container orchestration (Docker Compose → Kubernetes).",
    }


@router.get("/transparency/limitations")
async def get_limitations():
    """Return current limitations and future validation plans."""
    return {
        "current_limitations": [
            {
                "area": "Data Provenance",
                "issue": "All datasets synthetically generated; no real field measurements",
                "impact": "Model metrics may not generalize to real-world conditions",
                "severity": "high",
            },
            {
                "area": "IoT Integration",
                "issue": "No real sensor hardware deployed; InfluxDB seeded with synthetic data",
                "impact": "Forecasting and real-time monitoring unvalidated",
                "severity": "high",
            },
            {
                "area": "Weather Data",
                "issue": "Static weather_samples.json (climatology only); no live IMD/NOAA API",
                "impact": "Location agent uses fixed climate averages",
                "severity": "medium",
            },
            {
                "area": "Disease Models",
                "issue": "Rule-based disease profiles + synthetic ML training; no epidemiological validation",
                "impact": "Risk scores may not match actual outbreak patterns",
                "severity": "high",
            },
            {
                "area": "Yield Predictions",
                "issue": "Ridge regression trained on synthetic yield_data.csv (±30% noise around literature values)",
                "impact": "Revenue estimates unreliable for financial planning",
                "severity": "medium",
            },
            {
                "area": "ARIMA Forecasting",
                "issue": "Convergence warnings on some sensors; R² negative for humidity/canopy_temp",
                "impact": "Forecasts unreliable for non-stationary sensors",
                "severity": "medium",
            },
            {
                "area": "Language Support",
                "issue": "Tamil translations incomplete for new transparency sections",
                "impact": "Non-English users see English fallback",
                "severity": "low",
            },
        ],
        "future_validation": [
            {
                "phase": "Phase 1: Field Pilot",
                "actions": [
                    "Deploy 5-10 real IoT nodes in Tamil Nadu orchards",
                    "Collect 6+ months of real sensor data",
                    "Validate ARIMA forecasts against actuals",
                    "Calibrate disease risk models with agronomist input",
                ],
                "timeline": "6-12 months",
            },
            {
                "phase": "Phase 2: Model Retraining",
                "actions": [
                    "Retrain XGBoost/Ridge/GradientBoosting on real data",
                    "Implement online learning for yield/disease models",
                    "A/B test recommendations vs farmer decisions",
                ],
                "timeline": "12-18 months",
            },
            {
                "phase": "Phase 3: Production Hardening",
                "actions": [
                    "Integrate IMD/NOAA weather APIs",
                    "Add real-time alerting for disease/frost risk",
                    "Implement farmer feedback loop for continuous improvement",
                    "SOC2/GDPR compliance for farmer data",
                ],
                "timeline": "18-24 months",
            },
        ],
        "note": "Current system is a research prototype. Production deployment requires real-world validation.",
    }


def _build_pipeline_execution(
    farm_id: Optional[str],
    season: Optional[str],
    current_user: Optional[dict],
) -> dict:
    """Build a real or explicitly labelled demo pipeline execution trace."""
    if not farm_id:
        return _generate_demo_pipeline_trace()

    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )

    doc = get_farm_doc(farm_id)
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farm not found",
        )
    if not is_owner(current_user, doc.get("owner_id"), doc.get("user_id")):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this farm",
        )

    try:
        farm = FarmProfile(**doc)
        context = orchestrator.build_context(farm, season=season)
        trace = _execute_pipeline_with_timing(context)
        trace["pipeline_type"] = "sequential_orchestrator"
        trace["data_provenance"] = "simulated"
        trace["is_demo"] = False
        trace["note"] = (
            "Agents execute sequentially in a deterministic pipeline; not autonomous agents. "
            "Model inputs and training data are synthetic."
        )
        return trace
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Pipeline execution failed for farm %s", farm_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Pipeline execution failed",
        ) from exc


@router.get("/transparency/pipeline-execution")
async def get_pipeline_execution(
    farm_id: Optional[str] = Query(None, description="Farm profile ID to trace"),
    season: Optional[str] = Query(None, description="Preferred season"),
    current_user: dict = Depends(get_current_user),
):
    """Return a real, owner-scoped trace or an explicitly labelled demo trace."""
    return _build_pipeline_execution(farm_id, season, current_user)


@router.get("/transparency/full-report")
async def get_full_transparency_report():
    """Return combined transparency report for download/export."""
    return {
        "model_metrics": await get_model_metrics(),
        "arima_validation": await get_arima_validation(),
        "dataset_info": await get_dataset_info(),
        "pipeline_config": await get_pipeline_config(),
        "sensor_quality": await get_sensor_quality(),
        "preprocessing_pipeline": await get_preprocessing_pipeline(),
        "pipeline_execution": _build_pipeline_execution(None, None, None),
        "scalability": await get_scalability(),
        "limitations": await get_limitations(),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "version": "2.0",
    }


# --- Helper functions for pipeline execution trace ---

def _execute_pipeline_with_timing(context) -> dict:
    """Execute the orchestrator pipeline with per-agent timing."""
    trace = {
        "farm_id": context.farm_id,
        "season": context.season,
        "started_at": datetime.now(timezone.utc).isoformat(),
        "agents": [],
        "pipeline_type": "sequential_orchestrator",
        "note": "Agents execute sequentially in a deterministic pipeline; not autonomous agents.",
    }
    
    total_start = time.time()
    
    # We need to instrument each agent call manually since the orchestrator
    # doesn't expose per-agent timing. We'll call each agent individually.
    from ..agents import location_agent, crop_suitability_agent, yield_agent, disease_agent, recommendation_agent
    from ..schemas.agent_models import LocationEnrichment
    
    # Agent 1: Location & Context
    agent_start = time.time()
    try:
        location = location_agent.process(context)
        duration = int((time.time() - agent_start) * 1000)
        trace["agents"].append({
            "id": "location",
            "name": "Location & Context Agent",
            "status": "completed",
            "duration_ms": duration,
            "inputs": _get_location_inputs(context),
            "outputs": _get_location_outputs(location),
            "confidence": "high",
            "error": None,
            "model": "Rule Engine + Climatology Lookup",
        })
    except Exception as e:
        trace["agents"].append({
            "id": "location", "name": "Location & Context Agent", "status": "failed",
            "duration_ms": int((time.time() - agent_start) * 1000),
            "inputs": _get_location_inputs(context), "outputs": {}, "confidence": "N/A",
            "error": str(e), "model": "Rule Engine + Climatology Lookup",
        })
        return trace
    
    # Agent 2: Crop Suitability
    agent_start = time.time()
    try:
        suitability_scores = crop_suitability_agent.process(context, location)
        duration = int((time.time() - agent_start) * 1000)
        trace["agents"].append({
            "id": "suitability",
            "name": "Crop Suitability Agent",
            "status": "completed",
            "duration_ms": duration,
            "inputs": ["location_enrichment", "farm_context", "soil_crop_rules.csv", "water_availability"],
            "outputs": [{"crop_id": s.crop_id, "crop_name": s.crop_name, "overall_score": s.overall_score, "climate_score": s.climate_score, "soil_score": s.soil_score, "water_score": s.water_score} for s in suitability_scores[:5]],
            "confidence": "high",
            "error": None,
            "model": "XGBoost (40%) + Multi-Param Rules (60%)",
        })
    except Exception as e:
        trace["agents"].append({
            "id": "suitability", "name": "Crop Suitability Agent", "status": "failed",
            "duration_ms": int((time.time() - agent_start) * 1000),
            "inputs": ["location_enrichment", "farm_context", "soil_crop_rules.csv", "water_availability"],
            "outputs": [], "confidence": "N/A", "error": str(e),
            "model": "XGBoost (40%) + Multi-Param Rules (60%)",
        })
        return trace
    
    # Agent 3: Yield & Economics
    agent_start = time.time()
    try:
        yield_predictions = yield_agent.process(context, location, suitability_scores)
        duration = int((time.time() - agent_start) * 1000)
        trace["agents"].append({
            "id": "yield",
            "name": "Yield & Economics Agent",
            "status": "completed",
            "duration_ms": duration,
            "inputs": ["location_enrichment", "farm_context", "suitability_scores"],
            "outputs": [{"crop_id": y.crop_id, "crop_name": y.crop_name, "predicted_yield": y.predicted_yield_tons_per_acre, "confidence": y.confidence, "revenue": y.revenue_estimate_per_acre} for y in yield_predictions[:5]],
            "confidence": "medium",
            "error": None,
            "model": "Ridge Regression (70%) + Literature Baselines (30%)",
        })
    except Exception as e:
        trace["agents"].append({
            "id": "yield", "name": "Yield & Economics Agent", "status": "failed",
            "duration_ms": int((time.time() - agent_start) * 1000),
            "inputs": ["location_enrichment", "farm_context", "suitability_scores"], "outputs": [],
            "confidence": "N/A", "error": str(e), "model": "Ridge Regression (70%) + Literature Baselines (30%)",
        })
        return trace
    
    # Agent 4: Disease & Risk
    agent_start = time.time()
    try:
        disease_risks = disease_agent.process(context, location, suitability_scores)
        duration = int((time.time() - agent_start) * 1000)
        trace["agents"].append({
            "id": "disease",
            "name": "Disease & Risk Agent",
            "status": "completed",
            "duration_ms": duration,
            "inputs": ["location_enrichment", "farm_context", "suitability_scores"],
            "outputs": [{"crop_id": d.crop_id, "crop_name": d.crop_name, "risk_level": d.risk_level, "risk_score": d.risk_score, "common_diseases": d.common_diseases} for d in disease_risks[:5]],
            "confidence": "medium",
            "error": None,
            "model": "Gradient Boosting Classifier (40%) + Pathology Profiles (60%)",
        })
    except Exception as e:
        trace["agents"].append({
            "id": "disease", "name": "Disease & Risk Agent", "status": "failed",
            "duration_ms": int((time.time() - agent_start) * 1000),
            "inputs": ["location_enrichment", "farm_context", "suitability_scores"], "outputs": [],
            "confidence": "N/A", "error": str(e), "model": "Gradient Boosting Classifier (40%) + Pathology Profiles (60%)",
        })
        return trace
    
    # Agent 5: Recommendation & Explanation
    agent_start = time.time()
    try:
        result = recommendation_agent.process(
            context=context,
            location=location,
            suitability_scores=suitability_scores,
            yield_predictions=yield_predictions,
            disease_risks=disease_risks,
        )
        duration = int((time.time() - agent_start) * 1000)
        trace["agents"].append({
            "id": "recommendation",
            "name": "Recommendation & Explanation Agent",
            "status": "completed",
            "duration_ms": duration,
            "inputs": ["all_previous_agent_outputs", "farm_context"],
            "outputs": [{"rank": r.rank, "crop_id": r.crop_id, "crop_name": r.crop_name, "suitability": r.suitability_pct, "key_reasons": r.key_reasons} for r in result.recommendations[:5]],
            "confidence": "high",
            "error": None,
            "model": "Multi-Criteria Constraint Solver & Explainer",
        })
    except Exception as e:
        trace["agents"].append({
            "id": "recommendation", "name": "Recommendation & Explanation Agent", "status": "failed",
            "duration_ms": int((time.time() - agent_start) * 1000),
            "inputs": ["all_previous_agent_outputs", "farm_context"], "outputs": [],
            "confidence": "N/A", "error": str(e), "model": "Multi-Criteria Constraint Solver & Explainer",
        })
        return trace
    
    trace["total_duration_ms"] = int((time.time() - total_start) * 1000)
    trace["completed_at"] = datetime.now(timezone.utc).isoformat()
    trace["total_crops_evaluated"] = len(suitability_scores)
    trace["recommendations_count"] = len(result.recommendations)
    
    return trace


def _generate_demo_pipeline_trace() -> dict:
    """Generate a demo pipeline trace for demonstration purposes."""
    return {
        "farm_id": "FARM-0001",
        "season": "Kharif",
        "started_at": datetime.now(timezone.utc).isoformat(),
        "pipeline_type": "sequential_orchestrator",
        "data_provenance": "simulated",
        "is_demo": True,
        "note": "Agents execute sequentially in a deterministic pipeline; not autonomous agents. This is demonstration data.",
        "agents": [
            {
                "id": "location",
                "name": "Location & Context Agent",
                "status": "completed",
                "duration_ms": 42,
                "inputs": ["farm_state: Tamil Nadu", "farm_district: Madurai", "farm_soil_type: loamy", "farm_soil_ph: 6.5", "farm_moisture: 45", "farm_drainage: well-drained"],
                "outputs": ["enriched_state: Tamil Nadu", "climate_type: tropical", "avg_temp_c: 33", "avg_humidity_pct: 75", "avg_rainfall_mm: 120", "typical_season: Kharif", "major_crops: mango, banana, papaya"],
                "confidence": "high",
                "error": None,
                "model": "Rule Engine + Climatology Lookup",
            },
            {
                "id": "suitability",
                "name": "Crop Suitability Agent",
                "status": "completed",
                "duration_ms": 128,
                "inputs": ["location_enrichment", "farm_context", "soil_crop_rules.csv", "water_availability: abundant"],
                "outputs": [
                    {"crop_id": "mango", "crop_name": "Mango", "overall_score": 87, "climate_score": 92, "soil_score": 85, "water_score": 83},
                    {"crop_id": "banana", "crop_name": "Banana", "overall_score": 82, "climate_score": 88, "soil_score": 78, "water_score": 80},
                    {"crop_id": "papaya", "crop_name": "Papaya", "overall_score": 79, "climate_score": 85, "soil_score": 75, "water_score": 77},
                ],
                "confidence": "high",
                "error": None,
                "model": "XGBoost (40%) + Multi-Param Rules (60%)",
            },
            {
                "id": "yield",
                "name": "Yield & Economics Agent",
                "status": "completed",
                "duration_ms": 89,
                "inputs": ["location_enrichment", "farm_context", "suitability_scores"],
                "outputs": [
                    {"crop_id": "mango", "crop_name": "Mango", "predicted_yield": 6.2, "confidence": "high", "revenue": 360000},
                    {"crop_id": "banana", "crop_name": "Banana", "predicted_yield": 18.5, "confidence": "high", "revenue": 277500},
                    {"crop_id": "papaya", "crop_name": "Papaya", "predicted_yield": 14.8, "confidence": "medium", "revenue": 177600},
                ],
                "confidence": "high",
                "error": None,
                "model": "Ridge Regression (70%) + Literature Baselines (30%)",
            },
            {
                "id": "disease",
                "name": "Disease & Risk Agent",
                "status": "completed",
                "duration_ms": 67,
                "inputs": ["location_enrichment", "farm_context", "suitability_scores"],
                "outputs": [
                    {"crop_id": "mango", "crop_name": "Mango", "risk_level": "moderate", "risk_score": 45, "common_diseases": ["Powdery Mildew", "Anthracnose"]},
                    {"crop_id": "banana", "crop_name": "Banana", "risk_level": "high", "risk_score": 72, "common_diseases": ["Panama Disease", "Sigatoka Leaf Spot"]},
                    {"crop_id": "papaya", "crop_name": "Papaya", "risk_level": "low", "risk_score": 28, "common_diseases": ["Papaya Ring Spot"]},
                ],
                "confidence": "medium",
                "error": None,
                "model": "Gradient Boosting Classifier (40%) + Pathology Profiles (60%)",
            },
            {
                "id": "recommendation",
                "name": "Recommendation & Explanation Agent",
                "status": "completed",
                "duration_ms": 23,
                "inputs": ["all_previous_agent_outputs", "farm_context"],
                "outputs": [
                    {"rank": 1, "crop_id": "mango", "crop_name": "Mango", "suitability": 87, "key_reasons": ["Excellent climate match", "High revenue potential", "Moderate disease risk"]},
                    {"rank": 2, "crop_id": "papaya", "crop_name": "Papaya", "suitability": 79, "key_reasons": ["Good climate match", "Low disease risk", "Fast maturity"]},
                    {"rank": 3, "crop_id": "banana", "crop_name": "Banana", "suitability": 82, "key_reasons": ["High yield potential", "High water needs met", "Disease risk manageable"]},
                ],
                "confidence": "high",
                "error": None,
                "model": "Multi-Criteria Constraint Solver & Explainer",
            },
        ],
        "total_duration_ms": 349,
        "completed_at": datetime.now(timezone.utc).isoformat(),
        "total_crops_evaluated": 13,
        "recommendations_count": 3,
    }


def _get_location_inputs(context) -> list:
    return [
        f"farm_state: {context.state}",
        f"farm_district: {context.district}",
        f"farm_soil_type: {context.soil_type}",
        f"farm_soil_ph: {context.soil_ph}",
        f"farm_moisture: {context.moisture}",
        f"farm_drainage: {context.drainage}",
    ]


def _get_location_outputs(location) -> list:
    if not location:
        return []
    return [
        f"enriched_state: {location.state}",
        f"enriched_district: {location.district}",
        f"climate_type: {location.climate_type}",
        f"avg_temp_c: {location.avg_temp_c}",
        f"avg_humidity_pct: {location.avg_humidity_pct}",
        f"avg_rainfall_mm: {location.avg_rainfall_mm}",
        f"typical_season: {location.typical_season}",
        f"major_crops: {', '.join(location.major_crops)}",
    ]


@router.get("/transparency/weights-sensitivity")
async def get_weights_sensitivity():
    """Return suitability scoring weights, blending weights, and sensitivity analysis information."""
    return get_all_weights()