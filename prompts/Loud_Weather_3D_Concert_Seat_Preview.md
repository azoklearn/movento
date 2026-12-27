Build **Loud Weather**, the ticket page of an invented stadium show: the singer **Vera Comet**, her **Loud Weather Tour**, **Larkmoor Stadium**, Saturday 19 June 2027, doors 18:30. The whole page is one full-screen, real-time 3D scene. Nothing scrolls and nothing is sold ("Concept site. Nothing is sold or charged.").

What the visitor does, in order:

1. **The stadium from the air.** A night photograph of a packed stadium, but alive: the LED screens play, beams sweep the sky, light runs over the crowd. It starts dark; after 1.15 s everything switches on at once.
2. **Hover.** The block under the pointer lifts out of the photograph like a tile, in its price colour, with its free seats lit. A label follows the pointer: number, one line about the view, price, seats left. Hovering a line of the price list lights every block of that price.
3. **Click.** The camera dives. A ring of light runs outwards from the block, and behind it the photograph turns into a real 3D stadium with 22,000 chairs: free ones in their price colour, sold ones dark.
4. **Choose.** The pointer slides a white glow and a pin to the nearest group of free seats (1 to 6 together). Every few seconds someone else buys a seat.
5. **Sit down.** Click: the camera swings round past the stage, sinks into that chair and dissolves into a photograph taken from there, with the same screens and beams still playing at the same moment. Drag to look around. A panel shows the block, row and seats, distance, angle, height, price.
6. **Buy.** "Holding your seats", then confetti and a gradient ticket with a barcode, and one offer: move up to the skybox. That flight leaves the chair, crosses the stadium and backs into a glass box with two glasses of champagne on the table.
7. **Back** to the whole stadium at any time.

**Read this first: the trick.** Every photograph was made from a render of exactly the stadium in section 3, seen by the cameras in section 4. So the camera of every photograph is known, and three things follow:

- The LED screens are plain white in the photographs. The live picture is laid on them with a homography and multiplied by the photograph, so towers and heads in front of a screen stay in front of it.
- The aerial photograph is projected back onto the 3D model, so the camera can leave the place it was taken from.
- Flying the 3D camera to a photograph's camera and fading is an exact match: nothing jumps.

Do not change any number in sections 3 and 4. It must run at a steady 60 fps or more. Never fake motion with a low frame rate or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no post-processing library, no controls, no loaders.

Files: `index.html`, `css/style.css`, `js/main.js` (states, flights, seats, words on screen), `js/world.js` (everything drawn), `js/gfx.js` (render targets, motion blur, bloom, film, photo uploads), `js/glsl.js`, `js/plan.js`, `js/views.js`, `js/bowl.js` (concrete), `js/stagegeo.js`, `js/things.js` (a chair, a person), `js/mesh.js` (a tiny quad writer), `js/decode.js` (a worker that unpacks photographs), `js/copy.js` (every word, English and French).

`renderer.outputColorSpace = LinearSRGBColorSpace`, `toneMapping = NoToneMapping`: the last pass does the curve and the gamma. Units are metres, Y is up, the stage is at the north end (−Z). Everything that moves is driven from one `tick(dt)`; with `?step` in the address the loop does not start and `window.lw.tick(dt)` moves time by hand, which makes every moment testable.

Helpers: `ss(a, b, x)` is smoothstep, `mix`, `clamp`, `damp(a, b, k, dt) = a + (b - a) * (1 - exp(-k * dt))`, `RAD = PI / 180`, `A` = window width / height. `tween(seconds, fn, ease)` runs in `tick` and returns a promise.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/loud-weather/` (link to the files or download them into the same paths)

| File | What it is |
|---|---|
| `assets/views/air.webp` | The stadium from the air, 4096 × 2304. `airp.webp`: the same for upright phones, 1728 × 3072. |
| `assets/views/l12, l10, l8, l6, l5, l3.webp` | The view from the lower tier: straight on (12), then further and further round the side, up to right beside the stage (3). 4096 × 1755. |
| `assets/views/u12, u10, u8, u6, u5, u3.webp` | The same from the upper tier. |
| `assets/views/pit.webp`, `sky.webp` | Standing on the floor; inside the skybox, with a table, a bottle and two glasses. |
| `assets/masks/<same name>.webp` | Light masks, about 1024 px wide: red = people close to the camera, green = the crowd further away, blue = ribbons of light. Load them as plain data (no colour space, no mipmaps, `flipY = false`). |
| `fonts/archivo.woff2` | Archivo, variable: weight 100–900, width 62%–125%. |

The usable part of each picture (a few pixels at the edges are filler):

```js
export const PHOTOS = {air: [4096, 2304, 0.0098, 0.0, 0.9915, 1.0], airp: [1728, 3072, 0.0, 0.0, 1.0, 0.9958], l10: [4096, 1755, 0.0034, 0.0074, 0.9973, 0.9937], l12: [4096, 1755, 0.0117, 0.0553, 0.9875, 1.0], l3: [4096, 1755, 0.0024, 0.0, 0.9973, 1.0], l5: [4096, 1755, 0.0, 0.0, 0.9963, 1.0], l6: [4096, 1755, 0.0054, 0.0194, 0.9866, 0.9829], l8: [4096, 1755, 0.0054, 0.0154, 0.989, 0.9852], pit: [4096, 1755, 0.0435, 0.049, 0.9858, 0.959], sky: [4096, 1755, 0.0081, 0.0137, 0.9895, 1.0], u10: [4096, 1755, 0.0046, 0.0182, 0.9929, 0.9852], u12: [4096, 1755, 0.0161, 0.0296, 0.988, 1.0], u3: [4096, 1755, 0.0056, 0.008, 0.9924, 1.0], u5: [4096, 1755, 0.0044, 0.012, 0.9949, 0.9932], u6: [4096, 1755, 0.0139, 0.0074, 0.9924, 0.9926], u8: [4096, 1755, 0.0049, 0.016, 0.9924, 0.988]};
```

## 3. The plan: `js/plan.js`, complete

One closed curve (a superellipse re-sampled by arc length), two tiers, 24 slices. `u` runs clockwise from the stage, `d` is the distance outwards from the pitch wall.

```js
// The plan of Larkmoor Stadium: one closed curve, two tiers, twenty-four slices.
// Units are metres. Y is up, the stage is at the north end (-Z), the skyboxes at the south end (+Z).
export const SLICES = 24, CLOSED = [22, 23, 0, 1, 2];            // the five slices behind the stage are not sold
const A = 40, B = 58, N = 2.9, REF = 18, STEPS = 8192;

// superellipse, re-sampled by arc length on the curve 18 m further out, so slices have equal widths
const raw = new Float64Array((STEPS + 1) * 4), len = new Float64Array(STEPS + 1);
{
  const sp = (v, e) => Math.sign(v) * Math.abs(v) ** e; let px = 0, pz = 0, L = 0;
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS * Math.PI * 2, x = A * sp(Math.sin(t), 2 / N), z = -B * sp(Math.cos(t), 2 / N);
    let nx = sp(x / A, N - 1) / A, nz = sp(z / B, N - 1) / B; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    raw.set([x, z, nx, nz], i * 4); const qx = x + nx * REF, qz = z + nz * REF;
    if (i) L += Math.hypot(qx - px, qz - pz); len[i] = L; px = qx; pz = qz;
  }
}
// u goes 0 → 1 clockwise from the north: 0 stage, .25 east, .5 south, .75 west. d is the distance outwards from the pitch wall.
export function at(u, d = 0, out = {}) {
  u -= Math.floor(u); const s = u * len[STEPS]; let a = 0, b = STEPS;
  while (b - a > 1) { const m = (a + b) >> 1; if (len[m] > s) b = m; else a = m; }
  const f = (s - len[a]) / (len[b] - len[a]), i = a * 4, j = b * 4, mix = k => raw[i + k] + (raw[j + k] - raw[i + k]) * f;
  let nx = mix(2), nz = mix(3); const l = Math.hypot(nx, nz); nx /= l; nz /= l;
  out.x = mix(0) + nx * d; out.z = mix(1) + nz * d; out.nx = nx; out.nz = nz; return out;
}

export const TIERS = [
  { id: 'lower', rows: 20, d0: 1.6, dd: .85, y: r => 1.7 + .40 * r + .006 * r * r },
  { id: 'upper', rows: 22, d0: 19.8, dd: .86, y: r => 17.2 + .58 * r + .006 * r * r },
];
export const RIM = { d: 39.4, y: 34.2 }, PITCH = .62, AISLE = .62;
export const STAGE = { sun: [0, 19, -50], sunR: 13.6, wing: [25.2, 14.6, -45.8], wingW: 13.6, wingH: 18.6, wingYaw: .3, deckY: 2, front: -35, back: -55, half: 27, walk: 2.4, tip: [0, -3], tipR: 5.6 };

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export { rng };

