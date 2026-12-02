// The 68-second explainer. Captions are burned into the picture (always on); the transcript below
// gives the same words, plus what is shown, for screen reader users. No autoplay.
const TRANSCRIPT: [string, string][] = [
  ["Voice", "Every week, your town posts agendas, minutes and notices as PDFs. But for a resident who uses a screen reader, most of them sound like this."],
  ["Sound", "A fast robotic voice reads a jumble of words, page headers and page numbers. On screen: “One long wall of text.”"],
  ["Voice", "And the clock is running. By April 26, 2028, every small town and special district must publish accessible documents. In Colorado, it can already cost $3,500 per violation."],
  ["Voice", "Meet ClerkReady. Drop in the PDF you already have. In about a minute, it becomes a real web page, with headings, lists and tables that every screen reader can navigate."],
  ["Voice", "Upload it. Email it to your private address. Or let our WordPress plugin do it for you."],
  ["Voice", "Every word is checked against your original, and a short checklist shows what still needs a human eye. Then add one link: Accessible version. Done."],
  ["Voice", "ClerkReady. Accessible agendas, without the extra work. Try it free at getclerkready.com."],
];

export default function DemoVideo({ headingId }: { headingId?: string }) {
  return (
    <div className="demo">
      <div className="demo-frame">
        <video controls preload="none" playsInline poster="/video/clerkready-explainer-poster.jpg" aria-describedby={headingId}>
          <source src="/video/clerkready-explainer.mp4" type="video/mp4" />
          Your browser cannot play this video. <a href="/video/clerkready-explainer.mp4">Download it (MP4)</a>.
        </video>
      </div>
      <details className="demo-tr">
        <summary>Read the transcript</summary>
        <dl>{TRANSCRIPT.map(([who, text], i) => (<div key={i}><dt>{who}</dt><dd>{text}</dd></div>))}</dl>
      </details>
    </div>
  );
}
