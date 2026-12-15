// The prompt library, from 15 Dec 2026: the month at 29 € and the year at 79 €
// (both MONTHLY_DAILY_COPIES prompts a day) and lifetime at 129 € (unlimited,
// paid once), the offer the page puts forward. Subscribers keep renewing at
// the price they took.
// Lifetime is a Christmas offer at 129 € until 25 December 2026 included, then
// 399 €: a real rise, announced on the page and never struck through (399 €
// was never charged, so it cannot be a reference price). With the two
// constants equal, nothing announces a rise (lifetimePriceRises is false).
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-26T00:00:00+01:00");
export const PRICE_LIFETIME_CHRISTMAS = 129;
export const PRICE_LIFETIME_STANDARD = 399;
export const PRICE_MONTHLY = 29;
export const PRICE_YEARLY = 79;
export const MONTHLY_DAILY_COPIES = 3;
export const christmasPromoActive = (now = Date.now()) => now < CHRISTMAS_PROMO_END;
export const lifetimePriceRises = (now = Date.now()) => christmasPromoActive(now) && PRICE_LIFETIME_CHRISTMAS !== PRICE_LIFETIME_STANDARD;
export const lifetimePromptPrice = (now = Date.now()) => christmasPromoActive(now) ? PRICE_LIFETIME_CHRISTMAS : PRICE_LIFETIME_STANDARD;
// Historic prompt add-ons remain usable for their owners; new sales are retired.
export const PROMPT_ADDONS_ON_SALE = false;

// The two options sold after the prompts (UPSELL_ADDONS in api/_shared.js),
// taken together: one price for both, instead of 29 € + 39 €.
export const UPSELL_BUNDLE_PRICE = 45;
