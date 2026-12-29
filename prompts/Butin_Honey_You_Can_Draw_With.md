Build **Butin**, a small honey house. "Butin" is French for loot, and in French the word for theft, "vol", is also the word for flight. The idea behind everything: **honey is theft. The page is the file of the case: the scene, five steps, a signed statement, six exhibits. And the honey is real: it is poured, it sticks to the pointer, it runs down the screen.**

What the visitor sees and does:

1. **The first seconds.** One big photograph: a sprig of lavender at sunset. A thread of honey comes down from the top of the screen and writes "Lavender" in thick, clear, shining honey, through which the flowers are bent. Bees fly about, real ones.
2. **Run your mouse over it. It sticks.** The pointer leaves honey on the photograph: round, glossy, golden; it flattens slowly and runs down.
3. **Six honeys.** Lavender, acacia, linden, chestnut, heather, wildflower. Choose one: the next flower runs down over the old one, the name melts and is written again in the colour and the thickness of the other honey.
4. **The theft.** The scroll melts the name. The bees leave with a cloud of golden pollen that draws a loop across the screen and settles in the shape of a glass jar. The jar becomes solid, the thread fills it, a lid of sealing wax drops on it, and an evidence label swings on its string.
5. **The statement.** An envelope comes up, opens, and a letter rises out of it and is written by hand while you scroll: "I, the beekeeper, admit that I took the nectar of two million flowers…"
6. **A theft, in five steps.** Half paper, half photograph, the jar on the line between them, turning. Each photograph is poured over the one before.
7. **A bee works her whole life for a twelfth of a teaspoon.** Night in the colour of the flower, three figures, a snapshot: "Caught, 11.40 am".
8. **The exhibits.** Six jars on a shelf in the sun. The light goes through the honey and colours the wall. Pick one up: it lifts, turns, and takes you back to its own page.
9. **Taste before you judge.** Six glass tubes. Point at one: it turns over, and the bubble climbs through the honey, fast in acacia, very slowly in heather.
10. **The end.** Hives in the mist at dawn. The thread writes "Butin".

It must run at a steady 60 fps on a laptop: at most 22 draw calls and 13,000 triangles; the price is in the glass. Never fake motion with a low frame rate, an image sequence or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no model files, no environment map.

Files: `index.html`, `css/style.css`, `js/main.js` (scroll, jar, bees, words), `js/honeys.js`, `js/light.js`, `js/film.js` (the honey on the screen), `js/page.js` (everything behind), `js/jar.js`, `js/swarm.js` (pollen, bees, thread, label, tubes), `js/lens.js`, `js/copy.js`, `js/sound.js`, `js/pace.js`.

One canvas, `position: fixed`, full screen, behind the text. The page is ordinary HTML: seven sections with a sticky stage of 100 svh each, 400, 460, 160, 180, 100, 150 and 100 svh high. Everything advances from one `tick(dt)`, `dt` capped at 50 ms.

Names used by the excerpts of `main.js` below:

```js
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, S = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, near = (r, dt) => 1 - Math.exp(-dt * r), rr = (a, b) => a + (b - a) * Math.random(), ramp = (s, a, b) => clamp((s - a) / (b - a));
```

```js
const spring = (o, k, vk, to, st, da, dt) => { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { o[vk] += ((to - o[k]) * st - o[vk] * da) * h; o[k] += o[vk] * h; } }, toUv = (x, y) => [x / W, 1 - y / Lh];
```

