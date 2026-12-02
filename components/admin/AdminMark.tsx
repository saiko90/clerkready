"use client";
import { useEffect } from "react";

// Marks this browser as the owner's so the page view counter skips it.
export default function AdminMark() {
  useEffect(() => { try { localStorage.setItem("cr-internal", "1"); } catch { /* storage blocked */ } }, []);
  return null;
}
