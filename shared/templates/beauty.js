// "Nacre": instituts de beauté, spas, tatoueurs. Pearl and nude tones, an
// arched window of mother-of-pearl, a line-drawn shell, airy serif type.
import { esc, safeUrl, safeColor, telHref, mailHref, mapsHref, lines, photosOf, alpha, head } from "./_util.js";

const FONTS = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=Jost:wght@300;400;500&display=swap";

const PEARL = [247, 242, 236];
const INK = [42, 33, 30];

const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexOf = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const tune = (base, target, ok) => { let c = base; for (let t = 0; !ok(lum(c)) && t < 1; ) { t = Math.min(1, t + 0.04); c = mix(base, target, t); } return c; };
// Pull a colour toward a calm, slightly greyed version of itself.
const calm = (c, k) => { const g = Math.round((c[0] + c[1] + c[2]) / 3); return mix(c, [g, g, g], k); };
const str = (v) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");

function socialLabel(url) {
  try {
    const h = new URL(String(url)).hostname;
    if (/instagram/.test(h)) return "Instagram";
    if (/facebook|fb\./.test(h)) return "Facebook";
    if (/tiktok/.test(h)) return "TikTok";
    if (/pinterest/.test(h)) return "Pinterest";
  } catch {}
  return "Nous suivre";
}

function hoursRows(list) {
  return list.map((l) => {
    const m = l.match(/^(.{2,40}?)\s*:\s+(.+)$/);
    const closed = /ferm/i.test(m ? m[2] : l);
    return m ? `<div class="hr${closed ? " off" : ""}"><dt>${esc(m[1])}</dt><dd>${esc(m[2])}</dd></div>` : `<div class="hr full${closed ? " off" : ""}"><dd>${esc(l)}</dd></div>`;
  }).join("");
}

const ICON = {
  phone: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 2.5 3 2.8c-.6.1-1 .6-.9 1.2.6 5 4.7 9.1 9.7 9.7.6.1 1.1-.3 1.2-.9l.3-2.2-2.9-1.3-1.2 1.2a7 7 0 0 1-3.6-3.6L6.8 5.6z"/></svg>`,
  arrow: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>`,
  out: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6.5 5H11v4.5"/></svg>`,
};

// A scallop shell in fine lines: hinge at the bottom, ribs fanning up to a
// scalloped edge. Drawn in on reveal.
function shellSvg() {
  const cx = 200, cy = 330, R = 168, n = 15;
  const a0 = Math.PI * 1.06, a1 = Math.PI * 1.94;
  const pts = Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (n - 1); return [cx + R * Math.cos(a), cy + R * Math.sin(a), a]; });
  const f = (v) => v.toFixed(1);
  const ribs = pts.map(([x, y]) => `M${cx} ${cy - 6}L${f(x)} ${f(y)}`).join("");
  let edge = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < n; i++) {
    const am = (pts[i - 1][2] + pts[i][2]) / 2;
    edge += `Q${f(cx + (R + 15) * Math.cos(am))} ${f(cy + (R + 15) * Math.sin(am))} ${f(pts[i][0])} ${f(pts[i][1])}`;
  }
  const arcs = [0.36, 0.6, 0.82].map((k) => { const r = R * k; const s = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], e = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)]; return `M${f(s[0])} ${f(s[1])}A${f(r)} ${f(r)} 0 0 1 ${f(e[0])} ${f(e[1])}`; }).join("");
  return `<svg class="shell" viewBox="0 0 400 400" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="d e" pathLength="1" d="${edge}"/><path class="d r" pathLength="1" d="${ribs}"/><path class="d a" pathLength="1" d="${arcs}"/><path class="d h" pathLength="1" d="M${cx - 44} ${cy + 22}L${cx - 30} ${cy - 2}H${cx + 30}L${cx + 44} ${cy + 22}Z"/></g></svg>`;
}

