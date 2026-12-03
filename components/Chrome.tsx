import Link from "next/link";
import AccountLink from "@/components/AccountLink";

export function Logo() {
  return (
    <Link className="logo" href="/">
      <svg viewBox="0 0 30 30" aria-hidden="true">
        <circle cx="15" cy="15" r="13.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="15" cy="15" r="10" fill="#0b5d63" />
        <path d="M10 15.5l3.4 3.4L20.5 11" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      ClerkReady
    </Link>
  );
}

export function Nav() {
  return (
    <nav className="top" aria-label="Main">
      <div className="wrap">
        <Logo />
        <Link className="l" href="/#how">How it works</Link>
        <Link className="l" href="/#deadlines">Deadlines</Link>
        <Link className="l" href="/#pricing">Pricing</Link>
        <Link className="l" href="/#faq">FAQ</Link>
        <Link className="l" href="/guides">Guides</Link>
        <Link className="l" href="/scan">Free scan</Link>
        <AccountLink />
        <Link className="btn" href="/try">Try it free</Link>
      </div>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="band" style={{ paddingBlock: 24 }}>
      <div className="wrap">
        <span>ClerkReady, a product of Swiss Digital Studio, Aven, Valais, Switzerland</span>
        <nav className="foot-links" aria-label="Footer">
          <Link href="/guides">Guides</Link>
          <Link href="/accessibility">Accessibility</Link>
          <Link href="/security">Security</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href="mailto:hello@getclerkready.com">Contact</a>
          <a href="https://www.swissdigitalstudio.ch">swissdigitalstudio.ch</a>
        </nav>
      </div>
    </footer>
  );
}
