"""Load and validate the Tamil Nadu crop eligibility evidence dataset.

The validated dataset is also used by runtime eligibility decisions.
"""

import json
from collections import Counter
from pathlib import Path
from typing import Optional

from shared.config.crop_data import CROPS
from shared.schemas.crop_eligibility import (
    CropEligibilityRecord,
    CropEligibilityStatus,
    EligibilityDataset,
    SourceRegistry,
)

DATA_DIR = Path(__file__).resolve().parents[1] / "data" / "crop_eligibility"
DEFAULT_DATASET_PATH = DATA_DIR / "tamil_nadu_crop_eligibility.v1.json"
DEFAULT_SOURCES_PATH = DATA_DIR / "sources.v1.json"


def _read_json(path: Path) -> dict:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def load_source_registry(path: Optional[Path] = None) -> SourceRegistry:
    return SourceRegistry.model_validate(_read_json(path or DEFAULT_SOURCES_PATH))


def load_eligibility_dataset(path: Optional[Path] = None) -> EligibilityDataset:
    return EligibilityDataset.model_validate(_read_json(path or DEFAULT_DATASET_PATH))


def validate_source_references(
    dataset: EligibilityDataset, registry: SourceRegistry
) -> None:
    if dataset.dataset_version != registry.dataset_version:
        raise ValueError("dataset_version must match between dataset and source registry")

    source_ids = {source.source_id for source in registry.sources}
    missing = {
        ref.source_id
        for crop in dataset.crops
        for ref in crop.source_refs
        if ref.source_id not in source_ids
    }
    if missing:
        raise ValueError(f"Unresolved source_id values: {sorted(missing)}")


def validate_catalog_coverage(dataset: EligibilityDataset) -> None:
    expected_ids = set(CROPS)
    actual_ids = {crop.crop_id for crop in dataset.crops}

    if actual_ids != expected_ids:
        missing = sorted(expected_ids - actual_ids)
        extra = sorted(actual_ids - expected_ids)
        raise ValueError(f"Catalog coverage mismatch. Missing={missing}, extra={extra}")

    for crop in dataset.crops:
        catalog_crop = CROPS[crop.crop_id]
        if crop.canonical_name != catalog_crop["name"]:
            raise ValueError(f"Canonical name mismatch for {crop.crop_id}")
        if crop.category != catalog_crop["category"]:
            raise ValueError(f"Category mismatch for {crop.crop_id}")
        if crop.catalog.season != catalog_crop["season"]:
            raise ValueError(f"Catalog season mismatch for {crop.crop_id}")
        if crop.catalog.water_requirement != catalog_crop["water_requirement"]:
            raise ValueError(f"Catalog water requirement mismatch for {crop.crop_id}")


def load_and_validate(
    dataset_path: Optional[Path] = None, sources_path: Optional[Path] = None
) -> tuple[EligibilityDataset, SourceRegistry]:
    dataset = load_eligibility_dataset(dataset_path)
    registry = load_source_registry(sources_path)
    validate_source_references(dataset, registry)
    validate_catalog_coverage(dataset)
    return dataset, registry


def status_summary(dataset: EligibilityDataset) -> Counter:
    return Counter(crop.status.value for crop in dataset.crops)


def crops_by_status(
    dataset: EligibilityDataset, status: CropEligibilityStatus
) -> list[CropEligibilityRecord]:
    return [crop for crop in dataset.crops if crop.status == status]
