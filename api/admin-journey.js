// The journey of the studio's users, behind /admin.
//
// GET                  -> { users, total, offset, more }: the users, last active
//                         first, each with its plan, what it holds (searches,
//                         prospects, sites) and how far it went (`steps`, see
//                         STEPS). ?limit (100) and ?offset page through them;
//                         ?q keeps the emails that contain it.
// GET ?onboarding=1    -> the onboarding's funnel and the buyers, each with
//                         whether they went through it (api/_onboarding-track.js).
// GET ?refs=1          -> the tracked links; ?ref=CODE: one in full (api/_refs.js).
// GET ?email=          -> one user in full: the account, the questionnaire's
//                         answers, the sites, the prospects, the steps with
//                         the day each was reached, and `events`, newest
//                         first (api/_journey.js).
//
// The events are written from the day this went live. What a user did before
// is rebuilt from what the studio stores anyway (the account, the searches,
// the prospects, the sites): those events carry `old: true`, and hold a day
// but not everything a written one says.
//
// ADMIN_TOKEN-gated like the rest of /admin: this shows what each customer
// does.
import { Redis } from "@upstash/redis";
import { isAdminRequest } from "./_admin.js";
import { onboardingReport } from "./_onboarding-track.js";
import { refDetail, refReport } from "./_refs.js";
import { normalizeEmail } from "./_shared.js";
import { effectivePlan, getSaasAccount, getUsage } from "./_saas.js";
import { JOURNEY_MAX, readFirsts, readJourney } from "./_journey.js";
import { asObject, getOnboarding, listProspects, listSites, siteUrl } from "./_saas-sites.js";

// How far a user went, in the order the studio leads through.
const STEPS = [
  { id: "signup", label: "Inscription" },
  { id: "onboarding", label: "Questionnaire" },
  { id: "search", label: "Recherche" },
  { id: "prospect", label: "Prospect enregistré" },
  { id: "site", label: "Site créé" },
  { id: "generated", label: "Site écrit par l'IA" },
  { id: "outreach", label: "Messages ouverts" },
  { id: "published", label: "Site en ligne" },
  { id: "paid", label: "Abonnement payé" },
];

const ms = (iso) => { const t = Date.parse(iso || ""); return Number.isFinite(t) ? t : null; };
const earliest = (...times) => { const xs = times.filter((t) => Number.isFinite(t) && t > 0); return xs.length ? Math.min(...xs) : null; };

// Every account of before the journeys, put in the users' list once.
async function backfillUsers(redis) {
  if (await redis.get("saas:users:backfilled")) return;
  let cursor = "0";
  const keys = [];
  for (let i = 0; i < 60; i++) {
    const [next, found] = await redis.scan(cursor, { match: "saas:acct:*", count: 500 });
    keys.push(...found);
    cursor = String(next);
    if (cursor === "0") break;
  }
  for (let i = 0; i < keys.length; i += 200) {
    const part = keys.slice(i, i + 200);
    const accounts = (await redis.mget(...part)).map(asObject);
    const members = part.map((key, n) => ({ score: ms(accounts[n]?.updatedAt) || ms(accounts[n]?.createdAt) || 1, member: key.slice("saas:acct:".length) })).filter((m) => m.member);
    if (members.length) await redis.zadd("saas:users", { nx: true }, ...members);
  }
  if (cursor === "0") await redis.set("saas:users:backfilled", new Date().toISOString());
}

