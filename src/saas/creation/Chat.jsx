// The chat column of the creation screen: bubbles, the live cards (palette,
// fonts, structure, style) and the composer. Everything shown here is text:
// what comes from the stream or the user is never parsed as HTML.
import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";

export const initialsOf = (name) => {
  const words = String(name || "").replace(/[^\p{L}\p{N}\s'-]/gu, " ").split(/\s+/).filter(Boolean);
  const out = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "?").slice(0, 2)).toUpperCase();
  return out || "?";
};

export function BusinessAvatar({ name, photo, className = "h-8 w-8" }) {
  const ok = /^https:\/\//i.test(String(photo || ""));
  return ok ? (
    <img src={photo} alt="" referrerPolicy="no-referrer" className={`flex-none rounded-full object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.14)] ${className}`} />
  ) : (
    <span aria-hidden="true" className={`grid flex-none place-items-center rounded-full bg-[linear-gradient(135deg,#FF6A7D,#C25BF5_55%,#7C8CFF)] text-[11px] font-bold tracking-[0.02em] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.18)] ${className}`}>
      {initialsOf(name)}
    </span>
  );
}

export function UserBubble({ name, photo, children }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="flex items-end justify-end gap-2 pl-8">
      <p className="min-w-0 whitespace-pre-wrap break-words rounded-[18px] rounded-br-[6px] bg-white/[0.08] px-3.5 py-2.5 text-[13.5px] leading-[1.45] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">{children}</p>
      {name !== undefined && <BusinessAvatar name={name} photo={photo} className="h-7 w-7" />}
    </motion.div>
  );
}

const TONES = {
  live: { label: "En création", cls: "text-[#E2B9FF]" },
  ready: { label: "Prêt", cls: "text-emerald-300" },
  error: { label: "Interrompu", cls: "text-red-300" },
  working: { label: "Modification", cls: "text-[#E2B9FF]" },
};

export function AssistantHead({ tone }) {
  const t = TONES[tone] || null;
  return (
    <div className="flex items-center gap-2">
      <img src="/logo.png?v=4" alt="" width="22" height="22" className="h-[22px] w-[22px] rounded-[6px]" />
      <span className="text-[13px] font-semibold text-white">Movento Studio</span>
      {t && (
        <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${t.cls}`}>
          {tone === "live" || tone === "working" ? <span className="mv-cr-live" aria-hidden="true" /> : <span className={`h-2 w-2 rounded-full ${tone === "ready" ? "bg-emerald-400" : "bg-red-400"}`} aria-hidden="true" />}
          {t.label}
        </span>
      )}
    </div>
  );
}

export function Card({ title, children, aside }) {
  return (
    <motion.section layout="position" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-[16px] bg-white/[0.03] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">
      <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
        <h3 className="text-[12px] font-semibold text-white/80">{title}</h3>
        {aside}
      </div>
      {children}
    </motion.section>
  );
}

// "#1F2937" on a light or dark chip: readable label either way.
const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255; const g = (n >> 8) & 255; const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
};

export function PaletteCard({ palette }) {
  if (!palette.length) return null;
  const [main, ...rest] = palette;
  return (
    <Card title="Palette de couleurs" aside={<span className="text-[11px] tabular-nums text-white/35">{palette.length} couleurs</span>}>
      <motion.div key={main.hex} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45 }}
        className="relative flex h-[76px] flex-col justify-end overflow-hidden rounded-[12px] px-3 pb-2.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]" style={{ background: main.hex }}>
        <span className={`font-mono text-[17px] font-semibold tracking-[-0.01em] ${isLight(main.hex) ? "text-black/80" : "text-white"}`}>{main.hex.toUpperCase()}</span>
        <span className={`truncate font-mono text-[10.5px] ${isLight(main.hex) ? "text-black/55" : "text-white/65"}`}>{main.name || "couleur principale"}</span>
      </motion.div>
      {rest.length > 0 && (
        <ul className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(5, rest.length)}, minmax(0, 1fr))` }}>
          <AnimatePresence initial={false}>
            {rest.map((c) => (
              <motion.li key={c.hex} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 26 }} className="min-w-0">
                <span className="block h-9 rounded-[9px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]" style={{ background: c.hex }} title={`${c.name ? `${c.name} ` : ""}${c.hex}`} />
                <span className="mt-1 block truncate font-mono text-[10px] text-white/50">{c.hex.toUpperCase()}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  );
}

export function FontsCard({ fonts }) {
  if (!fonts.length) return null;
  return (
    <Card title="Typographies">
      <ul className="flex flex-col gap-1.5">
        {fonts.map((f, i) => (
          <motion.li key={f} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex min-h-[36px] items-center gap-3 rounded-[10px] bg-black/40 px-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.05)]">
            <span className="w-7 flex-none text-[17px] font-semibold text-white/85" aria-hidden="true">Aa</span>
            <span className="min-w-0 flex-1 truncate text-[13px] text-white/85">{f}</span>
            <span className="text-[11px] text-white/35">{i === 0 ? "titres" : i === 1 ? "textes" : ""}</span>
          </motion.li>
        ))}
      </ul>
    </Card>
  );
}

