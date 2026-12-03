// /app: this month at a glance, shortcuts, last searches, the pipeline.
import React, { useEffect, useState } from "react";
import { PROSPECT_STAGES, priceRange, tradeLabel } from "../../shared/saas-config.js";
import { saas } from "./api.js";
import { Button, Card, ErrorNote, PageTitle, Spinner, GRADIENT, GRADIENT_TEXT } from "./ui.jsx";
import { Icon, tradeColor, useApp } from "./AppShell.jsx";

const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);
const TIME_LABEL = { lt3: "moins de 3 h", mid: "3 à 10 h", gt10: "plus de 10 h" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hour12: false, timeZone: "Europe/Paris" }).format(new Date()));
  return h >= 18 || h < 5 ? "Bonsoir" : "Bonjour";
}

export const explorerHref = (trade, city) => `/app/explorer?trade=${encodeURIComponent(trade)}&city=${encodeURIComponent(city)}`;

export function timeAgo(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  if (d < 30) return `il y a ${d} j`;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(t));
}

function Meter({ label, used, limit, note }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const full = limit > 0 && used >= limit;
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] font-medium text-white/55">{label}</p>
        <p className="text-[13px] tabular-nums text-white/45">{limit > 0 ? `${pct} %` : ""}</p>
      </div>
      <p className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-white">
        {fmt(used)}<span className="text-[16px] text-white/35"> / {fmt(limit)}</span>
      </p>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used}>
        <div className={`h-full rounded-full transition-[width] duration-700 ${full ? "bg-amber-300" : GRADIENT}`} style={{ width: `${limit > 0 ? Math.max(pct, used > 0 ? 4 : 0) : 0}%` }} />
      </div>
      {note && <p className="mt-3 text-[12px] leading-5 text-white/45">{note}</p>}
    </Card>
  );
}

