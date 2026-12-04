// /app/explorer: a city + a trade -> the businesses with no website
// (OpenStreetMap data). The search plays as a short sequence over the whole
// screen while the real request runs: a starry stage, a globe turning to the
// city, the map with a radar, then the results on the map. The sequence never
// outlasts the request by more than about 1.5 s.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import createGlobe from "cobe";
import { SAAS_TRADES, tradeLabel } from "../../shared/saas-config.js";
import { euroRange, saas } from "./api.js";
import { Badge, Button, Card, ErrorNote, Spinner } from "./ui.jsx";
import { Icon, UpgradeCard, tradeColor, useApp } from "./AppShell.jsx";
import { SearchBar, validTrade } from "./SearchBar.jsx";

const STATUS_COLOR = { none: "#FF6A7D", social: "#8E9BFF" };
const FILTERS = [
  { id: "all", label: "Tous" },
  { id: "none", label: "Pas de site" },
  { id: "social", label: "Réseaux sociaux" },
];
const EASE = [0.22, 1, 0.36, 1];
const FRANCE = { lat: 46.6, lon: 2.4 };
// The area searched around a town with no boundary (api/_leads.js: 4 km).
const AREA_M = 4000;
const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const parisMonth = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);
const hasPoint = (l) => Number.isFinite(l?.lat) && Number.isFinite(l?.lon);
const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);
const telOf = (phone) => String(phone || "").replace(/[^\d+]/g, "");
const plural = (n, one, many) => `${fmt(n)} ${n > 1 ? many : one}`;
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

