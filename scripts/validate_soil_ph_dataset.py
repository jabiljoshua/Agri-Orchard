"""Validate a soil pH CSV for the AgriOrchard soil lookup service.

Usage:
  python scripts/validate_soil_ph_dataset.py data/soil_health_villages.csv
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd

REQUIRED = ["state", "district", "village", "ph"]
OPTIONAL = ["block", "year"]
PH_MIN, PH_MAX = 3.0, 10.5


def main(path: str) -> int:
    p = Path(path)
    if not p.exists():
        print(json.dumps({"ok": False, "error": f"file not found: {p}"}, indent=2))
        return 1
    df = pd.read_csv(p)
    cols = [str(c).strip() for c in df.columns]
    lower = {c.lower(): c for c in cols}
    missing = [c for c in REQUIRED if c.lower() not in lower]
    ph_col = lower.get("ph") or lower.get("soil_ph") or lower.get("ph_value")
    report = {
        "ok": len(missing) == 0 and ph_col is not None,
        "path": str(p),
        "rows": int(len(df)),
        "columns": cols,
        "missing_required_logical_columns": missing,
        "resolved_ph_column": ph_col,
    }
    if ph_col:
        ph = pd.to_numeric(df[ph_col], errors="coerce")
        valid = ph[(ph >= PH_MIN) & (ph <= PH_MAX)]
        report.update({
            "ph_non_null": int(ph.notna().sum()),
            "ph_valid_3_to_10_5": int(len(valid)),
            "ph_invalid_or_out_of_range": int(ph.notna().sum() - len(valid)),
            "ph_min": float(ph.min()) if ph.notna().any() else None,
            "ph_max": float(ph.max()) if ph.notna().any() else None,
            "ph_mean": round(float(valid.mean()), 3) if len(valid) else None,
        })
    for c in ["state", "district", "village", "block"]:
        col = lower.get(c) or lower.get(f"{c}_name")
        if col and col in df.columns:
            report[f"unique_{c}"] = int(df[col].dropna().astype(str).str.strip().replace("", pd.NA).dropna().nunique())
    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "data/soil_health_villages.csv"))
