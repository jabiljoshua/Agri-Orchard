"""MQTT-to-InfluxDB bridge for orchard sensor data."""

import json
import signal
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", ".."))

import paho.mqtt.client as mqtt

from shared.config.constants import INFLUX_MEASUREMENT, MQTT_WILDCARD_TOPIC
from shared.utils.time_utils import parse_iso8601
from app.services.influx_service import get_influx_client, get_write_api

from influxdb_client import Point, WritePrecision

MQTT_BROKER = os.getenv("MQTT_BROKER", "localhost")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
INFLUX_BUCKET = os.getenv("INFLUX_BUCKET", "orchard")
INFLUX_ORG = os.getenv("INFLUX_ORG", "agriorchard")

running = True


def on_connect(client, userdata, flags, rc, properties=None):
    if rc == 0:
        print(f"Connected to MQTT broker at {MQTT_BROKER}:{MQTT_PORT}")
        client.subscribe(MQTT_WILDCARD_TOPIC)
        print(f"Subscribed to {MQTT_WILDCARD_TOPIC}")
    else:
        print(f"MQTT connection failed with code {rc}")


def on_message(client, userdata, msg):
    try:
        payload = json.loads(msg.payload.decode())
        node_id = payload.get("node_id", "unknown")
        timestamp = parse_iso8601(payload.get("timestamp", ""))

        point = (
            Point(INFLUX_MEASUREMENT)
            .tag("node_id", node_id)
            .time(timestamp, WritePrecision.S)
        )

        battery = payload.get("battery")
        if battery is not None:
            point.field("battery", float(battery))

        lat = payload.get("lat")
        lon = payload.get("lon")
        if lat is not None and lon is not None:
            point.field("lat", float(lat))
            point.field("lon", float(lon))

        sensors = payload.get("sensors", {})
        for key, value in sensors.items():
            if value is not None:
                point.field(key, float(value))

        write_api = get_write_api()
        write_api.write(bucket=INFLUX_BUCKET, org=INFLUX_ORG, record=point)
        print(f"Wrote data for {node_id}")

    except json.JSONDecodeError:
        print(f"Invalid JSON: {msg.payload[:100]}")
    except Exception as e:
        print(f"Error processing message: {e}")


def on_disconnect(client, userdata, rc, properties=None):
    if running:
        print(f"Disconnected (rc={rc}), reconnecting...")
        try:
            client.reconnect()
        except Exception:
            pass


def shutdown(signum, frame):
    global running
    print("Shutting down MQTT bridge...")
    running = False
    sys.exit(0)


def main():
    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    client.on_connect = on_connect
    client.on_message = on_message
    client.on_disconnect = on_disconnect

    print(f"Connecting to MQTT broker at {MQTT_BROKER}:{MQTT_PORT}...")
    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
    except Exception as e:
        print(f"Failed to connect: {e}")
        sys.exit(1)

    get_influx_client()
    print("InfluxDB client initialized")

    client.loop_forever()


if __name__ == "__main__":
    main()
