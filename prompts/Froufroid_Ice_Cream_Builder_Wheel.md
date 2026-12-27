Build **Froufroid**, the page of an invented ice cream parlour. One screen, no scrolling: on the left a big ice cream made of real photographs, on the right a huge wheel with everything you can put on it. You build, it reacts like real ice cream, and the page itself melts.

What the visitor sees and does:

1. **Start.** The word *froufroid* is melted and freezes while the files load. It flies to the top left corner, a paper tub slides in, two scoops drop into it. With each landing the page changes colour: the new colour runs down over the old one in thick drips.
2. **Turn the wheel** (drag, scroll, arrow keys, click on an item). 24 things: 4 vessels, 8 flavours, 3 sauces, 5 toppings, 4 last touches. The one in front stands large in a white porthole with its name, a short note, its price and one button.
3. **Tap the porthole or the button.** A scoop flies from the wheel in an arc, falls, squashes, throws a few drops and pushes its neighbours. Tap the same flavour again: it jumps out. Three scoops at most; a fourth makes the tub shiver and a small black label says why.
4. **Sauce** comes as a thread from the top of the screen, goes from scoop to scoop and runs down each of them along real paths. **Toppings** fall piece by piece. **Last touches** drop on top.
5. **Change the vessel** with everything on it: the scoops hop, the old one slides away, the new one comes in under them.
6. **Do nothing** and it warms up: the thermometer climbs from −14 °C, the big letters behind melt from the bottom line up, drops run down the tub. Touch anything and all of it freezes again.
7. **Surprise me** spins the wheel once around and builds a random one. **Order** prints a ticket with a photo of exactly this ice cream, its name ("Bramble Walk, in its big coat"), the prices and the time by which it must be eaten.

It must run at a steady 60 fps or more. Never fake motion with a low frame rate or CSS steps. Behind the loading screen, let every shader program paint a few dots, on the page and off it, and use every picture once: the graphics card prepares a thing the first time it is drawn, and that must not happen while a sauce runs.

## 1. Stack

Plain HTML, CSS and ES modules, no build step, no library. One WebGL 2 canvas (transparent, over the page) paints the ice cream and the wheel. The coloured page and its letters are DOM, under the canvas; words and buttons are DOM, above it.

Files: `index.html`, `css/style.css`, `js/main.js` (wheel, choices, ticket, clock), `js/scene.js` (the ice cream), `js/page.js` (the melting page), `js/gl.js` (thin WebGL layer), `js/menu.js`, `js/copy.js`, `js/sound.js`, `js/layers.js` (hosted, measurements of the pictures).

Everything advances from one `tick(dt)` in `requestAnimationFrame`, with `dt` capped at 50 ms.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/froufroid/` (link to the files or download them into the same paths)

| File | What it is |
|---|---|
| `assets/f-<flavour>.webp` | Eight scoops, 720 × 689, transparent. All eight have exactly the same outline. |
| `assets/s-<sauce>.webp`, `s-<sauce>-time.webp` | Three sauces on that same outline, and for each a grey map: the moment (0 black, 1 white) the sauce reaches that spot. |
| `assets/t-<topping>.webp`, `t-<topping>-id.png` | Five toppings on that same outline, and for each the number of the piece (value ÷ 5) a pixel belongs to. |
| `assets/x-cherry.webp`, `x-cream.webp`, `x-wafer.webp`, `x-mint.webp` | Last touches. |
| `assets/tub-back.webp`, `tub-front.webp` (same for `cone`, `bowl`, `coupe`) | Vessels in two layers: the whole vessel, and only what stands in front of the scoops. |
| `assets/coupe-in.webp` | The inside of the glass, as a mask. |
| `js/layers.js` | Exports `SIZE` (px), `BOX` (visible part, 0..1), `TONE` (main colour), `PIECES` (box of every topping piece). |
| `fonts/climate-crisis.woff2` | Climate Crisis, a variable typeface with one axis, `YEAR`, 1979 (solid) to 2050 (almost melted away). |
| `fonts/familjen.woff2` | Familjen Grotesk, variable weight, for everything small. |

Because scoops, sauces and toppings share one outline, a sauce is just a second picture in the same rectangle with the same deformation.

## 3. Look

Flat, loud colour and one very heavy typeface. The page has the colour of the last flavour that landed; the wallpaper is that flavour's name in capitals, over and over, in a slightly deeper tone. Ink is one dark brown, `#2a130c`, on every page colour. White only for buttons and the porthole. No gradients on the page, no cards, no glass effects, no thin borders. The only soft things are the shadow on the table and the cold air.

Climate Crisis is used for the logo, the item name, the temperature, the wallpaper and the ticket's title. Familjen Grotesk 500/600/700 for the rest, 16 px base.

## 4. The menu: `js/menu.js`, complete

