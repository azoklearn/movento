// A business's site from one of the studio's templates (templates/<id>.json,
// built by scripts/build-templates.mjs).
//
// A template is a page whose whole content is data: the payload React draws it
// from. renderTemplate writes the business into that data (its facts, the
// words chosen for it, the sections it keeps) and returns the document: head,
// an empty body, the data, the template's scripts. The browser draws the page
// from the data, so nothing of the demonstration business is left anywhere.
//
// The "fill" of a site, stored beside it (site:html:<id>), is what was chosen
// for it on top of its facts:
//   values   { slotId: text }       a text of the page ("" empties it)
//   numbers  { numberId: n | null } a price, rating or count
//   media    { mediaId: url }       a picture replaced
//   alts     { mediaId: text }      what a picture shows
//   hidden   [sectionId]            sections left out
//   shown    [sectionId]            customer-review sections put back, once
//                                   their reviews are the business's own
//   colors   { "--c-primary": "#rrggbb" }  colours changed
// A slot without a value keeps the template's text, with the demonstration
// business's name, city, phone… swapped for the real ones; a price without a
// value is left empty.
import { serializeStored } from "./flight.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// A string as the payload holds it: "$" opens a reference, "$$" is a "$".
const lit = (s) => (typeof s === "string" && s.startsWith("$") ? `$${s}` : s);

// ---------- opening hours ----------

