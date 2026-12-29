import React, { useEffect, useRef, useState } from "react";

// Apple Pay beside a button that leads to a payment, on an iPhone that has it.
// Everywhere else, and when Mollie or the phone has none to show, that button is
// alone, as it always was, and nothing of this is loaded.
const Wallets = React.lazy(() => import("./Wallets.jsx").then((m) => ({ default: m.Wallets })));
const onIphone = (() => { try { return /iPhone/.test(navigator.userAgent) && Boolean(window.ApplePaySession?.canMakePayments()); } catch { return false; } })();
const WHITE = { "--pay-wait": "rgba(255,255,255,0.08)" };

// basket: names what is paid, at which price: another one, and the button is drawn
// again. session(): opens the payment ({ token, claim }). onPaying(claim): agreed to
// on the phone, just before it is charged; false stops it. off: not here, not now.
// children: the usual button, set beside Apple Pay, or a function given the Apple
// Pay button (null when there is none) for another layout.
export function ApplePay({ lang, basket, session, onPaying, off = false, className = "", children }) {
  const [none, setNone] = useState(false);
  const apple = onIphone && !off && !none
    ? <Button lang={lang} basket={basket} session={session} onPaying={onPaying} onNone={() => setNone(true)} />
    : null;
  if (typeof children === "function") return children(apple);
  return apple ? <div className={`pay-pair ${className}`}>{children}{apple}</div> : className ? <div className={className}>{children}</div> : children;
}

function Button({ lang, basket, session, onPaying, onNone }) {
  // Mollie is only asked once the button is about to be seen.
  const [near, setNear] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") { setNear(true); return undefined; }
    const io = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  const place = <div className="h-12" />;
  return (
    <div ref={box} data-apple-pay className="pay-apple" style={WHITE}>
      {near ? <Failing onFail={onNone}><React.Suspense fallback={place}><Wallets shown={{ applepay: true }} basket={basket} locale={lang === "fr" ? "fr-FR" : "en-US"} open={session} onPay={onPaying} onState={(state) => { if (state === "none") onNone(); }} /></React.Suspense></Failing> : place}
    </div>
  );
}
// Its code did not load: the usual button alone.
class Failing extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
