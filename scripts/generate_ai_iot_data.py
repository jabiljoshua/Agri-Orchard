"""
Generate synthetic AI + IoT agritech dataset for fruits and vegetables in India.

Usage:
    python scripts/generate_ai_iot_data.py

Outputs:
    data/ai_iot_agri_dataset.csv
"""

import csv
import random
import datetime
import os


# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

# How many farms and records you want
NUM_FARMS = 20           # increase to 100+ for larger dataset
RECORDS_PER_FARM = 500   # increase to 2000+ for more time points per farm

# Start timestamp for simulation
START_TIME = datetime.datetime(2025, 1, 1)

# Output path (relative to project root)
OUTPUT_DIR = "data"
OUTPUT_FILE = "ai_iot_agri_dataset.csv"


# ---------------------------------------------------------------------------
# Static data: crops, states, districts
# ---------------------------------------------------------------------------

CROPS = [
    {"crop": "Mango",       "category": "fruit"},
    {"crop": "Banana",      "category": "fruit"},
    {"crop": "Papaya",      "category": "fruit"},
    {"crop": "Pomegranate", "category": "fruit"},
    {"crop": "Apple",       "category": "fruit"},
    {"crop": "Tomato",      "category": "vegetable"},
    {"crop": "Onion",       "category": "vegetable"},
    {"crop": "Brinjal",     "category": "vegetable"},
    {"crop": "Chillies",    "category": "vegetable"},
    {"crop": "Cabbage",     "category": "vegetable"},
]

STATES = ["Tamil Nadu", "Kerala", "Karnataka", "Andhra Pradesh", "Telangana"]

DISTRICTS = [
    "Coimbatore",
    "Dindigul",
    "Madurai",
    "Erode",
    "Salem",
    "Thrissur",
    "Kasargod",
    "Mysuru",
    "Chittoor",
    "Hyderabad",
]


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
    "yield_prediction_t_per_acre",
    "growth_stage",
    "recommendation_score",
]


# ---------------------------------------------------------------------------
# Helper functions for synthetic values
# ---------------------------------------------------------------------------

def simulate_soil_ph(crop_category: str) -> float:
    """Fruit crops slightly more acidic, vegetables slightly more neutral."""
    base = 6.5 if crop_category == "fruit" else 7.0
    return round(random.uniform(base - 0.5, base + 0.5), 2)


def simulate_soil_moisture() -> float:
    """Typical soil moisture percentage range."""
    return round(random.uniform(15.0, 45.0), 1)


def simulate_npk():
    """Simple NPK level simulation in mg/kg."""
    n = round(random.uniform(50.0, 150.0), 1)
    p = round(random.uniform(10.0, 60.0), 1)
    k = round(random.uniform(50.0, 150.0), 1)
    return n, p, k


def simulate_air_temp(state: str) -> float:
    """Slightly hotter for some states."""
    base = 30.0 if state in ["Tamil Nadu", "Andhra Pradesh", "Telangana"] else 28.0
    return round(random.uniform(base - 4.0, base + 4.0), 1)


def compute_soil_health_index(
    soil_moisture: float,
    soil_ph: float,
    n: float,
    p: float,
    k: float,
) -> float:
    """Crude soil health score 0–1 from moisture + pH + NPK."""
    moisture_score = max(0.0, min(1.0, (soil_moisture - 10.0) / 30.0))
    ph_score = max(0.0, min(1.0, 1.0 - abs(soil_ph - 6.8) / 2.0))
    nutrient_score = max(0.0, min(1.0, (n + p + k) / 400.0))
    return round((moisture_score + ph_score + nutrient_score) / 3.0, 2)


def compute_water_stress_index(
    soil_moisture: float,
    rainfall_mm: float,
    irrigation_on: bool,
) -> float:
    """Higher index = more stress."""
    if irrigation_on:
        stress = (25.0 - soil_moisture) / 25.0
    else:
        stress = (35.0 - soil_moisture) / 35.0 + (0.3 if rainfall_mm < 5.0 else 0.0)
    return round(max(0.0, min(1.0, stress)), 2)