```js
// Everything that can go on the ice cream. The wheel shows the list in this order; 24 things make one full turn.
// page = colour that melts over the page when the scoop lands, word = the big letters on it, band = the stripe round the paper tub.
export const GROUPS = [
  { id: 'vessel', max: 1, items: [
    { id: 'tub', price: 0, en: ['Paper tub', 'leaves with you', 'Tub'], fr: ['Pot en carton', 'il part avec toi', 'Pot'] },
    { id: 'cone', price: 0.8, en: ['Rolled cone', 'up to three, one on top of the other', 'Cone'], fr: ['Cornet roulé', 'jusqu’à trois boules, en tour', 'Cornet'] },
    { id: 'bowl', price: 1.5, en: ['Waffle bowl', 'you eat the dishes', 'Bowl'], fr: ['Bol en gaufre', 'tu manges la vaisselle', 'Bol'] },
    { id: 'coupe', price: 2, en: ['Glass coupe', 'for sitting down properly', 'Glass'], fr: ['Coupe en verre', 'pour s’asseoir vraiment', 'Coupe'] } ] },
  { id: 'scoop', max: 3, items: [
    { id: 'vanilla', price: 2.4, page: '#FFC531', word: '#F5B010', band: '#FF5C7E', en: ['Vanilla', 'pods left overnight in the milk'], fr: ['Vanille', 'gousses infusées une nuit'] },
    { id: 'strawberry', price: 2.4, page: '#FF7392', word: '#F55C7E', band: '#FFC531', en: ['Strawberry', 'Mara des Bois, barely cooked'], fr: ['Fraise', 'Mara des Bois, à peine cuites'] },
    { id: 'pistachio', price: 2.9, page: '#63C46D', word: '#4FB25A', band: '#FF7392', en: ['Pistachio', 'roasted, salted, ground twice'], fr: ['Pistache', 'grillée, salée, broyée deux fois'] },
    { id: 'chocolate', price: 2.4, page: '#FFB4C4', word: '#FF9FB4', band: '#FF5A36', en: ['Chocolate', '72 %, no milk at all'], fr: ['Chocolat', '72 %, sans une goutte de lait'] },
    { id: 'caramel', price: 2.6, page: '#FF8B33', word: '#F5791C', band: '#2FC6B5', en: ['Salt caramel', 'taken a shade too far'], fr: ['Caramel salé', 'cuit un ton trop loin'] },
    { id: 'blackberry', price: 2.6, page: '#C5A5F6', word: '#B591EC', band: '#FFC531', en: ['Blackberry', 'picked with scratched hands'], fr: ['Mûre', 'cueillie les mains griffées'] },
    { id: 'mango', price: 2.6, page: '#2FC6B5', word: '#1FB4A3', band: '#FF6A55', en: ['Mango', 'Alphonso, lime, nothing else'], fr: ['Mangue', 'Alphonso, citron vert, rien d’autre'] },
    { id: 'sesame', price: 2.9, page: '#D3EC52', word: '#C1DC38', band: '#FF7392', en: ['Black sesame', 'toasted until it smokes'], fr: ['Sésame noir', 'torréfié jusqu’à la fumée'] } ] },
  { id: 'sauce', max: 1, items: [
    { id: 'chocolate', price: 0.9, en: ['Hot chocolate', 'poured at 60 °C'], fr: ['Chocolat chaud', 'versé à 60 °C'] },
    { id: 'caramel', price: 0.9, en: ['Liquid caramel', 'it takes its time'], fr: ['Caramel coulant', 'il prend son temps'] },
    { id: 'raspberry', price: 0.9, en: ['Raspberry coulis', 'seeds sieved out'], fr: ['Coulis de framboise', 'sans les pépins'] } ] },
  { id: 'crunch', max: 2, items: [
    { id: 'nuts', price: 0.7, en: ['Chopped nuts', 'pistachio, almond, hazelnut'], fr: ['Éclats de noix', 'pistache, amande, noisette'] },
    { id: 'sugar', price: 0.5, en: ['Sugar strands', 'no excuse needed'], fr: ['Vermicelles', 'sans se justifier'] },
    { id: 'curls', price: 0.7, en: ['Chocolate curls', 'shaved while you watch'], fr: ['Copeaux de chocolat', 'râpés devant toi'] },
    { id: 'crumbs', price: 0.7, en: ['Biscuit crumbs', 'butter, broken by hand'], fr: ['Biscuit émietté', 'au beurre, cassé à la main'] },
    { id: 'fruit', price: 1.2, en: ['Red fruit', 'raspberries and blueberries'], fr: ['Fruits rouges', 'framboises et myrtilles'] } ] },
  { id: 'finish', max: 3, items: [
    { id: 'cream', price: 0.8, en: ['Whipped cream', 'unsweetened, on purpose'], fr: ['Chantilly', 'pas sucrée, exprès'] },
    { id: 'cherry', price: 0.4, en: ['The cherry', 'yes, with the stem'], fr: ['La cerise', 'oui, avec la queue'] },
    { id: 'wafer', price: 0.6, en: ['Fan wafer', 'the spare spoon'], fr: ['Éventail', 'la cuillère de secours'] },
    { id: 'mint', price: 0.4, en: ['Mint', 'two leaves and a bit'], fr: ['Menthe', 'deux feuilles et demie'] } ] },
];
export const ITEMS = GROUPS.flatMap((g, gi) => g.items.map((it) => ({ ...it, group: g.id, gi, key: g.id + ':' + it.id })));
export const item = (group, id) => ITEMS.find((i) => i.group === group && i.id === id);
export const groupOf = (id) => GROUPS.find((g) => g.id === id);
// where the ticket gets its name from
export const NAMES = {
  scoop: { vanilla: ['White Morning', 'Matin blanc'], strawberry: ['Sunburn', 'Coup de soleil'], pistachio: ['Nap in the Orchard', 'Sieste au verger'], chocolate: ['Ten to Midnight', 'Minuit moins dix'], caramel: ['West Wind', 'Vent d’ouest'], blackberry: ['Bramble Walk', 'Retour des ronces'], mango: ['Deep July', 'Plein juillet'], sesame: ['Night Ink', 'Encre de nuit'] },
  sauce: { chocolate: ['in its big coat', 'en grand manteau'], caramel: ['in slow motion', 'au ralenti'], raspberry: ['blushing', 'qui rougit'], none: ['with nothing on', 'tout nu'] },
};
```

## 5. The page that melts: `js/page.js`, complete

A sheet is a full-screen `div` with 6 lines of text (9 on a phone). `show()` puts a new sheet on top, clipped to nothing, and opens the clip with a front of drips. Lines shift sideways when the wheel turns, every other line the other way. `YEAR` is set per line: the lower the line and the warmer it is, the further it has melted; only half of the lines are updated per frame.

