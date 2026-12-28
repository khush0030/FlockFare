import type { MetadataRoute } from "next";
import { DESTINATIONS } from "@/config/watchlist";
import { getAllPosts } from "@/lib/blog";

const BASE = "https://flockfare.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${BASE}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/deals`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${BASE}/upgrade-pro`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    ...getAllPosts().map((p) => ({
      url: `${BASE}/blog/${p.slug}`,
      lastModified: p.date ? new Date(p.date) : now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...DESTINATIONS.map((d) => ({
      url: `${BASE}/deals/${d.code}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
