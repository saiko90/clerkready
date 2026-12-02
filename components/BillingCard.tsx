"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";

const BILLING_URL = `${SUPABASE_URL}/functions/v1/clerkready-billing`;
const PLANS = [
  { id: "starter", name: "Starter", month: 49, docs: "10 documents a month" },
  { id: "district", name: "District", month: 99, docs: "40 documents a month" },
  { id: "town", name: "Town", month: 149, docs: "Unlimited documents" },
] as const;

export type Billing = { plan: string | null; sub_status: string | null; billing_interval: string | null; current_period_end: string | null; collection_method: string | null; stripe_customer_id: string | null };

async function call(action: string, extra: Record<string, unknown> = {}) {
  const { data } = await browserClient().auth.getSession();
  const r = await fetch(BILLING_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify({ action, ...extra }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong. Please try again.");
  return d;
}

export default function BillingCard({ billing, organization, notice, sessionId }: { billing: Billing; organization: string; notice?: string; sessionId?: string }) {
  const router = useRouter();

  const [interval, setInterval] = useState<"month" | "year">("month");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState(notice ?? "");
  const [po, setPo] = useState({ open: false, plan: "district", email: "", number: "", done: false });
  // Back from Checkout: pull the subscription from Stripe now, then re-render with the new plan.
  useEffect(() => {
    if (!sessionId && billing.sub_status !== "incomplete") return;
    let tries = 0;
    const tick = async () => {
      try {
        const d = await call("sync", { sessionId });
        if (d.status === "active" || d.status === "trialing" || ++tries >= 5) {
          setMsg(d.status === "active" || d.status === "trialing" ? "Your plan is active. Thank you!" : "Payment received. Your plan will show here shortly.");
          router.replace("/dashboard#billing"); router.refresh(); return;
        }
      } catch { if (++tries >= 5) return; }
      setTimeout(tick, 1500);
    };
    tick();
  }, [sessionId, router, billing.sub_status]);
  const active = billing.plan && ["active", "trialing", "past_due", "incomplete"].includes(billing.sub_status ?? "");

  async function go(action: "checkout" | "portal", plan?: string) {
    setBusy(plan ?? action); setMsg("");
    try { const d = await call(action, { plan, interval }); window.location.href = d.url; }
    catch (e) { setMsg((e as Error).message); setBusy(""); }
  }
  async function invoice(e: React.FormEvent) {
    e.preventDefault(); setBusy("invoice"); setMsg("");
    try { await call("invoice", { plan: po.plan, interval, billingEmail: po.email, po: po.number, organization }); setPo({ ...po, done: true }); setMsg("Done. Stripe will email the invoice to " + po.email + ", payable within 30 days by card or bank transfer."); }
    catch (err) { setMsg((err as Error).message); }
    setBusy("");
  }

  if (active) {
    const p = PLANS.find((x) => x.id === billing.plan);
    const end = billing.current_period_end ? new Date(billing.current_period_end).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : null;
    return (
      <div className="billing">
        <p className="plan-now"><strong>{p?.name ?? billing.plan} plan</strong>, billed {billing.billing_interval === "year" ? "yearly" : "monthly"}{billing.collection_method === "send_invoice" ? " by invoice" : ""}. {p?.docs}.</p>
        {billing.sub_status === "past_due" && <p className="err">Your last payment did not go through. Please update your payment method.</p>}
        {end && <p className="small">Current period ends {end}.</p>}
        <button className="btn" type="button" onClick={() => go("portal")} disabled={!!busy}>{busy ? "Opening…" : "Manage billing and invoices"}</button>
        <p className="small" role="status">{msg}</p>
      </div>
    );
  }

  return (
    <div className="billing">
      <p>You are on the free pilot. Choose a plan when you are ready; you can cancel any month.</p>
      <div className="seg" role="radiogroup" aria-label="Billing period">
        <button type="button" role="radio" aria-checked={interval === "month"} onClick={() => setInterval("month")}>Monthly</button>
        <button type="button" role="radio" aria-checked={interval === "year"} onClick={() => setInterval("year")}>Yearly <span>2 months free</span></button>
      </div>
      <ul className="plans">
        {PLANS.map((p) => (
          <li key={p.id}>
            <h3>{p.name}</h3>
            <p className="price">${interval === "month" ? p.month : p.month * 10}<small> / {interval}</small></p>
            <p className="small">{p.docs}</p>
            <button className="btn" type="button" onClick={() => go("checkout", p.id)} disabled={!!busy}>{busy === p.id ? "Opening checkout…" : `Pay by card`}<span className="sr-only">: {p.name} plan</span></button>
          </li>
        ))}
      </ul>
      <p className="small" role="status">{msg}</p>
      {!po.done && (
        <details className="po" open={po.open} onToggle={(e) => setPo({ ...po, open: (e.target as HTMLDetailsElement).open })}>
          <summary>Need an invoice or a purchase order?</summary>
          <form onSubmit={invoice} className="po-form">
            <label htmlFor="po-plan">Plan</label>
            <select id="po-plan" className="inp" value={po.plan} onChange={(e) => setPo({ ...po, plan: e.target.value })}>
              {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}, ${interval === "month" ? p.month : p.month * 10} / {interval}</option>)}
            </select>
            <label htmlFor="po-email">Billing email (accounts payable)</label>
            <input id="po-email" className="inp" type="email" required value={po.email} onChange={(e) => setPo({ ...po, email: e.target.value })} />
            <label htmlFor="po-number">PO number <span className="small">(optional)</span></label>
            <input id="po-number" className="inp" value={po.number} maxLength={80} onChange={(e) => setPo({ ...po, number: e.target.value })} />
            <button className="btn" type="submit" disabled={!!busy || !po.email}>{busy === "invoice" ? "Sending…" : "Send me an invoice"}</button>
            <p className="small">Payable within 30 days by card or bank transfer. Your plan starts right away.</p>
          </form>
        </details>
      )}
    </div>
  );
}
