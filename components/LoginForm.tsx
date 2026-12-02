"use client";
import { useState } from "react";
import { CONVERT_URL, SUPABASE_KEY } from "@/lib/config";

export default function LoginForm({ expired }: { expired: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [msg, setMsg] = useState(expired ? "That sign-in link has expired or was already used. Ask for a new one below." : "");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy"); setMsg("");
    try {
      const r = await fetch(CONVERT_URL, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY }, body: JSON.stringify({ action: "login", email }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Something went wrong. Please try again.");
      setState("sent");
    } catch (err) {
      setState("error"); setMsg((err as Error).message);
    }
  }

  if (state === "sent") {
    return (
      <div className="notice" role="status">
        <h2>Check your email</h2>
        <p>We sent a sign-in link to <strong>{email}</strong>. It works once and expires in one hour. If you do not see it, look in your spam or junk folder.</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="login-form" noValidate>
      {msg && <p className={state === "error" ? "err" : "info"} role="alert">{msg}</p>}
      <label htmlFor="login-email">Work email</label>
      <input id="login-email" className="inp" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={state === "busy"} />
      <button className="btn" type="submit" disabled={state === "busy" || !email}>{state === "busy" ? "Sending…" : "Email me a sign-in link"}</button>
      <p className="small">No password. New here? The same link creates your account.</p>
    </form>
  );
}
