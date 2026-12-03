// The studio's home page at "/": find businesses without a website, build
// their site in one click, sell it.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from "framer-motion";
import { SAAS_TEMPLATES, SAAS_TRADES, tradeLabel, priceRange } from "../../shared/saas-config.js";
import { sampleFor } from "../../shared/templates/_sample.js";
import { euroRange } from "./api.js";
import { Badge, Button, Card, GRADIENT, GRADIENT_TEXT } from "./ui.jsx";
import { PricingCards, StudioHeader, StudioFooter, Faq, Check } from "./Pricing.jsx";

const EASE = [0.16, 1, 0.3, 1];

const Reveal = ({ children, delay = 0, className = "" }) => (
  <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, delay, ease: EASE }} className={className}>
    {children}
  </motion.div>
);

const SectionTitle = ({ id, kicker, title, tail, lede, center }) => (
  <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
    {kicker && <p className="text-[13px] font-semibold text-white/55">{kicker}</p>}
    <h2 id={id} className="mt-3 text-[clamp(1.75rem,4.6vw,3rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-white">
      {title} {tail && <span className="text-white/40">{tail}</span>}
    </h2>
    {lede && <p className={`mt-4 text-[15px] leading-6 text-white/55 ${center ? "mx-auto max-w-xl" : "max-w-xl"}`}>{lede}</p>}
  </div>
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
  return (
    <section className="relative -mt-[84px] flex min-h-[100svh] items-center overflow-hidden px-4 pb-32 pt-32 sm:px-6 sm:pb-40 sm:pt-36">
      <div aria-hidden="true" className="absolute inset-0 bg-[#7fb3e8]">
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
        {/* Light veil behind the text, and the sky going down into the page. */}
        <div className="absolute inset-0 bg-[radial-gradient(62%_55%_at_50%_50%,rgba(255,255,255,0.5),transparent_74%)]" />
        <div className="absolute inset-x-0 bottom-0 h-[20%] bg-gradient-to-b from-transparent via-black/50 to-black" />
      </div>
      <div className="relative mx-auto w-full max-w-[980px] text-center">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
          <span className={`inline-flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-1.5 text-[12px] font-semibold ${INK} shadow-[0_8px_30px_-12px_rgba(11,21,48,0.35)] backdrop-blur`}>
            <span className={`h-1.5 w-1.5 rounded-full ${GRADIENT}`} />Movento Studio
          </span>
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.05, ease: EASE }} className={`mt-6 text-[clamp(2.3rem,7.4vw,5rem)] font-semibold leading-[0.98] tracking-[-0.045em] ${INK}`}>
          Trouve les commerces sans site.{" "}
          <span className="text-[#0B1530]/45">Crée leur site. </span>
          <span className="bg-[linear-gradient(120deg,#F0566B,#B04BF0_50%,#5B6CFF)] bg-clip-text text-transparent">Vends-le.</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.12, ease: EASE }} className="mx-auto mt-5 max-w-[560px] text-[15px] font-medium leading-6 text-[#0B1530]/70 sm:text-[17px] sm:leading-7">
          Choisis une ville et un métier. On te montre les commerces qui n'ont pas de site, tu génères le leur en un clic, et tu leur envoies l'aperçu avec un email déjà écrit.
        </motion.p>

        <motion.form onSubmit={submit} action="/onboarding" method="get" role="search" aria-label="Trouver des commerces sans site" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2, ease: EASE }} className="mx-auto mt-9 flex max-w-[720px] flex-col gap-2 rounded-[24px] bg-white/80 p-2 text-left shadow-[0_30px_80px_-28px_rgba(11,21,48,0.45),inset_0_0_0_1px_rgba(255,255,255,0.7)] backdrop-blur-xl sm:flex-row sm:items-center sm:rounded-full">
          <label className="relative flex-1 sm:max-w-[250px]">
            <span className="sr-only">Métier</span>
            <select name="trade" value={trade} onChange={(e) => setTrade(e.target.value)} className={`h-12 w-full appearance-none rounded-2xl bg-[#0B1530]/[0.05] pl-4 pr-10 text-[15px] font-medium ${INK} outline-none transition focus:bg-[#0B1530]/[0.08] sm:rounded-full`}>
              {SAAS_TRADES.map((t) => <option key={t.id} value={t.id} className="bg-white text-[#0B1530]">{t.label}</option>)}
            </select>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0B1530]/50" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </label>
          <label className="flex-1">
            <span className="sr-only">Ville</span>
            <input ref={cityRef} name="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ville, ex. Nantes" autoComplete="address-level2" className={`h-12 w-full rounded-2xl bg-[#0B1530]/[0.05] px-4 text-[15px] font-medium ${INK} outline-none transition placeholder:text-[#0B1530]/40 focus:bg-[#0B1530]/[0.08] sm:rounded-full`} />
          </label>
          <Button type="submit" variant="accent" size="lg" className="h-12 w-full flex-none sm:w-auto">Trouver des commerces</Button>
        </motion.form>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.32 }} className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[13px] font-semibold text-[#0B1530]/75">
          <span>Essaie :</span>
          {EXAMPLES.map((ex) => (
            <button key={ex.city} type="button" onClick={() => prefill(ex)} className={`inline-flex min-h-[40px] items-center rounded-full bg-white/60 px-3.5 text-[13px] font-semibold ${INK} shadow-[inset_0_0_0_1px_rgba(255,255,255,0.8)] backdrop-blur transition hover:bg-white/85`}>
              {ex.city} · {ex.short}
            </button>
          ))}
        </motion.div>
        <p className="mt-6 inline-block rounded-full bg-white/55 px-3 py-1 text-[12px] font-medium text-[#0B1530]/70 backdrop-blur">{SAAS_TRADES.length} métiers · {SAAS_TEMPLATES.length} modèles · commerces issus d'OpenStreetMap · recherche gratuite</p>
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
  <div className="flex h-[320px] flex-col rounded-[18px] bg-[#070708] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
    <div ref={mref} aria-hidden="true" className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
    <p className="mt-3 text-[12px] text-white/35">Illustration, commerces fictifs</p>
  </div>
);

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
      <div className="flex h-9 items-center gap-2 rounded-full bg-white/[0.05] px-3.5 text-[12px] text-white/70">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-white/45" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" /><path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        Boulangerie · Nantes
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {FAKE_SHOPS.map((s, i) => (
          <motion.div key={s.name} initial={false} animate={{ opacity: step > i ? 1 : 0, y: step > i ? 0 : 8 }} transition={{ duration: 0.35, ease: EASE }} className="flex items-center gap-3 rounded-xl bg-white/[0.035] px-3 py-2">
            <span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-white/[0.06] text-[12px] font-semibold text-white/60">{s.name.replace(/^(L'|Le |La |Maison )/, "")[0]}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-semibold text-white/85">{s.name}</span>
              <span className="block truncate text-[12px] text-white/40">{s.street}</span>
            </span>
            {s.status === "none" ? <Badge tone="violet" className="!text-[12px]">Pas de site</Badge> : <Badge className="!text-[12px]">Réseaux seulement</Badge>}
          </motion.div>
        ))}
      </div>
    </Mock>
  );
}

