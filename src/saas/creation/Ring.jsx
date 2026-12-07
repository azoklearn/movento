// Phase 1 of the canvas: a ring of Movento's site templates turning in 3D (CSS
// transforms, one transform written per frame), growing in, then the design
// chosen for this business comes forward while the ring blurs away. Only the
// few tiles facing the viewer play their video.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";

export const isVideo = (u) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(String(u || "")) || /\/video\/upload\//.test(String(u || ""));
const safeUrl = (u) => (/^https?:\/\//i.test(String(u || "")) || String(u || "").startsWith("/") ? String(u) : "");

export const designName = (title) => String(title || "").split(/\s+[—–-]\s+/)[0].trim();

const TILE_W = 240;
const TILE_H = 165;
const GAP = 16;
const PERSPECTIVE = 1500;
const TILT_END = -14;
const TILT_START = -32;
const PLAY_MAX = 5;

export function Media({ src, title, className = "", playing = false, eager = false }) {
  const url = safeUrl(src);
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v || !isVideo(url)) return;
    if (playing) v.play?.().catch(() => {});
    else v.pause?.();
  }, [playing, url, ref]);
  // Until (or unless) the media shows, the tile is a soft gradient with the
  // design's name: never a black box or a broken-image icon.
  const fallback = (
    <div className={`flex items-end bg-[linear-gradient(150deg,rgba(255,106,125,0.22),rgba(194,91,245,0.16)_45%,rgba(124,140,255,0.18))] p-3 ${className}`}>
      <span className="line-clamp-2 text-[13px] font-semibold leading-tight text-white/55">{designName(title)}</span>
    </div>
  );
  if (!url || failed) return fallback;
  if (isVideo(url)) {
    return (
      <div className={`${/\babsolute\b/.test(className) ? "" : "relative "}${className}`}>
        <div className="absolute inset-0">{fallback}</div>
        <video ref={ref} src={`${url}#t=0.1`} muted playsInline loop preload={eager ? "auto" : "metadata"} aria-hidden="true" tabIndex={-1}
          onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" disablePictureInPicture />
      </div>
    );
  }
  return (
    <div className={`${/\babsolute\b/.test(className) ? "" : "relative "}${className}`}>
      <div className="absolute inset-0">{fallback}</div>
      <img src={url} alt="" aria-hidden="true" loading="eager" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)}
        className="absolute inset-0 h-full w-full object-cover" />
    </div>
  );
}

function useBox(ref) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    read();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

// The scale at which the ring, seen in perspective, fills ~90% of the box.
function fitScale(R, w, h) {
  if (!w || !h) return 0.5;
  const width = (k) => {
    const r = k * R;
    return (2 * r * PERSPECTIVE) / (PERSPECTIVE + 0.55 * r) + k * TILE_W * 1.2;
  };
  const height = (k) => k * (TILE_H * 1.6 + 2 * R * Math.sin((-TILT_END * Math.PI) / 180));
  let lo = 0.05;
  let hi = 1.6;
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) / 2;
    if (width(mid) <= w * 1.08 && height(mid) <= h * 0.86) lo = mid; else hi = mid;
  }
  return lo;
}

