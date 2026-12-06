import { outreachChoices, outreachChoice } from "./outreachProfile.js";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { FOUNDER_DISCOUNT, PAID_PLANS, PROMO, SAAS_PLANS, SAAS_TRADES, founderPrice, priceRange, tradeLabel } from "../../shared/saas-config.js";
import { auth, euro, libraryEmail, saas } from "./api.js";
import { ErrorNote, FounderPriceInline, FounderTag, Spinner } from "./ui.jsx";
import { EmailField, PASSWORD_MIN, PasswordField } from "./Login.jsx";
import AuthStage, { blueButton } from "./AuthStage.jsx";
import { preloadEarth, useCityPoint } from "./space.jsx";

import Kit from "./onboarding-kit/react/Onboarding.jsx";
import { MOVENTO_LOGO_PATH } from "../brand.jsx";

// v3: the trade question is gone, so a step saved by v2 means another screen.
const STORE_KEY = "movento.onboarding.v3";
const OLD_STORE_KEY = "movento.onboarding.v2";
const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);
const euros = (n) => `${fmt(n)}\u00a0€`;
// Prices never break across lines: "600–1 200 €" stays whole, so does "19,99 € / mois".
const nb = (str) => str.replace(/ /g, "\u00a0").replace(/–/g, "–\u2060");
const perMonth = (price) => nb(`${euro(price)} / mois`);

// ---------------------------------------------------------------- icons

