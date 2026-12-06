// The studio's storage (sites, prospects, searches) and the words it writes
// for a user: a new site's first copy, and the outreach to its business.
//
//   site:<id>                                   the site (shape in shared/saas-config.js)
//   site:html:<id>                              its page: { tpl, fill, at } for a site made from a template
//                                               (api/_templates.js), or { html, design, at } for a page
//                                               written whole by the AI before the templates
//   site:html:prev:<id>                         the page before the last change, for one undo
//   saas:sites:<email>                          set of the user's site ids
//   site:slug:<slug>                            -> id, for /s/<slug>
//   site:domain:<host>                          -> id, the business's own domain
//   saas:prospects:<email>                      hash prospect id -> prospect
//   saas:searches:<email>                       list of past searches, newest first
//   saas:search:<email>:<month>:<city>:<trade>  one search's answer, 30 days
//   saas:osm:<country>:<city>:<trade>           OpenStreetMap's answer, shared, 3 days
//   saas:onboarding:<email>                     the questionnaire's answers
import { randomBytes } from "node:crypto";
import { Redis } from "@upstash/redis";
import { SAAS_TRADES, SITE_LIMITS, PROSPECT_STAGES, isUsableTemplate, priceRange, siteReadOnly, studioTrade, templatePreview, tradeLabel } from "../shared/saas-config.js";
import { tradeById } from "./_leads.js";
import { designByFile } from "../shared/studio-designs.js";
import { templateInfo } from "./_templates.js";
import { cuisineKey } from "../shared/studio-photos.js";

export const redis = () => Redis.fromEnv();
export const SITE_ORIGIN = "https://movento.dev";
export const siteUrl = (slug) => `${SITE_ORIGIN}/s/${slug}`;
const STUDIO_HOST = new URL(SITE_ORIGIN).hostname;
const DNS_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const RESERVED_LABELS = new Set(["www", "app", "api", "admin", "assets", "auth", "billing", "cdn", "checkout", "dev", "docs", "mail", "preview", "staging", "static", "status", "support", "test"]);
const LEGACY_LABEL = /^site--([a-f0-9]{20})$/;

export function studioSubdomain(host) {
  const suffix = `.${STUDIO_HOST}`;
  const name = String(host || "").toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  if (!name.endsWith(suffix)) return null;
  const label = name.slice(0, -suffix.length);
  return DNS_LABEL.test(label) && label !== "www" ? label : null;
}

export function canUseStudioSubdomain(site, plan) {
  return process.env.STUDIO_SUBDOMAINS_ENABLED === "true" && Boolean(site.published && plan?.studioSubdomains);
}

export function publishedSiteUrl(site, plan) {
  if (!canUseStudioSubdomain(site, plan)) return siteUrl(site.slug);
  const label = DNS_LABEL.test(site.slug) && !RESERVED_LABELS.has(site.slug) && !LEGACY_LABEL.test(site.slug)
    ? site.slug
    : `site--${Buffer.from(site.id).toString("hex")}`;
  return `https://${label}.${STUDIO_HOST}/`;
}
export const asObject = (value) => { if (typeof value !== "string") return value || null; try { return JSON.parse(value); } catch { return null; } };
export const isTrade = (id) => SAAS_TRADES.some((t) => t.id === id);
// A template a site can be made from (SAAS_TEMPLATES, shared/saas-config.js).
export const isTemplate = (id) => isUsableTemplate(String(id || ""));
// A site drawn from one of them, not by a renderer or a page of before.
export const isTemplateSite = (site) => isTemplate(site?.template);
export const isStage = (id) => PROSPECT_STAGES.some((s) => s.id === id);
export const SITE_ID = /^[A-Za-z][A-Za-z0-9_-]{9}$/;
export const PROSPECT_ID = /^[a-z]{2,12}\/[A-Za-z0-9_-]{1,40}$/;
export const PROSPECTS_MAX = 1000;

