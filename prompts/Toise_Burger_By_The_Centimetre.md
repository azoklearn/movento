Build **Toise**, a burger bar that charges by height. A *toise* is the French height gauge, the board on which children are measured with a pencil line. "Burgers by the centimetre. €0.95 a centimetre. Flat is cheap."

What the visitor sees and does:

1. **A sky-blue wall, a navy counter, a slate with half a bun.** Across the whole wall stands the word TOISE in huge white letters, but the I is missing: **the burger is the I**.
2. **Every layer you add makes the burger taller, and the letters grow with it.** At the start they are flat and wide, with 25 layers they are skyscrapers. Their strokes keep their weight, only the straight parts get longer. Each letter follows a moment after the one before.
3. **Layers jump off the counter** in an arc, land with a squash, and the blow runs down through the pile. A black bar lies on top, gets knocked up and settles: height, price, and what the wall says about that height ("A snack", "Lunch", "Both hands", "Unhinge your jaw" …).
4. **It is a tower, so it behaves like one.** Wave the pointer past it and it sways, bottom first, top last. The letters lean with it.
5. **Pull a layer out** with a click, the rest drops down. **Drag a layer** to another place: the pile opens a gap where you hold it. Drag from the counter straight into the middle. Drop it beside the slate and it is gone.
6. **The camera steps back** as the pile grows, and the lines on the wall come closer together.
7. Regulars have left their pencil lines on the wall: Inès 12.4, Table 4 17.9, Omar 22.3, Karim 31.1. Pass one and the page says so. **Above 46 cm it falls over.** "It fell at 46.3 cm. On the house."
8. **Lid on**: the top bun drops, the counter clears, you sign. Your name is written on the wall in red pencil at your height, and it stays there for the next visit. "Build another": the slate slides off to the right, the tower leaning behind, a new one comes in from the left.

It must run at a steady 60 fps or more. Never fake motion with a low frame rate or CSS steps. Behind the loading screen, let every shader program paint a few dots, on the page and off it, and use every picture once: the graphics card prepares a thing the first time it is drawn, and that must not happen while a layer drops.

## 1. Stack

Plain HTML, CSS and ES modules, no build step, no libraries. The wall and the counter are DOM, the word is one SVG with four paths, the burger is a transparent WebGL 2 canvas above it.

Files: `index.html`, `css/style.css`, `js/main.js` (wall, word, hands), `js/stack.js` (the pile), `js/word.js` (the letters), `js/menu.js`, `js/copy.js`, `js/sound.js`, `js/gl.js`.

Everything advances from one `tick(dt)` with `dt` capped at 50 ms; springs are integrated in steps of 4 ms.

The markup:

```html
<body class="loading">
<div class="wall" aria-hidden="true"><div class="grid"></div><div class="marks"></div></div>
<svg id="word" aria-hidden="true" fill="#fff"></svg>
<div class="floor" aria-hidden="true"></div>
<canvas id="view" aria-hidden="true"></canvas>
<div class="line"><p class="tag"><b class="num"></b><span class="unit"></span><em class="eur"></em><span class="lvl"></span></p></div>
<header>
  <div class="head"><h1></h1><p class="sub"></p></div>
  <div class="tools"><button id="lang" type="button"></button><button id="sound" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="wave" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/><path class="mute" d="M16 9.500l5 5M21 9.500l-5 5"/></svg></button></div>
</header>
<main>
  <section class="counter">
    <div class="bar"><nav class="tabs"></nav><p class="say" role="status" aria-live="polite"></p><button id="auto" type="button"></button><button id="lid" type="button"></button></div>
    <ul class="shelf"></ul>
  </section>
  <section class="end">
    <form class="sign" autocomplete="off"><input type="text" maxlength="14" name="wall-name" spellcheck="false"><button type="submit"></button></form>
    <div class="bye"><p class="wait"></p><button id="again" type="button"></button></div>
  </section>
  <ol class="layers"></ol>
</main>
<div id="tip" aria-hidden="true"></div>
<div id="load" aria-hidden="true"><i></i></div>
<script type="module" src="js/main.js"></script>
```

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/toise/` (link to the files or download them into the same paths). All WebP with transparency, 820 px wide, photographed at the same angle, no shadows.

| File | What it is |
|---|---|
| `assets/brioche_top` `brioche_bot` `coal_top` `coal_bot` `pretzel_top` `pretzel_bot` | Three buns in two halves. |
| `assets/smash` `chicken` `beet` | Patties. |
| `assets/cheddar` `swiss` `egg` | Cheese that hangs over, a fried egg. |
| `assets/lettuce` `tomato` `onion` `pickles` `avocado` `jalapeno` `mushroom` | Garden. |
| `assets/bacon` `crispy` `sauce_pink` `sauce_bbq` | Extras. The sauces have drips that run over the layer below. |
| `assets/slate` | The slate, 1000 px wide. |
| `fonts/extra.woff2` | Sofia Sans Extra Condensed, variable: headline, numbers, buttons. |
| `fonts/sofia.woff2` | Sofia Sans, variable: small text. |
| `fonts/pen.woff2` | Reenie Beanie: everything written on the wall by hand. |

## 3. Letters that grow, complete

Not a font: each letter is a path made from its width, its height, the weight of its upright strokes and the weight of its horizontal strokes. Corners keep their radius.

```js
// T O _ S E: letters whose strokes keep their weight while the letters grow. The burger is the I.
const f = (v) => v.toFixed(1), P = (...a) => a.map((v) => (typeof v === 'number' ? f(v) : v)).join(' '), arc = (r, x, y, s = 1) => P('A', r, r, 0, '0', s ? '1' : '0', x, y);
export function letter(c, w, h, tv, th) { // y grows downwards from the top of the letter
  th = Math.min(th, h * .235); const R = Math.min(w * .42, h * .34, tv * 1.75), q = Math.max(0, R - Math.min(tv, th) * .92), H = h;
  if (c === 'T') return P('M', 0, 0, 'H', w, 'V', th, 'H', (w + tv) / 2, 'V', H, 'H', (w - tv) / 2, 'V', th, 'H', 0, 'Z');
  if (c === 'E') { const m = (H - th) / 2; return P('M', 0, 0, 'H', w, 'V', th, 'H', tv, 'V', m, 'H', w * .84, 'V', m + th, 'H', tv, 'V', H - th, 'H', w, 'V', H, 'H', 0, 'Z'); }
  if (c === 'O') { const x0 = tv, x1 = w - tv, y0 = th, y1 = H - th, r = Math.min(q, (x1 - x0) / 2, (y1 - y0) / 2); return P('M', R, 0, 'H', w - R) + arc(R, w, R) + P('V', H - R) + arc(R, w - R, H) + P('H', R) + arc(R, 0, H - R) + P('V', R) + arc(R, R, 0) + 'Z' + P('M', x0 + r, y0) + arc(r, x0, y0 + r, 0) + P('V', y1 - r) + arc(r, x0 + r, y1, 0) + P('H', x1 - r) + arc(r, x1, y1 - r, 0) + P('V', y0 + r) + arc(r, x1 - r, y0, 0) + 'Z'; }
  // S: two bowls and a bar
  const m0 = (H - th) / 2, m1 = (H + th) / 2, r = Math.min(R, m1 / 2), i = Math.max(0, Math.min(r - Math.min(tv, th) * .92, (w - 2 * tv) / 2, (m0 - th) / 2)), ty = Math.max(th + i, Math.min(H * .30, m0 - th * .35)), a = w - tv;
  return P('M', w, ty, 'V', r) + arc(r, w - r, 0, 0) + P('H', r) + arc(r, 0, r, 0) + P('V', m1 - r) + arc(r, r, m1, 0) + P('H', a - i) + arc(i, a, m1 + i, 1) + P('V', H - th - i) + arc(i, a - i, H - th, 1) + P('H', tv + i) + arc(i, tv, H - th - i, 1) + P('V', H - ty, 'H', 0, 'V', H - r) + arc(r, r, H, 0) + P('H', w - r) + arc(r, w, H - r, 0) + P('V', m0 + r) + arc(r, w - r, m0, 0) + P('H', tv + i) + arc(i, tv, m0 - i, 1) + P('V', th + i) + arc(i, tv + i, th, 1) + P('H', a - i) + arc(i, a, th + i, 1) + P('V', ty) + 'Z';
}
```

Each frame, only if something changed:

```js
function word(dt) {
  const U = S.U, top = S.lineH * U + (S.baseY - S.floor) * -1, tall = S.tall, pad = tall ? 12 : S.W * .038, gap = tall ? 6 : S.W * .0105, slot = Math.max(U * (tall ? 1.12 : 1.24), S.W * (tall ? .30 : .17)), w = (S.W - pad * 2 - slot - gap * 4) / 4, tv = w * (tall ? .36 : .30), th = tall ? w * .33 : w * .235, ln = clamp(S.topX || 0, -1.2, 1.2);
  LET.forEach((l, i) => { const n = Math.max(1, Math.ceil(dt / .005)), h = dt / n, d = Math.abs(i < 2 ? 1 - i : i - 2), K = 250 - d * 90, D = 19 - d * 3; for (let k = 0; k < n; k++) { l.v += ((top - l.h) * K - l.v * D) * h; l.h += l.v * h; } l.x = pad + (i < 2 ? i * (w + gap) : i * (w + gap) + slot + gap); const H = Math.max(tall ? 26 : 44, l.h), y = S.floor - H, sk = Math.round(-Math.atan(ln * U / Math.max(H, 60)) * 57.3 * .55 * 100) / 100, key = `${w.toFixed(1)} ${H.toFixed(1)} ${l.x.toFixed(1)} ${sk}`; if (key !== l.key) { l.key = key; l.el.setAttribute('d', letter(l.c, w, H, tv, th)); l.el.setAttribute('transform', `translate(${l.x.toFixed(1)} ${S.floor.toFixed(1)}) skewX(${sk}) translate(0 ${(-H).toFixed(1)})`); } });
}
```

## 4. What a layer is

Everything is measured in bun widths; one bun is 11 cm. `t` is how much higher a layer makes you (and so what it costs), `low` how far its picture hangs below the plane it lies on.

```js
// What can go on the pile. Everything in bun widths: w = width, t = how much higher it makes you, low = how far it hangs below the plane it lies on, h = height of the picture.
export const CM = 11, EYE = .16; // a bun is 11 cm wide; EYE = half the height of a round slice seen at our angle
const L = (id, group, w, t, low, h, o = {}) => ({ id, group, w, t, low: low * w, h: h * w, n: id, ...o });
export const BUNS = { brioche: [1, .2, .2, .574, 1.02, .38, .15, .679], coal: [1, .15, .19, .493, 1.0, .26, .14, .533], pretzel: [.98, .17, .2, .549, .99, .36, .15, .674] };
export const bottom = (b) => { const [w, t, low, h] = BUNS[b]; return { ...L(b, 'bun', w, t, low, h), n: b + '_bot', thud: 1 }; };
export const top = (b) => { const q = BUNS[b]; return { ...L(b, 'bun', q[4], q[5], q[6], q[7]), n: b + '_top', thud: 1, dome: true }; };
export const ITEMS = [
  L('brioche', 'bun', 1.02, .38, .15, .679, { n: 'brioche_top' }), L('coal', 'bun', 1, .26, .14, .533, { n: 'coal_top' }), L('pretzel', 'bun', .99, .36, .15, .674, { n: 'pretzel_top' }),
  L('smash', 'patty', 1.06, .125, .184, .489, { heavy: 1 }), L('chicken', 'patty', 1.06, .125, .145, .415, { heavy: 1 }), L('beet', 'patty', .98, .14, .165, .465, { heavy: 1 }),
  L('cheddar', 'cheese', 1.04, .032, .455, .607, { soft: 1 }), L('swiss', 'cheese', 1.0, .040, .555, .761, { soft: 1 }), L('egg', 'cheese', 1.04, .058, .2, .456, { soft: 1 }),
  L('lettuce', 'garden', 1.14, .085, .137, .322), L('tomato', 'garden', 1.02, .06, .135, .28), L('onion', 'garden', 1.0, .05, .14, .32), L('pickles', 'garden', .98, .055, .128, .273), L('avocado', 'garden', .98, .09, .18, .458), L('jalapeno', 'garden', .98, .075, .177, .402), L('mushroom', 'garden', .99, .055, .138, .318),
  L('bacon', 'extra', 1.06, .045, .174, .349), L('crispy', 'extra', 1.0, .12, .18, .452), L('sauce_pink', 'extra', .96, .03, .36, .55, { soft: 1, sauce: 1 }), L('sauce_bbq', 'extra', .96, .03, .26, .385, { soft: 1, sauce: 1 }),
];
export const GROUPS = ['bun', 'patty', 'cheese', 'garden', 'extra'];
export const PRICE = .95; // euros a centimetre
export const cm = (t) => Math.round(t * CM * 10) / 10;
export const SPRITES = [...new Set([...ITEMS.map((i) => i.n), ...Object.keys(BUNS).map((b) => b + '_bot')])];
export const WALL = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
export const REGULARS = [['Inès', 12.4], ['Table 4', 17.9], ['Omar', 22.3], ['Karim', 31.1]];
```

## 5. The pile, complete

```js
// The pile: photographs in bun widths, held together by springs. What lands on top is felt at the bottom; what is pushed at the bottom arrives at the top a little later.
import { createGL } from './gl.js';
import { SPRITES, bottom, top, CM, EYE } from './menu.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, G = 21;
const FS = {
  plain: 'uniform sampler2D uT; uniform float uA, uAO, uL; void main(){ vec4 c = texture(uT, v); c.rgb *= mix(uAO, 1., smoothstep(0., .5, 1. - l.y)) * uL; o = c * uA; }',
  shadow: 'uniform sampler2D uT; uniform float uA, uL; void main(){ float a = 0.; for (int i = 0; i < 4; i++) a += textureLod(uT, v + (vec2(i & 1, i >> 1) - .5) * .06, uL).a; vec2 e = smoothstep(vec2(-.24), vec2(0.), v) * smoothstep(vec2(1.24), vec2(1.), v); o = vec4(0, 0, 0, a * .25 * uA * e.x * e.y); }',
  oval: 'uniform float uA; void main(){ float d = length(l * 2. - 1.); o = vec4(0., .02, .10, 1.) * uA * smoothstep(1., .35, d); }',
};
export class Stack {
  constructor(canvas, on) { this.on = on; const g = this.g = createGL(canvas); if (!g) return; this.canvas = canvas; this.gl = g.gl; this.P = {}; for (const k in FS) this.P[k] = g.program(FS[k]); this.T = {}; this.t = 0; this.bread = 'brioche'; this.L = []; this.loose = []; this.held = null; this.gap = -1; this.gapH = []; this.U = 0; this.off = 0; this.voff = 0; this.offTo = 0; this.wind = 0; this.over = -1; this.state = 'build'; this.lineH = 0; this.fresh(); }
  async load(step) { const n = [...SPRITES, 'slate']; let k = 0; await Promise.all(n.map(async (q) => { const im = new Image(); im.src = `assets/${q}.webp`; await im.decode().catch(() => {}); this.T[q] = this.g.texture(im.naturalWidth ? im : Object.assign(document.createElement('canvas'), { width: 1, height: 1 })); step(++k / n.length); })); }
  size(W, H, dpr) { this.W = W; this.H = H; this.dpr = dpr; this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr); const tall = this.tall = W / H < .86; this.U0 = tall ? Math.min(H * .19, W * .345) : Math.min(H * .33, W * .22); this.floor = tall ? H * .585 : H * .655; this.cx = W / 2; this.room = this.floor - (tall ? H * .175 : Math.max(150, H * .185)); if (!this.U) this.U = this.U0; }
  fresh() { this.L = [this.make(bottom(this.bread))]; this.L[0].still = true; }
  make(s, o = {}) { return { s, y: 0, vy: 0, x: 0, vx: 0, r: 0, vr: 0, q: 0, vq: 0, o: s.group === 'bun' ? 0 : (Math.random() - .5) * .045, ro: s.group === 'bun' ? 0 : (Math.random() - .5) * .035, fly: false, ...o }; }
  // heights, in bun widths
  plane(i) { let y = 0; for (let k = 0; k < i; k++) y += this.L[k].s.t; return y; }
  get rise() { let y = 0; for (const l of this.L) if (!l.fly) y += l.s.t; return y; }
  get cm() { return Math.round(this.rise * CM * 10) / 10; }
  get lid() { const l = this.L[this.L.length - 1]; return !!(l && l.s.dome); }
  px(y) { return this.baseY - y * this.U; }
  get baseY() { return this.floor + this.U * .135; }
  // ---- what can be done
  add(s, from, at = this.L.length) { // jumps from the counter in an arc and comes down on the pile
    const target = this.plane(at), l = this.make(s, { fly: true }), x0 = from ? (from.x - this.cx) / this.U : 0, y0 = from ? (this.baseY - from.y) / this.U : target + 2.2, peak = Math.max(target + .55, y0 + .3), up = Math.sqrt(2 * (peak - y0) / G), down = Math.sqrt(2 * (peak - target) / G); l.x = x0; l.y = y0; l.vy = G * up; l.fx = -x0 / (up + down); l.r = (x0 < 0 ? .5 : -.5); l.fr = -l.r / (up + down); l.pop = 0; this.L.splice(at, 0, l); this.on.change(); this.on.sound('jump'); return l;
  }
  drop(s, x, y, at, kind) { const l = this.make(s, { fly: true, x: (x - this.cx) / this.U, y: (this.baseY - y) / this.U, vy: 0, pop: 1 }); l.fx = -l.x * 5; l.home = true; l.fr = 0; this.L.splice(at, 0, l); this.gap = -1; this.on.change(); return l; }
  take(i) { const l = this.L.splice(i, 1)[0]; this.on.change(); return l; } // for the hand
  pull(i, dir = 1) { const l = this.L.splice(i, 1)[0]; if (!l) return; l.vx = dir * 4.6; l.vy = 1.2; l.vr = dir * 1.6; l.out = 0; this.loose.push(l); for (let k = i; k < this.L.length; k++) this.L[k].vy -= .6; for (let k = Math.max(0, i - 1); k < this.L.length; k++) this.L[k].vx += dir * .5; this.on.change(); this.on.sound('pull'); }
  toss(s, x, y, vx = 0, vy = 0) { this.loose.push(this.make(s, { x: (x - this.cx) / this.U, y: (this.baseY - y) / this.U, vx: clamp(vx / this.U, -7, 7), vy: clamp(-vy / this.U, -7, 7), vr: clamp(vx / this.U, -3, 3), out: 0, pop: 1 })); this.on.sound('off'); }
  bun(b) { this.bread = b; const l = this.L[0], s = bottom(b); if (l) { l.s = s; l.vq += 3; } else this.L.push(this.make(s)); const t = this.L[this.L.length - 1]; if (t.s.dome) { t.s = top(b); t.vq += 3; } this.kick(1); this.on.change(); }
  close() { this.state = 'lid'; this.add(top(this.bread), null); const l = this.L[this.L.length - 1]; l.y = this.plane(this.L.length - 1) + 2.8; l.x = .1; l.vy = 0; l.fx = -.2; l.r = .12; l.fr = -.2; l.pop = 1; }
  kick(k) { this.L.forEach((l) => { l.vx += (Math.random() - .5) * k; }); }
  fall() { const h = this.cm; this.state = 'fell'; this.L.splice(1).forEach((l, i, A) => { const e = (i + 1) / A.length; l.vx = (this.lean || 1) * (.6 + e * 3.4) + (Math.random() - .5) * .8; l.vy = .4 + Math.random() * 1.4; l.vr = (this.lean || 1) * (.5 + Math.random() * 2); l.out = -.12 * (1 - e); this.loose.push(l); }); this.on.fell(h); this.on.sound('fall'); }
  serve() { this.offTo = 1; this.state = 'serve'; this.on.sound('serve'); }
  // the layer whose edge is at this height
  hit(x, y) { const u = (x - this.cx) / this.U - this.off, h = (this.baseY - y) / this.U; if (this.state !== 'build' || Math.abs(u) > .75) return -1; for (let i = this.L.length - 1; i >= 0; i--) { const l = this.L[i], s = l.s; if (l.fly || Math.abs(u - l.x) > s.w * .5) continue; const lo = l.y - Math.min(s.low, .2), hi = i === this.L.length - 1 ? l.y - s.low + s.h : l.y + s.t - .12; if (h > lo && h <= hi) return i; } return -1; }
  slotAt(y) { const h = (this.baseY - y) / this.U; let i = 1; while (i < this.L.length && this.L[i].y + this.L[i].s.t * .5 - .08 < h) i++; return i; }
  tick(dt) {
    this.t += dt; const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n, want = Math.min(this.U0, this.room / (Math.max(this.rise, .4) + EYE + .02)); this.vU = this.vU || 0; for (let i = 0; i < n; i++) { this.vU += ((want - this.U) * 60 - this.vU * 14) * h; this.U += this.vU * h; }
    if (this.offTo) { this.voff += (this.offTo > 0 ? 9 : 0) * dt; if (this.offTo === 1) { this.off += this.voff * dt; if (this.off * this.U > this.W * .5 + this.U * 1.4) { this.off = -(this.W * .5 / this.U + 1.4); this.offTo = 2; this.fresh(); this.loose = []; this.state = 'build'; this.on.fresh(); } } else { this.off *= Math.exp(-dt * 6); this.voff = 0; if (Math.abs(this.off) < .002) { this.off = 0; this.offTo = 0; } } } const push = this.offTo === 1 ? -1 : 0;
    for (let k = 0; k < n; k++) this.step(h, push); const kill = -(this.H - this.baseY) / this.U - 1.6; this.loose = this.loose.filter((l) => l.y > kill && Math.abs(l.x) * this.U < this.W); this.wind *= Math.exp(-dt * 5);
    // the bar on top: lies on whatever is highest, gets knocked up, sinks back
    const to = this.rise + EYE; this.vl = this.vl || 0; for (let i = 0; i < n; i++) { this.vl += ((to - this.lineH) * 190 - this.vl * 15) * h; this.lineH += this.vl * h; } this.gapH.length = this.L.length + 1; for (let i = 0; i <= this.L.length; i++) this.gapH[i] = mix(this.gapH[i] || 0, this.gap === i && this.held ? this.held.s.t + .10 : 0, 1 - Math.exp(-dt * 16));
    let tp = null; for (const l of this.L) if (!l.fly) tp = l; this.topX = tp ? tp.x : 0; this.lean = this.topX < 0 ? -1 : 1;
  }
  step(h, push) {
    let y = 0, px = 0, pv = 0; const L = this.L, N = L.length; let gap = 0;
    for (let i = 0; i < N; i++) {
      const l = L[i], s = l.s; gap += this.gapH[i] || 0; const ty = y + gap; l.pop = Math.min(1, (l.pop ?? 1) + h * 7);
      if (l.fly) {
        if (l.home) { l.vy -= G * h; l.y += l.vy * h; l.x *= Math.exp(-h * 13); l.r *= Math.exp(-h * 9); } else { l.vy -= G * h; l.y += l.vy * h; l.x += l.fx * h; l.r += l.fr * h; }
        if (l.vy < 0 && l.y <= ty) { const v = -l.vy; l.fly = false; l.y = ty; l.vy = -v * .28; l.vx = (l.fx || 0) * .10; l.vr = (l.fr || 0) * .2; l.vq += v * 1.15; let k = 1; for (let j = i - 1; j >= 0 && k > .04; j--) { L[j].vy -= v * .20 * k; L[j].vq += v * .62 * k; k *= .72; } for (let j = i + 1; j < N; j++) if (!L[j].fly) L[j].vy += v * .1; this.on.land(i, s); }
      } else {
        l.vy += ((ty - l.y) * 760 - l.vy * 30) * h; l.y += l.vy * h; const tx = px + (i ? l.o : 0) + (this.over === i && !this.held ? .035 : 0), sway = Math.sin(this.t * 1.1 + i * .1) * .0009 * i; l.vx += ((tx - l.x) * 1500 - (l.vx - pv) * 27 - l.vx * .9 + (this.wind * 17 + push * 620) / Math.max(20, N * N)) * h; l.x += (l.vx + sway) * h; if (i && Math.abs(l.x - px) > .06) { l.x = px + Math.sign(l.x - px) * .06; l.vx = pv + (l.vx - pv) * .4; } const slope = i ? clamp((l.x - px) * 1.1, -.25, .25) : 0; l.vr += ((l.ro - slope * .35 - l.r) * 420 - l.vr * 26) * h; l.r += l.vr * h; px = l.x; pv = l.vx;
      }
      l.vq += (-l.q * 700 - l.vq * 17) * h; l.q += l.vq * h; y += s.t * (1 - clamp(l.q, -.3, .5) * .4);
    }
    for (const l of this.loose) { if (l.out < 0) { l.out += h; continue; } l.vy -= G * .8 * h; l.x += l.vx * h; l.y += l.vy * h; l.r += l.vr * h; l.vq += (-l.q * 700 - l.vq * 17) * h; l.q += l.vq * h; }
  }
  // ---- picture
  sprite(l, lit = 1, ao = .62) { const U = this.U, s = l.s, x = this.cx + (l.x + this.off) * U, y = this.px(l.y - s.low), k = l.pop === undefined ? 1 : .3 + .7 * l.pop * (2 - l.pop); this.g.draw(this.P.plain, { uRes: [this.W, this.H], uT: this.T[s.n], uR: [x, y, s.w * U * k, s.h * U * k], uD: [clamp(l.q, -.35, .5) * (s.thud ? .55 : 1), 0, l.r, s.low / s.h], uUV: [0, 0, 1, 1], uA: 1, uAO: ao, uL: lit }); }
  shade(l, dy, a, lod) { const U = this.U, s = l.s, m = .2, w = s.w * U, h = s.h * U; this.g.draw(this.P.shadow, { uRes: [this.W, this.H], uT: this.T[s.n], uR: [this.cx + (l.x + this.off) * U, this.px(l.y - s.low) + dy * U + h * m, w * (1 + 2 * m), h * (1 + 2 * m)], uD: [0, 0, l.r, s.low / s.h], uUV: [-m, -m, 1 + m, 1 + m], uA: a, uL: lod }); }
  draw() {
    const gl = this.gl, g = this.g, U = this.U; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); g.over();
    const w = U * 1.52, h = w * .399, x = this.cx + this.off * U, y = this.baseY + h * .5, lod = Math.max(1, Math.log2(820 / Math.max(60, U * this.dpr)) + 3.4); g.draw(this.P.oval, { uRes: [this.W, this.H], uR: [x + U * .05, y + U * .11, w * 1.22, h * 1.16], uD: [0, 0, 0, 0], uUV: [0, 0, 1, 1], uA: .5 }); g.draw(this.P.plain, { uRes: [this.W, this.H], uT: this.T.slate, uR: [x, y, w, h], uD: [0, 0, 0, 0], uUV: [0, 0, 1, 1], uA: 1, uAO: .9, uL: 1 });
    this.L.forEach((l, i) => { const s = l.s, t = l.fly ? clamp(1 - (l.y - this.plane(i)) * 1.6) : 1; if (t > .02) { g.darken(); this.shade(l, s.sauce ? .012 : .05, (i ? .62 : .8) * t, lod); g.over(); } this.sprite(l, this.over === i && !this.held ? 1.10 : 1, s.soft || s.dome ? .82 : .58); });
    for (const l of this.loose) this.sprite(l); if (this.held) { const q = this.held; q.l ||= this.make(q.s); q.l.s = q.s; q.l.x = (q.x - this.cx) / U - this.off; q.l.y = (this.baseY - q.y) / U; q.l.r = q.r || 0; q.l.q = q.q || 0; this.sprite(q.l, 1.04); }
  }
}
```

The drawing layer `gl.js`: one 14 × 14 grid mesh, `program(fs)`, `draw(program, uniforms)`, `texture(image)` premultiplied with mipmaps, `over()` = `blendFunc(ONE, ONE_MINUS_SRC_ALPHA)`, `darken()` = `blendFuncSeparate(ZERO, ONE_MINUS_SRC_ALPHA, ZERO, ONE)`, so that the shadow of a layer falls only on what is already painted. Its vertex shader:

```glsl
layout(location=0) in vec2 a;
uniform vec2 uRes; uniform vec4 uR, uD, uUV; out vec2 v, l;
void main(){
  // uR = foot of the picture (px) and its size, uD = squash, lean, turn, height of the pivot
  v = mix(uUV.xy, uUV.zw, a); l = a; float h = 1. - a.y;
  float sx = 1. + uD.x * .62 * (1. - .35 * h), sy = 1. - uD.x;
  vec2 p = vec2((a.x - .5) * sx + uD.y * h * h, h * sy) * uR.zw;
  p.y -= uD.w * uR.w; float c = cos(uD.z), s = sin(uD.z); p = vec2(c * p.x + s * p.y, c * p.y - s * p.x); p.y += uD.w * uR.w;
  vec2 q = vec2(uR.x + p.x, uR.y - p.y) / uRes * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0, 1);
}
```

## 6. Hands

- A press on a layer and a release without moving pulls it out, away from the side you clicked. More than 9 px and it is in your hand.
- While you hold something, `slotAt(y)` says between which layers it would go; the gap opens at 16 per second to the thickness of the layer plus .10.
- On touch the counter scrolls sideways, an upward drag picks a layer up, and it hangs 50 px above the finger.
- Pointer speed near the tower (a bell curve, 1.1 bun widths wide) becomes wind.
- "Surprise me" builds a sensible order: extra, garden, then one to three times patty, cheese, garden, .17 s apart.

```js
function hands() {
  const cv = $('#view'); let last = null;
  const move = (e) => { const x = e.clientX, y = e.clientY; if (last) { const dx = x - last.x, near = Math.exp(-Math.pow((x - S.cx) / (S.U * 1.1), 2)); if (!drag) S.wind = clamp(S.wind + dx / S.U * near * 5, -9, 9); } last = { x, y, t: performance.now() }; if (drag) { const d = drag; if (!d.on && Math.hypot(x - d.x0, y - d.y0) > 9) { if (d.card !== undefined && Math.abs(x - d.x0) > Math.abs(y - d.y0) * 1.2 && e.pointerType === 'touch') { drag = null; return; } d.on = true; body.classList.add('drag'); if (d.i >= 0) { const l = S.take(d.i); d.s = l.s; d.dy = (S.px(l.y) - d.y0); if (sound.on) play.pull(); } else d.dy = 0; S.held = { s: d.s, x, y, r: 0 }; } if (d.on) { const q = S.held; d.vx = d.vx * .6 + (x - q.x) * 24; d.vy = (d.vy || 0) * .6 + (y - (q.py ?? y)) * 24; q.py = y; q.x = x; q.y = y + d.dy + (e.pointerType === 'touch' && d.card !== undefined ? -50 : 0); q.r = clamp(-d.vx * .0006, -.3, .3); const near = Math.abs(x - S.cx) < S.U * .95 && y < S.H - 40; S.gap = near ? S.slotAt(q.y) : -1; } return; } S.over = e.target === cv && e.pointerType !== 'touch' ? S.hit(x, y) : -1; };
  addEventListener('pointermove', move, { passive: true });
  cv.addEventListener('pointerdown', (e) => { const i = S.hit(e.clientX, e.clientY); if (i < 1) { if (i === 0) { S.L[0].vq += 3; S.kick(1.5); } return; } drag = { i, s: S.L[i].s, x0: e.clientX, y0: e.clientY, vx: 0, id: e.pointerId }; });
  $('.shelf').addEventListener('pointerdown', (e) => { const b = e.target.closest('li'); if (!b || S.state !== 'build') return; const k = +b.dataset.i; if (ITEMS[k].group === 'bun') return; drag = { i: -1, card: k, s: ITEMS[k], x0: e.clientX, y0: e.clientY, vx: 0 }; });
  const up = (e) => { const d = drag; drag = null; body.classList.remove('drag'); if (!d) return; if (d.on) { const q = S.held, g = S.gap; S.held = null; S.gap = -1; if (g >= 0 && e.type !== 'pointercancel') S.drop(d.s, q.x, q.y, g); else { S.toss(d.s, q.x, q.y, d.vx * 1.4, d.vy * 1.2); state(); } d.done = performance.now(); block = d.done; } else if (d.i >= 0 && e.type !== 'pointercancel') { S.pull(d.i, e.clientX > S.cx ? -1 : 1); S.over = -1; } }; let block = 0;
  addEventListener('pointerup', up); addEventListener('pointercancel', up); $$('.shelf li').forEach((li) => { li.firstElementChild.onclick = (e) => { if (performance.now() - block < 80) return; put(+li.dataset.i, li.querySelector('img')); }; li.ondragstart = (e) => e.preventDefault(); });
  $('.shelf').addEventListener('scroll', () => { const s = $('.shelf'), x = s.scrollLeft + 30; let g = 0; $$('.shelf li').forEach((li) => { if (li.offsetLeft - s.firstElementChild.offsetLeft <= x) g = +li.dataset.g; }); if (s.scrollLeft + s.clientWidth > s.scrollWidth - 4 && s.scrollWidth > s.clientWidth + 8) g = GROUPS.length - 1; tab(g); }, { passive: true }); $('.shelf').addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) $('.shelf').scrollLeft += e.deltaY; }, { passive: true });
  $('.layers').onclick = (e) => { const b = e.target.closest('button'); if (b && S.state === 'build') S.pull(+b.dataset.i); }; $('#auto').onclick = auto; $('#lid').onclick = () => { if (S.state === 'build' && S.L.length > 1 && !queue.length) { S.close(); state(); } }; $('.sign').onsubmit = sign; $('#again').onclick = () => { noteT = 0; S.serve(); state(); };
  $('#lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; words(); }; $('#sound').onclick = () => { const o = sound.toggle(); $('#sound').setAttribute('aria-pressed', o); $('#sound').setAttribute('aria-label', o ? C().off : C().on); if (o) play.jump(); }; addEventListener('keydown', (e) => { if (e.target.closest('input')) return; if (e.key === 'Backspace' && S.state === 'build' && S.L.length > 1) S.pull(S.L.length - 1); }); addEventListener('resize', size);
}
```

## 7. The wall

A white line every five centimetres, position `translateY(b − c × U)` from two custom properties: `--U` (pixels per bun width, set when the camera moves) and `--b` (foot of the pile). Labels step back where the big number stands; names you have passed fade out. A new name draws its line in .5 s, then the letters appear from left to right. Up to six names are kept in `localStorage`, read and written inside `try`.

## 8. Words

```js
const EN = { brioche: 'Brioche', coal: 'Charcoal', pretzel: 'Pretzel', smash: 'Smashed beef', chicken: 'Fried chicken', beet: 'Beetroot', cheddar: 'Cheddar', swiss: 'Swiss', egg: 'Fried egg', lettuce: 'Lettuce', tomato: 'Tomato', onion: 'Red onion', pickles: 'Pickles', avocado: 'Avocado', jalapeno: 'Jalapeños', mushroom: 'Mushrooms', bacon: 'Bacon', crispy: 'Crispy onions', sauce_pink: 'Pink sauce', sauce_bbq: 'BBQ sauce' };
const FR = { brioche: 'Brioche', coal: 'Charbon', pretzel: 'Bretzel', smash: 'Bœuf smashé', chicken: 'Poulet frit', beet: 'Betterave', cheddar: 'Cheddar', swiss: 'Emmental', egg: 'Œuf au plat', lettuce: 'Salade', tomato: 'Tomate', onion: 'Oignon rouge', pickles: 'Cornichons', avocado: 'Avocat', jalapeno: 'Jalapeños', mushroom: 'Champignons', bacon: 'Bacon', crispy: 'Oignons frits', sauce_pink: 'Sauce rose', sauce_bbq: 'Sauce BBQ' };
export const COPY = {
  en: { title: 'Toise: burgers by the centimetre', names: EN, head: ['Burgers', 'by the centimetre.'], sub: (p) => `${p} a centimetre. Flat is cheap.`, groups: ['Buns', 'Patties', 'Cheese and egg', 'Garden', 'Extras'], wall: ['A snack', 'Lunch', 'Both hands', 'Unhinge your jaw', 'Bring a friend', 'House record, before Karim', 'Low clouds', 'Do not breathe', 'We warned you', 'No signal'], auto: 'Surprise me', lid: 'Lid on', cm: 'cm', num: (v) => v.toFixed(1), money: (v) => '€' + v.toFixed(2), pull: 'pull it out', empty: 'Put something on it.', fell: (h) => `It fell at ${h} cm. On the house.`, over: (n) => `Taller than ${n}.`, sign: 'Your name', write: 'Write it', you: 'You', signed: (n, h) => `${n}, ${h} cm. It is on the wall.`, wait: 'Table 7. Ten minutes. Bring both hands.', again: 'Build another', layers: (n) => n === 1 ? '1 layer' : n + ' layers', take: (n) => `Take out ${n}`, add: (n, h) => `Add ${n}, ${h} cm`, lang: 'FR', langLabel: 'Passer en français', on: 'Turn the sound on', off: 'Turn the sound off', noGL: 'This page draws with WebGL 2, which this browser does not offer.' },
  fr: { title: 'Toise : le burger au centimètre', names: FR, head: ['Le burger', 'au centimètre.'], sub: (p) => `${p} le centimètre. Plat, c’est moins cher.`, groups: ['Pains', 'Steaks', 'Fromage et œuf', 'Jardin', 'Extras'], wall: ['Un en-cas', 'Le déjeuner', 'À deux mains', 'Décroche la mâchoire', 'Viens à deux', 'Record de la maison, avant Karim', 'Nuages bas', 'Ne respire plus', 'On t’avait prévenu', 'Plus de réseau'], auto: 'Au hasard', lid: 'Le chapeau', cm: 'cm', num: (v) => v.toFixed(1).replace('.', ','), money: (v) => v.toFixed(2).replace('.', ',') + ' €', pull: 'tire dessus', empty: 'Mets quelque chose dessus.', fell: (h) => `Tombé à ${h} cm. C’est pour la maison.`, over: (n) => `Plus haut que ${n}.`, sign: 'Ton nom', write: 'L’écrire', you: 'Toi', signed: (n, h) => `${n}, ${h} cm. C’est sur le mur.`, wait: 'Table 7. Dix minutes. Viens avec tes deux mains.', again: 'Encore un', layers: (n) => n === 1 ? '1 étage' : n + ' étages', take: (n) => `Enlever : ${n}`, add: (n, h) => `Ajouter : ${n}, ${h} cm`, lang: 'EN', langLabel: 'Switch to English', on: 'Mettre le son', off: 'Couper le son', noGL: 'Cette page dessine avec WebGL 2, que ce navigateur ne propose pas.' },
};
```

## 9. Layout and colour

Sky `#93cdf3`, counter `#14306b`, text `#0f1c3f`, letters white, buttons `#ffd029`, your name `#b3121d`. The counter begins at 65.5 % of the height (58.5 % upright). A bun is 33 % of the height wide, 22 % of the width at most. Headline in the middle at the top; the tower never gets closer to it than 18.5 % of the height, the camera steps back before that.

