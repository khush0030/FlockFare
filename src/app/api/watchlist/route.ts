import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { auth } from "@/lib/auth";
import { isValidIATA } from "@/lib/airports";

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const MAX_PER_USER = 10;

function normalizeMonth(m: unknown): string | null {
  if (typeof m !== "string" || !m) return null;
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : null;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: rows, error } = await db
    .from("user_watchlist")
    .select("id, origin_code, destination_code, travel_month, min_pct_off, created_at")
    .eq("user_email", session.user.email)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const items = rows ?? [];
  if (items.length === 0) return NextResponse.json({ items: [] });

  // Latest cached price per (origin, dest) — quick join in JS.
  const pairs = Array.from(
    new Set(items.map((r) => `${r.origin_code}|${r.destination_code}`))
  );

  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();

  const latestByPair = new Map<string, { price: number; fetched_at: string }>();
  await Promise.all(
    pairs.map(async (key) => {
      const [o, d] = key.split("|");
      const { data } = await db
        .from("price_history")
        .select("price_inr, fetched_at")
        .eq("origin_code", o)
        .eq("destination_code", d)
        .gte("fetched_at", ninetyDaysAgo)
        .order("price_inr", { ascending: true })
        .limit(1);
      const row = data?.[0];
      if (row) {
        latestByPair.set(key, {
          price: Number(row.price_inr),
          fetched_at: row.fetched_at as string,
        });
      }
    })
  );

  const enriched = items.map((r) => {
    const p = latestByPair.get(`${r.origin_code}|${r.destination_code}`);
    return {
      id: r.id,
      origin_code: r.origin_code,
      destination_code: r.destination_code,
      travel_month: r.travel_month,
      min_pct_off: r.min_pct_off,
      latest_price_inr: p?.price ?? null,
      latest_fetched_at: p?.fetched_at ?? null,
    };
  });

  return NextResponse.json({ items: enriched });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const email = session.user.email;

  const body = await req.json().catch(() => ({}));
  const origin = String(body.origin ?? "").toUpperCase();
  const destination = String(body.destination ?? "").toUpperCase();
  const travel_month = normalizeMonth(body.month);
  const min_pct_off =
    typeof body.min_pct_off === "number" && body.min_pct_off >= 1 && body.min_pct_off <= 100
      ? Math.floor(body.min_pct_off)
      : 40;

  if (!isValidIATA(origin) || !isValidIATA(destination)) {
    return NextResponse.json({ error: "Invalid IATA code" }, { status: 400 });
  }
  if (origin === destination) {
    return NextResponse.json({ error: "Origin and destination must differ" }, { status: 400 });
  }

  const { count, error: countErr } = await db
    .from("user_watchlist")
    .select("id", { count: "exact", head: true })
    .eq("user_email", email)
    .eq("is_active", true);
  if (countErr) {
    return NextResponse.json({ error: countErr.message }, { status: 500 });
  }
  if ((count ?? 0) >= MAX_PER_USER) {
    return NextResponse.json(
      { error: `Watchlist limit reached (${MAX_PER_USER}). Remove a route to add a new one.` },
      { status: 409 }
    );
  }

  const { data, error } = await db
    .from("user_watchlist")
    .upsert(
      {
        user_email: email,
        origin_code: origin,
        destination_code: destination,
        travel_month,
        min_pct_off,
        is_active: true,
      },
      { onConflict: "user_email,origin_code,destination_code,travel_month" }
    )
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: data?.id });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const { error } = await db
    .from("user_watchlist")
    .update({ is_active: false })
    .eq("id", id)
    .eq("user_email", session.user.email);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
