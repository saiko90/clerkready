import type { Metadata } from "next";
import { Footer, Nav } from "@/components/Chrome";
import { SignInForm } from "@/components/AuthForms";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false }, alternates: { canonical: "/login" } };

export default async function Login({ searchParams }: { searchParams: Promise<{ expired?: string; confirmed?: string }> }) {
  const { expired, confirmed } = await searchParams;
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="narrow auth-page">
          <h1>Sign in</h1>
          <SignInForm notice={confirmed === "maybe" ? "That link was already used, so your email is probably confirmed. Sign in with your password." : confirmed ? "Your email is confirmed. Sign in to continue." : undefined} />
          <details className="alt-login" open={expired === "1"}>
            <summary>Prefer not to type a password? Get a sign-in link by email</summary>
            <LoginForm expired={expired === "1"} />
          </details>
        </div>
      </main>
      <Footer />
    </>
  );
}
