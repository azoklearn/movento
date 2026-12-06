// /app: the studio's home. A sky hero with the city + trade search, the first
// four steps, then this month at a glance, the last searches, sites and the
// pipeline.
import React, { useEffect, useRef, useState } from "react";
import { FOUNDER_DISCOUNT, FREE_LOCKED_MESSAGE, PROSPECT_STAGES, SAAS_TRADES, priceRange, siteReadOnly, tradeLabel } from "../../shared/saas-config.js";
import { saas } from "./api.js";
import { Card, ErrorNote, Spinner, GRADIENT, GRADIENT_TEXT } from "./ui.jsx";
import { Icon, tradeColor, useApp } from "./AppShell.jsx";
import { SearchBar, explorerSearchHref, validTrade } from "./SearchBar.jsx";

const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);

// The sky of the landing page (Landing.jsx), behind the hero.
const SKY = (w, q = 85) => `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=${w}&q=${q}`;

// Ideas for a first search, in the plural the chips read best in.
const IDEAS = [
  ["hairdresser", "Lyon", "Coiffeurs à Lyon"],
  ["restaurant", "Nantes", "Restaurants à Nantes"],
  ["cafe", "Lille", "Cafés à Lille"],
  ["garage", "Toulouse", "Garages à Toulouse"],
  ["florist", "Bordeaux", "Fleuristes à Bordeaux"],
];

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

// ---------------------------------------------------------------- hero

