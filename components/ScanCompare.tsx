"use client";
import { useEffect, useRef, useState } from "react";

// Before/after: the "before" (flat PDF text) is shown first. When the panel comes into view the scan plays once
// by itself; the reader can then replay it or drag the slider to compare at their own pace. No scroll hijacking.
export default function ScanCompare({ before, children }: { before: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const [p, setP] = useState(0);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    cancelAnimationFrame(raf.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setP(1); return; }
    setPlaying(true);
    const t0 = performance.now(), D = 2600;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / D);
      setP(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
      if (k < 1) raf.current = requestAnimationFrame(step); else setPlaying(false);
    };
    setP(0);
    raf.current = requestAnimationFrame((t) => requestAnimationFrame(step));
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting) { io.disconnect(); setTimeout(play, 900); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="scan" ref={box} style={{ ["--p" as string]: p.toFixed(3) }}>
      <div className="scan-labels" aria-hidden="true"><span>PDF as a screen reader hears it</span><span>ClerkReady page</span></div>
      <div className="scan-stage">
        <div className="scan-before raw" aria-label="Before: flat text from a PDF" role="region" tabIndex={0}>{before}</div>
        <div className="scan-after doc" aria-label="After: converted accessible page" role="region" tabIndex={0}>{children}</div>
        <div className="scan-line" aria-hidden="true" />
      </div>
      <div className="scan-ctrl">
        <button type="button" className="scan-play" onClick={play} disabled={playing}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor" /></svg>
          {p > 0.99 ? "Replay the scan" : "Run the scan"}
        </button>
        <label className="scan-range">
          <span>Drag to compare before and after</span>
          <input type="range" min={0} max={100} value={Math.round(p * 100)}
            aria-valuetext={`${Math.round(p * 100)}% converted`}
            onChange={(e) => { cancelAnimationFrame(raf.current); setPlaying(false); setP(Number(e.target.value) / 100); }} />
        </label>
      </div>
    </div>
  );
}
