// Server-side PDF to accessible HTML conversion (same pipeline as clerkready-ingest), used here to
// convert a PDF published on the web from its address.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { extractText, getDocumentProxy } from "npm:unpdf@1";

const MODEL = Deno.env.get("CLERKREADY_MODEL") ?? "claude-sonnet-5-5";
const SITE = "https://www.getclerkready.com";
const ACCOUNT_DAILY_LIMIT = Number(Deno.env.get("CLERKREADY_ACCOUNT_DAILY_LIMIT") ?? "30");
const MAX_PDF_BYTES = 15 * 1024 * 1024;
const MAX_PAGES = 20;

const PROMPT = `You convert a US local-government PDF (agenda, minutes, public notice), given as a document, into accessible, semantic HTML for a public website, following WCAG 2.1 AA structure.
Rules:
- Keep every word of real content in its original order. Never add words, headings or captions of your own, and never summarize or change meaning, numbers, names, dates or amounts.
- Remove only headers and footers that repeat on several pages, and "Page X of Y" lines. A letterhead, address, phone number, email or website that appears once (usually at the top of the first page) is real content: keep it, in a p or address element.
- Exactly one h1: the document title. Use h2 for main sections (agenda items) and h3/h4 below, never skipping a level.
- Keep the document's own item numbers and letters (e.g. "4.", "a.") at the start of headings or list items.
- Lists are always ul/li, never ol: the document's own numbers and letters stay as text at the start of each item, so nothing is renumbered or lost.
- Tabular data goes in a table with a caption, thead, th scope="col" and th scope="row" for row labels. A caption may only reuse words from the nearest heading or item title. Column and row headers must use only words that appear in the document: if the source table has no header row, do not invent one.
- Make a link only where a full https URL or email appears in the text.
- Checkboxes: never output the symbols; write the checked option(s) as text followed by "(checked)" and leave out unchecked ones. If you cannot tell which box is checked, keep the labels as plain text and add a note.
- Scanned pages: transcribe exactly, word for word. Do not guess illegible words: write [illegible] and add a note. Handwritten signatures become [signature].
- Mark any passage in another language than the document with a lang attribute on its element.
- Allowed tags only: h1 h2 h3 h4 p ul li table caption thead tbody tr th td a strong em br address. Allowed attributes only: href, scope, colspan, rowspan, lang. No classes, no styles.
Reply with JSON only, no prose and no code fence: {"title": "descriptive page title", "lang": "BCP-47 language of the document", "html": "the HTML fragment", "notes": ["only things a person must verify against the original: images, maps, signatures, charts, form fields, garbled or cut-off text. Never describe your formatting choices or comment on the content. Usually an empty list."]}`;

const ALLOWED = new Set(["h1","h2","h3","h4","p","ul","ol","li","table","caption","thead","tbody","tr","th","td","a","strong","em","br","address"]);
function roughClean(html: string): string {
  let h = html.replace(/<(script|style|iframe|object|embed|svg|math|template)[\s\S]*?<\/\1\s*>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  h = h.replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (m, tag: string, attrs: string) => {
    const t = tag.toLowerCase();
    if (!ALLOWED.has(t)) return "";
    if (m.startsWith("</")) return `</${t}>`;
    const keep: string[] = [];
    for (const a of attrs.matchAll(/([a-zA-Z-]+)\s*=\s*"([^"]*)"/g)) {
      const k = a[1].toLowerCase(), v = a[2];
      if (k === "href" && t === "a" && /^(https:|mailto:)/i.test(v)) keep.push(`href="${v}"`);
      else if (k === "scope" && /^(row|col)$/.test(v)) keep.push(`scope="${v}"`);
      else if ((k === "colspan" || k === "rowspan") && /^\d{1,2}$/.test(v)) keep.push(`${k}="${v}"`);
      else if (k === "lang" && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(v)) keep.push(`lang="${v}"`);
    }
    return `<${t}${keep.length ? " " + keep.join(" ") : ""}>`;
  });
  return h;
}
function claudeKey(): string {
  for (const n of ["ANTHROPIC_API_KEY", "CLAUDE_API_KEY", "ANTHROPIC_KEY", "CLAUDE_KEY"]) { const v = Deno.env.get(n); if (v) return v; }
  for (const [k, v] of Object.entries(Deno.env.toObject())) if (/anthropic|claude/i.test(k) && /^sk-ant-/.test(v)) return v;
  return "";
}
const words = (t: string) => new Set((t.toLowerCase().match(/[a-z0-9à-ÿ]+/g) ?? []));
const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ");
const flat = (t: string) => t.toLowerCase().replace(/[^a-z0-9à-ÿ]/g, "");
function slugify(title: string) {
  const base = title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
  const tail = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => (x % 36).toString(36)).join("");
  return `${base || "document"}-${tail}`;
}
function b64(bytes: Uint8Array) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); }

