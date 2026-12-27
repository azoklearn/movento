import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Sheet from "./Sheet.jsx";

// What a locked prompt's button opens, over the prompt: one offer, lifetime.
// Its price in large, what it holds, one button to Mollie's page; beside it, on
// a computer, the design that was clicked, playing. The other offers are one
// link away, on /pricing. Closed (the cross, Escape, a click outside, "back"),
// it leaves the visitor on the prompt.
const LINE = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" };
const DRAWN = {
  all: <path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 1 0 0 8c1.9 0 3.5-1.3 5.5-4Zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 1 0 0-8c-1.9 0-3.5 1.3-5.5 4Z" />,
  sites: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" /></>,
  film: <><rect x="3" y="5" width="18" height="14" rx="2.6" /><path d="m10.2 9.3 4.6 2.7-4.6 2.7Z" /></>,
  tools: <><path d="m8 7-5 5 5 5" /><path d="m16 7 5 5-5 5" /></>,
  fresh: <><path d="M20.3 10.5A8.5 8.5 0 0 0 5.2 6.9L3 9.2" /><path d="M3 4.5v4.7h4.7" /><path d="M3.7 13.5a8.5 8.5 0 0 0 15.1 3.6l2.2-2.3" /><path d="M21 19.5v-4.7h-4.7" /></>,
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
// leaves for the payment, or throws what to say.
export default function UnlockWindow({ t, Icon, name, count, design, price, originalPrice, under, refundDays, offers, pay, onClose }) {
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

  const title = t(`Unlock ${name} and the ${count - 1} other prompts`, `Débloque ${name} et les ${count - 1} autres prompts`);
  const lines = [
    ["all", t(`All ${count} prompts, no limit`, `Les ${count} prompts, sans limite`)],
    ["sites", t("For your sites and your clients' sites", "Pour tes sites et ceux de tes clients")],
    ["film", t("Every animated background", "Tous les fonds animés")],
    ["tools", t("For Lovable, Cursor, Claude and Shopify", "Pour Lovable, Cursor, Claude et Shopify")],
    ["fresh", t("Every new prompt, included", "Tous les nouveaux prompts, compris")],
    ["book", t("The ebook on selling your sites, free", "L'ebook pour vendre tes sites, offert")],
    ["help", t("Priority support", "Support prioritaire")],
  ];

  const after = (
    <>
      <p className="mt-[calc(8px+4*var(--u))] text-center text-[12px] leading-5 text-white/60 [text-wrap:balance] min-[350px]:text-[13px]">{t(`Secure payment · Money back within ${refundDays} days`, `Paiement sécurisé · Satisfait ou remboursé ${refundDays} jours`)}</p>
      <p className="text-center"><a href={offers.href} onClick={offers.onClick} className="inline-flex min-h-[calc(40px+4*var(--u))] items-center text-[14px] text-white/80 underline decoration-white/30 underline-offset-4 transition hover:text-white hover:decoration-white lg:min-h-9">{offers.label}</a></p>
    </>
  );

  // --u goes from 0 on a short screen to 1px on a tall one, and the gaps with
  // it: the button shows without scrolling, on a small laptop too. Where the
  // window has to scroll all the same, the button stays at its bottom edge.
  return createPortal(
    <Sheet data-unlock onClose={onClose} label={title} z="z-[70]" width="sm:max-w-[460px] lg:max-w-[1040px]" tall>
      {(leave) => (
        <div className="px-5 pt-[calc(4px+8*var(--u))] [--u:clamp(0px,(100dvh_-_580px)/180,1px)] sm:px-7 sm:pt-6 lg:px-8 lg:pb-[calc(6px+10*var(--u))] lg:pt-[calc(16px+12*var(--u))] lg:[--u:clamp(0px,(100dvh_-_640px)/260,1px)]">
          <div className="flex items-start justify-between gap-4">
            <h2 className="pt-2 text-[20px] font-semibold leading-[1.2] tracking-[-0.03em] [text-wrap:balance] lg:text-[19px]">{title}</h2>
            <button type="button" onClick={() => leave()} aria-label={t("Close", "Fermer")} className="-mr-2 grid h-11 w-11 flex-none place-items-center rounded-full bg-white/[0.08] text-white transition hover:bg-white/[0.16] lg:-mr-1 lg:h-10 lg:w-10"><Icon name="close" className="h-4 w-4" /></button>
          </div>

          <div className="lg:mt-[calc(12px+8*var(--u))] lg:grid lg:grid-cols-[408px_minmax(0,1fr)] lg:gap-6">
            <div>
              <div className="lg:rounded-[22px] lg:bg-[#232326] lg:px-7 lg:pt-[calc(18px+10*var(--u))]">
                <div className="mt-[calc(8px+8*var(--u))] flex items-baseline justify-between gap-4 lg:mt-0">
                  <p className="text-[17px] font-semibold tracking-[-0.02em]">{t("Lifetime access", "Accès à vie")}</p>
                  <p className="text-[14.5px] text-white/65">{t("paid once", "payé une fois")}</p>
                </div>
                <div className="mt-[calc(6px+6*var(--u))] flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 lg:mt-[calc(10px+10*var(--u))]">
                  {price && originalPrice && <s data-original-price className="whitespace-nowrap text-[38px] font-semibold leading-none tracking-[-0.045em] text-white/45 decoration-2 min-[350px]:text-[44px]">{originalPrice}</s>}
                  <p data-price className={`whitespace-nowrap text-center font-bold leading-[0.95] tracking-[-0.065em] ${originalPrice ? "text-[60px] min-[350px]:text-[68px]" : "text-[calc(76px+12*var(--u))] lg:text-[calc(72px+28*var(--u))]"}`}>{price || <span className="text-white/20">…</span>}</p>
                </div>
                <div className="mt-[calc(8px+4*var(--u))] min-h-[20px] text-center text-[14.5px] leading-5 text-white/65 [text-wrap:balance]">{under}</div>
                <ul className="mt-[calc(14px+8*var(--u))] grid gap-[calc(7px+5*var(--u))] lg:gap-[calc(7px+8*var(--u))]">
                  {lines.map(([id, text]) => (
                    <li key={id} className="flex items-center gap-3 text-[15.5px] leading-[21px] tracking-[-0.01em] text-white/90"><svg viewBox="0 0 24 24" aria-hidden="true" className="h-[19px] w-[19px] flex-none text-white/80" {...LINE}>{DRAWN[id]}</svg>{text}</li>
                  ))}
                </ul>
                <div data-pay className="sticky bottom-0 z-[1] -mx-5 bg-[linear-gradient(transparent,#101012_14px)] px-5 pb-[max(4px,env(safe-area-inset-bottom))] pt-[calc(16px+6*var(--u))] sm:-mx-7 sm:rounded-b-[24px] sm:px-7 sm:pb-3 lg:rounded-b-[22px] lg:bg-[linear-gradient(transparent,#232326_14px)] lg:pb-[calc(18px+10*var(--u))] lg:pt-[calc(14px+14*var(--u))]">
                  <button type="button" onClick={go} disabled={busy || !price} className="flex h-[calc(50px+4*var(--u))] w-full items-center justify-center rounded-[20px] bg-[linear-gradient(135deg,#FF6535_0%,#415FFF_50%,#D898FF_100%)] px-5 text-[16px] font-semibold tracking-[-0.015em] text-white transition hover:opacity-90 active:scale-[0.985] disabled:opacity-60">{busy ? t("Taking you to the payment…", "Redirection vers le paiement…") : t("Pay once, enjoy for life", "Paie une fois, profite à vie")}</button>
                  {error && <p role="alert" className="mt-2.5 text-center text-[13.5px] leading-5 text-rose-300">{error}</p>}
                  <div className="lg:hidden">{after}</div>
                </div>
              </div>
              <div className="hidden lg:block">{after}</div>
            </div>
            {wide && <Design design={design} />}
          </div>
        </div>
      )}
    </Sheet>, document.body);
}
