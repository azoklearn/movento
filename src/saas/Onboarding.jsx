// /onboarding: seven questions, a few screens that show the product, then the
// sign-up. Answers live in localStorage until the account exists.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { PAID_PLANS, SAAS_PLANS, SAAS_TRADES, priceRange, tradeLabel } from "../../shared/saas-config.js";
import { auth, euroRange, saas } from "./api.js";
import { Badge, Button, Card, ErrorNote, Input, Label, Logo, Select, Spinner, GRADIENT, GRADIENT_TEXT } from "./ui.jsx";
import { EmailField, PASSWORD_MIN, PasswordField } from "./Login.jsx";

const STORE_KEY = "movento.onboarding.v1";
const SCREENS = ["intent", "goal", "level", "how", "blocker", "demo", "contact", "time", "plan", "potential", "signup"];
const STEP_OF = { intent: 1, goal: 2, level: 3, how: 3, blocker: 4, demo: 4, contact: 5, time: 6, plan: 6, potential: 7, signup: 7 };
const TOTAL = 7;
const DEFAULTS = { trade: "hairdresser", city: "Lyon", target: 1500, contact: [] };
const EASE = [0.22, 1, 0.36, 1];
// Reduced motion: no staggered delays (MotionConfig already drops the movement).
const RM = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const dl = (x) => (RM ? 0 : x);

// ---------------------------------------------------------------- icons

