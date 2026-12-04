// /onboarding: the studio's guided start, in the manner of the /commencer quiz
// (src/App.jsx, StartQuiz): a thin progress line, the question in two tones,
// big answers that move on by themselves, each screen arriving out of a blur.
// Six questions (who for, level, trade, city, income goal, commitment), a
// short loader, then the plan with the sign-up next to it. Answers live in
// localStorage until the account exists, then go to `onboarding-save`.
// Nothing is imported from App.jsx (it would pull the whole prompt library
// into the studio's chunk): the pieces used here are copied.
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { PAID_PLANS, SAAS_PLANS, SAAS_TRADES, priceRange, tradeLabel } from "../../shared/saas-config.js";
import { auth, euro, euroRange, saas } from "./api.js";
import { ErrorNote, Logo, Spinner } from "./ui.jsx";
import { EmailField, PASSWORD_MIN, PasswordField } from "./Login.jsx";

const STORE_KEY = "movento.onboarding.v2";
const OLD_STORE_KEY = "movento.onboarding.v1";
const EASE = [0.22, 1, 0.36, 1];
// Reduced motion: no staggered delays (MotionConfig already drops the movement).
const RM = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const dl = (x) => (RM ? 0 : x);
const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);
const euros = (n) => `${fmt(n)}\u00a0€`;
// Prices never break across lines: "600–1 200 €" stays whole, so does "19,99 € / mois".
const nb = (str) => str.replace(/ /g, "\u00a0").replace(/–/g, "–\u2060");
const rangeOf = (trade) => nb(euroRange(priceRange(trade)));
const perMonth = (price) => nb(`${euro(price)} / mois`);

// ---------------------------------------------------------------- icons

