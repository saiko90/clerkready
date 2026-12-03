"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SCAN_URL, SUPABASE_KEY } from "@/lib/config";
import { browserClient } from "@/lib/supabase/client";
import Icon from "./Icon";

const MAX = 5;

export default function WatchForm({ count }: { count: number }) {
  const router = useRouter();
  const [url, setUrl] = useState(""), [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  if (count >= MAX) return <p className="wsmall">You are watching {MAX} pages, the maximum. Remove one to add another.</p>;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setMsg("");
    let u: URL;
    try { u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`); } catch { setErr("Enter the full address of the page, for example https://www.yourdistrict.org/agendas."); return; }
    setBusy(true);
    const sb = browserClient();
    const { data, error } = await sb.from("cr_watches").insert({ url: u.toString(), label: label.trim() || null }).select("id").single();
    if (error || !data) { setBusy(false); setErr("We could not add this page. Please check the address and try again."); return; }
    const { data: { session } } = await sb.auth.getSession();
    await fetch(SCAN_URL, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${session?.access_token ?? ""}` }, body: JSON.stringify({ action: "watch-now", id: data.id }) }).catch(() => {});
    setBusy(false); setUrl(""); setLabel("");
    setMsg("Added. We are checking the page now; you will get an email with your most recent document in a few minutes.");
    router.refresh();
  }

  return (
    <form className="auth-form" onSubmit={add}>
      <div className="afield">
        <label htmlFor="w-url">Address of your agendas page</label>
        <input id="w-url" type="text" inputMode="url" autoComplete="url" required placeholder="https://www.yourdistrict.org/agendas" value={url} onChange={(e) => setUrl(e.target.value)} />
        <p className="small">The page that lists your agenda and minutes PDFs, not the PDF itself.</p>
      </div>
      <div className="afield">
        <label htmlFor="w-label">Name for this page <span className="opt">(optional)</span></label>
        <input id="w-label" type="text" maxLength={120} placeholder="Board agendas" value={label} onChange={(e) => setLabel(e.target.value)} />
      </div>
      <button className="wbtn primary" type="submit" disabled={busy}>{busy ? "Adding…" : "Start watching"}</button>
      <div role="status" aria-live="polite">{msg && <p className="info">{msg}</p>}</div>
      {err && <p className="err" role="alert">{err}</p>}
    </form>
  );
}

export function WatchActions({ id, active, url }: { id: string; active: boolean; url: string }) {
  const router = useRouter();
  const sb = browserClient();
  return (
    <div className="wactions">
      <button type="button" className="wbtn" onClick={async () => { await sb.from("cr_watches").update({ active: !active }).eq("id", id); router.refresh(); }}>
        <Icon name="clock" size={18} />{active ? "Pause" : "Resume"}<span className="sr-only"> watching {url}</span>
      </button>
      <button type="button" className="wbtn danger" onClick={async () => {
        if (!window.confirm(`Stop watching ${url}? Documents already converted stay in My documents.`)) return;
        await sb.from("cr_watches").delete().eq("id", id); router.refresh();
      }}><Icon name="trash" size={18} />Remove<span className="sr-only"> {url}</span></button>
    </div>
  );
}
