import type { Metadata } from "next";
import WatchForm, { WatchActions } from "@/components/ws/Watch";
import { getWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Automatic conversion", robots: { index: false } };

type W = { id: string; url: string; label: string | null; active: boolean; last_checked_at: string | null; last_error: string | null; seen: string[] | null };
const when = (s: string | null) => (s ? new Date(s).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "Not yet");

export default async function Watch() {
  const ws = (await getWorkspace())!;
  const { data, error } = await ws.supabase.from("cr_watches").select("id,url,label,active,last_checked_at,last_error,seen").order("created_at");
  const list = (data ?? []) as W[];
  return (
    <div className="wpage">
      <header className="whead">
        <h1>Automatic conversion</h1>
        <p className="wlede">Give us the page of your website where you post agendas and minutes. Every day, ClerkReady checks it, converts each new PDF and emails you the links. Nothing to upload.</p>
      </header>

      <section className="wcard" aria-labelledby="add-h">
        <h2 id="add-h">Add a page to watch</h2>
        {error ? <p className="wsmall">Automatic conversion is being set up. Please come back in a few minutes.</p> : <WatchForm count={list.length} />}
      </section>

      {list.length > 0 && (
        <section className="wcard" aria-labelledby="list-h">
          <h2 id="list-h">Pages we watch</h2>
          <ul className="wwatch">
            {list.map((w) => (
              <li key={w.id}>
                <div>
                  <strong>{w.label || new URL(w.url).hostname}</strong>
                  <a href={w.url} target="_blank" rel="noreferrer" className="wwatch-url">{w.url}<span className="sr-only"> (opens in a new tab)</span></a>
                  <span className="wsmall">
                    {!w.active ? "Paused" : w.last_error ? `Last check failed: ${w.last_error}` : w.seen === null ? (w.last_checked_at ? "First check in progress. You will get an email in a few minutes." : "First check soon.") : `Last checked ${when(w.last_checked_at)} · ${w.seen.length} PDFs known`}
                  </span>
                </div>
                <WatchActions id={w.id} active={w.active} url={w.url} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wcard" aria-labelledby="how-w">
        <h2 id="how-w">How it works</h2>
        <ol className="wsteps">
          <li><span className="wsteps-n" aria-hidden="true">1</span><div><strong>The first check</strong> converts your most recent PDF so you can see the result right away. Older PDFs are left alone.</div></li>
          <li><span className="wsteps-n" aria-hidden="true">2</span><div><strong>Every day after that</strong>, each new PDF on the page is converted (up to 3 a day per page) and counts toward your plan.</div></li>
          <li><span className="wsteps-n" aria-hidden="true">3</span><div><strong>You get an email</strong> with the links. Add each one next to its PDF on your website. Everything is also in <a href="/dashboard/documents">My documents</a>.</div></li>
        </ol>
      </section>
    </div>
  );
}
