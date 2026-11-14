"""Action Logic Service — converts forecast values into actionable agricultural advice.

Compares forecast sensor values against crop-specific thresholds from crop_data.py
and generates advisory actions with status categories.
"""

from typing import Dict, Any, List, Optional, Tuple
from shared.config.crop_data import CROPS


# Status categories
class ActionStatus:
    NORMAL = "normal"
    ATTENTION = "attention_required"
    HIGH_RISK = "high_risk"
    INSUFFICIENT_DATA = "insufficient_data"


# Source agents/modules
class SourceAgent:
    ARIMA_FORECAST = "arima_forecast"
    CROP_SUITABILITY = "crop_suitability_agent"
    RECOMMENDATION = "recommendation_agent"
    MANUAL = "manual_threshold"


# Default frost thresholds by crop category (can be overridden per crop)
DEFAULT_FROST_THRESHOLDS = {
    "fruit": 5.0,      # Tropical fruits damaged below 5°C
    "vegetable": 2.0,  # Most vegetables tolerate light frost
    "cereal": 0.0,     # Cereals generally frost tolerant
    "pulse": 0.0,      # Pulses generally frost tolerant
    "oilseed": 2.0,    # Some oilseeds sensitive
    "cash_crop": 5.0,  # Sugarcane, cotton sensitive
    "spice": 5.0,      # Spices generally tropical
}


def get_crop_thresholds(crop_id: str) -> Dict[str, Any]:
    """Get all relevant thresholds for a crop from crop_data.py."""
    crop = CROPS.get(crop_id)
    if not crop:
        return {}

    thresholds = {
        "temperature": {
            "min": crop.get("temp_range", (0, 50))[0],
            "max": crop.get("temp_range", (0, 50))[1],
            "unit": "°C",
        },
        "soil_ph": {
            "min": crop.get("soil_ph_range", (4.0, 9.0))[0],
            "max": crop.get("soil_ph_range", (4.0, 9.0))[1],
            "unit": "pH",
        },
        "soil_moisture": {
            "min": crop.get("soil_moisture_range", (20, 80))[0],
            "max": crop.get("soil_moisture_range", (20, 80))[1],
            "unit": "%",
        },
        "humidity": {
            "min": crop.get("humidity_range", (20, 90))[0],
            "max": crop.get("humidity_range", (20, 90))[1],
            "unit": "%",
        },
        "rainfall": {
            "min": crop.get("rainfall_range_mm", (0, 500))[0],
            "max": crop.get("rainfall_range_mm", (0, 500))[1],
            "unit": "mm",
        },
        "water_requirement": crop.get("water_requirement", "moderate"),
        "frost_threshold": crop.get("frost_threshold", DEFAULT_FROST_THRESHOLDS.get(crop.get("category", "fruit"), 5.0)),
    }
    return thresholds


