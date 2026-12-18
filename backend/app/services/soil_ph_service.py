"""Soil pH lookup service.

Loads a village-level soil health CSV once and resolves soil pH for a farm
location using a deterministic fallback order. Missing data is handled
gracefully (no crash, no invented pH values).
"""

from __future__ import annotations

import logging
import re
from difflib import SequenceMatcher
from functools import lru_cache
from pathlib import Path
from typing import Optional

import pandas as pd

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Configuration: map real CSV column names here.
# ---------------------------------------------------------------------------
DATA_PATH = Path(__file__).resolve().parents[3] / "data" / "soil_health_villages.csv"
COLUMN_MAP = {
    "state": "state",
    "district": "district",
    "block": "block",
    "village": "village",
    "year": "year",
    "ph": "ph",
}

PH_MIN = 3.0
PH_MAX = 10.5
FUZZY_THRESHOLD = 0.85

_DROP_TOKENS = {
    "village", "gram", "grama", "grampanchayat", "gp", "taluk", "taluka",
    "tehsil", "block", "hobli", "panchayat", "mandal",
}

_df: Optional[pd.DataFrame] = None
_load_attempted = False


def normalize(text: Optional[str]) -> str:
    """Normalize location text for matching.

    Lowercases, trims, removes punctuation, collapses whitespace, and drops
    generic administrative tokens like 'village' and 'taluk'.
    """
    if text is None:
        return ""
    value = str(text).lower().strip()
    value = re.sub(r"[^a-z0-9\s]", " ", value)
    tokens = [t for t in value.split() if t and t not in _DROP_TOKENS]
    return " ".join(tokens).strip()


def _resolve_column(df: pd.DataFrame, logical_name: str) -> Optional[str]:
    """Resolve a logical column name to an actual DataFrame column."""
    wanted = COLUMN_MAP.get(logical_name, logical_name)
    lower_map = {str(c).strip().lower(): c for c in df.columns}
    key = str(wanted).strip().lower()
    if key in lower_map:
        return lower_map[key]
    # common alternates
    alternates = {
        "state": ["state_name", "state name"],
        "district": ["district_name", "district name"],
        "block": ["block_name", "block name", "taluk", "taluka", "tehsil", "mandal"],
        "village": ["village_name", "village name", "gram panchayat", "gp"],
        "year": ["sample_year", "year_of_sampling", "sampling_year"],
        "ph": ["soil_ph", "pH", "ph_value", "soil pH"],
    }
    for alt in alternates.get(logical_name, []):
        if alt.lower() in lower_map:
            return lower_map[alt.lower()]
    return None


def load_soil_data() -> Optional[pd.DataFrame]:
    """Load and clean the soil health CSV once.

    Returns the cleaned DataFrame, or None if the file is missing/invalid.
    Never raises for a missing file.
    """
    global _df, _load_attempted
    if _load_attempted:
        return _df
    _load_attempted = True

    if not DATA_PATH.exists():
        logger.warning("Soil health dataset not found at %s; pH lookup unavailable.", DATA_PATH)
        _df = None
        return _df

    try:
        raw = pd.read_csv(DATA_PATH)
    except Exception as exc:  # noqa: BLE001
        logger.warning("Could not read soil health dataset (%s): %s", DATA_PATH, exc)
        _df = None
        return _df

    col_actual = {logical: _resolve_column(raw, logical) for logical in COLUMN_MAP}
    required = ["state", "district", "village", "ph"]
    missing = [name for name in required if col_actual.get(name) is None]
    if missing:
        logger.warning(
            "Soil health dataset missing required columns %s; pH lookup unavailable. Available: %s",
            missing,
            list(raw.columns),
        )
        _df = None
        return _df

    data = pd.DataFrame()
    for logical, actual in col_actual.items():
        if actual is not None and actual in raw.columns:
            data[logical] = raw[actual]
        else:
            data[logical] = None

    data["ph"] = pd.to_numeric(data["ph"], errors="coerce")
    data = data[data["ph"].notna()]
    data = data[(data["ph"] >= PH_MIN) & (data["ph"] <= PH_MAX)].copy()

    for col in ("state", "district", "block", "village"):
        data[col] = data[col].fillna("").astype(str).str.strip()
        data[f"{col}_norm"] = data[col].map(normalize)

    data["year"] = pd.to_numeric(data.get("year"), errors="coerce")

    # drop rows without usable location
    data = data[(data["district_norm"] != "") & (data["state_norm"] != "")].copy()

    if data.empty:
        logger.warning("Soil health dataset had no usable rows after cleaning; pH lookup unavailable.")
        _df = None
        return _df

    _df = data.reset_index(drop=True)
    logger.info("Loaded soil health dataset: %s rows from %s", len(_df), DATA_PATH)
    return _df


def _empty_result(ph_source: str = "unavailable") -> dict:
    return {
        "ph": None,
        "ph_class": None,
        "match_level": None,
        "matched_name": None,
        "sample_count": 0,
        "data_year": None,
        "confidence": None,
        "ph_source": ph_source,
    }


def ph_class(ph: Optional[float]) -> Optional[str]:
    """Classify a pH value into an agronomic acidity/alkalinity band."""
    if ph is None:
        return None
    if ph <= 4.5:
        return "Strongly acidic"
    if ph <= 5.5:
        return "Moderately acidic"
    if ph <= 6.5:
        return "Slightly acidic"
    if ph <= 7.5:
        return "Neutral"
    if ph <= 8.5:
        return "Moderately alkaline"
    return "Strongly alkaline"


