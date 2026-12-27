Build **Chapeau**, a small cinema where you try the seat before you buy it. One real-time 3D hall fills the screen, a film is running in it, and **the film is the lamp**: whatever colour is on the screen falls on the walls, the seats and the backs of the heads.

What the visitor sees and does:

1. **The hall from above, half dark.** A lighthouse at dusk on the screen, the whole room blue. Free seats glow yellow in slow waves, the others are taken: pairs leaning together, people alone, and near the middle one gentleman with a top hat.
2. **Point at a seat**: it folds down, a small tag shows its number and price. **Click it** and the camera flies there and sits down.
3. **You see the film exactly as from that seat.** Drag to look around: neighbours, the wall lamps, the booth behind you. Arrows try the seat next door. The card says how far the screen is, how many degrees of your view it fills, and what the house thinks of the seat ("Bring your neck.").
4. **Behind the hat it costs half.** The hat covers the picture and the subtitles. Press "Excuse me, sir": "Oh. Pardon." He takes it off for five seconds. The little hat on the logo does the same.
5. **House lights** on or off with a switch.
6. **Take the seat**: a pink ticket rises. **Tear off** the stub by dragging or clicking.
7. **Lights out.** The curtain closes, footlights on the velvet, opens again: 3, 2, 1, title, and the film plays from the beginning: "The Keeper's Night Off", nine photographs that move, with subtitles. A lighthouse keeper goes dancing for one night and a ship finds the mirror ball instead of his light.
8. The End, the lights come up, the curtain closes, the gentleman lifts his hat. "Chapeau." "Another seat" brings you back up, with a new audience.

It must run at a steady 60 fps or more. Never fake motion with a low frame rate or CSS steps. While the ticket is on screen give its two halves `will-change: transform, opacity`, so that the tear starts at once.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no controls, no loaders, no post-processing library.

Files: `index.html`, `css/style.css`, `js/main.js` (camera, seats, words), `js/hall.js` (hall, seats, people, beam), `js/film.js` (the film), `js/gfx.js` (glow and tone), `js/pace.js`, `js/copy.js`, `js/sound.js`.

Metres, y up, the screen stands at z = 0, the audience sits at +z: 10 rows of 14 seats on arcs. Everything advances from one `tick(dt)` with `dt` capped at 50 ms.

The markup:

```html
<body class="loading">
<canvas id="view" aria-hidden="true"></canvas>
<div class="shade" aria-hidden="true"></div>
<header>
  <p class="logo"><svg viewBox="0 0 32 24" aria-hidden="true"><path d="M8.500 1.500h15l-.8 15.500H9.300z"/><path class="rib" d="M9 12h14l-.2 3.800H9.200z"/><path d="M1.500 17.500c4-1.600 25-1.600 29 0 1 2-1.200 3.600-3.800 3.300-5-.7-16.400-.7-21.400 0-2.600.3-4.800-1.300-3.800-3.300z"/></svg>Chapeau</p>
  <div class="tools"><button id="lights" type="button" aria-pressed="true"><i></i><span></span></button><button id="lang" type="button"></button><button id="sound" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="wave" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/><path class="mute" d="M16 9.500l5 5M21 9.500l-5 5"/></svg></button></div>
</header>
<main>
  <section class="hello"><h1></h1><p class="intro"></p><ul class="menu"></ul></section>
  <section class="card" aria-live="polite">
    <b class="id"></b>
    <div class="facts"><p class="note"></p><p class="small"><span class="far"></span><span class="wide"></span></p></div>
    <div class="moves"><p class="near"></p><div class="pad"><button id="pf" type="button">&uarr;</button><button id="pl" type="button">&larr;</button><button id="pb" type="button">&darr;</button><button id="pr" type="button">&rarr;</button></div></div>
    <div class="acts"><b class="pr"></b><button id="take" type="button"></button><button id="pardon" type="button"></button><button id="up" type="button"></button></div>
  </section>
  <section class="ticket"><div class="part"><p class="tf"></p><p class="big"><span class="t1"></span><span class="t2"></span></p><p class="line"><span>20:40</span><span class="t3"></span><span class="t4"></span></p></div><button class="stub" type="button"><span class="tearL"></span><b class="stubid"></b></button></section>
  <section class="cine"><button id="leave" type="button"></button><p class="look"></p></section>
  <section class="bye"><h2></h2><p class="byeL"></p><button id="again" type="button"></button></section>
</main>
<p class="sorry" aria-live="polite"></p>
<div id="tag" aria-hidden="true"></div>
</body>
```

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/chapeau/` (link to the files or download them into the same paths).

| File | What it is |
|---|---|
| `assets/hall.bin` | 1.8 MB, gzip. Hall, seat, armrest, five people, hat, and for every point its light in eight numbers. |
| `assets/s1.webp` … `s9.webp` | The nine pictures of the film, 1760 × 754. |
| `fonts/poster.woff2` | A heavy, slightly drunk poster face: headline, seat numbers, title, ticket. |
| `fonts/onest.woff2` | Onest, variable: everything else, and the subtitles in italic. |

`hall.bin` after unpacking: a uint32 with the length of the header, the header as JSON, then the arrays. `b[name] = [offset, count, type]`, `m[name] = [points, triangles]`.

- Hall: `p` (x, y, z as uint16 between `lo` and `hi`, fourth value 1 = curtain), `n` (normal, material number), `l` (light, 8 bytes), `i`.
- Small parts, one unit = 1/20000 m: `s` seat (part 0 back cushion, 1 wooden shell, 2 the part that folds), `a` armrest, `k0` … `k4` people (part 0 coat, 1 head, 2 hair), `h` the hat, each with `…p`, `…n`, `…i`.
- `sx` and `ax`: x, y, z and angle of every seat and armrest. `sl`, `al`: light per seat and point. `hl`: light at every seat for six directions, for the people.
- Materials: 0 plaster, 1 ribbed wall, 2 carpet, 3 stage, 4 curtain, 5 brass, 6 black, 7 lamp glass, 8 cove, 9 exit sign, 10 step light, 11 door.

**The eight numbers**: light from the six fields of the screen (three across, two down, from the bottom left), from the house lights, from the small lamps. Stored as square root. Multiply the first six by the present average colour of each field, add the rest, and the room is lit correctly for any picture, for nothing.

## 3. The film, complete

It is drawn into one 1200 × 502 texture with mipmaps: picture, slow camera move, flicker, dots of the mirror ball, subtitles, grain, leader. A second pass reads the six averages for the light. In the overview it loops without leader and end.

```js
// The film: nine photographs, moved by hand, with a leader, a title and an end. It is drawn into one texture that also lights the hall.
import * as THREE from 'three';
const W = 1200, H = 502, ease = (t) => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// [picture, seconds, from (x, y, zoom), to, effect]
export const SHOTS = [
  ['s1', 5.0, [.40, .52, 1.02], [.44, .50, 1.16], 1], ['s2', 4.4, [.52, .50, 1.10], [.46, .50, 1.02], 2], ['s3', 4.8, [.42, .52, 1.10], [.60, .52, 1.10], 0], ['s4', 4.2, [.50, .50, 1.02], [.50, .46, 1.18], 3], ['s5', 5.2, [.46, .50, 1.14], [.54, .50, 1.04], 4],
  ['s6', 4.6, [.50, .50, 1.30], [.50, .50, 1.06], 5], ['s7', 5.2, [.46, .50, 1.02], [.54, .48, 1.12], 6], ['s8', 4.8, [.55, .52, 1.12], [.47, .52, 1.05], 0], ['s9', 6.0, [.50, .56, 1.20], [.50, .48, 1.02], 7],
];
export const LEADER = 3, TITLE = 3.4, FIN = 4, BODY = SHOTS.reduce((s, q) => s + q[1], 0), LENGTH = LEADER + TITLE + BODY + FIN, START = LEADER + TITLE;
const FS = `varying vec2 v; uniform sampler2D uA, uB, uX; uniform vec4 uRa, uRb; uniform float uMix, uFa, uFb, uT, uOn, uTxt, uLead, uBlack, uKa, uKb;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
vec3 dots(vec2 p, float t, float col){ vec3 c = vec3(0.); for (int k = 0; k < 2; k++) { float s = k == 0 ? 11. : 17.; vec2 q = vec2(p.x * 2.39 + t * (k == 0 ? .16 : -.11), p.y + .05 * sin(p.x * 5. + t)) * s, i = floor(q), f = fract(q) - .5; float r = h(i + float(k) * 7.); vec2 o = (vec2(h(i + 3.), h(i + 9.)) - .5) * .5; float d = smoothstep(.20, .05, length((f - o) * vec2(1., 1.3))) * step(.45, r) * (.55 + .45 * sin(t * 2. + r * 40.)); c += d * mix(vec3(1., .96, .88), .5 + .5 * cos(6.283 * (r * 3. + vec3(0., .33, .67))), col); } return c; }
vec3 shot(sampler2D s, vec4 r, float fx, float t, float asp){ vec2 u = (v - .5) / r.z; u.y *= 1.; u = vec2(u.x, u.y) + r.xy; if (fx == 5.) u.y += .006 * sin(t * .9) + .0025 * sin(u.x * 9. + t * 1.3); if (fx == 0.) u.y += .0012 * sin(t * 13.); vec3 c = texture2D(s, u).rgb;
  if (fx == 1.) { vec2 d = (u - vec2(.268, .805)) * vec2(2.39, 1.); float a = atan(d.y, d.x), w = t * .8; c += vec3(1., .86, .6) * exp(-pow(abs(sin((a - .05) * .5 - sin(w) * .10)) * 26., 2.)) * smoothstep(.02, .25, d.x) * .10 * (.7 + .3 * sin(w)); }
  if (fx == 2.) c *= .94 + .05 * sin(t * 7.) * sin(t * 3.1) + .02 * sin(t * 23.); if (fx == 3.) c *= .90 + .10 * step(.12, n(vec2(t * 9., 1.))) + .05 * sin(t * 50.) * step(.93, n(vec2(t * 2., 5.)));
  if (fx == 4.) c += dots(u, t, 0.) * .32 * (.35 + dot(c, vec3(.4))); if (fx == 6.) { float a = u.x * 17. + u.y * 6. * sin(t * .3); c *= .80 + .55 * pow(n(vec2(a - t * .9, t * .12)), 2.) * smoothstep(.0, .5, dot(c, vec3(.4)) * 1.8 + .3); } if (fx == 7.) c += dots(u, t * .8, 1.) * .30 * smoothstep(.05, .9, u.y + .2); return c; }
void main(){ vec3 c = shot(uA, uRa, uFa, uT, 1.); if (uMix > 0.) c = mix(c, shot(uB, uRb, uFb, uT, 1.), uMix); c *= uOn;
  if (uLead > 0.) { vec2 p = (v - .5) * vec2(2.39, 1.); float r = length(p), a = atan(p.x, p.y) / 6.2832 + .5, k = fract(uLead); vec3 q = vec3(.80, .77, .68) * (a < 1. - k ? .72 : 1.); q *= 1. - .85 * (smoothstep(.006, .003, abs(r - .40)) + smoothstep(.006, .003, abs(r - .36)) + smoothstep(.0035, .0015, abs(p.x)) + smoothstep(.0035, .0015, abs(p.y))); q *= .88 + .2 * n(vec2(v.x * 90., uT * 24.)) * n(v * 7. + floor(uT * 24.)); c = q; }
  vec4 x = texture2D(uX, v); c = mix(c, x.rgb / max(x.a, .001), x.a * uTxt); float g = h(gl_FragCoord.xy + floor(uT * 24.) * 17.) - .5; c += g * .055 * (1. - .5 * dot(c, vec3(.33))); vec2 e = v - .5; c *= 1. - dot(e, e) * .45; c *= 1. - uBlack; gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`;