// what each block costs and how it looks at the stage
export const KIND = {
  floor:   { price: 189, color: '#ff5a3c' }, side1: { price: 249, color: '#ff3d86' }, end1: { price: 149, color: '#a066ff' },
  side2:   { price: 99, color: '#3f8cff' }, end2: { price: 59, color: '#25d3b8' }, partial: { price: 45, color: '#ffb52e' },
};
const kindOf = (tier, k) => { const m = Math.min(k, SLICES - k); return m <= 4 ? 'partial' : m <= 8 ? (tier ? 'side2' : 'side1') : (tier ? 'end2' : 'end1'); };

export function buildSections() {
  const list = [];
  TIERS.forEach((T, t) => {
    for (let k = 3; k <= 21; k++) {
      const id = (t + 1) * 100 + k - 2, r = rng(id * 7919 + 13), kind = kindOf(t, k), blind = !t && (k === 3 || k === 21), rows = [], P = {}, seats = [];
      const heat = Array.from({ length: 64 }, () => r());                                        // soft clusters of free seats. The two blocks behind the side screens have none
      for (let row = 0; row < T.rows; row++) {
        const d = T.d0 + T.dd * (row + .55), y = T.y(row), M = 40, pts = [], L = [0];
        for (let i = 0; i <= M; i++) { at((k - .5 + i / M) / SLICES, d, P); pts.push([P.x, P.z, P.nx, P.nz]); if (i) L.push(L[i - 1] + Math.hypot(P.x - pts[i - 1][0], P.z - pts[i - 1][1])); }
        const n = Math.floor((L[M] - AISLE * 2) / PITCH), start = (L[M] - (n - 1) * PITCH) / 2; const line = [];
        let run = 0, free = false;
        for (let i = 0, j = 0; i < n; i++) {
          const s = start + i * PITCH; while (L[j + 1] < s) j++; const f = (s - L[j]) / (L[j + 1] - L[j]), a = pts[j], b = pts[j + 1], nx = a[2] + (b[2] - a[2]) * f, nz = a[3] + (b[3] - a[3]) * f;
          if (run-- <= 0) { const h = heat[(row >> 2) * 8 + (i * 8 / n | 0) & 63], want = .20 + .36 * h + .10 * row / T.rows; free = !blind && r() < want; run = free ? 1 + r() * 4 | 0 : 1 + r() * 5 | 0; }
          line.push({ i: seats.length, row, num: i + 1, x: a[0] + (b[0] - a[0]) * f, y, z: a[1] + (b[1] - a[1]) * f, a: Math.atan2(-nx, -nz), free });
          seats.push(line[i]);
        }
        rows.push(line);
      }
      const mid = at(k / SLICES, T.d0 + T.dd * T.rows / 2), ym = T.y(T.rows / 2), dist = Math.hypot(mid.x, mid.z + 40);
      list.push({ id, tier: t, k, kind, ...KIND[kind], rows, seats, center: [mid.x, ym, mid.z], out: [mid.nx, mid.nz], dist, index: list.length });
    }
  });
  return list;
}
```

## 4. The cameras of the photographs: `js/views.js`

`SKY`, the glass pavilion on the south rim, is `{ u0: .448, u1: .552, d0: 36.6, d1: 43.4, y0: 34.6, y1: 38.9 }`. Blocks on the west side use the east photograph, mirrored.

```js
import { at, TIERS, STAGE, SLICES } from './plan.js';
import { SKY } from './bowl.js';
// Every photograph was made from a render of this very stadium, so its camera is known exactly.
// eye and target in metres, fov = vertical, a = width / height
const seat = (tier, k, row, target, fov = 58) => { const T = TIERS[tier], p = at(k / SLICES, T.d0 + T.dd * (row + .55)); return { eye: [p.x, T.y(row) + 1.72, p.z], target, fov, a: 21 / 9, k, tier }; };
const sky = at(.5, SKY.d0 + 2.7);
export const VIEWS = {
  l12: seat(0, 12, 9, [0, 11, -44]), l10: seat(0, 10, 9, [0, 11, -44]), l8: seat(0, 8, 9, [0, 11, -44]), l6: seat(0, 6, 9, [0, 11, -43]), l5: seat(0, 5, 9, [0, 10, -40]), l3: seat(0, 4, 8, [2, 8, -34]),
  u12: seat(1, 12, 9, [0, 10, -42]), u10: seat(1, 10, 9, [0, 10, -42]), u8: seat(1, 8, 9, [0, 10, -42]), u6: seat(1, 6, 9, [0, 10, -42]), u5: seat(1, 5, 9, [0, 8, -38]), u3: seat(1, 4, 8, [2, 4, -30]),
  pit: { eye: [6.4, 1.95, 8.5], target: [-.6, 11, -44], fov: 62, a: 21 / 9 }, sky: { eye: [sky.x, SKY.y0 + 1.72, sky.z], target: [0, 9, -44], fov: 58, a: 21 / 9 },
  air: { eye: [-96, 176, 168], target: [2, 0, -2], fov: 38, a: 16 / 9 }, airp: { eye: [-52, 306, 234], target: [0, 0, 4], fov: 52, a: 9 / 16 },
};
// which picture a block uses. Blocks on the west side use the east picture, mirrored
export const viewFor = (tier, k) => { const m = Math.min(k, SLICES - k), n = m <= 4 ? 3 : m === 5 ? 5 : m <= 7 ? 6 : m <= 9 ? 8 : m <= 11 ? 10 : 12; return { key: (tier ? 'u' : 'l') + n, mirror: k > 12 }; };
```

```js
// a camera as the photographs know it
export function shotCamera(v) { const c = new THREE.PerspectiveCamera(v.fov, v.a, 1, 3000); c.position.set(...v.eye); c.lookAt(...v.target); c.updateMatrixWorld(); c.updateProjectionMatrix(); return c; }
// photo uv → position on each screen (-1…1), for the sun and the two wings
export function homographies(cam) {
  const vp = new M4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), pr = (x, y, z, w) => { const q = new V4(x, y, z, w).applyMatrix4(vp); return [(q.x + q.w) * .5, (q.y + q.w) * .5, q.w]; };
  const H = (c, u, v) => { const a = pr(...u, 0), b = pr(...v, 0), d = pr(...c, 1); return new M3().set(a[0], b[0], d[0], a[1], b[1], d[1], a[2], b[2], d[2]).invert(); }, [sx, sy, sz] = S.sun, r = S.sunR, [wx, wy, wz] = S.wing, W = S.wingW / 2, h = S.wingH / 2;
  return [H([sx, sy, sz + .14], [r, 0, 0], [0, r, 0]), ...[-1, 1].map(s => { const y = -s * S.wingYaw; return H([s * wx, wy, wz], [Math.cos(y) * W, 0, -Math.sin(y) * W], [0, h, 0]); })];
}
// photo uv → position on each screen (-1…1), for the sun and the two wings
export function homographies(cam) {
  const vp = new M4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), pr = (x, y, z, w) => { const q = new V4(x, y, z, w).applyMatrix4(vp); return [(q.x + q.w) * .5, (q.y + q.w) * .5, q.w]; };
  const H = (c, u, v) => { const a = pr(...u, 0), b = pr(...v, 0), d = pr(...c, 1); return new M3().set(a[0], b[0], d[0], a[1], b[1], d[1], a[2], b[2], d[2]).invert(); }, [sx, sy, sz] = S.sun, r = S.sunR, [wx, wy, wz] = S.wing, W = S.wingW / 2, h = S.wingH / 2;
  return [H([sx, sy, sz + .14], [r, 0, 0], [0, r, 0]), ...[-1, 1].map(s => { const y = -s * S.wingYaw; return H([s * wx, wy, wz], [Math.cos(y) * W, 0, -Math.sin(y) * W], [0, h, 0]); })];
}
```

## 5. What the screens play

One picture for all three screens, drawn once per frame into a half-float texture with mipmaps: `x` from −1.84 to 1.84, `y` from −1 to 1. The unit circle in the middle is the round screen, the two tall screens are what falls outside it. Three acts of 11 s (a sun, a storm, a pressure map); each new act opens from the centre as a bright ring. `uAct` is act number + progress, `uBeat` a decaying pulse at 122 bpm.

```js
this.led = new THREE.WebGLRenderTarget(1884, 1024, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); G.uShow.value = this.led.texture;
    this.ledMat = new THREE.ShaderMaterial({ uniforms: G, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: NOISE + ACTS + 'varying vec2 v; void main(){ gl_FragColor = vec4(show((v - .5) * vec2(3.68, 2.), uT), 1.); }' });
