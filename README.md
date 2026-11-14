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
Backend (FastAPI, port 8000)  <--  Frontend (React+Vite, port 5173)
```

## Quick Start

```bash
# Start infrastructure
docker compose up -d mosquitto influxdb

# Seed InfluxDB with synthetic telemetry (run once)
python scripts/seed_influx.py

# Start backend
cd backend && python -m uvicorn app.main:app --port 8000

# Start frontend
cd frontend && npm run dev
```

## Configuration

The backend reads environment variables from the repository root `.env`. Development defaults work locally, but production (`ENVIRONMENT=production`) rejects default secrets, wildcard CORS, and the default seeded demo-admin password.

Key variables: `ENVIRONMENT`, `JWT_SECRET`, `INFLUX_TOKEN`, `CORS_ORIGINS`, `SEED_DEMO_ADMIN`, `DEMO_ADMIN_EMAIL`, and `DEMO_ADMIN_PASSWORD`. Set `SEED_DEMO_ADMIN=false` for deployments that should not create a demo admin.

## Data Provenance

**All datasets in this project are synthetically generated** for development and demonstration. They are informed by agricultural domain knowledge but do NOT represent real field measurements.

| Dataset | Type | Source |
|---------|------|--------|
| Crop recommendation (1,995 samples) | Fully Simulated | `crop_data.py` + Gaussian noise |
| IoT telemetry (InfluxDB) | Fully Simulated | `scripts/seed_influx.py` (diurnal patterns) |
| Yield data | Literature-informed | `crop_data.py` yields ±30% |
| Weather/climate | Climatology-informed | State-level averages from general knowledge |
| Market prices | Literature-informed | `crop_data.py` prices ±20% |

See `backend/ml/data/DATA_DICTIONARY.md` for complete provenance documentation.

## Model Performance (Realistic - Sep 2026)

| Model | Test Acc | Macro F1 | Top-3 Acc | Top-5 Acc |
|-------|----------|----------|-----------|-----------|
| Random Forest | 86.6% | 86.2% | 98.3% | 100% |
| **XGBoost (Best)** | **87.6%** | **87.5%** | **98.7%** | **99.7%** |

*Previous 100% metrics were invalid (data leakage on small subset).*

The deployed checkpoint is XGBoost. `report/results.md` also contains a separate
100,000-record conference-paper benchmark where Histogram Gradient Boosting
scores 91.47%; that benchmark is not the deployed 1,995-sample evaluation and
its 100,000-record dataset is not checked into this repository.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | System health check |
| GET | `/api/sensors` | Query orchard sensor data |
| GET | `/api/sensors/latest` | Latest reading per node |
| GET | `/api/sensors/{node_id}` | Single node data |
| POST | `/api/forecast` | ARIMA forecast |
| GET | `/api/orchard/recommendation` | Fruit crop recommendation |
| GET | `/api/orchard/crops` | List all fruit crops |
| POST | `/api/ingest` | Manual data ingestion |
| POST | `/api/recommendations` | ML-based crop recommendations |
| GET | `/api/analytics/{farm_id}` | Dashboard analytics |
| GET | `/api/dashboard` | User dashboard state |
| GET | `/api/transparency/pipeline-execution` | Owner-scoped pipeline trace (auth required; demo trace without `farm_id`) |
| POST | `/api/auth/register` | User registration |
| POST | `/api/auth/login` | User login |

## Features

- **Crop Recommendation** — XGBoost model (57 crops, 7 categories) + rule-based suitability scoring
- **Orchard Monitoring** — Live dashboard with soil moisture, canopy temp, humidity, light, Brix, chlorophyll, drip flow
- **Climate Forecasting** — ARIMA-based time-series forecasting for all orchard sensors
- **Market Intelligence** — Crop demand, yield estimates, establishment costs
- **Environment Assessment** — Automated detection of irrigation needs, frost risk, disease risk
- **Multi-language** — English + Tamil (தமிழ்)
- **Farm Management** — Polygon mapping, multi-farm support, dashboard persistence

## Development

```bash
# Run ML pipeline
python -m backend.ml.etl.pipeline --input backend/ml/data/raw/expanded_crop_dataset.csv --output backend/ml/data
python -m backend.ml.training.train_crop_model --model both --cv 3

# Run backend tests (requires MongoDB)
cd backend && pytest

# Run frontend component/service tests
cd frontend && npm test

# Frontend dev server
cd frontend && npm run dev
```

## Conference Reviewer Notes

1. **Data is synthetic** — Clearly documented in `DATA_DICTIONARY.md`. No real farm data used.
2. **Metrics are validated** — Proper train/val/test splits, stratified, class-weighted. No leakage.
3. **ARIMA forecasting** — Available via `/api/forecast` but requires InfluxDB data (run `seed_influx.py`).
4. **IoT integration** — MQTT → InfluxDB pipeline implemented; simulate with `seed_influx.py`.
5. **Production gaps** — Auth is JWT; production startup now rejects default secrets, wildcard CORS, and default demo-admin credentials. Rate limiting, HTTPS termination, and full deployment hardening remain Phase 3 items.

## License

MIT