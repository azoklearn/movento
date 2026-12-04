// The studio's site templates, from their exported pages to templates/<id>.json.
//
//   node scripts/build-templates.mjs <exports> [id…]
//
// <exports> holds the pages as they were given: <exports>/apercu/<id>/index.html
// (Next.js static exports whose scripts, styles and media are on a CDN).
//
// A page carries its whole content twice: as HTML, and as the data React
// renders it from (the "flight" payload, in <script>self.__next_f.push(…)).
// Only the second is kept: api/_templates.js writes a business's words into
// that data and serves the page with an empty body, which React then draws by
// itself. Nothing of the demonstration business can be left in the HTML that
// way, because there is no HTML.
//
// What a template file holds:
//   html      the document around the data: <html>, <head> (without the demo's
//             title, description, icons…), <body>, and the scripts in order
//   rows      the payload, row by row: [id, "j", value] | [id, "r", raw] | [id, "t", text]
//   meta      the row that lists <title> and <meta>, rewritten for each site
//   slots     every text of the page: { id, s: section, k: key, d: demo text, at: [[row, …path]],
//             f: the fact it repeats (phone, email, address, name, city), if any }
//   numbers   prices, ratings and counts (numbers, not texts): { id, s, k, d, at }
//   derived   props that repeat a fact of a section (a rating, a review, a figure, an offer): { at, key }
//   links     tel:, mailto: and social links written in the data: { at, kind }
//   media     its pictures and videos: { id, type, d: demo url, alt, at: [[row, …path to the entry]] }
//   sections  { id, type, nodes: where it is drawn, flags: its `visible`, keep }
//   biz       where the business object sits (name, phone, hours…)
//   demo      the demonstration business
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseRows, serializeRows } from "../shared/flight.js";

const OUT = new URL("../templates/", import.meta.url);

