// Dollars for visitors in the United States, euros for everyone else, from
// 22 December 2026. The figures are the same in both, but for those listed
// here: $49 for the 49 € pack. Prices are written in euros everywhere in the
// code; the page (src/App.jsx eur) and the checkout (api/_shared.js amountIn)
// turn them with this one function, so what is shown is what is charged.
const IN_DOLLARS = { 145: 149 };
export const priceIn = (euros, currency) => (currency === "USD" ? IN_DOLLARS[Number(euros)] ?? Number(euros) : Number(euros));

export const currencyAsked = (value) => (value === "USD" ? "USD" : "EUR");

// Read on the page from the device's time zone: known at once, with no request
// and no address looked up.
const US_ZONES = /^(US\/.+|Pacific\/Honolulu|America\/(New_York|Detroit|Chicago|Menominee|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Shiprock|Indianapolis|Fort_Wayne|Louisville|(Indiana|Kentucky|North_Dakota)\/.+))$/;
export const inUnitedStates = (timeZone) => US_ZONES.test(String(timeZone || ""));

// What a payment is worth in euros, for every total of the admin and the bot:
// itself, or for one in dollars what Mollie settles for it (settlementAmount),
// a part of it for a refund. Until Mollie says, an estimate.
const DOLLAR_ESTIMATE = 0.92;
export function inEuros(payment, ...part) {
  // Asked for a part that is not there (nothing refunded): zero, not the whole.
  const value = Number((part.length ? part[0] : payment?.amount)?.value) || 0;
  if ((payment?.amount?.currency || "EUR") === "EUR") return value;
  const whole = Number(payment.amount.value) || 0;
  const settled = payment.settlementAmount?.currency === "EUR" ? Number(payment.settlementAmount.value) : 0;
  return Math.round(value * (settled > 0 && whole > 0 ? settled / whole : DOLLAR_ESTIMATE) * 100) / 100;
}
