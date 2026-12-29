import React, { useEffect, useRef, useState } from "react";
import { MoventoLogo } from "./brand.jsx";
import { everyBasket, setKey } from "../shared/basket.js";
import { priceIn } from "../shared/currency.js";
import { MCP_PLANS, PACK_PRICES, PRICE_MONTHLY, PRICE_YEARLY, UPSELL_IDS, lifetimePromptPrice, quarterPrice } from "../shared/prompt-pricing.js";
import "./payment-page.css";

// Paying on movento.dev itself (/paiement): the order and its options on the
// left, the payment on the right. Three ways to pay, all Mollie's:
//   - Apple Pay and Google Pay, buttons Mollie draws on the devices that have
//     them (Wallets), each tied to a session opened for this very basket;
//   - the card, in four fields that are frames of Mollie's (useCard): the
//     numbers never reach this page, which gets a one-time token instead;
//   - Mollie's own page for the rest, and whenever its scripts do not load.
// The prices are the server's (api/_paypage.js). Until it answers, the page
// shows those it works out itself from the same shared files.
//
// The address says what is bought: ?plan=lifetime|m12|m3|m1|pack2|pack5|pack10,
// then &options=leads,ai and the offer held, if any. ?retour=<code> is the way
// back from the bank.

const PLANS = ["lifetime", "m12", "m3", "m1", "pack2", "pack5", "pack10"];
const SIZES = { pack2: 2, pack5: 5, pack10: 10 };
const MONTHS = { m1: 1, m3: 3, m12: 12 };
const HELD = ["offer", "downsell", "welcome", "promo"];
const CODE = /^[A-Za-z0-9_-]{16,64}$/;
function readAddress() {
  const q = new URLSearchParams(window.location.search);
  const held = Object.fromEntries(HELD.filter((k) => q.get(k)).map((k) => [k, q.get(k)]));
  if (held.offer && q.get("left") === "1") held.left = true;
  const asked = (q.get("options") || "").split(",");
  const back = q.get("retour") || "";
  return { plan: PLANS.includes(q.get("plan")) ? q.get("plan") : PLANS[0], options: UPSELL_IDS.filter((id) => asked.includes(id)), held, back: CODE.test(back) ? back : "" };
}

const addressOf = (plan, options, held) => `/paiement?${new URLSearchParams({ plan, ...(options.length ? { options: options.join(",") } : {}), ...held, ...(held.left ? { left: "1" } : {}) })}`;

// What is kept for the tab while the buyer is at their bank: the email typed
// and the offer held, so that both are still there if the card is refused.
const KEPT = "movento_pay";
const readKept = () => { try { return JSON.parse(window.sessionStorage.getItem(KEPT)) || {}; } catch { return {}; } };
const keep = (what) => { try { window.sessionStorage.setItem(KEPT, JSON.stringify(what)); } catch { /* storage off */ } };

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const still = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const cleanEmail = (v) => String(v).replace(/[\s\u00AD\u200B-\u200D\u2060\uFEFF]/g, "").toLowerCase();
const looksLikeEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);

// Mail services typed one key away. The access opens with this address, so the
// right one is offered before paying rather than looked for after.
const SLIPS = {
  "gmail.com": "gmial.com gmal.com gmai.com gamil.com gmaill.com gmali.com gnail.com gmail.co gmail.cm gmail.con gmail.om gmail.fr",
  "hotmail.com": "hotmial.com hotmal.com hotmai.com hotmil.com hotmail.co hotmail.con",
  "outlook.com": "outlok.com outloook.com outlook.co outlook.con",
  "icloud.com": "iclod.com icoud.com iclould.com icloud.co icloud.con icloud.fr",
  "yahoo.fr": "yaho.fr yahou.fr",
  "orange.fr": "orage.fr ornage.fr orang.fr",
  "wanadoo.fr": "wanado.fr wannadoo.fr",
  "laposte.net": "laposte.fr lapost.net",
};
function rightAddress(email) {
  const [name, host] = email.split("@");
  const meant = host && Object.keys(SLIPS).find((h) => SLIPS[h].split(" ").includes(host));
  return meant ? `${name}@${meant}` : "";
}

