Build **Flunk**, a sugar-free soda that failed at school. The idea behind everything: **zero in sugar, full marks in fruit. The page is a blackboard, the words are written on it in chalk, and a cold 3D can floats in front of them.** Sugar gets 0/20, the teacher writes in red, and the can does exactly what it is told not to do.

What the visitor sees and does:

1. **The first seconds.** A green blackboard. The can comes in from the top right, spinning, and throws cherries around itself. A stick of chalk writes "Zero in sugar." at the top left and "Full marks in sour cherry." at the bottom right. Six small cans stand on a chalk shelf.
2. **Fruit you can push.** Twelve pieces of real 3D fruit float round the can. The pointer pushes them, the can knocks them, they come back.
3. **Another flavour.** Choose a small can: the fruit is sucked into the big one, it spins twice so fast that its print blurs, and comes out in another colour. Other fruit bursts out, the board changes colour, the headline is wiped and written again.
4. **"Do not shake."** Take the can and shake it. The note answers: "I said don't." "Stop that." "Last warning." Then the ring lifts by itself, the soda shoots out, the can takes off like a rocket, leaves the screen at the bottom left and comes back from the top right with the next flavour.
5. **Go on, open it.** Close-up of the lid. The scroll lifts the ring; at the end the mouth gives way: drops, mist, "Pssscht."
6. **Its report card.** The can rolls across the board and lays down its label like a roller. The inside of the label is a school report: sugar 0/20, "Never turned up." Then the red pen fills in the marks.
7. **The class.** Six, twelve or twenty-four cans sit in rows like a class photo. The one under the pointer puts its ring up like a hand and gets a remark. Click it: it spins into the next flavour. The price follows.
8. **Class dismissed.** The bell rings, all of them jump up and run out. One stays behind for you.

It must run at a steady 60 fps. Everything 3D is drawn in one single pass, straight to the screen: about 20 draw calls and 90,000 triangles in the first scene, 9 calls and 400,000 triangles with twenty-four cans. Never fake motion with a low frame rate, an image sequence or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no model files, no loaders, no post-processing.

Files: `index.html`, `css/style.css`, `js/main.js` (scroll, poses, hands, words), `js/flavours.js`, `js/light.js`, `js/ink.js` (the printed label), `js/can.js`, `js/fruit.js` (shapes and skins), `js/bunch.js` (how the fruit moves), `js/spray.js` (drops, mist, shadows), `js/crowd.js` (the class), `js/chalk.js`, `js/copy.js`, `js/sound.js`, `js/pace.js`.

One unit is the radius of the can (33 mm); the can is 3.5 high and its centre is the origin. Camera: 24° fov, straight in front, at D = 12 (16 on an upright phone). `hh = D · tan 12°` and `hw = hh · aspect` are half the picture at z = 0. The board is the plane z = −2.2. Everything advances from one `tick(dt)` with `dt` capped at 50 ms.

Names used by the code of `main.js` below (`S` is a smoothstep there; in `fruit.js` `S` and `C` are sine and cosine):

```js
const PI = Math.PI, TF = Math.tan(12 * PI / 180);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, S = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, near = (r, dt) => 1 - Math.exp(-dt * r);
const T2 = 1.22, T3 = 3.72, T4 = 6.72, T5 = 9.22, POP = T2 + .80;
const EACH = { 6: 1.9, 12: 1.8, 24: 1.7 }, ZB = -2.2;
```

`tall`: narrower than 1.2 : 1 (phones and tablets held upright). `flat`: less than 520 px high. `asp`: width / height. `W`, `H`: the window in pixels.

## 2. The trick of the page: the canvas lies on top of the text

- `.boards`, fixed, behind everything: one radial gradient per flavour, from `room` to `deep`; only their opacity changes (0.55 s), two at most are visible.
- `main`: ordinary page content, real text, scrolling. Its `::before` carries `chalk.webp` (the smears) at 34 % opacity and scrolls with the words.
- `#view`: one WebGL canvas, `position: fixed`, `pointer-events: none`, above the text. `new WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true })`, clear colour 0 with alpha 0, `outputColorSpace = LinearSRGBColorSpace`. Every shader writes finished display colours, multiplied by their alpha (see `shown()`), so no second pass is needed.
- The shadows of the can and the fruit are dark, transparent shapes in the colour of the board, drawn first in the same canvas: they fall on the words too, and that is what makes the chalk look like it is behind the can. One instanced quad per shadow, each a formula: a box for a can, a ball for a fruit, moved by `−.30 d` and `−.34 d` and softened by `.05 + .15 d`, where d is the distance to the board.

```js
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
// soft shadows on the board, each one a formula: a box or a ball, blurred by its distance
export class Shade {
  constructor(n = 44) { const g = quad(); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); for (const x of [this.a, this.b]) x.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.a); g.setAttribute('aQ', this.b); this.n = n; this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...over, transparent: false, depthTest: false, uniforms: { ...ROOM, uZ: { value: -2.2 } }, vertexShader: `uniform float uZ; attribute vec4 aP, aQ; varying vec2 vQ; varying vec4 vP; varying float vA; void main(){ float s = aQ.y; vec2 q = position.xy * (aP.zw + s * 1.3); vQ = q; vP = vec4(aP.zw, s, aQ.w); vA = aQ.z; float c = cos(aQ.x), d = sin(aQ.x); gl_Position = projectionMatrix * viewMatrix * vec4(aP.xy + vec2(q.x * c - q.y * d, q.x * d + q.y * c), uZ, 1.); }`, fragmentShader: `precision highp float; uniform vec3 uDeep; varying vec2 vQ; varying vec4 vP; varying float vA; void main(){ float d = vP.w > .5 ? length(max(abs(vQ) - vP.xy + .25 * vP.x, 0.)) - .25 * vP.x : (length(vQ / vP.xy) - 1.) * min(vP.x, vP.y); float a = smoothstep(vP.z, -vP.z, d); a = a * a * vA; gl_FragColor = vec4(pow(uDeep * .25, vec3(.4545)) * a, a); }` })); this.m.frustumCulled = false; this.m.renderOrder = -9; this.k = 0; }
  start() { this.k = 0; }
  put(x, y, w, h, rot, soft, dark, box = 0) { const k = this.k; if (k >= this.n || dark < .004) return; this.a.setXYZW(k, x, y, w, h); this.b.setXYZW(k, rot, soft, dark, box); this.k++; }
  done() { this.m.geometry.instanceCount = this.k; this.m.visible = this.k > 0; this.a.needsUpdate = this.b.needsUpdate = true; }
}
```

Materials that must be drawn before the can (shadows, chalk dust) use `CustomBlending` (one, one minus source alpha) with `transparent: false`, otherwise three.js draws them after it.

## 3. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/flunk/` (link to the files or download them into the same paths). 0.7 MB in all.

| File | What it is |
|---|---|
| `assets/lime.webp`, `orange.webp`, `lemon.webp` | 768². A slice seen from above; the edge of the fruit is exactly the circle of radius .5. |
| `assets/crown.webp` | 512². A blueberry seen from above, same rule. |
| `assets/leaf1.webp`, `leaf2.webp` | 256 × 512. A cherry leaf and a lemon leaf, unrolled so that the width of the picture is always the width of the leaf. |
| `assets/chalk.webp` | 1200 × 1070, white with alpha. Wiped chalk; repeats downwards without a seam. |
| `fonts/craie.woff2` | "Craie", italic: headlines, the name, the flavours. |
| `fonts/stylo.woff2` | "Stylo": the handwriting of French schools, for the teacher. |
| `fonts/texte.woff2`, `texte-b.woff2` | "Texte" 500 and 700: everything else, and the small print on the can. |

Load the pictures as plain data (`NoColorSpace`, mipmaps, anisotropy 6): the shaders square them.

## 4. Six flavours

