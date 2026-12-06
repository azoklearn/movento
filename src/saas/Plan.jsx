import { outreachChoice } from "./outreachProfile.js";
// /app/plan: the 30-day plan made from the onboarding answers (me.onboarding:
// goal, level, trade, allTrades, city, target, sitePrice, sitesPerMonth,
// recommendedPlan, savedAt). Four weeks of steps; the ones the studio can see
// (searches, prospects and their stages, sites, assistant, sites online) tick
// themselves, the others are ticked by hand (kept in this browser only).
import React, { useEffect, useMemo, useState } from "react";
import { SAAS_PLANS, priceRange, tradeLabel } from "../../shared/saas-config.js";
import { euroRange, saas } from "./api.js";
import { Badge, Button, Card, ErrorNote, Spinner, GRADIENT, GRADIENT_TEXT } from "./ui.jsx";
import { Icon, useApp } from "./AppShell.jsx";
import { explorerSearchHref, validTrade } from "./SearchBar.jsx";

const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);
const DAY = 86400000;
const GOALS = { freelance: "Te lancer en freelance", agency: "Trouver des clients pour ton agence", extra: "Un complément de revenu", explore: "Découvrir, à ton rythme" };
const LEVELS = { never: "Premier site à vendre", some: "Quelques sites déjà vendus", pro: "Vendre des sites, c'est ton métier" };
const CONTACTED = new Set(["contacted", "interested", "won"]);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const duration = (min) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}` : `${min} min`);
const dayFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

function useTicks(email) {
  const key = `mv-plan-ticks:${email || ""}`;
  const [ticks, setTicks] = useState(() => {
    try { return new Set(JSON.parse(window.localStorage.getItem(key) || "[]")); } catch { return new Set(); }
  });
  const toggle = (id) => setTicks((t) => {
    const n = new Set(t);
    if (n.has(id)) n.delete(id); else n.add(id);
    try { window.localStorage.setItem(key, JSON.stringify([...n])); } catch { /* private mode: kept for this visit */ }
    return n;
  });
  return [ticks, toggle];
}

// The numbers of the plan, from the answers. Three sites made for one sold,
// as in the guided start.
function figures(ob, plan) {
  const trade = validTrade(ob.trade) ? ob.trade : "";
  const [lo, hi] = trade ? priceRange(trade) : [0, 0];
  const price = Number(ob.sitePrice) || (trade ? Math.round((lo + hi) / 2 / 10) * 10 : 900);
  const target = Number(ob.target) || 0;
  const sales = Number(ob.sitesPerMonth) || (target ? Math.max(1, Math.ceil(target / price)) : 1);
  const creates = clamp(sales * 3, 3, 60);
  const week2 = clamp(Math.ceil(creates * 0.4), 3, 20);
  return {
    trade, city: String(ob.city || "").trim(), price, target, sales, creates, week2,
    find: clamp(creates * 2, 20, 80), keep: clamp(creates, 10, 40),
    range: trade ? euroRange([lo, hi]) : "",
    planSites: Number(plan?.sites) || 0,
  };
}

function weeks(f, ob, signals) {
  const where = f.city ? ` à ${f.city}` : "";
  const what = f.trade ? `« ${tradeLabel(f.trade)} »` : "un métier";
  const schedule = outreachChoice("availability", ob.availability);
  const priority = outreachChoice("obstacle", ob.obstacle);
  const channel = outreachChoice("channel", ob.channel);
  const s = signals;
  const w = [
    { title: "Trouve tes futurs clients", steps: [
      ...(schedule ? [{ id: "w1-schedule", title: "Réserve tes créneaux de prospection", text: schedule.action, min: 5 }] : []),
      ...(priority?.action ? [{ id: "w1-priority-" + priority.id, title: priority.label, text: priority.action, min: 10 }] : []),
      { id: "w1-search", title: `Lance ta recherche : ${what}${where}`, text: "Le studio liste les commerces sans site, avec leur téléphone quand il est connu.", min: 5, auto: [s.searches, 1],
        cta: f.trade && f.city ? { label: "Lancer", href: explorerSearchHref(f.trade, f.city) } : { label: "Explorer", href: "/app/explorer" } },
      { id: "w1-find", title: `Repère ${f.find} commerces sans site`, text: "Si une ville en donne peu, essaie une ville voisine ou un métier proche.", min: 15, auto: [s.found, f.find], cta: { label: "Explorer", href: "/app/explorer" } },
      { id: "w1-keep", title: `Garde les ${f.keep} plus prometteurs`, text: "Ceux qui ont un téléphone et une adresse précise : « Garder » les met dans tes prospects.", min: 15, auto: [s.prospects, f.keep], cta: { label: "Explorer", href: "/app/explorer" } },
      { id: "w1-check", title: "Vérifie qu'ils n'ont vraiment pas de site", text: "Une recherche de leur nom suffit : OpenStreetMap peut avoir un peu de retard.", min: 15 },
    ] },
    { title: "Crée et envoie", steps: [
      { id: "w2-create", title: `Crée ${f.week2} sites`, text: "Sur la carte, ouvre un commerce puis « Créer son site » : l'IA l'écrit en quelques instants.", min: f.week2 * 4, auto: [s.sites, f.week2], cta: { label: "Mes prospects", href: "/app/prospects" } },
      { id: "w2-assistant", title: "Ajuste-les avec l'assistant", text: "Les horaires, une photo, le ton des textes : demande, il modifie le site.", min: 15, auto: [s.assistant, 1], autoNote: "ce mois-ci", cta: { label: "Mes sites", href: "/app/sites" } },
      ...(ob.level === "never" && (!channel || channel.id === "phone") ? [{ id: "w2-script", title: "Lis le script d'appel une fois à voix haute", text: "Il est prêt dans chaque fiche prospect : tu n'as pas à chercher tes mots.", min: 5 }] : []),
      { id: "w2-send", title: channel ? `Contacte ${f.week2} commerces avec ton aperçu` : `Envoie l'aperçu à ${f.week2} commerces`, text: channel?.action ?? "Le message est écrit dans Prospects (email ou appel). Passe chacun en « Contacté ».", min: 20, auto: [s.contacted, f.week2], cta: { label: "Prospects", href: "/app/prospects" } },
    ] },
    { title: channel && channel.id !== "phone" ? "Relance tes prospects" : "Relance et appelle", steps: [
      { id: "w3-call", title: channel?.id === "written" ? "Relance par message les commerces sans réponse" : channel?.id === "visit" ? "Repasse voir les commerces intéressés" : "Appelle ceux qui n'ont pas répondu", text: "Deux ou trois jours après l'envoi, à une heure calme pour eux.", min: 30 },
      { id: "w3-create", title: `Crée ${f.creates - f.week2} sites de plus`, text: `Pour arriver à ${f.creates} sites ce mois-ci : tous ne se vendent pas.`, min: (f.creates - f.week2) * 4, auto: [s.sites, f.creates], cta: { label: "Explorer", href: "/app/explorer" } },
      { id: "w3-send", title: `Contacte-les tous (${f.creates})`, text: "Même message, même relance : la régularité compte plus que le texte parfait.", min: 25, auto: [s.contacted, f.creates], cta: { label: "Prospects", href: "/app/prospects" } },
      { id: "w3-interested", title: "Note les intéressés dans ton suivi", text: "Passe-les en « Intéressé » pour les retrouver la semaine suivante.", min: 5, auto: [s.interested, 1], cta: { label: "Prospects", href: "/app/prospects" } },
    ] },
    { title: "Vends et mets en ligne", steps: [
      { id: "w4-meet", title: "Montre le site aux intéressés et propose ton prix", text: f.range ? `Pour ce métier, on estime ${f.range} : un repère, à adapter au commerce.` : "Un prix clair, ce qui est compris, et quand le site est en ligne.", min: 30 },
      { id: "w4-publish", title: "Mets en ligne le site de ton premier client", text: "Un clic sur « Publier » dans l'éditeur (formules payantes).", min: 5, auto: [s.hosted, 1], cta: { label: "Mes sites", href: "/app/sites" } },
      { id: "w4-won", title: `Vends ${f.sales} site${f.sales > 1 ? "s" : ""}`, text: "Passe chaque vente en « Vendu » dans Prospects : c'est elle qui coche cette étape.", min: 30, auto: [s.won, f.sales], cta: { label: "Prospects", href: "/app/prospects" } },
      { id: "w4-review", title: "Fais le point et relance un cycle", text: "Garde ce qui a marché (la ville, le métier, le message) et recommence.", min: 15 },
    ] },
  ];
  return w;
}

