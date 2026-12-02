import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Footer, Nav } from "@/components/Chrome";
import DocList, { type DocRow } from "@/components/DocList";
import { serverClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your documents", robots: { index: false } };
export const dynamic = "force-dynamic";

const PLAN: Record<string, string> = { starter: "Starter, 10 documents a month", district: "District, 40 documents a month", town: "Town, unlimited documents" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ billing?: string; session_id?: string }> }) {
  const sp = await searchParams;
  // Stripe returns here (older checkout links): billing lives on the account page.
  if (sp.billing) redirect(`/account?${new URLSearchParams(sp as Record<string, string>).toString()}#billing`);
  const supabase = await serverClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: profile }, { data: docs }] = await Promise.all([
    supabase.from("cr_profiles").select("organization,plan,sub_status").eq("user_id", user.id).maybeSingle(),
    supabase.from("cr_documents").select("slug,title,created_at,pages,missing_words,notes,ocr_pages").eq("user_id", user.id).order("created_at", { ascending: false }).limit(200),
  ]);
  const paid = profile?.plan && ["active", "trialing", "past_due"].includes(profile.sub_status ?? "");
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="wrap dash">
          <div className="dash-head">
            <div>
              <h1>Your documents</h1>
              <p className="lede">{profile?.organization || user.email} · {paid ? `${PLAN[profile!.plan!]}` : "Free pilot, 30 conversions a day"}</p>
            </div>
            <div className="dash-actions">
              <Link className="btn" href="/try">Convert a PDF</Link>
              <Link className="btn ghost" href="/account">Account</Link>
            </div>
          </div>
          {!profile?.organization && <p className="notice small-notice">Add your town or district name in <Link href="/account">your account</Link> so it shows on your pages.</p>}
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