```js
// Six flavours. can: the varnish, ink: the letters, berry: what the fruit gives back to the metal, room and deep: the board behind.
// fruit: which shapes turn round the can, from the largest to the smallest; skin, dark and peel: their colours
export const FLAVOURS = [
  { id: 'cherry', name: 'Griotte', can: [.95, .20, .37], ink: [.17, .004, .022], berry: [.62, .012, .02], room: [.026, .125, .092], deep: [.002, .018, .014], kind: 0, skin: [.56, .008, .016], dark: [.075, .0008, .004], leaf: 1, fruit: ['pair', 'cherry', 'cherry', 'cherry', 'leaf', 'cherry', 'leaf', 'cherry', 'cherry', 'leaf', 'cherry', 'cherry'], size: [.30, .38, .34, .30, .52, .27, .42, .24, .22, .36, .20, .18] },
  { id: 'blueberry', name: 'Myrtille', can: [.27, .33, .95], ink: [.018, .012, .16], berry: [.10, .12, .42], room: [.018, .075, .21], deep: [.001, .010, .034], kind: 1, skin: [.20, .27, .52], dark: [.018, .022, .075], leaf: 2, fruit: ['berry', 'berry', 'berry', 'berry', 'slim', 'berry', 'slim', 'berry', 'berry', 'slim', 'berry', 'berry'], size: [.50, .44, .38, .33, .50, .29, .40, .25, .22, .34, .20, .17] },
  { id: 'lime', name: 'Citron vert', can: [.40, .80, .07], ink: [.008, .085, .018], berry: [.30, .55, .05], room: [.105, .035, .19], deep: [.012, .003, .030], kind: 3, skin: [1, 1, 1], dark: [0, 0, 0], peel: [.115, .30, .018], slice: 'lime', leaf: 2, fruit: ['wheel', 'limeHalf', 'lime', 'wheel', 'slim', 'wedge', 'slim', 'wheel', 'limeHalf', 'slim', 'wheel', 'wedge'], size: [.50, .50, .50, .46, .50, .48, .42, .38, .34, .36, .30, .32] },
  { id: 'orange', name: 'Sanguine', can: [1.0, .27, .035], ink: [.16, .012, .006], berry: [.80, .16, .02], room: [.010, .105, .14], deep: [.001, .015, .024], kind: 3, skin: [1, 1, 1], dark: [0, 0, 0], peel: [.92, .20, .004], slice: 'orange', leaf: 2, fruit: ['wheel', 'orangeHalf', 'wheel', 'orange', 'slim', 'wedge', 'slim', 'wheel', 'orangeHalf', 'slim', 'wheel', 'wedge'], size: [.56, .54, .52, .50, .54, .52, .42, .40, .38, .36, .32, .36] },
  { id: 'raspberry', name: 'Framboise', can: [.20, .74, .66], ink: [.15, .004, .055], berry: [.70, .03, .12], room: [.16, .016, .062], deep: [.024, .002, .010], kind: 2, skin: [.70, .030, .085], dark: [.26, .004, .024], leaf: 1, fruit: ['raspberry', 'raspberry', 'raspberry', 'raspberry', 'leaf', 'raspberry', 'leaf', 'raspberry', 'raspberry', 'leaf', 'raspberry', 'raspberry'], size: [.48, .42, .38, .33, .50, .30, .42, .26, .24, .34, .21, .18] },
  { id: 'lemon', name: 'Citron', can: [1.0, .70, .045], ink: [.105, .030, .002], berry: [.90, .66, .06], room: [.030, .042, .24], deep: [.003, .005, .042], kind: 3, skin: [1, 1, 1], dark: [0, 0, 0], peel: [.95, .64, .028], slice: 'lemon', leaf: 2, fruit: ['wheel', 'lemonHalf', 'lemon', 'wheel', 'slim', 'wedge', 'slim', 'wheel', 'lemonHalf', 'slim', 'wheel', 'wedge'], size: [.52, .48, .48, .46, .54, .48, .42, .38, .33, .36, .30, .32] },
].map((f, i) => ({ ...f, i }));
```

## 5. Light

No environment map. Metal, skin and water look up the same lamps by direction: a classroom window with its panes, high on the right (you see it on every cherry), two strips, a ceiling.

```js
import * as THREE from 'three';
// The classroom: a tall window, two strips, a ceiling light. Metal, skin and water all look up the same lamps by direction; no image is loaded for that.
export const LIGHT = `
uniform vec3 uRoom, uDeep; uniform float uPow;
float lamp(vec3 d, vec3 c, vec2 h, float s, float panes) { float k = dot(d, c); if (k <= .03) return 0.; vec3 r = normalize(cross(vec3(0., 1., .001), c)), u = cross(c, r); vec2 p = vec2(dot(d, r), dot(d, u)) / k, q = abs(p) - h; float a = smoothstep(s, -s, q.x) * smoothstep(s, -s, q.y);
  if (panes > 0.) { vec2 g = abs(vec2(p.x, abs(p.y) - h.y * .34)); float w = .022; a *= mix(1., smoothstep(w - s * .6, w + s * .6, g.x) * smoothstep(w - s * .6, w + s * .6, g.y), panes * smoothstep(.16, .04, s)); } return a; }
vec3 env(vec3 d, float s) {
  vec3 c = mix(uDeep, uRoom, smoothstep(-.9, 1., d.y)) * .9 + (uRoom * .5 + vec3(.20, .19, .185)) * smoothstep(.35, 1., d.z);
  c += vec3(1., .965, .90) * lamp(d, vec3(.4937, .5764, .6512), vec2(.34, .50), .035 + s, 1.) * 3.4;        // the window, high on the right
  c += vec3(.90, .97, 1.) * lamp(d, vec3(-.8757, .1290, .4654), vec2(.17, 1.15), .05 + s, 0.) * 2.7;          // a strip on the left
  c += vec3(1., .97, .93) * lamp(d, vec3(.9553, .0500, .2914), vec2(.09, 1.25), .04 + s, 0.) * 2.0;           // a thin one on the right
  c += vec3(.95, .98, 1.) * lamp(d, vec3(-.6804, .2510, -.6885), vec2(.24, .95), .06 + s, 0.) * 2.2;          // behind on the left, for the edges
  c += vec3(1., .99, .97) * lamp(d, vec3(.0000, .9539, .3000), vec2(.55, .26), .24 + s, 0.) * .95;               // the ceiling
  c += vec3(1., .985, .96) * lamp(d, vec3(.0000, .7600, -.6500), vec2(.62, .42), .30 + s, 0.) * 1.15;                 // a big soft one behind, for the lid
  return c * uPow;
}
vec3 fill(vec3 n) { vec3 a = mix(uDeep, uRoom, n.y * .5 + .5); a = mix(a, vec3(dot(a, vec3(.3, .5, .2))), .85) * vec3(1.06, 1., .97); return (a * 1.1 + vec3(1., .965, .90) * max(dot(n, vec3(.4937, .5764, .6512)) * .85 + .15, 0.) * .95 + vec3(.90, .97, 1.) * max(dot(n, vec3(-.8757, .1290, .4654)), 0.) * .42 + max(n.y, 0.) * .16) * uPow; }
float fres(float c, float f) { return f + (1. - f) * pow(1. - clamp(c, 0., 1.), 5.); }
vec3 film(vec3 x) { x = max(x, 0.); float m = max(x.r, max(x.g, max(x.b, 1e-4))); vec3 a = clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); float f = clamp(m * (2.51 * m + .03) / (m * (2.43 * m + .59) + .14), 0., 1.); return pow(mix(a, x / m * f, .45), vec3(1. / 2.2)); }
vec4 shown(vec3 c, float a) { return vec4(film(c) * a, a); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash3(vec3 q) { q = fract(q * .1031); q += dot(q, q.zyx + 31.32); return fract((q.x + q.y) * q.z); }
float noise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(hash3(i), hash3(i + e.yxx), f.x), mix(hash3(i + e.xyx), hash3(i + e.yyx), f.x), f.y), mix(mix(hash3(i + e.xxy), hash3(i + e.yxy), f.x), mix(hash3(i + e.xyy), hash3(i + e.yyy), f.x), f.y), f.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
`;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ROOM = { uRoom: { value: V3(.05, .20, .15) }, uDeep: { value: V3(.005, .03, .022) }, uPow: { value: 1 } };
```

`ROOM.uRoom` and `ROOM.uDeep` glide to the flavour's `room` and `deep` (rate 5 per second), so the metal takes the colour of the board.

## 6. The label

Drawn once with canvas 2D at 4096 × 2048 (half on small screens) and shared by all the cans; the colours come later, in the shader. Red channel: dark ink. Green: white ink. Blue: bare metal showing through, which draws the ruling of a French exercise book. A second sheet carries the red pen, a big hand-drawn 0 with "/20", and the six names.

