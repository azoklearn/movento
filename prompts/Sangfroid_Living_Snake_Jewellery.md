Build **Sangfroid**, a house of cold-blooded jewellery with one snake in 172 links. The idea behind everything: **she is cold-blooded, so she follows warmth, and on this page the warmest thing is the visitor.** One real-time 3D scene fills the screen and stays there while the page scrolls; she crawls through it from section to section.

What the visitor sees and does:

1. **SANG over FROID in huge white letters** in front of a white wall, real soft shadows. A black, iridescent snake with gold edges is threaded through them: behind the S, through the A, in front of the N, through the O, over the I, through the D. Her head floats in front of the G and looks at the pointer. Come too close and she hisses.
2. **Her eyes**: emerald, ruby, sapphire, diamond, real refraction. Each has a mood ("Up all night.").
3. **What she sees.** Hold anywhere, or press the button: a heat picture opens as a circle from the pointer. Everything is violet and cold, only the visitor glows, and leaves a trail that slowly cools.
4. **Scroll**: she leaves the letters, link after link along the same path, crawls down and winds round a **wrist**. The arm is a photograph, four skin tones to choose from. A thermometer climbs from 21.0° to 33.6°. In the heat picture the arm burns and the cold coil slowly takes its colour.
5. **She sheds.** The arm withdraws. Choose another metal and her skin turns to white paper; she screws herself out of it, shiny and new, and the old skin falls apart, link by link. One, two or three turns round the wrist, drag to turn her, the price follows.
6. **The family**: a ring called Petit-Froid, the bracelet Sang-Froid, a choker called Grand-Froid, on plaster stands. All three look at you.
7. **Take her home**: she crawls into a round box with air holes. "Pack her": the lid falls. After a moment two small eyes blink in one of the holes.

It must run at a steady 60 fps or more. Never fake motion with a low frame rate or CSS steps. Behind the loading screen, draw every section once, with the heat view, a shed skin and the closed box in the picture: the graphics card prepares a thing the first time it is drawn, and that must not happen while someone scrolls.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no controls, no loaders, no post-processing library.

Files: `index.html`, `css/style.css`, `js/main.js` (scroll, camera, choices), `js/snake.js`, `js/track.js`, `js/route.js` (her way), `js/world.js` (letters, arm, plaster, shadow), `js/gfx.js` (picture, glow, heat), `js/copy.js`, `js/sound.js`, `js/pace.js`.

