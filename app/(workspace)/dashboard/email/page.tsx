import type { Metadata } from "next";
import CopyButton from "@/components/ws/CopyButton";
import { getWorkspace, inboxAddress } from "@/lib/workspace";

export const metadata: Metadata = { title: "Send by email", robots: { index: false } };

export default async function EmailIn() {
  const ws = (await getWorkspace())!;
  const address = inboxAddress(ws.profile.inbox_token ?? "");
  return (
    <div className="wpage">
      <header className="whead">
        <h1>Send by email</h1>
        <p className="wlede">The easiest way: email your PDF to your private ClerkReady address. A minute later, you get a reply with the link to the accessible page.</p>
      </header>
      <section className="wcard wmail" aria-labelledby="addr-h">
        <h2 id="addr-h">Your private address</h2>
        <code className="waddr xl">{address}</code>
        <div className="wactions">
          <CopyButton text={address} label="Copy address" className="wbtn primary" />
          <a className="wbtn" href={`mailto:${address}?subject=Agenda`}>Open my email app</a>
        </div>
        <p className="wsmall">Tip: save it in your contacts as “ClerkReady”. Only share it with people who post documents for you.</p>
      </section>
      <section className="wcard" aria-labelledby="how-h">
        <h2 id="how-h">How it works</h2>
        <ol className="wsteps">
          <li><span className="wsteps-n" aria-hidden="true">1</span><div><strong>Attach the PDF</strong> to a new email, or forward an email that has it. Up to 3 PDFs per email, 15 MB each.</div></li>
          <li><span className="wsteps-n" aria-hidden="true">2</span><div><strong>Send it to your address</strong> above. The subject and the message do not matter.</div></li>
          <li><span className="wsteps-n" aria-hidden="true">3</span><div><strong>Get the reply</strong> with the link to the accessible page and anything to check. The document also appears in <a href="/dashboard/documents">My documents</a>.</div></li>
        </ol>
      </section>
    </div>
  );
}
