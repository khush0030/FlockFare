import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/login", "/profile", "/preferences", "/onboarding", "/join"],
      },
    ],
    sitemap: "https://flockfare.com/sitemap.xml",
  };
}
