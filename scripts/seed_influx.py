#!/usr/bin/env python3
"""
Seed InfluxDB with realistic synthetic IoT telemetry data for orchard nodes.
Generates 30 days of hourly data for 3 nodes with realistic diurnal patterns.
"""

import os
import numpy as np
from datetime import datetime, timedelta, timezone
from influxdb_client import InfluxDBClient, Point, WritePrecision
from influxdb_client.client.write_api import WriteOptions

# Configuration
INFLUX_URL = os.getenv("INFLUX_URL", "http://localhost:8086")
INFLUX_TOKEN = os.getenv("INFLUX_TOKEN", "dev-token-12345")
INFLUX_ORG = os.getenv("INFLUX_ORG", "agriorchard")
INFLUX_BUCKET = os.getenv("INFLUX_BUCKET", "orchard")
MEASUREMENT = "orchard_sensors"

NODES = {
    "orchard_01": {"lat": 9.9252, "lon": 78.1198, "crop": "mango"},
    "orchard_02": {"lat": 9.9301, "lon": 78.1250, "crop": "banana"},
    "orchard_03": {"lat": 9.9180, "lon": 78.1100, "crop": "pomegranate"},
}

# Realistic sensor ranges per crop type
CROP_RANGES = {
    "mango": {
        "soil_moisture": (35, 65),
        "canopy_temp": (24, 38),
        "ambient_temp": (22, 36),
        "humidity": (40, 70),
        "light_lux": (10000, 100000),
        "fruit_brix": (8, 18),
        "leaf_chlorophyll": (30, 55),
        "drip_flow": (1.5, 4.0),
    },
    "banana": {
        "soil_moisture": (50, 75),
        "canopy_temp": (26, 35),
        "ambient_temp": (24, 33),
        "humidity": (60, 85),
        "light_lux": (15000, 80000),
        "fruit_brix": (12, 22),
        "leaf_chlorophyll": (35, 60),
        "drip_flow": (2.0, 5.0),
    },
    "pomegranate": {
        "soil_moisture": (30, 55),
        "canopy_temp": (18, 35),
        "ambient_temp": (16, 33),
        "humidity": (35, 60),
        "light_lux": (20000, 100000),
        "fruit_brix": (10, 18),
        "leaf_chlorophyll": (30, 50),
        "drip_flow": (1.0, 3.0),
    },
}

DAYS = 30
FREQ_HOURS = 1
SEED = 42

np.random.seed(SEED)


def generate_diurnal_pattern(hour, base, amplitude, phase_shift=0):
    """Generate diurnal (daily) variation using sine wave."""
    # Peak at ~14:00 for temperature, ~12:00 for light
    rad = 2 * np.pi * (hour + phase_shift) / 24
    return base + amplitude * np.sin(rad)


