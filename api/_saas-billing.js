// The studio's monthly plans, paid with Mollie. The optional one-time library
// purchase on a first payment also grants a lifetime prompt access record.
//
//   checkout      first payment (sequenceType "first") that stores the card
//   paid (first)  plan granted for a month + grace, subscription created once;
//                 a previous studio subscription (plan switch) is cancelled
//   paid (renew)  plan extended a month
//   refund/chargeback  back to free, subscription cancelled
//
//   saas:subfor:<paymentId>   the subscription made for a first payment
//   saas:sublock:<paymentId>  short lock while making it
//   mollie:subplan:<subId>    the studio Mollie plan, read by planOfPayment
//   saas:founder:<email>      "1"/"0": prompt-library access, cached 10 min
//                             for `me` (checkout always asks afresh)
//
// Founding members and people adding the lifetime library pay FOUNDER_DISCOUNT
// % less. The library choice comes from checkout; existing membership is
// decided here from the session's email, never from the request. The
// checkout charges the discounted price and writes { founder: "1", base,
// discount } in the payment's metadata; the subscription made from that
// payment charges the same discounted price every month, with the same
// metadata, and the account remembers `founder: true` while that
// subscription lasts, so a change of plan keeps the discount.
import { Redis } from "@upstash/redis";
import { randomBytes } from "node:crypto";
import { FOUNDER_DISCOUNT, PAID_PLANS, PROMO, SAAS_MOLLIE_PLAN, SAAS_PLANS, STUDIO_LIBRARY_ADDON, discountedPrice, referencePrice, saasPlanOfMollie } from "../shared/saas-config.js";
import { clearSaasPlan, effectivePlan, getSaasAccount, setSaasPlan } from "./_saas.js";
import { note, noteOnce } from "./_journey.js";
import { CHECKOUT_PROVIDER, customerAccessLevel, mollieAccessRecord, mollieAccessUntil, mollieApi, mollieReady, mollieTestMode, normalizeEmail, notifyTelegramOnce, redisClearAccess, redisGetAccessRecord, redisSetAccess } from "./_shared.js";
import { nextChargeDate, planOfPayment } from "./_mollie.js";

const redis = () => Redis.fromEnv();
const price = (plan) => Number(SAAS_PLANS[plan].price).toFixed(2);
const money = (amount) => `${Number(amount?.value || 0).toFixed(2).replace(".", ",")} €`;
const description = (plan, founder = false) => `movento.dev — Studio ${SAAS_PLANS[plan].name} (mensuel${founder ? `, membre fondateur −${FOUNDER_DISCOUNT} %` : ""})`;
const comma = (n) => Number(n).toFixed(2).replace(/\.00$/, "").replace(".", ",");

// ---------- the welcome offer (PROMO, shared/saas-config.js) ----------
//
//   saas:promo:<email>   when the offer opened for this account (ms), kept
//                        for good: it opens once.
//
// A checkout started a little after the last second shown still gets the
// price the page showed when the button was pressed.
const PROMO_GRACE_MS = 20000;
const promoKey = (email) => `saas:promo:${email}`;
// Who the offer is for: an account that never paid for a plan, and is not a
// founding member.
const promoEligible = (account, founder) => Boolean(account) && !founder && effectivePlan(account).id === "free" && !account.subscriptionId && !account.paymentId;
const promoView = (left) => (left > 0 ? { left, minutes: PROMO.minutes, prices: PROMO.prices } : null);

// The offer as it stands for this account: { left (ms), minutes, prices }, or
// null (never opened, over, or not for this account). `open` opens it when it
// never was.
export async function promoFor(email, account, founder, { open = false } = {}) {
  if (!email || !promoEligible(account, founder)) return null;
  const r = redis();
  const now = Date.now();
  let started = Number(await r.get(promoKey(email))) || 0;
  if (!started && open && (await r.set(promoKey(email), now, { nx: true }))) {
    started = now;
    await note(email, "promo-start", { minutes: PROMO.minutes });
  } else if (!started && open) started = Number(await r.get(promoKey(email))) || 0;
  return started ? promoView(started + PROMO.minutes * 60000 - now) : null;
}

