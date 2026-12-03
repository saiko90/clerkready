// ClerkReady: converts text extracted from a PDF (done in the browser) into accessible HTML with Claude,
// checks fidelity (no word lost or added), stores the result and returns its public slug.
// Scanned pages (no text layer) arrive as images and are read by the model.
// Also records pilot requests (action: "lead").
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL = Deno.env.get("CLERKREADY_MODEL") ?? "claude-sonnet-5-5";
const DAILY_LIMIT = Number(Deno.env.get("CLERKREADY_DAILY_LIMIT") ?? "8");
const MAX_CHARS = 40000;
const MAX_IMAGES = 10;
const MAX_IMAGE_B64 = 4_000_000;
const ACCOUNT_DAILY_LIMIT = Number(Deno.env.get("CLERKREADY_ACCOUNT_DAILY_LIMIT") ?? "30");
const SITE = "https://www.getclerkready.com";
const GLOBAL_DAILY_LIMIT = Number(Deno.env.get("CLERKREADY_GLOBAL_DAILY_LIMIT") ?? "200");

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const PROMPT = `You convert text extracted from a US local-government PDF (agenda, minutes, public notice) into accessible, semantic HTML for a public website, following WCAG 2.1 AA structure.
Each input line starts with [pN sN b xN]: page, font size, bold flag, left indent. Use size, bold and indent to infer headings and nesting.
Rules:
- Keep every word of real content in its original order. Never add words, headings or captions of your own, and never summarize or change meaning, numbers, names, dates or amounts. Fix only obvious extraction artifacts such as a URL or word split across two lines.
- Remove only headers and footers that repeat on several pages, and "Page X of Y" lines. A letterhead, address, phone number, email or website that appears once (usually at the top of the first page) is real content: keep it, in a p or address element.
- Exactly one h1: the document title. Use h2 for main sections (agenda items) and h3/h4 below, never skipping a level.
- Keep the document's own item numbers and letters (e.g. "4.", "a.") at the start of headings or list items.
- Lists are always ul/li, never ol: the document's own numbers and letters stay as text at the start of each item, so nothing is renumbered or lost.
- Short sub-items go in ul/li. Tabular data goes in a table with a caption, thead, th scope="col" and th scope="row" for row labels.
- A table caption may only reuse words from the nearest heading or item title. Column and row headers must use only words that appear in the document: if the source table has no header row, do not invent one.
- Make a link only where a full https URL or email appears in the text.
- Checkboxes (☐ ☒ ☑ and similar): never output the symbols; write the checked option(s) as text followed by \"(checked)\" and leave out unchecked ones.
- Lines tagged "positions" list each text run as text@x, where x is its horizontal center. A checkbox belongs to the label with the closest x (a label can span two lines at the same x). If you cannot match a checkbox to its label with certainty, do not say which option is checked: keep the labels as plain text and add a note.
- Some pages may also be given as images because they are scans with no text layer. Transcribe them exactly, word for word, in reading order, and place their content where those pages belong in the document. Do not guess illegible words: write [illegible] and add a note. Handwritten signatures are not transcribed; write [signature] instead.
- Mark any passage in another language than the document with a lang attribute on its element (e.g. <p lang="es">).
- Allowed tags only: h1 h2 h3 h4 p ul li table caption thead tbody tr th td a strong em br address. Allowed attributes only: href, scope, colspan, rowspan, lang. No classes, no styles.
Reply with JSON only, no prose and no code fence: {"title": "descriptive page title", "lang": "BCP-47 language of the document", "html": "the HTML fragment", "notes": ["only things a person must verify against the original document: images, maps, signatures, charts, form fields, text that looked garbled, content that seems cut off. Never describe your own formatting choices and never comment on the content itself (numbering gaps, names, consistency). Usually an empty list."]}`;