const PATHS = {
  store: "M4 9l1.5-4.5h13L20 9M4 9v10h16V9M4 9h16M9 19v-5h6v5",
  briefcase: "M4 8h16v11H4zM9 8V6a1 1 0 011-1h4a1 1 0 011 1v2M4 13h16",
  users: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-3 2.7-5 6-5s6 2 6 5M16 5.5a3 3 0 010 5.5M18 14c2 .6 3 2.3 3 5",
  sprout: "M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 12c0-3 2.5-5 7-5 0 3.5-2.5 5-7 5z",
  coins: "M12 4c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3zM5 7v5c0 1.7 3 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3 3 7 3s7-1.3 7-3v-5",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6",
  build: "M4 20h16M6 20V10l6-5 6 5v10M10 20v-5h4v5",
  trend: "M4 17l5-5 4 4 7-7M15 9h5v5",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  code: "M9 8l-4 4 4 4M15 8l4 4-4 4",
  chat: "M5 5h14v10H9l-4 4z",
  phone: "M6 3h3l1.5 5-2 1.5a11 11 0 006 6l1.5-2 5 1.5v3a2 2 0 01-2 2A17 17 0 014 5a2 2 0 012-2z",
  tag: "M3 12V4h8l9 9-8 8zM7.5 7.5h.01",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  question: "M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.5M12 17h.01",
  moon: "M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  check: "M5 12.5l4.2 4.2L19 7",
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
};
const Icon = ({ name, className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`flex-none ${className}`}>
    <path d={PATHS[name]} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ---------------------------------------------------------------- questions

const QUESTIONS = {
  intent: {
    title: "Tu veux créer des sites", tail: "pour…",
    options: [
      { id: "sell", icon: "store", label: "Les vendre à des commerces", hint: "Trouver des clients près de chez toi" },
      { id: "own", icon: "briefcase", label: "Ma propre entreprise", hint: "Un beau site pour ton activité" },
      { id: "clients", icon: "users", label: "Mes clients", hint: "Je fais déjà des sites, je veux aller plus vite" },
    ],
  },
  goal: {
    title: "Ton objectif", tail: "avec tes sites ?",
    options: [
      { id: "first", icon: "sprout", label: "Lancer un premier business", hint: "Partir de zéro, à ton rythme" },
      { id: "extra", icon: "coins", label: "Un revenu en plus", hint: "À côté de ton job ou de tes études" },
      { id: "living", icon: "target", label: "En vivre", hint: "En faire ton activité principale" },
    ],
  },
  level: {
    title: "Où en es-tu", tail: "aujourd'hui ?",
    options: [
      { id: "never", icon: "spark", label: "Jamais créé ni vendu de site", hint: "Tout part de zéro, c'est très bien" },
      { id: "built", icon: "build", label: "J'en ai déjà créé", hint: "Mais jamais vendu" },
      { id: "selling", icon: "trend", label: "J'en vends déjà", hint: "Je veux en vendre plus" },
    ],
  },
  blocker: {
    title: "Qu'est-ce qui te bloque", tail: "le plus ?",
    options: [
      { id: "find", icon: "search", label: "Trouver des commerces", hint: "On te liste ceux qui n'ont pas de site" },
      { id: "tech", icon: "code", label: "La technique", hint: "Le site se crée en un clic, sans coder" },
      { id: "words", icon: "chat", label: "Quoi leur dire", hint: "L'email et le script sont déjà écrits" },
      { id: "call", icon: "phone", label: "La peur d'appeler", hint: "Le script te guide phrase par phrase" },
      { id: "price", icon: "tag", label: "Le prix à annoncer", hint: "Un prix estimé pour chaque métier" },
    ],
  },
  contact: {
    title: "Comment veux-tu contacter", tail: "tes clients ?", multi: true,
    options: [
      { id: "email", icon: "mail", label: "Par email" },
      { id: "phone", icon: "phone", label: "Par téléphone" },
      { id: "visit", icon: "pin", label: "En passant les voir" },
      { id: "unsure", icon: "question", label: "Je ne sais pas encore" },
    ],
  },
  time: {
    title: "Combien de temps", tail: "par semaine ?",
    options: [
      { id: "lt3", icon: "moon", label: "Moins de 3 h", hint: "Quelques créneaux dans la semaine" },
      { id: "mid", icon: "clock", label: "3 à 10 h", hint: "Un vrai projet à côté" },
      { id: "gt10", icon: "bolt", label: "Plus de 10 h", hint: "Tu veux avancer vite" },
    ],
  },
};
const TIME_LABEL = { lt3: "moins de 3 h", mid: "3 à 10 h", gt10: "plus de 10 h" };

// ---------------------------------------------------------------- examples (fictional)

const EXAMPLES = {
  restaurant: ["La Table du Marché", "Chez Léonie", "Le Comptoir des Halles"],
  fastfood: ["Snack du Parc", "Wrap & Co", "Le Kiosque Gourmand"],
  cafe: ["Le Petit Zinc", "Café des Arcades", "Bar du Quai"],
  bakery: ["Au Pain Doré", "Maison Fournil", "La Mie d'Antan"],
  food: ["L'Épicerie du Coin", "Fromagerie Lucien", "Boucherie des Tilleuls"],
  caterer: ["Saveurs à Domicile", "Traiteur Marceau", "Les Buffets d'Anna"],
  hairdresser: ["L'Atelier Mèches", "Barbier du Centre", "Salon Coupe & Style"],
  beauty: ["Institut Belle Peau", "Spa Cocon", "L'Écrin Beauté"],
  florist: ["Fleurs de Saison", "L'Atelier Floral", "Au Brin de Lilas"],
  fashion: ["Boutique Lin & Laine", "Maison Odette", "Le Dressing"],
  trades: ["Martin Plomberie", "Électricité Roux", "Menuiserie Dubois"],
  garage: ["Garage du Pont", "Auto Service Lambert", "Carrosserie des Lilas"],
  hotel: ["Hôtel des Voyageurs", "Gîte du Moulin", "Le Relais Fleuri"],
  fitness: ["Club Énergie", "Studio Move", "La Salle du Canal"],
  health: ["Cabinet Kiné Moreau", "Ostéo Bernard", "Cabinet des Écoles"],
  optician: ["Optique Lumière", "Lunettes & Vous", "Optique du Marché"],
  realestate: ["Immo Horizon", "Agence des Quais", "Maison & Clés"],
  legal: ["Cabinet Durand", "Étude Lefèvre", "Compta Conseil Petit"],
  photo: ["Studio Lumen", "Atelier Photo Claire", "Regard Photo"],
  driving: ["Auto-École du Centre", "Permis Express", "Conduite Plus"],
};
const examplesFor = (trade) => EXAMPLES[trade] || EXAMPLES.hairdresser;
const EXAMPLE_DETAILS = [
  { where: "Centre-ville", found: "Téléphone trouvé", social: false },
  { where: "Quartier gare", found: "Page Instagram seulement", social: true },
  { where: "Rue commerçante", found: "Téléphone et email trouvés", social: false },
];

// ---------------------------------------------------------------- the week plan

const TASK_COLORS = { find: "#FF8A9A", create: "#C77DFF", reach: "#8E9BFF", follow: "#7DD3FC", pitch: "#FDE68A" };
const WEEK = [
  ["L", "Lundi"], ["M", "Mardi"], ["M", "Mercredi"], ["J", "Jeudi"], ["V", "Vendredi"], ["S", "Samedi"], ["D", "Dimanche"],
];
const PLANS = {
  lt3: [[["find", 10], ["create", 20]], [["reach", 20]], [], [["follow", 25]], [["pitch", 30]], [], []],
  mid: [[["find", 30], ["create", 60]], [["reach", 45]], [["create", 60]], [["follow", 30], ["reach", 30]], [["pitch", 60]], [["find", 30]], []],
  gt10: [[["find", 45], ["create", 90]], [["reach", 60], ["follow", 30]], [["create", 90]], [["reach", 60], ["pitch", 45]], [["pitch", 60], ["follow", 30]], [["create", 60], ["find", 30]], []],
};
function reachLabel(contact = []) {
  if (contact.includes("email")) return "Envoyer les emails";
  if (contact.includes("phone")) return "Appeler les commerces";
  if (contact.includes("visit")) return "Passer les voir";
  return "Envoyer les emails";
}
function buildPlan(time, contact) {
  const labels = { find: "Trouver des commerces", create: "Créer un site", reach: reachLabel(contact), follow: "Relancer", pitch: "Présenter le site" };
  return (PLANS[time] || PLANS.lt3).map((tasks, i) => ({
    key: WEEK[i][0], name: WEEK[i][1],
    tasks: tasks.map(([id, min]) => ({ id, min, label: labels[id], color: TASK_COLORS[id] })),
    total: tasks.reduce((s, [, m]) => s + m, 0),
  }));
}
const duration = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`);

// ---------------------------------------------------------------- state

const readParams = () => {
  try { return new URLSearchParams(window.location.search); } catch { return new URLSearchParams(); }
};
const validTrade = (id) => SAAS_TRADES.some((t) => t.id === id);

function loadState() {
  let saved = {};
  try { saved = JSON.parse(window.localStorage.getItem(STORE_KEY) || "{}") || {}; } catch { saved = {}; }
  const q = readParams();
  const answers = { ...DEFAULTS, ...(saved.answers && typeof saved.answers === "object" ? saved.answers : {}) };
  if (!Array.isArray(answers.contact)) answers.contact = [];
  if (!validTrade(answers.trade)) answers.trade = DEFAULTS.trade;
  const qTrade = q.get("trade");
  const qCity = (q.get("city") || "").trim().slice(0, 60);
  // A link's ?trade= / ?city= win once; after that, what was typed here wins.
  const seen = saved.seen && typeof saved.seen === "object" ? saved.seen : {};
  if (validTrade(qTrade) && qTrade !== seen.trade) answers.trade = qTrade;
  if (qCity && qCity !== seen.city) answers.city = qCity;
  const qPlan = q.get("plan");
  const plan = PAID_PLANS.includes(qPlan) ? qPlan : PAID_PLANS.includes(saved.plan) ? saved.plan : "";
  const screen = Number.isInteger(saved.screen) ? Math.min(Math.max(saved.screen, 0), SCREENS.length - 1) : 0;
  return { answers, plan, screen, seen: { trade: qTrade || seen.trade || "", city: qCity || seen.city || "" } };
}
const saveState = (s) => {
  try { window.localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch { /* private mode */ }
};
const clearState = () => {
  try { window.localStorage.removeItem(STORE_KEY); } catch { /* private mode */ }
};

function destination(answers, plan) {
  if (plan) return `/app/abonnement?plan=${plan}`;
  return `/app/explorer?trade=${encodeURIComponent(answers.trade)}&city=${encodeURIComponent(answers.city || DEFAULTS.city)}`;
}

// ---------------------------------------------------------------- pieces

function Progress({ step }) {
  return (
    <div className="flex items-center gap-3" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step} aria-label={`Étape ${step} sur ${TOTAL}`}>
      <div className="grid flex-1 grid-cols-7 gap-1.5">
        {Array.from({ length: TOTAL }, (_, i) => (
          <span key={i} className="relative h-1.5 overflow-hidden rounded-full bg-white/[0.09]">
            <motion.span className={`absolute inset-0 origin-left rounded-full ${GRADIENT}`} initial={false} animate={{ scaleX: i < step ? 1 : 0 }} transition={{ duration: 0.45, ease: EASE }} />
          </span>
        ))}
      </div>
      <span className="w-9 flex-none text-right text-[12px] font-semibold tabular-nums text-white/55">{step}/{TOTAL}</span>
    </div>
  );
}

function Heading({ title, tail, lede, headingRef }) {
  return (
    <div className="text-center">
      <h1 ref={headingRef} tabIndex={-1} className="mx-auto max-w-[620px] text-[clamp(1.85rem,6.4vw,3rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-white outline-none">
        {title}{tail && <> <span className="text-white/40">{tail}</span></>}
      </h1>
      {lede && <p className="mx-auto mt-3 max-w-[460px] text-[14px] leading-6 text-white/55 sm:text-[15px]">{lede}</p>}
    </div>
  );
}

function AnswerCard({ option, selected, multi, onClick, index }) {
  return (
    <motion.button
      type="button" onClick={onClick} aria-pressed={selected}
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: dl(0.05 + index * 0.05), ease: EASE }}
      whileTap={{ scale: 0.985 }}
      className={`group flex min-h-[72px] w-full items-center gap-4 rounded-[22px] px-4 py-3.5 text-left transition duration-200 sm:px-5 ${selected
        ? "bg-white/[0.06] shadow-[inset_0_0_0_1.5px_#C77DFF,0_18px_50px_-24px_rgba(194,91,245,0.8)]"
        : "bg-[#0c0c0e] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] hover:bg-[#111114] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"}`}
    >
      <span className={`grid h-11 w-11 flex-none place-items-center rounded-2xl transition ${selected ? `${GRADIENT} text-white` : "bg-white/[0.06] text-white/75 group-hover:text-white"}`}>
        <Icon name={option.icon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-5 tracking-[-0.01em] text-white sm:text-[16px]">{option.label}</span>
        {option.hint && <span className="mt-0.5 block text-[13px] leading-5 text-white/50">{option.hint}</span>}
      </span>
      {multi ? (
        <span className={`grid h-6 w-6 flex-none place-items-center rounded-full transition ${selected ? "bg-white text-black" : "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.25)]"}`}>
          {selected && <Icon name="check" className="h-4 w-4" />}
        </span>
      ) : (
        <Icon name="arrow" className={`h-4 w-4 transition ${selected ? "text-white" : "text-white/30 group-hover:translate-x-0.5 group-hover:text-white/70"}`} />
      )}
    </motion.button>
  );
}

function Question({ id, answers, picked, onPick, headingRef }) {
  const q = QUESTIONS[id];
  const value = answers[id];
  return (
    <div>
      <Heading title={q.title} tail={q.tail} lede={q.multi ? "Plusieurs choix possibles." : null} headingRef={headingRef} />
      <div className="mx-auto mt-8 grid max-w-[560px] gap-3">
        {q.options.map((o, i) => {
          const selected = q.multi ? (value || []).includes(o.id) : (picked ?? value) === o.id;
          return <AnswerCard key={o.id} option={o} index={i} multi={q.multi} selected={selected} onClick={() => onPick(id, o.id)} />;
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- "Comment ça se passe"

function MiniCard({ index, title, text, children }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: dl(0.1 + index * 0.14), ease: EASE }}>
      <Card className="flex h-full flex-col overflow-hidden">
        <div aria-hidden="true" className="relative h-[150px] overflow-hidden bg-[#08080a] p-3">{children}</div>
        <div className="p-4 sm:p-5">
          <p className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-white">
            <span className={`grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold text-white ${GRADIENT}`}>{index + 1}</span>{title}
          </p>
          <p className="mt-1.5 text-[13px] leading-5 text-white/55">{text}</p>
        </div>
      </Card>
    </motion.div>
  );
}

function MiniBrowser({ name, reduce }) {
  const slug = name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const pop = (d) => ({ initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay: dl(d), ease: EASE } });
  return (
    <div className="h-full overflow-hidden rounded-xl bg-[#0f0f12] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
      <div className="flex items-center gap-1.5 border-b border-white/[0.06] px-2.5 py-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-white/20" /><span className="h-1.5 w-1.5 rounded-full bg-white/20" /><span className="h-1.5 w-1.5 rounded-full bg-white/20" />
        <span className="ml-1.5 truncate rounded-full bg-white/[0.05] px-2 py-0.5 text-[12px] leading-4 text-white/45">movento.dev/s/{slug}</span>
      </div>
      <div className="relative p-2.5">
        <motion.div {...pop(0.35)} className="relative overflow-hidden rounded-lg bg-[linear-gradient(135deg,#2a1530,#141633)] p-2.5">
          {!reduce && <motion.span className="absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent" animate={{ x: ["0%", "420%"] }} transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" }} />}
          <p className="truncate text-[12px] font-semibold leading-4 text-white">{name}</p>
          <span className="mt-1 block h-1.5 w-3/4 rounded-full bg-white/25" />
          <span className="mt-2 inline-block h-4 w-14 rounded-full bg-white" />
        </motion.div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => <motion.span key={i} {...pop(0.6 + i * 0.12)} className="h-7 rounded-md bg-white/[0.06]" />)}
        </div>
      </div>
    </div>
  );
}

function MiniEmail({ name, reduce }) {
  const line = (w, d) => (
    <motion.span className="block h-1.5 origin-left rounded-full bg-white/20" style={{ width: w }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.5, delay: dl(d), ease: EASE }} />
  );
  return (
    <div className="h-full rounded-xl bg-[#0f0f12] p-2.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
      <p className="truncate text-[12px] leading-4 text-white/45">Objet : <span className="text-white/85">un site pour {name} ?</span></p>
      <div className="mt-2.5 flex flex-col gap-1.5">
        {line("92%", 0.4)}{line("80%", 0.55)}{line("86%", 0.7)}{line("54%", 0.85)}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-[12px] leading-4 text-white/45">Prêt à envoyer</span>
        <motion.span
          className={`inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold text-white ${GRADIENT}`}
          initial={{ opacity: 0, scale: 0.9 }} animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: [1, 1.06, 1] }}
          transition={reduce ? { delay: 0 } : { opacity: { delay: 1, duration: 0.3 }, scale: { delay: 1, duration: 1.4, repeat: Infinity, repeatDelay: 1.2 } }}
        >Envoyer</motion.span>
      </div>
    </div>
  );
}

function MiniScript() {
  const bubbles = [
    { me: true, text: "Bonjour, j'ai préparé un site pour vous." },
    { me: false, text: "Ah ? Montrez-moi." },
    { me: true, text: "Je vous envoie le lien." },
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-1.5 rounded-xl bg-[#0f0f12] p-2.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
      {bubbles.map((b, i) => (
        <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: dl(0.4 + i * 0.35), ease: EASE }}
          className={`max-w-[88%] rounded-2xl px-2.5 py-1 text-[12px] leading-4 ${b.me ? "self-end bg-white text-black" : "self-start bg-white/[0.08] text-white/80"}`}>
          {b.text}
        </motion.p>
      ))}
    </div>
  );
}

function HowItWorks({ answers, headingRef }) {
  const reduce = useReducedMotion();
  const name = examplesFor(answers.trade)[0];
  return (
    <div>
      <Heading title="Comment ça se passe" tail="en trois temps." lede="Tu choisis un commerce sans site. Le reste est préparé pour toi." headingRef={headingRef} />
      <div className="mx-auto mt-8 grid max-w-[880px] gap-3 sm:grid-cols-3 sm:gap-4">
        <MiniCard index={0} title="Le site du commerce" text="Créé en un clic depuis un modèle pensé pour son métier. Tu l'ajustes, tu as un lien à montrer.">
          <MiniBrowser name={name} reduce={reduce} />
        </MiniCard>
        <MiniCard index={1} title="L'email déjà écrit" text="Personnalisé avec le nom du commerce, sa ville et le lien de son site.">
          <MiniEmail name={name} reduce={reduce} />
        </MiniCard>
        <MiniCard index={2} title="Le script d'appel" text="Quoi dire, dans quel ordre, et quoi répondre aux objections.">
          <MiniScript />
        </MiniCard>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- mini demo

function Demo({ answers, set, headingRef }) {
  const [loading, setLoading] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return undefined; }
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(t);
  }, [answers.trade, answers.city]);
  const city = (answers.city || "").trim() || "ta ville";
  const names = examplesFor(answers.trade);
  const price = euroRange(priceRange(answers.trade));

  return (
    <div>
      <Heading title="Voilà ce que tu verras" tail="dans ta ville." lede="Un métier, une ville : le studio te montre les commerces qui n'ont pas de site." headingRef={headingRef} />
      <div className="mx-auto mt-8 max-w-[600px]">
        <Card className="p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <Label>Ville</Label>
              <Input value={answers.city} maxLength={60} onChange={(e) => set({ city: e.target.value })} placeholder="Lyon" autoComplete="address-level2" className="h-12 text-[16px] sm:text-[14px]" />
            </label>
            <label className="block">
              <Label>Métier</Label>
              <Select value={answers.trade} onChange={(e) => set({ trade: e.target.value })} className="h-12 text-[16px] sm:text-[14px]">
                {SAAS_TRADES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </Select>
            </label>
          </div>
        </Card>

        <div className="mt-4 flex items-center justify-between gap-3 px-1">
          <p className="min-w-0 truncate text-[13px] text-white/55">{tradeLabel(answers.trade)} · {city}</p>
          <Badge tone="amber">Exemple</Badge>
        </div>

        <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-2.5" aria-live="polite" aria-busy={loading}>
          {names.map((n, i) => (
            <Card key={i} className="flex items-center gap-3 p-3.5 sm:p-4">
              {loading ? (
                <>
                  <span className="h-10 w-10 flex-none animate-pulse rounded-xl bg-white/[0.06]" />
                  <span className="flex-1"><span className="block h-3 w-2/3 animate-pulse rounded-full bg-white/[0.08]" /><span className="mt-2 block h-2.5 w-1/3 animate-pulse rounded-full bg-white/[0.06]" /></span>
                </>
              ) : (
                <motion.div className="flex min-w-0 flex-1 items-center gap-3" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: dl(i * 0.07), ease: EASE }}>
                  <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-white/[0.06] text-[13px] font-bold text-white/80">{n.replace(/^(L'|Le |La |Les |Au |Chez )/, "").slice(0, 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-white">{n}</span>
                    <span className="block truncate text-[12px] leading-5 text-white/50">{EXAMPLE_DETAILS[i].where}, {city} · {EXAMPLE_DETAILS[i].found}</span>
                  </span>
                  <span className="flex flex-none flex-col items-end gap-1">
                    <Badge tone={EXAMPLE_DETAILS[i].social ? "violet" : "red"}>Pas de site</Badge>
                    <span className="hidden text-[12px] text-white/45 sm:block">{price}</span>
                  </span>
                </motion.div>
              )}
            </Card>
          ))}
        </div>
        <p className="mt-3 px-1 text-[12px] leading-5 text-white/45">
          Commerces fictifs, pour te montrer le format. Avec ton compte, la recherche porte sur de vrais commerces (données OpenStreetMap), avec un prix de vente estimé : {price} pour ce métier.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the plan

function WeekPlan({ answers, headingRef }) {
  const days = useMemo(() => buildPlan(answers.time, answers.contact), [answers.time, answers.contact]);
  const total = days.reduce((s, d) => s + d.total, 0);
  const max = Math.max(...days.map((d) => d.total), 1);
  return (
    <div>
      <Heading title="Ton plan" tail="pour la semaine." lede={`Une organisation suggérée pour ${TIME_LABEL[answers.time] || "ton temps"} par semaine. Tu l'adaptes à ton rythme.`} headingRef={headingRef} />
      <Card className="mx-auto mt-8 max-w-[600px] p-4 sm:p-6">
        <div className="grid grid-cols-7 items-end gap-1.5" aria-hidden="true">
          {days.map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <div className="flex h-16 w-full items-end justify-center">
                <motion.span className={`w-full max-w-[34px] origin-bottom rounded-lg ${d.total ? GRADIENT : "bg-white/[0.06]"}`}
                  style={{ height: d.total ? `${Math.max(14, (d.total / max) * 100)}%` : "6px" }}
                  initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.5, delay: dl(0.15 + i * 0.05), ease: EASE }} />
              </div>
              <span className={`text-[12px] font-semibold ${d.total ? "text-white" : "text-white/35"}`}>{d.key}</span>
            </div>
          ))}
        </div>

        <ul className="mt-5 divide-y divide-white/[0.06]">
          {days.map((d, i) => (
            <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: dl(0.25 + i * 0.05), ease: EASE }} className="flex items-start gap-3 py-2.5">
              <span className="w-[74px] flex-none pt-0.5 text-[13px] font-semibold text-white/80">{d.name}</span>
              <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {d.tasks.length ? d.tasks.map((t, j) => (
                  <span key={j} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-2.5 py-1 text-[12px] leading-4 text-white/80">
                    <span className="h-1.5 w-1.5 flex-none rounded-full" style={{ background: t.color }} />{t.label}<span className="text-white/45">{duration(t.min)}</span>
                  </span>
                )) : <span className="pt-0.5 text-[12px] text-white/35">Repos</span>}
              </span>
            </motion.li>
          ))}
        </ul>

        <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3">
          <span className="text-[13px] text-white/60">Total de la semaine</span>
          <span className={`text-[18px] font-semibold tracking-[-0.03em] ${GRADIENT_TEXT}`}>{duration(total)}</span>
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- potential

