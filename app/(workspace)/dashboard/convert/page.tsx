import type { Metadata } from "next";
import Converter from "@/components/Converter";

export const metadata: Metadata = { title: "Convert a PDF", robots: { index: false } };

export default function Convert() {
  return (
    <div className="wpage">
      <header className="whead">
        <p className="weyebrow">Step 1 of 2</p>
        <h1>Convert a PDF</h1>
        <p className="wlede">Choose the PDF you already post on your website. We turn it into an accessible page and tell you if anything needs a human eye.</p>
      </header>
      <section className="wcard wconvert" aria-label="Upload">
        <Converter next="/dashboard/documents/" />
      </section>
      <section className="wtips" aria-labelledby="tips-h">
        <h2 id="tips-h">Good to know</h2>
        <ul>
          <li><strong>Any agenda PDF works</strong>, including scanned or signed pages (up to 12 pages).</li>
          <li><strong>Nothing changes in your routine.</strong> Keep writing agendas in Word as you do today.</li>
          <li><strong>Every word is checked</strong> against your original, automatically.</li>
        </ul>
      </section>
    </div>
  );
}
