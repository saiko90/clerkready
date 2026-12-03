import type { Metadata } from "next";
import Prose from "@/components/Prose";
import { COMPANY, CONTACT_EMAIL, POSTAL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What ClerkReady collects when you convert a PDF or request a pilot spot, where it goes and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <Prose title="Privacy policy" updated="December 3, 2026"
      lede="ClerkReady is built for public records: agendas, minutes and notices. We collect as little as we can and we do not sell or share data for advertising.">
      <h2>Who we are</h2>
      <p>ClerkReady is operated by {COMPANY}, {POSTAL}. Questions about privacy: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>

      <h2>What we collect</h2>
      <table>
        <thead><tr><th scope="col">When</th><th scope="col">What</th><th scope="col">Why</th></tr></thead>
        <tbody>
          <tr><td>You convert a PDF</td><td>The text of the PDF, which your browser extracts, images of pages that have no text layer (scans, up to 10 pages), the file name and the organization name you enter. When you use the website, the PDF file itself is never uploaded. When a PDF arrives by email, through the WordPress plugin or from a web address, the file is processed in memory for the conversion and not kept.</td><td>To build the accessible page and its checklist.</td></tr>
          <tr><td>Every conversion or form request</td><td>A one-way hash of your IP address with a timestamp. We do not store the IP address itself.</td><td>To limit abuse (8 free conversions per day).</td></tr>
          <tr><td>You create an account</td><td>Your email address, the name of your organization, and which converted documents are yours. A session cookie keeps you signed in.</td><td>To sign you in with an emailed link and list your documents.</td></tr>
          <tr><td>You request a pilot spot</td><td>Your work email and the name of your town or district.</td><td>To contact you about the pilot.</td></tr>
          <tr><td>You run the free PDF scan</td><td>The website address you enter. We read only its public pages and PDFs, and keep the site name and the counts shown in the result.</td><td>To show you the result and count how the scanner is used.</td></tr>
          <tr><td>You visit the site</td><td>Anonymous, aggregated page statistics, without cookies.</td><td>To know which pages are useful.</td></tr>
        </tbody>
      </table>
      <p>ClerkReady sets no advertising or tracking cookies. The only cookie is the sign-in session, set when you sign in.</p>

      <h2>Where it goes</h2>
      <ul>
        <li><strong>Anthropic</strong> (Claude API) converts the text and reads scanned pages. Under Anthropic&apos;s commercial terms, API inputs are not used to train its models.</li>
        <li><strong>Supabase</strong> stores the converted pages, the hashed IP records and pilot requests.</li>
        <li><strong>Resend</strong> sends the sign-in emails.</li>
        <li><strong>Vercel</strong> hosts the website and provides the anonymous visit statistics.</li>
        <li>We also count page views ourselves, without cookies: we keep the page, the referring site, the country and a visitor code made from a hash of your IP address, browser and the date, which changes every day. We never store your IP address.</li>
      </ul>
      <p>These providers may process data outside your country, including in the United States.</p>

      <h2>Converted pages are public</h2>
      <p>Each converted document becomes a web page with a long, unguessable address so you can link to it from your website. Anyone with the address can read it. Only convert documents that are meant to be public. Do not upload documents containing confidential or sensitive personal information.</p>

      <h2>How long we keep it</h2>
      <p>Converted pages stay online until you ask us to remove them, because your website links to them. Hashed IP records are used for daily limits and are not needed after a few days. Pilot requests are kept for as long as we are in contact, then deleted on request.</p>

      <h2>Your choices</h2>
      <p>Signed-in users can delete their documents from their dashboard. To delete your account, a converted page or your pilot request, or to ask what we hold about you, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with the page address. We answer within 5 business days. We follow the Swiss Federal Act on Data Protection.</p>
    </Prose>
  );
}
