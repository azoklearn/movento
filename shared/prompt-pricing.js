// The prompt library, from 17 Dec 2026: the month at 29,99 € and, through the
// Mensuel / Annuel switch on the pricing page, the year at 149,99 €, both with
// MONTHLY_DAILY_COPIES prompts a day. Lifetime is off sale (LIFETIME_ON_SALE):
// its owners keep their access. Subscribers keep renewing at the price they
// took.
// While lifetime was sold it was a Christmas offer until 25 December 2026, then
// PRICE_LIFETIME_STANDARD; the constants stay for the day it comes back.
export const LIFETIME_ON_SALE = false;
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-26T00:00:00+01:00");
export const PRICE_LIFETIME_CHRISTMAS = 99;
export const PRICE_LIFETIME_STANDARD = 189;
export const PRICE_MONTHLY = 29.99;
export const PRICE_YEARLY = 149.99;
export const MONTHLY_DAILY_COPIES = 3;
export const christmasPromoActive = (now = Date.now()) => now < CHRISTMAS_PROMO_END;
export const lifetimePriceRises = (now = Date.now()) => christmasPromoActive(now) && PRICE_LIFETIME_CHRISTMAS !== PRICE_LIFETIME_STANDARD;
export const lifetimePromptPrice = (now = Date.now()) => christmasPromoActive(now) ? PRICE_LIFETIME_CHRISTMAS : PRICE_LIFETIME_STANDARD;
// Historic prompt add-ons remain usable for their owners; new sales are retired.
export const PROMPT_ADDONS_ON_SALE = false;

// The two options sold after the prompts (UPSELL_ADDONS in api/_shared.js),
// taken together: one price for both, instead of 29 € + 39 €.
export const UPSELL_BUNDLE_PRICE = 45;
