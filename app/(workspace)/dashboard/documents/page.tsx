import type { Metadata } from "next";
import Link from "next/link";
import DocTable, { type Row } from "@/components/ws/DocTable";
import Icon from "@/components/ws/Icon";
import { SITE_URL } from "@/lib/site";
import { docStatus, getWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "My documents", robots: { index: false } };

export default async function Documents() {
  const ws = (await getWorkspace())!;
  const { data } = await ws.supabase.from("cr_documents")
    .select("slug,title,file_name,created_at,source,notes,ocr_pages,missing_words,added_words,source_words").eq("user_id", ws.user.id)
    .order("created_at", { ascending: false }).limit(500);
  const rows: Row[] = (data ?? []).map((d) => ({ slug: d.slug, title: d.title, file_name: d.file_name, created_at: d.created_at, source: d.source, todo: docStatus(d).todo }));
  return (
    <div className="wpage">
      <header className="whead row">
        <div>
          <h1>My documents</h1>
          <p className="wlede">Every page you converted. Copy a link and put it next to the PDF on your website.</p>
        </div>
        <Link href="/dashboard/convert" className="wbtn primary"><Icon name="upload" size={18} />Convert a PDF</Link>
      </header>
      <section className="wcard"><DocTable rows={rows} site={SITE_URL} /></section>
    </div>
  );
}
