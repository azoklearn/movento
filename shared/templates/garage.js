// "Piston": garages and auto-écoles. Asphalt black, one vivid accent, condensed
// industrial type, speed lines and an instrument-cluster gauge.
import { esc, safeUrl, safeColor, telHref, mailHref, mapsHref, lines, photosOf, head } from "./_util.js";

const FONTS = "https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap";

const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexOf = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const str = (v) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const pad = (i) => String(i).padStart(2, "0");

// The accent, lifted until it reads on asphalt, and the ink that reads on it.
function accentOf(value) {
  const base = rgbOf(safeColor(value, "#FF5B14"));
  let c = base;
  for (let t = 0; lum(c) < 0.16 && t < 1; ) { t = Math.min(1, t + 0.04); c = mix(base, [255, 255, 255], t); }
  const l = lum(c);
  const on = 1.05 / (l + 0.05) >= (l + 0.05) / 0.06 ? "#FFFFFF" : "#0B0C0E";
  return { hex: hexOf(c), rgb: c.join(","), deep: hexOf(mix(c, [11, 12, 14], 0.55)), on };
}

function socialLabel(url) {
  try {
    const h = new URL(String(url)).hostname;
    if (/instagram/.test(h)) return "Instagram";
    if (/facebook|fb\./.test(h)) return "Facebook";
    if (/tiktok/.test(h)) return "TikTok";
    if (/youtube/.test(h)) return "YouTube";
  } catch {}
  return "Réseaux";
}

const I = (d, extra = "") => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
const ICON = {
  phone: I(`<path d="M7.6 3.5 5 3.9c-.8.1-1.3.8-1.2 1.6.8 6.8 6.2 12.2 13 13 .8.1 1.5-.4 1.6-1.2l.4-2.6-3.8-1.7-1.6 1.6a9.5 9.5 0 0 1-4.6-4.6l1.6-1.6z"/>`),
  arrow: I(`<path d="M5 12h13M13 6.5 18.5 12 13 17.5"/>`),
  pin: I(`<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>`),
  mail: I(`<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="m4 6.5 8 6.5 8-6.5"/>`),
  clock: I(`<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>`),
  wrench: I(`<path d="M14.7 6.3a4 4 0 0 0 5 5L13 18l-2.5 2.5a2.1 2.1 0 0 1-3-3L10 15l6.7-6.7a4 4 0 0 0-5-5l2.6 2.6z"/>`),
  oil: I(`<path d="M12 3.5s-5.5 6.3-5.5 10a5.5 5.5 0 0 0 11 0c0-3.7-5.5-10-5.5-10Z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4"/>`),
  tyre: I(`<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9 18 18M18 6l-2.1 2.1M8.1 15.9 6 18"/>`),
  brake: I(`<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="6.8" r=".6"/><circle cx="17.2" cy="12" r=".6"/><circle cx="12" cy="17.2" r=".6"/><circle cx="6.8" cy="12" r=".6"/><path d="M17 4.5c2.3 1.4 3.6 3.6 4 6"/>`),
  diag: I(`<rect x="3.5" y="5.5" width="17" height="12" rx="1.5"/><path d="M6 12h2.5l1.5-3 2.5 6 1.5-3H18M9 20.5h6"/>`),
  body: I(`<path d="M3.5 15.5v-3l2-4.5c.4-.8 1-1.2 1.9-1.2h8.9c.9 0 1.5.4 1.9 1.2l2.3 4.5v3H3.5Z"/><path d="M5.5 12h13"/><circle cx="7.5" cy="16" r="1.8"/><circle cx="16.5" cy="16" r="1.8"/>`),
  snow: I(`<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>`),
  check: I(`<path d="M12 3.5 5 6v5.5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6l-7-2.5Z"/><path d="m8.8 12 2.3 2.3 4.2-4.6"/>`),
  wheel: I(`<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.3"/><path d="M3.8 10.5c2.6-.8 5.4-1.2 8.2-1.2s5.6.4 8.2 1.2M10.3 13.8 7 19.6M13.7 13.8 17 19.6"/>`),
  sign: I(`<path d="M12 3.8 21 19.5H3Z"/><path d="M12 9.5v4.5M12 16.6v.4"/>`),
  key: I(`<circle cx="8" cy="12" r="3.8"/><path d="M11.8 12H21M17.5 12v3M20 12v2.2"/>`),
  battery: I(`<rect x="3.5" y="7" width="17" height="11" rx="1.5"/><path d="M7 7V5h3v2M14 7V5h3v2M7 12.5h3M15.5 11v3M14 12.5h3"/>`),
};

function iconFor(text, driving) {
  const t = text.toLowerCase();
  if (/vidange|huile|filtre|lubrif/.test(t)) return ICON.oil;
  if (/pneu|jante|parall|géom|geom|équilibr|equilibr/.test(t)) return ICON.tyre;
  if (/frein|disque|plaquette/.test(t)) return ICON.brake;
  if (/batter|démarr|demarr|alternat/.test(t)) return ICON.battery;
  if (/diag|électr|electr|valise|voyant|injection/.test(t)) return ICON.diag;
  if (/carross|peint|bosse|pare-brise|vitrage|rayure/.test(t)) return ICON.body;
  if (/clim/.test(t)) return ICON.snow;
  if (/contrôle|controle|révision|revision|entretien|forfait/.test(t)) return ICON.check;
  if (/code|théor|theor|examen|panneau/.test(t)) return ICON.sign;
  if (/conduite|leçon|lecon|heure|permis|volant|accompagn|boîte|boite|stage/.test(t)) return ICON.wheel;
  if (/location|prêt|pret|véhicule|vehicule|clé|cle/.test(t)) return ICON.key;
  return driving ? ICON.wheel : ICON.wrench;
}

// An arc on the gauge between two values, as a path.
const P = (cx, cy, r, deg) => { const a = (deg * Math.PI) / 180; return [(cx + r * Math.cos(a)).toFixed(2), (cy + r * Math.sin(a)).toFixed(2)]; };
function arc(r, a0, a1) { const [x0, y0] = P(200, 200, r, a0); const [x1, y1] = P(200, 200, r, a1); return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; }

// The instrument: a rev counter for a garage, a speedometer for a driving school.
function gauge(driving) {
  const g = driving
    ? { max: 180, minor: 10, major: 20, red: [130, 180], unit: "km/h", peak: 130, idle: 50, fmt: (v) => String(v) }
    : { max: 8, minor: 0.5, major: 1, red: [6.5, 8], unit: "tr/min × 1000", peak: 7.3, idle: 0.9, fmt: (v) => String(v) };
  const ang = (v) => 135 + (270 * v) / g.max;
  let ticks = "";
  let nums = "";
  for (let v = 0; v <= g.max + 1e-6; v += g.minor) {
    const isMajor = Math.abs(v / g.major - Math.round(v / g.major)) < 1e-6;
    const red = v >= g.red[0] - 1e-6;
    const [x0, y0] = P(200, 200, isMajor ? 146 : 154, ang(v));
    const [x1, y1] = P(200, 200, 166, ang(v));
    ticks += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" class="${isMajor ? "mj" : "mn"}${red ? " rd" : ""}"/>`;
    if (isMajor) { const [tx, ty] = P(200, 200, 123, ang(v)); nums += `<text x="${tx}" y="${ty}" class="${red ? "rd" : ""}">${g.fmt(Math.round(v))}</text>`; }
  }
  const len = ((2 * Math.PI * 176 * 270) / 360).toFixed(1);
  const turn = (v) => ((270 * v) / g.max).toFixed(2);
  const off = (v) => (len * (1 - v / g.max)).toFixed(1);
  const style = `--peak:${turn(g.peak)}deg;--idle:${turn(g.idle)}deg;--len:${len};--o0:${len};--op:${off(g.peak)};--oi:${off(g.idle)}`;
  return `<svg class="gauge" viewBox="0 0 400 400" style="${style}" aria-hidden="true">
<defs><radialGradient id="pgFace" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#1b1c21"/><stop offset=".75" stop-color="#0d0e11"/><stop offset="1" stop-color="#060607"/></radialGradient>
<linearGradient id="pgBezel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3c42"/><stop offset=".5" stop-color="#121316"/><stop offset="1" stop-color="#2a2c31"/></linearGradient>
<filter id="pgGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter></defs>
<circle cx="200" cy="200" r="198" fill="url(#pgBezel)"/><circle cx="200" cy="200" r="188" fill="url(#pgFace)"/>
<circle cx="200" cy="200" r="188" fill="none" stroke="rgba(255,255,255,.06)"/>
<path d="${arc(176, ang(g.red[0]), ang(g.red[1]))}" class="redz"/>
<path d="${arc(176, 135, 405)}" class="trk"/>
<path d="${arc(176, 135, 405)}" class="sweep glow" filter="url(#pgGlow)"/>
<path d="${arc(176, 135, 405)}" class="sweep"/>
<g class="ticks">${ticks}</g><g class="nums">${nums}</g>
<text x="200" y="262" class="unit">${g.unit}</text>
<g class="needle"><g class="wob"><path d="M200 196.5 L58 200 L200 203.5 Z" transform="rotate(-45 200 200)" class="nd"/><path d="M200 197.6 L226 200 L200 202.4Z" transform="rotate(-45 200 200)" class="tail"/></g></g>
<circle cx="200" cy="200" r="17" class="hub"/><circle cx="200" cy="200" r="6" class="cap"/>
</svg>`;
}

