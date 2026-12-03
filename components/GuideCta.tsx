import Link from "next/link";
export default function GuideCta() {
  return (
    <div className="cta">
      <h2 style={{ marginTop: 0 }}>Try it on your next agenda</h2>
      <p>Drop the PDF you already export from Word. ClerkReady returns an accessible web page and a short checklist in about two minutes. Free to try, no account needed.</p>
      <p><Link className="btn" href="/try">Convert a PDF now</Link></p>
      <p className="small">Not sure where you stand? <Link href="/scan">Scan your website&apos;s PDFs free</Link>.</p>
    </div>
  );
}
