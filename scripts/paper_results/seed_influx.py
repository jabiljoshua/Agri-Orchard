"""Seed 30 days of hourly synthetic orchard sensor data for node orchard_01.

Fields: soil_moisture (%), canopy_temp (C), soil_temperature (C).
Matches the measurement/tag/bucket layout used by the real ingestion bridge.
"""

import os
import sys
from datetime import datetime, timedelta, timezone

import numpy as np
from influxdb_client import InfluxDBClient, Point, WritePrecision
from influxdb_client.client.write_api import WriteOptions, WriteType

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, PROJECT_ROOT)

URL = os.getenv("INFLUX_URL", "http://localhost:8086")
TOKEN = os.getenv("INFLUX_TOKEN", "dev-token-12345")
ORG = os.getenv("INFLUX_ORG", "agriorchard")
BUCKET = os.getenv("INFLUX_BUCKET", "orchard")
NODE = "orchard_01"
HOURS = 30 * 24

rng = np.random.default_rng(42)
start = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) - timedelta(hours=HOURS)
times = [start + timedelta(hours=i) for i in range(HOURS)]

hour = np.arange(HOURS)
soil_moisture = 45 + 8 * np.sin(2 * np.pi * hour / 24 + 1.0) + rng.normal(0, 1.5, HOURS)
canopy_temp = 28 + 6 * np.sin(2 * np.pi * hour / 24 - 2.0) + rng.normal(0, 0.8, HOURS)
soil_temp = 26 + 3 * np.sin(2 * np.pi * hour / 24 - 1.5) + rng.normal(0, 0.6, HOURS)

points = []
for t, sm, ct, st in zip(times, soil_moisture, canopy_temp, soil_temp):
    points.append(
        Point("orchard_sensors")
        .tag("node_id", NODE)
        .time(t, WritePrecision.S)
        .field("soil_moisture", round(float(sm), 2))
        .field("canopy_temp", round(float(ct), 2))
        .field("soil_temperature", round(float(st), 2))
    )

client = InfluxDBClient(url=URL, token=TOKEN, org=ORG)
write_api = client.write_api(write_options=WriteOptions(write_type=WriteType.synchronous))
write_api.write(bucket=BUCKET, org=ORG, record=points)
client.close()
print(f"Seeded {len(points)} hourly readings ({HOURS} h) for {NODE} into bucket '{BUCKET}'")
