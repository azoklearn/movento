import { MoventoLoader } from "../brand.jsx";
// /app/*: the signed-in studio. Sidebar on desktop, top bar + tab bar on
// mobile, client-side navigation between the studio's pages.
import React, { Suspense, createContext, lazy, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SAAS_PLANS, founderPrice } from "../../shared/saas-config.js";
import { auth, euro, saas, track } from "./api.js";
import { usePromo } from "./promo.js";
import { Badge, Button, Card, ErrorNote, Logo, Spinner, GRADIENT } from "./ui.jsx";
import Prospects from "./Prospects.jsx";

const Explorer = lazy(() => import("./Explorer.jsx"));
const AppSites = lazy(() => import("./AppSites.jsx"));
const SiteEditor = lazy(() => import("./SiteEditor.jsx"));
const Billing = lazy(() => import("./Billing.jsx"));
const SiteCreation = lazy(() => import("./SiteCreation.jsx"));
const Plan = lazy(() => import("./Plan.jsx"));

export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

// ---------------------------------------------------------------- shared bits

const PATHS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  users: "M9 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-3 2.7-5 6-5s6 2 6 5M16 5.5a3 3 0 010 5.5M18 14c2 .6 3 2.3 3 5",
  layout: "M4 5h16v14H4zM4 9h16M9 9v10",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  phone: "M6 3h3l1.5 5-2 1.5a11 11 0 006 6l1.5-2 5 1.5v3a2 2 0 01-2 2A17 17 0 014 5a2 2 0 012-2z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  copy: "M8 8h11v12H8zM5 16H4V4h12v1",
  check: "M5 12.5l4.2 4.2L19 7",
  close: "M6 6l12 12M18 6L6 18",
  arrow: "M5 12h14M13 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  bookmark: "M6 4h12v17l-6-4-6 4z",
  chat: "M5 5h14v10H9l-4 4z",
  trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  globe: "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3",
};
export const Icon = ({ name, className = "h-5 w-5", strokeWidth = 1.7 }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`flex-none ${className}`}>
    <path d={PATHS[name]} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// One colour per trade, for the small dot next to a business.
const TRADE_COLORS = {
  restaurant: "#FF7A59", fastfood: "#FFB347", cafe: "#C98B5B", bakery: "#F2C46D", food: "#9BD26A", caterer: "#E58F65",
  hairdresser: "#7C8CFF", beauty: "#F48FB1", florist: "#FF6A7D", fashion: "#C25BF5", trades: "#5FB3F0", garage: "#8FA3B8",
  hotel: "#4FD1C5", fitness: "#5EE0A0", health: "#6FC3FF", optician: "#A78BFA", realestate: "#F6AD55", legal: "#B8A4FF",
  photo: "#FFD166", driving: "#63D3C1",
  jewelry: "#E8C36A", architect: "#C9B8A0", plumber: "#5FB3F0", electrician: "#FFD23F", carpenter: "#C08A5A", renovation: "#F2A65A", pool: "#48CAE4",
};
export const tradeColor = (id) => TRADE_COLORS[id] || "#9aa0aa";

export async function copyText(text) {
  track("copy");
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const t = document.createElement("textarea");
      t.value = text;
      t.setAttribute("readonly", "");
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand("copy");
      t.remove();
      return ok;
    } catch { return false; }
  }
}

export function CopyButton({ text, label = "Copier", className = "" }) {
  const [state, setState] = useState("");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function onClick() {
    const ok = await copyText(text);
    setState(ok ? "ok" : "fail");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState(""), 1800);
  }
  return (
    <button type="button" onClick={onClick} disabled={!text}
      className={`inline-flex min-h-[40px] flex-none items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition disabled:opacity-40 ${state === "ok" ? "bg-emerald-400/10 text-emerald-300" : "bg-white/[0.06] text-white/75 hover:bg-white/[0.1] hover:text-white"} ${className}`}>
      <Icon name={state === "ok" ? "check" : "copy"} className="h-4 w-4" />
      <span aria-live="polite">{state === "ok" ? "Copié" : state === "fail" ? "Copie impossible" : label}</span>
    </button>
  );
}

