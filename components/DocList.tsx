"use client";
import Link from "next/link";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client";

export type DocRow = { slug: string; title: string; created_at: string; pages: number | null; missing_words: string[] | null; notes: string[] | null; ocr_pages: number[] | null };

export default function DocList({ docs }: { docs: DocRow[] }) {
  const [rows, setRows] = useState(docs);
  const [msg, setMsg] = useState("");
  async function remove(d: DocRow) {
    if (!window.confirm(`Delete "${d.title}"? Its public page will stop working for anyone who has the link. This cannot be undone.`)) return;
    const { error } = await browserClient().from("cr_documents").delete().eq("slug", d.slug);
    if (error) { setMsg("Could not delete. Please try again."); return; }
    setRows((r) => r.filter((x) => x.slug !== d.slug));
    setMsg(`Deleted "${d.title}".`);
  }
  if (!rows.length) return <p className="empty">No documents yet. <Link href="/try">Convert your first PDF</Link>.</p>;
  return (
    <>
      <p className="small" role="status">{msg}</p>
      <table className="doc-table">
        <caption className="sr-only">Your converted documents</caption>
        <thead><tr><th scope="col">Document</th><th scope="col">Converted</th><th scope="col">To check</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>
          {rows.map((d) => {
            const todo = (d.notes?.length ?? 0) + (d.ocr_pages?.length ? 1 : 0) + (d.missing_words?.length ? 1 : 0);
            return (
              <tr key={d.slug}>
                <th scope="row"><Link href={`/d/${d.slug}`}>{d.title}</Link>{d.pages ? <span className="meta"> · {d.pages} page{d.pages > 1 ? "s" : ""}</span> : null}</th>
                <td>{new Date(d.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                <td>{todo ? <Link href={`/r/${d.slug}`}>{todo} item{todo > 1 ? "s" : ""}</Link> : <Link href={`/r/${d.slug}`}>Report</Link>}</td>
                <td className="act"><button type="button" className="linkbtn" onClick={() => remove(d)}>Delete<span className="sr-only"> {d.title}</span></button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
