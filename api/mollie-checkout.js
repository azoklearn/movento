// Starts a Mollie payment for one plan and returns the hosted payment page
// to send the buyer to, straight away: no email is asked first, that was
// friction. The buyer gives it on /success after paying.
//
// So the payment carries a claim code: a random secret, in the return URL
// and in the payment's metadata, mapped here to the payment. Whoever comes
// back from Mollie with it can attach an email to that one payment
// (api/mollie-claim.js); nobody without it can.
//
// The month, 3 months and the year are subscriptions, so Mollie needs a
// customer to store the card against (sequenceType "first"): one is created
// with no email, and the email is added to it on the claim. When the email IS
// already known (a returning visitor), it is passed along and the customer
// reused, as before.
//
// What is charged comes from MOLLIE_PRICES, never from the request.
//
// plan "addons" is the options bought afterwards, from the account page:
// { plan: "addons", email, addons }. The email is required and must hold the
// lifetime access, since the options are sold with it; options it already
// holds are left out; the payment is a one-off for the rest, and comes back
// to /account.
import { randomBytes } from "node:crypto";
import { VISITOR_RE, recordAbStart } from "./_onboarding-track.js";
import { requireSession, sessionEmail } from "./_auth.js";
import { grantPaid } from "./_mollie.js";
import { Redis } from "@upstash/redis";
import { christmasPromoActive, offerEnd, PROMPT_ADDONS_ON_SALE, SOLO, upsellTotal } from "../shared/prompt-pricing.js";
import { CHECKOUT_PROVIDER, amountIn, openPayment, customerAccessLevel, teamOwnerFor, mollieReady, redisGetAccessRecord, redisGetAddons, checkoutProviderFor, methodNotAllowed, MOLLIE_ADDONS, parseAddons, MOLLIE_PACK_SIZES, MOLLIE_PRICES, strikeText, mollieApi, UPSELL_ADDONS, DOWNSELL, downsellPrice, normalizeEmail, RETIRED_PLANS } from "./_shared.js";
import { pricingVariant } from "../shared/pricing-test.js";
import { EUR_USD, priceIn } from "../shared/currency.js";
import { recordRefCheckout } from "./_refs.js";
import { ADDON_EN, CLAIM_TTL, amountOf, currencyOf, customerFor, descriptionOf, inEnglish, listPrice, localeOf, looksLikeEmail, metadataOf, newClaim, openSession, orderOf, sequenceOf, siteOf } from "./_order.js";
import { PAGE_ACTIONS, paypage, tooMany } from "./_paypage.js";

// `wallet: true` with an order: the session its Apple Pay button is drawn from
// (openSession, api/_order.js), instead of a payment on Mollie's page.
const TOO_MANY = { tooMany: true, error: "Trop d'essais ici. Continue sur la page de paiement de Mollie.", errorEn: "Too many tries here. Continue on Mollie's payment page." };

// The card Mollie keeps for an email: a valid mandate on its customer, left
// by a payment that stored the card (lifetime, the month, the year). Only a card or
// PayPal, which are charged at once; a bank debit takes days. The newest one,
// still in date.
const INSTANT_METHODS = new Set(["creditcard", "paypal"]);
async function savedCard(email) {
  let customerId = "";
  try { customerId = String((await Redis.fromEnv().get(`mollie:customer:${email}`)) || ""); } catch {}
  if (!customerId) customerId = String((await redisGetAccessRecord(email))?.customerId || "");
  if (!/^cst_[A-Za-z0-9]+$/.test(customerId)) return null;
  const list = await mollieApi(`/customers/${encodeURIComponent(customerId)}/mandates?limit=50`);
  const today = new Date().toISOString().slice(0, 10);
  const mandate = (list?._embedded?.mandates || [])
    .filter((m) => m.status === "valid" && INSTANT_METHODS.has(m.method) && (!m.details?.cardExpiryDate || m.details.cardExpiryDate >= today))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))[0];
  if (!mandate) return null;
  const label = mandate.method === "paypal"
    ? "PayPal"
    : `${mandate.details?.cardLabel || "Carte"}${mandate.details?.cardNumber ? ` •••• ${String(mandate.details.cardNumber).slice(-4)}` : ""}`;
  return { customerId, mandateId: mandate.id, method: mandate.method, label };
}

