"""ARIMA model wrapper — extracted from notebooks/02_arima_baseline.ipynb."""

import numpy as np
import pandas as pd
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.stattools import adfuller
from sklearn.metrics import mean_absolute_error, mean_squared_error


def check_stationarity(series):
    """ADF test — returns suggested differencing order d."""
    result = adfuller(series.dropna(), autolag="AIC")
    if result[1] <= 0.05:
        return 0
    result1 = adfuller(series.diff().dropna(), autolag="AIC")
    if result1[1] <= 0.05:
        return 1
    return 2


def fit_arima(train_series, order=(2, 1, 2)):
    """Fit ARIMA model and return results."""
    model = ARIMA(train_series, order=order)
    return model.fit()


def forecast_arima(results, steps):
    """Generate forecast with confidence intervals."""
    forecast = results.get_forecast(steps=steps)
    return forecast.predicted_mean, forecast.conf_int(alpha=0.05)


def evaluate_forecast(actual, predicted):
    """Calculate MAE, RMSE, MAPE."""
    mae = mean_absolute_error(actual, predicted)
    rmse = np.sqrt(mean_squared_error(actual, predicted))
    mape = np.mean(np.abs((actual - predicted) / actual)) * 100
    return {"mae": float(mae), "rmse": float(rmse), "mape": float(mape)}