// The founder terms a payment was made on, read from the metadata our own
// checkout wrote (Mollie returns it as given; a visitor cannot set it). Null
// for a regular payment. `base` is the plan's price at checkout, so the
// renewals keep the price the member signed up at.
function founderTerms(payment, plan) {
  const meta = payment?.metadata || {};
  if (meta.founder !== "1" || Number(meta.discount) !== FOUNDER_DISCOUNT) return null;
  const base = Number(meta.base) > 0 ? Number(meta.base) : Number(SAAS_PLANS[plan].price);
  return { base: base.toFixed(2), discount: String(FOUNDER_DISCOUNT), amount: discountedPrice(base, FOUNDER_DISCOUNT).toFixed(2) };
}
const founderMeta = (terms) => (terms ? { founder: "1", base: terms.base, discount: terms.discount } : {});

// Has the prompt library: any paid access ("full"; a free trial is not one).
// Cached a few minutes for the pages, since a miss walks the payment
// providers; `fresh` (the checkout) always asks.
async function libraryMember(email, { fresh = false } = {}) {
  const key = `saas:founder:${email}`;
  if (!fresh) {
    const cached = await redis().get(key).catch(() => null);
    if (cached !== null && cached !== undefined) return String(cached) === "1";
  }
  let member;
  try {
    member = (await customerAccessLevel(email)) === "full";
  } catch (error) {
    console.error("Founder check failed:", error);
    return false;
  }
  await redis().set(key, member ? "1" : "0", { ex: 600 }).catch(() => {});
  return member;
}

// A founding member: the prompt library now, or a studio subscription taken
// at the founder price that is still running (so a change of plan keeps the
// discount even if the library access has since ended). Only ever from the
// session's email.
export async function isFoundingMember(email, account, { fresh = false } = {}) {
  email = normalizeEmail(email);
  if (!email) return false;
  if (account === undefined) account = await getSaasAccount(email);
  if (account?.founder && account.subscriptionId && effectivePlan(account).id !== "free") return true;
  return libraryMember(email, { fresh });
}
const later = (a, b) => (!a ? b : !b ? a : Date.parse(a) > Date.parse(b) ? a : b);
const subPath = (customerId, subscriptionId) => `/customers/${encodeURIComponent(customerId)}/subscriptions/${encodeURIComponent(subscriptionId)}`;
const testTag = (payment) => (mollieTestMode() || payment?.mode === "test" ? "🧪 TEST · " : "");

// The plan named in a studio subscription's description, for a renewal whose
// plan cannot be read anywhere else.
export function saasMolliePlanFromDescription(text) {
  const m = /\bStudio (Starter|Pro|Agence)\b/.exec(String(text || ""));
  return m ? SAAS_MOLLIE_PLAN[m[1].toLowerCase()] : "";
}

// Same as mollie-checkout.js: one Mollie customer per email.
async function customerFor(email) {
  const key = `mollie:customer:${email}`;
  let r = null;
  try {
    r = redis();
    const known = await r.get(key);
    if (known) return String(known);
  } catch {}
  const customer = await mollieApi("/customers", { method: "POST", body: { email, metadata: { source: "movento.dev" } } });
  try { await r?.set(key, customer.id); } catch {}
  return customer.id;
}

async function cancelSubscription(customerId, subscriptionId) {
  if (!customerId || !subscriptionId) return false;
  try {
    await mollieApi(subPath(customerId, subscriptionId), { method: "DELETE" });
    return true;
  } catch (error) {
    // Already cancelled is fine; anything else is reported to the caller.
    const sub = await mollieApi(subPath(customerId, subscriptionId)).catch(() => null);
    if (sub && ["canceled", "completed"].includes(sub.status)) return true;
    throw error;
  }
}

