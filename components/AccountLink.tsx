"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client";

// Reads the session in the browser so public pages stay static.
export default function AccountLink() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => { browserClient().auth.getSession().then(({ data }) => setSignedIn(!!data.session)); }, []);
  return signedIn
    ? <Link className="btn ghost nav-acc" href="/dashboard">My workspace</Link>
    : <Link className="btn ghost nav-acc" href="/login">Log in</Link>;
}
