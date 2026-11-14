#!/usr/bin/env python3
"""
Main ETL pipeline for Tamil Nadu crop dataset.
Orchestrates validation, transformation, and loading steps.
"""

import argparse
import sys
import pandas as pd
from pathlib import Path
from typing import Dict, Any, List

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent))

from validate import run_all_validations, save_validation_report
from transform import (full_transform_pipeline, split_data, save_preprocessor,
                       save_feature_mapping)
from load import (load_dataset, save_dataset, save_json_report,
                  save_crop_distribution_report, save_crop_category_report,
                  save_season_report, save_district_report,
                  generate_data_quality_report, save_data_quality_report,
                  create_etl_summary, log_step)


def run_pipeline(input_path: str, output_dir: str, target_col: str = "crop",
                 test_size: float = 0.15, val_size: float = 0.15,
                 random_state: int = 42) -> Dict[str, Any]:
    """
    Run complete ETL pipeline.

    Args:
        input_path: Path to input CSV (Tamil Nadu filtered dataset)
        output_dir: Base output directory
        target_col: Target column name
        test_size: Test set proportion
        val_size: Validation set proportion
        random_state: Random seed

    Returns:
        Dictionary with pipeline results and metadata
    """
    input_path = Path(input_path)
    output_dir = Path(output_dir)

    # Create output subdirectories
    processed_dir = output_dir / "processed"
    reports_dir = output_dir / "reports"
    models_dir = output_dir / "models"
    rejected_dir = output_dir / "rejected"

    for d in [processed_dir, reports_dir, models_dir, rejected_dir]:
        d.mkdir(parents=True, exist_ok=True)

    steps = []
    results = {}

    print("=" * 60)
    print("TAMIL NADU CROP DATASET - ETL PIPELINE")
    print("=" * 60)
    print(f"Input: {input_path}")
    print(f"Output: {output_dir}")
    print(f"Target: {target_col}")
    print()

    # Step 1: Load raw dataset
    print("Step 1: Loading dataset...")
    try:
        df = load_dataset(input_path)
        # Rename columns if needed
        if "crop_name" in df.columns and target_col not in df.columns:
            df = df.rename(columns={"crop_name": target_col})
        if "recommended_crop" in df.columns:
            df["recommendation_label"] = df["recommended_crop"]

        log_step(steps, "load_dataset", True, {"rows": len(df), "cols": len(df.columns)})
        results["input_shape"] = df.shape
    except Exception as e:
        log_step(steps, "load_dataset", False, error=str(e))
        return {"success": False, "error": str(e), "steps": steps}

    # Step 2: Run validations on raw data
    print("Step 2: Running validations...")
    try:
        validation_report = run_all_validations(df, target_col=target_col)
        save_validation_report(validation_report, reports_dir / "validation_report.json")
        log_step(steps, "validate", validation_report.get("overall_passed", False),
                 {"checks_passed": validation_report.get("summary", {}).get("checks_passed", 0)})
        results["validation"] = validation_report
    except Exception as e:
        log_step(steps, "validate", False, error=str(e))
        return {"success": False, "error": str(e), "steps": steps}

    # Step 3: Transform dataset
    print("Step 3: Transforming dataset...")
    try:
        df_transformed, encoders, scaler, label_encoder, y = full_transform_pipeline(
            df, target_col=target_col
        )

        # Save clean dataset (before encoding/scaling for review)
        # We need to run a version without encoding for the clean dataset
        df_clean = df.copy()
        df_clean.columns = [c.lower().strip().replace(" ", "_") for c in df_clean.columns]
        if "crop_name" in df_clean.columns:
            df_clean[target_col] = df_clean["crop_name"]

        clean_path = processed_dir / "tamil_nadu_clean_dataset.csv"
        save_dataset(df_clean, clean_path)

        # Save ML-ready dataset
        ml_ready_path = processed_dir / "tamil_nadu_ml_ready_dataset.csv"
        save_dataset(df_transformed, ml_ready_path)

        log_step(steps, "transform", True, {
            "clean_rows": len(df_clean),
            "ml_ready_rows": len(df_transformed),
            "features": len(df_transformed.columns) - 1,  # exclude target
        })
        results["transform"] = {
            "clean_dataset": str(clean_path),
            "ml_ready_dataset": str(ml_ready_path),
            "n_features": len(df_transformed.columns) - 1,
            "n_classes": len(label_encoder.classes_),
        }
    except Exception as e:
        log_step(steps, "transform", False, error=str(e))
        return {"success": False, "error": str(e), "steps": steps}

    # Step 4: Split data
    print("Step 4: Splitting data...")
    try:
        X_train, X_val, X_test, y_train, y_val, y_test = split_data(
            df_transformed, target_col="target_encoded",
            test_size=test_size, val_size=val_size, random_state=random_state
        )

        # Save splits
        save_dataset(X_train, processed_dir / "X_train.csv")
        save_dataset(X_val, processed_dir / "X_val.csv")
        save_dataset(X_test, processed_dir / "X_test.csv")
        save_dataset(pd.DataFrame({"target": y_train}), processed_dir / "y_train.csv")
        save_dataset(pd.DataFrame({"target": y_val}), processed_dir / "y_val.csv")
        save_dataset(pd.DataFrame({"target": y_test}), processed_dir / "y_test.csv")

        log_step(steps, "split_data", True, {
            "train": X_train.shape, "val": X_val.shape, "test": X_test.shape
        })
        results["splits"] = {
            "train": X_train.shape, "val": X_val.shape, "test": X_test.shape
        }
    except Exception as e:
        log_step(steps, "split_data", False, error=str(e))
        return {"success": False, "error": str(e), "steps": steps}

    # Step 5: Save preprocessor
    print("Step 5: Saving preprocessor...")
    try:
        feature_names = [c for c in df_transformed.columns if c != "target_encoded"]
        save_preprocessor(encoders, scaler, label_encoder, feature_names, models_dir)
        save_feature_mapping(encoders, label_encoder, feature_names,
                           reports_dir / "feature_mapping.json")
        log_step(steps, "save_preprocessor", True)
    except Exception as e:
        log_step(steps, "save_preprocessor", False, error=str(e))
        return {"success": False, "error": str(e), "steps": steps}

    # Step 6: Generate reports
    print("Step 6: Generating reports...")
    try:
        # Crop distribution
        save_crop_distribution_report(df_clean, target_col,
                                     reports_dir / "crop_distribution_report.csv")

        # Crop category distribution
        save_crop_category_report(df_clean, reports_dir / "crop_category_report.csv")

        # Season distribution
        save_season_report(df_clean, reports_dir / "season_distribution_report.csv")

        # District distribution
        save_district_report(df_clean, reports_dir / "district_distribution_report.csv")

        # Data quality report
        quality_report = generate_data_quality_report(df_transformed, "target_encoded", validation_report)
        save_data_quality_report(quality_report, reports_dir / "data_quality_report.json")

        log_step(steps, "generate_reports", True)
    except Exception as e:
        log_step(steps, "generate_reports", False, error=str(e))
        return {"success": False, "error": str(e), "steps": steps}

    # Step 7: Create pipeline summary
    print("Step 7: Creating pipeline summary...")
    summary_path = reports_dir / "pipeline_summary.json"
    create_etl_summary(steps, summary_path)

    print("\n" + "=" * 60)
    print("PIPELINE COMPLETED SUCCESSFULLY")
    print("=" * 60)
    print(f"Clean dataset: {clean_path}")
    print(f"ML-ready dataset: {ml_ready_path}")
    print(f"Train/Val/Test: {X_train.shape} / {X_val.shape} / {X_test.shape}")
    print(f"Preprocessor: {models_dir}")
    print(f"Reports: {reports_dir}")

    return {
        "success": True,
        "steps": steps,
        "results": results,
        "output_paths": {
            "clean_dataset": str(clean_path),
            "ml_ready_dataset": str(ml_ready_path),
            "splits_dir": str(processed_dir),
            "models_dir": str(models_dir),
            "reports_dir": str(reports_dir),
        }
    }


def main():
    parser = argparse.ArgumentParser(description="Tamil Nadu Crop Dataset ETL Pipeline")
    parser.add_argument("--input", required=True, help="Input CSV file path")
    parser.add_argument("--output", default="backend/ml/data", help="Output base directory")
    parser.add_argument("--target", default="crop", help="Target column name")
    parser.add_argument("--test-size", type=float, default=0.15, help="Test set size")
    parser.add_argument("--val-size", type=float, default=0.15, help="Validation set size")
    parser.add_argument("--random-state", type=int, default=42, help="Random seed")

    args = parser.parse_args()

    result = run_pipeline(
        input_path=args.input,
        output_dir=args.output,
        target_col=args.target,
        test_size=args.test_size,
        val_size=args.val_size,
        random_state=args.random_state
    )

    if not result.get("success", False):
        print(f"\nPIPELINE FAILED: {result.get('error', 'Unknown error')}")
        sys.exit(1)

    print("\nAll outputs generated successfully!")
    sys.exit(0)


if __name__ == "__main__":
    main()
