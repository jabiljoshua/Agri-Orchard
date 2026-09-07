"""MongoDB connection and collection accessors for AgriOrchard AI."""

from pymongo import MongoClient, ASCENDING
from pymongo.database import Database

from .config import settings

_client: MongoClient | None = None
_db: Database | None = None


def _ensure_indexes(db: Database) -> None:
    """Create required indexes on startup (idempotent)."""
    db["users"].create_index([("email", ASCENDING)], unique=True)
    db["farm_profiles"].create_index([("owner_id", ASCENDING), ("farm_id", ASCENDING)], unique=True)
    db["user_dashboards"].create_index([("owner_id", ASCENDING)], unique=True)


def get_database() -> Database:
    """Return a shared MongoDB database handle, creating it lazily."""
    global _client, _db
    if _client is None:
        _client = MongoClient(settings.MONGODB_URL)
        _db = _client[settings.MONGODB_DB]
        _ensure_indexes(_db)
    return _db


def users_collection():
    return get_database()["users"]


def farm_profiles_collection():
    return get_database()["farm_profiles"]


def dashboards_collection():
    return get_database()["user_dashboards"]


def close_connection() -> None:
    """Close the shared Mongo client (used on shutdown)."""
    global _client, _db
    if _client is not None:
        _client.close()
        _client = None
        _db = None
