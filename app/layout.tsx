import type { Metadata } from "next";
import { Inter, Libre_Caslon_Text } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const caslon = Libre_Caslon_Text({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-caslon", display: "swap" });

export const metadata: Metadata = {
  title: { default: "ClerkReady", template: "%s | ClerkReady" },
  description: "Turn agenda and minutes PDFs into accessible web pages for ADA Title II and WCAG 2.1 AA. Built for small towns and special districts.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${caslon.variable}`} suppressHydrationWarning>
      <head>
        {/* Marks that scripts run, so scroll reveals only hide content when they can show it again. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
