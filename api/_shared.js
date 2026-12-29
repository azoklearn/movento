import { Redis } from "@upstash/redis";
import crypto from "node:crypto";
import { LIFETIME_ON_SALE, MONTHLY_DAILY_COPIES, PACK_PRICES, PRICE_MONTHLY, PRICE_YEARLY, SOLO, lifetimeDownsell, lifetimePromptPrice, MCP_PLANS, MCP_PRICE, offerEnd, OFF_SALE, PRICE_MONTHLY_DOWNSELL, PRICE_QUARTER, UPSELL_IDS } from "../shared/prompt-pricing.js";
import { currencyAsked, priceIn } from "../shared/currency.js";

export const PROMPTS_REPO = "https://raw.githubusercontent.com/aayushsoam/motionsites.ai/main/prompts/";
export const CUSTOM_PROMPTS_REPO = "https://raw.githubusercontent.com/azoklearn/movento/main/prompts/";
// Prompts served without a purchase. Keep identical to FREE_PROMPT_FILES in
// src/App.jsx: the client uses it to unlock the copy button, this one decides
// whether /api/prompt actually hands the markdown over.
// Free days at the front of the monthly subscription. This number does NOT
// grant anything: the trial lives on the Whop plan, and this only lets the site
// say it exists. Keep identical to TRIAL_DAYS in src/App.jsx.
//
// THE TRIAL MUST BE CONFIGURED ON plan_QSRk1kJUpvHGF IN WHOP BEFORE THIS IS
// ANYTHING BUT 0. A page promising three free days over a plan that charges on
// the spot is not a cosmetic error — it takes money from someone who was told
// they would not be charged.
export const TRIAL_DAYS = 0;

// The four prompts the gallery leads with. They are the way in, and what that
// costs depends on the trial: with no trial they are given away for an email,
// and the moment there is one they are not — a prompt served without a purchase
// would undercut the very thing it is meant to sell.
const SHOWCASE_FILES = [
  "Mapple_Headphone_Store.md",
  "Vantage_Dashboard_Signal_Hero.md",
  "Lithos_Geology_Reveal_Hero.md",
  "Kimi_Grido1_Racing_Systems.md",
];
// The free prompts, served to anyone with no account and no email. Keep
// identical to FREE_PROMPT_FILES in src/App.jsx — that one unlocks the copy
// button, this one decides whether /api/prompt actually hands the markdown
// over, so a name in only one of them is either a button that fails or a
// prompt given away in silence.
// Empty: nothing is given away.
export const FREE_PROMPT_FILES = new Set([]);

// Free copies, counted for /admin: how many times each free prompt was copied
// and by how many different people (an anonymous id the browser keeps, never
// an email). Redis: hash freecopy:copies (file -> copies), set
// freecopy:people:<file> and set freecopy:people (everyone, all prompts).
// Never throws: a counter that fails must not stop the copy.
export async function recordFreeCopy(file, visitor) {
  const id = /^[a-z0-9]{8,40}$/.test(String(visitor || "")) ? String(visitor) : null;
  try {
    const redis = Redis.fromEnv();
    const ops = [redis.hincrby("freecopy:copies", file, 1)];
    if (id) ops.push(redis.sadd(`freecopy:people:${file}`, id), redis.sadd("freecopy:people", id));
    await Promise.all(ops);
  } catch (error) {
    console.error("Free copy counter failed:", error);
  }
}

export async function readFreeCopies() {
  const redis = Redis.fromEnv();
  const copies = (await redis.hgetall("freecopy:copies").catch(() => null)) || {};
  const files = [...new Set([...FREE_PROMPT_FILES, ...Object.keys(copies)])];
  const people = await Promise.all(files.map((f) => redis.scard(`freecopy:people:${f}`).catch(() => 0)));
  return {
    people: Number(await redis.scard("freecopy:people").catch(() => 0)) || 0,
    copies: Object.values(copies).reduce((sum, n) => sum + (Number(n) || 0), 0),
    prompts: files
      .map((file, i) => ({ file, free: FREE_PROMPT_FILES.has(file), copies: Number(copies[file]) || 0, people: Number(people[i]) || 0 }))
      .sort((a, b) => b.people - a.people || b.copies - a.copies),
  };
}
// Whether a given prompt may be handed over. Pure, and separate from the
// endpoint, because this is the one decision in the codebase that both gives
// away paid work and withholds work already paid for — it is worth being able
// to test every row of it rather than only the paths a mock happens to reach.
//
// `level` comes from customerAccessLevel, `owns` from customerOwnsPrompt.
export function promptAllowedFor({ level, file, isFreePrompt, owns }) {
  if (isFreePrompt) return true;       // free for everyone, customer or not
  if (level === "full") return true;   // the catalogue was bought
  if (owns) return true;               // this one prompt was bought on its own
  // The trial, and the only place its limit is real: Whop's free days grant the
  // whole monthly plan, so without this a trial member asking for prompt 187
  // would be handed it by any check that only asks "is this membership live?".
  return level === "trial" && TRIAL_PROMPT_FILES.has(file);
}

// What the trial hands over, and the whole of it. The same four files: with no
// trial they are given away for an email, and with one they are what the free
// days are for. The other prompts arrive when the trial converts.
export const TRIAL_PROMPT_FILES = new Set(TRIAL_DAYS > 0 ? SHOWCASE_FILES : []);

// The prompts live in this repo. While it is public, anyone can download the
// whole catalogue straight from raw.githubusercontent.com and the paywall counts
// for nothing — so the repo is meant to be private, and the API reads it with a
// server-side token that never reaches the browser.
const PROMPTS_GITHUB_REPO = process.env.PROMPTS_GITHUB_REPO || "azoklearn/movento";
const PROMPTS_GITHUB_REF = process.env.PROMPTS_GITHUB_REF || "main";

// Fetches a prompt's markdown: the private repo through the authenticated GitHub
// API when a token is configured, then the public raw URLs. Returns null when no
// source has the file. Keeping the public paths as a fallback means adding the
// token and flipping the repo to private can happen in either order without
// locking paying customers out.
export async function fetchPromptMarkdown(file) {
  const token = process.env.GITHUB_TOKEN;
  const sources = [];

  if (token) {
    sources.push({
      url: `https://api.github.com/repos/${PROMPTS_GITHUB_REPO}/contents/prompts/${encodeURIComponent(file)}?ref=${encodeURIComponent(PROMPTS_GITHUB_REF)}`,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.raw",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "movento",
      },
    });
  }
  sources.push({ url: CUSTOM_PROMPTS_REPO + encodeURIComponent(file) });
  sources.push({ url: PROMPTS_REPO + encodeURIComponent(file) });

  for (const source of sources) {
    try {
      const response = await fetch(source.url, { headers: source.headers });
      if (response.ok) return await response.text();
    } catch (error) {
      console.error("Prompt source failed:", source.url.split("?")[0], error);
    }
  }

  return null;
}

const WHOP_API = "https://api.whop.com/api/v1";

// Hosted Whop checkout links, one per plan (set in Vercel env).
// A .../checkout/plan_xxx link powers the on-site EMBEDDED checkout: the plan id
// is read straight out of it. A product-page link would only power the REDIRECT
// flow, which is why both fallbacks below are checkout links.
// THE PRICE ON WHOP IS THE PRICE CHARGED. The site only quotes a price.
// Replacing a plan means changing the id here and adding the old one to
// LEGACY_PLAN_KINDS below, so its subscribers keep resolving.
//
// The subscription plans. The month (m1) and the year (m12) are on sale; the
// others stay fully configured because the ids are what every buyer's record
// is keyed on, and a subscriber whose plan stopped resolving would lose the
// ebook and the support they still pay for.
//
// M1 MUST READ 29.99 € PER MONTH (ON PADDLE, AND ON WHOP AND GUMROAD), AND M12 89 € PER
// YEAR ON GUMROAD, matching PLAN_TERMS in src/App.jsx. The m12 links below
// are the OLD Whop annual, kept for its members' renewals; the 89 € year is
// sold on Gumroad only (gumroadCheckoutUrls further down).
// The site only quotes a price; the processor is what charges it, and a card
// that quotes one figure while the processor takes another is the one failure
// here that reaches a buyer's bank statement.
// WHOP_M1_URL / WHOP_M3_URL / WHOP_M12_URL override them.
//
// The monthly term sells on plan_QSRk1kJUpvHGF, on the Whop account that
// replaced the suspended one (biz_YP5v1Cu3QiYCgE). On the old account it sold on
// plan_rP9Yq4HOSgHCZ, the plan that had also sold the three-month term and the
// annual before that, re-priced in place — which is why m3 and yearly have
// always pointed at the same id as m1, and still do. That old id is kept in
// LEGACY_PLAN_KINDS as "m1", so a stored record or an audit row carrying it
// keeps its kind; it can no longer be bought.
// planKindFromPlanId answers "m1" for all three (m1 comes first in its list);
// mergeKind is what stops that costing anyone the ebook or the support, and it
// only works because m1 is in EBOOK_KINDS and SUPPORT_KINDS below.
const M1_FALLBACK_URL = "https://whop.com/checkout/plan_QSRk1kJUpvHGF";
const M3_FALLBACK_URL = M1_FALLBACK_URL;
const M12_FALLBACK_URL = "https://whop.com/checkout/plan_DmP1j9cCTGTOe";

// The terms were never new Whop plans: the monthly (21.99 €) and annual (99 €)
// plans were re-priced in place, and the three-month plan has since been
// re-priced again into today's monthly. So these ids do not say what a past
// buyer bought — a 99 €/yr subscriber's renewal resolves to "m1" today, and
// would cost them the ebook and the support they have been paying for.
// mergeKind below is what stops that; there is nothing left in the payload to
// tell them apart.
//
// plan_lg2xFDMH1crhQ is the 18.99 €/month plan the monthly term sold on until
// it moved. It is kept here, under "monthly", rather than dropped: the people
// on it are still billed by Whop every month and still have to resolve. A
// record already stored as "m1" stays "m1" through mergeKind and so gains the
// ebook and the support m1 now carries — generous rather than wrong, and the
// payload holds nothing that could tell those buyers from today's.
//
// They stay listed so a hand-made request for a retired plan still lands on
// RETIRED_PLANS rather than an unconfigured plan.
const MONTHLY_FALLBACK_URL = "https://whop.com/checkout/plan_lg2xFDMH1crhQ";
const YEARLY_FALLBACK_URL = M3_FALLBACK_URL;

// On sale beside the monthly term. Unlike the plans above it was never
// re-priced onto a different offer, so its id still belongs to it alone, which
// is what keeps every lifetime buyer — at any price it has been sold for —
// resolving to their kind, their access, their ebook and their support.
// plan_No2z3JyE6Y98v on the current account; plan_jbsdSaI7sNSof, its
// predecessor on the suspended one, is kept in LEGACY_PLAN_KINDS.
const LIFETIME_FALLBACK_URL = "https://whop.com/checkout/plan_No2z3JyE6Y98v";
// A pack of prompts, bought without the catalogue (Whop product
// prod_zZlcqsSutlXvW). One purchase, PROMPT_PACK_SIZE prompts of your choice.
const PACK_FALLBACK_URL = "https://whop.com/checkout/plan_duNdZcsNAOPSx";

// Plans we no longer sell on, keyed to the kind their existing subscribers
// hold. planKindFromPlanId answers from the live links above, so without this
// a subscriber bought on a replaced plan would resolve to no kind at all —
// they keep their access either way, but a past annual subscriber would lose
// the bonus ebook that kind is what grants.
const LEGACY_PLAN_KINDS = {
  plan_pAiB9wlNdjRGF: "monthly",
  plan_Yj3NE8r5Jj0E1: "yearly",
  // The suspended account's live plans. Nobody can buy them any more, but
  // records and audit rows still carry these ids and must keep their kind.
  plan_rP9Yq4HOSgHCZ: "m1",
  plan_jbsdSaI7sNSof: "lifetime",
};

// How many prompts one pack unlocks. The webhook credits this many, and the
// buyer spends them one prompt at a time.
export const PROMPT_PACK_SIZE = 3;

