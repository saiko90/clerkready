// ClerkReady server-side conversions for PDFs that do not come through the browser:
//  - email: a clerk sends or forwards a PDF to their private address (<token>@in.getclerkready.com);
//    Resend calls this function (email.received), we fetch the attachments, convert them and reply with the links.
//  - wordpress: the WordPress plugin posts a PDF with the site's API key and gets the accessible page back.
// The PDF goes to Claude as a document (it sees layout and scanned pages); the text layer, read with unpdf,
// is used for the "no word lost or added" check.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { extractText, getDocumentProxy } from "npm:unpdf@1";

const MODEL = Deno.env.get("CLERKREADY_MODEL") ?? "claude-sonnet-5-5";
const SITE = "https://www.getclerkready.com";
const ACCOUNT_DAILY_LIMIT = Number(Deno.env.get("CLERKREADY_ACCOUNT_DAILY_LIMIT") ?? "30");
const MAX_PDF_BYTES = 15 * 1024 * 1024;
const MAX_PAGES = 20;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-clerkready-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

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
function serviceKey(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try { const v = Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"))[0]; if (typeof v === "string") return v; } catch { /* none */ }
  return "";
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
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

class UserError extends Error {}

// Plan quota or pilot daily limit, shared with browser conversions.
async function checkQuota(db: SupabaseClient, userId: string) {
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

async function convertPdf(db: SupabaseClient, userId: string, bytes: Uint8Array, fileName: string, source: "email" | "wordpress", organization: string) {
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

// ----- Email -----
async function verifySvix(req: Request, raw: string) {
  const secret = Deno.env.get("RESEND_INBOUND_SECRET") ?? "";
  const id = req.headers.get("svix-id"), ts = req.headers.get("svix-timestamp"), sig = req.headers.get("svix-signature") ?? "";
  if (!secret || !id || !ts || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const keyBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${raw}`)));
  const expected = b64(mac);
  return sig.split(" ").some((s) => s.split(",")[1] === expected);
}
function resendKey() { return Deno.env.get("RESEND_FULL_API_KEY") ?? Deno.env.get("RESEND_API_KEY") ?? ""; }
async function resend(path: string) {
  const r = await fetch(`https://api.resend.com/${path}`, { headers: { Authorization: `Bearer ${resendKey()}` } });
  if (!r.ok) throw new Error(`resend ${path} ${r.status} ${await r.text()}`);
  return r.json();
}
async function reply(to: string, subject: string, bodyHtml: string, bodyText: string) {
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f6f8f8;font-family:Arial,Helvetica,sans-serif;color:#14161a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:560px;background:#fff;border:1px solid #d9dee0;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td style="padding:32px">${bodyHtml}</td></tr></table>
<p style="font-size:12px;color:#4d5458;margin:16px 0 0">ClerkReady, Swiss Digital Studio, Route de Derborence 28, 1976 Aven, Switzerland</p>
</td></tr></table></body></html>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "ClerkReady <docs@getclerkready.com>", to: [to], subject, html, text: bodyText }),
  });
  if (!r.ok) console.error("reply", r.status, await r.text());
}
const addr = (s: string) => (s.match(/<([^>]+)>/)?.[1] ?? s).trim().toLowerCase();

// Personal mailboxes on the domain are forwarded to the owner's own address (read from the owner account; reply-to = original sender).
const OWNER_ID = "b457775e-47f9-401e-a453-e33268db1533";
const PERSONAL = /^(michael|hello|contact|support|sales|info)@getclerkready\.com$/;

async function forwardEmail(db: SupabaseClient, emailId: string, email: Record<string, unknown>, fromRaw: string, from: string) {
  const { data: owner } = await db.auth.admin.getUserById(OWNER_ID);
  const forwardTo = owner?.user?.email;
  if (!forwardTo) { console.error("forward: owner address not found"); return; }
  let attachments: { filename: string; path: string }[] = [];
  try {
    const list = await resend(`emails/receiving/${emailId}/attachments`);
    attachments = (list.data ?? []).slice(0, 10).map((a: { filename?: string; download_url: string }) => ({ filename: a.filename ?? "attachment", path: a.download_url }));
  } catch (e) { console.error("forward attachments", e); }
  const name = (fromRaw.match(/^\s*"?([^"<]+?)"?\s*</)?.[1] ?? from).replace(/[<>"]/g, "").slice(0, 60);
  const subject = String(email.subject ?? "(no subject)");
  const head = `From: ${fromRaw}\nTo: ${(email.to as string[] ?? []).join(", ")}\n\n`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: `${name} via ClerkReady <forward@getclerkready.com>`, to: [forwardTo], reply_to: [from], subject,
      text: head + String(email.text ?? ""),
      ...(email.html ? { html: `<p style="font:12px Arial;color:#555">From: ${esc(fromRaw)}<br>To: ${esc((email.to as string[] ?? []).join(", "))}</p><hr>${email.html}` } : {}),
      ...(attachments.length ? { attachments } : {}),
    }),
  });
  if (!r.ok) console.error("forward", r.status, await r.text());
}

