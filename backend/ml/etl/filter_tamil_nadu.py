#!/usr/bin/env python3
"""
Filter dataset to Tamil Nadu only with validation and audit trails.
"""

import pandas as pd
import json
from pathlib import Path


# Official Tamil Nadu districts (38 as of 2024)
TN_DISTRICTS = [
    "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore",
    "Dharmapuri", "Dindigul", "Erode", "Kallakurichi", "Kanchipuram",
    "Kanniyakumari", "Karur", "Krishnagiri", "Madurai", "Mayiladuthurai",
    "Nagapattinam", "Namakkal", "Nilgiris", "Perambalur", "Pudukkottai",
    "Ramanathapuram", "Ranipet", "Salem", "Sivaganga", "Tenkasi",
    "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
    "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Vellore",
    "Viluppuram", "Virudhunagar"
]

# State variations to normalize to "Tamil Nadu"
TN_VARIATIONS = {
    "tamil nadu", "tamilnadu", "tamil-nadu", "tn", "t.n.", "t.n", "tamil nadu state"
}


def normalize_state(val):
    """Normalize state value, mapping TN variations to 'Tamil Nadu'."""
    if pd.isna(val):
        return None
    cleaned = str(val).strip().lower()
    if cleaned in TN_VARIATIONS:
        return "Tamil Nadu"
    return str(val).strip()


def clean_text(val):
    """Clean text field: strip, normalize capitalization."""
    if pd.isna(val):
        return val
    return str(val).strip().title()


def main():
    raw_path = Path("backend/ml/data/raw/expanded_crop_dataset.csv")
    output_dir = Path("backend/ml/data")
    
    print(f"Loading dataset: {raw_path}")
    df = pd.read_csv(raw_path)
    original_count = len(df)
    
    # 1. Normalize column names to lowercase snake_case
    df.columns = [c.lower().strip().replace(" ", "_") for c in df.columns]
    
    # 2. Normalize state column
    df["state_normalized"] = df["state"].apply(normalize_state)
    
    # 3. Split data
    tn_mask = df["state_normalized"] == "Tamil Nadu"
    missing_state_mask = df["state_normalized"].isna()
    unrecognized_mask = (~tn_mask) & (~missing_state_mask)
    
    tn_df = df[tn_mask].copy()
    non_tn_df = df[unrecognized_mask].copy()
    missing_df = df[missing_state_mask].copy()
    
    tn_count = len(tn_df)
    non_tn_count = len(non_tn_df)
    missing_count = len(missing_df)
    
    # 4. Clean text fields in TN dataset
    text_cols = ["crop_name", "district", "soil_type", "irrigation_type", "season", "previous_crop", "crop_category", "demand_level", "village", "recommended_crop"]
    for col in text_cols:
        if col in tn_df.columns:
            tn_df[col] = tn_df[col].apply(clean_text)
    
    # 5. Validate districts against official list
    tn_df["district_valid"] = tn_df["district"].apply(lambda x: x in TN_DISTRICTS)
    unknown_districts = sorted(tn_df[~tn_df["district_valid"]]["district"].unique().tolist())
    tn_districts_found = sorted(tn_df["district"].unique().tolist())
    
    # 6. Remove duplicates
    dup_before = len(tn_df)
    tn_df = tn_df.drop_duplicates()
    dup_count = dup_before - len(tn_df)
    
    # 7. Create output directories
    (output_dir / "processed").mkdir(parents=True, exist_ok=True)
    (output_dir / "rejected").mkdir(parents=True, exist_ok=True)
    (output_dir / "reports").mkdir(parents=True, exist_ok=True)
    
    # 8. Save TN filtered dataset (drop helper columns)
    tn_output = output_dir / "processed/tamil_nadu_filtered_dataset.csv"
    tn_df.drop(columns=["state_normalized", "district_valid"]).to_csv(tn_output, index=False)
    print(f"TN dataset saved: {tn_output} ({len(tn_df)} rows)")
    
    # 9. Save rejected rows
    non_tn_output = output_dir / "rejected/non_tamil_nadu_rows.csv"
    non_tn_df.to_csv(non_tn_output, index=False)
    print(f"Non-TN rows saved: {non_tn_output} ({len(non_tn_df)} rows)")
    
    missing_output = output_dir / "rejected/missing_state_rows.csv"
    missing_df.to_csv(missing_output, index=False)
    print(f"Missing state rows saved: {missing_output} ({len(missing_df)} rows)")
    
    # 10. Generate filter report
    filter_report = {
        "original_row_count": original_count,
        "tamil_nadu_row_count": tn_count,
        "removed_row_count": non_tn_count,
        "missing_state_count": missing_count,
        "duplicate_count": dup_count,
        "unique_original_states": sorted(df["state"].unique().tolist()),
        "tamil_nadu_districts_found": tn_districts_found,
        "unknown_district_values": unknown_districts,
        "final_row_count": len(tn_df),
    }
    
    filter_report_path = output_dir / "reports/tamil_nadu_filter_report.json"
    with open(filter_report_path, "w") as f:
        json.dump(filter_report, f, indent=2)
    print(f"Filter report saved: {filter_report_path}")
    
    # 11. District review report
    district_report = pd.DataFrame({
        "district": tn_districts_found,
        "is_valid": [d in TN_DISTRICTS for d in tn_districts_found],
        "record_count": [int((tn_df["district"] == d).sum()) for d in tn_districts_found]
    })
    district_report_path = output_dir / "reports/district_review_report.csv"
    district_report.to_csv(district_report_path, index=False)
    print(f"District review report saved: {district_report_path}")
    
    # Summary
    print("\n" + "="*50)
    print("FILTER SUMMARY")
    print("="*50)
    print(f"Original rows:     {original_count}")
    print(f"Tamil Nadu rows:   {tn_count}")
    print(f"Removed (non-TN):  {non_tn_count}")
    print(f"Missing state:     {missing_count}")
    print(f"Duplicates removed: {dup_count}")
    print(f"Final TN rows:     {len(tn_df)}")
    print(f"TN Districts:      {tn_districts_found}")
    if unknown_districts:
        print(f"Unknown districts: {unknown_districts}")
    else:
        print("All TN districts are valid!")
    
    return filter_report


if __name__ == "__main__":
    main()