export class Film {
  constructor(r, copy) {
    this.r = r; this.copy = copy; this.t = START; this.loop = true; this.rt = new THREE.WebGLRenderTarget(W, H, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }); this.zone = new THREE.WebGLRenderTarget(3, 2, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.tex = {}; const c = this.cv = document.createElement('canvas'); c.width = W; c.height = H; this.txt = new THREE.CanvasTexture(c); this.txt.premultiplyAlpha = true; this.said = null; this.black = 0;
    const V = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', q = new THREE.PlaneGeometry(2, 2); this.cam = new THREE.Camera(); this.u = { uA: { value: null }, uB: { value: null }, uX: { value: this.txt }, uRa: { value: new THREE.Vector4() }, uRb: { value: new THREE.Vector4() } }; for (const k of ['uMix', 'uFa', 'uFb', 'uT', 'uOn', 'uTxt', 'uLead', 'uBlack', 'uKa', 'uKb']) this.u[k] = { value: 0 };
    const mk = (u, f) => { const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false })), s = new THREE.Scene(); m.frustumCulled = false; s.add(m); return s; }; this.scene = mk(this.u, FS);
    // six averages of the picture, linear light: this is what falls on the seats
    this.zs = mk({ uF: { value: this.rt.texture } }, 'varying vec2 v; uniform sampler2D uF; void main(){ vec3 c = vec3(0.); vec2 o = floor(v * vec2(3., 2.)); for (int i = 0; i < 4; i++) for (int j = 0; j < 3; j++) { vec3 k = textureLod(uF, (o + (vec2(i, j) + .5) / vec2(4., 3.)) / vec2(3., 2.), 5.5).rgb; c += pow(k, vec3(2.2)); } gl_FragColor = vec4(c / 12., 1.); }');
  }
  async load(tell) { let n = 0; await Promise.all(SHOTS.map(async ([k]) => { const im = new Image(); im.src = `assets/${k}.webp`; await im.decode().catch(() => {}); let s = im; if (!im.naturalWidth) { s = document.createElement('canvas'); s.width = 64; s.height = 27; const x = s.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 27), i = +k[1]; g.addColorStop(0, `hsl(${i * 47},70%,55%)`); g.addColorStop(1, `hsl(${i * 47 + 60},70%,18%)`); x.fillStyle = g; x.fillRect(0, 0, 64, 27); } const t = new THREE.Texture(s); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; this.r.initTexture(t); this.tex[k] = t; tell(++n / SHOTS.length); })); }
  text(kind, s) { // subtitles and cards are part of the picture, as they should be
    const key = kind + '|' + s; if (key === this.said) return; this.said = key; const x = this.cv.getContext('2d'); x.clearRect(0, 0, W, H); if (s) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      if (kind === 'sub') { x.font = 'italic 600 30px Onest'; x.lineWidth = 7; x.strokeStyle = 'rgba(0,0,0,.72)'; x.fillStyle = '#fff3c4'; s.split('\n').forEach((l, i, a) => { const y = H - 40 - (a.length - 1 - i) * 38; x.strokeText(l, W / 2, y); x.fillText(l, W / 2, y); }); }
      else if (kind === 'num') { x.font = '250px Poster'; x.fillStyle = '#1a1712'; x.fillText(s, W / 2, H / 2 + 12); }
      else { const L = s.split('\n'), z = kind === 'fin' ? 120 : 76; x.fillStyle = '#ffd9d2'; x.font = `${z}px Poster`; L.forEach((l, i) => { x.font = `${i === L.length - 1 && kind === 'title' ? 24 : z}px ${i === L.length - 1 && kind === 'title' ? 'Onest' : 'Poster'}`; x.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * z * 1.18 + (i === L.length - 1 && kind === 'title' ? -4 : 0)); }); } }
    this.txt.needsUpdate = true;
  }
  tick(dt) {
    this.t += dt; const U = this.u; if (this.loop && this.t > START + BODY) this.t = START + (this.t - START - BODY); if (!this.loop && this.t > LENGTH) this.t = LENGTH; const t = this.t, C = this.copy(); U.uT.value = t; U.uLead.value = 0; U.uMix.value = 0; U.uOn.value = 0; U.uTxt.value = 1; U.uBlack.value = this.black; U.uA.value = U.uB.value = this.tex.s1;
    if (t < LEADER) { U.uLead.value = 3.001 - t + 1e-3; this.text('num', String(Math.ceil(3 - t - 1e-6) || 1)); }
    else if (t < START) { const k = t - LEADER; this.text('title', C.film.join('\n')); U.uTxt.value = ease(clamp(k / .5)) * ease(clamp((TITLE - k) / .6)); }
    else if (t < START + BODY) { let a = t - START, i = 0; while (a > SHOTS[i][1]) a -= SHOTS[i++][1]; const S = SHOTS[i], n = SHOTS[(i + 1) % SHOTS.length], set = (q, R, F, k) => { const e = k * .5 + ease(clamp(k)) * .5, f = q[2], g = q[3]; R.value.set(f[0] + (g[0] - f[0]) * e, f[1] + (g[1] - f[1]) * e, f[2] + (g[2] - f[2]) * e, 0); F.value = q[4]; const m = .5 / R.value.z; R.value.x = clamp(R.value.x, m, 1 - m); R.value.y = clamp(R.value.y, m, 1 - m); }; U.uA.value = this.tex[S[0]]; U.uB.value = this.tex[n[0]]; set(S, U.uRa, U.uFa, a / S[1]); set(n, U.uRb, U.uFb, -.0); U.uMix.value = i < SHOTS.length - 1 || this.loop ? ease(clamp((a - S[1] + .55) / .55)) : 0; U.uOn.value = i === 0 && !this.loop ? ease(clamp(a / .8)) : i === SHOTS.length - 1 && !this.loop ? ease(clamp((S[1] - a) / 1.2)) : 1; this.i = i; this.text('sub', C.subs[i]); U.uTxt.value = ease(clamp((a - .35) / .3)) * ease(clamp((S[1] - .45 - a) / .25)); }
    else { const k = t - START - BODY; this.text('fin', C.fin); U.uTxt.value = ease(clamp(k / .8)) * ease(clamp((FIN - .2 - k) / .8)); }
    const r = this.r; r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setRenderTarget(this.zone); r.render(this.zs, this.cam);
  }
}
```

## 4. The hall, complete

Polished things (brass, stage, armrests, the silk of the hat) mirror the screen: the reflected ray is cut with the canvas and the film is read there from a small mipmap. The beam is marched in 16 steps through the pyramid between booth and screen, the colour is the film itself, noise makes the dust. Heads get a thin line of light from the film.

```js
// The hall. Its light was traced beforehand, once for each sixth of the screen: whatever the film shows falls on walls, seats and faces.
import * as THREE from 'three';
export const ROWS = 10, SEATS = 14, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BOOTH = [0, 5.35, 17.25];
export async function load(url, tell) { const res = await fetch(url), size = +res.headers.get('content-length') || 1.78e6, rd = res.body.getReader(), got = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; got.push(value); n += value.length; tell(Math.min(1, n / size)); } const blob = new Blob(got), raw = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().catch(() => blob.arrayBuffer()), len = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))), T = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array, f4: Float32Array }, d = {}; for (const [k, [o, c, t]] of Object.entries(head.b)) d[k] = new T[t](raw, 4 + len + o, c); return { ...head, d }; }
const LIGHT = `uniform sampler2D uZone; uniform vec3 uHouse, uStep; uniform float uGain;
vec3 zn(int i){ return texelFetch(uZone, ivec2(i % 3, i / 3), 0).rgb; }
vec3 light(vec4 a, vec4 b, float z){ a *= a; b *= b; return uGain * .36 * (a.x * zn(0) + a.y * zn(1) + a.z * zn(2) + a.w * zn(3) + b.x * zn(4) + b.y * zn(5)) + 1.6 * b.z * uHouse + .45 * b.w * mix(uStep, vec3(.06, .95, .30) * 1.6, smoothstep(4.7, 3.9, z)); }`;
// polished things show the screen: follow the reflected ray to the canvas and read the film there, blurred by roughness
const MIRROR = `uniform sampler2D uFilm; uniform vec3 uScr; uniform float uOn;
vec3 mirror(vec3 P, vec3 R, float lod){ if (R.z > -.03) return vec3(0.); vec3 h = P + R * ((.06 - P.z) / R.z); vec2 u = vec2(h.x / uScr.x + .5, (h.y - uScr.z) / uScr.y); float b = .02 * exp2(lod * .55); vec2 e = smoothstep(vec2(-b), vec2(b), .5 - abs(u - .5)); return pow(textureLod(uFilm, clamp(u, .02, .98), lod).rgb, vec3(2.2)) * e.x * e.y * uOn; }`;
export class Hall {
  constructor(D, film, rnd) {
    this.D = D; this.scene = new THREE.Scene(); const [SW, SH, SB] = D.screen; this.SW = SW; this.SH = SH; this.SB = SB; const G = this.G = { uZone: { value: film.zone.texture }, uFilm: { value: film.rt.texture }, uHouse: { value: V3() }, uStep: { value: V3(1, .62, .28) }, uGain: { value: 9 }, uScr: { value: V3(SW, SH, SB) }, uOn: { value: 1 }, uT: { value: 0 }, uC: { value: 0 }, uGlow: { value: 1 }, uNum: { value: this.plates() } };
    this.room(D, G); this.chairs(D, G, rnd); this.crowd(D, G, rnd); this.screen(G); this.beam(G);
  }
  mat(vs, fs, u, o = {}) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: vs, fragmentShader: 'layout(location = 0) out vec4 o_;\n' + fs, ...o }); }
  tex(a, w, h) { // eight channels of light per point and seat, in two textures
    const A = new Uint8Array(w * h * 4), B = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) for (let k = 0; k < 4; k++) { A[i * 4 + k] = a[i * 8 + k]; B[i * 4 + k] = a[i * 8 + 4 + k]; } return [A, B].map((x) => { const t = new THREE.DataTexture(x, w, h, THREE.RGBAFormat); t.needsUpdate = true; return t; });
  }
  geo(name, D) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(D.d[name + 'p'], 4)); g.setAttribute('aN', new THREE.BufferAttribute(D.d[name + 'n'], 4, true)); g.setIndex(new THREE.BufferAttribute(D.d[name + 'i'], 1)); return g; }
  room(D, G) {
    const g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(D.d.l, 8); g.setAttribute('position', new THREE.BufferAttribute(D.d.p, 4, true)); g.setAttribute('aN', new THREE.BufferAttribute(D.d.n, 4)); g.setAttribute('aA', new THREE.InterleavedBufferAttribute(ib, 4, 0, true)); g.setAttribute('aB', new THREE.InterleavedBufferAttribute(ib, 4, 4, true)); g.setIndex(new THREE.BufferAttribute(D.d.i, 1));
    const m = this.mat(`${LIGHT} in vec4 aN, aA, aB; uniform vec3 uLo, uHi; uniform float uC; out vec3 P, N, E; flat out int mt; void main(){ P = mix(uLo, uHi, position.xyz); N = aN.xyz / 127.; mt = int(aN.w + .5); E = light(aA, aB, P.z); if (position4w > .00001) { float s = sign(P.x), u = (6.38 - abs(P.x)) / 1.62, k = smoothstep(0., 1., uC); P.x = s * (6.38 - u * mix(1.62, 6.46, k)); P.z = .42 + (P.z - .42) * mix(1., .55, k) + s * .03 * k; E = mix(E, E * .6 + uHouse * .035 * (1.3 - P.y * .12), k); } gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`.replace('in vec4 aN, aA, aB;', 'in vec4 aN, aA, aB; in float aW;').replace('position4w', 'aW'),
      `${MIRROR} in vec3 P, N, E; flat in int mt; uniform vec3 uHouse; uniform float uT, uC; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec3 n = normalize(N), V = normalize(cameraPosition - P); if (dot(n, V) < 0. && mt != 4) n = n; float nv = max(dot(n, V), 0.), F = pow(1. - nv, 5.); vec3 a = vec3(.5), c = vec3(0.), s = vec3(0.); vec3 R = reflect(-V, n);
  vec3 E1 = E + vec3(1., .58, .27) * uC * .42 * exp(-max(P.y - .8, 0.) * .55) * smoothstep(3.2, .4, P.z) * (.45 + .55 * max(dot(n, normalize(vec3(0., .8, 1.7) - vec3(0., P.y, P.z))), 0.)); if (mt == 0) { a = vec3(.60, .50, .42) * (.93 + .1 * n2(P.xz * 2.2 + P.y)); }
  else if (mt == 1) { float g = n2(vec2(P.z * 3., P.y * 34.)) * .5 + n2(vec2(P.z * 11., P.y * 90.)) * .5; a = vec3(.050, .125, .120) * (.75 + .5 * g); s = mirror(P, R, 5.) * (.035 + .5 * F); }
  else if (mt == 2) { vec2 q = P.xz * 3.1; vec2 i = floor(q), f = fract(q) - .5; float d = abs(f.x) + abs(f.y), dot_ = smoothstep(.30, .27, d) * smoothstep(.20, .23, d) + smoothstep(.09, .07, d); a = mix(vec3(.105, .030, .040), vec3(.34, .20, .075), dot_ * .75) * (.8 + .4 * n2(P.xz * 60.)); if (n.y < .5) a = vec3(.09, .03, .035); }
  else if (mt == 3) { float g = n2(vec2(P.x * 4.5, P.z * 55.)); a = vec3(.17, .075, .035) * (.7 + .5 * g) * (.85 + .15 * step(.03, fract(P.x * 5.5))); s = mirror(P, normalize(R + vec3(0., .01 * g, 0.)), 3.) * (.10 + .8 * F); }
  else if (mt == 4) { a = vec3(.42, .030, .045); float sh = pow(1. - abs(dot(normalize(N), V)), 2.5); c += E * vec3(.9, .25, .25) * sh * .35; }
  else if (mt == 5) { a = vec3(.42, .26, .09); s = mirror(P, R, 6.5) * vec3(1., .72, .34) * .34 + E * vec3(1., .7, .3) * .5; }
  else if (mt == 6) a = vec3(.012); else if (mt == 7) { a = vec3(.5, .42, .3); c += uHouse * 5.5 * (.55 + .45 * smoothstep(.0, 1., nv)); } else if (mt == 8) { a = vec3(.4); c += uHouse * 3.4; } else if (mt == 9) { a = vec3(.05, .2, .1); c += vec3(.03, .75, .25) * step(.2, abs(n.x)); } else if (mt == 10) { a = vec3(.3); c += vec3(1., .62, .28) * 1.3; } else if (mt == 11) { a = vec3(.10, .040, .028); s = mirror(P, R, 5.) * (.05 + .5 * F); }
  o_ = vec4(a * E1 + c + s, 1.); }`, { ...G, uLo: { value: V3(...D.lo) }, uHi: { value: V3(...D.hi) } }, { side: THREE.DoubleSide });
    const w = new Float32Array(D.d.p.length / 4); for (let i = 0; i < w.length; i++) w[i] = D.d.p[i * 4 + 3]; g.setAttribute('aW', new THREE.BufferAttribute(w, 1)); const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.scene.add(o);
  }
  plates() { const c = document.createElement('canvas'); c.width = 1120; c.height = 400; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1120, 400); x.fillStyle = '#fff'; x.font = '26px Poster'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let r = 0; r < ROWS; r++) for (let s = 0; s < SEATS; s++) x.fillText('ABCDEFGHJK'[r] + (s + 1), s * 80 + 40, r * 40 + 22); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; }
  chairs(D, G, rnd) {
    const n = ROWS * SEATS, S = this.S = Array.from({ length: n }, (_, i) => { const q = D.d.sx, x = q[i * 4], y = q[i * 4 + 1], z = q[i * 4 + 2], a = q[i * 4 + 3]; return { i, r: Math.floor(i / SEATS), s: i % SEATS, x, y, z, a, taken: false, fold: 0, vf: 0, to: 0, glow: 0 }; });
    const [A, B] = this.tex(D.d.sl, D.m.s[0], n), g = this.geo('s', D), pos = new THREE.InstancedBufferAttribute(new Float32Array(D.d.sx), 4); this.st = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); this.st.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', pos); g.setAttribute('iS', this.st); g.instanceCount = n;
    const VS = `${LIGHT} in vec4 aN, iP; in vec2 iS; uniform sampler2D uLA, uLB; out vec3 P, N, E, L; out vec2 S; flat out int pt, id; void main(){ vec3 p = position / 20000., n = aN.xyz; pt = int(position4 + .5); id = gl_InstanceID; L = p; if (pt == 2) { float a = -1.22 * (1. - iS.x), c = cos(a), s = sin(a); vec3 q = p - vec3(0., .44, .05); p = vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z) + vec3(0., .44, .05); n = vec3(n.x, c * n.y - s * n.z, s * n.y + c * n.z); } float C = cos(iP.w), Z = sin(iP.w); P = vec3(C * p.x + Z * p.z, p.y, -Z * p.x + C * p.z) + iP.xyz; N = vec3(C * n.x + Z * n.z, n.y, -Z * n.x + C * n.z); S = iS; ivec2 k = ivec2(gl_VertexID, gl_InstanceID); E = light(texelFetch(uLA, k, 0), texelFetch(uLB, k, 0), P.z); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`.replace('in vec4 aN, iP;', 'in vec4 aN, iP; in float aW;').replace('position4', 'aW');
    const FS = `${MIRROR} in vec3 P, N, E, L; in vec2 S; flat in int pt, id; uniform float uGlow, uT; uniform sampler2D uNum; void main(){ vec3 n = normalize(N), V = normalize(cameraPosition - P); float nv = max(dot(n, V), 0.), F = pow(1. - nv, 5.); vec3 R = reflect(-V, n), c;
  if (pt == 1) { float w = .8 + .3 * sin(L.x * 60. + sin(L.y * 9.) * 3.); c = vec3(.200, .080, .034) * w * E + mirror(P, R, 4.5) * (.04 + .7 * F); vec2 q = (L.xy - vec2(0., .955)) / vec2(.076, .030); if (abs(q.x) < 1. && abs(q.y) < 1. && L.z > .12) { vec2 u = (vec2(float(id % ${SEATS}), float(id / ${SEATS})) + vec2(q.x, -q.y) * vec2(.48, .46) + .5) / vec2(${SEATS}., ${ROWS}.); float t = texture(uNum, vec2(u.x, 1. - u.y)).r; c = mix(vec3(.62, .40, .15), vec3(.03), t) * (E * 1.6 + .035 + uGlow * S.y * .3); } float pl = .86 + .14 * sin(uT * 1.7 - float(id / ${SEATS}) * .8 + float(id % ${SEATS}) * .25), rim = smoothstep(.55, 1.12, L.y); c = c * (1. - .35 * S.y * uGlow) + vec3(1., .42, .014) * S.y * uGlow * pl * (.085 + .46 * rim * rim + .62 * pow(1. - nv, 2.)); }
  else { vec3 a = vec3(.36, .034, .040); float sheen = pow(1. - nv, 2.6); c = a * E + E * vec3(.9, .34, .30) * sheen * .30; float y = pt == 2 ? 1. : smoothstep(1.1, .45, L.y), pulse = .86 + .14 * sin(uT * 1.7 - float(id / ${SEATS}) * .8 + float(id % ${SEATS}) * .25); vec3 g = vec3(1., .46, .020) * S.y * uGlow * pulse; c = c * (1. - .5 * S.y * uGlow) + g * (.20 + .55 * y) * (.45 + .55 * nv) * (L.z < .12 + .17 * (L.y - .42) || pt == 2 ? 1. : .0); }
  o_ = vec4(c, 1.); }`;
    const part = (geom) => { const p = geom.getAttribute('position').array, k = p.length / 4, w = new Float32Array(k), q = new Int16Array(k * 3); for (let i = 0; i < k; i++) { w[i] = p[i * 4 + 3]; q[i * 3] = p[i * 4]; q[i * 3 + 1] = p[i * 4 + 1]; q[i * 3 + 2] = p[i * 4 + 2]; } geom.setAttribute('position', new THREE.BufferAttribute(q, 3)); geom.setAttribute('aW', new THREE.BufferAttribute(w, 1)); return geom; }; this.part = part;
    const o = new THREE.Mesh(part(g), this.mat(VS, FS, { ...G, uLA: { value: A }, uLB: { value: B } })); o.frustumCulled = false; this.scene.add(o);
    const m = ROWS * (SEATS + 1), [C1, C2] = this.tex(D.d.al, D.m.a[0], m), ga = part(this.geo('a', D)); ga.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(D.d.ax), 4)); ga.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(m * 2), 2)); ga.instanceCount = m;
    const arm = new THREE.Mesh(ga, this.mat(VS, `${MIRROR} in vec3 P, N, E, L; in vec2 S; flat in int pt, id; void main(){ vec3 n = normalize(N), V = normalize(cameraPosition - P); float nv = max(dot(n, V), 0.), F = pow(1. - nv, 5.); vec3 a = pt == 1 ? vec3(.27, .115, .045) * (.8 + .3 * sin(L.x * 260. + sin(L.z * 14.) * 2.)) : vec3(.030, .026, .026); o_ = vec4(a * E + mirror(P, reflect(-V, n), pt == 1 ? 3.6 : 5.) * (pt == 1 ? .07 + .8 * F : .03 + .3 * F), 1.); }`, { ...G, uLA: { value: C1 }, uLB: { value: C2 } })); arm.frustumCulled = false; this.scene.add(arm);
  }
  crowd(D, G) { // five kinds of people, and one gentleman with a hat
    this.HL = this.tex(D.d.hl, 6, ROWS * SEATS); this.kinds = []; const VS = `${LIGHT} in vec4 aN, iP, iC; in vec3 iH; in float aW; uniform sampler2D uLA, uLB; uniform float uT; out vec3 P, N, E, A, F; void main(){ vec3 p = position / 20000., n = aN.xyz; float ph = iC.w * 40., k = smoothstep(.95, 1.25, p.y), y = sin(uT * .23 + ph) * .16 * k * smoothstep(.2, 1., sin(uT * .11 + ph * 2.)), b = .018 * sin(uT * .5 + ph) + iH.y; p.x += b * (p.y - .5) * .9; p *= iH.x; float c0 = cos(y), s0 = sin(y); p = vec3(c0 * p.x + s0 * p.z, p.y, -s0 * p.x + c0 * p.z); n = vec3(c0 * n.x + s0 * n.z, n.y, -s0 * n.x + c0 * n.z); float C = cos(iP.w), Z = sin(iP.w); P = vec3(C * p.x + Z * p.z, p.y - iH.z * k, -Z * p.x + C * p.z) + iP.xyz; N = vec3(C * n.x + Z * n.z, n.y, -Z * n.x + C * n.z); vec3 q = N * N; int s = gl_InstanceIDx; vec4 a = vec4(0.), d = vec4(0.); ivec3 ax = ivec3(N.x > 0. ? 0 : 1, N.y > 0. ? 2 : 3, N.z > 0. ? 4 : 5); for (int i = 0; i < 3; i++) { a += q[i] * texelFetch(uLA, ivec2(ax[i], s), 0); d += q[i] * texelFetch(uLB, ivec2(ax[i], s), 0); } E = light(a, d, P.z) * mix(.45, 1., smoothstep(.45, 1.0, p.y)); F = light(texelFetch(uLA, ivec2(5, s), 0), texelFetch(uLB, ivec2(5, s), 0), P.z) * smoothstep(.8, 1.1, p.y); A = aW < .5 ? iC.rgb : aW < 1.5 ? vec3(.40, .23, .15) * (.55 + fract(ph) * .7) : mix(vec3(.018, .012, .010), vec3(.20, .12, .05), fract(ph * 3.1) * fract(ph * 1.7)); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`.replace('gl_InstanceIDx', 'int(iI + .5)').replace('in float aW;', 'in float aW, iI;'), FS = 'in vec3 P, N, E, A, F; void main(){ vec3 n = normalize(N), V = normalize(cameraPosition - P); float e = 1. - max(dot(n, V), 0.); o_ = vec4(A * E + E * .10 * pow(e, 2.5) + F * (.10 + .7 * A) * pow(e, 3.) * max(0., V.z), 1.); }';
    this.pm = this.mat(VS, FS, { ...G, uLA: { value: this.HL[0] }, uLB: { value: this.HL[1] } }); for (let k = 0; k < 5; k++) { const g = this.part(this.geo('k' + k, D)), n = 60, A = (w) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('iP', A(4)); g.setAttribute('iC', A(4)); g.setAttribute('iH', A(3)); g.setAttribute('iI', A(1)); g.instanceCount = 0; const o = new THREE.Mesh(g, this.pm); o.frustumCulled = false; this.scene.add(o); this.kinds.push(g); }
    const h = this.part(this.geo('h', D)); h.instanceCount = 1; this.hatU = { uM: { value: new THREE.Matrix4() }, uI: { value: 0 } }; this.hat = new THREE.Mesh(h, this.mat(`${LIGHT} in vec4 aN; uniform mat4 uM; uniform int uI; uniform sampler2D uLA, uLB; out vec3 P, N, E, L, F; void main(){ vec3 p = position / 20000.; L = p; P = (uM * vec4(p, 1.)).xyz; N = mat3(uM) * aN.xyz; vec3 q = N * N; ivec3 ax = ivec3(N.x > 0. ? 0 : 1, N.y > 0. ? 2 : 3, N.z > 0. ? 4 : 5); vec4 a = vec4(0.), d = vec4(0.); for (int i = 0; i < 3; i++) { a += q[i] * texelFetch(uLA, ivec2(ax[i], uI), 0); d += q[i] * texelFetch(uLB, ivec2(ax[i], uI), 0); } E = light(a, d, P.z); F = light(texelFetch(uLA, ivec2(5, uI), 0), texelFetch(uLB, ivec2(5, uI), 0), P.z); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`, `${MIRROR} in vec3 P, N, E, L, F; void main(){ vec3 n = normalize(N), V = normalize(cameraPosition - P); float nv = max(dot(n, V), 0.); vec3 a = L.y > .012 && L.y < .046 && length(L.xz) < .125 ? vec3(.30, .03, .05) : vec3(.016, .015, .018); o_ = vec4(a * E + E * .05 * pow(1. - nv, 2.) + F * .13 * pow(1. - nv, 3.) + mirror(P, reflect(-V, n), 4.) * (.05 + .6 * pow(1. - nv, 4.)), 1.); }`, { ...G, ...this.hatU, uLA: { value: this.HL[0] }, uLB: { value: this.HL[1] } }, { side: THREE.DoubleSide })); this.hat.frustumCulled = false; this.scene.add(this.hat); this.lift = 0; this.vl = 0; this.liftTo = 0;
  }
  seat(P) { // who sits where: P = [{ i, kind, col, k }]
    const n = [0, 0, 0, 0, 0]; for (const s of this.S) { s.taken = false; } for (const p of P) { const s = this.S[p.i], g = this.kinds[p.kind], j = n[p.kind]++; s.taken = true; s.p = p; g.getAttribute('iP').setXYZW(j, s.x, s.y, s.z, s.a); g.getAttribute('iC').setXYZW(j, ...p.col, p.k); g.getAttribute('iH').setXYZ(j, p.size, p.lean, 0); g.getAttribute('iI').setX(j, p.i); if (p.hat) { this.man = s; this.manJ = j; this.hatU.uI.value = p.i; } } this.kinds.forEach((g, k) => { g.instanceCount = n[k]; for (const a of ['iP', 'iC', 'iH', 'iI']) g.getAttribute(a).needsUpdate = true; });
  }
  screen(G) { const g = new THREE.PlaneGeometry(this.SW, this.SH); this.scr = new THREE.Mesh(g, this.mat('out vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', 'in vec2 v; uniform sampler2D uFilm; uniform float uOn; uniform vec3 uHouse; void main(){ vec3 c = pow(texture(uFilm, v).rgb, vec3(2.2)) * 1.35 * uOn; o_ = vec4(c + uHouse * .05, 1.); }', G)); this.scr.position.set(0, this.SB + this.SH / 2, .06); this.scene.add(this.scr); const m = new THREE.Mesh(new THREE.PlaneGeometry(this.SW + .5, this.SH + .46), new THREE.MeshBasicMaterial({ color: 0x000000 })); m.position.set(0, this.SB + this.SH / 2, .03); this.scene.add(m); }
  beam(G) { // the projector's light in the dust: march through the pyramid between booth and screen, the film itself is the colour
    const e = .004, z1 = .10, x = this.SW / 2, y0 = this.SB, y1 = this.SB + this.SH, p = [BOOTH[0] - e, BOOTH[1] - e, BOOTH[2], BOOTH[0] + e, BOOTH[1] - e, BOOTH[2], BOOTH[0] + e, BOOTH[1] + e, BOOTH[2], BOOTH[0] - e, BOOTH[1] + e, BOOTH[2], -x, y0, z1, x, y0, z1, x, y1, z1, -x, y1, z1], I = []; for (let k = 0; k < 4; k++) { const a = k, b = (k + 1) % 4; I.push(a, b, b + 4, a, b + 4, a + 4); } I.push(4, 5, 6, 4, 6, 7); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); this.beamU = { ...G, uB: { value: 1 }, uJ: { value: 0 } };
    const B = this.bm = new THREE.Mesh(g, this.mat('out vec3 P; void main(){ P = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', `in vec3 P; uniform sampler2D uFilm; uniform vec3 uScr; uniform float uT, uOn, uB, uJ; const vec3 S = vec3(${BOOTH.map((v) => v.toFixed(3))}); float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main(){ vec3 o = cameraPosition, d = normalize(P - o); float a = 0., b = 1e4; // inside all four sides and between booth and screen
  vec4 lim = vec4(-uScr.x * .5, uScr.x * .5, uScr.z, uScr.z + uScr.y) - vec4(S.xx, S.yy); float D = S.z - .06; for (int i = 0; i < 6; i++) { vec3 N; float k; if (i < 2) { N = vec3(1., 0., lim[i] / D); if (i == 1) N = -N; } else if (i < 4) { N = vec3(0., 1., lim[i] / D); if (i == 3) N = -N; } else N = vec3(0., 0., i == 4 ? -1. : 1.); vec3 q = i == 5 ? vec3(0., 0., .08) : S; float dn = dot(d, N), t = dot(q - o, N) / dn; if (dn > 0.) a = max(a, t); else b = min(b, t); } if (b <= a) discard;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uJ), st = (b - a) / 16.; vec3 c = vec3(0.); for (int i = 0; i < 16; i++) { vec3 p = o + d * (a + (float(i) + j) * st); float t = max((S.z - p.z) / D, .012); vec2 u = ((p.xy - S.xy) / t - lim.xz) / uScr.xy; vec2 e = smoothstep(vec2(0.), vec2(.04), u) * smoothstep(vec2(1.), vec2(.96), u); c += pow(textureLod(uFilm, u, 4.).rgb, vec3(2.2)) * e.x * e.y * (.35 + 1.3 * n(p * vec3(1.7, 2.1, 1.1) + vec3(uT * .10, -uT * .04, uT * .07))) / (.05 + t * t); } o_ = vec4(c * st * uOn * uB * .0062, 1.); }`, this.beamU, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide })); B.renderOrder = 5; B.frustumCulled = false; this.scene.add(B);
    const M = 260, d = new Float32Array(M * 3); for (let i = 0; i < M * 3; i++) d[i] = Math.random(); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(d, 3)); this.dustU = { ...G, uPx: { value: 1 }, uB: this.beamU.uB }; const D = new THREE.Points(dg, this.mat(`uniform sampler2D uFilm; uniform float uT, uPx, uOn, uB; uniform vec3 uScr; out vec3 c; void main(){ vec3 q = fract(position + vec3(sin(uT * .07 + position.y * 30.) * .06, uT * .006 * (.5 + position.x) , cos(uT * .05 + position.x * 40.) * .03)); float t = .08 + .9 * q.z; vec3 P = mix(vec3(${BOOTH}), vec3((q.x - .5) * uScr.x, uScr.z + q.y * uScr.y, .06), t); c = pow(textureLod(uFilm, q.xy, 4.).rgb, vec3(2.2)) * uOn * uB * .085 / (.05 + t * t) * (.4 + .6 * sin(uT * 1.3 + position.x * 90.)); vec4 v = viewMatrix * vec4(P, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * .008 / -v.z, 1., 5.); }`, 'in vec3 c; void main(){ vec2 q = gl_PointCoord - .5; o_ = vec4(c * smoothstep(.25, .02, dot(q, q)), 1.); }', this.dustU, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); D.renderOrder = 6; D.frustumCulled = false; this.scene.add(D);
  }
  tick(dt, t) {
    this.G.uT.value = t; let dirty = false; const n = Math.max(1, Math.ceil(dt / .006)); for (const s of this.S) { const to = s.taken || s.down ? 1 : 0; if (Math.abs(to - s.fold) > .0005 || Math.abs(s.vf) > .001) { for (let k = 0; k < n; k++) { s.vf += ((to - s.fold) * 150 - s.vf * 15) * dt / n; s.fold += s.vf * dt / n; } dirty = true; } const g = s.taken ? 0 : s.mine ? 0 : s.hot ? 1.5 : 1, e = s.glow + (g - s.glow) * (1 - Math.exp(-dt * 8)); if (Math.abs(e - s.glow) > .0002) { s.glow = e; dirty = true; } this.st.array[s.i * 2] = s.fold; this.st.array[s.i * 2 + 1] = s.glow; } if (dirty) this.st.needsUpdate = true;
    if (this.man) { for (let k = 0; k < n; k++) { this.vl += ((this.liftTo - this.lift) * 60 - this.vl * 12) * dt / n; this.lift += this.vl * dt / n; } const m = this.man, p = m.p, ph = p.k * 40, y = Math.sin(t * .23 + ph) * .16 * Math.max(0, Math.min(1, (Math.sin(t * .11 + ph * 2) - .2) / .8)), b = .018 * Math.sin(t * .5 + ph) + p.lean, L = this.lift, up = Math.sin(Math.PI * Math.min(1, L)), h = 1.352 * p.size, M = this.hatU.uM.value, loc = V3(b * .77 * .9 * p.size + .02 * up, h + up * .16 - L * .60, .043 * p.size - up * .10 - L * .32); M.compose(loc, new THREE.Quaternion().setFromEuler(new THREE.Euler(-.05 - L * 1.25, y * (1 - L), -.03 + up * .25)), V3(1.04, 1.04, 1.04)); M.premultiply(new THREE.Matrix4().makeRotationY(m.a).setPosition(m.x, m.y, m.z)); const H = this.kinds[p.kind].getAttribute('iH'); H.setZ(this.manJ, L * .10); H.needsUpdate = true; }
  }
}
```

## 5. Camera and hands

Eye height is 1.19 m above the row, field of view 56° seated (78° on an upright phone), 50° from above. The flight is a Bézier curve that rises first and comes down onto the seat from above, .9 to 2.1 s, the view turns a little faster than it travels.

```js
const target = () => V3(0, hall.SB + hall.SH * .47, .06), angles = (p, q) => { const d = q.clone().sub(p); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; };
const eye = (s) => V3(s.x - Math.sin(s.a) * .04, s.y + 1.19, s.z - Math.cos(s.a) * .04);
function place() { // the pose the camera rests in
  if (state !== 'house' && me) { const p = eye(me), a = angles(p, target()); return { p, yaw: a.yaw, pitch: a.pitch, fov: (tall ? 78 : 56) }; } const p = tall ? V3(1.6, 5.75, 17.0) : V3(4.7, 5.45, 16.1), a = angles(p, tall ? V3(-.35, 1.7, 5.2) : V3(-.75, 1.45, 4.6)); return { p, yaw: a.yaw, pitch: a.pitch, fov: tall ? 74 : 50 };
}
function go(s) { // stand up, walk through the air, sit down
  if (hot) { hot.hot = hot.down = false; hot = null; } if (me && me !== s) { me.mine = me.down = false; } const from = { p: cam.position.clone(), yaw: cam.rotation.y, pitch: cam.rotation.x, fov: cam.fov }, was = me; me = s; state = s ? 'seat' : 'house'; const to = place(), L = from.p.distanceTo(to.p); if (s) { s.mine = s.down = true; } const up = s ? (was ? .35 + L * .06 : 1.0) : 1.2; const a = from.p.clone().lerp(to.p, .30).add(V3(0, up, 0)), b = s ? to.p.clone().add(V3(0, .55 + (was ? 0 : .35), was ? .25 : .9)) : from.p.clone().lerp(to.p, .75).add(V3(0, .5, 0)); a.y = Math.min(a.y, 6.0); b.y = Math.min(b.y, 6.0);
  fly = { t: 0, T: clamp(.75 + L * .11, .9, 2.1), from, a, b, l0: { x: look.x, y: look.y } }; look.vx = look.vy = 0; look.z = 1; if (sound.on) { play.go(); if (s) later(fly.T - .15, play.seat); } panel(); }
