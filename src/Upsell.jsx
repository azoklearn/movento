import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MCP_DAILY_PROMPTS, MCP_PRICE, MONTHLY_DAILY_COPIES, UPSELL_IDS, upsellTotal } from "../shared/prompt-pricing.js";
import Sheet, { SHOTS, usePageLock } from "./Sheet.jsx";
import makeLaunches from "./Launches.jsx";
import { ApplePay } from "./ApplePay.jsx";

// What is offered once someone has an access: the three options paid once
// (MCP, the AI, the clients), and the full-screen launch of the MCP. Loaded
// only for them (React.lazy in App.jsx), which hands over its own helpers.
const EASE = [0.22, 1, 0.36, 1];
const FILM = "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/waffle-layer-scroll.mp4";

export default function makeUpsell({ t, eur, Icon, track, apiBase, apiError, visitorId, lang, currency, gap, tag, promptCount, aiEdits, prices, walletSession }) {
  const priceOf = (id) => (id === "mcp" ? MCP_PRICE : prices[id] || 0);
  const OPTIONS = {
    mcp: {
      title: t("Movento inside your AI", "Movento dans ton IA"),
      text: t("Ask for a site: your AI takes the right prompt and builds it.", "Demande un site : ton IA prend le bon prompt et le construit."),
      done: t("Connect my AI", "Brancher mon IA"), href: "/account#mcp",
    },
    ai: {
      title: t("The prompt in your brand", "Le prompt à ta marque"),
      text: t(`Rewritten with your business, your copy, your colors. ${aiEdits} times.`, `Réécrit avec ton activité, tes textes, tes couleurs. ${aiEdits} fois.`),
      done: t("Adapt a prompt", "Adapter un prompt"), href: "/ai",
    },
    leads: {
      title: t("Clients to contact", "Des clients à contacter"),
      text: t("Real businesses near you, the message ready to send.", "De vraies entreprises près de chez toi, message prêt à envoyer."),
      done: t("Find clients", "Trouver des clients"), href: "/leads",
    },
  };

  const post = (body) => fetch(`${apiBase}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const REFUSED = () => t("Your saved card was declined. Try again to pay with another card.", "Ta carte enregistrée a été refusée. Réessaie pour payer avec une autre carte.");

  // One payment for the options asked: charged to the card Mollie keeps for
  // this member when there is one, else through Mollie's page.
  function useBuy(email) {
    const [card, setCard] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [added, setAdded] = useState(null);
    useEffect(() => {
      if (!email) return undefined;
      let alive = true;
      post({ action: "saved-card", email }).then((r) => r.json()).then((d) => { if (alive && d?.card?.label) setCard(d.card); }).catch(() => {});
      return () => { alive = false; };
    }, [email]);
    const buy = useCallback(async (ids, source) => {
      if (busy) return;
      setBusy(true);
      setError("");
      track(card ? "upsell_oneclick" : "upsell_checkout", { addons: ids.join(","), source });
      try {
        const r = await post({ lang, currency, visitor: visitorId(), plan: "addons", email, addons: ids, oneClick: Boolean(card) });
        const d = await r.json().catch(() => ({}));
        if (d.declined) { setCard(null); throw new Error(REFUSED()); }
        if (r.ok && d.charged) {
          let paid = d.paid;
          // Mollie confirms a card charge within seconds: asked again a little.
          for (let i = 0; !paid && i < 12; i += 1) {
            await new Promise((resolve) => setTimeout(resolve, 2000));
            const s = await post({ action: "oneclick-status", email, paymentId: d.paymentId }).then((x) => x.json()).catch(() => ({}));
            if (s.declined) { setCard(null); throw new Error(REFUSED()); }
            paid = s.paid;
          }
          track("upsell_oneclick_paid", { addons: ids.join(","), source, paid: Boolean(paid) });
          setAdded({ ids, amount: Number(d.amount), card: d.card, pending: !paid });
          setBusy(false);
          return;
        }
        if (!r.ok || !d.checkoutUrl) throw new Error(apiError(d, t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.")));
        window.location.assign(d.checkoutUrl);
      } catch (err) {
        setError(err.message);
        setBusy(false);
      }
    }, [busy, card, email]);
    return { card, busy, error, added, buy };
  }

  const Spinner = () => <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
  const Pay = ({ children, busy, className = "", ...p }) => (
    <button type="button" disabled={busy} {...p} className={`flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-white px-5 text-[16px] font-semibold tracking-[-0.015em] text-black transition-[transform,background-color] duration-200 hover:bg-white/90 active:scale-[0.985] disabled:opacity-70 ${className}`}>{busy ? <Spinner /> : children}</button>
  );

  // The same options with Apple Pay, beside that button on an iPhone.
  const BesideApple = ({ email, ids, source, children }) => (
    <ApplePay lang={lang} off={!email} basket={`${ids.join()} ${currency}`} session={() => walletSession({ plan: "addons", wallet: true, email, addons: ids })}
      onPaying={() => track("apple_pay", { plan: ids.join(), from: source })}>{children}</ApplePay>
  );

  // What each option does, shown rather than drawn: sites passing by, the same
  // design in two brands, businesses found around a place.
  function Glimpse({ id }) {
    const still = useReducedMotion();
    const [n, setN] = useState(0);
    useEffect(() => {
      if (still || id === "leads") return undefined;
      const timer = setInterval(() => setN((v) => v + 1), id === "mcp" ? 1500 : 2300);
      return () => clearInterval(timer);
    }, [id, still]);
    const frame = "relative h-[52px] w-[80px] flex-none overflow-hidden rounded-[9px] bg-[#1b1b1e] sm:h-[66px] sm:w-[106px]";
    if (id === "leads") {
      return (
        <span aria-hidden="true" className={frame}>
          <svg viewBox="0 0 106 66" className="h-full w-full">
            <g stroke="#fff" strokeOpacity=".13" strokeWidth="5" fill="none"><path d="M-4 20 112 6M-4 50 112 42M28-4 40 70M76-4 82 70" /></g>
            <g stroke="#fff" strokeOpacity=".08" strokeWidth="2.5" fill="none"><path d="M-4 36 112 25M54-4 60 70M8-4 16 70M98-4 104 70" /></g>
            {[[33, 22], [79, 31], [57, 47]].map(([x, y], i) => (
              <motion.g key={i} initial={still ? false : { opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 + i * 0.16, type: "spring", stiffness: 380, damping: 18 }}>
                <path transform={`translate(${x} ${y})`} d="M0 7C-5 1-6-1-6-4a6 6 0 1 1 12 0C6-1 5 1 0 7Z" fill="#fff" /><circle cx={x} cy={y - 4} r="2.1" fill="#101012" />
              </motion.g>
            ))}
          </svg>
        </span>
      );
    }
    const list = id === "mcp" ? [0, 4, 9, 1, 13] : [2, -1];
    const src = (i) => (i < 0 ? "/shots/moo-2.jpg" : SHOTS[i]);
    return (
      <span aria-hidden="true" className={frame}>
        {list.map((i, k) => (
          <img key={i} src={src(i)} alt="" width="560" height="294" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-[clip-path] duration-[900ms] ease-[cubic-bezier(0.65,0,0.25,1)]"
            style={{ zIndex: k === n % list.length ? 2 : k === (n - 1 + list.length) % list.length ? 1 : 0, clipPath: k === n % list.length || n === 0 || k === (n - 1 + list.length) % list.length ? "inset(0 0 0 0)" : "inset(0 0 0 100%)" }} />
        ))}
      </span>
    );
  }

  function Added({ added, onClose }) {
    const next = OPTIONS[added.ids.find((id) => id === "mcp") || added.ids[0]];
    return (
      <motion.div data-upsell-added initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
        <h2 className="text-[29px] font-medium leading-[1.05] tracking-[-0.045em]">{added.pending ? t("Payment going through.", "Paiement en cours.") : t("It's yours.", "C'est à toi.")}</h2>
        <p className="mt-2.5 text-[15px] leading-6 text-white/60">
          {added.pending
            ? t("Your bank is confirming it: the options open by themselves within a few minutes.", "Ta banque confirme : les options s'ouvrent toutes seules d'ici quelques minutes.")
            : added.ids.map((id) => OPTIONS[id].title).join(", ") + "."}
          {" "}{eur(added.amount)}{added.card ? ` · ${added.card}` : ""}
        </p>
        <a href={added.pending ? "/account" : next.href} onClick={(e) => {
          // Already on that page: read again, with the options open.
          const to = added.pending ? "/account" : next.href;
          if (window.location.pathname !== to.split("#")[0]) return;
          e.preventDefault();
          window.history.replaceState(null, "", to);
          window.location.reload();
        }} className="mt-6 flex h-[54px] w-full items-center justify-center rounded-full bg-white text-[16px] font-semibold tracking-[-0.015em] text-black transition hover:bg-white/90">{added.pending ? t("Open my account", "Voir mon compte") : next.done}</a>
        {onClose && <button type="button" onClick={onClose} className="mx-auto mt-1 block h-11 px-4 text-[14px] text-white/50 hover:text-white">{t("Close", "Fermer")}</button>}
      </motion.div>
    );
  }

  // The options left to take: pick one or more, or all of them in one go. The
  // price under the finger is always the one charged (upsellTotal).
  function OptionsPanel({ email, held = [], title, text, source = "panel", large = false, onClose, onSettled }) {
    const offers = useMemo(() => UPSELL_IDS.filter((id) => !held.includes(id)), []); // eslint-disable-line react-hooks/exhaustive-deps
    const [picked, setPicked] = useState([]);
    const { card, busy, error, added, buy } = useBuy(email);
    useEffect(() => { if (offers.length) track("upsell_shown", { first: offers[0], source }); }, [offers, source]);
    useEffect(() => { if (added) onSettled?.("added"); }, [added]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!offers.length) return null;
    if (added) return <Added added={added} onClose={onClose} />;

    const all = upsellTotal(offers, priceOf);
    const some = upsellTotal(picked, priceOf);
    // The ticks are the choice, nothing else ever moves them. Nothing ticked,
    // the button takes them all, as it says.
    const ids = picked.length ? picked : offers;
    // Two at the price of the three: the line under the button says so.
    const free = picked.length > 0 && picked.length < offers.length && some.total >= all.total;
    const sum = upsellTotal(ids, priceOf);
    const every = offers.length > 1 && ids.length === offers.length;
    const name = every ? (offers.length === 2 ? t("both", "les 2") : t("all 3", "les 3")) : "";
    const hint = offers.length === 1 ? t("Paid once, no subscription.", "Payé une fois, sans abonnement.")
      : free ? t("Same price if you take all three.", "Au même prix, tu peux prendre les trois.")
      : every ? (sum.total < sum.separate ? t(`Together instead of ${eur(sum.separate)} separately. Paid once.`, `Ensemble, au lieu de ${eur(sum.separate)} séparément. Payé une fois.`) : t("Paid once, no subscription.", "Payé une fois, sans abonnement."))
      : t(`${gap(all.total, sum.total)} more and you have ${offers.length === 2 ? "both" : "all three"}.`, `Pour ${gap(all.total, sum.total)} de plus, tu as ${offers.length === 2 ? "les deux" : "les trois"}.`);

    return (
      <div data-post-purchase>
        <h2 className={`font-medium [text-wrap:balance] ${large ? "text-[clamp(1.95rem,8.6vw,2.4rem)] leading-[1] tracking-[-0.055em] min-[900px]:text-[clamp(2.4rem,3.5vw,3.7rem)]" : "text-[29px] leading-[1.05] tracking-[-0.045em]"}`}>{title || t("Go faster.", "Va plus vite.")}</h2>
        {text && <p className="mt-2.5 text-[15px] leading-6 text-white/60">{text}</p>}
        <div className="mt-5 border-t border-white/[0.09]">
          {offers.map((id) => {
            const on = picked.includes(id);
            return (
              <button key={id} type="button" role="checkbox" aria-checked={on} disabled={busy} onClick={() => setPicked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))}
                className="group flex w-full items-center gap-3.5 border-b border-white/[0.09] py-4 text-left transition-opacity active:opacity-70">
                <Glimpse id={id} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3"><span className="text-[16.5px] font-semibold tracking-[-0.02em]">{OPTIONS[id].title}</span><span className="flex-none text-[15px] tabular-nums text-white/80">{eur(priceOf(id))}</span></span>
                  <span className="mt-1 flex items-end justify-between gap-3">
                    <span className="text-[13.5px] leading-[1.42] text-white/55">{OPTIONS[id].text}</span>
                    <span aria-hidden="true" className={`grid h-[22px] w-[22px] flex-none place-items-center rounded-full transition-colors duration-200 ${on ? "bg-white text-black" : "text-transparent shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.28)] group-hover:shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.6)]"}`}><Icon name="tick" className="h-3 w-3" /></span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className={source === "popup" || source === "mcp_launch" ? "sticky bottom-0 -mx-1 bg-[linear-gradient(transparent,var(--sheet,#101012)_22px)] px-1 pt-5" : "pt-5"}>
          <BesideApple email={email} ids={ids} source={source}><Pay busy={busy} onClick={() => buy(ids, source)}>
            <span>{card ? t(`Pay ${eur(sum.total)} in 1 click`, `Payer ${eur(sum.total)} en 1 clic`) : every ? t(`Take ${name} · ${eur(sum.total)}`, `Prendre ${name} · ${eur(sum.total)}`) : ids.length > 1 ? t(`Add these ${ids.length} · ${eur(sum.total)}`, `Ajouter les ${ids.length} · ${eur(sum.total)}`) : t(`Add · ${eur(sum.total)}`, `Ajouter · ${eur(sum.total)}`)}</span>
          </Pay></BesideApple>
          <p className="mt-3 text-center text-[13px] leading-5 text-white/50">{hint}{card && <><br />{t(`Charged to your ${card.label}.`, `Débité sur ta ${card.label}.`)}</>}</p>
        </div>
        {error && <p role="alert" className="mt-2 text-center text-[13px] text-rose-300">{error}</p>}
        {onClose && <button type="button" onClick={() => { track("upsell_declined", { source }); onSettled?.("declined"); onClose(); }} className="mx-auto mt-1 block h-11 px-4 text-[14px] text-white/50 transition hover:text-white">{t("No thanks", "Non merci")}</button>}
      </div>
    );
  }

  function OptionsSheet({ onClose, ...p }) {
    return (
      <Sheet data-member-upsell onClose={onClose} label={t("Options for your access", "Options pour ton accès")} shots={[9, 4, 0]}>
        {(close) => <div className="px-5 pt-3 sm:px-7 sm:pb-3 sm:pt-7"><OptionsPanel {...p} source="popup" onClose={close} /></div>}
      </Sheet>
    );
  }

  // The launch, full screen. First what it does, as it happens: a site asked
  // for in plain words, Movento going through its prompts, the one it stops on
  // opening as the finished site. Then the offer, with that site still running:
  // the MCP alone, or with `all` every option this member does not have yet.
  const ASK = t("Make me a site for my brownie brand", "Fais-moi un site pour ma marque de brownies");
  const REEL = [3, 9, 4, 14, 1, 10, 6, 16, 2, 12, 8, 5, 13, 11, 7, 17, 0, 15, 18];
  const STOP = REEL.indexOf(0);
  function McpLaunch({ email, held = [], fairUse = false, all = false, onClose, onSettled }) {
    const still = useReducedMotion();
    const [scene, setScene] = useState(still ? 3 : 0); // 0 the request, 1 the search, 2 the site, 3 the offer
    const [typed, setTyped] = useState(0);
    const [more, setMore] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [box, setBox] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
    const film = useRef(null);
    const root = useRef(null);
    const { card, busy, error, added, buy } = useBuy(email);
    usePageLock();
    const others = UPSELL_IDS.filter((id) => id !== "mcp" && !held.includes(id));
    const total = upsellTotal(["mcp", ...others], priceOf);
    const list = all && others.length > 0;
    useEffect(() => { if (added) onSettled?.("added"); }, [added]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
      track("mcp_launch_shown", { offer: list ? "all" : "mcp", left: 1 + others.length });
      root.current?.focus({ preventScroll: true });
      const size = () => setBox({ w: window.innerWidth, h: window.innerHeight });
      window.addEventListener("resize", size);
      return () => window.removeEventListener("resize", size);
    }, []);
    const close = useCallback((why) => { track("mcp_launch_closed", { why }); setLeaving(true); setTimeout(onClose, 240); }, [onClose]);
    useEffect(() => {
      const key = (e) => { if (e.key === "Escape") close("escape"); };
      window.addEventListener("keydown", key);
      return () => window.removeEventListener("keydown", key);
    }, [close]);
    // The pace of it: 1.3 s to write, 2 s to search, 1.9 s on the site.
    useEffect(() => {
      if (still || scene === 3) return undefined;
      if (scene === 0) {
        // By the clock, so a slow phone skips letters rather than time.
        const from = performance.now() + 420;
        const id = setInterval(() => {
          const n = Math.floor((performance.now() - from) / 32);
          setTyped(Math.max(0, Math.min(ASK.length, n)));
          if (n > ASK.length + 12) setScene(1);
        }, 32);
        return () => clearInterval(id);
      }
      const id = setTimeout(() => setScene(scene + 1), scene === 1 ? 2350 : 1950);
      return () => clearTimeout(id);
    }, [scene, still]);
    // The film opens on the pour, where the print left off, not on its start.
    useEffect(() => { if (scene >= 1) film.current?.load?.(); }, [scene >= 1]); // eslint-disable-line react-hooks/exhaustive-deps
    const cue = (e) => { const v = e.currentTarget; if (v.duration > 1) v.currentTime = v.duration * 0.47; };
    useEffect(() => { if (scene >= 2) film.current?.play?.().catch(() => {}); }, [scene]);

    const wide = box.w >= 900;
    // Where the site stands in the end; every earlier state is a scale of it.
    const end = wide
      ? (() => { const w = Math.min(box.w * 0.56, (box.h - 96) * (16 / 9)); const h = w * (9 / 16); return { w, h, x: box.w * 0.035, y: (box.h - h) / 2 }; })()
      : { w: box.w, h: Math.min(box.w * 0.72, box.h * 0.37), x: 0, y: 0 };
    // On a phone the site keeps what the list of options leaves it.
    const open = Boolean(added || more || list);
    const strip = list && !added ? Math.round(Math.max(74, Math.min(end.h - 34, box.h - 340 - 88 * (others.length + 1)))) : 74;
    const cw = wide ? 400 : Math.round(box.w * 0.66);
    const ch = Math.round(cw * (294 / 560));
    const at = (s, cx, cy) => ({ scale: s, x: cx - (end.w * s) / 2, y: cy - (end.h * s) / 2 });
    const cover = Math.max(box.w / end.w, box.h / end.h) * 1.01;
    const mid = box.h * 0.5;
    const place = scene < 2 ? at(cw / end.w, box.w / 2, mid) : scene === 2 ? at(cover, box.w / 2, box.h / 2) : { scale: 1, x: end.x, y: end.y };
    const line = (i) => ({ initial: still ? false : { opacity: 0, y: 26 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.75, delay: 0.38 + i * 0.075, ease: EASE } });

    return (
      <motion.div ref={root} data-mcp-launch={scene} role="dialog" aria-modal="true" aria-label={list ? t("Options for your access", "Options pour ton accès") : t("Movento MCP is out", "Le MCP Movento est sorti")} tabIndex={-1} initial={{ opacity: 0 }} animate={{ opacity: leaving ? 0 : 1 }} transition={{ duration: leaving ? 0.22 : 0.35 }}
        className="fixed inset-0 z-[95] overflow-hidden bg-[#050506] text-[#FAFAFA] outline-none">
        {/* the prompts going by */}
        <AnimatePresence>
          {scene === 1 && (
            <motion.div key="reel" aria-hidden="true" className="absolute left-0 flex gap-3 will-change-transform" style={{ top: mid - ch / 2 }}
              initial={{ x: box.w + 40, opacity: 0 }} animate={{ x: box.w / 2 - cw / 2 - STOP * (cw + 12), opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.28 } }} transition={{ x: { duration: 1.95, ease: [0.16, 0.84, 0.24, 1] }, opacity: { duration: 0.2 } }}>
              {REEL.map((i, k) => <motion.img key={i} src={SHOTS[i]} alt="" width="560" height="294" className="flex-none rounded-[6px]" style={{ width: cw, height: ch }} animate={{ opacity: k === STOP ? 1 : 0.22 }} transition={{ delay: 1.75, duration: 0.4 }} />)}
            </motion.div>
          )}
        </AnimatePresence>

        {/* the site itself, from the print it was to the whole screen */}
        <motion.div className="absolute left-0 top-0 origin-top-left overflow-hidden bg-[#1a0f10] will-change-transform" style={{ width: end.w, height: end.h }}
          initial={still ? place : { ...place, opacity: 0 }} animate={{ ...place, opacity: scene >= 2 ? 1 : 0, borderRadius: scene === 3 && wide ? 14 : 0 }}
          transition={{ scale: { duration: scene === 2 ? 0.95 : 0.9, ease: scene === 2 ? [0.7, 0, 0.18, 1] : [0.6, 0, 0.12, 1] }, x: { duration: scene === 2 ? 0.95 : 0.9, ease: scene === 2 ? [0.7, 0, 0.18, 1] : [0.6, 0, 0.12, 1] }, y: { duration: scene === 2 ? 0.95 : 0.9, ease: scene === 2 ? [0.7, 0, 0.18, 1] : [0.6, 0, 0.12, 1] }, opacity: { duration: 0.12 }, borderRadius: { duration: 0.6 } }}>
          <img src={SHOTS[0]} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <motion.video ref={film} src={FILM} muted loop playsInline preload="none" onLoadedMetadata={cue} aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: scene >= 2 ? 1 : 0 }} transition={{ delay: 0.35, duration: 0.5 }} className="absolute inset-0 h-full w-full object-cover" />
          {!wide && <motion.span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(transparent,#050506)]" animate={{ opacity: scene === 3 ? 1 : 0 }} transition={{ duration: 0.6 }} />}
        </motion.div>

        {/* what is being said over it */}
        <AnimatePresence>
          {scene < 2 && (
            <motion.p key="ask" aria-label={ASK} className="absolute inset-x-6 mx-auto max-w-[13ch] text-center text-[clamp(2.7rem,12.4vw,6.6rem)] font-medium leading-[0.98] tracking-[-0.06em] will-change-transform" style={{ top: mid, transformOrigin: "50% 100%" }}
              initial={{ y: "-50%", scale: 1 }} animate={scene === 0 ? { y: "-50%", scale: 1 } : { y: `calc(-100% - ${ch / 2 + 34}px)`, scale: wide ? 0.36 : 0.52 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ duration: 0.85, ease: [0.7, 0, 0.12, 1] }}>
              {/* The whole sentence holds its place; the letters come in. */}
              <span aria-hidden="true">{ASK.slice(0, typed)}<span className={`-mr-[0.06em] inline-block h-[0.78em] w-[0.06em] translate-y-[0.08em] bg-white ${scene === 0 ? "animate-pulse" : "opacity-0"}`} /><span className="opacity-0">{ASK.slice(typed)}</span></span>
            </motion.p>
          )}
          {scene === 1 && (
            <motion.p key="search" className="absolute inset-x-5 text-center text-[17px] tracking-[-0.015em] text-white/60 min-[900px]:text-[20px]" style={{ top: mid + ch / 2 + 30 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ delay: 0.25, duration: 0.4 }}>
              {t(`Movento is looking through ${promptCount} prompts`, `Movento cherche parmi ${promptCount} prompts`)}
            </motion.p>
          )}
          {scene === 2 && (
            <motion.div key="built" className="absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,rgba(5,5,6,0.82))] px-6 pb-[max(48px,env(safe-area-inset-bottom))] pt-32 sm:px-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ delay: 0.55, duration: 0.45 }}>
              <p className="text-[clamp(2rem,7.6vw,4.4rem)] font-medium leading-[1.02] tracking-[-0.05em]">{t("Your site is built.", "Ton site est construit.")}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* the offer */}
        {scene === 3 && (
          <div className="absolute inset-0 overflow-y-auto overscroll-contain" style={wide ? { left: end.x + end.w } : undefined}>
            {!wide && <motion.div aria-hidden="true" initial={false} animate={{ height: open ? strip : end.h - 34 }} transition={{ duration: 0.6, ease: EASE }} />}
            <div className={`flex flex-col ${wide ? "min-h-full justify-center px-[clamp(32px,4.4vw,76px)] py-12" : `px-5 pb-[max(14px,env(safe-area-inset-bottom))] ${open ? "bg-[linear-gradient(transparent,#050506_78px)] pt-8" : ""}`}`} style={{ "--sheet": "#050506", minHeight: wide ? undefined : open ? box.h - strip : box.h - end.h + 34 }}>
              {open ? (
                <div className={wide ? "" : "relative z-10 pt-4"}>
                  {added ? <Added added={added} onClose={() => close("done")} /> : (
                    <motion.div {...(list ? line(0) : {})}>
                      <OptionsPanel email={email} held={held} source="mcp_launch" large={list} onSettled={onSettled}
                        title={!list ? t("All three, one price.", "Les trois, un seul prix.") : others.length === 2 ? t("Three options to go faster.", "Trois options pour aller plus vite.") : t("Two options to go faster.", "Deux options pour aller plus vite.")}
                        onClose={() => (list ? close("later") : setMore(false))} />
                    </motion.div>
                  )}
                </div>
              ) : (
                <>
                  <motion.h2 {...line(0)} className="relative text-[clamp(2.15rem,9.4vw,2.6rem)] font-medium leading-[0.99] tracking-[-0.055em] [text-wrap:balance] min-[900px]:text-[clamp(2.6rem,4.1vw,4.4rem)]">{t("It's here. Plug Movento into your AI.", "Ça y est. Branche Movento à ton IA.")}</motion.h2>
                  <motion.p {...line(1)} className="mt-4 max-w-[27rem] text-[15.5px] leading-[1.5] text-white/65 min-[900px]:mt-6 min-[900px]:text-[17px]">{t(`The Movento MCP is out. You ask for a site, your AI finds the prompt among the ${promptCount} and builds it. Nothing left to copy.`, `Le MCP Movento vient de sortir. Tu demandes un site, ton IA trouve le prompt parmi les ${promptCount} et le construit. Plus rien à copier.`)}</motion.p>
                  <motion.p {...line(2)} className="mt-3 text-[15.5px] text-white min-[900px]:text-[17px]">{t("Lovable, Claude, Cursor, Codex.", "Lovable, Claude, Cursor, Codex.")}</motion.p>
                  <div className="mt-auto pt-6 min-[900px]:mt-0 min-[900px]:max-w-[27rem] min-[900px]:pt-10">
                    <motion.p {...line(3)} className="flex items-end gap-3"><span className="text-[52px] font-medium leading-[0.9] tracking-[-0.06em] tabular-nums">{eur(MCP_PRICE)}</span><span className="text-[14px] leading-[1.35] text-white/55">{t("paid once", "payé une fois")}<br />{fairUse ? t(`${MONTHLY_DAILY_COPIES} prompts a day, as on your plan`, `${MONTHLY_DAILY_COPIES} prompts par jour, comme ton offre`) : t(`up to ${MCP_DAILY_PROMPTS} prompts a day`, `jusqu'à ${MCP_DAILY_PROMPTS} prompts par jour`)}</span></motion.p>
                    <motion.div {...line(4)} className="mt-5">
                      <BesideApple email={email} ids={["mcp"]} source="mcp_launch"><Pay busy={busy} onClick={() => buy(["mcp"], "mcp_launch")}>{card ? t(`Pay ${eur(MCP_PRICE)} in 1 click`, `Payer ${eur(MCP_PRICE)} en 1 clic`) : t(`Plug in my AI · ${eur(MCP_PRICE)}`, `Brancher mon IA · ${eur(MCP_PRICE)}`)}</Pay></BesideApple>
                      {card && <p className="mt-2.5 text-center text-[13px] text-white/50">{t(`Charged to your ${card.label}.`, `Débité sur ta ${card.label}.`)}</p>}
                      {error && <p role="alert" className="mt-2.5 text-center text-[13px] text-rose-300">{error}</p>}
                    </motion.div>
                    <motion.div {...line(5)} className="mt-1.5 flex items-center justify-between text-[14px]">
                      {others.length > 0 ? <button type="button" onClick={() => { track("mcp_launch_more"); setMore(true); }} className="h-11 text-white underline decoration-white/35 underline-offset-4">{others.length === 2 ? t(`The 3 options for ${eur(total.total)}`, `Les 3 options pour ${eur(total.total)}`) : t(`The 2 options for ${eur(total.total)}`, `Les 2 options pour ${eur(total.total)}`)}</button> : <span />}
                      <button type="button" onClick={() => close("later")} className="h-11 text-white/50 transition hover:text-white">{t("Later", "Plus tard")}</button>
                    </motion.div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
        <button type="button" onClick={() => (scene < 3 ? setScene(3) : close("cross"))} aria-label={scene < 3 ? t("Skip the animation", "Passer l'animation") : t("Close", "Fermer")}
          className="absolute right-4 top-[max(14px,env(safe-area-inset-top))] z-20 grid h-11 min-w-11 place-items-center rounded-full bg-black/45 px-3 text-[14px] text-white/80 transition hover:text-white">{scene < 3 ? t("Skip", "Passer") : <Icon name="close" className="h-4 w-4" />}</button>
      </motion.div>
    );
  }

  return { OptionsPanel, OptionsSheet, McpLaunch, ...makeLaunches({ t, eur, tag, Icon, track, lang, currency, apiBase, apiError, useBuy, Pay, BesideApple, walletSession, Added, prices, promptCount }) };
}