// ---------- cleaning what a user sends ----------

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
export const text = (value, max) => String(value ?? "").replace(CONTROL, "").replace(/\r\n?/g, "\n").trim().slice(0, max).trim();
export const line = (value, max) => text(String(value ?? "").replace(/\s*\n\s*/g, " "), max);
export function httpUrl(value, { httpsOnly = false } = {}) {
  const s = line(value, 600);
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && (httpsOnly || u.protocol !== "http:")) return "";
    return u.href.length <= 500 ? u.href : "";
  } catch {
    return "";
  }
}
const cleanEmail = (value) => { const s = line(value, 120).toLowerCase(); return /^[^@\s<>"'()]+@[^@\s<>"'()]+\.[a-z]{2,}$/i.test(s) ? s : ""; };
const coord = (value) => (value === null || value === undefined || value === "" ? null : Number.isFinite(Number(value)) ? Number(value) : null);
const DEFAULT_ACCENT = "#c25bf5";

// A site's `data`, cut to SITE_LIMITS. `fallback` fills what is missing or wrong.
export function sanitizeSiteData(input, fallback = {}) {
  const d = input && typeof input === "object" ? input : {};
  const L = SITE_LIMITS;
  const list = (v) => (Array.isArray(v) ? v.slice(0, 50) : []);
  const services = list(d.services)
    .map((s) => ({ title: line(s?.title, 80), text: text(s?.text, L.text), price: line(s?.price, 40) }))
    .filter((s) => s.title || s.text)
    .slice(0, L.service);
  const reviews = list(d.reviews)
    .map((r) => ({ author: line(r?.author, 80), text: text(r?.text, L.text), rating: Math.min(5, Math.max(1, Math.round(Number(r?.rating) || 5))) }))
    .filter((r) => r.text)
    .slice(0, L.review);
  const photos = [...new Set(list(d.photos).map((p) => httpUrl(p, { httpsOnly: true })).filter(Boolean))].slice(0, L.photo);
  const accent = /^#[0-9a-f]{6}$/i.test(String(d.accent || "")) ? String(d.accent).toLowerCase() : /^#[0-9a-f]{6}$/i.test(String(fallback.accent || "")) ? fallback.accent : DEFAULT_ACCENT;
  return {
    name: line(d.name, L.name) || line(fallback.name, L.name) || "Mon commerce",
    tagline: line(d.tagline, L.tagline),
    about: text(d.about, L.about),
    city: line(d.city, 80),
    address: line(d.address, 200),
    phone: line(d.phone, 40),
    email: cleanEmail(d.email),
    hours: text(d.hours, L.text),
    services,
    reviews,
    photos,
    accent,
    cta: line(d.cta, 40) || line(fallback.cta, 40) || "Nous contacter",
    mapUrl: httpUrl(d.mapUrl),
    social: httpUrl(d.social),
    cuisine: cuisineKey(d.cuisine).slice(0, L.cuisine),
  };
}

// OpenStreetMap's opening_hours ("Mo-Fr 09:00-18:00; Sa 09:00-12:00") as
// French lines ("Lundi – Vendredi : 9h–18h"). A rule it cannot read is kept as is.
const DAYS = { Mo: "Lundi", Tu: "Mardi", We: "Mercredi", Th: "Jeudi", Fr: "Vendredi", Sa: "Samedi", Su: "Dimanche", PH: "Jours fériés" };
const hhmm = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? (m[2] === "00" ? `${Number(m[1])}h` : `${Number(m[1])}h${m[2]}`) : null; };
const dayPart = (s) => {
  const parts = s.split(",").map((p) => { const [a, b, extra] = p.split("-"); if (extra !== undefined || !DAYS[a] || (b && !DAYS[b])) return null; return b ? `${DAYS[a]} – ${DAYS[b]}` : DAYS[a]; });
  return parts.includes(null) ? null : parts.join(", ");
};
const timePart = (s) => {
  if (/^(off|closed)$/i.test(s)) return "fermé";
  const parts = s.split(",").map((r) => { const [a, b, extra] = r.split("-"); const x = hhmm(a); const y = hhmm(b); return x && y && extra === undefined ? `${x}–${y}` : null; });
  return parts.includes(null) ? null : parts.join(", ");
};
export function hoursText(osm) {
  const raw = text(osm, 400);
  if (!raw) return "";
  if (raw === "24/7") return "Ouvert 24h/24, 7j/7";
  return raw.split(";").map((r) => r.trim()).filter(Boolean).map((rule) => {
    const m = /^([A-Za-z,-]+)\s+(.+)$/.exec(rule);
    if (m) {
      const d = dayPart(m[1]);
      const t = timePart(m[2].replace(/\s+/g, ""));
      if (d && t) return `${d} : ${t}`;
    }
    const t = timePart(rule.replace(/\s+/g, ""));
    return t ? `Tous les jours : ${t}` : rule;
  }).join("\n").slice(0, SITE_LIMITS.text);
}

// ---------- prospects ----------

// A lead from a search (or typed by hand) as a prospect.
export function prospectFromLead(lead, { trade, city }, now = new Date().toISOString()) {
  const l = lead && typeof lead === "object" ? lead : {};
  const id = PROSPECT_ID.test(String(l.id || "")) ? String(l.id) : `manual/${randomBytes(9).toString("base64url")}`;
  return {
    id,
    name: line(l.name, 80),
    trade,
    city: line(city || l.city, 80),
    phone: line(l.phone, 40),
    email: cleanEmail(l.email),
    address: line(l.address, 200),
    lat: coord(l.lat),
    lon: coord(l.lon),
    hours: text(l.hours, SITE_LIMITS.text),
    social: httpUrl(l.social),
    map: httpUrl(l.map),
    cuisine: cuisineKey(l.cuisine).slice(0, SITE_LIMITS.cuisine),
    price: priceRange(trade),
    stage: "new",
    note: "",
    siteId: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function listProspects(email) {
  const all = (await redis().hgetall(`saas:prospects:${email}`)) || {};
  return Object.values(all).map(asObject).filter(Boolean).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
export const prospectIds = async (email) => new Set(((await redis().hkeys(`saas:prospects:${email}`)) || []).map(String));
export const countProspects = async (email) => Number(await redis().hlen(`saas:prospects:${email}`)) || 0;
export const getProspect = async (email, id) => (PROSPECT_ID.test(String(id || "")) ? asObject(await redis().hget(`saas:prospects:${email}`, String(id))) : null);
export const putProspect = (email, p) => redis().hset(`saas:prospects:${email}`, { [p.id]: JSON.stringify(p) });
export const removeProspect = (email, id) => redis().hdel(`saas:prospects:${email}`, String(id));

// ---------- searches ----------

export const searchKey = (email, month, cityPart, trade) => `saas:search:${email}:${month}:${cityPart}:${trade}`;
export async function pushSearch(email, item) {
  const r = redis();
  await r.lpush(`saas:searches:${email}`, JSON.stringify(item));
  await r.ltrim(`saas:searches:${email}`, 0, 59);
}
// The last 20, one per trade and city.
export async function listSearches(email) {
  const raw = (await redis().lrange(`saas:searches:${email}`, 0, 59)) || [];
  const seen = new Set();
  const out = [];
  for (const entry of raw.map(asObject)) {
    // A search of a trade that is no longer offered cannot be run again.
    if (!entry?.trade || !isTrade(entry.trade)) continue;
    const key = `${entry.trade}|${String(entry.city).toLowerCase()}|${entry.country || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
    if (out.length === 20) break;
  }
  return out;
}

// ---------- sites ----------

export function newSiteId() {
  for (;;) {
    const id = randomBytes(8).toString("base64url").slice(0, 10);
    if (SITE_ID.test(id)) return id;
  }
}
export const slugify = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " et ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");

// name-city, then name-city-2, -3…: the first free one is taken for `id`.
export async function claimSlug(name, city, id) {
  const candidate = [slugify(name), slugify(city)].filter(Boolean).join("-").slice(0, 56).replace(/-+$/, "") || "site";
  const base = RESERVED_LABELS.has(candidate) ? `${candidate}-site` : candidate;
  const r = redis();
  for (let n = 1; n <= 30; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (await r.set(`site:slug:${slug}`, id, { nx: true })) return slug;
  }
  for (;;) {
    const slug = `${base}-${randomBytes(3).toString("hex")}`;
    if (await r.set(`site:slug:${slug}`, id, { nx: true })) return slug;
  }
}

// A site's generated page lives beside it, not in it: the record is read in
// bulk (listSites) and stays small. Only the page itself is big.
export const htmlKey = (id) => `site:html:${id}`;
export const prevHtmlKey = (id) => `site:html:prev:${id}`;
export const GENERATIONS_MAX = 3;
export const hasHtml = (site) => Boolean(site?.htmlAt);
// What is stored beside a site as its page, or null.
export async function pageRecord(site) {
  if (!site?.htmlAt) return null;
  return asObject(await redis().get(htmlKey(site.id)));
}
// The page of a site written whole by the AI (before the templates), or null.
export async function generatedHtml(site) {
  const page = await pageRecord(site);
  return typeof page?.html === "string" && page.html ? page.html : null;
}

export const getSite = async (id) => (SITE_ID.test(String(id || "")) ? asObject(await redis().get(`site:${id}`)) : null);
export const getOwnSite = async (email, id) => { const site = await getSite(id); return site && site.owner === email ? site : null; };
export const SITE_CHANGED = "Ce site a changé de propriétaire ou a été supprimé. Recharge la page.";

export const insertSite = (site) => redis().set(`site:${site.id}`, JSON.stringify(site));

// Recheck ownership at the write so a save already in flight cannot overwrite a transfer.
export async function putSite(site, page, previous, expectedUpdatedAt) {
  const saved = await redis().eval(`
    local raw = redis.call('GET', KEYS[1])
    if not raw then return 0 end
    local site = cjson.decode(raw)
    if site.owner ~= ARGV[1] then return 0 end
    if ARGV[5] and (site.updatedAt or '') ~= ARGV[5] then return -1 end
    redis.call('SET', KEYS[1], ARGV[2])
    if KEYS[2] then
      redis.call('SET', KEYS[2], ARGV[3])
      redis.call('SET', KEYS[3], ARGV[4])
    end
    return 1
  `, [`site:${site.id}`, ...(page ? [htmlKey(site.id), prevHtmlKey(site.id)] : [])],
  [site.owner, JSON.stringify(site), ...(page ? [JSON.stringify(page), JSON.stringify(previous)] : []), ...(expectedUpdatedAt === undefined ? [] : [expectedUpdatedAt])]);
  if (saved === -1) throw Object.assign(new Error("Le site vient d’être modifié. Réessaie pour appliquer le SEO."), { code: "SITE_CHANGED" });
  if (!saved) throw Object.assign(new Error(SITE_CHANGED), { code: "SITE_CHANGED" });
}
export async function siteBySlug(slug) {
  if (!/^[a-z0-9-]{1,88}$/.test(String(slug || ""))) return null;
  const id = await redis().get(`site:slug:${slug}`);
  return id ? getSite(String(id)) : null;
}
export async function siteByStudioSubdomain(label) {
  if (RESERVED_LABELS.has(label)) return null;
  const legacy = LEGACY_LABEL.exec(label);
  if (legacy) {
    const site = await getSite(Buffer.from(legacy[1], "hex").toString("utf8"));
    return site && (!DNS_LABEL.test(site.slug) || RESERVED_LABELS.has(site.slug) || LEGACY_LABEL.test(site.slug)) ? site : null;
  }
  return siteBySlug(label);
}
export async function siteByDomain(host) {
  if (!host) return null;
  const id = await redis().get(`site:domain:${host}`);
  const site = id ? await getSite(String(id)) : null;
  return site?.domain === host && site.domainToken && site.domainStatus === "active" ? site : null;
}
export async function listSites(email) {
  const ids = ((await redis().smembers(`saas:sites:${email}`)) || []).map(String).filter((id) => SITE_ID.test(id));
  if (!ids.length) return [];
  const rows = await redis().mget(...ids.map((id) => `site:${id}`));
  return rows.map(asObject).filter((s) => s && s.owner === email).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
export const countPublished = (sites) => sites.filter((s) => s.published).length;
export async function deleteSite(site) {
  const removed = await redis().eval(`
    local raw = redis.call('GET', KEYS[1])
    if not raw then return 0 end
    local site = cjson.decode(raw)
    if site.owner ~= ARGV[1] then return 0 end
    redis.call('DEL', KEYS[1], KEYS[2], KEYS[3], KEYS[4])
    redis.call('SREM', KEYS[5], ARGV[2])
    if type(site.slug) == 'string' and site.slug ~= '' and redis.call('GET', 'site:slug:' .. site.slug) == ARGV[2] then
      redis.call('DEL', 'site:slug:' .. site.slug)
    end
    if type(site.domain) == 'string' and site.domain ~= '' and redis.call('GET', 'site:domain:' .. site.domain) == ARGV[2] then
      redis.call('DEL', 'site:domain:' .. site.domain)
    end
    return 1
  `, [`site:${site.id}`, htmlKey(site.id), prevHtmlKey(site.id), `site:transfer:${site.id}`, `saas:sites:${site.owner}`], [site.owner, site.id]);
  if (!removed) throw Object.assign(new Error(SITE_CHANGED), { code: "SITE_CHANGED" });
}

// The page of a site on this deployment, for the editor's
// <iframe sandbox="allow-scripts">. `v` changes with every version of the page,
// so the minute of CDN cache on /s/<slug> never shows an old one.
export const previewPath = (site) => `/s/${site.slug}?v=${(Date.parse(site.htmlAt || site.updatedAt || "") || 0).toString(36)}`;

// What the pages get of a site: everything but the owner, plus where its
// page stands. `design` is the template it is made from (for a site of before
// the templates, the design it was generated from); `engine` is "template"
// for a site drawn from a template, "legacy" for the others.
// `plan` is the owner's effective plan: on the free plan the site is
// readOnly (seen, not edited nor published, see siteReadOnly).
export function publicSite(site, plan) {
  const { owner, design, domainToken, ...rest } = site;
  const generations = Math.max(0, Number(site.generations) || 0);
  return {
    ...rest,
    domainStatus: domainToken ? site.domainStatus : "pending",
    url: publishedSiteUrl(site, plan),
    previewUrl: previewPath(site),
    hasHtml: hasHtml(site),
    engine: isTemplateSite(site) ? "template" : "legacy",
    design: templateInfo(isTemplateSite(site) ? site.template : design) || designByFile(design) || (design ? { file: design, title: "", preview: "", tags: [] } : null),
    generations,
    generationsLeft: Math.max(0, GENERATIONS_MAX - generations),
    canUndo: Boolean(site.canUndo),
    readOnly: siteReadOnly(plan),
  };
}
export const siteSummary = (s, plan) => ({ id: s.id, slug: s.slug, name: s.data?.name || "", template: s.template, engine: isTemplateSite(s) ? "template" : "legacy", preview: isTemplateSite(s) ? templatePreview(s.template) : "", trade: s.trade, published: Boolean(s.published), domain: s.domain || "", url: publishedSiteUrl(s, plan), updatedAt: s.updatedAt, prospectId: s.prospectId || s.leadId || null, hasHtml: hasHtml(s), promptLocked: Boolean(s.promptLocked), readOnly: siteReadOnly(plan) });

// A business's own domain: "www.chez-lucette.fr" from whatever was typed.
export function cleanHost(value) {
  let s = line(value, 300).toLowerCase();
  s = s.replace(/^[a-z]+:\/\//, "").split(/[/?#]/)[0].replace(/:\d+$/, "").replace(/\.$/, "");
  if (!s || s.length > 253) return null;
  const labels = s.split(".");
  if (labels.length < 2 || !/^[a-z]{2,24}$|^xn--[a-z0-9-]{1,59}$/.test(labels[labels.length - 1])) return null;
  if (!labels.every((l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l))) return null;
  if (/(^|\.)(movento\.dev|vercel\.app|vercel\.com|localhost)$/.test(s)) return null;
  return s;
}

// ---------- the first copy of a site, per trade ----------

const COPY = {
  restaurant: { accent: "#c2410c", cta: "Réserver une table", tagline: (c) => `Une bonne table${c.at}`, about: (c) => `${c.name} vous accueille${c.at} autour d'une cuisine soignée et d'une ambiance conviviale. La carte évolue au fil des saisons. Réservez votre table ou passez nous voir.`, services: [["La carte", "Des plats préparés avec soin, à découvrir sur place."], ["Le midi", "Une pause gourmande pendant votre journée."], ["Groupes et événements", "Anniversaires, repas d'équipe : parlons de votre projet."], ["Réservation", "Un appel suffit pour garder votre table."]] },
  fastfood: { accent: "#dc2626", cta: "Commander", tagline: (c) => `Bon, rapide et généreux${c.at}`, about: (c) => `Chez ${c.name}, vos commandes sont préparées à la minute, à déguster sur place ou à emporter. Des recettes généreuses et un service rapide.`, services: [["Sur place", "Installez-vous, on vous sert rapidement."], ["À emporter", "Commandez, on prépare, vous repartez."], ["Commande par téléphone", "Appelez avant de passer, c'est prêt à votre arrivée."]] },
  cafe: { accent: "#a16207", cta: "Nous trouver", tagline: (c) => `Le café du quartier${c.at}`, about: (c) => `${c.name}, c'est l'adresse pour un café, une pause ou un verre entre amis. Un lieu chaleureux où l'on prend le temps.`, services: [["Cafés et boissons", "Chaudes ou fraîches, pour toutes les envies."], ["Petite restauration", "De quoi grignoter à toute heure."], ["Privatisation", "Le lieu pour vos soirées et événements."]] },
  bakery: { accent: "#b45309", cta: "Passer commande", tagline: (c) => `Pains et pâtisseries${c.at}`, about: (c) => `${c.name} prépare pains, viennoiseries et pâtisseries. Passez nous voir pour le petit-déjeuner, le goûter ou une commande pour vos fêtes.`, services: [["Pains", "Des pains à partager au quotidien."], ["Viennoiseries", "Pour bien commencer la journée."], ["Pâtisseries", "Des douceurs pour toutes les occasions."], ["Commandes spéciales", "Gâteaux d'anniversaire, buffets : commandez à l'avance."]] },
  food: { accent: "#9a3412", cta: "Nous rendre visite", tagline: (c) => `Des produits choisis avec soin${c.at}`, about: (c) => `${c.name} sélectionne des produits de qualité et vous conseille avec plaisir. Venez découvrir nos rayons et nos idées du moment.`, services: [["Notre sélection", "Des produits choisis pour leur goût."], ["Conseils", "On vous aide à trouver ce qu'il vous faut."], ["Commandes et plateaux", "Pour vos repas de fête et vos réceptions."]] },
  caterer: { accent: "#b45309", cta: "Demander un devis", tagline: (c) => `Traiteur${c.at} pour vos événements`, about: (c) => `${c.name} prépare vos réceptions, du cocktail au repas assis. Mariages, fêtes de famille ou événements d'entreprise : nous composons un menu à votre mesure.`, services: [["Cocktails et buffets", "Des bouchées salées et sucrées pour recevoir."], ["Repas de fête", "Un menu pensé avec vous, servi à table."], ["Événements d'entreprise", "Séminaires, inaugurations, repas d'équipe."], ["Devis personnalisé", "Dites-nous la date et le nombre d'invités."]] },
  hairdresser: { accent: "#b45309", cta: "Prendre rendez-vous", tagline: (c) => `Coupe, couleur et soins${c.at}`, about: (c) => `Chez ${c.name}, on prend le temps de vous écouter avant de prendre les ciseaux. Coupe, couleur, barbe ou coiffage : repartez avec une coupe qui vous ressemble.`, services: [["Coupe", "Shampoing, coupe et coiffage."], ["Couleur et mèches", "Des nuances adaptées à vous."], ["Barbe", "Taille, contours et conseils d'entretien."], ["Coiffage et soins", "Pour un événement ou pour le plaisir."]] },
  beauty: { accent: "#be185d", cta: "Réserver un soin", tagline: (c) => `Un moment pour soi${c.at}`, about: (c) => `${c.name} vous accueille dans un cadre calme pour prendre soin de vous. Chaque soin commence par un échange pour l'adapter à vos envies.`, services: [["Soins du visage", "Pour une peau nette et reposée."], ["Soins du corps", "Massages et rituels de détente."], ["Épilation", "Rapide, soignée, à votre rythme."], ["Mains et pieds", "Manucure, beauté des pieds."]] },
  florist: { accent: "#e11d48", cta: "Commander un bouquet", tagline: (c) => `Fleurs et bouquets${c.at}`, about: (c) => `${c.name} compose des bouquets pour toutes les occasions. Mariage, anniversaire, deuil ou simple envie de faire plaisir : on vous conseille avec plaisir.`, services: [["Bouquets", "Composés devant vous ou à commander."], ["Mariages et événements", "Décoration florale sur mesure."], ["Deuil", "Gerbes et compositions, avec délicatesse."], ["Plantes", "Pour la maison et le bureau."]] },
  fashion: { accent: "#7c3aed", cta: "Venir en boutique", tagline: (c) => `Votre boutique${c.at}`, about: (c) => `${c.name} sélectionne des pièces qui ont du caractère, pour toutes les envies. Venez essayer, on vous conseille.`, services: [["Nouveautés", "Les pièces arrivées récemment."], ["Conseil personnalisé", "On vous aide à composer votre tenue."], ["Idées cadeaux", "Pour faire plaisir à coup sûr."]] },
  trades: { accent: "#15803d", cta: "Demander un devis", tagline: (c) => `Artisan${c.at}, travail soigné`, about: (c) => `${c.name} intervient${c.at} et dans les environs pour vos travaux, du dépannage au chantier complet. Un seul interlocuteur, un devis clair et un chantier laissé propre.`, services: [["Dépannage", "Une intervention rapide quand ça ne peut pas attendre."], ["Rénovation", "Pour remettre votre intérieur à neuf."], ["Installation", "Du conseil à la pose."], ["Devis", "Décrivez votre projet, on vous répond rapidement."]] },
  garage: { accent: "#dc2626", cta: "Prendre rendez-vous", tagline: (c) => `Votre garage${c.at}`, about: (c) => `${c.name} entretient et répare votre véhicule. Diagnostic, entretien, pneus : on vous explique ce qu'on fait avant de le faire.`, services: [["Entretien et vidange", "Pour garder votre véhicule en forme."], ["Diagnostic", "On trouve l'origine de la panne."], ["Pneus et freins", "Contrôle, remplacement, équilibrage."], ["Devis", "Un prix annoncé avant les travaux."]] },
  driving: { accent: "#2563eb", cta: "S'inscrire", tagline: (c) => `Votre auto-école${c.at}`, about: (c) => `${c.name} vous accompagne du code au permis, à votre rythme. Un suivi clair à chaque étape, jusqu'à l'examen.`, services: [["Code de la route", "Des séances pour réviser sereinement."], ["Permis B", "Des leçons de conduite adaptées à votre niveau."], ["Conduite accompagnée", "Pour gagner en expérience avant l'examen."], ["Perfectionnement", "Reprendre confiance au volant."]] },
  hotel: { accent: "#0f766e", cta: "Réserver", tagline: (c) => `Séjourner${c.at}`, about: (c) => `${c.name} vous accueille pour une nuit ou pour un séjour${c.at}. Un accueil attentif et de bonnes adresses à partager.`, services: [["Chambres", "Pour se reposer au calme."], ["Petit-déjeuner", "Pour bien démarrer la journée."], ["Séjours et groupes", "Familles, amis, déplacements professionnels."]] },
  fitness: { accent: "#ea580c", cta: "Essayer une séance", tagline: (c) => `Bougez${c.at}, à votre rythme`, about: (c) => `${c.name} vous accueille pour vous entraîner dans une ambiance motivante. Débutant ou confirmé, on vous aide à trouver la formule qui vous va.`, services: [["Accès libre", "Entraînez-vous quand ça vous arrange."], ["Cours collectifs", "Pour se motiver à plusieurs."], ["Coaching", "Un programme pensé pour vos objectifs."], ["Séance d'essai", "Venez découvrir la salle."]] },
  health: { accent: "#0e7490", cta: "Prendre rendez-vous", tagline: (c) => `Votre cabinet${c.at}`, about: (c) => `${c.name} vous reçoit sur rendez-vous${c.at}. Une prise en charge attentive, des explications claires et un suivi adapté.`, services: [["Consultation", "Un temps d'échange pour bien comprendre votre besoin."], ["Suivi", "Un accompagnement dans la durée."], ["Rendez-vous", "Par téléphone ou par email."], ["Informations pratiques", "Accès, horaires et documents à apporter."]] },
  optician: { accent: "#0369a1", cta: "Prendre rendez-vous", tagline: (c) => `Votre opticien${c.at}`, about: (c) => `${c.name} vous aide à choisir des lunettes qui vous ressemblent et à bien voir au quotidien. Conseil, ajustements et entretien sur place.`, services: [["Lunettes de vue", "Des montures pour tous les styles."], ["Lunettes de soleil", "Protéger vos yeux avec style."], ["Lentilles", "Conseils et entretien."], ["Ajustement et entretien", "Vos lunettes toujours bien réglées."]] },
  realestate: { accent: "#1d4ed8", cta: "Estimer mon bien", tagline: (c) => `Votre agence immobilière${c.at}`, about: (c) => `${c.name} vous accompagne pour vendre, acheter ou louer${c.at}. Une estimation juste, un suivi régulier et un interlocuteur qui connaît le secteur.`, services: [["Estimation", "Connaître la valeur de votre bien."], ["Vente", "De la mise en vente à la signature."], ["Location", "Trouver le bon locataire."], ["Gestion locative", "On s'occupe de tout pour vous."]] },
  legal: { accent: "#1e3a8a", cta: "Prendre rendez-vous", tagline: (c) => `Conseil et accompagnement${c.at}`, about: (c) => `${c.name} accompagne particuliers et professionnels${c.at}. Un premier échange pour comprendre votre situation, puis un accompagnement clair à chaque étape.`, services: [["Premier rendez-vous", "On fait le point sur votre situation."], ["Conseil", "Des réponses claires à vos questions."], ["Accompagnement", "On vous suit tout au long du dossier."]] },
  jewelry: { accent: "#92400e", cta: "Venir en boutique", tagline: (c) => `Bijoux et montres${c.at}`, about: (c) => `${c.name} vous accueille${c.at} pour choisir, offrir ou faire réparer un bijou ou une montre. On prend le temps de vous conseiller, pour une pièce qui vous accompagnera longtemps.`, services: [["Bijoux", "Des pièces pour toutes les occasions."], ["Montres", "Un choix de montres et leur entretien."], ["Réparation", "Remise à taille, piles, bracelets, restauration."], ["Conseil", "Pour trouver le bon cadeau."]] },
  architect: { accent: "#44403c", cta: "Parler de votre projet", tagline: (c) => `Des lieux pensés pour ceux qui y vivent${c.at}`, about: (c) => `${c.name} conçoit et suit vos projets${c.at} : rénovation, aménagement ou construction. Un premier échange pour comprendre vos besoins, puis un projet dessiné et suivi jusqu'à la livraison.`, services: [["Conception", "Des plans et des images pour vous projeter."], ["Rénovation", "Repenser un lieu existant."], ["Suivi de chantier", "Un seul interlocuteur jusqu'à la fin."], ["Premier rendez-vous", "On fait le point sur votre projet."]] },
  plumber: { accent: "#0e7490", cta: "Demander un devis", tagline: (c) => `Plomberie et chauffage${c.at}`, about: (c) => `${c.name} intervient${c.at} et dans les environs : dépannage, installation, salle de bain ou chauffage. Un devis clair avant de commencer et un chantier laissé propre.`, services: [["Dépannage", "Fuite, panne, canalisation bouchée."], ["Salle de bain", "De la conception à la pose."], ["Chauffage", "Installation et entretien."], ["Devis", "Décrivez votre besoin, on vous répond rapidement."]] },
  electrician: { accent: "#ca8a04", cta: "Demander un devis", tagline: (c) => `Électricité${c.at}, travail soigné`, about: (c) => `${c.name} réalise vos travaux d'électricité${c.at} et dans les environs : dépannage, mise aux normes, rénovation ou installation neuve. Un devis clair et des explications simples.`, services: [["Dépannage", "On trouve la panne et on la répare."], ["Mise aux normes", "Un tableau et une installation sûrs."], ["Rénovation", "Refaire l'électricité d'un logement."], ["Devis", "Décrivez votre besoin, on vous répond rapidement."]] },
  carpenter: { accent: "#92400e", cta: "Demander un devis", tagline: (c) => `Menuiserie sur mesure${c.at}`, about: (c) => `${c.name} fabrique et pose vos menuiseries${c.at} : agencements, meubles, escaliers, portes et fenêtres. Chaque projet est dessiné avec vous, puis réalisé avec soin.`, services: [["Agencement", "Bibliothèques, dressings, cuisines."], ["Sur mesure", "Des pièces dessinées pour votre lieu."], ["Pose", "Portes, fenêtres, parquets."], ["Devis", "Parlons de votre projet."]] },
  renovation: { accent: "#15803d", cta: "Demander un devis", tagline: (c) => `Rénovation${c.at}, travail soigné`, about: (c) => `${c.name} intervient${c.at} et dans les environs pour vos travaux, d'une pièce à refaire au chantier complet. Un seul interlocuteur, un devis clair et un chantier laissé propre.`, services: [["Rénovation complète", "Pour remettre votre intérieur à neuf."], ["Peinture et sols", "Des finitions soignées."], ["Salle de bain et cuisine", "Du conseil à la pose."], ["Devis", "Décrivez votre projet, on vous répond rapidement."]] },
  pool: { accent: "#0284c7", cta: "Demander une étude", tagline: (c) => `Votre piscine${c.at}`, about: (c) => `${c.name} conçoit, construit et entretient votre piscine${c.at} et dans les environs. Une étude de votre terrain, un projet dessiné avec vous et un suivi après la mise en eau.`, services: [["Construction", "Une piscine pensée pour votre terrain."], ["Rénovation", "Redonner vie à un bassin existant."], ["Entretien", "Une eau claire toute la saison."], ["Étude", "On vient voir votre terrain."]] },
  photo: { accent: "#7c3aed", cta: "Demander un devis", tagline: (c) => `Photographe${c.at}`, about: (c) => `${c.name} capture vos moments importants : portraits, mariages, événements ou images pour les professionnels. Des photos naturelles, livrées avec soin.`, services: [["Portraits", "Seul, en couple ou en famille."], ["Mariages", "Toute la journée, en toute discrétion."], ["Événements", "Soirées, séminaires, inaugurations."], ["Photos pour les pros", "Produits, équipe, locaux."]] },
};

// A new site's data for a business: its facts, plus first words for its trade.
export function defaultSiteData(source, trade) {
  const s = source || {};
  const name = line(s.name, SITE_LIMITS.name) || "Mon commerce";
  const city = line(s.city, 80);
  const copy = COPY[trade] || COPY[studioTrade(trade)?.id] || COPY.restaurant;
  const c = { name, city, at: city ? ` à ${city}` : "" };
  const lat = coord(s.lat);
  const lon = coord(s.lon);
  const mapUrl = lat !== null && lon !== null ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}` : httpUrl(s.map);
  return sanitizeSiteData({
    name,
    tagline: copy.tagline(c),
    about: copy.about(c),
    city,
    address: s.address,
    phone: s.phone,
    email: s.email,
    hours: hoursText(s.hours),
    services: copy.services.map(([title, t]) => ({ title, text: t, price: "" })),
    reviews: [],
    photos: [],
    accent: copy.accent,
    cta: copy.cta,
    mapUrl,
    social: s.social,
    cuisine: s.cuisine,
  });
}

// ---------- outreach ----------

const socialKind = (url) => (/facebook\.com|fb\.(com|me)/i.test(url) ? "une page Facebook" : /instagram\.com/i.test(url) ? "un compte Instagram" : "une page sur les réseaux sociaux");

// The email, the call script, the SMS and the follow-ups for one prospect.
// `url` is the preview of its site, when there is one; `sender` the user's
// first name and `phone` their number, both from their signature.
export function buildOutreach(prospect, { url = "", sender = "", phone = "" } = {}) {
  const name = prospect.name || "votre commerce";
  const city = prospect.city || "";
  const at = city ? ` à ${city}` : "";
  const noun = SAAS_TRADES.find((t) => t.id === prospect.trade)?.noun || tradeById(prospect.trade)?.noun || `un commerce (${tradeLabel(prospect.trade).toLowerCase()})`;
  const me = sender || "[Ton prénom]";
  const social = prospect.social ? socialKind(prospect.social) : "";
  const seen = social
    ? `En cherchant ${noun}${at}, j'ai vu que ${name} avait ${social}, mais pas encore de site internet.`
    : `En cherchant ${noun}${at}, j'ai vu que ${name} n'avait pas encore de site internet.`;

  const subject = url ? `J'ai préparé un site pour ${name}` : `Un site internet pour ${name} ?`;
  const body = url
    ? [
        "Bonjour,",
        "",
        seen,
        "",
        `J'ai donc préparé une première version, pour vous montrer ce que ça pourrait donner :\n${url}`,
        "",
        "Tout se modifie : textes, photos, horaires, couleurs. Si elle vous plaît, je m'occupe de la mise en ligne et des mises à jour, vous n'avez rien à gérer.",
        "",
        "Est-ce que vous auriez dix minutes cette semaine pour en parler ? Vous pouvez simplement répondre à ce message.",
        "",
        "Bonne journée,",
        me,
        ...(phone ? [phone] : []),
      ]
    : [
        "Bonjour,",
        "",
        seen,
        "",
        `Aujourd'hui, la plupart des clients cherchent sur internet avant de se déplacer. Je crée des sites pour les commerces${at} et je peux vous préparer une première version, sans engagement, pour que vous voyiez à quoi ressemblerait le vôtre.`,
        "",
        "Ça vous intéresse ? Vous pouvez simplement répondre à ce message.",
        "",
        "Bonne journée,",
        me,
        ...(phone ? [phone] : []),
      ];

  const script = [
    { title: "Ouverture", lines: [`Bonjour, c'est bien ${name} ? Je m'appelle ${me}.`, "Je vous prends deux minutes, pas plus. C'est un bon moment ?"] },
    {
      title: "Accroche",
      lines: [
        url ? `${seen.replace("j'ai vu", "j'ai remarqué")} Du coup, je vous ai préparé une maquette de site.` : `${seen.replace("j'ai vu", "j'ai remarqué")}`,
        "Quand quelqu'un vous cherche sur Google, il trouve au mieux vos horaires et votre téléphone, mais rien qui lui donne envie de venir chez vous plutôt qu'ailleurs.",
        url ? "Je peux vous envoyer le lien par SMS ou par email, vous regardez quand vous voulez." : "Je peux vous préparer une maquette sans engagement pour que vous voyiez le résultat.",
      ],
    },
    {
      title: "Objections courantes",
      lines: [
        "« J'ai déjà assez de clients. » → Tant mieux ! Un site, c'est aussi moins d'appels pour les horaires et une image plus pro. Regardez la maquette, vous jugerez.",
        social ? "« J'ai déjà ma page sur les réseaux. » → C'est très bien pour le quotidien. Le site, lui, apparaît sur Google et reste à vous, même si le réseau change ses règles." : "« Je n'ai pas le temps de m'en occuper. » → Justement, je m'occupe de tout : textes, mise en ligne, mises à jour. Vous validez, c'est tout.",
        "« C'est trop cher. » → On regarde ensemble ce qui vous est utile, et je vous fais un prix clair, sans surprise.",
        "« Je vais réfléchir. » → Bien sûr. Je vous envoie le lien et je vous rappelle dans quelques jours, ça vous va ?",
      ],
    },
    { title: "Conclusion", lines: [url ? "Je vous envoie le lien tout de suite. Quel est le meilleur numéro ou la bonne adresse email ?" : "Je vous prépare la maquette et je vous envoie le lien. Quel est le meilleur moyen de vous joindre ?", "Merci pour votre temps, et bonne journée !"] },
  ];

  const sms = url
    ? `Bonjour, ici ${me}. J'ai préparé une première version de site pour ${name}, à découvrir ici : ${url} Tout se modifie. Je peux vous appeler pour en parler ?`
    : `Bonjour, ici ${me}. J'ai vu que ${name} n'avait pas encore de site internet. Je peux vous en préparer une maquette sans engagement. Ça vous intéresse ?`;

  // Sent only if the first message got no answer, a few days apart.
  const sign = `\n\n${me}${phone ? `\n${phone}` : ""}`;
  const followups = [
    {
      day: 2,
      title: "Il n'a pas encore regardé",
      text: `Bonjour, c'est ${me}. Je me permets de revenir vers vous au sujet du site que j'ai préparé pour ${name}${url ? ` : ${url}` : ""}. Vous avez eu l'occasion d'y jeter un œil ?${sign}`,
    },
    {
      day: 5,
      title: "Une question simple",
      text: `Bonjour, une question rapide : sur un site pour ${name}, qu'est-ce qui vous serait le plus utile ? Les horaires et l'itinéraire, vos photos, ou un bouton pour vous appeler en un clic ? J'adapte la maquette en fonction.${sign}`,
    },
    {
      day: 10,
      title: "Dernier message",
      text: `Bonjour, un dernier message pour ne pas vous déranger : la maquette de ${name} reste disponible${url ? ` ici : ${url}` : ", je peux vous l'envoyer quand vous voulez"}. Si le moment n'est pas le bon, aucun souci. Bonne continuation !${sign}`,
    },
  ];

  return { email: { to: prospect.email || "", subject, body: body.join("\n") }, script, sms, followups };
}

// ---------- onboarding ----------

// The questionnaire's answers, kept small: up to 30 keys of short values.
export function sanitizeAnswers(input) {
  const out = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  for (const [key, value] of Object.entries(input).slice(0, 30)) {
    const k = line(key, 40);
    if (!k) continue;
    if (typeof value === "boolean" || (typeof value === "number" && Number.isFinite(value))) out[k] = value;
    else if (Array.isArray(value)) out[k] = value.slice(0, 20).map((v) => line(v, 100)).filter(Boolean);
    else if (value !== null && value !== undefined && typeof value !== "object") out[k] = text(value, 500);
  }
  return out;
}
export const getOnboarding = async (email) => asObject(await redis().get(`saas:onboarding:${email}`));
export const saveOnboarding = (email, answers) => redis().set(`saas:onboarding:${email}`, JSON.stringify({ ...answers, savedAt: new Date().toISOString() }));
