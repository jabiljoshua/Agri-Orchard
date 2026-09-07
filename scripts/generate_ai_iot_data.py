"""
Generate synthetic AI + IoT agritech dataset for fruits and vegetables in India.

The generator is driven by the platform's own data sources so every output
matches the model schema:
  - Crop specs (ranges, yields, prices) come from shared/config/crop_data.py
  - State climate baselines come from data/weather_samples.json

Usage:
    python scripts/generate_ai_iot_data.py

Outputs:
    data/ai_iot_agri_dataset.csv
    data/market_prices.csv
"""

import csv
import json
import math
import os
import random
import sys
from datetime import datetime, timedelta

# ---------------------------------------------------------------------------
# Path setup
# ---------------------------------------------------------------------------

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PROJECT_ROOT)

from shared.config.crop_data import CROPS as CROP_DB  # noqa: E402

DATA_DIR = os.path.join(PROJECT_ROOT, "data")
_weather_possible = [
    os.path.join(DATA_DIR, "weather", "weather_samples.json"),
    os.path.join(DATA_DIR, "weather_samples.json")
]
WEATHER_PATH = next((p for p in _weather_possible if os.path.exists(p)), _weather_possible[0])


# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

NUM_FARMS = 200           # number of farms
RECORDS_PER_FARM = 1000   # hourly snapshots per farm -> 200k total records
START_TIME = datetime(2025, 1, 1)

OUTPUT_FILE = os.path.join(DATA_DIR, "crop_recommendation", "ai_iot_agri_dataset.csv")
MARKET_FILE = os.path.join(DATA_DIR, "market_prices", "market_prices.csv")

random.seed(42)

# Crops included in the dataset (ALL crops from crop_data.py)
DATASET_CROP_IDS = [
    # Cereals
    "rice", "wheat", "maize", "sorghum", "pearl_millet", "finger_millet", "barley",
    # Pulses
    "chickpea", "pigeonpea", "mung_bean", "black_gram", "lentil", "soybean", "cowpea", "horse_gram",
    # Oilseeds
    "groundnut", "mustard", "sunflower", "sesame",
    # Vegetables
    "tomato", "potato", "onion", "brinjal", "okra", "cabbage", "cauliflower", "spinach", "carrot",
    "beans", "cucumber", "pumpkin", "bitter_gourd", "bottle_gourd", "radish", "amaranth",
    # Fruits
    "apple", "mango", "banana", "orange", "papaya", "guava", "pomegranate", "lemon",
    "watermelon", "muskmelon", "grapes", "pineapple", "sapota",
    # Cash crops
    "sugarcane", "cotton", "coconut",
    # Spices
    "chilli", "turmeric", "ginger", "coriander", "black_pepper", "cardamom",
]

# Dataset crop names (match dataset_service._CROP_NAME_MAP)
DATASET_CROP_NAMES = {
    # Cereals
    "rice": "Rice", "wheat": "Wheat", "maize": "Maize", "sorghum": "Sorghum",
    "pearl_millet": "Pearl Millet", "finger_millet": "Finger Millet", "barley": "Barley",
    # Pulses
    "chickpea": "Chickpea", "pigeonpea": "Pigeonpea", "mung_bean": "Green Gram",
    "black_gram": "Black Gram", "lentil": "Lentil", "soybean": "Soybean",
    "cowpea": "Cowpea", "horse_gram": "Horse Gram",
    # Oilseeds
    "groundnut": "Groundnut", "mustard": "Mustard", "sunflower": "Sunflower", "sesame": "Sesame",
    # Vegetables
    "tomato": "Tomato", "potato": "Potato", "onion": "Onion", "brinjal": "Brinjal",
    "okra": "Okra", "cabbage": "Cabbage", "cauliflower": "Cauliflower",
    "spinach": "Spinach", "carrot": "Carrot", "beans": "French Beans",
    "cucumber": "Cucumber", "pumpkin": "Pumpkin", "bitter_gourd": "Bitter Gourd",
    "bottle_gourd": "Bottle Gourd", "radish": "Radish", "amaranth": "Amaranth",
    # Fruits
    "apple": "Apple", "mango": "Mango", "banana": "Banana", "orange": "Orange",
    "papaya": "Papaya", "guava": "Guava", "pomegranate": "Pomegranate", "lemon": "Lemon",
    "watermelon": "Watermelon", "muskmelon": "Muskmelon", "grapes": "Grapes",
    "pineapple": "Pineapple", "sapota": "Sapota",
    # Cash crops
    "sugarcane": "Sugarcane", "cotton": "Cotton", "coconut": "Coconut",
    # Spices
    "chilli": "Chilli", "turmeric": "Turmeric", "ginger": "Ginger",
    "coriander": "Coriander", "black_pepper": "Black Pepper", "cardamom": "Cardamom",
}

