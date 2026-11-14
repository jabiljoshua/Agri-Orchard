"""Runtime decisions backed by the source-audited Tamil Nadu crop eligibility dataset."""

import re
from functools import lru_cache
from typing import Optional

from shared.config.tamil_nadu_crop_eligibility import load_and_validate
from shared.schemas.crop_eligibility import CropEligibilityRecord, CropEligibilityStatus

from ..schemas.eligibility import CropEligibilityInfo


def _normalize_label(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", value.lower()).strip()


@lru_cache(maxsize=1)
def _dataset():
    dataset, _ = load_and_validate()
    return dataset


@lru_cache(maxsize=1)
def _records() -> dict[str, CropEligibilityRecord]:
    return {record.crop_id: record for record in _dataset().crops}


def dataset_version() -> str:
    return _dataset().dataset_version


def _info(
    record: CropEligibilityRecord,
    eligible: bool,
    reason: str,
) -> CropEligibilityInfo:
    return CropEligibilityInfo(
        crop_id=record.crop_id,
        crop_name=record.canonical_name,
        status=record.status,
        eligible=eligible,
        reason=reason,
        dataset_version=dataset_version(),
        evidence_level=record.evidence_level,
        geography_scope=record.geography.scope,
        zones=list(record.geography.zones),
        documented_elevation_m=list(record.geography.elevation_m) if record.geography.elevation_m else None,
        restrictions=list(record.restrictions),
        missing_evidence=list(record.missing_evidence),
    )


def _zone_matches(record: CropEligibilityRecord, zone: str) -> bool:
    supplied = _normalize_label(zone)
    for documented in record.geography.zones:
        normalized = _normalize_label(documented)
        if supplied == normalized or normalized in supplied or supplied in normalized:
            return True
    return False


def evaluate_crop(
    crop_id: str,
    elevation_m: Optional[float] = None,
    agro_climatic_zone: Optional[str] = None,
) -> CropEligibilityInfo:
    record = _records().get(crop_id)
    if record is None:
        return CropEligibilityInfo(
            crop_id=crop_id,
            crop_name=crop_id,
            status=CropEligibilityStatus.UNVERIFIED,
            eligible=False,
            reason="No audited eligibility record exists for this crop.",
            dataset_version=dataset_version(),
            evidence_level="missing",
            geography_scope="unknown",
        )

    if record.status == CropEligibilityStatus.VERIFIED:
        return _info(record, True, "Statewide Tamil Nadu eligibility is supported by the audited source registry.")

    if record.status == CropEligibilityStatus.UNVERIFIED:
        return _info(
            record,
            False,
            "Tamil Nadu-specific evidence is insufficient; the crop is withheld from automatic recommendations and is not classified as unsupported.",
        )

    if record.status == CropEligibilityStatus.UNSUPPORTED:
        restriction = record.restrictions[0] if record.restrictions else "Documented unsuitability."
        return _info(record, False, restriction)

    elevation_range = record.geography.elevation_m
    if elevation_range is not None:
        if elevation_m is None:
            lower, upper = elevation_range
            return _info(
                record,
                False,
                f"A site elevation between {lower:g} and {upper:g} m is required before this crop can be recommended.",
            )
        lower, upper = elevation_range
        if not lower <= elevation_m <= upper:
            return _info(
                record,
                False,
                f"Site elevation {elevation_m:g} m is outside the documented {lower:g}-{upper:g} m range.",
            )

    if record.geography.zones:
        if agro_climatic_zone:
            if not _zone_matches(record, agro_climatic_zone):
                return _info(
                    record,
                    False,
                    f"Documented only for {', '.join(record.geography.zones)}; supplied zone does not match.",
                )
        elif elevation_range is None:
            return _info(
                record,
                False,
                f"An agro-climatic zone matching {', '.join(record.geography.zones)} is required.",
            )

    return _info(
        record,
        True,
        "Supplied site information matches the documented conditional geography; local advisory is still required.",
    )
