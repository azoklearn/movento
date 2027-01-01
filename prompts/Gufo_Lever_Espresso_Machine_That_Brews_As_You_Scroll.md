Build **Gufo**, the page of an Italian lever espresso machine that makes you a coffee while you scroll. "Gufo" is Italian for owl: the brand is **Caffè Gufo**, from Turin, open at night, the machine is called **La Notte**, and a small brass owl sits on its lid and turns its head towards your pointer.

The look: a warm printed poster (cream, tomato red, bottle green, kraft paper), one giant slab-serif word behind a glossy 3D machine that looks photographed with a long lens in a studio. **Seven full-screen pictures, one continuous movement, and nothing in it is a video or an image sequence.** No neon, no glow, no bloom, no glass cards, no gradient text. What makes it beautiful is the chrome, the enamel, the wood, the proportions and the timing.

What the visitor sees:

1. **GUFO / La Notte.** Cream paper, a checkered floor, the word GUFO in red with a thin offset outline. The red machine turns slowly in front of it, coffee beans drift round it. Drag it to spin it. A round seal turns on the right.
2. **18 g / The dose.** The machine flies off to the right, the filter holder swings out of it and comes close, seen from above. It rains beans; they hit the rim, bounce, sink, and the basket fills with ground coffee.
3. **PESO / The tamp.** The holder tips towards you, a wooden tamper with an owl on its cap comes down, presses, turns a little, and stays until you move on.
4. **9 bar / Pressure.** The machine is back, close up, on green. The needle swings past nine and settles, trembling.
5. **TIRA / The lever.** The lever comes down, the machine turns, and you are in front of the cup: two threads of espresso, the cup fills.
6. **LATTE / Macchiato.** The cup leaves the machine and tips until you look straight down into it. A steel jug pours, the white pushes the crema aside, and the last stroke makes a heart.
7. **GUFO again / Verde, Crema, Rosso.** The whole machine with the finished coffee. Every three seconds a line of fresh enamel climbs up the boiler and changes its colour, and page, letters and floor follow. Three swatches to choose yourself. "Another one" goes round to the first picture without a cut.

Every picture has the same furniture: giant word or number on the left behind the machine, a small line between two four-pointed stars, an italic serif title, one pill button with an arrow that does the next step.

It must run at a steady 60 fps on a laptop (about 350,000 triangles with the beans, 50 draw calls, one soft 768 px shadow, one pass). Never fake motion with a low frame rate, an image sequence or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no GLTFLoader, no HDRI, no post-processing.

Files: `index.html`, `css/style.css`, `js/main.js` (time, scroll, one frame, hands), `js/path.js` (where everything is at every moment), `js/studio.js` (light and materials), `js/set.js` (puts the machine together), `js/glb.js` (reads the model), `js/print.js` (everything that is printed on it), `js/liquids.js` (grounds, espresso, crema, milk), `js/beans.js`, `js/plates.js` (the flat pictures), `js/copy.js`, `js/sound.js`, `js/pace.js`.

Layers, from back to front: `#plates` (nine flat pictures in HTML: seven, the last one in three colours), `#stage` (one transparent canvas over the whole window), then header, sections, seal, swatches, footer. The page does not scroll; wheel, swipe and keys move one number.

That number is `X`, from 0 to 7, and 7 is 0 again. `to` is the picture it is going to. Everything that depends on the place is a function of `X` and can be played backwards; everything that happens in a place (rain, tamping, needle, lever, milk, colours) has a small clock in `T` that starts when you arrive from above.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/gufo/` (link to the files or download them into the same paths). 2.6 MB in all.

| File | What it is |
|---|---|
| `assets/gufo.glb` | The machine, 1 unit = 10 cm, y up, the group in front (+z), meshopt-compressed. One node per moving group, one primitive per matter (the material names are Italian and mean what `mk` in `set.js` makes of them): `macchina` (everything that stands still), `leva` (lever, origin = its pivot), `biella` (two links), `pistone` (rod), `ago` (needle), `gufo` (the owl's head), `portafiltro` (filter holder), `tazza` (cup), `pressino` (tamper), `bricco` (jug), `chicco` (one bean). `uv` is for prints and wood, `uv1` for the contact shadows. |
| `assets/ao.webp` | Contact shadows of every part, one 2,048 px sheet. |
| `assets/wood.webp` | Rosewood that repeats in both directions; the grain runs along u. |
| `assets/crema.webp`, `assets/grounds.webp` | Crema seen from above; ground coffee. |
| `fonts/slab.woff2` | "Gufo Slab", the giant word, logo, everything printed on the machine. |
| `fonts/serif.woff2` | "Gufo Serif", italic: titles and units. |
| `fonts/sans.woff2` | "Gufo Sans", variable 400 – 700: menu and buttons. |
| `fonts/wide.woff2` | "Gufo Wide", 800: small lines and seal. |
| `fonts/mono.woff2` | "Gufo Mono": the counter. |

The meshopt decoder is `https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/libs/meshopt_decoder.module.js`; `glb.js` imports it as `./vendor/meshopt.js`.

**`js/glb.js`**

```js
// Reads a .glb (packed with meshopt or not) into plain three.js geometries: { group: { material: BufferGeometry } }. userData.m puts packed positions back to size.
import * as THREE from 'three';
import { MeshoptDecoder } from './vendor/meshopt.js';
const KIND = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, PUT = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', TEXCOORD_1: 'uv1' };
export async function glb(url) {
  const buf = await (await fetch(url)).arrayBuffer(), n = new DataView(buf).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), bin = new Uint8Array(buf, 20 + n + 8), seen = []; await MeshoptDecoder.ready;
  const view = (i) => { if (seen[i]) return seen[i]; const v = j.bufferViews[i], x = v.extensions && (v.extensions.EXT_meshopt_compression || v.extensions.KHR_meshopt_compression), at = (x || v).byteOffset || 0, raw = bin.subarray(at, at + (x || v).byteLength); if (!x) return (seen[i] = raw.slice()); const out = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, raw, x.mode, x.filter); return (seen[i] = out); };
  const attr = (i) => {
    const a = j.accessors[i], d = view(a.bufferView), K = KIND[a.componentType], s = SIZE[a.type], b = K.BYTES_PER_ELEMENT, st = j.bufferViews[a.bufferView].byteStride || s * b, o = a.byteOffset || 0;
    if (st === s * b) return new THREE.BufferAttribute(new K(d.buffer, d.byteOffset + o, a.count * s), s, !!a.normalized);
    return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new K(d.buffer, d.byteOffset + o, Math.min(a.count * st, d.byteLength - o) / b), st / b), s, 0, !!a.normalized);
  };
  const out = {}, up = []; j.nodes.forEach((q, i) => (q.children || []).forEach((c) => { up[c] = i; }));
  j.nodes.forEach((q, i) => {
    if (q.mesh === undefined) return; const m = new THREE.Matrix4(), l = new THREE.Matrix4(); let name = ''; for (let k = i; k !== undefined; k = up[k]) { const e = j.nodes[k]; l.compose(new THREE.Vector3(...(e.translation || [0, 0, 0])), new THREE.Quaternion(...(e.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(e.scale || [1, 1, 1]))); m.premultiply(l); name ||= e.name || ''; }
    for (const p of j.meshes[q.mesh].primitives) { const g = new THREE.BufferGeometry(); for (const k in p.attributes) if (PUT[k]) g.setAttribute(PUT[k], attr(p.attributes[k])); g.setIndex(attr(p.indices)); g.userData.m = m; (out[name] ||= {})[j.materials[p.material].name] = g; }
  });
  return out;
}
```

## 3. The page

**`index.html`**

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Caffè Gufo, the lever machine for people who are up anyway</title>
<meta name="description" content="La Notte, a hand-built lever espresso machine with an owl on the lid. Scroll and it makes you a coffee: eighteen grams, a good push, nine bar, a heart in the milk.">
<meta name="theme-color" content="#f1e3c8">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-50 -50 100 100'%3E%3Ccircle r='50' fill='%239c1b14'/%3E%3Cg fill='%23f6ead2'%3E%3Ccircle cx='-17' r='16'/%3E%3Ccircle cx='17' r='16'/%3E%3Cellipse cy='17' rx='5' ry='9'/%3E%3C/g%3E%3Cg fill='%239c1b14'%3E%3Ccircle cx='-15' r='7'/%3E%3Ccircle cx='15' r='7'/%3E%3C/g%3E%3C/svg%3E">
<link rel="preload" href="fonts/slab.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/serif.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/gufo.glb" as="fetch" crossorigin>
<link rel="stylesheet" href="css/style.css">
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js"}}</script>
</head>
<body class="wait" data-s="0">
<div id="plates" aria-hidden="true"></div>
<canvas id="stage" aria-hidden="true"></canvas>
<svg id="load" viewBox="-50 -50 100 100" aria-hidden="true"><g><use href="#owl"/></g></svg>
<header>
  <a class="logo" href="#"><svg viewBox="-50 -50 100 100" aria-hidden="true"><use href="#owl"/></svg><span></span></a>
  <nav></nav>
  <div class="side"><button id="lang" type="button"></button><button id="sound" type="button" aria-pressed="false"><svg viewBox="0 0 26 20" aria-hidden="true"><path d="M2 8.6v2.8M7.5 5.6v8.8M13 2v16M18.5 5.6v8.8M24 8.6v2.8"/></svg></button><button id="tour" type="button" class="pill"><svg viewBox="0 0 12 14" aria-hidden="true"><path class="play" d="M1 1v12l10-6z"/><path class="stop" d="M1.5 2h9v10h-9z"/></svg><span></span></button></div>
</header>
<main></main>
<footer>
  <p class="hint"><svg viewBox="0 0 14 18" aria-hidden="true"><path d="M7 1v15M1.5 10.5 7 16l5.500-5.500"/></svg><span></span></p>
  <p class="mark" aria-hidden="true"><svg viewBox="-50 -50 100 100"><use href="#owl"/></svg></p>
  <div class="pager"><p aria-live="polite"><b>01</b> <i>/</i> 07</p><button id="prev" type="button"><svg viewBox="0 0 22 16" aria-hidden="true"><path d="M21 8H2M8.500 1.500 2 8l6.500 6.500"/></svg></button><button id="next" type="button"><svg viewBox="0 0 22 16" aria-hidden="true"><path d="M1 8h19M13.500 1.500 20 8l-6.500 6.500"/></svg></button></div>
</footer>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><g id="owl"><path fill-rule="evenodd" d="M-20 -20.500a20.500 20.500 0 1 0 .01 0zM-20 -13.500a13.500 13.500 0 1 1 -.01 0zM20 -20.500a20.500 20.500 0 1 0 .01 0zM20 -13.500a13.500 13.500 0 1 1 -.01 0z"/><circle cx="-15.500" cy="1.500" r="7.200"/><circle cx="15.500" cy="1.500" r="7.200"/><path d="M0 11c4.500 3.500 6.500 7.500 6.500 11.500S4 31.500 0 34c-4-2.500-6.500-7.500-6.500-11.500S-4.500 14.500 0 11z"/><path d="M-9 -20C-18 -23 -32 -24 -43 -36C-43.500 -26 -41.500 -18 -37 -11C-31 -19 -21 -22 -9 -20zM9 -20C18 -23 32 -24 43 -36C43.500 -26 41.500 -18 37 -11C31 -19 21 -22 9 -20z"/></g></defs></svg>
<noscript><p style="position:fixed;inset:auto 0 40% 0;text-align:center;font:18px/1.5 sans-serif">Caffè Gufo needs JavaScript to make coffee.</p></noscript>
<script type="module" src="js/main.js"></script>
</body>
</html>
```

## 4. Words

The name is printed on eleven things. It stands in one place only.

**`js/copy.js`**

```js
// The name is printed everywhere (letters, dial, badges, plate, cup, seal): change it here, once. Four letters look best.
export const COPY = {
  name: 'GUFO', brand: 'Caffè Gufo', town: 'TORINO', cup: 'CAFFÈ', seal: ['CAFFÈ GUFO', 'APERTO DI NOTTE'],
  en: {
    other: 'FR', otherName: 'Passer en français', title: 'Caffè Gufo, the lever machine for people who are up anyway', flat: 'The machine on this page is drawn in 3D, and this browser has WebGL switched off.', desc: 'La Notte, a hand-built lever espresso machine with an owl on the lid. Scroll and it makes you a coffee: eighteen grams, a good push, nine bar, a heart in the milk.',
    home: 'Caffè Gufo, back to the start', nav: ['La Notte', 'By hand', 'In the cup', 'Colours'], tour: 'Let it brew', stop: 'Stop there', sound: ['Turn the sound on', 'Turn the sound off'], scroll: 'Scroll, it brews', swipe: 'Swipe, it brews', prev: 'Previous step', next: 'Next step', step: (a, b) => `Step ${a} of ${b}`,
    s: [
      { up: 'Pulled by hand', t: 'La Notte', go: 'Make me one' },
      { big: ['18', 'g'], up: 'A double, then', t: 'The dose', go: 'Press it flat' },
      { word: 'PESO', up: 'Straight wrist', t: 'The tamp', go: 'Turn and lock' },
      { big: ['9', 'bar'], up: 'Eyes on the needle', t: 'Pressure', go: 'Bring it down' },
      { word: 'TIRA', up: 'Now we wait', t: 'The lever', go: 'And some milk' },
      { word: 'LATTE', up: 'Nearly there', t: 'Macchiato', go: 'See it in colour' },
      { up: 'Which one is yours?', go: 'Another one' },
    ],
    finish: { rosso: 'Rosso', verde: 'Verde', crema: 'Crema' }, pick: (n) => `Colour: ${n}`,
  },
  fr: {
    other: 'EN', otherName: 'Switch to English', title: 'Caffè Gufo, la machine à levier de ceux qui ne dorment pas de toute façon', flat: 'La machine de cette page est dessinée en 3D, et WebGL est coupé dans ce navigateur.', desc: 'La Notte, une machine à expresso à levier montée à la main, un hibou sur le couvercle. Tu fais défiler, elle te fait un café : dix-huit grammes, une bonne poussée, neuf bars, un cœur dans la mousse.',
    home: 'Caffè Gufo, retour au début', nav: ['La Notte', 'À la main', 'Dans la tasse', 'Les couleurs'], tour: 'Laisse couler', stop: 'On s’arrête', sound: ['Mettre le son', 'Couper le son'], scroll: 'Défile, ça coule', swipe: 'Glisse, ça coule', prev: 'Étape précédente', next: 'Étape suivante', step: (a, b) => `Étape ${a} sur ${b}`,
    s: [
      { up: 'Tirée à la main', t: 'La Notte', go: 'Fais-m’en un' },
      { big: ['18', 'g'], up: 'Un double, alors', t: 'La dose', go: 'Bien aplatir' },
      { word: 'PESO', up: 'Le poignet droit', t: 'Le tassage', go: 'Tourner, bloquer' },
      { big: ['9', 'bar'], up: 'L’œil sur l’aiguille', t: 'La pression', go: 'Baisser le levier' },
      { word: 'TIRA', up: 'Maintenant, on attend', t: 'Le levier', go: 'Et un peu de lait' },
      { word: 'LATTE', up: 'On y est presque', t: 'Macchiato', go: 'La voir en couleur' },
      { up: 'Et la tienne ?', go: 'Encore un' },
    ],
    finish: { rosso: 'Rosso', verde: 'Verde', crema: 'Crema' }, pick: (n) => `Couleur : ${n}`,
  },
};
```

## 5. The light: a photo studio in one small picture

This is the part that decides whether the machine looks like a photograph or like a game. Chrome has no colour of its own; it shows the room. So the room is a studio: a large soft box on the left, a strip on the right, two thin strips behind for the edges, a ceiling, a small window with two panes, and **black cards** that draw the dark lines in the metal. It is written as a formula and developed once into a 1,024 × 3,072 picture: six layers from sharp to very soft, the last one is the light on dull things. Every material looks itself up there; roughness picks the layer.

On top of that: metal and enamel really see the boiler and the base plate (`see()` traces a cylinder and a rectangle), contact shadows are multiplied in with a coloured bounce, one key light casts one soft shadow (variance shadow map, blurred twice), and the tone curve is neutral, so red stays red. Chrome keeps 42 % of what it sees of the machine, otherwise it drowns in red.

**`js/studio.js`**

```js
// The photo studio: big soft lamps, black cards, a grey cove. Drawn once into a strip of six pictures (sharp to very soft); every material looks itself up in there.
import * as THREE from 'three';

// az / el: where the lamp stands (0 = where you are, 90 = on the right), w / h: half size, i: strength, roll: tilt, e: soft edge
export const LAMPS = [
  { az: -60, el: 10, w: .40, h: 1.35, i: .98, e: .10 },             // the large soft box on the left
  { az: 58, el: 14, w: .17, h: 1.25, i: 1.25, e: .03 },               // a strip on the right
  { az: -113, el: 8, w: .09, h: 1.6, i: 1.5, e: .02 },               // two thin strips behind, for the edges
  { az: 116, el: 8, w: .07, h: 1.6, i: 1.3, e: .02 },
  { az: -8, el: 74, w: .95, h: .50, i: .86, e: .22 },                // the ceiling
  { az: 31, el: 43, w: .135, h: .20, i: 3.2, e: .006, roll: 6 },     // a window, four panes
  { az: 47, el: 41, w: .135, h: .20, i: 3.2, e: .006, roll: 6 },
  { az: -24, el: 38, w: .30, h: .10, i: 1.6, e: .02, roll: -14 },
  { az: 180, el: 54, w: .95, h: .26, i: .55, e: .20 },            // a veil behind, for everything that lies flat
];
export const CARDS = [                                                // black cards: they draw the dark lines in the chrome
  { az: -21, el: 4, w: .10, h: .85, i: .90, e: .03, roll: 9 },
  { az: 27, el: -2, w: .16, h: .55, i: .92, e: .04, roll: -12 },
  { az: 82, el: 6, w: .24, h: 1.1, i: .88, e: .05 },
  { az: -92, el: 0, w: .13, h: 1.1, i: .85, e: .04 },
  { az: 4, el: 52, w: .55, h: .055, i: .75, e: .03, roll: 5 },
  { az: 150, el: 2, w: .28, h: .9, i: .70, e: .08 },
  { az: -150, el: 4, w: .30, h: .9, i: .72, e: .08 },
];
const D = Math.PI / 180, f = (x) => { const s = x.toFixed(5); return s.includes('.') ? s : s + '.'; }, v3 = (a) => `vec3(${a.map(f)})`;
function frame({ az, el, roll = 0 }) {
  const a = az * D, e = el * D, c = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; let x = [Math.cos(a), 0, -Math.sin(a)], y = [c[1] * x[2] - c[2] * x[1], c[2] * x[0] - c[0] * x[2], c[0] * x[1] - c[1] * x[0]];
  const s = Math.sin(roll * D), k = Math.cos(roll * D), X = x.map((v, i) => v * k + y[i] * s), Y = y.map((v, i) => v * k - x[i] * s); return [c, X, Y];
}
const pane = (q) => { const [c, x, y] = frame(q); return `pane(d,${v3(c)},${v3(x)},${v3(y)},vec2(${f(q.w)},${f(q.h)}),${f(q.e)},r)`; };
const STUDIO = () => `
float pane(vec3 d,vec3 c,vec3 x,vec3 y,vec2 h,float e,float r){ float z=dot(d,c); if(z<.03)return 0.; vec2 p=abs(vec2(dot(d,x),dot(d,y)))/z,s=vec2(e+r*.22+r*r*.55),m=1.-smoothstep(h-s,h+s,p),k=min(vec2(1.),h/(h*.35+s*.75)); return m.x*m.y*min(1.,k.x)*min(1.,k.y)*smoothstep(.03,.25,z); }
vec3 studio(vec3 d,float r){
  float h=d.y,k=.012+r*.55; float bk=smoothstep(.15+r*.5,-.85-r*.3,d.z); vec3 wall=mix(vec3(.80,.795,.79)*(1.-.50*bk),vec3(.15,.15,.16),smoothstep(-.05-k,.80+k,h)),low=mix(vec3(.035),vec3(.44,.435,.43),smoothstep(-.02,-.92,h)),c=mix(low,wall,smoothstep(-k-.02,k-.02,h));
  ${CARDS.map((q) => `c*=1.-${f(q.i)}*${pane(q)};`).join('\n  ')}
  ${LAMPS.map((q) => `c+=${f(q.i)}*${pane(q)};`).join('\n  ')}
  return c; }
