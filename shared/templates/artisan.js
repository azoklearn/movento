// "Établi": artisans du bâtiment. A drafting board: blueprint grid, a house
// drawn in section with the trade's part traced in the accent, a title block,
// a tape-measure band and a mail-ready quote request.
import { esc, safeUrl, safeColor, telHref, mailHref, mapsHref, lines, initials, photosOf, alpha, head } from "./_util.js";

const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,300..800&family=IBM+Plex+Mono:wght@400;500&display=swap";

const WHITE = [243, 241, 236];
const INK = [13, 17, 20];
const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexOf = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const tune = (base, target, ok) => { let c = base; for (let t = 0; !ok(lum(c)) && t < 1; ) { t = Math.min(1, t + 0.04); c = mix(base, target, t); } return hexOf(c); };
const onColor = (hex) => { const l = lum(rgbOf(hex)); return 1.05 / (l + 0.05) >= (l + 0.05) / 0.055 ? "#FFFFFF" : "#0D1114"; };
const str = (v) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");

// The trade, read from the business's own words: label, and which part of the
// drawing gets the accent.
const TRADES = [
  { re: /plomb|chauffag|sanitaire|chaudi|salle de bain|douche|ballon/, label: "Plomberie · Chauffage", part: "pipe" },
  { re: /[ée]lectri|tableau|domotique|[ée]clairage|borne/, label: "Électricité", part: "elec" },
  { re: /couv|toitur|zingu|g[ou]utti[èe]re|ardoise|tuile/, label: "Couverture · Toiture", part: "roof" },
  { re: /charpent/, label: "Charpente", part: "roof" },
  { re: /menuis|[ée]b[ée]nist|escalier|parquet|agencement|bois/, label: "Menuiserie", part: "stair" },
  { re: /ma[çc]on|b[ée]ton|gros[- ]?[œo]euvre|fa[çc]ade/, label: "Maçonnerie", part: "wall" },
  { re: /peint|pl[âa]tr|placo|enduit|d[ée]cor/, label: "Peinture · Plâtrerie", part: "wall" },
  { re: /carrel|fa[ïi]ence/, label: "Carrelage", part: "wall" },
];

const ICONS = [
  [/escalier|marche/, `<path d="M3 20h4v-4h4v-4h4V8h4V4"/>`],
  [/[ée]lectri|tableau|prise|[ée]clairage|lumi|borne|domotique/, `<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>`],
  [/chauff|chaudi|pompe|po[êe]le|radiat/, `<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 3-5.4 3.6-9.4 2.6 1.6 4 4 4 6.4 1-.6 1.6-1.8 1.8-3 1.6 1.6 2.6 3.6 2.6 6 0 3.2-2.4 5.6-6 5.6z"/>`],
  [/salle de bain|douche|sanitaire|baignoire/, `<path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM6 12V5.5A2.5 2.5 0 0 1 10.5 4M7 19l-1 2M17 19l1 2"/>`],
  [/plomb|fuite|eau|canalis|robinet|d[ée]pann/, `<path d="M12 3s-6 6.8-6 11a6 6 0 0 0 12 0c0-4.2-6-11-6-11z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/>`],
  [/toit|couv|tuile|ardoise|charpent|zingu|goutti/, `<path d="M2.5 12.5 12 4.5l9.5 8M5.5 10.5V20h13v-9.5"/><path d="M10 20v-5h4v5"/>`],
  [/fen[êe]tre|porte|volet|baie|vitr/, `<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M12 3v18M5 12h14"/>`],
  [/cuisine|dressing|placard|biblioth|meuble|agencement|rangement/, `<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 10h16M12 10v11M10 6.5h4M9.5 15v2M14.5 15v2"/>`],
  [/parquet|sol|carrel|terrasse|plancher/, `<path d="M3 9l4-4 4 4-4 4zM11 9l4-4 4 4M7 13l4 4 4-4M15 13l4 4M3 17l4 4"/>`],
  [/peint|enduit|d[ée]cor|pl[âa]tr/, `<rect x="3" y="3.5" width="15" height="6" rx="1"/><path d="M18 6.5h2.5v5H11v3"/><rect x="9.5" y="14.5" width="3" height="6.5" rx=".8"/>`],
  [/ma[çc]on|mur|b[ée]ton|brique|fa[çc]ade/, `<path d="M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>`],
  [/r[ée]nov|r[ée]par|entretien|isol/, `<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5l3 3 5.8-5.8a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.6-.5-.5-2.6z"/>`],
];
const DEFAULT_ICON = `<path d="M4 20V4l16 16zM8 16v-4.4L12.4 16zM4 8h2M4 12h2M4 16h1.5"/>`;
const iconFor = (s) => `<svg viewBox="0 0 24 24" aria-hidden="true">${(ICONS.find(([re]) => re.test(s.toLowerCase())) || [0, DEFAULT_ICON])[1]}</svg>`;

const ICON = {
  phone: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 2.5 3 2.8c-.6.1-1 .6-.9 1.2.6 5 4.7 9.1 9.7 9.7.6.1 1.1-.3 1.2-.9l.3-2.2-2.9-1.3-1.2 1.2a7 7 0 0 1-3.6-3.6L6.8 5.6z"/></svg>`,
  arrow: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>`,
  out: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10"/></svg>`,
};

function socialLabel(url) {
  try {
    const h = new URL(String(url)).hostname;
    if (/instagram/.test(h)) return "Instagram";
    if (/facebook|fb\./.test(h)) return "Facebook";
    if (/linkedin/.test(h)) return "LinkedIn";
    if (/tiktok/.test(h)) return "TikTok";
    if (/youtube/.test(h)) return "YouTube";
  } catch {}
  return "Réseaux";
}

function hoursRows(list) {
  return list.map((l) => {
    const m = l.match(/^(.{2,40}?)\s*:\s+(.+)$/);
    return m ? `<div class="hr"><dt>${esc(m[1])}</dt><dd>${esc(m[2])}</dd></div>` : `<div class="hr"><dd class="full">${esc(l)}</dd></div>`;
  }).join("");
}

// Times like "8h–18h" never split across lines.
const nowrapTimes = (v) => { const m = String(v).match(/^(.*?:\s+)(.+)$/); return m ? `${esc(m[1])}<span class="nw">${esc(m[2])}</span>` : esc(v); };

const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

// The house in section. Every stroke is drawn on load; the trade's part (roof,
// stair, pipes, wiring or walls) is traced in the accent.
function drawing(part) {
  const hl = (p) => (p === part ? " hl" : "");
  const tiles = Array.from({ length: 11 }, (_, i) => {
    const t = (i + 0.5) / 11;
    const lx = 80 + 190 * t, ly = 240 - 130 * t, rx = 460 - 190 * t, ry = 240 - 130 * t;
    return `<path d="M${lx.toFixed(1)} ${ly.toFixed(1)}l-6 -9M${rx.toFixed(1)} ${ry.toFixed(1)}l6 -9"/>`;
  }).join("");
  let step = "M150 430";
  for (let i = 0; i < 8; i++) step += "h14v-11.25";
  const posts = [0, 2, 4, 6, 8].map((i) => `<path d="M${157 + i * 14} ${430 - i * 11.25 - 11.25}v-34"/>`).join("");
  return `<svg class="dw" viewBox="0 78 560 442" role="img" aria-label="Coupe de principe d'une maison">
<defs><pattern id="etH" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v7" stroke="currentColor" stroke-width="1"/></pattern></defs>
<g class="soft"><rect x="40" y="440" width="480" height="34" fill="url(#etH)" class="fillin" stroke="none"/></g>
<g class="ln">
<path d="M30 440H530"/>
<path d="M92 440v26h28v-26M420 440v26h28v-26"/>
</g>
<g class="ln${hl("wall")}">
<path d="M100 240V440M112 240V430M428 240V430M440 240V440"/>
<path d="M112 430H428M112 340H428M112 330H428"/>
<path d="M100 240H112M428 240H440"/>
<path class="hatchw" d="M100 300l12-12M100 360l12-12M100 410l12-12M428 300l12-12M428 360l12-12M428 410l12-12"/>
</g>
<g class="ln${hl("roof")}">
<path d="M78 244L270 108L462 244"/>
<path d="M104 240L270 124L436 240"/>
<path d="M104 232H436M270 124V232M270 160L200 232M270 160L340 232"/>
<path d="M352 177V140H374V162"/>
<g class="tl">${tiles}</g>
</g>
<g class="ln">
<path d="M130 262h56v46h-56zM158 262v46M130 285h56"/>
<path d="M372 312h28M378 312v-6h16v6M386 306v-8"/>
<rect x="374" y="262" width="24" height="30" rx="2"/>
</g>
<g class="ln${hl("stair")}">
<path d="${step}"/>
<path d="M150 440L262 350"/>
<path d="M150 396L262 306"/>
<g class="tl">${posts}</g>
</g>
<g class="ln${hl("pipe")}">
<rect x="394" y="356" width="26" height="62" rx="10"/>
<path d="M403 356V300H392M411 356V292H400"/>
<path d="M407 418V440"/>
</g>
<g class="ln wire${hl("elec")}">
<rect class="sol" x="300" y="360" width="26" height="34" rx="2"/>
<path d="M313 360V236H270V250"/>
<path d="M313 394V420H328"/>
<path class="sol" d="M328 413v14h8v-14z"/>
<circle class="sol" cx="270" cy="258" r="8"/>
</g>
<g class="dim">
<path d="M100 490H440M100 482v16M440 482v16M94 496l12-12M434 496l12-12"/>
<path d="M494 240V440M486 240h16M486 440h16M488 246l12-12M488 446l12-12"/>
<path d="M494 108V240M486 108h16M488 114l12-12"/>
<path d="M44 440h22M44 335h22M50 440l-6-8h12zM50 335l-6-8h12z"/>
</g>
<g class="lab">
<text x="270" y="512" text-anchor="middle">9,60</text>
<text x="516" y="344" text-anchor="middle" transform="rotate(90 516 344)">5,40</text>
<text x="516" y="178" text-anchor="middle" transform="rotate(90 516 178)">3,10</text>
<text x="70" y="426">±0,00</text>
<text x="70" y="321">+2,70</text>
</g>
<g class="call">
<g class="${part === "roof" ? "on" : ""}"><path d="M300 130l34-30h28"/><circle cx="374" cy="100" r="12"/><text x="374" y="104.5" text-anchor="middle">1</text></g>
<g class="${part === "stair" ? "on" : ""}"><path d="M192 398l-36-18H72"/><circle cx="60" cy="380" r="12"/><text x="60" y="384.5" text-anchor="middle">2</text></g>
<g class="${part === "pipe" ? "on" : ""}"><path d="M420 380l46-30"/><circle cx="478" cy="342" r="12"/><text x="478" y="346.5" text-anchor="middle">3</text></g>
<g class="${part === "elec" ? "on" : ""}"><path d="M280 262H332"/><circle cx="344" cy="262" r="12"/><text x="344" y="266.5" text-anchor="middle">4</text></g>
</g>
</svg>`;
}

