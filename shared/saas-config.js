// The Movento studio: find businesses without a website, build their site,
// sell it. Shared by the pages (src/saas) and the functions (api), so a plan,
// a quota or a trade is defined once.

// Monthly plans. `sites` = sites created per month, `searches` = new business
// searches per month, `hosted` = sites online at the same time, `assistant` =
// messages to the AI assistant that edits a site, per month. Prices are
// what Mollie charges (api/_saas-billing.js reads them from here).
export const SAAS_PLANS = {
  // Free: sign up, explore, keep prospects, and create one site a month to
  // see it made. That site is view-only: editing, publishing, a domain and a
  // working public link need a paid plan (see siteReadOnly below).
  free: { id: "free", name: "Gratuit", price: 0, sites: 1, searches: 2, hosted: 0, assistant: 0, domains: false, priority: false },
  starter: { id: "starter", name: "Starter", price: 27.99, sites: 35, searches: 12, hosted: 30, assistant: 100, domains: false, priority: false, pitch: "Pour générer tes premiers revenus" },
  pro: { id: "pro", name: "Pro", price: 41.99, sites: 85, searches: 20, hosted: 100, assistant: 300, domains: true, priority: false, pitch: "Pour développer tes revenus", featured: true },
  agence: { id: "agence", name: "Agence", price: 69.99, sites: 140, searches: 40, hosted: 250, assistant: 800, domains: true, priority: true, pitch: "Pour multiplier tes opportunités" },
};
export const PAID_PLANS = ["starter", "pro", "agence"];

// The prices went up by 40 % on PRICE_RISE.at; `before` is what they were.
// A running subscription keeps the amount it was taken at (Mollie charges the
// subscription's own amount), so this only changes new purchases.
export const PRICE_RISE = { at: "2026-12-04T13:00:00Z", before: { starter: 19.99, pro: 29.99, agence: 49.99 } };
const REFERENCE_DAYS = 30;
// The price a reduction may be shown against (struck through): the lowest
// price charged for that plan over the last 30 days (art. L112-1-1 of the
// Code de la consommation). For 30 days after the rise, that is the old one.
export function referencePrice(plan, now = Date.now()) {
  const id = plan?.id || plan;
  const current = SAAS_PLANS[id]?.price || 0;
  const before = PRICE_RISE.before[id];
  const t = typeof now === "number" ? now : new Date(now).getTime();
  if (before === undefined || !(t < Date.parse(PRICE_RISE.at) + REFERENCE_DAYS * 864e5)) return current;
  return Math.min(current, before);
}

// Founding members: the people who already hold the prompt library (any paid
// access) pay FOUNDER_DISCOUNT % less for a studio plan, first payment and
// every renewal, for as long as that subscription runs. The server alone
// decides who is one (api/_saas-billing.js, isFoundingMember); the pages only
// show what `me.founder` says. The discount is taken off the reference price
// (see referencePrice: the struck price must be the lowest of the last 30
// days), so until 30 days after the rise founders still pay 15,99 €,
// 23,99 €, 39,99 €, then 22,39 €, 33,59 €, 55,99 €. A founder's subscription
// keeps the price it was taken at.
export const FOUNDER_DISCOUNT = 20;
export const discountedPrice = (price, percent) => Math.round((Math.round(Number(price) * 100) * (100 - Number(percent))) / 100) / 100;
export const founderPrice = (plan, now) => discountedPrice(referencePrice(plan, now), FOUNDER_DISCOUNT);
export const FOUNDER_BADGE = `−${FOUNDER_DISCOUNT} % membre fondateur`;
// A site whose owner is on this plan can be seen but not changed: no editing
// (form or assistant), no regeneration, no publication, no domain, and its
// /s/<slug> link shows a neutral page until it is published.
export const siteReadOnly = (plan) => !plan || plan.id === "free";
export const FREE_LOCKED_MESSAGE = "Avec l'offre gratuite, tu vois le site créé. Pour le modifier et le mettre en ligne, passe à Starter.";
// The Mollie plan id of each paid plan (payment metadata.plan).
export const SAAS_MOLLIE_PLAN = { starter: "saas_starter", pro: "saas_pro", agence: "saas_agence" };
export const isSaasMolliePlan = (plan) => /^saas_(starter|pro|agence)$/.test(String(plan || ""));
export const saasPlanOfMollie = (plan) => (isSaasMolliePlan(plan) ? String(plan).slice(5) : null);