export function StructureCard({ sections, live }) {
  if (!sections.length) return null;
  return (
    <Card title="Structure du site" aside={<span className="text-[11px] tabular-nums text-white/35">{sections.length} sections</span>}>
      <ul className="flex flex-col">
        <AnimatePresence initial={false}>
          {sections.map((s, i) => {
            const current = live && i === sections.length - 1;
            return (
              <motion.li key={s.id} initial={{ opacity: 0, x: -8, height: 0 }} animate={{ opacity: 1, x: 0, height: "auto" }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="flex min-h-[30px] items-center gap-2 overflow-hidden px-1 text-[13px]">
                <span className="text-white/30" aria-hidden="true">↳</span>
                <span className={`min-w-0 flex-1 truncate ${current ? "text-white" : "text-white/75"}`}>{s.label}</span>
                {current ? <span className="mv-cr-dots text-[#C77DFF]" aria-label="en cours"><i /><i /><i /></span>
                  : <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 flex-none text-white/30" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </Card>
  );
}

export function StyleCard({ items }) {
  if (!items.length) return null;
  return (
    <Card title="Style du design">
      <ul className="flex flex-col gap-1">
        <AnimatePresence initial={false}>
          {items.map((it) => (
            <motion.li key={it.key} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="flex min-h-[28px] items-center gap-2.5 px-1 text-[13px] text-white/80">
              <span className="grid h-[18px] w-[18px] flex-none place-items-center rounded-full bg-[linear-gradient(135deg,#FF6A7D,#C25BF5_55%,#7C8CFF)]" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="h-3 w-3 text-white"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span className="min-w-0 flex-1">{it.label}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </Card>
  );
}

export function StatusLine({ text }) {
  return (
    <div className="flex min-h-[40px] items-center justify-between gap-3 rounded-[14px] bg-white/[0.035] px-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]" role="status" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={text} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.25 }}
          className="mv-cr-sweep min-w-0 truncate text-[13px] font-medium">{text}</motion.span>
      </AnimatePresence>
      <span className="mv-cr-dots flex-none text-[#C77DFF]" aria-hidden="true"><i /><i /><i /></span>
    </div>
  );
}

export const SUGGESTIONS = ["Change les couleurs", "Rends le texte plus chaleureux", "Ajoute une section avis", "Mets en avant le téléphone"];

export function Composer({ value, onChange, onSend, disabled, busy, placeholder = "Demande à Movento…", hint, chips, onChip }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(120, Math.max(44, el.scrollHeight))}px`;
  }, [value]);
  const canSend = !disabled && !busy && value.trim().length > 0;
  return (
    <div className="flex flex-col gap-2">
      {chips && (
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] [mask-image:linear-gradient(90deg,transparent,#000_16px,#000_calc(100%-24px),transparent)]">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => onChip(s)} disabled={busy}
              className="min-h-[34px] flex-none whitespace-nowrap rounded-full bg-white/[0.05] px-3 text-[12px] font-medium text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] transition hover:bg-white/[0.1] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C77DFF] disabled:opacity-40">
              {s}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); if (canSend) onSend(value); }}
        className={`flex items-end gap-2 rounded-[18px] bg-[#0f0f12] p-1.5 pl-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.10)] transition focus-within:shadow-[inset_0_0_0_1px_rgba(199,125,255,0.6),0_0_0_4px_rgba(194,91,245,0.12)] ${disabled ? "opacity-60" : ""}`}>
        <label htmlFor="mv-cr-input" className="sr-only">Message à Movento</label>
        <textarea id="mv-cr-input" ref={ref} rows={1} value={value} disabled={disabled} maxLength={1200}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (canSend) onSend(value); } }}
          placeholder={placeholder}
          className="min-h-[44px] min-w-0 flex-1 resize-none bg-transparent py-[11px] text-[16px] leading-[22px] text-white outline-none placeholder:text-white/35 disabled:cursor-not-allowed lg:text-[14px]" />
        <button type="submit" disabled={!canSend} aria-label="Envoyer"
          className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[linear-gradient(120deg,#FF6A7D,#C25BF5_50%,#7C8CFF)] text-white shadow-[0_10px_30px_-10px_rgba(194,91,245,0.9)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:bg-none disabled:bg-white/[0.08] disabled:text-white/35 disabled:shadow-none">
          {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/25 border-t-white" /> : (
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          )}
        </button>
      </form>
      {hint && <p className="px-1 text-[11.5px] text-white/35">{hint}</p>}
    </div>
  );
}

// The composer's place on a readOnly site (free plan): the suggestions still
// show, and they, like the card's button, open the plans.
export function LockedComposer({ onUnlock }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] [mask-image:linear-gradient(90deg,transparent,#000_16px,#000_calc(100%-24px),transparent)]">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" onClick={onUnlock} aria-label={`${s} : inclus dans Starter`}
            className="inline-flex min-h-[34px] flex-none items-center gap-1.5 whitespace-nowrap rounded-full bg-white/[0.05] px-3 text-[12px] font-medium text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] transition hover:bg-white/[0.1] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C77DFF]">
            <svg viewBox="0 0 24 24" className="h-3 w-3 text-white/40" aria-hidden="true"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {s}
          </button>
        ))}
      </div>
      <div className="relative overflow-hidden rounded-[18px] bg-[#0f0f12] p-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.10)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-[#C25BF5] opacity-25 blur-3xl" />
        <div className="relative flex items-start gap-3">
          <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-white/[0.07] text-white/80" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-4 w-4"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold leading-5 tracking-[-0.02em] text-white">L'assistant IA modifie ton site en une phrase</p>
            <p className="mt-0.5 text-[12.5px] leading-[1.45] text-white/50">Couleurs, textes, sections : tu demandes, c'est fait. Avec la mise en ligne et le lien à envoyer.</p>
          </div>
        </div>
        <button type="button" onClick={onUnlock}
          className="relative mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(120deg,#FF6A7D,#C25BF5_50%,#7C8CFF)] px-4 text-[13.5px] font-semibold text-white shadow-[0_14px_40px_-16px_rgba(194,91,245,0.95)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          Débloquer avec Starter
        </button>
      </div>
    </div>
  );
}
