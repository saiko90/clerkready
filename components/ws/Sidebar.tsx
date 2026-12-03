"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "./Icon";

const NAV = [
  { href: "/dashboard", label: "Home", icon: "home", exact: true },
  { href: "/dashboard/convert", label: "Convert a PDF", icon: "upload" },
  { href: "/dashboard/documents", label: "My documents", icon: "docs" },
  { href: "/dashboard/email", label: "Send by email", icon: "mail" },
  { href: "/dashboard/watch", label: "Auto-convert", icon: "clock" },
  { href: "/dashboard/wordpress", label: "WordPress", icon: "wp" },
  { href: "/account", label: "Account & billing", icon: "user" },
];

export default function Sidebar({ org, email, planName, used, quota, admin }: { org: string | null; email: string; planName: string; used: number; quota: number | null; admin?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const pct = quota && Number.isFinite(quota) ? Math.min(100, Math.round((used / quota) * 100)) : null;
  return (
    <aside className={`ws-side${open ? " open" : ""}`} aria-label="Workspace">
      <div className="ws-brand">
        <Link href="/dashboard" className="ws-logo">
          <svg viewBox="0 0 30 30" aria-hidden="true" width="28" height="28"><circle cx="15" cy="15" r="13.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="15" cy="15" r="10" fill="#5cc3c9" /><path d="M10 15.5l3.4 3.4L20.5 11" fill="none" stroke="#062a2e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          ClerkReady
        </Link>
        <button type="button" className="ws-menu" aria-expanded={open} aria-controls="ws-nav" onClick={() => setOpen((o) => !o)}>
          <Icon name="menu" /><span className="sr-only">Menu</span>
        </button>
      </div>
      <div className="ws-org">
        <span className="ws-org-name">{org || "Your district"}</span>
        <span className="ws-org-mail">{email}</span>
      </div>
      <nav id="ws-nav" aria-label="Workspace">
        <ul>
          {(admin ? [...NAV, { href: "/admin", label: "Admin", icon: "chart" }] : NAV).map((n: { href: string; label: string; icon: string; exact?: boolean }) => {
            const active = n.exact ? path === n.href : path === n.href || path.startsWith(n.href + "/");
            return (
              <li key={n.href}>
                <Link href={n.href} aria-current={active ? "page" : undefined} className={active ? "on" : undefined}>
                  <Icon name={n.icon} />{n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="ws-foot">
        <div className="ws-usage">
          <span className="ws-plan">{planName}</span>
          <span>{quota === null ? `${used} document${used === 1 ? "" : "s"} this month` : Number.isFinite(quota) ? `${used} of ${quota} documents this month` : `${used} documents this month, unlimited`}</span>
          {pct !== null && <span className="meter" role="img" aria-label={`${pct}% of your monthly documents used`}><span style={{ width: `${pct}%` }} /></span>}
          {quota === null && <Link href="/account#billing" className="ws-upgrade">See plans</Link>}
        </div>
        <a className="ws-help" href="mailto:support@getclerkready.com?subject=ClerkReady%20help"><Icon name="help" size={18} />Help</a>
        <form action="/auth/signout" method="post"><button type="submit" className="ws-help"><Icon name="out" size={18} />Sign out</button></form>
      </div>
    </aside>
  );
}
