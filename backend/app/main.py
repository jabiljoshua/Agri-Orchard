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
from .database import farm_profiles_collection, get_database, users_collection, close_connection
from .models import user as user_model
from .security import hash_password
from .routes import health, sensors, forecast, ingest, orchard, crops, actions
from .routes import farm_profile as farm_profile_route
from .routes import farms as farms_route
from .routes import dashboard as dashboard_route
from .routes import recommendations
from .routes import analytics
from .routes import dataset
from .routes import locations
from .routes import auth as auth_route
from .routes import users as users_route
from .routes import transparency as transparency_route
from .routes import soil as soil_route
from .services import soil_ph_service


def seed_default_data() -> None:
    """Seed the default admin account and the sample farm profile if enabled."""
    if not settings.SEED_DEMO_ADMIN:
        return

    get_database()

    col = users_collection()
    admin = col.find_one({"email": settings.DEMO_ADMIN_EMAIL})
    if admin is None:
        admin_doc = user_model.new_user_doc(
            name="AgriOrchard Admin",
            email=settings.DEMO_ADMIN_EMAIL,
            password_hash=hash_password(settings.DEMO_ADMIN_PASSWORD),
            role="Admin",
        )
        col.insert_one(admin_doc)
        admin = col.find_one({"email": settings.DEMO_ADMIN_EMAIL})
        print(f"Seeded demo admin account: {settings.DEMO_ADMIN_EMAIL}")

    if admin is not None:
        fcol = farm_profiles_collection()
        if fcol.count_documents({}) == 0:
            from datetime import datetime, timezone

            timestamp = datetime.now(timezone.utc).isoformat()
            sample_farm = {
                "farm_id": "FARM-0001",
                "owner_id": str(admin["_id"]),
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
                "irrigation": {
                    "type": "drip",
                    "source": "borewell",
                    "availability": "abundant",
                },
                "notes": "Default seeded orchard profile for dashboard demonstration",
                "created_at": timestamp,
                "updated_at": timestamp,
            }
            fcol.insert_one(sample_farm)
            print("Seeded sample farm profile FARM-0001 for admin account")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application startup and shutdown events."""
    app.state.start_time = time.time()
    app.state.message_count = 0
    print(f"AgriOrchard AI starting on {settings.BACKEND_HOST}:{settings.BACKEND_PORT}")
    print(f"Environment: {settings.ENVIRONMENT}")
    print(f"InfluxDB: {settings.INFLUX_URL}")
    print(f"MQTT: {settings.MQTT_BROKER}:{settings.MQTT_PORT}")
    print(f"MongoDB database: {settings.MONGODB_DB}")
    try:
        seed_default_data()
    except Exception as exc:  # noqa: BLE001
        print(f"[WARN] Could not connect to MongoDB / seed data: {exc}")
    try:
        soil_ph_service.load_soil_data()
    except Exception as exc:  # noqa: BLE001
        print(f"[WARN] Could not load soil pH dataset: {exc}")
    yield
    close_connection()
    print("AgriOrchard AI shutting down...")


app = FastAPI(
    title="AgriOrchard AI",
    description="REST API for orchard monitoring, fruit crop selection, and climate forecasting",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, tags=["health"])
app.include_router(auth_route.router, prefix="/api", tags=["auth"])
app.include_router(users_route.router, prefix="/api", tags=["users"])
app.include_router(sensors.router, prefix="/api", tags=["sensors"])
app.include_router(forecast.router, prefix="/api", tags=["forecast"])
app.include_router(ingest.router, prefix="/api", tags=["ingest"])
app.include_router(orchard.router, prefix="/api", tags=["orchard"])
app.include_router(crops.router, prefix="/api", tags=["crops"])
app.include_router(farm_profile_route.router, prefix="/api", tags=["farm-profile"])
app.include_router(farms_route.router, prefix="/api", tags=["farms"])
app.include_router(dashboard_route.router, prefix="/api", tags=["dashboard"])
app.include_router(recommendations.router, prefix="/api", tags=["recommendations"])
app.include_router(analytics.router, prefix="/api", tags=["analytics"])
app.include_router(actions.router, prefix="/api", tags=["actions"])
app.include_router(dataset.router, prefix="/api", tags=["dataset"])
app.include_router(locations.router, prefix="/api", tags=["locations"])
app.include_router(soil_route.router, prefix="/api", tags=["soil"])
app.include_router(transparency_route.router, prefix="/api", tags=["transparency"])


@app.get("/")
async def root():
    """API root — basic info."""
    return {
        "service": "AgriOrchard AI",
        "version": "2.0.0",
        "docs": "/docs",
    }
