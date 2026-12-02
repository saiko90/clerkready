import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDoc } from "@/lib/documents";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = await getDoc((await params).slug);
  return { title: { absolute: d?.title ?? "Document" }, robots: { index: true } };
}

// The public accessible page a district links to. Minimal chrome, document language on <main>.
export default async function PublicDoc({ params }: P) {
  const d = await getDoc((await params).slug);
  if (!d) notFound();
  const date = new Date(d.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  return (
    <>
      <header className="pubbar">
        <div className="narrow">
          <span>{d.organization ? `${d.organization}: accessible version` : "Accessible version"}</span>
          <span>Published {date}</span>
        </div>
      </header>
      <main id="main" className="public" lang={d.lang} dangerouslySetInnerHTML={{ __html: d.html }} />
      <footer className="pubbar" style={{ borderTop: "1px solid var(--rule)", borderBottom: 0 }}>
        <div className="narrow"><span>Converted with ClerkReady</span></div>
      </footer>
    </>
  );
}