// One click: the options charged straight to the saved card, no page to go
// through. Only for the browser signed in as that email (the session cookie),
// so nobody can spend someone else's card by typing their address. Returns
// null when there is no card to use, and the caller opens the usual checkout.
async function chargeSavedCard(req, res, email, { addons, amount, description, metadata }) {
  if ((await sessionEmail(req)) !== email) return null;
  const card = await savedCard(email).catch((error) => { console.error("Mollie mandate lookup failed:", error); return null; });
  if (!card) return null;
  const redis = Redis.fromEnv();
  // A double click charges once.
  const lock = await redis.set(`mollie:oneclick:${email}`, 1, { nx: true, ex: 45 }).catch(() => "OK");
  if (!lock) return res.status(409).json({ error: "Paiement déjà en cours…", errorEn: "A payment is already going through…", busy: true });
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  let payment;
  try {
    payment = await mollieApi("/payments", {
      method: "POST",
      body: {
        amount: amountIn(amount, currencyOf(req)),
        description,
        customerId: card.customerId,
        mandateId: card.mandateId,
        sequenceType: "recurring",
        webhookUrl: `https://${host}/api/mollie-webhook`,
        metadata: { ...metadata, oneClick: "1" },
      },
    });
  } catch (error) {
    console.error("Mollie one-click charge failed:", error);
    await redis.del(`mollie:oneclick:${email}`).catch(() => {});
    return null;
  }
  if (payment.status === "paid") {
    await grantPaid(payment, email).catch((error) => console.error("One-click grant failed (the webhook retries):", error));
    // Held, the options cannot be bought twice: the next one can go now.
    await redis.del(`mollie:oneclick:${email}`).catch(() => {});
    return res.json({ charged: true, paid: true, addons, amount, card: card.label });
  }
  if (["failed", "canceled", "expired"].includes(payment.status)) {
    await redis.del(`mollie:oneclick:${email}`).catch(() => {});
    return res.status(402).json({ error: `${card.label} a été refusée. Paie avec une autre carte.`, errorEn: `${card.label} was declined. Pay with another card.`, declined: true });
  }
  // Pending for a few seconds: the page asks again (action "oneclick-status").
  return res.json({ charged: true, paid: false, paymentId: payment.id, addons, amount, card: card.label });
}

