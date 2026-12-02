"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import CopyButton from "./CopyButton";
import Icon from "./Icon";

export type Row = { slug: string; title: string; file_name: string | null; created_at: string; source: string; todo: number };

export default function DocTable({ rows: initial, site }: { rows: Row[]; site: string }) {
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "check" | "ready">("all");
  const [msg, setMsg] = useState("");
  const shown = useMemo(() => rows.filter((r) =>
    (filter === "all" || (filter === "check" ? r.todo > 0 : r.todo === 0)) &&
    (!q || `${r.title} ${r.file_name ?? ""}`.toLowerCase().includes(q.toLowerCase()))), [rows, q, filter]);
  async function remove(r: Row) {
    if (!window.confirm(`Delete "${r.title}"? Its public page will stop working. This cannot be undone.`)) return;
    const { error } = await browserClient().from("cr_documents").delete().eq("slug", r.slug);
    if (error) { setMsg("Could not delete. Please try again."); return; }
    setRows((x) => x.filter((y) => y.slug !== r.slug)); setMsg(`Deleted "${r.title}".`);
  }
  const counts = { all: rows.length, check: rows.filter((r) => r.todo).length, ready: rows.filter((r) => !r.todo).length };
  return (
    <>
      <div className="wtools">
        <label className="wsearch">
          <span className="sr-only">Search documents</span>
          <input type="search" placeholder="Search by title or file name" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="seg" role="radiogroup" aria-label="Show">
          {(["all", "check", "ready"] as const).map((f) => (
            <button key={f} type="button" role="radio" aria-checked={filter === f} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : f === "check" ? "To check" : "Ready"} <span>{counts[f]}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="wsmall" role="status">{msg}</p>
      {shown.length ? (
        <ul className="wdocs">
          {shown.map((r) => (
            <li key={r.slug}>
              <Link href={`/dashboard/documents/${r.slug}`} className="wdocs-main">
                <span className="wdocs-t">{r.title}</span>
                <span className="wdocs-m">
                  {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  {r.file_name ? ` · ${r.file_name}` : ""}{r.source !== "web" ? ` · via ${r.source === "email" ? "email" : "WordPress"}` : ""}
                </span>
              </Link>
              <span className={`pill ${r.todo ? "warn" : "ok"}`}>{r.todo ? `${r.todo} to check` : "Ready"}</span>
              <div className="wdocs-a">
                <CopyButton text={`${site}/d/${r.slug}`} label="Copy link" className="wbtn sm" />
                <a className="wbtn sm" href={`/d/${r.slug}`} target="_blank" rel="noopener"><Icon name="eye" size={18} />View<span className="sr-only"> {r.title} (opens in a new tab)</span></a>
                <button type="button" className="wbtn sm danger" onClick={() => remove(r)}><Icon name="trash" size={18} /><span className="sr-only">Delete {r.title}</span></button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="wempty"><p>{rows.length ? "No document matches." : "No documents yet."}</p>{!rows.length && <Link href="/dashboard/convert" className="wbtn primary"><Icon name="upload" size={18} />Convert my first PDF</Link>}</div>
      )}
    </>
  );
}
