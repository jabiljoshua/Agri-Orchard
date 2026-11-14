#!/usr/bin/env python3
"""
Validation module for Tamil Nadu crop dataset.
Provides data quality checks, outlier detection, and validation rules.
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path
from typing import Dict, List, Tuple, Optional, Any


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

# Valid ranges for numeric columns
NUMERIC_RANGES = {
    "soil_ph": (0.0, 14.0),
    "nitrogen": (0.0, 500.0),
    "phosphorus": (0.0, 300.0),
    "potassium": (0.0, 500.0),
    "organic_carbon": (0.0, 10.0),
    "electrical_conductivity": (0.0, 10.0),
    "soil_moisture": (0.0, 100.0),
    "temperature": (-10.0, 50.0),
    "humidity": (0.0, 100.0),
    "rainfall": (0.0, 1000.0),
    "land_area": (0.01, 1000.0),
    "expected_yield": (0.0, 100.0),
    "market_price": (0.0, 500000.0),
    "sowing_month": (1, 12),
    "harvest_month": (1, 12),
}

# Season mapping
SEASON_MAPPING = {
    "kharif": "Rainy Season",
    "monsoon": "Rainy Season",
    "rainy season": "Rainy Season",
    "rabi": "Winter",
    "winter": "Winter",
    "zaid": "Summer",
    "hot season": "Summer",
    "summer": "Summer",
    "spring": "Spring",
    "perennial": "Perennial",
}

# Standard crop categories
VALID_CROP_CATEGORIES = [
    "Cereal", "Pulse", "Oilseed", "Vegetable", "Fruit", "Cash Crop", "Spice"
]

# Standard irrigation types
VALID_IRRIGATION_TYPES = [
    "Drip", "Sprinkler", "Flood", "Rainfed", "Furrow"
]

# Standard soil types
VALID_SOIL_TYPES = [
    "Alluvial", "Black", "Red", "Laterite", "Sandy",
    "Loamy", "Clay", "Sandy Loam", "Clay Loam"
]

# Standard demand levels
VALID_DEMAND_LEVELS = ["High", "Medium", "Low"]


def validate_state(df: pd.DataFrame) -> Dict[str, Any]:
    """Validate state column - should be Tamil Nadu only."""
    issues = []
    unique_states = df["state"].unique().tolist()
    
    non_tn = [s for s in unique_states if s != "Tamil Nadu"]
    if non_tn:
        issues.append(f"Non-Tamil Nadu states found: {non_tn}")
    
    return {
        "check": "state_validation",
        "passed": len(issues) == 0,
        "issues": issues,
        "unique_states": unique_states,
    }


def validate_districts(df: pd.DataFrame) -> Dict[str, Any]:
    """Validate district names against official TN list."""
    issues = []
    unknown_districts = []
    
    for district in df["district"].unique():
        if district not in TN_DISTRICTS:
            unknown_districts.append(district)
    
    if unknown_districts:
        issues.append(f"Unknown districts (not in official 38): {unknown_districts}")
    
    return {
        "check": "district_validation",
        "passed": len(issues) == 0,
        "issues": issues,
        "unknown_districts": unknown_districts,
        "known_districts": [d for d in df["district"].unique() if d in TN_DISTRICTS],
    }


def validate_numeric_ranges(df: pd.DataFrame) -> Dict[str, Any]:
    """Validate numeric columns against expected ranges."""
    issues = []
    outlier_details = {}
    
    for col, (min_val, max_val) in NUMERIC_RANGES.items():
        if col not in df.columns:
            continue
        
        # Check for out-of-range values
        out_of_range = df[(df[col] < min_val) | (df[col] > max_val)]
        if len(out_of_range) > 0:
            issues.append(
                f"{col}: {len(out_of_range)} values outside range [{min_val}, {max_val}]"
            )
            outlier_details[col] = {
                "count": int(len(out_of_range)),
                "min_found": float(df[col].min()),
                "max_found": float(df[col].max()),
                "expected_range": [min_val, max_val],
            }
        
        # Check for outliers using IQR method (flag only, don't remove)
        Q1 = df[col].quantile(0.25)
        Q3 = df[col].quantile(0.75)
        IQR = Q3 - Q1
        lower_bound = Q1 - 1.5 * IQR
        upper_bound = Q3 + 1.5 * IQR
        outliers = df[(df[col] < lower_bound) | (df[col] > upper_bound)]
        if len(outliers) > 0:
            outlier_details.setdefault(col, {})["iqr_outliers"] = int(len(outliers))
            outlier_details[col]["iqr_bounds"] = [float(lower_bound), float(upper_bound)]
    
    return {
        "check": "numeric_ranges",
        "passed": len(issues) == 0,
        "issues": issues,
        "outlier_details": outlier_details,
    }


def validate_missing_values(df: pd.DataFrame) -> Dict[str, Any]:
    """Check for missing values."""
    missing = df.isnull().sum()
    missing_cols = missing[missing > 0].to_dict()
    
    issues = []
    if missing_cols:
        issues.append(f"Columns with missing values: {missing_cols}")
    
    return {
        "check": "missing_values",
        "passed": len(issues) == 0,
        "issues": issues,
        "missing_counts": {k: int(v) for k, v in df.isnull().sum().to_dict().items()},
        "missing_percentage": {k: float(v/len(df)*100) for k, v in df.isnull().sum().to_dict().items()},
    }


def validate_duplicates(df: pd.DataFrame) -> Dict[str, Any]:
    """Check for duplicate rows."""
    dup_count = int(df.duplicated().sum())
    issues = []
    if dup_count > 0:
        issues.append(f"Found {dup_count} duplicate rows")
    
    return {
        "check": "duplicates",
        "passed": dup_count == 0,
        "issues": issues,
        "duplicate_count": dup_count,
    }


def validate_categorical_values(df: pd.DataFrame) -> Dict[str, Any]:
    """Validate categorical columns against known valid values."""
    issues = []
    details = {}
    
    # Crop category
    if "crop_category" in df.columns:
        invalid_cats = set(df["crop_category"].unique()) - set(VALID_CROP_CATEGORIES)
        if invalid_cats:
            issues.append(f"Invalid crop categories: {invalid_cats}")
        details["crop_category"] = {
            "valid": [c for c in df["crop_category"].unique() if c in VALID_CROP_CATEGORIES],
            "invalid": list(invalid_cats),
        }
    
    # Irrigation type
    if "irrigation_type" in df.columns:
        invalid_irr = set(df["irrigation_type"].unique()) - set(VALID_IRRIGATION_TYPES)
        if invalid_irr:
            issues.append(f"Invalid irrigation types: {invalid_irr}")
        details["irrigation_type"] = {
            "valid": [c for c in df["irrigation_type"].unique() if c in VALID_IRRIGATION_TYPES],
            "invalid": list(invalid_irr),
        }
    
    # Soil type
    if "soil_type" in df.columns:
        invalid_soil = set(df["soil_type"].unique()) - set(VALID_SOIL_TYPES)
        if invalid_soil:
            issues.append(f"Invalid soil types: {invalid_soil}")
        details["soil_type"] = {
            "valid": [c for c in df["soil_type"].unique() if c in VALID_SOIL_TYPES],
            "invalid": list(invalid_soil),
        }
    
    # Demand level
    if "demand_level" in df.columns:
        invalid_demand = set(df["demand_level"].unique()) - set(VALID_DEMAND_LEVELS)
        if invalid_demand:
            issues.append(f"Invalid demand levels: {invalid_demand}")
        details["demand_level"] = {
            "valid": [c for c in df["demand_level"].unique() if c in VALID_DEMAND_LEVELS],
            "invalid": list(invalid_demand),
        }
    
    # Season
    if "season" in df.columns:
        invalid_season = set(df["season"].unique()) - set(SEASON_MAPPING.values())
        if invalid_season:
            issues.append(f"Invalid seasons: {invalid_season}")
        details["season"] = {
            "valid": [c for c in df["season"].unique() if c in SEASON_MAPPING.values()],
            "invalid": list(invalid_season),
        }
    
    return {
        "check": "categorical_values",
        "passed": len(issues) == 0,
        "issues": issues,
        "details": details,
    }


def validate_target_distribution(df: pd.DataFrame, target_col: str = "crop") -> Dict[str, Any]:
    """Validate target variable distribution and class balance."""
    if target_col not in df.columns:
        return {
            "check": "target_distribution",
            "passed": False,
            "issues": [f"Target column '{target_col}' not found"],
        }
    
    class_counts = df[target_col].value_counts()
    total = len(df)
    n_classes = len(class_counts)
    
    issues = []
    warnings = []
    
    # Check for very small classes
    min_samples = int(class_counts.min())
    max_samples = int(class_counts.max())
    imbalance_ratio = max_samples / min_samples if min_samples > 0 else float('inf')
    
    if min_samples < 5:
        warnings.append(f"Classes with < 5 samples: {(class_counts[class_counts < 5]).index.tolist()}")
    
    if min_samples < 2:
        issues.append(f"Classes with < 2 samples (cannot stratify): {(class_counts[class_counts < 2]).index.tolist()}")
    
    if imbalance_ratio > 20:
        warnings.append(f"High class imbalance ratio: {imbalance_ratio:.1f}:1")
    
    return {
        "check": "target_distribution",
        "passed": len(issues) == 0,
        "issues": issues,
        "warnings": warnings,
        "n_classes": n_classes,
        "total_samples": total,
        "min_samples_per_class": min_samples,
        "max_samples_per_class": max_samples,
        "imbalance_ratio": float(imbalance_ratio),
        "class_counts": {k: int(v) for k, v in class_counts.to_dict().items()},
    }


def validate_season_mapping(df: pd.DataFrame) -> Dict[str, Any]:
    """Validate and report season mapping."""
    if "season" not in df.columns:
        return {
            "check": "season_mapping",
            "passed": False,
            "issues": ["Season column not found"],
        }
    
    seasons = df["season"].unique()
    mapped = {}
    issues = []
    
    for s in seasons:
        s_lower = str(s).lower().strip()
        if s_lower in SEASON_MAPPING:
            mapped[s] = SEASON_MAPPING[s_lower]
        else:
            # Check if already standardized
            if s in SEASON_MAPPING.values():
                mapped[s] = s
            else:
                issues.append(f"Unknown season value: '{s}'")
                mapped[s] = "Unknown"
    
    return {
        "check": "season_mapping",
        "passed": len(issues) == 0,
        "issues": issues,
        "original_values": list(seasons),
        "mapped_values": mapped,
    }


def run_all_validations(df: pd.DataFrame, target_col: str = "crop") -> Dict[str, Any]:
    """Run all validation checks and return comprehensive report."""
    results = {}
    
    results["state_validation"] = validate_state(df)
    results["district_validation"] = validate_districts(df)
    results["numeric_ranges"] = validate_numeric_ranges(df)
    results["missing_values"] = validate_missing_values(df)
    results["duplicates"] = validate_duplicates(df)
    results["categorical_values"] = validate_categorical_values(df)
    results["target_distribution"] = validate_target_distribution(df, target_col)
    results["season_mapping"] = validate_season_mapping(df)
    
    # Overall summary
    all_passed = all(r.get("passed", False) for r in results.values())
    all_issues = []
    for check_name, result in results.items():
        all_issues.extend(result.get("issues", []))
    
    return {
        "overall_passed": all_passed,
        "total_issues": len(all_issues),
        "checks": results,
        "summary": {
            "rows": int(len(df)),
            "columns": int(len(df.columns)),
            "checks_passed": sum(1 for r in results.values() if r.get("passed", False)),
            "checks_total": len(results),
        }
    }


def save_validation_report(report: Dict[str, Any], output_path: Path) -> None:
    """Save validation report to JSON file."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w") as f:
        json.dump(report, f, indent=2, default=str)
    print(f"Validation report saved: {output_path}")


if __name__ == "__main__":
    # Test with current dataset
    df = pd.read_csv("backend/ml/data/processed/tamil_nadu_filtered_dataset.csv")
    # Rename crop_name to crop for validation
    df = df.rename(columns={"crop_name": "crop", "recommended_crop": "recommendation_label"})
    report = run_all_validations(df, target_col="crop")
    save_validation_report(report, Path("backend/ml/data/reports/validation_test.json"))
    print(json.dumps(report, indent=2, default=str))