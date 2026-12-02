"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import CopyButton from "./CopyButton";
import Icon from "./Icon";

export type Key = { id: string; prefix: string; label: string | null; created_at: string; last_used_at: string | null };

export default function ApiKeys({ initial }: { initial: Key[] }) {
  const [keys, setKeys] = useState(initial);
  const [fresh, setFresh] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const sb = browserClient();
  async function create() {
    setBusy(true); setErr("");
    const { data, error } = await sb.rpc("cr_create_api_key", { p_label: "WordPress" });
    if (error) setErr(/too many/.test(error.message) ? "You already have 5 keys. Delete one first." : "Could not create a key. Please try again.");
    else {
      setFresh(String(data));
      const { data: list } = await sb.from("cr_api_keys").select("id,prefix,label,created_at,last_used_at").order("created_at", { ascending: false });
      setKeys((list ?? []) as Key[]);
    }
    setBusy(false);
  }
  async function revoke(k: Key) {
    if (!window.confirm("Delete this key? Any website using it will stop converting PDFs.")) return;
    const { error } = await sb.from("cr_api_keys").delete().eq("id", k.id);
    if (!error) setKeys((x) => x.filter((y) => y.id !== k.id));
  }
  return (
    <div className="wkeys">
      {fresh ? (
        <div className="wfresh" role="status">
          <strong>Your new key. Copy it now: for your security we will not show it again.</strong>
          <div className="wlinkbox"><code>{fresh}</code><CopyButton text={fresh} label="Copy key" className="wbtn primary" /></div>
        </div>
      ) : (
        <button type="button" className="wbtn primary" onClick={create} disabled={busy}><Icon name="key" size={18} />{busy ? "Creating…" : "Create a key"}</button>
      )}
      {err && <p className="err" role="alert">{err}</p>}
      {!!keys.length && (
        <ul className="wkeylist" aria-label="Your keys">
          {keys.map((k) => (
            <li key={k.id}>
              <code>{k.prefix}…</code>
              <span className="wsmall">Created {new Date(k.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · {k.last_used_at ? `last used ${new Date(k.last_used_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "never used"}</span>
              <button type="button" className="wbtn sm danger" onClick={() => revoke(k)}><Icon name="trash" size={16} /><span className="sr-only">Delete key {k.prefix}</span></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
