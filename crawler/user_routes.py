"""User-watched routes — fetch fares for rows in public.user_watchlist.

Phase 1: same SerpApi cheapest-one-way fetch as baseline_routes, but driven by
user-added routes. Writes price_history rows. Computes per-user threshold and
sends a direct email if the user's min_pct_off is hit (cooldown 24h via
deals.detected_at on the standard 40% feed; per-user emails are best-effort).
"""

from __future__ import annotations

import logging
from collections import defaultdict
from datetime import date, timedelta

from db import get_client
from serpapi_source import fetch_cheapest_oneway
from notify import send_email_deal

logger = logging.getLogger(__name__)

DAYS_AHEAD = 60
CABIN = "economy"
MAX_STOPS = 1


def _travel_month(d: date) -> str:
    return f"{d.year}-{d.month:02d}"


def load_user_watchlist() -> list[dict]:
    """Return active rows from user_watchlist."""
    client = get_client()
    resp = (
        client.table("user_watchlist")
        .select("user_email, origin_code, destination_code, travel_month, min_pct_off")
        .eq("is_active", True)
        .execute()
    )
    return resp.data or []


def _baseline_median(client, origin: str, dest: str, month: str, days: int = 90) -> float | None:
    cutoff = (date.today() - timedelta(days=days)).isoformat()
    resp = (
        client.table("price_history")
        .select("price_inr")
        .eq("origin_code", origin)
        .eq("destination_code", dest)
        .eq("travel_month", month)
        .gte("fetched_at", cutoff)
        .order("price_inr")
        .execute()
    )
    prices = [row["price_inr"] for row in (resp.data or [])]
    if len(prices) < 3:
        return None
    n = len(prices)
    mid = n // 2
    return (prices[mid - 1] + prices[mid]) / 2 if n % 2 == 0 else prices[mid]


def crawl_user_routes(dry_run: bool = False) -> int:
    """Fetch one cheapest fare per (origin, dest, month) needed by user_watchlist.
    Returns rows written. Emails users whose min_pct_off threshold is met."""
    rows = load_user_watchlist()
    if not rows:
        logger.info("  No user_watchlist rows.")
        return 0

    client = get_client()
    today = date.today()
    depart_default = today + timedelta(days=DAYS_AHEAD)

    # (origin, dest, month) → list of subscribers + min_pct_off
    bucket: dict[tuple[str, str, str], list[dict]] = defaultdict(list)
    for row in rows:
        origin = row["origin_code"]
        dest = row["destination_code"]
        if row.get("travel_month"):
            bucket[(origin, dest, row["travel_month"])].append(row)
        else:
            bucket[(origin, dest, _travel_month(depart_default))].append(row)

    written = 0
    for (origin, dest, month), subs in bucket.items():
        depart_iso = f"{month}-15"
        try:
            fare = fetch_cheapest_oneway(
                origin=origin,
                destination=dest,
                departure_date=depart_iso,
                cabin=CABIN,
                max_stops=MAX_STOPS,
            )
        except Exception as e:
            logger.error(f"  user {origin}->{dest} {month} fetch failed: {e}")
            continue
        if fare is None:
            logger.debug(f"  user {origin}->{dest} {month}: no fare")
            continue

        logger.info(
            f"  user {origin}->{dest} {month}: ₹{fare.price_inr:,} "
            f"({fare.airline}, {fare.stops} stops, {len(subs)} subscriber(s))"
        )

        if dry_run:
            continue

        client.table("price_history").insert({
            "origin_code": origin,
            "destination_code": dest,
            "travel_month": month,
            "price_inr": fare.price_inr,
            "airline": fare.airline,
            "stops": fare.stops,
            "cabin_class": CABIN,
            "duration_minutes": fare.duration_minutes,
            "source": "serpapi",
        }).execute()
        written += 1

        # Per-user threshold check.
        baseline = _baseline_median(client, origin, dest, month)
        if baseline is None or baseline <= 0:
            continue
        pct_off = int(round((1 - fare.price_inr / baseline) * 100))
        if pct_off <= 0:
            continue

        triggered = [s for s in subs if pct_off >= int(s["min_pct_off"])]
        if not triggered:
            continue

        gflights_url = (
            f"https://www.google.com/travel/flights?q="
            f"Flights%20to%20{dest}%20from%20{origin}%20on%20{depart_iso}"
        )
        deal_payload = {
            "origin_code": origin,
            "destination_code": dest,
            "travel_month": month,
            "current_price_inr": fare.price_inr,
            "baseline_price_inr": int(baseline),
            "pct_off": pct_off,
            "airline": fare.airline,
            "stops": fare.stops,
            "cabin_class": CABIN,
            "deal_type": "common" if pct_off < 60 else ("rare" if pct_off < 70 else "unique"),
            "google_flights_url": gflights_url,
            "origin_city": origin,
            "dest_city": dest,
        }
        emails = sorted({s["user_email"] for s in triggered})
        try:
            send_email_deal(deal_payload, emails)
        except Exception as e:
            logger.warning(f"  user-alert email failed for {emails}: {e}")

    return written
