"""Climate service — provides weather and climate summaries for a location.

Uses mock data with location-aware variation. When real weather APIs
are integrated, replace the mock functions with actual API calls.
"""

import math
from datetime import datetime, timedelta
from typing import Optional

from shared.config.tamil_nadu import TAMIL_NADU_STATE


def _seed_from_coords(lat: float, lon: float) -> float:
    """Deterministic seed from coordinates for consistent mock data."""
    return math.sin(lat * 0.01) * math.cos(lon * 0.01) * 1000 % 1


def get_current_weather(lat: float, lon: float) -> dict:
    """Get current weather conditions at a location.

    Returns temperature, humidity, rainfall, wind, condition.
    Replace with real API (OpenWeatherMap, etc.) for production.
    """
    seed = _seed_from_coords(lat, lon)
    month = datetime.utcnow().month

    base_temp = 28 + seed * 8
    seasonal_shift = math.sin((month - 1) * math.pi / 6) * 10
    temp = round(base_temp + seasonal_shift, 1)
    humidity = round(45 + seed * 30, 1)
    rainfall = round(max(0, (seed - 0.3) * 50), 1)
    wind_speed = round(5 + seed * 15, 1)

    if rainfall > 20:
        condition = "rainy"
    elif humidity > 75:
        condition = "humid"
    elif temp > 35:
        condition = "hot"
    elif temp < 15:
        condition = "cool"
    else:
        condition = "clear"

    return {
        "temp": temp,
        "humidity": humidity,
        "rainfall_mm": rainfall,
        "wind_speed_kmh": wind_speed,
        "condition": condition,
        "uv_index": round(5 + seed * 5, 1),
        "visibility_km": round(8 + seed * 7, 1),
    }


def get_7day_forecast(lat: float, lon: float) -> list:
    """Get 7-day weather forecast for a location.

    Returns list of daily forecast dicts.
    """
    seed = _seed_from_coords(lat, lon)
    month = datetime.utcnow().month
    today = datetime.utcnow().date()
    forecast = []

    for day_offset in range(7):
        date = today + timedelta(days=day_offset)
        day_seed = (seed + day_offset * 0.1) % 1.0

        base_temp = 28 + seed * 8
        seasonal_shift = math.sin((month - 1) * math.pi / 6) * 10
        temp_high = round(base_temp + seasonal_shift + 3 + day_seed * 5, 1)
        temp_low = round(temp_high - 8 - day_seed * 4, 1)
        humidity = round(40 + day_seed * 40, 1)
        rain_prob = round(max(0, min(100, day_seed * 60 + (20 if day_seed > 0.7 else 0))), 0)

        forecast.append({
            "date": str(date),
            "temp_high": temp_high,
            "temp_low": temp_low,
            "humidity": humidity,
            "rain_prob": rain_prob,
        })

    return forecast


def get_climate_summary(lat: float, lon: float) -> dict:
    """Get climate summary with trend analysis and alerts.

    Combines current weather with 7-day forecast to produce
    a trend assessment and any weather alerts.
    """
    current = get_current_weather(lat, lon)
    forecast = get_7day_forecast(lat, lon)

    avg_temp = sum(d["temp_high"] for d in forecast) / len(forecast)
    avg_rain = sum(d["rain_prob"] for d in forecast) / len(forecast)
    temp_range = max(d["temp_high"] for d in forecast) - min(d["temp_low"] for d in forecast)

    if temp_range > 15:
        trend = "volatile"
    elif avg_rain > 50:
        trend = "wet"
    elif avg_rain < 10:
        trend = "dry"
    else:
        trend = "stable"

    alerts = []
    if current["temp"] > 40:
        alerts.append("Heat wave conditions. Protect crops from sun damage.")
    if current["temp"] < 5:
        alerts.append("Frost risk. Cover sensitive crops.")
    if avg_rain > 60:
        alerts.append("Heavy rainfall expected. Ensure proper drainage.")
    if current["humidity"] > 90:
        alerts.append("Very high humidity. Monitor for fungal diseases.")
    if current["wind_speed_kmh"] > 30:
        alerts.append("Strong winds expected. Secure tall crops.")

    alert_text = " | ".join(alerts) if alerts else "No extreme weather expected"

    return {
        "location": {
            "lat": lat,
            "lon": lon,
            "village": None,
            "district": None,
            "state": TAMIL_NADU_STATE,
            "pincode": None,
        },
        "current": current,
        "forecast_7day": forecast,
        "trend": trend,
        "alert": alert_text,
        "summary": {
            "avg_temp_7day": round(avg_temp, 1),
            "avg_rain_prob_7day": round(avg_rain, 0),
            "temp_range": round(temp_range, 1),
        },
    }
