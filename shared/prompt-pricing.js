// The prompt library: lifetime 99 € (unlimited, paid once, the offer pushed),
// the year at 79 € (unlimited) and the month at 39 € with
// MONTHLY_DAILY_COPIES different prompts a day.
// The Christmas offer (39 € lifetime) ended on 7 December 2026.
export const CHRISTMAS_PROMO_END = Date.parse("2026-12-07T00:00:00+01:00");
export const PRICE_LIFETIME_STANDARD = 99;
export const PRICE_MONTHLY = 39;
export const PRICE_YEARLY = 79;
export const MONTHLY_DAILY_COPIES = 3;
export const christmasPromoActive = (now = Date.now()) => now < CHRISTMAS_PROMO_END;
export const lifetimePromptPrice = (now = Date.now()) => christmasPromoActive(now) ? 39 : PRICE_LIFETIME_STANDARD;
// Historic prompt add-ons remain usable for their owners; new sales are retired.
export const PROMPT_ADDONS_ON_SALE = false;
