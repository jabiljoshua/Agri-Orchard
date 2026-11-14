"""Tamil Nadu location constants, normalization, and dataset guards.

The application currently supports Tamil Nadu only. These helpers are shared by
runtime services, API validation, and ETL filtering so state/district checks stay
consistent.
"""

import re
from typing import Optional

TAMIL_NADU_STATE = "Tamil Nadu"

TAMIL_NADU_STATE_ALIASES = {
    "tamil nadu",
    "tamilnadu",
    "tamil-nadu",
    "tamil nadu state",
    "tn",
    "t.n.",
    "t.n",
}

TAMIL_NADU_DISTRICTS = (
    "Ariyalur",
    "Chengalpattu",
    "Chennai",
    "Coimbatore",
    "Cuddalore",
    "Dharmapuri",
    "Dindigul",
    "Erode",
    "Kallakurichi",
    "Kanchipuram",
    "Kanyakumari",
    "Karur",
    "Krishnagiri",
    "Madurai",
    "Mayiladuthurai",
    "Nagapattinam",
    "Namakkal",
    "Nilgiris",
    "Perambalur",
    "Pudukkottai",
    "Ramanathapuram",
    "Ranipet",
    "Salem",
    "Sivaganga",
    "Tenkasi",
    "Thanjavur",
    "Theni",
    "Thoothukudi",
    "Tiruchirappalli",
    "Tirunelveli",
    "Tirupathur",
    "Tiruppur",
    "Tiruvallur",
    "Tiruvannamalai",
    "Tiruvarur",
    "Vellore",
    "Viluppuram",
    "Virudhunagar",
)

_TAMIL_NADU_DISTRICT_LOOKUP = {
    district.lower(): district for district in TAMIL_NADU_DISTRICTS
}

TAMIL_NADU_DISTRICT_ALIASES = {
    "chengalpattu": "Chengalpattu",
    "chingleput": "Chengalpattu",
    "chinglepet": "Chengalpattu",
    "madras": "Chennai",
    "chennai": "Chennai",
    "kovai": "Coimbatore",
    "coimbatore": "Coimbatore",
    "kancheepuram": "Kanchipuram",
    "kanchipuram": "Kanchipuram",
    "kanniyakumari": "Kanyakumari",
    "kanyakumari": "Kanyakumari",
    "kumari": "Kanyakumari",
    "the nilgiris": "Nilgiris",
    "nilgiri": "Nilgiris",
    "nilgiris": "Nilgiris",
    "ooty": "Nilgiris",
    "udhagamandalam": "Nilgiris",
    "mayuram": "Mayiladuthurai",
    "mayiladuthurai": "Mayiladuthurai",
    "nagappattinam": "Nagapattinam",
    "nagapattinam": "Nagapattinam",
    "pudukottai": "Pudukkottai",
    "pudukkottai": "Pudukkottai",
    "ramnad": "Ramanathapuram",
    "ramanathapuram": "Ramanathapuram",
    "sivagangai": "Sivaganga",
    "sivaganga": "Sivaganga",
    "tanjore": "Thanjavur",
    "thanjavur": "Thanjavur",
    "tuticorin": "Thoothukudi",
    "thoothukudi": "Thoothukudi",
    "trichy": "Tiruchirappalli",
    "tiruchy": "Tiruchirappalli",
    "tiruchinapalli": "Tiruchirappalli",
    "trichinopoly": "Tiruchirappalli",
    "tiruchirappalli": "Tiruchirappalli",
    "tirunelveli": "Tirunelveli",
    "tirupathur": "Tirupathur",
    "tirupur": "Tiruppur",
    "tiruppur": "Tiruppur",
    "thiruvallur": "Tiruvallur",
    "tiruvallur": "Tiruvallur",
    "thiruvannamalai": "Tiruvannamalai",
    "tiruvannamalai": "Tiruvannamalai",
    "thiruvarur": "Tiruvarur",
    "tiruvarur": "Tiruvarur",
    "villupuram": "Viluppuram",
    "vizhuppuram": "Viluppuram",
    "viluppuram": "Viluppuram",
}

