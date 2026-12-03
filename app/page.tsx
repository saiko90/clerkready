import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Nav } from "@/components/Chrome";
import Countdown from "@/components/Countdown";
import Effects from "@/components/Effects";
import HeroScene from "@/components/HeroScene";
import PilotForm from "@/components/PilotForm";
import ScanCompare from "@/components/ScanCompare";
import DemoVideo from "@/components/DemoVideo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const BEFORE = `ALDER CREEK WATER DISTRICT BOARD OF DIRECTORS REGULAR MEETING AGENDA Tuesday, January 13, 2027 6:00 PM District Office, 412 Ridge Road 1. CALL TO ORDER AND ROLL CALL 2. PLEDGE OF ALLEGIANCE 3. PUBLIC COMMENT Members of the public may address the Board on items not on the agenda. Comments are limited to three minutes per speaker. 4. CONSENT CALENDAR a. Approve minutes of the December 9, 2026 regular meeting b. Approve warrant list in the amount of $184,320.55 5. NEW BUSINESS a. Resolution 2027-01 adopting the 2027 water rate schedule Meter size Current Proposed 5/8 inch $24.10 $25.30 1 inch $38.55 $40.45 Page 1 of 2 ALDER CREEK WATER DISTRICT - AGENDA - JANUARY 13, 2027 b. Award contract for Well 4 pump replacement…`;

const steps = [
  {
    t: "Drop the PDF you already made",
    d: "Keep writing agendas in Word as you do today. Export to PDF and drop it on ClerkReady. Scanned pages work too.",
    icon: <path d="M14 6h14l8 8v26H14zM28 6v8h8M20 24h12M20 30h12M20 36h8" />,
  },
  {
    t: "AI rebuilds the structure",
    d: "Titles become real headings, agenda items become lists, tables get header cells. Every word is checked against the original, automatically.",
    icon: <path d="M10 12h28M10 20h18M14 26h20M14 32h20M14 38h14M8 26h2M8 32h2M8 38h2" />,
  },
  {
    t: "Link it from your website",
    d: "Each document gets its own accessible page. Add an “Accessible version” link next to your PDF, or download the HTML for your site.",
    icon: <path d="M20 28a7 7 0 0 0 10 0l6-6a7 7 0 0 0-10-10l-2 2M28 20a7 7 0 0 0-10 0l-6 6a7 7 0 0 0 10 10l2-2" />,
  },
];