export default function Ring({ items, chosen, phase, reduced }) {
  const boxRef = useRef(null);
  const scalerRef = useRef(null);
  const ringRef = useRef(null);
  const { w, h } = useBox(boxRef);
  const [front, setFront] = useState(() => new Set());

  const tiles = useMemo(() => {
    const list = (items || []).filter((x) => x && safeUrl(x.preview)).slice(0, 24);
    if (!list.length) return [];
    const out = [...list];
    while (out.length < 16) out.push(...list.slice(0, 16 - out.length));
    return out;
  }, [items]);
  const n = tiles.length;
  const step = n ? 360 / n : 0;
  const R = n ? (n * (TILE_W + GAP)) / (2 * Math.PI) : 0;
  const k = useMemo(() => fitScale(R, w, h), [R, w, h]);

  const kRef = useRef(k);
  kRef.current = k;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    if (!n) return undefined;
    const ring = ringRef.current;
    const scaler = scalerRef.current;
    if (!ring || !scaler) return undefined;
    const apply = (theta, grow, tilt) => {
      scaler.style.transform = `scale(${(kRef.current * grow).toFixed(4)})`;
      ring.style.transform = `translateZ(${(-0.55 * R).toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg) rotateY(${theta.toFixed(2)}deg)`;
    };
    const pickFront = (theta) => {
      if (reduced) return;
      const scored = [];
      for (let i = 0; i < n; i += 1) {
        const c = Math.cos(((i * step + theta) * Math.PI) / 180);
        if (c > 0.72) scored.push([c, i]);
      }
      scored.sort((a, b) => b[0] - a[0]);
      const next = new Set(phaseRef.current === "grow" ? scored.slice(0, PLAY_MAX).map((x) => x[1]) : []);
      setFront((old) => (old.size === next.size && [...next].every((i) => old.has(i)) ? old : next));
    };

    if (reduced) { apply(-step / 2, 1, TILT_END); return undefined; }

    let raf = 0;
    let last = performance.now();
    const t0 = last;
    let theta = 70;
    let speed = 0;
    let lastPick = 0;
    let stopAt = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - t0) / 1000;
      const p = Math.min(1, t / 2.8);
      const ease = 1 - Math.pow(1 - p, 3);
      if (phaseRef.current === "grow") speed = 8 + 75 * Math.exp(-t / 0.9);
      else {
        speed *= Math.pow(0.04, dt);
        if (!stopAt && speed < 0.4) stopAt = now;
      }
      theta -= speed * dt;
      apply(theta, 0.38 + 0.62 * ease, TILT_START + (TILT_END - TILT_START) * ease);
      if (now - lastPick > 300) { lastPick = now; pickFront(theta); }
      if (stopAt) { setFront(new Set()); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // Restarted only when the ring itself changes; the phase is read live.
  }, [n, R, step, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  // When the phase leaves "grow" while the loop already stopped (reduced
  // motion), nothing is playing anyway.
  useEffect(() => { if (phase !== "grow") setFront(new Set()); }, [phase]);

  const focused = phase !== "grow";
  const chosenUrl = safeUrl(chosen?.preview);

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {n > 0 && (
        <motion.div className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: focused ? 0.32 : 1, filter: focused ? "blur(9px)" : "blur(0px)", scale: focused ? 1.05 : 1 }}
          transition={{ duration: reduced ? 0.4 : focused ? 1.1 : 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{ perspective: PERSPECTIVE, perspectiveOrigin: "50% 38%" }}>
          <div className="absolute left-1/2 top-1/2 h-0 w-0" style={{ transformStyle: "preserve-3d" }}>
            <div ref={scalerRef} style={{ transformStyle: "preserve-3d", transform: `scale(${(k * (reduced ? 1 : 0.38)).toFixed(4)})` }}>
              <div ref={ringRef} style={{ transformStyle: "preserve-3d", transform: `translateZ(${-0.55 * R}px) rotateX(${reduced ? TILT_END : TILT_START}deg) rotateY(70deg)` }}>
                {tiles.map((t, i) => (
                  <div key={i} className="absolute" style={{ width: TILE_W, height: TILE_H, left: -TILE_W / 2, top: -TILE_H / 2, transformStyle: "preserve-3d", transform: `rotateY(${i * step}deg) translateZ(${R}px)` }}>
                    <div className="absolute inset-0 overflow-hidden rounded-[12px] bg-[#111114] shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_24px_50px_-20px_rgba(0,0,0,0.9)]" style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
                      <Media src={t.preview} title={t.title} className="h-full w-full" playing={front.has(i)} />
                    </div>
                    <div className="absolute inset-0 flex items-end overflow-hidden rounded-[12px] bg-[linear-gradient(160deg,rgba(124,140,255,0.16),rgba(194,91,245,0.10)_45%,rgba(12,12,16,0.92))] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.10)]"
                      style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
                      <span className="line-clamp-2 text-[13px] font-semibold leading-tight text-white/45">{designName(t.title)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {focused && chosenUrl && (
        <div className="absolute inset-0 grid place-items-center p-6">
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.55, y: 40, rotateX: 18 }}
            animate={phase === "leave" ? { opacity: 0, scale: reduced ? 1 : 1.12, y: 0, rotateX: 0 } : { opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            transition={{ duration: reduced ? 0.35 : phase === "leave" ? 0.55 : 1.05, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-[min(640px,78%)] flex-col items-center gap-4" style={{ transformPerspective: 1200 }}>
            <div className="relative w-full overflow-hidden rounded-[18px] bg-[#111114] shadow-[0_0_0_1px_rgba(255,255,255,0.16),0_50px_120px_-30px_rgba(194,91,245,0.55),0_30px_80px_-30px_rgba(0,0,0,0.95)]" style={{ aspectRatio: "16 / 10" }}>
              <Media src={chosenUrl} title={chosen?.title} className="absolute inset-0 h-full w-full" playing={!reduced} eager />
              <div className="pointer-events-none absolute inset-0 rounded-[18px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.10)]" />
            </div>
            {chosen?.title && (
              <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-black/60 px-3.5 py-1.5 text-[12px] font-medium text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] backdrop-blur-md">
                <span className="h-1.5 w-1.5 flex-none rounded-full bg-[linear-gradient(120deg,#FF6A7D,#C25BF5,#7C8CFF)]" />
                <span className="truncate">Modèle retenu · <span className="text-white">{designName(chosen.title)}</span></span>
              </span>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}
