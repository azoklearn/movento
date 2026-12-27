import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { usePageLock } from "./Sheet.jsx";

// An open prompt on a phone: a sheet the finger drives. Down closes it, left
// and right go to the next prompt and the one before, and the button that
// matters stays under the thumb whatever is scrolled above it.
const SPRING = { type: "spring", stiffness: 420, damping: 40, mass: 0.9 };
const slide = {
  enter: (d) => ({ x: d > 0 ? "100%" : d < 0 ? "-100%" : 0, opacity: d ? 0.4 : 1 }),
  center: { x: 0, opacity: 1 },
  exit: (d) => ({ x: d > 0 ? "-42%" : "42%", opacity: 0 }),
};

function Media({ item, poster, isVideo, isImage, fallback }) {
  const [ratio, setRatio] = useState(0);
  const video = useRef(null);
  useEffect(() => { const v = video.current; if (v) { v.muted = true; v.play?.().catch(() => {}); } }, []);
  // The clip whole and edge to edge, at its own shape, up to half the screen.
  const box = { aspectRatio: String(Math.max(ratio || 16 / 9, 0.95)) };
  return (
    <div className="relative w-full overflow-hidden bg-[#0b0b0d]" style={box}>
      {isVideo ? <video ref={video} src={item.preview} poster={poster} autoPlay loop muted playsInline disablePictureInPicture onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth) setRatio(v.videoWidth / v.videoHeight); }} className="pointer-events-none absolute inset-0 h-full w-full object-cover" style={{ objectPosition: item.previewPosition || "center" }} />
        : isImage ? <img src={item.preview} alt="" draggable={false} onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth) setRatio(i.naturalWidth / i.naturalHeight); }} className="pointer-events-none absolute inset-0 h-full w-full object-cover" style={{ objectPosition: item.previewPosition || "top" }} />
        : fallback}
    </div>
  );
}

