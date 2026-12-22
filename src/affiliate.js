import { visitorId } from "./visitor.js";

// Affiliate links point at the site itself (movento.dev/?ref=CODE), not at the
// Whop checkout — so the code has to survive the whole visit: we capture it on
// landing, keep it for the attribution window, then hand it to the checkout and
// to every analytics event.
const STORAGE_KEY = "movento_ref";
const SESSION_KEY = "movento_ref_seen";
// Whop's "external links" feature sends affiliates straight to movento.dev and
// appends the code itself, so we accept its spellings alongside our own "ref".
// First match wins.
const REF_PARAMS = ["ref", "a", "via", "aff", "affiliate", "aff_id", "affiliate_code"];
const WINDOW_DAYS = 60;

function sanitize(code) {
  return String(code || "").trim().slice(0, 64).replace(/[^a-zA-Z0-9_-]/g, "");
}

// Reads the stored code, dropping it once the attribution window has passed —
// a click from last year must not keep crediting an affiliate.
export function getRef() {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return "";
    const { code, ts } = JSON.parse(raw);
    if (!code || !ts || Date.now() - ts > WINDOW_DAYS * 86400000) {
      window.localStorage.removeItem(STORAGE_KEY);
      return "";
    }
    return sanitize(code);
  } catch {
    return "";
  }
}

// Stores the code found in the URL. Last touch wins: a visitor arriving through
// a second affiliate is credited to that one.
export function captureRef(search) {
  if (typeof window === "undefined") return "";
  const code = sanitize(
    REF_PARAMS.map((p) => new URLSearchParams(search ?? window.location.search).get(p)).find(Boolean)
  );
  if (!code) return getRef();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ code, ts: Date.now() }));
  } catch {
    // Private mode / storage disabled — attribution is lost, the visit is not.
  }
  return code;
}

// Whether this page was opened through the link itself, rather than by someone
// it brought before.
export function openedThroughLink() {
  const params = new URLSearchParams(window.location.search);
  return REF_PARAMS.some((p) => sanitize(params.get(p)));
}

// True the first time this browser session sees this referred visit, so it is
// counted once per session instead of on every page view. A return counted
// first does not hide a later click on the link, nor one link another.
export function isFirstRefVisitOfSession(code, link) {
  try {
    const seen = window.sessionStorage.getItem(SESSION_KEY) || "";
    if (seen === `${code}:link` || (!link && seen === `${code}:return`)) return false;
    window.sessionStorage.setItem(SESSION_KEY, `${code}:${link ? "link" : "return"}`);
    return true;
  } catch {
    return false;
  }
}

// Analytics property attached to every funnel event. Referred and direct traffic
// carry the same key so the two funnels can be compared side by side in Vercel.
export function refProps() {
  return { ref: getRef() || "direct" };
}

// How far a referred visitor went, for the link's page in /admin
// (api/_refs.js): read off the events the app already sends (analytics.js),
// each step once per session.
const STEP_OF = { paywall_shown: "paywall", free_prompt_copied: "free", pricing_seen: "pricing", checkout_started: "offer" };
export function reportRefStep(event) {
  const step = STEP_OF[event];
  const ref = step && getRef();
  if (!ref) return;
  try {
    const key = `movento_ref_step_${ref}_${step}`;
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, "1");
    fetch("/api/saas", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true, body: JSON.stringify({ action: "ref-step", ref, step, visitor: visitorId() }) }).catch(() => {});
  } catch { /* tracking never blocks the page */ }
}
