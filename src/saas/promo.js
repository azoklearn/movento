// The welcome offer on the pages (PROMO in shared/saas-config.js): the first
// month at a lower price, for ten minutes from the first time a signed-in
// user sees the plans. The server keeps the countdown (api/saas.js, `promo`);
// this only shows it, the same on every page that is open.
import { useEffect, useState, useSyncExternalStore } from "react";
import { saas } from "./api.js";

// end: when it is over on this browser's clock (0: no offer).
let state = { end: 0, prices: null };
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

// What the server says of the offer: { left (ms), prices }, or null.
export function setPromo(promo) {
  const end = promo && promo.left > 0 && promo.prices ? Date.now() + promo.left : 0;
  // The same offer told twice moves its end by the time the answer took.
  if (end && state.end && Math.abs(end - state.end) < 3000) return;
  if (!end && !state.end) return;
  state = end ? { end, prices: promo.prices } : { end: 0, prices: null };
  listeners.forEach((fn) => fn());
}

// Tells the server the plans are on screen: the offer opens if it never did.
let asked = null;
export function openPromo() {
  if (!asked) asked = saas("promo").then((d) => setPromo(d?.promo || null)).catch(() => { asked = null; });
  return asked;
}

const two = (n) => String(n).padStart(2, "0");

// { active, prices, clock: "09:41" }. `open`: this page shows the plans.
export function usePromo({ open = false } = {}) {
  const snap = useSyncExternalStore(subscribe, () => state, () => state);
  const [, tick] = useState(0);
  useEffect(() => { if (open) openPromo(); }, [open]);
  useEffect(() => {
    if (!snap.end) return undefined;
    const id = setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [snap.end]);
  const left = Math.max(0, snap.end - Date.now());
  const seconds = Math.ceil(left / 1000);
  return { active: left > 0, prices: left > 0 ? snap.prices : null, clock: `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}` };
}
