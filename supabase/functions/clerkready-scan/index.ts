// ClerkReady free PDF scanner endpoint (logic in scan.ts).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { cors, json, safeUrl, scanSite } from "./scan.ts";
import { checkQuota, convertPdf, UserError } from "./convert.ts";
import { runDue, runWatch } from "./watch.ts";

const HOURLY_PER_IP = 6, DAILY_GLOBAL = 300;
const OWNER_ID = "b457775e-47f9-401e-a453-e33268db1533";
function serviceKey(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try { const v = Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"))[0]; if (typeof v === "string") return v; } catch { /* none */ }
  return "";
}
async function sha(s: string) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }

  // Daily automatic conversion, called every hour by pg_cron with the key stored in cr_settings.
  if (body.action === "watch-run") {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), { auth: { persistSession: false } });
    const { data: setting } = await db.from("cr_settings").select("value").eq("key", "cron_key").maybeSingle();
    if (!setting?.value || req.headers.get("x-cron-key") !== setting.value) return json({ error: "forbidden" }, 403);
    EdgeRuntime.waitUntil(runDue(db).then((r) => console.log("watch-run", JSON.stringify(r)), (e) => console.error("watch-run", e)));
    return json({ started: true }, 202);
  }

  // First check right after a signed-in user adds a page to watch.
  if (body.action === "watch-now") {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), { auth: { persistSession: false } });
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return json({ error: "Please sign in again." }, 401);
    const { data: w } = await db.from("cr_watches").select("id,user_id,url,seen,label").eq("id", String(body.id ?? "")).eq("user_id", user.id).maybeSingle();
    if (!w) return json({ error: "Not found." }, 404);
    if (w.seen !== null) return json({ started: false });
    // Claim the first run so a double click or the hourly job does not convert twice.
    const { data: claimed } = await db.from("cr_watches").update({ last_checked_at: new Date().toISOString() }).eq("id", w.id).is("last_checked_at", null).select("id");
    if (!claimed?.length) return json({ started: false });
    EdgeRuntime.waitUntil(runWatch(db, w).then(() => {}, (e) => console.error("watch-now", e)));
    return json({ started: true }, 202);
  }

  // Convert one PDF published on the web (API key required; used to prepare outreach demos).
  if (body.action === "convert") {
    const key = req.headers.get("x-clerkready-key") ?? "";
    if (!/^crk_[a-f0-9]{48}$/.test(key)) return json({ error: "Missing or invalid API key." }, 401);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), { auth: { persistSession: false } });
    const { data: k } = await db.from("cr_api_keys").select("id,user_id").eq("key_hash", await sha(key)).maybeSingle();
    if (!k) return json({ error: "This API key is not valid." }, 401);
    await db.from("cr_api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", k.id);
    const u = safeUrl(String(body.url ?? ""));
    if (!u) return json({ error: "Invalid address." }, 400);
    try {
      // The owner's account prepares demos for outreach without the daily account limit.
      const org = k.user_id === OWNER_ID ? "" : await checkQuota(db, k.user_id);
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; ClerkReady/1.0; +https://www.getclerkready.com)" }, signal: ctl.signal }).finally(() => clearTimeout(t));
      if (!r.ok) return json({ error: `The PDF could not be downloaded (${r.status}).` }, 422);
      const bytes = new Uint8Array(await r.arrayBuffer());
      let name = u.pathname.split("/").pop() || "document.pdf"; try { name = decodeURIComponent(name); } catch { /* keep */ }
      return json(await convertPdf(db, k.user_id, bytes, name.slice(0, 200), "web", String(body.organization ?? "").slice(0, 120) || org));
    } catch (e) {
      if (e instanceof UserError) return json({ error: e.message }, 422);
      console.error("url convert", e);
      return json({ error: "The conversion failed. Please try again." }, 502);
    }
  }

  const start = safeUrl(String(body.url ?? "").trim());
  if (!start) return json({ error: "Enter the address of a public website, for example www.yourdistrict.org." }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), { auth: { persistSession: false } });
  const xff = (req.headers.get("x-forwarded-for") ?? "").split(",").map((v) => v.trim()).filter(Boolean);
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? xff[xff.length - 1] ?? "unknown";
  const ipKey = (await sha("clerkready:" + ip)) + ":scan";
  const hour = new Date(Date.now() - 36e5).toISOString(), day = new Date(Date.now() - 864e5).toISOString();
  const [{ count: mine }, { count: all }] = await Promise.all([
    db.from("cr_rate").select("id", { count: "exact", head: true }).eq("ip_hash", ipKey).gte("created_at", hour),
    db.from("cr_rate").select("id", { count: "exact", head: true }).like("ip_hash", "%:scan").gte("created_at", day),
  ]);
  if ((mine ?? 0) >= HOURLY_PER_IP) return json({ error: "You have run several scans in the last hour. Please try again a little later." }, 429);
  if ((all ?? 0) >= DAILY_GLOBAL) return json({ error: "The scanner is very busy today. Please try again tomorrow." }, 429);
  await db.from("cr_rate").insert({ ip_hash: ipKey });

  try {
    const result = await scanSite(start);
    // Kept for the owner's dashboard when the table exists; ignored otherwise.
    await db.from("cr_scans").insert({ host: result.host, pdf_count: result.pdfCount, failing: result.failing, checked: result.checked.length, risk: result.risk }).then(() => {}, () => {});
    return json(result);
  } catch (e) {
    console.error("scan", e);
    return json({ error: "We could not scan this website. Check the address and try again." }, 502);
  }
});