// Shown on a 402: the action needs a (bigger) plan.
export function UpgradeCard({ message, className = "" }) {
  return (
    <Card className={`relative overflow-hidden p-5 sm:p-6 ${className}`}>
      <div aria-hidden="true" className={`pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-25 blur-3xl ${GRADIENT}`} />
      <p className="relative text-[16px] font-semibold tracking-[-0.02em] text-white">Limite atteinte <span className="text-white/40">pour ce mois.</span></p>
      <p className="relative mt-1.5 max-w-xl text-[13px] leading-5 text-white/60">{message || "Cette action est incluse dans les formules payantes."}</p>
      <Button as="a" href="/app/abonnement" variant="accent" size="sm" className="relative mt-4 h-10">Voir les formules<Icon name="arrow" className="h-4 w-4" /></Button>
    </Card>
  );
}

const PricingCards = lazy(() => import("./Pricing.jsx").then((m) => ({ default: m.PricingCards })));

// Opened on a 402 (a quota, or a free site's locked action: editing,
// publishing, sharing): the three plans, straight to checkout.
export function PlansModal({ message, current, onClose, founder = false, libraryAccess = false }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const prev = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") close.current(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      if (prev && prev.focus) prev.focus();
    };
  }, []);

  async function choose(plan, opts) {
    if (busy) return;
    setBusy(plan); setError("");
    try {
      const { checkoutUrl } = await saas("checkout", { plan, promo: Boolean(opts?.promo), library: Boolean(opts?.library) });
      if (!checkoutUrl) throw new Error("Paiement indisponible pour le moment. Réessaie dans un instant.");
      window.location.assign(checkoutUrl);
    } catch (e) {
      setError(e.message);
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="plans-title">
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-[3px]" />
      <div ref={panel} tabIndex={-1}
        className="relative flex max-h-[94dvh] w-full max-w-[1040px] flex-col overflow-hidden rounded-t-[26px] bg-[#0A0A0B] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),0_30px_90px_-20px_rgba(0,0,0,0.95)] outline-none sm:rounded-[26px]">
        <div aria-hidden="true" className={`pointer-events-none absolute -right-24 -top-24 h-60 w-60 rounded-full opacity-20 blur-3xl ${GRADIENT}`} />
        <div className="relative flex items-start justify-between gap-3 px-4 pb-3 pt-5 sm:px-7 sm:pt-7">
          <div className="min-w-0">
            <h2 id="plans-title" className="text-[clamp(1.4rem,3vw,2rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-white">Passe à la suite <span className="text-white/40">avec une formule.</span></h2>
            <p className="mt-2 max-w-xl text-[13px] leading-5 text-white/55">{message || `L'offre gratuite donne ${SAAS_PLANS.free.searches} recherches et ${SAAS_PLANS.free.sites} site créé par mois, à voir sans le modifier ni le mettre en ligne.`} Sans engagement, tu peux arrêter quand tu veux.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white/[0.06] text-white/70 transition hover:bg-white/[0.1] hover:text-white">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        <div className="relative flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-2 sm:px-7 sm:pb-7">
          {error && <div className="mb-4"><ErrorNote>{error}</ErrorNote></div>}
          <Suspense fallback={<div className="grid h-60 place-items-center"><MoventoLoader size={36} /></div>}>
            <PricingCards current={current} onChoose={choose} busy={busy} founder={founder} libraryAccess={libraryAccess} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

export const usageLine =(me) => `Recherches ${me?.usage?.searches ?? 0}/${me?.plan?.searches ?? 0} · Sites ${me?.usage?.sites ?? 0}/${me?.plan?.sites ?? 0} ce mois`;
const TOP_PLANS = ["pro", "agence"];

// ---------------------------------------------------------------- routes

const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

function routeOf(pathname) {
  const p = String(pathname || "/app").replace(/\/+$/, "") || "/app";
  if (p === "/app") return { name: "dashboard", section: "/app", title: "Tableau de bord" };
  if (p === "/app/explorer") return { name: "explorer", section: "/app/explorer", title: "Explorateur" };
  if (p === "/app/prospects") return { name: "prospects", section: "/app/prospects", title: "Prospects" };
  if (p.startsWith("/app/prospects/")) return { name: "prospects", section: "/app/prospects", title: "Prospects", id: decode(p.slice(15)) };
  if (p === "/app/sites") return { name: "sites", section: "/app/sites", title: "Mes sites" };
  if (p.startsWith("/app/sites/")) return { name: "site", section: "/app/sites", title: "Éditeur", id: decode(p.slice(11)) };
  if (p === "/app/abonnement") return { name: "billing", section: "/app/abonnement", title: "Abonnement" };
  if (p === "/app/plan") return { name: "plan", section: "/app/plan", title: "Ton plan 30 jours" };
  // The site being made: full screen, outside the shell's sidebar and tab bar.
  if (p.startsWith("/app/creation/")) return { name: "creation", section: "/app/sites", title: "Création du site", id: decode(p.slice(14)), fullscreen: true };
  return { name: "notfound", section: "", title: "Page introuvable" };
}

const NAV = [
  // The Studio (/studio) is the home: a design made for a business. Finding
  // clients (explorer, prospects) comes with Pro and Agence.
  { href: "/studio", label: "Studio", short: "Studio", icon: "spark" },
  { href: "/app/explorer", label: "Trouver des clients", short: "Clients", icon: "search", clients: true },
  { href: "/app/prospects", label: "Prospects", short: "Prospects", icon: "users" },
  { href: "/app/sites", label: "Mes sites", short: "Sites", icon: "layout" },
  { href: "/app/abonnement", label: "Abonnement", short: "Formule", icon: "card" },
];

class PageBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error("Studio page failed:", error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Card className="mx-auto mt-10 max-w-md p-6 text-center">
        <p className="text-[16px] font-semibold text-white">Cette page n'a pas pu s'afficher.</p>
        <p className="mt-1.5 text-[13px] leading-5 text-white/55">Une nouvelle version du studio est peut-être en ligne. Recharge la page.</p>
        <Button className="mt-4" size="sm" onClick={() => window.location.reload()}>Recharger</Button>
      </Card>
    );
  }
}

