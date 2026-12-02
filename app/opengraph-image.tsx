import { ImageResponse } from "next/og";

export const alt = "ClerkReady: every agenda PDF, accessible in two minutes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72,
        background: "radial-gradient(ellipse 80% 90% at 75% 45%, #137680 0%, #0b5257 40%, #062a2e 80%, #041d20 100%)", color: "#fff", fontFamily: "serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 40 }}>
          <div style={{ width: 52, height: 52, borderRadius: 26, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", color: "#0b5d63" }}><svg width="30" height="30" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#0b5d63" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
          ClerkReady
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, lineHeight: 1.05, letterSpacing: -2, maxWidth: 900 }}>Every agenda PDF, accessible in two minutes</div>
          <div style={{ fontSize: 30, marginTop: 24, color: "rgba(238,246,246,.8)", fontFamily: "sans-serif" }}>ADA Title II · WCAG 2.1 AA · for small towns and special districts</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "rgba(238,246,246,.65)", fontFamily: "sans-serif" }}>
          <span>getclerkready.com</span><span>Deadline: April 26, 2028</span>
        </div>
      </div>
    ),
    size,
  );
}