```css
/* the wall: a line every five centimetres, and who has been here before */
.wall{position:fixed;inset:0;overflow:hidden;-webkit-mask:linear-gradient(#0000 clamp(92px,13.500vh,128px),#000 clamp(120px,17.500vh,164px));mask:linear-gradient(#0000 clamp(92px,13.500vh,128px),#000 clamp(120px,17.500vh,164px))}
.grid p,.marks p{position:absolute;left:0;right:0;top:0;transform:translate3d(0,calc(var(--b) - var(--c)*var(--U)),0)}
.grid p{height:0;border-top:2px solid #ffffff8c;font-size:15px}
.grid b,.grid span{position:absolute;bottom:3px;white-space:nowrap;color:var(--ink)}
.grid b{left:clamp(12px,3.8vw,56px);font:800 22px/1 Extra}
.grid span{left:calc(clamp(12px,3.8vw,56px) + 30px);opacity:.82}
.marks p{left:auto;right:clamp(12px,3.8vw,56px);width:150px;display:flex;justify-content:space-between;align-items:flex-end;font:27px/.8 Pen;height:0;color:#2b3f77}
.marks p::before{content:"";position:absolute;left:0;right:0;top:-1px;height:4px;background:#2b3f77;clip-path:polygon(0 30%,20% 0,45% 40%,70% 10%,100% 45%,100% 85%,68% 60%,44% 90%,18% 55%,0 80%);transform:rotate(var(--r));transform-origin:0 0}
.marks span,.marks em{transform:translateY(-6px);font-style:normal}
.marks .me{color:#b3121d}.marks .me::before{background:#b3121d}
.grid p>*,.marks p{transition:opacity .25s}
.grid .hid>*,.marks .hid{opacity:0}
.lvl{font:800 clamp(20px,2vw,28px)/1.1 Extra;margin-left:6px;align-self:flex-start;padding-top:3px;animation:say .4s var(--ease)}
[data-s=signed] .lvl{opacity:0}
.marks .me{right:calc(clamp(12px,3.8vw,56px) + 178px)}
[data-s=signed] .marks .new{right:clamp(12px,3.8vw,56px);font-size:clamp(38px,4.6vw,66px);width:auto;gap:20px}
.marks .new::before{animation:draw .5s linear backwards}
.marks .new span,.marks .new em{animation:write 1s steps(14) .35s backwards}
@keyframes draw{from{clip-path:polygon(0 30%,0 0,0 40%,0 10%,0 45%,0 85%,0 60%,0 90%,0 55%,0 80%)}}
@keyframes write{from{clip-path:inset(-10px 100% -10px 0)}to{clip-path:inset(-10px -10px -10px 0)}}
/* the bar that lies on the pile */
.line{position:fixed;left:0;right:0;top:0;height:0;border-top:4px solid var(--ink);pointer-events:none;will-change:transform}
.tag{position:absolute;left:clamp(12px,3.8vw,56px);bottom:8px;display:flex;align-items:baseline;gap:6px;white-space:nowrap}
.num{font:900 clamp(56px,7.6vw,112px)/.74 Extra;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.unit{font:800 clamp(22px,2.2vw,32px)/1 Extra}
.eur{font:800 clamp(20px,2vw,28px)/1.1 Extra;font-style:normal;background:var(--ink);color:#fff;padding:3px 10px 4px;border-radius:6px;margin-left:10px;align-self:flex-start;font-variant-numeric:tabular-nums}
```