def evaluate_forecast_against_threshold(
    forecast_value: Optional[float],
    threshold: Dict[str, Any],
    margin_pct: float = 0.15,
    variable_type: str = "generic"
) -> Tuple[str, str, float]:
    """
    Evaluate a forecast value against a threshold range.

    Args:
        forecast_value: The forecast value to evaluate
        threshold: Dict with min, max, unit
        margin_pct: Margin percentage for attention zones (default 15%)
        variable_type: Type of variable - "temperature", "soil_moisture", "humidity", "rainfall", "soil_ph", "generic"

    Returns: (status, explanation, confidence)
    """
    if forecast_value is None:
        return (
            ActionStatus.INSUFFICIENT_DATA,
            "No forecast data available for this variable. Cannot generate reliable action.",
            0.0
        )

    min_val = threshold.get("min")
    max_val = threshold.get("max")
    unit = threshold.get("unit", "")

    if min_val is None or max_val is None:
        return (
            ActionStatus.INSUFFICIENT_DATA,
            f"Threshold not configured for this variable. Threshold requires agronomist validation.",
            0.0
        )

    # Calculate margin bands
    range_span = max_val - min_val
    lower_margin = min_val + (range_span * margin_pct)
    upper_margin = max_val - (range_span * margin_pct)

    # Below minimum - behavior depends on variable type
    if forecast_value < min_val:
        if variable_type == "soil_moisture":
            # Low soil moisture = irrigation attention
            return (
                ActionStatus.ATTENTION,
                f"Forecast soil moisture {forecast_value:.1f}{unit} is below optimal minimum {min_val:.1f}{unit}. Irrigation attention required.",
                0.85
            )
        elif variable_type == "temperature":
            # Below temperature minimum = frost/cold risk
            severity = "severely" if forecast_value < (min_val - range_span * 0.5) else ""
            return (
                ActionStatus.HIGH_RISK,
                f"Forecast {forecast_value:.1f}{unit} is {severity} below minimum threshold {min_val:.1f}{unit}. Frost/cold damage risk - immediate intervention may be required.",
                0.9
            )
        else:
            # Generic: below minimum = attention
            return (
                ActionStatus.ATTENTION,
                f"Forecast {forecast_value:.1f}{unit} is below minimum threshold {min_val:.1f}{unit}. Monitor closely.",
                0.75
            )
    elif forecast_value > max_val:
        # Above maximum - high risk for most variables
        if variable_type == "temperature":
            severity = "severely" if forecast_value > (max_val + range_span * 0.5) else ""
            return (
                ActionStatus.HIGH_RISK,
                f"Forecast {forecast_value:.1f}{unit} is {severity} above maximum threshold {max_val:.1f}{unit}. Heat stress risk - immediate intervention may be required.",
                0.9
            )
        else:
            severity = "severely" if forecast_value > (max_val + range_span * 0.5) else ""
            return (
                ActionStatus.HIGH_RISK,
                f"Forecast {forecast_value:.1f}{unit} is {severity} above maximum threshold {max_val:.1f}{unit}. Risk of crop stress or damage.",
                0.9
            )
    elif forecast_value < lower_margin:
        # In lower margin zone - attention required
        return (
            ActionStatus.ATTENTION,
            f"Forecast {forecast_value:.1f}{unit} is approaching minimum threshold {min_val:.1f}{unit}. Monitor closely and prepare mitigation.",
            0.75
        )
    elif forecast_value > upper_margin:
        # In upper margin zone - attention required
        return (
            ActionStatus.ATTENTION,
            f"Forecast {forecast_value:.1f}{unit} is approaching maximum threshold {max_val:.1f}{unit}. Monitor closely and prepare mitigation.",
            0.75
        )
    else:
        # Within comfortable range
        return (
            ActionStatus.NORMAL,
            f"Forecast {forecast_value:.1f}{unit} is within optimal range ({min_val:.1f}-{max_val:.1f}{unit}) for this crop.",
            0.85
        )


def evaluate_frost_risk(forecast_min_temp: Optional[float], frost_threshold: float) -> Tuple[str, str, float]:
    """Evaluate frost risk based on minimum temperature forecast."""
    if forecast_min_temp is None:
        return (
            ActionStatus.INSUFFICIENT_DATA,
            "Minimum temperature forecast unavailable. Frost risk cannot be assessed.",
            0.0
        )

    if forecast_min_temp <= frost_threshold:
        return (
            ActionStatus.HIGH_RISK,
            f"Forecast minimum temperature {forecast_min_temp:.1f}°C is at or below frost threshold {frost_threshold:.1f}°C. Frost protection review required.",
            0.9
        )
    elif forecast_min_temp <= frost_threshold + 3.0:
        return (
            ActionStatus.ATTENTION,
            f"Forecast minimum temperature {forecast_min_temp:.1f}°C is within 3°C of frost threshold {frost_threshold:.1f}°C. Monitor for frost risk.",
            0.75
        )
    else:
        return (
            ActionStatus.NORMAL,
            f"Forecast minimum temperature {forecast_min_temp:.1f}°C is well above frost threshold {frost_threshold:.1f}°C. No frost protection needed.",
            0.85
        )


