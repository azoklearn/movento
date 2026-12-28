Build **Nikdo**, the page of a model for hire who does not exist: a quilted down suit with nobody in it, and four heads to put on. One real-time 3D scene fills the screen and stays there while the page scrolls.

What the visitor sees and does:

1. **Head and shoulders.** A big suit in front of a wall, everything in one colour, one hard lamp, one long shadow. NIKDO is painted on the wall in letters as high as his head. For a moment the collar is empty, then a head drops into it, the suit squashes and a few feathers fly.
2. **He looks at you.** Head first, then neck, chest and hips, each a little later. The letters on the wall make room for the pointer: the nearest one gets wide, the others narrow, the word keeps its length.
3. **Four heads**, each with its own nerves. Move the pointer fast and they react:
   - *Moth*: two feathered antennae that feel the room and fold back.
   - *Bowl*: water that stays level and sloshes, a goldfish that comes to the glass on your side. The only thing on the page with a colour of its own. The wall behind is bent by the water.
   - *Blinds*: nine slats. Look through them and there is only the wall. They slam shut.
   - *Scope*: a periscope that rises out of the collar and turns its lens to you. It ducks until only the lens shows.
4. **Change heads.** The old one pops off like a cork, the collar stays empty for .4 s, the new one falls in.
5. **Four colours**: Yolk, Cobalt, Brick, Chalk. The new one opens as a circle from the button.
6. **Click him**: he wheezes, dents, loses feathers. **Drag**: he turns all the way round, and slowly back.
7. **Scroll**: the camera walks back until he stands there from boots to head, with four swing tags on strings. Scroll on: he steps aside for a small booking form that writes the request and copies it.

It must run at a steady 60 fps or more. Never fake motion with a low frame rate or CSS steps. Behind the loading screen he wears each of the four heads for one frame, with a few feathers in the air: the graphics card prepares a thing the first time it is drawn, and that must not happen when you pick a head.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no controls, no loaders, no post-processing library.

Files: `index.html`, `css/style.css`, `js/main.js` (scroll, pointer, words), `js/stage.js` (light, shadow, wall, letters, colour), `js/man.js` (bones, heads, feathers), `js/copy.js`, `js/sound.js`, `js/letters.js` (hosted).