// Metres between two points (haversine), for the size of the area on the map.
function distance(a, b) {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
const median = (xs) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

// The city's point: from the search answer, else the middle of its businesses.
function placeOf(data) {
  const p = data?.place;
  if (Number.isFinite(p?.lat) && Number.isFinite(p?.lon)) return { lat: p.lat, lon: p.lon };
  const pts = (data?.leads || []).filter(hasPoint);
  if (!pts.length) return null;
  return { lat: median(pts.map((l) => l.lat)), lon: median(pts.map((l) => l.lon)) };
}

// The radius that holds most businesses found, so the radar circles them.
function areaOf(center, leads) {
  const d = leads.filter(hasPoint).map((l) => distance(center, l)).sort((a, b) => a - b);
  if (d.length < 3) return AREA_M;
  return Math.min(12000, Math.max(1500, d[Math.floor(d.length * 0.85)] * 1.15));
}

// The city's point before the answer comes back, for the globe and the map.
const geoCache = new Map();
async function geocode(city) {
  const key = fold(city);
  if (geoCache.has(key)) return geoCache.get(key);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=fr&accept-language=fr&q=${encodeURIComponent(city)}`;
    const r = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined });
    const p = (await r.json())?.[0];
    const point = p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon)) ? { lat: Number(p.lat), lon: Number(p.lon) } : null;
    if (point) geoCache.set(key, point);
    return point;
  } catch { return null; }
}

function useDesktop() {
  const q = "(min-width: 1024px)";
  const [on, setOn] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setOn(m.matches);
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  return on;
}

const STAGE_CSS = `
.mv-stars{background-color:#050508;background-image:
radial-gradient(1.5px 1.5px at 23px 41px,rgba(255,255,255,.9),transparent 70%),
radial-gradient(1.2px 1.2px at 131px 87px,rgba(255,255,255,.7),transparent 70%),
radial-gradient(1.8px 1.8px at 71px 163px,rgba(210,200,255,.95),transparent 70%),
radial-gradient(1.2px 1.2px at 197px 13px,rgba(255,255,255,.6),transparent 70%),
radial-gradient(1.2px 1.2px at 59px 227px,rgba(255,255,255,.5),transparent 70%),
radial-gradient(1.5px 1.5px at 167px 199px,rgba(190,200,255,.8),transparent 70%),
radial-gradient(1px 1px at 101px 121px,rgba(255,255,255,.55),transparent 70%);
background-size:239px 241px,239px 241px,239px 241px,311px 307px,311px 307px,173px 179px,127px 131px}
.mv-stars-glow{background:radial-gradient(60% 45% at 50% 55%,rgba(124,140,255,.13),transparent 70%),radial-gradient(40% 35% at 20% 15%,rgba(194,91,245,.08),transparent 70%)}
@keyframes mv-twinkle{0%,100%{opacity:.55}50%{opacity:1}}
.mv-twinkle{animation:mv-twinkle 4.5s ease-in-out infinite}
.mv-map{background:#0b0b10;font-family:inherit}
.mv-map .leaflet-tile-pane{filter:invert(100%) hue-rotate(180deg) brightness(88%) contrast(90%) saturate(45%)}
.mv-map .leaflet-control-attribution{background:rgba(0,0,0,.6);color:rgba(255,255,255,.55);font-size:10px;padding:1px 6px;border-top-left-radius:8px}
.mv-map .leaflet-control-attribution a{color:rgba(255,255,255,.75)}
.mv-map .leaflet-bar{border:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);border-radius:14px;overflow:hidden}
.mv-map .leaflet-bar a{background:#0c0c0e;color:#fff;border-bottom:1px solid rgba(255,255,255,.1);width:38px;height:38px;line-height:38px}
.mv-map .leaflet-bar a:hover{background:#18181b}
.mv-map .leaflet-tooltip{background:#0c0c0e;color:#fff;border:0;border-radius:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);font-size:12px;font-weight:600;padding:4px 9px}
.mv-map .leaflet-tooltip-top:before{border-top-color:#0c0c0e}
.mv-pin-icon{background:none;border:0}
.mv-pin{display:block;width:28px;height:36px;transform-origin:50% 100%}
.mv-pin.drop{animation:mv-drop .6s cubic-bezier(.2,.9,.3,1.2) both}
.mv-pin svg{display:block;width:28px;height:36px;transform-origin:50% 100%;transition:transform .2s ease;filter:drop-shadow(0 6px 8px rgba(0,0,0,.55))}
.mv-pin.is-active svg{transform:scale(1.32)}
.mv-pin:hover svg{transform:scale(1.15)}
.mv-pin.is-active:hover svg{transform:scale(1.32)}
@keyframes mv-drop{0%{transform:translateY(-38px) scale(.5);opacity:0}55%{opacity:1}78%{transform:translateY(2px) scale(1.04)}100%{transform:none;opacity:1}}
.mv-pop .leaflet-popup-content-wrapper{background:transparent;box-shadow:none;padding:0;border-radius:22px}
.mv-pop .leaflet-popup-content{margin:0;width:auto!important;line-height:inherit;font-size:inherit}
.mv-pop .leaflet-popup-tip{background:#0e0e12;box-shadow:none}
.mv-pop a.leaflet-popup-close-button{display:none}
.mv-pop .leaflet-popup-content p{margin:0}
.mv-pop .leaflet-popup-content a{color:revert-layer}
@keyframes mv-sweep{to{transform:rotate(360deg)}}
@keyframes mv-ping{0%{transform:scale(.6);opacity:.9}100%{transform:scale(2.6);opacity:0}}
@keyframes mv-dots{0%,20%{opacity:.2}50%{opacity:1}100%{opacity:.2}}
.mv-dot1{animation:mv-dots 1.2s infinite}.mv-dot2{animation:mv-dots 1.2s .2s infinite}.mv-dot3{animation:mv-dots 1.2s .4s infinite}
@media (prefers-reduced-motion: reduce){.mv-pin.drop{animation:none}.mv-twinkle{animation:none}.mv-dot1,.mv-dot2,.mv-dot3{animation:none;opacity:.8}}
`;

// ---------------------------------------------------------------- the globe

// cobe's angles for a point: phi turns the globe, theta tilts it.
const anglesOf = ({ lat, lon }) => [Math.PI - ((lon * Math.PI) / 180 - Math.PI / 2), (lat * Math.PI) / 180];
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// The dotted globe turning to the city. `onArrive` once it faces the city (or
// at once when WebGL is missing). `hurry` shortens the turn when the answer is in.
function Globe({ coords, hurry, onArrive, city }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const live = useRef({ coords, hurry, onArrive });
  live.current = { coords, hurry, onArrive };
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    const size = Math.max(200, Math.round(el.offsetWidth));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const first = live.current.coords || FRANCE;
    const [tp, tt] = anglesOf(first);
    const s = { phi: tp - 2.5, theta: 0.08, from: null, to: null, t0: 0, dur: 0, key: "", hurried: false, done: false };
    let globe;
    try {
      globe = createGlobe(canvas.current, {
        devicePixelRatio: dpr, width: size * dpr, height: size * dpr,
        phi: s.phi, theta: s.theta, dark: 1, diffuse: 1.3, scale: 1,
        mapSamples: 18000, mapBrightness: 3.6, mapBaseBrightness: 0.04,
        baseColor: [0.42, 0.45, 1], markerColor: [1, 0.42, 0.52], glowColor: [0.42, 0.36, 0.95],
        markers: [{ location: [first.lat, first.lon], size: 0.075 }],
        markerElevation: 0.01, opacity: 0.92,
      });
    } catch {
      globe = null;
    }
    if (!globe) { live.current.onArrive?.(); return undefined; }

    const plan = (point, dur) => {
      const [p, t] = anglesOf(point);
      // The same place, a whole turn nearer to where the globe is now.
      const near = p + 2 * Math.PI * Math.round((s.phi - p) / (2 * Math.PI));
      s.from = [s.phi, s.theta]; s.to = [near < s.phi - 0.3 ? near + 2 * Math.PI : near, t]; s.t0 = now(); s.dur = dur;
    };
    s.key = `${first.lat},${first.lon}`;
    plan(first, 1700);

    let raf = 0;
    const frame = () => {
      const c = live.current.coords;
      const key = c ? `${c.lat},${c.lon}` : s.key;
      if (key !== s.key && c && !s.done) {
        s.key = key;
        const left = Math.max(450, s.dur - (now() - s.t0));
        plan(c, live.current.hurry ? 300 : left);
        globe.update({ markers: [{ location: [c.lat, c.lon], size: 0.075 }] });
      }
      if (live.current.hurry && !s.hurried && !s.done) {
        s.hurried = true;
        const left = s.dur - (now() - s.t0);
        if (left > 300) plan(live.current.coords || FRANCE, 300);
      }
      const k = Math.min(1, (now() - s.t0) / s.dur);
      const e = easeInOut(k);
      s.phi = s.from[0] + (s.to[0] - s.from[0]) * e;
      s.theta = s.from[1] + (s.to[1] - s.from[1]) * e;
      // Still turning a little once there, so it never looks frozen.
      globe.update({ phi: s.done ? s.phi + (now() - s.doneAt) * 0.00004 : s.phi, theta: s.theta });
      if (k >= 1 && !s.done) {
        s.done = true; s.doneAt = now();
        setArrived(true);
        live.current.onArrive?.();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); globe.destroy(); };
  }, []);

  return (
    <div ref={wrap} className="relative aspect-square w-[min(88vw,68vh,620px)]">
      <div aria-hidden="true" className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(124,140,255,0.16),transparent_68%)] blur-2xl" />
      <canvas ref={canvas} className="relative h-full w-full" style={{ contain: "layout paint size" }} />
      <AnimatePresence>
        {arrived && (
          <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}
            className="pointer-events-none absolute left-1/2 top-1/2 ml-3 mt-3 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0B0B10] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8)]">
            <Icon name="pin" className="h-4 w-4 text-[#C25BF5]" strokeWidth={2} />{city}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------- the map

const PIN_SVG = (color) => `<svg viewBox="0 0 28 36" aria-hidden="true"><path d="M14 34.5s10.5-10.9 10.5-19.2A10.5 10.5 0 0 0 3.5 15.3C3.5 23.6 14 34.5 14 34.5z" fill="${color}" stroke="#fff" stroke-width="2"/><circle cx="14" cy="15" r="4" fill="#fff"/></svg>`;

// The size of the area on screen: about a third of the shorter side.
function zoomFor(m, lat, radius) {
  const size = m.getSize();
  const px = Math.max(80, Math.min(size.x, size.y) * (size.x < 640 ? 0.42 : 0.34));
  return Math.max(4, Math.min(16, Math.log2((156543.03392 * Math.cos((lat * Math.PI) / 180) * px) / radius)));
}

function StageMap({ center, radius, leads, revealed, phase, selected, onSelect, popupEl, desktop, fitKey, padding, reduced, onRing }) {
  const box = useRef(null);
  const map = useRef(null);
  const markers = useRef(new Map());
  const area = useRef(null);
  const popup = useRef(null);
  const closing = useRef(false);
  const placed = useRef(null);
  const live = useRef({});
  live.current = { onSelect, onRing, center, radius };

  useEffect(() => {
    const m = L.map(box.current, { zoomControl: false, zoomSnap: 0.25, zoomDelta: 0.5, scrollWheelZoom: false, dragging: false, touchZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 19 }).addTo(m);
    m.attributionControl.setPrefix(false);
    m.setView([FRANCE.lat, FRANCE.lon], 5.5, { animate: false });
    const ring = () => {
      const { center: c, radius: r, onRing: cb } = live.current;
      if (!cb || !c) return;
      const p = m.latLngToContainerPoint([c.lat, c.lon]);
      const b = L.latLng(c.lat, c.lon).toBounds(r * 2);
      const e = m.latLngToContainerPoint([c.lat, b.getEast()]);
      cb({ x: p.x, y: p.y, r: Math.abs(e.x - p.x) });
    };
    m.on("move zoom resize", ring);
    map.current = m;
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { m.invalidateSize(); ring(); }) : null;
    ro?.observe(box.current);
    return () => { ro?.disconnect(); m.remove(); map.current = null; markers.current.clear(); };
  }, []);

  // Centred on the city, the area a third of the screen, until the results.
  useEffect(() => {
    const m = map.current;
    if (!m || !center || phase === "results") return;
    const key = `${center.lat},${center.lon},${Math.round(radius)}`;
    if (placed.current === key) return;
    const z = zoomFor(m, center.lat, radius);
    if (placed.current && !reduced) m.flyTo([center.lat, center.lon], z, { duration: 0.8 });
    else m.setView([center.lat, center.lon], z, { animate: false });
    placed.current = key;
  }, [center, radius, phase, reduced]);

  // The map becomes the user's once the results are in.
  useEffect(() => {
    const m = map.current;
    if (!m || phase !== "results") return;
    for (const h of ["dragging", "touchZoom", "doubleClickZoom", "scrollWheelZoom", "boxZoom", "keyboard"]) m[h]?.enable();
    const zoom = L.control.zoom({ position: "bottomright", zoomInTitle: "Zoomer", zoomOutTitle: "Dézoomer" });
    if (desktop) zoom.addTo(m);
    return () => { zoom.remove(); };
  }, [phase, desktop]);

  // The searched area, a faint circle under the pins once the radar is gone.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    area.current?.remove();
    area.current = null;
    if (phase === "results" && center) {
      area.current = L.circle([center.lat, center.lon], { radius, color: "#8E9BFF", weight: 1.2, opacity: 0.55, fillColor: "#7C8CFF", fillOpacity: 0.05, interactive: false }).addTo(m);
    }
  }, [phase, center, radius]);

  // Pins: nearest first while the count runs, each dropping in.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const c = center || FRANCE;
    const pts = leads.filter(hasPoint).map((l) => ({ l, d: distance(c, l) })).sort((a, b) => a.d - b.d);
    const keep = new Set();
    pts.forEach(({ l }, i) => {
      if (i >= revealed) return;
      keep.add(l.id);
      if (markers.current.has(l.id)) return;
      const color = STATUS_COLOR[l.status] || "#FF6A7D";
      const icon = L.divIcon({ className: "mv-pin-icon", html: `<span class="mv-pin drop">${PIN_SVG(color)}</span>`, iconSize: [28, 36], iconAnchor: [14, 35], popupAnchor: [0, -34] });
      const mk = L.marker([l.lat, l.lon], { icon, title: l.name, alt: l.name, riseOnHover: true, keyboard: true });
      const tip = document.createElement("span");
      tip.textContent = l.name;
      if (desktop) mk.bindTooltip(tip, { direction: "top", offset: [0, -34] });
      mk.on("click", () => live.current.onSelect(l.id, "map"));
      mk.addTo(m);
      markers.current.set(l.id, mk);
    });
    for (const [id, mk] of markers.current) if (!keep.has(id)) { mk.remove(); markers.current.delete(id); }
  }, [leads, revealed, center, desktop]);

  // The results' view: every pin in sight, clear of the panel or the sheet.
  useEffect(() => {
    const m = map.current;
    if (!m || !fitKey) return;
    const pts = leads.filter(hasPoint).map((l) => [l.lat, l.lon]);
    const opts = { paddingTopLeft: padding.topLeft, paddingBottomRight: padding.bottomRight, maxZoom: 15 };
    if (pts.length > 1) {
      if (reduced) m.fitBounds(pts, { ...opts, animate: false });
      else m.flyToBounds(pts, { ...opts, duration: 0.9 });
    } else if (pts.length === 1) m.setView(pts[0], 15, { animate: !reduced });
  }, [fitKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // The chosen pin: bigger, and its card in a popup on a large screen.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    for (const [id, mk] of markers.current) mk.getElement()?.querySelector(".mv-pin")?.classList.toggle("is-active", id === selected);
    const mk = selected && markers.current.get(selected);
    if (mk) mk.setZIndexOffset(1000);
    for (const [id, other] of markers.current) if (id !== selected) other.setZIndexOffset(0);

    // Already open on this business (a re-render, "Garder"): left as it is.
    if (popup.current && mk && desktop && popup.current.mvId === selected) { popup.current.update(); return; }
    if (popup.current) { closing.current = true; popup.current.remove(); popup.current = null; closing.current = false; }
    if (!mk) return;
    if (desktop && popupEl) {
      const p = L.popup({ className: "mv-pop", closeButton: false, autoPan: true, maxWidth: 360, minWidth: 300, offset: [0, -30],
        autoPanPaddingTopLeft: padding.topLeft, autoPanPaddingBottomRight: [40, 40] })
        .setLatLng(mk.getLatLng()).setContent(popupEl);
      p.on("remove", () => { if (!closing.current && popup.current === p) { popup.current = null; live.current.onSelect(null); } });
      p.mvId = selected;
      p.openOn(m);
      popup.current = p;
    } else {
      m.panInside(mk.getLatLng(), { paddingTopLeft: [24, 90], paddingBottomRight: [24, Math.round(window.innerHeight * 0.5)] });
    }
  }, [selected, desktop, popupEl, leads, revealed]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={box} className="mv-map absolute inset-0" role="region" aria-label="Carte des commerces" />;
}

// The radar over the map while the search runs: rings and a turning beam.
function Radar({ ring, sweeping, passes, reduced }) {
  if (!ring) return null;
  const d = ring.r * 2;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute z-[450] -translate-x-1/2 -translate-y-1/2 transition-[width,height] duration-500"
      style={{ left: ring.x, top: ring.y, width: d, height: d }}>
      <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(124,140,255,0.10),rgba(124,140,255,0.03)_62%,transparent_72%)] shadow-[inset_0_0_0_1.5px_rgba(142,155,255,0.85),0_0_40px_rgba(124,140,255,0.35)]" />
      {[0.25, 0.5, 0.75].map((k) => (
        <span key={k} className="absolute rounded-full shadow-[inset_0_0_0_1px_rgba(142,155,255,0.22)]" style={{ inset: `${(1 - k) * 50}%` }} />
      ))}
      <span className="absolute left-0 right-0 top-1/2 h-px bg-[rgba(142,155,255,0.16)]" />
      <span className="absolute bottom-0 top-0 left-1/2 w-px bg-[rgba(142,155,255,0.16)]" />
      {!reduced && sweeping && (
        <span className="absolute inset-0 rounded-full"
          style={{ background: "conic-gradient(from 0deg, rgba(124,140,255,0) 0deg, rgba(124,140,255,0) 270deg, rgba(160,140,255,0.28) 345deg, rgba(225,215,255,0.85) 359deg, rgba(124,140,255,0) 360deg)", animation: `mv-sweep 2.2s linear ${passes ? passes : "infinite"}` }} />
      )}
      <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_4px_rgba(194,91,245,0.45)]" />
      {!reduced && <span className="absolute left-1/2 top-1/2 -ml-2 -mt-2 h-4 w-4 rounded-full bg-[#C25BF5]/60" style={{ animation: "mv-ping 1.8s ease-out infinite" }} />}
    </div>
  );
}

// ---------------------------------------------------------------- results

function PopupCard({ lead, trade, busy, freePlan, onClose, onCreate, onSave }) {
  const [lo, hi] = lead.price || [0, 0];
  return (
    <div className="w-[min(340px,calc(100vw-24px))] rounded-[22px] bg-[#0e0e12] p-4 text-left font-sans text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_30px_70px_-20px_rgba(0,0,0,0.95)] sm:p-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words text-[17px] font-semibold leading-snug tracking-[-0.02em] text-white">{lead.name}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-white/55">
            <span className="h-2 w-2 flex-none rounded-full" style={{ background: tradeColor(trade) }} />{tradeLabel(trade)}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Fermer la fiche" className="-mr-1.5 -mt-1.5 grid h-10 w-10 flex-none place-items-center rounded-full text-white/50 transition hover:bg-white/[0.06] hover:text-white">
          <Icon name="close" className="h-[18px] w-[18px]" />
        </button>
      </div>
      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FF6A7D]/12 px-2.5 py-1 text-[12px] font-semibold text-[#FF9AA8]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#FF6A7D]" />{lead.status === "social" ? "Pas de site web · seulement les réseaux sociaux" : "Pas de site web"}
      </p>
      <div className="mt-3 flex flex-col gap-1 text-[13px]">
        {lead.address && <p className="flex items-start gap-2 leading-5 text-white/70"><Icon name="pin" className="mt-px h-4 w-4 text-white/40" />{lead.address}</p>}
        {lead.phone
          ? <a href={`tel:${telOf(lead.phone)}`} className="inline-flex min-h-[36px] items-center gap-2 font-medium text-white/85 hover:text-white"><Icon name="phone" className="h-4 w-4 text-white/40" />{lead.phone}</a>
          : <p className="flex min-h-[36px] items-center gap-2 text-white/40"><Icon name="phone" className="h-4 w-4" />Pas de téléphone connu</p>}
      </div>
      <div className="mt-2 border-t border-white/[0.07] pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">Prix de vente estimé</p>
        <p className="mt-1 text-[28px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-emerald-300">{fmt(lo)} – {fmt(hi)} €</p>
      </div>
      <Button variant="accent" size="lg" className="mt-4 h-[52px] w-full" onClick={() => onCreate(lead)} disabled={!!busy}>
        {busy === "create" ? <Spinner className="border-white/25 border-t-white" /> : <Icon name="spark" className="h-[18px] w-[18px]" />}Créer son site
      </Button>
      <div className="mt-2 flex items-center justify-between gap-2">
        <button type="button" onClick={() => onSave(lead)} disabled={lead.saved || !!busy}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-2 text-[13px] font-semibold text-white/65 transition hover:text-white disabled:opacity-60">
          {busy === "save" ? <Spinner /> : <Icon name={lead.saved ? "check" : "bookmark"} className="h-4 w-4" />}{lead.saved ? "Gardé dans tes prospects" : "Garder"}
        </button>
        {lead.map && <a href={lead.map} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-1 px-2 text-[12px] font-medium text-white/45 hover:text-white">OpenStreetMap<Icon name="external" className="h-3.5 w-3.5" /></a>}
      </div>
      {freePlan && <p className="mt-1 text-[12px] leading-5 text-white/40">Offre gratuite : 1 site créé par mois, à voir dans l'app. Pour le modifier et le mettre en ligne, il faut une formule payante.</p>}
    </div>
  );
}

function ResultCard({ lead, trade, active, busy, onSelect, onSave, cardRef }) {
  return (
    <li ref={cardRef}>
      <div className={`rounded-[18px] p-3.5 transition ${active ? "bg-white/[0.07] shadow-[inset_0_0_0_1.5px_rgba(194,91,245,0.75)]" : "bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] hover:bg-white/[0.05]"}`}>
        <button type="button" onClick={() => onSelect(lead.id, "list")} aria-pressed={active} className="block w-full text-left">
          <span className="flex items-start justify-between gap-3">
            <span className="min-w-0 break-words text-[15px] font-semibold leading-snug tracking-[-0.01em] text-white">{lead.name}</span>
            {lead.status === "social" ? <Badge tone="violet" className="flex-none">Réseaux seuls</Badge> : <Badge tone="red" className="flex-none">Pas de site</Badge>}
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-[12px] text-white/55"><span className="h-2 w-2 flex-none rounded-full" style={{ background: tradeColor(trade) }} />{tradeLabel(trade)}</span>
          {lead.address && <span className="mt-1 block text-[13px] leading-5 text-white/50">{lead.address}</span>}
        </button>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          {lead.phone
            ? <a href={`tel:${telOf(lead.phone)}`} className="inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-white/80 hover:text-white"><Icon name="phone" className="h-4 w-4 text-white/40" />{lead.phone}</a>
            : <span className="inline-flex min-h-[36px] items-center gap-1.5 text-[12px] text-white/35"><Icon name="phone" className="h-4 w-4" />Pas de téléphone connu</span>}
          <span className="text-[13px] font-semibold tabular-nums text-emerald-300/90">{euroRange(lead.price || [0, 0])}</span>
        </div>
        <div className="mt-1 flex gap-2">
          <Button variant="ghost" size="sm" className="h-10 flex-1" onClick={() => onSave(lead)} disabled={lead.saved || !!busy}>
            {busy === "save" ? <Spinner /> : <Icon name={lead.saved ? "check" : "bookmark"} className="h-4 w-4" />}{lead.saved ? "Gardé" : "Garder"}
          </Button>
          <Button size="sm" className="h-10 flex-1" onClick={() => onSelect(lead.id, "list")}>
            Voir la fiche<Icon name="arrow" className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </li>
  );
}

function ResultsBody({ result, leads, shown, filter, setFilter, query, setQuery, selected, busy, onSelect, onSave, cards }) {
  const counts = { all: leads.length, none: leads.filter((l) => l.status === "none").length, social: leads.filter((l) => l.status === "social").length };
  const [lo, hi] = leads.reduce(([a, b], l) => [a + (l.price?.[0] || 0), b + (l.price?.[1] || 0)], [0, 0]);
  return (
    <>
      <div className="flex-none px-4 pb-3 pt-1 sm:px-5">
        <h2 className="text-[20px] font-semibold leading-tight tracking-[-0.03em] text-white">{plural(leads.length, "commerce sans site", "commerces sans site")}</h2>
        <p className="mt-0.5 text-[13px] text-white/50">{tradeLabel(result.trade)} à {result.city}{result.cached ? " · déjà faite ce mois-ci, ne compte pas" : ""}</p>
        {leads.length > 0 && (
          <p className="mt-2 text-[13px] text-white/60">Potentiel estimé : <span className="font-semibold tabular-nums text-emerald-300">{fmt(lo)} € à {fmt(hi)} €</span></p>
        )}
        {leads.length > 0 && (
          <div className="mt-3 flex gap-1 rounded-full bg-white/[0.05] p-1" role="tablist" aria-label="Filtrer">
            {FILTERS.map((f) => (
              <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
                className={`inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-semibold transition ${filter === f.id ? "bg-white text-black" : "text-white/60 hover:text-white"}`}>
                {f.label}<span className={filter === f.id ? "text-black/45" : "text-white/35"}>{counts[f.id]}</span>
              </button>
            ))}
          </div>
        )}
        {leads.length > 6 && (
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher un nom…" aria-label="Chercher un commerce par son nom"
            className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-black/40 px-3.5 text-[16px] text-white outline-none placeholder:text-white/35 focus:border-white/30 sm:text-[13px]" />
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 [scrollbar-width:thin] sm:px-4">
        {leads.length === 0 ? (
          <div className="rounded-2xl bg-white/[0.03] p-4">
            <p className="text-[14px] font-semibold text-white">Aucun commerce sans site ici.</p>
            <p className="mt-1 text-[13px] leading-5 text-white/55">Tous ceux trouvés sur OpenStreetMap ont déjà un site, ou il n'y en a pas encore sur la carte. Essaie une ville voisine ou un autre métier.</p>
          </div>
        ) : shown.length ? (
          <ul className="flex flex-col gap-2">
            {shown.map((lead) => (
              <ResultCard key={lead.id} lead={lead} trade={result.trade} active={selected === lead.id} busy={busy[lead.id]} onSelect={onSelect} onSave={onSave}
                cardRef={(el) => { if (el) cards.current.set(lead.id, el); else cards.current.delete(lead.id); }} />
            ))}
          </ul>
        ) : <p className="rounded-2xl bg-white/[0.03] p-4 text-[13px] text-white/50">Aucun commerce ne correspond à ce filtre.</p>}
        <p className="mt-3 px-1 text-[11px] leading-4 text-white/35">
          Données © les contributeurs d'OpenStreetMap. Elles peuvent être incomplètes : vérifie qu'un commerce n'a pas déjà de site avant de le contacter. Prix : estimation pour ce métier, pas une promesse.
        </p>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- the stage

// The whole-screen search: intro → globe → radar → results.
function SearchStage({ run, phase, setPhase, reduced, onClose, onEdit, panel }) {
  const { result, leads, shown, selected, busy, onSelect, onSave, onCreate, filter, setFilter, query, setQuery, cards, freePlan, stageError, setStageError } = panel;
  const desktop = useDesktop();
  const data = run.data;
  const center = run.coords;
  const radius = useMemo(() => (data && center ? areaOf(center, data.leads || []) : AREA_M), [data, center]);
  const [ring, setRing] = useState(null);
  const [globeZoom, setGlobeZoom] = useState(false);
  const [count, setCount] = useState(null);
  const [sheet, setSheet] = useState("peek");
  const [popupEl] = useState(() => (typeof document !== "undefined" ? document.createElement("div") : null));
  const stage = useRef(null);
  const late = useRef(false);
  const total = data?.leads?.length ?? 0;

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    stage.current?.focus({ preventScroll: true });
    return () => { html.style.overflow = prev; };
  }, []);

  // intro → globe (or straight to the radar when the answer is already in).
  useEffect(() => {
    if (phase !== "intro") return undefined;
    const elapsed = now() - run.startedAt;
    if (data) {
      late.current = true;
      const t = setTimeout(() => setPhase("radar"), Math.max(0, Math.min(250, 700 - elapsed)));
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setPhase(reduced ? "radar" : "globe"), Math.max(0, (reduced ? 450 : 750) - elapsed));
    return () => clearTimeout(t);
  }, [phase, data, run.startedAt, reduced, setPhase]);

  useEffect(() => { if (phase === "globe" && data) late.current = true; }, [phase, data]);

  const arrive = useCallback(() => {
    // A short look at the city, then into the map.
    setTimeout(() => setGlobeZoom(true), late.current ? 0 : 380);
  }, []);

  // The count: up to the real number once the answer is in, then the results.
  useEffect(() => {
    if (phase !== "radar" || !data) return undefined;
    const n = total;
    if (reduced || n === 0) {
      setCount(n);
      const t = setTimeout(() => setPhase("results"), reduced ? 450 : 500);
      return () => clearTimeout(t);
    }
    const dur = late.current || run.short ? 550 : Math.min(950, 350 + n * 25);
    const settle = late.current || run.short ? 200 : 320;
    const t0 = now();
    let raf = 0;
    let timer = 0;
    const tick = () => {
      const k = Math.min(1, (now() - t0) / dur);
      setCount(Math.round(n * (1 - (1 - k) ** 2)));
      if (k < 1) raf = requestAnimationFrame(tick);
      else timer = setTimeout(() => setPhase("results"), settle);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [phase, data, total, reduced, run.short, setPhase]);

  const showMap = phase === "radar" || phase === "results" || globeZoom;
  const revealed = phase === "results" ? Infinity : count ?? 0;
  const fitKey = phase === "results" ? `${run.id}` : "";
  const padding = desktop
    ? { topLeft: [452, 96], bottomRight: [70, 60] }
    : { topLeft: [24, 90], bottomRight: [24, Math.round((typeof window !== "undefined" ? window.innerHeight : 800) * 0.46)] };
  const selectedLead = selected ? leads.find((l) => l.id === selected) : null;
  const mobileCard = selectedLead && (!desktop || !hasPoint(selectedLead));
  const tradeName = tradeLabel(run.trade);

  const card = selectedLead && (
    <PopupCard lead={selectedLead} trade={run.trade} busy={busy[selectedLead.id]} freePlan={freePlan}
      onClose={() => onSelect(null)} onCreate={onCreate} onSave={onSave} />
  );

  return (
    <div ref={stage} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Recherche : ${tradeName} à ${run.city}`}
      onKeyDown={(e) => { if (e.key === "Escape") { if (selected) onSelect(null); else onClose(); } }}
      className="fixed inset-0 z-[45] overflow-hidden bg-[#050508] font-sans text-white outline-none">
      <style>{STAGE_CSS}</style>

      {/* the sky */}
      <motion.div aria-hidden="true" className="absolute inset-0" animate={{ opacity: showMap ? 0 : 1 }} transition={{ duration: 0.6 }}>
        <div className="mv-stars mv-twinkle absolute inset-0" />
        <div className="mv-stars-glow absolute inset-0" />
      </motion.div>

      {/* the map, under everything, fading in as the globe zooms */}
      <motion.div className="absolute inset-0 isolate" initial={{ opacity: 0, scale: reduced ? 1 : 1.12 }}
        animate={showMap ? { opacity: 1, scale: 1 } : { opacity: 0, scale: reduced ? 1 : 1.12 }}
        transition={{ duration: reduced ? 0.4 : 0.75, ease: EASE }}>
        <StageMap center={center} radius={radius} leads={phase === "results" ? shown : data?.leads || []} revealed={revealed} phase={phase}
          selected={selected} onSelect={onSelect} popupEl={popupEl} desktop={desktop} fitKey={fitKey} padding={padding} reduced={reduced} onRing={setRing} />
        <AnimatePresence>
          {phase === "radar" && center && (
            <motion.div key="radar" className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
              <Radar ring={ring} sweeping passes={run.short ? 1 : 0} reduced={reduced} />
            </motion.div>
          )}
        </AnimatePresence>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[440] shadow-[inset_0_0_160px_40px_rgba(0,0,0,0.75)]" />
      </motion.div>

      {/* intro: the line and the bar, as on the explorer */}
      <AnimatePresence>
        {phase === "intro" && (
          <motion.div key="intro" className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: reduced ? 0 : -36, filter: reduced ? "none" : "blur(6px)" }} transition={{ duration: 0.45, ease: EASE }}>
            <h2 className="max-w-[16ch] text-[clamp(2rem,5vw,3.4rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-white [text-wrap:balance]">Trouve les premiers clients de ton business</h2>
            <p className="mt-3 text-[15px] text-white/55">On repère les commerces sans site à {run.city}.</p>
            <div className="mt-7 w-full max-w-[760px]"><SearchBar city={run.city} trade={run.trade} readOnly busy idPrefix="stage" /></div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the globe */}
      <AnimatePresence>
        {phase === "globe" && (
          <motion.div key="globe" className="pointer-events-none absolute inset-0 grid place-items-center"
            initial={{ opacity: 0, scale: 0.7, y: 40 }}
            animate={globeZoom ? { opacity: 0, scale: 3.4, y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            transition={globeZoom ? { duration: late.current ? 0.42 : 0.65, ease: [0.55, 0, 0.75, 0.3] } : { duration: 0.7, ease: EASE }}
            onAnimationComplete={() => { if (globeZoom) setPhase("radar"); }}>
            <Globe coords={center} hurry={!!data} onArrive={arrive} city={run.city} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* top: what is running, or the search shown */}
      <div className="absolute inset-x-3 top-3 z-[60] flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
        {phase === "results" ? (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}
            className="flex h-12 w-full min-w-0 items-center gap-1 rounded-[18px] bg-[#0A0A0B]/90 pl-1.5 pr-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] backdrop-blur-md lg:w-[420px]">
            <button type="button" onClick={onClose} aria-label="Retour à l'explorateur" className="grid h-9 w-9 flex-none place-items-center rounded-full text-white/70 transition hover:bg-white/[0.07] hover:text-white">
              <Icon name="arrow" className="h-[18px] w-[18px] rotate-180" />
            </button>
            <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[14px] font-semibold text-white">
              <Icon name="pin" className="h-4 w-4 text-white/45" /><span className="truncate">{tradeName} · {run.city}</span>
            </span>
            <button type="button" onClick={onEdit} className="inline-flex h-9 flex-none items-center rounded-full bg-white/[0.07] px-3 text-[12px] font-semibold text-white/80 transition hover:bg-white/[0.12] hover:text-white">Modifier</button>
          </motion.div>
        ) : phase === "radar" ? (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex h-11 min-w-0 items-center gap-2.5 rounded-[16px] bg-[#0A0A0B]/85 px-4 text-[14px] font-medium text-white/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] backdrop-blur-md" role="status">
            <Spinner className="h-3.5 w-3.5" />Recherche en cours…
          </motion.div>
        ) : <span />}
        {phase !== "results" && (
          <button type="button" onClick={onClose} className="inline-flex h-11 flex-none items-center gap-1.5 rounded-full bg-white/[0.06] px-4 text-[13px] font-semibold text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] backdrop-blur-md transition hover:text-white">
            <Icon name="close" className="h-4 w-4" />Fermer
          </button>
        )}
      </div>

      {/* bottom: the count */}
      <AnimatePresence>
        {phase === "radar" && (
          <motion.div key="count" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.35, ease: EASE }}
            className="absolute inset-x-0 bottom-[max(20px,env(safe-area-inset-bottom))] z-[60] flex justify-center px-3">
            <p className="inline-flex h-12 max-w-full items-center gap-2 rounded-full sm:gap-2.5 bg-[#0A0A0B]/90 px-5 text-[14px] text-white/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] backdrop-blur-md" aria-live="polite">
              <span className="relative grid h-2.5 w-2.5 place-items-center"><span className="h-2.5 w-2.5 rounded-full bg-[#8E9BFF]" />{!reduced && <span className="absolute inset-0 rounded-full bg-[#8E9BFF]" style={{ animation: "mv-ping 1.4s ease-out infinite" }} />}</span>
              <span className="whitespace-nowrap font-medium text-white/85">Scan en cours…</span>
              {count === null ? (
                <span className="whitespace-nowrap text-white/55"><span className="hidden sm:inline">on compte les commerces sans site</span><span className="sm:hidden">on compte</span><span className="mv-dot1">.</span><span className="mv-dot2">.</span><span className="mv-dot3">.</span></span>
              ) : (
                <span className="whitespace-nowrap"><span className="inline-block min-w-[2ch] text-right text-[16px] font-semibold tabular-nums text-white">{fmt(count)}</span> {count > 1 ? "commerces" : "commerce"} sans site</span>
              )}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {stageError && (
        <div className="absolute inset-x-3 top-[72px] z-[70] mx-auto max-w-md">
          <div className="relative"><ErrorNote>{stageError}</ErrorNote>
            <button type="button" onClick={() => setStageError("")} aria-label="Fermer" className="absolute right-1 top-1 grid h-9 w-9 place-items-center text-red-200/70 hover:text-red-100"><Icon name="close" className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* results: a panel on the left, a sheet from the bottom on a phone */}
      <AnimatePresence>
        {phase === "results" && result && (desktop ? (
          <motion.aside key="panel" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE, delay: reduced ? 0 : 0.15 }}
            aria-label="Résultats"
            className="absolute bottom-4 left-4 top-[76px] z-[55] flex w-[420px] flex-col overflow-hidden rounded-[24px] bg-[#0A0A0B]/92 pt-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),0_30px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl">
            <ResultsBody result={result} leads={leads} shown={shown} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} selected={selected} busy={busy} onSelect={onSelect} onSave={onSave} cards={cards} />
          </motion.aside>
        ) : (
          <motion.section key="sheet" aria-label="Résultats"
            initial={{ y: "100%" }} animate={{ y: mobileCard ? "100%" : 0 }} transition={{ duration: reduced ? 0.2 : 0.5, ease: EASE }}
            className="absolute inset-x-0 bottom-0 z-[55] flex flex-col rounded-t-[26px] bg-[#0A0A0B]/95 pb-[env(safe-area-inset-bottom)] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_-20px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-[height] duration-300"
            style={{ height: sheet === "full" ? "86dvh" : "46dvh" }}>
            <button type="button" onClick={() => setSheet((s) => (s === "full" ? "peek" : "full"))} aria-expanded={sheet === "full"} aria-label={sheet === "full" ? "Réduire la liste" : "Agrandir la liste"}
              className="flex h-7 w-full flex-none items-center justify-center pt-1">
              <span className="h-1.5 w-11 rounded-full bg-white/25" />
            </button>
            <ResultsBody result={result} leads={leads} shown={shown} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} selected={selected} busy={busy} onSelect={onSelect} onSave={onSave} cards={cards} />
          </motion.section>
        ))}
      </AnimatePresence>

      {/* the business's card: in a popup by its pin on a large screen, from the bottom on a phone */}
      {popupEl && card && desktop && hasPoint(selectedLead) && createPortal(card, popupEl)}
      <AnimatePresence>
        {phase === "results" && mobileCard && (
          <motion.div key={selectedLead.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.3, ease: EASE }}
            className="absolute inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-[65] flex justify-center px-3 lg:bottom-6 lg:left-auto lg:right-6 lg:px-0">
            {card}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------- the page

function HowItWorks() {
  const steps = [
    ["search", "Choisis une ville et un métier", "On cherche tous les commerces de ce métier dans la ville."],
    ["target", "On garde ceux sans site", "Aucun site connu, ou seulement une page sur les réseaux sociaux."],
    ["spark", "Tu crées leur site", "Clique sur un commerce, puis sur « Créer son site » : l'IA l'écrit pour toi."],
  ];
  return (
    <Card className="p-5 sm:p-7">
      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map(([icon, title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-white/[0.07] text-white/80"><Icon name={icon} className="h-5 w-5" /></span>
            <span>
              <span className="block text-[14px] font-semibold text-white"><span className="text-white/35">{i + 1}. </span>{title}</span>
              <span className="mt-0.5 block text-[13px] leading-5 text-white/50">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-5 rounded-2xl bg-white/[0.035] px-4 py-3 text-[12px] leading-5 text-white/50">
        Les données viennent d'OpenStreetMap, la carte libre et collaborative. Elles peuvent être incomplètes ou un peu datées : un commerce peut avoir un site qui n'y est pas encore indiqué. Vérifie rapidement avant de le contacter.
      </p>
    </Card>
  );
}

export default function Explorer() {
  const { me, patchMe, refreshMe, navigate, location, signIn, openPlans } = useApp();
  const reduced = useReducedMotion();
  const initial = useMemo(() => {
    const q = new URLSearchParams(location.search || "");
    const t = q.get("trade") || me.onboarding?.trade || "";
    return {
      trade: validTrade(t) ? t : SAAS_TRADES[0].id,
      city: (q.get("city") || me.onboarding?.city || "").slice(0, 80),
      fromUrl: Boolean(q.get("trade") && q.get("city")),
      go: q.get("go") === "1" && Boolean(q.get("city")),
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [trade, setTrade] = useState(initial.trade);
  const [city, setCity] = useState(initial.city);
  const [run, setRun] = useState(null);
  const [phase, setPhase] = useState(null);
  const [error, setError] = useState("");
  const [stageError, setStageError] = useState("");
  const [upgrade, setUpgrade] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState({});
  const [history, setHistory] = useState(null);
  const historyRef = useRef(null);
  historyRef.current = history;
  const seq = useRef(0);
  const cards = useRef(new Map());
  const upgradeRef = useRef(null);
  const cityInput = useRef(null);
  const autoRan = useRef(false);

  const plan = me.plan || {};
  const left = Math.max(0, (plan.searches || 0) - (me.usage?.searches || 0));
  const month = parisMonth();
  const doneThisMonth = (t, c) => (historyRef.current || []).some((s) => s.trade === t && fold(s.city) === fold(c) && parisMonth(new Date(s.at)) === month);

  const start = useCallback(async (t, c) => {
    const cityName = String(c || "").trim();
    setError(""); setUpgrade(""); setStageError("");
    if (!validTrade(t)) return setError("Choisis un métier.");
    if (cityName.length < 2) { setError("Entre le nom d'une ville."); cityInput.current?.focus(); return undefined; }
    setTrade(t); setCity(cityName);
    const id = ++seq.current;
    // A search already made this month costs nothing and plays the short way.
    const short = doneThisMonth(t, cityName);
    setRun({ id, city: cityName, trade: t, short, startedAt: now(), data: null, coords: null });
    setPhase(short ? "radar" : "intro");
    setSelected(null); setFilter("all"); setQuery("");
    navigate(`/app/explorer?trade=${encodeURIComponent(t)}&city=${encodeURIComponent(cityName)}`, { replace: true, keepScroll: true });
    geocode(cityName).then((coords) => {
      if (coords && seq.current === id) setRun((r) => (r && r.id === id && !r.coords ? { ...r, coords } : r));
    });
    try {
      const data = await saas("search", { trade: t, city: cityName });
      if (seq.current !== id) return undefined;
      if (data.usage) patchMe({ usage: data.usage });
      setRun((r) => (r && r.id === id ? { ...r, data, city: data.city || r.city, coords: placeOf(data) || r.coords } : r));
      navigate(`/app/explorer?trade=${encodeURIComponent(data.trade)}&city=${encodeURIComponent(data.city)}`, { replace: true, keepScroll: true });
      setCity(data.city);
      setHistory((h) => {
        const item = { trade: data.trade, city: data.city, at: new Date().toISOString(), count: data.leads.length };
        return [item, ...(h || []).filter((s) => !(s.trade === item.trade && fold(s.city) === fold(item.city)))].slice(0, 20);
      });
    } catch (e) {
      if (seq.current !== id) return undefined;
      setPhase(null); setRun(null);
      if (e.status === 401) return signIn();
      if (e.status === 402) setUpgrade(e.message);
      else setError(e.message);
    }
    return undefined;
  }, [navigate, patchMe, signIn]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let live = true;
    const go = (list) => {
      if (!live || autoRan.current || !initial.fromUrl && !initial.go) return;
      // Sent here to search (home page): run it. Else re-open a search of
      // this month named by the link, which is free.
      if (initial.go) { autoRan.current = true; start(initial.trade, initial.city); return; }
      const hit = list.find((s) => s.trade === initial.trade && fold(s.city) === fold(initial.city) && parisMonth(new Date(s.at)) === month);
      if (hit) { autoRan.current = true; start(hit.trade, hit.city); }
    };
    saas("searches").then((d) => {
      if (!live) return;
      const list = d.searches || [];
      historyRef.current = list;
      setHistory(list);
      go(list);
    }).catch(() => { if (live) { setHistory([]); go([]); } });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (upgrade) upgradeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [upgrade]);

  const result = run?.data || null;
  const leads = result?.leads || [];
  const shown = useMemo(() => {
    const q = fold(query);
    return leads.filter((l) => (filter === "all" || l.status === filter) && (!q || fold(l.name).includes(q) || fold(l.address).includes(q)));
  }, [leads, filter, query]);

  const onSelect = useCallback((id, from) => {
    setSelected(id || null);
    if (id && from === "map") cards.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  const markLead = (id, patch) => setRun((r) => (r?.data ? { ...r, data: { ...r.data, leads: r.data.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)) } } : r));
  const setLeadBusy = (id, v) => setBusy((b) => { const n = { ...b }; if (v) n[id] = v; else delete n[id]; return n; });

  async function save(lead) {
    setLeadBusy(lead.id, "save"); setStageError("");
    try {
      await saas("prospect-save", { lead, trade: result.trade, city: result.city });
      markLead(lead.id, { saved: true });
    } catch (e) {
      if (e.status === 401) return signIn();
      setStageError(e.message);
    } finally { setLeadBusy(lead.id, null); }
    return undefined;
  }

  // "Créer son site": the site is made from the business (kept as a prospect
  // on the way, by site-create), then its creation screen opens. The server
  // decides (the free plan has one a month): a 402 opens the plans with its
  // message.
  async function create(lead) {
    setLeadBusy(lead.id, "create"); setStageError("");
    try {
      const { site } = await saas("site-create", { lead, trade: result.trade, city: result.city });
      markLead(lead.id, { saved: true });
      refreshMe();
      navigate(`/app/creation/${encodeURIComponent(site.id)}`);
    } catch (e) {
      setLeadBusy(lead.id, null);
      if (e.status === 401) return signIn();
      if (e.status === 402) openPlans(e.message);
      else setStageError(e.message);
    }
    return undefined;
  }

  const close = useCallback(() => { setPhase(null); setSelected(null); if (!run?.data) { seq.current += 1; setRun(null); } }, [run]);
  const edit = useCallback(() => { close(); setTimeout(() => cityInput.current?.focus(), 60); }, [close]);

  const panel = { result, leads, shown, selected, busy, onSelect, onSave: save, onCreate: create, filter, setFilter, query, setQuery, cards, freePlan: plan.id === "free", stageError, setStageError };

  return (
    <div className="flex flex-col gap-5">
      {/* the starry stage, where every search starts */}
      <section aria-labelledby="explorer-title" className="relative isolate overflow-hidden rounded-[28px] bg-[#050508] px-4 pb-8 pt-12 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] sm:px-8 sm:pb-10 sm:pt-16">
        <style>{STAGE_CSS}</style>
        <div aria-hidden="true" className="mv-stars mv-twinkle absolute inset-0 -z-10" />
        <div aria-hidden="true" className="mv-stars-glow absolute inset-0 -z-10" />
        <div aria-hidden="true" className="absolute -bottom-[340px] left-1/2 -z-10 h-[520px] w-[820px] -translate-x-1/2 rounded-full shadow-[0_-2px_0_rgba(142,155,255,0.45),0_-30px_90px_rgba(124,140,255,0.22)]" />
        <div className="mx-auto flex max-w-[780px] flex-col items-center text-center">
          <h1 id="explorer-title" className="max-w-[17ch] text-[clamp(1.9rem,4.4vw,3.1rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-white [text-wrap:balance]">Trouve les premiers clients de ton business</h1>
          <p className="mt-3 max-w-md text-[15px] leading-6 text-white/55">Choisis une ville et un métier : on repère les commerces qui n'ont pas de site.</p>
          <div className="mt-7 w-full">
            <SearchBar city={city} trade={trade} onCity={setCity} onTrade={setTrade} onSubmit={() => start(trade, city)} busy={!!phase && !result} inputRef={cityInput} idPrefix="explorer" />
          </div>
          <p className="mt-4 text-[12px] text-white/45">
            {plan.searches ? <>Il te reste <span className="font-semibold text-white/75">{plural(left, "recherche", "recherches")}</span> ce mois-ci (formule {plan.name}). Rouvrir une recherche de ce mois ne compte pas.</> : "Recherche incluse dans les formules payantes."}
          </p>
          {!!history?.length && (
            <div className="mt-4 flex w-full justify-start gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:justify-center">
              {history.slice(0, 8).map((s, i) => {
                const thisMonth = parisMonth(new Date(s.at)) === month;
                return (
                  <button key={`${s.trade}-${s.city}-${i}`} type="button" onClick={() => start(s.trade, s.city)}
                    title={thisMonth ? "Déjà faite ce mois-ci : gratuite" : "Faite un mois précédent : compte comme une nouvelle recherche"}
                    className="inline-flex min-h-[38px] flex-none items-center gap-2 rounded-full bg-white/[0.06] px-3.5 text-[13px] font-medium text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] backdrop-blur transition hover:bg-white/[0.1] hover:text-white">
                    <span className="h-2 w-2 rounded-full" style={{ background: tradeColor(s.trade) }} />
                    {tradeLabel(s.trade)} · {s.city}
                    {thisMonth && <span className="text-[12px] text-emerald-300/80">gratuit</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {upgrade && <div ref={upgradeRef}><UpgradeCard message={upgrade} /></div>}
      <ErrorNote>{error}</ErrorNote>

      {result && !phase && (
        <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-white">{plural(result.leads.length, "commerce sans site", "commerces sans site")} <span className="text-white/45">· {tradeLabel(result.trade)} à {result.city}</span></p>
            <p className="mt-0.5 text-[13px] text-white/50">Ta dernière recherche, toujours sur la carte.</p>
          </div>
          <Button variant="accent" size="md" className="flex-none" onClick={() => { setPhase("results"); }}>
            <Icon name="pin" className="h-[18px] w-[18px]" />Revoir la carte
          </Button>
        </Card>
      )}

      {!upgrade && <HowItWorks />}

      {/* on <body>: the shell's <main> is a stacking context under its sidebar */}
      {run && phase && createPortal(
        <SearchStage run={run} phase={phase} setPhase={setPhase} reduced={!!reduced} onClose={close} onEdit={edit} panel={panel} />,
        document.body,
      )}
    </div>
  );
}
