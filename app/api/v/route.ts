import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";

// First-party page view counter: no cookie, no IP stored. The visitor id is a hash of
// IP + browser + the day, so it changes every day and cannot follow anyone over time.
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios/i;
const SKIP = /^\/(admin|dashboard|account|auth|api)(\/|$)/;
const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

export async function POST(req: Request) {
  try {
    const ua = req.headers.get("user-agent") ?? "";
    if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });
    const body = await req.json().catch(() => ({}));
    const path = String(body.p ?? "").split("?")[0].slice(0, 200);
    if (!path.startsWith("/") || SKIP.test(path)) return new Response(null, { status: 204 });
    let referrer: string | null = null;
    try {
      const h = new URL(String(body.r ?? "")).hostname.replace(/^www\./, "");
      if (h && !h.endsWith("getclerkready.com")) referrer = h.slice(0, 120);
    } catch { /* no referrer */ }
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
    const day = new Date().toISOString().slice(0, 10);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`clerkready|${day}|${ip}|${ua}`));
    const visitor = [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
    const country = (req.headers.get("x-vercel-ip-country") ?? "").slice(0, 2) || null;
    const device = /mobi|android|iphone|ipad/i.test(ua) ? "mobile" : "desktop";
    await db.from("cr_pageviews").insert({ path, referrer, country, visitor, device });
  } catch { /* never break the page for stats */ }
  return new Response(null, { status: 204 });
}
