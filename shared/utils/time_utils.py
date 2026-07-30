"""Timestamp parsing and timezone utility functions."""

from datetime import datetime, timezone


def parse_iso8601(ts_string: str) -> datetime:
    """Parse ISO8601 timestamp string to timezone-aware datetime.

    Handles formats with and without timezone info.
    Assumes UTC if no timezone is provided.
    """
    if not ts_string:
        return datetime.now(timezone.utc)

    try:
        if ts_string.endswith("Z"):
            ts_string = ts_string[:-1] + "+00:00"
        dt = datetime.fromisoformat(ts_string)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except (ValueError, AttributeError):
        return datetime.now(timezone.utc)


def utc_now() -> datetime:
    """Get current UTC time."""
    return datetime.now(timezone.utc)


def format_duration(seconds: float) -> str:
    """Format seconds into human-readable duration string."""
    if seconds < 60:
        return f"{seconds:.0f}s"
    elif seconds < 3600:
        return f"{seconds / 60:.1f}m"
    elif seconds < 86400:
        return f"{seconds / 3600:.1f}h"
    else:
        return f"{seconds / 86400:.1f}d"
