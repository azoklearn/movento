// Starts a Mollie payment for one plan and returns the hosted payment page
// to send the buyer to, straight away: no email is asked first, that was
// friction. The buyer gives it on /success after paying.
//
// So the payment carries a claim code: a random secret, in the return URL
// and in the payment's metadata, mapped here to the payment. Whoever comes
// back from Mollie with it can attach an email to that one payment
// (api/mollie-claim.js); nobody without it can.
//
// 3 months and the year are subscriptions, so Mollie needs a customer to store the card
// against (sequenceType "first"): one is created with no email, and the email
// is added to it on the claim. When the email IS already known (a returning
// visitor), it is passed along and the customer reused, as before.
//
// What is charged comes from MOLLIE_PRICES, never from the request.
//
// plan "addons" is the options bought afterwards, from the account page:
// { plan: "addons", email, addons }. The email is required and must hold the
// lifetime access, since the options are sold with it; options it already
// holds are left out; the payment is a one-off for the rest, and comes back
// to /account.
import { createHash, randomBytes } from "node:crypto";
import { VISITOR_RE } from "./_onboarding-track.js";
import { requireSession, sessionEmail } from "./_auth.js";
import { grantPaid } from "./_mollie.js";
import { Redis } from "@upstash/redis";
import { christmasPromoActive, EMAIL_PROMO, emailPromoActive, PROMPT_ADDONS_ON_SALE, upsellTotal } from "../shared/prompt-pricing.js";
import { CHECKOUT_PROVIDER, amountIn, openPayment, customerAccessLevel, teamOwnerFor, mollieReady, redisGetAccessRecord, redisGetAddons, checkoutProviderFor, methodNotAllowed, MOLLIE_ADDONS, INCLUDED_ADDONS, parseAddons, MOLLIE_LIFETIME_PROMO, MOLLIE_PACK_SIZES, MOLLIE_PLAN_LABELS, MOLLIE_PRICES, strikeText, mollieApi, UPSELL_ADDONS, DOWNSELL, downsellPrice, mollieWinbackEligibility, normalizeEmail, RETIRED_PLANS } from "./_shared.js";
import { PRICING_B_MONTHLY, pricingVariant } from "../shared/pricing-test.js";
import { EUR_USD, currencyAsked, priceIn } from "../shared/currency.js";
import { abTag, recordAbStart } from "./_onboarding-track.js";
import { recordRefCheckout } from "./_refs.js";

const looksLikeEmail = (email) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);

async function customerFor(email) {
  if (!email) {
    const customer = await mollieApi("/customers", { method: "POST", body: { metadata: { source: "movento.dev" } } });
    return customer.id;
  }
  const key = `mollie:customer:${email}`;
  let redis = null;
  try {
    redis = Redis.fromEnv();
    const known = await redis.get(key);
    if (known) return String(known);
  } catch {
    // No Redis: a new customer each time, which Mollie handles fine.
  }
  const customer = await mollieApi("/customers", { method: "POST", body: { email, metadata: { source: "movento.dev" } } });
  try { await redis?.set(key, customer.id); } catch {}
  return customer.id;
}

// What Mollie's checkout shows for lifetime: the offer, the struck price and
// the price paid, e.g. "Movento — Accès à vie · Offre 3̶4̶9̶€ → 249€" when MOLLIE_LIFETIME_ANCHOR is set.
// The language of the page the buyer comes from: Mollie's own page follows it,
// and so does what the payment is called there.
const inEnglish = (req) => req.body?.lang === "en";
const localeOf = (req) => (inEnglish(req) ? "en_US" : "fr_FR");
const currencyOf = (req) => currencyAsked(req.body?.currency);
const PLAN_EN = { lifetime: "Lifetime access", lifetime_plus: "Lifetime access + options", m1: "Monthly", m3: "3 months", m12: "Yearly" };
const ADDON_EN = { mcp: "Movento MCP", ai: "The prompt in your brand (AI)", leads: "Clients to contact" };