One unit is one centimetre, y up, the wall stands at z = 0. Everything advances from one `tick(dt)` with `dt` capped at 50 ms.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/sangfroid/` (link to the files or download them into the same paths). 0.7 MB in all.

| File | What it is |
|---|---|
| `assets/sf.bin` | gzip: one link, head, jaw, eyes, fangs, the letters with their light. |
| `assets/wall.webp` | The light on the wall behind the letters. Value 200 = undisturbed. |
| `assets/arm1.webp` … `arm4.webp` | The arm in four skin tones, transparent, exactly on top of each other. 77.6 × .8 pixels per centimetre. |
| `assets/warm.webp` | How warm each point of the arm is. |
| `fonts/froid.woff2` | Display face: headlines, names, numbers. |
| `fonts/albert.woff2` | Albert Sans, variable: everything else. |

`sf.bin` after unpacking: a uint32 with the length of the header, the header as JSON (`b[name] = [offset, count, type]`), then the arrays. Parts `link`, `head`, `jaw`, `eyes`, `fangs`: `…p` (int16 × 4, one unit = 1/8000 of half her width), `…n` (int8 × 4: normal and edge value; edge > 25 polished edge, −50 dark gap, −100 inside of the mouth), `…i`. Letters: `lp` (uint16 × 4 between `lo` and `hi`, the fourth is light × 200), `ln`, `li`. `z` = back and front of the letters, `rect` = the wall picture in centimetres.

## 3. Her way

She is a chain on a track: link *i* sits at `track(q − sᵢ)`, so the whole body follows the head like a train, and nothing stretches. `q` depends on the scroll, with a spring behind it. Every control point also says where her back points.

```js
// The way she goes: one long curve, measured in centimetres. Every link follows the one before it.
import { Vector3 } from 'three';
const DS = .08;
export class Track {
  constructor(pts) { // [x, y, z, ux, uy, uz] : place and where her back points
    const P = pts.map((p) => new Vector3(p[0], p[1], p[2])), U = pts.map((p) => new Vector3(p[3] ?? 0, p[4] ?? 0, p[5] ?? 1)), n = P.length, d = [], h = [], a = new Vector3(), b = new Vector3();
    for (let i = 0; i < n - 1; i++) { const p0 = P[i - 1] || P[i].clone().multiplyScalar(2).sub(P[i + 1]), p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2.clone().multiplyScalar(2).sub(p1), t0 = 0, t1 = Math.sqrt(p0.distanceTo(p1)) + 1e-4, t2 = t1 + Math.sqrt(p1.distanceTo(p2)) + 1e-4, t3 = t2 + Math.sqrt(p2.distanceTo(p3)) + 1e-4, m = Math.max(4, Math.ceil(p1.distanceTo(p2) / .05)); const L = (x, y, ta, tb, t) => x.clone().multiplyScalar((tb - t) / (tb - ta)).addScaledVector(y, (t - ta) / (tb - ta)); for (let k = 0; k < m; k++) { const t = t1 + (t2 - t1) * k / m, A1 = L(p0, p1, t0, t1, t), A2 = L(p1, p2, t1, t2, t), A3 = L(p2, p3, t2, t3, t), B1 = L(A1, A2, t0, t2, t), B2 = L(A2, A3, t1, t3, t); d.push(L(B1, B2, t1, t2, t)); h.push(U[i].clone().lerp(U[i + 1], k / m)); } } d.push(P[n - 1]); h.push(U[n - 1]);
    let len = 0; const s = [0]; for (let i = 1; i < d.length; i++) s.push(len += d[i].distanceTo(d[i - 1])); this.L = len; const N = this.n = Math.floor(len / DS) + 1, p = this.p = new Float32Array(N * 3), T = this.t = new Float32Array(N * 3), up = this.u = new Float32Array(N * 3); let j = 0;
    for (let i = 0; i < N; i++) { const q = i * DS; while (j < s.length - 2 && s[j + 1] < q) j++; const k = Math.min(1, (q - s[j]) / Math.max(1e-6, s[j + 1] - s[j])); a.copy(d[j]).lerp(d[j + 1], k).toArray(p, i * 3); b.copy(h[j]).lerp(h[j + 1], k).toArray(up, i * 3); }
    for (let i = 0; i < N; i++) { const x = Math.max(0, i - 2) * 3, y = Math.min(N - 1, i + 2) * 3; a.set(p[y] - p[x], p[y + 1] - p[x + 1], p[y + 2] - p[x + 2]).normalize().toArray(T, i * 3); }
    for (let r = 0; r < 14; r++) for (let w = 0; w < 2; w++) for (let c = 0; c < N; c++) { const i = w ? N - 1 - c : c, x = Math.max(0, i - 5) * 3, y = Math.min(N - 1, i + 5) * 3, z = i * 3; a.set(up[x] + up[y] + up[z] * 2, up[x + 1] + up[y + 1] + up[z + 1] * 2, up[x + 2] + up[y + 2] + up[z + 2] * 2); b.fromArray(T, z); a.addScaledVector(b, -a.dot(b)); if (a.lengthSq() < 1e-4) a.set(.01, 1, .01).addScaledVector(b, -b.y); a.normalize().toArray(up, z); }
    this.s = s; this.marks = []; let q = 0; for (let i = 0; i < n; i++) { let g = 1e9; for (; q < d.length; q++) { const e = d[q].distanceToSquared(P[i]); if (e < 1e-9) { g = q; break; } } this.marks.push(s[Math.min(q, s.length - 1)]); }
  }
  at(q, P, T, U) { const f = Math.min(this.n - 1.001, Math.max(0, q / DS)), i = Math.floor(f), k = f - i, a = i * 3, g = (v, A) => { v.x = A[a] + (A[a + 3] - A[a]) * k; v.y = A[a + 1] + (A[a + 4] - A[a + 1]) * k; v.z = A[a + 2] + (A[a + 5] - A[a + 2]) * k; }; g(P, this.p); g(T, this.t); if (U) g(U, this.u); const o = q < 0 ? q : q > this.L ? q - this.L : 0; if (o) P.addScaledVector(T, o); }
}
```

```js
// Her route through the page: in and out of the letters, down to the wrist, round it, on to the box.
import { Track } from './track.js';
const HERO = [[-10.9, -3.6, 3.9], [-11.6, -2.4, 3.75], [-12.6, -1.2, 3.7], [-13.3, 0.4, 3.8], [-13.55, 1.35, 3.5], [-13.45, 2.0, 2.6], [-12.85, 2.6, 1.4], [-11.8, 2.95, 0.82], [-10.6, 3.1, 0.82], [-9.3, 3.0, 1.7], [-8.1, 2.95, 3.4], [-6.9, 2.95, 3.6], [-5.8, 2.95, 2.3], [-4.8, 2.85, 0.95], [-3.4, 2.7, 0.8], [-1.8, 2.55, 2.0], [-0.5, 2.6, 3.4], [0.7, 2.5, 3.65], [1.6, 2.1, 2.9], [2.1, 1.1, 1.4], [2.3, -0.4, 0.78], [2.2, -1.6, 0.9], [2.2, -2.8, 2.1], [2.7, -4.0, 3.5], [3.9, -4.8, 3.75], [5.2, -4.9, 3.75], [6.45, -4.5, 3.75], [7.4, -4.0, 2.8], [7.75, -3.7, 1.5], [8.8, -3.6, 0.82], [9.9, -3.5, 1.1], [10.7, -2.9, 2.3], [11.1, -1.9, 3.6], [11.2, -0.7, 4.2], [11.3, 0.8, 4.6], [11.7, 2.4, 5.0], [12.4, 4.0, 5.4]];
export const WRIST = { x: 0, y: -31.5, a: 2.05, b: 2.70, pitch: 1.12, t0: -Math.PI * 3, t1: Math.PI * 4 + .30, gap: .44 }, BOX = { x: 0, y: -68, r: 5.2 };
export function helix(t, w = WRIST) { const A = w.a + w.gap, B = w.b + w.gap, s = Math.sin(t), c = Math.cos(t), k = Math.hypot(s / A, c / B) || 1; return [w.x + A * s, w.y - 1.70 + w.pitch * (t + Math.PI) / (Math.PI * 2), B * c, s / A / k, 0, c / B / k]; }
export function route() {
  const Y = WRIST.y, Z = BOX.y, P = HERO.map((p) => [...p, 0, 0, 1]), at = {}; at.hero = P.length - 1; P.push([14.6, 1.0, 5.4, .2, .4, 1], [17.2, -3, 6, .7, 0, .7], [16.6, -10, 5.5, .7, 0, .7], [13.0, -17, 4.5, .6, .2, .7], [10.0, Y + 7.6, 3, .7, 0, .7], [8.2, Y + 1, .8, .8, 0, .6], [5.0, Y - 2.6, -2.2, .7, 0, -.5]);
  const W = WRIST, n = Math.round((W.t1 - W.t0) / .42); for (let i = 0; i <= n; i++) P.push(helix(W.t0 + (W.t1 - W.t0) * i / n)); at.wrist = P.length - 1; P.push([2.7, Y + 2.1, 3.1, .3, 0, 1], [5.4, Y + 2.4, 3.5, 0, .5, 1], [8.8, Y, 3.7, .7, .3, .7], [10.0, Y - 7, 4, .8, 0, .6], [8.4, Y - 16, 5, .7, 0, .7], [5.6, Z + 11, 4.5, .6, .2, .7], [5.0, Z + 5.4, 2.2, .8, .3, .4], [4.6, Z + 2.2, .3, .7, .7, 0]);
  const b = BOX, m = 34; for (let i = 0; i <= m; i++) { const u = i / m, t = u * Math.PI * 2 * 2.75, r = b.r - .85 - u * 2.75; P.push([b.x + r * Math.cos(t), b.y + .55 + .25 * u, -r * Math.sin(t), 0, 1, 0]); } at.box = P.length - 1; const T = new Track(P), Q = {}; for (const k in at) Q[k] = T.marks[at[k]]; Q.wrist += 8; return { track: T, Q };
}
```

## 4. The snake, complete

- The last 8 cm are free: a Bézier curve of fixed length (the handles are found by halving) between the track and the head. The head has its own spring for place and direction. `lift` 1 = free, 0 = on the track (while she travels).
- Links are rigid and only turn. Thickness: neck .76, body 1, tail .14.
- Soft shadow between the coils: every link sums up its neighbours as spheres on the processor and hands the direction to the shader; reflections that would hit a neighbour go dark.
- Metal needs something to show: `env()` is a small studio with two soft boxes, a strip light and black flags. The black lacquer has a thin film on top (violet, green, bronze).
- The eyes trace a real path: in through a facet, up to three bounces on the pavilion, out again, tinted by the distance.
- The shed skin is a second set of the same links, milky, a little larger, frozen where she was.

```js
// The snake: rigid links on a path, a neck that is free, a head that looks for warmth.
import * as THREE from 'three';
import { mat, OVER } from './gfx.js';
export const R0 = .52, STEP = .74 * R0, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), S = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const girth = (u) => (.76 + .24 * S(u / .22)) * (1 - .86 * Math.pow(S((u - .52) / .50), 1.15));
// ---- light: a pale room, two soft boxes, one strip and black flags, so that polished metal has something to show
export const ENV = `uniform vec3 uRoom; float pane(vec3 d, vec3 c, vec3 u, vec2 h, float s){ vec3 w = normalize(c), a = normalize(cross(u, w)), b = cross(w, a); float k = dot(d, w); if (k < .05) return 0.; vec2 q = abs(vec2(dot(d, a), dot(d, b)) / k) - h; return smoothstep(s, -s, q.x) * smoothstep(s, -s, q.y); }
vec3 env(vec3 d, float r){ float s = .025 + r * .9; vec3 c = mix(vec3(.30, .36, .40), vec3(.80, .89, .95), smoothstep(-.35 - r, .55 + r, d.y)) * uRoom; c *= 1. - .88 * pane(d, vec3(1., -.12, .30), vec3(0., 1., 0.), vec2(.62, .50), s) - .80 * pane(d, vec3(-.25, -.75, .8), vec3(0., 1., 0.), vec2(.9, .42), s) - .72 * pane(d, vec3(-1., .05, .25), vec3(0., 1., 0.), vec2(.34, .60), s); float k = 1. / (1. + r * 5.);
  c += vec3(3.1, 3.2, 3.3) * k * pane(d, vec3(-.50, .72, .58), vec3(.2, 1., 0.), vec2(.42, .26), s) + vec3(2.6, 2.8, 3.) * k * pane(d, vec3(.86, .30, .52), vec3(0., 1., 0.), vec2(.055, .80), s) + vec3(1.5, 1.7, 1.9) * k * pane(d, vec3(.1, .9, -.5), vec3(0., 0., 1.), vec2(.8, .25), s) + vec3(1.7, 1.8, 1.9) * k * pane(d, vec3(-.1, .06, 1.), vec3(0., 1., 0.), vec2(.75, .05), s); return c; }`;
