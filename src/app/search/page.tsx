import { Header } from "@/components/header";
import { SearchResults } from "./search-results";
import { airportLabel, isValidIATA } from "@/lib/airports";

type SearchParams = Promise<{
  from?: string;
  to?: string;
  month?: string;
}>;

function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m) return month;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleString("en", { month: "short", year: "numeric" });
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const from = (params.from ?? "").toUpperCase();
  const to = (params.to ?? "").toUpperCase();
  const month = params.month ?? "";

  const valid =
    isValidIATA(from) &&
    isValidIATA(to) &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(month) &&
    from !== to;

  return (
    <main id="main">
      <Header activePage="deals" />
      <div
        style={{
          maxWidth: 640,
          margin: "0 auto",
          padding: "32px 16px 80px",
          fontFamily: "var(--font-body)",
          color: "var(--color-ink)",
        }}
      >
        {!valid ? (
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>
            Missing or invalid search parameters. Use the search widget on the
            home page.
          </div>
        ) : (
          <>
            <h1
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: 24,
                letterSpacing: "-.02em",
                marginBottom: 4,
              }}
            >
              {airportLabel(from)} → {airportLabel(to)}
            </h1>
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 12,
                color: "var(--color-ffgray-500)",
                marginBottom: 20,
              }}
            >
              {monthLabel(month)}
            </div>
            <SearchResults origin={from} destination={to} month={month} />
          </>
        )}
      </div>
    </main>
  );
}
