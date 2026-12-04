// Phase 2 of the canvas: what is being written for the site as it streams in
// (the texts of its template, or the HTML of a page written whole), in an
// editor window. Only the last lines are rendered (the view follows the pen), each
// line memoised so a new chunk only redraws the line being written.
import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { TOKEN_CLASS, tokenize } from "./highlight.js";
import { TYPICAL_SIZE } from "./analyze.js";
import { designName } from "./Ring.jsx";

const TAIL = 160;

const Line = memo(function Line({ num, text, caret }) {
  const parts = useMemo(() => tokenize(text), [text]);
  return (
    <div className="flex min-w-0">
      <span className="w-10 flex-none select-none pr-3 text-right tabular-nums text-white/20 sm:w-12">{num}</span>
      <span className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]">
        {parts.map(([kind, t], i) => (
          kind === "hex"
            ? <span key={i} className={TOKEN_CLASS.hex}><span className="mr-1 inline-block h-[0.8em] w-[0.8em] translate-y-[1px] rounded-[3px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]" style={{ background: t }} />{t}</span>
            : <span key={i} className={TOKEN_CLASS[kind]}>{t}</span>
        ))}
        {caret && <span className="mv-cr-caret" />}
      </span>
    </div>
  );
});

const slugOf = (s) => String(s || "site").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28) || "site";

function ficheOf(business) {
  const b = business || {};
  const out = {};
  if (b.name) out.nom = b.name;
  if (b.tradeLabel || b.trade) out.metier = b.tradeLabel || b.trade;
  if (b.city) out.ville = b.city;
  if (b.address) out.adresse = b.address;
  if (b.phone) out.telephone = b.phone;
  if (b.rating) out.note = b.rating;
  if (b.reviews) out.avis = b.reviews;
  return JSON.stringify(out, null, 2);
}

