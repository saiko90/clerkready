"use client";
import { useId, useState } from "react";

// One series per chart (no legend needed: the title names it). Bars grow from the baseline
// with rounded tops; hovering or focusing a day shows its value; the table gives the same data.
export default function Bars({ title, data }: { title: string; data: { day: string; v: number }[] }) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const W = 560, H = 150, PAD_L = 30, PAD_B = 22, PAD_T = 10;
  const max = Math.max(1, ...data.map((d) => d.v));
  const nice = max <= 4 ? max : Math.ceil(max / 5) * 5;
  const n = Math.max(1, data.length);
  const slot = (W - PAD_L) / n;
  const bw = Math.max(2, slot - 2);
  const y = (v: number) => PAD_T + (H - PAD_T - PAD_B) * (1 - v / nice);
  const fmt = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("fr-CH", { day: "2-digit", month: "2-digit" });
  const total = data.reduce((a, d) => a + d.v, 0);
  const h = hover !== null ? data[hover] : null;

  return (
    <figure className="wcard adm-chart" aria-labelledby={`${id}-t`}>
      <figcaption id={`${id}-t`} className="adm-chart-h">
        <span>{title}</span>
        <span className="adm-chart-tot">{h ? `${fmt(h.day)} : ${h.v}` : `Total : ${total}`}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}, total ${total} sur ${n} jours, maximum ${max} par jour`} onMouseLeave={() => setHover(null)}>
        {[0, nice / 2, nice].map((t) => (
          <g key={t}>
            <line x1={PAD_L} x2={W} y1={y(t)} y2={y(t)} className={t === 0 ? "adm-base" : "adm-grid"} />
            <text x={PAD_L - 6} y={y(t) + 4} textAnchor="end" className="adm-axis">{Number.isInteger(t) ? t : t.toFixed(1)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = PAD_L + i * slot + 1, top = y(d.v), hgt = H - PAD_B - top;
          const r = Math.min(4, bw / 2, hgt);
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)}>
              <rect x={PAD_L + i * slot} y={PAD_T} width={slot} height={H - PAD_T - PAD_B} fill="transparent" />
              {d.v > 0 && (
                <path className={`adm-mark${hover === i ? " on" : ""}`}
                  d={`M${x},${H - PAD_B} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${H - PAD_B} Z`} />
              )}
            </g>
          );
        })}
        {data.length > 0 && <text x={PAD_L} y={H - 6} className="adm-axis">{fmt(data[0].day)}</text>}
        {data.length > 1 && <text x={W} y={H - 6} textAnchor="end" className="adm-axis">{fmt(data[data.length - 1].day)}</text>}
      </svg>
      <details className="adm-data">
        <summary>Voir les chiffres</summary>
        <table className="adm-table"><thead><tr><th scope="col">Jour</th><th scope="col">Valeur</th></tr></thead>
          <tbody>{data.filter((d) => d.v).map((d) => <tr key={d.day}><td>{fmt(d.day)}</td><td>{d.v}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
