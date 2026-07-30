"""Explanation service — generates actionable advice for recommended crops."""

from typing import Optional, Dict, Any
from shared.config.crop_data import CROPS


def generate_advice(
    crop_id: str,
    crop_name: str,
    suitability_score: int,
    field_conditions: Optional[Dict[str, Any]] = None,
    season: Optional[str] = None,
    location: Optional[dict] = None,
) -> dict:
    """Generate detailed farming advice for a specific crop."""
    crop = CROPS.get(crop_id, {})
    crop_name = crop.get("name", crop_name)

    if not crop:
        return _generic_advice(crop_name, suitability_score)

    sowing_months = crop.get("sowing_months", [6, 7])
    harvest_months = crop.get("harvest_months", [10, 11])

    soil_prep = _soil_prep_text(crop, field_conditions)
    sowing_text = _sowing_text(crop, sowing_months)
    irrigation_text = _irrigation_text(crop, field_conditions)
    fertilizer_text = _fertilizer_text(crop)
    market_text = _market_timing_text(crop, harvest_months)
    tips = _additional_tips(crop, suitability_score, field_conditions)

    summary = _summary_text(crop, suitability_score)

    return {
        "crop": crop_name,
        "summary": summary,
        "soil_prep": soil_prep,
        "sowing": sowing_text,
        "irrigation": irrigation_text,
        "fertilizer": fertilizer_text,
        "market_timing": market_text,
        "additional_tips": tips,
    }


def _summary_text(crop: dict, score: int) -> str:
    name = crop["name"]
    if score >= 80:
        return f"{name} is an excellent fit ({score}%) for your land conditions. All major parameters align well."
    elif score >= 60:
        return f"{name} is a good fit ({score}%) for your conditions. Some parameters may need management."
    elif score >= 40:
        return f"{name} is moderately suitable ({score}%). Consider optimizing soil and water management."
    else:
        return f"{name} has low suitability ({score}%) for current conditions. Consider alternative crops or significant amendments."


def _soil_prep_text(crop: dict, conditions: Optional[dict]) -> str:
    ph_range = crop.get("soil_ph_range", (6.0, 7.0))
    soil_types = crop.get("soil_type", ["loamy"])
    water_req = crop.get("water_requirement", "moderate")

    text = f"Prepare land with {', '.join(soil_types[:2])} soil preferred. "
    text += f"Target soil pH of {ph_range[0]}-{ph_range[1]}. "
    text += "Apply well-decomposed FYM or compost at 10-15 tons/hectare. "
    text += "Ensure thorough ploughing 2-3 times before sowing."

    if water_req == "high":
        text += " Ensure proper bunding and irrigation channels for water-intensive cultivation."
    elif water_req == "low":
        text += " This crop is drought-tolerant, but basic moisture retention is beneficial."

    return text


def _sowing_text(crop: dict, months: list) -> str:
    month_names = {
        1: "January", 2: "February", 3: "March", 4: "April",
        5: "May", 6: "June", 7: "July", 8: "August",
        9: "September", 10: "October", 11: "November", 12: "December",
    }
    sowing_time = ", ".join(month_names.get(m, str(m)) for m in months)
    season = crop.get("season", "Kharif")
    duration = crop.get("growth_duration_days", 90)

    text = f"Sow during {sowing_time} ({season} season). "
    text += f"Growth duration is approximately {duration} days. "
    text += "Use certified, high-quality seeds from approved suppliers. "
    text += "Maintain proper row spacing as recommended for the variety."

    return text


def _irrigation_text(crop: dict, conditions: Optional[dict]) -> str:
    water_req = crop.get("water_requirement", "moderate")
    current_moisture = conditions.get("moisture") if conditions else None

    moisture_map = {
        "high": "This crop requires regular and adequate irrigation. Waterlogging should be avoided. Maintain consistent soil moisture throughout the growing period.",
        "moderate": "This crop needs moderate irrigation. Water when the top 2-3 cm of soil dries out. Avoid over-watering which can cause root rot.",
        "low": "This crop is relatively drought-tolerant. Irrigate only when soil is visibly dry. Excess moisture can harm this crop.",
    }

    text = moisture_map.get(water_req, moisture_map["moderate"])

    if current_moisture is not None:
        if current_moisture < 30:
            text += f" Current soil moisture ({current_moisture}%) is low — start irrigation immediately."
        elif current_moisture > 80:
            text += f" Current soil moisture ({current_moisture}%) is high — reduce irrigation to prevent waterlogging."
        else:
            text += f" Current soil moisture ({current_moisture}%) is within acceptable range."

    return text


