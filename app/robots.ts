import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Conversion reports are private working pages; converted documents are reachable by link but not listed.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/r/", "/dashboard", "/login", "/auth/", "/account", "/forgot"] }], sitemap: `${SITE_URL}/sitemap.xml`, host: SITE_URL };
}
