"use client";

import { useEffect, useState } from "react";

type Fare = {
  airline: string | null;
  stops: number;
  duration_minutes: number | null;
  price_inr: number;
  fetched_at: string;
  cabin_class: string | null;
  source: string | null;
};

type Deal = {
  id: string;
  current_price_inr: number;
  baseline_price_inr: number;
  pct_off: number;
  airline: string | null;
  stops: number;
  deal_type: string;
  google_flights_url: string;
  detected_at: string;
};

type SearchResponse =
  | { status: "ok"; deal: Deal | null; fares: Fare[]; live_triggered?: boolean }
  | { status: "not_tracked_yet"; live_triggered?: boolean }
  | { error: string };

const ink = "var(--color-ink)";
const cream = "var(--color-cream)";
const g200 = "var(--color-ffgray-200)";
const g500 = "var(--color-ffgray-500)";
const accent = "#0066ff";

function fmtPrice(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

function timeAgo(iso: string): string {
  const mins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function fmtDuration(mins: number | null): string {
  if (!mins) return "—";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

function gflightsUrl(o: string, d: string, month: string) {
  const [y, mo] = month.split("-");
  const date = `${y}-${mo}-15`;
  return `https://www.google.com/travel/flights?q=Flights%20to%20${d}%20from%20${o}%20on%20${date}`;
}

export function SearchResults({
  origin,
  destination,
  month,
}: {
  origin: string;
  destination: string;
  month: string;
}) {
  const [data, setData] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [addMsg, setAddMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      try {
        const res = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ origin, destination, month }),
        });
        const json = (await res.json()) as SearchResponse;
        if (!cancelled) setData(json);
      } catch {
        if (!cancelled) setData({ error: "Network error" });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [origin, destination, month]);

  async function addToWatchlist() {
    setAdding(true);
    setAddMsg("");
    try {
      const res = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin, destination, month }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAddMsg(json.error ?? "Failed to add.");
      } else {
        setAddMsg("Added. We will alert you when it drops.");
      }
    } catch {
      setAddMsg("Network error.");
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: g500 }}>Loading…</div>;
  }

  if (!data || "error" in data) {
    return (
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "#b00" }}>
        Couldn&apos;t load results.
      </div>
    );
  }

  if (data.status === "not_tracked_yet") {
    return (
      <div style={{ display: "grid", gap: 16 }}>
        <p style={{ fontSize: 14, lineHeight: 1.5 }}>
          We&apos;re not tracking this route yet. Add it to your watchlist and we&apos;ll
          start in the next crawl.
        </p>
        <button onClick={addToWatchlist} disabled={adding} style={primaryBtn}>
          {adding ? "Adding…" : "Add to watchlist"}
        </button>
        {addMsg && <div style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>{addMsg}</div>}
      </div>
    );
  }

  const { deal, fares } = data;
  const lastFetched = fares[0]?.fetched_at;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {lastFetched && (
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: g500 }}>
          Last updated {timeAgo(lastFetched)}
        </div>
      )}

      {deal && (
        <div
          style={{
            border: `2px solid ${accent}`,
            borderRadius: 10,
            padding: 14,
            background: cream,
            display: "grid",
            gap: 4,
          }}
        >
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".12em", color: accent }}>
            HOT DEAL · −{deal.pct_off}%
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontWeight: 700 }}>
              {deal.airline ?? "—"} · {deal.stops === 0 ? "Direct" : `${deal.stops} stop`}
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 20 }}>
              {fmtPrice(deal.current_price_inr)}
            </div>
          </div>
          <a
            href={deal.google_flights_url}
            target="_blank"
            rel="noreferrer"
            style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: accent }}
          >
            Book on Google Flights →
          </a>
        </div>
      )}

      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 1, background: g200, border: `1px solid ${g200}`, borderRadius: 10, overflow: "hidden" }}>
        {fares.map((f, i) => (
          <li
            key={`${f.airline}-${f.stops}-${i}`}
            style={{
              background: "#fff",
              padding: "12px 14px",
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: 4,
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontWeight: 600 }}>{f.airline ?? "—"}</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: g500 }}>
                {f.stops === 0 ? "Direct" : `${f.stops} stop`} · {fmtDuration(f.duration_minutes)} ·{" "}
                {timeAgo(f.fetched_at)}
              </div>
            </div>
            <div style={{ display: "grid", justifyItems: "end", gap: 2 }}>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 16 }}>
                {fmtPrice(f.price_inr)}
              </div>
              <a
                href={gflightsUrl(origin, destination, month)}
                target="_blank"
                rel="noreferrer"
                style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: accent }}
              >
                Book →
              </a>
            </div>
          </li>
        ))}
      </ul>

      <div style={{ display: "grid", gap: 8 }}>
        <button onClick={addToWatchlist} disabled={adding} style={primaryBtn}>
          {adding ? "Adding…" : "Alert me if this drops"}
        </button>
        {addMsg && <div style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>{addMsg}</div>}
      </div>
    </div>
  );
}

const primaryBtn: React.CSSProperties = {
  background: ink,
  color: cream,
  padding: "12px 16px",
  borderRadius: 8,
  border: "none",
  fontWeight: 700,
  fontFamily: "var(--font-display)",
  fontSize: 14,
  cursor: "pointer",
};
