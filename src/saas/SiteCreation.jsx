// /app/creation/<siteId>: choose a Studio prompt, generate the business site,
// then edit it through chat. The canvas and chat share the full screen on
// desktop; on phones the assistant opens as a sheet. New free-plan sites show
// the creation sequence and a plan choice before their result is revealed.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MoventoLogo } from "../brand.jsx";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FREE_LOCKED_MESSAGE, tradeLabel } from "../../shared/saas-config.js";
import { designsForTrade } from "../../shared/studio-designs.js";
import { STUDIO_PROMPT_CATALOG } from "../../shared/studio-prompt-catalog.js";
import { saas } from "./api.js";
import { copyText, Icon, useApp } from "./AppShell.jsx";
import { analyzeFill, analyzeHtml } from "./creation/analyze.js";
import { forgetGeneration, generationJob, startGeneration, streamSaas, subscribe } from "./creation/stream.js";
import Ring, { Media, designName } from "./creation/Ring.jsx";
import CodeWindow from "./creation/CodeWindow.jsx";
import SitePreview from "./creation/SitePreview.jsx";
import { AssistantHead, Composer, FontsCard, LockedComposer, PaletteCard, StatusLine, StructureCard, StyleCard, UserBubble } from "./creation/Chat.jsx";
import "./creation/creation.css";

const MAX_GENERATIONS = 3;
const STATUS = [
  "Movento lit la fiche du commerce…",
  "Movento prépare le prompt…",
  "Movento rédige les textes…",
  "Movento assemble les sections…",
  "Movento finalise le site…",
];

const EMPTY = analyzeHtml("");

function PromptThumbnail({ design, scrollRef }) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setNear(true);
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true);
        setVisible(true);
      } else {
        setVisible(false);
      }
    }, { root: scrollRef.current, rootMargin: "240px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [scrollRef]);

  return (
    <div ref={ref} className="relative aspect-[4/3] overflow-hidden bg-[linear-gradient(150deg,#271b2a,#1c1832_55%,#111827)]">
      {near && <Media src={design.preview} title={design.title} className="h-full w-full" playing={visible} />}
    </div>
  );
}

function PromptPicker({ trade, onPick }) {
  const [query, setQuery] = useState("");
  const allRef = useRef(null);
  const scrollRef = useRef(null);
  const suggestions = designsForTrade(trade);
  const needle = query.trim().toLowerCase();
  const suggestionsFiles = new Set(suggestions.map((design) => design.file));
  const shown = STUDIO_PROMPT_CATALOG.filter((design) => `${design.title} ${design.category} ${design.tags.join(" ")}`.toLowerCase().includes(needle) && (needle || !suggestionsFiles.has(design.file)));
  return (
    <div className="relative z-10 flex h-full flex-col overflow-hidden p-4 sm:p-7">
      <div className="mx-auto w-full max-w-5xl">
        <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-fuchsia-300">Movento Studio</p>
        <h2 className="mt-2 text-[clamp(1.7rem,4vw,2.7rem)] font-semibold tracking-[-0.05em] text-white">Choisis le prompt de ton site</h2>
        <p className="mt-1 text-[13px] leading-5 text-white/55">Movento adaptera ce design au commerce, puis tu pourras lui demander des modifications dans le chat.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un prompt" aria-label="Rechercher un prompt" className="min-h-10 min-w-0 flex-1 rounded-xl border border-white/15 bg-white/[0.05] px-3 text-[13px] text-white outline-none placeholder:text-white/40 focus:border-fuchsia-400" />
          <button type="button" onClick={() => allRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className={BTN.ghost}>Tous les prompts ({STUDIO_PROMPT_CATALOG.length})</button>
        </div>
      </div>
      <div ref={scrollRef} className="mx-auto mt-4 w-full max-w-5xl min-h-0 flex-1 overflow-y-auto pb-5">
        {!needle && <>
          <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-white/60">Suggestions pour ce commerce</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {suggestions.map((design) => (
              <button key={design.file} type="button" onClick={() => onPick(design.file)} className="group overflow-hidden rounded-2xl bg-white/[0.06] text-left shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition hover:-translate-y-0.5 hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-fuchsia-400">
                <div className="relative aspect-[4/3] overflow-hidden"><Media src={design.preview} title={design.title} className="h-full w-full" playing /></div>
                <div className="p-3"><span className="line-clamp-2 text-[13px] font-semibold leading-5 text-white">{design.title}</span><span className="mt-1 block text-[11px] text-white/45">{design.tags.slice(0, 2).join(" · ")}</span></div>
              </button>
            ))}
          </div>
        </>}
        <h3 ref={allRef} className="mb-3 mt-7 scroll-mt-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-white/60">{needle ? `${shown.length} résultat${shown.length > 1 ? "s" : ""}` : `Tous les prompts · ${STUDIO_PROMPT_CATALOG.length}`}</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((design) => <button key={design.file} type="button" onClick={() => onPick(design.file)} className="group overflow-hidden rounded-2xl bg-white/[0.06] text-left shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition hover:-translate-y-0.5 hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-fuchsia-400">
            <PromptThumbnail design={design} scrollRef={scrollRef} />
            <span className="block p-3"><span className="line-clamp-2 text-[13px] font-semibold leading-5 text-white">{design.title}</span>
            <span className="mt-1 block line-clamp-1 text-[11px] text-white/45">{design.category} · {design.tags.slice(0, 2).join(" · ")}</span></span>
          </button>)}
        </div>
      </div>
    </div>
  );
}