# Districts per state (used to enrich the location dimension)
DISTRICTS = {
    "Tamil Nadu": ["Coimbatore", "Dindigul", "Madurai", "Erode", "Salem"],
    "Kerala": ["Thrissur", "Kasargod", "Wayanad", "Palakkad"],
    "Karnataka": ["Mysuru", "Chikkamagaluru", "Belagavi", "Hassan"],
    "Andhra Pradesh": ["Chittoor", "Krishna", "Guntur", "Anantapur"],
    "Telangana": ["Hyderabad", "Medak", "Nizamabad"],
    "Maharashtra": ["Nashik", "Pune", "Nagpur", "Aurangabad"],
    "Gujarat": ["Junagadh", "Surat", "Vadodara"],
    "Uttar Pradesh": ["Lucknow", "Varanasi", "Kanpur", "Prayagraj"],
    "Punjab": ["Ludhiana", "Amritsar", "Patiala"],
    "Himachal Pradesh": ["Shimla", "Kullu", "Solan"],
    "Jammu & Kashmir": ["Srinagar", "Jammu", "Baramulla"],
    "Rajasthan": ["Jaipur", "Jodhpur", "Kota"],
    "Madhya Pradesh": ["Indore", "Bhopal", "Jabalpur"],
    "Bihar": ["Patna", "Muzaffarpur", "Gaya"],
    "Odisha": ["Bhubaneswar", "Cuttack", "Sambalpur"],
    "West Bengal": ["Kolkata", "Murshidabad", "Darjeeling"],
    "Chhattisgarh": ["Raipur", "Bilaspur", "Durg"],
    "Jharkhand": ["Ranchi", "Dhanbad", "Hazaribagh"],
    "Assam": ["Guwahati", "Nagaon", "Jorhat"],
    "Arunachal Pradesh": ["Itanagar", "Pasighat"],
    "Nagaland": ["Kohima", "Dimapur"],
    "Manipur": ["Imphal", "Thoubal"],
    "Mizoram": ["Aizawl", "Lunglei"],
    "Meghalaya": ["Shillong", "Tura"],
    "Tripura": ["Agartala", "Udaipur"],
    "Sikkim": ["Gangtok", "Namchi"],
    "Uttarakhand": ["Dehradun", "Haridwar", "Nainital"],
    "Haryana": ["Gurugram", "Hisar", "Karnal"],
    "Delhi": ["New Delhi"],
    "Goa": ["North Goa", "South Goa"],
    "Ladakh": ["Leh", "Kargil"],
}

# State-level mandi markets (used for market_prices.csv)
MARKET_MANDI = {
    "Tamil Nadu": "Chennai Koyambedu", "Kerala": "Ernakulam Market",
    "Karnataka": "Bengaluru Mandi", "Andhra Pradesh": "Vijayawada APMC",
    "Telangana": "Hyderabad Rythu Bazaar", "Maharashtra": "Mumbai APMC",
    "Gujarat": "Ahmedabad APMC", "Uttar Pradesh": "Lucknow Mandi",
    "Punjab": "Amritsar Mandi", "Himachal Pradesh": "Shimla Mandi",
    "Jammu & Kashmir": "Srinagar Mandi", "Rajasthan": "Jaipur Mandi",
    "Madhya Pradesh": "Indore Mandi", "Bihar": "Patna Mandi",
    "Odisha": "Bhubaneswar Mandi", "West Bengal": "Kolkata Market",
    "Chhattisgarh": "Raipur Mandi", "Jharkhand": "Ranchi Mandi",
    "Assam": "Guwahati Mandi", "Arunachal Pradesh": "Itanagar Mandi",
    "Nagaland": "Dimapur Mandi", "Manipur": "Imphal Mandi",
    "Mizoram": "Aizawl Mandi", "Meghalaya": "Shillong Mandi",
    "Tripura": "Agartala Mandi", "Sikkim": "Gangtok Mandi",
    "Uttarakhand": "Dehradun Mandi", "Haryana": "Karnal Mandi",
    "Delhi": "Delhi Mandi", "Goa": "Mapusa Market", "Ladakh": "Leh Market",
}


