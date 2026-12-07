// Reads what is being written for a site (often cut mid-word) and pulls out
// what the chat column shows: the colours, the fonts, the sections, a few
// plain facts about the page, and how far the writing has got. A site made
// from a template is read from its texts (analyzeFill); a page written whole,
// as sites were before the templates, from its HTML (analyzeHtml).

export const TYPICAL_SIZE = 45000;

const GENERIC_FONTS = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-sans-serif", "ui-serif", "ui-monospace", "ui-rounded", "inherit", "initial", "unset", "revert", "emoji", "math", "fangsong", "-apple-system", "blinkmacsystemfont", "segoe ui", "roboto", "helvetica", "helvetica neue", "arial", "apple color emoji", "segoe ui emoji", "noto color emoji", "georgia", "times", "times new roman", "courier new"]);

const SECTION_NAMES = [
  [/^(hero|accueil|home|top|intro|header|banner)/, "Accueil"],
  [/(service|soin|prestation|offre|menu|carte|produit|specialit|formule|tarif|price|pricing)/, null],
  [/(about|propos|histoire|story|nous|qui|maison|atelier)/, "À propos"],
  [/(galer|gallery|photo|portfolio|realisation|work)/, "Galerie"],
  [/(review|avis|temoign|testimonial|clients?)/, "Avis"],
  [/(hour|horaire|ouverture|schedule)/, "Horaires"],
  [/(team|equipe)/, "L'équipe"],
  [/(faq|question)/, "Questions"],
  [/(contact|reserv|booking|rdv|rendez|visit|acces|access|map|plan|location|trouver|find)/, "Contact"],
  [/(footer|pied)/, "Pied de page"],
];
const SERVICE_LABELS = [[/(menu|carte)/, "La carte"], [/(tarif|price|pricing|formule)/, "Tarifs"], [/(produit|product)/, "Produits"], [/soin/, "Soins"], [/.*/, "Services"]];

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç", ecirc: "ê", ocirc: "ô", hellip: "…", mdash: "—", ndash: "–", laquo: "«", raquo: "»" };
export function plainText(s) {
  return String(s || "")
    .replace(/<[^>]*>?/g, " ")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
      if (e[0] === "#") {
        const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : " ";
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function humanId(id) {
  const k = fold(id).replace(/[^a-z0-9]+/g, "");
  if (!k) return "";
  for (const [re, label] of SECTION_NAMES) {
    if (!re.test(k)) continue;
    if (label) return label;
    for (const [re2, l2] of SERVICE_LABELS) if (re2.test(k)) return l2;
  }
  const words = String(id).replace(/[-_]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : "";
}

const normHex = (h) => {
  let x = h.toLowerCase();
  if (x.length === 4) x = `#${x[1]}${x[1]}${x[2]}${x[2]}${x[3]}${x[3]}`;
  if (x.length === 9) x = x.slice(0, 7);
  return x.length === 7 ? x : "";
};

// Unclosed blocks count: a <style> still being written is CSS already.
function blocks(html, tag) {
  const out = [];
  const re = new RegExp(`<${tag}\\b[^>]*>`, "gi");
  let m;
  while ((m = re.exec(html))) {
    const from = m.index + m[0].length;
    const end = html.toLowerCase().indexOf(`</${tag}`, from);
    out.push({ start: m.index, text: html.slice(from, end === -1 ? html.length : end), closed: end !== -1 });
    if (end === -1) break;
    re.lastIndex = end;
  }
  return out;
}

function firstFamily(value, vars) {
  let v = String(value || "").trim();
  const ref = v.match(/^var\(\s*(--[\w-]+)/);
  if (ref && vars[ref[1]]) v = vars[ref[1]];
  for (const part of v.split(",")) {
    const name = part.trim().replace(/^["']|["']$/g, "").replace(/!important/, "").trim();
    if (!name || name.startsWith("var(")) continue;
    if (GENERIC_FONTS.has(name.toLowerCase())) return "";
    return name.length > 40 ? "" : name;
  }
  return "";
}

export function analyzeHtml(html, business = null) {
  const src = String(html || "");
  const low = src.toLowerCase();
  const styles = blocks(src, "style");
  const scripts = blocks(src, "script");
  const css = styles.map((b) => b.text).join("\n");

  // ---- colours: custom properties first (their names say what they are for),
  // then the other hex colours of the CSS by use.
  const vars = {};
  const palette = [];
  const seen = new Set();
  // Only finished declarations: "--rose: #B4" mid-stream is not a colour yet.
  const varRe = /(--[\w-]+)\s*:\s*([^;}\n]+)(?=[;}\n])/g;
  let m;
  while ((m = varRe.exec(css))) {
    vars[m[1]] = m[2].trim();
    const hex = (m[2].match(/#[0-9a-fA-F]{3,8}\b/) || [])[0];
    const h = hex && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex) ? normHex(hex) : "";
    if (h && !seen.has(h)) { seen.add(h); palette.push({ name: m[1], hex: h }); }
  }
  if (palette.length < 6) {
    const counts = new Map();
    const hexRe = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?=[^0-9a-zA-Z_-])/g;
    while ((m = hexRe.exec(css))) {
      const h = normHex(m[0]);
      if (h && !seen.has(h)) counts.set(h, (counts.get(h) || 0) + 1);
    }
    [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6 - palette.length).forEach(([hex]) => { seen.add(hex); palette.push({ name: "", hex }); });
  }

  // ---- fonts: the Google Fonts link, then font-family declarations.
  const fonts = [];
  const addFont = (f) => { const n = f.replace(/\+/g, " ").trim(); if (n && !fonts.some((x) => x.toLowerCase() === n.toLowerCase())) fonts.push(n); };
  const gf = /fonts\.googleapis\.com\/css2?\?([^"'\s>]+)(?=["'\s>])/gi;
  while ((m = gf.exec(src))) {
    for (const fam of m[1].split("&")) {
      const v = fam.match(/^family=([^:&]+)/);
      if (v) { try { addFont(decodeURIComponent(v[1])); } catch { addFont(v[1]); } }
    }
  }
  const ff = /font-family\s*:\s*([^;}\n]+)(?=[;}\n])/gi;
  while ((m = ff.exec(css))) { const f = firstFamily(m[1], vars); if (f) addFont(f); }
  for (const [k, v] of Object.entries(vars)) if (/font|family|serif|sans|display|heading|body/i.test(k)) { const f = firstFamily(v, vars); if (f && !/^\d/.test(f)) addFont(f); }

  // ---- sections, in the order they are written.
  const bodyAt = low.search(/<body\b/);
  const body = bodyAt === -1 ? "" : src.slice(bodyAt);
  const navLabels = {};
  const navRe = /<a\b[^>]*href\s*=\s*["']#([\w-]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  while ((m = navRe.exec(body))) {
    const t = plainText(m[2]);
    if (t && t.length <= 28 && !navLabels[m[1]]) navLabels[m[1]] = t;
  }
  const sections = [];
  const secRe = /<(section|header|footer|main)\b([^>]*)>/gi;
  const used = new Set();
  const positions = [];
  while ((m = secRe.exec(body))) positions.push({ tag: m[1].toLowerCase(), attrs: m[2], at: m.index, end: m.index + m[0].length });
  positions.forEach((p, i) => {
    if (p.tag === "main") return;
    const id = (p.attrs.match(/\bid\s*=\s*["']([^"']+)["']/i) || [])[1] || "";
    const next = positions[i + 1]?.at ?? body.length;
    const chunk = body.slice(p.end, next);
    const heading = (chunk.match(/<h[12]\b[^>]*>([\s\S]*?)(?:<\/h[12]>|$)/i) || [])[1];
    // A header that is only the menu bar is not a section of the page.
    if (p.tag === "header" && !id && !heading) return;
    const isTop = /^(hero|accueil|home|top|intro|banner)/i.test(fold(id)) || (p.tag === "header" && sections.length === 0);
    let label = isTop ? "Accueil" : (id && navLabels[id]) || (id && humanId(id)) || "";
    if (!label && p.tag === "header") label = "Accueil";
    if (!label && p.tag === "footer") label = "Pied de page";
    if (!label && heading) label = clip(plainText(heading), 30);
    if (!label) return;
    const key = id || label;
    if (used.has(key) || sections.some((s) => s.label === label)) return;
    used.add(key);
    sections.push({ id: key, label });
  });
  if (!sections.length) {
    const h2 = /<h2\b[^>]*>([\s\S]*?)<\/h2>/gi;
    while ((m = h2.exec(body))) {
      const t = clip(plainText(m[1]), 30);
      if (t && !sections.some((s) => s.label === t)) sections.push({ id: t, label: t });
    }
  }

  // ---- where the pen is.
  const lastStyle = styles[styles.length - 1];
  const lastScript = scripts[scripts.length - 1];
  let region = "head";
  if (lastScript && !lastScript.closed) region = "script";
  else if (lastStyle && !lastStyle.closed) region = "style";
  else if (bodyAt !== -1) region = "body";
  const bodyClosed = low.includes("</body");
  const htmlClosed = low.includes("</html");

  // ---- plain facts, for the style checklist.
  const text = fold(plainText(body.replace(/<(script|style)\b[\s\S]*?(<\/\1>|$)/gi, " ")));
  const name = fold(business?.name || "");
  const phoneDigits = String(business?.phone || "").replace(/\D/g, "").slice(-8);
  const facts = {
    palette: palette.length >= 2,
    fonts: fonts.length >= 1,
    responsive: /@media\b[^{]*(max|min)-width/i.test(css),
    motion: /@keyframes|intersectionobserver|animation\s*:|transition\s*:/i.test(css + scripts.map((s) => s.text).join("\n")),
    call: /href\s*=\s*["']tel:/i.test(body) || (phoneDigits.length >= 8 && body.replace(/\D/g, "").includes(phoneDigits)),
    name: name.length > 1 && text.includes(name),
    address: !!business?.city && text.includes(fold(business.city)),
    reviews: sections.some((s) => s.label === "Avis" || /avis|temoign|review/i.test(s.id)) || /<blockquote\b/i.test(body),
  };

  // 0 reads the listing, 1 the brand, 2 the words, 3 the sections, 4 the end.
  const progress = src.length / TYPICAL_SIZE;
  let stage = 0;
  if (src.length) stage = 1;
  if (bodyAt !== -1 && region !== "style") stage = 2;
  if (stage === 2 && sections.length >= 3) stage = 3;
  if (stage >= 2 && (bodyClosed || htmlClosed || (region === "script" && sections.length >= 3) || (sections.length >= 3 && progress >= 0.9))) stage = 4;

  const lines = src ? src.split("\n").length : 0;
  return { palette: palette.slice(0, 8), fonts: fonts.slice(0, 4), sections: sections.slice(0, 12), region, stage, facts, length: src.length, lines, hasStyle: styles.length > 0, styleClosed: !!lastStyle?.closed, hasScript: scripts.length > 0, scriptClosed: !!lastScript?.closed, bodyStarted: bodyAt !== -1, bodyClosed };
}

// The texts of a template site as they stream in: one JSON object whose keys
// are "<section id>.<what>" (api/_saas-ai.js). `template` is what the start
// event says of the template: { palette: [hex], sections: [{ id, label }],
// slots: how many texts are expected }. Same shape as analyzeHtml's answer.
export function analyzeFill(text, template = null, business = null, done = false) {
  const src = String(text || "");
  const tpl = template || {};
  const all = Array.isArray(tpl.sections) ? tpl.sections : [];
  const keys = new Set();
  const first = new Map();
  const keyRe = /"([a-z0-9][\w-]*)\.[\w.-]+"\s*:/gi;
  let m;
  while ((m = keyRe.exec(src))) {
    keys.add(m[0]);
    if (!first.has(m[1])) first.set(m[1], m.index);
  }
  // In the order they are written, which is the page's.
  const sections = all.filter((s) => first.has(s.id)).sort((a, b) => first.get(a.id) - first.get(b.id)).map((s) => ({ id: s.id, label: s.label }));
  const expected = Number(tpl.slots) > 0 ? Number(tpl.slots) : 0;
  const closed = done || /\}\s*$/.test(src) && /"hidden"\s*:/.test(src);
  const progress = closed ? 1 : expected ? Math.min(0.97, keys.size / expected) : Math.min(0.97, src.length / 9000);
  const palette = (Array.isArray(tpl.palette) ? tpl.palette : []).map((h) => normHex(String(h))).filter((h, i, list) => h && list.indexOf(h) === i).map((hex) => ({ name: "", hex }));
  const low = fold(src);
  const name = fold(business?.name || "");
  const facts = {
    palette: palette.length >= 2,
    fonts: false,
    responsive: true,
    motion: true,
    call: !!business?.phone,
    name: name.length > 1 && low.includes(name),
    address: !!business?.city && low.includes(fold(business.city)),
    reviews: false,
  };
  let stage = 0;
  if (src.length) stage = 2;
  if (sections.length >= 3) stage = 3;
  if (src.length && (closed || progress >= 0.9)) stage = 4;
  return { palette: palette.slice(0, 8), fonts: [], sections: sections.slice(0, 14), region: "body", stage, facts, length: src.length, lines: src ? src.split("\n").length : 0, hasStyle: false, styleClosed: sections.length >= 2 || closed, hasScript: false, scriptClosed: false, bodyStarted: !!src.length, bodyClosed: closed, progress, written: keys.size, expected, texts: true };
}