// five skins: [face reflectance, face paint, lacquer 0..1, roughness, edge reflectance, edge roughness]
export const SKINS = [
  { f: [.045, .05, .055], d: [.004, .005, .007], l: 1, r: .05, e: [1.0, .66, .26], er: .13 }, { f: [1.0, .60, .20], d: [0, 0, 0], l: 0, r: .22, e: [1.0, .76, .40], er: .07 }, { f: [.80, .82, .84], d: [0, 0, 0], l: 0, r: .24, e: [.97, .97, .97], er: .06 }, { f: [.98, .56, .42], d: [0, 0, 0], l: 0, r: .22, e: [1.0, .74, .60], er: .07 }, { f: [.045, .05, .05], d: [.004, .070, .042], l: 1, r: .05, e: [1.0, .70, .30], er: .13 },
];
const FS = `${ENV} in vec3 P, N; in float ed, tm; flat in int sk; in vec4 oc; uniform vec3 uF[5], uD[5], uE[5]; uniform vec4 uK[5]; uniform vec3 uCtr; uniform float uMx; uniform int uWas;
void main(){ vec3 n = normalize(N), V = normalize(cameraPosition - P); if (dot(n, V) < 0.) n = normalize(n - 1.02 * dot(n, V) * V); float nv = max(dot(n, V), 0.), f5 = pow(1. - nv, 5.); vec3 R = reflect(-V, n), Rp = normalize(R + (P - uCtr) * .030); vec4 k = mix(uK[sk], uK[uWas], uMx); vec3 fF = mix(uF[sk], uF[uWas], uMx), fD = mix(uD[sk], uD[uWas], uMx), fE = mix(uE[sk], uE[uWas], uMx); float am = length(oc.xyz), ro = 1. - clamp(am * 1.25, 0., .92) * smoothstep(-.15, .85, dot(R, oc.xyz) / max(am, 1e-4)), dif = (1. - .75 * clamp(am * smoothstep(-.6, .9, dot(n, oc.xyz) / max(am, 1e-4)), 0., 1.)) * oc.w; ro *= mix(.35, 1., oc.w); vec3 c;
  if (ed < -1.) c = vec3(.055, .004, .008) * dif; else if (ed < -.4) c = vec3(.006); else if (ed > .5) c = fE * mix(vec3(1.), vec3(1.) / max(fE, .3), f5) * env(Rp, k.z) * ro * 1.02;
  else { vec3 F = fF + (1. - fF) * f5; vec3 lac = vec3(0.), met = vec3(0.); if (k.x > .001) { vec3 film = .62 + .38 * cos(6.2832 * (nv * 1.25 + vec3(.02, .30, .62))); lac = fD * env(n, 1.) * dif * 1.5 + (F * mix(film, vec3(1.), f5) * 1.25) * env(Rp, k.y) * ro; } if (k.x < .999) met = F * mix(env(Rp, k.y), env(Rp, .55), .30) * ro; c = mix(met, lac, k.x); }
  o_ = vec4(c, tm - .10 * (1. - nv) * (1. - nv)); }`;
