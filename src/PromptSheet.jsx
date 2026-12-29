import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { usePageLock } from "./Sheet.jsx";

// An open prompt on a phone: the whole screen. The sites stand on a drum the
// finger turns, up and down or sideways: the open one in front, playing, the
// one before and the next leaning away above and below it. Its name under it,
// then the buttons, always in sight.
const SPRING = { type: "spring", stiffness: 420, damping: 40, mass: 0.9 };
const ROLL = { type: "spring", stiffness: 190, damping: 27, mass: 0.9 };
const GAP = 12;

function Card({ item, at, middle, pos, radius, width, height, playing, media, onClick, label }) {
  const angle = useTransform(pos, (p) => (middle(at) - middle(p)) / radius);
  const transform = useTransform(angle, (a) => `translate(-50%, -50%) translateZ(${-radius}px) rotateX(${-a}rad) translateZ(${radius}px)`);
  const seen = useTransform(angle, (a) => (Math.abs(a) > 1.4 ? "hidden" : "visible"));
  const dark = useTransform(angle, (a) => Math.min(0.7, Math.abs(a) * 0.58));
  const { poster, isVideo, isImage, fallback } = media(item);
  const [moving, setMoving] = useState(false);
  const [failed, setFailed] = useState(false);
  const clip = useRef(null);
  useEffect(() => {
    const v = clip.current;
    if (!playing) { setMoving(false); return; }
    if (v) { v.muted = true; v.play?.().catch(() => {}); }
  }, [playing]);
  const place = { objectPosition: item.previewPosition || (isVideo ? "center" : "top") };
  return (
    <motion.div className="absolute left-1/2 top-1/2 overflow-hidden rounded-[18px] bg-[#0b0b0d]" style={{ width, height, transform, visibility: seen, backfaceVisibility: "hidden" }}>
      {poster ? <img src={poster} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-cover" style={place} />
        : isImage ? <img src={item.preview} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-cover" style={place} /> : fallback}
      {playing && isVideo && !failed && <video ref={clip} src={item.preview} autoPlay loop muted playsInline disablePictureInPicture onPlaying={() => setMoving(true)} onError={() => setFailed(true)} className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${moving || !poster ? "opacity-100" : "opacity-0"}`} style={place} />}
      {/* The still is a light copy: in front, the picture itself. */}
      {playing && poster && isImage && <img src={item.preview} alt="" draggable={false} onLoad={() => setMoving(true)} className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${moving ? "opacity-100" : "opacity-0"}`} style={place} />}
      <motion.span aria-hidden="true" className="absolute inset-0 bg-black" style={{ opacity: dark }} />
      <span aria-hidden="true" className="absolute inset-0 rounded-[18px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]" />
      {onClick && <button type="button" onClick={onClick} aria-label={label} className="pointer-events-auto absolute inset-0" />}
    </motion.div>
  );
}