// The links we ship with. An env var overrides them, but see resolvePlanId: a
// product-page env var must not cost us the embedded checkout these provide.
const fallbackUrls = {
  m1: M1_FALLBACK_URL,
  m3: M3_FALLBACK_URL,
  m12: M12_FALLBACK_URL,
  monthly: MONTHLY_FALLBACK_URL,
  yearly: YEARLY_FALLBACK_URL,
  lifetime: LIFETIME_FALLBACK_URL,
  pack: PACK_FALLBACK_URL,
};

export const checkoutUrls = {
  m1: process.env.WHOP_M1_URL || M1_FALLBACK_URL,
  m3: process.env.WHOP_M3_URL || M3_FALLBACK_URL,
  m12: process.env.WHOP_M12_URL || M12_FALLBACK_URL,
  monthly: process.env.WHOP_MONTHLY_URL || MONTHLY_FALLBACK_URL,
  yearly: process.env.WHOP_YEARLY_URL || YEARLY_FALLBACK_URL,
  lifetime: process.env.WHOP_LIFETIME_URL || LIFETIME_FALLBACK_URL,
  // A pack of prompts. One Whop product covers the whole catalogue: the buyer
  // picks which prompts after paying, so there is nothing to create per prompt
  // and nothing to round-trip through checkout metadata.
  pack: process.env.WHOP_PACK_URL || PACK_FALLBACK_URL,
};

// ---------------------------------------------------------------------------
// Which processor takes the money.
//
// "whop" (the default) is everything above: the embedded form and the plan_xxx
// links. Any other value means the checkout has MOVED to a third-party hosted
// page, and the buyer is sent to CHECKOUT_<PLAN>_URL instead.
//
// The Whop tables above are deliberately left alone when that happens. They are
// not only checkout links: resolvePlanId reads them to recognise an existing
// member's plan_xxx, and that is what gates a current customer's access and
// their bonus ebook. Blanking them to "move off Whop" would quietly reclassify
// people who have already paid.
export const CHECKOUT_PROVIDER = String(process.env.CHECKOUT_PROVIDER || "whop").trim().toLowerCase();
// "paddle" is not a hosted-URL provider: it sells the plans Paddle is set up
// for and leaves every other plan on the default chain below (Gumroad, then
// Whop), so turning it on can never leave a plan with nothing to sell it.
export const onWhopCheckout = () => CHECKOUT_PROVIDER === "whop" || CHECKOUT_PROVIDER === "paddle" || CHECKOUT_PROVIDER === "mollie";

// The replacement checkout, one hosted URL per plan. There is deliberately no
// fallback: an unconfigured plan must come back empty so the endpoint refuses
// it with a clear error, rather than send a buyer to a whop.com page that is
// no longer selling. A dead link looks like a broken shop; a refusal does not.
export const externalCheckoutUrls = {
  m1: process.env.CHECKOUT_M1_URL || "",
  m3: process.env.CHECKOUT_M3_URL || "",
  m12: process.env.CHECKOUT_M12_URL || "",
  monthly: process.env.CHECKOUT_MONTHLY_URL || "",
  yearly: process.env.CHECKOUT_YEARLY_URL || "",
  lifetime: process.env.CHECKOUT_LIFETIME_URL || "",
  pack: process.env.CHECKOUT_PACK_URL || "",
};

// Gumroad, plan by plan, while CHECKOUT_PROVIDER stays "whop". This is how the
// move off Whop happens one product at a time: a plan with a Gumroad link here
// sells on Gumroad, a plan without one is still sold by Whop, so lifetime keeps
// selling while only the monthly has been created on Gumroad.
//
// Gated on GUMROAD_WEBHOOK_TOKEN. Without it the Gumroad webhook refuses every
// sale notification, so a Gumroad buyer would pay and never be unlocked. Until
// the token is in Vercel, the plan stays on Whop, which still grants access.
export const GUMROAD_M1_FALLBACK_URL = "https://barbelinnoan.gumroad.com/l/vujeq";
export const GUMROAD_M12_FALLBACK_URL = "https://barbelinnoan.gumroad.com/l/jawns";
// m3 and lifetime have no Gumroad product yet: GUMROAD_M3_URL and
// GUMROAD_LIFETIME_URL turn them on once they are created there (69 € every
// 3 months, 149 € once).
export const gumroadCheckoutUrls = {
  m1: process.env.GUMROAD_M1_URL || GUMROAD_M1_FALLBACK_URL,
  m3: process.env.GUMROAD_M3_URL || "",
  m12: process.env.GUMROAD_M12_URL || GUMROAD_M12_FALLBACK_URL,
  lifetime: process.env.GUMROAD_LIFETIME_URL || "",
};

// Plans sold ONLY on Gumroad. The 89 € year exists nowhere on Whop: the m12
// still configured there is an old 99,99 € plan that existing members renew
// on. So while Gumroad is not ready this plan has no checkout at all, rather
// than quietly selling the old Whop price.
// The same goes for the 3 months at 69 € and lifetime at 149 €: the Whop
// plans under those names charge old prices, so they are never the fallback.
const GUMROAD_ONLY_PLANS = new Set(["m3", "m12", "lifetime"]);
export const gumroadWebhookReady = () => Boolean(process.env.GUMROAD_WEBHOOK_TOKEN);

// "paddle" | "whop" | "gumroad" | "external" | "none" for one plan. An explicit
// hosted-URL CHECKOUT_PROVIDER still moves every plan at once, as before.
export function checkoutProviderFor(plan) {
  if (CHECKOUT_PROVIDER === "mollie" && mollieReady() && MOLLIE_PRICES[plan]) return "mollie";
  if (CHECKOUT_PROVIDER === "paddle" && paddleCheckoutReady() && paddlePriceIds()[plan]) return "paddle";
  if (!onWhopCheckout()) return "external";
  if (gumroadWebhookReady() && gumroadCheckoutUrls[plan]) return "gumroad";
  if (GUMROAD_ONLY_PLANS.has(plan)) return "none";
  return "whop";
}

// Where a buyer actually goes, whoever is taking the money.
export function activeCheckoutUrl(plan) {
  const provider = checkoutProviderFor(plan);
  if (provider === "gumroad") return gumroadCheckoutUrls[plan] || "";
  if (provider === "external") return externalCheckoutUrls[plan] || "";
  if (provider === "none") return "";
  return checkoutUrls[plan] || "";
}

export const isGumroadUrl = (url) => {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "gumroad.com" || host.endsWith(".gumroad.com") || host === "gum.co";
  } catch {
    return false;
  }
};

