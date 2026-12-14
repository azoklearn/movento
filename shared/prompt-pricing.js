// The prompt library: from 14 Dec 2026 lifetime (unlimited, paid once) is the
// only offer on sale. The year (79 €) and the month (39 €, MONTHLY_DAILY_COPIES
// prompts a day) are off sale; their subscribers keep renewing.
// Lifetime is a Christmas offer at 39 € until 25 December 2026 included, then
// 89 €: a real rise, announced on the page and never struck through (89 €
// was never charged, so it cannot be a reference price).
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-26T00:00:00+01:00");
export const PRICE_LIFETIME_CHRISTMAS = 39;
export const PRICE_LIFETIME_STANDARD = 89;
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
