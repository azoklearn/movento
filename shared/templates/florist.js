// "Pétale": fleuriste. Cream paper, sage and blush, a hand-tied bouquet drawn
// in SVG that blooms on load, a herbarium plate and a wreath for the finale.
import { esc, safeUrl, safeColor, telHref, mailHref, mapsHref, lines, initials, photosOf, head } from "./_util.js";
import { SAAS_TRADES } from "../saas-config.js";

const PAPER = "#FAF5EE";
const FOREST = "#1F3A2C";
const DEEP = "#16281E";
const INK = "#1D2B23";
const STEM = "#4A6F52";
const SAGE = "#9DB596";
const SAGE2 = "#7E9C78";
const BLUSH = "#EFC3B7";
const BLUSH2 = "#F7DDD5";
const BLUSHD = "#D89A8B";
const CREAM = "#FFF8EC";
const BUTTER = "#F1CF7E";

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const lum = (h) => { const [r, g, b] = rgb(h).map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const toward = (a, b, bg, min) => { let t = 0, c = a; while (contrast(c, bg) < min && t < 1) { t += 0.05; c = mix(a, b, t); } return c; };

const P = (n) => +n.toFixed(1);
const petal = (l, w) => `M0 0C${P(w)} ${P(-l * 0.18)} ${P(w * 1.04)} ${P(-l * 0.8)} 0 ${P(-l)}C${P(-w * 1.04)} ${P(-l * 0.8)} ${P(-w)} ${P(-l * 0.18)} 0 0Z`;
const ring = (n, l, w, fill, off = 0, line = "") => Array.from({ length: n }, (_, i) => `<path d="${petal(l, w)}" fill="${fill}"${line ? ` stroke="${line}" stroke-width="1.2" stroke-opacity=".35"` : ""} transform="rotate(${P(off + (i * 360) / n)})"/>`).join("");
const dots = (n, rad, r, fill) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `<circle cx="${P(Math.cos(a) * rad)}" cy="${P(Math.sin(a) * rad)}" r="${P(r)}" fill="${fill}"/>`; }).join("");

