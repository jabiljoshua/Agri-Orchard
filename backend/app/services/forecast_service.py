"""ARIMA forecast service for orchard sensor data."""

import os
from datetime import timedelta

import numpy as np
import pandas as pd
from statsmodels.tsa.arima.model import ARIMA

from .influx_service import query_sensor_data


def run_arima_forecast(
    node_id: str = "orchard_01",
    target: str = "soil_moisture",
    steps: int = 168,
    order: tuple = (2, 1, 2),
):
    """Run ARIMA forecast on orchard sensor data."""
    df = query_sensor_data([node_id], timedelta(days=30), [target])

    if df.empty or target not in df.columns:
        return {
            "error": f"No data available for {target} on {node_id}",
            "node_id": node_id,
            "target": target,
            "metrics": None,
            "forecast": [],
            "confidence_intervals": [],
        }

    ts = df[["target"]].copy() if "target" in df.columns else df[[target]].copy()
    ts.columns = ["value"]
    if "_time" in df.columns:
        ts.index = pd.to_datetime(df["_time"])
    ts = ts.dropna()
    ts = ts.asfreq("h", method="ffill")

    if len(ts) < 48:
        return {
            "error": f"Insufficient data: only {len(ts)} points (need 48+)",
            "node_id": node_id,
            "target": target,
            "metrics": None,
            "forecast": [],
            "confidence_intervals": [],
        }

    train_size = int(len(ts) * 0.8)
    train = ts.iloc[:train_size]
    test = ts.iloc[train_size:]

    try:
        model = ARIMA(train["value"], order=order)
        fitted = model.fit()

        test_pred = fitted.forecast(steps=len(test))
        mae = float(np.mean(np.abs(test["value"].values - test_pred.values)))
        rmse = float(np.sqrt(np.mean((test["value"].values - test_pred.values) ** 2)))
        nonzero = test["value"].values != 0
        if nonzero.any():
            mape = float(np.mean(np.abs((test["value"].values[nonzero] - test_pred.values[nonzero]) / test["value"].values[nonzero])) * 100)
        else:
            mape = 0.0

        ss_res = np.sum((test["value"].values - test_pred.values) ** 2)
        ss_tot = np.sum((test["value"].values - np.mean(test["value"].values)) ** 2)
        r_squared = float(1 - (ss_res / ss_tot)) if ss_tot > 0 else 0.0

        full_model = ARIMA(ts["value"], order=order)
        full_fitted = full_model.fit()

        forecast_result = full_fitted.get_forecast(steps=steps)
        forecast_mean = forecast_result.predicted_mean
        conf_int = forecast_result.conf_int(alpha=0.05)

        last_time = ts.index[-1]
        forecast_times = pd.date_range(start=last_time + pd.Timedelta(hours=1), periods=steps, freq="h")

        forecast_data = [
            {"timestamp": str(t), "value": float(v)}
            for t, v in zip(forecast_times, forecast_mean.values)
        ]

        ci_data = [
            {"lower": float(lo), "upper": float(hi)}
            for lo, hi in conf_int.values
        ]

        return {
            "node_id": node_id,
            "target": target,
            "metrics": {
                "MAE": mae,
                "RMSE": rmse,
                "MAPE": mape,
                "r_squared": r_squared,
            },
            "forecast": forecast_data,
            "confidence_intervals": ci_data,
        }

    except Exception as e:
        return {
            "error": f"ARIMA model failed: {str(e)}",
            "node_id": node_id,
            "target": target,
            "metrics": None,
            "forecast": [],
            "confidence_intervals": [],
        }
