// The pricing page on phones: written as an A/B test, then given to every phone
// on 22 December 2026 at the owner's request, before the test began.
//   A: the page as it is.
//   B: the first screen is the engraved card and its prints
//      (src/PricingCard.jsx). Same offers, same prices, same page under it.
// Each visitor is drawn once, from the anonymous id their browser keeps
// (src/visitor.js), with the same function on the page and on the server.
// CARD_FOR_ALL: every phone is B, still counted (/admin, /abtest). Set it to
// false to run the test: each visitor is then drawn, from `start`. active:
// false puts the page back as it was for everyone.
export const CARD_TEST = { id: "carte1", active: true, start: Date.parse("2026-12-26T00:00:00+01:00"), started: "2026-12-26" };
export const CARD_FOR_ALL = true;

export const cardTestOn = (now = Date.now()) => CARD_TEST.active && (CARD_FOR_ALL || now >= CARD_TEST.start);

export function cardVariant(visitor) {
  const v = String(visitor || "");
  if (!/^[a-z0-9]{16,40}$/.test(v)) return "";
  if (CARD_FOR_ALL) return "B";
  // FNV-1a, 32 bits, then mixed: the low bit alone follows the last
  // characters too closely to be a fair draw.
  let h = 2166136261;
  const s = `${CARD_TEST.id}:${v}`;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) % 2 ? "B" : "A";
}