function peony(r, c) {
  return `${ring(10, r, r * 0.5, c[0], 0, c[3])}${ring(8, r * 0.8, r * 0.46, c[1], 20, c[3])}${ring(7, r * 0.6, r * 0.4, c[2], 8, c[3])}${ring(5, r * 0.38, r * 0.3, c[1], 34, c[3])}<circle r="${P(r * 0.13)}" fill="${c[3]}" opacity=".55"/>`;
}
function anemone(r, c) {
  return `${ring(6, r, r * 0.64, c[0], 0, c[2])}${ring(6, r * 0.84, r * 0.5, c[1], 30)}<circle r="${P(r * 0.27)}" fill="${FOREST}"/>${dots(14, r * 0.37, r * 0.045, FOREST)}<circle r="${P(r * 0.1)}" fill="${SAGE}"/>`;
}
function daisy(r, c) {
  return `${ring(16, r, r * 0.17, c[0], 0, c[1])}${ring(16, r * 0.8, r * 0.15, c[0], 11)}<circle r="${P(r * 0.3)}" fill="${BUTTER}"/>${dots(9, r * 0.17, r * 0.035, "#B98A2E")}`;
}
function tulip(h, c) {
  return `<path d="M0 0C${P(-h * 0.44)} ${P(-h * 0.04)} ${P(-h * 0.5)} ${P(-h * 0.7)} ${P(-h * 0.3)} ${P(-h)}L${P(-h * 0.14)} ${P(-h * 0.76)}L0 ${P(-h * 1.04)}L${P(h * 0.14)} ${P(-h * 0.76)}L${P(h * 0.3)} ${P(-h)}C${P(h * 0.5)} ${P(-h * 0.7)} ${P(h * 0.44)} ${P(-h * 0.04)} 0 0Z" fill="${c[0]}"/><path d="M0 0C${P(-h * 0.22)} ${P(-h * 0.1)} ${P(-h * 0.24)} ${P(-h * 0.6)} 0 ${P(-h * 0.92)}C${P(h * 0.24)} ${P(-h * 0.6)} ${P(h * 0.22)} ${P(-h * 0.1)} 0 0Z" fill="${c[1]}"/>`;
}
function bud(h, c) {
  return `<path d="M0 0C${P(-h * 0.34)} ${P(-h * 0.2)} ${P(-h * 0.22)} ${P(-h * 0.8)} 0 ${P(-h)}C${P(h * 0.22)} ${P(-h * 0.8)} ${P(h * 0.34)} ${P(-h * 0.2)} 0 0Z" fill="${c[0]}"/><g transform="rotate(-24)">${leaf(h * 0.5, h * 0.13, SAGE2)}</g><g transform="rotate(24)">${leaf(h * 0.46, h * 0.12, STEM)}</g>`;
}
function leaf(l, w, fill, vein = "rgba(255,255,255,.35)") {
  return `<path d="${petal(l, w)}" fill="${fill}"/><path d="M0 0Q${P(w * 0.12)} ${P(-l * 0.5)} 0 ${P(-l * 0.92)}" fill="none" stroke="${vein}" stroke-width="1.4" stroke-linecap="round"/>`;
}
function lavender(l, c) {
  let s = "";
  for (let i = 0; i < 9; i++) { const y = l * (0.04 + i * 0.07), w = 3.4 + i * 0.45; s += `<ellipse cx="${P(-w * 0.6)}" cy="${P(y)}" rx="${P(w)}" ry="${P(w * 1.3)}" fill="${c[i % 2]}" transform="rotate(-24 ${P(-w * 0.6)} ${P(y)})"/><ellipse cx="${P(w * 0.6)}" cy="${P(y - 6)}" rx="${P(w)}" ry="${P(w * 1.3)}" fill="${c[(i + 1) % 2]}" transform="rotate(24 ${P(w * 0.6)} ${P(y - 6)})"/>`; }
  return s;
}
// Round eucalyptus leaves along a quadratic stem.
function sprig(x0, y0, cx, cy, x1, y1, n, size, fill) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const t = 0.3 + (0.7 * i) / (n - 1), u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI + (i % 2 ? 90 : -90);
    const r = size * (1 - t * 0.35);
    s += `<g transform="translate(${P(x)} ${P(y)}) rotate(${P(ang)})"><ellipse cx="${P(r * 0.9)}" cy="0" rx="${P(r)}" ry="${P(r * 0.86)}" fill="${fill[i % fill.length]}"/></g>`;
  }
  return s;
}
const angleOf = (x, y, cx, cy) => P((Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90);

// The hand-tied bouquet (viewBox 0 0 600 700, tied at 300,560).
function bouquet(c, small) {
  const T = [300, 560];
  const stems = [
    [176, 92, 250, 340], [452, 118, 380, 330], [96, 262, 210, 420], [520, 330, 410, 440], [360, 140, 320, 360],
    [452, 214, 380, 400], [205, 172, 260, 380], [170, 320, 250, 450], [420, 332, 340, 460], [290, 250, 296, 420], [236, 420, 280, 500],
  ];
  const stemPaths = stems.map(([x, y, cx, cy], i) => `<path class="st" style="--i:${i}" pathLength="1" d="M${T[0]} ${T[1]}Q${cx} ${cy} ${x} ${y}" fill="none" stroke="${STEM}" stroke-width="${i < 2 ? 3 : 4}" stroke-linecap="round"/>`).join("");
  const place = (i, inner, k) => { const [x, y, cx, cy] = stems[i]; return `<g transform="translate(${x} ${y}) rotate(${angleOf(x, y, cx, cy) * (k ?? 0.5)})"><g class="bl" style="--i:${i}">${inner}</g></g>`; };
  const leaves = [[-62, 120, 34, SAGE2], [58, 118, 32, STEM], [-28, 96, 26, SAGE], [30, 92, 24, SAGE2], [-84, 90, 24, STEM], [80, 86, 22, SAGE]]
    .map(([a, l, w, f], i) => `<g transform="translate(${T[0]} ${T[1] - 6}) rotate(${a})"><g class="bl lf" style="--i:${i}">${leaf(l, w, f)}</g></g>`).join("")
    + [[262, 452, -48, 62, SAGE], [342, 446, 46, 58, SAGE2], [236, 392, -72, 50, STEM], [372, 380, 64, 52, SAGE], [306, 410, -8, 46, SAGE2], [282, 470, 20, 40, STEM]]
      .map(([x, y, a, l, f], i) => `<g transform="translate(${x} ${y}) rotate(${a})"><g class="bl lf" style="--i:${i + 3}">${leaf(l, l * 0.3, f)}</g></g>`).join("");
  const cut = [-16, -8, 0, 8, 16].map((d) => `<path d="M${T[0] + d * 0.3} ${T[1]}L${T[0] + d} ${T[1] + 110}" stroke="${STEM}" stroke-width="4" stroke-linecap="round"/>`).join("");
  const bow = `<g transform="translate(${T[0]} ${T[1]})"><path d="M0 0C-30 -34 -78 -26 -66 4C-58 22 -22 12 0 0Z" fill="${c.ribbon}"/><path d="M0 0C30 -34 78 -26 66 4C58 22 22 12 0 0Z" fill="${c.ribbon}"/><path d="M0 0C-12 26 -30 60 -44 86L-30 90C-18 62 -6 30 0 0Z" fill="${c.ribbonDeep}"/><path d="M0 0C10 30 24 62 40 84L52 76C34 54 14 28 0 0Z" fill="${c.ribbonDeep}"/><ellipse rx="13" ry="11" fill="${c.ribbonDeep}"/></g>`;
  const blooms = [
    place(0, lavender(150, [c.lav, c.lav2]), 1),
    place(1, lavender(130, [c.lav2, c.lav]), 1),
    `<g class="bl" style="--i:2">${sprig(T[0], T[1], 210, 420, 96, 262, 9, 15, [SAGE, SAGE2])}</g>`,
    `<g class="bl" style="--i:3">${sprig(T[0], T[1], 410, 440, 520, 330, 8, 14, [SAGE2, SAGE])}</g>`,
    place(4, daisy(44, [CREAM, "#E9DCC6"])),
    place(5, tulip(92, [c.a2, c.a]), 1),
    place(6, bud(58, [BLUSHD])),
    place(7, peony(72, [BLUSH, BLUSH2, "#FBEAE4", BLUSHD])),
    place(8, anemone(64, [c.a3, c.a4, c.a])),
    place(9, peony(96, [c.a, c.a2, c.a3, c.deep])),
    place(10, daisy(34, [CREAM, "#E9DCC6"])),
  ].join("");
  return `<svg class="bouquet${small ? " small" : ""}" viewBox="0 0 600 700" aria-hidden="true"><g class="sway">${cut}${stemPaths}${leaves}${blooms}${bow}</g></svg>`;
}

// One specimen per service card, cycling.
function specimen(i, c) {
  const k = i % 6;
  const stem = (h, bend = 0) => `<path d="M60 150Q${60 + bend} ${150 - h / 2} 60 ${150 - h}" fill="none" stroke="${STEM}" stroke-width="3" stroke-linecap="round"/>`;
  const lf = (x, y, a, l = 34, w = 11, f = SAGE2) => `<g transform="translate(${x} ${y}) rotate(${a})">${leaf(l, w, f)}</g>`;
  const at = (x, y, s, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})">${s}</g>`;
  const art = [
    () => `${stem(92, 8)}${lf(62, 120, -50)}${lf(60, 104, 46, 30, 10, STEM)}${at(60, 58, peony(34, [c.a, c.a2, c.a3, c.deep]))}`,
    () => `${stem(96, -6)}${lf(60, 128, -40, 40, 10, STEM)}${lf(60, 118, 36, 44, 12)}${at(60, 56, tulip(48, [c.a2, c.a]))}`,
    () => `${stem(90, 4)}${lf(61, 112, 50, 30, 10)}${at(60, 62, anemone(32, [c.a3, c.a4, c.a]))}`,
    () => `<path d="M60 150Q54 90 66 34" fill="none" stroke="${STEM}" stroke-width="3" stroke-linecap="round"/>${sprig(60, 150, 54, 90, 66, 34, 8, 10, [SAGE, SAGE2])}`,
    () => `${stem(90, -4)}${lf(60, 120, -44, 30, 9)}${at(60, 62, daisy(30, [CREAM, "#E5D6BE"]))}`,
    () => `<path d="M48 150Q46 90 40 40M60 150Q60 80 62 26M72 150Q76 92 84 44" fill="none" stroke="${STEM}" stroke-width="2.4" stroke-linecap="round"/>${at(40, 108, lavender(72, [c.lav, c.lav2]), -6)}${at(62, 100, lavender(80, [c.lav2, c.lav]))}${at(84, 110, lavender(70, [c.lav, c.lav2]), 8)}`,
  ][k]();
  return `<svg viewBox="0 0 120 160" aria-hidden="true">${art}</svg>`;
}

