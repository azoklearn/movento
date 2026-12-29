import React, { useEffect, useRef, useState } from "react";
import { Wallets } from "./Wallets.jsx";

// Paying for the prompt sold on its own (SOLO, shared/prompt-pricing.js): the
// Apple Pay button on the devices that have it, Mollie's own page for everyone
// else and for whoever would rather pay another way.
const hasApplePay = () => { try { return Boolean(window.ApplePaySession?.canMakePayments()); } catch { return false; } };

// session(): opens what the Apple Pay button needs; onPaying(code): the payment is
// on its way; buy(): leaves for Mollie's page, or throws what to say. `label`: set
// beside the button (the window over a prompt), else the button takes the width.
export default function SoloPay({ t, lang, currency, session, onPaying, buy, label }) {
  const [apple] = useState(hasApplePay);
  const [state, setState] = useState("loading");
  // Mollie is only asked once the button is about to be seen.
  const [near, setNear] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const box = useRef(null);
  useEffect(() => {
    if (!apple) return undefined;
    if (typeof IntersectionObserver === "undefined") { setNear(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(box.current);
    return () => io.disconnect();
  }, [apple]);
  // Back from Mollie's page with "back": the button is ready again.
  useEffect(() => {
    const back = (e) => { if (e.persisted) setBusy(false); };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);
  const go = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await buy(); } catch (e) { setError(e.message); setBusy(false); }
  };

  const wallet = apple && state !== "none";
  const other = wallet && <button type="button" onClick={go} disabled={busy} className={`relative text-left text-[13.5px] leading-5 text-white/75 underline decoration-white/30 underline-offset-4 transition before:absolute before:-inset-x-2 before:-inset-y-3 hover:text-white disabled:opacity-60 ${label ? "mt-1" : "mx-auto mt-4 block"}`}>{busy ? t("Loading…", "Chargement…") : t("Pay another way", "Payer autrement")}</button>;
  return (
    <div ref={box} data-solo-pay>
      <div className={label ? "flex items-center justify-between gap-4" : ""}>
        {label && <div className="min-w-0">{label}{other}</div>}
        <div className={label ? "w-[150px] flex-none" : ""}>
          {wallet
            ? <div className="overflow-hidden rounded-[8px]" style={{ "--pay-wait": "rgba(255,255,255,0.08)" }}>{near ? <Wallets shown={{ applepay: true }} basket={currency} locale={lang === "fr" ? "fr-FR" : "en-US"} open={session} onPay={onPaying} onState={setState} /> : <div className="h-12" />}</div>
            : <button type="button" onClick={go} disabled={busy} className="flex h-12 w-full items-center justify-center rounded-[20px] bg-white px-4 text-sm font-semibold text-black transition hover:opacity-90 disabled:opacity-60">{busy ? t("Loading…", "Chargement…") : t("Buy now", "Acheter")}</button>}
        </div>
      </div>
      {!label && other}
      {error && <p role="alert" className="mt-3 text-center text-[13.5px] leading-5 text-rose-300">{error}</p>}
    </div>
  );
}