// ---------------------------------------------------------------------------
// Paddle Billing.
//
// Paddle is the merchant of record: it charges in euros with VAT inside the
// price, which is why it replaces Gumroad (dollars at checkout, VAT on top).
// The checkout is Paddle.js's overlay, opened on the site with a price id; the
// sale reaches the site through api/paddle-webhook.js, which grants access on
// payment and takes it away when the subscription ends.
//
// Sandbox unless PADDLE_ENV is "production". Everything below is read from the
// environment at call time:
//   PADDLE_CLIENT_TOKEN    public, sent to the browser (test_… / live_…)
//   PADDLE_API_KEY         server only: customer emails, subscriptions, cancel
//   PADDLE_WEBHOOK_SECRET  server only: verifies the notifications
//   PADDLE_M3_PRICE_ID      3 months, 69 € recurring
//   PADDLE_M12_PRICE_ID     the year, 89 € recurring
//   PADDLE_LIFETIME_PRICE_ID lifetime, 149 € one-time (no subscription)
//   PADDLE_M1_PRICE_ID      the month, off sale: kept so its subscribers resolve
// The site switches to Paddle only with CHECKOUT_PROVIDER=paddle, and only for
// the plans that have a price id, and only once all three secrets are set: a
// Paddle buyer whose payment could not be recorded would be paying for nothing.
export function paddleEnvironment() {
  return String(process.env.PADDLE_ENV || "").trim().toLowerCase() === "production" ? "production" : "sandbox";
}
// The sandbox monthly price created while testing. Production prices have no
// default on purpose: a sandbox id sent to the live checkout is refused.
const PADDLE_SANDBOX_DEFAULT_PRICES = { m1: "pri_01m6w6hq41jjdsrgwm0vjz156g" };
// Each variable may list several price ids, comma-separated, newest first:
// "pri_new,pri_old". The first is what the checkout sells; all of them are
// recognised, so a price change does not orphan the subscribers still on the
// old one (their renewals, cancellations and refunds keep being handled).
// Every pri_… token in the value, whatever separates them (comma, space,
// semicolon, new line) and whatever surrounds them (quotes): a value typed as
// "pri_a pri_b" must not reach the checkout as one id Paddle refuses. A value
// with no pri_ token at all (a pro_… pasted by mistake) is kept as it is, so
// /api/paddle-config can name the mistake.
const priceList = (value) => {
  const raw = String(value || "");
  const ids = raw.match(/pri_[A-Za-z0-9]+/g);
  if (ids) return [...new Set(ids)];
  return raw.split(/[\s,;]+/).map((v) => v.replace(/^["']|["']$/g, "")).filter(Boolean);
};
export function paddlePriceIdLists() {
  const defaults = paddleEnvironment() === "sandbox" ? PADDLE_SANDBOX_DEFAULT_PRICES : {};
  return {
    m1: priceList(process.env.PADDLE_M1_PRICE_ID || defaults.m1),
    m3: priceList(process.env.PADDLE_M3_PRICE_ID),
    m12: priceList(process.env.PADDLE_M12_PRICE_ID),
    lifetime: priceList(process.env.PADDLE_LIFETIME_PRICE_ID),
  };
}
// The price each plan is SOLD at: the first of its list.
export function paddlePriceIds() {
  const lists = paddlePriceIdLists();
  return Object.fromEntries(Object.entries(lists).map(([kind, ids]) => [kind, ids[0] || ""]));
}
export const paddleClientToken = () => String(process.env.PADDLE_CLIENT_TOKEN || "").trim();
// Production only. A sandbox checkout takes Paddle's test card, so pointing the
// site's buy buttons at it would hand the catalogue to anyone who types 4242;
// and it refuses real cards, so a real buyer could not pay at all. Sandbox is
// tested on /paddle-test instead.
export function paddleCheckoutReady() {
  return paddleEnvironment() === "production" && Boolean(paddleClientToken() && process.env.PADDLE_API_KEY && process.env.PADDLE_WEBHOOK_SECRET);
}
// Who a SANDBOX payment may unlock. The test page is public and the test card
// is free, so in sandbox only these addresses are granted anything; every
// other sandbox sale is logged and ignored. Production grants everyone.
const PADDLE_DEFAULT_TEST_EMAILS = ["teammoventoino1@gmail.com"];
export function paddleGrantAllowed(normalizedEmail) {
  if (paddleEnvironment() === "production") return true;
  const listed = String(process.env.PADDLE_TEST_EMAILS || "").split(",").map(normalizeEmail).filter(Boolean);
  return [...PADDLE_DEFAULT_TEST_EMAILS, ...listed].includes(normalizedEmail);
}
// Which of our plans a Paddle price id is, or null.
export function paddlePlanOfPrice(priceId) {
  if (!priceId) return null;
  for (const [kind, ids] of Object.entries(paddlePriceIdLists())) {
    if (ids.includes(priceId)) return kind;
  }
  return null;
}
// The plan a subscription or transaction is for, from its line items.
export function paddlePlanOfItems(items) {
  for (const item of items || []) {
    const kind = paddlePlanOfPrice(item?.price?.id || item?.price_id);
    if (kind) return kind;
  }
  return null;
}

const paddleApiBase = () => (paddleEnvironment() === "production" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com");

// One call to Paddle's API. Throws on a refusal, with Paddle's own detail, so
// the caller decides whether that is fatal (a webhook retries) or not (an
// access check carries on to the next source).
export async function paddleApi(path, { method = "GET", body, fetchImpl = fetch } = {}) {
  const key = process.env.PADDLE_API_KEY;
  if (!key) throw new Error("PADDLE_API_KEY is not set");
  const res = await fetchImpl(`${paddleApiBase()}${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data?.error?.detail || data?.error?.code || res.status;
    throw new Error(`Paddle ${method} ${path} refused: ${detail}`);
  }
  return data;
}

export async function paddleCustomerEmail(customerId, opts) {
  if (!customerId) return "";
  const { data } = await paddleApi(`/customers/${encodeURIComponent(customerId)}`, opts);
  return normalizeEmail(data?.email);
}

// Statuses that are still owed the catalogue. "past_due" is a card being
// retried: Paddle cancels the subscription itself if the retries fail, and
// that cancellation is what takes the access away.
const PADDLE_LIVE_STATUSES = new Set(["active", "trialing", "past_due"]);
export const paddleSubscriptionIsLive = (status) => PADDLE_LIVE_STATUSES.has(String(status || ""));

// The shape the site needs from a Paddle subscription.
export function paddleSubscriptionSummary(sub) {
  return {
    id: sub?.id || null,
    kind: paddlePlanOfItems(sub?.items),
    status: sub?.status || null,
    customerId: sub?.customer_id || null,
    // A cancellation asked for at the end of the period is a scheduled change
    // until that date, when the subscription itself becomes "canceled".
    cancelAtPeriodEnd: sub?.scheduled_change?.action === "cancel",
    renewalDate: sub?.scheduled_change?.effective_at || sub?.next_billed_at || sub?.current_billing_period?.ends_at || null,
  };
}

// Paddle asked directly, for a buyer the site has no record for — the same
// safety net as findGumroadSubscriber. A live subscription first; then a
// completed lifetime purchase, which has no subscription to find. Null when
// Paddle is not configured.
export async function findPaddleSubscriber(normalizedEmail, opts) {
  if (!process.env.PADDLE_API_KEY || !normalizedEmail) return null;
  try {
    const customers = await paddleApi(`/customers?email=${encodeURIComponent(normalizedEmail)}`, opts);
    for (const customer of customers.data || []) {
      if (normalizeEmail(customer.email) !== normalizedEmail) continue;
      const subs = await paddleApi(`/subscriptions?customer_id=${encodeURIComponent(customer.id)}&status=active,trialing,past_due`, opts);
      for (const sub of subs.data || []) {
        const summary = paddleSubscriptionSummary(sub);
        if (summary.kind && paddleSubscriptionIsLive(summary.status)) return summary;
      }
      const lifetimePrices = paddlePriceIdLists().lifetime;
      if (lifetimePrices.length) {
        const txns = await paddleApi(`/transactions?customer_id=${encodeURIComponent(customer.id)}&status=completed`, opts);
        for (const t of txns.data || []) {
          const isLifetime = (t.items || []).some((item) => lifetimePrices.includes(item?.price?.id || item?.price_id));
          // A refunded or charged-back purchase is still "completed" here. The
          // webhook marks those when it revokes them (paddleMarkRefunded), and
          // this net must not undo that.
          if (isLifetime && !(await paddleWasRefunded(t.id))) {
            return { kind: "lifetime", id: t.id, customerId: customer.id, status: "completed", transactionId: t.id };
          }
        }
      }
    }
  } catch (error) {
    console.error("Paddle subscriber lookup failed:", error);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Mollie.
//
// A payment processor, not a reseller: the owner sells directly, and under the
// French VAT franchise (art. 293 B du CGI) the price is the whole price, no VAT
// added. Mollie's hosted payment page takes the card; the buyer comes back to
// /success, and api/mollie-webhook.js — which Mollie calls with a payment id
// that it then reads back from the API, so nothing unauthenticated is
// trusted — grants the access.
//
// The month is a Mollie subscription: the first payment (sequenceType
// "first") stores the card as a mandate, the webhook then creates the
// subscription, and Mollie charges every month after that. Each paid month
// extends the access to a month ahead plus MOLLIE_GRACE_DAYS, so a
// subscription that stops for any reason ends the access by itself.
// Lifetime is one payment.
//
//   MOLLIE_API_KEY          test_… to try, live_… to sell
//   lifetime                One-time catalogue access, priced in shared/prompt-pricing.js.
//   m1                      PRICE_MONTHLY a month, unlimited.
//   m3, m12                 Off sale (OFF_SALE): only renewals, the 3 months with
//                           3 prompt copies a day, the year unlimited.
// (A renewal charges the amount its subscription was made with, so earlier
// subscribers keep theirs.)
// The site switches to Mollie with CHECKOUT_PROVIDER=mollie.
export const mollieReady = () => Boolean(process.env.MOLLIE_API_KEY);
export const mollieTestMode = () => String(process.env.MOLLIE_API_KEY || "").startsWith("test_");
// Pricing schedule for the retired lifetime + options offer.
export const LIFETIME_PRICE_RISE = {
  at: Date.parse("2026-12-01T00:00:00+01:00"),
  lifetime_plus: { before: 149, after: 199 },
};
export const lifetimeRisen = (now = Date.now()) => now >= LIFETIME_PRICE_RISE.at;
const lifetimePrice = (plan) => (lifetimeRisen() ? LIFETIME_PRICE_RISE[plan].after : LIFETIME_PRICE_RISE[plan].before).toFixed(2);
// The two lifetime plans: both open the catalogue for life; lifetime_plus
// also grants every option.
export const LIFETIME_PLANS = new Set(["lifetime", "lifetime_plus"]);
// Lifetime access granted before this moment includes every option: it was
// sold or given while lifetime included them all (and members kept them when
// the prompts-only lifetime came in). Granted after it, lifetime is the
// prompts alone, plus the options paid for or given (lifetime_plus grants
// them all).
export const LIFETIME_ALL_OPTIONS_BEFORE = Date.parse("2026-11-23T05:00:00Z");
export const MOLLIE_PRICES = {
  m1: PRICE_MONTHLY.toFixed(2),
  m3: PRICE_QUARTER.toFixed(2),
  m12: PRICE_YEARLY.toFixed(2),
  get lifetime() { return lifetimePromptPrice().toFixed(2); },
  get lifetime_plus() { return lifetimePrice("lifetime_plus"); },
  // Packs of prompts, paid once: the buyer picks the prompts after paying
  // (/choose) and keeps them. Sizes in MOLLIE_PACK_SIZES.
  pack2: PACK_PRICES.pack2.toFixed(2),
  pack5: PACK_PRICES.pack5.toFixed(2),
  pack10: PACK_PRICES.pack10.toFixed(2),
  // One prompt on its own (SOLO), opened as soon as it is paid.
  [SOLO.plan]: SOLO.price.toFixed(2),
};
// A prompt sold on its own counts as a pack of one, already chosen: paid once, and
// taken off lifetime like the others.
export const MOLLIE_PACK_SIZES = { pack2: 2, pack5: 5, pack10: 10, [SOLO.plan]: 1 };

// Add-ons ticked on the lifetime card, charged in the same payment:
//   kit   the freelance kit (quote, contract, outreach messages, price grid),
//         read on /kit (content in api/_kit.js)
//   team  the agency licence: the buyer plus TEAM_SEATS teammates share the
//         catalogue, managed on /team
//   leads the leads finder: real businesses to contact, by trade and city,
//         from a short questionnaire on /leads (api/_leads.js)
//   ai    the AI adaptation: a prompt rewritten for the buyer's own brand from
//         a short brief, AI_EDITS_INCLUDED times in all (api/customize.js)
//   custom  prompts made to order: the buyer names a site, and its prompt is
//         written by hand and delivered on /sur-mesure within
//         CUSTOM_PROMPT_HOURS. `credits` requests per purchase, and it can be
//         bought again: never part of "every option" (INCLUDED_ADDONS).
// Prices come from here, never from the request. Keep in step with ADDONS in
// src/App.jsx.
export const MOLLIE_ADDONS = {
  kit: { price: Number(process.env.MOLLIE_ADDON_KIT_PRICE || 19).toFixed(2), label: "Kit freelance" },
  team: { price: Number(process.env.MOLLIE_ADDON_TEAM_PRICE || 29).toFixed(2), label: "Licence agence" },
  leads: { price: Number(process.env.MOLLIE_ADDON_LEADS_PRICE || 39).toFixed(2), label: "On trouve tes clients" },
  ai: { price: Number(process.env.MOLLIE_ADDON_AI_PRICE || 29).toFixed(2), label: "On adapte le prompt pour toi (IA)" },
  custom: { price: (49).toFixed(2), label: "2 prompts sur mesure", credits: 2 },
  // Movento MCP (api/mcp.js), for whoever is on a plan without it. `separate`:
  // not one of the options given with a plan; whether a plan comes with it is
  // read from the plan each time (mcpIncluded).
  mcp: { price: MCP_PRICE.toFixed(2), label: "Movento MCP", separate: true },
};
// The options sold after the prompts, the upsell: on the success page and to
// members, one click to Mollie's checkout. The other options stay off sale.
export const UPSELL_ADDONS = UPSELL_IDS;
// What "every option" means: lifetime members from before the prompts-only
// lifetime, and lifetime + options. Options counted in requests stay out.
export const INCLUDED_ADDONS = Object.keys(MOLLIE_ADDONS).filter((a) => !MOLLIE_ADDONS[a].credits && !MOLLIE_ADDONS[a].separate);
// A prompt made to order is delivered within this many hours of its request.
export const CUSTOM_PROMPT_HOURS = 24;
// A prompt made to order bought on its own (api/custom-order.js): its price
// and how long its writing takes.
export const CUSTOM_ORDER_PRICE = 79;
export const CUSTOM_ORDER_HOURS = 48;
// Adaptations the AI option includes, in all and not per month: each one is a
// paid call to the Claude API, and the option is paid once. A failed
// adaptation is not counted.
export const AI_EDITS_INCLUDED = 50;
// New leads searches one buyer can run in a day (a search already in the
// cache is free): the data comes from free community servers.
export const LEADS_DAILY_SEARCHES = 10;
// Teammates besides the buyer: 5 people in all. A seat can be given to
// someone else, but only TEAM_MAX_INVITES invitations are allowed in all, so
// a licence cannot be passed around without end.
export const TEAM_SEATS = 4;
export const TEAM_MAX_INVITES = 12;
export const parseAddons = (value) => [...new Set((Array.isArray(value) ? value : String(value || "").split(",")).map((a) => String(a).trim()).filter((a) => Object.hasOwn(MOLLIE_ADDONS, a)))];

export async function redisGrantAddons(email, addons) {
  const list = parseAddons(addons);
  if (list.length) await Redis.fromEnv().sadd(`addons:${email}`, ...list);
}
// The options of one payment taken back (that payment refunded): the others
// the email holds stay.
export async function redisRemoveAddons(email, addons) {
  const list = parseAddons(addons);
  if (list.length) await Redis.fromEnv().srem(`addons:${email}`, ...list);
}
export async function redisClearAddons(email) {
  try {
    await Redis.fromEnv().del(`addons:${email}`, `custom:credits:${email}`);
  } catch {
    // Redis unavailable — nothing to clear.
  }
}
// Whether the MCP comes with what this email is on (MCP_PLANS), for as long as
// that runs. No record still running: a seat on someone else's access, which
// has none of its own, or a payment only Whop knows of.
async function mcpIncluded(email, record) {
  if (await redisIsBlocked(email)) return false;
  if (record && !(record.accessUntil && Date.now() > Date.parse(record.accessUntil))) return (MCP_PLANS.includes(record.kind) || record.type === "lifetime") && recordAccessLevel(record) === "full";
  if (!whopConfigured() || (await teamOwnerFor(email))) return false;
  const membership = await findWhopMembership(email).catch(() => null);
  return Boolean(membership) && MCP_PLANS.includes(membershipPlanKind(membership));
}
// The options an email holds: every one of them with a lifetime access
// granted before LIFETIME_ALL_OPTIONS_BEFORE; otherwise those it paid for or
// was given (with lifetime + options, with the month, or later from
// /account), and the MCP with the plans it comes with. Read from the access
// record each time, so a plan that ends, is refunded or revoked takes what
// came with it.
export async function redisGetAddons(email, { withPlan = true } = {}) {
  try {
    const redis = Redis.fromEnv();
    // The MCP bought on its own before it joined the options (mcp:owner).
    const [members, record, mcpOwner] = await Promise.all([redis.smembers(`addons:${email}`), redisGetAccessRecord(email), redis.get(`mcp:owner:${email}`).catch(() => null)]);
    const stored = [...(mcpOwner || (members || []).includes("mcp") || (withPlan && (await mcpIncluded(email, record))) ? ["mcp"] : []), ...(members || [])];
    const granted = Date.parse(record?.grantedAt || "");
    const before = !Number.isFinite(granted) || granted < LIFETIME_ALL_OPTIONS_BEFORE;
    if (record?.kind === "lifetime" && before && !(await redisIsBlocked(email))) return [...new Set([...INCLUDED_ADDONS, ...parseAddons(stored)])];
    return parseAddons(stored);
  } catch {
    return [];
  }
}
// The options paid for, without those lifetime includes: what /admin shows as
// bought, and what a refund can take back.
// Prompts made to order (MOLLIE_ADDONS.custom). What an email may still ask
// for is a counter: each purchase adds `credits` to it, once per payment
// whoever confirms it first (the webhook or the claim), and a refund takes
// them back, never below zero.
export async function redisCreditCustomPrompts(email, addons, paymentId) {
  if (!parseAddons(addons).includes("custom")) return;
  const redis = Redis.fromEnv();
  const first = await redis.set(`custom:paid:${paymentId}`, email, { nx: true });
  if (first) await redis.incrby(`custom:credits:${email}`, MOLLIE_ADDONS.custom.credits);
}
export async function redisUncreditCustomPrompts(email, addons, paymentId) {
  if (!parseAddons(addons).includes("custom")) return;
  const redis = Redis.fromEnv();
  // Only a payment that was credited, and only once.
  if (!(await redis.del(`custom:paid:${paymentId}`))) return;
  const left = await redis.decrby(`custom:credits:${email}`, MOLLIE_ADDONS.custom.credits);
  if (left < 0) await redis.set(`custom:credits:${email}`, 0);
}
export async function redisGetCustomCredits(email) {
  return Math.max(0, Number(await Redis.fromEnv().get(`custom:credits:${email}`)) || 0);
}

export async function redisGetPaidAddons(email) {
  try {
    return parseAddons(await Redis.fromEnv().smembers(`addons:${email}`));
  } catch {
    return [];
  }
}

// The team a teammate was invited to: its owner's email, if that owner still
// holds the licence, still lists this address and still has the catalogue.
export async function teamOwnerFor(email) {
  try {
    const redis = Redis.fromEnv();
    const owner = normalizeEmail(await redis.get(`teamof:${email}`));
    if (!owner || owner === email) return null;
    if (!(await redis.sismember(`team:${owner}`, email))) return null;
    if (!(await redisGetAddons(owner, { withPlan: false })).includes("team")) return null;
    if (await redisIsBlocked(owner)) return null;
    const record = await redisGetAccessRecord(owner);
    if (!record || (record.accessUntil && Date.now() > Date.parse(record.accessUntil))) return null;
    return recordAccessLevel(record) === "full" ? owner : null;
  } catch (error) {
    console.error("Team lookup failed:", error);
    return null;
  }
}
// A struck price in Mollie's checkout for lifetime, and the name of the offer.
// Mollie's page only shows the payment's description and amount, so the struck
// figure is written into the description with combining long strokes (U+0336).
// No struck price by default: lifetime was sold at 49 € in the last 30 days,
// so no figure above 49 € is a lawful reference (art. L112-1-1, Code de la
// consommation). Set MOLLIE_LIFETIME_ANCHOR only to a price really charged
// over the 30 days before a reduction. The label names the offer while it
// runs, and goes with the rise.
export const MOLLIE_LIFETIME_PROMO = {
  anchor: String(process.env.MOLLIE_LIFETIME_ANCHOR || "").trim(),
  get label() { return lifetimeRisen() ? "" : process.env.MOLLIE_LIFETIME_PROMO_LABEL || "Black Friday"; },
};
export const strikeText = (text) => [...String(text)].map((c) => `${c}\u0336`).join("");
export const MOLLIE_PLAN_LABELS = { custom_order: "Prompt sur mesure", mcp: "Option MCP", m1: "Mensuel", m3: "3 mois", m12: "Annuel", lifetime: "À vie", lifetime_plus: "À vie + options", addons: "Options", pack2: "Pack 2 prompts", pack5: "Pack 5 prompts", pack10: "Pack 10 prompts", [SOLO.plan]: `Prompt ${SOLO.name}` };
// How many months one payment of each subscription pays for: the Mollie
// subscription's interval, and how far a paid payment opens the catalogue.
export const MOLLIE_PLAN_MONTHS = { m1: 1, m3: 3, m12: 12 };
export const mollieSubscriptionPlans = new Set(Object.keys(MOLLIE_PLAN_MONTHS));
export const MOLLIE_GRACE_DAYS = 5;

// Fair use on the 3 months: this many different prompts copied a day
// (api/prompt.js). Lifetime, the month and the year on sale are unlimited; the
// years sold in mid-December 2026 carry fairUse on their record and keep it.
// Keep in step with the cards in src/App.jsx.
export const FAIR_USE_DAILY_COPIES = MONTHLY_DAILY_COPIES;
export const FAIR_USE_KINDS = new Set(["m3"]);
// The day in Paris, so the allowance resets at the buyer's midnight.
export const parisDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
// Whether a record has it: the payments since December 2026 say so (fairUse).
// Not the month: those sold with it until 29 December 2026 still say so, and are
// unlimited like the ones on sale.
// The older 3-month plan sold on Whop (its records carry a Whop plan id) was
// bought as unlimited and stays so.
export const hasFairUse = (record) => record?.kind !== "m1" && (record?.fairUse === true || (FAIR_USE_KINDS.has(record?.kind) && /^(mollie|paddle|gumroad|admin_grant)_/.test(String(record.plan || ""))));
export const fairUseKey = (email) => `fairuse:${email}:${parisDay()}`;
// How the refusal names the plan that has it.
const FAIR_USE_NAMES = { m3: ["3 mois", "3-month"], m12: ["annuelle", "yearly"] };
// FAIR_USE_DAILY_COPIES different prompts a day: copying one already taken today
// again is free. Answers null when the copy may go ahead, or the refusal to send.
// A Redis failure lets the copy through: a paying customer is not refused because
// the counter could not be read. Shared by the copy button (api/prompt.js) and
// the MCP (api/mcp.js): one count for both.
export async function fairUseRefusal(email, file) {
  let record;
  try { record = await redisGetAccessRecord(email); } catch { return null; }
  if (!hasFairUse(record)) return null;
  const [plan, planEn] = FAIR_USE_NAMES[record.kind] || FAIR_USE_NAMES.m3;
  try {
    const redis = Redis.fromEnv();
    const key = fairUseKey(email);
    if (await redis.sismember(key, file)) return null;
    if ((await redis.scard(key)) >= FAIR_USE_DAILY_COPIES) {
      return {
        error: `Tu as copié tes ${FAIR_USE_DAILY_COPIES} prompts du jour (offre ${plan}). Reviens demain, ou passe à l'accès à vie pour des copies illimitées.`,
        errorEn: `You have copied your ${FAIR_USE_DAILY_COPIES} prompts for today (${planEn} plan). Come back tomorrow, or move to lifetime access for unlimited copies.`,
        fairUse: true,
      };
    }
    await redis.sadd(key, file);
    await redis.expire(key, 2 * 86400);
  } catch (error) {
    console.error("Fair use counter failed:", error);
  }
  return null;
}

// The win-back offer: someone who opened a Mollie payment and left without
// paying is offered the same plan at a lower price when they come back to
// the site. It can first be shown up to `windowHours` after the payment they
// left, and from that moment it stands for `minutes`, counted here and not on
// the page: the timer the buyer sees is a real one. Never on a payment that
// was itself the offer. A plan with no price here gets no offer.
// The downsell: what comes off a plan's price when its buyer leaves, the
// paywall (an exit offer, src/App.jsx ExitOffer) or Mollie's page (the
// win-back below). Real reductions on the price charged today.
// lifetime: 89 € → 79 € during the holiday offer, then 399 € → 149 €.
// m1: 29.99 € → 24.99 €, the price it then renews at.
export const DOWNSELL = {
  get lifetime() { return Math.max(0, lifetimePromptPrice() - lifetimeDownsell()); },
  m1: PRICE_MONTHLY - PRICE_MONTHLY_DOWNSELL,
};
export const downsellPrice = (plan) => (Object.hasOwn(DOWNSELL, plan) && MOLLIE_PRICES[plan] ? Number((Number(MOLLIE_PRICES[plan]) - DOWNSELL[plan]).toFixed(2)) : null);
export const MOLLIE_WINBACK = {
  // Left Mollie's page: the same plan, at the downsell price.
  prices: {
    get lifetime() { return downsellPrice("lifetime"); },
    get m1() { return downsellPrice("m1"); },
  },
  windowHours: 48,
  minutes: 5,
};

// Whether the payment behind a claim code still earns the offer. Returns the
// reason when it does not, so the endpoint can say nothing more than "no".
// `left`: the browser holding the claim is back on the site without having
// paid, so a payment still open counts as left without the wait.
// `grace`: milliseconds past the end still accepted, for the click made on
// the last second to reach the checkout.
export async function mollieWinbackEligibility(claim, { now = Date.now(), left = false, grace = 0 } = {}) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(String(claim || ""))) return { eligible: false, reason: "bad claim" };
  let entry = null;
  try {
    entry = await Redis.fromEnv().get(`mollie:claim:${claim}`);
    if (typeof entry === "string") entry = JSON.parse(entry);
  } catch {}
  if (!entry?.paymentId) return { eligible: false, reason: "unknown claim" };
  const payment = await mollieApi(`/payments/${encodeURIComponent(entry.paymentId)}`);
  if (payment.metadata?.claim !== claim) return { eligible: false, reason: "claim mismatch" };
  if (payment.metadata?.offer) return { eligible: false, reason: "already the offer" };
  // Lifetime less what they paid already (upgradeCheckout): theirs is the better price.
  if (payment.metadata?.upgrade) return { eligible: false, reason: "a price of their own" };
  // The plan they left, at its offer price: no offer unless that is a real
  // reduction on the price charged today.
  const plan = String(payment.metadata?.plan || "");
  const price = Object.hasOwn(MOLLIE_WINBACK.prices, plan) ? MOLLIE_WINBACK.prices[plan] : null;
  const regular = MOLLIE_PRICES[plan];
  if (!(Number(price) > 0 && Number(price) < Number(regular)) || RETIRED_PLANS.has(plan)) return { eligible: false, reason: "no reduction" };
  // Never dearer than what they left: lifetime at 39 € (the pricing test's B, or
  // a price since gone up) is not won back at 79 €.
  const leftAt = Number(payment.metadata?.base);
  if (leftAt > 0 && priceIn(price, payment.amount?.currency) > leftAt) return { eligible: false, reason: "they left a lower price" };
  const age = now - new Date(payment.createdAt || 0).getTime();
  // Only a payment that is over: cancelled, expired or failed, or still open
  // after a quarter of an hour (the tab was closed). A payment open for less
  // than that may be paid any second, and its buyer must not see an offer:
  // unless the page says they came back from it (`left`), which /success
  // never does, since a payment just made can read "open" for a moment.
  const over = ["canceled", "expired", "failed"].includes(payment.status) || (payment.status === "open" && (left || age > 15 * 60 * 1000));
  if (!over) return { eligible: false, reason: `status ${payment.status}` };
  if (!(age >= 0 && age <= MOLLIE_WINBACK.windowHours * 3600 * 1000)) return { eligible: false, reason: "expired" };
  // The first time it is asked for is when it is shown: the minutes run from
  // there, whatever the page does afterwards.
  const redis = Redis.fromEnv();
  const shownKey = `mollie:offer-shown:${claim}`;
  await redis.set(shownKey, now, { nx: true, ex: 7 * 86400 });
  const endsAt = offerEnd((Number(await redis.get(shownKey)) || now) + MOLLIE_WINBACK.minutes * 60 * 1000, now);
  if (now > endsAt + grace) return { eligible: false, reason: "offer ended" };
  return { eligible: true, payment, plan, price, regular, expiresAt: new Date(endsAt).toISOString(), endsIn: Math.max(0, Math.round((endsAt - now) / 1000)) };
}

