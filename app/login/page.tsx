import type { Metadata } from "next";
import { Footer, Nav } from "@/components/Chrome";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false }, alternates: { canonical: "/login" } };

export default async function Login({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="narrow">
          <h1>Sign in</h1>
          <p className="lede" style={{ marginBottom: 24 }}>Keep every converted document in one place, with your district&apos;s name on each page and 30 conversions a day during the pilot.</p>
          <LoginForm expired={expired === "1"} />
        </div>
      </main>
      <Footer />
    </>
  );
}
