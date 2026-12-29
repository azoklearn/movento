// A/B test of the pricing, on 29 December 2026.
//   A: the line-up of shared/prompt-pricing.js (lifetime at 89 €, the month).
//   B: lifetime alone, at PRICING_B_LIFETIME; no month, and no offer to whoever
//      leaves (the downsell costs more than that).
// Each visitor is drawn once, from the anonymous id their browser keeps
// (src/visitor.js), with the same function on the page and on the server: the
// checkout charges the price of the variant the id falls in, whatever the page
// sends, so nobody can pick the other variant's price. A browser without an id
// (storage blocked) is A on both sides.
// Stopped on 29 December: everyone is A again, and its figures are kept. Change
// `id` and set active: true to start a new test with fresh counts and a fresh
// draw; it ends by itself at `until`, when lifetime goes up for everyone.
import { LIFETIME_PROMO_END, lifetimePromptPrice } from "./prompt-pricing.js";

export const PRICING_TEST = { id: "p2", active: false, started: "2026-12-29", until: LIFETIME_PROMO_END };
export const PRICING_B_LIFETIME = 39;
// The test before it, kept for its figures: the month alone at 29.99 € (B),
// for a few hours on 17 December.
export const PAST_PRICING_TEST = "p1";

export const pricingTestOn = (now = Date.now()) => PRICING_TEST.active && now < PRICING_TEST.until;

export function pricingVariant(visitor, now = Date.now()) {
  const v = String(visitor || "");
  if (!pricingTestOn(now) || !/^[a-z0-9]{16,40}$/.test(v)) return "A";
  // FNV-1a, 32 bits, then mixed (as shared/card-test.js): the low bit alone
  // follows the last characters too closely to be a fair draw.
  let h = 2166136261;
  const s = `${PRICING_TEST.id}:${v}`;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) % 2 ? "B" : "A";
}

// What lifetime costs this visitor, on the page and at the checkout.
export const lifetimePriceFor = (visitor, now = Date.now()) => (pricingVariant(visitor, now) === "B" ? PRICING_B_LIFETIME : lifetimePromptPrice(now));
