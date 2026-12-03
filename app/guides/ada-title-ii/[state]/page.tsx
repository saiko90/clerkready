import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleLd from "@/components/ArticleLd";
import GuideCta from "@/components/GuideCta";
import Prose from "@/components/Prose";
import { STATES } from "@/lib/states";

const nf = new Intl.NumberFormat("en-US");
const titleOf = (state: string) => `ADA Title II web deadline for ${state} special districts and towns`;
const descOf = (state: string, n: number) => `${state} has ${nf.format(n)} special district governments. When their websites and PDFs must meet WCAG 2.1 AA, what ${state}'s meeting law adds, and where to start.`;

export function generateStaticParams() { return STATES.map((s) => ({ state: s.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ state: string }> }): Promise<Metadata> {
  const { state } = await params;
  const s = STATES.find((x) => x.slug === state);
  if (!s) return {};
  const title = titleOf(s.state), description = descOf(s.state, s.districts);
  return { title: { absolute: title }, description, alternates: { canonical: `/guides/ada-title-ii/${s.slug}` }, openGraph: { type: "article", title, description } };
}

export default async function StatePage({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const s = STATES.find((x) => x.slug === state);
  if (!s) notFound();
  const title = titleOf(s.state);
  return (
    <Prose title={title} updated="December 3, 2026" crumb={{ href: "/guides", label: "Guides for clerks" }}
      lede={`${s.state} counts ${nf.format(s.districts)} special district governments out of ${nf.format(s.localGovs)} local governments. Every one of them that publishes agendas, minutes or notices online is covered by the federal ADA Title II web rule.`}>
      <ArticleLd slug={`ada-title-ii/${s.slug}`} title={title} description={descOf(s.state, s.districts)} date="2026-12-03" />

      <h2>The federal deadlines</h2>
      <p>The Department of Justice&apos;s ADA Title II rule requires state and local government web content, PDFs included, to meet WCAG 2.1 Level AA. An interim final rule published on April 20, 2026 pushed the compliance dates back by one year:</p>
      <table>
        <thead><tr><th scope="col">Who</th><th scope="col">Compliance date</th></tr></thead>
        <tbody>
          <tr><td>{s.state} cities and counties with 50,000 people or more</td><td>April 26, 2027</td></tr>
          <tr><td>Towns and counties under 50,000 people, and every special district, whatever its size</td><td>April 26, 2028</td></tr>
        </tbody>
      </table>

      <h2>What {s.state}&apos;s meeting law adds</h2>
      <p>Under {s.law}, {s.rule}. In practice, a new agenda goes online every time the board meets, often as a PDF exported from Word or scanned from paper. Each of those files is web content under the ADA rule, so the accessibility work repeats with every meeting.</p>

      <h2>Which districts this means</h2>
      <p>In {s.state}, this includes {s.examples}. Most have no IT staff: the agenda is prepared by a clerk, a general manager or an outside district manager.</p>

      <h2>Where to start</h2>
      <ol>
        <li><strong>Find your PDFs.</strong> List the agendas, minutes, packets and notices on your website. Our <Link href="/scan">free scan</Link> does it in a minute and shows which recent files fail basic checks.</li>
        <li><strong>Fix new documents first.</strong> Make each new agenda and set of minutes accessible before posting it, either as a tagged PDF or as an accessible web page next to the PDF.</li>
        <li><strong>Archive the old ones.</strong> Move older documents to a clearly labeled archive and offer an accessible version on request.</li>
        <li><strong>Publish an accessibility statement</strong> with a way to ask for help.</li>
        <li><strong>Ask your vendors</strong> (website, agenda software) for their Accessibility Conformance Report. <Link href="/accessibility/acr">Here is ours</Link>.</li>
      </ol>
      <p>For the details of the federal rule, see <Link href="/guides/ada-title-ii-deadline-special-districts">our guide to the April 26, 2028 deadline</Link>, and for the practical options, <Link href="/guides/accessible-agenda-pdfs">how to make agenda PDFs accessible</Link>.</p>

      <GuideCta />

      <h2>Sources</h2>
      <ul>
        <li><a href="https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web">Federal Register, April 20, 2026: extension of the ADA Title II compliance dates</a></li>
        <li><a href={s.lawSource.href}>{s.lawSource.label}</a></li>
        <li><a href="https://www.stlouisfed.org/publications/regional-economist/2024/march/local-governments-us-number-type">U.S. Census Bureau, 2022 Census of Governments, as reported by the Federal Reserve Bank of St. Louis</a></li>
      </ul>
      <p className="small">This guide is general information, not legal advice. Check with your district&apos;s attorney or risk pool for your situation.</p>
    </Prose>
  );
}
