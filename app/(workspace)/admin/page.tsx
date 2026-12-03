import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdminMark from "@/components/admin/AdminMark";
import Bars from "@/components/admin/Bars";
import { getWorkspace, isAdmin } from "@/lib/workspace";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

type Row = Record<string, string | number | null>;
type Stats = {
  days: number;
  kpi: Record<string, number>;
  by_source: Record<string, number>;
  devices: Record<string, number>;
  series: { day: string; visitors: number; pageviews: number; docs: number; signups: number }[];
  top_pages: Row[]; referrers: Row[]; countries: Row[]; recent_docs: Row[]; accounts: Row[]; leads: Row[]; recent_scans?: Row[];
};

const PERIODS = [7, 30, 90];
const nf = new Intl.NumberFormat("fr-CH");
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const dt = (s: unknown) => (s ? new Date(String(s)).toLocaleString("fr-CH", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" }) : "—");
const SRC: Record<string, string> = { web: "Site", email: "E-mail", wordpress: "WordPress", watch: "Automatique" };
const RISK: Record<string, string> = { high: "Élevé", medium: "Moyen", low: "Faible", unknown: "Inconnu" };
const STATUS: Record<string, string> = { active: "Actif", trialing: "Essai", past_due: "Paiement en retard", canceled: "Annulé", incomplete: "Incomplet", unpaid: "Impayé" };

function Delta({ now, prev }: { now: number; prev: number }) {
  if (!prev && !now) return <span className="adm-delta">=</span>;
  if (!prev) return <span className="adm-delta up">nouveau</span>;
  const pct = Math.round(((now - prev) / prev) * 100);
  return <span className={`adm-delta ${pct > 0 ? "up" : pct < 0 ? "down" : ""}`}>{pct > 0 ? "▲ +" : pct < 0 ? "▼ " : ""}{pct} %<span className="sr-only"> par rapport à la période précédente</span></span>;
}

function Tile({ label, value, sub, now, prev }: { label: string; value: string; sub?: string; now?: number; prev?: number }) {
  return (
    <div className="adm-tile">
      <span className="adm-lbl">{label}</span>
      <span className="adm-num">{value}</span>
      <span className="adm-sub">{now !== undefined && prev !== undefined && <Delta now={now} prev={prev} />}{sub && <span>{sub}</span>}</span>
    </div>
  );
}

function List({ title, rows, k, v, empty }: { title: string; rows: Row[]; k: string; v: string; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => Number(r[v]) || 0));
  return (
    <section className="wcard adm-list" aria-labelledby={`l-${k}`}>
      <h2 id={`l-${k}`}>{title}</h2>
      {rows.length ? (
        <ul>
          {rows.map((r, i) => (
            <li key={i}>
              <span className="adm-bar" style={{ width: `${(Number(r[v]) / max) * 100}%` }} aria-hidden="true" />
              <span className="adm-k">{String(r[k])}</span><span className="adm-v">{nf.format(Number(r[v]))}</span>
            </li>
          ))}
        </ul>
      ) : <p className="adm-empty">{empty}</p>}
    </section>
  );
}

export default async function Admin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const ws = (await getWorkspace())!;
  if (!isAdmin(ws.user.email)) notFound();
  const sp = await searchParams;
  const days = PERIODS.includes(Number(sp.d)) ? Number(sp.d) : 30;
  const { data, error } = await ws.supabase.rpc("cr_admin_stats", { p_days: days });
  if (error || !data) {
    return (
      <div className="wpage">
        <header className="whead"><p className="weyebrow">Admin</p><h1>Tableau de bord</h1></header>
        <div className="wcard"><p>Les statistiques ne sont pas encore disponibles : la base de données n&apos;a pas encore reçu la mise à jour du tableau de bord.</p><p className="adm-empty">{error?.message}</p></div>
      </div>
    );
  }
  const s = data as Stats;
  const k = s.kpi;
  const conv = k.visitors ? Math.round((k.docs_anon / k.visitors) * 1000) / 10 : 0;
  const funnel = [
    { label: "Visiteurs", n: k.visitors },
    { label: "Ont converti un PDF sans compte", n: k.docs_anon },
    { label: "Comptes créés", n: k.signups },
    { label: "Clients payants (total)", n: k.paying },
  ];
  const fmax = Math.max(1, ...funnel.map((f) => f.n));

  return (
    <div className="wpage adm">
      <AdminMark />
      <header className="whead adm-head">
        <div>
          <p className="weyebrow">Admin · hors comptes internes</p>
          <h1>Tableau de bord ClerkReady</h1>
        </div>
        <nav className="adm-period" aria-label="Période">
          {PERIODS.map((p) => (
            <Link key={p} href={`/admin?d=${p}`} aria-current={p === days ? "page" : undefined}>{p} jours</Link>
          ))}
        </nav>
      </header>

      <section className="adm-tiles" aria-label="Chiffres clés">
        <Tile label="Visiteurs uniques" value={nf.format(k.visitors)} now={k.visitors} prev={k.visitors_prev} sub={`${nf.format(k.pageviews)} pages vues`} />
        <Tile label="Documents convertis" value={nf.format(k.docs)} now={k.docs} prev={k.docs_prev} sub={`${nf.format(k.pages)} pages · ${nf.format(k.docs_anon)} sans compte`} />
        <Tile label="Inscriptions" value={nf.format(k.signups)} now={k.signups} prev={k.signups_prev} sub={`${nf.format(k.accounts_total)} comptes au total`} />
        <Tile label="Clients payants" value={nf.format(k.paying)} sub={`${money.format(Number(k.mrr))} de revenu mensuel`} />
        <Tile label="Comptes actifs" value={nf.format(k.active_accounts)} sub="ont converti sur la période" />
        <Tile label="Demandes pilote" value={nf.format(k.leads)} sub={`${conv} % des visiteurs convertissent`} />
        <Tile label="Scans gratuits" value={nf.format(k.scans ?? 0)} sub={`${nf.format(k.watches ?? 0)} pages surveillées par des clients`} />
      </section>

      <section className="adm-charts" aria-label="Évolution jour par jour">
        <Bars title="Visiteurs par jour" data={s.series.map((r) => ({ day: r.day, v: r.visitors }))} />
        <Bars title="Documents convertis par jour" data={s.series.map((r) => ({ day: r.day, v: r.docs }))} />
        <Bars title="Inscriptions par jour" data={s.series.map((r) => ({ day: r.day, v: r.signups }))} />
        <Bars title="Pages vues par jour" data={s.series.map((r) => ({ day: r.day, v: r.pageviews }))} />
      </section>

      <div className="adm-two">
        <section className="wcard" aria-labelledby="h-fun">
          <h2 id="h-fun">Entonnoir sur {days} jours</h2>
          <ol className="adm-funnel">
            {funnel.map((f) => (
              <li key={f.label}>
                <span className="adm-k">{f.label}</span>
                <span className="adm-track"><span style={{ width: `${(f.n / fmax) * 100}%` }} /></span>
                <span className="adm-v">{nf.format(f.n)}</span>
              </li>
            ))}
          </ol>
        </section>
        <List title="Origine des documents" rows={Object.entries(s.by_source).map(([src, n]) => ({ src: SRC[src] ?? src, n }))} k="src" v="n" empty="Aucun document sur la période." />
      </div>

      <div className="adm-three">
        <List title="Pages les plus vues" rows={s.top_pages} k="path" v="views" empty="Pas encore de visites enregistrées." />
        <List title="D'où viennent les visiteurs" rows={s.referrers} k="referrer" v="visitors" empty="Pas encore de données." />
        <List title="Pays" rows={s.countries} k="country" v="visitors" empty="Pas encore de données." />
      </div>

      <section className="wcard" aria-labelledby="h-docs">
        <h2 id="h-docs">Derniers documents convertis</h2>
        <div className="adm-scroll">
          <table className="adm-table">
            <thead><tr><th scope="col">Date</th><th scope="col">Document</th><th scope="col">Organisation</th><th scope="col">Compte</th><th scope="col">Origine</th><th scope="col">Pages</th></tr></thead>
            <tbody>
              {s.recent_docs.length ? s.recent_docs.map((d) => (
                <tr key={String(d.slug)}>
                  <td>{dt(d.created_at)}</td>
                  <td><a href={`/r/${d.slug}`} target="_blank" rel="noreferrer">{String(d.title)}</a></td>
                  <td>{d.organization ?? "—"}</td>
                  <td>{d.email ?? "Sans compte"}</td>
                  <td>{SRC[String(d.source)] ?? d.source}</td>
                  <td>{d.pages ?? "—"}</td>
                </tr>
              )) : <tr><td colSpan={6}>Aucun document.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="wcard" aria-labelledby="h-scans">
        <h2 id="h-scans">Derniers scans gratuits</h2>
        <div className="adm-scroll">
          <table className="adm-table">
            <thead><tr><th scope="col">Date</th><th scope="col">Site</th><th scope="col">PDF trouvés</th><th scope="col">Vérifiés</th><th scope="col">En échec</th><th scope="col">Risque</th></tr></thead>
            <tbody>
              {(s.recent_scans ?? []).length ? (s.recent_scans ?? []).map((r, i) => (
                <tr key={i}>
                  <td>{dt(r.created_at)}</td>
                  <td><a href={`https://${r.host}`} target="_blank" rel="noreferrer">{String(r.host)}</a></td>
                  <td>{r.pdf_count}</td><td>{r.checked}</td><td>{r.failing}</td><td>{RISK[String(r.risk)] ?? r.risk}</td>
                </tr>
              )) : <tr><td colSpan={6}>Aucun scan pour l&apos;instant.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="wcard" aria-labelledby="h-acc">
        <h2 id="h-acc">Comptes clients</h2>
        <div className="adm-scroll">
          <table className="adm-table">
            <thead><tr><th scope="col">Inscrit le</th><th scope="col">E-mail</th><th scope="col">Organisation</th><th scope="col">Abonnement</th><th scope="col">Documents</th><th scope="col">Dernier document</th></tr></thead>
            <tbody>
              {s.accounts.length ? s.accounts.map((a) => (
                <tr key={String(a.email)}>
                  <td>{dt(a.created_at)}</td>
                  <td>{a.email}</td>
                  <td>{a.organization ?? "—"}</td>
                  <td>{a.plan ? `${String(a.plan)} ${a.billing_interval === "year" ? "(annuel)" : "(mensuel)"} · ${STATUS[String(a.sub_status)] ?? a.sub_status}` : "Essai gratuit"}</td>
                  <td>{a.docs}</td>
                  <td>{dt(a.last_doc)}</td>
                </tr>
              )) : <tr><td colSpan={6}>Aucun compte client pour l&apos;instant.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="wcard" aria-labelledby="h-leads">
        <h2 id="h-leads">Demandes pilote</h2>
        <div className="adm-scroll">
          <table className="adm-table">
            <thead><tr><th scope="col">Date</th><th scope="col">E-mail</th><th scope="col">Organisation</th><th scope="col">Document testé</th></tr></thead>
            <tbody>
              {s.leads.length ? s.leads.map((l, i) => (
                <tr key={i}>
                  <td>{dt(l.created_at)}</td>
                  <td><a href={`mailto:${l.email}`}>{l.email}</a></td>
                  <td>{l.organization ?? "—"}</td>
                  <td>{l.document_slug ? <a href={`/r/${l.document_slug}`} target="_blank" rel="noreferrer">Voir</a> : "—"}</td>
                </tr>
              )) : <tr><td colSpan={4}>Aucune demande.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <p className="adm-note">
        Visites comptées par ClerkReady depuis le 2 décembre 2026, sans cookie. Ton propre navigateur n&apos;est plus compté depuis que tu as ouvert cette page.
        Historique antérieur : <a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Vercel Analytics</a>. Paiements détaillés : <a href="https://dashboard.stripe.com" target="_blank" rel="noreferrer">Stripe</a>.
      </p>
    </div>
  );
}
