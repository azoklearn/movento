import React, { useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { FOUNDER_DISCOUNT, PAID_PLANS, PROMO, SAAS_PLANS, founderPrice } from "../../shared/saas-config.js";
import { auth, euro, libraryEmail, saas } from "./api.js";
import { track } from "../analytics.js";
import { ErrorNote, FounderPriceInline, FounderTag, Spinner } from "./ui.jsx";
import { EmailField, PASSWORD_MIN, PasswordField } from "./Login.jsx";
import AuthStage, { blueButton } from "./AuthStage.jsx";

import Kit from "./onboarding-kit/react/Onboarding.jsx";
import { MOVENTO_LOGO_PATH } from "../brand.jsx";

// The onboarding sorts who arrives into Movento's two customers, and a third
// door for the prompt library:
//   shop     a shopkeeper who wants their own site without paying an agency
//   pro      an agency, freelance or web designer who wants designs that
//            stand out and prompts to build with
//   prompts  only the prompts: straight to the library
// v4: new questions, so an older draft starts over.
const STORE_KEY = "movento.onboarding.v4";
const OLD_KEYS = ["movento.onboarding.v3", "movento.onboarding.v2"];
const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);
const euros = (n) => `${fmt(n)} €`;
const nb = (str) => str.replace(/ /g, " ");
const perMonth = (price) => nb(`${euro(price)} / mois`);
// The catalogue counts 273 designs today; said round, so it stays true as it grows.
const DESIGNS = "270+";
const STARTER = SAAS_PLANS.starter;

// ---------------------------------------------------------------- icons

const path = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SVG = {
  store: path('<path d="M4 9l1.5-4.5h13L20 9"/><path d="M4 9v11h16V9"/><path d="M4 9h16"/><path d="M9 20v-5h6v5"/>'),
  briefcase: path('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 13h18"/>'),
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
  { id: "prompts", icon: SVG.spark, label: "Juste les prompts", hint: "Pour créer avec l'IA" },
];
// The Studio's trades, where one fits (shared/saas-config.js SAAS_TRADES).
const BUSINESSES = [
  { id: "food", icon: SVG.cup, label: "Restaurant, café", trade: "restaurant" },
  { id: "beauty", icon: SVG.scissors, label: "Coiffure, beauté", trade: "beauty" },
  { id: "craft", icon: SVG.hammer, label: "Artisan, BTP", trade: "renovation" },
  { id: "retail", icon: SVG.bag, label: "Boutique", trade: "" },
  { id: "care", icon: SVG.heart, label: "Santé, bien-être", trade: "health" },
  { id: "other", icon: SVG.dots, label: "Autre", trade: "" },
];
const HAS_SITE = [
  { id: "none", icon: SVG.search, label: "Non, pas encore", hint: "Tes clients te cherchent sur Google" },
  { id: "old", icon: SVG.globe, label: "Oui, mais il a vieilli", hint: "Il ne te ressemble plus" },
  { id: "social", icon: SVG.phone, label: "Juste Insta ou Facebook", hint: "Pas idéal pour être trouvé" },
];
const ROLES = [
  { id: "agency", icon: SVG.users, label: "Agence de com'" },
  { id: "designer", icon: SVG.pen, label: "Freelance, web designer" },
  { id: "dev", icon: SVG.code, label: "Développeur" },
  { id: "starting", icon: SVG.rocket, label: "Je me lance" },
];
const PAINS = [
  { id: "same", icon: SVG.copy, label: "Des sites qui se ressemblent", hint: "Tes clients le voient" },
  { id: "time", icon: SVG.clock, label: "Le temps par maquette", hint: "Des heures avant un premier rendu" },
  { id: "ideas", icon: SVG.bulb, label: "L'inspiration", hint: "Repartir de zéro à chaque projet" },
  { id: "clients", icon: SVG.search, label: "Trouver des clients", hint: "Le carnet ne se remplit pas seul" },
];
const TOOLS = [
  { id: "claude", label: "Claude" },
  { id: "lovable", label: "Lovable" },
  { id: "cursor", label: "Cursor" },
  { id: "other", label: "Un autre outil" },
];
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

const QUOTE = { min: 500, max: 10000, initial: 3000 };
const SITES = { min: 1, max: 50, initial: 4 };
const DEFAULTS = { quote: QUOTE.initial, volume: SITES.initial };

