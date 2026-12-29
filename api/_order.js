// What a buyer is about to pay for, checked and priced in one place whichever
// way they pay: on Mollie's own page (api/mollie-checkout.js), or on ours with
// the card fields and the Apple Pay and Google Pay buttons (/paiement,
// api/_paypage.js).
//
// The request only says which plan, which options and which offer it holds.
// Every price comes from the server (MOLLIE_PRICES, MOLLIE_ADDONS), never from
// the request.
import { createHash, randomBytes } from "node:crypto";
import { Redis } from "@upstash/redis";
import { VISITOR_RE, abTag, recordAbStart } from "./_onboarding-track.js";
import { recordRefCheckout } from "./_refs.js";
import { christmasPromoActive, EMAIL_PROMO, emailPromoActive, MCP_PLANS, SOLO, upsellTotal } from "../shared/prompt-pricing.js";
import { PRICING_B_MONTHLY, pricingVariant } from "../shared/pricing-test.js";
import { basket, everyBasket } from "../shared/basket.js";
import { currencyAsked, priceIn } from "../shared/currency.js";
import { amountIn, checkoutProviderFor, DOWNSELL, downsellPrice, INCLUDED_ADDONS, MOLLIE_ADDONS, MOLLIE_LIFETIME_PROMO, MOLLIE_PACK_SIZES, MOLLIE_PLAN_LABELS, MOLLIE_PRICES, mollieApi, mollieWinbackEligibility, NO_LONGER_SOLD, normalizeEmail, parseAddons, RETIRED_PLANS, strikeText, UPSELL_ADDONS } from "./_shared.js";

export const looksLikeEmail = (email) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
export const CLAIM_RE = /^[A-Za-z0-9_-]{16,64}$/;
export const CLAIM_TTL = 60 * 86400;
export const newClaim = () => randomBytes(18).toString("base64url");

// The site's own address, as this request reached it.
export const siteOf = (req) => `https://${req.headers["x-forwarded-host"] || req.headers.host}`;
// The language of the page the buyer comes from: Mollie's own page follows it,
// and so does what the payment is called there.
export const inEnglish = (req) => req.body?.lang === "en";
export const localeOf = (req) => (inEnglish(req) ? "en_US" : "fr_FR");
export const currencyOf = (req) => currencyAsked(req.body?.currency);
const PLAN_EN = { lifetime: "Lifetime access", lifetime_plus: "Lifetime access + options", m1: "Monthly", m3: "3 months", m12: "Yearly", [SOLO.plan]: `${SOLO.name} prompt` };
export const ADDON_EN = { mcp: "Movento MCP", ai: "The prompt in your brand (AI)", leads: "Clients to contact" };

