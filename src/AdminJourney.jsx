// /admin: what each studio user did, step by step (api/admin-journey.js).
//
// The list says how far each user went; a user opened shows the steps with
// the day each was reached, then every action in order, grouped by visit.
// Loaded on demand by the admin page only.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PROSPECT_STAGES, tradeLabel } from "../shared/saas-config.js";

const ZONE = "Europe/Paris";
const dayKey = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date(t));
const dayLabel = (t) => { const d = new Intl.DateTimeFormat("fr-FR", { timeZone: ZONE, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(t)); return d.charAt(0).toUpperCase() + d.slice(1); };
const clock = (t) => new Intl.DateTimeFormat("fr-FR", { timeZone: ZONE, hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(t));
const shortDate = (t) => new Intl.DateTimeFormat("fr-FR", { timeZone: ZONE, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(t));

// "3 min", "2 h 05", "4 j": how long between two moments.
function span(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ${String(m % 60).padStart(2, "0")}`;
  return `${Math.round(h / 24)} j`;
}
const ago = (t, now) => (t ? (now - t < 45000 ? "à l'instant" : `il y a ${span(now - t)}`) : "—");

const VISIT_GAP = 30 * 60 * 1000;
const STAGE = Object.fromEntries(PROSPECT_STAGES.map((s) => [s.id, s.label]));
const CHANNEL = { tel: "un appel", mailto: "un e-mail", sms: "un SMS", whatsapp: "un message WhatsApp" };
const TONE = {
  page: "bg-white/25", account: "bg-sky-300", search: "bg-cyan-300", prospect: "bg-teal-300", site: "bg-violet-300",
  contact: "bg-blue-300", wall: "bg-amber-300", money: "bg-emerald-300", bad: "bg-red-400",
};
const q = (name) => `« ${name || "sans nom"} »`;

function pageName(path, sites) {
  const p = String(path || "").replace(/\/+$/, "") || "/app";
  const site = (id) => { const s = sites.get(id); return s ? ` ${q(s.name)}` : ""; };
  if (p === "/app") return "Tableau de bord";
  if (p === "/app/explorer") return "Explorateur";
  if (p === "/app/prospects") return "Prospects";
  if (p.startsWith("/app/prospects/")) return "Fiche d'un prospect";
  if (p === "/app/sites") return "Mes sites";
  if (p.startsWith("/app/sites/")) return `Éditeur du site${site(p.slice(11))}`;
  if (p.startsWith("/app/creation/")) return `Création du site${site(p.slice(14))}`;
  if (p === "/app/abonnement") return "Abonnement";
  if (p === "/app/plan") return "Plan 30 jours";
  if (p === "/tarifs") return "Tarifs";
  if (p === "/onboarding") return "Questionnaire";
  return p;
}

// One event as a line: what happened, on what, and the colour of its dot.
function describe(e, ctx) {
  const on = (path) => (path ? `depuis ${pageName(path, ctx.sites)}` : "");
  const plan = (id) => ctx.plans[id] || id || "";
  switch (e.k) {
    case "signup": return { tone: "account", text: "Crée son compte", detail: e.device ? `sur ${e.device}` : "" };
    case "login": return { tone: "account", text: "Se connecte", detail: e.device ? `sur ${e.device}` : "" };
    case "logout": return { tone: "account", text: "Se déconnecte" };
    case "password-set": return { tone: "account", text: "Crée son mot de passe", detail: "compte de la bibliothèque de prompts" };
    case "password-change": return { tone: "account", text: "Change son mot de passe" };
    case "onboarding": return { tone: "account", text: "Termine le questionnaire de départ" };
    case "page": return { tone: "page", text: `Ouvre ${pageName(e.path, ctx.sites)}`, page: true };
    case "plans": return { tone: "wall", text: "Ouvre la fenêtre des formules", detail: [e.message, on(e.path)].filter(Boolean).join(" · ") };
    case "contact": return { tone: "contact", text: `Lance ${CHANNEL[e.channel] || "un contact"}`, detail: on(e.path) };
    case "copy": return { tone: "contact", text: "Copie un texte", detail: on(e.path) };
    case "search": return { tone: "search", text: `Cherche : ${tradeLabel(e.trade)} à ${e.city || "?"}`, detail: [Number.isFinite(e.count) ? `${e.count} commerce${e.count > 1 ? "s" : ""} trouvé${e.count > 1 ? "s" : ""}` : "", e.again ? "recherche déjà faite ce mois-ci" : ""].filter(Boolean).join(" · ") };
    case "search-failed": return { tone: "bad", text: `Recherche échouée : ${tradeLabel(e.trade)} à ${e.city || "?"}`, detail: e.error };
    case "prospect-add": return { tone: "prospect", text: `Enregistre le prospect ${q(e.name)}`, detail: [tradeLabel(e.trade), e.city].filter(Boolean).join(" · ") };
    case "prospect-stage": return { tone: "prospect", text: `Passe ${q(e.name)} à l'étape ${STAGE[e.stage] || e.stage}`, detail: e.from ? `avant : ${STAGE[e.from] || e.from}` : "" };
    case "prospect-note": return { tone: "prospect", text: `Écrit une note sur ${q(e.name)}` };
    case "prospect-remove": return { tone: "prospect", text: `Supprime le prospect ${q(e.name)}` };
    case "outreach": return { tone: "contact", text: `Ouvre les messages de prospection pour ${q(e.name)}`, detail: e.link ? "avec le lien du site" : "sans lien de site" };
    case "site-create": return { tone: "site", text: `Crée le site ${q(e.name)}`, detail: [tradeLabel(e.trade), e.template ? `modèle ${e.template}` : ""].filter(Boolean).join(" · ") };
    case "site-generate": return { tone: "site", text: `L'IA écrit le site ${q(e.name)}`, detail: [e.again ? "nouvelle version" : "", e.template ? `modèle ${e.template}` : "", Number.isFinite(e.seconds) ? `${e.seconds} s` : ""].filter(Boolean).join(" · ") };
    case "site-generate-failed": return { tone: "bad", text: `Création du site ${q(e.name)} échouée`, detail: e.error };
    case "site-chat": return { tone: "site", text: `Demande à l'assistant sur ${q(e.name)}`, detail: [e.message ? `« ${e.message} »` : "", e.changed ? "site modifié" : "sans changement"].filter(Boolean).join(" · ") };
    case "site-undo": return { tone: "site", text: `Annule la dernière modification de ${q(e.name)}` };
    case "site-edit": return { tone: "site", text: `Modifie le site ${q(e.name)} dans l'éditeur` };
    case "site-publish": return { tone: "money", text: `Met en ligne ${q(e.name)}`, detail: e.url };
    case "site-unpublish": return { tone: "site", text: `Retire ${q(e.name)} de la ligne` };
    case "site-delete": return { tone: "bad", text: `Supprime le site ${q(e.name)}` };
    case "site-domain": return { tone: "site", text: `Relie le domaine ${e.domain || ""} à ${q(e.name)}`, detail: e.status === "active" ? "domaine actif" : "en attente du DNS" };
    case "wall": return { tone: "wall", text: "Bloqué par une limite de sa formule", detail: e.error };
    case "promo-start": return { tone: "money", text: "Voit les formules : l'offre de bienvenue démarre", detail: `${e.minutes || 10} minutes pour en profiter` };
    case "checkout": return { tone: "money", text: `Lance le paiement de la formule ${plan(e.plan)}`, detail: e.promo ? "au prix de l'offre de bienvenue" : "" };
    case "paid": return { tone: "money", text: `${e.renewal ? "Renouvellement payé" : e.switched ? "Changement de formule payé" : "Paiement reçu"} : formule ${plan(e.plan)}`, detail: [e.amount, e.founder ? "prix fondateur" : "", e.promo ? "offre de bienvenue, 1er mois" : ""].filter(Boolean).join(" · ") };
    case "plan-ended": return { tone: "bad", text: `Formule ${plan(e.plan)} arrêtée`, detail: e.reason };
    case "cancel": return { tone: "bad", text: "Résilie son abonnement" };
    case "admin-grant": return { tone: "money", text: `Formule ${plan(e.plan)} offerte depuis l'admin` };
    case "admin-revoke": return { tone: "bad", text: "Formule retirée depuis l'admin" };
    default: return { tone: "page", text: e.k };
  }
}

const card = "rounded-2xl border border-white/10 bg-[#121214]";
const chip = "rounded-full border border-white/10 bg-[#0A0A0B] px-3 py-1.5 text-xs font-semibold text-white/60 transition hover:text-[#FAFAFA]";
const eyebrow = "text-[11px] font-medium uppercase tracking-wide text-white/40";

function Dots({ steps }) {
  return (
    <span className="inline-flex items-center gap-[3px]" aria-hidden="true">
      {steps.map((done, i) => <span key={i} className={`h-1.5 w-3 rounded-full ${done ? "bg-emerald-300" : "bg-white/12"}`} />)}
    </span>
  );
}

// The visits of a day: a visit ends after half an hour without an action.
function visitsOf(events) {
  const out = [];
  for (const e of events) {
    const last = out[out.length - 1];
    if (last && e.t - last.end < VISIT_GAP && dayKey(e.t) === dayKey(last.end)) { last.events.push(e); last.end = e.t; }
    else out.push({ start: e.t, end: e.t, events: [e] });
  }
  return out;
}

function Detail({ data, now }) {
  const [pages, setPages] = useState(true);
  const [recentFirst, setRecentFirst] = useState(false);
  const [shown, setShown] = useState(400);
  const ctx = useMemo(() => ({ sites: new Map((data.sites || []).map((s) => [s.id, s])), plans: { free: "Gratuit", starter: "Starter", pro: "Pro", agence: "Agence" } }), [data]);

  const steps = data.steps || [];
  const next = steps.find((s) => !s.done);
  const walls = (data.events || []).filter((e) => e.k === "wall");
  const device = (data.events || []).find((e) => e.device)?.device;

  // Oldest first to cut the visits, then turned over when asked.
  const days = useMemo(() => {
    const list = (data.events || []).filter((e) => pages || e.k !== "page").slice().sort((a, b) => a.t - b.t);
    const kept = list.slice(Math.max(0, list.length - shown));
    const byDay = [];
    for (const v of visitsOf(kept)) {
      const key = dayKey(v.start);
      const day = byDay[byDay.length - 1];
      if (day && day.key === key) day.visits.push(v);
      else byDay.push({ key, at: v.start, visits: [v] });
    }
    if (recentFirst) { byDay.reverse(); for (const d of byDay) { d.visits = d.visits.slice().reverse(); } }
    return { byDay, total: list.length, kept: kept.length };
  }, [data, pages, recentFirst, shown]);

  const a = data.account;
  const usage = data.usage || {};
  const limits = data.plan?.limits || {};
  const answers = Object.entries(data.onboarding?.answers || {});

  return (
    <div data-admin-journey-detail className="border-t border-white/10 bg-black/30 p-4">
      {!data.studio && <p className="mb-3 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2 text-xs text-amber-100/80">Cette adresse n'a pas de compte Studio : seules ses connexions sont connues.</p>}

      <div className="grid gap-x-6 gap-y-2 text-[13px] text-white/70 sm:grid-cols-2">
        <p><span className="text-white/40">Inscrit le </span>{a?.createdAt ? shortDate(Date.parse(a.createdAt)) : "—"}</p>
        <p><span className="text-white/40">Dernière activité </span>{data.lastAt ? `${shortDate(data.lastAt)} (${ago(data.lastAt, now)})` : "—"}</p>
        <p><span className="text-white/40">Formule </span>{data.plan?.name}{a?.granted && data.plan?.id !== "free" ? " (offerte)" : ""}{a?.until && data.plan?.id !== "free" ? ` jusqu'au ${shortDate(Date.parse(a.until))}` : ""}{a?.cancelledAt ? " · résiliée" : ""}{a?.founder ? " · fondateur" : ""}</p>
        <p><span className="text-white/40">Ce mois-ci </span>{usage.searches || 0}/{limits.searches ?? "—"} recherches · {usage.sites || 0}/{limits.sites ?? "—"} sites · {usage.assistant || 0}/{limits.assistant ?? "—"} messages à l'assistant</p>
        <p><span className="text-white/40">Il a </span>{data.counts?.prospects || 0} prospect{data.counts?.prospects > 1 ? "s" : ""} · {data.counts?.sites || 0} site{data.counts?.sites > 1 ? "s" : ""} dont {data.counts?.published || 0} en ligne</p>
        {device && <p><span className="text-white/40">Dernier appareil </span>{device}</p>}
      </div>

      <p className={`mt-5 ${eyebrow}`}>Les étapes</p>
      <ol className="mt-2 grid gap-2 sm:grid-cols-3">
        {steps.map((s, i) => {
          const before = steps.slice(0, i).reverse().find((x) => x.at);
          return (
            <li key={s.id} className={`rounded-xl border px-3 py-2 ${s.done ? "border-emerald-300/25 bg-emerald-300/[0.06]" : "border-white/[0.08] bg-black/30"}`}>
              <p className={`text-[13px] font-semibold ${s.done ? "text-emerald-100" : "text-white/35"}`}>{s.done ? "✓" : `${i + 1}.`} {s.label}</p>
              <p className="mt-0.5 text-[11.5px] text-white/45">
                {s.at ? shortDate(s.at) : s.done ? "date inconnue" : "pas encore"}
                {s.at && before && s.at >= before.at ? ` · ${span(s.at - before.at)} après` : ""}
              </p>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[13px] text-white/65">
        {next ? <>S'est arrêté avant : <span className="font-semibold text-white">{next.label}</span>.</> : "A franchi toutes les étapes."}
        {walls.length > 0 && <> A été bloqué {walls.length} fois par une limite de sa formule{walls[0]?.error ? <> (la dernière : « {walls[0].error} »)</> : null}.</>}
      </p>

      {answers.length > 0 && (
        <details className="mt-4 rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2">
          <summary className="cursor-pointer text-[13px] font-semibold text-white/75">Ses réponses au questionnaire</summary>
          <dl className="mt-2 grid gap-x-6 gap-y-1 text-[12.5px] sm:grid-cols-2">
            {answers.map(([k, v]) => <div key={k} className="flex gap-2"><dt className="shrink-0 text-white/40">{k}</dt><dd className="min-w-0 break-words text-white/75">{Array.isArray(v) ? v.join(", ") : String(v)}</dd></div>)}
          </dl>
        </details>
      )}

      {(data.sites || []).length > 0 && (
        <details className="mt-2 rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2">
          <summary className="cursor-pointer text-[13px] font-semibold text-white/75">Ses sites ({data.sites.length})</summary>
          <ul className="mt-2 space-y-1.5 text-[12.5px] text-white/70">
            {data.sites.map((s) => (
              <li key={s.id} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold text-white/85">{s.name || "Sans nom"}</span>
                <span className="text-white/40">{[tradeLabel(s.trade), s.city, s.template ? `modèle ${s.template}` : ""].filter(Boolean).join(" · ")}</span>
                <span className={s.published ? "text-emerald-200" : "text-white/40"}>{s.published ? "en ligne" : s.written ? "écrit, hors ligne" : "pas encore écrit"}</span>
                {s.published && <a href={s.url} target="_blank" rel="noreferrer" className="text-sky-300 underline-offset-2 hover:underline">voir</a>}
              </li>
            ))}
          </ul>
        </details>
      )}

      {(data.prospects || []).length > 0 && (
        <details className="mt-2 rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2">
          <summary className="cursor-pointer text-[13px] font-semibold text-white/75">Ses prospects ({data.counts?.prospects}) — {PROSPECT_STAGES.filter((s) => data.counts?.byStage?.[s.id]).map((s) => `${data.counts.byStage[s.id]} ${s.label.toLowerCase()}`).join(", ")}</summary>
          <ul className="mt-2 grid gap-x-6 gap-y-1 text-[12.5px] text-white/70 sm:grid-cols-2">
            {data.prospects.map((p, i) => <li key={i} className="truncate"><span className="text-white/85">{p.name}</span> <span className="text-white/40">{[tradeLabel(p.trade), p.city, STAGE[p.stage] || p.stage, p.site ? "a un site" : ""].filter(Boolean).join(" · ")}</span></li>)}
          </ul>
        </details>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <p className={eyebrow}>Tout ce qu'il a fait ({days.total})</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip} onClick={() => setPages((v) => !v)}>{pages ? "Masquer les pages ouvertes" : "Montrer les pages ouvertes"}</button>
          <button type="button" className={chip} onClick={() => setRecentFirst((v) => !v)}>{recentFirst ? "Ordre : du plus récent au plus ancien" : "Ordre : du début à aujourd'hui"}</button>
        </div>
      </div>
      {data.writtenSince && (data.events || []).some((e) => e.old) && (
        <p className="mt-2 text-[12px] leading-5 text-white/40">Le suivi détaillé commence le {shortDate(data.writtenSince)}. Ce qui est plus ancien est reconstitué à partir de ses recherches, prospects et sites : les pages ouvertes et les connexions d'avant n'y sont pas.</p>
      )}
      {!data.writtenSince && (data.events || []).length > 0 && (
        <p className="mt-2 text-[12px] leading-5 text-white/40">Cet utilisateur n'est pas revenu depuis que le suivi détaillé existe : son parcours est reconstitué à partir de ses recherches, prospects et sites.</p>
      )}
      {days.total === 0 && <p className="mt-3 text-sm text-white/40">Rien d'enregistré pour cette adresse.</p>}
      {days.kept < days.total && <button type="button" className={`mt-3 ${chip}`} onClick={() => setShown((n) => n + 600)}>Afficher {Math.min(600, days.total - days.kept)} actions plus anciennes</button>}

      {days.byDay.map((day) => (
        <section key={day.key} className="mt-4">
          <h4 className="text-[13px] font-semibold text-white/85">{dayLabel(day.at)}</h4>
          {day.visits.map((v) => {
            const list = recentFirst ? v.events.slice().reverse() : v.events;
            const actions = v.events.filter((e) => e.k !== "page").length;
            const rebuilt = v.events.every((e) => e.old);
            return (
              <div key={v.start} className="mt-2 rounded-xl border border-white/[0.08] bg-black/30">
                <p className="border-b border-white/[0.06] px-3 py-1.5 text-[11.5px] text-white/45">
                  {rebuilt ? "Reconstitué" : "Visite"} de {clock(v.start).slice(0, 5)}{v.end > v.start ? ` à ${clock(v.end).slice(0, 5)} · ${span(v.end - v.start)}` : ""} · {actions} action{actions > 1 ? "s" : ""}
                </p>
                <ol className="px-3 py-1.5">
                  {list.map((e, i) => {
                    const d = describe(e, ctx);
                    const prev = recentFirst ? list[i + 1] : list[i - 1];
                    const wait = prev ? e.t - prev.t : 0;
                    return (
                      <li key={`${e.t}-${i}`} className="flex gap-3 py-1">
                        <span className="w-[62px] shrink-0 pt-px font-mono text-[11.5px] tabular-nums text-white/35">{clock(e.t)}</span>
                        <span className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${TONE[d.tone] || TONE.page}`} />
                        <span className="min-w-0 flex-1">
                          <span className={`text-[13px] ${d.page ? "text-white/50" : "text-white/90"}`}>{d.text}</span>
                          {e.old && <span className="ml-2 rounded bg-white/[0.06] px-1.5 py-px text-[10.5px] text-white/40">reconstitué</span>}
                          {d.detail && <span className="block break-words text-[12px] leading-5 text-white/45">{d.detail}</span>}
                        </span>
                        {wait >= 60000 && <span className="shrink-0 pt-px text-[11px] text-white/30">+{span(wait)}</span>}
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}

export default function AdminJourney({ token, base = "" }) {
  const [list, setList] = useState({ loading: true, error: "", users: [], steps: [], total: 0, more: false });
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState("");
  const [detail, setDetail] = useState({ loading: false, error: "", data: null });
  const [now, setNow] = useState(() => Date.now());
  const asked = useRef(0);

  const get = useCallback(async (params) => {
    const response = await fetch(`${base}/api/admin-journey?${new URLSearchParams(params)}`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(response.status === 401 ? "Token refusé." : data.error || "Lecture impossible.");
    return data;
  }, [base, token]);

  const load = useCallback(async (q, offset = 0) => {
    const id = ++asked.current;
    setList((s) => ({ ...s, loading: true, error: "" }));
    try {
      const data = await get({ q, offset: String(offset), limit: "100" });
      if (id !== asked.current) return;
      setNow(Date.now());
      setList((s) => ({ loading: false, error: "", users: offset ? [...s.users, ...data.users] : data.users, steps: data.steps || [], total: data.total, matched: data.matched, more: data.more }));
    } catch (error) {
      if (id === asked.current) setList((s) => ({ ...s, loading: false, error: error.message }));
    }
  }, [get]);

  // The list follows what is typed, a moment after the last key.
  useEffect(() => {
    const timer = setTimeout(() => load(query.trim().toLowerCase()), query ? 350 : 0);
    return () => clearTimeout(timer);
  }, [query, load]);

  const show = useCallback(async (email) => {
    if (!email) return;
    setOpen(email);
    setDetail({ loading: true, error: "", data: null });
    try {
      const data = await get({ email });
      setNow(Date.now());
      setDetail({ loading: false, error: "", data });
    } catch (error) {
      setDetail({ loading: false, error: error.message, data: null });
    }
  }, [get]);

  const toggle = (email) => { if (open === email) { setOpen(""); setDetail({ loading: false, error: "", data: null }); } else show(email); };
  const typed = query.trim().toLowerCase();
  const direct = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(typed) && !list.users.some((u) => u.email === typed);
  const labels = list.steps.map((s) => s.label);
  const reached = (u) => { const i = u.steps.lastIndexOf(true); return i >= 0 ? labels[i] : ""; };
  const row = (u) => (
    <li key={u.email} className="border-t border-white/[0.07] first:border-t-0">
      <button type="button" onClick={() => toggle(u.email)} aria-expanded={open === u.email}
        className={`grid w-full gap-x-4 gap-y-1 px-4 py-3 text-left transition hover:bg-white/[0.03] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-center ${open === u.email ? "bg-white/[0.04]" : ""}`}>
        <span className="min-w-0">
          <span className="block truncate text-[13.5px] font-semibold text-white/90">{u.email}</span>
          <span className="text-[11.5px] text-white/40">{u.studio ? <>Formule <span className={u.plan !== "free" ? "font-semibold text-emerald-200" : ""}>{u.planName}</span>{u.granted ? " (offerte)" : ""}</> : "Sans compte Studio"}{u.walls ? " · a touché une limite" : ""}</span>
        </span>
        <span className="min-w-0">
          <Dots steps={u.steps} />
          <span className="block truncate text-[11.5px] text-white/50">{u.steps.filter(Boolean).length}/{u.steps.length} · {reached(u)}</span>
        </span>
        <span className="text-[11.5px] text-white/50">{u.searches} rech. · {u.prospects} prosp. · {u.sites} site{u.sites > 1 ? "s" : ""}</span>
        <span className="text-[11.5px] text-white/40 sm:text-right">{ago(u.lastAt, now)}</span>
      </button>
      {open === u.email && (
        detail.loading ? <p className="border-t border-white/10 px-4 py-4 text-sm text-white/40">Chargement du parcours…</p>
          : detail.error ? <p className="border-t border-white/10 px-4 py-4 text-sm text-red-300">{detail.error}</p>
            : detail.data ? <Detail data={detail.data} now={now} /> : null
      )}
    </li>
  );

  return (
    <section data-admin-journey className={`mt-6 ${card}`}>
      <div className="flex flex-wrap items-end justify-between gap-3 p-4">
        <div>
          <p className={eyebrow}>Parcours des utilisateurs du Studio</p>
          <p className="mt-1 text-[13px] text-white/55">{list.total} utilisateur{list.total > 1 ? "s" : ""}, du plus récemment actif au plus ancien. Clique sur une ligne pour voir tout ce qu'il a fait.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher un email" aria-label="Chercher un email"
            className="h-9 w-56 rounded-xl border border-white/10 bg-[#0A0A0B] px-3 text-[13px] text-white outline-none placeholder:text-white/30 focus:border-white/25" />
          <button type="button" className={chip} onClick={() => { load(typed); if (open) show(open); }}>Actualiser</button>
        </div>
      </div>
      {labels.length > 0 && <p className="px-4 pb-3 text-[11.5px] leading-5 text-white/35">Les 9 étapes : {labels.join(" → ")}.</p>}
      {list.error && <p className="px-4 pb-4 text-sm text-red-300">{list.error}</p>}
      <ul className="border-t border-white/10">
        {direct && row({ email: typed, studio: false, steps: labels.map(() => false), searches: 0, prospects: 0, sites: 0, lastAt: null })}
        {list.users.map(row)}
      </ul>
      {!list.loading && !list.error && list.users.length === 0 && !direct && <p className="px-4 py-5 text-sm text-white/40">{typed ? "Aucun email ne correspond." : "Aucun utilisateur pour le moment."}</p>}
      {list.loading && <p className="px-4 py-4 text-sm text-white/40">Chargement…</p>}
      {list.more && !list.loading && <div className="border-t border-white/10 p-3"><button type="button" className={chip} onClick={() => load(typed, list.users.length)}>Voir les suivants</button></div>}
    </section>
  );
}
