import type { Metadata } from "next";
import { Footer, Nav } from "@/components/Chrome";
import { SignUpForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Create an account", description: "Create a free ClerkReady account to keep your accessible agendas in one place.", alternates: { canonical: "/signup" } };

export default function SignUp() {
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="narrow auth-page">
          <h1>Create your account</h1>
          <p className="lede">Free during the founding pilot. Keep every converted document in one place, with your district&apos;s name on each page.</p>
          <SignUpForm />
        </div>
      </main>
      <Footer />
    </>
  );
}