// Re-reads a fast-changing value at most every `ms`, always ending on the last.
function useThrottled(value, ms) {
  const [v, setV] = useState(value);
  const last = useRef(0);
  useEffect(() => {
    const wait = Math.max(0, ms - (Date.now() - last.current));
    const t = setTimeout(() => { last.current = Date.now(); setV(value); }, wait);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const sleepish = (ms, fn) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); };

// The assistant's monthly allowance, when the account says it.
function assistantLeft(me, fromChat) {
  if (Number.isFinite(fromChat)) return fromChat;
  const u = me?.usage || {};
  const p = me?.plan || {};
  for (const k of ["assistant", "chat"]) if (Number.isFinite(p[k]) && Number.isFinite(u[k])) return Math.max(0, p[k] - u[k]);
  if (Number.isFinite(me?.assistant?.left)) return me.assistant.left;
  return null;
}

function styleItems(a, business, final) {
  const out = [];
  const f = a.facts;
  if (f.palette) out.push({ key: "palette", label: a.texts ? "La palette du modèle, modifiable" : "Une palette propre au commerce" });
  if (f.fonts) out.push({ key: "fonts", label: a.fonts.length > 1 ? "Deux typographies assorties" : "Une typographie choisie" });
  if (f.name) out.push({ key: "name", label: `Des textes écrits pour ${business?.name || "ce commerce"}` });
  if (f.address && business?.city) out.push({ key: "city", label: `${business.city} mise en avant` });
  if (f.call) out.push({ key: "call", label: "L'appel en un clic" });
  if (f.reviews) out.push({ key: "reviews", label: "Les avis clients en valeur" });
  if (f.responsive && (final || a.styleClosed)) out.push({ key: "mobile", label: "Une mise en page pensée pour le mobile" });
  if (f.motion && (final || a.styleClosed || a.scriptClosed)) out.push({ key: "motion", label: "Des animations douces au défilement" });
  return out;
}

const btn = "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C77DFF] disabled:cursor-not-allowed disabled:opacity-45";
const BTN = {
  ghost: `${btn} bg-white/[0.05] text-white/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] hover:bg-white/[0.1] hover:text-white`,
  white: `${btn} bg-white text-black hover:bg-white/90`,
  accent: `${btn} bg-[linear-gradient(120deg,#FF6A7D,#C25BF5_50%,#7C8CFF)] text-white shadow-[0_14px_40px_-16px_rgba(194,91,245,0.95)] hover:brightness-110`,
};

// ---------------------------------------------------------------- canvas bits

function Backdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="mv-cr-glow left-[-12%] top-[-18%] h-[60%] w-[55%] bg-[#FF6A7D]" />
      <div className="mv-cr-glow bottom-[-25%] left-[22%] h-[65%] w-[60%] bg-[#C25BF5]" style={{ animationDelay: "-5s" }} />
      <div className="mv-cr-glow right-[-15%] top-[8%] h-[55%] w-[45%] bg-[#7C8CFF]" style={{ animationDelay: "-10s" }} />
      <div className="mv-cr-grid absolute inset-0" />
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_50%,transparent_40%,rgba(0,0,0,0.65))]" />
    </div>
  );
}

function Prelude({ text }) {
  return (
    <motion.div key="prelude" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}
      className="absolute inset-0 grid place-items-center">
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <div className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(194,91,245,0.45),transparent_70%)] blur-xl" />
          <img src="/logo.png?v=4" alt="" className="relative h-14 w-14 rounded-[16px] shadow-[0_0_0_1px_rgba(255,255,255,0.14)]" />
        </div>
        <p className="text-[13px] font-medium text-white/55">{text}</p>
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/15 border-t-fuchsia-300" aria-hidden="true" />
      </div>
    </motion.div>
  );
}