async function listUsers(redis, { limit, offset, q }) {
  await backfillUsers(redis).catch((error) => console.error("Journey backfill failed:", error?.message));
  const total = Number(await redis.zcard("saas:users")) || 0;
  // A filter reads the whole list (capped): the emails are its only index.
  const flat = q
    ? await redis.zrange("saas:users", 0, 4999, { rev: true, withScores: true })
    : await redis.zrange("saas:users", offset, offset + limit - 1, { rev: true, withScores: true });
  let rows = [];
  for (let i = 0; i < flat.length; i += 2) rows.push({ email: String(flat[i]), lastAt: Number(flat[i + 1]) || null });
  let matched = total;
  if (q) {
    rows = rows.filter((r) => r.email.includes(q));
    matched = rows.length;
    rows = rows.slice(offset, offset + limit);
  }
  if (!rows.length) return { users: [], total, matched, offset, more: false };

  const p = redis.pipeline();
  for (const r of rows) {
    p.get(`saas:acct:${r.email}`);
    p.hgetall(`saas:journey:first:${r.email}`);
    p.llen(`saas:searches:${r.email}`);
    p.hlen(`saas:prospects:${r.email}`);
    p.scard(`saas:sites:${r.email}`);
    p.exists(`saas:onboarding:${r.email}`);
  }
  const out = await p.exec();
  const users = rows.map((r, i) => {
    const [acct, firstRaw, searches, prospects, sites, onboarded] = out.slice(i * 6, i * 6 + 6);
    const account = asObject(acct);
    const first = firstRaw && typeof firstRaw === "object" ? firstRaw : {};
    const plan = effectivePlan(account);
    const done = {
      signup: true,
      onboarding: Boolean(Number(onboarded)) || Boolean(first.onboarding),
      search: Number(searches) > 0 || Boolean(first.search),
      prospect: Number(prospects) > 0 || Boolean(first["prospect-add"]),
      site: Number(sites) > 0 || Boolean(first["site-create"]),
      generated: Boolean(first["site-generate"]),
      outreach: Boolean(first.outreach),
      published: Boolean(first["site-publish"]),
      paid: plan.id !== "free" || Boolean(first.paid),
    };
    return {
      email: r.email,
      lastAt: r.lastAt,
      studio: Boolean(account),
      createdAt: account?.createdAt || null,
      plan: plan.id,
      planName: plan.name,
      granted: Boolean(account?.adminGrant) && plan.id !== "free",
      searches: Number(searches) || 0,
      prospects: Number(prospects) || 0,
      sites: Number(sites) || 0,
      walls: Boolean(first.wall),
      // Rebuilt from what is stored for a user of before the journeys: a
      // site written or put online then is only told by the user's own page.
      steps: STEPS.map((s) => Boolean(done[s.id])),
    };
  });
  return { users, total, matched, offset, more: offset + rows.length < matched };
}

