import sanitizeHtml from "sanitize-html";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

export type Doc = {
  slug: string;
  title: string;
  lang: string;
  html: string;
  organization: string | null;
  file_name: string | null;
  source_words: number | null;
  missing_words: string[];
  added_words: string[];
  empty_pages: number[];
  ocr_pages?: number[];
  notes: string[];
  pages: number | null;
  created_at: string;
};

export async function getDoc(slug: string): Promise<Doc | null> {
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) return null;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/cr_get_document`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_slug: slug }),
    next: { revalidate: 300 },
  });
  if (!r.ok) return null;
  const rows = (await r.json()) as Doc[];
  if (!rows?.length) return null;
  const d = rows[0];
  return { ...d, html: clean(d.html) };
}

// Allowlist sanitizer: the only markup a converted document may contain.
export function clean(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["h1", "h2", "h3", "h4", "p", "ul", "ol", "li", "table", "caption", "thead", "tbody", "tr", "th", "td", "a", "strong", "em", "br", "address"],
    allowedAttributes: {
      a: ["href"], th: ["scope", "colspan", "rowspan", "lang"], td: ["colspan", "rowspan", "lang"],
      p: ["lang"], li: ["lang"], h1: ["lang"], h2: ["lang"], h3: ["lang"], h4: ["lang"], caption: ["lang"],
    },
    allowedSchemes: ["https", "mailto"],
    disallowedTagsMode: "discard",
  });
}

// A standalone accessible HTML file the customer can paste or upload into their own website.
export function standalone(d: Doc): string {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  return `<!DOCTYPE html>
<html lang="${esc(d.lang || "en")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.title)}</title>
<style>body{font:17px/1.6 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#111;background:#fff}table{border-collapse:collapse}th,td{border:1px solid #888;padding:.4rem .6rem;text-align:left}a{color:#0b4f8a}</style>
</head>
<body>
<main>
${d.html}
</main>
</body>
</html>
`;
}