// Mollie's two scripts: the first has the card fields, the second the Apple Pay
// and Google Pay buttons, under a name of its own so that both can be there.
const SCRIPTS = { card: ["https://js.mollie.com/v1/mollie.js", "Mollie"], wallets: ["https://js.mollie.com/v2/mollie.js?compatible", "Mollie2"] };
const scripts = {};
const loadMollie = (which) => (scripts[which] ||= new Promise((resolve, reject) => {
  const [src, name] = SCRIPTS[which];
  const tag = Object.assign(document.createElement("script"), { src, async: true });
  const late = setTimeout(() => reject(new Error(`${src} took too long`)), 10000);
  tag.onload = () => { clearTimeout(late); if (window[name]) resolve(window[name]); else reject(new Error(`${src} is not Mollie's`)); };
  tag.onerror = () => { clearTimeout(late); reject(new Error(`${src} did not load`)); };
  document.head.append(tag);
}));

// The four card fields. One set per page: Mollie allows one of each kind, and
// keeps the listeners given to it through every mount. It only takes them once
// a field is mounted, and says a field is open by taking a class off its box.
const FIELDS = ["cardNumber", "expiryDate", "verificationCode", "cardHolder"];
const TYPED = { base: { color: "#111111", fontSize: "17px", "::placeholder": { color: "rgba(0,0,0,0)" } }, invalid: { color: "#b42318" } };
let cardSet = null;
// `hints`: what an empty field shows. Mollie only has one for the date, so all
// four are ours, laid over the field until something is typed.
function useCard(config, locale, hints, { onFail, onFixed }) {
  const boxes = useRef({});
  const tried = useRef(false); // a field left empty is only wrong once they pay
  const [ready, setReady] = useState(false);
  const [on, setOn] = useState("");
  const [typed, setTyped] = useState({});
  const [errors, setErrors] = useState({});
  const id = config?.profileId || "";
  const test = Boolean(config?.testmode);
  useEffect(() => {
    if (!id) return undefined;
    let alive = true;
    const mounted = [];
    (async () => {
      const Mollie = await loadMollie("card");
      if (!alive) return;
      if (!cardSet) {
        const mollie = Mollie(id, { locale, testmode: test });
        cardSet = { mollie, fields: FIELDS.map((name) => [name, mollie.createComponent(name, { styles: TYPED })]) };
      }
      cardSet.tell = (what, name, e) => {
        if (typeof e?.dirty === "boolean") setTyped((now) => (Boolean(now[name]) === e.dirty ? now : { ...now, [name]: e.dirty }));
        if (what === "focus") { setOn(name); return; }
        if (what === "blur") setOn((now) => (now === name ? "" : now));
        setErrors((now) => ({ ...now, [name]: Boolean(e?.error && e.touched && (e.dirty || tried.current)) }));
        if (what === "change" && !e?.error) onFixed();
      };
      for (const [name, field] of cardSet.fields) { field.mount(boxes.current[name]); mounted.push(field); }
      if (!cardSet.heard) {
        cardSet.heard = true;
        for (const [name, field] of cardSet.fields) for (const what of ["focus", "blur", "change"]) field.addEventListener(what, (e) => cardSet.tell(what, name, e));
      }
      // A field that never opens (an ad blocker, a strict network) would leave
      // the buyer in front of empty boxes. Only the time they are on screen
      // counts, in case this browser holds back what is further down the page.
      let seen = 0;
      while (FIELDS.some((name) => boxes.current[name]?.querySelector(".mollie-component--is-loading"))) {
        if (seen > 10000) throw new Error("the card fields did not open");
        await wait(200);
        if (!alive) return;
        const { top, bottom } = boxes.current.cardNumber.getBoundingClientRect();
        if (bottom > 0 && top < window.innerHeight && document.visibilityState === "visible") seen += 200;
      }
      setReady(true);
    })().catch((error) => { if (alive) onFail(error); });
    return () => { alive = false; setReady(false); setTyped({}); mounted.forEach((field) => { try { field.unmount(); } catch { /* already gone */ } }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, test, locale]);
  // The id is what a label's `for` and Mollie both look for.
  const box = (name) => ({ id: `pay-${name}`, ref: (el) => { boxes.current[name] = el; }, className: "pay-field", "data-mollie": name, "data-hint": typed[name] ? undefined : hints[name], ...(on === name ? { "data-on": "" } : {}), ...(errors[name] ? { "data-bad": "" } : {}) });
  return { box, errors, ready, token: () => { tried.current = true; return cardSet.mollie.createToken(); } };
}

// Apple Pay and Google Pay. Mollie draws the buttons from a session that holds
// the basket and lasts a quarter of an hour: another basket, or thirteen
// minutes, and they are drawn again from a new one. `open()` asks for it;
// `shown` says which are switched on at Mollie, once known. The line under them
// goes with them when this device has none.
// Mollie says it is ready before its buttons have asked the device, and its
// frame keeps 8 pixels when none can show: only its height, once settled, tells.
// And browsers do not draw a frame that is off the screen, where this one is on
// a phone: until it is settled it waits unseen in a corner of the screen.
const SESSION_LIFE = 13 * 60000;
function Wallets({ shown, basket, locale, open, onPay, or }) {
  const place = useRef(null);
  const [state, setState] = useState("loading");
  const [stale, setStale] = useState(false);
  const live = useRef({});
  const now = useRef({});
  now.current = { shown, basket, open, onPay };
  const any = Boolean(shown?.applepay || shown?.googlepay);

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
      checkout.on("submit", (event) => {
        event.defer();
        // Buttons drawn for another basket, or from a session about to end.
        if (!mine() || now.current.basket !== drawnFor || Date.now() - at > SESSION_LIFE + 60000) { event.reject(); draw.current(); return; }
        now.current.onPay(session.claim);
        event.resolve();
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
        <div className="pay-or">{or}</div>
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

// The total counts up or down to its new figure.
function useCount(to) {
  const [shown, setShown] = useState(to);
  const at = useRef(to);
  useEffect(() => {
    const from = at.current;
    if (from === to) return undefined;
    if (from == null || to == null || still()) { at.current = to; setShown(to); return undefined; }
    const began = performance.now();
    let frame = requestAnimationFrame(function step(time) {
      const k = Math.min(1, Math.max(0, time - began) / 320);
      at.current = k < 1 ? Math.round(from + (to - from) * (1 - (1 - k) ** 3)) : to;
      setShown(at.current);
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return shown;
}

// `tag(n, currency)`: a figure written in that currency; `apiError`: the
// server's message in the page's language; `optionPrices`: { mcp, ai, leads }
// in euros; `remember(code, plan)`: the payment started, for the rest of the
// site; `support`: where to write to us.
export default function PaymentPage({ t, lang, currency: theirs, tag, count, daily, refundDays, edits, optionPrices, apiBase, apiError, track, visitor, affiliate, knownEmail, remember, support }) {
  const [start] = useState(readAddress);
  const [plan, setPlan] = useState(start.plan);
  const [up, setUp] = useState(null); // { plan, box }: the size left for the bigger one, and what was said of it
  const [held, setHeld] = useState(start.held);
  const [picked, setPicked] = useState(start.options);
  const [currency, setCurrency] = useState(theirs);
  const [again, setAgain] = useState(0);
  const [answers, setAnswers] = useState({}); // the server's figures, for each order asked about
  const [ways, setWays] = useState(null); // { card, wallets, others }: how Mollie lets this be paid
  const [elsewhere, setElsewhere] = useState(false); // on Mollie's page only
  const [email, setEmail] = useState(() => readKept().email || knownEmail || "");
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState(null); // { at: "top" | "email" | "card", text, calm }
  const [back, setBack] = useState(start.back);
  const emailField = useRef(null);
  const noteLine = useRef(null);
  const form = useRef(null);

  const guess = () => {
    const euros = { lifetime: lifetimePromptPrice(), m12: PRICE_YEARLY, m3: quarterPrice(), m1: PRICE_MONTHLY, ...PACK_PRICES }[plan];
    const price = priceIn(euros, currency);
    // The MCP comes with these plans: it is not among their options.
    const options = SIZES[plan] ? [] : UPSELL_IDS.filter((id) => id !== "mcp" || !MCP_PLANS.includes(plan));
    return { plan, currency, price, size: SIZES[plan] || null, options: options.map((id) => ({ id, price: priceIn(optionPrices[id], currency) })), sets: options.length ? everyBasket(euros, (id) => optionPrices[id], currency) : {}, bigger: null, renews: MONTHS[plan] ? { months: MONTHS[plan], price } : null };
  };
  const onOffer = Object.keys(held).length > 0;
  // An offer's price is not guessed: the total waits for the server.
  const asking = JSON.stringify([plan, currency, held]);
  const quote = answers[asking] || (onOffer ? null : guess());
  const money = (n) => tag(n, currency);
  const offered = ["leads", "ai", "mcp"].filter((id) => quote?.options.some((o) => o.id === id));
  const ids = UPSELL_IDS.filter((id) => offered.includes(id) && picked.includes(id));
  const sum = (list) => quote.sets[setKey(list)]?.total ?? quote.price;
  const total = quote ? sum(ids) : null;
  const shown = useCount(total);
  const order = { plan, options: ids, ...held };

  const ask = async (action, more = {}) => {
    const r = await fetch(`${apiBase}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(action ? { action } : {}), lang, currency, visitor: visitor(), ...(affiliate() ? { ref: affiliate() } : {}), ...more }) });
    return { ...(await r.json().catch(() => ({}))), http: r.status };
  };

  // The page's own grounds, against the site's black.
  useEffect(() => {
    document.documentElement.classList.add("light-page");
    const bar = document.head.querySelector('meta[name="theme-color"]');
    const before = bar?.content;
    if (bar) bar.content = "#f1f1ee";
    return () => { document.documentElement.classList.remove("light-page"); if (bar) bar.content = before; };
  }, []);
  // The browser's back button brings the page back as it was left, waiting.
  useEffect(() => {
    const onShow = (e) => { if (e.persisted) setBusy(""); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // What the server says of this order.
  useEffect(() => {
    if (back) return undefined;
    let alive = true;
    ask("page", { plan, ...held }).catch(() => ({})).then((d) => {
      if (!alive) return;
      if (d.price) { setAnswers((now) => ({ ...now, [asking]: d })); setWays({ card: d.card, wallets: d.wallets, others: d.others }); if (!d.card) setElsewhere(true); return; }
      if (d.offerEnded || (onOffer && d.http < 500 && d.http !== 429)) { setHeld({}); setNote({ at: "top", calm: true, text: apiError(d, t("This offer has ended.", "Cette offre est terminée.")) }); return; }
      if (d.http === 400) { window.location.replace("/pricing"); return; }
      setElsewhere(true);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asking, again, back]);
  const viewed = useRef(false);
  useEffect(() => {
    if (back || viewed.current) return;
    viewed.current = true;
    track("checkout_page_viewed", { plan });
  }, [back, plan, track]);

  // On a phone the message can be a screen away from the button: brought to the
  // top, with the ways to pay right under it.
  useEffect(() => { if (note?.at === "top" && !back) noteLine.current?.scrollIntoView({ block: "start", behavior: still() ? "auto" : "smooth" }); }, [note, back]);

  // Back from the bank: wait for its answer, then on to the access, or here
  // again with the reason.
  useEffect(() => {
    if (!back) return undefined;
    let alive = true;
    const kept = readKept();
    const toAccess = (address) => window.location.replace(`/success?provider=mollie&claim=${encodeURIComponent(back)}${address ? `&email=${encodeURIComponent(address)}` : ""}`);
    const toForm = (d, text, calm) => {
      const was = { plan: PLANS.includes(d.plan) ? d.plan : plan, options: d.options || [], held: kept.claim === back && kept.held ? kept.held : {} };
      setPlan(was.plan);
      setPicked(was.options);
      setHeld(was.held);
      window.history.replaceState(null, "", addressOf(was.plan, was.options, was.held));
      setNote({ at: "top", text, calm });
      setBack("");
    };
    (async () => {
      const began = Date.now();
      for (;;) {
        const d = await ask("status", { claim: back }).catch(() => ({}));
        if (!alive) return;
        const waited = Date.now() - began;
        if (d.status === "paid") return void toAccess(d.email);
        if (d.status === "failed") {
          track("checkout_payment_failed", { reason: d.reason || "unknown", plan: d.plan || "" });
          return void toForm(d, refusalOf(t, d.reason));
        }
        if (d.status === "unknown") return void toForm(d, t("We could not find this payment. If your card was charged, write to us.", "On ne retrouve pas ce paiement. Si ta carte a été débitée, écris-nous."));
        if (d.status === "open" && waited > 5000) return void toForm(d, t("The payment was not finished. Nothing was charged.", "Le paiement n'est pas allé au bout. Rien n'a été prélevé."), true);
        // Accepted but still on its way: the next page keeps checking.
        if (waited > 30000) return void toAccess(kept.claim === back ? kept.paidWith : "");
        await wait(1500);
        if (!alive) return;
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [back]);

  const card = useCard(elsewhere || back ? null : ways?.card, lang === "fr" ? "fr_FR" : "en_US", { cardNumber: "1234 1234 1234 1234", expiryDate: t("MM / YY", "MM / AA"), verificationCode: "CVC", cardHolder: "Nadia Benali" }, {
    onFail: (error) => { console.error("Card fields:", error); setElsewhere(true); },
    onFixed: () => setNote((now) => (now?.at === "card" ? null : now)),
  });

  const set = (next) => {
    const added = next.filter((id) => !ids.includes(id));
    track("checkout_option", { plan, option: (added.length ? added : ids.filter((id) => !next.includes(id))).join("+"), on: added.length > 0 });
    setPicked(next);
  };

  const leave = (way, d, address) => {
    keep({ claim: d.claim, held, email: cleanEmail(email), paidWith: address || "" });
    remember(d.claim, plan);
    track("checkout_pay_clicked", { plan, way, options: ids.join("+") || "none" });
  };
  const failed = (d, fallback) => {
    setBusy("");
    if (d.field === "email") { setNote({ at: "email", text: apiError(d, fallback) }); return; }
    if (d.changed || d.offerEnded) { setAgain((n) => n + 1); if (d.offerEnded) setHeld({}); }
    if (d.eurosOnly) { setCurrency("EUR"); setUp(null); }
    if (d.tooMany) setElsewhere(true);
    setNote({ at: "top", text: apiError(d, fallback), calm: Boolean(d.changed || d.offerEnded || d.eurosOnly || d.tooMany) });
  };
  const noStart = t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.");

  // Heard on the form itself: Enter in one of Mollie's fields reaches it as an
  // event that does not bubble, which React's onSubmit never sees.
  const submit = useRef(null);
  submit.current = payByCard;
  useEffect(() => {
    const el = form.current;
    if (!el) return undefined;
    const onSubmit = (event) => { event.preventDefault(); submit.current(); };
    el.addEventListener("submit", onSubmit);
    return () => el.removeEventListener("submit", onSubmit);
  }, [back]);

  async function payByCard() {
    if (busy || total == null) return;
    if (elsewhere) { payElsewhere(); return; }
    const address = cleanEmail(email);
    if (!looksLikeEmail(address)) { setNote({ at: "email", text: t("Enter the email that will open your prompts.", "Entre l'email qui ouvrira tes prompts.") }); emailField.current?.focus(); return; }
    if (!card.ready) return;
    setBusy("card");
    setNote(null);
    try {
      const { token, error } = await card.token();
      // A wrong field has already been told of; anything else is Mollie's.
      if (error) { setBusy(""); setNote({ at: "card", text: noStart }); return; }
      const d = await ask("card", { ...order, total, email: address, cardToken: token });
      if (!d.next) { failed(d, noStart); return; }
      leave("card", d, address);
      window.location.assign(d.next);
    } catch { failed({}, noStart); }
  }

  // Mollie's own page: every other way to pay, and the way out when the fields
  // could not be shown here.
  async function payElsewhere() {
    if (busy) return;
    const address = cleanEmail(email);
    setBusy("elsewhere");
    setNote(null);
    try {
      const d = await ask("", { ...order, ...(looksLikeEmail(address) ? { email: address } : {}) });
      if (!d.checkoutUrl) { failed(d, noStart); return; }
      leave("mollie", d, address);
      window.location.assign(d.checkoutUrl);
    } catch { failed({}, noStart); }
  }

  if (back) {
    return (
      <main className="pay pay-wait">
        <MoventoLogo className="pay-logo" />
        <p role="status">{t("Checking your payment…", "On vérifie ton paiement…")}</p>
        <div aria-hidden="true" className="pay-line" />
      </main>
    );
  }

  const says = {
    lifetime: [t("Lifetime access", "Accès à vie"), t(`All ${count} prompts, and every new one`, `Les ${count} prompts et tous les prochains`)],
    m12: [t("Yearly access", "Accès annuel"), t(`All ${count} prompts for a year, and every new one`, `Les ${count} prompts pendant un an, et tous les nouveaux`)],
    m3: [t("3 months", "3 mois"), t(`${daily} prompts of your choice a day, out of ${count}`, `${daily} prompts au choix par jour, parmi les ${count}`)],
    m1: [t("Monthly", "Mensuel"), t(`${daily} prompts of your choice a day, out of ${count}`, `${daily} prompts au choix par jour, parmi les ${count}`)],
  }[plan] || [`${SIZES[plan]} prompts`, t(`You choose them right after, out of ${count}`, `Tu les choisis juste après, parmi les ${count}`)];
  const OPTIONS = {
    leads: { line: t("We find your clients", "On trouve tes clients"), cover: [t("Your clients", "Tes clients"), "#ff6a35", "#111"], name: t("Yes, find me clients", "Oui, trouve-moi des clients"), text: t("Real businesses in your town to contact, with the message ready to send.", "De vraies entreprises de ta ville à démarcher, avec le message prêt à envoyer.") },
    ai: { line: t("The prompts in your name", "Les prompts à ton nom"), cover: [t("Nadia's", "Chez Nadia"), "#ffd21f", "#111"], name: t("Yes, put my name on it", "Oui, mets mon nom dessus"), text: t(`The same design, rewritten with your brand, your words and your colors. ${edits} times.`, `Le même design, réécrit avec ta marque, tes textes et tes couleurs. ${edits} fois.`) },
    mcp: { line: t("Movento in Claude", "Movento dans Claude"), cover: [t("Movento in Claude", "Movento dans Claude"), "#111", "#fff"], name: t("Yes, I want it in Claude", "Oui, je le veux dans Claude"), text: t("You ask for a site in Claude, Lovable or Cursor. The prompt comes by itself.", "Tu demandes un site dans Claude, Lovable ou Cursor. Le prompt arrive tout seul.") },
  };
  const priceOf = (id) => quote.options.find((o) => o.id === id).price;
  const every = offered.length > 0 && ids.length === offered.length;
  const alone = offered.reduce((n, id) => n + priceOf(id), 0);
  const together = offered.length ? sum(offered) - sum([]) : 0;
  // A pack's one thing to add: the next size up.
  const box = up ? up.box : quote?.bigger ? { ...quote.bigger, from: quote.size } : null;
  const each = (price, size) => money(Math.round((price / size) * 100) / 100);
  const pay = total == null ? t("Pay", "Payer") : t(`Pay ${money(total)}`, `Payer ${money(total)}`);
  const slip = rightAddress(cleanEmail(email));
  // Said in the site's own words rather than in Mollie's.
  const cardError = card.errors.cardNumber ? t("Check the card number.", "Vérifie le numéro de la carte.")
    : card.errors.expiryDate ? t("Check the expiry date.", "Vérifie la date d'expiration.")
    : card.errors.verificationCode ? t("Check the security code.", "Vérifie le code de sécurité.")
    : note?.at === "card" && !card.errors.cardHolder ? note.text : "";

  return (
    <main className="pay" data-pay={plan}>
      <div className="pay-two">
        <section className="pay-left" aria-label={t("Your order", "Ta commande")}>
          <div className="pay-in">
            <header className="pay-top">
              <a href="/pricing" className="pay-back" aria-label={t("Back to the prices", "Revenir aux tarifs")}><svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M17 10H3.5M9 4 3 10l6 6" /></svg></a>
              <MoventoLogo className="pay-logo" />
            </header>
            <p className="pay-what">{t("Your order", "Ta commande")}</p>
            <p className="pay-total" aria-hidden="true">{shown == null ? "\u00a0" : money(shown)}</p>
            <p className="sr-only" aria-live="polite">{total == null ? "" : `${t("Total today", "Total aujourd'hui")} : ${money(total)}`}</p>
            <div className="pay-sheet">
              <div className="pay-row">
                <span className="pay-plan"><img src="/pay/sites.webp" alt="" width="84" height="58" /><span><b>{says[0]}</b><small>{says[1]}</small></span></span>
                <span className="pay-fig">{quote?.regular ? <s>{money(quote.regular)}</s> : null}{quote ? money(quote.price) : ""}</span>
              </div>
              {ids.length > 0 && offered.filter((id) => ids.includes(id)).map((id) => <div key={id} className="pay-row"><span>{OPTIONS[id].line}</span><span className="pay-fig">{money(priceOf(id))}</span></div>)}
              {quote?.sets[setKey(ids)]?.off > 0 && <div className="pay-row pay-off"><span>{t("Taken together", "Prises ensemble")}</span><span className="pay-fig">−{money(quote.sets[setKey(ids)].off)}</span></div>}
              <div className="pay-row pay-today"><span>{t("Total today", "Total aujourd'hui")}</span><span className="pay-fig">{total == null ? "" : money(total)}</span></div>
            </div>
            {(offered.length > 0 || box) && (
              <div className="pay-adds" role="group" aria-label={t("Add to your order", "Ajouter à ta commande")}>
                {box && (
                  <Add on={Boolean(up)} cover={[box.size ? `${box.size} prompts` : t("All of them", "Tous"), "#ff6a35", "#111"]}
                    name={box.size ? t(`Yes, ${box.size} prompts instead of ${box.from}, for ${money(box.more)} more`, `Oui, ${box.size} prompts au lieu de ${box.from}, pour ${money(box.more)} de plus`) : t(`Yes, every prompt for life, for ${money(box.more)} more`, `Oui, tous les prompts, à vie, pour ${money(box.more)} de plus`)}
                    text={box.size ? t(`A prompt comes to ${each(box.price, box.size)} instead of ${each(box.price - box.more, box.from)}.`, `Le prompt revient à ${each(box.price, box.size)} au lieu de ${each(box.price - box.more, box.from)}.`) : t(`All ${count} prompts and every new one, paid once.`, `Les ${count} prompts et tous les prochains, payés une fois.`)}
                    onClick={() => {
                      track("checkout_option", { plan: start.plan, option: box.plan, on: !up });
                      setPlan(up ? up.plan : box.plan);
                      setUp(up ? null : { plan, box });
                    }} />
                )}
                {offered.map((id) => {
                  const others = ids.filter((x) => x !== id);
                  const isOn = ids.includes(id);
                  // Ticked, its own price; not ticked, what it would really add.
                  const more = isOn ? priceOf(id) : Math.round((sum([...others, id]) - sum(others)) * 100) / 100;
                  return <Add key={id} on={isOn} cover={OPTIONS[id].cover} name={more > 0 ? t(`${OPTIONS[id].name} for ${money(more)}`, `${OPTIONS[id].name} pour ${money(more)}`) : t(`${OPTIONS[id].name}, at no extra cost`, `${OPTIONS[id].name}, c'est offert`)} text={OPTIONS[id].text} onClick={() => set(isOn ? others : [...others, id])} />;
                })}
              </div>
            )}
            {together > 0 && together < alone && (
              <div className="pay-all">
                <span>{offered.length > 2
                  ? t(`All three together: ${money(together)} instead of ${money(alone)}`, `Les trois ensemble : ${money(together)} au lieu de ${money(alone)}`)
                  : t(`Both together: ${money(together)} instead of ${money(alone)}`, `Les deux ensemble : ${money(together)} au lieu de ${money(alone)}`)}</span>
                <button type="button" className="pay-link" onClick={() => set(every ? [] : offered)}>{every ? t("Remove all", "Tout enlever") : offered.length > 2 ? t("Take all three", "Prendre les trois") : t("Take both", "Prendre les deux")}</button>
              </div>
            )}
          </div>
        </section>

        <section className="pay-right" aria-label={t("Payment", "Paiement")}>
          <form ref={form} className="pay-in" noValidate>
            <h1>{t("Payment", "Paiement")}</h1>
            {note?.at === "top" && <p ref={noteLine} role="alert" className="pay-note" data-calm={note.calm ? "" : undefined}>{note.text}</p>}
            {elsewhere ? (
              <p className="pay-fine">{t("You finish on Mollie's secure page.", "La suite se passe sur la page sécurisée de Mollie.")}</p>
            ) : (
              <>
                <Wallets shown={ways?.wallets} basket={JSON.stringify([order, currency])} locale={lang === "fr" ? "fr-FR" : "en-US"} open={() => ask("wallet", order)} onPay={(claim) => { setNote(null); leave("wallet", { claim }); }} or={t("or by card", "ou par carte")} />
                <label className="pay-name" htmlFor="pay-email">Email</label>
                <input id="pay-email" ref={emailField} className="pay-field" type="email" name="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={t("nadia@example.com", "nadia@exemple.fr")} value={email} onChange={(e) => { setEmail(e.target.value); if (note?.at === "email") setNote(null); }} aria-invalid={note?.at === "email" || undefined} aria-describedby="pay-email-help" />
                <p id="pay-email-help" className="pay-help" role={note?.at === "email" ? "alert" : undefined}>
                  {note?.at === "email" ? note.text
                    : slip ? <>{t("Did you mean", "Tu voulais dire")} <button type="button" className="pay-link" onClick={() => setEmail(slip)}>{slip}</button>{t("?", " ?")}</>
                    : t("It is what opens your prompts.", "C'est lui qui ouvre tes prompts.")}
                </p>
                <label id="pay-card" className="pay-name" htmlFor="pay-cardNumber">{t("Card", "Carte bancaire")}</label>
                <div className="pay-card" role="group" aria-labelledby="pay-card">
                  <div {...card.box("cardNumber")} />
                  <div {...card.box("expiryDate")} />
                  <div {...card.box("verificationCode")} />
                </div>
                {cardError && <p role="alert" className="pay-help">{cardError}</p>}
                <label className="pay-name" htmlFor="pay-cardHolder">{t("Name on the card", "Nom sur la carte")}</label>
                <div {...card.box("cardHolder")} />
                {card.errors.cardHolder && <p role="alert" className="pay-help">{t("Enter the name written on the card.", "Écris le nom inscrit sur la carte.")}</p>}
              </>
            )}
            {quote?.renews && <p className="pay-fine" style={{ marginTop: 20 }}>{quote.renews.months === 1 ? t(`${money(quote.renews.price)} a month.`, `${money(quote.renews.price)} par mois.`) : t(`${money(quote.renews.price)} every ${quote.renews.months} months.`, `${money(quote.renews.price)} tous les ${quote.renews.months} mois.`)} {t("You stop whenever you like.", "Tu arrêtes quand tu veux.")}</p>}
            <button type="submit" className="pay-go" disabled={Boolean(busy) || total == null}>
              {busy ? (busy === "card" ? t("Contacting your bank…", "On contacte ta banque…") : t("Taking you to Mollie…", "Direction Mollie…")) : <><svg viewBox="0 0 16 16" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 7h10v7H3zM5 7V4.7a3 3 0 0 1 6 0V7" /></svg><span>{pay}</span></>}
            </button>
            <p className="pay-fine" style={{ marginTop: 14 }}>
              {!quote?.renews && t("Paid once, no subscription. ", "Payé une fois, sans abonnement. ")}
              {t(`Refunded for ${refundDays} days, no reason asked. Payment encrypted by Mollie.`, `Remboursé pendant ${refundDays} jours, sans justification. Paiement chiffré par Mollie.`)}
            </p>
            <div className="pay-links pay-fine">
              {!elsewhere && <button type="button" className="pay-link" onClick={payElsewhere} disabled={Boolean(busy)}>{ways?.others ? t("Pay another way", "Payer avec un autre moyen") : t("Pay on Mollie's page", "Payer sur la page de Mollie")}</button>}
              <a className="pay-link" href="/cgv" target="_blank" rel="noopener">{t("Terms of sale", "Conditions de vente")}</a>
              {note?.at === "top" && !note.calm && <a className="pay-link" href={support}>{t("Write to us", "Nous écrire")}</a>}
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

// One thing to add, ticked or not. Never ticked beforehand.
function Add({ on, cover: [word, ground, ink], name, text, onClick }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} className="pay-add" onClick={onClick}>
      <span aria-hidden="true" className="pay-tick"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="#fff" strokeWidth="2"><path d="m2.5 8.5 3.6 3.6 7.4-8" /></svg></span>
      <span aria-hidden="true" className="pay-cover" style={{ background: ground, color: ink }}>{word}</span>
      <span><span className="pay-add-name">{name}</span><span className="pay-add-text">{text}</span></span>
    </button>
  );
}

// Why the bank said no, in words that say what to do. Mollie's reasons:
// docs.mollie.com/docs/mollie-components, "Handling errors".
function refusalOf(t, reason) {
  const nothing = t("Nothing was charged.", "Rien n'a été prélevé.");
  const other = t("Try again or use another card.", "Réessaie ou prends une autre carte.");
  const why = {
    insufficient_funds: t("There is not enough money available on this card.", "Il n'y a pas assez d'argent disponible sur cette carte."),
    card_expired: t("This card has expired.", "Cette carte a expiré."),
    invalid_cvv: t("The code on the back of the card is not the right one.", "Le code au dos de la carte n'est pas le bon."),
    invalid_card_number: t("The card number is not the right one.", "Le numéro de la carte n'est pas le bon."),
    invalid_card_holder_name: t("The name does not match the card.", "Le nom ne correspond pas à la carte."),
    invalid_card_type: t("This type of card is not accepted.", "Ce type de carte n'est pas accepté."),
    inactive_card: t("This card is not active yet.", "Cette carte n'est pas encore activée."),
    authentication_abandoned: t("The payment was not confirmed with your bank.", "Le paiement n'a pas été confirmé auprès de ta banque."),
    authentication_failed: t("Your bank could not confirm that it was you.", "Ta banque n'a pas pu confirmer que c'était toi."),
    authentication_required: t("Your bank could not confirm that it was you.", "Ta banque n'a pas pu confirmer que c'était toi."),
    authentication_unavailable_acs: t("Your bank is not answering.", "Ta banque ne répond pas."),
    canceled: t("You cancelled the payment.", "Tu as annulé le paiement."),
    expired: t("The payment took too long.", "Le paiement a pris trop de temps."),
  }[reason] || t("Your bank refused the card.", "Ta banque a refusé la carte.");
  return `${why} ${nothing} ${other}`;
}