const ICONS = {
  arrow: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
  close: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
  zap: <path d="M13 2 3 14h8l-1 8 10-12h-8l1-8z" />,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  coins: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6" /><path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6" /></>,
  search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>,
  gift: <><path d="M20 12v10H4V12" /><path d="M2 7h20v5H2z" /><path d="M12 22V7" /><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" /><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" /></>,
  layers: <><path d="m12 2 10 6-10 6L2 8l10-6z" /><path d="m2 17 10 6 10-6" /><path d="m2 12 10 6 10-6" /></>,
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /><path d="M3 13h18" /></>,
  sparkles: <><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" /></>,
  utensils: <><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /><path d="M7 2v20" /><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7" /></>,
  scissors: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.12 15.88" /><path d="M14.47 14.48 20 20" /><path d="M8.12 8.12 12 12" /></>,
  bread: <><path d="M5 20h14a1 1 0 0 0 1-1v-7.5A3.5 3.5 0 0 0 18 5H6a3.5 3.5 0 0 0-2 6.5V19a1 1 0 0 0 1 1z" /><path d="m9.5 9-1.5 3" /><path d="m13.5 9-1.5 3" /><path d="m17 9-1.5 3" /></>,
  coffee: <><path d="M10 2v2" /><path d="M14 2v2" /><path d="M6 2v2" /><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" /></>,
  wrench: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />,
  car: <><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" /><circle cx="7" cy="17" r="2" /><path d="M9 17h6" /><circle cx="17" cy="17" r="2" /></>,
  flower: <><path d="M12 22v-9" /><path d="M12 13c-3 0-5-2-5-6l2.5 2L12 5l2.5 4L17 7c0 4-2 6-5 6z" /><path d="M12 19c-2.5 0-4.2-1.4-4.8-3.6 2.6 0 4.4 1.3 4.8 3.6z" /><path d="M12 19c2.5 0 4.2-1.4 4.8-3.6-2.6 0-4.4 1.3-4.8 3.6z" /></>,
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
// The trades offered first, among SAAS_TRADES; the rest is one search away in
// the studio. "all" keeps every trade open.
const TRADE_TILES = [
  ["restaurant", "utensils"], ["hairdresser", "scissors"], ["bakery", "bread"], ["beauty", "sparkles"],
  ["trades", "wrench"], ["garage", "car"], ["cafe", "coffee"], ["florist", "flower"],
].filter(([id]) => SAAS_TRADES.some((t) => t.id === id));
const ALL = "all";
const CITY_IDEAS = ["Paris", "Lyon", "Marseille", "Toulouse", "Nantes", "Lille"];

const INCOME_MIN = 500;
const INCOME_MAX = 10000;
const ALL_PRICE = 900;
const DEFAULTS = { goal: "", level: "", trade: "", city: "", target: 2700 };
const FALLBACK_CITY = "Lyon";
// Six questions; the loader is the seventh step, the plan is not counted.
const QUESTIONS = 6;
const LOADER = 6;
const PLAN = 7;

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
  if (answers.trade !== ALL && !validTrade(answers.trade)) answers.trade = "";
  answers.city = String(answers.city || "").slice(0, 60);
  answers.target = clampIncome(answers.target);
  const qTrade = q.get("trade");
  const qCity = (q.get("city") || "").trim().slice(0, 60);
  // A link's ?trade= / ?city= win once; after that, what was typed here wins.
  const seen = saved.seen && typeof saved.seen === "object" ? saved.seen : {};
  if (validTrade(qTrade) && qTrade !== seen.trade) answers.trade = qTrade;
  if (qCity && qCity !== seen.city) answers.city = qCity;
  const qPlan = q.get("plan");
  const plan = PAID_PLANS.includes(qPlan) ? qPlan : PAID_PLANS.includes(saved.plan) ? saved.plan : "";
  // Back where it was left, but never past a question still unanswered.
  const missing = [answers.goal, answers.level, answers.trade, answers.city.trim().length >= 2 ? "ok" : ""].findIndex((v) => !v);
  let step = Number.isInteger(saved.step) ? Math.min(Math.max(saved.step, 0), PLAN) : 0;
  if (missing >= 0) step = Math.min(step, missing);
  return { answers, plan, step, seen: { trade: qTrade || seen.trade || "", city: qCity || seen.city || "" } };
}
const saveState = (s) => {
  try { window.localStorage.setItem(STORE_KEY, JSON.stringify(s)); window.localStorage.removeItem(OLD_STORE_KEY); } catch { /* private mode */ }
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
// What `onboarding-save` keeps (api/_saas-sites.js sanitizeAnswers: flat
// strings, numbers, booleans). `trade`, `city` and `target` are the names the
// dashboard and the explorer read back.
function payload(answers, plan) {
  const sites = sitesFor(answers.target, answers.trade);
  return {
    goal: answers.goal,
    level: answers.level,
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

// ---------------------------------------------------------------- pieces

function Heading({ eyebrow, first, second, sub, focus }) {
  const ref = useRef(null);
  // Each new screen's question takes the focus, so a screen reader reads it.
  useEffect(() => { if (focus) ref.current?.focus({ preventScroll: true }); }, [focus]);
  return (
    <div className="text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/40">{eyebrow}</p>
      <h1 ref={ref} tabIndex={-1} style={{ outline: "none" }} className="mt-5 text-[clamp(2rem,6vw,3.25rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[#FAFAFA] outline-none">
        <span className="block">{first}</span>
        <span className="block text-white/45">{second}</span>
      </h1>
      {sub && <p className="mx-auto mt-4 max-w-sm text-[16px] leading-6 text-white/50">{sub}</p>}
    </div>
  );
}

// The entrance is framer-motion's, which writes the transform frame by frame.
// The CSS transition is therefore limited to the colours.
// `secondary`: a way out rather than an answer (no tick, quieter).
function QuizOption({ selected, onClick, icon, label, hint, index, secondary = false }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: dl(0.08 + index * 0.05), ease: EASE }}
      aria-pressed={secondary ? undefined : selected}
      className={`group flex w-full items-center gap-4 rounded-2xl p-3.5 text-left transition-[background-color,box-shadow] duration-200 ${secondary ? "bg-transparent shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] hover:bg-white/[0.04] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)]" : selected ? "bg-white/[0.08] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.9)]" : "bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"}`}
    >
      <span className={`grid h-10 w-10 flex-none place-items-center rounded-xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] ${secondary ? "bg-white/[0.03] text-white/55" : "bg-white/[0.06] text-white/75"}`}><Icon name={icon} className="h-[18px] w-[18px]" /></span>
      <span className="min-w-0 flex-1">
        <span className={`block font-semibold tracking-[-0.01em] ${secondary ? "text-[14px] text-white/75" : "text-[15px] text-[#FAFAFA]"}`}>{label}</span>
        {hint && <span className={`mt-0.5 block text-[13px] ${secondary ? "text-white/40" : "text-white/45"}`}>{hint}</span>}
      </span>
      {!secondary && <span className={`grid h-6 w-6 flex-none place-items-center rounded-full transition ${selected ? "bg-white text-black" : "text-transparent shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.2)]"}`}><Icon name="tick" className="h-3.5 w-3.5" /></span>}
    </motion.button>
  );
}

