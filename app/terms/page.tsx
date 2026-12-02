import type { Metadata } from "next";
import Prose from "@/components/Prose";
import { COMPANY, CONTACT_EMAIL, POSTAL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for using ClerkReady to convert agenda, minutes and notice PDFs into accessible web pages.",
  alternates: { canonical: "/terms" },
};

export default function Terms() {
  return (
    <Prose title="Terms of service" updated="December 2, 2026"
      lede="Plain terms for a simple service. By converting a document or requesting a pilot spot, you accept them.">
      <h2>The service</h2>
      <p>ClerkReady, operated by {COMPANY} ({POSTAL}), turns PDF documents into accessible HTML pages and a checklist of points a person should verify. During the founding pilot, conversions are free within the daily limits shown on the site.</p>

      <h2>What you are responsible for</h2>
      <ul>
        <li>Only convert documents you have the right to publish and that are meant to be public.</li>
        <li>Do not upload confidential documents or sensitive personal information.</li>
        <li>Review each result before you publish it, especially the items on the checklist and any page read from a scan.</li>
        <li>Do not use the service to overload, probe or misuse our systems.</li>
      </ul>

      <h2>What we promise, and what we cannot</h2>
      <p>We check every conversion automatically against the words of the original and flag what needs a human eye. AI conversion can still make mistakes, and accessibility compliance depends on your whole website, not only your documents. ClerkReady is a tool, not legal advice, and we do not guarantee that using it makes your website compliant with the ADA, Section 504, state laws or WCAG.</p>

      <h2>Your documents</h2>
      <p>You keep all rights to your documents. You let us store and display the converted pages so they can be linked from your website. You can ask us to remove any page at any time.</p>

      <h2>Paid plans</h2>
      <p>Paid plans, when offered, are billed monthly or yearly by card or by invoice for purchase orders, and can be cancelled at the end of any billing period. Prices are those shown on the site when you subscribe.</p>

      <h2>Liability</h2>
      <p>The service is provided as is. To the extent the law allows, our total liability is limited to the amount you paid us in the 12 months before the claim, and we are not liable for indirect damages.</p>

      <h2>Changes and law</h2>
      <p>We may update these terms and will date each version on this page. These terms are governed by Swiss law. Questions: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
    </Prose>
  );
}
