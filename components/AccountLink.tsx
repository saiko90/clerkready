"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/client";

// Reads the session in the browser so public pages stay static.
export default function AccountLink() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => { browserClient().auth.getSession().then(({ data }) => setSignedIn(!!data.session)); }, []);
  return signedIn ? <Link className="l" href="/dashboard">Your documents</Link> : <Link className="l" href="/login">Sign in</Link>;
}