TAMIL_NADU_LAT_BOUNDS = (8.0, 13.6)
TAMIL_NADU_LON_BOUNDS = (76.2, 80.5)

_TN_DISTRICT_SET = set(TAMIL_NADU_DISTRICTS)


def _clean_text(value) -> Optional[str]:
    if value is None:
        return None
    text = str(value).strip()
    if not text or text.lower() in {"nan", "none", "null", "na", "n/a", "<na>"}:
        return None
    return re.sub(r"\s+", " ", text)


def normalize_state(value) -> Optional[str]:
    """Return ``Tamil Nadu`` for recognised variants, otherwise the cleaned value."""
    text = _clean_text(value)
    if text is None:
        return None

    key = text.lower().replace("_", " ").replace("-", " ")
    key = re.sub(r"[.]", "", key)
    key = re.sub(r"\s+", " ", key).strip()
    if key in {"tn", "t n"} or text.lower() in TAMIL_NADU_STATE_ALIASES:
        return TAMIL_NADU_STATE
    return text


def is_tamil_nadu_state(value) -> bool:
    return normalize_state(value) == TAMIL_NADU_STATE


def canonical_district(value) -> Optional[str]:
    """Return the canonical Tamil Nadu district name when it can be resolved."""
    text = _clean_text(value)
    if text is None:
        return None

    key = text.lower().replace("&", "and")
    key = re.sub(r"[_.-]", " ", key)
    key = re.sub(r"\s+", " ", key).strip()
    return TAMIL_NADU_DISTRICT_ALIASES.get(
        key, _TAMIL_NADU_DISTRICT_LOOKUP.get(key, text)
    )


def is_tamil_nadu_district(value) -> bool:
    return canonical_district(value) in _TN_DISTRICT_SET


def validate_tamil_nadu_location(
    state, district=None, *, require_district: bool = False
) -> tuple[str, Optional[str]]:
    """Validate and normalize a Tamil Nadu state/district pair.

    Raises ``ValueError`` when the state is missing/unsupported or when a
    district is present but not recognised as a Tamil Nadu district.
    """
    normalized_state = normalize_state(state)
    if normalized_state != TAMIL_NADU_STATE:
        raise ValueError("Only Tamil Nadu locations are supported")

    normalized_district = canonical_district(district)
    if normalized_district is None:
        if require_district:
            raise ValueError("A Tamil Nadu district is required")
        return normalized_state, None

    if normalized_district not in _TN_DISTRICT_SET:
        raise ValueError(f"'{district}' is not a recognised Tamil Nadu district")

    return normalized_state, normalized_district


def is_in_tamil_nadu_bounds(lat, lon) -> bool:
    """Rough bounding-box check used for coordinate-only endpoints."""
    try:
        lat_f = float(lat)
        lon_f = float(lon)
    except (TypeError, ValueError):
        return False

    return (
        TAMIL_NADU_LAT_BOUNDS[0] <= lat_f <= TAMIL_NADU_LAT_BOUNDS[1]
        and TAMIL_NADU_LON_BOUNDS[0] <= lon_f <= TAMIL_NADU_LON_BOUNDS[1]
    )


def filter_tamil_nadu_rows(
    frame,
    *,
    state_col: str = "state",
    district_col: Optional[str] = None,
    copy: bool = True,
):
    """Filter a pandas DataFrame to Tamil Nadu rows and normalize location text."""
    if state_col not in frame.columns:
        raise KeyError(f"Missing state column: {state_col}")

    filtered = frame[frame[state_col].map(is_tamil_nadu_state)]
    if copy:
        filtered = filtered.copy()

    filtered[state_col] = TAMIL_NADU_STATE
    if district_col and district_col in filtered.columns:
        filtered[district_col] = filtered[district_col].map(
            lambda value: canonical_district(value) or value
        )

    return filtered
