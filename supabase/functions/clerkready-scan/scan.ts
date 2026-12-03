// ClerkReady free PDF scanner: crawls a public website (home page + agenda/minutes/board pages),
// lists the PDFs it links to and runs basic accessibility checks on the most recent ones:
// tagged structure, text layer (not a scan), document title and language.
import { getDocumentProxy } from "npm:unpdf@1";

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-clerkready-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const UA = "Mozilla/5.0 (compatible; ClerkReadyScanner/1.0; +https://www.getclerkready.com/scan)";
const MAX_PAGES = 10, MAX_CHECK = 12, MAX_PDF = 12 * 1024 * 1024;
const KEY = /(agenda|minute|meeting|board|document|notice|transparen|record|resolution|budget|govern|packet|archive)/i;

// Public http(s) hosts only: no IP literals, no local names, default ports.
export function safeUrl(raw: string): URL | null {
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password) return null;
    const h = u.hostname.toLowerCase();
    if (!h.includes(".") || /^[\d.]+$/.test(h) || h.includes(":") || /(^|\.)(localhost|local|internal|lan|home|corp)$/.test(h)) return null;
    return u;
  } catch { return null; }
}

export async function fetchCapped(url: string, cap: number, ms: number, accept = "*/*") {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: accept }, redirect: "follow", signal: ctl.signal });
    if (!r.ok || !r.body) return null;
    const final = safeUrl(r.url) ? r.url : null;
    if (!final) return null;
    const len = Number(r.headers.get("content-length") ?? 0);
    if (len > cap) return { type: r.headers.get("content-type") ?? "", bytes: null, url: final, tooBig: true };
    const reader = r.body.getReader();
    const chunks: Uint8Array[] = []; let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > cap) { await reader.cancel(); return { type: r.headers.get("content-type") ?? "", bytes: null, url: final, tooBig: true }; }
      chunks.push(value);
    }
    const out = new Uint8Array(size); let o = 0;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    return { type: r.headers.get("content-type") ?? "", bytes: out, url: final, tooBig: false };
  } catch { return null; } finally { clearTimeout(t); }
}

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
export function links(html: string, base: string) {
  const out: { href: string; text: string }[] = [];
  for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const href = new URL(decode(m[1].trim()), base).toString();
      const text = decode(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 160);
      out.push({ href, text });
    } catch { /* bad link */ }
  }
  return out;
}
export const looksPdf = (href: string) => /\.pdf($|[?#])/i.test(href) || /\/(DocumentCenter\/View|AgendaCenter\/ViewFile|Archive\.aspx\?ADID|files\/download|download\/file)/i.test(href);
const sameSite = (a: string, b: string) => a.replace(/^www\./, "") === b.replace(/^www\./, "");

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
// Best-effort date from a label or file name; returns a sortable yyyymmdd number or 0.
export function guessDate(s: string): number {
  let t = s; try { t = decodeURIComponent(s); } catch { /* keep raw */ }
  t = t.toLowerCase();
  const ok = (y: number, m: number, d: number) => (y >= 2015 && y <= 2030 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? y * 10000 + m * 100 + d : 0);
  let m = t.match(/(20\d\d)[-_. ]?(\d\d)[-_. ]?(\d\d)/); if (m) { const v = ok(+m[1], +m[2], +m[3]); if (v) return v; }
  m = t.match(/(\d{1,2})[-_. ](\d{1,2})[-_. ](20\d\d|\d\d)(?!\d)/); if (m) { const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; const v = ok(y, +m[1], +m[2]); if (v) return v; }
  m = t.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[\s_-]*(\d{1,2})(?:st|nd|rd|th)?,?[\s_-]*(20\d\d)/); if (m) { const v = ok(+m[3], MONTHS.indexOf(m[1]) + 1, +m[2]); if (v) return v; }
  m = t.match(/(\d{1,2})[\s_-]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s_-]*(20\d\d)/); if (m) { const v = ok(+m[3], MONTHS.indexOf(m[2]) + 1, +m[1]); if (v) return v; }
  m = t.match(/(?<!\d)(\d\d)(\d\d)(\d\d)(?!\d)/); if (m) { const v = ok(2000 + +m[3], +m[1], +m[2]); if (v) return v; }
  m = t.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s_-]*(20\d\d)/); if (m) return ok(+m[2], MONTHS.indexOf(m[1]) + 1, 1);
  return 0;
}

type Pdf = { url: string; label: string; page: string; date: number; agenda: boolean };
type Check = Pdf & { status: "ok" | "partial" | "fail" | "unreachable"; pages?: number; tagged?: boolean; text?: boolean; title?: boolean; lang?: boolean; size?: number; issues: string[] };