export default function Home() {
  return (
    <>
      <Effects />
      <Nav />
      <main id="main">
        <section className="hero" aria-labelledby="t">
          <div className="hero-glow" aria-hidden="true" />
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <h1 id="t" className="rise">Every agenda PDF, <span className="nowrap">accessible in</span> two minutes</h1>
              <p className="lede rise d1">For small towns and water, fire and library districts that publish agendas, minutes and notices every week and have no IT staff. Drop a PDF, get a page every screen reader can navigate, with a checklist of what still needs a human eye.</p>
              <div className="cta rise d2">
                <Link className="btn big" href="/try">Convert a PDF now, free</Link>
                <Link className="btn ghost big" href="/demo"><span aria-hidden="true">▶&#xFE0E;</span>&nbsp;Watch the 60-second demo</Link>
              </div>
              <p className="made rise d3">Not sure where you stand? <Link href="/scan" className="hero-login">Scan your website&apos;s PDFs free</Link></p>
              <p className="made rise d3">Already a customer? <Link href="/login" className="hero-login">Log in to your workspace</Link> · Engineered in Valais, Switzerland</p>
            </div>
            <HeroScene />
          </div>
        </section>

        <section className="band deadline" aria-label="Deadline countdown">
          <div className="wrap" data-reveal>
            <Countdown />
          </div>
        </section>

        <section className="band stats" aria-label="Key figures">
          <div className="wrap stat-row">
            <div className="stat" data-reveal><p className="num"><span data-count="90000">90,000</span></p><p className="lbl">local governments covered by the ADA Title II web rule</p></div>
            <div className="stat" data-reveal style={{ ["--d" as string]: "90ms" }}><p className="num">~<span data-count="10">10</span>&#8239;s</p><p className="lbl">to convert a typical two-page agenda</p></div>
            <div className="stat" data-reveal style={{ ["--d" as string]: "180ms" }}><p className="num"><span data-count="100">100</span>%</p><p className="lbl">of words checked against the original PDF</p></div>
          </div>
        </section>

        <section className="band demo-band" id="demo" aria-labelledby="h-demo">
          <div className="wrap">
            <h2 id="h-demo" data-reveal>See it in 60 seconds</h2>
            <p className="lede" data-reveal>From a PDF nobody can read with a screen reader to an accessible page on your website.</p>
            <div data-reveal><DemoVideo headingId="h-demo" /></div>
          </div>
        </section>
        <section className="band" id="see" aria-labelledby="h-see">
          <div className="wrap">
            <div className="sec-head" data-reveal>
              <h2 id="h-see">Watch a PDF become a real page</h2>
              <p className="lede">On the left, the wall of text a blind resident hears from a typical agenda PDF. On the right, the same agenda after ClerkReady: headings to jump between, lists, a real table.</p>
            </div>
            <div data-reveal>
              <ScanCompare before={BEFORE}>
                <h3 className="doc-h1">Alder Creek Water District Board of Directors: Regular Meeting Agenda</h3>
                <p><strong>Tuesday, January 13, 2027, 6:00 PM</strong><br />District Office, 412 Ridge Road</p>
                <h4>1. Call to order and roll call</h4>
                <h4>2. Pledge of Allegiance</h4>
                <h4>3. Public comment</h4>
                <p>Members of the public may address the Board on items not on the agenda. Comments are limited to three minutes per speaker.</p>
                <h4>4. Consent calendar</h4>
                <ul><li>a. Approve minutes of the December 9, 2026 regular meeting</li><li>b. Approve warrant list in the amount of $184,320.55</li></ul>
                <h4>5. New business</h4>
                <table>
                  <caption>Resolution 2027-01: water rate schedule</caption>
                  <thead><tr><th scope="col">Meter size</th><th scope="col">Current</th><th scope="col">Proposed</th></tr></thead>
                  <tbody><tr><th scope="row">5/8 inch</th><td>$24.10</td><td>$25.30</td></tr><tr><th scope="row">1 inch</th><td>$38.55</td><td>$40.45</td></tr></tbody>
                </table>
              </ScanCompare>
            </div>
            <p className="note">Example with a fictional district. <Link href="/r/alder-creek-sample-agenda">Open the full report for this sample</Link>.</p>
          </div>
        </section>

        <section className="band" id="how" aria-labelledby="h-how">
          <div className="wrap">
            <div className="sec-head" data-reveal><h2 id="h-how">Three steps, no training</h2></div>
            <div className="grid3 tilt-grid">
              {steps.map((s, i) => (
                <div className="card tilt" data-tilt data-reveal style={{ ["--d" as string]: `${i * 110}ms` }} key={s.t}>
                  <svg className="ico" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{s.icon}</svg>
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="band timeline-band" id="deadlines" aria-labelledby="h-dl">
          <div className="ghost-year" data-parallax="0.18" aria-hidden="true">2028</div>
          <div className="wrap two">
            <h2 id="h-dl" data-reveal>The clock is running for 90,000 local governments</h2>
            <div data-reveal>
              <p className="lede" style={{ marginTop: 0 }}>The Department of Justice rule under ADA Title II requires web content, PDFs included, to meet WCAG 2.1 AA. HHS applies the same standard to organizations it funds under Section 504. In Colorado, HB21-1110 has allowed lawsuits against public entities since July 1, 2025.</p>
              <ol className="tl">
                <li><b>April 26, 2027</b><span>State and local governments serving 50,000 people or more</span></li>
                <li><b>May 11, 2027</b><span>HHS-funded organizations with 15 or more employees</span></li>
                <li className="hot"><b>April 26, 2028</b><span>Governments under 50,000 people and special district governments</span></li>
                <li><b>May 10, 2028</b><span>HHS-funded organizations with fewer than 15 employees</span></li>
              </ol>
              <p className="note">Source: <a href="https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web">Federal Register, April 20, 2026</a>. Rules may change again. This page is not legal advice.</p>
            </div>
          </div>
        </section>

        <section className="band field beam" id="pricing" aria-labelledby="h-pr">
          <div className="wrap">
            <h2 id="h-pr" data-reveal>Priced for a district, not a state agency</h2>
            <div className="grid3 tilt-grid">
              <div className="card tilt" data-tilt data-reveal><h3>Starter</h3><div className="price">$49 <small>/ month</small></div><p>For a board that meets once or twice a month.</p><ul><li>10 documents a month</li><li>Hosted accessible pages</li><li>Scanned pages read by AI</li></ul><Link className="btn plan-cta" href="/dashboard#billing">Choose Starter</Link></div>
              <div className="card tilt hl" data-tilt data-reveal style={{ ["--d" as string]: "110ms" }}><h3>District</h3><div className="price">$99 <small>/ month</small></div><p>For clerks who post agendas, minutes and notices every week.</p><ul><li>40 documents a month</li><li>Monthly scan of your website’s PDFs</li><li>Accessibility statement template</li></ul><Link className="btn plan-cta" href="/dashboard#billing">Choose District</Link></div>
              <div className="card tilt" data-tilt data-reveal style={{ ["--d" as string]: "220ms" }}><h3>Town</h3><div className="price">$149 <small>/ month</small></div><p>For several boards and departments.</p><ul><li>Unlimited documents</li><li>Backlog conversion of old PDFs</li><li>Compliance log: what was fixed, when</li></ul><Link className="btn plan-cta" href="/dashboard#billing">Choose Town</Link></div>
            </div>
            <p style={{ marginTop: 20, color: "rgba(255,255,255,.85)" }} data-reveal>Billed by card, or by invoice for purchase orders. Yearly billing: 2 months free. Cancel any month.</p>
          </div>
        </section>

        <section className="band" id="faq" aria-labelledby="h-faq">
          <div className="wrap two">
            <h2 id="h-faq" data-reveal>Questions clerks ask</h2>
            <div data-reveal>
              <details><summary>Does this make our website compliant?</summary><p>No tool can promise that on its own. ClerkReady fixes the structure of your documents and tells you what still needs a person to check. Compliance also depends on your website itself.</p></details>
              <details><summary>Do we have to change how we write agendas?</summary><p>No. Keep your Word templates. ClerkReady works from the PDF you already export.</p></details>
              <details><summary>What about scanned or signed documents?</summary><p>Scanned pages are read from the image by the AI, up to 10 pages per document. The checklist marks those pages so you can proofread names, numbers and amounts. Signatures are shown as [signature].</p></details>
              <details><summary>Do you add an accessibility widget to our site?</summary><p>No. Overlay widgets do not fix documents. ClerkReady produces real HTML pages.</p></details>
              <details><summary>Where do our documents go?</summary><p>The text of each PDF is sent to an AI model for conversion and the result is stored as a public page with an unguessable address. Agendas and minutes are public records; nothing is used to train models.</p></details>
            </div>
          </div>
        </section>

        <section className="band field beam" id="pilot" aria-labelledby="h-pi">
          <div className="wrap two">
            <h2 id="h-pi" data-reveal>Founding pilot: 30 days free</h2>
            <div data-reveal>
              <p style={{ margin: "0 0 16px", color: "rgba(255,255,255,.88)" }}>For clerks of small towns and special districts who post at least two agendas a month. You get the District plan free for 30 days, counted from your first conversion, in exchange for honest written feedback on your experience. No call, no commitment.</p>
              <PilotForm dark />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