const ICON = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5h2.6l1.4 4-2 1.4a11 11 0 0 0 6.5 6.5l1.4-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.3" fill="currentColor"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m4.5 7 7.5 6 7.5-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sprout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21v-9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 12C12 7 8.5 4.5 4 4.5 4 9 7 12 12 12Zm0 0c0-3.6 2.6-6 6.5-6 0 3.6-2.6 6-6.5 6Z" fill="currentColor"/></svg>',
};
const flowerMark = (fill) => `<svg viewBox="-20 -20 40 40" aria-hidden="true">${ring(5, 17, 9, fill)}<circle r="4.5" fill="${BUTTER}"/></svg>`;

const TRADE_COPY = {
  florist: { kicker: "Fleuriste", services: ["Nos", "compositions"], see: "Voir compositions", end: ["Une envie", "de fleurs ?"], words: ["Fleurs fraîches", "Bouquets", "Compositions"], visit: ["Passer à la", "boutique"] },
};
const DEFAULT_COPY = { services: ["Ce qu'on", "propose"], see: "Voir les prestations", end: ["On en", "parle ?"], words: [], visit: ["Nous", "trouver"] };

const twoTone = ([a, b]) => `${esc(a)} <em>${esc(b)}</em>`;
const nameHtml = (name) => { const w = name.split(/\s+/); return w.length < 2 ? esc(name) : `${esc(w.slice(0, -1).join(" "))} <em>${esc(w[w.length - 1])}</em>`; };