export async function customerFor(email) {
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

// A code to test the real payment end to end: lifetime only (paid once, so no
// subscription can follow), at 1 €, a few uses, a short life. Only its
// SHA-256 is written here; the code itself was given to the owner.
const TEST_CODE = { sha256: "66d4e2024cdf44ef96acf565c247ec8f3640766b871701543869bf74039a8583", plan: "lifetime", price: "1.00", uses: 5, until: Date.parse("2026-12-16T23:59:59+01:00") };
const testCodeMatches = (code) => createHash("sha256").update(String(code || "").trim().toUpperCase()).digest("hex") === TEST_CODE.sha256;

// The pricing A/B test (shared/pricing-test.js): the visitor's variant sets
// what is for sale and at what price. B is offered the month alone.
const B_ONLY = new Set(["m1"]);
export const inVariant = (plan, variant) => variant !== "B" || B_ONLY.has(plan);
export const listPrice = (plan, variant) => (variant === "B" && plan === "m1" ? PRICING_B_MONTHLY.toFixed(2) : MOLLIE_PRICES[plan]);

// The options /paiement offers with a plan, ticked before paying: the same, at
// the same prices together, as the pop-up after a purchase, less the MCP where
// the plan comes with it. Sent as `options`, a field of its own, so a request
// that says nothing of them is never charged for one.
export const OPTION_PLANS = new Set(["lifetime", "m12", "m3", "m1"]);
export const optionsWith = (plan) => (OPTION_PLANS.has(plan) ? UPSELL_ADDONS.filter((a) => !(a === "mcp" && MCP_PLANS.includes(plan))) : []);
const priceOfAddon = (id) => Number(MOLLIE_ADDONS[id].price);

const refuse = (status, body) => ({ refused: { status, body } });
const NOT_SOLD = { error: "Cette offre n'est pas disponible au paiement.", errorEn: "This plan cannot be paid for right now." };
const OFFER_OVER = { error: "Cette offre est terminée. Les formules restent disponibles au prix affiché.", errorEn: "This offer has ended. The plans are still available at the price shown.", offerEnded: true };

// The order the request describes, or { refused: { status, body } } when it is
// not for sale as asked.
export async function orderOf(req) {
  const plan = String(req.body?.plan || "");
  const email = normalizeEmail(req.body?.email);
  if (RETIRED_PLANS.has(plan)) return refuse(400, NO_LONGER_SOLD);
  if (checkoutProviderFor(plan) !== "mollie") return refuse(400, NOT_SOLD);
  const variant = pricingVariant(req.body?.visitor);
  // The test code (TEST-…) still buys lifetime from either variant.
  if (!inVariant(plan, variant) && !req.body?.code) return refuse(400, NOT_SOLD);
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
    if (!offer) return refuse(409, OFFER_OVER);
  }
  let welcome = false;
  if (req.body?.welcome) {
    const token = String(req.body.welcome);
    const over = { error: "La réduction de bienvenue est terminée.", errorEn: "The welcome discount has ended." };
    if (plan !== "lifetime" || !/^[A-Za-z0-9_-]{32}$/.test(token) || !christmasPromoActive()) return refuse(409, over);
    try {
      const record = await Redis.fromEnv().get(`mollie:welcome:${token}`);
      if (!record || Date.now() >= Number(record.until)) return refuse(409, over);
      welcome = true;
    } catch { return refuse(503, { error: "Impossible de vérifier la réduction. Réessaie.", errorEn: "The discount could not be checked. Try again." }); }
  }
  let downsell = false;
  if (req.body?.downsell) {
    const token = String(req.body.downsell);
    if (!Object.hasOwn(DOWNSELL, plan) || !/^[A-Za-z0-9_-]{32}$/.test(token)) return refuse(409, OFFER_OVER);
    try {
      const record = await Redis.fromEnv().get(`mollie:downsell:${token}`);
      if (!record || Date.now() >= Number(record.until)) return refuse(409, OFFER_OVER);
      downsell = true;
    } catch { return refuse(503, { error: "Impossible de vérifier l'offre. Réessaie.", errorEn: "The offer could not be checked. Try again." }); }
  }
  // The Christmas email's link (shared/prompt-pricing.js EMAIL_PROMO): its key
  // buys lifetime at the offer's price until the offer ends.
  let emailPromo = false;
  if (req.body?.promo) {
    const key = String(req.body.promo).trim();
    const matches = key.length <= 64 && createHash("sha256").update(key).digest("hex") === EMAIL_PROMO.sha256;
    if (plan !== EMAIL_PROMO.plan || !matches || !emailPromoActive()) return refuse(409, { error: "L'offre de Noël de l'email est terminée. L'accès à vie reste disponible au prix affiché.", errorEn: "The Christmas email offer has ended. Lifetime access is still available at the price shown.", offerEnded: true });
    emailPromo = true;
  }
  let testCode = false;
  if (req.body?.code) {
    if (plan !== TEST_CODE.plan || Date.now() > TEST_CODE.until || !testCodeMatches(req.body.code)) return refuse(409, { error: "Ce code n'est pas valable pour cette offre.", errorEn: "This code is not valid for this offer." });
    try {
      const used = await Redis.fromEnv().incr("mollie:testcode:uses");
      if (used > TEST_CODE.uses) return refuse(409, { error: "Ce code a déjà servi.", errorEn: "This code has been used up." });
    } catch { return refuse(503, { error: "Impossible de vérifier le code. Réessaie.", errorEn: "The code could not be checked. Try again." }); }
    testCode = true;
  }
  const regular = listPrice(plan, variant);
  const base = testCode ? TEST_CODE.price : emailPromo ? EMAIL_PROMO.price.toFixed(2) : downsell ? downsellPrice(plan) : welcome ? Number(MOLLIE_PRICES.lifetime) - 10 : offer ? offer.price : regular;
  // Options: those ticked on /paiement, paid once with the plan. Lifetime +
  // options carries them all; the other plans none unless ticked.
  const addons = plan === "lifetime_plus" ? INCLUDED_ADDONS : optionsWith(plan).filter((a) => parseAddons(req.body?.options).includes(a));
  const extra = OPTION_PLANS.has(plan) ? upsellTotal(addons, priceOfAddon).total : 0;

  // The variant this visitor was shown, when a test of the page is running.
  const ab = testCode ? "" : await abTag(req.body?.visitor);
  return { plan, knownEmail, regular, base, addons, extra, offer, welcome, downsell, emailPromo, testCode, special: Boolean(offer || downsell || emailPromo), ab };
}