// "3 000 €, c'est 10 ans de Movento." Against the Starter plan's monthly price.
function quoteNote(quote) {
  const months = Math.floor(quote / STARTER.price);
  const span = months >= 24 ? `${Math.floor(months / 12)} ans` : `${months} mois`;
  return `${euros(quote)}, c'est ${span} de Movento.`;
}
// The smallest paid plan whose designs a month cover the sites delivered.
const planFor = (volume) => PAID_PLANS.map((id) => SAAS_PLANS[id]).find((p) => p.sites >= volume) || SAAS_PLANS[PAID_PLANS[PAID_PLANS.length - 1]];
// Finding clients comes with Pro: a pro whose problem is clients is shown Pro at least.
function recommendFor(answers) {
  if (answers.icp !== "pro") return STARTER;
  const plan = planFor(answers.volume || SITES.initial);
  return answers.pain === "clients" && !plan.searches ? SAAS_PLANS.pro : plan;
}

// ---------------------------------------------------------------- state

const readParams = () => {
  try { return new URLSearchParams(window.location.search); } catch { return new URLSearchParams(); }
};
const STEP_IDS = ["icp", "business", "site", "quote", "role", "pain", "volume", "tool", "commit", "card"];
const SIGNUP = "signup";
const VALID = {
  icp: (v) => ICPS.some((o) => o.id === v),
  business: (v) => BUSINESSES.some((o) => o.id === v),
  site: (v) => HAS_SITE.some((o) => o.id === v),
  role: (v) => ROLES.some((o) => o.id === v),
  pain: (v) => PAINS.some((o) => o.id === v),
  tool: (v) => TOOLS.some((o) => o.id === v),
  quote: (v) => Number.isFinite(Number(v)) && v >= QUOTE.min && v <= QUOTE.max,
  volume: (v) => Number.isFinite(Number(v)) && v >= SITES.min && v <= SITES.max,
};

function loadState() {
  let saved = {};
  try { saved = JSON.parse(window.localStorage.getItem(STORE_KEY) || "{}") || {}; } catch { saved = {}; }
  const answers = { ...DEFAULTS };
  for (const [key, ok] of Object.entries(VALID)) if (saved.answers && ok(saved.answers[key])) answers[key] = saved.answers[key];
  // ?pour=commerce | pro | prompts (from an ad or a page) answers the first question.
  const door = { commerce: "shop", commercant: "shop", shop: "shop", pro: "pro", agence: "pro", prompts: "prompts" }[(readParams().get("pour") || "").toLowerCase()];
  if (door && !saved.answers?.icp) answers.icp = door;
  const qPlan = readParams().get("plan");
  const plan = PAID_PLANS.includes(qPlan) ? qPlan : PAID_PLANS.includes(saved.plan) ? saved.plan : "";
  let step = saved.step === SIGNUP && answers.icp && answers.icp !== "prompts" ? SIGNUP : STEP_IDS.includes(saved.step) ? saved.step : door ? "business" : "icp";
  if (!answers.icp) step = "icp";
  if (step === "business" && answers.icp !== "shop") step = answers.icp === "pro" ? "role" : answers.icp === "prompts" ? "tool" : "icp";
  return { answers, plan, step };
}
const saveState = (s) => {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(s));
    for (const key of OLD_KEYS) window.localStorage.removeItem(key);
  } catch { /* private mode */ }
};
// "/" opens on the gallery for this browser from now on (src/main.jsx).
const rememberLibrary = () => {
  try { window.localStorage.setItem("movento.entry", "prompts"); } catch { /* private mode */ }
};
const clearState = () => {
  try { window.localStorage.removeItem(STORE_KEY); } catch { /* private mode */ }
};

function memberDestination(params) {
  const plan = params.get("plan");
  return PAID_PLANS.includes(plan) ? `/app/abonnement?plan=${plan}` : "/studio";
}
const destination = (plan) => (plan ? `/app/abonnement?plan=${plan}` : "/studio");

// What `onboarding-save` keeps (api/_saas-sites.js sanitizeAnswers: flat
// strings, numbers, booleans). `trade` is what the explorer reads back.
function payload(answers, plan) {
  const shop = answers.icp === "shop";
  const business = BUSINESSES.find((b) => b.id === answers.business);
  return {
    icp: answers.icp,
    ...(shop ? {
      business: answers.business || "",
      ...(business?.trade ? { trade: business.trade } : {}),
      hasSite: answers.site || "",
      agencyQuote: answers.quote,
    } : {
      role: answers.role || "",
      pain: answers.pain || "",
      sitesPerMonth: answers.volume,
    }),
    recommendedPlan: recommendFor(answers).id,
    committed: true,
    plan: plan || null,
  };
}

// ---------------------------------------------------------------- sign-up

function Tick({ className = "h-2.5 w-2.5" }) {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>;
}
function Arrow() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-[18px] w-[18px] transition group-hover:translate-x-0.5"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>;
}