```js
// The printed can, drawn once and shared by the six: R the dark ink, G the white, B bare metal showing through. Units are can radii; the front is x = 0.
export const PRINT = { y0: -1.42, y1: 1.56, h: 2.98 };
const PI = Math.PI;
const tex = (c, aniso = 8) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; return t; };
const page = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.setTransform(w / (2 * PI), 0, 0, h / PRINT.h, w / 2, h * PRINT.y1 / PRINT.h); g.lineJoin = g.lineCap = 'round'; g.textBaseline = 'alphabetic'; return [c, g]; };
const R = '#f00', G = '#0f0', B = '#00f', only = (g, c) => { g.globalCompositeOperation = 'lighter'; g.fillStyle = g.strokeStyle = c; }, cut = (g, c) => { g.globalCompositeOperation = 'multiply'; g.fillStyle = g.strokeStyle = c; };
// a felt pen: the line swells and thins with the hand
export function felt(g, pts, w, ends = .35) { for (let i = 1; i < pts.length; i++) { const t = i / (pts.length - 1), k = Math.min(1, Math.min(t, 1 - t) * 14 + ends); g.lineWidth = w * k * (.86 + .22 * Math.sin(t * 9 + 1) + .06 * Math.sin(t * 47)); g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke(); } }
export const loop = (cx, cy, rx, ry, a0, a1, tilt = 0, drift = 0, n = 150) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + (a1 - a0) * t, k = 1 + drift * t + .018 * Math.sin(a * 3 + 1), x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]; });
export function print(w = 4096) {
  const [c, g] = page(w, w / 2);
  // the ruling of a French exercise book, left as bare metal
  only(g, B); for (let i = 0, y = -1.52; y < 1.4; y += .095, i++) { g.globalAlpha = i % 4 ? .34 : .95; g.lineWidth = i % 4 ? .006 : .010; g.beginPath(); g.moveTo(-PI, y); g.lineTo(PI, y); g.stroke(); } g.globalAlpha = .95; g.lineWidth = .010; for (let i = 0; i < 16; i++) { const x = -PI + (i + .5) * 2 * PI / 16; g.beginPath(); g.moveTo(x, -1.2); g.lineTo(x, 1.4); g.stroke(); } g.globalAlpha = 1;
  // the name goes up across the can; its shadow falls to the lower left
  const word = (fn) => { g.save(); g.translate(.045, .12); g.rotate(-.44); g.scale(.675, .675); g.font = 'italic 400 1px Craie'; g.textAlign = 'left'; for (const [t, x, k] of [['F', -1.60, 1.22], ['lunk', -.70, 1]]) { g.save(); g.translate(x, 0); g.scale(k, k); fn(t, k); g.restore(); } g.restore(); }, thick = (w) => word((t, k) => { g.lineWidth = w / k; for (let i = 0; i <= 9; i++) g.strokeText(t, -.014 * i / k, .016 * i / k); });
  cut(g, '#000'); thick(.165); only(g, R); thick(.130); cut(g, '#0f0'); word((t) => g.fillText(t, 0, 0)); only(g, G); word((t) => g.fillText(t, 0, 0));
  // small print
  const line = (s, x, y, px, col, o = {}) => { only(g, col); g.font = `${o.f || '700'} ${px}px ${o.ff || 'Texte'}`; g.textAlign = o.a || 'center'; g.letterSpacing = (o.ls || 0) + 'px'; g.save(); g.translate(x, y); g.rotate(o.r || 0); g.fillText(s, 0, 0); g.restore(); g.letterSpacing = '0px'; };
  for (let i = 0; i < 4; i++) { const x = -PI + (i + .5) * PI / 2 + PI / 4; line('ZÉRO SUCRE', x - .40, -1.30, .098, R, { ls: .012 }); line('ZERO SUGAR', x + .40, -1.30, .098, R, { ls: .012 }); }
  line('33 cl', .80, 1.30, .125, R); line('11.2 fl oz', -.78, 1.30, .125, R);
  // the back: a report card in small, a bar code, words nobody reads
  g.globalCompositeOperation = 'source-over'; g.fillStyle = g.strokeStyle = '#f00';
  for (const X of [-PI, PI]) { const row = (y, a, b) => { g.font = '700 .088px Texte'; g.textAlign = 'left'; g.fillStyle = '#f00'; g.fillText(a, X - .62, y); g.textAlign = 'right'; g.fillText(b, X + .62, y); g.fillRect(X - .62, y + .035, 1.24, .006); }; g.fillStyle = '#f00'; g.textAlign = 'center'; g.font = 'italic 400 .20px Craie'; g.fillText('Report card', X, -.70); [['Sugar / Sucre', '0 g'], ['Sweeteners / Édulcorants', '0 g'], ['Calories', '2 kcal'], ['Bubbles / Bulles', 'yes / oui']].forEach(([a, b], i) => row(-.50 + i * .16, a, b));
    g.font = '500 .058px Texte'; g.textAlign = 'left'; ['Sparkling water, real fruit, nothing else.', 'Eau gazeuse, vrais fruits, rien d’autre.', 'Keep cold. Do not shake. Really.', 'Garder au frais. Ne pas secouer. Vraiment.'].forEach((s, i) => { g.fillStyle = '#f00'; g.fillText(s, X - .62, .20 + i * .085); });
    let x = X - .40, k = 7; g.fillStyle = G; g.fillRect(X - .46, .54, .92, .38); g.fillStyle = '#f00'; while (x < X + .40) { k = (k * 73 + 41) % 97; const a = .008 + (k % 4) * .008; g.fillRect(x, .58, a, .28); x += a + .009 + (k % 3) * .007; } }
  return tex(c);
}
// second sheet: R what the teacher wrote in red, G six names (one per row), B six doodles (one per column)
export function marks(names, w = 2048) {
  const [c, g] = page(w, w / 2); only(g, R);
  felt(g, loop(-.08, -.13, .76, .97, -1.25, 5.35, -.10, .035), .118); felt(g, loop(-.05, -.09, .82, 1.02, 4.6, 6.75, -.06, .02), .062);
  g.save(); g.translate(.56, .80); g.rotate(-.10); felt(g, [[-.15, .20], [.0, -.06], [.15, -.34]].flatMap((p, i, a) => i ? Array.from({ length: 14 }, (_, k) => [a[i - 1][0] + (p[0] - a[i - 1][0]) * k / 13, a[i - 1][1] + (p[1] - a[i - 1][1]) * k / 13]) : []), .05); g.font = '400 .30px Stylo'; g.textAlign = 'left'; g.lineWidth = .022; g.fillText('20', .16, .12); g.strokeText('20', .16, .12); g.restore();
  // the six names, two columns of three
  g.setTransform(1, 0, 0, 1, 0, 0); const cw = w / 2, ch = w / 6; only(g, G); names.forEach((n, i) => { g.font = `italic 400 ${ch * .60}px Craie`; g.textAlign = 'center'; const m = g.measureText(n).width, k = Math.min(1, cw * .94 / m); g.save(); g.translate(cw * (i % 2 + .5), ch * ((i >> 1) + .66)); g.scale(k, k); g.fillText(n, 0, 0); g.restore(); });
  return tex(c);
}
```

## 7. The can

```js
const PI = Math.PI;
// ---- shape: a real 33 cl can, body radius 1. Each corner is [radius, height, fillet]
const OUT = [[0, -1.46, 0], [.36, -1.50, .5], [.655, -1.70, .05], [.70, -1.75, .03], [.76, -1.75, .045], [.985, -1.47, .22], [1, -1.36, .08], [1, 1.17, .40], [.80, 1.555, .20], [.795, 1.62, .03], [.846, 1.642, .016], [.846, 1.738, .022], [.79, 1.738, .022], [.762, 1.575, .03], [.722, 1.575, .025], [.70, 1.63, .02], [.66, 1.63, 0]];
function rounded(P, n = 8) { const o = [[P[0][0], P[0][1]]]; for (let i = 1; i < P.length - 1; i++) { const [x, y, f] = P[i], a = P[i - 1], b = P[i + 1], la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), ua = [(a[0] - x) / la, (a[1] - y) / la], ub = [(b[0] - x) / lb, (b[1] - y) / lb], h = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))) / 2, d = Math.min(f / Math.tan(h), la * .49, lb * .49); for (let k = 0; k <= n; k++) { const t = k / n, q = 1 - t; o.push([q * q * (x + ua[0] * d) + 2 * q * t * x + t * t * (x + ub[0] * d), q * q * (y + ua[1] * d) + 2 * q * t * y + t * t * (y + ub[1] * d)]); } } o.push([P.at(-1)[0], P.at(-1)[1]]); return o; }
// long straight stretches get extra rings so that a texture and a curve both stay smooth
const dense = (o, m = .16) => o.flatMap((p, i) => { if (!i) return [p]; const a = o[i - 1], l = Math.hypot(p[0] - a[0], p[1] - a[1]), n = Math.max(1, Math.ceil(l / m)); return Array.from({ length: n }, (_, k) => { const t = (k + 1) / n; return [a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t]; }); });
export function lathe(pts, seg = 128) {
  const n = pts.length, pos = [], nor = [], uv = [], flag = [], idx = [], N = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }); let top = pts.findIndex((p) => p[1] > 1.60); if (top < 0) top = n;
  for (let i = 0; i < n; i++) for (let k = 0; k <= seg; k++) { const a = (k / seg - .5) * 2 * PI, s = Math.sin(a), c = Math.cos(a); pos.push(pts[i][0] * s, pts[i][1], pts[i][0] * c); nor.push(N[i][0] * s, N[i][1], N[i][0] * c); uv.push(k / seg, (pts[i][1] - PRINT.y0) / PRINT.h); flag.push(i <= top && pts[i][0] > .77 ? 1 : 0); }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(flag, 1)); g.setIndex(idx); return g;
}
export const bodyGeo = (seg = 144, n = 7) => lathe(dense(rounded(OUT, n), seg > 100 ? .16 : .5), seg);
// ---- the lid: a panel with a mouth, the flap that was in it, a ring to pull
const flatten = (g) => { g.rotateX(-PI / 2); return g; }, MZ = .365; // shapes are drawn with y towards the back of the can
const mouth = (k = 1) => Array.from({ length: 49 }, (_, i) => { const a = i / 48 * 2 * PI, x = Math.cos(a), y = Math.sin(a); return new THREE.Vector2(.292 * k * x * (1 - .10 * y), -MZ + .245 * k * y); });
export function lidGeo() { const s = new THREE.Shape(Array.from({ length: 96 }, (_, i) => new THREE.Vector2(.665 * Math.cos(i / 96 * 2 * PI), .665 * Math.sin(i / 96 * 2 * PI)))); s.holes.push(new THREE.Path(mouth())); return flatten(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 1 })).translate(0, 1.613, 0); }
export function flapGeo() { const g = flatten(new THREE.ExtrudeGeometry(new THREE.Shape(mouth(.955)), { depth: .010, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2 })); return g.translate(0, 0, -.13); }
export function ringGeo() {
  const N = 72, out = Array.from({ length: N }, (_, i) => { const a = i / N * 2 * PI, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.pow(Math.abs(c), 2.7) + Math.pow(Math.abs(s), 2.7), 1 / 2.7), y = s * k; return new THREE.Vector2(c * k * (.188 - .034 * (y < 0 ? y * y : 0)), .165 + y * .345); });
  const sh = new THREE.Shape(out), hole = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * 2 * PI; return new THREE.Vector2(Math.cos(a) * .108, .305 + Math.sin(a) * .118); }), slit = Array.from({ length: 33 }, (_, i) => { const a = PI * (1.12 + .76 * i / 32); return [a, .088]; }); sh.holes.push(new THREE.Path(hole)); sh.holes.push(new THREE.Path([...slit.map(([a, r]) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)), ...slit.reverse().map(([a, r]) => new THREE.Vector2(Math.cos(a) * (r - .014), Math.sin(a) * (r - .014)))]));
  return flatten(new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: true, bevelThickness: .018, bevelSize: .020, bevelSegments: 5, curveSegments: 1 }));
}
export const rivetGeo = () => { const p = rounded([[0, .050, 0], [.052, .046, .02], [.064, .010, .01], [.10, .0, .02], [.13, -.004, 0]].reverse().map((q) => [...q]), 4); return lathe(p, 40); };
```

