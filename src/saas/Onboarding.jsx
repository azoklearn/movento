import React, { useEffect, useMemo, useRef, useState } from "react";
import { PAID_PLANS } from "../../shared/saas-config.js";
import { LIFETIME_ON_SALE, PRICE_MONTHLY, lifetimePromptPrice } from "../../shared/prompt-pricing.js";
import { PRICING_B_MONTHLY, pricingVariant } from "../../shared/pricing-test.js";
import { BUSINESSES as BASE_BUSINESSES, HAS_SITE as BASE_HAS_SITE, ONBOARDING_KEY, PAINS as BASE_PAINS, ROLES as BASE_ROLES, TOOLS as BASE_TOOLS, optionOf, picksFor } from "../onboardingProfile.js";
import { auth } from "./api.js";
import { track } from "../analytics.js";
import { reportOnboarding, visitorId } from "../visitor.js";
import { ErrorNote, Spinner } from "./ui.jsx";
import { blueButton } from "./AuthStage.jsx";

import Kit, { reactStep } from "./onboarding-kit/react/Onboarding.jsx";
import { STUDIO_PROMPT_CATALOG } from "../../shared/studio-prompt-catalog.js";
import { MOVENTO_LOGO_PATH } from "../brand.jsx";

// The pricing A/B test (shared/pricing-test.js): variant B is offered the
// month alone, so the card quotes the month, not lifetime.
const MONTH_ONLY = !LIFETIME_ON_SALE || (typeof window !== "undefined" && pricingVariant(visitorId()) === "B");

// The onboarding sorts who arrives into Movento's two customers, and a third
// door for the prompt library:
//   shop     a shopkeeper who wants their own site without paying an agency
//   pro      an agency, freelance or web designer who wants designs that
//            stand out and prompts to build with
//   prompts  only the prompts
// Every path ends on the prompts' paywall (/pricing?from=onboarding); the
// two options paid once are the upsell after the purchase (src/App.jsx
// PostPurchaseStudio). v4: new questions, so an older draft starts over.
//
// Halfway, after two answers, a screen makes the account (name, email,
// password: api/auth.js "signup"), skipped by a browser already signed in. It is tied to the
// visit's anonymous id, so /admin sees who went how far, by name and email,
// buyer or not (api/_onboarding-track.js). The purchase then needs no email
// typed: /success knows who is signed in.
const STORE_KEY = ONBOARDING_KEY;
const OLD_KEYS = ["movento.onboarding.v3", "movento.onboarding.v2"];
const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);
const euros = (n) => `${fmt(n)} €`;
// The catalogue counts 255 designs; said round, so it stays true as it grows.
const DESIGNS = "250+";

// ---------------------------------------------------------------- icons

