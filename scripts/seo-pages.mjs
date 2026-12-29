// Real pages for search engines, written into dist/ after `vite build`.
//
// The site is drawn by React in the browser, so the HTML every URL returns
// was the same empty shell: no text, one title, and a canonical pointing every
// page at the home page. Search engines saw a blank page and folded /prompts,
// /pricing and every /prompt/<slug> into "/".
//
// For each public page this writes dist/<path>/index.html: the built shell
// with that page's own title, description, canonical and a plain-HTML version
// of its content inside #root. React replaces that content as it starts, so
// visitors see the app as before; crawlers that do not run JavaScript, and
// the ones that do before they get to it, read the page itself. Vercel serves
// these files before the catch-all rewrite to /index.html (vercel.json).
//
// It also rewrites dist/sitemap.xml with every prompt page. Prompt texts are
// the product, so a prompt page carries its name, category and tags only.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { GUIDES, writeGuides } from "./seo-landings.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { STUDIO_PROMPT_CATALOG } from "../shared/studio-prompt-catalog.js";
import { CARD_TEST } from "../shared/card-test.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const SITE = "https://movento.dev";
const shell = readFileSync(join(dist, "index.html"), "utf8");
const added = JSON.parse(readFileSync(join(root, "src/prompt-added.json"), "utf8"));

// Same as slugify in src/App.jsx: the URL the gallery opens a prompt at.
const slugify = (value) => String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const esc = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const prompts = STUDIO_PROMPT_CATALOG
  .map((p) => ({ ...p, slug: slugify(p.title), at: Number(added[p.file]) || 0 }))
  .sort((a, b) => b.at - a.at);
const seen = new Set();
const unique = prompts.filter((p) => p.slug && !seen.has(p.slug) && seen.add(p.slug));

const COUNT = unique.length;
const nav = `<nav aria-label="Movento"><a href="/">Movento</a> · <a href="/prompts">Les prompts</a> · <a href="/pricing">Tarifs</a> · <a href="/mentions-legales">Mentions légales</a></nav>`;
const list = (items) => `<ul>${items.map((p) => `<li><a href="/prompt/${p.slug}">${esc(p.title)}</a> · ${esc(p.category)}</li>`).join("")}</ul>`;
const wrap = (inner) => `<div id="seo-static" style="max-width:860px;margin:0 auto;padding:96px 20px;color:#fafafa;background:#000;font-family:system-ui,sans-serif;line-height:1.6">${nav}${inner}<p>Movento · <a href="${SITE}/">movento.dev</a></p></div>`;