The cold drops are a tile of slopes, 1024², drawn on the processor in a few milliseconds and repeated three times round the can:

```js
// ---- drops: cold water on a cold can. rg the slope, b the water, a the drop's own number
export function drops(size = 1024, seed = 7) {
  const S = size, d = new Uint8Array(S * S * 4), H = new Float32Array(S * S), rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, all = []; for (let i = 0; i < S * S; i++) { d[i * 4] = d[i * 4 + 1] = 128; d[i * 4 + 3] = 255; }
  const near = Array.from({ length: 32 * 32 }, () => []), cell = S / 32, fits = (x, y, r) => { const c = Math.floor(x / cell), q = Math.floor(y / cell); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const o of near[((q + j + 32) % 32) * 32 + (c + i + 32) % 32]) { let dx = Math.abs(o[0] - x), dy = Math.abs(o[1] - y); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); if (dx * dx + dy * dy < (o[2] + r) ** 2 * .92) return false; } return true; };
  for (const [n, a, b] of [[26, 20, 34], [90, 11, 20], [380, 5.5, 11], [1500, 2.6, 5.5], [2600, 1.3, 2.6]]) for (let i = 0, t = 0; i < n && t < n * 14; t++) { const r = a + (b - a) * rnd() ** 1.6, x = rnd() * S, y = rnd() * S; if (!fits(x, y, r)) continue; near[Math.floor(y / cell) * 32 + Math.floor(x / cell)].push([x, y, r]); all.push([x, y, r, rnd()]); i++; }
  for (const [x, y, r, id] of all) { const st = 1 + (r > 12 ? .28 : .08) * id, w = 1.2, R = Math.ceil(r * 1.5) + 1, p1 = id * 40, p2 = id * 91; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = Math.atan2(j, i), k = r * (1 + .07 * Math.sin(a * 2 + p1) + .05 * Math.sin(a * 3 + p2)), dx = i / k, dy = j / (k * (j < 0 ? st : 1)), q = dx * dx + dy * dy; if (q >= 1) continue; const X = (Math.floor(x) + i + S) % S, Y = (Math.floor(y) + j + S) % S, o = Y * S + X, h = Math.sqrt(1 - q); if (h * r < H[o]) continue; H[o] = h * r; const e = Math.sqrt(q), sl = Math.min(1, e * 1.02), z = Math.pow(sl, 1.5) / (e || 1); d[o * 4] = 128 + 126 * dx * z; d[o * 4 + 1] = 128 + 126 * dy * z; d[o * 4 + 2] = 255 * Math.min(1, (1 - e) * r * .6 + .25); d[o * 4 + 3] = 255 * id; } }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
```

The paint. The same shader draws the big can (uniforms) and the class (instances, `#define INST`, attributes `iCan`, `iInk`, `iX` = flavour, blur). `uBlur` is how much of a turn passes while the shutter is open: the print is averaged over it, the light stays where it is, as on a real spinning can.

```js
// ---- paint. One can reads its colours from uniforms, a whole class from its instances
const VS = `attribute float aOut; varying vec3 vW, vN, vT, vA; varying vec2 vU; varying float vO;
#ifdef INST
attribute vec3 iCan, iInk, iX; varying vec3 vCan, vInk, vX;
#endif
void main(){ vU = uv; vO = aOut; mat4 M = modelMatrix;
#ifdef INST
  M = M * instanceMatrix; vCan = iCan; vInk = iInk; vX = iX;
#endif
  vec4 w = M * vec4(position, 1.); vW = w.xyz; mat3 m = mat3(M); vN = m * normal; vA = m * vec3(0., 1., 0.); vT = m * vec3(cos((uv.x - .5) * 6.2831853), 0., -sin((uv.x - .5) * 6.2831853)); gl_Position = projectionMatrix * viewMatrix * w; }`;
// a rolled sheet of aluminium: the grain runs one way, so the light spreads the other way
export const ALU = `vec3 alu(vec3 N, vec3 V, vec3 g, float s) { vec3 c = vec3(0.); for (int i = -2; i <= 2; i++) c += env(reflect(-V, normalize(N + g * float(i) * .075)), s); return c * .2 * vec3(.90, .905, .92); }`;
const FS = `precision highp float;${LIGHT}${ALU}
uniform sampler2D tP, tM; uniform vec3 uPen; varying vec3 vW, vN, vT, vA; varying vec2 vU; varying float vO;
#ifdef INST
varying vec3 vCan, vInk, vX;
#define CAN vCan
#define INK vInk
#define CELL floor(vX.x + .5)
#define BLUR vX.y
#define TAPS 9
#else
uniform sampler2D tD; uniform vec3 uCan, uInk, uBC; uniform float uCell, uBlur, uWet, uLaid; uniform vec4 uB[6];
#define CAN uCan
#define INK uInk
#define CELL uCell
#define BLUR uBlur
#define TAPS 20
#endif
// r the dark ink with the flavour's name, g the white, b bare metal, a the red pen
vec4 masks(vec2 p) { vec2 q = vec2((p.x - .5) * 6.2831853, p.y * 2.98 - 1.42); vec3 a = texture2D(tP, p).rgb; float r = texture2D(tM, p).r; vec2 n = vec2(q.x / 1.24 + .5, (q.y + 1.30) / .413); float k = step(0., n.x) * step(n.x, 1.) * step(0., n.y) * step(n.y, 1.); n = (n + vec2(mod(CELL, 2.), 2. - floor(CELL / 2.))) * vec2(.5, 1. / 3.); a.r = max(a.r, k * texture2D(tM, n).g); return vec4(a, r); }
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), T = normalize(vT), A = normalize(vA); vec2 p = vU, q = p, dn = vec2(0.); float on = vO * smoothstep(-.004, .004, p.y) * smoothstep(1.004, .996, p.y), wet = 0., shade = 0.;
#ifndef INST
  // cold water on it: each drop bends the print behind it
  if (uWet > 0.) { vec2 dp = vec2(p.x * 3., p.y * 1.4227); vec4 d = texture2D(tD, dp); float dry = .62 * smoothstep(.52, .30, noise(p * vec2(11., 8.) + 3.)); wet = smoothstep(.10 + dry, .45 + dry, d.b) * uWet * on; dn = (d.rg * 2. - 1.) * wet; shade = max(smoothstep(.05 + dry, .5 + dry, texture2D(tD, dp + vec2(-.0035, .0075)).b) * uWet * on - wet, 0.); q -= dn * vec2(.0062, .0130); }
#endif
  // when it spins the print runs, the light does not
  vec4 m; if (BLUR > .002) { m = vec4(0.); float j = hash(gl_FragCoord.xy); for (int i = 0; i < TAPS; i++) m += masks(vec2(q.x + ((float(i) + j) / float(TAPS) - .5) * BLUR, q.y)); m /= float(TAPS); } else m = masks(q);
  // the paint is a thin varnish over metal: lit like a colour, shining like a mirror
  vec3 c = CAN; float metal = .74, bare = 1. - on; c = mix(c, vec3(.90, .90, .92), m.b * .55); c = mix(c, uPen, m.a); metal = mix(metal, .30, m.a); c = mix(c, INK, m.r); metal = mix(metal, .42, m.r); c = mix(c, vec3(1., .955, .88), m.g); metal = mix(metal, .12, m.g);
#ifndef INST
  bare = max(bare, smoothstep(1. - uLaid - .002, 1. - uLaid + .002, p.x) * step(.0005, uLaid));
#endif
  vec3 r = reflect(-V, N), col = c * mix(fill(N) * 1.25, env(r, .42), metal) + c * .10 * env(N, .8); if (bare > .002) col = mix(col, alu(N, V, T, .16) * .95, bare);
#ifndef INST
  // berries seen in the metal, and the shade they give
  float ao = 1.; for (int i = 0; i < 6; i++) { if (uB[i].w <= 0.) continue; vec3 L = uB[i].xyz - vW; float d = length(L), a = asin(min(uB[i].w / d, .99)), g = acos(clamp(dot(r, L / d), -1., 1.)), s = smoothstep(a + .16, a - .10, g) * smoothstep(3.2, .8, d); col = mix(col, uBC * (.25 + .75 * max(dot(N, vec3(.4937, .5764, .6512)), 0.)) * (.35 + c), s * mix(.06, .42, metal / .74)); ao *= 1. - .30 * smoothstep(.7, 0., d - uB[i].w) * max(dot(N, L / d), 0.); }
  col *= ao * (1. - .42 * shade);
