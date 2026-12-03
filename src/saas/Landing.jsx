// The studio's home page at "/": find businesses without a website, build
// their site in one click, sell it.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from "framer-motion";
import { SAAS_TEMPLATES, SAAS_TRADES, tradeLabel, priceRange } from "../../shared/saas-config.js";
import { sampleFor } from "../../shared/templates/_sample.js";
import { euroRange } from "./api.js";
import { PricingCards, StudioHeader, StudioFooter, Faq, Check, LightCard, LightButton, BRAND, BRAND_TEXT, BRAND_TEXT_DEEP, LIGHT_CARD } from "./Pricing.jsx";

const EASE = [0.16, 1, 0.3, 1];

const Reveal = ({ children, delay = 0, className = "" }) => (
  <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, delay, ease: EASE }} className={className}>
    {children}
  </motion.div>
);

const SectionTitle = ({ id, kicker, title, tail, lede, center }) => (
  <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
    {kicker && (
      <p className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0B1530]/70">
        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${BRAND}`} />{kicker}
      </p>
    )}
    <h2 id={id} className="mt-3 text-[clamp(1.75rem,4.4vw,2.9rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-[#0B1530] [text-wrap:balance]">
      {title} {tail && <span className="text-[#0B1530]/45">{tail}</span>}
    </h2>
    {lede && <p className={`mt-4 text-[15px] leading-7 text-[#0B1530]/65 sm:text-[16px] ${center ? "mx-auto max-w-xl" : "max-w-xl"}`}>{lede}</p>}
  </div>
);

// A small light chip, for the illustrations.
const Chip = ({ tone = "neutral", children }) => (
  <span className={`inline-flex flex-none items-center rounded-full px-2.5 py-1 text-[12px] font-semibold ${tone === "violet" ? "bg-[#B04BF0]/10 text-[#7B2FB8]" : "bg-[#0B1530]/[0.06] text-[#0B1530]/70"}`}>{children}</span>
);

// ---------------------------------------------------------------- hero

const EXAMPLES = [
  { city: "Lyon", trade: "hairdresser", short: "Barbier" },
  { city: "Bordeaux", trade: "florist", short: "Fleuriste" },
  { city: "Lille", trade: "bakery", short: "Boulangerie" },
];

// The sky photo of the Sky Tear prompt (movento.dev catalogue): blue sky
// packed with white cumulus. It drifts very slowly behind the hero.
const SKY = (w, q = 85) => `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=${w}&q=${q}`;
const INK = "text-[#0B1530]";

function Hero() {
  const [trade, setTrade] = useState("restaurant");
  const [city, setCity] = useState("");
  const cityRef = useRef(null);
  const reduced = useReducedMotion();
  const submit = (e) => {
    e.preventDefault();
    const q = new URLSearchParams({ trade });
    if (city.trim()) q.set("city", city.trim());
    window.location.assign(`/onboarding?${q}`);
  };
  const prefill = (ex) => { setTrade(ex.trade); setCity(ex.city); cityRef.current?.focus(); };
  const up = (delay, y = 14) => ({ initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease: EASE } });
  return (
    <section className="relative -mt-[72px] flex min-h-[100svh] items-center overflow-hidden px-4 pb-28 pt-[120px] sm:px-6 sm:pb-36 sm:pt-[150px]">
      <div aria-hidden="true" className="absolute inset-0 bg-[#8DBBEA]">
        <motion.img
          src={SKY(2400)}
          srcSet={`${SKY(1280, 80)} 1280w, ${SKY(2400)} 2400w`}
          sizes="100vw"
          alt=""
          fetchpriority="high"
          initial={{ scale: 1.08 }}
          animate={reduced ? { scale: 1.08 } : { scale: [1.08, 1.16], x: ["0%", "-2%"] }}
          transition={reduced ? { duration: 0 } : { duration: 48, repeat: Infinity, repeatType: "mirror", ease: "linear" }}
          className="h-full w-full object-cover object-center"
        />
        {/* A soft white veil behind the text, and the sky going down into the page. */}
        <div className="absolute inset-0 bg-[radial-gradient(58%_52%_at_50%_46%,rgba(255,255,255,0.72),rgba(255,255,255,0.28)_60%,transparent_82%)]" />
        <div className="absolute inset-x-0 top-0 h-[160px] bg-gradient-to-b from-white/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-b from-transparent via-white/70 to-white" />
      </div>
      <div className="relative mx-auto w-full max-w-[980px] text-center">
        <motion.h1 {...up(0, 16)} className={`mx-auto max-w-[1000px] text-[clamp(2.3rem,6.4vw,4.2rem)] font-semibold leading-[1.03] tracking-[-0.045em] ${INK} [text-wrap:balance]`}>
          Trouve les commerces sans site.<br className="hidden md:block" />{" "}
          <span className="text-[#0B1530]/50">Crée leur site. </span>
          <span className={BRAND_TEXT}>Vends-le.</span>
        </motion.h1>
        <motion.p {...up(0.08, 12)} className="mx-auto mt-6 max-w-[560px] text-[16px] font-medium leading-7 text-[#0B1530]/70 sm:text-[18px] sm:leading-8 [text-wrap:pretty]">
          Choisis une ville et un métier. On te montre les commerces qui n'ont pas de site, tu génères le leur en un clic, et tu leur envoies l'aperçu avec un email déjà écrit.
        </motion.p>

        <motion.form onSubmit={submit} action="/onboarding" method="get" role="search" aria-label="Trouver des commerces sans site" {...up(0.16, 12)} className="mx-auto mt-10 flex max-w-[760px] flex-col rounded-[20px] bg-white p-2 text-left shadow-[0_40px_90px_-36px_rgba(11,21,48,0.5),0_0_0_1px_rgba(11,21,48,0.06)] sm:flex-row sm:items-center">
          <label className="relative block cursor-pointer rounded-[14px] px-4 py-2.5 transition focus-within:bg-[#F3F5FA] hover:bg-[#F7F8FB] sm:w-[260px] sm:flex-none">
            <span className="block text-[12px] font-semibold text-[#0B1530]/60">Métier</span>
            <select name="trade" value={trade} onChange={(e) => setTrade(e.target.value)} className={`mt-0.5 h-7 w-full cursor-pointer appearance-none bg-transparent pr-7 text-[15px] font-semibold ${INK} outline-none`}>
              {SAAS_TRADES.map((t) => <option key={t.id} value={t.id} className="bg-white text-[#0B1530]">{t.label}</option>)}
            </select>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="pointer-events-none absolute bottom-4 right-4 h-4 w-4 text-[#0B1530]/50" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </label>
          <span aria-hidden="true" className="mx-4 h-px bg-[#0B1530]/[0.08] sm:mx-0 sm:h-9 sm:w-px" />
          <label className="block flex-1 cursor-text rounded-[14px] px-4 py-2.5 transition focus-within:bg-[#F3F5FA] hover:bg-[#F7F8FB]">
            <span className="block text-[12px] font-semibold text-[#0B1530]/60">Ville</span>
            <input ref={cityRef} name="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="ex. Nantes" autoComplete="address-level2" className={`mt-0.5 h-7 w-full bg-transparent text-[15px] font-semibold ${INK} outline-none placeholder:font-medium placeholder:text-[#0B1530]/45`} />
          </label>
          <LightButton type="submit" variant="accent" size="lg" className="mt-2 h-[54px] w-full flex-none !rounded-[14px] sm:mt-0 sm:w-auto">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.8" /><path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            Trouver des commerces
          </LightButton>
        </motion.form>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.3 }} className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[13px] font-semibold text-[#0B1530]/70">
          <span>Essaie :</span>
          {EXAMPLES.map((ex) => (
            <button key={ex.city} type="button" onClick={() => prefill(ex)} className={`inline-flex min-h-[40px] items-center rounded-full bg-white px-3.5 text-[13px] font-semibold ${INK} shadow-[0_6px_18px_-10px_rgba(11,21,48,0.35),0_0_0_1px_rgba(11,21,48,0.07)] outline-none transition hover:-translate-y-px hover:shadow-[0_10px_22px_-10px_rgba(11,21,48,0.4),0_0_0_1px_rgba(11,21,48,0.12)] focus-visible:ring-2 focus-visible:ring-[#5B6CFF]`}>
              {ex.city} · {ex.short}
            </button>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- how it works

// A step counter that loops while the mockup is on screen; with reduced
// motion it rests on the finished state.
function useLoop(ref, frames, ms, last) {
  const reduced = useReducedMotion();
  const inView = useInView(ref, { amount: 0.35 });
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduced || !inView) return undefined;
    const t = setInterval(() => setStep((s) => (s + 1) % frames), ms);
    return () => clearInterval(t);
  }, [reduced, inView, frames, ms]);
  return reduced ? last : Math.min(step, last);
}

const Mock = ({ children, mref }) => (
  <div className="flex h-[320px] flex-col rounded-[16px] bg-[#F3F5FA] p-4 shadow-[inset_0_0_0_1px_rgba(11,21,48,0.05)]">
    <div ref={mref} aria-hidden="true" className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
    <p className="mt-3 text-[12px] text-[#0B1530]/60">Illustration, commerces fictifs</p>
  </div>
);

const PANEL = "bg-white shadow-[0_8px_24px_-16px_rgba(11,21,48,0.3),0_0_0_1px_rgba(11,21,48,0.06)]";

const FAKE_SHOPS = [
  { name: "Fournil des Halles", street: "rue des Halles", status: "none" },
  { name: "L'Épi de la Gare", street: "bd de la Gare", status: "social" },
  { name: "Maison Perrin", street: "place du Marché", status: "none" },
];

function MockExplore() {
  const ref = useRef(null);
  const step = useLoop(ref, 8, 700, 4);
  return (
    <Mock mref={ref}>
      <div className={`flex h-9 items-center gap-2 rounded-full px-3.5 text-[12px] font-medium text-[#0B1530]/75 ${PANEL}`}>
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[#0B1530]/50" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" /><path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        Boulangerie · Nantes
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {FAKE_SHOPS.map((s, i) => (
          <motion.div key={s.name} initial={false} animate={{ opacity: step > i ? 1 : 0, y: step > i ? 0 : 8 }} transition={{ duration: 0.35, ease: EASE }} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${PANEL}`}>
            <span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-[#F3F5FA] text-[12px] font-semibold text-[#0B1530]/65">{s.name.replace(/^(L'|Le |La |Maison )/, "")[0]}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-semibold text-[#0B1530]">{s.name}</span>
              <span className="block truncate text-[12px] text-[#0B1530]/55">{s.street}</span>
            </span>
            {s.status === "none" ? <Chip tone="violet">Pas de site</Chip> : <Chip>Réseaux seulement</Chip>}
          </motion.div>
        ))}
      </div>
    </Mock>
  );
}

function MockBuild() {
  const ref = useRef(null);
  const step = useLoop(ref, 9, 650, 5);
  const on = (n) => ({ initial: false, animate: { opacity: step >= n ? 1 : 0.15 }, transition: { duration: 0.4 } });
  return (
    <Mock mref={ref}>
      <div className={`flex h-full flex-col overflow-hidden rounded-xl ${PANEL}`}>
        <div className="flex items-center gap-1.5 border-b border-[#0B1530]/[0.06] px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-[#F0566B]/60" /><span className="h-2 w-2 rounded-full bg-[#F5B83D]/70" /><span className="h-2 w-2 rounded-full bg-[#3CC37A]/60" />
          <span className="ml-2 truncate rounded-full bg-[#F3F5FA] px-2.5 py-0.5 text-[12px] text-[#0B1530]/60">movento.dev/s/fournil-des-halles</span>
        </div>
        <div className="relative flex-1 p-3.5">
          <motion.div {...on(1)} className="h-16 rounded-lg bg-[linear-gradient(135deg,#7c2d12,#c2410c)] p-2.5">
            <p className="text-[13px] font-semibold leading-4 text-white">Fournil des Halles</p>
            <motion.p {...on(2)} className="mt-1 text-[12px] leading-4 text-white/80">Pain au levain et viennoiseries maison</motion.p>
          </motion.div>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {["Pains", "Viennoiseries", "Gâteaux"].map((s) => (
              <motion.div key={s} {...on(3)} className="truncate rounded-md bg-[#F3F5FA] px-1.5 py-2 text-center text-[12px] text-[#0B1530]/70">{s}</motion.div>
            ))}
          </div>
          <motion.div {...on(4)} className="mt-2.5 inline-flex rounded-full bg-[#c2410c] px-3 py-1 text-[12px] font-semibold text-white">Commander</motion.div>
          <motion.div initial={false} animate={{ opacity: step >= 5 ? 1 : 0, scale: step >= 5 ? 1 : 0.9 }} transition={{ duration: 0.3 }} className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 shadow-[0_0_0_1px_rgba(16,185,129,0.25)]">
            <Check className="!h-3.5 !w-3.5" />Site prêt
          </motion.div>
        </div>
      </div>
    </Mock>
  );
}

function MockSend() {
  const ref = useRef(null);
  const step = useLoop(ref, 8, 750, 3);
  return (
    <Mock mref={ref}>
      <div className={`rounded-xl p-3.5 ${PANEL}`}>
        <p className="text-[12px] text-[#0B1530]/55">À : <span className="font-medium text-[#0B1530]/85">Fournil des Halles</span></p>
        <p className="mt-1 text-[12px] text-[#0B1530]/55">Objet : <span className="font-medium text-[#0B1530]">Votre site est prêt à voir</span></p>
        <div className="mt-2.5 border-t border-[#0B1530]/[0.07] pt-2.5 text-[12px] leading-[1.45] text-[#0B1530]/70">
          Bonjour, j'ai préparé un site pour votre boulangerie. Vous pouvez le voir ici :
        </div>
        <span className={`mt-2 inline-flex max-w-full truncate rounded-full px-2.5 py-1 text-[12px] font-semibold text-white ${BRAND}`}>movento.dev/s/fournil-des-halles</span>
        <div className="mt-3 flex justify-end">
          <motion.span initial={false} animate={{ scale: step === 1 ? 0.94 : 1 }} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${step >= 2 ? "bg-emerald-50 text-emerald-700 shadow-[0_0_0_1px_rgba(16,185,129,0.25)]" : "bg-[#0B1530] text-white"}`}>
            {step >= 2 ? "Envoyé" : "Envoyer"}
          </motion.span>
        </div>
      </div>
      <motion.div initial={false} animate={{ opacity: step >= 3 ? 1 : 0, y: step >= 3 ? 0 : 8 }} transition={{ duration: 0.4, ease: EASE }} className={`mt-3 flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 ${PANEL}`}>
        <span className="text-[12px] text-[#0B1530]/60">Prix de vente estimé</span>
        <span className={`text-[13px] font-semibold ${BRAND_TEXT_DEEP}`}>{euroRange(priceRange("bakery"))}</span>
      </motion.div>
    </Mock>
  );
}

const STEPS = [
  { n: "1", title: "Choisis une ville et un métier", text: "Tu vois la liste des commerces qui n'ont pas de site, ou seulement une page sur les réseaux. Garde ceux qui t'intéressent.", Mock: MockExplore },
  { n: "2", title: "Crée son site en un clic", text: "Le site se remplit avec le nom, l'adresse, les horaires et des textes faits pour son métier. Tu ajustes ce que tu veux.", Mock: MockBuild },
  { n: "3", title: "Envoie l'aperçu et vends-le", text: "Un lien d'aperçu, un email et un script d'appel prêts. Le gérant voit son futur site avant de dire oui.", Mock: MockSend },
];

function HowItWorks() {
  return (
    <section id="fonctionnement" className="scroll-mt-20 bg-white px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14" aria-labelledby="how-title">
      <div className="mx-auto max-w-[1200px]">
        <SectionTitle id="how-title" kicker="Comment ça marche" title="Trois étapes." tail="Du commerce repéré au site vendu." />
        <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
          {STEPS.map(({ n, title, text, Mock: M }, i) => (
            <Reveal key={n} delay={i * 0.08}>
              <LightCard className="h-full p-2.5">
                <M />
                <div className="px-3 pb-4 pt-5">
                  <span className={`text-[12px] font-semibold uppercase tracking-[0.08em] ${BRAND_TEXT_DEEP}`}>Étape {n}</span>
                  <h3 className="mt-1.5 text-[18px] font-semibold tracking-[-0.02em] text-[#0B1530]">{title}</h3>
                  <p className="mt-2 text-[14px] leading-6 text-[#0B1530]/65">{text}</p>
                </div>
              </LightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- templates

const FRAME_W = 1280;
const FRAME_H = 1600;
const CARD_W = 280;
const FRAME_PAD = 8; // the white frame around each preview

function renderTemplate(mod, tpl) {
  try {
    return mod.TEMPLATES[tpl.id].render({ template: tpl.id, trade: tpl.trades[0], data: sampleFor(tpl.id) });
  } catch {
    return "";
  }
}

function TemplateCard({ tpl, mod, root, onOpen }) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return undefined;
    if (typeof IntersectionObserver === "undefined") { setNear(true); return undefined; }
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) setNear(true); }, { root: root.current, rootMargin: "0px 600px 0px 600px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near, root]);
  const html = useMemo(() => (near && mod ? renderTemplate(mod, tpl) : ""), [near, mod, tpl]);
  const scale = (CARD_W - FRAME_PAD * 2) / FRAME_W;
  const trades = tpl.trades.map(tradeLabel);
  return (
    <div ref={ref} className="w-[280px] flex-none snap-start">
      <button type="button" onClick={() => onOpen(tpl)} aria-label={`Voir le modèle ${tpl.name} en grand`} className="group block w-full rounded-[22px] text-left outline-none focus-visible:ring-2 focus-visible:ring-[#5B6CFF] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F3F5FA]">
        <div className={`p-2 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_30px_60px_-30px_rgba(11,21,48,0.4),0_0_0_1px_rgba(11,21,48,0.1)] ${LIGHT_CARD}`}>
        <div className="relative overflow-hidden rounded-[15px] bg-[#EEF1F7]" style={{ height: Math.round(FRAME_H * scale) }}>
          {html ? (
            <iframe title={`Aperçu du modèle ${tpl.name}`} srcDoc={html} sandbox="allow-scripts" tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 origin-top-left border-0 bg-white" style={{ width: FRAME_W, height: FRAME_H, transform: `scale(${scale})` }} />
          ) : (
            <div className="absolute inset-0 grid place-items-center">
              <span className="text-[28px] font-semibold tracking-[-0.04em] text-[#0B1530]/15">{tpl.name}</span>
            </div>
          )}
          <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-[#0B1530] opacity-0 shadow-[0_8px_20px_-10px_rgba(11,21,48,0.5)] transition group-hover:opacity-100 group-focus-visible:opacity-100">Voir en grand</span>
        </div>
        <div className="px-2.5 pb-2 pt-3">
          <p className="text-[15px] font-semibold tracking-[-0.02em] text-[#0B1530]">{tpl.name}</p>
          <p className="mt-0.5 truncate text-[13px] text-[#0B1530]/60">{trades.slice(0, 2).join(" · ")}{trades.length > 2 ? ` · +${trades.length - 2}` : ""}</p>
        </div>
        </div>
      </button>
    </div>
  );
}

function PreviewModal({ tpl, mod, onClose }) {
  const closeRef = useRef(null);
  const [device, setDevice] = useState("desktop");
  const html = useMemo(() => (tpl && mod ? renderTemplate(mod, tpl) : ""), [tpl, mod]);
  useEffect(() => {
    if (!tpl) return undefined;
    const prev = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (prev && prev.focus) prev.focus();
    };
  }, [tpl, onClose]);
  return (
    <AnimatePresence>
      {tpl && (
        <motion.div key="preview" role="dialog" aria-modal="true" aria-label={`Modèle ${tpl.name}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="fixed inset-0 z-50 flex flex-col bg-[#0B1530]/55 p-2 backdrop-blur-sm sm:p-5" onClick={onClose}>
          <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} onClick={(e) => e.stopPropagation()} className="mx-auto flex h-full w-full max-w-[1280px] flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_40px_100px_-30px_rgba(11,21,48,0.6)]">
            <div className="flex items-center gap-2 border-b border-[#0B1530]/[0.08] px-3 py-2 sm:px-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-[#0B1530]">{tpl.name}</p>
                <p className="truncate text-[12px] text-[#0B1530]/60">{tpl.trades.map(tradeLabel).join(" · ")}</p>
              </div>
              <div className="hidden rounded-full bg-[#F3F5FA] p-1 sm:flex" role="group" aria-label="Taille de l'aperçu">
                {[["desktop", "Ordinateur"], ["mobile", "Mobile"]].map(([d, l]) => (
                  <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)} className={`h-8 rounded-full px-3 text-[12px] font-semibold transition ${device === d ? "bg-white text-[#0B1530] shadow-[0_2px_8px_-3px_rgba(11,21,48,0.3)]" : "text-[#0B1530]/60 hover:text-[#0B1530]"}`}>{l}</button>
                ))}
              </div>
              <span className="hidden md:block"><LightButton as="a" href={`/onboarding?trade=${tpl.trades[0]}`} size="sm" variant="accent">Utiliser ce modèle</LightButton></span>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Fermer l'aperçu" className="grid h-10 w-10 flex-none place-items-center rounded-full text-[#0B1530]/75 shadow-[inset_0_0_0_1px_rgba(11,21,48,0.15)] transition hover:text-[#0B1530]">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
            </div>
            <div className="flex flex-1 justify-center overflow-hidden bg-[#EEF1F7]">
              {html ? (
                <iframe title={`Modèle ${tpl.name}, en grand`} srcDoc={html} sandbox="allow-scripts" className={`h-full border-0 bg-white transition-[width] duration-300 ${device === "mobile" ? "w-[390px] max-w-full" : "w-full"}`} />
              ) : (
                <p className="self-center text-[14px] text-[#0B1530]/60">Chargement de l'aperçu…</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Templates() {
  const sectionRef = useRef(null);
  const scrollerRef = useRef(null);
  const [mod, setMod] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(null);
  const near = useInView(sectionRef, { once: true, margin: "400px 0px" });
  useEffect(() => {
    if (!near || mod) return;
    let alive = true;
    import("../../shared/templates/index.js").then((m) => { if (alive) setMod(m); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [near, mod]);
  const scrollBy = (dir) => scrollerRef.current?.scrollBy({ left: dir * (CARD_W + 16) * 2, behavior: "smooth" });
  const close = useCallback(() => setOpen(null), []);
  return (
    <section id="modeles" ref={sectionRef} className="scroll-mt-20 border-y border-[#0B1530]/[0.05] bg-[#F3F5FA] py-20 sm:py-28" aria-labelledby="tpl-title">
      <div className="mx-auto flex max-w-[1248px] flex-col gap-6 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <SectionTitle id="tpl-title" kicker="Modèles" title={`${SAAS_TEMPLATES.length} modèles, un par famille de métiers.`} tail="Des sites qu'on a envie de payer." lede="Nos designs viennent de notre bibliothèque de plus de 270 prompts premium : typographies soignées, belles mises en page, rien de générique. Chaque aperçu ci-dessous est le vrai modèle, rempli avec un commerce d'exemple." />
        <div className="hidden flex-none gap-2 sm:flex">
          <button type="button" onClick={() => scrollBy(-1)} aria-label="Modèles précédents" className="grid h-11 w-11 place-items-center rounded-full bg-white text-[#0B1530]/80 shadow-[0_8px_20px_-12px_rgba(11,21,48,0.4),0_0_0_1px_rgba(11,21,48,0.08)] transition hover:text-[#0B1530] hover:shadow-[0_10px_24px_-12px_rgba(11,21,48,0.45),0_0_0_1px_rgba(11,21,48,0.16)]"><svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
          <button type="button" onClick={() => scrollBy(1)} aria-label="Modèles suivants" className="grid h-11 w-11 place-items-center rounded-full bg-white text-[#0B1530]/80 shadow-[0_8px_20px_-12px_rgba(11,21,48,0.4),0_0_0_1px_rgba(11,21,48,0.08)] transition hover:text-[#0B1530] hover:shadow-[0_10px_24px_-12px_rgba(11,21,48,0.45),0_0_0_1px_rgba(11,21,48,0.16)]"><svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        </div>
      </div>
      <div ref={scrollerRef} className="mt-10 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-8 pt-2 [scrollbar-width:thin] sm:scroll-px-6 sm:px-6 xl:scroll-px-[max(1.5rem,calc((100vw_-_1200px)/2))] xl:px-[max(1.5rem,calc((100vw_-_1200px)/2))]" role="list" aria-label="Modèles de sites">
        {SAAS_TEMPLATES.map((tpl) => (
          <div role="listitem" key={tpl.id} className="contents">
            <TemplateCard tpl={tpl} mod={mod} root={scrollerRef} onOpen={setOpen} />
          </div>
        ))}
      </div>
      {failed && <p className="mx-auto mt-2 max-w-[1248px] px-4 text-[13px] text-[#0B1530]/60 sm:px-6">Les aperçus n'ont pas pu se charger. Recharge la page pour réessayer.</p>}
      <PreviewModal tpl={open} mod={mod} onClose={close} />
    </section>
  );
}

// ---------------------------------------------------------------- features

const ICONS = {
  map: "M9 4L3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4zm0 0v13m6-10.5v13",
  bolt: "M13 3L5 13.5h6L10 21l8-10.5h-6L13 3z",
  pen: "M4 20h4L19 9l-4-4L4 16v4zm9-13l4 4",
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  mail: "M4 6h16v12H4V6zm0 0l8 7 8-7",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  globe: "M12 21a9 9 0 100-18 9 9 0 000 18zm-9-9h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z",
  tag: "M3 12V4h8l10 10-8 8L3 12zm5-4.5h.01",
};

const FEATURES = [
  ["map", "Explorateur", "Une carte et une liste des commerces de ta ville sans site, et de ceux qui n'ont qu'une page sur les réseaux."],
  ["bolt", "Générateur en un clic", "Un site complet, rempli avec les infos du commerce et des textes adaptés à son métier."],
  ["pen", "Éditeur simple", "Textes, services, horaires, couleur, photos : tu changes tout sans une ligne de code."],
  ["link", "Aperçu à envoyer", "Un lien à partager au gérant pour qu'il voie son futur site avant d'acheter."],
  ["mail", "Emails et scripts d'appel", "Un email, un SMS et un script d'appel prêts, personnalisés pour chaque commerce."],
  ["list", "Suivi des prospects", "À contacter, contacté, intéressé, vendu : tu sais où tu en es avec chacun."],
  ["globe", "Mise en ligne et domaine", "On héberge le site. Avec Pro et Agence, tu branches le nom de domaine du commerce."],
  ["tag", "Prix de vente estimé", "Une fourchette indicative pour chaque commerce, selon son métier. Ton prix, c'est toi qui le fixes."],
];

function Features() {
  return (
    <section className="bg-white px-4 py-20 sm:px-6 sm:py-28" aria-labelledby="feat-title">
      <div className="mx-auto max-w-[1200px]">
        <SectionTitle id="feat-title" kicker="Fonctionnalités" title="Tout ce qu'il faut pour vendre un site." tail="Rien de plus." />
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {FEATURES.map(([icon, title, text], i) => (
            <Reveal key={title} delay={(i % 4) * 0.05}>
              <LightCard className="h-full p-5 sm:p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[linear-gradient(135deg,rgba(240,86,107,0.12),rgba(176,75,240,0.12)_50%,rgba(91,108,255,0.14))] text-[#7A35D0] shadow-[inset_0_0_0_1px_rgba(176,75,240,0.14)]">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true"><path d={ICONS[icon]} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.02em] text-[#0B1530]">{title}</h3>
                <p className="mt-1.5 text-[14px] leading-6 text-[#0B1530]/65">{text}</p>
              </LightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- pricing, FAQ, CTA

function PricesTeaser() {
  return (
    <section className="border-y border-[#0B1530]/[0.05] bg-[#F3F5FA] px-4 py-20 sm:px-6 sm:py-28" aria-labelledby="price-title">
      <div className="mx-auto max-w-[1100px]">
        <SectionTitle id="price-title" center kicker="Tarifs" title="Des offres simples." tail="Sans engagement." lede="Exemple : un seul site vendu 600 € paie plus de deux ans d'offre Starter." />
        <div className="mt-12"><PricingCards tone="light" /></div>
        <p className="mt-6 text-center">
          <a href="/tarifs" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-2 text-[14px] font-semibold text-[#0B1530] underline decoration-[#0B1530]/20 underline-offset-4 transition hover:decoration-[#0B1530]">Comparer les offres en détail <span aria-hidden="true">→</span></a>
        </p>
      </div>
    </section>
  );
}

const FAQ = [
  ["C'est quoi, Movento Studio ?", "Un outil pour vendre des sites aux commerces près de chez toi. Tu repères ceux qui n'ont pas de site, tu crées le leur en un clic à partir d'un modèle fait pour leur métier, tu leur envoies un aperçu, et tu le mets en ligne quand ils disent oui."],
  ["D'où viennent les commerces ?", "D'OpenStreetMap, la carte libre et collaborative. Ses données peuvent être incomplètes ou pas à jour : un commerce peut avoir fermé ou avoir déjà un site. Vérifie avant de le contacter."],
  ["Faut-il savoir coder ?", "Non. Le site est généré pour toi et tu le modifies avec des champs simples : textes, services, horaires, couleur, photos."],
  ["Je peux modifier le site ?", "Oui, autant que tu veux, avant comme après l'avoir envoyé au gérant : textes, services, horaires, couleur, photos."],
  ["Où sont hébergés les sites ? Et le nom de domaine ?", "On les héberge pour toi, à une adresse movento.dev/s/… . Avec Pro et Agence, tu peux brancher le nom de domaine du commerce : on t'indique les réglages DNS à faire chez son registraire."],
  ["À combien vendre un site ?", "Pour chaque commerce, on affiche un prix de vente estimé selon son métier. C'est une indication, pas une promesse : c'est toi qui fixes ton prix et qui le négocies."],
  ["Quel statut pour vendre des sites ?", "Pour facturer tes clients, il te faut un statut, souvent la micro-entreprise pour démarrer. Renseigne-toi sur le site officiel autoentrepreneur.urssaf.fr ou sur service-public.fr avant ta première vente."],
  ["Je peux arrêter quand je veux ?", "Oui. L'abonnement est mensuel et sans engagement. Tu résilies depuis ton compte, et ton offre reste active jusqu'à la fin de la période payée."],
];

function FaqSection() {
  return (
    <section className="bg-white px-4 py-20 sm:px-6 sm:py-28" aria-labelledby="faq-title">
      <div className="mx-auto grid max-w-[1100px] gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <SectionTitle id="faq-title" kicker="Questions" title="Tu te demandes sûrement…" tail="Voilà les réponses." />
        <Faq items={FAQ} id="faq" />
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="bg-white px-4 pb-20 sm:px-6 sm:pb-28">
      <Reveal className="mx-auto max-w-[1100px]">
        <div className="relative overflow-hidden rounded-[28px] bg-[#8DBBEA] px-5 py-14 text-center shadow-[0_30px_80px_-40px_rgba(11,21,48,0.45)] sm:px-10 sm:py-20">
          <img src={SKY(1280, 75)} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(70%_70%_at_50%_50%,rgba(255,255,255,0.82),rgba(255,255,255,0.45)_70%,rgba(255,255,255,0.25))]" />
          <h2 className="relative mx-auto max-w-2xl text-[clamp(1.9rem,5vw,3.2rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[#0B1530] [text-wrap:balance]">
            Ton prochain client n'a pas encore de site. <span className="text-[#0B1530]/50">Va le trouver.</span>
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-[15px] font-medium leading-6 text-[#0B1530]/75">Crée ton compte, lance ta première recherche, regarde ce que donne un site.</p>
          <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <LightButton as="a" href="/onboarding" variant="accent" size="lg" className="w-full sm:w-auto">Commencer gratuitement</LightButton>
            <LightButton as="a" href="/tarifs" variant="ghost" size="lg" className="w-full sm:w-auto">Voir les tarifs</LightButton>
          </div>
          <ul className="relative mt-7 flex flex-wrap justify-center gap-2 text-[13px] font-semibold text-[#0B1530]/80">
            {["Sans carte bancaire", "Sans engagement", "Sans coder"].map((t) => (
              <li key={t} className="flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 backdrop-blur"><Check className="text-[#8B3FD9]" />{t}</li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}

export default function Landing() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-clip bg-white font-sans text-[#0B1530] antialiased">
        <StudioHeader home light />
        <main>
          <Hero />
          <HowItWorks />
          <Templates />
          <Features />
          <PricesTeaser />
          <FaqSection />
          <FinalCta />
        </main>
        <StudioFooter />
      </div>
    </MotionConfig>
  );
}