// The order in figures, in the currency it is paid in (shared/basket.js): what
// the page writes and what Mollie is asked for.
export const figuresOf = (order, currency) => basket(order.base, order.addons, priceOfAddon, currency);
export const setsOf = (order, currency) => (OPTION_PLANS.has(order.plan) ? everyBasket(order.base, priceOfAddon, currency) : {});
// Without options, the plan's price as it has always been converted.
export const amountOf = (order, currency) => (order.addons.length && OPTION_PLANS.has(order.plan)
  ? { currency: currencyAsked(currency), value: figuresOf(order, currency).total.toFixed(2) }
  : amountIn((Number(order.base) + order.extra).toFixed(2), currency));

export const addonName = (id, english) => (english ? ADDON_EN[id] : "") || MOLLIE_ADDONS[id].label;

// What the payment is called at Mollie and on the receipt.
export function descriptionOf({ plan, base, offer, downsell, emailPromo, testCode, addons }, currency, english) {
  const options = addons.map((a) => ` + ${addonName(a, english)}`).join("");
  if (english) return `Movento — ${PLAN_EN[plan] || (MOLLIE_PACK_SIZES[plan] ? `${MOLLIE_PACK_SIZES[plan]} prompts` : MOLLIE_PLAN_LABELS[plan])}${offer || downsell || emailPromo ? " · special offer" : ""}${OPTION_PLANS.has(plan) ? options : ""}`;
  if (MOLLIE_PACK_SIZES[plan] > 1) return `Movento — Pack de ${MOLLIE_PACK_SIZES[plan]} prompts`;
  if (plan === "lifetime") {
    if (testCode) return "Movento — Accès à vie · code de test";
    if (emailPromo && currency === "EUR") return `Movento — Accès à vie · offre de Noël ${strikeText(`${Number(MOLLIE_PRICES.lifetime)}€`)} → ${EMAIL_PROMO.price}€${options}`;
    return `${lifetimeDescription(base, offer || downsell || emailPromo, currency)}${options}`;
  }
  if (plan === "lifetime_plus") return lifetimeDescription(base, offer, currency).replace("Accès à vie", "Accès à vie + options");
  return `Movento — ${MOLLIE_PLAN_LABELS[plan]}${offer || downsell ? " · offre spéciale" : ""}${options}`;
}

// "first" stores the card as a mandate: for a subscription (the month, 3
// months, the year) the charges that follow; for lifetime, the options the
// upsell then charges in one click (chargeSavedCard). Lifetime is still
// charged once: no subscription is made for it (_mollie.js).
export const sequenceOf = (plan) => (MOLLIE_PACK_SIZES[plan] ? "oneoff" : "first");

// What the payment carries, read back by the webhook and the claim.
// `base`: the plan's own price, which the renewals charge; the options are
// paid once, with this first payment only.
// file: the prompt this payment opens, sold on its own (SOLO).
export function metadataOf(req, { plan, base, ab, addons, offer, welcome, testCode, emailPromo, downsell, knownEmail }, { claim, currency }) {
  return { plan, claim, base: String(priceIn(base, currency)), ...(ab ? { ab } : {}), ...(plan === SOLO.plan ? { file: SOLO.file } : {}), ...(addons.length ? { addons: addons.join(",") } : {}), ...(offer ? { offer: "winback", offerFrom: offer.from } : {}), ...(welcome ? { welcome: "1" } : {}), ...(testCode ? { testCode: "1" } : {}), ...(emailPromo ? { offer: "noel-email" } : {}), ...(downsell ? { offer: "downsell" } : {}), ...(VISITOR_RE.test(String(req.body?.visitor || "")) ? { visitor: String(req.body.visitor) } : {}), ...(/^[a-z0-9_-]{1,64}$/i.test(String(req.body?.ref || "")) ? { ref: String(req.body.ref).toLowerCase() } : {}), ...(knownEmail ? { email: knownEmail } : {}) };
}

