// The night sky shared by the sign-up, the sign-in and the explorer: a field
// of stars in plain SVG, the 3D Earth loaded on demand, and the point of a
// French town from the IGN geocoder.
import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";

const Earth = lazy(() => import("./Earth.jsx"));
// Fetches the globe's code (and so three.js) and its image ahead of time.
export function preloadEarth() {
  import("./Earth.jsx").then((m) => m.preloadTexture?.()).catch(() => {});
}

// Should its code fail to load (offline, a new deploy), the page goes on
// without the globe.
class Quiet extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// The Earth, appearing once its code is in. Same props as Earth.jsx.
export function Globe(props) {
  return (
    <Quiet onFail={props.onArrive}>
      <Suspense fallback={null}>
        <Earth {...props} />
      </Suspense>
    </Quiet>
  );
}

// A seeded random, so the sky is the same from one visit to the next.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A few hundred stars: most tiny and faint, some brighter, a few twinkling.
export function Starfield({ count = 420, seed = 7, className = "" }) {
  const stars = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, (_, i) => {
      const big = r() > 0.93;
      return {
        x: (r() * 100).toFixed(2), y: (r() * 100).toFixed(2),
        size: big ? 0.9 + r() * 0.6 : 0.35 + r() * 0.45,
        o: big ? 0.65 + r() * 0.35 : 0.18 + r() * 0.42,
        tint: r() > 0.85 ? (r() > 0.5 ? "#cfdcff" : "#ffe9d6") : "#ffffff",
        twinkle: big && i % 3 === 0,
        delay: (r() * 6).toFixed(2),
      };
    });
  }, [count, seed]);
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <style>{"@keyframes mv-star{0%,100%{opacity:var(--o)}50%{opacity:calc(var(--o)*0.25)}}.mv-star-t{animation:mv-star 5s ease-in-out infinite}@media (prefers-reduced-motion: reduce){.mv-star-t{animation:none}}"}</style>
      <svg className="absolute inset-0 h-full w-full">
        {stars.map((s, i) => (
          <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.size} fill={s.tint} opacity={s.o}
            className={s.twinkle ? "mv-star-t" : undefined} style={s.twinkle ? { "--o": s.o, animationDelay: `${s.delay}s` } : undefined} />
        ))}
      </svg>
    </div>
  );
}

// A French town's point, {lat, lon}, or null (unknown, offline, slow).
const points = new Map();
const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export async function cityPoint(city) {
  const key = fold(city);
  if (key.length < 2) return null;
  if (points.has(key)) return points.get(key);
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => ctrl?.abort(), 5000);
  try {
    const r = await fetch(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(city.trim())}&type=municipality&limit=1`, { signal: ctrl?.signal });
    if (!r.ok) return null;
    const [lon, lat] = (await r.json())?.features?.[0]?.geometry?.coordinates || [];
    const point = Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
    if (point) points.set(key, point);
    return point;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function useCityPoint(city) {
  const [point, setPoint] = useState(() => points.get(fold(city)) || null);
  useEffect(() => {
    let live = true;
    cityPoint(city).then((p) => { if (live) setPoint(p); });
    return () => { live = false; };
  }, [city]);
  return point;
}