```

`NOISE`, shared by every shader:

```glsl
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
```

`ACTS`, used only by the pass that fills the texture (`gl_FragColor = vec4(show((uv - .5) * vec2(3.68, 2.), uT), 1.)`):

```glsl
vec3 hot(float x){ x = clamp(x, 0., 1.); vec3 c = mix(vec3(.05, .0, .16), vec3(.52, .01, .42), smoothstep(0., .28, x)); c = mix(c, vec3(1., .10, .16), smoothstep(.24, .5, x)); c = mix(c, vec3(1., .46, .06), smoothstep(.46, .72, x)); return mix(c, vec3(1., .93, .74), smoothstep(.72, 1., x)); }
vec3 cold(float x){ x = clamp(x, 0., 1.); vec3 c = mix(vec3(.01, .02, .12), vec3(.16, .06, .74), smoothstep(0., .34, x)); c = mix(c, vec3(.05, .52, 1.), smoothstep(.3, .62, x)); return mix(c, vec3(.88, 1., 1.), smoothstep(.66, 1., x)); }
// act 0: the sun
vec3 sunAct(vec2 p, float t){ float r = length(p), a = atan(p.y, p.x), w = fb(p * 2.2 + t * .12) - .5; float pet = cos(a * 12. + w * 2.4 + sin(r * 6. - t * 1.1)), ring = sin(r * 15. - t * 3.4 + pet * 1.2 + w * 3.); float ray = pow(.5 + .5 * cos(a * 24. - t * .5), 5.) * smoothstep(.3, 1., r); float v = .50 - r * .34 + ring * .22 * smoothstep(.08, .4, r) + pet * .13 + ray * .26 + exp(-r * r * 9.) * (.7 + .25 * uBeat); return hot(v) * (1. + .5 * exp(-r * r * 6.)); }
// act 1: the storm
vec3 stormAct(vec2 p, float t){ float r = length(p) + .001, a = atan(p.y, p.x); a += 2.6 / (r + .35) - t * .55; vec2 q = vec2(cos(a), sin(a)) * r; float f = fb(q * 2.6 + t * .08), arm = .5 + .5 * sin(a * 3. + f * 5.5 - r * 4.); float v = f * .62 + arm * .46 - .16; v *= smoothstep(.02, .22, r); float fl = step(.86, h1(vec2(floor(t * 3.), 4.))) * exp(-fract(t * 3.) * 5.); vec2 b = p - vec2(.34 * sin(floor(t * 3.) * 2.1), 0.); float bolt = exp(-abs(b.x + (fb(vec2(p.y * 3.2, floor(t * 3.))) - .5) * .9) * 34.) * fl; return cold(v + fl * .26) + vec3(.85, .92, 1.) * bolt * 2.4; }
// act 2: pressure map, drifting contour lines
vec3 isoAct(vec2 p, float t){ float f = fb(p * 1.5 + vec2(t * .07, -t * .05)) + .16 * sin(length(p) * 3. - t * .6), l = abs(fract(f * 9. - t * .22) - .5) * 2.; float line = smoothstep(.72, .98, l); vec3 g = mix(vec3(.02, .30, .36), vec3(.98, .16, .42), smoothstep(.28, .72, f)); g = mix(g, vec3(1., .66, .10), smoothstep(.62, .86, f)); return g * .82 + line * vec3(1., .92, .86) * .9; }
vec3 act(int k, vec2 p, float t){ return k == 0 ? sunAct(p, t) : k == 1 ? stormAct(p, t) : isoAct(p, t); }
vec3 show(vec2 p, float t){ float n = floor(uAct), f = smoothstep(.0, 1., fract(uAct) * 1.); int a = int(mod(n, 3.)), b = int(mod(n + 1., 3.)); vec3 c = act(a, p, t); if (f > .001) { float r = length(p), m = smoothstep(-.12, .12, f * 1.5 - .12 - r); c = mix(c, act(b, p, t), m) + exp(-abs(f * 1.5 - .12 - r) * 16.) * vec3(1., .9, .8) * step(f, .999) * .8; } return c; }
```

## 6. Lighting a photograph

`lit()` brings a still photograph to life: moving washes and a beat on the crowd, twinkling phones, the colour of the screens spilling around them, and the live picture on the screens. `s0`, `s1`, `s2` are the homographies above. `uOn` is 0 before the lights go up.

```glsl
uniform sampler2D uShow;
vec3 led(vec2 p, float blur){ return texture2D(uShow, vec2(p.x / 3.68 + .5, p.y * .5 + .5), blur).rgb; }
struct Shot { mat3 s0, s1, s2; float sway; };
vec3 lit(vec3 c, vec2 uv, vec3 mask, Shot S, vec3 tint, float t){
  float w = min(c.r, min(c.g, c.b)), l = dot(c, vec3(.3, .55, .15));
  // moving light on the crowd: two slow washes and a beat
  float a = smoothstep(.0, 1., mask.g + mask.r); float s1 = exp(-pow((uv.x - .5 - .42 * sin(t * .31)) * 3.6, 2.)), s2 = exp(-pow((uv.x - .5 - .46 * sin(t * .23 + 2.4)) * 3.2, 2.));
  c *= 1. + a * (s1 * vec3(1.1, .32, .42) + s2 * vec3(.28, .42, 1.2)) * .5 + a * uBeat * .10; c /= 1. + a * max(0., l - .22) * 1.1;
  c = mix(c, c * tint * 1.25, a * .5);
  // phones
  vec2 g = uv * vec2(420., 180.), i = floor(g); float r = h1(i); if (r > .972 && a > .4) { vec2 o = vec2(h1(i + 7.1), h1(i + 3.7)) * .7 + .15; float d = length(fract(g) - o); c += vec3(.9, .95, 1.) * smoothstep(.26, .0, d) * (.35 + .65 * pow(.5 + .5 * sin(t * (1. + r * 40.) + r * 900.), 6.)) * mask.g * .85; }
  // which screen is this pixel on, and where on it. The photograph shows plain white there, so its own brightness is the cut-out
  vec3 h0 = S.s0 * vec3(uv, 1.), h1_ = S.s1 * vec3(uv, 1.), h2 = S.s2 * vec3(uv, 1.); vec2 q0 = h0.xy / h0.z, q1 = h1_.xy / h1_.z, q2 = h2.xy / h2.z;
  float d0 = h0.z > 0. ? length(q0) : 99., d1 = h1_.z > 0. ? max(abs(q1.x), abs(q1.y)) : 99., d2 = h2.z > 0. ? max(abs(q2.x), abs(q2.y)) : 99., near = max(exp(-max(0., d0 - 1.) * 2.6), .8 * max(exp(-max(0., d1 - 1.) * 2.4), exp(-max(0., d2 - 1.) * 2.4)));
  vec2 p = q0; float d = d0; if (d1 < d) { d = d1; p = vec2(q1.x * .74 - 1.1, q1.y); } if (d2 < d) { d = d2; p = vec2(q2.x * .74 + 1.1, q2.y); }
  vec3 k = led(clamp(p, vec2(-1.84, -1.), vec2(1.84, 1.)), 0.); float v = smoothstep(1.045, .985, d);
  vec3 halo = mix(c, c * tint * 1.5, clamp(near, 0., 1.) * .85); return mix(halo, k * 1.28 * uOn * smoothstep(.0, .8, w), v);
}
```

`tint` is the average colour of the current act, eased on the CPU; so are the two side washes `uWaL` (pink, on the west) and `uWaR` (blue, on the east):

```js
const tints = [[1, .40, .20], [.30, .42, 1], [1, .36, .40]].map(a => new V3(...a)), WL = [[.95, .10, .34], [.36, .12, 1], [1, .24, .22]].map(a => new V3(...a)), WR = [[.24, .16, 1], [.04, .46, 1], [.05, .56, .66]].map(a => new V3(...a)), PAL = [['#ff4a22', '#ff1f74', '#ff9a2e', '#9a3dff'], ['#2f6dff', '#7a2cff', '#22c4ff', '#ff3aa8'], ['#ff2f66', '#12c9c0', '#ff9a2e', '#5a48ff']].map(p => p.map(lin));
```

```js
function lightsUp(t, dt) {
  const D = 11, F = 1.9, n = Math.floor(t / D), f = clamp((t - n * D - (D - F)) / F, 0, 1); G.uAct.value = n % 3 + f * .9999; const a = n % 3, b = (n + 1) % 3, k = ss(0, 1, f), beat = Math.exp(-((t * 2.033) % 1) * 4.2); G.uBeat.value = beat * (calm ? .2 : 1);
  G.uTint.value.lerpVectors(tints[a], tints[b], k).multiplyScalar(1.05 + .16 * Math.sin(t * .9) + .16 * beat + flash); G.uWaL.value.lerpVectors(WL[a], WL[b], k).multiplyScalar(.85 + .25 * Math.sin(t * .7)); G.uWaR.value.lerpVectors(WR[a], WR[b], k).multiplyScalar(.85 + .25 * Math.sin(t * .6 + 2));
  const d = world.bD.array, c = world.bC.array; world.bB.forEach((B, i) => { const [, , , ang, idx, kind, reach] = B, P = PAL[a][idx % 4], Q = PAL[b][idx % 4]; let x, y, z;
    if (kind < 2) { const q = ang + (kind ? .10 : .15) * Math.sin(t * .52 + idx * .42) + .04 * Math.sin(t * 1.3 + idx); x = Math.sin(q); y = Math.cos(q); z = .10 + .26 * Math.sin(t * .37 + idx * .55); } else { const q = ang * .93 + .22 * Math.sin(t * .5 + idx); x = Math.sin(q); y = Math.cos(q) * .6; z = .5 + .3 * Math.sin(t * .4 + idx); }
    const l = Math.hypot(x, y, z) / reach, i3 = i * 3; d[i3] = x / l; d[i3 + 1] = y / l; d[i3 + 2] = z / l; const s = (.70 + .30 * Math.sin(t * 1.1 + idx * 1.9)) * (kind === 1 ? .7 : kind ? .55 : 1) * (1 + flash * 1.5); c[i3] = mix(P.x, Q.x, k) * s; c[i3 + 1] = mix(P.y, Q.y, k) * s; c[i3 + 2] = mix(P.z, Q.z, k) * s; }); world.bD.needsUpdate = world.bC.needsUpdate = true;
}
```

## 7. The model

It must match the photographs, so these parts are fixed.

**Concrete.** `ring(u0, u1, d0, y0, d1, y1, colour, glow, block, uv)` writes one quad between two points of the plan. Twelve steps per slice:

```js
for (let k = 0; k < SLICES; k++) for (let j = 0; j < M; j++) {
    const u0 = (k - .5 + j / M) / SLICES, u1 = (k - .5 + (j + 1) / M) / SLICES, f0 = j / M, f1 = (j + 1) / M;
    TIERS.forEach((T, t) => {
      const s = byKey[t + '_' + k] ?? -1;
      for (let r = 0; r < T.rows; r++) {
        const d = T.d0 + T.dd * r, y = T.y(r), v0 = r + .002, v1 = r + .998;
        ring(u0, u1, d, y, d + T.dd, y, C.step, 0, s, [f0, v0, f1, v0, f1, v1, f0, v1]);
        if (r < T.rows - 1) ring(u0, u1, d + T.dd, y, d + T.dd, T.y(r + 1), C.rise, 0, s, [f0, 0, f1, 0, f1, 0, f0, 0]);
      }
    });
    const L = TIERS[0], U = TIERS[1], lt = L.y(L.rows - 1), le = L.d0 + L.dd * L.rows, ut = U.y(U.rows - 1), ue = U.d0 + U.dd * U.rows;
    ring(u0, u1, 0, 0, 0, 1.55, C.wall); ring(u0, u1, 0, 1.55, .25, 1.55, C.wall); ring(u0, u1, .25, 1.55, L.d0, L.y(0), C.step);                       // pitch wall
    ring(u0, u1, le, lt, le, lt + .4, C.rise); ring(u0, u1, le, lt + .4, 21.4, lt + .4, C.step);                                               // walkway
    ring(u0, u1, 21.4, lt + .4, 21.4, lt + 1.3, C.wall); ring(u0, u1, 21.4, 15.5, 19.1, 15.5, C.dark);                                   // suites: sill and ceiling
    ring(u0, u1, 19.1, 15.5, 19.1, 17.3, C.dark); ring(u0, u1, 19.1, 17.3, U.d0, 17.2, C.step);                                            // upper fascia
    ring(u0, u1, ue, ut, ue, ut + .55, C.rise); ring(u0, u1, ue, ut + .55, RIM.d - .3, ut + .55, C.step); ring(u0, u1, RIM.d - .3, ut + .55, RIM.d - .3, RIM.y, C.wall); // top walkway and parapet
    ring(u0, u1, RIM.d - .3, RIM.y, RIM.d + 1.1, RIM.y, C.out); ring(u0, u1, RIM.d + 1.1, RIM.y, 46.2, 28.4, C.out); ring(u0, u1, 46.2, 28.4, 47.6, 22, C.out); ring(u0, u1, 47.6, 22, 46.8, 6.2, C.dark); ring(u0, u1, 46.8, 6.2, 50.5, 5.6, C.out); ring(u0, u1, 50.5, 5.6, 50.5, 5.0, C.out);
    ring(u0, u1, 45.4, 0, 45.4, 5.6, C.warm, .55);                                                                                       // the lit concourse at street level
  }
