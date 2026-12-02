"use client";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/client";
import Icon from "./Icon";

export default function DeleteDoc({ slug, title }: { slug: string; title: string }) {
  const router = useRouter();
  return (
    <button type="button" className="wbtn danger" onClick={async () => {
      if (!window.confirm(`Delete "${title}"? Its public page will stop working. This cannot be undone.`)) return;
      const { error } = await browserClient().from("cr_documents").delete().eq("slug", slug);
      if (!error) { router.push("/dashboard/documents"); router.refresh(); }
    }}><Icon name="trash" size={18} />Delete this document</button>
  );
}