const path = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SVG = {
  store: path('<path d="M4 9l1.5-4.5h13L20 9"/><path d="M4 9v11h16V9"/><path d="M4 9h16"/><path d="M9 20v-5h6v5"/>'),
  briefcase: path('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 13h18"/>'),
  grid: path('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
  spark: path('<path d="M12 2.8c.6 4.6 2.9 6.9 7.5 7.5-4.6.6-6.9 2.9-7.5 7.5-.6-4.6-2.9-6.9-7.5-7.5 4.6-.6 6.9-2.9 7.5-7.5z"/>'),
  cup: path('<path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3v3"/><path d="M12 3v3"/>'),
  scissors: path('<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="M8.5 8.5 20 19"/><path d="M8.5 15.5 20 5"/>'),
  hammer: path('<path d="M14 6l4 4"/><path d="M3 21l9-9"/><path d="M12.5 4.5l3-1.5 5 5-1.5 3-2-.5-3 3-4-4 3-3z"/>'),
  bag: path('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  heart: path('<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.2 3.8 4 7.1 4c2 0 3.6 1.1 4.9 3 1.3-1.9 2.9-3 4.9-3 3.3 0 5.5 3.2 4.3 6.7C19.5 15.4 12 20 12 20z"/>'),
  dots: path('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'),
  users: path('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18.5 14.8c1.7.8 2.8 2.5 3 5.2"/>'),
  pen: path('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>'),
  code: path('<path d="M8 8l-4 4 4 4"/><path d="M16 8l4 4-4 4"/><path d="M13.5 5l-3 14"/>'),
  rocket: path('<path d="M9.2 14.8l-2-2C8.6 7.4 12.8 3.6 20.4 3.6c0 7.6-3.8 11.8-9.2 13.2z"/><path d="M7.2 12.8H3.6l2.6-4.2h4.4"/><path d="M11.2 16.8v3.6l4.2-2.6v-4.4"/>'),
  copy: path('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  clock: path('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  bulb: path('<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
  search: path('<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5l-4.6-4.6"/>'),
  globe: path('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"/>'),
  phone: path('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18h2"/>'),
};

// ---------------------------------------------------------------- questions

const ICPS = [
  { id: "shop", icon: SVG.store, label: "Créer le site de mon commerce", hint: "Sans payer 3 000 € à une agence" },
  { id: "pro", icon: SVG.briefcase, label: "Je crée des sites pour mes clients", hint: "Agence, freelance, web designer" },
  // No questions: straight to the gallery (and "/" opens on it from now on).
  { id: "browse", icon: SVG.grid, label: "Voir directement les sites", hint: "Parcourir la galerie" },
];
// The questions' options live in src/onboardingProfile.js, which the prompts'
// paywall reads too; here they get their icons.
const ICON_OF = {
  food: "cup", beauty: "scissors", craft: "hammer", retail: "bag", care: "heart", other: "dots",
  none: "search", old: "globe", social: "phone",
  agency: "users", designer: "pen", dev: "code", starting: "rocket",
  same: "copy", time: "clock", ideas: "bulb", clients: "search",
};
const withIcons = (list) => list.map(({ match, short, ...o }) => (ICON_OF[o.id] ? { ...o, icon: SVG[ICON_OF[o.id]] } : o));
const BUSINESSES = withIcons(BASE_BUSINESSES);
const HAS_SITE = withIcons(BASE_HAS_SITE);
const ROLES = withIcons(BASE_ROLES);
const PAINS = withIcons(BASE_PAINS);
const TOOLS = BASE_TOOLS;
const labelOf = (list, id) => list.find((o) => o.id === id)?.label || "";
// The card's picture: the animated preview of a design of the catalogue that
// fits the answer (shared/studio-prompt-catalog.js).
const R2 = "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev";
const CARD_IMAGES = {
  food: "https://strvid.nyc3.cdn.digitaloceanspaces.com/motionitems/1781521132099-basilico_restaurant.webp", // Basilico Restaurant
  beauty: `${R2}/animated%20(67).webp`, // Beauty Categories Grid
  care: `${R2}/hero%20sections/animated%20(12).webp`, // Dental Health Clinic
  retail: "https://strvid.nyc3.cdn.digitaloceanspaces.com/motionitems/1780917018587-Maison-watch.webp", // Maison Horlogerie
  shop: `${R2}/hero%20sections/animated%20(8).webp`, // Urban Bloom Hero
  pro: `${R2}/hero%20sections/animated%20(27).webp`, // Axion Studio
  prompts: `${R2}/hero%20sections/animated%20(32).webp`, // Aurai Hero
};
const cardImage = (a) => (a.icp === "shop" ? CARD_IMAGES[a.business] || CARD_IMAGES.shop : CARD_IMAGES[a.icp] || CARD_IMAGES.pro);

// The shopkeeper's most for a site; the web pro's monthly income goal.
const BUDGET = { min: 500, max: 10000, initial: 2000 };
const INCOME = { min: 500, max: 10000, initial: 3000 };
const DEFAULTS = { budget: BUDGET.initial, income: INCOME.initial };

// Where the onboarding ends: the prompts' paywall, told who arrives.
function paywallUrl(a) {
  const q = new URLSearchParams({ from: "onboarding", pour: a.icp || "prompts" });
  if (a.icp === "shop") q.set("budget", String(a.budget ?? BUDGET.initial));
  if (a.icp === "pro") q.set("income", String(a.income ?? INCOME.initial));
  return `/pricing?${q}`;
}

// ---------------------------------------------------------------- state

const readParams = () => {
  try { return new URLSearchParams(window.location.search); } catch { return new URLSearchParams(); }
};
const STEP_IDS = ["icp", "business", "site", "role", "pain", "account", "budget", "shock", "income", "tool", "why", "card"];
const VALID = {
  icp: (v) => v !== "browse" && ICPS.some((o) => o.id === v),
  business: (v) => BUSINESSES.some((o) => o.id === v),
  site: (v) => HAS_SITE.some((o) => o.id === v),
  role: (v) => ROLES.some((o) => o.id === v),
  pain: (v) => PAINS.some((o) => o.id === v),
  tool: (v) => TOOLS.some((o) => o.id === v),
  budget: (v) => Number.isFinite(Number(v)) && v >= BUDGET.min && v <= BUDGET.max,
  income: (v) => Number.isFinite(Number(v)) && v >= INCOME.min && v <= INCOME.max,
};

function loadState() {
  let saved = {};
  try { saved = JSON.parse(window.localStorage.getItem(STORE_KEY) || "{}") || {}; } catch { saved = {}; }
  const answers = { ...DEFAULTS };
  for (const [key, ok] of Object.entries(VALID)) if (saved.answers && ok(saved.answers[key])) answers[key] = saved.answers[key];
  // ?pour=commerce | pro | prompts (from an ad or a page) answers the first question.
  const door = { commerce: "shop", commercant: "shop", shop: "shop", pro: "pro", agence: "pro" }[(readParams().get("pour") || "").toLowerCase()];
  if (door && !saved.answers?.icp) answers.icp = door;
  const qPlan = readParams().get("plan");
  const plan = PAID_PLANS.includes(qPlan) ? qPlan : PAID_PLANS.includes(saved.plan) ? saved.plan : "";
  let step = STEP_IDS.includes(saved.step) ? saved.step : door ? "business" : "icp";
  if (!answers.icp) step = "icp";
  if (step === "business" && answers.icp !== "shop") step = answers.icp === "pro" ? "role" : answers.icp === "prompts" ? "tool" : "icp";
  return { answers, plan, step };
}
// "/" opens on the gallery for this browser from now on (src/main.jsx).
const rememberLibrary = () => {
  try { window.localStorage.setItem("movento.entry", "prompts"); } catch { /* private mode */ }
};
const saveState = (s) => {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(s));
    for (const key of OLD_KEYS) window.localStorage.removeItem(key);
  } catch { /* private mode */ }
};

function memberDestination(params) {
  const plan = params.get("plan");
  return PAID_PLANS.includes(plan) ? `/app/abonnement?plan=${plan}` : "/studio";
}

// ---------------------------------------------------------------- page

export default function Onboarding() {
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    // At "/" the page keeps the site's own title (index.html), the one search engines know.
    if (window.location.pathname !== "/") document.title = "Commencer · movento.dev";
    auth("me").then((data) => {
      if (!active) return;
      const params = readParams();
      // The prompts-only door is gone: its links go to the gallery.
      if (["prompts", "galerie", "sites"].includes((params.get("pour") || "").toLowerCase())) { rememberLibrary(); window.location.replace("/prompts"); return; }
      const personalizing = params.get("personnaliser") === "1";
      // A Studio subscriber goes to their Studio, a member of the prompts to
      // the gallery; an account that holds nothing yet does the onboarding,
      // without the account screen.
      if (data.email && data.studio && !personalizing) window.location.replace(memberDestination(params));
      else if (data.email && data.member && !personalizing) window.location.replace("/prompts");
      else setSession(data);
    }).catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [attempt]);

  if (session) return <OnboardingQuiz me={session.email} name={session.name} />;
  return (
    <main className="grid min-h-screen place-items-center bg-black px-5 text-center text-white">
      {error ? <div className="max-w-sm">
        <ErrorNote>{error}</ErrorNote>
        <button type="button" className={`mt-4 ${blueButton}`} onClick={() => { setError(""); setAttempt((n) => n + 1); }}>Réessayer</button>
      </div> : <span role="status" aria-label="Vérification de la connexion"><Spinner /></span>}
    </main>
  );
}

// ---------------------------------------------------------------- the pain, then the fix

// The screen before "Pour toi": their pain in a line, read from their answers,
// and what Movento does about it, in three points.
const WHY = {
  shop: {
    none: ["Sans site, tes clients\nvont chez le voisin.", ["Ton site premium, à ton image", "Tes horaires, ton adresse, ton offre en un coup d'œil", "Pour une fraction du prix d'une agence"]],
    old: ["Un site qui a vieilli\nfait fuir tes clients.", ["Un design premium, au goût du jour", "Tes textes, tes photos, ton activité", "Sans repayer une agence"]],
    social: ["Sur Insta, tes clients\nne te trouvent pas.", ["Ton propre site, à ton nom", "Tes horaires, ton adresse, ton offre en un coup d'œil", "Pour une fraction du prix d'une agence"]],
  },
  pro: {
    same: ["Tes sites se ressemblent,\ntes clients le voient.", [`${DESIGNS} designs animés que personne n'a`, "Un style différent pour chaque client", "De nouveaux designs chaque jour"]],
    time: ["Chaque maquette te coûte\ndes heures.", ["Pars d'un design fini, pas d'une page blanche", "Polices, couleurs, animations : tout est décrit", "Livre plus vite, facture pareil"]],
    ideas: ["Repartir de zéro\nà chaque projet, ça épuise.", [`${DESIGNS} designs pour t'inspirer`, "De nouveaux designs chaque jour", "Copie, colle, adapte"]],
    clients: ["Sans clients,\npas de revenus.", ["Des sites qui impressionnent dès le premier rendez-vous", "On peut te trouver des clients près de chez toi", "Un portfolio qui sort du lot"]],
  },
  prompts: ["Les prompts génériques\ndonnent des sites génériques.", ["Chaque prompt décrit un site complet", "Polices, couleurs, animations, section par section", "Prêt à coller dans ton outil"]],
};
function whyOf(a) {
  if (a.icp === "shop") return WHY.shop[a.site] || WHY.shop.none;
  if (a.icp === "pro") return WHY.pro[a.pain] || WHY.pro.same;
  const [title, points] = WHY.prompts;
  const tool = TOOLS.find((t) => t.id === a.tool && t.id !== "other")?.label;
  return [title, tool ? [...points.slice(0, 2), `Prêt à coller dans ${tool}`] : points];
}
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const TICK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="h-3 w-3"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>';
const fixBox = (points) => `<div class="mt-1 rounded-2xl bg-white/[0.05] p-4 text-left shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]"><p class="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#E2B9FF]">Avec Movento</p><ul class="mt-3 grid gap-3">${points.map((p) => `<li class="flex items-start gap-2.5 text-[15px] leading-snug text-white"><span class="mt-px grid h-5 w-5 flex-none place-items-center rounded-full bg-[#C25BF5] text-white">${TICK}</span><span>${esc(p)}</span></li>`).join("")}</ul></div>`;

// ---------------------------------------------------------------- the recap

// Under the card of the last screen, "Pour toi": what we heard (their
// profile) and the designs picked for them; then their offer (the paywall).
const isVideo = (url) => /\.(mp4|webm|mov)(\?|$)/i.test(url || "");
function PickTile({ item }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-white/[0.06] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
      {!failed && (isVideo(item.preview)
        ? <video src={item.preview} muted autoPlay loop playsInline preload="metadata" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
        : <img src={item.preview} alt="" loading="lazy" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />)}
      <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/85 to-transparent px-2 pb-1.5 pt-5 text-[11px] font-medium text-white/90">{item.title.split(/\s+[—–-]\s+/)[0]}</span>
    </div>
  );
}
function Recap({ answers }) {
  const icp = answers.icp;
  const { picks } = useMemo(() => picksFor(answers, STUDIO_PROMPT_CATALOG, 6), [answers]);
  const chips = (icp === "shop"
    ? [labelOf(BUSINESSES, answers.business), `Budget : ${euros(answers.budget ?? BUDGET.initial)}`, optionOf(BASE_HAS_SITE, answers.site)?.short]
    : icp === "pro"
    ? [labelOf(ROLES, answers.role), `Objectif : ${euros(answers.income ?? INCOME.initial)} / mois`, optionOf(BASE_PAINS, answers.pain)?.short]
    : [labelOf(TOOLS, answers.tool) && `Avec ${labelOf(TOOLS, answers.tool)}`]
  ).filter(Boolean);
  const others = STUDIO_PROMPT_CATALOG.length - picks.length;
  return (
    <div className="flex flex-col gap-4 text-left">
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Ton profil">
          {chips.map((c) => <span key={c} className="inline-flex h-7 items-center rounded-full bg-white/[0.07] px-3 text-[12.5px] font-medium text-white/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">{c}</span>)}
        </div>
      )}
      <div>
        <p className="text-[13px] font-semibold text-white/80">{icp === "shop" ? "Des designs choisis pour ton commerce" : icp === "pro" ? "Des designs que tes clients n'ont jamais vus" : "Les derniers designs ajoutés"}</p>
        <div className="mt-2 grid grid-cols-3 gap-1.5 sm:gap-2">
          {picks.map((item) => <PickTile key={item.file} item={item} />)}
        </div>
        <p className="mt-2 text-[12px] text-white/45">Tous inclus, avec {fmt(others)} autres.</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the account

