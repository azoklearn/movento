Build **Fool House**, a card trick in a dark room. One full-screen real-time 3D scene, one lamp, four cards of engraved glass, and a rigged result.

What the visitor sees and does:

1. **Black room.** The pointer is a small lamp and the only light. Four glass cards fly up from below and settle in a fan: *The Sun*, *The Moon*, *The Star*, *The Hand*. "Four cards. One of them is the Fool."
2. **Looking around.** Close to the lamp the engravings glow white, further away the grooves split the light into colours that run as the lamp moves. Each card throws its engraving on the wall behind it, red, green and blue a little apart. In letters as high as a card, "Pick a card." is painted on that wall: it can only be read where the lamp is. The floor is black lacquer and shows the cards upside down.
3. **Pick one.** The other three drop away. The chosen card comes forward and turns over. On its back it is **the Fool**, juggling the four cards. "The Fool."
4. **It breaks.** Cracks run out from one point, the card bursts into 94 clean-edged pieces that slow down in the air and tumble. They come apart into 7,000 slivers, the slivers swirl round and build, from the foot up, the bust of a jester in **faceted glass**, with real refraction and coloured light bands on the wall. "Every time."
5. **He turns to the lamp** a little. A line says "You picked the Star. It was the Fool." and a counter keeps score: "Fools: 1 of 1".
6. **Shuffle.** The jester flies apart from the top down, four new cards are dealt, the wall says "Pick another." And of course it is the Fool again. The wall knows five openings.

It must run at a steady 60 fps or more. Never fake motion with a low frame rate or CSS steps. Behind the loading screen, draw one frame with the jester in it (the mirror pass and the refraction pass too), so that his first real frame does not stumble.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no controls, no loaders, no post-processing library, no physics.

Files: `index.html`, `css/style.css`, `js/main.js` (the trick: one clock, hands, words), `js/table.js` (room, lamp, cards), `js/fool.js` (slivers and jester), `js/gfx.js` (passes), `js/copy.js`, `js/sound.js`.

One card is 1 × 1.5 units. y is up, the wall stands at z = −1.55, the floor at y = −1.42. Everything advances from one `tick(dt)` with `dt` capped at 50 ms, and **every position in the trick is a function of the seconds since the pick**, so it looks the same at 30, 60 and 120 Hz.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/fool-house/` (link to the files or download them into the same paths)

| File | What it is |
|---|---|
| `assets/sun.webp` `moon.webp` `star.webp` `hand.webp` | Copper engravings, white lines on black, 886 × 1222. |
| `assets/fool.webp` | The Fool, same size. |
| `assets/fool.bin` | 6,999 triangles, each with a place on the card and a place on the jester. Gzip, 235 kB. |
| `fonts/gotisch.woff2` | Grenze Gotisch, variable, weight 100 to 900: cards, wall, name, button. |
| `fonts/grenze-400.woff2` `grenze-600.woff2` | Grenze, for the small lines. |

**`fool.bin`.** After gunzip: a little-endian uint32 with the length of a JSON header, the header `{ tris, shards: [[x, y] …], hit: [x, y] }`, then 12 columns of int16, each `tris × 3` long: card x, card y (÷ 16000), number of the piece, crack edges of the triangle (3 bits), jester x, y, z (÷ 16000), facet normal x, y, z (÷ 32000), corner 0–2, a random number (÷ 32000). `shards` are the centres of the pieces, `hit` is where the blow lands.

## 3. The lamp

A point on the plane z = .80 under the pointer (`1.62` while the trick runs), followed with `1 − e^(−13 dt)`. After six seconds without a pointer it wanders by itself on two slow sines. On touch screens it is the finger. Its power fades in at the start and flickers by 3 %. Everything on the page is lit by it by formula: there are no three.js lights.

## 4. Room, cards and glass, complete

The heart is `PANE`: what an engraved, bevelled pane does with one small lamp. Grooves are a grating (a phase from the half vector picks the colour), the bevel catches the lamp, the far edge lets it out as a spectrum. The wall shoots a ray from every point back to the lamp; where it goes through a card, the engraving is thrown on the wall.

```js
// A black room, a light in your hand, four cards of engraved glass and what they throw on the wall behind them.
import * as THREE from 'three';
import { SPECTRUM } from './gfx.js';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, CW = 1, CH = 1.5, WALLZ = -1.55, FLOOR = -1.42;
export const G = { uP: { value: V3(0, 0, 1) }, uT: { value: 0 }, uPow: { value: 1 }, uTint: { value: V3(1, .93, .82) } };
export const LAMP = `${SPECTRUM} uniform vec3 uP, uTint; uniform float uT, uPow; float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`;
// what an engraved, bevelled pane does with one small lamp. v = place on the card, e = how deep it is engraved there
export const PANE = `${LAMP}
vec3 pane(vec2 v, float e, vec3 P, vec3 N, vec3 T, vec3 B, out float al){
  vec3 V = normalize(cameraPosition - P), Q = uP - P; float r2 = dot(Q, Q), r = sqrt(r2); vec3 L = Q / r, H = normalize(L + V); float at = uPow / (.10 + r2 * 1.55), d = rr(v, vec2(${CW / 2}, ${CH / 2}), .07);
  // the grooves: white close to the lamp, split into colours further away
  float ph = dot(H, T) * 1.9 + dot(H, B) * 2.6; vec3 rb = spec(fract(ph)) * 1.25 + spec(fract(ph * 1.7 + .4)) * .35; float far = smoothstep(.16, .95, length(Q.xy)); vec3 c = uTint * mix(vec3(1.), rb * 1.5, far * .85) * e * at * .70;
  float nh = max(dot(N, H), 0.); c += uTint * (pow(nh, 1500.) * 6. + pow(nh, 90.) * .10) * at * .5; c += uTint * .010 * at;
  // the bevel catches it, the far edge lets it out again as a spectrum
  vec2 q = abs(v) - vec2(${CW / 2 - .07}, ${CH / 2 - .07}); vec2 o = sign(v) * (min(q.x, q.y) > 0. ? normalize(q) : q.x > q.y ? vec2(1., 0.) : vec2(0., 1.)); vec3 O = T * o.x + B * o.y, nb = normalize(N + O * .95); float ed = smoothstep(-.026, -.018, d) * smoothstep(.0, -.004, d), ln = smoothstep(.0035, .0, abs(d + .026));
  float out_ = max(-dot(O, L), 0.); c += ed * (uTint * pow(max(dot(nb, H), 0.), 26.) * 1.5 * at + spec(fract(dot(v, vec2(.9, 1.3)) + r * .7)) * out_ * out_ * at * .55 + uTint * .02 * at) + ln * uTint * .10 * at;
  al = .70 * smoothstep(.002, -.002, d); return c * step(d, 0.); }`;
