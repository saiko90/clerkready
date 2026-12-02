"use client";
import { useState } from "react";
import { CONVERT_URL, SUPABASE_KEY } from "@/lib/config";

export default function PilotForm({ slug, organization, dark }: { slug?: string; organization?: string | null; dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [org, setOrg] = useState(organization ?? "");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const r = await fetch(CONVERT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
        body: JSON.stringify({ action: "lead", email, organization: org, slug }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Something went wrong.");
      setDone(true);
      setMsg("Thank you. We will email you within one business day to set up your pilot account.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Something went wrong.");
    } finally { setBusy(false); }
  }

  if (done) return <p className={"status" + (dark ? " ondark" : "")} role="status">{msg}</p>;
  return (
    <form className={"pilot" + (dark ? " ondark" : "")} onSubmit={submit}>
      <div>
        <label className="lbl" htmlFor="pemail">Work email</label>
        <input id="pemail" className="inp" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      <div>
        <label className="lbl" htmlFor="porg">Town or district</label>
        <input id="porg" className="inp" value={org} onChange={(e) => setOrg(e.target.value)} maxLength={120} autoComplete="organization" />
      </div>
      <button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Request a pilot spot"}</button>
      {msg && <p className="status err" role="status">{msg}</p>}
    </form>
  );
}
