"use client";
import { useState } from "react";

export default function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn"
      onClick={async () => {
        try { await navigator.clipboard.writeText(window.location.origin + path); setDone(true); setTimeout(() => setDone(false), 2500); } catch { /* clipboard blocked */ }
      }}
    >
      {done ? "Link copied" : "Copy link"}
    </button>
  );
}
