# AgriOrchard AI

Orchard monitoring, fruit crop selection, and climate forecasting platform.

## Architecture

```
IoT Nodes (orchard_01..03)
    |  MQTT publish: orchard/{node_id}/data
    v
Mosquitto (broker, port 1883)
    |  subscribe: orchard/+/data
    v
Ingestion bridge (mqtt_to_influx)
    |  write to InfluxDB
    v
InfluxDB (measurement: orchard_sensors, bucket: orchard)
    ^
    |  query
Backend (FastAPI, port 8000)  <--  Frontend (FastAPI+Jinja2, port 8501)
```

## Quick Start

```bash
# Start infrastructure
docker compose up -d mosquitto influxdb

# Start backend
cd backend && python -m uvicorn app.main:app --port 8000

# Start frontend
cd frontend && python -m uvicorn app:app --port 8501
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | System health check |
| GET | /api/sensors | Query orchard sensor data |
| GET | /api/sensors/latest | Latest reading per node |
| GET | /api/sensors/{node_id} | Single node data |
| POST | /api/forecast | ARIMA forecast |
| GET | /api/orchard/recommendation | Fruit crop recommendation |
| GET | /api/orchard/crops | List all fruit crops |
| POST | /api/ingest | Manual data ingestion |

## Features

- **Fruit Crop Selection** — AI-driven crop suitability scoring based on real-time sensor data
- **Orchard Monitoring** — Live dashboard with soil moisture, canopy temp, humidity, light, Brix, leaf chlorophyll, drip irrigation flow
- **Climate Forecasting** — ARIMA-based time-series forecasting for all orchard sensors
- **Market Intelligence** — Crop demand, yield estimates, and establishment costs
- **Environment Assessment** — Automated detection of irrigation needs, frost risk, disease risk