export class Table {
  constructor(gfx) {
    this.gfx = gfx; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 40); this.cards = []; this.uM = Array.from({ length: 4 }, () => new THREE.Matrix4()); this.uO = [1, 1, 1, 1]; this.art = [null, null, null, null, null];
    // wall and floor. A ray from every point back to the lamp: if it goes through a card, the engraving is thrown here, each colour a little differently
    const P = [], I = []; const L = [[4.2, WALLZ]]; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; L.push([FLOOR + .5 - Math.sin(a) * .5, WALLZ + .5 - Math.cos(a) * .5]); } L.push([FLOOR, 6]); L.forEach(([y, z], i) => { P.push(-7, y, z, 7, y, z); if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    this.wallU = { ...G, uM: { value: this.uM }, uO: { value: this.uO }, uA0: { value: null }, uA1: { value: null }, uA2: { value: null }, uA3: { value: null }, uW: { value: null }, uWk: { value: 1 }, uFool: { value: 0 }, uFp: { value: V3(0, .1, .4) }, uRf: { value: gfx.floor.texture }, uRs: { value: new THREE.Vector2(1, 1) }, uWr: { value: new THREE.Vector4(0, .12, 6.4, 3.2) } };
    this.wall = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.wallU, vertexShader: 'varying vec3 P, n; void main(){ P = position; n = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `${LAMP} varying vec3 P, n; uniform mat4 uM[4]; uniform float uO[4], uWk, uFool; uniform vec3 uFp; uniform vec2 uRs; uniform vec4 uWr; uniform sampler2D uRf; uniform sampler2D uA0, uA1, uA2, uA3, uW;
float art(int i, vec2 u){ return i == 0 ? textureLod(uA0, u, 2.2).r : i == 1 ? textureLod(uA1, u, 2.2).r : i == 2 ? textureLod(uA2, u, 2.2).r : textureLod(uA3, u, 2.2).r; }
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec3 N = normalize(n); if (dot(N, cameraPosition - P) < 0.) N = -N; vec3 c = vec3(0.); vec3 Q = uP - P; float r2 = dot(Q, Q), nl = max(dot(N, Q / sqrt(r2)), 0.); vec3 light = uTint * uPow * nl / (.55 + r2 * 1.1) * .115;
  vec3 tr = vec3(1.), add = vec3(0.); for (int i = 0; i < 4; i++) { if (uO[i] < .01) continue; for (int k = 0; k < 3; k++) { float s = 1. + (float(k) - 1.) * .030; vec3 a = (uM[i] * vec4(P, 1.)).xyz, b = (uM[i] * vec4(uP, 1.)).xyz; if (b.z * a.z > 0.) continue; float t = a.z / (a.z - b.z); vec2 q = mix(a.xy, b.xy, t) * s; float d = rr(q, vec2(${CW / 2}, ${CH / 2}), .07), w = .012 + .03 * (1. - t); float in_ = smoothstep(w, -w, d); vec2 u = vec2(q.x, q.y / ${CH}) + .5; float e = art(i, u); tr[k] *= mix(1., .42, in_ * uO[i]); add[k] += uO[i] * (in_ * e * 1.9 + smoothstep(w * 2.4, 0., abs(d + .006)) * 1.5); } }
  float grain = .82 + .36 * vn(P.xy * 34. + P.z * 21.); c = light * (tr + add * 1.25) * grain;
  if (P.y > ${FLOOR + .5}) { vec2 u = (P.xy - uWr.xy) / uWr.zw + .5; float w = texture2D(uW, u).r * uWk; vec3 H = normalize(Q / sqrt(r2) + normalize(cameraPosition - P)); c += w * light * tr * (11. + 7. * pow(max(dot(N, H), 0.), 30.)) * mix(vec3(1.), spec(fract(P.x * .33 + uP.x * .5 + P.y * .4)) * 1.7, smoothstep(.25, 1.5, length(Q.xy)) * .75); }
  // the floor is lacquer: the lamp stands in it upside down
  if (N.y > .6) { vec3 V = normalize(P - cameraPosition), R = reflect(V, N); vec3 K = uP - P; float t = max(dot(K, R), 0.), d = length(K - R * t); c += uTint * uPow * (.020 / (.02 + d * d * 6.)) * .35 * (.04 + pow(1. - max(dot(-V, N), 0.), 4.)); vec2 s = gl_FragCoord.xy / uRs; s.x = 1. - s.x; float far = clamp((P.z + 1.) * .35, 0., 1.), F = .05 + .95 * pow(1. - max(dot(-V, N), 0.), 5.); vec3 m = vec3(0.); float gn = (vn(P.xz * 9.) - .5) * .006; for (int i = -2; i <= 2; i++) for (int j = -1; j <= 1; j++) m += texture2D(uRf, s + vec2(float(i) * .0016 + gn, float(j) * .0034 + gn * 1.6)).rgb; c += min(m / 15., vec3(3.)) * (F * 1.5 + .03) * smoothstep(1., .9, N.y < .98 ? 1. : 0.); }
  if (uFool > .001) { vec3 f = P - uFp; vec2 e = normalize((P - uP).xz + 1e-4); float a = atan(P.x - uFp.x, abs(P.z - uFp.z) + .2) ; float ry = pow(max(0., .5 + .5 * sin(a * 23. + vn(vec2(a * 9., uP.x * 2.)) * 6.)), 7.) * vn(vec2(a * 17., uP.y * 3. + uP.x)); float q = exp(-abs(length(f.xy * vec2(.8, 1.)) - .95 - .25 * vn(vec2(a * 5., uP.x))) * 1.7); c += spec(fract(length(f) * 1.05 + a * .7)) * ry * q * uFool * .30 * uPow; float s = smoothstep(.75, .15, length((P.xy - uFp.xy - (uFp.xy - uP.xy) * .5) * vec2(1., .72))); c *= 1. - .55 * s * uFool; }
  gl_FragColor = vec4(c, 1.); }` })); this.wall.frustumCulled = false; this.scene.add(this.wall);
    // dust in the air, only there where the light is
    const N = 420, dp = new Float32Array(N * 3), dr = new Float32Array(N); for (let i = 0; i < N; i++) { dp[i * 3] = (Math.random() - .5) * 5; dp[i * 3 + 1] = Math.random() * 3.6 - 1.4; dp[i * 3 + 2] = Math.random() * 3.2 - 1.2; dr[i] = Math.random(); } const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('r', new THREE.BufferAttribute(dr, 1)); this.dustU = { ...G, uS: { value: 1 } };
    this.dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: this.dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float r; uniform vec3 uP; uniform float uT, uS; varying float b; void main(){ vec3 p = position + vec3(sin(uT * .11 + r * 40.), sin(uT * .09 + r * 70.), cos(uT * .10 + r * 55.)) * .16; vec3 d = p - uP; b = .30 / (.03 + dot(d, d) * 5.); vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = uS * (.006 + .012 * r * r) / -q.z; }', fragmentShader: 'varying float b; uniform vec3 uTint; uniform float uPow; void main(){ vec2 q = gl_PointCoord - .5; gl_FragColor = vec4(uTint * b * uPow * smoothstep(.25, .0, dot(q, q) * 1.) * .55, 1.); }' })); this.dust.frustumCulled = false; this.scene.add(this.dust);
    this.flameU = { ...G }; this.flame = new THREE.Sprite(new THREE.SpriteMaterial()); this.flame = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.ShaderMaterial({ uniforms: this.flameU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v = uv - .5; vec4 q = viewMatrix * modelMatrix * vec4(0., 0., 0., 1.); q.xy += position.xy; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec2 v; uniform vec3 uTint; uniform float uPow; void main(){ float r = length(v) * 2.; float c = exp(-r * r * 1300.) * 3.4 + exp(-r * r * 90.) * .30 + pow(max(0., 1. - r), 4.) * .10; gl_FragColor = vec4(uTint * c * uPow, 1.); }' })); this.flame.renderOrder = 20; this.scene.add(this.flame);
    this.build();
  }
  build() { // four panes; under each its own reflection in the lacquer
    const g = new THREE.PlaneGeometry(CW + .01, CH + .01, 1, 1), vs = 'varying vec2 v; varying vec3 P, N, T, B; void main(){ v = position.xy; mat3 m = mat3(modelMatrix); N = normalize(m * vec3(0., 0., 1.)); T = normalize(m * vec3(1., 0., 0.)); B = normalize(m * vec3(0., 1., 0.)); vec4 w = modelMatrix * vec4(position, 1.); P = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
    const fs = (mir) => `${PANE} varying vec2 v; varying vec3 P, N, T, B; uniform sampler2D uA, uZ; uniform float uFade; void main(){ float f = gl_FrontFacing ${mir ? '' : ''}? 1. : -1.; vec2 u = vec2(v.x * f, v.y / ${CH}) + .5; float e = f > 0. ? texture2D(uA, u).r : texture2D(uZ, u).r; float al; vec3 p = P${mir ? '; p.y = ' + (2 * FLOOR).toFixed(3) + ' - p.y' : ''}; vec3 c = pane(v, e, p, normalize(N) * f, normalize(T), normalize(B), al); ${mir ? 'c *= .34 * smoothstep(-1.5, .0, P.y - ' + FLOOR.toFixed(3) + ') ; al *= .4;' : ''} gl_FragColor = vec4(c * uFade, al * uFade); }`;
    for (let i = 0; i < 4; i++) { const u = { ...G, uA: { value: null }, uZ: { value: null }, uFade: { value: 1 } }, mk = (m) => new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs(m), side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })), m = mk(false); m.renderOrder = 5 + i; m.frustumCulled = false; this.scene.add(m); this.cards.push({ m, u, i, p: V3(), r: new THREE.Euler(), s: 1, lift: 0, o: 1, vp: V3() }); }
  }
  sync() { for (const c of this.cards) { c.m.position.copy(c.p); c.m.rotation.copy(c.r); c.m.scale.setScalar(c.s); c.m.updateMatrixWorld(); this.uM[c.i].copy(c.m.matrixWorld).invert(); this.uO[c.i] = c.m.visible ? c.o : 0; c.u.uFade.value = c.o; } this.flame.position.copy(G.uP.value); }
}
```

Card faces are 1024 × 1536 canvases made at the start: the engraving at (52, 98) with 664 × 916 in a 768 × 1152 grid, two rounded frames (36 px and 46 px in, radius 26 and 18), a rule at 88 and 128 from the edges, the name in Grenze Gotisch 640, 66 px, the number in Roman numerals (the Fool has 0). Black background, `NoColorSpace`, mipmaps, anisotropy 8. The names change with the language, so the faces are drawn again then.

The words on the wall are one 2048 × 1024 canvas: first line top left up to 470 px high, second line bottom right. To change them, fade `uWk` to 0, redraw, fade in.

## 5. Slivers and jester, complete

One geometry, two materials. While a sliver is on its way it is a scrap of engraved glass; when it has arrived it is a facet that refracts, once in and once out, with three indices of refraction. The normals of the far side come from a pass of their own.

```js
// Seven thousand slivers. Each has a place on the card and a place on the jester; one clock takes it from here to there.
import * as THREE from 'three';
import { PANE, G, V3, CH } from './table.js';
export async function loadFool(url, tell) {
  const res = await fetch(url), size = +res.headers.get('content-length') || 234000, rd = res.body.getReader(), got = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; got.push(value); n += value.length; tell(Math.min(1, n / size)); }
  const blob = new Blob(got), raw = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().catch(() => blob.arrayBuffer()), len = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))), N = head.tris * 3, col = (i) => new Int16Array(raw.slice(4 + len + i * N * 2, 4 + len + (i + 1) * N * 2));
  const pack = (cols, k) => { const a = new Float32Array(N * cols.length), c = cols.map(col); for (let i = 0; i < N; i++) for (let j = 0; j < c.length; j++) a[i * c.length + j] = c[j][i] / k; return new THREE.BufferAttribute(a, cols.length); };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', pack([4, 5, 6], 16000)); g.setAttribute('aA', pack([0, 1], 16000)); g.setAttribute('aK', pack([2, 3, 10], 1)); g.setAttribute('aN', pack([7, 8, 9], 32000)); g.setAttribute('aR', pack([11], 32000)); return { g, shards: head.shards, hit: head.hit };
}
export class Fool {
  constructor(table, data) {
    const n = data.shards.length, U = this.u = { ...G, uCn: { value: data.shards.map((s) => new THREE.Vector2(...s)) }, uHit: { value: new THREE.Vector2(...data.hit) }, uCard: { value: new THREE.Matrix4() }, uFm: { value: new THREE.Matrix4() }, uB: { value: 0 }, uC: { value: 0 }, uE: { value: 0 }, uZ: { value: null }, uBk: { value: table.gfx.back.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uFc: { value: V3(0, .1, .4) } };
    const VS = `attribute vec2 aA; attribute vec3 aK, aN; attribute float aR; uniform vec2 uCn[${n}], uHit; uniform mat4 uCard, uFm; uniform float uB, uE; varying vec2 v; varying vec3 P, N, T, B, vb; varying float w, fd, fly; flat varying int fl;
float hs(float n){ return fract(sin(n * 78.233 + 1.7) * 43758.5453); } mat3 rot(vec3 a, float t){ float c = cos(t), s = sin(t), k = 1. - c; return mat3(c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s, a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s, a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k); }
void main(){ int id = int(aK.x + .5); vec2 c = uCn[id], q = c - uHit; float r = length(q), h1 = hs(aK.x), h2 = hs(aK.x + 31.), h3 = hs(aK.x + 57.), t = max(0., uB - r * .13), go = step(.0001, t); v = aA; fl = int(aK.y + .5); vb = vec3(aK.z < .5, abs(aK.z - 1.) < .5, aK.z > 1.5);
  // the blow: pieces leave as they are, slow down in the air, tumble
  vec3 d = normalize(vec3(q / (r + .15), -.7 - 1.3 * h1 * (1. - min(r, 1.)))), off = d * (1. - exp(-t * 2.6)) * (.30 + .80 * h2); off.y -= .07 * t * t; mat3 R = rot(normalize(vec3(h1, h2, h3) - .5 + .001), go * (1. - exp(-t * 1.5)) * (1. + 4.2 * h3)); vec3 a = R * vec3(aA - c, 0.) + vec3(c, 0.) + off; a = (uCard * vec4(a, 1.)).xyz; mat3 C = mat3(uCard) * R; vec3 na = normalize(C[2]);
  // then every sliver finds its facet, from the foot up
  float st = .50 + aR * .50 + (position.y + .69) / 2.34 * .85, s = clamp((uB - st) / 1.0, 0., 1.); s = s * s * (3. - 2. * s); vec3 j = (uFm * vec4(position, 1.)).xyz, nj = mat3(uFm) * aN; nj = dot(nj, nj) < 1e-8 ? vec3(0., -1., 0.) : normalize(nj); vec3 p = mix(a, j, s); float k = 4. * s * (1. - s), an = k * (.9 + aR * 1.3); vec2 o = uFm[3].xz, z = p.xz - o; p.xz = o + mat2(cos(an), sin(an), -sin(an), cos(an)) * z * (1. + k * .35); p.y += k * .16 * (aR - .3);
  vec3 nm = mix(na, nj, s); N = dot(nm, nm) < 1e-6 ? nj : normalize(nm); T = normalize(C[0]); B = normalize(C[1]); w = smoothstep(.97, 1., s); fly = go * (1. - w); fd = 1.;
  if (uE > 0.) { float e = max(0., uE - (1.66 - position.y) * .16 - aR * .22); p += (nj * 1.1 + vec3(sin(aR * 91.), cos(aR * 73.) * .5, sin(aR * 57.)) * .9) * e * e * 1.6; p.y -= e * e * .7; w *= 1. - min(1., e * 9.); fly = 1. - w; fd = 1. - smoothstep(.15, .85, e); }
  P = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
    const FH = `${PANE} varying vec2 v; varying vec3 P, N, T, B, vb; varying float w, fd, fly; flat varying int fl;`;
    // slivers in the air, and the card itself while it only has cracks
    const air = `${FH} uniform sampler2D uZ; uniform vec2 uHit; uniform float uC; void main(){ if (w > .5 || fd < .01) discard; float f = gl_FrontFacing ? 1. : -1.; vec2 u = vec2(-v.x, v.y / ${CH}) + .5; float e = texture2D(uZ, u).r * (1. - w), al; vec3 c = pane(v, e, P, normalize(N) * f, normalize(T), normalize(B), al); vec3 Q = uP - P; float at = uPow / (.10 + dot(Q, Q) * 1.55); vec3 b = vb / fwidth(vb); float ln = 0.; for (int i = 0; i < 3; i++) if ((fl >> i & 1) == 1) ln = max(ln, smoothstep(1.7, .3, b[i])); float seen = smoothstep(0., .05, uC - length(v - uHit)); float all_ = smoothstep(1.5, .2, min(b.x, min(b.y, b.z))) * fly;
  vec3 sp = spec(fract(dot(v, vec2(1.7, 2.3)) + dot(N, normalize(Q)) * .9)); c += (ln * seen * (.55 * uTint + sp * .9) + all_ * sp * .35 * (1. - ln)) * at * .8; vec3 V = normalize(cameraPosition - P); c += fly * sp * pow(1. - abs(dot(V, N)), 3.) * at * .5; gl_FragColor = vec4(c * fd, (mix(al, .22, clamp(fly * 1.4, 0., 1.))) * fd); }`;
    // facets that have arrived: real refraction, once in and once out, three colours apart
    const solid = `${FH} uniform sampler2D uBk; uniform vec2 uRes; uniform vec3 uFc; uniform mat4 viewMatrix_;
vec3 room(vec3 d){ vec3 L = normalize(uP - uFc); float a = max(dot(d, L), 0.), at = uPow / (.55 + .45 * dot(uP - uFc, uP - uFc)); vec3 c = uTint * (pow(a, 700.) * 34. + pow(a, 42.) * 1.5 + pow(a, 6.) * .16) * at; float p = atan(d.x, d.z), y = 1. - smoothstep(.55, .95, abs(d.y)); c += y * (.95 * smoothstep(.10, .03, abs(p + 1.95)) + .60 * smoothstep(.05, .01, abs(p + 1.62)) + .85 * smoothstep(.13, .04, abs(p - 1.75)) + 1.1 * smoothstep(.07, .02, abs(abs(p) - 2.85)) + .22 * smoothstep(.05, .02, abs(p - .55))) * vec3(.80, .92, 1.10) * .62; c += smoothstep(.72, .95, d.y) * .42 + .006; return c; }
void main(){ if (w <= .5) discard; vec3 n = normalize(N), V = normalize(P - cameraPosition); if (dot(n, V) > 0.) discard; float nv = max(dot(-V, n), 0.), F = .045 + .955 * pow(1. - nv, 5.); vec2 s = gl_FragCoord.xy / uRes; vec3 c = vec3(0.);
  for (int k = 0; k < 3; k++) { float io = 1.43 + .055 * float(k); vec3 r = refract(V, n, 1. / io), rv = mat3(viewMatrix) * r; vec4 b = texture2D(uBk, s + rv.xy * vec2(uRes.y / uRes.x, 1.) * .060); vec3 nb = b.a > .5 ? normalize(b.xyz) : -n; vec3 o = refract(r, -nb, io); vec3 q = reflect(r, -nb); float tir = step(dot(o, o), .01); c[k] = mix(room(tir > .5 ? q : o)[k], room(refract(q, n, io) + q * .001)[k], .18); }
  c = c * (1. - F) * vec3(.96, .99, 1.) + room(reflect(V, n)) * F * 1.5; vec3 H = normalize(normalize(uP - P) - V); c += uTint * pow(max(dot(n, H), 0.), 420.) * 5. * uPow; vec3 b3 = vb / fwidth(vb); float ed = smoothstep(1.3, .2, min(b3.x, min(b3.y, b3.z))); c += ed * .018 * vec3(.8, .95, 1.1) * uPow; gl_FragColor = vec4(c, 1.); }`;
    const mk = (fs, o) => { const m = new THREE.Mesh(data.g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: fs, ...o })); m.frustumCulled = false; m.visible = false; return m; };
    this.solid = mk(solid, { side: THREE.FrontSide }); this.solid.renderOrder = 2; this.air = mk(air, { side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); this.air.renderOrder = 12; table.scene.add(this.solid, this.air);
    this.bs = new THREE.Scene(); const bm = mk('varying vec3 P, N; varying float w; void main(){ if (w <= .5) discard; gl_FragColor = vec4(normalize(N), 1.); }', { side: THREE.BackSide }); bm.visible = true; this.bs.add(bm);
  }
  show(v) { this.air.visible = v; this.solid.visible = v; }
  back(r, cam) { r.render(this.bs, cam); }
}
```

## 6. Passes, complete

Half-float picture with 4× MSAA, the same scene from under the floor at half size, six steps of glow, and long rays towards the lamp that split into colours.

```js
// Passes: the room into a half-float picture, glow, and long rays that split into colours away from the light.
import * as THREE from 'three';
const Q = new THREE.PlaneGeometry(2, 2), VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export const SPECTRUM = 'vec3 spec(float t){ t = clamp(t, 0., 1.); vec3 a = (t - vec3(.80, .50, .20)) / vec3(.20, .19, .17); vec3 c = exp(-a * a); c.r += .30 * exp(-pow((t - .04) / .07, 2.)); return c; }';
export class Gfx {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' }); r.autoClear = false; r.setClearColor(0, 1); r.outputColorSpace = THREE.LinearSRGBColorSpace;
    const T = (o) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.main = T({ samples: 4, depthBuffer: true }); this.back = T({ depthBuffer: true, samples: 4 }); this.lv = Array.from({ length: 6 }, () => T()); this.up = Array.from({ length: 5 }, () => T()); this.rays = T(); this.floor = T({ depthBuffer: true }); this.fcam = new THREE.PerspectiveCamera(); this.fcam.matrixAutoUpdate = false; this.fcam.matrixWorldAutoUpdate = false;
    const M = (u, f) => { const m = new THREE.Mesh(Q, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v; ' + f, depthTest: false, depthWrite: false })), s = new THREE.Scene(); m.frustumCulled = false; s.add(m); return { s, u: m.material.uniforms }; }; this.cam = new THREE.Camera();
    this.down = M({ uX: { value: null }, uP: { value: new THREE.Vector2() }, uF: { value: 0 } }, 'uniform sampler2D uX; uniform vec2 uP; uniform float uF; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2. - 1.; vec3 q = min(texture2D(uX, v + o * uP).rgb, vec3(14.)); c += q; } c *= .25; if (uF > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.02, .55, l); } gl_FragColor = vec4(c, 1.); }');
    this.add = M({ uX: { value: null }, uY: { value: null }, uP: { value: new THREE.Vector2() }, uK: { value: .8 } }, 'uniform sampler2D uX, uY; uniform vec2 uP; uniform float uK; void main(){ vec3 c = texture2D(uY, v).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2. - 1.; c += texture2D(uY, v + o * uP).rgb; } vec2 q = uP * 1.414; c += 2. * (texture2D(uY, v + vec2(q.x, 0.)).rgb + texture2D(uY, v - vec2(q.x, 0.)).rgb + texture2D(uY, v + vec2(0., q.y)).rgb + texture2D(uY, v - vec2(0., q.y)).rgb); gl_FragColor = vec4(texture2D(uX, v).rgb + c / 16. * uK, 1.); }');
    this.ray = M({ uX: { value: null }, uL: { value: new THREE.Vector2(.5, .5) }, uR: { value: 1 }, uS: { value: 0 } }, `${SPECTRUM} uniform sampler2D uX; uniform vec2 uL; uniform float uR, uS; void main(){ vec2 d = uL - v; float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec3 s = vec3(0.); for (int i = 0; i < 40; i++) { float t = (float(i) + n) / 40.; vec3 k = vec3(1.) - t * vec3(.60, .66, .72) * .92; vec3 c = vec3(texture2D(uX, uL - d * k.r).r, texture2D(uX, uL - d * k.g).g, texture2D(uX, uL - d * k.b).b); s += c * (1. - t) * (1. - t); } gl_FragColor = vec4(s / 40. * uS, 1.); }`);
    this.fin = M({ uX: { value: null }, uB: { value: null }, uY: { value: null }, uT: { value: 0 }, uFade: { value: 1 } }, 'uniform sampler2D uX, uB, uY; uniform float uT, uFade; void main(){ vec3 c = texture2D(uX, v).rgb + texture2D(uB, v).rgb * .27 + texture2D(uY, v).rgb; vec2 q = v - .5; c *= 1. - dot(q, q) * .7; c *= uFade; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); float g = fract(sin(dot(gl_FragCoord.xy + fract(uT) * 71., vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(c + g * .014, 1.); }');
  }
  size(w, h, dpr) { this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); const W = Math.round(w * dpr), H = Math.round(h * dpr); this.main.setSize(W, H); this.back.setSize(W, H); this.floor.setSize(W >> 1, H >> 1); this.lv.forEach((t, i) => t.setSize(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1)))); this.up.forEach((t, i) => t.setSize(this.lv[i].width, this.lv[i].height)); this.rays.setSize(this.lv[1].width, this.lv[1].height); this.ray.u.uR.value = w / h; }
  pass(m, to) { this.r.setRenderTarget(to); this.r.render(m.s, this.cam); }
  mirror(scene, cam, y, hide) { // the room upside down, seen by a camera under the floor (drawn left for right, so that front faces stay front faces)
    const r = this.r, c = this.fcam; cam.updateMatrixWorld(); c.matrixWorld.copy(cam.matrixWorld).premultiply(new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1)); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix).premultiply(new THREE.Matrix4().makeScale(-1, 1, 1)); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; }); r.setRenderTarget(this.floor); r.setClearColor(0, 0); r.clear(); r.render(scene, c); r.setClearColor(0, 1); hide.forEach((o, i) => { o.visible = was[i]; });
  }
  render(scene, cam, t, back) {
    const r = this.r; if (back) { r.setRenderTarget(this.back); r.setClearColor(0, 0); r.clear(); back(); r.setClearColor(0, 1); }
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); let x = this.main; this.lv.forEach((l, i) => { this.down.u.uX.value = x.texture; this.down.u.uP.value.set(.5 / l.width, .5 / l.height); this.down.u.uF.value = i ? 0 : 1; this.pass(this.down, l); x = l; });
    this.ray.u.uX.value = this.lv[1].texture; this.pass(this.ray, this.rays); let y = this.lv[5]; for (let i = 4; i >= 0; i--) { this.add.u.uX.value = this.lv[i].texture; this.add.u.uY.value = y.texture; this.add.u.uP.value.set(1 / y.width, 1 / y.height); this.pass(this.add, this.up[i]); y = this.up[i]; }
    this.fin.u.uX.value = this.main.texture; this.fin.u.uB.value = this.up[0].texture; this.fin.u.uY.value = this.rays.texture; this.fin.u.uT.value = t; this.pass(this.fin, null);
  }
}
```

## 7. The trick, second by second

`HIT = 3.05`, `DONE = 5.8`.

| Seconds after the pick | What happens |
|---|---|
| 0 – .95 | The card moves to the middle, scale 1.12. The others sink, spread and fade, each .06 s later. |
| .95 – 1.80 | It turns over (cubic in and out), coming .22 closer half-way. |
| 1.75 | The wall says "The Fool." |
| 2.63 – 2.97 | Cracks run out from the hit; the card trembles by 4 thousandths. |
| 3.05 | The blow: the lamp flashes to 2.8 times for a third of a second, the wall goes dark. |
| 3.55 – 5.6 | Slivers find their facets, from the foot up. Coloured bands grow on the wall. |
| 5.25 | "Every time." and the counter |
| 5.80 | Shuffle can be pressed |

Shuffle: 1 s of flying apart, then the deal: each card .11 s after the last, from (…, −3.1, 1.4), turning 2.2 rad and slowing down with a cubic. .9 s.

```js
function slot(i) { if (tall) return { p: V3((i % 2 ? .545 : -.545), i < 2 ? .86 : -.72, .04 * i), r: V3(0, 0, [.035, -.03, -.03, .04][i]), s: .98 }; const a = (i - 1.5) * .232; return { p: V3(Math.sin(a) * 3.0, .06 + (Math.cos(a) - 1) * 3.0, i * .055), r: V3(0, 0, -a), s: 1 }; }

