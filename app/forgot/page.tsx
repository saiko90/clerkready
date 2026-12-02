import type { Metadata } from "next";
import { Footer, Nav } from "@/components/Chrome";
import { ForgotForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function Forgot() {
  return (
    <>
      <Nav />
      <main id="main" className="band">
        <div className="narrow auth-page">
          <h1>Reset your password</h1>
          <p className="lede">Enter the email you signed up with. We will send you a link to choose a new password.</p>
          <ForgotForm />
        </div>
      </main>
      <Footer />
    </>
  );
}