export default function PromptSheet({ item, index, count, onStep, onClose, action, extra, links, how, media, t, Icon }) {
  const still = useReducedMotion();
  const y = useMotionValue(still ? 0 : 900);
  const shade = useTransform(y, [0, 560], [1, 0]);
  const drag = useDragControls();
  const panel = useRef(null);
  const body = useRef(null);
  const leaving = useRef(false);
  const [dir, setDir] = useState(0);
  usePageLock();

  useEffect(() => {
    if (!still) { y.set(window.innerHeight); animate(y, 0, SPRING); }
    panel.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const close = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (still) { onClose(); return; }
    animate(y, window.innerHeight, { duration: 0.26, ease: [0.4, 0, 0.9, 0.6] }).then(onClose);
  };
  const x = useMotionValue(0);
  const axis = useRef(null);
  const pan = (_, i) => {
    if (!axis.current) {
      if (Math.hypot(i.offset.x, i.offset.y) < 7) return;
      axis.current = { x: Math.abs(i.offset.x) > Math.abs(i.offset.y), top: body.current?.scrollTop || 0 };
    }
    const a = axis.current;
    if (a.x) { const end = (i.offset.x < 0 && index >= count - 1) || (i.offset.x > 0 && index <= 0); x.set(i.offset.x * (end ? 0.18 : 0.6)); return; }
    const down = i.offset.y - a.top;
    if (body.current) body.current.scrollTop = Math.max(0, a.top - i.offset.y);
    y.set(down > 0 ? down : 0);
  };
  const panEnd = (_, i) => {
    const a = axis.current;
    axis.current = null;
    if (!a) return;
    if (!a.x) { if (y.get() > 110 || (i.velocity.y > 520 && y.get() > 10)) close(); else animate(y, 0, SPRING); return; }
    if (i.offset.x < -52 || i.velocity.x < -480) step(1); else if (i.offset.x > 52 || i.velocity.x > 480) step(-1);
    animate(x, 0, SPRING);
  };
  const step = (d) => { if (index + d < 0 || index + d >= count) return; setDir(d); onStep(d); body.current?.scrollTo({ top: 0 }); };
  useEffect(() => {
    const key = (e) => {
      if (document.querySelector("[data-ai-panel], [data-unlock], [data-exit-offer], [data-winback]")) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const [name, ...rest] = item.title.split(" — ");
  return (
    <div data-prompt-window className="fixed inset-0 z-[60] flex items-end">
      <motion.div aria-hidden="true" onClick={close} className="absolute inset-0 bg-black/80" style={{ opacity: shade }} />
      <motion.div ref={panel} role="dialog" aria-modal="true" aria-label={item.title} tabIndex={-1} className="relative flex max-h-[93dvh] w-full flex-col overflow-hidden rounded-t-[26px] bg-[#101012] text-[#FAFAFA]" style={{ y, outline: "none", borderRadius: "26px 26px 0 0" }}
        drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.03, bottom: 0.9 }}
        onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 520) close(); else animate(y, 0, SPRING); }}>
        <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none]">
          {/* The picture takes the finger both ways: sideways it leaves for the
              next one, down it brings the sheet with it, up it scrolls. */}
          <motion.div className="relative touch-none overflow-hidden" onPan={pan} onPanEnd={panEnd}>
            <motion.div style={{ x }}>
              <AnimatePresence initial={false} custom={dir} mode="popLayout">
                <motion.div key={item.file} custom={dir} variants={still ? undefined : slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}>
                  <Media item={item} {...media(item)} />
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </motion.div>
          <span aria-hidden="true" onPointerDown={(e) => drag.start(e)} className="absolute inset-x-0 top-0 z-10 grid h-9 touch-none place-items-center"><span className="h-[5px] w-10 rounded-full bg-white/80 shadow-[0_1px_6px_rgba(0,0,0,0.5)]" /></span>
          <button type="button" onClick={close} aria-label={t("Back to the gallery", "Retour à la galerie")} className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white"><Icon name="close" className="h-4 w-4" /></button>

          <div className="px-5 pb-6 pt-5">
            <div className="flex items-start justify-between gap-4">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={item.file} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="min-w-0">
                  <h2 className="text-[31px] font-medium leading-[1.02] tracking-[-0.05em] [overflow-wrap:anywhere]">{name}</h2>
                  <p className="mt-1.5 text-[15px] leading-5 text-white/55">{rest.join(" — ") || item.category}</p>
                </motion.div>
              </AnimatePresence>
              <span className="-mr-2 flex flex-none">
                <button type="button" onClick={() => step(-1)} disabled={index <= 0} aria-label={t("Previous prompt", "Prompt précédent")} className="grid h-11 w-11 place-items-center rounded-full text-white transition disabled:opacity-25"><Icon name="arrow" className="h-[18px] w-[18px] rotate-180" /></button>
                <button type="button" onClick={() => step(1)} disabled={index >= count - 1} aria-label={t("Next prompt", "Prompt suivant")} className="grid h-11 w-11 place-items-center rounded-full text-white transition disabled:opacity-25"><Icon name="arrow" className="h-[18px] w-[18px]" /></button>
              </span>
            </div>
            <p className="mt-4 text-[15px] leading-[1.5] text-white/70">{how}</p>
            <div className="mt-5 border-t border-white/[0.09]">
              {links.filter(Boolean).map((l) => {
                const inside = <>{l.label}<Icon name="arrow" className={`h-4 w-4 text-white/55 ${l.out ? "-rotate-45" : ""}`} /></>;
                const look = "flex h-[54px] w-full items-center justify-between border-b border-white/[0.09] text-left text-[16px] font-medium tracking-[-0.015em]";
                return l.href ? <a key={l.id} href={l.href} target="_blank" rel="noopener noreferrer" onClick={l.onClick} className={look}>{inside}</a> : <button key={l.id} type="button" onClick={l.onClick} className={look}>{inside}</button>;
              })}
            </div>
          </div>
        </div>
        {/* always there */}
        <div className="flex-none border-t border-white/[0.09] bg-[#101012] px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3.5">
          <button type="button" onClick={action.onClick} className={`flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full text-[16px] font-semibold tracking-[-0.015em] transition-colors ${action.done ? "bg-white/[0.12] text-white" : "bg-white text-black"}`}>{action.done && <Icon name="check" className="h-4 w-4" />}{action.label}</button>
        </div>
        {extra}
      </motion.div>
    </div>
  );
}