async function handleEmail(db: SupabaseClient, emailId: string) {
  const email = await resend(`emails/receiving/${emailId}`);
  const from = addr(String(email.from ?? ""));
  const tos: string[] = [...(email.to ?? []), ...(email.cc ?? [])].map((t: string) => addr(String(t)));
  if (from && tos.some((t) => PERSONAL.test(t))) { await forwardEmail(db, emailId, email, String(email.from ?? ""), from); return; }
  let token = "";
  for (const t of tos) { const m = t.match(/^(?:agenda[-+.])?([a-z0-9]{10})@/); if (m) { token = m[1]; break; } }
  if (!token || !from) return;
  const { data: prof } = await db.from("cr_profiles").select("user_id,organization").eq("inbox_token", token).maybeSingle();
  if (!prof) return; // unknown address: ignore silently
  const list = await resend(`emails/receiving/${emailId}/attachments`);
  const pdfs = (list.data ?? []).filter((a: { content_type?: string; filename?: string }) => /pdf/i.test(a.content_type ?? "") || /\.pdf$/i.test(a.filename ?? "")).slice(0, 3);
  if (!pdfs.length) {
    await reply(from, "No PDF found in your email", `<h1 style="font-family:Georgia,serif;font-weight:400;font-size:24px;margin:0 0 12px">We did not find a PDF</h1><p style="font-size:16px;line-height:1.6">Attach the agenda, minutes or notice as a PDF file and send it again to this address.</p>`, "We did not find a PDF. Attach the document as a PDF file and send it again.");
    return;
  }
  const rows: string[] = [], lines: string[] = [];
  for (const a of pdfs) {
    try {
      const org = await checkQuota(db, prof.user_id);
      const bin = new Uint8Array(await (await fetch(a.download_url)).arrayBuffer());
      const r = await convertPdf(db, prof.user_id, bin, a.filename ?? "document.pdf", "email", prof.organization ?? org);
      rows.push(`<li style="margin:0 0 14px"><strong>${esc(r.title)}</strong><br><a href="${r.url}" style="color:#0b5d63">Open the accessible page</a> · <a href="${r.report_url}" style="color:#0b5d63">${r.todo ? `${r.todo} thing${r.todo > 1 ? "s" : ""} to check` : "Report"}</a></li>`);
      lines.push(`${r.title}\nPage: ${r.url}\nReport: ${r.report_url}`);
    } catch (e) {
      const msg = e instanceof UserError ? e.message : "The conversion failed. Please try again, or upload it at getclerkready.com.";
      console.error("email convert", e);
      rows.push(`<li style="margin:0 0 14px"><strong>${esc(a.filename ?? "PDF")}</strong><br><span style="color:#b3261e">${esc(msg)}</span></li>`);
      lines.push(`${a.filename}: ${msg}`);
    }
  }
  await reply(from, pdfs.length > 1 ? "Your accessible pages are ready" : "Your accessible page is ready",
    `<h1 style="font-family:Georgia,serif;font-weight:400;font-size:24px;margin:0 0 12px">Here is your accessible version</h1><ul style="padding-left:18px;font-size:16px;line-height:1.5">${rows.join("")}</ul><p style="font-size:14px;color:#4d5458;line-height:1.6;margin:16px 0 0">Add the page link next to the PDF on your website. All your documents are in <a href="${SITE}/dashboard/documents" style="color:#0b5d63">your workspace</a>.</p>`,
    `Here is your accessible version\n\n${lines.join("\n\n")}\n\nAll your documents: ${SITE}/dashboard/documents`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), { auth: { persistSession: false } });

  // Resend inbound webhook: answer at once, convert in the background.
  if (req.headers.get("svix-id")) {
    const raw = await req.text();
    if (!(await verifySvix(req, raw))) return json({ error: "bad signature" }, 400);
    const evt = JSON.parse(raw);
    if (evt.type === "email.received" && evt.data?.email_id) {
      EdgeRuntime.waitUntil(handleEmail(db, String(evt.data.email_id)).catch((e) => console.error("email", e)));
    }
    return json({ received: true });
  }

  // WordPress plugin (or any API client) with an API key.
  const key = req.headers.get("x-clerkready-key") ?? "";
  if (!/^crk_[a-f0-9]{48}$/.test(key)) return json({ error: "Missing or invalid API key." }, 401);
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const { data: k } = await db.from("cr_api_keys").select("id,user_id").eq("key_hash", hash).maybeSingle();
  if (!k) return json({ error: "This API key is not valid. Create a new one in your ClerkReady workspace." }, 401);
  await db.from("cr_api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", k.id);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  if (body.action === "ping") {
    const { data: p } = await db.from("cr_profiles").select("organization").eq("user_id", k.user_id).maybeSingle();
    return json({ ok: true, organization: p?.organization ?? null });
  }
  try {
    const pdf = String(body.pdf ?? "");
    if (!pdf) return json({ error: "No PDF received." }, 400);
    const bytes = Uint8Array.from(atob(pdf), (c) => c.charCodeAt(0));
    const org = await checkQuota(db, k.user_id);
    const r = await convertPdf(db, k.user_id, bytes, String(body.fileName ?? "document.pdf"), "wordpress", org);
    return json(r);
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message }, 422);
    console.error("api convert", e);
    return json({ error: "The conversion failed. Please try again." }, 502);
  }
});