// Props that never hold words shown to a visitor.
const SKIP_KEYS = new Set(["className", "style", "href", "src", "id", "type", "rel", "precedence", "crossOrigin", "nonce", "loading", "decoding", "data-edit-id", "parallelRouterKey", "property", "sizes", "as", "fetchPriority", "media", "side", "viewBox", "d", "fill", "stroke", "xmlns", "role", "target", "lang", "charSet", "dangerouslySetInnerHTML", "pattern", "srcSet", "poster", "preload", "width", "height", "strokeWidth", "strokeLinecap", "strokeLinejoin", "key", "variant", "icon", "kind", "align", "tone", "layout", "mode", "position", "direction", "size", "color", "photo", "photos", "image", "images", "video", "slug", "place_id", "sector", "from", "to", "day", "template", "family", "font", "fonts", "palette", "theme", "anchor", "htmlFor", "autoComplete", "inputMode", "method", "action", "tabIndex", "alt", "ctaHref", "links", "primaryCta", "prompt", "url"]);
// Numbers that state a fact about the business: a price, a rating, a number
// of reviews (not the number of frames of a scroll film, also a `count`).
const isFactNumber = (key, at) => key === "price" || key === "rating" || (key === "count" && !at.includes("sequence"));
const DERIVED_FACTS = new Set(["rating", "proof", "review", "stat", "offer"]);
const SOCIAL_LINK = /^https?:\/\/(?:www\.)?(?:instagram|facebook|tiktok|pinterest|vimeo|youtube|linkedin|twitter|x|threads|snapchat)\.[a-z.]+\//i;
// Head tags of the demonstration, written again for each site.
const HEAD_DROP = /<title>[\s\S]*?<\/title>|<meta (?:name|property)="(?:description|application-name|author|keywords|creator|publisher|robots|og:[^"]*|twitter:[^"]*)"[^>]*\/?>|<link rel="(?:author|manifest|canonical|icon|apple-touch-icon|shortcut icon)"[^>]*\/?>/g;
const TYPE_BY_ID = [[/bandeau|marquee/, "marquee"], [/final/, "cta"], [/galerie|gallery|images/, "gallery"], [/carte|ardoise|menu|tarifs/, "menu"], [/avis/, "reviews"], [/questions|faq/, "faq"]];

const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const isBiz = (o) => o && typeof o === "object" && !Array.isArray(o) && typeof o.name === "string" && ("sector" in o || "place_id" in o) && ("phone" in o || "address" in o);
const isSectionObj = (o) => o && typeof o === "object" && !Array.isArray(o) && typeof o.id === "string" && typeof o.type === "string" && typeof o.visible === "boolean";
const isEl = (v) => Array.isArray(v) && v[0] === "$" && typeof v[1] === "string" && v.length >= 4;

function flightOf(html) {
  let out = "";
  for (const m of html.matchAll(/<script>self\.__next_f\.push\((\[.*?\])\)<\/script>/gs)) { const a = JSON.parse(m[1]); if (a[0] === 1) out += a[1]; }
  return out;
}

export function buildTemplate(id, html) {
  const flight = flightOf(html);
  const rows = parseRows(flight);
  if (serializeRows(rows) !== flight) throw new Error(`${id}: the payload does not survive a round trip`);
  const idx = new Map();
  rows.forEach((r, i) => { if (!idx.has(r.id) || rows[idx.get(r.id)].kind === "raw") idx.set(r.id, i); });

  // What the exported HTML shows, to tell words from settings.
  const bodyAt = html.indexOf("<body");
  const shown = html.slice(bodyAt).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
  const texts = new Set();
  for (const m of shown.matchAll(/>([^<]+)</g)) texts.add(unesc(m[1]).trim());
  const attrs = new Set();
  for (const m of shown.matchAll(/\s(?:aria-label|title|placeholder|value)="([^"]*)"/g)) attrs.add(unesc(m[1]).trim());
  const flat = unesc(shown.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "\u0001")).replace(/\s+/g, " ");
  const joined = flat.replace(/\u0001+/g, "");
  const htmlIds = new Set([...shown.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

  const leaves = [];
  const numbers = [];
  const links = [];
  const derived = [];
  const sections = new Map();
  const biz = [];
  const visited = new Set();
  let meta = null;
  const section = (sid, type) => {
    if (!sections.has(sid)) sections.set(sid, { id: sid, type: type || "", nodes: [], flags: [] });
    const s = sections.get(sid);
    if (!s.type && type) s.type = type;
    return s;
  };
  const walk = (v, loc, ctx, key) => {
    if (typeof v === "string") {
      const m = /^\$L?([0-9a-f]+)$/.exec(v);
      if (m && idx.has(m[1])) {
        const ri = idx.get(m[1]);
        const r = rows[ri];
        if (r.kind === "T") leaves.push({ v: r.text, at: [ri], ctx, key });
        else if (r.kind === "json" && !visited.has(ri)) { visited.add(ri); walk(r.value, [ri], ctx, key); }
        return;
      }
      if (!ctx.biz && /^(tel|mailto):/.test(v)) links.push({ at: loc, kind: v.startsWith("tel:") ? "tel" : "mailto" });
      else if (!ctx.biz && SOCIAL_LINK.test(v)) links.push({ at: loc, kind: "social" });
      leaves.push({ v, at: loc, ctx, key });
      return;
    }
    if (typeof v === "number") {
      if (isFactNumber(key, loc) && !ctx.biz) numbers.push({ v, at: loc, ctx, key });
      return;
    }
    if (Array.isArray(v)) {
      if (isEl(v)) {
        const p = v[3] && typeof v[3] === "object" ? v[3] : {};
        const c = { ...ctx, edit: null, editPart: undefined, objPath: null, objBase: null };
        const sid = typeof p.section?.id === "string" ? p.section.id : typeof p.id === "string" && htmlIds.has(p.id) ? p.id : null;
        if (sid && !ctx.section) {
          c.section = sid;
          section(sid, p.section?.type).nodes.push(loc);
        }
        const e = p["data-edit-id"];
        if (typeof e === "string" && e && !e.startsWith("$")) c.edit = e;
        if (v[1] === "title" && loc.length === 2) meta = loc[0];
        for (const [k, x] of Object.entries(p)) {
          if (k === "style") continue;
          // A component handed a rating, a review, a figure or an offer of its
          // own (the hero's "4,9 · 312 avis" badge): a fact, taken away whole.
          if (x && typeof x === "object" && !Array.isArray(x) && !isSectionObj(x) && !isBiz(x) && DERIVED_FACTS.has(k)) derived.push({ at: [...loc, 3, k], key: k });
          walk(x, [...loc, 3, k], k === "children" ? c : { ...c, edit: null }, k);
        }
        return;
      }
      v.forEach((x, i) => {
        let c = ctx;
        if (ctx.objPath) c = { ...ctx, objPath: [...ctx.objPath, x && typeof x === "object" && !Array.isArray(x) && typeof x.id === "string" ? x.id : String(i)] };
        else if (ctx.edit && v.length > 1) c = { ...ctx, editPart: i };
        walk(x, [...loc, i], c, key);
      });
      return;
    }
    if (v && typeof v === "object") {
      let c = ctx;
      if (isBiz(v)) { biz.push({ at: loc, v }); c = { ...ctx, biz: true }; }
      else if (isSectionObj(v)) {
        section(v.id, v.type).flags.push([...loc, "visible"]);
        c = { ...ctx, section: ctx.section || v.id, objBase: v.id, objPath: [] };
      }
      for (const [k, x] of Object.entries(v)) {
        if (k === "style") continue;
        walk(x, [...loc, k], c.objPath ? { ...c, objPath: [...c.objPath, k] } : c, k);
      }
    }
  };
  // From the rows nobody points to, in the payload's order.
  const referenced = new Set();
  for (const r of rows) if (r.kind === "json") for (const m of JSON.stringify(r.value).matchAll(/"\$L?([0-9a-f]+)"/g)) if (idx.has(m[1])) referenced.add(idx.get(m[1]));
  rows.forEach((r, i) => { if (r.kind === "json" && !referenced.has(i) && !visited.has(i)) { visited.add(i); walk(r.value, [i], { section: null }, ""); } });
  if (!biz.length) throw new Error(`${id}: no business object`);
  const demo = biz[0].v;

  // ---- words, not settings ----
  const visible = (s) => {
    const t = s.trim();
    if (texts.has(t) || attrs.has(t)) return true;
    const one = t.replace(/\s+/g, " ");
    return (t.length >= 10 || /\s/.test(t)) && (flat.includes(one) || joined.includes(one));
  };
  const wild = (l) => l.at.map((p) => (typeof p === "number" ? "*" : p)).join(".");
  const inMeta = (l) => l.at[0] === meta;
  const candidates = leaves.filter((l) => {
    const v = l.v;
    if (l.ctx.biz || inMeta(l)) return false;
    if (!v || !v.trim() || v.startsWith("$") || /^(https?:)?\/\//.test(v) || v.startsWith("/") || /^#[0-9a-fA-F]{3,8}$/.test(v) || /^(tel|mailto):/.test(v)) return false;
    if (SKIP_KEYS.has(l.key) && !l.ctx.edit) return false;
    return /[A-Za-zÀ-ÿ0-9]/.test(v);
  });
  const shownPaths = new Set(candidates.filter((l) => visible(l.v)).map(wild));
  const content = candidates.filter((l) => l.ctx.edit || l.ctx.objPath || visible(l.v) || (shownPaths.has(wild(l)) && /\s/.test(l.v)));

  // ---- one slot per text ----
  // A text has a name when the template gives it one (data-edit-id, or its
  // place in a section's object). The others are named after their section and
  // their value: the same words in the same section are one slot.
  const slots = new Map();
  const named = new Map();
  const unnamed = [];
  for (const l of content) {
    let sid = null;
    if (l.ctx.edit) sid = l.ctx.edit.replace(/@.*$/, "") + (l.ctx.editPart !== undefined ? `#${l.ctx.editPart}` : "");
    else if (l.ctx.objPath) sid = [l.ctx.objBase, ...l.ctx.objPath].join(".");
    if (!sid) { unnamed.push(l); continue; }
    if (slots.has(sid) && slots.get(sid).d !== l.v) { let k = 2; while (slots.has(`${sid}~${k}`) && slots.get(`${sid}~${k}`).d !== l.v) k++; sid = `${sid}~${k}`; }
    if (!slots.has(sid)) { slots.set(sid, { id: sid, s: l.ctx.section || "page", k: l.key, d: l.v, at: [] }); named.set(`${l.ctx.section || "page"}\u0000${l.v}`, sid); }
    slots.get(sid).at.push(l.at);
  }
  const counters = new Map();
  for (const l of unnamed) {
    const sec = l.ctx.section || "page";
    const byValue = `${sec}\u0000${l.v}`;
    let sid = named.get(byValue);
    if (!sid) {
      const base = `${sec}.${l.key && l.key !== "children" ? l.key : "text"}`;
      const n = (counters.get(base) || 0) + 1;
      counters.set(base, n);
      sid = `${base}~${n}`;
      named.set(byValue, sid);
      slots.set(sid, { id: sid, s: sec, k: l.key, d: l.v, at: [] });
    }
    slots.get(sid).at.push(l.at);
  }

  // ---- pictures ----
  // Every picture is an entry { id, url, type, alt } of a media library handed
  // to the components; the same entry can sit in several rows.
  const media = new Map();
  const findMedia = (v, at) => {
    if (Array.isArray(v)) v.forEach((x, i) => findMedia(x, [...at, i]));
    else if (v && typeof v === "object") {
      if (typeof v.id === "string" && typeof v.url === "string" && typeof v.type === "string" && "alt" in v && /^https:\/\//.test(v.url)) {
        const mid = v.id.replace(/^demo-/, "");
        if (!media.has(mid)) media.set(mid, { id: mid, type: v.type, d: v.url, alt: v.alt || "", at: [] });
        if (media.get(mid).d === v.url) media.get(mid).at.push(at);
        return;
      }
      for (const [k, x] of Object.entries(v)) findMedia(x, [...at, k]);
    }
  };
  rows.forEach((r, i) => { if (r.kind === "json") findMedia(r.value, [i]); });

  // What a picture shows is written under it in places: its alt is a text too.
  for (const m of media.values()) {
    if (!m.alt || !/[A-Za-zÀ-ÿ]/.test(m.alt)) continue;
    const at = m.at.map((a) => [...a, "alt"]);
    for (const l of leaves) if (l.key === "alt" && l.v === m.alt && !l.ctx.biz) at.push(l.at);
    const seenAt = new Set();
    slots.set(`media.${m.id}.alt`, { id: `media.${m.id}.alt`, s: "media", k: "alt", d: m.alt, at: at.filter((a) => { const k = a.join("."); if (seenAt.has(k)) return false; seenAt.add(k); return true; }) });
  }
  // A slot that only repeats a fact (the phone number on a button) follows the fact.
  const facts = [["phone", demo.phone], ["email", demo.email], ["address", demo.address], ["name", demo.name], ["city", demo.city]];
  for (const slot of slots.values()) {
    const f = facts.find(([, v]) => v && slot.d.trim() === String(v).trim());
    if (f) slot.f = f[0];
  }

  const nums = new Map();
  let loose = 0;
  for (const n of numbers) {
    const nid = n.ctx.objPath ? [n.ctx.objBase, ...n.ctx.objPath].join(".") : `${n.ctx.section || "page"}.${n.key}~${++loose}`;
    if (!nums.has(nid)) nums.set(nid, { id: nid, s: n.ctx.section || "page", k: n.key, d: n.v, at: [] });
    nums.get(nid).at.push(n.at);
  }

  // ---- sections ----
  // A section drawn by a node of the payload is hidden by emptying that node,
  // unless another row points inside it ("$14:2:props…"): then only its
  // `visible` flag and the page's style sheet hide it.
  const pointers = [];
  for (const r of rows) if (r.kind === "json") for (const m of JSON.stringify(r.value).matchAll(/"\$([0-9a-f]+):([^"]+)"/g)) pointers.push(`${m[1]}:${m[2]}`);
  // A path as React writes it: the props of an element are "props", not 3.
  const pointerPath = (at) => {
    let v = rows[at[0]].value;
    const out = [rows[at[0]].id];
    for (const p of at.slice(1)) { out.push(isEl(v) && p === 3 ? "props" : p); v = v?.[p]; }
    return out.join(":");
  };
  const outSections = [...sections.values()].map((s) => {
    const type = s.type || (TYPE_BY_ID.find(([re]) => re.test(s.id)) || [])[1] || "featured";
    const nodes = s.nodes.filter((at) => !pointers.some((p) => `${p}:`.startsWith(`${pointerPath(at)}:`)));
    return { id: s.id, type, nodes, flags: s.flags, keep: type === "hero" };
  });

  // ---- the document around the data ----
  const headAt = html.indexOf("<head>");
  const headEnd = html.indexOf("</head>");
  const bodyOpenEnd = html.indexOf(">", bodyAt) + 1;
  const head = html.slice(headAt + 6, headEnd).replace(HEAD_DROP, "");
  const scripts = (html.slice(bodyOpenEnd, html.lastIndexOf("</body>")).match(/<script\b[^>]*>[\s\S]*?<\/script>/g) || []);
  const before = [];
  const after = [];
  let seen = false;
  for (const s of scripts) {
    if (/^<script>self\.__next_f\.push\(\[1,/.test(s)) { seen = true; continue; }
    (seen ? after : before).push(s);
  }
  const root = rows.find((r) => r.kind === "json" && /"--c-primary"/.test(r.body));
  const palette = {};
  if (root) for (const m of root.body.matchAll(/"(--c-[a-z-]+)":"([^"]+)"/g)) if (!(m[1] in palette)) palette[m[1]] = m[2];

  return {
    id,
    html: { open: html.slice(0, headAt), head, body: html.slice(bodyAt, bodyOpenEnd), before: before.join(""), after: after.join("") },
    rows: rows.map((r) => (r.kind === "T" ? [r.id, "t", r.text] : r.kind === "json" ? [r.id, "j", r.value] : [r.id, "r", r.body])),
    meta,
    slots: [...slots.values()],
    numbers: [...nums.values()],
    media: [...media.values()],
    links,
    derived,
    sections: outSections,
    biz: biz.map((b) => b.at),
    demo,
    palette,
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/^.*\//, ""))) {
  const [dir, ...only] = process.argv.slice(2);
  if (!dir) { console.error("usage: node scripts/build-templates.mjs <exports> [id…]"); process.exit(1); }
  mkdirSync(OUT, { recursive: true });
  const ids = readdirSync(join(dir, "apercu")).filter((n) => !only.length || only.includes(n)).sort();
  for (const id of ids) {
    const tpl = buildTemplate(id, readFileSync(join(dir, "apercu", id, "index.html"), "utf8"));
    const json = JSON.stringify(tpl);
    writeFileSync(new URL(`${id}.json`, OUT), json);
    console.log(id.padEnd(11), `${Math.round(json.length / 1024)} KB`, `slots ${tpl.slots.length}`, `numbers ${tpl.numbers.length}`, `media ${tpl.media.length}`, `sections ${tpl.sections.map((s) => `${s.id}:${s.type}${s.nodes.length ? "" : "*"}`).join(" ")}`);
  }
}
