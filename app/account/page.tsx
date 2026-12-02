import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Footer, Nav } from "@/components/Chrome";
import { DeleteAccount, PasswordForm } from "@/components/AuthForms";
import BillingCard, { type Billing } from "@/components/BillingCard";
import OrgForm from "@/components/OrgForm";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Account({ searchParams }: { searchParams: Promise<{ billing?: string; session_id?: string; reset?: string }> }) {
  const { billing: flag, session_id, reset } = await searchParams;
  const supabase = await serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("cr_profiles")
    .select("organization,plan,sub_status,billing_interval,current_period_end,collection_method,stripe_customer_id").eq("user_id", user.id).maybeSingle();
  const since = new Date(user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="wrap dash">
          <div className="dash-head">
            <div>
              <h1>Your account</h1>
              <p className="lede">{user.email} · member since {since}</p>
            </div>
            <div className="dash-actions">
              <Link className="btn" href="/dashboard">Your documents</Link>
              <form action="/auth/signout" method="post"><button className="btn ghost" type="submit">Sign out</button></form>
            </div>
          </div>
          {reset && (
            <section aria-labelledby="pw-reset-h" className="dash-card highlight">
              <h2 id="pw-reset-h">Choose a new password</h2>
              <PasswordForm reset />
            </section>
          )}
          <section aria-labelledby="org-h" className="dash-card">
            <h2 id="org-h">Organization</h2>
            <OrgForm userId={user.id} initial={profile?.organization ?? ""} />
          </section>
          <section aria-labelledby="bill-h" className="dash-card" id="billing">
            <h2 id="bill-h">Plan and billing</h2>
            <BillingCard billing={(profile ?? {}) as Billing} organization={profile?.organization ?? ""} sessionId={flag === "success" ? session_id : undefined}
              notice={flag === "success" ? "Thank you. Activating your plan…" : flag === "cancel" ? "Checkout was cancelled. Nothing was charged." : undefined} />
          </section>
          {!reset && (
            <section aria-labelledby="pw-h" className="dash-card">
              <h2 id="pw-h">Password</h2>
              <PasswordForm />
            </section>
          )}
          <section aria-labelledby="del-h" className="dash-card">
            <h2 id="del-h">Delete account</h2>
            <DeleteAccount />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
