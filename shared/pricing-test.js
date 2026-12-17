// A/B test of the pricing, from 17 Dec 2026.
//   A: the normal line-up (lifetime, and the month at PRICE_MONTHLY).
//   B: the month alone, at PRICING_B_MONTHLY; lifetime is not offered.
// Each visitor is drawn once, from the anonymous id their browser keeps
// (src/visitor.js), with the same function on the page and on the server: the
// checkout charges the price of the variant the id falls in, whatever the page
// sends, so nobody can pick the other variant's price. A browser without an id
// (storage blocked) is A on both sides.
// Turn the test off with active: false: everyone is A again. Change `id` to
// start a new test with fresh counts and a fresh draw.
// Stopped on 17 Dec 2026: the month alone (B) became the line-up for everyone.
export const PRICING_TEST = { id: "p1", active: false, started: "2026-12-17" };
export const PRICING_B_MONTHLY = 29.99;

export function pricingVariant(visitor) {
  const v = String(visitor || "");
  if (!PRICING_TEST.active || !/^[a-z0-9]{16,40}$/.test(v)) return "A";
  // FNV-1a, 32 bits: stable, and the same in every JS engine.
  let h = 2166136261;
  const s = `${PRICING_TEST.id}:${v}`;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % 2 ? "B" : "A";
}
