import pandas as pd

from app.services import soil_ph_service


def _sample_df():
    return pd.DataFrame([
        {"state": "Tamil Nadu", "district": "Madurai", "block": "Melur", "village": "Melur", "year": 2023, "ph": 6.8},
        {"state": "Tamil Nadu", "district": "Madurai", "block": "Melur", "village": "Melur", "year": 2022, "ph": 7.0},
        {"state": "Tamil Nadu", "district": "Madurai", "block": "Melur", "village": "Keelavalavu", "year": 2023, "ph": 6.4},
        {"state": "Tamil Nadu", "district": "Madurai", "block": "Vadipatti", "village": "Vadipatti", "year": 2023, "ph": 7.8},
        {"state": "Tamil Nadu", "district": "Dindigul", "block": "Palani", "village": "Ayakudi", "year": 2023, "ph": 8.1},
        {"state": "Tamil Nadu", "district": "Dindigul", "block": "Palani", "village": "Palani", "year": 2023, "ph": 7.9},
    ])


def _load_sample(monkeypatch):
    soil_ph_service.reset_loaded_data()
    df = _sample_df()
    # normalize columns same as loader
    for col in ("state", "district", "block", "village"):
        df[f"{col}_norm"] = df[col].map(soil_ph_service.normalize)
    df["year"] = pd.to_numeric(df["year"], errors="coerce")
    monkeypatch.setattr(soil_ph_service, "_df", df)
    monkeypatch.setattr(soil_ph_service, "_load_attempted", True)
    soil_ph_service.clear_cache()
    return df


def test_exact_village_match(monkeypatch):
    _load_sample(monkeypatch)
    res = soil_ph_service.get_soil_ph(state="Tamil Nadu", district="Madurai", village="Melur")
    assert res["ph_source"] == "dataset"
    assert res["match_level"] == "village_exact"
    assert res["confidence"] == "high"
    assert res["ph"] == 6.9
    assert res["ph_class"] == "Neutral"
    assert res["sample_count"] == 2


def test_fuzzy_village_match_misspelled(monkeypatch):
    _load_sample(monkeypatch)
    res = soil_ph_service.get_soil_ph(state="Tamil Nadu", district="Madurai", village="Meluur")
    assert res["ph_source"] == "dataset"
    assert res["match_level"] == "village_fuzzy"
    assert res["confidence"] == "medium"
    assert res["matched_name"].lower() == "melur"


def test_district_fallback(monkeypatch):
    _load_sample(monkeypatch)
    res = soil_ph_service.get_soil_ph(state="Tamil Nadu", district="Madurai", village="UnknownVillage")
    assert res["ph_source"] == "dataset"
    assert res["match_level"] == "district"
    assert res["confidence"] == "low"
    assert res["sample_count"] == 4
    assert res["ph_class"] is not None


def test_no_match_returns_unavailable(monkeypatch):
    _load_sample(monkeypatch)
    res = soil_ph_service.get_soil_ph(state="Kerala", district="Kottayam", village="Somewhere")
    assert res["ph"] is None
    assert res["ph_source"] == "unavailable"
    assert res["match_level"] is None
    assert res["confidence"] is None


def test_missing_file_returns_unavailable(monkeypatch, tmp_path):
    soil_ph_service.reset_loaded_data()
    monkeypatch.setattr(soil_ph_service, "DATA_PATH", tmp_path / "missing.csv")
    res = soil_ph_service.get_soil_ph(state="Tamil Nadu", district="Madurai", village="Melur")
    assert res["ph"] is None
    assert res["ph_source"] == "unavailable"
