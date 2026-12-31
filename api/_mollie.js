// What the Mollie webhook and the post-payment email claim share: finding who
// a payment belongs to, setting up its subscription, and turning a paid
// payment into access. Kept apart from both so the two paths grant the same
// way.
//
// Three subscriptions can be on a customer: the month, 3 months and the year.
// Each first payment sets up its own interval, and every payment opens the
// catalogue for that many months plus the grace days. A member has one at a
// time: taking another stops the one it replaces.
//
// Who a payment belongs to. The buyer gives their email AFTER paying (asking
// before was friction), so a payment can be paid with no email known yet.
// It then belongs to whoever comes back with its claim code (api/mollie-
// claim.js), which records the email against the payment here.
import { Redis } from "@upstash/redis";
import { linkBuyer, recordAbSale } from "./_onboarding-track.js";
import { trackRefPayment } from "./_refs.js";
import { markOrderPaid, unlockRequest } from "./_custom.js";
import {
  MOLLIE_PACK_SIZES,
  MOLLIE_PLAN_LABELS,
  MOLLIE_PLAN_MONTHS,
  MOLLIE_PRICES,
  LIFETIME_PLANS,
  mollieAccessRecord,
  mollieAccessUntil,
  mollieApi,
  mollieRefusal,
  mollieSubscriptionPlans,
  normalizeEmail,
  parseAddons,
  redisCreditCustomPrompts,
  redisGrantAddons,
  redisAddPromptCredit,
  redisGivePrompt,
  redisGetAccessRecord,
  redisSetAccess,
  notifyTelegramOnce,
} from "./_shared.js";
import { SOLO } from "../shared/prompt-pricing.js";
import { isSaasMolliePlan } from "../shared/saas-config.js";
import { grantSaasPayment, saasMolliePlanFromDescription } from "./_saas-billing.js";

const redis = () => Redis.fromEnv();