// founder: the signed-in account is a founding member (the server's
// `me.founder`): its prices are shown struck through, then −20 %. Signed out,
// a member of the prompt library on this browser (or arriving from its
// announcement, ?fondateur=1) is told to sign up with that email.
function Signup({ answers, plan, me, founder = false, onEdit, focus }) {
  const [email, setEmail] = useState("");
  const [libEmail] = useState(libraryEmail);
  const [invited] = useState(() => readParams().get("fondateur") === "1");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [taken, setTaken] = useState("");
  const title = useRef(null);
  const shop = answers.icp === "shop";
  const recommended = recommendFor(answers);
  const shownPlan = plan ? SAAS_PLANS[plan] : recommended;
  const dest = destination(plan);
  useEffect(() => { if (focus) title.current?.focus({ preventScroll: true }); }, [focus]);

  async function finish() {
    try { await saas("onboarding-save", { answers: payload(answers, plan) }); } catch { /* the account exists, answers are a bonus */ }
    track("onboarding_signup", { icp: answers.icp });
    clearState();
    window.location.assign(dest);
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError(""); setTaken("");
    const mail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return setError("Entre une adresse email valide.");
    if (password.length < PASSWORD_MIN) return setError(`Ton mot de passe doit faire au moins ${PASSWORD_MIN} caractères.`);
    setBusy(true);
    try {
      await auth("signup", { email: mail, password });
      await finish();
    } catch (err) {
      if (err.status === 409 && err.data?.auth === "login") setTaken(mail);
      else setError(err.message);
      setBusy(false);
    }
  }

  async function continueSignedIn() {
    setBusy(true);
    await finish();
  }

  const loginHref = (mail) => `/connexion?email=${encodeURIComponent(mail || "")}&next=${encodeURIComponent(memberDestination(readParams()))}`;
  const chips = shop
    ? [
      labelOf(BUSINESSES, answers.business),
      `Agence : ${euros(answers.quote)}`,
      `Movento : dès ${perMonth(STARTER.price)}`,
    ]
    : [
      labelOf(ROLES, answers.role),
      `${answers.volume} site${answers.volume > 1 ? "s" : ""} / mois`,
      `${DESIGNS} designs`,
    ];

  return (
    <>
      <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-[12.5px] font-medium text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {plan ? `Puis l'offre ${SAAS_PLANS[plan].name}` : "Gratuit, sans carte bancaire"}
      </span>
      <h1 ref={title} tabIndex={-1} style={{ outline: "none" }} className="mt-4 text-[clamp(1.85rem,4vw,2.45rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[#FAFAFA] outline-none [text-wrap:balance]">
        {shop ? <>Ton site premium, <span className="text-white/45">sans te ruiner.</span></> : <>Des sites que <span className="text-white/45">personne d'autre n'a.</span></>}
      </h1>

      <div className="mt-5 flex flex-wrap items-center gap-1.5" aria-label="Tes réponses">
        {chips.filter(Boolean).map((c) => (
          <span key={c} className="inline-flex h-8 max-w-full items-center rounded-full bg-white/[0.06] px-3 text-[12.5px] font-medium text-white/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            <span className="truncate">{c}</span>
          </span>
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-white/55">
        <span className="grid h-4 w-4 flex-none place-items-center rounded-full bg-[#4da3ff]/20 text-[#8cc6ff]"><Tick /></span>
        <span>{plan ? "Formule choisie" : "Formule conseillée"} : <span className="font-semibold text-white">{shownPlan.name}</span>{founder ? <> · <FounderPriceInline plan={shownPlan.id} suffix=" / mois" className="text-white/80" struckClass="text-white/40" /></> : <> · {perMonth(shownPlan.price)}</>}</span>
        {founder && <FounderTag />}
        {onEdit && <button type="button" onClick={onEdit} className="ml-auto inline-flex min-h-[32px] items-center text-[12.5px] font-semibold text-white/45 underline-offset-4 transition hover:text-white hover:underline">Modifier</button>}
      </div>

      {me ? (
        <div className="mt-6">
          <p className="text-[14px] leading-6 text-white/65">Tu es déjà connecté avec <span className="break-all font-semibold text-white">{me}</span>.</p>
          <button type="button" disabled={busy} onClick={continueSignedIn} className={`${blueButton} mt-5`}>
            {busy && <Spinner className="border-white/25 border-t-white" />}Ouvrir le Studio
            {!busy && <Arrow />}
          </button>
        </div>
      ) : (
        <>
        {(libEmail || invited) && (
          <p className="mt-6 rounded-xl bg-[#C25BF5]/[0.08] px-4 py-3 text-[13px] leading-5 text-white/75 shadow-[inset_0_0_0_1px_rgba(199,125,255,0.22)]">
            <span className="font-semibold text-white">Membre fondateur ?</span> Crée ton compte avec l'email de ton accès aux prompts : −{FOUNDER_DISCOUNT} % sur ton abonnement, tant que tu restes abonné.
            {libEmail && email.trim().toLowerCase() !== libEmail.toLowerCase() && (
              <button type="button" onClick={() => setEmail(libEmail)} className="mt-1 block min-h-[32px] text-left [overflow-wrap:anywhere] font-semibold text-[#E2B9FF] underline-offset-4 hover:text-white hover:underline">Utiliser {libEmail}</button>
            )}
          </p>
        )}
        <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-4">
          <EmailField value={email} onChange={setEmail} required />
          <PasswordField value={password} onChange={setPassword} autoComplete="new-password" hint={`${PASSWORD_MIN} caractères minimum`} required minLength={PASSWORD_MIN} />
          <ErrorNote>{error}</ErrorNote>
          {taken && (
            <p className="rounded-xl bg-amber-400/[0.07] px-4 py-3 text-[13px] leading-5 text-amber-100 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.25)]">
              Cet email a déjà un compte.{" "}
              <a href={loginHref(taken)} className="font-semibold text-white underline underline-offset-4">Connecte-toi</a> pour retrouver ton studio.
            </p>
          )}
          <button type="submit" disabled={busy} className={`${blueButton} mt-1`}>
            {busy && <Spinner className="border-white/25 border-t-white" />}{plan ? "Créer mon compte" : shop ? "Créer mon site gratuitement" : "Voir les designs gratuitement"}
            {!busy && <Arrow />}
          </button>
          <p className="text-center text-[12px] leading-5 text-white/40">
            En créant ton compte, tu acceptes nos <a href="/cgv" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white/70">conditions</a> et notre <a href="/confidentialite" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white/70">politique de confidentialité</a>.
          </p>
        </form>
        </>
      )}

      <p className="mt-4 border-t border-white/[0.07] pt-4 text-center text-[12.5px] leading-5 text-white/45">
        {plan
          ? <>Ensuite, tu actives l'offre {SAAS_PLANS[plan].name} : {euro(Math.min(founder ? founderPrice(plan) : SAAS_PLANS[plan].price, PROMO.prices[plan]))} le premier mois, puis {perMonth(founder ? founderPrice(plan) : SAAS_PLANS[plan].price)}{founder ? ` (−${FOUNDER_DISCOUNT} % membre fondateur)` : ""}.</>
          : `Rien à payer aujourd'hui : ${SAAS_PLANS.free.sites > 1 ? `${SAAS_PLANS.free.sites} designs personnalisés` : "un design personnalisé"} pour essayer. La formule ${recommended.name} quand tu veux le mettre en ligne.`}
      </p>
      {!me && (
        <p className="mt-2 text-center text-[14px] text-white/55">
          Déjà un compte ?{" "}
          <a href={loginHref(email.trim())} className="inline-flex min-h-[40px] items-center font-semibold text-[#7cbcff] underline-offset-4 hover:text-white hover:underline">Connexion</a>
        </p>
      )}
    </>
  );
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
      const personalizing = params.get("personnaliser") === "1";
      if (data.email && !personalizing) window.location.replace(memberDestination(params));
      else setSession(data);
    }).catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [attempt]);

  if (session) return <OnboardingQuiz me={session.email} />;
  return (
    <main className="grid min-h-screen place-items-center bg-black px-5 text-center text-white">
      {error ? <div className="max-w-sm">
        <ErrorNote>{error}</ErrorNote>
        <button type="button" className={`mt-4 ${blueButton}`} onClick={() => { setError(""); setAttempt((n) => n + 1); }}>Réessayer</button>
      </div> : <span role="status" aria-label="Vérification de la connexion"><Spinner /></span>}
    </main>
  );
}

