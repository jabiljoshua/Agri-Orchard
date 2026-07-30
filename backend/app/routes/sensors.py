"""Orchard sensor data API routes."""

from datetime import timedelta

from fastapi import APIRouter, Query

from ..services.influx_service import query_sensor_data

router = APIRouter()

DEFAULT_SENSORS = [
    "soil_moisture", "canopy_temp", "ambient_temp", "humidity",
    "light_lux", "fruit_brix", "leaf_chlorophyll", "drip_flow",
]

RANGE_MAP = {
    "1h": timedelta(hours=1),
    "6h": timedelta(hours=6),
    "24h": timedelta(hours=24),
    "7d": timedelta(days=7),
    "30d": timedelta(days=30),
}


@router.get("/sensors")
async def get_sensors(
    node_ids: str = Query("orchard_01,orchard_02,orchard_03", description="Comma-separated node IDs"),
    range: str = Query("24h", description="Time range (1h, 6h, 24h, 7d, 30d)"),
    sensors: str = Query(None, description="Comma-separated sensor names (default: all)"),
):
    """Get orchard sensor data for one or more nodes within a time range."""
    node_list = [n.strip() for n in node_ids.split(",")]
    sensor_list = [s.strip() for s in sensors.split(",")] if sensors else DEFAULT_SENSORS
    td = RANGE_MAP.get(range, timedelta(hours=24))

    df = query_sensor_data(node_list, td, sensor_list)

    if df.empty:
        return {
            "nodes": node_list,
            "time_range": {"range": range},
            "count": 0,
            "data": [],
        }

    records = []
    for _, row in df.iterrows():
        record = {"timestamp": str(row.get("_time", "")), "node_id": str(row.get("node_id", ""))}
        for s in sensor_list + ["battery", "lat", "lon"]:
            if s in row.index:
                val = row[s]
                record[s] = float(val) if val is not None else None
        records.append(record)

    return {
        "nodes": node_list,
        "time_range": {"range": range},
        "count": len(records),
        "data": records,
    }


@router.get("/sensors/latest")
async def get_latest_sensors(
    node_ids: str = Query("orchard_01,orchard_02,orchard_03", description="Comma-separated node IDs"),
):
    """Get the most recent reading for each orchard node."""
    node_list = [n.strip() for n in node_ids.split(",")]
    sensor_list = DEFAULT_SENSORS

    df = query_sensor_data(node_list, timedelta(hours=1), sensor_list)

    if df.empty:
        return {"count": 0, "data": []}

    latest_by_node = {}
    for _, row in df.iterrows():
        nid = str(row.get("node_id", ""))
        ts = str(row.get("_time", ""))
        if nid not in latest_by_node or ts > latest_by_node[nid]["timestamp"]:
            record = {"timestamp": ts, "node_id": nid}
            for s in sensor_list + ["battery", "lat", "lon"]:
                if s in row.index:
                    val = row[s]
                    record[s] = float(val) if val is not None else None
            latest_by_node[nid] = record

    return {"count": len(latest_by_node), "data": list(latest_by_node.values())}


@router.get("/sensors/{node_id}")
async def get_node_sensors(
    node_id: str,
    range: str = Query("24h", description="Time range"),
    sensors: str = Query(None, description="Comma-separated sensor names"),
):
    """Get sensor data for a single orchard node."""
    sensor_list = [s.strip() for s in sensors.split(",")] if sensors else DEFAULT_SENSORS
    td = RANGE_MAP.get(range, timedelta(hours=24))

    df = query_sensor_data([node_id], td, sensor_list)

    if df.empty:
        return {"node_id": node_id, "count": 0, "data": []}

    records = []
    for _, row in df.iterrows():
        record = {"timestamp": str(row.get("_time", ""))}
        for s in sensor_list + ["battery", "lat", "lon"]:
            if s in row.index:
                val = row[s]
                record[s] = float(val) if val is not None else None
        records.append(record)

    return {"node_id": node_id, "count": len(records), "data": records}
