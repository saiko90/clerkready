import { cache } from "react";
import { serverClient } from "@/lib/supabase/server";

// Owner accounts that see the admin dashboard (the database checks this list again).
export const ADMIN_EMAILS = ["m.kaeser90@gmail.com", "mkaeser90@gmail.com", "michael@getclerkready.com"];
export const isAdmin = (email?: string | null) => !!email && ADMIN_EMAILS.includes(email.toLowerCase());

export const INBOX_DOMAIN = "getclerkready.com";
export const inboxAddress = (token: string) => `agenda-${token}@${INBOX_DOMAIN}`;
const QUOTA: Record<string, number> = { starter: 10, district: 40, town: Infinity };
const PLAN_NAME: Record<string, string> = { starter: "Starter", district: "District", town: "Town" };

export type Profile = {
  organization: string | null; plan: string | null; sub_status: string | null; billing_interval: string | null;
  current_period_end: string | null; collection_method: string | null; stripe_customer_id: string | null; inbox_token: string | null;
};

// Everything the signed-in workspace needs, loaded once per request.
export const getWorkspace = cache(async () => {
  const supabase = await serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const cols = "organization,plan,sub_status,billing_interval,current_period_end,collection_method,stripe_customer_id,inbox_token";
  let { data: profile } = await supabase.from("cr_profiles").select(cols).eq("user_id", user.id).maybeSingle();
  if (!profile) {
    await supabase.from("cr_profiles").insert({ user_id: user.id, organization: String(user.user_metadata?.organization ?? "").trim() || null });
    ({ data: profile } = await supabase.from("cr_profiles").select(cols).eq("user_id", user.id).maybeSingle());
  }
  const start = new Date(); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0);
  const { count } = await supabase.from("cr_documents").select("slug", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", start.toISOString());
  const p = (profile ?? {}) as Profile;
  const paid = !!p.plan && ["active", "trialing", "past_due"].includes(p.sub_status ?? "");
  return {
    supabase, user, profile: p, paid,
    used: count ?? 0,
    quota: paid ? QUOTA[p.plan!] ?? Infinity : null,
    planName: paid ? PLAN_NAME[p.plan!] ?? p.plan! : "Free pilot",
  };
});

// Mirrors the warnings of runChecks (lib/checks.ts) without needing the HTML.
export function docStatus(d: { notes?: string[] | null; ocr_pages?: number[] | null; missing_words?: string[] | null; added_words?: string[] | null; source_words?: number | null }) {
  const ocr = d.ocr_pages?.length ?? 0, src = d.source_words ?? 0, missing = d.missing_words?.length ?? 0;
  const todo = (d.notes?.length ?? 0) + (ocr ? 1 : 0) + (src && missing > Math.max(3, src * 0.03) ? 1 : 0) + (!ocr && d.added_words?.length ? 1 : 0);
  return { todo, label: todo ? `${todo} to check` : "Ready", tone: todo ? "warn" : "ok" } as const;
}