export async function saasCheckout(req, res, email, plan, { promo = false, library = false } = {}) {
  res.setHeader("Cache-Control", "no-store");
  if (CHECKOUT_PROVIDER !== "mollie" || !mollieReady()) {
    return res.status(400).json({ error: "Le paiement n'est pas disponible pour le moment." });
  }
  plan = String(plan || "");
  if (!PAID_PLANS.includes(plan)) return res.status(400).json({ error: "Cette formule n'existe pas." });
  if (!email) return res.status(401).json({ error: "Connecte-toi pour continuer.", auth: "login" });

  const host = req.headers?.["x-forwarded-host"] || req.headers?.host;
  const site = `https://${host}`;
  try {
    const account = await getSaasAccount(email);
    if (account?.subscriptionId && effectivePlan(account).id === plan) {
      return res.status(409).json({ error: `Tu es déjà sur la formule ${SAAS_PLANS[plan].name}.` });
    }
    const founder = await isFoundingMember(email, account, { fresh: true });
    if (library && (await customerAccessLevel(email)) === "full") {
      return res.status(409).json({ error: "Tu as déjà accès à la bibliothèque Movento. Décoche cette option pour continuer." });
    }
    // A founder's discount comes off the reference price (the lowest of the
    // last 30 days), the one shown struck through on the pricing page.
    const base = referencePrice(plan);
    const terms = founder || library ? { base: base.toFixed(2), discount: String(FOUNDER_DISCOUNT), amount: discountedPrice(base, FOUNDER_DISCOUNT).toFixed(2) } : null;
    // The welcome offer, only when the page showed it (`promo`): what is
    // charged is what was on the button. Over since: said, not charged more.
    let offer = null;
    if (promo && !library) {
      const started = promoEligible(account, founder) ? Number(await redis().get(promoKey(email))) || 0 : 0;
      if (!started || Date.now() > started + PROMO.minutes * 60000 + PROMO_GRACE_MS) {
        return res.status(409).json({ error: `L'offre de bienvenue est terminée. La formule ${SAAS_PLANS[plan].name} est à ${comma(terms ? terms.amount : price(plan))} € par mois.`, promoEnded: true });
      }
      offer = { amount: Number(PROMO.prices[plan]).toFixed(2) };
    }
    const customerId = await customerFor(email);
    const receipt = randomBytes(24).toString("base64url");
    const firstAmount = Number(offer ? offer.amount : terms ? terms.amount : price(plan)) + (library ? STUDIO_LIBRARY_ADDON.price : 0);
    const payment = await mollieApi("/payments", {
      method: "POST",
      body: {
        amount: { currency: "EUR", value: firstAmount.toFixed(2) },
        description: library ? `movento.dev — Studio ${SAAS_PLANS[plan].name} + bibliothèque à vie (29 € une fois, puis ${comma(terms.amount)} € / mois)` : offer ? `movento.dev — Studio ${SAAS_PLANS[plan].name} (1er mois à ${comma(offer.amount)} €, puis ${comma(price(plan))} € / mois)` : description(plan, Boolean(terms)),
        customerId,
        sequenceType: "first",
        redirectUrl: `${site}/app/abonnement?paid=1&receipt=${receipt}`,
        cancelUrl: `${site}/tarifs`,
        webhookUrl: `${site}/api/mollie-webhook`,
        locale: "fr_FR",
        metadata: { plan: SAAS_MOLLIE_PLAN[plan], email, studio: "1", ...founderMeta(terms), ...(offer ? { promo: "1", promoAmount: offer.amount } : {}), ...(library ? { library: "1", libraryPrice: STUDIO_LIBRARY_ADDON.price.toFixed(2) } : {}) },
      },
    });
    const checkoutUrl = payment?._links?.checkout?.href;
    if (!checkoutUrl) throw new Error("Mollie returned no checkout link");
    await redis().set(`saas:checkout:${receipt}`, { email, paymentId: payment.id }, { ex: 7 * 86400 });
    return res.json({ checkoutUrl });
  } catch (error) {
    console.error("Studio checkout failed:", error);
    return res.status(502).json({ error: "Le paiement n'a pas pu démarrer. Réessaie dans un instant." });
  }
}