def _fertilizer_text(crop: dict) -> str:
    category = crop.get("category", "")
    category_fertilizer = {
        "cereal": "Apply NPK 120:60:40 kg/ha. Split nitrogen into 3 doses (basal, 30 days, 60 days). Apply zinc sulphate 25 kg/ha if deficient.",
        "pulse": "Apply NPK 20:40:20 kg/ha. Use Rhizobium inoculant for seed treatment. Apply phosphorus at sowing time.",
        "oilseed": "Apply NPK 40:20:20 kg/ha. Apply boron 10 kg/ha at sowing. Sulphur application improves oil content.",
        "vegetable": "Apply well-decomposed FYM 15-20 tons/ha. NPK 100:60:60 kg/ha as basal dose. Top-dress with nitrogen at 30 and 45 days.",
        "fruit": "Apply FYM 50-100 kg/tree/year. NPK 500:250:500 g/tree for young trees. Increase proportionally for bearing trees.",
        "cash_crop": "Apply NPK as per crop-specific recommendations. Sugarcane: 300:100:100 kg/ha. Cotton: 60:30:30 kg/ha.",
        "spice": "Apply FYM 20-25 tons/ha. NPK 60:40:40 kg/ha. Mulching helps retain moisture and suppress weeds.",
    }

    return category_fertilizer.get(category, "Apply balanced NPK fertilizer based on soil test results. Use organic matter to improve soil health.")


def _market_timing_text(crop: dict, months: list) -> str:
    month_names = {
        1: "January", 2: "February", 3: "March", 4: "April",
        5: "May", 6: "June", 7: "July", 8: "August",
        9: "September", 10: "October", 11: "November", 12: "December",
    }
    harvest_time = ", ".join(month_names.get(m, str(m)) for m in months)
    demand = crop.get("market_demand", "medium")
    price = crop.get("market_price_per_quintal", 0)

    text = f"Harvest typically in {harvest_time}. "
    if demand == "high":
        text += f"Market demand is HIGH (approx. Rs. {price}/quintal). "
        text += "Sell during peak demand for best prices. Consider pre-harvest contracts with traders."
    elif demand == "medium":
        text += f"Market demand is MODERATE (approx. Rs. {price}/quintal). "
        text += "Check local mandi prices before selling. Avoid distress selling."
    else:
        text += f"Market demand is LOW (approx. Rs. {price}/quintal). "
        text += "Consider value addition or storage to get better prices."

    return text


def _additional_tips(crop: dict, score: int, conditions: Optional[dict]) -> list:
    tips = []
    category = crop.get("category", "")
    water_req = crop.get("water_requirement", "moderate")

    tips.append("Get a soil test done before sowing for precise nutrient management.")
    tips.append("Use integrated pest management (IPM) to reduce chemical costs.")

    if water_req == "high":
        tips.append("Consider drip or sprinkler irrigation to save 30-40% water.")
    if category in ("vegetable", "spice"):
        tips.append("Mulching with crop residue helps retain moisture and control weeds.")
    if category == "pulse":
        tips.append("Pulse crops fix atmospheric nitrogen — reduce chemical nitrogen use.")
    if category == "fruit":
        tips.append("Pruning and training improve fruit quality and reduce disease.")
    if score < 60:
        tips.append("Consider soil amendments or alternative varieties better suited to your conditions.")

    tips.append("Consult your nearest Krishi Vigyan Kendra (KVK) for locally adapted varieties.")

    return tips


def _generic_advice(crop_name: str, score: int) -> dict:
    return {
        "crop": crop_name,
        "summary": f"{crop_name} analysis shows {score}% suitability.",
        "soil_prep": "Prepare land with adequate ploughing. Apply organic matter.",
        "sowing": "Follow recommended sowing time and seed rate for your region.",
        "irrigation": "Maintain adequate soil moisture throughout the growing period.",
        "fertilizer": "Use balanced NPK based on soil test. Add organic matter.",
        "market_timing": "Check local market prices before selling. Avoid distress sales.",
        "additional_tips": [
            "Consult local agricultural extension officers for region-specific advice.",
            "Use certified seeds and quality inputs.",
        ],
    }