# ---------------------------------------------------------------------------
# CSV header (unified IoT + AI features)
# ---------------------------------------------------------------------------

HEADER = [
    "farm_id",
    "timestamp",
    "state",
    "district",
    "crop",
    "category",
    "season",
    # IoT soil sensors
    "soil_moisture_percent",
    "soil_temperature_c",
    "soil_ph",
    "soil_ec_dS_per_m",
    "n_level_mg_kg",
    "p_level_mg_kg",
    "k_level_mg_kg",
    # IoT weather sensors
    "air_temperature_c",
    "relative_humidity_percent",
    "rainfall_mm_last_24h",
    "wind_speed_m_s",
    # IoT plant / health sensors
    "ndvi_index",
    "leaf_wetness_percent",
    "canopy_temperature_c",
    # IoT operations
    "irrigation_on",
    "irrigation_amount_mm",
    "fertilizer_applied",
    "fertilizer_type",
    "pesticide_applied",
    # AI features
    "soil_health_index",
    "water_stress_index",
    "disease_risk_index",
    "suitability_score",
    "yield_prediction_t_per_acre",
    "growth_stage",
    "recommendation_score",
]

MARKET_HEADER = [
    "crop_id",
    "crop",
    "category",
    "state",
    "mandi",
    "month",
    "price_per_quintal",
    "demand_level",
    "data_source",
]


# ---------------------------------------------------------------------------
# State / climate helpers
# ---------------------------------------------------------------------------

def _load_state_climate() -> dict:
    """Load state climate baselines from data/weather_samples.json."""
    with open(WEATHER_PATH, encoding="utf-8") as f:
        return json.load(f).get("states", {})


def state_temp_c(state_data: dict, month: int) -> float:
    """Baseline temperature for a state in a given month."""
    summer = state_data.get("avg_temp_summer", 32)
    winter = state_data.get("avg_temp_winter", 22)
    if month in [11, 12, 1, 2]:
        base = winter
    elif month in [3, 4, 5, 6]:
        base = summer
    else:
        base = (summer + winter) / 2
    return base


# ---------------------------------------------------------------------------
# Crop-aware simulation helpers
# ---------------------------------------------------------------------------

def near_range(lo: float, hi: float, width_scale: float = 0.6) -> float:
    """Draw a value near a crop's ideal range; sometimes drifts outside it."""
    center = (lo + hi) / 2
    width = max(hi - lo, 1.0)
    value = random.gauss(center, width * width_scale)
    if random.random() < 0.25:
        value += random.uniform(-width, width)
    return value


def _range_score(value: float, lo: float, hi: float, margin: float = 5.0) -> float:
    """Score 0-100 how well a value fits a range (mirrors the agents)."""
    if lo <= value <= hi:
        return 100.0
    dist = lo - value if value < lo else value - hi
    if dist <= margin:
        return 60.0
    if dist <= margin * 2:
        return 30.0
    return max(0.0, 100.0 - dist * 5)


# ---------------------------------------------------------------------------
# AI feature computation
# ---------------------------------------------------------------------------

def compute_soil_health_index(soil_moisture, soil_ph, n, p, k) -> float:
    moisture_score = max(0.0, min(1.0, (soil_moisture - 10.0) / 30.0))
    ph_score = max(0.0, min(1.0, 1.0 - abs(soil_ph - 6.8) / 2.0))
    nutrient_score = max(0.0, min(1.0, (n + p + k) / 400.0))
    return round((moisture_score + ph_score + nutrient_score) / 3.0, 2)


def compute_water_stress_index(soil_moisture, rainfall_mm, irrigation_on) -> float:
    if irrigation_on:
        stress = (25.0 - soil_moisture) / 25.0
    else:
        stress = (35.0 - soil_moisture) / 35.0 + (0.3 if rainfall_mm < 5.0 else 0.0)
    return round(max(0.0, min(1.0, stress)), 2)


def compute_disease_risk_index(humidity_percent, leaf_wetness_percent) -> float:
    risk = (humidity_percent / 100.0) * 0.6 + (leaf_wetness_percent / 100.0) * 0.4
    return round(max(0.0, min(1.0, risk)), 2)