// Halfway through: name, email, password. An address that already has an
// account signs in instead. Once done, the screen is gone from the flow.
const field = "h-[52px] w-full rounded-2xl bg-white/[0.06] px-4 text-[16px] text-white outline-none shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] placeholder:text-white/35 focus:shadow-[inset_0_0_0_1.5px_#C25BF5]";
function AccountStep({ ctx, who }) {
  const [mode, setMode] = useState("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const signup = mode === "signup";

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (signup && name.trim().length < 2) return setError("Entre ton prénom.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("Entre une adresse email valide.");
    if (password.length < 8) return setError("Le mot de passe doit faire au moins 8 caractères.");
    setBusy(true);
    try {
      const data = await auth(signup ? "signup" : "login", { email: email.trim(), password, ...(signup ? { name: name.trim(), visitor: visitorId() } : {}) });
      who.email = data.email;
      if (signup) who.name = name.trim();
      who.fresh = true;
      track(signup ? "onboarding_signup" : "onboarding_login");
      ctx.next();
    } catch (err) {
      setBusy(false);
      // The address has an account: sign in with it.
      if (signup && err.data?.auth === "login") { setMode("login"); setNote("Tu as déjà un compte avec cet email : connecte-toi."); return; }
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 text-left" data-ob-account>
      {note && <p className="rounded-2xl bg-[#C25BF5]/10 px-4 py-3 text-[13.5px] text-[#E2B9FF]">{note}</p>}
      {signup && <input className={field} type="text" name="name" autoComplete="given-name" placeholder="Prénom" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />}
      <input className={field} type="email" name="email" inputMode="email" autoComplete="email" autoCapitalize="none" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus={!signup} />
      <input className={field} type="password" name="password" autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? "Mot de passe (8 caractères min.)" : "Mot de passe"} value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p role="alert" className="text-[13.5px] text-rose-300">{error}</p>}
      <button type="submit" disabled={busy} className="mt-2 h-[54px] w-full rounded-full bg-white text-[17px] font-semibold text-black shadow-[0_18px_44px_-18px_rgba(194,91,245,0.9)] transition hover:bg-white/90 active:scale-[0.98] disabled:opacity-60">{busy ? "Un instant…" : signup ? "Créer mon compte" : "Me connecter"}</button>
      <button type="button" onClick={() => { setMode(signup ? "login" : "signup"); setError(""); setNote(""); }} className="mt-1 text-center text-[13.5px] text-white/55 underline decoration-white/25 underline-offset-4 hover:text-white">
        {signup ? "J'ai déjà un compte" : "Créer un compte"}
      </button>
      {signup && <p className="text-center text-[11.5px] leading-4 text-white/35">En continuant, tu acceptes les <a href="/cgv" className="underline">CGV</a> et la <a href="/confidentialite" className="underline">politique de confidentialité</a>.</p>}
    </form>
  );
}

