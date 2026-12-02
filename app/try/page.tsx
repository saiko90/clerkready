import type { Metadata } from "next";
import { Footer, Nav } from "@/components/Chrome";
import Converter from "@/components/Converter";

export const metadata: Metadata = { title: "Convert a PDF" };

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