// Options added later to an account that has access: the month, or the
// prompts-only lifetime. The options it already holds are left out.
async function addonsCheckout(req, res, email) {
  if (CHECKOUT_PROVIDER !== "mollie" || !mollieReady()) {
    return res.status(400).json({ error: "Les options ne sont pas disponibles au paiement.", errorEn: "The options cannot be paid for right now." });
  }
  if (!looksLikeEmail(email)) return res.status(400).json({ error: "Entre une adresse email valide.", errorEn: "Enter a valid email address." });
  const wanted = parseAddons(req.body?.addons);
  if (!wanted.length) return res.status(400).json({ error: "Choisis au moins une option.", errorEn: "Choose at least one option." });

  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const site = `https://${host}`;
  try {
    const [level, record, held] = await Promise.all([customerAccessLevel(email), redisGetAccessRecord(email), redisGetAddons(email)]);
    // Without a record, the access is a teammate's seat, or a payment only
    // Whop knows of: the second is a buyer like any other.
    if (level !== "full" || (!record && (await teamOwnerFor(email)))) {
      return res.status(403).json({ error: "Les options s'ajoutent à un accès Movento. Cet email n'en a pas.", errorEn: "The options are added to a Movento access. This email has none.", needsAccess: true });
    }
    // Prompts made to order are counted in requests: bought again at will.
    const addons = wanted.filter((a) => !held.includes(a) || MOLLIE_ADDONS[a].credits);
    if (!addons.length) return res.status(409).json({ error: "Tu as déjà ces options.", errorEn: "You already have these options." });

    // Several options of the upsell together: the bundle's price
    // (shared/prompt-pricing.js upsellTotal, the figure shown on the page).
    const sum = addons.reduce((n, a) => n + Number(MOLLIE_ADDONS[a].price), 0);
    const { separate, total } = addons.every((a) => UPSELL_ADDONS.includes(a)) ? upsellTotal(addons, (a) => MOLLIE_ADDONS[a].price) : { separate: sum, total: sum };
    const bundle = total < separate;
    const amount = total.toFixed(2);
    const description = inEnglish(req) ? `Movento — ${addons.map((a) => ADDON_EN[a] || MOLLIE_ADDONS[a].label).join(" + ")}` : bundle && currencyOf(req) === "EUR"
      ? `Movento — Pack : ${addons.map((a) => MOLLIE_ADDONS[a].label).join(" + ")} · ${strikeText(`${separate}€`)} → ${total}€`
      : `Movento — ${addons.length > 1 ? "Options" : "Option"} : ${addons.map((a) => MOLLIE_ADDONS[a].label).join(" + ")}`;
    const metadata = { plan: "addons", addons: addons.join(","), email, ...(bundle ? { bundle: "1" } : {}), ...(VISITOR_RE.test(String(req.body?.visitor || "")) ? { visitor: String(req.body.visitor) } : {}) };
    if (req.body?.oneClick) {
      const sent = await chargeSavedCard(req, res, email, { addons, amount, description, metadata });
      if (sent) return sent;
    }
    const customerId = await customerFor(email);
    const claim = randomBytes(18).toString("base64url");
    const back = `${site}/account?email=${encodeURIComponent(email)}`;
    const redirectUrl = `${back}&paid=${claim}${addons.includes("mcp") ? "#mcp" : ""}`;
    if (req.body?.wallet === true) {
      if (await tooMany(req, "wallet")) return res.status(429).json(TOO_MANY);
      return res.json(await openSession(req, { claim, plan: "addons", amount: amountIn(amount, currencyOf(req)), description, customerId, sequenceType: "oneoff", redirectUrl, metadata }));
    }
    const payment = await openPayment(currencyOf(req), (currency) => ({
      amount: amountIn(amount, currency),
      description,
      customerId,
      sequenceType: "oneoff",
      redirectUrl,
      cancelUrl: back,
      webhookUrl: `${site}/api/mollie-webhook`,
      locale: localeOf(req),
      metadata: { ...metadata, claim },
    }));
    await Redis.fromEnv().set(`mollie:claim:${claim}`, { paymentId: payment.id, plan: "addons" }, { ex: 60 * 86400 });
    const checkoutUrl = payment?._links?.checkout?.href;
    if (!checkoutUrl) throw new Error("Mollie returned no checkout link");
    return res.json({ checkoutUrl, claim, addons, amount });
  } catch (error) {
    console.error("Mollie add-ons checkout failed:", error);
    return res.status(502).json({ error: "Le paiement n'a pas pu démarrer. Réessaie dans un instant.", errorEn: "The payment could not start. Try again in a moment." });
  }
}