// A price of ours (in euros) as Mollie takes it, in the currency asked for.
export const amountIn = (euros, currency) => ({ currency: currencyAsked(currency), value: priceIn(euros, currencyAsked(currency)).toFixed(2) });

// Mollie said no to what was asked, as against being down for a moment.
export const mollieRefusal = (error) => error?.status >= 400 && error.status < 500 && error.status !== 429;

// A payment opened in the visitor's currency. Should Mollie refuse the dollars
// (an account or a method that only takes euros), the same payment in euros
// rather than none: Mollie's page names the price before it is paid.
export async function openPayment(currency, bodyIn) {
  if (currencyAsked(currency) === "USD") {
    try {
      return await mollieApi("/payments", { method: "POST", body: bodyIn("USD") });
    } catch (error) {
      if (!mollieRefusal(error)) throw error;
      console.error("Mollie refused a payment in dollars, opened in euros:", error?.message || error);
      await notifyTelegramOnce(`usd-refused:${new Date().toISOString().slice(0, 10)}`, `⚠️ Mollie a refusé un paiement en dollars : ouvert en euros à la place.\n${String(error?.message || error).slice(0, 300)}`).catch(() => {});
    }
  }
  return mollieApi("/payments", { method: "POST", body: bodyIn("EUR") });
}