// What a shared link shows (X, LinkedIn, WhatsApp, iMessage…): in English,
// whatever the page's own language, with the Movento card unless the page
// has an image of its own (a prompt's still).
const SHARE_TITLE = "Movento — Premium AI prompts for animated websites";
const SHARE_DESC = "Copy a premium prompt, paste it into Lovable, Cursor or Claude, and get a complete animated website in minutes. No code needed.";
function page(path, { title, description, body, jsonLd, image, head = "", shareTitle = SHARE_TITLE, shareDesc = SHARE_DESC }) {
  const url = `${SITE}${path === "/" ? "/" : path}`;
  let html = shell
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(shareTitle)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(shareDesc)}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${esc(shareTitle)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${esc(shareDesc)}" />`)
    .replace('<div id="root"></div>', `<div id="root">${wrap(body)}</div>`);
  if (image) {
    html = html
      .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${SITE}${image}" />`)
      .replace(/<meta property="og:image:secure_url" content="[^"]*"\s*\/?>/, `<meta property="og:image:secure_url" content="${SITE}${image}" />`)
      .replace(/<meta property="og:image:type" content="[^"]*"\s*\/?>/, `<meta property="og:image:type" content="image/webp" />`)
      .replace(/<meta property="og:image:width" content="[^"]*"\s*\/?>/, `<meta property="og:image:width" content="720" />`)
      .replace(/<meta property="og:image:height" content="[^"]*"\s*\/?>\s*/, "")
      .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${SITE}${image}" />`);
  }
  if (head) html = html.replace("</head>", `${head}\n</head>`);
  if (jsonLd) html = html.replace("</head>", `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>\n</head>`);
  if (!html.includes(`<div id="root"><div id="seo-static"`)) throw new Error(`seo-pages: #root not filled for ${path}`);
  const file = path === "/" ? join(dist, "index.html") : join(dist, path.slice(1), "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const guideLinks = (lang) => `<h2>${lang === "fr" ? "Guides" : "Guides in English"}</h2><ul>${GUIDES.map((g) => `<li><a href="/${lang}/${g[lang].slug}">${esc(g[lang].h1)}</a></li>`).join("")}</ul>`;
const stillOf = (slug) => (existsSync(join(root, "public/seo-img", `${slug}.webp`)) ? `/seo-img/${slug}.webp` : null);
const crumbs = (items) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path}` })) });

page("/", {
  title: "Movento — Prompts IA pour créer des sites web animés",
  description: `Movento, la bibliothèque de ${COUNT} prompts IA pour créer des sites web animés sans coder : copie un prompt, colle-le dans Lovable, Cursor, Claude, v0 ou Bolt, et obtiens un site complet en quelques minutes.`,
  body: `<h1>Movento : prompts IA pour créer des sites web animés</h1>
<p>Movento (movento.dev) est une bibliothèque de ${COUNT} prompts IA prêts à copier pour créer un site internet sans coder. Chaque prompt décrit un site complet, animations comprises : films au défilement, 3D, carrousels, sites e-commerce, portfolios, landing pages. Tu le colles dans Lovable, Cursor, Claude, v0 ou Bolt et l'IA construit le site.</p>
<p>Sur les prompts les plus récents, tu peux ouvrir le site fini avant de copier le prompt.</p>
<h2>Les derniers prompts ajoutés</h2>${list(unique.slice(0, 60))}
<p><a href="/prompts">Voir les ${COUNT} prompts</a> · <a href="/pricing">Voir les tarifs</a></p>
${guideLinks("fr")}${guideLinks("en")}`,
});

page("/prompts", {
  title: `Les ${COUNT} prompts IA pour sites web — Movento`,
  description: `Tous les prompts Movento : ${COUNT} prompts IA pour créer des sites web animés (landing pages, e-commerce, portfolios, SaaS) avec Lovable, Cursor ou Claude.`,
  body: `<h1>Tous les prompts Movento</h1><p>${COUNT} prompts IA pour créer des sites web animés, du plus récent au plus ancien.</p>${guideLinks("fr")}${guideLinks("en")}${list(unique)}`,
  jsonLd: crumbs([["Movento", "/"], ["Prompts", "/prompts"]]),
});

// What a phone sees first on /pricing (src/PricingCard.jsx) is in a file of its
// own: asked for along with the app rather than once the app has run.
// Only while phones get it (shared/card-test.js).
const cardFiles = !CARD_TEST.active ? [] : readdirSync(join(dist, "assets")).filter((f) => /^PricingCard-.*\.(js|css)$/.test(f));
page("/pricing", {
  head: cardFiles.map((f) => `<link rel="${f.endsWith(".js") ? "modulepreload" : 'preload" as="style'}" href="/assets/${f}" media="(max-width: 767px)" crossorigin />`).join("\n"),
  title: "Tarifs — Movento",
  description: "Les tarifs de Movento : l'accès à vie à tous les prompts IA, payé une fois, ou un abonnement au mois sans limite de prompts.",
  body: `<h1>Tarifs Movento</h1><p>L'accès à vie donne tous les prompts Movento et tous ceux à venir, payé une fois, sans abonnement, et un prompt sur mesure par mois pour le site de ton choix. Tu peux aussi t'abonner au mois, sans limite de prompts, et arrêter quand tu veux.</p><p><a href="/prompts">Voir les prompts</a></p>`,
  jsonLd: crumbs([["Movento", "/"], ["Tarifs", "/pricing"]]),
});

// The other public pages, with what they are about in plain HTML. Their titles
// are the ones the app sets (src/pageMeta.js).
const clips = JSON.parse(readFileSync(join(root, "src/backgrounds.json"), "utf8")).length;
const PLAIN = [
  ["/backgrounds", "Vidéos de fond pour sites web — Movento", "Des vidéos de fond en boucle tirées des prompts Movento, prêtes à mettre dans un site : 3D, abstrait, produits, paysages.", "Vidéos de fond pour sites web", `Plus de ${Math.floor(clips / 10) * 10} vidéos de fond en boucle, tirées des prompts Movento. Copie le lien d'une vidéo et mets-la dans ton propre site.`],
  ["/vote", "Vote pour le prochain prompt — Movento", "Chaque semaine, tu choisis le site qu'on sort : quel type, pour quel commerce, avec quoi dedans. Un vote par personne.", "Choisis le prochain prompt", "Chaque semaine, les visiteurs de Movento votent pour le site dont le prompt sort ensuite : le type de site, le commerce et ce qu'il y a dedans. Une voix par personne."],
  ["/tiktok", "Sois payé pour parler de Movento sur TikTok", "Filme-toi, poste sur ton propre compte TikTok et sois payé 0,50 € pour 1 000 vues. Pas besoin d'audience pour commencer.", "Sois payé pour parler de Movento sur TikTok", "Tu te filmes face caméra, tu postes sur ton propre compte, et tu es payé 0,50 € pour 1 000 vues."],
  ["/prompt-sur-mesure", "Ton prompt de site web sur mesure — Movento", "Un site qui t'inspire ou ta propre marque : on écrit son prompt à la main, livré en 48 h, prêt pour Lovable, Cursor ou Claude.", "Ton prompt, fait pour ton site", "Un site qui t'inspire, ou ton propre site avec ton logo et ta marque : on écrit son prompt à la main, livré en 48 h maximum, à coller dans Lovable, Cursor ou Claude."],
  ["/cgv", "Conditions générales de vente — Movento", "Les conditions générales de vente de Movento : offres, prix, accès, résiliation, licence.", "Conditions générales de vente", "Les conditions de vente de Movento : offres et prix, commande, accès, abonnement et résiliation, remboursement, licence d'utilisation."],
  ["/remboursement", "Remboursement — Movento", "Satisfait ou remboursé pendant 14 jours, sans justification : comment le demander.", "Politique de remboursement", "Tu peux demander le remboursement de ton premier achat dans les 14 jours, sans te justifier, en écrivant à movento.dev@gmail.com."],
  ["/confidentialite", "Confidentialité — Movento", "Ce que Movento collecte, pourquoi, combien de temps, et tes droits.", "Politique de confidentialité", "Les données collectées par Movento, leur usage, leur durée de conservation et tes droits."],
  ["/mentions-legales", "Mentions légales — Movento", "Qui édite movento.dev, qui l'héberge, et comment nous joindre.", "Mentions légales", "movento.dev est édité par Movento (movento.dev@gmail.com) et hébergé par Vercel Inc."],
];
for (const [path, title, description, h1, text] of PLAIN) page(path, { title, description, body: `<h1>${esc(h1)}</h1><p>${esc(text)}</p><p><a href="/prompts">Voir les prompts</a></p>`, jsonLd: crumbs([["Movento", "/"], [h1, path]]) });

