// The prompt library, from 17 Dec 2026: the month at 19,99 € (MONTHLY_DAILY_COPIES
// prompts a day), lifetime (unlimited, paid once) and the prompt packs
// (api/_shared.js MOLLIE_PACK_SIZES). The year is off sale; subscribers keep
// renewing at the price they took.
// Lifetime is a Christmas offer at 99 € until 25 December 2026 included, then
// 189 €: a real rise, announced on the page (lifetimePriceRises).
export const LIFETIME_ON_SALE = true;
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-26T00:00:00+01:00");
export const PRICE_LIFETIME_CHRISTMAS = 99;
export const PRICE_LIFETIME_STANDARD = 189;
export const PRICE_MONTHLY = 19.99;
export const PRICE_YEARLY = 149.99;
// The prompt packs, paid once: the same figures on the card (src/App.jsx
// PROMPT_PACKS) and at the checkout (api/_shared.js MOLLIE_PRICES), so the price
// shown is the price charged. Well under lifetime: 10 prompts cost less than
// the whole library.
export const PACK_PRICES = { pack2: 29, pack5: 49, pack10: 69 };
export const MONTHLY_DAILY_COPIES = 3;
export const christmasPromoActive = (now = Date.now()) => now < CHRISTMAS_PROMO_END;
export const lifetimePriceRises = (now = Date.now()) => christmasPromoActive(now) && PRICE_LIFETIME_CHRISTMAS !== PRICE_LIFETIME_STANDARD;
export const lifetimePromptPrice = (now = Date.now()) => christmasPromoActive(now) ? PRICE_LIFETIME_CHRISTMAS : PRICE_LIFETIME_STANDARD;
// Historic prompt add-ons remain usable for their owners; new sales are retired.
export const PROMPT_ADDONS_ON_SALE = false;

// The two options sold after the prompts (UPSELL_ADDONS in api/_shared.js),
// taken together: one price for both, instead of 29 € + 39 €.
export const UPSELL_BUNDLE_PRICE = 45;