export async function studioCheckoutStatus(email, receipt) {
  if (!/^[A-Za-z0-9_-]{32}$/.test(receipt)) return { status: "unavailable" };
  const record = await redis().get(`saas:checkout:${receipt}`);
  if (record?.email !== email || !/^tr_[A-Za-z0-9]+$/.test(record.paymentId)) return { status: "unavailable" };
  const payment = await mollieApi(`/payments/${encodeURIComponent(record.paymentId)}`);
  const plan = saasPlanOfMollie(payment.metadata?.plan);
  if (!plan || payment.metadata?.email !== email) return { status: "unavailable" };
  if (["canceled", "expired", "failed"].includes(payment.status) || molliePaymentReversed(payment)) return { status: "unavailable" };
  if (payment.status !== "paid") return { status: "waiting" };
  const account = await getSaasAccount(email);
  if (effectivePlan(account).id !== plan) return { status: "waiting" };
  if (payment.metadata?.library === "1" && (await customerAccessLevel(email)) !== "full") return { status: "waiting" };
  const subscription = await redis().get(`saas:subfor:${payment.id}`);
  return account?.paymentId === payment.id || (subscription && account?.subscriptionId === String(subscription))
    ? { status: "paid", plan, customerId: payment.customerId }
    : { status: "unavailable" };
}

export function molliePaymentReversed(payment) {
  const refunded = Number(payment.amountRefunded?.value || 0);
  return Number(payment.amountChargedBack?.value || 0) > 0 || (refunded > 0 && refunded >= Number(payment.amount?.value));
}

// The subscription for a studio first payment, created once (same lock as
// ensureSubscription in _mollie.js).
async function ensureSaasSubscription(payment, email, plan) {
  const r = redis();
  const doneKey = `saas:subfor:${payment.id}`;
  const existing = await r.get(doneKey).catch(() => null);
  if (existing) return String(existing);
  const lock = `saas:sublock:${payment.id}`;
  const got = await r.set(lock, 1, { nx: true, ex: 60 }).catch(() => "OK");
  if (!got) throw new Error("studio subscription creation already in progress");
  try {
    const molliePlan = SAAS_MOLLIE_PLAN[plan];
    // A founder's first payment: every renewal at the same discounted price.
    const terms = founderTerms(payment, plan);
    const sub = await mollieApi(`/customers/${encodeURIComponent(payment.customerId)}/subscriptions`, {
      method: "POST",
      body: {
        amount: { currency: "EUR", value: terms ? terms.amount : price(plan) },
        interval: "1 month",
        startDate: nextChargeDate(payment.paidAt, 1),
        description: description(plan, Boolean(terms)),
        webhookUrl: payment.webhookUrl,
        metadata: { plan: molliePlan, email, studio: "1", ...founderMeta(terms) },
      },
    });
    await r.set(doneKey, sub.id).catch(() => {});
    await r.set(`mollie:subplan:${sub.id}`, molliePlan).catch(() => {});
    return sub.id;
  } finally {
    await r.del(lock).catch(() => {});
  }
}

