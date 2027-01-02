import { visitorId } from "./visitor.js";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePageLock } from "./Sheet.jsx";
import CITY from "./ville.json";
import { ApplePay } from "./ApplePay.jsx";
import { LockedPreview, PromptPreview, previewIsPage, unlockUrl } from "./ReadyPrompt.jsx";

// The full-screen launches shown to who has already paid for something:
//   ReadyLaunch     the prompt they asked for is ready: what it looks like, and
//                   the way to open it.
//   LeadsLaunch     "On trouve tes clients": a town at night, the shops with no
//                   site light up, one of them gets its message.
//   LifetimeLaunch  lifetime, for who holds packs or a subscription: the wall
//                   of designs, theirs lit, then all of them.
// Loaded with the rest of the options (src/Upsell.jsx).
const EASE = [0.22, 1, 0.36, 1];

// public/prints/ville.webp: real streets and buildings (OpenStreetMap), with no
// name on them. src/ville.json: in the same square, some of its buildings as
// SVG paths, each with the wait before it lights.
export const LEADS_SHOTS = ["/prints/ville.webp"];
export const LIFETIME_SHOTS = ["/prints/mur.webp"];
// public/prints/mur.webp: 56 designs of the library, 8 by 7.
const WALL = { cols: 8, rows: 7 };

