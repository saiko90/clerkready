"use client";
import { useEffect, useRef } from "react";

// Before/after: as the reader scrolls, a scanner line sweeps down and reveals the structured page
// over the flat PDF text. Both versions stay in the DOM; with reduced motion the result is shown at once.
export default function ScanCompare({ before, children }: { before: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.style.setProperty("--p", "1"); return; }
    let raf = 0;
    const update = () => {
      raf = 0;
      // the panel is pinned (sticky) inside a tall track: progress = how far the reader has scrolled through the track,
      // with a short hold at both ends so the "before" and the "after" are each seen whole
      const track = el.parentElement!, r = track.getBoundingClientRect(), vh = window.innerHeight;
      const raw = -r.top / Math.max(1, r.height - vh);
      const p = Math.min(1, Math.max(0, (raw - 0.12) / 0.7));
      el.style.setProperty("--p", p.toFixed(3));
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    return () => { window.removeEventListener("scroll", req); window.removeEventListener("resize", req); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="scan-track">
    <div className="scan" ref={box}>
      <div className="scan-labels" aria-hidden="true"><span>PDF as a screen reader hears it</span><span>ClerkReady page</span></div>
      <div className="scan-stage">
        <div className="scan-before raw" aria-label="Before: flat text from a PDF" role="region" tabIndex={0}>{before}</div>
        <div className="scan-after doc" aria-label="After: converted accessible page" role="region" tabIndex={0}>{children}</div>
        <div className="scan-line" aria-hidden="true" />
      </div>
    </div>
    </div>
  );
}
