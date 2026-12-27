Build **Masumasu**, a lunch counter seen from above where you pack your own bento. "Masumasu" is Japanese for "more and more"; "masu" is also the cell of a grid.

What the visitor sees and does:

1. **Pink table.** On the left a big round oak board that turns, twelve dishes on it. In the middle a black and red lacquer box with nine rooms on an indigo mat. On the right an order slip. "Nine rooms. You decide who moves in."
2. **The pointer is a pair of chopsticks.** They open over a dish, close when you press, and lie down below the box when you go to a button.
3. **Pick up and drop.** A dish is not one picture but a handful of pieces: the tips hold one, the others follow it like ducklings. Over the box the free rooms light up. The pieces drop one after the other, wobble and fill the room: two nigiri in a small room, five in a long one.
4. **Click instead of drag**: the chopsticks carry the dish to the room that suits it by themselves. **Omakase** fills the rest, dish by dish, and looks for missing colours first.
5. **Changing your mind**: a dish can be lifted out again, put into another room or swapped with a tenant. The board refills itself. Drag the wood, scroll or use the arrow keys to turn it, with momentum.
6. **The slip** writes down every room, the price and the total. Below, five dots: a good bento has five colours (white, black, red, yellow, green). With all five, a red stamp comes down.
7. **Full**: a soy sauce fish leaps in and lies down on the food. "Close the box": the lacquer lid lands, a paper band with your order printed on it unrolls round the box, and **your chopsticks slide under the band**. The board rolls away. "Itadakimasu."
8. **Pack another**: the parcel leaves to the right, a new box arrives, the next order number.

It must run at a steady 60 fps or more. Never fake motion with a low frame rate or CSS steps. Behind the loading screen, let every shader program paint a few dots, on the page and off it, and use every picture once: the graphics card prepares a thing the first time it is drawn, and that must not happen while a dish lands.

## 1. Stack

Plain HTML, CSS and ES modules, no build step, no libraries at all. One transparent WebGL 2 canvas covers the screen, the words are DOM on top of it.

Files: `index.html`, `css/style.css`, `js/main.js` (pointer, slip, band), `js/table.js` (everything on the table), `js/menu.js` (dishes and rooms), `js/gl.js`, `js/copy.js`, `js/sound.js`.

