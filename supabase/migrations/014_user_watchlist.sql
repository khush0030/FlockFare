-- 014_user_watchlist.sql
-- Per-user watched routes. Crawler union with STATIC_ROUTES; powers
-- "Alert me when this drops" on /search.

create table if not exists public.user_watchlist (
  id uuid primary key default gen_random_uuid(),
  user_email text not null,
  origin_code text not null check (char_length(origin_code) = 3),
  destination_code text not null check (char_length(destination_code) = 3),
  travel_month text,
  min_pct_off int not null default 40 check (min_pct_off between 1 and 100),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_email, origin_code, destination_code, travel_month)
);

create index if not exists idx_user_watchlist_active
  on public.user_watchlist (is_active, origin_code, destination_code, travel_month);

create index if not exists idx_user_watchlist_user
  on public.user_watchlist (user_email, is_active);

alter table public.user_watchlist enable row level security;

drop policy if exists "Service role full access to user_watchlist" on public.user_watchlist;
create policy "Service role full access to user_watchlist"
  on public.user_watchlist for all
  to service_role using (true) with check (true);
