#!/usr/bin/env python3
"""
Load module for Tamil Nadu crop dataset.
Handles saving and loading of datasets and reports.
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path
from typing import Dict, List, Optional, Any, Union
from datetime import datetime


def save_dataset(df: pd.DataFrame, output_path: Union[str, Path],
                 index: bool = False) -> Path:
    """Save DataFrame to CSV with directory creation."""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(output_path, index=index)
    print(f"Dataset saved: {output_path} ({len(df)} rows, {len(df.columns)} cols)")
    return output_path


def load_dataset(input_path: Union[str, Path]) -> pd.DataFrame:
    """Load DataFrame from CSV."""
    input_path = Path(input_path)
    if not input_path.exists():
        raise FileNotFoundError(f"Dataset not found: {input_path}")
    df = pd.read_csv(input_path)
    print(f"Dataset loaded: {input_path} ({len(df)} rows, {len(df.columns)} cols)")
    return df


def save_json_report(data: Dict[str, Any], output_path: Union[str, Path]) -> Path:
    """Save dictionary as JSON report."""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w") as f:
        json.dump(data, f, indent=2, default=str)
    print(f"Report saved: {output_path}")
    return output_path


def load_json_report(input_path: Union[str, Path]) -> Dict[str, Any]:
    """Load JSON report."""
    input_path = Path(input_path)
    with open(input_path) as f:
        return json.load(f)


def save_crop_distribution_report(df: pd.DataFrame, target_col: str,
                                  output_path: Union[str, Path]) -> Path:
    """Generate and save crop distribution report."""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    if target_col not in df.columns:
        raise ValueError(f"Target column '{target_col}' not found")

    counts = df[target_col].value_counts()
    total = len(df)

    report_df = pd.DataFrame({
        "crop": counts.index,
        "count": counts.values,
        "percentage": (counts.values / total * 100).round(2)
    })

    report_df.to_csv(output_path, index=False)
    print(f"Crop distribution report saved: {output_path}")
    return output_path


def save_crop_category_report(df: pd.DataFrame, output_path: Union[str, Path]) -> Path:
    """Generate and save crop category distribution report."""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    if "crop_category" not in df.columns:
        raise ValueError("crop_category column not found")

    counts = df["crop_category"].value_counts()
    total = len(df)

    report_df = pd.DataFrame({
        "crop_category": counts.index,
        "count": counts.values,
        "percentage": (counts.values / total * 100).round(2)
    })

    report_df.to_csv(output_path, index=False)
    print(f"Crop category report saved: {output_path}")
    return output_path


def save_season_report(df: pd.DataFrame, output_path: Union[str, Path]) -> Path:
    """Generate and save season distribution report."""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    if "season" not in df.columns:
        raise ValueError("season column not found")

    counts = df["season"].value_counts()
    total = len(df)

    report_df = pd.DataFrame({
        "season": counts.index,
        "count": counts.values,
        "percentage": (counts.values / total * 100).round(2)
    })

    report_df.to_csv(output_path, index=False)
    print(f"Season distribution report saved: {output_path}")
    return output_path


def save_district_report(df: pd.DataFrame, output_path: Union[str, Path]) -> Path:
    """Generate and save district distribution report."""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    if "district" not in df.columns:
        raise ValueError("district column not found")

    counts = df["district"].value_counts()
    total = len(df)

    report_df = pd.DataFrame({
        "district": counts.index,
        "count": counts.values,
        "percentage": (counts.values / total * 100).round(2)
    })

    report_df.to_csv(output_path, index=False)
    print(f"District distribution report saved: {output_path}")
    return output_path


def generate_data_quality_report(df: pd.DataFrame,
                                 target_col: str = "crop",
                                 validation_report: Optional[Dict] = None) -> Dict[str, Any]:
    """Generate comprehensive data quality report."""
    report = {
        "generated_at": datetime.now().isoformat(),
        "dataset_shape": {
            "rows": int(len(df)),
            "columns": int(len(df.columns)),
        },
        "column_types": {col: str(dtype) for col, dtype in df.dtypes.to_dict().items()},
        "missing_values": {col: int(count) for col, count in df.isnull().sum().to_dict().items()},
        "missing_percentage": {col: float(count/len(df)*100) for col, count in df.isnull().sum().to_dict().items()},
        "duplicate_rows": int(df.duplicated().sum()),
    }

    # Numeric column statistics
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    report["numeric_statistics"] = {}
    for col in numeric_cols:
        report["numeric_statistics"][col] = {
            "min": float(df[col].min()),
            "max": float(df[col].max()),
            "mean": float(df[col].mean()),
            "median": float(df[col].median()),
            "std": float(df[col].std()),
            "q25": float(df[col].quantile(0.25)),
            "q75": float(df[col].quantile(0.75)),
        }

    # Categorical column statistics
    cat_cols = df.select_dtypes(include=["object", "category"]).columns
    report["categorical_statistics"] = {}
    for col in cat_cols:
        unique_count = df[col].nunique()
        top_values = df[col].value_counts().head(10).to_dict()
        report["categorical_statistics"][col] = {
            "unique_count": int(unique_count),
            "top_values": {k: int(v) for k, v in top_values.items()},
        }

    # Target distribution
    if target_col in df.columns:
        target_counts = df[target_col].value_counts()
        report["target_distribution"] = {
            "n_classes": int(len(target_counts)),
            "total_samples": int(len(df)),
            "class_counts": {str(k): int(v) for k, v in target_counts.to_dict().items()},
            "class_percentages": {str(k): float(v/len(df)*100) for k, v in target_counts.to_dict().items()},
            "min_samples_per_class": int(target_counts.min()),
            "max_samples_per_class": int(target_counts.max()),
            "imbalance_ratio": float(target_counts.max() / target_counts.min()) if target_counts.min() > 0 else float('inf'),
        }

    # Include validation results if provided
    if validation_report:
        report["validation"] = validation_report

    return report


def save_data_quality_report(report: Dict[str, Any], output_path: Union[str, Path]) -> Path:
    """Save data quality report."""
    return save_json_report(report, output_path)


def load_data_quality_report(input_path: Union[str, Path]) -> Dict[str, Any]:
    """Load data quality report."""
    return load_json_report(input_path)


def create_etl_summary(steps: List[Dict[str, Any]], output_path: Union[str, Path]) -> Path:
    """Create ETL pipeline execution summary."""
    summary = {
        "executed_at": datetime.now().isoformat(),
        "steps": steps,
        "total_steps": len(steps),
        "successful_steps": sum(1 for s in steps if s.get("success", False)),
        "failed_steps": sum(1 for s in steps if not s.get("success", True)),
    }
    return save_json_report(summary, output_path)


def log_step(steps: List[Dict], step_name: str, success: bool,
             details: Optional[Dict] = None, error: Optional[str] = None) -> None:
    """Log a pipeline step result."""
    step = {
        "step": step_name,
        "timestamp": datetime.now().isoformat(),
        "success": success,
    }
    if details:
        step["details"] = details
    if error:
        step["error"] = error
    steps.append(step)


if __name__ == "__main__":
    # Test with current dataset
    df = pd.read_csv("backend/ml/data/processed/tamil_nadu_filtered_dataset.csv")
    df = df.rename(columns={"crop_name": "crop", "recommended_crop": "recommendation_label"})

    # Save test
    save_dataset(df, "backend/ml/data/processed/test_save.csv")

    # Generate reports
    save_crop_distribution_report(df, "crop", "backend/ml/data/reports/test_crop_dist.csv")
    save_crop_category_report(df, "backend/ml/data/reports/test_cat_dist.csv")
    save_season_report(df, "backend/ml/data/reports/test_season_dist.csv")
    save_district_report(df, "backend/ml/data/reports/test_district_dist.csv")

    # Data quality report
    quality_report = generate_data_quality_report(df, "crop")
    save_data_quality_report(quality_report, "backend/ml/data/reports/test_quality_report.json")

    print("Load module test completed.")