export function render(site) {
  const data = (site && typeof site.data === "object" && site.data) || {};
  const trade = String(site?.trade || "florist");
  const known = SAAS_TRADES.find((t) => t.id === trade);
  const copy = { ...DEFAULT_COPY, kicker: known ? known.label : "Fleuriste", ...(TRADE_COPY[trade] || (known ? {} : TRADE_COPY.florist)) };

  const accent = safeColor(data.accent, "#C8506E");
  const onAccent = contrast(accent, "#FFFFFF") >= 3.2 ? "#FFFFFF" : INK;
  const accentInk = toward(accent, FOREST, PAPER, 4.6);
  const accentLight = toward(accent, PAPER, DEEP, 4.6);
  const c = {
    a: accent, a2: mix(accent, "#FFFFFF", 0.3), a3: mix(accent, "#FFFFFF", 0.55), a4: mix(accent, "#FFFFFF", 0.75), deep: mix(accent, FOREST, 0.35),
    ribbon: mix(accent, BLUSH, 0.25), ribbonDeep: mix(accent, FOREST, 0.2), lav: mix(accent, "#8F7BC0", 0.7), lav2: mix(accent, "#B9A8E0", 0.65),
  };
  const soft = [mix(accent, PAPER, 0.84), "#E4ECDD", BLUSH2, "#F6EBD2"];

  const name = String(data.name || "").trim() || "Bienvenue";
  const city = String(data.city || "").trim();
  const tagline = String(data.tagline || "").trim();
  const about = lines(data.about);
  const services = (Array.isArray(data.services) ? data.services : []).filter((s) => s && (String(s.title || "").trim() || String(s.text || "").trim())).slice(0, 12);
  const reviews = (Array.isArray(data.reviews) ? data.reviews : []).filter((r) => r && String(r.text || "").trim()).slice(0, 8);
  const photos = photosOf(data).slice(0, 8);
  const hours = lines(data.hours);
  const phone = String(data.phone || "").trim();
  const tel = telHref(phone);
  const email = String(data.email || "").trim();
  const mail = mailHref(email);
  const address = String(data.address || "").trim();
  const map = safeUrl(data.mapUrl) || esc(mapsHref(address, city));
  const social = safeUrl(data.social);
  const socialLabel = /instagram/i.test(social) ? "Instagram" : /facebook/i.test(social) ? "Facebook" : /tiktok/i.test(social) ? "TikTok" : "Nos réseaux";
  const hasInfos = Boolean(address || hours.length || tel || mail || social);
  const ctaHref = tel || mail || (hasInfos ? "#infos" : "");
  const ctaText = String(data.cta || "").trim() || (tel ? "Appeler la boutique" : mail ? "Écrire" : "Nous trouver");
  const len = name.length;
  const size = len <= 14 ? "l1" : len <= 24 ? "l2" : len <= 40 ? "l3" : "l4";
  const year = new Date().getFullYear();
  const firstPriced = services.find((s) => String(s.title || "").trim() && String(s.price || "").trim());
  const fullAddress = [address, city].filter(Boolean).join(", ");

  const sealParts = [copy.kicker, city.slice(0, 20), "Fleurs de saison", "Fait main"].filter(Boolean);
  while (sealParts.length > 2 && sealParts.join(" · ").length + 3 > 42) sealParts.splice(sealParts.length - 1, 1);
  const sealText = esc((sealParts.join(" · ") + " · ").toUpperCase());

  const words = (services.length >= 2 ? services.map((s) => String(s.title || "").trim()).filter(Boolean).slice(0, 6) : [...copy.words, city, copy.words.length ? "" : copy.kicker, len <= 30 && !copy.words.length ? name : ""]).filter(Boolean);
  const marqueeGroup = words.map((w) => `<span>${esc(w)}</span><i>${flowerMark(c.a3)}</i>`).join("");
  const reps = Math.max(2, Math.ceil(8 / words.length));

  const btn = (cls = "") => (ctaHref ? `<a class="btn ${cls}" href="${ctaHref}">${tel && ctaHref === tel ? ICON.phone : ctaHref === mail ? ICON.mail : ICON.arrow}<span>${esc(ctaText)}</span></a>` : "");
  const links = [services.length && `<a href="#services">${esc(copy.services.join(" "))}</a>`, about.length && `<a href="#maison">La maison</a>`, hasInfos && `<a href="#infos">Infos</a>`].filter(Boolean).join("");

  const heroArt = photos[0]
    ? `<div class="arch photo" data-depth=".05"><img src="${photos[0]}" alt="${esc(name)}" fetchpriority="high"></div><div class="sprig-over" data-depth="-.06">${bouquet(c, true)}</div>`
    : `<div class="arch" data-depth=".04"><div class="sun"></div><svg class="arch-blob" viewBox="-100 -100 200 200" aria-hidden="true"><path d="M41-60C55-48 68-36 72-20 76-4 71 16 61 32 51 48 36 60 18 67 0 74-21 76-38 68-55 60-68 42-73 22-78 2-75-20-64-37-53-54-34-66-15-70 4-74 27-72 41-60Z" fill="#D3E0C9"/></svg></div><div class="bq" data-depth="-.03">${bouquet(c, false)}</div>`;

  const heroHtml = `<section class="hero">
  <svg class="blob b1" viewBox="-100 -100 200 200" aria-hidden="true"><path d="M44-62C58-50 70-34 74-16 78 2 74 22 62 38 50 54 30 66 10 70-10 74-32 70-48 58-64 46-74 26-76 6-78-14-72-36-58-50-44-64-22-72-2-72 18-72 30-74 44-62Z" fill="${BLUSH2}"/></svg>
  <svg class="blob b2" viewBox="-100 -100 200 200" aria-hidden="true"><path d="M44-62C58-50 70-34 74-16 78 2 74 22 62 38 50 54 30 66 10 70-10 74-32 70-48 58-64 46-74 26-76 6-78-14-72-36-58-50-44-64-22-72-2-72 18-72 30-74 44-62Z" fill="#E6EEDF"/></svg>
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="kicker" data-r><i>${ICON.sprout}</i><span>${esc(copy.kicker)}${city ? ` · ${esc(city)}` : ""}</span></p>
      <h1 class="serif h1 ${size}" data-r style="--d:1">${nameHtml(name)}</h1>
      ${tagline ? `<p class="lede" data-r style="--d:2">${esc(tagline)}</p>` : ""}
      ${ctaHref || services.length ? `<div class="actions" data-r style="--d:3">${btn()}${services.length ? `<a class="btn ghost" href="#services"><span>${esc(copy.see)}</span></a>` : ""}</div>` : ""}
      ${(tel && ctaHref === tel) || address ? `<ul class="facts" data-r style="--d:4">${tel ? `<li>${ICON.phone}<a href="${tel}">${esc(phone)}</a></li>` : ""}${address ? `<li>${ICON.pin}${map ? `<a href="${map}" target="_blank" rel="noopener">${esc(fullAddress)}</a>` : `<span>${esc(fullAddress)}</span>`}</li>` : ""}</ul>` : ""}
    </div>
    <div class="hero-art${photos[0] ? " ph" : ""}"${photos[0] ? "" : ' aria-hidden="true"'}>
      ${heroArt}
      <div class="seal" data-depth="-.08" aria-hidden="true"><svg viewBox="0 0 200 200"><defs><path id="pt-seal" d="M100 100m-74 0a74 74 0 1 1 148 0a74 74 0 1 1-148 0"/></defs><circle cx="100" cy="100" r="98" fill="${FOREST}"/><g class="spin"><text font-size="14.5" letter-spacing="2.4" fill="${CREAM}"><textPath href="#pt-seal" textLength="460" lengthAdjust="spacing">${sealText}</textPath></text></g><g transform="translate(100 100) scale(1.5)">${ring(5, 17, 9, c.a3)}<circle r="4.5" fill="${BUTTER}"/></g></svg></div>
      ${firstPriced ? `<div class="tag" data-depth=".08"><span>${esc(firstPriced.title)}</span><b>${esc(firstPriced.price)}</b></div>` : ""}
    </div>
  </div>
</section>`;

  const marquee = words.length ? `<div class="marquee" aria-hidden="true"><div class="track"><div>${marqueeGroup.repeat(reps)}</div><div>${marqueeGroup.repeat(reps)}</div></div></div>` : "";

  const plate = `<div class="plate" aria-hidden="true"><i class="tape t1"></i><i class="tape t2"></i>
    <svg viewBox="0 0 200 260"><path d="M100 236Q92 170 104 60" fill="none" stroke="${STEM}" stroke-width="2.6" stroke-linecap="round"/>
      <g transform="translate(98 190) rotate(-48)">${leaf(52, 16, SAGE2)}</g><g transform="translate(100 168) rotate(52)">${leaf(46, 14, STEM)}</g><g transform="translate(101 130) rotate(-38)">${leaf(38, 12, SAGE)}</g><g transform="translate(102 112) rotate(42)">${leaf(32, 10, SAGE2)}</g>
      <g transform="translate(104 62)">${anemone(40, [c.a3, c.a4, c.a])}</g></svg>
    <p><b>Planche n° 1</b><span>${esc(copy.kicker)}${city ? ` · ${esc(city)}` : ""}</span></p></div>`;

  const aboutHtml = about.length ? `<section id="maison" class="about sec">
  <div class="wrap about-grid">
    <div class="about-side" data-r><p class="label"><i>${ICON.sprout}</i>La maison</p>${plate}</div>
    <div class="about-text">
      <p class="serif big${about[0].length > 240 ? " long" : ""}" data-r>${esc(about[0])}</p>${about.slice(1).map((p, i) => `<p class="body" data-r style="--d:${i + 1}">${esc(p)}</p>`).join("")}
    </div>
  </div>
</section>` : "";

  const servicesHtml = services.length ? `<section id="services" class="services sec">
  <div class="wrap">
    <header class="sec-head" data-r><p class="label"><i>${ICON.sprout}</i>${esc(copy.kicker)}</p><h2 class="serif h2">${twoTone(copy.services)}</h2></header>
    <div class="cards n${Math.min(services.length, 4)}">${services.map((s, i) => {
      const title = String(s.title || "").trim(), price = String(s.price || "").trim(), text = String(s.text || "").trim();
      return `<article class="card" data-r style="--d:${i % 4}"><div class="pot" style="background:${soft[i % soft.length]}">${specimen(i, c)}<span class="num">${String(i + 1).padStart(2, "0")}</span></div><div class="card-body">${title ? `<h3 class="serif">${esc(title)}</h3>` : ""}${text ? `<p>${esc(text)}</p>` : ""}${price ? `<p class="price"><span>${esc(price)}</span></p>` : ""}</div></article>`;
    }).join("")}</div>
  </div>
</section>` : "";

  const petals = (n) => `<span class="stars" role="img" aria-label="Note : ${n} sur 5">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? "on" : ""}">${flowerMark("currentColor")}</i>`).join("")}</span>`;
  const reviewsHtml = reviews.length ? `<section class="reviews sec">
  <svg class="rv-bloom" viewBox="-100 -100 200 200" aria-hidden="true">${peony(96, [BLUSH, BLUSH2, "#FBEAE4", BLUSHD])}</svg>
  <div class="wrap">
    <header class="sec-head" data-r><p class="label"><i>${ICON.sprout}</i>Avis</p><h2 class="serif h2">Ils en <em>parlent</em></h2></header>
    <div class="quotes${reviews.length === 1 ? " one" : ""}">${reviews.map((r, i) => {
      const n = Math.round(Number(r.rating));
      const author = String(r.author || "").trim();
      return `<figure class="quote" data-r style="--d:${i % 3}"><span class="qm serif" aria-hidden="true">“</span><blockquote class="serif">${esc(r.text)}</blockquote><figcaption>${author ? `<span class="av" aria-hidden="true">${esc(initials(author) || "·")}</span><b>${esc(author)}</b>` : ""}${n >= 1 && n <= 5 ? petals(n) : ""}</figcaption></figure>`;
    }).join("")}</div>
  </div>
