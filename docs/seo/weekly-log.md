# SEO weekly log

## 2026-12-21

**Search Console (last 28 days, 2026-11-20 to 2026-12-18):** connected. 0 clicks, 10 impressions total. Home page `https://www.flockfare.com/` had 9 impressions at average position 7.8. Only query seen: "flock travel" (1 impression, position 18). No route queries yet.

**Infrastructure:** created the blog (`content/blog/*.md`, `/blog`, `/blog/[slug]`, Article + FAQPage + Breadcrumb JSON-LD, sitemap entries). Added `marked` as a dependency. Note: `npm run build` needs Supabase env vars locally, so it was built with dummy values.

**Posts written:**
1. `delhi-to-dubai-flight-ticket-price` (keywords: delhi to dubai flight ticket price, delhi to dubai flight price, delhi to dubai flight, flights to dubai)
2. `mumbai-to-bali-flight-ticket` (keywords: mumbai to bali flight ticket, mumbai to bali flight, mumbai to bali flight ticket price, india to bali flight ticket price)

Fare figures come from public fare pages (Skyscanner, flydubai, Trip.com) and are snapshots. Sources disagreed on cheapest month and direct flights, and the posts say so. Replace with FlockFare's own 90-day data once route pages exist.

**Next suggestions:**
- mumbai to bangkok flight (22k, KD 0), india to america flight ticket price (22k, KD 0)
- bangalore to singapore flight (12k, KD 0), india to vietnam flight ticket price (9.9k)
- cheap flights from mumbai (6.6k), india to canada / germany flight ticket price
- Build the programmatic `/flights/{origin}-to-{destination}` pages from the plan, and add a link from `/deals/DXB` and `/deals/DPS` to these posts.
- Add Blog to the site header/footer nav.