// A paid studio payment (first or renewal) for `email`. Idempotent.
export async function grantSaasPayment(payment, email) {
  const plan = saasPlanOfMollie(await planOfPayment(payment));
  if (!plan) throw new Error(`not a studio payment: ${payment.id}`);
  if (!email) throw new Error(`studio payment without email: ${payment.id}`);
  const r = redis();
  if (payment.customerId) await r.set(`mollie:customer-email:${payment.customerId}`, email).catch(() => {});
  const account = await getSaasAccount(email);
  const until = mollieAccessUntil(1, new Date(payment.paidAt || Date.now()));
  const renewal = payment.sequenceType === "recurring" || Boolean(payment.subscriptionId);
  let outcome;

  if (renewal) {
    const subscriptionId = payment.subscriptionId;
    const cancelled = account?.cancelledSubscriptionId === subscriptionId;
    if (account?.subscriptionId && account.subscriptionId !== subscriptionId) {
      // A charge from a subscription that was replaced: the plan stays.
      await cancelSubscription(payment.customerId, subscriptionId).catch((e) => console.error("Studio old subscription cancel failed:", e));
      outcome = "stale";
    } else {
      const keep = account && account.plan === plan ? account.until : null;
      await setSaasPlan(email, plan, { until: later(keep, until), customerId: payment.customerId || account?.customerId || null, subscriptionId: cancelled ? null : subscriptionId, paymentId: payment.id });
      outcome = "renewed";
    }
  } else {
    const seen = await r.get(`saas:subfor:${payment.id}`).catch(() => null);
    if (seen && account?.subscriptionId && account.subscriptionId !== String(seen)) {
      // A replayed notification for a first payment that a newer plan replaced.
      outcome = "stale";
    } else {
      const subscriptionId = await ensureSaasSubscription(payment, email, plan);
      const previous = account?.subscriptionId && account.subscriptionId !== subscriptionId ? account.subscriptionId : null;
      if (previous) await cancelSubscription(account.customerId || payment.customerId, previous).catch((e) => console.error("Studio previous subscription cancel failed:", e));
      const keep = account && account.plan === plan && account.subscriptionId === subscriptionId ? account.until : null;
      // `founder`: this subscription runs at the founder price (and a change
      // of plan keeps it, see isFoundingMember).
      await setSaasPlan(email, plan, { until: later(keep, until), customerId: payment.customerId, subscriptionId, paymentId: payment.id, cancelledSubscriptionId: null, cancelledAt: null, founder: Boolean(founderTerms(payment, plan)) });
      outcome = previous ? "switched" : "granted";
    }
  }

  // The library is a one-time purchase bundled with the first Studio charge.
  // Never replace a separate, still-live prompt purchase.
  if (!renewal && payment.metadata?.library === "1") {
    const previous = await redisGetAccessRecord(email);
    if (!previous || (previous.accessUntil && Date.now() > Date.parse(previous.accessUntil))) {
      await redisSetAccess(email, mollieAccessRecord({ kind: "lifetime", paymentId: payment.id, customerId: payment.customerId }, { source: "studio_library_addon" }));
    }
    await r.del(`saas:founder:${email}`).catch(() => {});
  }

  // A renewal carries its subscription's metadata; the account says it too.
  const founderPaid = Boolean(founderTerms(payment, plan)) || (renewal && Boolean(account?.founder) && account.subscriptionId === payment.subscriptionId);
  const promoPaid = !renewal && payment.metadata?.promo === "1";
  const tag = (renewal ? " (renouvellement)" : outcome === "switched" ? " (changement de formule)" : "") + (founderPaid ? ` · fondateur −${FOUNDER_DISCOUNT} %` : "") + (promoPaid ? " · offre de bienvenue, 1er mois" : "") + (!renewal && payment.metadata?.library === "1" ? " · bibliothèque à vie" : "");
  const stale = outcome === "stale" ? "\nAncien abonnement : la formule n'a pas changé, à vérifier." : "";
  await notifyTelegramOnce(`mollie:${payment.id}:paid`, `${testTag(payment)}💼 Studio ${SAAS_PLANS[plan].name}${tag} — ${email} — ${money(payment.amount)}${stale}`);
  if (outcome !== "stale") await noteOnce(email, "paid", payment.id, 60 * 86400, { plan, amount: money(payment.amount), renewal, switched: outcome === "switched", founder: founderPaid, promo: promoPaid });
  return { plan, renewal, outcome };
}

