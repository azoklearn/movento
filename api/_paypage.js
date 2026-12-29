// Paying on movento.dev itself (/paiement, src/PaymentPage.jsx) rather than on
// Mollie's page. Same prices, same claim code, same webhook, same access: only
// where the buyer pays changes. Called by api/mollie-checkout.js.
//
//   action "page"    what the page shows: the plan and its price today, the
//                    options, what each set of them comes to, and which ways to
//                    pay are switched on at Mollie
//   action "card"    a payment from the card fields. The numbers are typed in
//                    Mollie's own frames and never reach us: the page sends a
//                    one-time token (docs.mollie.com/docs/mollie-components).
//                    Answers with the bank's confirmation page (3-D Secure)
//   action "wallet"  the session the Apple Pay and Google Pay buttons need
//                    (docs.mollie.com/docs/custom-checkout-components). Mollie
//                    keeps it 15 minutes; the page asks for another before, and
//                    whenever the basket changes
//   action "status"  back from the bank: paid, refused and why, or not yet
//
// The page sends the total it is showing with a card payment: a total that is
// not the server's any more (an offer that ended, a price that rose) is refused
// and shown again, so nobody pays another figure than the one on the button.
import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";
import { recordAbStart } from "./_onboarding-track.js";
import { help } from "./_payment-help.js";
import { recordRefCheckout } from "./_refs.js";
import { MOLLIE_ADDONS, MOLLIE_PACK_SIZES, MOLLIE_PLAN_MONTHS, UPSELL_ADDONS, checkoutProviderFor, mollieApi, mollieReady, mollieRefusal, mollieTestMode, notifyTelegramOnce, RETIRED_PLANS } from "./_shared.js";
import { priceIn } from "../shared/currency.js";
import { SOLO } from "../shared/prompt-pricing.js";
import { pricingVariant } from "../shared/pricing-test.js";
import { CLAIM_TTL, addonName, amountOf, claimEntry, currencyOf, customerFor, descriptionOf, figuresOf, inEnglish, listPrice, localeOf, metadataOf, newClaim, openSession, optionsWith, orderOf, sequenceOf, setsOf, siteOf, walletCustomer } from "./_order.js";

export const PAGE_ACTIONS = new Set(["page", "card", "wallet", "status", "help"]);

