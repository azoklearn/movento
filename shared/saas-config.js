// The Movento studio: find businesses without a website, build their site,
// sell it. Shared by the pages (src/saas) and the functions (api), so a plan,
// a quota or a trade is defined once.

// Monthly plans. `sites` = sites created per month, `searches` = new business
// searches per month, `hosted` = sites online at the same time, `assistant` =
// messages to the AI assistant that edits a site, per month. Prices are
// what Mollie charges (api/_saas-billing.js reads them from here).
//
// The Studio (from 9 December 2026, MotionSites-style): `sites` is the number
// of designs customised a month. Finding clients (`searches`) comes with Pro
// and Agence; export of the code with every paid plan.
export const SAAS_PLANS = {
  // Free: sign up, customise one design a month and see it made. That site is
  // view-only: editing, publishing, a domain and a working public link need a
  // paid plan (see siteReadOnly below). Two searches show what finding
  // clients looks like.
  free: { id: "free", name: "Gratuit", price: 0, sites: 1, searches: 2, resultsPerSearch: 3, hosted: 0, assistant: 0, domains: false, priority: false },
  starter: { id: "starter", name: "Starter", price: 25, sites: 5, searches: 0, hosted: 10, assistant: 100, domains: false, siteDelivery: true, priority: false, pitch: "Pour ton site, fait pour toi" },
  pro: { id: "pro", name: "Pro", price: 49, sites: 20, searches: 20, hosted: 40, assistant: 300, domains: true, siteDelivery: true, studioSubdomains: true, priority: false, clients: true, pitch: "Pour créer des sites et les vendre", featured: true },
  agence: { id: "agence", name: "Agence", price: 99, sites: 50, searches: 40, hosted: 120, assistant: 800, domains: true, siteDelivery: true, studioSubdomains: true, priority: true, clients: true, pitch: "Pour les agences et les gros volumes" },
};
// The plans as they were before the Studio: an account whose subscription
// was taken before (no `v2` on it) keeps these quotas, at the price it pays.
export const LEGACY_SAAS_PLANS = {
  starter: { id: "starter", name: "Starter", price: 27.99, sites: 35, searches: 12, hosted: 30, assistant: 100, domains: false, priority: false, pitch: "Pour générer tes premiers revenus" },
  pro: { id: "pro", name: "Pro", price: 41.99, sites: 85, searches: 20, hosted: 100, assistant: 300, domains: true, siteDelivery: true, studioSubdomains: true, priority: false, clients: true, pitch: "Pour développer tes revenus", featured: true },
  agence: { id: "agence", name: "Agence", price: 69.99, sites: 140, searches: 40, hosted: 250, assistant: 800, domains: true, siteDelivery: true, priority: true, clients: true, pitch: "Pour multiplier tes opportunités" },
};
export const PAID_PLANS = ["starter", "pro", "agence"];
// The Studio is no longer sold as a subscription (Dec 2026): Movento sells
// the prompts, then two options paid once. Accounts subscribed before keep
// their Studio, can change plan or cancel; nobody else can subscribe.
export const STUDIO_SUBSCRIPTIONS_OPEN = false;
export const STUDIO_SEO = { name: "Optimisation SEO", price: 19 };
export const STUDIO_LIBRARY_ADDON = { name: "Bibliothèque Movento", price: 29 };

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
// The permanent Studio offer: the first month of any new subscription or
// plan switch costs at most this amount. A founder pays their lower price
// instead when it is more favourable; renewals keep the normal or founder
// monthly price. The prompt library's separate promotions do not use this.
export const PROMO = { prices: { starter: 19, pro: 29, agence: 49 } };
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

