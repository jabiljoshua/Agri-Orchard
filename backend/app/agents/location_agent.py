"""Location & Context Agent — validates manual location and enriches with climate data."""

import json
import os
from datetime import datetime, timezone
from typing import Optional

from ..schemas.agent_models import LocationEnrichment, AgentContext
from ..services.dataset_service import get_crop_priors

_possible_weather_paths = [
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "weather", "weather_samples.json"),
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "data", "weather_samples.json"),
]
WEATHER_DATA_PATH = next((p for p in _possible_weather_paths if os.path.exists(p)), _possible_weather_paths[0])


def _load_weather_data() -> dict:
    with open(WEATHER_DATA_PATH, encoding="utf-8") as f:
        return json.load(f)


FRUIT_CROP_IDS = {
    "mango": "Mango",
    "banana": "Banana",
    "apple": "Apple",
    "orange": "Orange",
    "guava": "Guava",
    "pomegranate": "Pomegranate",
    "papaya": "Papaya",
    "lemon": "Lemon",
}


def process(context: AgentContext) -> LocationEnrichment:
    weather = _load_weather_data()
    states = weather.get("states", {})
    state_data = states.get(context.state, {})

    if not state_data:
        return LocationEnrichment(
            state=context.state,
            district=context.district,
            climate_type="unknown",
            avg_temp_c=28.0,
            avg_humidity_pct=60.0,
            avg_rainfall_mm=80.0,
            typical_season="Kharif",
            major_crops=list(FRUIT_CROP_IDS.keys()),
        )

    month = datetime.now(timezone.utc).month
    is_summer = month in [3, 4, 5, 6]
    temp = state_data.get("avg_temp_summer" if is_summer else "avg_temp_winter", 30)
    humidity = state_data.get("humidity_pct", 60)
    rainfall = state_data.get("avg_rainfall_mm", 80)

    # Cross-reference with dataset climate averages
    priors = get_crop_priors(state=context.state)
    if priors and priors["record_count"] > 0:
        temp = round(temp * 0.5 + priors["prior_air_temp_c"] * 0.5, 1)
        humidity = round(humidity * 0.5 + priors["prior_humidity_pct"] * 0.5, 1)
        rainfall = round(rainfall * 0.5 + priors["prior_rainfall_mm"] * 0.5, 1)

    return LocationEnrichment(
        state=context.state,
        district=context.district,
        climate_type=state_data.get("type", "unknown"),
        avg_temp_c=temp,
        avg_humidity_pct=humidity,
        avg_rainfall_mm=rainfall,
        typical_season=state_data.get("typical_season", "Kharif"),
        major_crops=state_data.get("major_crops", list(FRUIT_CROP_IDS.keys())),
    )
