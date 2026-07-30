"""Market intelligence service — provides crop market insights for a location.

Uses mock data for Indian agricultural markets. Replace with real
mandi price APIs or commodity market data for production use.
"""

import math
from typing import Optional
from shared.config.crop_data import CROPS, CATEGORY_META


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
        "location": {"lat": lat, "lon": lon, "village": None, "district": None, "state": None, "pincode": None},
        "market": market_name,
        "crops": crops,
        "top_recommended": top_recommended[:5],
    }


def _get_nearest_mandi(lat: float, lon: float) -> str:
    """Determine nearest mandi based on coordinates."""
    mandis = [
        (28.6139, 77.2090, "Delhi Mandi"),
        (19.0760, 72.8777, "Mumbai APMC"),
        (13.0827, 80.2707, "Chennai Koyambedu"),
        (22.5726, 88.3639, "Kolkata Market"),
        (17.3850, 78.4867, "Hyderabad Rythu Bazaar"),
        (12.9716, 77.5946, "Bengaluru Mandi"),
        (26.9124, 75.7873, "Jaipur Mandi"),
        (23.0225, 72.5714, "Ahmedabad APMC"),
    ]
    best = mandis[0]
    best_dist = float("inf")
    for m_lat, m_lon, name in mandis:
        dist = math.sqrt((lat - m_lat) ** 2 + (lon - m_lon) ** 2)
        if dist < best_dist:
            best_dist = dist
            best = (m_lat, m_lon, name)
    return best[2]
