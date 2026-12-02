"use client";
import { useState } from "react";
import Icon from "./Icon";

export default function CopyButton({ text, label = "Copy", done = "Copied", className = "wbtn" }: { text: string; label?: string; done?: string; className?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className={className} onClick={async () => {
      try { await navigator.clipboard.writeText(text); } catch { /* clipboard blocked: the text stays visible to copy by hand */ }
      setOk(true); setTimeout(() => setOk(false), 2200);
    }}>
      <Icon name={ok ? "check" : "copy"} size={18} /><span aria-live="polite">{ok ? done : label}</span>
    </button>
  );
}