```

Add small stairs between the blocks with a warm light on every nose, sixty-odd suites glowing behind glass between the tiers, 180 fins with thin light lines on the façade, three ribbons of light (rim, front of the upper tier, pitch wall) that scroll "VERA COMET ✹ LOUD WEATHER TOUR" from a 4096 × 96 canvas, and the skybox: a glazed pavilion with 21 bays, 1.2 m deep mullions, warm inside.

**Screens.** `aS` = 0 round, 1 left, 2 right:

```js
export function buildScreens() {
  const m = new Mesher(), [sx, sy, sz] = S.sun, r = S.sunR;
  for (let i = 0; i < 96; i++) { const a = i / 96 * 6.2832, b = (i + 1) / 96 * 6.2832, P = q => [sx + Math.sin(q) * r, sy + Math.cos(q) * r, sz + .14], T = q => [.5 + Math.sin(q) * .5, .5 + Math.cos(q) * .5]; m.quad([sx, sy, sz + .14], P(b), P(a), [sx, sy, sz + .14], [1, 1, 1], 1, 0, [.5, .5, ...T(b), ...T(a), .5, .5], [0, 0, 1]); }
  for (const s of [-1, 1]) { const [wx, wy, wz] = S.wing, yaw = -s * S.wingYaw, W = S.wingW / 2, H = S.wingH / 2, P = (i, j) => [s * wx + Math.cos(yaw) * i * W, wy + j * H, wz - Math.sin(yaw) * i * W]; m.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [1, 1, 1], 1, s < 0 ? 1 : 2); }
  return m.build();
}
```

**Stage.** A deck of 54 × 20 m, 2 m high, with a runway 4.8 m wide to a round platform (radius 5.6 m) at `z = -3`; a line of light along every edge. Risers, a drum kit, wedges, cases, microphone stands. Lattice trusses (four chords and a zigzag, no textures): two behind the round screen, four behind the side screens, masts at x = ±16.4 (31 m) and ±34 (25 m) with curved line arrays of 15 and 11 boxes. The deck mirrors the LED texture (reflect the view ray to the screen plane `z = -50`, sample with a mip bias of 2.5) and glows pink-white under the singer.

**Chairs.** One `InstancedBufferGeometry` per block, two levels: a real chair (two rounded, slightly wrapped shells and an arm frame, about 170 triangles) for the block you look at and its neighbours, three quads for the rest. `iPos` = x, y, z, facing; `iSt` = free, random, index. Chairs grow behind the wave:

```glsl
attribute vec3 aP; attribute vec4 iPos; attribute vec3 iSt; uniform vec4 uWave, uPick; uniform vec3 uCol; uniform float uId; varying vec3 vP, vN, vC, vI; varying vec2 vTc; varying float vE, vS;
      void main(){ float d = distance(iPos.xz, uWave.xz) + (iPos.y - uWave.y) * .15 - uWave.w, g = smoothstep(1., -7., d); g = g * (1. + .35 * sin(g * 3.1416)); float hot = abs(uPick.x - uId) < .5 && iSt.z >= uPick.y - .5 && iSt.z <= uPick.z + .5 ? uPick.w : 0.;
        float c = cos(iPos.w), s = sin(iPos.w); mat3 R = mat3(c, 0., -s, 0., 1., 0., s, 0., c); vec3 p = position * g * (1. + hot * .10); vP = R * p + iPos.xyz; vN = R * normal; vI = iPos.xyz; vE = hot; vS = iSt.x; vTc = vec2(aP.x, iSt.y); vC = mix(vec3(.022, .021, .028), mix(vec3(.020, .019, .026), uCol, iSt.x), aP.x) * aP.y; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); if (g < .01) gl_Position = vec4(2., 2., 2., 1.); }