// Short lines, a few words each: the title is read at a glance, the options
// carry the rest.
function quizConfig(draft, me) {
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
    strings: { held: "C'est parti." },
    storagePrefix: "movento.studio",
    resume: false,
    initialState: {
      step: draft.step === SIGNUP ? "card" : draft.step,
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
        links: [
          ...(!me ? [{ label: "J’ai déjà un compte", href: `/connexion?next=${encodeURIComponent(memberDestination(readParams()))}` }] : []),
        ],
      },

      // ---- a shopkeeper: the agency's price against Movento's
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
      {
        id: "quote", when: is("shop"), chapter: "need", type: "ruler",
        lead: "Le prix d'une agence", title: "Combien on t'a\ndemandé ?",
        body: "Ou ce que tu penses payer.",
        min: QUOTE.min, max: QUOTE.max, step: 100, initial: QUOTE.initial, unit: "€", format: fmt,
        note: (quote) => quoteNote(quote),
      },

      // ---- a web pro: stand out, go faster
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
      {
        id: "volume", when: is("pro"), chapter: "need", type: "ruler",
        lead: "Ton rythme", title: "Combien de sites\npar mois ?",
        min: SITES.min, max: SITES.max, step: 1, initial: SITES.initial, format: fmt,
        note: (volume) => `${volume} site${volume > 1 ? "s" : ""}, ${volume > 1 ? `${volume} designs uniques` : "un design unique"}.`,
      },

      // ---- only the prompts
      {
        id: "tool", when: is("prompts"), chapter: "need", type: "choice",
        lead: "Ton outil", title: "Tu crées avec quoi ?",
        options: TOOLS,
      },

      // ---- the promise, held, then their card
      {
        id: "commit", when: (a) => a.icp !== "prompts", chapter: "go", type: "hold",
        title: (a) => (a.icp === "shop" ? "Ton site premium,\nfait par toi." : "Des sites que\npersonne n'a."),
        body: (a) => (a.icp === "shop" ? "Choisis un design, l'IA le remplit." : `${DESIGNS} designs animés, à personnaliser.`),
        cta: "Maintiens pour commencer",
        ms: 1100,
      },
      {
        id: "card", chapter: "go", type: "reveal", pack: false,
        lead: "Pour toi",
        title: (a) => (a.icp === "shop" ? "Ton site" : a.icp === "pro" ? "Ton studio" : "Tes prompts"),
        card: {
          image: cardImage,
          title: (a) => (a.icp === "shop" ? labelOf(BUSINESSES, a.business) || "Ton commerce" : a.icp === "pro" ? labelOf(ROLES, a.role) || "Ton studio" : "Bibliothèque"),
          subtitle: (a) => (a.icp === "shop" ? "Movento Studio" : a.icp === "pro" ? `Formule ${recommendFor(a).name}` : `Pour ${labelOf(TOOLS, a.tool) || "ton outil"}`),
          stats: [
            { label: (a) => (a.icp === "shop" ? "Agence" : a.icp === "pro" ? "Sites / mois" : "Prompts"), value: (a) => (a.icp === "shop" ? euros(a.quote ?? QUOTE.initial) : a.icp === "pro" ? fmt(a.volume ?? SITES.initial) : DESIGNS) },
            { label: (a) => (a.icp === "shop" ? "Movento" : a.icp === "pro" ? "Designs" : "Copier-coller"), value: (a) => (a.icp === "shop" ? `${fmt(STARTER.price)} € / mois` : a.icp === "pro" ? DESIGNS : "Prêt") },
          ],
        },
        cta: (a) => (a.icp === "prompts" ? "Voir les prompts" : a.icp === "shop" ? "Créer mon site" : "Voir les designs"),
      },
    ],
  };
}

