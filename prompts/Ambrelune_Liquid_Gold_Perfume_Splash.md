Build **Ambrelune**, a perfume house that sells six ambers, one for each face of the moon. The idea behind everything: **the stopper of the flacon is a small moon, gilded on one side, black on the other. Turn it to a night and the amber underneath, and the whole page, follow.** One real-time 3D scene fills the screen and stays there; scrolling drives it like a film that can stop anywhere, run backwards, and never looks like a slideshow.

What the visitor sees and does:

1. **The first seconds.** A dark maroon room, a shaft of warm light from the top right, slow veils of smoke. The lamps come up on a flacon of thick cut glass, and a ribbon of liquid amber flows in from the top right, passes behind the neck, winds round the glass and sweeps past the lens at the bottom left, out of focus. Headline at the left: "Wear tonight's *moon.*"
2. **The moon is real.** The page works out how old the moon is tonight, turns the stopper to that phase and opens with the amber of that night. Drag the stopper: it turns through thirty nights, and liquid, ribbon, smoke, light and accent colour glide to another amber.
3. **Close to the stopper.** While this page passes, the moon lives a whole month and all six ambers go by.
4. **It rises, passes over, sets.** Head, heart and base notes. The key light crosses the glass like a moon crossing the sky, and the three rows light up one after the other.
5. **Six ambers.** The other five flacons rise and stand on an arc, each with its own night on the stopper. The one under the pointer grows and lights up, the others go dark. Choose one.
6. **Which number is yours?** 1 to 290 on a slider, cut into the thick glass foot of the flacon while you drag.
7. **The plunge.** A bowl of glowing amber rises. The flacon tilts and falls in: a crown of liquid with nineteen jets that end in beads, rings, drops. Everything depends on the scroll, so the splash can be held in mid-air.
8. **The last drop.** The rebound throws one drop. It stays in the air, swells, and turns out to be a moon of amber. "No. 187 is *waiting.*"

It must run at a steady 60 fps or more (on an Apple M5 one picture of 2732 × 1536 takes 4 to 7 ms). Never fake motion with a low frame rate, an image sequence or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no controls, no loaders, no post-processing library.

Files: `index.html`, `css/style.css`, `js/main.js` (scroll, camera, choices), `js/nights.js`, `js/light.js`, `js/glass.js` (the flacon), `js/moon.js` (stopper, collar), `js/ink.js` (engraving), `js/ribbon.js`, `js/air.js`, `js/pool.js`, `js/gfx.js` (the picture), `js/copy.js`, `js/sound.js`, `js/pace.js`.