// A trade as a tile: its icon, its name, its estimated price.
function TradeTile({ id, icon, selected, onClick, index }) {
  return (
    <motion.button
      type="button" onClick={onClick} aria-pressed={selected}
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: dl(0.08 + index * 0.04), ease: EASE }}
      className={`relative flex min-h-[112px] flex-col items-start justify-between gap-3 rounded-2xl p-3.5 text-left transition-[background-color,box-shadow] duration-200 ${selected ? "bg-white/[0.09] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.9)]" : "bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"}`}
    >
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] text-white/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"><Icon name={icon} className="h-[18px] w-[18px]" /></span>
      <span className={`absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full transition ${selected ? "bg-white text-black" : "text-transparent shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.2)]"}`}><Icon name="tick" className="h-3.5 w-3.5" /></span>
      <span className="block min-w-0">
        <span className="block text-[14.5px] font-semibold leading-tight tracking-[-0.01em] text-[#FAFAFA]">{tradeLabel(id)}</span>
        <span className="mt-1 block text-[12.5px] leading-snug text-white/45">{rangeOf(id)} le site</span>
      </span>
    </motion.button>
  );
}

// The commitment at the end of the questions: a fingerprint to hold, like a
// phone's Touch ID. Holding fills it from the bottom; letting go early
// empties it again. Space or Enter held works the same way.
const COMMIT_HOLD_MS = 1400;
function QuizCommit({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const holding = useRef(false);
  const frame = useRef(0);
  const value = useRef(0);
  const last = useRef(0);
  const reduced = RM;
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const loop = (now) => {
    const dt = last.current ? now - last.current : 16;
    last.current = now;
    // Fills at the hold's pace, drains three times faster when released.
    value.current = Math.min(1, Math.max(0, value.current + (holding.current ? dt / COMMIT_HOLD_MS : -dt / (COMMIT_HOLD_MS / 3))));
    setProgress(value.current);
    if (value.current >= 1) {
      holding.current = false;
      setDone(true);
      try { navigator.vibrate?.(40); } catch { /* no vibration here */ }
      setTimeout(onDone, reduced ? 200 : 900);
      return;
    }
    if (holding.current || value.current > 0) frame.current = requestAnimationFrame(loop);
    else last.current = 0;
  };
  const press = (e) => {
    if (done) return;
    e?.preventDefault?.();
    holding.current = true;
    last.current = 0;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(loop);
  };
  const release = () => { holding.current = false; };
  const r = 58;
  const c = 2 * Math.PI * r;
  const print = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-[64px] w-[64px]">
      <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" /><path d="M14 13.12c0 2.38 0 6.38-1 8.88" /><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" /><path d="M2 12a10 10 0 0 1 18-6" /><path d="M2 16h.01" /><path d="M21.8 16c.2-2 .131-5.354 0-6" /><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" /><path d="M8.65 22c.21-.66.45-1.32.57-2" /><path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
    </svg>
  );
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: dl(0.18) }} className="mt-8 flex flex-col items-center text-center">
      <button
        type="button"
        data-commit
        aria-label="Maintiens pour t'engager à te donner à fond pour atteindre ton objectif"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); press(e); }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) press(e); }}
        onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") release(); }}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative grid h-[148px] w-[148px] touch-none select-none place-items-center rounded-full transition-transform duration-200 [-webkit-touch-callout:none] ${progress > 0 && !done ? "scale-[0.96]" : ""}`}
        style={{ WebkitTapHighlightColor: "transparent" }}
      >
        <span aria-hidden="true" className={`absolute inset-3 rounded-full transition-colors duration-500 ${done ? "bg-emerald-400/15" : "bg-white/[0.04]"} shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]`} />
        <span aria-hidden="true" className="absolute inset-0 rounded-full blur-2xl transition-opacity duration-300" style={{ opacity: done ? 0.55 : progress * 0.5, background: done ? "radial-gradient(closest-side,rgba(52,211,153,0.6),transparent)" : "radial-gradient(closest-side,rgba(194,91,245,0.6),transparent)" }} />
        <svg viewBox="0 0 132 132" aria-hidden="true" className="absolute inset-0 h-full w-full -rotate-90">
          <circle cx="66" cy="66" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
          <circle cx="66" cy="66" r={r} fill="none" stroke={done ? "#34d399" : "url(#ob-commit-ring)"} strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - progress)} />
          <defs><linearGradient id="ob-commit-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF6A7D" /><stop offset="0.5" stopColor="#C25BF5" /><stop offset="1" stopColor="#7C8CFF" /></linearGradient></defs>
        </svg>
        <span aria-hidden="true" className="relative grid place-items-center">
          <span className="text-white/25">{print}</span>
          {/* The same print in colour, revealed from the bottom as it fills. */}
          <span className={`absolute inset-0 grid place-items-center ${done ? "text-emerald-300" : "text-[#d9a6ff]"}`} style={{ clipPath: `inset(${(1 - progress) * 100}% 0 0 0)` }}>{print}</span>
          {done && <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }} className="absolute -bottom-2 -right-3 grid h-8 w-8 place-items-center rounded-full bg-emerald-400 text-[#04150d] shadow-[0_8px_24px_-6px_rgba(52,211,153,0.8)]"><Icon name="tick" className="h-4 w-4" /></motion.span>}
        </span>
      </button>
      <p className="mt-6 max-w-xs text-[15.5px] font-semibold leading-6 tracking-[-0.01em] text-white">
        {done ? "Engagement pris. C'est parti." : "Je m'engage à me donner à fond pour atteindre mon objectif."}
      </p>
      <p className="mt-2 text-[13px] text-white/45" aria-live="polite">{done ? "" : progress > 0 ? "Garde le doigt…" : "Maintiens ton doigt sur l'empreinte"}</p>
    </motion.div>
  );
}

