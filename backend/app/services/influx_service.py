"""InfluxDB service — query and write abstraction for orchard data."""

import os
from datetime import datetime, timedelta, timezone
from typing import List, Optional

import pandas as pd
from influxdb_client import InfluxDBClient, Point, WritePrecision
from influxdb_client.client.write_api import WriteOptions

from shared.config.constants import INFLUX_MEASUREMENT

_client = None
_write_api = None

DEFAULT_FIELDS = [
    "soil_moisture", "canopy_temp", "ambient_temp", "humidity",
    "light_lux", "fruit_brix", "leaf_chlorophyll", "drip_flow",
    "battery", "lat", "lon",
]


def get_influx_client():
    global _client
    if _client is None:
        _client = InfluxDBClient(
            url=os.getenv("INFLUX_URL", "http://localhost:8086"),
            token=os.getenv("INFLUX_TOKEN", "dev-token-12345"),
            org=os.getenv("INFLUX_ORG", "agriorchard"),
        )
    return _client


def get_write_api():
    global _write_api
    if _write_api is None:
        client = get_influx_client()
        _write_api = client.write_api(
            write_options=WriteOptions(batch_size=50, flush_interval=1_000)
        )
    return _write_api


def query_sensor_data(
    node_ids: List[str],
    timedelta_range: timedelta,
    sensor_names: Optional[List[str]] = None,
) -> pd.DataFrame:
    """Query InfluxDB for orchard sensor data and return as DataFrame."""
    if sensor_names is None:
        sensor_names = DEFAULT_FIELDS[:8]

    client = get_influx_client()
    query_api = client.query_api()
    bucket = os.getenv("INFLUX_BUCKET", "orchard")
    org = os.getenv("INFLUX_ORG", "agriorchard")

    node_filter = " or ".join([f'r["node_id"] == "{nid}"' for nid in node_ids])

    field_filter = " or ".join([f'r["_field"] == "{f}"' for f in sensor_names + ["battery", "lat", "lon"]])

    flux = f'''
    from(bucket: "{bucket}")
      |> range(start: -{int(timedelta_range.total_seconds())}s)
      |> filter(fn: (r) => r["_measurement"] == "{INFLUX_MEASUREMENT}")
      |> filter(fn: (r) => {node_filter})
      |> filter(fn: (r) => {field_filter})
      |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")
    '''

    try:
        tables = query_api.query_data_frame(flux, org=org)
        if isinstance(tables, list):
            if len(tables) == 0:
                return pd.DataFrame()
            return pd.concat(tables, ignore_index=True)
        return tables
    except Exception as e:
        print(f"InfluxDB query error: {e}")
        return pd.DataFrame()


def write_sensor_message(message: dict):
    """Write an orchard sensor message dict to InfluxDB."""
    from shared.utils.time_utils import parse_iso8601

    node_id = message.get("node_id", "unknown")
    timestamp = parse_iso8601(message.get("timestamp", ""))

    point = (
        Point(INFLUX_MEASUREMENT)
        .tag("node_id", node_id)
        .time(timestamp, WritePrecision.S)
    )

    battery = message.get("battery")
    if battery is not None:
        point.field("battery", float(battery))

    lat = message.get("lat")
    lon = message.get("lon")
    if lat is not None and lon is not None:
        point.field("lat", float(lat))
        point.field("lon", float(lon))

    sensors = message.get("sensors", {})
    if isinstance(sensors, dict):
        for sensor_name, value in sensors.items():
            if value is not None:
                point.field(sensor_name, float(value))
    else:
        for field in DEFAULT_FIELDS[:8]:
            val = getattr(sensors, field, None)
            if val is not None:
                point.field(field, float(val))

    write_api = get_write_api()
    bucket = os.getenv("INFLUX_BUCKET", "orchard")
    org = os.getenv("INFLUX_ORG", "agriorchard")
    write_api.write(bucket=bucket, org=org, record=point)
