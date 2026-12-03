import type { Metadata } from "next";
import Link from "next/link";
import Prose from "@/components/Prose";
import { COMPANY, POSTAL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Security and data",
  description: "Where ClerkReady stores your documents, who can see them, which providers process them and how to have them deleted. For IT staff and procurement reviews.",
  alternates: { canonical: "/security" },
};

export default function Security() {
  return (
    <Prose title="Security and data" updated="December 3, 2026"
      lede="A short summary for IT staff and procurement reviews. ClerkReady handles public records (agendas, minutes and notices), so we keep as little data as possible and nothing we would not be comfortable publishing.">
      <h2>What we store</h2>
      <ul>
        <li><strong>The accessible page</strong> made from each document, with its checklist, the file name and the organization name.</li>
        <li><strong>Account details</strong>: email address, organization name, plan, and which documents belong to the account.</li>
        <li><strong>Billing references</strong> from Stripe (customer and subscription numbers). Card numbers never reach ClerkReady.</li>
        <li><strong>Abuse protection</strong>: one-way hashes of IP addresses with a timestamp, never the IP address itself.</li>
      </ul>
      <p>We do not keep the original PDF files. When you upload a PDF on the website, your browser reads the text and only that text is sent. When a PDF arrives by email, through the WordPress plugin or from a web address, the file is processed in memory for the conversion and then discarded.</p>

      <h2>Where it is stored</h2>
      <table>
        <thead><tr><th scope="col">Provider</th><th scope="col">Role</th><th scope="col">Location</th></tr></thead>
        <tbody>
          <tr><td>Supabase</td><td>Database, sign-in and server functions</td><td>European Union (Ireland, eu-west-1)</td></tr>
          <tr><td>Vercel</td><td>Hosting of the website and the accessible pages</td><td>Global edge network</td></tr>
          <tr><td>Anthropic (Claude API)</td><td>Reads the document and produces the accessible HTML</td><td>United States</td></tr>
          <tr><td>Resend</td><td>Sign-in emails and email-in conversions</td><td>European Union</td></tr>
          <tr><td>Stripe</td><td>Payments and invoices</td><td>United States and European Union</td></tr>
        </tbody>
      </table>
      <p>Under Anthropic&apos;s commercial terms, documents sent through the API are not used to train its models. Each provider publishes its own security and compliance documentation.</p>

      <h2>How it is protected</h2>
      <ul>
        <li>All traffic uses HTTPS (TLS), with HTTP Strict Transport Security on the whole site.</li>
        <li>Data is encrypted at rest by our database provider.</li>
        <li>Row-level security in the database: an account can only read and change its own documents and settings.</li>
        <li>Passwords are handled by the sign-in service and never stored in plain text. API keys for the WordPress plugin are stored only as one-way hashes and shown once.</li>
        <li>Sign-in links are single-use and expire; a confirmation step stops email scanners from using them by mistake.</li>
        <li>Converted HTML is cleaned against a strict allowlist of tags and attributes before it is stored and again before it is shown, so a document cannot inject scripts.</li>
        <li>Only the ClerkReady operator has administrative access to the production systems.</li>
      </ul>

      <h2>Converted pages are public by design</h2>
      <p>Each accessible page has a long, unguessable address so you can link to it from your website next to the original PDF. Anyone with the address can read it, like the PDF itself. Convert only documents that are meant to be public, and never confidential or sensitive personal information.</p>

      <h2>Retention and deletion</h2>
      <p>Accessible pages stay online until you delete them from your workspace or ask us to, because your website links to them. Deleting your account removes your account details; published pages stay online unless you delete them first or ask us to remove them. Hashed IP records are only needed for a few days.</p>

      <h2>Accessibility of ClerkReady itself</h2>
      <p>The website, the workspace and every generated page are built and tested against WCAG 2.1 AA. See our <Link href="/accessibility/acr">Accessibility Conformance Report</Link> and <Link href="/accessibility">accessibility statement</Link>.</p>

      <h2>Reporting a problem</h2>
      <p>To report a security issue, email <a href="mailto:support@getclerkready.com?subject=Security">support@getclerkready.com</a> (also listed in our <a href="/.well-known/security.txt">security.txt</a>). We reply within 2 business days.</p>

      <h2>Contracts and paperwork</h2>
      <p>ClerkReady is operated by {COMPANY}, {POSTAL}, under Swiss law and the Swiss Federal Act on Data Protection. We can sign your district&apos;s standard vendor forms and answer security questionnaires: email <a href="mailto:hello@getclerkready.com?subject=Security%20questionnaire">hello@getclerkready.com</a>. See also our <Link href="/privacy">privacy policy</Link> and <Link href="/terms">terms</Link>.</p>
    </Prose>
  );
}