```

```glsl
uniform float uDim; varying vec3 vI; void main(){ cutaway(vP); vec3 N = normalize(gl_FrontFacing ? vN : -vN), V = normalize(cameraPosition - vP); vec3 l = light(vP, N, V, 0.); float fr = pow(1. - clamp(dot(N, V), 0., 1.), 3.);
      vec3 c = vC * (l * 2.1 + vS * vTc.x * (.26 + .06 * uFocus.w) * (.62 + .38 * N.y) * uDim) + (1. - vS) * vTc.x * l * .03 + fr * l * .16 + pow(clamp(dot(N, normalize(V + vec3(0., 1., 0.))), 0., 1.), 24.) * l * .20; c = mix(c, vec3(1.9, 1.8, 1.7) * (.72 + .28 * N.y) + .15, vE * vTc.x); c = haze(c, vP);
      gl_FragColor = vec4(c + front(vI) * .8, 1.); }
```

`uCol` is the price colour in linear light, scaled so that its luminance never passes .37: a yellow chair must not be louder than a blue one.

**Crowd.** 8,100 people on the floor in three poses (standing, arms up, holding a phone), about 100 triangles each, bobbing on the beat, dark clothes with a coloured rim from the stage:

```js
export function floorSpots(step = .92, seed = 3) {
  const R = rng(seed), out = [], tz = S.tip[1]; const inside = (x, z) => (Math.abs(x) / 37.6) ** 2.9 + (Math.abs(z) / 55.4) ** 2.9 < 1;
  for (let z = S.front + 3.4; z < 55; z += step * .9) for (let x = -39; x < 39; x += step) { const px = x + (R() - .5) * step * .9, pz = z + (R() - .5) * step * .9; if (!inside(px, pz)) continue; if (Math.abs(px) < S.walk + 1.9 && pz < tz) continue; if (Math.hypot(px, pz - tz) < S.tipR + 1.8) continue; if (Math.abs(px) < 6 && pz > 36.2 && pz < 43.8) continue; if (pz > 44 && R() < (pz - 44) / 22) continue; out.push([px, pz, R(), R()]); }
  return out;
}
```

## 8. The aerial photograph on the model, and the wave

Every surface of the model runs this chunk. `air(P)` looks up the aerial photograph where the photograph's own camera (`uAVP`) saw point `P`. `uDpA` holds the distance from that camera to the first surface (rendered once at start), so a wall hidden behind another never gets its neighbour's picture. `uWave` is a circle on the ground: inside its radius `w` you see the live model, outside the photograph; `front()` is the ring of light on the border. `cutaway()` opens the rim in front of the lens when the camera looks down into the upper tier from behind.

```glsl
float dither(){ return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }
void cutaway(vec3 P){ if (uCutB.w < .001) return; vec2 r = P.xz - uCutA.xy; float dep = dot(r, uCutA.zw), lat = abs(dot(r, vec2(-uCutA.w, uCutA.z))); if (max(step(uCutB.x, dep) * max(step(uCutB.y, P.y), step(uCutB.x + 1.4, dep)), step(32.85, P.y) * step(2., dep)) * smoothstep(uCutB.z, uCutB.z - 9., lat) * uCutB.w * 1.02 > dither()) discard; }
vec3 light(vec3 P, vec3 N, vec3 V, float gloss){
  vec3 l = vec3(0., 17., -45.) - P; float d2 = dot(l, l); vec3 L = l * inversesqrt(d2); float fr = smoothstep(-58., -34., P.z) * .92 + .08, fall = 3600. / (d2 + 1700.);
  vec3 c = uTint * clamp(dot(N, L) * .62 + .38, 0., 1.) * fall * fr;
  vec3 a = normalize(vec3(-44., 34., -34.) - P), b = normalize(vec3(44., 34., -34.) - P); c += uWaL * clamp(dot(N, b) * .6 + .4, 0., 1.) * smoothstep(64., -74., P.x) * .62 + uWaR * clamp(dot(N, a) * .6 + .4, 0., 1.) * smoothstep(-64., 74., P.x) * .62;
  float s1 = exp(-pow(distance(P.xz, vec2(sin(uT * .37) * 58., cos(uT * .29) * 62.)) / 21., 2.)), s2 = exp(-pow(distance(P.xz, vec2(cos(uT * .31 + 2.) * 60., sin(uT * .43) * 70.)) / 18., 2.)); c += (uTint * s1 + mix(uWaR, uWaL, .3) * s2) * .6 * clamp(N.y * .5 + .6, 0., 1.);
  c += uAmb * mix(vec3(.012, .009, .030), vec3(.072, .064, .148), N.y * .5 + .5);
  vec3 f = P - uFocus.xyz; c += uFocus.w * vec3(.78, .74, 1.) * .56 * exp(-dot(f, f) / 420.) * clamp(dot(N, V) * .45 + .55, 0., 1.);
  vec3 h = P - uHot.xyz; c += uHot.w * vec3(1., .94, .86) * exp(-dot(h, h) * .5) * 1.5;
  return c + gloss * (uTint * fall * fr * 1.6 + vec3(.5, .46, .7) * uFocus.w * exp(-dot(f, f) / 460.)) * pow(clamp(dot(N, normalize(L + V)), 0., 1.), 20.);
}
vec3 haze(vec3 c, vec3 P){ vec3 v = P - cameraPosition; float d = length(v); v /= d; float g = pow(max(dot(v, normalize(vec3(0., 16., -48.) - cameraPosition)), 0.), 6.); return mix(c, uFogC + mix(uTint, uWaL, .55) * g * .048 + (uWaL * smoothstep(20., -60., P.x) + uWaR * smoothstep(-20., 60., P.x)) * .012, 1. - exp(-d * uFogD)); }
float waveAt(vec3 P){ return distance(P.xz, uWave.xz) + (P.y - uWave.y) * .15 - uWave.w; }                    // < 0 inside: the live model, > 0 outside: the photograph
// the aerial photograph, projected back onto the model it was made from
vec4 air(vec3 P){
  if (uAirK < .002) return vec4(0.); vec4 q = uAVP * vec4(P, 1.); if (q.w <= 0.) return vec4(0.); vec2 a = q.xy / q.w * .5 + .5; vec2 e = smoothstep(vec2(-.002), uEdge, a) * smoothstep(vec2(-.002), uEdge, 1. - a); float in01 = e.x * e.y; if (in01 <= 0.) return vec4(0.);
  float vis = smoothstep(3.2, 1.6, distance(P, uACam) - texture2D(uDpA, a).r); float w = in01 * vis * smoothstep(-5., 3., waveAt(P)) * uAirK; if (w < .003) return vec4(0.);
  vec2 t = vec2(a.x, 1. - a.y); vec3 c = texture2D(uPhA, t).rgb, m = texture2D(uMkA, t).rgb; return vec4(lit(c, a, m, Shot(uA0, uA1, uA2, 0.), uTint, uT) * uIntro, w);
}
vec3 front(vec3 P){ float d = waveAt(P); return uWaveC * (exp(-abs(d) * .55) * 1.5 + exp(-max(-d, 0.) * .09) * step(d, 0.) * .10) * step(.5, uWave.w) * smoothstep(210., 120., uWave.w) * uAirK; }
```

```js
bakeDepth(cam, w = 2048) {
    const r = this.gfx.r, h = Math.round(w / cam.aspect), t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), sc = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: 2, uniforms: { c: { value: cam.position } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c; varying vec3 p; void main(){ gl_FragColor = vec4(distance(p, c), 0., 0., 1.); }' }); for (const g of this.solid) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; sc.add(o); }
    r.setRenderTarget(t); r.setClearColor(0xffffff, 1); r.clear(); r.render(sc, cam); r.setRenderTarget(null); return t.texture;
  }