</section>` : "";

  const gallery = photos.slice(1);
  const galleryHtml = gallery.length ? `<section class="gallery sec">
  <div class="wrap">
    <header class="sec-head" data-r><p class="label"><i>${ICON.sprout}</i>En images</p><h2 class="serif h2">Fraîchement <em>cueilli</em></h2></header>
    <div class="shots n${Math.min(gallery.length, 4)}">${gallery.map((p, i) => `<figure class="shot s${i % 5}" data-r style="--d:${i % 3}"><img src="${p}" alt="${esc(name)}, photo ${i + 2}" loading="lazy"></figure>`).join("")}</div>
  </div>
</section>` : "";

  const hourRows = hours.map((h) => { const m = h.match(/^(.+?)\s*:\s+(.+)$/); return m ? `<li><span>${esc(m[1])}</span><i></i><b>${esc(m[2])}</b></li>` : `<li class="solo"><span>${esc(h)}</span></li>`; }).join("");
  const contactRows = [
    address && `<li><i>${ICON.pin}</i><div><small>Adresse</small>${map ? `<a href="${map}" target="_blank" rel="noopener">${esc(fullAddress)}</a>` : `<span>${esc(fullAddress)}</span>`}</div></li>`,
    tel && `<li><i>${ICON.phone}</i><div><small>Téléphone</small><a href="${tel}">${esc(phone)}</a></div></li>`,
    mail && `<li><i>${ICON.mail}</i><div><small>E-mail</small><a href="${mail}">${esc(email)}</a></div></li>`,
    social && `<li><i>${ICON.link}</i><div><small>Réseaux</small><a href="${social}" target="_blank" rel="noopener">${socialLabel}</a></div></li>`,
  ].filter(Boolean).join("");
  const infosHtml = hasInfos ? `<section id="infos" class="infos sec">
  <svg class="vine" viewBox="0 0 400 900" aria-hidden="true"><path d="M380 0C300 120 360 240 260 330S300 560 180 640 220 860 120 900" fill="none" stroke="${SAGE}" stroke-opacity=".22" stroke-width="2"/>${[[330, 110, -40], [300, 260, 60], [268, 420, -50], [214, 600, 50], [170, 780, -40]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})" opacity=".2">${leaf(60, 20, SAGE, "rgba(0,0,0,0)")}</g>`).join("")}</svg>
  <div class="wrap infos-grid">
    <div data-r>
      <p class="label light"><i>${ICON.sprout}</i>Infos pratiques</p>
      <h2 class="serif h2">${twoTone(copy.visit)}</h2>
      ${contactRows ? `<ul class="contact">${contactRows}</ul>` : ""}
    </div>
    ${hours.length ? `<div class="hours" data-r style="--d:1"><p class="hours-t"><i>${ICON.clock}</i>Horaires</p><ul>${hourRows}</ul></div>` : address && map ? `<a class="hours maplink" data-r style="--d:1" href="${map}" target="_blank" rel="noopener"><p class="hours-t"><i>${ICON.pin}</i>Sur la carte</p><p class="serif">${esc(fullAddress)}</p><span class="go">Ouvrir le plan ${ICON.arrow}</span></a>` : ""}
  </div>
</section>` : "";

  const wreathLeaves = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 360; return `<g transform="rotate(${P(a)}) translate(0 -250) rotate(${i % 2 ? 62 : 118})">${leaf(i % 3 ? 46 : 38, 13, [SAGE, SAGE2, STEM][i % 3], "rgba(255,255,255,.3)")}</g>`; }).join("");
  const wreathBlooms = [[20, 0], [140, 1], [250, 2], [320, 0]].map(([a, k]) => `<g transform="rotate(${a}) translate(0 -250) rotate(${-a})">${[peony(34, [c.a, c.a2, c.a3, c.deep]), anemone(28, [BLUSH, BLUSH2, BLUSHD]), daisy(24, [CREAM, "#E5D6BE"])][k]}</g>`).join("");
  const finaleHtml = `<section class="finale sec">
  <svg class="wreath" viewBox="-310 -310 620 620" aria-hidden="true"><circle r="250" fill="none" stroke="${STEM}" stroke-width="2.5" opacity=".5"/><g class="turn">${wreathLeaves}${wreathBlooms}</g></svg>
  <div class="wrap"><div class="finale-in" data-r>
    <h2 class="serif h2">${twoTone(copy.end)}</h2>
    ${city || tagline ? `<p>${city ? `${esc(name)}, à ${esc(city)}.` : esc(tagline)}${tel ? " Un appel suffit." : ""}</p>` : ""}
    ${ctaHref ? `<div class="actions">${btn()}</div>` : ""}
  </div></div>
</section>`;

  const css = `
:root{--paper:${PAPER};--paper2:#F3EADF;--ink:${INK};--muted:rgba(29,43,35,.7);--line:rgba(29,43,35,.14);--forest:${FOREST};--deep:${DEEP};--sage:${SAGE};--blush:${BLUSH};--blush2:${BLUSH2};--cream:${CREAM};--accent:${accent};--on-accent:${onAccent};--accent-ink:${accentInk};--accent-light:${accentLight};--ease:cubic-bezier(.22,1,.36,1)}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:84px}
body{margin:0;background:var(--paper);color:var(--ink);font:400 16px/1.65 Manrope,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
body::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:60;opacity:.07;mix-blend-mode:multiply;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
img{display:block;max-width:100%}
a{color:inherit;text-underline-offset:3px}
svg{display:block}
h1,h2,h3,p,ul,figure,blockquote{margin:0}
ul{padding:0;list-style:none}
.wrap{width:100%;max-width:1240px;margin:0 auto;padding:0 20px}
.serif{font-family:"Instrument Serif",Georgia,"Times New Roman",serif;font-weight:400;letter-spacing:-.02em}
.serif em,.h1 em,.h2 em{font-style:italic;color:var(--accent-ink)}
.sec{padding:88px 0;position:relative}
.label{display:inline-flex;align-items:center;gap:10px;font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--accent-ink)}
.label i,.kicker i{width:18px;height:18px;display:inline-flex}
.label i svg,.kicker i svg{width:100%;height:100%}
.label.light{color:var(--accent-light)}
.h2{font-size:clamp(46px,7vw,96px);line-height:.95;margin-top:14px;overflow-wrap:break-word}
.sec-head{margin-bottom:44px;max-width:760px}

.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 26px;border-radius:999px;background:var(--accent);color:var(--on-accent);font-weight:700;font-size:15px;text-decoration:none;letter-spacing:.01em;box-shadow:0 10px 30px -12px var(--accent);transition:transform .4s var(--ease),box-shadow .4s var(--ease);max-width:100%;text-align:center}
.btn svg{width:18px;height:18px;flex:none}
.btn span{overflow-wrap:anywhere}
.btn:hover{transform:translateY(-2px);box-shadow:0 16px 36px -12px var(--accent)}
.btn.ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)}
.btn.ghost:hover{box-shadow:inset 0 0 0 1.5px var(--ink)}

