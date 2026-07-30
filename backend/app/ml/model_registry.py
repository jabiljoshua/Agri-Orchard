"""Model registry — load and manage trained model versions."""

import os
import joblib


MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "models")


def save_model(model, name, version="latest"):
    """Save a trained model to disk."""
    path = os.path.join(MODEL_DIR, f"{name}_{version}.joblib")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    joblib.dump(model, path)
    return path


def load_model(name, version="latest"):
    """Load a trained model from disk."""
    path = os.path.join(MODEL_DIR, f"{name}_{version}.joblib")
    if not os.path.exists(path):
        return None
    return joblib.load(path)


def list_models():
    """List all saved model files."""
    if not os.path.exists(MODEL_DIR):
        return []
    return [f for f in os.listdir(MODEL_DIR) if f.endswith(".joblib")]