Metres, y up, he looks towards +z, the wall stands at z = −.74. Everything advances from one `tick(dt)` with `dt` capped at 50 ms.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/nikdo/` (link to the files or download them into the same paths)

| File | What it is |
|---|---|
| `assets/nikdo.bin` | Suit, boots, mittens, soles, straps, buckles and all head parts, 340,000 triangles, gzip, 3.1 MB. |
| `js/letters.js` | The five wall letters: outline points at the narrowest (`a`) and widest (`b`) setting of the typeface, one list of triangles for both, both widths. |
| `fonts/anybody.woff2` | Anybody, variable: weight 100 to 900, width 50 to 150. The only typeface on the page. |

**`nikdo.bin`.** After gunzip: a little-endian uint32 with the length of a JSON header, the header, then the data. Header: `bones` = `[name, x, y, z]` (pivots at rest), `parts` = list of `{ n: name, m: material, v: vertices, i: indices, lo, hi, p, r, x, w, b, g }`. The letters are byte offsets into the data:

- `p`: four uint16 per vertex: position inside `lo..hi`, then how open the place is to the light (0 to 1).
- `r`: four int8 per vertex: normal, then how much the place swells when the suit breathes.
- `x`: indices, uint16 or uint32 (`w` = bytes each).
- `b`, `g` (suit parts only): four bone numbers and four weights (uint8).

Suit parts: `suit`, `boots`, `mitts`, `soles`, `straps`, `metal`. Head parts stand on z-up origin = rim of the collar: `m_skull m_eyes m_tongue m_ruff`, `b_base b_rim b_pebbles fish fish_eyes`, `v_case v_slat v_pull`, `p_foot p_tube p_top p_lens p_glint`.

## 3. The idea that makes it look right: light first, colour last

Every surface returns **one number**, its brightness (red channel), plus a flag for the fish (green). The scene goes into a half-float target with 4× MSAA. The last pass turns brightness into colour with five tones per theme. So the picture is always strictly one colour, shadows get the right hue, and a new theme costs nothing.

```js
export const THEMES = { // darkest, shadow, wall in the light, lighter, highlight, and the one thing that keeps its own colour: the fish [dark, light]
  yolk: ['#4a1800', '#c25e00', '#ffb300', '#ffd668', '#fff7df', '#b81414', '#ff7a4d'],
  cobalt: ['#04083a', '#0f1f94', '#2b49ff', '#8aa2ff', '#f0f3ff', '#c23a00', '#ffb13d'],
  brick: ['#2c0400', '#8c1206', '#e63e1d', '#ff9474', '#fff2ea', '#0a5c66', '#8ff0e4'],
  chalk: ['#232227', '#8d8a90', '#dcd8d3', '#f1eeea', '#ffffff', '#b81414', '#ff7a4d'],
};
```

```glsl
varying vec2 v; uniform sampler2D uX; uniform vec3 uA[7], uC[7]; uniform float uW, uR, uT, uFade; uniform vec2 uO;
vec3 ramp(vec3 c[7], float t){ vec3 k = mix(c[0], c[1], smoothstep(0., .24, t)); k = mix(k, c[2], smoothstep(.20, .63, t)); k = mix(k, c[3], smoothstep(.62, .84, t)); return mix(k, c[4], smoothstep(.82, .985, t)); }
void main(){ vec2 p = (v - uO) * vec2(uR, 1.); float d = length(p) - uW, e = fwidth(d) + 1e-5, w = smoothstep(e, -e, d); vec4 q = texture2D(uX, v); float t = 1. - exp(-.76 * max(q.x, 0.));
  vec2 c = v - .5; t *= 1. - dot(c, c) * .22; vec3 a = mix(ramp(uA, t), mix(uA[5], uA[6], smoothstep(.1, .75, t)), clamp(q.y, 0., 1.)), b = mix(ramp(uC, t), mix(uC[5], uC[6], smoothstep(.1, .75, t)), clamp(q.y, 0., 1.)); vec3 k = mix(a, b, w); k = mix(k, uC[4], smoothstep(.012, .0, abs(d)) * step(.001, uW) * step(uW, 3.) * .85);
  float g = fract(sin(dot(gl_FragCoord.xy + fract(uT) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(mix(uC[2], k, uFade) + g * .012, 1.); }
```

## 4. The lamp

Direction to the lamp `normalize(-.70, .30, .95)`: low and from the left, so his shadow stands on the wall to his right, head included. One 2048² depth map from an orthographic camera (2.56 × 2.56 m, looking at y = 1.02), `sampler2DShadow` with 16 taps in a spiral, radius .0016 on him and .0048 on the wall.

Shared by all surfaces:

```glsl
uniform vec3 uL; uniform sampler2DShadow uSM; uniform mat4 uSP; uniform float uT;
float shadow(vec3 P, vec3 N, float pen){ vec4 q = uSP * vec4(P + N * .0035, 1.); if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 1.; float s = 0.;
  for (int i = 0; i < 16; i++) { float r = sqrt((float(i) + .5) / 16.) * pen, a = float(i) * 2.39996; s += texture(uSM, vec3(q.xy + vec2(cos(a), sin(a)) * r, q.z - .0006)); } return s / 16.; }
float box(vec3 r, vec3 c, vec3 u, vec2 h, float s){ float d = dot(r, c); if (d < .02) return 0.; vec3 v = cross(c, u); vec2 p = abs(vec2(dot(r, u), dot(r, v)) / d) - h; return (1. - smoothstep(-s, s, p.x)) * (1. - smoothstep(-s, s, p.y)); }
float env(vec3 r, float k){ // the lamps as they show in shiny things: one big window, one tall strip, a pale ceiling
  float s = .015 + k * 1.1; float e = mix(.20, .62, smoothstep(-.35, .75, r.y)) + .10 * max(r.z, 0.);
  e += 3.6 * box(r, normalize(vec3(-.74, .46, .55)), normalize(vec3(.6, 0., .8)), vec2(.30, .44), s) / (1. + k * 3.4);
  e += 2.2 * box(r, normalize(vec3(.90, .16, .36)), normalize(vec3(-.36, 0., .90)), vec2(.07, .95), s * .7) / (1. + k * 3.); return e; }
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float shade(vec3 P, vec3 N, float ao, vec4 m, float pen){ // m = albedo, roughness, shine, cloth
  vec3 V = normalize(cameraPosition - P), H = normalize(V + uL), R = reflect(-V, N); float nv = clamp(dot(N, V), 0., 1.), l = dot(N, uL), nl = max(l, 0.), sh = nl > 0. ? shadow(P, N, pen) : 0.;
  float d = nl * sh * mix(1., ao, .35) * 2.15 + (mix(.20, .50, N.y * .5 + .5) + .17 * max(N.z, 0.)) * ao; float a = m.y * m.y + .002, nh = max(dot(N, H), 0.), q = nh * nh * (a * a - 1.) + 1.;
  float F = .045 + .955 * pow(1. - nv, 5.), D = a * a / (3.1416 * q * q); return m.x * d + m.z * (env(R, m.y) * F * mix(1., ao, .8) + min(D * .06, 9.) * nl * sh) + m.w * pow(1. - nv, 3.) * ao * (.35 + nl * sh * .6); }
```

Surfaces (`albedo, roughness, shine, cloth`), by the number in the file: 0 down cloth `.80, .46, .55, .10`; 1 lacquer `.78, .13, 1.15, 0.`; 2 rubber `.60, .62, .3, 0.`; 3 patent straps `.12, .10, 1.5, 0.`; 4 metal `.16, .17, 6.5, 0.`; 5 eyes and lens `.022, .05, 1.7, 0.`; 6 rim of the bowl `.35, .08, 2.6, 0.`; 7 fish `.82, .28, .8, .2`; 8 its eye `.02, .06, 1.6, 0.`; 9 feather `1.5, .9, 0., .3`.

```js
export function surface(kind, { skin = false, wiggle = false, extra = '' } = {}) {
  const vs = `${skin ? 'uniform mat4 uB[16]; attribute vec4 bi, bw;' : ''} attribute float ao, puff; uniform float uPuff, uWig; uniform float uT; varying vec3 vP, vN, vO; varying float vA;
void main(){ vec3 p = position, n = normal; vO = position; vA = ao;
${wiggle ? 'float k = clamp((.035 - p.z) / .10, 0., 1.); p.x += sin(p.z * 46. + uWig) * .0085 * k * k * 1.6; n.x += 0.;' : ''}
${skin ? 'p += n * puff * uPuff; mat4 M = uB[int(bi.x)] * bw.x + uB[int(bi.y)] * bw.y + uB[int(bi.z)] * bw.z + uB[int(bi.w)] * bw.w; vec4 w = modelMatrix * M * vec4(p, 1.); vN = mat3(modelMatrix) * mat3(M) * n;' : 'vec4 w = modelMatrix * vec4(p, 1.); vN = mat3(modelMatrix) * n;'}
  vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const fs = `${LIGHT} varying vec3 vP, vN, vO; varying float vA; uniform float uDim;
void main(){ vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; float ao = vA; vec4 m = vec4(${SURF[kind]}); float acc = ${kind === 7 || kind === 8 ? '1.' : '0.'};
${kind === 0 ? 'vec3 q = vO * 62.; vec3 g = vec3(vnoise(q), vnoise(q + 31.), vnoise(q + 67.)) - .5; vec3 h = vec3(vnoise(vO * 210.), vnoise(vO * 210. + 9.), vnoise(vO * 210. + 23.)) - .5; N = normalize(N + g * .20 + h * .10);' : ''}
${extra} float L = shade(vP, N, ao, m, .0016); gl_FragColor = vec4(L * uDim, acc, 0., 1.); }`;
  const u = { ...U, uPuff: { value: 0 }, uWig: { value: 0 }, uDim: { value: 1 } }; if (skin) u.uB = skin;
  const M = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, side: kind === 0 && skin ? THREE.DoubleSide : THREE.FrontSide }); M.userData.depth = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }', side: THREE.DoubleSide, colorWrite: false }); return M;
}
```

The down cloth also gets two small bumps from value noise (62 and 210 per metre, strengths .20 and .10). Feet and body darken the floor and wall a little by formula.

## 5. The wall

Wall and floor are one strip with a round corner of .55 m. The letters lie one millimetre in front of it, use the same shader with a higher albedo (.93 against .62) and so receive the shadow. Their width comes from the typeface itself: the outline is blended between its narrowest and widest drawing, on a spring.

```js
setWord(width, y0, h, focus, dt) { // focus: function(i) -> how much room letter i wants
    const s = h / 1.35, L = this.letters, min = L.reduce((a, q) => a + q.l.w[0] * s, 0), room = Math.max(0, width - min), want = L.map((_, i) => focus(i)), sum = want.reduce((a, b) => a + b, 0) || 1; let x = -width / 2;
    L.forEach((q, i) => { const span = (q.l.w[1] - q.l.w[0]) * s, to = clamp(room * want[i] / sum / span, 0, 1.12); q.v += ((to - q.k) * 120 - q.v * 17) * dt; q.k += q.v * dt; });
    const tot = L.reduce((a, q) => a + mix(q.l.w[0], q.l.w[1], q.k) * s, 0); x = -tot / 2; for (const q of L) { const p = q.m.geometry.attributes.position, A = q.l.a, B = q.l.b; for (let i = 0; i < q.n; i++) { p.array[i * 3] = x + mix(A[i * 2], B[i * 2], q.k) * s; p.array[i * 3 + 1] = y0 + mix(A[i * 2 + 1], B[i * 2 + 1], q.k) * s; p.array[i * 3 + 2] = WALL + .001; } p.needsUpdate = true; x += mix(q.l.w[0], q.l.w[1], q.k) * s; }
  }
```

`focus(i)` is `.16 + e^(−d²) × .9`, d = distance of the letter from the pointer on the wall divided by 16 % of the word's length; letters behind him count for a third of the constant part.

## 6. The suit

Sixteen bones, blended in the vertex shader with a `mat4` array: hips, spine, chest, neck, and arm / fore / hand, thigh / shin / foot left and right. No clips: the pose is a formula of a few springs, every frame.

```js
this.t += dt; const t = this.t, R = this.rot, H = this.cur >= 0 ? this.heads[this.cur] : null; this.rush = Math.max(0, this.rush - dt * .8);
    const hc = V3(0, 1.80, .05).applyAxisAngle(V3(0, 1, 0), this.turn.x), d = look.clone().sub(hc), yaw = Math.atan2(d.x, d.z) - this.turn.x, pit = Math.atan2(d.y, Math.hypot(d.x, d.z)); const w = Math.atan2(Math.sin(yaw), Math.cos(yaw)); this.yaw.to = clamp(w, -1.25, 1.25); this.pitch.to = clamp(pit, -.62, .55);
    for (const s of [this.yaw, this.pitch, this.puff, this.press, this.back, this.lift, this.turn]) s.step(dt); const Y = this.yaw.x, X = this.pitch.x, b = calm ? 0 : Math.sin(t * 1.55), sw = calm ? 0 : Math.sin(t * .62) * .6 + Math.sin(t * .37 + 1) * .4; this.lag[0].to = Y; this.lag[1].to = -this.back.x; this.lag[0].step(dt); this.lag[1].step(dt); const arm = this.lag[0].x - Y;
    // weight goes from one leg to the other, he breathes, he turns from the head down
    this.shift.set(sw * .014, -this.press.x * .010 - Math.abs(sw) * .0015, 0); R.hips.set(0, Y * .06, -sw * .018); R.spine.set(.01 - this.back.x * .05, Y * .10, sw * .024); R.chest.set(-.012 * b - this.back.x * .09 - X * .06, Y * .16, sw * .012); R.neck.set(-X * .10 - this.back.x * .04 + this.press.x * .02, Y * .12, 0);
    const li = this.lift.x + b * .012 + .02; for (const [k, s] of [['L', 1], ['R', -1]]) { R['arm' + k].set(-.05 * this.lag[1].x + arm * .10 * s, arm * .22, s * (li + .02 + Math.max(0, arm * s) * .10)); R['fore' + k].set(-.05 - this.lift.x * .45 - .10 * Math.abs(arm), 0, s * this.lift.x * .25); R['hand' + k].set(-.05 * b, 0, s * .04); R['thigh' + k].set(0, -Y * .03, sw * .018 + s * .004); R['shin' + k].set(this.press.x * .03, 0, 0); R['foot' + k].set(-this.press.x * .02, -Y * .02, 0); }
    const T = M4(), Q = M4(), P = M4(); this.names.forEach((n, i) => { const p = this.pivot[n], par = PARENT[n]; T.makeRotationFromEuler(R[n]); Q.makeTranslation(p.x, p.y, p.z).multiply(T).multiply(P.makeTranslation(-p.x, -p.y, -p.z)); const m = this.mats[i]; if (par) m.multiplyMatrices(this.mats[this.names.indexOf(par)], Q); else m.makeTranslation(this.shift.x, this.shift.y, 0).multiply(Q); });
    // feet stay where they are: take the sway out again below the knee
    for (const k of ['L', 'R']) for (const n of ['shin' + k, 'foot' + k]) { const m = this.mats[this.names.indexOf(n)], q = this.pivot[n], f = n[0] === 'f' ? 1 : .55; m.elements[12] -= (m.elements[12] - (q.x - (m.elements[0] * q.x + m.elements[4] * q.y + m.elements[8] * q.z))) * f; }
    this.body.rotation.y = this.turn.x; this.body.updateMatrixWorld(); const pf = .0035 * b + this.puff.x * .011; for (const m of this.skins) m.material.uniforms.uPuff.value = pf; [0, 1].forEach((i) => U.uFeet.value[i].set(i ? -.146 : .146, 0, .052).applyAxisAngle(V3(0, 1, 0), this.turn.x));
```

`Spring(k, c)`: `v += ((to − x) k − v c) h; x += v h` at 240 Hz.

## 7. The heads, complete

Where a head sits, how it pops off and how the next one lands:

```js
wear(i, now) { // the old head pops out, the collar stays empty for a moment, the new one drops in
    if (i === this.cur && !this.next) return; if (now) { this.heads.forEach((h, k) => h.g.visible = k === i); this.cur = i; this.down = null; this.off = null; this.heads[i].arrive?.(0); return; }
    if (this.cur >= 0 && !this.off) { this.off = { h: this.heads[this.cur], y: 0, v: 5.4, r: 0, w: (Math.random() - .5) * 5, x: 0 }; this.puff.v += 1.6; this.press.v -= 1.2; this.on.pop?.(); this.feathers.burst(V3(0, 1.68, 0), 7, 1.3); }
    this.cur = -1; this.next = { i, t: this.off ? .42 : .05 };
  }
  poke(p) { this.puff.v -= 5.2; this.press.v += .8; this.back.v += (Math.random() - .5) * 2.4; this.lift.v += 1.5; this.feathers.burst(p, 5, .9); this.on.poke?.(); }
  startle(k) { this.rush = 1; this.back.v += 2.3 * k; this.lift.v += 3.2 * k; this.puff.v += 1.8 * k; const h = this.heads[this.cur]; h?.rush?.(k); this.on.rush?.(this.cur); }

// every frame, after the pose
    this.neckM.multiplyMatrices(this.body.matrixWorld, this.mats[this.names.indexOf('neck')]); const seat = V3(0, 1.622 + (this.press.x > 0 ? -this.press.x * .02 : 0), -.012);
    const place = (h, dy = 0, rz = 0, dx = 0, ey = null) => { h.g.position.copy(seat).add(V3(dx, dy, 0)).applyMatrix4(this.neckM); h.g.rotation.set(h.turns === 0 ? -X * .10 : -X * .75, this.turn.x + this.rot.hips.y + this.rot.spine.y + this.rot.chest.y + this.rot.neck.y + (ey ?? Y * .56) * (h.turns === 0 ? .35 : 1), rz + sw * .02, 'YXZ'); };
    if (this.off) { const o = this.off; o.v -= 7.5 * dt; o.y += o.v * dt; o.r += o.w * dt; o.x += o.w * .05 * dt; place(o.h, o.y, -o.r, o.x); o.h.step(dt, { yaw: Y, pitch: X, t, up: o.v }); if (o.y > 1.5) { o.h.g.visible = false; this.off = null; } }
    if (this.next && (this.next.t -= dt) <= 0) { const i = this.next.i; this.next = null; this.cur = i; const h = this.heads[i]; h.g.visible = true; this.down = { y: 1.15, v: -1.2 }; h.arrive?.(1); }
    const h = this.cur >= 0 ? this.heads[this.cur] : null; if (h) { let dy = 0; if (this.down) { const o = this.down; o.v -= 13 * dt; o.y += o.v * dt; if (o.y <= 0) { const hit = -o.v; o.y = 0; if (hit > 1.6) { o.v = hit * .16; this.press.v += hit * 1.25; this.puff.v += hit * .95; this.lift.v += hit * .35; this.on.land?.(this.cur); h.land?.(hit); this.feathers.burst(V3(0, 1.62, .1), 9, .8); } else this.down = null; } dy = o.y; } place(h, dy); h.step(dt, { yaw: Y, pitch: X, t, up: 0, calm }); }
```

Each head is `{ g, step(dt, { yaw, pitch, t, up }), rush(k), arrive(k), land(hit), rest() }`.

```js
// ---- 1. Moth: feathered antennae that fold when somebody rushes at it
function moth(man) {
  const g = new THREE.Group(); for (const n of ['m_skull', 'm_ruff', 'm_tongue']) g.add(man.mesh(n));
  g.add(man.mesh('m_eyes', surface(5, { extra: 'vec3 q = vO * 118.; vec2 hx = vec2(q.y + q.z * .5, q.z * .8660254); vec2 a = fract(hx) - .5, b = fract(hx + .5) - .5; vec2 c = dot(a, a) < dot(b, b) ? a : b; N = normalize(N + vec3(0., c.x, c.y) * .42 * smoothstep(3.2, .8, length(cameraPosition - vP)));' })));
  const NR = 20, NB = 30, idx = [], pos = [], fold = new Spring(150, 11, .9), sway = new Spring(60, 5), nod = new Spring(60, 5); let was = 0, wasP = 0;
  const verts = NR * 6 + NB * 2 * 8, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(verts * 3), 3)); bare(geo);
  for (let i = 0; i < NR - 1; i++) for (let k = 0; k < 6; k++) { const a = i * 6 + k, b = i * 6 + (k + 1) % 6; idx.push(a, b, a + 6, b, b + 6, a + 6); } for (let j = 0; j < NB * 2; j++) { const o = NR * 6 + j * 8; for (let k = 0; k < 3; k++) { const a = o + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); } } geo.setIndex(idx);
  const G = [geo, geo.clone()], mt = surface(0); mt.side = THREE.DoubleSide; const A = G.map((q) => { const m = new THREE.Mesh(q, mt); m.frustumCulled = false; g.add(m); return m; });
  const path = (s, u, f, sw, nd, o) => { const L = .40, a = mix(.62, 1.55, f) + u * mix(-.95, .25, f) + sw * s * u * .5, e = mix(.30, -1.15, f) + u * mix(.55, -.35, f) + nd * u; o.d.set(s * Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e) + (1 - f) * .25, Math.sin(e)).normalize(); return L / (NR - 1); };
  const o = { d: V3() }, P = Array.from({ length: NR }, () => V3()), D = Array.from({ length: NR }, () => V3()), n1 = V3(), n2 = V3(), q = V3(), r = V3();
  function build() { G.forEach((geo, k) => { const s = k ? -1 : 1, p = geo.attributes.position, n = geo.attributes.normal; let c = V3(s * .075, .392, .024), v = 0; for (let i = 0; i < NR; i++) { const L = path(s, i / (NR - 1), clamp(fold.x, 0, 1.25), sway.x, nod.x, o); P[i].copy(c); D[i].copy(o.d); c = c.clone().addScaledVector(o.d, L); }
      const flat = V3(0, 0, 1); for (let i = 0; i < NR; i++) { n1.crossVectors(D[i], flat).normalize(); n2.crossVectors(n1, D[i]); const w = mix(.0062, .0018, i / (NR - 1)); for (let j = 0; j < 6; j++) { const a = j / 6 * 6.2832; q.copy(n1).multiplyScalar(Math.cos(a)).addScaledVector(n2, Math.sin(a)); r.copy(P[i]).addScaledVector(q, w); p.setXYZ(v, r.x, r.y, r.z); n.setXYZ(v++, q.x, q.y, q.z); } }
      const cl = clamp(fold.x, 0, 1); for (let j = 0; j < NB * 2; j++) { const side = j % 2 ? 1 : -1, u = (Math.floor(j / 2) + .8) / (NB + .6), f = u * (NR - 1), i = Math.min(NR - 2, Math.floor(f)), k2 = f - i, len = .105 * Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), .75) + .006; const c0 = P[i].clone().lerp(P[i + 1], k2), d0 = D[i]; n1.crossVectors(d0, flat).normalize().multiplyScalar(side); n2.crossVectors(n1, d0).multiplyScalar(side); const open = mix(1.02, .16, cl);
        for (let m = 0; m < 4; m++) { const h = m / 3, a = open * (1 - h * .32); q.copy(n1).multiplyScalar(Math.sin(a) * len * h).addScaledVector(d0, Math.cos(a) * len * h).addScaledVector(n2, -.018 * h * h); const w = .0042 * (1 - h * .85); r.copy(c0).add(q); p.setXYZ(v, r.x + d0.x * w, r.y + d0.y * w, r.z + d0.z * w); n.setXYZ(v++, n2.x, n2.y, n2.z); p.setXYZ(v, r.x - d0.x * w, r.y - d0.y * w, r.z - d0.z * w); n.setXYZ(v++, n2.x, n2.y, n2.z); } }
      p.needsUpdate = n.needsUpdate = true; }); }
  build(); return { g, rest: () => { fold.x = .05; fold.v = sway.x = sway.v = nod.x = nod.v = 0; was = -.2; wasP = 0; }, rush: (k) => { fold.to = 1; fold.v += 5 * k; g.userData.hold = .9; }, arrive: (k) => { fold.x = k ? 1 : 0; fold.to = 0; }, land: () => { fold.v -= 3; nod.v += 5; }, step(dt, s) { g.userData.hold = Math.max(0, (g.userData.hold || 0) - dt); if (!g.userData.hold && !s.up) fold.to = .02 + .03 * Math.sin(s.t * 1.1); if (s.up) fold.to = 1; sway.v += (was - s.yaw) * 26; nod.v += (s.pitch - wasP) * 22; was = s.yaw; wasP = s.pitch; sway.to = Math.sin(s.t * .9) * .03; fold.step(dt); sway.step(dt); nod.step(dt); build(); } };
}
// ---- 2. Bowl: water that keeps level, a goldfish that would like to see what you are doing
function bowl(man) {
  const g = new THREE.Group(), C = V3(0, .212, 0), Rw = .1745; for (const n of ['b_base', 'b_rim', 'b_pebbles']) g.add(man.mesh(n)); const fm = surface(7, { wiggle: true }), em = surface(8, { wiggle: true }), f = new THREE.Group(); f.add(man.mesh('fish', fm), man.mesh('fish_eyes', em)); g.add(f); f.scale.setScalar(1.62);
  const u = { ...U, uC: { value: V3() }, uN: { value: V3(0, 1, 0) }, uY: { value: .285 }, uR: { value: Rw }, uCr: { value: 0 } }, com = `${LIGHT} varying vec3 vP; uniform vec3 uC, uN; uniform float uY, uR, uCr; uniform sampler2D uWallT; float lvl(vec3 p){ return dot(p - uC, uN) - (uY - .212) - (sin(p.x * 46. + uT * 7.) + sin(p.z * 39. - uT * 6.)) * .0022 * uCr; }
float wallAt(vec3 o, vec3 d){ if (d.z > -.02) return .9; vec3 p = o + d * ((${WALL.toFixed(2)} - o.z) / d.z); vec2 q = (p.xy - vec2(0., 1.55)) / vec2(4., 2.5) + .5; return texture(uWallT, clamp(q, .004, .996)).r; }`;
  const vs = 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', sph = new THREE.SphereGeometry(1, 72, 48);
  const add = (geo, fs, o = {}) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: com + fs, ...o })); m.userData.glass = true; m.frustumCulled = false; g.add(m); return m; };
  // behind everything: what you see through the water, bent twice
  const back = add(sph, `void main(){ vec3 v = normalize(vP - cameraPosition), a = cameraPosition - uC; float b = dot(a, v), c = dot(a, a) - uR * uR, h = b * b - c; if (h < 0.) discard; vec3 p = cameraPosition + v * (-b - sqrt(h)); if (lvl(p) > 0. && lvl(vP) > 0.) discard; vec3 n = (p - uC) / uR; float wet = step(lvl(p), 0.); if (wet < .5) { float t = -lvl(p) / dot(v, uN); p += v * max(t, 0.); n = uN; if (dot(n, v) > 0.) discard; } vec3 r = refract(v, n, 1. / 1.33); vec3 q = p - uC; float s = -2. * dot(q, r); if (wet < .5) { float bb = dot(q, r); s = -bb + sqrt(max(bb * bb - dot(q, q) + uR * uR, 0.)); } vec3 e = p + r * s, m = (e - uC) / uR; vec3 z = refract(r, -m, 1.33); if (dot(z, z) < .1) z = reflect(r, -m); float L = wallAt(e, z) * .90 + .05; float ed = 1. - abs(dot(m, r)); gl_FragColor = vec4(L * mix(1., .62, ed * ed), 0., 0., 1.); }`, { side: THREE.BackSide, depthWrite: false }); back.renderOrder = -1; back.scale.setScalar(Rw); back.position.copy(C);
  const top = add(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), 'void main(){ if (length(vP - uC) > uR) discard; vec3 v = normalize(vP - cameraPosition), n = normalize(uN + vec3(cos(vP.x * 46. + uT * 7.), 0., cos(vP.z * 39. - uT * 6.)) * (.05 + .11 * uCr)); if (dot(n, v) > 0.) n = -n; float F = .03 + .97 * pow(1. - max(dot(-v, n), 0.), 4.); gl_FragColor = vec4(env(reflect(v, n), .06) * F * 1.2 + .035, 0., 0., .10 + F * .5); }', { side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false });
  const front = add(sph, 'void main(){ if (vP.y - uC.y > .139) discard; vec3 v = normalize(vP - cameraPosition), n = normalize(vP - uC); if (dot(n, v) > 0.) n = -n; float nv = max(dot(-v, n), 0.), F = .04 + .96 * pow(1. - nv, 5.); vec3 r = reflect(v, n); float L = env(r, .02) * F * 1.15; vec3 h = normalize(uL - v); L += pow(max(dot(n, h), 0.), 1400.) * 14.; float l = lvl(vP); L += .30 * smoothstep(.0032, .0008, abs(l)); gl_FragColor = vec4(L, 0., 0., clamp(F * .7 + .05 * (1. - nv), 0., .8)); }', { side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false }); front.scale.setScalar(.1840); front.position.copy(C); front.renderOrder = 5; top.renderOrder = 4;
  const tx = new Spring(95, 3.4), tz = new Spring(95, 3.4), fp = V3(0, .2, .05), fv = V3(); let was = null, wasV = V3(), wig = 0, hd = 0, fpv = 0, cr = 0;
  return { g, wall: true, rush: (k) => { tx.v += 5 * k; tz.v += (Math.random() - .5) * 4; cr = 1; fv.add(V3(0, 0, -.9 * k)); }, land: (h) => { tx.v += 1.1 * h * (Math.random() - .5); tz.v += .8 * h; cr = 1; fv.y += .1; }, arrive() { was = null; }, step(dt, s) {
    g.updateMatrixWorld(); const c = u.uC.value.copy(C).applyMatrix4(g.matrixWorld); if (was) { const v = c.clone().sub(was).divideScalar(Math.max(dt, .004)), a = v.clone().sub(wasV); tx.v -= clamp(a.x, -.8, .8) * 6; tz.v -= clamp(a.z, -.8, .8) * 6; cr = Math.max(cr, clamp(a.length() * .5)); wasV.copy(v); } was = c.clone(); tx.step(dt); tz.step(dt); cr = Math.max(0, cr - dt * .8); u.uCr.value = cr; u.uN.value.set(clamp(-tx.x, -.4, .4), 1, clamp(-tz.x, -.4, .4)).normalize();
    top.position.set(0, .285, 0); top.scale.setScalar(.172); top.quaternion.setFromUnitVectors(V3(0, 1, 0), u.uN.value.clone().applyQuaternion(g.quaternion.clone().invert()));
    // the fish: comes to the glass on the side you are on, turns with its whole body
    const to = V3(Math.sin(s.yaw * 1.3) * .078, .195 + s.pitch * .075 + Math.sin(s.t * 1.3) * .010, .048 + Math.cos(s.yaw) * .034), d = to.sub(fp); fv.addScaledVector(d, dt * 16).multiplyScalar(Math.exp(-dt * 3.4)); fp.addScaledVector(fv, dt); const q = fp.clone().sub(C); if (q.length() > .108) { fp.copy(C).add(q.setLength(.108)); } const sp = fv.length(); wig += dt * (7 + sp * 70); const want = clamp(s.yaw * .9 + fv.x * 5, -1.35, 1.35); hd += (want - hd) * (1 - Math.exp(-dt * 5)); fpv += (clamp(s.pitch * .7 + fv.y * 3, -.6, .6) - fpv) * (1 - Math.exp(-dt * 5)); f.position.copy(fp); f.rotation.set(-fpv, hd, Math.sin(wig * .5) * .04, 'YXZ'); fm.uniforms.uWig.value = em.uniforms.uWig.value = -wig; } };
}
// ---- 3. Blinds: open them and there is nobody home, rush at them and they slam shut
function blinds(man) {
  const g = new THREE.Group(); g.add(man.mesh('v_case')); const cord = man.mesh('v_pull'), hang = new THREE.Group(); hang.position.set(.118, .372, .128); cord.position.set(-.118, -.372, -.128); hang.add(cord); g.add(hang); const N = 9, S = []; for (let i = 0; i < N; i++) { const m = man.mesh('v_slat'); m.position.set(0, .206 - .108 + i * .027, .133); g.add(m); S.push({ m, s: new Spring(190, 13, 1.2) }); } const c1 = new Spring(38, 1.6), c2 = new Spring(38, 1.6); let was = 0, hold = 0;
  const dark = new THREE.Mesh(new THREE.BoxGeometry(.292, .248, .20), surface(5)); dark.position.set(0, .206, -.02);
  return { g, rest: () => { S.forEach((q) => { q.s.x = .12; q.s.v = 0; }); was = -.2; }, rush: () => { hold = 1.15; }, arrive: (k) => { S.forEach((q) => { q.s.x = q.s.to = k ? 1.32 : .2; }); hold = k ? .75 : 0; }, land: (h) => { S.forEach((q) => { q.s.v += (Math.random() - .5) * 9; }); c1.v += h * .5; }, step(dt, s) { hold = Math.max(0, hold - dt); S.forEach((q, i) => { const d = Math.abs(i - (N - 1) / 2) / N; q.s.to = hold > .0 || s.up ? 1.34 : .10 + Math.max(0, -s.pitch) * .9 - Math.max(0, s.pitch) * .8 + Math.sin(s.t * .8 - i * .35) * .05; q.s.k = hold > 0 ? 520 : 60 + 90 * (1 - d); q.s.c = hold > 0 ? 24 : 11; q.m.rotation.x = q.s.step(dt); }); c1.v += (was - s.yaw) * 14; was = s.yaw; c1.step(dt); c2.step(dt); hang.rotation.z = c1.x * .8; hang.rotation.x = c2.x * .3; } };
}
// ---- 4. Periscope: comes up out of the collar, looks around, ducks
function scope(man) {
  const g = new THREE.Group(), top = new THREE.Group(), tube = man.mesh('p_tube'); g.add(man.mesh('p_foot'), tube, top); for (const n of ['p_top', 'p_lens', 'p_glint']) top.add(man.mesh(n)); const up = new Spring(52, 9.5), spin = new Spring(70, 11), tilt = new Spring(70, 11); let hold = 0, idle = 0;
  return { g, turns: 0, rest: () => { up.x = .165; up.v = 0; spin.x = -.2; }, rush: () => { hold = 1.0; }, arrive: (k) => { up.x = k ? 0 : .16; hold = k ? .55 : 0; }, land: () => { up.v -= .4; }, step(dt, s) { hold = Math.max(0, hold - dt); up.k = hold ? 190 : 46; up.c = hold ? 20 : 8.5; up.to = hold || s.up ? -.02 : .165 + s.pitch * .05 + Math.sin(s.t * .7) * .006; up.step(dt); spin.to = s.yaw * .95; spin.step(dt); tilt.to = -s.pitch * .5; tilt.step(dt); tube.position.y = .02 + up.x * .55; top.position.y = .075 + up.x; top.rotation.set(tilt.x * .3, spin.x, 0, 'YXZ'); } };
}
```

## 8. Feathers

70 small curved blades, reused in turn: a burst of 5 to 9 when he is poked, when a head pops off and when one lands. They leave with .8 to 1.3 m/s, brake at once and sink at .2 m/s, rocking, and lie on the floor until they fade after nine seconds.

## 9. Camera and scroll

Page height 330 svh (360 svh upright). `S` follows `scrollY / H` at rate 6.5 per second. `H` is the small height of the screen (`100svh`, measured on a hidden element), never `innerHeight`: on a phone the bars of the browser come and go, `innerHeight` changes with them and the picture would jump. The canvas covers the large height `L` (`100lvh`, `setViewOffset(W, H, 0, 0, W, L)`), the text layers are `100svh` high, and a resize that changes neither `W`, `H` nor `L` is ignored; the framing blends between three settings of [height looked at, metres in the picture, shift]:

```js
const VIEW = { wide: [{ y: 1.665, h: 1.18, x: 0, up: 0 }, { y: 1.06, h: 2.42, x: 0, up: 0 }, { y: 1.32, h: 1.78, x: .34, up: 0 }], tall: [{ y: 1.52, h: 1.50, x: .22, up: .02 }, { y: 1.00, h: 2.78, x: 0, up: -.18 }, { y: 1.44, h: 1.95, x: 0, up: .36 }] };
```

Field of view 26°. Sections fade over .3 screens and move 26 px. Fast pointer: more than 3.4 screen heights per second, then nothing for 1.3 s.

## 10. Words

```js
export const COPY = {
  en: { title: 'Nikdo: lend him a head', h: ['LEND HIM', 'A HEAD.'], sub: 'He came without one. Nikdo is Czech for nobody.', more: 'Scroll for the rest of him', pick: 'Pick a head', themes: 'Colour', themeNames: { yolk: 'Yolk', cobalt: 'Cobalt', brick: 'Brick', chalk: 'Chalk' }, lang: 'FR', langLabel: 'Passer en français', on: 'Turn the sound on', off: 'Turn the sound off',
    heads: [['Moth', 'Two feathers for feeling the room. They fold if you rush him.'], ['Bowl', 'Eleven litres and one tenant. She follows you with her whole body.'], ['Blinds', 'Look through them: nobody home. Come at him fast and they slam shut.'], ['Scope', 'Rises out of the collar to see who is there. Ducks if it is you.']],
    h2: ['NOBODY,', 'FULL LENGTH.'], facts: { collar: ['Collar', 'Takes any head up to 19 cm across'], down: ['Filling', '900 g of down. No one else inside'], strap: ['Harness', 'So he can be hung up after the shoot'], boots: ['Boots', 'Size 47. Nobody’s'] },
    h3: ['HE IS FREE', 'ON THURSDAY.'], body: 'Nikdo stands in for anyone: lookbooks, shop windows, record covers. Give him a head, a colour and a job. We write the request for you.', job: 'His job', jobs: ['Stand still', 'Look at the product', 'Be somebody else', 'Turn up'], days: 'Days', copy: 'Copy the request', copied: 'Copied. Paste it into a mail to book@nikdo.example', day: (n) => n === 1 ? '1 day' : n + ' days', brief: (h, c, j, n, d) => `Hello Nikdo,\n\nWe would like to book you for ${n === 1 ? 'one day' : n + ' days'}, starting ${d}.\nHead: ${h}. Colour: ${c}.\nThe job: ${j.toLowerCase()}.\n\nYou do not have to say anything.`, noGL: 'This page draws with WebGL 2, which this browser does not offer.' },
  fr: { title: 'Nikdo : prête-lui une tête', h: ['PRÊTE-LUI', 'UNE TÊTE.'], sub: 'Il est venu sans. Nikdo, c’est «\u00a0personne\u00a0» en tchèque.', more: 'Fais défiler pour voir le reste', pick: 'Choisis une tête', themes: 'Couleur', themeNames: { yolk: 'Jaune d’œuf', cobalt: 'Cobalt', brick: 'Brique', chalk: 'Craie' }, lang: 'EN', langLabel: 'Switch to English', on: 'Mettre le son', off: 'Couper le son',
    heads: [['Papillon', 'Deux plumes pour sentir la pièce. Elles se replient si tu le brusques.'], ['Bocal', 'Onze litres et une locataire. Elle te suit de tout son corps.'], ['Stores', 'Regarde à travers : personne. Fonce sur lui et ils claquent.'], ['Périscope', 'Il sort du col pour voir qui est là. Il replonge si c’est toi.']],
    h2: ['PERSONNE,', 'EN PIED.'], facts: { collar: ['Col', 'Accepte toute tête jusqu’à 19 cm de large'], down: ['Garnissage', '900 g de duvet. Personne d’autre dedans'], strap: ['Harnais', 'Pour le suspendre après la séance'], boots: ['Bottes', 'Du 47. À personne'] },
    h3: ['IL EST LIBRE', 'JEUDI.'], body: 'Nikdo remplace n’importe qui : lookbook, vitrine, pochette de disque. Donne-lui une tête, une couleur et un travail. On écrit la demande à ta place.', job: 'Son travail', jobs: ['Ne pas bouger', 'Regarder le produit', 'Être quelqu’un d’autre', 'Venir'], days: 'Durée', copy: 'Copier la demande', copied: 'Copié. Colle-le dans un mail à book@nikdo.example', day: (n) => n === 1 ? '1 jour' : n + ' jours', brief: (h, c, j, n, d) => `Bonjour Nikdo,\n\nNous aimerions te réserver pour ${n === 1 ? 'une journée' : n + ' jours'}, à partir du ${d}.\nTête : ${h}. Couleur : ${c}.\nLe travail : ${j.toLowerCase()}.\n\nTu n’es pas obligé de parler.`, noGL: 'Cette page dessine avec WebGL 2, que ce navigateur ne propose pas.' },
};
```

The headlines have two lines of exactly the same length: set both to `inline-block`, measure them at width 50 % and 150 %, and find each line's own `font-stretch` by bisection.

## 11. Layout

```css
:root{--m:clamp(18px,2.6vw,40px);--ink:#4a1800;--page:#ffb300;--pale:#fff7df;--deep:#c25e00}
[data-theme=cobalt]{--ink:#04083a;--page:#2b49ff;--pale:#f0f3ff;--deep:#0f1f94}
[data-theme=brick]{--ink:#2c0400;--page:#e63e1d;--pale:#fff2ea;--deep:#8c1206}
[data-theme=chalk]{--ink:#232227;--page:#dcd8d3;--pale:#fff;--deep:#8d8a90}
*{box-sizing:border-box;margin:0}
html{background:var(--page);scrollbar-width:none}
html::-webkit-scrollbar{display:none}
body{height:330vh;height:330svh;color:var(--ink);font:480 16px/1.35 Anybody,system-ui,sans-serif;font-stretch:88%;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent;transition:color .5s .2s;overflow-x:hidden}
[data-theme=cobalt]{color:var(--pale)}
button{font:inherit;color:inherit;font-stretch:inherit;border:0;background:none;padding:0;cursor:pointer}
button:focus-visible,input:focus-visible+span{outline:3px solid currentColor;outline-offset:3px}
#view,#lines{position:fixed;left:0;top:0;width:100%;height:100vh;height:100lvh;display:block}
#probe{position:absolute;left:0;top:0;width:0;visibility:hidden}#probe i{position:absolute;height:100vh;height:100svh}#probe i+i{height:100vh;height:100lvh}
#view{touch-action:pan-y;cursor:grab}
#view.held{cursor:grabbing}
#lines{pointer-events:none}
#lines path{fill:none;stroke:var(--pale);stroke-width:2.200;stroke-linecap:round}
#lines circle{fill:var(--pale)}
header{position:fixed;left:var(--m);right:var(--m);top:clamp(14px,2.8vh,28px);display:flex;justify-content:space-between;pointer-events:none}
header>*{pointer-events:auto}
.themes,.tools{display:flex;gap:8px}
.themes button{width:44px;height:44px;border-radius:50%;display:grid;place-items:center}
.themes i{width:30px;height:30px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 2px var(--d);transition:transform .3s cubic-bezier(.3,1.7,.5,1)}
.themes button:hover i{transform:scale(1.14)}
.themes [aria-checked=true] i{box-shadow:inset 0 0 0 2px var(--d),inset 0 0 0 6px var(--c),inset 0 0 0 16px var(--d)}
.tools button{min-width:44px;height:44px;border-radius:22px;background:var(--pale);color:var(--k,#232227);display:grid;place-items:center;font-weight:650;font-size:14px;transition:transform .3s cubic-bezier(.3,1.7,.5,1)}
.tools button:hover{transform:scale(1.07)}
.tools svg{width:22px;height:22px;fill:currentColor}
.tools .wave,.tools .mute{fill:none;stroke:currentColor;stroke-width:1.900;stroke-linecap:round}
#sound[aria-pressed=false] .wave,#sound[aria-pressed=true] .mute{display:none}
main section{position:fixed;left:0;right:0;top:0;height:100vh;height:100svh;pointer-events:none;visibility:hidden}
h1,.big{font-weight:860;font-size:clamp(40px,5.700vw,96px);line-height:.86;letter-spacing:-.012em}
h1 span,.big span{display:block;white-space:nowrap}
.lead{position:absolute;left:var(--m);bottom:clamp(20px,4vh,40px)}
.sub{margin-top:14px;font-size:18px;max-width:25ch;line-height:1.25}
.pick{position:absolute;right:var(--m);bottom:calc(clamp(16px,3.4vh,32px) + 52px);width:326px;padding:18px 18px 18px;border-radius:26px;background:var(--pale);color:var(--ink)}
.pick h2{font-weight:820;font-size:30px;line-height:1;font-stretch:125%}
.pick p{margin:8px 0 15px;min-height:2.700em;text-wrap:pretty}
.heads{display:flex;gap:7px;pointer-events:auto}
.heads button{width:67px;height:67px;border-radius:50%;background:var(--page);overflow:hidden;transition:transform .3s cubic-bezier(.3,1.7,.5,1),box-shadow .2s;flex:none}
.heads button:hover{transform:translateY(-4px)}
.heads canvas{width:100%;height:100%;display:block}
.heads [aria-checked=true]{box-shadow:0 0 0 2.500px var(--pale),0 0 0 6px var(--ink)}
.more{position:absolute;left:50%;bottom:clamp(16px,3.4vh,32px);transform:translateX(-50%);display:flex;align-items:center;gap:9px;height:44px;padding:0 18px;border-radius:22px;background:var(--pale);color:#232227;font-weight:600;pointer-events:auto;white-space:nowrap}
.more svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#s2 .big{position:absolute;left:var(--m);bottom:clamp(20px,4vh,40px)}
#s2 dl>div{position:absolute;width:max-content;max-width:226px;line-height:1.220;padding:10px 16px 12px 30px;border-radius:10px;background:radial-gradient(circle at 13px 17px,var(--deep) 4.500px,var(--pale) 5.200px);color:var(--ink)}
#s2 dl>.l{padding:10px 30px 12px 16px;background:radial-gradient(circle at calc(100% - 13px) 17px,var(--deep) 4.500px,var(--pale) 5.200px)}
#s2 dt{font-weight:760;font-stretch:115%;font-size:17px;margin-bottom:3px}
#s2 dd{margin:0}
.book{position:absolute;left:var(--m);top:50%;transform:translateY(-47%);width:min(440px,44vw);padding:28px 28px 22px;border-radius:30px;background:var(--pale);color:var(--ink)}
#s3 .big{font-size:clamp(34px,4.500vw,66px)}
.text{margin:18px 0 20px;text-wrap:pretty}
form{pointer-events:auto}
fieldset{border:0;padding:0;display:flex;flex-wrap:wrap;gap:7px}
legend,.dl{font-weight:700;margin-bottom:8px;padding:0}
.jobs label{cursor:pointer}
.jobs input{position:absolute;opacity:0}
.jobs span{display:block;padding:0 16px;height:44px;line-height:42px;border-radius:22px;box-shadow:inset 0 0 0 2px currentColor;transition:background .2s,color .2s}
.jobs input:checked+span{background:var(--ink);color:var(--pale);box-shadow:none;font-weight:600}
.row{display:flex;align-items:center;gap:8px;margin:16px 0 20px}
.row .dl{margin:0 8px 0 0}
.row button{width:44px;height:44px;border-radius:50%;box-shadow:inset 0 0 0 2px currentColor;font-size:25px;font-weight:600;line-height:1}
.row output{min-width:72px;text-align:center;font-weight:600}
.send{height:52px;padding:0 24px;border-radius:26px;background:var(--ink);color:var(--pale);font-weight:680;font-size:17px;transition:transform .3s cubic-bezier(.3,1.7,.5,1)}
.send:hover{transform:scale(1.03)}
.done{margin-top:11px;min-height:1.350em;font-weight:600}
```

Swing tags: position of each tag in % of the screen, a string as a quadratic curve that sags, from the hole in the tag to the thing it is about (`collar`, `strap`, `down`, `boots`), projected every frame. The four small heads in the picker are rendered once with the page's own shaders, 160 × 160, and again when the colour changes. Keep the bottom right corner (200 × 46 px) free.

## 12. Sound

Off until asked for, all synthesised: a cork (210 to 720 Hz in 70 ms), down (low-passed noise that closes), a landing (118 to 50 Hz) with water drops, slats or a dry hinge on top depending on the head, a soft sweep for the colour change.

## 13. Access

Heads and colours are radio groups with names in both languages, 1 to 4 and T work from the keyboard, sections out of sight are `inert`, the form is a real form, the result is announced. With reduced motion he breathes no more and the scroll does not glide.

## 14. Check before you say it is done

- Click all four heads quickly one after the other: never two heads in the collar, never none for longer than half a second.
- Whip the pointer across him with every head on.
- Bowl: the letters behind the water are bent and upside down at the edge; the water line stays level when he turns.
- Blinds: you can see the wall through them.
- Change the colour while a head is falling. The small pictures change too.
- Cobalt has light text, the other three dark; every word is readable in all four, in all three sections.
- 390 × 664 (an iPhone with its bars), 390 × 844, 1280 × 720 and 1440 × 900, English and French: no text is cut, the tags do not leave the screen.