function step(dr, ds) { if (!me || state !== 'seat') return; let r = me.r, s = me.s; for (let k = 0; k < 14; k++) { r += dr; s += ds; if (r < 0 || s < 0 || r >= ROWS || s >= SEATS) return; const q = hall.S[r * SEATS + s]; if (!q.taken) { go(q); return; } } }
```

Picking needs no ray: project every seat to the screen, take the nearest within .3 m, prefer the closer one. In a seat only your own row and the rows in front can be picked, unless you have turned round.

```js
const v = V3(), pr = (s, h) => { v.set(s.x, s.y + h, s.z).project(cam); return v.z < 1 ? [(v.x * .5 + .5) * W, (.5 - v.y * .5) * H, cam.position.distanceTo(v.set(s.x, s.y + h, s.z))] : null; };
function pick(x, y) { if (fly || state === 'ticket' || state === 'film' || state === 'end') return null; let b = null, m = 1e9; const f = H / (2 * Math.tan(cam.fov / 114.6)); for (const s of hall.S) { if (s === me) continue; if (state === 'seat' && s.r >= me.r - (s.r === me.r ? -1 : 0) && Math.abs(near(look.x)) < 1.2) { if (s.r > me.r) continue; } const gent = s === hall.man, q = pr(s, gent ? 1.25 : s.taken ? .95 : .72); if (!q || q[2] < .8) continue; const R = f / q[2] * (gent ? .27 : .30), d = Math.hypot(x - q[0], (y - q[1]) * .85) / R; if (d < 1 && d + q[2] * .02 < m) { m = d + q[2] * .02; b = s; } } return b; }
```

Prices: front row 6, sides and aisle 8, middle of rows F to H 11, all others 9.50, behind the hat 4.75. "Behind the hat" means: one or two rows back, and the direction from the screen differs by less than .045 rad.

The order of the evening, each frame:

```js
function tick(dt) {
  dt = Math.min(dt, .05); clock += dt; for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].at <= clock) jobs.splice(i, 1)[0].f(); const k = (r) => 1 - Math.exp(-dt * r), F = state === 'film', c0 = Math.ceil(film.t);
  film.black += ((fade || curtain ? 1 : 0) - film.black) * k(fade ? 5 : 9); film.tick(dt); if (F && film.t < LEADER && Math.ceil(film.t) !== c0 && sound.on) play.count(); if (F && !film.loop && film.t >= LENGTH) { state = 'end'; curtain = 1; panel(); later(1.6, () => { hall.liftTo = 1; }); later(5, () => { hall.liftTo = 0; }); }
  const lv = (state === 'house' ? .80 : state === 'end' ? 2.0 : F ? (curt > .4 && film.loop ? .10 : 0) : .26) * (lights || state === 'end' ? 1 : .03); house += (lv - house) * k(F ? 1.6 : 2.6); hall.G.uHouse.value.set(1, .66, .36).multiplyScalar(house); glow += ((state === 'house' ? (lights ? 1.1 : 1.15) : state === 'seat' ? .11 : 0) - glow) * k(3); hall.G.uGlow.value = glow; curt += clamp(curtain - curt, -dt * .62, dt * .62); hall.G.uC.value = curt; hall.G.uGain.value = F ? 10.5 : 8.5; hall.G.uOn.value = 1; hall.beamU.uB.value = state === 'house' ? 1 : .55;
  hall.tick(dt, clock); const P = place(); if (!body.classList.contains('drag')) { look.x += look.vx * dt; look.y += look.vy * dt; const f = Math.exp(-dt * 4.2); look.vx *= f; look.vy *= f; } if (state === 'house') { look.x = clamp(look.x, -.42, .34); look.y = clamp(look.y, -.16, .26); } else { look.x = clamp(look.x, -2.7, 2.7); look.y = clamp(look.y, -.85, .95); } ptr.sx += ((ptr.on ? ptr.x / W * 2 - 1 : 0) - ptr.sx) * k(2.5); ptr.sy += ((ptr.on ? ptr.y / H * 2 - 1 : 0) - ptr.sy) * k(2.5); const pa = state === 'house' ? .055 : .012, sway = state === 'house' ? 1 : .15, br = Math.sin(clock * .9) * .004;
  let yaw = P.yaw + look.x - ptr.sx * pa + Math.sin(clock * .13) * .012 * sway, pit = P.pitch + look.y - ptr.sy * pa * .6 + Math.sin(clock * .17) * .006 * sway, fov = P.fov * (state === 'house' ? 1 : look.z), p = P.p.clone(); p.y += br; if (state === 'house') { p.x += ptr.sx * .25 - look.x * 2.2; p.y += -look.y * 1.1; } else { p.x += -Math.sin(yaw - P.yaw) * .10; }
  if (fly) { fly.t += dt; const t = clamp(fly.t / fly.T), e = ease(t), g = fly.from, i = 1 - e; look.x = fly.l0.x * Math.max(0, 1 - t * 2); look.y = fly.l0.y * Math.max(0, 1 - t * 2); p = g.p.clone().multiplyScalar(i * i * i).addScaledVector(fly.a, 3 * i * i * e).addScaledVector(fly.b, 3 * i * e * e).addScaledVector(p, e * e * e); const e2 = ease(clamp(t * 1.15)); yaw = g.yaw + near(P.yaw + look.x - g.yaw) * e2; pit = mix(g.pitch, pit, e2) - Math.sin(Math.PI * t) * .10; fov = mix(g.fov, fov, e); if (t >= 1) fly = null; }
  cam.position.copy(p); cam.rotation.set(pit, yaw, Math.sin(yaw - P.yaw) * 0); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); hover(); mood({ film: F, shot: F && film.t > START ? film.i : -1, talk: state === 'house' ? 1 : F ? 0 : .5 }); gfx.render(hall.scene, cam, clock);
}
```

Tearing: hide the ticket after .75 s and fade the film, close the curtain at 1.3 s, at 3.5 s start the film from the leader and open it. The curtain takes 1.6 s one way.

The audience is drawn from a seed: 24 tries, most of them pairs, never within one seat of the hat's shadow, five kinds of people, eight colours of coat. The hat sits in row E or F.

## 6. Glow and tone

The scene goes into a half-float target with 4× MSAA. Glow: six halvings (4 taps, the first keeps only what is brighter than .15 to 1.1), then back up with a 9-tap tent, each level × .82, added × .085. Then vignette (`1 − .55 r²`), `c = c(2.51c + .03) / (c(2.43c + .59) + .14)`, gamma 2.2, a little grain.

Frames that come late cost pixels, not motion:

```js
// Keep it fluid: when frames arrive late, draw fewer pixels. If that changes nothing (a phone saving its battery), give the pixels back.
export function pace(apply) {
  let q = 1, n = 0, sum = 0, was = 0, vain = 0, off = false;
  return (ms) => { if (off || ms > 120) return; sum += ms; if (++n < 50) return; const avg = sum / n; n = sum = 0; if (was && avg > was * .92) { if (++vain > 1) { off = true; apply(q = 1); return; } } else vain = 0; was = 0; if (avg > 21 && q > .5) { was = avg; apply(q *= .82); } };
}
```

## 7. Words

```js
export const COPY = {
  en: { title: 'Chapeau: try the seat before you buy it', head: 'Try the seat before you buy it.', intro: 'Tonight at 20:40: The Keeper’s Night Off. Yellow seats are free. Mind the hat.', film: ['The Keeper’s', 'Night Off', 'a film in nine pictures'], fin: 'The End',
    subs: ['For thirty-one years the keeper had not missed a night.', 'In the thirty-second, he reached for his coat.', 'There was still a bus into town.', 'And there was music.', 'Nobody asked what he did for a living.', 'Out there, a ship was looking for his light.', 'It found another one.', '“Strangest lighthouse I ever saw,” said the captain.', 'He never changed it back.'],
    row: 'Row', seat: 'Seat', far: (m) => `${m} m from the screen`, wide: (d) => `The picture fills ${d}° of your view`, notes: { front: 'Bring your neck.', back: 'Nobody behind you. Good for whispering.', side: 'The picture leans a little. So will you.', mid: 'The projectionist sits here on his day off.', legs: 'On the aisle. First out, last to complain.', head: 'Someone in front of you. Quite a normal head.', hat: 'Behind the gentleman with the hat. Half price.', any: 'A good seat. They do exist.' }, pardon: 'Excuse me, sir', sorry: '“Oh. Pardon.”', take: 'Take this seat', up: 'Stand up', near: 'Try next door', left: 'One seat to the left', right: 'One seat to the right', fore: 'One row closer', aft: 'One row back', taken: 'Taken', gent: 'The gentleman with the hat', free: (n) => `${n} seats free`,
    tear: 'Tear here', no: 'No', price: (v) => '€' + v.toFixed(2), leave: 'Leave quietly', look: 'Drag to look around', bye: 'Chapeau.', byeL: 'Lights up. Mind your step, and thank you for not eating the loud popcorn.', again: 'Another seat', lights: 'House lights', lang: 'FR', langLabel: 'Passer en français', on: 'Turn the sound on', off: 'Turn the sound off', menu: 'Free seats', noGL: 'This page draws with WebGL 2, which this browser does not offer.' },
  fr: { title: 'Chapeau : essaie ton fauteuil avant de l’acheter', head: 'Essaie ton fauteuil avant de l’acheter.', intro: 'Ce soir à 20 h 40 : La Nuit de congé. Les fauteuils jaunes sont libres. Attention au chapeau.', film: ['La Nuit', 'de congé', 'un film en neuf images'], fin: 'Fin',
    subs: ['En trente et un ans, le gardien n’avait pas manqué une nuit.', 'La trente-deuxième année, il a décroché son manteau.', 'Il y avait encore un car pour la ville.', 'Et il y avait de la musique.', 'Personne ne lui a demandé son métier.', 'Au large, un bateau cherchait sa lumière.', 'Il en a trouvé une autre.', '« Drôle de phare », a dit le capitaine.', 'Il ne l’a jamais remis comme avant.'],
    row: 'Rang', seat: 'Place', far: (m) => `À ${m} m de l’écran`, wide: (d) => `L’image remplit ${d}° de ta vue`, notes: { front: 'Prévois ta nuque.', back: 'Personne derrière. Idéal pour chuchoter.', side: 'L’image penche un peu. Toi aussi, bientôt.', mid: 'Le projectionniste s’assoit ici quand il est en congé.', legs: 'Côté allée. Premier sorti, dernier à râler.', head: 'Quelqu’un devant toi. Une tête tout à fait normale.', hat: 'Derrière le monsieur au chapeau. Moitié prix.', any: 'Une bonne place. Ça existe.' }, pardon: 'Pardon, monsieur', sorry: '« Oh. Pardon. »', take: 'Prendre cette place', up: 'Se lever', near: 'Essayer à côté', left: 'Un fauteuil à gauche', right: 'Un fauteuil à droite', fore: 'Un rang plus près', aft: 'Un rang plus loin', taken: 'Pris', gent: 'Le monsieur au chapeau', free: (n) => `${n} places libres`,
    tear: 'Déchire ici', no: 'N°', price: (v) => v.toFixed(2).replace('.', ',') + ' €', leave: 'Sortir sans bruit', look: 'Fais glisser pour regarder autour', bye: 'Chapeau.', byeL: 'La lumière revient. Attention à la marche, et merci d’avoir laissé le pop-corn bruyant dehors.', again: 'Un autre fauteuil', lights: 'Lumières de la salle', lang: 'EN', langLabel: 'Switch to English', on: 'Mettre le son', off: 'Couper le son', menu: 'Places libres', noGL: 'Cette page dessine avec WebGL 2, que ce navigateur ne propose pas.' },
};
```

## 8. Layout and colour

Black-brown `#0c0706`, text `#ffe9d6`, lamp yellow `#ffb61a` (only for free seats, the seat number and the main button), hat red `#e2303a`, ticket pink `#f7a08c`. The headline sits at the bottom left over a soft gradient, the seat card in the same place. During the film everything goes except "Leave quietly" at half strength.