```js
// The page behind: sheets of colour with the flavour written all over them. A new sheet runs down over the old one like melting ice cream,
// and the letters melt too: the typeface has an axis for it, from 1979 (frozen) to 2050 (nearly gone).
const mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v));
export class Page {
  constructor(root) { this.root = root; this.sheets = []; this.meter = document.createElement('canvas').getContext('2d'); this.shift = 0; this.turn = 0; }
  size(W, H) { this.W = W; this.H = H; this.n = W > H ? 6 : 9; for (const s of this.sheets) { this.fill(s); if (s.t < 1) s.f = this.fingers(); } }
  fingers() { const n = Math.round(this.W / (this.W > 760 ? 104 : 58)), w = this.W / n, L = []; for (let i = 0; i < n; i++) L.push({ x: (i + .5 + (Math.random() - .5) * .3) * w, r: w * (.13 + Math.random() * .16), l: (.06 + Math.pow(Math.random(), 1.6) * .36) * this.H, d: Math.random() * .22, half: w * .5 }); return L; }
  fill(s) {
    const { W, H, n } = this, pitch = H / n, size = pitch * .84 / .757; this.meter.font = '100px "Climate Crisis"'; s.w = (this.meter.measureText(s.word).width + 30) * size / 100;
    s.el.style.background = s.page; s.el.style.color = s.ink; if (s.rows.length !== n) { s.el.textContent = ''; s.rows = Array.from({ length: n }, () => { const e = document.createElement('div'); e.className = 'row'; s.el.append(e); return { e, y: 0 }; }); }
    s.rows.forEach((r, i) => { r.e.textContent = s.word ? Array(Math.ceil(W * 1.25 / s.w) + 2).fill(s.word).join(' ') : ''; r.e.style.fontSize = size + 'px'; r.e.style.wordSpacing = 30 * size / 100 - size * .25 + 'px'; r.e.style.top = i * pitch + pitch * .08 + 'px'; r.y = 0; });
  }
  show(word, page, ink, now) {
    const el = document.createElement('div'); el.className = 'sheet'; const s = { el, word: word.toUpperCase(), page, ink, rows: [], t: now ? 1 : 0, w: 1, f: this.fingers() }; this.root.append(el); this.fill(s); if (!now) el.style.clipPath = 'path("M0 0")'; this.sheets.push(s); this.last = null; this.tick(0, this.warm || 0, true); if (now) while (this.sheets.length > 1) this.sheets.shift().el.remove();
  }
  retitle(word) { const s = this.sheets[this.sheets.length - 1]; if (s && s.word) { s.word = word.toUpperCase(); this.fill(s); this.tick(0, this.warm, true); } }
  path(s) {
    const { W, H } = this, t = s.t, e = t < .5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2, y = mix(-.06 * H, 1.02 * H, e), F = s.f; let p = `M-9 -9H${W + 9}V${y.toFixed(1)}`;
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i], len = Math.max(2, f.l * Math.sin(Math.min(1, clamp(t * 1.5 - f.d)) * Math.PI / 2)), k = Math.min(f.half * .5, len * .4), ry = Math.min(f.r, len - k), b = y + len - ry; p += `H${(f.x + f.half * .92).toFixed(1)}Q${(f.x + f.r).toFixed(1)} ${y.toFixed(1)} ${(f.x + f.r).toFixed(1)} ${(y + k).toFixed(1)}V${b.toFixed(1)}A${f.r.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${(f.x - f.r).toFixed(1)} ${b.toFixed(1)}V${(y + k).toFixed(1)}Q${(f.x - f.r).toFixed(1)} ${y.toFixed(1)} ${(f.x - f.half * .92).toFixed(1)} ${y.toFixed(1)}`; }
    return p + 'H-9Z';
  }
  tick(dt, warm, force) {
    this.warm = warm; this.turn = 1 - this.turn;
    this.sheets.forEach((s, k) => {
      if (s.t < 1) { s.t = Math.min(1, s.t + dt / 1.25); s.el.style.clipPath = s.t < 1 ? `path("${this.path(s)}")` : ''; }
      if (!s.word) return; const n = s.rows.length;
      s.rows.forEach((r, i) => {
        if (!force && (i + this.turn) % 2 && dt) return; // half of the lines at a time
        const y = 1979 + 71 * clamp(Math.pow(i / (n - 1), 1.4) * .5 + warm * 1.05 * mix(.55, 1, i / (n - 1))); if (Math.abs(y - r.y) > .25) { r.y = y; r.e.style.fontVariationSettings = `"YEAR" ${y.toFixed(1)}`; }
        const x = -((((i % 2 ? .46 : .06) * s.w + this.shift * (i % 2 ? -1 : 1) * (.5 + i * .12)) % s.w) + s.w) % s.w; if (x !== r.x) { r.x = x; r.e.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; }
      });
    });
    while (this.sheets.length > 1 && this.sheets[1].t >= 1) this.sheets.shift().el.remove();
  }
}
```

```css
.sheet{position:absolute;inset:0;overflow:hidden;contain:strict}
.row{position:absolute;left:0;font-family:"Climate Crisis";line-height:.757;white-space:pre;height:.757em;will-change:transform}
```

## 6. The WebGL layer

One 14 × 14 grid mesh drawn once per picture, so that a picture can squash and lean. Textures are premultiplied (`UNPACK_PREMULTIPLY_ALPHA_WEBGL`), with mipmaps, except `-time` (linear, no mipmaps) and `-id` (nearest). The ice cream is painted into a transparent off-screen picture of the size of the canvas, then copied to the screen: that is what makes shadows between scoops possible, see below. Device pixel ratio: at most 2, and at most 5.2 million pixels.

Vertex shader (`uR` = foot point in px and size, `uD` = squash, lean, turn, pivot height, `uUV` = part of the picture):

```glsl
#version 300 es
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

Two blend modes. `over`: normal premultiplied. `darken`: `blendFuncSeparate(ZERO, ONE_MINUS_SRC_ALPHA, ZERO, ONE)`: it darkens what is already painted in the off-screen picture and leaves empty pixels empty. A scoop draws its own blurred silhouette in this mode (lower left, 20 % larger, mip level 4.3) before it draws itself, so it casts a soft shadow on the scoops and the vessel behind it and on nothing else.

Fragment shaders, complete:

```js
const FS = {
  plain: 'uniform sampler2D uT; uniform float uA, uAO; void main(){ vec4 c = texture(uT, v); c.rgb *= mix(uAO, 1., smoothstep(0., .46, 1. - l.y)); o = c * uA; }',
  shadow: 'uniform sampler2D uT; uniform float uA, uL; void main(){ float a = 0.; for (int i = 0; i < 4; i++) a += textureLod(uT, v + (vec2(i & 1, i >> 1) - .5) * .05, uL).a; vec2 e = smoothstep(vec2(-.1), vec2(.02), v) * smoothstep(vec2(1.1), vec2(.98), v); o = vec4(0, 0, 0, a * .25 * uA * e.x * e.y); }',
  sauce: 'uniform sampler2D uT, uM; uniform float uF, uA, uAO; void main(){ vec4 c = texture(uT, v); float t = texture(uM, v).r, k = smoothstep(uF, uF - .035, t), e = smoothstep(uF - .11, uF - .02, t) * step(uF, 1.02); c.rgb *= mix(uAO, 1., smoothstep(0., .46, 1. - l.y)); c.rgb = mix(c.rgb, c.rgb * .72 + c.a * .16, e); o = c * k * uA; }',
  piece: 'uniform sampler2D uT, uM; uniform float uI, uA; void main(){ if (abs(texture(uM, v).r * 255. - uI * 5.) > 2.5) discard; o = texture(uT, v) * uA; }',
  tub: 'uniform sampler2D uT, uM; uniform vec3 uC, uC2; uniform float uA, uN; void main(){ vec4 c = texture(uT, v); vec3 k = c.rgb / max(c.a, .004); float m = smoothstep(.2, .36, k.r - k.b), L = dot(k, vec3(.3, .59, .11)) / .70; float x = clamp((v.x - .5) / .412, -1., 1.), s = sqrt(1. - x * x), y = (v.y - (.565 + .194 * s)) / .16 + .5; float q = y > 0. && y < 1. ? texture(uM, vec2(asin(x) / 1.5 + .5, y)).a : 0.; vec3 t = mix(uC, uC2, q * uN) * mix(L, 1., .25) * mix(.8, 1., s); o = vec4(mix(k, t, m) * c.a, c.a) * uA; }',
  fill: 'uniform sampler2D uT, uM, uF; uniform float uY, uA; void main(){ float m = texture(uT, v).a, w = .5 + .035 * sin(v.y * 21.) + .02 * sin(v.y * 47. + 1.); vec2 q = vec2(.5 + (v.x - .5) * .66, .36 + (v.y - .1) * .74); vec4 a = texture(uM, q), b = texture(uF, q); vec3 k = mix(a.rgb / max(a.a, .01), b.rgb / max(b.a, .01), smoothstep(w - .012, w + .012, v.x)); float x = (v.x - .5) / .44; k *= mix(.5, 1., sqrt(max(0., 1. - x * x))) * mix(1., .68, smoothstep(.1, .5, v.y)); o = vec4(k, 1.) * m * smoothstep(uY, uY + .014, v.y) * uA; }',
  shape: `uniform vec4 uC, uC2; uniform vec2 uP; uniform float uK, uB, uW;
void main(){ vec2 p = (l - .5) * uP; float r = uP.x * .5 - 2. - uB, a;
  if (uK < .5) { a = 1. - smoothstep(-uB - .8, uB + .8, length(p) - r); o = vec4(uC.rgb, 1.) * uC.a * a; }
  else if (uK < 1.5) { a = 1. - smoothstep(-.8, .8, abs(length(p) - r + uW * .5) - uW * .5); o = vec4(uC.rgb, 1.) * uC.a * a; }
  else if (uK < 2.5) { a = 1. - smoothstep(.1, 1., length(p / (uP * .5))); o = vec4(uC.rgb, 1.) * uC.a * a * a; }
  else if (uK < 3.5) { float d = length(p) - r; vec2 n = p / r; a = 1. - smoothstep(-1., .8, d); vec3 k = uC.rgb * (.72 + .5 * clamp(.5 + n.x * .4 - n.y * .7, 0., 1.)) + .5 * smoothstep(.35, .1, length(n - vec2(.3, -.38))); o = vec4(k, 1.) * uC.a * a; }
  else { float w = uP.x / 5.2, y = l.y * uP.y, b = uP.y - w - 2., q = (mix(.6, 1., smoothstep(b - w * 2.6, b, y)) + 1.5 * exp(-y / (w * .8))) * w; float d = y > b ? length(vec2(p.x, y - b)) - w : abs(p.x) - q; a = 1. - smoothstep(-1., .8, d); float n = clamp(p.x / max(q, 1.), -1., 1.); vec3 k = uC.rgb * (.74 + .34 * sqrt(1. - n * n)) + .55 * smoothstep(.22, .05, abs(n - .38)) * smoothstep(b - w, b - w * .2, y) * smoothstep(b + w * .5, b, y); o = vec4(k, 1.) * uC.a * a * smoothstep(0., 3., y); } }`,
  stream: 'uniform vec3 uC; uniform float uS; void main(){ float w = mix(.62, .3, pow(l.y, .4)), c = .5 + .07 * sin(l.y * 7. - uS * 11.) * l.y, x = (l.x - c) / (w * .5), a = smoothstep(1., .84, abs(x)), n = sqrt(max(0., 1. - x * x)); vec3 k = uC * (.5 + .62 * n) + .55 * smoothstep(.2, .05, abs(x - .36)); o = vec4(k, 1.) * a; }',
  copy: 'uniform sampler2D uT; uniform float uA; void main(){ o = texture(uT, vec2(v.x, 1. - v.y)) * uA; }',
  mist: `uniform float uS, uA; float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec2 p = l * vec2(5., 3.); p.y -= uS * .22; p.x += sin(uS * .13) * .3; float q = n(p) * .55 + n(p * 2.1 + 7. - vec2(0, uS * .1)) * .3 + n(p * 4.3 + 3.) * .15; vec2 c = (l - vec2(.5, .42)) * vec2(2.1, 2.); float m = smoothstep(1., .1, length(c)); o = vec4(1) * smoothstep(.42, .85, q) * m * uA; }`,
};
```

`shape` with `uK` 0 is a disc, 1 a ring, 2 a soft shadow, 3 a glossy drop, 4 a run of melted ice cream with a thick root and a round end. `tub` recolours the stripe of the paper tub to the page's partner colour and wraps the logo round it. `fill` pours the first two flavours into the glass coupe, side by side.

## 7. Where things sit

Unit = width of the paper tub, x from its middle, y up from the table. A slot is `[x, foot, width]`, listed from back to front.

```js
export const VESSEL = {
  tub: { w: 1, rim: { y: .488, a: .442, b: .126 }, shade: [0, .035, .40, .075], ao: .52, slots: [[[0, .30, .70]], [[-.185, .40, .57], [.165, .30, .61]], [[-.215, .455, .54], [.215, .445, .54], [-.005, .285, .60]]] },
  cone: { w: .56, rim: { y: .945, a: .237, b: .02 }, shade: [0, .02, .10, .03], ao: .7, slots: [[[0, .885, .585]], [[0, .885, .585], [.012, 1.215, .55]], [[0, .885, .585], [.012, 1.215, .55], [-.008, 1.53, .51]]] },
  bowl: { w: 1, rim: { y: .446, a: .42, b: .234 }, shade: [0, .03, .34, .07], ao: .55, slots: [[[0, .205, .72]], [[-.19, .31, .57], [.165, .20, .61]], [[-.21, .36, .54], [.21, .35, .54], [0, .175, .60]]] },
  coupe: { w: .86, rim: { y: .87, a: .368, b: .059 }, shade: [0, .055, .24, .05], ao: .84, slots: [[[0, .765, .60]], [[-.155, .775, .47], [.155, .765, .48]], [[-.165, .775, .45], [.165, .77, .45], [0, 1.045, .47]]] },
};
```

The whole ice cream is scaled so that it always fits: `fit = clamp(max / height, .2, 1.12)`, eased at rate 4.2 per second, where `height` is the top of the highest slot plus the last touches.

Paint order: vessel back, glass filling, scoops from back to front (each: shadow on the others, scoop, sauce, toppings; the wafer goes just before the front scoop, cream, cherry and mint just after it), vessel front, runs of melted ice cream, scoops that are more than .2 above their place, thread of sauce, drops. Then on the screen: table shadow, this picture, cold air, wheel.

Pointer parallax: a layer of depth d moves by `pointer × d × .016` units, back layer −.6, front layer 1.

## 8. Physics, complete

Scoops are stiff: springs around 5 Hz, well damped, stepped at 240 Hz. A flight is a plain throw: the time is chosen from the distance (.55 to .85 s), the speed follows from it, so the scoop always arrives exactly on its slot.

```js
addScoop(id, from) { // from = { x, y, s } on the page, in CSS pixels
    const s = { id, tone: TONE['f-' + id], x: 0, y: 0, s: .5, ox: 0, oy: 1.6, vx: 0, vy: 0, rot: 0, vr: 0, sq: 0, vsq: 0, lean: 0, vlean: 0, k: 1, k0: 1, air: true, fresh: true, sauce: null, crunch: [], age: 0 };
    this.scoops.push(s); this.place(); s.x = s.tx; s.y = s.ty; s.s = s.ts;
    if (from) {
      const K = this.ice.U * this.fit, X = this.ice.cx + s.x * K, Y = this.ice.base - s.y * K, T = clamp(.5 + Math.hypot(from.x - X, from.y - Y) / 2600, .55, .85);
      s.k0 = s.k = from.s / (s.s * K); s.ox = (from.x - X) / K; s.oy = (Y - from.y) / K - s.s * s.k * .45; s.vx = -s.ox / T; s.vy = (-s.oy + .5 * G * T * T) / T; s.T = T; s.rot = .5; s.vr = -.5 / T;
    }
    if (this.sauceOn) s.sauce = { id: this.sauceOn, f: -.6, go: true }; for (const c of this.crunchOn || []) s.crunch.push(this.sprinkle(c, .5)); sfx.whoosh(); return s;
  }
  sprinkle(id, delay = 0) { const L = PIECES['t-' + id], big = id === 'fruit'; return { id, L, on: true, still: false, p: L.map((q, i) => ({ q, y: 1.15 + delay * 3 + (big ? i * .28 : Math.random() * 1.5 + (1 - q[2]) * .3), v: 0, r: (Math.random() - .5) * 5, vr: 0, x: (Math.random() - .5) * .12, down: false })) }; }
  land(s) {
    const hit = Math.min(4.2, -s.vy); s.oy = 0; s.ox = 0; s.vx = 0; s.vy = 0; s.air = false; s.k = 1; s.vr = 0; s.vsq += hit * 1.25; this.ves.vsq += hit * .34; const n = s.fresh ? 11 : 4;
    for (const q of this.live()) if (q !== s && !q.air) { q.vsq += hit * .22; q.vlean += Math.sign(q.x - s.x || .5) * hit * .16; }
    for (let i = 0; i < n; i++) this.drops.push({ x: s.x + (Math.random() - .5) * s.s * .8, y: s.y + s.s * .12, vx: (Math.random() - .5) * 2.6, vy: 1 + Math.random() * 1.9, r: .006 + Math.random() * .014, c: s.tone, t: 0 });
    sfx.plop(clamp(hit / 3.4, .35, 1)); if (s.fresh) { s.fresh = false; this.on.land?.(s.id); }
  }
  step(dt) {
    this.t += dt; const v = VESSEL[this.ves.id], ease = 1 - Math.exp(-dt * 9);
    this.px = mix(this.px, this.mx, 1 - Math.exp(-dt * 5)); this.py = mix(this.py, this.my, 1 - Math.exp(-dt * 5)); this.fit = mix(this.fit, this.target(), 1 - Math.exp(-dt * 4.2)); this.shake = Math.max(0, this.shake - dt * 1.5);
    for (let i = 0; i < 3; i++) this.bandC[i] = mix(this.bandC[i], this.bandTo[i], 1 - Math.exp(-dt * 3));
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const V = this.ves; V.vx += (-V.x * 150 - V.vx * 21) * h; V.x += V.vx * h; V.rot = clamp(-V.vx * .02, -.2, .2); V.vsq += (-V.sq * 1500 - V.vsq * 34) * h; V.sq += V.vsq * h;
      if (this.gone) { const q = this.gone; q.vx -= 15 * h; q.x += q.vx * h; q.rot = clamp(-q.vx * .03, 0, .3); if (q.x < -3.4) this.gone = null; }
      for (const s of this.scoops) {
        if (s.air) { s.vy -= G * h; s.ox += s.vx * h; s.oy += s.vy * h; s.rot += s.vr * h; if (s.T) { s.age += h; s.k = mix(s.k0, 1, clamp(s.age / (s.T * .75))); } if (!s.out && s.oy <= 0 && s.vy < 0) this.land(s); }
        else { s.rot += (0 - s.rot) * Math.min(1, h * 14); s.ox += (0 - s.ox) * Math.min(1, h * 16); }
        s.vsq += (-(s.sq - this.warm * .035) * 1050 - s.vsq * 25) * h; s.sq += s.vsq * h; s.vlean += (-s.lean * 900 - s.vlean * 17) * h; s.lean += s.vlean * h;
      }
      for (const f of this.fin) { if (f.out) { f.v -= G * h; f.y += f.v * h; f.x -= .7 * h; f.rot += f.vr * h; } else if (!f.down) { f.v -= G * h; f.y += f.v * h; if (f.y <= 0) { f.y = 0; f.down = true; f.vsq = 1.3; const t = this.top(); if (t) t.vsq += .5; sfx.plop(.4); } } f.vsq += (-f.sq * 1000 - f.vsq * 20) * h; f.sq += f.vsq * h; }
    }
    for (const s of this.live()) { s.x = mix(s.x, s.tx, ease); s.y = mix(s.y, s.ty, ease); s.s = mix(s.s, s.ts, ease); }
    this.scoops = this.scoops.filter((s) => !(s.out && s.oy < -3.5)); this.fin = this.fin.filter((f) => !(f.out && f.y < -4));
    // sauce: the thread goes from scoop to scoop, and each picture opens along the way the sauce runs
    const p = this.pour;
    if (p) {
      p.t += dt; const each = .42, i = Math.floor((p.t - .2) / each), s = p.list[clamp(i, 0, p.list.length - 1)]; if (s) { const x = s.x; p.x = p.x === null ? x : mix(p.x, x, 1 - Math.exp(-dt * 13)); p.s = s; }
      p.list.forEach((q, k) => { if (!q.sauce && !q.out && p.t > .2 + k * each) q.sauce = { id: p.id, f: 0, go: true }; }); if (p.t > .2 + p.list.length * each + .35) this.pour = null;
    }
    for (const s of this.scoops) { if (s.sauce) { const q = s.sauce; q.f = q.f < 0 ? q.f + dt : Math.min(1.08, q.f + dt * (q.f < .45 ? .95 : mix(.95, .16, clamp((q.f - .45) / .55)))); } if (s.old) { s.old.f -= dt * 2.4; if (s.old.f <= 0) s.old = null; } }
    // toppings: every piece falls by itself
    for (const s of this.scoops) for (const c of s.crunch) {
      if (c.still || s.fresh) continue; let all = true; c.t = (c.t || 0) + dt;
      for (const q of c.p) { if (q.down) continue; all = false; q.v -= G * dt * (c.on ? .85 : 1); q.y += q.v * dt; q.r += q.vr * dt; if (!c.on) q.x += q.vx * dt; if (c.on && q.y <= 0) { if (q.v < -1.5) { q.y = 0; q.v *= -.2; if (Math.random() < .3) sfx.grain(); } else { q.y = 0; q.r = 0; q.x = 0; q.down = true; } } else if (c.on) { const k = clamp(q.y / .5); q.r *= 1 - (1 - k) * Math.min(1, dt * 14); q.x *= 1 - (1 - k) * Math.min(1, dt * 14); } }
      if (c.on && all) c.still = true;
    }
    for (const s of this.scoops) s.crunch = s.crunch.filter((c) => c.on || c.t < 1.1);
    for (const d of this.drops) { d.t += dt; d.vy -= G * dt; d.x += d.vx * dt; d.y += d.vy * dt; } this.drops = this.drops.filter((d) => d.t < .9 && d.y > -.1);
    // two flavours fill the glass
    this.fillY = mix(this.fillY, this.ves.id === 'coupe' && this.live().some((s) => !s.air) ? .135 : .62, 1 - Math.exp(-dt * 3.4));
    // it gets warmer: drops run down the outside, and go back when something new cools it
    const want = this.ves.x > .1 || !this.live().length ? 0 : Math.floor(this.warm * 4.99);
    if (this.drips.length < want && !this.live().some((s) => s.air)) { const L = this.live(), k = [-.31, .2, -.06, .37][this.drips.length % 4], s = L.reduce((a, b) => Math.abs(b.x - k * v.rim.a) < b.s * .42 ? b : a); this.drips.push({ k, c: s.tone, len: 0, max: .08 + Math.random() * .15, w: .022 + Math.random() * .012 }); }
    this.drips.forEach((d, i) => { d.len = i < want ? mix(d.len, d.max, 1 - Math.exp(-dt * .5)) : d.len - dt * .5; }); this.drips = this.drips.filter((d) => d.len > -.01);
  }