const PageLoading = () => <div className="grid min-h-[50vh] place-items-center"><MoventoLoader size={40} /></div>;

function NotFound() {
  return (
    <Card className="mx-auto mt-10 max-w-md p-6 text-center">
      <p className="text-[18px] font-semibold tracking-[-0.03em] text-white">Page introuvable <span className="text-white/40">dans le studio.</span></p>
      <Button as="a" href="/studio" size="sm" className="mt-4">Retour au Studio</Button>
    </Card>
  );
}

// ---------------------------------------------------------------- shell parts

function PlanBox({ me, compact = false }) {
  const plan = me.plan || {};
  const paid = plan.id && plan.id !== "free";
  return (
    <div className={compact ? "" : "rounded-[18px] bg-white/[0.035] p-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"}>
      <div className="flex items-center justify-between gap-2">
        <Badge tone={paid ? "violet" : "neutral"}>Formule {plan.name || "Gratuit"}</Badge>
      </div>
      <p className="mt-2 text-[12px] leading-5 text-white/55">{usageLine(me)}</p>
      {!TOP_PLANS.includes(plan.id) && (
        <Button as="a" href="/app/abonnement?plan=pro" variant="accent" size="sm" className="mt-3 h-10 w-full">Passer à Pro</Button>
      )}
    </div>
  );
}

