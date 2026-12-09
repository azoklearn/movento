// The studio's accounts: which plan an email is on, and what it has used this
// month. Plans and quotas come from shared/saas-config.js.
//
//   saas:acct:<email>                   { email, plan, until, subscriptionId, customerId, createdAt, updatedAt }
//   saas:usage:<email>:<YYYY-MM>        hash { searches, sites, assistant }  (Paris month)
//
// A paid plan holds until `until` (each paid month moves it on, plus a few
// days' grace, like the prompt subscription); past it the account is on the
// free plan again, with nothing deleted.
import { Redis } from "@upstash/redis";
import { LEGACY_SAAS_PLANS, SAAS_PLANS } from "../shared/saas-config.js";

const redis = () => Redis.fromEnv();
const asObject = (value) => { if (typeof value !== "string") return value || null; try { return JSON.parse(value); } catch { return null; } };
export const parisMonth = (now = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" }).format(new Date(now)).slice(0, 7);

export async function getSaasAccount(email) {
  return asObject(await redis().get(`saas:acct:${email}`));
}

// Created on sign-up, on the free plan. Never overwrites an account.
export async function createSaasAccount(email) {
  const now = new Date().toISOString();
  await redis().set(`saas:acct:${email}`, { email, plan: "free", until: null, createdAt: now, updatedAt: now }, { nx: true });
  return getSaasAccount(email);
}

export async function setSaasPlan(email, plan, fields = {}) {
  const current = (await getSaasAccount(email)) || { email, createdAt: new Date().toISOString() };
  const next = { ...current, ...fields, plan, updatedAt: new Date().toISOString() };
  await redis().set(`saas:acct:${email}`, next);
  return next;
}

// Back to free (refund, chargeback, end of subscription). Sites stay; those
// over the free plan's limit go offline when they are next checked.
export async function clearSaasPlan(email) {
  const current = await getSaasAccount(email);
  if (!current) return null;
  return setSaasPlan(email, "free", { until: null, subscriptionId: null });
}

// The plan the account is on right now.
export function effectivePlan(account, now = Date.now()) {
  if (!account || !SAAS_PLANS[account.plan] || account.plan === "free") return SAAS_PLANS.free;
  if (account.until && now > Date.parse(account.until)) return SAAS_PLANS.free;
  // Taken before the Studio's plans: the quotas it was sold with.
  if (!account.v2 && LEGACY_SAAS_PLANS[account.plan]) return LEGACY_SAAS_PLANS[account.plan];
  return SAAS_PLANS[account.plan];
}

export async function getUsage(email, now = Date.now()) {
  const raw = (await redis().hgetall(`saas:usage:${email}:${parisMonth(now)}`)) || {};
  return { searches: Number(raw.searches) || 0, sites: Number(raw.sites) || 0, assistant: Number(raw.assistant) || 0 };
}

// Takes one unit of `kind` ("searches", "sites" or "assistant") from this month's quota.
// Counted first and given back when over, so two tabs cannot both take the
// last one. Returns { ok, used, limit }.
export async function consumeQuota(email, kind, plan, now = Date.now()) {
  const limit = Number(plan?.[kind]) || 0;
  const key = `saas:usage:${email}:${parisMonth(now)}`;
  const r = redis();
  const used = await r.hincrby(key, kind, 1);
  if (used === 1) await r.expire(key, 40 * 86400);
  if (used > limit) {
    await r.hincrby(key, kind, -1);
    return { ok: false, used: used - 1, limit };
  }
  return { ok: true, used, limit };
}

export async function refundQuota(email, kind, now = Date.now()) {
  const key = `saas:usage:${email}:${parisMonth(now)}`;
  const left = await redis().hincrby(key, kind, -1);
  if (left < 0) await redis().hset(key, { [kind]: 0 });
}
