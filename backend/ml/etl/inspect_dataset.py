#!/usr/bin/env python3
"""
Inspect raw dataset and generate inspection report.
"""

import pandas as pd
import json
from pathlib import Path


def inspect_dataset(raw_path: Path) -> dict:
    df = pd.read_csv(raw_path)
    
    report = {
        "file_path": str(raw_path),
        "row_count": int(len(df)),
        "column_names": list(df.columns),
        "state_column": "state",
        "district_column": "district",
        "crop_column": "crop_name",
        "season_column": "season",
        "missing_values": {k: int(v) for k, v in df.isnull().sum().to_dict().items()},
        "duplicate_count": int(df.duplicated().sum()),
        "unique_states": sorted(df["state"].unique().tolist()),
        "unique_districts": sorted(df["district"].unique().tolist()),
        "state_value_counts": {k: int(v) for k, v in df["state"].value_counts().to_dict().items()},
        "unique_crops": sorted(df["crop_name"].unique().tolist()),
        "unique_seasons": sorted(df["season"].unique().tolist()),
        "unique_irrigation_types": sorted(df["irrigation_type"].unique().tolist()),
        "unique_demand_levels": sorted(df["demand_level"].unique().tolist()),
        "unique_soil_types": sorted(df["soil_type"].unique().tolist()),
    }
    
    return report


def main():
    raw_path = Path("backend/ml/data/raw/expanded_crop_dataset.csv")
    output_dir = Path("backend/ml/data/reports")
    output_dir.mkdir(parents=True, exist_ok=True)
    
    print(f"Inspecting dataset: {raw_path}")
    report = inspect_dataset(raw_path)
    
    output_path = output_dir / "dataset_inspection_report.json"
    with open(output_path, "w") as f:
        json.dump(report, f, indent=2)
    
    print(f"Inspection report saved to: {output_path}")
    print(f"Row count: {report['row_count']}")
    print(f"Columns: {len(report['column_names'])}")
    print(f"Unique states: {len(report['unique_states'])}")
    print(f"Missing values: {sum(report['missing_values'].values())}")
    print(f"Duplicates: {report['duplicate_count']}")
    
    return report


if __name__ == "__main__":
    main()