One unit is one centimetre, y up. The flacon stands at y = 0, its cut body is 4 high, the centre of the moon is at 5.16. Everything advances from one `tick(dt)` with `dt` capped at 50 ms.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/ambrelune/` (link to the files or download them into the same paths). 0.8 MB in all.

| File | What it is |
|---|---|
| `assets/moon.webp` | 1024², grey. The full moon, straight on. The disc has a radius of .47 of the picture; its edge is continued outwards. |
| `assets/smoke1.webp` | 1920 × 1080, grey. Long silky veils, fading at both ends. |
| `assets/smoke2.webp` | 1600 × 900, grey. A few separate curls. |
| `assets/molten.webp` | 1280². Molten amber from above; only its green channel is used, as brightness. Wrap: mirrored repeat. |
| `fonts/lune.woff2`, `fonts/lune-i.woff2` | Display face, roman and italic: headlines, names, numbers, the engraving. |
| `fonts/corps.woff2` | Text face. |

## 3. The six nights

```js
// Six nights of the moon, six ambers. sig: what a centimetre of the liquid takes from red, green, blue; glow: what it gives back; card: the lamp hidden behind it.
export const NIGHTS = [
  { n: 1, name: 'Noire', ink: 1, price: 390, sig: [2.1, 4.4, 5.6], glow: [.040, .010, .005], card: [2.0, 1.0, .5], tint: [.80, .27, .11], deep: [.0095, .0032, .0034], hex: '#e08a5e' },
  { n: 4, name: 'Cil', ink: 0.06, price: 320, sig: [.06, .22, .72], glow: [.20, .14, .06], card: [1.75, 1.15, .74], tint: [1, .70, .40], deep: [.0165, .0088, .0062], hex: '#f1d29b' },
  { n: 8, name: 'Quartier', ink: 0.04, price: 340, sig: [.07, .92, 3.0], glow: [.46, .13, .012], card: [2.3, 1.25, .60], tint: [1, .42, .12], deep: [.0185, .0050, .0054], hex: '#f2a02c' },
  { n: 15, name: 'Pleine', ink: 0.04, price: 360, sig: [.03, .50, 2.0], glow: [.62, .25, .034], card: [2.1, 1.35, .70], tint: [1, .56, .20], deep: [.0190, .0074, .0044], hex: '#ffcf5e' },
  { n: 19, name: 'Rousse', ink: 0, price: 360, sig: [.16, 2.0, 3.2], glow: [.42, .045, .014], card: [2.6, 1.15, .56], tint: [1, .24, .09], deep: [.0215, .0040, .0054], hex: '#f2662f' },
  { n: 26, name: 'Cendrée', ink: 0.1, price: 380, sig: [1.15, 1.45, 1.85], glow: [.050, .036, .027], card: [1.75, 1.22, .92], tint: [.70, .50, .40], deep: [.0105, .0078, .0082], hex: '#c4a592' },
];
// how far the moon has walked from the sun, in days since the new moon (Meeus, main terms: right to a few hours)
export const MONTH = 29.530588853;
export const ageAt = (ms) => { const T = (ms / 864e5 + 2440587.5 - 2451545) / 36525, r = Math.PI / 180, D = (297.8501921 + 445267.1114034 * T) * r, M = (357.5291092 + 35999.0502909 * T) * r, m = (134.9633964 + 477198.8675055 * T) * r; const e = D / r + 6.289 * Math.sin(m) - 2.1 * Math.sin(M) + 1.274 * Math.sin(2 * D - m) + .658 * Math.sin(2 * D) + .214 * Math.sin(2 * m) + .11 * Math.sin(D); return ((e % 360) + 360) % 360 / 360 * MONTH; };
export const nightOf = (age) => Math.min(30, Math.floor(age) + 1);
// each amber answers for the nights around its own
export const amberOf = (night) => night < 3 || night > 28 ? 0 : night < 6 ? 1 : night < 11 ? 2 : night < 17 ? 3 : night < 23 ? 4 : 5;
export const phaseOf = (night) => night < 2 || night > 29 ? 0 : night < 7 ? 1 : night < 9 ? 2 : night < 14 ? 3 : night < 17 ? 4 : night < 22 ? 5 : night < 24 ? 6 : 7;
// the next evening on which the moon is n nights old
export const nextNight = (n, now) => { for (let d = 1; d < 40; d++) { const t = new Date(now + d * 864e5); t.setHours(21, 0, 0, 0); if (nightOf(ageAt(t.getTime())) === n) return t; } return new Date(now + 29 * 864e5); };
```

The moon of night *n* turns to `ballTurn(n) = π − (n − .5) / 29.53 · 2π` about the vertical axis (local +z is the middle of the gilded half), minus the turn of the flacon itself, so new moon shows black, full moon shows gold, and a waxing moon is lit from the right. All colours of the page (liquid, glow, smoke, room, `--a` in CSS) are kept once as "the current look" and glide to the chosen night with `1 − e^(−3.4·dt)`, twice as fast while the month passes.

## 4. One studio for everything

Glass, gold, black lacquer and liquid all reflect the same five lamps, written as boxes of light in world directions. No environment map.

```js
import * as THREE from 'three';
// The studio: every glass, gold and liquid surface looks up the same lamps, in world directions. No image, only boxes of light.
export const LIGHT = `
uniform vec3 uKey, uCool, uDark, uAmb, uKeyD; uniform float uPow;
float lamp(vec3 d, vec3 c, vec2 h, float s) { float k = dot(d, c); if (k <= .02) return 0.; vec3 r = normalize(cross(vec3(0., 1., .001), c)), u = cross(c, r); vec2 q = abs(vec2(dot(d, r), dot(d, u)) / k) - h; vec2 i = clamp((q + h) / h, 0., 1.); return smoothstep(s, -s, q.x) * smoothstep(s, -s, q.y) * (1.25 - .75 * dot(i * i, vec2(.4, .6))); }
vec3 env(vec3 d, float s) {
  vec3 c = uDark * (.35 + .65 * smoothstep(-.6, .9, d.y)) + uAmb * (.10 + .9 * pow(max(-d.y, 0.), 1.6));
  float a = lamp(d, uKeyD, vec2(.52, .34), .05 + s);                 // the big one, high on the right, a little behind
  float b = lamp(d, vec3(.8944, .1000, .4359), vec2(.10, .95), .035 + s);                 // a tall strip, right and in front
  float e = lamp(d, vec3(-.8780, .0700, -.4735), vec2(.12, 1.25), .035 + s);               // the cool strip on the left
  float f = lamp(d, vec3(-.3500, .8300, .4343), vec2(.42, .10), .05 + s);                 // a bar above the lens
  float g = lamp(d, vec3(-.6200, .1600, -.7681), vec2(.13, .50), .06 + s);                // warm, behind on the left
  c += uKey * (a * 3.0 + b * 2.0 + f * 1.3 + g * 1.4) + uCool * e * 1.5 * (.18 + .82 * smoothstep(-.45, .75, d.y));
  return c * uPow;
}
float fresnel(float c, float eta) { float s = eta * eta * (1. - c * c); if (s >= 1.) return 1.; float k = sqrt(1. - s), a = (eta * c - k) / (eta * c + k), b = (eta * k - c) / (eta * k + c); return .5 * (a * a + b * b); }
`;
// one set of lamps, shared by every material: move it once, everything follows
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const LAMPS = { uKey: { value: V(1.0, .74, .46) }, uCool: { value: V(.62, .80, 1.0) }, uDark: { value: V(.020, .0075, .0085) }, uAmb: { value: V(.34, .13, .028) }, uPow: { value: 1 }, uKeyD: { value: V(.7071, .5657, -.4243) } };
export const lightU = () => LAMPS;
```

`uAmb` is the light from below: `glow · .62`, up to `glow · 2.1` when the bowl is there. For the ribbon it is only (.12, .045, .010), so that the liquid keeps its dark core.

## 5. The flacon, ray by ray

This is the heart of the page. The body is a convex solid cut by 30 planes. The mesh is only that solid (its outline is a true edge, so MSAA works); the pixel shader follows the ray of every pixel through up to nine surfaces: in through a facet, through 1.52 glass, into an oval hollow, through 1.36 liquid or air, across the level of the liquid, out again or totally reflected. Beer–Lambert absorption makes the colour.

```js
export const B = { hx: 1.5, hz: .95, h: 4.0, ball: 5.16, rb: .92, cx: 1.10, cz: .60, cy0: .74, cy1: 3.62, fx: 1.02, fy0: .30, fy1: 3.50 };
const rad = Math.PI / 180, PL = [];
{ const { hx, hz, h } = B, add = (x, y, z, w) => { const l = Math.hypot(x, y, z); PL.push([x / l, y / l, z / l, w / l]); }, four = (x, y, z, w) => { for (const a of [1, -1]) for (const b of [1, -1]) add(a * x, y, b * z, w); };
  const side = (deg, cut) => { const s = Math.sin(deg * rad), c = Math.cos(deg * rad); four(s, 0, c, hx * s + hz * c - cut); };
  add(0, 0, 1, hz); add(0, 0, -1, hz); add(1, 0, 0, hx); add(-1, 0, 0, hx); add(0, 1, 0, h); add(0, -1, 0, 0);
  side(20, .20); side(46, .42);
  // shoulders and foot: [tilt, how much is cut]
  for (const [s, y0, k] of [[1, h, [.62, .50, .80]], [-1, 0, [.26, .22, .34]]]) { const t = s > 0 ? 38 : 40, S = Math.sin(t * rad), Cc = Math.cos(t * rad), top = s > 0 ? h : 0; add(0, s * S, Cc, hz * Cc + s * S * top - k[0] * S); add(0, s * S, -Cc, hz * Cc + s * S * top - k[0] * S); add(Cc, s * S, 0, hx * Cc + s * S * top - k[1] * S); add(-Cc, s * S, 0, hx * Cc + s * S * top - k[1] * S); const q = 40 * rad, sx = Math.sin(q), cz = Math.cos(q); four(sx * Cc, s * S, cz * Cc, (hx * sx + hz * cz - .30) * Cc + s * S * top - k[2] * S * .72); }
}
const f = (v) => { const s = (Math.abs(v) < 1e-7 ? 0 : v).toFixed(5); return s; }, list = PL.map((p) => `P(vec3(${f(p[0])}, ${f(p[1])}, ${f(p[2])}), ${f(p[3])})`).join(' ');
```

```js
export const GLASS_FS = `precision highp float;
varying vec3 vL, vW; uniform vec3 uC, uUp, uSig, uGlow, uCard, uFwd, uRight, uTop; uniform mat4 uM, uVP; uniform mat3 uR; uniform sampler2D tBack, tInk, tNum, tGold; uniform vec4 uCell; uniform float uInk, uLevel, uLit, uNum, uFill, uPool, uPoolY, uPoolR, uClip, uT; uniform vec3 uPoolC;
${LIGHT}
const float NG = 1.52, NL = 1.36; const vec3 GS = vec3(.030, .034, .046), AU = vec3(1.0, .70, .32);
// leaving the cut solid: nearest plane ahead; near an edge the two normals melt together, like a polished edge
void leave(vec3 p, vec3 d, out float t, out vec3 n) { float t2 = 1e3; vec3 n2 = vec3(0., 1., 0.); t = 1e3; n = n2;
#define P(q, w) { float e = dot(q, d), s = e > 1e-5 ? max((w - dot(q, p)) / e, 0.) : 1e3; if (s < t) { t2 = t; n2 = n; t = s; n = q; } else if (s < t2) { t2 = s; n2 = q; } }
${list}
#undef P
  float k = max(0., 1. - (t2 - t) * dot(n2, d) / .035); n = normalize(mix(n, n2, .5 * k * k)); }
void enter(vec3 p, vec3 d, out float t, out vec3 n) { float t2 = -1e3; vec3 n2 = vec3(0., 1., 0.); t = -1e3; n = n2;
#define P(q, w) { float e = dot(q, d); if (e < -1e-5) { float s = (w - dot(q, p)) / e; if (s > t) { t2 = t; n2 = n; t = s; n = q; } else if (s > t2) { t2 = s; n2 = q; } } }
${list}
#undef P
  float k = max(0., 1. - (t2 - t) * dot(n2, d) / .035); n = normalize(mix(n, n2, .5 * k * k)); }
// the hollow: an oval tube closed by a round bottom and a domed top
const vec3 OV = vec3(${f(1 / B.cx)}, 0., ${f(1 / B.cz)}), EL = vec3(${f(1 / 1.62)}, ${f(1 / ((B.cy1 - B.cy0) / 2))}, ${f(1 / 1.02)}); const float YC = ${f((B.cy0 + B.cy1) / 2)};
void hollow(vec3 p, vec3 d, out float a, out float b, out vec3 na, out vec3 nb) {
  vec3 o = p * OV, r = d * OV; float A = dot(r, r) + 1e-7, H = dot(o, r), D = H * H - A * (dot(o, o) - 1.); vec3 q = (p - vec3(0., YC, 0.)) * EL, w = d * EL; float A2 = dot(w, w), H2 = dot(q, w), D2 = H2 * H2 - A2 * (dot(q, q) - 1.);
  if (D < 0. || D2 < 0.) { a = 1e3; b = -1e3; na = nb = vec3(0., 1., 0.); return; } D = sqrt(D); D2 = sqrt(D2); float a1 = (-H - D) / A, b1 = (-H + D) / A, a2 = (-H2 - D2) / A2, b2 = (-H2 + D2) / A2; a = max(a1, a2); b = min(b1, b2);
  float ka = smoothstep(-.10, .10, a2 - a1), kb = smoothstep(-.10, .10, b1 - b2); na = normalize(mix(normalize((o + r * a) * OV), normalize((q + w * a) * EL), ka)); nb = normalize(mix(normalize((o + r * b) * OV), normalize((q + w * b) * EL), kb)); }
vec3 gold(vec3 w, vec3 n, float s) { vec3 r = reflect(w, n); return AU * env(r, .10 + s); }
bool ball(vec3 p, vec3 d, out vec3 c) { vec3 o = p - vec3(0., ${f(B.ball)}, 0.); float b = dot(o, d), k = b * b - dot(o, o) + ${f(B.rb * B.rb)}; if (k < 0. || b > 0.) return false; vec3 n = normalize(o + d * (-b - sqrt(k))); c = gold(uR * d, uR * n, .10) * .75; return true; }
// what a ray sees once it has left the glass
vec3 room(vec3 p, vec3 d, float wet, float vein) {
  vec3 c, w = uR * d; if (d.y > .05 && ball(p, d, c)) return c; float a = dot(w, uFwd); c = env(w, .02); vec3 q = (uM * vec4(p, 1.)).xyz;
  if (a > .12) { vec4 s = uVP * vec4(q + w * (6.5 / max(a, .3)), 1.); vec2 u = s.xy / s.w * .5 + .5; vec2 o = abs(u - .5); c = mix(c, textureLod(tBack, clamp(u, .003, .997), 0.).rgb, smoothstep(.12, .45, a) * smoothstep(.56, .44, max(o.x, o.y))); vec2 g = vec2(dot(w, uRight) - .13, dot(w, uTop) - .05); c += uCard * uLit * (exp(-dot(g * g, vec2(34., 9.))) + .22 * exp(-dot(g * g, vec2(3., 2.)))) * smoothstep(.12, .6, a) * mix(.035, 1., wet) * mix(1., .35 + 1.5 * vein, wet); }
  if (uPool > 0. && w.y < -.03) { float k = (uPoolY - q.y) / w.y; if (k > 0.) { vec2 g = q.xz + w.xz * k; float o = texture2D(tGold, g * .085 + .5).g; c = mix(c, uPoolC * (.12 + 1.5 * o * o), .85 * uPool * smoothstep(uPoolR, uPoolR - .4, length(g))); } }
  return c; }
float cutn(vec3 p) { vec2 u = (p.xy - vec2(-.80, .42)) / vec2(1.60, .40); if (uNum <= 0. || u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return 0.; return texture2D(tNum, u).r * uNum; }
float ink(vec3 p) { vec2 u = (p.xy - vec2(${f(-B.fx)}, ${f(B.fy0)})) / vec2(${f(2 * B.fx)}, ${f(B.fy1 - B.fy0)}); if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return 0.; float a = texture2D(tInk, uCell.xy + u * uCell.zw).r; return a; }
void main() { if (vW.y < uClip) discard;
  vec3 rd = normalize(vL - uC), n, p, col; float t; enter(uC, rd, t, n); p = uC + rd * t; vec3 w = uR * rd;
  float F = fresnel(max(-dot(rd, n), 0.), 1. / NG); vec3 r0 = reflect(rd, n), b0; col = F * (r0.y > .0 && ball(p, r0, b0) ? b0 : env(uR * r0, .012));
  vec3 thr = vec3(1. - F), d = refract(rd, n, 1. / NG); int m = 0; float path = 0., vein = -1.;
  if (p.z > ${f(B.hz - .004)}) { float a = ink(p); if (a > .003) { vec3 g = gold(w, normalize(uR * (n + .20 * vec3(dFdx(a), dFdy(a), 0.) * 3.)), -.04) * mix(.30, 1.25, uInk) + AU * mix(.010, .26, uInk); col = mix(col, g, a); thr *= 1. - a; } a = cutn(p); if (a > .003) { vec3 m = normalize(uR * (n + .5 * vec3(dFdx(a), dFdy(a), 0.) * 3.)), g = mix(env(reflect(w, m), .5) * .22 + vec3(.16, .15, .15) + uGlow * .5, gold(w, m, .02) * 1.2 + AU * .30, uFill); col = mix(col, g, a * .92); thr *= 1. - a * .92; } }
  for (int i = 0; i < 9; i++) {
    vec3 nc, nd; float a, b;
    if (m == 0) { leave(p, d, t, n); hollow(p, d, a, b, nc, nd);
      if (a > 1e-3 && a < t) { p += d * a; thr *= exp(-GS * a); bool wet = dot(uUp, p) < uLevel; float e = NG / (wet ? NL : 1.); F = fresnel(max(-dot(d, nc), 0.), e); vec3 r = refract(d, nc, e); if (F > .999) d = reflect(d, nc); else { col += thr * F * env(uR * reflect(d, nc), .05) * .5; thr *= 1. - F; d = r; m = wet ? 1 : 2; } }
      else { p += d * t; thr *= exp(-GS * t); if (p.z > ${f(B.hz - .004)}) { float k = ink(p); if (k > .003) { col += thr * k * AU * .05; thr *= 1. - k; } } F = fresnel(max(dot(d, n), 0.), NG); if (F < .999) { vec3 r = refract(d, -n, NG); col += thr * (1. - F) * room(p, r, 1. - exp(-1.6 * path), max(vein, 0.)); thr *= F; } d = reflect(d, -n); if (max(thr.r, max(thr.g, thr.b)) < .02) break; }
    } else { hollow(p, d, a, b, nc, nd); b = max(b, 0.); float e = dot(uUp, d), s = (uLevel - dot(uUp, p)) / (abs(e) < 1e-5 ? 1e-5 : e); bool cut = s > 1e-3 && s < b; t = cut ? s : b;
      if (m == 1) { path += t; vec3 k = exp(-uSig * t); if (vein < 0.) { vec3 c = p + d * t * .5; vec2 u = vec2(c.x + c.z * .4, c.y) * .23 + .5 + .02 * vec2(sin(c.y * 2.3 + uT * .31), sin(c.x * 2.9 - uT * .27)) + vec2(uT * .002, -uT * .0035); vein = texture2D(tGold, u).g; } col += thr * uGlow * uLit * (1. - k.g) * (.30 + 1.9 * vein * vein) * (.35 + .65 * smoothstep(3.6, .8, p.y)); thr *= k; } p += d * t;
      if (cut) { vec2 q = p.xz * OV.xz; float g = dot(q, q); vec3 up = normalize(uUp - vec3(q.x, 0., q.y) * smoothstep(.72, 1., g) * .9); n = e < 0. ? up : -up; float k = m == 1 ? NL : 1. / NL; F = fresnel(max(-dot(d, n), 0.), k); if (F > .55) { d = reflect(d, n); thr *= F; } else { col += thr * F * env(uR * reflect(d, n), .05) * .6; thr *= 1. - F; d = refract(d, n, k); m = 3 - m; } }
      else { n = -nd; float k = (m == 1 ? NL : 1.) / NG; F = fresnel(max(-dot(d, n), 0.), k); col += thr * F * env(uR * reflect(d, n), .05) * .5; thr *= 1. - F; d = refract(d, n, k); m = 0; } } }
  col += thr * env(uR * d, .2) * .5;
  gl_FragColor = vec4(col, 1.);
}`;
```

- `tBack` is a half-size picture of what stands behind (smoke and the part of the ribbon that is farther away than the flacon). A ray that leaves the glass looks it up where it would hit a plane 6.5 behind.
- `uCard` is a warm lamp exactly behind the liquid: photographers cut a card to the shape of the bottle. It only shines through rays that crossed liquid, so the thick glass stays dark and clear.
- `tInk` is one canvas with six cells (512 × 803 each): the phase of the night in a circle, AMBRELUNE, the name in italics, "extrait de parfum, 50 ml". On bright ambers it is dark bronze, on the black one it is bright gold (`uInk`).
- `tNum` is a small plate, "N° 187", redrawn on every change. Before the plunge it is frosted, afterwards filled with gold (`uFill`).
- The level of the liquid stays horizontal and leans when the flacon is moved: a damped spring per axis (stiffness 74, damping 3.4) driven by the acceleration, at most .32. `uLevel = 2.55 · up.y + .63`.
- Idle: ± .05 up and down, ± .045 rad, plus .16 rad after the pointer.

## 6. The stopper

A sphere of radius .92. The photograph is laid on the gilded half from the front and opened out a little (`sin(.74 · angle)`), so it is not stretched along the border. The black half is perfectly smooth.

```glsl
precision highp float; varying vec3 vN, vP, vO; uniform sampler2D tMoon; uniform float uLit, uDim; uniform mat4 modelMatrix; ${LIGHT}
    // the photograph of the disc, opened out a little so that its rim is not stretched along the border
    vec2 lay(vec3 o) { float t = acos(clamp(abs(o.z), 0., 1.)); return o.xy / max(length(o.xy), 1e-4) * sin(t * .74); }
    float H(vec2 u) { return textureLod(tMoon, u * .47 + .5, 2.2).r; }
    void main() { vec3 o = normalize(vO), v = normalize(vP - cameraPosition); float s = o.z, w = fwidth(s) + .002, g = smoothstep(-w, w, s), line = 1. - smoothstep(.006, .006 + w * 1.5, abs(s)); vec2 u = lay(o) * (s > 0. ? vec2(1.) : vec2(-1., 1.)); float e = .014, h = texture2D(tMoon, u * .47 + .5).r; vec3 gr = vec3((H(u + vec2(e, 0.)) - H(u - vec2(e, 0.))) * (s > 0. ? 1. : -1.), H(u + vec2(0., e)) - H(u - vec2(0., e)), 0.) / (2. * e); gr -= o * dot(gr, o);
      float lim = smoothstep(.0, .30, abs(s)); vec3 n = normalize(mat3(modelMatrix) * (o - gr * mix(.0, .017, g) * lim)); vec3 r = reflect(v, n); float f = pow(1. - max(-dot(v, n), 0.), 5.);
      vec3 F = mix(vec3(1.0, .69, .30), vec3(1.0, .90, .72), f), au; float al = mix(.10, 1.1, smoothstep(.34, .90, h)); au = F * ((env(r, .5) * .55 + env(r, .12) * .35 * h) * mix(.35, 1.1, h) + al * uKey * (.75 * pow(max(dot(n, vec3(.62, .60, .50)), 0.), 1.2) + .035));
      vec3 bk = env(r, .015) * (.045 + .95 * f) + vec3(.0016, .0010, .0012); vec3 c = mix(bk, au, g); c = mix(c, vec3(1.0, .72, .34) * env(r, .08) * 1.1, line * .8); c *= mix(.35, 1., smoothstep(-1., -.55, o.y)); gl_FragColor = vec4(c * uDim, 1.); }
