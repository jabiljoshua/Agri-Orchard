"""MQTT service — publish wrapper for sending data to MQTT broker."""

import json
import os
import time

import paho.mqtt.client as mqtt

_client = None


def get_mqtt_client():
    """Get or create MQTT client."""
    global _client
    if _client is None:
        broker = os.getenv("MQTT_BROKER", "localhost")
        port = int(os.getenv("MQTT_PORT", "1883"))
        _client = mqtt.Client(
            client_id=f"backend-api-{int(time.time())}",
            callback_api_version=mqtt.CallbackAPIVersion.VERSION2,
        )
        _client.connect(broker, port)
        _client.loop_start()
    return _client


def publish_message(topic: str, payload: dict):
    """Publish a JSON message to MQTT."""
    client = get_mqtt_client()
    client.publish(topic, json.dumps(payload))
