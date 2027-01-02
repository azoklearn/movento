// The prompt library: lifetime (paid once), and one prompt sold on its own (SOLO).
// The month, the 3 months, the year and the prompt packs are off sale (OFF_SALE);
// every subscriber keeps renewing at the price they took.
// One price, held for a month from 2 January 2027: lifetime is 89 € for everyone,
// with no later price, no struck price and no reduction for whoever leaves. The
// page and the checkout both read it here.
export const LIFETIME_ON_SALE = true;
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-26T00:00:00+01:00");
export const PRICE_LIFETIME_CHRISTMAS = 89;
export const PRICE_LIFETIME_STANDARD = 89;
// The holiday offer ended 2 January 2027 at 02:00 Paris time; the price stayed.
export const LIFETIME_PROMO_END = Date.parse("2027-01-02T02:00:00+01:00");
export const holidaySale = (now = Date.now()) => LIFETIME_ON_SALE && now < LIFETIME_PROMO_END;
// Off sale: no card on the page (src/App.jsx) and no checkout (RETIRED_PLANS in
// api/_shared.js), both from here, so that what is taken out comes back on both
// at once. Whoever bought one keeps it, renewals included.
export const OFF_SALE = ["m1", "m3", "m12", "pack2", "pack5", "pack10"];
// The 3 months: its last price, for the figures in /admin. Those taken keep renewing, with fair use (MONTHLY_DAILY_COPIES).
export const PRICE_QUARTER = 99;
// What whoever leaves without paying is offered (the downsell, DOWNSELL in
// api/_shared.js): nothing off. At the price itself there is no reduction, so
// the server makes no offer, neither on the paywall nor on the way back from
// Mollie. The exit window gives a free prompt instead (src/App.jsx ExitOffer).
export const lifetimeDownsell = (now = Date.now()) => lifetimePromptPrice(now);
export const PRICE_MONTHLY_DOWNSELL = 24.99;
// An offer ends with the prices it was made on: what its button says is what is
// charged.
export const offerEnd = (end, now = Date.now()) => (holidaySale(now) ? Math.min(end, LIFETIME_PROMO_END) : end);
// The month: off sale since 2 January 2027. Its last price; those taken keep
// renewing, unlimited, the MCP included.
export const PRICE_MONTHLY = 29.99;
// The year, renewed every year, unlimited like lifetime. Its last price; the years
// taken before renew at their own price and terms.
export const PRICE_YEARLY = 179;
// The prompt packs, paid once: the same figures on the card (src/App.jsx
// PROMPT_PACKS) and at the checkout (api/_shared.js MOLLIE_PRICES), so the price
// shown is the price charged.
// The bigger the pack, the less a prompt costs. Their last prices.
export const PACK_PRICES = { pack2: 49, pack5: 99, pack10: 149 };
// One prompt sold on its own, paid once and kept for good: Ciao Energy, the one of
// the videos. `file` is what the payment opens (prompts/). The page (SoloOffer in
// src/App.jsx) and the checkout (api/_shared.js MOLLIE_PRICES) both read it here,
// so the price shown is the price charged.
export const SOLO = { plan: "solo", name: "Ciao Energy", file: "Ciao_Energy_3D_Can_Carousel.md", price: 19.99 };
// Prompt copies a day on the 3 months (FAIR_USE_KINDS in api/_shared.js). The
// month had the same limit until 29 December 2026; no month has one any more.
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
// (Paris time); on the 3 months it shares their own MONTHLY_DAILY_COPIES.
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

// With lifetime access, a prompt made to order can be asked for on /sur-mesure
// (api/_custom.js): its holder says what site they want, and within this many
// days sees the result there. Asking costs nothing; the prompt itself is opened
// by paying CUSTOM_ORDER_PRICE (api/_shared.js), or not at all. One request a
// month, or as soon as the last one is opened.
export const LIFETIME_PROMPT_DAYS = 7;
// On December 30 and 31, 2026 the site sold lifetime with that prompt included,
// one a month: those who bought it then keep it so, for good.
export const PROMPT_INCLUDED = { from: Date.parse("2026-12-30T00:00:00+01:00"), until: Date.parse("2027-01-01T00:00:00+01:00") };
/** Whether this access record (lifetime) was bought with a prompt a month. */
export const promptIncluded = (record) => {
  const at = Date.parse(record?.grantedAt || "");
  return at >= PROMPT_INCLUDED.from && at < PROMPT_INCLUDED.until;
};
