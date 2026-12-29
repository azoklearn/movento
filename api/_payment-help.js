// "The payment did not go through" (/success): the buyer leaves an email to be
// helped. Mollie takes payments without one, so this is the only way to write
// back to someone whose bank said no.
//
// POST /api/mollie-checkout { action: "help", claim, email }. The claim is the
// code of the return address; only a payment Mollie says is over without being
// paid is written about. The owner gets the email on Telegram with the reason,
// and it is kept on the lead (/admin), like any unpaid attempt whose email is
// known (api/mollie-webhook.js).
import { Redis } from "@upstash/redis";
import { claimEntry } from "./_order.js";
import { MOLLIE_PLAN_LABELS, mollieApi, mollieTestMode, normalizeEmail, notifyTelegram } from "./_shared.js";

const looksLikeEmail = (email) => email.length <= 120 && /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(email);

// What Mollie calls each refusal, and what it means for the buyer.
const REASONS = {
  authentication_abandoned: "n'a pas validé auprès de sa banque (3-D Secure)",
  authentication_failed: "la validation auprès de sa banque a échoué (3-D Secure)",
  authentication_required: "sa banque demande une validation (3-D Secure)",
  authentication_unavailable_acs: "la validation de sa banque ne répondait pas (3-D Secure)",
  card_declined: "carte refusée",
  card_expired: "carte expirée",
  inactive_card: "carte pas active, ou paiements en ligne bloqués",
  insufficient_funds: "pas assez d'argent sur la carte",
  invalid_card_holder_name: "nom du titulaire incorrect",
  invalid_card_number: "numéro de carte incorrect",
  invalid_card_type: "type de carte non accepté",
  invalid_cvv: "code de sécurité incorrect",
  possible_fraud: "bloqué par sécurité (soupçon de fraude)",
  refused_by_issuer: "refusé par sa banque",
  unknown_reason: "la banque n'a pas dit pourquoi",
};
const WAYS = { creditcard: "carte", applepay: "Apple Pay", googlepay: "Google Pay", paypal: "PayPal", bancontact: "Bancontact", ideal: "iDEAL" };

export function refusalOf(payment) {
  if (payment.status === "canceled") return "a annulé le paiement";
  if (payment.status === "expired") return "n'a pas fini à temps";
  const why = String(payment.details?.failureReason || "");
  return REASONS[why] || why.replace(/[^a-z0-9_ -]/gi, "").slice(0, 60) || "la banque n'a pas dit pourquoi";
}

export async function help(req, res) {
  const email = normalizeEmail(req.body?.email);
  if (!looksLikeEmail(email)) return res.status(400).json({ error: "Entre une adresse email valide.", errorEn: "Enter a valid email address." });
  const claim = String(req.body?.claim || "");
  const entry = await claimEntry(claim);
  const payment = entry?.paymentId ? await mollieApi(`/payments/${encodeURIComponent(entry.paymentId)}`) : null;
  if (!payment || payment.metadata?.claim !== claim) return res.status(404).json({ error: "Ce paiement est introuvable. Écris-nous à movento.dev@gmail.com.", errorEn: "We cannot find this payment. Email movento.dev@gmail.com." });
  if (!["failed", "canceled", "expired"].includes(payment.status)) return res.status(409).json({ error: "Ce paiement n'a pas été refusé. Recharge la page.", errorEn: "This payment was not refused. Reload the page." });

  const redis = Redis.fromEnv();
  // One message per payment and address; a mistyped address can be put right,
  // three times at most.
  const key = `mollie:help:${payment.id}`;
  const asked = await redis.get(key);
  if (asked === email) return res.json({ ok: true });
  if (asked) {
    const again = await redis.incr(`${key}:n`);
    if (again === 1) await redis.expire(`${key}:n`, 30 * 86400);
    if (again > 3) return res.json({ ok: true });
  }

  const plan = String(payment.metadata?.plan || "");
  const reason = refusalOf(payment);
  const paid = payment.amount ? `${Number(payment.amount.value).toFixed(2).replace(".", ",")} ${payment.amount.currency === "USD" ? "$" : "€"}` : "";
  const way = WAYS[payment.details?.wallet] || WAYS[payment.method] || "";
  let kept = false;
  try {
    const lead = (await redis.get(`lead:${email}`)) || { email, registeredAt: new Date().toISOString(), source: "checkout" };
    lead.lastAttempt = { status: payment.status, plan, amount: String(payment.amount?.value || ""), at: payment.createdAt || new Date().toISOString(), payment: payment.id, reason, help: true };
    await redis.set(`lead:${email}`, lead);
    await redis.zadd("leads", { score: Date.now(), member: email });
    kept = true;
  } catch (error) {
    console.error("Payment help: the lead was not kept:", error?.message || error);
  }
  const sent = await notifyTelegram([
    `${mollieTestMode() || payment.mode === "test" ? "🧪 TEST · " : ""}🆘 Paiement refusé : cette personne veut de l'aide`,
    email,
    `${MOLLIE_PLAN_LABELS[plan] || plan}${paid ? `, ${paid}` : ""}${way ? `, par ${way}` : ""}`,
    `Raison : ${reason}`,
  ].join("\n"));
  if (!sent && !kept) return res.status(502).json({ error: "L'envoi n'a pas marché. Écris-nous à movento.dev@gmail.com.", errorEn: "That could not be sent. Email movento.dev@gmail.com." });
  await redis.set(key, email, { ex: 30 * 86400 }).catch(() => {});
  return res.json({ ok: true });
}
