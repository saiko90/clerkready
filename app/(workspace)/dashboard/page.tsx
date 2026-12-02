import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import CopyButton from "@/components/ws/CopyButton";
import Icon from "@/components/ws/Icon";
import { docStatus, getWorkspace, inboxAddress } from "@/lib/workspace";

export const metadata: Metadata = { title: "Home", robots: { index: false } };

const DEADLINE = Date.UTC(2028, 3, 26);

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  // Stripe Checkout returns here; billing lives on the account page.
  if (sp.billing) redirect(`/account?${new URLSearchParams(sp).toString()}#billing`);
  const ws = (await getWorkspace())!;
  const { data: docs } = await ws.supabase.from("cr_documents")
    .select("slug,title,created_at,notes,ocr_pages,missing_words,added_words,source_words,source").eq("user_id", ws.user.id)
    .order("created_at", { ascending: false }).limit(5);
  const { count: total } = await ws.supabase.from("cr_documents").select("slug", { count: "exact", head: true }).eq("user_id", ws.user.id);
  const days = Math.max(0, Math.ceil((DEADLINE - Date.now()) / 864e5));
  const toCheck = (docs ?? []).filter((d) => docStatus(d).todo).length;
  const address = ws.profile.inbox_token ? inboxAddress(ws.profile.inbox_token) : null;

  return (
    <div className="wpage">
      <header className="whead">
        <p className="weyebrow">{ws.profile.organization || "Welcome"}</p>
        <h1>What would you like to do today?</h1>
      </header>

      <section className="wgo" aria-label="Main actions">
        <Link href="/dashboard/convert" className="wgo-main">
          <span className="wgo-ic"><Icon name="upload" size={30} /></span>
          <span className="wgo-t">Convert a PDF</span>
          <span className="wgo-d">Drop your agenda, minutes or notice. Ready in about a minute.</span>
          <span className="wgo-cta">Start <span aria-hidden="true">→</span></span>
        </Link>
        <Link href="/dashboard/documents" className="wgo-side">
          <span className="wgo-ic"><Icon name="docs" size={24} /></span>
          <span className="wgo-t">My documents</span>
          <span className="wgo-d">{total ?? 0} document{total === 1 ? "" : "s"}{toCheck ? `, ${toCheck} to check` : ""}</span>
        </Link>
        <Link href="/dashboard/email" className="wgo-side">
          <span className="wgo-ic"><Icon name="mail" size={24} /></span>
          <span className="wgo-t">Send by email</span>
          <span className="wgo-d">Forward a PDF, get the link back</span>
        </Link>
      </section>

      <div className="wgrid">
        <section className="wcard" aria-labelledby="recent-h">
          <div className="wcard-h">
            <h2 id="recent-h">Recent documents</h2>
            {!!docs?.length && <Link href="/dashboard/documents" className="wlink">See all</Link>}
          </div>
          {docs?.length ? (
            <ul className="wlist">
              {docs.map((d) => {
                const s = docStatus(d);
                return (
                  <li key={d.slug}>
                    <Link href={`/dashboard/documents/${d.slug}`}>
                      <span className="wlist-t">{d.title}</span>
                      <span className="wlist-m">{new Date(d.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}{d.source !== "web" ? ` · by ${d.source === "email" ? "email" : "WordPress"}` : ""}</span>
                    </Link>
                    <span className={`pill ${s.tone}`}>{s.label}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="wempty">
              <p>No documents yet. Your first one takes about a minute.</p>
              <Link href="/dashboard/convert" className="wbtn primary"><Icon name="upload" size={18} />Convert my first PDF</Link>
            </div>
          )}
        </section>

        <div className="wstack">
          <section className="wcard wdead" aria-labelledby="dl-h">
            <h2 id="dl-h" className="sr-only">Deadline</h2>
            <span className="wdead-n">{days.toLocaleString("en-US")}</span>
            <span className="wdead-t">days until the ADA Title II deadline for small governments and special districts (April 26, 2028).</span>
          </section>
          {address && (
            <section className="wcard" aria-labelledby="mail-h">
              <h2 id="mail-h">Your private email address</h2>
              <p className="wsmall">Send a PDF here from any mailbox. We reply with the accessible link.</p>
              <code className="waddr">{address}</code>
              <CopyButton text={address} label="Copy address" />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