const DAY_INDEX = { lun: 0, lundi: 0, mar: 1, mardi: 1, mer: 2, mercredi: 2, jeu: 3, jeudi: 3, ven: 4, vendredi: 4, sam: 5, samedi: 5, dim: 6, dimanche: 6 };
const dayOf = (word) => DAY_INDEX[String(word || "").toLowerCase().replace(/\.$/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")];
const clock = (h, m) => `${String(Math.min(24, Number(h))).padStart(2, "0")}:${String(Number(m || 0)).padStart(2, "0")}`;

// "Lundi – Vendredi : 9h–18h" lines (what api/_saas-sites.js writes from
// OpenStreetMap, or what a user typed) as [{ day: 0 (Monday) … 6, ranges:
// [{ from: "09:00", to: "18:00" }] }], the seven days. Null when nothing in the
// text can be read: unknown hours are not shown as "closed".
export function parseHours(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  const days = Array.from({ length: 7 }, (_, day) => ({ day, ranges: [] }));
  let read = 0;
  if (/24\s*h?\s*\/\s*24/i.test(raw)) { for (const d of days) d.ranges.push({ from: "00:00", to: "23:59" }); return days; }
  for (const lineText of raw.split(/\n|;/)) {
    const line = lineText.trim();
    if (!line) continue;
    const m = /^(.*?)\s*:\s+(.*)$/.exec(line) || /^([^\d]*?)\s+(\d.*|ferm[ée].*)$/i.exec(line);
    if (!m) continue;
    const which = new Set();
    const part = m[1].trim();
    if (/tous les jours|7\s*j/i.test(part)) for (let d = 0; d < 7; d++) which.add(d);
    else {
      for (const piece of part.split(/,|\bet\b/)) {
        const range = piece.trim().split(/\s*(?:–|—|-|\bau\b|\bà\b)\s*/).map((w) => dayOf(w.replace(/^du\s+/i, "").trim()));
        if (range.length === 2 && range[0] !== undefined && range[1] !== undefined) { for (let d = range[0]; ; d = (d + 1) % 7) { which.add(d); if (d === range[1]) break; } }
        else if (range.length === 1 && range[0] !== undefined) which.add(range[0]);
      }
    }
    if (!which.size) continue;
    const ranges = [];
    if (!/ferm[ée]/i.test(m[2])) {
      for (const t of m[2].matchAll(/(\d{1,2})\s*(?:h|:)\s*(\d{2})?\s*(?:–|—|-|à|a)\s*(\d{1,2})\s*(?:h|:)\s*(\d{2})?/gi)) ranges.push({ from: clock(t[1], t[2]), to: clock(t[3], t[4]) });
      if (!ranges.length) continue;
    }
    for (const d of which) days[d].ranges = ranges.map((r) => ({ ...r }));
    read++;
  }
  return read ? days : null;
}

// ---------- the business ----------

const SOCIAL = [[/facebook\.com|fb\.(com|me)/i, "Facebook"], [/instagram\.com/i, "Instagram"], [/tiktok\.com/i, "TikTok"], [/linkedin\.com/i, "LinkedIn"], [/youtube\.com|youtu\.be/i, "YouTube"], [/(twitter|x)\.com/i, "X"], [/pinterest\./i, "Pinterest"]];

// The template's business object, with this site's facts. `trade` is the short
// name of what the business is ("Pizzeria"); what is not known is emptied, never
// kept from the demonstration.
function businessOf(demo, site, values) {
  const d = site.data || {};
  const hours = parseHours(d.hours);
  const social = d.social ? [{ label: (SOCIAL.find(([re]) => re.test(d.social)) || [null, "Réseaux sociaux"])[1], href: d.social }] : [];
  const out = { ...demo };
  out.name = d.name || "Mon commerce";
  if ("trade" in demo) out.trade = values["business.trade"] ?? site.tradeName ?? demo.trade;
  if ("city" in demo) out.city = d.city || "";
  if ("address" in demo) out.address = d.address || d.city || "";
  if ("addressNote" in demo) out.addressNote = values["business.addressNote"] ?? "";
  if ("phone" in demo) out.phone = d.phone || "";
  if ("email" in demo) out.email = d.email || "";
  if ("hours" in demo) out.hours = hours || [];
  if ("place_id" in demo) out.place_id = null;
  if ("socials" in demo) out.socials = social;
  return out;
}

// The demonstration's name, city, phone… swapped for the site's, in a text
// nobody rewrote.
function binder(demo, biz) {
  const pairs = [];
  const add = (from, to) => { if (from && String(from).length >= 3 && from !== to) pairs.push([String(from), String(to ?? "")]); };
  add(demo.address, biz.address);
  add(demo.email, biz.email);
  add(demo.phone, biz.phone);
  add(demo.name, biz.name);
  add(demo.name?.toUpperCase(), biz.name?.toUpperCase());
  if (demo.city && biz.city) pairs.push([new RegExp(`(?<![\\p{L}\\d])${reEsc(demo.city)}(?:\\s+\\d{1,2}(?:er|e)\\b)?(?![\\p{L}\\d])`, "gu"), biz.city]);
  return (text) => {
    let out = String(text);
    for (const [from, to] of pairs) out = typeof from === "string" ? out.split(from).join(to) : out.replace(from, to);
    return out;
  };
}

// ---------- the data ----------

function setAt(rows, at, value) {
  if (at.length === 1) { rows[at[0]][2] = value; return; }
  let v = rows[at[0]][2];
  for (let i = 1; i < at.length - 1; i++) { v = v?.[at[i]]; if (v === null || typeof v !== "object") return; }
  v[at[at.length - 1]] = value;
}
const getAt = (rows, at) => { let v = rows[at[0]][2]; for (let i = 1; i < at.length; i++) v = v?.[at[i]]; return v; };

// The <title> and <meta> of a site, as the payload lists them and as HTML.
function metaOf(site, biz, values) {
  const d = site.data || {};
  const what = biz.trade || site.tradeName || "";
  const title = String(values["meta.title"] || [biz.name, [what, biz.city].filter(Boolean).join(" à ")].filter(Boolean).join(" — ")).slice(0, 120);
  const description = String(values["meta.description"] || d.tagline || d.about || title).replace(/\s+/g, " ").slice(0, 200);
  const list = [
    ["title", { children: title }],
    ["meta", { name: "description", content: description }],
    ["meta", { property: "og:title", content: title }],
    ["meta", { property: "og:description", content: description }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:locale", content: "fr_FR" }],
    ["meta", { name: "twitter:card", content: "summary" }],
  ];
  const html = list.map(([tag, p]) => (tag === "title" ? `<title>${esc(p.children)}</title>` : `<meta ${Object.entries(p).map(([k, v]) => `${k}="${esc(v)}"`).join(" ")}/>`)).join("");
  return { title, description, rows: list.map(([tag, p], i) => ["$", tag, String(i), Object.fromEntries(Object.entries(p).map(([k, v]) => [k, lit(v)]))]), html };
}

// A letter on the template's colour, as the site's icon.
function iconOf(name, palette) {
  const letter = (String(name || "").trim().match(/[\p{L}\d]/u) || ["•"])[0].toUpperCase();
  const bg = palette["--c-primary"] || "#111111";
  const fg = palette["--c-on-primary"] || "#ffffff";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><text x="32" y="44" font-family="Georgia,serif" font-size="36" font-weight="700" text-anchor="middle" fill="${fg}">${esc(letter)}</text></svg>`;
  return `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(svg)}"/>`;
}

// What a search engine or a browser without scripts gets: the facts, plainly.
function plainFacts(biz, meta, site) {
  const d = site.data || {};
  const lines = [`<h1>${esc(biz.name)}</h1>`, `<p>${esc(meta.description)}</p>`];
  if (biz.address) lines.push(`<p>${esc(biz.address)}</p>`);
  if (biz.phone) lines.push(`<p><a href="tel:${esc(biz.phone.replace(/[^\d+]/g, ""))}">${esc(biz.phone)}</a></p>`);
  if (biz.email) lines.push(`<p><a href="mailto:${esc(biz.email)}">${esc(biz.email)}</a></p>`);
  if (d.hours) lines.push(`<p>${esc(d.hours).replace(/\n/g, "<br/>")}</p>`);
  return `<noscript><main style="max-width:40rem;margin:0 auto;padding:3rem 1.5rem;font:16px/1.6 system-ui,sans-serif">${lines.join("")}</main></noscript>`;
}

const OPEN_DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
function jsonLd(biz, meta, site) {
  const data = { "@context": "https://schema.org", "@type": "LocalBusiness", name: biz.name, description: meta.description };
  if (biz.address) data.address = biz.address;
  if (biz.phone) data.telephone = biz.phone;
  if (biz.email) data.email = biz.email;
  if (site.url) data.url = site.url;
  const hours = (biz.hours || []).flatMap((h) => h.ranges.map((r) => `${OPEN_DAYS[h.day]} ${r.from}-${r.to}`));
  if (hours.length) data.openingHours = hours;
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

// Before the template's scripts. In an <iframe srcdoc> (the app's previews)
// the page has no address of its own: the router's URL and history calls are
// given one. And the one error React reports when it finds an empty body and
// draws the page itself is kept out of the console. The templates' scripts
// also report each visit to /api/events, which a site does not have: those
// calls are answered here and never leave the page.
const SHIM = `<script>(function(){try{new URL(location.pathname+location.search,location.origin)}catch(e){var U=window.URL;window.URL=new Proxy(U,{construct:function(t,a){try{return new t(...a)}catch(e){return new t(String(a[0]==null?"/":a[0]).replace(/^about:srcdoc/,"/"),"https://site.invalid")}}});["replaceState","pushState"].forEach(function(k){var o=history[k];history[k]=function(){try{return o.apply(this,arguments)}catch(e){}}})}window.addEventListener("error",function(e){if(/Minified React error #(418|423|425)/.test(e.message||""))e.preventDefault()});var ev=function(u){try{return String(u&&u.url||u).split("?")[0].slice(-11)==="/api/events"}catch(e){return false}};try{var sb=navigator.sendBeacon;if(sb)navigator.sendBeacon=function(u){return ev(u)?true:sb.apply(navigator,arguments)}}catch(e){}var ft=window.fetch;if(ft)window.fetch=function(u){if(ev(u))return Promise.resolve(new Response(null,{status:204}));return ft.apply(this,arguments)}})()</script>`;

// Where a link goes when the business has nothing for it; hidden by the style sheet.
const NOWHERE = "#_";
// The demonstration's legal line ("Site de démonstration, restaurant fictif.").
export const isLegal = (slot) => /^contact\.legal/.test(slot.id) || /site de démonstration|fictif|fictive/i.test(slot.d);
// Slots a fill may write: not the facts, not the legal line.
export const writableSlots = (tpl) => tpl.slots.filter((s) => !s.f && !isLegal(s));
// A text that is a price of the demonstration ("19,00 €", "dès 45 €").
export const isPrice = (slot) => typeof slot.d === "string" && slot.d.length <= 28 && /\d/.test(slot.d) && /€|\beuros?\b/i.test(slot.d);
// A text that states a rating or a number of reviews ("★ 4,9 · 287 avis").
const RATING = /★|\b[1-5][,.]\d\s*(\/|sur)\s*5\b|\b\d\s*\/\s*5\b|\b\d[\d\s.,]*\s*avis\b/i;
const RATING_LABEL = /\bavis\s+(google|clients?|vérifiés?)\b/i;
export const isRating = (text) => typeof text === "string" && (RATING.test(text) || (text.length <= 30 && RATING_LABEL.test(text)));
// The texts of a demonstration that are nobody's: its ratings, and the
// reviews of its invented customers (their name, their words, their date).
const demoOnly = new WeakMap();
const inventedSlots = (tpl) => {
  if (!demoOnly.has(tpl)) {
    const reviews = new Set(tpl.sections.filter((s) => s.type === "reviews").map((s) => s.id));
    demoOnly.set(tpl, new Set(tpl.slots.filter((s) => !s.f && (isRating(s.d) || (reviews.has(s.s) && /\.items\./.test(s.id)))).map((s) => s.id)));
  }
  return demoOnly.get(tpl);
};
// What a slot shows when nothing was written for it: the demonstration's
// text, except what only the business itself can state.
export const defaultText = (slot, bind, tpl = null) => (isPrice(slot) || (tpl && inventedSlots(tpl).has(slot.id)) ? "" : bind(slot.d));
export const isColor = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

const cssId = (id) => String(id).replace(/[^A-Za-z0-9_-]/g, (c) => `\\${c}`);

// The ids of a template's slots, numbers, pictures and sections, for checking
// what a fill names.
export const templateIndex = (tpl) => ({
  slots: new Map(tpl.slots.map((s) => [s.id, s])),
  numbers: new Map(tpl.numbers.map((n) => [n.id, n])),
  media: new Map(tpl.media.map((m) => [m.id, m])),
  sections: new Map(tpl.sections.map((s) => [s.id, s])),
});

// Customer reviews are left out until the fill says they are the business's
// own (`shown`): a template's are invented.
export const hiddenSections = (tpl, fill = {}) => {
  const shown = new Set(Array.isArray(fill.shown) ? fill.shown : []);
  const out = new Set(Array.isArray(fill.hidden) ? fill.hidden : []);
  for (const s of tpl.sections) if (s.type === "reviews" && !shown.has(s.id)) out.add(s.id);
  for (const s of tpl.sections) if (s.keep) out.delete(s.id);
  return out;
};
// The business of a site as its template holds it, and the swap of the
// demonstration's name, city, phone… for its own in a text.
export function businessContext(tpl, site, fill = {}) {
  const biz = businessOf(tpl.demo, site, fill.values && typeof fill.values === "object" ? fill.values : {});
  return { biz, bind: binder(tpl.demo, biz) };
}

// The "preview" bar of a site not online yet. Drawn by a script: the page is
// drawn by React, which keeps only what it wrote in <body>.
const barScript = (label, href) => `<script>(function(){var a;function put(){if(!document.body)return;if(!a){a=document.createElement("a");a.href=${JSON.stringify(href)};a.target="_blank";a.rel="noopener";a.textContent=${JSON.stringify(label)};a.style.cssText="position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:2147483647;display:inline-flex;align-items:center;min-height:36px;padding:8px 16px;border-radius:999px;background:rgba(10,10,11,.92);color:#fff;font:500 13px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;text-decoration:none;box-shadow:0 0 0 1px rgba(255,255,255,.12),0 8px 24px rgba(0,0,0,.35);white-space:nowrap;max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis"}if(a.parentNode!==document.body)document.body.appendChild(a)}put();new MutationObserver(put).observe(document.documentElement,{childList:true,subtree:true});})()</script>`;

// site: { data, trade, tradeName, url }. `bar` ({ label, href }) adds the
// preview bar. Returns the HTML document.
export function renderTemplate(tpl, site, fill = {}, { bar = null } = {}) {
  const values = fill.values && typeof fill.values === "object" ? fill.values : {};
  const numbers = fill.numbers && typeof fill.numbers === "object" ? fill.numbers : {};
  const media = fill.media && typeof fill.media === "object" ? fill.media : {};
  const hidden = hiddenSections(tpl, fill);
  const rows = JSON.parse(JSON.stringify(tpl.rows));
  const biz = businessOf(tpl.demo, site, values);
  const bind = binder(tpl.demo, biz);
  const year = new Date().getFullYear();

  for (const slot of tpl.slots) {
    let value;
    if (slot.f) value = biz[slot.f] ?? "";
    else if (isLegal(slot)) value = `© ${year} ${biz.name}`;
    else value = typeof values[slot.id] === "string" ? values[slot.id] : defaultText(slot, bind, tpl);
    for (const at of slot.at) setAt(rows, at, rows[at[0]][1] === "t" ? value : lit(value));
  }
  // A number of the demonstration (a price, a rating) is not this business's:
  // without one of its own, it is emptied.
  for (const n of tpl.numbers) {
    const value = typeof numbers[n.id] === "number" && Number.isFinite(numbers[n.id]) ? numbers[n.id] : null;
    for (const at of n.at) setAt(rows, at, value);
  }
  for (const m of tpl.media) {
    const url = media[m.id];
    if (typeof url !== "string" || !/^https:\/\//.test(url)) continue;
    for (const at of m.at) { const entry = getAt(rows, at); if (entry && typeof entry === "object") { entry.url = url; if (typeof fill.alts?.[m.id] === "string") entry.alt = fill.alts[m.id]; } }
  }
  for (const d of tpl.derived || []) setAt(rows, d.at, null);
  for (const at of tpl.biz) setAt(rows, at, { ...biz });
  // Links written in the data go to this business, or nowhere (and are hidden).
  const tel = biz.phone ? `tel:${biz.phone.replace(/[^\d+]/g, "")}` : "";
  const mail = biz.email ? `mailto:${biz.email}` : "";
  let social = biz.socials?.[0]?.href || "";
  for (const link of tpl.links || []) {
    let href = link.kind === "tel" ? tel || mail : link.kind === "mailto" ? mail || tel : social;
    if (link.kind === "social") social = "";
    setAt(rows, link.at, href || NOWHERE);
  }
  const css = [];
  for (const s of tpl.sections) {
    if (!hidden.has(s.id)) continue;
    for (const at of s.flags) setAt(rows, at, false);
    for (const at of s.nodes) setAt(rows, at, null);
    css.push(`#${cssId(s.id)},a[href="#${s.id}"]{display:none!important}`);
  }
  const meta = metaOf(site, biz, values);
  if (tpl.meta !== null && tpl.meta !== undefined) {
    const keep = rows[tpl.meta][2].filter((el) => Array.isArray(el) && typeof el[1] === "string" && el[1].startsWith("$"));
    rows[tpl.meta][2] = [...meta.rows, ...keep];
  }

  const flight = JSON.stringify([1, serializeStored(rows)]).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

  // Links the facts cannot fill (no phone, no email) are taken away rather
  // than left dead.
  css.push(`a[href="tel:"],a[href="mailto:"],a[href="${NOWHERE}"]{display:none!important}`);
  if (!biz.hours.length) css.push('[data-edit-id^="business.hours"]{display:none!important}');
  // The palette sits on the page's root element: a changed colour wins over it.
  const colors = Object.entries(fill.colors && typeof fill.colors === "object" ? fill.colors : {}).filter(([k, v]) => k in tpl.palette && isColor(v));
  if (colors.length) css.push(`[style*="--c-"]{${colors.map(([k, v]) => `${k}:${v}!important`).join(";")}}`);
  const palette = { ...tpl.palette, ...Object.fromEntries(colors) };
  const head = `${meta.html}${iconOf(biz.name, palette)}<style>html{background:${palette["--c-bg"] || "#ffffff"}}${css.join("")}</style>${jsonLd(biz, meta, site)}${SHIM}${tpl.html.head}`;
  return `${tpl.html.open}<head>${head}</head>${tpl.html.body}${plainFacts(biz, meta, site)}${tpl.html.before}<script>self.__next_f.push(${flight})</script>${tpl.html.after}${bar ? barScript(bar.label, bar.href) : ""}</body></html>`;
}