// A studio payment refunded in full or charged back: back to free and the
// subscription cancelled, when it is the account's current one.
export async function revokeSaasPayment(payment, email) {
  const plan = saasPlanOfMollie(await planOfPayment(payment));
  const r = redis();
  const chargedBack = Number(payment.amountChargedBack?.value || 0) > 0;
  await r.set(`mollierefund:${payment.id}`, new Date().toISOString()).catch(() => {});
  if (email && payment.metadata?.library === "1") {
    const access = await redisGetAccessRecord(email);
    if (access?.source === "studio_library_addon" && access.transactionId === payment.id) await redisClearAccess(email);
    await r.del(`saas:founder:${email}`).catch(() => {});
  }
  const subscriptionId = payment.subscriptionId || String((await r.get(`saas:subfor:${payment.id}`).catch(() => null)) || "") || null;
  const account = email ? await getSaasAccount(email) : null;
  if (subscriptionId) await cancelSubscription(payment.customerId || account?.customerId, subscriptionId).catch((e) => console.error("Studio subscription cancel after refund failed:", e));
  const current = Boolean(account) && (subscriptionId
    ? account.subscriptionId === subscriptionId || account.cancelledSubscriptionId === subscriptionId
    : account.paymentId === payment.id);
  if (current) await clearSaasPlan(email);
  if (current) await noteOnce(email, "plan-ended", payment.id, 60 * 86400, { plan, reason: chargedBack ? "litige bancaire" : "remboursement" });
  const what = chargedBack ? "⚠️ Litige bancaire (chargeback)" : "↩️ Remboursement";
  await notifyTelegramOnce(`mollie:${payment.id}:${chargedBack ? "chargeback" : "refund"}`, `${testTag(payment)}${what} Studio ${plan ? SAAS_PLANS[plan].name : ""} — ${email || "email inconnu"} — ${money(chargedBack ? payment.amountChargedBack : payment.amountRefunded)}${current ? "\nRetour à la formule gratuite." : ""}`);
  return { plan, cleared: current };
}

export async function saasBillingInfo(email) {
  const account = await getSaasAccount(email);
  const plan = effectivePlan(account);
  const paid = plan.id !== "free";
  let subscription = null;
  if (account?.subscriptionId && account.customerId) {
    try {
      const sub = await mollieApi(subPath(account.customerId, account.subscriptionId));
      subscription = { status: String(sub.status || ""), amount: Number(sub.amount?.value || 0), nextPaymentDate: sub.nextPaymentDate || null };
    } catch (error) {
      console.error("Studio subscription read failed:", error);
    }
  }
  const live = Boolean(account?.subscriptionId) && !["canceled", "completed", "suspended"].includes(subscription?.status);
  const founder = await isFoundingMember(email, account);
  return {
    plan: plan.id,
    planName: plan.name,
    price: plan.price,
    // founder: the discount applies to a new plan; founderSubscription: the
    // running subscription is charged at the founder price.
    founder,
    founderDiscount: FOUNDER_DISCOUNT,
    founderSubscription: paid && Boolean(account?.founder && account?.subscriptionId),
    // What the running subscription is charged: its own amount (a price rise
    // does not touch it), else today's price.
    paidPrice: subscription?.amount > 0 ? subscription.amount : paid && account?.founder && account?.subscriptionId ? discountedPrice(referencePrice(plan), FOUNDER_DISCOUNT) : plan.price,
    until: paid ? account.until || null : null,
    subscription,
    canCancel: paid && live,
    cancelled: paid && !account?.subscriptionId,
  };
}

// Stops the renewals; the plan stays until `until`. Nothing to cancel is ok.
export async function saasCancel(email) {
  const account = await getSaasAccount(email);
  if (!account?.subscriptionId) return { ok: true, until: account?.until || null };
  await cancelSubscription(account.customerId, account.subscriptionId);
  const next = await setSaasPlan(email, account.plan, { subscriptionId: null, cancelledSubscriptionId: account.subscriptionId, cancelledAt: new Date().toISOString() });
  await notifyTelegramOnce(`saas:cancel:${account.subscriptionId}`, `🛑 Studio ${SAAS_PLANS[account.plan]?.name || account.plan} résilié — ${email}`);
  return { ok: true, until: next.until || null };
}