function NavLink({ item, active, onClick, locked = false }) {
  return (
    <a href={item.href} onClick={onClick} aria-current={active ? "page" : undefined}
      className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition ${active ? "bg-white/[0.08] text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white"}`}>
      <Icon name={item.icon} className={`h-[18px] w-[18px] ${active ? "text-white" : "text-white/45"}`} />
      {item.label}
      {locked && <span className={`ml-auto rounded-full px-2 py-0.5 text-[10.5px] font-bold text-white ${GRADIENT}`}>PRO</span>}
    </a>
  );
}

function AccountMenu({ me, onLogout, busy }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const initial = (me.email || "?").slice(0, 1).toUpperCase();
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Mon compte"
        className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.07] text-[14px] font-semibold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
        {initial}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(300px,calc(100vw-32px))] rounded-[20px] bg-[#0c0c0e] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_30px_80px_-20px_rgba(0,0,0,0.9)]">
          <p className="truncate text-[13px] font-semibold text-white">{me.email}</p>
          <div className="mt-3"><PlanBox me={me} compact /></div>
          <a href="/app/plan" onClick={() => setOpen(false)}
            className="mt-3 flex min-h-[42px] w-full items-center gap-2 rounded-xl px-3 text-[14px] font-medium text-white/65 transition hover:bg-white/[0.05] hover:text-white">
            <Icon name="calendar" className="h-[18px] w-[18px]" />Plan 30 jours
          </a>
          <button type="button" onClick={onLogout} disabled={busy}
            className="mt-1 flex min-h-[42px] w-full items-center gap-2 rounded-xl px-3 text-[14px] font-medium text-white/65 transition hover:bg-white/[0.05] hover:text-white">
            {busy ? <Spinner /> : <Icon name="logout" className="h-[18px] w-[18px]" />}Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- the shell

export default function AppShell({ path }) {
  const [loc, setLoc] = useState(() => {
    const w = typeof window !== "undefined" ? window.location : null;
    return { path: w && /^\/app(\/|$)/.test(w.pathname) ? w.pathname : path || "/app", search: w ? w.search : "" };
  });
  const [me, setMe] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [plans, setPlans] = useState(null);
  const openPlans = useCallback((message) => { track("plans", { message: message || "" }); setPlans({ message: message || "" }); }, []);
  const route = useMemo(() => routeOf(loc.path), [loc.path]);
  const promo = usePromo();

  const signIn = useCallback(() => {
    const w = window.location;
    window.location.assign(`/connexion?next=${encodeURIComponent(w.pathname + w.search)}`);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const data = await saas("me");
      if (!data.email) { signIn(); return null; }
      setMe(data);
      setLoadError("");
      return data;
    } catch (e) {
      if (e.status === 401) { signIn(); return null; }
      setLoadError(e.message);
      return null;
    }
  }, [signIn]);

  const patchMe = useCallback((patch) => setMe((m) => (m ? { ...m, ...(typeof patch === "function" ? patch(m) : patch) } : m)), []);

  const navigate = useCallback((to, opts = {}) => {
    let url;
    try { url = new URL(String(to), window.location.origin); } catch { return; }
    if (url.origin !== window.location.origin || !/^\/app(\/|$)/.test(url.pathname)) { window.location.assign(url.href); return; }
    const next = url.pathname + url.search + url.hash;
    const same = next === window.location.pathname + window.location.search + window.location.hash;
    if (opts.replace || same) window.history.replaceState(null, "", next);
    else window.history.pushState(null, "", next);
    setLoc({ path: url.pathname, search: url.search });
    if (!opts.keepScroll) window.scrollTo(0, 0);
  }, []);

  useEffect(() => { refreshMe(); }, [refreshMe]);
  // The old dashboard: the Studio is the home now.
  useEffect(() => { if (route.name === "dashboard") window.location.replace("/studio"); }, [route.name]);

  useEffect(() => {
    const onPop = () => setLoc({ path: window.location.pathname, search: window.location.search });
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (path && path !== loc.path && path === window.location.pathname) setLoc({ path, search: window.location.search });
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { document.title = `${route.title} · Studio movento.dev`; }, [route.title]);

  // Each page opened, once the user is known, for their journey in /admin.
  const signedIn = Boolean(me?.email);
  useEffect(() => { if (signedIn) track("page", { path: loc.path }); }, [signedIn, loc.path]);

  // Internal /app links navigate without reloading the page.
  const onClickCapture = useCallback((e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest("a[href]");
    const channel = a ? (/^(tel|mailto|sms):/.exec(a.getAttribute("href") || "") || [])[1] || (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(a.getAttribute("href") || "") ? "whatsapp" : "") : "";
    if (channel) track("contact", { channel });
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    const href = a.getAttribute("href");
    if (!href || !href.startsWith("/app") || href.startsWith("//")) return;
    if (!/^\/app([/?#]|$)/.test(href)) return;
    e.preventDefault();
    navigate(href);
  }, [navigate]);

  async function logout() {
    setLoggingOut(true);
    try { await auth("logout"); } catch { /* signed out either way below */ }
    window.location.assign("/");
  }

  const ctx = useMemo(() => ({ me, refreshMe, patchMe, navigate, location: loc, route, signIn, openPlans }), [me, refreshMe, patchMe, navigate, loc, route, signIn, openPlans]);

  if (!me) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-black px-4 font-sans text-white">
        {loadError ? (
          <div className="w-full max-w-sm text-center">
            <ErrorNote>{loadError}</ErrorNote>
            <Button size="sm" className="mt-4" onClick={() => { setLoadError(""); refreshMe(); }}>Réessayer</Button>
          </div>
        ) : <span className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-white/70" aria-label="Chargement" />}
      </div>
    );
  }

  let page;
  if (route.name === "dashboard") page = <PageLoading />;
  else if (route.name === "explorer") page = <Explorer key="explorer" />;
  else if (route.name === "prospects") page = <Prospects openId={route.id || null} />;
  else if (route.name === "sites") page = <AppSites />;
  else if (route.name === "site") page = <SiteEditor key={route.id} id={route.id} />;
  else if (route.name === "billing") page = <Billing />;
  else if (route.name === "plan") page = <Plan />;
  else if (route.name === "creation") page = <SiteCreation key={route.id} id={route.id} />;
  else page = <NotFound />;

  if (route.fullscreen) {
    return (
      <AppContext.Provider value={ctx}>
        <div onClickCapture={onClickCapture} className="min-h-[100dvh] bg-black font-sans text-white antialiased">
          <PageBoundary key={route.name}>
            <Suspense fallback={<PageLoading />}>{page}</Suspense>
          </PageBoundary>
          {plans && <PlansModal message={plans.message} current={me.plan?.id} founder={Boolean(me.founder)} libraryAccess={Boolean(me.libraryAccess)} onClose={() => setPlans(null)} />}
        </div>
      </AppContext.Provider>
    );
  }

  return (
    <AppContext.Provider value={ctx}>
      <div onClickCapture={onClickCapture} className="min-h-[100dvh] overflow-x-clip bg-black font-sans text-white antialiased">
        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-[360px] bg-[radial-gradient(55%_60%_at_60%_0%,rgba(194,91,245,0.09),transparent_70%)]" />

        {/* desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-white/[0.06] bg-[#0A0A0B] px-4 py-5 lg:flex">
          <Logo className="px-2" />
          <p className="mt-1 px-2 text-[12px] font-medium text-white/35">Studio</p>
          <nav className="mt-7 flex flex-col gap-1" aria-label="Studio">
            {NAV.map((item) => <NavLink key={item.href} item={item} active={route.section === item.href} locked={Boolean(item.clients) && me.plan?.id !== "free" && !(me.plan?.searches > 0)} />)}
          </nav>
          <div className="mt-auto flex flex-col gap-3">
            <PlanBox me={me} />
            <div className="flex items-center gap-2 px-1">
              <span className="min-w-0 flex-1 truncate text-[12px] text-white/50" title={me.email}>{me.email}</span>
            </div>
            <button type="button" onClick={logout} disabled={loggingOut}
              className="flex min-h-[40px] items-center gap-2 rounded-xl px-3 text-[13px] font-medium text-white/55 transition hover:bg-white/[0.04] hover:text-white">
              {loggingOut ? <Spinner /> : <Icon name="logout" className="h-[18px] w-[18px]" />}Se déconnecter
            </button>
          </div>
        </aside>

        {/* mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.06] bg-black/85 px-4 py-2.5 backdrop-blur-md lg:hidden">
          <Logo />
          <AccountMenu me={me} onLogout={logout} busy={loggingOut} />
        </header>

        <main className="relative z-10 px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:ml-[248px] lg:px-8 lg:pb-12 lg:pt-8">
          <div className="mx-auto w-full max-w-[1320px]">
            {promo.active && !plans && route.name !== "billing" && (
              <button type="button" data-promo-bar onClick={() => openPlans()}
                className="mb-5 flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl bg-emerald-400/[0.09] px-4 py-3 text-left text-[14px] leading-5 text-emerald-50 shadow-[inset_0_0_0_1px_rgba(52,211,153,0.28)] transition hover:bg-emerald-400/[0.13]">
                <span><span className="font-semibold">Offre Movento :</span> ton premier mois à partir de {euro(me?.founder ? Math.min(...Object.keys(promo.prices).map((id) => Math.min(promo.prices[id], founderPrice(id)))) : Math.min(...Object.values(promo.prices)))}. <span className="underline underline-offset-4">Voir les formules</span></span>
                <span className="font-semibold">Toujours disponible</span>
              </button>
            )}
            <PageBoundary key={route.name}>
              <Suspense fallback={<PageLoading />}>{page}</Suspense>
            </PageBoundary>
          </div>
        </main>

        {/* mobile tab bar */}
        <nav aria-label="Studio" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.07] bg-[#0A0A0B]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
          <ul className="grid grid-cols-5">
            {NAV.filter((item) => !item.sidebarOnly).map((item) => {
              const active = route.section === item.href;
              return (
                <li key={item.href}>
                  <a href={item.href} aria-current={active ? "page" : undefined}
                    className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${active ? "text-white" : "text-white/45"}`}>
                    <Icon name={item.icon} className="h-5 w-5" />
                    <span className="text-[12px] leading-none">{item.short}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        {plans && <PlansModal message={plans.message} current={me.plan?.id} founder={Boolean(me.founder)} libraryAccess={Boolean(me.libraryAccess)} onClose={() => setPlans(null)} />}
      </div>
    </AppContext.Provider>
  );
}