function Hero({ me }) {
  const { navigate } = useApp();
  const ob = me.onboarding || {};
  const [city, setCity] = useState(String(ob.city || "").slice(0, 80));
  const [trade, setTrade] = useState(validTrade(ob.trade) ? ob.trade : SAAS_TRADES[0].id);
  const [error, setError] = useState("");
  const input = useRef(null);
  const handle = String(me.email || "").split("@")[0];

  const go = (t, c) => {
    const name = String(c || "").trim();
    if (name.length < 2) { setError("Entre le nom d'une ville."); input.current?.focus(); return; }
    navigate(explorerSearchHref(t, name));
  };
  // The user's own trade and city first, when the guided start gave them.
  const ideas = validTrade(ob.trade) && String(ob.city || "").trim().length >= 2
    ? [[ob.trade, String(ob.city).trim(), `${tradeLabel(ob.trade)} à ${String(ob.city).trim()}`], ...IDEAS.filter(([t, c]) => !(t === ob.trade && c === ob.city))].slice(0, 4)
    : IDEAS.slice(0, 4);

  return (
    <section aria-labelledby="home-title" className="relative isolate -mx-4 -mt-5 overflow-hidden sm:mx-0 sm:mt-0 sm:rounded-[28px] sm:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#1b2a44]">
        <img src={SKY(1280, 80)} srcSet={`${SKY(1280, 80)} 1280w, ${SKY(2400)} 2400w`} sizes="(min-width: 1024px) 1100px, 100vw" alt="" fetchpriority="high"
          className="h-full w-full scale-[1.03] object-cover object-[50%_62%]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,5,10,0.28)_0%,rgba(5,5,10,0.42)_45%,rgba(0,0,0,0.92)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_42%,rgba(0,0,0,0.25),transparent_75%)]" />
      </div>
      <div className="mx-auto flex max-w-[820px] flex-col items-center px-4 pb-10 pt-12 text-center sm:px-8 sm:pb-14 sm:pt-20">
        <p className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-white/90 sm:text-[17px]">
          <img src="/logo.png?v=4" alt="" width="24" height="24" className="h-6 w-6" />
          <span className="max-w-[22ch] truncate sm:max-w-[36ch]">{greeting()},{handle ? ` ${handle}` : ""}</span>
        </p>
        <h1 id="home-title" className="mt-4 text-[clamp(2.1rem,5.6vw,4rem)] font-semibold leading-[1.02] tracking-[-0.05em] text-white [text-shadow:0_2px_30px_rgba(0,0,0,0.35)] [text-wrap:balance]">
          On trouve ton prochain <span className={GRADIENT_TEXT}>client</span> ?
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-6 text-white/75 sm:text-[16px]">Une ville, un métier : on te montre les commerces qui n'ont pas encore de site.</p>
        <div className="mt-7 w-full">
          <SearchBar city={city} trade={trade} onCity={(v) => { setCity(v); setError(""); }} onTrade={setTrade} onSubmit={() => go(trade, city)} inputRef={input} idPrefix="home" />
          {error && <p className="mt-2 text-[13px] font-medium text-red-200" role="alert">{error}</p>}
        </div>
        <ul className="mt-5 flex w-full flex-wrap justify-center gap-2" aria-label="Idées de recherche">
          {ideas.map(([t, c, label]) => (
            <li key={label}>
              <button type="button" onClick={() => go(t, c)}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-white/[0.12] px-3.5 text-[13px] font-medium text-white/90 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)] backdrop-blur-md transition hover:bg-white/[0.2] hover:text-white">
                <span className="h-2 w-2 rounded-full" style={{ background: tradeColor(t) }} />{label}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[12px] text-white/55">
          {me.plan?.searches ? `${Math.max(0, me.plan.searches - (me.usage?.searches || 0))} recherche${me.plan.searches - (me.usage?.searches || 0) > 1 ? "s" : ""} restante${me.plan.searches - (me.usage?.searches || 0) > 1 ? "s" : ""} ce mois-ci.` : ""}
          {me.plan?.resultsPerSearch && <> Jusqu’à {me.plan.resultsPerSearch} commerces par recherche.</>}
        </p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- founder

// For a founding member (`me.founder`, decided by the server): their discount,
// one line, to the plans. Closed for good on this browser once dismissed.
const FOUNDER_BANNER_KEY = "movento.founder-banner.closed";
function FounderBanner() {
  const [closed, setClosed] = useState(() => {
    try { return window.localStorage.getItem(FOUNDER_BANNER_KEY) === "1"; } catch { return false; }
  });
  if (closed) return null;
  const close = () => {
    setClosed(true);
    try { window.localStorage.setItem(FOUNDER_BANNER_KEY, "1"); } catch { /* closed for this visit */ }
  };
  return (
    <div className="relative flex items-center gap-3 overflow-hidden rounded-[18px] bg-[#0c0c0e] py-2.5 pl-4 pr-2 shadow-[inset_0_0_0_1px_rgba(199,125,255,0.28)] sm:pl-5" role="note">
      <div aria-hidden="true" className={`pointer-events-none absolute -left-10 top-1/2 h-24 w-40 -translate-y-1/2 rounded-full opacity-20 blur-2xl ${GRADIENT}`} />
      <Icon name="spark" className="relative h-[18px] w-[18px] text-[#E2B9FF]" />
      <p className="relative min-w-0 flex-1 text-[13.5px] leading-5 text-white/75">
        <span className="font-semibold text-white">Membre fondateur :</span> −{FOUNDER_DISCOUNT} % sur ton abonnement, à vie tant que tu restes abonné.{" "}
        <a href="/app/abonnement" className="whitespace-nowrap font-semibold text-[#E2B9FF] underline-offset-4 hover:text-white hover:underline">Voir les formules</a>
      </p>
      <button type="button" onClick={close} aria-label="Fermer ce message" className="relative grid h-10 w-10 flex-none place-items-center rounded-full text-white/45 transition hover:bg-white/[0.06] hover:text-white">
        <Icon name="close" className="h-4 w-4" />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- first steps

// On the free plan the last two steps need a paid plan: they say so and
// open the plans, and the site of step 2 is seen on its creation screen.
function FirstSteps({ me, searches, sites, openPlans }) {
  const loading = searches === null || sites === null;
  const lastSite = (sites || []).slice().sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))[0];
  const free = siteReadOnly(me.plan);
  const unlock = { label: "Débloquer avec Starter", onClick: () => openPlans?.(FREE_LOCKED_MESSAGE) };
  const steps = [
    { title: "Trouve un commerce sans site", text: "Une ville et un métier, dans la barre en haut de cette page.",
      done: (searches || []).length > 0 || (me.usage?.searches || 0) > 0,
      cta: { label: "Chercher", onClick: () => document.getElementById("home-city")?.focus() } },
    { title: "Crée son site", text: "Clique sur un commerce, puis sur « Créer son site » : l'IA l'écrit pour lui.",
      done: (sites || []).length > 0 || (me.usage?.sites || 0) > 0,
      cta: { label: "Ouvrir l'explorateur", href: "/app/explorer" } },
    { title: "Change-le avec l'assistant", text: free ? "Demande un texte, une couleur, une photo : l'assistant modifie le site. Inclus dès Starter." : "Demande un texte, une couleur, une photo : l'assistant modifie le site.",
      done: (me.usage?.assistant || 0) > 0, locked: free,
      cta: free ? unlock : lastSite ? { label: "Ouvrir mon site", href: `/app/sites/${encodeURIComponent(lastSite.id)}` } : { label: "Mes sites", href: "/app/sites" } },
    { title: "Publie-le", text: free ? "Le site en ligne et son lien à envoyer au commerçant. Inclus dès Starter." : "Un clic sur « Publier » : le site est en ligne, prêt à montrer.",
      done: (me.hosted || 0) > 0 || (sites || []).some((s) => s.published), locked: free,
      cta: free ? unlock : lastSite ? { label: "Publier", href: `/app/sites/${encodeURIComponent(lastSite.id)}` } : { label: "Mes sites", href: "/app/sites" } },
  ];
  const done = steps.filter((s) => s.done).length;
  const current = steps.findIndex((s) => !s.done);

  return (
    <Card className="p-5 sm:p-6" aria-labelledby="first-steps">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="first-steps" className="text-[17px] font-semibold tracking-[-0.02em] text-white">Premiers pas</h2>
        <p className="text-[13px] font-semibold tabular-nums text-white/50" aria-label={`${done} étapes sur 4`}>{loading ? "…" : `${done} / 4`}</p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-label="Premiers pas" aria-valuemin={0} aria-valuemax={4} aria-valuenow={done}>
        <div className={`h-full rounded-full transition-[width] duration-700 ${GRADIENT}`} style={{ width: `${(done / 4) * 100}%` }} />
      </div>
      <ol className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((s, i) => {
          const active = !loading && i === current;
          return (
            <li key={s.title} className={`flex flex-col rounded-[18px] p-4 transition ${active ? "bg-[#C25BF5]/[0.08] shadow-[inset_0_0_0_1.5px_rgba(194,91,245,0.55)]" : "bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]"}`}>
              <div className="flex items-center gap-2.5">
                <span className={`grid h-6 w-6 flex-none place-items-center rounded-full text-[12px] font-bold ${s.done ? "bg-emerald-400 text-black" : active ? `${GRADIENT} text-white` : "bg-white/[0.08] text-white/60"}`}>
                  {s.done ? <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} /> : s.locked ? <Icon name="lock" className="h-3.5 w-3.5" strokeWidth={2.2} /> : i + 1}
                </span>
                <span className={`text-[14px] font-semibold ${s.done ? "text-white/55 line-through decoration-white/25" : "text-white"}`}>{s.title}</span>
              </div>
              <p className="mt-2 text-[13px] leading-5 text-white/50">{s.text}</p>
              {active && (
                s.cta.href
                  ? <a href={s.cta.href} className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 self-start text-[13px] font-semibold text-[#D9B3FF] hover:text-white">{s.cta.label}<Icon name="arrow" className="h-4 w-4" /></a>
                  : <button type="button" onClick={s.cta.onClick} className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 self-start text-[13px] font-semibold text-[#D9B3FF] hover:text-white">{s.cta.label}<Icon name="arrow" className="h-4 w-4" /></button>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

// ---------------------------------------------------------------- blocks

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

// The goal from the guided start, and the way to the 30-day plan.
function PlanTeaser({ answers }) {
  const trade = answers.trade;
  const city = String(answers.city || "").trim();
  const [lo, hi] = priceRange(trade);
  const price = Number(answers.sitePrice) || Math.round((lo + hi) / 2 / 10) * 10;
  const target = Number(answers.target) || 0;
  const sales = Number(answers.sitesPerMonth) || (target > 0 ? Math.max(1, Math.ceil(target / price)) : 0);
  return (
    <a href="/app/plan" className="group relative block overflow-hidden rounded-[22px] bg-[#0c0c0e] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] transition hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] sm:p-6">
      <div aria-hidden="true" className={`pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full opacity-[0.16] blur-3xl ${GRADIENT}`} />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/40">Ton plan 30 jours</p>
          <p className="mt-2 text-[18px] font-semibold leading-snug tracking-[-0.03em] text-white">
            {trade ? tradeLabel(trade) : "Commerces"}{city ? ` à ${city}` : ""}
            {sales > 0 && <span className="text-white/45"> · objectif {fmt(target)} € / mois</span>}
          </p>
          <p className="mt-1.5 max-w-xl text-[13px] leading-5 text-white/55">
            {sales > 0 ? <>Soit environ <span className={`font-semibold ${GRADIENT_TEXT}`}>{sales} site{sales > 1 ? "s" : ""} à vendre</span> par mois à ~{fmt(price)} € (un calcul, pas une promesse).</> : "Quatre semaines d'étapes concrètes, qui se cochent quand tu les fais."}
          </p>
        </div>
        <span className="inline-flex h-10 flex-none items-center gap-2 self-start rounded-full bg-white px-4 text-[13px] font-semibold text-black sm:self-auto">Voir mon plan<Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
      </div>
    </a>
  );
}

export default function Dashboard() {
  const { me, openPlans } = useApp();
  const [searches, setSearches] = useState(null);
  const [prospects, setProspects] = useState(null);
  const [sites, setSites] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    Promise.all([saas("searches"), saas("prospects"), saas("sites")])
      .then(([s, p, w]) => { if (!live) return; setSearches(s.searches || []); setProspects(p.prospects || []); setSites(w.sites || []); })
      .catch((e) => { if (live) { setError(e.message); setSearches([]); setProspects([]); setSites([]); } });
    return () => { live = false; };
  }, []);

  const plan = me.plan || {};
  const counts = Object.fromEntries(PROSPECT_STAGES.map((s) => [s.id, 0]));
  for (const p of prospects || []) if (counts[p.stage] !== undefined) counts[p.stage] += 1;
  const totalProspects = prospects?.length || 0;
  const withSite = (prospects || []).filter((p) => p.siteId).length;
  const recentSites = (sites || []).slice().sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))).slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <Hero me={me} />

      {me.founder && <FounderBanner />}

      <FirstSteps me={me} searches={searches} sites={sites} openPlans={openPlans} />

      {me.onboarding && (me.onboarding.trade || me.onboarding.city || me.onboarding.target) && <PlanTeaser answers={me.onboarding} />}

      <section aria-label="Ce mois-ci">
        <h2 className="mb-3 text-[14px] font-semibold text-white/70">Ce mois-ci <span className="font-normal text-white/40">· formule {plan.name}</span></h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Meter label="Recherches" used={me.usage?.searches || 0} limit={plan.searches || 0} note="Rouvrir une recherche déjà faite ce mois-ci ne compte pas." />
          <Meter label="Sites créés" used={me.usage?.sites || 0} limit={plan.sites || 0} note={plan.id === "free" ? "Avec l'offre gratuite, tu vois ton site sans le modifier ni le publier." : plan.sites ? "Remis à zéro le 1er du mois." : "Inclus dans les formules payantes."} />
          <Meter label="Sites en ligne" used={me.hosted || 0} limit={plan.hosted || 0} note={plan.hosted ? "En même temps, tous mois confondus." : "La mise en ligne est incluse dans les formules payantes."} />
        </div>
      </section>

      <ErrorNote>{error}</ErrorNote>

      <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-white">Dernières recherches</h2>
            <a href="/app/explorer" className="inline-flex min-h-[40px] items-center text-[13px] font-semibold text-white/55 hover:text-white">Explorer</a>
          </div>
          {!searches ? <div className="grid h-24 place-items-center"><Spinner /></div> : searches.length ? (
            <ul className="mt-2 divide-y divide-white/[0.06]">
              {searches.slice(0, 5).map((s, i) => (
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
            <p className="mt-3 rounded-2xl bg-white/[0.03] p-4 text-[13px] leading-5 text-white/55">Pas encore de recherche. Choisis une ville et un métier tout en haut : on te montre les commerces qui n'ont pas de site.</p>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-white">Tes derniers sites</h2>
            <a href="/app/sites" className="inline-flex min-h-[40px] items-center text-[13px] font-semibold text-white/55 hover:text-white">Voir tout</a>
          </div>
          {!sites ? <div className="grid h-24 place-items-center"><Spinner /></div> : recentSites.length ? (
            <ul className="mt-2 divide-y divide-white/[0.06]">
              {recentSites.map((s) => (
                <li key={s.id}>
                  <a href={`/app/${s.readOnly ? "creation" : "sites"}/${encodeURIComponent(s.id)}`} className="flex min-h-[52px] items-center gap-3 py-2 transition hover:text-white">
                    <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: tradeColor(s.trade) }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium text-white">{s.name || "Site sans nom"}</span>
                      <span className="block text-[12px] text-white/45">{s.published ? <span className="text-emerald-300/90">En ligne</span> : s.readOnly ? "Aperçu · offre gratuite" : "Brouillon"} · modifié {timeAgo(s.updatedAt)}</span>
                    </span>
                    <Icon name="arrow" className="h-4 w-4 text-white/30" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-2xl bg-white/[0.03] p-4 text-[13px] leading-5 text-white/55">Pas encore de site. Ouvre un commerce sur la carte et clique sur « Créer son site ».</p>
          )}
        </Card>

        <Card className="p-5 sm:p-6 lg:col-span-2 2xl:col-span-1">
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
                {totalProspects ? `${totalProspects} prospect${totalProspects > 1 ? "s" : ""}, dont ${withSite} avec un site prêt à montrer.` : "Garde des commerces depuis l'explorateur pour suivre tes échanges ici."}
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