const DEC = 'in vec4 aN; out vec3 P, N; out float ed, tm; flat out int sk; out vec4 oc; vec3 rot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }';
const LINK = `${DEC} in vec4 iP, iQ, iO; in vec2 iT; void main(){ P = iP.xyz + rot(iQ, position / 8000. * iP.w); N = rot(iQ, aN.xyz); ed = aN.w / 50.; tm = iT.x; sk = int(iT.y + .5); oc = iO; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`;
const PART = `${DEC} uniform mat4 uM; uniform vec4 uO; uniform vec2 uT2; void main(){ P = (uM * vec4(position / 8000., 1.)).xyz; N = mat3(uM) * aN.xyz; ed = aN.w / 50.; tm = uT2.x; sk = int(uT2.y + .5); oc = uO; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`;
// a real little stone: refracted in, two bounces off the pavilion, out again, darker with every millimetre
const GEM = `${ENV} in vec3 P, N; in float ed, tm; flat in int sk; in vec4 oc; uniform vec3 uGem, uA, uB, uCe; uniform float uGr; vec3 pav(int k){ float a = (float(k) + .5) * .7854; return normalize(vec3(cos(a) * .80, -.96, sin(a) * .80)); }
void main(){ vec3 n = normalize(cross(dFdx(P), dFdy(P))), V = normalize(cameraPosition - P); if (dot(n, V) < 0.) n = -n; vec3 X = normalize(cross(uA, uB)), Z = cross(X, uA); mat3 M = mat3(X, uA, Z); vec3 q = (P - uCe) * M / uGr, d = refract(-V, n, .56) * M, c = env(reflect(-V, n), .02) * (.09 + .9 * pow(1. - max(dot(n, V), 0.), 5.)); float len = 0.; for (int b = 0; b < 3; b++) { float t = 1e3; vec3 h = vec3(0., 1., 0.); for (int k = 0; k < 8; k++) { vec3 m = pav(k); float w = dot(d, m); if (w > .001) { float s = (.80 * .70 - dot(q, m)) / w; if (s > .001 && s < t) { t = s; h = m; } } } float s = (.33 - q.y) / d.y; if (d.y > .001 && s < t) { len += s; break; } q += d * t; len += t; d = reflect(d, h); } d = M * normalize(d); vec3 T = pow(uGem, vec3(.35 + len * .62)); c += T * (env(d, .03) * vec3(1., .98, .95) * 1.15 + .10); o_ = vec4(c * mix(.5, 1., oc.w), tm); }`;
const TONGUE = 'in float aU, aS; uniform mat4 uM; uniform float uX, uT; out float u_; void main(){ float u = aU * uX, w = (.075 + .02 * u) * smoothstep(1.02, .75, aU + abs(aS) * .1); vec3 p = vec3(aS * mix(w, .16 * (aU - .55) * uX / .45, step(.55, aU) * .8) + (aS > 0. ? 1. : -1.) * 0., -.10 + sin(u * 2.2 - uT * 26.) * .34 * u * uX - .10 * u, 2.55 + u * 2.3); u_ = aU; gl_Position = projectionMatrix * viewMatrix * uM * vec4(p, 1.); }';
export class Skin { // everything the snakes on the page share
  constructor(D, u) {
    this.D = D; const c = (k) => ({ value: SKINS.map((s) => V3(...s[k])) }); this.u = { uRoom: { value: V3(1, 1, 1) }, uF: c('f'), uD: c('d'), uE: c('e'), uK: { value: SKINS.map((s) => new THREE.Vector4(s.l, s.r, s.er, 0)) }, uCtr: { value: V3() }, uMx: { value: 0 }, uWas: { value: 0 }, uGem: { value: V3(.02, .62, .26) }, ...u };
    this.link = this.geo('link'); this.mLink = mat(LINK, FS, this.u); this.mDepth = mat(LINK, 'in vec3 P; void main(){ o_ = vec4(1.); }', {}); this.parts = ['head', 'jaw', 'eyes', 'fangs'].map((k) => this.geo(k));
    const n = 14, a = [], b = [], I = []; for (let k = 0; k < 2; k++) for (let i = 0; i <= n; i++) { a.push(i / n, i / n); const f = i / n > .55 ? 1 : 0; b.push(k ? (f ? .25 : 0) : (f ? -1 : -1), k ? 1 : (f ? -.25 : 0)); if (i < n) { const o = (k * (n + 1) + i) * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const g = this.tg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(a.length * 3), 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(a, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(b, 1)); g.setIndex(I);
  }
  geo(k) { const d = this.D.d, g = new THREE.InstancedBufferGeometry(), p = d[k + 'p'], n = p.length / 4, q = new Int16Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) q[i * 3 + c] = p[i * 4 + c]; g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('aN', new THREE.BufferAttribute(d[k + 'n'], 4)); g.setIndex(new THREE.BufferAttribute(d[k + 'i'], 1)); g.instanceCount = 1; return g; }
}
const a = V3(), b = V3(), c = V3(), e = V3(), T = V3(), U = V3(), X = V3(), M4 = new THREE.Matrix4(), QT = new THREE.Quaternion();
export class Snake {
  constructor(skin, scene, { n = 150, scale = 1, free = 8 } = {}) {
    this.sk = skin; this.n = n; this.scale = scale; this.free = free * scale; this.r = R0 * scale; this.k = new Float32Array(n); this.s = new Float32Array(n); this.len = 0; this.spin = 0; this.rise = 0; this.cx = 0;
    const g = this.g = skin.link.clone(), A = (w) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); x.setUsage(THREE.DynamicDrawUsage); return x; }; this.iP = A(4); this.iQ = A(4); this.iO = A(4); this.iT = A(2); g.setAttribute('iP', this.iP); g.setAttribute('iQ', this.iQ); g.setAttribute('iO', this.iO); g.setAttribute('iT', this.iT); g.instanceCount = n;
    this.body = new THREE.Mesh(g, skin.mLink); this.body.frustumCulled = false; scene.add(this.body); this.group = [this.body]; const u = this.u = { ...skin.u, uM: { value: new THREE.Matrix4() }, uO: { value: new THREE.Vector4(0, 0, 0, 1) }, uT2: { value: new THREE.Vector2(.1, 0) }, uMx: { value: 0 }, uWas: { value: 0 }, uX: { value: 0 }, uT: { value: 0 }, uA: { value: V3() }, uB: { value: V3() }, uCe: { value: V3() }, uGr: { value: 1 } }, J = this.uj = { ...u, uM: { value: new THREE.Matrix4() } };
    const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; scene.add(o); this.group.push(o); return o; }; add(skin.parts[0], mat(PART, FS, u)); add(skin.parts[1], mat(PART, FS, J)); add(skin.parts[3], mat(PART, FS, u)); this.eyes = [1, -1].map((sg) => { const v = { ...u, uA: { value: V3() }, uB: { value: V3() }, uCe: { value: V3() }, uGr: { value: 1 } }; const o = add(this.half(skin.parts[2], sg), mat(PART, GEM, v)); o.userData = { v, sg }; return o; }); add(skin.tg, mat(TONGUE, 'in float u_; void main(){ o_ = vec4(mix(vec3(.10, .004, .012), vec3(.62, .02, .05), u_), .34); }', u, { side: THREE.DoubleSide }));
    this.depth = [new THREE.Mesh(g, skin.mDepth), new THREE.Mesh(skin.parts[0], mat(PART, 'in vec3 P; void main(){ o_ = vec4(1.); }', u)), new THREE.Mesh(skin.parts[1], mat(PART, 'in vec3 P; void main(){ o_ = vec4(1.); }', J))]; this.depth.forEach((o) => { o.frustumCulled = false; });
    this.H = V3(); this.Hv = V3(); this.D = V3(0, 0, 1); this.Dv = V3(); this.B = V3(); this.Bt = V3(); this.Bu = V3(); this.up = V3(0, 1, 0); this.jaw = 0; this.jv = 0; this.ja = 0; this.tt = 2; this.temp = new Float32Array(n).fill(.09); this.skin = new Float32Array(n); this.nk = new Float32Array(33 * 4); this.first = true; this.balls = Array.from({ length: 52 }, () => new THREE.Vector4(0, 0, -999, 0)); this.headT = .1; this.lit = null; this.size(n);
  }
  size(len) { len = Math.min(this.n, len); if (Math.abs(len - this.len) < .01) return; this.len = len; this.m = Math.ceil(len); let s = .34 * STEP * this.scale; for (let i = 0; i < this.m; i++) { const g = girth(Math.min(1, i / (len - 1))) * Math.min(1, len - i); this.k[i] = g; this.s[i] = s; s += STEP * this.scale * g; } this.L = s; this.body.geometry.instanceCount = this.m; }
  // turn the whole jewel about an upright axis: this is how she leaves her old skin
  screw() { const A = this.spin, n = this.m, p = this.iP.array, q = this.iQ.array, c = Math.cos(A), s = Math.sin(A), hc = Math.cos(A / 2), hs = Math.sin(A / 2), x0 = this.cx; for (let i = 0; i < n * 4; i += 4) { const x = p[i] - x0, z = p[i + 2]; p[i] = x0 + c * x + s * z; p[i + 1] += this.rise; p[i + 2] = -s * x + c * z; const X = q[i], Y = q[i + 1], Z = q[i + 2], W = q[i + 3]; q[i] = hc * X + hs * Z; q[i + 1] = hc * Y + hs * W; q[i + 2] = hc * Z - hs * X; q[i + 3] = hc * W - hs * Y; } M4.makeTranslation(x0, this.rise, 0).multiply(new THREE.Matrix4().makeRotationY(A)).multiply(new THREE.Matrix4().makeTranslation(-x0, 0, 0)); this.u.uM.value.premultiply(M4); this.uj.uM.value.premultiply(M4); }
  half(g, sg) { const o = g.clone(), I = g.index.array, p = g.getAttribute('position').array, k = []; for (let i = 0; i < I.length; i += 3) if (p[I[i] * 3] * sg > 0) k.push(I[i], I[i + 1], I[i + 2]); o.setIndex(k); o.instanceCount = 1; return o; }
  show(v) { this.group.forEach((o) => { o.visible = v; }); }
  // q: how far along the path the head would be. rest: where it likes to float. look: what it looks at. lift: 0 on the path, 1 free
  pose(dt, t, path, q, rest, look, lift, calm = 1) {
    const F = this.free, qb = q - F; path.at(qb, this.B, this.Bt, this.Bu); path.at(q, a, T, U); const goal = a.clone().lerp(rest, lift), far = goal.distanceTo(this.B), mx = F * .93, mn = F * .52; if (far > mx) goal.sub(this.B).multiplyScalar(mx / far).add(this.B); else if (far < mn) goal.sub(this.B).multiplyScalar(mn / Math.max(far, .01)).add(this.B);
    const dir = b.copy(look).sub(this.H).normalize().lerp(T, 1 - lift).normalize(); if (this.first) { this.H.copy(goal); this.D.copy(dir); this.first = false; } const k = 60 * calm, d = 10.5 * Math.sqrt(calm), n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { this.Hv.addScaledVector(goal, k * h).addScaledVector(this.H, -k * h).multiplyScalar(Math.exp(-d * h)); this.H.addScaledVector(this.Hv, h); this.Dv.addScaledVector(dir, k * 1.5 * h).addScaledVector(this.D, -k * 1.5 * h).multiplyScalar(Math.exp(-d * 1.25 * h)); this.D.addScaledVector(this.Dv, h); } const f = this.D; f.normalize();
    const l2 = this.H.distanceTo(this.B); if (l2 > F * .97) this.H.sub(this.B).multiplyScalar(F * .97 / l2).add(this.B);
    // neck: one curve of fixed length from the path to the head
    const P0 = this.B, P3 = c.copy(this.H).addScaledVector(f, -.30 * this.scale), A = this.nk, L = F - .30 * this.scale; let g = F * .30, lo = .02, hi = F * 1.5; const curve = (g) => { const x1 = P0.x + this.Bt.x * g, y1 = P0.y + this.Bt.y * g, z1 = P0.z + this.Bt.z * g, x2 = P3.x - f.x * g, y2 = P3.y - f.y * g, z2 = P3.z - f.z * g; let len = 0, px = P0.x, py = P0.y, pz = P0.z; for (let i = 0; i <= 32; i++) { const t = i / 32, m = 1 - t, q0 = m * m * m, q1 = 3 * m * m * t, q2 = 3 * m * t * t, q3 = t * t * t, x = P0.x * q0 + x1 * q1 + x2 * q2 + P3.x * q3, y = P0.y * q0 + y1 * q1 + y2 * q2 + P3.y * q3, z = P0.z * q0 + z1 * q1 + z2 * q2 + P3.z * q3; len += Math.hypot(x - px, y - py, z - pz); px = x; py = y; pz = z; A[i * 4] = x; A[i * 4 + 1] = y; A[i * 4 + 2] = z; A[i * 4 + 3] = len; } return len; };
    for (let i = 0; i < 9; i++) { const l = curve(g); if (Math.abs(l - L) < .01) break; if (l < L) lo = g; else hi = g; g = (lo + hi) / 2; } const LL = A[131];
    e.set(0, 1, 0).addScaledVector(f, -f.y); if (e.lengthSq() < .02) e.copy(this.Bu); e.normalize().lerp(U.addScaledVector(f, -U.dot(f)).normalize(), 1 - lift).normalize(); this.up.lerp(e, 1 - Math.exp(-dt * 9)).addScaledVector(f, -this.up.dot(f)).normalize(); const Uh = this.up;
    const iP = this.iP.array, iQ = this.iQ.array, w = [P0, 0]; let j = 32; for (let i = 0; i < this.m; i++) {
      const s = this.s[i]; if (s < F) { const x = Math.max(0, F - s) / F * LL; while (j > 1 && A[(j - 1) * 4 + 3] > x) j--; while (j < 32 && A[j * 4 + 3] < x) j++; const o = (j - 1) * 4, r = clamp((x - A[o + 3]) / Math.max(1e-5, A[o + 7] - A[o + 3])); a.set(mix(A[o], A[o + 4], r), mix(A[o + 1], A[o + 5], r), mix(A[o + 2], A[o + 6], r)); const o0 = Math.max(0, j - 2) * 4, o1 = Math.min(32, j + 1) * 4; T.set(A[o1] - A[o0], A[o1 + 1] - A[o0 + 1], A[o1 + 2] - A[o0 + 2]).normalize(); U.copy(Uh).lerp(this.Bu, S(s / F)); } else path.at(q - s, a, T, U);
      U.addScaledVector(T, -U.dot(T)).normalize(); X.crossVectors(U, T); M4.makeBasis(X, U, T); QT.setFromRotationMatrix(M4); const z = i * 4; iP[z] = a.x; iP[z + 1] = a.y; iP[z + 2] = a.z; iP[z + 3] = this.k[i] * this.r; iQ[z] = QT.x; iQ[z + 1] = QT.y; iQ[z + 2] = QT.z; iQ[z + 3] = QT.w; }
    // head
    const hs = .96 * this.r; X.crossVectors(Uh, f); M4.makeBasis(X, Uh, f); const Mh = this.u.uM.value.copy(M4).scale(b.set(hs, hs, hs)).setPosition(this.H.x + f.x * hs * .9, this.H.y + f.y * hs * .9, this.H.z + f.z * hs * .9); this.jv += ((this.jaw - this.ja) * 220 - this.jv * 20) * dt; this.ja += this.jv * dt; this.uj.uM.value.copy(Mh).multiply(M4.makeTranslation(0, -.12, -.75)).multiply(M4.clone().makeRotationX(.035 + Math.max(0, this.ja))).multiply(M4.clone().makeTranslation(0, .12, .75)); if (this.spin || this.rise) this.screw(); M4.copy(this.u.uM.value);
    for (const o of this.eyes) { const v = o.userData.v, sg = o.userData.sg; v.uA.value.set(.80 * sg, .50, .34).normalize().transformDirection(M4); v.uB.value.set(0, 0, 1).transformDirection(M4); v.uCe.value.set(.722 * sg, .665, 1.03).applyMatrix4(M4); v.uGr.value = .205 * hs; v.uT2.value = this.u.uT2.value; }
    this.u.uT.value = t; this.tt -= dt; if (this.tt < 0) this.tt = 1.6 + Math.random() * 3.4; const fl = this.tt < .62 ? Math.sin(Math.PI * this.tt / .62) : 0; this.u.uX.value = Math.max(0, fl); this.finish();
  }
  finish() { // who is close to whom: soft shadow between the coils and towards the light
    const n = this.m, p = this.iP.array, o = this.iO.array, tt = this.iT.array; for (let i = 0; i < n; i++) { const x = p[i * 4], y = p[i * 4 + 1], z = p[i * 4 + 2]; let ox = 0, oy = 0, oz = 0; for (let j = i % 2; j < n; j += 2) { const g = i > j ? i - j : j - i; if (g < 5) continue; const dx = p[j * 4] - x, dy = p[j * 4 + 1] - y, dz = p[j * 4 + 2] - z, q = dx * dx + dy * dy + dz * dz; if (q > 9) continue; const r = p[j * 4 + 3], w = 1.1 * r * r / (q * Math.sqrt(q)); ox += dx * w; oy += dy * w; oz += dz * w; } o[i * 4] = ox; o[i * 4 + 1] = oy; o[i * 4 + 2] = oz; o[i * 4 + 3] = this.lit ? this.lit(x, y, z) : 1; tt[i * 2] = this.temp[i]; tt[i * 2 + 1] = this.skin[i]; }
    this.iP.needsUpdate = this.iQ.needsUpdate = this.iO.needsUpdate = this.iT.needsUpdate = true; this.u.uT2.value.set(this.headT, this.skin[0]); this.u.uO.value.set(o[0] * .3, o[1] * .3, o[2] * .3, o[3]); const m = this.balls.length, st = (n - 1) / (m - 2); for (let i = 0; i < m - 1; i++) { const k = Math.min(n - 1, Math.round(i * st)) * 4; this.balls[i].set(p[k], p[k + 1], p[k + 2], p[k + 3] * Math.sqrt(st / 2.6)); } a.set(0, .2, 1.1).applyMatrix4(this.u.uM.value); this.balls[m - 1].set(a.x, a.y, a.z, .60 * this.scale);
  }
}
// the old skin: the same links, milky and hollow. It keeps its shape for a moment, then it falls.
export class Shed {
  constructor(skin, scene, n) { const g = this.g = skin.link.clone(), A = (w) => new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); this.iP = A(4); this.iQ = A(4); this.iG = A(4); g.setAttribute('iP', this.iP); g.setAttribute('iQ', this.iQ); g.setAttribute('iG', this.iG); g.instanceCount = 0; this.t = 9; this.u = { uG: { value: 0 }, uIn: { value: 0 }, uTi: { value: V3(1, 1, 1) } };
    const m = mat(`in vec4 aN, iP, iQ, iG; uniform float uG; out vec3 P, N; out float ed, al; vec3 rot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); } void main(){ float t = max(0., uG - iG.x), a = t * iG.y * 5.; vec3 q = position / 8000. * iP.w * 1.075, n = aN.xyz; float c = cos(a), s = sin(a); q = rot(iQ, q); n = rot(iQ, n); q = vec3(c * q.x + s * q.y, -s * q.x + c * q.y, q.z); n = vec3(c * n.x + s * n.y, -s * n.x + c * n.y, n.z); P = iP.xyz + q * (1. - .35 * smoothstep(0., 1.4, t)); P += vec3(iG.z * t * 2.2 + .5 * (sin(t * 5. + iG.w) - sin(iG.w)), -7.5 * t * t, iG.w * .15 * t); N = n; ed = aN.w / 50.; al = 1. - smoothstep(.55, 1.35, t); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`, `${ENV} in vec3 P, N; in float ed, al; uniform float uIn; uniform vec3 uTi; void main(){ vec3 n = normalize(N), V = normalize(cameraPosition - P); if (dot(n, V) < 0.) n = -n; float f = pow(1. - max(dot(n, V), 0.), 1.6), l = .66 + .30 * n.y - .12 * n.x; vec3 c = mix(vec3(.50, .60, .68), vec3(.93, .97, 1.), l) * uTi * (ed > .5 ? .72 : 1.) + env(reflect(-V, n), .35) * .10; o_ = vec4(c, clamp((.74 + .26 * f - (ed > .5 ? -.1 : 0.)) * al * uIn, 0., 1.)); }`, { uRoom: skin.u.uRoom, ...this.u }, { ...OVER, side: THREE.DoubleSide, depthWrite: true }); this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 4; this.o.visible = false; scene.add(this.o); }
  from(s, wait) { const n = s.m; this.iP.array.set(s.iP.array.subarray(0, n * 4)); this.iQ.array.set(s.iQ.array.subarray(0, n * 4)); for (let i = 0; i < n; i++) this.iG.array.set([wait + (1 - i / n) * .55 + Math.random() * .16, Math.random() - .5, Math.random() - .5, Math.random() * 6 - 3], i * 4); this.iP.needsUpdate = this.iQ.needsUpdate = this.iG.needsUpdate = true; this.g.instanceCount = n; this.t = 0; this.o.visible = true; }
  tick(dt) { if (!this.o.visible) return; this.t += dt; this.u.uG.value = this.t; this.u.uIn.value = S(this.t / .28); if (this.t > 6) this.o.visible = false; }
}
```

Shedding: freeze the skin, after .27 s give her the new metal, from .34 s turn the whole jewel twice about its axis in 2.15 s while it rises by two pitches. That is exactly how a screw leaves a nut, so she slides out of the old skin without touching it. At 1.45 s the skin begins to fall from the tail. Then she sinks back.

## 5. Temperature in the alpha channel

The scene is drawn into a half-float target with 4× MSAA. Every material writes its colour and, in alpha, its temperature: room .09 to .11, letters .06, she .10 (up to .65 once she is warm), the arm .50 to .88 from `warm.webp`. Layers that only darken leave alpha alone (`blendSrcAlpha: Zero, blendDstAlpha: One`). The pointer warms a small 192 × 120 field that spreads, cools and scrolls with the page:

```glsl
uniform sampler2D uX; uniform vec2 uA, uB; uniform float uS, uD, uK, uAs; void main(){ vec2 u = v + vec2(0., uD), p = 1. / vec2(textureSize(uX, 0)); float c = texture(uX, u).r * .4 + .15 * (texture(uX, u + vec2(p.x, 0.)).r + texture(uX, u - vec2(p.x, 0.)).r + texture(uX, u + vec2(0., p.y)).r + texture(uX, u - vec2(0., p.y)).r); if (u.y < 0. || u.y > 1.) c = 0.; vec2 a = (v - uA) * vec2(uAs, 1.), b = (uB - uA) * vec2(uAs, 1.); float h = clamp(dot(a, b) / max(dot(b, b), 1e-6), 0., 1.), d = length(a - b * h); c = c * uK + uS * (exp(-d * d * 900.) + .16 * exp(-d * d * 90.)); o_ = vec4(min(c, 1.05), 0., 0., 1.); }
```

The last pass, normal picture and heat picture in one:

```glsl
uniform sampler2D uX, uB, uH; uniform float uT, uR, uAs, uPx; uniform vec2 uC;
vec3 pal(float x){ x = clamp(x, 0., 1.); vec3 c = mix(vec3(.020, .012, .075), vec3(.115, .030, .34), smoothstep(0., .17, x)); c = mix(c, vec3(.50, .03, .47), smoothstep(.14, .36, x)); c = mix(c, vec3(.90, .13, .25), smoothstep(.33, .54, x)); c = mix(c, vec3(1., .47, .07), smoothstep(.50, .71, x)); c = mix(c, vec3(1., .83, .28), smoothstep(.69, .87, x)); return mix(c, vec3(1., .985, .88), smoothstep(.86, 1., x)); }
void main(){ vec4 m = texture(uX, v), b = texture(uB, v); vec3 c = m.rgb + b.rgb * .10; vec2 q = v - .5; c *= 1. - dot(q, q) * .10; vec3 k = max(c - .72, 0.) / .28; c = min(c, .72) + .28 * (k / (1. + k)) * 1.06; c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); float g = fract(sin(dot(gl_FragCoord.xy + fract(uT) * 71., vec2(12.9898, 78.233))) * 43758.5453) - .5; c += g * .009;
  float d = length((v - uC) * vec2(uAs, 1.)), w = smoothstep(uR, uR - .05 - .10 * uR, d) * step(.001, uR); if (w > 0.) { float l = dot(m.rgb, vec3(.3, .6, .1)), t = mix(m.a, b.a, .62), h = texture(uH, v).r; t = t + h * (1.02 - t * .45) + (min(l, 1.3) - .5) * (.105 - .05 * t) + g * .022; vec2 s = fract(gl_FragCoord.xy / uPx / 3.); vec3 p = pal(t) * (.93 + .07 * step(.34, s.y)); p += vec3(1., .5, .2) * .5 * smoothstep(.05, 0., abs(d - uR + .03)) * (1. - smoothstep(1.0, 1.5, uR)); c = mix(c, p, w); } o_ = vec4(c, 1.); }
