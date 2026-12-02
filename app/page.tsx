import Link from "next/link";
import { Footer, Nav } from "@/components/Chrome";
import PilotForm from "@/components/PilotForm";

const BEFORE = `ALDER CREEK WATER DISTRICT BOARD OF DIRECTORS REGULAR MEETING AGENDA Tuesday, January 13, 2027 6:00 PM District Office, 412 Ridge Road 1. CALL TO ORDER AND ROLL CALL 2. PLEDGE OF ALLEGIANCE 3. PUBLIC COMMENT Members of the public may address the Board on items not on the agenda. Comments are limited to three minutes per speaker. 4. CONSENT CALENDAR a. Approve minutes of the December 9, 2026 regular meeting b. Approve warrant list in the amount of $184,320.55 5. NEW BUSINESS a. Resolution 2027-01 adopting the 2027 water rate schedule Meter size Current Proposed 5/8 inch $24.10 $25.30 1 inch $38.55 $40.45 Page 1 of 2 ALDER CREEK WATER DISTRICT - AGENDA - JANUARY 13, 2027 b. Award contract for Well 4 pump replacement…`;

export default function Home() {
  return (
    <>
      <Nav />
      <main id="main">
        <section className="band" aria-labelledby="t">
          <div className="wrap">
            <div className="top2">
              <div>
                <h1 id="t">Turn every agenda PDF into an accessible web page in two minutes</h1>
                <p className="lede">Built for small towns and water, fire and library districts that publish agendas, minutes and notices every week and have no IT staff. Drop a PDF, get a structured page screen readers can navigate, plus a checklist of what still needs a human eye.</p>
                <div className="cta">
                  <Link className="btn" href="/try">Convert a PDF now, free</Link>
                  <a className="btn ghost" href="#pilot">Join the pilot</a>
                </div>
              </div>
              <div className="dl" aria-label="ADA Title II web deadlines">
                <div><b>April 26, 2027</b><span>Governments serving 50,000 people or more</span></div>
                <div><b>April 26, 2028</b><span>Smaller governments and special districts</span></div>
              </div>
            </div>

            <div className="ba">
              <div>
                <div className="ph">Before <small>what a screen reader gets from a typical PDF</small></div>
                <div className="pb raw" tabIndex={0} aria-label="Example: flat text from a PDF">{BEFORE}</div>
              </div>
              <div>
                <div className="ph">After <small>the same agenda on ClerkReady</small></div>
                <div className="pb doc" tabIndex={0} aria-label="Example: converted accessible page">
                  <h2 style={{ fontSize: 24, margin: "0 0 6px" }}>Alder Creek Water District Board of Directors: Regular Meeting Agenda</h2>
                  <p><strong>Tuesday, January 13, 2027, 6:00 PM</strong><br />District Office, 412 Ridge Road</p>
                  <h3>1. Call to order and roll call</h3>
                  <h3>2. Pledge of Allegiance</h3>
                  <h3>3. Public comment</h3>
                  <p>Members of the public may address the Board on items not on the agenda. Comments are limited to three minutes per speaker.</p>
                  <h3>4. Consent calendar</h3>
                  <ul><li>a. Approve minutes of the December 9, 2026 regular meeting</li><li>b. Approve warrant list in the amount of $184,320.55</li></ul>
                  <h3>5. New business</h3>
                  <table>
                    <caption>Resolution 2027-01: water rate schedule</caption>
                    <thead><tr><th scope="col">Meter size</th><th scope="col">Current</th><th scope="col">Proposed</th></tr></thead>
                    <tbody><tr><th scope="row">5/8 inch</th><td>$24.10</td><td>$25.30</td></tr><tr><th scope="row">1 inch</th><td>$38.55</td><td>$40.45</td></tr></tbody>
                  </table>
                </div>
              </div>
            </div>
            <p className="note">Example with a fictional district. <Link href="/r/alder-creek-sample-agenda">See the full report for this sample</Link>.</p>
          </div>
        </section>

        <section className="band" id="how" aria-labelledby="h-how" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <h2 id="h-how">Three steps, no training</h2>
            <div className="grid3">
              <div className="card"><h3>Drop the PDF you already made</h3><p>Keep writing agendas in Word as you do today. Export to PDF and drop it on ClerkReady.</p></div>
              <div className="card"><h3>AI rebuilds the structure</h3><p>Titles become real headings, agenda items become lists, tables get header cells, page numbers and repeated footers disappear. We check automatically that no word was lost or added.</p></div>
              <div className="card"><h3>Link it from your website</h3><p>Each document gets its own accessible page. Add an “Accessible version” link next to your PDF, or download the HTML and paste it into your site.</p></div>
            </div>
          </div>
        </section>

        <section className="band" id="deadlines" aria-labelledby="h-dl" style={{ borderTop: "1px solid var(--rule)" }}>
          <div className="wrap two">
            <h2 id="h-dl">The clock is running for 90,000 local governments</h2>
            <div>
              <p className="lede" style={{ marginTop: 0 }}>The Department of Justice rule under ADA Title II requires web content, PDFs included, to meet WCAG 2.1 AA. HHS applies the same standard to organizations it funds under Section 504. In Colorado, HB21-1110 has allowed lawsuits against public entities since July 1, 2025.</p>
              <ul className="note" style={{ paddingLeft: 18, fontSize: 15 }}>
                <li>April 26, 2027: state and local governments serving 50,000 people or more.</li>
                <li>May 11, 2027: HHS-funded organizations with 15 or more employees.</li>
                <li>April 26, 2028: governments under 50,000 people and special district governments.</li>
                <li>May 11, 2028: HHS-funded organizations with fewer than 15 employees.</li>
              </ul>
              <p className="note">Source: <a href="https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web">Federal Register, April 20, 2026</a>. Rules may change again. This page is not legal advice.</p>
            </div>
          </div>
        </section>

        <section className="band field" id="pricing" aria-labelledby="h-pr">
          <div className="wrap">
            <h2 id="h-pr">Priced for a district, not a state agency</h2>
            <div className="grid3">
              <div className="card"><h3>Starter</h3><div className="price">$49 <small>/ month</small></div><p>For a board that meets once or twice a month.</p><ul><li>10 documents a month</li><li>Hosted accessible pages</li><li>Checklist for each document</li></ul></div>
              <div className="card hl"><h3>District</h3><div className="price">$99 <small>/ month</small></div><p>For clerks who post agendas, minutes and notices every week.</p><ul><li>40 documents a month</li><li>Monthly scan of your website’s PDFs</li><li>Accessibility statement template</li></ul></div>
              <div className="card"><h3>Town</h3><div className="price">$149 <small>/ month</small></div><p>For several boards and departments.</p><ul><li>Unlimited documents</li><li>Backlog conversion of old PDFs</li><li>Compliance log: what was fixed, when</li></ul></div>
            </div>
            <p style={{ marginTop: 20, color: "rgba(255,255,255,.85)" }}>Billed by card or purchase order. Cancel any month.</p>
          </div>
        </section>

        <section className="band" id="faq" aria-labelledby="h-faq">
          <div className="wrap two">
            <h2 id="h-faq">Questions clerks ask</h2>
            <div>
              <details><summary>Does this make our website compliant?</summary><p>No tool can promise that on its own. ClerkReady fixes the structure of your documents and tells you what still needs a person to check. Compliance also depends on your website itself.</p></details>
              <details><summary>Do we have to change how we write agendas?</summary><p>No. Keep your Word templates. ClerkReady works from the PDF you already export.</p></details>
              <details><summary>What about scanned or signed documents?</summary><p>Scanned pages are read from the image by the AI, up to 10 pages per document. The checklist marks those pages so you can proofread names, numbers and amounts. Signatures are shown as [signature].</p></details>
              <details><summary>Do you add an accessibility widget to our site?</summary><p>No. Overlay widgets do not fix documents. ClerkReady produces real HTML pages.</p></details>
              <details><summary>Where do our documents go?</summary><p>The text of each PDF is sent to an AI model for conversion and the result is stored as a public page with an unguessable address. Agendas and minutes are public records; nothing is used to train models.</p></details>
            </div>
          </div>
        </section>

        <section className="band field" id="pilot" aria-labelledby="h-pi">
          <div className="wrap two">
            <h2 id="h-pi">Founding pilot: 20 districts, free until June 2027</h2>
            <div>
              <p style={{ margin: "0 0 16px", color: "rgba(255,255,255,.88)" }}>For clerks of small towns and special districts who post at least two agendas a month. You get the District plan free during the pilot in exchange for a 20-minute call each month.</p>
              <PilotForm dark />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