export class UserError extends Error {}

// Plan quota or pilot daily limit, shared with browser conversions.
export async function checkQuota(db: SupabaseClient, userId: string) {
  const { data: prof } = await db.from("cr_profiles").select("plan,sub_status,organization").eq("user_id", userId).maybeSingle();
  const paid = prof?.plan && ["active", "trialing", "past_due"].includes(prof.sub_status ?? "");
  if (paid) {
    const quota = ({ starter: 10, district: 40, town: Infinity } as Record<string, number>)[prof!.plan!] ?? Infinity;
    if (Number.isFinite(quota)) {
      const start = new Date(); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0);
      const { count } = await db.from("cr_documents").select("slug", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", start.toISOString());
      if ((count ?? 0) >= quota) throw new UserError(`Your plan includes ${quota} documents a month and you have used them all.`);
    }
  }
  const { count } = await db.from("cr_rate").select("id", { count: "exact", head: true }).eq("ip_hash", "user:" + userId).gte("created_at", new Date(Date.now() - 864e5).toISOString());
  if ((count ?? 0) >= ACCOUNT_DAILY_LIMIT) throw new UserError(`You can convert ${ACCOUNT_DAILY_LIMIT} documents a day. Please try again tomorrow.`);
  await db.from("cr_rate").insert({ ip_hash: "user:" + userId });
  return prof?.organization ?? "";
}

export async function convertPdf(db: SupabaseClient, userId: string, bytes: Uint8Array, fileName: string, source: "email" | "wordpress" | "web" | "watch", organization: string) {
  if (bytes.length > MAX_PDF_BYTES) throw new UserError("This PDF is larger than 15 MB.");
  if (!(bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) throw new UserError("This file is not a PDF.");
  let pages: string[] = [];
  try {
    const pdf = await getDocumentProxy(bytes.slice());
    if (pdf.numPages > MAX_PAGES) throw new UserError(`This PDF has ${pdf.numPages} pages; the limit is ${MAX_PAGES}.`);
    const { text } = await extractText(pdf, { mergePages: false });
    pages = text as string[];
  } catch (e) { if (e instanceof UserError) throw e; console.error("unpdf", e); }
  const plain = pages.join("\n");
  const ocrPages = pages.map((t, i) => (t.replace(/\s/g, "").length < 20 ? i + 1 : 0)).filter(Boolean);
  const apiKey = claudeKey();
  if (!apiKey) throw new Error("missing AI key");
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL, max_tokens: 32000, system: PROMPT,
      messages: [{ role: "user", content: [
        { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64(bytes) } },
        { type: "text", text: "Convert this document." },
      ] }],
    }),
  });
  if (!r.ok) { console.error("anthropic", r.status, await r.text()); throw new Error("AI service error"); }
  const data = await r.json();
  const txt: string = (data.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  const m = txt.match(/\{[\s\S]*\}/);
  const out = JSON.parse(m ? m[0] : txt);
  if (!out?.html) throw new Error("no html");
  const html = roughClean(String(out.html));
  const hasText = plain.replace(/\s/g, "").length > 40;
  const src = words(plain), res = words(textOf(html)), flatOut = flat(textOf(html)), flatSrc = flat(plain);
  const missing = hasText ? [...src].filter((w) => !res.has(w) && !flatOut.includes(w)).slice(0, 60) : [];
  const added = hasText && !ocrPages.length ? [...res].filter((w) => !src.has(w) && !flatSrc.includes(w) && w !== "checked").slice(0, 60) : [];
  const title = String(out.title ?? "Document").slice(0, 200);
  const lang = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(String(out.lang ?? "")) ? String(out.lang) : "en";
  const notes = Array.isArray(out.notes) ? out.notes.map((n: unknown) => String(n).slice(0, 300)).slice(0, 8) : [];
  const slug = slugify(title);
  const { error } = await db.from("cr_documents").insert({
    slug, title, lang, html, user_id: userId, source, organization: organization || null, file_name: fileName.slice(0, 200),
    source_words: src.size, missing_words: missing, added_words: added, empty_pages: ocrPages, notes, pages: pages.length || null,
    model: MODEL, ocr_pages: ocrPages,
  });
  if (error) { console.error("insert", error); throw new Error("save failed"); }
  const todo = notes.length + (ocrPages.length ? 1 : 0) + (missing.length ? 1 : 0) + (added.length ? 1 : 0);
  return { slug, title, html, todo, url: `${SITE}/d/${slug}`, report_url: `${SITE}/r/${slug}` };
}

