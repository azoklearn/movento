// Mollie's payment notifications. Mollie posts only a payment id ("id=tr_…");
// everything acted on is read back from Mollie's API with the secret key, so
// a forged call can only make the site look at a real payment's real status.
// That is Mollie's own security model, and why there is no signature here.
//
// What each payment does:
//   paid, first payment of the month  → access for a month (+ grace), and the
//                                        subscription created on the stored card
//   paid, monthly charge               → access extended a month
//   paid, lifetime                     → access for good
//   refunded in full or charged back   → access taken back, subscription
//                                        cancelled, payment remembered as refunded
//   failed monthly charge              → a ping; the access runs out by itself
//                                        at the end of its grace period
//
// The buyer gives their email after paying, so a payment can be paid before
// anyone knows whose it is. Then the subscription is still set up and the
// sale still pinged, and the access is granted when the buyer claims the
// payment on /success (api/mollie-claim.js).
//
// Mollie calls again on every status change, and retries a call that did not
// get a 200, so all of this is idempotent.
import { emailForPayment, ensureSubscription, grantPaid, planOfPayment, wasRefunded } from "./_mollie.js";
import {
  formatMinorAmount,
  MOLLIE_ADDONS,
  parseAddons,
  MOLLIE_PLAN_LABELS,
  mollieApi,
  mollieTestMode,
  methodNotAllowed,
  notifyTelegramOnce,
  recordWebhookStatus,
  redisClearAccess,
  redisSetAccess,
  redisGetAccessRecord,
  redisRemoveAddons,
  redisUncreditCustomPrompts,
  redisGetCustomCredits,
  redisTakePrompt,
} from "./_shared.js";
import { inEuros } from "../shared/currency.js";
import { SOLO } from "../shared/prompt-pricing.js";
import { Redis } from "@upstash/redis";
import { isSaasMolliePlan, SAAS_PLANS, saasPlanOfMollie } from "../shared/saas-config.js";
import { grantSaasPayment, revokeSaasPayment } from "./_saas-billing.js";
import { trackRefPayment, trackRefRefund } from "./_refs.js";
import { isStudioSeoPayment, rememberStudioSeoPayment } from "./_studio-seo.js";
import { linkSessionPayment } from "./_order.js";
import { relockRequest } from "./_custom.js";

const cents = (amount) => Math.round(Number(amount?.value || 0) * 100);
const money = (amount) => formatMinorAmount(cents(amount), amount?.currency || "EUR");

async function readId(req) {
  const body = req.body;
  if (body && typeof body === "object" && !Buffer.isBuffer(body)) return String(body.id || "");
  let text = typeof body === "string" ? body : Buffer.isBuffer(body) ? body.toString("utf8") : "";
  if (!text && typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    text = Buffer.concat(chunks).toString("utf8");
  }
  return String(new URLSearchParams(text).get("id") || "");
}