```

Collar: a turned gold ring under it, `[radius, height above 4]` = (.60, 0) (.66, .02) (.68, .07) (.66, .12) (.58, .14) (.56, .17) (.56, .30) (.58, .34) (.54, .40) (.40, .44).

## 7. The liquid ribbon

A tube of 420 rings × 44 sides along a moving Catmull–Rom curve. Once per frame the processor spreads the rings evenly along the curve, carries a frame along without twisting and writes both into a 420 × 3 float texture; the vertex shader reads its ring with `texelFetch`. The section is never round, it has two soft lobes that twist along the flow, and swellings travel down it. The pixel shader treats the tube as a round thread of amber: reflect, refract in, find the far side, refract out, absorb. Folds are added to both sides, that is what makes it look like liquid and not like plastic.

```js
const VS = `precision highp float; precision highp sampler2D;
attribute float aI, aA; uniform sampler2D tPath; uniform float uT, uGrow; varying vec3 vN, vW, vT, vB, vF; varying float vR, vU, vZ, vA;
vec4 at(float i, int r) { return texelFetch(tPath, ivec2(int(clamp(i, 0., ${RINGS - 1}.)), r), 0); }
// the section is never round: two soft lobes twist along the flow, and slow swellings travel down it
float sect(float s, float a) { float k = a - s * .80 + uT * .5; return 1. + .27 * cos(2. * k + .5 * sin(s * .9 - uT * .7)) + .10 * cos(3. * k + s * .8 - uT * 1.1) + .07 * sin(s * 2.3 - uT * 2.4 + a) + .03 * sin(s * 5.3 - uT * 4.1 - 2. * a); }
vec3 P(float i, float a, out float r) { vec4 p = at(i, 0), n = at(i, 1), b = at(i, 2); r = p.w * mix(1., sect(n.w * min(1., .36 / max(p.w, .05)), a), min(1., .42 / max(p.w, .05))) * sqrt(clamp((uGrow * 420. - i) / 16., 0., 1.)); return p.xyz + r * (cos(a) * n.xyz + sin(a) * b.xyz); }
void main() { float r, q; vec3 p = P(aI, aA, r), da = P(aI, aA + .06, q) - P(aI, aA - .06, q), di = P(min(aI + 1., ${RINGS - 1}.), aA, q) - P(max(aI - 1., 0.), aA, q); vec4 c = at(aI, 1); vF = c.xyz; vB = at(aI, 2).xyz; vT = normalize(cross(c.xyz, vB)); vA = aA; vec3 m = cross(da, di); vN = dot(m, m) > 1e-14 ? normalize(m) : vT; vR = at(aI, 0).w; vU = c.w; vW = p; vec4 v = viewMatrix * vec4(p, 1.); vZ = -v.z; gl_Position = projectionMatrix * v; }`;
// folds that run with the flow, on the skin and again on the far side
export const LIQUID = `
uniform vec3 uSig, uGlow, uCard, uFwd, uRight, uTop, uBot; uniform float uLit, uDim, uT;
float skin(float a, float s) { float k = a - s * .80 + uT * .5, w = s - uT * 1.05; return .50 * sin(3. * k + 1.5 * sin(w * 1.25 + a)) + .30 * sin(5. * k - w * .9 + 2.2 * sin(w * .8 - a)) + .20 * sin(2. * k + w * 3.4 + 1.3 * sin(3. * k)) + .12 * sin(8. * k + w * 1.7 + 2. * sin(w * 2.1)); }
vec2 slope(float a, float s) { float h = skin(a, s); return vec2(skin(a + .05, s) - h, skin(a, s + .05) - h) / .05; }
vec3 amber(vec3 V, vec3 N0, vec3 T, vec3 Fn, vec3 Bn, vec3 W, float r, float a, float s, float soft, float k0) {
  vec2 g = slope(a, s) * k0; vec3 N = normalize(N0 - (g.x * normalize(cross(T, N0)) + g.y * r * 1.4 * T)); float c = max(-dot(V, N), .02), F = fresnel(c, 1. / 1.36); vec3 col = env(reflect(V, N), soft) * F, d = refract(V, N, 1. / 1.36), d2 = d - T * dot(d, T); float L = max(length(d2), .05), t = 2. * r * max(dot(-d2 / L, N0), .03) / L, tk = .62 * (1. - exp(-t / .62)); vec3 n2 = normalize(N0 * r + d2 * t); float a2 = atan(dot(n2, Bn), dot(n2, Fn)); g = slope(a2, s + dot(d, T) * t) * k0 * 1.25; n2 = normalize(n2 - (g.x * normalize(cross(T, n2)) + g.y * r * 1.4 * T)); vec3 k = exp(-uSig * tk * 1.25), o = refract(d, -n2, 1.36);
  if (dot(o, o) < .5) { o = reflect(d, -n2); k *= k * .9; }
  float q = dot(o, uFwd); vec2 h2 = vec2(dot(o, uRight) - .22, dot(o, uTop) - .16); vec3 seen = env(o, soft * 1.5) * 1.5 + uCard * uLit * .50 * exp(-dot(h2 * h2, vec2(16., 12.))) * smoothstep(-.1, .5, q);
  vec3 bo = uBot - W; float h = dot(bo, o); vec3 z = (bo - o * h) * vec3(1., .62, 1.); if (h > 0.) seen += uGlow * uLit * .8 * exp(-dot(z, z) * .8);
  col += (1. - F) * k * seen + uGlow * uLit * (1. - k.g) * .085; return col * uDim; }`;
