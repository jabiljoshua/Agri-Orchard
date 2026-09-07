"""Benchmark POST /api/recommendations/inline — end-to-end through all five agents."""

import os
import sys
import time
import json
import statistics

import httpx

BASE = os.getenv("BENCH_BASE", "http://localhost:8000")
WARMUP = int(os.getenv("BENCH_WARMUP", "5"))
N = int(os.getenv("BENCH_N", "30"))

PAYLOAD = {
    "season": "Perennial",
    "farm": {
        "farmer_name": "Rajesh Kumar (Sample Orchard)",
        "location": {
            "country": "India",
            "state": "Tamil Nadu",
            "district": "Madurai",
            "village": "Melur",
            "latitude": "9.9252",
            "longitude": "78.1198",
            "pincode": "625001",
        },
        "soil": {
            "soil_type": "loamy",
            "soil_ph": 6.5,
            "nitrogen_mg_kg": 120.0,
            "phosphorus_mg_kg": 35.0,
            "potassium_mg_kg": 160.0,
            "organic_carbon_pct": 1.2,
            "moisture_pct": 45.0,
            "drainage": "well-drained",
        },
        "area_acres": 5.0,
        "irrigation": {"type": "drip", "source": "borewell", "availability": "abundant"},
        "crop_history": None,
        "notes": "benchmark",
    },
}

client = httpx.Client(base_url=BASE, timeout=300)


def one():
    t0 = time.perf_counter()
    r = client.post("/api/recommendations/inline", json=PAYLOAD)
    dt = (time.perf_counter() - t0) * 1000.0
    if r.status_code != 200:
        raise RuntimeError(f"HTTP {r.status_code}: {r.text[:200]}")
    return dt


for _ in range(WARMUP):
    one()

times = []
for _ in range(N):
    times.append(one())

times.sort()
p50 = statistics.median(times)
p95 = times[int(0.95 * (len(times) - 1))]
total_s = sum(times) / 1000.0
throughput = N / total_s
mean = statistics.mean(times)

result = {
    "endpoint": "POST /api/recommendations/inline",
    "warmup_requests": WARMUP,
    "measured_requests": N,
    "latency_ms": {"p50": round(p50, 2), "p95": round(p95, 2), "mean": round(mean, 2)},
    "throughput_req_per_s": round(throughput, 2),
    "elapsed_s": round(total_s, 2),
}

out_path = os.path.join(os.path.dirname(__file__), "table4_output.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(result, f, indent=2)
print(json.dumps(result, indent=2))