Everything advances from one `tick(dt)` with `dt` capped at 50 ms; springs are integrated in steps of 4.5 ms, so nothing depends on the frame rate.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/masumasu/` (link to the files or download them into the same paths). All WebP with transparency, seen exactly from above, no shadows.

| File | What it is |
|---|---|
| `assets/n_salmon1` `n_salmon2` `n_tuna1` `n_tuna2` | Single nigiri, standing upright, 430 px high. |
| `assets/maki1` … `maki6`, `gyoza1` … `gyoza4`, `mochi1` … `mochi3` | Single pieces. |
| `assets/tamago1` … `tamago4` | Omelette slices. 2 to 4 are cut where the slice before covers them, so they are always drawn under it. |
| `assets/edamame` `rice` `saba` `wakame` `karaage` `ginger1` `ginger2` | Dishes that stay whole; ginger rose and wasabi. |
| `assets/box` | The box, 1240 × 928, cut along its outline. |
| `assets/tray` | The oak board, 1500 × 1500. |
| `assets/mat` `lid` `stick` `fish` | Indigo mat with white stitches, black lid, **one** chopstick standing on its tip, soy fish you can see through. |
| `fonts/dela.woff2` | Dela Gothic One: headings, numbers, buttons, kana. |
| `fonts/maru-500.woff2` `maru-700.woff2` | Zen Maru Gothic: everything else. |

## 3. Dishes and rooms, complete

The nine rooms were measured on the photograph of the box. For every room shape each dish has an arrangement of its pieces.

```js
// Twelve dishes, nine rooms, and how each dish makes itself at home in a room of a given shape.
export const ASPECT = { edamame: 1.305, rice: 1.328, saba: 1.07, wakame: .9, karaage: 1.221, n_salmon1: .533, n_salmon2: .498, n_tuna1: .43, n_tuna2: .4, mochi1: .969, mochi2: .965, mochi3: .973, ginger1: .955, ginger2: 1.053, maki1: .96, maki2: .967, maki3: .96, maki4: .96, maki5: .97, maki6: .983, gyoza1: .584, gyoza2: .544, gyoza3: .572, gyoza4: .535, tamago1: .867, tamago2: .744, tamago3: .819, tamago4: .758 };
const row = (n, A, f) => Array.from({ length: n }, (_, i) => f(i, (i + .5) / n * A - A / 2)), Q = Math.PI / 2, fit = (A, w) => Math.max(2, Math.round(A / w));
// a piece = [picture, x, y, height, turn]. The room is 1 high and A wide, 0,0 is its middle. Later pieces lie on top.
const slices = (n, h, y, A) => { const L = [0, .709, 1.278, 1.899], w = L[n - 1] + ASPECT['tamago' + n]; return Array.from({ length: n }, (_, k) => { const i = n - 1 - k; return ['tamago' + (i + 1), (L[i] * .985 + ASPECT['tamago' + (i + 1)] / 2 - w / 2) * h, y, h, 0]; }); };
const rows = {
  salmon: (A) => { const n = fit(A, .5); return row(n, A, (i, x) => ['n_salmon' + (i % 2 + 1), x * .96, i % 2 ? .02 : -.015, .99, .07 - i % 3 * .04]); },
  tuna: (A) => { const n = fit(A, .43); return row(n, A, (i, x) => ['n_tuna' + (i % 2 + 1), x * .96 - .01, i % 2 ? -.02 : .015, 1, .06 - i % 3 * .05]); },
  maki: (A) => { const c = fit(A, .52), h = Math.min(.54, A / c * 1.04); return Array.from({ length: c * 2 }, (_, i) => ['maki' + ((i * 5 + (i >= c ? 2 : 0)) % 6 + 1), (i % c + .5) / c * A * .97 - A * .485, i < c ? -.255 : .25, h, 0]); },
  rice: (A) => A < 1.1 ? [['rice', 0, 0, .98 * A * 1.0, Q]] : A < 1.8 ? [['rice', 0, 0, Math.min(1.06, A * .77), 0]] : row(A < 2.1 ? 2 : 3, A, (i, x) => ['rice', x * .97, 0, A < 2.1 ? .8 : .8, i % 2 ? -Q : Q]),
  mochi: (A) => { const n = fit(A, .43); return row(n, A * .97, (i, x) => ['mochi' + (i % 3 + 1), x, i % 2 ? .19 : -.19, .6, i * 1.3]); },
  ginger: (A) => A < 1.1 ? [['ginger1', -.07 * A, -.10, .84, 0], ['ginger2', .29 * A, .30, .34, 0]] : A < 1.8 ? [['ginger1', -.17 * A, -.01, .98, 0], ['ginger2', .34 * A, .17, .42, 0]] : [['ginger1', -.31 * A, .0, .98, .2], ['ginger1', .09 * A, .01, .96, 2.2], ['ginger2', .40 * A, .14, .42, 0]],
  gyoza: (A) => { const n = fit(A, .48); return row(n, A, (i, x) => ['gyoza' + (i % 4 + 1), x * .97, 0, 1, .03 - i % 2 * .05]); },
  tamago: (A) => A < 1.1 ? [...slices(2, A * .67, -.245, A), ...slices(2, A * .67, .25, A)] : A < 1.8 ? slices(2, Math.min(1, A * .69), 0, A) : A < 2.2 ? slices(3, A * .475, 0, A) : slices(4, A * .377, 0, A),
  edamame: (A) => A < 1.1 ? [['edamame', 0, 0, A * .96, Q]] : A < 1.8 ? [['edamame', 0, 0, Math.min(1.1, A * .79), 0]] : [['edamame', -A * .245, 0, Math.min(1.02, A * .43), 0], ['edamame', A * .245, 0, Math.min(1.02, A * .43), Math.PI]],
  saba: (A) => A < 1.1 ? [['saba', 0, 0, A * 1.0, 0]] : A < 1.5 ? [['saba', 0, 0, 1.08, 0]] : row(A < 2.2 ? 2 : 3, A, (i, x) => ['saba', x * (A < 1.8 ? .82 : .9), 0, 1, 0]),
  karaage: (A) => A < 1.1 ? [['karaage', 0, 0, A * .96, -Q]] : A < 1.8 ? [['karaage', 0, 0, Math.min(1.12, A * .84), 0]] : [['karaage', A * .24, .01, Math.min(1, A * .44), Math.PI], ['karaage', -A * .245, 0, Math.min(1, A * .44), 0]],
  wakame: (A) => A < 1.1 ? [['wakame', 0, 0, 1.03, 0]] : A < 1.4 ? [['wakame', 0, 0, 1.18, .4]] : row(A < 2.2 ? 2 : 3, A, (i, x) => ['wakame', x * (A < 1.8 ? .84 : .93), 0, 1.04, i * 2.1]),
};
export const layout = (id, A) => rows[id](A);
// colour: white, black, red, yellow, green. A good bento has all five.
export const COLOURS = ['white', 'black', 'red', 'yellow', 'green'];
export const DISHES = [['salmon', 2, 4.6], ['edamame', 4, 2.4], ['tamago', 3, 2.8], ['maki', 1, 4.2], ['ginger', 2, 1.2], ['gyoza', 3, 3.6], ['rice', 0, 1.8], ['wakame', 4, 2.6], ['tuna', 2, 4.9], ['karaage', 3, 3.8], ['mochi', 0, 3.2], ['saba', 1, 4.4]].map(([id, colour, price]) => ({ id, colour, price }));
export const CELLS = [[50, 50, 560, 312], [582, 68, 793, 312], [810, 68, 1103, 312], [50, 332, 348, 555], [367, 332, 728, 555], [747, 332, 1102, 555], [50, 577, 613, 815], [634, 577, 856, 815], [875, 577, 1108, 815]].map(([a, b, c, d]) => ({ x: ((a + c) / 2 - 13) / 1130 - .5, y: ((b + d) / 2 - 11) / 846 - .5, w: (c - a) / 1130, h: (d - b) / 846, A: (c - a) / (d - b) }));
export const RATIO = 1130 / 846;
```

## 4. The drawing layer

A tiny WebGL layer: one 14 × 14 grid mesh, `program(fs)`, `draw(program, uniforms)` with textures bound by name, `texture(image)` premultiplied with mipmaps, `over()` = `blendFunc(ONE, ONE_MINUS_SRC_ALPHA)`. Every sprite goes through this vertex shader:

```glsl
layout(location=0) in vec2 a;
uniform vec2 uRes, uB; uniform vec4 uR, uD, uUV; out vec2 v, l;
void main(){
  // uR = middle and size (px), uD = turn, stretch x, stretch y, uB = how far the ends trail behind (px)
  v = mix(uUV.xy, uUV.zw, a); l = a; vec2 q = a - .5, p = q * uR.zw * uD.yz; float c = cos(uD.x), s = sin(uD.x);
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + uB * dot(q, q) * 3.; q = (uR.xy + p) / uRes * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0, 1);
}
```

Shadows are the sprite itself, read from a small mipmap level, in dark plum (`.33, .02, .15`), never black: the table is pink. The higher a piece, the further away, larger, softer and paler its shadow.

## 5. The table, complete

```js
// The table from above: a turning board with twelve dishes, a lacquer box with nine rooms, a pair of chopsticks.
// Every dish is a handful of pieces. One is held, the others follow it like ducklings.
import { createGL } from './gl.js';
import { ASPECT, CELLS, DISHES, RATIO, layout } from './menu.js';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, near = (a, r) => { let d = (a - r) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const PLUM = [.33, .02, .15];
const FS = {
  plain: 'uniform sampler2D uT; uniform float uA, uL; void main(){ vec4 c = texture(uT, v); o = vec4(c.rgb * uL, c.a) * uA; }',
  shadow: 'uniform sampler2D uT; uniform float uA, uL; uniform vec3 uC; void main(){ float a = 0.; for (int i = 0; i < 4; i++) a += textureLod(uT, v + (vec2(i & 1, i >> 1) - .5) * .07, uL).a; vec2 e = smoothstep(vec2(-.24), vec2(.0), v) * smoothstep(vec2(1.24), vec2(1.), v); a *= .25 * uA * e.x * e.y; o = vec4(uC * a, a); }',
  rect: 'uniform vec2 uP; uniform float uR1, uBl, uA, uK; uniform vec3 uC; void main(){ vec2 p = (l - .5) * uP, q = abs(p) - uP * .5 + uBl * 2. + uR1; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uR1, a = uK < .5 ? 1. - smoothstep(-uBl, uBl, d) : (1. - smoothstep(-1., 1., d)) * mix(.55, 1., smoothstep(-26., 0., d)); a *= uA; o = vec4(uC * a, a); }',
  wood: 'uniform sampler2D uT; uniform float uA; uniform vec2 uLt; void main(){ vec4 c = texture(uT, v); vec2 n = l * 2. - 1.; c.rgb *= 1.02 + .13 * dot(n, uLt); o = c * uA; }',
  walls: 'uniform vec2 uP; uniform float uA; void main(){ vec2 p = l * uP; float a = .55 * exp(-p.x / 7.) + .5 * exp(-p.y / 8.) + .16 * exp(-(uP.x - p.x) / 6.); a = min(a, .7) * uA; o = vec4(.12 * a, 0., .01 * a, a); }',
  lid: 'uniform sampler2D uT; uniform float uA; uniform vec2 uM; void main(){ vec4 c = texture(uT, v); float s = exp(-pow((l.x * .9 + l.y * .45 - .5 - uM.x * .35) * 5.5, 2.)) * .10 + exp(-pow((l.x * .9 + l.y * .45 - .86 - uM.x * .35) * 16., 2.)) * .05; o = vec4(c.rgb + s * vec3(1., .93, .95) * c.a, c.a) * uA; }',
  band: 'uniform sampler2D uT; uniform float uA, uK; void main(){ float y = l.y; if (y > uK) discard; vec4 c = texture(uT, v); float e = (uK - y); c.rgb *= 1. - .55 * exp(-e * 26.) * step(uK, .999); c.rgb += .5 * exp(-pow((e - .055) * 40., 2.)) * step(uK, .999) * c.a; float x = l.x; c.rgb *= .93 + .07 * smoothstep(0., .05, x) * smoothstep(1., .95, x); c.rgb *= mix(.62, 1., smoothstep(0., .022, y) * smoothstep(1., .978, y)); o = c * uA; }',
};
export const SPRITES = Object.keys(ASPECT);
const spring = (o, p, v, to, k, c, h) => { o[v] += ((to - o[p]) * k - o[v] * c) * h; o[p] += o[v] * h; };

export class Table {
  constructor(canvas, on) {
    this.on = on; const g = this.g = createGL(canvas); if (!g) return; this.canvas = canvas; this.gl = g.gl; this.P = {}; for (const k in FS) this.P[k] = g.program(FS[k]); this.T = {}; this.t = 0;
    this.tray = { a: 0, w: 0, x: 0, y: 0, R: 1, away: 0 }; this.room = CELLS.map(() => null); this.G = []; this.sticks = { x: 0, y: 0, vx: 0, vy: 0, g: 30, vg: 0, z: 0, vz: 0, lag: 0, vl: 0, rest: 1, vrest: 0, mode: 'rest' }; this.ptr = { x: 0, y: 0, on: false }; this.jobs = []; this.job = null; this.held = null; this.over = -1; this.hoverT = -1; this.box = { x: 0, y: 0, w: 1, h: 1, s: 1, r: 0, vs: 0, dx: 0, dy: 0 }; this.end = null; this.fish = null; this.glow = 0; this.shake = 0;
    DISHES.forEach((_, i) => this.serve(i, .02 * i));
  }
  async load(step) { const names = [...SPRITES, 'box', 'tray', 'mat', 'lid', 'stick', 'fish']; let n = 0; await Promise.all(names.map(async (k) => { const im = new Image(); im.src = `assets/${k}.webp`; await im.decode().catch(() => {}); this.T[k] = this.g.texture(im.naturalWidth ? im : Object.assign(document.createElement('canvas'), { width: 1, height: 1 })); if (im.naturalWidth) ASPECT[k] = im.naturalWidth / im.naturalHeight; step(++n / names.length); })); }
  setBand(c) { if (this.T.band) this.gl.deleteTexture(this.T.band); this.T.band = this.g.texture(c); }
  size(W, H, dpr) {
    this.W = W; this.H = H; this.dpr = dpr; this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr); const tall = this.tall = W / H < .86, u = this.u = tall ? Math.min(W / 390, H / 844) : Math.min(W / 1440, H / 900), T = this.tray, B = this.box, S = this.sticks;
    if (tall) { B.w = Math.min(W - 36, 560 * u); B.X = W / 2; B.Y = 150 * u + B.w / RATIO / 2; T.R = 300 * u; T.X = W / 2; T.Y = H - 268 * u + T.R; T.r = T.R * .695; T.S = 72 * u; S.X = -380 * u; S.Y = B.Y; } else { B.w = 590 * u; B.X = W * .5 + 122 * u; B.Y = H * .5 + 14 * u; T.R = 620 * u; T.X = B.X - B.w / 2 - 62 * u - T.R; T.Y = H * .5 + 20 * u; T.r = T.R * .665; T.S = 128 * u; S.X = B.X - B.w * .47; S.Y = B.Y + B.w / RATIO / 2 + 47 * u; }
    B.h = B.w / RATIO; S.L = (tall ? 330 : 560) * u; if (this.first === undefined) { this.first = 1; Object.assign(S, { x: S.X, y: S.Y }); this.tray.x = T.X - (tall ? 0 : 700 * u); this.tray.y = T.Y + (tall ? 500 * u : 0); B.x = B.X; B.y = B.Y; for (const g of this.G) this.snap(g); }
  }
  slot(i) { const T = this.tray, a = T.a + i / DISHES.length * TAU; return { x: T.x + Math.cos(a) * T.r, y: T.y + Math.sin(a) * T.r, a: this.tall ? a + Math.PI / 2 : a }; }
  cell(i) { const B = this.box, c = CELLS[i], C = Math.cos(B.r), S = Math.sin(B.r), x = c.x * B.w * B.s, y = c.y * B.h * B.s; return { x: B.x + B.dx + C * x - S * y, y: B.y + B.dy + S * x + C * y, w: c.w * B.w * B.s, h: c.h * B.h * B.s, A: c.A, a: B.r }; }
  piece(o, at) { return { n: o[0], o, x: at.x, y: at.y, vx: 0, vy: 0, r: o[4], vr: 0, h: at.h || 0, vh: 0, z: at.z || 0, vz: 0, q: 0, vq: 0, p: 0, vp: 0, wait: 0, k: 1, down: true }; }
  serve(i, wait = 0) { const g = { d: i, st: 'tray', cell: -1, t: -wait, P: layout(DISHES[i].id, 1.25).map((o) => this.piece(o, { x: 0, y: 0 })), grow: 0, vg: 0 }; this.rank(g); this.G.push(g); if (this.W) this.snap(g); return g; }
  rank(g) { let b = 0, m = 9; g.P.forEach((p, i) => { const d = Math.hypot(p.o[1], p.o[2]); if (d < m) { m = d; b = i; } }); const o = g.P[b].o; g.lead = b; g.P.map((p, i) => [i, Math.hypot(p.o[1] - o[1], p.o[2] - o[2])]).sort((a, c) => a[1] - c[1]).forEach(([i], n) => { g.P[i].k = n; }); }
  snap(g) { g.P.forEach((p) => { const t = this.aim(g, p); p.x = t.x; p.y = t.y; p.r = t.r; p.h = 0; }); }
  aim(g, p) { // where this piece wants to be
    const o = p.o, put = (c, a, S, ox = 0, oy = 0) => { const C = Math.cos(a), N = Math.sin(a), x = (o[1] - ox) * S, y = (o[2] - oy) * S; return { x: c.x + C * x - N * y, y: c.y + N * x + C * y, r: a + o[4], h: o[3] * S }; };
    if (g.st === 'tray' || g.st === 'back') { const s = this.slot(g.d); return put(s, s.a, this.tray.S * (g.st === 'tray' ? g.grow : 1)); }
    if (g.st === 'box') { const c = this.cell(g.cell); return put(c, c.a, c.h); }
    const l = g.P[g.lead].o; return put(this.sticks, this.sticks.lag, this.box.h * .265, l[1], l[2]);
  }
  refit(g, A) { // another room, another arrangement: keep the pieces that fit, add or drop the rest
    const old = [...g.P], L = g.P[g.lead]; g.P = layout(DISHES[g.d].id, A).map((o) => { const i = old.findIndex((p) => p.n === o[0]); if (i >= 0) { const p = old.splice(i, 1)[0]; p.o = o; return p; } return this.piece(o, { x: L.x, y: L.y, z: L.z }); }); g.lost = [...(g.lost || []), ...old]; this.rank(g);
  }
  // ---- hands
  hit(x, y) { // what is under the tips
    if (this.end) return null; const n = this.room.findIndex((g, i) => { if (!g) return false; const c = this.cell(i); return Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2; }); if (n >= 0) return { g: this.room[n], cell: n };
    let b = null, m = this.tray.S * .74; for (const g of this.G) if (g.st === 'tray' && g.grow > .6) { const s = this.slot(g.d), d = Math.hypot(x - s.x, y - s.y); if (d < m) { m = d; b = g; } } if (b) return { g: b, cell: -1 }; const T = this.tray; return Math.hypot(x - T.x, y - T.y) < T.R ? { wood: true } : null;
  }
  roomAt(x, y, slack = 26) { let b = -1, m = 1e9; CELLS.forEach((_, i) => { const c = this.cell(i), dx = Math.max(0, Math.abs(x - c.x) - c.w / 2), dy = Math.max(0, Math.abs(y - c.y) - c.h / 2), d = Math.hypot(dx, dy); if (d < m) { m = d; b = i; } }); return m < slack * this.u ? b : -1; }
  free(id) { // the room this dish likes best
    const want = { tamago: 2.1, gyoza: 1.9, maki: 1.5, salmon: 1.5, rice: 1.4, edamame: 1.35, karaage: 1.3, tuna: 1.3, mochi: 1, saba: 1.1, wakame: .95, ginger: .95 }[id]; let b = -1, m = 1e9; this.room.forEach((g, i) => { if (g || this.jobs.some((j) => j.cell === i) || (this.job && this.job.cell === i)) return; const d = Math.abs(Math.log(CELLS[i].A / want)); if (d < m) { m = d; b = i; } }); return b;
  }
  grab(g) { if (g.st === 'tray') { this.serve(g.d, .5); this.G.splice(this.G.indexOf(g), 1); this.G.push(g); } if (g.st === 'box') { this.room[g.cell] = null; this.refit(g, 1.25); this.on.change(); } g.st = 'held'; g.from = g.cell; g.cell = -1; g.t = 0; g.P.forEach((p) => { p.down = false; p.wait = p.k * .035; }); this.held = g; this.sticks.vz += 2; this.on.sound('pick', g.d); }
  put(g, i) { // into a room; whoever lives there moves out
    const was = this.room[i]; if (was && was !== g) this.back(was); this.room[i] = g; this.refit(g, CELLS[i].A); g.st = 'box'; g.cell = i; g.t = 0; g.P.forEach((p) => { p.down = false; p.wait = .02 + p.k * .05; }); if (this.held === g) this.held = null; this.G.splice(this.G.indexOf(g), 1); this.G.push(g); this.on.change(); this.on.sound('let', g.d); }
  back(g) { if (g.st === 'box') { this.room[g.cell] = null; this.refit(g, 1.25); this.on.change(); } g.st = 'back'; g.cell = -1; g.t = 0; g.P.forEach((p) => { p.down = false; p.wait = p.k * .03; }); if (this.held === g) this.held = null; }
  send(d, cell) { this.jobs.push({ d, cell }); }
  get busy() { return !!(this.job || this.jobs.length); }
  // ---- the clock
  tick(dt) {
    this.t += dt; const T = this.tray, B = this.box, S = this.sticks, u = this.u, E = this.end; const px = T.x, py = T.y, pa = T.a, k = 1 - Math.exp(-dt * 5.2);
    const gone = E ? smooth(1.9, 2.8, E.t) * (1 - smooth(0, .8, E.u)) : 0, tx = T.X - (this.tall ? 0 : 760 * u) * gone, ty = T.Y + (this.tall ? 460 * u : 0) * gone; T.x += (tx - T.x) * k; T.y += (ty - T.y) * k; if (!T.drag) { T.w += ((this.idleSpin && !this.held && !this.busy ? .045 : 0) - T.w) * (1 - Math.exp(-dt * (Math.abs(T.w) > .3 ? 1.7 : 2.6))); if (T.to !== undefined) { const d = near(T.to, T.a); T.w = d * 5.5; if (Math.abs(d) < .004) { T.to = undefined; T.w = 0; } } T.a += T.w * dt; }
    const da = T.a - pa, C = Math.cos(da), N = Math.sin(da);
    if (E) this.finish(dt); else { B.x += (B.X - B.x) * k; B.y += (B.Y - B.y) * k; B.r *= 1 - k; } B.vs += ((1 + (B.up || 0) - B.s) * 420 - B.vs * 17) * dt; B.s += B.vs * dt;
    this.hand(dt);
    const n = Math.max(1, Math.ceil(dt / .0045)), h = dt / n;
    for (const g of this.G) {
      g.t += dt; if (g.st === 'tray') { for (const p of g.P) { const x = p.x - px, y = p.y - py; p.x = T.x + C * x - N * y; p.y = T.y + N * x + C * y; p.r += da; } if (g.t > 0) for (let i = 0; i < n; i++) spring(g, 'grow', 'vg', 1, 190, 17, h); }
      for (let i = 0; i < n; i++) for (const p of g.P) this.step(g, p, h); if (g.lost) { for (const p of g.lost) { p.h *= Math.exp(-dt * 14); p.x += p.vx * dt; p.y += p.vy * dt; } g.lost = g.lost.filter((p) => p.h > 2); }
    }
    this.G = this.G.filter((g) => !(g.st === 'back' && g.t > .25 && g.P.every((p) => p.h < 3)));
    const F = this.fish; if (F) { F.t += dt; const e = clamp((F.t) / .62), c = { x: B.x + B.w * B.s * .115, y: B.y + B.h * B.s * .175 }; const s = F.in ? e : 1 - e, q = s; F.x = mix(F.x0, c.x, q); F.y = mix(F.y0, c.y, q) - Math.sin(Math.PI * q) * 150 * u; F.r = mix(-2.6, -.28, q); F.z = Math.sin(Math.PI * q); F.q += ((0 - F.q) * 400 - (F.vq || 0) * 11) * 0; if (F.in && e >= 1 && !F.lit) { F.lit = 1; F.land = this.t; B.vs -= .5; this.on.sound('fish'); } if (!F.in && e >= 1) this.fish = null; }
    this.glow += ((this.held ? 1 : 0) - this.glow) * (1 - Math.exp(-dt * 9)); this.shake *= Math.exp(-dt * 11);
  }
  step(g, p, h) {
    const a = this.aim(g, p); let to = a; if (p.wait > 0) { p.wait -= h; if (g.st === 'box') to = { x: p.x + (a.x - p.x) * .6, y: p.y + (a.y - p.y) * .6, r: a.r, h: p.h || a.h }; }
    const held = g.st === 'held', far = g.st === 'back', soft = held ? 1 / (1 + p.k * .55) : 1, K = held ? (p.k ? 640 * soft : 3200) : far ? 130 : g.st === 'box' ? 300 : 420, D = held ? (p.k ? 33 * Math.sqrt(soft) : 96) : far ? 19 : g.st === 'box' ? 27 : 32;
    spring(p, 'x', 'vx', to.x, K, D, h); spring(p, 'y', 'vy', to.y, K, D, h); p.vr += (near(to.r, p.r) * 210 - p.vr * 20) * h; p.r += p.vr * h; let H = to.h; if (far && Math.hypot(a.x - p.x, a.y - p.y) < 46 * this.u) H = 0; spring(p, 'h', 'vh', H, 260, 26, h); if (p.h < 0) p.h = 0;
    if (held || (p.wait > 0 && g.st !== 'tray') || (far && Math.hypot(a.x - p.x, a.y - p.y) > 150 * this.u)) { spring(p, 'z', 'vz', 1, 150, 17, h); } else if (!p.down) { p.vz -= 30 * h; p.z += p.vz * h; if (p.z <= 0) { p.z = 0; if (p.vz < -1.6) { p.vq += clamp(-p.vz * 1.5, 0, 9); p.vp += p.vz * (p.k % 2 ? .9 : -.9); if (g.st === 'box') { if (p.k === 0) { this.box.vs -= .32; this.on.sound('land', g.d); } else this.on.sound('tap', g.d); } p.vz *= -.22; } else { p.vz = 0; p.down = true; } } }
    spring(p, 'q', 'vq', 0, 620, 15, h); spring(p, 'p', 'vp', 0, 480, 11, h);
  }
  hand(dt) { // the chopsticks: resting, in your hand, or working by themselves
    const S = this.sticks, u = this.u, E = this.end; let tx = S.X, ty = S.Y, gap = 13 * u, z = 0, rest = 1, K = 210, D = 26;
    if (!this.job && this.jobs.length && !this.held && !E) { const j = this.job = this.jobs.shift(); j.p = 0; j.t = 0; j.x0 = S.x; j.y0 = S.y; const s = this.slot(j.d); j.T = clamp(Math.hypot(s.x - S.x, s.y - S.y) / (1900 * u), .24, .46); }
    const J = this.job; if (J) {
      J.t += dt; rest = 0; z = .55; const go = (x1, y1, T) => { const e = smooth(0, 1, J.t / T), dx = x1 - J.x0, dy = y1 - J.y0, b = Math.sin(Math.PI * e) * .16; S.vx = 0; S.vy = 0; const nx = J.x0 + dx * e + dy * b, ny = J.y0 + dy * e - dx * b; S.vx = (nx - S.x) / Math.max(dt, .001); S.vy = (ny - S.y) / Math.max(dt, .001); S.x = nx; S.y = ny; };
      if (J.p === 0) { const s = J.g ? J.g.P[J.g.lead] : this.slot(J.d); go(s.x, s.y, J.T); gap = 70 * u; if (J.t >= J.T) { J.p = 1; J.t = 0; } } else if (J.p === 1) { gap = 20 * u; z = 0; S.vx = S.vy = 0; if (J.t > .07) { const g = J.g || this.G.find((q) => q.st === 'tray' && q.d === J.d && q.grow > .4); if (g) { this.grab(g); J.p = 2; J.t = 0; J.x0 = S.x; J.y0 = S.y; const c = this.cell(J.cell); J.T = clamp(Math.hypot(c.x - S.x, c.y - S.y) / (1700 * u), .3, .5); } else if (J.t > 1) this.job = null; } } else if (J.p === 2) { const c = this.cell(J.cell); go(c.x, c.y, J.T); gap = this.grip(); z = 1; if (J.t >= J.T) { if (this.held) this.put(this.held, J.cell); J.p = 3; J.t = 0; } } else { gap = 60 * u; S.vx = S.vy = 0; if (J.t > .10) { this.job = null; if (J.last) this.on.settled?.(); } }
      S.mode = 'auto';
    } else {
      if (E) { rest = 1; const q = this.packed(E); tx = q.x; ty = q.y; gap = q.gap; z = q.z; K = 150; D = 23; } else if (this.held || (this.ptr.on && !this.ptr.ui)) { tx = this.ptr.x; ty = this.ptr.y; rest = 0; z = this.held ? 1 : .5; gap = this.held ? this.grip() : this.ptr.down ? 4 * u : this.hoverT >= 0 ? 62 * u : 34 * u; K = 1500; D = 70; }
      S.mode = rest ? 'rest' : 'hand'; const n = Math.max(1, Math.ceil(dt / .004)); for (let i = 0; i < n; i++) { spring(S, 'x', 'vx', tx, K, D, dt / n); spring(S, 'y', 'vy', ty, K, D, dt / n); }
    }
    const n = Math.max(1, Math.ceil(dt / .005)); for (let i = 0; i < n; i++) { const h = dt / n; spring(S, 'g', 'vg', gap, 900, 42, h); spring(S, 'z', 'vz', z, 260, 24, h); spring(S, 'rest', 'vrest', rest, 90, 18, h); spring(S, 'lag', 'vl', rest ? 0 : clamp(-S.vx / (2600 * u), -.32, .32), 120, 13, h); }
  }
  grip() { const p = this.held && this.held.P[this.held.lead]; return p ? p.h * Math.min(1.1, ASPECT[p.n]) * .86 : 20 * this.u; }
  // ---- the end: lid, paper band, chopsticks under the band
  close() { this.end = { t: 0, u: 0, done: false }; }
  reopen() { if (this.end) this.end.out = true; }
  finish(dt) {
    const E = this.end, B = this.box, u = this.u; E.t += dt; if (E.out) E.u += dt; const hit = (at, f) => { if (E.t >= at && !(E.did ||= {})[at]) { E.did[at] = 1; f(); } }; hit(.62, () => { B.vs -= 1.1; this.shake = 1; this.on.sound('lid'); }); hit(.95, () => this.on.sound('band')); hit(2.02, () => this.on.sound('sticks')); hit(2.5, () => { E.done = true; this.on.done(); });
    const g = smooth(1.9, 2.9, E.t); B.up = .08 * g * (this.tall ? .0 : 1); const k = 1 - Math.exp(-dt * 5); if (!E.out) { B.x += (mix(B.X, this.tall ? B.X : B.X + 132 * u, g) - B.x) * k; B.y += (mix(B.Y, this.tall ? B.Y + 26 * u : this.H * .5, g) - B.y) * k; B.r = -.035 * g; } else { const e = E.u; if (e < .62) { B.x += (e * e * 9000 * u) * dt; B.r += dt * .22; } else if (!E.sw) { E.sw = 1; this.room = CELLS.map(() => null); this.G = this.G.filter((q) => q.st !== 'box'); this.fish = null; B.x = B.X; B.y = -B.h * .8; B.r = .10; B.up = 0; E.lidOff = true; this.on.fresh(); } else { B.y += (B.Y - B.y) * (1 - Math.exp(-dt * 7)); B.x += (B.X - B.x) * k; B.r *= Math.exp(-dt * 6); if (e > 1.5) this.end = null; } }
  }
  packed(E) { const B = this.box, S = this.sticks, u = this.u; if (E.out && E.u < .62) return { x: B.x - S.L * .5 * 1, y: B.y, gap: 15 * u, z: 0 }; if (E.out) return { x: S.X, y: S.Y, gap: 13 * u, z: 0 }; if (E.t < 1.45) return { x: S.X, y: S.Y + (this.tall ? 0 : 60 * u), gap: 13 * u, z: 0 }; const s = smooth(1.45, 2.0, E.t); return { x: mix(this.tall ? this.W + 40 * u : B.x + B.w * .62, B.x - S.L * .5, s), y: B.y, gap: 15 * u, z: 1 - s }; }
  // ---- picture
  sprite(n, x, y, w, h, r, sx, sy, a = 1, uL = 1, bend) { this.g.draw(this.P.plain, { uRes: [this.W, this.H], uT: this.T[n], uR: [x, y, w, h], uD: [r, sx, sy, 0], uUV: [0, 0, 1, 1], uB: bend || [0, 0], uA: a, uL }); }
  shade(n, x, y, w, h, r, a, lod, m = .24) { this.g.draw(this.P.shadow, { uRes: [this.W, this.H], uT: this.T[n], uR: [x, y, w * (1 + 2 * m), h * (1 + 2 * m)], uD: [r, 1, 1, 0], uUV: [-m, -m, 1 + m, 1 + m], uB: [0, 0], uA: a, uL: lod, uC: PLUM }); }
  rect(x, y, w, h, r, rad, bl, a, C, K = 0) { const W = w + bl * 4, H = h + bl * 4; this.g.draw(this.P.rect, { uRes: [this.W, this.H], uR: [x, y, W, H], uD: [r, 1, 1, 0], uUV: [0, 0, 1, 1], uB: [0, 0], uP: [W, H], uR1: rad, uBl: bl, uA: a, uC: C, uK: K }); }
  food(g, low) { const u = this.u, L = g.lost ? [...g.lost, ...g.P] : g.P; for (const p of L) { const w = p.h * ASPECT[p.n], z = p.z; if (p.h < 2) continue; const lod = clamp(2.4 + z * 1.5 + Math.log2(430 / Math.max(40, p.h * this.dpr)) * -.6, 1, 6); this.shade(p.n, p.x + (3 + z * 20) * u, p.y + (5 + z * 34) * u, w * (1 + z * .06), p.h * (1 + z * .06), p.r, (low ? .62 : .46) * mix(1, .72, z), lod); }
    for (const p of L) { if (p.h < 2) continue; const w = p.h * ASPECT[p.n], s = 1 + p.z * .13 + p.q * .05, b = g.st === 'held' || g.st === 'back' ? [clamp(-p.vx * .010, -16, 16) * u, clamp(-p.vy * .010, -16, 16) * u] : [0, 0]; this.sprite(p.n, p.x, p.y - p.z * 5 * u, w, p.h, p.r, s + p.p * .035, s - p.p * .035, 1, 1, b); } }
  stick(tx, ty, dir, z) { const L = this.sticks.L, w = L * ASPECT.stick, cx = tx + Math.cos(dir) * L / 2, cy = ty + Math.sin(dir) * L / 2, r = Math.atan2(Math.cos(dir), -Math.sin(dir)); return { cx, cy, w, L, r, z }; }
  chop(front) { // two sticks: tips a gap apart, ends almost together
    const S = this.sticks, u = this.u, f = clamp(S.rest), dir = mix(.84, 0, f) + S.lag * .4, nx = -Math.sin(dir), ny = Math.cos(dir), e = mix(34, 15, f) * u, A = []; for (const s of [-1, 1]) { const x = S.x + nx * S.g / 2 * s, y = S.y + ny * S.g / 2 * s, X = S.x + Math.cos(dir) * S.L + nx * e / 2 * s, Y = S.y + Math.sin(dir) * S.L + ny * e / 2 * s; A.push(this.stick(x, y, Math.atan2(Y - y, X - x), S.z)); }
    for (const q of A) this.shade('stick', q.cx + (4 + q.z * 20) * u, q.cy + (6 + q.z * 34) * u, q.w * 1.3, q.L, q.r, .5 * mix(1, .6, q.z), 1 + q.z * 1.6, .1); for (const q of A) this.sprite('stick', q.cx, q.cy, q.w, q.L, q.r, 1, 1);
  }
  draw() {
    const gl = this.gl, g = this.g, W = this.W, H = this.H, u = this.u, B = this.box, T = this.tray, E = this.end; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); g.over(); B.dx = this.shake * Math.sin(this.t * 70) * 2.4 * u; B.dy = this.shake * Math.cos(this.t * 83) * 2.4 * u;
    const bw = B.w * B.s, bh = B.h * B.s, bx = B.x + B.dx, by = B.y + B.dy, rad = bw * .088, mx = B.X + (this.tall || !E || E.lidOff ? 0 : 1) * (this.slide = E && !E.lidOff ? 132 * u * smooth(1.9, 2.9, E.t) * (1 - smooth(0, .6, E.u)) : 0), mw = B.w * (this.tall ? 1.16 : 1.30), mh = mw / (ASPECT.mat || 1.5);
    this.rect(mx + 3 * u, B.Y + 6 * u, mw, mh, -.02, 6, 7 * u, .34, PLUM); this.sprite('mat', mx, B.Y, mw, mh, -.02, 1, 1);
    this.rect(bx + 12 * u, by + 20 * u, bw, bh, B.r, rad, 20 * u, .62, [.02, .01, .06]); this.rect(bx + 3 * u, by + 5 * u, bw, bh, B.r, rad, 5 * u, .55, [.02, .01, .06]);
    const shut = E && E.t > .64 && !E.lidOff; if (!shut) { this.sprite('box', bx, by, bw, bh, B.r, 1, 1);
      if (this.glow > .01) CELLS.forEach((_, i) => { const c = this.cell(i), on = this.over === i, a = this.glow * (this.room[i] ? (on ? .30 : 0) : on ? .62 : .16 + .05 * Math.sin(this.t * 4 + i)); if (a > .004) this.rect(c.x, c.y, c.w - 4 * u, c.h - 4 * u, c.a, 14 * u, .01, a, [1, .80, .74], 1); });
      for (const q of this.G) if (q.st === 'box') this.food(q, true); this.room.forEach((q, i) => { if (!q) return; const c = this.cell(i), a = clamp(q.t * 3); g.draw(this.P.walls, { uRes: [W, H], uR: [c.x, c.y, c.w, c.h], uD: [c.a, 1, 1, 0], uUV: [0, 0, 1, 1], uB: [0, 0], uP: [c.w / u, c.h / u], uA: a * .8 }); }); this.drawFish(); }
    if (T.x + T.R > -60 * u && T.y - T.R < H + 60 * u) { this.rect(T.x + 10 * u, T.y + 18 * u, T.R * 2, T.R * 2, 0, T.R, 22 * u, .5, PLUM); this.rect(T.x + 2 * u, T.y + 4 * u, T.R * 2, T.R * 2, 0, T.R, 5 * u, .45, PLUM); const c = Math.cos(-T.a), s = Math.sin(-T.a), lx = -.62, ly = -.78; g.draw(this.P.wood, { uRes: [W, H], uT: this.T.tray, uR: [T.x, T.y, T.R * 2, T.R * 2], uD: [T.a, 1, 1, 0], uUV: [0, 0, 1, 1], uB: [0, 0], uA: 1, uLt: [c * lx - s * ly, s * lx + c * ly] }); for (const q of this.G) if (q.st === 'tray') this.food(q); }
    const S = this.sticks; if (!E && S.rest > .5) this.chop(); for (const q of this.G) if (q.st === 'back' || q.st === 'held') this.food(q);
    if (E && !E.lidOff) this.wrap(E, bx, by, bw, bh, rad); if (E && E.lidOff) this.chop(); if (!E && S.rest <= .5) this.chop();
  }
  drawFish() { const F = this.fish; if (!F || !this.T.fish) return; const u = this.u, h = 72 * u * (this.tall ? .74 : 1), w = h * (ASPECT.fish || 2), k = F.lit ? Math.exp(-(this.t - F.land) * 7) * Math.sin((this.t - F.land) * 34) * .12 : 0; this.shade('fish', F.x + (4 + F.z * 20) * u, F.y + (6 + F.z * 34) * u, w, h, F.r, .6, 2 + F.z * 2); this.sprite('fish', F.x, F.y, w * (1 + F.z * .3), h * (1 + F.z * .3), F.r, 1 + k, 1 - k); }
  wrap(E, bx, by, bw, bh, rad) {
    const u = this.u, g = this.g, B = this.box, f = clamp(E.t / .62), z = 1 - f * f, a = clamp(E.t * 7); if (z > 0) { this.rect(bx + (12 + 60 * z) * u, by + (20 + 90 * z) * u, bw, bh, B.r, rad, (8 + 40 * z) * u, .5 * a * (1 - z * .55), [.05, .0, .05]); } const lx = bx + z * 60 * u, ly = by - z * this.H * .62, s = 1 + z * .34, r = B.r + z * .22; g.draw(this.P.lid, { uRes: [this.W, this.H], uT: this.T.lid, uR: [lx, ly, bw * s * 1.012, bh * s * 1.012], uD: [r, 1, 1, 0], uUV: [0, 0, 1, 1], uB: [0, 0], uA: 1, uM: [this.ptr.on ? this.ptr.x / this.W * 2 - 1 : Math.sin(this.t * .5) * .4, 0] });
    if (E.t < .95) { if (E.t < .7) this.chop(); return; } const k = smooth(.95, 1.42, E.t), C = Math.cos(B.r), N = Math.sin(B.r), w = bw * .30, h = bh * 1.016, X = bx - C * bw * .0, Y = by, S = this.sticks; if (E.t > 1.44) this.chop(); else if (E.t < 1.4) this.chop();
    if (k > 0 && this.T.band) { this.rect(X + 5 * u, Y + 6 * u, w, h * k, B.r, 2, 7 * u, .55 * k, [0, 0, 0]); g.draw(this.P.band, { uRes: [this.W, this.H], uT: this.T.band, uR: [X, Y, w, h], uD: [B.r, 1, 1, 0], uUV: [0, 0, 1, 1], uB: [0, 0], uA: 1, uK: k >= .999 ? 1.1 : k }); }
  }
}
```

## 6. Pointer

```js
function hands() {
  const cv = $('#view'), set = (e) => { const t = e.pointerType === 'touch'; T.ptr.x = e.clientX; T.ptr.y = e.clientY - (t && T.held ? 58 * T.u : 0); T.ptr.on = !t || e.buttons > 0; T.ptr.ui = !t && e.target !== cv && !T.held; idle = 0; }; let down = null;
  addEventListener('pointermove', (e) => { set(e); const t = T.tray; if (t.drag) { const a = Math.atan2(e.clientY - t.y, e.clientX - t.x), d = Math.atan2(Math.sin(a - t.drag.a), Math.cos(a - t.drag.a)), now = e.timeStamp; t.a += d; t.w = t.w * .6 + .4 * clamp(d / Math.max(.004, (now - t.drag.t) / 1000), -9, 9); t.drag.a = a; t.drag.t = now; } }, { passive: true });
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  cv.addEventListener('pointerdown', (e) => { if (T.busy || T.end) return; set(e); T.ptr.down = true; const h = T.hit(e.clientX, e.clientY); down = { x: e.clientX, y: e.clientY, t: performance.now(), tick: T.t, h }; cv.setPointerCapture(e.pointerId); if (h && h.g) { down.cell = h.cell; T.tray.to = undefined; T.tray.w = 0; T.grab(h.g); set(e); } else if (h && h.wood) { const t = T.tray; t.to = undefined; t.drag = { a: Math.atan2(e.clientY - t.y, e.clientX - t.x), t: e.timeStamp }; } });
  const up = (e) => { if (!down) return; set(e); T.ptr.down = false; const t = T.tray; if (t.drag) { if (e.timeStamp - t.drag.t > 90) t.w = 0; t.drag = null; } const g = T.held; if (g) { const quick = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 9 && T.t - down.tick < .32; if (quick) { if (down.cell >= 0) { T.back(g); if (sound.on) play.let(); } else { const i = T.free(DISHES[g.d].id); if (i < 0) { T.back(g); say(C().swap, 2.4); if (sound.on) play.no(); } else { T.job = { g, cell: i, p: 2, t: 0, x0: T.sticks.x, y0: T.sticks.y, T: .42 }; } } } else { const i = T.roomAt(T.ptr.x, T.ptr.y, 40); if (i >= 0) T.put(g, i); else { T.back(g); } } } down = null; if (e.pointerType === 'touch') T.ptr.on = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); document.addEventListener('pointerleave', () => { if (!T.held) T.ptr.on = false; });
  addEventListener('wheel', (e) => { if (T.end) return; T.tray.to = undefined; T.tray.w = clamp(T.tray.w + (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * .0045, -5, 5); idle = 0; }, { passive: true });
}
```

- Press on a dish picks it up at once. Released within .32 s and 9 px it was a click: from the board the chopsticks bring it to the best free room, from the box it goes back.
- On touch the dish hangs 58 px above the finger, so that you can see it. Without a finger the chopsticks stay out of the picture.
- Omakase: dishes that are not in the box yet, first one for every missing colour, then the rest, in the order in which they lie on the board. If a dish is out of sight the board turns first.
- A tag with name and price stands over the dish under the tips.

## 7. The paper band

Drawn on a 560 × 1416 canvas when the box is closed: warm white with a few paper fibres, red edges (34 px), ますます one below the other in Dela Gothic 132 px, then the list of the nine rooms, five dots, order number and total. At half height four soft light and dark lines: the paper bends over the two sticks. It appears from top to bottom with a dark and a light line at the running edge.

## 8. Timing of the end

Seconds after "Close the box": 0 – .62 lid falls (from 1.34 times its size, tilted, landing with a knock), .95 – 1.42 band, 1.45 – 2.0 chopsticks slide in from the right, 1.9 – 2.9 board leaves, box and mat move 132 px to the right and the box grows by 8 %, 2.5 the words.

## 9. Words

```js
const EN = ['Salmon nigiri', 'Edamame', 'Rolled omelette', 'Salmon maki', 'Ginger and wasabi', 'Gyoza', 'Rice, sour plum', 'Wakame', 'Tuna nigiri', 'Chicken karaage', 'Mochi', 'Grilled mackerel'];
const FR = ['Nigiris saumon', 'Edamame', 'Omelette roulée', 'Makis saumon', 'Gingembre et wasabi', 'Gyozas', 'Riz, prune salée', 'Wakame', 'Nigiris thon', 'Poulet karaage', 'Mochis', 'Maquereau grillé'];
export const COPY = {
  en: { title: 'Masumasu: pack your own bento', dishes: EN, head: ['Nine rooms.', 'You decide who moves in.'], left: (n) => n === 9 ? 'Pick something up. The chopsticks are yours.' : n > 1 ? `${n} rooms left.` : n === 1 ? 'One room left.' : 'Everyone is in.', drop: 'Any free room will do.', swap: 'It moves in, the other one moves out.', auto: 'Omakase', autoL: 'Let us choose the rest', close: 'Close the box', again: 'Pack another', done: 'Itadakimasu.', doneL: 'You say it before the first bite.', order: 'Order', room: 'Room', total: 'Total', five: 'Five colours make a good bento', got: (n) => n === 5 ? 'All five. That is a good bento.' : `${n} of 5`, names: ['white', 'black', 'red', 'yellow', 'green'], empty: 'free', put: (d) => `Put ${d} in the next free room`, take: (d) => `Take ${d} out`, tray: 'Dishes', prev: 'Turn the table back', next: 'Turn the table on', lang: 'FR', langLabel: 'Passer en français', on: 'Turn the sound on', off: 'Turn the sound off', money: (v) => '€' + v.toFixed(2), sum: (n, c, p) => `${n} dishes, ${c} colours, ${p}`, noGL: 'This page draws with WebGL 2, which this browser does not offer.' },
  fr: { title: 'Masumasu : compose ton bento', dishes: FR, head: ['Neuf cases.', 'À toi de voir qui emménage.'], left: (n) => n === 9 ? 'Attrape quelque chose. Les baguettes sont à toi.' : n > 1 ? `Encore ${n} cases.` : n === 1 ? 'Encore une case.' : 'Tout le monde est là.', drop: 'N’importe quelle case libre fera l’affaire.', swap: 'Il emménage, l’autre s’en va.', auto: 'Omakase', autoL: 'On choisit la suite pour toi', close: 'Fermer la boîte', again: 'Encore un', done: 'Itadakimasu.', doneL: 'Ça se dit avant la première bouchée.', order: 'Commande', room: 'Case', total: 'Total', five: 'Un bon bento a cinq couleurs', got: (n) => n === 5 ? 'Les cinq. C’est un bon bento.' : `${n} sur 5`, names: ['blanc', 'noir', 'rouge', 'jaune', 'vert'], empty: 'libre', put: (d) => `Mettre dans la prochaine case libre : ${d}`, take: (d) => `Enlever : ${d}`, tray: 'Plats', prev: 'Tourner la table en arrière', next: 'Tourner la table', lang: 'EN', langLabel: 'Switch to English', on: 'Mettre le son', off: 'Couper le son', money: (v) => v.toFixed(2).replace('.', ',') + ' €', sum: (n, c, p) => `${n} plats, ${c} couleurs, ${p}`, noGL: 'Cette page dessine avec WebGL 2, que ce navigateur ne propose pas.' },
};
```

## 10. Layout and colour

Measured at 1440 × 900, everything scales with `u = min(width / 1440, height / 900)`: box 590 wide, board 1240 across with its right edge 62 left of the box, slip 258 wide, tilted by 1.6°, zigzag lower edge. Upright screens: box on top, the board rises from below with its dishes on the upper arc, the slip becomes one line with dots, count and total.

Table `#f7a6bb`, ink `#2a0d22`, paper `#fffaf2`, red `#d3122a`. Behind everything ますます in 262 px, one tone darker than the table, running down the right edge.

```css
.slip{position:fixed;right:calc(var(--u)*34);top:50%;transform:translateY(-50%) rotate(1.600deg);transform-origin:50% 0;width:calc(var(--u)*258);padding:calc(var(--u)*20) calc(var(--u)*18) calc(var(--u)*34);background:var(--paper);font-size:calc(var(--u)*14.500);transition:transform .7s var(--ease),opacity .4s;--n:calc(var(--u)*9);-webkit-mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/calc(var(--n)*2) 100%;mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/calc(var(--n)*2) 100%}
.slip .top{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:calc(var(--u)*10);border-bottom:2px solid var(--ink);font-weight:700}
.no{font:400 calc(var(--u)*19)/1 Dela}
.rooms li{display:grid;grid-template-columns:calc(var(--u)*18) 1fr auto;gap:calc(var(--u)*6);align-items:center;height:calc(var(--u)*33);border-bottom:1px solid #2a0d2224;position:relative}
.rooms b{color:var(--red);font-weight:700}
.rooms span{opacity:.62;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rooms em{font-style:normal;font-weight:700;font-variant-numeric:tabular-nums}
.rooms .in span{opacity:1;font-weight:700}
.rooms .in{animation:write .45s var(--ease)}
@keyframes write{from{background:#f7a6bb88}}
.rooms button{position:absolute;right:calc(var(--u)*-2);top:50%;width:calc(var(--u)*30);height:calc(var(--u)*30);margin-top:calc(var(--u)*-15);border-radius:50%;background:var(--ink);color:#fff;font-weight:700;opacity:0;transition:opacity .2s}
.stamp{position:absolute;right:calc(var(--u)*16);bottom:calc(var(--u)*30);width:calc(var(--u)*62);height:calc(var(--u)*62);display:grid;place-items:center;border:calc(var(--u)*3.500) solid var(--red);border-radius:50%;color:var(--red);font:calc(var(--u)*22)/1 Dela;opacity:0;transform:scale(2.200) rotate(20deg)}
.all .stamp{opacity:.92;transform:rotate(-14deg);transition:transform .22s cubic-bezier(.6,0,1,.6),opacity .1s}
```

Keep the bottom right corner (200 × 46 px) free.

## 11. Sound

Off until asked for, all synthesised: wooden clicks for the sticks, a soft thud for food, a deep knock for the lid, paper for the band, a squeak for the fish, five rising notes for the five colours.

## 12. Access

Twelve real buttons (visually hidden) for the dishes: focus turns the board to the dish, Enter packs it. Every line of the slip has a button that takes the dish out. The state is announced ("3 rooms left."). With reduced motion the board does not drift.

## 13. Check before you say it is done

- Fill the box by dragging, by clicking and with Omakase; mix all three.
- Drop a dish on an occupied room: the old one flies back to the board.
- Drop outside: the dish returns, the board never shows two portions in one place.
- Whip a dish round the box: the pieces trail behind and never get lost.
- No grey or white edge round any piece on red, on oak and on indigo.
- Turn the board fast and let go: the pieces stay on it.
- The soy fish leaves when you take a dish out of a full box.
- 390 × 844, 1280 × 720 and 1440 × 900, English and French.