async function userJourney(redis, email) {
  const [account, onboarding, usage, sites, prospects, searchesRaw, events, firsts, lastAt] = await Promise.all([
    getSaasAccount(email),
    getOnboarding(email),
    getUsage(email),
    listSites(email),
    listProspects(email),
    redis.lrange(`saas:searches:${email}`, 0, 59),
    readJourney(email),
    readFirsts(email),
    redis.zscore("saas:users", email),
  ]);
  const searches = (searchesRaw || []).map(asObject).filter(Boolean);
  const plan = effectivePlan(account);

  // What happened before the first written event, as far as the stored
  // records tell.
  // A record written within the minute before it is the same action as that
  // first event (an account is stored, then its sign-up is written).
  const since = events.length ? events[events.length - 1].t : Infinity;
  const old = [];
  const past = (t, k, data) => { if (Number.isFinite(t) && t < since - 60000) old.push({ t, k, old: true, ...data }); };
  past(ms(account?.createdAt), "signup", {});
  past(ms(onboarding?.savedAt), "onboarding", {});
  for (const s of searches) past(ms(s.at), "search", { trade: s.trade, city: s.city, count: s.count });
  for (const p of prospects) past(ms(p.createdAt), "prospect-add", { name: p.name, trade: p.trade, city: p.city });
  for (const s of sites) {
    past(ms(s.createdAt), "site-create", { site: s.id, name: s.data?.name, trade: s.trade, template: s.template });
    past(ms(s.generatedAt), "site-generate", { site: s.id, name: s.data?.name, template: s.template });
    if (s.published) past(ms(s.publishedAt), "site-publish", { site: s.id, name: s.data?.name, url: siteUrl(s.slug) });
  }
  const all = [...events, ...old].sort((a, b) => b.t - a.t);

  const firstOf = (kind) => { const xs = all.filter((e) => e.k === kind); return xs.length ? xs[xs.length - 1].t : null; };
  const at = {
    signup: earliest(ms(account?.createdAt), firsts.signup, firstOf("signup")),
    onboarding: earliest(ms(onboarding?.savedAt), firsts.onboarding),
    search: earliest(firsts.search, firstOf("search")),
    prospect: earliest(firsts["prospect-add"], firstOf("prospect-add")),
    site: earliest(firsts["site-create"], firstOf("site-create")),
    generated: earliest(firsts["site-generate"], firstOf("site-generate")),
    outreach: earliest(firsts.outreach),
    published: earliest(firsts["site-publish"], firstOf("site-publish")),
    paid: earliest(firsts.paid),
  };
  // Done without a known day: the record is there, not when it came.
  const done = {
    signup: Boolean(account) || Boolean(at.signup),
    onboarding: Boolean(onboarding) || Boolean(at.onboarding),
    search: searches.length > 0 || Boolean(at.search),
    prospect: prospects.length > 0 || Boolean(at.prospect),
    site: sites.length > 0 || Boolean(at.site),
    generated: sites.some((s) => s.htmlAt) || Boolean(at.generated),
    outreach: Boolean(at.outreach),
    published: sites.some((s) => s.published) || Boolean(at.published),
    paid: plan.id !== "free" || Boolean(at.paid),
  };

  const byStage = {};
  for (const p of prospects) byStage[p.stage || "new"] = (byStage[p.stage || "new"] || 0) + 1;
  const { savedAt, ...answers } = onboarding || {};

  return {
    email,
    studio: Boolean(account),
    lastAt: Number(lastAt) || (all[0]?.t ?? null),
    account: account ? { plan: account.plan, until: account.until || null, createdAt: account.createdAt || null, founder: Boolean(account.founder), granted: Boolean(account.adminGrant), cancelledAt: account.cancelledAt || null, subscribed: Boolean(account.subscriptionId) } : null,
    plan: { id: plan.id, name: plan.name, price: plan.price, limits: { searches: plan.searches, sites: plan.sites, assistant: plan.assistant } },
    usage,
    onboarding: onboarding ? { savedAt: savedAt || null, answers } : null,
    counts: { searches: searches.length, prospects: prospects.length, sites: sites.length, published: sites.filter((s) => s.published).length, byStage },
    sites: sites.map((s) => ({ id: s.id, name: s.data?.name || "", city: s.data?.city || "", trade: s.trade, template: s.template, published: Boolean(s.published), written: Boolean(s.htmlAt), url: siteUrl(s.slug), domain: s.domain || "", generations: Number(s.generations) || 0, createdAt: s.createdAt || null, updatedAt: s.updatedAt || null })),
    prospects: prospects.slice(0, 200).map((p) => ({ name: p.name, trade: p.trade, city: p.city, stage: p.stage || "new", site: Boolean(p.siteId), createdAt: p.createdAt || null, updatedAt: p.updatedAt || null })),
    steps: STEPS.map((s) => ({ id: s.id, label: s.label, done: Boolean(done[s.id]), at: at[s.id] || null })),
    events: all,
    // Written events are kept up to JOURNEY_MAX; `since` is the first of them.
    writtenSince: Number.isFinite(since) ? since : null,
    full: events.length < JOURNEY_MAX,
  };
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  if (!(await isAdminRequest(req))) return res.status(401).json({ error: "Non autorisé." });

  try {
    const redis = Redis.fromEnv();
    // ?onboarding=1: who did the onboarding, and the buyers with it or not.
    if (req.query?.onboarding) return res.json(await onboardingReport({ limit: Math.min(Math.max(Number(req.query?.limit) || 200, 1), 500) }));
    if (req.query?.refs) return res.json({ refs: await refReport() });
    if (req.query?.ref) return res.json(await refDetail(req.query.ref));
    const email = normalizeEmail(req.query?.email);
    if (email) return res.json(await userJourney(redis, email));
    const limit = Math.min(Math.max(Number(req.query?.limit) || 100, 1), 300);
    const offset = Math.max(Number(req.query?.offset) || 0, 0);
    const q = String(req.query?.q || "").trim().toLowerCase().slice(0, 80);
    return res.json({ steps: STEPS, ...(await listUsers(redis, { limit, offset, q })) });
  } catch (error) {
    console.error("Admin journey failed:", error);
    return res.status(500).json({ error: "Lecture impossible." });
  }
}