```

In the aerial view `uWave.w = -12` (all photograph). Going in: `mix(-12, 285, easeInOutCubic(ss(.06, .74, t)))` around the block, then on to 500. Going out: the same, backwards.

**The lifted tile.** A second mesh covers every block with a 14 × 11 grid .95 m above the chairs, plus walls. Uniforms carry two block numbers (the one you enter, the one you leave), so tiles cross-fade. Height: a spring (stiffness 190, damping 17) × 3.2 m. Colour: the price colour × the photograph's own brightness underneath, stripes of free seats from a 96-column availability texture, a white border, dark walls that brighten towards the top. The floor shows rings running out from the platform. The price list lifts a whole category by 55%.

## 9. Beams

31 additive quads that turn to the camera, 125 m long, .7 m wide at the lamp and 9 m at the end, no hard edge. 17 on the round screen's upper arc, 5 on top of each side screen, 4 low sweepers. Directions change with slow sines; they stay on over the photographs, because the camera is the same.

```js
const B = [], [sx, sy, sz] = S.sun, k = S.sunR + 1.9;                                               // x, y, z, resting angle, index, kind (0 ring, 1 wing tops, 2 low sweepers), reach
    for (let i = 0; i < 17; i++) { const a = -1.5 + i / 16 * 3; B.push([sx + Math.sin(a) * k, sy + Math.cos(a) * k, sz + .3, a * .62, i, 0, 1]); } for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) B.push([s * (19.6 + i * 2.8), S.wing[1] + S.wingH / 2 + .7, S.wing[2] + .4 - i * .5, s * (.30 + i * .13), i * 3 + (s > 0 ? 1 : 2), 1, .84]); for (const a of [1.85, 2.2]) B.push([sx + s * Math.sin(a) * k, sy + Math.cos(a) * k, sz + .3, s * a, a > 2 ? 3 : 6, 2, .5]); }
```

```glsl
attribute vec3 iO, iD, iC; uniform float uLen; varying vec3 vC, vW; varying vec2 v; void main(){ float L = 125. * uLen, y = position.y; float r = length(iD); vec3 D = iD / r; L *= r; vec3 p = iO + D * L * y, e = normalize(p - cameraPosition), s = normalize(cross(D, e)); float w = mix(.7, 9., y) * (.35 + .65 * r); p += s * position.x * w; v = vec2(position.x, y); vC = iC; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }
```

```glsl
varying vec3 vC, vW; varying vec2 v; void main(){float x = v.x * v.x, a = max(0., exp(-x * 3.4) * .62 + exp(-x * 16.) * .5 - .0207); float f = exp(-v.y * 1.9) * (1. - smoothstep(.45, 1., v.y)) * smoothstep(0., .008, v.y); float n = .74 + .52 * vn(vW.xy * .16 + vec2(uT * .5, -uT * .3)); float near = smoothstep(2., 16., distance(vW, cameraPosition)); gl_FragColor = vec4(vC * a * f * n * uBeam * near * 1.15, 1.); }
```

Each lamp has a flare whose size and brightness depend on how directly it looks at you: `k = pow(max(dot(dir, toCamera), 0.), 10.)`.

## 10. The view from a chair

The photograph is hung on the directions you look in, not on a quad. It is turned and zoomed a little so that the stage sits exactly where it is from the chosen chair, and mirrored on the west side. `test()` stops the look-around where the photograph ends.

```js
const look = { yaw: 0, pitch: 0, ty: 0, tp: 0, min: [0, 0], max: [0, 0], base: new THREE.Quaternion(), mir: false }; const FOCUS = new V3(0, 13, -46);
function seatPose(key, mirror, eye) {
  const c = shot[key], m = mirror ? -1 : 1, sp = FOCUS.clone().sub(c.position), z = clamp(sp.length() / FOCUS.clone().sub(eye).length(), .9, 1.22), sw = FOCUS.clone().sub(eye); sw.x *= m; sp.normalize(); sw.normalize();
  const ya = Math.atan2(sp.x, sp.z) - Math.atan2(sw.x, sw.z), Ry = new THREE.Matrix4().makeRotationY(ya), w1 = sw.clone().applyMatrix4(Ry), ax = new V3().crossVectors(w1, sp), al = ax.length(), Rp = new THREE.Matrix4(); if (al > 1e-5) Rp.makeRotationAxis(ax.divideScalar(al), Math.asin(clamp(al, -1, 1)));
  const inv = new THREE.Matrix4().makeRotationFromQuaternion(c.quaternion).invert(), M = inv.multiply(Rp).multiply(Ry).multiply(new THREE.Matrix4().makeScale(m, 1, 1)), rot = new THREE.Matrix3().setFromMatrix4(M), th = Math.tan(c.fov * RAD / 2), pin = sp.clone().applyQuaternion(c.quaternion.clone().invert());
  const P = { key, rot, pin: new V3(pin.x / -pin.z, pin.y / -pin.z, z), pt: [th * c.aspect, th] };
  // rest direction: the middle of the picture, nudged so the stage is not under the panel
  const fov = key === 'sky' ? (A > 1 ? clamp(53 + (1.78 - A) * 4, 46, 55) : 55) : A > 1 ? clamp(47 + (1.78 - A) * 6, 41, 50) : 52, mid = new V3(0, 0, -1).applyMatrix3(rot.clone().invert()), t0 = mid.normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new V3(), t0, new V3(0, 1, 0)));
  P.fov = fov; P.q = q; const box = meta[key].slice(2), test = (yw, pt) => { const r = q.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), yw)).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), pt)), ty = Math.tan(fov * RAD / 2), tx = ty * A; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]]) { const d = new V3(x * tx, y * ty, -1).applyQuaternion(r).applyMatrix3(rot); if (d.z > -.05) return false; let u = P.pin.x + (d.x / -d.z - P.pin.x) / z, v = P.pin.y + (d.y / -d.z - P.pin.y) / z; u = u / P.pt[0] * .5 + .5; v = .5 - v / P.pt[1] * .5; if (u < box[0] || u > box[2] || v < box[1] || v > box[3]) return false; } return true; };
  const reach = (dx, dy, n = 60) => { let a = 0; while (a < n && test(dx * (a + 1) * .5 * RAD, dy * (a + 1) * .5 * RAD)) a++; return a * .5 * RAD; };
  P.yaw = [-reach(-1, 0), reach(1, 0)]; P.pitch = [-reach(0, -1, 30), reach(0, 1, 30)]; P.rest = A > 1.1 ? [clamp((key === 'sky' ? 6 : W >= 1180 ? -3 : -5.2) * RAD, P.yaw[0], P.yaw[1]), clamp(-1.2 * RAD, P.pitch[0], P.pitch[1])] : [0, clamp(-5 * RAD, P.pitch[0], P.pitch[1])]; P.eye = eye; return P;
}
const lookQ = (P, yw, pt) => P.q.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), yw)).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), pt));
```

A full-screen triangle draws it (`uCam` = camera rotation, `uTan` = tangents of half the field of view):

```glsl
uniform sampler2D uPh, uMk; uniform mat3 uS0, uS1, uS2, uRot, uCam; uniform vec2 uTan, uPT; uniform vec3 uPin, uTint; uniform float uMir, uA, uSway, uGrade; varying vec2 v;
      void main(){ vec3 d = uRot * (uCam * vec3(v * uTan, -1.)); if (d.z > -.02) discard; vec2 p = d.xy / -d.z; p = uPin.xy + (p - uPin.xy) / uPin.z; vec2 uv = p / uPT * .5 + .5; vec2 cl = clamp(uv, vec2(.001), vec2(.999)); float out01 = length((uv - cl) * vec2(2.33, 1.)); uv = cl; vec3 m0 = texture2D(uMk, vec2(uv.x, 1. - uv.y)).rgb;
        float n = vn(uv * vec2(70., 30.)); uv.y += uSway * (m0.r * .0011 + m0.g * .0004) * sin(uT * 6.2 + n * 9.); uv.x += uSway * m0.r * .0008 * sin(uT * 2.1 + n * 12.);
        vec3 c = texture2D(uPh, vec2(uv.x, 1. - uv.y)).rgb, m = texture2D(uMk, vec2(uv.x, 1. - uv.y)).rgb; c = lit(c, uv, m, Shot(uS0, uS1, uS2, 0.), uTint, uT); c *= exp(-out01 * 6.) * uGrade; gl_FragColor = vec4(c, uA); }
