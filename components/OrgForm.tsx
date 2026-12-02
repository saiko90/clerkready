"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client";

export default function OrgForm({ userId, initial }: { userId: string; initial: string }) {
  const [org, setOrg] = useState(initial);
  const [msg, setMsg] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await browserClient().from("cr_profiles").upsert({ user_id: userId, organization: org.trim().slice(0, 200) || null });
    setMsg(error ? "Could not save. Please try again." : "Saved. New documents will show this name.");
  }
  return (
    <form onSubmit={save} className="org-form">
      <label htmlFor="org-name">Town or district name</label>
      <div className="row">
        <input id="org-name" className="inp" value={org} onChange={(e) => { setOrg(e.target.value); setMsg(""); }} maxLength={200} placeholder="e.g. Alder Creek Water District" />
        <button className="btn" type="submit">Save</button>
      </div>
      <p className="small" role="status">{msg}</p>
    </form>
  );
}