for (const p of unique) {
  const tags = (p.tags || []).filter(Boolean);
  const related = unique.filter((q) => q.slug !== p.slug && q.category === p.category).slice(0, 8);
  const still = stillOf(p.slug);
  page(`/prompt/${p.slug}`, {
    shareTitle: `${p.title} — AI website prompt | Movento`,
    shareDesc: `A complete animated website as one AI prompt. Paste it into Lovable, Cursor or Claude to build it.`,
    title: `${p.title} — prompt IA de site web | Movento`,
    description: `Prompt IA « ${p.title} » (${p.category})${tags.length ? ` : ${tags.join(", ")}` : ""}. Copie-le dans Lovable, Cursor ou Claude pour créer ce site animé. Sur Movento.`,
    body: `<h1>${esc(p.title)}</h1>${still ? `<img src="${still}" alt="Aperçu du site créé avec le prompt ${esc(p.title)}" width="720" height="450" style="width:100%;height:auto;border-radius:14px">` : ""}<p>Prompt IA Movento, catégorie ${esc(p.category)}. Copie-le dans Lovable, Cursor, Claude, v0 ou Bolt pour obtenir ce site web animé.</p><p lang="en">AI website prompt: paste it into Lovable, Cursor, Claude, v0 or Bolt to build this animated website.</p>${tags.length ? `<ul>${tags.map((tg) => `<li>${esc(tg)}</li>`).join("")}</ul>` : ""}${related.length ? `<h2>Dans la même catégorie</h2>${list(related)}` : ""}<p><a href="/prompts">Tous les prompts</a> · <a href="/pricing">Tarifs</a></p>`,
    jsonLd: crumbs([["Movento", "/"], ["Prompts", "/prompts"], [p.title, `/prompt/${p.slug}`]]),
  });
}