def evaluate_water_requirement(
    forecast_soil_moisture: Optional[float],
    water_requirement: str,
    crop_soil_moisture_range: Tuple[float, float]
) -> Tuple[str, str, float]:
    """Evaluate soil moisture against crop water requirement."""
    if forecast_soil_moisture is None:
        return (
            ActionStatus.INSUFFICIENT_DATA,
            "Soil moisture forecast unavailable. Irrigation need cannot be determined.",
            0.0
        )

    min_moist, max_moist = crop_soil_moisture_range
    range_span = max_moist - min_moist

    # Adjust thresholds based on water requirement
    if water_requirement == "high":
        # High water crops need moisture in upper 60% of range
        critical_min = min_moist + range_span * 0.4
        attention_min = min_moist + range_span * 0.55
    elif water_requirement == "low":
        # Low water crops tolerate lower moisture
        critical_min = min_moist + range_span * 0.15
        attention_min = min_moist + range_span * 0.3
    else:  # moderate
        critical_min = min_moist + range_span * 0.25
        attention_min = min_moist + range_span * 0.4

    if forecast_soil_moisture <= critical_min:
        return (
            ActionStatus.HIGH_RISK,
            f"Forecast soil moisture {forecast_soil_moisture:.1f}% is critically low for {water_requirement}-water crop (threshold: {critical_min:.1f}%). Irrigation attention required.",
            0.9
        )
    elif forecast_soil_moisture <= attention_min:
        return (
            ActionStatus.ATTENTION,
            f"Forecast soil moisture {forecast_soil_moisture:.1f}% is below optimal for {water_requirement}-water crop (attention threshold: {attention_min:.1f}%). Schedule irrigation.",
            0.75
        )
    else:
        return (
            ActionStatus.NORMAL,
            f"Forecast soil moisture {forecast_soil_moisture:.1f}% is adequate for {water_requirement}-water crop.",
            0.85
        )


