// What each studio user did, in order, for /admin (api/admin-journey.js).
//
//   saas:journey:<email>         list of events, newest first: { t, k, … }
//   saas:journey:first:<email>   hash kind -> when it first happened (ms)
//   saas:users                   sorted set email -> last activity (ms)
//
// An event is written by the request that does the thing (api/saas.js,
// api/auth.js, the payment webhook), so it says what happened and not what a
// page meant to do. `k` is one of KINDS; the other fields are short texts and
// numbers that say on what. No address, no password, nothing a business owner
// typed about their customers.
//
// Writing never fails a request: a journey that misses a line is better than
// a user who cannot sign in.
import { Redis } from "@upstash/redis";

const redis = () => Redis.fromEnv();
export const JOURNEY_MAX = 1500;

export const KINDS = new Set([
  "signup", "login", "logout", "password-set", "password-change",
  "onboarding", "page", "plans", "contact", "copy",
  "search", "search-failed", "prospect-add", "prospect-stage", "prospect-note", "prospect-remove", "outreach",
  "site-create", "site-generate", "site-generate-failed", "site-chat", "site-undo", "site-edit",
  "site-publish", "site-unpublish", "site-delete", "site-domain",
  "wall", "promo-start", "checkout", "paid", "plan-ended", "cancel", "admin-grant", "admin-revoke",
]);

const short = (value, max = 160) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

// The fields of an event, cut to what a line of the journey shows.
function clean(data) {
  const out = {};
  for (const [key, value] of Object.entries(data || {}).slice(0, 12)) {
    if (value === null || value === undefined || value === "") continue;
    if (typeof value === "number" && Number.isFinite(value)) out[key] = value;
    else if (typeof value === "boolean") out[key] = value;
    else if (typeof value !== "object") out[key] = short(value, key === "message" || key === "error" ? 240 : 120);
  }
  return out;
}

export async function note(email, kind, data = {}, at = Date.now()) {
  if (!email || !KINDS.has(kind)) return;
  try {
    const event = JSON.stringify({ t: at, k: kind, ...clean(data) });
    const p = redis().pipeline();
    p.lpush(`saas:journey:${email}`, event);
    p.ltrim(`saas:journey:${email}`, 0, JOURNEY_MAX - 1);
    p.hsetnx(`saas:journey:first:${email}`, kind, at);
    p.zadd("saas:users", { score: at, member: email });
    await p.exec();
  } catch (error) {
    console.error("Journey note failed:", kind, error?.message);
  }
}

// The same, at most once per `seconds` for the same `key`: what a page does
// again and again while it is open (the editor saving as one types).
export async function noteOnce(email, kind, key, seconds, data = {}) {
  if (!email) return;
  try {
    if (!(await redis().set(`saas:journey:once:${email}:${kind}:${short(key, 60)}`, 1, { nx: true, ex: seconds }))) return;
  } catch { return; }
  await note(email, kind, data);
}

const parse = (value) => { if (typeof value !== "string") return value && typeof value === "object" ? value : null; try { return JSON.parse(value); } catch { return null; } };

export async function readJourney(email, limit = JOURNEY_MAX) {
  const raw = (await redis().lrange(`saas:journey:${email}`, 0, Math.max(0, limit - 1))) || [];
  return raw.map(parse).filter((e) => e && Number.isFinite(e.t) && typeof e.k === "string");
}

export async function readFirsts(email) {
  const raw = (await redis().hgetall(`saas:journey:first:${email}`)) || {};
  const out = {};
  for (const [kind, at] of Object.entries(raw)) if (Number.isFinite(Number(at))) out[kind] = Number(at);
  return out;
}

// What a browser says it is, in one word.
export const deviceOf = (req) => (/Mobi|Android|iPhone|iPad/i.test(String(req?.headers?.["user-agent"] || "")) ? "mobile" : "ordinateur");