// A rim that spins with the scroll (garage), a steering wheel (driving school).
function bigWheel(driving) {
  if (driving) {
    return `<svg class="bigw sw" viewBox="0 0 400 400" aria-hidden="true"><defs><linearGradient id="pgRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4d54"/><stop offset=".5" stop-color="#17181c"/><stop offset="1" stop-color="#3a3c42"/></linearGradient><radialGradient id="pgHub" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#34363c"/><stop offset="1" stop-color="#111215"/></radialGradient></defs>
<g class="spin"><circle cx="200" cy="200" r="160" fill="none" stroke="#08090a" stroke-width="44" opacity=".6"/><circle cx="200" cy="200" r="160" fill="none" stroke="url(#pgRim)" stroke-width="34"/><circle cx="200" cy="200" r="177" fill="none" stroke="rgba(255,255,255,.14)"/><circle cx="200" cy="200" r="143" fill="none" stroke="rgba(255,255,255,.07)"/>
<path d="M150 214 52 206M250 214l98-8M200 254v94" stroke="#1e1f24" stroke-width="40" stroke-linecap="round"/><path d="M150 214 52 206M250 214l98-8M200 254v94" stroke="rgba(255,255,255,.07)" stroke-width="40" stroke-linecap="round" fill="none" stroke-dasharray="1 0" opacity=".5"/>
<circle cx="200" cy="208" r="62" fill="url(#pgHub)" stroke="rgba(255,255,255,.14)"/><circle cx="200" cy="208" r="30" fill="none" stroke="var(--a)" stroke-width="3"/><circle cx="200" cy="208" r="6" fill="var(--a)"/>
<rect x="192" y="24" width="16" height="32" rx="3" fill="var(--a)"/></g></svg>`;
  }
  const spokes = Array.from({ length: 5 }, (_, i) => `<path d="M188 150 L176 54 Q200 46 224 54 L212 150 Z" transform="rotate(${i * 72} 200 200)" class="spk"/>`).join("");
  const holes = Array.from({ length: 5 }, (_, i) => { const [x, y] = P(200, 200, 22, i * 72 - 90); return `<circle cx="${x}" cy="${y}" r="4" class="nut"/>`; }).join("");
  const tread = Array.from({ length: 48 }, (_, i) => `<rect x="196" y="6" width="8" height="18" rx="2" transform="rotate(${i * 7.5} 200 200)"/>`).join("");
  const drill = Array.from({ length: 24 }, (_, i) => { const [x, y] = P(200, 200, i % 2 ? 118 : 104, i * 15); return `<circle cx="${x}" cy="${y}" r="3.2"/>`; }).join("");
  return `<svg class="bigw" viewBox="0 0 400 400" aria-hidden="true"><defs><radialGradient id="pgTyre" cx=".5" cy=".5" r=".5"><stop offset=".72" stop-color="#0c0d0f"/><stop offset=".86" stop-color="#1d1e22"/><stop offset="1" stop-color="#0a0a0c"/></radialGradient><linearGradient id="pgAlloy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a5d64"/><stop offset=".45" stop-color="#23252a"/><stop offset="1" stop-color="#43464d"/></linearGradient></defs>
<g class="spin"><circle cx="200" cy="200" r="196" fill="url(#pgTyre)"/><g class="tread">${tread}</g><circle cx="200" cy="200" r="150" fill="#0e0f12" stroke="url(#pgAlloy)" stroke-width="10"/>
<circle cx="200" cy="200" r="126" class="disc"/><g class="drill">${drill}</g></g>
<path d="M78 128a140 140 0 0 1 64-62l14 30a106 106 0 0 0-48 46Z" class="caliper"/>
<g class="spin">${spokes}<circle cx="200" cy="200" r="44" fill="url(#pgAlloy)"/><circle cx="200" cy="200" r="32" fill="#101114"/>${holes}<circle cx="200" cy="200" r="11" fill="var(--a)"/></g></svg>`;
}

// A stylised street plan for the address card. Decorative, the real map is the link.
const PLAN = `<svg class="plan" viewBox="0 0 600 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="blk">${Array.from({ length: 7 }, (_, r) => Array.from({ length: 12 }, (_, c) => ((r * 5 + c * 3) % 7 === 0 ? "" : `<rect x="${c * 52 + (r % 2) * 14 - 10}" y="${r * 50 - 6}" width="${36 + ((r + c) % 3) * 4}" height="${34 + ((r * c) % 3) * 3}" rx="3"/>`)).join("")).join("")}</g><path d="M-20 300 C 160 250 260 230 340 170 S 520 60 640 40" class="av"/><path d="M-20 300 C 160 250 260 230 340 170 S 520 60 640 40" class="avd"/><path d="M300 -10 L 330 360" class="rd2"/><path d="M-10 120 L 620 150" class="rd2"/></svg>`;