def generate_actions_for_crop(
    crop_id: str,
    forecast_data: Dict[str, Any],
    forecast_metrics: Optional[Dict[str, float]] = None
) -> List[Dict[str, Any]]:
    """
    Generate all action items for a specific crop based on forecast data.

    Args:
        crop_id: Crop identifier from CROPS
        forecast_data: Dict with sensor forecasts {sensor_name: {values: [...], confidence_intervals: [...]}}
        forecast_metrics: Optional MAE/RMSE metrics for confidence weighting

    Returns:
        List of action dictionaries
    """
    crop = CROPS.get(crop_id)
    if not crop:
        return [{
            "variable": "N/A",
            "forecast_value": None,
            "threshold": "Crop not found in database",
            "status": ActionStatus.INSUFFICIENT_DATA,
            "explanation": f"Crop '{crop_id}' not found in crop database. Threshold requires agronomist validation.",
            "confidence": 0.0,
            "source": SourceAgent.MANUAL
        }]

    thresholds = get_crop_thresholds(crop_id)
    actions = []

    # Sensor name mapping
    sensor_mapping = {
        "ambient_temp": "temperature",
        "canopy_temp": "temperature",
        "soil_moisture": "soil_moisture",
        "humidity": "humidity",
        "rainfall": "rainfall",
        "light_lux": None,  # No threshold in crop data
        "fruit_brix": None,
        "leaf_chlorophyll": None,
        "drip_flow": None,
    }

    # Evaluate each forecast sensor that has a threshold
    for sensor_key, threshold_key in sensor_mapping.items():
        if threshold_key is None:
            continue

        sensor_forecast = forecast_data.get(sensor_key)
        if not sensor_forecast or not sensor_forecast.get("values"):
            actions.append({
                "variable": sensor_key.replace("_", " ").title(),
                "forecast_value": None,
                "threshold": f"Threshold requires agronomist validation",
                "status": ActionStatus.INSUFFICIENT_DATA,
                "explanation": f"No {sensor_key} forecast data available. Cannot generate reliable action.",
                "confidence": 0.0,
                "source": SourceAgent.ARIMA_FORECAST
            })
            continue

        # Use the mean of forecast values as representative
        values = [v["value"] for v in sensor_forecast["values"]]
        if not values:
            continue

        mean_forecast = sum(values) / len(values)
        threshold = thresholds.get(threshold_key, {})

        if threshold_key == "temperature":
            status, explanation, confidence = evaluate_forecast_against_threshold(
                mean_forecast, threshold, variable_type="temperature"
            )
        elif threshold_key == "soil_moisture":
            status, explanation, confidence = evaluate_water_requirement(
                mean_forecast,
                crop.get("water_requirement", "moderate"),
                crop.get("soil_moisture_range", (20, 80))
            )
        elif threshold_key == "humidity":
            status, explanation, confidence = evaluate_forecast_against_threshold(
                mean_forecast, threshold, variable_type="humidity"
            )
        elif threshold_key == "rainfall":
            status, explanation, confidence = evaluate_forecast_against_threshold(
                mean_forecast, threshold, variable_type="rainfall"
            )
        elif threshold_key == "soil_ph":
            status, explanation, confidence = evaluate_forecast_against_threshold(
                mean_forecast, threshold, variable_type="soil_ph"
            )
        else:
            status, explanation, confidence = evaluate_forecast_against_threshold(
                mean_forecast, threshold, variable_type="generic"
            )

        # Adjust confidence by forecast accuracy if available
        if forecast_metrics:
            mae = forecast_metrics.get("MAE", 0)
            if mae > 0:
                # Lower confidence if MAE is high relative to threshold range
                range_span = threshold.get("max", 0) - threshold.get("min", 0)
                if range_span > 0:
                    confidence *= max(0.3, 1.0 - (mae / range_span))

        actions.append({
            "variable": sensor_key.replace("_", " ").title(),
            "forecast_value": round(mean_forecast, 1),
            "threshold": f"{threshold.get('min', 'N/A')}–{threshold.get('max', 'N/A')} {threshold.get('unit', '')}".strip(),
            "status": status,
            "explanation": explanation,
            "confidence": round(confidence, 2),
            "source": SourceAgent.ARIMA_FORECAST
        })

    # Frost risk evaluation (using ambient_temp minimum)
    ambient_forecast = forecast_data.get("ambient_temp", {})
    if ambient_forecast and ambient_forecast.get("values"):
        min_temp = min(v["value"] for v in ambient_forecast["values"])
        frost_threshold = thresholds.get("frost_threshold", 5.0)
        status, explanation, confidence = evaluate_frost_risk(min_temp, frost_threshold)
        actions.append({
            "variable": "Min Temperature (Frost Risk)",
            "forecast_value": round(min_temp, 1),
            "threshold": f">{frost_threshold:.1f}°C (crop-specific frost threshold)",
            "status": status,
            "explanation": explanation,
            "confidence": round(confidence, 2),
            "source": SourceAgent.ARIMA_FORECAST
        })

    return actions


def generate_actions_for_recommendations(
    recommendations: List[Dict[str, Any]],
    forecast_data: Dict[str, Any],
    forecast_metrics: Optional[Dict[str, float]] = None
) -> List[Dict[str, Any]]:
    """
    Generate actions for all recommended crops, prioritized by recommendation rank.
    """
    all_actions = []
    for rec in recommendations:
        crop_id = rec.get("crop_id") or rec.get("crop", "").lower().replace(" ", "_")
        crop_actions = generate_actions_for_crop(crop_id, forecast_data, forecast_metrics)

        # Tag actions with crop context
        for action in crop_actions:
            action["crop_id"] = crop_id
            action["crop_name"] = rec.get("crop_name") or rec.get("crop") or crop_id
            action["recommendation_rank"] = rec.get("rank", 0)

        all_actions.extend(crop_actions)

    return all_actions