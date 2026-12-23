// The pricing page on phones: the page as it is, or the engraved card and its
// prints first.
//   A: the page as it is.
//   B: the first screen is the card (src/PricingCard.jsx). Same offers, same
//      prices, same page under it.
// Every phone had B from 22 to 23 December 2026, then the owner put the page
// back as it was, to test the card later. While active is false nobody gets
// the card, nor is counted; ?carte=1 still shows it to whoever asks.
//
// To run the test: a new id (the counts of "carte1" are those two days'), the
// start and started dates, active: true. Each visitor is then drawn once, from
// the anonymous id their browser keeps (src/visitor.js), with the same function
// on the page and on the server. CARD_FOR_ALL: every phone is B, still counted.
export const CARD_TEST = { id: "carte1", active: false, start: Date.parse("2026-12-22T20:05:00+01:00"), started: "2026-12-22" };
export const CARD_FOR_ALL = false;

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
