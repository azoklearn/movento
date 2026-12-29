// The prompt library: lifetime (unlimited, paid once), the 3 months and the
// month (PRICE_MONTHLY), which hold the same things (3 prompt copies a day), the
// year (PRICE_YEARLY, unlimited) and the prompt packs (PACK_PRICES). Every
// subscriber keeps renewing at the price they took.
// Holiday offer, until 2 January 2027 at 02:00 Paris time (holidaySale): the
// prices of 22 to 25 December. Lifetime is 145 €, the 3 months 99 €, and the year,
// dearer than lifetime, is off sale. Then lifetime is 399 €, the 3 months 129 €,
// and the year is back. The page and the checkout read the same deadline and the
// same prices.
export const LIFETIME_ON_SALE = true;
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-26T00:00:00+01:00");
export const PRICE_LIFETIME_CHRISTMAS = 145;
export const PRICE_LIFETIME_STANDARD = 399;
// Holiday offer ends 2 January 2027 at 02:00 Paris time.
export const LIFETIME_PROMO_END = Date.parse("2027-01-02T02:00:00+01:00");
export const holidaySale = (now = Date.now()) => LIFETIME_ON_SALE && now < LIFETIME_PROMO_END;
// Off sale until then: no card on the page (src/App.jsx) and no checkout
// (RETIRED_PLANS in api/_shared.js), both from here, so that it comes back on
// both at once. Whoever bought one keeps it, renewals included.
export const offSaleNow = (plan, now = Date.now()) => plan === "m12" && holidaySale(now);
// The 3 months, renewed every 3 months, with fair use (3 prompt copies a day).
export const PRICE_QUARTER_CHRISTMAS = 99;
export const PRICE_QUARTER_STANDARD = 129;
export const quarterPrice = (now = Date.now()) => (holidaySale(now) ? PRICE_QUARTER_CHRISTMAS : PRICE_QUARTER_STANDARD);
// What whoever leaves without paying is offered (the downsell, DOWNSELL in
// api/_shared.js): lifetime at this price, and the 3 months at theirs, which is
// then the price of every renewal. The month and the year have no such offer.
export const lifetimeDownsell = (now = Date.now()) => (holidaySale(now) ? 135 : 149);
export const quarterDownsell = (now = Date.now()) => (holidaySale(now) ? 80 : 99);
// An offer ends with the prices it was made on: what its button says is what is
// charged.
export const offerEnd = (end, now = Date.now()) => (holidaySale(now) ? Math.min(end, LIFETIME_PROMO_END) : end);
// The month, renewed every month, with all that the 3 months hold: the same fair
// use, and the MCP. On sale from 29 December 2026, with no end date.
export const PRICE_MONTHLY = 39.99;
// The year, renewed every year, unlimited like lifetime. Sold again from
// 27 December 2026; the years taken before renew at their own price and terms.
export const PRICE_YEARLY = 179;
// The prompt packs, paid once: the same figures on the card (src/App.jsx
// PROMPT_PACKS) and at the checkout (api/_shared.js MOLLIE_PRICES), so the price
// shown is the price charged.
// The bigger the pack, the less a prompt costs. The 10 cost a little more than
// lifetime during the holiday offer, as they did from 22 to 25 December.
export const PACK_PRICES = { pack2: 49, pack5: 99, pack10: 149 };
export const MONTHLY_DAILY_COPIES = 3;
export const christmasPromoActive = (now = Date.now()) => now < CHRISTMAS_PROMO_END;
export const lifetimePriceRises = (now = Date.now()) => now < LIFETIME_PROMO_END && PRICE_LIFETIME_CHRISTMAS !== PRICE_LIFETIME_STANDARD;
export const lifetimePromptPrice = (now = Date.now()) => now < LIFETIME_PROMO_END ? PRICE_LIFETIME_CHRISTMAS : PRICE_LIFETIME_STANDARD;
// Historic prompt add-ons remain usable for their owners; new sales are retired.
export const PROMPT_ADDONS_ON_SALE = false;

// Movento MCP (api/mcp.js): the library inside Lovable, Claude, Cursor, Codex…
// It comes with these plans from 27 Dec 2026 (the month from 29 Dec), for those
// already on one as for new buyers. Only the month of the old Whop shop
// ("monthly") is without it, and can add it for MCP_PRICE, paid once.
// MCP_DAILY_PROMPTS: the different prompts a member can read through it in a day
// (Paris time); on the month and the 3 months it shares their own
// MONTHLY_DAILY_COPIES.
export const MCP_PLANS = ["lifetime", "m12", "m3", "m1", "yearly"];
export const MCP_PRICE = 49;
export const MCP_DAILY_PROMPTS = 30;

// The options sold after the prompts (UPSELL_ADDONS in api/_shared.js) and
// what they cost together: the AI and the clients, 45 € instead of 29 + 39;
// the three with the MCP, 70 € instead of 117. Never more than the three.
export const UPSELL_IDS = ["mcp", "ai", "leads"];
export const UPSELL_PAIR_PRICE = 45;
export const UPSELL_ALL_PRICE = 70;
export function upsellTotal(ids, priceOf) {
  const list = UPSELL_IDS.filter((id) => ids.includes(id));
  const separate = list.reduce((sum, id) => sum + Number(priceOf(id)), 0);
  const pair = list.length === 2 && !list.includes("mcp") ? UPSELL_PAIR_PRICE : separate;
  return { separate, total: Math.min(separate, pair, UPSELL_ALL_PRICE) };
}

// The Christmas email's offer: lifetime at 99 € for whoever follows the link
// in that email (/pricing?noel=<key>), until 25 December 2026 23:59 Paris
// time. Mollie hosted checkout takes no promo code, so the key rides in the
// link and the server charges the offer's price when the key matches. Only
// its SHA-256 is written here; the key itself is in the email.
export const EMAIL_PROMO = {
  sha256: "71dcd28aeb462157abb983c1b5ac8549e2411adcc4703b1524ffad8b215b5922",
  plan: "lifetime",
  price: 99,
  until: Date.parse("2026-12-26T00:00:00+01:00"),
};
export const emailPromoActive = (now = Date.now()) => now < EMAIL_PROMO.until;