function pick(i) { if (state !== 'fan' || i < 0) return; state = 'trick'; sel = i; ph = 0; picks++; hover = -1; say(['', '']); sfx.slide(); body.classList.add('busy'); $('.line').textContent = ''; later(.95, sfx.turn); later(1.75, () => { say(C().reveal); }); later(HIT - .42, sfx.crack); later(HIT, () => { flash = calm ? .2 : 1; sfx.smash(); say(['', '']); }); later(HIT + .5, sfx.rise); later(DONE - .55, () => { fools++; say(C().every); $('.line').textContent = C().drew(C().cards[sel]); tally(); }); later(DONE, () => { state = 'fool'; sfx.laugh(); body.classList.remove('busy'); body.classList.add('done'); }); }
function shuffle() { if (state !== 'fool') return; state = 'end'; endT = 0; sfx.smash(); body.classList.remove('done'); body.classList.add('busy'); $('.line').textContent = ''; say(['', '']); later(1.0, deal); }
function deal() { state = 'deal'; dealT = 0; sel = -1; fool.show(false); fool.u.uE.value = 0; fool.u.uB.value = 0; fool.u.uC.value = 0; for (const c of table.cards) { c.m.visible = true; c.o = 1; } for (let k = 0; k < 4; k++) later(.12 * k, () => { sfx.slide(); }); say(C().calls[Math.min(picks, picks % 5)]); $('.line').textContent = C().rule; later(1.3, () => { state = 'fan'; body.classList.remove('busy'); }); }

