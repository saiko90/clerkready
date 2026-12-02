"use client";
import { useEffect, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { CONVERT_URL, SUPABASE_KEY } from "@/lib/config";

const BOX = /[\u2610\u2611\u2612\u25A1\u25A0\u2713\u2714\u2717\u2718]/;

type Extracted = { struct: string; plain: string; pages: number; used: number; empty: number[]; images: { page: number; data: string }[] };
const MAX_SCAN_PAGES = 10;

async function extract(file: File, onStep: (s: string) => void): Promise<Extracted> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    wasmUrl: "/pdfjs/wasm/", cMapUrl: "/pdfjs/cmaps/", cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/", iccUrl: "/pdfjs/iccs/",
  }).promise;
  const n = Math.min(pdf.numPages, 12);
  const lines: string[] = [], plain: string[] = [], empty: number[] = [];
  for (let p = 1; p <= n; p++) {
    onStep(`Reading page ${p} of ${n}…`);
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    type Item = { x: number; w: number; s: string; h: number; b: boolean };
    const rows: { y: number; items: Item[] }[] = [];
    for (const raw of tc.items) {
      if (!("str" in raw) || !raw.str.trim()) continue;
      const it = raw;
      const y = it.transform[5], h = Math.round(Math.hypot(it.transform[2], it.transform[3]));
      const fam = tc.styles[it.fontName]?.fontFamily ?? "";
      let row = rows.find((r) => Math.abs(r.y - y) < 3);
      if (!row) { row = { y, items: [] }; rows.push(row); }
      row.items.push({ x: it.transform[4], w: it.width || 0, s: it.str, h, b: /bold|black|heavy|semibold/i.test(it.fontName + " " + fam) });
    }
    if (!rows.length) empty.push(p);
    rows.sort((a, b) => b.y - a.y);
    // Near checkbox glyphs, keep each text run's x position so boxes can be matched to their labels.
    const boxYs = rows.filter((r) => r.items.some((i) => BOX.test(i.s))).map((r) => r.y);
    for (const r of rows) {
      r.items.sort((a, b) => a.x - b.x);
      if (boxYs.some((y) => Math.abs(y - r.y) <= 40)) {
        const t = r.items.map((i) => `${i.s.trim()}@${Math.round(i.x + i.w / 2)}`).filter((x) => !x.startsWith("@")).join(" | ");
        lines.push(`[p${p} s${Math.max(...r.items.map((i) => i.h))} positions] ${t}`);
        plain.push(r.items.map((i) => i.s).join(" ").replace(/\s+/g, " ").trim());
        continue;
      }
      let t = "";
      r.items.forEach((i, k) => {
        if (k) {
          const pv = r.items[k - 1], gap = i.x - (pv.x + pv.w);
          if (gap > Math.max(pv.h, i.h) * 0.18 && !/\s$/.test(t) && !/^\s/.test(i.s)) t += " ";
        }
        t += i.s;
      });
      t = t.replace(/\s+/g, " ").trim();
      if (!t) continue;
      const h = Math.max(...r.items.map((i) => i.h)), b = r.items.some((i) => i.b);
      lines.push(`[p${p} s${h}${b ? " b" : ""} x${Math.round(r.items[0].x)}] ${t}`);
      plain.push(t);
    }
  }
  // Pages without a text layer are scans: render them as JPEG so the AI can read them.
  const images: { page: number; data: string }[] = [];
  for (const p of empty.slice(0, MAX_SCAN_PAGES)) {
    onStep(`Reading scanned page ${p}…`);
    const page = await pdf.getPage(p);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(2, 1400 / base.width) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    images.push({ page: p, data: canvas.toDataURL("image/jpeg", 0.72).split(",")[1] });
  }
  return { struct: lines.join("\n"), plain: plain.join(" "), pages: pdf.numPages, used: n, empty, images };
}

export default function Converter({ next = "/r/" }: { next?: string } = {}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [org, setOrg] = useState("");
  const [token, setToken] = useState<string | null>(null);
  // Signed-in users convert under their account: higher limit, documents listed on their dashboard.
  useEffect(() => {
    const sb = browserClient();
    sb.auth.getSession().then(async ({ data }) => {
      const s = data.session;
      if (!s) return;
      setToken(s.access_token);
      const { data: p } = await sb.from("cr_profiles").select("organization").eq("user_id", s.user.id).maybeSingle();
      if (p?.organization) setOrg((o) => o || p.organization);
    });
  }, []);
  const [status, setStatus] = useState("Choose a text-based PDF of up to 12 pages: an agenda, minutes or a public notice.");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [drag, setDrag] = useState(false);

  async function handle(file?: File) {
    if (!file || busy) return;
    setError(false);
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) { setError(true); setStatus("Please choose a PDF file."); return; }
    if (file.size > 25e6) { setError(true); setStatus("This file is over 25 MB. Try a smaller PDF."); return; }
    setBusy(true);
    try {
      const x = await extract(file, setStatus);
      if (x.plain.replace(/\s/g, "").length < 40 && !x.images.length) throw new Error("This PDF has no readable text. Upload the original export from Word instead.");
      const t0 = Date.now();
      const tick = setInterval(() => setStatus(`${x.images.length ? "Reading the scanned pages and rebuilding" : "Rebuilding"} the structure with AI… ${Math.round((Date.now() - t0) / 1000)} s`), 1000);
      let r: Response;
      try {
        r = await fetch(CONVERT_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ text: x.struct, plain: x.plain, pages: x.pages, emptyPages: x.empty, images: x.images, fileName: file.name, organization: org }),
        });
      } finally { clearInterval(tick); }
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.slug) throw new Error(data.error || "Conversion failed. Please try again.");
      setStatus("Done. Opening your report…");
      router.push(`${next}${data.slug}`);
    } catch (e) {
      setError(true);
      setStatus(e instanceof Error ? e.message : "Conversion failed.");
      setBusy(false);
    }
  }

  return (
    <div className="conv">
      <label className="lbl" htmlFor="org">Your town or district <span className="opt">(optional)</span></label>
      <input id="org" className="inp" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="e.g. Alder Creek Water District" maxLength={120} disabled={busy} />
      <div
        className={"drop" + (drag ? " on" : "")}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]); }}
      >
        <p className="dropt">Drop your agenda PDF here</p>
        <button type="button" className="btn" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Working…" : "Choose a PDF"}
        </button>
        <input ref={input} id="file" type="file" accept="application/pdf" hidden onChange={(e) => handle(e.target.files?.[0])} />
      </div>
      <p className={"status" + (error ? " err" : "")} role="status" aria-live="polite">{status}</p>
      <p className="fine">The text of your PDF is sent to an AI model for conversion and the result is stored so you can share it. Agendas and minutes are public records; do not upload confidential documents. Nothing is used to train models.</p>
    </div>
  );
}
