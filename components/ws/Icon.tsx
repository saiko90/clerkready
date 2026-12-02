// Small line icons for the workspace (decorative: always next to a text label).
const P: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  upload: "M12 16V4m0 0-5 5m5-5 5 5M4 20h16",
  docs: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  wp: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM4.5 8.5l4.6 12.2M8 8h4.5M10.3 8l3.4 10 2.6-8.5c.6-2-.3-3.5-1.8-3.5M19.4 9.2 15.2 20",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6",
  out: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 0 1 4.9.7c0 1.8-2.4 2-2.4 3.8M12 17h.01",
  check: "M5 12.5l4.5 4.5L19 7",
  copy: "M8 8h11v13H8zM5 16H4V3h11v1",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  download: "M12 4v12m0 0-5-5m5 5 5-5M4 20h16",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14",
  menu: "M4 6h16M4 12h16M4 18h16",
  key: "M15 7a4 4 0 1 1-3.9 5H3v4h3v-2h2v-2h3.1A4 4 0 0 1 15 7z",
  chart: "M4 20h16M7 16v-5M12 16V6M17 16v-8",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
};
export default function Icon({ name, size = 20 }: { name: keyof typeof P | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={P[name] ?? ""} />
    </svg>
  );
}