const LEGEND = [["roof", "Charpente, couverture"], ["stair", "Menuiserie, escalier"], ["pipe", "Plomberie, chauffage"], ["elec", "Électricité"]];

// Zone map: concentric rings around the business, a road network seeded by
// the city name so every site gets its own.
function zoneMap(seed) {
  let s = hash(seed) || 7;
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
  const roads = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + rnd() * 0.6;
    const r1 = 22 + rnd() * 20, r2 = 210;
    const bend = (rnd() - 0.5) * 70;
    const x1 = 200 + Math.cos(a) * r1, y1 = 200 + Math.sin(a) * r1;
    const x2 = 200 + Math.cos(a) * r2, y2 = 200 + Math.sin(a) * r2;
    const cx = 200 + Math.cos(a + 0.3) * 110 + bend, cy = 200 + Math.sin(a + 0.3) * 110 - bend / 2;
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  }).join("");
  const minor = Array.from({ length: 5 }, () => {
    const a = rnd() * Math.PI * 2, r = 60 + rnd() * 100;
    const x = 200 + Math.cos(a) * r, y = 200 + Math.sin(a) * r;
    return `<path d="M${(x - 30).toFixed(1)} ${(y + 18 * (rnd() - 0.5)).toFixed(1)}L${(x + 34).toFixed(1)} ${(y + 18 * (rnd() - 0.5)).toFixed(1)}"/>`;
  }).join("");
  const wy = 120 + rnd() * 160;
  return `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<path class="river" d="M-10 ${wy.toFixed(0)}C90 ${(wy - 60).toFixed(0)} 160 ${(wy + 70).toFixed(0)} 250 ${(wy + 10).toFixed(0)}S360 ${(wy - 40).toFixed(0)} 410 ${(wy + 20).toFixed(0)}"/>
<g class="roads">${roads}</g><g class="minor">${minor}</g>
<g class="rings"><circle cx="200" cy="200" r="64"/><circle cx="200" cy="200" r="118"/><circle cx="200" cy="200" r="172"/></g>
<path class="axes" d="M200 10V390M10 200H390"/>
<g class="nord"><path d="M200 22l7 16-7-4-7 4z"/><text x="200" y="56" text-anchor="middle">N</text></g>
</svg>`;
}