```

## 11. Flights

```js
function fly(to, dur, via = [], during, ease = E.fly) {
  const a = current(), P = new THREE.CatmullRomCurve3([a.p, ...via.map(v => v.p), to.p], false, 'centripetal'), T = new THREE.CatmullRomCurve3([a.t, ...via.map(v => v.t), to.t], false, 'centripetal'); flying = 1; drift = 0; P.arcLengthDivisions = 120;
  return tween(dur, (k, raw) => { P.getPoint(k, aim.p); T.getPoint(k, aim.t); aim.fov = mix(a.fov, to.fov, ss(0, 1, k)); during?.(raw, k); }, ease).then(() => { flying = 0; });
}
```

```js
const E = { io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, fly: t => { const a = t * t * t * (t * (t * 6 - 15) + 10); return mix(a, 1 - (1 - t) ** 3, .22 * t); }, out: t => 1 - (1 - t) ** 3, quad: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2 };
```

`fly` moves the eye and the point it looks at on two centripetal Catmull-Rom splines. During every flight the pointer drift is off and motion blur is on.

| Flight | Seconds | How |
|---|---|---|
| Intro | 3.2 | From 90% of the distance and 4° to the side. Photograph at 24% brightness, screens and beams off. At 1.15 s: a flash, screens on in .1 s, beams shoot up in .75 s. |
| Air → block | 1.95 | Straight; focus light on the block from half way. |
| Block → block (from the price list) | 1.7 + distance / 170 | Up and over, looking at the stage in the middle. |
| Block in front of you → chair | 2.3 | Eye 15 m, then 7 m in front of the chair; the gaze sweeps along the stand to the stage. |
| Block seen from behind → chair | 1.75 | Down over the shoulder. |
| Air → floor | 2.35 | Over (26, 46, 74). |
| → skybox | 2.6, or 3.2 from a chair | Over (−32, 84, 98), then down in front of the glass at (−3, 43.5, 82), then **backwards** into the box. The model stays covered by the aerial photograph all the way; hide the pavilion once it is behind you. |
| Back to the air | 1.85 to 2.7 | |

The photograph of the view fades in between 76% and 98% of the flight (70% and 93% for the skybox) and out in the first 26%. If the picture has not arrived yet, wait before taking off, never in the air.

Where the camera stops for a block:

```js
function blockPose(s) {
  const o = new V3(s.out[0], 0, s.out[1]), c = new V3(...s.center), side = new V3(-o.z, 0, o.x), into = airDir().dot(o) > .10, wide = Math.max(1, 1.62 / A) ** .82; s.front = into;
  const lat = s.k === 12 ? 0 : (s.k < 12 ? -1 : 1);                                           // towards the stage
  if (into && s.k <= 4 && !s.tier) { const D = 17 * wide; return { p: c.clone().addScaledVector(o, -Math.cos(.52) * D).addScaledVector(side, lat * -(s.k === 3 ? 9.5 : 6)).add(new V3(0, Math.sin(.52) * D, 0)), t: c.clone().addScaledVector(side, lat * -.6).add(new V3(0, -.6, 0)), fov: 52 }; }  // beside the stage: slip in front of the side screen
  if (into) { const D = (s.tier ? 35 : 27) * wide, el = (s.tier ? 17 : 24) * RAD; return { p: c.clone().addScaledVector(o, -Math.cos(el) * D).addScaledVector(side, lat * -4).add(new V3(0, Math.sin(el) * D, 0)), t: c.clone().add(new V3(0, s.tier ? -1.6 : -1.2, 0)), fov: 42 }; }
  const D = (s.tier ? 27.5 : 25) * wide, el = (s.tier ? 69 : 68) * RAD;                            // from above and behind, looking over the seats to the floor
  return { p: c.clone().addScaledVector(o, Math.cos(el) * D).addScaledVector(side, lat * -2.2).add(new V3(0, Math.sin(el) * D, 0)), t: c.clone().addScaledVector(o, .9).addScaledVector(side, lat * .6).add(new V3(0, 0, 0)), fov: 42 };
}
```

Then check every flight for collisions by stepping through it and comparing the eye with the height of the stands, the screens and the masts.

## 12. The picture

Scene into a half-float target with 4× MSAA and a depth texture. Motion blur from depth, 9 taps, strength .55 in flight and 0 at rest:

```glsl
float n(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      void main(){ float z = min(texture2D(d, v).r, .99995); vec4 w = uInv * vec4(v * 2. - 1., z * 2. - 1., 1.); w /= w.w; vec4 q = uPrev * w; vec2 a = q.xy / q.w * .5 + .5, s = clamp((v - a) * k, vec2(-.07), vec2(.07)); float o = n(gl_FragCoord.xy) - .5; vec3 c = vec3(0.); for (int i = 0; i < 9; i++) c += texture2D(t, v + s * ((float(i) + o) / 8. - .5)).rgb; gl_FragColor = vec4(c / 9., 1.); }
```

Bloom: five halvings (13-tap, soft threshold .62 to 1.5 on the first), four tent-filtered steps up, mixed at .55. Last pass:

```glsl
float h(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      vec3 curve(vec3 x){ return mix(x, 1. - exp(-(x - .72) / .42) * .28, step(.72, x)); }                       // untouched below .72, a soft shoulder above
      void main(){ vec2 q = v - .5; float r = dot(q * vec2(min(uA, 1.8), 1.), q * vec2(min(uA, 1.8), 1.)); vec2 ca = q * r * .0022; vec3 c = vec3(texture2D(t, v + ca).r, texture2D(t, v).g, texture2D(t, v - ca).b);
        c += texture2D(b, v).rgb * uBloom; c *= 1. - r * .34; c = c * uFade + uFlash; c = curve(max(c, 0.)); c = pow(c, vec3(1. / 2.2)); c += (h(v * uPx + fract(uT) * 61.) - .5) * (.018 + .02 * (1. - c.g)) * uGrain; gl_FragColor = vec4(c, 1.); }
```

Photographs must never cost a frame. Unpack them in a worker into 20 strips of raw pixels, upload one strip per frame into immutable storage, then build the mipmaps:

```js
export class PhotoTex {
  constructor(gfx, w, h) { const gl = this.gl = gfx.r.getContext(); this.r = gfx.r; this.w = w; this.h = h; this.gltex = gl.createTexture(); this.lv = Math.floor(Math.log2(Math.max(w, h))) + 1; gfx.r.state.bindTexture(gl.TEXTURE_2D, this.gltex); gl.texStorage2D(gl.TEXTURE_2D, this.lv, gl.SRGB8_ALPHA8, w, h); const p = (a, b) => gl.texParameteri(gl.TEXTURE_2D, a, b); p(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); p(gl.TEXTURE_MAG_FILTER, gl.LINEAR); p(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); p(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); gfx.r.state.unbindTexture(); this.tex = new THREE.ExternalTexture(this.gltex); this.key = null; this.jobs = []; this.ready = false; }
  // strips from top to bottom: raw pixels, or ImageBitmaps
  put(key, strips) { this.key = key; this.ready = false; let y = 0; this.jobs = strips.map(b => { const j = [b, y]; y += b.height; return j; }); this.jobs.push('mip'); }
  step() {
    const j = this.jobs.shift(); if (!j) return false; const gl = this.gl; this.r.state.bindTexture(gl.TEXTURE_2D, this.gltex);
    if (j === 'mip') { gl.generateMipmap(gl.TEXTURE_2D); this.ready = true; } else { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); if (j[0].px) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, j[1], this.w, j[0].height, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(j[0].px)); else { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, j[1], gl.RGBA, gl.UNSIGNED_BYTE, j[0]); j[0].close(); } }
    this.r.state.unbindTexture(); return true;
  }
}
export async function loadStrips(url, w, h, n = 20) {
  const blob = await (await fetch(url)).blob(); try { return await unpack(blob, w, h, n); } catch { /* below */ }
  const H = Math.ceil(h / n), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, all = await createImageBitmap(blob, o), out = []; for (let y = 0; y < h; y += H) out.push(await createImageBitmap(all, 0, y, w, Math.min(H, h - y), o)); all.close(); return out;
}
```

`js/decode.js`, the worker (without `OffscreenCanvas`, cut `ImageBitmap`s on the page instead):

```js
// Runs in a worker: unpacks a photograph away from the page and hands it back as strips of raw pixels.
onmessage = async ({ data: { id, blob, w, h, n } }) => {
  try {
    const all = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), H = Math.ceil(h / n), x = new OffscreenCanvas(w, H).getContext('2d', { alpha: false, willReadFrequently: true }), out = [];
    for (let y = 0; y < h; y += H) { const k = Math.min(H, h - y); x.drawImage(all, 0, -y); out.push({ height: k, px: x.getImageData(0, 0, w, k).data.buffer }); }
    all.close(); postMessage({ id, out }, out.map(o => o.px));
  } catch (e) { postMessage({ id, error: String(e) }); }
};
```

Two such textures hold seat views: the one on screen and the next one.

## 13. The interface

Type: Archivo only. Names and numbers at weight 800, width 118–125%, letter-spacing −.02 to −.055em; text 13–16 px, weight 500–700. Ink `#fff6ee`, soft ink at 66%, night `#07050c`, one accent `#ff6a3d` for the logo, the current step and the buy button. Panels: `rgba(11, 7, 17, .74)`, radius 16–24 px, no border, no blur filter.

