// Copies the pdf.js worker and its decoders (JBIG2/JPEG 2000 wasm, character maps, standard fonts)
// into /public so the browser loads them from our own origin. Scanned PDFs need the wasm decoders.
import { copyFileSync, cpSync, existsSync, mkdirSync } from "node:fs";
const root = "node_modules/pdfjs-dist";
mkdirSync("public", { recursive: true });
if (existsSync(`${root}/build/pdf.worker.min.mjs`)) copyFileSync(`${root}/build/pdf.worker.min.mjs`, "public/pdf.worker.min.mjs");
for (const [from, to] of [["wasm", "pdfjs/wasm"], ["cmaps", "pdfjs/cmaps"], ["standard_fonts", "pdfjs/standard_fonts"], ["iccs", "pdfjs/iccs"]]) {
  if (existsSync(`${root}/${from}`)) cpSync(`${root}/${from}`, `public/${to}`, { recursive: true });
}
