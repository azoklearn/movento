import React, { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

// The one frame of every window that opens over a page: a sheet that comes up
// from the bottom on a phone and follows the finger back down, a panel in the
// middle of a wider screen. `shots` stands a few prints of real sites behind
// its top edge. `children` may be a function: it gets `close`, which plays the
// way out before `onClose` runs.
export const SHOTS = Array.from({ length: 19 }, (_, i) => `/shots/${String(i).padStart(2, "0")}.jpg`);
const SPRING = { type: "spring", stiffness: 420, damping: 40, mass: 0.9 };
const EASE = [0.22, 1, 0.36, 1];

// The page under a window: held still while any of them is open, and given back
// as it was once the last one has closed, in whatever order they do.
let held = 0;
let asWas = null;
export function usePageLock(on = true) {
  useEffect(() => {
    if (!on) return undefined;
    const html = document.documentElement;
    if (!held) {
      asWas = { o: html.style.overflow, p: html.style.paddingRight };
      const bar = window.innerWidth - html.clientWidth;
      html.style.overflow = "hidden";
      if (bar > 0) html.style.paddingRight = `${bar}px`;
    }
    held += 1;
    return () => {
      held -= 1;
      if (!held) { html.style.overflow = asWas.o; html.style.paddingRight = asWas.p; }
    };
  }, [on]);
}

const FAN = [
  { x: "-50%", y: 0, r: -7, w: "50%", left: "24%" },
  { x: "-50%", y: 6, r: 6, w: "50%", left: "76%" },
  { x: "-50%", y: -16, r: -1.5, w: "54%", left: "50%" },
];
export function PrintFan({ shots, className = "" }) {
  const still = useReducedMotion();
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-6 bottom-full h-[92px] ${className}`}>
      {shots.slice(0, 3).map((i, n) => {
        const f = FAN[n];
        return (
          <motion.div key={i} className="absolute top-0 bg-white p-[5px] shadow-[0_10px_30px_rgba(0,0,0,0.5)]" style={{ left: f.left, width: f.w, x: f.x, zIndex: n }}
            initial={still ? false : { y: 120, rotate: 0 }} animate={{ y: f.y, rotate: f.r }} transition={{ type: "spring", stiffness: 210, damping: 21, delay: 0.16 + n * 0.06 }}>
            <img src={SHOTS[i]} alt="" width="560" height="294" decoding="async" className="block w-full" />
          </motion.div>
        );
      })}
    </div>
  );
}

// The sheets open, the last one on top: the keyboard is that one's alone.
const stack = [];
// full: on a phone as well the window stands in the middle, as wide as the screen
// and nearly as high, round at its four corners. It is not pulled down: its
// cross, "back", or a touch above or below it closes it. Its bottom edge is left
// to its content.
export default function Sheet({ onClose, label, children, shots, z = "z-[90]", width = "sm:max-w-[460px]", full = false, ...rest }) {
  const still = useReducedMotion();
  const [phone] = useState(() => !full && typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches);
  const panel = useRef(null);
  const drag = useDragControls();
  const y = useMotionValue(phone && !still ? 900 : 0);
  const shade = useTransform(y, [0, 520], [1, 0]);
  const fade = useMotionValue(still ? 1 : 0);
  const leaving = useRef(false);
  usePageLock();

  useEffect(() => {
    const back = document.activeElement;
    if (!still) {
      if (phone) { y.set(panel.current?.offsetHeight || 700); animate(y, 0, SPRING); }
      animate(fade, 1, { duration: 0.28, ease: "easeOut" });
    }
    panel.current?.focus({ preventScroll: true });
    return () => { back?.focus?.({ preventScroll: true }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = useCallback((after) => {
    if (leaving.current) return;
    leaving.current = true;
    const end = () => { onClose?.(); if (typeof after === "function") after(); };
    if (still) { end(); return; }
    animate(fade, 0, { duration: 0.2 });
    if (phone) animate(y, (panel.current?.offsetHeight || 700) + 120, { duration: 0.26, ease: [0.4, 0, 0.9, 0.6] }).then(end);
    else setTimeout(end, 190);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);

  useEffect(() => {
    stack.push(panel);
    return () => { stack.splice(stack.indexOf(panel), 1); };
  }, []);
  useEffect(() => {
    const key = (e) => {
      if (stack[stack.length - 1] !== panel) return;
      if (e.key === "Escape") { e.stopPropagation(); close(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const all = [...panel.current.querySelectorAll("a[href],button:not([disabled]),input:not([disabled])")].filter((el) => el.offsetParent !== null);
      if (!all.length) return;
      const [first, last] = [all[0], all[all.length - 1]];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [close]);

  return (
    <div className={`fixed inset-0 ${z} flex justify-center sm:items-center sm:p-4 ${full ? "items-center" : "items-end"}`} {...rest}>
      <motion.div aria-hidden="true" onClick={() => close()} className="absolute inset-0" style={{ opacity: fade }}>
        <motion.div className={`absolute inset-0 ${full ? "bg-black/[0.98] sm:bg-black/75" : "bg-black/75"}`} style={{ opacity: phone ? shade : 1 }} />
      </motion.div>
      <motion.div
        className={`relative w-full ${width}`}
        style={phone ? { y } : { opacity: fade }}
        initial={phone || still ? false : { y: 22, scale: 0.975 }} animate={phone ? undefined : { y: 0, scale: 1 }} transition={{ duration: 0.5, ease: EASE }}
        drag={phone ? "y" : false} dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.04, bottom: 0.9 }}
        onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 520) close(); else animate(y, 0, SPRING); }}
      >
        {shots && <PrintFan shots={shots} />}
        <div ref={panel} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} style={{ outline: "none", borderRadius: phone ? "26px 26px 0 0" : 24 }}
          className={`relative z-10 ${full ? "max-h-[calc(100dvh-16px)] bg-[#0a0a0a] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] lg:bg-[#101012]" : "max-h-[86dvh] rounded-t-[26px] bg-[#101012] pb-[max(20px,env(safe-area-inset-bottom))] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_-20px_60px_rgba(0,0,0,0.5)] sm:pb-2"} overflow-y-auto overscroll-contain text-[#FAFAFA] outline-none [scrollbar-width:none] sm:max-h-[90dvh] sm:rounded-[24px] sm:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09),0_40px_100px_-20px_rgba(0,0,0,0.9)]`}>
          {/* The part a finger pulls the sheet down by. */}
          {!full && <div onPointerDown={(e) => phone && drag.start(e)} className="sticky top-0 z-10 -mb-3 grid h-8 touch-none place-items-center bg-[linear-gradient(#101012_60%,transparent)] sm:hidden"><span className="h-1 w-9 rounded-full bg-white/20" /></div>}
          {typeof children === "function" ? children(close) : children}
        </div>
      </motion.div>
    </div>
  );
}