#endif
  // the varnish on top; under a drop it is the water that shines
  float face = max(dot(N, V), 0.); vec3 W = normalize(N + (T * dn.x + A * dn.y) * 1.25 * smoothstep(0., .40, face)); W = normalize(W + V * max(min(.20, face) - dot(W, V), 0.)); vec3 rw = reflect(-V, W); float F = fres(max(dot(W, V), 0.), .045); col *= 1. + wet * (.30 * dot(dn, vec2(-.45, -.75)) - .08 * smoothstep(.55, .95, length(dn)));
  col = mix(col, env(rw, .020) * 1.7, F * mix(1., .7, bare)); col += wet * env(rw, .0) * .10;
  gl_FragColor = shown(col, 1.);
}`;
```

Lid, flap, ring and rivet: `gl_FragColor = shown((alu(N, V, G, .07) * .92 + .035 * fill(N)) * (.94 + .12 * g), 1.)`, with `G` the can's z axis and `g` a noise stretched along x (`noise(p.xz * vec2(9., 260.)) - .5`) that also tilts the normal by .035. Inside: a dark wall, and a disc of soda at y = 1.30 in the colour `berry` with rising rings of bubbles and foam at the edge; both are only visible once the flap is open. The ring turns up to 1.32 rad about the rivet, the flap 1.42 rad about z = .13.

## 8. The fruit

Shapes are formulas; every vertex knows what it is made of (`aK`: 0 skin, 1 stem, 2 leaf, 3 cut flesh, 4 peel). `skin(f, nu, nv, kind, uv)` builds a surface from `f(out, u, v)` with normals by central differences of the same formula, `join` puts parts together.

```js
const PI = Math.PI, S = Math.sin, C = Math.cos;
const cherry = () => skin((o, u, v) => { const a = -u * 2 * PI, t = v * PI, r = S(t), q = 1 - .05 * Math.exp(-((Math.atan2(S(a), C(a)) / .16) ** 2)) * r; o.set(S(a) * r * 1.04 * q, -C(t) * -.95 - .33 * Math.exp(-((t / .46) ** 2)) + .04 * Math.exp(-(((PI - t) / .3) ** 2)), C(a) * r * .97 * q); }, 48, 32, 0);
const leafPart = (len = 1.5, wide = .36, bend = .5) => skin((o, u, v) => { const w = wide * Math.pow(S(PI * Math.pow(v * .985 + .008, .82)), .80), x = (u - .5) * 2, a = (v - .35) * bend; o.set(x * w, (v - .5) * len, -.18 * bend * 4 * (v - .5) ** 2 + .20 * w * x * x * 1.8 + .03 * S(v * 15) * x * x); }, 14, 26, 2);
const berry = () => skin((o, u, v) => { const a = -u * 2 * PI, t = v * PI, r = S(t), q = t / .50; let h = C(t) * .90; if (q < 1.6) { const star = .5 + .5 * C(a * 5); h += .085 * Math.exp(-(((q - .92 - .10 * star) / .17) ** 2)) * (.55 + .45 * star) - .20 * Math.exp(-((q / .62) ** 4)); } o.set(S(a) * r, h, C(a) * r); }, 70, 60, 0, (p) => [p.x * .5 + .5, .5 - p.z * .5]);
// citrus: r the profile of the whole fruit from pole to pole
const rind = (len, tip) => (o, u, v) => { const a = -u * 2 * PI, t = v * PI, r = S(t) * (1 - .10 * tip * Math.pow(Math.abs(C(t)), 3)), y = C(t) * len + tip * .17 * (Math.exp(-((t / .30) ** 2)) - Math.exp(-(((PI - t) / .24) ** 2)) * .8); o.set(S(a) * r, y, C(a) * r); };
```

- `cherry`: that body and one bent stem (Catmull-Rom tube, r .042, a knob at the end). `pair`: two bodies whose stems meet.
- `raspberry`: 70 spheres (icosahedron, detail 2, r ≈ .21) on a golden-angle spiral over a rounded cone; `uv.x` = how much a point looks outwards, which darkens the gaps.
- `wheel`: two discs with the photograph (`uv = p.xz · .5 + .5`) and a rim of peel, half height .085. Halves: one disc and half of `rind`. Whole fruit: `rind(1.10, .8)` lime, `rind(1.24, 1.35)` lemon, `rind(.95, 0)` orange. `wedge`: two half discs 64° apart and the peel between them.

```js
const FS = `precision highp float;${LIGHT}
uniform sampler2D tSlice, tLeaf, tCrown; uniform float uKind, uFade; uniform vec3 uSkin, uDeepS, uPeel; varying vec3 vW, vN, vL; varying vec2 vU; varying float vK;
vec3 bump(vec3 N, float h, float k) { vec3 a = dFdx(vW), b = dFdy(vW), r1 = cross(b, N), r2 = cross(N, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); vec3 V = normalize(cameraPosition - vW); float n = max(dot(N, V), 0.); vec3 q = normalize(abs(d) * N - k * smoothstep(.05, .45, n) * g); return normalize(q + V * max(.12 * min(1., n * 6.) - dot(q, V), 0.)); }
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (!gl_FrontFacing) N = -N; vec3 K = vec3(.4937, .5764, .6512); float k = vK + .5, rough = .03, f0 = .045; vec3 c, back = vec3(0.); float ao = 1., thr = pow(max(dot(-V, K) * .5 + .5, 0.), 1.5);
  if (k < 1.) {
    if (uKind < .5) { float s = noise3(vL * 2.1 + 3.), p = smoothstep(.72, .80, noise3(vL * 34.)); c = mix(uDeepS, uSkin, .12 + .62 * s * s + .18 * smoothstep(.1, -.9, vL.y)); c = mix(c, uSkin * 1.3, p * .12); back = uSkin * (.10 + .50 * pow(1. - max(dot(N, V), 0.), 2.2)) * (.35 + .65 * smoothstep(-.5, .7, dot(N, K))); rough = .045; }
    else if (uKind < 1.5) { vec3 t = texture2D(tCrown, vU).rgb; t *= t; float top = smoothstep(.10, .62, vL.y), b = noise3(vL * 3.1 + 7.) * .55 + noise3(vL * 12.) * .25 + noise3(vL * 41.) * .20; vec3 q = mix(uDeepS, uSkin * .8, smoothstep(.32, .78, b)); q = mix(q, uDeepS * .8, smoothstep(.66, .74, noise3(vL * 5. + 2.)) * .6); c = mix(q, t * .95, top); f0 = .035; rough = .30; back = uSkin * .20 * pow(1. - max(dot(N, V), 0.), 2.5); }
    else { float s = noise3(vL * 1.7 + 5.); c = mix(uDeepS, uSkin, .35 + .65 * s); ao = smoothstep(.10, .95, vU.x) * .92 + .08; c *= .55 + .45 * ao; back = uSkin * (.16 * ao + .22 * pow(1. - max(dot(N, V), 0.), 2.) * ao); rough = .13; f0 = .035; }
  } else if (k < 2.) { c = mix(vec3(.16, .30, .030), vec3(.17, .085, .022), smoothstep(.72, 1., vU.y)); c *= .8 + .4 * noise(vec2(vU.y * 40., vU.x * 6.)); rough = .22; }
  else if (k < 3.) { vec3 t = texture2D(tLeaf, vU).rgb; c = t * t * .72; back = c * vec3(1.1, 1.2, .35) * (.18 + .75 * max(dot(-N, K), 0.)); float l = dot(t, vec3(.33)); N = bump(N, l, .020); rough = .20; }
  else if (k < 4.) { vec3 t = texture2D(tSlice, vU).rgb; float l = dot(t, vec3(.33)); c = pow(t, vec3(2.5)) * .52; back = pow(t, vec3(2.3)) * (.30 + .55 * max(dot(-N, K), 0.) + .30 * thr); N = bump(N, l, .012); rough = .10; f0 = .035; }
  else { vec3 q = vL * 26.; float h = noise3(q) * .6 + noise3(q * 2.1) * .4; N = bump(N, smoothstep(.20, .62, h), .0045); c = uPeel * (.80 + .28 * noise3(vL * 2.5)) * (.82 + .18 * smoothstep(.2, .5, h)); rough = .15; f0 = .04; back = uPeel * .10; }
  vec3 col = c * fill(N) * (.35 + .65 * ao) * 1.35 + back * uPow * .9; vec3 r = reflect(-V, N); float F = fres(max(dot(N, V), 0.), f0); col = mix(col, env(r, rough) * (rough < .05 ? 1.35 : 1.), F * mix(.15, 1., ao)); gl_FragColor = shown(col, 1.) * uFade;
}`;
```

**How it moves** (`bunch.js`), twelve bodies, no physics library. Acceleration = `(home + slow drift − p) · k − v · c`, with k 5 → 27 and c 2.6 → 6.8 during the first 1.1 s after a burst. Plus: the pointer's ray pushes everything nearer than `.62 + 1.15 r` away (strength 95, falling to 0) and gives it spin; the can is a capsule they cannot enter (stiffness 260); a moving can drags them along (`+ canSpeed · 1.6 / (.6 + d)`). Spin decays towards a slow turn of its own. While the first scene scrolls away, the homes rise a little faster than the page.

The six nearest pieces are sent to the paint shader (`uB`): they are reflected in the metal.