// The site templates: the only pages a new site is made from. Each is a file
// templates/<id>.json (built by scripts/build-templates.mjs from the template's
// export) that shared/site-engine.js fills with a business.
//   name    its name in the studio
//   kind    the demonstration business it was designed for
//   trades  the trades (SAAS_TRADES ids) it is offered to
//   match   words in a business's name (or its cuisine) it was made for: it
//           is then the one picked, and is not picked for the others (it
//           can still be chosen by hand)
//   off     why it cannot be used yet (it is then never picked nor offered)
// A trade's templates without `match` are its defaults.
const tpl = (id, name, kind, trades, extra = {}) => ({ id, name, kind, trades, ...extra });
export const SAAS_TEMPLATES = [
  tpl("lucette", "Lucette", "Bistrot de famille", ["restaurant"]),
  tpl("fiamma", "Fiamma", "Pizzeria au feu de bois", ["restaurant"], { match: "pizz|trattoria|italien|napol|ristorante|osteria" }),
  tpl("bonne-mine", "Bonne Mine", "Coffee shop", ["cafe"]),
  tpl("brume", "Brume", "Marque de café", ["cafe"], { match: "torr[ée]f|br[ûu]lerie|roaster|cold brew" }),
  tpl("pellegrin", "Maison Pellegrin", "Épicerie fine", ["food"]),
  tpl("ardoise", "Ardoise", "Barbier", ["hairdresser"]),
  tpl("nacre", "Atelier Nacre", "Institut de beauté", ["beauty"]),
  tpl("sable", "Sable", "Spa", ["beauty"], { match: "\\bspa\\b|massage|hammam|bien[- ]?[êe]tre|thalasso|sauna" }),
  tpl("mimosa", "Mimosa", "Fleuriste", ["florist"]),
  tpl("oree", "Orée", "Horlogerie, bijouterie", ["jewelry"]),
  tpl("faure", "Atelier Faure", "Architecture intérieure", ["architect"]),
  tpl("laiton", "Laiton", "Plombier", ["plumber"]),
  tpl("lumen", "Lumen", "Électricien", ["electrician"]),
  tpl("noyer", "Noyer", "Menuisier", ["carpenter"]),
  tpl("chape", "Chape", "Rénovation intérieure", ["renovation"]),
  tpl("margelle", "Margelle", "Constructeur de piscines", ["pool"]),
  tpl("carbone", "Carbone", "Garage mécanique", ["garage"]),
  tpl("chevron", "Chevron", "Garage mécanique", ["garage"]),
  tpl("ferrand", "Ferrand", "Carrosserie et peinture", ["garage"], { match: "carross|peinture|d[ée]bossel" }),
  tpl("ambre", "Ambre", "Hôtel de charme", ["hotel"]),
  tpl("longere", "La Longère", "Maison d'hôtes", ["hotel"], { match: "g[îi]te|chambre|h[ôo]tes|long[èe]re|ferme|domaine|mas\\b|manoir|bastide" }),
  tpl("neve", "Névé", "Hôtel-chalet", ["hotel"], { match: "chalet|refuge|montagne|alpage|\\bski|neige|glacier" }),
  tpl("alba", "Cabinet Alba", "Kinésithérapie, ostéopathie", ["health"]),
  tpl("varin", "Varin & Associés", "Cabinet d'avocats", ["legal"]),
  tpl("delorme", "Delorme & Rives", "Office notarial", ["legal"], { match: "notai|notari|\\boffice\\b" }),
  tpl("sauge", "Studio Sauge", "Photographes", ["photo"]),
  tpl("planlarge", "Plan Large", "Production vidéo", ["photo"], { match: "vid[ée]o|film|prod|drone|motion|cin[ée]" }),
  // Not usable as they are: what they show cannot be made true for a real
  // business (see each reason). Fixed in the template, they come back by
  // removing `off`.
  tpl("nette", "Nette", "Ménage et nettoyage", [], { off: "Sa note Google, sa fondatrice et son simulateur de prix sont écrits dans son code." }),
  tpl("serac", "Sérac", "Vêtements techniques", [], { off: "Son panier, son compte à rebours et son inscription par email sont simulés." }),
  tpl("ose", "Osé", "Burgers, commande en ligne", [], { off: "Construit autrement que les autres (son contenu et sa commande en ligne sont dans son code)." }),
];
// The picture and the short film of a template (public/templates).
export const templatePreview = (id) => `/templates/${id}.jpg`;
export const templateFilm = (id) => `/templates/${id}.mp4`;
export const templateById = (id) => SAAS_TEMPLATES.find((t) => t.id === id) || null;
// The templates a site can be made from.
export const USABLE_TEMPLATES = SAAS_TEMPLATES.filter((t) => !t.off);
export const isUsableTemplate = (id) => USABLE_TEMPLATES.some((t) => t.id === id);
const plain = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const matches = (t, words) => Boolean(t.match) && new RegExp(plain(t.match), "i").test(words);
// The templates picked for a business of a trade: those its name calls for,
// else the trade's defaults. Several: a user's sites take them in turn.
export function templatesForTrade(tradeId, business = {}) {
  const trade = studioTrade(tradeId);
  const list = USABLE_TEMPLATES.filter((t) => t.trades.includes(trade?.id));
  const words = plain(`${business.name || ""} ${business.cuisine || ""}`);
  const named = list.filter((t) => matches(t, words));
  return named.length ? named : list.filter((t) => !t.match);
}
export const templateForTrade = (tradeId, business) => templatesForTrade(tradeId, business)[0]?.id || null;