def _summarize(rows: pd.DataFrame, match_level: str, matched_name: Optional[str], confidence: str) -> dict:
    ph_value = round(float(rows["ph"].mean()), 2)
    year_series = rows["year"].dropna() if "year" in rows else pd.Series(dtype=float)
    data_year = int(year_series.mode().iloc[0]) if not year_series.empty else (int(year_series.max()) if not year_series.empty else None)
    if data_year is None and "year" in rows:
        non_null = rows["year"].dropna()
        if not non_null.empty:
            data_year = int(non_null.max())
    return {
        "ph": ph_value,
        "ph_class": ph_class(ph_value),
        "match_level": match_level,
        "matched_name": matched_name,
        "sample_count": int(len(rows)),
        "data_year": data_year,
        "confidence": confidence,
        "ph_source": "dataset",
    }


def _best_fuzzy_village(village_norm: str, candidates: pd.DataFrame) -> tuple[Optional[str], float]:
    best_name = None
    best_score = 0.0
    for name_norm in candidates["village_norm"].dropna().unique():
        if not name_norm:
            continue
        score = SequenceMatcher(None, village_norm, name_norm).ratio()
        if score > best_score:
            best_score = score
            best_name = name_norm
    return best_name, best_score


@lru_cache(maxsize=2048)
def _cached_lookup(state_norm: str, district_norm: str, village_norm: str, block_norm: str) -> dict:
    df = load_soil_data()
    if df is None or df.empty:
        return _empty_result("unavailable")

    state_rows = df[df["state_norm"] == state_norm] if state_norm else df
    district_rows = state_rows[state_rows["district_norm"] == district_norm] if district_norm else state_rows

    # 1. Exact village match within district
    if village_norm and not district_rows.empty:
        exact = district_rows[district_rows["village_norm"] == village_norm]
        if not exact.empty:
            matched = exact["village"].iloc[0]
            return _summarize(exact, "village_exact", str(matched), "high")

    # 2. Fuzzy village match within same district (>= 0.85)
    if village_norm and not district_rows.empty:
        best_name, best_score = _best_fuzzy_village(village_norm, district_rows[district_rows["village_norm"] != ""])
        if best_name and best_score >= FUZZY_THRESHOLD:
            fuzzy_rows = district_rows[district_rows["village_norm"] == best_name]
            if not fuzzy_rows.empty:
                matched = fuzzy_rows["village"].iloc[0]
                return _summarize(fuzzy_rows, "village_fuzzy", str(matched), "medium")

    # 3. Block average
    if block_norm and not district_rows.empty:
        block_rows = district_rows[district_rows["block_norm"] == block_norm]
        if not block_rows.empty:
            matched = block_rows["block"].iloc[0]
            return _summarize(block_rows, "block", str(matched), "medium")

    # 4. District average
    if not district_rows.empty:
        matched = district_rows["district"].iloc[0]
        return _summarize(district_rows, "district", str(matched), "low")

    # 5. State average
    if not state_rows.empty:
        matched = state_rows["state"].iloc[0]
        return _summarize(state_rows, "state", str(matched), "low")

    # 6. No match
    return _empty_result("unavailable")


def get_soil_ph(
    state: Optional[str],
    district: Optional[str],
    village: Optional[str] = None,
    block: Optional[str] = None,
) -> dict:
    """Resolve soil pH for a location using village->block->district->state fallback.

    Returns a dict with: ph, ph_class, match_level, matched_name, sample_count,
    data_year, confidence, ph_source. Never invents a pH value.
    """
    state_norm = normalize(state)
    district_norm = normalize(district)
    village_norm = normalize(village)
    block_norm = normalize(block)

    if not state_norm and not district_norm:
        return _empty_result("unavailable")

    return dict(_cached_lookup(state_norm, district_norm, village_norm, block_norm))


def get_districts(state: Optional[str] = None) -> list[str]:
    """Return sorted district names available in the soil dataset for a state."""
    df = load_soil_data()
    if df is None or df.empty:
        return []
    rows = df
    state_norm = normalize(state)
    if state_norm:
        rows = rows[rows["state_norm"] == state_norm]
    districts = sorted({str(v).strip() for v in rows["district"].dropna() if str(v).strip()})
    return districts


def get_villages(state: Optional[str] = None, district: Optional[str] = None) -> list[str]:
    """Return sorted village names available in the soil dataset for a district."""
    df = load_soil_data()
    if df is None or df.empty:
        return []
    rows = df
    state_norm = normalize(state)
    district_norm = normalize(district)
    if state_norm:
        rows = rows[rows["state_norm"] == state_norm]
    if district_norm:
        rows = rows[rows["district_norm"] == district_norm]
    villages = sorted({str(v).strip() for v in rows["village"].dropna() if str(v).strip()})
    return villages


def clear_cache() -> None:
    """Clear cached lookup results (useful for tests/reload)."""
    _cached_lookup.cache_clear()


def reset_loaded_data() -> None:
    """Reset loaded dataset state (useful for tests)."""
    global _df, _load_attempted
    _df = None
    _load_attempted = False
    clear_cache()
