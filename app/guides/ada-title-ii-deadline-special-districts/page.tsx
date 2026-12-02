import type { Metadata } from "next";
import Prose from "@/components/Prose";
import GuideCta from "@/components/GuideCta";
import ArticleLd from "@/components/ArticleLd";
import { GUIDES } from "@/lib/guides";

const g = GUIDES[0];
export const metadata: Metadata = { title: { absolute: g.title }, description: g.description, alternates: { canonical: `/guides/${g.slug}` }, openGraph: { type: "article", title: g.title, description: g.description } };

export default function Page() {
  return (
    <Prose title={g.title} updated="December 2, 2026" crumb={{ href: "/guides", label: "Guides for clerks" }}
      lede="If your town has fewer than 50,000 residents, or you run a water, fire, sanitation, library or park district, this is your date.">
      <ArticleLd slug={g.slug} title={g.title} description={g.description} date="2026-12-02" />
      <h2>The rule in one paragraph</h2>
      <p>On April 24, 2024 the Department of Justice adopted a rule under Title II of the Americans with Disabilities Act. It requires the web content and mobile apps that state and local governments provide, directly or through a vendor, to meet WCAG 2.1 Level AA. That includes the documents you post: agendas, packets, minutes, notices, budgets and forms.</p>

      <h2>The deadlines after the 2026 extension</h2>
      <p>On April 20, 2026 the DOJ published an interim final rule that pushed both compliance dates back by one year. Nothing else in the rule changed.</p>
      <table>
        <thead><tr><th scope="col">Who</th><th scope="col">Compliance date</th></tr></thead>
        <tbody>
          <tr><td>State and local governments with 50,000 people or more</td><td>April 26, 2027</td></tr>
          <tr><td>Governments under 50,000 people and every special district government</td><td><strong>April 26, 2028</strong></td></tr>
        </tbody>
      </table>
      <p>Organizations that receive HHS funding, such as some health and hospital districts, also follow a parallel Section 504 rule: May 11, 2027 with 15 or more employees, May 10, 2028 with fewer.</p>

      <h2>Does it apply to my agendas?</h2>
      <p>Yes, for everything you post from the compliance date on. The rule has two exceptions that matter to clerks, and new agendas fit neither:</p>
      <ul>
        <li><strong>Archived web content</strong>: material created before the compliance date, kept only for reference, stored in an area marked as an archive and not changed afterwards.</li>
        <li><strong>Preexisting documents</strong>: PDFs and other files posted before the compliance date, unless people still need them to apply for, access or take part in your services.</li>
      </ul>
      <p>Every agenda, packet and set of minutes you publish after April 26, 2028 must meet the standard. Many districts publish 50 to 150 such documents a year.</p>

      <h2>What &quot;accessible&quot; means for a document</h2>
      <p>A screen reader user should be able to jump between agenda items, hear lists as lists and tables with their headers, and know the language of the page. A PDF exported from Word without tags reads as one long stream of text. The fix is either a properly tagged PDF or an HTML version of the same content.</p>

      <h2>What to do before 2028</h2>
      <ol>
        <li>List the document types you post every month and who produces them.</li>
        <li>Pick one method and test it on next month&apos;s agenda (see <a href="/guides/accessible-agenda-pdfs">our guide to accessible agendas</a>).</li>
        <li>Move old documents to a clearly labeled archive section and leave them unchanged.</li>
        <li>Publish an accessibility statement with two ways to contact you.</li>
      </ol>
      <p className="note">The DOJ asked for comments on the rule&apos;s cost to small governments, so details could still change. This guide is general information, not legal advice; your attorney or risk pool can confirm how it applies to you.</p>
      <GuideCta />
    </Prose>
  );
}
