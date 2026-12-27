Build **Evenfall**, the page of an invented residential tower by a river. The whole page is one full-screen, real-time 3D scene. Nothing scrolls.

What the visitor does, in order:

1. **The tower at dusk.** A slender, slowly twisting blade of glass, 292 m high, two leaves that slide past each other with a line of warm light in the gap. Around it a misty blue city, avenues glowing orange, a river with a lit bridge and small boats. Drag to turn, scroll to come closer.
2. **Point at a window.** Any of 3,924. It lights up with a thin frame, and a leader line like on an architect's drawing names it: "Floor 32 Living room".
3. **Click.** One continuous flight of 4.3 s, no cut: across the city, up to the façade, between two mullions, through curtains that part, into the room. The home behind the glass is the real one, and the city stays outside at the height of that floor.
4. **Be at home.** Drag to look, click the floor to walk (or W A S D), click things to use them: sit on the sofa, in an armchair, at the table, at the counter, lie on the bed; turn the lights off, draw the curtains, light the fire, turn the screen on, play the record, open the bedroom, run the tap. A small plan shows where you are.
5. **Outside** flies back out of the window to the tower.

It must run at a steady 60 fps or more. Never fake motion with a low frame rate or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no controls, no loaders, no post-processing library: every material is a `ShaderMaterial`.

Files: `index.html`, `css/style.css`, `js/main.js` (states, camera, flight, pointer, words), `js/plan.js` (tower and city as numbers), `js/air.js` (sky, mist), `js/city.js`, `js/water.js`, `js/river.js` (bridges, boats), `js/tower.js`, `js/flat.js` (the apartment), `js/windows.js` (mullions, panes, curtains), `js/inside.js` (walking, sitting, switching), `js/sound.js`, `js/gfx.js`, `js/copy.js`.

