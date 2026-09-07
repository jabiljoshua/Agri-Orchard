"""User model helpers — build and serialize MongoDB user documents."""

from datetime import datetime, timezone
from typing import Optional


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_user_doc(
    name: str,
    email: str,
    password_hash: str,
    role: str = "Farmer",
    phone: Optional[str] = None,
    village: Optional[str] = None,
    district: Optional[str] = None,
    state: Optional[str] = None,
    language: str = "en",
) -> dict:
    """Build a fresh user document for insertion into MongoDB."""
    return {
        "name": name,
        "email": email,
        "password_hash": password_hash,
        "role": role,
        "phone": phone,
        "village": village,
        "district": district,
        "state": state,
        "language": language,
        "created_at": now_iso(),
    }


def doc_to_out(doc: dict) -> dict:
    """Serialize a user document into a safe public shape (no hash)."""
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "email": doc["email"],
        "role": doc.get("role", "Farmer"),
        "phone": doc.get("phone"),
        "village": doc.get("village"),
        "district": doc.get("district"),
        "state": doc.get("state"),
        "language": doc.get("language", "en"),
        "created_at": doc.get("created_at"),
    }