def generate_sensor_data(node_id, crop, timestamp):
    """Generate a single sensor reading for a node at a given timestamp."""
    hour = timestamp.hour + timestamp.minute / 60
    day_of_year = timestamp.timetuple().tm_yday
    
    ranges = CROP_RANGES[crop]
    
    # Seasonal trend (slow variation over 30 days)
    seasonal_factor = 1 + 0.1 * np.sin(2 * np.pi * day_of_year / 365)
    
    # Diurnal patterns
    # Temperature peaks at 14:00
    temp_base = np.mean(ranges["ambient_temp"])
    temp_amp = (ranges["ambient_temp"][1] - ranges["ambient_temp"][0]) / 2 * 0.7
    ambient_temp = generate_diurnal_pattern(hour, temp_base, temp_amp, phase_shift=-6)
    ambient_temp *= seasonal_factor
    ambient_temp += np.random.normal(0, 0.5)
    ambient_temp = np.clip(ambient_temp, ranges["ambient_temp"][0] - 2, ranges["ambient_temp"][1] + 2)
    
    # Canopy temp slightly higher than ambient during day
    canopy_temp = ambient_temp + np.random.uniform(-1, 3) if 8 <= hour <= 18 else ambient_temp + np.random.uniform(-2, 1)
    canopy_temp = np.clip(canopy_temp, ranges["canopy_temp"][0] - 2, ranges["canopy_temp"][1] + 2)
    
    # Humidity inverse to temperature
    hum_base = np.mean(ranges["humidity"])
    hum_amp = (ranges["humidity"][1] - ranges["humidity"][0]) / 2 * 0.6
    humidity = generate_diurnal_pattern(hour, hum_base, -hum_amp, phase_shift=-6)
    humidity *= seasonal_factor
    humidity += np.random.normal(0, 2)
    humidity = np.clip(humidity, ranges["humidity"][0] - 5, ranges["humidity"][1] + 5)
    
    # Light: zero at night, peaks at solar noon
    if 6 <= hour <= 18:
        light_base = np.mean(ranges["light_lux"])
        light_amp = (ranges["light_lux"][1] - ranges["light_lux"][0]) / 2
        light_lux = generate_diurnal_pattern(hour, light_base, light_amp, phase_shift=-6)
        light_lux = max(0, light_lux + np.random.normal(0, 5000))
    else:
        light_lux = np.random.uniform(0, 100)
    light_lux = np.clip(light_lux, 0, ranges["light_lux"][1] * 1.2)
    
    # Soil moisture: decreases during day, increases after irrigation (assume 6am irrigation)
    soil_base = np.mean(ranges["soil_moisture"])
    soil_amp = (ranges["soil_moisture"][1] - ranges["soil_moisture"][0]) / 2 * 0.4
    # Irrigation at 6am spikes moisture
    irrigation_spike = 5 * np.exp(-(hour - 6)**2 / 2) if 5 <= hour <= 8 else 0
    soil_moisture = generate_diurnal_pattern(hour, soil_base, -soil_amp, phase_shift=-6)
    soil_moisture += irrigation_spike
    soil_moisture += np.random.normal(0, 1)
    soil_moisture = np.clip(soil_moisture, ranges["soil_moisture"][0] - 5, ranges["soil_moisture"][1] + 5)
    
    # Fruit Brix: slowly increases over season, slight diurnal variation
    brix_base = np.mean(ranges["fruit_brix"])
    brix_amp = (ranges["fruit_brix"][1] - ranges["fruit_brix"][0]) / 2 * 0.1
    fruit_brix = brix_base + brix_amp * np.sin(2 * np.pi * day_of_year / 365)
    fruit_brix += np.random.normal(0, 0.2)
    fruit_brix = np.clip(fruit_brix, ranges["fruit_brix"][0], ranges["fruit_brix"][1])
    
    # Leaf chlorophyll: relatively stable, slight seasonal trend
    chl_base = np.mean(ranges["leaf_chlorophyll"])
    chl_amp = (ranges["leaf_chlorophyll"][1] - ranges["leaf_chlorophyll"][0]) / 2 * 0.1
    leaf_chlorophyll = chl_base + chl_amp * np.sin(2 * np.pi * day_of_year / 365)
    leaf_chlorophyll += np.random.normal(0, 0.5)
    leaf_chlorophyll = np.clip(leaf_chlorophyll, ranges["leaf_chlorophyll"][0], ranges["leaf_chlorophyll"][1])
    
    # Drip flow: on during irrigation hours (6-8am, 6-8pm)
    if (5.5 <= hour <= 8.5) or (17.5 <= hour <= 20.5):
        drip_flow = np.random.uniform(ranges["drip_flow"][0], ranges["drip_flow"][1])
    else:
        drip_flow = np.random.uniform(0, 0.1)
    
    # Battery: slowly decreases
    battery = 100 - (day_of_year / 365) * 15 + np.random.normal(0, 1)
    battery = np.clip(battery, 70, 100)
    
    return {
        "soil_moisture": round(soil_moisture, 1),
        "canopy_temp": round(canopy_temp, 1),
        "ambient_temp": round(ambient_temp, 1),
        "humidity": round(humidity, 1),
        "light_lux": round(light_lux, 0),
        "fruit_brix": round(fruit_brix, 1),
        "leaf_chlorophyll": round(leaf_chlorophyll, 1),
        "drip_flow": round(drip_flow, 2),
        "battery": round(battery, 1),
        "lat": NODES[node_id]["lat"],
        "lon": NODES[node_id]["lon"],
    }


def main():
    print(f"Connecting to InfluxDB at {INFLUX_URL}...")
    client = InfluxDBClient(url=INFLUX_URL, token=INFLUX_TOKEN, org=INFLUX_ORG)
    write_api = client.write_api(write_options=WriteOptions(batch_size=500, flush_interval=1000))
    
    end_time = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    start_time = end_time - timedelta(days=DAYS)
    
    total_points = 0
    
    for node_id, node_info in NODES.items():
        crop = node_info["crop"]
        print(f"Generating data for {node_id} ({crop})...")
        
        points = []
        current = start_time
        while current <= end_time:
            data = generate_sensor_data(node_id, crop, current)
            
            point = (
                Point(MEASUREMENT)
                .tag("node_id", node_id)
                .field("soil_moisture", data["soil_moisture"])
                .field("canopy_temp", data["canopy_temp"])
                .field("ambient_temp", data["ambient_temp"])
                .field("humidity", data["humidity"])
                .field("light_lux", data["light_lux"])
                .field("fruit_brix", data["fruit_brix"])
                .field("leaf_chlorophyll", data["leaf_chlorophyll"])
                .field("drip_flow", data["drip_flow"])
                .field("battery", data["battery"])
                .field("lat", data["lat"])
                .field("lon", data["lon"])
                .time(current, WritePrecision.S)
            )
            points.append(point)
            current += timedelta(hours=FREQ_HOURS)
        
        # Write in batches
        for i in range(0, len(points), 500):
            batch = points[i:i+500]
            write_api.write(bucket=INFLUX_BUCKET, org=INFLUX_ORG, record=batch)
            total_points += len(batch)
        
        print(f"  Written {len(points)} points for {node_id}")
    
    write_api.close()
    client.close()
    print(f"\nDone! Total points written: {total_points}")
    print(f"Time range: {start_time} to {end_time}")
    print(f"Nodes: {list(NODES.keys())}")


if __name__ == "__main__":
    main()