def compute_disease_risk_index(
    humidity_percent: float,
    leaf_wetness_percent: float,
) -> float:
    """Simple combination of humidity + leaf wetness."""
    risk = (humidity_percent / 100.0) * 0.6 + (leaf_wetness_percent / 100.0) * 0.4
    return round(max(0.0, min(1.0, risk)), 2)


def compute_yield_prediction(
    crop_category: str,
    soil_health_index: float,
) -> float:
    """Yield prediction per acre, fruit vs vegetable baseline."""
    base = 10.0 if crop_category == "fruit" else 5.0
    return round(base * (0.7 + soil_health_index * 0.6), 2)


def compute_recommendation_score(
    soil_health_index: float,
    water_stress_index: float,
    disease_risk_index: float,
) -> float:
    """Overall crop recommendation score 0–1."""
    score = (
        soil_health_index * 0.5
        + (1.0 - water_stress_index) * 0.3
        + (1.0 - disease_risk_index) * 0.2
    )
    return round(max(0.0, min(1.0, score)), 2)


def random_growth_stage() -> str:
    return random.choice(["vegetative", "flowering", "fruiting", "harvest"])


# ---------------------------------------------------------------------------
# Main generation logic
# ---------------------------------------------------------------------------

def generate_dataset(
    num_farms: int = NUM_FARMS,
    records_per_farm: int = RECORDS_PER_FARM,
    start_time: datetime.datetime = START_TIME,
    output_dir: str = OUTPUT_DIR,
    output_file: str = OUTPUT_FILE,
):
    os.makedirs(output_dir, exist_ok=True)
    filepath = os.path.join(output_dir, output_file)

    with open(filepath, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(HEADER)

        for farm_idx in range(1, num_farms + 1):
            farm_id = f"FARM_{farm_idx:03d}"
            state = random.choice(STATES)
            district = random.choice(DISTRICTS)
            # Each farm grows 2–4 crops from the list
            farm_crops = random.sample(CROPS, k=random.randint(2, 4))

            for i in range(records_per_farm):
                ts = start_time + datetime.timedelta(hours=i)
                crop_info = random.choice(farm_crops)
                crop = crop_info["crop"]
                category = crop_info["category"]

                # IoT soil
                soil_moisture = simulate_soil_moisture()
                soil_temperature = round(random.uniform(20.0, 32.0), 1)
                soil_ph = simulate_soil_ph(category)
                soil_ec = round(random.uniform(0.5, 2.5), 2)
                n, p, k = simulate_npk()

                # IoT weather
                air_temp = simulate_air_temp(state)
                humidity = round(random.uniform(40.0, 95.0), 1)
                rainfall = round(random.uniform(0.0, 40.0), 1)
                wind_speed = round(random.uniform(0.0, 8.0), 1)

                # IoT plant/health
                ndvi = round(random.uniform(0.3, 0.9), 2)
                leaf_wetness = round(random.uniform(10.0, 90.0), 1)
                canopy_temp = round(air_temp + random.uniform(-2.0, 3.0), 1)

                # IoT operations
                irrigation_on = random.random() < 0.4
                irrigation_amount = round(
                    random.uniform(0.0, 15.0), 1
                ) if irrigation_on else 0.0
                fert_applied = random.random() < 0.2
                fert_type = (
                    random.choice(["NPK", "Urea", "Organic", "None"])
                    if fert_applied
                    else "None"
                )
                pesticide_applied = random.random() < 0.15

                # AI features
                soil_health = compute_soil_health_index(
                    soil_moisture, soil_ph, n, p, k
                )
                water_stress = compute_water_stress_index(
                    soil_moisture, rainfall, irrigation_on
                )
                disease_risk = compute_disease_risk_index(
                    humidity, leaf_wetness
                )
                yield_pred = compute_yield_prediction(category, soil_health)
                growth_stage = random_growth_stage()
                rec_score = compute_recommendation_score(
                    soil_health, water_stress, disease_risk
                )

                writer.writerow(
                    [
                        farm_id,
                        ts.isoformat(),
                        state,
                        district,
                        crop,
                        category,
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
                        yield_pred,
                        growth_stage,
                        rec_score,
                    ]
                )

    print(f"Dataset generated at: {filepath}")


if __name__ == "__main__":
    generate_dataset()