async function checkPdf(p: Pdf): Promise<Check> {
  const got = await fetchCapped(p.url, MAX_PDF, 12000, "application/pdf");
  if (!got || got.tooBig || !got.bytes) return { ...p, status: "unreachable", issues: [got?.tooBig ? "File larger than 12 MB, not checked." : "Could not download the file."] };
  const b = got.bytes;
  if (!(b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46)) return { ...p, status: "unreachable", issues: ["The link does not open a PDF."] };
  try {
    const pdf = await getDocumentProxy(b.slice());
    const mark = await pdf.getMarkInfo().catch(() => null);
    const meta = await pdf.getMetadata().catch(() => null) as { info?: Record<string, unknown> } | null;
    const first = await pdf.getPage(1);
    const tree = await first.getStructTree().catch(() => null);
    let chars = 0;
    for (let i = 1; i <= Math.min(3, pdf.numPages); i++) {
      const tc = await (await pdf.getPage(i)).getTextContent();
      chars += tc.items.reduce((a: number, it: { str?: string }) => a + (it.str?.trim().length ?? 0), 0);
    }
    const tagged = !!(mark?.Marked || tree);
    const text = chars > 40;
    const title = !!String(meta?.info?.Title ?? "").trim();
    const lang = !!String(meta?.info?.Language ?? "").trim();
    const issues: string[] = [];
    if (!text) issues.push("Scanned image: no text a screen reader can read.");
    if (!tagged) issues.push("No tags: screen readers cannot follow headings, lists or tables.");
    if (!title) issues.push("No document title.");
    if (!lang) issues.push("No document language.");
    const status = !text || !tagged ? "fail" : !title || !lang ? "partial" : "ok";
    return { ...p, status, pages: pdf.numPages, tagged, text, title, lang, size: b.length, issues };
  } catch {
    return { ...p, status: "unreachable", issues: ["The PDF could not be read."] };
  }
}

export async function scanSite(start: URL) {
  const host = start.hostname;
  const seen = new Set<string>(), pdfs = new Map<string, Pdf>();
  const queue: string[] = [start.toString()];
  let fetched = 0;
  while (queue.length && fetched < MAX_PAGES) {
    const url = queue.shift()!;
    if (seen.has(url)) continue;
    seen.add(url);
    const got = await fetchCapped(url, 2_000_000, 9000, "text/html");
    fetched++;
    if (!got?.bytes) continue;
    if (/pdf/i.test(got.type)) { pdfs.set(url, { url, label: url.split("/").pop() ?? "PDF", page: url, date: guessDate(url), agenda: /agenda/i.test(url) }); continue; }
    if (!/html/i.test(got.type)) continue;
    const html = new TextDecoder().decode(got.bytes);
    for (const l of links(html, got.url)) {
      let u: URL; try { u = new URL(l.href); } catch { continue; }
      if (looksPdf(l.href)) {
        if (!pdfs.has(l.href)) {
          const file = u.pathname.split("/").pop() ?? "PDF";
          let label = l.text; if (!label) { try { label = decodeURIComponent(file); } catch { label = file; } }
          pdfs.set(l.href, { url: l.href, label, page: got.url, date: guessDate(`${l.text} ${u.pathname}`), agenda: /agenda/i.test(`${l.text} ${u.pathname}`) });
        }
      } else if (sameSite(u.hostname, host) && /^https?:$/.test(u.protocol) && (KEY.test(l.text) || KEY.test(u.pathname)) && !/\.(jpg|png|gif|docx?|xlsx?|zip|mp4)$/i.test(u.pathname)) {
        u.hash = "";
        const k = u.toString();
        if (!seen.has(k) && !queue.includes(k) && queue.length < 40) queue.push(k);
      }
    }
    // Pages whose link text says agenda or minutes first.
    queue.sort((a, b) => Number(/agenda|minute|meeting/i.test(b)) - Number(/agenda|minute|meeting/i.test(a)));
  }
  const all = [...pdfs.values()].filter((p) => safeUrl(p.url));
  const ranked = all.slice().sort((a, b) => (b.date - a.date) || (Number(b.agenda) - Number(a.agenda)));
  const pick = ranked.slice(0, MAX_CHECK);
  const checks: Check[] = [];
  for (let i = 0; i < pick.length; i += 4) checks.push(...await Promise.all(pick.slice(i, i + 4).map(checkPdf)));
  const tested = checks.filter((c) => c.status !== "unreachable");
  const failing = tested.filter((c) => c.status === "fail").length;
  const partial = tested.filter((c) => c.status === "partial").length;
  const risk = !tested.length ? "unknown" : failing / tested.length >= 0.5 ? "high" : failing || partial ? "medium" : "low";
  const latestAgenda = ranked.find((p) => p.agenda && p.date) ?? ranked.find((p) => p.agenda) ?? null;
  return { site: start.toString(), host, pagesCrawled: fetched, pdfCount: all.length, checked: checks, failing, partial, passing: tested.length - failing - partial, risk, latestAgenda };
}