const FS = (near) => `precision highp float; varying vec3 vN, vW, vT, vB, vF; varying float vR, vU, vZ, vA; uniform float uFocus, uNear; uniform vec2 uCut; ${LIGHT} ${LIQUID}
void main() { float coc = clamp((uFocus - vZ) / uNear, 0., 1.); ${near ? 'if (coc < .02) discard;' : 'if (vZ < uCut.x || vZ > uCut.y || coc > .30) discard;'} vec3 V = normalize(vW - cameraPosition), N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 c = amber(V, N, normalize(vT), normalize(vF), normalize(vB), vW, vR, vA, vU, .02 + coc * .2, .135 * (1. - .40 * coc)) * (1. + 1.2 * coc); gl_FragColor = vec4(c, ${near ? 'coc' : '1.'}); }`;
```

- Draw it three times: the part behind the flacon into the half-size picture; the same part again and the part in front into the main picture (split by the distance to the flacon, `uCut`); the part near the lens into a quarter-size target for the blur. `uFocus` = distance − 2.9, `uNear` = .40 · distance.
- Opening: `uGrow` 0 → 1 in 3.4 s, the tip is round (`sqrt`), the flacon lights up from 16 % when the ribbon passes behind it.
- 70 round drops travel with it, each at its own distance, .014 to .084 in radius.

The seven gestures and the way between them:

```js
// ---- the ribbon has seven gestures; between two of them every point leaves in its turn
function gestures() {
  const h = P.k.hero, X = h.X, z = h.D / 17.4, near_ = (a) => a.map((k) => k[2] > 2.6 ? [k[0], k[1], k[2] * z, k[3]] : k), G = {};
  const hero = [[8.5, 10.5, -6, .13], [6.4, 8.4, -5, .17], [4.4, 6.5, -4, .21], [1.6, 5.0, -2.9, .25], [-1.7, 4.1, -2.0, .28], [-2.9, 3.0, -.1, .30], [-2.3, 1.45, 1.8, .32], [.4, .52, 2.5, .34], [2.7, .2, .7, .34], [1.9, -.12, -1.7, .34], [-1.0, -.42, -2.2, .35], [-3.3, -.35, -.4, .36], [-3.6, .1, 2.61, .37], [-4.3, .85, 5.6, .38], [-5.6, 1.7, 8.3, .38], [-8.6, 2.2, 9.6, .40]];
  const up = tall ? 1 : 0, put = (a, x, y = 0, k = 1) => a.map((p) => [p[0] * k + x, p[1] + y, p[2] * (p[2] > 3 ? 1 : k), p[3]]);
  G.hero = near_(put(hero.map((k, i) => [k[0], k[1] + up * (i > 7 ? .55 : 0), k[2], k[3]]), X)); G.moon = near_(put(hero, P.k.moon.X, -.45, 1.22)); 
  G.rise = put([[13, -3.4, -5, .2], [9.6, -2.6, -4.4, .25], [6.6, -1.7, -3.4, .29], [3.6, -.9, -1.6, .32], [.9, -.75, 2.0, .34], [-1.9, -.3, 2.0, .34], [-3.0, .8, -.1, .33], [-1.8, 2.0, -2.2, .32], [1.0, 2.7, -2.4, .31], [2.4, 3.3, -.9, .29], [2.7, 4.2, .8, .25], [2.8, 5.1, 1.3, .21], [2.4, 5.8, 1.0, .16], [1.9, 5.8, .7, .11], [1.85, 5.4, .6, .07], [2.05, 5.2, .6, .015]].map((k, i) => [k[0], k[1] + up * (i < 6 ? .55 : 0), k[2], k[3]]), P.k.rise.X);
  G.six = Array.from({ length: 16 }, (_, i) => { const u = i / 15 * 2 - 1; return [u * (tall ? 13 : 19), 2.6 + 2.2 * Math.sin(i * .85 + 1) + u * 1.5, -8.5 + 1.6 * Math.cos(i * .7), .34]; });
  G.num = put([[8.5, 9.4, -6, .15], [6.8, 7.9, -5.4, .19], [5.0, 6.4, -4.8, .23], [3.2, 5.2, -4.0, .27], [1.0, 4.3, -3.6, .30], [-1.2, 3.6, -3.3, .32], [-2.6, 2.7, -2.7, .32], [-3.2, 1.6, -1.7, .32], [-3.1, .6, -.5, .32], [-2.5, -.2, .8, .31], [-1.2, -.62, 1.6, .31], [.8, -.72, 1.9, .31], [2.8, -.6, 1.3, .30], [4.4, -.9, .2, .29], [6.2, -1.7, -.8, .28], [8.8, -2.9, -1.6, .27]].map((k, i) => [k[0], k[1] + up * i * .12, k[2] - up * 1.6, k[3]]), P.k.num.X);
  const px = P.k.pool.X; G.pour = Array.from({ length: 16 }, (_, i) => { const u = i / 15; return [px + (tall ? 2.0 : 4.3) + 3.2 * Math.pow(1 - u, 3), mix(13, POOL_Y - 1.4, Math.pow(u, .8)), -2.6, mix(.30, .17, u)]; }); G.gone = Array.from({ length: 16 }, (_, i) => [px + (tall ? 2.0 : 4.3), POOL_Y - 1.2 - i * .16, -2.6, .02]); P.G = G;
}
const GK = [[0, 'hero'], [.35, 'hero'], [1.7, 'moon'], [2.6, 'moon'], [3.4, 'rise'], [4.1, 'rise'], [5.0, 'six'], [6.1, 'six'], [6.95, 'num'], [7.9, 'num'], [8.8, 'pour'], [9.15, 'pour'], [9.75, 'gone'], [99, 'gone']], KP = Array.from({ length: 16 }, () => [0, 0, 0, 0]);
function liquid(s) {
  let i = 0; while (i < GK.length - 2 && s > GK[i + 1][0]) i++; const A = P.G[GK[i][1]], Z = P.G[GK[i + 1][1]], u = (s - GK[i][0]) / (GK[i + 1][0] - GK[i][0]), fall = GK[i + 1][1] === 'gone', calm = s > 8.4 ? .25 : 1;
  for (let k = 0; k < 16; k++) { const t = fall ? S(u * 1.5 - (1 - k / 15) * .1) : S(u * 1.45 - k / 15 * .45), o = KP[k], a = A[k], b = Z[k], m = Math.min(1, k / 2) * calm; for (let q = 0; q < 4; q++) o[q] = mix(a[q], b[q], t); const far_ = 1 + Math.abs(a[2]) * .04; o[0] += m * far_ * .15 * Math.sin(clock * .47 + k * .9); o[1] += m * far_ * .17 * Math.sin(clock * .39 + k * 1.3 + 2); o[2] += m * .15 * Math.cos(clock * .43 + k * 1.1); }
  ribbon.set(KP);
}
```

## 8. The room

One full-screen shader at half size: a maroon glow behind the flacon, a shaft of light, three layers of the smoke photographs that fold slowly into each other.

```glsl
precision highp float; varying vec2 v; uniform sampler2D t1, t2; uniform float uT, uA, uSmoke, uShaft, uLow, uUp; uniform vec3 uTint, uDeep; uniform vec2 uC;
      float S(sampler2D t, vec2 u) { vec2 e = smoothstep(vec2(0.), vec2(.10), u) * smoothstep(vec2(0.), vec2(.10), 1. - u); return texture2D(t, u, .5).r * e.x * e.y; }
      vec2 fold(vec2 u, float k) { return u + k * vec2(sin(u.y * 5.1 + uT * .17) + .5 * sin(u.y * 11.3 - uT * .23 + u.x * 4.), sin(u.x * 4.3 - uT * .13) + .5 * sin(u.x * 9.1 + uT * .19)); }
      void main() { vec2 q = (v - uC) * vec2(uA, 1.); float r = length(q * vec2(.8, 1.)); vec3 c = uDeep * (.26 + .8 * exp(-r * r * 1.9)) + uTint * vec3(1., .62, .5) * .055 * exp(-r * r * 4.2);
        vec2 b = (v - vec2(1.02, 1.12)) * vec2(uA, 1.); float an = atan(-b.x, -b.y), d = length(b); float beam = exp(-pow((an - .86) / .20, 2.)) + .45 * exp(-pow((an - .58) / .06, 2.)) + .30 * exp(-pow((an - 1.13) / .05, 2.)); c += uTint * uShaft * beam * .115 * exp(-d * 1.15) * (.8 + .2 * sin(an * 60. + uT * .11));
        vec2 p = (v - vec2(.5, .5)) * vec2(uA, 1.); vec2 a1 = vec2(p.x * .46 + .52 - uT * .0016, (p.y - uUp * .55) * .82 + .60 + p.x * .12), a2 = vec2(-p.x * .40 + .50, (p.y - uUp * .38) * .74 + .35 - p.x * .16), a3 = vec2(p.x * .62 + .30, (p.y - uUp * .8) * 1.1 + .52);
        float s = S(t1, fold(a1, .022)) * .9 + S(t1, fold(a2, .03)) * .75 + S(t2, fold(a3, .016)) * .30; s *= uSmoke; vec3 w = mix(uTint * vec3(.62, .40, .30), uTint, s) * s; c += w * (.10 + .34 * exp(-r * r * 2.2)) * (.35 + .65 * smoothstep(-.7, .8, p.x + p.y * .4)); c += uTint * vec3(1., .7, .6) * uLow * .055 * exp(-pow(max(v.y, 0.) * 3.2, 1.4)); gl_FragColor = vec4(c, 1.); }
