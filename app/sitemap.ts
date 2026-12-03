import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { GUIDES } from "@/lib/guides";
import { STATES } from "@/lib/states";

export default function sitemap(): MetadataRoute.Sitemap {
  const d = new Date("2026-12-02");
  return [
    { url: `${SITE_URL}/`, lastModified: d, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/try`, lastModified: d, priority: 0.9 },
    { url: `${SITE_URL}/demo`, lastModified: d, priority: 0.9 },
    { url: `${SITE_URL}/security`, lastModified: new Date("2026-12-03"), priority: 0.5 },
    { url: `${SITE_URL}/accessibility/acr`, lastModified: new Date("2026-12-03"), priority: 0.5 },
    { url: `${SITE_URL}/scan`, lastModified: new Date("2026-12-03"), priority: 0.9 },
    { url: `${SITE_URL}/guides`, lastModified: d, priority: 0.8 },
    ...STATES.map((st) => ({ url: `${SITE_URL}/guides/ada-title-ii/${st.slug}`, lastModified: new Date("2026-12-03"), priority: 0.7 })),
    ...GUIDES.map((g) => ({ url: `${SITE_URL}/guides/${g.slug}`, lastModified: d, priority: 0.8 })),
    { url: `${SITE_URL}/accessibility`, lastModified: d, priority: 0.4 },
    { url: `${SITE_URL}/privacy`, lastModified: d, priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: d, priority: 0.3 },
  ];
}
