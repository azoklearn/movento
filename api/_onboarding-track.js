// Who did the onboarding, and did they buy.
//
// The onboarding (src/saas/Onboarding.jsx) reports each screen reached under
// an anonymous id kept by the browser (src/visitor.js); the checkout sends the
// same id, stored in the Mollie payment's metadata (`visitor`). When a payment
// is tied to an email (api/_mollie.js grantPaid), the buyer is recorded with
// that id, which links them to their onboarding, or says they had none. No
// email is asked before paying, no IP is kept.
//
//   ob:visit:<vid>      { vid, first, last, steps: { id: t }, answers, done,
//                         doneAt, source, emails }           (180 days)
//   ob:visits           zset vid -> first seen
//   ob:done             zset vid -> reached the offer
//   ob:funnel           hash step -> visitors who reached it (all time)
//   ob:funnel:<day>     the same, per day (Paris)              (120 days)
//   ob:buyer:<email>    { email, vid, plan, amount, paidAt, payment }
//   ob:buyers           zset email -> first paid
//   ob:account:<email>  { email, name, vid, at }  the account made on the
//                       onboarding's first screen (name, email, password)
//   ob:accounts         zset email -> account made
//   disc:<email>        { email, source, other, at }  "Où as-tu découvert
//                       Movento ?", answered after the purchase
//   disc:list           zset email -> answered
//   disc:counts         hash source -> buyers who said so
import { Redis } from "@upstash/redis";
import { PRICING_TEST, pricingVariant } from "../shared/pricing-test.js";

let client;
const redis = () => (client ||= Redis.fromEnv());

const VISIT_TTL = 180 * 86400;
const DAY_TTL = 120 * 86400;
export const VISITOR_RE = /^[A-Za-z0-9_-]{16,40}$/;
// The screens, in the order they come; "browse", "closed" and "paywall" are
// how a visit ends (the gallery, the close button, the offer).
export const OB_STEPS = ["icp", "business", "site", "role", "pain", "account", "budget", "shock", "income", "tool", "why", "card", "paywall", "browse", "closed"];
const ANSWER_KEYS = ["icp", "business", "site", "budget", "role", "pain", "income", "tool"];

const parse = (v) => { if (v && typeof v === "object") return v; try { return JSON.parse(v); } catch { return null; } };
const parisDay = (t = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(t));

function cleanAnswers(input) {
  const out = {};
  if (!input || typeof input !== "object") return out;
  for (const key of ANSWER_KEYS) {
    const v = input[key];
    if (typeof v === "number" && Number.isFinite(v)) out[key] = Math.round(v);
    else if (typeof v === "string" && /^[a-z0-9_-]{1,24}$/i.test(v)) out[key] = v;
  }
  return out;
}

/** action "onboarding-visit": a screen reached. Quietly ignores anything malformed. */
export async function recordVisit(body) {
  const vid = String(body?.visitor || "");
  const step = String(body?.step || "");
  if (!VISITOR_RE.test(vid) || !OB_STEPS.includes(step)) return false;
  const now = Date.now();
  const key = `ob:visit:${vid}`;
  const visit = parse(await redis().get(key)) || { vid, first: now, steps: {}, answers: {}, done: false, emails: [] };
  const fresh = !visit.steps[step];
  visit.last = now;
  if (fresh) visit.steps[step] = now;
  visit.answers = { ...visit.answers, ...cleanAnswers(body.answers) };
  if (!visit.source && body.source) visit.source = String(body.source).replace(/[^\w.-]/g, "").slice(0, 40);
  if (body.done === true && !visit.done) { visit.done = true; visit.doneAt = now; }
  const p = redis().pipeline();
  p.set(key, JSON.stringify(visit), { ex: VISIT_TTL });
  p.zadd("ob:visits", { nx: true }, { score: visit.first, member: vid });
  if (visit.done) p.zadd("ob:done", { nx: true }, { score: visit.doneAt, member: vid });
  if (fresh) {
    p.hincrby("ob:funnel", step, 1);
    p.hincrby(`ob:funnel:${parisDay(now)}`, step, 1);
    p.expire(`ob:funnel:${parisDay(now)}`, DAY_TTL);
  }
  await p.exec();
  return true;
}

/**
 * A first payment tied to an email (not a renewal): the buyer, with the
 * visitor id the checkout carried, if any. Never throws: a payment's grant
 * must not depend on this.
 */