```

The circle opens in 1 s and closes in .55 s. The page gets the class `heat`, text turns white, a small "you 36.8°" travels with the pointer.

## 6. Shadows

One directional lamp from the upper left (−.50, .70, .62), a 1024² depth map of the snakes, soft edges that widen with distance, and contact shadows from 52 spheres along her body. For the hero both are computed once into a small picture (544 × 352: red = on the wall, green = on the faces of the letters) and read from there.

```glsl
uniform sampler2D uSD; uniform mat4 uSM; uniform float uSE; uniform vec4 uB[52];
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); } vec2 vog(int i, float n, float a){ float r = sqrt((float(i) + .5) / n), t = float(i) * 2.39996 + a; return r * vec2(cos(t), sin(t)); }
float sun(vec3 P, int n){ vec4 q = uSM * vec4(P, 1.); vec3 s = q.xyz * .5 + .5; if (any(lessThan(s.xy, vec2(.01))) || any(greaterThan(s.xy, vec2(.99)))) return 1.; float a = 6.2832 * ign(gl_FragCoord.xy), b = 0., m = 0., e = .5 / uSE; for (int i = 0; i < 10; i++) { float d = texture(uSD, s.xy + vog(i, 10., a) * 1.7 * e).r; if (d < s.z - .0012) { b += d; m += 1.; } } if (m < .5) return 1.; float w = clamp((s.z - b / m) * ${FAR.toFixed(1)} * .34, .07, 2.2) * e, r = 0.; for (int i = 0; i < n; i++) r += step(s.z - .0012, texture(uSD, s.xy + vog(i, float(n), a) * w).r); return r / float(n); }
float occ(vec3 P, vec3 N){ float o = 0.; for (int i = 0; i < 52; i++) { vec3 d = uB[i].xyz - P; float l = dot(d, d); o += max(dot(N, d) + uB[i].w * .3, 0.) * uB[i].w * uB[i].w / (l * sqrt(l) + .02); } return 1. / (1. + 1.15 * o); }
```

## 7. The arm

A photograph on a plane, drawn first. An ellipse nobody sees (4.06 × 5.4 cm) writes depth only and hides the far half of every turn. A second ellipse takes her shadow, reddish, as on skin.

```js
addArm(tex, warm, W) {
    const PX = 77.6, w = 1960 / PX, h = 3000 / PX, cx = 1456 / PX, cy = 1233 / PX, g = this.arm = new THREE.Group(), P = new THREE.PlaneGeometry(w, h); P.translate(w / 2 - cx, cy - h / 2, 0); this.armU = { ...this.G, uA: { value: tex }, uN: { value: tex }, uX: { value: 0 }, uW: { value: warm } }; const V = 'out vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
    const im = new THREE.Mesh(P, mat(V, 'in vec2 v; uniform sampler2D uA, uN, uW; uniform float uX; void main(){ vec4 a = texture(uA, v); if (uX > 0.) { vec4 b = texture(uN, v); a = mix(a, b, smoothstep(0., .12, uX * 1.12 - (1. - v.y))); } a.a *= smoothstep(0., .02, v.y); if (a.a < .004) discard; o_ = vec4(pow(a.rgb, vec3(2.2)) * 1.05, a.a); }', this.armU, { ...OVER, transparent: false, depthTest: false })); im.renderOrder = -6; g.add(im);
    const hot = new THREE.Mesh(P, mat(V, 'in vec2 v; uniform sampler2D uA, uW; void main(){ float a = texture(uA, v).a * smoothstep(0., .02, v.y); if (a < .02) discard; o_ = vec4(0., 0., 0., texture(uW, v).r * a + .1 * (1. - a)); }', this.armU, { transparent: false, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor })); hot.renderOrder = -5.5; g.add(hot);
    const E = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true), solid = new THREE.Mesh(E, new THREE.MeshBasicMaterial({ colorWrite: false })); solid.scale.set(W.a - .02, 16, W.b); solid.position.set(0, -5.4, 0); solid.renderOrder = -4; g.add(solid);
    const sh = new THREE.Mesh(E, mat('out vec3 P, N; out float y; void main(){ vec4 p = modelMatrix * vec4(position, 1.); P = p.xyz; y = p.y - modelMatrix[3].y; N = normalize(vec3(position.x / modelMatrix[0].x, 0., position.z / modelMatrix[2].z)); gl_Position = projectionMatrix * viewMatrix * p; }', `${SUN} in vec3 P, N; in float y; void main(){ vec3 n = normalize(N); float k = smoothstep(4.6, 3.2, abs(y)) * smoothstep(-.02, .30, n.z), f = mix(.50, 1., sun(P + n * .03, 14)) * occ(P, n); o_ = vec4(mix(vec3(1.), mix(vec3(.30, .13, .10), vec3(1.), f), k), 1.); }`, this.G, { ...MULT, depthTest: false })); sh.scale.set(W.a, 9.6, W.b); sh.position.set(0, -.6, 0); sh.renderOrder = -4.5; g.add(sh); g.position.set(W.x, W.y, 0); this.scene.add(g);
  }
