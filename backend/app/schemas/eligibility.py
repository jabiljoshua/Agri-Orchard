"""Runtime crop eligibility response schemas."""

from typing import List, Optional

from pydantic import BaseModel, Field

from shared.schemas.crop_eligibility import CropEligibilityStatus


class CropEligibilityInfo(BaseModel):
    crop_id: str
    crop_name: str
    status: CropEligibilityStatus
    eligible: bool = Field(..., description="Whether automatic recommendation is supported for the supplied site")
    reason: str
    dataset_version: str
    evidence_level: str
    geography_scope: str
    zones: List[str] = Field(default_factory=list)
    documented_elevation_m: Optional[List[float]] = None
    restrictions: List[str] = Field(default_factory=list)
    missing_evidence: List[str] = Field(default_factory=list)
