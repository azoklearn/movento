import React, { useEffect, useRef, useState } from "react";
import "./wallets.css";

// Mollie in the browser: its scripts, and its Apple Pay and Google Pay buttons.
// Used by the payment page (PaymentPage.jsx) and beside the site's other payment
// buttons (ApplePay.jsx).
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Mollie's two scripts: the first has the card fields, the second the Apple Pay
// and Google Pay buttons, under a name of its own so that both can be there.
const SCRIPTS = { card: ["https://js.mollie.com/v1/mollie.js", "Mollie"], wallets: ["https://js.mollie.com/v2/mollie.js?compatible", "Mollie2"] };
const scripts = {};
export const loadMollie = (which) => (scripts[which] ||= new Promise((resolve, reject) => {
  const [src, name] = SCRIPTS[which];
  const tag = Object.assign(document.createElement("script"), { src, async: true });
  const late = setTimeout(() => reject(new Error(`${src} took too long`)), 10000);
  tag.onload = () => { clearTimeout(late); if (window[name]) resolve(window[name]); else reject(new Error(`${src} is not Mollie's`)); };
  tag.onerror = () => { clearTimeout(late); reject(new Error(`${src} did not load`)); };
  document.head.append(tag);
}));

// Apple Pay and Google Pay. Mollie draws the buttons from a session that holds
// the basket and lasts a quarter of an hour: another basket, or thirteen
// minutes, and they are drawn again from a new one. `open()` asks for it;
// `shown` says which are switched on at Mollie, once known. The line under them
// goes with them when this device has none, and `onState` hears of it.
// Mollie says it is ready before its buttons have asked the device, and its
// frame keeps 8 pixels when none can show: only its height, once settled, tells.
// And browsers do not draw a frame that is off the screen, where this one is on
// a phone: until it is settled it waits unseen in a corner of the screen.
const SESSION_LIFE = 13 * 60000;
export function Wallets({ shown, basket, locale, open, onPay, or, onState }) {
  const place = useRef(null);
  const [state, setState] = useState("loading");
  const [stale, setStale] = useState(false);
  const live = useRef({});
  const now = useRef({});
  now.current = { shown, basket, open, onPay };
  const any = Boolean(shown?.applepay || shown?.googlepay);
  useEffect(() => { onState?.(state); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const draw = useRef(null);
  draw.current ||= async () => {
    const turn = live.current.turn = (live.current.turn || 0) + 1;
    const mine = () => live.current.turn === turn;
    const drawnFor = now.current.basket;
    // On its way: neither the timer nor the clock below asks for another.
    clearTimeout(live.current.later);
    live.current.at = 0;
    live.current.watch?.disconnect();
    clearTimeout(live.current.settle);
    try {
      const [Mollie, session] = await Promise.all([loadMollie("wallets"), now.current.open()]);
      if (!mine()) return;
      if (!session?.token) throw new Error("no session");
      const at = Date.now();
      const checkout = Mollie.Checkout(session.token, { locale });
      checkout.on("submit", async (event) => {
        event.defer();
        // Buttons drawn for another basket, or from a session about to end.
        if (!mine() || now.current.basket !== drawnFor || Date.now() - at > SESSION_LIFE + 60000) { event.reject(); draw.current(); return; }
        // The page may have something to keep first, and can still stop it.
        const go = await Promise.resolve(now.current.onPay?.(session.claim)).catch(() => false);
        if (go === false) event.reject(); else event.resolve();
      });
      const buttons = Object.fromEntries(["applepay", "googlepay", "paypal"].map((id) => [id, { visibility: now.current.shown[id] ? "automatic" : "hidden" }]));
      const component = checkout.create("express-component", { buttons });
      if (!place.current) return;
      place.current.style.minHeight = `${place.current.offsetHeight}px`;
      await live.current.component?.unmount().catch(() => {});
      if (!mine() || !place.current) return;
      const slot = document.createElement("div");
      slot.dataset.drawing = "";
      slot.style.width = `${place.current.offsetWidth + 8}px`;
      place.current.replaceChildren(slot);
      Object.assign(live.current, { at, component });
      await Promise.race([component.mount(slot), wait(9000).then(() => { throw new Error("the buttons did not open"); })]);
      if (!mine()) return;
      const frame = slot.querySelector("iframe") || slot;
      const show = () => {
        delete slot.dataset.drawing;
        slot.style.width = place.current.style.minHeight = "";
        setStale(false);
        setState("ready");
      };
      live.current.watch = new ResizeObserver(() => {
        clearTimeout(live.current.settle);
        const some = frame.offsetHeight > 40;
        // The device's answer takes a button away late on a slow line: longer
        // when nobody is looking at the place yet.
        const seen = place.current?.getBoundingClientRect().top < window.innerHeight;
        live.current.settle = setTimeout(function settled() {
          if (document.visibilityState !== "visible") live.current.settle = setTimeout(settled, 500);
          else if (some) show();
          else stop.current();
        }, some ? (seen ? 350 : 1200) : 900);
      });
      live.current.watch.observe(frame);
    } catch (error) {
      console.error("Apple Pay and Google Pay:", error);
      if (mine()) stop.current();
    }
  };
  // The card alone from now on: nothing is asked of Mollie for these again.
  const stop = useRef(null);
  stop.current ||= () => { end(live.current); live.current.over = true; setState("none"); };

  const first = useRef(true);
  useEffect(() => {
    if (!any || live.current.over) return undefined;
    if (first.current) { first.current = false; draw.current(); return undefined; }
    setStale(true);
    const later = live.current.later = setTimeout(() => draw.current(), 450);
    return () => clearTimeout(later);
  }, [any, basket]);
  useEffect(() => {
    const check = () => { if (document.visibilityState === "visible" && live.current.at && Date.now() - live.current.at > SESSION_LIFE) draw.current(); };
    const timer = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", check); end(live.current); first.current = true; };
  }, []);

  if (shown && !any) return null;
  return (
    <div className="pay-quick" data-state={state} data-stale={stale ? "" : undefined}>
      <div>
        <div ref={place} className="pay-fast" />
        {or && <div className="pay-or">{or}</div>}
      </div>
    </div>
  );
}
function end(live) {
  live.turn = (live.turn || 0) + 1;
  live.at = 0;
  live.watch?.disconnect();
  clearTimeout(live.later);
  clearTimeout(live.settle);
  live.component?.unmount().catch(() => {});
}
