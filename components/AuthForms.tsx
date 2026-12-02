"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { AUTH_URL, SUPABASE_KEY } from "@/lib/config";

async function authCall(action: string, payload: Record<string, unknown>, token?: string) {
  const r = await fetch(AUTH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ action, ...payload }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong. Please try again.");
  return d;
}

function Field({ id, label, hint, ...p }: { id: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="afield">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="small" id={`${id}-hint`}>{hint}</p>}
      <input id={id} className="inp" aria-describedby={hint ? `${id}-hint` : undefined} {...p} />
    </div>
  );
}

export function SignInForm({ notice }: { notice?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await browserClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setErr(/confirm/i.test(error.message) ? "Please confirm your email first: open the link we sent you when you created your account." : "Wrong email or password.");
      setBusy(false); return;
    }
    router.push("/dashboard"); router.refresh();
  }
  return (
    <form onSubmit={submit} className="auth-form" noValidate>
      {notice && <p className="info" role="status">{notice}</p>}
      {err && <p className="err" role="alert">{err}</p>}
      <Field id="si-email" label="Work email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field id="si-pass" label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="btn" type="submit" disabled={busy || !email || !password}>{busy ? "Signing in…" : "Sign in"}</button>
      <p className="small"><Link href="/forgot">Forgot your password?</Link> · No account yet? <Link href="/signup">Create one</Link></p>
    </form>
  );
}

export function SignUpForm() {
  const [f, setF] = useState({ email: "", password: "", organization: "" });
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (f.password.length < 10) { setErr("Choose a password of at least 10 characters."); return; }
    setBusy(true); setErr("");
    try { await authCall("signup", f); setDone(true); } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }
  if (done) return (
    <div className="notice" role="status">
      <h2>Check your email</h2>
      <p>We sent a confirmation link to <strong>{f.email}</strong>. Open it to activate your account, then sign in. If you do not see it, look in your spam or junk folder.</p>
    </div>
  );
  return (
    <form onSubmit={submit} className="auth-form" noValidate>
      {err && <p className="err" role="alert">{err}</p>}
      <Field id="su-email" label="Work email" type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <Field id="su-pass" label="Password" hint="At least 10 characters." type="password" autoComplete="new-password" required minLength={10} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      <Field id="su-org" label="Town or district" hint="Shown on your converted pages. You can change it later." autoComplete="organization" maxLength={200} value={f.organization} onChange={(e) => setF({ ...f, organization: e.target.value })} />
      <button className="btn" type="submit" disabled={busy || !f.email || !f.password}>{busy ? "Creating your account…" : "Create my account"}</button>
      <p className="small">By creating an account you accept our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy policy</Link>. Already have an account? <Link href="/login">Sign in</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await authCall("reset", { email }); setDone(true); } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }
  if (done) return <div className="notice" role="status"><h2>Check your email</h2><p>If an account exists for <strong>{email}</strong>, we sent a link to choose a new password. It expires in one hour.</p></div>;
  return (
    <form onSubmit={submit} className="auth-form" noValidate>
      {err && <p className="err" role="alert">{err}</p>}
      <Field id="fp-email" label="Work email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn" type="submit" disabled={busy || !email}>{busy ? "Sending…" : "Email me a reset link"}</button>
      <p className="small"><Link href="/login">Back to sign in</Link></p>
    </form>
  );
}

export function PasswordForm({ reset }: { reset?: boolean }) {
  const [p1, setP1] = useState(""), [p2, setP2] = useState(""), [msg, setMsg] = useState(reset ? "Choose your new password below." : ""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setMsg("");
    if (p1.length < 10) { setErr("Choose a password of at least 10 characters."); return; }
    if (p1 !== p2) { setErr("The two passwords do not match."); return; }
    setBusy(true);
    const { error } = await browserClient().auth.updateUser({ password: p1 });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    setP1(""); setP2(""); setMsg("Your password has been updated.");
  }
  return (
    <form onSubmit={submit} className="auth-form" noValidate>
      {msg && <p className="info" role="status">{msg}</p>}
      {err && <p className="err" role="alert">{err}</p>}
      <Field id="np-1" label="New password" hint="At least 10 characters." type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} autoFocus={reset} />
      <Field id="np-2" label="Repeat the new password" type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} />
      <button className="btn" type="submit" disabled={busy || !p1 || !p2}>{busy ? "Saving…" : "Save password"}</button>
    </form>
  );
}

export function DeleteAccount() {
  const [open, setOpen] = useState(false), [typed, setTyped] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function del(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const { data } = await browserClient().auth.getSession();
      await authCall("delete_account", {}, data.session?.access_token);
      await browserClient().auth.signOut();
      window.location.href = "/?deleted=1";
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  }
  if (!open) return <button type="button" className="btn ghost danger" onClick={() => setOpen(true)}>Delete my account…</button>;
  return (
    <form onSubmit={del} className="auth-form">
      <p>This permanently deletes your account and every converted page. Links to those pages on your website will stop working. This cannot be undone.</p>
      {err && <p className="err" role="alert">{err}</p>}
      <Field id="del-confirm" label='Type DELETE to confirm' value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      <div className="row-btns">
        <button className="btn danger" type="submit" disabled={busy || typed !== "DELETE"}>{busy ? "Deleting…" : "Delete my account"}</button>
        <button className="btn ghost" type="button" onClick={() => { setOpen(false); setTyped(""); }}>Cancel</button>
      </div>
    </form>
  );
}
