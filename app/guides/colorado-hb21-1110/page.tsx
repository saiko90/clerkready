import type { Metadata } from "next";
import Prose from "@/components/Prose";
import GuideCta from "@/components/GuideCta";
import ArticleLd from "@/components/ArticleLd";
import { GUIDES } from "@/lib/guides";

const g = GUIDES[2];
export const metadata: Metadata = { title: { absolute: g.title }, description: g.description, alternates: { canonical: `/guides/${g.slug}` }, openGraph: { type: "article", title: g.title, description: g.description } };

export default function Page() {
  return (
    <Prose title={g.title} updated="December 2, 2026" crumb={{ href: "/guides", label: "Guides for clerks" }}
      lede="Colorado did not wait for the federal deadline. Its own law already applies to every local government, special districts included.">
      <ArticleLd slug={g.slug} title={g.title} description={g.description} date="2026-12-02" />
      <h2>What the law says</h2>
      <p>HB21-1110, signed in 2021, makes it discrimination for a Colorado public entity to exclude people with disabilities through inaccessible technology. Public entities must meet the technology accessibility standards set by the Governor&apos;s Office of Information Technology (OIT), which are based on WCAG 2.1 Level AA.</p>

      <h2>The dates</h2>
      <table>
        <thead><tr><th scope="col">Date</th><th scope="col">What happened</th></tr></thead>
        <tbody>
          <tr><td>July 1, 2024</td><td>Original compliance deadline.</td></tr>
          <tr><td>2024</td><td>HB24-1454 gave entities that showed good-faith progress a one-year defense against claims.</td></tr>
          <tr><td>July 1, 2025</td><td>Grace period over: the law is fully enforceable.</td></tr>
        </tbody>
      </table>

      <h2>What is at stake</h2>
      <p>A person with a disability can sue in state court. A court can order the entity to fix the problem and award actual damages or a statutory amount of $3,500 per violation, per plaintiff. That is a different risk from the federal ADA rule, which has no comparable fixed amount.</p>

      <h2>Where documents fit in</h2>
      <p>Board agendas, packets, minutes and public notices are web content. They are also the documents residents need to take part in public meetings, which makes them a frequent point of complaint. Some Colorado entities have responded by taking documents or maps offline, which can create its own access problem.</p>

      <h2>A practical checklist for a special district</h2>
      <ol>
        <li>Publish an accessibility statement with at least two ways to request help, as OIT&apos;s standards call for.</li>
        <li>Make each new agenda and set of minutes accessible before posting it.</li>
        <li>Move older documents to a labeled archive and offer them in an accessible format on request.</li>
        <li>Ask your website and agenda vendors for their accessibility conformance reports.</li>
        <li>Talk to your risk pool, such as CIRSA or the Special District Association, about current guidance.</li>
      </ol>
      <p className="note">This guide is general information, not legal advice. OIT amended its standards in 2025; check the current version on oit.colorado.gov.</p>
      <GuideCta />
    </Prose>
  );
}