Keep the bottom right corner (200 × 46 px) free.

## 10. Sound

Off until asked for, all synthesised. Every layer that lands plays the next note of a pentatonic scale, so a tall burger ends high up. Under it a thud for bread and patties, a smack for cheese and sauce, a rustle for the garden, a sizzle for the grill. The lid is a chord, the pencil scratches.

```js
// Every layer that lands is one note higher than the one below. Off until asked for.
let ctx = null, out = null, noise = null, on = false; const ok = () => on && ctx;
export const sound = { get on() { return on; }, toggle() { on = !on; if (on && !ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ctx) { ctx.resume(); out.gain.setTargetAtTime(on ? .8 : 0, ctx.currentTime, .04); } return on; } };
const env = (t, a, p, d) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + d); g.connect(out); return g; };
const tone = (f, d, p, at = 0, f1 = f, type = 'sine') => { const t = ctx.currentTime + at, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(env(t, .004, p, d)); o.start(t); o.stop(t + d + .05); };
const puff = (f, q, d, p, at = 0, f1, a = .003) => { const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(b); b.connect(env(t, a, p, d)); s.start(t, Math.random() * .5); s.stop(t + a + d + .05); };
const SCALE = [0, 2, 4, 7, 9], note = (n) => 196 * Math.pow(2, (SCALE[n % 5] + 12 * Math.floor(n / 5)) / 12);
export const play = {
  jump: () => puff(500, .9, .16, .10, 0, 2200, .03), land: (n, s) => { const k = Math.min(n, 19); tone(note(k), .32, .16, 0, note(k), 'triangle'); tone(s.heavy || s.thud ? 105 : 190, .12, s.heavy || s.thud ? .42 : .16, 0, 60); puff(s.soft ? 380 : s.group === 'garden' ? 3400 : 900, .9, s.soft ? .11 : .07, .16); if (s.heavy) puff(5200, .8, .5, .035, .05, 3800, .05); },
  pull: () => { puff(700, 1.2, .14, .16, 0, 2600, .02); tone(420, .10, .10, 0, 760); }, off: () => tone(520, .3, .10, 0, 120), lid: () => { tone(84, .24, .55, 0, 50); puff(420, .8, .12, .22); [0, 4, 7, 12].forEach((s, i) => tone(784 * Math.pow(2, s / 12), .6, .07, .12 + i * .06)); }, pen: () => { for (let i = 0; i < 9; i++) puff(3600 + Math.random() * 1600, 2.5, .07, .07, i * .11, 2600, .02); }, fall: () => { for (let i = 0; i < 9; i++) { tone(150 + Math.random() * 90, .1, .22, .25 + i * .09 + Math.random() * .05, 60); puff(600 + Math.random() * 900, 1, .08, .14, .25 + i * .09); } tone(900, .7, .10, 0, 160); }, serve: () => puff(700, .6, .5, .10, 0, 2400, .1),
};
```

## 11. Access

Every layer on the counter is a button that says its height, every layer in the burger has a button that takes it out (visually hidden), Backspace removes the top one. Messages are announced.

## 12. Check before you say it is done

- Add ten layers as fast as you can click: they land in order and none is lost.
- Pull out the lowest layer of a tall pile.
- Drag the top layer to the bottom, a patty from the counter into the middle.
- Wave the pointer past a burger with 25 layers: it sways, no layer leaves its neighbours by more than .06 bun widths.
- The black bar, the top of the letters and the top of the burger meet at every height, with every bun.
- Build until it falls.
- Cheese and sauce hang over the layer below, never behind it.
- 390 × 844, 1280 × 720 and 1440 × 900, English and French.
