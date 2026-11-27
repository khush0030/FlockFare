# FlockFare — Zomunk × Skyscanner Hybrid (Phase 1 Plan)

> Goal: keep the curated deal feed as the hero, add an "any route" search and user-owned watchlist, and leave scaffolding for a future Pro tier without charging anyone yet. **Keep the UI simple** — plain inputs, plain lists, no decoration on the new surfaces.

## Decisions locked in

| Question | Answer |
|---|---|
| Product tilt | Deals-first, search as a power tool |
| Live pricing | Tiered — cached for free, live SerpApi for `plan_tier='pro'` (flag only, nobody is Pro yet) |
| Phase-1 scope | (a) Search form + results grid for any route, (b) user-added route watchlist |
| Audience / monetization | Friends & family only, no payments, no affiliate |
| Deferred | Flex-date calendar, hotels, advanced filters (airline/stops/cabin), admin panel, Stripe |

## UI principle for this phase

The existing homepage and deal feed are visually rich (hero, testimonials, color-coded deal cards). **Do not repeat that style on the new surfaces.** For the search bar, results page, and watchlist UI:

- One-column layouts, max ~640px wide.
- Plain shadcn `Input` + `Button` — no gradients, no pill buttons, no emoji accents.
- Results as a simple list (one row per flight): `Airline · Stops · Duration · Price · [Book]`.
- Monochrome except for one accent color on the primary CTA.
- No empty-state illustrations — plain text.
- Reuse existing typography tokens (Bricolage/DM Sans); drop the lime/coral/violet palette on these pages.

If the homepage feels too marketing-heavy once the search lives next to it, we trim the homepage too — but that's a follow-up, not Phase 1.

---

## Phase 1 — implementation steps

### Step 1. Database migration — `user_watchlist`

File: `supabase/migrations/00X_user_watchlist.sql`

```sql
create table user_watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references user_profiles(id) on delete cascade,
  origin_code text not null,
  destination_code text not null,
  travel_month text,                        -- 'YYYY-MM', nullable = any month in horizon
  min_pct_off int not null default 40,      -- per-route threshold
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, origin_code, destination_code, travel_month)
);

create index user_watchlist_active_idx
  on user_watchlist (is_active, origin_code, destination_code, travel_month);

-- RLS
alter table user_watchlist enable row level security;

create policy "users read their own watchlist"
  on user_watchlist for select
  using (auth.uid() = user_id);

create policy "users insert their own watchlist"
  on user_watchlist for insert
  with check (auth.uid() = user_id);

create policy "users update their own watchlist"
  on user_watchlist for update
  using (auth.uid() = user_id);

create policy "users delete their own watchlist"
  on user_watchlist for delete
  using (auth.uid() = user_id);
```

Apply hard cap in API layer, not DB: **max 10 active watched routes per user** for now.

### Step 2. Crawler — union static config with user watchlist

Files: `crawler/config.py`, `crawler/multi_city.py` (and/or `crawler/run.py`)

- Add a helper `load_user_watchlist()` in `crawler/db.py` that selects distinct `(origin_code, destination_code, travel_month)` from `user_watchlist` where `is_active = true`, exploding `travel_month IS NULL` into the 6-month horizon.
- In the crawl entrypoint, build the route set as `STATIC_ROUTES ∪ USER_ROUTES` with dedup on the triple key.
- Detection threshold stays at 40% for the deal feed. For user-added routes with a custom `min_pct_off`, still insert into `deals` at the 40% threshold (so the deal feed stays high-signal), but separately evaluate the user's personal threshold and push them a direct alert when their route crosses it (even if < 40%). Reuse `notify.py` with a recipient override.
- Log route counts at start of each run so we can watch the cost/rate-limit envelope.

### Step 3. Search API — `/api/search`

File: `src/app/api/search/route.ts`

POST body:
```ts
{ origin: string; destination: string; month: string; /* 'YYYY-MM' */ cabin?: 'economy' | 'premium_economy' | 'business' }
```

Logic:
1. Look up the active `deals` row for `(origin, destination, month)` — if present, return it prominently flagged as "hot deal".
2. Query `price_history` for the same tuple, group by `airline + stops`, take most recent `fetched_at` per group, return top 10 sorted by price ascending. Include `fetched_at` so UI can show "last checked Xh ago".
3. If zero rows: return `{ status: 'not_tracked_yet' }`. Client will prompt user to add to watchlist.
4. **Live SerpApi path** (gated): if the authenticated user's `plan_tier === 'pro'` OR their email is in `LIVE_SEARCH_WHITELIST` env var, fire a SerpApi call, write results into `price_history` with `source='serpapi'`, then return them. Cache TTL = 6 hours (skip live call if a `source='serpapi'` row exists within 6h for the tuple).