function FileRow({ name, icon, state, active }) {
  return (
    <li className={`flex min-h-[30px] items-center gap-2 rounded-lg px-2.5 text-[12px] ${active ? "bg-[linear-gradient(120deg,rgba(255,106,125,0.22),rgba(194,91,245,0.22)_50%,rgba(124,140,255,0.22))] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]" : "text-white/50"}`}>
      <span className={`grid h-4 w-4 flex-none place-items-center rounded-[4px] text-[8px] font-bold ${icon.cls}`}>{icon.t}</span>
      <span className="min-w-0 flex-1 truncate font-mono">{name}</span>
      {state === "done" ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 flex-none text-emerald-300" aria-label="terminé"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      ) : state === "active" ? <span className="h-1.5 w-1.5 flex-none rounded-full bg-[#C77DFF]" aria-label="en cours" /> : null}
    </li>
  );
}

const ICONS = {
  json: { t: "{}", cls: "bg-amber-300/15 text-amber-200" },
  html: { t: "<>", cls: "bg-[#FF6A7D]/20 text-[#FF8A9A]" },
  css: { t: "#", cls: "bg-[#7C8CFF]/20 text-[#9AA8FF]" },
  js: { t: "JS", cls: "bg-[#C25BF5]/20 text-[#D9A6FF]" },
};

export default function CodeWindow({ html, analysis, start, done, reduced, compact }) {
  const business = start?.business || null;
  const name = business?.name || "Ton site";
  const a = analysis;

  // While the first chunk is on its way, the business's listing is typed out:
  // the facts the site is written from.
  const fiche = useMemo(() => ficheOf(business), [business]);
  const [typed, setTyped] = useState(reduced ? fiche.length : 0);
  useEffect(() => {
    if (html || typed >= fiche.length) return undefined;
    const t = setInterval(() => setTyped((n) => Math.min(fiche.length, n + 6)), 28);
    return () => clearInterval(t);
  }, [html, typed, fiche.length]);

  const source = html || fiche.slice(0, typed);
  const texts = !!a.texts;
  const page = texts ? "textes.json" : "index.html";
  const tab = html ? page : "fiche.json";
  const all = useMemo(() => source.split("\n"), [source]);
  const from = Math.max(0, all.length - TAIL);
  const lines = from ? all.slice(from) : all;

  // Follow the pen, unless the reader scrolled up to look at something.
  const scroller = useRef(null);
  const stick = useRef(true);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [source]);
  const onScroll = () => {
    const el = scroller.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };

  const pct = done ? 100 : Math.max(2, Math.min(96, Math.round((Number.isFinite(a.progress) ? a.progress : html.length / TYPICAL_SIZE) * 100)));
  const kb = (html.length / 1024).toFixed(1).replace(".", ",");

  const steps = [];
  if (business) steps.push({ done: true, text: `fiche lue : ${business.name || "commerce"}${business.city ? ` (${business.city})` : ""}` });
  if (start?.design?.title) steps.push({ done: true, text: `${texts ? "modèle" : "design"} retenu : ${designName(start.design.title)}` });
  if (a.palette.length && (a.styleClosed || a.bodyStarted)) steps.push({ done: true, text: `${texts ? "charte du modèle" : "charte créée"} : ${a.palette.length} couleurs${a.fonts.length ? ` · ${a.fonts.slice(0, 2).join(" + ")}` : ""}` });
  a.sections.forEach((s, i) => {
    const last = i === a.sections.length - 1 && !a.bodyClosed && !done && a.region === "body";
    steps.push({ done: !last, text: `section « ${s.label} » ${last ? "en cours" : "écrite"}` });
  });
  if (a.scriptClosed) steps.push({ done: true, text: "script des animations ajouté" });
  if (done) steps.push({ done: true, text: texts ? `site assemblé : ${a.written || 0} textes écrits` : `site assemblé : ${kb} Ko` });
  if (!html) steps.push({ done: false, text: "lecture de la fiche du commerce" });
  const shownSteps = steps.slice(compact ? -2 : -4);

  const files = [
    { name: "fiche.json", icon: ICONS.json, state: html ? "done" : "active", active: !html },
    { name: page, icon: texts ? ICONS.json : ICONS.html, state: done || a.bodyClosed ? "done" : html && (a.region === "body" || a.region === "head") ? "active" : "", active: !!html && (a.region === "body" || a.region === "head") && !done },
  ];
  if (a.hasStyle) files.push({ name: "styles", icon: ICONS.css, state: a.styleClosed ? "done" : "active", active: a.region === "style" && !done });
  if (a.hasScript) files.push({ name: "script", icon: ICONS.js, state: a.scriptClosed || done ? "done" : "active", active: a.region === "script" && !done });

  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, filter: "blur(6px)" }}
      transition={{ duration: reduced ? 0.3 : 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-2.5 flex flex-col overflow-hidden rounded-[16px] bg-[#0B0B0E]/[0.93] shadow-[0_0_0_1px_rgba(255,255,255,0.11),0_40px_120px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:inset-5 lg:inset-7"
      role="region" aria-label="Textes du site en cours d'écriture">
      {/* title bar */}
      <div className="relative flex h-10 flex-none items-center border-b border-white/[0.06] px-3.5">
        <div className="hidden gap-1.5 sm:flex" aria-hidden="true">
          <span className="h-3 w-3 rounded-full bg-[#FF5F57]" /><span className="h-3 w-3 rounded-full bg-[#FEBC2E]" /><span className="h-3 w-3 rounded-full bg-[#28C840]" />
        </div>
        <p className="pointer-events-none absolute inset-x-14 truncate text-center text-[12px] font-medium text-white/40 sm:inset-x-24">{name} · site sur mesure</p>
        <span className="ml-auto font-mono text-[11px] tabular-nums text-white/35">{!html ? "" : texts ? `${a.written || 0} textes` : `${kb} Ko`}</span>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* files */}
        {!compact && (
          <aside className="hidden w-[190px] flex-none flex-col border-r border-white/[0.06] px-2 py-3 md:flex">
            <p className="truncate px-2.5 pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white/30">{slugOf(name)}</p>
            <ul className="flex flex-col gap-0.5">{files.map((f) => <FileRow key={f.name} {...f} />)}</ul>
          </aside>
        )}

        {/* code */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-9 flex-none items-center gap-2 border-b border-white/[0.06] px-3">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-md bg-white/[0.05] px-2.5 font-mono text-[11.5px] text-white/75">
              <span className={`grid h-3.5 w-3.5 place-items-center rounded-[3px] text-[7px] font-bold ${html && !texts ? ICONS.html.cls : ICONS.json.cls}`}>{html && !texts ? "<>" : "{}"}</span>{tab}
            </span>
            {html && !done && texts && <span className="truncate font-mono text-[11px] text-white/30">{a.expected ? `${Math.min(a.written, a.expected)} textes sur ${a.expected}` : "textes en cours"}</span>}
            {html && !done && !texts && <span className="truncate font-mono text-[11px] text-white/30">{a.region === "style" ? "‹style› en cours" : a.region === "script" ? "‹script› en cours" : a.region === "head" ? "‹head› en cours" : "‹body› en cours"}</span>}
          </div>
          <div ref={scroller} onScroll={onScroll} className="mv-cr-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-3 pr-3 font-mono text-[11.5px] leading-[19px] sm:text-[12.5px] sm:leading-[20px]">
            {lines.map((t, i) => <Line key={from + i} num={from + i + 1} text={t} caret={!done && i === lines.length - 1} />)}
          </div>
        </div>
      </div>

      {/* build log */}
      <div className="flex-none border-t border-white/[0.06] bg-black/30 px-4 pb-3 pt-2.5">
        <p className="font-mono text-[11px] text-white/30">› construction</p>
        <ul className="mt-1 flex min-h-[38px] flex-col gap-0.5 font-mono text-[11px] leading-[17px] sm:text-[11.5px]">
          {shownSteps.map((s) => (
            <li key={s.text.replace(/ en cours$| écrite$/, "")} className={`truncate ${s.done ? "text-emerald-300/85" : "text-white/55"}`}>
              {s.done ? "✓" : "…"} {s.text}
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-center gap-3">
          <div className="relative h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.08]" role="progressbar" aria-label="Avancement de l'écriture" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#FF6A7D,#C25BF5_55%,#7C8CFF)] transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
          </div>
          <span className="w-10 text-right font-mono text-[11px] tabular-nums text-white/45">{pct} %</span>
        </div>
      </div>
    </motion.div>
  );
}
