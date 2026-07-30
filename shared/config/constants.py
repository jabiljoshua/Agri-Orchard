"""Shared constants for AgriOrchard AI platform."""

# MQTT topics
MQTT_TOPIC_TEMPLATE = "orchard/{node_id}/data"
MQTT_WILDCARD_TOPIC = "orchard/+/data"

# InfluxDB
INFLUX_MEASUREMENT = "orchard_sensors"
DEFAULT_ORG = "agriorchard"
DEFAULT_BUCKET = "orchard"
DEFAULT_TOKEN = "dev-token-12345"

# ─── Crop categories ──────────────────────────────────────────
CROP_CATEGORIES = {
    "cereal": ["rice", "wheat", "maize", "sorghum", "pearl_millet", "finger_millet", "barley"],
    "pulse": ["chickpea", "pigeonpea", "mung_bean", "black_gram", "lentil", "soybean"],
    "oilseed": ["groundnut", "mustard", "sunflower", "sesame"],
    "vegetable": [
        "tomato", "potato", "onion", "brinjal", "okra",
        "cabbage", "cauliflower", "spinach", "carrot",
    ],
    "fruit": [
        "apple", "mango", "banana", "orange", "papaya",
        "guava", "pomegranate", "lemon",
    ],
    "cash_crop": ["sugarcane", "cotton"],
    "spice": ["chilli", "turmeric", "ginger"],
}

# Legacy fruit-only categories (kept for backward compatibility)
FRUIT_CATEGORIES = {
    "tree_fruit": ["apple", "mango", "orange", "guava", "pomegranate", "lemon"],
    "tropical": ["mango", "banana", "papaya"],
    "citrus": ["orange", "lemon"],
    "subtropical": ["guava", "pomegranate"],
}

# Season definitions
SEASONS = {
    "kharif": {"label": "Kharif (Monsoon)", "months": "Jun - Oct"},
    "rabi": {"label": "Rabi (Winter)", "months": "Oct - Mar"},
    "perennial": {"label": "Perennial (Year-round)", "months": "Year-round"},
}
