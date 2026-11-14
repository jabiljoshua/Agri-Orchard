"""Market intelligence service — provides crop market insights for a location.

Uses mock data for Indian agricultural markets. Replace with real
mandi price APIs or commodity market data for production use.
"""

import math
from typing import Optional

from shared.config.crop_data import CROPS
from shared.config.tamil_nadu import TAMIL_NADU_STATE


def get_market_summary(
    lat: float,
    lon: float,
    crop_ids: Optional[list] = None,
) -> dict:
    """Get market intelligence for crops relevant to a location.

    Returns market name, demand levels, price ranges, and trends.
    """
    if crop_ids is None:
        crop_ids = list(CROPS.keys())[:12]

    crops = []
    top_recommended = []

    for crop_id in crop_ids:
        if crop_id not in CROPS:
            continue
        crop = CROPS[crop_id]
        price = crop["market_price_per_quintal"]
        low = round(price * 0.85 / 100) * 100
        high = round(price * 1.15 / 100) * 100

        demand = crop["market_demand"]
        trend = "up" if demand == "high" else "stable"

        crops.append({
            "crop": crop["name"],
            "category": crop["category"],
            "demand": demand,
            "price_range": f"{low}-{high}/quintal",
            "trend": trend,
            "market_price_per_quintal": price,
        })

        if crop["market_demand"] == "high":
            top_recommended.append(crop["name"])

    market_name = _get_nearest_mandi(lat, lon)

    return {
        "location": {
            "lat": lat,
            "lon": lon,
            "village": None,
            "district": None,
            "state": TAMIL_NADU_STATE,
            "pincode": None,
        },
        "market": market_name,
        "crops": crops,
        "top_recommended": top_recommended[:5],
    }


def _get_nearest_mandi(lat: float, lon: float) -> str:
    """Determine the nearest Tamil Nadu mandi based on coordinates."""
    mandis = [
        (13.0827, 80.2707, "Chennai Koyambedu"),
        (11.0168, 76.9558, "Coimbatore Market"),
        (9.9252, 78.1198, "Madurai Market"),
        (11.6643, 78.1460, "Salem Market"),
        (10.7905, 78.7047, "Tiruchirappalli Market"),
        (11.3410, 77.7172, "Erode Market"),
        (8.7139, 77.7567, "Tirunelveli Market"),
        (8.7642, 78.1348, "Thoothukudi Market"),
        (10.7870, 79.1378, "Thanjavur Market"),
        (9.8475, 78.4836, "Sivaganga Market"),
    ]
    best = mandis[0]
    best_dist = float("inf")
    for m_lat, m_lon, name in mandis:
        dist = math.sqrt((lat - m_lat) ** 2 + (lon - m_lon) ** 2)
        if dist < best_dist:
            best_dist = dist
            best = (m_lat, m_lon, name)
    return best[2]