## 9. Scroll

The scroll position in screens is `s`, smoothed (`s += (target − s)(1 − e^(−11 dt))`). Sections: 122, 250, 300, 250, 200 svh, each with a sticky stage of 100 svh, so the scenes begin at 1.22, 3.72, 6.72 and 9.22. The can glides between poses with a smoothstep; rotation order `ZXY`, so the turn about its own axis comes first.

```js
// ---- where the can stands in each scene. Upright, the words come first and the can gets the room they leave: low and top measure them, in pixels from the top of the screen
const low = (q) => { let e = $(q), y = e.offsetHeight; while (e && !e.matches('.pin,.stage')) { y += e.offsetTop; e = e.offsetParent; } return y; }, top_ = (q) => low(q) - $(q).offsetHeight;
function poses() {
  D = tall ? 16 : 12; hh = D * TF; hw = hh * asp; const f = hh / 2.55, p = P = {}, bh = (D - ZB) * TF, bw = bh * asp;
  const Yo = (y) => hh * (1 - 2 * y / H), room_ = (a, b) => [Yo((a + b) / 2), 2 * hh * Math.max(b - a, 40) / H], A = tall && room_(Math.max(low('h1'), low('.intro')) + 8, top_('.br') + .28 * $('.br').offsetHeight), Z = tall && room_(low('.end .acts') + 10, top_('.demo') - 6);
  p.hero = tall ? { x: 0, y: A[0], z: 0, k: Math.min(hw * .52, A[1] / 4), rx: .10, ry: -.06, rz: -.40 } : { x: (flat ? -.075 : -.045) * hw, y: -.03 * hh, z: 0, k: f * (flat ? .95 : 1.02), rx: .10, ry: -.06, rz: -.50 };
  { const t = tall && Yo(low('.txt.a p') + 14), k = tall ? Math.min(hw * .98, .53 * (hh + t)) : f * 1.95, rx = .95, rz = tall ? -.10 : -.17, l = 1.65 * k, c = Math.cos(rx) * l; p.open = { k, rx, ry: 0, rz, x: (tall ? .02 * hw : .40 * hw) - Math.sin(-rz) * c, y: (tall ? Math.min(-.12 * hh, t * .97 - .78 * k) : .08 * hh) - Math.cos(rz) * c, z: .5 - Math.sin(rx) * l }; }
  // the label is as long as one turn of the can; upright screens let it roll downwards. Once it is laid the can rolls on a little, out of the way
  { const t = tall && low('#s3 .head') + 14, k = tall ? Math.min(bw * 1.88 / 3.5, 2 * bh * (H - t - 54) / H / 6.283) : Math.min(bh * 1.32 / 3.5, bw * 1.80 / 8.4), L = 2 * PI * k, z = ZB + k, X = (tall ? 1.38 : 1.15) * k; p.px = H / (2 * bh); p.share = L / (L + X); if (tall) { const y0 = bh * (1 - 2 * t / H); p.roll0 = { x: 0, y: y0, z, k, rx: 0, ry: 0, rz: -PI / 2 }; p.roll1 = { ...p.roll0, y: y0 - L - X, ry: 2 * PI + X / k }; p.sheet = { x: .07 * k, y: y0 - L / 2, w: 2.98 * k, h: L }; } else { const m = Math.min(72, Math.max(20, W * .044)), x0 = Math.min(-bw + m / p.px, -(L + X + k) / 2), y = -.135 * bh; p.roll0 = { x: x0, y, z, k, rx: 0, ry: 0, rz: 0 }; p.roll1 = { ...p.roll0, x: x0 + L + X, ry: 2 * PI + X / k }; p.sheet = { x: x0 + L / 2, y: y + .07 * k, w: L, h: 2.98 * k }; } }
  p.zone = tall ? room_(low('#s4 .head') + 12, top_('.bar') - 46) : flat && room_(72, top_('.bar') - 10); crowd.seats(crowd.n, hw, hh, p.zone, tall); p.end = tall ? { x: 0, y: Z[0], z: 0, k: Math.min(hw * .54, Z[1] / 3.85), rx: .08, ry: 2 * PI - .12, rz: -.16 } : { x: .44 * hw, y: -.02 * hh, z: 0, k: f * .98, rx: .08, ry: 2 * PI - .12, rz: -.20 };
  p.keys = [[0, 'hero'], [.16, 'hero'], [T2 - .06, 'open'], [T2 + 1.42, 'open'], [T3 - .14, 'roll0'], [T3 + .10, 'roll0'], [T3 + 1.24, 'roll1'], [T3 + 1.92, 'roll1'], [T4 - .12, 'seat'], [T4 + 1.52, 'seat'], [T5 + .02, 'end'], [99, 'end']];
  // twelve places for the fruit: x and y in half screens, z towards you
  const X = p.hero.x, Y = p.hero.y, u = p.hero.k / (.222 * hh); p.homes = (tall ? [[-.66, -.02, 1.0, .72], [.72, .265, .9, .72], [.80, -.055, .5, .72], [-.74, -.23, .8, .72], [.90, .345, -.9, .70], [-.38, .04, -1.2, .80], [-.90, .02, -1, .80], [.46, -.275, 1.0, .72], [-.42, -.405, .3, .78], [.92, .105, -1.1, .85], [.62, -.355, -1.2, .95], [-.92, -.36, -1.3, .95]].map(([x, y, z, k]) => [x, Y / hh + y * u, z, k * Math.sqrt(Math.min(1, u))]) : flat ? [[-.375, -.14, 1.0], [.11, -.52, 1.0], [.50, -.92, .3], [-.345, -.58, .8], [.30, .62, -.7], [-.185, .62, -.5], [-.075, .77, -1.0], [.01, -.92, .6], [-.19, -.86, .3], [.20, -.24, -1.0], [.80, -.92, -1.2], [-.275, .34, -1.3]] : [[-.375, -.14, 1.0], [.285, .20, .9], [.44, -.06, .4], [-.345, -.58, .8], [.30, .60, -.7], [-.185, .62, -.5], [-.075, .77, -1.0], [.075, -.80, 1.0], [-.19, -.86, .3], [.60, .10, -1.0], [.385, .33, -1.4], [-.275, .34, -1.3]]).map(([x, y, z, k]) => { const d = (D - z) * TF; return [x * d * Math.min(asp, tall ? 9 : 1.9), y * d, z, (k || 1) * (tall ? 1 : clamp(asp / 1.7, .66, 1))]; });
  p.homesEnd = p.homes.map((h, i) => { const e = p.end; const dx = h[0] - X, side = dx < 0 ? 1.08 : .80; const dy = h[1] - Y; return [e.x + dx * (tall ? 1.02 : side), e.y + dy * (tall ? (dy > 0 ? .62 : .80) : 1.04), h[2], h[3]]; });
}
const at = (s) => { const k = P.keys; let i = 0; while (i < k.length - 2 && s > k[i + 1][0]) i++; const g = (n) => { if (n !== 'seat') return P[n]; const c = crowd.c[crowd.me], q = c.seat; return { x: c.here ? c.x : q[0], y: (c.here ? c.y : q[1]) + c.up * c.k * 1.4, z: q[2], k: c.here ? c.k : q[3], rx: 0, ry: 2 * PI + (c.rot ? c.rot[1] : 0), rz: 0 }; }, a = k[i][1], b = k[i + 1][1], u = (s - k[i][0]) / (k[i + 1][0] - k[i][0]); return [g(a), g(b), a === 'roll0' && b === 'roll1' ? rolled(u) : S(u), a, b]; };
const rolled = (u) => clamp(u) * .55 + S(u) * .45;
```

The links in the header scroll by themselves, slowly (0.9 s + 0.62 s per screen), to 2.18, 5.44 and 7.06, so the can opens and rolls on the way. Any wheel, touch or key stops that.

## 10. A change of flavour (1.12 s)

0 – .36 s: every piece of fruit flies to the centre of the can (cubic ease in, down to 15 % of its size), the bottom headline is wiped. At .40 s: colours of can, board and page change, `burst()` puts the new fruit at the centre and throws it outwards at 9 – 14 units per second, growing back to full size. The can turns 4π: `q(x) = x < .42 ? .5 (x/.42)^2.6 : 1 − .5 ((1−x)/.58)^2.6`, blur `min(.20, 2.6 · (q(u+.012) − q(u−.012)))`.

## 11. Shaking, and the take-off

A button lies over the can, turned with it (`cursor: grab`, `touch-action: pan-y`). While it is held the can follows the hand on a stiff spring (k 520, c 30; let go: k 130, c 9.5) and leans against the movement. Pressure rises by `max(0, speed − 2) · .105` per second and falls by .10. At .16, .46 and .74 the note changes; the can swells 3.5 % and trembles. On phones that ask no permission, shaking the phone does the same. A click or the Enter key shakes it for .75 s. At 1 it takes off:

```js
const flightOf = (t) => { // how far along its own axis, extra turn, extra lean
  if (t < .24) return [.10 * Math.sin(t * 90) * t, 0, .03 * Math.sin(t * 70)]; if (t < .98) { const u = t - .24; return [-9.5 * u * u - 9 * u * u * u, u * u * 5, -.55 * u * u]; } const u = clamp((t - 1.12) / .95), e = 1 - Math.pow(1 - u, 3), k = Math.sin(u * PI) * (1 - u); return [mix(9.5, 0, e) - .5 * k, (1 - e) * -9, .30 * (1 - e)]; };
```