def compute_suitability_score(crop: dict, conditions: dict) -> float:
    """0-100 crop-vs-conditions match, mirroring the crop suitability agent."""
    t = _range_score(conditions["air_temperature_c"], *crop["temp_range"])
    h = _range_score(conditions["relative_humidity_percent"], *crop["humidity_range"])
    r = _range_score(conditions["rainfall_mm_last_24h"], *crop["rainfall_range_mm"])
    ph = _range_score(conditions["soil_ph"], *crop["soil_ph_range"])
    m = _range_score(conditions["soil_moisture_percent"], *crop["soil_moisture_range"])
    climate = t * 0.5 + h * 0.25 + r * 0.25
    soil = ph * 0.5 + m * 0.5
    return round(climate * 0.5 + soil * 0.5, 2)


def compute_recommendation_score(
    suitability: float, soil_health: float, water_stress: float, disease_risk: float
) -> float:
    score = (
        suitability * 0.5
        + soil_health * 100.0 * 0.3
        + (1.0 - water_stress) * 100.0 * 0.2
    )
    score -= disease_risk * 10.0
    score += random.gauss(0, 5.0)
    return round(max(0.0, min(100.0, score)) / 100.0, 3)


def compute_yield_prediction(crop: dict, suitability: float, soil_health: float, water_stress: float) -> float:
    base = crop["yield_per_acre_tons"]
    yield_est = (
        base
        * (0.5 + suitability / 200.0)
        * (0.8 + 0.2 * soil_health)
        * (1.1 - 0.2 * water_stress)
    )
    yield_est += random.gauss(0, base * 0.05)
    return round(max(0.1, yield_est), 2)


def random_growth_stage() -> str:
    return random.choice(["vegetative", "flowering", "fruiting", "harvest"])


def get_crop_season(crop: dict, month: int) -> str:
    """Determine season based on crop's season field and current month."""
    crop_season = crop.get("season", "Kharif")
    
    # Map crop season to standard seasons
    if crop_season == "Kharif":
        return "Rainy Season"
    elif crop_season == "Rabi":
        return "Winter"
    elif crop_season == "Summer" or crop_season == "Zaid":
        return "Summer"
    elif crop_season == "Spring":
        return "Spring"
    elif crop_season == "Perennial":
        return "Perennial"
    else:
        # Fallback based on month
        if month in [6, 7, 8, 9, 10]:
            return "Rainy Season"
        elif month in [11, 12, 1, 2]:
            return "Winter"
        elif month in [3, 4, 5]:
            return "Summer"
        return "Spring"


# ---------------------------------------------------------------------------
# Farm crop selection (weighted toward state's major crops)
# ---------------------------------------------------------------------------

def pick_farm_crops(state_data: dict, k: int) -> list:
    majors = [c for c in DATASET_CROP_IDS if c in state_data.get("major_crops", [])]
    selected = set()
    attempts = 0
    while len(selected) < k and attempts < 100:
        if majors and random.random() < 0.5:
            selected.add(random.choice(majors))
        else:
            selected.add(random.choice(DATASET_CROP_IDS))
        attempts += 1
    # Ensure at least 3 crops per farm
    while len(selected) < 3:
        selected.add(random.choice(DATASET_CROP_IDS))
    return list(selected)


# ---------------------------------------------------------------------------
# Main generation logic
# ---------------------------------------------------------------------------

