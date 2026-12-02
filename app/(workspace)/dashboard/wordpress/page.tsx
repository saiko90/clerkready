import type { Metadata } from "next";
import ApiKeys, { type Key } from "@/components/ws/ApiKeys";
import Icon from "@/components/ws/Icon";
import { getWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "WordPress", robots: { index: false } };

export default async function WordPress() {
  const ws = (await getWorkspace())!;
  const { data } = await ws.supabase.from("cr_api_keys").select("id,prefix,label,created_at,last_used_at").order("created_at", { ascending: false });
  return (
    <div className="wpage">
      <header className="whead">
        <h1>WordPress</h1>
        <p className="wlede">If your website runs on WordPress, our plugin makes your PDFs accessible from the Media Library and adds the “Accessible version” link next to them automatically.</p>
      </header>
      <section className="wcard" aria-labelledby="inst-h">
        <h2 id="inst-h">Set it up once, about 3 minutes</h2>
        <ol className="wsteps">
          <li><span className="wsteps-n" aria-hidden="true">1</span><div><strong>Download the plugin</strong>
            <div className="wactions"><a className="wbtn primary" href="/downloads/clerkready-wordpress.zip" download><Icon name="download" size={18} />Download clerkready-wordpress.zip</a></div></div></li>
          <li><span className="wsteps-n" aria-hidden="true">2</span><div><strong>Install it:</strong> in WordPress, go to <em>Plugins → Add New Plugin → Upload Plugin</em>, choose the file, then click <em>Install Now</em> and <em>Activate</em>.</div></li>
          <li><span className="wsteps-n" aria-hidden="true">3</span><div><strong>Create a key</strong> and copy it.
            <ApiKeys initial={(data ?? []) as Key[]} /></div></li>
          <li><span className="wsteps-n" aria-hidden="true">4</span><div><strong>Paste the key</strong> in WordPress under <em>Settings → ClerkReady</em> and click <em>Save</em>. Done.</div></li>
        </ol>
      </section>
      <section className="wcard" aria-labelledby="use-h">
        <h2 id="use-h">Then, every day</h2>
        <ul className="wbullets">
          <li>In <em>Media → Library</em> (list view), click <strong>Make accessible</strong> under any PDF.</li>
          <li>Or tick <em>Convert new PDFs automatically</em> in the plugin settings: every PDF you upload is converted in the background.</li>
          <li>Wherever your pages link to that PDF, visitors now see an <strong>Accessible version</strong> link right next to it.</li>
        </ul>
      </section>
    </div>
  );
}