```

On top, additive points: 440 specks of gold dust (exponential falloff, slow drift, twinkle) and 20 larger discs near the lens; in the hero another 30 golden discs around the blurred part of the ribbon.

## 9. The picture

Bandwidth is what costs time here, not the ray tracing. So: one 4× MSAA half-float target, and only one `renderer.render()` into it, because every call costs a resolve.

1. The room at half size.
2. The half-size picture behind the glass: room, far half of the ribbon, far side of the bowl.
3. The main picture: room as the first quad in the scene, ribbon behind, collar, moon, glass, ribbon in front, drops, dust.
4. Only when the bowl is there: draw it into the same target again; it looks through the resolved copy and its depth.
5. The near part of the ribbon at quarter size, blurred with a disc of 56 samples whose size depends on the distance:

```glsl
varying vec2 v; uniform sampler2D t; uniform vec2 p;
      void main(){ vec4 c = vec4(0.); for (int i = 0; i < 56; i++) { float r = sqrt((float(i) + .5) / 56.), g = float(i) * 2.39996; vec4 s = textureLod(t, v + vec2(cos(g), sin(g)) * r * p, 2.3); float w = smoothstep(s.a + .10, s.a - .06, r) / max(s.a * s.a, .03) * smoothstep(.02, .22, s.a); c += vec4(min(s.rgb, vec3(7.)), 1.) * w; } c /= 56.; gl_FragColor = vec4(c.rgb / max(c.a, 1.), min(c.a, 1.)); }
