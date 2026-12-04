// The studio's home page at "/": find businesses without a website, build
// their site in one click, sell it. A sticky sky hero, then a white sheet that
// scrolls over it: the demo video, how it works, the templates, the domain
// band, the questions and the footer.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { SAAS_PLANS, SAAS_TEMPLATES, tradeLabel } from "../../shared/saas-config.js";
import { sampleFor } from "../../shared/templates/_sample.js";
import { StudioHeader, StudioFooter } from "./Pricing.jsx";

const EASE = [0.16, 1, 0.3, 1];
const INK = "text-[#0B1530]";
const H2_BASE = "text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] md:text-[40px] [text-wrap:balance]";
const H2 = `${H2_BASE} text-[#0B1530]`;
const WRAP = "mx-auto w-full max-w-[1112px] px-4 sm:px-6";
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[#2E7CF6] focus-visible:ring-offset-2";

// The sky photo (blue sky packed with white cumulus) of the Sky Tear prompt.
const SKY = (w, q = 85) => `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=${w}&q=${q}`;
const SKY_SRCSET = `${SKY(1280, 80)} 1280w, ${SKY(2400)} 2400w`;

const Reveal = ({ children, delay = 0, className = "", y = 18 }) => (
  <motion.div initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, delay, ease: EASE }} className={className}>
    {children}
  </motion.div>
);

const Arrow = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}><path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Chevron = ({ dir = "down", className = "h-4 w-4" }) => {
  const d = { down: "M4 6l4 4 4-4", left: "M10 3L5 8l5 5", right: "M6 3l5 5-5 5" }[dir];
  return <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}><path d={d} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
};
const Pin = ({ className = "h-4 w-4" }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}><path d="M10 17.5s5.5-4.9 5.5-9.3a5.5 5.5 0 10-11 0c0 4.4 5.5 9.3 5.5 9.3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><circle cx="10" cy="8.2" r="2" stroke="currentColor" strokeWidth="1.6" /></svg>
);
const Tick = ({ className = "h-3 w-3" }) => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}><path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

// A laurel branch, drawn inline (mirrored for the right side).
const Laurel = ({ flip }) => (
  <svg viewBox="0 0 16 34" aria-hidden="true" className="h-[30px] w-[14px] flex-none text-[#0B1530]/75" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M12 32C6 27 3.5 21 3.5 15S6 5 10 2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    {[[9.6, 4.4, -40], [6.6, 9, -20], [4.9, 14.4, 0], [4.9, 20, 18], [6.6, 25.4, 36]].map(([x, y, r]) => (
      <ellipse key={y} cx={x + 2.2} cy={y} rx="2.6" ry="1.25" transform={`rotate(${r} ${x + 2.2} ${y})`} fill="currentColor" />
    ))}
    {[[3.6, 7.6, -70], [1.9, 12.6, -95], [1.6, 18.2, -110], [2.9, 23.4, -125]].map(([x, y, r]) => (
      <ellipse key={y} cx={x} cy={y} rx="2.4" ry="1.15" transform={`rotate(${r} ${x} ${y})`} fill="currentColor" />
    ))}
  </svg>
);

// ---------------------------------------------------------------- hero

function Hero() {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  // As the white sheet comes up, the hero text drifts up and fades a little.
  const y = useTransform(scrollY, [0, 900], [0, reduced ? 0 : -70]);
  const opacity = useTransform(scrollY, [0, 650], [1, reduced ? 1 : 0.2]);
  const up = (delay) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay, ease: EASE } });
  const toDemo = () => document.getElementById("demo")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  return (
    <section aria-labelledby="hero-title" className="sticky top-0 z-0 -mt-[72px] h-[100svh] min-h-[620px] overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 bg-[#8DBBEA]">
        <motion.img
          src={SKY(2400)}
          srcSet={SKY_SRCSET}
          sizes="100vw"
          alt=""
          fetchpriority="high"
          initial={{ scale: 1.12, opacity: 0 }}
          animate={reduced ? { scale: 1.04, opacity: 1 } : { scale: [1.12, 1.04], opacity: 1 }}
          transition={{ scale: { duration: 2.4, ease: EASE }, opacity: { duration: 0.8 } }}
          className="h-full w-full object-cover object-[50%_40%]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(62%_46%_at_50%_44%,rgba(255,255,255,0.55),rgba(255,255,255,0.18)_62%,transparent_85%)]" />
        <div className="absolute inset-x-0 top-0 h-[140px] bg-gradient-to-b from-white/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-b from-transparent to-white/70" />
      </div>

      <motion.div style={{ y, opacity }} className="relative flex h-full flex-col items-center justify-center px-4 pb-[9vh] pt-[72px] text-center sm:px-6">
        <motion.div {...up(0.05)} className="inline-flex items-center gap-2.5">
          <span className="hidden sm:block"><Laurel /></span>
          <p className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-white/45 px-3.5 py-1.5 text-[13px] font-semibold tracking-[-0.01em] text-[#0B1530] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.75),0_6px_18px_-12px_rgba(11,21,48,0.4)] backdrop-blur-md sm:text-[15px]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2E7CF6] shadow-[0_0_0_3px_rgba(46,124,246,0.2)]" />
            270+ designs premium · un nouveau chaque jour
          </p>
          <span className="hidden sm:block"><Laurel flip /></span>
        </motion.div>

        <h1 id="hero-title" className={`mt-6 font-semibold ${INK} [text-wrap:balance]`}>
          <motion.span {...up(0.12)} className="block text-[clamp(2.6rem,5.3vw,4.75rem)] leading-[1.02] tracking-[-0.045em]">Trouve les commerces sans site</motion.span>
          <motion.span {...up(0.2)} className="mt-2 block text-[clamp(2rem,4vw,3.6rem)] leading-[1.08] tracking-[-0.04em] text-[#0B1530]/90">
            Crée et vends leur <span className="bg-[linear-gradient(90deg,#1A62E0,#2E7CF6_50%,#5EA3FF)] bg-clip-text pb-1 text-transparent">site web</span>.
          </motion.span>
        </h1>

        <motion.p {...up(0.28)} className="mx-auto mt-6 max-w-[600px] text-[17px] leading-[1.55] text-[#0B1530]/75 sm:text-[20px] md:max-w-none [text-wrap:balance]">
          Repère-les sur la carte, génère leur site en un clic, envoie-leur l'aperçu.
        </motion.p>

        <motion.div {...up(0.36)} className="mt-10 w-full sm:w-auto">
          <a href="/onboarding" className={`group relative inline-flex h-16 w-full items-center justify-center gap-3 overflow-hidden rounded-full bg-[linear-gradient(180deg,#4D94FF,#2E7CF6)] px-12 text-[18px] font-semibold tracking-[-0.01em] text-white shadow-[0_22px_44px_-18px_rgba(46,124,246,0.9),inset_0_1px_0_rgba(255,255,255,0.35),inset_0_0_0_1px_rgba(255,255,255,0.12)] transition duration-300 hover:bg-[linear-gradient(180deg,#3B86F5,#1F67E0)] hover:shadow-[0_26px_50px_-18px_rgba(31,103,224,0.95),inset_0_1px_0_rgba(255,255,255,0.3)] sm:h-[72px] sm:w-auto sm:px-14 sm:text-[20px] ${FOCUS}`}>
            Trouver mes clients
            <Arrow className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
          </a>
        </motion.div>
      </motion.div>

      <motion.button type="button" onClick={toDemo} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.6 }} className={`absolute bottom-5 left-1/2 inline-flex h-10 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/75 pl-4 pr-3 text-[13px] font-medium text-[#24344F] shadow-[0_6px_18px_-8px_rgba(16,24,40,0.35),inset_0_0_0_1px_rgba(255,255,255,0.8)] backdrop-blur-md transition hover:bg-white ${FOCUS}`}>
        Découvre Movento en action
        <motion.span animate={reduced ? undefined : { y: [0, 2.5, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}><Chevron className="h-3.5 w-3.5" /></motion.span>
      </motion.button>
    </section>
  );
}

// ---------------------------------------------------------------- demo

const RoundCtl = ({ label, onClick, children }) => (
  <button type="button" onClick={onClick} aria-label={label} className={`grid h-11 w-11 place-items-center rounded-full bg-[#0B1530]/55 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35),0_8px_20px_-8px_rgba(11,21,48,0.55)] backdrop-blur-md transition hover:bg-[#0B1530]/70 ${FOCUS}`}>
    {children}
  </button>
);