export function render(site) {
  const data = (site && typeof site.data === "object" && site.data) || {};
  const name = str(data.name).slice(0, 120) || "Le garage";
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
  const hours = lines(data.hours).slice(0, 12);
  const photos = photosOf(data).slice(0, 8);
  const services = (Array.isArray(data.services) ? data.services : []).map((s) => ({ title: str(s?.title), text: str(s?.text), price: str(s?.price) })).filter((s) => s.title || s.text).slice(0, 12);
  const reviews = (Array.isArray(data.reviews) ? data.reviews : []).map((r) => ({ author: str(r?.author), text: str(r?.text), rating: Math.max(0, Math.min(5, Math.round(Number(r?.rating) || 0))) })).filter((r) => r.text).slice(0, 8);

  const A = accentOf(data.accent);
  const blob = [name, tagline, about, ...services.map((s) => `${s.title} ${s.text}`)].join(" ").toLowerCase();
  const driving = site?.trade === "driving" || (site?.trade !== "garage" && /auto[- ]?[ée]cole|permis de conduire|code de la route|leçons? de conduite/.test(blob));
  const label = driving ? "Auto-école" : /carross/.test(blob) && !/mécani|mecani|entretien|vidange/.test(blob) ? "Carrosserie" : "Garage automobile";
  const words = driving ? ["Code", "Conduite", "Permis"] : ["Diagnostic", "Entretien", "Réparation"];

  const hasInfo = Boolean(address || city || hours.length || tel || mail || social);
  const ctaLabel = str(data.cta) || (driving ? "S'inscrire" : "Prendre rendez-vous");
  const ctaHref = tel || mail || (hasInfo ? "#infos" : "");
  const hasPrice = services.some((s) => s.price);
  const year = new Date().getFullYear();
  const hasPhoto = photos.length > 0;
  let n = 0;
  const num = () => pad(++n);

  // Name sizing from its length and its longest word.
  const nameWords = name.split(/\s+/).filter(Boolean);
  const longest = Math.max(...nameWords.map((w) => w.length), 1);
  const L = name.length;
  const dCap = L <= 12 ? 11.5 : L <= 22 ? 9 : L <= 34 ? 7 : L <= 48 ? 5.6 : 4.8;
  const mCap = L <= 12 ? 22 : L <= 22 ? 18 : L <= 34 ? 15 : L <= 48 ? 12.5 : 11;
  const h1d = Math.min(dCap, 100 / (longest * 0.5)).toFixed(2);
  const h1m = Math.min(mCap, 168 / (longest * 0.52)).toFixed(2);
  const split = nameWords.length > 1 ? Math.ceil(nameWords.length / 2) : 1;
  const h1 = nameWords.length > 1 ? `<span class="w1">${esc(nameWords.slice(0, split).join(" "))}</span> <span class="w2">${esc(nameWords.slice(split).join(" "))}</span>` : `<span class="w1">${esc(name)}</span>`;

  const btn = (cls = "") => (ctaHref ? `<a class="btn ${cls}" href="${ctaHref}"><span>${esc(ctaLabel)}</span>${ICON.arrow}</a>` : "");
  const phoneBtn = () => (tel ? `<a class="btn ghost" href="${tel}">${ICON.phone}<span>${esc(phone)}</span></a>` : "");

  const streaks = Array.from({ length: 18 }, (_, i) => {
    const top = (7 + ((i * 37) % 86)).toFixed(0);
    const w = 14 + ((i * 23) % 30);
    const dur = (1.6 + ((i * 13) % 17) / 10).toFixed(2);
    const del = (-((i * 7) % 29) / 10).toFixed(2);
    return `<i class="${i % 5 === 0 ? "a" : i % 3 === 0 ? "b" : ""}" style="top:${top}%;width:${w}%;animation-duration:${dur}s;animation-delay:${del}s"></i>`;
  }).join("");

  const endLines = Array.from({ length: 9 }, (_, i) => `<i style="top:${(8 + ((i * 41) % 84)).toFixed(0)}%;width:${18 + ((i * 17) % 26)}%;animation-duration:${(2.2 + ((i * 7) % 11) / 10).toFixed(2)}s;animation-delay:-${((i * 9) % 23) / 10}s"></i>`).join("");

  const dash = [
    city ? `<div class="cell"><span class="k">Ville</span><span class="v">${esc(city)}</span></div>` : "",
    hours[0] ? `<div class="cell"><span class="k">Horaires</span><span class="v">${esc(hours[0])}</span></div>` : "",
    address ? `<div class="cell"><span class="k">Adresse</span>${map ? `<a class="v" href="${map}" target="_blank" rel="noopener">${esc(address)}</a>` : `<span class="v">${esc(address)}</span>`}</div>` : tel ? `<div class="cell"><span class="k">Téléphone</span><a class="v" href="${tel}">${esc(phone)}</a></div>` : "",
  ].filter(Boolean).join("");

  const heroMedia = hasPhoto
    ? `<div class="hphoto"><img src="${photos[0]}" alt="${esc(name)}" fetchpriority="high" decoding="async" onerror="var h=this.closest('.hero');if(h)h.classList.remove('has-photo');this.parentNode.remove()"></div>`
    : "";

  const nav = [about ? `<a href="#atelier">${driving ? "L'école" : "L'atelier"}</a>` : "", services.length ? `<a href="#prestations">${hasPrice ? "Tarifs" : "Prestations"}</a>` : "", reviews.length ? `<a href="#avis">Avis</a>` : "", hasInfo ? `<a href="#infos">Infos</a>` : ""].join("");

  const bandItem = (w, i) => `<span class="${i % 2 ? "o" : ""}">${esc(w)}</span><b aria-hidden="true"></b>`;
  const bandRow = [...words, ...words].map(bandItem).join("");

  // About: a lead sentence, the rest, and the wheel turning with the scroll.
  let aboutHtml = "";
  if (about) {
    const m = about.match(/^(.{20,240}?[.!?…])\s+(.+)$/s);
    const lead = m ? m[1] : about;
    const rest = m ? m[2] : "";
    const spec = [["Activité", label], city ? ["Ville", city] : null, hours[0] ? ["Horaires", hours[0]] : null].filter(Boolean);
    aboutHtml = `<section class="about" id="atelier"><div class="wrap grid"><div class="txt"><p class="eyebrow rv"><i>${num()}</i>${driving ? "L'école" : "L'atelier"}</p><h2 class="rv">${driving ? "Apprendre" : "Le métier,"}<br><span class="dim">${driving ? "à conduire." : "sans détour."}</span></h2><p class="lead rv${lead.length > 180 ? " long" : ""}">${esc(lead)}</p>${rest ? `<div class="rest rv">${rest.split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("")}</div>` : ""}</div><div class="side rv"><div class="frame"><span class="cr tl"></span><span class="cr tr"></span><span class="cr bl"></span><span class="cr br"></span><div class="xh" aria-hidden="true"></div>${bigWheel(driving)}</div><dl class="spec">${spec.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></div></div></section>`;
  }

  const svcHtml = services.length
    ? `<section class="svc" id="prestations"><div class="wrap"><div class="shead"><p class="eyebrow rv"><i>${num()}</i>${hasPrice ? "Tarifs" : "Prestations"}</p><h2 class="rv">${driving ? "Les formules," : "Les prestations,"}<br><span class="dim">${hasPrice ? "prix affichés." : "au détail."}</span></h2></div><ol class="cards${services.length === 4 ? " four" : ""}">${services.map((s, i) => {
      const t = s.title || s.text;
      const priceBig = s.price && /\d/.test(s.price) && s.price.length <= 14;
      return `<li class="card rv" style="--d:${(i % 3) * 70}ms"><div class="ctop"><span class="no">${pad(i + 1)}</span><span class="ic">${iconFor(`${s.title} ${s.text}`, driving)}</span></div><h3>${esc(t)}</h3>${s.title && s.text ? `<p>${esc(s.text)}</p>` : ""}${s.price ? `<div class="price${priceBig ? "" : " sm"}">${esc(s.price)}</div>` : ""}<span class="bar" aria-hidden="true"></span></li>`;
    }).join("")}</ol>${tel ? `<div class="svc-foot rv"><span>${hasPrice ? "Un doute sur un tarif ? On vous répond." : "Un devis, une question ? On vous répond."}</span><a href="${tel}">${ICON.phone}${esc(phone)}</a></div>` : ""}</div></section>`
    : "";

  const gallery = photos.slice(1);
  const galleryHtml = gallery.length
    ? `<section class="gal" id="galerie"><div class="wrap"><p class="eyebrow rv"><i>${num()}</i>En images</p><div class="gg g${Math.min(gallery.length, 4)}">${gallery.map((p, i) => `<figure class="rv" style="--d:${(i % 3) * 80}ms"><img src="${p}" alt="${esc(name)}, photo ${i + 2}" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></figure>`).join("")}</div></div></section>`
    : "";

  const reviewsHtml = reviews.length
    ? `<section class="rev" id="avis"><div class="wrap"><div class="shead"><p class="eyebrow rv"><i>${num()}</i>Avis</p><h2 class="rv">Ils en<br><span class="dim">parlent.</span></h2></div><div class="rgrid${reviews.length === 1 ? " one" : ""}">${reviews.map((r, i) => `<figure class="rcard rv" style="--d:${(i % 3) * 80}ms">${r.rating ? `<div class="meter" role="img" aria-label="Note : ${r.rating} sur 5">${Array.from({ length: 5 }, (_, k) => `<i class="${k < r.rating ? "on" : ""}"></i>`).join("")}<span>${r.rating}/5</span></div>` : ""}<blockquote${r.text.length > 160 ? ' class="long"' : ""}>${esc(r.text)}</blockquote>${r.author ? `<figcaption><span class="dot" aria-hidden="true"></span>${esc(r.author)}</figcaption>` : ""}</figure>`).join("")}</div></div></section>`
    : "";

  const hoursHtml = hours.length
    ? `<div class="hours"><p class="k">${ICON.clock}Horaires</p><dl>${hours.map((l) => { const m = l.match(/^(.{2,40}?)\s*:\s+(.+)$/); return m ? `<div><dt>${esc(m[1])}</dt><dd${/ferm/i.test(m[2]) ? ' class="off"' : ""}>${esc(m[2])}</dd></div>` : `<div class="full"><dd>${esc(l)}</dd></div>`; }).join("")}</dl></div>`
    : "";
  const where = [address, city].filter(Boolean).join(", ");
  const infosHtml = hasInfo
    ? `<section class="infos" id="infos"><div class="wrap"><div class="shead"><p class="eyebrow rv"><i>${num()}</i>Infos pratiques</p><h2 class="rv">Passer<br><span class="dim">au ${driving ? "bureau" : "garage"}.</span></h2></div><div class="igrid">${where ? `<a class="mapcard rv"${map ? ` href="${map}" target="_blank" rel="noopener"` : ""}>${PLAN}<span class="pinw" aria-hidden="true"><span class="pulse"></span>${ICON.pin}</span><span class="addr"><span class="k">Adresse</span><strong>${esc(where)}</strong>${map ? `<span class="go">Ouvrir le plan ${ICON.arrow}</span>` : ""}</span></a>` : ""}<div class="ibox rv">${hoursHtml}<div class="contact">${tel ? `<a class="row" href="${tel}"><span class="k">${ICON.phone}Téléphone</span><strong>${esc(phone)}</strong></a>` : ""}${mail ? `<a class="row" href="${mail}"><span class="k">${ICON.mail}E-mail</span><strong>${esc(email)}</strong></a>` : ""}${social ? `<a class="row" href="${social}" target="_blank" rel="noopener"><span class="k">${ICON.arrow}${socialLabel(data.social)}</span><strong>Nous suivre</strong></a>` : ""}</div></div></div></div></section>`
    : "";

  const endHtml = ctaHref
    ? `<section class="end" id="contact"><div class="haz" aria-hidden="true"></div><div class="lines" aria-hidden="true">${endLines}</div><svg class="chev" viewBox="0 0 300 200" aria-hidden="true"><path d="M20 20l70 80-70 80"/><path d="M115 20l70 80-70 80"/><path d="M210 20l70 80-70 80"/></svg><div class="wrap"><p class="eyebrow">${esc(label)}${city ? ` · ${esc(city)}` : ""}</p><h2 class="rv">${driving ? "Votre permis<br>commence ici." : "On s'occupe<br>du reste."}</h2><div class="acts rv">${ctaHref !== tel || !tel ? `<a class="btn inv" href="${ctaHref}"><span>${esc(ctaLabel)}</span>${ICON.arrow}</a>` : ""}${tel ? `<a class="bigtel" href="${tel}">${ICON.phone}<span>${esc(phone)}</span></a>` : ""}</div></div></section>`
    : "";

  const dock = ctaHref ? `<div class="dock" id="dock">${tel ? `<a class="dk-tel" href="${tel}" aria-label="Appeler le ${esc(phone)}">${ICON.phone}</a>` : ""}<a class="dk-cta" href="${ctaHref === tel ? tel : ctaHref}">${esc(ctaHref === tel && !str(data.cta) ? "Appeler" : ctaLabel)}</a></div>` : "";

  const NOISE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>")`;

  const css = `
:root{--bg:#0B0C0E;--bg2:#101114;--panel:#141519;--line:rgba(255,255,255,.09);--line2:rgba(255,255,255,.16);--tx:#F3F1EC;--mu:rgba(243,241,236,.64);--mu2:rgba(243,241,236,.42);--a:${A.hex};--ar:${A.rgb};--ad:${A.deep};--on:${A.on};--fd:"Big Shoulders Display","Oswald","Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Impact,sans-serif;--fb:"Space Grotesk",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--pad:clamp(20px,4.4vw,64px);--cut:14px}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:72px}
body{background:var(--bg);color:var(--tx);font:400 16px/1.6 var(--fb);-webkit-font-smoothing:antialiased;overflow-x:hidden;overflow-x:clip}
body::before{content:"";position:fixed;inset:0;background-image:${NOISE};opacity:.06;pointer-events:none;z-index:60;mix-blend-mode:overlay}
a{color:inherit;text-decoration:none}
svg{display:block}
img{display:block;max-width:100%}
::selection{background:var(--a);color:var(--on)}
:focus-visible{outline:2px solid var(--a);outline-offset:3px}
.wrap{width:100%;max-width:1360px;margin:0 auto;padding:0 var(--pad)}
.eyebrow{display:flex;align-items:center;gap:12px;font:600 12px/1 var(--fb);letter-spacing:.2em;text-transform:uppercase;color:var(--mu)}
.eyebrow i{font-style:normal;color:var(--a);font-variant-numeric:tabular-nums}
.eyebrow i::after{content:"";display:inline-block;width:28px;height:1px;background:var(--a);vertical-align:middle;margin-left:12px;opacity:.7}
h2{font:800 clamp(46px,7.4vw,112px)/.92 var(--fd);text-transform:uppercase;letter-spacing:-.01em;margin-top:22px;overflow-wrap:anywhere}
h2 .dim{color:rgba(243,241,236,.36)}
.btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:52px;padding:0 24px;background:var(--a);color:var(--on);font:700 14px/1.15 var(--fb);letter-spacing:.08em;text-transform:uppercase;clip-path:polygon(0 0,calc(100% - var(--cut)) 0,100% var(--cut),100% 100%,var(--cut) 100%,0 calc(100% - var(--cut)));overflow:hidden;transition:transform .25s,background .25s;max-width:100%}
.btn span{overflow-wrap:anywhere;text-align:left}
.btn svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .25s}
.btn::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 30%,rgba(255,255,255,.38) 50%,transparent 70%);transform:translateX(-110%);transition:transform .6s}
.btn:hover::after{transform:translateX(110%)}
.btn:hover svg{transform:translateX(4px)}
.btn.ghost{background:rgba(255,255,255,.06);color:var(--tx);box-shadow:inset 0 0 0 1px var(--line2)}
.btn.ghost svg{stroke:var(--a)}
.btn.ghost:hover svg{transform:none}
.btn.inv{background:var(--on);color:var(--a)}
.btn.inv::after{background:linear-gradient(105deg,transparent 30%,rgba(var(--ar),.25) 50%,transparent 70%)}

/* header */
.top{position:fixed;top:0;left:0;right:0;z-index:50;transition:background .3s,box-shadow .3s,transform .3s}
.top.on{background:rgba(11,12,14,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 1px 0 var(--line)}
.top .wrap{display:flex;align-items:center;gap:20px;height:68px}
.brand{display:flex;align-items:center;gap:12px;min-height:44px;min-width:0;flex:1;font:800 22px/1 var(--fd);text-transform:uppercase;letter-spacing:.02em}
.brand .mk{flex:none;width:34px;height:34px;display:grid;place-items:center;background:var(--a);clip-path:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))}
.brand .mk svg{width:20px;height:20px;fill:none;stroke:var(--on);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.brand span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.top nav{display:none;gap:28px;font:600 12px/1 var(--fb);letter-spacing:.16em;text-transform:uppercase;color:var(--mu)}
.top nav a{position:relative;padding:14px 4px}
.top nav a::after{content:"";position:absolute;left:0;right:0;bottom:8px;height:2px;background:var(--a);transform:scaleX(0);transform-origin:left;transition:transform .3s}
.top nav a:hover{color:var(--tx)}.top nav a:hover::after{transform:scaleX(1)}
.call{flex:none;display:flex;align-items:center;gap:10px;min-height:44px;min-width:44px;justify-content:center;font:600 14px/1 var(--fb);letter-spacing:.04em;border-radius:2px;box-shadow:inset 0 0 0 1px var(--line2);padding:0 12px}
.call svg{width:18px;height:18px;fill:none;stroke:var(--a);stroke-width:2;stroke-linejoin:round}
.call .t{display:none}
.top .btn{display:none;min-height:44px;font-size:12px;padding:0 18px;--cut:10px}
@media(min-width:960px){.top nav{display:flex}.call .t{display:inline}.top .btn{display:inline-flex}}

/* hero */
.hero{position:relative;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;justify-content:flex-end;padding:110px 0 0;overflow:hidden;isolation:isolate}
.hero::before{content:"";position:absolute;inset:0;z-index:-2;background:radial-gradient(70% 60% at 78% 42%,rgba(var(--ar),.16),transparent 62%),radial-gradient(50% 50% at 10% 100%,rgba(255,255,255,.05),transparent 70%),linear-gradient(180deg,#0e0f12,var(--bg))}
.grid-bg{position:absolute;inset:0;z-index:-1;background-image:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:88px 88px;mask-image:radial-gradient(80% 70% at 70% 40%,#000 20%,transparent 75%);-webkit-mask-image:radial-gradient(80% 70% at 70% 40%,#000 20%,transparent 75%);opacity:.55}
.streaks{position:absolute;inset:-20% -10%;z-index:-1;transform:rotate(-9deg);pointer-events:none}
.streaks i{position:absolute;left:0;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.22));animation:zoom 2.4s linear infinite;will-change:transform}
.streaks i.a{height:2px;background:linear-gradient(90deg,transparent,rgba(var(--ar),.95));box-shadow:0 0 12px rgba(var(--ar),.6)}
.streaks i.b{background:linear-gradient(90deg,transparent,rgba(255,255,255,.45))}
@keyframes zoom{from{transform:translateX(-110%)}to{transform:translateX(130vw)}}
.hphoto{position:absolute;inset:0;z-index:-2}
.hphoto img{width:100%;height:100%;object-fit:cover;filter:grayscale(.35) contrast(1.08) brightness(.62);transform:scale(1.06);transition:transform 1.6s cubic-bezier(.2,.7,.2,1)}
.hphoto::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,12,14,.92) 0%,rgba(11,12,14,.62) 48%,rgba(11,12,14,.25) 100%),linear-gradient(0deg,var(--bg) 0%,rgba(11,12,14,0) 45%)}
.ready .hphoto img{transform:scale(1)}
.has-photo .grid-bg{opacity:.22}
.hero .wrap{position:relative;display:grid;gap:36px;align-items:end;flex:1;align-content:end}
.hl{position:relative;z-index:2;min-width:0;padding-bottom:8px}
.tag{display:inline-flex;align-items:center;gap:10px;font:600 12px/1.3 var(--fb);letter-spacing:.2em;text-transform:uppercase;color:var(--mu);margin-bottom:22px;max-width:100%}
.tag .led{flex:none;width:8px;height:8px;border-radius:50%;background:var(--a);box-shadow:0 0 0 4px rgba(var(--ar),.18),0 0 14px rgba(var(--ar),.9);animation:blink 2.4s ease-in-out infinite}
.tag span{overflow-wrap:anywhere}
@keyframes blink{0%,100%{opacity:1}50%{opacity:.35}}
h1{font:900 ${h1m}vw/${L > 22 ? ".98" : ".9"} var(--fd);text-transform:uppercase;letter-spacing:-.005em;overflow-wrap:anywhere;hyphens:manual}
h1 .w1,h1 .w2{display:inline}
h1 .w2{color:transparent;-webkit-text-stroke:1.5px var(--tx)}
@supports not (-webkit-text-stroke:1px #000){h1 .w2{color:var(--mu)}}
h1.solo .w1{color:var(--tx)}
.tagline{margin-top:26px;max-width:34ch;font:500 clamp(17px,1.5vw,21px)/1.45 var(--fb);color:var(--mu)}
.tagline b{color:var(--tx);font-weight:600}
.acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.hr-side{position:relative;display:flex;justify-content:center;align-items:center;min-width:0}
.gauge{width:min(64vw,300px);height:auto;filter:drop-shadow(0 30px 60px rgba(0,0,0,.6));transform:translate3d(0,var(--gy,0px),0)}
.gauge .trk{fill:none;stroke:rgba(255,255,255,.06);stroke-width:5}
.gauge .redz{fill:none;stroke:rgba(var(--ar),.42);stroke-width:5}
.gauge .sweep{fill:none;stroke:var(--a);stroke-width:5;stroke-linecap:butt;stroke-dasharray:var(--len) 9999;stroke-dashoffset:var(--oi)}
.gauge .sweep.glow{stroke-width:9;opacity:.55}
.gauge .mj{stroke:rgba(243,241,236,.85);stroke-width:3}
.gauge .mn{stroke:rgba(243,241,236,.32);stroke-width:1.5}
.gauge .rd{stroke:var(--a)}
.gauge .nums text{font:700 25px/1 var(--fd);fill:rgba(243,241,236,.78);text-anchor:middle;dominant-baseline:central}
.gauge .nums text.rd{fill:var(--a);stroke:none}
.gauge .unit{font:600 14px/1 var(--fb);fill:var(--mu2);letter-spacing:.2em;text-anchor:middle;text-transform:uppercase}
.gauge .needle{transform-origin:200px 200px;transform:rotate(var(--idle))}
.gauge .nd{fill:var(--a)}
.gauge .tail{fill:#2a2c31}
.gauge .hub{fill:#1d1e23;stroke:rgba(255,255,255,.14)}
.gauge .cap{fill:var(--a)}
.gauge .wob{transform-origin:200px 200px}
.js.pgo .gauge .needle{animation:rev 2.6s cubic-bezier(.3,.1,.25,1) .35s both}
.js.pgo .gauge .sweep{animation:revarc 2.6s cubic-bezier(.3,.1,.25,1) .35s both}
.js.pgo .gauge .wob{animation:idle 1.8s ease-in-out 3s infinite}
@keyframes rev{0%{transform:rotate(0deg)}38%{transform:rotate(var(--peak))}52%{transform:rotate(var(--peak))}100%{transform:rotate(var(--idle))}}
@keyframes revarc{0%{stroke-dashoffset:var(--o0)}38%{stroke-dashoffset:var(--op)}52%{stroke-dashoffset:var(--op)}100%{stroke-dashoffset:var(--oi)}}
@keyframes idle{0%,100%{transform:rotate(0)}30%{transform:rotate(1.6deg)}60%{transform:rotate(-.8deg)}}
.has-photo .hr-side{display:none}
.nodash .wrap{padding-bottom:clamp(48px,6vw,88px)}
.dash{position:relative;z-index:2;display:grid;grid-template-columns:1fr;border-top:1px solid var(--line);margin-top:44px}
.cell{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:16px 0;border-bottom:1px solid var(--line);min-width:0}
.cell .k{flex:none;font:600 12px/1 var(--fb);letter-spacing:.2em;text-transform:uppercase;color:var(--mu2)}
.cell .v{font:700 20px/1.2 var(--fd);letter-spacing:.04em;text-transform:uppercase;text-align:right;min-width:0;overflow-wrap:anywhere}
.cell a.v{color:var(--a);display:inline-flex;align-items:center;min-height:40px}
@media(min-width:720px){.dash{grid-template-columns:repeat(auto-fit,minmax(0,1fr));border-bottom:1px solid var(--line)}.cell{display:block;padding:20px 24px 22px 0;border-bottom:0}.cell+.cell{padding-left:24px;border-left:1px solid var(--line)}.cell .v{display:block;text-align:left;margin-top:10px;font-size:24px}.cell a.v{display:flex;margin-top:0}}
@media(min-width:960px){
.hero .wrap{grid-template-columns:minmax(0,1.35fr) minmax(0,.9fr)}
.has-photo .wrap{grid-template-columns:minmax(0,1fr)}
h1{font-size:${h1d}vw}
.has-photo h1{font-size:${(h1d * 1.08).toFixed(2)}vw}
.hr-side{align-self:center;padding-bottom:20px}
.gauge{width:min(36vw,500px)}
.dash{grid-column:1/-1;margin-top:28px}
}
.ld{opacity:0;transform:translate3d(0,28px,0);transition:opacity .9s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1)}
.ld.d1{transition-delay:.08s}.ld.d2{transition-delay:.2s}.ld.d3{transition-delay:.32s}.ld.d4{transition-delay:.44s}
h1.ld{clip-path:inset(0 100% 0 0);opacity:1;transform:none;transition:clip-path 1.1s cubic-bezier(.7,0,.2,1) .1s}
.ready .ld{opacity:1;transform:none}
.ready h1.ld{clip-path:inset(-10% -2% -10% 0)}
html:not(.js) .ld{opacity:1;transform:none;clip-path:none}

/* kinetic band */
.band{position:relative;overflow:hidden;padding:clamp(28px,5vw,56px) 0;border-bottom:1px solid var(--line)}
.haz{height:10px;background:repeating-linear-gradient(-45deg,var(--a) 0 14px,transparent 14px 28px);opacity:.9}
.band .haz{position:absolute;left:0;right:0;top:0;opacity:.85}
.band .row{display:flex;width:max-content;transform:translate3d(var(--bx,0px),0,0);will-change:transform}
.band .row span{font:900 clamp(64px,11vw,176px)/1 var(--fd);text-transform:uppercase;letter-spacing:.005em;padding:0 .14em;white-space:nowrap}
.band .row span.o{color:transparent;-webkit-text-stroke:1.5px rgba(243,241,236,.5)}
.band .row b{align-self:center;flex:none;width:clamp(36px,6vw,90px);height:clamp(10px,1.5vw,20px);margin:0 .4em;background:var(--a);transform:skewX(-24deg)}
.band .row2{margin-top:-.04em;transform:translate3d(var(--bx2,0px),0,0)}
.band .row2 span{color:transparent;-webkit-text-stroke:1.2px rgba(243,241,236,.16)}
.band .row2 span.o{-webkit-text-stroke:0;color:rgba(243,241,236,.08)}
.band .row2 b{background:rgba(255,255,255,.08)}

/* reveal */
.js .rv{opacity:0;transform:translate3d(0,34px,0);transition:opacity .9s cubic-bezier(.2,.7,.2,1) var(--d,0ms),transform .9s cubic-bezier(.2,.7,.2,1) var(--d,0ms)}
.js .rv.in{opacity:1;transform:none}
.js h2.rv{transform:translate3d(-48px,0,0) skewX(-8deg);transition:opacity .7s cubic-bezier(.2,.7,.2,1),transform 1s cubic-bezier(.16,1,.3,1)}
.js h2.rv.in{transform:none}

section{position:relative}
.about,.svc,.rev,.infos,.gal{padding:clamp(84px,11vw,160px) 0}

/* about */
.about .grid{display:grid;gap:56px}
.about .lead{margin-top:36px;font:500 clamp(21px,2.1vw,30px)/1.38 var(--fb);letter-spacing:-.01em;max-width:30ch;overflow-wrap:anywhere}
.about .lead.long{font-size:clamp(19px,1.7vw,24px);max-width:40ch}
.about .rest{margin-top:22px;max-width:56ch;color:var(--mu);font-size:17px;overflow-wrap:anywhere}
.about .rest p+p{margin-top:12px}
.side{min-width:0}
.frame{position:relative;overflow:hidden;aspect-ratio:1;max-width:520px;margin:0 auto;display:grid;place-items:center;background:radial-gradient(closest-side,rgba(var(--ar),.12),transparent 72%)}
.cr{position:absolute;width:22px;height:22px;border:0 solid var(--a)}
.cr.tl{top:0;left:0;border-top-width:2px;border-left-width:2px}.cr.tr{top:0;right:0;border-top-width:2px;border-right-width:2px}.cr.bl{bottom:0;left:0;border-bottom-width:2px;border-left-width:2px}.cr.br{bottom:0;right:0;border-bottom-width:2px;border-right-width:2px}
.xh{position:absolute;inset:0;background:linear-gradient(var(--line),var(--line)) center/100% 1px no-repeat,linear-gradient(var(--line),var(--line)) center/1px 100% no-repeat}
.bigw{position:relative;width:82%;height:auto;filter:drop-shadow(0 30px 50px rgba(0,0,0,.7))}
.bigw .spin{transform-origin:200px 200px;transform:rotate(var(--rot,0deg))}
.bigw .tread rect{fill:#18191d}
.bigw .disc{fill:none;stroke:#2b2d33;stroke-width:34}
.bigw .drill circle{fill:#0b0c0e}
.bigw .spk{fill:url(#pgAlloy);stroke:rgba(255,255,255,.12)}
.bigw .nut{fill:#5a5d64}
.bigw .caliper{fill:var(--a)}
.spec{margin-top:28px;border-top:1px solid var(--line)}
.spec div{display:flex;justify-content:space-between;gap:20px;padding:14px 0;border-bottom:1px solid var(--line);font-size:14px}
.spec dt{color:var(--mu2);font:600 12px/1.6 var(--fb);letter-spacing:.18em;text-transform:uppercase;flex:none}
.spec dd{text-align:right;font-weight:600;min-width:0;overflow-wrap:anywhere}
@media(min-width:960px){.about .grid{grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:90px;align-items:center}}

/* services */
.svc{background:var(--bg2);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.svc::before{content:"";position:absolute;inset:0;background-image:repeating-linear-gradient(90deg,var(--line) 0 1px,transparent 1px 25%);opacity:.5;pointer-events:none;mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent);-webkit-mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent)}
.shead{display:grid;gap:0;margin-bottom:56px}
.cards{list-style:none;display:grid;grid-template-columns:1fr;gap:14px}
@media(min-width:640px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1100px){.cards{grid-template-columns:repeat(3,minmax(0,1fr))}.cards.four{grid-template-columns:repeat(2,minmax(0,1fr))}}
.card{position:relative;display:flex;flex-direction:column;min-height:260px;padding:28px 28px 30px;background:linear-gradient(180deg,#17181c,#121316);box-shadow:inset 0 0 0 1px var(--line);clip-path:polygon(0 0,calc(100% - 26px) 0,100% 26px,100% 100%,0 100%);transition:transform .35s cubic-bezier(.2,.7,.2,1),background .35s;min-width:0}
.card::before{content:"";position:absolute;top:0;right:0;width:26px;height:26px;background:linear-gradient(45deg,transparent calc(50% - 1px),var(--line2) calc(50% - 1px),var(--line2) calc(50% + .5px),transparent calc(50% + .5px));transition:background .35s}
.card:hover::before{background:linear-gradient(45deg,transparent calc(50% - 1px),var(--a) calc(50% - 1px),var(--a) calc(50% + 1px),transparent calc(50% + 1px))}
.card:hover{transform:translateY(-4px);background:linear-gradient(180deg,#1b1c21,#141519)}
.ctop{display:flex;align-items:center;justify-content:space-between;padding-bottom:36px}
.no{font:800 15px/1 var(--fd);letter-spacing:.12em;color:var(--mu2)}
.ic{width:46px;height:46px;display:grid;place-items:center;border-radius:50%;box-shadow:inset 0 0 0 1px var(--line2);transition:background .35s,box-shadow .35s;margin-right:10px}
.ic svg{width:22px;height:22px;fill:none;stroke:var(--a);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;transition:stroke .35s,transform .5s}
.card:hover .ic{background:var(--a);box-shadow:none}
.card:hover .ic svg{stroke:var(--on);transform:rotate(-12deg)}
.card h3{font:800 clamp(28px,2.6vw,36px)/.95 var(--fd);text-transform:uppercase;letter-spacing:.005em;overflow-wrap:anywhere}
.card p{margin-top:12px;color:var(--mu);font-size:15px;line-height:1.55;overflow-wrap:anywhere}
.card h3,.card p{margin-bottom:24px}.card h3:has(+p){margin-bottom:0}
.price{margin-top:auto;padding-top:18px;border-top:1px dashed var(--line2);font:800 40px/1 var(--fd);color:var(--a);letter-spacing:.01em;overflow-wrap:anywhere}
.price.sm{font:700 15px/1.3 var(--fb);letter-spacing:.08em;text-transform:uppercase}
.bar{position:absolute;left:0;bottom:0;height:3px;width:100%;background:var(--a);transform:scaleX(0);transform-origin:left;transition:transform .5s cubic-bezier(.7,0,.2,1)}
.card:hover .bar{transform:scaleX(1)}
.svc-foot{margin-top:28px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px;padding:22px 0;border-top:1px solid var(--line);color:var(--mu);font-size:15px}
.svc-foot a{display:inline-flex;align-items:center;gap:10px;min-height:44px;font:800 26px/1 var(--fd);letter-spacing:.04em;color:var(--tx)}
.svc-foot a svg{width:20px;height:20px;fill:none;stroke:var(--a);stroke-width:2;stroke-linejoin:round}
@media(min-width:960px){.shead{grid-template-columns:minmax(0,1fr) auto;align-items:end}.shead .eyebrow{grid-column:1/-1}}

/* gallery */
.gg{display:grid;gap:12px;margin-top:40px;grid-template-columns:repeat(2,minmax(0,1fr))}
.gg figure{position:relative;overflow:hidden;aspect-ratio:4/3;background:var(--panel);clip-path:polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,0 100%)}
.gg figure:first-child{grid-column:1/-1;aspect-ratio:16/9}
.gg.g1 figure:first-child{aspect-ratio:16/8}
.gg img{width:100%;height:100%;object-fit:cover;filter:grayscale(.5) contrast(1.05);transition:filter .6s,transform 1.2s cubic-bezier(.2,.7,.2,1)}
.gg figure:hover img{filter:none;transform:scale(1.04)}
@media(min-width:960px){.gg{grid-template-columns:repeat(3,minmax(0,1fr))}.gg figure:first-child{grid-column:span 2;grid-row:span 2;aspect-ratio:auto}.gg.g1 figure:first-child,.gg.g2 figure:first-child{grid-row:auto;aspect-ratio:16/9}.gg.g1 figure:first-child{grid-column:1/-1;aspect-ratio:21/9}}

/* reviews */
.rgrid{display:grid;gap:14px;grid-template-columns:1fr}
@media(min-width:760px){.rgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1100px){.rgrid{grid-template-columns:repeat(3,minmax(0,1fr))}}
.rgrid.one{grid-template-columns:1fr;max-width:900px}
.rcard{display:flex;flex-direction:column;gap:22px;padding:30px 28px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line);border-left:3px solid var(--a);min-width:0}
.meter{display:flex;align-items:center;gap:5px}
.meter i{width:22px;height:8px;background:rgba(255,255,255,.1);transform:skewX(-20deg)}
.meter i.on{background:var(--a)}
.meter span{margin-left:10px;font:700 13px/1 var(--fb);letter-spacing:.1em;color:var(--mu)}
.rcard blockquote{font:500 clamp(19px,1.6vw,23px)/1.42 var(--fb);letter-spacing:-.005em;overflow-wrap:anywhere}
.rcard blockquote::before{content:"«\\00a0"}.rcard blockquote::after{content:"\\00a0»"}
.rcard blockquote.long{font-size:17px}
.rgrid.one blockquote{font-size:clamp(22px,2.4vw,32px)}
.rcard figcaption{margin-top:auto;display:flex;align-items:center;gap:10px;font:700 13px/1.3 var(--fb);letter-spacing:.16em;text-transform:uppercase;color:var(--mu);overflow-wrap:anywhere;min-width:0}
.rcard .dot{flex:none;width:8px;height:8px;background:var(--a);transform:rotate(45deg)}

/* infos */
.infos{background:var(--bg2);border-top:1px solid var(--line)}
.igrid{display:grid;gap:14px}
@media(min-width:960px){.igrid{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr)}}
.mapcard{position:relative;display:flex;align-items:flex-end;min-height:360px;overflow:hidden;background:#101114;box-shadow:inset 0 0 0 1px var(--line);isolation:isolate}
.plan{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
.plan .blk rect{fill:#17181c}
.plan .av{fill:none;stroke:#26282d;stroke-width:22}
.plan .avd{fill:none;stroke:rgba(255,255,255,.22);stroke-width:1.5;stroke-dasharray:10 12;animation:lane 3s linear infinite}
.plan .rd2{stroke:#1f2025;stroke-width:12}
@keyframes lane{to{stroke-dashoffset:-44}}
.mapcard::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,rgba(11,12,14,.96) 0%,rgba(11,12,14,.5) 45%,rgba(11,12,14,.1) 100%)}
.pinw{position:absolute;left:50%;top:40%;width:52px;height:52px;margin:-52px 0 0 -26px;display:grid;place-items:center}
.pinw svg{position:relative;width:52px;height:52px;fill:var(--a);stroke:var(--bg);stroke-width:1.2;filter:drop-shadow(0 8px 14px rgba(0,0,0,.6))}
.pinw svg circle{fill:var(--bg);stroke:none}
.pulse{position:absolute;left:50%;bottom:-6px;width:60px;height:22px;margin-left:-30px;border-radius:50%;border:2px solid rgba(var(--ar),.7);animation:ping 2.2s ease-out infinite}
@keyframes ping{from{transform:scale(.3);opacity:1}to{transform:scale(1.6);opacity:0}}
.addr{position:relative;display:block;padding:28px;width:100%}
.k{display:flex;align-items:center;gap:10px;font:600 12px/1.2 var(--fb);letter-spacing:.2em;text-transform:uppercase;color:var(--mu2)}
.k svg{width:16px;height:16px;fill:none;stroke:var(--a);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.addr strong{display:block;margin-top:12px;font:800 clamp(30px,3.2vw,46px)/.95 var(--fd);text-transform:uppercase;letter-spacing:.01em;overflow-wrap:anywhere}
.go{display:inline-flex;align-items:center;gap:10px;margin-top:18px;min-height:40px;font:700 13px/1 var(--fb);letter-spacing:.14em;text-transform:uppercase;color:var(--a)}
.go svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .3s}
.mapcard:hover .go svg{transform:translateX(5px)}
.ibox{display:flex;flex-direction:column;gap:28px;padding:28px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line);min-width:0}
.hours dl{margin-top:14px}
.hours dl div{display:flex;align-items:baseline;gap:12px;padding:12px 0;border-bottom:1px dashed var(--line2);font-size:15px}
.hours dt{font-weight:600;flex:0 1 auto;min-width:0;overflow-wrap:anywhere}
.hours dd{margin-left:auto;text-align:right;color:var(--mu);font-variant-numeric:tabular-nums;min-width:0;overflow-wrap:anywhere}
.hours dd.off{color:var(--mu2)}
.hours .full dd{margin-left:0;text-align:left;color:var(--tx)}
.contact{display:grid;gap:10px}
.contact .row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 18px;padding:16px 18px;min-height:56px;background:rgba(255,255,255,.03);box-shadow:inset 0 0 0 1px var(--line);transition:box-shadow .3s,background .3s}
.contact .row:hover{box-shadow:inset 0 0 0 1px rgba(var(--ar),.6);background:rgba(var(--ar),.06)}
.contact strong{font:700 17px/1.3 var(--fb);overflow-wrap:anywhere;min-width:0}

/* end */
.end{background:var(--a);color:var(--on);overflow:hidden;padding:0 0 clamp(80px,10vw,140px);isolation:isolate}
.end .haz{background:repeating-linear-gradient(-45deg,var(--on) 0 14px,transparent 14px 28px);opacity:.9;height:12px;margin-bottom:clamp(70px,9vw,130px)}
.end .lines{position:absolute;inset:-20% -10%;z-index:-1;transform:rotate(-9deg);opacity:.5}
.end .lines i{position:absolute;left:0;height:2px;background:linear-gradient(90deg,transparent,var(--on));opacity:.25;animation:zoom 2.4s linear infinite}
.chev{position:absolute;right:var(--pad);top:50%;width:min(34vw,520px);height:auto;transform:translateY(-36%);fill:none;stroke:var(--on);stroke-width:26;stroke-linecap:square;stroke-linejoin:miter;display:none}
.chev path{opacity:.14;animation:seq 1.6s steps(1) infinite}.chev path:nth-child(2){animation-delay:.2s}.chev path:nth-child(3){animation-delay:.4s}
@keyframes seq{0%{opacity:.14}20%{opacity:.9}70%{opacity:.14}}
@media(min-width:1100px){.chev{display:block}}
.end .eyebrow{color:var(--on);opacity:.75}
.end h2{font-size:clamp(56px,10.5vw,184px);color:var(--on)}
.end .acts{align-items:center;gap:18px 28px;margin-top:40px}
.bigtel{display:inline-flex;align-items:center;gap:14px;min-height:52px;font:900 clamp(34px,4.6vw,64px)/1 var(--fd);letter-spacing:.02em;overflow-wrap:anywhere;max-width:100%}
.bigtel svg{flex:none;width:.7em;height:.7em;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}
.bigtel span{background:linear-gradient(currentColor,currentColor) 0 100%/0 3px no-repeat;transition:background-size .4s}
.bigtel:hover span{background-size:100% 3px}

/* footer */
footer{padding:56px 0 calc(40px + var(--dockh,0px));border-top:1px solid var(--line)}
footer .wrap{display:grid;gap:22px}
footer .fn{font:800 clamp(28px,3vw,40px)/.95 var(--fd);text-transform:uppercase;overflow-wrap:anywhere}
footer .fl{display:flex;flex-wrap:wrap;gap:6px 22px;color:var(--mu);font-size:14px}
footer .fl a{min-height:40px;display:inline-flex;align-items:center}
footer .fl a:hover{color:var(--a)}
footer .fl span{display:inline-flex;align-items:center;min-height:40px;overflow-wrap:anywhere;min-width:0}
footer small{font-size:12px;color:var(--mu2);letter-spacing:.06em}
@media(min-width:960px){footer .wrap{grid-template-columns:minmax(0,1fr) auto;align-items:end}footer small{grid-column:1/-1}}

/* dock */
.dock{position:fixed;left:12px;right:12px;bottom:12px;z-index:55;display:flex;gap:8px;transform:translateY(140%);transition:transform .45s cubic-bezier(.2,.7,.2,1)}
.dock.on{transform:none}
.dock a{display:flex;align-items:center;justify-content:center;min-height:52px}
.dk-tel{flex:none;width:52px;background:#1a1b1f;box-shadow:inset 0 0 0 1px var(--line2)}
.dk-tel svg{width:22px;height:22px;fill:none;stroke:var(--a);stroke-width:2;stroke-linejoin:round}
.dk-cta{flex:1;min-width:0;padding:0 16px;background:var(--a);color:var(--on);font:700 14px/1.2 var(--fb);letter-spacing:.08em;text-transform:uppercase;text-align:center;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%)}
body.hasdock{--dockh:72px}
@media(min-width:960px){.dock{display:none}body.hasdock{--dockh:0px}}

@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}.js .rv,.ld{opacity:1!important;transform:none!important;clip-path:none!important}.streaks,.end .lines{display:none}}
`;

  const script = `(function(){var d=document,w=window,h=d.documentElement,rm=w.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var top=d.getElementById('top'),dock=d.getElementById('dock'),hero=d.getElementById('hero'),g=d.querySelector('.gauge'),wh=d.querySelector('.bigw'),r1=d.querySelector('.band .row1'),r2=d.querySelector('.band .row2'),band=d.querySelector('.band'),tick=false;
function frame(){tick=false;var y=w.pageYOffset||0,vh=w.innerHeight||800,hh=hero?hero.offsetHeight:vh;
if(top)top.classList.toggle('on',y>24);if(dock)dock.classList.toggle('on',y>hh*.6);
if(rm)return;
if(g&&y<hh)g.style.setProperty('--gy',(y*.18).toFixed(1)+'px');
if(wh){var r=wh.getBoundingClientRect();if(r.bottom>-200&&r.top<vh+200)wh.style.setProperty('--rot',((r.top-vh/2)*-.35).toFixed(1)+'deg');}
if(band&&r1){var b=band.getBoundingClientRect();if(b.bottom>0&&b.top<vh){var p=(vh-b.top)/(vh+b.height);r1.style.setProperty('--bx',(-p*38).toFixed(2)+'%');if(r2)r2.style.setProperty('--bx2',(-30+p*26).toFixed(2)+'%');}}}
function on(){if(!tick){tick=true;requestAnimationFrame(frame);}}
w.addEventListener('scroll',on,{passive:true});w.addEventListener('resize',on);
function start(){if(dock)d.body.classList.add('hasdock');frame();requestAnimationFrame(function(){requestAnimationFrame(function(){h.classList.add('ready','pgo')})});
var els=[].slice.call(d.querySelectorAll('.rv'));
if(rm||!('IntersectionObserver' in w)){els.forEach(function(e){e.classList.add('in')});return;}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}})},{rootMargin:'0px 0px -6% 0px',threshold:.05});
els.forEach(function(e){io.observe(e)});}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
setTimeout(function(){h.classList.add('ready');[].forEach.call(d.querySelectorAll('.rv'),function(e){if(e.getBoundingClientRect().top<innerHeight)e.classList.add('in')})},2500);})();`;

  return `<!doctype html>
<html lang="fr"><head>${head({ data, fontsHref: FONTS })}<meta name="theme-color" content="#0B0C0E"><style>${css}</style><script>document.documentElement.classList.add('js')</script></head>
<body>
<header class="top" id="top"><div class="wrap"><a class="brand" href="#hero" aria-label="${esc(name)}, haut de page"><span class="mk">${driving ? ICON.wheel : ICON.wrench}</span><span>${esc(name)}</span></a>${nav ? `<nav aria-label="Navigation">${nav}</nav>` : ""}${tel ? `<a class="call" href="${tel}" aria-label="Appeler le ${esc(phone)}">${ICON.phone}<span class="t">${esc(phone)}</span></a>` : ""}${ctaHref && ctaHref !== tel ? btn() : ""}</div></header>
<main>
<section class="hero${hasPhoto ? " has-photo" : ""}${dash ? "" : " nodash"}" id="hero">${heroMedia}<div class="grid-bg" aria-hidden="true"></div><div class="streaks" aria-hidden="true">${streaks}</div><div class="wrap"><div class="hl"><p class="tag ld"><span class="led" aria-hidden="true"></span><span>${esc(label)}${city ? ` · ${esc(city)}` : ""}</span></p><h1 class="ld${nameWords.length > 1 ? "" : " solo"}">${h1}</h1>${tagline ? `<p class="tagline ld d2">${esc(tagline)}</p>` : ""}${ctaHref || tel ? `<div class="acts ld d3">${btn()}${phoneBtn()}</div>` : ""}</div><div class="hr-side ld d2">${gauge(driving)}</div>${dash ? `<div class="dash ld d4">${dash}</div>` : ""}</div></section>
<div class="band" aria-hidden="true"><div class="haz"></div><div class="row row1">${bandRow}${bandRow}</div><div class="row row2">${bandRow}${bandRow}</div></div>
${aboutHtml}${svcHtml}${galleryHtml}${reviewsHtml}${infosHtml}${endHtml}
</main>
<footer><div class="wrap"><div><p class="fn">${esc(name)}</p><div class="fl">${where ? `<span>${esc(where)}</span>` : ""}${tel ? `<a href="${tel}">${esc(phone)}</a>` : ""}${mail ? `<a href="${mail}">${esc(email)}</a>` : ""}${social ? `<a href="${social}" target="_blank" rel="noopener">${socialLabel(data.social)}</a>` : ""}</div></div><small>© ${year} ${esc(name)}</small></div></footer>
${dock}
<script>${script}</script>
</body></html>`;
}

export default { id: "garage", name: "Piston", render };
