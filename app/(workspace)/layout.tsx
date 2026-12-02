import { redirect } from "next/navigation";
import Sidebar from "@/components/ws/Sidebar";
import { getWorkspace, isAdmin } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const ws = await getWorkspace();
  if (!ws) redirect("/login");
  return (
    <div className="ws">
      <Sidebar org={ws.profile.organization} email={ws.user.email ?? ""} planName={ws.planName} used={ws.used} quota={ws.quota} admin={isAdmin(ws.user.email)} />
      <main id="main" className="ws-main" tabIndex={-1}>{children}</main>
    </div>
  );
}