```

## 8. Camera

Lens 26°. For each section: centre, height and width that have to be in the picture, turn, tilt, shift. Between two sections everything is mixed with a smoothstep (the distance on a log scale). Section heights 190, 230, 230, 190, 200 svh, each with a sticky 100svh child; positions are in screen heights `H`, the small height of the screen (`100svh`, measured on a hidden element), never `innerHeight`: on a phone the bars of the browser come and go, `innerHeight` changes with them and the scene would jump. The canvas covers the large height `L` (`100lvh`), and a resize that changes neither `W`, `H` nor `L` is ignored.

```js
// upright, the words come first: the box is as big as the room above them allows
const boxed = { k: 1, y: .235 }; function measure() { if (!tall) return; let e = $('#s5 .ask h2'), y = 0; while (e && !e.matches('.pin')) { y += e.offsetTop; e = e.offsetParent; } const u = W / 390, room = Math.max(90, y - 70); boxed.k = Math.min(1, room / 235 / u); boxed.y = (H / 2 + 16 * u * boxed.k - 62 - room / 2) / H; }
const POSE = (n) => ({ hero: tall ? [[0, 0, 1.5], 20, 30.6, 0, 0, 0, .115] : [[0, 0, 1.5], 20.6, 34.2, 0, 0, 0, .062], wrist: tall ? [[-1.7, WY + 2.2, 0], 20, 17.5, 0, .02, 0, H < 760 ? .235 : .19] : [[-1.4, WY + .6, 0], 19.6, 21, 0, .02, .17, 0], shed: tall ? [[.3, WY + .4 - (turns - 1) * .5, 0], 13, 11.6, -.34, .17, 0, .21] : [[.4, WY + .2 - (turns - 1) * .5, 0], 14, 14.5, -.34, .17, -.19, 0], family: tall ? [[0, WY - .8, 0], 20, 17, 0, .05, 0, H < 600 ? -.05 : .02] : [[2.1, WY - 1.0, 0], 22, 46, 0, .05, 0, -.02], home: tall ? [[.2, BOX.y + 2.6, 0], 14, 15.5 / boxed.k, 0, .60, 0, boxed.y] : [[.2, BOX.y + 2.4, 0], 16.5, 18, 0, .58, .19, 0] })[n];
const KEYS = [[0, 'hero'], [.22, 'hero'], [1.85, 'wrist'], [3.2, 'wrist'], [4.1, 'shed'], [5.5, 'shed'], [6.4, 'family'], [7.4, 'family'], [8.35, 'home'], [9.6, 'home']];
function camera(s) {
  let i = 0; while (i < KEYS.length - 2 && s > KEYS[i + 1][0]) i++; const A = POSE(KEYS[i][1]), B = POSE(KEYS[i + 1][1]), t = S((s - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])), D = (p) => Math.max(p[1] / 2 / TF, p[2] / 2 / TF / asp), v = view; v.c.set(...A[0]).lerp(V3(...B[0]), t); if (tall) v.c.x += [RX, 0, NX][0] * S((6.62 - s) / .16) * S((s - 5.75) / .5) + NX * S((s - 7.0) / .18) * S((8.0 - s) / .45); v.d = Math.exp(mix(Math.log(D(A)), Math.log(D(B)), t)); v.az = mix(A[3], B[3], t) + orb * S((s - 3.6) / .4) * S((6.0 - s) / .4); v.el = mix(A[4], B[4], t); v.sx = mix(A[5], B[5], t); v.sy = mix(A[6], B[6], t);
  const px = ptr.on ? (ptr.x / W - .5) : 0, py = ptr.on ? (ptr.y / H - .5) : 0; ptr.sx = (ptr.sx || 0) + (px - (ptr.sx || 0)) * .06; ptr.sy = (ptr.sy || 0) + (py - (ptr.sy || 0)) * .06; const az = v.az + ptr.sx * .10, el = v.el - ptr.sy * .06, ce = Math.cos(el); v.c.y += (v.ld = (v.ld || 0) + ((v.lead || 0) - (v.ld || 0)) * .12); cam.position.set(v.c.x + v.d * Math.sin(az) * ce, v.c.y + v.d * Math.sin(el), v.c.z + v.d * Math.cos(az) * ce); cam.lookAt(v.c); cam.setViewOffset(W, H, -v.sx * W, v.sy * H, W, L); cam.updateMatrixWorld();
}
```

She travels with `q`: letters until .18, wrist at 1.92, stays until 7.38, box at 8.62. `q` is limited to 120 cm per second.

## 9. The rest of the scene

- Plaster stands, turned profiles, colour `(.74, .81, .855)`, they rise from below. Ring: helix radius 1.03, scale .37, 96 links. Choker: 4.72 × 4.86 plus .43, sagging 1.5 cm at the front, scale .92, 150 links.
- Box: radius 5.2, wall .28, height 4.14, fourteen holes at height 2.25, dark blue inside. The lid falls with 160 cm/s², bounces once (× .24). The eyes appear 1.1 s after that and blink every 4.3 s.

## 10. Words

```js
export const COPY = {
  en: { title: 'Sangfroid: cold-blooded jewellery', sub: 'She follows warmth. Right now, that’s you.', intro: 'Cold-blooded jewellery, 172 links, one opinion.', eyes: 'Her eyes', gems: ['Emerald', 'Ruby', 'Sapphire', 'Diamond'], mood: ['Jealous.', 'Up all night.', 'Not impressed.', 'Sees through you.'], see: 'What she sees', seen: 'Enough', you: 'you',
    h2: 'She needs four minutes.', p2: 'Gold is as cold as the room until somebody wears it. Then she takes your temperature and keeps it.', room: 'Room', wearing: 'You', skin: 'Your skin', tones: ['Fair', 'Olive', 'Brown', 'Deep'],
    h3: 'She sheds.', p3: 'You change your mind, she changes her skin.', skins: ['Black lacquer', 'Yellow gold', 'White gold', 'Rose gold', 'Green lacquer'], turns: 'Round the wrist', turnN: ['Once', 'Twice', 'Three times'], drag: 'Drag to turn her',
    h4: 'Three of them. None of them bite.', names: ['Petit-Froid', 'Sang-Froid', 'Grand-Froid'], kinds: ['Ring', 'Bracelet', 'Choker'], pick: 'Take this one', picked: 'This one',
    h5: 'Take her home.', p5: 'She travels in a box with air holes. She doesn’t need them. They are for you.', wrist: ['Finger', 'Wrist', 'Neck'], unit: 'cm', pack: 'Pack her', total: 'Total', done: 'She’s in.', doneL: (n, d) => `Order ${n}, at your door ${d}. Keep below 37\u00a0°C. Do not feed.`, open: 'Let her out', less: 'Smaller', more: 'Larger',
    price: (v) => '€' + v.toLocaleString('en-GB'), deg: (v) => v.toFixed(1), lang: 'FR', langL: 'Passer en français', on: 'Turn the sound on', off: 'Turn the sound off', noGL: 'This page draws with WebGL 2, which this browser does not offer.', demo: 'This is a design demo. Nothing is sold here.' },
  fr: { title: 'Sangfroid : bijoux à sang froid', sub: 'Elle suit la chaleur. En ce moment, c’est vous.', intro: 'Bijoux à sang froid, 172 maillons, un avis.', eyes: 'Ses yeux', gems: ['Émeraude', 'Rubis', 'Saphir', 'Diamant'], mood: ['Jalouse.', 'Pas dormi.', 'Pas impressionnée.', 'Elle lit en vous.'], see: 'Ce qu’elle voit', seen: 'Assez vu', you: 'vous',
    h2: 'Il lui faut quatre minutes.', p2: 'L’or a la température de la pièce, jusqu’à ce que quelqu’un le porte. Alors elle prend la vôtre et la garde.', room: 'La pièce', wearing: 'Vous', skin: 'Votre peau', tones: ['Claire', 'Mate', 'Brune', 'Foncée'],
    h3: 'Elle mue.', p3: 'Vous changez d’avis, elle change de peau.', skins: ['Laque noire', 'Or jaune', 'Or blanc', 'Or rose', 'Laque verte'], turns: 'Autour du poignet', turnN: ['Un tour', 'Deux tours', 'Trois tours'], drag: 'Glissez pour la faire tourner',
    h4: 'Elles sont trois. Aucune ne mord.', names: ['Petit-Froid', 'Sang-Froid', 'Grand-Froid'], kinds: ['Bague', 'Bracelet', 'Ras-du-cou'], pick: 'Choisir celle-ci', picked: 'Celle-ci',
    h5: 'Emmenez-la.', p5: 'Elle voyage dans une boîte percée de trous d’aération. Elle n’en a pas besoin. C’est pour vous.', wrist: ['Doigt', 'Poignet', 'Cou'], unit: 'cm', pack: 'L’emballer', total: 'Total', done: 'Elle est dedans.', doneL: (n, d) => `Commande ${n}, chez vous ${d}. À garder sous 37\u00a0°C. Ne pas nourrir.`, open: 'La laisser sortir', less: 'Plus petit', more: 'Plus grand',
    price: (v) => v.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0') + '\u00a0€', deg: (v) => v.toFixed(1).replace('.', ','), lang: 'EN', langL: 'Switch to English', on: 'Mettre le son', off: 'Couper le son', noGL: 'Cette page dessine avec WebGL 2, que ce navigateur ne propose pas.', demo: 'Ceci est une démo de design. Rien n’est en vente ici.' },
};
```

## 11. Layout and colour

Ice `#dfe8ec` to `#c9d6dc`, ink `#0c1419`, buttons white at 55 %, corners 3 px. There is no accent colour: colour belongs to the metal, the stones, the skin and the heat. Headlines in the display face, up to 78 px; the thermometer up to 150 px. Text left at the wrist and the box, right when she sheds. On an upright phone the scene moves up and the text sits below it, over a veil at the wrist.

Keep the bottom right corner (200 × 46 px) free.

## 12. Sound

Off until asked for, all synthesised: scales on scales (noise at 5200 Hz, louder when she is fast), a hiss (6500 to 4200 Hz), three notes for each stone, 46 dry clicks for the shedding, a thud for the lid, a low hum in the heat picture.

## 13. Access

Stones, skin tones, metals and turns are radio groups with arrow keys; Escape ends the heat picture. Sizes have real buttons. If no pointer moves for 9 s (2.5 s after a touch) she looks around by herself.

## 14. Check before you say it is done

- She never cuts through a letter, on the way in or out.
- Scroll quickly from top to bottom and back: she arrives everywhere, in one piece.
- Heat picture at the wrist after 3 s and after 13 s: first violet on yellow, then orange.
- Change the metal three times quickly: one shedding ends, the next begins with the last choice.
- One, two, three turns, then scroll on to the box.
- Hold the mouse still, drag, tap: heat, turning, hiss, never two at once.
- 390 × 664 (an iPhone with its bars), 390 × 844, 1280 × 720 and 1440 × 900, English and French.