.bar{position:fixed;top:0;left:0;right:0;z-index:50;transition:background .4s var(--ease),box-shadow .4s var(--ease)}
.bar.on{background:rgba(250,245,238,.86);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 1px 0 var(--line)}
.bar-in{display:flex;align-items:center;gap:16px;height:72px}
.brand{display:flex;align-items:center;gap:10px;min-width:0;text-decoration:none;flex:1}
.brand .mk{width:34px;height:34px;flex:none;animation:twirl 18s linear infinite}
.brand-name{font-family:"Instrument Serif",Georgia,serif;font-size:24px;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.links{display:none;gap:28px;font-size:14px;font-weight:600}
.links a{text-decoration:none;opacity:.75;transition:opacity .3s}
.links a:hover{opacity:1}
.call{display:inline-flex;align-items:center;gap:8px;min-height:44px;min-width:44px;justify-content:center;padding:0 12px;border-radius:999px;background:var(--forest);color:var(--cream);text-decoration:none;font-weight:700;font-size:14px;flex:none}
.call svg{width:18px;height:18px}
.call .t{display:none}

.hero{position:relative;overflow:hidden;padding:104px 0 64px}
.blob{position:absolute;pointer-events:none}
.blob.b1{width:560px;top:-180px;right:-220px;animation:twirl 60s linear infinite}
.blob.b2{width:420px;bottom:-200px;left:-200px;animation:twirl 70s linear infinite reverse}
.hero-grid{position:relative;display:grid;gap:40px}
.kicker{display:inline-flex;align-items:center;gap:10px;padding:8px 16px 8px 12px;border-radius:999px;background:rgba(255,255,255,.6);box-shadow:inset 0 0 0 1px var(--line);font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--forest);max-width:100%}
.kicker i{color:${STEM}}
.kicker span{overflow-wrap:anywhere}
.h1{margin:22px 0 0;line-height:.9;letter-spacing:-.035em;overflow-wrap:break-word;hyphens:manual}
.h1.l1{font-size:clamp(64px,17vw,168px)}
.h1.l2{font-size:clamp(52px,12.5vw,128px)}
.h1.l3{font-size:clamp(42px,9.6vw,94px);line-height:.94}
.h1.l4{font-size:clamp(36px,8vw,72px);line-height:1}
.lede{margin-top:24px;font-size:clamp(18px,2.1vw,22px);line-height:1.5;color:var(--muted);max-width:34ch}
.actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.facts{display:flex;flex-wrap:wrap;gap:10px 26px;margin-top:30px;font-size:15px;font-weight:600}
.facts li{display:flex;align-items:center;gap:10px;min-width:0;min-height:40px}
.facts svg{width:18px;height:18px;flex:none;color:var(--accent-ink)}
.facts a{text-decoration:none;border-bottom:1.5px solid var(--line);overflow-wrap:anywhere}
.facts a:hover{border-color:var(--ink)}