export async function mollieApi(path, { method = "GET", body, fetchImpl = fetch, idempotencyKey } = {}) {
  const key = process.env.MOLLIE_API_KEY;
  if (!key) throw new Error("MOLLIE_API_KEY is not set");
  const res = await fetchImpl(`https://api.mollie.com/v2${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return {};
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`Mollie ${method} ${path} refused: ${data?.detail || data?.title || res.status}`), { status: res.status });
  return data;
}

// A month from a date, then the grace days: how long one paid month of the
// subscription keeps the catalogue open.
export function mollieAccessUntil(months, from = new Date()) {
  const d = new Date(from);
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(d.getUTCDate() + MOLLIE_GRACE_DAYS);
  return d.toISOString();
}

export function mollieAccessRecord({ kind, paymentId, customerId, subscriptionId = null, accessUntil = null }, extra = {}) {
  const lifetime = kind === "lifetime";
  return {
    plan: `mollie_${kind}`,
    kind,
    type: lifetime ? "lifetime" : "subscription",
    status: lifetime ? "completed" : "active",
    membershipId: lifetime ? paymentId : subscriptionId,
    transactionId: paymentId,
    customerId,
    ...(subscriptionId ? { subscriptionId } : {}),
    ...(accessUntil ? { accessUntil } : {}),
    provider: "mollie",
    grantedAt: new Date().toISOString(),
    ...extra,
  };
}

// A Paddle purchase refunded or charged back, remembered for good so neither
// the API fallback nor a replayed notification can grant it again.
export async function paddleMarkRefunded(transactionId) {
  if (!transactionId) return;
  await Redis.fromEnv().set(`paddlerefund:${transactionId}`, new Date().toISOString());
}
export async function paddleWasRefunded(transactionId) {
  if (!transactionId) return false;
  try {
    return Boolean(await Redis.fromEnv().get(`paddlerefund:${transactionId}`));
  } catch {
    return false;
  }
}

// The record a Paddle purchase grants, written by the webhook and by the
// fallback in customerAccessLevel alike. Lifetime is paid once: its id is the
// transaction, since there is no subscription.
export function paddleAccessRecord(summary, extra = {}) {
  const lifetime = summary.kind === "lifetime";
  return {
    plan: `paddle_${summary.kind}`,
    kind: summary.kind,
    type: lifetime ? "lifetime" : "subscription",
    status: lifetime ? "completed" : "active",
    membershipId: summary.id,
    customerId: summary.customerId,
    ...(summary.transactionId ? { transactionId: summary.transactionId } : {}),
    provider: "paddle",
    grantedAt: new Date().toISOString(),
    ...extra,
  };
}

// Whop plan IDs (plan_xxx), one per plan — required for the on-site EMBEDDED
// checkout (no redirect). Set these in Vercel env, or leave them empty and use a
// checkout-link of the form https://whop.com/checkout/plan_xxx as the *_URL above
// (we extract the id from it below). If neither is available, the client falls
// back to the hosted redirect flow.
const planIdEnv = {
  m1: process.env.WHOP_M1_PLAN_ID,
  m3: process.env.WHOP_M3_PLAN_ID,
  m12: process.env.WHOP_M12_PLAN_ID,
  monthly: process.env.WHOP_MONTHLY_PLAN_ID,
  yearly: process.env.WHOP_YEARLY_PLAN_ID,
  lifetime: process.env.WHOP_LIFETIME_PLAN_ID,
  pack: process.env.WHOP_PACK_PLAN_ID,
};

// Returns the plan_xxx id for embedded checkout, or null when only a product-page
// link is configured (in which case the caller redirects to the hosted page).
export function resolvePlanId(plan) {
  const explicit = planIdEnv[plan];
  if (explicit && /^plan_[A-Za-z0-9]+$/.test(explicit.trim())) return explicit.trim();
  const fromEnvUrl = String(checkoutUrls[plan] || "").match(/plan_[A-Za-z0-9]+/);
  if (fromEnvUrl) return fromEnvUrl[0];
  // An env var pointing at a product page (a leftover from before the plan had a
  // checkout link) would otherwise silently downgrade the buyer to a redirect.
  const fromFallback = String(fallbackUrls[plan] || "").match(/plan_[A-Za-z0-9]+/);
  return fromFallback ? fromFallback[0] : null;
}

// The URL to send a buyer to when we redirect rather than embed. A plan checkout
// link beats a product page: it lands on the right plan in one hop.
export function bestCheckoutUrl(plan) {
  // Off Whop the configured URL IS the answer: it points at another processor,
  // and the plan_xxx reasoning below would quietly replace it with a whop.com
  // link that no longer sells anything.
  if (checkoutProviderFor(plan) !== "whop") return activeCheckoutUrl(plan) || null;
  const configured = checkoutUrls[plan];
  if (configured && /plan_[A-Za-z0-9]+/.test(configured)) return configured;
  const planId = resolvePlanId(plan);
  return planId ? `https://whop.com/checkout/${planId}` : configured || null;
}

// Plans that are no longer on sale. They stay fully configured above so an
// existing subscriber's plan_xxx still resolves to a kind — that is what gates
// their access and the bonus ebook — but no new checkout may be opened on them.
// This mirrors `hidden: true` in the front-end plan list; the button is gone
// there, and this is what stops a hand-made request from reaching the old one.
//
// On sale: the month, lifetime, and one prompt on its own (SOLO). Off sale: the
// 3 months, the year and the prompt packs (OFF_SALE), the plans of the old Whop
// shop, and lifetime_plus (lifetime with every option). Whoever is on one keeps
// their access and their renewals.
export const RETIRED_PLANS = new Set([...OFF_SALE, "monthly", "yearly", "lifetime_plus", ...(LIFETIME_ON_SALE ? [] : ["lifetime"])]);
// Said to a page opened before the plan it asks for went off sale.
export const NO_LONGER_SOLD = { error: "Cette formule n'est plus en vente. Recharge la page pour voir l'offre du moment.", errorEn: "This plan is no longer on sale. Reload the page to see today's offer." };

// Which of our plans a Whop plan_xxx belongs to ("monthly" | "yearly" |
// "lifetime"), or null when it matches none. This is the reliable way to tell a
// lifetime purchase from a subscription — the bonus ebook depends on it.
export function planKindFromPlanId(planId) {
  const id = String(planId || "").trim();
  if (!id) return null;
  return ["m1", "m3", "m12", "monthly", "yearly", "lifetime", "pack"].find((kind) => resolvePlanId(kind) === id) || LEGACY_PLAN_KINDS[id] || null;
}

// What each kind is owed beyond the catalogue. Keep identical to EBOOK_KINDS and
// SUPPORT_KINDS in src/App.jsx: those decide what the account page shows, these
// decide what we are willing to store.
const EBOOK_KINDS = new Set(["m1", "m3", "m12", "lifetime", "yearly"]);
const SUPPORT_KINDS = new Set(["m1", "m3", "m12", "lifetime", "yearly"]);

// The kind to keep when a fresh lookup disagrees with the record we already
// hold. Normally the fresh answer wins; it does not when it would take an extra
// away from someone who already had it.
//
// This is not defensive programming, it is one Whop plan having sold three
// different offers: plan_rP9Yq4HOSgHCZ (the suspended account's monthly) said
// "yearly", then "m3", then "m1" to every buyer, and a renewal carries nothing else to tell them
// apart. A genuine downgrade is not lost — Whop deactivates the old membership
// first, which clears the record outright.
export function mergeKind(previous, next) {
  if (!next) return previous || null;
  if (!previous || previous === next) return next;
  const losesEbook = EBOOK_KINDS.has(previous) && !EBOOK_KINDS.has(next);
  const losesSupport = SUPPORT_KINDS.has(previous) && !SUPPORT_KINDS.has(next);
  return losesEbook || losesSupport ? previous : next;
}

// Whop credits an affiliate through the "a" query parameter. Carrying it onto the
// hosted checkout preserves the commission whenever we redirect rather than embed.
export function appendAffiliate(url, ref) {
  const code = String(ref || "").trim().slice(0, 64).replace(/[^a-zA-Z0-9_-]/g, "");
  if (!url || !code) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set("a", code);
    return parsed.toString();
  } catch {
    return url;
  }
}

// Discount applied for the buyer instead of being typed by them. The code has
// to exist in Whop with this exact spelling — an unknown code is ignored at
// checkout, so the buyer simply pays full price with no error shown anywhere.
// Set it to "" to stop applying one.
export const CHECKOUT_PROMO_CODE = process.env.WHOP_PROMO_CODE ?? "";

// Whop reads the promo from the checkout URL. Both spellings are sent: the
// hosted checkout has used camelCase and snake_case at different times, and an
// unread parameter is harmless while a missing one costs the buyer the discount.
export function appendPromo(url, code = CHECKOUT_PROMO_CODE) {
  const clean = String(code || "").trim().slice(0, 64).replace(/[^a-zA-Z0-9_-]/g, "");
  if (!url || !clean) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set("promoCode", clean);
    parsed.searchParams.set("promo_code", clean);
    return parsed.toString();
  } catch {
    return url;
  }
}

// Where customers manage/cancel their membership.
export const WHOP_PORTAL_URL = process.env.WHOP_PORTAL_URL || "https://whop.com/orders/";

// Where a Gumroad buyer manages or cancels a membership. Gumroad offers no API
// to cancel on a buyer's behalf, so the site can only send them there.
// Overridable because this default has not been checked against Gumroad from
// here: if it turns out wrong, fix the env var, not the code.
export const GUMROAD_MANAGE_URL = process.env.GUMROAD_MANAGE_URL || "https://app.gumroad.com/library";

// Whop membership statuses that grant access. "canceling" is still valid until
// the period ends; "completed" covers one-time (lifetime) purchases.
const ACCESS_STATUSES = new Set(["active", "trialing", "past_due", "canceling", "completed"]);

// Pushes a line to Telegram. Silent no-op when the bot is not configured, and
// never throws: a notification failing must not cost a visitor their prompt or
// a customer their purchase. Times out so a hanging Telegram cannot hold the
// serverless response open.
export async function notifyTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) console.error("Telegram notify failed:", response.status, await response.text().catch(() => ""));
    return response.ok;
  } catch (error) {
    console.error("Telegram notify failed:", error);
    return false;
  }
}