// Tries per address over a quarter of an hour. A payment form is where stolen
// card numbers get tried by the hundred; past a few cards the buyer is sent to
// Mollie's own page, which has its own defences.
const WINDOW = 15 * 60;
// A wallet button opens its session when it is about to be seen, several on a
// page, and phones share their address with many others: a lot more of those.
const TRIES = { page: 120, card: 8, wallet: 600, status: 300, help: 12 };
function addressOf(req) {
  const ip = String(req.headers?.["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  // One household is one IPv6 block, not one address.
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
}
export async function tooMany(req, action) {
  try {
    const key = `pay:tries:${action}:${addressOf(req)}`;
    const p = Redis.fromEnv().pipeline();
    p.set(key, 0, { nx: true, ex: WINDOW });
    p.incr(key);
    const [, n] = await p.exec();
    return Number(n) > TRIES[action];
  } catch (error) {
    console.error("Payment tries not counted:", error?.message || error);
    return false;
  }
}

// What Mollie says about the shop: its public profile id, which the card
// fields need, and the ways to pay switched on for this kind of payment. Asked
// once every ten minutes per server.
const KEEP = 10 * 60 * 1000;
const kept = new Map();
async function keep(key, read) {
  const known = kept.get(key);
  if (known && Date.now() - known.at < KEEP) return known.value;
  const value = await read();
  kept.set(key, { at: Date.now(), value });
  return value;
}
const profileId = () => keep("profile", async () => String((await mollieApi("/profiles/me")).id || ""));
const methodsFor = (sequence, amount) => keep(`methods:${sequence}:${amount.currency}`, async () => {
  const q = new URLSearchParams({ sequenceType: sequence, "amount[currency]": amount.currency, "amount[value]": amount.value, includeWallets: "applepay,googlepay" });
  const list = await mollieApi(`/methods?${q}`);
  return (list?._embedded?.methods || []).filter((m) => !m.status || m.status === "activated").map((m) => m.id);
});

// A pack's own extra: the next size up, or every prompt, when it is a small
// step from the one chosen.
const NEXT = { pack2: "pack5", pack5: "pack10", pack10: "lifetime" };
const SMALL_STEP = 60;
function biggerThan(order, variant, currency) {
  const next = NEXT[order.plan];
  if (!next || order.special || RETIRED_PLANS.has(next) || checkoutProviderFor(next) !== "mollie") return null;
  const price = Number(listPrice(next, variant));
  if (!(price - Number(order.base) > 0 && price - Number(order.base) <= SMALL_STEP)) return null;
  const there = priceIn(price, currency);
  return { plan: next, size: MOLLIE_PACK_SIZES[next] || null, price: there, more: Number((there - priceIn(order.base, currency)).toFixed(2)) };
}

async function page(req, res) {
  const order = await orderOf(req);
  if (order.refused) return res.status(order.refused.status).json(order.refused.body);
  const currency = currencyOf(req);
  const alone = { ...order, addons: [], extra: 0 };
  const { price } = figuresOf(alone, currency);
  const regular = priceIn(order.regular, currency);
  const [profile, methods] = await Promise.all([
    profileId().catch((error) => { console.error("Mollie profile not read:", error?.message || error); return ""; }),
    methodsFor(sequenceOf(order.plan), amountOf(alone, currency)).catch((error) => { console.error("Mollie methods not read:", error?.message || error); return []; }),
  ]);
  await recordRefCheckout(req.body?.ref, req.body?.visitor);
  return res.json({
    plan: order.plan,
    currency,
    price,
    ...(price < regular ? { regular } : {}),
    size: MOLLIE_PACK_SIZES[order.plan] || null,
    // What each option costs alone, and what every set of them comes to: the page
    // never adds up a price itself.
    options: optionsWith(order.plan).map((id) => ({ id, price: priceIn(Number(MOLLIE_ADDONS[id].price), currency) })),
    sets: setsOf(order, currency),
    bigger: biggerThan(order, pricingVariant(req.body?.visitor), currency),
    // A subscription says how often it comes back, and at what price.
    renews: MOLLIE_PLAN_MONTHS[order.plan] ? { months: MOLLIE_PLAN_MONTHS[order.plan], price } : null,
    card: profile && methods.includes("creditcard") ? { profileId: profile, testmode: mollieTestMode() } : null,
    wallets: { applepay: methods.includes("applepay"), googlepay: methods.includes("googlepay") },
    // PayPal and the like, on Mollie's own page.
    others: methods.some((id) => !["creditcard", "applepay", "googlepay"].includes(id)),
  });
}

async function card(req, res) {
  const token = String(req.body?.cardToken || "");
  if (!/^tkn_[A-Za-z0-9]{6,64}$/.test(token)) return res.status(400).json({ error: "Vérifie les numéros de ta carte.", errorEn: "Check your card details." });
  const order = await orderOf(req);
  if (order.refused) return res.status(order.refused.status).json(order.refused.body);
  if (!order.knownEmail) return res.status(400).json({ field: "email", error: "Entre une adresse email valide.", errorEn: "Enter a valid email address." });
  const currency = currencyOf(req);
  const amount = amountOf(order, currency);
  if (Number(req.body?.total) !== Number(amount.value)) return res.status(409).json({ changed: true, error: "Le prix vient de changer. Vérifie le total avant de payer.", errorEn: "The price has just changed. Check the total before paying." });

  const site = siteOf(req);
  const claim = newClaim();
  const back = `${site}/paiement?retour=${claim}`;
  let payment;
  try {
    const customerId = await customerFor(order.knownEmail);
    payment = await mollieApi("/payments", {
      method: "POST",
      // The same token sent twice is the same payment.
      idempotencyKey: createHash("sha256").update(token).digest("hex"),
      body: {
        method: "creditcard",
        cardToken: token,
        amount,
        description: descriptionOf(order, currency, inEnglish(req)),
        customerId,
        sequenceType: sequenceOf(order.plan),
        redirectUrl: back,
        cancelUrl: back,
        webhookUrl: `${site}/api/mollie-webhook`,
        locale: localeOf(req),
        metadata: { ...metadataOf(req, order, { claim, currency }), via: "card" },
      },
    });
  } catch (error) {
    if (!mollieRefusal(error)) throw error;
    console.error("Mollie refused a card payment:", error?.message || error);
    // Dollars refused by the account: the page says so and shows the euros,
    // which the buyer then agrees to with a second click.
    if (currency === "USD") {
      await notifyTelegramOnce(`usd-refused:${new Date().toISOString().slice(0, 10)}`, `⚠️ Mollie a refusé un paiement en dollars sur la page de paiement : proposé en euros à la place.\n${String(error?.message || error).slice(0, 300)}`).catch(() => {});
      return res.status(409).json({ eurosOnly: true, error: "Ce paiement se fait en euros. Voici le montant exact.", errorEn: "This payment is made in euros. Here is the exact amount." });
    }
    return res.status(402).json({ declined: true, error: "Ta carte n'a pas été acceptée. Rien n'a été prélevé.", errorEn: "Your card was not accepted. Nothing was charged." });
  }
  await Redis.fromEnv().set(`mollie:claim:${claim}`, { paymentId: payment.id, plan: order.plan }, { ex: CLAIM_TTL });
  if (order.ab) await recordAbStart(order.ab, req.body?.visitor);
  // No bank page to go through: the result is already known, and read the same
  // way as after the bank.
  return res.json({ next: payment?._links?.checkout?.href || back, claim });
}

async function wallet(req, res) {
  const order = await orderOf(req);
  if (order.refused) return res.status(order.refused.status).json(order.refused.body);
  const currency = currencyOf(req);
  const english = inEnglish(req);
  const { price, lines, off, total } = figuresOf(order, currency);
  const amount = amountOf(order, currency);
  if (Number(amount.value) !== total) throw new Error("The session's lines do not add up to its amount");
  const money = (n) => ({ currency, value: n.toFixed(2) });
  const line = (type, description, n) => ({ type, description, quantity: 1, unitPrice: money(n), totalAmount: money(n) });
  const visitor = String(req.body?.visitor || "");
  const site = siteOf(req);
  const claim = newClaim();
  const customerId = await walletCustomer(visitor);
  const solo = order.plan === SOLO.plan;
  return res.json(await openSession(req, {
    claim,
    plan: order.plan,
    amount,
    description: descriptionOf(order, currency, english),
    lines: [
      line("digital", descriptionOf({ ...order, addons: [] }, currency, english), price),
      ...lines.map((l) => line("digital", addonName(l.id, english), l.price)),
      ...(off > 0 ? [line("discount", english ? "Taken together" : "Prises ensemble", -off)] : []),
    ],
    customerId,
    sequenceType: sequenceOf(order.plan),
    // Paid from a button of the site (`site`), the buyer comes back where Mollie's
    // own page would have sent them; from /paiement, to /paiement.
    redirectUrl: solo || req.body?.site === true
      ? `${site}/success?provider=mollie&claim=${claim}${solo ? `&plan=${SOLO.plan}` : order.knownEmail ? `&email=${encodeURIComponent(order.knownEmail)}` : ""}&pay=wallet`
      : `${site}/paiement?retour=${claim}`,
    metadata: metadataOf(req, order, { claim, currency }),
  }));
}

// Back from the bank with the claim code. Nothing is granted here: /success
// does it (api/mollie-claim.js), and the webhook without waiting for it.
async function status(req, res) {
  const claim = String(req.body?.claim || "");
  const entry = await claimEntry(claim);
  if (!entry) return res.status(404).json({ status: "unknown" });
  const basket = (metadata) => ({ plan: String(metadata?.plan || entry.plan || ""), options: String(metadata?.addons || "").split(",").filter((a) => UPSELL_ADDONS.includes(a)) });
  if (!entry.paymentId) {
    const session = await mollieApi(`/sessions/${encodeURIComponent(entry.sessionId)}`);
    // Finished, but the payment has not shown up yet.
    return res.json({ status: session.status === "completed" ? "pending" : "open", ...basket() });
  }
  const payment = await mollieApi(`/payments/${encodeURIComponent(entry.paymentId)}`);
  if (payment.metadata?.claim !== claim) return res.status(404).json({ status: "unknown" });
  const failed = ["failed", "canceled", "expired"].includes(payment.status);
  return res.json({
    status: payment.status === "paid" ? "paid" : failed ? "failed" : payment.status === "open" ? "open" : "pending",
    ...basket(payment.metadata),
    ...(payment.status === "paid" && payment.metadata?.email ? { email: payment.metadata.email } : {}),
    ...(failed ? { reason: payment.status === "failed" ? String(payment.details?.failureReason || "") : payment.status } : {}),
  });
}

export async function paypage(req, res) {
  const { action } = req.body;
  if (!mollieReady()) return res.status(400).json({ error: "Le paiement n'est pas disponible.", errorEn: "Payment is not available." });
  if (await tooMany(req, action)) return res.status(429).json({ tooMany: true, error: "Trop d'essais ici. Continue sur la page de paiement de Mollie.", errorEn: "Too many tries here. Continue on Mollie's payment page." });
  try {
    return await { page, card, wallet, status, help }[action](req, res);
  } catch (error) {
    console.error(`Payment page "${action}" failed:`, error);
    return res.status(502).json({ error: "Le paiement n'a pas pu démarrer. Réessaie dans un instant.", errorEn: "The payment could not start. Try again in a moment." });
  }
}
