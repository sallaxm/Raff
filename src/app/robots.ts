import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Account pages, moderation and API routes aren't useful in search results.
        disallow: ["/api/", "/mod", "/profile", "/credits", "/upload", "/reset-password", "/auth/", "/welcome", "/search"],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
