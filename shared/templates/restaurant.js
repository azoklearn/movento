// "Braise": warm dark bistro for restaurants, fast food and caterers.
import { esc, safeUrl, safeColor, telHref, mailHref, mapsHref, lines, photosOf, alpha, head } from "./_util.js";

const FONTS = "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..600&family=Manrope:wght@400;500;600;700&display=swap";

const BG = [18, 13, 10];
const CREAM = [243, 233, 220];
const INK = [30, 21, 16];

const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexOf = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const tune = (base, target, ok) => { let c = base; for (let t = 0; !ok(lum(c)) && t < 1; ) { t = Math.min(1, t + 0.04); c = mix(base, target, t); } return hexOf(c); };

const KIND = {
  restaurant: { label: "Restaurant", menu: "La carte", cta: "Réserver une table", end: ["Une table", "vous attend."], endText: "Appelez-nous pour réserver, on s'occupe du reste." },
  fastfood: { label: "Restauration rapide", menu: "La carte", cta: "Commander", end: ["Une petite", "faim ?"], endText: "Un appel et on prépare votre commande." },
  caterer: { label: "Traiteur", menu: "Nos prestations", cta: "Demander un devis", end: ["Parlons de", "votre événement."], endText: "Repas de famille, mariage, séminaire : dites-nous tout." },
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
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

// The name with its last word in italic, sized by length.
function title(name) {
  const words = name.split(/\s+/).filter(Boolean);
  const size = name.length <= 12 ? "xl" : name.length <= 22 ? "l" : name.length <= 36 ? "m" : "s";
  if (words.length < 2) return { size, html: `<span>${esc(name)}</span>` };
  const last = words.pop();
  return { size, html: `<span>${esc(words.join(" "))}</span> <em>${esc(last)}</em>` };
}

function hoursRows(text) {
  return lines(text).map((l) => {
    const m = l.match(/^(.{2,40}?)\s*:\s+(.+)$/);
    return m ? `<div class="hr"><dt>${esc(m[1])}</dt><dd>${esc(m[2])}</dd></div>` : `<div class="hr"><dd class="full">${esc(l)}</dd></div>`;
  }).join("");
}

const EMBER = (sparks) => `<div class="ember" aria-hidden="true"><div class="sun"></div><div class="grate"></div><svg class="smoke" viewBox="0 0 200 240" fill="none"><path d="M70 230c-18-30 22-48 4-80s20-50 6-84" /><path d="M110 236c-16-34 24-52 8-88s18-44 4-90" /><path d="M146 232c-14-26 18-40 4-70s16-40 6-66" /></svg>${sparks}</div>`;

export function render(site) {
  const data = (site && typeof site.data === "object" && site.data) || {};
  const kind = KIND[site?.trade] || KIND.restaurant;
  const name = str(data.name) || "Notre maison";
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

  const acc = rgbOf(safeColor(data.accent, "#C2410C"));
  const light = tune(acc, CREAM, (l) => l >= 0.2);
  const ink = tune(acc, INK, (l) => l <= 0.12);
  const lr = lum(rgbOf(light));
  const onLight = 1.05 / (lr + 0.05) >= (lr + 0.05) / 0.06 ? "#FFF8EE" : "#160F0B";

  const hasInfo = Boolean(address || city || hours.length || tel || mail || social);
  const ctaLabel = str(data.cta) || kind.cta;
  const ctaHref = tel || mail || (hasInfo ? "#infos" : "");
  const t = title(name);
  const year = new Date().getFullYear();

  let n = 0;
  const num = () => String(++n).padStart(2, "0");

  const cta = (cls = "") => (ctaHref ? `<a class="btn ${cls}" href="${ctaHref}"><span>${esc(ctaLabel)}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a>` : "");
  const phoneBtn = tel ? `<a class="btn ghost" href="${tel}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 2.5 3 2.8c-.6.1-1 .6-.9 1.2.6 5 4.7 9.1 9.7 9.7.6.1 1.1-.3 1.2-.9l.3-2.2-2.9-1.3-1.2 1.2a7 7 0 0 1-3.6-3.6L6.8 5.6z"/></svg><span>${esc(phone)}</span></a>` : "";

  const sparks = Array.from({ length: 9 }, (_, i) => `<i style="left:${12 + ((i * 37) % 76)}%;animation-delay:${(i * 0.7).toFixed(1)}s;animation-duration:${(4.5 + (i % 4)).toFixed(1)}s"></i>`).join("");
  const ring1 = `${kind.label} · ${city && city.length < 22 ? city : kind.menu} · `;
  const ring = ring1.length < 24 ? ring1 + ring1 : ring1;
  const badge = `<svg class="badge" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="rg" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0"/></defs><text><textPath href="#rg" textLength="288" lengthAdjust="${ring.length > 40 ? "spacingAndGlyphs" : "spacing"}">${esc(ring)}</textPath></text><path class="flame" d="M60 40c6 8 12 13 12 22a12 12 0 0 1-24 0c0-5 3-8 5-11 1 4 3 6 5 6-2-6-1-11 2-17z"/></svg>`;

  const art = photos[0]
    ? `<div class="arch has-photo">${EMBER(sparks)}<img src="${photos[0]}" alt="${esc(name)}" fetchpriority="high" decoding="async" data-par="-0.06" onerror="this.remove()"></div>`
    : `<div class="arch">${EMBER(sparks)}</div>`;

  const metaBits = [address || city ? `<div><span class="k">Adresse</span><span>${esc([address, city].filter(Boolean).join(", "))}</span></div>` : "", hours[0] ? `<div><span class="k">Horaires</span><span>${esc(hours[0])}</span></div>` : ""].join("");

  const marquee = [...services.map((s) => s.title).filter(Boolean), tagline && tagline.length < 60 ? tagline : "", city].filter(Boolean);
  if (marquee.length < 3) marquee.unshift(kind.label, kind.menu);
  const mq = marquee.map((m, i) => `<span class="${i % 2 ? "o" : ""}">${esc(m)}</span><b aria-hidden="true">✦</b>`).join("");

  const nav = [about ? `<a href="#maison">La maison</a>` : "", services.length ? `<a href="#carte">${esc(kind.menu)}</a>` : "", reviews.length ? `<a href="#avis">Avis</a>` : "", hasInfo ? `<a href="#infos">Infos</a>` : ""].join("");

  // About: a lead sentence in serif, the rest in sans.
  let aboutHtml = "";
  if (about) {
    const m = about.match(/^(.{20,220}?[.!?…])\s+(.+)$/s);
    const lead = m ? m[1] : about;
    const rest = m ? m[2] : "";
    aboutHtml = `<section class="about wrap" id="maison"><div class="side rv"><p class="eyebrow"><i>${num()}</i>La maison</p><svg class="cloche" viewBox="0 0 120 90" aria-hidden="true"><path d="M14 72h92M20 72c0-24 18-42 40-42s40 18 40 42M60 30v-8m-6 0h12"/><path class="steam" d="M42 14c-4-5 4-8 0-13M60 12c-4-5 4-8 0-12M78 14c-4-5 4-8 0-13"/></svg></div><div class="body"><p class="lead rv ${lead.length > 260 ? "long" : ""}">${esc(lead)}</p>${rest ? `<p class="rest rv">${esc(rest)}</p>` : ""}</div></section>`;
  }

  const menuHtml = services.length
    ? `<section class="menu wrap" id="carte"><div class="menu-head rv"><p class="eyebrow"><i>${num()}</i>${esc(kind.menu)}</p><h2>${kind === KIND.caterer ? "Ce que nous<br><em>préparons.</em>" : "Ce qu'on sert<br><em>en ce moment.</em>"}</h2></div><div class="paper rv"><div class="paper-in"><div class="paper-top"><span>${esc(name)}</span><svg viewBox="0 0 80 12" aria-hidden="true"><path d="M0 6h30M50 6h30M40 1l5 5-5 5-5-5z"/></svg><strong>${esc(kind.menu)}</strong></div><ol class="items">${services.map((s, i) => `<li class="rv" style="--d:${i * 70}ms"><span class="no">${ROMAN[i]}</span><div class="it"><div class="row"><h3>${esc(s.title || s.text)}</h3>${s.price ? `<span class="dots" aria-hidden="true"></span><span class="price">${esc(s.price)}</span>` : ""}</div>${s.title && s.text ? `<p>${esc(s.text)}</p>` : ""}</div></li>`).join("")}</ol>${services.some((s) => /€/.test(s.price)) ? `<p class="paper-foot">Prix nets, service compris</p>` : ""}</div></div></section>`
    : "";

  const gallery = photos.slice(1);
  const galleryHtml = gallery.length
    ? `<section class="gallery wrap" aria-label="Photos"><div class="g g${Math.min(gallery.length, 4)}">${gallery.map((p, i) => `<figure class="rv" style="--d:${i * 80}ms"><img src="${p}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></figure>`).join("")}</div></section>`
    : "";

  const stars = (r) => (r ? `<span class="stars" aria-label="${r} sur 5">${"★".repeat(r)}<s>${"★".repeat(5 - r)}</s></span>` : "");
  const reviewsHtml = reviews.length
    ? `<section class="reviews wrap" id="avis"><p class="eyebrow rv"><i>${num()}</i>Ils en parlent</p><div class="rlist r${Math.min(reviews.length, 3)}">${reviews.map((r, i) => `<figure class="review rv" style="--d:${i * 90}ms"><span class="q" aria-hidden="true">“</span><blockquote>${esc(r.text)}</blockquote><figcaption>${stars(r.rating)}${r.author ? `<span>${esc(r.author)}</span>` : ""}</figcaption></figure>`).join("")}</div></section>`
    : "";

  const infoBlocks = [
    address || city ? `<div class="blk rv"><h3>Adresse</h3><p>${address ? `${esc(address)}<br>` : ""}${esc(city)}</p>${map ? `<a class="lnk" href="${map}" target="_blank" rel="noopener">Ouvrir le plan <span aria-hidden="true">↗</span></a>` : ""}</div>` : "",
    hours.length ? `<div class="blk rv" style="--d:80ms"><h3>Horaires</h3><dl>${hoursRows(data.hours)}</dl></div>` : "",
    tel || mail || social ? `<div class="blk rv" style="--d:160ms"><h3>Contact</h3>${tel ? `<a class="big" href="${tel}">${esc(phone)}</a>` : ""}${mail ? `<a class="lnk mail" href="${mail}">${esc(email)}</a>` : ""}${social ? `<a class="lnk" href="${social}" target="_blank" rel="noopener">${socialLabel(data.social)} <span aria-hidden="true">↗</span></a>` : ""}</div>` : "",
  ].filter(Boolean);
  const mapArt = address || city
    ? `<a class="mapart rv" ${map ? `href="${map}" target="_blank" rel="noopener"` : ""} aria-label="Plan"><svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="river" d="M-10 200C80 170 120 230 210 196s150-60 210-40"/><g class="streets"><path d="M0 60h400M0 128h400M60 0v260M150 0l40 260M260 0v260M330 0l-30 260M0 20l400 90M0 240 400 150"/></g><g class="blocks"><rect x="70" y="72" width="70" height="46" rx="4"/><rect x="200" y="70" width="52" height="50" rx="4"/><rect x="272" y="16" width="48" height="36" rx="4"/><rect x="74" y="140" width="62" height="34" rx="4"/></g><circle class="pulse" cx="206" cy="132" r="12"/><path class="pin" d="M206 102c-12 0-21 9-21 20 0 15 21 32 21 32s21-17 21-32c0-11-9-20-21-20z"/><circle cx="206" cy="122" r="7" fill="#120D0A"/></svg><span>${esc(address || city)}</span></a>`
    : "";
  const infosHtml = hasInfo
    ? `<section class="infos wrap" id="infos"><div class="infos-head rv"><p class="eyebrow"><i>${num()}</i>Infos pratiques</p><h2>Venir<br><em>nous voir.</em></h2></div><div class="infos-grid${mapArt ? "" : " nomap"}">${mapArt}<div class="blks b${infoBlocks.length}">${infoBlocks.join("")}</div></div></section>`
    : "";

  const endHtml = `<section class="end"><div class="end-glow" aria-hidden="true"></div><div class="wrap end-in"><h2 class="rv">${kind.end[0]}<br><em>${kind.end[1]}</em></h2>${tel ? `<p class="rv">${esc(kind.endText)}</p>` : ""}<div class="acts rv">${cta()}${tel && ctaHref !== tel ? phoneBtn : tel ? `<a class="tel" href="${tel}">${esc(phone)}</a>` : ""}</div></div></section>`;

  const dock = ctaHref ? `<div class="dock" id="dock">${tel && ctaHref !== tel ? `<a class="dk-tel" href="${tel}" aria-label="Appeler"><svg viewBox="0 0 16 16"><path d="M5.2 2.5 3 2.8c-.6.1-1 .6-.9 1.2.6 5 4.7 9.1 9.7 9.7.6.1 1.1-.3 1.2-.9l.3-2.2-2.9-1.3-1.2 1.2a7 7 0 0 1-3.6-3.6L6.8 5.6z"/></svg></a>` : ""}<a class="dk-cta" href="${ctaHref}">${esc(ctaLabel)}</a></div>` : "";

  const css = `
:root{--bg:#120D0A;--bg2:#1A130F;--cream:#F3E9DC;--mute:rgba(243,233,220,.62);--faint:rgba(243,233,220,.14);--paper:#F1E6D4;--ink:#1E1510;--acc:${light};--acc-ink:${ink};--on-acc:${onLight};--glow:${alpha(light, 0.42)};--glow2:${alpha(light, 0.14)};--serif:"Fraunces",Georgia,"Times New Roman",serif;--sans:"Manrope",system-ui,-apple-system,"Segoe UI",sans-serif;--ease:cubic-bezier(.16,1,.3,1)}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{background:var(--bg);color:var(--cream);font-family:var(--sans);font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased;overflow-x:hidden}
body:after{content:"";position:fixed;inset:0;pointer-events:none;z-index:60;opacity:.09;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
a{color:inherit;text-decoration:none}
img{display:block;max-width:100%}
svg{display:block}
em{font-style:italic}
h1,h2,h3{font-weight:400;overflow-wrap:anywhere;hyphens:auto}
.wrap{width:100%;max-width:1320px;margin:0 auto;padding:0 20px}
@media(min-width:768px){.wrap{padding:0 48px}}
.eyebrow{display:flex;align-items:center;gap:14px;font-size:12px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--mute)}
.eyebrow i{font-style:normal;font-family:var(--serif);font-size:15px;letter-spacing:0;color:var(--acc);display:flex;align-items:center;gap:14px}
.eyebrow i:after{content:"";width:28px;height:1px;background:var(--faint)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 26px;border-radius:999px;background:var(--acc);color:var(--on-acc);font-weight:700;font-size:15px;letter-spacing:.01em;transition:transform .5s var(--ease),box-shadow .5s var(--ease);box-shadow:0 10px 40px -12px var(--glow);max-width:100%}
.btn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.btn svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;transition:transform .5s var(--ease)}
.btn:hover{transform:translateY(-2px);box-shadow:0 18px 50px -12px var(--glow)}
.btn:hover svg{transform:translateX(3px)}
.btn.ghost{background:transparent;color:var(--cream);box-shadow:inset 0 0 0 1px rgba(243,233,220,.28)}
.btn.ghost svg{fill:currentColor;stroke:none}
.btn.ghost:hover{box-shadow:inset 0 0 0 1px var(--cream)}
/* header */
.top{position:fixed;top:0;left:0;right:0;z-index:50;transition:background .5s,box-shadow .5s}
.top.on{background:rgba(18,13,10,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 1px 0 var(--faint)}
.top .wrap{display:flex;align-items:center;gap:20px;height:68px}
.brand{font-family:var(--serif);font-size:21px;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
.top nav{display:none;gap:30px;font-size:14px;color:var(--mute)}
.top nav a{transition:color .3s}.top nav a:hover{color:var(--cream)}
.top .btn{min-height:42px;padding:0 18px;font-size:14px;box-shadow:none}
.top .btn svg{display:none}
.top .call{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(243,233,220,.28);flex:none}
.top .call svg{width:16px;height:16px;fill:var(--cream)}
.top .tcta{display:none}
@media(min-width:1024px){.top nav{display:flex}}
@media(min-width:560px){.top .tcta{display:inline-flex}}
/* hero */
.hero{position:relative;min-height:100svh;padding:110px 0 56px;display:flex;align-items:center;overflow:hidden}
.hero:before{content:"";position:absolute;width:900px;height:900px;right:-300px;top:-200px;background:radial-gradient(closest-side,var(--glow2),transparent);pointer-events:none}
.hero .wrap{display:grid;gap:44px;position:relative}
@media(min-width:960px){.hero .wrap{grid-template-columns:minmax(0,1.25fr) minmax(0,.85fr);align-items:center;gap:64px}}
.kicker{display:flex;align-items:center;gap:10px;font-size:12px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--mute);margin-bottom:26px;flex-wrap:wrap}
.kicker:before{content:"";width:8px;height:8px;border-radius:50%;background:var(--acc);box-shadow:0 0 0 5px var(--glow2),0 0 18px var(--glow)}
h1{font-family:var(--serif);hyphens:manual;overflow-wrap:break-word;line-height:.94;letter-spacing:-.035em;font-variation-settings:"opsz" 144}
h1 em{color:var(--acc);font-weight:300}
h1.xl{font-size:clamp(64px,16vw,168px)}
h1.l{font-size:clamp(52px,11vw,128px)}
h1.m{font-size:clamp(42px,8.4vw,96px)}
h1.s{font-size:clamp(34px,6.4vw,72px);line-height:1}
.tagline{margin-top:28px;max-width:34ch;font-size:clamp(17px,2vw,21px);line-height:1.5;color:var(--mute)}
.acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:36px}
.meta{display:grid;gap:18px;margin-top:48px;padding-top:24px;border-top:1px solid var(--faint);max-width:560px}
@media(min-width:560px){.meta{grid-template-columns:1fr 1fr}}
.meta div{display:flex;flex-direction:column;gap:4px;font-size:14px;line-height:1.5;min-width:0;overflow-wrap:anywhere}
.meta .k{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--acc);font-weight:600}
.arch-wrap{position:relative;width:100%;max-width:500px;justify-self:center}
@media(min-width:960px){.arch-wrap{justify-self:end}}
.arch{position:relative;aspect-ratio:4/5;border-radius:999px 999px 26px 26px;overflow:hidden;background:linear-gradient(180deg,#1E1612,#120D0A 70%);box-shadow:inset 0 0 0 1px rgba(243,233,220,.12)}
.arch:after{content:"";position:absolute;inset:10px;border-radius:999px 999px 18px 18px;box-shadow:inset 0 0 0 1px rgba(243,233,220,.14);pointer-events:none;z-index:3}
.arch img{position:absolute;inset:-8% 0;width:100%;height:116%;object-fit:cover;z-index:2;will-change:transform}
.has-photo:before{content:"";position:absolute;inset:0;z-index:3;background:linear-gradient(180deg,transparent 55%,rgba(18,13,10,.55));pointer-events:none}
.ember{position:absolute;inset:0}
.sun{position:absolute;left:50%;top:58%;width:78%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle at 50% 40%,#FFE7C2 0,var(--acc) 34%,${alpha(light, 0.5)} 58%,transparent 72%);filter:saturate(1.1);animation:breathe 7s ease-in-out infinite}
.grate{position:absolute;left:10px;right:10px;top:62%;bottom:0;background:repeating-linear-gradient(180deg,#120D0A 0 9px,transparent 9px 20px);-webkit-mask:linear-gradient(180deg,#000,rgba(0,0,0,.6));mask:linear-gradient(180deg,#000,rgba(0,0,0,.6))}
.grate:before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:rgba(243,233,220,.5)}
.smoke{position:absolute;left:50%;top:6%;width:56%;transform:translateX(-50%);stroke:rgba(243,233,220,.35);stroke-width:1.4;stroke-linecap:round}
.smoke path{stroke-dasharray:260;stroke-dashoffset:260;animation:draw 6s var(--ease) infinite}
.smoke path:nth-child(2){animation-delay:1.2s}.smoke path:nth-child(3){animation-delay:2.4s}
.ember i{position:absolute;bottom:30%;width:4px;height:4px;border-radius:50%;background:#FFE1B0;box-shadow:0 0 10px 2px var(--glow);opacity:0;animation:rise 5s linear infinite}
.badge{position:absolute;width:132px;height:132px;left:-22px;bottom:12%;z-index:4;fill:var(--cream);font:600 12.5px var(--sans);letter-spacing:.16em;text-transform:uppercase;background:var(--bg);border-radius:50%;box-shadow:0 0 0 1px var(--faint),0 20px 40px rgba(0,0,0,.4);padding:6px}
.badge text{animation:spin 26s linear infinite;transform-origin:60px 60px}
.badge .flame{fill:var(--acc)}
@media(max-width:560px){.arch{aspect-ratio:1/1.08}.badge{width:116px;height:116px;left:-6px}}
@keyframes breathe{50%{transform:translate(-50%,-52%) scale(1.04)}}
@keyframes draw{40%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:-260;opacity:0}}
@keyframes rise{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-260px) translateX(20px);opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
/* marquee */
.band{border-block:1px solid var(--faint);overflow:hidden;padding:22px 0;background:var(--bg2)}
.track{display:flex;width:max-content;animation:mq 38s linear infinite}
.track>div{display:flex;align-items:center;gap:34px;padding-right:34px;font-family:var(--serif);font-style:italic;font-weight:300;font-size:clamp(28px,4.4vw,54px);line-height:1.1;white-space:nowrap;letter-spacing:-.02em}
.track .o{color:transparent;-webkit-text-stroke:1px rgba(243,233,220,.55)}
.track b{font-style:normal;font-size:.5em;color:var(--acc)}
@keyframes mq{to{transform:translateX(-50%)}}
/* about */
section{position:relative}
.about{display:grid;gap:36px;padding-top:120px;padding-bottom:120px}
@media(min-width:900px){.about{grid-template-columns:minmax(0,4fr) minmax(0,8fr);gap:48px;padding-top:170px;padding-bottom:170px}}
.cloche{width:120px;margin-top:40px;fill:none;stroke:var(--acc);stroke-width:1.4;stroke-linecap:round;opacity:.9}
.cloche .steam{stroke:rgba(243,233,220,.4)}
@media(max-width:899px){.cloche{display:none}}
.lead{font-family:var(--serif);font-weight:300;font-size:clamp(28px,4.2vw,54px);line-height:1.12;letter-spacing:-.025em;overflow-wrap:anywhere}
.lead.long{font-size:clamp(22px,2.8vw,34px);line-height:1.3}
.lead:first-letter{color:var(--acc);font-style:italic}
.rest{margin-top:34px;max-width:56ch;font-size:17px;color:var(--mute);overflow-wrap:anywhere}
@media(min-width:900px){.rest{padding-left:clamp(0px,4vw,64px)}}
/* menu */
.menu{padding-bottom:140px}
.menu-head{display:flex;flex-direction:column;gap:22px;margin-bottom:48px}
h2{font-family:var(--serif);font-size:clamp(42px,7vw,92px);line-height:.98;letter-spacing:-.035em;font-variation-settings:"opsz" 144}
h2 em{color:rgba(243,233,220,.42);font-weight:300}
.paper{background:var(--paper);color:var(--ink);border-radius:6px;padding:12px;box-shadow:0 40px 80px -30px rgba(0,0,0,.7),0 0 0 1px rgba(0,0,0,.3);position:relative;max-width:1060px;margin-left:auto;background-image:radial-gradient(rgba(30,21,16,.05) 1px,transparent 1px);background-size:5px 5px}
.paper-in{border:1px solid rgba(30,21,16,.4);outline:1px solid rgba(30,21,16,.18);outline-offset:-6px;border-radius:2px;padding:34px 20px 30px}
@media(min-width:768px){.paper{padding:16px}.paper-in{padding:58px 64px 46px}}
.paper-top{display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;margin-bottom:34px}
.paper-top span{font-size:12px;letter-spacing:.24em;text-transform:uppercase;font-weight:700;color:var(--acc-ink);max-width:100%;overflow-wrap:anywhere}
.paper-top svg{width:80px;fill:none;stroke:var(--ink);stroke-width:1}
.paper-top strong{font-family:var(--serif);font-weight:400;font-style:italic;font-size:clamp(34px,5vw,54px);line-height:1;letter-spacing:-.02em}
.items{list-style:none;display:grid;gap:0}
@media(min-width:900px){.items{grid-template-columns:1fr 1fr;column-gap:64px}}
.items li{display:flex;gap:16px;padding:20px 0;border-top:1px solid rgba(30,21,16,.14)}
.no{flex:none;width:30px;font-family:var(--serif);font-style:italic;font-size:15px;color:var(--acc-ink);padding-top:6px}
.it{flex:1;min-width:0}
.row{display:flex;align-items:baseline;gap:10px}
.row h3{font-family:var(--serif);font-size:clamp(21px,2.4vw,27px);line-height:1.15;letter-spacing:-.015em;min-width:0}
.dots{flex:1;min-width:16px;border-bottom:1.5px dotted rgba(30,21,16,.38);transform:translateY(-5px)}
.price{flex:none;font-family:var(--serif);font-style:italic;font-size:clamp(19px,2vw,23px);color:var(--acc-ink);white-space:nowrap;max-width:45%;overflow:hidden;text-overflow:ellipsis}
.it p{margin-top:6px;font-size:15px;line-height:1.55;color:rgba(30,21,16,.68);overflow-wrap:anywhere}
.paper-foot{margin-top:26px;text-align:center;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:rgba(30,21,16,.55)}
/* gallery */
.gallery{padding-bottom:140px}
.g{display:grid;gap:12px;grid-template-columns:1fr 1fr}
.g figure{overflow:hidden;border-radius:18px;aspect-ratio:4/5;background:var(--bg2)}
.g figure img{width:100%;height:100%;object-fit:cover;transition:transform 1.4s var(--ease)}
.g figure:hover img{transform:scale(1.05)}
.g1{grid-template-columns:1fr}.g1 figure{aspect-ratio:16/9}
.g3 figure:first-child{grid-column:span 2;aspect-ratio:16/9}
@media(min-width:900px){.g{gap:18px;grid-template-columns:repeat(12,1fr)}.g figure{grid-column:span 4}.g2 figure:first-child{grid-column:span 7;aspect-ratio:auto}.g2 figure:last-child{grid-column:span 5;margin-top:90px}.g3 figure:first-child{grid-column:span 6;grid-row:span 2;aspect-ratio:auto}.g3 figure{grid-column:span 6;aspect-ratio:16/10}.g4 figure:nth-child(4n+1){grid-column:span 5}.g4 figure:nth-child(4n+2){grid-column:span 7;aspect-ratio:16/11}.g4 figure:nth-child(4n+3){grid-column:span 7;aspect-ratio:16/11}.g4 figure:nth-child(4n){grid-column:span 5;margin-top:-90px}.g1 figure{grid-column:span 12;aspect-ratio:21/9}}
/* reviews */
.reviews{padding-bottom:140px}
.rlist{display:grid;gap:16px;margin-top:40px}
@media(min-width:900px){.rlist.r2{grid-template-columns:1fr 1fr}.rlist.r3{grid-template-columns:repeat(3,1fr)}}
.review{position:relative;padding:40px 28px 30px;border-radius:22px;background:linear-gradient(160deg,#1E1612,#150F0C);box-shadow:inset 0 0 0 1px var(--faint);display:flex;flex-direction:column;gap:26px;overflow:hidden}
.review .q{position:absolute;right:18px;top:-24px;font-family:var(--serif);font-size:150px;line-height:1;color:var(--acc);opacity:.22}
.review blockquote{font-family:var(--serif);font-weight:300;font-size:clamp(22px,2.3vw,28px);line-height:1.3;letter-spacing:-.015em;position:relative;overflow-wrap:anywhere}
.r1 .review{padding:56px 28px}
.r1 blockquote{font-size:clamp(28px,4vw,48px);max-width:24ch}
.review figcaption{margin-top:auto;display:flex;align-items:center;gap:14px;font-size:14px;color:var(--mute);flex-wrap:wrap}
.stars{color:var(--acc);letter-spacing:.12em;font-size:14px}
.stars s{text-decoration:none;color:var(--faint)}
/* infos */
.infos{padding-bottom:150px}
.infos-head{display:flex;flex-direction:column;gap:22px;margin-bottom:48px}
.infos-grid{display:grid;gap:16px}
@media(min-width:960px){.infos-grid{grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:24px}.infos-grid.nomap{grid-template-columns:1fr}}
.mapart{position:relative;display:block;border-radius:22px;overflow:hidden;min-height:260px;background:#17110D;box-shadow:inset 0 0 0 1px var(--faint)}
.mapart svg{position:absolute;inset:0;width:100%;height:100%}
.mapart .streets{stroke:rgba(243,233,220,.13);stroke-width:7;fill:none;stroke-linecap:round}
.mapart .blocks rect{fill:rgba(243,233,220,.05)}
.mapart .river{stroke:${alpha(light, 0.22)};stroke-width:16;fill:none;stroke-linecap:round}
.mapart .pin{fill:var(--acc)}
.mapart .pulse{fill:var(--acc);opacity:.4;transform-origin:206px 132px;animation:pulse 2.6s var(--ease) infinite}
.mapart span{position:absolute;left:14px;right:14px;bottom:14px;padding:12px 16px;border-radius:14px;background:rgba(18,13,10,.82);backdrop-filter:blur(8px);font-size:14px;font-weight:600;overflow-wrap:anywhere}
@keyframes pulse{0%{transform:scale(.6);opacity:.55}100%{transform:scale(3.2);opacity:0}}
.blks{display:grid;gap:16px}
@media(min-width:640px){.blks.b2,.blks.b3{grid-template-columns:1fr 1fr}.blks.b3 .blk:nth-child(2){grid-row:span 2}}
.blk{padding:28px 26px;border-radius:22px;background:#0F0B09;box-shadow:inset 0 0 0 1px var(--faint);display:flex;flex-direction:column;gap:12px;min-width:0}
.blk h3{font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--acc)}
.blk p{font-size:17px;line-height:1.5;overflow-wrap:anywhere}
.blk .big{font-family:var(--serif);font-size:clamp(26px,3vw,32px);letter-spacing:-.02em;line-height:1.15;min-height:40px;display:flex;align-items:center}
.lnk{display:inline-flex;align-items:center;gap:6px;min-height:40px;font-size:15px;color:var(--mute);border-bottom:1px solid transparent;align-self:flex-start;transition:color .3s;overflow-wrap:anywhere;max-width:100%}
.lnk:hover{color:var(--cream)}
.lnk.mail{word-break:break-all}
dl{display:flex;flex-direction:column}
.hr{display:flex;flex-direction:column;gap:2px;padding:12px 0;border-top:1px solid var(--faint)}
.hr:first-child{border-top:0;padding-top:0}
.hr dt{font-size:14px;color:var(--mute)}
.hr dd{font-size:16px;overflow-wrap:anywhere}
/* end */
.end{overflow:hidden;padding:150px 0 170px;text-align:center;border-top:1px solid var(--faint)}
.end-glow{position:absolute;left:50%;bottom:-55%;width:min(1100px,160vw);aspect-ratio:1;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,var(--glow),${alpha(light, 0.12)} 55%,transparent);pointer-events:none}
.end-in{position:relative;display:flex;flex-direction:column;align-items:center}
.end h2{font-size:clamp(48px,10vw,140px)}
.end h2 em{color:var(--acc)}
.end p{margin-top:26px;max-width:40ch;font-size:18px;color:var(--mute)}
.end .acts{justify-content:center;align-items:center}
.tel{font-family:var(--serif);font-size:22px;padding:0 10px;min-height:52px;display:inline-flex;align-items:center;border-bottom:1px solid var(--faint)}
/* footer */
footer{border-top:1px solid var(--faint);padding:34px 0 40px;font-size:14px;color:var(--mute)}
footer .wrap{display:flex;flex-wrap:wrap;gap:12px 28px;justify-content:space-between;align-items:center}
footer strong{font-family:var(--serif);font-weight:400;font-size:20px;color:var(--cream);overflow-wrap:anywhere;min-width:0}
footer .fl{display:flex;flex-wrap:wrap;gap:4px 22px}
footer .fl a{min-height:40px;display:inline-flex;align-items:center}
/* dock */
.dock{position:fixed;left:12px;right:12px;bottom:12px;z-index:55;display:flex;gap:8px;padding:6px;border-radius:999px;background:rgba(26,19,15,.9);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 0 0 1px var(--faint),0 20px 40px rgba(0,0,0,.5);transition:transform .6s var(--ease),opacity .6s}
.dk-tel{flex:none;width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px rgba(243,233,220,.25)}
.dk-tel svg{width:18px;height:18px;fill:var(--cream)}
.dk-cta{flex:1;min-width:0;height:48px;border-radius:999px;background:var(--acc);color:var(--on-acc);font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;padding:0 18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.js .dock:not(.on){transform:translateY(140%);opacity:0}
@media(min-width:768px){.dock{display:none}}
@media(max-width:767px){body.has-dock{padding-bottom:76px}}
/* reveal */
html.js .rv{opacity:0;transform:translateY(34px);transition:opacity 1.1s var(--ease) var(--d,0ms),transform 1.3s var(--ease) var(--d,0ms)}
html.js .rv.in{opacity:1;transform:none}
html.js .hero .ld{opacity:0;transform:translateY(40px);transition:opacity 1.2s var(--ease),transform 1.4s var(--ease)}
html.js.ready .hero .ld{opacity:1;transform:none}
html.js .hero .ld:nth-child(2){transition-delay:.1s}html.js .hero .ld:nth-child(3){transition-delay:.2s}html.js .hero .ld:nth-child(4){transition-delay:.3s}html.js .hero .ld:nth-child(5){transition-delay:.4s}
html.js .arch-wrap.ld{transition-delay:.25s;transform:translateY(40px) scale(.97)}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}html.js .rv,html.js .hero .ld{opacity:1!important;transform:none!important}html{scroll-behavior:auto}.ember i{display:none}.smoke path{stroke-dashoffset:0}}
`;

  const script = `(function(){var d=document,h=d.documentElement,rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;h.classList.add('js');
var top=d.getElementById('top'),dock=d.getElementById('dock'),hero=d.getElementById('hero');if(dock)d.body.classList.add('has-dock');
function onScroll(){var y=window.pageYOffset||0;if(top)top.classList.toggle('on',y>24);if(dock)dock.classList.toggle('on',!hero||y>hero.offsetHeight*.55);}
window.addEventListener('scroll',onScroll,{passive:true});
function start(){onScroll();requestAnimationFrame(function(){h.classList.add('ready')});
var els=[].slice.call(d.querySelectorAll('.rv'));
if(rm||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return;}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}})},{rootMargin:'0px 0px -8% 0px',threshold:.08});
els.forEach(function(e){io.observe(e)});
var par=[].slice.call(d.querySelectorAll('[data-par]')),tick=false;
if(par.length){window.addEventListener('scroll',function(){if(tick)return;tick=true;requestAnimationFrame(function(){tick=false;var vh=window.innerHeight;par.forEach(function(e){if(!e.isConnected)return;var r=e.parentNode.getBoundingClientRect();if(r.bottom<0||r.top>vh)return;var c=r.top+r.height/2-vh/2;e.style.transform='translate3d(0,'+(c*parseFloat(e.getAttribute('data-par'))).toFixed(1)+'px,0)';});});},{passive:true});}}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
setTimeout(function(){h.classList.add('ready');d.querySelectorAll('.rv').forEach(function(e){var r=e.getBoundingClientRect();if(r.top<innerHeight)e.classList.add('in')})},2500);})();`;

  return `<!doctype html>
<html lang="fr"><head>${head({ data, fontsHref: FONTS })}<meta name="theme-color" content="#120D0A"><style>${css}</style><script>document.documentElement.classList.add('js')</script></head>
<body>
<header class="top" id="top"><div class="wrap"><a class="brand" href="#hero">${esc(name)}</a><nav aria-label="Navigation">${nav}</nav>${tel ? `<a class="call" href="${tel}" aria-label="Appeler ${esc(phone)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 2.5 3 2.8c-.6.1-1 .6-.9 1.2.6 5 4.7 9.1 9.7 9.7.6.1 1.1-.3 1.2-.9l.3-2.2-2.9-1.3-1.2 1.2a7 7 0 0 1-3.6-3.6L6.8 5.6z"/></svg></a>` : ""}${cta("tcta")}</div></header>
<main>
<section class="hero" id="hero"><div class="wrap"><div class="hero-txt"><p class="kicker ld">${esc(kind.label)}${city ? ` <span aria-hidden="true">—</span> ${esc(city)}` : ""}</p><h1 class="${t.size} ld">${t.html}</h1>${tagline ? `<p class="tagline ld">${esc(tagline)}</p>` : ""}${ctaHref || tel ? `<div class="acts ld">${cta()}${phoneBtn}</div>` : ""}${metaBits ? `<div class="meta ld">${metaBits}</div>` : ""}</div><div class="arch-wrap ld">${art}${badge}</div></div></section>
<div class="band" aria-hidden="true"><div class="track"><div>${mq}</div><div>${mq}</div></div></div>
${aboutHtml}${menuHtml}${galleryHtml}${reviewsHtml}${infosHtml}${endHtml}
</main>
<footer><div class="wrap"><strong>${esc(name)}</strong><div class="fl">${city ? `<span style="display:inline-flex;align-items:center;min-height:40px">${esc(city)}</span>` : ""}${tel ? `<a href="${tel}">${esc(phone)}</a>` : ""}${mail ? `<a href="${mail}">E-mail</a>` : ""}${social ? `<a href="${social}" target="_blank" rel="noopener">${socialLabel(data.social)}</a>` : ""}</div><span>© ${year}</span></div></footer>
${dock}
<script>${script}</script>
</body></html>`;
}

export default { id: "restaurant", name: "Braise", render };