export default function makeLaunches({ t, eur, tag, Icon, track, lang, currency, apiBase, apiError, useBuy, Pay, BesideApple, walletSession, Added, prices, promptCount }) {
  const LATER = () => t("Later", "Plus tard");

  // The window, followed while it is open.
  function useBox() {
    const [box, setBox] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
    useEffect(() => {
      const size = () => setBox({ w: window.innerWidth, h: window.innerHeight });
      window.addEventListener("resize", size);
      return () => window.removeEventListener("resize", size);
    }, []);
    // Side by side on a computer, and on a phone held sideways, where the
    // height is what is missing.
    const short = box.h < 520;
    return { ...box, short, wide: box.w >= 900 || (short && box.w >= 640) };
  }

  // What both have in common: over everything, the page still behind it, gone
  // on Escape, the focus inside.
  function Screen({ label, name, stage, leaving, close, skip, children }) {
    const root = useRef(null);
    usePageLock();
    useEffect(() => { root.current?.focus({ preventScroll: true }); }, []);
    useEffect(() => {
      const key = (e) => {
        if (e.key === "Escape") { close("escape"); return; }
        if (e.key !== "Tab" || !root.current) return;
        const all = [...root.current.querySelectorAll("button, a[href]")].filter((el) => !el.disabled && el.offsetParent !== null);
        if (!all.length) return;
        const at = document.activeElement;
        if (e.shiftKey && (at === all[0] || at === root.current)) { e.preventDefault(); all[all.length - 1].focus(); }
        else if (!e.shiftKey && at === all[all.length - 1]) { e.preventDefault(); all[0].focus(); }
      };
      window.addEventListener("keydown", key);
      return () => window.removeEventListener("keydown", key);
    }, [close]);
    return (
      <motion.div ref={root} data-member-launch={name} data-stage={stage} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} initial={{ opacity: 0 }} animate={{ opacity: leaving ? 0 : 1 }} transition={{ duration: leaving ? 0.22 : 0.4 }}
        className="fixed inset-0 z-[95] overflow-hidden bg-[#050506] text-[#FAFAFA] outline-none">
        {children}
        <button type="button" onClick={skip || (() => close("cross"))} aria-label={skip ? t("Skip the animation", "Passer l'animation") : t("Close", "Fermer")}
          className="absolute right-4 top-[max(14px,env(safe-area-inset-top))] z-20 grid h-11 min-w-11 place-items-center rounded-full bg-black/55 px-3 text-[14px] text-white/85 transition hover:text-white">{skip ? t("Skip", "Passer") : <Icon name="close" className="h-4 w-4" />}</button>
      </motion.div>
    );
  }
  function useLeave(onClose, event) {
    const [leaving, setLeaving] = useState(false);
    const close = useCallback((why) => { track(event, { why }); setLeaving(true); setTimeout(onClose, 230); }, [onClose, event]);
    return [leaving, close];
  }
  const rise = (still, i, from = 0.15) => ({ initial: still ? false : { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: from + i * 0.075, ease: EASE } });

  /* ---------------------------------------------------- the clients */

  const LETTER = t(
    "Hello, I came across your bakery while looking for one nearby. I could not find a website under your name, and that is a shame: most of your customers look for you on their phone first.",
    "Bonjour, je suis tombé sur votre boulangerie en cherchant dans le quartier. Je n'ai pas trouvé de site internet à votre nom, et c'est dommage : la plupart de vos clients vous cherchent d'abord sur leur téléphone.",
  );
  // At the right of some of the lit buildings: where on the map, and the trade.
  const TRADES = [
    [47.6, 52.6, t("Bakery", "Boulangerie")],
    [45.9, 32.6, t("Garage", "Garage")],
    [34.7, 38, t("Hairdresser", "Coiffeur")],
    [30.7, 51.4, t("Florist", "Fleuriste")],
    [54.2, 65, t("Restaurant", "Restaurant")],
    [73.8, 54, t("Plumber", "Plombier")],
    [45.9, 77.6, t("Dentist", "Dentiste")],
    [38.5, 9.7, t("Butcher", "Boucherie")],
  ];
  const DEPTH = 1100;
  const HOLD = [1350, 1500, 1900, 4300]; // how long each scene stays

  function LeadsLaunch({ email, onClose, onSettled }) {
    const still = useReducedMotion();
    const box = useBox();
    const [scene, setScene] = useState(still ? 4 : 0); // 0 the town, 1 its shops, 2 those with no site, 3 one of them, 4 the offer
    const [typed, setTyped] = useState(0);
    const [leaving, close] = useLeave(onClose, "leads_launch_closed");
    const { card, busy, error, added, buy } = useBuy(email);
    const price = eur(prices.leads);
    useEffect(() => { track("leads_launch_shown"); }, []);
    useEffect(() => { if (added) onSettled?.("added"); }, [added]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
      if (scene > 3) return undefined;
      const id = setTimeout(() => setScene(scene + 1), HOLD[scene]);
      return () => clearTimeout(id);
    }, [scene]);
    useEffect(() => {
      if (scene !== 3) return undefined;
      // By the clock, so a slow phone skips letters rather than time.
      const from = performance.now() + 750;
      const id = setInterval(() => {
        const n = Math.floor((performance.now() - from) / 13);
        setTyped(Math.max(0, Math.min(LETTER.length, n)));
        if (n >= LETTER.length) clearInterval(id);
      }, 26);
      return () => clearInterval(id);
    }, [scene]);

    const { wide, short } = box;
    const side = Math.max(box.w, box.h) * 1.9;
    const [ax, ay] = CITY.at;
    // Where the lit bakery stands on the screen, and how the town is seen.
    const strip = Math.round(Math.max(190, Math.min(box.h * 0.56, box.h - (card ? 442 : 412))));
    const view = [
      { x: box.w * 0.5, y: box.h * 0.4, scale: 0.8, rotateX: 54, rotateZ: -20 },
      { x: box.w * 0.5, y: box.h * 0.4, scale: 0.88, rotateX: 50, rotateZ: -13 },
      { x: box.w * 0.5, y: box.h * 0.4, scale: 0.98, rotateX: 46, rotateZ: -6 },
      { x: box.w * 0.5, y: box.h * (wide ? 0.36 : 0.27), scale: 1.95, rotateX: 40, rotateZ: 7 },
      wide ? { x: box.w * 0.29, y: box.h * 0.5, scale: 1, rotateX: 42, rotateZ: 12 } : { x: box.w * 0.5, y: strip * 0.56, scale: 0.82, rotateX: 44, rotateZ: 12 },
    ][scene];
    // The names stand over the map, sharp, and follow their building: the same
    // turn, scale and perspective as the picture, worked out for each point.
    const town = useRef(null);
    const names = useRef([]);
    const place = (v) => {
      const a = (v.rotateZ * Math.PI) / 180;
      const b = (v.rotateX * Math.PI) / 180;
      TRADES.forEach(([mx, my], i) => {
        const el = names.current[i];
        if (!el) return;
        const px = ((mx - ax) / 100) * side;
        const py = ((my - ay) / 100) * side;
        const down = px * Math.sin(a) + py * Math.cos(a);
        const near = DEPTH / (DEPTH - down * Math.sin(b));
        const x = box.w * 0.5 + (v.x + (px * Math.cos(a) - py * Math.sin(a)) * v.scale - box.w * 0.5) * near;
        const y = box.h * 0.4 + (v.y + down * Math.cos(b) * v.scale - box.h * 0.4) * near;
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`;
        // Not under the words, nor cut by the edge.
        el.style.visibility = x > 0 && x + el.offsetWidth < (wide && scene === 4 ? box.w * 0.47 : box.w - 8) && y > (wide ? 60 : 78) && y < (scene === 4 ? (wide ? box.h : strip * 0.78) : box.h * 0.62) ? "visible" : "hidden";
      });
    };
    useEffect(() => { if (still) place(view); }); // nothing moves: nothing calls it
    const lines = [t("In your town,", "Dans ta ville,"), t("shops.", "des commerces."), t("With no website.", "Sans site internet.")];

    return (
      <Screen label={t("We find your clients", "On trouve tes clients")} name="leads" stage={scene} leaving={leaving} close={close} skip={scene < 4 ? () => setScene(4) : null}>
        {/* the town */}
        <div aria-hidden="true" className="absolute inset-0" style={{ perspective: DEPTH, perspectiveOrigin: "50% 40%" }}>
          <motion.div ref={town} onUpdate={place} onAnimationStart={() => { if (town.current) town.current.style.willChange = "transform"; }} onAnimationComplete={() => { if (town.current) town.current.style.willChange = "auto"; }} className="absolute left-0 top-0" style={{ width: side, height: side, marginLeft: -side * (ax / 100), marginTop: -side * (ay / 100), transformOrigin: `${ax}% ${ay}%` }}
            initial={still ? view : { ...view, scale: 0.7, rotateZ: -26 }} animate={view} transition={{ duration: scene === 3 ? 1.5 : scene === 4 ? 1.3 : 2.2, ease: scene >= 3 ? [0.6, 0, 0.12, 1] : [0.3, 0, 0.3, 1] }}>
            <img src="/prints/ville.webp" alt="" className="absolute inset-0 h-full w-full" />
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
              <g fill="#e9e9ee">{CITY.shops.map(([d, wait]) => <path key={d} d={d} style={{ opacity: scene === 0 ? 0 : scene === 1 ? 0.78 : 0.16, transition: `opacity ${scene === 1 ? 420 : 700}ms ease ${scene === 1 ? wait : 0}ms` }} />)}</g>
              <g fill="#ffd28a">{CITY.clients.map(([d, wait], i) => <path key={d} d={d} style={{ opacity: scene === 0 ? 0 : scene === 1 ? 0.72 : scene === 3 && i ? 0.35 : 1, fill: scene === 1 ? "#e9e9ee" : "#ffd28a", transition: `opacity 600ms ease ${scene === 1 ? wait : 0}ms, fill 700ms ease ${scene === 2 ? wait * 0.7 : 0}ms` }} />)}</g>
            </svg>
          </motion.div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden text-[14px] font-medium tracking-[-0.02em] min-[900px]:text-[16px]">
          {TRADES.map(([, , name], i) => <span key={name} ref={(el) => { names.current[i] = el; }} className="absolute left-0 top-0 whitespace-nowrap" style={{ textShadow: "0 0 4px #050506, 0 0 8px #050506", opacity: scene === 2 || scene === 4 ? 1 : 0, transition: `opacity 450ms ease ${scene === 2 ? 300 + i * 90 : scene === 4 ? 700 : 0}ms` }}>{name}</span>)}
        </div>
        {/* the far end of the town, and the foot of the screen, in the dark */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: wide && scene === 4
          ? "linear-gradient(90deg, transparent 38%, #050506 57%), linear-gradient(#050506, transparent 26%, transparent 80%, #050506)"
          : scene === 4 ? `linear-gradient(#050506, transparent ${strip * 0.42}px, transparent ${strip * 0.72}px, #050506 ${strip}px)` : "linear-gradient(#050506, transparent 22%, transparent 48%, rgba(5,5,6,0.94) 78%)" }} />

        <AnimatePresence>
          {scene < 3 && (
            <motion.p key="lines" exit={{ opacity: 0, y: -14, transition: { duration: 0.3 } }} className="absolute inset-x-6 bottom-[max(9svh,64px)] text-[clamp(2.6rem,11.4vw,6rem)] font-[400] leading-[1] tracking-[-0.055em] sm:inset-x-12">
              {lines.slice(0, scene + 1).map((line, i) => (
                <motion.span key={line} className="block" initial={{ opacity: 0, y: 26 }} animate={{ opacity: i === scene ? 1 : 0.42, y: 0 }} transition={{ duration: 0.65, ease: EASE }}>{line}</motion.span>
              ))}
            </motion.p>
          )}
          {scene === 3 && (
            <motion.div key="letter" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16, transition: { duration: 0.25 } }} transition={{ duration: 0.7, delay: 0.35, ease: EASE }} className="absolute inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] mx-auto max-w-[560px] rounded-[20px] bg-[#111114] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] sm:bottom-[9svh] sm:p-7">
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-[20px] font-medium tracking-[-0.03em] sm:text-[23px]">{t("The bakery round the corner", "La boulangerie du coin")}</p>
                <p className="flex-none text-[13px] text-white/55">{t("Example", "Exemple")}</p>
              </div>
              <p className="mt-0.5 text-[15px] text-[#ffd28a]">{t("No website found", "Aucun site trouvé")}</p>
              {/* The whole letter holds its place; the words come in. */}
              <p aria-label={LETTER} className="mt-4 border-t border-white/12 pt-4 text-[15.5px] leading-[1.5] text-white/80 sm:text-[17px]"><span aria-hidden="true">{LETTER.slice(0, typed)}<span className="opacity-0">{LETTER.slice(typed)}</span></span></p>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: typed >= LETTER.length ? 1 : 0 }} transition={{ duration: 0.3 }} className="mt-3 text-[15px] font-medium">{t("Ready to send.", "Prêt à envoyer.")}</motion.p>
            </motion.div>
          )}
        </AnimatePresence>

        {scene === 4 && (
          <div className="absolute inset-0 overflow-y-auto overscroll-contain" style={wide ? { left: "54%" } : undefined}>
            <div className={`flex flex-col ${wide ? `min-h-full justify-center px-[clamp(32px,4.4vw,76px)] ${short ? "py-3" : "py-12"}` : "justify-end px-5 pb-[max(14px,env(safe-area-inset-bottom))]"}`} style={wide ? undefined : { minHeight: box.h, paddingTop: strip }}>
              {added ? <Added added={added} onClose={() => close("done")} /> : (
                <>
                  <motion.h2 {...rise(still, 0)} style={short ? { fontSize: 32 } : undefined} className="text-[clamp(2.3rem,10vw,2.9rem)] font-[400] leading-[0.98] tracking-[-0.055em] [text-wrap:balance] min-[900px]:text-[clamp(2.8rem,4.2vw,4.5rem)]">{t("Your next clients are already there.", "Tes prochains clients sont déjà là.")}</motion.h2>
                  <motion.p {...rise(still, 1)} className="mt-4 max-w-[28rem] text-[16px] leading-[1.5] text-white/70 min-[900px]:mt-6 min-[900px]:text-[17.5px]">{t("Pick a trade and a town. You get real businesses to contact, the ones with no website first, and the message ready to send.", "Choisis un métier et une ville. Tu reçois de vraies entreprises à contacter, celles sans site en premier, et le message prêt à envoyer.")}</motion.p>
                  <div className={`sm:max-w-[27rem] ${short ? "pt-4" : "pt-7 min-[900px]:pt-10"}`}>
                    <motion.p {...rise(still, 2)} className="flex items-end gap-3"><span className="text-[54px] font-[400] leading-[0.88] tracking-[-0.06em] tabular-nums">{price}</span><span className="text-[14.5px] leading-[1.35] text-white/60">{t("paid once", "payé une fois")}<br />{t("10 searches a day", "10 recherches par jour")}</span></motion.p>
                    <motion.div {...rise(still, 3)} className={short ? "mt-4" : "mt-6"}>
                      <BesideApple email={email} ids={["leads"]} source="leads_launch"><Pay busy={busy} onClick={() => buy(["leads"], "leads_launch")}>{card ? t(`Pay ${price} in 1 click`, `Payer ${price} en 1 clic`) : t("Find my clients", "Trouver mes clients")}</Pay></BesideApple>
                      {card && <p className="mt-2.5 text-center text-[13.5px] text-white/55">{t(`Charged to your ${card.label}.`, `Débité sur ta ${card.label}.`)}</p>}
                      {error && <p role="alert" className="mt-2.5 text-center text-[13.5px] text-rose-300">{error}</p>}
                    </motion.div>
                    <motion.div {...rise(still, 4)} className="mt-1.5 flex items-center justify-between text-[14.5px]">
                      <a href="/account#options" onClick={(e) => {
                        track("leads_launch_others");
                        // Already on that page: this closes, and it is shown.
                        if (window.location.pathname !== "/account" || !document.getElementById("options")) return;
                        e.preventDefault();
                        close("others");
                        setTimeout(() => document.getElementById("options")?.scrollIntoView({ behavior: still ? "auto" : "smooth" }), 300);
                      }} className="inline-flex h-11 items-center text-white/75 underline decoration-white/30 underline-offset-4 transition hover:text-white">{t("The other options", "Les autres options")}</a>
                      <button type="button" onClick={() => close("later")} className="h-11 min-w-11 text-right text-white/60 transition hover:text-white">{LATER()}</button>
                    </motion.div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
        <p className="pointer-events-none absolute left-4 top-[max(26px,calc(env(safe-area-inset-top)+12px))] text-[11.5px] text-white/55">© OpenStreetMap</p>
      </Screen>
    );
  }

  /* ---------------------------------------------------- lifetime */

  // The wall: columns of designs, each one a piece of the same picture, all in
  // the dark but theirs, then lit from theirs outwards.
  function Wall({ w, h, cols, lit, mine, own, still }) {
    const gap = cols > 4 ? 10 : 6;
    const tw = (w - gap * (cols - 1)) / cols;
    const th = tw * (2 / 3);
    const rows = Math.ceil(h / (th + gap)) + 2;
    const cells = useMemo(() => {
      const all = [];
      for (let c = 0; c < cols; c += 1) for (let r = 0; r < rows; r += 1) {
        const y = r * (th + gap) - (c % 2 ? th * 0.55 : 0) - th * 0.25;
        all.push({ c, r, y, far: Math.hypot((c + 0.5) * (tw + gap) - w * 0.5, y + th / 2 - h * 0.46) });
      }
      all.slice().sort((a, b) => a.far - b.far).forEach((cell, i) => { cell.rank = i; });
      return all;
    }, [cols, rows, tw, th, gap, w, h]);
    const reach = Math.max(...cells.map((x) => x.far));
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        {Array.from({ length: cols }, (_, c) => (
          <div key={c} className="absolute inset-y-0" style={{ left: c * (tw + gap), width: tw, animation: still ? "none" : `mv-wall-${c % 2 ? "up" : "down"} 26s ease-in-out infinite alternate` }}>
            {cells.filter((x) => x.c === c).map((x) => {
              const n = (x.r * cols + x.c) % (WALL.cols * WALL.rows);
              const his = x.rank < own;
              return (
                <div key={x.r} className="absolute left-0 overflow-hidden bg-[#111114]" style={{ top: x.y, width: tw, height: th, borderRadius: cols > 4 ? 8 : 6 }}>
                  <div className="absolute inset-0 bg-cover" style={{
                    ...(his && mine[x.rank] ? { backgroundImage: `url(${mine[x.rank]})`, backgroundPosition: "center" }
                      : { backgroundImage: "url(/prints/mur.webp)", backgroundSize: `${WALL.cols * 100}% ${WALL.rows * 100}%`, backgroundPosition: `${((n % WALL.cols) / (WALL.cols - 1)) * 100}% ${(Math.floor(n / WALL.cols) / (WALL.rows - 1)) * 100}%` }),
                    opacity: lit || his ? 1 : 0.1, transition: still ? "none" : `opacity 800ms cubic-bezier(0.22,1,0.36,1) ${lit ? Math.round((x.far / reach) * 1250) : 0}ms`,
                  }} />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  // quote: what the server asks (api/mollie-checkout.js "upgrade-quote"), its
  // amounts in the visitor's own currency already. count: the prompts they
  // hold in packs, 0 for a subscriber. later: what it costs them from 2 January.
  function LifetimeLaunch({ email, quote: asked, count = 0, mine = [], perDay = 0, later = 0, onClose }) {
    const still = useReducedMotion();
    const box = useBox();
    const [quote, setQuote] = useState(asked);
    const start = count || perDay || promptCount;
    const [lit, setLit] = useState(still);
    const [n, setN] = useState(still ? promptCount : start);
    const [open, setOpen] = useState(still);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [leaving, close] = useLeave(onClose, "lifetime_launch_closed");
    useEffect(() => { track("lifetime_launch_shown", { from: count ? "pack" : "subscription", price: quote.price }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
      if (still) return undefined;
      const a = setTimeout(() => setLit(true), 1500);
      const b = setTimeout(() => setOpen(true), 2750);
      return () => { clearTimeout(a); clearTimeout(b); };
    }, [still]);
    useEffect(() => {
      if (!lit || still || start === promptCount) { if (lit) setN(promptCount); return undefined; }
      let id = 0;
      const from = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - from) / 1500);
        setN(Math.round(start + (promptCount - start) * (1 - (1 - k) ** 3)));
        if (k < 1) id = requestAnimationFrame(step);
      };
      id = requestAnimationFrame(step);
      return () => cancelAnimationFrame(id);
    }, [lit]); // eslint-disable-line react-hooks/exhaustive-deps

    const pay = async () => {
      if (busy) return;
      setBusy(true);
      setError("");
      track("lifetime_launch_pay", { price: quote.price });
      try {
        const r = await fetch(`${apiBase}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "upgrade", email, lang, currency, visitor: visitorId() }) });
        const d = await r.json().catch(() => ({}));
        // The quote can be some minutes old: never charged more than the button said.
        if (r.ok && d.price > quote.price) { setQuote({ ...quote, price: d.price, lifetime: quote.lifetime + d.price - quote.price }); setBusy(false); setError(t(`The price has just changed: it is now ${tag(d.price)}.`, `Le prix vient de changer : c'est maintenant ${tag(d.price)}.`)); return; }
        if (r.ok && d.checkoutUrl) { window.location.assign(d.checkoutUrl); return; }
        throw new Error(apiError(d, ""));
      } catch (e) {
        setError(e.message && e.name !== "TypeError" ? e.message : t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant."));
        setBusy(false);
      }
    };

    const { wide, short } = box;
    const price = tag(quote.price);
    const wall = wide ? { w: Math.min(box.w * 0.6, box.w - (short ? 330 : 480)), h: box.h, cols: box.w > 1500 ? 6 : box.w > 900 ? 5 : 4 } : { w: box.w, h: box.h * 0.84, cols: 4 };
    const before = count ? t(count > 1 ? "prompts are yours today" : "prompt is yours today", count > 1 ? "prompts sont à toi aujourd'hui" : "prompt est à toi aujourd'hui")
      : perDay ? t("prompts a day, for now", "prompts par jour, pour l'instant") : t("prompts, as long as you subscribe", "prompts, tant que tu es abonné");
    const text = count
      ? t(`Unlock the ${promptCount - count} other prompts, and every one added next. You can also ask for a made-to-order prompt.`, `Débloque les ${promptCount - count} autres prompts, et tous ceux qui arrivent. Tu peux aussi demander un prompt sur mesure.`)
      : t("Copy what you want, when you want, and ask for a made-to-order prompt. No more subscription.", "Copie ce que tu veux, quand tu veux, et demande un prompt sur mesure. Plus d'abonnement.");

    return (
      <Screen label={t("Lifetime access", "L'accès à vie")} name="lifetime" stage={open ? 2 : lit ? 1 : 0} leaving={leaving} close={close}>
        <style>{"@keyframes mv-wall-up{to{transform:translateY(-34px)}}@keyframes mv-wall-down{to{transform:translateY(26px)}}"}</style>
        <div className={`absolute top-0 ${wide ? "right-0" : "inset-x-0"}`} style={{ width: wall.w, height: wall.h }}>
          <Wall {...wall} lit={lit} mine={mine} own={Math.min(count || perDay || 1, 10)} still={still} />
          <div className="pointer-events-none absolute inset-0" style={{ background: wide ? "linear-gradient(90deg, #050506, transparent 34%)" : "linear-gradient(transparent 46%, rgba(5,5,6,0.8) 78%, #050506 96%)" }} />
          {/* On a phone the words need more room once they are all there. */}
          {!wide && <div className="pointer-events-none absolute inset-0 transition-opacity duration-700" style={{ opacity: open ? 1 : 0, background: "linear-gradient(transparent 30%, rgba(5,5,6,0.74) 54%, #050506 72%)" }} />}
        </div>
        <div className="absolute inset-0 overflow-y-auto overscroll-contain" style={wide ? { right: "52%" } : undefined}>
          <div className={`flex min-h-full flex-col ${wide ? `justify-center pl-[clamp(40px,5.5vw,96px)] pr-6 ${short ? "py-3" : "py-12"}` : "justify-end px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-[max(110px,min(34svh,calc(100svh-430px)))]"}`}>
            <p aria-live="off" className="relative text-[clamp(6rem,30vw,8.6rem)] font-[380] leading-[0.8] tracking-[-0.075em] tabular-nums min-[900px]:text-[clamp(9rem,15vw,15rem)]" style={short ? { fontSize: 72 } : undefined}><span aria-hidden="true">{n}</span><span className="sr-only">{promptCount}</span></p>
            <div className="relative mt-4 h-[30px] text-[21px] tracking-[-0.03em] min-[900px]:mt-7 min-[900px]:h-[38px] min-[900px]:text-[28px]">
              <AnimatePresence initial={false}>
                <motion.p key={lit ? "after" : "before"} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.45, ease: EASE }} className="absolute inset-x-0 top-0 whitespace-nowrap">{lit ? t("prompts, for good.", "prompts, pour toujours.") : before}</motion.p>
              </AnimatePresence>
            </div>
            <motion.div initial={still ? false : { height: 0, opacity: 0 }} animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }} transition={{ height: { duration: 0.75, ease: EASE }, opacity: { duration: 0.6, delay: 0.2 } }} className="relative overflow-hidden" inert={open ? undefined : ""}>
              <div className="sm:max-w-[27rem]">
                <p className="mt-3 text-[16px] leading-[1.5] text-white/75 min-[900px]:mt-5 min-[900px]:text-[17.5px]">{text}</p>
                <p className={`flex items-end gap-3 ${short ? "mt-4" : "mt-6 min-[900px]:mt-9"}`}><span className="flex-none text-[54px] font-[400] leading-[0.88] tracking-[-0.06em] tabular-nums">{price}</span><span className="text-[14.5px] leading-[1.35] text-white/65">{t("paid once", "payé une fois")}<br />{quote.credit > 0 ? (quote.subscription
                  ? t(`${tag(quote.lifetime)} less the ${tag(quote.credit)} you already paid`, `${tag(quote.lifetime)} moins tes ${tag(quote.credit)} déjà payés`)
                  : t(`${tag(quote.lifetime)} less the ${tag(quote.credit)} of your ${quote.packs?.every((p) => p.size === 1) ? "prompt" : "pack"}${quote.packs?.length > 1 ? "s" : ""}`, `${tag(quote.lifetime)} moins les ${tag(quote.credit)} de ${quote.packs?.length > 1 ? "tes" : "ton"} ${quote.packs?.every((p) => p.size === 1) ? "prompt" : "pack"}${quote.packs?.length > 1 ? "s" : ""}`)) : t("nothing more to pay after", "plus rien à payer ensuite")}</span></p>
                <div className={short ? "mt-4" : "mt-6"}>
                  <ApplePay lang={lang} off={!email} basket={`${email} ${quote.price} ${currency}`} session={() => walletSession({ action: "upgrade", wallet: true, email }, quote.price)} onPaying={() => track("apple_pay", { plan: "upgrade", from: "lifetime_launch" })}>
                    <Pay busy={busy} onClick={pay}>{t(`Unlock everything · ${price}`, `Tout débloquer · ${price}`)}</Pay>
                  </ApplePay>
                  {error && <p role="alert" className="mt-2.5 text-center text-[13.5px] text-rose-300">{error}</p>}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-4 text-[14.5px]">
                  <span className="text-white/65">{later > quote.price ? t(`${tag(later)} from January 2`, `${tag(later)} dès le 2 janvier`) : ""}</span>
                  <button type="button" onClick={() => close("later")} className="h-11 min-w-11 flex-none text-right text-white/60 transition hover:text-white">{LATER()}</button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </Screen>
    );
  }

  /* ---------------------------------------------------- their prompt */

  function ReadyLaunch({ email, ready, onClose }) {
    const still = useReducedMotion();
    const { wide, short } = useBox();
    const [leaving, close] = useLeave(onClose, "ready_launch_closed");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const mine = ready.status === "done";
    const page = previewIsPage(ready.preview);
    const price = eur(ready.price || 0);
    useEffect(() => { track("ready_launch_shown", { paid: !mine }); }, [mine]);
    const pay = async () => {
      if (busy) return;
      setBusy(true);
      setError("");
      track("ready_unlock", { from: "launch" });
      try {
        window.location.assign(await unlockUrl({ apiBase, apiError, failed: t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant."), email, id: ready.id, lang, currency, visitor: visitorId() }));
      } catch (e) {
        setError(e.message);
        setBusy(false);
      }
    };
    const look = "flex h-[54px] w-full items-center justify-center rounded-full px-5 text-[16px] font-semibold tracking-[-0.015em] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28)] transition hover:bg-white/10";
    const shown = ready.preview && !page;
    // Not paid for yet: the result is there, blurred behind its padlock.
    const locked = !mine && shown;
    const opens = (
      <ApplePay lang={lang} off={!email} basket={`${ready.id} ${currency}`} session={() => walletSession({ action: "custom-unlock", wallet: true, email, id: ready.id }, 0, "addons")} onPaying={() => track("apple_pay", { plan: "custom_unlock", from: "ready_launch" })}>
        <Pay busy={busy} onClick={pay}>{t(`Unlock my site · ${price}`, `Débloquer mon site · ${price}`)}</Pay>
      </ApplePay>
    );
    const name = ready.what || ready.url;
    return (
      <Screen label={t("Your site is ready", "Ton site est prêt")} name="ready" stage={1} leaving={leaving} close={close}>
        <div className="absolute inset-0 overflow-y-auto overscroll-contain">
          <div className={wide ? `grid min-h-full items-center gap-[clamp(32px,4vw,72px)] px-[clamp(32px,4.4vw,76px)] ${short ? "py-4" : "py-14"} ${shown ? "grid-cols-[minmax(320px,0.62fr)_1fr]" : "max-w-[640px]"}` : "flex min-h-full flex-col justify-end pb-[max(14px,env(safe-area-inset-bottom))] pt-[max(76px,calc(env(safe-area-inset-top)+62px))]"}>
            {shown && <motion.div {...rise(still, 0)} className={wide ? "order-2" : "mb-8 mt-auto"}>{locked
              ? <div className={wide ? "" : "px-5"}><LockedPreview src={ready.preview} label={name} title={t("Your site is behind", "Ton site est derrière")} className={wide ? (short ? "min-h-[320px]" : "min-h-[min(62svh,560px)]") : "min-h-[330px]"}>{opens}</LockedPreview></div>
              : <PromptPreview src={ready.preview} label={name} className={`w-full object-contain ${wide ? "max-h-[78svh] rounded-[18px]" : "max-h-[46svh]"}`} />}</motion.div>}
            <div className={wide ? "" : "mt-auto px-5"}>
              <motion.h2 {...rise(still, 1)} style={short ? { fontSize: 34 } : undefined} className="text-[clamp(2.7rem,12vw,3.4rem)] font-[400] leading-[0.98] tracking-[-0.055em] [text-wrap:balance] min-[900px]:text-[clamp(3rem,4.6vw,5rem)]">{t("Your site is ready.", "Ton site est prêt.")}</motion.h2>
              {name && <motion.p {...rise(still, 2)} className="mt-4 text-[17px] leading-[1.45] text-white [overflow-wrap:anywhere]">{name}</motion.p>}
              <motion.p {...rise(still, 2)} className="mt-2 max-w-[28rem] text-[16px] leading-[1.5] text-white/70">{mine
                ? t("Copy it and paste it into Lovable, Cursor or Claude.", "Copie-le et colle-le dans Lovable, Cursor ou Claude.")
                : page
                  ? t("See what it makes. If you like it, unlock its prompt and build your site.", "Regarde ce que ça donne. Si ça te plaît, débloque son prompt et crée ton site.")
                  : t("Unlock it and you get its prompt. Paste it into your AI, it builds the site, then ask it to put your own details in.", "Débloque-le et tu reçois son prompt. Colle-le dans ton IA, elle crée le site, puis demande-lui d'y mettre tes informations.")}</motion.p>
              <motion.div {...rise(still, 3)} className={`grid gap-2.5 sm:max-w-[27rem] ${short ? "mt-4" : "mt-7"}`}>
                {page && <a href={ready.preview} target="_blank" rel="noopener noreferrer" onClick={() => track("ready_preview_opened")} className={look}>{t("See the result", "Voir le résultat")}</a>}
                {mine
                  ? <a href="/sur-mesure" className="flex h-[54px] w-full items-center justify-center rounded-full bg-white px-5 text-[16px] font-semibold tracking-[-0.015em] text-black transition hover:bg-white/90">{t("See my prompt", "Voir mon prompt")}</a>
                  : locked ? null : opens}
              </motion.div>
              {error && <p role="alert" className="mt-2.5 text-[13.5px] text-rose-300 sm:max-w-[27rem]">{error}</p>}
              <button type="button" onClick={() => close("later")} className="mt-1.5 h-11 min-w-11 text-left text-[14.5px] text-white/60 transition hover:text-white">{LATER()}</button>
            </div>
          </div>
        </div>
      </Screen>
    );
  }

  return { LeadsLaunch, LifetimeLaunch, ReadyLaunch };
}