// Upgrade to lifetime (/upgrade): lifetime at today's price, less what the
// email already paid for packs of prompts and, with a subscription running,
// less its last payment; both net of refunds. Signed in
// as that email only (the amount says what they bought). What they paid is
// read from Mollie, never from the request: the pack payments on the email's
// Mollie customers and those recorded for it since (mollie:packpaid:<email>,
// api/_mollie.js), each one only if it was credited to this same email.
const UPGRADE_MIN = 1;
async function packsPaidBy(email, currency) {
  const r = Redis.fromEnv();
  const record = await redisGetAccessRecord(email).catch(() => null);
  const customers = [...new Set([String((await r.get(`mollie:customer:${email}`).catch(() => "")) || ""), String(record?.customerId || "")])].filter((c) => /^cst_[A-Za-z0-9]+$/.test(c));
  const found = new Map();
  for (const c of customers) {
    const list = await mollieApi(`/customers/${encodeURIComponent(c)}/payments?limit=250`).catch(() => null);
    for (const p of list?._embedded?.payments || []) found.set(p.id, p);
  }
  const recorded = Object.keys((await r.hgetall(`mollie:packpaid:${email}`).catch(() => null)) || {});
  for (const id of recorded) {
    if (!found.has(id) && /^tr_[A-Za-z0-9]+$/.test(id)) {
      const p = await mollieApi(`/payments/${encodeURIComponent(id)}`).catch(() => null);
      if (p) found.set(id, p);
    }
  }
  const packs = [];
  for (const p of found.values()) {
    const size = MOLLIE_PACK_SIZES[p.metadata?.plan];
    if (!size || p.status !== "paid") continue;
    if (normalizeEmail(await r.get(`mollie:packdone:${p.id}`).catch(() => "")) !== email) continue;
    const paidIn = p.amount?.currency || "EUR";
    const left = Number(p.amount?.value || 0) - Number(p.amountRefunded?.value || 0);
    const net = inCurrency(left, paidIn, currency);
    if (net > 0) packs.push({ size, amount: Number(net.toFixed(2)), paidAt: p.paidAt || p.createdAt || null });
  }
  return packs.sort((a, b) => String(a.paidAt).localeCompare(String(b.paidAt)));
}
// A payment in the currency of the upgrade, at the site's rate if it was made
// in the other one.
const inCurrency = (amount, paidIn, currency) => (paidIn === currency ? amount : currency === "USD" ? priceIn(amount, "USD") : amount / EUR_USD);
// The last payment of a running subscription, first or renewal: the one its
// record was written from (api/_mollie.js). Without the options paid with it,
// which stay. null when Mollie does not know it; a Mollie that does not answer
// throws, so that no price is given that forgets it.
async function lastSubscriptionPayment(record, currency) {
  const id = String(record?.transactionId || "");
  if (!/^tr_[A-Za-z0-9]+$/.test(id)) return null;
  const p = await mollieApi(`/payments/${encodeURIComponent(id)}`).catch((error) => { if (error?.status === 404 || error?.status === 410) return null; throw error; });
  if (p?.status !== "paid") return null;
  const left = Number(p.amount?.value || 0) - Number(p.amountRefunded?.value || 0) - Number(p.amountChargedBack?.value || 0);
  const plan = Number(p.metadata?.addons ? p.metadata.base || MOLLIE_PRICES[record.kind] : p.amount?.value) || 0;
  const net = inCurrency(Math.min(left, plan), p.amount?.currency || "EUR", currency);
  return net > 0 ? { amount: Number(net.toFixed(2)), paidAt: p.paidAt || p.createdAt || null } : null;
}
async function upgradeQuote(email, currency, visitor) {
  if (RETIRED_PLANS.has("lifetime") || checkoutProviderFor("lifetime") !== "mollie" || !mollieReady()) return { status: 410, body: { error: "L'accès à vie n'est pas en vente en ce moment.", errorEn: "Lifetime access is not on sale right now." } };
  const record = await redisGetAccessRecord(email);
  if (record?.kind === "lifetime") return { status: 409, body: { already: true, error: "Tu as déjà l'accès à vie.", errorEn: "You already have lifetime access." } };
  // A subscription of this site stops with the purchase (grantLifetime,
  // api/_mollie.js); one billed elsewhere would keep charging, so that switch
  // is done by hand.
  const running = record?.type === "subscription" && !(Date.parse(record.accessUntil || "") < Date.now()) ? record : null;
  if (running && running.provider !== "mollie") return { status: 409, body: { error: "Ton email a un abonnement en cours : écris-nous, on passe ton accès à vie à la main.", errorEn: "Your email has a running subscription: write to us and we will switch you to lifetime by hand.", contact: true } };
  const lifetime = priceIn(listPrice("lifetime", pricingVariant(visitor)), currency);
  const packs = await packsPaidBy(email, currency);
  const last = running ? await lastSubscriptionPayment(running, currency) : null;
  const credit = Number((packs.reduce((sum, p) => sum + p.amount, 0) + (last?.amount || 0)).toFixed(2));
  const price = Number((lifetime - credit).toFixed(2));
  // Nothing left to pay (`covered`): no payment to open, the switch is by hand.
  if (credit > 0 && price < UPGRADE_MIN) return { status: 409, body: { error: "Ce que tu as déjà payé couvre l'accès à vie. Écris-nous : on te l'ouvre à la main.", errorEn: "What you have already paid covers lifetime access. Write to us and we will open it for you by hand.", contact: true, covered: true } };
  return { status: 200, body: { lifetime, credit, price, packs, ...(running ? { subscription: { kind: running.kind, until: running.accessUntil || null, stops: !running.cancelScheduled, paid: last?.amount || 0, paidAt: last?.paidAt || null } } : {}) } };
}
async function upgradeCheckout(req, res, email, { pay }) {
  if (!looksLikeEmail(email)) return res.status(400).json({ error: "Entre une adresse email valide.", errorEn: "Enter a valid email address." });
  if (!(await requireSession(req, res, email))) return undefined;
  try {
    const quote = await upgradeQuote(email, currencyOf(req), req.body?.visitor);
    if (quote.status !== 200 || !pay) return res.status(quote.status).json(quote.body);
    const { lifetime, credit, price, subscription } = quote.body;
    if (!credit && !subscription) return res.status(409).json({ error: "Aucun pack trouvé pour cet email : l'accès à vie est au prix affiché sur la page Tarifs.", errorEn: "No pack found for this email: lifetime access is at the price shown on Pricing.", noPacks: true });
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const site = `https://${host}`;
    const customerId = await customerFor(email);
    const claim = randomBytes(18).toString("base64url");
    const money = (n) => `${Number(n).toFixed(2).replace(/\.00$/, "").replace(".", ",")}${currencyOf(req) === "USD" ? " $" : "€"}`;
    const order = {
      amount: { currency: currencyOf(req), value: price.toFixed(2) },
      description: inEnglish(req) ? "Movento — Upgrade to lifetime access" : `Movento — Passage à l'accès à vie${credit ? ` (${money(lifetime)} − ${money(credit)} déjà payés)` : ""}`,
      customerId,
      sequenceType: "first",
      redirectUrl: `${site}/success?provider=mollie&claim=${claim}&email=${encodeURIComponent(email)}&upgrade=1`,
      metadata: { plan: "lifetime", claim, base: price.toFixed(2), upgrade: "1", credit: credit.toFixed(2), ...(subscription ? { subscription: subscription.kind || "1" } : {}), email },
    };
    if (req.body?.wallet === true) {
      if (await tooMany(req, "wallet")) return res.status(429).json(TOO_MANY);
      return res.json(await openSession(req, { ...order, claim, plan: "lifetime", redirectUrl: `${order.redirectUrl}&pay=wallet` }));
    }
    const payment = await mollieApi("/payments", {
      method: "POST",
      body: { ...order, cancelUrl: `${site}/upgrade`, webhookUrl: `${site}/api/mollie-webhook`, locale: localeOf(req) },
    });
    await Redis.fromEnv().set(`mollie:claim:${claim}`, { paymentId: payment.id, plan: "lifetime" }, { ex: 60 * 86400 });
    const checkoutUrl = payment?._links?.checkout?.href;
    if (!checkoutUrl) throw new Error("Mollie returned no checkout link");
    return res.json({ checkoutUrl, claim, price });
  } catch (error) {
    console.error("Mollie upgrade failed:", error);
    return res.status(502).json({ error: "Le paiement n'a pas pu démarrer. Réessaie dans un instant.", errorEn: "The payment could not start. Try again in a moment." });
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  res.setHeader("Cache-Control", "no-store");

  if (req.body?.action === "welcome") {
    if (!christmasPromoActive() || checkoutProviderFor("lifetime") !== "mollie" || !mollieReady()) return res.status(400).json({ error: "Cette offre n'est pas disponible." });
    try {
      const token = randomBytes(24).toString("base64url");
      const until = Math.min(Date.now() + 120000, Date.parse("2026-12-26T00:00:00+01:00"));
      await Redis.fromEnv().set(`mollie:welcome:${token}`, { until }, { ex: 120 });
      return res.json({ token, until });
    } catch { return res.status(503).json({ error: "La réduction est momentanément indisponible." }); }
  }
  // Leaving the paywall: a ticket for the downsell, good for ten minutes, on
  // lifetime and the month (DOWNSELL). The page shows its clock. None while
  // nothing on sale has a lower price to offer, nor for variant B of the pricing
  // test, whose lifetime costs less than that.
  if (req.body?.action === "downsell") {
    const variant = pricingVariant(req.body?.visitor);
    const prices = Object.fromEntries(Object.keys(DOWNSELL).filter((p) => variant !== "B" && DOWNSELL[p] > 0 && checkoutProviderFor(p) === "mollie" && !RETIRED_PLANS.has(p)).map((p) => [p, { price: downsellPrice(p), regular: Number(listPrice(p, variant)) }]));
    if (!mollieReady() || !Object.keys(prices).length) return res.status(400).json({ error: "Cette offre n'est pas disponible." });
    try {
      const token = randomBytes(24).toString("base64url");
      const until = offerEnd(Date.now() + 10 * 60 * 1000);
      await Redis.fromEnv().set(`mollie:downsell:${token}`, { until }, { ex: 11 * 60 });
      return res.json({ token, until, prices });
    } catch { return res.status(503).json({ error: "L'offre est momentanément indisponible." }); }
  }
  // The card the upsell can charge in one click, for the signed-in member:
  // only its label ("Visa •••• 4242"), never the mandate.
  if (req.body?.action === "saved-card") {
    const who = normalizeEmail(req.body?.email);
    if (!who || !mollieReady() || (await sessionEmail(req)) !== who) return res.json({ card: null });
    const card = await savedCard(who).catch(() => null);
    return res.json({ card: card ? { label: card.label, method: card.method } : null });
  }
  // A one-click charge still pending: asked again by the page for a few
  // seconds, the options granted as soon as Mollie says paid.
  if (req.body?.action === "oneclick-status") {
    const who = normalizeEmail(req.body?.email);
    const id = String(req.body?.paymentId || "");
    if (!who || !/^tr_[A-Za-z0-9]+$/.test(id) || (await sessionEmail(req)) !== who) return res.status(403).json({ error: "Non autorisé." });
    try {
      const payment = await mollieApi(`/payments/${encodeURIComponent(id)}`);
      if (payment.metadata?.plan !== "addons" || normalizeEmail(payment.metadata?.email) !== who) return res.status(403).json({ error: "Non autorisé." });
      if (payment.status === "paid") {
        await grantPaid(payment, who);
        await Redis.fromEnv().del(`mollie:oneclick:${who}`).catch(() => {});
        return res.json({ paid: true });
      }
      if (["failed", "canceled", "expired"].includes(payment.status)) {
        await Redis.fromEnv().del(`mollie:oneclick:${who}`).catch(() => {});
        return res.json({ paid: false, declined: true, error: "Ta carte a été refusée. Paie avec une autre carte." });
      }
      return res.json({ paid: false, pending: true });
    } catch (error) {
      console.error("One-click status failed:", error);
      return res.status(502).json({ error: "Vérification impossible pour le moment." });
    }
  }
  if (req.body?.action === "upgrade-quote" || req.body?.action === "upgrade") {
    return upgradeCheckout(req, res, normalizeEmail(req.body?.email), { pay: req.body.action === "upgrade" });
  }
  // Paying on our own page (/paiement).
  if (PAGE_ACTIONS.has(req.body?.action)) return paypage(req, res);
  const plan = String(req.body?.plan || "");
  const email = normalizeEmail(req.body?.email);
  if (plan === "addons") {
    const wanted = parseAddons(req.body?.addons);
    const onSale = PROMPT_ADDONS_ON_SALE || (wanted.length > 0 && wanted.every((a) => UPSELL_ADDONS.includes(a)));
    return onSale ? addonsCheckout(req, res, email) : res.status(410).json({ error: "Ces options ne sont plus proposées.", errorEn: "These options are no longer offered." });
  }
  // What is bought and what it costs (api/_order.js).
  const order = await orderOf(req);
  if (order.refused) return res.status(order.refused.status).json(order.refused.body);
  const { knownEmail, ab } = order;
  const site = siteOf(req);
  try {
    const customerId = await customerFor(knownEmail);
    const claim = newClaim();
    const payment = await openPayment(currencyOf(req), (currency) => ({
      amount: amountOf(order, currency),
      description: descriptionOf(order, currency, inEnglish(req)),
      customerId,
      sequenceType: sequenceOf(plan),
      redirectUrl: `${site}/success?provider=mollie&claim=${claim}${plan === SOLO.plan ? `&plan=${SOLO.plan}` : knownEmail ? `&email=${encodeURIComponent(knownEmail)}` : ""}`,
      // Back on the pricing page with the claim, which is what lets the page
      // offer the year at the win-back price to someone who left.
      cancelUrl: `${site}/pricing?left=${claim}`,
      webhookUrl: `${site}/api/mollie-webhook`,
      locale: localeOf(req),
      metadata: metadataOf(req, order, { claim, currency }),
    }));
    // Kept 60 days: long enough for a buyer who closes the tab and comes back.
    await Redis.fromEnv().set(`mollie:claim:${claim}`, { paymentId: payment.id, plan }, { ex: CLAIM_TTL });
    if (ab) await recordAbStart(ab, req.body?.visitor);
    await recordRefCheckout(req.body?.ref, req.body?.visitor);
    const checkoutUrl = payment?._links?.checkout?.href;
    if (!checkoutUrl) throw new Error("Mollie returned no checkout link");
    return res.json({ checkoutUrl, claim, currency: payment.amount?.currency });
  } catch (error) {
    console.error("Mollie checkout failed:", error);
    return res.status(502).json({ error: "Le paiement n'a pas pu démarrer. Réessaie dans un instant.", errorEn: "The payment could not start. Try again in a moment." });
  }
}
