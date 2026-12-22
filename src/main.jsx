import React from "react";
import ReactDOM from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import { initAnalytics, track } from "./analytics.js";
import App from "./App.jsx";
import { saasPage } from "./saas/SaasRoutes.jsx";
import { captureRef, isFirstRefVisitOfSession, openedThroughLink } from "./affiliate.js";
import { visitorId } from "./visitor.js";
import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/geist-mono/index.css";
import "./index.css";

// Whop redirects back to whatever URL is configured (often the site root) and
// appends checkout_status=success. Catch that anywhere and route the buyer to
// the dedicated /success page — no dependency on the exact Whop redirect setting.
if (typeof window !== "undefined") {
  // The search-engine pages are files at <path>/index.html (scripts/seo-pages.mjs):
  // should a host answer "/pricing/" for them, the app still reads "/pricing".
  if (window.location.pathname.length > 1 && window.location.pathname.endsWith("/")) {
    window.history.replaceState(window.history.state, "", window.location.pathname.replace(/\/+$/, "") + window.location.search + window.location.hash);
  }
  // Keep the private transfer link through sign-in without sending it to analytics.
  if (window.location.pathname === "/app/sites" && /^#transfert=[A-Za-z][A-Za-z0-9_-]{9}\.[A-Za-z0-9_-]{43}$/.test(window.location.hash)) {
    try { sessionStorage.setItem("movento.siteTransfer", window.location.hash.slice(11)); } catch { /* storage disabled */ }
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }
  // Before anything is tracked, so the very first event is not dropped. A no-op
  // until VITE_POSTHOG_KEY is set.
  initAnalytics();

  const params = new URLSearchParams(window.location.search);
  if (window.location.pathname !== "/success" && params.get("checkout_status") === "success") {
    window.location.replace("/success");
  }

  // Store the affiliate code before anything else can navigate away, so a visit
  // counts even if the visitor bounces immediately.
  const ref = captureRef();
  const link = openedThroughLink();
  let from = "";
  try { from = document.referrer ? new URL(document.referrer).hostname : ""; } catch { /* no referrer */ }
  // Counted on our side too (api/_refs.js): clicks, visitors
  // and sales per link, in the admin.
  const sendRefVisit = (inapp) => {
    try {
      fetch("/api/saas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "ref-visit", ref, link, from, lang: navigator.language || "", visitor: visitorId(), ...(inapp ? { inapp: true } : {}) }), keepalive: true }).catch(() => {});
    } catch {}
  };
  const countVisit = () => {
    if (!isFirstRefVisitOfSession(ref, link)) return;
    track("affiliate_visit", { ref });
    sendRefVisit(false);
  };
  // Inside TikTok or Instagram the "open in your browser" screen (index.html,
  // #mv-inapp) is up. The tap is counted apart, and the visit only when it
  // happens: in the real browser (the URL keeps ?ref=), or here if they
  // carry on anyway. Otherwise one person would count twice.
  const inappScreen = ref ? document.getElementById("mv-inapp") : null;
  if (inappScreen) {
    let first = false;
    try { first = !sessionStorage.getItem("movento_ref_inapp_seen"); sessionStorage.setItem("movento_ref_inapp_seen", "1"); } catch {}
    if (first) sendRefVisit(true);
    document.getElementById("mv-inapp-skip")?.addEventListener("click", countVisit, { once: true });
  } else if (ref) {
    countVisit();
  }
}

// Opening a prompt preview pushes /prompt/<slug> into the history, which the
// analytics script counts as a page view. That buried the pages that matter
// (/, /pricing) under one row per prompt. Drop those views — custom events are
// kept, so prompt_copied and paywall_shown still report which prompt was
// involved.
function dropPromptPageviews(event) {
  if (event.type !== "pageview") return event;
  try {
    return new URL(event.url).pathname.startsWith("/prompt/") ? null : event;
  } catch {
    return event;
  }
}

// Off for now (10 Dec 2026): "/" is the landing page again, and the
// onboarding opens from its "Découvrir" button (/onboarding). Set to true to
// open the site on the onboarding again, as below.
const ONBOARDING_AT_ENTRY = false;

// When on, the site opens on the onboarding: "/" asks who arrives (a shopkeeper, a web
// pro, or only the prompts) and leads each to their offer. The prompt gallery
// lives at "/prompts", and stays at "/" for those who came for it: a member of
// the library on this browser, whoever chose the prompts or closed the
// onboarding here before (movento.entry), and a link to "/" carrying an anchor
// or the gallery's own parameters. Campaign parameters keep the onboarding.
// Studio keeps its routes under /studio, /tarifs, /onboarding, /connexion, /app.
const ENTRY_KEY = "movento.entry";
const CAMPAIGN = /^(utm_[a-z_]+|ref|fbclid|gclid|ttclid|msclkid|pour|fondateur)$/i;
function opensOnOnboarding() {
  if (!ONBOARDING_AT_ENTRY) return false;
  const { pathname, search, hash } = window.location;
  if (pathname !== "/" || hash) return false;
  if ([...new URLSearchParams(search).keys()].some((key) => !CAMPAIGN.test(key))) return false;
  try {
    if (window.localStorage.getItem("movento_access_email")) return false;
    if (window.localStorage.getItem(ENTRY_KEY) === "prompts") return false;
  } catch { /* storage disabled: the onboarding */ }
  return true;
}
// The onboarding is off (10 Dec 2026): the prompts are the way in. Its old
// links land on the home page; a Studio subscriber's "personnaliser" still
// opens it.
const leavingOnboarding = typeof window !== "undefined" && window.location.pathname === "/onboarding" && new URLSearchParams(window.location.search).get("personnaliser") !== "1";
if (leavingOnboarding) window.location.replace(`/${window.location.search}`);
const studio = typeof window !== "undefined" ? saasPage(opensOnOnboarding() ? "/onboarding" : window.location.pathname) : null;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {leavingOnboarding ? null : studio || <App />}
    <Analytics beforeSend={dropPromptPageviews} />
  </React.StrictMode>
);