```css
/* the ticket */
.ticket{left:50%;bottom:clamp(64px,11vh,110px);margin-left:-232px;width:464px;display:flex;color:var(--ink);transform:translateY(calc(100% + 140px));filter:drop-shadow(0 14px 30px #0009);touch-action:none;cursor:grab;--tear:0}
.part,.stub{background:var(--paper);padding:20px 22px;--h:radial-gradient(circle 9px at 0 0,#0000 98%,#000) 0 0/100% 100%}
.part{flex:1;min-width:0;-webkit-mask:radial-gradient(circle 10px at 100% 0,#0000 97%,#000) 0 0/100% 51% no-repeat,radial-gradient(circle 10px at 100% 100%,#0000 97%,#000) 0 100%/100% 51% no-repeat;mask:radial-gradient(circle 10px at 100% 0,#0000 97%,#000) 0 0/100% 51% no-repeat,radial-gradient(circle 10px at 100% 100%,#0000 97%,#000) 0 100%/100% 51% no-repeat}
.stub{width:128px;padding:14px 10px;display:grid;place-items:center;align-content:center;gap:6px;border-left:2px dashed #1c0d0880;cursor:grab;transform-origin:0 100%;transform:translateX(calc(var(--tear)*18px)) rotate(calc(var(--tear)*9deg));-webkit-mask:radial-gradient(circle 10px at 0 0,#0000 97%,#000) 0 0/100% 51% no-repeat,radial-gradient(circle 10px at 0 100%,#0000 97%,#000) 0 100%/100% 51% no-repeat;mask:radial-gradient(circle 10px at 0 0,#0000 97%,#000) 0 0/100% 51% no-repeat,radial-gradient(circle 10px at 0 100%,#0000 97%,#000) 0 100%/100% 51% no-repeat}
.tf{font-weight:700;font-size:15px}
.big{font:400 40px/1.050 Poster;letter-spacing:-.02em;margin:8px 0 10px;display:flex;gap:16px;white-space:nowrap}
.line{display:flex;justify-content:space-between;font-weight:700;font-size:15px;border-top:2px solid var(--ink);padding-top:8px}
.tearL{font-weight:700;font-size:14px}
.stub b{font:400 38px/1 Poster}
[data-s=ticket] :is(.part,.stub){will-change:transform,opacity}
.torn .stub{transition:transform .8s cubic-bezier(.3,.1,.7,1),opacity .3s .5s;transform:translate(170px,240px) rotate(64deg);opacity:0}
.torn .part{transition:transform .7s .15s var(--ease);transform:translateY(-14px) rotate(-3deg)}
.logo{font:28px/1 Poster;position:relative;padding-top:14px}
.logo svg{position:absolute;left:-7px;top:-3px;width:33px;height:25px;fill:var(--cream);transform:rotate(-16deg);transform-origin:50% 100%;transition:transform .6s cubic-bezier(.3,1.600,.5,1)}
.shade{position:fixed;left:0;right:0;bottom:0;height:46vh;background:linear-gradient(#0c070600,#0c0706b8);pointer-events:none;transition:opacity .8s}
[data-s=film] .shade{opacity:0}
```