// inside tick(dt)
  // cards
  for (const c of table.cards) {
    const s = slot(c.i), k = 1 - Math.exp(-dt * 10), hv = hover === c.i ? 1 : 0; c.lift += (hv - c.lift) * k; let p = s.p.clone(), r = s.r.clone(), sc = s.s, o = 1; const up = V3(-Math.sin(r.z), Math.cos(r.z), 0); p.addScaledVector(up, c.lift * .11); p.z += c.lift * .12; if (hover >= 0 && !hv) p.x += Math.sign(c.i - hover) * .035 * (tall ? 0 : 1);
    const lx_ = G.uP.value.x - p.x, ly_ = G.uP.value.y - p.y; r.y += clamp(lx_ * .10, -.22, .22) * (1 + c.lift * .5); r.x += clamp(-ly_ * .09, -.18, .18); if (!calm) { p.y += Math.sin(clock * .9 + c.i * 1.3) * .010; r.z += Math.sin(clock * .7 + c.i) * .004; }
    if (state === 'deal') { const t = smooth(0, 1, (dealT - c.i * .11) / .85), e = 1 - Math.pow(1 - clamp((dealT - c.i * .11) / .9), 3); p.lerpVectors(V3((c.i - 1.5) * .2, -3.1, 1.4), p, e); r.z += (1 - e) * (c.i % 2 ? 1.4 : -1.4); r.y += (1 - t) * 2.2; }
    if (tr) { if (c.i === sel) { const a = smooth(0, .95, ph), f = clamp((ph - .95) / .85), e = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2; p.lerp(V3(0, .10, tall ? .9 : .85), a); r.z = mix(r.z, 0, a); r.y = mix(r.y, clamp(lx_ * .08, -.16, .16), a) + Math.PI * e; sc = mix(sc, tall ? 1.25 : 1.12, a); p.z += Math.sin(Math.PI * f) * .22; if (ph > HIT - .42) { const w = (ph - HIT + .42) / .42; p.x += Math.sin(ph * 130) * .004 * w; } if (ph >= HIT) o = 0; } else { const t = Math.max(0, ph - .06 * Math.abs(c.i - sel)), e = smooth(0, 1.1, t); p.y -= 2.6 * e * e; p.x += (c.i - sel) * .5 * e; p.z -= .6 * e; r.z += (c.i - sel) * .5 * e; o = 1 - smooth(.35, 1, t); } }
    c.p.copy(p); c.r.set(r.x, r.y, r.z); c.s = sc; c.o = o; c.m.visible = o > .01 && !(tr && c.i === sel && ph >= HIT - .42);
  }
  table.sync(); const U = fool.u; if (tr) {
    const c = table.cards[sel], live = ph >= HIT - .42; fool.show(live); if (ph < HIT) U.uCard.value.copy(c.m.matrixWorld); U.uC.value = clamp((ph - HIT + .42) / .34) * 1.75; U.uB.value = Math.max(0, ph - HIT); U.uE.value = endT; table.uO[sel] = live ? clamp(1 - (ph - HIT) * 4) : c.o; const want = clamp(G.uP.value.x * .55, -.75, .75) + Math.sin(clock * .35) * .10; yaw.v += ((want - yaw.x) * 22 - yaw.v * 7) * dt; yaw.x += yaw.v * dt; const fs = tall ? 1.18 : .93; U.uFm.value.makeRotationFromEuler(new THREE.Euler(clamp(-(G.uP.value.y - .2) * .07, -.12, .12), yaw.x, 0)).scale(V3(fs, fs, fs)).setPosition(0, tall ? -.40 : -.44, .32); U.uFc.value.set(0, .15, .32); table.wallU.uFp.value.set(0, .15, .32);
    table.wallU.uFool.value = smooth(1.2, 2.6, U.uB.value) * (1 - smooth(0, .5, endT));
  } else { fool.show(false); table.wallU.uFool.value = 0; endT = 0; }