export async function linkBuyer(email, payment, plan) {
  try {
    if (!email) return;
    const vid = VISITOR_RE.test(String(payment?.metadata?.visitor || "")) ? String(payment.metadata.visitor) : "";
    const key = `ob:buyer:${email}`;
    const known = parse(await redis().get(key));
    // The first purchase is the one the onboarding led to; a later one only
    // fills in a visitor id the first lacked.
    if (known && (known.vid || !vid)) return;
    const paidAt = Date.parse(payment?.paidAt || payment?.createdAt || "") || Date.now();
    const buyer = { email, vid: vid || known?.vid || "", plan, amount: payment?.amount?.value || "", paidAt: known?.paidAt || paidAt, payment: known?.payment || payment?.id || "" };
    const p = redis().pipeline();
    p.set(key, JSON.stringify(buyer));
    p.zadd("ob:buyers", { nx: true }, { score: buyer.paidAt, member: email });
    await p.exec();
    if (vid) {
      const visit = parse(await redis().get(`ob:visit:${vid}`));
      if (visit && !visit.emails?.includes(email)) {
        visit.emails = [...(visit.emails || []), email].slice(0, 5);
        await redis().set(`ob:visit:${vid}`, JSON.stringify(visit), { ex: VISIT_TTL });
      }
    }
  } catch (error) {
    console.error("Onboarding link failed:", error?.message || error);
  }
}

/**
 * The account made on the onboarding's first screen, tied to the visit it
 * started (the browser's anonymous id): from then on the visit has a name and
 * an email. Never throws: the sign-up must not depend on this.
 */
export async function linkAccount(email, name, vid) {
  try {
    if (!email) return;
    const id = VISITOR_RE.test(String(vid || "")) ? String(vid) : "";
    const at = Date.now();
    const p = redis().pipeline();
    p.set(`ob:account:${email}`, JSON.stringify({ email, name: name || "", vid: id, at }));
    p.zadd("ob:accounts", { nx: true }, { score: at, member: email });
    await p.exec();
    if (id) {
      const visit = parse(await redis().get(`ob:visit:${id}`)) || { vid: id, first: at, last: at, steps: {}, answers: {}, done: false, emails: [] };
      visit.account = { email, name: name || "", at };
      if (!visit.emails?.includes(email)) visit.emails = [...(visit.emails || []), email].slice(0, 5);
      await redis().set(`ob:visit:${id}`, JSON.stringify(visit), { ex: VISIT_TTL });
      await redis().zadd("ob:visits", { nx: true }, { score: visit.first, member: id });
    }
  } catch (error) {
    console.error("Onboarding account link failed:", error?.message || error);
  }
}