function Potential({ answers, set, headingRef }) {
  const [lo, hi] = priceRange(answers.trade);
  const price = Math.round((lo + hi) / 2 / 10) * 10;
  const target = Number(answers.target) || DEFAULTS.target;
  const sales = Math.max(1, Math.ceil(target / price));
  const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);
  return (
    <div>
      <Heading title="Ton potentiel" tail="chaque mois." lede="Choisis un objectif. On te montre combien de sites il faudrait vendre pour l'atteindre." headingRef={headingRef} />
      <Card className="mx-auto mt-8 max-w-[560px] p-5 sm:p-7">
        <label className="block">
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-[13px] font-medium text-white/55">Ton objectif</span>
            <span className="text-[22px] font-semibold tracking-[-0.03em] text-white tabular-nums">{fmt(target)} €<span className="text-[13px] font-medium text-white/45"> / mois</span></span>
          </span>
          <input type="range" min={500} max={5000} step={100} value={target} onChange={(e) => set({ target: Number(e.target.value) })}
            aria-valuetext={`${fmt(target)} euros par mois`}
            className="mt-3 h-10 w-full cursor-pointer accent-[#C25BF5]" />
          <span className="flex justify-between text-[12px] text-white/40"><span>500 €</span><span>5 000 €</span></span>
        </label>

        <div className="mt-6 rounded-2xl bg-white/[0.04] p-4 text-center sm:p-5">
          <p className="text-[14px] text-white/60">soit</p>
          <p className="mt-1 text-[clamp(2.4rem,10vw,3.4rem)] font-semibold leading-none tracking-[-0.05em]">
            <span className={GRADIENT_TEXT}>{sales}</span> <span className="text-[0.45em] tracking-[-0.03em] text-white">{sales > 1 ? "ventes" : "vente"}</span>
          </p>
          <p className="mt-2 text-[14px] text-white/60">à ~{fmt(price)} € le site de {tradeLabel(answers.trade).toLowerCase()}</p>
          <div className="mx-auto mt-4 flex max-w-[320px] flex-wrap justify-center gap-1.5" aria-hidden="true">
            {Array.from({ length: Math.min(sales, 12) }, (_, i) => (
              <motion.span key={`${sales}-${i}`} className={`h-2.5 w-2.5 rounded-full ${GRADIENT}`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.25, delay: dl(i * 0.03) }} />
            ))}
            {sales > 12 && <span className="text-[12px] leading-3 text-white/45">+{sales - 12}</span>}
          </div>
        </div>
        <p className="mt-4 text-[12px] leading-5 text-white/45">
          Exemple de calcul, pas une promesse de revenu : le prix moyen ({euroRange([lo, hi])}) est une estimation pour ce métier, et ce que tu vends dépend de toi et de tes clients.
        </p>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- sign-up