function StepRow({ step, done, manualDone, onToggle, current }) {
  const auto = Array.isArray(step.auto);
  const [value, goal] = auto ? step.auto : [0, 0];
  return (
    <li className={`flex gap-3 rounded-[16px] p-3.5 transition sm:p-4 ${done ? "bg-white/[0.02]" : current ? "bg-white/[0.05] shadow-[inset_0_0_0_1px_rgba(194,91,245,0.4)]" : "bg-white/[0.035]"}`}>
      {auto ? (
        <span title={done ? "Coché par le studio" : "Se coche tout seul quand tu le fais dans le studio"}
          className={`mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full ${done ? "bg-emerald-400 text-black" : "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.25)]"}`}>
          {done && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} />}
          <span className="sr-only">{done ? "Fait" : "À faire"}</span>
        </span>
      ) : (
        <button type="button" onClick={onToggle} aria-pressed={manualDone} aria-label={`${manualDone ? "Décocher" : "Cocher"} : ${step.title}`}
          className={`-m-2 grid h-10 w-10 flex-none place-items-center rounded-full`}>
          <span className={`grid h-6 w-6 place-items-center rounded-full transition ${manualDone ? "bg-emerald-400 text-black" : "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.35)] hover:shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.7)]"}`}>
            {manualDone && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} />}
          </span>
        </button>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className={`text-[14px] font-semibold leading-5 ${done ? "text-white/45 line-through decoration-white/25" : "text-white"}`}>{step.title}</p>
          <p className="flex flex-none items-center gap-1 text-[12px] tabular-nums text-white/45"><Icon name="clock" className="h-3.5 w-3.5" />{duration(step.min)}</p>
        </div>
        <p className={`mt-1 text-[13px] leading-5 ${done ? "text-white/35" : "text-white/55"}`}>{step.text}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {auto && goal > 1 && (
            <span className="inline-flex items-center gap-2 text-[12px] tabular-nums text-white/50">
              <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/[0.08]"><span className={`block h-full rounded-full ${done ? "bg-emerald-400" : GRADIENT}`} style={{ width: `${Math.min(100, (value / goal) * 100)}%` }} /></span>
              {fmt(Math.min(value, goal))} / {fmt(goal)}
            </span>
          )}
          {auto && <span className="text-[11px] font-medium text-white/35">Coché par le studio{step.autoNote ? ` (${step.autoNote})` : ""}</span>}
          {!auto && <span className="text-[11px] font-medium text-white/35">À cocher toi-même</span>}
          {current && !done && step.cta && (
            <a href={step.cta.href} className="ml-auto inline-flex min-h-[32px] items-center gap-1 text-[13px] font-semibold text-[#D9B3FF] hover:text-white">{step.cta.label}<Icon name="arrow" className="h-4 w-4" /></a>
          )}
        </div>
      </div>
    </li>
  );
}