def generate_dataset():
    os.makedirs(DATA_DIR, exist_ok=True)
    states = _load_state_climate()
    filepath = os.path.join(DATA_DIR, OUTPUT_FILE)

    with open(filepath, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(HEADER)

        for farm_idx in range(1, NUM_FARMS + 1):
            farm_id = f"FARM_{farm_idx:03d}"
            state = random.choice(sorted(states.keys()))
            state_data = states[state]
            district = random.choice(DISTRICTS.get(state, ["Central"]))
            farm_crops = pick_farm_crops(state_data, k=random.randint(2, 4))

            for i in range(RECORDS_PER_FARM):
                ts = START_TIME + timedelta(hours=i)
                crop_id = random.choice(farm_crops)
                crop = CROP_DB[crop_id]
                category = crop["category"]
                month = ts.month
                season = get_crop_season(crop, month)

                # IoT soil (crop-aware)
                soil_moisture = round(near_range(*crop["soil_moisture_range"]), 1)
                soil_temperature = round(state_temp_c(state_data, month) + random.uniform(-4, 4), 1)
                soil_ph = round(near_range(*crop["soil_ph_range"], width_scale=0.5), 2)
                soil_ec = round(random.uniform(0.5, 2.5), 2)
                n = round(random.uniform(50.0, 150.0), 1)
                p = round(random.uniform(10.0, 60.0), 1)
                k = round(random.uniform(50.0, 150.0), 1)

                # IoT weather (state climate + crop-aware rainfall)
                air_temp = round(state_temp_c(state_data, month) + random.gauss(0, 3.0), 1)
                humidity = round(near_range(*crop["humidity_range"], width_scale=0.5), 1)
                rainfall = round(max(0.0, near_range(*crop["rainfall_range_mm"], width_scale=0.8)), 1)
                wind_speed = round(max(0.0, random.gauss(3.0, 2.0)), 1)

                # IoT plant/health
                leaf_wetness = round(max(0.0, min(100.0, humidity + random.gauss(0, 15))), 1)
                ndvi = round(max(0.1, min(0.95, 0.55 + soil_moisture / 100.0 + random.gauss(0, 0.1))), 2)
                canopy_temp = round(air_temp + random.uniform(-2.0, 3.0), 1)

                # IoT operations
                irrigation_on = random.random() < 0.4
                irrigation_amount = round(random.uniform(0.0, 15.0), 1) if irrigation_on else 0.0
                fert_applied = random.random() < 0.2
                fert_type = random.choice(["NPK", "Urea", "Organic", "None"]) if fert_applied else "None"
                pesticide_applied = random.random() < 0.15

                # AI features
                soil_health = compute_soil_health_index(soil_moisture, soil_ph, n, p, k)
                water_stress = compute_water_stress_index(soil_moisture, rainfall, irrigation_on)
                disease_risk = compute_disease_risk_index(humidity, leaf_wetness)
                conditions = {
                    "air_temperature_c": air_temp,
                    "relative_humidity_percent": humidity,
                    "rainfall_mm_last_24h": rainfall,
                    "soil_ph": soil_ph,
                    "soil_moisture_percent": soil_moisture,
                }
                suitability = compute_suitability_score(crop, conditions)
                yield_pred = compute_yield_prediction(crop, suitability, soil_health, water_stress)
                growth_stage = random_growth_stage()
                rec_score = compute_recommendation_score(
                    suitability, soil_health, water_stress, disease_risk
                )

                writer.writerow(
                    [
                        farm_id,
                        ts.isoformat(),
                        state,
                        district,
                        DATASET_CROP_NAMES[crop_id],
                        category,
                        season,
                        soil_moisture,
                        soil_temperature,
                        soil_ph,
                        soil_ec,
                        n,
                        p,
                        k,
                        air_temp,
                        humidity,
                        rainfall,
                        wind_speed,
                        ndvi,
                        leaf_wetness,
                        canopy_temp,
                        int(irrigation_on),
                        irrigation_amount,
                        int(fert_applied),
                        fert_type,
                        int(pesticide_applied),
                        soil_health,
                        water_stress,
                        disease_risk,
                        suitability,
                        yield_pred,
                        growth_stage,
                        rec_score,
                    ]
                )

    print(f"Dataset generated at: {filepath}")


# ---------------------------------------------------------------------------
# Market prices generation
# ---------------------------------------------------------------------------

def generate_market_prices():
    os.makedirs(DATA_DIR, exist_ok=True)
    states = _load_state_climate()
    filepath = os.path.join(DATA_DIR, MARKET_FILE)

    with open(filepath, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(MARKET_HEADER)

        for crop_id in DATASET_CROP_IDS:
            crop = CROP_DB[crop_id]
            base = crop["market_price_per_quintal"]
            demand = crop["market_demand"]

            for state in sorted(states.keys()):
                mandi = MARKET_MANDI.get(state, "Local Mandi")
                for month in range(1, 13):
                    seasonal = 1 + 0.15 * math.sin((month - 3) / 12.0 * 2 * math.pi)
                    price = round(base * seasonal * random.uniform(0.9, 1.1) / 50) * 50
                    price = max(50, price)
                    writer.writerow(
                        [crop_id, crop["name"], crop["category"], state, mandi, month, price, demand, "synthetic_2025"]
                    )

    print(f"Market prices generated at: {filepath}")


if __name__ == "__main__":
    generate_dataset()
    generate_market_prices()
