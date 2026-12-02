import { SITE_URL } from "@/lib/site";
export default function ArticleLd({ slug, title, description, date }: { slug: string; title: string; description: string; date: string }) {
  const ld = {
    "@context": "https://schema.org", "@type": "Article", headline: title, description, datePublished: date, dateModified: date,
    mainEntityOfPage: `${SITE_URL}/guides/${slug}`, author: { "@type": "Organization", name: "ClerkReady" },
    publisher: { "@type": "Organization", name: "ClerkReady", url: SITE_URL },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />;
}