// A looping, scripted film of the app, drawn live: the map of a town with its
// shops dropping in as pins, one shop's card, then its site writing itself
// and the preview going out. Everything here is a fictional example.
const LOOP = 130; // tenths of a second
const PINS = [[17, 40, 1], [26, 66, 0], [35, 31, 0], [44, 74, 1], [51, 47, 1], [60, 27, 0], [69, 62, 1], [78, 37, 0], [86, 70, 1], [31, 52, 1], [57, 82, 0], [91, 46, 1]];
const SELECTED = 4;

const MapArt = () => (
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-0 h-full w-full">
    <rect width="1600" height="900" fill="#EEF2F7" />
    {[[110, 520, 270, 210], [1170, 110, 250, 190], [690, 640, 230, 170], [1380, 600, 200, 220]].map(([x, y, w, h]) => <rect key={x} x={x} y={y} width={w} height={h} rx="28" fill="#DDEFD9" />)}
    <path d="M-60 300C300 390 520 210 820 330S1300 530 1660 430" fill="none" stroke="#CFE1F7" strokeWidth="74" strokeLinecap="round" />
    <g stroke="#E1E6EE" strokeWidth="30" strokeLinecap="round" fill="none">
      <path d="M0 180H1600M0 470H1600M0 770H1600M260 0V900M620 0V900M980 0V900M1340 0V900M-40 880L900 100" />
    </g>
    <g stroke="#fff" strokeWidth="22" strokeLinecap="round" fill="none">
      <path d="M0 180H1600M0 470H1600M0 770H1600M260 0V900M620 0V900M980 0V900M1340 0V900M-40 880L900 100" />
    </g>
    <g stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" opacity="0.95">
      <path d="M0 330H1600M0 620H1600M440 0V900M800 0V900M1160 0V900M1480 0V900" />
    </g>
  </svg>
);

const MapPin = ({ red }) => (
  <svg viewBox="0 0 24 32" aria-hidden="true" className="h-7 w-[21px] drop-shadow-[0_4px_6px_rgba(11,21,48,0.3)] @2xl:h-9 @2xl:w-[27px]">
    <path d="M12 31s10-9.6 10-18A10 10 0 002 13c0 8.4 10 18 10 18z" fill={red ? "#E5484D" : "#2E7CF6"} stroke="#fff" strokeWidth="2" />
    <circle cx="12" cy="12.5" r="3.6" fill="#fff" />
  </svg>
);

