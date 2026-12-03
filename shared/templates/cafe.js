// "Mousse": café, boulangerie-pâtisserie, épicerie fine. Cream paper, a
// striped awning, morning light and drawn pastries instead of photos.
import { esc, safeUrl, safeColor, telHref, mailHref, mapsHref, lines, initials, photosOf, alpha, head } from "./_util.js";

const INK = "#2A1A12";
const CREAM = "#F7EFE1";

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const lum = (h) => { const [r, g, b] = rgb(h).map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
// The accent darkened just enough to be read as text on cream.
const deepen = (a) => { let t = 0, c = a; while (contrast(c, CREAM) < 4.6 && t < 1) { t += 0.05; c = mix(a, INK, t); } return c; };

const TRADES = {
  cafe: { kicker: "Café", menu: ["La", "carte"], end: ["Le café", "est prêt."], piece: "cup", side: "croissant" },
  bakery: { kicker: "Boulangerie · Pâtisserie", menu: ["En", "vitrine"], end: ["Ça sort", "du four."], piece: "croissant", side: "cup" },
  food: { kicker: "Épicerie fine", menu: ["Sur les", "étagères"], end: ["Venez", "goûter."], piece: "jar", side: "croissant" },
};

const ICON = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5h2.6l1.4 4-2 1.4a11 11 0 0 0 6.5 6.5l1.4-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.3" fill="currentColor"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m4.5 7 7.5 6 7.5-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  flower: '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="currentColor"><circle cx="20" cy="9" r="7"/><circle cx="31" cy="20" r="7"/><circle cx="20" cy="31" r="7"/><circle cx="9" cy="20" r="7"/></g><circle cx="20" cy="20" r="5.5" fill="var(--butter)"/></svg>',
};

// Drawn pieces: flat sticker illustrations with an ink outline.
function cup(id) {
  return `<svg viewBox="0 0 240 240" class="art" aria-hidden="true"><defs><clipPath id="cb${id}"><path d="M50 112h140v10c0 42-30 70-70 70s-70-28-70-70z"/></clipPath></defs>
<g class="steam" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" opacity=".55"><path d="M98 86c-10-12 9-20 0-33s9-21 0-32"/><path d="M122 80c-10-12 9-20 0-33s9-21 0-32"/><path d="M146 86c-10-12 9-20 0-33s9-21 0-32"/></g>
<ellipse cx="120" cy="200" rx="96" ry="20" fill="#FFFDF8" stroke="${INK}" stroke-width="3"/><ellipse cx="120" cy="197" rx="56" ry="9" fill="none" stroke="${INK}" stroke-width="2" opacity=".25"/>
<path d="M186 126c30-8 40 30 4 44" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M186 126c30-8 40 30 4 44" fill="none" stroke="#FFFDF8" stroke-width="8" stroke-linecap="round"/>
<path d="M50 112h140v10c0 42-30 70-70 70s-70-28-70-70z" fill="#FFFDF8"/><g clip-path="url(#cb${id})"><rect x="40" y="138" width="160" height="16" fill="var(--accent)"/><rect x="40" y="160" width="160" height="5" fill="var(--accent)"/></g><path d="M50 112h140v10c0 42-30 70-70 70s-70-28-70-70z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<ellipse cx="120" cy="112" rx="70" ry="15" fill="#7A4326" stroke="${INK}" stroke-width="3"/><path d="M120 122c-14-6-20-12-12-17 4-2 9 0 12 4 3-4 8-6 12-4 8 5 2 11-12 17z" fill="#F3DDBF"/></svg>`;
}
function croissant() {
  const lobe = (cx, cy, rx, ry, r) => `<g transform="rotate(${r} ${cx} ${cy})"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#E9A54A" stroke="${INK}" stroke-width="3"/><path d="M${cx - rx * 0.55} ${cy - ry * 0.35}q${rx * 0.55} ${-ry * 0.3} ${rx * 1.1} 0" fill="none" stroke="#F7CF84" stroke-width="4" stroke-linecap="round"/></g>`;
  return `<svg viewBox="0 0 240 240" class="art" aria-hidden="true"><ellipse cx="120" cy="196" rx="92" ry="12" fill="${INK}" opacity=".1"/>${lobe(40, 160, 18, 26, -62)}${lobe(200, 160, 18, 26, 62)}${lobe(72, 138, 27, 38, -38)}${lobe(168, 138, 27, 38, 38)}${lobe(120, 124, 36, 50, 0)}</svg>`;
}
function jar(id) {
  return `<svg viewBox="0 0 240 240" class="art" aria-hidden="true"><defs><pattern id="gh${id}" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#FFFDF8"/><rect width="8" height="16" fill="var(--accent)" opacity=".55"/><rect width="16" height="8" fill="var(--accent)" opacity=".55"/></pattern></defs>
<ellipse cx="120" cy="212" rx="70" ry="9" fill="${INK}" opacity=".1"/>
<rect x="62" y="92" width="116" height="118" rx="26" fill="var(--accent)" stroke="${INK}" stroke-width="3"/><rect x="74" y="104" width="10" height="70" rx="5" fill="#fff" opacity=".45"/>
<rect x="84" y="134" width="72" height="44" rx="10" fill="#FFFDF8" stroke="${INK}" stroke-width="3"/><path d="M98 150h44M104 162h32" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".55"/>
<rect x="70" y="72" width="100" height="24" rx="7" fill="${INK}"/><path d="M58 92 120 44l62 48-20 6H78z" fill="url(#gh${id})" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M68 96c34 8 70 8 104 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M168 96c8 4 10 12 6 18" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`;
}
const PIECES = { cup, croissant, jar };
const piece = (kind, id) => (PIECES[kind] || cup)(id);