function CanvasNote({ title, text, children }) {
  return (
    <motion.div key="note" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
      className="absolute inset-0 grid place-items-center p-5">
      <div className="w-full max-w-[420px] rounded-[22px] bg-[#0c0c0f]/90 p-6 text-center shadow-[0_0_0_1px_rgba(255,255,255,0.1),0_40px_100px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        <p className="text-[18px] font-semibold tracking-[-0.03em] text-white">{title}</p>
        {text && <p className="mt-2 text-[13px] leading-5 text-white/55">{text}</p>}
        {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
      </div>
    </motion.div>
  );
}

function FreeBuildWindow({ name, city, design, progress, reduced }) {
  const lines = [
    '<!doctype html>',
    '<html lang="fr">',
    '  <head>',
    `    <title>${name}</title>`,
    '    <meta name="viewport" content="width=device-width">',
    '    <style>',
    '      :root { --surface: #0c0c12; --accent: #c25bf5; }',
    '      .hero { display: grid; min-height: 100vh; }',
    '      .content { max-width: 1280px; margin: auto; }',
    '    </style>',
    '  </head>',
    '  <body>',
    '    <header class="navigation">…</header>',
    `    <main aria-label="${name}">`,
    '      <section class="hero">…</section>',
    '      <section class="services">…</section>',
    '      <section class="contact">…</section>',
    '    </main>',
    '  </body>',
    '</html>',
  ];
  const shown = Math.max(9, Math.ceil((progress / 94) * lines.length));
  const stages = ["Lecture de la fiche du commerce", "Structure et direction artistique", "Écriture des sections", "Adaptation mobile", "Finalisation du site"];
  const stage = Math.min(stages.length - 1, Math.floor((progress + 10) / 20));
  return (
    <motion.div key="free-build" initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-2.5 flex flex-col overflow-hidden rounded-[18px] border border-white/10 bg-[#0b0b10]/95 shadow-[0_35px_100px_-25px_rgba(0,0,0,0.9)] sm:inset-5 lg:inset-7" role="region" aria-label="Création du site en cours">
      <div className="flex h-12 flex-none items-center gap-3 border-b border-white/[0.08] px-4">
        <div className="hidden gap-1.5 sm:flex" aria-hidden="true"><i className="h-2.5 w-2.5 rounded-full bg-[#ff6868]" /><i className="h-2.5 w-2.5 rounded-full bg-[#ffc260]" /><i className="h-2.5 w-2.5 rounded-full bg-[#58d69a]" /></div>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-white/55">movento-studio / {name}</span>
        <span className="flex items-center gap-1.5 text-[11px] text-emerald-300"><span className="mv-cr-live" /> En cours</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 font-mono text-[11px] leading-[1.7] sm:p-5 sm:text-[12px]">
        <p className="mb-4 text-white/35">// Aperçu de construction · le résultat complet sera disponible avec une formule</p>
        {design?.title && <p className="mb-3 text-fuchsia-200/75">// Design : {designName(design.title)}</p>}
        {city && <p className="mb-3 text-fuchsia-200/75">// Commerce à {city}</p>}
        {lines.slice(0, shown).map((line, i) => <p key={i} className={`${line.trim().startsWith("<") ? "text-[#a9b8ff]" : line.includes("--") || line.includes("{") ? "text-[#ffc2da]" : "text-white/65"} whitespace-pre-wrap break-words`}><span className="mr-4 inline-block w-5 select-none text-right text-white/20">{i + 1}</span>{line}{i === shown - 1 && <span className="mv-cr-caret" />}</p>)}
      </div>
      <div className="flex-none border-t border-white/[0.08] bg-black/30 px-4 py-4 sm:px-5">
        <div className="mb-2 flex items-center justify-between gap-3 text-[12px]"><span className="min-w-0 truncate font-medium text-white/75">{stages[stage]}…</span><span className="font-mono tabular-nums text-white/60">{progress} %</span></div>
        <div role="progressbar" aria-label="Avancement de la création" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[linear-gradient(90deg,#ff6a7d,#c25bf5_55%,#7c8cff)] transition-[width] duration-700" style={{ width: `${progress}%` }} /></div>
        <p className="mt-2 text-[11px] text-white/35">La progression est une estimation. Movento continue jusqu’à la fin de la génération.</p>
      </div>
    </motion.div>
  );
}

function LockedPreview({ name, design, teaser, onUnlock }) {
  const visual = teaser?.image || design?.preview;
  return (
    <motion.div key="locked" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 overflow-hidden">
      <div aria-hidden="true" className="absolute -inset-5 scale-105 blur-[8px] brightness-[0.8] saturate-[0.9]">
        {visual ? <Media src={visual} title={design?.title || name} className="h-full w-full" playing /> : <div className="h-full w-full bg-[linear-gradient(135deg,#402030,#241944,#10182c)]" />}
        <div className="absolute inset-x-7 top-8 flex items-center justify-between border-b border-white/60 pb-4 text-[16px] font-semibold text-white"><span>{name}</span><span className="text-[12px]">MENU &nbsp; ☰</span></div>
        {teaser?.headline && <p className="absolute left-7 right-7 top-[24%] max-w-2xl text-[clamp(2rem,7vw,5rem)] font-bold leading-[0.95] tracking-[-0.06em] text-white drop-shadow-lg">{teaser.headline}</p>}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.02),rgba(4,4,8,0.48))]" />
      <div className="relative z-10 flex h-full flex-col items-center justify-end px-5 pb-5 text-center lg:justify-center lg:pb-0">
        <div className="w-full max-w-[410px] rounded-[26px] border border-white/15 bg-[#09090d]/75 p-6 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-8">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-fuchsia-200"><Icon name="lock" className="h-5 w-5" /></div>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-fuchsia-200">Création terminée</p>
          <h2 className="mt-2 text-[clamp(1.45rem,4vw,2.1rem)] font-semibold leading-tight tracking-[-0.04em] text-white">Le site de {name} est prêt</h2>
          <p className="mt-3 text-[13px] leading-5 text-white/65">Découvre le résultat complet, puis adapte les textes et le design dans le chat Movento Studio.</p>
          <button type="button" onClick={onUnlock} className={`${BTN.accent} mt-6 w-full min-h-12`}>Voir le site et les formules <Icon name="arrow" className="h-4 w-4" /></button>
          <p className="mt-3 text-[11px] text-white/40">Aperçu flouté du site créé</p>
        </div>
      </div>
    </motion.div>
  );
}

function DeviceToggle({ device, setDevice }) {
  return (
    <div role="group" aria-label="Taille de l'aperçu" className="hidden rounded-full bg-white/[0.05] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] sm:inline-flex">
      {[["desktop", "Ordinateur", "M3 5h18v11H3zM8 20h8M12 16v4"], ["mobile", "Mobile", "M7 3h10v18H7zM11 18h2"]].map(([id, label, d]) => (
        <button key={id} type="button" onClick={() => setDevice(id)} aria-pressed={device === id} aria-label={label} title={label}
          className={`grid h-8 w-9 place-items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-[#C77DFF] ${device === id ? "bg-white text-black" : "text-white/55 hover:text-white"}`}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- the screen

export default function SiteCreation({ id }) {
  const app = useApp() || {};
  const { me, openPlans, refreshMe, signIn } = app;
  const reduced = !!useReducedMotion();

  const [loadError, setLoadError] = useState("");
  const [site, setSite] = useState(null);
  const [url, setUrl] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [mode, setMode] = useState("loading"); // loading | create | ready | waiting | spent
  const [gen, setGen] = useState(null); // the generation's state, see creation/stream.js
  const [phase, setPhase] = useState("intro"); // intro | prelude | ring | focus | code | site | error | note
  const [introDone, setIntroDone] = useState(false);
  const [html, setHtml] = useState("");
  const [rev, setRev] = useState(0);
  const [device, setDevice] = useState("desktop");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [undone, setUndone] = useState(false);
  const [chatLeft, setChatLeft] = useState(undefined);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState("");
  const [createdHere, setCreatedHere] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState("");
  const [freeProgress, setFreeProgress] = useState(3);
  const [sheet, setSheet] = useState(false); // phones: the assistant's sheet

  const toastTimer = useRef(0);
  const say = useCallback((t) => { setToast(t); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 2600); }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    if (!sheet) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setSheet(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);

  // ---- the generation job (outlives this screen, see stream.js)
  const unsub = useRef(null);
  const attach = useCallback((job) => {
    unsub.current?.();
    setGen(job.state);
    unsub.current = subscribe(job, setGen);
  }, []);
  useEffect(() => () => unsub.current?.(), []);

  // ?modele=<id>: asked from the editor, to make the site again from another
  // template. Read once, then taken out of the address so a reload does not
  // spend another creation.
  const wanted = useRef(null);
  if (wanted.current === null) {
    let v = "";
    try { v = new URLSearchParams(window.location.search).get("modele") || ""; } catch { /* no address */ }
    wanted.current = /^[a-z0-9-]{1,40}$/.test(v) ? v : "";
  }
  const begin = useCallback((prompt = selectedPrompt) => {
    forgetGeneration(id);
    setCreatedHere(true);
    setMode("create");
    setFreeProgress(3);
    setPhase((p) => (p === "intro" ? p : "prelude"));
    const design = wanted.current || "";
    wanted.current = "";
    if (design) { try { window.history.replaceState(null, "", window.location.pathname); } catch { /* kept */ } }
    if (prompt) setSelectedPrompt(prompt);
    attach(startGeneration(id, design, prompt));
  }, [id, attach, selectedPrompt]);

  // Applies a site-get shaped answer ({ site, url, previewUrl, html }).
  const takeSite = useCallback((r, { keepHtml = false } = {}) => {
    const s = r?.site;
    if (!s) return;
    setSite((old) => ({ ...(old || {}), ...s }));
    if (r.url || s.url) setUrl(r.url || s.url);
    if (r.previewUrl || s.previewUrl) setPreviewUrl(r.previewUrl || s.previewUrl);
    const h = typeof r.html === "string" ? r.html : typeof s.html === "string" ? s.html : null;
    if (h !== null) setHtml(h);
    else if (!keepHtml) setHtml("");
    if (typeof s.canUndo === "boolean") setCanUndo(s.canUndo);
  }, []);

  // ---- load
  const onAuth = useCallback((e) => { if (e?.status === 401) { signIn?.(); return true; } return false; }, [signIn]);
  useEffect(() => {
    let alive = true;
    saas("site-get", { id }).then((r) => {
      if (!alive) return;
      const s = r.site || {};
      takeSite(r);
      const running = generationJob(id);
      if (running && running.state.status === "running") { setCreatedHere(true); setMode("create"); attach(running); return; }
      const again = !!wanted.current && !s.readOnly && !s.generating && !(Number.isFinite(s.generationsLeft) && s.generationsLeft <= 0);
      if (!again) wanted.current = "";
      if ((s.hasHtml || r.html) && !again) { setMode("ready"); return; }
      if (s.generating) { setMode("waiting"); return; }
      if (Number.isFinite(s.generationsLeft) && s.generationsLeft <= 0) { setMode("spent"); return; }
      // A Studio project starts from the design chosen on /studio.
      if (!s.template && s.studioPrompt && !(s.hasHtml || r.html)) { begin(s.studioPrompt); return; }
      if (!s.template) { setMode("choose"); setPhase("choose"); return; }
      begin();
    }).catch((e) => { if (alive && !onAuth(e)) setLoadError(e.status === 404 ? "Ce site n'existe plus ou n'est pas à toi." : e.message); });
    return () => { alive = false; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Another tab (or a closed one) is still writing it: look again now and then.
  useEffect(() => {
    if (mode !== "waiting") return undefined;
    const t = setInterval(() => {
      saas("site-get", { id }).then((r) => {
        takeSite(r);
        if (r.site?.hasHtml || r.html) { setMode("ready"); setRev((x) => x + 1); }
        else if (!r.site?.generating) {
          if (!r.site?.template && !selectedPrompt && r.site?.studioPrompt) begin(r.site.studioPrompt);
          else if (!r.site?.template && !selectedPrompt) { setMode("choose"); setPhase("choose"); }
          else begin();
        }
      }).catch(() => {});
    }, 5000);
    return () => clearInterval(t);
  }, [mode, id, begin, selectedPrompt]);

  // ---- the canvas timeline
  useEffect(() => sleepish(mode === "ready" ? 650 : reduced ? 350 : 1100, () => setIntroDone(true)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = gen?.start || null;
  const status = gen?.status || "";
  useEffect(() => {
    if (!introDone) return undefined;
    if (mode === "ready") { setPhase(site?.readOnly && site?.promptLocked ? "locked" : "site"); return undefined; }
    if (mode === "choose") { setPhase("choose"); return undefined; }
    if (mode === "waiting" || mode === "spent") { setPhase("note"); return undefined; }
    if (mode !== "create") return undefined;
    if (status === "error") { setPhase("error"); return undefined; }
    if (phase === "intro" || phase === "error") { setPhase(start ? (start.ring?.length ? "ring" : "code") : "prelude"); return undefined; }
    if (phase === "prelude" && start) { setPhase(start.ring?.length ? "ring" : "code"); return undefined; }
    if (phase === "ring") return sleepish(reduced ? 1000 : 4300, () => setPhase(start?.design?.preview ? "focus" : "code"));
    if (phase === "focus") return sleepish(reduced ? 1100 : 2500, () => setPhase("code"));
    if (phase === "code" && status === "done") return sleepish(reduced ? 500 : 1100, () => setPhase(gen?.done?.site?.readOnly && gen?.done?.site?.promptLocked ? "locked" : "site"));
    return undefined;
  }, [introDone, mode, phase, start, status, reduced, site?.readOnly, site?.promptLocked, gen?.done?.site?.readOnly, gen?.done?.site?.promptLocked]);

  // The generation finished: the site is the real thing from now on.
  useEffect(() => {
    if (status !== "done" || !gen?.done) return;
    const s = gen.done.site;
    if (s) setSite((old) => ({ ...(old || {}), ...s }));
    if (gen.done.url || s?.url) setUrl(gen.done.url || s.url);
    if (gen.done.previewUrl || s?.previewUrl) setPreviewUrl(gen.done.previewUrl || s.previewUrl);
    // A template site's stream is its texts, not its page: the page comes
    // with the end of the stream, or from site-get just below.
    setHtml(gen.done.html || (typeof s?.html === "string" && s.html) || (gen.start?.template ? "" : gen.html));
    setRev((x) => x + 1);
    // The stored page is the reference (the server may have touched it up).
    saas("site-get", { id }).then((r) => takeSite(r, { keepHtml: true })).catch(() => {});
    refreshMe?.();
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if ((phase === "site" || phase === "locked") && mode === "create") setMode("ready"); }, [phase, mode]);

  // A failed run: the attempts left come from the server, and a 402 opens
  // the plans.
  useEffect(() => {
    if (status !== "error") return;
    if (gen?.errorStatus === 401) { signIn?.(); return; }
    if (gen?.errorStatus === 402) openPlans?.(gen.error);
    if (gen?.errorStatus === 409) { setMode("waiting"); return; }
    saas("site-get", { id }).then((r) => {
      takeSite(r);
      if (r.site?.hasHtml || r.html) setMode("ready");
    }).catch(() => {});
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- what the stream says so far
  const streamed = gen?.html || "";
  const throttled = useThrottled(streamed, 160);
  const business = useMemo(() => {
    const d = site?.data || {};
    const b = start?.business || {};
    return { name: b.name || d.name || "", city: b.city || d.city || "", trade: b.trade || site?.trade || "", tradeLabel: b.tradeLabel || tradeLabel(site?.trade || b.trade || ""), address: b.address || d.address || "", phone: b.phone || d.phone || "", photo: b.photo || (Array.isArray(d.photos) ? d.photos[0] : "") };
  }, [site, start]);
  // A template site is read from its texts; a page of before, from its HTML.
  const tplStart = start?.template || null;
  const liveAnalysis = useMemo(() => (tplStart ? analyzeFill(throttled, tplStart, business) : throttled ? analyzeHtml(throttled, business) : EMPTY), [throttled, business, tplStart]);
  const finalAnalysis = useMemo(() => {
    if (tplStart && gen?.status === "done") return analyzeFill(gen.html, tplStart, business, true);
    if (site?.engine === "template") return null;
    return html ? analyzeHtml(html, business) : null;
  }, [html, business, tplStart, gen?.status, gen?.html, site?.engine]);
  const generating = mode === "create" && status === "running";
  const analysis = generating || (mode === "create" && !html) ? liveAnalysis : finalAnalysis || liveAnalysis;
  const statusText = STATUS[start || analysis.length ? analysis.stage : 0];
  const name = business.name || "ce commerce";
  const design = start?.design || site?.design || null;
  const generationsLeft = Number.isFinite(site?.generationsLeft) ? site.generationsLeft : null;
  const ready = mode === "ready";
  const prospectId = site?.prospectId || null;
  const editHref = `/app/sites/${encodeURIComponent(id)}`;
  const campaignHref = prospectId ? `/app/prospects/${encodeURIComponent(prospectId)}` : "";
  const left = assistantLeft(me, chatLeft);
  const readOnly = !!site?.readOnly;
  const lockedResult = readOnly && !!site?.promptLocked;
  const unlock = useCallback((message) => openPlans?.(typeof message === "string" && message ? message : lockedResult ? "Choisis une formule pour découvrir le site créé avec ton prompt et le modifier dans Movento Studio." : FREE_LOCKED_MESSAGE), [openPlans, lockedResult]);

  useEffect(() => {
    if (status === "done") { setFreeProgress(100); return undefined; }
    if (mode !== "create" || !lockedResult || status !== "running") return undefined;
    const update = () => {
      const elapsed = Math.max(0, Date.now() - (gen?.startedAt || Date.now()));
      const byTime = 4 + 66 * (1 - Math.exp(-elapsed / 40000));
      const byOutput = 4 + (Math.max(0, gen?.progressChars || 0) / 45000) * 87;
      setFreeProgress((old) => Math.max(old, Math.min(94, Math.round(Math.max(byTime, byOutput)))));
    };
    update();
    const timer = setInterval(update, 750);
    return () => clearInterval(timer);
  }, [mode, lockedResult, status, gen?.startedAt, gen?.progressChars]);

  // ---- chat
  const chatAbort = useRef(null);
  useEffect(() => () => chatAbort.current?.abort(), []);
  const patchMsg = (mid, patch) => setMessages((list) => list.map((m) => (m.id === mid ? { ...m, ...(typeof patch === "function" ? patch(m) : patch) } : m)));

  async function send(text) {
    const message = String(text || "").trim();
    if (!message || chatBusy || !ready) return;
    if (readOnly) { unlock(); return; }
    const history = messages.filter((m) => (m.role === "user" || m.role === "assistant") && m.content && !m.error && !m.note).slice(-12).map(({ role, content }) => ({ role, content }));
    const uid = `u${Date.now()}`;
    const aid = `a${Date.now()}`;
    setMessages((list) => [...list, { id: uid, role: "user", content: message }, { id: aid, role: "assistant", content: "", streaming: true }]);
    setDraft("");
    setChatBusy(true);
    const ctrl = new AbortController();
    chatAbort.current = ctrl;
    let acc = "";
    let raf = 0;
    const paint = () => { raf = 0; patchMsg(aid, { content: acc }); };
    let changed = false;
    try {
      await streamSaas("site-chat", { id, message, history }, {
        signal: ctrl.signal,
        onEvent: (ev) => {
          if (ev.t === "delta" && typeof ev.v === "string") { acc += ev.v; if (!raf) raf = requestAnimationFrame(paint); }
          else if (ev.t === "done") {
            cancelAnimationFrame(raf); raf = 0;
            patchMsg(aid, { content: (typeof ev.reply === "string" && ev.reply) || acc || "C'est fait.", streaming: false });
            if (Number.isFinite(ev.left)) setChatLeft(ev.left);
            if (ev.site && ev.changed !== false) {
              changed = true;
              setSite((old) => ({ ...(old || {}), ...ev.site }));
              if (ev.url || ev.site.url) setUrl(ev.url || ev.site.url);
              const h = typeof ev.html === "string" ? ev.html : typeof ev.site.html === "string" ? ev.site.html : null;
              if (h !== null) { setHtml(h); setRev((r) => r + 1); if (ev.previewUrl || ev.site.previewUrl) setPreviewUrl(ev.previewUrl || ev.site.previewUrl); }
              // No page in the answer: fetch it, then the frame reloads once.
              else saas("site-get", { id }).then((r) => { takeSite(r); setRev((x) => x + 1); }).catch(() => { if (ev.previewUrl) { setHtml(""); setPreviewUrl(ev.previewUrl); setRev((x) => x + 1); } });
            }
          } else if (ev.t === "error") {
            cancelAnimationFrame(raf); raf = 0;
            patchMsg(aid, { content: ev.error || "Je n'ai pas pu faire cette modification.", error: true, streaming: false });
          }
        },
      });
      setMessages((list) => list.map((m) => (m.id === aid && m.streaming ? { ...m, streaming: false, content: m.content || acc || "Réponse interrompue. Réessaie.", error: !(m.content || acc) } : m)));
      if (changed) { setCanUndo(true); setUndone(false); }
    } catch (e) {
      cancelAnimationFrame(raf);
      if (e?.name === "AbortError") return;
      if (onAuth(e)) return;
      if (e?.status === 402) openPlans?.(e.message);
      patchMsg(aid, { content: e?.message || "Je n'ai pas pu faire cette modification.", error: true, streaming: false });
    } finally {
      if (chatAbort.current === ctrl) chatAbort.current = null;
      setChatBusy(false);
      refreshMe?.();
    }
  }

  // Undoing twice puts the change back: the button says which one it does.
  async function undo() {
    if (undoing) return;
    setUndoing(true);
    try {
      const r = await saas("site-undo", { id });
      takeSite(r);
      setRev((x) => x + 1);
      setCanUndo(r?.site?.canUndo !== false);
      const redo = undone;
      setUndone(!redo);
      setMessages((list) => [...list, { id: `n${Date.now()}`, role: "assistant", note: true, content: redo ? "C'est rétabli : la modification est de retour." : "C'est annulé : le site est revenu à la version précédente." }]);
    } catch (e) {
      if (!onAuth(e)) say(e.message);
    } finally { setUndoing(false); }
  }

  async function publish() {
    if (publishing || site?.published) return;
    if (readOnly) { unlock(); return; }
    setPublishing(true);
    try {
      const { site: s } = await saas("site-publish", { id, published: true });
      setSite((old) => ({ ...(old || {}), ...s }));
      if (s.url) setUrl(s.url);
      say("Le site est en ligne.");
      refreshMe?.();
    } catch (e) {
      if (onAuth(e)) return;
      if (e.status === 402 || e.status === 403) openPlans?.(e.message);
      else say(e.message);
    } finally { setPublishing(false); }
  }

  async function share() {
    if (!url || readOnly) return;
    say((await copyText(url)) ? (site?.published ? "Lien du site copié." : "Lien de l'aperçu copié.") : "Copie impossible. Le lien : " + url);
  }

  // ---- keep the thread scrolled to the newest, unless the reader went up
  const thread = useRef(null);
  const pinned = useRef(true);
  const lastSize = analysis.sections.length + analysis.palette.length + analysis.fonts.length;
  useLayoutEffect(() => {
    const el = thread.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [messages, lastSize, mode, status, canUndo]);
  // Cards growing or the composer changing height keep the newest in view.
  useEffect(() => {
    const el = thread.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => { if (pinned.current) el.scrollTop = el.scrollHeight; });
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);
  const onThreadScroll = () => {
    const el = thread.current;
    if (el) pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  };

  if (loadError) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-black px-4">
        <div className="w-full max-w-sm rounded-[22px] bg-[#0c0c0e] p-6 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
          <p className="text-[17px] font-semibold tracking-[-0.03em] text-white">Impossible d'ouvrir ce site.</p>
          <p className="mt-1.5 text-[13px] leading-5 text-white/55">{loadError}</p>
          <a href="/app/sites" className={`${BTN.white} mt-4`}>Retour à mes sites</a>
        </div>
      </div>
    );
  }

  const showGeneration = createdHere && (mode === "create" || ready);
  const items = styleItems(analysis, business, ready);
  const showCards = !lockedResult && (showGeneration || (ready && finalAnalysis));
  const failed = mode === "create" && status === "error";
  const triesLeft = generationsLeft ?? null;
  const canRetry = (triesLeft === null || triesLeft > 0) && gen?.errorStatus !== 402 && gen?.errorStatus !== 404;

  const actionsRow = lockedResult ? (
    <button type="button" onClick={() => unlock("Choisis une formule pour découvrir le site créé avec ton prompt.")} className={BTN.accent}>Choisir une formule pour voir le site</button>
  ) : (
    <div className="flex flex-wrap gap-2 pt-1">
      {readOnly
        ? <button type="button" onClick={() => unlock()} className={BTN.ghost}><Icon name="lock" className="h-4 w-4" />Modifier à la main</button>
        : <a href={editHref} className={BTN.ghost}><Icon name="layout" className="h-4 w-4" />Modifier à la main</a>}
      {campaignHref && <a href={campaignHref} className={BTN.ghost}><Icon name="mail" className="h-4 w-4" />Préparer ma campagne</a>}
    </div>
  );

  // ---------------------------------------------------------------- chat column
  const chatColumn = (
    <section aria-label="Movento Studio"
      className={`fixed inset-x-0 bottom-0 z-40 flex h-[86dvh] flex-col rounded-t-[26px] bg-[#0A0A0B] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_-30px_80px_-20px_rgba(0,0,0,0.9)] transition-[transform,visibility] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${sheet ? "visible translate-y-0" : "invisible translate-y-full"} lg:visible lg:static lg:z-auto lg:h-auto lg:min-h-0 lg:w-[372px] lg:flex-none lg:translate-y-0 lg:rounded-none lg:bg-black lg:shadow-none lg:transition-none`}>
      <div className="relative flex h-14 flex-none items-center justify-between gap-2 px-4 lg:hidden">
        <span className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/20" aria-hidden="true" />
        <span className="text-[14px] font-semibold text-white">Movento Studio</span>
        <button type="button" onClick={() => setSheet(false)} aria-label="Fermer l'assistant" className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.06] text-white/70 transition hover:bg-white/[0.1] hover:text-white">
          <Icon name="close" className="h-5 w-5" />
        </button>
      </div>
      <header className="hidden h-14 flex-none items-center justify-between gap-2 px-4 lg:flex">
        <a href="/studio" className="-ml-1.5 inline-flex min-h-[40px] items-center gap-2 rounded-full px-1.5 text-[13px] font-semibold text-white/60 transition hover:text-white focus-visible:outline-2 focus-visible:outline-[#C77DFF]">
          <Icon name="arrow" className="h-4 w-4 rotate-180" />Studio
        </a>
        <span className="flex items-center gap-2 text-white">
          <MoventoLogo className="h-[18px] w-auto" /><span className="text-[12px] font-semibold">Studio</span>
        </span>
      </header>

      <div ref={thread} onScroll={onThreadScroll} className="mv-cr-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-4 lg:pt-1">
        <div className="flex flex-col gap-4">
          {mode === "loading" && <div className="flex flex-col gap-2 pt-2"><div className="h-9 w-2/3 self-end rounded-2xl bg-white/[0.05]" /><div className="h-24 rounded-2xl bg-white/[0.04]" /></div>}

          {showGeneration && <UserBubble name={name} photo={business.photo}>Crée le site de {name}</UserBubble>}

          {(showGeneration || mode === "waiting" || mode === "spent" || (ready && !createdHere)) && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: showGeneration ? 0.25 : 0 }} className="flex flex-col gap-3">
              <AssistantHead tone={failed ? "error" : generating || mode === "waiting" ? "live" : ready ? "ready" : mode === "spent" ? null : "live"} />
              {showGeneration && (
                <div className="flex flex-col gap-2 text-[13.5px] leading-[1.55] text-white/75">
                  <p>C'est parti pour le site de <span className="font-semibold text-white">{name}</span>{business.city ? <>, à {business.city}</> : null}. Je pars {design?.title ? <>du prompt <span className="text-white">« {designName(design.title)} »</span></> : "d'un design Movento"} pour {business.tradeLabel ? <>un commerce de type <span className="text-white">{business.tradeLabel.toLowerCase()}</span></> : "ce métier"}.</p>
                  <p>J'écris chaque texte avec sa fiche : adresse, téléphone, horaires. Je n'invente ni prix ni avis. Tu suis la construction en direct, compte environ une minute.</p>
                  {lockedResult && mode === "create" && !failed && <div className="mt-1 rounded-xl border border-white/10 bg-white/[0.04] p-3" role="status"><div className="mb-2 flex justify-between gap-2 text-[12px]"><span>Création en cours</span><span className="font-mono tabular-nums text-fuchsia-200">{freeProgress} %</span></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[linear-gradient(90deg,#ff6a7d,#c25bf5,#7c8cff)] transition-[width] duration-700" style={{ width: `${freeProgress}%` }} /></div></div>}
                </div>
              )}
              {mode === "waiting" && <p className="text-[13.5px] leading-[1.55] text-white/75">Une création est déjà en cours pour <span className="font-semibold text-white">{name}</span>. Je t'affiche le site dès qu'il est prêt, tu peux rester ici ou revenir plus tard.</p>}
              {mode === "spent" && (
                <>
                  <p className="text-[13.5px] leading-[1.55] text-white/75">Les {MAX_GENERATIONS} créations automatiques de ce site sont utilisées. {readOnly ? "Avec une formule payante, tu peux le remplir et l'ajuster à la main dans l'éditeur." : "Tu peux toujours le remplir et l'ajuster à la main dans l'éditeur."}</p>
                  {actionsRow}
                </>
              )}
              {ready && !createdHere && (
                <p className="text-[13.5px] leading-[1.55] text-white/75">Le site de <span className="font-semibold text-white">{name}</span> est prêt. {lockedResult ? "Choisis une formule pour découvrir le résultat, puis ajuste-le avec Movento Studio." : readOnly ? "Avec l'offre gratuite, tu le vois ici. Pour le modifier et le mettre en ligne, passe à Starter." : "Dis-moi ce que tu veux changer, je m'en occupe : couleurs, textes, sections, tout se fait ici."}</p>
              )}
            </motion.div>
          )}

          {showCards && !failed && (
            <div className="flex flex-col gap-2.5">
              <PaletteCard palette={analysis.palette} />
              <FontsCard fonts={analysis.fonts} />
              <StructureCard sections={analysis.sections} live={generating && analysis.region === "body"} />
              <StyleCard items={items} />
            </div>
          )}

          {failed && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-[16px] bg-red-400/[0.06] p-3.5 shadow-[inset_0_0_0_1px_rgba(248,113,113,0.25)]" role="alert">
              <p className="text-[13.5px] leading-5 text-red-100">{gen?.error}</p>
              <p className="mt-1.5 text-[12px] text-white/45">
                {triesLeft === null ? `Chaque site peut être créé ${MAX_GENERATIONS} fois.` : triesLeft > 0 ? `Il te reste ${triesLeft} essai${triesLeft > 1 ? "s" : ""} sur ${MAX_GENERATIONS} pour ce site.` : `Les ${MAX_GENERATIONS} essais de ce site sont utilisés.`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {canRetry && <button type="button" onClick={() => begin()} className={BTN.white}>Réessayer</button>}
                {gen?.errorStatus === 402 && <button type="button" onClick={() => openPlans?.(gen.error)} className={BTN.accent}>Voir les formules</button>}
                {!readOnly && <a href={editHref} className={BTN.ghost}>Modifier à la main</a>}
              </div>
            </motion.div>
          )}

          {ready && createdHere && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="flex flex-col gap-2.5">
              <AssistantHead tone="ready" />
              <p className="text-[13.5px] leading-[1.55] text-white/75">Le site de <span className="font-semibold text-white">{name}</span> est prêt. {lockedResult ? "Choisis une formule pour découvrir le résultat et l'ajuster dans le chat." : readOnly ? "Relis-le dans l'aperçu. Avec l'offre gratuite, tu le vois ici ; pour le modifier, l'envoyer au commerçant et le mettre en ligne, passe à Starter." : "Relis-le dans l'aperçu, puis demande-moi ce que tu veux changer. Quand il te plaît, envoie l'aperçu au commerçant."}</p>
              {actionsRow}
            </motion.div>
          )}
          {ready && !createdHere && actionsRow}

          {messages.map((m) => (m.role === "user" ? (
            <UserBubble key={m.id}>{m.content}</UserBubble>
          ) : (
            <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2">
              {!m.note && <AssistantHead tone={m.streaming ? "working" : m.error ? "error" : null} />}
              {m.content ? (
                <p className={`whitespace-pre-wrap break-words text-[13.5px] leading-[1.55] ${m.error ? "text-red-200" : m.note ? "text-white/55" : "text-white/80"}`}>{m.content}</p>
              ) : <span className="mv-cr-dots text-white/50" aria-label="Movento écrit"><i /><i /><i /></span>}
            </motion.div>
          )))}
          {canUndo && !chatBusy && !readOnly && (
            <button type="button" onClick={undo} disabled={undoing} className={`${BTN.ghost} self-start`}>
              {undoing ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/20 border-t-white" /> : <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              {undone ? "Rétablir la modification" : "Annuler la dernière modification"}
            </button>
          )}
        </div>
      </div>

      <div className="flex-none px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
        {generating && <div className="mb-2"><StatusLine text={statusText} /></div>}
        {chatBusy && <div className="mb-2"><StatusLine text="Movento modifie le site…" /></div>}
        {ready && readOnly ? <LockedComposer onUnlock={() => unlock()} /> : (
          <Composer value={draft} onChange={setDraft} onSend={send} onChip={send}
            disabled={!ready} busy={chatBusy} chips={ready && !chatBusy && messages.length < 2}
            placeholder="Demande à Movento…"
            hint={ready && left !== null ? `${left} demande${left > 1 ? "s" : ""} à l'assistant restante${left > 1 ? "s" : ""} ce mois-ci` : ""} />
        )}
      </div>
    </section>
  );

  // ---------------------------------------------------------------- phone title
  const resultVisible = ready || phase === "locked" || phase === "site";
  const headTitle = mode === "loading" ? "Un instant…"
    : mode === "choose" ? "Movento Studio"
    : failed ? "La création s'est interrompue."
    : resultVisible ? `Le site de ${name} est prêt !`
    : mode === "spent" ? `Le site de ${name}`
    : `On crée le site de ${name}…`;
  const headText = mode === "choose" ? "Choisis un prompt pour créer le site de ce commerce."
    : resultVisible
    ? (lockedResult ? "Choisis une formule pour découvrir le résultat." : readOnly ? "Voici le premier site que tu pourrais vendre. Avec l'offre gratuite, tu le vois ici." : "Voici le premier site que tu pourrais vendre. Relis-le, puis prépare ce que tu vas lui dire.")
    : failed ? "Réessaie : un essai raté ne compte pas."
    : "Tu as trouvé ton prospect. Movento crée maintenant le site que tu pourras lui proposer.";
  const mobileHead = (
    <header className="relative flex-none px-14 pb-2 pt-[max(10px,env(safe-area-inset-top))] text-center lg:hidden">
      <a href="/studio" aria-label="Retour au Studio" className="absolute left-2 top-[max(8px,env(safe-area-inset-top))] grid h-10 w-10 place-items-center rounded-full text-white/65 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-[#C77DFF]">
        <Icon name="arrow" className="h-4 w-4 rotate-180" />
      </a>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={headTitle} initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
          <h1 className="text-[17px] font-semibold leading-tight tracking-[-0.03em] text-white [overflow-wrap:anywhere]">{headTitle}</h1>
          <p className="mx-auto mt-1 max-w-[330px] text-[12.5px] leading-[1.45] text-white/50">{headText}</p>
        </motion.div>
      </AnimatePresence>
    </header>
  );

  // ---------------------------------------------------------------- canvas
  const canvasKey = phase === "ring" || phase === "focus" ? "ring" : phase;
  const siteTitle = `Aperçu du site de ${name}`;
  const canvas = (
    <div className="relative min-h-0 flex-1 p-2 pt-1 lg:order-2 lg:h-auto lg:min-w-0 lg:flex-1 lg:py-3 lg:pl-0 lg:pr-3">
      <div className="relative flex h-full flex-col overflow-hidden rounded-[20px] bg-[#060608] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] lg:rounded-[24px]">
        <Backdrop />

        {phase === "site" && (
          <div className="relative z-10 flex h-14 flex-none items-center gap-2 border-b border-white/[0.06] bg-black/40 px-2.5 backdrop-blur-xl sm:px-3">
            <span className="hidden h-8 items-center rounded-full bg-white/[0.08] px-3 text-[12px] font-semibold text-white sm:inline-flex">Aperçu</span>
            {!readOnly && <span className="hidden min-w-0 max-w-[260px] truncate text-[12px] text-white/40 xl:block" title={url}>{url.replace(/^https?:\/\//, "")}</span>}
            <div className="mx-auto">
              <DeviceToggle device={device} setDevice={setDevice} />
              {readOnly && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[11.5px] font-semibold text-white/85 sm:hidden"><Icon name="lock" className="h-3.5 w-3.5 text-white/60" />Aperçu · offre gratuite</span>}
            </div>
            <span className="hidden md:contents">
              {readOnly
                ? <button type="button" onClick={() => unlock()} className={BTN.ghost}><Icon name="lock" className="h-4 w-4" />Modifier à la main</button>
                : <a href={editHref} className={BTN.ghost}>Modifier à la main</a>}
            </span>
            {!readOnly && (
              <button type="button" onClick={share} disabled={!url} className={BTN.ghost} aria-label={site?.published ? "Copier le lien du site" : "Copier le lien de l'aperçu"}>
                <Icon name="link" className="h-4 w-4" /><span className="hidden sm:inline">Partager</span>
              </button>
            )}
            {site?.published ? (
              <a href={url} target="_blank" rel="noopener noreferrer" className={`${btn} bg-emerald-400/10 text-emerald-300 shadow-[inset_0_0_0_1px_rgba(52,211,153,0.3)]`}>
                <Icon name="check" className="h-4 w-4" />En ligne
              </a>
            ) : (
              <button type="button" onClick={publish} disabled={publishing} className={BTN.accent} aria-label={readOnly ? "Publier : inclus dans les formules payantes" : undefined}>
                {publishing ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Icon name={readOnly ? "lock" : "globe"} className="h-4 w-4" />}Publier
              </button>
            )}
          </div>
        )}

        <div className="relative min-h-0 flex-1">
          <AnimatePresence initial={false}>
            {phase === "choose" && <PromptPicker key="choose" trade={site?.trade} onPick={begin} />}
            {(phase === "prelude" || (phase === "intro" && mode !== "ready")) && <Prelude key="prelude" text="Movento prépare le prompt…" />}

            {canvasKey === "ring" && (
              <motion.div key="ring" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.08 }} transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}>
                <Ring items={start?.ring || []} chosen={design} phase={phase === "ring" ? "grow" : "focus"} reduced={reduced} />
              </motion.div>
            )}

            {phase === "code" && (readOnly && site?.promptLocked
              ? <FreeBuildWindow key="building" name={name} city={business.city} design={design} progress={freeProgress} reduced={reduced} />
              : <CodeWindow key="code" html={streamed} analysis={liveAnalysis} start={start || { business }} done={status === "done"} reduced={reduced} />
            )}

            {phase === "locked" && <LockedPreview name={name} design={design} teaser={site?.teaser} onUnlock={() => unlock("Choisis une formule pour découvrir le site créé avec ton prompt.")} />}

            {phase === "site" && (
              <motion.div key="site" className="absolute inset-0 p-2.5 sm:p-4" initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                {html || (!readOnly && (previewUrl || url)) ? (
                  <SitePreview html={html} url={readOnly ? "" : previewUrl || url} rev={rev} device={device} title={siteTitle} reduced={reduced} />
                ) : <div className="grid h-full place-items-center text-[13px] text-white/50">Aperçu indisponible.</div>}
              </motion.div>
            )}

            {phase === "error" && (
              <CanvasNote key="error" title="La création s'est interrompue." text={gen?.error}>
                {canRetry && <button type="button" onClick={() => begin()} className={BTN.white}>Réessayer</button>}
                {!readOnly && <a href={editHref} className={BTN.ghost}>Modifier à la main</a>}
              </CanvasNote>
            )}

            {phase === "note" && mode === "waiting" && <Prelude key="waiting" text="Création en cours dans un autre onglet…" />}
            {phase === "note" && mode === "spent" && (
              <CanvasNote key="spent" title="Plus de création automatique." text={readOnly ? "Ce site a utilisé ses 3 créations. Avec une formule payante, tu le remplis à la main dans l'éditeur." : "Ce site a utilisé ses 3 créations. Remplis-le à la main, l'aperçu se met à jour à chaque frappe."}>
                {readOnly ? <button type="button" onClick={() => unlock()} className={BTN.white}>Voir les formules</button> : <a href={editHref} className={BTN.white}>Ouvrir l'éditeur</a>}
              </CanvasNote>
            )}
          </AnimatePresence>

          {phase === "site" && readOnly && (
            <div className="pointer-events-none absolute bottom-6 left-6 z-10 hidden sm:block">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/80 px-3 py-1.5 text-[11.5px] font-semibold text-white/85 shadow-[0_0_0_1px_rgba(255,255,255,0.14),0_10px_30px_-10px_rgba(0,0,0,0.8)] backdrop-blur-md">
                <Icon name="lock" className="h-3.5 w-3.5 text-white/60" />Aperçu · offre gratuite
              </span>
            </div>
          )}

          {phase === "site" && (
            <div className="pointer-events-none absolute inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] z-10 flex justify-center gap-2 px-3 sm:bottom-5">
              <button type="button" onClick={() => setSheet(true)} aria-label="Ouvrir l'assistant Movento"
                className={`${btn} pointer-events-auto h-11 bg-black/80 px-4 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16),0_20px_50px_-12px_rgba(0,0,0,0.9)] backdrop-blur-xl hover:bg-black lg:hidden`}>
                <Icon name="spark" className="h-4 w-4" />{campaignHref ? "Assistant" : "Movento Studio"}
              </button>
              {campaignHref && (
                <a href={campaignHref} className={`${BTN.accent} pointer-events-auto h-11 px-5 shadow-[0_20px_50px_-12px_rgba(194,91,245,0.85)]`}>
                  <Icon name="mail" className="h-4 w-4" />Préparer ma campagne
                </a>
              )}
            </div>
          )}
        </div>

        <AnimatePresence>
          {toast && (
            <motion.p key={toast} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status"
              className="absolute left-1/2 top-16 z-30 max-w-[90%] -translate-x-1/2 truncate rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-black shadow-[0_20px_50px_-15px_rgba(0,0,0,0.8)]">
              {toast}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-black text-white lg:flex-row">
      {mobileHead}
      {canvas}
      {sheet && <button type="button" tabIndex={-1} aria-label="Fermer l'assistant" onClick={() => setSheet(false)} className="fixed inset-0 z-30 cursor-default bg-black/60 backdrop-blur-[2px] lg:hidden" />}
      {chatColumn}

      {/* the first second: our mark on black */}
      <AnimatePresence>
        {!introDone && (
          <motion.div key="intro" className="fixed inset-0 z-50 grid place-items-center bg-black" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0.2 : 0.55, ease: [0.4, 0, 0.2, 1] }} aria-hidden="true">
            <motion.div initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.86, filter: "blur(8px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} transition={{ duration: reduced ? 0.2 : 0.7, ease: [0.16, 1, 0.3, 1] }} className="relative flex flex-col items-center gap-6">
              <div className="absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgba(194,91,245,0.35),transparent_65%)] blur-2xl" />
              <img src="/logo.png?v=4" alt="" className="relative h-16 w-16 rounded-[18px]" />
              <div className="relative h-[2px] w-24 overflow-hidden rounded-full bg-white/10">
                <div className="mv-cr-indeterminate absolute inset-y-0 left-0 w-1/2 rounded-full bg-[linear-gradient(90deg,#FF6A7D,#C25BF5,#7C8CFF)]" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