const ALLOWED = new Set(["h1","h2","h3","h4","p","ul","ol","li","table","caption","thead","tbody","tr","th","td","a","strong","em","br","address"]);
function roughClean(html: string): string {
  // Defence in depth; the web app sanitizes again with an allowlist at render time.
  let h = html.replace(/<(script|style|iframe|object|embed|svg|math|template)[\s\S]*?<\/\1\s*>/gi, "");
  h = h.replace(/<!--[\s\S]*?-->/g, "");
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

function serviceKey(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try {
    const all = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const v = Object.values(all)[0];
    if (typeof v === "string") return v;
  } catch { /* none */ }
  return "";
}
function claudeKey(): string {
  for (const n of ["ANTHROPIC_API_KEY", "CLAUDE_API_KEY", "ANTHROPIC_KEY", "CLAUDE_KEY", "ANTHROPIC_API"]) {
    const v = Deno.env.get(n);
    if (v) return v;
  }
  // Fallback: any secret whose name mentions Anthropic or Claude and holds a Claude key.
  for (const [k, v] of Object.entries(Deno.env.toObject())) {
    if (/anthropic|claude/i.test(k) && /^sk-ant-/.test(v)) return v;
  }
  return "";
}

const words = (t: string) =>
  new Set((t.toLowerCase().match(/[a-z0-9à-ÿ]+/g) ?? []));
const textOf = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ");

async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function slugify(title: string) {
  const base = title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
  const rand = crypto.getRandomValues(new Uint8Array(6));
  const tail = [...rand].map((x) => (x % 36).toString(36)).join("");
  return `${base || "document"}-${tail}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), { auth: { persistSession: false } });
  // Use the address set by the network edge; a client can forge X-Forwarded-For but not these.
  const xff = (req.headers.get("x-forwarded-for") ?? "").split(",").map((v) => v.trim()).filter(Boolean);
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? xff[xff.length - 1] ?? "unknown";
  const ipHash = await sha("clerkready:" + ip);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }

  // ----- Pilot request -----
  if (body.action === "lead") {
    const email = String(body.email ?? "").trim().slice(0, 200);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please enter a valid email address." }, 400);
    const { count } = await db.from("cr_rate").select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash + ":lead").gte("created_at", new Date(Date.now() - 864e5).toISOString());
    if ((count ?? 0) >= 5) return json({ error: "Too many requests today." }, 429);
    await db.from("cr_rate").insert({ ip_hash: ipHash + ":lead" });
    const { error } = await db.from("cr_leads").insert({
      email, organization: String(body.organization ?? "").slice(0, 200) || null,
      document_slug: String(body.slug ?? "").slice(0, 120) || null,
    });
    if (error) return json({ error: "Could not save your request." }, 500);
    return json({ ok: true });
  }

  // ----- Sign-in link -----
  // We generate the magic link ourselves and send it through Resend, so the email is ClerkReady-branded and the
  // shared Supabase project's auth templates and redirect settings stay untouched. Always answers ok (no account probing).
  if (body.action === "login") {
    const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please enter a valid email address." }, 400);
    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) return json({ error: "Sign-in is not available yet. Please try again later." }, 503);
    const day = new Date(Date.now() - 864e5).toISOString(), hour = new Date(Date.now() - 36e5).toISOString();
    const mailHash = await sha("clerkready-mail:" + email);
    const [{ count: byIp }, { count: byMail }] = await Promise.all([
      db.from("cr_rate").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash + ":login").gte("created_at", day),
      db.from("cr_rate").select("id", { count: "exact", head: true }).eq("ip_hash", mailHash + ":login").gte("created_at", hour),
    ]);
    if ((byIp ?? 0) >= 10 || (byMail ?? 0) >= 4) return json({ error: "Too many sign-in requests. Please wait a little and try again." }, 429);
    await db.from("cr_rate").insert([{ ip_hash: ipHash + ":login" }, { ip_hash: mailHash + ":login" }]);
    await db.auth.admin.createUser({ email, email_confirm: true }); // fails harmlessly if the account exists
    const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
    if (error || !data?.properties?.hashed_token) { console.error("generateLink", error); return json({ error: "Could not create a sign-in link." }, 500); }
    const link = `${SITE}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=magiclink`;
    const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f6f8f8;font-family:Arial,Helvetica,sans-serif;color:#14161a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#fff;border:1px solid #d9dee0;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td style="padding:32px">
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:26px;margin:0 0 16px">Sign in to ClerkReady</h1>
<p style="font-size:16px;line-height:1.6;margin:0 0 24px">Use the button below to sign in. The link works once and expires in one hour.</p>
<p style="margin:0 0 24px"><a href="${link}" style="display:inline-block;background:#0b5d63;color:#fff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 22px;border-radius:8px">Sign in to ClerkReady</a></p>
<p style="font-size:14px;line-height:1.6;color:#4d5458;margin:0">If you did not ask to sign in, you can ignore this email.</p>
</td></tr></table>
<p style="font-size:12px;color:#4d5458;margin:16px 0 0">ClerkReady, Swiss Digital Studio, Route de Derborence 28, 1976 Aven, Switzerland</p>
</td></tr></table></body></html>`;
    const text = `Sign in to ClerkReady\n\nOpen this link to sign in (works once, expires in one hour):\n${link}\n\nIf you did not ask to sign in, you can ignore this email.`;
    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "ClerkReady <login@getclerkready.com>", to: [email], subject: "Your ClerkReady sign-in link", html, text }),
    });
    if (!sent.ok) { console.error("resend", sent.status, await sent.text()); return json({ error: "Could not send the email. Please try again." }, 502); }
    return json({ ok: true });
  }

  // ----- Conversion -----
  // A signed-in user sends their session token; the anonymous key is ignored here.
  let userId: string | null = null;
  const bearer = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (bearer && bearer.split(".").length === 3) {
    const { data } = await db.auth.getUser(bearer);
    userId = data?.user?.id ?? null;
  }
  let profileOrg = "";
  let monthlyQuota: number | null = null; // paid plans count documents per calendar month instead of per day
  if (userId) {
    const { data } = await db.from("cr_profiles").select("organization,plan,sub_status").eq("user_id", userId).maybeSingle();
    profileOrg = data?.organization ?? "";
    if (data?.plan && ["active", "trialing", "past_due"].includes(data.sub_status ?? "")) {
      monthlyQuota = ({ starter: 10, district: 40, town: Infinity } as Record<string, number>)[data.plan] ?? null;
    }
  }
  const struct = String(body.text ?? "");
  const plain = String(body.plain ?? "");
  // Scanned pages arrive as JPEG images (rendered in the browser) and are read by the model.
  const images = (Array.isArray(body.images) ? body.images : []).slice(0, MAX_IMAGES)
    .map((im: { page?: unknown; data?: unknown }) => ({ page: Number(im?.page), data: String(im?.data ?? "") }))
    .filter((im) => Number.isFinite(im.page) && im.data.length > 100 && im.data.length <= MAX_IMAGE_B64 && /^[A-Za-z0-9+/=]+$/.test(im.data.slice(0, 200)));
  if (plain.replace(/\s/g, "").length < 40 && !images.length) return json({ error: "This PDF has no readable text. It is probably a scan." }, 400);
  if (struct.length > MAX_CHARS) return json({ error: "This document is too long for the free version (about 12 pages max)." }, 413);

  const apiKey = claudeKey();
  if (!apiKey) return json({ error: "The conversion service is not configured yet (missing AI key)." }, 503);

  if (userId && monthlyQuota !== null && Number.isFinite(monthlyQuota)) {
    const start = new Date(); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0);
    const { count: used } = await db.from("cr_documents").select("slug", { count: "exact", head: true })
      .eq("user_id", userId).gte("created_at", start.toISOString());
    if ((used ?? 0) >= monthlyQuota) {
      return json({ error: `Your plan includes ${monthlyQuota} documents a month and you have used them all. Upgrade in Manage billing, or write to us.` }, 429);
    }
  }
  const since = new Date(Date.now() - 864e5).toISOString();
  const rateKey = userId ? "user:" + userId : ipHash;
  const limit = userId ? ACCOUNT_DAILY_LIMIT : DAILY_LIMIT;
  const { count } = await db.from("cr_rate").select("id", { count: "exact", head: true })
    .eq("ip_hash", rateKey).gte("created_at", since);
  if ((count ?? 0) >= limit) {
    return json({ error: userId
      ? `Your account converts ${limit} documents a day during the pilot. Write to us if you need more.`
      : `The free version converts ${limit} documents a day. Sign in or request a pilot account for more.` }, 429);
  }
  const { count: total } = await db.from("cr_rate").select("id", { count: "exact", head: true })
    .not("ip_hash", "like", "%:l%").gte("created_at", since);
  if (monthlyQuota === null && (total ?? 0) >= GLOBAL_DAILY_LIMIT) {
    return json({ error: "The free service has reached its daily capacity. Please try again tomorrow or request a pilot account." }, 429);
  }
  await db.from("cr_rate").insert({ ip_hash: rateKey });

  let out: { title?: string; lang?: string; html?: string; notes?: string[] };
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: images.length ? 32000 : 16000,
        system: PROMPT,
        messages: [{ role: "user", content: [
          { type: "text", text: "INPUT:\n" + (struct || "(no text layer)") + (images.length ? `\n\nThe following pages are scans with no text layer and are given as images: ${images.map((i) => "p" + i.page).join(", ")}.` : "") },
          ...images.flatMap((im) => [
            { type: "text", text: `Image of page ${im.page}:` },
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: im.data } },
          ]),
        ] }],
      }),
    });
    if (!r.ok) {
      console.error("anthropic", r.status, await r.text());
      return json({ error: "The AI service is busy. Please try again in a minute." }, 502);
    }
    const data = await r.json();
    const txt: string = (data.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
    const m = txt.match(/\{[\s\S]*\}/);
    out = JSON.parse(m ? m[0] : txt);
  } catch (e) {
    console.error("convert", e);
    return json({ error: "The AI returned an unreadable answer. Please try again." }, 502);
  }
  if (!out?.html) return json({ error: "The AI returned no page. Please try again." }, 502);

  const html = roughClean(String(out.html));
  const src = words(plain), res = words(textOf(html));
  // Words split by a broken text layer ("regu lar") and joined again by the AI are repairs, not changes.
  const flat = (t: string) => t.toLowerCase().replace(/[^a-z0-9\u00e0-\u00ff]/g, "");
  const flatSrc = flat(plain), flatOut = flat(textOf(html));
  const missing = [...src].filter((w) => !res.has(w) && !flatOut.includes(w)).slice(0, 60);
  // Text read from images cannot be compared with a text layer, so "added" is only checked without scans.
  const added = images.length ? [] : [...res].filter((w) => !src.has(w) && !flatSrc.includes(w) && w !== "checked").slice(0, 60);
  const title = String(out.title ?? "Document").slice(0, 200);
  const lang = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(String(out.lang ?? "")) ? String(out.lang) : "en";
  const emptyPages = Array.isArray(body.emptyPages) ? (body.emptyPages as unknown[]).map(Number).filter(Number.isFinite).slice(0, 50) : [];
  const notes = Array.isArray(out.notes) ? out.notes.map((n) => String(n).slice(0, 300)).slice(0, 8) : [];
  const slug = slugify(title);

  const { error } = await db.from("cr_documents").insert({
    slug, title, lang, html, user_id: userId,
    organization: (String(body.organization ?? "").trim() || profileOrg).slice(0, 200) || null,
    file_name: String(body.fileName ?? "").slice(0, 200) || null,
    source_words: src.size, missing_words: missing, added_words: added,
    empty_pages: emptyPages, notes, pages: Number(body.pages) || null, model: MODEL,
    ocr_pages: images.map((i) => i.page),
  });
  if (error) { console.error("insert", error); return json({ error: "Could not save the result." }, 500); }
  return json({ slug });
});
