import Link from "next/link";
import { DESTINATIONS, ORIGINS, THRESHOLDS, type Airport } from "@/config/watchlist";

export const SITE_URL = "https://flockfare.com";

/** Renders a JSON-LD script tag. Server component, ships no JS. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export const organizationLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "FlockFare",
  url: SITE_URL,
  logo: `${SITE_URL}/favicon.ico`,
};

export const websiteLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "FlockFare",
  url: SITE_URL,
  inLanguage: "en-IN",
};

export type Faq = { q: string; a: string };

const originCities = ORIGINS.map((o) => o.city).join(", ");

export const DEALS_FAQ: Faq[] = [
  {
    q: "How does FlockFare find cheap flights from India?",
    a: `FlockFare checks international fares from ${originCities} every day and compares each price with the ${THRESHOLDS.BASELINE_WINDOW_DAYS}-day median for that route. A fare only becomes a deal when it is at least ${THRESHOLDS.MIN_PCT_OFF}% below that median.`,
  },
  {
    q: "What is a mistake fare?",
    a: `A mistake fare is a price published far below normal, usually from a currency or pricing error. FlockFare flags fares ${THRESHOLDS.UNIQUE_PCT_OFF}% or more below the ${THRESHOLDS.BASELINE_WINDOW_DAYS}-day median as possible mistake fares. They often disappear within hours.`,
  },
  {
    q: "Do I book through FlockFare?",
    a: "No. Every deal links to Google Flights, where you compare airlines and book directly with the airline or a travel agent. FlockFare never takes a booking fee.",
  },
  {
    q: "Which destinations does FlockFare track?",
    a: `${DESTINATIONS.length} international destinations across Southeast Asia, the Middle East, Europe, East Asia, North America and Oceania, including ${DESTINATIONS.slice(0, 6).map((d) => d.city).join(", ")}.`,
  },
  {
    q: "Are FlockFare alerts free?",
    a: "Yes. Free alerts arrive by email and Telegram, at most five a week. You can unsubscribe in one click.",
  },
];

export function destinationFaq(dest: Airport): Faq[] {
  return [
    {
      q: `How do I find cheap flights from India to ${dest.city}?`,
      a: `FlockFare tracks fares to ${dest.city} (${dest.code}) from ${originCities} every day. When a fare falls ${THRESHOLDS.MIN_PCT_OFF}% or more below the ${THRESHOLDS.BASELINE_WINDOW_DAYS}-day median, it appears on this page and goes out as an alert.`,
    },
    {
      q: `Which Indian cities have flights to ${dest.city} tracked?`,
      a: `${originCities}. Each origin has its own ${THRESHOLDS.BASELINE_WINDOW_DAYS}-day price history chart for ${dest.city}.`,
    },
    {
      q: `How far ahead does FlockFare watch ${dest.city} fares?`,
      a: `Up to six months of departure dates, with at most ${THRESHOLDS.MAX_STOPS} stop, in economy class.`,
    },
  ];
}

export function faqLd(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`,
    })),
  };
}

/** Server-rendered FAQ list, headings start at the given level. */
export function FaqSection({ faqs, title = "Frequently asked questions" }: { faqs: Faq[]; title?: string }) {
  return (
    <section className="max-w-[1200px] mx-auto px-6 py-10">
      <h2 className="font-display font-black text-xl mb-4">{title}</h2>
      <div className="flex flex-col gap-4">
        {faqs.map((f) => (
          <div key={f.q}>
            <h3 className="font-display font-bold text-base">{f.q}</h3>
            <p className="text-ffgray-500 text-sm mt-1 max-w-3xl">{f.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Every /deals/{CODE} page, grouped by region, as plain links. */
export function DestinationLinks({
  title = "Flight deals by destination",
  excludeCode,
}: {
  title?: string;
  excludeCode?: string;
}) {
  const regions = Array.from(new Set(DESTINATIONS.map((d) => d.region ?? "Other")));
  return (
    <section className="max-w-[1200px] mx-auto px-6 py-10">
      <h2 className="font-display font-black text-xl mb-4">{title}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {regions.map((region) => (
          <div key={region}>
            <h3 className="font-mono text-[11px] tracking-[0.15em] uppercase text-ffgray-500 mb-2">{region}</h3>
            <ul className="flex flex-col gap-1">
              {DESTINATIONS.filter((d) => (d.region ?? "Other") === region && d.code !== excludeCode).map((d) => (
                <li key={d.code}>
                  <Link href={`/deals/${d.code}`} className="text-ink hover:text-violet">
                    Cheap flights to {d.city} ({d.code})
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
