"""Verify deployed ML artifact presence and loadability (no retraining)."""
from __future__ import annotations
import json, os, sys, time
from pathlib import Path
PROJECT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT / "backend"))
sys.path.insert(0, str(PROJECT))
import joblib

def size(p): 
    p=Path(p); return p.stat().st_size if p.exists() else None

artifacts = {
  "crop_model_best": PROJECT/"backend/ml/models/crop_recommender_best.pkl",
  "crop_encoders": PROJECT/"backend/ml/models/encoders.pkl",
  "crop_scaler": PROJECT/"backend/ml/models/scaler.pkl",
  "crop_label_encoder": PROJECT/"backend/ml/models/label_encoder.pkl",
  "yield_model": PROJECT/"backend/ml/models/yield_xgboost.joblib",
  "disease_model": PROJECT/"backend/ml/models/disease_xgboost.joblib",
  "etl_preprocessor": PROJECT/"backend/ml/data/models/preprocessor.pkl",
  "etl_label_encoder": PROJECT/"backend/ml/data/models/label_encoder.pkl",
}
report = {"timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"), "artifacts": {}, "load_checks": {}}
for k,p in artifacts.items():
    report["artifacts"][k] = {"path": str(p), "exists": p.exists(), "bytes": size(p)}

# load checks (safe)
for k in ["crop_model_best","crop_label_encoder","yield_model","disease_model"]:
    p=artifacts[k]
    if not p.exists():
        report["load_checks"][k] = {"ok": False, "error":"missing"}
        continue
    t0=time.perf_counter()
    try:
        obj = joblib.load(p)
        report["load_checks"][k] = {"ok": True, "type": type(obj).__name__, "load_ms": round((time.perf_counter()-t0)*1000,2)}
    except Exception as e:
        report["load_checks"][k] = {"ok": False, "error": str(e)[:300]}

# model service smoke test (does not require server)
try:
    from app.services.model_service import predict_crop_probabilities
    from app.schemas.agent_models import AgentContext, LocationEnrichment
    ctx = AgentContext(farm_id="bench",state="Tamil Nadu",district="Madurai",soil_type="loamy",soil_ph=6.5,nitrogen=120,phosphorus=35,potassium=160,organic_carbon=1.2,moisture=45,drainage="well-drained",area_acres=5.0,irrigation_type="drip",irrigation_source="borewell",water_availability="abundant",season="Kharif")
    loc = LocationEnrichment(state="Tamil Nadu",district="Madurai",climate_type="tropical",avg_temp_c=30.0,avg_humidity_pct=65.0,avg_rainfall_mm=100.0,typical_season="Kharif",major_crops=["mango","banana","coconut"])
    probs = predict_crop_probabilities(ctx, loc)
    top = sorted(probs.items(), key=lambda x:-x[1])[:5]
    report["model_service_smoke"] = {"ok": True, "num_crops_scored": len(probs), "top5": top}
except Exception as e:
    report["model_service_smoke"] = {"ok": False, "error": str(e)[:500]}

out = PROJECT/"report/model_verification.json"
out.write_text(json.dumps(report, indent=2), encoding="utf-8")
print(json.dumps({"saved":str(out), "artifacts_ok": all(v["exists"] for v in report["artifacts"].values()), "model_service_smoke_ok": report["model_service_smoke"]["ok"]}, indent=2))