// Short lines, a few words each: the title is read at a glance, the options
// carry the rest.
function quizConfig(draft, me, who) {
  const { answers } = draft;
  const is = (icp) => (a) => a.icp === icp;
  return {
    brand: { name: "Movento", logo: `<svg viewBox="55 185 1895 297" fill="currentColor" fill-rule="evenodd"><path d="${MOVENTO_LOGO_PATH}"/></svg>` },
    theme: {
      bg: "#000",
      surface: "#26262c",
      text: "#FAFAFA",
      dim: "#86868d",
      accent: "#C25BF5",
      accentInk: "#fff",
      radius: "18px",
      // The fonts are the site's own (self-hosted there); the kit fetches none.
      font: '"Plus Jakarta Sans", Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      fontDisplay: '"Instrument Serif", Georgia, serif',
    },
    locale: "fr",
    storagePrefix: "movento.studio",
    resume: false,
    initialState: {
      step: draft.step,
      answers: Object.fromEntries(Object.entries(answers).filter(([key, v]) => VALID[key]?.(v))),
    },
    chapters: [
      { id: "you", label: "Toi" },
      { id: "need", label: "Ton besoin" },
      { id: "go", label: "C'est parti" },
    ],
    steps: [
      {
        id: "icp",
        chapter: "you",
        type: "choice",
        lead: "Bienvenue",
        title: "Qu'est-ce qui\nt'amène ?",
        options: ICPS,
        links: [],
      },

      // ---- a shopkeeper: the most they would spend, then: no need
      {
        id: "business", when: is("shop"), chapter: "you", type: "choice",
        lead: "Ton commerce", title: "Tu fais quoi ?",
        options: BUSINESSES,
      },
      {
        id: "site", when: is("shop"), chapter: "need", type: "choice",
        lead: "Aujourd'hui", title: "Tu as déjà\nun site ?",
        options: HAS_SITE,
      },

      // ---- a web pro: stand out, and what they want to earn
      {
        id: "role", when: is("pro"), chapter: "you", type: "choice",
        lead: "Ton métier", title: "Tu es plutôt…",
        options: ROLES,
      },
      {
        id: "pain", when: is("pro"), chapter: "need", type: "choice",
        lead: "Sois honnête", title: "Ce qui te coûte\nle plus ?",
        options: PAINS,
      },

      // ---- the account, halfway: after two answers about them, before the
      // numbers and their offer (skipped when signed in)
      {
        id: "account", when: (a) => !who.email && a.icp !== "browse", chapter: "need", type: "custom",
        lead: "Pour garder tes réponses", title: "Crée ton compte",
        render: reactStep((ctx) => <AccountStep ctx={ctx} who={who} />),
      },

      {
        id: "budget", when: is("shop"), chapter: "need", type: "ruler",
        lead: () => (who.fresh && who.name ? `Merci ${who.name.split(" ")[0]}` : "Ton budget"), title: "Le maximum que tu peux\nmettre dans un site ?",
        min: BUDGET.min, max: BUDGET.max, step: 100, initial: BUDGET.initial, unit: "€", format: fmt,
      },
      {
        id: "shock", when: is("shop"), chapter: "need", type: "info",
        lead: (a) => `${euros(a.budget ?? BUDGET.initial)} ?`,
        title: "Tu n'as absolument pas\nbesoin de mettre autant.",
        body: "Les mêmes designs premium qu'une agence, pour une fraction du prix.",
        cta: "Je veux voir",
      },
      {
        id: "income", when: is("pro"), chapter: "need", type: "ruler",
        lead: () => (who.fresh && who.name ? `Merci ${who.name.split(" ")[0]}` : "Ton objectif"), title: "Combien veux-tu\ngagner par mois ?",
        min: INCOME.min, max: INCOME.max, step: 100, initial: INCOME.initial, unit: "€", format: fmt,
      },

      // ---- only the prompts
      {
        id: "tool", when: is("prompts"), chapter: "need", type: "choice",
        lead: "Ton outil", title: "Tu crées avec quoi ?",
        options: TOOLS,
      },

      // ---- their card, then the prompts' paywall (the Studio comes after, as the upsell)
      {
        id: "why", when: (a) => a.icp !== "browse", chapter: "go", type: "info",
        lead: (a) => (a.icp === "pro" ? `Pour viser ${euros(a.income ?? INCOME.initial)} par mois` : a.icp === "shop" ? "Aujourd'hui" : "Le problème"),
        title: (a) => whyOf(a)[0],
        media: (a) => fixBox(whyOf(a)[1]),
        cta: "C'est ce qu'il me faut",
      },
      {
        id: "card", when: (a) => a.icp !== "browse", chapter: "go", type: "reveal", pack: false,
        lead: "Pour toi",
        title: (a) => (a.icp === "shop" ? "Ton site" : a.icp === "pro" ? "Ton studio" : "Tes prompts"),
        card: {
          image: cardImage,
          title: (a) => (a.icp === "shop" ? labelOf(BUSINESSES, a.business) || "Ton commerce" : a.icp === "pro" ? labelOf(ROLES, a.role) || "Ton studio" : "Bibliothèque"),
          subtitle: (a) => (a.icp === "prompts" ? `Pour ${labelOf(TOOLS, a.tool) || "ton outil"}` : "Designs premium Movento"),
          stats: [
            { label: (a) => (a.icp === "shop" ? "Ton budget" : a.icp === "pro" ? "Objectif / mois" : "Prompts"), value: (a) => (a.icp === "shop" ? euros(a.budget ?? BUDGET.initial) : a.icp === "pro" ? euros(a.income ?? INCOME.initial) : DESIGNS) },
            { label: (a) => (a.icp === "shop" ? "Movento" : a.icp === "pro" ? "Designs" : "Accès"), value: (a) => (a.icp === "shop" ? (MONTH_ONLY ? `${String(LIFETIME_ON_SALE ? PRICING_B_MONTHLY : PRICE_MONTHLY).replace(".", ",")} € / mois` : `${fmt(lifetimePromptPrice())} € à vie`) : a.icp === "pro" ? DESIGNS : MONTH_ONLY ? "Au mois" : "À vie") },
          ],
        },
        // The recap under the card: their profile, the designs picked for them.
        render: reactStep((ctx) => <Recap answers={ctx.answers} />),
        cta: "Voir mon offre",
      },
    ],
  };
}