const ICONS = {
  arrow: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
  coins: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6" /><path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6" /></>,
  store: <><path d="M4 9l1.5-4.5h13L20 9" /><path d="M4 9v11h16V9" /><path d="M4 9h16" /><path d="M9 20v-5h6v5" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
};
function Icon({ name, className = "h-4 w-4" }) {
  if (name === "tick") {
    return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>;
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{ICONS[name]}</svg>;
}

// ---------------------------------------------------------------- questions

const GOALS = [
  { id: "freelance", icon: "zap", label: "Je me lance en freelance", hint: "Vendre des sites, c'est ton nouveau métier", plan: "vendre tes premiers sites" },
  { id: "agency", icon: "users", label: "J'ai une agence", hint: "Tu veux plus de clients, sans prospecter à l'aveugle", plan: "trouver de nouveaux clients" },
  { id: "extra", icon: "coins", label: "Un complément de revenu", hint: "À côté de ton job ou de tes études", plan: "te faire un complément de revenu" },
  { id: "explore", icon: "search", label: "Je découvre", hint: "Tu veux voir comment ça marche", plan: "vendre un premier site, à ton rythme" },
];
const LEVELS = [
  { id: "never", icon: "gift", label: "Jamais", hint: "Tout le monde commence là" },
  { id: "some", icon: "layers", label: "Quelques-uns", hint: "Tu veux en vendre plus, plus souvent" },
  { id: "pro", icon: "briefcase", label: "C'est mon métier", hint: "Tu veux aller plus vite" },
];
const ALL = "all";

const INCOME_MIN = 500;
const INCOME_MAX = 10000;
const ALL_PRICE = 900;
const DEFAULTS = { goal: "", level: "", trade: "all", city: "", target: 2700 };
const FALLBACK_CITY = "Lyon";
const LEGACY_STEPS = ["goal", "level", "city", "target", "commit", "loader", "signup"];
const PROFILE_KEYS = Object.keys(outreachChoices);
const STEP_IDS = ["goal", "level", "city", "target", ...PROFILE_KEYS, "commit", "loader"];
const LOADER = STEP_IDS.indexOf("loader");
const PLAN = STEP_IDS.length;

// The site's price: the middle of the trade's range, rounded to 10 €.
const sitePrice = (trade) => {
  if (!trade || trade === ALL) return ALL_PRICE;
  const [lo, hi] = priceRange(trade);
  return Math.round((lo + hi) / 2 / 10) * 10;
};
const sitesFor = (income, trade) => Math.max(1, Math.ceil(income / sitePrice(trade)));
// The smallest paid plan whose monthly quota of created sites leaves room:
// more sites are made than sold, about three for one.
const recommendPlan = (sites) => PAID_PLANS.map((id) => SAAS_PLANS[id]).find((p) => p.sites >= sites * 3) || SAAS_PLANS[PAID_PLANS[PAID_PLANS.length - 1]];

// ---------------------------------------------------------------- state

const readParams = () => {
  try { return new URLSearchParams(window.location.search); } catch { return new URLSearchParams(); }
};
const validTrade = (id) => SAAS_TRADES.some((t) => t.id === id);
const clampIncome = (n) => Math.min(INCOME_MAX, Math.max(INCOME_MIN, Math.round((Number(n) || DEFAULTS.target) / 100) * 100));

function loadState() {
  let saved = {};
  try { saved = JSON.parse(window.localStorage.getItem(STORE_KEY) || "{}") || {}; } catch { saved = {}; }
  const q = readParams();
  const answers = { ...DEFAULTS, ...(saved.answers && typeof saved.answers === "object" ? saved.answers : {}) };
  if (!GOALS.some((g) => g.id === answers.goal)) answers.goal = "";
  if (!LEVELS.some((l) => l.id === answers.level)) answers.level = "";
  if (answers.trade !== ALL && !validTrade(answers.trade)) answers.trade = ALL;
  answers.city = String(answers.city || "").slice(0, 60);
  answers.target = clampIncome(answers.target);
  for (const key of PROFILE_KEYS) {
    if (!outreachChoice(key, answers[key])) delete answers[key];
  }
  const qTrade = q.get("trade");
  const qCity = (q.get("city") || "").trim().slice(0, 60);
  // A link's ?trade= / ?city= win once; after that, what was typed here wins.
  const seen = saved.seen && typeof saved.seen === "object" ? saved.seen : {};
  if (validTrade(qTrade) && qTrade !== seen.trade) answers.trade = qTrade;
  if (qCity && qCity !== seen.city) answers.city = qCity;
  const qPlan = q.get("plan");
  const plan = PAID_PLANS.includes(qPlan) ? qPlan : PAID_PLANS.includes(saved.plan) ? saved.plan : "";
  // Back where it was left, but never past a question still unanswered.
  const missing = [answers.goal, answers.level, answers.city.trim().length >= 2 ? "ok" : ""].findIndex((v) => !v);
  // Older drafts stored a numeric index. Keep completed journeys at the signup form.
  const resumeId = saved.stepId ?? LEGACY_STEPS[saved.step];
  let step = resumeId === "signup" ? PLAN : Math.max(0, STEP_IDS.indexOf(resumeId));
  if (step < PLAN) {
    const unanswered = PROFILE_KEYS.find((key) => !answers[key]);
    if (unanswered) step = Math.min(step, STEP_IDS.indexOf(unanswered));
  }
  if (missing >= 0) step = Math.min(step, missing);
  return { answers, plan, step, seen: { trade: qTrade || seen.trade || "", city: qCity || seen.city || "" } };
}
const saveState = (s) => {
  try { window.localStorage.setItem(STORE_KEY, JSON.stringify({ ...s, stepId: STEP_IDS[s.step] ?? "signup" })); window.localStorage.removeItem(OLD_STORE_KEY); } catch { /* private mode */ }
};
const clearState = () => {
  try { window.localStorage.removeItem(STORE_KEY); window.localStorage.removeItem(OLD_STORE_KEY); } catch { /* private mode */ }
};

const cityOf = (answers) => (answers.city || "").trim() || FALLBACK_CITY;
function destination(answers, plan) {
  if (plan) return `/app/abonnement?plan=${plan}`;
  const trade = validTrade(answers.trade) ? `trade=${encodeURIComponent(answers.trade)}&` : "";
  return `/app/explorer?${trade}city=${encodeURIComponent(cityOf(answers))}`;
}

function memberDestination(params) {
  const plan = params.get("plan");
  if (PAID_PLANS.includes(plan)) return `/app/abonnement?plan=${plan}`;
  const query = new URLSearchParams();
  const trade = params.get("trade");
  const city = (params.get("city") || "").trim().slice(0, 60);
  if (validTrade(trade)) query.set("trade", trade);
  if (city.length >= 2) query.set("city", city);
  return `/app/explorer${query.size ? `?${query}` : ""}`;
}
// What `onboarding-save` keeps (api/_saas-sites.js sanitizeAnswers: flat
// strings, numbers, booleans). `trade`, `city` and `target` are the names the
// dashboard and the explorer read back.
function payload(answers, plan) {
  const sites = sitesFor(answers.target, answers.trade);
  return {
    goal: answers.goal,
    level: answers.level,
    ...Object.fromEntries(PROFILE_KEYS.filter((key) => answers[key]).map((key) => [key, answers[key]])),
    ...(validTrade(answers.trade) ? { trade: answers.trade } : {}),
    allTrades: answers.trade === ALL,
    city: cityOf(answers),
    target: answers.target,
    sitePrice: sitePrice(answers.trade),
    sitesPerMonth: sites,
    recommendedPlan: recommendPlan(sites).id,
    committed: true,
    plan: plan || null,
  };
}

// ---------------------------------------------------------------- sign-up

// founder: the signed-in account is a founding member (the server's
// `me.founder`): its prices are shown struck through, then −20 %. Signed out,
// a member of the prompt library on this browser (or arriving from its
// announcement, ?fondateur=1) is told to sign up with that email.
function Signup({ answers, plan, me, founder = false, recommended, onEdit, focus }) {
  const [email, setEmail] = useState("");
  const [libEmail] = useState(libraryEmail);
  const [invited] = useState(() => readParams().get("fondateur") === "1");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [taken, setTaken] = useState("");
  const title = useRef(null);
  const dest = me ? "/app/plan" : destination(answers, plan);
  const planName = plan ? SAAS_PLANS[plan].name : "";
  // Arriving from the questions, the title takes the focus (read first).
  useEffect(() => { if (focus) title.current?.focus({ preventScroll: true }); }, [focus]);

  async function finish() {
    try { await saas("onboarding-save", { answers: payload(answers, plan) }); } catch { /* the account exists, answers are a bonus */ }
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
  const city = cityOf(answers);
  const chips = [
    // The trade only when a link set one: it is no longer asked.
    ...(answers.trade !== ALL ? [{ icon: "store", text: tradeLabel(answers.trade) }] : []),
    { icon: "pin", text: city },
    { icon: "coins", text: `${euros(answers.target)}/mois` },
    ...(answers.availability ? [{ icon: "tick", text: `${outreachChoice("availability", answers.availability).label} / semaine` }] : []),
  ];
  const shownPlan = plan ? SAAS_PLANS[plan] : recommended;

  return (
    <>
      <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-[12.5px] font-medium text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {plan ? `Puis l'offre ${planName}` : "Gratuit, sans carte bancaire"}
      </span>
      <h1 ref={title} tabIndex={-1} style={{ outline: "none" }} className="mt-4 text-[clamp(1.85rem,4vw,2.45rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[#FAFAFA] outline-none [text-wrap:balance]">
        Tes futurs clients <span className="text-white/45">t'attendent à {city}.</span>
      </h1>

      {/* their plan in one line */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5" aria-label="Ton plan">
        {chips.map((c) => (
          <span key={c.icon} className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full bg-white/[0.06] px-3 text-[12.5px] font-medium text-white/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            <Icon name={c.icon} className="h-3.5 w-3.5 flex-none text-white/45" /><span className="truncate">{c.text}</span>
          </span>
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-white/55">
        <span className="grid h-4 w-4 flex-none place-items-center rounded-full bg-[#4da3ff]/20 text-[#8cc6ff]"><Icon name="tick" className="h-2.5 w-2.5" /></span>
        <span>{plan ? "Formule choisie" : "Formule conseillée"} : <span className="font-semibold text-white">{shownPlan.name}</span>{founder && <> · <FounderPriceInline plan={shownPlan.id} suffix=" / mois" className="text-white/80" struckClass="text-white/40" /></>}</span>
        {founder && <FounderTag />}
        {onEdit && <button type="button" onClick={onEdit} className="ml-auto inline-flex min-h-[32px] items-center text-[12.5px] font-semibold text-white/45 underline-offset-4 transition hover:text-white hover:underline">Modifier</button>}
      </div>

      {me ? (
        <div className="mt-6">
          <p className="text-[14px] leading-6 text-white/65">Tu es déjà connecté avec <span className="break-all font-semibold text-white">{me}</span>.</p>
          <button type="button" disabled={busy} onClick={continueSignedIn} className={`${blueButton} mt-5`}>
            {busy && <Spinner className="border-white/25 border-t-white" />}Enregistrer mon plan
            {!busy && <Icon name="arrow" className="h-[18px] w-[18px] transition group-hover:translate-x-0.5" />}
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
            {busy && <Spinner className="border-white/25 border-t-white" />}{plan ? "Créer mon compte" : "Créer mon compte gratuit"}
            {!busy && <Icon name="arrow" className="h-[18px] w-[18px] transition group-hover:translate-x-0.5" />}
          </button>
          <p className="text-center text-[12px] leading-5 text-white/40">
            En créant ton compte, tu acceptes nos <a href="/cgv" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white/70">conditions</a> et notre <a href="/confidentialite" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white/70">politique de confidentialité</a>.
          </p>
        </form>
        </>
      )}

      <p className="mt-4 border-t border-white/[0.07] pt-4 text-center text-[12.5px] leading-5 text-white/45">
        {plan
          ? <>Ensuite, tu actives l'offre {planName} : {euro(Math.min(founder ? founderPrice(plan) : SAAS_PLANS[plan].price, PROMO.prices[plan]))} le premier mois, puis {perMonth(founder ? founderPrice(plan) : SAAS_PLANS[plan].price)}{founder ? ` (−${FOUNDER_DISCOUNT} % membre fondateur)` : ""}.</>
          : `Rien à payer aujourd'hui : ${SAAS_PLANS.free.searches} recherches et ${SAAS_PLANS.free.sites} site créé par mois, visible sans le modifier ni le mettre en ligne. La formule ${recommended.name} quand tu veux vendre.`}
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
    document.title = "Commencer · movento.dev";
    auth("me").then((data) => {
      if (!active) return;
      const params = readParams();
      const personalizing = params.get("personnaliser") === "1";
      if (data.email && !personalizing) window.location.replace(memberDestination(params));
      else if (!data.email && personalizing) window.location.replace("/connexion?next=%2Fapp%2Fplan");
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



const reaction = (target) => target <= 1000 ? "Un bon début." : target <= 3000 ? "Un vrai complément de revenu." : target <= 6000 ? "Ambitieux, on aime." : "Un rythme d'agence.";

function quizConfig(draft, me) {
  const { answers } = draft;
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
    strings: { held: "Engagement pris. C'est parti." },
    storagePrefix: "movento.studio",
    resume: false,
    initialState: {
      step: STEP_IDS[draft.step],
      answers: {
        ...(answers.goal && { goal: answers.goal }),
        ...(answers.level && { level: answers.level }),
        ...(answers.city && { city: answers.city }),
        target: answers.target,
        ...Object.fromEntries(PROFILE_KEYS.filter((key) => answers[key]).map((key) => [key, answers[key]])),
        ...(draft.step >= LOADER && { commit: true }),
      },
    },
    chapters: [
      { id: "you", label: "Toi" },
      { id: "goal", label: "Objectif" },
      { id: "plan", label: "Ton plan" },
    ],
    steps: [
      {
        id: "goal",
        chapter: "you",
        type: "choice",
        lead: "Faisons connaissance",
        title: "Pour qui veux-tu\nvendre des sites ?",
        body: "La suite s'adapte à ta réponse.",
        options: GOALS,
        links: [
          ...(!me ? [{ label: "J’ai déjà un compte", href: `/connexion?next=${encodeURIComponent(memberDestination(readParams()))}` }] : []),
          { label: "Voir la bibliothèque de prompts", href: "/prompts" },
        ],
      },
      {
        id: "level",
        chapter: "you",
        type: "choice",
        lead: "Ton expérience",
        title: "As-tu déjà\nvendu un site ?",
        body: "Sois honnête : l'email et le script d'appel sont déjà écrits.",
        options: LEVELS,
      },
      {
        id: "city",
        chapter: "you",
        type: "text",
        lead: "Ta ville",
        title: "Dans quelle ville\nveux-tu commencer ?",
        body: "Le studio y cherchera les commerces qui n'ont pas de site.",
        placeholder: "Ta ville",
        autocomplete: "off",
        maxLength: 60,
        validate: (value) => (String(value).trim().length >= 2 ? null : "Deux lettres au moins."),
      },
      {
        id: "target",
        chapter: "goal",
        type: "ruler",
        lead: "Ton objectif",
        title: "Combien veux-tu\ngagner par mois ?",
        body: "Fais glisser le curseur. Vise haut, c'est toi qui décides.",
        min: INCOME_MIN,
        max: INCOME_MAX,
        step: 100,
        initial: DEFAULTS.target,
        unit: "€",
        format: fmt,
        note: (target) => reaction(target),
      },
      {
        id: "availability", chapter: "goal", type: "choice",
        lead: "Ton rythme", title: "Combien de temps peux-tu réserver\nchaque semaine ?",
        body: "Choisis un rythme que tu peux tenir pour chercher et contacter des clients.",
        options: outreachChoices.availability,
      },
      {
        id: "obstacle", chapter: "goal", type: "choice",
        lead: "Ta priorité", title: "Pour ton prochain client,\nqu’est-ce qui te freine ?",
        body: "Ton plan te proposera une première action pour avancer.",
        options: outreachChoices.obstacle,
      },
      {
        id: "channel", chapter: "goal", type: "choice",
        lead: "Le premier échange", title: "Comment préfères-tu\naborder un commerce ?",
        options: outreachChoices.channel,
      },
      {
        id: "commit",
        chapter: "goal",
        type: "hold",
        lead: "Dernière étape",
        title: (answers) => {
          const sites = sitesFor(answers.target, draft.answers.trade);
          return `Pour y arriver, tu vas vendre\n${sites > 1 ? `${sites} sites par mois.` : "un site par mois."}`;
        },
        body: "C'est la seule règle. La régularité, c'est ce qui fait grandir ton activité.\nUn exemple de calcul, pas une promesse de revenu : ce que tu vends dépend de toi et de tes clients.",
        cta: "Je m'engage à me donner à fond pour atteindre mon objectif.",
        ms: 1400,
      },
      {
        id: "loader",
        chapter: "plan",
        type: "loader",
        lead: "Calcul en cours",
        title: (answers) => `On prépare\nton plan pour ${cityOf(answers)}.`,
        lines: ["Ton objectif", "Ton expérience", "Les commerces de ta ville", "Ton plan", "Ta formule"],
        ms: 3200,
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
  const [lookupCity, setLookupCity] = useState(() => entry.step >= LOADER ? cityOf(entry.answers) : "");
  const point = useCityPoint(lookupCity);
  useEffect(() => {
    let active = true;
    if (me) saas("me").then((data) => { if (active) setFounder(Boolean(data?.founder)); }).catch(() => {});
    return () => { active = false; };
  }, [me]);

  function record(step, values) {
    const current = draft.current;
    const answers = { ...current.answers };
    for (const key of ["goal", "level", "city", "target", ...PROFILE_KEYS]) {
      if (Object.hasOwn(values, key)) answers[key] = values[key];
    }
    const next = { ...current, answers, step };
    draft.current = next;
    saveState(next);
    return next;
  }

  if (entry.step === PLAN) {
    const { answers, plan } = entry;
    return (
      <MotionConfig reducedMotion="user">
        <AuthStage globe={{ focus: point, marker: !!point, label: point ? cityOf(answers) : "" }}>
          <Signup answers={answers} plan={plan} me={me} founder={founder} focus
            recommended={recommendPlan(sitesFor(answers.target, answers.trade))}
            onEdit={() => setEntry(record(STEP_IDS.indexOf("city"), {}))}
          />
        </AuthStage>
      </MotionConfig>
    );
  }
  return (
    <Kit config={config}
      onStep={(step, values) => {
        record(STEP_IDS.indexOf(step.id), values);
        if (step.id === "loader") { setLookupCity(cityOf(draft.current.answers)); preloadEarth(); }
      }}
      onAnswer={(_id, _value, values) => record(draft.current.step, values)}
      onComplete={(values) => setEntry(record(PLAN, values))}
      onExit={() => window.location.assign(me ? "/app/plan" : "/")}
    />
  );
}
