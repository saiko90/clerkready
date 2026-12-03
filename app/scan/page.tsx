import type { Metadata } from "next";
import { Footer, Nav } from "@/components/Chrome";
import Scanner from "@/components/Scanner";

export const metadata: Metadata = {
  title: "Free PDF accessibility scan for your agendas",
  description: "Enter your district or town website: we find the agenda and minutes PDFs it links to and check whether a screen reader can use them. Free, about a minute.",
  alternates: { canonical: "/scan" },
};

export default function ScanPage() {
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="narrow">
          <p className="eyebrow">Free scan</p>
          <h1>Can a screen reader use your agenda PDFs?</h1>
          <p className="lede">Since July 2025, Colorado&apos;s HB21-1110 lets residents sue over web content, PDFs included, that does not meet WCAG 2.1 AA, and the federal ADA Title II rule sets deadlines in 2027 and 2028. Enter your website to see where your PDFs stand.</p>
          <Scanner />
        </div>
      </main>
      <Footer />
    </>
  );
}
