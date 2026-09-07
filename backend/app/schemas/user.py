"""Pydantic schemas for user registration, login, and profile output."""

import re
from typing import Optional, List, Literal

from pydantic import BaseModel, EmailStr, Field, field_validator


class UserCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    phone: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    role: str = Field(default="Farmer", pattern="^(Farmer|Admin)$")

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Name must be at least 2 characters")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        digits = re.sub(r"[\s\-()]+", "", v)
        if not digits.isdigit() or not (10 <= len(digits) <= 15):
            raise ValueError("Phone must contain 10-15 digits")
        return digits


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str = "Farmer"
    phone: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    language: str = "en"
    created_at: Optional[str] = None


class PreferencesUpdate(BaseModel):
    language: Literal["en", "ta"] = "en"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserListResponse(BaseModel):
    count: int
    users: List[UserOut]
