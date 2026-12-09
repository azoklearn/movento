// The studio's plans: /tarifs, and the cards the app's billing page reuses.
// Also the top bar, FAQ and footer shared with the landing page.
import React, { useEffect, useState } from "react";
import { MoventoLogo } from "../brand.jsx";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { SAAS_PLANS, PAID_PLANS, FOUNDER_DISCOUNT, STUDIO_LIBRARY_ADDON, founderPrice, referencePrice } from "../../shared/saas-config.js";
import { euro, libraryEmail, saas, track } from "./api.js";
import { usePromo } from "./promo.js";
import { Button, Card, FounderPriceInline, FounderTag, Spinner, GRADIENT, GRADIENT_TEXT } from "./ui.jsx";

// ---------------------------------------------------------------- light tokens
// The marketing pages are light: navy type on white, soft shadows, and the
// brand gradient (coral → violet → periwinkle) as the only accent.
export const NAVY = "#0B1530";
export const BRAND = "bg-[linear-gradient(120deg,#F0566B,#B04BF0_50%,#5B6CFF)]";
export const BRAND_TEXT = "bg-[linear-gradient(120deg,#F0566B,#B04BF0_50%,#5B6CFF)] bg-clip-text text-transparent";
// A deeper cut of the same gradient for small text on white (readable, AA).
export const BRAND_TEXT_DEEP = "bg-[linear-gradient(120deg,#D6334F,#9333D6_50%,#4352E8)] bg-clip-text text-transparent";
export const LIGHT_CARD = "rounded-[22px] bg-white shadow-[0_20px_50px_-30px_rgba(11,21,48,0.25),0_0_0_1px_rgba(11,21,48,0.08)]";

export const LightCard = ({ className = "", children, ...rest }) => (
  <div className={`${LIGHT_CARD} ${className}`} {...rest}>{children}</div>
);