export function render(site) {
  const data = (site && typeof site.data === "object" && site.data) || {};
  const name = str(data.name) || "L'institut";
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

  // Palette: the accent is softened into the pearl, deepened for text.
  const acc = rgbOf(safeColor(data.accent, "#B98471"));
  const soft = calm(acc, 0.42);
  const deep = tune(mix(soft, INK, 0.2), INK, (l) => l <= 0.11);
  const tint = mix(PEARL, soft, 0.1);
  const blush = mix(PEARL, soft, 0.32);
  const nude = mix(PEARL, soft, 0.15);
  const hue = (c) => hexOf(mix(c, soft, 0.16));
  const n1 = hexOf(mix(PEARL, soft, 0.5)), n2 = hue([226, 214, 241]), n3 = hue([214, 236, 228]), n4 = hue([248, 224, 207]), n5 = hexOf(mix(PEARL, soft, 0.3));
  const night = mix(INK, deep, 0.35);

  const blob = [name, tagline, about, ...services.map((s) => `${s.title} ${s.text}`)].join(" ").toLowerCase();
  const kind = /tatou|tattoo|piercing|encre/.test(blob) ? "tattoo" : /\bspa\b|hammam|sauna|massage|balnéo|bien-être|bien être/.test(blob) && !/épilation|manucure|cils|sourcils/.test(blob) ? "spa" : /ongle|onglerie|manucure|nail/.test(blob) && !/visage|épilation/.test(blob) ? "nails" : "beauty";
  const label = { tattoo: "Salon de tatouage", spa: "Spa & bien-être", nails: "Onglerie", beauty: "Institut de beauté" }[kind];
  const placeWord = { tattoo: "L'atelier", spa: "Le spa", nails: "Le salon", beauty: "L'institut" }[kind];
  const menuTitle = kind === "tattoo" ? ["Les", "prestations"] : kind === "nails" ? ["La carte", "des poses"] : ["La carte", "des soins"];
  const endTitle = kind === "tattoo" ? ["Parlons de", "votre projet."] : kind === "spa" ? ["Offrez-vous", "une parenthèse."] : ["Un moment,", "rien que pour vous."];

  const hasInfo = Boolean(address || city || hours.length || tel || mail || social);
  const ctaLabel = str(data.cta) || (kind === "tattoo" ? "Parler de mon projet" : "Prendre rendez-vous");
  const ctaHref = tel || mail || (hasInfo ? "#infos" : "");
  const hasPrice = services.some((s) => s.price);
  const year = new Date().getFullYear();

  let n = 0;
  const num = () => String(++n).padStart(2, "0");

  const words = name.split(/\s+/).filter(Boolean);
  const longest = Math.max(...words.map((w) => w.length), 1);
  const size = name.length <= 14 && longest <= 10 ? "xl" : name.length <= 24 && longest <= 13 ? "l" : name.length <= 40 && longest <= 16 ? "m" : "s";
  const h1 = words.length < 2 ? `<em>${esc(name)}</em>` : `${esc(words.slice(0, -1).join(" "))} <em>${esc(words[words.length - 1])}</em>`;

  const btn = (cls = "") => (ctaHref ? `<a class="btn ${cls}" href="${ctaHref}"><span class="t">${esc(ctaLabel)}</span><span class="ar">${ICON.arrow}</span></a>` : "");
  const phoneLink = tel ? `<a class="tlink" href="${tel}">${ICON.phone}<span>${esc(phone)}</span></a>` : "";

  const hasPhoto = photos.length > 0;
  const ringWord = city && city.length <= 22 ? city : name.length <= 22 ? name : "";
  const ringBase = ringWord ? `${label} · ${ringWord} · ` : `${label} · `;
  const ring = ringBase.length < 30 ? ringBase + ringBase : ringBase;
  const badge = `<div class="badge" aria-hidden="true"><svg viewBox="0 0 160 160"><defs><path id="ncRing" d="M80 80m-60 0a60 60 0 1 1 120 0a60 60 0 1 1-120 0"/></defs><g class="spin"><text><textPath href="#ncRing" textLength="374" lengthAdjust="${ring.length > 32 ? "spacingAndGlyphs" : "spacing"}">${esc(ring)}</textPath></text></g><circle cx="80" cy="80" r="5" class="c"/></svg></div>`;
  const archInner = hasPhoto
    ? `<img src="${photos[0]}" alt="${esc(name)}" fetchpriority="high" decoding="async" onerror="var a=this.closest('.hart');if(a)a.classList.remove('photo');this.remove()">`
    : "";
  const heroArt = `<div class="hart ld d2${hasPhoto ? " photo" : ""}"><div class="arch"><div class="field" data-par="0.08"><div class="nacre"></div><div class="sheen"></div>${shellSvg()}<div class="pearl in-shell"></div>${archInner}</div></div><div class="pearl float" data-par="-0.05"></div>${badge}</div>`;

  const open1 = hours.find((l) => !/ferm/i.test(l)) || hours[0] || "";
  const facts = [
    open1 ? `<div><dt>Horaires</dt><dd>${esc(open1)}${hours.length > 1 ? `<a href="#infos" class="more">Tous les horaires</a>` : ""}</dd></div>` : "",
    address || city ? `<div><dt>Adresse</dt><dd>${esc([address, city].filter(Boolean).join(", "))}</dd></div>` : "",
  ].filter(Boolean).join("");

  const nav = [about ? `<a href="#maison">${esc(placeWord)}</a>` : "", services.length ? `<a href="#carte">${hasPrice ? "Tarifs" : "Prestations"}</a>` : "", reviews.length ? `<a href="#avis">Avis</a>` : "", hasInfo ? `<a href="#infos">Infos</a>` : ""].join("");

  const ticker = services.map((s) => s.title).filter((t) => t && t.length < 42);
  if (ticker.length < 3) ticker.push(...[label, city, tagline && tagline.length < 60 ? tagline : ""].filter(Boolean));
  const tk = ticker.map((t, i) => `<span${i % 2 ? ' class="o"' : ""}>${esc(t)}</span><b aria-hidden="true"></b>`).join("");
  const band = ticker.length >= 2 ? `<div class="band" aria-hidden="true"><div class="track"><div>${tk}${tk}</div><div>${tk}${tk}</div></div></div>` : "";

  let aboutHtml = "";
  if (about) {
    const m = about.match(/^(.{20,220}?[.!?…])\s+(.+)$/s);
    const lead = m ? m[1] : about;
    const rest = m ? m[2] : "";
    aboutHtml = `<section class="about" id="maison"><div class="ripples" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="wrap"><p class="eyebrow rv"><span>${num()}</span>${esc(placeWord)}</p><p class="lead rv${lead.length > 170 ? " long" : ""}">${esc(lead)}<span class="seed" aria-hidden="true"></span></p>${rest ? `<div class="rest rv"><span class="rule" aria-hidden="true"></span><p>${esc(rest)}</p></div>` : ""}</div></section>`;
  }

  const svcHtml = services.length
    ? `<section class="svc" id="carte"><div class="wrap sgrid"><div class="shead"><p class="eyebrow rv"><span>${num()}</span>${hasPrice ? "Tarifs" : "Prestations"}</p><h2 class="rv">${menuTitle[0]}<br><em>${menuTitle[1]}</em></h2>${tel ? `<p class="snote rv">Réservations au <a href="${tel}">${esc(phone)}</a></p>` : ""}${ctaHref && ctaHref !== tel ? `<div class="rv sbtn">${btn("ghost")}</div>` : ""}</div><ol class="menu${services.length >= 7 ? " two" : ""}">${services.map((s, i) => `<li class="rv" style="--d:${(i % 6) * 70}ms"><span class="no">${String(i + 1).padStart(2, "0")}</span><div class="it"><div class="row"><h3>${esc(s.title || s.text)}</h3>${s.price ? `<span class="ln" aria-hidden="true"></span><span class="pr">${esc(s.price)}</span>` : ""}</div>${s.title && s.text ? `<p>${esc(s.text)}</p>` : ""}</div></li>`).join("")}</ol></div></section>`
    : "";

  const gallery = photos.slice(1);
  const galleryHtml = gallery.length
    ? `<section class="gal" aria-label="Photos"><div class="wrap"><div class="g g${Math.min(gallery.length, 4)}">${gallery.map((p, i) => `<figure class="rv${i % 3 === 0 ? " archy" : ""}" style="--d:${(i % 4) * 90}ms"><img src="${p}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></figure>`).join("")}</div></div></section>`
    : "";

  const dots = (r) => (r ? `<span class="dots" role="img" aria-label="${r} sur 5">${Array.from({ length: 5 }, (_, i) => `<i${i < r ? ' class="on"' : ""}></i>`).join("")}</span>` : "");
  const reviewsHtml = reviews.length
    ? `<section class="rev" id="avis"><div class="wrap"><div class="rhead"><p class="eyebrow rv"><span>${num()}</span>Avis</p><h2 class="rv">Ce qu'on <em>en dit</em></h2></div><div class="rlist r${Math.min(reviews.length, 3)}">${reviews.map((r, i) => `<figure class="review rv" style="--d:${(i % 3) * 90}ms"><span class="q" aria-hidden="true">“</span><blockquote${r.text.length > 220 ? ' class="long"' : ""}>${esc(r.text)}</blockquote><figcaption>${dots(r.rating)}${r.author ? `<span class="who">${esc(r.author)}</span>` : ""}</figcaption></figure>`).join("")}</div></div></section>`
    : "";

  const contact = [
    address || city ? `<div class="ci"><h3>Adresse</h3><p>${address ? `${esc(address)}<br>` : ""}${esc(city)}</p>${map ? `<a class="lnk" href="${map}" target="_blank" rel="noopener">Itinéraire ${ICON.out}</a>` : ""}</div>` : "",
    tel ? `<div class="ci"><h3>Téléphone</h3><a class="big" href="${tel}">${esc(phone)}</a></div>` : "",
    mail ? `<div class="ci"><h3>E-mail</h3><a class="lnk mail" href="${mail}">${esc(email)}</a></div>` : "",
    social ? `<div class="ci"><h3>Réseaux</h3><a class="lnk" href="${social}" target="_blank" rel="noopener">${socialLabel(data.social)} ${ICON.out}</a></div>` : "",
  ].filter(Boolean).join("");
  const hoursHtml = hours.length ? `<div class="hours rv"><div class="htop"><h3>Horaires</h3><span class="pearl mini" aria-hidden="true"></span></div><dl>${hoursRows(hours)}</dl></div>` : "";
  const place = city || (address && address.length < 30 ? address : "");
  const infosHtml = hasInfo
    ? `<section class="infos" id="infos"><div class="wrap"><div class="ihead"><p class="eyebrow rv"><span>${num()}</span>Infos pratiques</p><h2 class="rv">Venir <em>${place ? `à ${esc(place)}` : "nous voir"}</em></h2></div><div class="igrid${hoursHtml && contact ? "" : " solo"}">${contact ? `<div class="contact rv"><div class="cis">${contact}</div></div>` : ""}${hoursHtml}</div></div></section>`
    : "";

  const endHtml = ctaHref
    ? `<section class="end"><div class="wrap"><div class="endbox"><div class="glow" aria-hidden="true"></div><div class="pearl big" aria-hidden="true" data-par="-0.04"></div><p class="eyebrow c rv">${esc(label)}${city ? ` · ${esc(city)}` : ""}</p><h2 class="rv">${endTitle[0]}<br><em>${endTitle[1]}</em></h2><div class="acts rv">${btn("light")}${ctaHref !== tel && tel ? `<a class="tlink light" href="${tel}">${ICON.phone}<span>${esc(phone)}</span></a>` : ""}</div></div></div></section>`
    : "";

  const dock = ctaHref ? `<div class="dock" id="dock">${tel && ctaHref !== tel ? `<a class="dk-tel" href="${tel}" aria-label="Appeler">${ICON.phone}</a>` : ""}<a class="dk-cta" href="${ctaHref}">${esc(ctaLabel)}</a></div>` : "";

  const css = `
:root{--pearl:${hexOf(PEARL)};--tint:${hexOf(tint)};--nude:${hexOf(nude)};--blush:${hexOf(blush)};--ink:${hexOf(INK)};--mute:rgba(42,33,30,.68);--faint:rgba(42,33,30,.12);--line:rgba(42,33,30,.18);--deep:${hexOf(deep)};--soft:${hexOf(soft)};--night:${hexOf(night)};--n1:${n1};--n2:${n2};--n3:${n3};--n4:${n4};--n5:${n5};--soft-a:${alpha(hexOf(soft), 0.35)};--soft-b:${alpha(hexOf(soft), 0.14)};--serif:"Cormorant Garamond","Cormorant",Garamond,"Times New Roman",Georgia,serif;--sans:"Jost","Avenir Next",Avenir,"Helvetica Neue",Arial,sans-serif;--ease:cubic-bezier(.22,1,.36,1);--g:20px}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{background:var(--pearl);color:var(--ink);font-family:var(--sans);font-size:16px;font-weight:400;line-height:1.65;-webkit-font-smoothing:antialiased;overflow-x:hidden}
body:after{content:"";position:fixed;inset:0;pointer-events:none;z-index:70;opacity:.05;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .2 0 0 0 0 .15 0 0 0 0 .1 0 0 0 .7 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
a{color:inherit;text-decoration:none}
img{display:block;max-width:100%}
svg{display:block}
h1,h2,h3{font-weight:400}
em{font-style:italic}
::selection{background:var(--soft-a)}
.wrap{width:100%;max-width:1320px;margin:0 auto;padding:0 var(--g)}
@media(min-width:700px){:root{--g:40px}}
@media(min-width:1100px){:root{--g:64px}}
.eyebrow{display:flex;align-items:center;gap:14px;font-size:12px;font-weight:500;letter-spacing:.24em;text-transform:uppercase;color:var(--mute)}
.eyebrow span{font-family:var(--serif);font-style:italic;font-size:18px;letter-spacing:0;text-transform:none;color:var(--deep)}
.eyebrow span:after{content:"";display:inline-block;width:34px;height:1px;background:var(--line);vertical-align:middle;margin-left:14px}
.eyebrow.c{justify-content:center}
h2{font-family:var(--serif);font-weight:300;font-size:clamp(40px,7vw,88px);line-height:.98;letter-spacing:-.02em}
h2 em{color:var(--deep);font-weight:300}
/* pearl */
.pearl{position:absolute;border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff 0,#fffdfb 9%,var(--n4) 34%,var(--n1) 62%,var(--soft) 100%);box-shadow:inset -10px -14px 26px rgba(42,33,30,.16),inset 8px 10px 18px rgba(255,255,255,.9),0 24px 50px -18px rgba(42,33,30,.35);overflow:hidden}
.pearl:before{content:"";position:absolute;inset:-20%;background:conic-gradient(from 0deg,transparent,var(--n2) 15%,transparent 30%,var(--n3) 48%,transparent 62%,var(--n4) 80%,transparent);mix-blend-mode:soft-light;opacity:.9;animation:spin 18s linear infinite}
.pearl:after{content:"";position:absolute;left:22%;top:16%;width:26%;height:18%;border-radius:50%;background:rgba(255,255,255,.9);filter:blur(4px);transform:rotate(-30deg)}
.pearl.mini{position:relative;display:inline-block;width:22px;height:22px;flex:none;box-shadow:inset -3px -4px 7px rgba(42,33,30,.16),0 6px 12px -6px rgba(42,33,30,.4)}
.pearl.mini:after{filter:blur(1px)}
@keyframes spin{to{transform:rotate(1turn)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
/* header */
.top{position:fixed;top:0;left:0;right:0;z-index:50;transition:background .6s var(--ease),box-shadow .6s var(--ease)}
.top .wrap{display:flex;align-items:center;gap:14px;height:68px}
.top.on{background:rgba(247,242,236,.82);backdrop-filter:blur(16px) saturate(140%);-webkit-backdrop-filter:blur(16px) saturate(140%);box-shadow:0 1px 0 var(--faint)}
.brand{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 auto;min-height:44px}
.brand .pearl{position:relative;width:18px;height:18px;flex:none;box-shadow:inset -3px -3px 6px rgba(42,33,30,.18),0 4px 10px -4px rgba(42,33,30,.4)}
.brand .pearl:after{filter:blur(1px)}
.brand b{font-family:var(--serif);font-weight:500;font-size:21px;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;line-height:1.2}
.top nav{display:none;gap:30px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}
.top nav a{min-height:44px;display:inline-flex;align-items:center;transition:color .3s}
.top nav a:hover{color:var(--ink)}
.tr{display:flex;align-items:center;gap:10px;flex:none}
.ticon{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px var(--line);transition:background .3s}
.ticon svg,.tlink svg,.dk-tel svg{width:15px;height:15px;fill:currentColor}
.ticon:hover{background:#fff}
.tnum{display:none;font-size:14px;letter-spacing:.04em;min-height:44px;align-items:center;gap:8px}
.tnum svg{width:14px;height:14px;fill:currentColor}
.top .btn{display:none}
@media(min-width:1000px){.top nav{display:flex}.top .wrap{height:80px}.brand{flex:0 1 auto;margin-right:auto}.brand b{font-size:23px;max-width:34vw}}
@media(min-width:760px){.top .btn{display:inline-flex}.tnum{display:inline-flex}.ticon{display:none}}
/* buttons */
.btn{display:inline-flex;align-items:center;gap:12px;min-height:52px;padding:0 10px 0 26px;border-radius:999px;background:var(--ink);color:var(--pearl);font-size:14px;font-weight:500;letter-spacing:.06em;max-width:100%;transition:background .4s var(--ease),transform .4s var(--ease),box-shadow .4s}
.btn .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.btn .ar{flex:none;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center;transition:transform .5s var(--ease)}
.btn .ar svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.btn:hover{background:var(--deep);box-shadow:0 18px 40px -18px var(--soft)}
.btn:hover .ar{transform:translateX(3px)}
.btn.ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
.btn.ghost .ar{background:var(--ink);color:var(--pearl)}
.btn.ghost:hover{background:#fff}
.btn.light{background:var(--pearl);color:var(--ink)}
.btn.light .ar{background:var(--ink);color:var(--pearl)}
.btn.light:hover{background:#fff}
.top .btn{min-height:44px;padding:0 6px 0 20px;font-size:13px}
.top .btn .ar{width:32px;height:32px}
.tlink{display:inline-flex;align-items:center;gap:10px;min-height:48px;font-size:15px;letter-spacing:.04em;border-bottom:1px solid transparent;transition:border-color .3s}
.tlink span{border-bottom:1px solid var(--line);padding-bottom:2px}
.tlink:hover span{border-color:var(--ink)}
.tlink.light span{border-color:rgba(255,255,255,.3)}
/* hero */
.hero{position:relative;padding:104px 0 64px;overflow:hidden;background:radial-gradient(90% 60% at 85% 20%,var(--tint),transparent 70%),var(--pearl)}
.hgrid{display:grid;gap:44px;align-items:center}
.meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;font-size:12px;font-weight:500;letter-spacing:.24em;text-transform:uppercase;color:var(--mute)}
.meta .sep{width:28px;height:1px;background:var(--line)}
.meta .pip{width:7px;height:7px;border-radius:50%;background:var(--soft);box-shadow:0 0 0 4px var(--soft-b)}
.hero h1{font-family:var(--serif);font-weight:300;line-height:.92;letter-spacing:-.03em;margin:22px 0 0;overflow-wrap:break-word;hyphens:auto;max-width:100%}
.hero h1 em{color:var(--deep);font-weight:300}
.hero h1.xl{font-size:clamp(56px,17vw,92px)}
.hero h1.l{font-size:clamp(48px,14.5vw,76px)}
.hero h1.m{font-size:clamp(40px,11vw,62px);line-height:.96}
.hero h1.s{font-size:clamp(32px,8.6vw,48px);line-height:1;letter-spacing:-.02em}
.tagline{margin-top:24px;font-size:17px;line-height:1.6;color:var(--mute);max-width:30em;overflow-wrap:break-word}
.acts{display:flex;flex-wrap:wrap;align-items:center;gap:14px 26px;margin-top:32px}
.hfacts{display:grid;gap:16px;margin-top:0;padding-top:24px;border-top:1px solid var(--faint);max-width:560px}
.hfacts div{display:grid;grid-template-columns:96px 1fr;gap:12px;font-size:14px;line-height:1.5}
.hfacts dt{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--mute);padding-top:2px}
.hfacts dd{overflow-wrap:anywhere}
.hfacts .more{display:inline-block;margin-left:10px;color:var(--deep);border-bottom:1px solid var(--soft-a);font-size:13px}
.hart{position:relative;width:min(100%,460px);margin:0 auto;padding:0 18px}
.arch{position:relative;aspect-ratio:4/5;border-radius:999px 999px 26px 26px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.7) inset,0 50px 90px -50px rgba(42,33,30,.45);isolation:isolate;background:var(--nude)}
.arch:after{content:"";position:absolute;inset:10px;border-radius:999px 999px 18px 18px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.55);pointer-events:none;z-index:4}
.field{position:absolute;inset:-6% 0;will-change:transform}
.nacre{position:absolute;inset:0;background:radial-gradient(60% 42% at 28% 14%,rgba(255,255,255,.8),transparent 70%),radial-gradient(60% 40% at 80% 70%,var(--n2),transparent 70%),conic-gradient(from 210deg at 55% 62%,var(--n1),var(--n2),var(--n3),var(--n4),var(--n5),var(--n2),var(--n1));filter:saturate(1.05)}
.sheen{position:absolute;inset:-30%;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.55) 47%,rgba(255,255,255,0) 56%);animation:sheen 11s var(--ease) infinite;mix-blend-mode:soft-light}
@keyframes sheen{0%{transform:translateX(-40%)}55%,100%{transform:translateX(40%)}}
.shell{position:absolute;left:6%;right:6%;bottom:6%;width:88%;height:auto;z-index:2}
.shell .d{stroke:rgba(255,255,255,.92);stroke-width:1.3;stroke-dasharray:1;stroke-dashoffset:0}
.shell .r,.shell .a{stroke:rgba(255,255,255,.7);stroke-width:1}
.shell .a{stroke-dasharray:.006 .012}
.shell .h{fill:rgba(255,255,255,.18)}
.pearl.in-shell{left:50%;bottom:10%;width:23%;aspect-ratio:1;translate:-50% 0;z-index:3;animation:bob 7s ease-in-out infinite}
.hart.photo .shell,.hart.photo .pearl.in-shell,.hart.photo .sheen{display:none}
.arch img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:3}
.pearl.float{width:64px;height:64px;left:0;bottom:12%;z-index:5;display:none;animation:bob 8s ease-in-out infinite}
.hart.photo .pearl.float{display:block}
.badge{position:absolute;top:2%;right:-2px;width:124px;height:124px;z-index:6;border-radius:50%;background:rgba(247,242,236,.78);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 0 0 1px rgba(255,255,255,.8) inset,0 18px 40px -24px rgba(42,33,30,.5)}
.badge svg{width:100%;height:100%}
.badge text{font-family:var(--sans);font-size:16px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;fill:var(--ink)}
.badge .spin{transform-origin:80px 80px;animation:spin 40s linear infinite}
.badge .c{fill:var(--soft)}
.scue{display:none}
@media(min-width:900px){
.hfacts{margin-top:42px}
.hero{min-height:100vh;min-height:100svh;display:flex;align-items:center;padding:128px 0 80px}
.hgrid{grid-template-columns:minmax(0,1.25fr) minmax(0,.9fr);grid-template-areas:"t a" "f a";column-gap:64px;row-gap:0}.htext{grid-area:t;align-self:end}.hfacts{grid-area:f;align-self:start}.hart{grid-area:a;align-self:center}
.hart{width:100%;max-width:500px;margin:0 0 0 auto}
.hero h1.xl{font-size:clamp(84px,9.4vw,150px)}
.hero h1.l{font-size:clamp(72px,8vw,124px)}
.hero h1.m{font-size:clamp(56px,5.6vw,88px)}
.hero h1.s{font-size:clamp(42px,4vw,62px)}
.tagline{font-size:19px}
.badge{width:150px;height:150px;right:-40px}
.scue{display:flex;position:absolute;left:50%;bottom:26px;translate:-50% 0;flex-direction:column;align-items:center;gap:10px;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--mute)}
.scue i{width:1px;height:42px;background:linear-gradient(var(--ink),transparent);opacity:.4;animation:cue 2.8s var(--ease) infinite;transform-origin:top}
}
@keyframes cue{0%{transform:scaleY(0)}50%{transform:scaleY(1)}100%{transform:scaleY(1);opacity:0}}
/* band */
.band{overflow:hidden;border-top:1px solid var(--faint);border-bottom:1px solid var(--faint);padding:20px 0;background:var(--tint)}
.track{display:flex;width:max-content;animation:mq 70s linear infinite}
.track>div{display:flex;align-items:center;flex:none}
.band span{font-family:var(--serif);font-size:clamp(26px,4vw,40px);font-weight:300;white-space:nowrap;padding:0 26px;line-height:1.2}
.band span.o{font-style:italic;color:var(--deep)}
.band b{width:9px;height:9px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 30%,#fff,var(--soft));box-shadow:0 0 0 4px var(--soft-b)}
@keyframes mq{to{transform:translateX(-50%)}}
/* about */
.about{position:relative;padding:110px 0 100px;overflow:hidden}
.ripples{position:absolute;right:-180px;top:40px;width:560px;height:560px;pointer-events:none;opacity:.8}
.ripples i{position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 1px var(--soft-a);animation:ripple 12s linear infinite;opacity:0}
.ripples i:nth-child(2){animation-delay:-3s}.ripples i:nth-child(3){animation-delay:-6s}.ripples i:nth-child(4){animation-delay:-9s}
@keyframes ripple{0%{transform:scale(.15);opacity:0}15%{opacity:1}100%{transform:scale(1);opacity:0}}
.about .wrap{position:relative}
.lead{font-family:var(--serif);font-weight:300;font-size:clamp(30px,6.4vw,64px);line-height:1.12;letter-spacing:-.015em;margin-top:34px;max-width:17em;overflow-wrap:break-word}
.lead.long{font-size:clamp(26px,4.8vw,50px)}
.seed{display:inline-block;width:.42em;height:.42em;border-radius:50%;margin-left:.25em;vertical-align:.08em;background:radial-gradient(circle at 34% 28%,#fff,var(--n4) 40%,var(--soft));box-shadow:0 6px 14px -6px rgba(42,33,30,.5)}
.rest{display:grid;gap:22px;margin-top:44px;max-width:640px}
.rest .rule{width:64px;height:1px;background:var(--ink);opacity:.35}
.rest p{font-size:17px;line-height:1.8;color:var(--mute);overflow-wrap:break-word;white-space:pre-line}
@media(min-width:900px){.about{padding:170px 0 150px}.rest{margin-left:34%;grid-template-columns:64px 1fr;gap:32px;align-items:start}.rest .rule{margin-top:14px}.ripples{right:-60px;top:80px;width:640px;height:640px}}
/* services */
.svc{padding:100px 0 110px;background:linear-gradient(var(--pearl),var(--tint))}
.sgrid{display:grid;gap:48px}
.shead h2{margin-top:26px}
.snote{margin-top:24px;font-size:15px;color:var(--mute)}
.snote a{color:var(--ink);border-bottom:1px solid var(--line);white-space:nowrap}
.sbtn{margin-top:28px}
.menu{list-style:none;display:grid;border-top:1px solid var(--line)}
.menu li{display:grid;grid-template-columns:42px minmax(0,1fr);gap:8px;padding:26px 0 26px;border-bottom:1px solid var(--line);position:relative;transition:background .5s var(--ease)}
.menu li:before{content:"";position:absolute;left:-14px;right:-14px;top:0;bottom:0;border-radius:18px;background:#fff;opacity:0;transition:opacity .5s var(--ease);z-index:-1}
.menu li:hover:before{opacity:.55}
.menu{position:relative;z-index:0}
.no{font-family:var(--serif);font-style:italic;font-size:18px;color:var(--deep);padding-top:5px}
.row{display:flex;align-items:baseline;gap:14px}
.row h3{font-family:var(--serif);font-size:clamp(24px,4.6vw,30px);font-weight:400;line-height:1.15;letter-spacing:-.01em;min-width:0;overflow-wrap:break-word}
.ln{flex:1;min-width:16px;height:1px;border-bottom:1px dotted var(--line);align-self:center;margin-top:8px}
.pr{flex:none;font-family:var(--serif);font-size:clamp(22px,4vw,28px);font-style:italic;color:var(--deep);white-space:nowrap;max-width:45%;overflow:hidden;text-overflow:ellipsis}
.it p{margin-top:6px;font-size:15px;line-height:1.6;color:var(--mute);max-width:36em;overflow-wrap:break-word}
@media(min-width:900px){.svc{padding:150px 0 160px}.sgrid{grid-template-columns:minmax(0,.8fr) minmax(0,1.4fr);gap:80px;align-items:start}.shead{position:sticky;top:120px}.menu li{grid-template-columns:64px minmax(0,1fr);padding:32px 0}}
@media(min-width:1200px){.menu.two{grid-template-columns:1fr 1fr;column-gap:56px;border-top:0}.menu.two li:nth-child(-n+2){border-top:1px solid var(--line)}}
/* gallery */
.gal{padding:0 0 110px;background:var(--tint)}
.g{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.g figure{position:relative;overflow:hidden;border-radius:22px;aspect-ratio:4/5;background:var(--nude)}
.g figure.archy{border-radius:999px 999px 22px 22px}
.g img{width:100%;height:100%;object-fit:cover;transition:transform 1.6s var(--ease)}
.g figure:hover img{transform:scale(1.04)}
.g.g1{grid-template-columns:1fr}.g.g1 figure{aspect-ratio:16/10}
.g.g3 figure:first-child{grid-column:1/-1;aspect-ratio:16/10;border-radius:22px}
@media(min-width:900px){.g{gap:20px}.g.g2{grid-template-columns:1fr 1fr}.g.g3{grid-template-columns:1.2fr 1fr 1fr;align-items:end}.g.g3 figure:first-child{grid-column:auto;aspect-ratio:4/5;border-radius:999px 999px 22px 22px}.g.g4{grid-template-columns:repeat(4,1fr)}.g.g4 figure:nth-child(even){margin-top:60px}}
/* reviews */
.rev{padding:110px 0;background:var(--nude);position:relative;overflow:hidden}
.rhead{display:grid;gap:24px;margin-bottom:50px}
.rlist{display:grid;gap:16px}
.review{position:relative;background:rgba(255,255,255,.55);border-radius:22px;padding:34px 28px 28px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.8),0 30px 60px -40px rgba(42,33,30,.35);display:flex;flex-direction:column;gap:24px;min-width:0}
.review .q{font-family:var(--serif);font-size:84px;line-height:.5;height:30px;color:var(--soft);font-style:italic}
.review blockquote{font-family:var(--serif);font-size:clamp(23px,4.6vw,28px);line-height:1.32;font-weight:400;flex:1;overflow-wrap:break-word}
.review blockquote.long{font-size:20px}
.review figcaption{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:var(--mute)}
.who{overflow-wrap:anywhere}
.dots{display:inline-flex;gap:5px}
.dots i{width:9px;height:9px;border-radius:50%;box-shadow:inset 0 0 0 1px var(--soft)}
.dots i.on{background:radial-gradient(circle at 35% 30%,#fff,var(--soft) 70%);box-shadow:none}
.rlist.r1 .review{max-width:900px;margin:0 auto;text-align:center;align-items:center;padding:56px 28px 44px;background:transparent;box-shadow:none}
.rlist.r1 .review blockquote{font-size:clamp(30px,5.6vw,56px);line-height:1.15;font-weight:300}
.rlist.r1 .review .q{font-size:120px;height:44px}
@media(min-width:760px){.rlist.r2{grid-template-columns:1fr 1fr}.rlist.r3{grid-template-columns:repeat(2,1fr)}}
@media(min-width:1100px){.rev{padding:150px 0}.rlist.r3{grid-template-columns:repeat(3,1fr)}.rlist{gap:22px}.review{padding:42px 36px 34px}.rhead{grid-template-columns:1fr auto;align-items:end}}
/* infos */
.infos{padding:110px 0}
.ihead{display:grid;gap:24px;margin-bottom:50px}
.ihead h2 em{overflow-wrap:break-word}
.igrid{display:grid;gap:16px}
.contact,.hours{background:#fff;border-radius:22px;box-shadow:inset 0 0 0 1px var(--faint),0 30px 60px -45px rgba(42,33,30,.4);padding:30px 26px;min-width:0}
.cis{display:grid;gap:28px}
.ci{display:grid;gap:8px;min-width:0}
.ci h3,.hours h3{font-size:12px;font-weight:500;letter-spacing:.24em;text-transform:uppercase;color:var(--mute)}
.ci p{font-family:var(--serif);font-size:25px;line-height:1.25;overflow-wrap:break-word}
.ci .big{font-family:var(--serif);font-size:clamp(28px,6vw,36px);line-height:1.15;min-height:44px;display:inline-flex;align-items:center;transition:color .3s}
.ci .big:hover{color:var(--deep)}
.lnk{display:inline-flex;align-items:center;gap:6px;min-height:40px;font-size:15px;width:fit-content;max-width:100%;border-bottom:1px solid var(--line);transition:border-color .3s}
.lnk:hover{border-color:var(--ink)}
.lnk svg{width:14px;height:14px;flex:none;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round}
.lnk.mail{overflow-wrap:anywhere;word-break:break-word;display:inline}
.htop{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.hours dl{display:grid}
.hr{display:flex;justify-content:space-between;align-items:baseline;gap:6px 18px;flex-wrap:wrap;padding:14px 0;border-bottom:1px solid var(--faint)}
.hr:last-child{border-bottom:0}
.hr dt{font-family:var(--serif);font-size:21px}
.hr dd{font-size:15px;color:var(--mute);text-align:right;overflow-wrap:anywhere}
.hr.full dd{text-align:left;color:var(--ink)}
.hr.off dd{font-style:italic;opacity:.75}
@media(min-width:900px){.infos{padding:150px 0}.ihead{grid-template-columns:1fr auto;align-items:end}.igrid{grid-template-columns:1.1fr 1fr;gap:22px}.igrid.solo{grid-template-columns:minmax(0,720px)}.contact,.hours{padding:44px 44px}.cis{grid-template-columns:1fr 1fr;gap:36px 30px}.igrid.solo .cis{grid-template-columns:1fr 1fr}}
/* end */
.end{padding:0 0 24px}
.endbox{position:relative;overflow:hidden;border-radius:30px;background:var(--night);color:var(--pearl);padding:96px 24px 84px;text-align:center;isolation:isolate}
.glow{position:absolute;inset:-30%;z-index:-1;background:radial-gradient(40% 40% at 50% 120%,var(--soft-a),transparent 70%),conic-gradient(from 180deg at 50% 110%,transparent,${alpha(n2, 0.28)},transparent 30%,${alpha(n3, 0.2)},transparent 60%,${alpha(n4, 0.3)},transparent);filter:blur(30px);animation:spin 60s linear infinite}
.endbox h2{margin-top:26px;font-size:clamp(42px,9vw,110px)}
.endbox h2 em{color:var(--n4)}
.endbox .eyebrow{color:rgba(247,242,236,.66)}
.endbox .acts{justify-content:center;margin-top:40px}
.pearl.big{position:relative;display:block;width:88px;height:88px;margin:0 auto 34px}
@media(min-width:900px){.end{padding:0 0 32px}.endbox{padding:150px 40px 130px}.pearl.big{width:120px;height:120px;margin-bottom:44px}}
/* footer */
footer{padding:36px 0 40px;font-size:14px;color:var(--mute)}
footer .wrap{display:flex;flex-wrap:wrap;gap:12px 28px;justify-content:space-between;align-items:center}
footer strong{font-family:var(--serif);font-weight:500;font-size:22px;color:var(--ink);overflow-wrap:anywhere;min-width:0;max-width:100%}
footer .fl{display:flex;flex-wrap:wrap;gap:0 22px}
footer .fl>*{min-height:40px;display:inline-flex;align-items:center;overflow-wrap:anywhere;min-width:0}
footer .fl a:hover{color:var(--ink)}
/* dock */
.dock{position:fixed;left:12px;right:12px;bottom:12px;z-index:55;display:flex;gap:8px;padding:6px;border-radius:999px;background:rgba(247,242,236,.88);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.9),0 20px 40px -16px rgba(42,33,30,.45);transition:transform .7s var(--ease),opacity .7s}
.dk-tel{flex:none;width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px var(--line)}
.dk-cta{flex:1;min-width:0;height:48px;border-radius:999px;background:var(--ink);color:var(--pearl);font-weight:500;font-size:15px;letter-spacing:.04em;display:flex;align-items:center;justify-content:center;padding:0 18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.js .dock:not(.on){transform:translateY(140%);opacity:0;pointer-events:none}
@media(min-width:760px){.dock{display:none}}
@media(max-width:759px){body.has-dock{padding-bottom:76px}}
/* motion */
html.js .rv{opacity:0;transform:translateY(28px);filter:blur(8px);transition:opacity 1.3s var(--ease) var(--d,0ms),transform 1.5s var(--ease) var(--d,0ms),filter 1.3s var(--ease) var(--d,0ms)}
html.js .rv.in{opacity:1;transform:none;filter:none}
html.js .ld{opacity:0;transform:translateY(30px);filter:blur(10px);transition:opacity 1.4s var(--ease),transform 1.6s var(--ease),filter 1.4s var(--ease)}
html.js.ready .ld{opacity:1;transform:none;filter:none}
html.js .ld.d1{transition-delay:.12s}html.js .ld.d2{transition-delay:.28s}html.js .ld.d3{transition-delay:.42s}html.js .ld.d4{transition-delay:.56s}
html.js .hart.ld{transform:translateY(40px) scale(.97)}
html.js.ready .hart.ld{transform:none}
html.js .shell .d{stroke-dashoffset:1;transition:stroke-dashoffset 3.2s var(--ease) .6s}
html.js .shell .a{stroke-dasharray:none;opacity:0;transition:opacity 2s var(--ease) 2s}
html.js.ready .shell .d{stroke-dashoffset:0}
html.js.ready .shell .a{opacity:.8}
html.js .shell .r{transition-delay:1s}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}html.js .rv,html.js .ld{opacity:1!important;transform:none!important;filter:none!important}html.js .shell .d{stroke-dashoffset:0!important}html.js .shell .a{opacity:.8!important}html{scroll-behavior:auto}.ripples{display:none}}
`;

  const script = `(function(){var d=document,h=d.documentElement,w=window,rm=w.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;h.classList.add('js');
var top=d.getElementById('top'),dock=d.getElementById('dock'),hero=d.getElementById('hero'),par=[].slice.call(d.querySelectorAll('[data-par]')),tick=false;if(dock)d.body.classList.add('has-dock');
function frame(){tick=false;var y=w.pageYOffset||0,vh=w.innerHeight||800;if(top)top.classList.toggle('on',y>20);if(dock)dock.classList.toggle('on',!hero||y>hero.offsetHeight*.45);
if(rm)return;par.forEach(function(el){var r=el.getBoundingClientRect(),k=parseFloat(el.getAttribute('data-par'))||0;if(r.bottom<-200||r.top>vh+200)return;var c=r.top+r.height/2-vh/2;el.style.transform='translate3d(0,'+(c*k).toFixed(1)+'px,0)';});}
function onScroll(){if(!tick){tick=true;requestAnimationFrame(frame);}}
w.addEventListener('scroll',onScroll,{passive:true});w.addEventListener('resize',onScroll);
function start(){frame();requestAnimationFrame(function(){requestAnimationFrame(function(){h.classList.add('ready')})});
var els=[].slice.call(d.querySelectorAll('.rv'));
if(rm||!('IntersectionObserver' in w)){els.forEach(function(e){e.classList.add('in')});return;}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}})},{rootMargin:'0px 0px -8% 0px',threshold:.06});
els.forEach(function(e){io.observe(e)});}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
setTimeout(function(){h.classList.add('ready');[].forEach.call(d.querySelectorAll('.rv'),function(e){if(e.getBoundingClientRect().top<innerHeight)e.classList.add('in')})},2500);})();`;

  return `<!doctype html>
<html lang="fr"><head>${head({ data, fontsHref: FONTS })}<meta name="theme-color" content="${hexOf(PEARL)}"><style>${css}</style><script>document.documentElement.classList.add('js')</script></head>
<body>
<header class="top" id="top"><div class="wrap"><a class="brand" href="#hero"><span class="pearl" aria-hidden="true"></span><b>${esc(name)}</b></a>${nav ? `<nav aria-label="Navigation">${nav}</nav>` : ""}<div class="tr">${tel ? `<a class="tnum" href="${tel}">${ICON.phone}<span>${esc(phone)}</span></a><a class="ticon" href="${tel}" aria-label="Appeler le ${esc(phone)}">${ICON.phone}</a>` : ""}${btn()}</div></div></header>
<main>
<section class="hero" id="hero"><div class="wrap hgrid"><div class="htext"><p class="meta ld"><span class="pip" aria-hidden="true"></span><span>${esc(label)}</span>${city ? `<span class="sep" aria-hidden="true"></span><span>${esc(city)}</span>` : ""}</p><h1 class="${size} ld d1">${h1}</h1>${tagline ? `<p class="tagline ld d2">${esc(tagline)}</p>` : ""}${ctaHref || tel ? `<div class="acts ld d3">${btn()}${ctaHref !== tel ? phoneLink : tel ? `<a class="tlink" href="${tel}"><span>${esc(phone)}</span></a>` : ""}</div>` : ""}</div>${heroArt}${facts ? `<dl class="hfacts ld d4">${facts}</dl>` : ""}</div>${about || services.length ? `<a class="scue" href="${about ? "#maison" : "#carte"}" aria-label="Découvrir"><span>Découvrir</span><i></i></a>` : ""}</section>
${band}${aboutHtml}${svcHtml}${galleryHtml}${reviewsHtml}${infosHtml}${endHtml}
</main>
<footer><div class="wrap"><strong>${esc(name)}</strong><div class="fl">${address || city ? `<span>${esc([address, city].filter(Boolean).join(", "))}</span>` : ""}${tel ? `<a href="${tel}">${esc(phone)}</a>` : ""}${mail ? `<a href="${mail}">E-mail</a>` : ""}${social ? `<a href="${social}" target="_blank" rel="noopener">${socialLabel(data.social)}</a>` : ""}</div><span>© ${year}</span></div></footer>
${dock}
<script>${script}</script>
</body></html>`;
}

export default { id: "beauty", name: "Nacre", render };
