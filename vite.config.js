import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { LIFETIME_PROMO_END, PACK_PRICES, PRICE_MONTHLY, PRICE_YEARLY, holidaySale, lifetimePromptPrice, quarterPrice } from "./shared/prompt-pricing.js";

// The offers of index.html's structured data ("offers": []), written from the
// prices the site sells at, on the day it is built.
const untilThen = holidaySale() ? { priceValidUntil: new Date(LIFETIME_PROMO_END).toISOString().slice(0, 10) } : {};
const offers = () => [
  { name: "À vie", price: lifetimePromptPrice(), ...untilThen },
  { name: "3 mois", price: quarterPrice(), ...untilThen },
  { name: "Mensuel", price: PRICE_MONTHLY },
  ...(holidaySale() ? [] : [{ name: "Annuel", price: PRICE_YEARLY }]),
  { name: "Pack 2 prompts", price: PACK_PRICES.pack2 },
].map((offer) => ({ "@type": "Offer", ...offer, price: offer.price.toFixed(2), priceCurrency: "EUR", url: "https://movento.dev/pricing", availability: "https://schema.org/InStock" }));
const writtenOffers = { name: "movento-offers", transformIndexHtml: (html) => html.replace('"offers": []', () => `"offers": ${JSON.stringify(offers())}`) };

export default defineConfig({
  plugins: [react(), tailwindcss(), writtenOffers],
  // CHECKOUT_PROVIDER is read by the front end too (which processor's
  // checkout the buy buttons open). It is a public setting, not a secret, so
  // exposing it to the bundle is safe.
  envPrefix: ["VITE_", "CHECKOUT_PROVIDER"],
});