// The last notification a processor's webhook handled, and how it went —
// kept so /admin can say "Paddle last called at 14:02, 200, Telegram sent"
// instead of the owner digging through two dashboards' logs. Never throws.
export async function recordWebhookStatus(provider, status) {
  try {
    await Redis.fromEnv().set(`webhook:last:${provider}`, { at: new Date().toISOString(), ...status });
  } catch {
    // Redis unavailable: the diagnostic is lost, the webhook is not.
  }
}
export async function readWebhookStatus(provider) {
  try {
    const value = await Redis.fromEnv().get(`webhook:last:${provider}`);
    return typeof value === "string" ? JSON.parse(value) : value || null;
  } catch {
    return null;
  }
}

// The same, at most once per key: processors retry a notification until they
// get a 200, and a retried sale must not ping twice. The key lives a week,
// far longer than any retry window. Without Redis it still sends.
export async function notifyTelegramOnce(key, text) {
  if (!text || !process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) return false;
  try {
    const first = await Redis.fromEnv().set(`notified:${key}`, 1, { nx: true, ex: 7 * 86400 });
    if (!first) return false;
  } catch {
    // Redis unavailable: a duplicate ping beats a missed sale.
  }
  return notifyTelegram(text);
}

// Paddle's API amounts are strings in the currency's smallest unit ("2999").
export function formatMinorAmount(amount, currency) {
  const n = Number(amount);
  if (!Number.isFinite(n) || !currency) return "";
  try {
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency: String(currency).toUpperCase() }).format(n / 100);
  } catch {
    return "";
  }
}

export function normalizeEmail(email) {
  // Strip every whitespace/zero-width char (mobile autocomplete can inject a
  // non-breaking or zero-width space that trim() leaves behind).
  return String(email || "").replace(/[\s\u00AD\u200B-\u200D\u2060\uFEFF]/g, "").toLowerCase();
}

export function isSafePromptFile(file) {
  return typeof file === "string" && /^[a-zA-Z0-9_.-]+\.md$/.test(file);
}

export function getClientUrl(req) {
  const configured = process.env.CLIENT_URL || process.env.VERCEL_URL;
  if (configured) {
    return configured.startsWith("http") ? configured : `https://${configured}`;
  }

  const proto = req.headers["x-forwarded-proto"] || "https";
  return `${proto}://${req.headers.host}`;
}

export function extractPrompt(md) {
  const heading = md.match(/^##\s*.*Prompt\s*$/im);
  if (!heading || heading.index === undefined) return md.trimEnd();
  let after = md.slice(heading.index + heading[0].length);
  const end = after.indexOf("* * *");
  if (end >= 0) after = after.slice(0, end);
  return after
    .replace(/^\s*\n/, "")
    .replace(/\n\*?Generated by MotionSites Export Tool\*?[\s\S]*$/g, "")
    .replace(/\n---\s*$/g, "")
    .replace(/^```(?:text)?\s*\n/i, "")
    .replace(/\n```\s*$/g, "")
    .trimEnd();
}

// The grant written by the webhook at purchase. Upstash deserializes JSON on the
// way out, but a record stored as a raw string still comes back as one.
export async function redisGetAccessRecord(normalizedEmail) {
  try {
    const redis = Redis.fromEnv();
    const record = await redis.get(`access:${normalizedEmail}`);
    if (!record) return null;
    if (typeof record === "string") {
      try { return JSON.parse(record); } catch { return {}; }
    }
    return record;
  } catch {
    return null;
  }
}

export async function redisSetAccess(normalizedEmail, record) {
  const redis = Redis.fromEnv();
  await redis.set(`access:${normalizedEmail}`, record);
}

// ---------------------------------------------------------------------------
// Prompt-pack purchases.
//
// A pack buyer must NOT get the catalogue, so these live outside the
// access:{email} record that means "everything is unlocked". Two keys:
//
//   credits:{email} — prompts paid for but not yet chosen (a number)
//   prompts:{email} — the files already claimed (an array)
//
// One Whop product covers every prompt: the buyer pays, then claims the ones
// they want. That is why credits exist at all — the purchase and the choice of
// prompts happen at different moments, and Whop never has to know which prompt
// was meant.
// ---------------------------------------------------------------------------

export async function redisGetPromptCredits(normalizedEmail) {
  try {
    const redis = Redis.fromEnv();
    const value = await redis.get(`credits:${normalizedEmail}`);
    const count = Number(value);
    return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  } catch {
    return 0;
  }
}

export async function redisAddPromptCredit(normalizedEmail, amount = 1) {
  const redis = Redis.fromEnv();
  return await redis.incrby(`credits:${normalizedEmail}`, amount);
}

async function readOwnedPrompts(redis, normalizedEmail) {
  const value = await redis.get(`prompts:${normalizedEmail}`);
  if (!value) return [];
  // Upstash deserializes JSON on the way out, but a value stored as a raw
  // string still comes back as one — same defensive read as the access record.
  const list = typeof value === "string" ? JSON.parse(value) : value;
  return Array.isArray(list) ? list.filter(isSafePromptFile) : [];
}
export async function redisGetOwnedPrompts(normalizedEmail) {
  try {
    return await readOwnedPrompts(Redis.fromEnv(), normalizedEmail);
  } catch {
    return [];
  }
}

// A prompt bought on its own (SOLO): opened by its payment, with no credit to
// spend. `prompts:from:{email}` keeps which payment opened which file, and that
// the email already held it from a pack, so that a refund takes back what that one
// payment gave and nothing else. Both can be called again for the same payment. A
// list that cannot be read throws: it is never written over as if it were empty.
const promptsFrom = (email) => `prompts:from:${email}`;
export async function redisGivePrompt(normalizedEmail, file, paymentId) {
  const redis = Redis.fromEnv();
  const owned = await readOwnedPrompts(redis, normalizedEmail);
  const from = (await redis.hgetall(promptsFrom(normalizedEmail))) || {};
  const held = owned.includes(file) && !Object.values(from).includes(file);
  await redis.hset(promptsFrom(normalizedEmail), { [paymentId]: file, ...(held ? { [`pack:${file}`]: file } : {}) });
  if (!owned.includes(file)) await redis.set(`prompts:${normalizedEmail}`, [...owned, file]);
}
// Answers whether the prompt went.
export async function redisTakePrompt(normalizedEmail, paymentId) {
  const redis = Redis.fromEnv();
  const file = await redis.hget(promptsFrom(normalizedEmail), paymentId);
  if (!file) return false;
  await redis.hdel(promptsFrom(normalizedEmail), paymentId);
  if (Object.values((await redis.hgetall(promptsFrom(normalizedEmail))) || {}).includes(file)) return false;
  await redis.set(`prompts:${normalizedEmail}`, (await readOwnedPrompts(redis, normalizedEmail)).filter((f) => f !== file));
  return true;
}

// Spends one credit on one prompt. Returns what happened so the caller can tell
// "already yours" (no credit spent) from "no credit left" (nothing to spend).
export async function redisClaimPrompt(normalizedEmail, file) {
  // Checked here rather than only in the handler: this is the one function that
  // turns a credit into a prompt, so a block cannot be spent around.
  if (await redisIsBlocked(normalizedEmail)) return { ok: false, reason: "blocked", owned: [] };

  const owned = await redisGetOwnedPrompts(normalizedEmail);
  if (owned.includes(file)) return { ok: true, alreadyOwned: true, owned };

  const redis = Redis.fromEnv();
  // Decrement first: two clicks in flight at once would otherwise both read a
  // credit of 1 and both claim. A decrement that lands below zero is put back.
  const left = await redis.decrby(`credits:${normalizedEmail}`, 1);
  if (left < 0) {
    await redis.incrby(`credits:${normalizedEmail}`, 1);
    return { ok: false, reason: "no_credit", owned };
  }

  const next = [...owned, file];
  await redis.set(`prompts:${normalizedEmail}`, next);
  return { ok: true, alreadyOwned: false, owned: next };
}

export async function customerOwnsPrompt(email, file) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !isSafePromptFile(file)) return false;
  if (await redisIsBlocked(normalizedEmail)) return false;
  return (await redisGetOwnedPrompts(normalizedEmail)).includes(file);
}

export async function redisClearAccess(normalizedEmail) {
  try {
    const redis = Redis.fromEnv();
    await redis.del(`access:${normalizedEmail}`);
  } catch {
    // Redis unavailable — nothing to clear.
  }
}

// ---------------------------------------------------------------------------
// Blocked emails.
//
// Stronger than clearing the access record, and for a different problem.
// redisClearAccess only deletes what the webhook wrote; a live Whop membership
// re-grants itself through the fallback in customerHasWhopAccess the next time
// that email is checked. A block is consulted BEFORE either source, so it holds
// whatever Whop says — a chargeback, a shared login, an account that should
// never have got in.
//
// One sorted set rather than a key per email: the check is a single ZSCORE, and
// the admin list wants them ordered by when they were blocked.
// ---------------------------------------------------------------------------
export const BLOCKED_KEY = "blocked";

export async function redisIsBlocked(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return false;
  try {
    const redis = Redis.fromEnv();
    return (await redis.zscore(BLOCKED_KEY, normalizedEmail)) !== null;
  } catch {
    // Fails OPEN, on purpose. A blocklist that cannot be read must not lock out
    // every paying customer — the same call the rest of this file makes, where
    // an unreachable Redis reads as "no record" rather than an error. A handful
    // of blocked people getting through a Redis outage is the lesser problem.
    return false;
  }
}

export async function redisBlockEmail(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return false;
  const redis = Redis.fromEnv();
  await redis.zadd(BLOCKED_KEY, { score: Date.now(), member: normalizedEmail });
  return true;
}

export async function redisUnblockEmail(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return false;
  const redis = Redis.fromEnv();
  await redis.zrem(BLOCKED_KEY, normalizedEmail);
  return true;
}