```

The fan: angle `(i − 1.5) × .232`, radius 3, so x = 3 sin a, y = .06 + 3 (cos a − 1), and .055 closer to the eye per card. The card under the pointer rises .11 along its own axis and .12 towards the eye, its neighbours move .035 away, all four lean towards the lamp by up to .2 rad. Hit test: put the ray into the card's own space.

Upright screens (width / height < .82): two by two at x = ±.545, y = .86 and −.72, camera 9.9 away, and the words on one line above the cards.

## 8. Words

```js
export const COPY = {
  en: { title: 'Fool House: pick a card', cards: ['The Sun', 'The Moon', 'The Star', 'The Hand'], fool: 'The Fool', calls: [['Pick', 'a card.'], ['Pick', 'another.'], ['Go on,', 'again.'], ['It is one', 'in four.'], ['Third time', 'lucky?']], reveal: ['The', 'Fool.'], every: ['Every', 'time.'], rule: 'Four cards. One of them is the Fool.', hold: 'Your pointer is the only light.', holdT: 'Your finger is the only light.', drew: (c) => `You picked ${c.replace('The', 'the')}. It was the Fool.`, tally: (a, b) => `Fools: ${a} of ${b}`, again: 'Shuffle', pick: (c) => `Pick ${c.replace('The', 'the')}`, lang: 'FR', langLabel: 'Passer en français', on: 'Turn the sound on', off: 'Turn the sound off', noGL: 'This page draws with WebGL 2, which this browser does not offer.' },
  fr: { title: 'Fool House : choisis une carte', cards: ['Le Soleil', 'La Lune', 'L’Étoile', 'La Main'], fool: 'Le Fou', calls: [['Choisis', 'une carte.'], ['Encore', 'une.'], ['Vas-y,', 'une autre.'], ['C’est une', 'sur quatre.'], ['Jamais deux', 'sans trois ?']], reveal: ['Le', 'Fou.'], every: ['À tous', 'les coups.'], rule: 'Quatre cartes. Une seule est le Fou.', hold: 'Ton pointeur est la seule lumière.', holdT: 'Ton doigt est la seule lumière.', drew: (c) => `Tu as pris ${c.replace(/^L/, 'l')}. C’était le Fou.`, tally: (a, b) => `Fous : ${a} sur ${b}`, again: 'Mélanger', pick: (c) => `Prendre ${c.replace(/^L/, 'l')}`, lang: 'EN', langLabel: 'Switch to English', on: 'Mettre le son', off: 'Couper le son', noGL: 'Cette page dessine avec WebGL 2, que ce navigateur ne propose pas.' },
};
```

## 9. Layout

```css
:root{--m:clamp(18px,2.6vw,40px);--ink:#efe9de;--lx:50vw;--ly:50vh}
*{box-sizing:border-box;margin:0}
html,body{height:100%;overflow:hidden;background:#000;overscroll-behavior:none}
body{color:var(--ink);font:400 19px/1.3 Grenze,Georgia,serif;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}
button:focus-visible{outline:2px solid var(--ink);outline-offset:4px;border-radius:24px}
.sr,.cards button{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#view{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:none}
.over #view{cursor:pointer}
header{position:fixed;left:var(--m);right:var(--m);top:clamp(14px,2.8vh,28px);display:flex;justify-content:space-between;align-items:center;pointer-events:none}
.logo{font:560 27px/1 "Grenze Gotisch",serif}
.tools{display:flex;gap:4px;pointer-events:auto}
.tools button{min-width:44px;height:44px;display:grid;place-items:center;font-weight:600;font-size:17px;border-radius:22px;transition:background .25s}
.tools button:hover{background:#ffffff1f}
.tools svg{width:22px;height:22px;fill:currentColor}
.tools .wave,.tools .mute{fill:none;stroke:currentColor;stroke-width:1.700;stroke-linecap:round}
#sound[aria-pressed=false] .wave,#sound[aria-pressed=true] .mute{display:none}
.foot{position:fixed;left:var(--m);bottom:clamp(16px,3.4vh,34px);max-width:min(34ch,70vw);pointer-events:none}
.line{font-size:21px;font-weight:600;min-height:1.300em}
.hold{opacity:.78;transition:opacity .5s}
.done .hold,.busy .hold{opacity:0}
.tally{position:fixed;left:50%;bottom:clamp(16px,3.4vh,34px);transform:translateX(-50%);font-weight:600;white-space:nowrap}
#again{position:absolute;left:0;top:calc(1.300em + 14px);font:600 27px/1 "Grenze Gotisch",serif;height:52px;padding:0 26px 4px;border-radius:26px;background:var(--ink);color:#000;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .4s,transform .4s cubic-bezier(.2,.8,.2,1),visibility 0s .4s,background .2s;pointer-events:none}
.done .foot{bottom:calc(clamp(16px,3.4vh,34px) + 38px)}
.done #again{opacity:1;visibility:visible;transform:none;transition:opacity .4s,transform .4s cubic-bezier(.2,.8,.2,1),background .2s;pointer-events:auto}
#again:hover{background:#fff}
```

The cards are also four real buttons (visually hidden): focus puts the lamp on the card, Enter picks it. Keys 1 to 4 pick too. The line under the cards is a live region. Keep the bottom right corner (200 × 46 px) free. The pointer itself is hidden over the scene: the lamp is the pointer.

## 10. Sound

Off until asked for, all synthesised, through a 2.4 s reverb made of noise: a small ring when the lamp touches a card (four notes), a hiss when cards slide, seven short cracks, the smash (30 random partials between 1.5 and 6.7 kHz in .9 s), a rising run while he builds up, five falling notes when he is done.

## 11. Check before you say it is done

- Pick all four cards one after the other: it is always the Fool, and the wall says something else before each.
- Pick a card at the edge, move the lamp fast during the turn: no jump at the blow. The card and its pieces are in the same place in the same frame.
- The pieces have straight edges and carry parts of the engraving.
- Hold the lamp left, right and below the finished jester: facets flash, the bands on the wall move, no facet is black or missing.
- Text on the wall is readable near the lamp and only a hint elsewhere.
- Click during the trick, change the language during the trick, turn the phone during the trick.
- 390 × 844, 1280 × 720 and 1440 × 900, English and French.