// Mollie wants a calendar date for the subscription's first charge: one
// period after the payment that stored the card.
export function nextChargeDate(from, months = 1) {
  const d = new Date(from || Date.now());
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

// Which plan a payment is for. A first payment carries it in its metadata; a
// renewal is created by Mollie from the subscription, so it is looked up from
// the subscription: remembered when we created it, else read from Mollie
// (its metadata, or its interval). The month is the last resort, since every
// subscription made before the 3-month and yearly plans was the month.
export async function planOfPayment(payment) {
  const meta = payment.metadata?.plan;
  if (meta) return meta;
  if (!payment.subscriptionId) return "";
  const known = await redis().get(`mollie:subplan:${payment.subscriptionId}`).catch(() => null);
  if (known) return String(known);
  // A studio renewal carries its subscription's description.
  const studio = saasMolliePlanFromDescription(payment.description);
  if (studio) return studio;
  if (payment.customerId) {
    try {
      const sub = await mollieApi(`/customers/${encodeURIComponent(payment.customerId)}/subscriptions/${encodeURIComponent(payment.subscriptionId)}`);
      const fromInterval = { "1 month": "m1", "3 months": "m3", "12 months": "m12", "1 year": "m12" }[String(sub.interval || "").trim()];
      const plan = sub.metadata?.plan || saasMolliePlanFromDescription(sub.description) || (sub.metadata?.studio ? "" : fromInterval);
      if (plan) {
        await redis().set(`mollie:subplan:${payment.subscriptionId}`, plan).catch(() => {});
        return plan;
      }
    } catch (error) {
      console.error("Mollie subscription lookup failed:", payment.subscriptionId, error);
    }
  }
  return "m1";
}

export async function claimedEmail(paymentId) {
  try { return normalizeEmail(await redis().get(`mollie:claimed:${paymentId}`)); } catch { return ""; }
}

// The payment's email, from wherever it is known: given at checkout,
// claimed after it, or known for the customer from an earlier claim (which
// is how a monthly charge, created by Mollie with no metadata of ours, finds
// its subscriber).
export async function emailForPayment(payment) {
  const fromMeta = normalizeEmail(payment.metadata?.email);
  if (fromMeta) return fromMeta;
  const claimed = await claimedEmail(payment.id);
  if (claimed) return claimed;
  if (!payment.customerId) return "";
  try {
    const known = normalizeEmail(await redis().get(`mollie:customer-email:${payment.customerId}`));
    if (known) return known;
  } catch {}
  try {
    const customer = await mollieApi(`/customers/${encodeURIComponent(payment.customerId)}`);
    return normalizeEmail(customer.email);
  } catch {
    return "";
  }
}

export async function wasRefunded(paymentId) {
  try { return Boolean(await redis().get(`mollierefund:${paymentId}`)); } catch { return false; }
}

// The subscription for a first payment, created once even if Mollie calls
// twice at the same moment: a short lock, released if creation fails so the
// retry can try again.
export async function ensureSubscription(payment, email) {
  // Lifetime is paid "first" too, only to keep the card for the one-click
  // options: never a subscription. (No plan at all is the oldest month.)
  if (payment.metadata?.plan && !mollieSubscriptionPlans.has(payment.metadata.plan)) return null;
  const plan = mollieSubscriptionPlans.has(payment.metadata?.plan) ? payment.metadata.plan : "m1";
  const months = MOLLIE_PLAN_MONTHS[plan];
  const r = redis();
  const doneKey = `mollie:subfor:${payment.id}`;
  const existing = await r.get(doneKey).catch(() => null);
  if (existing) return String(existing);
  const lock = `mollie:sublock:${payment.id}`;
  const got = await r.set(lock, 1, { nx: true, ex: 60 }).catch(() => "OK");
  if (!got) throw new Error("subscription creation already in progress");
  try {
    const sub = await mollieApi(`/customers/${encodeURIComponent(payment.customerId)}/subscriptions`, {
      method: "POST",
      body: {
        // The plan's price the first payment was made at, so the renewals
        // charge the same, without the options paid once with it. A month
        // taken at the win-back price keeps that price every month.
        amount: { currency: payment.amount?.currency || "EUR", value: payment.metadata?.base ? Number(payment.metadata.base).toFixed(2) : payment.metadata?.addons ? MOLLIE_PRICES[plan] : payment.amount?.value || MOLLIE_PRICES[plan] },
        interval: months === 1 ? "1 month" : `${months} months`,
        startDate: nextChargeDate(payment.paidAt, months),
        description: `Movento — ${MOLLIE_PLAN_LABELS[plan]}`,
        webhookUrl: payment.webhookUrl,
        metadata: { plan, ...(email ? { email } : {}), ...(payment.metadata?.fairUse === "1" ? { fairUse: "1" } : {}) },
      },
    });
    await r.set(doneKey, sub.id).catch(() => {});
    await r.set(`mollie:subplan:${sub.id}`, plan).catch(() => {});
    return sub.id;
  } catch (error) {
    // In dollars and refused: the buyer has paid, so the access opens for the
    // time paid, and the owner sorts the renewal out.
    if ((payment.amount?.currency || "EUR") === "EUR" || !mollieRefusal(error)) throw error;
    console.error("Mollie refused a subscription in dollars:", error?.message || error);
    await notifyTelegramOnce(`usd-sub-refused:${payment.id}`, `⚠️ Mollie a refusé le renouvellement automatique en ${payment.amount.currency} de ${email || payment.id}.\nSon accès est ouvert pour la durée payée, mais il ne sera pas renouvelé tout seul.\n${String(error?.message || error).slice(0, 300)}`).catch(() => {});
    return null;
  } finally {
    await r.del(lock).catch(() => {});
  }
}

// No further charge from a subscription. True once Mollie has it cancelled,
// already gone included.
async function stopSubscription({ customerId, subscriptionId }) {
  try {
    await mollieApi(`/customers/${encodeURIComponent(customerId)}/subscriptions/${encodeURIComponent(subscriptionId)}`, { method: "DELETE" });
    return true;
  } catch (error) {
    if (/canceled|not found|404|410/i.test(String(error?.message)) || [404, 410].includes(error?.status)) return true;
    console.error("Stopping a subscription failed:", subscriptionId, error);
    return false;
  }
}

// Lifetime, or another subscription, bought by who has one already: that one
// stops with the purchase, or they would go on paying for both. What it was is
// kept (`replaced`), to be given back if the new one is refunded; `stopping`
// stays on the record until Mollie has answered, so the next call for the
// payment tries again. `running`: the subscription this purchase replaces, if
// any; `taken`: what was bought, for the owner's notice.
async function grantInstead(payment, email, previous, running, fresh, taken) {
  const again = previous?.transactionId === payment.id;
  const stopping = running?.provider === "mollie" && running.subscriptionId && running.customerId && !running.cancelScheduled
    ? { customerId: running.customerId, subscriptionId: running.subscriptionId }
    : previous?.stopping;
  const replaced = running?.provider === "mollie" ? running : again ? previous.replaced : null;
  const record = replaced ? { ...fresh, replaced } : fresh;
  await redisSetAccess(email, stopping ? { ...record, stopping } : record);
  if (stopping) {
    if (await stopSubscription(stopping)) await redisSetAccess(email, record);
    else await notifyTelegramOnce(`sub-not-stopped:${stopping.subscriptionId}`, `⚠️ ${email} vient de prendre ${taken}, mais son abonnement d'avant n'a pas pu être arrêté chez Mollie.\nAnnule-le à la main dans Mollie (${stopping.subscriptionId}), sinon il continuera d'être prélevé.`).catch(() => {});
  }
  // Billed elsewhere: this site cannot stop it. (An access given from /admin
  // bills nobody.)
  const given = /^admin_grant_/.test(String(running?.plan || "")) && !running.membershipId;
  if (running && running.provider !== "mollie" && !running.cancelScheduled && !given) {
    await notifyTelegramOnce(`sub-elsewhere:${payment.id}`, `⚠️ ${email} vient de prendre ${taken} et avait un abonnement ${running.provider || "ailleurs"}.\nIl faut l'arrêter à la main, sinon il continuera d'être prélevé.`).catch(() => {});
  }
}
const TAKEN = { lifetime: "l'accès à vie", m12: "l'abonnement annuel", m3: "l'abonnement 3 mois", m1: "l'abonnement mensuel" };

async function grantLifetime(payment, email, previous) {
  const again = previous?.transactionId === payment.id;
  const fresh = mollieAccessRecord({ kind: "lifetime", paymentId: payment.id, customerId: payment.customerId }, again && previous.grantedAt ? { grantedAt: previous.grantedAt } : {});
  await grantInstead(payment, email, previous, previous?.type === "subscription" ? previous : null, fresh, TAKEN.lifetime);
}

// A subscription's payment, first or renewal: the access runs to the end of
// what it pays for.
async function grantSubscription(payment, email, previous, kind, subscriptionId) {
  const paidAt = new Date(payment.paidAt || Date.now());
  const until = (plan) => Date.parse(mollieAccessUntil(MOLLIE_PLAN_MONTHS[plan] || 1, paidAt));
  // The subscription this email is on, set up or renewed by another payment
  // than this one; `other` when it is not this payment's own.
  const current = previous?.type === "subscription" && previous.transactionId !== payment.id ? previous : null;
  const other = current && !(current.provider === "mollie" && current.subscriptionId === subscriptionId) ? current : null;
  // It runs for longer than what this payment opens (the 3 months taken over
  // the year, an old payment Mollie tells of again), or it is running and this
  // is an older subscription charged once more: it stays as it is, and the
  // subscription behind this payment stops.
  const runsTo = current?.provider === "mollie" ? Date.parse(current.accessUntil) : 0;
  if (runsTo > until(kind) || (other && payment.subscriptionId && runsTo > Date.now())) {
    if (!other) return subscriptionId;
    if (subscriptionId && payment.customerId) await stopSubscription({ customerId: payment.customerId, subscriptionId });
    // Paid after the one that stays: that money bought nothing.
    if (until(other.kind) > runsTo) await notifyTelegramOnce(`paid-twice:${payment.id}`, `⚠️ ${email} est déjà sur ${TAKEN[other.kind] || "un abonnement"} et vient de payer ${payment.amount?.value} ${payment.amount?.currency} pour ${TAKEN[kind]}.\nSon abonnement en cours reste, l'autre est arrêté. Ce paiement est à rembourser dans Mollie (${payment.id}).`).catch(() => {});
    return null;
  }
  const fresh = mollieAccessRecord({ kind, paymentId: payment.id, customerId: payment.customerId, subscriptionId, accessUntil: mollieAccessUntil(MOLLIE_PLAN_MONTHS[kind], paidAt) }, {
    ...(previous?.provider === "mollie" && previous.grantedAt ? { grantedAt: previous.grantedAt } : {}),
    // The 3 months: 3 copies a day (hasFairUse). Read from the payment (the
    // first one, or a renewal carrying the subscription's metadata), else kept
    // from the same subscription's record.
    ...(payment.metadata?.fairUse === "1" || (previous?.fairUse && previous.subscriptionId && previous.subscriptionId === subscriptionId) ? { fairUse: true } : {}),
  });
  await grantInstead(payment, email, previous, other, fresh, TAKEN[kind]);
  return subscriptionId;
}

// A paid payment, turned into access for `email`. Idempotent: called again
// for the same payment it writes the same record.
export async function grantPaid(payment, email) {
  const plan = await planOfPayment(payment);
  // Studio plans (api/_saas-billing.js): no library access.
  if (isSaasMolliePlan(plan)) {
    const studio = await grantSaasPayment(payment, email);
    return { plan, renewal: studio.renewal, subscriptionId: null, studio: true };
  }
  // Bought through a tracked link (?ref=CODE), or by someone one brought:
  // counted for that link. An option charged in one click is "recurring" for
  // Mollie, not a renewal.
  await trackRefPayment(payment, plan, email, plan !== "addons" && plan !== "mcp" && (payment.sequenceType === "recurring" || Boolean(payment.subscriptionId)));
  // A prompt made to order bought on its own: no library access, the brief
  // joins the requests to deliver (api/_custom.js). `unlock`: one already
  // written, opened after its preview (api/addons.js).
  if (plan === "custom_order") {
    if (payment.metadata?.unlock) {
      await unlockRequest(redis(), String(payment.metadata.unlock), payment.id);
      return { plan, renewal: false };
    }
    await markOrderPaid(redis(), String(payment.metadata?.order || ""), payment.id);
    return { plan, renewal: false };
  }
  // The MCP option (api/mcp.js): kept for the email, the access untouched.
  if (plan === "mcp") {
    await redis().set(`mcp:owner:${email}`, payment.id);
    return { plan, renewal: false };
  }
  const previous = await redisGetAccessRecord(email);
  const renewal = payment.sequenceType === "recurring" || Boolean(payment.subscriptionId);
  // Remembered for the customer, so the monthly charges that follow find
  // their subscriber without asking Mollie each time.
  // And the other way: the options bought after (the upsell) are paid as this
  // same Mollie customer, so its checkout offers the card already saved.
  if (payment.customerId) {
    await redis().set(`mollie:customer-email:${payment.customerId}`, email).catch(() => {});
    await redis().set(`mollie:customer:${email}`, payment.customerId).catch(() => {});
  }

  // Who bought, and did they go through the onboarding (api/_onboarding-track.js):
  // the first payment of the prompts, not a renewal nor an option.
  if (!renewal && plan !== "addons") await linkBuyer(email, payment, plan);
  // Counted for its variant of the pricing A/B test (shared/pricing-test.js).
  if (!renewal && plan !== "addons") await recordAbSale(payment, plan);

  // A pack: its prompts credited once per payment, whoever calls first (the
  // webhook or the claim). The credits are spent on /choose. A prompt sold on its
  // own is already chosen: it opens at once.
  if (MOLLIE_PACK_SIZES[plan]) {
    if (plan === SOLO.plan) await redisGivePrompt(email, payment.metadata?.file || SOLO.file, payment.id);
    const first = await redis().set(`mollie:packdone:${payment.id}`, email, { nx: true });
    if (first && plan !== SOLO.plan) await redisAddPromptCredit(email, MOLLIE_PACK_SIZES[plan]);
    // Kept for the upgrade to lifetime (/upgrade), which takes off what the
    // packs cost: the payment, whatever customer Mollie filed it under.
    await redis().hset(`mollie:packpaid:${email}`, { [payment.id]: String(payment.amount?.value || "") }).catch(() => {});
    return { plan, renewal: false };
  }

  // Options bought afterwards (plan "addons"): added to what the email holds,
  // the access itself untouched.
  if (plan === "addons") {
    const addons = parseAddons(payment.metadata?.addons);
    await redisGrantAddons(email, addons);
    await redisCreditCustomPrompts(email, addons, payment.id);
    return { plan, renewal: false, addons };
  }

  if (LIFETIME_PLANS.has(plan)) {
    // Both lifetime plans are stored as "lifetime"; lifetime_plus carries
    // every option in its metadata, granted just below.
    await grantLifetime(payment, email, previous);
    // The add-ons paid for in the same payment (a set: granting twice is the
    // same as once).
    const addons = parseAddons(payment.metadata?.addons);
    await redisGrantAddons(email, addons);
    await redisCreditCustomPrompts(email, addons, payment.id);
    return { plan, renewal, addons };
  }
  // Options paid with the first month: kept by the email (a set, so granting
  // twice is the same as once).
  if (payment.metadata?.addons) {
    await redisGrantAddons(email, parseAddons(payment.metadata.addons));
    await redisCreditCustomPrompts(email, payment.metadata.addons, payment.id);
  }
  const subscriptionId = payment.subscriptionId || (payment.sequenceType === "first" ? await ensureSubscription(payment, email) : previous?.subscriptionId || null);
  // A lifetime member keeps the lifetime. Charged again by a subscription that
  // should have stopped: it stops now, and the owner knows what to give back.
  if (previous?.kind === "lifetime") {
    if (payment.subscriptionId && payment.customerId) {
      await stopSubscription({ customerId: payment.customerId, subscriptionId: payment.subscriptionId });
      if (Date.parse(payment.paidAt || payment.createdAt || 0) > Date.parse(previous.grantedAt || 0)) await notifyTelegramOnce(`charged-after-lifetime:${payment.id}`, `⚠️ ${email} a l'accès à vie et vient quand même d'être prélevé de ${payment.amount?.value} ${payment.amount?.currency} par son ancien abonnement.\nL'abonnement est arrêté. Ce paiement est à rembourser dans Mollie (${payment.id}).`).catch(() => {});
    }
    return { plan, renewal, subscriptionId };
  }
  const kind = mollieSubscriptionPlans.has(plan) ? plan : "m1";
  return { plan, renewal, subscriptionId: await grantSubscription(payment, email, previous, kind, subscriptionId) };
}
