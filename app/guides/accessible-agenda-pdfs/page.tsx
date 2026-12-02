import type { Metadata } from "next";
import Prose from "@/components/Prose";
import GuideCta from "@/components/GuideCta";
import ArticleLd from "@/components/ArticleLd";
import { GUIDES } from "@/lib/guides";

const g = GUIDES[1];
export const metadata: Metadata = { title: { absolute: g.title }, description: g.description, alternates: { canonical: `/guides/${g.slug}` }, openGraph: { type: "article", title: g.title, description: g.description } };

export default function Page() {
  return (
    <Prose title={g.title} updated="December 2, 2026" crumb={{ href: "/guides", label: "Guides for clerks" }}
      lede="An agenda is short, but it has to be accessible every single time. Here are the realistic options for a clerk without IT staff.">
      <ArticleLd slug={g.slug} title={g.title} description={g.description} date="2026-12-02" />
      <h2>Why most agenda PDFs fail</h2>
      <p>Screen readers rely on hidden structure: headings, list markup, table headers, reading order and a document language. A PDF made with &quot;Print to PDF&quot;, or a scan of a signed page, has none of it. The resident hears one long run of words, with page headers and numbers mixed into the middle of agenda items.</p>

      <h2>Option 1: fix the Word file, then export a tagged PDF</h2>
      <p>Use Word&apos;s built-in Heading styles for agenda items, real numbered lists, and table header rows. Run Word&apos;s Accessibility Checker, then export with &quot;Document structure tags for accessibility&quot; turned on. This works well if the same person builds every agenda from a clean template. It breaks as soon as someone pastes content from another file or signs and scans a page.</p>

      <h2>Option 2: remediate the PDF in Acrobat Pro</h2>
      <p>Acrobat Pro&apos;s Accessibility tools can add and fix tags. Expect 20 to 60 minutes for a two-page agenda the first few times, and more for packets with tables. Outside remediation services commonly charge per page.</p>

      <h2>Option 3: publish the agenda as a web page</h2>
      <p>HTML is accessible by nature when it uses real headings, lists and tables. Many clerks keep the PDF for the official record and add an &quot;Accessible version&quot; link next to it. The page also reads better on phones.</p>

      <h2>Option 4: convert automatically and check the result</h2>
      <p>Tools like ClerkReady read the PDF you already export, rebuild the structure as HTML and give you a short list of points a person should verify, such as images, signatures or pages read from a scan. Always check that nothing was added or lost; ClerkReady compares every word with the original automatically.</p>

      <h2>A five-minute self-check</h2>
      <ul>
        <li>Does the document have a real title and exactly one main heading?</li>
        <li>Can you jump between agenda items with a screen reader&apos;s heading shortcut (H in NVDA or JAWS)?</li>
        <li>Are sub-items read as a list, and do tables announce their column headers?</li>
        <li>Are page headers, footers and page numbers kept out of the content?</li>
        <li>Do images, maps and signatures have a short text description?</li>
      </ul>
      <p>Free screen readers make this easy to test: NVDA on Windows, VoiceOver on Mac and iPhone.</p>
      <GuideCta />
    </Prose>
  );
}