function Signup({ answers, plan, me, headingRef }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [taken, setTaken] = useState("");
  const dest = destination(answers, plan);
  const planName = plan ? SAAS_PLANS[plan].name : "";

  async function finish() {
    try { await saas("onboarding-save", { answers: { ...answers, plan: plan || null } }); } catch { /* the account exists, answers are a bonus */ }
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
    `${tradeLabel(answers.trade)} · ${(answers.city || "").trim() || DEFAULTS.city}`,
    answers.time && `${TIME_LABEL[answers.time]} / semaine`,
    `Objectif ${new Intl.NumberFormat("fr-FR").format(Number(answers.target) || DEFAULTS.target)} € / mois`,
  ].filter(Boolean);

  return (
    <div>
      <Heading title="Crée ton compte" tail="pour garder ton plan." lede={plan ? `Ensuite, tu actives l'offre ${planName}.` : "Gratuit, sans carte bancaire. Tu lances ta première vraie recherche juste après."} headingRef={headingRef} />
      <div className="mx-auto mt-8 max-w-[420px]">
        <div className="mb-4 flex flex-wrap justify-center gap-1.5">
          {recap.map((r) => <span key={r} className="rounded-full bg-white/[0.06] px-3 py-1.5 text-[12px] text-white/70">{r}</span>)}
        </div>

        {me ? (
          <Card className="p-5 sm:p-7">
            <p className="text-[14px] leading-6 text-white/65">Tu es déjà connecté avec <span className="break-all font-semibold text-white">{me}</span>.</p>
            <Button type="button" size="lg" variant="accent" className="mt-5 w-full" disabled={busy} onClick={continueSignedIn}>
              {busy && <Spinner />}Continuer avec ce compte
            </Button>
          </Card>
        ) : (
          <Card className="p-5 sm:p-7">
            <form onSubmit={submit} noValidate className="flex flex-col gap-4">
              <EmailField value={email} onChange={setEmail} required />
              <PasswordField value={password} onChange={setPassword} autoComplete="new-password" hint={`${PASSWORD_MIN} caractères minimum`} required minLength={PASSWORD_MIN} />
              <ErrorNote>{error}</ErrorNote>
              {taken && (
                <p className="rounded-xl bg-amber-400/[0.07] px-4 py-3 text-[13px] leading-5 text-amber-100 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.25)]">
                  Cet email a déjà un compte.{" "}
                  <a href={loginHref(taken)} className="font-semibold text-white underline underline-offset-4">Connecte-toi</a> pour retrouver ton studio.
                </p>
              )}
              <Button type="submit" size="lg" variant="accent" disabled={busy} className="mt-1 w-full">
                {busy && <Spinner />}Créer mon compte
              </Button>
            </form>
          </Card>
        )}

        <p className="mt-5 text-center text-[14px] text-white/55">
          Déjà un compte ?{" "}
          <a href={loginHref(email.trim())} className="inline-flex min-h-[40px] items-center font-semibold text-white underline-offset-4 hover:underline">Connexion</a>
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- page

const variants = {
  enter: (dir) => ({ opacity: 0, x: dir * 28 }),
  center: { opacity: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, x: dir * -28 }),
};

export default function Onboarding() {
  const [state, setState] = useState(loadState);
  const [dir, setDir] = useState(1);
  const [picked, setPicked] = useState(null);
  const [me, setMe] = useState("");
  const headingRef = useRef(null);
  const moved = useRef(false);
  const timer = useRef(null);

  const { answers, plan, screen } = state;
  const id = SCREENS[screen];

  useEffect(() => { saveState(state); }, [state]);
  useEffect(() => {
    document.title = "Commencer · movento.dev";
    let live = true;
    auth("me").then((d) => { if (live && d?.email) setMe(d.email); }).catch(() => {});
    return () => { live = false; clearTimeout(timer.current); };
  }, []);
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    const t = setTimeout(() => headingRef.current?.focus({ preventScroll: true }), 60);
    return () => clearTimeout(t);
  }, [screen]);

  const set = (patch) => setState((s) => ({ ...s, answers: { ...s.answers, ...patch } }));
  const go = (delta) => {
    clearTimeout(timer.current);
    moved.current = true;
    setPicked(null);
    setDir(delta);
    setState((s) => ({ ...s, screen: Math.min(Math.max(s.screen + delta, 0), SCREENS.length - 1) }));
  };

  function pick(qid, value) {
    if (QUESTIONS[qid].multi) {
      const cur = answers.contact || [];
      let next;
      if (value === "unsure") next = cur.includes("unsure") ? [] : ["unsure"];
      else next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur.filter((v) => v !== "unsure"), value];
      set({ contact: next });
      return;
    }
    if (picked) return;
    set({ [qid]: value });
    setPicked(value);
    timer.current = setTimeout(() => go(1), 260);
  }

  const isQuestion = !!QUESTIONS[id];
  const canContinue = id === "contact" ? (answers.contact || []).length > 0 : isQuestion ? !!answers[id] : id !== "signup";
  const showContinue = id !== "signup" && (!isQuestion || QUESTIONS[id].multi || !!answers[id]);

  let body;
  if (isQuestion) body = <Question id={id} answers={answers} picked={picked} onPick={pick} headingRef={headingRef} />;
  else if (id === "how") body = <HowItWorks answers={answers} headingRef={headingRef} />;
  else if (id === "demo") body = <Demo answers={answers} set={set} headingRef={headingRef} />;
  else if (id === "plan") body = <WeekPlan answers={answers} headingRef={headingRef} />;
  else if (id === "potential") body = <Potential answers={answers} set={set} headingRef={headingRef} />;
  else body = <Signup answers={answers} plan={plan} me={me} headingRef={headingRef} />;

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-black font-sans text-white antialiased">
        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(194,91,245,0.12),transparent_70%)]" />

        <header className="relative z-10 mx-auto w-full max-w-[1100px] px-4 pt-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <Logo />
            <a href="/connexion" className="inline-flex min-h-[40px] items-center rounded-full px-3 text-[13px] font-semibold text-white/60 transition hover:text-white">Connexion</a>
          </div>
          <div className="mx-auto mt-3 max-w-[560px]"><Progress step={STEP_OF[id]} /></div>
        </header>

        <main className="relative z-10 flex flex-1 flex-col px-4 pb-8 pt-8 sm:px-6 sm:pt-12">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.section key={id} custom={dir} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.32, ease: EASE }} className="my-auto w-full">
              {body}
            </motion.section>
          </AnimatePresence>
        </main>

        <footer className="sticky bottom-0 z-20 border-t border-white/[0.06] bg-black/85 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3">
            {screen > 0 ? (
              <Button type="button" variant="ghost" onClick={() => go(-1)} className="h-11">
                <Icon name="back" className="h-4 w-4" />Retour
              </Button>
            ) : <span />}
            {showContinue && (
              <Button type="button" variant={id === "potential" ? "accent" : "primary"} disabled={!canContinue} onClick={() => go(1)} className="h-11">
                Continuer<Icon name="arrow" className="h-4 w-4" />
              </Button>
            )}
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