function Shortcut({ href, icon, title, text, accent }) {
  return (
    <a href={href} className="group relative flex min-h-[112px] flex-col justify-between overflow-hidden rounded-[22px] bg-[#0c0c0e] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] transition hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)]">
      {accent && <div aria-hidden="true" className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-30 blur-2xl ${GRADIENT}`} />}
      <span className={`relative grid h-10 w-10 place-items-center rounded-xl ${accent ? `${GRADIENT} text-white` : "bg-white/[0.07] text-white/80"}`}><Icon name={icon} className="h-5 w-5" /></span>
      <span className="relative mt-4 flex items-end justify-between gap-3">
        <span>
          <span className="block text-[15px] font-semibold tracking-[-0.02em] text-white">{title}</span>
          <span className="mt-0.5 block text-[13px] leading-5 text-white/50">{text}</span>
        </span>
        <Icon name="arrow" className="h-5 w-5 text-white/35 transition group-hover:translate-x-0.5 group-hover:text-white" />
      </span>
    </a>
  );
}

function OnboardingPlan({ answers }) {
  const trade = answers.trade;
  const city = String(answers.city || "").trim();
  const [lo, hi] = priceRange(trade);
  const price = Math.round((lo + hi) / 2 / 10) * 10;
  const target = Number(answers.target) || 0;
  const sales = target > 0 ? Math.max(1, Math.ceil(target / price)) : 0;
  const time = TIME_LABEL[answers.time];
  return (
    <Card className="relative overflow-hidden p-5 sm:p-6">
      <div aria-hidden="true" className={`pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full opacity-[0.16] blur-3xl ${GRADIENT}`} />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/40">Ton plan</p>
          <p className="mt-2 text-[18px] font-semibold leading-snug tracking-[-0.03em] text-white">
            {trade ? tradeLabel(trade) : "Commerces"}{city ? ` à ${city}` : ""}
            {sales > 0 && <span className="text-white/45"> · objectif {fmt(target)} € / mois</span>}
          </p>
          <p className="mt-1.5 max-w-xl text-[13px] leading-5 text-white/55">
            {sales > 0 ? <>Soit environ <span className={`font-semibold ${GRADIENT_TEXT}`}>{sales} {sales > 1 ? "ventes" : "vente"}</span> par mois à ~{fmt(price)} € le site (exemple de calcul, pas une promesse).</> : "Lance ta première recherche pour trouver tes futurs clients."}
            {time && <> Tu prévois {time} par semaine.</>}
          </p>
        </div>
        {trade && city && <Button as="a" href={explorerHref(trade, city)} size="sm" className="h-10 flex-none">Explorer {city}<Icon name="arrow" className="h-4 w-4" /></Button>}
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { me } = useApp();
  const [searches, setSearches] = useState(null);
  const [prospects, setProspects] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    Promise.all([saas("searches"), saas("prospects")])
      .then(([s, p]) => { if (!live) return; setSearches(s.searches || []); setProspects(p.prospects || []); })
      .catch((e) => { if (live) { setError(e.message); setSearches([]); setProspects([]); } });
    return () => { live = false; };
  }, []);

  const plan = me.plan || {};
  const counts = Object.fromEntries(PROSPECT_STAGES.map((s) => [s.id, 0]));
  for (const p of prospects || []) if (counts[p.stage] !== undefined) counts[p.stage] += 1;
  const totalProspects = prospects?.length || 0;
  const withSite = (prospects || []).filter((p) => p.siteId).length;
  const name = String(me.onboarding?.firstName || me.onboarding?.prenom || "").trim();

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={`${greeting()}${name ? ` ${name}` : ""}.`} tail="On trouve tes prochains clients ?"
        actions={<Button as="a" href="/app/explorer" variant="accent" size="md"><Icon name="search" className="h-[18px] w-[18px]" />Nouvelle recherche</Button>} />

      {me.onboarding && (me.onboarding.trade || me.onboarding.city) && <OnboardingPlan answers={me.onboarding} />}

      <section aria-label="Ce mois-ci">
        <h2 className="mb-3 text-[14px] font-semibold text-white/70">Ce mois-ci <span className="font-normal text-white/40">· formule {plan.name}</span></h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Meter label="Recherches" used={me.usage?.searches || 0} limit={plan.searches || 0} note="Rouvrir une recherche déjà faite ce mois-ci ne compte pas." />
          <Meter label="Sites créés" used={me.usage?.sites || 0} limit={plan.sites || 0} note={plan.sites ? "Remis à zéro le 1er du mois." : "Inclus dans les formules payantes."} />
          <Meter label="Sites en ligne" used={me.hosted || 0} limit={plan.hosted || 0} note={plan.hosted ? "En même temps, tous mois confondus." : "La mise en ligne est incluse dans les formules payantes."} />
        </div>
      </section>

      <section aria-label="Raccourcis" className="grid gap-3 sm:grid-cols-3">
        <Shortcut href="/app/explorer" icon="search" title="Nouvelle recherche" text="Une ville, un métier, la carte." accent />
        <Shortcut href="/app/prospects" icon="users" title="Mes prospects" text={prospects ? `${totalProspects} enregistré${totalProspects > 1 ? "s" : ""}` : "Ton suivi commercial"} />
        <Shortcut href="/app/sites" icon="layout" title="Mes sites" text={me.hosted ? `${me.hosted} en ligne` : "Crée, modifie, publie."} />
      </section>

      <ErrorNote>{error}</ErrorNote>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-white">Dernières recherches</h2>
            <a href="/app/explorer" className="inline-flex min-h-[40px] items-center text-[13px] font-semibold text-white/55 hover:text-white">Explorer</a>
          </div>
          {!searches ? <div className="grid h-24 place-items-center"><Spinner /></div> : searches.length ? (
            <ul className="mt-2 divide-y divide-white/[0.06]">
              {searches.slice(0, 6).map((s, i) => (
                <li key={`${s.trade}-${s.city}-${i}`}>
                  <a href={explorerHref(s.trade, s.city)} className="flex min-h-[52px] items-center gap-3 py-2 transition hover:text-white">
                    <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: tradeColor(s.trade) }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium text-white">{tradeLabel(s.trade)} · {s.city}</span>
                      <span className="block text-[12px] text-white/45">{s.count} commerce{s.count > 1 ? "s" : ""} sans site · {timeAgo(s.at)}</span>
                    </span>
                    <Icon name="arrow" className="h-4 w-4 text-white/30" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 rounded-2xl bg-white/[0.03] p-4">
              <p className="text-[13px] leading-5 text-white/55">Pas encore de recherche. Choisis une ville et un métier : on te montre les commerces qui n'ont pas de site.</p>
              <Button as="a" href="/app/explorer" size="sm" className="mt-3 h-10">Lancer ma première recherche</Button>
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-white">Ton suivi</h2>
            <a href="/app/prospects" className="inline-flex min-h-[40px] items-center text-[13px] font-semibold text-white/55 hover:text-white">Voir tout</a>
          </div>
          {!prospects ? <div className="grid h-24 place-items-center"><Spinner /></div> : (
            <>
              <ul className="mt-3 flex flex-col gap-2.5">
                {PROSPECT_STAGES.map((s) => {
                  const n = counts[s.id];
                  const pct = totalProspects ? Math.round((n / totalProspects) * 100) : 0;
                  return (
                    <li key={s.id} className="grid grid-cols-[110px_1fr_32px] items-center gap-3">
                      <span className="truncate text-[13px] text-white/65">{s.label}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                        <span className={`block h-full rounded-full ${s.id === "won" ? "bg-emerald-300" : s.id === "lost" ? "bg-white/25" : GRADIENT}`} style={{ width: `${n ? Math.max(pct, 4) : 0}%` }} />
                      </span>
                      <span className="text-right text-[13px] font-semibold tabular-nums text-white">{n}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 text-[12px] leading-5 text-white/45">
                {totalProspects ? `${totalProspects} prospect${totalProspects > 1 ? "s" : ""}, dont ${withSite} avec un site prêt à montrer.` : "Enregistre des commerces depuis l'explorateur pour suivre tes échanges ici."}
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