export default function PromptSheet({ item, index: place, count, itemAt, onStep, onClose, action, extra, links, how, media, t, Icon }) {
  const still = useReducedMotion();
  // The drum has no end: the first prompt follows the last. `index` counts on
  // past either end, `place` is where the open one stands in the list.
  const ring = count > 5;
  const turned = useRef(place);
  if (ring) {
    const by = (((place - turned.current) % count) + count) % count;
    turned.current += by > count / 2 ? by - count : by;
  } else turned.current = place;
  const index = turned.current;
  const y = useMotionValue(0);
  const drag = useDragControls();
  const panel = useRef(null);
  const zone = useRef(null);
  const leaving = useRef(false);
  const [room, setRoom] = useState(null);
  const [settled, setSettled] = useState(index);
  usePageLock();

  // The drum, in "prompts": 12.4 is prompt 12 with 13 on its way.
  const pos = useMotionValue(still ? index : index - 1.35);
  useLayoutEffect(() => {
    const box = zone.current;
    const measure = () => setRoom({ w: box.clientWidth, h: box.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    if (!still) { y.set(window.innerHeight); animate(y, 0, SPRING); }
    panel.current?.focus({ preventScroll: true });
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    // The clip starts once the drum has come to rest on it.
    const timer = setTimeout(() => setSettled(index), 260);
    if (still || Math.abs(pos.get() - index) > 2.5) { pos.set(index); return () => clearTimeout(timer); }
    const roll = animate(pos, index, ROLL);
    return () => { clearTimeout(timer); roll.stop(); };
  }, [index, still, pos]);

  const at = (i) => (i === index ? item : ring ? itemAt(((i % count) + count) % count) : i >= 0 && i < count ? itemAt(i) : null);
  const width = room ? Math.min(room.w - 36, room.h * 1.12) : 0;
  const tall = (i) => width / Math.min(2, Math.max(1.2, media(at(i) || item).ratio || 1.6));
  const radius = Math.max(1, width * 0.68, room ? room.h * 0.55 : 0);
  // How far down the drum's face a prompt's middle is, from the open one's.
  const whole = (i) => {
    let far = 0;
    for (let k = index; k < i; k++) far += (tall(k) + tall(k + 1)) / 2 + GAP;
    for (let k = index; k > i; k--) far -= (tall(k) + tall(k - 1)) / 2 + GAP;
    return far;
  };
  const middle = (p) => { const low = Math.floor(p), part = p - low; return part ? whole(low) * (1 - part) + whole(low + 1) * part : whole(low); };

  const close = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (still) { onClose(); return; }
    animate(y, window.innerHeight, { duration: 0.26, ease: [0.4, 0, 0.9, 0.6] }).then(onClose);
  };
  const step = (d) => { if (!at(index + d)) return false; onStep(d); return true; };
  const axis = useRef("");
  const pan = (_, i) => {
    if (!axis.current) {
      if (Math.hypot(i.offset.x, i.offset.y) < 6) return;
      axis.current = Math.abs(i.offset.x) > Math.abs(i.offset.y) ? "x" : "y";
      pos.stop();
    }
    const by = -i.offset[axis.current] / (axis.current === "x" ? width * 0.8 : tall(index));
    const end = !at(index + Math.sign(by));
    pos.set(index + Math.max(-1.1, Math.min(1.1, by * (end ? 0.18 : 1))));
  };
  const panEnd = (_, i) => {
    const a = axis.current;
    axis.current = "";
    if (!a) return;
    const d = i.offset[a] < -44 || i.velocity[a] < -420 ? 1 : i.offset[a] > 44 || i.velocity[a] > 420 ? -1 : 0;
    if (!d || !step(d)) animate(pos, index, ROLL);
  };
  useEffect(() => {
    const key = (e) => {
      if (document.querySelector("[data-ai-panel], [data-unlock], [data-exit-offer], [data-winback]")) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowRight" || e.key === "ArrowDown") step(1); else if (e.key === "ArrowLeft" || e.key === "ArrowUp") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const [name, ...rest] = item.title.split(" — ");
  const { poster } = media(item);
  const side = "flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-white/[0.1] px-2 text-[clamp(12.5px,3.7vw,15px)] font-medium tracking-[-0.015em] text-white transition-colors active:bg-white/[0.18]";
  return (
    <motion.div ref={panel} data-prompt-window role="dialog" aria-modal="true" aria-label={item.title} tabIndex={-1} className="fixed inset-x-0 top-0 z-[60] flex h-[100dvh] flex-col overflow-hidden bg-black text-[#FAFAFA]" style={{ y, outline: "none" }}
      drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.9 }}
      onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 520) close(); else animate(y, 0, SPRING); }}>
      {/* The design's own colours, behind it. */}
      <AnimatePresence initial={false}>
        {poster && <motion.img key={item.file} src={poster} alt="" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 0.42 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="pointer-events-none absolute inset-x-0 top-0 h-[66%] w-full scale-125 object-cover blur-[56px]" />}
      </AnimatePresence>
      <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.35),transparent_22%,rgba(0,0,0,0.25)_42%,#000_68%)]" />

      <motion.div ref={zone} onPan={pan} onPanEnd={panEnd} className="relative min-h-0 flex-1 touch-none select-none overflow-hidden [mask-image:linear-gradient(transparent,#000_13%,#000_87%,transparent)]" style={{ perspective: 1000 }}>
        {/* The leaning cards are behind this plane: it lets the finger through. */}
        <div className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]">
          {room && [-2, -1, 0, 1, 2].map((d) => index + d).filter((i) => at(i)).map((i) => (
            <Card key={at(i).file} item={at(i)} at={i} middle={middle} pos={pos} radius={radius} width={width} height={tall(i)} media={media} playing={i === index && settled === index}
              onClick={i === index ? undefined : () => step(Math.sign(i - index))} label={i < index ? t("Previous prompt", "Prompt précédent") : t("Next prompt", "Prompt suivant")} />
          ))}
        </div>
      </motion.div>
      <span aria-hidden="true" onPointerDown={(e) => drag.start(e)} className="absolute inset-x-0 top-0 z-10 grid h-[calc(34px+env(safe-area-inset-top))] touch-none place-items-end justify-center pb-3"><span className="h-[5px] w-10 rounded-full bg-white/60" /></span>
      <button type="button" onClick={close} aria-label={t("Back to the gallery", "Retour à la galerie")} className="absolute right-3 top-[calc(12px+env(safe-area-inset-top))] z-10 grid h-11 w-11 place-items-center rounded-full bg-black/70 text-white"><Icon name="close" className="h-4 w-4" /></button>

      <div className="relative flex-none px-5 pb-[max(18px,env(safe-area-inset-bottom))] pt-1 text-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={item.file} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            <h2 className={`font-medium leading-[1.02] tracking-[-0.055em] [overflow-wrap:anywhere] [text-wrap:balance] ${name.length > 16 ? "text-[30px]" : "text-[40px]"}`}>{name}</h2>
            <p className="mt-2 text-[16px] leading-5 tracking-[-0.01em] text-white/70">{rest.join(" — ") || item.category}</p>
          </motion.div>
        </AnimatePresence>
        <p className="mx-auto mt-3 max-w-[330px] text-[14px] leading-[1.45] text-white/60 [text-wrap:balance] [@media(max-height:560px)]:hidden">{how}</p>
        <button type="button" onClick={action.onClick} className={`mt-5 flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full text-[17px] font-semibold tracking-[-0.02em] transition-colors ${action.done ? "bg-white/[0.12] text-white" : "bg-white text-black"}`}>{action.done && <Icon name="check" className="h-4 w-4" />}{action.label}</button>
        <div className="mt-2 flex flex-wrap gap-2">
          {links.filter(Boolean).map((l) => {
            const look = `${side} ${l.wide ? "basis-full" : ""}`;
            return l.href ? <a key={l.id} href={l.href} target="_blank" rel="noopener noreferrer" onClick={l.onClick} className={look}>{l.label}{l.out && <Icon name="arrow" className="h-3.5 w-3.5 -rotate-45 text-white/70" />}</a> : <button key={l.id} type="button" onClick={l.onClick} className={look}>{l.label}</button>;
          })}
        </div>
      </div>
      {extra}
    </motion.div>
  );
}