function lifetimeDescription(amount, offer, currency = "EUR") {
  // In dollars, no price in the wording: Mollie writes the one it charges.
  if (currency !== "EUR") return `Movento — Accès à vie${offer ? " · offre spéciale" : ""}`;
  const paid = `${Number(amount).toFixed(2).replace(/\.00$/, "").replace(".", ",")}€`;
  const { anchor, label } = MOLLIE_LIFETIME_PROMO;
  // The win-back is struck against the regular lifetime price, which is real.
  const regular = `${Number(MOLLIE_PRICES.lifetime).toFixed(2).replace(/\.00$/, "").replace(".", ",")}€`;
  if (offer) return `Movento — Accès à vie · offre spéciale ${strikeText(anchor ? `${anchor}€` : regular)} → ${paid}`;
  if (anchor) return `Movento — Accès à vie · ${label} ${strikeText(`${anchor}€`)} → ${paid}`;
  return label ? `Movento — Accès à vie · ${label}` : "Movento — Accès à vie";
}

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
    const payment = await openPayment(currencyOf(req), (currency) => ({
      amount: amountIn(amount, currency),
      description,
      customerId,
      sequenceType: "oneoff",
      redirectUrl: `${back}&paid=${claim}${addons.includes("mcp") ? "#mcp" : ""}`,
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
async function upgradeQuote(email, currency) {
  if (RETIRED_PLANS.has("lifetime") || checkoutProviderFor("lifetime") !== "mollie" || !mollieReady()) return { status: 410, body: { error: "L'accès à vie n'est pas en vente en ce moment.", errorEn: "Lifetime access is not on sale right now." } };
  const record = await redisGetAccessRecord(email);
  if (record?.kind === "lifetime") return { status: 409, body: { already: true, error: "Tu as déjà l'accès à vie.", errorEn: "You already have lifetime access." } };
  // A subscription of this site stops with the purchase (grantLifetime,
  // api/_mollie.js); one billed elsewhere would keep charging, so that switch
  // is done by hand.
  const running = record?.type === "subscription" && !(Date.parse(record.accessUntil || "") < Date.now()) ? record : null;
  if (running && running.provider !== "mollie") return { status: 409, body: { error: "Ton email a un abonnement en cours : écris-nous, on passe ton accès à vie à la main.", errorEn: "Your email has a running subscription: write to us and we will switch you to lifetime by hand.", contact: true } };
  const lifetime = priceIn(MOLLIE_PRICES.lifetime, currency);
  const packs = await packsPaidBy(email, currency);
  const last = running ? await lastSubscriptionPayment(running, currency) : null;
  const credit = Number((packs.reduce((sum, p) => sum + p.amount, 0) + (last?.amount || 0)).toFixed(2));
  const price = Number((lifetime - credit).toFixed(2));
  if (credit > 0 && price < UPGRADE_MIN) return { status: 409, body: { error: "Écris-nous : on passe ton accès à vie à la main.", errorEn: "Write to us: we will switch your access to lifetime by hand.", contact: true } };
  return { status: 200, body: { lifetime, credit, price, packs, ...(running ? { subscription: { kind: running.kind, until: running.accessUntil || null, stops: !running.cancelScheduled, paid: last?.amount || 0, paidAt: last?.paidAt || null } } : {}) } };
}
async function upgradeCheckout(req, res, email, { pay }) {
  if (!looksLikeEmail(email)) return res.status(400).json({ error: "Entre une adresse email valide.", errorEn: "Enter a valid email address." });
  if (!(await requireSession(req, res, email))) return undefined;
  try {
    const quote = await upgradeQuote(email, currencyOf(req));
    if (quote.status !== 200 || !pay) return res.status(quote.status).json(quote.body);
    const { lifetime, credit, price, subscription } = quote.body;
    if (!credit && !subscription) return res.status(409).json({ error: "Aucun pack trouvé pour cet email : l'accès à vie est au prix affiché sur la page Tarifs.", errorEn: "No pack found for this email: lifetime access is at the price shown on Pricing.", noPacks: true });
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const site = `https://${host}`;
    const customerId = await customerFor(email);
    const claim = randomBytes(18).toString("base64url");
    const money = (n) => `${Number(n).toFixed(2).replace(/\.00$/, "").replace(".", ",")}${currencyOf(req) === "USD" ? " $" : "€"}`;
    const payment = await mollieApi("/payments", {
      method: "POST",
      body: {
        amount: { currency: currencyOf(req), value: price.toFixed(2) },
        description: inEnglish(req) ? "Movento — Upgrade to lifetime access" : `Movento — Passage à l'accès à vie${credit ? ` (${money(lifetime)} − ${money(credit)} déjà payés)` : ""}`,
        customerId,
        sequenceType: "first",
        redirectUrl: `${site}/success?provider=mollie&claim=${claim}&email=${encodeURIComponent(email)}&upgrade=1`,
        cancelUrl: `${site}/upgrade`,
        webhookUrl: `${site}/api/mollie-webhook`,
        locale: localeOf(req),
        metadata: { plan: "lifetime", claim, base: price.toFixed(2), upgrade: "1", credit: credit.toFixed(2), ...(subscription ? { subscription: subscription.kind || "1" } : {}), email },
      },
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

// A code to test the real payment end to end: lifetime only (paid once, so no
// subscription can follow), at 1 €, a few uses, a short life. Only its
// SHA-256 is written here; the code itself was given to the owner.
const TEST_CODE = { sha256: "66d4e2024cdf44ef96acf565c247ec8f3640766b871701543869bf74039a8583", plan: "lifetime", price: "1.00", uses: 5, until: Date.parse("2026-12-16T23:59:59+01:00") };
const testCodeMatches = (code) => createHash("sha256").update(String(code || "").trim().toUpperCase()).digest("hex") === TEST_CODE.sha256;

// The pricing A/B test (shared/pricing-test.js): the visitor's variant sets
// what is for sale and at what price. B is offered the month alone.
const B_ONLY = new Set(["m1"]);
const inVariant = (plan, variant) => variant !== "B" || B_ONLY.has(plan);
const listPrice = (plan, variant) => (variant === "B" && plan === "m1" ? PRICING_B_MONTHLY.toFixed(2) : MOLLIE_PRICES[plan]);
const downsellFor = (plan, variant) => (variant === "B" && plan === "m1" ? Number((PRICING_B_MONTHLY - DOWNSELL.m1).toFixed(2)) : downsellPrice(plan));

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
  // the month, the year or lifetime (DOWNSELL). The page shows its clock.
  if (req.body?.action === "downsell") {
    if (!mollieReady()) return res.status(400).json({ error: "Cette offre n'est pas disponible." });
    try {
      const token = randomBytes(24).toString("base64url");
      const until = Date.now() + 10 * 60 * 1000;
      await Redis.fromEnv().set(`mollie:downsell:${token}`, { until }, { ex: 11 * 60 });
      const variant = pricingVariant(req.body?.visitor);
      const prices = Object.fromEntries(Object.keys(DOWNSELL).filter((p) => checkoutProviderFor(p) === "mollie" && !RETIRED_PLANS.has(p) && inVariant(p, variant)).map((p) => [p, { price: downsellFor(p, variant), regular: Number(listPrice(p, variant)) }]));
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
  const plan = String(req.body?.plan || "");
  const email = normalizeEmail(req.body?.email);
  if (plan === "addons") {
    const wanted = parseAddons(req.body?.addons);
    const onSale = PROMPT_ADDONS_ON_SALE || (wanted.length > 0 && wanted.every((a) => UPSELL_ADDONS.includes(a)));
    return onSale ? addonsCheckout(req, res, email) : res.status(410).json({ error: "Ces options ne sont plus proposées.", errorEn: "These options are no longer offered." });
  }
  if (RETIRED_PLANS.has(plan) || checkoutProviderFor(plan) !== "mollie") {
    return res.status(400).json({ error: "Cette offre n'est pas disponible au paiement." });
  }
  const variant = pricingVariant(req.body?.visitor);
  // The test code (TEST-…) still buys lifetime from either variant.
  if (!inVariant(plan, variant) && !req.body?.code) {
    return res.status(400).json({ error: "Cette offre n'est pas disponible au paiement." });
  }
  // Optional: used when known, never required.
  const knownEmail = looksLikeEmail(email) ? email : "";

  // The win-back price, only on the plan the buyer left and only while that
  // payment still earns it (api/_shared.js).
  let offer = null;
  if (req.body?.offer) {
    try {
      const check = await mollieWinbackEligibility(String(req.body.offer), { left: req.body?.left === true, grace: 30 * 1000 });
      if (check.eligible && check.plan === plan) offer = { from: String(req.body.offer), price: check.price };
    } catch (error) {
      console.error("Mollie win-back check failed:", error);
    }
    // Asked for at the offer's price and no longer owed it: refused, rather
    // than sent to pay the full price behind a button that named another.
    if (!offer) return res.status(409).json({ error: "Cette offre est terminée. Les formules restent disponibles au prix affiché.", errorEn: "This offer has ended. The plans are still available at the price shown.", offerEnded: true });
  }
  let welcome = false;
  if (req.body?.welcome) {
    const token = String(req.body.welcome);
    if (plan !== "lifetime" || !/^[A-Za-z0-9_-]{32}$/.test(token) || !christmasPromoActive()) return res.status(409).json({ error: "La réduction de bienvenue est terminée." });
    try {
      const record = await Redis.fromEnv().get(`mollie:welcome:${token}`);
      if (!record || Date.now() >= Number(record.until)) return res.status(409).json({ error: "La réduction de bienvenue est terminée." });
      welcome = true;
    } catch { return res.status(503).json({ error: "Impossible de vérifier la réduction. Réessaie." }); }
  }
  let downsell = false;
  if (req.body?.downsell) {
    const token = String(req.body.downsell);
    if (!Object.hasOwn(DOWNSELL, plan) || !/^[A-Za-z0-9_-]{32}$/.test(token)) return res.status(409).json({ error: "Cette offre est terminée. Les formules restent disponibles au prix affiché.", offerEnded: true });
    try {
      const record = await Redis.fromEnv().get(`mollie:downsell:${token}`);
      if (!record || Date.now() >= Number(record.until)) return res.status(409).json({ error: "Cette offre est terminée. Les formules restent disponibles au prix affiché.", offerEnded: true });
      downsell = true;
    } catch { return res.status(503).json({ error: "Impossible de vérifier l'offre. Réessaie." }); }
  }
  // The Christmas email's link (shared/prompt-pricing.js EMAIL_PROMO): its key
  // buys lifetime at the offer's price until the offer ends.
  let emailPromo = false;
  if (req.body?.promo) {
    const key = String(req.body.promo).trim();
    const matches = key.length <= 64 && createHash("sha256").update(key).digest("hex") === EMAIL_PROMO.sha256;
    if (plan !== EMAIL_PROMO.plan || !matches || !emailPromoActive()) return res.status(409).json({ error: "L'offre de Noël de l'email est terminée. L'accès à vie reste disponible au prix affiché.", errorEn: "The Christmas email offer has ended. Lifetime access is still available at the price shown.", offerEnded: true });
    emailPromo = true;
  }
  let testCode = false;
  if (req.body?.code) {
    if (plan !== TEST_CODE.plan || Date.now() > TEST_CODE.until || !testCodeMatches(req.body.code)) return res.status(409).json({ error: "Ce code n'est pas valable pour cette offre.", errorEn: "This code is not valid for this offer." });
    try {
      const used = await Redis.fromEnv().incr("mollie:testcode:uses");
      if (used > TEST_CODE.uses) return res.status(409).json({ error: "Ce code a déjà servi.", errorEn: "This code has been used up." });
    } catch { return res.status(503).json({ error: "Impossible de vérifier le code. Réessaie." }); }
    testCode = true;
  }
  const base = testCode ? TEST_CODE.price : emailPromo ? EMAIL_PROMO.price.toFixed(2) : downsell ? downsellFor(plan, variant) : welcome ? Number(MOLLIE_PRICES.lifetime) - 10 : offer ? offer.price : listPrice(plan, variant);
  // Add-ons ticked on the card: on the month only, at the server's prices,
  // paid once with the first month. Lifetime + options carries them all; the
  // prompts-only lifetime none.
  const addons = plan === "m1" ? parseAddons(req.body?.addons) : plan === "lifetime_plus" ? INCLUDED_ADDONS : [];
  const amount = (Number(base) + (plan === "m1" ? addons.reduce((sum, a) => sum + Number(MOLLIE_ADDONS[a].price), 0) : 0)).toFixed(2);
  const addonText = addons.map((a) => ` + ${MOLLIE_ADDONS[a].label}`).join("");

  // The variant this visitor was shown, when a test of the page is running.
  const ab = testCode ? "" : await abTag(req.body?.visitor);

  // The site's own address, as this request reached it.
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const site = `https://${host}`;
  try {
    const customerId = await customerFor(knownEmail);
    const claim = randomBytes(18).toString("base64url");
    const payment = await openPayment(currencyOf(req), (currency) => ({
      amount: amountIn(amount, currency),
      description: inEnglish(req) ? `Movento — ${MOLLIE_PACK_SIZES[plan] ? `${MOLLIE_PACK_SIZES[plan]} prompts` : PLAN_EN[plan] || MOLLIE_PLAN_LABELS[plan]}${offer || downsell || emailPromo ? " · special offer" : ""}` : MOLLIE_PACK_SIZES[plan] ? `Movento — Pack de ${MOLLIE_PACK_SIZES[plan]} prompts` : plan === "lifetime" ? (testCode ? "Movento — Accès à vie · code de test" : emailPromo && currency === "EUR" ? `Movento — Accès à vie · offre de Noël ${strikeText(`${Number(MOLLIE_PRICES.lifetime)}€`)} → ${EMAIL_PROMO.price}€` : lifetimeDescription(base, offer || downsell || emailPromo, currency)) : plan === "lifetime_plus" ? lifetimeDescription(base, offer, currency).replace("Accès à vie", "Accès à vie + options") : `Movento — ${MOLLIE_PLAN_LABELS[plan]}${offer || downsell ? " · offre spéciale" : ""}${addonText}`,
      customerId,
      // "first" stores the card as a mandate: for a subscription (the
      // month, the year) the charges that follow; for lifetime, the options
      // the upsell then charges in one click (chargeSavedCard). Lifetime is
      // still charged once: no subscription is made for it (_mollie.js).
      sequenceType: MOLLIE_PACK_SIZES[plan] ? "oneoff" : "first",
      redirectUrl: `${site}/success?provider=mollie&claim=${claim}${knownEmail ? `&email=${encodeURIComponent(knownEmail)}` : ""}`,
      // Back on the pricing page with the claim, which is what lets the page
      // offer the year at the win-back price to someone who left.
      cancelUrl: `${site}/pricing?left=${claim}`,
      webhookUrl: `${site}/api/mollie-webhook`,
      locale: localeOf(req),
      // `base`: the plan's own price, which the renewals charge; the
      // options are paid once, with this first payment only.
      // fairUse: the month sold from 7 Dec 2026 comes with 3 prompt
      // copies a day (api/prompt.js), carried to the subscription.
      metadata: { plan, claim, base: String(priceIn(base, currency)), ...(ab ? { ab } : {}), ...(plan === "m1" || plan === "m3" || plan === "m12" ? { fairUse: "1" } : {}), ...(addons.length ? { addons: addons.join(",") } : {}), ...(offer ? { offer: "winback", offerFrom: offer.from } : {}), ...(welcome ? { welcome: "1" } : {}), ...(testCode ? { testCode: "1" } : {}), ...(emailPromo ? { offer: "noel-email" } : {}), ...(downsell ? { offer: "downsell" } : {}), ...(VISITOR_RE.test(String(req.body?.visitor || "")) ? { visitor: String(req.body.visitor) } : {}), ...(/^[a-z0-9_-]{1,64}$/i.test(String(req.body?.ref || "")) ? { ref: String(req.body.ref).toLowerCase() } : {}), ...(knownEmail ? { email: knownEmail } : {}) },
    }));
    // Kept 60 days: long enough for a buyer who closes the tab and comes back.
    await Redis.fromEnv().set(`mollie:claim:${claim}`, { paymentId: payment.id, plan }, { ex: 60 * 86400 });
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
