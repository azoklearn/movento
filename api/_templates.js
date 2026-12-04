// The studio's site templates on the server: the files (templates/<id>.json,
// deployed with the functions that read them, see vercel.json), the page of a
// site drawn from one (shared/site-engine.js), and what the editor and the
// assistant are shown and may change of it.
//
// A site made from a template keeps, beside it (site:html:<id>), the record
// { tpl, fill, at }: the template and what was written for this business (the
// "fill", described in shared/site-engine.js). Its page is drawn from that on
// every request, so a change of the business's facts shows at once.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { USABLE_TEMPLATES, isUsableTemplate, studioTrade, templateById, templateFilm, templatePreview, templatesForTrade, tradeLabel } from "../shared/saas-config.js";
import { businessContext, defaultText, hiddenSections, isColor, isLegal, isPrice, renderTemplate, writableSlots } from "../shared/site-engine.js";

const cache = new Map();
// The template's file, or null when it is not one a site can be made from.
export function loadTemplate(id) {
  if (!isUsableTemplate(id)) return null;
  if (cache.has(id)) return cache.get(id);
  for (const path of [new URL(`../templates/${id}.json`, import.meta.url), join(process.cwd(), "templates", `${id}.json`)]) {
    try {
      const tpl = JSON.parse(readFileSync(path, "utf8"));
      cache.set(id, tpl);
      return tpl;
    } catch { /* next place */ }
  }
  console.error("Template file missing:", id);
  return null;
}

// A template as the pages show it. `file` and `title` are what the creation
// screen reads of a design.
export function templateInfo(id) {
  const t = templateById(id);
  if (!t) return null;
  return { id: t.id, file: t.id, name: t.name, title: t.name, kind: t.kind, preview: templatePreview(t.id), film: templateFilm(t.id), tags: [t.kind] };
}
// Every template a site can be made from: those of the business's trade
// first (`fits`), the ones picked for it at the top.
export function templateChoices(site) {
  const trade = studioTrade(site.trade)?.id;
  const picked = templatesForTrade(site.trade, site.data).map((t) => t.id);
  const rank = (t) => (picked.includes(t.id) ? 0 : t.trades.includes(trade) ? 1 : 2);
  return [...USABLE_TEMPLATES].sort((a, b) => rank(a) - rank(b)).map((t) => ({ ...templateInfo(t.id), fits: rank(t) < 2 }));
}

// What the engine needs of a site. `tradeName` is the short name of what the
// business is, until a text says it better.
export const siteContext = (site, url = "") => ({ data: site.data || {}, trade: site.trade, tradeName: tradeLabel(site.trade).split(",")[0], url });

// ---------- what a fill may hold ----------

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const clean = (value, max) => String(value ?? "").replace(CONTROL, "").replace(/\r\n?/g, "\n").trim().slice(0, max);
function httpsUrl(value) {
  const s = clean(value, 600);
  try { const u = new URL(s); return u.protocol === "https:" && u.href.length <= 500 ? u.href : ""; } catch { return ""; }
}

// Texts that are not slots of the page's data but that the engine reads.
export function extraFields(tpl) {
  const out = [{ id: "business.trade", s: "page", k: "trade", d: tpl.demo.trade || "", max: 60 }];
  if ("addressNote" in tpl.demo) out.push({ id: "business.addressNote", s: "page", k: "addressNote", d: tpl.demo.addressNote || "", max: 120, blank: true });
  out.push({ id: "meta.title", s: "page", k: "metaTitle", d: "", max: 120, blank: true }, { id: "meta.description", s: "page", k: "metaDescription", d: "", max: 200, blank: true });
  return out;
}
const maxOf = (slot) => slot.max || Math.min(2000, Math.max(160, String(slot.d || "").length * 3));