vec3 bath(vec3 n){ vec3 c=mix(vec3(.54,.53,.52),vec3(.60,.60,.61),n.y*.5+.5);
  ${LAMPS.map((q) => { const [c] = frame(q), w = Math.min(1.1, 4 * q.w * q.h / (1 + q.w * q.w + q.h * q.h)) * q.i; return `c+=${f(w * .27)}*max(0.,(dot(n,${v3(c)})+.30)/1.30);`; }).join('\n  ')}
  return c; }`;

const W = 1024, H = 512, N = 6;
export function develop(r) {                                          // draws the strip
  const t = new THREE.WebGLRenderTarget(W, H * N, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false, generateMipmaps: false });
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;out vec4 o;${STUDIO()}
void main(){ vec2 p=gl_FragCoord.xy/vec2(${W}.,${H}.); float i=floor(p.y),a=(p.x-.5)*6.2831853,e=fract(p.y)*3.14159265; vec3 d=vec3(sin(a)*sin(e),cos(e),cos(a)*sin(e)); o=vec4(i>4.5?bath(d):studio(d,i*.2),1.); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), c = new THREE.Camera(); q.frustumCulled = false; s.add(q); r.setRenderTarget(t); r.render(s, c); r.setRenderTarget(null); m.dispose(); q.geometry.dispose(); return t.texture;
}

// what every material shares
export const U = {
  uEnv: { value: null }, uEye: { value: new THREE.Vector3(0, 0, 8.6) }, uBg: { value: new THREE.Color(.9, .8, .6) }, uFloor: { value: new THREE.Color(.8, .6, .5) }, uTint: { value: .22 }, uEnamel: { value: new THREE.Color(.58, .006, .012) }, uEnamel2: { value: new THREE.Color(.58, .006, .012) }, uFront: { value: -1 },
  uInv: { value: new THREE.Matrix4() }, uOwn: { value: 1 }, uTime: { value: 0 }, uWood: { value: null }, uAO: { value: null }, uLight: { value: 1 }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uShK: { value: .44 },
};
const VERT = `precision highp float;
in vec3 position,normal; in vec2 uv; 
#ifdef AO
in vec2 uv1;
#endif
#ifdef MANY
in vec4 m0,m1,m2; in vec4 tone; out vec4 vTone;
#endif
uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uFix; centroid out vec3 vP,vN,vO,vM; centroid out vec2 vU,vA;
void main(){ vec4 p=uFix*vec4(position,1.); vec3 n=normal; vO=p.xyz; vM=n; vU=uv;
#ifdef AO
vA=uv1;
#endif
#ifdef MANY
mat4 I=transpose(mat4(m0,m1,m2,vec4(0.,0.,0.,1.))); p=I*p; n=mat3(I)*n; vTone=tone;
#endif
vec4 w=modelMatrix*p; vP=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const LIGHT = `
uniform sampler2D uEnv,uWood,uMap,uAO; uniform vec3 uEye,uBg,uFloor,uEnamel,uEnamel2,uCol; uniform float uTint,uOwn,uTime,uRough,uLight,uFront;
vec3 coat(float y){ return mix(uEnamel2,uEnamel,smoothstep(uFront-.025,uFront+.025,y)); } uniform mat4 uInv; uniform mat3 uTurn;
vec3 strip(vec3 d,float i){ vec2 u=vec2(atan(d.x,d.z)*.15915494+.5,clamp(acos(clamp(d.y,-1.,1.))*.31830989,.0012,.9988)); return textureLod(uEnv,vec2(u.x,(u.y+i)/${N}.),0.).rgb; }
vec3 env(vec3 d,float r){ float k=clamp(r,0.,.8)*5.,a=min(floor(k),3.); vec3 c=mix(strip(d,a),strip(d,a+1.),k-a); float back=smoothstep(.25,-.65,d.z)*smoothstep(.95,.35,d.y),dn=smoothstep(.02,-.6,d.y); vec3 low=min(c,vec3(.8)); c=mix(c,(c-low)+uBg*(.30+.85*dot(low,vec3(.333))),uTint*back); c=mix(c,uFloor*(.18+1.35*dot(low,vec3(.333)))+(c-low),uTint*.75*dn); return c; }
vec3 bath(vec3 n){ return strip(n,5.)*mix(vec3(1.),uFloor/max(.02,max(uFloor.r,max(uFloor.g,uFloor.b))),.22*smoothstep(.2,-1.,n.y)); }
// what a shiny part of the machine sees of the machine itself: the boiler and the plate it stands on
vec3 see(vec3 P,vec3 D,float r){
  vec3 c=env(D,r);
#ifdef INDIAL
  return mix(vec3(.74,.68,.55),c,smoothstep(-.04,.10,dot(D,uTurn*vec3(INDIAL))));
#endif
  if(uOwn<.01)return c; vec3 p=(uInv*vec4(P,1.)).xyz,d=mat3(uInv)*D; float best=1e5;
  float a=dot(d.xz,d.xz),b=dot(p.xz,d.xz),q=dot(p.xz,p.xz)-.49,h=b*b-a*q; vec3 k=c; float m=0.;
  if(d.y<-.01){ float t=(.276-p.y)/d.y; if(t>.0){ vec2 g=p.xz+d.xz*t; vec2 e=abs(g-vec2(0.,.5))-vec2(1.12,1.44); float s=.02+r*t*.8,in_=1.-smoothstep(-s,s,max(e.x,e.y)),y; vec2 w=abs(g-vec2(0.,1.43))-vec2(1.01,.45); float tr=1.-smoothstep(-s,s,max(w.x,w.y)),sl=smoothstep(.36,.5,abs(fract(g.x*9.524+.5)-.5))*(1.-smoothstep(.0,.25,s*3.)); float sh=.42+.58*smoothstep(.72,1.25,length(g)); vec3 f=mix(coat(.27)*1.02+.05,vec3(.50)*(1.-SLOTS*sl*step(abs(g.x),.91)*step(abs(g.y-1.44),.30)),tr)*sh; if(in_>.0){ k=f; m=in_; best=t; } } }
  if(h>0.&&b<0.&&q>1e-3){ float t=(-b-sqrt(h))/a,y=p.y+d.y*t,s=.01+r*t*.7,w=smoothstep(.53-s,.56+s,y)*(1.-smoothstep(2.43-s,2.46+s,y)); if(t>0.&&t<best&&w>0.){ vec3 n=vec3((p.x+d.x*t)/.7,0.,(p.z+d.z*t)/.7),nw=normalize(transpose(mat3(uInv))*n); float fr=.05+.95*pow(1.-clamp(-dot(D,nw),0.,1.),5.); k=mix(k,coat(y)*bath(nw)+fr*env(reflect(D,nw),.3),w); m=max(m,w); } }
  return mix(c,k,m*uOwn*OWN); }
#ifdef SHADOW
uniform sampler2D uSh; uniform mat4 uShM; uniform float uShK;
float shade(vec3 P,vec3 N){ vec3 q=(uShM*vec4(P+N*.012,1.)).xyz; if(any(greaterThan(abs(q),vec3(.995))))return 1.; vec2 m=texture(uSh,q.xy*.5+.5).rg; float d=q.z-m.x-.0022; if(d<=0.)return 1.; float v=max(m.y-m.x*m.x,.000012); return 1.-uShK*(1.-smoothstep(.18,1.,v/(v+d*d))); }
#else
#define shade(a,b) 1.
#endif
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec2 u=i.xy+i.z*vec2(37.,17.); float a=mix(mix(hash(u),hash(u+vec2(1,0)),f.x),mix(hash(u+vec2(0,1)),hash(u+vec2(1,1)),f.x),f.y); u+=vec2(37.,17.); float b=mix(mix(hash(u),hash(u+vec2(1,0)),f.x),mix(hash(u+vec2(0,1)),hash(u+vec2(1,1)),f.x),f.y); return mix(a,b,f.z); }
vec3 tone(vec3 c){ c*=uLight; float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); const float s=.76; if(p>s){ float d=1.-s,n=1.-d*d/(p+d-s); c*=n/p; float g=1.-1./(.15*(p-n)+1.); c=mix(c,vec3(n),g); } return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); }
vec2 brdf(float nv,float r){ vec4 a=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float k=min(a.x*a.x,exp2(-9.28*nv))*a.x+a.y; return vec2(-1.04,1.04)*k+a.zw; }
float socc(float nv,float ao,float r){ return clamp(pow(nv+ao,exp2(-16.*r-1.))-1.+ao,0.,1.); }
`;
const FRAG = `precision highp float;
#ifdef METAL
#define SLOTS .75
#define OWN .42
#else
#define SLOTS .0
#define OWN 1.
#endif
centroid in vec3 vP,vN,vO,vM; centroid in vec2 vU,vA; out vec4 o;
#ifdef MANY
in vec4 vTone;
#endif
${LIGHT}
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vP); if(!gl_FrontFacing)N=-N; float ao=1.;
#ifdef AO
  ao=texture(uAO,vA).r;
#endif
  vec3 q=vO*KW; float wv=WAVE; if(wv>0.){ N=normalize(N+wv*(vec3(noise(q),noise(q+17.3),noise(q+41.7))-.5)); }
  vec3 dn=fwidth(N); float r=min(1.,sqrt(uRough*uRough+min(.06,dot(dn,dn)*.35))),nv=clamp(dot(N,V),.001,1.); vec3 R=reflect(-V,N),c=vec3(0.),base=uCol; float a=1.;
#ifdef MAP
  vec4 tx=texture(uMap,vU); 
  #ifdef DECAL
  a=tx.a; base=tx.a>0.?tx.rgb/tx.a:tx.rgb;
  #else
  base=tx.rgb;
  #endif
#endif
#ifdef BUMP
  { const vec3 lw=vec3(.3,.6,.1); vec2 a_=dFdx(vU),b_=dFdy(vU); float h=dot(base,lw); vec2 dh=vec2(dot(texture(uMap,vU+a_).rgb,lw)-h,dot(texture(uMap,vU+b_).rgb,lw)-h)*BUMP; vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,N),r2=cross(N,sx); float dt=dot(sx,r1); N=normalize(abs(dt)*N-sign(dt)*(dh.x*r1+dh.y*r2)); nv=clamp(dot(N,V),.001,1.); R=reflect(-V,N); }
#endif
#ifdef ENAMEL
  base=coat(vO.y);
#endif
  //#base
#ifdef WOOD
  vec3 wd=texture(uWood,vU*WOOD).rgb; base*=wd;
#endif
#ifdef METAL
  vec3 L=vec3(0.);
  #if defined(TURNED) || defined(LINED)
    #ifdef TURNED
    vec3 rad=normalize(vec3(vO.x,0.,vO.z)+1e-5); float ln=length(vO.xz);
    #else
    vec3 rad=vec3(0.,0.,1.); float ln=vO.z;
    #endif
    vec3 T=normalize(uTurn*rad); float g=(hash(vec2(floor(ln*420.),3.))-.5)*.5+(hash(vec2(floor(ln*150.),7.))-.5)*.5; g*=1.-smoothstep(.15,.9,fwidth(ln*420.)*.5);
    for(int i=-3;i<=3;i++){ float t=float(i); vec3 n=normalize(N+T*(t*.085+g*.10)); L+=see(vP,reflect(-V,n),r)*(1.-abs(t)*.20); } L/=4.6;
  #else
    L=see(vP,R,r);
  #endif
  L=L*.86+vec3(.072,.072,.076);
  vec2 B=brdf(nv,r); float so=socc(nv,ao,r),sh=shade(vP,N); so*=.45+.55*sh; c=L*(base*B.x+B.y)*mix(so,1.,.06)*mix(vec3(1.),base,(1.-so)*.35);
#else
  vec3 E=bath(N); vec3 ab=max(vec3(ao),((ao*(2.0404*base-.3324)+(-4.7951*base+.6417))*ao+(2.7552*base+.6903))*ao); c=base*E*ab*DIFF;
  float fr=F0+(1.-F0)*pow(1.-nv,5.),so=socc(nv,ao,r),sh=shade(vP,N); c*=sh; so*=.55+.45*sh;
  #ifdef ENAMEL
  float flat_=smoothstep(.55,.95,N.y); c*=1.-.50*flat_; c+=(see(vP,R,.06)*.95+see(vP,R,.42)*1.25+vec3(.22,.215,.21)*flat_)*fr*so;      // what lies flat shows less paint and more of the room
  #else
  c+=see(vP,R,r)*fr*so*SPEC*1.6;
  #endif
#endif
#ifdef EXTRA
  EXTRA
#endif
  o=vec4(tone(c)*a,a);
}`;
let n = 0;
export const FLAGS = { shadow: true };
export function material(p = {}) {
  const def = {}; if (FLAGS.shadow && !p.transparent && !p.noShade) def.SHADOW = ''; for (const k of ['METAL', 'MAP', 'DECAL', 'AO', 'TURNED', 'LINED', 'ENAMEL', 'MANY']) if (p[k]) def[k] = ''; if (p.INDIAL) def.INDIAL = p.INDIAL.map(f).join(); if (p.WOOD) def.WOOD = `vec2(${f(p.WOOD[0])},${f(p.WOOD[1])})`;
  if (p.BUMP) def.BUMP = f(p.BUMP); def.WAVE = f(p.wave || 0); def.KW = f(p.waves || 5); def.F0 = f(p.f0 ?? .04); def.DIFF = f(p.diff ?? 1); def.SPEC = f(p.spec ?? 1);
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, defines: def, vertexShader: VERT, fragmentShader: FRAG.replace('//#base', p.base ? `{ ${p.base} }` : '').replace('EXTRA\n#endif', (p.extra || '') + '\n#endif').replace('void main(){', `${p.head || ''}\nvoid main(){`), uniforms: { ...U, uFix: { value: new THREE.Matrix4() }, uCol: { value: new THREE.Color(1, 1, 1) }, uRough: { value: p.rough ?? .3 }, uMap: { value: p.map || null }, uTurn: { value: new THREE.Matrix3() }, ...(p.uniforms || {}) }, transparent: !!p.transparent, depthWrite: p.depthWrite ?? true, side: p.side ?? THREE.FrontSide, premultipliedAlpha: true, blending: p.transparent ? THREE.CustomBlending : THREE.NoBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  if (p.extra) m.defines.EXTRA = ''; if (p.col) m.uniforms.uCol.value.setRGB(...p.col); if (p.colU) m.uniforms.uCol = p.colU; if (p.offset) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; } m.name = p.name || `m${n++}`; return m;
}

