"""Loads and queries the AI+IoT agri dataset for dashboard and agents."""

import os
import pandas as pd

from shared.config.tamil_nadu import (
    TAMIL_NADU_STATE,
    filter_tamil_nadu_rows,
    is_tamil_nadu_state,
)

_possible_paths = [
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "crop_recommendation", "ai_iot_agri_dataset.csv"),
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "ai_iot_agri_dataset.csv"),
]
DATA_PATH = next((p for p in _possible_paths if os.path.exists(p)), _possible_paths[0])

_df = None
_load_summary = None


def _load():
    global _df, _load_summary
    if _df is None:
        raw = pd.read_csv(DATA_PATH, parse_dates=["timestamp"])
        _df = filter_tamil_nadu_rows(raw, district_col="district")
        _load_summary = {
            "source_rows": len(raw),
            "tamil_nadu_rows": len(_df),
            "excluded_rows": len(raw) - len(_df),
        }


def get_dataset_filter_summary() -> dict:
    """Return row counts from the Tamil Nadu dataset filter."""
    _load()
    return dict(_load_summary or {})


def _serialize(records: list) -> list:
    """Convert pandas Timestamp and NaN to JSON-safe types."""
    result = []
    for row in records:
        item = {}
        for k, v in row.items():
            if isinstance(v, pd.Timestamp):
                item[k] = v.isoformat()
            elif isinstance(v, float) and pd.isna(v):
                item[k] = None
            else:
                item[k] = v
        result.append(item)
    return result


def get_farm_timeseries(farm_id: str, limit: int = None):
    """Return raw timeseries records for a farm."""
    _load()
    q = _df[_df["farm_id"] == farm_id]
    if limit:
        q = q.head(limit)
    return _serialize(q.to_dict(orient="records"))


def get_farm_summary(farm_id: str) -> dict:
    """Aggregated AI index averages for a farm."""
    _load()
    f = _df[_df["farm_id"] == farm_id]
    if f.empty:
        return None
    return {
        "farm_id": farm_id,
        "soil_health_index": round(f["soil_health_index"].mean(), 2),
        "water_stress_index": round(f["water_stress_index"].mean(), 2),
        "disease_risk_index": round(f["disease_risk_index"].mean(), 2),
        "yield_prediction_t_per_acre": round(f["yield_prediction_t_per_acre"].mean(), 2),
        "recommendation_score": round(f["recommendation_score"].mean(), 2),
        "crops_grown": sorted(f["crop"].unique().tolist()),
        "record_count": len(f),
    }


def list_farms() -> list:
    """List all farm IDs in the dataset."""
    _load()
    return sorted(_df["farm_id"].unique().tolist())


def get_crop_summary(crop: str, state: str = None) -> dict:
    """Crop-level averages across Tamil Nadu farms."""
    _load()
    if state and not is_tamil_nadu_state(state):
        return None

    q = _df[_df["crop"] == crop]
    if q.empty:
        return None
    return {
        "crop": crop,
        "state": TAMIL_NADU_STATE,
        "record_count": len(q),
        "avg_recommendation_score": round(q["recommendation_score"].mean(), 2),
        "avg_soil_health": round(q["soil_health_index"].mean(), 2),
        "avg_water_stress": round(q["water_stress_index"].mean(), 2),
        "avg_disease_risk": round(q["disease_risk_index"].mean(), 2),
        "avg_yield_t_per_acre": round(q["yield_prediction_t_per_acre"].mean(), 2),
    "farms": sorted(q["farm_id"].unique().tolist()),
}


# Mapping from CROPS dict keys (lowercase IDs) to dataset crop names
_CROP_NAME_MAP = {
    "mango": "Mango",
    "banana": "Banana",
    "papaya": "Papaya",
    "pomegranate": "Pomegranate",
    "apple": "Apple",
    "tomato": "Tomato",
    "onion": "Onion",
    "brinjal": "Brinjal",
    "chilli": "Chillies",
    "cabbage": "Cabbage",
}


def get_farm_sensors_latest(farm_id: str, limit: int = 6) -> list:
    """Return the most recent sensor readings for a farm.

    Returns a list of the latest N records (hourly snapshots) for the farm,
    with only the sensor-related columns.
    """
    _load()
    q = _df[_df["farm_id"] == farm_id].sort_values("timestamp", ascending=False).head(limit)

    sensor_cols = [
        "timestamp", "crop", "soil_moisture_percent", "soil_temperature_c",
        "soil_ph", "soil_ec_dS_per_m", "n_level_mg_kg", "p_level_mg_kg",
        "k_level_mg_kg", "air_temperature_c", "relative_humidity_percent",
        "rainfall_mm_last_24h", "wind_speed_m_s", "ndvi_index",
        "leaf_wetness_percent", "canopy_temperature_c", "irrigation_on",
        "irrigation_amount_mm", "soil_health_index", "water_stress_index",
        "disease_risk_index", "yield_prediction_t_per_acre", "growth_stage",
    ]

    existing = [c for c in sensor_cols if c in q.columns]
    return _serialize(q[existing].to_dict(orient="records"))


def get_crop_priors(state: str = None, district: str = None, crop_id: str = None) -> dict:
    """Return dataset-based priors for agents to cross-reference.

    Args:
        state: Optional state filter.
        district: Optional district filter.
        crop_id: Optional lowercase crop ID (e.g. 'mango').
                 If omitted, returns priors averaged across all crops.

    Returns:
        Dict with keys: prior_recommendation_score, prior_yield_t_per_acre,
        prior_disease_risk, prior_soil_health, prior_water_stress,
        prior_air_temp_c, prior_humidity_pct, prior_rainfall_mm,
        and record_count.
    """
    _load()
    if state and not is_tamil_nadu_state(state):
        return None

    q = _df.copy()

    if district:
        q = q[q["district"] == district]

    dataset_crop = _CROP_NAME_MAP.get(crop_id) if crop_id else None
    if dataset_crop:
        q = q[q["crop"] == dataset_crop]

    if q.empty:
        return None

    return {
        "prior_recommendation_score": round(q["recommendation_score"].mean(), 2),
        "prior_yield_t_per_acre": round(q["yield_prediction_t_per_acre"].mean(), 2),
        "prior_disease_risk": round(q["disease_risk_index"].mean(), 2),
        "prior_soil_health": round(q["soil_health_index"].mean(), 2),
        "prior_water_stress": round(q["water_stress_index"].mean(), 2),
        "prior_air_temp_c": round(q["air_temperature_c"].mean(), 1),
        "prior_humidity_pct": round(q["relative_humidity_percent"].mean(), 1),
        "prior_rainfall_mm": round(q["rainfall_mm_last_24h"].mean(), 1),
        "record_count": len(q),
        "crop": dataset_crop,
    }