```

6. Bloom (threshold .7 to 2.2, five steps down, four up, strength .30) and the film pass: light fringes at the edge, vignette .55, exposure 1.12, a filmic curve mixed 58 : 42 with one that keeps the hue, fine grain.

Keep the number of pixels below 3.4 million (`dpr = min(devicePixelRatio, 2, sqrt(3.4e6 / (w · h)))`), and lower it when 50 frames in a row take longer than 21 ms on average; if that does not help, give the pixels back.

## 10. The bowl

A disc of radius 7.4 with 150 × 260 cells, dense in the middle. Its height is a formula of `uTau`, the seconds since the flacon touched the surface. Black lacquer bowl with a gilded lip (a turned profile, slightly wider), mirror image of the flacon in a half-size target from a camera below the surface.

```glsl
uniform float uTau, uT, uY, uRad, uSwell;
float W(vec2 p) { float r = length(p), t = max(uTau, 0.), h = .020 * sin(p.x * 1.3 + uT * .8) * sin(p.y * .9 - uT * .6) + .012 * sin(p.y * 2.3 - uT * 1.2 + p.x * 1.1) + .008 * sin(dot(p, vec2(3.3, 2.1)) + uT * 1.7); h *= 1. + uSwell;
  if (t > 0.) { float f = r - 1.05 - 2.55 * t, e = exp(-t * .42) * smoothstep(1.1, -.35, f) * exp(min(f + .3, 0.) * .30) / (1. + .22 * r); h += e * (.42 * sin(4.6 * f + .6) + .16 * sin(9.7 * f - 1.)) * smoothstep(0., .35, r) * smoothstep(0., .12, t); h -= 1.55 * exp(-r * r / (.85 + 1.5 * t)) * smoothstep(0., .14, t) * exp(-t * 2.3); float q = (t - 1.72) / .34; h += 2.1 * exp(-q * q) * (.8 * exp(-r * r * 13.) + .2 * exp(-r * r * 1.6)); h += .30 * exp(-pow((r - 1.15 - 1.3 * t) / .30, 2.)) * exp(-t * 1.6) * smoothstep(0., .1, t); }
  return h * smoothstep(uRad, uRad - 1.1, r); }