.hero-art{position:relative;width:100%;max-width:560px;margin:0 auto;aspect-ratio:1/1.08}
.arch{position:absolute;left:8%;right:8%;top:14%;bottom:0;border-radius:999px 999px 28px 28px;background:radial-gradient(120% 80% at 50% 0%,#fff 0%,${BLUSH2} 45%,${BLUSH} 100%);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(29,43,35,.06)}
.arch .sun{position:absolute;width:44%;aspect-ratio:1;border-radius:50%;left:50%;top:18%;translate:-50% 0;background:radial-gradient(circle,#FFF4DA 0%,rgba(255,244,218,0) 70%)}
.arch-blob{position:absolute;width:120%;left:-10%;bottom:-48%;animation:twirl 50s linear infinite}
.arch.photo{top:6%;background:var(--blush2)}
.arch.photo img{width:100%;height:100%;object-fit:cover}
.bq{position:absolute;inset:-2% -5% 2% -5%}
.bq svg{width:100%;height:100%}
.sprig-over{position:absolute;width:56%;left:-6%;bottom:-10%}
.hero-art.ph .seal{bottom:auto;top:0;left:auto;right:0}
.hero-art.ph .tag{bottom:10%}
.bouquet .st{stroke-dasharray:1;stroke-dashoffset:0}
.bouquet .bl{transform-box:fill-box;transform-origin:50% 100%}
.bouquet .sway{transform-box:view-box;transform-origin:300px 560px;animation:sway 9s ease-in-out infinite}
.seal{position:absolute;width:118px;left:0;bottom:8%}
.seal svg{width:100%;height:auto;filter:drop-shadow(0 14px 22px rgba(22,40,30,.25))}
.seal text{font-family:Manrope,system-ui,sans-serif;font-weight:700}
.seal .spin{transform-origin:100px 100px;animation:twirl 26s linear infinite}
.tag{position:absolute;right:0;bottom:16%;display:flex;flex-direction:column;gap:2px;max-width:200px;padding:14px 18px;border-radius:18px;background:var(--cream);box-shadow:0 18px 40px -18px rgba(22,40,30,.35),inset 0 0 0 1px var(--line);rotate:4deg}
.tag span{font-size:13px;font-weight:600;color:var(--muted);line-height:1.3;overflow-wrap:anywhere}
.tag b{font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:30px;line-height:1.05;color:var(--accent-ink);overflow-wrap:anywhere}

.marquee{background:var(--forest);color:var(--cream);overflow:hidden;padding:22px 0;position:relative;z-index:2}
.marquee .track{display:flex;width:max-content;animation:slide 40s linear infinite}
.marquee .track>div{display:flex;align-items:center;flex:none}
.marquee span{font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-size:clamp(28px,4vw,44px);line-height:1;padding:0 24px;white-space:nowrap}
.marquee i{width:26px;height:26px;flex:none;display:block}
.marquee i svg{width:100%;height:100%;animation:twirl 12s linear infinite}

.about-grid{display:grid;gap:44px}
.plate{position:relative;margin-top:28px;width:min(260px,72%);padding:18px 18px 16px;background:#FFFDF8;border-radius:6px;box-shadow:0 24px 50px -24px rgba(22,40,30,.35),0 0 0 1px rgba(29,43,35,.06);rotate:-3deg}
.plate svg{width:100%;height:auto}
.plate p{display:flex;flex-direction:column;border-top:1px dashed var(--line);padding-top:10px;margin-top:6px;font-size:12px;color:var(--muted);line-height:1.4}
.plate p b{font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-weight:400;font-size:20px;color:var(--ink)}
.plate p span{overflow-wrap:anywhere}
.tape{position:absolute;width:74px;height:24px;background:rgba(157,181,150,.5);top:-10px}
.tape.t1{left:-14px;rotate:-28deg}
.tape.t2{right:-14px;rotate:24deg}
.big{font-size:clamp(30px,4.4vw,56px);line-height:1.08}
.big.long{font-size:clamp(24px,3vw,38px);line-height:1.2}
.body{margin-top:22px;font-size:17px;color:var(--muted);max-width:62ch}
.about-text .body:first-of-type{margin-top:32px}

.services{background:linear-gradient(180deg,var(--paper) 0%,var(--paper2) 100%)}
.cards{display:grid;gap:16px}
.card{display:grid;grid-template-columns:96px 1fr;gap:18px;align-items:start;padding:14px;border-radius:26px;background:rgba(255,255,255,.65);box-shadow:inset 0 0 0 1px var(--line);transition:transform .5s var(--ease),box-shadow .5s var(--ease)}
.card:hover{transform:translateY(-4px);box-shadow:inset 0 0 0 1px var(--line),0 24px 50px -30px rgba(22,40,30,.4)}
.pot{position:relative;border-radius:999px 999px 18px 18px;aspect-ratio:3/4;display:grid;place-items:end center;overflow:hidden}
.pot svg{width:66%;height:auto;margin-bottom:6%;transform-origin:50% 100%;transition:transform .8s var(--ease)}
.card:hover .pot svg{transform:rotate(-4deg) scale(1.04)}
.num{position:absolute;top:8px;left:0;right:0;text-align:center;font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-size:15px;color:var(--muted)}
.card-body{padding:8px 4px 6px;min-width:0;display:flex;flex-direction:column;height:100%}
.card h3{font-size:28px;line-height:1.05;overflow-wrap:break-word}
.card p{margin-top:8px;font-size:15px;color:var(--muted);line-height:1.55}
.card .price{margin-top:auto;padding-top:14px}
.card .price span{display:inline-block;padding:6px 14px;border-radius:999px;background:var(--forest);color:var(--cream);font-weight:700;font-size:14px;overflow-wrap:anywhere}

.reviews{background:var(--blush2);overflow:hidden}
.rv-bloom{position:absolute;width:420px;right:-140px;top:-120px;opacity:.55;animation:twirl 90s linear infinite}
.quotes{display:grid;gap:16px;position:relative}
.quote{position:relative;padding:58px 26px 24px;border-radius:26px;background:rgba(255,253,248,.8);box-shadow:inset 0 0 0 1px rgba(29,43,35,.08)}
.qm{position:absolute;top:-6px;left:22px;font-size:100px;line-height:1;color:var(--accent);opacity:.35}
.quote blockquote{font-size:clamp(24px,2.6vw,32px);line-height:1.18;position:relative;overflow-wrap:break-word}
.quotes.one .quote blockquote{font-size:clamp(28px,4.2vw,52px);max-width:26ch}
.quote figcaption{display:flex;align-items:center;flex-wrap:wrap;gap:10px 12px;margin-top:22px;font-size:15px}
.av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--forest);color:var(--cream);font-weight:700;font-size:13px;flex:none}
.quote b{font-weight:700;overflow-wrap:anywhere}
.stars{display:inline-flex;gap:3px;margin-left:auto;color:var(--accent)}
.stars i{width:16px;height:16px;opacity:.22}
.stars i.on{opacity:1}
.stars svg{width:100%;height:100%}

.shots{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.shot{overflow:hidden;background:var(--blush2);aspect-ratio:3/4;border-radius:22px}
.shot img{width:100%;height:100%;object-fit:cover;transition:transform 1.2s var(--ease)}
.shot:hover img{transform:scale(1.05)}
.shot.s0{border-radius:999px 999px 22px 22px}
.shot.s2{border-radius:22px 22px 999px 999px}
.shot.s3{border-radius:50%;aspect-ratio:1;align-self:center}
.shots.n1{grid-template-columns:1fr;max-width:560px}

.infos{background:var(--deep);color:var(--cream);overflow:hidden}
.infos .vine{position:absolute;right:0;top:0;height:100%;width:auto;pointer-events:none}
.infos .h2 em{color:var(--accent-light)}
.infos-grid{display:grid;gap:40px;position:relative}
.contact{margin-top:36px;display:grid;gap:4px}
.contact li{display:flex;gap:16px;align-items:flex-start;padding:16px 0;border-top:1px solid rgba(255,248,236,.12)}
.contact li>i{width:44px;height:44px;flex:none;border-radius:50%;display:grid;place-items:center;background:rgba(255,248,236,.08);color:var(--accent-light)}
.contact li>i svg{width:19px;height:19px}
.contact div{min-width:0;display:flex;flex-direction:column}
.contact small{font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;color:rgba(255,248,236,.55)}
.contact a,.contact span{font-size:18px;font-weight:600;text-decoration:none;overflow-wrap:anywhere;padding:4px 0;line-height:1.4}
.contact a:hover{color:var(--accent-light)}
.hours{display:block;align-self:start;padding:28px 24px;border-radius:26px;background:var(--cream);color:var(--ink);text-decoration:none;box-shadow:0 30px 60px -30px rgba(0,0,0,.5)}
.hours-t{display:flex;align-items:center;gap:10px;font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--accent-ink);margin-bottom:12px}
.hours-t i{width:18px;height:18px}
.hours-t svg{width:100%;height:100%}
.hours li{display:flex;align-items:baseline;gap:10px;padding:14px 0;border-bottom:1px solid var(--line);font-size:16px}
.hours li:last-child{border-bottom:0}
.hours li span{font-weight:700;min-width:0;overflow-wrap:anywhere}
.hours li i{flex:1;min-width:12px;border-bottom:1.5px dotted rgba(29,43,35,.3);transform:translateY(-4px)}
.hours li b{font-weight:500;text-align:right;color:var(--muted);min-width:0;overflow-wrap:anywhere;max-width:62%}
.hours li.solo span{font-weight:500;color:var(--muted)}
.maplink .serif{font-size:32px;line-height:1.1;overflow-wrap:anywhere}
.maplink .go{display:inline-flex;align-items:center;gap:8px;margin-top:18px;font-weight:700;color:var(--accent-ink)}
.maplink .go svg{width:18px;height:18px}

.finale{overflow:hidden;text-align:center;padding:80px 0;min-height:min(780px,150vw);display:flex;align-items:center}
.finale>.wrap{width:100%}
.wreath{position:absolute;left:50%;top:50%;width:min(680px,150vw);translate:-50% -50%;pointer-events:none}
.wreath .turn{animation:twirl 120s linear infinite}
.finale-in{position:relative;max-width:520px;margin:0 auto;padding:0 6px}
.finale .h2{font-size:clamp(48px,8vw,104px)}
.finale p{margin:20px auto 0;color:var(--muted);font-size:17px;max-width:36ch;overflow-wrap:break-word}
.finale .actions{justify-content:center}

.foot{background:var(--forest);color:var(--cream);padding:64px 0 40px;overflow:hidden}
.foot-name{font-size:clamp(40px,8vw,112px);max-width:16ch;line-height:.95;overflow-wrap:break-word}
.foot-name.long{font-size:clamp(32px,4.6vw,64px);max-width:24ch}
.foot-name em{color:var(--accent-light)}
.foot-meta{display:flex;flex-wrap:wrap;gap:8px 28px;margin-top:36px;padding-top:24px;border-top:1px solid rgba(255,248,236,.14);font-size:14px;color:rgba(255,248,236,.68)}
.foot-meta a{text-decoration:none;min-height:40px;display:inline-flex;align-items:center;overflow-wrap:anywhere}
.foot-meta span{min-height:40px;display:inline-flex;align-items:center;overflow-wrap:anywhere}
.foot-meta a:hover{color:var(--cream)}

@keyframes twirl{to{rotate:360deg}}
@keyframes slide{to{transform:translateX(-50%)}}
@keyframes sway{0%,100%{rotate:-1.2deg}50%{rotate:1.2deg}}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes pop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:none}}
html.js [data-r]{opacity:0;transform:translateY(26px);transition:opacity 1s var(--ease),transform 1s var(--ease);transition-delay:calc(var(--d,0)*90ms)}
html.js [data-r].in{opacity:1;transform:none}
html.js .bouquet .st{animation:draw 1.4s var(--ease) both;animation-delay:calc(var(--i)*70ms + .2s)}
html.js .bouquet .bl{animation:pop 1.1s var(--ease) both;animation-delay:calc(var(--i)*90ms + .9s)}
html.js .bouquet .bl.lf{animation-delay:calc(var(--i)*60ms + .5s)}

@media (min-width:560px){
  .call .t{display:inline}.call{padding:0 18px}
  .cards{grid-template-columns:1fr 1fr}
  .card{grid-template-columns:1fr;padding:12px 12px 18px}
  .pot{aspect-ratio:5/4}
  .pot svg{width:46%}
  .card-body{padding:10px 10px 0}
  .quotes{grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
  .seal{width:150px}
}
@media (min-width:760px){
  .wrap{padding:0 40px}
  .sec{padding:120px 0}
  .links{display:flex}
  .brand{flex:0 1 auto;margin-right:auto}
  .shots{grid-template-columns:repeat(3,1fr);gap:18px}
  .hours{padding:34px 32px}
}
@media (min-width:1000px){
  .hero{padding:132px 0 96px;min-height:min(100vh,960px);display:flex;align-items:center}
  .hero>.wrap{width:100%}
  .hero-grid{grid-template-columns:1.08fr .92fr;align-items:center;gap:56px}
  .hero-art{max-width:none}
  .about-grid{grid-template-columns:.8fr 1.2fr;gap:80px}
  .about-side{position:sticky;top:110px;align-self:start}
  .cards.n3{grid-template-columns:repeat(3,1fr)}
  .cards.n4{grid-template-columns:repeat(4,1fr)}
  .cards.n4 .card h3{font-size:26px}
  .infos-grid{grid-template-columns:1.15fr .85fr;gap:72px;align-items:start}
  .shots.n4{grid-template-columns:repeat(4,1fr)}
  .shots .shot.s1{translate:0 40px}
  .shots .shot.s3{translate:0 -20px}
}
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important;transition:none!important}
  html{scroll-behavior:auto}
}
@media print{.bar,.marquee,body::after{display:none}html.js [data-r]{opacity:1;transform:none}}
`;

  const js = `(function(){var d=document.documentElement,bar=document.querySelector('.bar');function nav(){if(bar)bar.classList.toggle('on',scrollY>30)}nav();addEventListener('scroll',nav,{passive:true});
if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
d.classList.add('js');var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
[].forEach.call(document.querySelectorAll('[data-r]'),function(el){io.observe(el)});
var ps=[].slice.call(document.querySelectorAll('[data-depth]')),q=0;function par(){q=0;var y=scrollY;if(y>innerHeight*1.5)return;ps.forEach(function(el){el.style.translate='0 '+(y*parseFloat(el.getAttribute('data-depth'))).toFixed(1)+'px'})}
addEventListener('scroll',function(){if(!q){q=1;requestAnimationFrame(par)}},{passive:true});addEventListener('beforeprint',function(){d.classList.remove('js')})})();`;

  const fontsHref = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&display=swap";

  return `<!doctype html>
