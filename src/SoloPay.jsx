import React, { useEffect, useRef, useState } from "react";
import { Wallets } from "./Wallets.jsx";

// Paying for the prompt sold on its own (SOLO, shared/prompt-pricing.js): the
// button to Mollie's page and, on an iPhone that has it, Apple Pay beside it.
const hasApplePay = () => { try { return /iPhone/.test(navigator.userAgent) && Boolean(window.ApplePaySession?.canMakePayments()); } catch { return false; } };

// session(): opens what the Apple Pay button needs; onPaying(code): the payment is
// on its way; buy(): leaves for Mollie's page, or throws what to say. `label`: set
// beside the button, or over the two of them (the window over a prompt).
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
  const card = <button type="button" onClick={go} disabled={busy} className="flex h-12 w-full items-center justify-center rounded-[20px] bg-white px-4 text-sm font-semibold text-black transition hover:opacity-90 disabled:opacity-60">{busy ? t("Loading…", "Chargement…") : t("Buy now", "Acheter")}</button>;
  return (
    <div ref={box} data-solo-pay>
      {wallet ? (
        <>
          {label && <div className="mb-2.5 flex items-baseline justify-between gap-4">{label}</div>}
          <div className="grid grid-cols-2 gap-2">
            {card}
            <div className="overflow-hidden rounded-[20px]" style={{ "--pay-wait": "rgba(255,255,255,0.08)" }}>{near ? <Wallets shown={{ applepay: true }} basket={currency} locale={lang === "fr" ? "fr-FR" : "en-US"} open={session} onPay={onPaying} onState={setState} /> : <div className="h-12" />}</div>
          </div>
        </>
      ) : label ? (
        <div className="flex items-center justify-between gap-4"><div className="min-w-0">{label}</div><div className="w-[150px] flex-none">{card}</div></div>
      ) : card}
      {error && <p role="alert" className="mt-3 text-center text-[13.5px] leading-5 text-rose-300">{error}</p>}
    </div>
  );
}
