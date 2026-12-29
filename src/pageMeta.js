// The tab's title, the description, the canonical address and whether search
// engines may keep the page, for every path the app draws itself. The pages
// written as files at build time (scripts/seo-pages.mjs) carry their own and
// are listed here too, in both languages, so a visit in English reads right.
const MEMBER = "noindex";
const PAGES = {
  "/": { t: ["Movento — AI prompts for animated websites", "Movento — Prompts IA pour créer des sites web animés"] },
  "/prompts": { t: ["All the prompts — Movento", "Tous les prompts — Movento"] },
  "/pricing": { t: ["Pricing — Movento", "Tarifs — Movento"] },
  "/backgrounds": {
    t: ["Background videos for websites — Movento", "Vidéos de fond pour sites web — Movento"],
    d: ["Looping background videos taken from the Movento prompts, ready to drop into a website: 3D, abstract, products, landscapes.", "Des vidéos de fond en boucle tirées des prompts Movento, prêtes à mettre dans un site : 3D, abstrait, produits, paysages."],
  },
  "/vote": {
    t: ["Vote for the next prompt — Movento", "Vote pour le prochain prompt — Movento"],
    d: ["Each week you choose the site we release next: what kind, for which business, with what in it. With lifetime access, your vote counts double.", "Chaque semaine, tu choisis le site qu'on sort : quel type, pour quel commerce, avec quoi dedans. Avec l'accès à vie, ton vote compte double."],
  },
  "/tiktok": {
    t: ["Get paid to talk about Movento on TikTok", "Sois payé pour parler de Movento sur TikTok"],
    d: ["Film yourself, post on your own TikTok account and get paid €0.50 per 1,000 views. No audience needed to start.", "Filme-toi, poste sur ton propre compte TikTok et sois payé 0,50 € pour 1 000 vues. Pas besoin d'audience pour commencer."],
  },
  "/prompt-sur-mesure": {
    t: ["Your prompt, made to order — Movento", "Ton prompt de site web sur mesure — Movento"],
    d: ["A site that inspires you or your own brand: we write its prompt by hand, delivered within 48 hours, ready for Lovable, Cursor or Claude.", "Un site qui t'inspire ou ta propre marque : on écrit son prompt à la main, livré en 48 h, prêt pour Lovable, Cursor ou Claude."],
  },
  "/commencer": { t: ["Get started — Movento", "Commencer — Movento"], r: MEMBER },
  "/cgv": { t: ["Terms of sale — Movento", "Conditions générales de vente — Movento"], d: ["The terms of sale of Movento: plans, prices, access, cancellation, licence.", "Les conditions générales de vente de Movento : offres, prix, accès, résiliation, licence."] },
  "/remboursement": { t: ["Refund policy — Movento", "Remboursement — Movento"], d: ["Money back within 14 days, no reason needed: how to ask for it.", "Satisfait ou remboursé pendant 14 jours, sans justification : comment le demander."] },
  "/confidentialite": { t: ["Privacy policy — Movento", "Confidentialité — Movento"], d: ["What Movento collects, why, for how long, and your rights.", "Ce que Movento collecte, pourquoi, combien de temps, et tes droits."] },
  "/mentions-legales": { t: ["Legal notice — Movento", "Mentions légales — Movento"], d: ["Who publishes movento.dev, who hosts it, and how to reach us.", "Qui édite movento.dev, qui l'héberge, et comment nous joindre."] },
  "/account": { t: ["My account — Movento", "Mon compte — Movento"], r: MEMBER },
  "/subscription": { t: ["My subscription — Movento", "Mon abonnement — Movento"], r: MEMBER },
  "/choose": { t: ["Choose your prompts — Movento", "Choisis tes prompts — Movento"], r: MEMBER },
  "/upgrade": { t: ["Go lifetime — Movento", "Passer à vie — Movento"], r: MEMBER },
  "/paiement": { t: ["Payment — Movento", "Paiement — Movento"], r: MEMBER },
  "/success": { t: ["Your access — Movento", "Ton accès — Movento"], r: MEMBER },
  "/kit": { t: ["Freelance kit — Movento", "Kit freelance — Movento"], r: MEMBER },
  "/team": { t: ["Agency licence — Movento", "Licence agence — Movento"], r: MEMBER },
  "/leads": { t: ["We find your clients — Movento", "On trouve tes clients — Movento"], r: MEMBER },
  "/ai": { t: ["We adapt the prompt for you — Movento", "On adapte le prompt pour toi — Movento"], r: MEMBER },
  "/sur-mesure": { t: ["Made-to-order prompts — Movento", "Prompts sur mesure — Movento"], r: MEMBER },
  "/admin": { t: ["Admin — Movento", "Admin — Movento"], r: MEMBER },
  "/paddle-test": { t: ["Paddle — Movento", "Paddle — Movento"], r: MEMBER },
};

// A path the app knows how to draw. Anything else is a page that is not there.
export const isKnownPath = (path) => path in PAGES || path.startsWith("/prompt/") || path.startsWith("/free/");

const tag = (selector, make) => {
  let el = document.head.querySelector(selector);
  if (!el) { el = make(); document.head.append(el); }
  return el;
};
const meta = (name) => tag(`meta[name="${name}"]`, () => Object.assign(document.createElement("meta"), { name }));

export function applyPageMeta(path, lang, title) {
  const page = PAGES[path];
  const at = lang === "fr" ? 1 : 0;
  // A prompt or a free page keeps what its own file says.
  if (!page && isKnownPath(path)) { if (title) document.title = title; return; }
  document.title = title || page?.t[at] || (at ? "Page introuvable — Movento" : "Page not found — Movento");
  if (page?.d) meta("description").content = page.d[at];
  if (!page || page.r) meta("robots").content = "noindex";
  tag('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" })).href = `https://movento.dev${path}`;
}