`F[0]` is added along the can's own axis. At .20 s the mouth gives way, the spray is fired and the fruit is blown away; at 1.0 s the can is out of sight and changes flavour; at 1.42 s, on its way in, the new fruit bursts out of it. The same entrance opens the page.

The spray is a formula of time, nothing is simulated: 1700 drops stretched along their speed, 36 puffs of mist (a soft noise sprite), 26 drops that land on the glass in front of you and slide down. The can moves while it sprays, so note every frame where its mouth is and where it points (17 moments of the burst, `uP` and `uD`): each drop starts from where the mouth was when it was born. Otherwise the jet comes off the can.

```js
const N = 16, PATH = `uniform float uAge, uPow, uK, uDur; uniform vec3 uO, uA, uP[17], uD[17]; attribute vec4 aR;
// where the mouth was, and where it pointed, b seconds into the burst: every drop leaves from there
void mouth(float b, out vec3 o, out vec3 A) { float x = clamp(b / uDur, 0., .999) * 16.; int i = int(x); o = mix(uP[i], uP[i + 1], fract(x)); A = normalize(mix(uD[i], uD[i + 1], fract(x))); }
vec3 cone(vec3 A, vec4 r, float wide) { vec3 s = normalize(cross(A, vec3(.31, .2, .93))), u = cross(s, A); float a = r.x * 6.2831853, q = sqrt(r.y) * wide; return normalize(A + s * cos(a) * q + u * sin(a) * q); }`;
```

The drops, vertex shader (after `PATH`). `uK`: scale of the can, `uFizz`: the small ones that keep jumping.

```glsl
uniform float uT, uFizz; varying vec2 vQ; varying float vA, vS; void main(){ vQ = position.xy; vec4 r = fract(aR * vec4(13.7, 7.3, 3.1, 5.7) + .13); float born = aR.x * uDur, t = uAge - born, idle = step(.86, aR.y); vec3 p, v; float s = mix(.0045, .034, pow(aR.w, 7.)) * uK;
        if (idle > .5 && uFizz > 0.) { t = fract(uT * (.5 + aR.z) + aR.x) * .55; vec3 d = cone(uA, r, .55); float sp = mix(1.2, 3.1, aR.z) * uK; p = uO + d * sp * t - vec3(0., 4.9 * uK, 0.) * t * t; v = d * sp - vec3(0., 9.8 * uK, 0.) * t; vA = uFizz * smoothstep(0., .04, t) * smoothstep(.55, .4, t); s = mix(.006, .014, aR.w) * uK; }
        else { vec3 o, A; mouth(born, o, A); vec3 d = cone(A, r, mix(.12, .58, aR.z * aR.z)); o += (d - A * dot(d, A)) * .42 * uK; float sp = mix(4., 17., pow(aR.y, 1.4)) * uPow * uK, k = mix(1.4, 3.4, aR.z); float q = exp(-k * max(t, 0.)); p = o + d * sp * (1. - q) / k - vec3(0., 2.6 * uK, 0.) * t * t; v = d * sp * q - vec3(0., 5.2 * uK, 0.) * t; float life = mix(.7, 1.9, aR.z); vA = step(0., t) * smoothstep(life, life * .6, t) * step(0., uAge); }
        if (vA <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } vec4 a = viewMatrix * vec4(p, 1.), b = viewMatrix * vec4(p - v * .010, 1.); vec2 w = a.xy - b.xy; float l = length(w); vec2 e = l > 1e-4 ? w / l : vec2(0., 1.); vS = 1. + l / s * .5; a.xy += e * position.y * (s + l * .5) - e * l * .5 + vec2(e.y, -e.x) * position.x * s; gl_Position = projectionMatrix * a; }
```

## 12. Opening it by hand

From s = 1.28 to 2.02 the scroll lifts the ring. At 2.02 the flap opens in .1 s, the ring falls back with a small bounce, the spray is fired from the mouth (power .82, scale .62 of the can) and "Go on, open it." gives way to "Pssscht.", written by the chalk. A little fizz stays (drops of .55 s that jump out of the mouth). Scroll back above 1.98 and the can closes again.

## 13. The label becomes a report card

The can rolls on the board without slipping: `x = x0 + k θ`, `rotation.y = θ`, one full turn. The label touches the board at the back of the can, so what stays behind shows its inside. `uLaid` (0 to 1) is how much has been laid: the shader paints bare aluminium where `u > 1 − uLaid`. The can then rolls on by 1.15 radii (1.38 on an upright phone), out of the way. On an upright phone it lies on its side and rolls downwards.

The report itself is HTML under the canvas: a box of 2πk × 2.98k (k = scale of the can, converted to pixels at the depth of the board). Uncover it without repainting: outer box `translateX(−(1−f)·100%)` with `overflow: hidden`, inner sheet `translateX(+(1−f)·100%)`. The red marks and remarks are uncovered one after the other in the same way. Paper: ivory `#fdfaf2`, thin violet ruling, bold every fourth line, a pink margin at 7.4 %. Its table is a real `<table>`.

When the scene leaves, the label wraps itself round the can again (`uLaid` back to 0).

## 14. The class

`InstancedMesh` for bodies (56 segments), lids and rings. The big can of the first scene takes the middle seat of the front row and keeps its own detailed mesh.

```js
// a method of the class Crowd: this.c holds MAX = 24 cans
  // zone: on a phone, the middle and the height of the room for them; upright, as many rows as make them biggest
  seats(n, hw, hh, zone, tall) {
    const step = .60, gap = tall ? 2.22 : 2.42, size = (r) => Math.min(hw * (tall ? 1.86 : 1.66) / ((n / r + (r > 1 ? .5 : 0)) * gap), (zone ? zone[1] : hh) / (3.5 * (1 + (r - 1) * step))), rows = tall ? { 6: [1, 2], 12: [2, 3, 4], 24: [3, 4, 6] }[n].reduce((a, b) => size(b) > size(a) ? b : a) : { 6: 1, 12: 2, 24: 3 }[n], per = n / rows, k = size(rows), high = 3.5 * k * (1 + (rows - 1) * step), y0 = (zone ? zone[0] : 0) - high / 2 + 1.75 * k; this.lines = []; this.k = k; let j = 0;
    for (let r = 0; r < rows; r++) { const y = y0 + r * 3.5 * k * step, off = rows > 1 ? (r % 2 ? .25 : -.25) : 0; this.lines.push([y - 1.75 * k, (per + .55) * gap * k * .5, off * gap * k]); for (let c = 0; c < per; c++) { const o = this.c[j++]; o.seat = [(c - (per - 1) / 2 + off) * gap * k, y, -r * .55, k, r, c]; } } for (; j < MAX; j++) this.c[j].seat = null; this.n = n; this.me = Math.floor((per - 1) / 2);
  }
```

- They arrive from below, one after the other, and settle; a new pack makes the cans glide to their new seats, extra ones hop in or drop out.
- Pointer on a can: it hops (`v = 4.6`, gravity 34, one small bounce), its ring goes up to 1.25 rad like a hand, the remark appears in handwriting. Click: it spins once (.62 s, blurred) into the next flavour.
- Real `<button>`s lie over the cans; the rows are chalk lines.
- 6, 12 or 24 cans at €1.90, €1.80, €1.70 each; the total and the number of each colour follow. The button "Take them home, €21.60" answers "To be signed by a parent."
- The bell (s = 8.22 to 9.26, driven by the scroll, so it also runs backwards): each can waits for its turn, then `x += side · 3.4 T`, `y += (6.4 to 8.4) T − 11.5 T²`, turning; side is negative for the left half of the picture and positive for the right half, .5 to 1.5 in size.

The last screen: "Class dismissed.", the can that stayed, its fruit bursting out once more, "Take it home, €1.90", "Good. It hates being alone."

## 15. Chalk

Headlines are `<span>`s, one per line, white, with a mask: noise at four scales, slanted streaks among them, alpha .40 to 1, made at 640 px for a 320 px tile:

```js
// the grain of chalk: the stick skips over the pores of the slate, in slanted streaks; drawn at twice its size for sharp screens
function grain(n = 640) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), T = 64, t = new Float32Array(T * T); let s = 77; for (let i = 0; i < t.length; i++) { s = (s * 16807) % 2147483647; t[i] = s / 2147483647; }
  const no = (u, v_, m) => { const X = Math.floor(u), Y = Math.floor(v_), fx = u - X, fy = v_ - Y, h = (a, b) => t[(((b % m + m) % m) % T) * T + ((a % m + m) % m) % T], a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy); return (h(X, Y) * (1 - a) + h(X + 1, Y) * a) * (1 - b) + (h(X, Y + 1) * (1 - a) + h(X + 1, Y + 1) * a) * b; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, w_ = y / n, k = u + w_, streak = no(k * 16, (w_ - u) * 160 + 9, 160), pore = no(u * 320, w_ * 320, 320), mid = no(u * 128 + 3, w_ * 128, 128), big = no(u * 11, w_ * 11 + 5, 11), a = pore * .38 + mid * .16 + streak * .30 + big * .26; im.data.set([255, 255, 255, 255 * (.40 + .60 * S((a - .36) / .20))], (y * n + x) * 4); } g.putImageData(im, 0, 0); return new Promise((ok) => c.toBlob((b) => ok(URL.createObjectURL(b)))); }
```