// the key light, high on the left: one soft shadow for the whole set (depth and its square, blurred twice, read once)
const BOX = 'in vec3 position;out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
export class Key {
  constructor(size = 768, dir = [-.50, .78, .48]) {
    const o = { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }; this.a = new THREE.WebGLRenderTarget(size, size, { ...o, depthBuffer: true }); this.b = new THREE.WebGLRenderTarget(size, size, { ...o, depthBuffer: false }); U.uSh.value = this.a.texture; this.dir = new THREE.Vector3(...dir).normalize(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 12);
    this.m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uFix;out float d;void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*uFix*vec4(position,1.);d=gl_Position.z;}', fragmentShader: 'precision highp float;in float d;out vec4 o;void main(){float s=dFdx(d),t=dFdy(d);o=vec4(d,d*d+min(.0004,.25*(s*s+t*t)),0.,1.);}', uniforms: { uFix: { value: new THREE.Matrix4() } }, side: THREE.DoubleSide });
    this.w = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: BOX, fragmentShader: 'precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 s;void main(){vec2 c=texture(t,u).rg*.1963;c+=(texture(t,u+s*1.4118).rg+texture(t,u-s*1.4118).rg)*.2969;c+=(texture(t,u+s*3.2941).rg+texture(t,u-s*3.2941).rg)*.0945;c+=(texture(t,u+s*5.1765).rg+texture(t,u-s*5.1765).rg)*.0104;o=vec4(c,0.,1.);}', uniforms: { t: { value: null }, s: { value: new THREE.Vector2() } } }); this.q = new THREE.Scene(); this.q.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.w)); this.q.children[0].frustumCulled = false; this.p = new THREE.Camera(); this.s = size; this.far = new THREE.Color(1, 1, 1);
  }
  draw(r, scene, at, half) {                                          // at: middle of what casts a shadow, half: how far it reaches
    const c = this.cam; c.left = c.bottom = -half; c.right = c.top = half; c.near = .1; c.far = half * 4; c.position.copy(at).addScaledVector(this.dir, half * 2); c.lookAt(at); c.updateMatrixWorld(); c.updateProjectionMatrix(); U.uShM.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const off = []; scene.traverse((e) => { if (e.isMesh && e.visible && (e.material.transparent || e.userData.noShadow)) { e.visible = false; off.push(e); } }); scene.overrideMaterial = this.m; const old = r.getClearAlpha(); r.setClearColor(this.far, 1); r.setRenderTarget(this.a); r.clear(); r.render(scene, c); scene.overrideMaterial = null; for (const e of off) e.visible = true;
    for (let i = 0; i < 2; i++) { this.w.uniforms.t.value = this.a.texture; this.w.uniforms.s.value.set((1 + i * .6) / this.s, 0); r.setRenderTarget(this.b); r.render(this.q, this.p); this.w.uniforms.t.value = this.b.texture; this.w.uniforms.s.value.set(0, (1 + i * .6) / this.s); r.setRenderTarget(this.a); r.render(this.q, this.p); } r.setRenderTarget(null); r.setClearColor(0, old);
  }
}
```

## 6. What is printed on it

**`js/print.js`**

```js
// Everything that is printed on the machine, drawn here with the page's own fonts: change the name in copy.js and the dial, the badges, the plate and the cup follow.
import * as THREE from 'three';
const TAU = Math.PI * 2, tex = (c, s = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
const sheet = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function fit(g, s, font, size, max, sp = 0) { g.font = font(size); g.letterSpacing = sp * size + 'px'; const w = g.measureText(s).width; if (w > max) { size *= max / w; g.font = font(size); g.letterSpacing = sp * size + 'px'; } return size; }
const SLAB = (s) => `${s}px "Gufo Slab"`, SANS = (s) => `600 ${s}px "Gufo Sans"`, WIDE = (s) => `800 ${s}px "Gufo Wide"`;
export const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 - TAU / 4, b = a + TAU / 8; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(b) * r * .26, y + Math.sin(b) * r * .26); } g.closePath(); g.fill(); };
// the pressure dial, 0 to 12 bar over 270 degrees
export const DIAL = { from: -.75 * Math.PI, span: 1.5 * Math.PI, max: 12 };
export function dial(name, town) {
  const S = 1536, [c, g] = sheet(S), R = S / 2, at = (v) => DIAL.from + DIAL.span * v / DIAL.max - Math.PI / 2; g.fillStyle = '#efe6cf'; g.fillRect(0, 0, S, S); g.translate(R, R);
  const e = g.createRadialGradient(0, 0, R * .55, 0, 0, R); e.addColorStop(0, 'rgba(120,90,50,0)'); e.addColorStop(1, 'rgba(120,90,50,.20)'); g.fillStyle = e; g.fillRect(-R, -R, S, S);
  for (let i = 0; i <= 60; i++) { const v = i / 5, big = i % 5 === 0, a = at(v), red = v >= 8 && v <= 10; g.strokeStyle = red ? '#d23b2c' : '#1d1916'; g.lineWidth = big ? S * .0068 : S * .0034; const r0 = R * .90, r1 = R * (big ? .80 : .845); g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); }
  g.strokeStyle = '#d23b2c'; g.lineWidth = S * .008; g.beginPath(); g.arc(0, 0, R * .925, at(8), at(10)); g.stroke();
  g.fillStyle = '#1d1916'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = SANS(S * .050); for (let v = 0; v <= 12; v++) { const a = at(v); g.fillText(String(v), Math.cos(a) * R * .69, Math.sin(a) * R * .69 + S * .003); }
  g.font = SANS(S * .030); g.fillText('bar', 0, -R * .30); g.fillStyle = '#cf2f22'; const s = fit(g, name, SLAB, S * .078, S * .25); g.fillText(name, 0, R * .375); g.letterSpacing = '0px';
  g.fillStyle = '#5b5046'; g.font = SANS(S * .0205); g.letterSpacing = S * .0062 + 'px'; g.fillText(town, S * .003, R * .512); g.letterSpacing = '0px'; g.strokeStyle = 'rgba(90,78,66,.55)'; g.lineWidth = S * .0016; g.beginPath(); g.arc(0, R * .02, R * .655, Math.PI * .5 - .44, Math.PI * .5 - .05); g.stroke(); g.beginPath(); g.arc(0, R * .02, R * .655, Math.PI * .5 + .05, Math.PI * .5 + .44); g.stroke(); g.fillStyle = '#c8892f'; star(g, 0, R * .675, S * .018);
  return tex(c);
}
// the round black badges on both sides
export function badge(name, town) { const S = 1024, [c, g] = sheet(S), R = S / 2; g.fillStyle = '#14110f'; g.fillRect(0, 0, S, S); g.translate(R, R); g.strokeStyle = '#d9b56a'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, R * .90, 0, TAU); g.stroke(); g.fillStyle = '#f3e7cb'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, name, SLAB, S * .245, S * .68); g.fillText(name, 0, -R * .02); g.letterSpacing = '0px'; g.fillStyle = '#d9b56a'; g.font = SANS(S * .052); g.letterSpacing = S * .018 + 'px'; g.fillText(town, S * .009, R * .36); g.letterSpacing = '0px'; star(g, 0, -R * .44, S * .045); star(g, 0, R * .60, S * .026); return tex(c); }
// the curved plate on the group
export function plate(name) { const W = 1024, H = 241, [c, g] = sheet(W, H); g.fillStyle = '#14110f'; g.fillRect(0, 0, W, H); g.fillStyle = '#f3e7cb'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, name, SLAB, H * .66, W * .62, .04); g.fillText(name, W / 2, H * .53); return tex(c); }
// the cap of the tamper: two cups seen from above and a bean, which makes an owl
export function owl(g, r, a, b) { const w = (x) => { g.fillStyle = a; g.beginPath(); g.arc(x, 0, r * .47, 0, TAU); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(x, 0, r * .34, 0, TAU); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(x + (x > 0 ? -1 : 1) * r * .09, r * .04, r * .17, 0, TAU); g.fill(); }; w(-r * .46); w(r * .46); g.fillStyle = a; g.save(); g.translate(0, r * .43); g.beginPath(); g.ellipse(0, 0, r * .15, r * .25, 0, 0, TAU); g.fill(); g.strokeStyle = b; g.lineWidth = r * .045; g.beginPath(); g.moveTo(r * .01, -r * .25); g.bezierCurveTo(r * .08, -r * .08, -r * .08, r * .08, -r * .01, r * .25); g.stroke(); g.restore(); g.fillStyle = a; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * .22, -r * .44); g.quadraticCurveTo(s * r * .62, -r * .50, s * r * .98, -r * .78); g.quadraticCurveTo(s * r * .99, -r * .42, s * r * .86, -r * .22); g.quadraticCurveTo(s * r * .62, -r * .50, s * r * .22, -r * .44); g.fill(); } }
export function cap() { const S = 512, [c, g] = sheet(S); g.fillStyle = '#14110f'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2 + S * .02); owl(g, S * .29, '#f3e7cb', '#14110f'); return tex(c); }
// the print on the cup
export function cup(name, word) { const W = 1536, H = 768, [c, g] = sheet(W, H); g.clearRect(0, 0, W, H); g.fillStyle = '#c52a1d'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; fit(g, name, SLAB, H * .50, W * .70, .01); g.fillText(name, W / 2, H * .60); g.letterSpacing = H * .055 + 'px'; g.font = SANS(H * .135); g.fillText(word, W / 2 + H * .027, H * .89); return tex(c); }
```

## 7. Putting the machine together

Everything that works in front of the boiler (group, lever, holder, cup) is enlarged by 1.2. The lever is real: pin, links and rod follow from the angle. The filter holder and the cup leave the machine, so they live in the scene and are put back into their seats by matrices.

**`js/set.js`**

```js
// Puts the machine together: one object per moving group, one material per matter.
import * as THREE from 'three';
import { glb } from './glb.js';
import { material, U } from './studio.js';
import { dial, badge, plate, cap, cup, DIAL } from './print.js';
import { COPY } from './copy.js';

