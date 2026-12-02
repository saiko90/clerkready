import { getDoc, standalone } from "@/lib/documents";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const d = await getDoc((await params).slug);
  if (!d) return new Response("Not found", { status: 404 });
  const name = d.slug.replace(/-[a-z0-9]{6}$/, "") || "document";
  return new Response(standalone(d), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.html"`,
    },
  });
}