- **Top left:** a small sun whose rays turn slowly, "Vera Comet", "Loud Weather Tour". **Top centre:** Section, Seats, Ticket as a pill; done steps get a green tick. **Top right:** date, place, language button.
- **Left:** price per ticket, seven lines with a colour chip. It stays on screen, marks where you are, and a click flies to the best block of that price.
- **Label:** follows the pointer with a slight delay, 3 px line in the price colour.
- **Bottom bar in a block:** huge block number, name, the picked seats and their price, seats left, a 1–6 stepper, "Best 2 here", "Back to the stadium".
- **Panel in a chair:** bottom right, 318 px. Number at 66 px, row, seats, one sentence about the view, distance to the stage, angle, height, price, the orange button, "Other seats", "Back to the stadium".
- **Ticket:** gradient `#ffb35c → #ff6a3d → #ff4f7e → #9a6bff`, two punched holes, a barcode of random bars, a sheen that follows the pointer. It unfolds from its top edge. The skybox ticket is dark violet.
- Leave the bottom right corner free (200 × 46 px).

Blocks 101 and 119 look at the back of a side screen: they are sold out, and say so.

Every word, in both languages (`?lang=fr` or the button):

```js
en: {
    tour: 'Loud Weather Tour', s1: 'Section', s2: 'Seats', s3: 'Ticket', date: 'Sat 19 June 2027', place: 'Larkmoor Stadium, doors 18:30', legend: 'Price per ticket', other: 'FR', otherName: 'Français',
    kind: { side1: 'Lower side', end1: 'Lower end', floor: 'Floor, standing', side2: 'Upper side', end2: 'Upper end', partial: 'Partial view', sky: 'Skybox' },
    tier: ['Lower tier', 'Upper tier'], section: 'Section', row: 'Row', seats: (a, b) => a === b ? `seat ${a}` : `seats ${a} to ${b}`, left: n => `${n} left`, each: 'each', forN: n => `for ${n}`, metres: n => `${n} m`,
    say: { l12: 'Dead centre, eye level with the sun.', l10: 'Almost centre, with the runway straight ahead.', l8: 'Lower corner. The whole runway in one look.', l6: 'Side-on and close. You can read the setlist.', l5: 'Front corner. The stage fills your view.', l3: 'Right beside the stage, screens at an angle.', u12: 'High and centred, for the full light show.', u10: 'The whole stadium, then the stage.', u8: 'Upper corner, all three screens in view.', u6: 'Above the runway, looking down on it.', u5: 'Upper side, right over the band.', u3: 'Over the wing. One screen is hidden.', pit: 'Standing, eight metres from the runway.', sky: 'Glass front, your own bar, the whole bowl below.' },
    hintAir: 'Hover a section, then click to go in', hintAirT: 'Tap a section to go in', hintSeat: 'Drag to look around', noGL: 'This page needs WebGL 2. Try another browser.', dive: 'Click to go in', sit: 'Click to sit here',
    free: 'Free', sold: 'Sold', gone: 'Sold out', yours: 'Your pick', best: n => n === 1 ? 'Best seat here' : `Best ${n} here`, back: 'Back to the stadium', change: 'Other seats', nSeats: n => `${n} <u>${n > 1 ? 'seats' : 'seat'}</u>`, fewer: 'One seat fewer', more: 'One seat more',
    d1: 'To the stage', d2: 'Angle', d3: 'Height', buy: (n, p) => `Get ${n} ticket${n > 1 ? 's' : ''} for $${p}`, hold: 'Holding your seats', going: 'You’re in', admit: 'Sat 19 June 2027, doors 18:30', up: 'Move up to the skybox', skyIn: 'Welcome upstairs', skyBox: 'Skybox 4, south rim', fine: 'Concept site. Nothing is sold or charged.', floorT: 'Floor', floorS: 'Standing, any spot', skyT: 'Sky', guests: n => `${n} guest${n > 1 ? 's' : ''}`, zoneGo: 'Click to stand there', price: p => `$${p}`,
  },
  fr: {
    tour: 'Tournée Loud Weather', s1: 'Section', s2: 'Places', s3: 'Billet', date: 'Sam. 19 juin 2027', place: 'Larkmoor Stadium, portes 18 h 30', legend: 'Prix par billet', other: 'EN', otherName: 'English',
    kind: { side1: 'Côté bas', end1: 'Face bas', floor: 'Fosse, debout', side2: 'Côté haut', end2: 'Face haut', partial: 'Vue partielle', sky: 'Loge' },
    tier: ['Tribune basse', 'Tribune haute'], section: 'Section', row: 'Rang', seats: (a, b) => a === b ? `place ${a}` : `places ${a} à ${b}`, left: n => `${n} libres`, each: 'par place', forN: n => `pour ${n}`, metres: n => `${n} m`,
    say: { l12: 'Plein axe, à hauteur du soleil.', l10: 'Presque dans l’axe, l’avancée droit devant.', l8: 'Angle bas. Toute l’avancée d’un seul regard.', l6: 'De côté et tout près. Tu lis la setlist.', l5: 'Angle avant. La scène remplit ta vue.', l3: 'Juste à côté de la scène, écrans de biais.', u12: 'En hauteur, plein axe, pour tout le light show.', u10: 'Tout le stade, puis la scène.', u8: 'Angle haut, les trois écrans en vue.', u6: 'Au-dessus de l’avancée, vue plongeante.', u5: 'Côté haut, juste au-dessus du groupe.', u3: 'Au-dessus de l’aile. Un écran est caché.', pit: 'Debout, à huit mètres de l’avancée.', sky: 'Vitre panoramique, bar privé, tout le stade à tes pieds.' },
    hintAir: 'Survole une section, puis clique pour y entrer', hintAirT: 'Touche une section pour y entrer', hintSeat: 'Glisse pour regarder autour', noGL: 'Cette page a besoin de WebGL 2. Essaie un autre navigateur.', dive: 'Clique pour entrer', sit: 'Clique pour t’asseoir ici',
    free: 'Libre', sold: 'Vendu', gone: 'Complet', yours: 'Ton choix', best: n => n === 1 ? 'La meilleure place' : `Les ${n} meilleures`, back: 'Retour au stade', change: 'Autres places', nSeats: n => `${n} <u>${n > 1 ? 'places' : 'place'}</u>`, fewer: 'Une place de moins', more: 'Une place de plus',
    d1: 'De la scène', d2: 'Angle', d3: 'Hauteur', buy: (n, p) => `Prendre ${n} billet${n > 1 ? 's' : ''}, ${p} $`, hold: 'On garde tes places', going: 'C’est bon !', admit: 'Sam. 19 juin 2027, portes 18 h 30', up: 'Monter en loge', skyIn: 'Bienvenue là-haut', skyBox: 'Loge 4, bord sud', fine: 'Site concept. Rien n’est vendu ni débité.', floorT: 'Fosse', floorS: 'Debout, place libre', skyT: 'Loge', guests: n => `${n} invité${n > 1 ? 's' : ''}`, zoneGo: 'Clique pour y aller', price: p => `${p} $`,
  },
```

## 14. Speed

- Preload the aerial photograph and every module. Behind the loader, compile every shader with `compileAsync`, then draw every kind of object once, a few per frame, and wait for the graphics card with `fenceSync`: compiling alone is not enough, the card prepares a thing the first time it is drawn. While the stadium is still dark, paint bar, panel, ticket and pin once at 1% opacity. The first click then has nothing left to prepare.
- Pixel ratio `min(devicePixelRatio, 1.75)`, 2 on phones. If more than a third of the frames in 1.1 s are late, multiply the resolution by .86, down to .56.
- After the intro, fetch the other photographs one after the other at low priority (three on phones, none with data saver on).

## 15. Phones and access

- Upright: `airp.webp`, the whole stadium fitted in width, its top and bottom fading into the night. The price list becomes a scrolling row at the bottom, labels disappear, a tap on a block goes in, a tap near a seat sits down. The panel is a sheet at the bottom, the stage stays above it.
- Lying on its side: smaller panels, nothing over the stage.
- Keyboard: Tab reaches the price list and a list of all blocks (hidden until focused; focusing a block lifts it), Escape goes one step back.
- `prefers-reduced-motion`: flights are cuts, no drift, no flash.
- The canvas is decorative; every word, price and button is real HTML. Without WebGL 2: the aerial photograph and one sentence.

## 16. Check before you finish

- [ ] The live picture sits exactly on the three white screens in every photograph, and towers cut through it.
- [ ] Freeze the end of a flight: the stage of the model and the stage of the photograph are in the same place while they fade.
- [ ] The wave leaves no holes and no picture on walls the aerial camera could not see.
- [ ] No flight goes through concrete, a screen or a mast.
- [ ] West side blocks: the stage is on the correct side, the text on the panel is not mirrored.
- [ ] The act on the screens does not restart or jump between the air, the model and the photographs.
- [ ] A steady 60 fps on a laptop in every flight, no console errors, no horizontal scroll at 360 px.
