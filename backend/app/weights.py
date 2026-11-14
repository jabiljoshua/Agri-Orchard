"""Centralized suitability scoring weights for AgriOrchard AI.

All weights used across agents and services should be imported from this module
to ensure consistency and enable future regional/crop-specific calibration.
"""

from typing import Dict, Any


# Primary suitability factor weights (must sum to 1.0)
PRIMARY_WEIGHTS = {
    "climate": 0.35,
    "soil": 0.35,
    "water": 0.30,
}

# Climate sub-factor weights (must sum to 1.0)
CLIMATE_SUB_WEIGHTS = {
    "temperature": 0.50,
    "humidity": 0.25,
    "rainfall": 0.25,
}

# Soil sub-factor weights (must sum to 1.0)
SOIL_SUB_WEIGHTS = {
    "ph": 0.40,
    "moisture": 0.30,
    "soil_type": 0.30,
}

# Water scoring uses a lookup table (not continuous weights)
# See crop_suitability_agent.py _calculate_water_score()

# Blending weights for multi-source score combination
BLENDING_WEIGHTS = {
    "suitability_ml_vs_rules": {"ml": 0.4, "rules": 0.6},
    "yield_ml_vs_rules": {"ml": 0.7, "rules": 0.3},
    "disease_ml_vs_rules": {"ml": 0.4, "rules": 0.6},
    "priors_suitability": 0.3,
    "priors_yield": 0.4,
    "priors_disease": 0.3,
    "season_match": 1.0,
    "season_mismatch": 0.3,
}

# Season suitability modifier values
SEASON_MODIFIERS = {
    "match": 1.0,
    "mismatch": 0.3,
}

# Suitability cutoff threshold (crops below this are pruned)
SUITABILITY_CUTOFF = 5.0

# Tie-breaking hierarchy (in order of priority)
TIE_BREAKING = [
    "suitability_pct",
    "net_margin_per_acre",
    "disease_risk_score",  # lower is better
]

# Explanations for each weight category
WEIGHT_EXPLANATIONS = {
    "climate": (
        "Captures temperature, humidity, and rainfall suitability for the crop's "
        "physiological needs. Temperature drives phenology; humidity affects disease "
        "pressure; rainfall determines water availability."
    ),
    "soil": (
        "Captures pH (nutrient availability), soil moisture (root zone water), and "
        "soil type (texture/drainage/root penetration). These directly affect nutrient "
        "uptake and root health."
    ),
    "water": (
        "Matches crop water requirement (high/moderate/low) against farm water "
        "availability (abundant/moderate/scarce). Uses a lookup table rather than "
        "continuous weight."
    ),
    "why_fixed": (
        "Weights are fixed across all crops and regions in the current implementation. "
        "They were derived from general agronomic principles for tropical fruit crops "
        "in Tamil Nadu."
    ),
    "regional_variability": (
        "Optimal weights vary by agro-ecological zone. E.g., in arid regions water "
        "weight should increase; in high-rainfall zones disease risk (linked to "
        "humidity) may warrant higher climate weight."
    ),
    "future_tuning": (
        "Agronomists could calibrate weights per crop/region via: "
        "(1) A/B testing with field trials, "
        "(2) Sensitivity analysis on historical yield data, "
        "(3) Expert elicitation workshops, "
        "(4) Bayesian optimization on validation datasets."
    ),
}

# Disclaimers about weight limitations
WEIGHT_DISCLAIMERS = [
    "Current weights are calibrated for Tamil Nadu tropical fruit crops. "
    "They may not be optimal for other regions or crop types.",
    "Weights do not account for crop-specific physiological differences "
    "(e.g., mango vs banana water needs).",
    "Fixed weights assume equal importance across all 57 crops, "
    "which is a simplification.",
    "No formal sensitivity analysis has been conducted to quantify "
    "recommendation stability.",
]

# Planned sensitivity analysis configurations
PLANNED_SENSITIVITY_CONFIGURATIONS = [
    {"name": "Default (Current)", "climate": 0.35, "soil": 0.35, "water": 0.30},
    {"name": "Climate-Focused", "climate": 0.50, "soil": 0.25, "water": 0.25},
    {"name": "Soil-Focused", "climate": 0.25, "soil": 0.50, "water": 0.25},
    {"name": "Water-Focused", "climate": 0.25, "soil": 0.25, "water": 0.50},
    {"name": "Equal Weights", "climate": 0.33, "soil": 0.33, "water": 0.34},
]

PROTOTYPE_NOTE = (
    "The weight selector below is a VISUALIZATION PROTOTYPE ONLY. "
    "It does not recalculate recommendations from the backend. "
    "Real recalculation requires backend API support."
)

DATA_PROVENANCE = "simulated"


def get_all_weights() -> Dict[str, Any]:
    """Return complete weights configuration for API responses."""
    return {
        "weights": {
            "primary": PRIMARY_WEIGHTS,
            "climate_sub": CLIMATE_SUB_WEIGHTS,
            "soil_sub": SOIL_SUB_WEIGHTS,
            "water": "lookup_table",
            "blending": BLENDING_WEIGHTS,
        },
        "explanations": WEIGHT_EXPLANATIONS,
        "sensitivity_analysis": {
            "status": "planned",
            "note": "Planned sensitivity analysis: different weight combinations will be tested to measure how often the recommended crop changes.",
            "planned_configurations": PLANNED_SENSITIVITY_CONFIGURATIONS,
            "prototype_note": PROTOTYPE_NOTE,
        },
        "disclaimers": WEIGHT_DISCLAIMERS,
        "data_provenance": DATA_PROVENANCE,
    }


def validate_weights(weights: Dict[str, float]) -> bool:
    """Validate that primary weights sum to 1.0 (within floating point tolerance)."""
    total = sum(weights.values())
    return abs(total - 1.0) < 1e-9


# Validate on import
assert validate_weights(PRIMARY_WEIGHTS), "PRIMARY_WEIGHTS must sum to 1.0"
assert validate_weights(CLIMATE_SUB_WEIGHTS), "CLIMATE_SUB_WEIGHTS must sum to 1.0"
assert validate_weights(SOIL_SUB_WEIGHTS), "SOIL_SUB_WEIGHTS must sum to 1.0"
assert validate_weights(BLENDING_WEIGHTS["suitability_ml_vs_rules"]), "suitability_ml_vs_rules must sum to 1.0"
assert validate_weights(BLENDING_WEIGHTS["yield_ml_vs_rules"]), "yield_ml_vs_rules must sum to 1.0"
assert validate_weights(BLENDING_WEIGHTS["disease_ml_vs_rules"]), "disease_ml_vs_rules must sum to 1.0"