// The trades a user can search and make a site for: the ones a template
// exists for. `price` is the range shown as "prix de vente estimé" on a
// business; `noun` goes into the outreach message ("en cherchant un
// restaurant à Lyon"); `tags` are the OpenStreetMap tags searched
// (api/_leads.js), kept to the businesses the trade's templates fit.
export const SAAS_TRADES = [
  { id: "restaurant", label: "Restaurant", price: [900, 2000], noun: "un restaurant", tags: [["amenity", "restaurant"]] },
  { id: "cafe", label: "Café, coffee shop, bar", price: [700, 1500], noun: "un café", tags: [["amenity", "cafe"], ["amenity", "bar"], ["amenity", "pub"]] },
  { id: "food", label: "Épicerie fine, cave, fromagerie", price: [700, 1400], noun: "une épicerie fine", tags: [["shop", "deli"], ["shop", "wine"], ["shop", "cheese"], ["shop", "chocolate"], ["shop", "tea"], ["shop", "coffee"]] },
  { id: "hairdresser", label: "Coiffeur, barbier", price: [600, 1400], noun: "un coiffeur", tags: [["shop", "hairdresser"]] },
  { id: "beauty", label: "Institut de beauté, spa", price: [700, 1500], noun: "un institut de beauté", tags: [["shop", "beauty"], ["shop", "massage"], ["leisure", "spa"]] },
  { id: "florist", label: "Fleuriste", price: [600, 1200], noun: "un fleuriste", tags: [["shop", "florist"]] },
  { id: "jewelry", label: "Bijouterie, horlogerie", price: [900, 2200], noun: "une bijouterie", tags: [["shop", "jewelry"], ["shop", "watches"], ["craft", "jeweller"], ["craft", "watchmaker"]] },
  { id: "architect", label: "Architecte, décorateur d'intérieur", price: [1200, 3000], noun: "un architecte", tags: [["office", "architect"], ["craft", "interior_decorator"], ["shop", "interior_decoration"]] },
  { id: "plumber", label: "Plombier, chauffagiste", price: [800, 1600], noun: "un plombier", tags: [["craft", "plumber"], ["craft", "hvac"]] },
  { id: "electrician", label: "Électricien", price: [800, 1600], noun: "un électricien", tags: [["craft", "electrician"]] },
  { id: "carpenter", label: "Menuisier, ébéniste", price: [900, 1800], noun: "un menuisier", tags: [["craft", "carpenter"], ["craft", "joiner"], ["craft", "cabinet_maker"]] },
  { id: "renovation", label: "Rénovation, peinture, carrelage", price: [900, 2000], noun: "une entreprise de rénovation", tags: [["craft", "builder"], ["craft", "painter"], ["craft", "tiler"], ["craft", "plasterer"], ["craft", "floorer"]] },
  { id: "pool", label: "Pisciniste", price: [1200, 3000], noun: "un pisciniste", tags: [["shop", "swimming_pool"], ["craft", "swimming_pool"]] },
  { id: "garage", label: "Garage, carrosserie", price: [900, 1800], noun: "un garage", tags: [["shop", "car_repair"], ["shop", "car"], ["shop", "motorcycle"]] },
  { id: "hotel", label: "Hôtel, gîte, chambres d'hôtes", price: [1200, 3000], noun: "un hébergement", tags: [["tourism", "hotel"], ["tourism", "guest_house"], ["tourism", "chalet"]] },
  { id: "health", label: "Kiné, ostéopathe", price: [700, 1500], noun: "un cabinet", tags: [["healthcare", "physiotherapist"], ["healthcare", "osteopath"]] },
  { id: "legal", label: "Avocat, notaire", price: [1200, 2500], noun: "un cabinet", tags: [["office", "lawyer"], ["office", "notary"]] },
  { id: "photo", label: "Photographe, vidéaste", price: [700, 1500], noun: "un photographe", tags: [["craft", "photographer"], ["shop", "photo"]] },
];
// Trades of before the templates: no longer offered, kept so that a prospect
// or a site made with one still reads right. `as` is the trade whose
// templates its sites are now made from, when one fits.
export const LEGACY_TRADES = [
  { id: "fastfood", label: "Restauration rapide", price: [600, 1200], as: "restaurant" },
  { id: "bakery", label: "Boulangerie, pâtisserie", price: [600, 1200], as: "cafe" },
  { id: "caterer", label: "Traiteur", price: [800, 1800], as: "restaurant" },
  { id: "trades", label: "Artisan du bâtiment", price: [900, 1800], as: "renovation" },
  { id: "fashion", label: "Boutique de mode", price: [900, 2500] },
  { id: "fitness", label: "Salle de sport", price: [800, 1800] },
  { id: "optician", label: "Opticien", price: [800, 1600] },
  { id: "realestate", label: "Agence immobilière", price: [1500, 3000] },
  { id: "driving", label: "Auto-école", price: [700, 1400] },
];
const anyTrade = (id) => SAAS_TRADES.find((t) => t.id === id) || LEGACY_TRADES.find((t) => t.id === id) || null;
// The trade a site is made as: itself, or the one a former trade stands for.
// Null when no template fits it.
export const studioTrade = (id) => { const t = anyTrade(id); return t ? SAAS_TRADES.find((x) => x.id === (t.as || t.id)) || null : null; };
export const tradeLabel = (id) => anyTrade(id)?.label || id;
export const priceRange = (id) => anyTrade(id)?.price || [700, 1500];
export const NO_TEMPLATE_MESSAGE = "Il n'y a pas encore de modèle pour ce métier. Choisis un métier de la liste pour créer un site.";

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
//   id, slug, owner (email), template (a SAAS_TEMPLATES id), trade, published (bool), createdAt, updatedAt,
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
