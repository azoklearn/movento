import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Sheet from "./Sheet.jsx";
import SiteLoop from "./SiteLoop.jsx";

// What a locked prompt's button opens, over the prompt: one offer, lifetime.
// Its price in large, what it holds, one button to Mollie's page; over it, on a
// phone, the band of sites of /pricing; beside it, on a computer, the design that
// was clicked, playing. The other offers are one
// link away, on /pricing. Closed (the cross, Escape, a click outside, "back"),
// it leaves the visitor on the prompt.
const LINE = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" };
const DRAWN = {
  all: <path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 1 0 0 8c1.9 0 3.5-1.3 5.5-4Zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 1 0 0-8c-1.9 0-3.5 1.3-5.5 4Z" />,
  sites: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" /></>,
  film: <><rect x="3" y="5" width="18" height="14" rx="2.6" /><path d="m10.2 9.3 4.6 2.7-4.6 2.7Z" /></>,
  tools: <><path d="m8 7-5 5 5 5" /><path d="m16 7 5 5-5 5" /></>,
  plug: <><path d="M9 3v5M15 3v5" /><path d="M6 8h12v3.2a6 6 0 0 1-12 0Z" /><path d="M12 17.2V21" /></>,
  fresh: <><path d="M20.3 10.5A8.5 8.5 0 0 0 5.2 6.9L3 9.2" /><path d="M3 4.5v4.7h4.7" /><path d="M3.7 13.5a8.5 8.5 0 0 0 15.1 3.6l2.2-2.3" /><path d="M21 19.5v-4.7h-4.7" /></>,
  mine: <><path d="M4 20h4L19.2 8.8a2.4 2.4 0 0 0-3.4-3.4L4.6 16.6Z" /><path d="m14 7.2 3.4 3.4" /></>,
  book: <><path d="M12 6.6C10.2 5.2 7.7 4.5 4 4.5v13.3c3.7 0 6.2.7 8 2.1 1.8-1.4 4.3-2.1 8-2.1V4.5c-3.7 0-6.2.7-8 2.1Z" /><path d="M12 6.6v13.3" /></>,
  help: <path d="M20.5 11.6a8 8 0 0 1-8.6 8 8.5 8.5 0 0 1-3.9-.9l-4.5 1.5 1.5-4.4a7.9 7.9 0 0 1-1.1-4.1 8 8 0 0 1 8.1-8h.5a8 8 0 0 1 8 7.9Z" />,
};

const WIDE = "(min-width: 1024px)";
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const asked = window.matchMedia(WIDE);
    const sync = () => setWide(asked.matches);
    asked.addEventListener("change", sync);
    return () => asked.removeEventListener("change", sync);
  }, []);
  return wide;
}