### Step 4. Watchlist API — `/api/watchlist`

File: `src/app/api/watchlist/route.ts`

- `GET` → list the user's active watched routes, joined with the latest cached price per route.
- `POST { origin, destination, month?, min_pct_off? }` → insert. Reject if user already has 10 active rows. Normalize IATA codes to uppercase.
- `DELETE ?id=...` → soft-delete (set `is_active = false`).

### Step 5. Frontend — search widget (simple)

File: `src/components/SearchWidget.tsx`

- Three inputs in a row (mobile: stacked): Origin (IATA, autocomplete from `origins` + `destinations`), Destination (same), Month (native `<input type="month">`).
- One primary button: **Search**. No "passengers", no cabin class in Phase 1 (defer).
- Mount on `/` (between deal carousel and how-it-works) and at the top of `/deals`.
- On submit → navigate to `/search?from=BOM&to=LIS&month=2026-08`.

### Step 6. Frontend — `/search` results page

File: `src/app/search/page.tsx`

- Header: `BOM → LIS · Aug 2026` plus a small "Last updated Xh ago" badge.
- If an active deal exists: one highlighted row at top (still plain, just a thin accent border).
- Below: plain list of cached fares. Columns on desktop / stacked on mobile: Airline, Stops, Duration, Price, "Book on Google Flights".
- Below the list: a single button — **Alert me if this drops** → calls `/api/watchlist` POST, confirms inline, done.
- "Not tracked yet" state: single paragraph — "We're not tracking this route yet. Add it to your watchlist and we'll start in the next crawl." + button.

### Step 7. Frontend — "My routes" on `/profile`

File: `src/app/profile/page.tsx` (extend)

- New section titled "Watched routes" above or below the existing saved-deals/trips sections.
- Plain rows: `BOM → LIS · Aug 2026 · ₹54,200 · baseline ₹71,000 · −24% · Remove`.
- No edit UI for threshold in Phase 1 — default 40% is fine; add editing later if anyone asks.

### Step 8. Pro-tier flag (scaffolding only)

- Add env var `LIVE_SEARCH_WHITELIST=admin@oltaflock.ai,other@email` read in the search API.
- No UI changes. `plan_tier` column already exists; nobody is Pro yet.
- When we eventually flip monetization on, the paywall is: set `plan_tier = 'pro'` after Stripe webhook. No code changes needed in the search path.

### Step 9. Verification

- Unit-ish: run the crawler locally with `--dry-run` after Step 2, confirm route list includes a fake user_watchlist row.
- Integration: seed one `user_watchlist` row manually in Supabase, trigger the GitHub Action, confirm `price_history` gets populated for that route.
- E2E: from the UI — search a never-seen route → "not tracked" → add to watchlist → next crawl run populates it → re-search returns results.
- Alerts: drop a test row in `price_history` below the user's `min_pct_off`, run detector, confirm the user receives the per-route alert.

---

## Open questions (answer before Step 2)

1. **Per-route threshold default** — keep 40% uniform, or let users set their own from the start? Current plan assumes configurable with 40% default (DB column exists, no UI for editing in Phase 1).
2. **Watchlist cap** — 10 active routes per user OK? Too low / too high?
3. **"Not tracked yet" fallback** — current plan is: add to watchlist, tell user to come back after next crawl. Alternative: fire a one-shot live SerpApi call for whitelisted users only. Cleaner UX for you specifically while testing; adds code path. Pick one.

---

## Out of scope (explicitly deferred)

- Flex-date calendar ("cheapest day to fly" grid) — revisit once user watchlist grows the corpus.
- Hotel crawler / hotel search UI.
- Filter sidebar (airline, stops, cabin, departure time).
- Direct airline / OTA deep links beyond Google Flights.
- Stripe/Razorpay checkout, Pro paywall UX.
- Admin panel for adding static airports.
- Homepage simplification pass (revisit after search is live).

---

## Order of execution (estimated effort)

1. `user_watchlist` migration — **0.5h**
2. Crawler union + per-route alerts — **2–3h**
3. `/api/search` — **2h**
4. `/api/watchlist` — **1h**
5. `SearchWidget` + `/search` page — **3h**
6. `/profile` watched-routes section — **1h**
7. Live-search flag plumbing + whitelist — **0.5h**
8. Verification pass — **1h**

**Total: ~1 focused day of work.** Ship Step 1 → Step 2 first (crawler coverage), then the UI layer on top.
