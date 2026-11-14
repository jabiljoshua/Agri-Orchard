"""Tests for the Phase 1 Tamil Nadu crop eligibility evidence dataset."""

import json

import pytest

from shared.config.crop_data import CROPS
from shared.config.tamil_nadu_crop_eligibility import (
    load_and_validate,
    status_summary,
)
from shared.schemas.crop_eligibility import (
    CropEligibilityRecord,
    CropEligibilityStatus,
    EligibilityDataset,
)


@pytest.fixture(scope="module")
def eligibility():
    return load_and_validate()


def test_dataset_covers_exact_catalog(eligibility):
    dataset, _ = eligibility
    assert {crop.crop_id for crop in dataset.crops} == set(CROPS)
    assert len(dataset.crops) == 57


def test_status_counts(eligibility):
    dataset, _ = eligibility
    counts = status_summary(dataset)
    assert counts == {
        "verified": 53,
        "conditional": 2,
        "unverified": 2,
    }
    assert counts.get("unsupported", 0) == 0


def test_all_source_references_resolve(eligibility):
    dataset, registry = eligibility
    source_ids = {source.source_id for source in registry.sources}
    for crop in dataset.crops:
        for source_ref in crop.source_refs:
            assert source_ref.source_id in source_ids


def test_apple_is_conditional_not_statewide_or_unsupported(eligibility):
    dataset, _ = eligibility
    apple = next(crop for crop in dataset.crops if crop.crop_id == "apple")

    assert apple.status == CropEligibilityStatus.CONDITIONAL
    assert apple.geography.scope == "restricted"
    assert apple.geography.elevation_m == [1200, 2000]
    assert "High Altitude and Hilly Zone" in apple.geography.zones
    assert any("low-chilling" in item.lower() for item in apple.restrictions)
    assert any("statewide" in item.lower() for item in apple.restrictions)
    assert {ref.source_id for ref in apple.source_refs} >= {
        "tnau_cpg_horticulture_2020",
        "tnau_apple",
        "tnau_high_altitude_zone",
    }


def test_mustard_is_conditional_on_hill_zone_guidance(eligibility):
    dataset, _ = eligibility
    mustard = next(crop for crop in dataset.crops if crop.crop_id == "mustard")

    assert mustard.status == CropEligibilityStatus.CONDITIONAL
    assert mustard.geography.scope == "restricted"
    assert {ref.source_id for ref in mustard.source_refs} == {
        "tnau_mustard",
        "tnau_high_altitude_zone",
    }


@pytest.mark.parametrize("crop_id", ["barley", "lentil"])
def test_unverified_crops_are_not_asserted_unsupported(eligibility, crop_id):
    dataset, _ = eligibility
    crop = next(item for item in dataset.crops if item.crop_id == crop_id)

    assert crop.status == CropEligibilityStatus.UNVERIFIED
    assert crop.geography.scope == "unknown"
    assert crop.missing_evidence
    assert not crop.restrictions


def test_unsupported_record_requires_restriction_not_missing_evidence(eligibility):
    dataset, _ = eligibility
    base = next(crop for crop in dataset.crops if crop.crop_id == "barley")
    payload = base.model_dump(mode="json")
    payload["status"] = "unsupported"
    payload["geography"]["scope"] = "restricted"
    payload["restrictions"] = ["Documented state restriction."]
    payload["missing_evidence"] = []

    record = CropEligibilityRecord.model_validate(payload)
    assert record.status == CropEligibilityStatus.UNSUPPORTED
    assert record.restrictions

    payload["restrictions"] = []
    with pytest.raises(ValueError, match="documented restriction"):
        CropEligibilityRecord.model_validate(payload)


def test_dataset_rejects_cross_record_alias_collisions(eligibility):
    dataset, _ = eligibility
    first, second = dataset.crops[0], dataset.crops[1]
    colliding = second.model_copy(
        update={"aliases": [*second.aliases, first.canonical_name]}
    )
    payload = dataset.model_dump(mode="json")
    payload["crops"][1] = colliding.model_dump(mode="json")

    with pytest.raises(ValueError, match="aliases must be unique"):
        EligibilityDataset.model_validate(payload)


def test_no_synthetic_or_runtime_dataset_is_used_as_evidence(eligibility):
    dataset, registry = eligibility
    text = json.dumps(
        {
            "dataset": dataset.model_dump(mode="json"),
            "sources": registry.model_dump(mode="json"),
        },
        default=str,
    ).lower()

    for forbidden in (
        "synthetic_2025",
        "des_nhb_realtime",
        "ai_iot_agri_dataset",
        "yield_data.csv",
        "realtime_farm_yield_telemetry",
        "market_prices.csv",
    ):
        assert forbidden not in text


def test_all_cited_sources_are_official_https(eligibility):
    _, registry = eligibility
    for source in registry.sources:
        assert str(source.url).startswith("https://")
        assert source.authority_tier == 1
        assert "tnau.ac.in" in str(source.url)


def test_import_documents_are_non_destructive_and_versioned(eligibility):
    from scripts.import_tamil_nadu_crop_eligibility import build_import_documents

    dataset, registry = eligibility
    documents = build_import_documents(dataset, registry)

    assert len(documents["crops"]) == 57
    assert len(documents["sources"]) == len(registry.sources)
    assert len(documents["version"]) == 1
    assert all(document["active"] is False for document in documents["crops"])
    assert all(document["active"] is False for document in documents["sources"])
    assert documents["version"][0]["status_counts"] == {
        "verified": 53,
        "conditional": 2,
        "unverified": 2,
    }