```

The surface: reflection by Fresnel; below it two layers of the molten picture that move against each other with parallax; glitter that flashes with the slope of the waves; and whatever is under water, seen through the resolved picture and drowned by its depth.

```glsl
uniform sampler2D tGold, tM; uniform vec3 uSig, uGlow, uTint; uniform mat4 uMir; uniform float uDim; uniform vec4 uMoon;
float hs(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float veins(vec2 u, float k) { u += k * vec2(sin(u.y * 7. + uT * .21), sin(u.x * 6. - uT * .17)); return texture2D(tGold, u + .5).g; }
void main() { vec2 uv = gl_FragCoord.xy / uPx; float z0 = far_(uv); vec2 p = vW.xz; float r = length(p), e = .025 + r * .002, h = W(p); vec3 N = normalize(vec3(h - W(p + vec2(e, 0.)), e, h - W(p + vec2(0., e)))), V = normalize(vW - cameraPosition); float c = max(-dot(V, N), .02), F = fresnel(c, 1. / 1.36);
  vec3 R = reflect(V, N); R.y = abs(R.y); vec3 rf = env(R, .03); vec4 m = uMir * vec4(vW.x + N.x * 1.5, uY, vW.z + N.z * 1.5, 1.); vec2 mu = m.xy / m.w; vec4 mr = texture2D(tM, clamp(mu, .002, .998)); rf = mix(rf, mr.rgb, clamp(mr.a, 0., 1.)); float mg = 0.;
  if (uMoon.w > 0.) { vec3 o = vW - uMoon.xyz; float b = dot(o, R), k = b * b - dot(o, o) + uMoon.w * uMoon.w; if (b < 0. && k > 0.) { mg = smoothstep(0., .3, k); } }
  vec3 D = refract(V, N, 1. / 1.36); float dy = max(-D.y, .25); vec2 a = (p + D.xz / dy * 1.1) * .062, b = (p + D.xz / dy * 2.6).yx * .047 + .13; float v1 = veins(a, .012), v2 = veins(b, .018), v = v1 * v1 * 1.25 + v2 * v2 * .7;
  float edge = smoothstep(uRad, uRad * .25, r), lit = .22 + .55 * v1 + 1.5 * v * v; vec3 deep = uGlow * lit * (.55 + 1.55 * edge) + uTint * (.035 + .30 * v1 * v1 * v1) * (.35 + .65 * edge);
  vec2 g = p * 9. + N.xz * 3., id = floor(g); float s = hs(id); vec2 q = fract(g) - .5 - .3 * (vec2(hs(id + 7.), hs(id + 13.)) - .5); float gl = step(.80, s) * pow(max(0., sin(uT * (.5 + 1.6 * hs(id + 3.)) + s * 60. + dot(N.xz, vec2(40., 30.)))), 14.) * smoothstep(.16, .02, length(q)); deep += uTint * gl * 1.6;
  vec2 o = N.xz * .05; float zb = far_(uv + o); vec2 u2 = zb < vZ ? uv : uv + o; zb = max(zb < vZ ? z0 : zb, vZ); float th = (zb - vZ); vec3 k = exp(-(uSig * .30 + vec3(.10)) * th), under = min(texture2D(tB, u2).rgb, vec3(3.)); if (th > 30.) k *= 0.;
  vec3 col = (1. - F) * (deep * (1. - k.g * .85) + under * k) + F * rf; col += (uTint * .16 + uGlow * 2.0) * mg * min(1., F * 8.); col += uTint * .5 * smoothstep(.10, .0, uRad - r - .02) * .35; gl_FragColor = vec4(col * uDim, 1.); }
```

## 11. The splash

The crown is a sheet of 456 × 40 cells: every height of it left the surface at its own moment and has been flying since, so one line of school physics gives the whole shape, at any time, in both directions. `G` = 9.2, `JETS` = 19: nineteen peaks at irregular angles; from each a thread rises, and each thread ends in a round bead. 84 more drops fly on the same kind of path.

```js
const CROWN = `uniform float uTau; uniform float uY;
float n1(float a) { return .5 * sin(a * 3. + 1.1) + .32 * sin(a * 7. + 4.) + .22 * sin(a * 13. + 2.) + .16 * sin(a * 23. + 5.); }
float peak(float a) { float x = a * ${JETS}. / 6.2831853 + .32 * sin(a * 3. + .7) + .18 * sin(a * 5.); float f = abs(fract(x) - .5) * 2.; return pow(f, 5.); }
vec3 throw_(float a, float age, float born, float boost) { float v = (5.9 + .55 * n1(a) + boost) * exp(-born * 2.6), el = 1.13 - .16 * born + .05 * n1(a + 2.), r0 = 1.18 + 1.05 * sqrt(max(born, 0.)), r = r0 + v * cos(el) * age, y = v * sin(el) * age - .5 * ${G} * age * age; return vec3(cos(a) * r, y, sin(a) * r * .94); }`;
const SHELL_VS = `precision highp float; attribute vec2 aP; ${CROWN} varying vec3 vN, vW; varying float vTh, vZ, vK;
vec3 at(float a, float s, out float th) { float q = s < .5 ? s * 2. : 2. - s * 2., t = max(uTau, 0.), pk = peak(a), born = t * (1. - q); vec3 p = throw_(a, t * q, born, pk * 1.15 * q * q); vec3 u = throw_(a, min(t * q + .02, t * q + .02), born, pk * 1.15 * q * q) - p; th = (.030 + .055 * smoothstep(.72, 1., q) * (.6 + pk)) * smoothstep(0., .14, t) * (1. - smoothstep(.9, 1.6, t)); vec3 o = normalize(cross(vec3(-sin(a), 0., cos(a)), normalize(u + vec3(0., 1e-4, 0.)))); float side = cos(s * 3.14159265); p += o * th * side; p += normalize(u + vec3(0., 1e-4, 0.)) * th * (1. - side * side) * step(.4, q); p.y = uY + max(p.y, -.25); return p; }
void main() { float th, z; vec3 p = at(aP.x, aP.y, th), da = at(aP.x + .012, aP.y, z) - at(aP.x - .012, aP.y, z), ds = at(aP.x, min(aP.y + .012, 1.), z) - at(aP.x, max(aP.y - .012, 0.), z); vN = normalize(cross(ds, da)); vTh = th; vK = aP.y < .5 ? aP.y * 2. : 2. - aP.y * 2.; vW = p; vec4 v = viewMatrix * vec4(p, 1.); vZ = -v.z; gl_Position = projectionMatrix * v; }`;
```

- Thread: a tube of 14 × 56 cells, radius `.062 · (1 − .6 q)`, a small swelling half way on some of them, shaded with `amber()`.
- Beads: radius .105 to .18, 1.2 % ahead of the tip of their thread. Shaded with `bead()`:

```glsl
vec3 bead(vec3 V, vec3 N, float r, float soft) { float c = max(-dot(V, N), .02), F = fresnel(c, 1. / 1.36); vec3 d = refract(V, N, 1. / 1.36); float t = 2. * r * max(-dot(d, N), .05); vec3 n2 = normalize(N * r + d * t), o = refract(d, -n2, 1.36); if (dot(o, o) < .5) o = reflect(d, -n2); float q = dot(o, uFwd); vec2 h2 = vec2(dot(o, uRight) - .2, dot(o, uTop) - .15); vec3 k = exp(-uSig * min(t, .7) * 1.25), seen = env(o, soft * 1.5) * 1.5 + uCard * uLit * .5 * exp(-dot(h2 * h2, vec2(14., 11.))) * smoothstep(-.1, .5, q); return (env(reflect(V, N), soft) * F + (1. - F) * k * seen + uGlow * uLit * (1. - k.g) * .10) * uDim; }
```

- Sheet: `F · env(reflect)` plus, through a thickness of `.03` to `.085` (thicker at the rim), the resolved picture shifted by the normal, `exp(−sig · t · 1.6)`, and a little glow.
- Rebound: at τ = 1.72 a column rises in the middle to 2.1, a drop on its tip. From there the drop goes on rising to 5.2 in 1.7 s and grows from .15 to 1.27. It is shaded as a bead first and becomes a moon: the photograph as brightness, molten amber inside, the phase of the chosen night as light and shadow. The bowl reflects it.

## 12. Scroll, camera, fall

Section heights 160, 140, 150, 220, 170, 260, 170 svh. `s = scrollY / H`, followed with `1 − e^(−8·dt)`. `H` is the small height of the screen (`100svh`, measured on a hidden element), never `innerHeight`: on a phone the bars of the browser come and go, `innerHeight` changes with them and the film would jump. The canvas covers the large height `L` (`100lvh`) with `camera.aspect = W / H` and `setViewOffset(W, H, 0, 0, W, L)`; a resize that changes neither `W`, `H` nor `L` is ignored. The words sit in fixed layers and only fade; each layer is on in these ranges of `s`: −1 to .62, 1.5 to 2.74, 3.12 to 4.32, 4.72 to 6.42, 6.88 to 8.1, 8.62 to 10.05, 10.55 to the end.

Lens 24°. For each scene: distance, height the camera looks at, how much from above, place of the flacon across the picture (−1 to 1). In between a smoothstep, the distance on a log scale.

```js
const hw = (D) => D * TF * asp;
// upright, the words come first and the flacon gets the room they leave. low, top: where a block of words ends and begins, in pixels; put: heights a to b of the flacon between two of them
const low = (q) => { let e = $(q), y = e.offsetHeight; while (e && !e.matches('.pin')) { y += e.offsetTop; e = e.offsetParent; } return y; }, top = (q) => low(q) - $(q).offsetHeight, px = (D) => H / 2 / (D * TF);
const put = (q, a, b, y0, y1) => { const k = Math.min(px(q.D), Math.max(y1 - y0, 60) / (b - a)); q.D = H / 2 / TF / k; q.cy = b - (H / 2 - y0 - Math.max(0, y1 - y0 - (b - a) * k) / 2) / k; };
function poses() {
  const p = tall
    ? { hero: { D: 34, cy: .18, x: 0, ry: -.30 }, moon: { D: 14.6, cy: 6.15, x: 0, ry: -.12 }, rise: { D: 33.5, cy: .15, x: 0, ry: .32 }, six: { D: 30, cy: 3, x: 0, ry: 0 }, num: { D: 24.5, cy: -.30, x: 0, ry: -.10 }, pool: { D: 38, cy: 2.5, el: .18, x: 0, y: -.62, ry: -.25 }, dip: { D: 32.5, cy: 1.7, el: .21, x: 0, y: -.62, ry: -.25 }, rest: { D: 38, cy: 2.5, el: .17, x: 0, y: -.62, ry: -.25 } }
    : { hero: { D: 18.6, cy: 2.98, x: .37, ry: -.32 }, moon: { D: 8.8, cy: 4.75, x: .42, ry: -.12 }, rise: { D: 16.6, cy: 2.75, x: -.40, ry: .34 }, six: { D: 24, cy: 3, x: 0, ry: 0 }, num: { D: 12.6, cy: 2.05, x: .38, ry: -.12 }, pool: { D: 25, cy: 1.40, el: .165, x: 0, sx: .25, y: .62, ry: -.25 }, dip: { D: 19.4, cy: .15, el: .205, x: 0, sx: .22, y: .62, ry: -.25 }, rest: { D: 25, cy: 1.75, el: .16, x: 0, sx: .25, y: .62, ry: -.25 } };
  if (tall && $('h1').textContent) {
    const t2 = low('#s2 .txt') + 14, t6 = low('#s6 .txt') + 8; put(p.hero, -.3, 6.2, 60, top('h1') + 6); put(p.rise, -.3, 6.2, 60, top('#s3 h2') - 6); put(p.moon, 4.24, 6.08, t2, Math.max(t2 + 60, Math.min(t2 + 1.84 * px(p.moon.D), H - 96)));
    p.num.cy = (top('#s5 h2') - 14 - H / 2) / px(p.num.D); { const q = p.pool, k = Math.min(px(q.D), (H - 64 - t6) / 8.4); q.D = H / 2 / TF / k; q.cy = Math.max(q.cy, 5.5 - (H / 2 - t6) / k); }
    { const q = p.rest, t7 = low('#s7 .txt') + 6, k = Math.min(px(q.D), (H - 50 - t7) / 7.1); q.D = H / 2 / TF / k; q.cy = Math.max(q.cy, 4.2 - (H / 2 - t7) / k); }
  }
  for (const k in p) { const q = p[k]; q.el = q.el || .02; q.X = q.x * hw(q.D); q.cx = -(q.sx || 0) * hw(q.D); }
  P.k = p; P.keys = [[0, 'hero'], [.25, 'hero'], [1.7, 'moon'], [2.70, 'moon'], [3.38, 'rise'], [4.15, 'rise'], [4.95, 'six'], [6.25, 'six'], [7.0, 'num'], [7.95, 'num'], [8.75, 'pool'], [9.12, 'pool'], [9.66, 'dip'], [9.92, 'dip'], [10.75, 'rest'], [99, 'rest']];
  // six places: an arc across a wide picture, two rows of three on an upright one
  const w6 = hw(p.six.D), h6 = p.six.D * TF, a6 = tall ? low('#s4 .head') + 12 : 0, r6 = tall ? (top('.card') - 6 - a6) / 2 : 0; P.slot = NIGHTS.map((_, i) => { if (tall) return { x: (i % 3 - 1) * w6 * .645, y: 3 + (H / 2 - a6 - r6 * (i < 3 ? 1 : 2) + 54) / px(p.six.D), s: Math.min((r6 - 58) / px(p.six.D) / 6.7, w6 * .165), ry: (i % 3 - 1) * -.10 }; const g = Math.min(3.35, w6 * 1.86 / 6), d = i - 2.5; return { x: d * g, y: 3 + h6 * (flat ? -.13 : -.262) - .135 * d * d * (g / 3.35), s: Math.min(flat ? .53 : .70, g * .208), ry: -d * .055 }; });
}
const at = (s) => { const k = P.keys; let i = 0; while (i < k.length - 2 && s > k[i + 1][0]) i++; return [P.k[k[i][1]], P.k[k[i + 1][1]], S((s - k[i][0]) / (k[i + 1][0] - k[i][0])), k[i][1], k[i + 1][1]]; };
```

The surface of the bowl lies at y = −2.9 (`POOL_Y`), it comes up from −13 between `s` = 7.95 and 8.9. The flacon hangs over it, tilts and falls from `s` = 8.95, touches at 9.45 and sinks against the drag; `uTau = (s − 9.45) · 2.3`:

```js
if (s > 8.85) { const V = 14.6, T = .66, q = s - HIT, m = 2.9; let c; if (q < 0) { const u = S(clamp((s - 8.95) / .5) * .5) * 2; c = mix(P.k.pool.y + 2.9, .36, clamp((s - 8.95) / .5) ** 2); rz = -.50 * u * u; ry += .25 * u; rx = .10 * u; } else { c = .36 - V * T * (1 - Math.exp(-q / T)); rz = -.50 + .26 * S(q / .8); ry += .25 + q * .35; rx = .10; } g.rotation.set(rx, ry, rz, 'ZXY'); v.set(0, m, 0).applyEuler(g.rotation); g.position.set(x - v.x, c - v.y, -v.z); }
```

The month: between `s` = 1.62 and 2.77 the stopper turns through 30 nights. The day: from `s` = 3.2 to 4.2 the key light goes from the right horizon over the top to the left horizon.

## 13. Words

```js
const N = '\u00a0', n = '\u202f';
export const COPY = {
  en: {
    title: "Ambrelune: wear tonight’s moon", desc: 'Six ambers, one for each face of the moon. The stopper is a small moon: turn it, and the amber follows.',
    h1: "Wear tonight’s <i>moon.</i>", intro: 'Six ambers, one for each face of the moon. The stopper tells you which.', tonight: (k, p, a) => `Tonight, night ${k}, ${p}: <b>${a}</b>`, other: (k, p, a) => `Night ${k}, ${p}: <b>${a}</b>`, go: 'See the six ambers', turn: 'Turn the moon', back: 'Back to tonight',
    phases: ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'],
    h2: 'A moon lasts <span class="nb">twenty-nine</span> nights. We kept <i>six.</i>', p2: 'The stopper is a small moon, gilded on one side, black on the other. Turn it to the night you like and the amber underneath follows.', dial: (k) => `Night ${k}`,
    h3: 'It rises, passes over, <i>sets.</i>', times: [['Rise', 'the first twenty minutes'], ['Zenith', 'until midnight'], ['Set', 'until morning']],
    h4: 'Six <i>ambers.</i>', p4: 'Each has its night, its colour and its price.', now: 'tonight', night: (k) => `Night ${k}`, take: (a) => `Choose ${a}`, taken: 'Chosen', price: (x) => `€${x}`,
    notes: [[['Black pepper, cold incense'], ['Black tea, leather'], ['Oud, ebony']], [['Bergamot, pear'], ['White iris, rice'], ['White amber, musk']], [['Saffron, mandarin'], ['Honey amber, orange blossom'], ['Vanilla, cedar']], [['Salt, lemon leaf'], ['Tuberose, beeswax'], ['Golden amber, sandalwood']], [['Pink pepper, raspberry'], ['Red rose, tobacco'], ['Cherry amber, patchouli']], [['Juniper, smoke'], ['Vetiver, burnt paper'], ['Smoked amber, tonka']]],
    h5: 'Which number is <i>yours?</i>', p5: 'Every moon we fill 290 bottles and number them by hand. Pick one, it is cut into the foot of the glass.', num: 'Number', no: (x) => `No.${N}${x}`, dip: 'Scroll on to dip it',
    h6: 'Dipped once, in its own <i>amber.</i>', p6: 'When its night comes, each bottle goes under for a moment. The gold stays in the engraving.',
    h7: (x) => `${x} is <i>waiting.</i>`, p7: (a, p, d) => `${a}, 50 ml, ${p}. Filled on the night of ${d}.`, buy: (x) => `Reserve ${x}`, done: 'Reserved.', doneP: (x, d) => `${x} will be filled on the night of ${d}. We write to you the next morning.`, again: 'Choose another',
    demo: 'Demo site: nothing is sold here.', lang: 'FR', langL: 'Passer en français', on: 'Sound on', off: 'Sound off', noGL: 'This page needs WebGL 2. Please try a recent browser.', nav: 'The six ambers', date: { day: 'numeric', month: 'long' }, loc: 'en-GB',
  },
  fr: {
    title: 'Ambrelune : portez la lune de ce soir', desc: "Six ambres, un par visage de la lune. Le bouchon est une petite lune : tournez-la, l’ambre change avec elle.",
    h1: 'Portez la <i>lune</i> de ce soir.', intro: 'Six ambres, un par visage de la lune. Le bouchon vous dit lequel.', tonight: (k, p, a) => `Ce soir, nuit ${k}, ${p}${n}: <b>${a}</b>`, other: (k, p, a) => `Nuit ${k}, ${p}${n}: <b>${a}</b>`, go: 'Voir les six ambres', turn: 'Tournez la lune', back: 'Revenir à ce soir',
    phases: ['nouvelle lune', 'premier croissant', 'premier quartier', 'gibbeuse croissante', 'pleine lune', 'gibbeuse décroissante', 'dernier quartier', 'dernier croissant'],
    h2: 'Une lune dure <span class="nb">vingt-neuf</span> nuits. Nous en avons gardé <i>six.</i>', p2: "Le bouchon est une petite lune, dorée d’un côté, noire de l’autre. <span class=nb>Tournez-la</span> jusqu’à votre nuit, l’ambre change avec elle.", dial: (k) => `Nuit ${k}`,
    h3: 'Elle se lève, elle passe, <i>elle se couche.</i>', times: [['Lever', 'les vingt premières minutes'], ['Zénith', "jusqu’à minuit"], ['Coucher', "jusqu’au matin"]],
    h4: 'Six <i>ambres.</i>', p4: 'Chacun a sa nuit, sa couleur et son prix.', now: 'ce soir', night: (k) => `Nuit ${k}`, take: (a) => `Choisir ${a}`, taken: 'Choisi', price: (x) => `${x}${N}€`,
    notes: [[['Poivre noir, encens froid'], ['Thé noir, cuir'], ['Oud, ébène']], [['Bergamote, poire'], ['Iris blanc, riz'], ['Ambre blanc, musc']], [['Safran, mandarine'], ["Ambre miel, fleur d’oranger"], ['Vanille, cèdre']], [['Sel, feuille de citron'], ["Tubéreuse, cire d’abeille"], ['Ambre doré, santal']], [['Poivre rose, framboise'], ['Rose rouge, tabac'], ['Ambre cerise, patchouli']], [['Genièvre, fumée'], ['Vétiver, papier brûlé'], ['Ambre fumé, tonka']]],
    h5: `Quel numéro sera le <i>vôtre${n}?</i>`, p5: 'À chaque lune, nous remplissons 290 flacons, numérotés à la main. Choisissez le vôtre, il est taillé au pied du verre.', num: 'Numéro', no: (x) => `N°${N}${x}`, dip: 'Descendez pour le plonger',
    h6: 'Trempé une fois, dans son propre <i>ambre.</i>', p6: "La nuit venue, chaque flacon plonge un instant. L’or reste dans la gravure.",
    h7: (x) => `Le ${x.replace('N', 'n')} vous <i>attend.</i>`, p7: (a, p, d) => `${a}, 50 ml, ${p}. Rempli dans la nuit du ${d}.`, buy: (x) => `Réserver le ${x.replace('N', 'n')}`, done: 'Réservé.', doneP: (x, d) => `Le ${x.replace('N', 'n')} sera rempli dans la nuit du ${d}. Nous vous écrivons le lendemain matin.`, again: 'En choisir un autre',
    demo: "Site de démonstration : rien n’est vendu ici.", lang: 'EN', langL: 'Switch to English', on: 'Activer le son', off: 'Couper le son', noGL: 'Cette page a besoin de WebGL 2. Essayez avec un navigateur récent.', nav: 'Les six ambres', date: { day: 'numeric', month: 'long' }, loc: 'fr-FR',
  },
};
```

## 14. Layout and colour

Ivory `#f8ecd8` on maroon black; the only accent is `--a`, the hex of the current amber, on one word of each headline, the button and the marks. Headlines in the display face with one word in italics, up to 104 px. Buttons are flat, corners 2 px. Round the stopper a ring of thirty thin marks, the current night in the accent colour, with "Turn the moon" next to it.

Words on the left, except for the notes (right). On an upright phone the flacon stands in the upper half and the words below it; in the scenes with the stopper, the plunge and the last drop the words are on top. The six stand in two rows of three. There the words come first: measure them and give the flacon exactly the room they leave (`low`, `top` and `put` in the code above), because a real phone with its bars has only 664 px of height. Below 600 px drop the short texts of the first two scenes.

Keep the bottom right corner (200 × 46 px) free.

## 15. Sound

Off until asked for, all synthesised: a low chord (73, 110, 147, 220 Hz), liquid (band-passed noise that follows the speed of the scroll and the pouring), glass partials (1, 2.76, 5.4) when a flacon is chosen, a dry cut for the number, one deep plunge (150 → 42 Hz, two bands of noise, sixteen small bubbles).

## 16. Access

The stopper is also a range input (1 to 30, arrow keys, `aria-valuetext` with night, phase and name). The six are buttons, focus works like the pointer. On touch the first tap shows, the second chooses. English and French, picked from the browser, with a switch. With reduced motion there is no opening.

## 17. Before the first picture

Compiling is not enough, the graphics card prepares a thing the first time it is drawn. Behind the loading screen (a small moon that fills up): `compileAsync` for every scene, then draw one frame at `s` = 0, 2.2, 3.7, 5.6, 7.5, 9.0, 9.7, 11, one per animation frame, then wait for a `fenceSync` before the curtain opens.

## 18. Check before you say it is done

- Scroll slowly, quickly, backwards, and stop in the middle of the splash: nothing jumps, nothing is missing.
- Drag the stopper far to the left and right, let go, press "Back to tonight".
- `?night=1`, `4`, `8`, `15`, `19`, `26`: every amber is recognisable, the engraving is readable on each.
- Choose another flacon, scroll back up: the first screen shows it, with its night.
- The number on the glass and in the text are always the same.
- No facet of the glass is a flat colour, no black or white dots at the tip of the ribbon during the opening.
- 390 × 664 (an iPhone with its bars), 375 × 553, 390 × 844, 844 × 340, 1280 × 720, 1440 × 900 and 2560 × 1080, English and French.