`s` is the scroll in screens, smoothed, `scT` the real one; `sec` the section in view; `see(k)`: is section k on the screen; `HH` = 2.7, half the height of the picture in units at z = 0; `D` the distance of the camera (24° lens). `places.title`: centre and size of the box of the name in pixels; `places.jar` and `places.mid`: foot of the jar in pixels and its scale, on the first page and between the five steps. `ptr`: the pointer now (`x`, `y`), a frame ago (`px`, `py`), softened from −1 to 1 (`sx`, `sy`), `on` when it is over the page. `pen.t`: seconds since the thread began to write, −1 when it is done. `turn`: how far the change of honey is, 1 when it is done. `tall`: an upright window, `still`: reduced motion.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/butin/` (link to the files or download them into the same paths). 1.6 MB in all.

| File | What it is |
|---|---|
| `assets/lavande.webp`, `acacia.webp`, `tilleul.webp`, `chataignier.webp`, `bruyere.webp`, `fleurs.webp` | 2048 × 1152. One flower each, sharp at about three quarters of the width (`fx` in `honeys.js`), the rest out of focus. |
| `assets/champ.webp`, `rayon.webp`, `mains.webp`, `fil.webp` | The other four steps: a field seen from a bee in flight, the comb, the frame lifted out of the hive, the thread. |
| `assets/mur.webp`, `mur-haut.webp` | A sunlit wall with one long shelf, and the same wall upright with three shelves for phones. |
| `assets/ruches.webp` | A row of hives in the mist. |
| `assets/abeille.webp` | 1024 × 427, cut out: left half the body of a bee, facing left, right half her wings, so that the wings can beat. |
| `assets/flagrant.webp` | The same bee on white, for the snapshot. |
| `fonts/fil.woff2`, `main.woff2`, `texte.woff2` | "Butin Fil", one line that never breaks: names and titles. "Butin Main": handwriting. "Butin Texte", 400 – 700: everything else. |

## 3. Six honeys

**`js/honeys.js`**

```js
// Six honeys. sig: what one unit of honey takes out of red, green and blue; glow: what it gives back; stiff: how slowly it moves (heather is a jelly); fx: where the flower stands in its photograph
export const HONEYS = [
  { id: 'lavande', sig: [.10, .44, 1.75], glow: [1.0, .66, .20], wax: '#4b2aa8', paper: '#ece4fb', ink: '#22113f', pen: '#6a3bd6', night: '#1b0d38', night2: '#3a1d78', dust: [1.0, .80, .34], stiff: 1.5, fx: .757 },
  { id: 'acacia', light: true, sig: [.035, .13, .72], glow: [1.0, .90, .50], wax: '#f1efe2', paper: '#f4f8e4', ink: '#223016', pen: '#6d8b22', night: '#18260f', night2: '#3f5a22', dust: [1.0, .93, .58], stiff: .55, fx: .70 },
  { id: 'tilleul', light: true, sig: [.06, .22, 1.35], glow: [.96, .92, .28], wax: '#5e9414', paper: '#eaf5cc', ink: '#1c2d0c', pen: '#558410', night: '#13230a', night2: '#36581a', dust: [1.0, .92, .30], stiff: 1.0, fx: .76 },
  { id: 'chataignier', sig: [.80, 2.2, 4.6], glow: [.62, .22, .04], wax: '#4a2412', paper: '#f2e6cf', ink: '#2b1807', pen: '#9a5208', night: '#1b1006', night2: '#573010', dust: [1.0, .78, .36], stiff: .9, fx: .74 },
  { id: 'bruyere', sig: [.20, 1.02, 3.0], glow: [1.0, .44, .10], wax: '#b01f63', paper: '#fbe4ee', ink: '#3b0a25', pen: '#bd2369', night: '#30071d', night2: '#74123f', dust: [1.0, .74, .52], stiff: 3.2, fx: .76 },
  { id: 'fleurs', sig: [.12, .62, 2.3], glow: [1.0, .58, .12], wax: '#e2530b', paper: '#ffeed6', ink: '#381602', pen: '#d9560a', night: '#2e1102', night2: '#7d3304', dust: [1.0, .82, .30], stiff: 1.2, fx: .73 },
];
```

Everything takes its colour from this list: paper, ink, pen, wax, pollen, night, and the honey itself. `sig` is what honey takes away from the light (blue first, then green), `glow` what it gives back, `stiff` how slowly it moves.

## 4. The light

**`js/light.js`**

```js
// Out of doors, late afternoon: a low warm sun on the left, open sky above, dark grass below. Glass, wax and honey look up the same light.
import * as THREE from 'three';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const u = (value) => ({ value });
export const L = { uT: u(0), tA: u(null), uVP: u(new THREE.Matrix4()), uRight: u(V3(1, 0, 0)), uTop: u(V3(0, 1, 0)), uFwd: u(V3(0, 0, -1)), uEye: u(V3(0, 0, 10)), uAir: u(new THREE.Color(.5, .4, .6)), uSun: u(new THREE.Color(1, .82, .58)), uLod: u(0) };
export const HEAD = `precision highp float; precision highp int;
uniform float uT,uLod;uniform sampler2D tA;uniform mat4 uVP;uniform vec3 uRight,uTop,uFwd,uEye,uAir,uSun;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
float win(vec3 r,vec3 c,vec2 s,float b){float d=dot(r,c);if(d<=.02)return 0.;vec3 x=normalize(cross(vec3(0.,1.,.001),c)),y=cross(c,x);vec2 p=vec2(dot(r,x),dot(r,y))/d;vec2 e=smoothstep(s+b,s-b,abs(p));return e.x*e.y;}
const vec3 KEY=vec3(-.6155,.5595,.5551);
vec3 env(vec3 r,float b){vec3 c=mix(uAir*uAir*.18,uAir*.85+vec3(.06),smoothstep(-.55-b,.75+b,r.y));
  c+=uSun*4.2*win(r,KEY,vec2(.30,.46),.04+b)*(1.-.75*smoothstep(.03+b,.0,abs(dot(r,normalize(cross(vec3(0.,1.,0.),KEY)))))*(1.-b*3.));
  c+=vec3(.80,.90,1.)*1.9*win(r,normalize(vec3(.95,.12,.42)),vec2(.09,1.1),.03+b);
  c+=uSun*2.4*win(r,normalize(vec3(-.95,.10,-.40)),vec2(.13,1.2),.04+b);
  c+=vec3(1.,.97,.92)*1.1*win(r,normalize(vec3(.1,1.,-.25)),vec2(.8,.30),.10+b);return c;}
float fresnel(float c,float eta){float s=eta*eta*(1.-c*c);if(s>=1.)return 1.;float k=sqrt(1.-s),a=(eta*c-k)/(eta*c+k),b=(eta*k-c)/(eta*k+c);return .5*(a*a+b*b);}
// what stands behind, seen from point q (world) along w
vec3 behind(vec3 q,vec3 w,float lod){float a=dot(w,uFwd);if(a<.08)return env(w,.12);vec4 s=uVP*vec4(q+w*(5./max(a,.35)),1.);vec2 u=s.xy/s.w*.5+.5;vec2 o=abs(u-.5);vec3 c=textureLod(tA,clamp(u,.002,.998),lod+uLod).rgb;return mix(env(w,.10),c,smoothstep(.08,.34,a)*smoothstep(.62,.48,max(o.x,o.y)));}
`;
export const OVER = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
export const mat = (vs, fs, uniforms = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...L, ...uniforms }, vertexShader: HEAD + vs, fragmentShader: HEAD + 'out vec4 o;\n' + fs, ...o });
export const lin = (hex) => { const c = new THREE.Color(); c.setStyle(hex, THREE.SRGBColorSpace); return c; };
```

## 5. The honey on the screen

A height map of about 680 × 380 points. Three rules, two steps per frame: thick honey runs faster than thin honey, the skin pulls it flat, very little is ever lost. A stroke of the pointer lays the same amount on every bit of its way, whatever the frame rate. The name is drawn with canvas 2D, blurred twice and turned into a round thread; `ink` says where it begins and ends, `penY(x)` where the pen is, so that the falling thread always lands on the line.

**`js/film.js`**

```js
// A film of honey between you and the photograph. It is a height, moved by three rules: thick honey runs faster than thin honey, the skin pulls it flat, very little is ever lost. The name of the honey is written into it with a thread.
import * as THREE from 'three';
const tri = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); return g; })();
const M = (fs, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: 'out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;in vec2 u;out vec4 o;\n' + fs, depthTest: false, depthWrite: false, blending: THREE.NoBlending }), v = (value) => ({ value });
export class Film {
  constructor(r) { this.r = r; this.q = new THREE.Mesh(tri); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); const T = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false }); this.a = T(); this.b = T(); this.t = T(); this.t2 = T(); this.cv = document.createElement('canvas'); this.tex = new THREE.CanvasTexture(this.cv); this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; this.col = new Float32Array(64); this.box = [.5, .5, .6, .3];
    this.U = { tH: v(null), tT: v(this.t.texture), px: v(new THREE.Vector2()), uP: v(new THREE.Vector4()), uAdd: v(0), uRad: v(.02), uAsp: v(1.6), uDt: v(.016), uG: v(1), uBox: v(new THREE.Vector4()), uMelt: v(0), uPen: v(9), uDry: v(.05) };
    this.step = M(`uniform sampler2D tH,tT;uniform vec2 px;uniform vec4 uP,uBox;uniform float uAdd,uRad,uAsp,uDt,uG,uMelt,uPen,uDry;float h(float x,float y){return texture(tH,u+vec2(x,y)*px).r;}
void main(){float c=h(0.,0.),a=u.y>1.-px.y?0.:h(0.,1.),b=h(0.,-1.),l=h(-1.,0.),r=h(1.,0.),m=uG*uDt;float f=min(m*c*c*smoothstep(.015,.12,c),.45*c),g=min(m*a*a*smoothstep(.015,.12,a),.45*a);float n=c-f+g;float s=(a+b+l+r)*.25-c;n+=s*min(.24,uDt*10.)*smoothstep(0.,.05,max(c,max(a,max(l,r))));n*=1.-uDt*uDry;n-=uDt*.006;
  // a stroke is laid evenly: every bit of the way adds the same amount, however the way was cut into frames
  if(uAdd>0.){vec2 k=vec2(uAsp,1.),p=(u-uP.xy)*k,w=(uP.zw-uP.xy)*k;float l=length(w);if(l>1e-5){w/=l;float x=dot(p,w),d=p.x*w.y-p.y*w.x;n+=uAdd*exp(-d*d/(uRad*uRad))*.5*(tanh(1.25*x/uRad)-tanh(1.25*(x-l)/uRad));}}
  if(uMelt>0.){vec2 z=(u-uBox.xy)/uBox.zw+.5;if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.)n=max(n,texture(tT,z).r*uMelt*step(z.x,uPen));}o=vec4(clamp(n,0.,1.6),0.,0.,1.);}`, this.U);
    this.B = { t: v(null), d: v(new THREE.Vector2()), k: v(0) }; this.bl = M('uniform sampler2D t;uniform vec2 d;uniform float k;void main(){vec4 c=vec4(0.);float w=0.;for(int i=-9;i<=9;i++){float x=float(i),g=exp(-x*x/18.);c+=texture(t,u+d*x*.5)*g;w+=g;}c/=w;if(k>.5){float b=c.r;o=vec4(sqrt(clamp((b-.40)/.56,0.,1.)),0.,0.,1.);}else o=c;}', this.B); }
  draw(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  size(asp, small) { const h = small ? 300 : 380, w = Math.round(Math.min(760, h * asp)); this.a.setSize(w, h); this.b.setSize(w, h); this.U.px.value.set(1 / w, 1 / h); this.U.uAsp.value = asp; this.clear(); }
  clear() { for (const t of [this.a, this.b]) { this.r.setRenderTarget(t); this.r.setClearColor(0, 1); this.r.clear(); } }
  // draws the name and blows it into a round thread; keeps the height of the pen for every column
  write(name, w, h) { const c = this.cv, g = c.getContext('2d', { willReadFrequently: true }); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.t.setSize(w, h); this.t2.setSize(w, h); this.tex.dispose(); } g.fillStyle = '#000'; g.fillRect(0, 0, w, h); let s = h * .62; g.font = `400 ${s}px "Butin Fil"`; let m = g.measureText(name), bw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; s *= Math.min(1, w * .94 / bw); g.font = `400 ${s}px "Butin Fil"`; m = g.measureText(name); const L_ = m.actualBoundingBoxLeft, R = m.actualBoundingBoxRight, A = m.actualBoundingBoxAscent, D = m.actualBoundingBoxDescent; const x = (w - (R - L_)) / 2 - 0, y = h / 2 + (A - D) / 2; g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round'; g.lineWidth = s * .030; g.fillText(name, x, y); g.strokeText(name, x, y);
    const k = 64, d = g.getImageData(0, 0, w, h).data; let last = .5; for (let i = 0; i < k; i++) { let a = 0, n = 0; const X = Math.min(w - 1, Math.round((i + .5) / k * w)); for (let j = 0; j < h; j += 3) { const q = d[(j * w + X) * 4]; a += q * j; n += q; } if (n > 200) last = 1 - a / n / h; this.col[i] = last; } this.ink = [(x - L_) / w, (x + R) / w]; this.tex.needsUpdate = true; const B = this.B, pass = (a, b, x, y, k) => { B.t.value = a; B.d.value.set(x / w, y / h); B.k.value = k; this.draw(this.bl, b); }, e = s * .0070, f = s * .0168; pass(this.tex, this.t2, e, 0, 0); pass(this.t2.texture, this.t, 0, e, 0); pass(this.t.texture, this.t2, f, 0, 0); pass(this.t2.texture, this.t, 0, f, 1); }
  penY(x) { const i = Math.max(0, Math.min(62.99, x * 64 - .5)), a = Math.floor(i); return this.col[a] + (this.col[a + 1] - this.col[a]) * (i - a); }
  run(dt, n = 2) { const U = this.U; const add = U.uAdd.value; U.uDt.value = dt / n; U.uAdd.value = add / n; for (let i = 0; i < n; i++) { U.tH.value = this.a.texture; this.draw(this.step, this.b); [this.a, this.b] = [this.b, this.a]; } }
}
```

How the page uses it:

```js
function honey(dt, s, see) {
  const U = page.U, F = film.U, fin = see(6), on = see(0) || fin; U.uFilm.value = on ? 1 : 0; if (!on) { U.uTitle.value = 0; U.uPen.value.set(0, 0, 0, 9); ptr.px = ptr.x; ptr.py = ptr.y; if (filmSet !== -1) { film.clear(); filmSet = -1; } return; } const set = fin ? 6 : 0; if (filmSet !== set) { film.clear(); filmSet = set; name = ''; pen.wait = clock + (fin ? .25 : 0); }
  const want = fin ? 'Butin' : C().names[cur]; if (name !== want && clock >= (pen.wait || 0) && (fin || s < .5)) write(want, step && !Q.has('grow') || still);
  const T = fin ? places.end : places.title, lift = fin ? 0 : S(s / .75) * H * .10, off = fin ? (START[6] - scT) * H : 0, [bx, by] = toUv(T[0], T[1] - lift + Math.max(0, off)), bw = T[2] / W, bh = T[3] / Lh; U.uBox.value.set(bx, by, bw, bh); F.uBox.value.copy(U.uBox.value);
  if (pen.t >= 0) { pen.t += dt; const k = clamp(pen.t / pen.len), q = k < .08 ? 0 : (k - .08) / .92, x = mix(film.ink[0], film.ink[1], q); pen.x = k < 1 ? x : 9; U.uPen.value.set(bx + (x - .5) * bw, by + (film.penY(x) - .5) * bh, k < 1 ? S(k / .06) * S((1 - k) / .05) : 0, pen.x); if (k >= 1) { pen.t = -1; play.drip(); } } else U.uPen.value.set(0, 0, 0, name === want ? 9 : -9);
  const go_ = fin ? 0 : S((s - .22) / .34), gone = fin ? 0 : S((s - .30) / .42); U.uTitle.value = (1 - gone) * (name === want ? 1 : 0); F.uMelt.value = go_ > 0 && gone < 1 ? go_ * (1 - gone) * .95 : 0; F.uPen.value = pen.t >= 0 ? pen.x : 9; F.uG.value = 1.5 + 9 * go_ + (turn < .5 ? 8 : 0); F.uDry.value = .05 + 1.5 * S((s - 1.05) / .5) + (turn < .4 ? 1.4 : 0);
  const [ax, ay] = toUv(ptr.x, ptr.y), [cx, cy] = toUv(ptr.px, ptr.py), d = Math.hypot(ptr.x - ptr.px, ptr.y - ptr.py); F.uP.value.set(ax, ay, cx, cy); F.uAdd.value = ptr.on && d > .3 && (s < 2.9 || fin) ? .55 * (fin ? 1 : 1 - S((s - 1.2) / .5)) : 0; F.uRad.value = tall ? .021 : .0175; ptr.px = ptr.x; ptr.py = ptr.y; film.run(Math.min(dt, .034)); U.tH.value = film.a.texture; U.tT.value = film.t.texture;
}
```

`write(name)` takes 2.6 s. The name melts between s = .25 and .65: its height is poured into the film (`uMelt`), the film runs (`uG` 1.5 → 10.5), and dries away. The size of the name: as wide as 88 % of a phone, or `min(.74 W, 1.7 H)` for a box of 2.6 : 1 on a wide screen.

## 6. Everything behind

One triangle draws every background, two sets at a time: the one that leaves and the one that arrives. The shader of the honey is here too: a height gives a normal; the normal bends the photograph behind it; the thickness takes blue and green out of it; the sun gathers at the lower edge of every stroke and shines on the upper one. Over a dark or an orange flower honey shows its own gold.

**`js/page.js`**

```js
// What lies behind everything, drawn in one go: two sets at a time, the upper one leaving, the lower one arriving.
import * as THREE from 'three';
import { mat } from './light.js';
const v = (value) => ({ value });
export class Page { constructor(white) { const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V4 = () => new THREE.Vector4(), C = () => new THREE.Color();
  this.U = { tM: v(white), tN: v(white), uAm: v(V4()), uAn: v(V4()), uTurn: v(0), tP: v(white), tQ: v(white), uAp: v(V4()), uAq: v(V4()), uPour: v(0), tW: v(white), uAw: v(V4()), tE: v(white), uAe: v(V4()), tH: v(white), tT: v(white), uBox: v(V4()), uTitle: v(0), uPen: v(V4()), uSig: v(new THREE.Vector3(.1, .4, 1.7)), uGlow: v(new THREE.Vector3(1, .7, .2)), uAsp: v(1.6), uCut: v(-1), uK: v(V2(0, 1)), uPaper: v(C()), uNight: v(C()), uNight2: v(C()), uSplit: v(V2(.5, 0)), uBlur: v(0), uZoom: v(1), uPar: v(V2()), uJar: v([...Array(6)].map(V4)), uJc: v([...Array(6)].map(() => new THREE.Vector3())), uDim: v(0), uFilm: v(1), uShift: v(0), uDark: v(1) };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  this.mesh = new THREE.Mesh(g, mat('out vec2 vP;void main(){vP=position.xy*.5+.5;gl_Position=vec4(position.xy,.99999,1.);}', `in vec2 vP;uniform sampler2D tM,tN,tP,tQ,tW,tE,tH,tT;uniform vec4 uAm,uAn,uAp,uAq,uAw,uAe,uBox,uPen;uniform float uTurn,uPour,uTitle,uAsp,uCut,uBlur,uZoom,uDim,uFilm,uShift,uDark;uniform vec2 uK,uSplit,uPar;uniform vec3 uSig,uGlow,uPaper,uNight,uNight2;uniform vec4 uJar[6];uniform vec3 uJc[6];
// a photograph laid over an area like cloth over a table: a.x its proportions, a.yz the point to keep, a.w closer
vec3 pic(sampler2D t,vec4 a,vec2 r,float ra,float lod){float ta=a.x;vec2 s=(ra>ta?vec2(1.,ta/ra):vec2(ra/ta,1.))/max(a.w,1.);vec2 k=clamp(a.yz-.5*s,vec2(0.),1.-s)+r*s;vec3 c=textureLod(t,clamp(k,.001,.999),lod).rgb;return c;}
float honey(vec2 u){float h=uFilm*texture(tH,u).r;if(uTitle>0.){vec2 z=(u-uBox.xy)/uBox.zw+.5;if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.){float t=texture(tT,z).r*uTitle*smoothstep(uPen.w+.004,uPen.w-.012,z.x);h=max(h,t)+.35*min(h,t);}}
  if(uPen.z>0.){float w=.0032*(1.+.25*sin(u.y*40.+uT*6.)),x=(u.x-uPen.x-.004*sin(u.y*9.+uT*3.)*(u.y-uPen.y))*uAsp;float k=max(0.,1.-x*x/(w*w));h=max(h,sqrt(k)*.62*smoothstep(uPen.y-.004,uPen.y+.01,u.y)*uPen.z);float d=length((u-uPen.xy)*vec2(uAsp,1.));h=max(h,.8*uPen.z*exp(-d*d/.00013));}return h;}
vec3 base(bool e,vec2 z,float lod){return e?pic(tE,uAe,z,uAsp,lod):pic(tM,uAm,z,uAsp,lod);}
vec3 hero(vec2 u,bool fin){vec2 e=vec2(1./uAsp,1.)*.0021;float h=0.;vec2 g=vec2(0.);if(uFilm>.01||uTitle>0.||uPen.z>0.){h=honey(u);g=vec2(honey(u+vec2(e.x,0.))-honey(u-vec2(e.x,0.)),honey(u+vec2(0.,e.y))-honey(u-vec2(0.,e.y)))/(2.*e.y);}
  vec2 b=u-g/sqrt(1.+dot(g,g)*.0007)*vec2(1./uAsp,1.)*.0011*smoothstep(0.,.25,h)*(.5+h);vec2 z=(b-.5)/uZoom+.5+uPar;float lod=uBlur*5.;
  vec3 c=base(fin,z,lod);if(!fin&&uTurn>.001){float n=.5*vn(u*vec2(3.*uAsp,2.2))+.3*vn(u*vec2(7.*uAsp,1.6)+9.)+.2*vn(u*vec2(15.*uAsp,2.)),k=smoothstep(0.,.05,uTurn*1.62-(1.-u.y)*.85-n*.72);float ed=exp(-pow((uTurn*1.62-(1.-u.y)*.85-n*.72)/.055,2.));vec3 q=pic(tN,uAn,z+vec2(0.,ed*.03),uAsp,lod);c=mix(c,q,k);c=c*exp(-uSig*ed*1.1)+uGlow*ed*.16;}
  // the honey: a shadow under it, less blue through it, the sun gathered at its lower edge
  float sh=honey(u+vec2(-.005/uAsp,.011));c*=1.-.40*smoothstep(.02,.5,sh)*(1.-smoothstep(.02,.2,h));if(h>.004){float k=smoothstep(.02,.16,h);vec2 gs=g*.021;gs/=sqrt(1.+dot(gs,gs)*.22);vec3 N=normalize(vec3(-gs,1.)),ab=exp(-uSig*(.22+h*1.38));float in_=smoothstep(.04,.40,h),s1=dot(N.xy,normalize(vec2(.55,-.84))),lc=dot(c,vec3(.3,.6,.1));vec3 t=c*ab*(1.06-.10*in_);
    // over a dark or orange flower honey shows its own gold instead of what is behind it
    float own=mix(.62,.06,smoothstep(.16,.58,t.g/max(t.r,.08)));vec3 q=mix(t,uGlow*vec3(1.,.96,.66)*(.64+.62*lc)*(1.16-.32*h),own*in_);q*=1.-.42*pow(clamp(-s1*1.2,0.,1.),1.6)*in_;q+=uGlow*uSun*.92*pow(clamp(s1*1.22,0.,1.),2.4)*in_;
    vec3 R=reflect(vec3(0.,0.,-1.),N);float F=.035+.45*pow(1.-N.z,3.);q+=env(R,.05)*F*in_*.75;q+=vec3(1.,.97,.90)*(1.7*smoothstep(.952,.988,dot(R,normalize(vec3(-.50,.70,.50))))+.35*smoothstep(.90,.99,dot(R,normalize(vec3(.62,-.42,.66)))))*in_;c=mix(c,q,k);}
  if(!fin||true){float tp=smoothstep(.70,1.02,u.y),bt=smoothstep(.24,-.05,u.y);if(uDark>0.)c*=1.-uDark*(.46*tp+.38*bt);else c=mix(c,vec3(1.,.99,.95),-uDark*(.34*tp+.30*bt));}
  return c*(1.-uDim);}
vec3 chapters(vec2 u){bool ph=uSplit.y>.5?u.y>uSplit.x:u.x>uSplit.x;if(!ph){float d=uSplit.y>.5?uSplit.x-u.y:uSplit.x-u.x;return uPaper*(1.-.05*exp(-d*14.))*(1.+.012*(h21(floor(u*vec2(900.*uAsp,900.)))-.5));}
  vec2 r=uSplit.y>.5?vec2(u.x,(u.y-uSplit.x)/(1.-uSplit.x)):vec2((u.x-uSplit.x)/(1.-uSplit.x),u.y);float ra=uSplit.y>.5?uAsp/(1.-uSplit.x):uAsp*(1.-uSplit.x);vec3 c=pic(tP,uAp,r,ra,0.);
  if(uPour>.001){float x=r.x*ra,n=.55*vn(vec2(x*2.4,3.))+.45*vn(vec2(x*6.1,8.)),fi=pow(vn(vec2(x*9.+3.,1.)),3.)*.55,e=(r.y-1.+uPour*(1.55+0.)-(n*.34+fi*sin(3.1416*min(uPour*1.15,1.))) )+.0;float k=smoothstep(0.,.006,e),w=exp(-pow((e-.028)/.030,2.));vec3 q=pic(tQ,uAq,r+vec2(0.,w*.035),ra,0.);c=mix(c*(1.-.35*exp(-pow((e+.02)/.03,2.))*(1.-k)),q,k);c=mix(c,c*exp(-uSig*w*1.7)+uGlow*w*mix(.62,.14,smoothstep(0.,.42,dot(c,vec3(.3,.6,.1)))),k)+k*vec3(1.,.95,.85)*.55*exp(-pow((e-.046)/.006,2.));}return c;}
vec3 night(vec2 u){vec3 m=pic(tM,uAm,(u-.5)/1.35+.5+uPar*2.+vec2(.02*sin(uT*.13),0.),uAsp,4.6);float l=dot(m,vec3(.3,.5,.2));return mix(uNight*.85,uNight2,smoothstep(.10,.95,l)*.75)*(1.-.18*length(u-.5));}
vec3 wall(vec2 u){vec3 c=pic(tW,uAw,u,uAsp,0.);for(int i=0;i<6;i++){vec4 j=uJar[i];if(j.w<=0.)continue;vec2 d=(u-j.xy)*vec2(uAsp,1.)/j.z;
    // the shade of a jar goes down to the right, and the sun writes its colour in the middle of it
    vec2 q=vec2(d.x-d.y*.42-.10,d.y);float a=smoothstep(.62,.36,abs(q.x-.06))*smoothstep(-.04,.05,q.y)*smoothstep(1.42,1.05,q.y);c*=1.-.40*a*j.w;float g=smoothstep(.40,.0,abs(q.x-.08))*smoothstep(.02,.20,q.y)*smoothstep(1.02,.55,q.y);c+=uJc[i]*uSun*g*(.34+.42*pow(vn(q*vec2(7.,3.)+float(i)*5.),2.))*j.w;
    vec2 f=vec2(d.x,d.y*7.);c*=1.-.45*exp(-dot(f-vec2(.08,-.12),f-vec2(.08,-.12))*3.)*j.w;}return c;}
vec3 one(int k,vec2 u){if(k==0)return hero(u,false);if(k==1)return chapters(u);if(k==2)return night(u);if(k==3)return wall(u);if(k==4)return uPaper*(1.+.012*(h21(floor(u*vec2(900.*uAsp,900.)))-.5));return hero(u,true);}
void main(){vec2 u=vP;float t=1.-u.y;vec3 c;if(t<uCut){c=one(int(uK.x+.5),vec2(u.x,u.y-uShift));}else c=one(int(uK.y+.5),vec2(u.x,u.y+max(uCut,0.)));o=vec4(max(c,0.),1.);}`, this.U, { depthWrite: false, depthTest: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; } }
```

`uCut` is the edge between the two sets, measured from the top of the screen (−1: only one set), `uShift` how far the leaving one has gone. The edge follows the real scroll, not the smoothed one, so that it always meets the text exactly. Kinds: 0 the flower, 1 the five steps, 2 night, 3 the wall, 4 paper, 5 the hives. Sections use kinds `[0, 1, 2, 3, 2, 4, 5]`.

## 7. The jar

An octagonal jar of thick glass with honey inside, both refracting. Its shapes are written as profiles. The picture behind is rendered once more at half size with mipmaps, and the glass looks into that.

**`js/jar.js`**

```js
// The jar: six sides, like a cell of a comb. Every pixel follows its own ray through glass, honey and air. Honey and glass bend light almost alike, so a full jar becomes one amber block, and the walls only show where there is no honey.
import * as THREE from 'three';
import { mat, L, V3, lin, OVER } from './light.js';
export const J = { h: 2.35, floor: .15, in: .905, top: 2.22 };
const PL = [], RAD = Math.PI / 180, n4 = (v) => (Math.abs(v) < 1e-7 ? 0 : v).toFixed(5);
{ const add = (x, y, z, w) => { const l = Math.hypot(x, y, z); PL.push([x / l, y / l, z / l, w / l]); }, ct = .36, cb = .13; for (let k = 0; k < 6; k++) { const a = k * 60 * RAD, b = a + 30 * RAD; add(Math.sin(a), 0, Math.cos(a), 1); add(Math.sin(b), 0, Math.cos(b), 1.1547 - .055); add(Math.sin(a), 1, Math.cos(a), 1 + J.h - ct); add(Math.sin(a), -1, Math.cos(a), 1 - cb); } add(0, 1, 0, J.h); add(0, -1, 0, 0); }
const list = PL.map((p) => `P(vec3(${n4(p[0])},${n4(p[1])},${n4(p[2])}),${n4(p[3])})`).join('');
export function solid() { const pos = [], N = PL.map((p) => V3(p[0], p[1], p[2])), D = PL.map((p) => p[3]), m = new THREE.Matrix3(), v = V3(); for (let i = 0; i < N.length; i++) { const pts = []; for (let j = 0; j < N.length; j++) for (let k = j + 1; k < N.length; k++) { if (j === i || k === i) continue; m.set(N[i].x, N[i].y, N[i].z, N[j].x, N[j].y, N[j].z, N[k].x, N[k].y, N[k].z); if (Math.abs(m.determinant()) < 1e-5) continue; v.set(D[i], D[j], D[k]).applyMatrix3(m.clone().invert()); if (N.every((n, q) => n.dot(v) < D[q] + 1e-4) && !pts.some((p) => p.distanceTo(v) < 1e-3)) pts.push(v.clone()); } if (pts.length < 3) continue; const c = pts.reduce((a, p) => a.add(p), V3()).divideScalar(pts.length), a = pts[0].clone().sub(c).normalize(), b = N[i].clone().cross(a); pts.sort((p, q) => Math.atan2(p.clone().sub(c).dot(b), p.clone().sub(c).dot(a)) - Math.atan2(q.clone().sub(c).dot(b), q.clone().sub(c).dot(a))); for (let j = 1; j < pts.length - 1; j++) for (const p of [pts[0], pts[j], pts[j + 1]]) pos.push(p.x, p.y, p.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; }
const FS = `in vec3 vL,vW;uniform vec3 uC,uUp,uSig,uGlow;uniform mat4 uM;uniform mat3 uR;uniform float uLevel,uA,uLit;
const float NG=1.50;const vec3 GS=vec3(.050,.026,.040);
void leave(vec3 p,vec3 d,out float t,out vec3 n){float t2=1e3;vec3 n2=vec3(0.,1.,0.);t=1e3;n=n2;
#define P(q,w) {float e=dot(q,d),s=e>1e-5?max((w-dot(q,p))/e,0.):1e3;if(s<t){t2=t;n2=n;t=s;n=q;}else if(s<t2){t2=s;n2=q;}}
${list}
#undef P
float k=max(0.,1.-(t2-t)*dot(n2,d)/.040);n=normalize(mix(n,n2,.5*k*k));}
void enter(vec3 p,vec3 d,out float t,out vec3 n){float t2=-1e3;vec3 n2=vec3(0.,1.,0.);t=-1e3;n=n2;
#define P(q,w) {float e=dot(q,d);if(e<-1e-5){float s=(w-dot(q,p))/e;if(s>t){t2=t;n2=n;t=s;n=q;}else if(s>t2){t2=s;n2=q;}}}
${list}
#undef P
float k=max(0.,1.-(t2-t)*dot(n2,d)/.040);n=normalize(mix(n,n2,.5*k*k));}
// the room inside: six flat walls, a floor, a ceiling
void hollow(vec3 p,vec3 d,out float a,out float b,out vec3 na,out vec3 nb){a=-1e3;b=1e3;na=nb=vec3(0.,1.,0.);
#define H(q) {float e=dot(q,d),o_=dot(q,p);if(abs(e)<1e-5)e=1e-5;float s=(-sign(e)*${n4(J.in)}-o_)/e,r=(sign(e)*${n4(J.in)}-o_)/e;if(s>a){a=s;na=-sign(e)*q;}if(r<b){b=r;nb=sign(e)*q;}}
H(vec3(0.,0.,1.))H(vec3(.86603,0.,.5))H(vec3(-.86603,0.,.5))
#undef H
float e=abs(d.y)<1e-5?1e-5:d.y,s=((e>0.?${n4(J.floor)}:${n4(J.top)})-p.y)/e,r=((e>0.?${n4(J.top)}:${n4(J.floor)})-p.y)/e;if(s>a){a=s;na=vec3(0.,-sign(e),0.);}if(r<b){b=r;nb=vec3(0.,sign(e),0.);}if(a>=b){a=1e3;b=-1e3;}}
vec3 room(vec3 p,vec3 d,float wet){vec3 w=uR*d,q=(uM*vec4(p,1.)).xyz;vec3 c=behind(q,w,wet*1.5);
  // the sun shines through from behind, on the left
  c+=uSun*uLit*(.55*pow(max(dot(w,normalize(vec3(-.45,.32,-.83))),0.),14.)+1.7*pow(max(dot(w,normalize(vec3(-.45,.32,-.83))),0.),90.));return c;}
void main(){vec3 rd=normalize(vL-uC),n,p,col;float t;enter(uC,rd,t,n);p=uC+rd*t;float F=fresnel(max(-dot(rd,n),0.),1./NG);col=F*env(uR*reflect(rd,n),.012);vec3 thr=vec3(1.-F),d=refract(rd,n,1./NG);int m=0;float path=0.;
  for(int i=0;i<9;i++){vec3 na,nb;float a,b;
    if(m==0){leave(p,d,t,n);hollow(p,d,a,b,na,nb);
      if(a>1e-3&&a<t&&b>a){p+=d*a;thr*=exp(-GS*a);if(dot(uUp,p)<uLevel)m=1;else{F=fresnel(max(-dot(d,na),0.),NG);if(F>.999)d=reflect(d,na);else{col+=thr*F*env(uR*reflect(d,na),.05)*.5;thr*=1.-F;d=refract(d,na,NG);m=2;}}}
      else if(a<=1e-3&&b>1e-3&&b<1e2){m=dot(uUp,p+d*.002)<uLevel?1:2;p+=d*.0005;}
      else{p+=d*t;thr*=exp(-GS*t);F=fresnel(max(dot(d,n),0.),NG);if(F<.999){vec3 r=refract(d,-n,NG);col+=thr*(1.-F)*room(p,r,1.-exp(-2.*path));thr*=F;}d=reflect(d,-n);if(max(thr.r,max(thr.g,thr.b))<.02)break;}
    }else{hollow(p,d,a,b,na,nb);b=max(b,0.);float e=dot(uUp,d),s=(uLevel-dot(uUp,p))/(abs(e)<1e-5?1e-5:e);bool cut=s>1e-3&&s<b;t=cut?s:b;
      if(m==1){path+=t;vec3 k=exp(-uSig*t);float cl=.5+.5*vn((p.xy+d.xy*t*.5)*vec2(1.7,2.6)+vec2(uT*.04,p.z*2.));col+=thr*uGlow*(1.-k.g)*(.10+.17*cl)*uLit*(.55+.45*smoothstep(0.,2.2,p.y));thr*=k;}p+=d*t;
      if(cut){vec3 up=normalize(uUp);n=e<0.?up:-up;float k=m==1?NG:1./NG;F=fresnel(max(-dot(d,n),0.),k);if(F>.55){d=reflect(d,n);thr*=F;}else{col+=thr*F*env(uR*reflect(d,n),.05)*.7;thr*=1.-F;d=refract(d,n,k);m=3-m;}}
      else{n=-nb;if(m==1){m=0;p+=d*.0008;}else{F=fresnel(max(-dot(d,n),0.),1./NG);col+=thr*F*env(uR*reflect(d,n),.05)*.5;thr*=1.-F;d=refract(d,n,1./NG);p+=d*.0008;m=0;}}}}
  col+=thr*env(uR*d,.2)*.5;o=vec4(min(col,vec3(9.))*uA,uA);}`;
const inv = new THREE.Matrix4(), rot = new THREE.Matrix4();
// wax: poured over the lid, it ran down and set
function waxGeo() { const P = [[0, 2.99], [.40, 2.985], [.70, 2.965], [.80, 2.93], [.855, 2.86], [.875, 2.74], [.872, 2.62], [.890, 2.52], [.915, 2.42], [.925, 2.30], [.930, 2.16], [.900, 2.02]].map(([x, y]) => new THREE.Vector2(x, y)); return new THREE.LatheGeometry(P, 96); }
export class Jar {
  constructor(parts) { const G = this.g = new THREE.Group(); this.U = { uC: { value: V3() }, uUp: { value: V3(0, 1, 0) }, uSig: { value: V3(.1, .4, 1.7) }, uGlow: { value: V3(1, .7, .2) }, uM: { value: new THREE.Matrix4() }, uR: { value: new THREE.Matrix3() }, uLevel: { value: 2.05 }, uA: { value: 1 }, uLit: { value: 1 } };
    const m = this.glass = new THREE.Mesh(parts.solid, mat('out vec3 vL,vW;void main(){vL=position;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', FS, this.U, { ...OVER, depthWrite: true })); m.renderOrder = 10; m.onBeforeRender = (r, s, c) => { inv.copy(m.matrixWorld).invert(); this.U.uM.value.copy(m.matrixWorld); this.U.uR.value.setFromMatrix4(rot.extractRotation(m.matrixWorld)); this.U.uC.value.copy(c.position).applyMatrix4(inv); m.material.uniformsNeedUpdate = true; };
    this.W = { uWax: { value: new THREE.Color() }, uA: this.U.uA, uSeed: { value: Math.random() * 9 } }; this.wax = new THREE.Mesh(parts.wax, mat('out vec3 vL,vW,vN;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}', `in vec3 vL,vW,vN;uniform vec3 uWax;uniform float uA,uSeed;
float edge(float a){return 2.40-.17*pow(vn(vec2(a*2.1+uSeed,1.)),2.)*2.-.05*vn(vec2(a*6.3+uSeed,4.))-.26*smoothstep(.60,.82,vn(vec2(a*3.2+uSeed*2.,9.)));}
void main(){float a=atan(vL.x,vL.z);a=abs(a)<3.05?a:a;float e=edge(a),d=vL.y-e;if(d<0.)discard;vec3 N=normalize(vN),V=normalize(uEye-vW);float ea=(edge(a+.03)-edge(a-.03))/.06;vec3 T=normalize(vec3(cos(a),0.,-sin(a)));float lip=exp(-d*16.);N=normalize(N+T*ea*lip*1.1-vec3(0.,1.,0.)*lip*1.4+.10*(vec3(vn(vL.xy*9.+vL.z*4.),vn(vL.yz*8.),vn(vL.xz*7.))-.5));
  if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.05);float k=max(dot(N,KEY),0.),w=max(dot(N,KEY)*.5+.5,0.);vec3 R=reflect(-V,N);float F=.04+.5*pow(1.-max(dot(N,V),0.),5.);vec3 c=uWax*(uAir*.35+vec3(.16)+uSun*1.15*mix(k,w*w,.45))+env(R,.10)*F+uSun*.10*pow(max(dot(R,KEY),0.),24.);o=vec4(c*uA,uA);}`, this.W, { ...OVER, depthWrite: true })); this.wax.renderOrder = 12; G.add(m, this.wax); this.lvl = 2.05; this.sx = this.sz = this.vx = this.vz = 0; this.last = V3(); this.v = V3(); this.stiff = 1; }
  look(h) { this.U.uSig.value.set(...h.sig); this.U.uGlow.value.set(...h.glow); this.W.uWax.value.copy(lin(h.wax)); this.stiff = h.stiff; }
  // honey leans, but takes its time
  slosh(dt) { const p = this.g.position, k = 1 / Math.max(dt, 1 / 240), cl = (v, m) => Math.max(-m, Math.min(m, v)), ax = cl(((p.x - this.last.x) * k - this.v.x) * k, 40), az = cl(((p.z - this.last.z) * k - this.v.z) * k, 40); this.v.set((p.x - this.last.x) * k, 0, (p.z - this.last.z) * k); this.last.copy(p); const f = 26 / this.stiff, d = 9; this.vx += (-f * this.sx - d * this.vx + ax * .22) * dt; this.vz += (-f * this.sz - d * this.vz + az * .22) * dt; this.sx = cl(this.sx + this.vx * dt, .22); this.sz = cl(this.sz + this.vz * dt, .22); this.g.updateMatrixWorld(); const up = V3(-this.sx, 1, -this.sz).normalize().transformDirection(inv.copy(this.g.matrixWorld).invert()); this.U.uUp.value.copy(up); this.U.uLevel.value = this.lvl * up.y; }
  set alpha(a) { this.U.uA.value = a; this.g.visible = a > .004; }
}
export const parts = () => ({ solid: solid(), wax: waxGeo() });
// points on the skin of the jar, for the dust that builds it
export function skinPoints(n) { const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = Math.random(); let x, y, z; if (r < .80) { const k = Math.floor(Math.random() * 6) * 60 * RAD, s = (Math.random() * 2 - 1) * .5774; y = Math.random() * J.h; const c = y > J.h - .36 ? 1 - (y - J.h + .36) : 1; x = Math.sin(k) * c + Math.cos(k) * s * c; z = Math.cos(k) * c - Math.sin(k) * s * c; } else { const a = Math.random() * Math.PI * 2; y = 2.3 + Math.random() * .68; x = Math.sin(a) * .87; z = Math.cos(a) * .87; } o.set([x, y, z], i * 3); } return o; }
```

`lvl` is the level of the honey, `slosh(dt)` lets it tilt when the jar is moved, `look(h)` gives it a honey, `wax` is the lid.

```js
const jp = { x: 0, y: 0, s: 1, r: 0 }; function potAndGold(dt, s, see, up) {
  const idle = still ? 0 : 1, [jx, jy, js] = places.jar, [mx, my, ms] = places.mid, mv = S((s - 3.0) / 1.0), leave = Math.max(0, scT - (START[2] - 1)) * H; const c = clamp((s - START[1]) / STEP, 0, 4.4), wave = Math.sin(c * 2.1) * (tall ? .02 : .10) * H; let x = mix(jx, mx + (tall ? 0 : Math.sin(c * 1.4) * W * .012), mv), y = mix(jy, my + (tall ? 0 : ms / HH / 2 * H * 1.5 + wave * mv), mv) - leave; const k = mix(js, ms, mv), [wx, wy] = places.px(x, y); jp.x = wx; jp.y = wy; jp.s = k;
  const show = still ? S((s - .9) / .3) : S((s - 1.12) / .36), vis = (see(0) || see(1)) && show > .003 && wy < HH * 1.3; jar.alpha = vis ? show : 0; tag.A.value = show; tag.g.visible = vis && s > 2.1; const G = jar.g; G.position.set(wx, wy + .02 * Math.sin(clock * .9) * mv * idle, 0); G.scale.setScalar(k); const rot = .34 + .22 * Math.sin(clock * .31) * idle + .25 * ptr.sx + (s - 1.2) * .22 + mv * c * 1.25; G.rotation.set(.055 - .04 * ptr.sy, rot, mv * .10 * Math.sin(c * 2.3 + .6), 'YXZ');
  // filling
  const fill = S((s - 1.50) / .62); jar.lvl = mix(J.floor + .01, 2.12, fill); const pour = S((s - 1.40) / .10) * (1 - S((s - 2.12) / .14)); thread.mesh.visible = vis && pour > .01 && !still; if (thread.mesh.visible) { thread.U.uTop.value.set(wx, HH * 1.25, 0); thread.U.uLand.value.set(wx, wy + (jar.lvl - .01) * k * Math.cos(.05), 0); thread.U.uW.value = k; thread.U.uEnd.value = (1 - S((s - 1.40) / .10)) * 0 + S((s - 2.10) / .14) * 1.1; if (sound.on && Math.random() < dt * 3) play.pour(); }
  // the wax comes down and closes the jar
  const lid = s > 2.20; if (lid && !capOn) { capOn = true; capY = still ? 0 : 2.6; capV = 0; } if (!lid && capOn) capOn = false; if (capOn) { if (capY > 0 || Math.abs(capV) > .02) { capV -= 26 * dt; capY += capV * dt; if (capY < 0) { capY = 0; if (capV < -1.5) { play.thud(); play.glass(.7); tag.v += 5; jar.vx += .5; } capV *= -.16; if (Math.abs(capV) < .4) capV = 0; } } } else { capY = Math.min(4, capY + dt * 7); } jar.wax.position.y = capY; jar.wax.visible = vis && (capOn || capY < 3.9) && s > 1.9; jar.U.uLit.value = mix(1.15, .85, mv); jar.slosh(Math.max(dt, .001));
  // label
  tag.g.position.copy(G.position); tag.g.scale.copy(G.scale); tag.g.rotation.copy(G.rotation); tag.g.rotation.y = clamp(rot * .12 - .04, -.3, .34); const ax = (wx - (tag.px ?? wx)) / Math.max(dt, .001); tag.px = wx; tag.swing(dt, clamp(-(ax - (tag.pv || 0)) / Math.max(dt, .001) * .02, -26, 26) + idle * .5 * Math.sin(clock * 1.3)); tag.pv = ax; tag.drop = near(9, dt) * 0; tag.hang.scale.setScalar(S((s - 2.16) / .2) || .001);
  // dust
  const DU = dust.U, go_ = still ? 0 : clamp((s - .34) / 1.12); DU.uGo.value = go_; DU.uA.value = 1 - S((s - 1.62) / .5); DU.uOut.value = 0; dust.mesh.visible = go_ > 0 && DU.uA.value > .004 && see(0); G.updateMatrixWorld(); DU.uJar.value.copy(G.matrixWorld);
}
```

## 8. Pollen, bees, thread, label, tubes

**`js/swarm.js`**

```js
// The thieves and what they carry: gold dust that follows a dance and settles into the shape of a jar; bees cut out of one photograph, wings beating; the thread of honey; the label of the exhibit.
import * as THREE from 'three';
import { mat, OVER, V3 } from './light.js';
import { skinPoints, J } from './jar.js';
const v = (value) => ({ value }), DYN = THREE.DynamicDrawUsage;
export class Dust { constructor(n) { const g = new THREE.BufferGeometry(), s = new Float32Array(n * 4), e = new Float32Array(n * 3); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); for (let i = 0; i < n * 3; i++) e[i] = (Math.random() + Math.random() + Math.random()) / 1.5 - 1; g.setAttribute('position', new THREE.BufferAttribute(skinPoints(n), 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4)); g.setAttribute('aE', new THREE.BufferAttribute(e, 3)); this.path = [...Array(12)].map(() => V3()); this.U = { uPath: v(this.path), uGo: v(0), uJar: v(new THREE.Matrix4()), uPx: v(1), uGold: v(new THREE.Vector3(1, .8, .34)), uA: v(1), uOut: v(0), uWind: v(0) };
  this.mesh = new THREE.Points(g, mat(`uniform vec3 uPath[12];uniform mat4 uJar;uniform float uGo,uPx,uOut,uWind;in vec4 aS;in vec3 aE;out float vA;out vec3 vC;
vec3 at(float t){t=clamp(t,0.,.9999)*9.;int i=int(t);float f=t-float(i);vec3 a=uPath[i],b=uPath[i+1],c=uPath[i+2],d=uPath[i+3];return .5*((2.*b)+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);}
void main(){float late=aS.x*.52,k=clamp((uGo-late)/.48,0.,1.),t=k;vec3 p=at(t);float w=mix(.22,.10,t)*(1.+.7*sin(t*19.+aS.y*6.28));vec3 tw=vec3(sin(t*21.+aS.y*6.28+uT*1.4),cos(t*23.+aS.z*6.28+uT*1.2),sin(t*17.+aS.w*6.28))*w;p+=tw*.8+aE*(.09+.30*pow(aS.w,6.));vec3 q=(uJar*vec4(position,1.)).xyz;float land=smoothstep(.80,1.,k);p=mix(p,q+aE*.05*(1.-land),land);p+=uOut*vec3(aE.x*2.6+1.2*sin(aS.y*9.),aE.y*1.8+1.4*uOut,aE.z*2.)*(.4+aS.x);
 p+=.02*vec3(sin(uT*1.7+aS.y*40.),cos(uT*1.3+aS.z*40.),0.);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float big=pow(aS.z,9.);gl_PointSize=clamp(uPx*(1.0+1.5*aS.y+7.*big)*(1.+.8*land*0.)/max(-m.z,.1)*9.,1.,30.*uPx);
 float tk=.55+.45*sin(uT*(2.+5.*aS.w)+aS.x*60.);vA=smoothstep(0.,.03,k)*(1.-uOut)*tk*mix(1.,.16,big)*(1.-.35*land);vC=vec3(aS.w,big,land);}`, `uniform vec3 uGold;uniform float uA;in float vA;in vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float a=mix(exp(-d*3.2),smoothstep(1.,.75,d)*.8,step(.02,vC.y))*vA*uA;vec3 c=mix(uGold,vec3(1.,.97,.86),vC.x*.45)*(1.5+1.2*vC.x);o=vec4(c*a,a*.22);}`, this.U, { ...OVER, depthWrite: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; } }

export class Bees { constructor(tex, max = 16) { this.max = max; const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1, -1, -1, 2, 1, -1, 2, 1, 1, 2, -1, 1, 2], 3)); g.setIndex([4, 5, 6, 4, 6, 7, 8, 9, 10, 8, 10, 11, 0, 1, 2, 0, 2, 3]); const A = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(DYN); g.setAttribute(n, a); return a; }; this.P = A('iP'); this.D = A('iD'); g.instanceCount = 0; this.U = { tB: v(tex) };
  this.mesh = new THREE.Mesh(g, mat(`in vec4 iP,iD;out vec2 vU;out float vK;out float vA;void main(){float w=position.z;vec2 p=position.xy*vec2(1.,.834);vU=vec2((position.x*.5+.5)*.5+(w>.5?.5:0.),position.y*.5+.5);vK=w;if(w>.5){float ph=iD.w*37.+uT*(w>1.5?71.:97.);float b=sin(ph);vec2 r=vec2(-.06,.29);vec2 q=p-r;float s=mix(1.,.10,.5+.5*b),an=(w>1.5?.42:-.10)*(.4+.6*b);q=mat2(cos(an),sin(an),-sin(an),cos(an))*vec2(q.x*(.92+.08*b),q.y*s);p=q+r;}
 p.x*=iD.y;float c=cos(iD.x),s=sin(iD.x);p=mat2(c,s,-s,c)*p;vA=iD.z;vec4 m=viewMatrix*vec4(iP.xyz,1.);m.xy+=p*iP.w;gl_Position=projectionMatrix*m;}`, `uniform sampler2D tB;in vec2 vU;in float vK,vA;void main(){vec4 t=texture(tB,vU);float a=t.a*vA*(vK>.5?.55:1.);if(a<.01)discard;vec3 c=t.rgb*(vK>.5?vec3(1.15):mix(uAir*.7+.35,uSun*1.15,.55));o=vec4(c*a,a);}`, this.U, { ...OVER, side: THREE.DoubleSide, depthWrite: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 22; }
  draw(l) { l.sort((a, b) => a.z - b.z); const n = Math.min(this.max, l.length); for (let i = 0; i < n; i++) { const b = l[i]; this.P.setXYZW(i, b.x, b.y, b.z, b.s); this.D.setXYZW(i, b.r, b.flip, b.a ?? 1, b.ph); } this.geo.instanceCount = n; this.P.needsUpdate = this.D.needsUpdate = true; this.mesh.visible = n > 0; } }

// honey falling into the jar: a rope that coils where it lands
export class Thread { constructor() { const g = new THREE.CylinderGeometry(1, 1, 1, 20, 90, true); g.translate(0, .5, 0); this.U = { uTop: v(V3()), uLand: v(V3()), uSig: v(new THREE.Vector3()), uGlow: v(new THREE.Vector3()), uW: v(1), uEnd: v(0) }; this.mesh = new THREE.Mesh(g, mat(`uniform vec3 uLand;uniform vec3 uTop_;uniform float uW,uEnd;out vec3 vN,vW;out float vT;void main(){float t=position.y,h=uTop_.y-uLand.y,y=mix(uLand.y,uTop_.y,t);float lo=clamp(1.-(y-uLand.y)/.55,0.,1.),a=uT*7.+lo*9.;vec3 c=vec3(uLand.x,y,uLand.z)+vec3(sin(a),0.,cos(a))*.13*lo*lo+vec3(.012*sin(y*3.-uT*4.),0.,0.);float r=mix(.040,.075,smoothstep(0.,3.,y-uLand.y))*uW*(1.+.10*sin(y*7.+uT*9.))*(1.+.9*lo*lo);r*=smoothstep(uEnd-.02,uEnd+.10,1.-t);vN=normalize(vec3(position.x,.0,position.z));vec3 p=c+vN*r;vW=p;vT=t;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, `uniform vec3 uSig,uGlow;in vec3 vN,vW;in float vT;void main(){vec3 N=normalize(vN),V=normalize(uEye-vW);float nv=max(dot(N,V),0.);vec3 w=refract(-V,N,1./1.49);vec3 c=behind(vW,w,1.)*exp(-uSig*(.25+.85*nv));c+=uGlow*(.07+.10*nv)+uGlow*uSun*.75*pow(max(dot(N,normalize(vec3(.6,-.2,.25))),0.),2.6);float F=.04+.96*pow(1.-nv,4.);c+=env(reflect(-V,N),.05)*F+vec3(1.,.95,.85)*1.8*pow(max(dot(reflect(-V,N),KEY),0.),40.);o=vec4(c,1.);}`, { uTop_: this.U.uTop, uLand: this.U.uLand, uSig: this.U.uSig, uGlow: this.U.uGlow, uW: this.U.uW, uEnd: this.U.uEnd })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 11; this.mesh.visible = false; } }

// a paper label on a string, as on a piece of evidence
export class Tag { constructor() { const G = this.g = new THREE.Group(), F = 'in vec3 vN,vW,vL;uniform float uA;void main(){vec3 N=normalize(vN),V=normalize(uEye-vW);float a=atan(vL.x,vL.z),f=.5+.5*sin(a*150.+vL.y*260.);float k=max(dot(N,KEY),0.);vec3 c=vec3(.60,.46,.28)*(.45+.75*f)*(uAir*.35+vec3(.16)+uSun*1.0*k);o=vec4(c*uA,uA);}', VS = 'out vec3 vN,vW,vL;out vec2 vU;void main(){vL=position;vU=uv;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'; this.A = v(1);
  this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 768; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; const W = .80, H = 1.20; const g = new THREE.PlaneGeometry(W, H, 12, 14); g.translate(0, -H / 2 - .42, 0); this.bend = v(0); this.paper = new THREE.Mesh(g, mat('uniform float uBend;out vec3 vN,vW;out vec2 vU;void main(){vU=uv;vec3 p=position;float k=-p.y-.30;p.z+=uBend*k*k*.35+.03*sin(p.x*4.)*k;vec3 n=normalize(vec3(-.12*cos(p.x*4.)*k,uBend*k*.7,1.));vN=mat3(modelMatrix)*n;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', 'uniform sampler2D tP;uniform float uA;in vec3 vN,vW;in vec2 vU;void main(){vec2 p=(vU-.5)*vec2(.80,1.20);vec2 q=abs(p)-vec2(.40,.60);float cut=(abs(p.x)-.40)+(p.y-.60)+.17;float hole=length(p-vec2(0.,.50));if(cut>0.||hole<.030)discard;vec3 t=texture(tP,vU).rgb;t*=.95+.05*vn(vU*vec2(260.,380.));t=mix(t,vec3(.72,.14,.08),smoothstep(.062,.058,hole)*.9);vec3 N=normalize(vN),V=normalize(uEye-vW);if(dot(N,V)<0.)N=-N;float k=max(dot(N,KEY),0.);vec3 c=t*(uAir*.38+vec3(.20)+uSun*.95*k);o=vec4(c*uA,uA);}', { tP: v(this.tex), uA: this.A, uBend: this.bend }, { ...OVER, side: THREE.DoubleSide, depthWrite: true, depthTest: false })); this.paper.renderOrder = 15; this.hang = new THREE.Group(); this.hang.position.set(.10, 2.37, 1.12); this.hang.add(this.paper); G.add(this.hang);
  const sg = new THREE.CylinderGeometry(.012, .012, 1, 6); sg.translate(0, -.5, 0); this.str = [-1, 1].map((s) => { const m = new THREE.Mesh(sg, mat(VS, F, { uA: this.A }, { ...OVER, depthWrite: true, depthTest: false })); m.renderOrder = 14; m.rotation.z = s * .065; m.scale.y = .52; m.position.set(s * .034, 0, -.02); this.hang.add(m); return m; }); this.a = 0; this.v = 0; this.b = 0; this.w = 0; }
  // a pendulum
  swing(dt, push) { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.a * 27 - this.v * 1.4 + push) * h; this.a += this.v * h; this.w += (-this.b * 46 - this.w * 2.2 + Math.abs(push) * .3) * h; this.b += this.w * h; } this.hang.rotation.z = Math.max(-1, Math.min(1, this.a)); this.hang.rotation.x = -.05 + this.b * .4; this.bend.value = this.b * .8 + this.a * .10; }
  write(fn) { const g = this.cv.getContext('2d'); fn(g); this.tex.needsUpdate = true; } }

// six tubes for the tasting. Honey is slow: the bubble says how slow
export class Tubes { constructor() { const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(24), 4); a.setUsage(DYN); g.setAttribute(n, a); return a; }; this.P = A('iP'); this.D = A('iD'); this.S = A('iS'); this.G = A('iG'); this.W = A('iW'); g.instanceCount = 6; this.names = v(null); this.back = v(new THREE.Color());
  this.mesh = new THREE.Mesh(g, mat('in vec4 iP,iD,iS,iG,iW;out vec2 vP;flat out vec4 vD,vS,vG,vX;void main(){vec2 p=position.xy*vec2(.30,1.16);vP=p;float c=cos(iD.x),s=sin(iD.x);vec2 q=mat2(c,s,-s,c)*p;vD=iD;vS=iS;vG=iG;vX=iW;gl_Position=projectionMatrix*viewMatrix*vec4(iP.xyz+vec3(q*iP.w,0.),1.);}', `uniform sampler2D tNames;uniform vec3 uBack;in vec2 vP;flat in vec4 vD,vS,vG,vX;
float cap(vec2 p,float r,float y0,float y1){p.y-=clamp(p.y,y0,y1);return length(p)-r;}
void main(){vec2 p=vP;float R=.150,ro=cap(p,R,-.92,.70),w=fwidth(p.x)*.8;vec3 c=vec3(0.);float A=0.;float x=p.x/R,z=sqrt(max(1.-x*x,0.));
  // glass
  if(ro<w){vec3 N=normalize(vec3(p.x,p.y<-.92?p.y+.92:0.,R*z+.001));float ri=cap(p,R-.022,-.90,.64);A=smoothstep(w,-w,ro);vec3 V=vec3(0.,0.,1.);float F=.05+.95*pow(1.-max(N.z,0.),4.);vec3 back=uBack;c=back*mix(.80,.93,z);
    float cs=cos(vD.x),sn=sin(vD.x);vec2 up=vec2(sn,cs);float lev=dot(p,up)-vD.y;if(ri<0.){float xi=p.x/(R-.022),zi=sqrt(max(1.-xi*xi,0.)),path=zi;float hon=smoothstep(w,-w,lev);
      // the bubble
      vec2 b=vec2(vD.w,vD.z);vec2 q=(p-b)/vec2(1.,1.25);float br=.062,bd=length(q)-br;float bub=smoothstep(w,-w,bd)*hon;vec3 k=exp(-vS.rgb*path*2.5);vec3 hc=back*k*(1.02)+vG.rgb*(1.-k.g)*(.10+.14*zi)+vG.rgb*uSun*.55*pow(clamp(xi*.9+.25,0.,1.),3.)*(1.-k.b);vec3 bn=normalize(vec3(q,br*.9));vec3 bc=mix(hc*1.25+vG.rgb*.10,back*.9,.35)+vec3(1.)*.9*pow(max(dot(reflect(-V,bn),normalize(vec3(-.5,.6,.6))),0.),18.);bc=mix(bc,hc*.45,smoothstep(-.020,-.002,bd));hc=mix(hc,bc,bub);hc=mix(hc,hc*1.5+vG.rgb*.12,smoothstep(.030,.0,abs(lev))*.7);c=mix(c*.97,hc,hon);}
    c=mix(c,c*.55,smoothstep(-.030,-.004,ro)*.55);c+=env(reflect(-V,N),.06)*F*.9+vec3(1.)*.55*smoothstep(.05,.0,abs(x+.52))*smoothstep(-.95,-.8,p.y)*smoothstep(.70,.55,p.y)+vec3(1.)*.22*smoothstep(.03,.0,abs(x-.70))*smoothstep(-.9,-.7,p.y)*smoothstep(.6,.4,p.y);
    // the strip of paper with the name
    float lb=max(abs(p.y+.02)-.36,abs(p.x)-R*.90);if(p.y>-.38&&p.y<.34&&abs(x)<.62){vec2 u=vec2((p.y+.38)/.72,.5+asin(clamp(x,-1.,1.))/1.36);float id=vX.w;vec4 t=texture(tNames,vec2(u.x,1.-(id+u.y)/6.));float m=smoothstep(.62,.605,abs(x));vec3 pc=t.rgb*(.42+.62*pow(max(z*.8-x*.55,0.),1.));c=mix(c,pc,m);}
  }
  // cork dipped in wax
  float cy=max(abs(p.x)-(R-.012),abs(p.y-.80)-.115),dr=.70-.05*vn(vec2(p.x*22.+vX.w*7.,1.))-.045*vn(vec2(p.x*47.,vX.w));vec2 wq=vec2(abs(p.x)-(R+.012)+.05,p.y-.93+.05);float wx=max(length(max(wq,0.))+min(max(wq.x,wq.y),0.)-.05,dr-p.y);if(wx<w){float xx=p.x/(R+.012),zz=sqrt(max(1.-xx*xx,0.));vec3 N=normalize(vec3(xx,.25*smoothstep(.86,.95,p.y),zz));float k=max(dot(N,KEY),0.);vec3 wc=vX.rgb*(uAir*.30+vec3(.20)+uSun*.95*k)+env(reflect(vec3(0.,0.,-1.),N),.14)*.10+vec3(1.)*.35*pow(max(dot(reflect(vec3(0.,0.,-1.),N),KEY),0.),20.);float m=smoothstep(w,-w,wx);c=mix(c,wc,m);A=max(A,m);}
  if(A<.004){float cs=cos(vD.x),sn=sin(vD.x);vec2 d=mat2(cs,-sn,sn,cs)*vec2(.085,-.045);float sh=cap(p-d,R*.9,-.92,.80);float a=.24*smoothstep(.09,-.07,sh),g=smoothstep(.0,-.11,cap(p-d,R*.9,-.86,.60));a=max(a-.10*g,0.);if(a<.004&&g<.01)discard;o=vec4(vG.rgb*uSun*g*.30*(.6+.6*vn(vec2(p.x*20.,p.y*5.+vX.w*9.))),a+g*.12);return;}o=vec4(c*A,A);}`, { tNames: this.names, uBack: this.back }, { ...OVER, side: THREE.DoubleSide, depthWrite: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 16; }
  draw(l) { l.forEach((b, i) => { this.P.setXYZW(i, b.x, b.y, 0, b.s); this.D.setXYZW(i, b.a, b.lev, b.by, b.bx); this.S.setXYZW(i, ...b.sig, 0); this.G.setXYZW(i, ...b.glow, 0); this.W.setXYZW(i, b.wax.r, b.wax.g, b.wax.b, i); }); for (const a of [this.P, this.D, this.S, this.G, this.W]) a.needsUpdate = true; } }
```

**Pollen**: 24,000 grains (9,000 on phones), a formula, nothing is simulated. They follow a spline of twelve points from the flower, in a loop across the screen, round the jar and onto its glass. `uGo` runs from 0 to 1 while s goes from .34 to 1.46.

**Bees**: ten (six on phones). Each has a point it wants to reach and a spring (stiffness 7 to 16); the points are: around the flower, along the pollen (a little ahead of it), around the jar, across the page, around the jars on the shelf, from right to left over the hives. They turn round when they change direction, lean, avoid the pointer inside 1.1 units, and scatter when you change the honey or buy.

**Tubes**: the angle of a tube is a spring (38/9.5). The bubble moves along it by `cos(angle) · .62 / stiff` per second. They arrive upside down and turn over one after the other; a tube you point at turns over and comes back when its bubble has arrived.

## 9. The scroll

| s | what happens |
|---|---|
| 0 – .25 | the flower, the name, your own honey |
| .25 – .75 | the name melts and runs down; the pollen leaves the flower |
| 1.12 – 1.48 | the jar appears out of the pollen; on the left number, name, sentence, sizes and button |
| 1.40 – 2.24 | the thread fills it |
| 2.20 | the wax falls (gravity 26, one small bounce); label and bees feel it |
| 1.52 – 2.90 | the envelope comes up, opens (its flap turns over: `scaleY` 1 → −1), the letter rises, each handwritten line is uncovered from left to right with `clip-path` |
| 3.0 – 4.0 | the jar moves to the middle of the next section |
| 4.0 – 7.6 | five steps of .72 screens; in the last 38 % of each the next photograph is poured |
| 8.6, 10.2, 12.0, 13.0, 14.5 | the fact, the shelf, the sentence, the tubes, the end |

On an upright phone the letter waits until the jar is closed (2.24 – 2.95) and takes the place of the name and the button.

The letter must really come out of the envelope: back, then the open flap, then the letter, then the front with its V, one above the other; the letter sits in a box that is cut off at the bottom of the envelope. When it is up, a fifth of its height is still inside. If the window is too low, make envelope and letter smaller together so that the letter never touches the menu.

**The shelf.** The jars stand on the photograph: the height of the shelf in the picture (`.648`; on the upright one `.282, .538, .782`) is carried through the same crop as the picture, so they stand on the wood on every screen. Their light and shade on the wall is painted by `wall()` in `page.js`. Under each jar a paper label, slightly crooked, with number and name; under the pointer the jar lifts and turns (90/11), its shadow gets lighter, the price appears.

## 10. Another honey

`uTurn` goes from 0 to 1 in 1.5 s: the new photograph runs down over the old one behind a ragged edge. The film dries quickly, the new name is written .55 s later, all colours glide (rate 3.4 per second), the bees scatter, the label swings. Load the first flower before the page opens, the others afterwards.

## 11. The lens

**`js/lens.js`**

```js
// The picture is made twice: small and soft, for the glass to look through; then whole. Bright gold spills a little light.
import * as THREE from 'three';
const v = (value) => ({ value }), P = () => new THREE.Vector2(), pass = (fs, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: 'out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;in vec2 u;out vec4 o;\n' + fs, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
export class Lens {
  constructor(r) { this.r = r; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.main = rt({ depthBuffer: true, samples: 4 }); this.back = rt({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.a = rt(); this.b = rt(); this.a2 = rt(); this.b2 = rt();
    this.hi = pass('uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=min(texture(t,u+d*px).rgb,vec3(6.));float l=max(s.r,max(s.g,s.b));c+=s*mix(1.,smoothstep(.95,2.4,l),k);}o=vec4(c*.25,1.);}', { t: v(null), px: v(P()), k: v(1) });
    this.bl = pass('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);c+=texture(t,u+d*float(i)).rgb*g;w+=g;}o=vec4(c/w,1.);}', { t: v(null), d: v(P()) });
    this.U = { t: v(this.main.texture), h1: v(this.a.texture), h2: v(this.a2.texture), res: v(P()), T: v(0), k: v(1), fade: v(0) };
    this.out = pass(`uniform sampler2D t,h1,h2;uniform vec2 res;uniform float T,k,fade;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 c=u-.5;float ca=.0009*dot(c,c)*4.;vec3 x=vec3(texture(t,u+c*ca).r,texture(t,u).g,texture(t,u-c*ca).b);x+=texture(h1,u).rgb*.34+texture(h2,u).rgb*.30;vec3 a=min(x,vec3(.70)),b=max(x-.70,0.);x=a+.30*(1.-exp(-b/.42));x=pow(x,vec3(1./2.2));x+=(h(floor(u*res/k)+floor(T*24.)*vec2(17.,31.))-.5)*.020;o=vec4(x*fade,1.);}`, this.U); }
  size(W, H, d) { const w = Math.round(W * d), h = Math.round(H * d); this.main.setSize(w, h); this.back.setSize(Math.max(8, w >> 1), Math.max(8, h >> 1)); for (const t of [this.a, this.b]) t.setSize(Math.max(8, w >> 2), Math.max(8, h >> 2)); for (const t of [this.a2, this.b2]) t.setSize(Math.max(8, w >> 4), Math.max(8, h >> 4)); this.U.res.value.set(w, h); this.U.k.value = d; this.w = w; this.h = h; this.d = d; }
  draw(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  finish(T) { const { hi, bl } = this, go = (f, t, x, y) => { bl.uniforms.t.value = f.texture; bl.uniforms.d.value.set(x, y); this.draw(bl, t); }; hi.uniforms.t.value = this.main.texture; hi.uniforms.px.value.set(1 / this.w, 1 / this.h); hi.uniforms.k.value = 1; this.draw(hi, this.a); go(this.a, this.b, 1 / this.a.width, 0); go(this.b, this.a, 0, 1 / this.a.height); hi.uniforms.t.value = this.a.texture; hi.uniforms.px.value.set(1 / this.a.width, 1 / this.a.height); hi.uniforms.k.value = 0; this.draw(hi, this.a2); go(this.a2, this.b2, 1 / this.a2.width, 0); go(this.b2, this.a2, 0, 1 / this.a2.height); this.U.T.value = T; this.draw(this.out, null); }
}
```

## 12. Words

**`js/copy.js`**

```js
// Every word, in English and French. "Butin" is French for loot; "vol" means both flight and theft.
export const COPY = {
  en: {
    title: 'Butin: honey is theft', desc: 'A small honey house. We take everything, and we say thank you.', other: 'FR', otherName: 'Version française', sound: ['Turn the sound on', 'Turn the sound off'], bag: 'Bag', menu: 'The honeys', names: ['Lavender', 'Acacia', 'Linden', 'Chestnut', 'Heather', 'Wildflower'],
    line: 'Honey is theft.', sub: ['butin, French for loot', 'Run your mouse over it. It sticks.', 'Run a finger over it. It sticks.'],
    piece: 'Exhibit', kind: 'flower honey', about: ['A whole field, taken between 24 June and 15 July.', 'Ten days of blossom, not one more. It stays runny, as if it meant to leave.', 'Taken in town, under the windows. Nobody heard a thing.', 'Almost black, almost bitter. The one we hide from guests.', 'The moor in September. Thick: you have to insist.', 'A little from everyone. The witnesses disagree.'],
    sizes: [['250 g', '€9'], ['500 g', '€16']], take: 'Take it', taken: 'Taken. Red-handed.', dates: ['24 June', '12 May', '19 June', '2 July', '6 September', 'all summer'], tag: ['Exhibit', 'taken on', 'taken'],
    letter: { head: 'Statement', a: 'I, the beekeeper, admit that I took', hand: ['the nectar of two million flowers,', 'at dawn, without asking,', 'one jar, then another.'], b: 'I regret nothing. I am going back tomorrow.', sign: 'the beekeeper', env: 'to whom it may concern' },
    steps: { head: 'A theft, in five steps', list: [['the lookout', 'One scout finds the field. She goes home and tells it as a dance: the direction, the distance, nothing else.'], ['the flight', 'A hundred flowers a trip, twenty-five kilometres an hour, and pockets full of pollen.'], ['the hideout', 'Forty thousand accomplices and not one locked door. They fan all night to dry the nectar.'], ['the split', 'We come at first light, with smoke and good manners. They keep enough for the winter.'], ['the loot', 'Spun cold, poured the same day. Nothing added, nothing admitted.']] },
    fact: { big: ['A bee works', 'her whole life', 'for a twelfth', 'of a teaspoon.'], nums: [['2 000 000', 'flowers for one jar'], ['1/12', 'of a teaspoon per bee'], ['0', 'complaints filed']], shot: 'Caught, 11.40 am' },
    shelf: { h: 'The exhibits', p: 'Six jars, six places we will not name. Pick one up.' }, quote: ['the flower', 'never pressed charges.'],
    taste: { h: 'Taste before you judge.', p: 'Six tubes, one spoon, one week. Point at one and it turns over: the slowest is the heather.', buy: 'Take the six', price: '€19', done: 'Taken. All six.' },
    end: { p: 'They will be back tomorrow. So will we.', again: 'Return to the scene', note: 'Butin is a made-up house. The bees are real: plant something.' },
  },
  fr: {
    title: 'Butin : le miel, c’est du vol', desc: 'Une petite maison de miel. Nous prenons tout, et nous disons merci.', other: 'EN', otherName: 'English version', sound: ['Mettre le son', 'Couper le son'], bag: 'Panier', menu: 'Les miels', names: ['Lavande', 'Acacia', 'Tilleul', 'Châtaignier', 'Bruyère', 'Toutes fleurs'],
    line: 'Le miel, c’est du vol.', sub: ['maison de miel, prise sur le fait', 'Passez la souris dessus. Ça colle.', 'Passez le doigt dessus. Ça colle.'],
    piece: 'Pièce', kind: 'miel de fleurs', about: ['Un champ entier, pris entre le 24 juin et le 15 juillet.', 'Dix jours de fleurs, pas un de plus. Il reste liquide, comme s’il attendait de repartir.', 'Pris en ville, sous les fenêtres. Personne n’a rien entendu.', 'Presque noir, presque amer. C’est celui qu’on cache aux invités.', 'La lande en septembre. Épais : il faut insister.', 'Un peu de tout le monde. Les témoins ne sont pas d’accord.'],
    sizes: [['250 g', '9 €'], ['500 g', '16 €']], take: 'Le prendre', taken: 'Pris. Sur le fait.', dates: ['24 juin', '12 mai', '19 juin', '2 juillet', '6 septembre', 'tout l’été'], tag: ['Pièce', 'pris le', 'pris'],
    letter: { head: 'Déposition', a: 'Je soussigné, apiculteur, reconnais avoir pris', hand: ['le nectar de deux millions de fleurs,', 'à l’aube, sans demander,', 'un pot, puis un autre.'], b: 'Je ne regrette rien. J’y retourne demain.', sign: 'l’apiculteur', env: 'à qui de droit' },
    steps: { head: 'Un vol, en cinq temps', list: [['le repérage', 'Une éclaireuse trouve le champ. Elle rentre et le raconte en dansant : la direction, la distance, rien d’autre.'], ['le vol', 'Cent fleurs par sortie, vingt-cinq kilomètres à l’heure, et du pollen plein les poches.'], ['la planque', 'Quarante mille complices, aucune porte fermée. Elles ventilent toute la nuit pour sécher le nectar.'], ['le partage', 'Nous passons au petit matin, avec de la fumée et de bonnes manières. Elles gardent de quoi passer l’hiver.'], ['le butin', 'Extrait à froid, versé le jour même. Rien d’ajouté, rien d’avoué.']] },
    fact: { big: ['Une abeille travaille', 'toute sa vie', 'pour un douzième', 'de cuillère.'], nums: [['2 000 000', 'de fleurs pour un pot'], ['1/12', 'de cuillère à café par abeille'], ['0', 'plainte déposée']], shot: 'Flagrant délit, 11 h 40' },
    shelf: { h: 'Les pièces à conviction', p: 'Six pots, six endroits qu’on ne dira pas. Prenez-en un.' }, quote: ['la fleur n’a jamais', 'porté plainte.'],
    taste: { h: 'Goûtez avant de juger.', p: 'Six tubes, une cuillère, une semaine. Montrez-en un, il se retourne : le plus lent, c’est la bruyère.', buy: 'Prendre les six', price: '19 €', done: 'Pris. Tous les six.' },
    end: { p: 'Elles reviendront demain. Nous aussi.', again: 'Retourner sur les lieux', note: 'Butin est une maison inventée. Les abeilles existent : plantez quelque chose.' },
  },
};
```

## 13. Layout and colour

White text on the dark flowers, `ink` on the two light ones (acacia, linden: `light: true`); the photograph gets a little darker (or lighter) at the top and the bottom so that the menu can be read. Gold `#ffc65a` for the small hexagon in front of the chosen honey and for big handwriting on the night. Square corners, no cards, no shadows except under paper. The menu scrolls away with the first scene.

First screen: the six honeys at the top left, the name of the house in the middle, bag, language and sound on the right, "Honey is theft." at the bottom left. Then: name, sentence, sizes, button at the bottom left, jar in the middle, letter on the right.

Upright phone: the honeys in one line that can be swiped; the jar above, words below; the steps with the photograph on top and the paper below; the figures under the big sentence. On phones the browser bars come and go: lay the scenes out in 100 svh, draw the canvas in 100 lvh (`setViewOffset`), ignore resizes that change neither. When the size does change (a phone turned, a window made larger), stay at the same place of the story: remember the position in screens, measure again, then scroll to position × new height at once, and treat a scroll event that arrives before the new height was measured as such a change. Keep the bottom right corner (200 × 46 px) free.

## 14. Sound

Off until asked for, all synthesised: four bees, each three saw waves round 205 to 256 Hz in a band, louder and higher when one comes near, left or right as on the screen; a low summer wind; glass (2210, 3870, 5630 Hz) when a jar is touched; a dull knock when the wax lands; paper; a scratching pen while the lines appear; a soft low drop at the end of each name.

## 15. Access

The honeys are buttons, on the first screen the left and right arrow keys work too; the sizes are a radio group; the jars on the shelf are buttons with name and price. Headline of the first screen: the honey and "Honey is theft." as real text. English and French, picked from the browser, with a switch. With reduced motion: the name is there at once, no pollen, the bees stay where they are, the wax lies on the jar, links jump.

## 16. Before the first picture

Compile, then draw every material once behind the loading screen (a small golden hexagon that breathes), and open the page only when the graphics card has finished (`fenceSync`, then ask `clientWaitSync` every 25 ms; otherwise the first visit freezes for half a second). If frames get late, `pace.js` lowers the resolution by steps of 18 %, never below half, and goes back up if it made no difference:

**`js/pace.js`**

```js
// Keep it fluid: when frames keep arriving late, draw fewer pixels; when they come easily again, give them back. If fewer pixels change nothing (a phone saving its battery), stop trying.
export function pace(apply) {
  let q = 1, a = [], skip = 80, was = 0, vain = 0, good = 0, ups = 0, off = false; const set = (v) => { q = v; skip = 24; apply(q); };
  return (ms) => {
    if (off || document.hidden || ms > 250) return; if (skip > 0) { skip--; return; } a.push(ms); if (a.length < 45) return; const m = a.sort((x, y) => x - y)[22]; a = [];
    if (was) { if (m > was * .92) { if (++vain > 1) { off = true; return set(1); } } else vain = 0; was = 0; }
    if (m > 21 && q > .5) { was = m; good = 0; set(q * .82); } else if (q < 1 && m < 13 && ups < 2 && ++good > 2) { good = 0; ups++; set(Math.min(1, q / .82)); }
  };
}
```

## 17. Check before you say it is done

- Draw a slow line and a fast one: same thickness, no beads, at 60 and at 120 frames per second.
- Change the honey six times quickly, also in the middle of the scroll: name, photograph, jar, wax, label, letter and page always agree in the end.
- Scroll slowly from 0 to 4, stop anywhere, go back: the level of the honey, the wax and the letter follow in both directions.
- The edge between two sections always meets the text; never a strip of another colour.
- The jars stand on the wood at 1920 × 1080, 1024 × 768, 844 × 390 and 390 × 664.
- Turn over all six tubes together: acacia first, heather last.
- 390 × 664 (an iPhone with its bars), 375 × 553, 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900 and 2560 × 1080, English and French ("Toutes fleurs" and "Châtaignier" are the longest names).
