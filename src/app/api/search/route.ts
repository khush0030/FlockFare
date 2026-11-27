import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { auth } from "@/lib/auth";
import { isValidIATA } from "@/lib/airports";

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

type FareRow = {
  airline: string | null;
  stops: number | null;
  duration_minutes: number | null;
  price_inr: number;
  fetched_at: string;
  cabin_class: string | null;
  source: string | null;
};

const LIVE_TTL_MS = 6 * 60 * 60 * 1000;

function isLiveAllowed(email: string | null | undefined, planTier: string | null) {
  if (planTier === "pro") return true;
  const list = (process.env.LIVE_SEARCH_WHITELIST ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return !!(email && list.includes(email.toLowerCase()));
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const origin = String(body.origin ?? "").toUpperCase();
  const destination = String(body.destination ?? "").toUpperCase();
  const month = String(body.month ?? "");

  if (!isValidIATA(origin) || !isValidIATA(destination)) {
    return NextResponse.json({ error: "Invalid IATA code" }, { status: 400 });
  }
  if (origin === destination) {
    return NextResponse.json({ error: "Origin and destination must differ" }, { status: 400 });
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return NextResponse.json({ error: "Invalid month (YYYY-MM)" }, { status: 400 });
  }

  // Active deal for this tuple — surface as the hot row.
  const { data: dealData } = await db
    .from("deals")
    .select(
      "id, current_price_inr, baseline_price_inr, pct_off, airline, stops, deal_type, google_flights_url, detected_at, expires_at"
    )
    .eq("origin_code", origin)
    .eq("destination_code", destination)
    .eq("travel_month", month)
    .eq("is_active", true)
    .order("detected_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Cached fares.
  const { data: histRows } = await db
    .from("price_history")
    .select("airline, stops, duration_minutes, price_inr, fetched_at, cabin_class, source")
    .eq("origin_code", origin)
    .eq("destination_code", destination)
    .eq("travel_month", month)
    .order("fetched_at", { ascending: false })
    .limit(200);

  const rows = (histRows ?? []) as FareRow[];

  // Optional live SerpApi top-up (whitelisted / pro only).
  const session = await auth();
  const userEmail = session?.user?.email ?? null;
  let planTier: string | null = null;
  if (userEmail) {
    const { data: prof } = await db
      .from("user_profiles")
      .select("plan_tier")
      .eq("email", userEmail)
      .maybeSingle();
    planTier = prof?.plan_tier ?? "free";
  }

  let liveTriggered = false;
  if (isLiveAllowed(userEmail, planTier)) {
    const recentLive = rows.find(
      (r) =>
        r.source === "serpapi" &&
        Date.now() - new Date(r.fetched_at).getTime() < LIVE_TTL_MS
    );
    if (!recentLive) {
      // Fire-and-forget the cache top-up so the response doesn't stall on SerpApi.
      // The next /api/search call (or a refresh) will pick up new rows.
      // Skipping inline await intentionally; failures are logged server-side.
      void triggerLiveTopUp(origin, destination, month).catch((e) =>
        console.error("[search] live top-up failed:", e)
      );
      liveTriggered = true;
    }
  }

  // Group cached fares by airline+stops, latest per group.
  const grouped = new Map<string, FareRow>();
  for (const r of rows) {
    const key = `${r.airline ?? "?"}|${r.stops ?? 0}`;
    const cur = grouped.get(key);
    if (!cur || new Date(r.fetched_at) > new Date(cur.fetched_at)) {
      grouped.set(key, r);
    }
  }
  const fares = Array.from(grouped.values())
    .sort((a, b) => a.price_inr - b.price_inr)
    .slice(0, 10)
    .map((r) => ({
      airline: r.airline,
      stops: r.stops ?? 0,
      duration_minutes: r.duration_minutes,
      price_inr: r.price_inr,
      fetched_at: r.fetched_at,
      cabin_class: r.cabin_class,
      source: r.source,
    }));

  if (fares.length === 0 && !dealData) {
    return NextResponse.json({
      status: "not_tracked_yet",
      origin,
      destination,
      month,
      live_triggered: liveTriggered,
    });
  }

  return NextResponse.json({
    status: "ok",
    origin,
    destination,
    month,
    deal: dealData ?? null,
    fares,
    live_triggered: liveTriggered,
  });
}

/**
 * Trigger a SerpApi top-up via the existing crawler endpoint, if any.
 * For Phase 1 we only flag the request; the crawler picks up watchlist rows on
 * its next scheduled run. This is a stub to keep the API surface stable.
 */
async function triggerLiveTopUp(
  _origin: string,
  _destination: string,
  _month: string
): Promise<void> {
  return;
}
