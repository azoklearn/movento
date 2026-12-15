// The prompt library, from 15 Dec 2026: the month at 49 € (MONTHLY_DAILY_COPIES
// prompts a day) and lifetime at 99 € (unlimited, paid once). The year (79 €)
// is off sale; its subscribers keep renewing. The welcome wheel (WHEEL_SLICES)
// takes up to 10 € off either for an email.
// Lifetime is a Christmas offer at 99 € until 25 December 2026 included, then
// 399 €: a real rise, announced on the page and never struck through (399 €
// was never charged, so it cannot be a reference price). With the two
// constants equal, nothing announces a rise (lifetimePriceRises is false).
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-26T00:00:00+01:00");
export const PRICE_LIFETIME_CHRISTMAS = 99;
export const PRICE_LIFETIME_STANDARD = 399;
export const PRICE_MONTHLY = 49;
export const PRICE_YEARLY = 79;
export const MONTHLY_DAILY_COPIES = 3;
// The welcome wheel (src/App.jsx EmailDealPopup, drawn on the server by
// api/collect-lead.js): each slice's share of the wheel IS its chance, so
// what the visitor sees is what the draw does. In clockwise order from the top.
export const WHEEL_SLICES = [
  { off: 10, share: 0.7 },
  { off: 1, share: 0.06 },
  { off: 1, share: 0.06 },
  { off: 1, share: 0.06 },
  { off: 1, share: 0.06 },
  { off: 1, share: 0.06 },
];
export const christmasPromoActive = (now = Date.now()) => now < CHRISTMAS_PROMO_END;
export const lifetimePriceRises = (now = Date.now()) => christmasPromoActive(now) && PRICE_LIFETIME_CHRISTMAS !== PRICE_LIFETIME_STANDARD;
export const lifetimePromptPrice = (now = Date.now()) => christmasPromoActive(now) ? PRICE_LIFETIME_CHRISTMAS : PRICE_LIFETIME_STANDARD;
// Historic prompt add-ons remain usable for their owners; new sales are retired.
export const PROMPT_ADDONS_ON_SALE = false;

// The two options sold after the prompts (UPSELL_ADDONS in api/_shared.js),
// taken together: one price for both, instead of 29 € + 39 €.
export const UPSELL_BUNDLE_PRICE = 45;
