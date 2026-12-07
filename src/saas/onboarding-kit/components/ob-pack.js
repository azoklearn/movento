// Booster pack for an onboarding's reveal: the pack flies in, spins and settles; the visitor
// taps it (or drags a laser down it) to tear it open; light bursts out, and the card inside
// rises, snaps into view and wobbles. Everything is drawn here (CSS 3D, SVG made at run time, one
// canvas). Sounds and vibrations go through the callbacks the page passes in, so this file
// depends on nothing.
//
//   const pack = obPack.mount(stage, { cardHTML, labels: { title, hint, open, edition, brand },
//     emblem, sfx, drone, haptic, armDrag, onOpened, reduced });
//   (labels.brand is the big word on the foil and labels.edition the small print under it,
//   "1 carte · édition 1"; both are drawn uppercase. emblem is the picture above the word.)
//   pack.open();    // the same as the "Ouvrir" button: the laser cuts by itself, then it opens
//   pack.destroy(); // removes everything, except the card if the page has moved it elsewhere
//
// Theme: the foil's dots take --ob-accent and its word --ob-font-display (system fonts only: the
// foil is an image), both read from the stage at mount. The rest is in ob-pack.css.
//
// Timings follow a reference app recording (the spin, the tear and the audio cues), counted on
// one clock that only runs while the stage is on screen.
(() => {
  "use strict";

  const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  /** How much bigger the pack is once it waits for the finger (it moves down and closer). */
  const ARMED = 1.12;
  /** Drag past this share of the pack's height, then let go, and it opens. */
  const OPEN_AT = 0.55;
  /** When the hint's low drone starts (ms into the show), as the pack moves closer. */
  const DRONE_AT = 2640;
  const noop = () => {};
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const out3 = (p) => 1 - Math.pow(1 - p, 3);
  const in2 = (p) => p * p;
  const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const rand = (a, b) => a + Math.random() * (b - a);
  const rad = (deg) => (deg * Math.PI) / 180;
  const n2 = (v) => (Math.abs(v) < 0.005 ? "0" : v.toFixed(2));
  const n3 = (v) => v.toFixed(3);
  const svgURL = (svg) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;

  /** A smooth curve through keyframes that never overshoots between them (Fritsch-Butland
   * tangents). It starts with the first segment's speed and ends at rest. Used for the
   * decelerating spin and the card's wobble. */
  function curve(xs, ys) {
    const n = xs.length;
    const h = [];
    const d = [];
    const m = new Array(n);
    for (let i = 0; i < n - 1; i++) {
      h[i] = xs[i + 1] - xs[i];
      d[i] = (ys[i + 1] - ys[i]) / h[i];
    }
    m[0] = d[0];
    m[n - 1] = 0;
    for (let i = 1; i < n - 1; i++) {
      m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
    }
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0;
      while (x > xs[i + 1]) i++;
      const t = (x - xs[i]) / h[i];
      const t2 = t * t;
      const t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
    };
  }

  // The spin, in ms from the start of the fly-in: about 2.5 turns that slow down, passing face-on
  // (front or back) at 460, 630, 870 and 1250 ms, where the thumps land (gaps 170, 240, 380 ms,
  // as measured), then a tiny settle.
  const SPIN = curve([0, 300, 460, 630, 870, 1250, 1330, 1420, 1500], [-1500, -900, -540, -360, -180, 0, 4, -1.5, 0]);
  const THUMPS = [460, 630, 870, 1250];
  // The card's damped spring after the snap: +8°, -7°, +3°... settled in about 700 ms.
  const WOBBLE = curve([0, 100, 290, 460, 600, 720], [0, 8, -7, 3, -1.2, 0]);
  const WOBBLE_SCALE = curve([0, 100, 290, 460, 720], [1.03, 1.13, 1.07, 1.03, 1]);

  /** A repeatable random series, so the pack's crinkles and seam look the same every time. */
  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // ---- the pack, drawn as SVG (230 x 330 units) ------------------------------------------------

  /** The pouch's outline: crimped (serrated) top and bottom seals, slightly uneven sides. */
  function outline(r) {
    const w = 230;
    const h = 330;
    const teeth = 38;
    const depth = 3.2;
    const step = (w - 4) / teeth;
    const pts = [];
    for (let i = 0; i <= teeth; i++) pts.push([2 + i * step, i % 2 ? 0 : depth]);
    for (let y = 26; y <= h - 26; y += 23) pts.push([w - 0.8 - r() * 1.8, y]);
    for (let i = teeth; i >= 0; i--) pts.push([2 + i * step, i % 2 ? h : h - depth]);
    for (let y = h - 26; y >= 26; y -= 23) pts.push([0.8 + r() * 1.8, y]);
    return "M" + pts.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L") + "Z";
  }

  /** Dark foil: a glossy graphite body, creased wrinkles that run down the puffed sides and fan
   * out from the crimps, two soft gloss bands, and the crimped seals with their ridges. */
  function foil(path, seed, light) {
    return `<clipPath id="s"><path d="${path}"/></clipPath>
<linearGradient id="b" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#26262a"/><stop offset=".5" stop-color="#0b0b0d"/><stop offset="1" stop-color="#18181b"/></linearGradient>
<linearGradient id="p" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".035" stop-color="#fff" stop-opacity=".04"/><stop offset=".11" stop-color="#000" stop-opacity=".42"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset=".89" stop-color="#000" stop-opacity=".42"/><stop offset=".965" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
<linearGradient id="e" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset=".09" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#fff" stop-opacity=".22"/><stop offset=".36" stop-color="#fff" stop-opacity=".05"/><stop offset=".64" stop-color="#fff" stop-opacity=".05"/><stop offset=".78" stop-color="#fff" stop-opacity=".22"/><stop offset=".91" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="et" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="eb" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="m"><rect width="230" height="330" fill="url(#e)"/><rect y="20" width="230" height="52" fill="url(#et)"/><rect y="258" width="230" height="52" fill="url(#eb)"/></mask>
<filter id="c" x="0" y="0" width="230" height="330" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feTurbulence type="turbulence" baseFrequency=".055 .014" numOctaves="3" seed="${seed}" result="t"/>
<feSpecularLighting in="t" surfaceScale="4.5" specularConstant="${light}" specularExponent="26" lighting-color="#fff"><feDistantLight azimuth="205" elevation="52"/></feSpecularLighting>
<feComponentTransfer><feFuncR type="gamma" exponent="1.7"/><feFuncG type="gamma" exponent="1.7"/><feFuncB type="gamma" exponent="1.7"/><feFuncA type="gamma" exponent="1.7"/></feComponentTransfer>
</filter>
<linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".085"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="w" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".7"/></filter>
<pattern id="r" width="4.2" height="30" patternUnits="userSpaceOnUse"><rect width="1.5" height="30" fill="#fff" fill-opacity=".1"/><rect x="2.2" width="1.1" height="30" fill="#000" fill-opacity=".4"/></pattern>`;
  }

  /** Creases that fan out from the crimped seals into the body, like a real filled pouch. */
  function creases(seed) {
    const r = seeded(seed);
    let d = "";
    for (const top of [true, false]) {
      for (let i = 0; i < 9; i++) {
        const x = 12 + r() * 206;
        const y0 = top ? 24 : 306;
        const len = 14 + r() * 30;
        const lean = (x - 115) / 115;
        const x1 = x + lean * len * 0.5 + (r() - 0.5) * 8;
        const y1 = top ? y0 + len : y0 - len;
        const cx = (x + x1) / 2 + (r() - 0.5) * 10;
        const cy = (y0 + y1) / 2;
        d += `M${x.toFixed(1)} ${y0}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      }
    }
    return `<g filter="url(#w)" fill="none" stroke-linecap="round"><path d="${d}" stroke="#000" stroke-opacity=".5" stroke-width="2.2" transform="translate(1.2 0)"/><path d="${d}" stroke="#fff" stroke-opacity=".2" stroke-width="1"/></g>`;
  }

  function foilBody(seed) {
    return `<rect width="230" height="330" fill="url(#b)"/>
<rect width="230" height="330" filter="url(#c)" mask="url(#m)"/>
<rect x="38" width="46" height="330" fill="url(#g)"/><rect x="150" width="30" height="330" fill="url(#g)" opacity=".7"/>
${creases(seed)}
<rect width="230" height="330" fill="url(#p)"/>
<rect width="230" height="21" fill="#1d1d20"/><rect width="230" height="21" fill="url(#r)"/>
<rect y="21" width="230" height="1.1" fill="#fff" fill-opacity=".26"/><rect y="22.1" width="230" height="3.5" fill="#000" fill-opacity=".45"/>
<rect y="309" width="230" height="21" fill="#1d1d20"/><rect y="309" width="230" height="21" fill="url(#r)"/>
<rect y="304.5" width="230" height="3.5" fill="#000" fill-opacity=".45"/><rect y="308" width="230" height="1.1" fill="#fff" fill-opacity=".22"/>`;
  }

  /** A four-point star in faceted silver, lit from the upper left, in a 100 x 100 box. The
   * default emblem. */
  function spark() {
    const C = "50 50";
    const tri = (a, b, fill) => `<path d="M${a}L${b}L${C}Z" fill="${fill}"/>`;
    return `${tri("50 3", "41 41", "url(#tp)")}${tri("50 3", "59 41", "url(#lf)")}
${tri("3 50", "41 41", "url(#st)")}${tri("3 50", "41 59", "url(#lf)")}
${tri("97 50", "59 41", "url(#lf)")}${tri("97 50", "59 59", "url(#rt)")}
${tri("50 97", "41 59", "url(#lf)")}${tri("50 97", "59 59", "url(#rt)")}
<path d="M50 3V97M3 50H97" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/>
<path d="M50 3L59 41L97 50L59 59L50 97L41 59L3 50L41 41Z" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".8" stroke-linejoin="round"/>`;
  }

  /** An isometric studded block (2 x 2 studs) in silver, in a 100 x 100 box (emblem "brick"). */
  function brick() {
    const stud = (x, y) =>
      `<path d="M${x - 9} ${y - 5}v5a9 4.5 0 0 0 18 0v-5z" fill="url(#sd)"/><ellipse cx="${x}" cy="${y - 5}" rx="9" ry="4.5" fill="url(#st)" stroke="#fff" stroke-opacity=".6" stroke-width=".6"/>`;
    return `<path d="M50 4 100 29 50 54 0 29z" fill="url(#tp)"/>
<path d="M0 29 50 54 50 99 0 74z" fill="url(#lf)"/>
<path d="M50 54 100 29 100 74 50 99z" fill="url(#rt)"/>
<path d="M0 29 50 54 100 29M50 54V99" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".9"/>
<path d="M50 4 100 29 100 74 50 99 0 74 0 29z" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".8"/>
${stud(50, 16.5)}${stud(25, 29)}${stud(75, 29)}${stud(50, 41.5)}`;
  }

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  /** A value read from CSS, safe inside a double-quoted SVG attribute. */
  const attr = (s) => esc(String(s)).replace(/"/g, "'");

  /** The small print at the bottom of the pack ("1 CARTE · ÉDITION 1"), its dots in the accent. */
  function edition(text, dot) {
    const t = text.toUpperCase();
    // A longer translation is squeezed to fit between the creases rather than spill off the pack.
    const fit = t.length * 7.4 > 184 ? ' textLength="184" lengthAdjust="spacingAndGlyphs"' : "";
    const parts = t.split("·").map((s) => esc(s.trim()));
    return `<text x="115" y="290" font-size="8" font-weight="600" letter-spacing="1.8" fill="#9aa0a8"${fit}>${parts.join(` <tspan fill="${attr(dot)}">·</tspan> `)}</text>`;
  }

  /** The big word on the foil, embossed in silver; a long one is squeezed to fit the pack. */
  function brandWord(text) {
    const t = esc(text.toUpperCase());
    const fit = text.length * 16.8 > 196 ? ' textLength="196" lengthAdjust="spacingAndGlyphs"' : "";
    return `<text x="115" y="194.2" font-size="24.5" font-weight="900" font-style="italic" letter-spacing=".3" fill="#000" fill-opacity=".7"${fit}>${t}</text>
<text x="115" y="193" font-size="24.5" font-weight="900" font-style="italic" letter-spacing=".3" fill="url(#ag)"${fit}>${t}</text>`;
  }

  /** The emblem above the word: "spark" (default), "brick", "none", or SVG markup of your own
   * drawn in a 100 x 100 box (the silver gradients #tp, #lf, #rt, #st, #sd and #ag are there). */
  function emblemSVG(kind) {
    if (kind === "none") return "";
    if (kind === "brick") return brick();
    if (typeof kind === "string" && kind.trim().startsWith("<")) return kind;
    return spark();
  }

  function frontSVG(path, look) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 330" width="230" height="330" preserveAspectRatio="none"><defs>${foil(path, 4, 1.05)}
<linearGradient id="tp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset="1" stop-color="#aab0b8"/></linearGradient>
<linearGradient id="lf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3a9b1"/><stop offset="1" stop-color="#5c6168"/></linearGradient>
<linearGradient id="rt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#70757c"/><stop offset="1" stop-color="#36393d"/></linearGradient>
<linearGradient id="st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#bfc4ca"/></linearGradient>
<linearGradient id="sd" x1="0" x2="1"><stop offset="0" stop-color="#7a8088"/><stop offset=".45" stop-color="#e3e6e9"/><stop offset="1" stop-color="#666b72"/></linearGradient>
<linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafbfc"/><stop offset=".55" stop-color="#bcc1c8"/><stop offset="1" stop-color="#868c95"/></linearGradient>
</defs>
<g clip-path="url(#s)">${foilBody(4)}</g>
<g transform="translate(76 70) scale(.78)">${emblemSVG(look.emblem)}</g>
<g font-family="${attr(look.font)}" text-anchor="middle">
${brandWord(look.brand)}
${edition(look.edition, look.accent)}
</g></svg>`;
  }

  /** The back is plain foil with the fin seal that closes a real pouch. */
  function backSVG(path) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 330" width="230" height="330" preserveAspectRatio="none"><defs>${foil(path, 9, 1)}
<pattern id="f" width="24" height="3.4" patternUnits="userSpaceOnUse"><rect width="24" height="1.2" fill="#fff" fill-opacity=".09"/></pattern></defs>
<g clip-path="url(#s)">${foilBody(9)}
<rect x="104" y="21" width="22" height="288" fill="#151517"/><rect x="104" y="21" width="22" height="288" fill="url(#f)"/>
<rect x="103" y="21" width="1.2" height="288" fill="#fff" fill-opacity=".28"/><rect x="126" y="21" width="3" height="288" fill="#000" fill-opacity=".55"/></g></svg>`;
  }

  /** The rough, refractive crinkles that light up while the seam glows (and on the torn halves). */
  function refractSVG(path) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 330" width="230" height="330" preserveAspectRatio="none"><defs><clipPath id="s"><path d="${path}"/></clipPath>
<filter id="c" x="0" y="0" width="230" height="330" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feTurbulence type="turbulence" baseFrequency=".05 .02" numOctaves="2" seed="21" result="t"/>
<feSpecularLighting in="t" surfaceScale="4" specularConstant="1.1" specularExponent="24" lighting-color="#fff"><feDistantLight azimuth="300" elevation="40"/></feSpecularLighting>
<feComponentTransfer><feFuncR type="gamma" exponent="1.5"/><feFuncG type="gamma" exponent="1.5"/><feFuncB type="gamma" exponent="1.5"/><feFuncA type="gamma" exponent="1.5"/></feComponentTransfer>
</filter></defs><g clip-path="url(#s)"><rect width="230" height="330" filter="url(#c)"/></g></svg>`;
  }

  /** The tear: a zig-zag line down the middle. Returns the diamonds of light drawn on it and the
   * points the two halves are cut along. */
  function tear(r) {
    let diamonds = "";
    const edge = [[115, 0]];
    let y = 9;
    let side = 1;
    while (y < 318) {
      const h = 11 + r() * 9;
      const w = 4 + r() * 5;
      const x = 115 + (r() - 0.5) * 3;
      diamonds += `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + w / 2).toFixed(1)} ${(y + h / 2).toFixed(1)}L${x.toFixed(1)} ${(y + h).toFixed(1)}L${(x - w / 2).toFixed(1)} ${(y + h / 2).toFixed(1)}Z`;
      edge.push([x + (side * w) / 2, y + h / 2]);
      side = -side;
      y += h + 1 + r() * 3;
    }
    edge.push([115, 330]);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 330" width="230" height="330" preserveAspectRatio="none"><defs>
<filter id="g" x="-60%" y="-5%" width="220%" height="110%"><feGaussianBlur stdDeviation="3.2"/></filter></defs>
<path d="${diamonds}" fill="#fff" filter="url(#g)"/>
<line x1="115" y1="7" x2="115" y2="324" stroke="#fff" stroke-width=".9" stroke-opacity=".85"/>
<path d="${diamonds}" fill="#fff"/></svg>`;
    const pct = (pts) => pts.map(([x, py]) => `${((x / 230) * 100).toFixed(2)}% ${((py / 330) * 100).toFixed(2)}%`).join(",");
    return {
      svg,
      left: `polygon(0% 0%,${pct(edge)},0% 100%)`,
      right: `polygon(100% 0%,${pct(edge)},100% 100%)`,
    };
  }

  /** Loads an SVG as an image (null if the browser refuses). */
  function loadSVG(svg) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
  }

  /** Draws layers (images or canvases, each with an opacity, bottom first) into a new canvas.
   * Baking the pack's SVGs this way means the browser never re-runs their filters (the foil's
   * crinkles, the seam's glow) while the pack moves. */
  function paint(layers, w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    for (const [src, alpha] of layers) {
      g.globalAlpha = alpha;
      g.drawImage(src, 0, 0, w, h);
    }
    return c;
  }

  /** A canvas as a blob URL, or null when the browser refuses. */
  function toURL(c) {
    return new Promise((resolve) => {
      try {
        c.toBlob((b) => resolve(b ? URL.createObjectURL(b) : null));
      } catch (_) {
        resolve(null);
      }
    });
  }

  /** The light corridor the card rises in: four lit walls from the card to the screen's corners. */
  function corridorSVG(W, H, L, T, R, B) {
    const wall = (id, x1, y1, x2, y2, a) =>
      `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#fff" stop-opacity="${a}"/><stop offset="1" stop-color="#fff" stop-opacity=".015"/></linearGradient>`;
    const line = (x1, y1, x2, y2) =>
      `<linearGradient id="l${x2}${y2}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><path d="M${x1} ${y1}L${x2} ${y2}" stroke="url(#l${x2}${y2})" stroke-width="1.2"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="none"><defs>
${wall("a", L, 0, 0, 0, 0.26)}${wall("b", R, 0, W, 0, 0.26)}${wall("c", 0, T, 0, 0, 0.17)}${wall("d", 0, B, 0, H, 0.12)}</defs>
<path d="M0 0L${L} ${T}L${L} ${B}L0 ${H}Z" fill="url(#a)"/>
<path d="M${W} 0L${R} ${T}L${R} ${B}L${W} ${H}Z" fill="url(#b)"/>
<path d="M0 0L${W} 0L${R} ${T}L${L} ${T}Z" fill="url(#c)"/>
<path d="M0 ${H}L${W} ${H}L${R} ${B}L${L} ${B}Z" fill="url(#d)"/>
${line(L, T, 0, 0)}${line(R, T, W, 0)}${line(L, B, 0, H)}${line(R, B, W, H)}</svg>`;
  }

  const TEMPLATE = `<div class="obp-bg" aria-hidden="true"></div>
<div class="obp-bloom" aria-hidden="true"></div>
<div class="obp-god" aria-hidden="true"></div>
<div class="obp-corr" aria-hidden="true"></div>
<div class="obp-rays" aria-hidden="true"></div>
<div class="obp-cardwrap" aria-hidden="true"><div class="obp-cardglow"></div><div class="obp-card"><div class="obp-card-face"></div><div class="obp-card-rim"></div><div class="obp-card-veil"></div><div class="obp-card-rimw"></div></div></div>
<div class="obp-cam" aria-hidden="true"><div class="obp-glow"></div><div class="obp-fly"><div class="obp-pack">
<div class="obp-side obp-side-l"></div><div class="obp-side obp-side-r"></div><div class="obp-face obp-back"></div><div class="obp-inside"></div>
<div class="obp-face obp-front"><div class="obp-refract"></div><div class="obp-sheen"></div><div class="obp-seam"></div></div>
<div class="obp-half obp-half-l"></div><div class="obp-half obp-half-r"></div></div></div><div class="obp-column"></div></div>
<canvas class="obp-fx" aria-hidden="true"></canvas>
<div class="obp-laser" aria-hidden="true"><i class="obp-laser-line"></i><i class="obp-laser-head"></i></div>
<div class="obp-hit" role="button" tabindex="-1"></div>
<div class="obp-ui"><div class="obp-head"><p class="obp-title"></p><p class="obp-hint"></p></div>
<div class="obp-chev" aria-hidden="true"><i><svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="2.6"/></svg></i></div>
<button type="button" class="obp-open"></button></div>`;

  let count = 0;

  function mount(stage, options) {
    const o = options || {};
    const labels = {
      title: "Ta surprise est à l'intérieur",
      hint: "Touche le paquet pour l'ouvrir",
      open: "Ouvrir",
      edition: "1 carte · édition 1",
      brand: "Booster",
    };
    // Copy with a missing key keeps the default rather than printing "undefined".
    for (const k of Object.keys(labels)) {
      const v = o.labels && o.labels[k];
      if (typeof v === "string" && v.trim()) labels[k] = v;
    }
    const fn = (f) => (typeof f === "function" ? f : noop);
    const sfx = fn(o.sfx);
    const haptic = fn(o.haptic);
    const drone = fn(o.drone);
    const onOpened = fn(o.onOpened);
    const reduced = typeof o.reduced === "boolean" ? o.reduced : !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    // A sound or a vibration that fails must never stop the show.
    const call = (f, ...args) => {
      try {
        return f(...args);
      } catch (_) {
        return undefined;
      }
    };

    const id = ++count;
    if (getComputedStyle(stage).position === "static") stage.style.position = "relative";
    const root = document.createElement("div");
    root.className = "obp";
    root.innerHTML = TEMPLATE;
    const q = (c) => root.querySelector(".obp-" + c);
    const el = {
      bg: q("bg"), bloom: q("bloom"), god: q("god"), corr: q("corr"), rays: q("rays"),
      cardwrap: q("cardwrap"), cardglow: q("cardglow"), card: q("card"), veil: q("card-veil"), rimw: q("card-rimw"),
      cam: q("cam"), glow: q("glow"), fly: q("fly"), pack: q("pack"), front: q("front"), back: q("back"),
      sideL: q("side-l"), sideR: q("side-r"), inside: q("inside"), refract: q("refract"), sheen: q("sheen"), seam: q("seam"),
      halfL: q("half-l"), halfR: q("half-r"), column: q("column"), fx: q("fx"),
      laser: q("laser"), line: q("laser-line"), head: q("laser-head"), hit: q("hit"),
      ui: q("ui"), words: q("head"), title: q("title"), hint: q("hint"), open: q("open"),
    };
    const card = el.card;
    q("card-face").innerHTML = o.cardHTML || "";
    // Until the reveal, nothing in the card can be reached: a Tab into the hidden card would
    // also scroll the stage and shift the whole scene.
    el.cardwrap.setAttribute("inert", "");
    el.title.textContent = labels.title;
    el.hint.textContent = labels.hint;
    el.hint.id = "obp-hint-" + id;
    el.open.textContent = labels.open;
    el.hit.setAttribute("aria-label", `${labels.open} · ${labels.title}`);
    el.hit.setAttribute("aria-describedby", el.hint.id);

    let alive = true;
    let resolveOpened;
    const opened = new Promise((resolve) => (resolveOpened = resolve));
    let W = 0;
    let H = 0;
    let pw = 0;
    let ph = 0;
    let cw = 0;
    let ch = 0;
    let cy0 = 0;
    let cy1 = 0;
    let cardY = 0;
    let camY = 0;
    let dpr = 1;
    let Q = 1;
    let rebake = noop;
    let corrKey = "";

    /** Sizes from the stage (read only here, on mount and on resize). */
    function layout() {
      W = stage.clientWidth || window.innerWidth;
      H = stage.clientHeight || window.innerHeight;
      const wordsH = el.words.offsetHeight || 44;
      ph = Math.min(330, H * 0.4, (W * 0.6 * 330) / 230);
      pw = (ph * 230) / 330;
      cy0 = H * 0.47;
      cy1 = Math.min(H * 0.6, H - 80 - (ph * ARMED) / 2);
      cw = Math.min(240, W * 0.66, (H * 0.46 * 240) / 336);
      ch = (cw * 336) / 240;
      cardY = H * 0.48;
      camY = cy1 + ph * 0.1;
      const thick = (14 * pw) / 230;
      const top = cy1 - (ph * ARMED) / 2;
      const v = root.style;
      const px = (name, value) => v.setProperty(name, value.toFixed(1) + "px");
      // Chrome rasters anything seen through a perspective at one pixel per CSS pixel, which
      // looks soft on sharp screens. So the pack is built Q times bigger and scaled back down.
      // Safari rasters at screen resolution anyway: it keeps Q = 1 and saves memory.
      Q = /Apple/.test(navigator.vendor || "") ? 1 : clamp(Math.round(window.devicePixelRatio || 1), 1, 3);
      v.setProperty("--obp-q", String(Q));
      px("--obp-w", W);
      px("--obp-h", H);
      px("--obp-pw", pw);
      px("--obp-ph", ph);
      px("--obp-t", thick);
      px("--obp-cy0", cy0);
      px("--obp-gs", ph * 1.9);
      px("--obp-colw", pw * 0.95);
      px("--obp-colb", cy1 + ph * 0.25);
      px("--obp-gy", camY + (top - camY) * 1.3);
      px("--obp-cw", cw);
      px("--obp-ch", ch);
      px("--obp-cardy", cardY);
      px("--obp-rs", Math.hypot(W, H) * 1.6);
      px("--obp-hx", W / 2 - (pw * ARMED) / 2 - 10);
      px("--obp-hy", top - 10);
      px("--obp-hw", pw * ARMED + 20);
      px("--obp-hh", ph * ARMED + 20);
      // The words sit at 17% of the height, but always clear of the chevron above the pack (a
      // phone on its side has no room for both: the chevron, only a hint, gives way).
      const ty = Math.min(Math.max(24, H * 0.17), top - 64 - wordsH);
      px("--obp-ty", Math.max(8, ty));
      root.classList.toggle("obp-tight", ty < 8);
      px("--obp-chy", top - 38);
      v.setProperty("--obp-camo", `${(W / 2).toFixed(1)}px ${camY.toFixed(1)}px`);
      // The card keeps its own size, so it still looks right if the page moves it out of the stage.
      card.style.width = cw.toFixed(1) + "px";
      card.style.height = ch.toFixed(1) + "px";
      // Inside the pack, lengths are in its own (Q times bigger) units.
      el.front.style.transform = `translateZ(${((thick * Q) / 2).toFixed(2)}px)`;
      el.back.style.transform = `rotateY(180deg) translateZ(${((thick * Q) / 2).toFixed(2)}px)`;
      el.sideL.style.transform = `rotateY(-90deg) translateZ(${((pw * Q) / 2).toFixed(2)}px)`;
      el.sideR.style.transform = `rotateY(90deg) translateZ(${((pw * Q) / 2).toFixed(2)}px)`;
      halfZ = (thick / 2 + 0.5) * Q;
      persp = Math.max(900, ph * 3.2);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      el.fx.width = Math.round(W * dpr);
      el.fx.height = Math.round(H * dpr);
      dirty = true;
      rebake();
      const key = [W, H, cw, ch].map(Math.round).join(",");
      if (key !== corrKey) {
        corrKey = key;
        const L = W / 2 - cw * 0.515;
        const R = W / 2 + cw * 0.515;
        const T = cardY - 4 - ch * 0.515;
        const B = cardY - 4 + ch * 0.515;
        v.setProperty("--obp-corr", svgURL(corridorSVG(Math.round(W), Math.round(H), L.toFixed(1), T.toFixed(1), R.toFixed(1), B.toFixed(1))));
      }
    }

    let halfZ = 7;
    let persp = 1000;
    let dirty = false;

    const shape = outline(seeded(7));
    const cut = tear(seeded(3));
    // The theme, read once from where the pack sits (the foil is baked into images below).
    const theme = (name) => {
      try {
        return getComputedStyle(stage).getPropertyValue(name).trim();
      } catch (_) {
        return "";
      }
    };
    const display = theme("--ob-font-display");
    const look = {
      brand: labels.brand,
      edition: labels.edition,
      emblem: o.emblem,
      accent: theme("--ob-accent") || "#ff6a2b",
      font: display ? `${display}, ${FONT}` : FONT,
    };
    const svgs = { front: frontSVG(shape, look), back: backSVG(shape), refr: refractSVG(shape), seam: cut.svg };
    root.style.setProperty("--obp-mask", svgURL(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 330" width="230" height="330" preserveAspectRatio="none"><path d="${shape}"/></svg>`));
    el.halfL.style.clipPath = cut.left;
    el.halfR.style.clipPath = cut.right;

    stage.appendChild(root);
    layout();

    // Set when the keyboard or the button opened the pack: focus was on something that goes away.
    let keyFocus = false;

    // While the pack is on screen a finger on it must never scroll or bounce the page behind it:
    // Safari applies its own page bounce despite touch-action, so moves are cancelled here and the
    // page's overscroll is switched off. Both are given back once the card is revealed.
    const html = document.documentElement;
    const overscrollBefore = html.style.overscrollBehavior;
    html.style.overscrollBehavior = "none";
    const holdPage = (e) => {
      if (phase !== "open" && phase !== "gone" && e.cancelable) e.preventDefault();
    };
    stage.addEventListener("touchmove", holdPage, { passive: false });
    let pageHeld = true;
    function freePage() {
      if (!pageHeld) return;
      pageHeld = false;
      stage.removeEventListener("touchmove", holdPage);
      html.style.overscrollBehavior = overscrollBefore;
    }

    function finish() {
      if (!alive) return;
      phase = "open";
      freePage();
      el.veil.remove();
      el.rimw.remove();
      el.cardwrap.removeAttribute("aria-hidden");
      el.cardwrap.removeAttribute("inert");
      // Hand focus to the card, so the keyboard is not left on nothing and a screen reader reads it.
      const active = document.activeElement;
      if (keyFocus && (!active || active === document.body || root.contains(active))) {
        card.tabIndex = -1;
        call(() => card.focus({ preventScroll: true }));
      }
      call(onOpened, card);
      resolveOpened(card);
    }

    let phase = "intro";
    let ro = null;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(() => alive && layout());
      ro.observe(stage);
    }

    // Reduced motion: no fly-in, spin or burst. The card is simply there.
    if (reduced) {
      root.classList.add("obp-still");
      Promise.resolve().then(finish);
      return {
        open: () => opened,
        destroy() {
          if (!alive) return;
          alive = false;
          if (ro) ro.disconnect();
          root.remove();
        },
      };
    }

    // ---- one clock for the whole show: it advances only while the stage is on screen ----------

    let T = 0;
    let last = -1;
    let raf = 0;
    let jobs = [];
    let visible = true;
    let docVisible = !document.hidden;

    function job(delay, dur, f, tag) {
      jobs.push({ at: T + delay, dur, f, tag, dead: false });
      kick();
    }
    const at = (delay, f, tag) => job(delay, 0, f, tag);
    const tween = (delay, dur, f, tag) => job(delay, dur, f, tag);
    const cancel = (tag) => jobs.forEach((j) => j.tag === tag && (j.dead = true));

    function runJobs() {
      for (const j of jobs.slice()) {
        if (!alive) return;
        if (j.dead || T < j.at) continue;
        if (!j.dur) {
          j.dead = true;
          j.f();
          continue;
        }
        const ms = Math.min(j.dur, T - j.at);
        if (ms >= j.dur) j.dead = true;
        j.f(ms / j.dur, ms);
      }
      jobs = jobs.filter((j) => !j.dead);
    }

    function kick() {
      if (!raf && alive && visible && docVisible) raf = requestAnimationFrame(frame);
    }
    function halt() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = -1;
    }
    function frame(now) {
      raf = 0;
      if (!alive) return;
      const dt = last < 0 ? 16.7 : clamp(now - last, 0, 64);
      last = now;
      T += dt;
      runJobs();
      if (!alive) return;
      sway(dt);
      stepParts(dt);
      render();
      drawParts();
      const busy = jobs.length || phase === "idle" || phase === "armed" || drag || parts.length || ring || dirty;
      if (busy && !raf) raf = requestAnimationFrame(frame);
      else if (!busy) last = -1;
    }

    let io = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible && docVisible) kick();
        else halt();
        syncDrone();
      });
      io.observe(root);
    }
    const onVisibility = () => {
      docVisible = !document.hidden;
      if (visible && docVisible) kick();
      else halt();
      syncDrone();
    };
    /** The drone hums only while the pack waits for the finger and can be seen: a hidden page or
     * a stage that left the screen goes quiet (the sound layer ends its drone too on a hidden
     * page), and the bed comes back with it. */
    function syncDrone() {
      const waiting = phase === "armed" ? !drag && root.classList.contains("obp-ui-on") : phase === "idle" && T >= DRONE_AT && !queued;
      if (waiting && visible && docVisible) startDrone();
      else stopDrone();
    }
    document.addEventListener("visibilitychange", onVisibility);

    // ---- what each frame draws ------------------------------------------------------------------

    const S = {
      rootOp: 0, bgOp: 1,
      fxk: 0.4, fyk: -0.1, fm: 0, fs: 0.25, fblur: 0, float: 0, punch: 0, packVis: true,
      rx: 9, ry: SPIN(0), rz: -6, jz: 0, jit: 0, squash: 1,
      gEnv: 0, faceOp: 1, halfOp: 0, inOp: 0, inSx: 1, inSy: 1, halfA: 0, halfFall: 0,
      seamOp: 0, seamSy: 0, refr: 0,
      colOp: 0, colSx: 0.3, colSy: 0.25,
      camS: 1, bloomOp: 0, bloomS: 1, godOp: 0, corrOp: 0, raysOp: 0,
      cardOp: 0, cardYk: 1, cardS: 0.92, cardR: 0, cardFl: 0, cardBlur: 0, veil: 1, rimW: 0, cgOp: 0.85, cgS: 1, cardDone: false,
      lop: 0, lx: 0, ly: 0, lhs: 1,
    };
    const sw = { x: 0, y: 0, z: 0 };
    let swayAmp = 0;
    let swayTarget = 0;

    /** The idle sway (a tiny 3D drift) and a slow float, eased in and out with the target. */
    function sway(dt) {
      swayAmp += (swayTarget - swayAmp) * (1 - Math.exp(-dt / 260));
      const k = 2 * Math.PI * T;
      sw.y = swayAmp * Math.sin(k / 3400);
      sw.x = swayAmp * 0.6 * Math.sin(k / 4300 + 1.3);
      sw.z = swayAmp * 0.22 * Math.sin(k / 5200 + 0.4);
      S.float = (swayAmp / 2.6) * 2.5 * Math.sin(k / 2900);
      S.punch *= Math.exp(-dt / 90);
    }

    const cache = new Map();
    function put(node, prop, value) {
      let c = cache.get(node);
      if (!c) cache.set(node, (c = {}));
      if (c[prop] === value) return;
      c[prop] = value;
      node.style[prop] = value;
    }

    /** Opacity, and hidden outright at 0, so the browser keeps no pixels for what is not seen. */
    function show(node, op) {
      put(node, "opacity", n3(op));
      put(node, "visibility", op > 0 ? "visible" : "hidden");
    }

    const packTop = () => cy1 - (ph * ARMED) / 2;
    const packBottom = () => cy1 + (ph * ARMED) / 2;
    const cardLow = () => H * 0.8 + ch * 0.46 - cardY;

    function render() {
      put(root, "opacity", n3(S.rootOp));
      // The screen-sized light layers are hidden outright whenever they are at 0: on a phone each
      // one is megabytes of pixels the browser would otherwise keep for nothing. Those that
      // appear in one frame are first shown at 0.001 a little before (see cutOpen).
      show(el.bg, S.bgOp);
      // The fly-in's offset is a share of a phone-sized stage: on a wide screen a share of the
      // whole width would start the pack far off at the edge (phones are unchanged).
      const fx = S.fxk * Math.min(W, 480);
      const fy = S.fyk * Math.min(H, 900) + S.fm * (cy1 - cy0) + S.float;
      const fs = S.fs * (1 + 0.012 * S.punch);
      put(el.fly, "transform", `translate3d(${n2(fx)}px,${n2(fy)}px,0) scale(${n3(fs)})`);
      put(el.fly, "filter", S.fblur > 0.05 ? `blur(${n2(S.fblur)}px)` : "none");
      put(el.fly, "visibility", S.packVis ? "visible" : "hidden");
      const jx = S.jit ? (Math.random() - 0.5) * 2 * S.jit : 0;
      const jy = S.jit ? (Math.random() - 0.5) * 2 * S.jit : 0;
      const ry = S.ry + sw.y;
      const down = Q > 1 ? ` scale3d(${n3(1 / Q)},${n3(1 / Q)},${n3(1 / Q)})` : "";
      put(
        el.pack,
        "transform",
        `perspective(${persp.toFixed(0)}px) translate3d(${n2(jx)}px,${n2(jy)}px,0) rotateX(${n2(S.rx + sw.x)}deg) rotateY(${n2(ry)}deg) rotateZ(${n2(S.rz + sw.z + S.jz)}deg) scaleY(${n3(S.squash)})${down}`,
      );
      // The backlight flares when the pack is edge-on.
      const edge = Math.pow(Math.abs(Math.sin(rad(S.ry))), 2);
      // Kept drawn (at 0.001) through the intro, so the fly-in's first frame does not stall on it.
      const glow = clamp(S.gEnv * (0.38 + 0.62 * edge), 0, 1);
      show(el.glow, phase === "intro" ? Math.max(0.001, glow) : glow);
      put(el.glow, "transform", `translate3d(${n2(fx)}px,${n2(fy)}px,0) scale(${n3((0.45 + 0.55 * S.fs) * (0.9 + 0.34 * edge))})`);
      put(el.sheen, "transform", `translate3d(${n2((Math.sin(rad(ry)) * pw * 0.9 + sw.y * 5) * Q)}px,0,0)`);
      show(el.front, S.faceOp);
      show(el.back, S.faceOp);
      show(el.sideL, S.faceOp);
      show(el.sideR, S.faceOp);
      put(el.seam, "opacity", n3(S.seamOp));
      put(el.seam, "transform", `scaleY(${n3(S.seamSy)})`);
      put(el.refract, "opacity", n3(S.refr));
      show(el.inside, S.inOp);
      if (S.inOp) put(el.inside, "transform", S.inSy === 1 ? "none" : `scale(${n3(S.inSx)},${n3(S.inSy)})`);
      show(el.halfL, S.halfOp);
      show(el.halfR, S.halfOp);
      if (S.halfOp) {
        const a = S.halfA + S.halfFall * 30;
        const dx = S.halfFall * pw * 1.15 * Q;
        const dy = S.halfFall * ph * 1.6 * Q;
        put(el.halfL, "transform", `translate3d(${n2(-dx)}px,${n2(dy)}px,${n2(halfZ)}px) rotateZ(${n2(-a)}deg) rotateY(${n2(a * 1.3)}deg)`);
        put(el.halfR, "transform", `translate3d(${n2(dx)}px,${n2(dy)}px,${n2(halfZ)}px) rotateZ(${n2(a)}deg) rotateY(${n2(-a * 1.3)}deg)`);
      }
      show(el.column, S.colOp);
      put(el.column, "transform", `scale(${n3(S.colSx)},${n3(S.colSy)})`);
      put(el.cam, "transform", S.camS === 1 ? "none" : `scale(${n3(S.camS)})`);
      show(el.bloom, S.bloomOp);
      put(el.bloom, "transform", `scale(${n3(S.bloomS)})`);
      show(el.god, S.godOp);
      put(el.god, "transform", `scale(${n3(1.08 - 0.08 * S.godOp)})`);
      show(el.corr, S.corrOp);
      show(el.rays, S.raysOp);
      if (!S.cardDone) {
        show(el.cardwrap, S.cardOp);
        const y = S.cardYk * cardLow() + S.cardFl;
        put(el.cardwrap, "transform", `translate3d(0,${n2(y)}px,0) rotate(${n2(S.cardR)}deg) scale(${n3(S.cardS)})`);
        put(card, "filter", S.cardBlur > 0.05 ? `blur(${n2(S.cardBlur)}px)` : "none");
        put(el.veil, "opacity", n3(S.veil));
        put(el.rimw, "opacity", n3(S.rimW));
      }
      put(el.cardglow, "opacity", n3(S.cgOp));
      put(el.cardglow, "transform", `scale(${n3(S.cgS)})`);
      show(el.laser, S.lop);
      if (S.lop > 0) {
        put(el.line, "transform", `translate3d(${n2(S.lx - 1)}px,0,0) scaleY(${n3(Math.max(0, S.ly) / H)})`);
        put(el.head, "transform", `translate3d(${n2(S.lx)}px,${n2(S.ly)}px,0) scale(${n3(S.lhs)})`);
      }
    }

    // ---- particles: foil debris, sparks, sparkles and the shockwave (one canvas) ---------------

    const ctx = el.fx.getContext("2d");
    let parts = [];
    let ring = null;

    function sparks(x, y, n) {
      for (let i = 0; i < n; i++) {
        parts.push({ k: "spark", x, y, vx: rand(-260, 260), vy: rand(-330, 60), age: 0, life: rand(220, 420), r: rand(0.7, 1.6) });
      }
    }

    function debris() {
      const oy = camY + (packTop() - camY) * 1.3;
      const spread = pw * ARMED * 1.3 * 0.2;
      for (let i = 0; i < 96; i++) {
        const a = rand(-Math.PI * 0.94, -Math.PI * 0.06);
        const sp = rand(240, 980);
        const big = Math.random() < 0.12 ? 2.1 : 1;
        const size = rand(2, 6.5) * big;
        const pts = [];
        const corners = Math.random() < 0.5 ? 3 : 4;
        for (let c = 0; c < corners; c++) {
          const ang = (c / corners) * Math.PI * 2 + rand(-0.5, 0.5);
          const rr = size * rand(0.45, 1);
          pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr * rand(0.25, 0.6)]);
        }
        parts.push({
          k: "flake", x: W / 2 + rand(-spread, spread), y: oy + rand(-6, ph * 0.45), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          rot: rand(0, 6.3), vr: rand(-9, 9), flip: rand(0, 6.3), vf: rand(6, 20), pts, size, age: -rand(0, 60), life: rand(1300, 2100), tone: rand(0.35, 1),
        });
      }
    }

    function stars(x0, y0) {
      const left = x0 - cw * 0.53;
      const top = y0 - ch * 0.53;
      const w = cw * 1.06;
      const h = ch * 1.06;
      const per = 2 * (w + h);
      const delays = [0, 90, 170, 280, 370, 490, 590, 700, 820, 930];
      delays.forEach((delay, i) => {
        // Spread them around the edge (golden-ratio steps), then push each a little outwards.
        const d = ((i * 0.381966 + 0.13) % 1) * per;
        let spot = [left + d, top, 0, -1];
        if (d >= w + h + w) spot = [left, top + h - (d - w - h - w), -1, 0];
        else if (d >= w + h) spot = [left + w - (d - w - h), top + h, 0, 1];
        else if (d >= w) spot = [left + w, top + (d - w), 1, 0];
        const off = rand(2, 14);
        parts.push({ k: "star", x: spot[0] + spot[2] * off, y: spot[1] + spot[3] * off, age: -delay, life: rand(300, 500), size: rand(7, 16), spin: rand(-0.4, 0.4) });
      });
    }

    function twinkles(x, y0, y1) {
      for (let i = 0; i < 11; i++) {
        parts.push({ k: "star", x: x + rand(-5, 5), y: lerp(y0, y1, Math.random()), age: -rand(0, 160), life: rand(280, 520), size: rand(3, 6.5), spin: 0 });
      }
    }

    function shockwave(x, y) {
      const dust = [];
      for (let i = 0; i < 90; i++) dust.push({ a: rand(0, 6.283), f: rand(0.86, 1.07), s: rand(0.6, 1.7), al: rand(0.25, 1) });
      ring = { x, y, age: 0, dur: 950, r0: Math.max(cw, ch) * 0.62, r1: Math.hypot(W, H) * 0.85, dust };
    }

    function stepParts(dt) {
      if (!parts.length && !ring) return;
      const s = dt / 1000;
      const drag = Math.exp(-s * 1.7);
      for (const p of parts) {
        p.age += dt;
        if (p.age < 0) continue;
        if (p.k === "flake") {
          p.vx *= drag;
          p.vy = p.vy * drag + 150 * s;
          p.x += p.vx * s;
          p.y += p.vy * s;
          p.rot += p.vr * s;
          p.flip += p.vf * s;
        } else if (p.k === "spark") {
          p.vy += 900 * s;
          p.x += p.vx * s;
          p.y += p.vy * s;
        }
      }
      parts = parts.filter((p) => p.age < p.life);
      if (ring && (ring.age += dt) >= ring.dur) ring = null;
      dirty = true;
    }

    function star(x, y, r) {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.fill();
    }

    function drawParts() {
      if (!dirty) return;
      dirty = parts.length > 0 || !!ring;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.fx.width, el.fx.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const p of parts) {
        if (p.age < 0) continue;
        const t = p.age / p.life;
        if (p.k === "flake") {
          const a = (p.age < 80 ? p.age / 80 : 1) * (t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1);
          const turn = Math.cos(p.flip);
          const lit = Math.round(255 * (0.28 + 0.72 * p.tone * Math.abs(Math.sin(p.flip + 0.6))));
          // Fast pieces leave a short streak behind them (motion blur).
          const speed = Math.hypot(p.vx, p.vy);
          if (speed > 420) {
            const k = Math.min(0.03, speed * 0.00003);
            ctx.globalCompositeOperation = "lighter";
            ctx.strokeStyle = `rgba(255,255,255,${(a * 0.32 * p.tone).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.8, p.size * 0.45);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * k, p.y - p.vy * k);
            ctx.stroke();
          }
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = `rgba(${lit},${lit},${Math.min(255, lit + 6)},${a.toFixed(3)})`;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(Math.max(0.12, Math.abs(turn)), 1);
          ctx.beginPath();
          ctx.moveTo(p.pts[0][0], p.pts[0][1]);
          for (let i = 1; i < p.pts.length; i++) ctx.lineTo(p.pts[i][0], p.pts[i][1]);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (p.k === "spark") {
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = `rgba(255,255,255,${(1 - t).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, 6.283);
          ctx.fill();
        } else if (p.k === "star") {
          // A four-point sparkle that grows and shrinks again (0 -> 1 -> 0).
          const g = Math.sin(Math.PI * t);
          const r = p.size * g;
          if (r < 0.3) continue;
          ctx.globalCompositeOperation = "lighter";
          const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.3);
          halo.addColorStop(0, `rgba(255,255,255,${(0.45 * g).toFixed(3)})`);
          halo.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 1.3, 0, 6.283);
          ctx.fill();
          ctx.fillStyle = `rgba(255,255,255,${Math.min(1, 0.4 + g).toFixed(3)})`;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.spin * t);
          star(0, 0, r);
          ctx.restore();
        }
      }
      if (ring) {
        const t = ring.age / ring.dur;
        const r = lerp(ring.r0, ring.r1, out3(t));
        const a = 0.5 * Math.pow(1 - t, 1.3);
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, r, 0, 6.283);
        ctx.stroke();
        for (const d of ring.dust) {
          ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a * d.al * 1.6).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(ring.x + Math.cos(d.a) * r * d.f, ring.y + Math.sin(d.a) * r * d.f, d.s, 0, 6.283);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";
    }

    // ---- 1-3: fade in, fly in, spin, settle, wait for the finger ------------------------------

    let droneStop = null;
    function startDrone() {
      if (droneStop || !alive) return;
      const stop = call(drone);
      droneStop = typeof stop === "function" ? stop : noop;
    }
    function stopDrone() {
      if (!droneStop) return;
      const stop = droneStop;
      droneStop = null;
      call(stop);
    }

    let queued = false;

    function intro() {
      tween(0, 300, (p) => (S.rootOp = p));
      at(350, () => call(sfx, "whoosh"));
      const F = 380;
      tween(F, 300, (p) => {
        const e = out3(p);
        S.fxk = lerp(0.4, 0, e);
        S.fyk = lerp(-0.1, 0, e);
        S.fs = lerp(0.25, 1, e);
        S.fblur = 7 * Math.pow(1 - p, 1.6);
        S.gEnv = e;
      });
      tween(F, 1500, (p, ms) => {
        S.ry = SPIN(ms);
        const k = 1 - out3(p);
        S.rx = 9 * k;
        S.rz = -6 * k;
      });
      tween(F + 300, 1200, (p) => (S.gEnv = lerp(1, 0.5, p)));
      THUMPS.forEach((ms) =>
        at(F + ms, () => {
          call(sfx, "thump");
          call(haptic, "thump");
          S.punch = 1;
        }),
      );
      at(F + 1500, () => {
        phase = "idle";
        swayTarget = 2.6;
      });
      at(2250, () => {
        call(sfx, "crinkle");
        tween(0, 240, (p) => (S.squash = 1 - 0.018 * Math.sin(Math.PI * p)));
      });
      // It moves down and closer while the grey backdrop goes pure black (with a touch of blur).
      tween(2600, 500, (p) => {
        const e = inOut(p);
        S.fm = e;
        S.fs = lerp(1, ARMED, e);
        S.fblur = 3.2 * Math.sin(Math.PI * p);
        S.bgOp = 1 - e;
        S.gEnv = 0.5 * (1 - out3(p));
      });
      at(DRONE_AT, syncDrone);
      at(3100, arm);
    }

    function showUI(on) {
      root.classList.toggle("obp-ui-on", on);
    }

    function arm() {
      if (phase !== "idle") return;
      phase = "armed";
      el.hit.tabIndex = 0;
      if (queued) {
        auto();
        return;
      }
      showUI(true);
      syncDrone();
    }

    // ---- 4: the laser follows the finger down the pack ---------------------------------------

    let drag = null;
    const noTick = { tick: noop };
    let dragTick = noTick;
    if (typeof o.armDrag === "function") {
      const t = call(o.armDrag, el.hit);
      if (t && typeof t.tick === "function") dragTick = t;
    }
    /** Gives back what armDrag put on the drag surface (obFeel lays a switch over it that would
     * otherwise keep catching taps meant for the card). */
    function dropDrag() {
      const t = dragTick;
      dragTick = noTick;
      if (typeof t.destroy === "function") call(() => t.destroy());
    }

    function crackle() {
      call(sfx, "crackle");
      call(haptic, "tick");
      call(() => dragTick.tick());
      sparks(S.lx, S.ly, 5);
      kick();
    }

    el.hit.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      // A tap while the pack is still arriving: it opens as soon as it has settled.
      if (phase === "intro" || phase === "idle") {
        auto();
        return;
      }
      if (phase !== "armed" || drag) return;
      if (e.pointerType === "mouse") e.preventDefault();
      try {
        el.hit.setPointerCapture(e.pointerId);
      } catch (_) {
        // Capture is a comfort: without it the drag still works while the finger stays on the pack.
      }
      const box = root.getBoundingClientRect();
      drag = { id: e.pointerId, top: box.top, y0: e.clientY - box.top, x0: e.clientX, yLast: e.clientY, moved: false, dist: 0, last: 0, p: 0 };
      cancel("back");
      swayTarget = 0;
      showUI(false);
      S.lop = 1;
      S.lx = W / 2;
      S.ly = clamp(drag.y0, packTop() + 4, packBottom() - 4);
      S.lhs = 1;
      kick();
    });

    el.hit.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const y = e.clientY - drag.top;
      drag.dist = Math.max(drag.dist, Math.hypot(e.clientX - drag.x0, y - drag.y0));
      if (!drag.moved && drag.dist > 3) {
        drag.moved = true;
        stopDrone();
      }
      drag.p = Math.max(0, (y - drag.y0) / (ph * ARMED));
      S.ly = clamp(y, packTop() + 4, packBottom() - 4);
      S.lhs = 1 + 0.55 * clamp(drag.p / OPEN_AT, 0, 1);
      const now = performance.now();
      if (drag.moved && now - drag.last >= 80 && Math.abs(e.clientY - drag.yLast) > 2) {
        drag.last = now;
        drag.yLast = e.clientY;
        crackle();
      }
    });

    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      // Far enough, or the laser already sits at the bottom of the pack (a finger that started
      // low cannot travel 55% of the pack before the screen ends).
      const far = drag.p >= OPEN_AT || (drag.p >= 0.25 && S.ly >= packBottom() - 5);
      // A tap (a finger that barely moved) opens it too: the laser then cuts down by itself.
      // This is the gesture the hint asks for; dragging down still works for those who try it.
      const tap = drag.dist < 12;
      drag = null;
      if (e.type === "pointerup" && far) cutOpen();
      else if (e.type === "pointerup" && tap) auto();
      else springBack();
    };
    el.hit.addEventListener("pointerup", release);
    el.hit.addEventListener("pointercancel", release);
    el.hit.addEventListener("lostpointercapture", release);

    /** Let go too early: the laser slides back up and the hint returns. */
    function springBack() {
      const from = S.ly;
      tween(0, 260, (p) => {
        S.ly = lerp(from, packTop() + 4, out3(p));
        S.lop = 1 - p;
      }, "back");
      at(380, () => {
        if (phase !== "armed" || drag) return;
        swayTarget = 2.6;
        showUI(true);
        syncDrone();
      }, "back");
    }

    /** The button, the keyboard and open(): the laser cuts down the pack by itself, then it opens. */
    function auto() {
      if (phase === "intro" || phase === "idle") {
        // It opens as soon as it is ready; the hint's drone has nothing to wait for.
        queued = true;
        stopDrone();
        return opened;
      }
      if (phase !== "armed" || drag) return opened;
      phase = "cutting";
      keyFocus = root.contains(document.activeElement);
      el.hit.tabIndex = -1;
      showUI(false);
      stopDrone();
      swayTarget = 0;
      const a = packTop() + 6;
      const b = packBottom() - 8;
      S.lop = 1;
      S.lx = W / 2;
      S.ly = a;
      S.lhs = 1;
      let next = 0;
      tween(0, 480, (p, ms) => {
        S.ly = lerp(a, b, inOut(p));
        S.lhs = 1 + 0.55 * p;
        if (ms >= next) {
          next += 80;
          crackle();
        }
      });
      at(500, cutOpen);
      return opened;
    }

    el.open.addEventListener("click", auto);
    el.hit.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      auto();
    });

    // ---- 5-6: tear, light, burst, card rise, snap ---------------------------------------------

    function cutOpen() {
      if (phase === "opening" || phase === "open" || !alive) return;
      phase = "opening";
      el.hit.tabIndex = -1;
      // Hidden, not just pointer-events:none, so nothing laid over it can catch taps on the card.
      el.hit.style.pointerEvents = "none";
      el.hit.style.visibility = "hidden";
      dropDrag();
      showUI(false);
      // The drag instructions no longer apply: a screen reader must not find them after the reveal
      // (inert, not aria-hidden, which would hide the "Ouvrir" button while it may still hold focus).
      el.ui.setAttribute("inert", "");
      stopDrone();
      swayTarget = 0;
      // Show the torn halves, the light inside and the burst's light at an invisible opacity, so
      // the browser has them drawn before the burst needs them.
      S.halfOp = 0.001;
      S.inOp = 0.001;
      S.colOp = 0.001;
      S.bloomOp = 0.001;
      S.godOp = 0.001;
      const warm = (v) => Math.max(0.001, v);
      const lineX = S.lx;
      const lineY = S.ly;
      // The laser goes out and leaves a few sparkle points behind.
      tween(0, 90, (p) => (S.lop = 1 - p));
      twinkles(lineX, packTop() + 6, lineY);
      // A jolt, and the seam of light opens from top to bottom.
      at(50, () => call(haptic, "tap"));
      tween(50, 320, (p) => (S.jz = 3 * Math.exp(-p * 3.2) * Math.sin(p * Math.PI * 4.5)));
      tween(50, 130, (p) => {
        S.seamOp = p;
        S.seamSy = out3(p);
      });
      tween(50, 200, (p) => (S.refr = 0.45 * p));
      // The light column rises from the seam for about a second, with the riser.
      at(70, () => call(sfx, "riser", { ms: 1000 }));
      tween(70, 1050, (p) => {
        const e = out3(p);
        S.colOp = 0.12 + 0.78 * in2(p);
        S.colSx = lerp(0.3, 1.15, e);
        S.colSy = lerp(0.25, 1, e);
        S.refr = lerp(0.45, 0.85, p);
        S.jit = 1.3 * in2(p);
      });
      // BURST: the halves rip apart in a V, white floods in, the camera punches in, debris flies.
      at(1120, () => {
        call(sfx, "burst");
        call(haptic, "heavy");
        S.faceOp = 0;
        S.halfOp = 1;
        S.inOp = 1;
        S.seamOp = 0;
        S.refr = 0;
        S.jit = 0;
        S.jz = 0;
        debris();
      });
      tween(1120, 70, (p) => (S.camS = lerp(1, 1.3, out3(p))));
      tween(1120, 60, (p) => (S.bloomOp = warm(p)));
      tween(1120, 90, (p) => (S.godOp = warm(0.9 * p)));
      tween(1120, 180, (p) => (S.halfA = 9 * out3(p)));
      tween(1300, 1050, (p) => (S.halfA = 9 + 3 * out3(p)));
      tween(1120, 120, (p) => (S.colOp = lerp(0.9, 1, p)));
      tween(1270, 700, (p) => (S.colOp = 1 - inOut(p)));
      at(1160, () => call(sfx, "pad"));
      tween(1450, 800, (p) => {
        const e = inOut(p);
        S.bloomOp = 1 - e;
        S.bloomS = lerp(1, 0.72, e);
        S.godOp = 0.9 * (1 - e);
      });
      // The halves fall off the bottom corners; the white card waits low.
      at(1700, () => (S.cardOp = 0.001));
      at(2250, () => (S.cardOp = 1));
      // As the halves fall away, the light inside sinks into the waiting card (fading it in place
      // would leave a flat grey slab on screen for a few frames).
      tween(2330, 300, (p) => {
        const e = inOut(p);
        S.inSy = 1 - 0.95 * e;
        S.inSx = 1 - 0.22 * e;
        S.inOp = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
      });
      tween(2350, 400, (p) => (S.halfFall = in2(p)));
      at(2760, () => {
        S.packVis = false;
        // The halves set their own visibility, so they must be hidden themselves.
        S.halfOp = 0;
        S.camS = 1;
        S.corrOp = 0.001;
      });
      // The card rises to the centre in its light corridor, hovers and grows, its edges bloom.
      tween(2850, 400, (p) => {
        const e = out3(p);
        S.cardYk = 1 - e;
        S.cardS = lerp(0.92, 1, e);
      });
      at(2950, () => call(sfx, "sweep"));
      tween(2950, 400, (p) => (S.corrOp = warm(out3(p))));
      tween(3350, 700, (p) => {
        const e = inOut(p);
        S.cardS = lerp(1, 1.03, e);
        S.cardFl = -4 * e;
      });
      at(4150, () => (S.raysOp = 0.001));
      tween(4150, 300, (p) => {
        S.cardBlur = 6.5 * in2(p);
        S.cgOp = lerp(0.85, 1, p);
        S.cgS = lerp(1, 1.16, p);
      });
      at(4480, snap);
    }

    /** SNAP: the card is crisp with a white border, the veil fades, it wobbles; ~80 ms of
     * silence, then the biggest hit, the shockwave and the sparkles. */
    function snap() {
      S.cardBlur = 0;
      S.veil = 0.85;
      S.rimW = 1;
      S.corrOp = 0;
      S.cgOp = 0.7;
      S.cgS = 1.04;
      tween(0, 250, (p) => (S.raysOp = Math.max(0.001, out3(p))));
      tween(80, 300, (p) => (S.veil = 0.85 * (1 - out3(p))));
      tween(80, 720, (p, ms) => {
        S.cardR = WOBBLE(ms);
        S.cardS = WOBBLE_SCALE(ms);
        S.cardFl = lerp(-4, 0, out3(p));
      });
      at(150, () => {
        call(sfx, "impact");
        call(haptic, "success");
      });
      at(170, () => shockwave(W / 2, cardY));
      at(220, () => stars(W / 2, cardY));
      tween(220, 480, (p) => (S.rimW = 1 - p));
      at(370, () => call(sfx, "sparkle"));
      tween(0, 1000, (p) => (S.cgOp = lerp(0.7, 0.3, p)));
      at(820, () => {
        S.cardDone = true;
        put(el.cardwrap, "transform", "none");
        put(card, "filter", "none");
        finish();
      });
    }

    // ---- the pack's art, baked to bitmaps at the size it shows, then the show starts -------------

    let blobs = [];
    let bakedH = 0;
    let started = false;
    // The torn halves show the front with its rough crinkles half lit ("half").
    function useArt(urls) {
      const plain = { half: `${svgURL(svgs.refr)}, ${svgURL(svgs.front)}` };
      for (const k of ["front", "back", "refr", "seam", "half"]) {
        root.style.setProperty("--obp-" + k, urls && urls[k] ? `url("${urls[k]}")` : plain[k] || svgURL(svgs[k]));
      }
    }
    function bakeArt() {
      const h = Math.round(Math.min(1400, ph * ARMED * Math.min(3, window.devicePixelRatio || 1)));
      const w = Math.round((h * 230) / 330);
      bakedH = h;
      const names = Object.keys(svgs);
      const urls = {};
      const made = {};
      const stale = () => !alive || h !== bakedH;
      // One picture at a time, so the main thread never stalls for long.
      const step = (k, layers) => () => {
        if (stale()) return null;
        try {
          made[k] = paint(layers(), w, h);
        } catch (_) {
          return null;
        }
        return toURL(made[k]).then((u) => (urls[k] = u));
      };
      // Decode each bitmap before use, so the first frame that shows it does not stall.
      const decode = (u) => {
        const im = new Image();
        im.src = u;
        return im.decode ? im.decode().catch(noop) : null;
      };
      return Promise.all(names.map((n) => loadSVG(svgs[n])))
        .then((imgs) => {
          if (imgs.some((i) => !i)) return null;
          const steps = names.map((n, i) => step(n, () => [[imgs[i], 1]]));
          steps.push(step("half", () => [[made.front, 1], [made.refr, 0.5]]));
          return steps.reduce((chain, f) => chain.then(f), Promise.resolve());
        })
        .then(() => Promise.all(Object.values(urls).filter(Boolean).map(decode)))
        .then(() => {
          const fresh = Object.values(urls).filter(Boolean);
          if (stale()) return fresh.forEach((u) => URL.revokeObjectURL(u));
          useArt(urls);
          const old = blobs;
          blobs = fresh;
          // Let the new pictures land before the old ones go.
          setTimeout(() => old.forEach((u) => URL.revokeObjectURL(u)), 1000);
        });
    }
    rebake = () => bakedH && ph * ARMED * Math.min(3, window.devicePixelRatio || 1) > bakedH * 1.3 && bakeArt();
    const go = () => {
      if (started || !alive) return;
      started = true;
      intro();
    };
    bakeArt().then(go, go);
    // If baking is slow, start anyway with the SVGs; the bitmaps swap in when they are ready.
    setTimeout(() => {
      if (started) return;
      if (!blobs.length) useArt(null);
      go();
    }, 600);

    return {
      open: auto,
      destroy() {
        if (!alive) return;
        alive = false;
        // open() after this does nothing (its promise never settles).
        phase = "gone";
        halt();
        jobs = [];
        parts = [];
        stopDrone();
        dropDrag();
        freePage();
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        root.remove();
        blobs.forEach((u) => URL.revokeObjectURL(u));
        blobs = [];
      },
    };
  }

  window.obPack = { mount };
})();