const day = (s) => new Date(s * 1000).toISOString().slice(0, 10);
const newest = unique[0]?.at ? day(unique[0].at) : new Date().toISOString().slice(0, 10);
const logoPath = readFileSync(join(root, "src/brand.jsx"), "utf8").match(/MOVENTO_LOGO_PATH = "([^"]+)"/)[1];
const guidePages = writeGuides({ dist, prompts: unique, logoPath, count: COUNT });
const alternates = (key) => {
  const pair = key === "hub" ? { fr: "/fr/", en: "/en/" } : (({ fr, en }) => ({ fr: `/fr/${fr.slug}`, en: `/en/${en.slug}` }))(GUIDES.find((g) => g.key === key));
  return [["fr", pair.fr], ["en", pair.en], ["x-default", pair.en]].map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${h}"/>`).join("");
};
const keyOf = (path) => (/^\/(fr|en)\/$/.test(path) ? "hub" : GUIDES.find((g) => path === `/fr/${g.fr.slug}` || path === `/en/${g.en.slug}`)?.key);
const today = new Date().toISOString().slice(0, 10);
const urls = [
  ["/", "weekly", "1.0", newest],
  ["/prompts", "daily", "0.9", newest],
  ...guidePages.map((path) => [path, "weekly", "0.9", today, alternates(keyOf(path))]),
  ["/pricing", "monthly", "0.8"],
  ["/backgrounds", "weekly", "0.7"],
  ["/vote", "weekly", "0.7"],
  ["/prompt-sur-mesure", "monthly", "0.7"],
  ["/tiktok", "monthly", "0.5"],
  ["/cgv", "yearly", "0.1"],
  ["/remboursement", "yearly", "0.1"],
  ["/confidentialite", "yearly", "0.1"],
  ["/mentions-legales", "yearly", "0.1"],
  ...unique.map((p) => {
    const still = stillOf(p.slug);
    return [`/prompt/${p.slug}`, "monthly", "0.6", p.at ? day(p.at) : undefined, still ? `<image:image><image:loc>${SITE}${still}</image:loc><image:title>${esc(p.title)}</image:title></image:image>` : ""];
  }),
];
writeFileSync(join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map(([path, freq, prio, mod, extra]) => `  <url><loc>${SITE}${path}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ""}<changefreq>${freq}</changefreq><priority>${prio}</priority>${extra || ""}</url>`).join("\n")}\n</urlset>\n`);
console.log(`SEO pages: home, /prompts, /pricing, ${unique.length} prompt pages and ${guidePages.length} guides; sitemap with ${urls.length} URLs`);