function MockBuild() {
  const ref = useRef(null);
  const step = useLoop(ref, 9, 650, 5);
  const on = (n) => ({ initial: false, animate: { opacity: step >= n ? 1 : 0.12 }, transition: { duration: 0.4 } });
  return (
    <Mock mref={ref}>
      <div className="flex h-full flex-col overflow-hidden rounded-xl bg-[#111114] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
        <div className="flex items-center gap-1.5 border-b border-white/[0.06] px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-white/15" /><span className="h-2 w-2 rounded-full bg-white/15" /><span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="ml-2 truncate rounded-full bg-white/[0.05] px-2.5 py-0.5 text-[12px] text-white/45">movento.dev/s/fournil-des-halles</span>
        </div>
        <div className="relative flex-1 p-3.5">
          <motion.div {...on(1)} className="h-16 rounded-lg bg-[linear-gradient(135deg,#7c2d12,#c2410c)] p-2.5">
            <p className="text-[13px] font-semibold leading-4 text-white">Fournil des Halles</p>
            <motion.p {...on(2)} className="mt-1 text-[12px] leading-4 text-white/75">Pain au levain et viennoiseries maison</motion.p>
          </motion.div>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {["Pains", "Viennoiseries", "Gâteaux"].map((s) => (
              <motion.div key={s} {...on(3)} className="rounded-md bg-white/[0.05] px-1.5 py-2 text-center text-[12px] text-white/70">{s}</motion.div>
            ))}
          </div>
          <motion.div {...on(4)} className="mt-2.5 inline-flex rounded-full bg-[#c2410c] px-3 py-1 text-[12px] font-semibold text-white">Commander</motion.div>
          <motion.div initial={false} animate={{ opacity: step >= 5 ? 1 : 0, scale: step >= 5 ? 1 : 0.9 }} transition={{ duration: 0.3 }} className="absolute bottom-3 right-3 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[12px] font-semibold text-emerald-300">Site prêt</motion.div>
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
      <div className="rounded-xl bg-[#111114] p-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="text-[12px] text-white/40">À : <span className="text-white/70">Fournil des Halles</span></p>
        <p className="mt-1 text-[12px] text-white/40">Objet : <span className="text-white/80">Votre site est prêt à voir</span></p>
        <div className="mt-2.5 border-t border-white/[0.06] pt-2.5 text-[12px] leading-[1.45] text-white/60">
          Bonjour, j'ai préparé un site pour votre boulangerie. Vous pouvez le voir ici :
        </div>
        <span className={`mt-2 inline-flex max-w-full truncate rounded-full px-2.5 py-1 text-[12px] font-semibold text-white ${GRADIENT}`}>movento.dev/s/fournil-des-halles</span>
        <div className="mt-3 flex justify-end">
          <motion.span initial={false} animate={{ scale: step === 1 ? 0.94 : 1 }} className={`inline-flex rounded-full px-3 py-1 text-[12px] font-semibold ${step >= 2 ? "bg-emerald-400/15 text-emerald-300" : "bg-white text-black"}`}>
            {step >= 2 ? "Envoyé" : "Envoyer"}
          </motion.span>
        </div>
      </div>
      <motion.div initial={false} animate={{ opacity: step >= 3 ? 1 : 0, y: step >= 3 ? 0 : 8 }} transition={{ duration: 0.4, ease: EASE }} className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5">
        <span className="text-[12px] text-white/50">Prix de vente estimé</span>
        <span className={`text-[13px] font-semibold ${GRADIENT_TEXT}`}>{euroRange(priceRange("bakery"))}</span>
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
    <section id="fonctionnement" className="scroll-mt-24 px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="how-title">
      <div className="mx-auto max-w-[1200px]">
        <SectionTitle id="how-title" kicker="Comment ça marche" title="Trois étapes." tail="Du commerce repéré au site vendu." />
        <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
          {STEPS.map(({ n, title, text, Mock: M }, i) => (
            <Reveal key={n} delay={i * 0.08}>
              <Card className="h-full p-3">
                <M />
                <div className="px-2 pb-3 pt-5">
                  <span className={`text-[12px] font-semibold ${GRADIENT_TEXT}`}>Étape {n}</span>
                  <h3 className="mt-1.5 text-[18px] font-semibold tracking-[-0.02em] text-white">{title}</h3>
                  <p className="mt-2 text-[14px] leading-6 text-white/55">{text}</p>
                </div>
              </Card>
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
  const scale = CARD_W / FRAME_W;
  const trades = tpl.trades.map(tradeLabel);
  return (
    <div ref={ref} className="w-[280px] flex-none snap-start">
      <button type="button" onClick={() => onOpen(tpl)} aria-label={`Voir le modèle ${tpl.name} en grand`} className="group block w-full text-left">
        <div className="relative h-[350px] overflow-hidden rounded-[18px] bg-[#0c0c0e] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] transition duration-300 group-hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]">
          {html ? (
            <iframe title={`Aperçu du modèle ${tpl.name}`} srcDoc={html} sandbox="allow-scripts" tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 origin-top-left border-0 bg-white" style={{ width: FRAME_W, height: FRAME_H, transform: `scale(${scale})` }} />
          ) : (
            <div className="absolute inset-0 grid place-items-center">
              <span className="text-[28px] font-semibold tracking-[-0.04em] text-white/15">{tpl.name}</span>
            </div>
          )}
          <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
          <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1.5 text-[12px] font-semibold text-white opacity-0 backdrop-blur transition group-hover:opacity-100 group-focus-visible:opacity-100">Voir en grand</span>
        </div>
        <div className="mt-3 px-1">
          <p className="text-[15px] font-semibold tracking-[-0.02em] text-white">{tpl.name}</p>
          <p className="mt-0.5 truncate text-[13px] text-white/50">{trades.slice(0, 2).join(" · ")}{trades.length > 2 ? ` · +${trades.length - 2}` : ""}</p>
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
        <motion.div key="preview" role="dialog" aria-modal="true" aria-label={`Modèle ${tpl.name}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="fixed inset-0 z-50 flex flex-col bg-black/85 p-2 backdrop-blur-sm sm:p-5" onClick={onClose}>
          <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} onClick={(e) => e.stopPropagation()} className="mx-auto flex h-full w-full max-w-[1280px] flex-col overflow-hidden rounded-[22px] bg-[#0c0c0e] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
            <div className="flex items-center gap-2 border-b border-white/[0.07] px-3 py-2 sm:px-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-white">{tpl.name}</p>
                <p className="truncate text-[12px] text-white/50">{tpl.trades.map(tradeLabel).join(" · ")}</p>
              </div>
              <div className="hidden rounded-full bg-white/[0.05] p-1 sm:flex" role="group" aria-label="Taille de l'aperçu">
                {[["desktop", "Ordinateur"], ["mobile", "Mobile"]].map(([d, l]) => (
                  <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)} className={`h-8 rounded-full px-3 text-[12px] font-semibold transition ${device === d ? "bg-white text-black" : "text-white/60 hover:text-white"}`}>{l}</button>
                ))}
              </div>
              <span className="hidden md:block"><Button as="a" href={`/onboarding?trade=${tpl.trades[0]}`} size="sm" variant="accent" className="h-10">Utiliser ce modèle</Button></span>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Fermer l'aperçu" className="grid h-10 w-10 flex-none place-items-center rounded-full text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)] transition hover:text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
            </div>
            <div className="flex flex-1 justify-center overflow-hidden bg-[#050506]">
              {html ? (
                <iframe title={`Modèle ${tpl.name}, en grand`} srcDoc={html} sandbox="allow-scripts" className={`h-full border-0 bg-white transition-[width] duration-300 ${device === "mobile" ? "w-[390px] max-w-full" : "w-full"}`} />
              ) : (
                <p className="self-center text-[14px] text-white/50">Chargement de l'aperçu…</p>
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
    <section id="modeles" ref={sectionRef} className="scroll-mt-24 py-16 sm:py-24" aria-labelledby="tpl-title">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <SectionTitle id="tpl-title" kicker="Modèles" title={`${SAAS_TEMPLATES.length} modèles, un par famille de métiers.`} tail="Des sites qu'on a envie de payer." lede="Nos designs viennent de notre bibliothèque de plus de 270 prompts premium : typographies soignées, belles mises en page, rien de générique. Chaque aperçu ci-dessous est le vrai modèle, rempli avec un commerce d'exemple." />
        <div className="hidden flex-none gap-2 sm:flex">
          <button type="button" onClick={() => scrollBy(-1)} aria-label="Modèles précédents" className="grid h-11 w-11 place-items-center rounded-full text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)] transition hover:text-white"><svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
          <button type="button" onClick={() => scrollBy(1)} aria-label="Modèles suivants" className="grid h-11 w-11 place-items-center rounded-full text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)] transition hover:text-white"><svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        </div>
      </div>
      <div ref={scrollerRef} className="mt-10 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:thin] sm:scroll-px-6 sm:px-6 xl:scroll-px-[max(1.5rem,calc((100vw_-_1200px)/2_+_1.5rem))] xl:px-[max(1.5rem,calc((100vw_-_1200px)/2_+_1.5rem))]" role="list" aria-label="Modèles de sites">
        {SAAS_TEMPLATES.map((tpl) => (
          <div role="listitem" key={tpl.id} className="contents">
            <TemplateCard tpl={tpl} mod={mod} root={scrollerRef} onOpen={setOpen} />
          </div>
        ))}
      </div>
      {failed && <p className="mx-auto mt-2 max-w-[1200px] px-4 text-[13px] text-white/45 sm:px-6">Les aperçus n'ont pas pu se charger. Recharge la page pour réessayer.</p>}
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
    <section className="px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="feat-title">
      <div className="mx-auto max-w-[1200px]">
        <SectionTitle id="feat-title" kicker="Fonctionnalités" title="Tout ce qu'il faut pour vendre un site." tail="Rien de plus." />
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {FEATURES.map(([icon, title, text], i) => (
            <Reveal key={title} delay={(i % 4) * 0.05}>
              <Card className="h-full p-5 sm:p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-white/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true"><path d={ICONS[icon]} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.02em] text-white">{title}</h3>
                <p className="mt-1.5 text-[14px] leading-6 text-white/55">{text}</p>
              </Card>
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
    <section className="px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="price-title">
      <div className="mx-auto max-w-[1100px]">
        <SectionTitle id="price-title" center kicker="Tarifs" title="Des offres simples." tail="Sans engagement." lede="Exemple : un seul site vendu 600 € paie plus de deux ans d'offre Starter." />
        <div className="mt-10"><PricingCards /></div>
        <p className="mt-6 text-center">
          <a href="/tarifs" className="inline-flex min-h-[40px] items-center gap-1.5 text-[14px] font-semibold text-white/80 transition hover:text-white">Comparer les offres en détail <span aria-hidden="true">→</span></a>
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
    <section className="px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="faq-title">
      <div className="mx-auto grid max-w-[1100px] gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <SectionTitle id="faq-title" kicker="Questions" title="Tu te demandes sûrement…" tail="Voilà les réponses." />
        <Faq items={FAQ} id="faq" />
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="px-4 pb-20 pt-6 sm:px-6 sm:pb-28">
      <Reveal className="mx-auto max-w-[1100px]">
        <div className="relative overflow-hidden rounded-[28px] bg-[#0c0c0e] px-5 py-14 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:px-10 sm:py-20">
          <div aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-full h-[320px] w-[min(700px,120%)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-[90px] ${GRADIENT}`} />
          <h2 className="relative mx-auto max-w-2xl text-[clamp(1.9rem,5vw,3.4rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-white">
            Ton prochain client n'a pas encore de site. <span className="text-white/40">Va le trouver.</span>
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-[15px] leading-6 text-white/55">Crée ton compte, lance ta première recherche, regarde ce que donne un site.</p>
          <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button as="a" href="/onboarding" variant="accent" size="lg" className="w-full sm:w-auto">Commencer gratuitement</Button>
            <Button as="a" href="/tarifs" variant="ghost" size="lg" className="w-full sm:w-auto">Voir les tarifs</Button>
          </div>
          <ul className="relative mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] text-white/50">
            {["Sans carte bancaire", "Sans engagement", "Sans coder"].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><Check className="text-[#C77DFF]" />{t}</li>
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
      <div className="min-h-screen overflow-x-clip bg-black font-sans text-white antialiased">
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
