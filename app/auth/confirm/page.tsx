import type { Metadata } from "next";
import { Footer, Nav } from "@/components/Chrome";

export const metadata: Metadata = { title: "Continue", robots: { index: false } };

// Email security scanners (Outlook Safe Links, Gmail, government gateways) open links before the person does.
// A one-time token must not be spent by that visit, so this page only shows a button; the token is used on POST.
const TEXT: Record<string, { h: string; p: string; b: string }> = {
  signup: { h: "Confirm your email", p: "One click to activate your ClerkReady account.", b: "Confirm my email" },
  magiclink: { h: "Sign in to ClerkReady", p: "One click to sign in.", b: "Sign in" },
  recovery: { h: "Reset your password", p: "Continue to choose a new password.", b: "Choose a new password" },
};

export default async function Confirm({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const { token_hash = "", type = "" } = await searchParams;
  const t = TEXT[type];
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="narrow auth-page">
          {t && token_hash ? (
            <>
              <h1>{t.h}</h1>
              <p className="lede">{t.p}</p>
              <form method="post" action="/auth/verify">
                <input type="hidden" name="token_hash" value={token_hash} />
                <input type="hidden" name="type" value={type} />
                <button className="btn" type="submit">{t.b}</button>
              </form>
            </>
          ) : (
            <>
              <h1>This link is not valid</h1>
              <p className="lede">Please open the link from your email again, or <a href="/login">go to sign in</a>.</p>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