Keep the bottom right corner (200 × 46 px) free.

## 9. Sound

Off until asked for, all synthesised with WebAudio, a 1.8 s noise reverb. Always: a quiet room (filtered noise), a projector (noise at 24 bursts per second). Seat: a thump at 150 → 90 Hz and a puff. Hover: a very short puff. Ticket: twelve small prints, then sixteen crackles for the tear. A gong of three notes before the film, a beep for each number of the leader. The sea under pictures 1, 6 and 8. From picture 4 on a waltz in A minor, one low note and two soft chords per bar, melody above it; for the ship it plays very far away.

## 10. Access

A visually hidden list holds every free seat as a button ("Row F, Seat 9"). Arrow keys try the neighbouring seats, Escape stands up. The seat card and the gentleman's answer are announced. All buttons are at least 44 px high.

## 11. Check before you say it is done

- The room turns orange when the bus drives through the sunset, and white for the leader.
- Sit in A1, A7, F9 behind the hat, K14: the number of degrees matches what you see.
- Look back from a seat: seats, people, booth, lamps, nothing missing.
- Click seats quickly one after the other, also during a flight.
- Take a seat, tear the ticket, watch to the end, take another seat. Leave in the middle.
- Lights off: the film alone lights the hall, the exit signs stay green.
- The subtitles of all nine pictures fit in both languages.
- 390 × 844, 1280 × 720 and 1440 × 900, English and French.
