"""Benchmark recommendation/analytics endpoints and record real outputs.

Modes:
  python scripts/benchmark_recommendations.py --mode inprocess
  python scripts/benchmark_recommendations.py --mode live --base-url http://localhost:8000 --token <JWT>

In-process mode uses FastAPI TestClient (no external server) and is suitable for
local reproducible latency/response capture when MongoDB is reachable.
"""
from __future__ import annotations

import argparse
import json
import os
import statistics
import sys
import time
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT / "backend"))
sys.path.insert(0, str(PROJECT))

SAMPLES = [
    {"farm_name":"Sample Madurai","state":"Tamil Nadu","district":"Madurai","village":"Melur","area_acres":2.0,"soil_type":"loamy","soil_ph":6.5,"irrigation_type":"drip","water_source":"borewell","previous_crop":"paddy"},
    {"farm_name":"Sample Coimbatore","state":"Tamil Nadu","district":"Coimbatore","village":"Annur","area_acres":3.0,"soil_type":"red","soil_ph":7.2,"irrigation_type":"sprinkler","water_source":"canal","previous_crop":"groundnut"},
    {"farm_name":"Sample Thanjavur","state":"Tamil Nadu","district":"Thanjavur","village":"Papanasam","area_acres":4.0,"soil_type":"clay_loam","soil_ph":6.8,"irrigation_type":"canal","water_source":"river","previous_crop":"rice"},
    {"farm_name":"Sample Salem","state":"Tamil Nadu","district":"Salem","village":"Attur","area_acres":1.5,"soil_type":"black","soil_ph":7.8,"irrigation_type":"drip","water_source":"borewell","previous_crop":"cotton"},
    {"farm_name":"Sample Erode","state":"Tamil Nadu","district":"Erode","village":"Perundurai","area_acres":2.5,"soil_type":"sandy_loam","soil_ph":6.2,"irrigation_type":"rainfed","water_source":"rain","previous_crop":"banana"},
]


def _stats(values):
    if not values: return {}
    vals = sorted(values)
    p95 = vals[max(0, int(round(0.95 * len(vals))) - 1)]
    return {"count": len(vals), "mean_ms": round(statistics.mean(vals),2), "median_ms": round(statistics.median(vals),2), "p95_ms": round(p95,2), "min_ms": round(min(vals),2), "max_ms": round(max(vals),2)}


def run_inprocess():
    os.environ.setdefault("ENVIRONMENT", "development")
    os.environ.setdefault("MONGODB_DB", os.environ.get("BENCH_MONGODB_DB", "agriorchard_bench"))
    # clear cached settings so env override applies
    from app.config import get_settings
    get_settings.cache_clear()
    from fastapi.testclient import TestClient
    from app.main import app
    with TestClient(app) as client:
        email = f"bench_{int(time.time())}@example.com"
        r = client.post("/api/auth/register", json={"name":"Bench","email":email,"password":"Pass@123"})
        if r.status_code not in (200,201):
            pass
        login = client.post("/api/auth/login", json={"email":email,"password":"Pass@123"})
        if login.status_code != 200:
            login = client.post("/api/auth/login", json={"email":"admin@agriorchard.ai","password":"Admin@123"})
        login.raise_for_status()
        token = login.json().get("access_token") or login.json().get("token")
        headers = {"Authorization": f"Bearer {token}"}
        return run_with_client(client, headers, mode="inprocess-testclient")


def run_live(base_url, token):
    import httpx
    headers = {"Authorization": f"Bearer {token}"}
    class C:
        def post(self, url, **kw): return httpx.post(base_url+url, headers=headers, timeout=60, **kw)
        def get(self, url, **kw): return httpx.get(base_url+url, headers=headers, timeout=60, **kw)
    return run_with_client(C(), headers, mode=f"live:{base_url}")


def run_with_client(client, headers, mode):
    rows = []
    rec_times, ana_times = [], []
    for sample in SAMPLES:
        t0=time.perf_counter(); cr=client.post("/api/farms", json=sample, headers=headers); create_ms=(time.perf_counter()-t0)*1000
        if cr.status_code != 201:
            rows.append({"input":sample, "error":f"create_failed:{cr.status_code}", "detail":cr.text[:500]})
            continue
        farm = cr.json(); farm_id=farm["farm_id"]
        t0=time.perf_counter(); rr=client.post("/api/recommendations", json={"farm_id":farm_id}, headers=headers); rec_ms=(time.perf_counter()-t0)*1000
        t0=time.perf_counter(); ar=client.get(f"/api/analytics/{farm_id}", headers=headers); ana_ms=(time.perf_counter()-t0)*1000
        rec_times.append(rec_ms); ana_times.append(ana_ms)
        rec_json = rr.json() if rr.status_code==200 else {"error":rr.status_code, "detail":rr.text[:300]}
        top = []
        for rec in (rec_json.get("recommendations") or [])[:3]:
            top.append({"crop":rec.get("crop_name"), "score":rec.get("suitability_pct"), "yield_t_per_acre":(rec.get("yield_prediction") or {}).get("predicted_yield_tons_per_acre")})
        rows.append({
            "input":{"district":sample["district"],"village":sample["village"],"soil_type":sample["soil_type"],"soil_ph":sample.get("soil_ph"),"irrigation_type":sample["irrigation_type"],"season":"default"},
            "farm_id":farm_id,
            "create_ms":round(create_ms,2),
            "recommendations_status":rr.status_code,
            "recommendations_ms":round(rec_ms,2),
            "analytics_status":ar.status_code,
            "analytics_ms":round(ana_ms,2),
            "top_crops":top,
        })
    return {"mode":mode, "samples":len(rows), "latency":{"recommendations":_stats(rec_times), "analytics":_stats(ana_times)}, "runs":rows}


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["inprocess","live"], default="inprocess")
    ap.add_argument("--base-url", default="http://localhost:8000")
    ap.add_argument("--token", default="")
    ap.add_argument("--out", default="report/sample_recommendation_runs.json")
    args=ap.parse_args()
    result = run_live(args.base_url, args.token) if args.mode=="live" else run_inprocess()
    out = PROJECT / args.out
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps({"saved":str(out), "latency":result["latency"], "samples":result["samples"]}, indent=2))

if __name__ == "__main__":
    main()
