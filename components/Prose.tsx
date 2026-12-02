import Link from "next/link";
import { Footer, Nav } from "@/components/Chrome";

// Shared layout for legal pages and guides: one h1, readable line length, last-updated date.
export default function Prose({ title, updated, lede, children, crumb }: {
  title: string; updated?: string; lede?: string; children: React.ReactNode; crumb?: { href: string; label: string };
}) {
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <article className="prose">
          {crumb && <p className="crumb"><Link href={crumb.href}>{crumb.label}</Link></p>}
          <h1>{title}</h1>
          {lede && <p className="lede">{lede}</p>}
          {updated && <p className="updated">Last updated {updated}</p>}
          {children}
        </article>
      </main>
      <Footer />
    </>
  );
}
