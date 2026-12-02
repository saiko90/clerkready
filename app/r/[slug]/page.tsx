import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Footer, Nav } from "@/components/Chrome";
import CopyLink from "@/components/CopyLink";
import PilotForm from "@/components/PilotForm";
import { runChecks } from "@/lib/checks";
import { getDoc } from "@/lib/documents";

export const metadata: Metadata = { title: "Conversion report", robots: { index: false } };

export default async function Report({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await getDoc(slug);
  if (!d) notFound();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const url = `https://${host}/d/${d.slug}`;
  const checks = runChecks(d);
  const pass = checks.filter((c) => c.state === "pass").length;
  const warn = checks.filter((c) => c.state === "warn").length;

  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="wrap">
          <h1 style={{ fontSize: "clamp(28px,3.6vw,40px)" }}>Your accessible page is ready</h1>
          <p className="lede">{d.file_name ? `From ${d.file_name}. ` : ""}{pass} checks passed, {warn} to review.</p>
          <div className="linkbox">
            <code>{url}</code>
            <CopyLink path={`/d/${d.slug}`} />
            <Link className="btn ghost" href={`/d/${d.slug}`}>Open the page</Link>
            <a className="btn ghost" href={`/d/${d.slug}/raw`} download>Download HTML</a>
          </div>
          <p className="note">Link it from your website as “Accessible version”, next to the PDF.</p>

          <div className="rep" style={{ marginTop: 28 }}>
            <section aria-labelledby="prev" className="ba" style={{ display: "block" }}>
              <div className="ph" id="prev">Preview</div>
              <div className="pb doc" tabIndex={0} style={{ maxHeight: 560 }} dangerouslySetInnerHTML={{ __html: d.html }} />
            </section>
            <section aria-labelledby="ck">
              <h2 id="ck" style={{ fontSize: 24, marginBottom: 8 }}>Automated checks</h2>
              <ul className="checks">
                {checks.map((c, i) => (
                  <li key={i} className={c.state}>
                    <i aria-hidden="true">{c.state === "pass" ? "✓" : c.state === "warn" ? "!" : "–"}</i>
                    <span>{c.label}<small>{c.detail}</small></span>
                  </li>
                ))}
              </ul>
              <p className="note">These checks cover document structure. They do not prove full WCAG 2.1 AA conformance: review the page before you publish it.</p>
            </section>
          </div>
        </div>
      </main>
      <section className="band field" aria-labelledby="h-pi">
        <div className="wrap two">
          <h2 id="h-pi">Want this for every agenda?</h2>
          <div>
            <p style={{ margin: "0 0 16px", color: "rgba(255,255,255,.88)" }}>Join the founding pilot: the District plan free for 30 days from your first conversion.</p>
            <PilotForm dark slug={d.slug} organization={d.organization} />
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
