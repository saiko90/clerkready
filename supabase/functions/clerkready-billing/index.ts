// ClerkReady billing: Stripe Checkout and customer portal for signed-in users, subscriptions paid by invoice
// (purchase orders), and the Stripe webhook that keeps each profile's plan in sync.
// Products and prices are created on first use (fixed product ids + lookup keys), so the Stripe account needs no setup.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://www.getclerkready.com";
const PLANS = {
  starter: { name: "ClerkReady Starter", month: 4900, year: 49000, docs: "10 documents a month" },
  district: { name: "ClerkReady District", month: 9900, year: 99000, docs: "40 documents a month" },
  town: { name: "ClerkReady Town", month: 14900, year: 149000, docs: "Unlimited documents" },
} as const;
type Plan = keyof typeof PLANS;
type Interval = "month" | "year";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function serviceKey(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try {
    const v = Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"))[0];
    if (typeof v === "string") return v;
  } catch { /* none */ }
  return "";
}

// Minimal Stripe REST client (form-encoded, nested keys as a[b][c]).
function form(obj: Record<string, unknown>, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((item, i) => typeof item === "object" ? form(item as Record<string, unknown>, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(item)));
    else if (typeof v === "object") form(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}
async function stripe(method: string, path: string, params?: Record<string, unknown>) {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) throw new Error("not-configured");
  const url = `https://api.stripe.com/v1/${path}` + (method === "GET" && params ? `?${form(params)}` : "");
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": "2024-06-20" },
    body: method === "GET" || !params ? undefined : form(params),
  });
  const data = await r.json();
  if (!r.ok) { const e = new Error(data?.error?.message ?? "stripe"); (e as Error & { status?: number }).status = r.status; throw e; }
  return data;
}

async function priceId(plan: Plan, interval: Interval): Promise<string> {
  const lookup = `clerkready_${plan}_${interval}`;
  const found = await stripe("GET", "prices", { "lookup_keys[]": lookup, active: true, limit: 1 });
  if (found.data?.[0]?.id) return found.data[0].id;
  const productId = `clerkready_${plan}`;
  try { await stripe("GET", `products/${productId}`); }
  catch { await stripe("POST", "products", { id: productId, name: PLANS[plan].name, description: PLANS[plan].docs }); }
  const p = await stripe("POST", "prices", {
    product: productId, currency: "usd", unit_amount: PLANS[plan][interval], lookup_key: lookup,
    recurring: { interval }, tax_behavior: "unspecified",
  });
  return p.id;
}

// Writes the subscription's current state to the profile. Always re-reads it from Stripe, because webhook
// events can arrive out of order (an old "incomplete" event after the newer "active" one).
async function syncSubscription(db: ReturnType<typeof createClient>, subId: string) {
  const sub = await stripe("GET", `subscriptions/${subId}`);
  const item = sub.items?.data?.[0];
  const m = String(item?.price?.lookup_key ?? "").match(/^clerkready_(starter|district|town)_(month|year)$/);
  const end = sub.current_period_end ?? item?.current_period_end;
  await db.from("cr_profiles").update({
    stripe_subscription_id: sub.id, sub_status: sub.status, plan: m?.[1] ?? null, billing_interval: m?.[2] ?? null,
    current_period_end: end ? new Date(end * 1000).toISOString() : null, collection_method: sub.collection_method ?? null,
  }).eq("stripe_customer_id", sub.customer);
  return sub;
}

