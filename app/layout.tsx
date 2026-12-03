import type { Metadata } from "next";
import { Inter, Libre_Caslon_Text } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Track from "@/components/Track";
import "./globals.css";
import { SITE_URL, CONTACT_EMAIL } from "@/lib/site";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const caslon = Libre_Caslon_Text({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-caslon", display: "swap" });

const DESC = "Turn agenda and minutes PDFs into accessible web pages for ADA Title II and WCAG 2.1 AA in two minutes. Built for small towns and special districts.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "ClerkReady: accessible agendas and minutes for ADA Title II", template: "%s | ClerkReady" },
  description: DESC,
  applicationName: "ClerkReady",
  keywords: ["ADA Title II", "WCAG 2.1 AA", "accessible agenda", "accessible PDF", "special district", "board minutes", "HB21-1110"],
  openGraph: { type: "website", siteName: "ClerkReady", url: SITE_URL, title: "ClerkReady: every agenda PDF, accessible in two minutes", description: DESC, locale: "en_US" },
  twitter: { card: "summary_large_image", title: "ClerkReady: every agenda PDF, accessible in two minutes", description: DESC },
  robots: { index: true, follow: true },
};

const ORG_LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: "ClerkReady", url: SITE_URL, email: CONTACT_EMAIL,
      parentOrganization: { "@type": "Organization", name: "Swiss Digital Studio", url: "https://www.swissdigitalstudio.ch" },
      address: { "@type": "PostalAddress", streetAddress: "Route de Derborence 28", postalCode: "1976", addressLocality: "Aven", addressRegion: "Valais", addressCountry: "CH" } },
    { "@type": "SoftwareApplication", name: "ClerkReady", applicationCategory: "BusinessApplication", operatingSystem: "Web", url: SITE_URL,
      description: DESC, publisher: { "@id": `${SITE_URL}/#org` }, offers: { "@type": "AggregateOffer", lowPrice: "49", highPrice: "149", priceCurrency: "USD", offerCount: 3, description: "Monthly plans per district; free trial available" } },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${caslon.variable}`} suppressHydrationWarning>
      <head>
        {/* Marks that scripts run, so scroll reveals only hide content when they can show it again. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_LD) }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
        <Analytics />
        <Track />
      </body>
    </html>
  );
}
