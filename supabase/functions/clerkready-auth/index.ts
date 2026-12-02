// ClerkReady accounts: sign-up with email + password, password reset, account deletion.
// Confirmation and reset emails are generated here and sent through Resend with ClerkReady branding, so the shared
// Supabase project's auth email templates and redirect settings stay untouched. Answers never reveal whether an
// address already has an account.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://www.getclerkready.com";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function serviceKey(): string {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (k) return k;
  try {
    const v = Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"))[0];
    if (typeof v === "string") return v;
  } catch { /* none */ }
  return "";
}
async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

async function sendMail(to: string, subject: string, heading: string, intro: string, button: string, link: string, outro: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) throw new Error("mail-not-configured");
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f6f8f8;font-family:Arial,Helvetica,sans-serif;color:#14161a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#fff;border:1px solid #d9dee0;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td style="padding:32px">
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:26px;margin:0 0 16px">${esc(heading)}</h1>
<p style="font-size:16px;line-height:1.6;margin:0 0 24px">${esc(intro)}</p>
<p style="margin:0 0 24px"><a href="${link}" style="display:inline-block;background:#0b5d63;color:#fff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 22px;border-radius:8px">${esc(button)}</a></p>
<p style="font-size:14px;line-height:1.6;color:#4d5458;margin:0">${esc(outro)}</p>
</td></tr></table>
<p style="font-size:12px;color:#4d5458;margin:16px 0 0">ClerkReady, Swiss Digital Studio, Route de Derborence 28, 1976 Aven, Switzerland</p>
</td></tr></table></body></html>`;
  const text = `${heading}\n\n${intro}\n${button}: ${link}\n\n${outro}`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "ClerkReady <login@getclerkready.com>", to: [to], subject, html, text }),
  });
  if (!r.ok) { console.error("resend", r.status, await r.text()); throw new Error("mail-failed"); }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), { auth: { persistSession: false } });
  const xff = (req.headers.get("x-forwarded-for") ?? "").split(",").map((v) => v.trim()).filter(Boolean);
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? xff[xff.length - 1] ?? "unknown";
  const ipHash = await sha("clerkready:" + ip);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }

  // Rate limits share cr_rate; the ":l" prefix keeps these out of the conversion capacity count.
  const limited = async (suffix: string, max: number) => {
    const { count } = await db.from("cr_rate").select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash + suffix).gte("created_at", new Date(Date.now() - 864e5).toISOString());
    if ((count ?? 0) >= max) return true;
    await db.from("cr_rate").insert({ ip_hash: ipHash + suffix });
    return false;
  };

  try {
    if (body.action === "signup") {
      const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
      const password = String(body.password ?? "");
      const organization = String(body.organization ?? "").trim().slice(0, 200);
      if (!EMAIL_RE.test(email)) return json({ error: "Please enter a valid email address." }, 400);
      if (password.length < 10 || password.length > 72) return json({ error: "Choose a password of at least 10 characters." }, 400);
      if (await limited(":lsignup", 8)) return json({ error: "Too many attempts today. Please try again tomorrow." }, 429);
      const { data, error } = await db.auth.admin.generateLink({ type: "signup", email, password, options: { data: { organization, app: "clerkready" } } });
      if (error && !/already|registered|exists/i.test(error.message)) {
        console.error("signup", error);
        return json({ error: /password/i.test(error.message) ? error.message : "Could not create the account. Please try again." }, 400);
      }
      if (error || !data?.properties?.hashed_token) {
        // The address already has an account: tell the owner by email, not the visitor.
        await sendMail(email, "You already have a ClerkReady account", "You already have an account",
          "Someone (probably you) tried to create a ClerkReady account with this email address, which already has one. You can sign in, or reset your password if you forgot it.",
          "Sign in to ClerkReady", `${SITE}/login`, "If this was not you, you can ignore this email.");
        return json({ ok: true });
      }
      const link = `${SITE}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=signup`;
      await sendMail(email, "Confirm your ClerkReady account", "Confirm your email",
        "Thanks for creating a ClerkReady account. Confirm your email address to finish. The link expires in 24 hours.",
        "Confirm my email", link, "If you did not create an account, you can ignore this email.");
      return json({ ok: true });
    }

    if (body.action === "reset") {
      const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
      if (!EMAIL_RE.test(email)) return json({ error: "Please enter a valid email address." }, 400);
      if (await limited(":lreset", 8)) return json({ error: "Too many attempts today. Please try again tomorrow." }, 429);
      const { data, error } = await db.auth.admin.generateLink({ type: "recovery", email });
      if (!error && data?.properties?.hashed_token) {
        const link = `${SITE}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery`;
        await sendMail(email, "Reset your ClerkReady password", "Reset your password",
          "Use the button below to choose a new password. The link works once and expires in one hour.",
          "Choose a new password", link, "If you did not ask for this, you can ignore this email; your password stays the same.");
      }
      return json({ ok: true });
    }

    if (body.action === "delete_account") {
      const bearer = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      const { data: auth } = bearer.split(".").length === 3 ? await db.auth.getUser(bearer) : { data: { user: null } };
      const user = auth?.user;
      if (!user) return json({ error: "Please sign in first." }, 401);
      const { data: prof } = await db.from("cr_profiles").select("sub_status").eq("user_id", user.id).maybeSingle();
      if (["active", "trialing", "past_due", "incomplete"].includes(prof?.sub_status ?? "")) {
        return json({ error: "Please cancel your subscription in Manage billing first, then delete your account." }, 409);
      }
      await db.from("cr_documents").delete().eq("user_id", user.id);
      await db.from("cr_profiles").delete().eq("user_id", user.id);
      // The Supabase project is shared with other apps: only remove the sign-in itself when ClerkReady created it.
      if (user.user_metadata?.app === "clerkready") {
        const { error } = await db.auth.admin.deleteUser(user.id);
        if (error) { console.error("deleteUser", error); return json({ error: "Could not delete the account. Please write to us." }, 500); }
      }
      return json({ ok: true });
    }
    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    const m = (e as Error).message;
    console.error("auth", e);
    return json({ error: m.startsWith("mail-") ? "Could not send the email. Please try again." : "Something went wrong. Please try again." }, 500);
  }
});