// "Where did you discover Movento?", asked on /success after the purchase
// and its upsell. One answer per buyer: a later one replaces it, the counts
// follow.
export const DISCOVERY_SOURCES = ["instagram", "tiktok", "twitter", "linkedin", "other"];
export async function recordDiscovery(email, source, other) {
  if (!email || !DISCOVERY_SOURCES.includes(source)) return false;
  const note = source === "other" ? String(other || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const key = `disc:${email}`;
  const before = parse(await redis().get(key));
  const at = Date.now();
  const p = redis().pipeline();
  p.set(key, JSON.stringify({ email, source, other: note, at }));
  p.zadd("disc:list", { score: at, member: email });
  if (before?.source !== source) {
    p.hincrby("disc:counts", source, 1);
    if (before?.source) p.hincrby("disc:counts", before.source, -1);
  }
  await p.exec();
  return true;
}

/** Whether this buyer has answered "Où as-tu découvert Movento ?". */
export async function hasDiscovery(email) {
  try { return Boolean(await redis().get(`disc:${email}`)); } catch { return true; }
}

async function discoveryReport(limit) {
  const r = redis();
  const [counts, emails] = await Promise.all([r.hgetall("disc:counts"), r.zrange("disc:list", 0, Math.max(0, limit - 1), { rev: true })]);
  const answers = [];
  for (const email of emails || []) { const d = parse(await r.get(`disc:${email}`)); if (d) answers.push(d); }
  return { counts: Object.fromEntries(DISCOVERY_SOURCES.map((s) => [s, Math.max(0, Number(counts?.[s]) || 0)])), answers };
}

/** For /admin: the funnel, the buyers and whether each did the onboarding. */
export async function onboardingReport({ limit = 200 } = {}) {
  const r = redis();
  const [visits, done, buyersCount, funnel, emails, accountsCount, accountEmails] = await Promise.all([
    r.zcard("ob:visits"), r.zcard("ob:done"), r.zcard("ob:buyers"), r.hgetall("ob:funnel"),
    r.zrange("ob:buyers", 0, Math.max(0, limit - 1), { rev: true }),
    r.zcard("ob:accounts"), r.zrange("ob:accounts", 0, Math.max(0, limit - 1), { rev: true }),
  ]);
  // Everyone who made an account on the onboarding: how far they went, and
  // whether they bought.
  const accounts = [];
  for (const email of accountEmails || []) {
    const a = parse(await r.get(`ob:account:${email}`)) || { email };
    const [visit, bought] = await Promise.all([a.vid ? r.get(`ob:visit:${a.vid}`).then(parse) : null, r.get(`ob:buyer:${email}`).then(parse)]);
    const reached = visit ? OB_STEPS.filter((s) => visit.steps?.[s]) : [];
    accounts.push({
      email, name: a.name || "", at: a.at || null,
      steps: reached, last: reached[reached.length - 1] || "", done: Boolean(visit?.done), answers: visit?.answers || {}, source: visit?.source || "",
      bought: bought ? { plan: bought.plan || "", amount: bought.amount || "", paidAt: bought.paidAt || null } : null,
    });
  }
  const buyers = [];
  for (const email of emails || []) {
    const b = parse(await r.get(`ob:buyer:${email}`)) || { email };
    const visit = b.vid ? parse(await r.get(`ob:visit:${b.vid}`)) : null;
    const reached = visit ? OB_STEPS.filter((s) => visit.steps?.[s]) : [];
    buyers.push({
      email, plan: b.plan || "", amount: b.amount || "", paidAt: b.paidAt || null,
      tracked: Boolean(b.vid),
      onboarding: visit ? { done: Boolean(visit.done), started: visit.first, doneAt: visit.doneAt || null, answers: visit.answers || {}, steps: reached, last: reached[reached.length - 1] || "", source: visit.source || "" } : null,
    });
  }
  const withOnboarding = buyers.filter((b) => b.onboarding).length;
  return {
    visits, done, buyers: buyersCount,
    funnel: Object.fromEntries(OB_STEPS.map((s) => [s, Number(funnel?.[s]) || 0])),
    shown: buyers.length, withOnboarding, withoutOnboarding: buyers.filter((b) => b.tracked && !b.onboarding).length, untracked: buyers.filter((b) => !b.tracked).length,
    list: buyers,
    accountsCount: accountsCount || 0,
    accounts,
    discovery: await discoveryReport(limit),
    refs: await refReport().catch(() => []),
    ab: await abReport().catch(() => null),
  };
}

// Tracked links (movento.dev/?ref=CODE, src/affiliate.js), e.g. one per
// clipper. Any code works, no set-up needed:
//   ref:codes            set of the codes seen
//   ref:stats:<code>     hash: clicks (once per browser session), inapp (taps
//                        landing inside TikTok/Instagram, before the browser), sales, cents
//   ref:uniq:<code>      set of the visitor ids (unique visitors)
//   ref:sales:<code>     list of the sales, newest first (JSON)
//   ref:sale:<payment>   once per payment, so the webhook and the claim count it once
export const REF_RE = /^[a-z0-9_-]{1,64}$/;
export const cleanRef = (code) => String(code || "").trim().toLowerCase().slice(0, 64).replace(/[^a-z0-9_-]/g, "");

export async function recordRefVisit(code, visitor, inapp = false) {
  const ref = cleanRef(code);
  if (!REF_RE.test(ref)) return false;
  const p = redis().pipeline();
  p.sadd("ref:codes", ref);
  if (inapp) {
    p.hincrby(`ref:stats:${ref}`, "inapp", 1);
    await p.exec();
    return true;
  }
  p.hincrby(`ref:stats:${ref}`, "clicks", 1);
  if (VISITOR_RE.test(String(visitor || ""))) p.sadd(`ref:uniq:${ref}`, String(visitor));
  await p.exec();
  return true;
}

// The first payment of a purchase made through a tracked link (the code rides
// on the Mollie payment's metadata). Renewals and options are not counted.
export async function recordRefSale(payment, plan, email) {
  try {
    const ref = cleanRef(payment?.metadata?.ref);
    if (!REF_RE.test(ref) || !payment?.id) return;
    const first = await redis().set(`ref:sale:${payment.id}`, ref, { nx: true, ex: 400 * 86400 });
    if (!first) return;
    const amount = Number(payment?.amount?.value) || 0;
    const sale = { email: email || "", plan: plan || "", amount, at: Date.parse(payment?.paidAt || "") || Date.now() };
    const p = redis().pipeline();
    p.sadd("ref:codes", ref);
    p.hincrby(`ref:stats:${ref}`, "sales", 1);
    p.hincrby(`ref:stats:${ref}`, "cents", Math.round(amount * 100));
    p.lpush(`ref:sales:${ref}`, JSON.stringify(sale));
    p.ltrim(`ref:sales:${ref}`, 0, 199);
    await p.exec();
  } catch (error) {
    console.error("Ref sale failed:", error?.message || error);
  }
}

// The pricing A/B test (shared/pricing-test.js), per variant:
//   ab:<test>:<v>:views   set   visitors who saw the plans
//   ab:<test>:<v>:starts  set   visitors who started a payment
//   ab:<test>:<v>         hash  sales, cents, and sales per plan (plan:<id>)
//   ab:sale:<paymentId>         once per payment
const AB_VARIANTS = ["A", "B"];
const abKey = (v) => `ab:${PRICING_TEST.id}:${v}`;
export async function recordAbView(visitor) {
  if (!PRICING_TEST.active || !VISITOR_RE.test(String(visitor || ""))) return;
  await redis().sadd(`${abKey(pricingVariant(visitor))}:views`, String(visitor));
}
export async function recordAbStart(variant, plan, visitor) {
  try {
    if (!AB_VARIANTS.includes(variant)) return;
    const who = VISITOR_RE.test(String(visitor || "")) ? String(visitor) : `anon-${Date.now()}`;
    await redis().sadd(`${abKey(variant)}:starts`, who);
  } catch (error) {
    console.error("A/B start failed:", error?.message || error);
  }
}
export async function recordAbSale(payment, plan) {
  try {
    const [test, variant] = String(payment?.metadata?.ab || "").split(":");
    if (test !== PRICING_TEST.id || !AB_VARIANTS.includes(variant) || !payment?.id) return;
    const first = await redis().set(`ab:sale:${payment.id}`, variant, { nx: true, ex: 400 * 86400 });
    if (!first) return;
    const p = redis().pipeline();
    p.hincrby(abKey(variant), "sales", 1);
    p.hincrby(abKey(variant), "cents", Math.round((Number(payment?.amount?.value) || 0) * 100));
    p.hincrby(abKey(variant), `plan:${plan || "?"}`, 1);
    await p.exec();
  } catch (error) {
    console.error("A/B sale failed:", error?.message || error);
  }
}
export async function abReport() {
  const r = redis();
  const variants = {};
  for (const v of AB_VARIANTS) {
    const [views, starts, stats] = await Promise.all([r.scard(`${abKey(v)}:views`).catch(() => 0), r.scard(`${abKey(v)}:starts`).catch(() => 0), r.hgetall(abKey(v)).catch(() => null)]);
    const plans = Object.fromEntries(Object.entries(stats || {}).filter(([k]) => k.startsWith("plan:")).map(([k, n]) => [k.slice(5), Number(n) || 0]));
    variants[v] = { views: Number(views) || 0, starts: Number(starts) || 0, sales: Number(stats?.sales) || 0, revenue: (Number(stats?.cents) || 0) / 100, plans };
  }
  return { id: PRICING_TEST.id, active: PRICING_TEST.active, started: PRICING_TEST.started, variants };
}

export async function refReport() {
  const codes = (await redis().smembers("ref:codes")) || [];
  const rows = [];
  for (const ref of codes) {
    const stats = (await redis().hgetall(`ref:stats:${ref}`)) || {};
    const uniques = await redis().scard(`ref:uniq:${ref}`).catch(() => 0);
    const sales = ((await redis().lrange(`ref:sales:${ref}`, 0, 49)) || []).map(parse).filter(Boolean);
    rows.push({ ref, inapp: Number(stats.inapp) || 0, clicks: Number(stats.clicks) || 0, uniques: Number(uniques) || 0, sales: Number(stats.sales) || 0, revenue: (Number(stats.cents) || 0) / 100, list: sales });
  }
  return rows.sort((a, b) => b.revenue - a.revenue || b.clicks - a.clicks);
}
