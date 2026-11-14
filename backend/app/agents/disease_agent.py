"""Disease & Risk Agent — assesses disease/pest risk for each fruit crop."""

from typing import List

from ..schemas.agent_models import AgentContext, DiseaseRisk, CropSuitabilityScore, LocationEnrichment
from ..services.disease_model_service import predict_disease_risk

from shared.config.crop_data import CROPS
from ..services.dataset_service import get_crop_priors

DISEASE_PROFILES = {
    "mango": {
        "high_humidity": ["Powdery Mildew", "Anthracnose", "Sooty Mold"],
        "high_temp": ["Mango Hopper", "Mealybug"],
        "waterlogged": ["Root Rot", "Fungal Infections"],
        "general": ["Fruit Fly", "Leaf Cutting Weevil"],
    },
    "banana": {
        "high_humidity": ["Sigatoka Leaf Spot", "Panama Disease", "Anthracnose"],
        "high_temp": ["Banana Weevil", "Nematodes"],
        "waterlogged": ["Erwinia Rot", "Rhizome Rot"],
        "general": ["Bunchy Top Virus", "Banana Aphid"],
    },
    "apple": {
        "high_humidity": ["Apple Scab", "Powdery Mildew", "Fire Blight"],
        "high_temp": ["Woolly Aphid", "Red Spider Mite"],
        "waterlogged": ["Collar Rot", "Root Rot"],
        "general": ["Codling Moth", "Apple Maggot"],
    },
    "orange": {
        "high_humidity": ["Citrus Canker", "Greening (HLB)", "Melanose"],
        "high_temp": ["Citrus Leaf Miner", "Scale Insects"],
        "waterlogged": ["Phytophthora Gummosis", "Root Rot"],
        "general": ["Fruit Fly", "Aphids"],
    },
    "guava": {
        "high_humidity": ["Guava Wilt", "Anthracnose", "Algal Spot"],
        "high_temp": ["Fruit Fly", "Bark Eating Caterpillar"],
        "waterlogged": ["Root Knot Nematode", "Fungal Rot"],
        "general": ["Scale Insects", "Mealybug"],
    },
    "pomegranate": {
        "high_humidity": ["Fruit Spot", "Bacterial Blight", "Anthracnose"],
        "high_temp": ["Thrips", "Mites", "Butterfly"],
        "waterlogged": ["Root Rot", "Wilt Complex"],
        "general": ["Aphids", "Whitefly"],
    },
    "papaya": {
        "high_humidity": ["Papaya Ringspot Virus", "Anthracnose", "Mildew"],
        "high_temp": ["Mites", "Whitefly"],
        "waterlogged": ["Pythium Rot", "Root Rot"],
        "general": ["Fruit Fly", "Leafhopper"],
    },
    "lemon": {
        "high_humidity": ["Citrus Canker", "Greening (HLB)", "Scab"],
        "high_temp": ["Leaf Miner", "Rust Mite"],
        "waterlogged": ["Phytophthora Root Rot", "Gummosis"],
        "general": ["Aphids", "Fruit Fly"],
    },
}

PREVENTION_TIPS = {
    "general": [
        "Practice crop rotation with non-host crops",
        "Use disease-free certified planting material",
        "Maintain field hygiene and remove infected plant debris",
        "Install yellow sticky traps for pest monitoring",
        "Apply neem-based organic pesticides as preventive measure",
    ],
    "high_humidity": [
        "Ensure proper spacing for air circulation",
        "Prune dense canopy to improve light penetration",
        "Apply copper-based fungicides during monsoon",
        "Use drip irrigation to avoid leaf wetness",
        "Monitor weather forecast and apply preventive sprays before rain",
    ],
    "high_temp": [
        "Apply mulch to conserve soil moisture and reduce heat stress",
        "Use shade nets for young plants",
        "Schedule irrigation during early morning or evening",
        "Monitor pest populations closely during hot spells",
    ],
    "waterlogged": [
        "Improve drainage with raised beds or furrows",
        "Avoid over-irrigation during rainy season",
        "Apply Trichoderma-based biofungicides to soil",
        "Use ridge planting for better root aeration",
    ],
}


def process(
    context: AgentContext,
    location: LocationEnrichment,
    suitability_scores: List[CropSuitabilityScore],
) -> List[DiseaseRisk]:
    results = []

    for score in suitability_scores:
        crop_id = score.crop_id
        crop = CROPS.get(crop_id)
        if not crop:
            continue

        profile = DISEASE_PROFILES.get(crop_id, {})
        risk_score = _calculate_risk(context, location)

        # Cross-reference with dataset disease risk priors
        priors = get_crop_priors(state=context.state, crop_id=crop_id)
        if priors and priors["record_count"] > 0:
            prior_disease = priors["prior_disease_risk"] * 95
            risk_score = round(risk_score * 0.7 + prior_disease * 0.3, 1)

        # Cross-reference with ML model prediction (NEW)
        try:
            ml_risk = predict_disease_risk(context, location, crop_id)
            ml_risk_score = ml_risk["risk_score"]
            risk_score = round(risk_score * 0.6 + ml_risk_score * 0.4, 1)
        except Exception as e:
            print(f"[WARN] ML disease prediction failed for {crop_id}: {e}")

        risk_level = _risk_level(risk_score)

        diseases = []
        if risk_score > 60:
            diseases.extend(profile.get("general", []))
        if location.avg_humidity_pct > 70:
            diseases.extend(profile.get("high_humidity", []))
        if location.avg_temp_c > 35:
            diseases.extend(profile.get("high_temp", []))
        if context.moisture and context.moisture > 70:
            diseases.extend(profile.get("waterlogged", []))
        if not diseases:
            diseases = profile.get("general", ["Minimal disease pressure expected"])

        tips = _get_prevention_tips(risk_score, location, context)

        results.append(DiseaseRisk(
            crop_id=crop_id,
            crop_name=crop["name"],
            risk_level=risk_level,
            risk_score=round(risk_score, 1),
            common_diseases=diseases[:5],
            prevention_tips=tips[:4],
        ))

    return results


def _calculate_risk(context: AgentContext, location: LocationEnrichment) -> float:
    base = 30.0
    if location.avg_humidity_pct > 75:
        base += 20
    if location.avg_humidity_pct > 85:
        base += 15
    if location.avg_temp_c > 35:
        base += 15
    if location.avg_temp_c < 10:
        base += 10
    if context.moisture and context.moisture > 70:
        base += 10
    if context.moisture and context.moisture < 20:
        base += 5
    if context.drainage and context.drainage == "poor":
        base += 10
    return min(base, 95)


def _risk_level(score: float) -> str:
    if score >= 70:
        return "high"
    if score >= 45:
        return "moderate"
    return "low"


def _get_prevention_tips(risk_score: float, location: LocationEnrichment, context: AgentContext) -> list:
    tips = list(PREVENTION_TIPS["general"])

    if location.avg_humidity_pct > 70:
        tips.extend(PREVENTION_TIPS["high_humidity"])
    if location.avg_temp_c > 35:
        tips.extend(PREVENTION_TIPS["high_temp"])
    if context.moisture and context.moisture > 70:
        tips.extend(PREVENTION_TIPS["waterlogged"])

    return tips
