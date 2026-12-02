"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Sends one anonymous page view per route change. The owner's browser is skipped
// once he has opened the admin dashboard (it sets "cr-internal" in localStorage).
export default function Track() {
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    try { if (localStorage.getItem("cr-internal") === "1") return; } catch { /* storage blocked */ }
    const body = JSON.stringify({ p: path, r: first.current ? document.referrer : "" });
    first.current = false;
    try {
      if (!navigator.sendBeacon?.("/api/v", new Blob([body], { type: "application/json" }))) {
        fetch("/api/v", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
      }
    } catch { /* ignore */ }
  }, [path]);
  return null;
}
