// Automatic conversion: each watched page (a district's agenda page) is read once a day. PDFs that
// appeared since the last visit are converted with the account's quota, and the owner gets an email.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { fetchCapped, guessDate, links, looksPdf, safeUrl } from "./scan.ts";
import { checkQuota, convertPdf, UserError } from "./convert.ts";

const SITE = "https://www.getclerkready.com";
const PER_RUN = 3;         // watched pages handled per invocation
const NEW_PER_PAGE = 3;    // conversions per page per day; the rest wait for the next run
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

type Watch = { id: string; user_id: string; url: string; seen: string[] | null; label: string | null };

export async function listPdfs(pageUrl: string) {
  const got = await fetchCapped(pageUrl, 2_000_000, 12000, "text/html");
  if (!got?.bytes || !/html/i.test(got.type)) throw new Error("The page could not be read.");
  const html = new TextDecoder().decode(got.bytes);
  const out = new Map<string, { url: string; label: string; date: number }>();
  for (const l of links(html, got.url)) {
    if (!looksPdf(l.href) || !safeUrl(l.href) || out.has(l.href)) continue;
    const path = (() => { try { return new URL(l.href).pathname; } catch { return ""; } })();
    out.set(l.href, { url: l.href, label: l.text || path.split("/").pop() || "PDF", date: guessDate(`${l.text} ${path}`) });
  }
  return [...out.values()].sort((a, b) => b.date - a.date);
}

async function notify(to: string, page: string, done: { title: string; url: string; report_url: string; todo: number }[], errors: string[]) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key || !to || (!done.length && !errors.length)) return;
  const items = done.map((d) => `<li style="margin:0 0 12px"><strong>${esc(d.title)}</strong><br><a href="${d.url}" style="color:#0b5d63">Open the accessible page</a> · <a href="${d.report_url}" style="color:#0b5d63">${d.todo ? `${d.todo} thing${d.todo > 1 ? "s" : ""} to check` : "Report"}</a></li>`).join("");
  const errs = errors.map((e) => `<li style="margin:0 0 8px;color:#b3261e">${esc(e)}</li>`).join("");
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f6f8f8;font-family:Arial,Helvetica,sans-serif;color:#14161a"><table role="presentation" width="100%"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" style="max-width:560px;background:#fff;border:1px solid #d9dee0;border-radius:12px"><tr><td style="padding:32px">
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:24px;margin:0 0 12px">${done.length ? "New documents made accessible" : "We could not convert a new document"}</h1>
<p style="font-size:15px;line-height:1.6;margin:0 0 14px">ClerkReady found ${done.length + errors.length} new PDF${done.length + errors.length > 1 ? "s" : ""} on <a href="${esc(page)}" style="color:#0b5d63">${esc(page)}</a>.</p>
<ul style="padding-left:18px;font-size:15px;line-height:1.5">${items}${errs}</ul>
<p style="font-size:14px;color:#4d5458;line-height:1.6;margin:16px 0 0">Add each page link next to its PDF on your website. Manage automatic conversion in <a href="${SITE}/dashboard/watch" style="color:#0b5d63">your workspace</a>.</p>
</td></tr></table><p style="font-size:12px;color:#4d5458;margin:16px 0 0">ClerkReady, Swiss Digital Studio, Route de Derborence 28, 1976 Aven, Switzerland</p></td></tr></table></body></html>`;
  const text = `ClerkReady found new PDFs on ${page}\n\n${done.map((d) => `${d.title}\nPage: ${d.url}\nReport: ${d.report_url}`).join("\n\n")}${errors.length ? "\n\nNot converted:\n" + errors.join("\n") : ""}\n\nManage automatic conversion: ${SITE}/dashboard/watch`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "ClerkReady <docs@getclerkready.com>", to: [to], subject: done.length ? "New accessible pages are ready" : "ClerkReady could not convert a new document", html, text }),
  });
  if (!r.ok) console.error("watch notify", r.status, await r.text());
}

// One watched page: first visit converts only the most recent PDF and remembers the rest.
export async function runWatch(db: SupabaseClient, w: Watch) {
  const now = new Date().toISOString();
  let pdfs;
  try { pdfs = await listPdfs(w.url); } catch (e) {
    await db.from("cr_watches").update({ last_checked_at: now, last_error: String((e as Error).message).slice(0, 200) }).eq("id", w.id);
    return { id: w.id, error: true };
  }
  const first = w.seen === null;
  const seen = new Set(w.seen ?? []);
  const fresh = pdfs.filter((p) => !seen.has(p.url));
  const todo = first ? fresh.slice(0, 1) : fresh.slice(0, NEW_PER_PAGE);
  const done: { title: string; url: string; report_url: string; todo: number }[] = [], errors: string[] = [];
  for (const p of todo) {
    try {
      const org = await checkQuota(db, w.user_id);
      const got = await fetchCapped(p.url, 15 * 1024 * 1024, 20000, "application/pdf");
      if (!got?.bytes) throw new UserError("The PDF could not be downloaded.");
      let name = new URL(p.url).pathname.split("/").pop() || "document.pdf"; try { name = decodeURIComponent(name); } catch { /* keep */ }
      const r = await convertPdf(db, w.user_id, got.bytes, name.slice(0, 200), "watch", org);
      done.push(r);
      seen.add(p.url);
    } catch (e) {
      if (e instanceof UserError) {
        errors.push(`${p.label}: ${e.message}`);
        if (/limit|plan includes|a day/i.test(e.message)) break; // quota reached: try again tomorrow
        seen.add(p.url); // unreadable or too large: do not retry every day
      } else { console.error("watch convert", e); errors.push(`${p.label}: the conversion failed; we will try again tomorrow.`); }
    }
  }
  if (first) for (const p of pdfs) seen.add(p.url);
  await db.from("cr_watches").update({ seen: [...seen].slice(-500), last_checked_at: now, last_error: null, last_found: done.length }).eq("id", w.id);
  if (done.length || errors.length) {
    const { data } = await db.auth.admin.getUserById(w.user_id);
    await notify(data?.user?.email ?? "", w.url, done, errors);
  }
  return { id: w.id, converted: done.length, errors: errors.length };
}

export async function runDue(db: SupabaseClient) {
  const since = new Date(Date.now() - 20 * 36e5).toISOString();
  const { data } = await db.from("cr_watches").select("id,user_id,url,seen,label")
    .eq("active", true).or(`last_checked_at.is.null,last_checked_at.lt.${since}`).order("last_checked_at", { ascending: true, nullsFirst: true }).limit(PER_RUN);
  const out = [];
  for (const w of (data ?? []) as Watch[]) {
    // Claim the page first so two overlapping runs never convert the same PDF twice.
    const { data: claimed } = await db.from("cr_watches").update({ last_checked_at: new Date().toISOString() })
      .eq("id", w.id).or(`last_checked_at.is.null,last_checked_at.lt.${since}`).select("id");
    if (claimed?.length) out.push(await runWatch(db, w));
  }
  return out;
}
