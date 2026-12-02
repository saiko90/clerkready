import type { Metadata } from "next";
import { Footer, Nav } from "@/components/Chrome";
import Converter from "@/components/Converter";

export const metadata: Metadata = { title: "Convert a PDF free", description: "Drop an agenda, minutes or notice PDF and get an accessible web page with a checklist in about two minutes. Free, no account needed.", alternates: { canonical: "/try" } };

export default function TryPage() {
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="narrow">
          <h1>Convert an agenda PDF</h1>
          <p className="lede" style={{ marginBottom: 24 }}>Free, no account needed. You get an accessible web page with its own link, a downloadable HTML file and a checklist.</p>
          <Converter />
        </div>
      </main>
      <Footer />
    </>
  );
}
