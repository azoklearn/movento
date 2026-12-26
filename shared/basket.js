// An order in figures, in the currency it is paid in: the plan, each option at
// its own price, what taking them together takes off, and the total, which is
// exactly their sum. The server charges it (api/_order.js); the payment page
// shows it before the server has answered (src/PaymentPage.jsx).
import { priceIn } from "./currency.js";
import { UPSELL_IDS, upsellTotal } from "./prompt-pricing.js";

const cents = (n) => Number(n.toFixed(2));

// `base`: the plan's price in euros; `ids`: the options taken; `priceOf(id)`:
// what one costs alone, in euros.
export function basket(base, ids, priceOf, currency) {
  const price = priceIn(base, currency);
  const lines = ids.map((id) => ({ id, price: priceIn(priceOf(id), currency) }));
  const together = priceIn(upsellTotal(ids, priceOf).total, currency);
  return { price, lines, off: cents(lines.reduce((sum, l) => sum + l.price, 0) - together), total: cents(price + together) };
}

// The same for every set of options, by their ids in order: { "": …, "ai": …,
// "ai,leads": … }.
export const setKey = (ids) => UPSELL_IDS.filter((id) => ids.includes(id)).join(",");
export function everyBasket(base, priceOf, currency) {
  const sets = {};
  for (let mask = 0; mask < 1 << UPSELL_IDS.length; mask++) {
    const ids = UPSELL_IDS.filter((_, i) => mask & (1 << i));
    const { off, total } = basket(base, ids, priceOf, currency);
    sets[setKey(ids)] = { off, total };
  }
  return sets;
}