```

Landing: `vsq += hit × 1.25` for the scoop, `× .34` for the vessel, `× .22` and a push sideways for the neighbours, eleven drops in the colour of the flavour, a soft thud, and `page.show()` in that flavour's colour. Changing the vessel gives every scoop an upward speed of about 3 and slides the vessels underneath while they are in the air.

## 9. The wheel

24 items, 15° apart, endless. `pos` is a float, `goal` where it wants to go (`pos += (goal − pos)(1 − e^(−11 dt))`).

- **Wide screen:** radius `.68 H`, centre off the right edge, item in front at 9 o'clock; the words stand to the right of the porthole, inside the wheel. The disc is white at 24 %.
- **Phone:** the wheel lies at the bottom, item in front at 12 o'clock, words under the porthole, then the five group buttons, then *Surprise me* and *Order*. Items more than two steps away fade out.
- Neighbours are pushed aside to make room for the porthole: `e = d + sign(d) × .42 × (1 − e^(−1.7|d|))`. Size is a bell curve over the distance, from `.105 H` to 1.5 × the porthole's radius.
- What is already on the ice cream has a dark plate behind it; the porthole's ring gets thicker.
- Drag turns it around its real centre with inertia (`goal = round(pos + v × .2)`); scroll adds `delta / 105` and snaps 130 ms after the last event; click an item to bring it forward; 1 to 5 jump to the groups; Enter adds or takes off.
- Every step clicks (if the sound is on) and slides the name in from the side the wheel turns from, 16 px in 260 ms.

Rules when something is tapped:

```js
function toggle(it, from) {
  if (!ready) return; touchIdle(); pulse = 1; const g = it.group;
  if (g === 'vessel') { if (cup.vessel === it.id) return scene.shiver(); cup.vessel = it.id; scene.setVessel(it.id); return refresh(); }
  if (g === 'scoop') {
    if (has(it)) { cup.scoop = cup.scoop.filter((x) => x !== it.id); scene.removeScoop(it.id); if (!cup.scoop.length) { cup.sauce = null; cup.crunch = []; cup.finish = []; scene.setSauce(null); scene.setCrunch([]); scene.setFinish([]); } else { const f = item('scoop', cup.scoop[cup.scoop.length - 1]); page.show(f[lang][0], f.page, f.word); scene.bandTo = hex(f.band); } return refresh(); }
    if (cup.scoop.length >= 3) { scene.shiver(); return say(t().full.scoop); }
    cup.scoop.push(it.id); scene.addScoop(it.id, from || { x: geo.px, y: geo.py, s: thumbWidth(it) }); return refresh();
  }
  if (!cup.scoop.length) return say(t().empty);
  if (g === 'sauce') { cup.sauce = cup.sauce === it.id ? null : it.id; scene.setSauce(cup.sauce); return refresh(); }
  if (has(it)) cup[g] = cup[g].filter((x) => x !== it.id); else { if (cup[g].length >= groupOf(g).max) { scene.shiver(); return say(t().full[g]); } cup[g].push(it.id); }
  g === 'crunch' ? scene.setCrunch(cup.crunch) : scene.setFinish(cup.finish); refresh();
}
```

*Surprise me* spins one full turn in 4.7 s (`1 − (1 − t)^3.2`) and stops on the last thing it adds. Timing: old scoops jump out at 0, new vessel at .18 s, scoops every .5 s from .75 s, sauce 1.25 s after the last one, toppings 1.5 s later, last touch 1 s later.

## 10. Warmth

`idle` counts the seconds since the last touch. After 5 s `warm` climbs from 0 to 1 in 70 s; any touch pulls it back to 0 at rate 3.2 per second. It drives the thermometer (−14 to −5 °C, the digits melt too: `YEAR` 1979 + 62 × warm), the wallpaper, the slump of the scoops (3.5 %) and up to four runs of melted ice cream over the rim.

## 11. Words

```js
// Words of the page, English and French.
export const COPY = {
  en: { title: 'Froufroid: build an ice cream before it melts', lead: 'Three scoops, one sauce, and nine minutes to finish it.', temp: 'and rising', groups: { vessel: 'Vessel', scoop: 'Scoops', sauce: 'Sauce', crunch: 'Crunch', finish: 'Last touch' }, tiny: { vessel: 'Vessel', scoop: 'Scoops', sauce: 'Sauce', crunch: 'Crunch', finish: 'Finish' }, add: 'Add', off: 'Take off', take: 'Use this', taken: 'In use', free: 'included', surprise: 'Surprise me', order: 'Order', full: { scoop: 'Full. Tap a flavour you already have to take it off.', crunch: 'Two kinds of crunch is the limit. Take one off first.', finish: 'That is plenty of last touches. Take one off first.' }, empty: 'It needs at least one scoop.', lang: 'FR', langLabel: 'Passer en français', soundOn: 'Turn the sound on', soundOff: 'Turn the sound off', wheel: 'Everything you can add. Use the arrow keys, then Enter.', brr: 'Brrr.', ticket: { no: 'Ticket', by: 'Finish it before', show: 'Show this at the counter.', again: 'Start another', back: 'Keep building', total: 'Total' }, scoops: (n) => n === 1 ? '1 scoop' : n + ' scoops', noGL: 'This page draws with WebGL 2, which this browser does not offer.' },
  fr: { title: 'Froufroid : compose ta glace avant qu’elle fonde', lead: 'Trois boules, un nappage, et neuf minutes pour la finir.', temp: 'et ça monte', groups: { vessel: 'Contenant', scoop: 'Boules', sauce: 'Nappage', crunch: 'Croquant', finish: 'Touche finale' }, tiny: { vessel: 'Contenant', scoop: 'Boules', sauce: 'Nappage', crunch: 'Croquant', finish: 'Final' }, add: 'Ajouter', off: 'Retirer', take: 'Prendre', taken: 'Choisi', free: 'compris', surprise: 'Surprends-moi', order: 'Commander', full: { scoop: 'Complet. Touche un parfum déjà posé pour l’enlever.', crunch: 'Deux croquants, pas plus. Enlèves-en un d’abord.', finish: 'Ça fait assez de touches finales. Enlèves-en une d’abord.' }, empty: 'Il faut au moins une boule.', lang: 'EN', langLabel: 'Switch to English', soundOn: 'Mettre le son', soundOff: 'Couper le son', wheel: 'Tout ce que tu peux ajouter. Flèches du clavier, puis Entrée.', brr: 'Brrr.', ticket: { no: 'Ticket', by: 'À finir avant', show: 'Montre-le au comptoir.', again: 'En refaire une', back: 'Continuer', total: 'Total' }, scoops: (n) => n === 1 ? '1 boule' : n + ' boules', noGL: 'Cette page dessine avec WebGL 2, que ce navigateur ne propose pas.' },
};
export const money = (v, lang) => lang === 'fr' ? v.toFixed(2).replace('.', ',') + ' €' : '€' + v.toFixed(2);
```

## 12. Style sheet, the parts that matter

```css
:root{--ink:#2a130c}
*{box-sizing:border-box;margin:0}
html,body{height:100%;overflow:hidden;overscroll-behavior:none}
body{background:#e2f3f1;color:var(--ink);font:500 16px/1.35 "Familjen Grotesk",system-ui,sans-serif;-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}
button:focus-visible,#wheel:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
#wheel:focus{outline:0}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#page,#ice,#touch{position:fixed;inset:0}
#ice{width:100%;height:100%;display:block;pointer-events:none}
.sheet{position:absolute;inset:0;overflow:hidden;contain:strict}
.row{position:absolute;left:0;font-family:"Climate Crisis";line-height:.757;white-space:pre;height:.757em;will-change:transform}
.row::first-line{line-height:.757}
#touch{left:calc(var(--ix) - var(--iu)*.55);top:calc(var(--ib) - var(--iu)*1.3);width:calc(var(--iu)*1.1);height:calc(var(--iu)*1.32);right:auto;bottom:auto;cursor:pointer}

header{position:fixed;left:clamp(18px,2.6vw,40px);right:clamp(18px,2.6vw,40px);top:clamp(16px,3.2vh,30px);display:flex;align-items:flex-start;gap:26px;pointer-events:none}
.logo{font:400 clamp(21px,2.1vw,31px)/1 "Climate Crisis";font-variation-settings:"YEAR" 2005;letter-spacing:-.01em;opacity:0}
.named .logo{opacity:1}
.lead{max-width:25ch;line-height:1.25;margin-top:1px}
.tools{margin-left:auto;display:flex;gap:8px;pointer-events:auto}
.tools button{width:44px;height:44px;border-radius:50%;background:#fff;font-weight:700;font-size:14px;display:grid;place-items:center;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
.tools button:hover{transform:scale(1.08)}
.tools svg{width:22px;height:22px;fill:currentColor}
.tools .wave,.tools .mute{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round}
#sound[aria-pressed=false] .wave,#sound[aria-pressed=true] .mute{display:none}

.temp{position:fixed;left:clamp(18px,2.6vw,40px);top:15.5vh;pointer-events:none;line-height:1.1}
.temp b{display:block;font:400 clamp(20px,2.3vw,34px)/1 "Climate Crisis";white-space:nowrap;margin-bottom:6px}

#wheel{position:fixed;left:calc(var(--dx) - var(--dr) - var(--pr));top:0;right:0;bottom:0;cursor:grab;touch-action:none}
#wheel:active{cursor:grabbing}
#wheel [role=option]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);pointer-events:none}
.pick{position:fixed;pointer-events:none}
.pick .do{pointer-events:auto}
.side .pick{left:calc(var(--px) + var(--pr) + 22px);right:26px;top:var(--py);transform:translateY(-50%)}
.kind{font-weight:600}
.kind b{font-weight:700;margin-left:4px}
.pick h2{font:400 clamp(21px,2.05vw,31px)/1.02 "Climate Crisis";font-variation-settings:"YEAR" 1996;margin:5px 0 7px;letter-spacing:-.01em;overflow-wrap:anywhere;text-wrap:balance}
.note{line-height:1.25;max-width:24ch}
.do,#order{display:inline-flex;align-items:center;gap:12px;background:var(--ink);color:#fff;border-radius:99px;padding:0 20px;height:52px;font-weight:600;font-size:17px;white-space:nowrap;transition:transform .25s cubic-bezier(.3,1.6,.5,1),background .2s,color .2s,box-shadow .2s}
.do{margin-top:16px}
.do b,#order b{font-weight:500;opacity:.78}
.do.off{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 2.5px var(--ink)}
.do:hover,#order:hover,#surprise:hover{transform:scale(1.045)}
.do:active,#order:active,#surprise:active{transform:scale(.96)}

.cup{position:fixed;display:flex;gap:6px}
.cup button{background:#ffffff4d;border-radius:16px;padding:8px 14px 9px;text-align:left;line-height:1.15;transition:background .25s,color .25s}
.cup span{display:block;font-weight:600;font-size:15px}
.cup b{font-weight:500;font-size:14px}
.cup .tiny{display:none}
.cup .full{background:#fff}
.cup .here{background:var(--ink);color:#fff}
.bar{position:fixed;display:flex;gap:8px}
#surprise{height:52px;padding:0 20px;border-radius:99px;background:#fff;font-weight:600;font-size:17px;white-space:nowrap;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
.side .cup{left:clamp(18px,2.6vw,40px);bottom:clamp(14px,3vh,28px)}
.side .bar{left:calc(var(--px) - 8px);bottom:clamp(14px,3vh,28px);transform:translateX(-100%)}
.msg{position:fixed;left:var(--ix);bottom:calc(100% - var(--ib) + var(--iu)*.02);translate:-50% 0;background:var(--ink);color:#fff;border-radius:16px;padding:11px 18px;font-weight:600;line-height:1.2;max-width:min(34ch,86vw);text-align:center;opacity:0;pointer-events:none;transition:opacity .25s}
.msg.on{opacity:1}

/* phone: the wheel lies at the bottom, the words sit inside it */
body:not(.side) .lead{display:none}
body:not(.side) .temp{top:calc(clamp(16px,3.2vh,30px) + 34px)}
body:not(.side) .temp b{font-size:17px;margin-bottom:2px}
body:not(.side) .temp span{font-size:14px}
body:not(.side) #wheel{left:0;top:calc(var(--py) - var(--pr))}
body:not(.side) .pick{left:20px;right:20px;top:calc(var(--py) + var(--pr) + 8px);display:grid;grid-template-columns:1fr auto;column-gap:14px;align-items:center}
body:not(.side) .kind{grid-column:1;font-size:14px;line-height:1.1}
body:not(.side) .pick h2{grid-column:1;font-size:clamp(17px,5.1vw,26px);line-height:.98;margin:2px 0 3px}
body:not(.side) .note{grid-column:1;font-size:14.500px;line-height:1.12;max-width:none}
body:not(.side) .do{grid-column:2;grid-row:1/4;margin:0;height:50px;padding:0 17px;font-size:16px;gap:9px}
body:not(.side) .cup{left:12px;right:12px;bottom:calc(var(--foot) + 57px);gap:5px;justify-content:space-between}
body:not(.side){--foot:calc(max(10px,env(safe-area-inset-bottom)) + 50px)}
body:not(.side) .cup button{flex:1 1 auto;padding:5px 7px 6px;border-radius:12px;min-height:44px;text-align:center}
body:not(.side) .cup span{display:none}
body:not(.side) .cup .tiny{display:block}
body:not(.side) .cup .tiny,body:not(.side) .cup b{font-size:13px;line-height:1.2;white-space:nowrap}
body:not(.side) .bar{left:12px;right:12px;bottom:var(--foot);gap:7px}
body:not(.side) .bar button{flex:1;height:50px;padding:0 12px;justify-content:center;font-size:16px}
```

Keep the bottom right corner (200 × 46 px) free. Phone layout switches on when the window is taller than it is wide.

## 13. Sound

Off until the visitor turns it on. All synthesised: a landing is a sine from 190 to 62 Hz plus a low noise burst; pouring is filtered noise that slowly gets darker; every third piece of a topping makes a 30 ms grain between 3 and 7 kHz; the wheel ticks at 1.5 kHz; the shiver is nine short noise bursts in .4 s.

## 14. Access

The wheel is a `listbox` with 24 real options and `aria-activedescendant`; messages are a polite live region; every button has a name in both languages; the ticket is a `dialog` that closes with Escape. Focus rings are 3 px of ink. With reduced motion the start and the ticket do not animate.

## 15. Check before you say it is done

- Add three scoops quickly, one after the other: each flies, lands and melts the page in turn, nothing jumps.
- Change the vessel while a scoop is still in the air.
- Pour, change the sauce, pour again: the first one draws back up while the second runs down.
- Put cream and the cherry on: the cherry stands on the cream. Take the cream off: it sits on the scoop.
- Take the last scoop off: sauce, toppings and last touches leave with it.
- Wait a minute, then touch the wheel: everything freezes again within a second.
- 390 × 844, 375 × 667, 844 × 390 and 1440 × 900, in English and French: no text is cut, nothing covers the porthole.
- The frame time stays under 16 ms while the page melts and 138 pieces fall at once.
