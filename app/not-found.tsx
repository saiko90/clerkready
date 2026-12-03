import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Nav } from "@/components/Chrome";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="narrow">
          <h1>We could not find this page</h1>
          <p className="lede">The link may be old, or the accessible page may have been deleted by the district that published it.</p>
          <div className="cta" style={{ marginTop: 24 }}>
            <Link className="btn big" href="/">Go to the home page</Link>
            <Link className="btn ghost big" href="/try">Convert a PDF free</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
