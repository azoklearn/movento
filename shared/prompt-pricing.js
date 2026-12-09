// The prompt library: lifetime (unlimited, paid once, the offer pushed), the
// year at 79 € (unlimited) and the month at 39 € with MONTHLY_DAILY_COPIES
// different prompts a day.
// Lifetime is a Christmas offer at 99 € until 25 December 2026 included, then
// 399 €: a real rise, announced on the page and never struck through (399 €
// was never charged, so it cannot be a reference price).
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-26T00:00:00+01:00");
export const PRICE_LIFETIME_CHRISTMAS = 99;
export const PRICE_LIFETIME_STANDARD = 399;
export const PRICE_MONTHLY = 39;
export const PRICE_YEARLY = 79;
export const MONTHLY_DAILY_COPIES = 3;
export const christmasPromoActive = (now = Date.now()) => now < CHRISTMAS_PROMO_END;
export const lifetimePromptPrice = (now = Date.now()) => christmasPromoActive(now) ? PRICE_LIFETIME_CHRISTMAS : PRICE_LIFETIME_STANDARD;
// Historic prompt add-ons remain usable for their owners; new sales are retired.
export const PROMPT_ADDONS_ON_SALE = false;

// The two options sold after the prompts (UPSELL_ADDONS in api/_shared.js),
// taken together: one price for both, instead of 29 € + 39 €.
export const UPSELL_BUNDLE_PRICE = 45;
