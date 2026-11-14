"""Schemas for the source-audited Tamil Nadu crop eligibility dataset.

These models validate the Phase 1 evidence artifacts and back the runtime
eligibility decisions used by recommendation and suitability services.
"""

from datetime import date
from enum import Enum
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator


class CropEligibilityStatus(str, Enum):
    VERIFIED = "verified"
    CONDITIONAL = "conditional"
    UNSUPPORTED = "unsupported"
    UNVERIFIED = "unverified"


class CatalogMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")

    season: str = Field(..., min_length=1)
    water_requirement: str = Field(..., min_length=1)


class Geography(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scope: Literal["statewide", "restricted", "unknown"]
    zones: List[str] = Field(default_factory=list)
    districts: List[str] = Field(default_factory=list)
    elevation_m: Optional[List[float]] = Field(None, min_length=2, max_length=2)
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_elevation_range(self):
        if self.elevation_m is not None:
            lower, upper = self.elevation_m
            if lower < 0 or upper < lower:
                raise ValueError("elevation_m must be an ascending non-negative range")
        return self


class Requirements(BaseModel):
    model_config = ConfigDict(extra="forbid")

    season: List[str] = Field(default_factory=list)
    climate: Optional[str] = None
    soil: Optional[str] = None
    water: Optional[str] = None
    irrigation: Optional[str] = None


class SourceRef(BaseModel):
    model_config = ConfigDict(extra="forbid")

    source_id: str = Field(..., pattern=r"^[a-z0-9_]+$")
    section: str = Field(..., min_length=1)
    printed_page: Optional[int] = Field(None, ge=1)
    locator: Optional[str] = None
    quote: Optional[str] = None

    @model_validator(mode="after")
    def validate_locator(self):
        if self.printed_page is None and not self.locator:
            raise ValueError("source_ref requires printed_page or locator")
        return self


class CropEligibilityRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")

    crop_id: str = Field(..., pattern=r"^[a-z0-9_]+$")
    canonical_name: str = Field(..., min_length=1)
    aliases: List[str] = Field(default_factory=list)
    category: str = Field(..., min_length=1)
    status: CropEligibilityStatus
    evidence_level: str = Field(..., min_length=1)
    catalog: CatalogMetadata
    geography: Geography
    requirements: Optional[Requirements] = None
    source_refs: List[SourceRef] = Field(..., min_length=1)
    explanation: str = Field(..., min_length=1)
    restrictions: List[str] = Field(default_factory=list)
    missing_evidence: List[str] = Field(default_factory=list)
    reviewed_at: date

    @model_validator(mode="after")
    def validate_status_semantics(self):
        if self.status == CropEligibilityStatus.VERIFIED:
            if self.geography.scope != "statewide":
                raise ValueError("verified records must use statewide geography")
            if self.restrictions:
                raise ValueError("verified records must not carry eligibility restrictions")
        elif self.status == CropEligibilityStatus.CONDITIONAL:
            if self.geography.scope != "restricted":
                raise ValueError("conditional records must use restricted geography")
            if not self.restrictions:
                raise ValueError("conditional records require at least one restriction")
        elif self.status == CropEligibilityStatus.UNSUPPORTED:
            if not self.restrictions:
                raise ValueError("unsupported records require a documented restriction")
        elif self.status == CropEligibilityStatus.UNVERIFIED:
            if not self.missing_evidence:
                raise ValueError("unverified records require missing_evidence")
            if self.restrictions:
                raise ValueError("unverified records must not assert unsuitability")
        return self


class SourceRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")

    source_id: str = Field(..., pattern=r"^[a-z0-9_]+$")
    title: str = Field(..., min_length=1)
    publisher: str = Field(..., min_length=1)
    publication_year: Optional[int] = Field(None, ge=1900, le=2100)
    url: HttpUrl
    document_type: str = Field(..., min_length=1)
    authority_tier: int = Field(..., ge=1, le=3)
    accessed_at: date
    scope: str = Field(..., min_length=1)
    limitations: str = Field(..., min_length=1)


class SourceRegistry(BaseModel):
    model_config = ConfigDict(extra="forbid")

    schema_version: str = Field(..., min_length=1)
    dataset_version: str = Field(..., min_length=1)
    generated_at: date
    sources: List[SourceRecord] = Field(..., min_length=1)

    @model_validator(mode="after")
    def validate_unique_sources(self):
        source_ids = [source.source_id for source in self.sources]
        if len(source_ids) != len(set(source_ids)):
            raise ValueError("source_id values must be unique")
        return self


class EligibilityDataset(BaseModel):
    model_config = ConfigDict(extra="forbid")

    schema_version: str = Field(..., min_length=1)
    dataset_version: str = Field(..., min_length=1)
    state: Literal["Tamil Nadu"]
    generated_at: date
    source_registry: str = Field(..., min_length=1)
    status_definitions: Dict[CropEligibilityStatus, str]
    crops: List[CropEligibilityRecord] = Field(..., min_length=1)

    @model_validator(mode="after")
    def validate_dataset(self):
        crop_ids = [crop.crop_id for crop in self.crops]
        if len(crop_ids) != len(set(crop_ids)):
            raise ValueError("crop_id values must be unique")

        labels: Dict[str, str] = {}
        for crop in self.crops:
            for label in [crop.canonical_name, *crop.aliases]:
                normalized = label.strip().casefold()
                if not normalized:
                    continue
                owner = labels.get(normalized)
                if owner is not None and owner != crop.crop_id:
                    raise ValueError(
                        f"canonical names and aliases must be unique across crops: {label!r}"
                    )
                labels[normalized] = crop.crop_id

        required_statuses = {status for status in CropEligibilityStatus}
        if set(self.status_definitions) != required_statuses:
            raise ValueError("status_definitions must define every eligibility status")
        return self
