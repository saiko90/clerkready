import type { Metadata } from "next";
import Link from "next/link";
import Prose from "@/components/Prose";
import { GUIDES } from "@/lib/guides";
import { STATES } from "@/lib/states";

export const metadata: Metadata = {
  title: "Guides for clerks",
  description: "Plain-language guides on ADA Title II, WCAG 2.1 AA and accessible agendas for small towns and special districts.",
  alternates: { canonical: "/guides" },
};

export default function Guides() {
  return (
    <Prose title="Guides for clerks" lede="Plain-language answers to the questions clerks and district managers ask about accessible documents.">
      <ul className="guide-list">
        {GUIDES.map((g) => (
          <li key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link><p>{g.description}</p></li>
        ))}
      </ul>
      <h2>By state</h2>
      <ul className="guide-list">
        {STATES.map((s) => (
          <li key={s.slug}><Link href={`/guides/ada-title-ii/${s.slug}`}>ADA Title II web deadline for {s.state} special districts and towns</Link><p>{s.state}&apos;s {new Intl.NumberFormat("en-US").format(s.districts)} special districts: the federal dates and what {s.state}&apos;s meeting law adds.</p></li>
        ))}
        <li><Link href="/guides/colorado-hb21-1110">Colorado HB21-1110: what special districts need to know</Link><p>Colorado&apos;s own law, enforceable since July 1, 2025.</p></li>
      </ul>
    </Prose>
  );
}