One scene, one camera, metres. Colours are linear; textures are sRGB; the last pass applies the film curve.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/evenfall/` (link to the files or download them into the same paths)

| File | What it is |
|---|---|
| `assets/flat/flat.bin` | The furnished apartment, gzip. Format in section 7. |
| `assets/flat/living-a.webp`, `bed-a.webp`, `door-a.webp` | Baked light of the ceiling lights, RGB. |
| `assets/flat/living-b.webp`, `bed-b.webp`, `door-b.webp` | Three greys stacked top to bottom: lamps, daylight from the windows, fire and screen. |
| `assets/tex/*.webp` | Materials: `floor` (point de Hongrie parquet), `walnut`, `trav` (travertine), `boucle`, `linen`, `leather`, `velvet`, `rug`, and three paintings `art1`, `art2`, `art3`. |
| `assets/facade-a.webp`, `facade-s.webp`, `facade-b.webp` | Eight façade tiles, 4 × 2: daylight colour, light from the street (grey), rooms lit from inside. |
| `assets/sky.webp` | The dusk sky, 4096 × 1792, wraps sideways. |
| `fonts/viaoda.woff2`, `ysabeau-500.woff2`, `ysabeau-600.woff2` | Viaoda Libre for the name, headline and floor numbers; Ysabeau Office for everything small. |

## 3. The plan: `js/plan.js`, complete

A floor is a lens: two arcs of radius 40 m. Only its length changes with height, and it turns one radian from bottom to top. Because the curve of the glass is the same everywhere, one apartment fits behind any window of any floor.

```js
// The tower and the city as plain numbers. Metres everywhere, y is up, the tower stands on 0,0.
export const R = 40, FH = 3.8, NF = 66, BASE = 16, BAY = 1.6, UNIT = 12, TOP = BASE + NF * FH, H = 292;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Plan of a floor: a lens, two arcs of the same radius. Only its length changes with height, and it turns slowly.
export const half = y => { const t = clamp(y / H, 0, 1.04); return t < .34 ? 26 - 4.2 * ((.34 - t) / .34) ** 2 : 26 * (1 - .66 * ((t - .34) / .66) ** 2.5); };
export const turn = y => (y / H - .4) * 1.0;
// a point of a face: s = +1 or -1 (same shape, half a turn apart), q = metres along the arc from its middle, o = metres outwards
export function at(s, q, y, o = 0, v = [0, 0, 0]) {
  const a = half(y), d = Math.sqrt(R * R - a * a), w = q / R, x = s * (R + o) * Math.sin(w), z = s * ((R + o) * Math.cos(w) - d), t = turn(y), c = Math.cos(t), n = Math.sin(t);
  v[0] = x * c + z * n; v[1] = y; v[2] = -x * n + z * c; return v;
}
export const arc = y => R * Math.asin(half(y) / R);                       // half the length of a face at that height
export const floorY = f => BASE + f * FH;
export const bays = f => Math.floor((arc(floorY(f)) + arc(floorY(f + 1))) / 2 / BAY - .35) * 2;                        // windows on one face, always even
// the homes of a face: twelve windows each, bedroom 3, living room 5, dining room and kitchen 4; the right-hand one is mirrored
export const ROOMS = [[0, 3], [3, 5], [8, 4]];
export function homes(f) { const n = bays(f); return n >= 24 ? [{ k: -UNIT, m: false }, { k: 0, m: true }] : n >= UNIT ? [{ k: -UNIT / 2, m: !(f % 2) }] : []; }
export function roomAt(f, k) {                                             // window k (0 = first right of the middle) -> home and room
  const l = homes(f); if (!l.length) return null; let i = l.length > 1 && k >= 0 ? 1 : 0; const u = l[i], b = clamp(k - u.k, 0, UNIT - 1), c = u.m ? UNIT - 1 - b : b, r = c < 3 ? 0 : c < 8 ? 1 : 2, [a, n] = ROOMS[r], first = u.k + (u.m ? UNIT - a - n : a);
  const N = bays(f) / 2, lo = i === 0 && first === u.k ? -N : first, hi = i === l.length - 1 && first + n === u.k + UNIT ? N : first + n;
  return { f, home: i, r, first, n, lo, hi, m: u.m, q0: (u.k + UNIT / 2) * BAY };
}
// where a home sits: origin on the glass at its middle, x to the right seen from outside, z outwards
export function frame(s, f, q0) { const y = floorY(f), p = at(s, q0, y), t = turn(y + FH / 2), a = q0 / R + (s > 0 ? 0 : Math.PI); return { x: p[0], y, z: p[2], ry: a + t }; }

// The river: one function, used here and in the shaders.
export const RW = 92, river = z => -262 + 118 * Math.sin(z * .00125 + 1.15) - 60 * Math.sin(z * .0031 + .4);
export const RIVER = `float riverX(float z){ return -262. + 118. * sin(z * .00125 + 1.15) - 60. * sin(z * .0031 + .4); }
float riverD(vec2 p){ float g = 118. * .00125 * cos(p.y * .00125 + 1.15) - 60. * .0031 * cos(p.y * .0031 + .4); return (p.x - riverX(p.y)) / sqrt(1. + g * g); }`;
export const riverD = (x, z) => { const g = 118 * .00125 * Math.cos(z * .00125 + 1.15) - 60 * .0031 * Math.cos(z * .0031 + .4); return (x - river(z)) / Math.sqrt(1 + g * g); };

// Streets: a grid of uneven steps, turned one way on each bank. Every street: [centre, half width, avenue?]
export const GA = [.36, -.2], SPAN = 3072;
function line(seed, step, wide) { const r = rnd(seed), l = []; let x = -SPAN + 20, n = 0; while (x < SPAN) { const big = n % wide === 0; l.push([x, big ? 19 : 7.5, big]); x += step * (.82 + r() * .42) + (big ? 14 : 0); n++; } return l; }
export const US = line(5, 92, 4), VS = line(11, 74, 5);
// put an avenue on each side of the tower instead of through it
for (const [l, lo, hi] of [[US, -86, 78], [VS, -78, 92]]) { let a = l.reduce((b, s, i) => Math.abs(s[0] - lo) < Math.abs(l[b][0] - lo) ? i : b, 0), b = l.reduce((c, s, i) => Math.abs(s[0] - hi) < Math.abs(l[c][0] - hi) ? i : c, 0); if (b <= a) b = a + 1; l.splice(a, b - a + 1, [lo, 19, true], [hi, 19, true]); }
export const toGrid = (x, z, k) => { const c = Math.cos(GA[k]), s = Math.sin(GA[k]); return [x * c + z * s, -x * s + z * c]; };
export const fromGrid = (u, v, k) => { const c = Math.cos(GA[k]), s = Math.sin(GA[k]); return [u * c - v * s, u * s + v * c]; };
export function table(l) { const n = SPAN, d = new Float32Array(n * 4); let i = 0; for (let k = 0; k < n; k++) { const x = -SPAN + 2 * k + 1; while (i < l.length - 1 && (l[i][0] + l[i][1] + l[i + 1][0] - l[i + 1][1]) / 2 < x) i++; d[k * 4] = l[i][0]; d[k * 4 + 1] = l[i][1]; d[k * 4 + 2] = l[i][2] ? 1 : 0; d[k * 4 + 3] = (i * .618) % 1; } return d; }

// Buildings: boxes of [x, z, angle, width, depth, y0, height, facade, seed]. Facades: 0 balconies, 1 render, 2 curtain wall, 3 stone, 4 panels, 5 slab
export function city() {
  const r = rnd(77), box = [], trees = [], tips = [], lots = [];
  const put = (cx, cz, a, w, d, y0, h, f, s = r()) => box.push([cx, cz, a, w, d, y0, h, f, s]);
  for (const k of [0, 1]) for (let i = 0; i < US.length - 1; i++) for (let j = 0; j < VS.length - 1; j++) {
    const u0 = US[i][0] + US[i][1] + 3, u1 = US[i + 1][0] - US[i + 1][1] - 3, v0 = VS[j][0] + VS[j][1] + 3, v1 = VS[j + 1][0] - VS[j + 1][1] - 3, U = (u0 + u1) / 2, V = (v0 + v1) / 2, [x, z] = fromGrid(U, V, k), D = Math.hypot(x, z), W = u1 - u0, L = v1 - v0;
    if (D > 2700 || W < 20 || L < 20) continue; const rd = riverD(x, z); if (k ? rd > -RW - 30 : rd < RW + 30) continue;
    const g = (a, b) => fromGrid(a, b, k), near = [g(u0, v0), g(u1, v0), g(u0, v1), g(u1, v1)].map(p => Math.abs(riverD(p[0], p[1]))).reduce((a, b) => Math.min(a, b)); if (near < RW + 34) { lots.push([x, z, W, L, 'quay']); for (let t = 0; t < 26; t++) { const p = g(mix(u0, u1, r()), mix(v0, v1, r())); if (Math.abs(riverD(...p)) > RW + 30) trees.push([p[0], p[1], 5 + r() * 5]); } continue; }
    if (D < 74) { lots.push([x, z, W, L, 'plaza']); continue; }
    // how high: low around the tower, a cluster of high-rises to the north-east, another across the water
    const cl = Math.exp(-(((x - 620) / 520) ** 2 + ((z + 1050) / 560) ** 2)) + .8 * Math.exp(-(((x + 900) / 420) ** 2 + ((z + 700) / 620) ** 2)) + .7 * Math.exp(-(((x - 900) / 480) ** 2 + ((z - 700) / 520) ** 2)), cap = D < 190 ? 34 : D < 330 ? 62 : D < 520 ? 112 : 330;
    const p = r(), A = -GA[k], hi = Math.min(cap, 34 + 60 * r() + 215 * cl * (.45 + .75 * r()));
    if (p < .055 && D > 160) { for (let t = 0; t < 26; t++) { const q = g(mix(u0, u1, r()), mix(v0, v1, r())); trees.push([q[0], q[1], 6 + r() * 6]); } lots.push([x, z, W, L, 'park']); continue; }
    if (p < .34 || hi < 40) {                                              // houses around a yard
      const h = Math.min(cap, 14 + r() * 17), t = 12 + r() * 3, f = [1, 3, 1, 4][r() * 4 | 0]; let q = g(U, v0 + t / 2); put(q[0], q[1], A, W, t, 0, h, f); q = g(U, v1 - t / 2); put(q[0], q[1], A, W, t, 0, h + r() * 6 - 3, f);
      q = g(u0 + t / 2, V); put(q[0], q[1], A, t, L - 2 * t, 0, h + r() * 6 - 3, r() < .5 ? f : 1); q = g(u1 - t / 2, V); put(q[0], q[1], A, t, L - 2 * t, 0, h + r() * 6 - 3, r() < .5 ? f : 3); if (r() < .5) { q = g(U, V); put(q[0], q[1], A, W - 2 * t - 16, L - 2 * t - 16, 0, 5 + r() * 5, 4); } else for (let e = 0; e < 4; e++) { q = g(U + (r() - .5) * (W - 34), V + (r() - .5) * (L - 34)); trees.push([q[0], q[1], 6 + r() * 4]); }
      if (D < 1100) for (let e = 0; e < 5; e++) { const a = r() * 4 | 0, c = r() - .5, s = [g(U + c * W * .8, v0 + t / 2), g(U + c * W * .8, v1 - t / 2), g(u0 + t / 2, V + c * L * .6), g(u1 - t / 2, V + c * L * .6)][a], b = box[box.length - (box[box.length - 1][6] < 11 ? 5 : 4) + a]; if (b) put(s[0], s[1], A, 3 + r() * 4, 3 + r() * 4, b[6], 1.6 + r() * 2, 6); }
    } else if (p < .62) {                                                  // slabs in a row
      const n = L > 62 ? 2 : 1, f = [0, 5, 4, 0][r() * 4 | 0], h = Math.min(cap, Math.max(34, hi * .8)); put(...g(U, V), A, W, L, 0, 5 + r() * 2, 4);
      for (let e = 0; e < n; e++) { const v = n > 1 ? mix(v0 + 10, v1 - 10, e) : V, hh = h * (.86 + r() * .28), dd = 13 + r() * 4, q = g(U, v); put(q[0], q[1], A, W - 4 - r() * 14, dd, 0, hh, f); const c = g(U + (r() - .5) * W * .5, v); put(c[0], c[1], A, 9 + r() * 7, 7, hh, 3 + r() * 2.5, 6); if (D < 1100) { const c2 = g(U + (r() - .5) * W * .7, v); put(c2[0], c2[1], A, 3, 3, hh, 2.4, 6); } if (hh > 95) tips.push([q[0], q[1], hh + 6]); }
    } else {                                                               // a high-rise on a base, stepped at the top
      const f = [2, 2, 3, 0, 5][r() * 5 | 0], w = Math.min(W - 8, 22 + r() * 18), d = Math.min(L - 8, 20 + r() * 14), ox = (W - w - 6) * (r() - .5) * .8, oz = (L - d - 6) * (r() - .5) * .8, pod = 8 + r() * 12; put(...g(U, V), A, W, L, 0, pod, [3, 2, 1][r() * 3 | 0]);
      const c = g(U + ox, V + oz), h = Math.max(hi, pod + 20); if (r() < .45 && h > 60) { const h1 = h * (.66 + r() * .16); put(c[0], c[1], A, w, d, 0, h1, f); put(c[0], c[1], A, w * .74, d * .74, h1, h - h1, f); put(c[0], c[1], A, w * .4, d * .5, h, 5, 6); } else { put(c[0], c[1], A, w, d, 0, h, f); put(c[0], c[1], A, w * .55, d * .55, h, 4 + r() * 5, 6); } if (h > 90) tips.push([c[0], c[1], h + 9]);
    }
  }
  // trees along the avenues near the tower and on both banks
  for (const k of [0, 1]) for (const [l, vert] of [[US, 1], [VS, 0]]) for (const [c, hw, big] of l) if (big) for (let t = -1500; t < 1500; t += 8.5) { const q = vert ? fromGrid(c, t, k) : fromGrid(t, c, k), D = Math.hypot(...q); if (D > 1150) continue; const rd = riverD(...q); if (k ? rd > -RW - 24 : rd < RW + 24) continue; const g = toGrid(q[0], q[1], k), o = vert ? VS : US, m = o.reduce((b, s) => Math.min(b, Math.abs(g[vert ? 1 : 0] - s[0]) - s[1]), 99); if (m < 6) continue; for (const e of [-1, 1]) { if (r() < .16) continue; const p = vert ? fromGrid(c + e * (hw - 3.2), t + r() * 3, k) : fromGrid(t + r() * 3, c + e * (hw - 3.2), k); trees.push([p[0], p[1], 5 + r() * 5.5]); } }
  for (const e of [-1, 1]) for (let z = -1500; z < 1500; z += 8) { const g = 118 * .00125 * Math.cos(z * .00125 + 1.15) - 60 * .0031 * Math.cos(z * .0031 + .4), x = river(z) + e * (RW + 7) * Math.sqrt(1 + g * g); if (Math.hypot(x, z) < 1200) trees.push([x, z, 6 + r() * 3]); }
  return { box, trees, tips, lots };
}
```

## 4. Air: sky, mist, the haze over the avenues

Shared by every outdoor shader. `uGlow` is a 512² map of the streets over 6144 m (avenues 1, small streets .09, both quays .8, blurred with two 3-tap box passes), computed at start.

```glsl
uniform sampler2D uSky, uGlow; uniform float uT, uFog, uSkyK;
const vec3 LAMP = vec3(1., .37, .072);
float h21(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
vec3 skyAt(vec3 d, float lod){ float u = atan(d.z, d.x) * .31830989 + uT * .0002, v = pow(max(asin(clamp(d.y, -1., 1.)) * .63661977, 0.), .8); return textureLod(uSky, vec2(u, 1. - clamp(v * .97 + .02, .012, .985)), lod).rgb * uSkyK; }
vec3 horizon(vec3 d){ return skyAt(vec3(d.x, .05 + max(d.y, 0.) * .8, d.z), 6.); }
float glowAt(vec2 p){ return texture2D(uGlow, p / 6144. + .5).r; }
// mist: thick near the ground and again above the low cloud; the lamps light it from below
vec3 air(vec3 col, vec3 p){
  vec3 v = p - cameraPosition; float D = length(v); vec3 d = v / D; float a = exp(-max(cameraPosition.y, 0.) / 120.), b = exp(-max(p.y, 0.) / 120.), k = (p.y - cameraPosition.y) / 120., I = abs(k) < 1e-3 ? a : (a - b) / k;
  float puff = .55 + .9 * vn(p.xz * .0016 + vec2(uT * .004, p.y * .003)), far = D / 2300., tau = (D * (.00011 + .00062 * I * puff + .0011 * smoothstep(170., 420., p.y) * smoothstep(300., 1300., D)) + far * far * .95) * uFog, f = 1. - exp(-tau);
  vec3 m = p - v * .16; float g = (glowAt(p.xz) * exp(-max(p.y, 0.) / 15.) + .45 * glowAt(m.xz) * exp(-max(m.y, 0.) / 24.)) * (1. - exp(-D * .0016)) * exp(-tau * .7);
  return mix(col, horizon(d), f) + LAMP * g * .42 * uFog;
}
```

## 5. The city

**Buildings.** 9,700 boxes from `city()`, one instanced draw. Side faces get their windows in metres so that every façade holds a whole number of bays. The eight tiles go into two `DataArrayTexture`s: A = daylight colour with the street light in alpha, B = the rooms. Each window switches on by its own random number; when windows get smaller than a pixel, blend to the average, or the city will flicker.

```glsl
attribute vec4 iA, iB; attribute float iS; varying vec3 vW, vN; varying vec2 vUv; varying vec4 vI; flat varying ivec2 vF;
      const vec4 BAYS[7] = vec4[7](vec4(3.6, 3., 18., 18.), vec4(3., 3., 18., 18.), vec4(1.5, 3.9, 18., 19.5), vec4(3., 3.8, 18., 19.), vec4(3.6, 3., 18., 18.), vec4(3.6, 3., 18., 18.), vec4(3.6, 3., 18., 18.));
      void main(){ int k = int(iB.w + .5); vec3 s = vec3(iB.x, iB.z, iB.y), l = position * s; float c = cos(iA.z), n = sin(iA.z); vec3 w = vec3(l.x * c + l.z * n + iA.x, l.y + iA.w, -l.x * n + l.z * c + iA.y); vN = vec3(normal.x * c + normal.z * n, normal.y, -normal.x * n + normal.z * c);
        vec4 t = BAYS[k]; bool sx = abs(normal.x) > .5; float L = sx ? iB.y : iB.x, a = sx ? position.z * -sign(normal.x) : position.x * sign(normal.z), nb = max(1., floor(L / t.x + .5)), nf = max(1., floor(iB.z / t.y + .5));
        vUv = normal.y > .5 ? w.xz : vec2((a + .5) * nb * t.x + floor(iS * 37.) * t.x * (sx ? 1. : 3.), position.y * nf * t.y + floor(iS * 91.) * t.y); vI = vec4(iS, iA.w, position.y * iB.z, iB.z); vF = ivec2(k, normal.y > .5 ? 1 : 0); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }

// fragment
precision highp sampler2DArray; uniform sampler2DArray uA, uB; uniform vec3 uSun; varying vec3 vW, vN; varying vec2 vUv; varying vec4 vI; flat varying ivec2 vF; 
      const vec4 BAYS[7] = vec4[7](vec4(3.6, 3., 18., 18.), vec4(3., 3., 18., 18.), vec4(1.5, 3.9, 18., 19.5), vec4(3., 3.8, 18., 19.), vec4(3.6, 3., 18., 18.), vec4(3.6, 3., 18., 18.), vec4(3.6, 3., 18., 18.));
      void main(){ vec3 n = normalize(vN), d = normalize(vW - cameraPosition), col; float glow = glowAt(vW.xz + n.xz * 14.), up = vW.y;
        vec3 tint = mix(vec3(.80, .86, .95), vec3(1.08, 1., .9), fract(vI.x * 17.3)) * (.62 + .6 * fract(vI.x * 53.7));
        vec3 amb = skyAt(vec3(n.x * .5, .75, n.z * .5), 7.) * (.72 + .28 * n.y) + skyAt(normalize(vec3(uSun.x, .08, uSun.z)), 6.) * max(dot(n, uSun), 0.) * .5;
        if (vF.y == 1) { vec4 r = texture(uA, vec3(vUv / 24., 7.)); vec2 e = abs(fract(vUv / 24.) - .5); col = r.rgb * amb * 1.25 * tint * (.8 + .4 * vn(vUv * .08)); col += r.rgb * LAMP * glow * exp(-up / 16.) * .35; }
        else { int k = vF.x; vec4 t = BAYS[k]; bool shop = vI.y < .5 && vI.z < 5.4 && vI.w > 9. && k < 6; vec2 uv = shop ? vec2(vUv.x / 24., vI.z / 5.4) : vUv / t.zw; float L = shop ? 6. : float(k); vec4 a = texture(uA, vec3(uv.x, 1. - uv.y, L)), b = texture(uB, vec3(uv.x, 1. - uv.y, L));
          float can = mix(.42, 1., smoothstep(-6., 46., up)); col = a.rgb * tint * amb * 2.3 * can;
          col += a.a * tint * LAMP * (glow * 1.25 * exp(-up / 17.) + .035 * glow);
          vec2 cs = shop ? vec2(6., 5.4) : k == 2 ? vec2(6., 3.9) : t.xy, c = shop ? vec2(floor(vUv.x / 6.), 0.) : floor(vUv / cs); vec2 px = fwidth(vUv / cs); float lod = max(px.x, px.y), far = smoothstep(.3, 1., lod); vec2 r = h22(c + vI.x * 311.), r2 = h22(c.yx + vI.x * 97. + 5.);
          float p = shop ? .7 : k == 2 ? .17 : .15, on = step(r.x, p); if (k == 2) { float fl = h21(vec2(c.y, vI.x * 71.)); p = fl < .16 ? .8 : .05; on = step(r.x, p); }
          on = mix(on * (.35 + 1.1 * r2.x), p * .8, far); vec3 warm = mix(vec3(1., .55, .22), vec3(1., .78, .5), r.y); if (r2.y > .84) warm = vec3(.62, .82, 1.); if (k == 2) warm = mix(vec3(1., .84, .62), vec3(.8, .92, 1.), r.y); warm = mix(warm, vec3(1., .68, .38), far);
          col += b.rgb * warm * on * (shop ? 2.6 : 2.1);
          float gl = smoothstep(.03, .2, dot(b.rgb, vec3(.33))) * (1. - on * .6), fr = pow(clamp(1. - dot(n, -d), 0., 1.), 4.); vec3 rf = reflect(d, n); col += gl * (k == 2 ? .5 : .16) * (.18 + .82 * fr) * skyAt(normalize(vec3(rf.x, abs(rf.y) + .05, rf.z)), 5.);
        }
        gl_FragColor = vec4(air(col, vW), 1.); }
```

**Ground.** One plane; streets, crossings, lamp pools and moving cars come from the fragment shader. `uStreets` is a 3072 × 2 float texture from `table(US)` and `table(VS)`.

```glsl
uniform highp sampler2D uStreets; vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, -p.x * s + p.y * c); }
vec4 street(float x, int row){ return texelFetch(uStreets, ivec2(clamp(int((x + 3072.) * .5), 0, 3071), row), 0); }
float dt(vec2 d, vec2 r, vec2 px){ vec2 s = r * r + px * px * .5; vec2 e = d * d / s; return exp(-e.x - e.y) * (r.x * r.y) / sqrt(s.x * s.y); }
      // one street seen in its own axes: a = along, c = across from its middle
      vec4 road(float a, float c, vec4 s, float gate, inout vec3 li, vec2 px, float id){ float hw = s.y, ac = abs(c), big = s.z, side = big > .5 ? 5.4 : 2.4, as = hw - side, in1 = smoothstep(px.y, -px.y, ac - as); vec3 al = mix(vec3(.105, .104, .10), vec3(.036, .037, .04), in1);
        float w = max(px.y, .07), dash = smoothstep(.4, .6, abs(fract(a / 9.) - .5) * 2.), mark = big > .5 ? smoothstep(w + .08, .02, abs(abs(c) - 5.2)) * dash * .5 + smoothstep(w + .1, .02, abs(ac - .35)) * .5 + smoothstep(w + .08, .02, abs(ac - 9.)) * dash * .5 : smoothstep(w + .06, .02, ac) * dash * .3; al += mark * gate * .22 * in1 * smoothstep(3., .6, px.y / .14 * .25);
        float per = big > .5 ? 27. : 34., la = (fract(a / per + .5) - .5) * per, lc = ac - (hw - (big > .5 ? 4.6 : 1.9)), hh = big > .5 ? 81. : 49., e = la * la + lc * lc, pool = hh * 9. / pow(hh + e, 1.5); li += LAMP * pool * (big > .5 ? 9. : 1.6);
        if (big > .5 && ac < 13. && gate > .01) for (int i = 0; i < 1; i++) { float ln = floor((ac - .5) / 3.3), lc2 = (ln + .5) * 3.3 + .5, dir = sign(c), sp = 9. + 4. * h21(vec2(ln, id)) + ln * -1.2, x = a * dir * -1. - uT * sp + 400. * h21(vec2(id, ln + dir * 7.)), gap = 21., k = floor(x / gap), hc = h21(vec2(k, ln * 3. + dir + id * 9.)); if (hc < .62) { float xx = (fract(x / gap) - .5) * gap + (h21(vec2(k, 4.)) - .5) * 9., y = c * dir - lc2; vec2 pp = vec2(max(px.x, .01), max(px.y, .01));
            float body = smoothstep(2.4 + pp.x, 2.2, abs(xx)) * smoothstep(1. + pp.y, .85, abs(y)); al = mix(al, mix(vec3(.02), vec3(.09), step(.6, fract(hc * 13.))), body); float yy = abs(y) - .62; vec3 W = mix(vec3(1., .86, .66), vec3(.9, .95, 1.), step(.5, fract(hc * 31.)));
            li += gate * (W * (dt(vec2(xx - 2.35, yy), vec2(.35, .28), pp) * 60. + dt(vec2(xx - 6.5, y), vec2(4.2, 1.5), pp) * 5.) + vec3(1., .05, .02) * (dt(vec2(xx + 2.35, yy), vec2(.3, .28), pp) * 26. + dt(vec2(xx + 4.6, y), vec2(2.4, 1.2), pp) * 1.6)); } }
        return vec4(al, 1.); }
      void main(){ vec2 p = vW.xz; float rd = riverD(p); if (abs(rd) < 92.) discard; float ga = rd > 0. ? .36 : -.2; vec2 g = rot(p, ga); vec4 su = street(g.x, 0), sv = street(g.y, 1); float du = g.x - su.x, dv = g.y - sv.x; vec2 px = max(fwidth(g), .001); float R = length(p), qd = abs(rd) - 92.;
        vec3 al = vec3(.045, .047, .046) * (.7 + .6 * vn(g * .11)), li = vec3(0.); bool iu = abs(du) < su.y, iv = abs(dv) < sv.y; float open = step(78., R) * step(24., qd);
        float gu = smoothstep(sv.y - 1., sv.y + 3., abs(dv)) , gv = smoothstep(su.y - 1., su.y + 3., abs(du));
        if (open > .5) { if (iu) al = road(g.y, du, su, iv ? .0 : 1., li, px.yx, su.w).rgb; if (iv) { vec3 a2 = road(g.x, dv, sv, iu ? .0 : 1., li, px, sv.w + 3.).rgb; al = iu ? min(al, a2) : a2; }
          if (iu && iv) { al = vec3(.036, .037, .04); } else { float z = iu ? abs(dv) - sv.y : iv ? abs(du) - su.y : 99., c = iu ? du : dv, hw = iu ? su.y - (su.z > .5 ? 5.4 : 2.4) : sv.y - (sv.z > .5 ? 5.4 : 2.4); if (z > .8 && z < 4. && abs(c) < hw) al += .17 * smoothstep(.2, .3, abs(fract(c / 1.1) - .5)) * smoothstep(.8, .2, (iu ? px.x : px.y)); } }
        if (qd < 24.) { al = mix(vec3(.10, .095, .088), vec3(.05, .05, .052), step(9., qd) * step(qd, 20.)); float a = p.y, la = (fract(a / 24. + .5) - .5) * 24., lc = qd - 7.; li += LAMP * 700. / pow(70. + la * la + lc * lc, 1.5) * 7.; }
        if (R < 78.) { float an = atan(p.y, p.x), ring = abs(fract(R / 6.) - .5) * 6., pw = max(fwidth(R), .05); al = vec3(.13, .125, .118) * (.85 + .3 * h21(floor(vec2(R / 6., an * floor(R / 6.) * 2.)))); al *= 1. - .35 * smoothstep(pw + .05, 0., abs(fract(R / 6. + .5) - .5) * 6.); li += vec3(1., .7, .42) * (2.6 * exp(-max(R - 22., 0.) / 13.) + .25); float bed = smoothstep(.5, .0, abs(R - 58.) - 5.) * step(.36, abs(fract(an * 1.2732) - .5) * 2.); al = mix(al, vec3(.02, .028, .014) * (.6 + .9 * vn(p * .9)), bed); for (int i = 0; i < 16; i++) { float a = (float(i) + .5) * .3927; vec2 q = p - vec2(cos(a), sin(a)) * 50.; li += vec3(1., .66, .36) * 2.2 / (1. + dot(q, q) * .12); } }
        vec3 col = al * (skyAt(vec3(0., 1., 0.), 7.) * mix(.55, 1., open) + li + LAMP * glowAt(p) * .5); gl_FragColor = vec4(air(col, vW), 1.); }
```

The 78 m around the tower are a paved circle with rings, sixteen warm lights and beds with trees. Trees: instanced icospheres (detail 2), every vertex pushed by .66 to 1.24, along avenues and quays. Street lamps and slow red beacons on the high roofs: additive points, at least 2.2 px wide, dimmed by the square of what they gained.

**River.** At y = −4.4. Mirror the camera, draw the scene at half size with the near plane laid on the water, then:

```glsl
void main(){ vec3 d = vW - cameraPosition; float D = length(d); d /= D; vec2 p = vW.xz; float a = 1. / (1. + D * .0022); vec2 w = vec2(vn(p * .22 + uT * vec2(.35, .2)) + .6 * vn(p * .61 - uT * vec2(.3, .42)), vn(p * .24 + 31. - uT * vec2(.28, .3)) + .6 * vn(p * .57 + 9. + uT * vec2(.4, .1))) - .8; vec3 n = normalize(vec3(w.x * .085 * a, 1., w.y * .085 * a));
      float cs = max(dot(-d, n), 0.), F = .02 + .98 * pow(1. - cs, 5.); F = min(F * 1.25 + .015, .9); vec2 uv = vP.xy / vP.w; vec3 c = vec3(0.); float s = 0.; for (int i = 0; i < 9; i++) { float k = float(i) / 8. - .5, e = 1. - abs(k) * 1.5; vec2 o = vec2(w.x * .010, w.y * .016 + k * .11 * (.35 + cs)); c += texture2D(uR, clamp(uv + o * (.45 + a), .002, .998)).rgb * e; s += e; } c /= s;
      c = mix(skyAt(reflect(d, vec3(0., 1., 0.)), 5.), c, uOn); vec3 col = vec3(.010, .017, .019) * (.7 + .5 * vn(p * .02)) + c * F; gl_FragColor = vec4(air(col, vW), 1.); }
```

Two bridges at z = −468 and 512: a deck rising to 8.8 m, two leaning arches 38 m high with hangers, a line of light on each arch and along the parapets. Seven boats with lit cabins, 3 to 5 m/s.

## 6. The tower

Geometry from `at(face, q, y, out)`: per floor a bronze band (.6 m, profile sticking out .4 m), one glass quad per window, mullions as real geometry only when the camera is within 170 m (further away the glass shader draws them, filtered). Each face runs 2.5 m past the seam as a fin with two lines of light; the short end of the other face carries a third line that lights the inside of the fin. Lines of light never get thinner than .75 px: widen them in the vertex shader and divide the brightness. Above the last floor the faces go on as lit glass, cut on a slope, so two points form at the top. Lobby 16 m high with a canopy.

Every quad of glass knows its place in the home behind it: `aq` = x in the home, height in the storey, mirrored or not, room; `as` = random, floor, window, face. The rooms are not faked: two cube pictures taken inside the real apartment (section 7) are looked up with a box projection, so parallax is right through every window. `uHover` = face, floor, first window, end; `uOpen` is the same for the home being entered.

```glsl
float inside(vec4 u){ return step(abs(u.x - vS.w), .5) * step(abs(u.y - vS.y), .5) * step(u.z - .5, vS.z) * step(vS.z, u.w - .5); }
    void main(){ if (uOpenK > .001 && inside(uOpen) > .5 && h21(gl_FragCoord.xy + fract(uT) * 57.) < uOpenK) discard;
      vec3 n = normalize(vN), d = normalize(vW - cameraPosition), T = normalize(cross(vec3(0., 1., 0.), n)); float cs = clamp(dot(n, -d), .02, 1.); if (dot(n, d) > 0.) { gl_FragColor = vec4(air(vec3(.012), vW), 1.); return; }
      float ty = vQ.w, mir = ty < 3.5 ? vQ.z : 1.; vec3 p = vec3(vQ.x, vQ.y, 0.), v = vec3(dot(d, T) * mir, d.y, dot(d, n)); v = vec3(v.x >= 0. ? max(v.x, 1e-4) : min(v.x, -1e-4), v.y >= 0. ? max(v.y, 1e-4) : min(v.y, -1e-4), min(v.z, -1e-3)); float hs = fract(vS.x) * 2., rs = floor(vS.x) / 64., hv = inside(uHover) * uHoverK;
      vec3 warm = mix(vec3(1., .80, .60), vec3(1., .98, .92), fract(hs * 7.7)), room = vec3(0.); float lit = 0.;
      if (ty < 2.5) { // a home: its real rooms, seen through six pictures taken from inside
        lit = step(hs, .40) * step(rs, .78); vec3 lo = ty < .5 ? vec3(-9.6, 0., -5.2) : vec3(-4.8, 0., -8.6), hi = ty < .5 ? vec3(-4.94, 3.1, 0.) : vec3(9.6, 3.1, 0.), c = ty < .5 ? vec3(-7.2, 1.55, -2.2) : vec3(1.3, 1.5, -3.2); vec3 s0 = vec3(clamp(p.x, lo.x + .02, hi.x - .02), clamp(p.y - .28, .02, 3.08), 0.); vec3 m = max((hi - s0) / v, (lo - s0) / v); vec3 q = s0 + v * max(min(m.x, min(m.y, m.z)), 0.) - c; float ld = 1.2; room = (ty < .5 ? textureLod(uBed, q, ld).rgb : textureLod(uLiving, q, ld).rgb) * uCube * 1.15;
        float on = max(lit, hv), tv = step(.88, fract(rs * 7.7)) * (1. - on); room *= warm * mix(.035, 1., on) * uDim; room += vec3(.25, .45, .9) * .08 * tv * (.6 + .4 * vn(vec2(uT * 2.3, rs * 90.)));
        float cr = h21(vec2(floor((vS.z + 100.) / 3.), vS.x * 3.1)), cl = step(cr, .30), fold = .74 + .26 * sin(vQ.x * 31. + 2. * sin(vQ.x * 7.)); vec3 cur = mix(vec3(.05, .056, .06) * fold, warm * vec3(1., .74, .48) * .50 * fold * (.7 + .3 * vQ.y / 3.4), on) + skyAt(vec3(0., 1., 0.), 7.) * .035; room = mix(room, cur, cl * .88 * (1. - hv * .8));
      } else if (ty < 4.5) { float Wd = 12.8, Hc = ty > 3.5 ? 15.4 : 3.56, Dp = ty > 3.5 ? 11. : 6.6; vec3 tt = vec3((v.x > 0. ? Wd - p.x : -p.x) / v.x, (v.y > 0. ? Hc - p.y : -p.y + .06) / v.y, -Dp / v.z); float t = max(min(tt.x, min(tt.y, tt.z)), 0.); vec3 q = p + v * t; lit = ty > 3.5 ? 1. : step(hs, .3); vec3 wall = vec3(.58, .52, .45);
        if (tt.y <= t) room = v.y > 0. ? vec3(.86, .80, .72) * (1. + .9 * exp(-pow(max(abs(q.x - Wd * .5) - Wd * .28, abs(-q.z - Dp * .5) - Dp * .25), 2.) * 3.)) : vec3(.27, .17, .10) * (.75 + .25 * step(.5, fract(q.x * 3. + floor(-q.z) * .5))); else if (tt.x <= t) room = wall * (.7 + .35 * q.y / Hc) * (.8 + .3 * exp(q.z * .3)); else room = wall * (.62 + .45 * q.y / Hc); if (ty > 3.5) room *= vec3(1.25, .98, .70) * (.65 + .8 * exp(-q.y * .15)); room *= vec3(1., .72, .44) * 1.6 * mix(.045, 1., lit) * uDim;
      } else { float y = vQ.y; room = vec3(1., .69, .38) * (1.15 * exp(-y / 6.) + .10) * (.8 + .2 * sin(vQ.x * 3.)); lit = 1.; }
      vec2 id = vec2(vS.z + vS.w * 50., vS.y); vec2 jt = (h22(id) - .5) * .011; vec2 lc = vec2(fract(vQ.x / 1.6) - .5, vQ.y / 3.8 - .5); vec3 nn = normalize(n + T * (jt.x + lc.x * .006) + vec3(0., jt.y + lc.y * .006, 0.)); vec3 rf = reflect(d, nn); float fr = .10 + .9 * pow(1. - cs, 5.); vec3 env = textureLod(uEnv, rf, .6).rgb;
      vec3 col = room * (1. - fr) * .92 + env * fr * vec3(.92, .98, 1.) * 1.5 + env * .07;
      vec2 px = vec2(length(vec2(dFdx(vQ.x), dFdy(vQ.x))), length(vec2(dFdx(vQ.y), dFdy(vQ.y)))); float per = ty > 4.5 ? vQ.z / 24. : 1.6, mx = abs(fract(vQ.x / per + .5) - .5) * per, hw = .045, cov = clamp((hw + px.x * .5 - mx) / max(px.x, .02), 0., 1.) * min(1., 2. * hw / max(px.x, .001)); cov *= uBars; col = mix(col, vec3(.10, .078, .06) * skyAt(vec3(0., 1., 0.), 7.) * 1.3, cov); if (ty > 3.5 && ty < 4.5) { float my = min(abs(vQ.y - 5.3), abs(vQ.y - 10.6)); col = mix(col, vec3(.02), smoothstep(.16 + px.y, .10, my)); }
      if (hv > .001) { float fx = mir > 0. ? fract(vQ.x / 1.6) * 1.6 : 1.6 - fract(vQ.x / 1.6) * 1.6; float el = min(min((vS.z - uHover.z) * 1.6 + fx, (uHover.w - vS.z) * 1.6 - fx), min(vQ.y - .26, 3.5 - vQ.y)); float w = max(.07, px.y * 1.5); col += vec3(1., .82, .58) * hv * (smoothstep(w * 1.6, w * .6, el) * 2.6 + .06); }
      gl_FragColor = vec4(air(col, vW), 1.); }
```

`uEnv`: a 512² cube of the city, taken once from the middle of the tower, 120 m up, tower and water hidden. Bronze: `vec3(.125, .096, .074)`, the same cube at mip 4.5, light from the seam falling off across the fin.

## 7. The apartment

`flat.bin`: gunzip with `DecompressionStream('gzip')`; `uint32` length, then JSON, then data. Each mesh: `g` group (`living`, `bed`, `door`), `m` material, `n` vertices, `i` indices, byte offsets into the data for `p` (uint16 × 4, normalised, box `lo`–`hi`), `nr` (int8 × 4), `u` (uint16 × 2, metres between `ulo` and `uhi`), `l` (uint16 × 2, light map) or `c` (uint16 × 4 ÷ 65535 × 4, light per vertex, for plants), `ix` (uint16, or uint32 when `w` is 4). Axes: x to the right seen from outside, y up, z outwards, glass at z = 0 bulging out: `z = -(40 - sqrt(1600 - x²))`.

Put `position = lo`, `scale = hi − lo` on each mesh; light everything in the axes of the home (`uInv` × world position), so the same maps work on any floor, turned or mirrored.

Materials, `[sRGB colour, roughness, metal, texture, tile width, tile height, kind]`:

```js
const MAT = { plaster: [c(.80, .755, .69), .95, 0], ceiling: [c(.86, .83, .78), .98, 0], floor: [c(1, 1, 1), .36, 0, 'floor', 1.68, 1.8215, 5], walnut: [c(1, 1, 1), .45, 0, 'walnut', 1, 2], oak: [c(1, .975, .95), .5, 0, 'walnut', .8, 1.6], trav: [c(1, 1, 1), .42, 0, 'trav', 2.1, 2.1], dark: [c(.075, .07, .066), .8, 0], iron: [c(.10, .095, .092), .45, .3], black: [c(.03, .03, .032), .16, 0], bronze: [c(.26, .20, .155), .45, .8], brass: [c(.80, .60, .33), .26, 1], steel: [c(.62, .62, .61), .3, 1],
  velvet: [c(.20, .30, .265), .85, 0, 'velvet', .6, .6, 1], boucle: [c(1, 1, 1), .95, 0, 'boucle', .2, .2, 1], leather: [c(.52, .285, .145), .42, 0, 'leather', .45, .45], rust: [c(.62, .27, .17), .9, 0, 'linen', .14, .14, 1], ochre: [c(.68, .49, .24), .9, 0, 'linen', .14, .14, 1], moss: [c(.27, .31, .22), .9, 0, 'linen', .14, .14, 1], wool: [c(.74, .68, .59), .95, 0, 'linen', .2, .2, 1], sheet: [c(.82, .80, .76), .9, 0, 'linen', .12, .12, 1], rug: [c(1, 1, 1), .97, 0, 'rug', 4.5, 2.95], ceramic: [c(.82, .80, .75), .3, 0], clay: [c(.55, .40, .30), .7, 0], bark: [c(.30, .24, .18), .9, 0], leaf: [c(.42, .52, .30), .5, 0, , , , 6], big: [c(.34, .50, .25), .35, 0, , , , 6], dry: [c(.60, .47, .32), .9, 0, , , , 6], lemon: [c(.80, .62, .16), .45, 0], vinyl: [c(.03, .03, .03), .2, 0],
  bk0: [c(.62, .56, .47), .8, 0], bk1: [c(.24, .34, .36), .8, 0], bk2: [c(.56, .25, .16), .8, 0], bk3: [c(.75, .70, .61), .8, 0], bk4: [c(.40, .35, .28), .8, 0], bk5: [c(.46, .44, .33), .8, 0], art1: [c(1, 1, 1), .85, 0, 'art1', 1, 1], art2: [c(1, 1, 1), .85, 0, 'art2', 1, 1], art3: [c(1, 1, 1), .85, 0, 'art3', 1, 1], screen: [c(.02, .02, .025), .12, 0, , , , 4], shade: [c(.86, .78, .66), .9, 0, , , , 3], ledA: [c(1, 1, 1), 1, 0, , , , 2], ledC: [c(1, 1, 1), 1, 0, , , , 2], ledB: [c(1, 1, 1), 1, 0, , , , 3], ledD: [c(1, 1, 1), 1, 0, , , , 2] };
```

Light maps are stored as cube roots: `L = t³ × 8` for the ceiling lights, `× (8, 1.6, 6)` for lamps, daylight, fire. Switching a light is a change of weight, so everything fades smoothly:

```glsl
uniform vec4 uL; uniform float uTV, uFire, uK; uniform vec3 uTVc; const vec3 cA = vec3(1., .70, .42), cB = vec3(1., .60, .29), cC = vec3(.72, .93, 1.17), cD = vec3(1., .42, .13);
vec3 mixL(vec3 a, vec3 s){ return a * uL.x + cB * s.x * uL.y * 2. + cC * s.y * uL.z + s.z / (1. + .5 * s.z * (uFire + uTV)) * (cD * 1.9 * uFire + uTVc * uTV * 1.5); }
```

```glsl
vec3 envAt(vec3 r, float lod){ vec3 a = (uB1 - vL) / r, b = (uB0 - vL) / r, m = max(a, b); float t = min(min(m.x, m.y), m.z); vec3 h = vL + r * max(t, 0.) - uP; return textureLod(uEnv, vec3(h.x, h.y, h.z), lod).rgb; }
void main(){
#ifdef VC
  vec4 q = vC; vec3 irr = mixL(cA * q.x * 1.2, vec3(q.y, q.z, q.w));
#else
  vec3 a = texture2D(uLA, vUl).rgb, s = texture2D(uLB, vUl).rgb; a = a * a * a * 8.; s = s * s * s * vec3(8., 1.6, 6.); vec3 irr = mixL(a, s);
#endif
  vec3 n = normalize(vN), v = normalize(uCamL - vL); if (dot(n, v) < 0.) n = -n; float nv = clamp(dot(n, v), 0., 1.); vec3 al = uCol; float rough = uRough;
#ifdef MAP
  vec3 t = texture2D(uMap, vUv / uTile).rgb; al *= t;
#endif
  vec3 col = al * irr * (1. - uMetal);
#if KIND == 2
  gl_FragColor = vec4(cA * vec3(1., 1.08, 1.2) * 4.5 * uL.x * uK, 1.); return;
#elif KIND == 3
  float gr = .75 + .35 * nv; gl_FragColor = vec4((cB * vec3(1., 1.10, 1.28) * 1.15 * uL.y * gr + al * irr) * uK, 1.); return;
#endif
#if KIND == 1
  col += al * irr * pow(1. - nv, 2.5) * 1.1;
#endif
#if KIND == 6
  col *= .8 + .5 * vUv.x; col += al * irr * pow(1. - nv, 3.) * .5;
#endif
#if KIND == 5
  float h = dot(t, vec3(.33)); n = normalize(n + vec3(dFdx(h), 0., dFdy(h)) * .10); rough = .30 + .22 * (1. - h);
#endif
  float li = dot(irr, vec3(.3, .5, .2)), av = dot(vec4(.16, .03, .045, .02), vec4(uL.x, uL.y * 2., uL.z, uTV + uFire)), oc = li / (li + av * .5 + 1e-4), Fz = smoothstep(.97, .55, rough); vec3 r = reflect(-v, n), F0 = mix(vec3(.04), al, uMetal), Fr = F0 + (max(vec3(1. - rough), F0) - F0) * pow(1. - nv, 5.); col += envAt(r, min(rough * 6.5, 4.6)) * Fr * Fz * mix(oc, 1., .25);
  gl_FragColor = vec4(col * uK, 1.); }
```

`uEnv` is a 128² cube per room group, drawn from `(1.3, 1.5, -3.2)` and `(-7.2, 1.55, -2.2)` with the apartment at the origin. Draw it again (one group, at most every .12 s) while lights change. The same two cubes feed the windows of the tower.

Levels (`uL` = ceiling, lamps, daylight): lights on `(1.42, .70, .42 to 1)`, lights off `(0, 0, .57 to 1.35)`, daylight following the curtains. Each home gets one of four sets of colours for sofa, armchairs and cushions:

```js
const HAND = [{}, { velvet: c(.40, .15, .16), leather: c(.32, .21, .15), rust: c(.80, .64, .40), ochre: c(.74, .67, .58), moss: c(.42, .18, .16) }, { velvet: c(.66, .59, .49), leather: c(.36, .35, .22), rust: c(.17, .32, .36), ochre: c(.68, .37, .23), moss: c(.17, .32, .36) }, { velvet: c(.15, .21, .33), leather: c(.64, .42, .26), rust: c(.80, .38, .27), ochre: c(.77, .69, .56), moss: c(.16, .22, .34) }];
```

**Windows.** The mullions of that floor, .27 m deep, as real geometry; panes that mirror the room from inside (the box-projected cube, Fresnel from .035) and the city from outside; six sheer curtains, pleated in the vertex shader:

```glsl
attribute vec4 a; uniform vec2 uOpenC; uniform float uT; varying vec3 vW, vNL; varying vec2 vP; varying float vC;
      vec3 P(float s, float y, float o){ float w = a.y - a.x, k = mix(1., .15, o), n = floor(w * 5.2), e = a.z < 0. ? s : 1. - s, x = a.z < 0. ? a.x + s * w * k : a.y - (1. - s) * w * k; float ph = e * n * 6.28318 + sin(e * 23.) * .5, amp = mix(.036, .062, o) * (.85 + .3 * sin(e * 9. + a.x)); float sway = (1. - y) * (1. - y) * .035 * sin(uT * .7 + x * 1.1) * (1. - o * .6) + (1. - y) * .02 * sin(uT * 1.3 + x * 3.); float z = -.235 - (40. - sqrt(1600. - x * x)) + sin(ph) * amp + sway; return vec3(x + cos(ph) * amp * .35 * o, .012 + y * 3.12, z); }
      void main(){ float o = a.w > .5 ? uOpenC.y : uOpenC.x; float s = position.x, y = position.y; vec3 p = P(s, y, o), q = P(s + .0012, y, o); vec3 t = normalize(q - p); vNL = normalize(vec3(-t.z, 0., t.x)); vP = vec2(s, y); vC = o; vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }

// fragment
void main(){ vec3 n = normalize(vNL); float f = abs(n.z), in1 = mixL(vec3(1.), vec3(1.)).r; vec3 E = mixL(cA * (.20 + .16 * vP.y), vec3(.045 - .02 * vP.y, .02, .012)); float sh = .62 + .48 * f; vec3 fr = vec3(.88, .85, .80) * E * sh; vec3 d = normalize(vW - cameraPosition); vec3 back = horizon(vec3(d.x, .1, d.z)) * vec3(.80, .84, .86) * (.42 + .4 * f) * 1.2; float al = mix(.70, .97, 1. - f); al = mix(al, .96, vC * .7); vec3 col = fr * uK + back * .34 * (1. - .4 * vC); float hem = step(vP.y, .035); al = mix(al, .96, hem); gl_FragColor = vec4(col, al); }
```

**Small things.** Three additive planes of noise flames in the firebox at `(-4.62, .47, -2.55)`, 2.16 × .34 m; an evening at sea on the screen, one additive plane of 1.735 × .985 m at `(-4.352, 1.54, -2.55)` facing the sofa (shader below, `nn` is the same value noise); a sheen on the record; a cylinder of water under the tap.

```glsl
vec3 film(vec2 u){ // what plays on the screen: a slow evening at sea, drawn on the spot
  float t = uT * .06, hz = .42; vec2 s = vec2(.66, hz + .10 - .05 * sin(t)); float d = length((u - s) * vec2(1.76, 1.)); vec3 k = mix(vec3(.98, .46, .16), vec3(.20, .22, .38), smoothstep(hz, 1.05, u.y)); k = mix(k, vec3(.95, .30, .20), .5 * exp(-pow((u.y - hz - .12) * 7., 2.))); k += vec3(1., .72, .35) * (smoothstep(.062, .056, d) * 1.5 + .5 * exp(-d * 7.)); float cl = nn(vec2(u.x * 3. + t, u.y * 26.)) * .6 + nn(vec2(u.x * 9. - t, u.y * 60.)) * .4; k = mix(k, vec3(.42, .20, .26), smoothstep(.55, .8, cl) * smoothstep(hz, hz + .3, u.y) * .7);
  if (u.y < hz) { float z = (hz - u.y) + .01, w = nn(vec2(u.x * 9. / z * .12 + t * 3., 3. / z + uT * .6)); float g = exp(-pow((u.x - s.x) * 3.2 / (.35 + z * 2.4), 2.)); k = mix(vec3(.14, .13, .24), vec3(.60, .26, .18), smoothstep(.42, .0, z) * .8); k += vec3(1., .62, .28) * g * smoothstep(.45, .9, w) * 1.3; k *= .8 + .3 * w; } return k * .8; }
```

## 8. Being inside

Plan coordinates: x as above, `d` = metres in from the glass. What you can touch, where you can sit (`[eye x, eye y, eye d, look x, look d, pitch]`), where you cannot walk:

```js
const M = Math.PI, dine = [-.72, 0, .72].flatMap((x, i) => [{ x: 6.35 + x, d: 2.75 - .70 - (i === 1 ? .05 : 0), s: 1 }, { x: 6.35 + x, d: 3.47, s: -1 }]);
// [name, x0, x1, y0, y1, d0, d1, seat?]   a seat is [eye x, eye y, eye d, looking dx, dd, pitch]
const box = (n, x0, x1, y0, y1, d0, d1, seat) => ({ n, b: [x0, y0, -d1, x1, y1, -d0], seat }), LAMP = 'light';
export const SPOTS = [
  ...[-.925, 0, .925].map(o => box('sofa', -.05, 1.32, 0, .98, 3.05 + o - .47 - (o < 0 ? .3 : 0), 3.05 + o + .47 + (o > 0 ? .3 : 0), [.40, 1.10, 3.05 + o, -1, -.05 * Math.sign(o), -.02])),
  box('chair', -3.46, -2.54, 0, 1.02, 4.9, 5.85, [-3.0, 1.06, 5.38, .408, -.913, .0]), box('chair', -1.92, -.98, 0, 1.02, 5.28, 6.2, [-1.45, 1.06, 5.75, -.16, -.987, .0]),
  ...dine.map(c => box('table', c.x - .27, c.x + .27, 0, .88, c.d - .3, c.d + .3, [c.x, 1.17, c.d - .02 * c.s, 0, c.s, -.06])), ...[5.62, 6.4, 7.18].map(x => box('stool', x - .2, x + .2, 0, .72, 4.6, 5.0, [x, 1.38, 4.78, 0, 1, -.08])),
  box('bed', -8.42, -6.28, 0, .86, 2.9, 5.1, [-7.35, .98, 4.66, 0, -1, .02]), box('bench', -8.05, -6.65, 0, .5, 2.2, 2.72, [-7.35, 1.08, 2.44, 0, -1, .0]),
  box('tv', -4.45, -4.36, 1.02, 2.06, 1.66, 3.44), box('fire', -4.8, -4.0, .16, .72, 1.3, 3.8), box(LAMP, .02, .76, 1.28, 1.82, 1.44, 2.16), box(LAMP, 5.3, 7.42, 1.62, 2.16, 2.5, 3.0), box(LAMP, -8.92, -8.5, .44, .98, 4.7, 5.12), box(LAMP, -6.2, -5.78, .44, .98, 4.7, 5.12), box('record', 1.70, 2.32, .68, .92, 7.1, 7.58), box('tap', 7.02, 7.46, .9, 1.36, 5.6, 6.0),
  box(null, 5.02, 7.78, 0, .92, 5.08, 6.02), box(null, -4.8, -4.42, 0, 3.1, .6, 4.25), box(null, 4.9, 7.8, .70, .76, 2.2, 3.3), box(null, 1.62, 3.1, 0, .7, 7.1, 7.56), box(null, -2.5, -1.4, 0, .36, 2.1, 3.4),
];
```

```js
const RECT = [[-.25, 1.5, 1.3, 4.8], [1.4, 3.3, 6.85, 9], [8.88, 9.7, 1.95, 3.95], [4.78, 8.02, 4.84, 6.26], [-8.6, -6.1, 2.05, 5.3], [-9.1, -8.2, 4.45, 5.3], [-6.3, -5.4, 4.45, 5.3], [-9.7, -8.78, .85, 3.9], [-4.9, -3.74, .35, 4.5]];
const OVAL = [[-1.95, 2.75, .62, .95, -.12], [-1.42, 3.62, .5, .70, .55], [6.35, 2.75, 1.62, 1.22, 0], [-3, 5.35, .60, .60, 0], [-1.45, 5.72, .60, .60, 0], [2.18, 1.02, .38, .38, 0], [2.95, 1.15, .46, .46, 0], [1.02, 5.02, .43, .43, 0], [5.62, 4.8, .38, .38, 0], [6.4, 4.8, .38, .38, 0], [7.18, 4.8, .38, .38, 0], [-5.45, .95, .36, .36, 0]];
  blocked(x, d) {
    if (d < gl(x) + .5) return true; const door = x > -5.35 && x < -4.4 && d > 4.78 && d < 5.36; if (door) return this.lv.door < .8 && x < -4.45; if (!((x > -4.5 && x < 3.2 && d < 6.98) || (x >= 3.19 && x < 9.3 && d < 7.7) || (x > -9.3 && x < -5.2 && d < 4.95))) return true;
    for (const r of RECT) if (x > r[0] && x < r[1] && d > r[2] && d < r[3]) return true; for (const [cx, cd, a, b, w] of OVAL) { const c = Math.cos(w), s = Math.sin(w), u = x - cx, v = d - cd, p = (u * c + v * s) / a, q = (-u * s + v * c) / b; if (p * p + q * q < 1) return true; } return false; }
```

Clicking the floor finds the shortest way on a 20 cm grid (breadth-first with distances, then pull the corners tight) and walks it at 1.9 m/s, slowing down at the end. Eyes at 1.62 m. Look with a drag: the picture follows the finger, eased with `1 - exp(-13 dt)`. Wheel or pinch zooms the lens between 30° and 66°. A label follows the pointer and says what a click will do.

## 9. The flight

```js
let fly = null; const smoothest = x => x * x * x * (x * (x * 6 - 15) + 10);
function go(c) {
  if (state !== 'out' || !c) return; const u = homes(c.f)[c.home]; flat.place(c.s, c.f, c.q0, u.m); win.build(c.s, c.f, c.q0); palette(flat, (c.f * 7 + c.home * 3 + (c.s > 0 ? 0 : 5)) % 4); flat.visible = win.visible = true; T.uOpen.value.set(c.s, c.f, u.k, u.k + UNIT); T.uOpenK.value = 0; const e = inn.enter(c.r, u.m), M = flat.matrixWorld, w = V().set(e[0], 1.62, 0).applyMatrix4(M), n = V().set(e[0], 1.62, 1).applyMatrix4(M).sub(w).normalize(); inn.on.curtain = [0, 0]; inn.lv.c = [0, 0]; inn.here = c;
  const a = cam.position.clone(), D = a.distanceTo(w), b = w.clone().addScaledVector(n, 5); fly = { dir: 1, t: 0, T: calm ? .01 : 4.3, c, D, curve: new THREE.CubicBezierCurve3(a, a.clone().lerp(w, .42).addScaledVector(n, D * .06), w.clone().addScaledVector(n, D * .34), b), b, end: V().set(inn.p.x, 1.62, -inn.p.d).applyMatrix4(M), q0: cam.quaternion.clone(), aim: V().set(e[0] - Math.sin(e[2]) * 5, 1.62 + Math.sin(e[3]) * 5, -e[1] - Math.cos(e[2]) * 5).applyMatrix4(M), w, fov: cam.fov, off: S.off }; setState('fly'); pick = sel = null; snd.whoosh(); $('#place b').textContent = `${C.floor} ${c.f + 1}`; placeText(); }
function flight(dt) { const f = fly; f.t = Math.min(1, f.t + dt / f.T); const u = f.t; let off;
  if (f.dir > 0) { const s = 1 - (1 - u * u * (3 - 2 * u)) ** 2.7, L = f.D + 7, e = s * L, k = f.D - 5; if (e < k) f.curve.getPoint(e / k, cam.position); else cam.position.copy(f.b).lerp(f.end, smooth(0, 1, (e - k) / (L - k)) * .5 + (e - k) / (L - k) * .5); const m = smooth(0, .62, u); sq.copy(f.w).lerp(f.aim, smooth(.35, .92, u)); ghost.position.copy(cam.position); ghost.up.set(0, 1, 0); ghost.lookAt(sq); cam.quaternion.copy(f.q0).slerp(ghost.quaternion, m); cam.fov = mix(f.fov, inn.fov, smooth(.25, .97, u)); off = f.off * (1 - smooth(0, .5, u)); if (u > .34 && !f.cur) { f.cur = 1; inn.on.curtain[f.c.r ? 0 : 1] = 1; } if (u > .62 && !f.in1) { f.in1 = 1; snd.set({ inside: 1 }); snd.curtain(); } }
  else { const L = f.D + 7, s = smoothest(u) * .75 + (1 - (1 - u) ** 2) * .25, e = s * L, k = 7; if (e < k) cam.position.copy(f.a).lerp(f.b, e / k); else f.curve.getPoint((e - k) / (L - k), cam.position); cam.quaternion.copy(f.q0).slerp(f.q1, smooth(.12, .95, u)); cam.fov = mix(f.fov, 34, smooth(.1, .95, u)); off = smooth(.5, 1, u); }
  S.off = off; cam.updateMatrixWorld(); const d = cam.position.distanceTo(f.w), out = f.dir > 0 ? d < 150 : d < 190; T.uOpenK.value = clamp(T.uOpenK.value + (out ? dt : -dt) * 4.5, 0, 1); F.uCamL.value.copy(cam.position).applyMatrix4(F.uInv.value); inn.update(dt, false); gfx.motion = calm ? 0 : .42 * smooth(0, .1, u) * smooth(1, .86, u);
  if (u >= 1) { if (f.dir > 0) { setState('in'); inn.on.curtain = [1, 1]; keyState(); hint(true); cv.focus({ preventScroll: true }); } else { flat.visible = win.visible = false; T.uOpenK.value = 0; T.uOpen.value.y = -1; setState('out'); P.idle = 0; } fly = null; } }
```

Going out is the same path backwards, 3.9 s, the camera turning to the tower as it leaves. While the camera is on the glass side of the façade the whole tower is drawn; once inside, its shell is hidden. The near plane follows the distance to the window (`.2 ×`, down to .07 m). The panes of the chosen home dissolve in .25 s when it is 150 m away.

## 10. The picture

Half-float target, 4× MSAA, depth texture. Motion blur from depth, 13 taps, only in flight. Bloom in five halvings. The last pass; `uIn` goes to 1 inside, like a camera that adapts its white balance:

```glsl
float h(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      vec3 film(vec3 x){ return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){ vec2 q = v - .5; float r = dot(q * vec2(min(uA, 1.8), 1.), q * vec2(min(uA, 1.8), 1.)); vec2 ca = q * r * .0016; vec3 c = vec3(texture2D(t, v + ca).r, texture2D(t, v).g, texture2D(t, v - ca).b);
        c += texture2D(b, v).rgb * uBloom; c *= (1. - r * .42) * uExp * uFade; c *= mix(vec3(1.), vec3(.86, 1.0, 1.26), uIn); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.08); c = max(c, 0.); { float m = max(c.r, max(c.g, max(c.b, 1e-4))); c = mix(film(c), c / m * film(vec3(m)).r, .5); } c = pow(c, vec3(1. / 2.2));
        c = mix(c, c * vec3(.965, 1.0, 1.02) + vec3(.004, .010, .016), (1. - smoothstep(0., .5, l)) * (1. - uIn)); c += (h(v * uPx + fract(uT) * 61.) - .5) * (.018 + .02 * (1. - c.g)) * uGrain; gl_FragColor = vec4(c, 1.); }
```

## 11. The interface

- Top left a mark (a lens with a seam) and **Evenfall**; inside, a pill "← Outside" next to it. Top right the language switch and the sound switch.
- Bottom left the headline, Viaoda, up to 96 px, line height .98, and one line under it.
- Right edge: a thin vertical line, 1 to 66, that is a real range input; it follows the window under the pointer, and choosing a floor there offers a "Go in" button.
- Call-out: a 46 px line at −38° from the top corner of the window, then the floor in Viaoda and the room in small type, underlined.
- Inside, bottom left: floor and height above the river, and five toggles (Lights, Curtains, Fire, Screen, Record), amber when on. Bottom right the plan, 200 × 94 px, clickable; keep the 200 × 46 px corner under it free.
- Loading: the outline of the lens fills from below while a lift counts floors from 1 to 66.

```js
en: { title: 'Evenfall, a tower you can walk into', h1: 'Every window<br>is a door.', hint: 'Turn the tower, pick a window, walk in.', hintT: 'Swipe to turn the tower, tap a window to go in.', floor: 'Floor', rooms: ['Bedroom', 'Living room', 'Dining room'], up: '{n} m above the river', goin: 'Go in', back: 'Outside', other: 'FR', otherL: 'Passer en français', sound: 'Sound', rail: 'Choose a floor', scene: 'The tower. Arrow keys turn it and change floor, Enter goes in.',
    walk: 'Drag to look around. Click the floor to walk, or use <b>W A S D</b>. Seats, lamps, screen, curtains, record player: click them.', walkT: 'Swipe to look around, tap the floor to walk. Seats, lamps, screen, curtains, record player: tap them.', stand: 'Stand up', map: 'Plan of the home', loading: 'Floor',
    sofa: 'Sit on the sofa', chair: 'Sit in the armchair', table: 'Take a seat', stool: 'Sit at the counter', bed: 'Lie down', bench: 'Sit down', tv: ['Turn the screen on', 'Turn the screen off'], fire: ['Light the fire', 'Put the fire out'], light: ['Turn the lights on', 'Turn the lights off'], curtain: ['Open the curtains', 'Close the curtains'], record: ['Play the record', 'Stop the record'], door: ['Open the bedroom', 'Close the bedroom'], tap: ['Run the tap', 'Turn the tap off'], t: { light: 'Lights', curtain: 'Curtains', fire: 'Fire', record: 'Record', tv: 'Screen' } },
  fr: { title: 'Evenfall, la tour où l’on entre par la fenêtre', h1: 'Chaque fenêtre<br>est une porte.', hint: 'Tournez la tour, choisissez une fenêtre, entrez.', hintT: 'Glissez pour tourner la tour, touchez une fenêtre pour entrer.', floor: 'Étage', rooms: ['Chambre', 'Salon', 'Salle à manger'], up: 'à {n} m au-dessus du fleuve', goin: 'Entrer', back: 'Dehors', other: 'EN', otherL: 'Switch to English', sound: 'Son', rail: 'Choisir un étage', scene: 'La tour. Les flèches la tournent et changent d’étage, Entrée fait entrer.',
    walk: 'Glissez pour regarder autour de vous. Cliquez au sol pour marcher, ou utilisez <b>Z Q S D</b>. Sièges, lampes, écran, rideaux, tourne-disque : cliquez dessus.', walkT: 'Glissez pour regarder, touchez le sol pour marcher. Sièges, lampes, écran, rideaux, tourne-disque : touchez-les.', stand: 'Se lever', map: 'Plan de l’appartement', loading: 'Étage',
    sofa: 'S’asseoir sur le canapé', chair: 'S’asseoir dans le fauteuil', table: 'Prendre place', stool: 'S’asseoir au comptoir', bed: 'S’allonger', bench: 'S’asseoir', tv: ['Allumer l’écran', 'Éteindre l’écran'], fire: ['Allumer le feu', 'Éteindre le feu'], light: ['Allumer les lumières', 'Éteindre les lumières'], curtain: ['Ouvrir les rideaux', 'Fermer les rideaux'], record: ['Lancer le disque', 'Arrêter le disque'], door: ['Ouvrir la chambre', 'Fermer la chambre'], tap: ['Ouvrir le robinet', 'Fermer le robinet'],t: { light: 'Lumières', curtain: 'Rideaux', fire: 'Feu', record: 'Disque', tv: 'Écran' } },
```

Pick the language from the browser. Colours: ink `#f5eee2`, lamp `#ffc98a`, night `#121a20`.

## 12. Sound

Off until asked. All of it is Web Audio, no files: brown noise for the city (440 Hz low-pass outside, 170 Hz inside), wind, steps (duller on the rug), curtains, the sliding door, fire crackle, water, and a slow electric piano when the record plays.

## 13. Speed

- Behind the loading screen, compile everything with `compileAsync`, then draw it all once, apartment, flames, screen, curtains, the mirror of the river and the motion blur included, and wait for the graphics card with `fenceSync` before the first flight. Compiling alone is not enough: the card prepares a thing the first time it is drawn.
- Inside, skip the city when the curtains are closed or the camera looks into the room. Draw the apartment first (`renderOrder -10`) so that it hides the city from the expensive shaders.
- Lower the pixel ratio by .25 when fifty frames average more than 21 ms, never below 1.

## 14. Phones and access

- Upright: the tower in the middle and slightly higher, 1.3 × further away; the toggles scroll sideways; tap a window to go in.
- Outside, arrow keys turn the tower and change floor, Enter goes in. Inside, W A S D (by key position, so Z Q S D on a French keyboard), arrows, Escape stands up, then leaves.
- `prefers-reduced-motion`: no drifting, no flight, only the arrival.

## 15. Check before you finish

- The window you click is the room you enter, on both faces, for floors 1, 32 and 66, mirrored homes included.
- Nothing jumps when the glass gives way to the real room.
- Lights off, curtains open: the room turns blue, the city is at the right height, the lamps are out in the reflection too.
- Walk around the sofa and into the bedroom; you never end up in a wall.
- No flicker in the far city while turning, no frame over 20 ms during the flight.