// The studio's monthly plans: handled apart, they never open the library.
async function studioPayment(payment, plan, done) {
  try {
    const email = await emailForPayment(payment);
    const refundedInFull = cents(payment.amountRefunded) > 0 && cents(payment.amountRefunded) >= cents(payment.amount);
    if (refundedInFull || cents(payment.amountChargedBack) > 0) {
      const { cleared } = await revokeSaasPayment(payment, email);
      return done(200, cleared ? "studio remboursé : formule retirée" : "studio remboursé : aucune formule liée");
    }
    if (payment.status === "paid") {
      if (await wasRefunded(payment.id)) return done(200, "ignoré : paiement déjà remboursé");
      // 500 so Mollie retries: the email may be found later (customer read).
      if (!email) return done(500, "studio : email du client introuvable");
      const { outcome } = await grantSaasPayment(payment, email);
      return done(200, `studio : ${outcome}`);
    }
    if (payment.status === "failed" && (payment.sequenceType === "recurring" || payment.subscriptionId)) {
      const sent = await notifyTelegramOnce(`mollie:${payment.id}:failed`, `${mollieTestMode() || payment.mode === "test" ? "🧪 TEST · " : ""}💳 Prélèvement échoué — Studio ${SAAS_PLANS[saasPlanOfMollie(plan)].name}\n${email || "email inconnu"}`);
      return done(200, "studio : prélèvement échoué", sent ? "envoyé" : "non envoyé");
    }
    return done(200, `ignoré : statut ${payment.status}`);
  } catch (error) {
    console.error("Mollie studio webhook failed:", payment.id, error);
    return done(500, `erreur studio : ${error.message}`, undefined, { error: "Traitement impossible." });
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  const id = await readId(req);
  const done = async (code, outcome, telegram = "aucun message prévu", body = { ok: code < 400 }) => {
    await recordWebhookStatus("mollie", { code, event: id, outcome, telegram });
    return res.status(code).json(body);
  };
  // Subscriptions and other objects are not acted on; only payments are.
  if (!id.startsWith("tr_")) return done(200, "ignoré : pas un paiement");

  let payment;
  try {
    payment = await mollieApi(`/payments/${encodeURIComponent(id)}`);
  } catch (error) {
    console.error("Mollie payment lookup failed:", id, error);
    // 500 so Mollie retries: the payment may be paid, and must not be lost.
    return done(500, `lecture du paiement impossible : ${error.message}`);
  }

  if (isStudioSeoPayment(payment)) {
    try {
      const saved = await rememberStudioSeoPayment(payment);
      return done(200, saved ? `studio SEO : ${payment.status}` : "ignoré : commande SEO inconnue");
    } catch (error) {
      console.error("Mollie studio SEO webhook failed:", id, error);
      return done(500, "erreur : enregistrement de la commande SEO");
    }
  }
  const plan = await planOfPayment(payment);
  if (isSaasMolliePlan(plan)) return studioPayment(payment, plan, done);
  if (!MOLLIE_PLAN_LABELS[plan]) return done(200, "ignoré : pas une offre Movento");
  // Apple Pay and Google Pay on our own page: the buyer's return code learns
  // which payment is theirs (looked up again on their return if this fails).
  await linkSessionPayment(payment).catch((error) => console.error("Session payment not linked:", id, error?.message || error));
  const email = await emailForPayment(payment);
  const test = mollieTestMode() || payment.mode === "test" ? "🧪 TEST · " : "";
  const label = `${MOLLIE_PLAN_LABELS[plan]}${payment.metadata?.upgrade === "1" ? ` (${[payment.metadata?.subscription ? "passage depuis l'abonnement, qui s'arrête" : "passage depuis les packs", Number(payment.metadata?.credit) > 0 ? `${payment.metadata.credit}${payment.amount?.currency === "USD" ? " $" : "€"} déduits` : ""].filter(Boolean).join(", ")})` : payment.metadata?.offer === "noel-email" ? " (offre de Noël email)" : payment.metadata?.offer ? " (offre de relance)" : payment.metadata?.unlock ? " (débloqué après l'aperçu)" : ""}${parseAddons(payment.metadata?.addons).map((a) => ` + ${MOLLIE_ADDONS[a].label}`).join("")}`;
  const who = email || "email pas encore donné par le client";

  try {
    // Refunds and chargebacks first: a refunded payment still reads "paid".
    const refundedInFull = cents(payment.amountRefunded) > 0 && cents(payment.amountRefunded) >= cents(payment.amount);
    const chargedBack = cents(payment.amountChargedBack) > 0;
    // Any money given back, even in part, comes off the link's commission.
    await trackRefRefund(payment);
    if (refundedInFull || chargedBack) {
      await Redis.fromEnv().set(`mollierefund:${payment.id}`, new Date().toISOString()).catch(() => {});
      // The MCP option: it goes, with its key; the access stays.
      if (plan === "mcp") {
        if (email) {
          const r = Redis.fromEnv();
          const owner = await r.get(`mcp:owner:${email}`).catch(() => null);
          if (owner === payment.id) {
            const key = await r.get(`mcp:keyof:${email}`).catch(() => null);
            await r.del(`mcp:owner:${email}`, `mcp:keyof:${email}`, ...(key ? [`mcp:key:${key}`] : [])).catch(() => {});
          }
        }
        const sent = await notifyTelegramOnce(`mollie:${payment.id}:${chargedBack ? "chargeback" : "refund"}`, `${test}${chargedBack ? "⚠️ Litige bancaire (chargeback)" : "↩️ Remboursement"} Mollie — ${label}\n${money(chargedBack ? payment.amountChargedBack : payment.amountRefunded)}\n${who}\nOption MCP retirée.`);
        return done(200, "remboursé : option MCP retirée", sent ? "envoyé" : "non envoyé");
      }
      // Options bought afterwards: only those go, the access stays.
      if (plan === "addons") {
        if (email) {
          await redisUncreditCustomPrompts(email, payment.metadata?.addons, payment.id);
          // Prompts made to order go only when this was the last purchase of
          // them: the requests of another payment stay to be asked.
          const keepCustom = (await redisGetCustomCredits(email)) > 0;
          await redisRemoveAddons(email, parseAddons(payment.metadata?.addons).filter((a) => !(a === "custom" && keepCustom)));
        }
        const sent = await notifyTelegramOnce(`mollie:${payment.id}:${chargedBack ? "chargeback" : "refund"}`, `${test}${chargedBack ? "⚠️ Litige bancaire (chargeback)" : "↩️ Remboursement"} Mollie — ${label}\n${money(chargedBack ? payment.amountChargedBack : payment.amountRefunded)}\n${who}\nOptions retirées.`);
        return done(200, "remboursé : options retirées", sent ? "envoyé" : "non envoyé");
      }
      // One prompt bought on its own: it goes, unless another payment opened it.
      if (plan === SOLO.plan) {
        const gone = email ? await redisTakePrompt(email, payment.id) : false;
        const sent = await notifyTelegramOnce(`mollie:${payment.id}:${chargedBack ? "chargeback" : "refund"}`, `${test}${chargedBack ? "⚠️ Litige bancaire (chargeback)" : "↩️ Remboursement"} Mollie — ${label}\n${money(chargedBack ? payment.amountChargedBack : payment.amountRefunded)}\n${who}${gone ? "\nPrompt retiré." : ""}`);
        return done(200, gone ? "remboursé : prompt retiré" : "remboursé : aucun prompt à retirer", sent ? "envoyé" : "non envoyé");
      }
      // A prompt opened after its preview: it closes, the access stays.
      if (plan === "custom_order" && payment.metadata?.unlock) {
        const closed = await relockRequest(Redis.fromEnv(), String(payment.metadata.unlock), payment.id);
        const sent = await notifyTelegramOnce(`mollie:${payment.id}:${chargedBack ? "chargeback" : "refund"}`, `${test}${chargedBack ? "⚠️ Litige bancaire (chargeback)" : "↩️ Remboursement"} Mollie — ${label}\n${money(chargedBack ? payment.amountChargedBack : payment.amountRefunded)}\n${who}${closed ? "\nPrompt retiré." : ""}`);
        return done(200, closed ? "remboursé : prompt sur mesure retiré" : "remboursé : aucun prompt à retirer", sent ? "envoyé" : "non envoyé");
      }
      const previous = email ? await redisGetAccessRecord(email) : null;
      const ours = previous?.provider === "mollie" && (previous.transactionId === payment.id || (plan !== "lifetime" && plan !== "lifetime_plus" && previous.kind === plan));
      if (ours) {
        if (previous.subscriptionId && previous.customerId) {
          await mollieApi(`/customers/${encodeURIComponent(previous.customerId)}/subscriptions/${encodeURIComponent(previous.subscriptionId)}`, { method: "DELETE" }).catch((e) => console.error("Mollie subscription cancel after refund failed:", e));
        }
        await redisClearAccess(email);
        // Lifetime taken in place of a subscription: what was already paid of
        // that one runs to its end, without another charge.
        if (Date.parse(previous.replaced?.accessUntil || 0) > Date.now()) await redisSetAccess(email, { ...previous.replaced, cancelScheduled: true, canceledAt: previous.replaced.canceledAt || new Date().toISOString() });
        // The add-ons paid in the same payment go with it.
        if (parseAddons(payment.metadata?.addons).length) await Redis.fromEnv().del(`addons:${email}`, `custom:credits:${email}`).catch(() => {});
      }
      const sent = await notifyTelegramOnce(`mollie:${payment.id}:${chargedBack ? "chargeback" : "refund"}`, `${test}${chargedBack ? "⚠️ Litige bancaire (chargeback)" : "↩️ Remboursement"} Mollie — ${label}\n${money(chargedBack ? payment.amountChargedBack : payment.amountRefunded)}\n${who}`);
      return done(200, ours ? "remboursé : accès retiré" : "remboursé : aucun accès lié", sent ? "envoyé" : "non envoyé");
    }

    if (payment.status === "paid") {
      if (await wasRefunded(payment.id)) return done(200, "ignoré : paiement déjà remboursé");
      // An option charged in one click to the saved card is "recurring" for
      // Mollie, but a sale.
      const renewal = plan !== "addons" && plan !== "mcp" && (payment.sequenceType === "recurring" || Boolean(payment.subscriptionId));
      let outcome;
      // The tracked link behind the sale, counted even if the buyer never
      // gives an email.
      const via = await trackRefPayment(payment, plan, email, renewal);
      if (email) {
        await grantPaid(payment, email);
        outcome = renewal ? "renouvellement : accès prolongé" : "vente : accès accordé";
      } else {
        // Paid, owner unknown until the buyer claims it. The subscription is
        // set up now, so nothing is lost if the claim comes later.
        if (payment.sequenceType === "first") await ensureSubscription(payment, "");
        outcome = "vente : en attente de l'email du client";
      }
      const sent = await notifyTelegramOnce(`mollie:${payment.id}:paid`, `${test}${renewal ? "🔁 Renouvellement" : "💰 Nouvelle vente"} Mollie — ${label}\n${money(payment.amount)}\n${who}${via ? `\n🔗 Grâce au lien : ${via}` : ""}`);
      return done(200, outcome, sent ? "envoyé" : "non envoyé (déjà envoyé ou Telegram non configuré)");
    }

    if (payment.status === "failed" && plan !== "addons" && plan !== "mcp" && (payment.sequenceType === "recurring" || payment.subscriptionId)) {
      const previous = email ? await redisGetAccessRecord(email) : null;
      const sent = await notifyTelegramOnce(`mollie:${payment.id}:failed`, `${test}💳 Prélèvement échoué (${label}) — Mollie\nL'accès s'arrêtera le ${previous?.accessUntil ? new Date(previous.accessUntil).toLocaleDateString("fr-FR") : "?"} sans nouveau paiement.\n${who}`);
      return done(200, "prélèvement échoué", sent ? "envoyé" : "non envoyé");
    }

    // A first payment that did not go through: refused card (failed), or the
    // checkout left (canceled, expired). Kept on the lead (api/leads.js, /admin)
    // when the email is known, so the buyer can be written to; a refused card
    // is also a ping.
    if (["failed", "canceled", "expired"].includes(payment.status) && plan !== "addons" && plan !== "mcp") {
      if (email) {
        try {
          const redis = Redis.fromEnv();
          const key = `lead:${email}`;
          const lead = (await redis.get(key)) || { email, registeredAt: new Date().toISOString(), source: "checkout" };
          lead.lastAttempt = { status: payment.status, plan, amount: payment.amount ? inEuros(payment).toFixed(2) : "", at: new Date().toISOString(), payment: payment.id };
          await redis.set(key, lead);
          await redis.zadd("leads", { score: Date.now(), member: email });
        } catch (error) {
          console.error("Recording the unpaid attempt failed:", error);
        }
      }
      if (payment.status === "failed") {
        const sent = await notifyTelegramOnce(`mollie:${payment.id}:declined`, `${test}❌ Paiement refusé — ${label}\n${money(payment.amount)}\n${who}`);
        return done(200, "paiement refusé", sent ? "envoyé" : "non envoyé");
      }
      return done(200, `non abouti : ${payment.status}`);
    }
    // open, pending first payments: still in progress.
    return done(200, `ignoré : statut ${payment.status}`);
  } catch (error) {
    console.error("Mollie webhook handling failed:", id, error);
    return done(500, `erreur : ${error.message}`, undefined, { error: "Traitement impossible." });
  }
}
