import type { Metadata } from "next";
import Prose from "@/components/Prose";
import { CONTACT_EMAIL, POSTAL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Accessibility statement",
  description: "ClerkReady's commitment to WCAG 2.1 AA, how this site was tested, known limitations and two ways to ask for help.",
  alternates: { canonical: "/accessibility" },
};

export default function Accessibility() {
  return (
    <Prose title="Accessibility statement" updated="December 2, 2026"
      lede="A tool that makes documents accessible has to be accessible itself. We aim for WCAG 2.1 Level AA on this website and on every page ClerkReady produces.">
      <h2>What we do</h2>
      <ul>
        <li>Pages use real headings, landmarks, lists and table headers, with a skip link and a visible keyboard focus.</li>
        <li>Text and controls meet AA contrast in light and dark mode.</li>
        <li>Animations are decorative, hidden from screen readers, and stop completely when your device asks for reduced motion. The before-and-after demo can be run with a button or a keyboard-operable slider.</li>
        <li>Every converted document gets one h1, ordered headings, real lists and tables, a language attribute and a descriptive title.</li>
        <li>We test with the keyboard alone and with automated accessibility checks (axe).</li>
      </ul>

      <h2>Known limitations</h2>
      <ul>
        <li>Converted pages can only be as complete as the source PDF. Images, maps, charts and signatures need a text description from a person; the checklist lists them.</li>
        <li>Pages read from scans may contain recognition errors in names and numbers; the checklist marks those pages for proofreading.</li>
        <li>The 3D illustration on the home page has no text equivalent because it carries no information that is not in the text next to it.</li>
      </ul>

      <h2>Accessibility Conformance Report</h2>
      <p>For procurement and ADA Title II reviews, see our <a href="/accessibility/acr">Accessibility Conformance Report</a> (VPAT 2.5, WCAG edition).</p>

      <h2>Ask for help or report a problem</h2>
      <p>If something on this site or in a converted page does not work for you, or you need a document in another format, contact us either way:</p>
      <ul>
        <li>Email: <a href={`mailto:${CONTACT_EMAIL}?subject=Accessibility`}>{CONTACT_EMAIL}</a></li>
        <li>Mail: {POSTAL}</li>
      </ul>
      <p>We reply within 2 business days and fix confirmed issues as a priority.</p>
    </Prose>
  );
}
