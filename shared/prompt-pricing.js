// The prompt library, from 14 Dec 2026: the month at 39 € (MONTHLY_DAILY_COPIES
// prompts a day) and lifetime at 89 € (unlimited, paid once). The year (79 €)
// is off sale; its subscribers keep renewing.
// Lifetime has one price through and after Christmas: the two constants are
// equal, so nothing announces a rise (lifetimePriceRises is false). Set them
// apart to run a dated offer again; the higher one is announced, never struck.
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-26T00:00:00+01:00");
export const PRICE_LIFETIME_CHRISTMAS = 89;
export const PRICE_LIFETIME_STANDARD = 89;
export const PRICE_MONTHLY = 39;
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
