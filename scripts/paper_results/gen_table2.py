"""Generate Table II - sample recommendation output via the real multi-agent orchestrator."""

import sys
import os
import json

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, PROJECT_ROOT)

from backend.app.schemas.farm_profile import FarmProfile
from backend.app.agents import orchestrator

farm = FarmProfile(
    farm_id="FARM-0001",
    farmer_name="Rajesh Kumar (Sample Orchard)",
    location={
        "country": "India",
        "state": "Tamil Nadu",
        "district": "Madurai",
        "village": "Melur",
        "latitude": "9.9252",
        "longitude": "78.1198",
        "pincode": "625001",
    },
    soil={
        "soil_type": "loamy",
        "soil_ph": 6.5,
        "nitrogen_mg_kg": 120.0,
        "phosphorus_mg_kg": 35.0,
        "potassium_mg_kg": 160.0,
        "organic_carbon_pct": 1.2,
        "moisture_pct": 45.0,
        "drainage": "well-drained",
    },
    area_acres=5.0,
    irrigation={"type": "drip", "source": "borewell", "availability": "abundant"},
    crop_history=None,
    notes="Sample orchard for paper Table II",
    created_at=None,
)

result = orchestrator.process(farm, season="Perennial")

rows = []
for rec in result.recommendations[:3]:
    y = rec.yield_prediction
    d = rec.disease_risk
    sb = rec.score_breakdown
    rows.append({
        "rank": rec.rank,
        "crop": rec.crop_name,
        "suitability": rec.suitability_pct,
        "climate": sb["climate"],
        "soil": sb["soil"],
        "water": sb["water"],
        "yield_tons_per_acre": y.predicted_yield_tons_per_acre,
        "revenue_per_acre": y.revenue_estimate_per_acre,
        "risk_level": d.risk_level,
        "risk_score": d.risk_score,
    })

out = {
    "farm_id": result.farm_id,
    "location": {
        "state": result.location.state,
        "district": result.location.district,
        "climate_type": result.location.climate_type,
        "avg_temp_c": result.location.avg_temp_c,
        "avg_humidity_pct": result.location.avg_humidity_pct,
        "avg_rainfall_mm": result.location.avg_rainfall_mm,
    },
    "total_crops_evaluated": result.total_crops_evaluated,
    "top3": rows,
}

with open(os.path.join(os.path.dirname(__file__), "table2_output.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, indent=2, ensure_ascii=False)

print(json.dumps(out, indent=2, ensure_ascii=False))