// Apple Pay and Google Pay on our own pages: Mollie draws their buttons from a
// session, opened before anyone has clicked, and makes the payment itself from
// what the session holds. `claim` is the code in its return address.
export async function openSession(req, { claim, plan, amount, description, lines, customerId, sequenceType, redirectUrl, metadata }) {
  const session = await mollieApi("/sessions", {
    method: "POST",
    body: {
      amount,
      description,
      lines: lines || [{ type: "digital", description, quantity: 1, unitPrice: amount, totalAmount: amount }],
      customerId,
      sequenceType,
      redirectUrl,
      metadata: { ...metadata, claim, via: "wallet" },
      payment: { webhookUrl: `${siteOf(req)}/api/mollie-webhook` },
    },
  });
  if (!session?.clientAccessToken) throw new Error("Mollie returned no session token");
  await Redis.fromEnv().set(`mollie:claim:${claim}`, { sessionId: session.id, customerId, plan }, { ex: 3 * 86400 });
  return { token: session.clientAccessToken, claim, total: Number(amount.value) };
}

// The payment behind a claim code. One made with Apple Pay or Google Pay is
// created by Mollie, not by us: until then the code only knows the session it
// came from ({ sessionId, customerId }), and the payment is looked for among
// those of the customer that session was opened for. A refused try can be
// followed by a paid one in the same session, so the paid one wins.
export async function claimEntry(claim) {
  if (!CLAIM_RE.test(String(claim || ""))) return null;
  const redis = Redis.fromEnv();
  let entry = await redis.get(`mollie:claim:${claim}`);
  if (typeof entry === "string") entry = JSON.parse(entry);
  if (!entry?.sessionId || entry.paid) return entry || null;
  try {
    const list = await mollieApi(`/customers/${encodeURIComponent(entry.customerId)}/payments?limit=50`);
    const found = (list?._embedded?.payments || []).filter((p) => p.metadata?.claim === claim);
    const payment = found.find((p) => p.status === "paid") || found[0];
    if (payment) entry = await linkSessionPayment(payment) || { ...entry, paymentId: payment.id };
  } catch (error) {
    console.error("Mollie session payment lookup failed:", error?.message || error);
  }
  return entry;
}

// The same link made as soon as Mollie tells us of the payment (the webhook).
export async function linkSessionPayment(payment) {
  const claim = String(payment?.metadata?.claim || "");
  if (payment?.metadata?.via !== "wallet" || !CLAIM_RE.test(claim)) return null;
  const redis = Redis.fromEnv();
  let entry = await redis.get(`mollie:claim:${claim}`);
  if (typeof entry === "string") entry = JSON.parse(entry);
  if (entry?.paid) return entry;
  const paid = payment.status === "paid";
  const next = { ...(entry || {}), plan: payment.metadata.plan, paymentId: payment.id, ...(paid ? { paid: true } : {}) };
  await redis.set(`mollie:claim:${claim}`, next, { ex: CLAIM_TTL });
  // Counted as a checkout started now, not when the button was drawn.
  if (!entry?.paymentId) {
    await recordRefCheckout(payment.metadata.ref, payment.metadata.visitor);
    if (payment.metadata.ab) await recordAbStart(payment.metadata.ab, payment.metadata.visitor);
  }
  // Bought: this browser's next purchase gets a customer of its own, since
  // this one now carries the buyer's card and email.
  if (paid && payment.metadata.visitor) await redis.del(walletCustomerKey(payment.metadata.visitor)).catch(() => {});
  return next;
}

// Apple Pay and Google Pay need a session, and so a customer, before anyone
// has clicked: one per browser for a day, rather than one per page opened.
const walletCustomerKey = (visitor) => `mollie:visitor-customer:${visitor}`;
export async function walletCustomer(visitor) {
  if (!VISITOR_RE.test(String(visitor || ""))) return customerFor("");
  const redis = Redis.fromEnv();
  const known = await redis.get(walletCustomerKey(visitor)).catch(() => null);
  if (known) return String(known);
  const id = await customerFor("");
  await redis.set(walletCustomerKey(visitor), id, { ex: 86400 }).catch(() => {});
  return id;
}
