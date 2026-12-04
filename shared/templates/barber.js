// "Lame": coiffeurs and barbiers. Black, white and brass, one spotlight over an
// open straight razor, editorial type and a letter-board price list.
import { esc, safeUrl, safeColor, telHref, mailHref, mapsHref, lines, photosOf, alpha, head } from "./_util.js";

const FONTS = "https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,300..900;1,62..125,300..900&family=Instrument+Serif:ital@0;1&display=swap";

const WHITE = [245, 244, 241];
const INK = [14, 13, 12];

const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexOf = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const tune = (base, target, ok) => { let c = base; for (let t = 0; !ok(lum(c)) && t < 1; ) { t = Math.min(1, t + 0.04); c = mix(base, target, t); } return hexOf(c); };
const str = (v) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");

function socialLabel(url) {
  try {
    const h = new URL(String(url)).hostname;
    if (/instagram/.test(h)) return "Instagram";
    if (/facebook|fb\./.test(h)) return "Facebook";
    if (/tiktok/.test(h)) return "TikTok";
  } catch {}
  return "Nous suivre";
}

function hoursRows(list) {
  return list.map((l) => {
    const m = l.match(/^(.{2,40}?)\s*:\s+(.+)$/);
    return m ? `<div class="hr"><dt>${esc(m[1])}</dt><dd>${esc(m[2])}</dd></div>` : `<div class="hr"><dd class="full">${esc(l)}</dd></div>`;
  }).join("");
}

const ICON = {
  phone: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 2.5 3 2.8c-.6.1-1 .6-.9 1.2.6 5 4.7 9.1 9.7 9.7.6.1 1.1-.3 1.2-.9l.3-2.2-2.9-1.3-1.2 1.2a7 7 0 0 1-3.6-3.6L6.8 5.6z"/></svg>`,
  arrow: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10"/></svg>`,
  mark: `<svg viewBox="0 0 40 16" aria-hidden="true"><path d="M2 9.5c6-1.6 12-1.8 17-1.2l1.2 1.4c-5 .6-11 .8-18 .2Z" class="h"/><path d="M19 8.2 36 5.6c2.4-.3 3 2.4 1 3.6-1 .6-2 .8-3 .9l-14 1.2c-.6-1.2-.8-2-1-3.1Z" class="b"/><circle cx="19.6" cy="9" r="1.3" class="p"/></svg>`,
};

// The open straight razor, steel blade on a black handle, brass pins.
const RAZOR = `<svg class="razor" viewBox="0 0 720 260" aria-hidden="true"><defs>
<linearGradient id="lmSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecece9"/><stop offset=".08" stop-color="#a3a3a0"/><stop offset=".15" stop-color="#6b6b68"/><stop offset=".165" stop-color="#3a3a38"/><stop offset=".5" stop-color="#858582"/><stop offset=".8" stop-color="#d6d6d3"/><stop offset=".86" stop-color="#fbfbf9"/><stop offset=".93" stop-color="#b3b3b0"/><stop offset="1" stop-color="#727270"/></linearGradient>
<linearGradient id="lmEdge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/></linearGradient>
<linearGradient id="lmHandle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c3c3a"/><stop offset=".3" stop-color="#161615"/><stop offset="1" stop-color="#040404"/></linearGradient>
<radialGradient id="lmBrass" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="var(--acc)"/><stop offset="1" stop-color="var(--acc-deep)"/></radialGradient>
<filter id="lmBlur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="9"/></filter></defs>
<ellipse class="shadow" cx="380" cy="232" rx="290" ry="11" fill="#000" opacity=".75" filter="url(#lmBlur)"/>
<g class="handle"><path d="M306 139C230 129 110 128 50 136c-26 4-26 26 0 30 60 8 180 7 256-3 12-2 12-22 0-24Z" fill="url(#lmHandle)" stroke="rgba(255,255,255,.16)"/><path d="M70 140c80-7 170-7 226 0" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1.4" stroke-linecap="round"/><path d="M36 151h-10" stroke="var(--acc)" stroke-width="5" stroke-linecap="round"/><circle cx="56" cy="151" r="5.5" fill="url(#lmBrass)"/></g>
<g class="blade"><path d="M282 150c-2-10 8-12 18-11l76 1c4-18 10-30 24-31l256-3c10 0 14 6 14 16 0 38-10 74-40 77l-210-1c-20 0-34-12-40-35l-80-1c-10 0-17-4-18-12Z" fill="url(#lmSteel)" stroke="rgba(255,255,255,.3)"/><path d="M400 110l256-3" stroke="rgba(255,255,255,.7)" stroke-width="1.2"/><path d="M394 123l274-3" stroke="rgba(0,0,0,.35)" stroke-width="1.4"/><path d="M420 189l212 1c20-1 30-14 34-30" fill="none" stroke="url(#lmEdge)" stroke-width="1.8"/><g stroke="rgba(0,0,0,.4)" stroke-width="1.3"><path d="M318 140v-4M326 140v-4M334 140v-4M342 140v-4M350 140v-4"/></g><circle cx="300" cy="151" r="7.5" fill="url(#lmBrass)" stroke="rgba(0,0,0,.4)"/></g></svg>`;

// Lamp hanging over the stage: cord, black shade, brass rim, warm bulb.
const LAMP = `<svg class="lamp" viewBox="0 0 120 70" aria-hidden="true"><defs><linearGradient id="lmShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#050505"/><stop offset=".45" stop-color="#2c2c2a"/><stop offset="1" stop-color="#050505"/></linearGradient></defs><path d="M60 0v16" stroke="#3a3a38" stroke-width="2"/><rect x="54" y="14" width="12" height="9" rx="2" fill="var(--acc)"/><path d="M52 22h16l34 34H18Z" fill="url(#lmShade)"/><path d="M17 56h86" stroke="var(--acc)" stroke-width="3" stroke-linecap="round"/><ellipse class="bulb" cx="60" cy="58" rx="18" ry="6" fill="#fff6e2"/></svg>`;

const COMB = `<svg class="comb" viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="18" y="42" width="84" height="14" rx="4"/>${Array.from({ length: 13 }, (_, i) => `<path d="M${24 + i * 6} 56v${i < 6 ? 26 : 20}"/>`).join("")}</g></svg>`;