// The design, whole, at its own shape, over a blurred copy of itself.
function Design({ design }) {
  const { poster, video, image, ratio, position, drawn } = design;
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const clip = useRef(null);
  useEffect(() => { const v = clip.current; if (v) { v.muted = true; v.play?.().catch(() => {}); } }, []);
  const place = { objectPosition: position || "center" };
  return (
    <div data-unlock-design className="relative overflow-hidden rounded-[22px] bg-[#0b0b0d]" style={{ containerType: "size" }}>
      {poster && <img src={poster} alt="" className="absolute inset-0 h-full w-full scale-[1.3] object-cover opacity-75 blur-[42px]" />}
      <div className="absolute inset-0 grid place-items-center">
        <div className="relative overflow-hidden rounded-[16px] bg-[#0b0b0d]" style={{ aspectRatio: String(ratio), width: `min(100cqw - 32px, (100cqh - 32px) * ${ratio})` }}>
          {poster ? <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" style={place} /> : drawn}
          {video && !failed && <video ref={clip} src={video} autoPlay loop muted playsInline disablePictureInPicture onPlaying={() => setPlaying(true)} onError={() => setFailed(true)} className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${playing ? "opacity-100" : "opacity-0"}`} style={place} />}
          {!video && image && <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" style={place} />}
        </div>
      </div>
    </div>
  );
}

// price: as it is shown, "" until it is known. under: the line below it. pay():
// leaves for the payment, or throws what to say. beside(button): sets Apple Pay
// beside it, on an iPhone. solo: the way to buy this one
// prompt alone, when it is sold that way: under the button on a phone,
// under the design on a computer.
export default function UnlockWindow({ t, Icon, name, count, design, price, originalPrice, under, refundDays, offers, pay, beside = (button) => button, solo, onClose }) {
  const wide = useWide();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Back from Mollie's page with "back": the window is as it was left, the
  // button ready again.
  useEffect(() => {
    const back = (e) => { if (e.persisted) setBusy(false); };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);
  const go = async () => {
    if (busy || !price) return;
    setBusy(true);
    setError("");
    try { await pay(); } catch (e) { setError(e.message); setBusy(false); }
  };

  // A price with cents is longer: a little smaller, so that it stays on one line
  // with the struck one.
  const long = Boolean(originalPrice) && String(price).length > 6;
  const title = t(`Unlock ${name} and the ${count - 1} other prompts`, `Débloque ${name} et les ${count - 1} autres prompts`);
  const lines = [
    // What no other offer has, so it stands out from the rest.
    ["mine", t("1 prompt made for you every month", "1 prompt sur mesure par mois, au choix")],
    ["all", t(`All ${count} prompts, no limit`, `Les ${count} prompts, sans limite`)],
    ["sites", t("For your sites and your clients' sites", "Pour tes sites et ceux de tes clients")],
    ["film", t("Every animated background", "Tous les fonds animés")],
    ["tools", t("For Lovable, Cursor, Claude and Shopify", "Pour Lovable, Cursor, Claude et Shopify")],
    ["plug", t("Movento MCP, included", "Le MCP Movento, offert")],
    ["fresh", t("Every new prompt, included", "Tous les nouveaux prompts, compris")],
    ["book", t("The ebook on selling your sites, free", "L'ebook pour vendre tes sites, offert")],
    ["help", t("Priority support", "Support prioritaire")],
  ];

  const list = (look) => lines.map(([id, text]) => (
    <li key={id} className={`${look} ${id === "mine" ? "font-semibold !text-white" : ""}`}><svg viewBox="0 0 24 24" aria-hidden="true" className="h-[19px] w-[19px] flex-none text-white/80" {...LINE}>{DRAWN[id]}</svg>{text}</li>
  ));
  const button = (look) => beside(<button type="button" onClick={go} disabled={busy || !price} className={`flex w-full items-center justify-center rounded-[20px] bg-[linear-gradient(135deg,#FF6535_0%,#415FFF_50%,#D898FF_100%)] px-5 text-[16px] font-semibold tracking-[-0.015em] text-white transition hover:opacity-90 active:scale-[0.985] disabled:opacity-60 ${look}`}>{busy ? t("Taking you to the payment…", "Redirection vers le paiement…") : t("Pay once, enjoy for life", "Paie une fois, profite à vie")}</button>);
  const oops = error && <p role="alert" className="mt-2.5 text-center text-[13.5px] leading-5 text-rose-300">{error}</p>;
  const safe = t(`Secure payment · Money back within ${refundDays} days`, `Paiement sécurisé · Satisfait ou remboursé ${refundDays} jours`);
  const others = offers && <a href={offers.href} onClick={offers.onClick} className="inline-flex min-h-11 items-center text-[14px] text-white/80 underline decoration-white/30 underline-offset-4 transition hover:text-white hover:decoration-white lg:min-h-9">{offers.label}</a>;
  const cross = (leave, look) => <button type="button" onClick={() => leave()} aria-label={t("Close", "Fermer")} className={`grid flex-none place-items-center rounded-full text-white transition ${look}`}><Icon name="close" className="h-4 w-4" /></button>;

  // On a phone and a tablet: the band of sites of /pricing (SiteLoop.jsx) going
  // round over the title, then the price and its button, in sight without
  // scrolling, and what it holds under them. --u: from 0 on a short screen to 1px
  // on a tall one, and the gaps with it.
  if (!wide) return createPortal(
    <Sheet data-unlock onClose={onClose} label={title} z="z-[70]" width="sm:max-w-[460px]" full>
      {(leave) => (
        <div className="relative px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)] text-center [--u:clamp(0px,(100dvh_-_560px)/200,1px)]">
          <div className="sticky top-3 z-20 flex h-0 justify-end">{cross(leave, "relative -mr-2 h-11 w-11 bg-black/70 before:absolute before:-inset-1.5")}</div>
          <h2 className="unlock-title relative z-0 pt-[calc(150px+44*var(--u))] text-[clamp(23px,7vw,28px)] font-semibold leading-[1.08] tracking-[-0.045em] [text-wrap:balance]"><SiteLoop /><span data-lamp className="block">{title}</span></h2>
          <div data-card>
            <div className="mt-[calc(10px+8*var(--u))] flex flex-wrap items-baseline justify-center gap-x-3">
              {price && originalPrice && <s data-original-price className={`whitespace-nowrap font-semibold leading-none tracking-[-0.045em] text-white/45 decoration-2 ${long ? "text-[clamp(25px,7.8vw,34px)]" : "text-[clamp(30px,9.4vw,40px)]"}`}>{originalPrice}</s>}
              <p data-price className={`whitespace-nowrap font-extrabold leading-[0.95] tracking-[-0.065em] ${long ? "text-[clamp(50px,16.6vw,72px)]" : "text-[clamp(56px,18.5vw,78px)]"}`}>{price || <span className="text-white/20">…</span>}</p>
            </div>
            <p className="mt-2 text-[14.5px] leading-5 text-white/80">{t("Lifetime access, paid once", "Accès à vie, payé une fois")}</p>
            <div className="min-h-[20px] text-[14px] leading-5 text-white/60 [text-wrap:balance]">{under}</div>
            <div data-pay className="mt-[calc(12px+6*var(--u))]">{button("h-[52px]")}{oops}</div>
          </div>
          <p className="mt-2.5 text-[12.5px] leading-[18px] text-white/60">{safe}</p>
          {solo && <div data-solo className="mt-4 rounded-[24px] bg-white/[0.09] px-4 py-3 text-left">{solo}</div>}
          <ul className="mx-auto mt-[calc(16px+6*var(--u))] grid w-fit gap-[9px] text-left">{list("flex items-center gap-3 text-[15px] leading-5 tracking-[-0.01em] text-white/90")}</ul>
          <p className="mt-3">{others}</p>
        </div>
      )}
    </Sheet>, document.body);

  // On a computer the card stands beside the design, and --u keeps the button in
  // sight on a small laptop. Where the window has to scroll all the same, the
  // button stays at its bottom edge.
  const alone = solo && <div data-solo className="mt-4 rounded-[22px] bg-[#232326] px-6 py-4">{solo}</div>;
  return createPortal(
    <Sheet data-unlock onClose={onClose} label={title} z="z-[70]" width="max-w-[1040px]" full>
      {(leave) => (
        <div className="px-8 pb-[calc(6px+10*var(--u))] pt-[calc(16px+12*var(--u))] [--u:clamp(0px,(100dvh_-_640px)/260,1px)]">
          <div className="flex items-start justify-between gap-4">
            <h2 className="pt-2 text-[19px] font-semibold leading-[1.2] tracking-[-0.03em] [text-wrap:balance]">{title}</h2>
            {cross(leave, "-mr-1 h-10 w-10 bg-white/[0.08] hover:bg-white/[0.16]")}
          </div>
          <div className="mt-[calc(12px+8*var(--u))] grid grid-cols-[408px_minmax(0,1fr)] gap-6">
            <div>
              <div data-card className="rounded-[22px] bg-[#232326] px-7 pt-[calc(15px+13*var(--u))]">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-[17px] font-semibold tracking-[-0.02em]">{t("Lifetime access", "Accès à vie")}</p>
                  <p className="text-[14.5px] text-white/65">{t("paid once", "payé une fois")}</p>
                </div>
                <div className="mt-[calc(10px+10*var(--u))] flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
                  {price && originalPrice && <s data-original-price className={`whitespace-nowrap font-semibold leading-none tracking-[-0.045em] text-white/45 decoration-2 ${long ? "text-[38px]" : "text-[44px]"}`}>{originalPrice}</s>}
                  <p data-price className={`whitespace-nowrap text-center font-bold leading-[0.95] tracking-[-0.065em] ${long ? "text-[62px]" : originalPrice ? "text-[68px]" : "text-[calc(72px+28*var(--u))]"}`}>{price || <span className="text-white/20">…</span>}</p>
                </div>
                <div className="mt-[calc(8px+4*var(--u))] min-h-[20px] text-center text-[14.5px] leading-5 text-white/65 [text-wrap:balance]">{under}</div>
                <ul className="mt-[calc(11px+11*var(--u))] grid gap-[calc(3px+11*var(--u))]">{list("flex items-center gap-3 text-[15.5px] leading-[calc(20px+1*var(--u))] tracking-[-0.01em] text-white/90")}</ul>
                <div data-pay className="sticky bottom-0 z-[1] -mx-7 rounded-b-[22px] bg-[linear-gradient(transparent,#232326_14px)] px-7 pb-[calc(15px+13*var(--u))] pt-[calc(14px+14*var(--u))]">
                  {button("h-[calc(50px+4*var(--u))]")}
                  {oops}
                </div>
              </div>
              <p className="mt-[calc(8px+4*var(--u))] text-center text-[13px] leading-5 text-white/60">{safe}</p>
              <p className="text-center">{others}</p>
            </div>
            {alone ? <div className="grid grid-rows-[minmax(0,1fr)_auto]"><Design design={design} />{alone}</div> : <Design design={design} />}
          </div>
        </div>
      )}
    </Sheet>, document.body);
}