<html lang="fr">
<head>
${head({ data, fontsHref, extra: `<meta name="theme-color" content="${PAPER}">` })}
<style>${css}</style>
</head>
<body>
<header class="bar"><div class="wrap bar-in">
  <a class="brand" href="#top" aria-label="${esc(name)}"><span class="mk">${flowerMark(accent)}</span><span class="brand-name">${esc(name)}</span></a>
  ${links ? `<nav class="links" aria-label="Sections">${links}</nav>` : ""}
  ${tel ? `<a class="call" href="${tel}" aria-label="Appeler le ${esc(phone)}">${ICON.phone}<span class="t">${esc(phone)}</span></a>` : mail ? `<a class="call" href="${mail}" aria-label="Écrire un e-mail">${ICON.mail}<span class="t">Écrire</span></a>` : ""}
</div></header>
<main id="top">
${heroHtml}
${marquee}
${aboutHtml}
${servicesHtml}
${reviewsHtml}
${galleryHtml}
${infosHtml}
${finaleHtml}
</main>
<footer class="foot"><div class="wrap">
  <p class="serif foot-name${len > 28 ? " long" : ""}">${nameHtml(name)}</p>
  <div class="foot-meta">${fullAddress ? `<span>${esc(fullAddress)}</span>` : ""}${tel ? `<a href="${tel}">${esc(phone)}</a>` : ""}${mail ? `<a href="${mail}">${esc(email)}</a>` : ""}${social ? `<a href="${social}" target="_blank" rel="noopener">${socialLabel}</a>` : ""}<span>© ${year} ${esc(name)}</span><a href="#top">Revenir en haut ↑</a></div>
</div></footer>
<script>${js}</script>
</body>
</html>`;
}

export default { id: "florist", name: "Pétale", render };
