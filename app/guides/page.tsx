import type { Metadata } from "next";
import Link from "next/link";
import Prose from "@/components/Prose";
import { GUIDES } from "@/lib/guides";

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
    </Prose>
  );
}