function DemoScene({ k }) {
  const at = (s) => k >= s * 10;
  const fade = (on, y = 10) => ({ initial: false, animate: { opacity: on ? 1 : 0, y: on ? 0 : y }, transition: { duration: 0.5, ease: EASE } });
  // Where the pointer is, and when it clicks (desktop sizes only).
  const cursor = k < 50 ? null : k < 62 ? { left: "81%", top: "51%", click: k >= 58 && k < 61 } : k >= 90 && k < 102 ? { left: "60%", top: "84%", click: k >= 97 && k < 100 } : null;
  return (
    <motion.div initial={false} animate={{ opacity: k >= 124 ? 0 : 1 }} transition={{ duration: 0.5 }} className="absolute inset-0">
      {/* The map, a little blurred under the opening title. */}
      <motion.div initial={false} animate={{ filter: at(1.8) ? "blur(0px)" : "blur(6px)", scale: at(1.8) ? 1 : 1.06 }} transition={{ duration: 0.9, ease: EASE }} className="absolute inset-0">
        <MapArt />
        {PINS.map(([x, y, red], i) => {
          const on = at(2 + i * 0.15);
          const sel = i === SELECTED && at(3.9);
          return (
            <div key={i} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
              {sel && <span className="absolute left-0 top-0 h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-[#E5484D]/25" />}
              <motion.div initial={false} animate={{ opacity: on ? 1 : 0, y: on ? 0 : -22, scale: sel ? 1.3 : 1 }} transition={{ type: "spring", stiffness: 420, damping: 22 }} className="-translate-x-1/2 -translate-y-full" style={{ transformOrigin: "50% 100%" }}>
                <MapPin red={red} />
              </motion.div>
            </div>
          );
        })}
      </motion.div>

      {/* The app's bar. */}
      <div className="absolute inset-x-0 top-0 flex h-11 items-center gap-2.5 border-b border-[#0B1530]/[0.06] bg-white/90 px-3 backdrop-blur-md @2xl:h-14 @2xl:gap-3 @2xl:px-5">
        <span className="grid h-6 w-6 flex-none place-items-center rounded-[7px] bg-[#0B1530] @2xl:h-7 @2xl:w-7">
          <svg viewBox="0 0 32 32" className="h-4 w-4" aria-hidden="true"><path d="M8 22.5c1.2-4.6 2.4-8.6 4.1-11.2.9-1.4 2.2-1.3 3 .2l1.9 3.6c.7 1.3 1.6 1.3 2.3 0l1-1.8c.9-1.6 2.5-1.4 3 .5.6 2.4.8 5.3.7 8.7" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
        <span className="hidden text-[14px] font-semibold tracking-[-0.01em] text-[#0B1530] @2xl:block">Explorateur</span>
        <span className="inline-flex h-8 min-w-0 items-center gap-1.5 rounded-full bg-[#0B1530]/[0.05] px-3 text-[12px] font-medium text-[#0B1530] @2xl:ml-4 @2xl:h-9 @2xl:text-[13px]">
          <Pin className="h-3.5 w-3.5 flex-none text-[#2E7CF6]" /><span className="truncate">Nantes · Boulangerie</span>
        </span>
        <span className="ml-auto hidden items-center gap-3 text-[13px] text-[#0B1530]/65 @2xl:flex">
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#E5484D]" />Sans site</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#2E7CF6]" />Avec site</span>
        </span>
      </div>

      {/* The shop's card. */}
      <motion.div {...fade(at(4.1), 16)} className="absolute right-3 top-14 w-[60%] max-w-[300px] rounded-[16px] bg-white p-3 shadow-[0_24px_50px_-20px_rgba(11,21,48,0.45),0_0_0_1px_rgba(11,21,48,0.05)] @2xl:right-6 @2xl:top-[84px] @2xl:w-[300px] @2xl:p-5">
        <p className="truncate text-[14px] font-semibold tracking-[-0.02em] text-[#0B1530] @2xl:text-[18px]">Fournil des Halles</p>
        <p className="mt-0.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#C2364A] @2xl:text-[13px]"><span className="h-1.5 w-1.5 rounded-full bg-[#E5484D]" />Pas de site web</p>
        <p className="mt-3 hidden items-center gap-2 border-t border-[#0B1530]/[0.07] pt-3 text-[13px] text-[#0B1530]/65 @2xl:flex"><Pin className="h-4 w-4 text-[#0B1530]/40" />8 rue des Halles, Nantes</p>
        <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#0B1530]/50 @2xl:mt-3">Prix estimé</p>
        <p className="text-[18px] font-semibold tracking-[-0.03em] text-[#0B1530] @2xl:text-[26px]">700 – 1 450 €</p>
        <motion.div initial={false} animate={{ scale: cursor?.click && k < 62 ? 0.95 : 1 }} className="mt-2 flex h-8 items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#4D94FF,#2E7CF6)] text-[12px] font-semibold text-white shadow-[0_10px_20px_-10px_rgba(46,124,246,0.9)] @2xl:mt-4 @2xl:h-10 @2xl:text-[14px]">Créer son site</motion.div>
      </motion.div>

      {/* The site, writing itself. */}
      <motion.div initial={false} animate={{ opacity: at(6.3) ? 1 : 0, scale: at(6.3) ? 1 : 0.94, y: at(6.3) ? 0 : 14 }} transition={{ duration: 0.6, ease: EASE }} className="absolute inset-x-[4%] bottom-[16%] top-[17%] flex flex-col overflow-hidden rounded-[12px] bg-white shadow-[0_40px_80px_-30px_rgba(11,21,48,0.6),0_0_0_1px_rgba(11,21,48,0.06)] @2xl:inset-x-[9%] @2xl:bottom-[7%] @2xl:top-[15%]">
        <div className="flex h-7 flex-none items-center gap-1.5 border-b border-[#0B1530]/[0.06] bg-[#F5F7FB] px-3 @2xl:h-9">
          <span className="h-2 w-2 rounded-full bg-[#FF5F57]" /><span className="h-2 w-2 rounded-full bg-[#FEBC2E]" /><span className="h-2 w-2 rounded-full bg-[#28C840]" />
          <span className="mx-auto truncate rounded-full bg-white px-3 py-0.5 text-[12px] text-[#0B1530]/55 shadow-[inset_0_0_0_1px_rgba(11,21,48,0.06)]">movento.dev/s/fournil-des-halles</span>
        </div>
        <div className="relative flex-1 overflow-hidden bg-[#EEF1F6]">
          <div className="absolute inset-0 space-y-3 p-5">
            <div className="h-3 w-1/4 rounded-full bg-[#0B1530]/[0.08]" />
            <div className="h-8 w-2/3 rounded-md bg-[#0B1530]/[0.08]" />
            <div className="h-8 w-1/2 rounded-md bg-[#0B1530]/[0.08]" />
          </div>
          <motion.div {...fade(at(6.6), 0)} className="absolute inset-0 bg-[radial-gradient(120%_100%_at_85%_0%,#B4672C,#5A2E14_55%,#26150B)]">
            <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,230,200,0.35)_1px,transparent_1.4px)] [background-size:16px_16px]" />
          </motion.div>
          <motion.div {...fade(at(8.0), 0)} aria-hidden="true" className="absolute bottom-0 right-[7%] hidden h-[78%] w-[30%] rounded-t-full bg-[linear-gradient(180deg,#F4C27F,#C9752F_60%,#7A3A14)] shadow-[0_0_80px_-10px_rgba(244,194,127,0.6)] @2xl:block">
            <div className="absolute inset-x-[18%] bottom-[14%] top-[30%] rounded-t-full border border-[#FFF1DD]/40" />
          </motion.div>
          <motion.div {...fade(at(7.0), -6)} className="absolute inset-x-0 top-0 flex items-center justify-between px-4 py-3 @2xl:px-8 @2xl:py-5">
            <span className="font-serif text-[14px] italic text-[#FBE9D4] @2xl:text-[19px]">Fournil des Halles</span>
            <span className="hidden gap-6 text-[13px] text-[#FBE9D4]/80 @2xl:flex"><span>La boutique</span><span>Nos pains</span><span>Horaires</span></span>
            <span className="rounded-full bg-[#FBE9D4] px-3 py-1 text-[12px] font-semibold text-[#5A2E14] @2xl:text-[13px]">Commander</span>
          </motion.div>
          <motion.p {...fade(at(7.4))} className="absolute left-4 top-[30%] max-w-[62%] font-serif text-[22px] leading-[1.02] text-[#FFF4E6] @2xl:left-8 @2xl:text-[52px]">Pain au levain,<br /><em className="text-[#F0B36B]">viennoiseries maison.</em></motion.p>
          <motion.div {...fade(at(7.8))} className="absolute bottom-[14%] left-4 hidden gap-2 @xs:flex @2xl:left-8 @2xl:bottom-[16%] @2xl:gap-3">
            <span className="rounded-full bg-[#F0B36B] px-3 py-1 text-[12px] font-semibold text-[#3B1E0C] @2xl:px-4 @2xl:py-2 @2xl:text-[14px]">Voir la carte</span>
            <span className="rounded-full px-3 py-1 text-[12px] font-medium text-[#FBE9D4] shadow-[inset_0_0_0_1px_rgba(251,233,212,0.5)] @2xl:px-4 @2xl:py-2 @2xl:text-[14px]">Nous trouver</span>
          </motion.div>
          <motion.span key={at(8.4) ? "ready" : "gen"} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} className={`absolute right-3 top-12 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold shadow-[0_6px_16px_-8px_rgba(0,0,0,0.5)] @2xl:right-6 @2xl:top-20 @2xl:text-[13px] ${at(8.4) ? "bg-white text-[#15803D]" : "bg-white/90 text-[#0B1530]/70"}`}>
            {at(8.4) ? <><Tick className="h-3 w-3" />Site prêt</> : <><span className="h-2.5 w-2.5 animate-spin rounded-full border-[1.5px] border-[#2E7CF6] border-t-transparent" />Création du site…</>}
          </motion.span>
        </div>
      </motion.div>

      {/* Sending the preview. */}
      <div className="absolute bottom-3 left-3 flex @2xl:inset-x-0 @2xl:bottom-[10%] @2xl:justify-center">
        <motion.div {...fade(at(8.8), 12)} className="flex items-center gap-3 rounded-full bg-white p-1 shadow-[0_20px_40px_-16px_rgba(11,21,48,0.55)] @2xl:p-1.5 @2xl:pl-5">
          <span className="hidden text-[14px] text-[#0B1530]/70 @2xl:block">Aperçu prêt pour <span className="font-semibold text-[#0B1530]">Fournil des Halles</span></span>
          <motion.span initial={false} animate={{ scale: cursor?.click && k > 90 ? 0.94 : 1 }} className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors duration-300 @2xl:h-10 @2xl:px-5 @2xl:text-[14px] ${at(10) ? "bg-[#ECFDF3] text-[#15803D]" : "bg-[linear-gradient(180deg,#4D94FF,#2E7CF6)] text-white"}`}>
            {at(10) ? <><Tick className="h-3 w-3" />Aperçu envoyé</> : <>
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden="true"><path d="M17.5 2.5L9 11M17.5 2.5L12 17.5 9 11 2.5 8l15-5.5z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
              Envoyer l'aperçu</>}
          </motion.span>
        </motion.div>
      </div>

      {/* The pointer. */}
      <motion.svg viewBox="0 0 24 24" aria-hidden="true" initial={false} animate={cursor ? { left: cursor.left, top: cursor.top, opacity: 1, scale: cursor.click ? 0.82 : 1 } : { opacity: 0 }} transition={{ duration: 0.8, ease: EASE, scale: { duration: 0.15 } }} style={{ left: "62%", top: "92%" }} className="pointer-events-none absolute z-20 hidden h-7 w-7 drop-shadow-[0_3px_6px_rgba(11,21,48,0.35)] @2xl:block">
        <path d="M5 3l14 7.5-6.2 1.6L9.6 18 5 3z" fill="#fff" stroke="#0B1530" strokeWidth="1.5" strokeLinejoin="round" />
      </motion.svg>

      {/* The opening title. */}
      <motion.div initial={false} animate={{ opacity: at(1.8) ? 0 : 1 }} transition={{ duration: 0.7 }} className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-[#0B1530]/30">
        <p className="flex items-center justify-center gap-[0.9em] px-4 text-center text-[12px] font-medium uppercase tracking-[0.42em] text-white [text-shadow:0_2px_18px_rgba(8,18,40,0.55)] @2xl:text-[26px]">
          <span className="hidden h-1.5 w-1.5 flex-none rounded-full bg-white/90 @2xl:block" />
          <span className="-mr-[0.42em] max-w-[260px] leading-[1.9] [text-wrap:balance] @2xl:max-w-none">Crée et vends des sites premium</span>
          <span className="hidden h-1.5 w-1.5 flex-none rounded-full bg-white/90 @2xl:block" />
        </p>
      </motion.div>
    </motion.div>
  );
}

function Demo() {
  const reduced = useReducedMotion();
  const frameRef = useRef(null);
  const inView = useInView(frameRef, { amount: 0.3 });
  const [choice, setChoice] = useState(null); // play or pause, once the visitor chose
  const stopped = choice === null ? !!reduced : choice === "pause";
  // Time in tenths of a second; with reduced motion it rests on a finished frame.
  const [k, setK] = useState(reduced ? 105 : 0);
  useEffect(() => {
    if (!inView || stopped) return undefined;
    const id = setInterval(() => setK((v) => (v + 1) % LOOP), 100);
    return () => clearInterval(id);
  }, [inView, stopped]);
  return (
    <section id="demo" aria-labelledby="demo-title" className="scroll-mt-[72px] pb-20 pt-16 md:pb-28 md:pt-20">
      <div className={WRAP}>
        <Reveal><h2 id="demo-title" className={`${H2} text-center`}>Voici ce que tes clients vont recevoir</h2></Reveal>
        <Reveal delay={0.08} y={28} className="mt-8 md:mt-10">
          <div ref={frameRef} className="relative isolate rounded-[20px] bg-white p-1.5 shadow-[0_2px_6px_rgba(16,24,40,0.06),0_40px_80px_-36px_rgba(16,24,40,0.5),0_0_0_1px_rgba(11,21,48,0.07)] sm:rounded-[24px] sm:p-2.5">
            <div className="@container relative aspect-[5/6] overflow-hidden rounded-[14px] bg-[#EEF2F7] sm:aspect-video">
              <p className="sr-only">Démonstration animée : la carte de Nantes avec ses boulangeries, la fiche d'un commerce sans site, puis son site qui se crée et l'aperçu envoyé au gérant. Commerce fictif.</p>
              <div aria-hidden="true" className="absolute inset-0"><DemoScene k={k} /></div>
              <span className="absolute bottom-3 left-3 z-40 hidden rounded-full bg-white/80 px-2.5 py-1 text-[12px] font-medium text-[#0B1530]/70 backdrop-blur-md sm:bottom-5 sm:left-5 @2xl:block">Exemple</span>
              <div className="absolute bottom-3 right-3 z-40 flex gap-2 sm:bottom-5 sm:right-5">
                <RoundCtl label={stopped ? "Lire la démo" : "Mettre la démo en pause"} onClick={() => setChoice(stopped ? "play" : "pause")}>
                  {stopped
                    ? <svg viewBox="0 0 16 16" className="ml-0.5 h-4 w-4" aria-hidden="true"><path d="M5 3.2v9.6a.6.6 0 00.9.5l7.6-4.8a.6.6 0 000-1L5.9 2.7a.6.6 0 00-.9.5z" fill="currentColor" /></svg>
                    : <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true"><rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /><rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor" /></svg>}
                </RoundCtl>
                <RoundCtl label="Revoir depuis le début" onClick={() => { setK(0); setChoice("play"); }}>
                  <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" aria-hidden="true"><path d="M4.5 10a5.5 5.5 0 105.5-5.5H6.5m0 0L9 2M6.5 4.5L9 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </RoundCtl>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- how it works

const STEP_MS = 4200;

// Phases of a small scripted animation: phase i+1 starts at times[i] ms after
// mount. With reduced motion, it rests on the last phase.
function usePhases(times) {
  const reduced = useReducedMotion();
  const [p, setP] = useState(reduced ? times.length : 0);
  useEffect(() => {
    if (reduced) { setP(times.length); return undefined; }
    const ids = times.map((t, i) => setTimeout(() => setP(i + 1), t));
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);
  return p;
}

function useTyped(text, start, ms = 95) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(reduced ? text.length : 0);
  useEffect(() => {
    if (reduced || !start) return undefined;
    const id = setInterval(() => setN((k) => (k >= text.length ? k : k + 1)), ms);
    return () => clearInterval(id);
  }, [reduced, start, text, ms]);
  return text.slice(0, reduced ? text.length : n);
}

const GLASS = "bg-white/50 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.8),0_10px_30px_-16px_rgba(16,24,40,0.4)] backdrop-blur-md";
const SHOWN = (on, y = 10) => ({ initial: false, animate: { opacity: on ? 1 : 0, y: on ? 0 : y }, transition: { duration: 0.45, ease: EASE } });

// The pointer that moves to a button and clicks it.
const Cursor = ({ at, click, from = { x: -120, y: 70 } }) => (
  <motion.svg viewBox="0 0 24 24" aria-hidden="true" initial={false} animate={{ x: at ? 0 : from.x, y: at ? 0 : from.y, opacity: at ? 1 : 0, scale: click ? 0.86 : 1 }} transition={{ duration: at && !click ? 0.9 : 0.18, ease: EASE }} className="pointer-events-none absolute z-10 h-6 w-6 drop-shadow-[0_3px_6px_rgba(11,21,48,0.35)]">
    <path d="M5 3l14 7.5-6.2 1.6L9.6 18 5 3z" fill="#fff" stroke="#0B1530" strokeWidth="1.5" strokeLinejoin="round" />
  </motion.svg>
);

function MockZone() {
  const p = usePhases([250, 1350, 1700, 2600, 2850]);
  const city = useTyped("Nantes", p >= 1);
  return (
    <div className="absolute inset-0 flex flex-col items-center px-[6%] pt-[10%] @md:pt-[11%]">
      <p className="text-center text-[22px] font-semibold leading-[1.15] tracking-[-0.035em] text-[#0B1530] @md:text-[29px]">Où cherches-tu<br />tes prochains clients ?</p>
      <div className={`mt-4 inline-flex rounded-full p-1 ${GLASS}`}>
        <span className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#0B1530] shadow-[0_2px_8px_-3px_rgba(16,24,40,0.3)]">Par ville</span>
        <span className="px-3.5 py-1.5 text-[13px] font-medium text-[#0B1530]/60">Par métier</span>
      </div>
      <div className={`relative mt-4 w-full max-w-[420px] rounded-[22px] p-2 ${GLASS}`}>
        <div className="rounded-[16px] bg-white px-4 shadow-[0_2px_10px_-4px_rgba(16,24,40,0.15)]">
          <div className="flex h-[52px] items-center gap-3 border-b border-[#0B1530]/[0.07] @md:h-[62px]">
            <Pin className="h-[18px] w-[18px] flex-none text-[#2E7CF6]" />
            <span className="min-w-0 flex-1 truncate text-[16px] text-[#0B1530] @md:text-[19px]">
              {city || <span className="text-[#0B1530]/40">Ville</span>}
              {p < 2 && <span className="ml-px inline-block h-[1.05em] w-[1.5px] translate-y-[0.15em] animate-pulse bg-[#2E7CF6]" />}
            </span>
            <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-[#2E7CF6]/10 text-[#2E7CF6]">
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="4.5" stroke="currentColor" strokeWidth="1.6" /><path d="M10 2v3m0 10v3M2 10h3m10 0h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </span>
          </div>
          <div className="flex h-[54px] items-center gap-3 @md:h-[64px]">
            <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] flex-none text-[#0B1530]/40" fill="none" aria-hidden="true"><rect x="2.5" y="6" width="15" height="10.5" rx="2" stroke="currentColor" strokeWidth="1.5" /><path d="M7 6V4.5A1.5 1.5 0 018.5 3h3A1.5 1.5 0 0113 4.5V6" stroke="currentColor" strokeWidth="1.5" /></svg>
            <span className={`min-w-0 flex-1 truncate text-[16px] transition-colors duration-300 @md:text-[19px] ${p >= 2 ? "text-[#0B1530]" : "text-[#0B1530]/40"}`}>{p >= 2 ? "Boulangerie" : "Tous les métiers"}</span>
            <Chevron className="h-4 w-4 flex-none text-[#0B1530]/35" />
            <span className="relative flex-none">
              <motion.span initial={false} animate={{ scale: p === 4 ? 0.86 : 1 }} transition={{ duration: 0.15 }} className="grid h-11 w-11 place-items-center rounded-full bg-[linear-gradient(180deg,#4D94FF,#2E7CF6)] text-white shadow-[0_10px_20px_-8px_rgba(46,124,246,0.9)]">
                <Arrow className="h-[18px] w-[18px] -rotate-45" />
              </motion.span>
              <span className="absolute left-[22px] top-[20px]"><Cursor at={p >= 3} click={p === 4} /></span>
            </span>
          </div>
        </div>
      </div>
      <motion.div {...SHOWN(p >= 5)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/85 py-1.5 pl-1.5 pr-3.5 text-[13px] font-medium text-[#0B1530] shadow-[0_10px_24px_-12px_rgba(16,24,40,0.45)] backdrop-blur-md @md:text-[14px]">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#22C55E] text-white"><Tick /></span>
        Recherche lancée sur Nantes
      </motion.div>
    </div>
  );
}

const SHOPS = [
  { name: "Fournil des Halles", street: "rue des Halles", tone: "from-[#F5C27A] to-[#C9792F]" },
  { name: "Maison Perrin", street: "place du Bouffay", tone: "from-[#F3A8A0] to-[#C8584E]" },
  { name: "L'Épi de la Gare", street: "bd de Stalingrad", tone: "from-[#E9D38A] to-[#B48A2A]" },
];

function MockSpot() {
  const p = usePhases([250, 700, 1000, 1450, 1750, 2200]);
  return (
    <div className="absolute inset-0 flex flex-col items-center px-[6%] pt-[11%] @md:pt-[13%]">
      <div className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-medium text-[#0B1530] @md:text-[14px] ${GLASS}`}>
        <Pin className="h-4 w-4 text-[#2E7CF6]" />Nantes
        <span aria-hidden="true" className="h-3.5 w-px bg-[#0B1530]/15" />
        <span className="h-2 w-2 rounded-full bg-[#2E7CF6]" />Boulangerie
      </div>
      <div className="mt-5 flex w-full max-w-[420px] flex-col gap-2.5 @md:mt-7 @md:gap-3">
        {SHOPS.map((s, i) => (
          <motion.div key={s.name} {...SHOWN(p >= i * 2 + 1, 16)} className="flex items-center gap-3 rounded-[16px] bg-white/95 p-2.5 pr-3 shadow-[0_14px_30px_-18px_rgba(16,24,40,0.5),0_0_0_1px_rgba(255,255,255,0.9)] @md:p-3">
            <span className={`grid h-10 w-10 flex-none place-items-center rounded-[12px] bg-gradient-to-br text-[15px] font-semibold text-white ${s.tone} @md:h-11 @md:w-11`}>{s.name.replace(/^(L'|Maison )/, "")[0]}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold tracking-[-0.01em] text-[#0B1530] @md:text-[15px]">{s.name}</span>
              <span className="block truncate text-[12px] text-[#0B1530]/55 @md:text-[13px]">{s.street}, Nantes</span>
            </span>
            <motion.span initial={false} animate={{ opacity: p >= i * 2 + 2 ? 1 : 0, scale: p >= i * 2 + 2 ? 1 : 0.7 }} transition={{ duration: 0.35, ease: EASE }} className="inline-flex flex-none items-center gap-1.5 rounded-full bg-[#FDECEE] px-2.5 py-1 text-[12px] font-semibold text-[#C2364A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E5484D]" />Pas de site
            </motion.span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function MockCard() {
  const p = usePhases([150, 900, 1600, 2400]);
  return (
    <div className="absolute inset-0 grid place-items-center px-[6%]">
      <motion.div {...SHOWN(p >= 1, 22)} className="relative w-full max-w-[380px] rounded-[22px] bg-white/95 p-5 shadow-[0_34px_70px_-28px_rgba(16,24,40,0.55),0_0_0_1px_rgba(255,255,255,0.9)] backdrop-blur @md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[19px] font-semibold tracking-[-0.025em] text-[#0B1530] @md:text-[21px]">Fournil des Halles</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#0B1530]/60">
              Boulangerie, pâtisserie
              <span className="inline-flex items-center gap-1.5 font-medium text-[#C2364A]"><span className="h-1.5 w-1.5 rounded-full bg-[#E5484D]" />Pas de site web</span>
            </p>
          </div>
          <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[#2E7CF6]/10 text-[#2E7CF6]"><Pin className="h-5 w-5" /></span>
        </div>
        <div className="mt-4 space-y-2 border-t border-[#0B1530]/[0.07] pt-4 text-[13px] text-[#0B1530]/70 @md:text-[14px]">
          <p className="flex items-center gap-2.5"><Pin className="h-4 w-4 flex-none text-[#0B1530]/40" />8 rue des Halles, Nantes</p>
          <p className="flex items-center gap-2.5">
            <svg viewBox="0 0 20 20" className="h-4 w-4 flex-none text-[#0B1530]/40" fill="none" aria-hidden="true"><path d="M5 3h2.5l1.3 3.5-1.8 1.2a9 9 0 004.3 4.3l1.2-1.8L16 11.5V14a2 2 0 01-2 2A11 11 0 013 5a2 2 0 012-2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
            02 40 •• •• ••
          </p>
        </div>
        <div className="mt-4 border-t border-[#0B1530]/[0.07] pt-4">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0B1530]/50">Prix de vente estimé</p>
          <motion.p {...SHOWN(p >= 2, 8)} className="mt-1 flex items-baseline gap-1.5 text-[28px] font-semibold tracking-[-0.04em] text-[#0B1530] @md:text-[32px]">
            700 <span className="text-[#0B1530]/30">–</span> 1 450 <span className="text-[18px] text-[#0B1530]/45">€</span>
          </motion.p>
        </div>
        <motion.div initial={false} animate={{ boxShadow: p >= 3 ? "0 16px 30px -12px rgba(46,124,246,0.85)" : "0 6px 14px -10px rgba(46,124,246,0.6)" }} className="mt-4 flex h-11 items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#4D94FF,#2E7CF6)] text-[14px] font-semibold text-white">
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M10 2.5l1.6 4.1 4.4.3-3.4 2.8 1.1 4.3L10 11.6 6.3 14l1.1-4.3L4 6.9l4.4-.3L10 2.5z" fill="currentColor" /></svg>
          Créer son site
        </motion.div>
      </motion.div>
    </div>
  );
}

function MockSite() {
  const p = usePhases([350, 800, 1250, 1700, 2350, 2650]);
  const on = (n) => ({ initial: false, animate: { opacity: p >= n ? 1 : 0, y: p >= n ? 0 : 6 }, transition: { duration: 0.45, ease: EASE } });
  return (
    <div className="absolute inset-0 flex flex-col items-center px-[6%] pt-[11%] @md:pt-[12%]">
      <div className="w-full max-w-[430px] overflow-hidden rounded-[14px] bg-white shadow-[0_30px_60px_-26px_rgba(16,24,40,0.6),0_0_0_1px_rgba(255,255,255,0.9)]">
        <div className="flex h-8 items-center gap-1.5 border-b border-[#0B1530]/[0.06] bg-[#F5F7FB] px-3">
          <span className="h-2 w-2 rounded-full bg-[#FF5F57]" /><span className="h-2 w-2 rounded-full bg-[#FEBC2E]" /><span className="h-2 w-2 rounded-full bg-[#28C840]" />
          <span className="mx-auto truncate rounded-full bg-white px-3 py-0.5 text-[12px] text-[#0B1530]/55 shadow-[inset_0_0_0_1px_rgba(11,21,48,0.06)]">movento.dev/s/fournil-des-halles</span>
        </div>
        <div className="relative aspect-[16/11] overflow-hidden bg-[#EEF1F6] @md:aspect-[16/10]">
          {/* The skeleton while the site is written… */}
          <div className="absolute inset-0 space-y-2.5 p-4">
            <div className="h-3 w-1/3 rounded-full bg-[#0B1530]/[0.08]" />
            <div className="h-6 w-3/4 rounded-md bg-[#0B1530]/[0.08]" />
            <div className="h-6 w-1/2 rounded-md bg-[#0B1530]/[0.08]" />
            <div className="h-7 w-24 rounded-full bg-[#0B1530]/[0.08]" />
          </div>
          {/* …then the site itself, block after block. */}
          <motion.div {...on(1)} className="absolute inset-0 bg-[radial-gradient(120%_90%_at_80%_10%,#B4672C,#5A2E14_55%,#26150B)]">
            <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,230,200,0.35)_1px,transparent_1.4px)] [background-size:14px_14px]" />
          </motion.div>
          <motion.div {...on(2)} className="absolute inset-x-0 top-0 flex items-center justify-between px-4 py-3">
            <span className="font-serif text-[13px] italic text-[#FBE9D4]">Fournil des Halles</span>
            <span className="rounded-full bg-[#FBE9D4] px-2.5 py-0.5 text-[12px] font-semibold text-[#5A2E14]">Commander</span>
          </motion.div>
          <motion.p {...on(3)} className="absolute bottom-[34%] left-4 right-4 font-serif text-[22px] leading-[1.05] text-[#FFF4E6] @md:text-[27px]">Pain au levain,<br /><em>viennoiseries maison.</em></motion.p>
          <motion.div {...on(4)} className="absolute bottom-[12%] left-4 flex gap-2">
            <span className="rounded-full bg-[#F0B36B] px-3 py-1 text-[12px] font-semibold text-[#3B1E0C]">Voir la carte</span>
            <span className="rounded-full px-3 py-1 text-[12px] font-medium text-[#FBE9D4] shadow-[inset_0_0_0_1px_rgba(251,233,212,0.5)]">Nous trouver</span>
          </motion.div>
          <motion.span key={p >= 4 ? "ready" : "gen"} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} className={`absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold shadow-[0_6px_16px_-8px_rgba(0,0,0,0.5)] ${p >= 4 ? "bg-white text-[#15803D]" : "bg-white/90 text-[#0B1530]/70"}`}>
            {p >= 4 ? <><Tick className="h-3 w-3" />Site prêt</> : <><span className="h-2.5 w-2.5 animate-spin rounded-full border-[1.5px] border-[#2E7CF6] border-t-transparent" />Création…</>}
          </motion.span>
        </div>
      </div>
      <div className="relative mt-4 @md:mt-6">
        <motion.span initial={false} animate={{ scale: p === 5 ? 0.94 : 1 }} transition={{ duration: 0.15 }} className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-colors duration-300 ${p >= 6 ? "bg-white text-[#15803D] shadow-[0_12px_26px_-14px_rgba(16,24,40,0.5)]" : "bg-[linear-gradient(180deg,#4D94FF,#2E7CF6)] text-white shadow-[0_14px_28px_-12px_rgba(46,124,246,0.9)]"}`}>
          {p >= 6 ? <><span className="grid h-5 w-5 place-items-center rounded-full bg-[#22C55E] text-white"><Tick className="h-3 w-3" /></span>Aperçu envoyé</> : <>
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M17.5 2.5L9 11M17.5 2.5L12 17.5 9 11 2.5 8l15-5.5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            Envoyer l'aperçu</>}
        </motion.span>
        <span className="absolute left-[70%] top-[55%]"><Cursor at={p >= 4 && p < 6} click={p === 5} from={{ x: 90, y: -60 }} /></span>
      </div>
    </div>
  );
}

const STEPS = [
  { title: "Choisis ta zone", text: "Une ville, un métier : la recherche couvre toute la France, de la grande ville au bourg.", Mock: MockZone, alt: "Exemple : on choisit Nantes et le métier boulangerie, puis on lance la recherche." },
  { title: "Repère les commerces sans site", text: "La liste te montre d'un coup d'œil qui n'a pas encore de site, ou seulement une page sur les réseaux.", Mock: MockSpot, alt: "Exemple : trois boulangeries fictives de Nantes, chacune marquée « Pas de site »." },
  { title: "Découvre leur fiche", text: "Adresse, téléphone et un prix de vente estimé selon le métier, pour préparer ta proposition.", Mock: MockCard, alt: "Exemple : la fiche d'une boulangerie fictive, avec son adresse et un prix de vente estimé de 700 à 1 450 €." },
  { title: "Crée leur site et propose-le", text: "Le site se remplit avec les infos du commerce. Tu envoies l'aperçu, le gérant voit son futur site.", Mock: MockSite, alt: "Exemple : le site de la boulangerie se crée, puis on envoie l'aperçu au gérant." },
];

function HowItWorks() {
  const reduced = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.35 });
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const running = inView && !reduced;
  const select = (i) => { setActive(i); setCycle((c) => c + 1); };
  const next = () => select((active + 1) % STEPS.length);
  const { Mock } = STEPS[active];
  return (
    <section id="comment" aria-labelledby="how-title" className="scroll-mt-[72px] py-20 md:py-28">
      <div ref={ref} className={`${WRAP} grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-14`}>
        <div>
          <Reveal><h2 id="how-title" className={H2}>Trouve, crée et vends<br />en quelques clics</h2></Reveal>
          <ul className="mt-8 max-w-[490px] md:mt-12">
            {STEPS.map((s, i) => {
              const on = i === active;
              return (
                <li key={s.title} className="relative border-b border-[#0B1530]/[0.08]">
                  <button type="button" onClick={() => select(i)} aria-expanded={on} aria-controls={`step-${i}`} className={`block w-full py-4 text-left outline-none focus-visible:bg-[#0B1530]/[0.03] ${on ? "cursor-default" : ""}`}>
                    <span className={`block text-[18px] tracking-[-0.015em] transition-colors duration-300 md:text-[20px] ${on ? "font-medium text-[#0B1530]" : "text-[#0B1530]/50 hover:text-[#0B1530]/80"}`}>{s.title}</span>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.span id={`step-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="block overflow-hidden">
                          <span className="block max-w-[400px] pt-2 text-[15px] leading-[1.6] text-[#0B1530]/65">{s.text}</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                  {on && (
                    <motion.span
                      key={`${i}-${cycle}-${running}`}
                      aria-hidden="true"
                      initial={{ width: running ? "0%" : "100%" }}
                      animate={{ width: "100%" }}
                      transition={running ? { duration: STEP_MS / 1000, ease: "linear" } : { duration: 0 }}
                      onAnimationComplete={() => { if (running) next(); }}
                      className="absolute -bottom-px left-0 h-[2px] bg-[#0B1530]"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <Reveal delay={0.1} y={28} className="mx-auto w-full max-w-[520px]">
          <div className="@container relative aspect-[10/11] overflow-hidden rounded-[28px] bg-[#9CC4EE] shadow-[0_40px_80px_-40px_rgba(16,24,40,0.55),0_0_0_1px_rgba(11,21,48,0.06)] sm:aspect-[520/500]">
            <img src={SKY(1280, 80)} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full scale-[1.6] object-cover object-[78%_70%]" />
            <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.32),rgba(255,255,255,0)_45%,rgba(255,255,255,0.18))]" />
            <span className="absolute left-3.5 top-3.5 z-20 rounded-full bg-white/70 px-2.5 py-1 text-[12px] font-medium text-[#0B1530]/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.8)] backdrop-blur-md">Exemple</span>
            <p className="sr-only" aria-live="polite">{STEPS[active].alt}</p>
            <AnimatePresence mode="wait">
              <motion.div key={`${active}-${cycle}`} aria-hidden="true" initial={{ opacity: 0, scale: 0.97, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: -8 }} transition={{ duration: 0.4, ease: EASE }} className="absolute inset-0">
                <Mock />
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- templates

const FRAME_W = 1280; // the width each template is rendered at, then scaled
const N = SAAS_TEMPLATES.length;
const offsetOf = (i, active) => { let d = (i - active) % N; if (d > N / 2) d -= N; if (d < -N / 2) d += N; return d; };

function renderTemplate(mod, id) {
  try {
    return mod.TEMPLATES[id].render({ template: id, data: sampleFor(id) });
  } catch {
    return "";
  }
}

function useCardWidth() {
  const pick = () => (typeof window === "undefined" ? 440 : window.innerWidth >= 1024 ? 440 : window.innerWidth >= 640 ? 380 : Math.min(300, window.innerWidth - 90));
  const [w, setW] = useState(pick);
  useEffect(() => {
    const onResize = () => setW(pick());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return w;
}

const shortTrade = (tpl) => tradeLabel(tpl.trades[0]).split(",")[0];

function CoverCard({ tpl, d, w, h, html, onSelect, onOpen }) {
  const abs = Math.abs(d);
  const isActive = d === 0;
  const inner = w - 16;
  const scale = inner / FRAME_W;
  return (
    <motion.div
      initial={false}
      animate={{ x: d * w * 0.66, z: -abs * w * 0.36, rotateY: -Math.sign(d) * Math.min(abs, 2) * 38, scale: 1 - Math.min(abs, 3) * 0.09, opacity: abs > 2 ? 0 : 1 }}
      transition={{ duration: 0.7, ease: EASE }}
      style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, zIndex: 50 - abs, pointerEvents: abs > 2 ? "none" : "auto" }}
      className="absolute left-1/2 top-1/2"
      aria-hidden={abs > 2 ? "true" : undefined}
    >
      <div className={`h-full rounded-[22px] bg-white p-2 transition-shadow duration-500 ${isActive ? "shadow-[0_2px_6px_rgba(16,24,40,0.06),0_40px_70px_-30px_rgba(16,24,40,0.55),0_0_0_1px_rgba(11,21,48,0.08)]" : "shadow-[0_24px_50px_-30px_rgba(16,24,40,0.5),0_0_0_1px_rgba(11,21,48,0.07)]"}`}>
        <div className="relative h-full overflow-hidden rounded-[15px] bg-[#1A1F2E] [transform:translateZ(0)]">
          {html ? (
            <iframe title={`Aperçu du modèle ${tpl.name}`} srcDoc={html} sandbox="allow-scripts" tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 origin-top-left border-0 bg-white" style={{ width: FRAME_W, height: (h - 16) / scale, transform: `scale(${scale})` }} />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(120%_90%_at_30%_10%,#2B3550,#121626)]">
              <span className="text-[34px] font-semibold tracking-[-0.04em] text-white/20">{tpl.name}</span>
            </div>
          )}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
          <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 sm:bottom-5 sm:left-5 sm:right-5">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium uppercase tracking-[0.08em] text-white/75">{shortTrade(tpl)}</p>
              <p className="truncate text-[17px] font-semibold tracking-[-0.01em] text-white sm:text-[19px]">{tpl.name}</p>
            </div>
          </div>
          {isActive ? (
            <button type="button" onClick={() => onOpen(tpl)} className={`absolute bottom-3.5 right-3.5 inline-flex h-10 items-center gap-1.5 rounded-full bg-white/95 px-4 text-[13px] font-semibold text-[#0B1530] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)] transition hover:bg-white sm:bottom-4 sm:right-4 ${FOCUS}`}>
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true"><path d="M1.8 10S4.8 4.5 10 4.5 18.2 10 18.2 10 15.2 15.5 10 15.5 1.8 10 1.8 10z" stroke="currentColor" strokeWidth="1.6" /><circle cx="10" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.6" /></svg>
              Voir le modèle
            </button>
          ) : (
            <button type="button" onClick={onSelect} tabIndex={-1} aria-label={`Afficher le modèle ${tpl.name}`} className="absolute inset-0 cursor-pointer outline-none" />
          )}
        </div>
      </div>
    </motion.div>
  );
}

function PreviewModal({ tpl, mod, onClose }) {
  const closeRef = useRef(null);
  const [device, setDevice] = useState("desktop");
  const html = useMemo(() => (tpl && mod ? renderTemplate(mod, tpl.id) : ""), [tpl, mod]);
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
        <motion.div key="preview" role="dialog" aria-modal="true" aria-label={`Modèle ${tpl.name}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 14 }} transition={{ duration: 0.3, ease: EASE }} className="fixed inset-0 z-[60] flex flex-col bg-white">
          <div className="flex h-16 flex-none items-center gap-3 border-b border-[#0B1530]/[0.08] px-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#0B1530]">{tpl.name}</p>
              <p className="truncate text-[12px] text-[#0B1530]/60">{tpl.trades.map(tradeLabel).join(" · ")}</p>
            </div>
            <div className="hidden rounded-full bg-[#0B1530]/[0.05] p-1 sm:flex" role="group" aria-label="Taille de l'aperçu">
              {[["desktop", "Ordinateur"], ["mobile", "Mobile"]].map(([d, l]) => (
                <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)} className={`h-8 rounded-full px-3.5 text-[13px] font-medium transition ${FOCUS} ${device === d ? "bg-white text-[#0B1530] shadow-[0_2px_8px_-3px_rgba(11,21,48,0.3)]" : "text-[#0B1530]/60 hover:text-[#0B1530]"}`}>{l}</button>
              ))}
            </div>
            <a href={`/onboarding?trade=${tpl.trades[0]}`} className={`hidden h-10 items-center rounded-full bg-[#2E7CF6] px-[18px] text-[14px] font-semibold text-white transition hover:bg-[#1F67E0] md:inline-flex ${FOCUS}`}>Utiliser ce modèle</a>
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Fermer l'aperçu" className={`grid h-10 w-10 flex-none place-items-center rounded-full bg-[#0B1530]/[0.06] text-[#0B1530] transition hover:bg-[#0B1530]/[0.1] ${FOCUS}`}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
          </div>
          <div className="flex min-h-0 flex-1 justify-center bg-[#F3F5F9]">
            {html ? (
              <iframe title={`Modèle ${tpl.name}, en grand`} srcDoc={html} sandbox="allow-scripts" className={`h-full border-0 bg-white transition-[width] duration-300 ${device === "mobile" ? "w-[390px] max-w-full shadow-[0_0_0_1px_rgba(11,21,48,0.08)]" : "w-full"}`} />
            ) : (
              <p className="self-center text-[14px] text-[#0B1530]/60">Chargement de l'aperçu…</p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const RoundArrow = ({ dir, onClick, label }) => (
  <button type="button" onClick={onClick} aria-label={label} className={`pointer-events-auto grid h-12 w-12 place-items-center rounded-full bg-white text-[#0B1530] shadow-[0_10px_24px_-10px_rgba(16,24,40,0.45),0_0_0_1px_rgba(11,21,48,0.06)] transition hover:scale-105 hover:shadow-[0_14px_30px_-10px_rgba(16,24,40,0.5),0_0_0_1px_rgba(11,21,48,0.1)] ${FOCUS}`}>
    <Chevron dir={dir} className="h-[18px] w-[18px]" />
  </button>
);

function Templates() {
  const sectionRef = useRef(null);
  const w = useCardWidth();
  const h = Math.round((w * 340) / 440);
  const [active, setActive] = useState(0);
  const [mod, setMod] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(null);
  const [mounted, setMounted] = useState(() => new Set());
  const near = useInView(sectionRef, { once: true, margin: "500px 0px" });
  useEffect(() => {
    if (!near || mod) return undefined;
    let alive = true;
    import("../../shared/templates/index.js").then((m) => { if (alive) setMod(m); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [near, mod]);
  // Mount the previews around the centre once, and keep them.
  useEffect(() => {
    if (!mod) return;
    setMounted((prev) => {
      const next = new Set(prev);
      SAAS_TEMPLATES.forEach((_, i) => { if (Math.abs(offsetOf(i, active)) <= 2) next.add(i); });
      return next.size === prev.size ? prev : next;
    });
  }, [mod, active]);
  const htmlCache = useRef({});
  const htmlFor = (i) => {
    if (!mod || !mounted.has(i)) return "";
    const id = SAAS_TEMPLATES[i].id;
    if (!(id in htmlCache.current)) htmlCache.current[id] = renderTemplate(mod, id);
    return htmlCache.current[id];
  };
  const go = (dir) => setActive((a) => (a + dir + N) % N);
  const close = useCallback(() => setOpen(null), []);
  const onKey = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };
  return (
    <section id="modeles" ref={sectionRef} aria-labelledby="tpl-title" className="scroll-mt-[72px] overflow-hidden py-20 md:py-28">
      <div className={`${WRAP} text-center`}>
        <Reveal>
          <h2 id="tpl-title" className={H2}>Le bon site pour chaque commerce</h2>
          <p className="mx-auto mt-3 max-w-[540px] text-[16px] leading-[1.55] text-[#0B1530]/60 md:text-[17px]">Boulangerie, coiffeur, garage… Un modèle pensé pour chaque métier, rempli tout seul avec les infos du commerce.</p>
        </Reveal>
      </div>
      <div role="region" aria-roledescription="carrousel" aria-label="Modèles de sites" onKeyDown={onKey} className="relative mt-10 md:mt-14">
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[70%] w-[min(1100px,120%)] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(46,124,246,0.10),rgba(139,92,246,0.05)_55%,transparent)]" />
        <motion.div onPanEnd={(_, info) => { if (info.offset.x < -40) go(1); else if (info.offset.x > 40) go(-1); }} className="relative mx-auto" style={{ height: h + 60, perspective: 1600, touchAction: "pan-y" }}>
          {SAAS_TEMPLATES.map((tpl, i) => (
            <CoverCard key={tpl.id} tpl={tpl} d={offsetOf(i, active)} w={w} h={h} html={htmlFor(i)} onSelect={() => setActive(i)} onOpen={setOpen} />
          ))}
        </motion.div>
        <div className={`${WRAP} pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between`}>
          <RoundArrow dir="left" onClick={() => go(-1)} label="Modèle précédent" />
          <RoundArrow dir="right" onClick={() => go(1)} label="Modèle suivant" />
        </div>
      </div>
      <div className="mt-6 flex flex-col items-center gap-3 md:mt-8">
        <div aria-hidden="true" className="flex items-center gap-1.5">
          {SAAS_TEMPLATES.map((t, i) => (
            <span key={t.id} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-6 bg-[#2E7CF6]" : "w-1.5 bg-[#0B1530]/15"}`} />
          ))}
        </div>
        <p aria-live="polite" className="text-[13px] text-[#0B1530]/55">Modèle {active + 1} sur {N} : <span className="font-medium text-[#0B1530]/80">{SAAS_TEMPLATES[active].name}</span></p>
        {failed && <p className="text-[13px] text-[#0B1530]/60">Les aperçus n'ont pas pu se charger. Recharge la page pour réessayer.</p>}
      </div>
      <PreviewModal tpl={open} mod={mod} onClose={close} />
    </section>
  );
}

// ---------------------------------------------------------------- domain

// Edges of the dark band: white, then a glow of our blue and violet, then night.
const EDGE = (at) => `radial-gradient(120% 100% at 50% ${at}, #fff 35%, #fff 45%, #E5E9FF 55%, #AFC2FF 62%, #4F86F7 69%, #7653EE 76%, #2B1C6E 85%, #0E0B28 93%, #05060F 100%)`;

function Domain() {
  const inputRef = useRef(null);
  const submit = (e) => {
    e.preventDefault();
    const v = (inputRef.current?.value || "").trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "");
    if (!v) { inputRef.current?.focus(); return; }
    window.location.assign(`/onboarding?domain=${encodeURIComponent(v)}`);
  };
  return (
    <section aria-labelledby="domain-title">
      <style>{`
        @property --mv-a { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
        @keyframes mv-spin { to { --mv-a: 360deg; } }
        .mv-ring { background: linear-gradient(#fff, #fff) padding-box, conic-gradient(from var(--mv-a), #2E7CF6, #8B5CF6, #F0566B, #B04BF0, #5B6CFF, #2E7CF6) border-box; animation: mv-spin 6s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .mv-ring { animation: none; } }
      `}</style>
      <div aria-hidden="true" className="h-40 w-full sm:h-64 md:h-[360px]" style={{ background: EDGE("0%") }} />
      <div className="bg-[#05060F] px-4 py-6 sm:px-6">
        <Reveal className="mx-auto flex max-w-[900px] flex-col items-center text-center">
          <h2 id="domain-title" className={`${H2_BASE} text-white`}>Mets son site sur son propre nom de domaine</h2>
          <form onSubmit={submit} action="/onboarding" method="get" role="search" aria-label="Chercher un nom de domaine" className="mv-ring mt-8 flex h-14 w-full max-w-[640px] items-center gap-3 rounded-[14px] border-2 border-transparent pl-4 pr-1.5 shadow-[0_0_44px_-8px_rgba(110,98,246,0.7)]">
            <svg viewBox="0 0 16 16" className="h-4 w-4 flex-none text-[#0B1530]/45" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.6" /><path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            <label htmlFor="domain-input" className="sr-only">Nom de domaine</label>
            <input ref={inputRef} id="domain-input" name="domain" type="text" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck="false" placeholder="boulangerie-dupont.fr" className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-[#0B1530] outline-none placeholder:text-[#0B1530]/40" />
            <button type="submit" aria-label="Chercher ce domaine" className={`grid h-10 w-10 flex-none place-items-center rounded-[10px] bg-[#2E7CF6] text-white transition hover:bg-[#1F67E0] ${FOCUS}`}>
              <Arrow className="h-[18px] w-[18px]" />
            </button>
          </form>
          <p className="mt-3 text-[13px] text-white/75">Ton client a déjà un domaine ? Tu le branches en deux minutes.</p>
        </Reveal>
      </div>
      <div aria-hidden="true" className="h-28 w-full sm:h-44 md:h-[220px]" style={{ background: EDGE("100%") }} />
    </section>
  );
}

// ---------------------------------------------------------------- FAQ

const FAQ = [
  ["C'est quoi, Movento Studio ?", "Un outil pour vendre des sites aux commerces près de chez toi. Tu repères ceux qui n'ont pas de site, tu crées le leur en un clic à partir d'un modèle fait pour leur métier, tu leur envoies un aperçu, et tu le mets en ligne quand ils disent oui."],
  ["D'où viennent les commerces ?", "D'OpenStreetMap, la carte libre et collaborative. Ses données peuvent être incomplètes ou pas à jour : un commerce peut avoir fermé ou avoir déjà un site. Vérifie avant de le contacter."],
  ["Faut-il savoir coder ?", "Non. Le site est généré pour toi et tu le modifies avec des champs simples : textes, services, horaires, couleur, photos."],
  ["Je peux modifier le site ?", "Oui, autant que tu veux, avant comme après l'avoir envoyé au gérant : textes, services, horaires, couleur, photos."],
  ["Où sont hébergés les sites ? Et le nom de domaine ?", "On les héberge pour toi, à une adresse movento.dev/s/… . Avec Pro et Agence, tu peux brancher le nom de domaine du commerce : on t'indique les réglages DNS à faire chez son registraire."],
  ["À combien vendre un site ?", "Pour chaque commerce, on affiche un prix de vente estimé selon son métier. C'est une indication, pas une promesse : c'est toi qui fixes ton prix et qui le négocies."],
  ["Quel statut pour vendre des sites ?", "Pour facturer tes clients, il te faut un statut, souvent la micro-entreprise pour démarrer. Renseigne-toi sur le site officiel autoentrepreneur.urssaf.fr ou sur service-public.fr avant ta première vente."],
  ["Je peux essayer gratuitement ?", `Oui. Le compte gratuit donne ${SAAS_PLANS.free.searches} recherches et ${SAAS_PLANS.free.sites} site créé par mois, sans carte bancaire : tu trouves les commerces sans site autour de toi, tu les gardes dans tes prospects et tu vois le site que l'IA crée pour l'un d'eux. Pour le modifier, l'envoyer au commerçant et le mettre en ligne, il faut l'offre Starter ou une offre supérieure.`],
  ["Je peux arrêter quand je veux ?", "Oui. L'abonnement est mensuel et sans engagement. Tu résilies depuis ton compte, et ton offre reste active jusqu'à la fin de la période payée."],
];

function FaqSection() {
  const [open, setOpen] = useState(-1);
  return (
    <section aria-labelledby="faq-title" className="pb-20 pt-6 md:pb-28 md:pt-8">
      <div className={WRAP}>
        <Reveal><h2 id="faq-title" className={`${H2} text-center`}>Encore des questions ?</h2></Reveal>
        <div className="mt-8 space-y-3 md:mt-10">
          {FAQ.map(([q, a], i) => {
            const isOpen = open === i;
            return (
              <div key={q} className="rounded-[16px] bg-[#F3F4F6] shadow-[0_1px_2px_rgba(16,24,40,0.05),inset_0_0_0_1px_rgba(11,21,48,0.04)]">
                <h3>
                  <button type="button" aria-expanded={isOpen} aria-controls={`faq-${i}`} onClick={() => setOpen(isOpen ? -1 : i)} className="flex min-h-[64px] w-full items-center justify-between gap-4 rounded-[16px] px-4 py-3 text-left text-[16px] leading-[1.4] tracking-[-0.015em] text-[#0B1530] outline-none focus-visible:ring-2 focus-visible:ring-[#2E7CF6] md:px-5 md:text-[19px]">
                    {q}
                    <span aria-hidden="true" className={`grid h-9 w-9 flex-none place-items-center rounded-full bg-white text-[#0B1530] shadow-[0_2px_6px_-2px_rgba(16,24,40,0.2),0_0_0_1px_rgba(11,21,48,0.06)] transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}>
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div id={`faq-${i}`} role="region" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: EASE }} className="overflow-hidden">
                      <p className="max-w-[820px] px-4 pb-5 text-[15px] leading-[1.65] text-[#0B1530]/65 md:px-5">{a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- page

export default function Landing() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return undefined;
    const el = document.documentElement;
    const prev = el.style.scrollBehavior;
    el.style.scrollBehavior = "smooth";
    return () => { el.style.scrollBehavior = prev; };
  }, [reduced]);
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-clip bg-white font-sans text-[#0B1530] antialiased">
        <StudioHeader home light />
        <main>
          <Hero />
          {/* The white sheet that scrolls up over the sky. */}
          <div className="relative z-10 overflow-clip rounded-t-[28px] bg-white shadow-[0_-24px_60px_-28px_rgba(15,23,42,0.45)] md:rounded-t-[32px]">
            <Demo />
            <HowItWorks />
            <Templates />
            <Domain />
            <FaqSection />
          </div>
        </main>
        <StudioFooter />
      </div>
    </MotionConfig>
  );
}