export default function Plan() {
  const { me } = useApp();
  const ob = me.onboarding || null;
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [ticks, toggle] = useTicks(me.email);

  useEffect(() => {
    let live = true;
    Promise.all([saas("searches"), saas("prospects"), saas("sites")])
      .then(([s, p, w]) => { if (live) setData({ searches: s.searches || [], prospects: p.prospects || [], sites: w.sites || [] }); })
      .catch((e) => { if (live) { setError(e.message); setData({ searches: [], prospects: [], sites: [] }); } });
    return () => { live = false; };
  }, []);

  const f = useMemo(() => figures(ob || {}, me.plan), [ob, me.plan]);
  const signals = useMemo(() => {
    const d = data || { searches: [], prospects: [], sites: [] };
    const seen = new Set();
    let found = 0;
    for (const s of d.searches) {
      const k = `${s.trade}:${String(s.city || "").toLowerCase()}`;
      if (seen.has(k)) continue;
      seen.add(k);
      found += Number(s.count) || 0;
    }
    const stage = (set) => d.prospects.filter((p) => set.has(p.stage)).length;
    return {
      searches: d.searches.length, found, prospects: d.prospects.length, sites: d.sites.length,
      assistant: Number(me.usage?.assistant) || 0,
      contacted: stage(CONTACTED), interested: stage(new Set(["interested", "won"])), won: stage(new Set(["won"])),
      hosted: Math.max(Number(me.hosted) || 0, d.sites.filter((s) => s.published).length),
    };
  }, [data, me.usage, me.hosted]);

  const plan = useMemo(() => weeks(f, ob || {}, signals), [f, ob, signals]);
  const isDone = (st) => (Array.isArray(st.auto) ? st.auto[0] >= st.auto[1] : ticks.has(st.id));
  const all = plan.flatMap((w) => w.steps);
  const doneCount = data ? all.filter(isDone).length : 0;

  // The weeks from the day the plan was made.
  const startAt = Date.parse(ob?.savedAt || "");
  const started = Number.isFinite(startAt);
  const week = started ? clamp(Math.floor((Date.now() - startAt) / (7 * DAY)) + 1, 1, 4) : 1;
  const span = (i) => {
    if (!started) return "";
    const a = new Date(startAt + i * 7 * DAY);
    const b = new Date(startAt + (i * 7 + 6) * DAY);
    return `${dayFmt.format(a)} – ${dayFmt.format(b)}`;
  };
  const recommended = ob?.recommendedPlan && SAAS_PLANS[ob.recommendedPlan];

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-6">
      <header className="text-center">
        <h1 className="text-[clamp(1.9rem,4vw,2.8rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-white">Ton plan <span className={GRADIENT_TEXT}>30 jours</span></h1>
        <p className="mx-auto mt-3 max-w-[600px] text-[15px] leading-6 text-white/55 [text-wrap:balance]">
          De ta première recherche à ton premier site vendu : quoi faire, dans quel ordre, et en combien de temps. Ce que le studio voit se coche tout seul.
        </p>
      </header>

      {!ob && (
        <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] leading-6 text-white/65"><span className="font-semibold text-white">Ce plan n'est pas encore à ta mesure.</span> Réponds à six questions (objectif, métier, ville) et il se calcule pour toi.</p>
          <Button as="a" href="/onboarding?personnaliser=1" variant="accent" size="sm" className="h-10 flex-none">Personnaliser mon plan</Button>
        </Card>
      )}
      <ErrorNote>{error}</ErrorNote>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* the recap, first on a phone, on the side on a large screen */}
        <aside className="flex flex-col gap-3 lg:sticky lg:top-8 lg:order-2">
          <Card className="relative overflow-hidden p-5 sm:p-6">
            <div aria-hidden="true" className={`pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full opacity-20 blur-3xl ${GRADIENT}`} />
            <p className="relative text-[12px] font-semibold uppercase tracking-[0.12em] text-white/40">Ton objectif</p>
            {f.target > 0 ? (
              <>
                <p className="relative mt-2 text-[26px] font-semibold leading-[1.1] tracking-[-0.04em] text-white">{fmt(f.target)} € par mois,</p>
                <p className="relative text-[20px] font-semibold leading-[1.2] tracking-[-0.03em] text-white/60">soit <span className={GRADIENT_TEXT}>{f.sales} site{f.sales > 1 ? "s" : ""} à vendre</span>.</p>
                <p className="relative mt-3 text-[13px] leading-5 text-white/55">
                  À environ {fmt(f.price)} € le site{f.range ? ` (${f.range} pour ce métier)` : ""}. Tous les sites montrés ne se vendent pas : le plan en prévoit environ {f.creates} ce mois-ci.
                </p>
              </>
            ) : (
              <p className="relative mt-2 text-[15px] leading-6 text-white/65">Pas encore d'objectif. Fixe-le dans les questions du départ : le plan s'adapte au nombre de sites à vendre.</p>
            )}
            {me.plan?.id !== "free" && f.planSites > 0 && f.creates > f.planSites && (
              <p className="relative mt-3 rounded-xl bg-amber-400/[0.08] px-3 py-2 text-[12px] leading-5 text-amber-100/90">Ta formule {me.plan?.name} permet {f.planSites} sites par mois.{recommended && recommended.sites >= f.creates ? ` La formule ${recommended.name} en permet ${recommended.sites}.` : ""}</p>
            )}
            {(me.plan?.id === "free" || !f.planSites) && (
              <p className="relative mt-3 rounded-xl bg-white/[0.05] px-3 py-2 text-[12px] leading-5 text-white/60">
                L'offre gratuite donne {SAAS_PLANS.free.searches} recherches et {SAAS_PLANS.free.sites} site créé par mois, que tu vois sans pouvoir le modifier ni le mettre en ligne. Pour vendre tes sites, passe à une formule payante{recommended ? ` (pour ce rythme : ${recommended.name})` : ""}. <a href="/app/abonnement" className="font-semibold text-white underline decoration-white/30 underline-offset-2">Voir les formules</a>
              </p>
            )}
            <p className="relative mt-4 border-t border-white/[0.07] pt-3 text-[12px] leading-5 text-white/40">C'est un plan, pas une garantie : le résultat dépend de tes appels, de tes relances et de tes prix.</p>
          </Card>

          <Card className="p-5">
            <div className="flex items-baseline justify-between">
              <p className="text-[14px] font-semibold text-white">Avancement</p>
              <p className="text-[13px] font-semibold tabular-nums text-white/50">{data ? `${doneCount} / ${all.length}` : "…"}</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-label="Avancement du plan" aria-valuemin={0} aria-valuemax={all.length} aria-valuenow={doneCount}>
              <div className={`h-full rounded-full transition-[width] duration-700 ${GRADIENT}`} style={{ width: `${(doneCount / all.length) * 100}%` }} />
            </div>
            {ob && (
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {ob.goal && GOALS[ob.goal] && <li><Badge>{GOALS[ob.goal]}</Badge></li>}
                {ob.level && LEVELS[ob.level] && <li><Badge>{LEVELS[ob.level]}</Badge></li>}
                {(f.trade || ob.allTrades) && <li><Badge tone="violet">{f.trade ? tradeLabel(f.trade) : "Tous les métiers"}{f.city ? ` · ${f.city}` : ""}</Badge></li>}
              </ul>
            )}
            {started && <p className="mt-3 text-[12px] text-white/40">Plan commencé le {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" }).format(new Date(startAt))}.</p>}
          </Card>
        </aside>

        <ol className="flex flex-col gap-4 lg:order-1">
          {plan.map((w, i) => {
            const total = w.steps.reduce((n, st) => n + st.min, 0);
            const done = w.steps.filter(isDone).length;
            const current = i + 1 === week;
            const firstOpen = w.steps.findIndex((st) => !isDone(st));
            return (
              <li key={w.title}>
                <Card className={`p-4 sm:p-5 ${current ? "shadow-[inset_0_0_0_1px_rgba(194,91,245,0.45)]" : ""}`}>
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-1">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-white/40">
                        Semaine {i + 1}{span(i) && <span className="normal-case tracking-normal text-white/35">· {span(i)}</span>}
                        {current && <Badge tone="violet" className="normal-case tracking-normal">Cette semaine</Badge>}
                      </p>
                      <h2 className="mt-1 text-[18px] font-semibold tracking-[-0.03em] text-white">{w.title}</h2>
                    </div>
                    <p className="pt-1 text-[12px] tabular-nums text-white/45">{data ? `${done} / ${w.steps.length}` : ""} · environ {duration(total)}</p>
                  </div>
                  {!data ? <div className="grid h-24 place-items-center"><Spinner /></div> : (
                    <ul className="mt-3 flex flex-col gap-2">
                      {w.steps.map((st, j) => (
                        <StepRow key={st.id} step={st} done={isDone(st)} manualDone={ticks.has(st.id)} onToggle={() => toggle(st.id)} current={(current || i + 1 < week) && j === firstOpen} />
                      ))}
                    </ul>
                  )}
                </Card>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
