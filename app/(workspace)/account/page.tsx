import type { Metadata } from "next";
import { DeleteAccount, PasswordForm } from "@/components/AuthForms";
import BillingCard, { type Billing } from "@/components/BillingCard";
import OrgForm from "@/components/OrgForm";
import { getWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Account & billing", robots: { index: false } };

export default async function Account({ searchParams }: { searchParams: Promise<{ billing?: string; session_id?: string; reset?: string }> }) {
  const { billing: flag, session_id, reset } = await searchParams;
  const ws = (await getWorkspace())!;
  const since = new Date(ws.user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return (
    <div className="wpage">
      <header className="whead">
        <h1>Account &amp; billing</h1>
        <p className="wlede">{ws.user.email} · member since {since}</p>
      </header>
      {reset && (
        <section aria-labelledby="pw-reset-h" className="wcard highlight">
          <h2 id="pw-reset-h">Choose a new password</h2>
          <PasswordForm reset />
        </section>
      )}
      <section aria-labelledby="org-h" className="wcard">
        <h2 id="org-h">Your organization</h2>
        <p className="wsmall">Shown on every accessible page you publish.</p>
        <OrgForm userId={ws.user.id} initial={ws.profile.organization ?? ""} />
      </section>
      <section aria-labelledby="bill-h" className="wcard" id="billing">
        <h2 id="bill-h">Plan and billing</h2>
        <BillingCard billing={ws.profile as unknown as Billing} organization={ws.profile.organization ?? ""} sessionId={flag === "success" ? session_id : undefined}
          notice={flag === "success" ? "Thank you. Activating your plan…" : flag === "cancel" ? "Checkout was cancelled. Nothing was charged." : undefined} />
      </section>
      {!reset && (
        <section aria-labelledby="pw-h" className="wcard">
          <h2 id="pw-h">Password</h2>
          <PasswordForm />
        </section>
      )}
      <section aria-labelledby="del-h" className="wcard">
        <h2 id="del-h">Delete account</h2>
        <DeleteAccount />
      </section>
    </div>
  );
}
