import type { Doc } from "./documents";

export type Check = { state: "pass" | "warn" | "na"; label: string; detail: string };

// Structure checks run on the sanitized HTML. They cover document structure only, not full WCAG conformance.
export function runChecks(d: Doc): Check[] {
  const html = d.html;
  const levels = [...html.matchAll(/<h([1-4])[\s>]/g)].map((m) => Number(m[1]));
  const h1 = levels.filter((l) => l === 1).length;
  let skip = false;
  for (let i = 1; i < levels.length; i++) if (levels[i] > levels[i - 1] + 1) skip = true;
  const tables = html.match(/<table[\s\S]*?<\/table>/g) ?? [];
  const tablesOk = tables.every((t) => /<th[\s>]/.test(t));
  const lists = (html.match(/<(ul|ol)[\s>]/g) ?? []).length;
  const links = [...html.matchAll(/<a [^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").trim());
  const vague = links.filter((t) => /^(click here|here|link|more|read more)$/i.test(t));
  const missing = d.missing_words ?? [], added = d.added_words ?? [];
  const src = d.source_words ?? 0;
  const ocr = d.ocr_pages ?? [];

  const c: Check[] = [
    { state: d.title ? "pass" : "warn", label: "Page title", detail: d.title || "Missing" },
    { state: d.lang ? "pass" : "warn", label: "Language declared", detail: `lang="${d.lang}"` },
    { state: h1 === 1 ? "pass" : "warn", label: "One main heading", detail: h1 === 1 ? "Exactly one h1" : `${h1} h1 found` },
    { state: levels.length && !skip ? "pass" : "warn", label: "Heading order", detail: levels.length ? (skip ? "A heading level is skipped" : `${levels.length} headings, no level skipped`) : "No headings" },
    { state: lists ? "pass" : "na", label: "Lists", detail: lists ? `${lists} real list(s)` : "No lists in this document" },
    { state: tables.length ? (tablesOk ? "pass" : "warn") : "na", label: "Table headers", detail: tables.length ? (tablesOk ? `${tables.length} table(s) with header cells` : "A table has no header cells") : "No tables" },
    { state: links.length ? (vague.length ? "warn" : "pass") : "na", label: "Link text", detail: links.length ? (vague.length ? `${vague.length} vague link(s)` : "All links descriptive") : "No links" },
    src === 0
      ? { state: "na", label: "Nothing lost", detail: "No text layer to compare with: the whole document was read from images" }
      : {
      state: missing.length <= Math.max(3, src * 0.03) ? "pass" : "warn", label: "Nothing lost",
      detail: missing.length ? `${missing.length} word(s) from the PDF are not on the page, usually headers and footers: ${missing.slice(0, 10).join(", ")}` : "Every word of the PDF is on the page",
    },
    ocr.length
      ? { state: "na", label: "Nothing added", detail: "Not checkable on scanned pages: proofread them instead" }
      : { state: added.length ? "warn" : "pass", label: "Nothing added", detail: added.length ? `New words to check: ${added.slice(0, 10).join(", ")}` : "No word was added" },
  ];
  if (ocr.length) c.push({ state: "warn", label: "Read from a scan", detail: `Page ${ocr.join(", ")} had no text and was read from the image. Proofread names, numbers, dates and amounts against the original.` });
  const lost = (d.empty_pages ?? []).filter((p) => !ocr.includes(p));
  if (lost.length) c.push({ state: "warn", label: "Pages without text", detail: `Page ${lost.join(", ")} has no text layer and could not be read. Its content is missing: check the original.` });
  for (const n of d.notes ?? []) c.push({ state: "warn", label: "Human review", detail: n });
  return c;
}