// The screen between the questions and the plan: a ring filling up while the
// lines of the plan are ticked one by one, in about three seconds.
const LOADER_LINES = ["Ton objectif", "Ton expérience", "Les commerces de ta ville", "Ton plan", "Ta formule"];
function QuizLoader({ onDone }) {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const started = performance.now();
    const total = RM ? 600 : 3200;
    let frame = 0;
    let timer = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - started) / total);
      // Eased, so it starts briskly and settles at the end.
      setPct(Math.round((1 - Math.pow(1 - p, 2.2)) * 100));
      if (p < 1) frame = requestAnimationFrame(tick);
      else timer = setTimeout(onDone, 350);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const r = 52;
  const c = 2 * Math.PI * r;
  const share = 100 / LOADER_LINES.length;
  return (
    <div className="mt-10 flex flex-col items-center">
      <div className="relative grid h-36 w-36 place-items-center" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Préparation de ton plan">
        <svg viewBox="0 0 120 120" aria-hidden="true" className="absolute inset-0 -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
          <circle cx="60" cy="60" r={r} fill="none" stroke="url(#ob-quiz-ring)" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
          <defs><linearGradient id="ob-quiz-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF6A7D" /><stop offset="0.5" stopColor="#C25BF5" /><stop offset="1" stopColor="#7C8CFF" /></linearGradient></defs>
        </svg>
        <span className="text-[34px] font-semibold tracking-[-0.04em] tabular-nums text-[#FAFAFA]">{pct}<span className="text-lg text-white/45">%</span></span>
      </div>
      <ul className="mt-9 space-y-3">
        {LOADER_LINES.map((line, i) => {
          const done = pct >= (i + 1) * share;
          const active = !done && pct >= i * share;
          return (
            <li key={line} className={`flex items-center gap-3 text-[15px] transition-colors duration-300 ${done ? "text-white/85" : active ? "text-white/60" : "text-white/25"}`}>
              <span className={`grid h-5 w-5 flex-none place-items-center rounded-full transition duration-300 ${done ? "bg-emerald-400 text-[#04150d]" : active ? "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.45)]" : "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.14)]"}`}>
                {done ? <Icon name="tick" className="h-3 w-3" /> : active ? <span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-white/20 border-t-white/80 motion-safe:animate-spin" /> : null}
              </span>
              {line}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const bigButton = "group flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-white text-[16px] font-semibold tracking-[-0.005em] text-black shadow-[0_24px_60px_-22px_rgba(255,255,255,0.45)] transition duration-300 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40 motion-reduce:hover:translate-y-0";

// ---------------------------------------------------------------- sign-up

function Signup({ answers, plan, me, recommended }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [taken, setTaken] = useState("");
  const dest = destination(answers, plan);
  const planName = plan ? SAAS_PLANS[plan].name : "";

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

  const loginHref = (mail) => `/connexion?email=${encodeURIComponent(mail || "")}&next=${encodeURIComponent(dest)}`;
  const recap = [
    `${answers.trade === ALL ? "Tous les commerces" : tradeLabel(answers.trade)} · ${cityOf(answers)}`,
    `Objectif ${euros(answers.target)} / mois`,
  ];
  const cta = (label) => (
    <>
      <span className="flex-1 text-center">{label}</span>
      <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-black text-white">{busy ? <Spinner /> : <Icon name="arrow" className="h-[18px] w-[18px] transition group-hover:translate-x-0.5" />}</span>
    </>
  );
  const ctaClass = "group mt-2 flex h-14 w-full items-center justify-center gap-3 rounded-full bg-white pl-6 pr-2 text-[16px] font-semibold text-black shadow-[0_24px_70px_-18px_rgba(194,91,245,0.7)] transition duration-300 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:hover:translate-y-0";

  return (
    <div className="relative">
      <div aria-hidden="true" className="absolute inset-x-8 -bottom-8 h-24 rounded-full bg-[radial-gradient(closest-side,rgba(124,140,255,0.5),transparent)] blur-2xl" />
      <div className="relative rounded-[28px] bg-[linear-gradient(160deg,#151a2e,#0a0b12_60%)] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] sm:p-7">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-[12.5px] font-medium text-white/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {plan ? `Puis l'offre ${planName}` : "Gratuit, sans carte bancaire"}
        </span>
        <h2 className="mt-4 text-[clamp(1.6rem,3.2vw,2rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-[#FAFAFA]">
          Crée ton compte <span className="text-white/45">pour garder ton plan.</span>
        </h2>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {recap.map((r) => <span key={r} className="rounded-full bg-white/[0.06] px-3 py-1.5 text-[12px] text-white/70">{r}</span>)}
        </div>

        {me ? (
          <div className="mt-6">
            <p className="text-[14px] leading-6 text-white/65">Tu es déjà connecté avec <span className="break-all font-semibold text-white">{me}</span>.</p>
            <button type="button" disabled={busy} onClick={continueSignedIn} className={`${ctaClass} mt-5`}>{cta("Continuer avec ce compte")}</button>
          </div>
        ) : (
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
            <button type="submit" disabled={busy} className={ctaClass}>{cta(plan ? "Créer mon compte" : "Créer mon compte gratuit")}</button>
          </form>
        )}

        <p className="mt-4 text-center text-[13px] leading-5 text-white/45">
          {plan
            ? `Ensuite, tu actives l'offre ${planName} (${perMonth(SAAS_PLANS[plan].price)}).`
            : `Rien à payer aujourd'hui : le compte gratuit inclut ${SAAS_PLANS.free.searches} recherches et ${SAAS_PLANS.free.sites} site créé par mois, que tu vois sans pouvoir le modifier ni le mettre en ligne. La formule ${recommended.name} quand tu veux vendre tes premiers sites.`}
        </p>
        {!me && (
          <p className="mt-2 text-center text-[14px] text-white/55">
            Déjà un compte ?{" "}
            <a href={loginHref(email.trim())} className="inline-flex min-h-[40px] items-center font-semibold text-white underline-offset-4 hover:underline">Connexion</a>
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- page

export default function Onboarding() {
  const [state, setState] = useState(loadState);
  const [me, setMe] = useState("");
  const reduce = useReducedMotion();
  const moved = useRef(false);
  const timer = useRef(null);
  const { answers, plan, step } = state;

  useEffect(() => { saveState(state); }, [state]);
  useEffect(() => {
    document.title = "Commencer · movento.dev";
    let live = true;
    auth("me").then((d) => { if (live && d?.email) setMe(d.email); }).catch(() => {});
    return () => { live = false; clearTimeout(timer.current); };
  }, []);
  useEffect(() => { if (moved.current) window.scrollTo(0, 0); }, [step]);

  const set = (patch) => setState((s) => ({ ...s, answers: { ...s.answers, ...patch } }));
  const go = (to) => {
    clearTimeout(timer.current);
    moved.current = true;
    setState((s) => ({ ...s, step: Math.min(Math.max(to, 0), PLAN) }));
  };
  const next = () => go(step + 1);
  // An answer shows as chosen for a beat, then the next question comes.
  const choose = (key, value) => {
    set({ [key]: value });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { moved.current = true; setState((s) => ({ ...s, step: Math.min(s.step + 1, PLAN) })); }, 340);
  };

  const city = cityOf(answers);
  const cityOk = answers.city.trim().length >= 2;
  const all = answers.trade === ALL;
  const price = sitePrice(answers.trade);
  const sites = sitesFor(answers.target, answers.trade);
  const recommended = recommendPlan(sites);
  const tradeName = all ? "" : tradeLabel(answers.trade);
  const reaction = answers.target <= 1000 ? "Un bon début." : answers.target <= 3000 ? "Un vrai complément de revenu." : answers.target <= 6000 ? "Ambitieux, on aime." : "Un rythme d'agence.";
  const focus = moved.current;
  const heading = (eyebrow, first, second, sub) => <Heading eyebrow={eyebrow} first={first} second={second} sub={sub} focus={focus} />;

  let screen;
  if (step === 0) {
    screen = (
      <>
        {heading("Faisons connaissance", "Pour qui veux-tu", "vendre des sites ?", "La suite s'adapte à ta réponse.")}
        <div className="mt-9 space-y-2.5">{GOALS.map((o, i) => <QuizOption key={o.id} index={i} {...o} selected={answers.goal === o.id} onClick={() => choose("goal", o.id)} />)}</div>
        {/* Someone who came for the prompt library skips the studio's
            questions: straight to the gallery, nothing saved. */}
        <div className="mt-5 flex items-center gap-3 text-[12px] font-medium uppercase tracking-[0.18em] text-white/30" aria-hidden="true"><span className="h-px flex-1 bg-white/[0.08]" />ou<span className="h-px flex-1 bg-white/[0.08]" /></div>
        <div className="mt-5">
          <QuizOption index={GOALS.length} icon="arrow" secondary label="Je veux juste la bibliothèque de prompts" hint="Pas de questions : direct à la galerie" onClick={() => window.location.assign("/prompts")} />
        </div>
      </>
    );
  } else if (step === 1) {
    screen = (
      <>
        {heading("Ton expérience", "As-tu déjà", "vendu un site ?", "Sois honnête : l'email et le script d'appel sont déjà écrits.")}
        <div className="mt-9 space-y-2.5">{LEVELS.map((o, i) => <QuizOption key={o.id} index={i} {...o} selected={answers.level === o.id} onClick={() => choose("level", o.id)} />)}</div>
      </>
    );
  } else if (step === 2) {
    screen = (
      <>
        {heading("Tes premiers clients", "Quels commerces", "vises-tu en premier ?", "Le prix est une estimation de ce qu'un site se vend pour ce métier.")}
        <div className="mt-9 grid grid-cols-2 gap-2.5">
          {TRADE_TILES.map(([id, icon], i) => <TradeTile key={id} id={id} icon={icon} index={i} selected={answers.trade === id} onClick={() => choose("trade", id)} />)}
        </div>
        <div className="mt-5 flex items-center gap-3 text-[12px] font-medium uppercase tracking-[0.18em] text-white/30"><span className="h-px flex-1 bg-white/[0.08]" />ou<span className="h-px flex-1 bg-white/[0.08]" /></div>
        <div className="mt-5">
          <QuizOption index={TRADE_TILES.length} icon="store" label="Tous les commerces" hint={`Les ${SAAS_TRADES.length} métiers du studio : tu choisiras en cherchant`} selected={all} onClick={() => choose("trade", ALL)} />
        </div>
      </>
    );
  } else if (step === 3) {
    screen = (
      <>
        {heading("Ta ville", "Dans quelle ville", "veux-tu commencer ?", "Le studio y cherchera les commerces qui n'ont pas de site.")}
        <form onSubmit={(e) => { e.preventDefault(); if (cityOk) next(); }} className="mt-9">
          <motion.label initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: dl(0.08), ease: EASE }}
            className="flex h-16 items-center gap-3 rounded-2xl bg-white/[0.03] px-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] transition-[background-color,box-shadow] duration-200 focus-within:bg-white/[0.06] focus-within:shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.9)]">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-white/[0.06] text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"><Icon name="pin" className="h-[18px] w-[18px]" /></span>
            <span className="sr-only">Ta ville</span>
            <input
              value={answers.city} onChange={(e) => set({ city: e.target.value.slice(0, 60) })} maxLength={60}
              placeholder="Lyon, Nantes, Lille…" autoComplete="address-level2" enterKeyHint="next" autoFocus={!answers.city}
              style={{ outline: "none" }}
              className="min-w-0 flex-1 bg-transparent text-[18px] font-semibold tracking-[-0.01em] text-[#FAFAFA] outline-none placeholder:font-medium placeholder:text-white/30"
            />
          </motion.label>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: dl(0.16) }} className="mt-4 flex flex-wrap justify-center gap-1.5">
            {CITY_IDEAS.map((c) => (
              <button key={c} type="button" onClick={() => set({ city: c })} aria-pressed={answers.city.trim() === c}
                className={`h-9 rounded-full px-3.5 text-[13px] font-medium transition-[background-color,box-shadow,color] duration-200 ${answers.city.trim() === c ? "bg-white text-black" : "bg-white/[0.04] text-white/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:text-white hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"}`}>
                {c}
              </button>
            ))}
          </motion.div>
          <button type="submit" disabled={!cityOk} className={`${bigButton} mt-8`}>Continuer <Icon name="arrow" className="h-[18px] w-[18px] transition group-hover:translate-x-0.5" /></button>
        </form>
      </>
    );
  } else if (step === 4) {
    screen = (
      <>
        {heading("Ton objectif", "Combien veux-tu", "gagner par mois ?", "Fais glisser le curseur. Vise haut, c'est toi qui décides.")}
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: dl(0.1) }} className="mt-9 rounded-[26px] bg-[#0a0a0c] px-6 pb-7 pt-8 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/40">Chaque mois</p>
          <p className="mt-3 text-[56px] font-semibold leading-none tracking-[-0.05em] tabular-nums text-[#FAFAFA] sm:text-[72px]">{euros(answers.target)}</p>
          <p className="mt-4 text-[15px] font-semibold text-[#FFD98A]" aria-live="polite">{reaction}</p>
          <input type="range" min={INCOME_MIN} max={INCOME_MAX} step="100" value={answers.target} onChange={(e) => set({ target: clampIncome(e.target.value) })}
            aria-label="Revenu par mois" aria-valuetext={`${fmt(answers.target)} euros par mois`}
            className="mv-range mt-8 w-full" style={{ "--fill": `${((answers.target - INCOME_MIN) / (INCOME_MAX - INCOME_MIN)) * 100}%` }} />
          <div className="mt-2 flex justify-between text-xs text-white/35"><span>{euros(INCOME_MIN)}</span><span>{euros(INCOME_MAX)}</span></div>
          {/* Then the same goal counted in sites: what it takes. */}
          <div className="mt-6 flex items-center justify-center gap-3 rounded-2xl bg-white/[0.04] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">
            <span className="text-[28px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-white">{sites}</span>
            <span className="text-left text-[13.5px] leading-5 text-white/60">{sites > 1 ? "sites par mois" : "site par mois"}<br /><span className="text-white/40">à {euros(price)} le site (estimation{tradeName ? `, ${tradeName.toLowerCase()}` : ""})</span></span>
          </div>
        </motion.div>
        <p className="mx-auto mt-4 max-w-md text-center text-[12px] leading-5 text-white/35">Un exemple de calcul, pas une promesse de revenu : ce que tu vends dépend de toi et de tes clients.</p>
        <button type="button" onClick={next} className={`${bigButton} mt-6`}>Continuer <Icon name="arrow" className="h-[18px] w-[18px] transition group-hover:translate-x-0.5" /></button>
      </>
    );
  } else if (step === 5) {
    screen = (
      <>
        {heading("Dernière étape", "Pour y arriver, tu vas vendre", sites > 1 ? `${sites} sites par mois.` : "un site par mois.", "C'est la seule règle. La régularité, c'est ce qui fait grandir ton activité.")}
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: dl(0.1) }} className="mt-8 rounded-[22px] bg-[#0a0a0c] px-5 py-4 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/40">Ton objectif</p>
          <p className="mt-2 text-[22px] font-semibold tracking-[-0.03em] text-white">{euros(answers.target)} par mois</p>
          <p className="mt-1 text-[13.5px] text-white/50">{sites} site{sites > 1 ? "s" : ""} à {euros(price)} · {all ? "tous les commerces" : tradeName.toLowerCase()} · {city}</p>
        </motion.div>
        <QuizCommit onDone={next} />
      </>
    );
  } else if (step === LOADER) {
    screen = (
      <>
        {heading("Calcul en cours", "On prépare", `ton plan pour ${city}.`, "")}
        <QuizLoader onDone={next} />
      </>
    );
  } else {
    const goal = GOALS.find((g) => g.id === answers.goal) || GOALS[0];
    // A plan picked on the pricing page (?plan=) is the one shown; otherwise the one that fits.
    const shownPlan = plan ? SAAS_PLANS[plan] : recommended;
    const what = all ? "les commerces" : `les commerces « ${tradeName} »`;
    const pitch = {
      never: "Envoie-leur l'aperçu avec l'email ou le script d'appel déjà écrits : tu n'as pas à chercher tes mots.",
      some: "Envoie-leur l'aperçu avec l'email ou le script d'appel déjà écrits, puis relance ceux qui hésitent.",
      pro: "Envoie-leur l'aperçu avec l'email ou le script d'appel déjà écrits, que tu adaptes à ta façon de vendre.",
    }[answers.level] || "Envoie-leur l'aperçu avec l'email ou le script d'appel déjà écrits.";
    const planSteps = [
      { title: `Trouve ${what} sans site à ${city}`, text: "Le studio liste ceux qui n'ont pas de site d'après OpenStreetMap, avec leur téléphone ou leur email quand ils y figurent." },
      { title: "Crée leur site en un clic", text: `Depuis un modèle pensé pour ${all ? "chaque" : "leur"} métier. Tu ajustes le nom, les textes, les photos.` },
      { title: "Envoie l'aperçu", text: pitch },
      { title: "Mets-le en ligne et encaisse", text: all ? `Ton objectif : ${sites} vente${sites > 1 ? "s" : ""} par mois, à environ ${euros(price)} le site (estimation).` : `Ton objectif : ${sites} vente${sites > 1 ? "s" : ""} par mois, à ${rangeOf(answers.trade)} le site (estimation).` },
    ];
    screen = (
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_0.95fr] lg:gap-14">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12.5px] font-medium text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Ton plan</span>
          <PlanTitle focus={focus} />
          <p className="mt-4 text-[16px] leading-7 text-white/55">Voici comment {goal.plan} à {city}, objectif {euros(answers.target)} par mois.</p>
          <ol className="mt-7 space-y-2.5">
            {planSteps.map((s, i) => (
              <motion.li key={s.title} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, delay: dl(0.15 + i * 0.1) }} className="flex items-start gap-3.5 rounded-2xl bg-white/[0.03] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-white text-[12px] font-bold text-black">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold leading-6 tracking-[-0.01em] text-[#FAFAFA]">{s.title}</span>
                  <span className="mt-0.5 block text-[14px] leading-6 text-white/55">{s.text}</span>
                </span>
              </motion.li>
            ))}
          </ol>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45, delay: dl(0.6) }} className="mt-5 flex items-start gap-3 rounded-2xl px-1 py-1">
            <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-white/10 text-white"><Icon name="tick" className="h-3 w-3" /></span>
            <p className="text-[14px] leading-6 text-white/60">
              {plan ? "Formule choisie" : "Formule conseillée"} : <span className="font-semibold text-white">{shownPlan.name}, {perMonth(shownPlan.price)}</span>. {shownPlan.sites} sites créés par mois, de quoi en vendre {sites}.
            </p>
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: dl(0.2), ease: EASE }} className="lg:sticky lg:top-8">
          <Signup answers={answers} plan={plan} me={me} recommended={recommended} />
        </motion.div>
      </div>
    );
  }

  const isPlan = step >= PLAN;
  const progress = Math.min(1, (step + 1) / (QUESTIONS + 1));
  const enter = reduce ? { opacity: 0 } : { opacity: 0, y: 18, filter: "blur(10px)" };
  const shown = reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" };
  const leave = reduce ? { opacity: 0 } : { opacity: 0, y: -14, filter: "blur(8px)" };
  return (
    <MotionConfig reducedMotion="user">
      <main data-quiz className="relative min-h-[100dvh] overflow-x-clip bg-black font-sans text-[#FAFAFA] antialiased">
        <div aria-hidden="true" className="mv-dots pointer-events-none absolute inset-x-0 top-0 h-[420px]" />
        <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
          <Logo />
          <a href="/" className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-white/60 transition hover:text-white"><Icon name="close" className="h-4 w-4" /> Quitter</a>
        </header>
        <div className={`relative z-10 mx-auto px-5 pb-20 pt-4 sm:px-8 ${isPlan ? "max-w-5xl" : "max-w-[600px]"}`}>
          {!isPlan && (
            <>
              <div className="h-[2px] overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={1} aria-valuemax={QUESTIONS + 1} aria-valuenow={step + 1} aria-label={`Étape ${step + 1} sur ${QUESTIONS + 1}`}>
                <div className="h-full rounded-full bg-white transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${progress * 100}%` }} />
              </div>
              <div className="mt-4 flex h-6 items-center justify-between text-[13px] text-white/45">
                {step > 0 && step < LOADER
                  ? <button type="button" onClick={() => go(step - 1)} className="inline-flex min-h-[32px] items-center gap-1.5 transition hover:text-white"><Icon name="arrow" className="h-3.5 w-3.5 rotate-180" /> Question précédente</button>
                  : <span />}
                <span className="font-medium tabular-nums tracking-[0.08em]">{String(Math.min(step + 1, QUESTIONS + 1)).padStart(2, "0")} / {String(QUESTIONS + 1).padStart(2, "0")}</span>
              </div>
            </>
          )}
          {/* initial={false}: the first screen is in place when the page opens;
              the move is kept for going from one question to the next. */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={enter} animate={shown} exit={leave} transition={{ duration: reduce ? 0.15 : 0.38, ease: EASE }} className={isPlan ? "mt-6" : "mt-10"}>
              {screen}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </MotionConfig>
  );
}

function PlanTitle({ focus }) {
  const ref = useRef(null);
  useEffect(() => { if (focus) ref.current?.focus({ preventScroll: true }); }, [focus]);
  return (
    <h1 ref={ref} tabIndex={-1} style={{ outline: "none" }} className="mt-5 text-[clamp(2.2rem,5.6vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-[#FAFAFA] outline-none">
      Ton plan <span className="text-white/45">est prêt.</span>
    </h1>
  );
}