function OnboardingQuiz({ me }) {
  // Remount the kit only when switching between the quiz and the account form.
  const [entry, setEntry] = useState(loadState);
  const draft = useRef(entry);
  const config = useMemo(() => quizConfig(entry, me), [entry, me]);
  const [founder, setFounder] = useState(false);
  useEffect(() => {
    let active = true;
    if (me) saas("me").then((data) => { if (active) setFounder(Boolean(data?.founder)); }).catch(() => {});
    return () => { active = false; };
  }, [me]);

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

  if (entry.step === SIGNUP) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthStage>
          <Signup answers={entry.answers} plan={entry.plan} me={me} founder={founder} focus
            onEdit={() => setEntry(record("icp", {}))}
          />
        </AuthStage>
      </MotionConfig>
    );
  }
  return (
    <Kit config={config}
      onStep={(step, values) => record(step.id, values)}
      onAnswer={(id, value, values) => {
        if (id === "icp") track("onboarding_icp", { icp: value });
        record(draft.current.step, values);
      }}
      onComplete={(values) => {
        const done = record(SIGNUP, values);
        track("onboarding_done", { icp: done.answers.icp });
        if (done.answers.icp === "prompts") {
          clearState();
          rememberLibrary();
          window.location.assign("/prompts");
          return;
        }
        setEntry(done);
      }}
      onExit={() => {
        // Closed: "/" shows the gallery from now on (src/main.jsx), not this again.
        if (me) return window.location.assign("/studio");
        rememberLibrary();
        window.location.assign("/prompts");
      }}
    />
  );
}