export function render(site) {
  const data = (site && typeof site.data === "object" && site.data) || {};
  const name = str(data.name) || "Votre artisan";
  const tagline = str(data.tagline);
  const about = str(data.about);
  const city = str(data.city);
  const address = str(data.address);
  const phone = str(data.phone);
  const email = str(data.email);
  const tel = telHref(phone);
  const mail = mailHref(email);
  const map = safeUrl(data.mapUrl) || esc(mapsHref(address, city));
  const social = safeUrl(data.social);
  const hours = lines(data.hours);
  const photos = photosOf(data).slice(0, 8);
  const services = (Array.isArray(data.services) ? data.services : []).map((s) => ({ title: str(s?.title), text: str(s?.text), price: str(s?.price) })).filter((s) => s.title || s.text).slice(0, 12);
  const reviews = (Array.isArray(data.reviews) ? data.reviews : []).map((r) => ({ author: str(r?.author), text: str(r?.text), rating: Math.max(0, Math.min(5, Math.round(Number(r?.rating) || 0))) })).filter((r) => r.text).slice(0, 8);

  const base = rgbOf(safeColor(data.accent, "#D9480F"));
  const acc = tune(base, WHITE, (l) => l >= 0.2);
  const accp = tune(base, INK, (l) => l <= 0.13);
  const onAcc = onColor(acc);
  const onAccp = onColor(accp);

  const blob = [name, tagline, about, ...services.map((s) => `${s.title} ${s.text}`)].join(" ").toLowerCase();
  const nameHit = TRADES.find((t) => t.re.test(name.toLowerCase()));
  const trade = nameHit || TRADES.find((t) => t.re.test(blob)) || { label: "Artisan du bâtiment", part: "" };
  const since = (`${tagline} ${about}`.match(/depuis\s+(?:l'an\s+|l’an\s+)?((?:19|20)\d{2})\b/i) || [])[1] || "";

  const hasInfo = Boolean(address || city || hours.length || tel || mail || social);
  const ctaLabel = str(data.cta) || "Demander un devis";
  const ctaHref = tel && /appel/i.test(ctaLabel) ? tel : mail ? "#devis" : tel || (hasInfo ? "#contact" : "");
  const year = new Date().getFullYear();
  const hasPhoto = photos.length > 0;

  let n = 0;
  const num = () => String(++n).padStart(2, "0");

  // Name sizing: desktop by length, phone by the longest word so it never overflows.
  const words = name.split(/\s+/).filter(Boolean);
  const longest = Math.max(...words.map((w) => w.length), 1);
  const size = name.length <= 12 ? "xl" : name.length <= 20 ? "l" : name.length <= 32 ? "m" : name.length <= 48 ? "s" : "xs";
  const mfs = Math.max(30, Math.min({ xl: 88, l: 78, m: 58, s: 44, xs: 36 }[size], 330 / (longest * 0.46))).toFixed(1);
  const outline = words.length >= 2 && name.length <= 34;
  const h1 = outline ? `${esc(words.slice(0, -1).join(" "))} <span class="ol">${esc(words[words.length - 1])}</span>` : esc(name);

  const btn = (cls = "") => (ctaHref ? `<a class="btn ${cls}" href="${ctaHref}"><span class="t">${esc(ctaLabel)}</span><span class="ar">${ICON.arrow}</span></a>` : "");
  const phoneBtn = tel ? `<a class="btn ghost" href="${tel}">${ICON.phone}<span class="t">${esc(phone)}</span></a>` : "";

  const nav = [about ? `<a href="#entreprise">L'entreprise</a>` : "", services.length ? `<a href="#prestations">Prestations</a>` : "", reviews.length ? `<a href="#avis">Avis</a>` : "", hasInfo ? `<a href="#contact">Contact</a>` : ""].join("");

  const specs = [["Secteur", city ? `${city} et alentours` : ""], ["Depuis", since], ["Horaires", hours[0] || ""]].filter(([, v]) => v).slice(0, 3);
  const specsHtml = specs.length ? `<dl class="specs ld d4">${specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${nowrapTimes(v)}</dd></div>`).join("")}</dl>` : "";

  const sheet = `<div class="sheet"><div class="sh-top"><span>Fig. 01 — Coupe de principe</span><span>Éch. 1:50</span></div><div class="svgbox" id="board">${drawing(trade.part)}<span class="xh" aria-hidden="true"><i class="xv"></i><i class="xhz"></i><b class="xr"></b></span></div><ol class="legend">${LEGEND.map(([p, l], i) => `<li class="${p === trade.part ? "on" : ""}"><b>${i + 1}</b>${l}</li>`).join("")}</ol><div class="cart"><div class="c1"><span>Entreprise</span><strong>${esc(name)}</strong></div><div><span>${city ? "Lieu" : "Métier"}</span><strong>${esc(city || trade.label)}</strong></div><div><span>Feuille</span><strong>01 / 01</strong></div></div></div>`;
  const plate = hasPhoto ? `<figure class="plate"><span class="dimh" aria-hidden="true"><i></i><em>Réalisation</em><i></i></span><div class="pimg"><img src="${photos[0]}" alt="${esc(name)}" fetchpriority="high" decoding="async" onerror="var h=document.getElementById('accueil');if(h)h.classList.remove('has-photo');this.closest('.plate').remove()"></div><figcaption><span>Fig. 01</span><span>${esc(name)}</span></figcaption></figure>` : "";

  const kicker = `${esc(trade.label)}${city ? `<span class="sep" aria-hidden="true"></span>${esc(city)}` : ""}`;

  const ruler = [...services.map((s) => s.title).filter((t) => t && t.length < 42)];
  if (ruler.length < 4) ruler.push(...[trade.label, city ? `${city} et alentours` : "", "Travail soigné", "Devis détaillé"].filter(Boolean));
  const rl = ruler.map((t) => `<span>${esc(t)}</span><b aria-hidden="true">+</b>`).join("");

  let aboutHtml = "";
  if (about) {
    const m = about.match(/^(.{20,240}?[.!?…])\s+(.+)$/s);
    const lead = m ? m[1] : about;
    const rest = m ? m[2] : "";
    const fiche = [["Métier", trade.label], ["Ville", city], ["Depuis", since], ["Adresse", address], ["Téléphone", phone]].filter(([, v]) => v);
    aboutHtml = `<section class="about paper" id="entreprise"><div class="wrap ab"><div class="ab-side"><p class="eyebrow rv"><i>${num()}</i>L'entreprise</p>${since ? `<div class="since rv" aria-label="Depuis ${esc(since)}"><span class="sn">${esc(since)}</span><span class="sd" aria-hidden="true"><i></i><em>année de création</em><i></i></span></div>` : ""}</div><div class="ab-body"><p class="lead rv${lead.length > 180 ? " long" : ""}">${esc(lead)}</p>${rest ? `<p class="rest rv">${esc(rest)}</p>` : ""}${fiche.length ? `<dl class="fiche rv"><div class="fh"><span>Fiche</span><span>${esc(initials(name) || "—")}</span></div>${fiche.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}</div></div></section>`;
  }

  const svcHtml = services.length
    ? `<section class="svc paper" id="prestations"><div class="wrap"><div class="sec-head"><p class="eyebrow rv"><i>${num()}</i>Prestations</p><h2 class="rv">Nos travaux,<br><span class="mu">dans le détail.</span></h2></div><ol class="cards c${services.length === 4 ? 4 : Math.min(services.length, 3)}">${services.map((s, i) => `<li class="card rv" style="--d:${(i % 3) * 80}ms"><span class="cm tl" aria-hidden="true"></span><span class="cm br" aria-hidden="true"></span><div class="ct"><span class="ref">A·${String(i + 1).padStart(2, "0")}</span><span class="ic">${iconFor(`${s.title} ${s.text}`)}</span></div><h3>${esc(s.title || s.text)}</h3>${s.title && s.text ? `<p>${esc(s.text)}</p>` : ""}<div class="cf">${s.price ? `<span class="lbl">Tarif</span><span class="pr">${esc(s.price)}</span>` : ctaHref ? `<a class="ask" href="${ctaHref}">Demander un devis<span>${ICON.arrow}</span></a>` : `<span class="lbl">Sur demande</span>`}</div></li>`).join("")}</ol></div></section>`
    : "";

  const gallery = photos.slice(1);
  const galleryHtml = gallery.length
    ? `<section class="gal paper" aria-label="Réalisations"><div class="wrap"><div class="sec-head"><p class="eyebrow rv"><i>${num()}</i>Réalisations</p></div><div class="g g${Math.min(gallery.length, 4)}">${gallery.map((p, i) => `<figure class="rv" style="--d:${(i % 4) * 70}ms"><img src="${p}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.remove()"><figcaption>Fig. ${String(i + 2).padStart(2, "0")}</figcaption></figure>`).join("")}</div></div></section>`
    : "";

  const first = tel && mail ? "Par téléphone ou par e-mail : quelques mots sur vos travaux suffisent." : tel ? "Un appel suffit : vous nous décrivez vos travaux." : mail ? "Un e-mail suffit : vous nous décrivez vos travaux." : "Vous nous décrivez vos travaux et vos contraintes.";
  const steps = [["Votre demande", first], ["L'étude", "Mesures, contraintes, matériaux : on fait le point avec vous."], ["Le devis", "Détaillé poste par poste, avant le moindre travail."], ["Le chantier", "Travaux soignés, chantier propre, finitions vérifiées ensemble."]];
  const processHtml = `<section class="proc blue"><div class="bgrid" aria-hidden="true"></div><div class="wrap"><div class="sec-head"><p class="eyebrow rv"><i>${num()}</i>Méthode</p><h2 class="rv">Du premier appel<br><span class="mu">à la réception.</span></h2></div><ol class="steps">${steps.map(([t, p], i) => `<li class="rv" style="--d:${i * 90}ms"><div class="sn"><span>${String(i + 1).padStart(2, "0")}</span><i aria-hidden="true"></i></div><h3>${t}</h3><p>${esc(p)}</p></li>`).join("")}</ol></div></section>`;

  const stars = (r) => (r ? `<span class="stars" role="img" aria-label="${r} sur 5">${"★".repeat(r)}<s>${"★".repeat(5 - r)}</s></span>` : "");
  const reviewsHtml = reviews.length
    ? `<section class="rev paper" id="avis"><div class="wrap"><div class="sec-head"><p class="eyebrow rv"><i>${num()}</i>Avis clients</p><h2 class="rv">Ils nous ont confié<br><span class="mu">leurs travaux.</span></h2></div><div class="rl r${Math.min(reviews.length, 3)}">${reviews.map((r, i) => `<figure class="review rv" style="--d:${(i % 3) * 90}ms"><span class="q" aria-hidden="true">“</span><blockquote>${esc(r.text)}</blockquote><figcaption>${r.author ? `<span>${esc(r.author)}</span>` : "<span></span>"}${stars(r.rating)}</figcaption></figure>`).join("")}</div></div></section>`
    : "";

  const place = [address, city].filter(Boolean).join(", ");
  const rows = [
    place ? `<div class="row rv"><span class="k">Adresse</span><div class="v"><p>${address ? `${esc(address)}<br>` : ""}${esc(city)}</p>${map ? `<a class="lnk" href="${map}" target="_blank" rel="noopener">Itinéraire ${ICON.out}</a>` : ""}</div></div>` : "",
    tel ? `<div class="row rv"><span class="k">Téléphone</span><div class="v"><a class="big" href="${tel}">${esc(phone)}</a></div></div>` : "",
    mail ? `<div class="row rv"><span class="k">E-mail</span><div class="v"><a class="lnk mail" href="${mail}">${esc(email)}</a></div></div>` : "",
    hours.length ? `<div class="row rv"><span class="k">Horaires</span><div class="v"><dl class="hours">${hoursRows(hours)}</dl></div></div>` : "",
    social ? `<div class="row rv"><span class="k">${socialLabel(data.social)}</span><div class="v"><a class="lnk" href="${social}" target="_blank" rel="noopener">Voir la page ${ICON.out}</a></div></div>` : "",
  ].filter(Boolean).join("");
  const zone = place ? `<div class="zone rv"><div class="zmap">${zoneMap(city || address)}<div class="sweep" aria-hidden="true"></div><span class="pin" aria-hidden="true"><i></i></span><span class="zl">${esc(city || address)}</span></div><div class="zc"><span>Zone d'intervention</span><strong>${esc(city ? `${city} et alentours` : address)}</strong>${map ? `<a href="${map}" target="_blank" rel="noopener" aria-label="Voir sur la carte">${ICON.out}</a>` : ""}</div></div>` : "";
  const infosHtml = hasInfo
    ? `<section class="infos paper" id="contact"><div class="wrap"><div class="sec-head"><p class="eyebrow rv"><i>${num()}</i>Infos pratiques</p><h2 class="rv">${city ? `Intervention à ${esc(city)}<br><span class="mu">et alentours.</span>` : `Nous<br><span class="mu">joindre.</span>`}</h2></div><div class="ig${zone ? "" : " solo"}">${zone}<div class="rows">${rows}</div></div></div></section>`
    : "";

  const opts = services.map((s) => s.title).filter(Boolean).slice(0, 12);
  const form = mail ? `<form class="qf rv" id="qf" data-to="${esc(email)}" data-name="${esc(name)}" action="${mail}" method="post" enctype="text/plain"><div class="qf-top"><span>Demande de devis</span>${city ? `<span>${esc(city)}</span>` : ""}</div><div class="fr two"><label><span>Nom</span><input name="nom" autocomplete="name" required></label><label><span>Téléphone</span><input name="telephone" type="tel" autocomplete="tel"></label></div><div class="fr two"><label><span>Commune</span><input name="commune" autocomplete="address-level2"${city ? ` placeholder="${esc(city)}"` : ""}></label><label><span>Travaux</span><select name="travaux">${opts.map((o) => `<option>${esc(o)}</option>`).join("")}<option>Autre</option></select></label></div><div class="fr"><label><span>Votre projet</span><textarea name="projet" rows="4" placeholder="Nature des travaux, dimensions, délais…"></textarea></label></div><button class="btn wide" type="submit"><span class="t">Envoyer ma demande</span><span class="ar">${ICON.arrow}</span></button><p class="qf-note">Votre messagerie s'ouvre avec la demande prête à envoyer.</p></form>` : "";
  const endHtml = tel || mail || place
    ? `<section class="end blue" id="devis"><div class="bgrid" aria-hidden="true"></div><div class="wrap eg${form ? "" : " solo"}"><div class="ec"><p class="eyebrow rv"><i>${num()}</i>${mail ? "Devis" : "Contact"}</p><h2 class="rv">Un projet de travaux&nbsp;?<br><span class="mu">${mail || tel ? "Parlons-en." : "Passez nous voir."}</span></h2><p class="ep rv">${mail ? "Décrivez votre projet en quelques lignes, nous revenons vers vous avec un devis détaillé." : tel ? "Un appel pour décrire vos travaux, et on organise la suite ensemble." : esc(place)}</p>${tel ? `<a class="bigtel rv" href="${tel}"><span>${mail ? "Ou appelez directement" : "Appelez-nous"}</span><strong>${esc(phone)}</strong></a>` : !mail && map ? `<div class="acts rv"><a class="btn" href="${map}" target="_blank" rel="noopener"><span class="t">Itinéraire</span><span class="ar">${ICON.out}</span></a></div>` : ""}</div>${form}</div></section>`
    : "";

  const dock = ctaHref ? `<div class="dock" id="dock">${tel && ctaHref !== tel ? `<a class="dk-tel" href="${tel}" aria-label="Appeler le ${esc(phone)}">${ICON.phone}</a>` : ""}<a class="dk-cta" href="${ctaHref}">${esc(ctaLabel)}${ICON.arrow}</a></div>` : "";

  const foot = [["Entreprise", name], ["Adresse", place], ["Téléphone", phone], ["Métier", trade.label]].filter(([, v]) => v);

  const css = `
:root{--ink:#0D1114;--ink2:#11171B;--wh:#F3F1EC;--wh-m:rgba(243,241,236,.64);--wh-s:rgba(243,241,236,.42);--wh-f:rgba(243,241,236,.12);--bp:rgba(150,186,214,.07);--bp2:rgba(150,186,214,.13);--paper:#F1EEE7;--paper2:#E8E4DA;--card:#FAF8F3;--tx:#111417;--tx-m:rgba(17,20,23,.66);--tx-s:rgba(17,20,23,.42);--tx-f:rgba(17,20,23,.12);--acc:${acc};--on-acc:${onAcc};--accp:${accp};--on-accp:${onAccp};--acc-a:${alpha(acc, 0.16)};--acc-b:${alpha(acc, 0.34)};--accp-a:${alpha(accp, 0.1)};--disp:"Bricolage Grotesque","Arial Narrow","Helvetica Neue",Arial,sans-serif;--mono:"IBM Plex Mono",ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;--ease:cubic-bezier(.16,1,.3,1)}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%;scroll-padding-top:84px}
body{background:var(--ink);color:var(--wh);font-family:var(--disp);font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:inherit;text-decoration:none}
img{display:block;max-width:100%}
svg{display:block}
h1,h2,h3{font-weight:700;overflow-wrap:break-word}
section{position:relative}
:focus-visible{outline:2px solid var(--acc);outline-offset:3px}
.paper :focus-visible{outline-color:var(--accp)}
.wrap{width:100%;max-width:1320px;margin:0 auto;padding:0 20px;position:relative}
@media(min-width:768px){.wrap{padding:0 44px}}
.paper{background:var(--paper);color:var(--tx)}
.eyebrow{display:flex;align-items:center;gap:12px;font-family:var(--mono);font-size:12px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;color:var(--wh-m)}
.paper .eyebrow{color:var(--tx-m)}
.eyebrow i{font-style:normal;display:inline-grid;place-items:center;min-width:34px;height:24px;padding:0 6px;border:1px solid currentColor;color:var(--acc);letter-spacing:.06em}
.paper .eyebrow i{color:var(--accp)}
h2{font-size:clamp(40px,5.6vw,84px);line-height:.98;letter-spacing:-.03em;font-weight:750;font-stretch:86%;font-variation-settings:"opsz" 96}
h2 .mu{color:var(--wh-s)}
.paper h2 .mu{color:var(--tx-s)}
.sec-head{display:grid;gap:22px;margin-bottom:clamp(40px,6vw,72px)}
/* buttons */
.btn{display:inline-flex;align-items:center;gap:14px;min-height:54px;max-width:100%;padding:6px 6px 6px 24px;border-radius:999px;background:var(--acc);color:var(--on-acc);font-weight:700;font-size:15px;letter-spacing:.005em;transition:transform .5s var(--ease),box-shadow .5s var(--ease),background .3s;box-shadow:0 18px 40px -18px var(--acc-b)}
.btn .t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.btn .ar{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:var(--on-acc);color:var(--acc);transition:transform .5s var(--ease)}
.btn svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.btn:hover{transform:translateY(-2px)}
.btn:hover .ar{transform:translateX(3px)}
.btn.ghost{background:transparent;color:var(--wh);box-shadow:inset 0 0 0 1px var(--wh-f);padding:6px 22px 6px 18px;gap:10px}
.btn.ghost svg{fill:currentColor;stroke:none;width:15px;height:15px;color:var(--acc)}
.btn.ghost:hover{box-shadow:inset 0 0 0 1px var(--wh-s)}
.btn.wide{width:100%;justify-content:space-between}
.acts{display:flex;flex-wrap:wrap;gap:10px}
/* header */
.top{position:fixed;top:0;left:0;right:0;z-index:50;transition:background .4s,box-shadow .4s,backdrop-filter .4s}
.top.sc{background:rgba(13,17,20,.82);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 1px 0 var(--wh-f)}
.tin{display:flex;align-items:center;gap:16px;height:72px}
.brand{display:flex;align-items:center;gap:12px;min-width:0;flex:1}
.mk{position:relative;flex:none;display:grid;place-items:center;width:40px;height:40px;border:1px solid var(--wh-s);font-family:var(--mono);font-size:13px;font-weight:500;letter-spacing:.04em}
.mk:before,.mk:after{content:"";position:absolute;width:7px;height:7px;border-color:var(--acc);border-style:solid}
.mk:before{top:-4px;left:-4px;border-width:2px 0 0 2px}
.mk:after{bottom:-4px;right:-4px;border-width:0 2px 2px 0}
.bn{font-weight:700;font-size:16px;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.top nav{display:none;gap:28px;font-size:14px;color:var(--wh-m)}
.top nav a{padding:10px 0;transition:color .2s}
.top nav a:hover{color:var(--wh)}
.tact{display:flex;align-items:center;gap:10px;flex:none}
.tel{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--wh-f);font-family:var(--mono);font-size:14px}
.tel svg{width:16px;height:16px;fill:var(--acc)}
.tel .t{display:none}
.top .btn{display:none;min-height:44px;padding:4px 4px 4px 18px;font-size:14px}
.top .btn .ar{width:36px;height:36px}
@media(min-width:1080px){.top nav{display:flex}.brand{flex:0 1 auto;max-width:34%}.tin{justify-content:space-between}}
@media(min-width:768px){.top .btn{display:inline-flex}.tel{width:auto;padding:0 18px 0 14px;border-radius:999px;display:flex;gap:9px;min-height:44px}.tel .t{display:inline}}
/* hero */
.hero{min-height:100svh;padding:112px 0 56px;overflow:hidden;background:radial-gradient(120% 80% at 70% 30%,#141B20 0%,var(--ink) 60%)}
.hgrid,.bgrid{position:absolute;inset:-160px 0 0;pointer-events:none;background-image:linear-gradient(var(--bp2) 1px,transparent 1px),linear-gradient(90deg,var(--bp2) 1px,transparent 1px),linear-gradient(var(--bp) 1px,transparent 1px),linear-gradient(90deg,var(--bp) 1px,transparent 1px);background-size:120px 120px,120px 120px,24px 24px,24px 24px;background-position:-1px -1px;-webkit-mask-image:radial-gradient(90% 70% at 60% 45%,#000 30%,transparent 85%);mask-image:radial-gradient(90% 70% at 60% 45%,#000 30%,transparent 85%);will-change:transform}
.reg{position:absolute;width:22px;height:22px;pointer-events:none;opacity:.5}
.reg:before,.reg:after{content:"";position:absolute;background:var(--wh-s)}
.reg:before{left:50%;top:0;bottom:0;width:1px}
.reg:after{top:50%;left:0;right:0;height:1px}
.reg.a{top:92px;left:12px}.reg.b{top:92px;right:12px}.reg.c{bottom:20px;left:12px}.reg.d{bottom:20px;right:12px}
.hin{display:grid;gap:48px;align-items:center}
.kicker{display:flex;align-items:center;flex-wrap:wrap;gap:10px 12px;font-family:var(--mono);font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--wh-m);margin-bottom:26px}
.kicker:before{content:"";width:9px;height:9px;background:var(--acc);box-shadow:0 0 0 4px var(--acc-a)}
.kicker .sep{width:22px;height:1px;background:var(--wh-s)}
.nm{--k:.8;font-size:calc(var(--mfs) * var(--k));line-height:.92;letter-spacing:-.028em;font-weight:800;font-stretch:80%;font-variation-settings:"opsz" 96;overflow-wrap:anywhere;hyphens:manual;max-width:100%}
.fl .nm{--k:1}
.nm .ol{display:block;color:var(--wh-s)}
@supports ((-webkit-background-clip:text) or (background-clip:text)){.nm .ol{color:transparent;background:repeating-linear-gradient(-45deg,var(--wh) 0 2px,rgba(243,241,236,.16) 2px 5px);-webkit-background-clip:text;background-clip:text}}
.tag{margin-top:26px;font-size:clamp(18px,1.6vw,22px);line-height:1.45;color:var(--wh-m);max-width:34em;font-weight:400}
.hcopy .acts{margin-top:34px}
.specs{display:grid;grid-template-columns:1fr;margin-top:44px;border-top:1px solid var(--wh-f)}
.specs div{padding:14px 0;border-bottom:1px solid var(--wh-f);display:flex;gap:16px;align-items:baseline}
.specs dt{font-family:var(--mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--wh-s);flex:none;width:92px}
.specs dd{font-size:15px;min-width:0;overflow-wrap:anywhere}
.nw{white-space:nowrap}
@media(min-width:640px){.specs{grid-template-columns:repeat(var(--sc,3),minmax(0,1fr));border-bottom:1px solid var(--wh-f)}.specs div{display:block;border-bottom:0;padding:16px 18px 4px 0}.specs div+div{border-left:1px solid var(--wh-f);padding-left:18px}.specs dt{width:auto;margin-bottom:6px}}
@media(min-width:1080px){
.hero{display:flex;align-items:center;padding:120px 0 64px}
.hin{grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:64px}
.nm.xl{font-size:calc(clamp(84px,9.4vw,150px) * var(--k))}.nm.l{font-size:calc(clamp(72px,7.6vw,124px) * var(--k))}.nm.m{font-size:calc(clamp(58px,5.8vw,94px) * var(--k))}.nm.s{font-size:calc(clamp(46px,4.5vw,72px) * var(--k))}.nm.xs{font-size:calc(clamp(38px,3.6vw,56px) * var(--k))}
}
/* drawing sheet */
.hart{position:relative;min-width:0}
.sheet{position:relative;border:1px solid var(--wh-f);background:linear-gradient(180deg,rgba(20,27,32,.7),rgba(13,17,20,.6))}
.sheet:before{content:"";position:absolute;inset:6px;border:1px solid rgba(243,241,236,.06);pointer-events:none}
.sh-top{display:flex;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid var(--wh-f);font-family:var(--mono);font-size:12px;letter-spacing:.08em;color:var(--wh-s)}
.sh-top span:last-child{flex:none}
.svgbox{position:relative;padding:14px 10px 4px;overflow:hidden}
.dw{width:100%;height:auto;color:var(--wh);overflow:visible}
.dw .ln{fill:none;stroke:rgba(243,241,236,.62);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.dw .ln .tl{stroke-width:1.2}
.dw .ln.hl{stroke:var(--acc);stroke-width:2.2}
.dw .wire path:not(.sol){stroke-dasharray:5 5}
.dw .soft{color:rgba(243,241,236,.16)}
.dw .dim{fill:none;stroke:rgba(150,186,214,.55);stroke-width:1}
.dw .lab text{fill:rgba(150,186,214,.85);font-family:var(--mono);font-size:13px;letter-spacing:.04em}
.dw .call path{fill:none;stroke:rgba(243,241,236,.35);stroke-width:1}
.dw .call circle{fill:var(--ink);stroke:rgba(243,241,236,.5);stroke-width:1.2}
.dw .call text{fill:var(--wh);font-family:var(--mono);font-size:13px;font-weight:500}
.dw .call .on path{stroke:var(--acc)}
.dw .call .on circle{fill:var(--acc);stroke:var(--acc)}
.dw .call .on text{fill:var(--on-acc)}
.legend{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:6px 16px;padding:12px 16px 14px;font-size:13px;color:var(--wh-s)}
.legend li{display:flex;align-items:center;gap:9px;min-width:0}
.legend b{flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;border:1px solid var(--wh-f);font-family:var(--mono);font-size:12px;font-weight:500}
.legend li.on{color:var(--wh)}
.legend li.on b{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}
.cart{display:grid;grid-template-columns:1.6fr 1fr .8fr;border-top:1px solid var(--wh-f)}
.cart div{padding:10px 14px 12px;min-width:0}
.cart div+div{border-left:1px solid var(--wh-f)}
.cart span{display:block;font-family:var(--mono);font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--wh-s)}
.cart strong{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.xh{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s}
.xh i{position:absolute;background:var(--acc-b)}
.xv{top:0;bottom:0;width:1px;left:var(--cx,50%)}
.xhz{left:0;right:0;height:1px;top:var(--cy,50%)}
.xr{position:absolute;left:var(--cx,50%);top:var(--cy,50%);transform:translate(10px,10px);font-family:var(--mono);font-size:12px;font-weight:500;color:var(--acc);white-space:nowrap;background:rgba(13,17,20,.8);padding:2px 6px}
.svgbox.on .xh{opacity:1}
@media(max-width:520px){.dw .lab,.dw .call text{display:none}.dw .call circle{r:7}.legend{grid-template-columns:1fr}.cart{grid-template-columns:1fr 1fr}.cart .c1{grid-column:1/-1;border-bottom:1px solid var(--wh-f)}.cart div:nth-child(2){border-left:0}}
/* photo plate */
.plate{position:relative;padding:34px 0 0 0}
.dimh{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;gap:12px;font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:rgba(150,186,214,.85)}
.dimh i{flex:1;height:1px;background:rgba(150,186,214,.5);position:relative}
.dimh i:first-child:before,.dimh i:last-child:after{content:"";position:absolute;top:-6px;width:1px;height:13px;background:rgba(150,186,214,.7)}
.dimh i:first-child:before{left:0}.dimh i:last-child:after{right:0}
.dimh em{font-style:normal}
.pimg{position:relative;aspect-ratio:4/5;overflow:hidden;background:var(--ink2);box-shadow:0 0 0 1px var(--wh-f),0 40px 80px -40px #000}
.pimg img{width:100%;height:100%;object-fit:cover;transform:scale(1.06);transition:transform 1.6s var(--ease)}
.ready .pimg img{transform:scale(1)}
.pimg:after{content:"";position:absolute;inset:0;background-image:linear-gradient(var(--bp) 1px,transparent 1px),linear-gradient(90deg,var(--bp) 1px,transparent 1px);background-size:40px 40px;mix-blend-mode:screen;pointer-events:none}
.plate figcaption{display:flex;justify-content:space-between;gap:16px;padding-top:12px;font-family:var(--mono);font-size:12px;letter-spacing:.08em;color:var(--wh-s)}
.plate figcaption span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.hero .sheet{display:var(--sheet,block)}
.hero.has-photo{--sheet:none}
@media(min-width:1080px){.has-photo .plate{max-width:500px;margin-left:auto}}
/* ruler band */
.ruler{position:relative;background:var(--paper);color:var(--tx);overflow:hidden;padding:26px 0 22px;border-bottom:1px solid var(--tx-f)}
.ruler:before,.ruler:after{content:"";position:absolute;left:0;right:0;height:14px;pointer-events:none;background-image:repeating-linear-gradient(90deg,var(--tx) 0 1px,transparent 1px 60px),repeating-linear-gradient(90deg,var(--tx-s) 0 1px,transparent 1px 12px);background-size:100% 14px,100% 7px;background-repeat:no-repeat}
.ruler:before{top:0}
.ruler:after{bottom:0;transform:scaleY(-1);opacity:.5}
.track{display:flex;width:max-content;animation:run 46s linear infinite}
.track div{display:flex;align-items:center;flex:none}
.track span{font-family:var(--mono);font-size:13px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;white-space:nowrap;padding:0 26px}
.track b{color:var(--accp);font-family:var(--mono);font-weight:400;font-size:18px}
@keyframes run{to{transform:translateX(-50%)}}
/* about */
.about{padding:clamp(88px,11vw,160px) 0}
.ab{display:grid;gap:44px}
.ab-side{display:grid;gap:34px;align-content:start}
.since{display:grid;gap:8px;max-width:340px}
.since .sn{font-size:clamp(76px,9vw,128px);line-height:.85;font-weight:800;font-stretch:76%;letter-spacing:-.01em;color:var(--tx-s)}
@supports ((-webkit-background-clip:text) or (background-clip:text)){.since .sn{color:transparent;background:repeating-linear-gradient(-45deg,var(--tx) 0 2px,rgba(17,20,23,.12) 2px 5px);-webkit-background-clip:text;background-clip:text}}
.since .sd{display:flex;align-items:center;gap:10px;font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--tx-m)}
.since .sd i{flex:1;height:1px;background:var(--tx-s);position:relative}
.since .sd i:first-child:before,.since .sd i:last-child:after{content:"";position:absolute;top:-5px;width:1px;height:11px;background:var(--tx-m)}
.since .sd i:first-child:before{left:0}.since .sd i:last-child:after{right:0}
.since .sd em{font-style:normal}
.fiche{display:grid;grid-template-columns:1fr;margin-top:44px;border:1px solid var(--tx-f);background:var(--card)}
@media(min-width:700px){.fiche{grid-template-columns:1fr 1fr}.fiche .fh{grid-column:1/-1}.fiche div:not(.fh):nth-child(odd){border-left:1px solid var(--tx-f)}}
.fiche .fh{display:flex;justify-content:space-between;padding:10px 16px;background:var(--tx);color:var(--paper);font-family:var(--mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase}
.fiche div:not(.fh){display:grid;grid-template-columns:104px 1fr;gap:12px;padding:12px 16px;border-top:1px solid var(--tx-f);align-items:baseline}
.fiche dt{font-family:var(--mono);font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--tx-s)}
.fiche dd{font-size:15px;font-weight:500;min-width:0;overflow-wrap:anywhere}
.lead{font-size:clamp(28px,3.4vw,50px);line-height:1.12;letter-spacing:-.03em;font-weight:600;font-stretch:90%;text-wrap:balance}
.lead.long{font-size:clamp(24px,2.6vw,38px)}
.rest{margin-top:30px;font-size:18px;line-height:1.65;color:var(--tx-m);max-width:40em}
@media(min-width:980px){.ab{grid-template-columns:minmax(0,4fr) minmax(0,8fr);gap:72px}.ab-body{padding-top:44px}}
/* services */
.svc{padding:clamp(80px,10vw,144px) 0;background:var(--paper2);overflow:hidden}
.svc:before,.infos:before{content:"";position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(17,20,23,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(17,20,23,.05) 1px,transparent 1px);background-size:24px 24px;-webkit-mask-image:linear-gradient(180deg,#000,transparent 70%);mask-image:linear-gradient(180deg,#000,transparent 70%)}
.cards{list-style:none;display:grid;gap:16px;grid-template-columns:1fr}
@media(min-width:700px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.cards.c1{grid-template-columns:minmax(0,560px)}}
@media(min-width:1080px){.cards.c3{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(min-width:1240px){.cards.c4{grid-template-columns:repeat(4,minmax(0,1fr))}}
.card{position:relative;display:flex;flex-direction:column;padding:24px 24px 20px;background:var(--card);box-shadow:0 0 0 1px var(--tx-f);transition:transform .6s var(--ease),box-shadow .6s var(--ease)}
.card:hover{transform:translateY(-4px);box-shadow:0 0 0 1px var(--tx-s),0 30px 60px -36px rgba(17,20,23,.4)}
.cm{position:absolute;width:14px;height:14px;border-color:var(--accp);border-style:solid;transition:all .5s var(--ease)}
.cm.tl{top:-1px;left:-1px;border-width:2px 0 0 2px}
.cm.br{bottom:-1px;right:-1px;border-width:0 2px 2px 0}
.card:hover .cm{width:28px;height:28px}
.ct{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:auto;padding-bottom:28px}
@media(min-width:700px){.ct{padding-bottom:48px}}
.ref{font-family:var(--mono);font-size:12px;letter-spacing:.12em;color:var(--tx-s)}
.ic{display:grid;place-items:center;width:52px;height:52px;border:1px dashed var(--tx-s);border-radius:50%;color:var(--tx)}
.ic svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.card:hover .ic{border-style:solid;border-color:var(--accp);color:var(--accp)}
.card h3{font-size:clamp(24px,2.2vw,30px);line-height:1.05;letter-spacing:-.025em;font-weight:700;font-stretch:88%}
.card p{margin-top:10px;font-size:15px;line-height:1.55;color:var(--tx-m)}
.cf{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:22px;padding-top:14px;border-top:1px dashed var(--tx-f);min-height:44px}
.cf .lbl{font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--tx-s)}
.cf .pr{font-family:var(--mono);font-size:16px;font-weight:500;text-align:right;overflow-wrap:anywhere}
.ask{display:inline-flex;align-items:center;gap:8px;min-height:40px;font-size:14px;font-weight:600;color:var(--accp)}
.ask svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;transition:transform .4s var(--ease)}
.ask:hover svg{transform:translateX(3px)}
/* gallery */
.gal{padding:0 0 clamp(80px,10vw,140px);background:var(--paper2)}
.svc+.gal{padding-top:0}
.about+.gal{padding-top:clamp(40px,6vw,80px);background:var(--paper)}
.g{display:grid;gap:14px;grid-template-columns:1fr}
.g figure{position:relative;overflow:hidden;background:var(--tx-f);aspect-ratio:4/3}
.g img{width:100%;height:100%;object-fit:cover;transition:transform 1.2s var(--ease)}
.g figure:hover img{transform:scale(1.04)}
.g figcaption{position:absolute;left:10px;bottom:10px;font-family:var(--mono);font-size:12px;letter-spacing:.08em;background:var(--paper);color:var(--tx);padding:3px 8px}
@media(min-width:700px){.g.g2,.g.g4{grid-template-columns:1fr 1fr}.g.g3{grid-template-columns:1.4fr 1fr}.g.g3 figure:first-child{grid-row:span 2;aspect-ratio:auto}.g.g1 figure{aspect-ratio:21/9}}
@media(min-width:1080px){.g.g4{grid-template-columns:repeat(3,1fr)}.g.g4 figure:first-child{grid-column:span 2;grid-row:span 2;aspect-ratio:auto}}
/* process */
.blue{background:var(--ink);overflow:hidden}
.blue .bgrid{inset:0;-webkit-mask-image:linear-gradient(180deg,transparent,#000 30%,#000 70%,transparent);mask-image:linear-gradient(180deg,transparent,#000 30%,#000 70%,transparent)}
.proc{padding:clamp(88px,11vw,150px) 0}
.steps{list-style:none;display:grid;gap:0;grid-template-columns:1fr;counter-reset:s}
.steps li{position:relative;padding:26px 0 30px;border-top:1px solid var(--wh-f)}
.steps .sn{display:flex;align-items:center;gap:14px;margin-bottom:22px}
.steps .sn span{display:grid;place-items:center;width:46px;height:46px;border:1px solid var(--wh-s);font-family:var(--mono);font-size:14px;font-weight:500;background:var(--ink)}
.steps li:first-child .sn span,.steps li:hover .sn span{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}
.steps .sn i{flex:1;height:1px;background:repeating-linear-gradient(90deg,var(--wh-s) 0 6px,transparent 6px 12px)}
.steps li:last-child .sn i{background:none}
.steps h3{font-size:26px;letter-spacing:-.025em;line-height:1.1;font-weight:700;font-stretch:88%}
.steps p{margin-top:10px;font-size:15px;line-height:1.6;color:var(--wh-m);max-width:24em}
@media(min-width:900px){.steps{grid-template-columns:repeat(4,minmax(0,1fr))}.steps li{border-top:0;padding:0 28px 0 0}}
/* reviews */
.rev{padding:clamp(88px,11vw,150px) 0}
.rl{display:grid;gap:16px;grid-template-columns:1fr}
@media(min-width:760px){.rl.r2,.rl.r3{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1080px){.rl.r3{grid-template-columns:repeat(3,minmax(0,1fr))}}
.review{position:relative;display:flex;flex-direction:column;gap:24px;padding:30px 28px 24px;background:var(--card);box-shadow:0 0 0 1px var(--tx-f)}
.review .q{position:absolute;top:10px;right:22px;font-size:90px;line-height:1;font-weight:800;color:var(--accp);opacity:.2}
.review blockquote{padding-right:36px;font-size:clamp(19px,1.6vw,22px);line-height:1.45;letter-spacing:-.01em;font-weight:500;flex:1}
.review figcaption{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:16px;border-top:1px dashed var(--tx-f);font-family:var(--mono);font-size:13px;letter-spacing:.06em;color:var(--tx-m)}
.stars{color:var(--accp);letter-spacing:.12em;font-size:14px;flex:none}
.stars s{text-decoration:none;color:var(--tx-f)}
/* infos */
.infos{padding:clamp(88px,11vw,150px) 0;overflow:hidden}
.rev+.infos{background:var(--paper2)}
.ig{display:grid;gap:40px;position:relative}
@media(min-width:980px){.ig{grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:72px;align-items:start}.ig.solo{grid-template-columns:minmax(0,760px)}}
.zone{background:var(--card);box-shadow:0 0 0 1px var(--tx-f)}
.zmap{position:relative;aspect-ratio:1/1;overflow:hidden;background:var(--paper);background-image:linear-gradient(rgba(17,20,23,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(17,20,23,.06) 1px,transparent 1px);background-size:20px 20px}
.zmap svg{position:absolute;inset:0;width:100%;height:100%}
.zmap .river{fill:none;stroke:var(--accp-a);stroke-width:16;stroke-linecap:round}
.zmap .roads path{fill:none;stroke:rgba(17,20,23,.3);stroke-width:2.2;stroke-linecap:round}
.zmap .minor path{fill:none;stroke:rgba(17,20,23,.18);stroke-width:1.2;stroke-linecap:round}
.zmap .rings circle{fill:none;stroke:var(--accp);stroke-width:1.2;stroke-dasharray:3 5;opacity:.55}
.zmap .rings circle:first-child{fill:var(--accp-a);stroke-dasharray:none;opacity:.8}
.zmap .axes{stroke:rgba(17,20,23,.14);stroke-width:1}
.zmap .nord path{fill:var(--tx)}
.zmap .nord text{font-family:var(--mono);font-size:13px;font-weight:500;fill:var(--tx)}
.sweep{position:absolute;inset:0;border-radius:50%;transform:scale(.88);background:conic-gradient(from 0deg,transparent 0deg,transparent 300deg,var(--accp-a) 355deg,transparent 360deg);animation:sweep 7s linear infinite;pointer-events:none}
@keyframes sweep{to{transform:scale(.88) rotate(360deg)}}
.pin{position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:var(--accp);box-shadow:0 0 0 5px var(--card),0 0 0 6px var(--accp)}
.pin i{position:absolute;inset:-6px;border-radius:50%;border:2px solid var(--accp);animation:ping 2.4s var(--ease) infinite}
@keyframes ping{from{transform:scale(.6);opacity:1}to{transform:scale(3);opacity:0}}
.zl{position:absolute;left:50%;top:calc(50% + 26px);transform:translateX(-50%);max-width:80%;padding:5px 12px;background:var(--tx);color:var(--paper);font-family:var(--mono);font-size:12px;font-weight:500;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.zc{display:flex;align-items:center;gap:14px;padding:14px 18px;border-top:1px solid var(--tx-f)}
.zc span{font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--tx-s);flex:none}
.zc strong{font-weight:600;font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.zc a{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--tx-f)}
.zc svg,.lnk svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
@media(max-width:520px){.zc span{display:none}}
.rows{border-top:1px solid var(--tx)}
.row{display:grid;grid-template-columns:1fr;gap:8px;padding:22px 0;border-bottom:1px solid var(--tx-f)}
@media(min-width:560px){.row{grid-template-columns:140px minmax(0,1fr);gap:24px}}
.row .k{font-family:var(--mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--tx-s);padding-top:4px}
.row .v{min-width:0;font-size:18px;line-height:1.5}
.row .big{font-size:clamp(28px,3vw,40px);font-weight:700;letter-spacing:-.02em;font-stretch:88%;line-height:1.1;display:inline-flex;align-items:center;min-height:44px}
.row .big:hover{color:var(--accp)}
.lnk{display:inline-flex;align-items:center;gap:8px;min-height:40px;margin-top:4px;font-weight:600;font-size:15px;color:var(--accp);border-bottom:1px solid transparent}
.lnk:hover{border-bottom-color:currentColor}
.lnk.mail{font-size:18px;overflow-wrap:anywhere;word-break:break-word;margin-top:0}
.hours{display:grid;gap:6px;max-width:440px}
.hr{display:flex;justify-content:space-between;gap:16px;padding-bottom:6px;border-bottom:1px dashed var(--tx-f);font-size:16px}
.hr:last-child{border-bottom:0}
.hr dt{color:var(--tx-m);min-width:0}
.hr dd{font-family:var(--mono);font-size:14px;text-align:right;min-width:0;overflow-wrap:anywhere}
.hr dd.full{text-align:left;font-family:inherit;font-size:16px}
/* final */
.end{padding:clamp(96px,12vw,170px) 0}
.eg{display:grid;gap:48px;align-items:center}
@media(min-width:1000px){.eg{grid-template-columns:minmax(0,1fr) minmax(0,520px);gap:80px}.eg.solo{grid-template-columns:minmax(0,820px)}}
.ec{display:grid;gap:24px;justify-items:start}
.end h2{font-size:clamp(42px,5.2vw,80px)}
.ep{font-size:18px;line-height:1.6;color:var(--wh-m);max-width:30em}
.bigtel{display:grid;gap:4px;margin-top:8px;padding:18px 26px 18px 22px;border-left:3px solid var(--acc);background:rgba(243,241,236,.04)}
.bigtel span{font-family:var(--mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--wh-s)}
.bigtel strong{font-size:clamp(30px,3.6vw,48px);font-weight:700;letter-spacing:-.02em;font-stretch:88%;line-height:1.05}
.bigtel:hover strong{color:var(--acc)}
.qf{position:relative;display:grid;gap:14px;padding:22px;background:rgba(17,23,27,.9);box-shadow:0 0 0 1px var(--wh-f),0 50px 90px -50px #000}
.qf:before{content:"";position:absolute;top:-1px;left:-1px;width:40px;height:40px;border-top:2px solid var(--acc);border-left:2px solid var(--acc);pointer-events:none}
.qf-top{display:flex;justify-content:space-between;gap:12px;padding-bottom:12px;border-bottom:1px dashed var(--wh-f);font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--wh-s)}
.qf-top span:first-child{color:var(--wh)}
.fr{display:grid;gap:14px}
@media(min-width:560px){.fr.two{grid-template-columns:1fr 1fr}}
.qf label{display:grid;gap:6px;min-width:0}
.qf label span{font-family:var(--mono);font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--wh-s)}
.qf input,.qf select,.qf textarea{width:100%;min-width:0;min-height:48px;padding:12px 14px;border:0;border-radius:0;background:rgba(243,241,236,.05);box-shadow:inset 0 -1px 0 var(--wh-s);color:var(--wh);font:inherit;font-size:16px;transition:box-shadow .3s,background .3s;-webkit-appearance:none;appearance:none}
.qf select{background-image:linear-gradient(45deg,transparent 50%,var(--wh-m) 50%),linear-gradient(135deg,var(--wh-m) 50%,transparent 50%);background-position:calc(100% - 20px) 21px,calc(100% - 15px) 21px;background-size:5px 5px;background-repeat:no-repeat;padding-right:36px}
.qf select option{background:var(--ink);color:var(--wh)}
.qf textarea{resize:vertical;min-height:110px;line-height:1.5}
.qf ::placeholder{color:rgba(243,241,236,.3)}
.qf input:focus,.qf select:focus,.qf textarea:focus{outline:none;background-color:rgba(243,241,236,.08);box-shadow:inset 0 -2px 0 var(--acc)}
.qf .btn{margin-top:6px;border:0;font:inherit;font-weight:700;font-size:15px;cursor:pointer;text-align:left}
.qf-note{font-size:13px;color:var(--wh-s)}
/* footer */
footer{background:#090C0E;color:var(--wh-m);padding:40px 0 20px}
.ft{border-top:1px solid var(--wh-f)}
.fb a{display:inline-flex;align-items:center;min-height:40px}
.ft{display:grid;grid-template-columns:1fr;border-left:1px solid var(--wh-f);border-right:1px solid var(--wh-f)}
.ft div{padding:16px 18px;border-bottom:1px solid var(--wh-f);min-width:0}
.ft span{display:block;font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--wh-s)}
.ft strong,.ft a{display:flex;align-items:center;min-height:40px;margin-top:-4px;margin-bottom:-10px;font-size:15px;font-weight:500;color:var(--wh);overflow-wrap:anywhere}
.ft a:hover{color:var(--acc)}
@media(min-width:760px){.ft{grid-template-columns:repeat(var(--fc,4),minmax(0,1fr))}.ft div+div{border-left:1px solid var(--wh-f)}}
.fb{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0 20px;padding-top:14px;font-family:var(--mono);font-size:12px;letter-spacing:.08em;color:var(--wh-s)}
/* mobile dock */
.dock{position:fixed;left:12px;right:12px;bottom:12px;z-index:55;display:flex;gap:8px;padding:6px;border-radius:999px;background:rgba(13,17,20,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 0 0 1px var(--wh-f),0 20px 40px -10px rgba(0,0,0,.6);transform:translateY(140%);transition:transform .6s var(--ease)}
.dock.on{transform:none}
.dk-tel{flex:none;display:grid;place-items:center;width:48px;height:48px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--wh-f)}
.dk-tel svg{width:17px;height:17px;fill:var(--acc)}
.dk-cta{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:10px;height:48px;padding:0 18px;border-radius:999px;background:var(--acc);color:var(--on-acc);font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden}
.dk-cta svg{flex:none;width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
@media(max-width:767px){body.has-dock{padding-bottom:76px}}
@media(min-width:768px){.dock{display:none}}
/* motion */
.js .ld{opacity:0;transform:translateY(26px);transition:opacity 1s var(--ease),transform 1.2s var(--ease)}
.js .ld.d2{transition-delay:.12s}.js .ld.d3{transition-delay:.24s}.js .ld.d4{transition-delay:.36s}.js .ld.d5{transition-delay:.2s}
.ready .ld{opacity:1;transform:none}
.js .dw .ln path,.js .dw .ln rect,.js .dw .ln circle,.js .dw .dim path{stroke-dasharray:1400;stroke-dashoffset:1400;transition:stroke-dashoffset 2.6s cubic-bezier(.45,.05,.2,1)}
.js .dw .wire path:not(.sol){stroke-dasharray:5 5;stroke-dashoffset:0;opacity:0;transition:opacity 1s 1.4s}
.js .dw .ln.hl path,.js .dw .ln.hl rect,.js .dw .ln.hl circle{transition-delay:.9s;transition-duration:2.2s}
.js .dw .dim path{transition-delay:1.2s}
.js .dw .lab,.js .dw .call,.js .dw .fillin{opacity:0;transition:opacity 1s 1.8s}
.ready .dw .ln path,.ready .dw .ln rect,.ready .dw .ln circle,.ready .dw .dim path{stroke-dashoffset:0}
.ready .dw .wire path:not(.sol),.ready .dw .lab,.ready .dw .call,.ready .dw .fillin{opacity:1}
.js .rv{opacity:0;transform:translateY(30px);transition:opacity .9s var(--ease) var(--d,0ms),transform 1.1s var(--ease) var(--d,0ms)}
.js .rv.in{opacity:1;transform:none}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}.js .ld,.js .rv{opacity:1;transform:none}.js .dw *{stroke-dashoffset:0!important;opacity:1!important}.track{transform:none}}
`;

  const script = `(function(){var d=document,w=window,h=d.documentElement;var rm=w.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var top=d.getElementById('top'),hero=d.getElementById('accueil'),dock=d.getElementById('dock'),grid=d.querySelector('.hgrid'),art=d.querySelector('.hart'),tick=false;
function frame(){tick=false;var y=w.pageYOffset||0;if(top)top.classList.toggle('sc',y>10);if(dock)dock.classList.toggle('on',y>(hero?hero.offsetHeight*.55:300));
if(rm||y>1400)return;if(grid)grid.style.transform='translate3d(0,'+(y*.35).toFixed(1)+'px,0)';if(art&&w.innerWidth>=1080)art.style.transform='translate3d(0,'+(y*-.08).toFixed(1)+'px,0)';}
function onScroll(){if(!tick){tick=true;requestAnimationFrame(frame);}}
w.addEventListener('scroll',onScroll,{passive:true});w.addEventListener('resize',onScroll);
var b=d.getElementById('board');
if(b&&!rm&&w.matchMedia&&matchMedia('(pointer:fine)').matches){var r=b.querySelector('.xr');b.addEventListener('pointermove',function(e){var q=b.getBoundingClientRect(),x=e.clientX-q.left,y=e.clientY-q.top;b.style.setProperty('--cx',x+'px');b.style.setProperty('--cy',y+'px');b.classList.add('on');if(r)r.textContent='X '+(x/q.width*960).toFixed(0)+' · Y '+(y/q.height*760).toFixed(0);});b.addEventListener('pointerleave',function(){b.classList.remove('on')});}
var f=d.getElementById('qf');if(f){f.addEventListener('submit',function(e){e.preventDefault();var v=function(k){var el=f.elements[k];return el&&el.value?String(el.value).trim():''};
var body=['Bonjour,','','Je souhaite un devis pour : '+(v('travaux')||'des travaux')+'.',v('projet')?'\\n'+v('projet'):'','','Nom : '+v('nom'),v('telephone')?'Téléphone : '+v('telephone'):'',v('commune')?'Commune : '+v('commune'):'','','Merci !'].filter(function(l,i,a){return l!==''||a[i-1]!==''}).join('\\n');
w.location.href='mailto:'+f.getAttribute('data-to')+'?subject='+encodeURIComponent('Demande de devis'+(v('travaux')?' : '+v('travaux'):''))+'&body='+encodeURIComponent(body);});}
if(d.fonts&&d.fonts.load){d.fonts.load('800 40px "Bricolage Grotesque"').then(function(f){if(f&&f.length)h.classList.add('fl')},function(){})}
function start(){frame();requestAnimationFrame(function(){requestAnimationFrame(function(){h.classList.add('ready')})});
var els=[].slice.call(d.querySelectorAll('.rv'));
if(rm||!('IntersectionObserver' in w)){els.forEach(function(e){e.classList.add('in')});return;}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}})},{rootMargin:'0px 0px -8% 0px',threshold:.08});
els.forEach(function(e){io.observe(e)});}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
setTimeout(function(){h.classList.add('ready');[].forEach.call(d.querySelectorAll('.rv'),function(e){if(e.getBoundingClientRect().top<innerHeight)e.classList.add('in')})},2500);})();`;

  return `<!doctype html>
<html lang="fr"><head>${head({ data, fontsHref: FONTS })}<meta name="theme-color" content="#0D1114"><style>${css}</style><script>document.documentElement.classList.add('js')</script></head>
<body${dock ? ` class="has-dock"` : ""}>
<header class="top" id="top"><div class="wrap tin"><a class="brand" href="#accueil"><span class="mk" aria-hidden="true">${esc(initials(name) || "·")}</span><span class="bn">${esc(name)}</span></a>${nav ? `<nav aria-label="Navigation">${nav}</nav>` : ""}<div class="tact">${tel ? `<a class="tel" href="${tel}" aria-label="Appeler le ${esc(phone)}">${ICON.phone}<span class="t">${esc(phone)}</span></a>` : ""}${btn()}</div></div></header>
<main>
<section class="hero${hasPhoto ? " has-photo" : ""}" id="accueil"><div class="hgrid" aria-hidden="true"></div><span class="reg a" aria-hidden="true"></span><span class="reg b" aria-hidden="true"></span><span class="reg c" aria-hidden="true"></span><span class="reg d" aria-hidden="true"></span><div class="wrap hin"><div class="hcopy"><p class="kicker ld">${kicker}</p><h1 class="nm ${size} ld d2" style="--mfs:${mfs}px">${h1}</h1>${tagline ? `<p class="tag ld d3">${esc(tagline)}</p>` : ""}${ctaHref || tel ? `<div class="acts ld d3">${btn()}${phoneBtn}</div>` : ""}${specsHtml.replace('class="specs', `style="--sc:${specs.length}" class="specs`)}</div><div class="hart ld d5">${plate}${sheet}</div></div></section>
<div class="ruler" aria-hidden="true"><div class="track"><div>${rl}</div><div>${rl}</div></div></div>
${aboutHtml}${svcHtml}${galleryHtml}${processHtml}${reviewsHtml}${infosHtml}${endHtml}
</main>
<footer><div class="wrap"><div class="ft" style="--fc:${foot.length}">${foot.map(([k, v]) => `<div><span>${k}</span>${k === "Téléphone" && tel ? `<a href="${tel}">${esc(v)}</a>` : `<strong>${esc(v)}</strong>`}</div>`).join("")}</div><div class="fb"><span>© ${year} ${esc(name)}</span>${mail ? `<a href="${mail}">${esc(email)}</a>` : social ? `<a href="${social}" target="_blank" rel="noopener">${socialLabel(data.social)}</a>` : `<span>${esc(trade.label)}</span>`}</div></div></footer>
${dock}
<script>${script}</script>
</body></html>`;
}

export default { id: "artisan", name: "Établi", render };
