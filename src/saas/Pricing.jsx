// The studio's plans: /tarifs, and the cards the app's billing page reuses.
// Also the top bar, FAQ and footer shared with the landing page.
import React, { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { SAAS_PLANS, PAID_PLANS } from "../../shared/saas-config.js";
import { euro } from "./api.js";
import { Button, Card, Logo, Spinner, GRADIENT, GRADIENT_TEXT } from "./ui.jsx";

const PLAN_FEATURES = {
  starter: (p) => [`Hébergement de ${p.hosted} sites`, "Emails de prospection personnalisés", "Scripts d'appel", "Suivi des prospects", "Un modèle pro par métier"],
  pro: (p) => ["Tout Starter", `Hébergement de ${p.hosted} sites`, "Domaines personnalisés"],
  agence: (p) => ["Tout Pro", `Hébergement de ${p.hosted} sites`, "Support prioritaire"],
};

const perSite = (p) => euro(Math.round((p.price / p.sites) * 100) / 100);

export const Check = ({ className = "" }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={`h-4 w-4 flex-none ${className}`}>
    <path d="M5 10.5l3.2 3.2L15 6.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Three cards Starter / Pro / Agence. With onChoose the buttons call it with the
// plan id; without, they lead to the onboarding with the plan preselected.
export function PricingCards({ current, onChoose, busy }) {
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3 md:gap-5">
        {PAID_PLANS.map((id) => {
          const p = SAAS_PLANS[id];
          const featured = !!p.featured;
          const isCurrent = current === id;
          const isBusy = busy === id || busy === true;
          const label = isCurrent ? "Ton offre actuelle" : `Choisir ${p.name}`;
          const btnClass = "mt-6 w-full";
          const variant = featured ? "accent" : "primary";
          return (
            <div key={id} className={`relative rounded-[22px] ${featured ? "p-px " + GRADIENT : ""}`}>
              <Card className={`flex h-full flex-col p-6 sm:p-7 ${featured ? "shadow-none" : ""}`}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-white">{p.name}</h3>
                  {featured && <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold text-white ${GRADIENT}`}>Le plus choisi</span>}
                  {isCurrent && !featured && <span className="rounded-full bg-white/[0.08] px-2.5 py-1 text-[12px] font-semibold text-white/75">Actuelle</span>}
                </div>
                {p.pitch && <p className="mt-1 text-[13px] leading-5 text-white/50">{p.pitch}</p>}
                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-[40px] font-semibold leading-none tracking-[-0.04em] text-white">{euro(p.price)}</span>
                  <span className="text-[13px] text-white/50">/ mois</span>
                </p>
                <p className={`mt-2 text-[13px] font-semibold ${GRADIENT_TEXT}`}>soit {perSite(p)} par site</p>

                <dl className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-white/[0.035] p-3 text-center">
                  {[[p.sites, "sites / mois"], [p.searches, "recherches / mois"], [p.hosted, "sites hébergés"]].map(([n, l]) => (
                    <div key={l}>
                      <dt className="sr-only">{l}</dt>
                      <dd className="text-[18px] font-semibold tracking-[-0.03em] text-white">{n}</dd>
                      <dd className="text-[12px] leading-4 text-white/50">{l}</dd>
                    </div>
                  ))}
                </dl>

                <ul className="mt-5 flex flex-1 flex-col gap-2.5">
                  {PLAN_FEATURES[id](p).map((f, i) => (
                    <li key={f} className={`flex items-start gap-2.5 text-[14px] leading-5 ${i === 0 && id !== "starter" ? "font-semibold text-white" : "text-white/75"}`}>
                      <Check className="mt-0.5 text-[#C77DFF]" />{f}
                    </li>
                  ))}
                </ul>

                {onChoose ? (
                  <Button type="button" variant={variant} size="lg" className={btnClass} disabled={isCurrent || !!busy} onClick={() => onChoose(id)} aria-label={isCurrent ? `${p.name} : ton offre actuelle` : undefined}>
                    {isBusy && busy !== true ? <Spinner /> : null}{label}
                  </Button>
                ) : (
                  <Button as="a" href={`/onboarding?plan=${id}`} variant={variant} size="lg" className={btnClass}>{label}</Button>
                )}
              </Card>
            </div>
          );
        })}
      </div>
      <p className="mt-5 text-center text-[13px] leading-5 text-white/55">
        <span className="font-semibold text-white/80">Gratuit pour essayer :</span> {SAAS_PLANS.free.searches} recherches et 1 site en aperçu. Sans carte bancaire.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- top bar

const navLinks = (home) => [
  { href: home ? "#fonctionnement" : "/#fonctionnement", label: "Fonctionnalités" },
  { href: home ? "#modeles" : "/#modeles", label: "Modèles" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/prompts", label: "Prompts" },
];

const MenuIcon = ({ open }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
    {open ? <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /> : <path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
  </svg>
);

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
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const links = navLinks(home);
  // Over the sky of the home page, until the page moves: frosted white, dark type.
  const onSky = light && !scrolled && !open;
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 px-3 pt-3 sm:px-5">
        <div className={`mx-auto flex h-[60px] max-w-[1200px] items-center gap-4 rounded-full pl-4 pr-2 backdrop-blur-xl transition-[background-color,box-shadow] duration-300 sm:pl-5 ${onSky ? "bg-white/70 shadow-[0_18px_50px_-24px_rgba(11,21,48,0.45),inset_0_0_0_1px_rgba(255,255,255,0.75)]" : scrolled || open ? "bg-[#0c0c0e]/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09),0_20px_50px_-24px_rgba(0,0,0,0.95)]" : "bg-white/[0.035] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]"}`}>
          <Logo className={`min-h-[40px] flex-none ${onSky ? "[&_img]:invert [&_span]:text-[#0B1530]" : ""}`} />
          <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label="Sections">
            {links.map((l) => (
              <a key={l.href} href={l.href} aria-current={active === l.href ? "page" : undefined} className={`rounded-full px-3 py-2.5 text-[14px] font-medium transition ${onSky ? "text-[#0B1530]/70 hover:text-[#0B1530]" : active === l.href ? "text-white" : "text-white/55 hover:text-white"}`}>{l.label}</a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <a href="/connexion" className={`hidden rounded-full px-3 py-2.5 text-[14px] font-medium transition sm:inline-flex ${onSky ? "text-[#0B1530]/70 hover:text-[#0B1530]" : "text-white/55 hover:text-white"}`}>Connexion</a>
            <span className="hidden sm:block"><Button as="a" href="/onboarding" size="sm" className={`h-10 ${onSky ? "!bg-[#0B1530] !text-white hover:!bg-[#16224a]" : ""}`}>Commencer gratuitement</Button></span>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={open} aria-controls="studio-menu" className={`grid h-10 w-10 place-items-center rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition lg:hidden ${onSky ? "text-[#0B1530] shadow-[inset_0_0_0_1px_rgba(11,21,48,0.18)]" : "text-white/75 hover:text-white"}`}>
              <MenuIcon open={open} />
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav id="studio-menu" aria-label="Menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="mx-auto mt-2 max-w-[1200px] rounded-[22px] bg-[#0c0c0e]/95 p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] backdrop-blur-xl lg:hidden">
              {[...links, { href: "/connexion", label: "Connexion" }].map((l) => (
                <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex min-h-[44px] items-center rounded-xl px-3 text-[15px] font-medium text-white/80 transition hover:bg-white/[0.05] hover:text-white">{l.label}</a>
              ))}
              <Button as="a" href="/onboarding" className="mt-2 w-full">Commencer gratuitement</Button>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
      <div aria-hidden="true" className="h-[84px]" />
    </>
  );
}

// ---------------------------------------------------------------- FAQ

export function Faq({ items, id }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="divide-y divide-white/[0.08] rounded-[22px] bg-[#0c0c0e] px-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:px-4">
      {items.map(([q, a], i) => {
        const isOpen = open === i;
        const pid = `${id || "faq"}-${i}`;
        return (
          <div key={q}>
            <h3>
              <button type="button" aria-expanded={isOpen} aria-controls={pid} onClick={() => setOpen(isOpen ? -1 : i)} className="flex min-h-[56px] w-full items-center justify-between gap-4 px-3 py-4 text-left text-[15px] font-semibold leading-6 text-white transition hover:text-white/85">
                {q}
                <span aria-hidden="true" className={`grid h-7 w-7 flex-none place-items-center rounded-full bg-white/[0.06] text-white/70 transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}>
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div id={pid} role="region" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                  <div className="px-3 pb-5 text-[14px] leading-6 text-white/60">{a}</div>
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

export function StudioFooter() {
  const links = [["/prompts", "Prompts"], ["/tarifs", "Tarifs"], ["/cgv", "CGV"], ["/confidentialite", "Confidentialité"], ["/mentions-legales", "Mentions légales"]];
  return (
    <footer className="border-t border-white/[0.07] px-4 py-10 sm:px-6">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Logo className="min-h-[40px]" />
          <p className="mt-2 text-[13px] text-white/45">Trouve, crée et vends des sites aux commerces près de chez toi.</p>
        </div>
        <nav aria-label="Liens du pied de page" className="flex flex-wrap gap-x-1 gap-y-1">
          {links.map(([href, label]) => (
            <a key={href} href={href} className="inline-flex min-h-[40px] items-center rounded-full px-3 text-[13px] text-white/55 transition hover:text-white">{label}</a>
          ))}
        </nav>
      </div>
      <p className="mx-auto mt-6 max-w-[1200px] text-[12px] text-white/35">© {new Date().getFullYear()} movento.dev</p>
    </footer>
  );
}

// ---------------------------------------------------------------- page

const yesNo = (v) => (v ? <Check className="mx-auto text-[#C77DFF]" /> : <span className="text-white/25">—</span>);

const COMPARE = [
  ["Prix par mois", (p) => euro(p.price)],
  ["Coût par site", (p) => perSite(p)],
  ["Sites créés par mois", (p) => p.sites],
  ["Nouvelles recherches par mois", (p) => p.searches],
  ["Sites en ligne en même temps", (p) => p.hosted],
  ["Modèle pro pour chaque métier", () => yesNo(true)],
  ["Éditeur et lien d'aperçu", () => yesNo(true)],
  ["Emails et scripts d'appel", () => yesNo(true)],
  ["Suivi des prospects", () => yesNo(true)],
  ["Prix de vente estimé", () => yesNo(true)],
  ["Domaines personnalisés", (p) => yesNo(p.domains)],
  ["Support prioritaire", (p) => yesNo(p.priority)],
];

const BILLING_FAQ = [
  ["Comment je suis facturé ?", "Chaque mois, à la date de ta souscription. Pas de frais d'installation, pas d'engagement de durée."],
  ["Je peux arrêter quand je veux ?", "Oui. Tu résilies depuis ton compte. Ton offre reste active jusqu'à la fin de la période déjà payée, puis plus rien n'est prélevé."],
  ["Comment se fait le paiement ?", "Par Mollie, un prestataire de paiement européen. Tes coordonnées bancaires ne passent pas par nos serveurs."],
  ["Les prix sont TTC ?", "Oui, tous les prix sont en euros, toutes taxes comprises. TVA non applicable, article 293 B du CGI."],
  ["Comment se comptent les quotas ?", "Par mois calendaire. Un site compte quand tu le crées. Une recherche compte la première fois que tu lances un métier dans une ville ce mois-ci : la relancer ensuite ne coûte rien."],
  ["Je peux essayer avant de payer ?", `Oui. L'offre gratuite donne ${SAAS_PLANS.free.searches} recherches et 1 site en aperçu, sans carte bancaire.`],
];

export default function Pricing() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-clip bg-black font-sans text-white antialiased">
        <StudioHeader active="/tarifs" />
        <main>
          <section className="relative px-4 pb-14 pt-10 sm:px-6 sm:pt-16">
            <div aria-hidden="true" className="mv-dots pointer-events-none absolute inset-x-0 top-0 h-[360px]" />
            <div aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-0 h-[260px] w-[min(720px,90vw)] -translate-x-1/2 rounded-full opacity-[0.16] blur-[90px] ${GRADIENT}`} />
            <div className="relative mx-auto max-w-[1100px]">
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-[13px] font-semibold text-white/55">Tarifs</p>
                <h1 className="mt-3 text-[clamp(2.1rem,6vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.04em]">
                  Un abonnement. <span className="text-white/40">Des sites à vendre chaque mois.</span>
                </h1>
                <p className="mx-auto mt-4 max-w-lg text-[15px] leading-6 text-white/55">Choisis le rythme qui te va. Sans engagement : tu changes d'avis, tu résilies depuis ton compte.</p>
              </div>
              <div className="mt-10 sm:mt-14"><PricingCards /></div>
            </div>
          </section>

          <section className="px-4 py-14 sm:px-6" aria-labelledby="compare-title">
            <div className="mx-auto max-w-[1100px]">
              <h2 id="compare-title" className="text-[clamp(1.6rem,4vw,2.4rem)] font-semibold leading-[1.05] tracking-[-0.04em]">Compare les offres. <span className="text-white/40">Ligne par ligne.</span></h2>
              <Card className="mt-8 overflow-x-auto">
                <table className="w-full min-w-[340px] border-collapse text-[13px] sm:text-[14px]">
                  <caption className="sr-only">Comparaison des offres Starter, Pro et Agence</caption>
                  <thead>
                    <tr className="border-b border-white/[0.08]">
                      <th scope="col" className="px-3 py-4 text-left font-medium text-white/45 sm:px-6"><span className="sr-only">Critère</span></th>
                      {PAID_PLANS.map((id) => (
                        <th key={id} scope="col" className={`px-2 py-4 text-center text-[14px] font-semibold sm:px-4 sm:text-[15px] ${SAAS_PLANS[id].featured ? GRADIENT_TEXT : "text-white"}`}>{SAAS_PLANS[id].name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE.map(([label, fn]) => (
                      <tr key={label} className="border-b border-white/[0.06] last:border-0">
                        <th scope="row" className="px-3 py-3.5 text-left font-normal leading-5 text-white/65 sm:px-6">{label}</th>
                        {PAID_PLANS.map((id) => (
                          <td key={id} className={`px-2 py-3.5 text-center font-semibold tabular-nums text-white sm:px-4 ${SAAS_PLANS[id].featured ? "bg-white/[0.025]" : ""}`}>{fn(SAAS_PLANS[id])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>
          </section>

          <section className="px-4 py-14 sm:px-6" aria-labelledby="billing-faq">
            <div className="mx-auto grid max-w-[1100px] gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
              <div>
                <h2 id="billing-faq" className="text-[clamp(1.6rem,4vw,2.4rem)] font-semibold leading-[1.05] tracking-[-0.04em]">Facturation. <span className="text-white/40">Sans surprise.</span></h2>
                <p className="mt-3 max-w-sm text-[14px] leading-6 text-white/55">Une autre question ? Écris-nous à <a href="mailto:movento.dev@gmail.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">movento.dev@gmail.com</a>.</p>
              </div>
              <Faq items={BILLING_FAQ} id="billing" />
            </div>
          </section>

          <section className="px-4 pb-20 pt-6 sm:px-6">
            <div className="mx-auto max-w-[1100px] text-center">
              <h2 className="text-[clamp(1.6rem,4vw,2.4rem)] font-semibold leading-[1.05] tracking-[-0.04em]">Commence gratuitement. <span className="text-white/40">Passe à une offre quand tu vends.</span></h2>
              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button as="a" href="/onboarding" variant="accent" size="lg" className="w-full sm:w-auto">Commencer gratuitement</Button>
                <Button as="a" href="/" variant="ghost" size="lg" className="w-full sm:w-auto">Voir comment ça marche</Button>
              </div>
            </div>
          </section>
        </main>
        <StudioFooter />
      </div>
    </MotionConfig>
  );
}