export async function redisListBlocked(limit = 500) {
  try {
    const redis = Redis.fromEnv();
    const entries = await redis.zrange(BLOCKED_KEY, 0, limit - 1, { rev: true, withScores: true });
    const list = [];
    for (let i = 0; i < entries.length; i += 2) {
      const at = Number(entries[i + 1]);
      list.push({ email: String(entries[i]), blockedAt: Number.isFinite(at) ? new Date(at).toISOString() : null });
    }
    return list;
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Admin overview: every email with something on record.
//
// Scans the keyspace rather than reading an index. Every grant written before
// today predates any index we could add, so an index would show a partial list
// and quietly look complete — worse than a scan that is simply slower. At this
// scale one bounded pass costs a few round trips.
// ---------------------------------------------------------------------------
async function scanKeys(redis, match, cap) {
  const keys = [];
  let cursor = "0";
  // Page cap as well as a key cap: SCAN gives no guarantee about how much
  // ground a single call covers, and a cursor that never comes back to "0"
  // must not spin here.
  for (let page = 0; page < 40; page++) {
    const [next, batch] = await redis.scan(cursor, { match, count: 500 });
    keys.push(...batch);
    cursor = String(next);
    if (cursor === "0" || keys.length >= cap) break;
  }
  return keys.slice(0, cap);
}

export async function redisListAllAccess(cap = 1000) {
  const redis = Redis.fromEnv();
  const [accessKeys, creditKeys, promptKeys, blocked] = await Promise.all([
    scanKeys(redis, "access:*", cap),
    scanKeys(redis, "credits:*", cap),
    scanKeys(redis, "prompts:*", cap),
    redisListBlocked(cap),
  ]);

  const rows = new Map();
  const row = (email) => {
    if (!rows.has(email)) {
      rows.set(email, { email, fullAccess: false, plan: null, kind: null, type: null, grantedAt: null, credits: 0, owned: 0, blocked: false });
    }
    return rows.get(email);
  };

  const parse = (value) => {
    if (!value) return null;
    if (typeof value !== "string") return value;
    try { return JSON.parse(value); } catch { return null; }
  };

  if (accessKeys.length) {
    const values = await redis.mget(...accessKeys);
    accessKeys.forEach((key, i) => {
      const entry = row(key.slice("access:".length));
      const record = parse(values[i]) || {};
      entry.fullAccess = true;
      entry.plan = record.plan || null;
      entry.kind = record.kind || null;
      entry.type = record.type || null;
      entry.grantedAt = record.grantedAt || null;
    });
  }

  if (creditKeys.length) {
    const values = await redis.mget(...creditKeys);
    creditKeys.forEach((key, i) => {
      const count = Number(values[i]);
      if (Number.isFinite(count) && count > 0) row(key.slice("credits:".length)).credits = Math.floor(count);
    });
  }

  if (promptKeys.length) {
    const values = await redis.mget(...promptKeys);
    promptKeys.forEach((key, i) => {
      const list = parse(values[i]);
      if (Array.isArray(list) && list.length) row(key.slice("prompts:".length)).owned = list.length;
    });
  }

  // A blocked email may have nothing else on record — blocked before it ever
  // bought, or blocked and then cleared — and still has to appear in the list,
  // or unblocking it from here would be impossible.
  for (const { email } of blocked) row(email).blocked = true;

  // Full access first, then the biggest pack holders, then most recent. The
  // list is read to find someone, and those are the rows worth finding.
  return [...rows.values()].sort((a, b) => {
    if (a.fullAccess !== b.fullAccess) return a.fullAccess ? -1 : 1;
    if (a.credits + a.owned !== b.credits + b.owned) return b.credits + b.owned - (a.credits + a.owned);
    return String(b.grantedAt || "").localeCompare(String(a.grantedAt || ""));
  });
}

// The company id is not a secret (it is the same one Whop puts in public
// checkout URLs), so it ships with a default. Only the API key has to live in
// the environment — and without this default, a deploy that has the key but not
// the id silently falls back to Redis-only access checks.
const WHOP_COMPANY_ID = process.env.WHOP_COMPANY_ID || "biz_YP5v1Cu3QiYCgE";

export function whopConfigured() {
  return Boolean(process.env.WHOP_API_KEY && WHOP_COMPANY_ID);
}

// Whop's memberships endpoint has NO email filter, so every lookup here pages
// through the access-granting statuses and matches emails locally.
//
// `onPage` decides when to stop: returning a value ends the walk and that value
// is what comes back. Pages are capped so a large membership list can't hang
// the request.
async function walkWhopMemberships(onPage) {
  if (!whopConfigured()) return null;

  let after = null;
  for (let page = 0; page < 20; page++) {
    const params = new URLSearchParams({ company_id: WHOP_COMPANY_ID, first: "100" });
    for (const status of ACCESS_STATUSES) params.append("statuses[]", status);
    if (after) params.set("after", after);

    const response = await fetch(`${WHOP_API}/memberships?${params}`, {
      headers: { Authorization: `Bearer ${process.env.WHOP_API_KEY}` },
    });
    if (!response.ok) {
      throw new Error(`Whop API ${response.status}: ${await response.text()}`);
    }

    const body = await response.json();
    const stop = onPage(body.data || []);
    if (stop !== undefined) return stop;

    if (!body.page_info?.has_next_page) break;
    after = body.page_info.end_cursor;
  }

  return null;
}

export async function findWhopMembership(normalizedEmail) {
  return walkWhopMemberships((rows) =>
    rows.find((m) => normalizeEmail(m.user?.email) === normalizedEmail && ACCESS_STATUSES.has(m.status)),
  );
}

// Every access-granting membership Whop knows about, keyed by email.
//
// One walk instead of one per address: the audit compares a whole list of
// emails against Whop, and calling findWhopMembership per row would re-page the
// entire membership list for each one.
export async function fetchWhopMembershipsByEmail() {
  const byEmail = new Map();
  await walkWhopMemberships((rows) => {
    for (const m of rows) {
      const email = normalizeEmail(m.user?.email);
      if (!email || !ACCESS_STATUSES.has(m.status)) continue;
      // First one wins: the walk is newest-first, and a customer who rebought
      // should be judged on the membership that is live now.
      if (!byEmail.has(email)) byEmail.set(email, m);
    }
    return undefined; // never stop early — we want the whole list
  });
  return byEmail;
}

// Which of our plans a Whop membership was bought on, or null when the payload
// carries no plan we recognise.
export function membershipPlanKind(membership) {
  return planKindFromPlanId(membership?.plan?.id || membership?.plan_id || membership?.plan);
}

// The webhook's record is a SNAPSHOT taken at purchase and rewritten whenever a
// payment lands — not a live status. Read it for the trial and one failure mode
// matters: if the conversion payment never produced a webhook, a subscriber who
// is now paying would sit at "trialing" for ever and lose the catalogue they
// are paying for. So the trial reading has to be fresh as well as present. Past
// the trial window plus a day's grace, a membership that is still valid can
// only be one that converted — Whop would have deactivated it otherwise, and a
// deactivation clears the record outright.
function recordAccessLevel(record) {
  if (TRIAL_DAYS <= 0 || record?.status !== "trialing") return "full";
  const started = Date.parse(record.grantedAt || "");
  if (!Number.isFinite(started)) return "full";
  return (Date.now() - started) / 86400000 <= TRIAL_DAYS + 1 ? "trial" : "full";
}

// Gumroad, asked directly. The sale notification (api/gumroad-webhook.js) is
// the fast path, but it depends on a Ping URL and a token typed by hand in two
// dashboards; when either is off, every buyer pays and is not let in. This
// reads Gumroad's list of live subscribers instead, so a buyer who enters the
// email they paid with is unlocked whatever happened to the notification.
//
// Needs GUMROAD_ACCESS_TOKEN (Gumroad → Settings → Advanced → Applications →
// create an application → "Generate access token"). Without it this finds no
// one and the site behaves as before.
//
// Product ids, not permalinks: the subscribers endpoint is keyed on the id.
export const GUMROAD_PRODUCT_IDS = {
  m1: process.env.GUMROAD_M1_PRODUCT_ID || "V5989XT_MusmMEJ6Lzk1nw==",
  m12: process.env.GUMROAD_M12_PRODUCT_ID || "b8mgW83lQy5Pi_Cr0PJG-g==",
  m3: process.env.GUMROAD_M3_PRODUCT_ID || "",
};
// "pending_cancellation" has asked to stop but has paid to the end of the
// period; "pending_failure" is a card being retried. Both are still owed the
// catalogue. "failed_payment", "cancelled" and an ended fixed period are not.
const GUMROAD_LIVE_STATUSES = new Set(["alive", "pending_cancellation", "pending_failure"]);
const GUMROAD_API = "https://api.gumroad.com/v2";

export async function findGumroadSubscriber(normalizedEmail, { fetchImpl = fetch } = {}) {
  const token = process.env.GUMROAD_ACCESS_TOKEN;
  if (!token || !normalizedEmail) return null;
  for (const [kind, productId] of Object.entries(GUMROAD_PRODUCT_IDS)) {
    if (!productId) continue;
    // The email filter narrows the answer to one buyer. The rows are still
    // matched by hand below, so an API that ignored the filter could only
    // cost a few more pages, never let the wrong person in.
    let pageKey = "";
    for (let page = 0; page < 10; page += 1) {
      const url = new URL(`${GUMROAD_API}/products/${encodeURIComponent(productId)}/subscribers`);
      url.searchParams.set("email", normalizedEmail);
      // Gumroad's documented way is the query parameter; the header is the
      // OAuth standard it also accepts. Both, so neither reading can miss.
      url.searchParams.set("access_token", token);
      if (pageKey) url.searchParams.set("page_key", pageKey);
      let data;
      try {
        const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${token}` } });
        data = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false) {
          console.error("Gumroad subscribers lookup refused:", res.status, data.message || "");
          break;
        }
      } catch (error) {
        console.error("Gumroad subscribers lookup failed:", error);
        break;
      }
      const match = (data.subscribers || []).find(
        (s) => normalizeEmail(s.user_email || s.email) === normalizedEmail && GUMROAD_LIVE_STATUSES.has(String(s.status || "alive")),
      );
      if (match) return { kind, id: match.id || null, status: match.status || "alive" };
      pageKey = data.next_page_key || "";
      if (!pageKey) break;
    }
  }
  return null;
}

// What a membership actually entitles someone to.
//
//   "full"  — the catalogue: a paid subscription, a lifetime, anything live
//             that is not a trial
//   "trial" — the showcase prompts and nothing else. Whop's trial grants the
//             whole plan, so this limit is ours to enforce: without it the free
//             days hand over all 200 prompts and leave nothing to convert to
//   "none"  — blocked, pack-only, or not a customer
//
// Deliberately asymmetric. "trial" comes back only when the membership is
// POSITIVELY known to be inside its trial window, and every doubt resolves to
// "full": shutting a paying customer out of the catalogue they bought is a far
// worse failure than a trial that runs a day long.
export async function customerAccessLevel(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return "none";

  // Before either source below, which is the whole point of a block: clearing
  // the access record alone is undone by the Whop fallback further down.
  if (await redisIsBlocked(normalizedEmail)) return "none";

  // Fast path: the grant written by the Whop webhook at purchase. Never deleted
  // here, so a Whop API hiccup can't lock out paying customers.
  const record = await redisGetAccessRecord(normalizedEmail);
  // A record may carry an end date (accessUntil): a Mollie subscription is
  // granted a month at a time, plus a few days' grace, and extended by each
  // payment. Past it, the record is spent and the sources below decide.
  const expired = record?.accessUntil && Date.now() > Date.parse(record.accessUntil);
  if (record && !expired) return recordAccessLevel(record);

  // A teammate on someone's agency licence shares that buyer's catalogue.
  if (await teamOwnerFor(normalizedEmail)) return "full";

  // Paddle, for a buyer whose notification has not landed (yet, or at all).
  const paddle = paddleGrantAllowed(normalizedEmail) ? await findPaddleSubscriber(normalizedEmail) : null;
  if (paddle) {
    try {
      await redisSetAccess(normalizedEmail, paddleAccessRecord(paddle, { source: "paddle_api" }));
      console.log("Access granted from the Paddle API (no notification):", normalizedEmail, paddle.kind);
    } catch (error) {
      console.error("Could not record the Paddle access:", error);
    }
    return "full";
  }

  // Next source: Gumroad's own list of live subscribers, for a buyer whose
  // sale notification never landed. Recorded on the way out so the next check
  // is the fast path above, and "My subscription" sees a Gumroad member.
  const gumroad = await findGumroadSubscriber(normalizedEmail);
  if (gumroad) {
    try {
      await redisSetAccess(normalizedEmail, {
        plan: `gumroad_${gumroad.kind}`,
        kind: gumroad.kind,
        type: "subscription",
        status: "active",
        membershipId: gumroad.id,
        provider: "gumroad",
        source: "gumroad_api",
        grantedAt: new Date().toISOString(),
      });
      console.log("Access granted from the Gumroad API (no sale notification):", normalizedEmail, gumroad.kind);
    } catch (error) {
      // The buyer is still let in: a failed write only costs the next check
      // another call to Gumroad.
      console.error("Could not record the Gumroad access:", error);
    }
    return "full";
  }

  try {
    const membership = await findWhopMembership(normalizedEmail);
    if (!membership) return "none";
    // A pack buys a few prompts, NOT the catalogue. Whop creates a membership
    // for it like any other purchase, so without this check the fallback below
    // handed the whole catalogue to a pack buyer.
    if (membershipPlanKind(membership) === "pack") return "none";
    // Straight from Whop, so the status is current and needs no grace window
    // the way the stored record does.
    if (TRIAL_DAYS > 0 && membership.status === "trialing") return "trial";
    // Every other membership passes, including one whose plan we cannot
    // identify: this path exists so a lifetime buyer is not locked out when the
    // webhook fails, and an unfamiliar payload must not cost them their access.
    return "full";
  } catch (error) {
    console.error("Whop access check failed:", error);
    return "none";
  }
}

// Full access, which is what every caller but the prompt endpoint means by
// "has access". A trial is deliberately NOT access here: it unlocks four files,
// not the catalogue, and those travel as owned prompts instead.
export async function customerHasWhopAccess(email) {
  return (await customerAccessLevel(email)) === "full";
}

// Grants a pack's credits straight from the Whop API, for when the webhook
// never landed — misconfigured, rejected, or simply late. Without this a paying
// customer sits on "access is activating" with nothing anyone can do.
//
// Idempotent on the membership id rather than the email: SET NX means the first
// caller wins, so two tabs, or a webhook arriving mid-check, cannot both pay out.
export async function syncPackCreditsFromWhop(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !whopConfigured()) return 0;
  // Same reasoning as customerHasWhopAccess: this reads Whop directly, so
  // without the check a blocked email would be handed credits from there.
  if (await redisIsBlocked(normalizedEmail)) return 0;

  let membership = null;
  try {
    membership = await findWhopMembership(normalizedEmail);
  } catch (error) {
    console.error("Whop pack lookup failed:", error);
    return 0;
  }
  if (!membership || membershipPlanKind(membership) !== "pack") return 0;

  const membershipId = String(membership.id || "");
  if (!membershipId) return 0;

  // Deliberately conservative. The webhook identifies a purchase by the id in
  // its own payload, which is not necessarily the membership id the API returns,
  // so the two paths cannot share one guard key. Anything this buyer already has
  // — an unspent credit, a prompt already claimed — means a payout already
  // happened and this must keep its hands off. Paying out twice for one sale is
  // worse than a rare case that needs a human.
  const [credits, owned] = await Promise.all([
    redisGetPromptCredits(normalizedEmail),
    redisGetOwnedPrompts(normalizedEmail),
  ]);
  if (credits > 0 || owned.length > 0) return 0;

  try {
    const redis = Redis.fromEnv();
    // SET NX: the first caller wins, so two tabs cannot both pay out.
    const claimed = await redis.set(`packsync:${membershipId}`, new Date().toISOString(), { nx: true });
    if (!claimed) return 0;
    await redisAddPromptCredit(normalizedEmail, PROMPT_PACK_SIZE);
    console.log("Pack credited from the Whop API (webhook did not land):", normalizedEmail, membershipId);
    return PROMPT_PACK_SIZE;
  } catch (error) {
    console.error("Pack credit grant failed:", error);
    return 0;
  }
}

// Returns the membership backing an email, for the "My subscription" page.
export async function getMembershipInfo(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return { found: false, active: false };

  // A Gumroad buyer is answered from the record alone. Asking Whop first would
  // find nothing, and the fallback below would then hand them Whop's portal.
  const stored = await redisGetAccessRecord(normalizedEmail);
  if (stored?.provider === "gumroad") {
    return { found: true, active: true, type: stored.type || "unknown", kind: stored.kind || null, status: "active", plan: "Movento", provider: "gumroad", manageUrl: GUMROAD_MANAGE_URL, source: "redis" };
  }
  // Mollie: lifetime from the record; the month with its next charge (or the
  // date access ends, once cancelled) read from the subscription.
  if (stored?.provider === "mollie") {
    if (stored.type === "lifetime") {
      return { found: true, active: true, type: "lifetime", kind: "lifetime", status: "completed", plan: "Movento", provider: "mollie", source: "redis" };
    }
    const base = { found: true, active: true, type: "subscription", kind: stored.kind || "m1", status: "active", plan: "Movento", provider: "mollie", cancelAtPeriodEnd: Boolean(stored.cancelScheduled), renewalDate: stored.accessUntil || null, source: "redis" };
    if (stored.cancelScheduled || !stored.subscriptionId || !stored.customerId || !mollieReady()) return base;
    try {
      const sub = await mollieApi(`/customers/${encodeURIComponent(stored.customerId)}/subscriptions/${encodeURIComponent(stored.subscriptionId)}`);
      const ended = sub.status === "canceled" || sub.status === "completed";
      return { ...base, status: sub.status === "suspended" ? "past_due" : "active", cancelAtPeriodEnd: ended, renewalDate: ended ? stored.accessUntil || null : sub.nextPaymentDate || stored.accessUntil || null, source: "mollie" };
    } catch (error) {
      console.error("Mollie subscription lookup failed:", error);
      return base;
    }
  }
  // Paddle: the live subscription when it can be read, for the renewal date
  // and a cancellation already scheduled; the record alone otherwise.
  if (stored?.provider === "paddle") {
    if (stored.type === "lifetime") {
      return { found: true, active: true, type: "lifetime", kind: "lifetime", status: "completed", plan: "Movento", provider: "paddle", source: "redis" };
    }
    const base = { found: true, active: true, type: "subscription", kind: stored.kind || null, status: "active", plan: "Movento", provider: "paddle", source: "redis" };
    if (!stored.membershipId || !process.env.PADDLE_API_KEY) return base;
    try {
      const { data } = await paddleApi(`/subscriptions/${encodeURIComponent(stored.membershipId)}`);
      const sub = paddleSubscriptionSummary(data);
      return { ...base, kind: sub.kind || base.kind, status: sub.status || "active", cancelAtPeriodEnd: sub.cancelAtPeriodEnd, renewalDate: sub.renewalDate, source: "paddle" };
    } catch (error) {
      console.error("Paddle subscription lookup failed:", error);
      return base;
    }
  }

  let membership = null;
  try {
    membership = await findWhopMembership(normalizedEmail);
  } catch (error) {
    console.error("Whop membership lookup failed:", error);
  }

  if (!membership) {
    // Redis still knows about the purchase even if the API lookup failed. The
    // webhook records the plan type at purchase, so a lifetime buyer keeps their
    // bonus ebook here instead of falling through as "unknown".
    const record = await redisGetAccessRecord(normalizedEmail);
    if (record) {
      return { found: true, active: true, type: record.type || "unknown", kind: record.kind || null, plan: "Movento", portalUrl: WHOP_PORTAL_URL, source: "redis" };
    }
    return { found: false, active: false };
  }

  const isLifetime = membership.status === "completed" || !membership.renewal_period_end;
  // Fall back to the webhook record when the API response carries no plan id —
  // "kind" is what tells a monthly trial from a yearly subscription.
  const record = await redisGetAccessRecord(normalizedEmail);
  return {
    found: true,
    active: true,
    type: isLifetime ? "lifetime" : "subscription",
    kind: mergeKind(record?.kind, planKindFromPlanId(membership.plan?.id || membership.plan_id)),
    status: membership.status,
    plan: membership.product?.title || "Movento",
    cancelAtPeriodEnd: Boolean(membership.cancel_at_period_end) || membership.status === "canceling",
    renewalDate: membership.renewal_period_end || null,
    portalUrl: WHOP_PORTAL_URL,
    source: "whop",
  };
}

// Cancels the subscription behind an email at the end of the current period
// (Whop's default). Lifetime purchases have nothing to cancel. Returns a small
// result object the API route maps to an HTTP response.
export async function cancelWhopMembership(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return { ok: false, reason: "no_email" };
  if (!whopConfigured()) return { ok: false, reason: "not_configured" };

  let membership;
  try {
    membership = await findWhopMembership(normalizedEmail);
  } catch (error) {
    console.error("Whop membership lookup failed (cancel):", error);
    return { ok: false, reason: "lookup_failed" };
  }
  if (!membership) return { ok: false, reason: "not_found" };

  const isLifetime = membership.status === "completed" || !membership.renewal_period_end;
  if (isLifetime) return { ok: false, reason: "lifetime" };

  const renewalDate = membership.renewal_period_end || null;
  if (membership.cancel_at_period_end || membership.status === "canceling") {
    return { ok: true, alreadyCanceled: true, renewalDate };
  }

  try {
    const response = await fetch(`${WHOP_API}/memberships/${membership.id}/cancel`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHOP_API_KEY}`,
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) {
      console.error(`Whop cancel failed ${response.status}: ${await response.text()}`);
      return { ok: false, reason: "cancel_failed" };
    }
  } catch (error) {
    console.error("Whop cancel request error:", error);
    return { ok: false, reason: "cancel_failed" };
  }

  return { ok: true, renewalDate };
}

// Shared by every admin-only endpoint (/api/leads, /api/admin-lookup): fails
// closed when ADMIN_TOKEN is not configured, rather than letting everyone in.
export function isAdminAuthorized(req) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return false;

  const header = String(req.headers?.authorization || "");
  const provided = header.startsWith("Bearer ") ? header.slice(7) : String(req.query?.token || "");
  if (!provided) return false;

  // Same length before comparing: timingSafeEqual throws on a length mismatch,
  // and the lengths themselves are not worth leaking.
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function methodNotAllowed(res, allowed = "POST") {
  res.setHeader("Allow", allowed);
  return res.status(405).json({ error: "Méthode non autorisée.", errorEn: "Method not allowed." });
}

// ---------------------------------------------------------------------------
// Payment audit.
//
// Answers "who actually paid" by comparing what our Redis says with what Whop
// says. The two can disagree in both directions and each disagreement means
// something different:
//
//   paid        — a live membership on a plan we sell. Real money.
//   trial       — a membership that has not been billed yet. Access is
//                 legitimate; the payment has simply not happened.
//   past_due    — paid before, the renewal is failing now.
//   canceling   — paid, running out at the end of the period.
//   unpaid      — access on our side with NO membership behind it. Either the
//                 membership was removed on Whop and our record outlived it,
//                 or the record was never backed by a purchase at all. This is
//                 the one worth looking at by hand.
//   blocked     — reported first, since the block overrides everything else.
//
// A row can be "unpaid" for an innocent reason (a comp, a refund already
// handled) — this classifies, it does not accuse.
// ---------------------------------------------------------------------------
export function classifyPayment(row, membership) {
  if (row.blocked) return "blocked";
  if (!membership) return "unpaid";

  const kind = membershipPlanKind(membership);
  if (membership.status === "trialing") return "trial";
  if (membership.status === "past_due") return "past_due";
  if (membership.status === "canceling") return "canceling";
  if (kind === "pack") return "paid_pack";
  return "paid";
}

// The access list, each row marked with what Whop says about the payment.
// Falls back to the plain list — every row marked "unknown" — when no Whop API
// key is configured, so the caller never mistakes "could not check" for "did
// not pay".
export async function auditAccessPayments(cap = 1000) {
  const rows = await redisListAllAccess(cap);

  if (!whopConfigured()) {
    return { rows: rows.map((r) => ({ ...r, payment: "unknown" })), checked: false, error: null };
  }

  let byEmail;
  try {
    byEmail = await fetchWhopMembershipsByEmail();
  } catch (error) {
    console.error("Whop payment audit failed:", error);
    return { rows: rows.map((r) => ({ ...r, payment: "unknown" })), checked: false, error: error.message };
  }

  const audited = rows.map((row) => {
    const membership = byEmail.get(row.email) || null;
    return {
      ...row,
      payment: classifyPayment(row, membership),
      whopStatus: membership?.status || null,
      whopPlanKind: membership ? membershipPlanKind(membership) : null,
      whopProduct: membership?.product?.title || null,
      renewalDate: membership?.renewal_period_end || null,
      // A subscription already set to stop still reads "active" on Whop until
      // the day it ends, so the status alone never shows churn coming.
      cancelAtPeriodEnd: Boolean(membership?.cancel_at_period_end) || membership?.status === "canceling",
    };
  });

  // Someone can be paying on Whop while having nothing on our side — a webhook
  // that never landed. They are not in `rows` at all, so they would be invisible
  // in an audit built only from our own records. That is the opposite failure
  // from an unpaid grant and just as worth seeing.
  const known = new Set(rows.map((r) => r.email));
  for (const [email, membership] of byEmail) {
    if (known.has(email)) continue;
    audited.push({
      email,
      fullAccess: false,
      plan: null,
      kind: null,
      type: null,
      grantedAt: null,
      credits: 0,
      owned: 0,
      blocked: false,
      missingRecord: true,
      payment: classifyPayment({ blocked: false }, membership),
      whopStatus: membership.status || null,
      whopPlanKind: membershipPlanKind(membership),
      whopProduct: membership.product?.title || null,
      renewalDate: membership.renewal_period_end || null,
      cancelAtPeriodEnd: Boolean(membership.cancel_at_period_end) || membership.status === "canceling",
    });
  }

  return { rows: audited, checked: true, error: null };
}
