import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Nav } from "@/components/Chrome";
import DemoVideo from "@/components/DemoVideo";

export const metadata: Metadata = {
  title: "ClerkReady in 60 seconds",
  description: "Watch how ClerkReady turns an agenda PDF into an accessible web page for ADA Title II, in about a minute.",
  alternates: { canonical: "/demo" },
  openGraph: { type: "video.other", images: ["/video/clerkready-explainer-poster.jpg"], videos: [{ url: "https://www.getclerkready.com/video/clerkready-explainer.mp4", type: "video/mp4", width: 1920, height: 1080 }] },
};

export default function Demo() {
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="wrap demo-page">
          <h1 id="demo-h">ClerkReady in 60 seconds</h1>
          <p className="lede">How a town or special district makes every agenda accessible, without changing how it works today. Captions are on; the transcript is below the video.</p>
          <DemoVideo headingId="demo-h" />
          <div className="cta" style={{ marginTop: 28 }}>
            <Link className="btn big" href="/try">Try it free on your next agenda</Link>
            <Link className="btn ghost big" href="/signup">Create an account</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