// A section made of figures ("17 ans", "640 pièces"): true for the
// demonstration only, so it is left out until someone writes the real ones.
const NUMERIC = /^\s*[+\-−~≈]?\s*\d[\d\s.,]*\s*[%+kK]?\s*$/;
export function sectionTraits(tpl) {
  const traits = new Map();
  for (const s of tpl.sections) {
    const figures = tpl.slots.filter((x) => x.s === s.id && /\.value$/.test(x.id) && NUMERIC.test(String(x.d))).length >= 2;
    traits.set(s.id, { figures, team: /^(equipe|team)$/.test(s.id), reviews: s.type === "reviews" });
  }
  return traits;
}
// The sections a new site starts without: they hold facts nobody gave.
export const riskySections = (tpl) => { const t = sectionTraits(tpl); return tpl.sections.filter((s) => !s.keep && (t.get(s.id).figures || t.get(s.id).team)).map((s) => s.id); };

// A fill as sent by a page or written by the assistant, kept to what this
// template has. `base` is the fill it changes: what `input` does not name
// stays as it is.
export function cleanFill(tpl, input, base = {}) {
  const src = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const slots = new Map([...writableSlots(tpl), ...extraFields(tpl)].map((s) => [s.id, s]));
  const numbers = new Set(tpl.numbers.map((n) => n.id));
  const media = new Map(tpl.media.map((m) => [m.id, m]));
  const sections = new Map(tpl.sections.map((s) => [s.id, s]));
  const out = {
    values: { ...obj(base.values) }, numbers: { ...obj(base.numbers) }, media: { ...obj(base.media) }, alts: { ...obj(base.alts) }, colors: { ...obj(base.colors) },
    hidden: Array.isArray(base.hidden) ? [...base.hidden] : [], shown: Array.isArray(base.shown) ? [...base.shown] : [],
  };
  for (const [id, value] of Object.entries(obj(src.values))) {
    const slot = slots.get(id);
    if (!slot) continue;
    if (value === null) delete out.values[id];
    else if (typeof value === "string") out.values[id] = clean(value, maxOf(slot));
  }
  for (const [id, value] of Object.entries(obj(src.numbers))) {
    if (!numbers.has(id)) continue;
    if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value < 1e7) out.numbers[id] = Math.round(value * 100) / 100;
    else delete out.numbers[id];
  }
  for (const [id, value] of Object.entries(obj(src.media))) {
    const m = media.get(id);
    if (!m) continue;
    const url = value === null || value === "" ? "" : httpsUrl(value);
    if (url && m.type === "image") out.media[id] = url;
    else if (!url) delete out.media[id];
  }
  for (const [id, value] of Object.entries(obj(src.alts))) {
    if (!media.has(id)) continue;
    if (typeof value === "string" && value.trim()) out.alts[id] = clean(value, 200);
    else delete out.alts[id];
  }
  for (const [key, value] of Object.entries(obj(src.colors))) {
    if (!(key in tpl.palette)) continue;
    if (isColor(value)) out.colors[key] = value.toLowerCase();
    else delete out.colors[key];
  }
  const ids = (list, keep) => [...new Set((Array.isArray(list) ? list : []).map(String))].filter((id) => sections.has(id) && keep(sections.get(id)));
  if (Array.isArray(src.hidden)) out.hidden = ids(src.hidden, (s) => !s.keep);
  else out.hidden = ids(out.hidden, (s) => !s.keep);
  if (Array.isArray(src.shown)) out.shown = ids(src.shown, (s) => s.type === "reviews");
  else out.shown = ids(out.shown, (s) => s.type === "reviews");
  return out;
}

// ---------- the page ----------

const BAR = { label: "Aperçu — site créé avec movento.dev", href: "https://movento.dev/" };

// The record of a template site (see the top of this file), else null.
export const isTemplateRecord = (page) => Boolean(page && typeof page === "object" && typeof page.tpl === "string" && loadTemplate(page.tpl));

// The page of a site made from a template. `record` is its { tpl, fill }; a
// site whose template was chosen but never filled is drawn with the
// template's own words, without the sections that hold invented facts.
export function templatePage(site, record, { url = "", bar = false } = {}) {
  const tpl = loadTemplate(record?.tpl || site.template);
  if (!tpl) return null;
  const fill = record?.fill && typeof record.fill === "object" ? record.fill : { hidden: riskySections(tpl) };
  return renderTemplate(tpl, siteContext(site, url), fill, { bar: bar ? BAR : null });
}

// ---------- what the editor and the assistant see ----------

