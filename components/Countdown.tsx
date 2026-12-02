"use client";
import { useEffect, useState } from "react";

// Live countdown to the ADA Title II deadline for small governments and special districts.
const TARGET = Date.UTC(2028, 3, 26, 4, 0, 0); // April 26, 2028, midnight US Eastern (EDT)

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export default function Countdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const p = parts(TARGET - (now ?? Date.UTC(2026, 11, 2)));
  const cells: [string, number][] = [["days", p.d], ["hours", p.h], ["min", p.m], ["sec", p.s]];
  return (
    <div className="count">
      <p className="sr">{p.d} days until the April 26, 2028 deadline for small governments and special districts.</p>
      <div className="count-row" aria-hidden="true">
        {cells.map(([label, v]) => (
          <div className="cell" key={label}>
            <span className="digits" key={`${label}-${v}`}>{String(v).padStart(label === "days" ? 3 : 2, "0")}</span>
            <span className="unit">{label}</span>
          </div>
        ))}
      </div>
      <p className="count-cap">until <b>April 26, 2028</b>, the deadline for smaller governments and special districts</p>
    </div>
  );
}