function seal(text, size = 15) {
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="sealc" d="M100 100m-74 0a74 74 0 1 1 148 0a74 74 0 1 1-148 0"/></defs><circle cx="100" cy="100" r="98" fill="var(--paper)" stroke="${INK}" stroke-width="3"/><circle cx="100" cy="100" r="52" fill="var(--butter)" stroke="${INK}" stroke-width="3"/><text font-size="${size}" font-weight="700" letter-spacing="2" fill="${INK}"><textPath href="#sealc" textLength="456" lengthAdjust="spacing">${text}</textPath></text><g transform="translate(76 76) scale(.2)"><g fill="var(--accent)" stroke="${INK}" stroke-width="12"><circle cx="120" cy="60" r="44"/><circle cx="180" cy="120" r="44"/><circle cx="120" cy="180" r="44"/><circle cx="60" cy="120" r="44"/></g><circle cx="120" cy="120" r="34" fill="var(--paper)" stroke="${INK}" stroke-width="12"/></g></svg>`;
}

const MAP = `<svg viewBox="0 0 320 170" class="map" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="320" height="170" fill="#EADCC2"/><g fill="#F3E7D2"><rect x="18" y="16" width="70" height="46" rx="8"/><rect x="104" y="16" width="92" height="46" rx="8"/><rect x="212" y="16" width="96" height="70" rx="8"/><rect x="18" y="78" width="120" height="76" rx="8"/><rect x="154" y="102" width="154" height="52" rx="8"/></g><path d="M-10 128C60 120 110 150 170 92S270 40 330 52" fill="none" stroke="#FFFCF5" stroke-width="12"/><path d="M96 -10v190M200 -10v190M-10 70h340" stroke="#FFFCF5" stroke-width="7"/><circle cx="160" cy="86" r="22" fill="var(--accent)" opacity=".18" class="ping"/><path d="M160 98s-15-13-15-25a15 15 0 0 1 30 0c0 12-15 25-15 25Z" fill="var(--accent)" stroke="${INK}" stroke-width="3"/><circle cx="160" cy="73" r="5" fill="var(--paper)" stroke="${INK}" stroke-width="2.5"/></svg>`;

const twoTone = ([a, b]) => `${esc(a)} <em>${esc(b)}</em>`;
const nameHtml = (name) => { const w = String(name).trim().split(/\s+/); return w.length < 2 ? esc(name) : `${esc(w.slice(0, -1).join(" "))} <em>${esc(w[w.length - 1])}</em>`; };
const socialLabel = (url) => { try { const h = new URL(url.replace(/&amp;/g, "&")).hostname.replace(/^www\./, ""); return /instagram/.test(h) ? "Instagram" : /facebook|fb\./.test(h) ? "Facebook" : /tiktok/.test(h) ? "TikTok" : h; } catch { return "Réseaux"; } };
const stars = (n) => { const r = Math.max(0, Math.min(5, Math.round(Number(n) || 0))); return r ? `<p class="stars" aria-label="${r} sur 5">${"★".repeat(r)}<span>${"★".repeat(5 - r)}</span></p>` : ""; };

function render(site) {
  const data = site?.data || {};
  const t = TRADES[site?.trade] || TRADES[{ bakery: "bakery", boulangerie: "bakery", food: "food", epicerie: "food" }[site?.trade]] || TRADES.cafe;
  const accent = safeColor(data.accent, "#C2410C");
  const onAccent = contrast(accent, "#FFFFFF") >= contrast(accent, INK) ? "#FFFFFF" : INK;
  const accentInk = deepen(accent);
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
  const hasInfos = Boolean(address || hours.length || tel || mail || social);
  const ctaHref = tel || mail || (hasInfos ? "#infos" : "");
  const ctaText = String(data.cta || "").trim() || (tel ? "Appeler" : mail ? "Écrire" : "Nous trouver");
  const len = name.length;
  const size = len <= 12 ? "l1" : len <= 22 ? "l2" : len <= 38 ? "l3" : "l4";
  const where = city ? `${esc(t.kicker)} à ${esc(city)}` : esc(t.kicker);
  const year = new Date().getFullYear();
  const firstPriced = services.find((s) => String(s.title || "").trim() && String(s.price || "").trim());

  const sealParts = [t.kicker, city.slice(0, 18), "Bonjour", "À bientôt"].filter(Boolean);
  while (sealParts.length > 2 && sealParts.join(" · ").length + 3 > 40) sealParts.splice(sealParts.length - 1, 1);
  const sealRaw = (sealParts.join(" · ") + " · ").toUpperCase();
  const sealSize = Math.min(15, (456 / sealRaw.length - 2) / 0.68).toFixed(1);
  const sealText = esc(sealRaw);
  const ribbonWords = (services.length >= 2 ? services.map((s) => String(s.title || "").trim()).filter(Boolean).slice(0, 6) : [t.kicker, city, "Bonjour", name.length <= 32 ? name : ""]).filter(Boolean);
  const ribbonGroup = ribbonWords.map((w) => `<span>${esc(w)}</span><i>${ICON.flower}</i>`).join("");

  const btn = (cls = "") => (ctaHref ? `<a class="btn ${cls}" href="${ctaHref}">${tel && ctaHref === tel ? ICON.phone : ""}<span>${esc(ctaText)}</span></a>` : "");

  const links = [services.length && `<a href="#carte">${esc(t.menu.join(" "))}</a>`, about.length && `<a href="#maison">La maison</a>`, hasInfos && `<a href="#infos">Infos</a>`].filter(Boolean).join("");

  const sprinkles = [[8, 18, 30, "a"], [86, 12, -20, "b"], [92, 64, 50, "a"], [4, 70, -40, "c"], [70, 92, 15, "b"], [24, 94, 70, "c"], [50, 4, -60, "c"]]
    .map(([x, y, r, c]) => `<i class="sp sp-${c}" style="left:${x}%;top:${y}%;rotate:${r}deg"></i>`).join("");

  const heroArt = `<div class="stage">
  <div class="sun"><div class="rays"></div></div>${sprinkles}
  ${photos[0] ? `<figure class="arch" data-depth=".04"><img src="${photos[0]}" alt="${esc(name)}" fetchpriority="high"></figure><div class="mini" data-depth="-.06">${piece(t.side, "m")}</div>` : `<div class="piece" data-depth=".05">${piece(t.piece, "h")}</div><div class="mini" data-depth="-.07">${piece(t.side, "m")}</div>`}
  <div class="seal" data-depth="-.1"><div class="spin">${seal(sealText, sealSize)}</div></div>
  ${firstPriced ? `<div class="tag" data-depth=".09"><span>${esc(firstPriced.title)}</span><b>${esc(firstPriced.price)}</b></div>` : ""}
</div>`;

  const aboutHtml = about.length ? `<section id="maison" class="about sec">
  <div class="wrap about-grid">
    <div class="about-side" data-r><p class="label"><span>La maison</span></p><div class="badge">${piece(t.side === "cup" ? "croissant" : t.piece === "jar" ? "cup" : "jar", "a")}</div></div>
    <div class="about-text${about.join(" ").length > 420 ? " long" : ""}">
      <p class="display big" data-r>${esc(about[0])}</p>${about.slice(1).map((p, i) => `<p class="body" data-r style="--d:${i + 1}">${esc(p)}</p>`).join("")}
    </div>
  </div>
</section>` : "";

  const menuHtml = services.length ? `<section id="carte" class="menu sec">
  <div class="wrap">
    <header class="sec-head" data-r><p class="label"><span>${esc(t.kicker)}</span></p><h2 class="display h2">${twoTone(t.menu)}</h2></header>
    <div class="board" data-r>
      <div class="board-art">${piece(t.piece, "b")}</div>
      <div class="items${services.length > 3 ? " two" : ""}">${services.map((s, i) => {
        const title = String(s.title || "").trim(), price = String(s.price || "").trim(), text = String(s.text || "").trim();
        return `<article class="item"><p class="num">${String(i + 1).padStart(2, "0")}</p><div class="row">${title ? `<h3>${esc(title)}</h3>` : ""}${price ? `<span class="dots"></span><span class="price">${esc(price)}</span>` : ""}</div>${text ? `<p class="desc">${esc(text)}</p>` : ""}</article>`;
      }).join("")}</div>
    </div>
  </div>
</section>` : "";

  const reviewsHtml = reviews.length ? `<section class="reviews sec">
  <div class="wrap">
    <header class="sec-head" data-r><p class="label"><span>Ils sont passés</span></p><h2 class="display h2">Petits <em>mots</em></h2></header>
    <div class="notes">${reviews.map((r, i) => `<figure class="note n${i % 4}" data-r style="--d:${i % 3}"><i class="tape"></i>${stars(r.rating)}<blockquote class="display">${esc(String(r.text).trim())}</blockquote>${String(r.author || "").trim() ? `<figcaption>${esc(String(r.author).trim())}</figcaption>` : ""}</figure>`).join("")}</div>
  </div>
</section>` : "";

  const gallery = photos.slice(1);
  const galleryHtml = gallery.length ? `<section class="gallery sec">
  <div class="wrap">
    <header class="sec-head" data-r><p class="label"><span>${esc(name.length > 30 ? "En images" : name)}</span></p><h2 class="display h2">En <em>images</em></h2></header>
    <div class="grid g${Math.min(gallery.length, 4)}">${gallery.map((src, i) => `<figure class="ph" data-r style="--d:${i % 3}"><img src="${src}" alt="${esc(name)}" loading="lazy"></figure>`).join("")}</div>
  </div>
</section>` : "";

  const hoursRows = hours.map((l) => { const m = l.match(/^([^\d:]{2,}?)\s*:\s*(.+)$/); return m ? `<li><span>${esc(m[1])}</span><b>${esc(m[2])}</b></li>` : `<li class="full"><b>${esc(l)}</b></li>`; }).join("");
  const infoCards = [
    address || city ? `<div class="card addr" data-r>${map ? `<a class="map-link" href="${map}" target="_blank" rel="noopener" aria-label="Ouvrir le plan">${MAP}</a>` : MAP}<div class="card-body"><p class="label sm"><span>Adresse</span></p><p class="display addr-line">${esc(address || city)}</p>${address && city ? `<p class="muted">${esc(city)}</p>` : ""}${map ? `<a class="more" href="${map}" target="_blank" rel="noopener">Itinéraire ${ICON.arrow}</a>` : ""}</div></div>` : "",
    hours.length ? `<div class="card hours" data-r style="--d:1"><div class="card-body"><p class="label sm"><span>Horaires</span></p><ul>${hoursRows}</ul></div></div>` : "",
    tel || mail || social ? `<div class="card contact" data-r style="--d:2"><div class="card-body"><p class="label sm"><span>Contact</span></p>${tel ? `<a class="display big-tel" href="${tel}">${esc(phone)}</a>` : ""}<div class="clinks">${mail ? `<a href="${mail}">${ICON.mail}<span>${esc(email)}</span></a>` : ""}${social ? `<a href="${social}" target="_blank" rel="noopener">${ICON.arrow}<span>${esc(socialLabel(social))}</span></a>` : ""}</div></div></div>` : "",
  ].filter(Boolean);
  const infosHtml = infoCards.length ? `<section id="infos" class="infos sec">
  <div class="wrap">
    <header class="sec-head" data-r><p class="label"><span>Infos pratiques</span></p><h2 class="display h2">Passer nous <em>voir</em></h2></header>
    <div class="cards c${infoCards.length}">${infoCards.join("")}</div>
  </div>
</section>` : "";

  const css = `
:root{--ink:${INK};--ink2:rgba(42,26,18,.7);--ink3:rgba(42,26,18,.5);--cream:${CREAM};--paper:#FFFBF4;--crust:#EFE2CA;--butter:#F6D282;--accent:${accent};--on-accent:${onAccent};--accent-ink:${accentInk};--accent-soft:${alpha(accent, 0.14)};--serif:"Fraunces",ui-serif,Georgia,"Times New Roman",serif;--sans:"Figtree",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;--ease:cubic-bezier(.2,.75,.2,1)}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--cream);color:var(--ink);font:400 17px/1.6 var(--sans);overflow-x:hidden;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
@supports (overflow:clip){body{overflow-x:clip}}
body{position:relative}
body::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:60;opacity:.32;mix-blend-mode:multiply;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .55 0 0 0 0 .42 0 0 0 0 .3 0 0 0 .35 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
img{display:block;max-width:100%;color:transparent}
a{color:inherit}
h1,h2,h3,p,figure,blockquote,ul{margin:0}
ul{padding:0;list-style:none}
svg{display:block}
.wrap{width:min(1240px,calc(100% - 40px));margin-inline:auto}
.display{font-family:var(--serif);font-weight:600;font-variation-settings:"SOFT" 100,"WONK" 1,"opsz" 96;letter-spacing:-.035em;line-height:.95}
.display em{font-style:italic;font-weight:500;color:var(--accent-ink)}
.label{display:inline-flex;align-items:center;gap:10px;font:700 12px/1 var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--ink2)}
.label::before{content:"";width:22px;height:2px;border-radius:2px;background:var(--accent)}
.label span{overflow-wrap:anywhere}
.label.sm{font-size:12px;letter-spacing:.14em}
.muted{color:var(--ink2)}
.sec{padding:clamp(76px,10vw,140px) 0}
.sec-head{display:grid;gap:18px;margin-bottom:clamp(36px,5vw,64px)}
.h2{font-size:clamp(2.7rem,7vw,6rem)}

.awning{height:46px;background:repeating-linear-gradient(90deg,var(--accent) 0 38px,var(--paper) 38px 76px);-webkit-mask:linear-gradient(#000 0 0) top/100% 28px no-repeat,radial-gradient(circle 19.5px at 19px 0,#000 97%,transparent 100%) 0 27px/38px 19px repeat-x;mask:linear-gradient(#000 0 0) top/100% 28px no-repeat,radial-gradient(circle 19.5px at 19px 0,#000 97%,transparent 100%) 0 27px/38px 19px repeat-x;position:relative;z-index:31}
.awning-wrap{position:relative;filter:drop-shadow(0 6px 6px rgba(42,26,18,.12))}
.bar{position:sticky;top:0;z-index:30;margin-top:-46px;padding-top:46px;transition:background .3s,box-shadow .3s}
.bar.on{background:rgba(247,239,225,.86);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 1px 0 rgba(42,26,18,.1);padding-top:0;margin-top:0}
.bar-in{display:flex;align-items:center;gap:16px;min-height:76px}
.brand{display:flex;align-items:center;gap:12px;min-width:0;flex:1;text-decoration:none}
.stamp{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ink);color:var(--paper);font:600 16px/1 var(--serif);font-variation-settings:"SOFT" 100;letter-spacing:-.02em;box-shadow:0 0 0 3px var(--cream),0 0 0 5px var(--ink)}
.brand-name{font:600 19px/1.15 var(--serif);font-variation-settings:"SOFT" 100,"WONK" 1;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.links{display:none;gap:4px}
.links a{text-decoration:none;font-weight:600;font-size:15px;padding:10px 14px;border-radius:99px;transition:background .2s}
.links a:hover{background:var(--accent-soft)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 26px;border-radius:99px;background:var(--accent);color:var(--on-accent);font:700 16px/1.1 var(--sans);text-decoration:none;box-shadow:inset 0 0 0 2px var(--ink),0 4px 0 var(--ink);transition:transform .25s var(--ease),box-shadow .25s var(--ease);max-width:100%;text-align:center}
.btn span{overflow:hidden;text-overflow:ellipsis}
.btn svg{width:19px;height:19px;flex:none}
.btn:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 2px var(--ink),0 6px 0 var(--ink)}
.btn:active{transform:translateY(3px);box-shadow:inset 0 0 0 2px var(--ink),0 1px 0 var(--ink)}
.btn.ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 2px var(--ink)}
.btn.ghost:hover{background:var(--paper)}
.btn.sm{min-height:44px;padding:0 16px;font-size:15px;flex:none}
.btn.sm .t{display:none}

.hero{position:relative;padding:clamp(28px,5vw,64px) 0 clamp(64px,8vw,120px);overflow:hidden}
.hero::before{content:"";position:absolute;top:-8%;right:-14%;width:80%;height:116%;background:repeating-linear-gradient(115deg,rgba(255,252,242,.7) 0 36px,rgba(255,252,242,0) 96px 150px,rgba(255,252,242,.7) 210px);pointer-events:none;-webkit-mask:radial-gradient(closest-side,#000 20%,transparent 86%);mask:radial-gradient(closest-side,#000 20%,transparent 86%)}
.hero-grid{position:relative;display:grid;gap:clamp(36px,5vw,72px);align-items:center}
.kicker{display:inline-flex;align-items:center;gap:10px;padding:9px 16px 9px 12px;border-radius:99px;background:var(--paper);box-shadow:inset 0 0 0 1.5px rgba(42,26,18,.16);font-weight:600;font-size:14px;max-width:100%;rotate:-2deg}
.kicker .dot{flex:none;width:10px;height:10px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 4px var(--accent-soft)}
.kicker b{font-weight:600;overflow-wrap:anywhere}
.h1{margin:26px 0 0;overflow-wrap:break-word}
.h1.l1{font-size:clamp(3.4rem,8.6vw,8.4rem)}
.h1.l2{font-size:clamp(2.9rem,7vw,6.6rem)}
.h1.l3{font-size:clamp(2.5rem,6vw,5.4rem);line-height:1}
.h1.l4{font-size:clamp(2.1rem,4.6vw,4.1rem);line-height:1.02;overflow-wrap:anywhere}
.lede{margin-top:24px;max-width:32ch;font-size:clamp(1.12rem,1.6vw,1.4rem);line-height:1.45;color:var(--ink2);overflow-wrap:break-word}
.actions{display:flex;flex-wrap:wrap;gap:14px;margin-top:34px}
.facts{display:flex;flex-wrap:wrap;gap:10px 24px;margin-top:30px;color:var(--ink2);font-size:15px}
.facts li{display:flex;align-items:center;gap:8px;min-width:0}
.facts svg{width:18px;height:18px;flex:none;color:var(--accent-ink)}
.facts a{text-decoration:none;overflow-wrap:anywhere}
.facts a:hover{color:var(--ink)}

.stage{position:relative;width:min(560px,100%);aspect-ratio:1;margin-inline:auto}
.sun{position:absolute;inset:7%;border-radius:50%;background:radial-gradient(circle at 38% 32%,#FCE6A8,var(--butter) 62%,#EFBE5E);box-shadow:inset 0 0 0 2.5px var(--ink);overflow:hidden}
.rays{position:absolute;inset:-30%;background:repeating-conic-gradient(from 0deg,rgba(255,250,232,.55) 0 7deg,transparent 7deg 18deg);animation:spin 80s linear infinite}
.piece{position:absolute;left:17%;top:13%;width:66%;filter:drop-shadow(0 18px 18px rgba(42,26,18,.16))}
.mini{position:absolute;left:-1%;bottom:4%;width:34%;rotate:-14deg;filter:drop-shadow(0 12px 12px rgba(42,26,18,.15))}
.arch{position:absolute;left:18%;top:8%;width:64%;height:86%;border-radius:999px 999px 36px 36px;overflow:hidden;box-shadow:inset 0 0 0 2.5px var(--ink),0 30px 50px -20px rgba(42,26,18,.4);background:var(--crust)}
.arch img{width:100%;height:100%;object-fit:cover}
.arch::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 2.5px var(--ink);pointer-events:none}
.seal{position:absolute;right:-2%;top:-1%;width:31%}
.spin{animation:spin 26s linear infinite}
.tag{position:absolute;right:2%;bottom:12%;display:grid;gap:2px;max-width:48%;padding:12px 18px 12px 26px;background:var(--paper);border-radius:12px 99px 99px 12px;box-shadow:inset 0 0 0 2px var(--ink),0 4px 0 var(--ink);rotate:6deg}
.tag::before{content:"";position:absolute;left:10px;top:50%;width:9px;height:9px;margin-top:-4.5px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--ink);background:var(--cream)}
.tag span{font-size:13px;font-weight:600;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tag b{font:600 22px/1.05 var(--serif);font-variation-settings:"SOFT" 100;color:var(--accent-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp{position:absolute;width:22px;height:8px;border-radius:9px;box-shadow:inset 0 0 0 1.5px var(--ink)}
.sp-a{background:var(--accent)}.sp-b{background:var(--butter)}.sp-c{background:#F3B7A6}
.steam path{animation:steam 3.6s ease-in-out infinite;transform-box:fill-box}
.steam path:nth-child(2){animation-delay:-1.2s}.steam path:nth-child(3){animation-delay:-2.4s}
@keyframes steam{0%{opacity:0;translate:0 10px}40%{opacity:1}100%{opacity:0;translate:0 -14px}}
@keyframes spin{to{rotate:360deg}}

.ribbon-wrap{overflow:hidden;padding:34px 0;margin:-34px 0;position:relative;z-index:2}
.ribbon{position:relative;z-index:2;background:var(--ink);color:var(--paper);padding:18px 0;rotate:-1.6deg;margin:0 -4vw;overflow:hidden;box-shadow:0 10px 0 var(--accent)}
.track{display:flex;width:max-content;animation:roll 38s linear infinite}
.track>div{display:flex;align-items:center;flex:none}
.ribbon span{font:italic 500 clamp(1.7rem,3.6vw,2.9rem)/1.1 var(--serif);font-variation-settings:"SOFT" 100,"WONK" 1;letter-spacing:-.02em;white-space:nowrap;padding:0 22px}
.ribbon i{flex:none;width:30px;height:30px;color:var(--accent)}
@keyframes roll{to{transform:translateX(-50%)}}

.about-grid{display:grid;gap:36px}
.about-side{display:flex;align-items:center;justify-content:space-between;gap:20px}
.badge{flex:none;width:118px;aspect-ratio:1;border-radius:50%;background:var(--paper);box-shadow:inset 0 0 0 2px var(--ink);display:grid;place-items:center;rotate:8deg}
.badge .art{width:76%}
.about-text{display:grid;gap:22px}
.big{font-size:clamp(1.9rem,3.6vw,3.25rem);line-height:1.12;letter-spacing:-.025em;overflow-wrap:break-word}
.long .big{font-size:clamp(1.5rem,2.6vw,2.3rem);line-height:1.2}
.body{font-size:clamp(1.05rem,1.4vw,1.2rem);color:var(--ink2);max-width:62ch;overflow-wrap:break-word}

.menu{background:var(--crust);position:relative}
.menu::before,.menu::after{content:"";position:absolute;left:0;right:0;height:18px;background:radial-gradient(circle 12px at 12px 0,var(--cream) 96%,transparent) 0 0/24px 18px repeat-x}
.menu::before{top:0}
.menu::after{bottom:0;transform:scaleY(-1)}
.board{position:relative;background:var(--paper);border-radius:28px;padding:clamp(28px,5vw,64px) clamp(22px,5vw,72px);box-shadow:inset 0 0 0 2px var(--ink),0 8px 0 var(--ink)}
.board-art{position:absolute;right:-12px;top:-64px;width:clamp(96px,14vw,170px);rotate:10deg;filter:drop-shadow(0 12px 12px rgba(42,26,18,.16))}
.items{display:grid;gap:0}
.items.two{column-gap:64px}
.item{padding:22px 0;border-top:1.5px dashed rgba(42,26,18,.22);min-width:0}
.item:first-child{border-top:0}
.num{font:700 12px/1 var(--sans);letter-spacing:.14em;color:var(--accent-ink);margin-bottom:10px}
.row{display:flex;align-items:baseline;gap:12px;min-width:0}
.row h3{font:600 clamp(1.35rem,2.2vw,1.75rem)/1.12 var(--serif);font-variation-settings:"SOFT" 100,"WONK" 1;letter-spacing:-.02em;min-width:0;overflow-wrap:break-word}
.dots{flex:1;min-width:24px;border-bottom:2.5px dotted rgba(42,26,18,.35);translate:0 -6px}
.price{flex:none;max-width:45%;font:italic 600 clamp(1.25rem,2vw,1.6rem)/1.1 var(--serif);font-variation-settings:"SOFT" 100;color:var(--accent-ink);text-align:right;overflow-wrap:anywhere}
.desc{margin-top:8px;color:var(--ink2);font-size:16px;max-width:46ch;overflow-wrap:break-word}

.notes{display:grid;gap:26px}
.note{position:relative;background:var(--paper);border-radius:6px 22px 22px 22px;padding:38px 28px 28px;box-shadow:0 1px 0 rgba(42,26,18,.08),0 22px 40px -24px rgba(42,26,18,.35);rotate:-1.2deg}
.note.n1{rotate:1.4deg;background:#FDF1CF}
.note.n2{rotate:-.6deg;background:var(--accent-soft);background-color:#FFF6EA}
.note.n3{rotate:1deg}
.tape{position:absolute;left:50%;top:-12px;width:96px;height:26px;margin-left:-48px;background:rgba(246,210,130,.75);rotate:-3deg;border-radius:3px;box-shadow:0 1px 0 rgba(42,26,18,.08)}
.stars{color:var(--accent);font-size:18px;letter-spacing:3px;margin-bottom:14px}
.stars span{color:rgba(42,26,18,.18)}
.note blockquote{font-size:clamp(1.35rem,2vw,1.7rem);line-height:1.22;letter-spacing:-.02em;font-weight:500;overflow-wrap:break-word}
.note figcaption{margin-top:18px;font-weight:700;font-size:15px}
.note figcaption::before{content:"— "}

.grid{display:grid;gap:14px;grid-template-columns:1fr 1fr}
.ph{border-radius:22px;overflow:hidden;background:var(--crust);aspect-ratio:4/5;box-shadow:inset 0 0 0 2px var(--ink)}
.ph img{width:100%;height:100%;object-fit:cover;position:relative;z-index:-1}
.ph{position:relative;isolation:isolate}
.ph::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 2px var(--ink);pointer-events:none}
.g1 .ph{grid-column:1/-1;aspect-ratio:16/10}
.g2 .ph{aspect-ratio:1}
.grid .ph:nth-child(3n+1){border-radius:120px 120px 22px 22px}

.cards{display:grid;gap:18px}
.card{background:var(--paper);border-radius:24px;overflow:hidden;box-shadow:inset 0 0 0 2px var(--ink);display:flex;flex-direction:column;min-width:0}
.card-body{padding:26px;display:grid;gap:12px;align-content:start}
.map{width:100%;height:170px;border-bottom:2px solid var(--ink)}
.map-link{display:block}
.ping{transform-origin:160px 86px;animation:ping 2.4s ease-out infinite}
@keyframes ping{0%{transform:scale(.5);opacity:.5}100%{transform:scale(1.8);opacity:0}}
.addr-line{font-size:clamp(1.6rem,2.4vw,2rem);line-height:1.08;letter-spacing:-.02em;overflow-wrap:break-word}
.more{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-weight:700;text-decoration:none;color:var(--accent-ink)}
.more svg,.clinks svg{width:18px;height:18px;flex:none}
.more:hover svg{translate:4px 0}
.more svg{transition:translate .25s var(--ease)}
.hours ul{display:grid}
.hours li{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-top:1.5px dashed rgba(42,26,18,.2);font-size:16px}
.hours li:first-child{border-top:0}
.hours li span{color:var(--ink2);overflow-wrap:break-word;min-width:0}
.hours li b{font-weight:600;text-align:right;overflow-wrap:break-word;min-width:0}
.hours li.full b{text-align:left}
.big-tel{font-size:clamp(1.9rem,3vw,2.5rem);text-decoration:none;line-height:1.05;letter-spacing:-.02em;overflow-wrap:anywhere;padding:4px 0}
.big-tel:hover{color:var(--accent-ink)}
.clinks{display:grid;gap:4px}
.clinks a{display:flex;align-items:center;gap:10px;min-height:44px;text-decoration:none;font-weight:600;min-width:0}
.clinks a span{overflow-wrap:anywhere;min-width:0}
.clinks a:hover{color:var(--accent-ink)}

.finale{padding:0 0 clamp(56px,8vw,96px)}
.finale.sec{padding-top:clamp(76px,10vw,140px)}
.finale-in{position:relative;overflow:hidden;border-radius:clamp(28px,4vw,48px);background:var(--ink);color:var(--paper);padding:clamp(56px,9vw,120px) clamp(24px,6vw,88px);display:grid;gap:28px;justify-items:start}
.finale-in::before{content:"";position:absolute;right:-18%;top:-40%;width:min(720px,110vw);aspect-ratio:1;border-radius:50%;background:repeating-conic-gradient(${alpha(accent, 0.22)} 0 8deg,transparent 8deg 20deg);-webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%);animation:spin 90s linear infinite}
.finale-in>*{position:relative}
.finale h2{font-size:clamp(3rem,8.4vw,7.6rem);line-height:.92}
.finale h2 em{color:var(--butter)}
.finale p{color:rgba(255,251,244,.7);font-size:clamp(1.05rem,1.5vw,1.25rem);max-width:40ch;overflow-wrap:break-word}
.finale .btn{box-shadow:inset 0 0 0 2px var(--paper),0 4px 0 var(--paper)}
.finale .btn.ghost{color:var(--paper);box-shadow:inset 0 0 0 2px rgba(255,251,244,.5)}
.finale .btn.ghost:hover{background:rgba(255,251,244,.08)}
.finale-art{position:absolute!important;right:clamp(16px,6vw,90px);bottom:clamp(16px,5vw,70px);width:clamp(110px,18vw,240px);rotate:-8deg}

.foot{padding:0 0 40px}
.foot-in{display:grid;gap:24px;border-top:2px solid var(--ink);padding-top:28px}
.foot-name{font-size:clamp(2rem,5vw,3.6rem);overflow-wrap:break-word}
.foot-meta{display:flex;flex-wrap:wrap;gap:8px 22px;color:var(--ink2);font-size:15px}
.foot-meta a{text-decoration:none;min-height:40px;display:inline-flex;align-items:center}
.foot-meta a:hover{color:var(--ink)}
.foot-meta span{overflow-wrap:anywhere}

html.js [data-r]{opacity:0;transform:translateY(22px);transition:opacity .9s var(--ease),transform .9s var(--ease);transition-delay:calc(var(--d,0) * 90ms)}
html.js [data-r].in{opacity:1;transform:none}

@media (min-width:640px){
  .wrap{width:min(1240px,calc(100% - 64px))}
  .btn.sm .t{display:inline}
  .notes{grid-template-columns:repeat(2,1fr)}
  .cards.c2,.cards.c3{grid-template-columns:repeat(2,1fr)}
  .cards.c3 .addr{grid-column:1/-1}
  .grid{grid-template-columns:repeat(3,1fr)}
  .g1{grid-template-columns:1fr}.g2{grid-template-columns:1fr 1fr}
  .g4 .ph:first-child,.grid.g3 .ph:first-child{grid-row:span 2;aspect-ratio:auto}
}
@media (min-width:960px){
  .links{display:flex}
  .hero-grid{grid-template-columns:1.12fr .88fr}
  .about-grid{grid-template-columns:.34fr .66fr;gap:64px}
  .about-side{flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:40px;position:sticky;top:120px;align-self:start}
  .badge{width:170px}
  .items.two{grid-template-columns:1fr 1fr}
  .items.two .item:nth-child(2){border-top:0}
  .notes{grid-template-columns:repeat(${Math.min(Math.max(reviews.length, 1), 3)},1fr)}
  .cards.c3{grid-template-columns:1.25fr 1fr 1fr}
  .cards.c3 .addr{grid-column:auto}
  .sec-head{grid-template-columns:auto 1fr;align-items:end;gap:40px}
  .sec-head .label{margin-bottom:14px}
  .sec-head .h2{justify-self:end;text-align:right}
}
@media (max-width:639px){
  body{font-size:16px}
  .awning{height:34px;background-size:auto;background:repeating-linear-gradient(90deg,var(--accent) 0 28px,var(--paper) 28px 56px);-webkit-mask:linear-gradient(#000 0 0) top/100% 20px no-repeat,radial-gradient(circle 14.5px at 14px 0,#000 97%,transparent 100%) 0 19px/28px 15px repeat-x;mask:linear-gradient(#000 0 0) top/100% 20px no-repeat,radial-gradient(circle 14.5px at 14px 0,#000 97%,transparent 100%) 0 19px/28px 15px repeat-x}
  .bar{margin-top:-34px;padding-top:34px}
  .bar-in{min-height:66px;gap:12px}
  .stamp{width:40px;height:40px;font-size:15px}
  .brand-name{font-size:17px}
  .stage{width:min(440px,100%)}
  .tag{bottom:6%}
  .actions .btn{flex:1 1 100%}
  .board-art{top:-50px;right:-6px}
  .finale-art{display:none}
  .dots{min-width:14px}
  .price{max-width:42%}
  .foot-meta{display:grid;gap:0}
}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{animation:none!important;transition:none!important}
}
@media print{.awning-wrap,.bar,.ribbon{display:none}html.js [data-r]{opacity:1;transform:none}}
`;

  const js = `(function(){var d=document.documentElement,bar=document.querySelector('.bar');function nav(){if(bar)bar.classList.toggle('on',scrollY>40)}nav();addEventListener('scroll',nav,{passive:true});
if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
d.classList.add('js');var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px'});
[].forEach.call(document.querySelectorAll('[data-r]'),function(el){io.observe(el)});
var ps=[].slice.call(document.querySelectorAll('[data-depth]')),q=0;function par(){q=0;var y=scrollY;if(y>innerHeight*1.4)return;ps.forEach(function(el){el.style.translate='0 '+(y*parseFloat(el.getAttribute('data-depth'))).toFixed(1)+'px'})}
addEventListener('scroll',function(){if(!q){q=1;requestAnimationFrame(par)}},{passive:true});addEventListener('beforeprint',function(){d.classList.remove('js')})})();`;

  const fontsHref = "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,400..700,0..100,0..1;1,9..144,400..700,0..100,0..1&display=swap";

  return `<!doctype html>
<html lang="fr">
<head>
${head({ data, fontsHref, extra: `<meta name="theme-color" content="${CREAM}">` })}
<style>${css}</style>
</head>
<body>
<div class="awning-wrap" aria-hidden="true"><div class="awning"></div></div>
<header class="bar"><div class="wrap bar-in">
  <a class="brand" href="#top" aria-label="${esc(name)}"><span class="stamp" aria-hidden="true">${esc(initials(name) || "M")}</span><span class="brand-name">${esc(name)}</span></a>
  <nav class="links" aria-label="Sections">${links}</nav>
  ${tel ? `<a class="btn sm" href="${tel}" aria-label="Appeler ${esc(phone)}">${ICON.phone}<span class="t">${esc(phone)}</span></a>` : mail ? `<a class="btn sm" href="${mail}" aria-label="Écrire">${ICON.mail}<span class="t">Écrire</span></a>` : ""}
</div></header>
<main id="top">
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="kicker" data-r><span class="dot"></span><b>${where}</b></p>
      <h1 class="display h1 ${size}" data-r style="--d:1">${nameHtml(name)}</h1>
      ${tagline ? `<p class="lede" data-r style="--d:2">${esc(tagline)}</p>` : ""}
      ${ctaHref || services.length ? `<div class="actions" data-r style="--d:3">${btn()}${services.length ? `<a class="btn ghost" href="#carte"><span>Voir ${esc(t.menu.join(" ").replace(/^(La|En|Sur les) /, (m) => ({ "La ": "la ", "En ": "la ", "Sur les ": "les " }[m])))}</span></a>` : ""}</div>` : ""}
      ${address || (tel && ctaHref !== tel) ? `<ul class="facts" data-r style="--d:4">${address ? `<li>${ICON.pin}${map ? `<a href="${map}" target="_blank" rel="noopener">${esc(address)}${city ? `, ${esc(city)}` : ""}</a>` : `<span>${esc(address)}</span>`}</li>` : ""}${tel && ctaHref !== tel ? `<li>${ICON.phone}<a href="${tel}">${esc(phone)}</a></li>` : ""}</ul>` : ""}
    </div>
    <div class="hero-art"${photos[0] ? "" : ' aria-hidden="true"'}>${heroArt}</div>
  </div>
</section>
<div class="ribbon-wrap" aria-hidden="true"><div class="ribbon"><div class="track"><div>${ribbonGroup.repeat(3)}</div><div>${ribbonGroup.repeat(3)}</div></div></div></div>
${aboutHtml}
${menuHtml}
${reviewsHtml}
${galleryHtml}
${infosHtml}
<section class="finale${infosHtml ? "" : " sec"}"><div class="wrap"><div class="finale-in" data-r>
  <h2 class="display">${twoTone(t.end)}</h2>
  ${city || tagline ? `<p>${city ? `${esc(name)}, à ${esc(city)}.` : esc(tagline)}${tel ? ` Un appel suffit.` : ""}</p>` : ""}
  ${ctaHref ? `<div class="actions">${btn()}${tel && ctaHref === tel ? "" : tel ? `<a class="btn ghost" href="${tel}">${ICON.phone}<span>${esc(phone)}</span></a>` : ""}</div>` : ""}
  <div class="finale-art" aria-hidden="true">${piece(t.piece, "f")}</div>
</div></div></section>
</main>
<footer class="foot"><div class="wrap foot-in">
  <p class="display foot-name">${nameHtml(name)}</p>
  <div class="foot-meta">${address || city ? `<span>${esc([address, city].filter(Boolean).join(", "))}</span>` : ""}${tel ? `<a href="${tel}">${esc(phone)}</a>` : ""}${mail ? `<a href="${mail}">${esc(email)}</a>` : ""}<span>© ${year} ${esc(name)}</span><a href="#top">Revenir en haut ↑</a></div>
</div></footer>
<script>${js}</script>
</body>
</html>`;
}

export default { id: "cafe", name: "Mousse", render };
