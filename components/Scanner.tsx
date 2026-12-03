"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SCAN_URL, SUPABASE_KEY } from "@/lib/config";

type Check = { url: string; label: string; date: number; status: "ok" | "partial" | "fail" | "unreachable"; pages?: number; issues: string[] };
type Result = { host: string; pagesCrawled: number; pdfCount: number; checked: Check[]; failing: number; partial: number; passing: number; risk: "high" | "medium" | "low" | "unknown" };

const STEPS = ["Reading your home page…", "Looking for agenda and minutes pages…", "Collecting the PDF links…", "Opening the most recent PDFs…", "Checking tags, text, title and language…"];
const STATUS = { ok: "Basic checks pass", partial: "Needs work", fail: "Fails", unreachable: "Not checked" } as const;
const RISK = {
  high: { t: "High risk", d: "Most of the recent PDFs we checked would block a screen reader user." },
  medium: { t: "Medium risk", d: "Some recent PDFs miss basic accessibility features." },
  low: { t: "Low risk", d: "The recent PDFs we checked pass these basic tests. A full WCAG review still needs a person." },
  unknown: { t: "Not enough data", d: "We could not open enough PDFs to judge. Try the page that lists your agendas." },
} as const;
const fmt = (d: number) => (d ? new Date(Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "No date");

export default function Scanner() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const out = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 6000);
    return () => clearInterval(t);
  }, [busy]);
  useEffect(() => { if (res) out.current?.focus(); }, [res]);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setRes(null); setStep(0); setBusy(true);
    try {
      const r = await fetch(SCAN_URL, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }, body: JSON.stringify({ url: url.trim() }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "The scan failed. Please try again.");
      setRes(data as Result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The scan failed. Please try again.");
    } finally { setBusy(false); }
  }

  const tested = res ? res.failing + res.partial + res.passing : 0;
  return (
    <div className="scan">
      <form className="scan-form" onSubmit={run} aria-describedby="scan-help">
        <label htmlFor="scan-url">Your district or town website</label>
        <div className="scan-row">
          <input id="scan-url" name="url" type="text" inputMode="url" autoComplete="url" placeholder="www.yourdistrict.org" required value={url} onChange={(e) => setUrl(e.target.value)} disabled={busy} />
          <button className="btn big" type="submit" disabled={busy || !url.trim()}>{busy ? "Scanning…" : "Scan my PDFs"}</button>
        </div>
        <p id="scan-help" className="small">Free, no account. We read only public pages and never change anything on your site. It takes about a minute.</p>
      </form>

      <div role="status" aria-live="polite" className="scan-live">
        {busy && <p className="status">{STEPS[step]}</p>}
        {error && <p className="status err">{error}</p>}
      </div>

      {res && (
        <section className="scan-res" aria-labelledby="scan-res-h">
          <h2 id="scan-res-h" ref={out} tabIndex={-1}>Results for {res.host}</h2>
          <div className={`scan-risk ${res.risk}`}>
            <strong>{RISK[res.risk].t}</strong>
            <span>{RISK[res.risk].d}</span>
          </div>
          <dl className="scan-nums">
            <div><dt>PDFs linked from your site</dt><dd>{res.pdfCount}</dd></div>
            <div><dt>Recent PDFs checked</dt><dd>{tested}</dd></div>
            <div><dt>Fail</dt><dd>{res.failing}</dd></div>
            <div><dt>Need work</dt><dd>{res.partial}</dd></div>
          </dl>
          {res.checked.length > 0 && (
            <div className="scan-table">
              <table>
                <caption>The most recent PDFs we checked</caption>
                <thead><tr><th scope="col">Document</th><th scope="col">Date</th><th scope="col">Result</th><th scope="col">What we found</th></tr></thead>
                <tbody>
                  {res.checked.map((c) => (
                    <tr key={c.url}>
                      <th scope="row"><a href={c.url} target="_blank" rel="noreferrer">{c.label}<span className="sr-only"> (opens the PDF in a new tab)</span></a></th>
                      <td>{fmt(c.date)}</td>
                      <td><span className={`scan-pill ${c.status}`}>{STATUS[c.status]}</span></td>
                      <td>{c.issues.length ? <ul>{c.issues.map((i) => <li key={i}>{i}</li>)}</ul> : "Tagged, with text, title and language."}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="scan-next">
            <h3>Fix it without retraining anyone</h3>
            <p>ClerkReady turns each agenda or minutes PDF into an accessible web page in about two minutes, and checks that no word is added or dropped. Your PDFs stay as they are; you add the accessible link next to them.</p>
            <div className="cta">
              <Link className="btn big" href="/try">Convert your latest agenda free</Link>
              <Link className="btn ghost big" href="/signup">Create a free account</Link>
            </div>
          </div>
          <p className="small">These are automated checks of basic features (tags, text layer, title, language) on up to 12 recent PDFs. They do not replace a full WCAG 2.1 AA review, and passing them does not guarantee compliance.</p>
        </section>
      )}
    </div>
  );
}