export function render(site) {
  const data = (site && typeof site.data === "object" && site.data) || {};
  const name = str(data.name) || "Le salon";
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

  const acc = rgbOf(safeColor(data.accent, "#B45309"));
  const light = tune(acc, WHITE, (l) => l >= 0.24);
  const ink = tune(acc, INK, (l) => l <= 0.1);
  const deep = hexOf(mix(rgbOf(light), INK, 0.55));
  const lr = lum(rgbOf(light));
  const onAcc = 1.05 / (lr + 0.05) >= (lr + 0.05) / 0.055 ? "#FFFFFF" : "#0A0A0A";

  const blob = [name, tagline, about, ...services.map((s) => `${s.title} ${s.text}`)].join(" ").toLowerCase();
  const barber = /barb|rasage|rasoir/.test(blob);
  const coif = /coiff|brushing|balayage|couleur|mèches/.test(blob);
  const label = barber && coif ? "Coiffeur & barbier" : barber ? "Barbier" : "Coiffure";
  const since = (`${tagline} ${about}`.match(/depuis\s+(?:l'an\s+|l’an\s+)?((?:19|20)\d{2})\b/i) || [])[1] || "";

  const hasInfo = Boolean(address || city || hours.length || tel || mail || social);
  const ctaLabel = str(data.cta) || "Prendre rendez-vous";
  const ctaHref = tel || mail || (hasInfo ? "#infos" : "");
  const hasPrice = services.some((s) => s.price);
  const year = new Date().getFullYear();

  let n = 0;
  const num = () => `N°${String(++n).padStart(2, "0")}`;

  // Name: every word but the last in heavy condensed caps, the last in italic serif.
  const words = name.split(/\s+/).filter(Boolean);
  const size = name.length <= 14 ? "xl" : name.length <= 24 ? "l" : name.length <= 40 ? "m" : "s";
  const h1 = words.length < 2 ? `<span class="cap">${esc(name)}</span>` : `<span class="cap">${esc(words.slice(0, -1).join(" "))}</span> <em>${esc(words[words.length - 1])}</em>`;
  const longest = Math.max(...words.map((w) => w.length), 1);
  const bigD = Math.max(4, Math.min(17, 92 / (name.length * 0.56))).toFixed(2);
  const bigM = Math.min(22, 86 / (longest * 0.58), Math.max(9, 220 / (name.length * 0.56))).toFixed(2);

  const btn = (cls = "") => (ctaHref ? `<a class="btn ${cls}" href="${ctaHref}"><span class="t">${esc(ctaLabel)}</span><span class="ar">${ICON.arrow}</span></a>` : "");
  const phoneBtn = tel ? `<a class="btn ghost" href="${tel}">${ICON.phone}<span class="t">${esc(phone)}</span></a>` : "";

  const dust = Array.from({ length: 16 }, (_, i) => `<i style="left:${34 + ((i * 41) % 33)}%;top:${18 + ((i * 29) % 62)}%;animation-delay:-${((i * 1.3) % 9).toFixed(1)}s;animation-duration:${(8 + (i % 5) * 1.6).toFixed(1)}s"></i>`).join("");
  const hasPhoto = photos.length > 0;
  const heroPhoto = hasPhoto ? `<div class="hphoto"><img src="${photos[0]}" alt="${esc(name)}" fetchpriority="high" decoding="async" data-par=".08" onerror="var h=this.closest('.hero');if(h)h.classList.remove('has-photo');this.parentNode.remove()"></div>` : "";

  const metaL = `${esc(label)}${city ? ` <span aria-hidden="true">—</span> ${esc(city)}` : ""}`;
  const metaR = hours[0] ? `<span class="clock" aria-hidden="true"></span>${esc(hours[0])}` : address ? esc(address) : "";

  const nav = [about ? `<a href="#salon">Le salon</a>` : "", services.length ? `<a href="#tarifs">${hasPrice ? "Tarifs" : "Prestations"}</a>` : "", reviews.length ? `<a href="#avis">Avis</a>` : "", hasInfo ? `<a href="#infos">Infos</a>` : ""].join("");

  const ticker = [...services.map((s) => s.title).filter((t) => t && t.length < 40)];
  if (ticker.length < 3) ticker.push(...[label, city, tagline && tagline.length < 50 ? tagline : ""].filter(Boolean));
  if (ticker.length < 3) ticker.push("Coupe", "Coiffage", "Soin");
  const tk = ticker.map((t, i) => `<span class="${i % 2 ? "o" : ""}">${esc(t)}</span><b aria-hidden="true"></b>`).join("");

  // About: a lead sentence in serif, the rest in sans, a turning seal beside it.
  let aboutHtml = "";
  if (about) {
    const m = about.match(/^(.{20,220}?[.!?…])\s+(.+)$/s);
    const lead = m ? m[1] : about;
    const rest = m ? m[2] : "";
    const ring1 = `${label} · ${city && city.length < 20 ? city : "Sur rendez-vous"} · `;
    const ring = ring1.length < 26 ? ring1 + ring1 : ring1;
    const seal = `<div class="seal rv" aria-hidden="true"><svg viewBox="0 0 160 160"><defs><path id="lmRing" d="M80 80m-62 0a62 62 0 1 1 124 0a62 62 0 1 1-124 0"/></defs><circle cx="80" cy="80" r="78" class="o1"/><circle cx="80" cy="80" r="44" class="o2"/><g class="spin"><text><textPath href="#lmRing" textLength="388" lengthAdjust="${ring.length > 40 ? "spacingAndGlyphs" : "spacing"}">${esc(ring)}</textPath></text></g></svg>${since ? `<div class="since"><span>Depuis</span><strong>${esc(since)}</strong></div>` : `<div class="since">${COMB}</div>`}</div>`;
    aboutHtml = `<section class="about" id="salon"><div class="wrap grid"><div class="side"><p class="eyebrow rv"><i>${num()}</i>Le salon</p>${seal}</div><div class="body"><p class="lead rv${lead.length > 200 ? " long" : ""}">${esc(lead)}</p>${rest ? `<p class="rest rv">${esc(rest)}</p>` : ""}</div></div></section>`;
  }

  const boardTitle = hasPrice ? "Tarifs" : "Prestations";
  const svcHtml = services.length
    ? `<section class="svc" id="tarifs"><div class="wrap"><div class="svc-head"><p class="eyebrow rv"><i>${num()}</i>${boardTitle}</p><h2 class="rv">${hasPrice ? "Les prix," : "La carte,"}<br><em>au tableau.</em></h2></div><div class="board rv"><span class="scr s1"></span><span class="scr s2"></span><span class="scr s3"></span><span class="scr s4"></span><div class="board-in"><div class="board-top"><span>${esc(name)}</span><strong>${boardTitle}</strong></div><ol class="items${services.length >= 6 ? " two" : ""}">${services.map((s, i) => `<li style="--d:${i * 60}ms"><span class="no">${String(i + 1).padStart(2, "0")}</span><div class="it"><div class="row"><h3>${esc(s.title || s.text)}</h3>${s.price ? `<span class="dots" aria-hidden="true"></span><span class="price">${esc(s.price)}</span>` : ""}</div>${s.title && s.text ? `<p>${esc(s.text)}</p>` : ""}</div></li>`).join("")}</ol>${tel ? `<div class="board-foot"><span>Réservations</span><a href="${tel}">${esc(phone)}</a></div>` : ""}</div></div></div></section>`
    : "";

  const gallery = photos.slice(1);
  const galleryHtml = gallery.length
    ? `<section class="gallery" aria-label="Photos"><div class="wrap"><div class="g g${Math.min(gallery.length, 4)}">${gallery.map((p, i) => `<figure class="rv" style="--d:${i * 80}ms"><img src="${p}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></figure>`).join("")}</div></div></section>`
    : "";

  const stars = (r) => (r ? `<span class="stars" aria-label="${r} sur 5">${"★".repeat(r)}<s>${"★".repeat(5 - r)}</s></span>` : "");
  const reviewsHtml = reviews.length
    ? `<section class="rev" id="avis"><div class="wrap"><p class="eyebrow rv"><i>${num()}</i>Dans le fauteuil</p><div class="rlist r${Math.min(reviews.length, 3)}">${reviews.map((r, i) => `<figure class="review rv" style="--d:${i * 90}ms"><span class="q" aria-hidden="true">“</span><blockquote>${esc(r.text)}</blockquote><figcaption>${stars(r.rating)}${r.author ? `<span>${esc(r.author)}</span>` : ""}</figcaption></figure>`).join("")}</div></div></section>`
    : "";

  const contact = [
    address || city ? `<div class="ci rv"><h3>Adresse</h3><p>${address ? `${esc(address)}<br>` : ""}${esc(city)}</p>${map ? `<a class="lnk" href="${map}" target="_blank" rel="noopener">Itinéraire <span aria-hidden="true">↗</span></a>` : ""}</div>` : "",
    tel ? `<div class="ci rv"><h3>Téléphone</h3><a class="big" href="${tel}">${esc(phone)}</a></div>` : "",
    mail || social ? `<div class="ci rv"><h3>${mail ? "Écrire" : "Réseaux"}</h3>${mail ? `<a class="lnk mail" href="${mail}">${esc(email)}</a>` : ""}${social ? `<a class="lnk" href="${social}" target="_blank" rel="noopener">${socialLabel(data.social)} <span aria-hidden="true">↗</span></a>` : ""}</div>` : "",
  ].filter(Boolean).join("");
  const hoursHtml = hours.length ? `<div class="hours rv"><div class="hours-top"><h3>Horaires</h3><span class="clock" aria-hidden="true"></span></div><dl>${hoursRows(hours)}</dl></div>` : "";
  const mapArt = address || city
    ? `<a class="mapart rv" ${map ? `href="${map}" target="_blank" rel="noopener"` : ""} aria-label="Voir sur le plan"><svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="lmPool"><stop offset="0" stop-color="#fff6e2" stop-opacity=".34"/><stop offset="1" stop-color="#fff6e2" stop-opacity="0"/></radialGradient></defs><g class="blocks"><rect x="20" y="16" width="110" height="64" rx="3"/><rect x="150" y="16" width="70" height="64" rx="3"/><rect x="240" y="-10" width="150" height="90" rx="3"/><rect x="20" y="100" width="80" height="60" rx="3"/><rect x="120" y="100" width="100" height="60" rx="3"/><rect x="240" y="100" width="70" height="120" rx="3"/><rect x="330" y="100" width="80" height="60" rx="3"/><rect x="20" y="180" width="200" height="70" rx="3"/><rect x="330" y="180" width="80" height="70" rx="3"/></g><path class="avenue" d="M-20 92 420 86M232 -10 228 250"/><circle cx="230" cy="90" r="90" fill="url(#lmPool)"/><circle class="pulse" cx="230" cy="90" r="10"/><circle cx="230" cy="90" r="7" class="pin"/><circle cx="230" cy="90" r="2.5" fill="#0A0A0A"/></svg><span>${esc([address, city].filter(Boolean).join(", "))}</span></a>`
    : "";
  const side = hoursHtml || mapArt ? `<div class="iside">${hoursHtml}${mapArt}</div>` : "";
  const infosHtml = hasInfo
    ? `<section class="infos" id="infos"><div class="wrap"><div class="infos-grid${side ? "" : " solo"}"><div class="imain"><p class="eyebrow rv"><i>${num()}</i>Infos pratiques</p><h2 class="rv">Passez<br><em>au salon.</em></h2><div class="cis">${contact}</div></div>${side}</div></div></section>`
    : "";

  const endHtml = `<section class="end"><div class="cone small" aria-hidden="true"><div></div></div><div class="wrap end-in"><p class="eyebrow c rv">${esc(label)}${city ? ` · ${esc(city)}` : ""}</p><h2 class="rv">Le fauteuil<br><em>vous attend.</em></h2>${tel ? `<p class="end-p rv">Un appel suffit pour réserver votre créneau.</p>` : ""}${ctaHref ? `<div class="acts rv">${btn()}${ctaHref !== tel ? phoneBtn : ""}</div>` : ""}</div><div class="bigname" aria-hidden="true" style="--fd:${bigD}vw;--fm:${bigM}vw">${esc(name)}</div></section>`;

  const dock = ctaHref ? `<div class="dock" id="dock">${tel && ctaHref !== tel ? `<a class="dk-tel" href="${tel}" aria-label="Appeler">${ICON.phone}</a>` : ""}<a class="dk-cta" href="${ctaHref}">${esc(ctaLabel)}</a></div>` : "";

  const css = `
:root{--bg:#0A0A0A;--bg2:#111110;--card:#141413;--white:#F5F4F1;--mute:rgba(245,244,241,.62);--faint:rgba(245,244,241,.12);--paper:#ECE8E1;--ink:#0E0D0C;--ink-mute:rgba(14,13,12,.64);--ink-faint:rgba(14,13,12,.14);--acc:${light};--acc-ink:${ink};--acc-deep:${deep};--on-acc:${onAcc};--acc-a:${alpha(light, 0.45)};--acc-b:${alpha(light, 0.16)};--disp:"Archivo","Arial Narrow","Helvetica Neue",Arial,sans-serif;--serif:"Instrument Serif","Times New Roman",Georgia,serif;--ease:cubic-bezier(.16,1,.3,1)}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{background:var(--bg);color:var(--white);font-family:var(--disp);font-stretch:100%;font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased;overflow-x:hidden}
body:after{content:"";position:fixed;inset:0;pointer-events:none;z-index:60;opacity:.07;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .6 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
a{color:inherit;text-decoration:none}
img{display:block;max-width:100%}
svg{display:block}
em{font-style:italic}
h1,h2,h3{font-weight:400;overflow-wrap:break-word}
section{position:relative}
.wrap{width:100%;max-width:1360px;margin:0 auto;padding:0 20px}
@media(min-width:768px){.wrap{padding:0 48px}}
.eyebrow{display:flex;align-items:center;gap:14px;font-size:12px;font-weight:600;letter-spacing:.24em;text-transform:uppercase;color:var(--mute)}
.eyebrow i{font-style:normal;color:var(--acc);display:flex;align-items:center;gap:14px;letter-spacing:.14em}
.eyebrow i:after{content:"";width:32px;height:1px;background:currentColor;opacity:.5}
.eyebrow.c{justify-content:center}
h2{font-family:var(--disp);font-weight:800;font-stretch:72%;text-transform:uppercase;font-size:clamp(46px,7.4vw,112px);line-height:.9;letter-spacing:-.01em}
h2 em{font-family:var(--serif);font-weight:400;font-stretch:100%;text-transform:none;letter-spacing:-.02em;color:rgba(245,244,241,.42);font-size:1.08em;line-height:.8}
/* buttons */
.btn{display:inline-flex;align-items:center;gap:14px;min-height:54px;padding:6px 6px 6px 24px;border-radius:999px;background:var(--white);color:#0A0A0A;font-weight:700;font-size:15px;letter-spacing:.01em;max-width:100%;transition:transform .5s var(--ease),box-shadow .5s var(--ease);box-shadow:0 14px 40px -16px rgba(255,246,226,.5)}
.btn .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.btn .ar{flex:none;width:42px;height:42px;border-radius:50%;background:var(--acc);color:var(--on-acc);display:grid;place-items:center;transition:transform .6s var(--ease)}
.btn svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.btn:hover{transform:translateY(-2px)}
.btn:hover .ar{transform:rotate(45deg)}
.btn.ghost{background:transparent;color:var(--white);padding:0 24px;box-shadow:inset 0 0 0 1px rgba(245,244,241,.26);gap:10px;font-weight:600}
.btn.ghost svg{fill:currentColor;stroke:none;flex:none}
.btn.ghost:hover{box-shadow:inset 0 0 0 1px var(--white)}
.acts{display:flex;flex-wrap:wrap;gap:12px}
/* header */
.top{position:fixed;top:0;left:0;right:0;z-index:50;transition:background .5s,box-shadow .5s}
.top.on{background:rgba(10,10,10,.8);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 1px 0 var(--faint)}
.top .wrap{display:flex;align-items:center;gap:20px;height:70px}
.brand{display:flex;align-items:center;gap:12px;min-width:0;flex:1;font-size:13px;font-weight:700;letter-spacing:.2em;text-transform:uppercase}
.brand svg{width:34px;height:14px;flex:none}
.brand .h{fill:#F5F4F1}.brand .b{fill:var(--acc)}.brand .p{fill:#0A0A0A}
.brand span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.top nav{display:none;gap:4px;padding:4px;border-radius:999px;background:rgba(245,244,241,.06);box-shadow:inset 0 0 0 1px var(--faint)}
.top nav a{font-size:13px;font-weight:600;padding:0 16px;min-height:36px;display:flex;align-items:center;border-radius:999px;color:var(--mute);transition:color .3s,background .3s}
.top nav a:hover{color:var(--white);background:rgba(245,244,241,.08)}
.call{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-width:42px;height:42px;border-radius:999px;box-shadow:inset 0 0 0 1px rgba(245,244,241,.26);flex:none;font-size:14px;font-weight:600}
.call svg{width:15px;height:15px;fill:currentColor}
.call .t{display:none}
.top .btn{min-height:42px;padding:4px 4px 4px 18px;font-size:14px;box-shadow:none;gap:10px}
.top .btn .ar{width:34px;height:34px}
.top .tcta{display:none}
@media(min-width:560px){.top .tcta{display:inline-flex}}
@media(min-width:1100px){.top nav{display:flex}.call{padding:0 18px}.call .t{display:inline}}
/* hero */
.hero{min-height:100svh;display:flex;flex-direction:column;padding:96px 0 44px;overflow:hidden;background:radial-gradient(120% 70% at 50% 0%,#151513 0%,#0A0A0A 55%,#050505 100%)}
.hero>.wrap{flex:1;display:flex;flex-direction:column;position:relative;z-index:2}
.hmeta{display:flex;justify-content:space-between;align-items:center;gap:8px 24px;flex-wrap:wrap;font-size:12px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--mute)}
.hmeta>span{display:flex;align-items:center;gap:10px;min-width:0;overflow-wrap:anywhere}
.hmeta .k:before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:var(--acc);box-shadow:0 0 0 4px var(--acc-b),0 0 16px var(--acc-a)}
.clock{flex:none;width:13px;height:13px;border-radius:50%;box-shadow:inset 0 0 0 1.5px currentColor;position:relative;display:inline-block}
.clock:after{content:"";position:absolute;left:5.5px;top:2.5px;width:3px;height:4.5px;border-left:1.5px solid currentColor;border-bottom:1.5px solid currentColor}
.stage{position:relative;flex:1;min-height:clamp(250px,40vh,470px);margin:8px 0 18px;pointer-events:none}
.lamp{position:absolute;left:50%;top:0;width:96px;transform:translateX(-50%);z-index:3}
.lamp:before{content:"";position:absolute;left:50%;bottom:100%;width:2px;height:240px;margin-left:-1px;background:#3a3a38}
.lamp .bulb{filter:drop-shadow(0 0 10px #fff6e2) drop-shadow(0 0 24px var(--acc-a))}
.stage .lamp{top:-8px}
.cone{position:absolute;left:50%;top:38px;bottom:-12%;width:min(900px,150vw);transform:translateX(-50%) rotate(var(--sway,0deg));transform-origin:50% 0;filter:blur(12px);opacity:var(--lit,1);transition:opacity .4s}
.cone>div{position:absolute;inset:0;clip-path:polygon(46.5% 0,53.5% 0,100% 100%,0 100%);background:linear-gradient(180deg,rgba(255,246,226,.34),rgba(255,246,226,.1) 55%,rgba(255,246,226,0) 96%)}
.pool{position:absolute;left:50%;bottom:-2%;width:min(820px,130vw);height:42%;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(255,246,226,.2),rgba(255,246,226,.05) 60%,transparent);opacity:var(--lit,1)}
.dust{position:absolute;inset:0}
.dust i{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff6e2;opacity:0;animation:dust 9s linear infinite;box-shadow:0 0 6px rgba(255,246,226,.8)}
@keyframes dust{0%{transform:translate(0,20px);opacity:0}20%{opacity:.7}80%{opacity:.5}100%{transform:translate(24px,-90px);opacity:0}}
.razor{position:absolute;left:50%;top:60%;width:min(720px,96%);transform:translate(-50%,-50%) translateY(var(--py,0px)) rotate(-9deg);z-index:2;overflow:visible}
.razor .blade{transform-box:view-box;transform-origin:300px 151px;transform:rotate(calc(5deg + var(--close,0) * 1deg));transition:transform 2s var(--ease) .35s}
html.js:not(.ready) .razor .blade{transform:rotate(176deg)}
.razor .shadow{transform:translateY(16px)}
.hbot{display:grid;gap:30px;align-items:end}
@media(min-width:1000px){.hbot{grid-template-columns:minmax(0,1fr) minmax(280px,380px);gap:56px}}
h1{font-family:var(--disp);line-height:.86;letter-spacing:-.005em;overflow-wrap:anywhere}
h1 .cap{font-weight:800;font-stretch:68%;text-transform:uppercase}
h1 em{font-family:var(--serif);font-weight:400;color:var(--acc);letter-spacing:-.02em;font-size:1.1em;line-height:.7;padding-right:.05em}
h1.xl{font-size:clamp(78px,17vw,236px)}
h1.l{font-size:clamp(58px,11vw,164px)}
h1.m{font-size:clamp(44px,7.6vw,112px);line-height:.9}
h1.s{font-size:clamp(34px,5.2vw,76px);line-height:.95}
.hside{display:flex;flex-direction:column;gap:24px;padding-top:22px;border-top:1px solid var(--faint)}
.tagline{font-family:var(--serif);font-size:clamp(22px,2.2vw,28px);line-height:1.2;letter-spacing:-.01em;color:rgba(245,244,241,.86);overflow-wrap:anywhere}
.hero.has-photo .lamp,.hero.has-photo .razor,.hero.has-photo .pool{display:none}
.hphoto{position:absolute;inset:0;z-index:0;overflow:hidden}
.hphoto img{position:absolute;inset:-6% 0;width:100%;height:112%;object-fit:cover;filter:grayscale(1) contrast(1.15) brightness(.62);will-change:transform}
.hphoto:after{content:"";position:absolute;inset:0;background:radial-gradient(70% 60% at 50% 22%,rgba(10,10,10,0),rgba(10,10,10,.6) 60%,#0A0A0A 100%),linear-gradient(180deg,rgba(10,10,10,.55),rgba(10,10,10,0) 30%,rgba(10,10,10,.2) 55%,#0A0A0A 96%)}
.hero.has-photo .cone{z-index:1;opacity:.7}
.hero.has-photo .stage{min-height:clamp(220px,34vh,420px)}
/* ticker */
.band{position:relative;overflow:hidden;padding:30px 0;background:var(--bg)}
.band:before,.band:after{content:"";position:absolute;left:0;right:0;height:6px;background:repeating-linear-gradient(-45deg,var(--acc) 0 9px,#0A0A0A 9px 18px,#F5F4F1 18px 27px,#0A0A0A 27px 36px);opacity:.9}
.band:before{top:0}.band:after{bottom:0}
.track{display:flex;width:max-content;animation:mq 46s linear infinite}
.track>div{display:flex;align-items:center;gap:36px;padding-right:36px;font-weight:800;font-stretch:70%;text-transform:uppercase;font-size:clamp(30px,4.4vw,60px);line-height:1.1;white-space:nowrap}
.track .o{color:transparent;-webkit-text-stroke:1px rgba(245,244,241,.6)}
.track b{width:12px;height:12px;flex:none;background:var(--acc);transform:rotate(45deg)}
@keyframes mq{to{transform:translateX(-50%)}}
/* about */
.about{background:var(--paper);color:var(--ink);padding:120px 0}
.about .eyebrow{color:var(--ink-mute)}.about .eyebrow i{color:var(--acc-ink)}
.about .grid{display:grid;gap:44px}
@media(min-width:900px){.about{padding:180px 0}.about .grid{grid-template-columns:minmax(0,4fr) minmax(0,8fr);gap:48px}}
.seal{position:relative;width:170px;height:170px;margin-top:40px;color:var(--ink)}
.seal svg{width:100%;height:100%}
.seal .o1{fill:none;stroke:var(--ink-faint)}.seal .o2{fill:var(--ink)}
.seal text{font:700 12.5px var(--disp);letter-spacing:.2em;text-transform:uppercase;fill:var(--ink)}
.seal .spin{transform-origin:80px 80px;animation:spin 30s linear infinite}
.since{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--paper);text-align:center}
.since span{font-size:12px;letter-spacing:.2em;text-transform:uppercase;opacity:.7}
.since strong{font-weight:800;font-stretch:70%;font-size:30px;line-height:1;color:var(--acc)}
.since .comb{width:52px;height:52px;color:var(--acc)}
@media(max-width:899px){.seal{width:130px;height:130px;margin-top:28px}.since strong{font-size:24px}}
@keyframes spin{to{transform:rotate(360deg)}}
.lead{font-family:var(--serif);font-size:clamp(32px,4.4vw,64px);line-height:1.06;letter-spacing:-.02em;overflow-wrap:anywhere}
.lead.long{font-size:clamp(26px,3vw,42px);line-height:1.15}
.rest{margin-top:36px;max-width:58ch;font-size:17px;line-height:1.7;color:var(--ink-mute);overflow-wrap:anywhere}
@media(min-width:900px){.rest{margin-left:clamp(0px,8vw,140px)}}
/* services board */
.svc{padding:130px 0 150px}
.svc-head{display:flex;flex-direction:column;gap:24px;margin-bottom:56px}
.board{position:relative;max-width:1120px;margin:0 auto;padding:12px;border-radius:12px;background:linear-gradient(150deg,#2b2825,#121110 38%,#1c1a17 70%,#0c0b0a);box-shadow:0 60px 120px -40px rgba(0,0,0,.9),0 0 0 1px rgba(255,255,255,.05),inset 0 1px 0 rgba(255,255,255,.12)}
@media(min-width:768px){.board{padding:18px}}
.scr{position:absolute;width:8px;height:8px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,var(--acc) 40%,var(--acc-deep));box-shadow:0 1px 2px rgba(0,0,0,.8)}
.s1{left:6px;top:6px}.s2{right:6px;top:6px}.s3{left:6px;bottom:6px}.s4{right:6px;bottom:6px}
@media(min-width:768px){.s1{left:9px;top:9px}.s2{right:9px;top:9px}.s3{left:9px;bottom:9px}.s4{right:9px;bottom:9px}}
.board-in{border-radius:4px;padding:34px 18px 26px;background:repeating-linear-gradient(180deg,#121212 0 4px,#070707 4px 8px);box-shadow:inset 0 0 0 1px var(--acc-a),inset 0 0 60px rgba(0,0,0,.9)}
@media(min-width:768px){.board-in{padding:54px 60px 40px}}
.board-top{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;margin-bottom:34px;padding-bottom:26px;border-bottom:1px solid var(--faint)}
.board-top span{font-size:12px;font-weight:700;letter-spacing:.3em;text-transform:uppercase;color:var(--acc);max-width:100%;overflow-wrap:anywhere}
.board-top strong{font-weight:800;font-stretch:80%;text-transform:uppercase;font-size:clamp(40px,6vw,76px);line-height:1;letter-spacing:.18em;margin-right:-.18em;text-shadow:0 2px 0 rgba(0,0,0,.9),0 0 18px rgba(255,255,255,.08)}
.items{list-style:none;display:grid}
@media(min-width:960px){.items.two{grid-template-columns:1fr 1fr;column-gap:64px}}
.items li{display:flex;gap:16px;padding:18px 0;border-top:1px dashed rgba(245,244,241,.1);transition:transform .5s var(--ease)}
.items li:first-child{border-top:0}
@media(min-width:960px){.items.two li:nth-child(2){border-top:0}}
.items li:hover{transform:translateX(6px)}
.items li:hover h3,.items li:hover .price{color:var(--acc)}
.no{flex:none;width:26px;font-size:12px;font-weight:700;letter-spacing:.08em;color:var(--acc);padding-top:8px}
.it{flex:1;min-width:0}
.row{display:flex;align-items:baseline;gap:12px}
.row h3,.price{font-weight:700;font-stretch:78%;text-transform:uppercase;font-size:clamp(21px,2.4vw,30px);line-height:1.12;letter-spacing:.07em;text-shadow:0 2px 0 rgba(0,0,0,.9);transition:color .3s}
.row h3{min-width:0;overflow-wrap:anywhere}
.dots{flex:1;min-width:14px;height:4px;background:radial-gradient(circle,rgba(245,244,241,.38) 1.2px,transparent 1.6px) 0 50%/10px 4px repeat-x;transform:translateY(-4px)}
.price{flex:none;white-space:nowrap;max-width:46%;overflow:hidden;text-overflow:ellipsis;letter-spacing:.04em}
.it p{margin-top:4px;font-size:14px;line-height:1.55;color:rgba(245,244,241,.55);overflow-wrap:anywhere}
.board-foot{margin-top:30px;padding-top:22px;border-top:1px solid var(--faint);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 16px;text-align:center}
.board-foot span{font-size:12px;font-weight:600;letter-spacing:.24em;text-transform:uppercase;color:var(--mute)}
.board-foot a{font-weight:700;font-stretch:78%;font-size:22px;letter-spacing:.08em;min-height:40px;display:inline-flex;align-items:center;color:var(--acc)}
html.js .board.rv .items li{opacity:0;transform:translateY(-10px);transition:opacity .6s var(--ease) calc(var(--d) + .25s),transform .8s var(--ease) calc(var(--d) + .25s)}
html.js .board.rv.in .items li{opacity:1;transform:none}
html.js .board.rv.in .items li:hover{transform:translateX(6px);transition-delay:0s}
/* gallery */
.gallery{padding-bottom:140px}
.g{display:grid;gap:12px;grid-template-columns:1fr 1fr}
.g figure{overflow:hidden;border-radius:6px;aspect-ratio:4/5;background:var(--bg2)}
.g figure img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.08);transition:filter 1s var(--ease),transform 1.4s var(--ease)}
.g figure:hover img{filter:none;transform:scale(1.04)}
.g1{grid-template-columns:1fr}.g1 figure{aspect-ratio:16/9}
.g3 figure:first-child{grid-column:span 2;aspect-ratio:16/9}
@media(min-width:900px){.g{gap:18px;grid-template-columns:repeat(12,1fr)}.g figure{grid-column:span 4}.g2 figure:first-child{grid-column:span 7;aspect-ratio:auto}.g2 figure:last-child{grid-column:span 5;margin-top:90px}.g3 figure:first-child{grid-column:span 6;grid-row:span 2;aspect-ratio:auto}.g3 figure{grid-column:span 6;aspect-ratio:16/10}.g4 figure:nth-child(4n+1){grid-column:span 5}.g4 figure:nth-child(4n+2){grid-column:span 7;aspect-ratio:16/11}.g4 figure:nth-child(4n+3){grid-column:span 7;aspect-ratio:16/11}.g4 figure:nth-child(4n){grid-column:span 5;margin-top:-90px}.g1 figure{grid-column:span 12;aspect-ratio:21/9}}
/* reviews */
.rev{background:var(--paper);color:var(--ink);padding:120px 0 130px}
.rev .eyebrow{color:var(--ink-mute)}.rev .eyebrow i{color:var(--acc-ink)}
.rlist{display:grid;margin-top:48px;border-top:1px solid var(--ink)}
@media(min-width:900px){.rlist.r2{grid-template-columns:1fr 1fr}.rlist.r3{grid-template-columns:repeat(3,1fr)}.rlist.r2 .review+.review,.rlist.r3 .review:not(:nth-child(3n+1)){border-left:1px solid var(--ink-faint)}.rlist .review{padding-left:32px;padding-right:32px}.rlist .review:nth-child(3n+1){padding-left:0}}
.review{position:relative;padding:40px 0 40px;display:flex;flex-direction:column;gap:28px;border-bottom:1px solid var(--ink-faint);min-width:0}
.review .q{font-family:var(--serif);font-size:110px;line-height:.6;height:44px;color:var(--acc-ink)}
.review blockquote{font-family:var(--serif);font-size:clamp(25px,2.4vw,32px);line-height:1.18;letter-spacing:-.01em;overflow-wrap:anywhere}
.r1 .review{padding:56px 0;align-items:center;text-align:center;border-bottom:0}
.r1 blockquote{font-size:clamp(34px,5.4vw,76px);line-height:1.04;max-width:20ch}
.review figcaption{margin-top:auto;display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:12px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--ink-mute)}
.r1 .review figcaption{justify-content:center}
.stars{color:var(--acc-ink);letter-spacing:.14em;font-size:15px}
.stars s{text-decoration:none;color:var(--ink-faint)}
/* infos */
.infos{padding:140px 0 150px}
.infos-grid{display:grid;gap:56px}
@media(min-width:1000px){.infos-grid{grid-template-columns:minmax(0,6fr) minmax(0,6fr);gap:64px}.infos-grid.solo{grid-template-columns:1fr}}
.imain{display:flex;flex-direction:column;gap:24px;min-width:0}
.cis{display:grid;gap:0;margin-top:20px}
.ci{display:flex;flex-direction:column;gap:8px;padding:24px 0;border-top:1px solid var(--faint);min-width:0}
.ci h3,.hours h3{font-size:12px;font-weight:700;letter-spacing:.24em;text-transform:uppercase;color:var(--acc)}
.ci p{font-size:19px;line-height:1.45;overflow-wrap:anywhere}
.ci .big{font-weight:800;font-stretch:72%;font-size:clamp(34px,4vw,52px);line-height:1;letter-spacing:.01em;min-height:44px;display:flex;align-items:center;overflow-wrap:anywhere;transition:color .3s}
.ci .big:hover{color:var(--acc)}
.lnk{display:inline-flex;align-items:center;gap:6px;min-height:40px;font-size:15px;font-weight:600;color:var(--mute);align-self:flex-start;transition:color .3s;overflow-wrap:anywhere;max-width:100%}
.lnk:hover{color:var(--white)}
.lnk.mail{word-break:break-all;font-size:17px;color:var(--white)}
.iside{display:grid;gap:16px;align-content:start;min-width:0}
.hours{border-radius:22px;background:var(--card);box-shadow:inset 0 0 0 1px rgba(245,244,241,.09);padding:28px 26px}
.hours-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;color:var(--mute)}
dl{display:flex;flex-direction:column}
.hr{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 18px;padding:14px 0;border-top:1px solid var(--faint)}
.hr dt{font-size:13px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);padding-top:3px}
.hr dd{font-weight:700;font-stretch:80%;font-size:19px;letter-spacing:.02em;overflow-wrap:anywhere;text-align:right;margin-left:auto}
.hr dd.full{text-align:left;margin-left:0}
.mapart{position:relative;display:block;border-radius:22px;overflow:hidden;min-height:240px;background:#0E0E0D;box-shadow:inset 0 0 0 1px rgba(245,244,241,.09)}
.mapart svg{position:absolute;inset:0;width:100%;height:100%}
.mapart .blocks rect{fill:rgba(245,244,241,.045);stroke:rgba(245,244,241,.07)}
.mapart .avenue{stroke:rgba(245,244,241,.1);stroke-width:12;fill:none}
.mapart .pin{fill:var(--acc)}
.mapart .pulse{fill:var(--acc);opacity:.45;transform-origin:230px 90px;animation:pulse 2.8s var(--ease) infinite}
.mapart span{position:absolute;left:12px;right:12px;bottom:12px;padding:12px 16px;border-radius:14px;background:rgba(10,10,10,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-size:14px;font-weight:600;overflow-wrap:anywhere;box-shadow:inset 0 0 0 1px var(--faint)}
@keyframes pulse{0%{transform:scale(.7);opacity:.55}100%{transform:scale(3.4);opacity:0}}
/* end */
.end{overflow:hidden;padding:150px 0 0;text-align:center;border-top:1px solid var(--faint);background:radial-gradient(80% 60% at 50% 0%,#141412,#0A0A0A 70%)}
.cone.small{top:-40px;bottom:auto;height:110%;width:min(1100px,190vw)}
.cone.small>div{background:linear-gradient(180deg,rgba(255,246,226,.2),rgba(255,246,226,.04) 60%,rgba(255,246,226,0))}
.end-in{position:relative;display:flex;flex-direction:column;align-items:center;gap:26px}
.end h2{font-size:clamp(54px,10vw,150px)}
.end h2 em{color:var(--acc)}
.end-p{max-width:40ch;font-size:18px;color:var(--mute)}
.end .acts{justify-content:center;margin-top:6px}
.bigname{position:relative;margin-top:110px;padding:0 12px;font-weight:900;font-stretch:72%;text-transform:uppercase;font-size:var(--fm);line-height:.84;letter-spacing:-.01em;overflow-wrap:break-word;background:linear-gradient(180deg,rgba(245,244,241,.75),rgba(245,244,241,.04) 92%);-webkit-background-clip:text;background-clip:text;color:transparent;user-select:none;padding-bottom:.06em}
@media(min-width:700px){.bigname{font-size:var(--fd)}}
/* footer */
footer{border-top:1px solid var(--faint);padding:30px 0 36px;font-size:14px;color:var(--mute);position:relative;background:var(--bg)}
footer .wrap{display:flex;flex-wrap:wrap;gap:10px 28px;justify-content:space-between;align-items:center}
footer strong{font-size:13px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--white);overflow-wrap:anywhere;min-width:0}
footer .fl{display:flex;flex-wrap:wrap;gap:0 22px}
footer .fl>*{min-height:40px;display:inline-flex;align-items:center;overflow-wrap:anywhere}
footer .fl a:hover{color:var(--white)}
/* dock */
.dock{position:fixed;left:12px;right:12px;bottom:12px;z-index:55;display:flex;gap:8px;padding:6px;border-radius:999px;background:rgba(20,20,19,.9);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 0 0 1px var(--faint),0 20px 40px rgba(0,0,0,.6);transition:transform .6s var(--ease),opacity .6s}
.dk-tel{flex:none;width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px rgba(245,244,241,.25)}
.dk-tel svg{width:18px;height:18px;fill:var(--white)}
.dk-cta{flex:1;min-width:0;height:48px;border-radius:999px;background:var(--white);color:#0A0A0A;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;padding:0 18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.js .dock:not(.on){transform:translateY(140%);opacity:0;pointer-events:none}
@media(min-width:768px){.dock{display:none}}
@media(max-width:767px){body.has-dock{padding-bottom:76px}}
/* reveal */
html.js .rv{opacity:0;transform:translateY(30px);filter:blur(6px);transition:opacity 1.1s var(--ease) var(--d,0ms),transform 1.3s var(--ease) var(--d,0ms),filter 1.1s var(--ease) var(--d,0ms)}
html.js .rv.in{opacity:1;transform:none;filter:none}
html.js .board.rv{filter:none}
html.js .ld{opacity:0;transform:translateY(36px);transition:opacity 1.2s var(--ease),transform 1.4s var(--ease)}
html.js.ready .ld{opacity:1;transform:none}
html.js .ld.d1{transition-delay:.12s}html.js .ld.d2{transition-delay:.24s}html.js .ld.d3{transition-delay:.36s}
html.js .cone,html.js .pool,html.js .lamp{transition:opacity 1.6s var(--ease)}
html.js:not(.ready) .cone,html.js:not(.ready) .pool{opacity:0}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}html.js .rv,html.js .ld,html.js .board.rv .items li{opacity:1!important;transform:none!important;filter:none!important}html.js .razor .blade{transform:none!important}html{scroll-behavior:auto}.dust{display:none}}
`;

  const script = `(function(){var d=document,h=d.documentElement,w=window,rm=w.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;h.classList.add('js');
var top=d.getElementById('top'),dock=d.getElementById('dock'),hero=d.getElementById('hero'),tick=false;if(dock)d.body.classList.add('has-dock');
function frame(){tick=false;var y=w.pageYOffset||0,vh=w.innerHeight||800;if(top)top.classList.toggle('on',y>24);if(dock)dock.classList.toggle('on',!hero||y>hero.offsetHeight*.5);
if(rm||!hero)return;var p=Math.max(0,Math.min(1,y/(hero.offsetHeight||vh)));hero.style.setProperty('--close',(p*-34).toFixed(2));hero.style.setProperty('--py',(p*60).toFixed(1)+'px');hero.style.setProperty('--lit',(1-p*.7).toFixed(3));
var im=hero.querySelector('[data-par]');if(im)im.style.transform='translate3d(0,'+(y*.18).toFixed(1)+'px,0)';}
function onScroll(){if(!tick){tick=true;requestAnimationFrame(frame);}}
w.addEventListener('scroll',onScroll,{passive:true});w.addEventListener('resize',onScroll);
function start(){frame();requestAnimationFrame(function(){requestAnimationFrame(function(){h.classList.add('ready')})});
if(hero&&!rm&&w.matchMedia&&matchMedia('(pointer:fine)').matches){hero.addEventListener('pointermove',function(e){var x=e.clientX/(w.innerWidth||1)-.5;hero.style.setProperty('--sway',(x*-5).toFixed(2)+'deg');});hero.addEventListener('pointerleave',function(){hero.style.setProperty('--sway','0deg')});}
var els=[].slice.call(d.querySelectorAll('.rv'));
if(rm||!('IntersectionObserver' in w)){els.forEach(function(e){e.classList.add('in')});return;}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}})},{rootMargin:'0px 0px -8% 0px',threshold:.06});
els.forEach(function(e){io.observe(e)});}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
setTimeout(function(){h.classList.add('ready');[].forEach.call(d.querySelectorAll('.rv'),function(e){if(e.getBoundingClientRect().top<innerHeight)e.classList.add('in')})},2500);})();`;

  return `<!doctype html>
<html lang="fr"><head>${head({ data, fontsHref: FONTS })}<meta name="theme-color" content="#0A0A0A"><style>${css}</style><script>document.documentElement.classList.add('js')</script></head>
<body>
<header class="top" id="top"><div class="wrap"><a class="brand" href="#hero">${ICON.mark}<span>${esc(name)}</span></a>${nav ? `<nav aria-label="Navigation">${nav}</nav>` : ""}${tel ? `<a class="call" href="${tel}" aria-label="Appeler le ${esc(phone)}">${ICON.phone}<span class="t">${esc(phone)}</span></a>` : ""}${btn("tcta")}</div></header>
<main>
<section class="hero${hasPhoto ? " has-photo" : ""}" id="hero">${heroPhoto}<div class="wrap"><div class="hmeta ld"><span class="k">${metaL}</span>${metaR ? `<span>${metaR}</span>` : ""}</div><div class="stage" aria-hidden="true"><div class="cone"><div></div></div><div class="pool"></div><div class="dust">${dust}</div>${LAMP}${RAZOR}</div><div class="hbot"><h1 class="${size} ld d1">${h1}</h1>${tagline || ctaHref || tel ? `<div class="hside ld d2">${tagline ? `<p class="tagline">${esc(tagline)}</p>` : ""}${ctaHref || tel ? `<div class="acts">${btn()}${phoneBtn}</div>` : ""}</div>` : ""}</div></div></section>
<div class="band" aria-hidden="true"><div class="track"><div>${tk}</div><div>${tk}</div></div></div>
${aboutHtml}${svcHtml}${galleryHtml}${reviewsHtml}${infosHtml}${endHtml}
</main>
<footer><div class="wrap"><strong>${esc(name)}</strong><div class="fl">${address || city ? `<span>${esc([address, city].filter(Boolean).join(", "))}</span>` : ""}${tel ? `<a href="${tel}">${esc(phone)}</a>` : ""}${mail ? `<a href="${mail}">E-mail</a>` : ""}${social ? `<a href="${social}" target="_blank" rel="noopener">${socialLabel(data.social)}</a>` : ""}</div><span>© ${year}</span></div></footer>
${dock}
<script>${script}</script>
</body></html>`;
}

export default { id: "barber", name: "Lame", render };
