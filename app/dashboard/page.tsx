import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Footer, Nav } from "@/components/Chrome";
import BillingCard, { type Billing } from "@/components/BillingCard";
import DocList, { type DocRow } from "@/components/DocList";
import OrgForm from "@/components/OrgForm";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your documents", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ billing?: string; session_id?: string }> }) {
  const { billing: flag, session_id } = await searchParams;
  const supabase = await serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: profile }, { data: docs }] = await Promise.all([
    supabase.from("cr_profiles").select("organization,plan,sub_status,billing_interval,current_period_end,collection_method,stripe_customer_id").eq("user_id", user.id).maybeSingle(),
    supabase.from("cr_documents").select("slug,title,created_at,pages,missing_words,notes,ocr_pages").eq("user_id", user.id).order("created_at", { ascending: false }).limit(200),
  ]);
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="wrap dash">
          <div className="dash-head">
            <div>
              <h1>Your documents</h1>
              <p className="lede">Signed in as {user.email}. 30 conversions a day during the pilot.</p>
            </div>
            <div className="dash-actions">
              <Link className="btn" href="/try">Convert a PDF</Link>
              <form action="/auth/signout" method="post"><button className="btn ghost" type="submit">Sign out</button></form>
            </div>
          </div>
          <section aria-labelledby="org-h" className="dash-card">
            <h2 id="org-h">Your organization</h2>
            <OrgForm userId={user.id} initial={profile?.organization ?? ""} />
          </section>
          <section aria-labelledby="bill-h" className="dash-card" id="billing">
            <h2 id="bill-h">Plan and billing</h2>
            <BillingCard billing={(profile ?? {}) as Billing} organization={profile?.organization ?? ""} sessionId={flag === "success" ? session_id : undefined}
              notice={flag === "success" ? "Thank you. Activating your plan…" : flag === "cancel" ? "Checkout was cancelled. Nothing was charged." : undefined} />
          </section>
          <section aria-labelledby="docs-h" className="dash-card">
            <h2 id="docs-h">Converted documents</h2>
            <DocList docs={(docs ?? []) as DocRow[]} />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