const LBTN_SIZES = { sm: "h-10 px-5 text-[14px]", md: "h-11 px-5 text-[14px]", lg: "h-[52px] px-7 text-[15px]" };
const LBTN = {
  primary: "bg-[#0B1530] text-white shadow-[0_12px_28px_-14px_rgba(11,21,48,0.55)] hover:bg-[#1B2750]",
  accent: `${BRAND} text-white shadow-[0_16px_36px_-16px_rgba(176,75,240,0.65)] hover:brightness-[1.06]`,
  ghost: "bg-white text-[#0B1530] shadow-[0_0_0_1px_rgba(11,21,48,0.15)] hover:shadow-[0_0_0_1px_rgba(11,21,48,0.32)]",
};
export function LightButton({ as = "button", variant = "primary", size = "md", className = "", children, ...rest }) {
  const Tag = as;
  return (
    <Tag className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] outline-none transition duration-200 focus-visible:ring-2 focus-visible:ring-[#5B6CFF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${LBTN_SIZES[size]} ${LBTN[variant]} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

// The logo for light pages: a navy mark drawn inline, crisp at any size, and
// the wordmark in navy.
export const LightLogo = ({ className = "" }) => (
  <a href="/" className={`flex items-center rounded-lg text-[#0B1530] outline-none focus-visible:ring-2 focus-visible:ring-[#5B6CFF] ${className}`} aria-label="movento">
    <MoventoLogo className="h-[24px] w-auto" />
  </a>
);

// The Studio's plans: designs customised a month, then what comes with them.
// Finding clients is Pro's and Agence's (SAAS_PLANS.searches > 0).
const PLAN_FEATURES = {
  starter: (p) => [`${p.sites} designs personnalisés par mois`, "Tous les designs de la bibliothèque", "Ton logo, tes photos, tes textes", `${p.assistant} demandes à l'assistant IA par mois`, `Mise en ligne et hébergement de ${p.hosted} sites`, "Export du code"],
  pro: (p) => ["Tout Starter", `${p.sites} designs personnalisés par mois`, `Trouver des clients : ${p.searches} recherches par mois`, "Emails et scripts d'appel prêts à envoyer", `${p.assistant} demandes à l'assistant IA par mois`, `Hébergement de ${p.hosted} sites, adresse .movento.dev`, "Domaine personnalisé"],
  agence: (p) => ["Tout Pro", `${p.sites} designs personnalisés par mois`, `Trouver des clients : ${p.searches} recherches par mois`, `${p.assistant} demandes à l'assistant IA par mois`, `Hébergement de ${p.hosted} sites`, "Support prioritaire"],
};

const perSite = (p, price = p.price) => euro(Math.round((price / p.sites) * 100) / 100);


export const Check = ({ className = "" }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={`h-4 w-4 flex-none ${className}`}>
    <path d="M5 10.5l3.2 3.2L15 6.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Three cards Starter / Pro / Agence. With onChoose the buttons call it with the
// plan id; without, they lead to sign-in, then the plan's checkout.
// tone "dark" (default) is the app's look; "light" is the marketing pages'.
const TONES = {
  dark: {
    card: "", name: "text-white", current: "bg-white/[0.08] text-white/75", pitch: "text-white/50", price: "text-white", unit: "text-white/50",
    perSite: GRADIENT_TEXT, stats: "bg-white/[0.035]", statN: "text-white", statL: "text-white/50", featStrong: "font-semibold text-white", feat: "text-white/75",
    check: "text-[#C77DFF]", note: "text-white/55", noteStrong: "text-white/80", ring: GRADIENT, badge: GRADIENT, struck: "text-white/45",
  },
  light: {
    card: "", name: "text-[#0B1530]", current: "bg-[#0B1530]/[0.06] text-[#0B1530]/75", pitch: "text-[#0B1530]/60", price: "text-[#0B1530]", unit: "text-[#0B1530]/60",
    perSite: BRAND_TEXT_DEEP, stats: "bg-[#F3F5FA]", statN: "text-[#0B1530]", statL: "text-[#0B1530]/60", featStrong: "font-semibold text-[#0B1530]", feat: "text-[#0B1530]/75",
    check: "text-[#8B3FD9]", note: "text-[#0B1530]/65", noteStrong: "text-[#0B1530]", ring: BRAND, badge: BRAND, struck: "text-[#0B1530]/50",
  },
};

// founder: the visitor is a founding member (`me.founder`, from the server):
// each card shows the regular price struck through, then the founder price.
// Display only; the checkout prices it again from the session.
//
// Every new Studio checkout gets the permanent first-month price when it is
// lower than the user's monthly founder or regular price.
export function PricingCards({ current, onChoose, busy, tone = "dark", founder = false, libraryAccess = false, hrefSuffix = "" }) {
  const [withLibrary, setWithLibrary] = useState(false);
  const light = tone === "light";
  const t = TONES[light ? "light" : "dark"];
  const promo = usePromo();
  const Btn = light ? LightButton : Button;
  const Shell = light ? LightCard : Card;
  return (
    <div>
      {onChoose && !libraryAccess && (
        <label className={`mb-4 flex cursor-pointer items-start gap-3 rounded-2xl p-4 sm:p-5 ${light ? "bg-white text-[#0B1530] shadow-[0_0_0_1px_rgba(11,21,48,0.12)]" : "bg-white/[0.06] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.13)]"}`}>
          <input type="checkbox" checked={withLibrary} onChange={(event) => setWithLibrary(event.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#7B43E8]" />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold">Ajouter la bibliothèque Movento <span className={light ? "text-[#5331C9]" : "text-[#D5A8FF]"}>+{euro(STUDIO_LIBRARY_ADDON.price)} une seule fois</span></span>
            <span className={`mt-1 block text-[13px] leading-5 ${light ? "text-[#0B1530]/65" : "text-white/60"}`}>Accès à vie aux prompts à copier, en plus de Movento Studio. Le tarif fondateur s’applique à ton abonnement mensuel.</span>
          </span>
        </label>
      )}
      <div data-promo className={`mb-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-2xl px-4 py-3 sm:px-5 ${light ? "bg-[#0B1530] text-white" : "bg-emerald-400/[0.09] text-emerald-50 shadow-[inset_0_0_0_1px_rgba(52,211,153,0.28)]"}`}>
        <p className="min-w-0 text-[14px] leading-5">
          <span className="font-semibold">Offre Movento permanente :</span> le meilleur tarif s'applique automatiquement au premier mois de chaque formule.
        </p>
      </div>
      <div data-plan-grid className="grid gap-4 md:grid-cols-3 md:gap-5">
        {PAID_PLANS.map((id) => {
          const p = SAAS_PLANS[id];
          const founderPricing = founder || withLibrary;
          const shown = founderPricing ? founderPrice(id) : p.price;
          const firstMonth = Math.min(shown, promo.prices[id]);
          const hasFirstMonthOffer = firstMonth < shown;
          const featured = !!p.featured;
          const isCurrent = current === id;
          const isBusy = busy === id || busy === true;
          const label = isCurrent ? "Ton offre actuelle" : hasFirstMonthOffer ? `Choisir ${p.name} à ${euro(firstMonth)}` : `Choisir ${p.name}`;
          const btnClass = "mt-6 w-full";
          const variant = featured ? "accent" : "primary";
          return (
            <div key={id} className={`relative rounded-[22px] ${featured ? (light ? "p-[1.5px] shadow-[0_30px_70px_-34px_rgba(176,75,240,0.55)] " : "p-px ") + t.ring : ""}`}>
              <Shell className={`flex h-full flex-col p-6 sm:p-7 ${featured ? (light ? "!rounded-[20.5px] !shadow-none" : "shadow-none") : ""}`}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className={`text-[18px] font-semibold tracking-[-0.02em] ${t.name}`}>{p.name}</h3>
                  {featured && <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold text-white ${t.badge}`}>Le plus choisi</span>}
                  {isCurrent && !featured && <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${t.current}`}>Actuelle</span>}
                </div>
                {p.pitch && <p className={`mt-1 text-[13px] leading-5 ${t.pitch}`}>{p.pitch}</p>}
                <p className="mt-5 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                  {founderPricing && <s className={`mr-1 text-[18px] font-medium tracking-[-0.02em] ${t.struck}`}><span className="sr-only">Prix de référence : </span>{euro(referencePrice(id))}</s>}
                  <span className={`text-[40px] font-semibold leading-none tracking-[-0.04em] ${t.price}`}>{founderPricing && <span className="sr-only">Ton prix : </span>}{euro(firstMonth)}</span>
                  <span className={`text-[13px] ${t.unit}`}>{hasFirstMonthOffer ? "le premier mois" : "/ mois"}</span>
                </p>
                {hasFirstMonthOffer && <p className={`mt-1.5 text-[13px] ${t.unit}`}>puis {euro(shown)} / mois</p>}
                {founder && <FounderTag tone={tone} className="mt-2.5 self-start" />}
                {withLibrary && <p className={`mt-2 text-[13px] font-medium ${t.unit}`}>Premier paiement : {euro(firstMonth + STUDIO_LIBRARY_ADDON.price)}, puis {euro(shown)} / mois</p>}
                <p className={`mt-2 text-[13px] font-semibold ${t.perSite}`}>soit {perSite(p, shown)} par design</p>

                <dl className={`mt-5 grid grid-cols-3 gap-2 rounded-2xl p-3 text-center ${t.stats}`}>
                  {[[p.sites, "designs / mois"], [p.searches || "—", "recherches clients"], [p.hosted, "sites hébergés"]].map(([n, l]) => (
                    <div key={l}>
                      <dt className="sr-only">{l}</dt>
                      <dd className={`text-[18px] font-semibold tracking-[-0.03em] ${t.statN}`}>{n}</dd>
                      <dd className={`text-[12px] leading-4 ${t.statL}`}>{l}</dd>
                    </div>
                  ))}
                </dl>

                <ul className="mt-5 flex flex-1 flex-col gap-2.5">
                  {PLAN_FEATURES[id](p).map((f, i) => (
                    <li key={f} className={`flex items-start gap-2.5 text-[14px] leading-5 ${i === 0 && id !== "starter" ? t.featStrong : t.feat}`}>
                      <Check className={`mt-0.5 ${t.check}`} />{f}
                    </li>
                  ))}
                </ul>

                {onChoose ? (
                  <Btn type="button" variant={variant} size="lg" className={btnClass} disabled={isCurrent || !!busy} onClick={() => onChoose(id, { library: withLibrary })} aria-label={isCurrent ? `${p.name} : ton offre actuelle` : undefined}>
                    {isBusy && busy !== true ? <Spinner /> : null}{label}
                  </Btn>
                ) : (
                  <Btn as="a" href={`/connexion?next=${encodeURIComponent(`/app/abonnement?plan=${id}${hrefSuffix}`)}`} variant={variant} size="lg" className={btnClass}>{label}</Btn>
                )}
              </Shell>
            </div>
          );
        })}
      </div>
      {founder && (
        <p className={`mt-5 text-center text-[13px] leading-5 ${t.note}`}>
          <span className={`font-semibold ${t.noteStrong}`}>Membre fondateur :</span> −{FOUNDER_DISCOUNT} % sur ton abonnement, chaque mois, tant que tu restes abonné. Le prix barré est le prix normal de la formule.
        </p>
      )}
      <p className={`${founder ? "mt-2" : "mt-5"} text-center text-[13px] leading-5 ${t.note}`}>
        <span className={`font-semibold ${t.noteStrong}`}>Gratuit pour essayer :</span> {SAAS_PLANS.free.sites} design personnalisé par mois, à voir avant de t'abonner. Pour le modifier et le mettre en ligne, il faut une formule payante. Sans carte bancaire.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- top bar

const navLinks = () => [
  { href: "/studio", label: "Studio" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/prompts", label: "Prompts" },
];

const MenuIcon = ({ open }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
    {open ? <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /> : <path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
  </svg>
);

// The blue of the marketing pages' calls to action.
export const BLUE = "#2E7CF6";
const PILL = "h-10 items-center justify-center rounded-full px-[18px] text-[14px] outline-none transition duration-200 focus-visible:ring-2 focus-visible:ring-[#2E7CF6] focus-visible:ring-offset-2";
const PILL_BLUE = `${PILL} bg-[#2E7CF6] font-semibold text-white shadow-[0_8px_20px_-10px_rgba(46,124,246,0.9),inset_0_1px_0_rgba(255,255,255,0.25)] hover:bg-[#1F67E0]`;

// The marketing pages' top bar: logo left, links centred, Connexion and
// S'inscrire right. Transparent over the top of the page (the sky of the home
// page), then white with a hairline once the page moves. On phones, a menu
// button opens a white sheet. `light` is kept for compatibility.
// eslint-disable-next-line no-unused-vars
export function StudioHeader({ home = false, active, light = false }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    const onResize = () => { if (window.innerWidth >= 1024) setOpen(false); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);
  const links = navLinks(home);
  const solid = scrolled || open;
  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${solid ? "bg-white/90 shadow-[0_1px_0_rgba(11,21,48,0.08),0_10px_30px_-24px_rgba(11,21,48,0.35)] backdrop-blur-xl backdrop-saturate-150" : "bg-transparent"}`}>
        <div className="mx-auto grid h-[72px] max-w-[1112px] grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr]">
          <LightLogo className="min-h-[40px] w-fit" />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
            {links.map((l) => (
              <a key={l.href} href={l.href} aria-current={active === l.href ? "page" : undefined} className={`inline-flex h-10 items-center rounded-full px-3.5 text-[14px] font-medium outline-none transition hover:bg-[#0B1530]/[0.05] focus-visible:ring-2 focus-visible:ring-[#2E7CF6] ${active === l.href ? "text-[#0B1530]" : "text-[#0B1530]/80 hover:text-[#0B1530]"}`}>{l.label}</a>
            ))}
          </nav>
          <div className="flex items-center justify-end gap-2">
            <a href="/connexion" className={`${PILL} hidden font-medium text-[#0B1530] lg:inline-flex ${solid ? "bg-[#0B1530]/[0.06] hover:bg-[#0B1530]/[0.1]" : "bg-white/55 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.8),0_6px_16px_-10px_rgba(11,21,48,0.35)] backdrop-blur-md hover:bg-white/80"}`}>Connexion</a>
            <a href="/studio" className={`${PILL_BLUE} hidden lg:inline-flex`}>Ouvrir le Studio</a>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={open} aria-controls="studio-menu" className={`grid h-10 w-10 place-items-center rounded-full text-[#0B1530] outline-none transition focus-visible:ring-2 focus-visible:ring-[#2E7CF6] lg:hidden ${solid ? "bg-[#0B1530]/[0.06]" : "bg-white/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.8)] backdrop-blur-md"}`}>
              <MenuIcon open={open} />
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav id="studio-menu" aria-label="Menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-x-0 top-full h-[calc(100dvh-72px)] overflow-y-auto border-t border-[#0B1530]/[0.07] bg-white px-4 pb-8 pt-3 sm:px-6 lg:hidden">
              <div className="mx-auto flex min-h-full max-w-[640px] flex-col">
                {links.map((l) => (
                  <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex min-h-[56px] items-center justify-between border-b border-[#0B1530]/[0.07] text-[18px] font-medium tracking-[-0.01em] text-[#0B1530] outline-none focus-visible:bg-[#0B1530]/[0.04]">
                    {l.label}
                    <svg viewBox="0 0 16 16" className="h-4 w-4 text-[#0B1530]/40" fill="none" aria-hidden="true"><path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </a>
                ))}
                <div className="mt-auto grid gap-2.5 pt-8">
                  <a href="/connexion" className={`${PILL} flex h-12 bg-[#0B1530]/[0.06] text-[15px] font-medium text-[#0B1530]`}>Connexion</a>
                  <a href="/studio" className={`${PILL_BLUE} flex h-12 text-[15px]`}>Ouvrir le Studio</a>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
      <div aria-hidden="true" className="h-[72px]" />
    </>
  );
}

// ---------------------------------------------------------------- FAQ

// The accordion of the marketing pages (light).
export function Faq({ items, id }) {
  const [open, setOpen] = useState(0);
  return (
    <div className={`divide-y divide-[#0B1530]/[0.07] px-2 sm:px-4 ${LIGHT_CARD}`}>
      {items.map(([q, a], i) => {
        const isOpen = open === i;
        const pid = `${id || "faq"}-${i}`;
        return (
          <div key={q}>
            <h3>
              <button type="button" aria-expanded={isOpen} aria-controls={pid} onClick={() => setOpen(isOpen ? -1 : i)} className="flex min-h-[56px] w-full items-center justify-between gap-4 rounded-xl px-3 py-4 text-left text-[15px] font-semibold leading-6 text-[#0B1530] outline-none transition hover:text-[#0B1530]/80 focus-visible:ring-2 focus-visible:ring-[#5B6CFF]">
                {q}
                <span aria-hidden="true" className={`grid h-8 w-8 flex-none place-items-center rounded-full transition duration-300 ${isOpen ? `rotate-45 text-white ${BRAND}` : "bg-[#F3F5FA] text-[#0B1530]/70"}`}>
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div id={pid} role="region" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                  <div className="px-3 pb-5 pr-12 text-[14px] leading-6 text-[#0B1530]/65">{a}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- footer

const FOOTER_COLUMNS = [
  ["Produit", [["/studio", "Studio"], ["/prompts", "Designs"], ["/tarifs", "Tarifs"]]],
  ["Ressources", [["/prompts", "Prompts"], ["/backgrounds", "Backgrounds"]]],
  ["Légal", [["/cgv", "CGV"], ["/confidentialite", "Confidentialité"], ["/mentions-legales", "Mentions légales"]]],
];

// The marketing pages' footer: light, the logo and the copyright on one line,
// then three columns of links, and the wordmark very large and very faint.
export function StudioFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-[#0B1530]/[0.07] bg-white">
      <div className="mx-auto max-w-[1112px] px-4 pt-12 sm:px-6 sm:pt-14">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <LightLogo className="min-h-[40px] w-fit" />
          <p className="text-[13px] text-[#0B1530]/60">© {new Date().getFullYear()} movento.dev · Tous droits réservés.</p>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-[#0B1530]/[0.07] pt-10 sm:grid-cols-3">
          {FOOTER_COLUMNS.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2 className="text-[14px] font-semibold text-[#0B1530]">{title}</h2>
              <ul className="mt-3">
                {links.map(([href, label]) => (
                  <li key={href}><a href={href} className="-mx-1 inline-flex min-h-[40px] min-w-[44px] items-center rounded-md px-1 text-[14px] text-[#0B1530]/60 outline-none transition hover:text-[#0B1530] focus-visible:ring-2 focus-visible:ring-[#2E7CF6]">{label}</a></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <p aria-hidden="true" className="pointer-events-none mx-auto mt-6 max-w-[1112px] select-none px-2 text-center text-[clamp(72px,19vw,232px)] font-semibold leading-[0.78] tracking-[-0.07em] bg-[linear-gradient(180deg,rgba(11,21,48,0.09),rgba(11,21,48,0.012)_85%)] bg-clip-text text-transparent">movento</p>
    </footer>
  );
}

// ---------------------------------------------------------------- page

const yesNo = (v) => (v ? <><Check className="mx-auto text-[#8B3FD9]" /><span className="sr-only">Oui</span></> : <><span aria-hidden="true" className="text-[#0B1530]/30">—</span><span className="sr-only">Non</span></>);

const COMPARE = [
  ["Prix par mois", (p, founder) => (founder ? <FounderPriceInline plan={p.id} struckClass="text-[#0B1530]/45" /> : euro(p.price))],
  ["Coût par design", (p, founder) => perSite(p, founder ? founderPrice(p.id) : p.price)],
  ["Designs personnalisés par mois", (p) => p.sites],
  ["Tous les designs de la bibliothèque", () => yesNo(true)],
  ["Ton logo, tes photos, ton PDF", () => yesNo(true)],
  ["Demandes à l'assistant IA par mois", (p) => p.assistant],
  ["Sites en ligne en même temps", (p) => p.hosted],
  ["Export du code", (p) => yesNo(p.siteDelivery)],
  ["Trouver des clients (recherches / mois)", (p) => (p.searches ? p.searches : yesNo(false))],
  ["Emails et scripts d'appel", (p) => yesNo(p.searches > 0)],
  ["Adresse en .movento.dev", (p) => yesNo(p.studioSubdomains)],
  ["Domaine personnalisé", (p) => yesNo(p.domains)],
  ["Support prioritaire", (p) => yesNo(p.priority)],
];

const BILLING_FAQ = [
  ["Comment je suis facturé ?", "Chaque mois, à la date de ta souscription. Pas de frais d'installation, pas d'engagement de durée."],
  ["Je peux arrêter quand je veux ?", "Oui. Tu résilies depuis ton compte. Ton offre reste active jusqu'à la fin de la période déjà payée, puis plus rien n'est prélevé."],
  ["Comment se fait le paiement ?", "Par Mollie, un prestataire de paiement européen. Tes coordonnées bancaires ne passent pas par nos serveurs."],
  ["Les prix sont TTC ?", "Oui, tous les prix sont en euros, toutes taxes comprises. TVA non applicable, article 293 B du CGI."],
  ["Comment se comptent les quotas ?", "Par mois calendaire. Un design compte quand tu lances sa personnalisation pour un business. Les demandes à l'assistant pour ajuster un site se comptent à part. Une recherche de clients compte la première fois que tu lances un métier dans une ville ce mois-ci."],
  ["Je peux essayer avant de payer ?", `Oui. L'offre gratuite donne ${SAAS_PLANS.free.sites} design personnalisé par mois, sans carte bancaire : tu choisis un design, tu donnes tes infos, et tu vois le site que l'IA crée. Pour le modifier, le mettre en ligne et l'exporter, il faut une offre payante.`],
  ["Le site m'appartient ?", "Oui. Tes textes, ton logo et tes photos restent à toi. Avec une offre payante, tu exportes le code de ton site quand tu veux, ou tu le laisses en ligne chez nous."],
];

// A field of fine navy dots fading out, behind the top of the page.
const DOTS = {
  backgroundImage: "radial-gradient(rgba(11,21,48,0.10) 1px, transparent 1.2px)",
  backgroundSize: "22px 22px",
  WebkitMaskImage: "radial-gradient(ellipse 70% 100% at 50% 0%, #000 0%, transparent 72%)",
  maskImage: "radial-gradient(ellipse 70% 100% at 50% 0%, #000 0%, transparent 72%)",
};

const H2 = "text-[clamp(1.6rem,4vw,2.4rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-[#0B1530] [text-wrap:balance]";
const TAIL = "text-[#0B1530]/45";

// /tarifs?fondateur=1 is where the prompt library's announcement leads. A
// signed-in founding member (the server's `me.founder`) sees their prices on
// the cards; anyone else arriving from there is told which email to use, and
// sees the regular prices.
function FounderNote({ founder, email, invited }) {
  const known = founder ? "" : libraryEmail();
  if (!founder && !invited && !known) return null;
  return (
    <div className="mx-auto mt-8 flex max-w-2xl flex-col items-center gap-2 rounded-[18px] bg-white/80 px-5 py-4 text-center shadow-[0_0_0_1px_rgba(176,75,240,0.18),0_14px_34px_-24px_rgba(176,75,240,0.6)] backdrop-blur sm:flex-row sm:text-left" role="note">
      <FounderTag tone="light" className="flex-none" />
      <p className="text-[14px] leading-6 text-[#0B1530]/75">
        {founder
          ? <>Merci d'être là depuis le début. Tes prix membre fondateur sont affichés ci-dessous : <span className="font-semibold text-[#0B1530]">−{FOUNDER_DISCOUNT} % tant que tu restes abonné</span>.</>
          : email
            ? <>Tu es connecté avec <span className="font-semibold text-[#0B1530] [overflow-wrap:anywhere]">{email}</span>, qui n'a pas d'accès aux prompts. Pour profiter de −{FOUNDER_DISCOUNT} %, utilise l'email de ton accès aux prompts.</>
            : <>Membre fondateur ? Crée ton compte Studio avec l'email de ton accès aux prompts{known ? <> (<span className="font-semibold text-[#0B1530] [overflow-wrap:anywhere]">{known}</span>)</> : null} : −{FOUNDER_DISCOUNT} % s'appliquent d'eux-mêmes à ton abonnement.</>}
      </p>
    </div>
  );
}

export default function Pricing() {
  const [me, setMe] = useState(null);
  const invited = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("fondateur") === "1";
  useEffect(() => {
    let live = true;
    saas("me").then((d) => { if (d?.email) track("page"); if (live) setMe(d || {}); }).catch(() => { if (live) setMe({}); });
    return () => { live = false; };
  }, []);
  const founder = Boolean(me?.founder);
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-clip bg-[#F7F8FB] font-sans text-[#0B1530] antialiased">
        <StudioHeader active="/tarifs" light />
        <main>
          <section className="relative -mt-[72px] px-4 pb-16 pt-[112px] sm:px-6 sm:pb-20 sm:pt-[136px]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[460px] bg-[linear-gradient(180deg,#EEF1FB,rgba(247,248,251,0))]" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[420px]" style={DOTS} />
            <div aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-[40px] h-[240px] w-[min(720px,90vw)] -translate-x-1/2 rounded-full opacity-[0.14] blur-[90px] ${BRAND}`} />
            <div className="relative mx-auto max-w-[1100px]">
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-[13px] font-semibold text-[#0B1530]/65">Tarifs</p>
                <h1 className="mt-3 text-[clamp(2.1rem,6vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.04em] [text-wrap:balance]">
                  Un design premium. <span className={TAIL}>Fait pour ton business.</span>
                </h1>
                <p className="mx-auto mt-4 max-w-lg text-[15px] leading-6 text-[#0B1530]/65 sm:text-[16px] sm:leading-7">Choisis un design, donne tes infos : l'IA le personnalise et le met en ligne. Sans engagement, tu résilies depuis ton compte.</p>
              </div>
              {me && <FounderNote founder={founder} email={me.email || ""} invited={invited} />}
              <div className="mt-10 sm:mt-14"><PricingCards tone="light" founder={founder} hrefSuffix={invited ? "&fondateur=1" : ""} /></div>
            </div>
          </section>

          <section className="border-y border-[#0B1530]/[0.06] bg-white px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="compare-title">
            <div className="mx-auto max-w-[1100px]">
              <h2 id="compare-title" className={H2}>Compare les offres. <span className={TAIL}>Ligne par ligne.</span></h2>
              <LightCard className="mt-8 overflow-x-auto">
                <table className="w-full min-w-[340px] border-collapse text-[13px] sm:text-[14px]">
                  <caption className="sr-only">Comparaison des offres Starter, Pro et Agence</caption>
                  <thead>
                    <tr className="border-b border-[#0B1530]/[0.08]">
                      <th scope="col" className="px-3 py-4 text-left font-medium sm:px-6"><span className="sr-only">Critère</span></th>
                      {PAID_PLANS.map((id) => (
                        <th key={id} scope="col" className={`px-2 py-4 text-center text-[14px] font-semibold sm:px-4 sm:text-[15px] ${SAAS_PLANS[id].featured ? `bg-[#B04BF0]/[0.05] ${BRAND_TEXT_DEEP}` : "text-[#0B1530]"}`}>{SAAS_PLANS[id].name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE.map(([label, fn]) => (
                      <tr key={label} className="border-b border-[#0B1530]/[0.06] last:border-0">
                        <th scope="row" className="px-3 py-3.5 text-left font-normal leading-5 text-[#0B1530]/70 sm:px-6">{label}</th>
                        {PAID_PLANS.map((id) => (
                          <td key={id} className={`whitespace-nowrap px-2 py-3.5 text-center font-semibold tabular-nums text-[#0B1530] sm:px-4 ${SAAS_PLANS[id].featured ? "bg-[#B04BF0]/[0.05]" : ""}`}>{fn(SAAS_PLANS[id], founder)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </LightCard>
            </div>
          </section>

          <section className="px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="billing-faq">
            <div className="mx-auto grid max-w-[1100px] gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
              <div>
                <h2 id="billing-faq" className={H2}>Facturation. <span className={TAIL}>Sans surprise.</span></h2>
                <p className="mt-3 max-w-sm text-[14px] leading-6 text-[#0B1530]/65">Une autre question ? Écris-nous à <a href="mailto:movento.dev@gmail.com" className="font-semibold text-[#0B1530] underline decoration-[#0B1530]/25 underline-offset-4 hover:decoration-[#0B1530]">movento.dev@gmail.com</a>.</p>
              </div>
              <Faq items={BILLING_FAQ} id="billing" />
            </div>
          </section>

          <section className="px-4 pb-20 pt-4 sm:px-6 sm:pb-24">
            <LightCard className="relative mx-auto max-w-[1100px] overflow-hidden px-5 py-12 text-center sm:px-10 sm:py-16">
              <div aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-full h-[260px] w-[min(640px,120%)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.18] blur-[80px] ${BRAND}`} />
              <h2 className={`relative mx-auto max-w-2xl ${H2}`}>Commence gratuitement. <span className={TAIL}>Passe à une offre quand ton site te plaît.</span></h2>
              <div className="relative mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <LightButton as="a" href="/studio" variant="accent" size="lg" className="w-full sm:w-auto">Ouvrir le Studio</LightButton>
                <LightButton as="a" href="/prompts" variant="ghost" size="lg" className="w-full sm:w-auto">Voir les designs</LightButton>
              </div>
            </LightCard>
          </section>
        </main>
        <StudioFooter />
      </div>
    </MotionConfig>
  );
}
