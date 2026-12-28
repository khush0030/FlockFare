# SEO weekly log

## 2026-12-28

**Search Console (last 28 days, 2026-11-27 to 2026-12-25, property sc-domain:flockfare.com)**
- Totals across all queries: 1 click, about 220 impressions. Position data is early and noisy.
- Top pages by impressions: /deals/LHR 118 (avg pos 9.3), /deals/SYD 88 (pos 4.9), homepage 34 (pos 5.0, the only click), /deals/DPS 11 (pos 4.8), /upgrade-pro 8.
- Top queries by impressions: "india to london" 102 (pos 9.3), "flight deals to sydney" 84 (pos 4.1), "flight deals to bali" 11 (pos 4.8), "cheap flights from india to san francisco" 2, singapore price queries 1 each at pos 4 to 5.
- Read: the site already ranks on page 1 for Sydney, London and Bali queries but gets no clicks. Title and snippet tuning on /deals/LHR and /deals/SYD is probably the fastest win.

**Infrastructure**
- Added blog: `content/blog/*.md`, `src/lib/blog.ts`, `/blog`, `/blog/[slug]` (Article + FAQPage + Breadcrumb JSON-LD), sitemap entries, `.blog-prose` styles, `marked` dependency.

**Posts written**
1. `delhi-to-dubai-flight-ticket-price` (targets: delhi to dubai flight ticket price, delhi to dubai flight price; combined volume about 66k, KD 0)
2. `mumbai-to-bali-flight-ticket-price` (targets: mumbai to bali flight ticket, mumbai to bali flight; combined volume about 44k, KD 0)

Fare figures come from public fare pages, not FlockFare's own crawler data. Replace with first-party 90 day medians once route pages exist.

**Next suggestions**
- india to america flight ticket price (22k, KD 0), diaspora angle (US to India and India to US)
- bangalore to singapore flight (12k) and india to vietnam flight ticket price (9.9k)
- india to london flight ticket price (GSC already shows impressions for London queries)
- india to sydney / flight deals to sydney (GSC impressions at position 4)
- Title/meta test on /deals/LHR and /deals/SYD