// F: everything that works in front of the boiler (group, lever, filter holder, cup) is drawn in its own size and enlarged by this much
const F = 1.2; export const AT = { F, group: 1.5, pivot: [0, 2.0076, .99], pin: .50 * F, link: .15 * F, rim: 1.465, tray: .318, tall: 1.045, handle: 66 * Math.PI / 180, dial: -47 * Math.PI / 180, dialY: 2.345, dialS: 1.08, owl: 3.053 };
const load = (u) => new Promise((ok, no) => new THREE.TextureLoader().load(u, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, 0, no));
export async function set(base = 'assets/', file = 'gufo.glb') {
  const [G, wood, ao] = await Promise.all([glb(base + file), load(base + 'wood.webp'), load(base + 'ao.webp')]); U.uWood.value = wood; ao.colorSpace = THREE.NoColorSpace; ao.flipY = false; ao.wrapS = ao.wrapT = THREE.ClampToEdgeWrapping; ao.needsUpdate = true; U.uAO.value = ao; const N = COPY.name, T = COPY.town, turn = [];
  const print = { dial: dial(N, T), badge: badge(N, T), plate: plate(N), cap: cap(), cup: cup(N, 'CAFFÈ') }, A = !!Object.values(G.macchina)[0].attributes.uv1;
  const dir = [Math.sin(AT.dial), 0, Math.cos(AT.dial)], mk = {
    smalto: () => material({ ENAMEL: 1, colU: U.uEnamel, rough: .1, f0: .05, AO: A }),
    cromo: () => material({ METAL: 1, col: [.87, .875, .89], rough: .10, wave: .024, waves: 3.6, AO: A }),
    cromoq: () => material({ METAL: 1, INDIAL: dir, col: [.87, .875, .89], rough: .09, wave: .02, waves: 4.2, AO: A }), ottoneq: () => material({ METAL: 1, INDIAL: dir, col: [.98, .66, .22], rough: .13, AO: A }), acciaioq: () => material({ METAL: 1, INDIAL: dir, col: [.50, .50, .52], rough: .25, AO: A }),
    satincromo: () => material({ METAL: 1, col: [.80, .80, .82], rough: .20, AO: A }),
    acciaio: () => material({ METAL: 1, col: [.66, .66, .68], rough: .22, AO: A }),
    acciaiolucido: () => material({ METAL: 1, col: [.84, .845, .86], rough: .07, wave: .03, AO: A, side: THREE.DoubleSide }),
    satin: () => material({ METAL: 1, LINED: 1, col: [.78, .785, .805], rough: .24, AO: A }),
    tornito: () => material({ METAL: 1, TURNED: 1, col: [.80, .805, .82], rough: .2, AO: A }),
    tornito2: () => material({ METAL: 1, TURNED: 1, col: [.92, .66, .30], rough: .2, AO: A }),
    ottone: () => material({ METAL: 1, col: [.98, .66, .22], rough: .13, wave: .02, AO: A }),
    civetta: () => material({ METAL: 1, col: [.98, .66, .22], rough: .17, wave: .014, waves: 9, base: 'ao=vU.x; base*=mix(vec3(.34,.24,.15),vec3(1.),smoothstep(.30,.86,ao));' }),      // the owl: old brass, darker where a cloth does not reach
    pupilla: () => material({ col: [.010, .008, .007], rough: .08, f0: .06 }),
    gomma: () => material({ col: [.014, .0135, .013], rough: .42, spec: .7, AO: A }),
    bachelite: () => material({ col: [.012, .0115, .011], rough: .24, AO: A }),
    noce: () => material({ WOOD: [1, 1], rough: .13, f0: .05, AO: A }),
    noce2: () => material({ WOOD: [1, 1], col: [.42, .36, .36], rough: .30, AO: A }),
    rosso: () => material({ col: [.60, .012, .014], rough: .22, AO: A }),
    porcellana: () => material({ col: [.81, .795, .765], rough: .11, f0: .05, AO: A }),
    filetto: () => material({ col: [.60, .018, .016], rough: .10, f0: .05, offset: 1 }),
    latte: () => material({ noShade: 1, col: [.93, .89, .81], rough: .2, uniforms: { uUp: { value: new THREE.Vector3(0, 1, 0) } }, head: 'uniform vec3 uUp;', base: 'vec3 w_=(inverse(modelMatrix)*vec4(vP,1.)).xyz; float y_=w_.y/.60,an=abs(atan(w_.z,-w_.x)),rb=mix(mix(.246,.206,smoothstep(.15,.72,y_)),.198,smoothstep(.70,.95,y_)),sp=pow(clamp((y_-.60)/.40,0.,1.1),1.7),rr_=rb+sp*(.145*exp(-pow(an/.33,2.))-.014*exp(-pow((an-.62)/.34,2.)))-.009; if(length(w_.xz)>rr_||w_.y<.02||w_.y>.60+sp*.052*exp(-pow(an/.33,2.)))discard; ao=mix(.72,1.,smoothstep(0.,.05,rr_-length(w_.xz)));' }),
    spia: () => material({ col: [1.1, .36, .03], rough: .1, f0: .06 }),
    chicco: () => material({ col: [.085, .026, .014], rough: .24, f0: .05 }),
    vetro: () => material({ col: [0, 0, 0], rough: .04, f0: .07, transparent: true, depthWrite: false, extra: 'a=clamp(fr*1.1+.10,0.,1.); c=c+vec3(.10,.13,.16)*.35;' }),
    acqua: () => material({ col: [.20, .30, .38], rough: .05, f0: .08 }),
    quadrante: () => material({ MAP: 1, map: print.dial, rough: .4, spec: .6, AO: A }), targa: () => material({ MAP: 1, map: print.badge, rough: .22, AO: A }), targhetta: () => material({ MAP: 1, map: print.plate, rough: .22, AO: A }), tappo: () => material({ MAP: 1, map: print.cap, rough: .22, AO: A }),
    vetroq: () => material({ col: [0, 0, 0], rough: .03, f0: .05, transparent: true, depthWrite: false, extra: 'a=clamp(max(c.r,max(c.g,c.b))*.85,0.,1.); c/=max(a,.02);' }),
    stampa: () => material({ MAP: 1, DECAL: 1, map: print.cup, rough: .10, f0: .05, transparent: true, depthWrite: false, offset: 1 }),
  };
  const mats = {}, out = { mats, print, parts: {}, geo: G }, O = {};
  for (const g in G) { O[g] = new THREE.Group(); O[g].name = g; for (const k in G[g]) { const m = mk[k] ? mk[k]() : mk.acciaio(); m.name = k; (mats[k] ||= []).push(m); const e = new THREE.Mesh(G[g][k], m); e.name = k; e.frustumCulled = false; if (m.transparent) e.renderOrder = k[0] === 'v' ? 5 : 3; m.uniforms.uFix.value.copy(G[g][k].userData.m); O[g].add(e); turn.push([e, m.uniforms.uTurn.value]); } }
  out.o = O;
  const M = (out.machine = new THREE.Group()), P = (out.porta = new THREE.Group()), C = (out.cup = new THREE.Group()), J = (out.jug = new THREE.Group()), K = (out.tamp = new THREE.Group());
  M.add(O.macchina, O.leva, O.biella, O.pistone, O.gufo); O.gufo.position.y = AT.owl; out.owl = O.gufo; O.leva.position.set(...AT.pivot); for (const o of [O.leva, O.biella, O.pistone]) o.scale.setScalar(F); const big = new THREE.Vector3(F, F, F); P.add(O.portafiltro); C.add(O.tazza); J.add(O.bricco); K.add(O.pressino);
  // milk in the jug: one level sheet, cut by the wall wherever the jug leans (tilt in radians towards the spout, full = how much is left)
  const sheet = O.bricco.children.find((e) => e.name === 'latte'); sheet.geometry = new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2); sheet.material.uniforms.uFix.value.identity(); sheet.material.fragmentShader = sheet.material.fragmentShader.replace('inverse(modelMatrix)', 'uJug'); sheet.material.uniforms.uJug = { value: new THREE.Matrix4() }; sheet.material.fragmentShader = sheet.material.fragmentShader.replace('uniform vec3 uUp;', 'uniform mat4 uJug;'); sheet.material.side = THREE.DoubleSide;
  out.milk = (tilt, full) => { const ux = Math.sin(tilt), uy = Math.cos(tilt), h = Math.min(.6 * full * uy, -.335 * ux + .660 * uy); sheet.rotation.z = -tilt; sheet.position.set(ux * h, uy * h, 0); J.updateMatrixWorld(true); sheet.material.uniforms.uJug.value.copy(J.matrixWorld).invert(); };
  // the needle lies on the dial: same axis as the gauge
  const nd = (out.needle = new THREE.Group()), hold = new THREE.Group(); hold.rotation.set(0, AT.dial, 0); hold.position.y = AT.dialY; const lay = new THREE.Group(); lay.rotation.x = Math.PI / 2; lay.position.z = .842; lay.scale.setScalar(AT.dialS); nd.add(O.ago); lay.add(nd); hold.add(lay); M.add(hold);
  out.bar = (v) => { nd.rotation.y = -(DIAL.from + DIAL.span * v / DIAL.max); };
  // lever: a = angle above the horizon; the link and the rod follow
  out.lever = (a) => { O.leva.rotation.x = -a; const z = AT.pivot[2] + Math.cos(a) * AT.pin, y = AT.pivot[1] + Math.sin(a) * AT.pin, dz = AT.group - z, t = Math.asin(Math.max(-1, Math.min(1, dz / AT.link))); O.biella.position.set(0, y, z); O.biella.rotation.x = -t; O.pistone.position.set(0, y - Math.cos(t) * AT.link, AT.group); };
  out.lever(54 * Math.PI / 180); out.bar(0);
  // seats: the filter holder locks in with a quarter turn, the cup stands on its grid
  const s0 = new THREE.Matrix4(), s1 = new THREE.Matrix4(); P.userData.seat = (k) => s0.makeTranslation(0, AT.rim - .19 * (1 - Math.min(1, k * 2)), AT.group).multiply(s1.makeRotationY(AT.handle - 1.0 * (1 - Math.max(0, k * 2 - 1)))).scale(big); C.userData.seat = new THREE.Matrix4().makeTranslation(0, AT.tray, AT.group).multiply(new THREE.Matrix4().makeRotationY(-.21)).scale(new THREE.Vector3(F, F * AT.tall, F));
  // a soft dark pool under the cup, lying on the grid
  out.shade = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.32).rotateX(-Math.PI / 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uK: { value: 1 } }, vertexShader: 'in vec3 position;uniform mat4 modelViewMatrix,projectionMatrix;out vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision highp float;in vec2 u;uniform float uK;out vec4 o;void main(){float d=length(u-vec2(.025,.02))/1.2,a=.78*smoothstep(.235,.135,d)+.34*smoothstep(.50,.12,d);o=vec4(0.,0.,0.,clamp(a,0.,.9)*uK);}' })); out.shade.position.set(0, AT.tray + .0006, AT.group); out.shade.renderOrder = 1; M.add(out.shade);
  // and the large one that the machine leaves on the floor
  out.ground = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.2).rotateX(-Math.PI / 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, uniforms: { uK: { value: 1 }, uInk: { value: new THREE.Color(.10, .03, .02) } }, vertexShader: 'in vec3 position;uniform mat4 modelViewMatrix,projectionMatrix;out vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision highp float;in vec2 u;uniform float uK;uniform vec3 uInk;out vec4 o;float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}void main(){float d=box(u,vec2(1.16,1.48),.18),e=box(u-vec2(.30,.10),vec2(1.10,1.40),.5),a=.52*exp(-max(d,0.)*20.)+.20*pow(clamp(1.-max(e,0.)/.95,0.,1.),2.);a=min(a,.62)*uK;o=vec4(uInk*a,a);}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); out.ground.position.set(0, .002, .5); out.ground.renderOrder = -1; M.add(out.ground);
  // who leaves the machine gets its own idea of what it reflects
  const own = (g) => { const l = []; g.traverse((e) => { if (e.isMesh) { e.material.uniforms.uOwn = { value: 1 }; l.push(e.material); } }); return l; }; out.solo = own(P); out.cupMats = own(C); own(J).concat(own(K)).forEach((m) => { m.uniforms.uOwn.value = 0; });
  out.update = () => { for (const [e, m] of turn) m.setFromMatrix4(e.matrixWorld); M.updateWorldMatrix(true, false); U.uInv.value.copy(M.matrixWorld).invert(); };
  return out;
}
```

## 8. Where everything is

One line per key: X, position, turn, tilt, roll. The curve through them never overshoots. The lens is long (about 11° high): write the poses for a normal lens and multiply all distances by `LENS`; sizes stay, the perspective gets calm. That is half of the product-photo look.

**`js/path.js`**

```js
// Where everything is, for every moment of the scroll. X = 0..7, whole numbers are the seven pictures (7 = 0 again).
// One line = X, x, y, z, yaw, pitch, roll. The curve through the lines never overshoots and has no kinks.
const D = Math.PI / 180;
export function curve(keys) {
  const n = keys.length, m = keys[0].length, T = keys.map(() => new Float64Array(m)), dl = (i, j) => (keys[i + 1][j] - keys[i][j]) / (keys[i + 1][0] - keys[i][0]);
  for (let j = 1; j < m; j++) for (let i = 0; i < n; i++) { if (i === 0 || i === n - 1) { T[i][j] = 0; continue; } const a = dl(i - 1, j), b = dl(i, j); if (a * b <= 0) { T[i][j] = 0; continue; } const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; T[i][j] = (w1 + w2) / (w1 / a + w2 / b); }
  const out = new Float64Array(m - 1);
  return (x) => { let i = 0; while (i < n - 2 && x > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], t = Math.max(0, Math.min(1, (x - a[0]) / h)), t2 = t * t, t3 = t2 * t; for (let j = 1; j < m; j++) out[j - 1] = a[j] * (2 * t3 - 3 * t2 + 1) + b[j] * (3 * t2 - 2 * t3) + h * (T[i][j] * (t3 - 2 * t2 + t) + T[i + 1][j] * (t3 - t2)); return out; };
}
// the machine turns round the middle of its boiler (0, 1.25, .35)
export const MIDDLE = [0, 1.25, .35];
export const WIDE = {
  machine: [
    [0, .237, -.355, .842, 26, 17, 0], [.22, .42, -.45, 1.1, 68, 24, 0], [.46, 2.5, -.55, 1.7, 128, 34, -6], [.68, 5.0, 2.2, .9, 165, 50, -14], [1, 7.5, 6.2, -2, 190, 60, -14],
    [2.28, -6.4, 5.2, .2, -70, 34, 8], [2.52, -3.15, 2.45, 2.4, -24, 20, 5], [2.72, -.70, -.30, 4.9, 22, 8, 2], [3, .751, -1.13, 6.47, 53, 2, 0],
    [3.30, .62, -.80, 4.7, 64, 7, 0], [3.58, .36, -.35, 3.0, 62, 15, 0], [4, .174, .604, 6.164, 6.2, 11.3, 0],
    [4.28, 1.0, 1.35, 5.0, 12, 24, 2], [4.56, 3.3, 2.5, 3.5, 34, 50, 10], [4.8, 5.8, 4.0, 2, 50, 62, 14], [5, 7.5, 6, 0, 130, 82, 10],
    [5.16, 2.9, 4.5, 2.0, 120, 84, 0], [5.34, -2.3, 1.55, 3.1, 78, 80, 0], [5.50, -1.55, -1.30, 3.0, 20, 66, 0], [5.68, 1.15, -1.05, 1.8, -22, 40, 0], [5.84, .92, -.30, .95, -34, 24, 0], [6, .51, -.29, .62, -32, 13, 0],
    [6.35, .48, -.31, .62, -30, 13, 0], [6.7, .34, -.33, .72, -2, 15, 0], [7, .237, -.355, .842, 26, 17, 0],
  ],
  porta: [[0, .35, .2, 2.2, 52, 30, 0], [.34, -.25, .55, 2.6, -60, 36, 0], [.55, -.35, .25, 3.6, -14, 46, 0], [.78, .07, -.20, 5.1, 54, 53, 0], [1, .249, -.121, 5.62, 86, 48, 0], [1.30, .29, -.15, 5.66, 78, 45, 0], [1.62, .33, -.20, 5.77, 69, 39, 0], [2, .365, -.251, 5.85, 65, 35, 0], [2.30, .55, -.42, 5.7, 62, 27, 0], [2.56, 1.0, -.95, 5.3, 58, 16, 0], [2.8, 1.5, -1.5, 4.8, 54, 10, 0], [3, 1.9, -1.9, 4.2, 54, 8, 0]],
  cup: [[4, 0, 0, 0, 0, 10, 0], [4.30, .30, -.10, 6.25, 22, 24, 0], [4.56, .21, -.02, 6.5, 20, 48, 0], [4.80, .215, -.01, 6.62, 6, 78, 0], [5, .2267, -.010, 6.868, 0, 90, 0], [5.16, .21, .0, 6.5, 24, 86, 0], [5.34, .12, -.06, 5.4, 110, 72, 0], [5.55, .18, .22, 3.8, 172, 44, 0], [5.75, .5, 0, 2.4, 200, 28, 0], [6, .5, -.2, 1.4, 200, 16, 0]],
  cam: { fov: 35.6, z: 8.6 },
};
// telephones: everything in the middle, the handle points down instead of sideways
export const TALL = {
  machine: [
    [0, .03, .44, -.85, 32, 24, 0], [.22, .18, .25, .1, 72, 29, 0], [.46, 1.5, -.2, 1.7, 128, 36, -6], [.68, 3.4, 2.6, .9, 165, 50, -14], [1, 5.5, 6.2, -2, 190, 60, -14],
    [2.28, -4.2, 5.2, .2, -70, 34, 8], [2.52, -2.0, 2.55, 2.2, -28, 22, 5], [2.72, -.45, -1.0, 4.3, 22, 9, 2], [3, .56, -2.07, 5.35, 52, 3, 0],
    [3.30, .30, -1.0, 4.0, 62, 9, 0], [3.58, -.35, .25, 1.9, 60, 22, 0], [4, -.03, .98, 5.45, 4, 10, 0],
    [4.28, .5, 1.75, 4.2, 12, 26, 2], [4.56, 1.9, 3.1, 3.0, 34, 52, 10], [4.8, 3.6, 4.6, 2, 50, 62, 14], [5, 5, 6.5, 0, 130, 82, 10],
    [5.16, 1.6, 5.2, 2.0, 120, 84, 0], [5.34, -1.3, 2.1, 2.8, 78, 82, 0], [5.50, -.9, -.90, 2.6, 24, 72, 0], [5.68, .55, -.6, 1.2, -18, 48, 0], [5.84, .42, .12, .1, -30, 33, 0], [6, .03, .42, -.85, -27, 21, 0],
    [6.35, .05, .40, -.85, -30, 20, 0], [6.7, .04, .42, -.85, 2, 23, 0], [7, .03, .44, -.85, 32, 24, 0],
  ],
  porta: [[0, .2, .5, 2.2, 52, 30, 0], [.34, -.15, .75, 2.6, -60, 36, 0], [.55, -.1, .55, 3.4, -30, 48, 0], [.78, -.05, .30, 4.4, 10, 56, 0], [1, -.06, .34, 4.95, 30, 57, 0], [1.30, -.06, .32, 5.1, 26, 54, 0], [1.62, -.10, .26, 5.25, 30, 44, 0], [2, -.14, .18, 5.35, 33, 35, 0], [2.30, .15, -.1, 5.3, 40, 27, 0], [2.56, .7, -.8, 5.0, 52, 16, 0], [2.8, 1.1, -1.5, 4.6, 54, 10, 0], [3, 1.5, -1.9, 4.2, 54, 8, 0]],
  cup: [[4, 0, .2, 0, 0, 10, 0], [4.30, .05, .12, 5.8, 22, 24, 0], [4.56, .0, .14, 6.0, 20, 48, 0], [4.80, -.02, .14, 6.1, 6, 78, 0], [5, -.045, .125, 6.24, 0, 90, 0], [5.16, -.02, .14, 6.0, 24, 86, 0], [5.34, -.05, .2, 5.0, 110, 74, 0], [5.55, .05, .5, 3.4, 172, 50, 0], [5.75, .2, .3, 2.0, 200, 36, 0], [6, .2, .1, 1.0, 200, 25, 0]],
  cam: { fov: 52, z: 8.6 },
};
export const LENS = 3.3;
export class Path {
  constructor(t) { const L = LENS, F = 1.2, a = t.machine.map((k) => [k[0], k[1], k[2], k[3] * L, ...k.slice(4)]), b = (q) => q.map((k) => [k[0], k[1] * F, k[2] * F, 8.6 * L - L * F * (8.6 - k[3]), ...k.slice(4)]); this.t = { ...t, cam: { fov: 2 * Math.atan(Math.tan(t.cam.fov / 2 * D) / L) / D, z: 8.6 * L } }; this.m = curve(a); this.p = curve(b(t.porta)); this.c = curve(b(t.cup)); }
  // a pose as position + rotation: tilt towards you first, then turn
  static put(o, v, tilt = 0, turn = 0) { o.position.set(v[0], v[1], v[2]); o.rotation.set(v[4] * D + tilt, 0, v[5] * D, 'XYZ'); return v[3] * D + turn; }
}
```

## 9. Coffee and milk

**`js/liquids.js`**

```js
// Ground coffee, the two threads of espresso, the crema and the milk that pushes it aside.
import * as THREE from 'three';
import { material } from './studio.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function rings(nr, ns) {                                              // a round sheet, radius 1
  const g = new THREE.BufferGeometry(), v = [0, 0, 0], ix = []; for (let i = 1; i <= nr; i++) for (let j = 0; j < ns; j++) { const a = j / ns * Math.PI * 2, r = i / nr; v.push(Math.sin(a) * r, 0, Math.cos(a) * r); }
  for (let j = 0; j < ns; j++) ix.push(0, 1 + j, 1 + (j + 1) % ns); for (let i = 1; i < nr; i++) for (let j = 0; j < ns; j++) { const a = 1 + (i - 1) * ns + j, b = 1 + (i - 1) * ns + (j + 1) % ns; ix.push(a, a + ns, b + ns, a, b + ns, b); }
  const n = new Float32Array(v.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; const u = new Float32Array(v.length / 3 * 2); for (let i = 0; i < v.length / 3; i++) { u[i * 2] = .5 + v[i * 3] * .5; u[i * 2 + 1] = .5 - v[i * 3 + 2] * .5; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
// ---- the dose: level 0..1 in the basket, then pressed flat
const ND = 72, RD = .2675;
export class Dose {
  constructor(map) {
    this.g = rings(22, ND); this.u = { uPress: { value: 0 }, uNear: { value: 1 } };
    this.m = material({ MAP: 1, map, BUMP: .020, rough: .62, f0: .035, spec: .55, uniforms: this.u, head: 'uniform float uPress,uNear;', base: 'base*=vec3(1.95,1.38,1.55); base=mix(base,mix(base,vec3(.060,.020,.013),.62),uPress); float e=length(vO.xz); ao=mix(1.,.42,smoothstep(.72,1.02,e))*mix(1.,uNear,smoothstep(1.15,.7,e));' });
    this.mesh = new THREE.Mesh(this.g, this.m); this.mesh.scale.set(RD, 1, RD); this.mesh.frustumCulled = false; this.k = ''; this.set(0, 0);
  }
  set(level, press) {
    const k = level.toFixed(4) + press.toFixed(4); this.u.uPress.value = press; if (k === this.k) return; this.k = k;
    const p = this.g.attributes.position, n = this.g.attributes.normal, top = -.178 + .150 * level - .052 * press, hump = .050 * S(.05, .9, level) * (1 - press) * (.35 + .65 * level);
    for (let i = 0; i < p.count; i++) { const q = i ? (Math.floor((i - 1) / ND) + 1) / 22 : 0, a = ((i - 1) % ND) / ND * Math.PI * 2, c = Math.sqrt(1 - Math.min(1, q * q)), j = Math.sin(i * 12.9898) * 43758.5453, rough = (j - Math.floor(j) - .5) * .0045 * (1 - press) * (q < .99 ? 1 : 0), s = 3 * q * c * hump; p.setY(i, top + c * c * c * hump + rough); n.setXYZ(i, s * Math.sin(a), 1, s * Math.cos(a)); }
    p.needsUpdate = n.needsUpdate = true; this.top = top + hump;
  }
}
// ---- what is in the cup. level 0..1; crema 0..1; milk 0..1 (size of the white), heart 0..1 (the last stroke)
const INNER = [[.068, .05], [.073, .10], [.092, .162], [.134, .214], [.196, .250], [.272, .273], [.350, .285], [.392, .290]];   // height, radius inside the cup
export const inside = (y) => { let i = 0; while (i < INNER.length - 2 && INNER[i + 1][0] < y) i++; const [a, b] = [INNER[i], INNER[i + 1]], t = clamp((y - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * Math.sqrt(t) * .35 + (b[1] - a[1]) * t * .65; };
export class Drink {
  constructor(map) {
    this.u = { uCrema: { value: 0 }, uMilk: { value: 0 }, uHeart: { value: 0 }, uSpin: { value: 0 }, uHit: { value: new THREE.Vector4(0, 0, 0, 0) }, uR: { value: .29 }, uGrain: { value: 0 } };
    this.m = material({ MAP: 1, map, rough: .16, f0: .04, spec: .62, uniforms: this.u, head: `uniform float uCrema,uMilk,uHeart,uSpin,uR,uGrain; uniform vec4 uHit;
float rho(vec2 p){ float x=abs(p.x)*1.02; return length(vec2(x,(p.y+.055*uHeart)*mix(1.,1.06,uHeart)-uHeart*.60*sqrt(x+.0008)+uHeart*.12)); }`, base: `
  vec2 p=vec2(vM.x,0.); p=vec2(vU.x-.5,vU.y-.5)*2.; float e=length(p); vec2 wob=vec2(noise(vec3(p*5.,1.)),noise(vec3(p*5.,7.)))-.5; vec2 c=vec2(.0,.02); vec2 q=p-c; float s=.60*sqrt(uMilk), ro=rho(q+wob*.035*(1.-uHeart*.55));
  float k=sqrt(clamp(1.-s*s/max(ro*ro,1e-4),0.,1.)); k=mix(k,1.,smoothstep(.60,1.,e)); vec2 w=c+q*max(k,.10); float cs=cos(uSpin),sn=sin(uSpin); w=mat2(cs,-sn,sn,cs)*w; vec3 cr=textureLod(uMap,.5+w*.487,1.2*(1.-k)).rgb; float g=dot(cr,vec3(.3,.6,.1)); cr=mix(vec3(g)*vec3(1.45,.80,.34),cr,.88)*vec3(1.16,1.0,.86); { float sp=smoothstep(.74,.88,noise(vec3(p*96.,11.)))*smoothstep(.45,.96,e); cr=mix(cr,vec3(1.,.72,.34),sp*.55); }
  vec3 dark=vec3(.050,.017,.006); float edge=noise(vec3(p*3.2,3.))*.55+noise(vec3(p*8.,5.))*.25+.2*(1.-e); cr=mix(dark,cr,smoothstep(edge-.12,edge+.20,uCrema*1.25)); cr*=mix(1.,.60,smoothstep(.90,1.,e));
  float aa=max(fwidth(ro),.004); float mk=(1.-smoothstep(s-aa,s+aa,ro))*step(.0005,uMilk); float side=smoothstep(.34,.10,q.y)*smoothstep(-.60,-.42,q.y)*uHeart*smoothstep(.05,.16,abs(q.x)); float wv=.012*sin(q.y*23.+abs(q.x)*9.)+.010*(noise(vec3(q*9.,2.))-.5); float l1=1.-smoothstep(.006,.015,abs(ro-s-.075+wv)),l2=1.-smoothstep(.004,.012,abs(ro-s-.135+wv*1.3)); mk=max(mk,max(l1*.95,l2*.85)*side);
  float tail=uHeart*smoothstep(.030,.0,abs(q.x))*smoothstep(-.86,-.60,q.y)*smoothstep(-.48,-.60,q.y); mk=max(mk,tail*.8);
  float foam=noise(vec3(p*62.,4.))*.6+noise(vec3(p*120.,9.))*.4; vec3 wht=vec3(.90,.80,.63)*(.93+.10*foam); wht=mix(wht,vec3(.80,.56,.32),.16*smoothstep(s-.10,s,ro)*(1.-side)); base=mix(cr,wht,mk);
  ao=mix(1.,.55,smoothstep(.86,1.,e)); { vec2 d=p-uHit.xy; float h=length(d); float a_=uHit.z*exp(-h*7.)*sin(h*46.-uTime*19.); vec2 dn2=d/max(h,.02)*a_*.35; d=p-vec2(uHit.w,uHit.y); h=length(d); dn2+=d/max(h,.02)*uHit.z*step(.001,abs(uHit.w-uHit.x))*exp(-h*7.)*sin(h*46.-uTime*19.+1.7)*.35; N=normalize(N+mat3(uTilt)*vec3(dn2.x,0.,-dn2.y)); N=normalize(N+mat3(uTilt)*vec3(wob.x,0.,wob.y)*.03); nv=clamp(dot(N,V),.001,1.); R=reflect(-V,N); }` });
    this.m.uniforms.uTilt = { value: new THREE.Matrix4() }; this.m.fragmentShader = this.m.fragmentShader.replace('uniform vec4 uHit;', 'uniform vec4 uHit; uniform mat4 uTilt;');
    this.mesh = new THREE.Mesh(rings(6, 72), this.m); this.mesh.frustumCulled = false; this.level(0);
  }
  level(v) { const y = .070 + .282 * v; this.y = y; const R = inside(y) + .004; this.mesh.position.y = y; this.mesh.scale.set(R, 1, R); this.mesh.visible = v > .004; this.u.uR.value = R; }
  update() { this.m.uniforms.uTilt.value.extractRotation(this.mesh.matrixWorld); }
}
// ---- a thread that falls: top and bottom move, the skin runs downwards
export class Thread {
  constructor(kind) {
    const milk = kind === 'milk'; this.w = milk ? .02 : .035; this.u = { uAge: { value: 0 }, uTop: { value: 0 }, uLen: { value: 1 } };
    this.m = material({ col: milk ? [.93, .88, .78] : [1, 1, 1], rough: milk ? .22 : .34, f0: .04, spec: milk ? 1 : .34, uniforms: this.u, head: 'uniform float uAge,uTop,uLen;', base: milk ? 'ao=.96;' : `float a_=atan(vO.x,vO.z),y_=vO.y*uLen; float n_=noise(vec3(a_*.9+3.,y_*5.+uTime*5.5,2.))*.65+noise(vec3(a_*2.2+9.,y_*8.+uTime*7.,5.))*.35; vec3 d_=vec3(.090,.030,.010),h_=vec3(.34,.130,.034),l_=vec3(.52,.245,.082); base=mix(mix(d_,h_,smoothstep(.0,.30,uAge)),l_,smoothstep(.30,1.,uAge)*.8); base*=.74+.52*n_;` });
    const n = 26, m = 14, v = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2; v.push(Math.sin(a), 1 - i / n, Math.cos(a)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; ix.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); }
    this.n = n; this.k = m; const g = (this.g = new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(v.length), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.setIndex(ix); this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  // at(t) -> [x,y,z] along the fall, r(t) -> radius
  shape(at, r, t) {
    const p = this.g.attributes.position, q = this.g.attributes.normal, { n, k } = this, P = []; for (let i = 0; i <= n; i++) P.push(at(i / n)); let L = 0;
    for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; L += l / 2; let ux = 1 - dx * dx, uy = -dx * dy, uz = -dx * dz; const h = Math.hypot(ux, uy, uz) || 1; ux /= h; uy /= h; uz /= h; const wx = dy * uz - dz * uy, wy = dz * ux - dx * uz, wz = dx * uy - dy * ux, R = r(i / n) * (1 + this.w * Math.sin(i * .62 - t * 15)); for (let j = 0; j <= k; j++) { const e = j / k * Math.PI * 2, c = Math.cos(e), s = Math.sin(e), o = i * (k + 1) + j, nx = ux * c + wx * s, ny = uy * c + wy * s, nz = uz * c + wz * s; p.setXYZ(o, P[i][0] + nx * R, P[i][1] + ny * R, P[i][2] + nz * R); q.setXYZ(o, nx, ny, nz); } }
    this.u.uLen.value = 1; p.needsUpdate = q.needsUpdate = true;
  }
}
```

**`js/beans.js`**

```js
// Coffee beans. They turn round the machine, get called up, and rain into the basket.
import * as THREE from 'three';
import { material } from './studio.js';
import { LENS } from './path.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export class Beans {
  constructor(geo, n = 62) {
    this.n = n; const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, geo.attributes[k]); this.m = [0, 1, 2].map((i) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('m' + i, a); return a; });
    const t = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('tone', t); g.instanceCount = n;
    this.b = Array.from({ length: n }, (_, i) => { const a = rnd() * TAU, r = Math.sqrt(rnd()) * .185; t.setXYZW(i, .72 + rnd() * .75, rnd(), rnd(), rnd());
      return { i, th: i * 2.39996 + rnd() * .6, r: 1.72 + rnd() * .95, y: (rnd() - .5) * 3.3, w: .15 + rnd() * .09, bob: rnd() * TAU, size: .185 + rnd() * .075, ax: new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), sp: .5 + rnd() * 1.1, ph: rnd() * TAU, lx: Math.sin(a) * r, lz: Math.cos(a) * r, at: .62 + 2.55 * ((i * .618) % 1) + rnd() * .1, dx: (rnd() - .5) * .7, dz: rnd() * .5, stray: i % 3 === 2, sx: (rnd() - .5) * 4.6, sz: rnd() * 1.5 - .6 }; });
    this.mat = material({ MANY: 1, rough: .33, f0: .045, spec: .8, name: 'chicco', base: 'vec3 k1=vec3(.185,.050,.026),k2=vec3(.072,.021,.012); base=mix(k2,k1,clamp(vTone.x-.5,0.,1.))*vTone.x; base=mix(base,vec3(.20,.085,.042),smoothstep(.25,.95,vU.x)*.55); ao=1.-.62*smoothstep(.15,.8,vU.x); base*=.86+.28*noise(vO*26.+vTone.y*30.);' }); this.mat.uniforms.uFix.value.copy(geo.userData.m);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.q = new THREE.Quaternion(); this.M = new THREE.Matrix4(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.nrm = new THREE.Vector3(); this.e = this.M.elements;
  }
  // near: how much they circle (0..1), up: how far they are called away, small: size, centre: middle of the dance; rain: seconds since the basket arrived (or -1); basket: its matrix, top: height of the coffee
  update(t, o) {
    const { near, up, small, centre, rain, basket, top, fade, tall, burst = 1, hit, dt = 0 } = o; let vis = 0; const nb = o.count;
    if (basket) this.nrm.set(0, 1, 0).transformDirection(basket);
    for (const b of this.b) {
      const { p, q, s } = this; let k = 0, spin = b.ph + t * b.sp;
      if (rain >= 0) {
        const d = b.at - rain, big = .27 * (b.size / .22) * (tall ? .9 : 1);
        if (b.stray) { const h = d - .55; p.set(b.sx, h < 0 ? 2.6 + 2.3 * h - 2.61 * h * h : 9, (4.2 + b.sz) * LENS); k = p.y > -3.2 && p.y < 3.4 ? .8 * big : 0; spin += rain * 3; }
        else { this.v.set(b.lx, top + .03, b.lz).applyMatrix4(basket); const f = Math.max(0, d), h = (1.5 * f + 4.3 * f * f) * 1.2; this.w.set(b.dx * .35 * f, 1, .22 + b.dz * .3).normalize(); p.copy(this.v).addScaledVector(this.w, h); if (d <= 0 && d + dt > 0 && hit) hit(.5 + rnd() * .5); if (d < 0) { const a = -d, hop = a < .24 ? .085 * Math.sin(a / .24 * Math.PI) : a < .38 ? .025 * Math.sin((a - .24) / .14 * Math.PI) : 0, sink = S(.42, 1.0, a); p.addScaledVector(this.nrm, hop - sink * .09); k = big * .82 * (1 - S(.62, 1.05, a)); spin = b.ph + Math.min(a, .38) * 5; } else { k = d < 1.15 ? big * .82 : 0; spin = b.ph - f * 6; } }
        k *= fade;
      } else if (b.i < nb && near > 0) {
        const a = b.th + t * b.w, c = Math.cos(a), e = Math.sin(a), R = b.r * (tall ? .62 : 1), y = b.y * (tall ? 1.15 : 1) + Math.sin(t * .6 + b.bob) * .10; p.set(centre[0] + e * R * (tall ? 1 : 1.12), centre[1] + y * .92 - c * R * .30, centre[2] + c * R * .95); const g = S(0, 1, up * 1.9 - (b.i % 9) * .1); p.x += (centre[0] + .2 - p.x) * g * .55 + Math.sin(g * 5 + b.ph) * .3 * g * (1 - g); p.y += g * g * 6.4; p.z += g * .9; k = b.size * small * near * (g > .999 ? 0 : 1); spin += g * 6; if (burst < 1) { const e = clamp(burst * 1.5 - (b.i % 7) * .07), q = 1 - Math.pow(1 - e, 3); p.x = centre[0] + (p.x - centre[0]) * q; p.y = centre[1] + .4 + (p.y - centre[1] - .4) * q + Math.sin(q * Math.PI) * .5; p.z = centre[2] + (p.z - centre[2]) * q; k *= S(0, .35, e); spin += (1 - q) * 9; }
      }
      if (k > .001) vis++; q.setFromAxisAngle(b.ax, spin); s.setScalar(k); this.M.compose(p, q, s); const E = this.e, i = b.i; this.m[0].setXYZW(i, E[0], E[4], E[8], E[12]); this.m[1].setXYZW(i, E[1], E[5], E[9], E[13]); this.m[2].setXYZW(i, E[2], E[6], E[10], E[14]);
    }
    for (const a of this.m) a.needsUpdate = true; this.mesh.visible = vis > 0;
  }
}
```

## 10. The flat pictures

Paper (a soft radial gradient of two colours), faint stripes, a checkered floor in perspective drawn as one path, two circles and a dashed one, and the giant word, stretched to the width of the page whatever its letters are.

**`js/plates.js`**

```js
// The flat part of every picture: paper colour, stripes, tiled floor, circles and the giant word. The 3D sits on top of it.
import { COPY } from './copy.js';
export const PLATES = [
  { bg: ['#f4e8d1', '#eedcbd'], ink: '#8f1813', btn: ['#9c1b14', '#f6ead2'], word: '#ca2b1d', line: 1, tile: '#e9bda8', floor: 1, page: '#efe0c4', ground: '#e6bda4' },
  { bg: ['#9a4434', '#82291c'], ink: '#f4e4c6', btn: ['#f2e2c1', '#7c2519'], word: '#f5c97e', stripes: 1, rings: 1, page: '#8e3526', ground: '#7a281b' },
  { bg: ['#e2b98a', '#dcae79'], ink: '#45170f', btn: ['#45170f', '#f2ddb8'], word: '#d09c73', tile: '#cf946c', floor: 1, rings: 1, page: '#deb381', ground: '#d09a70' },
  { bg: ['#3a6650', '#28503e'], ink: '#f1e6cb', btn: ['#f1e2c0', '#23483a'], word: '#f3b942', rings: .25, page: '#2f5a46', ground: '#264a3a' },
  { bg: ['#8a382b', '#772a1e'], ink: '#f4e4c6', btn: ['#f2e2c1', '#7c2519'], word: '#d5552d', line: .5, stripes: 1.5, tile: '#91402e', floor: .8, page: '#7f3024', ground: '#843526' },
  { bg: ['#f1d3a8', '#ebc593'], ink: '#4a1912', btn: ['#45170f', '#f2ddb8'], word: '#e8b385', rings: 1, page: '#edcb9c', ground: '#e8bd8d' },
  { bg: ['#d3e1c1', '#bccdab'], ink: '#1e3d31', btn: ['#1e3d31', '#e4eed3'], word: '#234337', line: 1, tile: '#a0b393', floor: 1, page: '#c8d8b6', ground: '#a9bb9a', fin: 'verde' },
  { bg: ['#a82a1e', '#8f1a11'], ink: '#f6e3c6', btn: ['#f4debc', '#8e1d13'], word: '#f5dcbd', line: 1, tile: '#b9584a', floor: 1, page: '#9c2217', ground: '#a33a2c', fin: 'crema' },
  { bg: ['#f4e8d1', '#eedcbd'], ink: '#8f1813', btn: ['#9c1b14', '#f6ead2'], word: '#b3261b', line: 1, tile: '#e9bda8', floor: 1, page: '#efe0c4', ground: '#e6bda4', fin: 'rosso' },
];
const ROWS = [693, 746, 821, 925], wd = (y) => .1799 * (y - 193);      // the floor: rows that grow towards you, columns that open
const tiles = (() => { let d = ''; for (let r = 0; r < 3; r++) for (let c = -16; c < 16; c++) { if ((c + r) & 1) continue; const a = ROWS[r], b = ROWS[r + 1], x = (k, y) => (720 + k * wd(y)).toFixed(1); d += `M${x(c, a)} ${a}H${x(c + 1, a)}L${x(c + 1, b)} ${b}H${x(c, b)}z`; } return d; })();
const word = (w) => `<p class="word"><b>${[...w].map((c) => `<span>${c}</span>`).join('')}</b><i>${[...w].map((c) => `<span>${c}</span>`).join('')}</i></p>`, big = ([a, b]) => `<p class="big n${a.length}"><b>${a}</b><i>${b}</i></p>`;
export function plates(root, lang) {
  root.innerHTML = PLATES.map((p, i) => { const s = COPY[lang].s[Math.min(i, 6)];
    return `<div class="plate" style="--a:${p.bg[0]};--b:${p.bg[1]};--w:${p.word};--l:${p.line || 0};--t:${p.tile || 'none'};--f:${p.floor || 0};--k:${p.ink};--r:${p.rings || 0};--s:${p.stripes || 0}">${p.stripes ? '<i class="stripes"></i>' : ''}${p.floor ? `<svg class="floor" viewBox="0 690 1440 210" preserveAspectRatio="xMidYMax meet"><path d="${tiles}"/></svg>` : ''}${p.rings ? '<svg class="rings" viewBox="-50 -50 100 100"><circle r="48.500" pathLength="100"/><circle r="47.400" pathLength="100"/><circle class="dash" r="43.300"/></svg>' : ''}${s.big ? big(s.big) : word(s.word || COPY.name)}</div>`; }).join('');
  return [...root.children].map((el, i) => ({ ...PLATES[i], el, word: el.querySelector('.word,.big'), rings: el.querySelector('.rings') }));
}
// the word fills the width of the page, whatever its letters
export function fit(P, box) { for (const p of P) { const w = p.word; if (!w.classList.contains('word')) continue; const b = w.firstChild; w.style.setProperty('--x', 1); const n = b.offsetWidth; w.style.setProperty('--x', Math.min(box.max, box.w / n).toFixed(4)); } }

// the opening: the letters come up out of the floor one after the other (g = seconds since the page opened)
export function rise(p, g) { const L = p.word.querySelectorAll('b span'), e = (a, b) => { const t = Math.max(0, Math.min(1, (g - a) / (b - a))); return 1 - Math.pow(1 - t, 4); }; L.forEach((s, i) => { const k = e(.12 + i * .085, 1.0 + i * .085); s.style.transform = k > .9995 ? '' : `translateY(${((1 - k) * 112).toFixed(2)}%)`; }); p.word.firstChild.style.clipPath = g > 2 ? '' : 'inset(-9% -2% -4%)'; p.word.lastChild.style.opacity = g > 2 ? '' : (e(.95, 1.6) * (p.line || 0)).toFixed(3); }
```

## 11. Time and hands

`tick(dt)` does everything, `dt` capped at 50 ms. The scroll is a soft spring that never goes faster than about one picture a second, a little quicker when it has several to cross. `paper()` lays the next flat picture over the last one; `act()` is the coffee: grounds, tamper, needle, lever, threads, milk, beans. Before the page opens, every picture is drawn once with its event going on, and the page waits until the graphics card has finished too. `?step` in the address stops the clock: then `ev.seek(4)`, `ev.go(5)` and `ev.skip(1.2)` in the console show any moment.

**`js/main.js`**

```js
// Caffè Gufo: one machine, seven pictures, one espresso. Scroll and it makes itself.
import * as THREE from 'three';
import { develop, U, Key, FLAGS } from './studio.js';
import { set, AT } from './set.js';
import { Dose, Drink, Thread } from './liquids.js';
import { Beans } from './beans.js';
import { PLATES, plates, fit, rise } from './plates.js';
import { Path, WIDE, TALL, MIDDLE } from './path.js';
import { COPY } from './copy.js';
import { sound, play, hum } from './sound.js';
import { pace } from './pace.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], Q = new URLSearchParams(location.search), step = Q.has('step'), body = document.body, root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (r, dt) => 1 - Math.exp(-dt * r), RAD = Math.PI / 180;
let lang = Q.get('lang') || (/^fr/i.test(navigator.language) ? 'fr' : 'en'); if (!COPY[lang] || lang.length !== 2) lang = 'en'; const C = () => COPY[lang], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PACE = [.86, .92, .80, .60, .74, .72, .80];                         // pictures per second, for each of the seven ways
const FIN = { rosso: '#bd141e', verde: '#2b5439', crema: '#efe3c0' }, ORDER = ['rosso', 'verde', 'crema'];
let r, cam, scene, G, key, dose, drink, beans, threads, path, P = [], sec = [], tall = false, vw = 1, vh = 1, fine = 1, clock = 0, X = 0, V = 0, to = 0, at = -1, open = false, grow = 0, fin = 'verde', paint = null, touring = 0, rest = 0, held = null, face = 0, spin = 0, spinV = 0, blind = false;
const ptr = { x: 0, y: 0, sx: 0, sy: 0 }, T = { dose: 9, tamp: 9, dial: 9, pull: 99, pour: 99, fin: 9 }, tilt = new THREE.Group(), turn = new THREE.Group(), pTilt = new THREE.Group(), pTurn = new THREE.Group(), cTilt = new THREE.Group(), cTurn = new THREE.Group();

// ---- words
const ARROW = '<svg viewBox="0 0 34 16" aria-hidden="true"><path d="M1 8h31M25.500 1.500 32 8l-6.500 6.500"/></svg>';
function seal() { const [a, b] = COPY.seal, t = `${a} ✦ ${b} ✦ `; return `<div class="seal" aria-hidden="true"><svg viewBox="-80 -80 160 160"><circle r="79" fill="var(--btn)"/><g fill="none" stroke="var(--on)" stroke-width="1.300"><circle r="74"/><circle r="49.500"/></g><defs><path id="ring" d="M0 57.500A57.500 57.500 0 1 1 .01 57.500"/></defs><g class="turn"><text fill="var(--on)" style="font:800 13.800px 'Gufo Wide';letter-spacing:.04em"><textPath href="#ring" textLength="356">${t}</textPath></text></g><g fill="var(--on)" transform="scale(.66)"><use href="#owl"/></g></svg></div>`; }
function words() {
  const c = C(); root.lang = lang; document.title = c.title; $('meta[name=description]').content = c.desc; $('.logo span').textContent = COPY.brand; $('.logo').setAttribute('aria-label', c.home); $('#lang').textContent = c.other; $('#lang').setAttribute('aria-label', c.otherName); $('#sound').setAttribute('aria-label', c.sound[sound.on ? 1 : 0]);
  $('nav').innerHTML = c.nav.map((t, i) => `<button type="button" data-n="${[0, 1, 3, 6][i]}">${t}</button>`).join(''); $$('nav button').forEach((b) => { b.onclick = () => go(+b.dataset.n); });
  $('main').innerHTML = c.s.map((s, i) => `<section aria-hidden="true"><p class="up">${s.up}</p>${i ? `<h2>${s.t || c.finish[fin]}</h2>` : `<h1>${s.t}</h1>`}<button class="cta" type="button"><span>${s.go}</span>${ARROW}</button></section>`).join('') + seal() + `<div class="colours" role="group" aria-label="${c.s[6].up}">${ORDER.map((k) => `<button type="button" data-k="${k}" style="--c:${{ rosso: '#c11f18', verde: '#6c9d78', crema: '#f3ead2' }[k]}" aria-pressed="${k === fin}" aria-label="${c.pick(c.finish[k])}"></button>`).join('')}</div>`;
  sec = $$('section'); sec.forEach((e, i) => { $('.cta', e).onclick = () => move(1, i); }); $$('.colours button').forEach((b) => { b.onclick = () => { colour(b.dataset.k); T.fin = -1e9; }; });
  P = plates($('#plates'), lang); $('.hint span').textContent = tall ? c.swipe : c.scroll; $('#prev').setAttribute('aria-label', c.prev); $('#next').setAttribute('aria-label', c.next); tourLabel(); at = -1;
}
const tourLabel = () => { $('#tour span').textContent = touring ? C().stop : C().tour; body.classList.toggle('touring', !!touring); };

// ---- going from picture to picture
function go(n) { if (!open) return; let d = n - ((to % 7) + 7) % 7; if (d > 3) d -= 7; if (d < -3) d += 7; stop(); if (d) { play.go(d); to += d; } }       // the short way round: after 7 comes 1 again
function move(d) { if (!open) return; play.go(d); to += d; }
function stop() { if (touring) { touring = 0; tourLabel(); } }
function colour(k, quick) { if (k === fin && paint === null) return; fin = k; T.fin = Math.min(T.fin, 0); const c = new THREE.Color(FIN[k]); if (quick) { U.uEnamel.value.copy(c); U.uEnamel2.value.copy(c); paint = null; } else { if (paint !== null) U.uEnamel.value.copy(U.uEnamel2.value); U.uEnamel2.value.copy(c); paint = 0; play.paint(); } $$('.colours button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k)); const h = $('h2', sec[6]); if (h) h.textContent = C().finish[k]; at = -1; }
function state() {                                                    // what changes once per picture
  const n = ((Math.round(X) % 7) + 7) % 7; if (n === at) return; at = n; const p = n === 6 ? PLATES.find((q) => q.fin === fin) : PLATES[n]; body.dataset.s = n; $('meta[name=theme-color]').content = p.bg[0];
  $$('nav button').forEach((b, i) => b.classList.toggle('on', i === [0, 1, 1, 2, 2, 2, 3][n])); $('.pager b').textContent = `0${n + 1}`; $('.pager p').setAttribute('aria-label', C().step(n + 1, 7)); sec.forEach((e, i) => { e.setAttribute('aria-hidden', i !== n); $('.cta', e).tabIndex = i === n ? 0 : -1; }); $$('.colours button').forEach((b) => { b.tabIndex = n === 6 ? 0 : -1; });
}

// ---- the page behind the machine
const show = (e, o) => { const v = o > .002; if (e.__v !== v) { e.style.visibility = v ? 'visible' : 'hidden'; e.__v = v; } if (v) { const q = o > .998 ? '1' : o.toFixed(3); if (e.__o !== q) { e.style.opacity = q; e.__o = q; } } };
const bgA = new THREE.Color(), bgB = new THREE.Color(), inkA = new THREE.Color(), inkB = new THREE.Color(), inkC = new THREE.Color(), ink = {}; let mixF = null;
function paper(u) {
  const a = Math.floor(X) % 7, b = (a + 1) % 7, f = X - Math.floor(X), w = S(.30, .62, f), idx = (n) => n < 6 ? n : 6 + ['verde', 'crema', 'rosso'].indexOf(fin); if (mixF === null) mixF = { i: idx(6), j: idx(6), t: 1 }; const want = idx(6); if (want !== mixF.j) { mixF = { i: mixF.j, j: want, t: 0 }; }
  const op = new Array(P.length).fill(0), on = (n, v) => { if (n === 6) { op[mixF.i] = Math.max(op[mixF.i], v * (mixF.t < 1 ? 1 : 0)); op[mixF.j] = Math.max(op[mixF.j], v * S(0, 1, mixF.t)); } else op[n] = v; };
  // the lower picture stays whole, the upper one fades over it
  if (b > a) { on(a, w < 1 ? 1 : 0); on(b, w); } else { on(a, 1 - w); on(b, w > 0 ? 1 : 0); }
  P.forEach((p, i) => { const fa = i >= 6 ? 6 : i, o = op[i]; show(p.el, o); if (o <= 0) return; let q = 0, k = 1; if (fa === a) { q = f; k = 1 - S(.04, .36, f); } else if (fa === b) { q = f - 1; k = S(.60, .96, f); } if (fa === a && f === 0) k = 1; const dir = [-1, -1, -1, -1, 1, 1, -1][fa], x = (q >= 0 ? -S(0, .5, q) * 3.6 : S(0, -.5, q) * 5.4 * dir * -1) * u, y = q >= 0 ? -S(0, .5, q) * 4.2 * u : 0; if (p.__k !== k.toFixed(3) + x.toFixed(1)) { p.__k = k.toFixed(3) + x.toFixed(1); p.word.style.opacity = k.toFixed(3); p.word.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; if (p.rings) { const d = q < 0 ? S(-.42, -.06, q) : 1 - S(.1, .5, q); p.rings.style.setProperty('--d', (d * 100).toFixed(1)); p.rings.style.setProperty('--o', d.toFixed(2)); } } });
  const col = (n, k) => (n === 6 ? bgA.set(PLATES[mixF.i][k]).lerp(bgB.set(PLATES[mixF.j][k]), S(0, 1, mixF.t)) : bgA.set(PLATES[n][k])); U.uBg.value.copy(col(a, 'page')); U.uBg.value.lerp(col(b, 'page'), w); U.uFloor.value.copy(col(a, 'ground')); U.uFloor.value.lerp(col(b, 'ground'), w);
  const iw = S(.44, .60, f), tint = (k, g) => { const one = (n) => '#' + (n === 6 ? inkA.set(g(PLATES[mixF.i])).convertLinearToSRGB().lerp(inkB.set(g(PLATES[mixF.j])).convertLinearToSRGB(), S(0, 1, mixF.t)) : inkA.set(g(PLATES[n])).convertLinearToSRGB()).getHexString(THREE.LinearSRGBColorSpace), A = one(a), v = iw <= 0 ? A : '#' + inkC.setStyle(A, THREE.LinearSRGBColorSpace).lerp(inkB.setStyle(one(b), THREE.LinearSRGBColorSpace), iw).getHexString(THREE.LinearSRGBColorSpace); if (ink[k] !== v) { ink[k] = v; body.style.setProperty(k, v); } }; tint('--ink', (p) => p.ink); tint('--btn', (p) => p.btn[0]); tint('--on', (p) => p.btn[1]); tint('--page', (p) => p.page);
  sec.forEach((e, i) => { let k = 0, x = 0, y = 0; if (i === a) { k = 1 - S(.05, .34, f); x = -S(0, .5, f) * 2.8 * u; y = -S(0, .5, f) * 2.2 * u; } if (i === b && f > 0) { k = Math.max(k, S(.66, .97, f)); x = (1 - S(.5, 1, f)) * 4.4 * u; y = (1 - S(.5, 1, f)) * 1.4 * u; } k *= S(.52, .86, grow); show(e, k); if (k > .002) { const q = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; if (e.__t !== q) { e.style.transform = q; e.__t = q; } } });
  const s0 = a === 0 ? 1 - S(.04, .3, f) : b === 0 ? S(.7, 1, f) : 0, s6 = a === 6 ? 1 - S(.04, .3, f) : b === 6 ? S(.72, 1, f) : 0, sl = $('.seal'), co = $('.colours'); show(sl, s0 * S(.62, .95, grow)); show(co, s6);
}

// ---- the window
const unit = () => tall ? Math.min(vw * .0235, vh * .012) : Math.min(vw / 100, vh / 62.5);
function size(force) {
  const w = root.clientWidth, h = window.innerHeight; if (!force && w === vw && h === vh) return; vw = w; vh = h; const t = vw / vh < .86, sw = t !== tall || !path; tall = t; body.classList.toggle('tall', tall); if (sw) { path = new Path(tall ? TALL : WIDE); face = -path.p(2)[3] * RAD; } const c = C(); $('.hint span').textContent = tall ? c.swipe : c.scroll;
  const dpr = Q.get('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, 2, Math.sqrt((tall ? 1.9e6 : 4.2e6) / (vw * vh))) * fine; r.setPixelRatio(dpr); r.setSize(vw, vh, false); const k = path.t.cam, as = vw / vh; cam.position.set(0, 0, k.z); U.uEye.value.copy(cam.position); const want = tall ? .46 : 1.6; cam.fov = 2 * Math.atan(Math.tan(k.fov / 2 * RAD) * Math.max(1, want / as)) / RAD; cam.aspect = as; cam.updateProjectionMatrix();
  fit(P, { w: tall ? vw * .845 : Math.min(vw * .928 - unit() * 3.1, unit() * 102), max: 1.28 });
}

// ---- one frame
const mid = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), m0 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
function tick(dt) {
  clock += dt; U.uTime.value = clock; if (open && grow < 1) { grow = Math.min(1, grow + dt / 2.1); rise(P[0], grow < 1 ? grow * 2.1 : 9); }
  // the scroll: a soft spring that never goes faster than a picture a second
  const d = to - X; if (still) { if (Math.abs(d) > .5) { X = to; V = 0; } } else { const L = PACE[((Math.floor(Math.min(X, to) + 1e-4) % 7) + 7) % 7] * (1 + .85 * Math.max(0, Math.abs(d) - 1)), st = .43 / L, om = 2 / st, lim = L * st, dd = clamp(-d, -lim * 1.25, lim * 1.25), goal = X - dd, x = om * dt, ex = 1 / (1 + x + .48 * x * x + .235 * x * x * x), tmp = (V + om * dd) * dt; V = (V - om * tmp) * ex; X = goal + (dd + tmp) * ex; if (Math.abs(to - X) < .0006 && Math.abs(V) < .004) { X = to; V = 0; } }
  if (X >= 7) { X -= 7; to -= 7; } if (X < 0) { if (to < 0) { X += 7; to += 7; } else { X = 0; V = 0; } }
  if (touring && X === to && V === 0) { rest += dt; if (rest > [3.2, 4.2, 3.9, 3.0, 7.0, 4.6, 8.2][((to % 7) + 7) % 7]) { rest = 0; if (to === 6 && touring > 1) { move(1); stop(); } else { touring++; move(1); } } } else rest = 0;
  state(); if (mixF && mixF.t < 1) mixF.t = Math.min(1, mixF.t + dt / .55); paper(unit());
  ptr.sx += (ptr.x - ptr.sx) * near(4, dt); ptr.sy += (ptr.y - ptr.sy) * near(4, dt); const mx = still ? 0 : ptr.sx, my = still ? 0 : ptr.sy; spinV *= Math.exp(-dt * 2.6); if (!held) { spin += spinV * dt; spin *= Math.exp(-dt * .55 * S(.0, .4, Math.abs(X - Math.round(X)) * 2 + .25)); }
  clocks(dt);
  // the machine
  const v = path.m(X), hero = Math.max(1 - S(0, .3, X), S(6.7, 7, X)), last = S(5.8, 6, X) * (1 - S(6, 6.3, X)), close = Math.max(0, 1 - Math.abs(X - 3) * 4, 1 - Math.abs(X - 4) * 4);
  const sway = still ? 0 : Math.sin(clock * .42) * 6 * hero + (Math.sin(T.show * .36) * 11 - 4) * last, free = Math.max(hero, last); turn.rotation.y = Path.put(tilt, v, my * .05 * (1 - close * .6), (sway + mx * mix(4, 2.2, close)) * RAD + spin * free); if (!still) tilt.position.y += Math.sin(clock * .7) * .012 * free; if (grow < 1) { const g = clamp((grow * 2.1 - .18) / 1.75), e = 1 - Math.pow(1 - g, 4); tilt.position.y -= (1 - e) * 5.2; tilt.position.z += (1 - e) * .6; tilt.rotation.x += (1 - e) * .35; turn.rotation.y -= (1 - e) * 2.3; }
  // the owl keeps an eye on you: the head holds still, then turns at once, as far as an owl can
  { const w = (n) => Math.atan2(Math.sin(n), Math.cos(n)), lim = 1.95, want = clamp(w(mx * .95 - turn.rotation.y), -lim, lim); if (Math.abs(want - owl.goal) > .24 || owl.goal === 9) owl.goal = want; owl.at += (owl.goal - owl.at) * near(still ? 30 : 11, dt); G.owl.rotation.set(0, owl.at, 0); }
  const mOn = (X < .97 || (X > 2.3 && X < 4.97) || X > 5.08); tilt.visible = mOn;
  scene.updateMatrixWorld(true); G.update();
  // the filter holder: in the machine, or on its own
  const free0 = S(.04, .40, X) * (1 - S(2.62, 2.96, X)), alone = X > .04 && X < 2.96; if (alone) { const w = path.p(X); pTurn.rotation.y = Path.put(pTilt, w, my * .05, (Math.sin(clock * .5) * 2.2 + mx * 3) * RAD); pTilt.updateMatrixWorld(true); pTurn.matrixWorld.decompose(p1, q1, one); m0.copy(turn.children[0].matrixWorld).multiply(G.porta.userData.seat(1 - S(0, .12, X) + S(2.80, 2.96, X))); m0.decompose(p0, q0, one); p0.lerp(p1, free0); q0.slerp(q1, free0); one.setScalar(AT.F); G.porta.matrix.compose(p0, q0, one); } else G.porta.matrix.copy(turn.children[0].matrixWorld).multiply(G.porta.userData.seat(1)); G.porta.matrixWorldNeedsUpdate = true; G.porta.visible = mOn || alone;
  // the cup: on its grid, or in the light
  const cOut = X > 4.02 && X < 5.96, cw = S(4.06, 4.36, X) * (1 - S(5.62, 5.92, X)); m0.copy(turn.children[0].matrixWorld).multiply(G.cup.userData.seat); if (cOut) { const w = path.c(X); cTurn.rotation.y = Path.put(cTilt, w, my * .04, mx * 2.5 * RAD); cTilt.updateMatrixWorld(true); cTurn.matrixWorld.decompose(p1, q1, one); m0.decompose(p0, q0, one); p0.lerp(p1, cw); q0.slerp(q1, cw); one.set(AT.F, AT.F * AT.tall, AT.F); m0.compose(p0, q0, one); } G.cup.matrix.copy(m0); G.cup.matrixWorldNeedsUpdate = true; G.cup.visible = mOn || cOut; G.shade.material.uniforms.uK.value = 1 - S(.0, .25, cw); G.ground.material.uniforms.uK.value = Math.max(1 - S(0, .22, X), S(5.72, 6, X) * (1 - S(6.9, 7, X)) + S(6.9, 7, X), (1 - S(.10, .55, Math.abs(X - 4))) * .8) * S(.45, 1, grow);
  act(dt, mx, my); scene.updateMatrixWorld(true); G.update(); drink.update();
  U.uOwn.value = mOn ? 1 : 0; for (const m of G.solo) m.uniforms.uOwn.value = alone ? 1 - S(0, .35, free0) : mOn ? 1 : 0; for (const m of G.cupMats) m.uniforms.uOwn.value = mOn ? 1 - S(0, .4, cw) : 0;
  mid.set(0, 1.45, .6); if (mOn) turn.children[0].localToWorld(mid); if (X > .6 && X < 2.3) mid.setFromMatrixPosition(G.porta.matrixWorld); if (X > 4.7 && X < 5.2) mid.setFromMatrixPosition(G.cup.matrixWorld); if (blind) return; key.draw(r, scene, mid, X > .6 && X < 2.3 ? 1.9 : X > 4.7 && X < 5.2 ? 1.35 : 2.9);
  r.render(scene, cam);
}
const fired = {}, owl = { at: -.17, goal: 9 };
// ---- the small clocks: each picture starts its own little event when you arrive from above
function clocks(dt) {
  for (const k in T) T[k] += dt; const up = V > 0 || X === to, fire = (k, a, b) => { if (X > a && X < b) { if (!fired[k] && up) T[k] = 0; fired[k] = true; } else if (X < a - .02 || X > b + .02) fired[k] = false; };
  fire('dose', .60, 1.5); fire('tamp', 1.66, 2.5); fire('dial', 2.72, 3.5); fire('pull', 3.16, 4.4); fire('pour', 4.52, 5.4); if (X > 5.55 && X < 6.5) { if (!fired.show) { fired.show = true; T.show = 0; T.fin = 0; if (fin !== 'verde') colour('verde'); else if (paint === null && U.uEnamel.value.getHex() !== new THREE.Color(FIN.verde).getHex()) { U.uEnamel2.value.set(FIN.verde); paint = 0; } } } else if (X < 5.4 || X > 6.55) { if (fired.show) { fired.show = false; U.uEnamel2.value.set(FIN.rosso); paint = 0; } T.show = 0; }
  if (!still && fired.show && X === to && T.fin > 3.0 && ORDER.indexOf(fin) !== 0) { T.fin = 0; colour(fin === 'verde' ? 'crema' : 'rosso'); }
  if (paint !== null) { paint += dt / .85; U.uFront.value = mix(-.1, 2.65, S(0, 1, paint)); if (paint >= 1) { paint = null; U.uEnamel.value.copy(U.uEnamel2.value); U.uFront.value = -1; } }
}
const past = (k, at, dt) => T[k] >= at && T[k] - dt < at; let lastBar = 1, pressed = false;
const tip = new THREE.Vector3(), tip2 = new THREE.Vector3(), jugAt = new THREE.Vector3();
function act(dt, mx, my) {
  // dose
  const rain = X > .60 && X < 1.62 ? T.dose : -1, full = X < .5 ? 0 : Math.max(clamp((T.dose - .55) / 2.5), S(1.1, 1.5, X)), lvl = X >= 3.2 && X < 7 ? (X < 4.5 ? 1 : 0) : full * (X < .5 ? 0 : 1);
  // tamp: down, press, turn a little, and it stays there until you move on
  const t = T.tamp, tp = X > 1.66 && X < 2.6, press = X >= 2.7 ? 1 : X < 1.6 ? 0 : Math.max(S(.95, 1.35, t), S(2.2, 2.5, X)), k = G.tamp;
  const up = 2.6 * Math.pow(Math.max(0, (X - 2.03) / .34, (1.97 - X) / .31), 1.7), h = Math.max(t < .95 ? mix(1.9, .006, Math.pow(S(.0, .95, t), .8)) : mix(.006, -.046, S(.95, 1.35, t)), up - .046);
  G.dose.set(.10 + .90 * lvl, press); G.dose.u.uNear.value = tp ? .4 + .6 * S(0, .5, h) : 1; G.dose.mesh.visible = X > .3 && X < 3.1;
  k.visible = tp && h < 2.7; if (k.visible) { k.matrix.copy(G.porta.matrix).multiply(m0.makeTranslation(0, -.028 + h, 0)).multiply(m0.makeRotationY(face - .9 + .9 * S(1.2, 2.0, t))); k.matrixWorldNeedsUpdate = true; if (past('tamp', .93, dt)) play.land(); if (past('tamp', 1.02, dt)) play.press(); if (pressed && h > .02) play.lift(); } pressed = k.visible && h < 0;
  // pressure
  const dl = T.dial, bar = X > 2.72 && X < 6.6 ? (X > 4.9 ? 1.1 : 9 * (1 - Math.exp(-dl * 2.1) * (Math.cos(dl * 3.1) + .5 * Math.sin(dl * 3.1))) + Math.sin(clock * 31) * .035 + Math.sin(clock * 47) * .025) : 1.1; G.b += (Math.max(.0, bar) - G.b) * near(X > 2.72 && X < 4.9 ? 14 : 3, dt); G.bar(G.b); if (X > 2.72 && X < 3.5 && Math.floor(G.b) !== lastBar) play.tick(G.b); lastBar = Math.floor(G.b);
  // lever
  const pl = T.pull, on = X > 3.1 && X < 4.9, A = on ? (pl < 1.1 ? mix(54, 12, S(.12, .95, pl)) : mix(12, 50, S(1.8, 8.2, pl))) : 54; G.lv += (A - G.lv) * near(on ? 30 : 4, dt); G.lever(G.lv * RAD); if (on) { if (past('pull', .12, dt)) play.lever(); if (past('pull', .95, dt)) play.stop(); }
  // espresso: two threads, the cup fills
  const go_ = pl - 1.15, cut = Math.max(S(5.75, 6.2, go_), S(4.01, 4.17, X)), run = on && go_ > 0 && cut < 1 ? 1 : 0, lev = X > 6.98 || X < 3.2 ? 0 : X > 4.45 ? 1 : Math.max(clamp((go_ - .28) / 5.6), S(4.06, 4.42, X)), age = clamp(go_ / 5.5); const have = X > 4.5 && X < 6.3 ? 1 : X >= 6.3 ? 1 - S(6.3, 6.6, X) : lev; drink.level(.86 * Math.pow(have, .72) + (X > 4.5 && X < 6.6 ? .14 * S(.5, 2.9, X < 5.2 ? T.pour : 9) * (1 - S(6.3, 6.6, X)) : 0)); drink.u.uCrema.value = X > 4.45 ? 1 : S(.15, 1, have);
  threads.forEach((h, i) => { const s = i ? 1 : -1, y0 = AT.rim - .434 * AT.F, y1 = AT.tray + drink.y * AT.F * AT.tall; h.mesh.visible = run > 0; if (!run) return; const fall = clamp(go_ / .26), a = mix(y0, y1, cut * cut), b = mix(y0, y1, fall * fall), x = s * .117 * AT.F, z = AT.group; h.u.uAge.value = age; h.shape((q) => [x + Math.sin(q * 5 + clock * 3 + i) * .0016 * q, mix(a, b, q), z + Math.cos(q * 4 + clock * 2.3 + i) * .0016 * q], (q) => AT.F * mix(.0235, .0165, Math.pow(q, .6)) * (1 - .25 * age) * (q < .05 ? mix(1.25, 1, q / .05) : 1), clock); });
  const Ri = drink.u.uR.value; drink.u.uHit.value.set(.117 / Ri, 0, run * .8 * S(.3, .6, go_) * (1 - cut), -.117 / Ri);
  // milk
  const po = X > 4.5 && X < 5.3 ? T.pour : 99, grown = X < 4.5 ? 0 : po < 50 ? S(.75, 2.55, po) : 1, hrt = X < 4.5 ? 0 : po < 50 ? S(2.15, 2.95, po) : 1; drink.u.uMilk.value = grown * .50; drink.u.uHeart.value = hrt; drink.u.uSpin.value = .5 + 1.5 * (1 - Math.exp(-Math.min(po, 9) * .8));
  const J = G.jug, jv = po < 4.4; J.visible = jv; threads[2].mesh.visible = false; if (jv) {
    const a = S(.0, .75, po), out = Math.max(S(2.95, 3.9, po), S(5.02, 5.27, X)), px = mix(.16, .02, S(.7, 1.6, po)), py = mix(.10, -.02, S(.7, 1.6, po)) - .52 * S(2.2, 2.9, po), R = Ri; G.cup.matrixWorld.copy(G.cup.matrix); tip.set(px * R, drink.y + .004, -py * R).applyMatrix4(G.cup.matrixWorld);   // where the milk lands
    const lift = mix(.36, .15, S(.7, 1.9, po)); jugAt.set(.07 + lift * .20 + (1 - a) * 1.0 + out * 1.45, .03 + lift * .42 + (1 - a) * .85 - out * .12, .07 + lift * .62 + (1 - a) * .1).multiplyScalar(AT.F).add(tip); const tl = (mix(8, 43, S(.20, .74, po)) + 17 * S(.74, 2.8, po) - 42 * S(2.86, 3.3, po)) * RAD;
    J.quaternion.setFromAxisAngle(tip2.set(0, 0, 1), (26 - 14 * S(1.6, 2.9, po)) * RAD).multiply(q0.setFromAxisAngle(tip2.set(0, 1, 0), -tl)).multiply(q0.setFromAxisAngle(tip2.set(1, 0, 0), Math.PI / 2)); J.position.set(0, 0, 0); J.scale.setScalar(.60 * AT.F); J.updateMatrix(); p0.set(-.335, .640, 0).applyMatrix4(J.matrix); J.position.copy(jugAt).sub(p0); J.updateMatrixWorld(true); G.milk(tl, mix(.52, .30, S(.74, 2.9, po)));
    const flow = po > .72 && po < 3.02 && X < 5.08, h = threads[2]; h.mesh.visible = flow; if (flow) { const s = p1.set(-.315, .636, 0).applyMatrix4(J.matrixWorld), q = clamp((po - .72) / .16), e = po > 2.86 ? S(2.86, 3.02, po) : 0; h.shape((g) => { const k_ = mix(e, q, g), b = k_ * k_; return [mix(s.x, tip.x, k_ * 1.25 - b * .25), mix(s.y, tip.y, k_ * 1.25 - b * .25), mix(s.z, tip.z - .035 * AT.F, b * .8 + k_ * .2)]; }, (g) => AT.F * mix(.0165, .0125, g) * (1 - .35 * S(2.5, 3.0, po)) * (1 + .35 * Math.exp(-g * 9)), clock); drink.u.uHit.value.set(px, py, .55 * S(.9, 1.1, po) * (1 - S(2.7, 3, po)), px); }
  }
  const mk = po > .78 && po < 2.95 && X < 5.08 ? 1 : 0; if (X > 4.9 && X < 5.1 && past('pour', 3.0, dt)) play.clink(); hum({ bar: G.b, run: run * S(.2, .5, go_) * (1 - cut), full: have, milk: mk, pour: grown });
  // beans
  const nr = Math.max(X < 1 ? 1 : 0, X > 6.62 ? S(6.62, 7, X) : 0), fi = S(5.55, 5.95, X) * (1 - S(6.45, 6.65, X)); beans.update(still ? 4 : clock, { near: Math.max(nr, fi), burst: grow < 1 ? clamp((grow * 2.1 - .75) / 1.3) : 1, up: X < 1 ? S(.06, .62, X) : 0, small: nr >= fi ? 1 : .50, centre: tall ? [0, .35, 0] : [nr >= fi ? .20 : .55, .10, 0], rain, basket: G.porta.matrix, top: dose.top, fade: 1 - S(1.25, 1.55, X), tall, count: tall ? 14 : 20, hit: play.bean, dt });
}

// ---- hands
function hands() {
  let down = null;
  const nudge = (s) => { stop(); const d = to - X; if (!open || (s < 0 && to <= 0) || (d * s > 0 && Math.abs(d) > .62)) return false; move(s); return true; };      // one picture at a time; turning round is always allowed
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { ptr.x = e.clientX / vw * 2 - 1; ptr.y = e.clientY / vh * 2 - 1; } if (down && e.pointerId === down.id) { const dx = e.clientX - down.x, dy = e.clientY - down.y; if (!down.mode && Math.hypot(dx, dy) > 7) down.mode = Math.abs(dx) > Math.abs(dy) && (at === 0 || at === 6) ? 'spin' : 'swipe'; if (down.mode === 'spin') { const n = performance.now(), v = (e.clientX - down.lx) / vw * 5.2 * (tall ? 1.3 : 1); spin += v; spinV = mix(spinV, v / Math.max(.008, (n - down.t) / 1000), .35); down.t = n; down.lx = e.clientX; held = down; } } }, { passive: true });
  root.addEventListener('pointerleave', () => { ptr.x = ptr.y = 0; });
  addEventListener('pointerdown', (e) => { if (e.target.closest('button,a') || e.button > 0) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, t: performance.now(), mode: '' }; });
  const up = (e) => { if (!down || e.pointerId !== down.id) return; const g = down; down = null; held = null; if (g.mode === 'swipe') { const dy = e.clientY - g.y, dx = e.clientX - g.x; if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) nudge(dy < 0 ? 1 : -1); else if (Math.abs(dx) > 60) nudge(dx < 0 ? 1 : -1); } }; addEventListener('pointerup', up); addEventListener('pointercancel', (e) => { if (down && e.pointerId === down.id) { down = null; held = null; } });
  // the wheel: one push = one picture. A trackpad goes on sending long after the fingers have left: that tail counts for nothing, a fresh push does
  const w = { sum: 0, side: 0, last: -1e9, at: 0, top: 0, mean: 0, done: false };
  addEventListener('wheel', (e) => {
    e.preventDefault(); const now = performance.now(), v = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 18 : 1), s = Math.sign(v), a = Math.abs(v); if (!s) return;
    if (now - w.last > 170 || s !== w.side) Object.assign(w, { sum: 0, side: s, top: 0, mean: a, done: false }); w.last = now;
    if (w.done && ((a > w.mean * 1.8 + 8 && now - w.at > 300) || (a > 30 && a > w.top * .92 && now - w.at > 900))) Object.assign(w, { sum: 0, done: false });
    w.top = Math.max(a, w.top * .985); w.mean += (a - w.mean) * .3; if (w.done) return; w.sum += v; if (Math.abs(w.sum) > 22) { w.sum = 0; if (nudge(s)) { w.done = true; w.at = now; } }
  }, { passive: false });
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const s = { ArrowDown: 1, PageDown: 1, ArrowRight: 1, ArrowUp: -1, PageUp: -1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); nudge(s); } else if (e.key === ' ' && !e.target.closest?.('button,a')) { e.preventDefault(); nudge(1); } else if (e.key === 'Home') go(0); else if (e.key === 'Escape') stop(); });
  $('#sound').onclick = () => { const on = sound.toggle(), b = $('#sound'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', C().sound[on ? 1 : 0]); };
  $('#prev').onclick = () => { stop(); move(-1); }; $('#next').onclick = () => { stop(); move(1); }; $('.logo').onclick = (e) => { e.preventDefault(); go(0); }; $('#lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; try { localStorage.setItem('gufo-lang', lang); } catch {} words(); size(true); };
  $('#tour').onclick = () => { if (touring) return stop(); touring = 1; rest = 9; tourLabel(); };
}

// after everything is drawn once the graphics card still works on the programs: wait for it before the page opens
function settled() { return new Promise((ok) => { const g = r.getContext(), f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(), look = () => { if (!f) return ok(); if (g.clientWaitSync(f, 0, 0) === g.TIMEOUT_EXPIRED && performance.now() - t0 < 8000) setTimeout(look, 25); else { g.deleteSync(f); ok(); } }; g.flush(); setTimeout(look, 0); }); }
const picture = (u) => new Promise((ok, no) => new THREE.TextureLoader().load(u, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; ok(t); }, 0, no));
async function start() {
  if (step) body.classList.add('step');
  try { if (!Q.get('lang')) { const l = localStorage.getItem('gufo-lang'); if (l === 'fr' || l === 'en') lang = l; } } catch {}
  try { r = new THREE.WebGLRenderer({ canvas: $('#stage'), antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch { $('#load').remove(); body.classList.remove('wait'); $('main').innerHTML = `<p class="sorry">${C().flat}</p>`; $('footer').remove(); return; }
  r.setClearColor(0, 0); r.toneMapping = THREE.NoToneMapping; cam = new THREE.PerspectiveCamera(15, 1.6, 2, 90); scene = new THREE.Scene();
  await Promise.all(['20px "Gufo Slab"', 'italic 20px "Gufo Serif"', '600 20px "Gufo Sans"', '800 20px "Gufo Wide"', '20px "Gufo Mono"'].map((f) => document.fonts.load(f))); words(); size(true);
  FLAGS.shadow = true; U.uEnv.value = develop(r); const [g, crema, grounds] = await Promise.all([set('assets/'), picture('assets/crema.webp'), picture('assets/grounds.webp')]); G = g; key = new Key(tall ? 512 : 768);
  U.uEnamel.value.set(FIN.rosso); U.uEnamel2.value.set(FIN.rosso); G.b = 1.1; G.lv = 54; T.show = 0;
  const body_ = new THREE.Group(); body_.position.set(-MIDDLE[0], -MIDDLE[1], -MIDDLE[2]); body_.add(G.machine); turn.add(body_); tilt.add(turn); scene.add(tilt); pTilt.add(pTurn); cTilt.add(cTurn);
  G.dose = dose = new Dose(grounds); G.porta.add(dose.mesh); for (const o of [G.porta, G.cup, G.tamp]) { o.matrixAutoUpdate = false; scene.add(o); } drink = new Drink(crema); G.cup.add(drink.mesh); scene.add(G.jug); threads = [new Thread('coffee'), new Thread('coffee'), new Thread('milk')]; G.machine.add(threads[0].mesh, threads[1].mesh); scene.add(threads[2].mesh); beans = new Beans(G.geo.chicco.chicco); scene.add(beans.mesh);
  hands(); size(true);
  // draw everything once behind the paper, each picture with its little event going on, so that nothing has to be prepared while you scroll
  const all = ['dose', 'tamp', 'dial', 'pull', 'pour', 'show']; for (const k of all) fired[k] = true; for (const [x, k, t] of [[1, 'dose', 1.3], [2, 'tamp', .8], [3], [4, 'pull', 3], [5, 'pour', 1.6], [6], [0]]) { X = to = x; if (k) T[k] = t; tick(.001); } for (const k of all) fired[k] = false;
  Object.assign(T, { dose: 9, tamp: 9, dial: 9, pull: 99, pour: 99, fin: 9, show: 0 }); colour('verde', true); U.uEnamel.value.set(FIN.rosso); U.uEnamel2.value.set(FIN.rosso); paint = null; G.b = 1.1; G.lv = 54; at = -1; await settled();
  addEventListener('resize', () => size()); r.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 400); }); open = true; grow = Q.has('grow') || !step ? 0 : 1; rise(P[0], grow ? 9 : 0); body.classList.remove('wait'); const keepUp = pace((q) => { fine = q; size(true); }); let was = 0;
  window.ev = { tick: (dt = 1 / 60) => tick(dt), skip: (t, dt = 1 / 30) => { blind = true; for (let q = 0; q < t; q += dt) tick(dt); blind = false; tick(.0001); }, seek: (x) => { X = to = x; V = 0; at = -1; tick(.0001); }, move, go, colour, stop, get s() { return X; }, get state() { return { X: +X.toFixed(3), to, V: +V.toFixed(3), fin, at, fine, touring, T: { ...T } }; }, T, dbg: { r, scene, cam, U, get G() { return G; }, get path() { return path; }, beans, drink, dose, key } };
  if (!step) r.setAnimationLoop((t) => { const ms = was ? t - was : 16; was = t; keepUp(ms); tick(Math.min(ms, 50) / 1000); }); window.__ready = true;
}
start();
```

## 12. Layout

`--u` is one hundredth of the width or 1.6 hundredths of the height, whichever is smaller: everything is measured in it, so the composition is the same on every desk. The colours of the small print follow the scroll (`--ink`, `--btn`, `--on`, `--page`), they never jump. Upright telephones get their own poses: the machine stands in the middle, the handle points down, the words of the pressure picture move to the top so that the dial is free. Keep the bottom right corner (200 × 46 px) free.

**`css/style.css`**

```css
@font-face{font-family:"Gufo Slab";src:url(../fonts/slab.woff2) format("woff2");font-display:block}
@font-face{font-family:"Gufo Serif";font-style:italic;src:url(../fonts/serif.woff2) format("woff2");font-display:block}
@font-face{font-family:"Gufo Sans";font-weight:400 700;src:url(../fonts/sans.woff2) format("woff2");font-display:block}
@font-face{font-family:"Gufo Wide";font-weight:800;src:url(../fonts/wide.woff2) format("woff2");font-display:block}
@font-face{font-family:"Gufo Mono";src:url(../fonts/mono.woff2) format("woff2");font-display:block}
:root{--u:min(1vw,1.6vh);--ink:#8f1813;--btn:#9c1b14;--on:#f6ead2;--page:#efe0c4;--gap:3.6vw}
*{box-sizing:border-box;margin:0}
html,body{height:100%;overflow:hidden;overscroll-behavior:none;background:#efe0c4}
body{position:fixed;inset:0;color:var(--ink);font:550 calc(1.22*var(--u))/1.2 "Gufo Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased;touch-action:none;user-select:none;-webkit-user-select:none}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
a{color:inherit;text-decoration:none}
:focus-visible{outline:2px solid currentColor;outline-offset:4px;border-radius:6px}
svg{display:block;overflow:visible}
#plates,.plate,#stage{position:absolute;inset:0;width:100%;height:100%}
#stage{pointer-events:none;touch-action:none}
/* ---- the flat pictures */
.plate{visibility:hidden;opacity:0;overflow:hidden;background:radial-gradient(120% 90% at 55% 12%,var(--a),var(--b));contain:strict;will-change:opacity}
.plate:first-child{visibility:visible;opacity:1}
.stripes{position:absolute;inset:0;opacity:var(--s);background:repeating-linear-gradient(90deg,rgba(255,236,205,.022) 0 calc(5*var(--u)),rgba(40,0,0,.018) calc(5*var(--u)) calc(10*var(--u)))}
.floor{position:absolute;left:50%;bottom:0;height:23.34vh;width:calc(23.34vh*1440/210);transform:translateX(-50%);fill:var(--t);opacity:var(--f)}
.rings{position:absolute;left:65%;top:50%;width:calc(50.8*var(--u));height:calc(50.8*var(--u));margin:calc(-25.4*var(--u));fill:none;stroke:var(--k);stroke-width:.15;opacity:calc(.30*var(--r))}
.rings circle{stroke-dasharray:var(--d,100) 100;transform:rotate(-90deg)}
.rings .dash{stroke-dasharray:.62 .62;opacity:var(--o,1)}
.word,.big{position:absolute;left:calc(var(--gap) + .75*var(--u));top:40.5%;white-space:nowrap;font-weight:400;color:var(--w);will-change:transform,opacity}
.word{top:42.4%;font:calc(31*var(--u))/calc(24.7*var(--u)) "Gufo Slab";letter-spacing:-.012em}
.word b,.word i{font:inherit;display:block;height:calc(24.7*var(--u));margin-top:calc(-12.35*var(--u));transform:scaleX(var(--x,1));transform-origin:0 50%}
.word b{width:max-content}
.word span{display:inline-block;will-change:transform}
.word i{position:absolute;left:calc(.38*var(--u));top:calc(.42*var(--u));color:transparent;-webkit-text-stroke:1.2px var(--w);opacity:var(--l);z-index:-1}
.big{display:flex;align-items:baseline}
.big b{font:calc(26.4*var(--u))/1 "Gufo Slab";letter-spacing:-.045em}
.big i{font:italic calc(23.5*var(--u))/1 "Gufo Serif";letter-spacing:-.05em;margin-left:calc(-.5*var(--u))}
.big{transform-origin:0 50%;margin-top:calc(-14.9*var(--u));margin-left:calc(-.3*var(--u))}
.big.n2 i{position:relative;top:calc(0*var(--u));margin-left:calc(.1*var(--u))}
.big.n1 i{font-size:calc(15.2*var(--u));margin-left:calc(.1*var(--u))}
/* ---- header */
header{position:absolute;z-index:3;left:var(--gap);right:var(--gap);top:0;height:calc(6.5*var(--u));display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid;border-color:color-mix(in srgb,var(--ink) 32%,transparent);padding-top:calc(.75*var(--u))}
header::before{content:"";position:absolute;z-index:-1;inset:0 calc(-1*var(--gap)) calc(-3.5*var(--u));background:linear-gradient(color-mix(in srgb,var(--page) 64%,transparent),color-mix(in srgb,var(--page) 38%,transparent) 62%,transparent);opacity:0;transition:opacity .6s;pointer-events:none}   /* where the machine passes under the menu */
[data-s="3"] header::before,[data-s="4"] header::before{opacity:1}
.logo{display:flex;align-items:center;gap:calc(.95*var(--u));font:calc(2.08*var(--u))/1 "Gufo Slab";letter-spacing:-.035em;white-space:nowrap}
.logo svg{width:calc(3.1*var(--u));height:calc(3.1*var(--u));fill:currentColor}
nav{position:absolute;left:50%;transform:translateX(-50%);display:flex;gap:calc(3.1*var(--u))}
nav button{position:relative;padding:.5em 0;white-space:nowrap;letter-spacing:-.01em}
nav button::after{content:"";position:absolute;left:0;right:0;bottom:.05em;height:1.6px;background:currentColor;transform:scaleX(0);transform-origin:0 50%;transition:transform .45s cubic-bezier(.3,0,.1,1)}
nav button.on::after,nav button:hover::after{transform:scaleX(1)}
.side{display:flex;align-items:center;gap:calc(1.5*var(--u))}
#lang{font-size:calc(1*var(--u));letter-spacing:.03em;padding:.6em .2em;min-width:2.2em}
#sound svg{width:calc(1.75*var(--u));height:calc(1.4*var(--u));stroke:currentColor;stroke-width:1.9;stroke-linecap:round;fill:none}
#sound{padding:.7em .3em;opacity:.75}
#sound path{transform-origin:50% 50%;transform:scaleY(.55);transition:transform .3s}
#sound[aria-pressed=true]{opacity:1}#sound[aria-pressed=true] path{transform:none;animation:wave .7s ease-in-out infinite alternate}
@keyframes wave{to{transform:scaleY(.6)}}
.pill{display:flex;align-items:center;gap:calc(.75*var(--u));height:calc(3.4*var(--u));padding:0 calc(1.75*var(--u));border-radius:99px;background:var(--btn);color:var(--on);transition:transform .3s}
.pill svg{width:calc(.72*var(--u));fill:currentColor}
.pill .stop{display:none}.touring .pill .stop{display:block}.touring .pill .play{display:none}
@media(hover:hover){.pill:hover,.cta:hover{transform:translateY(-2px)}}
/* ---- texts of each step */
section{position:absolute;z-index:2;left:calc(var(--gap) + .9*var(--u));bottom:16.3vh;visibility:hidden;opacity:0;will-change:transform,opacity}
.up{display:flex;align-items:center;gap:.9em;font:800 calc(.97*var(--u))/1 "Gufo Wide";letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.up::before,.up::after{content:"";width:1.05em;height:1.05em;background:currentColor;clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)}
h1,h2{font:italic 400 calc(6.75*var(--u))/.98 "Gufo Serif";letter-spacing:-.055em;margin:calc(.5*var(--u)) 0 calc(1.02*var(--u)) calc(-.2*var(--u));white-space:nowrap}
.cta{display:flex;align-items:center;justify-content:space-between;gap:calc(2.9*var(--u));height:calc(4.3*var(--u));font-weight:600;padding:0 calc(1.9*var(--u));border-radius:99px;background:var(--btn);color:var(--on);white-space:nowrap;letter-spacing:-.01em;transition:transform .3s}
.cta svg{width:calc(2.35*var(--u));height:calc(1.1*var(--u));fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;transition:transform .35s}
.cta:hover svg{transform:translateX(5px)}
.seal{position:absolute;z-index:2;right:var(--gap);top:73.3%;width:calc(11.1*var(--u));height:calc(11.1*var(--u));margin-top:calc(-5.55*var(--u));border-radius:50%;will-change:transform,opacity}
.seal svg{width:100%;height:100%}
.seal .turn{transform-origin:0 0;animation:turn 40s linear infinite}
@keyframes turn{to{transform:rotate(360deg)}}
.colours{position:absolute;z-index:2;right:var(--gap);top:77.8%;display:flex;gap:calc(1.05*var(--u));visibility:hidden;opacity:0}
.colours button{width:calc(3.15*var(--u));height:calc(3.15*var(--u));border-radius:50%;background:var(--c);box-shadow:0 0 0 0 var(--ink),inset 0 0 0 1px rgba(0,0,0,.12);outline-offset:6px;position:relative}
.colours button::after{content:"";position:absolute;inset:-5px;border:1.6px solid var(--ink);border-radius:50%;opacity:0;transform:scale(.8);transition:opacity .3s,transform .3s}
.colours button[aria-pressed=true]::after{opacity:1;transform:none}
/* ---- footer */
footer{position:absolute;z-index:3;left:var(--gap);right:var(--gap);bottom:0;height:12vh;display:flex;align-items:center;justify-content:space-between;pointer-events:none}
footer button{pointer-events:auto}
.hint{display:flex;align-items:center;gap:.9em;font-size:calc(1.12*var(--u));white-space:nowrap}
.hint svg{width:calc(.95*var(--u));stroke:currentColor;stroke-width:1.5;fill:none;stroke-linecap:round;stroke-linejoin:round;animation:nod 2.4s ease-in-out infinite}
@keyframes nod{0%,60%,100%{transform:none}30%{transform:translateY(4px)}}
.mark{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:calc(.9*var(--u));opacity:0;transition:opacity .5s}
.mark svg{width:calc(2.9*var(--u));fill:currentColor}.mark::before,.mark::after{content:"";width:calc(4.3*var(--u));height:1px;background:currentColor;opacity:.55}
body:not([data-s="0"]):not([data-s="6"]) .mark{opacity:.9}
.pager{position:absolute;right:0;bottom:max(5.8vh,52px);display:flex;align-items:center;gap:calc(.55*var(--u))}
.pager p{font:calc(.8*var(--u))/1 "Gufo Mono";letter-spacing:.02em;margin-right:calc(.3*var(--u));padding:.75em 1em;border-radius:99px;white-space:pre;opacity:.8;transition:background .5s,opacity .5s}.pager b{font-weight:400}.pager i{font-style:normal;opacity:.5;margin:0 .5em}
.pager button{width:calc(3.55*var(--u));height:calc(3.55*var(--u));border:1px solid color-mix(in srgb,var(--ink) 55%,transparent);border-radius:50%;display:grid;place-items:center;transition:background .4s}
.pager svg{width:calc(1.5*var(--u));fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
[data-s="2"] .pager>*,[data-s="3"] .pager>*,[data-s="4"] .pager>*{background:color-mix(in srgb,var(--page) 82%,transparent);opacity:1}   /* where the machine passes under the arrows */
@media(hover:hover){.pager button:hover{background:color-mix(in srgb,var(--ink) 14%,var(--page))}}
/* ---- opening: paper first, then the machine */
.wait main,.wait footer,.wait header,.wait .word{opacity:0}footer,header{transition:opacity .9s .5s}

/* the owl blinks while the machine is on its way */
#load{position:absolute;left:50%;top:50%;width:calc(6*var(--u));height:calc(6*var(--u));margin:calc(-3*var(--u));fill:var(--btn);opacity:0;transition:opacity .3s;pointer-events:none}
.wait #load{opacity:1;transition-delay:.35s}.wait #load g{animation:blink 2.2s infinite}
@keyframes blink{0%,86%,100%{transform:none}93%{transform:scaleY(.08)}}
.sorry{position:absolute;inset:auto 0 42%;padding:0 12vw;text-align:center;font:italic 400 calc(3.4*var(--u))/1.15 "Gufo Serif";letter-spacing:-.02em;text-wrap:balance}

/* ---- telephones lying down: the same page, larger small print */
@media(max-height:480px) and (min-aspect-ratio:1/1){
nav{gap:calc(2.8*var(--u))}nav button,.pill,.cta{font-size:calc(1.85*var(--u))}#lang{font-size:calc(1.7*var(--u))}#sound svg{width:calc(2.6*var(--u));height:calc(2.1*var(--u))}.pill{height:calc(4.9*var(--u))}.pill svg{width:calc(1.1*var(--u))}
.up{font-size:calc(1.45*var(--u))}.cta{height:calc(5.8*var(--u));gap:calc(2.4*var(--u))}.cta svg{width:calc(3*var(--u));height:calc(1.5*var(--u))}section{bottom:13vh}footer{height:10vh}.hint{font-size:calc(1.6*var(--u))}.hint svg{width:calc(1.3*var(--u))}.pager{display:none}.colours{top:72%}.colours button{width:calc(4.6*var(--u));height:calc(4.6*var(--u))}
}

/* ---- telephones: one picture under the other */
.tall{--u:min(2.35vw,1.2vh);--gap:5.4vw}
.tall header{height:calc(6.6*var(--u))}
.tall nav,.tall .mark{display:none}
.tall .logo{font-size:calc(2.3*var(--u))}.tall .logo svg{width:calc(3.6*var(--u));height:calc(3.6*var(--u))}
.tall #lang{font-size:calc(1.45*var(--u))}.tall #sound svg{width:calc(2.5*var(--u));height:calc(2*var(--u))}
.tall .side{gap:calc(1.3*var(--u))}
.tall .pill{width:calc(4.3*var(--u));height:calc(4.3*var(--u));padding:0;justify-content:center}.tall .pill span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.tall .pill svg{width:calc(1.15*var(--u))}
.tall .word{font-size:calc(17.8*var(--u));top:calc(19.9*var(--u))}.tall .word b,.tall .word i{line-height:calc(14.2*var(--u));height:calc(14.2*var(--u));margin-top:calc(-7.1*var(--u))}
.tall .big{top:calc(18.6*var(--u));scale:.70}
.tall .rings{left:50%;top:47%;width:calc(41*var(--u));height:calc(41*var(--u));margin:calc(-20.5*var(--u));stroke-width:.24}
.tall .floor{height:25vh;width:calc(25vh*1440/210)}
.tall section{bottom:calc(11.5vh + env(safe-area-inset-bottom))}
.tall section:nth-of-type(4){bottom:auto;top:calc(29*var(--u))}
.tall .up{font-size:calc(1.3*var(--u))}.tall h1,.tall h2{font-size:calc(7.2*var(--u));margin-bottom:calc(1.5*var(--u))}
.tall .cta{height:calc(5.3*var(--u));font-size:calc(1.75*var(--u));padding:0 calc(2.3*var(--u));gap:calc(2.4*var(--u))}.tall .cta svg{width:calc(2.9*var(--u));height:calc(1.4*var(--u))}
.tall .seal{top:auto;bottom:calc(13.6vh + env(safe-area-inset-bottom));width:calc(11.5*var(--u));height:calc(11.5*var(--u))}
.tall .colours{top:auto;bottom:calc(14vh + env(safe-area-inset-bottom));flex-direction:column;gap:calc(1.5*var(--u))}.tall .colours button{width:calc(4.4*var(--u));height:calc(4.4*var(--u))}
.tall footer{height:calc(9.5vh + env(safe-area-inset-bottom));padding-bottom:env(safe-area-inset-bottom)}
.tall .hint{font-size:calc(1.5*var(--u))}.tall .hint svg{width:calc(1.25*var(--u))}
.tall .pager{display:none}
@media(prefers-reduced-motion:reduce){.seal .turn,.hint svg,.wait #load g,#sound path{animation:none!important}}
/* test mode: no transitions, the clock is moved by hand */
.step *{transition:none!important;animation:none!important}
.step *::before,.step *::after{transition:none!important;animation:none!important}
```

## 13. Sound

Off until asked for, everything is synthesised.

**`js/sound.js`**

```js
// Every noise is made here, out of hiss and simple waves. Silent until you ask for it.
let ctx = null, out = null, white = null, L = null;
export const sound = { on: false, toggle() { this.on = !this.on; if (this.on) { wake(); ctx.resume(); } if (out) out.gain.setTargetAtTime(this.on ? 1 : 0, ctx.currentTime, .06); return this.on; } };
function wake() {
  if (ctx) return; ctx = new (window.AudioContext || window.webkitAudioContext)(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out = ctx.createGain(); out.gain.value = 0; out.connect(lim); lim.connect(ctx.destination);
  const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; white = b;
  const loop = (type, f, q) => { const s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = white; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k); k.connect(g); g.connect(out); s.start(0, Math.random()); return { k, g }; };
  L = { boil: loop('lowpass', 190, .8), steam: loop('highpass', 5200, .5), thread: loop('bandpass', 1500, 1.4), deep: loop('bandpass', 420, 2.2), milk: loop('bandpass', 760, 1.1) };                 // the boiler, its steam, the espresso, the cup that fills, the milk
}
const ok = (f) => (...a) => { if (sound.on && ctx) f(...a); }, R = (a, b) => a + (b - a) * Math.random();
function hiss(f, q, dur, g, at = 0, to = 0, attack = .003, type = 'bandpass') { const t = ctx.currentTime + at, s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = white; s.loop = true; k.type = type; k.Q.value = q; k.frequency.setValueAtTime(f, t); if (to) k.frequency.exponentialRampToValueAtTime(to, t + dur); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + attack); v.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(k); k.connect(v); v.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + .02); }
function tone(f, dur, g, at = 0, to = 0, type = 'sine') { const t = ctx.currentTime + at, o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(v); v.connect(out); o.start(t); o.stop(t + dur + .02); }
let last = 0;
export const play = {
  go: ok((d) => { hiss(d > 0 ? 340 : 900, .8, .95, .16, 0, d > 0 ? 1500 : 260, .30); }),
  click: ok(() => { tone(1250, .03, .07, 0, 820); hiss(3200, 2, .012, .10); }),
  bean: ok((v) => { const t = ctx.currentTime; if (t - last < .018) return; last = t; const f = R(1500, 2700); hiss(f, 7, .035, .34 * v); tone(f * .62, .045, .10 * v, 0, f * .45); hiss(R(4200, 6000), 2, .010, .12 * v); }),
  land: ok(() => { tone(150, .14, .30, 0, 74); hiss(900, 1.2, .05, .20); tone(1480, .22, .05); tone(2210, .16, .028); }),
  press: ok(() => { hiss(520, 1.4, .48, .24, 0, 250, .10); tone(92, .30, .22, .02, 58); }),
  lift: ok(() => { hiss(700, 1, .16, .12, 0, 1700, .05); tone(1320, .30, .035, .03); }),
  tick: ok((v) => { tone(2100 + v * 90, .018, .05); hiss(5200, 4, .008, .06); }),
  lever: ok(() => { for (let i = 0; i < 9; i++) { hiss(R(900, 1300), 5, .03, .13, .05 + i * .072); tone(R(210, 260), .03, .05, .05 + i * .072); } hiss(300, 1, .8, .12, .05, 620, .35); }),
  stop: ok(() => { tone(118, .22, .32, 0, 66); hiss(1500, 1.4, .04, .24); tone(870, .25, .045); }),
  clink: ok(() => { tone(2380, .32, .060); tone(3610, .24, .034); tone(5120, .14, .018); }),
  paint: ok(() => { hiss(420, .9, .85, .20, 0, 2600, .25); }),
};
// what goes on: bar (0..12), how much espresso runs, how full the cup is, how much milk runs
export const hum = (o) => { if (!L || !sound.on) return; const t = ctx.currentTime, s = (p, v, q = .08) => p.setTargetAtTime(v, t, q); s(L.boil.g.gain, .05 + .012 * o.bar); s(L.steam.g.gain, .0015 + .0016 * o.bar); s(L.thread.g.gain, o.run * .11); s(L.thread.k.frequency, 1300 + 900 * o.full + 160 * Math.sin(t * 9)); s(L.deep.g.gain, o.run * .20 * (1 - .5 * o.full)); s(L.deep.k.frequency, 300 + 520 * o.full); s(L.milk.g.gain, o.milk * .17); s(L.milk.k.frequency, 620 + 420 * o.pour + 120 * Math.sin(t * 7)); };
```

## 14. If a computer is slow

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

## 15. Hands and access

Wheel: one push is one picture, and the long tail of a trackpad counts for nothing. Swipe, arrow keys, page keys, space, Home. Turning round on the way is always allowed. The menu takes the short way round the circle. "Let it brew" plays all seven pictures by itself and comes home; any touch stops it. Real headings and buttons, the picture you are in is the only one the screen reader sees, English and French with a switch that is remembered, the page jumps instead of flying with reduced motion, a sentence instead of an empty page without WebGL.

## 16. Check before you say it is done

- The first picture next to a catalogue photo of a lever machine: are there black lines in the chrome? Is the red still red in the light? Is the base darker on top than at its edge?
- Scroll through all seven and back again; turn round halfway; click four times quickly on the arrow. No jump, no part left hanging in the air, no cup without coffee.
- Stop at X = .4, 2.7 and 5.5 (the flights): the picture must be beautiful there too.
- From picture 7 go on to picture 1: the machine turns, the colour changes, no cut.
- Drag the machine round once: the owl keeps looking at you as far as an owl can.
- Every window: 390 × 664, 390 × 844, 360 × 640, 844 × 390, 768 × 1024, 1024 × 768, 1440 × 900, 2560 × 1300, English and French. No word may be cut, the button never covers the dial.