A line is written by `clip-path: inset(-20% X -20% -5%)`, X from 100 % to 0, .16 s + .042 s per letter, one line after the other. A real little stick of chalk (a capsule in the 3D scene, at z = −1.9) follows the edge and wobbles, and dust falls. Wiping: the old line is cloned and clipped away from the left in .30 s.

## 16. Words

```js
// Every word, in both languages. {f} is the flavour.
const nb = (s) => s.replace(/ (?=[?!:;€])/g, '\u202f');
export const COPY = {
  en: {
    loc: 'en-GB', title: 'Flunk: zero in sugar', desc: 'The soda that failed sugar, sweeteners and calories. It did rather well in fruit.', nav: ['Open it', 'Report card', 'The class'], lang: 'FR', langL: 'Passer en français', on: 'Turn the sound on', off: 'Turn the sound off',
    h1: ['Zero in', 'sugar.'], h2: (f) => ['Full marks', `in ${f}.`], intro: 'Flunk failed sugar, sweeteners and calories. It did rather well in fruit.', go: 'Open it', shake: 'Shake the can',
    hush: ['Do not shake.', 'I said don’t.', 'Stop that.', 'Last warning.', 'Too late.'],
    fl: ['sour cherry', 'blueberry', 'lime', 'blood orange', 'raspberry', 'lemon'], pick: (f, p) => `${f}, ${p}`,
    a: ['Go on,', 'open it.'], aP: 'It has been quiet since the factory. Lift the ring, slowly.', b: ['Pssscht.'], bP: 'That is the only noise it is allowed to make in class.',
    c: ['Its report card.'], cP: 'It was printed on the inside of the label.', sheet: 'Report card', pupil: 'Pupil', year: 'Year', yearV: '330 ml', cols: ['Subject', 'Mark', 'Remarks'],
    rows: (f) => [['Sugar', '0/20', 'Never turned up.'], ['Sweeteners', '0/20', 'Expelled. No regrets.'], ['Calories', '1/20', 'Two of them, fast asleep.'], [f, '20/20', 'Talks over everyone. Always right.'], ['Bubbles', '19/20', 'Cannot sit still.']], verdict: 'Fails beautifully.', sign: 'The head',
    d: ['The class.'], dP: 'Click a can to change its flavour.', packs: [[6, 'The back row'], [12, 'Half the class'], [24, 'The whole class']], rem: ['Answers back.', 'Quiet. Leaves stains.', 'Sharp, and knows it.', 'Makes a scene.', 'Falls apart under pressure.', 'Pulls faces. Causes others.'], buy: (p) => `Take them home, ${p}`, sold: 'To be signed by a parent.', seat: (n, f) => `Can ${n}: ${f}. Change its flavour.`,
    e: ['Class', 'dismissed.'], eP: 'One stayed behind for you.', home: (p) => `Take it home, ${p}`, homeD: 'Good. It hates being alone.', again: 'Back to class', demo: 'Flunk is an invented brand. Nobody was graded.', noGL: 'This page needs WebGL 2. Please try a recent browser.', price: (v) => new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(v),
  },
  fr: {
    loc: 'fr-FR', title: 'Flunk : zéro en sucre', desc: 'Le soda recalé en sucre, en édulcorants et en calories. Brillant en fruit.', nav: ['L’ouvrir', 'Le bulletin', 'La classe'], lang: 'EN', langL: 'Switch to English', on: 'Mettre le son', off: 'Couper le son',
    h1: ['Zéro en', 'sucre.'], h2: (f) => ['Vingt en', `${f}.`], intro: 'Flunk, recalé en sucre, en édulcorants et en calories. Brillant en fruit.', go: 'L’ouvrir', shake: 'Secouer la canette',
    hush: ['Ne pas secouer.', 'J’ai dit non.', 'Arrête.', 'Dernière fois.', 'Trop tard.'],
    fl: ['griotte', 'myrtille', 'citron vert', 'sanguine', 'framboise', 'citron'], pick: (f, p) => `${f}, ${p}`,
    a: ['Vas-y,', 'ouvre-la.'], aP: 'Elle se tait depuis l’usine. Lève l’anneau, doucement.', b: ['Pssscht.'], bP: 'C’est le seul bruit qu’elle ait le droit de faire en classe.',
    c: ['Son bulletin.'], cP: 'Il était imprimé à l’intérieur de l’étiquette.', sheet: 'Bulletin', pupil: 'Élève', year: 'Classe', yearV: '33 cl', cols: ['Matière', 'Note', 'Appréciation'],
    rows: (f) => [['Sucre', '0/20', 'Jamais venu.'], ['Édulcorants', '0/20', 'Renvoyés. Sans regret.'], ['Calories', '1/20', 'Il y en a deux, et elles dorment.'], [f, '20/20', 'Parle trop fort. A\u00a0toujours raison.'], ['Bulles', '19/20', 'Ne tiennent pas en place.']], verdict: 'Échoue avec brio.', sign: 'La direction',
    d: ['La classe.'], dP: 'Un clic change le parfum d’une canette.', packs: [[6, 'Le fond de la classe'], [12, 'La demi-classe'], [24, 'Toute la classe']], rem: ['Répond.', 'Discrète. Laisse des taches.', 'Vif, et il le sait.', 'Fait des scènes.', 'Craque sous la pression.', 'Fait des grimaces. En fait faire.'], buy: (p) => `Les ramener, ${p}`, sold: 'À faire signer par les parents.', seat: (n, f) => `Canette ${n} : ${f}. Changer son parfum.`,
    e: ['La cloche', 'a sonné.'], eP: 'Une seule est restée. Pour toi.', home: (p) => `La ramener, ${p}`, homeD: 'Bien. Elle déteste être seule.', again: 'Retour en classe', demo: 'Flunk est une marque inventée. Personne n’a été noté.', noGL: 'Cette page a besoin de WebGL 2. Essaie avec un navigateur récent.', price: (v) => nb(new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(v)),
  },
};
```

## 17. Layout and colour

Everything on the board is `#fff8ee`; buttons, the active link and the total take `--can`, the varnish of the current flavour, with its dark ink on them. The note "Do not shake." is yellow chalk `#ffe28a` in handwriting with a drawn arrow, pink `#ffb3b3` once it gets angry. The name in the header is set in Craie with an F 1.22 times as big as the other letters.

First screen, wide: headline 9.1 vw at the top left, two lines of text and one button under it; shelf at the top right, six cans 4.5 vw wide, the chosen one raised, name and price under the line; second headline 8.6 vw at the bottom right, made smaller when a flavour is long, never wider than 41.5 % of the screen; the note at the bottom left. The can is slightly left of the middle, leaning .50 rad.

Upright phone: headline on top, text, can, second headline, shelf at the bottom; no header links. **The words come first: measure them, and give every can exactly the room they leave** (`low()` and `top_()` in the code above), otherwise the can lies on the text on a real phone, where the bars of the browser leave only 664 px of height. In the class take as many rows as make the cans biggest. Below 760 px of height, hide the short text of the first scene and of the report card and make the buttons 44 px high. On the report card of a phone the remarks go under the subject, on two lines if needed.

Phone held sideways (less than 520 px of height, 340 with the bars): the layout of the computer, but the class stands between the header and the buttons, without the remark, only the numbers on the packs; the fruit keeps away from the shelf. Below 370 px the first scene drops the short text and the price.

On phones the browser bars come and go: lay the scene out in 100 svh, draw the canvas in 100 lvh (`camera.setViewOffset`), and ignore resizes that change neither. Keep the bottom right corner (200 × 46 px) free.

## 18. Sound

Off until asked for, all synthesised: chalk (short band-passed clicks), tin (1240, 2710, 4380, 6120 Hz, very short) when cans touch, a slosh that follows the speed of the can, gas (high-passed noise that falls from 7.4 to 4.2 kHz) when it opens, a long burst for the take-off, a school bell (five partials struck every 52 ms).

## 19. Access

The can is a button ("Shake the can"), so are the six flavours and every can of the class, each with its name. The packs are a radio group with arrow keys. Focus on a can works like the pointer. The headline of the flavour is announced. English and French, picked from the browser, with a switch. With reduced motion: no entrance, hardly any floating, links jump.

## 20. Before the first picture

Compiling is not enough, the graphics card prepares a thing the first time it is drawn. Behind the loading screen (the name and a chalk line that grows): draw every fruit of every flavour, the class, the spray and the open can once, then wait for a `fenceSync` before the curtain opens. The six small cans on the shelf are photographed there too, by the same renderer.

If frames get late, `pace.js` lowers the resolution by steps of 18 %, never below half.

## 21. Check before you say it is done

- The shadows fall on the words, never on the can.
- Shake it with the mouse until it takes off; the note goes through its five sentences and comes back to "Do not shake."
- Choose all six flavours: name on the can, headline, price, board, buttons and report card always agree.
- Scroll slowly, quickly, backwards; stop in the middle of the roll: the edge of the paper is always hidden by the can.
- Class: 6, 12, 24, change a few flavours, the numbers add up. Scroll back up: the big can has the flavour you gave it.
- 390 × 664 (an iPhone with its bars), 375 × 553, 390 × 844, 844 × 340, 667 × 331, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900 and 2560 × 1080, English and French.