function OnboardingQuiz({ me, name }) {
  // Who is signed in: set by the account screen, read by the steps.
  const who = useRef({ email: me || "", name: name || "" }).current;
  // Not signed in and back past the account screen (a saved draft): the
  // account screen again; signed in, never it.
  const AFTER = ["budget", "shock", "income", "why", "card"];
  const [entry] = useState(() => {
    const s = loadState();
    if (me) return s.step === "account" ? { ...s, step: s.answers.icp === "shop" ? "budget" : "income" } : s;
    return AFTER.includes(s.step) ? { ...s, step: "account" } : s;
  });
  const draft = useRef(entry);
  const config = useMemo(() => quizConfig(entry, me, who), [entry, me, who]);

  function record(step, values) {
    const current = draft.current;
    const answers = { ...current.answers };
    for (const key of Object.keys(VALID)) {
      if (Object.hasOwn(values, key)) answers[key] = values[key];
    }
    const next = { ...current, answers, step };
    draft.current = next;
    saveState(next);
    return next;
  }

  return (
    <Kit config={config}
      onStep={(step, values) => {
        record(step.id, values);
        // Each screen reached, for the admin: who did the onboarding, how far.
        reportOnboarding({ step: step.id, answers: draft.current.answers });
      }}
      onAnswer={(id, value, values) => {
        if (id === "icp") track("onboarding_icp", { icp: value });
        if (id === "icp" && value === "browse") {
          reportOnboarding({ step: "browse", answers: { icp: "browse" }, done: true });
          rememberLibrary();
          window.location.assign("/prompts");
          return;
        }
        record(draft.current.step, values);
      }}
      onComplete={(values) => {
        // The answers stay on this browser: the Studio's sign-up, later, reads them.
        const done = record("card", values);
        track("onboarding_done", { icp: done.answers.icp });
        reportOnboarding({ step: "paywall", answers: done.answers, done: true });
        if (done.answers.icp === "prompts") rememberLibrary();
        window.location.assign(paywallUrl(done.answers));
      }}
      onExit={() => {
        reportOnboarding({ step: "closed", answers: draft.current.answers });
        // Closed: "/" shows the gallery from now on (src/main.jsx), not this again.
        rememberLibrary();
        window.location.assign("/prompts");
      }}
    />
  );
}
