"""AgriOrchard AI — FastAPI backend application."""

import sys
import os
import time
from contextlib import asynccontextmanager

# Add project root to path so we can import shared module
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routes import health, sensors, forecast, ingest, orchard, crops
from .routes import farm_profile as farm_profile_route
from .routes import recommendations
from .routes import analytics
from .routes import dataset
from .routes import locations


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application startup and shutdown events."""
    app.state.start_time = time.time()
    app.state.message_count = 0
    print(f"AgriOrchard AI starting on {settings.BACKEND_HOST}:{settings.BACKEND_PORT}")
    print(f"InfluxDB: {settings.INFLUX_URL}")
    print(f"MQTT: {settings.MQTT_BROKER}:{settings.MQTT_PORT}")
    yield
    print("AgriOrchard AI shutting down...")


app = FastAPI(
    title="AgriOrchard AI",
    description="REST API for orchard monitoring, fruit crop selection, and climate forecasting",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, tags=["health"])
app.include_router(sensors.router, prefix="/api", tags=["sensors"])
app.include_router(forecast.router, prefix="/api", tags=["forecast"])
app.include_router(ingest.router, prefix="/api", tags=["ingest"])
app.include_router(orchard.router, prefix="/api", tags=["orchard"])
app.include_router(crops.router, prefix="/api", tags=["crops"])
app.include_router(farm_profile_route.router, prefix="/api", tags=["farm-profile"])
app.include_router(recommendations.router, prefix="/api", tags=["recommendations"])
app.include_router(analytics.router, prefix="/api", tags=["analytics"])
app.include_router(dataset.router, prefix="/api", tags=["dataset"])
app.include_router(locations.router, prefix="/api", tags=["locations"])


@app.get("/")
async def root():
    """API root — basic info."""
    return {
        "service": "AgriOrchard AI",
        "version": "2.0.0",
        "docs": "/docs",
    }
