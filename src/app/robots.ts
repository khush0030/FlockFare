import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/profile", "/preferences", "/onboarding", "/join"],
      },
    ],
    sitemap: "https://flockfare.com/sitemap.xml",
  };
}