// The templates, one file each in shared/templates/<id>.js exporting
// { id, name, render(site) } where render returns a complete HTML document.
export const SAAS_TEMPLATES = [
  { id: "restaurant", name: "Braise", trades: ["restaurant", "fastfood", "caterer"] },
  { id: "cafe", name: "Mousse", trades: ["cafe", "bakery", "food"] },
  { id: "barber", name: "Lame", trades: ["hairdresser"] },
  { id: "beauty", name: "Nacre", trades: ["beauty"] },
  { id: "florist", name: "Pétale", trades: ["florist"] },
  { id: "artisan", name: "Établi", trades: ["trades"] },
  { id: "garage", name: "Piston", trades: ["garage", "driving"] },
  { id: "hotel", name: "Seuil", trades: ["hotel"] },
  { id: "health", name: "Soin", trades: ["health", "optician"] },
  { id: "fitness", name: "Élan", trades: ["fitness"] },
  { id: "office", name: "Cachet", trades: ["legal", "realestate"] },
  { id: "boutique", name: "Vitrine", trades: ["fashion", "photo"] },
];
export const templateForTrade = (tradeId) => (SAAS_TEMPLATES.find((t) => t.trades.includes(tradeId)) || SAAS_TEMPLATES[0]).id;

// The trades a user can search (ids are LEAD_TRADES ids in api/_leads.js),
// each with the price range shown as "prix de vente estimé" on a business.
export const SAAS_TRADES = [
  { id: "restaurant", label: "Restaurant", price: [900, 2000] },
  { id: "fastfood", label: "Restauration rapide", price: [600, 1200] },
  { id: "cafe", label: "Café, bar", price: [700, 1500] },
  { id: "bakery", label: "Boulangerie, pâtisserie", price: [600, 1200] },
  { id: "food", label: "Commerce de bouche", price: [700, 1400] },
  { id: "caterer", label: "Traiteur", price: [800, 1800] },
  { id: "hairdresser", label: "Coiffeur, barbier", price: [600, 1400] },
  { id: "beauty", label: "Institut de beauté, spa", price: [700, 1500] },
  { id: "florist", label: "Fleuriste", price: [600, 1200] },
  { id: "fashion", label: "Boutique de mode", price: [900, 2500] },
  { id: "trades", label: "Artisan du bâtiment", price: [900, 1800] },
  { id: "garage", label: "Garage", price: [900, 1800] },
  { id: "hotel", label: "Hôtel, gîte", price: [1200, 3000] },
  { id: "fitness", label: "Salle de sport", price: [800, 1800] },
  { id: "health", label: "Santé", price: [700, 1500] },
  { id: "optician", label: "Opticien", price: [800, 1600] },
  { id: "realestate", label: "Agence immobilière", price: [1500, 3000] },
  { id: "legal", label: "Avocat, notaire, comptable", price: [1200, 2500] },
  { id: "photo", label: "Photographe", price: [700, 1500] },
  { id: "driving", label: "Auto-école", price: [700, 1400] },
];
export const tradeLabel = (id) => SAAS_TRADES.find((t) => t.id === id)?.label || id;
export const priceRange = (id) => SAAS_TRADES.find((t) => t.id === id)?.price || [700, 1500];

// Prospect pipeline stages, in order.
export const PROSPECT_STAGES = [
  { id: "new", label: "À contacter" },
  { id: "contacted", label: "Contacté" },
  { id: "interested", label: "Intéressé" },
  { id: "won", label: "Vendu" },
  { id: "lost", label: "Pas intéressé" },
];

// A site's data (stored in Redis as site:<id>, rendered by its template):
// {
//   id, slug, owner (email), template, trade, published (bool), createdAt, updatedAt,
//   domain ("" or the business's own domain, Pro and Agence),
//   leadId ("" or the OpenStreetMap id of the business it was made for),
//   data: {
//     name, tagline, about, city, address, phone, email, hours (free text, one line per day),
//     services: [{ title, text, price }], reviews: [{ author, text, rating }],
//     photos: [url], accent ("#rrggbb"), cta ("Réserver", "Appeler"…), mapUrl, social,
//     cuisine ("" or OpenStreetMap's cuisine value, e.g. "sushi", see shared/studio-photos.js)
//   }
// }
export const SITE_LIMITS = { name: 80, tagline: 140, about: 1200, service: 12, review: 8, photo: 8, text: 400, cuisine: 40 };
