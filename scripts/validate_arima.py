#!/usr/bin/env python3
"""Validate ARIMA forecasting with backtesting metrics."""

from backend.app.services.forecast_service import run_arima_forecast
import json

targets = ['soil_moisture', 'ambient_temp', 'humidity', 'canopy_temp', 'light_lux', 'fruit_brix', 'leaf_chlorophyll', 'drip_flow']
nodes = ['orchard_01', 'orchard_02', 'orchard_03']

results = {}

for node_id in nodes:
    results[node_id] = {}
    print(f"\n=== {node_id} ===")
    for target in targets:
        result = run_arima_forecast(node_id=node_id, target=target, steps=24, order=(2,1,2))
        metrics = result.get('metrics', {})
        if metrics:
            mae = metrics.get('MAE', 0)
            rmse = metrics.get('RMSE', 0)
            mape = metrics.get('MAPE', 0)
            r2 = metrics.get('r_squared', 0)
            results[node_id][target] = metrics
            print(f'{target:20s} MAE={mae:.3f} RMSE={rmse:.3f} MAPE={mape:.1f}% R2={r2:.3f}')
        else:
            print(f'{target:20s} ERROR: {result.get("error", "Unknown")}')
            results[node_id][target] = {"error": result.get("error", "Unknown")}

# Summary
print("\n=== SUMMARY ===")
for node_id in nodes:
    valid = [t for t in targets if 'error' not in results[node_id].get(t, {})]
    print(f"{node_id}: {len(valid)}/{len(targets)} targets successful")

# Save results
with open('backend/ml/reports/arima_validation_report.json', 'w') as f:
    json.dump(results, f, indent=2, default=str)
print("\nReport saved to backend/ml/reports/arima_validation_report.json")