async function hmacHex(secret: string, payload: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function verifyStripe(req: Request, raw: string): Promise<boolean> {
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const header = req.headers.get("stripe-signature") ?? "";
  if (!secret || !header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]).filter((p) => p.length === 2 && p[0] === "t"));
  const t = parts.t;
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const expected = await hmacHex(secret, `${t}.${raw}`);
  return sigs.some((s) => s.length === expected.length && s === expected);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), { auth: { persistSession: false } });

  // ----- Stripe webhook -----
  if (req.headers.get("stripe-signature")) {
    const raw = await req.text();
    if (!(await verifyStripe(req, raw))) return json({ error: "bad signature" }, 400);
    const evt = JSON.parse(raw);
    const obj = evt.data?.object ?? {};
    try {
      if (evt.type?.startsWith("customer.subscription.") && obj.id) await syncSubscription(db, obj.id);
    } catch (e) { console.error("webhook", e); return json({ error: "update failed" }, 500); }
    return json({ received: true });
  }

  // ----- Signed-in actions -----
  const bearer = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = bearer.split(".").length === 3 ? await db.auth.getUser(bearer) : { data: { user: null } };
  const user = auth?.user;
  if (!user) return json({ error: "Please sign in first." }, 401);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }

  try {
    const { data: prof } = await db.from("cr_profiles").select("*").eq("user_id", user.id).maybeSingle();
    const org = String(body.organization ?? prof?.organization ?? "").trim().slice(0, 200);

    // Reuse one Stripe customer per user.
    const customer = async (extra: Record<string, unknown> = {}) => {
      if (prof?.stripe_customer_id) {
        if (Object.keys(extra).length) await stripe("POST", `customers/${prof.stripe_customer_id}`, extra);
        return prof.stripe_customer_id as string;
      }
      const c = await stripe("POST", "customers", { email: user.email, name: org || undefined, metadata: { user_id: user.id, app: "clerkready" }, ...extra });
      await db.from("cr_profiles").upsert({ user_id: user.id, organization: prof?.organization ?? (org || null), stripe_customer_id: c.id });
      return c.id as string;
    };
    const active = prof?.stripe_subscription_id && ["active", "trialing", "past_due", "incomplete"].includes(prof?.sub_status ?? "");

    // Called by the dashboard right after Checkout, so the plan shows without waiting for the webhook.
    if (body.action === "sync") {
      if (!prof?.stripe_customer_id) return json({ ok: true });
      const sessionId = String(body.sessionId ?? "");
      let subId = prof.stripe_subscription_id as string | null;
      if (/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
        const cs = await stripe("GET", `checkout/sessions/${sessionId}`);
        if (cs.customer !== prof.stripe_customer_id) return json({ error: "Not your checkout." }, 403);
        subId = cs.subscription ?? subId;
      }
      if (!subId) return json({ ok: true });
      const sub = await syncSubscription(db, subId);
      return json({ ok: true, status: sub.status });
    }

    if (body.action === "portal") {
      if (!prof?.stripe_customer_id) return json({ error: "No billing account yet." }, 400);
      const s = await stripe("POST", "billing_portal/sessions", { customer: prof.stripe_customer_id, return_url: `${SITE}/dashboard` });
      return json({ url: s.url });
    }

    const plan = String(body.plan) as Plan, interval = String(body.interval) as Interval;
    if (!(plan in PLANS) || !["month", "year"].includes(interval)) return json({ error: "Unknown plan." }, 400);
    if (active) return json({ error: "You already have a subscription. Use Manage billing to change it." }, 409);
    const price = await priceId(plan, interval);

    if (body.action === "checkout") {
      const cust = await customer();
      const s = await stripe("POST", "checkout/sessions", {
        mode: "subscription", customer: cust, line_items: [{ price, quantity: 1 }],
        success_url: `${SITE}/dashboard?billing=success&session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${SITE}/dashboard?billing=cancel`,
        allow_promotion_codes: true, billing_address_collection: "required",
        customer_update: { address: "auto", name: "auto" },
        subscription_data: { metadata: { user_id: user.id, app: "clerkready" } },
      });
      return json({ url: s.url });
    }

    if (body.action === "invoice") {
      // For purchase orders: Stripe emails an invoice payable by card or bank transfer within 30 days.
      const billingEmail = String(body.billingEmail ?? "").trim().slice(0, 200);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billingEmail)) return json({ error: "Please enter a valid billing email." }, 400);
      const po = String(body.po ?? "").trim().slice(0, 80);
      const cust = await customer({ email: billingEmail, name: org || undefined });
      const sub = await stripe("POST", "subscriptions", {
        customer: cust, items: [{ price }], collection_method: "send_invoice", days_until_due: 30,
        metadata: { user_id: user.id, app: "clerkready", po: po || undefined },
        ...(po ? { description: `PO ${po}` } : {}),
      });
      await db.from("cr_profiles").update({
        stripe_subscription_id: sub.id, sub_status: sub.status, plan, billing_interval: interval, collection_method: "send_invoice",
      }).eq("user_id", user.id);
      return json({ ok: true });
    }
    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    const msg = (e as Error).message;
    if (msg === "not-configured") return json({ error: "Billing is not available yet. Please try again later." }, 503);
    console.error("billing", e);
    return json({ error: "Billing error: " + msg }, 502);
  }
});