const TYPE_LABEL = {
  hero: "Accueil", marquee: "Bandeau défilant", menu: "Offre et tarifs", featured: "Mise en avant", about: "Présentation", highlights: "Points forts",
  gallery: "Galerie", reviews: "Avis clients", faq: "Questions fréquentes", hours: "Horaires et accès", cta: "Appel à l'action", contact: "Contact",
};
const KEY_LABEL = {
  title: "Titre", tagline: "Accroche", eyebrow: "Sur-titre", text: "Texte", description: "Description", name: "Nom", label: "Libellé", badge: "Étiquette",
  cta: "Bouton", question: "Question", answer: "Réponse", author: "Auteur", note: "Précision", caption: "Légende", captions: "Légende", manifesto: "Phrase forte",
  value: "Chiffre", unit: "Unité", duration: "Durée", date: "Date", option: "Option", words: "Mot du bandeau", price: "Prix", accent: "Mot en valeur",
  directionsLabel: "Lien d'itinéraire", trade: "Type de commerce", addressNote: "Précision d'accès", metaTitle: "Titre dans Google", metaDescription: "Description dans Google",
};
const titled = (id) => { const s = String(id).replace(/[-_]+/g, " ").trim(); return s ? s[0].toUpperCase() + s.slice(1) : ""; };
// "ardoise.categories.entrees.items.oeuf.name" -> "name".
const keyOf = (slot) => {
  if (KEY_LABEL[slot.k] && slot.k !== "children") return slot.k;
  const parts = String(slot.id).replace(/~\d+$/, "").split(".").filter((p) => !/^\d+$/.test(p));
  return parts[parts.length - 1] || "text";
};

export function sectionList(tpl, fill = {}) {
  const hidden = hiddenSections(tpl, fill);
  const traits = sectionTraits(tpl);
  const seen = new Map();
  for (const s of tpl.sections) seen.set(s.type, (seen.get(s.type) || 0) + 1);
  return tpl.sections.map((s) => ({
    id: s.id, type: s.type, name: titled(s.id),
    label: seen.get(s.type) > 1 || !TYPE_LABEL[s.type] ? `${TYPE_LABEL[s.type] || titled(s.id)} · ${titled(s.id)}` : TYPE_LABEL[s.type],
    hidden: hidden.has(s.id), locked: Boolean(s.keep), ...traits.get(s.id),
  }));
}

// Everything of a template site that can be changed, with what it holds now.
export function editorContent(tpl, site, fill = {}) {
  const { bind } = businessContext(tpl, siteContext(site), fill);
  const values = fill.values || {};
  const field = (slot) => {
    const key = keyOf(slot);
    const base = slot.blank ? "" : slot.id === "business.trade" ? siteContext(site).tradeName : defaultText(slot, bind, tpl);
    const value = typeof values[slot.id] === "string" ? values[slot.id] : base;
    return { id: slot.id, section: slot.s, key, label: KEY_LABEL[key] || titled(key), value, base, long: String(slot.d || "").length > 70 || key === "metaDescription", price: isPrice(slot), max: maxOf(slot) };
  };
  const slots = writableSlots(tpl);
  return {
    sections: sectionList(tpl, fill),
    fields: [...slots.filter((s) => s.s !== "media").map(field), ...extraFields(tpl).map(field)],
    numbers: tpl.numbers.map((n) => ({ id: n.id, section: n.s, key: n.k, label: KEY_LABEL[n.k] || (n.k === "rating" ? "Note sur 5" : n.k === "count" ? "Nombre d'avis" : titled(n.k)), value: typeof fill.numbers?.[n.id] === "number" ? fill.numbers[n.id] : null })),
    media: tpl.media.map((m) => ({ id: m.id, type: m.type, base: m.d, url: fill.media?.[m.id] || m.d, changed: Boolean(fill.media?.[m.id]), alt: typeof fill.alts?.[m.id] === "string" ? fill.alts[m.id] : values[`media.${m.id}.alt`] ?? m.alt ?? "" })),
    colors: Object.entries(tpl.palette).map(([key, base]) => ({ key, base, value: fill.colors?.[key] || base })),
  };
}

export { isLegal, isPrice };
