// Dollars for visitors in the United States, euros for everyone else: the same
// price, converted at the rate below and rounded to the dollar (to the cent for
// a figure that is not a round one). The rate is written here rather than read
// live, so a price does not move from one day to the next. Prices are in euros
// everywhere in the code; the page (src/App.jsx eur) and the checkout
// (api/_shared.js amountIn) turn them with this one function, so what is
// shown is what is charged. DOLLARS_ON = false puts everyone back in euros;
// what was sold in dollars keeps being counted and renewed as it was paid.
export const DOLLARS_ON = true;
export const EUR_USD = 1.069; // European Central Bank, 22 December 2026
export const priceIn = (euros, currency) => {
  const n = Number(euros);
  if (currency !== "USD") return n;
  return Number.isInteger(n) ? Math.round(n * EUR_USD) : Math.round(n * EUR_USD * 100) / 100;
};

export const currencyAsked = (value) => (DOLLARS_ON && value === "USD" ? "USD" : "EUR");

// Read on the page from the device's time zone: known at once, with no request
// and no address looked up.
const US_ZONES = /^(US\/.+|Pacific\/Honolulu|America\/(New_York|Detroit|Chicago|Menominee|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Shiprock|Indianapolis|Fort_Wayne|Louisville|(Indiana|Kentucky|North_Dakota)\/.+))$/;
export const inUnitedStates = (timeZone) => US_ZONES.test(String(timeZone || ""));

// What a payment is worth in euros, for every total of the admin and the bot:
// itself, or for one in dollars what Mollie settles for it (settlementAmount),
// a part of it for a refund. Until Mollie says, an estimate.
const DOLLAR_ESTIMATE = 0.98 / EUR_USD; // Mollie keeps 2 % to convert
export function inEuros(payment, ...part) {
  // Asked for a part that is not there (nothing refunded): zero, not the whole.
  const value = Number((part.length ? part[0] : payment?.amount)?.value) || 0;
  if ((payment?.amount?.currency || "EUR") === "EUR") return value;
  const whole = Number(payment.amount.value) || 0;
  const settled = payment.settlementAmount?.currency === "EUR" ? Number(payment.settlementAmount.value) : 0;
  return Math.round(value * (settled > 0 && whole > 0 ? settled / whole : DOLLAR_ESTIMATE) * 100) / 100;
}
