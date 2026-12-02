import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CopyButton from "@/components/ws/CopyButton";
import DeleteDoc from "@/components/ws/DeleteDoc";
import Icon from "@/components/ws/Icon";
import { runChecks } from "@/lib/checks";
import { clean, type Doc } from "@/lib/documents";
import { SITE_URL } from "@/lib/site";
import { docStatus, getWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Document", robots: { index: false } };

export default async function DocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ws = (await getWorkspace())!;
  const { data } = await ws.supabase.from("cr_documents").select("*").eq("slug", slug).eq("user_id", ws.user.id).maybeSingle();
  if (!data) notFound();
  const d = { ...(data as Doc), html: clean(data.html) };
  const url = `${SITE_URL}/d/${d.slug}`;
  const checks = runChecks(d);
  const warn = checks.filter((c) => c.state === "warn");
  const s = docStatus(data);
  const snippet = `<a href="${url}">Accessible version</a>`;
  return (
    <div className="wpage">
      <p className="wback"><Link href="/dashboard/documents">← My documents</Link></p>
      <header className="whead">
        <span className={`pill ${s.tone} lg`}>{s.todo ? `${s.todo} thing${s.todo > 1 ? "s" : ""} to check` : "Ready to publish"}</span>
        <h1>{d.title}</h1>
        <p className="wlede">{d.file_name ? `From ${d.file_name} · ` : ""}{new Date(d.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}{d.pages ? ` · ${d.pages} page${d.pages > 1 ? "s" : ""}` : ""}</p>
      </header>

      <section className="wcard wpublish" aria-labelledby="pub-h">
        <h2 id="pub-h">Publish it in 2 steps</h2>
        <ol className="wsteps">
          <li>
            <span className="wsteps-n" aria-hidden="true">1</span>
            <div>
              <strong>Copy the link to your accessible page</strong>
              <div className="wlinkbox"><code>{url}</code><CopyButton text={url} label="Copy link" className="wbtn primary" /></div>
            </div>
          </li>
          <li>
            <span className="wsteps-n" aria-hidden="true">2</span>
            <div>
              <strong>On your website, add it next to the PDF</strong> with the words “Accessible version”.
              <details className="wmore"><summary>Your website needs HTML code?</summary>
                <div className="wlinkbox"><code>{snippet}</code><CopyButton text={snippet} label="Copy code" /></div>
              </details>
            </div>
          </li>
        </ol>
        <div className="wactions">
          <a className="wbtn" href={`/d/${d.slug}`} target="_blank" rel="noopener"><Icon name="eye" size={18} />Open the page<span className="sr-only"> (opens in a new tab)</span></a>
          <a className="wbtn" href={`/d/${d.slug}/raw`} download><Icon name="download" size={18} />Download HTML</a>
        </div>
      </section>

      <div className="wgrid">
        <section className="wcard" aria-labelledby="chk-h">
          <h2 id="chk-h">{warn.length ? "Please check" : "All checks passed"}</h2>
          <ul className="checks">
            {[...warn, ...checks.filter((c) => c.state !== "warn")].map((c, i) => (
              <li key={i} className={c.state}>
                <i aria-hidden="true">{c.state === "pass" ? "✓" : c.state === "warn" ? "!" : "–"}</i>
                <span>{c.label}<small>{c.detail}</small></span>
              </li>
            ))}
          </ul>
        </section>
        <section className="wcard" aria-labelledby="pv-h">
          <h2 id="pv-h">Preview</h2>
          <div className="wpreview doc" tabIndex={0} aria-label="Preview of the accessible page" dangerouslySetInnerHTML={{ __html: d.html }} />
        </section>
      </div>
      <div className="wdanger"><DeleteDoc slug={d.slug} title={d.title} /></div>
    </div>
  );
}
