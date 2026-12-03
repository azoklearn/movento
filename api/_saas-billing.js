// The studio's monthly plans, paid with Mollie. Kept apart from the prompt
// library: a studio payment never touches the library's access records.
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
import { Redis } from "@upstash/redis";
import { PAID_PLANS, SAAS_MOLLIE_PLAN, SAAS_PLANS, saasPlanOfMollie } from "../shared/saas-config.js";
import { clearSaasPlan, effectivePlan, getSaasAccount, setSaasPlan } from "./_saas.js";
import { CHECKOUT_PROVIDER, mollieAccessUntil, mollieApi, mollieReady, mollieTestMode, notifyTelegramOnce } from "./_shared.js";
import { nextChargeDate, planOfPayment } from "./_mollie.js";

const redis = () => Redis.fromEnv();
const price = (plan) => Number(SAAS_PLANS[plan].price).toFixed(2);
const money = (amount) => `${Number(amount?.value || 0).toFixed(2).replace(".", ",")} €`;
const description = (plan) => `movento.dev — Studio ${SAAS_PLANS[plan].name} (mensuel)`;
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

export async function saasCheckout(req, res, email, plan) {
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
    const customerId = await customerFor(email);
    const payment = await mollieApi("/payments", {
      method: "POST",
      body: {
        amount: { currency: "EUR", value: price(plan) },
        description: description(plan),
        customerId,
        sequenceType: "first",
        redirectUrl: `${site}/app/abonnement?paid=1`,
        cancelUrl: `${site}/tarifs`,
        webhookUrl: `${site}/api/mollie-webhook`,
        locale: "fr_FR",
        metadata: { plan: SAAS_MOLLIE_PLAN[plan], email, studio: "1" },
      },
    });
    const checkoutUrl = payment?._links?.checkout?.href;
    if (!checkoutUrl) throw new Error("Mollie returned no checkout link");
    return res.json({ checkoutUrl });
  } catch (error) {
    console.error("Studio checkout failed:", error);
    return res.status(502).json({ error: "Le paiement n'a pas pu démarrer. Réessaie dans un instant." });
  }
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
    const sub = await mollieApi(`/customers/${encodeURIComponent(payment.customerId)}/subscriptions`, {
      method: "POST",
      body: {
        amount: { currency: "EUR", value: price(plan) },
        interval: "1 month",
        startDate: nextChargeDate(payment.paidAt, 1),
        description: description(plan),
        webhookUrl: payment.webhookUrl,
        metadata: { plan: molliePlan, email, studio: "1" },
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
      await setSaasPlan(email, plan, { until: later(keep, until), customerId: payment.customerId, subscriptionId, paymentId: payment.id, cancelledSubscriptionId: null, cancelledAt: null });
      outcome = previous ? "switched" : "granted";
    }
  }

  const tag = renewal ? " (renouvellement)" : outcome === "switched" ? " (changement de formule)" : "";
  const stale = outcome === "stale" ? "\nAncien abonnement : la formule n'a pas changé, à vérifier." : "";
  await notifyTelegramOnce(`mollie:${payment.id}:paid`, `${testTag(payment)}💼 Studio ${SAAS_PLANS[plan].name}${tag} — ${email} — ${money(payment.amount)}${stale}`);
  return { plan, renewal, outcome };
}

// A studio payment refunded in full or charged back: back to free and the
// subscription cancelled, when it is the account's current one.
export async function revokeSaasPayment(payment, email) {
  const plan = saasPlanOfMollie(await planOfPayment(payment));
  const r = redis();
  const chargedBack = Number(payment.amountChargedBack?.value || 0) > 0;
  await r.set(`mollierefund:${payment.id}`, new Date().toISOString()).catch(() => {});
  const subscriptionId = payment.subscriptionId || String((await r.get(`saas:subfor:${payment.id}`).catch(() => null)) || "") || null;
  const account = email ? await getSaasAccount(email) : null;
  if (subscriptionId) await cancelSubscription(payment.customerId || account?.customerId, subscriptionId).catch((e) => console.error("Studio subscription cancel after refund failed:", e));
  const current = Boolean(account) && (subscriptionId
    ? account.subscriptionId === subscriptionId || account.cancelledSubscriptionId === subscriptionId
    : account.paymentId === payment.id);
  if (current) await clearSaasPlan(email);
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
  return {
    plan: plan.id,
    planName: plan.name,
    price: plan.price,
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
