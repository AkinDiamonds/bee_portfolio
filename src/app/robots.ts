import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-metadata";

export default function robots(): MetadataRoute.Robots {
  const publicPaths = { allow: "/", disallow: ["/admin", "/api/"] };
  return {
    rules: [
      { userAgent: "*", ...publicPaths },
      {
        userAgent: [
          "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User",
          "PerplexityBot", "Perplexity-User",
        ],
        ...publicPaths,
      },
    ],
    sitemap: siteUrl("/sitemap.xml"),
  };
}
