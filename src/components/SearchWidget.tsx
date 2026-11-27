"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DOMESTIC_AIRPORTS, isValidIATA } from "@/lib/airports";

const ink = "var(--color-ink)";
const cream = "var(--color-cream)";
const g200 = "var(--color-ffgray-200)";
const g500 = "var(--color-ffgray-500)";

function defaultMonth(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function SearchWidget() {
  const router = useRouter();
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [month, setMonth] = useState(defaultMonth());
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const o = origin.trim().toUpperCase();
    const d = destination.trim().toUpperCase();
    if (!isValidIATA(o) || !isValidIATA(d)) {
      setError("Pick a valid airport code from the list.");
      return;
    }
    if (o === d) {
      setError("Origin and destination must differ.");
      return;
    }
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      setError("Pick a travel month.");
      return;
    }
    setError("");
    router.push(`/search?from=${o}&to=${d}&month=${month}`);
  }

  return (
    <form
      onSubmit={submit}
      style={{
        maxWidth: 640,
        margin: "0 auto",
        background: cream,
        border: `1px solid ${g200}`,
        borderRadius: 12,
        padding: 20,
        display: "grid",
        gap: 12,
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 8,
        }}
      >
        <input
          list="ff-airports"
          placeholder="From (e.g. BOM)"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          style={inputStyle}
        />
        <input
          list="ff-airports"
          placeholder="To (e.g. DEL)"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          style={inputStyle}
        />
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          style={inputStyle}
        />
      </div>

      <datalist id="ff-airports">
        {DOMESTIC_AIRPORTS.map((a) => (
          <option key={a.code} value={a.code}>
            {a.code} — {a.city}
          </option>
        ))}
      </datalist>

      <button
        type="submit"
        style={{
          background: ink,
          color: cream,
          padding: "12px 16px",
          borderRadius: 8,
          border: "none",
          fontWeight: 700,
          cursor: "pointer",
          fontFamily: "var(--font-display)",
        }}
      >
        Search fares
      </button>

      {error && (
        <div style={{ color: "#b00", fontSize: 13, fontFamily: "var(--font-mono)" }}>
          {error}
        </div>
      )}
      <div style={{ color: g500, fontSize: 12, fontFamily: "var(--font-mono)" }}>
        Cached fares from our crawler. Adds the route to the next crawl if we are not tracking it yet.
      </div>
    </form>
  );
}

const inputStyle: React.CSSProperties = {
  border: `1px solid ${g200}`,
  borderRadius: 8,
  padding: "10px 12px",
  fontSize: 14,
  fontFamily: "var(--font-body)",
  background: "#fff",
  color: ink,
  width: "100%",
};
