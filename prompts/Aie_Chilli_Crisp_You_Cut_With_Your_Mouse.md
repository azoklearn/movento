Build **Aïe**, a crunchy chilli oil. "Aïe" is French for ouch and is said like "eye": so the two dots of the ï are eyes, and they look at you. The idea behind everything: **you make it yourself, and it hurts. You cut, you fry, you choose how much pain you want, the page starts to sweat, and milk puts the fire out. All of it is seen from straight above, like a recipe video, in hard sunlight and flat, loud colours: sky blue, egg yellow, iron, orange, milk.**

What the visitor sees and does:

1. **The first seconds.** White enamel trays with a red rim stand on a blue table: an A, an I, an E, and two round ones above the I. 220 chillies rain out of the sky into the letters and really pile up, while the camera backs away. Last of all two thick slices of chilli, a peppercorn in the middle of each, drop into the round trays: eyes. They follow the pointer.
2. **Touch it.** The pointer ruffles the pile. A click is a fist on the table: a wave runs out from there and everything jumps.
3. **Cut.** The scroll throws the chillies into the air and the camera travels down the table to a yellow one. Six big ones hang there, and the pointer is a knife. Where it passes they come apart, along that very stroke and at its angle: flesh, ribs, seeds. Seeds and drops of juice fly. The headline is cut in two as well. Scroll on, and the rest falls into rings.
4. **Wait.** The rings fall into a wok over a blue gas flame, then garlic, then sesame. Hold the button, or the wok itself: the flame grows, the oil boils and turns red, the garlic turns gold. Let go in time: "Perfect. Don't touch anything." Too long: "That's charcoal." and a new batch.
5. **Choose your pain.** The camera dives into the oil. Out of the red comes a jar, is filled, and gets its lid. Aïe, Aïe aïe, Aïe aïe aïe: 1,500, 15,000, 80,000 Scoville. The label writes it out, its eyes redden and squeeze shut, the orange page turns dark red, the air shimmers, and drops of sweat run down the screen.
6. **Milk. Not water.** Milk runs down the whole window. Silence. Two slices of chilli float in it and look at you.
7. **Better now?** A slice of cucumber lands on each eye. "No, more milk" pours another one.

It must run at a steady 60 fps on a laptop: 9 to 20 draw calls, at most 390,000 triangles with the shadow (half of that on a phone, where the rings are simpler). Never fake motion with a low frame rate, an image sequence or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no physics engine, no model files, no environment map.

Files: `index.html`, `css/style.css`, `js/main.js` (scroll, camera, scenes, hands), `js/light.js`, `js/chilli.js` (the whole chilli), `js/trays.js` (letters and table), `js/rain.js` (the fall), `js/slices.js` (any piece of a chilli), `js/cut.js` (the knife), `js/pan.js`, `js/small.js` (peppercorns, seeds, sesame, drops, garlic), `js/jar.js`, `js/mark.js` (the name as a flat drawing), `js/milk.js`, `js/lens.js`, `js/copy.js`, `js/sound.js`, `js/pace.js`.

One canvas, `position: fixed`, full screen, behind the text. The page is ordinary HTML: six sections with a sticky stage of 100 svh each, 160, 240, 240, 320, 190 and 120 svh high. Everything advances from one `tick(dt)`, `dt` capped at 50 ms. One unit is the length of a chilli; y is up; the lens is 28°.

Names used by the excerpts of `main.js` below (`$` and `$$` are `querySelector` and `querySelectorAll` as an array, `root` the html element):

```js
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, S = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, near = (r, dt) => 1 - Math.exp(-dt * r), R = Math.random, rr = (a, b) => a + (b - a) * R(), fr = (x) => x - Math.floor(x), h = (i, k) => fr(Math.sin(i * 53.7 + k * 91.3) * 43758.5453);
let lang = Q.get('lang') || (/^fr/i.test(navigator.language) ? 'fr' : 'en'); if (!COPY[lang]) lang = 'en'; const C = () => COPY[lang], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOV = 28, TF = Math.tan(FOV * RAD / 2), LONG = [1.6, 2.4, 2.4, 3.2, 1.9, 1.2], START = LONG.map((_, i) => LONG.slice(0, i).reduce((a, b) => a + b, 0)), GOTO = [0, 1.75, 4.15, 8.12, 9.95, 11.7], RINGS = 104, [, s1, s2, s3, s4, s5] = START, BATH = 9.46;
let r, lens, data, scene, dark, cam, sun, pile, stems, trays, rain, eyes, corn, rings, cut, pan, grains, garlic, jar, milk, W = 1, H = 1, Lh = 1, tall = false, headOn = '', fine = 1, clock = 0, sc = 0, scT = 0, fit = {}, rainT = 0, touch = false, set = -1, heat = 0, heatK = 0, qty = 1, cart = 0, shut = 0, labelE = [], looks = [], fly = [], cukes = [0, 0], extra = -1, sco = 0, dom = {}, marks = 0;
const fry = { k: 0, hold: false, heat: .4, st: -1, re: 9, bad: false, good: false }, v = V3(), w = V3(), AX = V3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qs = new THREE.Quaternion(), inv = new THREE.Matrix4(), ptr = { x: 0, y: 0, on: 0, trail: [], down: false }, eye = [0, 1].map(() => ({ x: 0, z: 0, vx: 0, vz: 0, y: 6, vy: 0, mx: 0, mz: 0 }));
const PLACE = { wide: [[-2.96, 0, 2.05], [.46, 0, 2.05], [2.82, 0, 2.05]], tall: [[0, 0, -.35], [-1.72, 0, 5.25], [.62, 0, 5.25]] }, FLOAT = 1.35, SPOTS = { wide: [[-.80, -.30, 62, 1.12], [-.36, .42, 12, 1.18], [-.16, -.60, -24, 1.10], [.27, .02, 38, 1.20], [.60, .66, -12, 1.12], [.84, -.46, 72, 1.12]], tall: [[-.56, -.52, 74, 1.05], [.06, -.66, 98, 1.05], [.60, -.40, 64, 1.05], [-.28, .42, 108, 1.08], [.40, .50, 80, 1.05]] };
const BG = [['#e8491a', '#ff8433'], ['#d2211b', '#f5472c'], ['#8d0a12', '#c9181a']].map((a) => a.map(lin)), SUN2 = V3(-.52, .62, .59).normalize(), qUp = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -Math.PI / 2), SEED = [.95, .80, .48], JUICE = [.75, .02, .01];
```

`sc` is the scroll in screens, smoothed (`scT` the real one), called `s` below; `s1` to `s5` are the beginnings of the sections, `BATH` the moment the milk covers everything and the scene behind it is changed. `rainT`: seconds since the first chilli was let go (it starts at −1.25). `fry.k`: how cooked, 0 raw, 1 golden, 1.6 burnt. `cukes`: how far each slice of cucumber has come. `ptr`: the pointer and its last tenth of a second. `pile`: the 220 chillies, `stems`: the stalks of the six big ones, `eyes` and `rings`: two sets of `Slices`. `fit`: where the camera stands in each scene, measured from the text. `still`: reduced motion. `tall`: an upright window. `touch`: fingers. `data`: what `load()` returns. `heatK`: the level of pain, softened. `labelE` and `looks`: where the eyes of the label are and where they look; `shut`: how far they are closed. `extra`: how long ago somebody asked for more milk, −1 if nobody did. `fly`: seeds and juice in the air. `dom`: the elements `page()` writes to. `count()`, `price()` and `basket()` write the number of cuts, the button and the basket.

What the two scenes are made of (`scene` is the table, `jar.scene` the jar; `dark` and `jar.dark` hold what throws a shadow):

```js
scene = new THREE.Scene(); dark = new THREE.Scene(); cam = new THREE.PerspectiveCamera(FOV, 1, .3, 90); sun = new Shadow(small ? 1024 : 2048); pile = new Pile(m.n, soft, m.cells); stems = new Pile(6, soft, m.cells, true); stems.end = function () { this.g.instanceCount = this.i; this.mesh.visible = this.dark.visible = this.i > 0; this.S.needsUpdate = true; this.flush(); }; trays = new Trays(m, full, empty, scene, dark); trays.table.scale.set(90, 1, 120); rain = new Rain(m, pile); eyes = new Slices(2); corn = new Corns(2); rings = new Slices(RINGS + 60, !small); cut = new Cut(); pan = new Pan(RINGS, scene, dark, small ? 420 : 760); grains = new Grains(420); garlic = new Garlic(20); milk = new Milk(scene, dark); for (const x of [pile, stems, eyes, corn, rings, grains, garlic]) { scene.add(x.mesh); dark.add(x.dark); } lens = new Lens(r); jar = new Jar(crisp); cut.onhit = (p, N) => splash(p, N);
```

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/aie/` (link to the files or download them into the same paths). 570 KB in all.

| File | What it is |
|---|---|
| `assets/rain.bin` | A length (uint32), a JSON header, then numbers. The header: the three letters with their outlines (`loops`: point and outward normal, in 1/4096; the light that reaches the wall with the tray full, `f`, and empty, `e`), the profile of the rim (`prof`), the places of the round trays (`eyes`), and where to find `shape` (for each chilli: bend, length, girth, start, length of the stem), `start` and `path` (92 frames at 30 a second: x, y, z in 1/4096, then a quaternion in 1/32767; z is up here). `load()` in `trays.js` reads it. |
| `assets/soft.webp` | For each of the 220 chillies, once it lies still, how much light of the sky and of its neighbours reaches every side of it: cells of 26 × 20 points, 16 in a row. |
| `assets/cloth-full.webp`, `cloth-empty.webp` | The same for the floor of the trays and the table around them, with and without chillies. |
| `assets/crisp.webp` | The jar's inside, unrolled: flakes and rings of chilli, garlic, shallot, sesame, in red oil. Tiles sideways. |
| `fonts/titre.woff2` | "Aie Titre", one very fat weight: headlines and figures. |
| `fonts/texte.woff2` | "Aie Texte", variable, 300 – 900: everything else. |

## 3. Light

One sun from the upper left, a real shadow of it, a sky that is only a formula, and one function that lights every material. Colours are linear and written to an ordinary 8-bit target as a square root, with room up to 2.5 (`enc`): dark reds do not band and bright spots can still glow. `lens.js` turns them back.

**`js/light.js`**

```js
// One kitchen, one sun through the window on the left. Its shadows are drawn live; the soft light between things comes from the pictures made with the simulation.
import * as THREE from 'three';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), u = (value) => ({ value });
export const lin = (hex) => { const c = new THREE.Color(); c.setStyle(hex, THREE.SRGBColorSpace); return c; };
export const SUN = V3(-.3489, .6561, -.6691).normalize();
export const L = { uT: u(0), uEye: u(V3(0, 20, 8)), uSunD: u(SUN), uSunC: u(new THREE.Color(2.35, 2.19, 1.88)), uSky: u(new THREE.Color(.624, .72, .832)), uTab: u(lin('#86cdde')), tSh: u(null), uShM: u(new THREE.Matrix4()), uShT: u(1 / 2048), uShK: u(1), uSet: u(0) };
export const HEAD = `precision highp float; precision highp int; precision highp sampler2DShadow;
uniform float uT,uShT,uShK,uSet;uniform vec3 uEye,uSunD,uSunC,uSky,uTab;uniform mat4 uShM;uniform sampler2DShadow tSh;
float h11(float p){return fract(sin(p*127.1)*43758.5453);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
float win(vec3 r,vec3 c,vec3 x,vec3 y,vec2 s,float b){float d=dot(r,c);vec2 p=vec2(dot(r,x),dot(r,y))/max(d,.001);vec2 e=smoothstep(s+b,s-b,abs(p));return d>0.?e.x*e.y:0.;}
// how much of the sun reaches a point: nine soft reads of the shadow picture
float shade(vec3 w,vec3 n){
  vec4 q=uShM*vec4(w+n*.018,1.);vec3 p=q.xyz/q.w*.5+.5;if(p.x<=0.||p.y<=0.||p.x>=1.||p.y>=1.||p.z>=1.)return 1.;p.z-=.0011;
  float s=0.;for(int i=0;i<9;i++){vec2 d=vec2(i%3,i/3)-1.;s+=texture(tSh,vec3(p.xy+d*uShT*1.35,p.z));}return mix(1.,s/9.,uShK);}
// what a wet skin mirrors in direction r; b: how dull it is
vec3 env(vec3 r,float b){
  if(uSet>.5){ // the jar is seen from the side: a tall window on the left, a strip on the right, the red room all around
    vec3 c=mix(uTab*.16,uTab*.62+vec3(.05),smoothstep(-.75-b,.75+b,r.y));c+=uSky*.35*smoothstep(.55-b,1.,r.y);
    vec3 k=vec3(-.6428,.2588,.7209),x=vec3(.7464,0.,.6655),y=vec3(-.1722,.9659,.1932);float d=max(dot(r,k),.01);vec2 q=vec2(dot(r,x),dot(r,y))/d;float bars=(1.-.85*smoothstep(.035+b*.4,.010,abs(q.x)))*(1.-.85*smoothstep(.035+b*.4,.010,abs(q.y-.12)));
    c+=vec3(1.,.97,.91)*5.2*win(r,k,x,y,vec2(.27,.62),.02+b*1.2)*mix(bars,1.,min(b*3.,1.));
    c+=vec3(1.,.93,.86)*2.6*win(r,vec3(.9397,.0,.3420),vec3(-.3420,0.,.9397),vec3(0.,1.,0.),vec2(.09,1.1),.03+b);
    c+=vec3(1.)*1.4*win(r,vec3(0.,.9848,.1736),vec3(1.,0.,0.),vec3(0.,-.1736,.9848),vec2(.9,.30),.05+b);return c;}
  vec3 c=mix(uTab*.30,uSky*.55,smoothstep(-.30-b,.42+b,r.y));
  float bar=1.-.72*smoothstep(.045+b*.3,.012,abs(dot(r,vec3(.8165,0.,-.5774)*-1.)/max(dot(r,vec3(-.4082,.7071,-.5774)),.01)+.02));
  c+=vec3(1.,.97,.90)*6.5*win(r,vec3(-.4082,.7071,-.5774),vec3(.8165,0.,-.5774),vec3(-.4082,-.7071,-.5774),vec2(.30,.46),.03+b*1.3)*mix(bar,1.,min(b*3.,1.));
  c+=vec3(.92,.97,1.)*1.8*win(r,vec3(.8321,.5547,0.),vec3(0.,0.,1.),vec3(-.5547,.8321,0.),vec2(.9,.22),.08+b);
  return c;}
vec4 enc(vec3 c,float a){return vec4(sqrt(clamp(c*.4,0.,1.))*a,a);}
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;
export const OVER = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
export const mat = (vs, fs, uniforms = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...L, ...uniforms }, vertexShader: HEAD + vs, fragmentShader: HEAD + 'out vec4 o;\n' + fs, ...o });
// the shadow picture: only depth, seen from the sun
export class Shadow {
  constructor(n = 2048) {
    const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.t = new THREE.WebGLRenderTarget(n, n, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60); L.tSh.value = d; L.uShT.value = 1 / n;
  }
  aim(x, z, hw, hh, y = 0) { const c = this.c; c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.position.set(x, y, z).addScaledVector(SUN, 30); c.up.set(0, 0, -1); c.lookAt(x, y, z); c.updateProjectionMatrix(); c.updateMatrixWorld(); L.uShM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); }
  draw(r, scene) { r.setRenderTarget(this.t); r.clear(true, true, false); r.render(scene, this.c); }
}
export const DEPTH = 'out vec4 o;void main(){o=vec4(1.);}';
```

## 4. The chilli, the trays, the fall

A chilli is a formula: a spine and a girth. The body, the green cap and the stem are one mesh of about 580 triangles, drawn once for all 220.

**`js/chilli.js`**

```js
// The chilli. One formula gives its spine, one its girth; a whole chilli, a slice and the eyes of the name are the same body with another beginning and another end.
import * as THREE from 'three';
import { mat, u, HEAD, L } from './light.js';
export const FORM = `
float prof(float t){return pow(1.-exp(-max(t,0.)*26.),.75)*(1.-.10*t)*pow(max(1.-pow(max(t,0.),2.7),0.),.74);}
vec3 spine(float t,float b){float x=t-.45;return vec3(x,b*(x*x-.08),0.);}
void bones(float t,float b,out vec3 T,out vec3 N){T=normalize(vec3(1.,2.*b*(t-.45),0.));N=vec3(-T.y,T.x,0.);}
vec3 flat3(vec3 v){return vec3(v.x,v.z,-v.y);}   // the simulation has z up, the page y up
`;
const nor = `vec3 skinN(float t,float a,float b,float R){vec3 T,N;bones(t,b,T,N);float e=.006,d=(prof(t+e)-prof(max(t-e,0.)))/(t<e?t+e:2.*e)*R;vec3 r=N*cos(a)+vec3(0.,0.,1.)*sin(a);return normalize(r-T*clamp(d,-6.,6.));}`;
// colour of the skin, the flesh and the seeds, raw, golden and burnt
export const FOOD = `
vec3 cook3(vec3 a,vec3 b,vec3 c,float k){return mix(mix(a,b,smoothstep(.12,.95,k)),c,smoothstep(1.05,1.7,k));}
vec3 lit(vec3 base,vec3 n,vec3 v,vec3 soft,float sh,float gloss,float occ,float sss){
  float nl=dot(n,uSunD),w=smoothstep(-.45,.75,nl)-max(nl,0.);vec3 c=base*(soft+uSunC*max(nl,0.)*sh)+base*base*uSunC*max(w,0.)*sss*mix(.35,1.,sh);
  vec3 r=reflect(-v,n);float f=.035+.965*pow(1.-max(dot(n,v),0.),5.);vec3 h=normalize(v+uSunD);float s=pow(max(dot(n,h),0.),mix(60.,900.,gloss))*mix(1.2,9.,gloss)*sh*step(0.,nl);
  return c+env(r,mix(.35,.03,gloss))*(f*1.5+.030*gloss)*occ*mix(.5,1.5,gloss)+uSunC*s*.16*(f*6.+.45);}
`;
// the whole chilli, light enough for two hundred of them: body, cap and stem in one mesh
export function whole(stem) {
  const P = [], I = [], TS = stem ? [] : [0, .008, .022, .05, .10, .17, .25, .34, .43, .52, .61, .70, .78, .85, .91, .955, .985, 1], nv = 12;
  TS.forEach((t) => { for (let k = 0; k <= nv; k++) P.push(t, k / nv, 0); }); for (let i = 0; i < TS.length - 1; i++) for (let k = 0; k < nv; k++) { const a = i * (nv + 1) + k, b = a + nv + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  let o = P.length / 3; const CAP = [[-.035, .28], [-.022, .55], [-.004, .74], [.022, .84], [.05, .86]]; CAP.forEach(([t, r]) => { for (let k = 0; k <= 10; k++) P.push(t, k / 10, 1 + r); }); for (let i = 0; i < 4; i++) for (let k = 0; k < 10; k++) { const a = o + i * 11 + k, b = a + 11; I.push(a, a + 1, b + 1, a, b + 1, b); }
  o = P.length / 3; const ST = [0, .2, .4, .6, .8, .93, .97, 1]; ST.forEach((t) => { for (let k = 0; k <= 6; k++) P.push(t, k / 6, 3); }); for (let i = 0; i < 7; i++) for (let k = 0; k < 6; k++) { const a = o + i * 7 + k, b = a + 7; I.push(a, b + 1, a + 1, a, b, b + 1); }
  const c = P.length / 3; P.push(1, 0, 4); for (let k = 0; k < 6; k++) I.push(o + 49 + k, c, o + 50 + k); // the cut end of the stem
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
}
export const WHOLE = `${FORM}${nor}
in vec4 iP,iQ,iS,iM;
void build(out vec3 w,out vec3 n,out vec3 uvp){
  float t=position.x,a=position.y*6.2831853,p=position.z,b=iS.x,G=iS.y,R=iS.z;vec3 l,m,T,N;
  if(p<.5){bones(t,b,T,N);float lob=1.+.05*cos(3.*a+iS.w*40.)*smoothstep(0.,.2,t)*(1.-t);l=spine(t,b)+(N*cos(a)+vec3(0.,0.,1.)*sin(a))*prof(t)*R*lob;m=skinN(t,a,b,R);}
  else if(p<2.5){float r=p-1.,tt=t+(t>.04?.020*cos(5.*a):0.);bones(tt,b,T,N);vec3 rd=N*cos(a)+vec3(0.,0.,1.)*sin(a);l=spine(tt,b)+rd*r*R*.80;m=normalize(rd-T*mix(1.3,.1,smoothstep(-.035,.03,t)));}
  else{float k=iS.w*2.-1.;vec3 s=spine(0.,b);float q=t*iM.z;vec3 c=s+vec3(-q*.30,q*q*.10-.02*q,k*.07*q*q);vec3 rd=vec3(0.,cos(a),sin(a));float r=.031-.012*t+.013*smoothstep(.90,.99,t);l=p>3.5?c:c+rd*r;m=p>3.5?vec3(-1.,.1,0.):rd;}
  n=flat3(turn(iQ,m));w=flat3(turn(iQ,l*G))+iP.xyz;uvp=vec3(t,position.y,p);}
`;
export class Pile {
  constructor(n, soft, cells, stem) {
    const g = whole(stem), dyn = (s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.n = n; this.P = dyn(4); this.Q = dyn(4); this.S = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.M = dyn(4); g.setAttribute('iP', this.P); g.setAttribute('iQ', this.Q); g.setAttribute('iS', this.S); g.setAttribute('iM', this.M); g.instanceCount = n; this.g = g;
    this.U = { tSoft: u(soft), uAt: u(new THREE.Vector2(cells[0] * cells[2], cells[1] * cells[3])) };
    this.mesh = new THREE.Mesh(g, mat(`${WHOLE}out vec3 vW,vN,vU;flat out vec4 vM;flat out float vI;void main(){vec3 w,n;build(w,n,vU);vW=w;vN=n;vM=iM;vI=iS.w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `${FOOD}
in vec3 vW,vN,vU;flat in vec4 vM;flat in float vI;uniform sampler2D tSoft;uniform vec2 uAt;
void main(){
  vec3 n=normalize(vN),v=normalize(uEye-vW);float t=vU.x,p=vU.z,fl=fract(vI*17.3);
  // light from the simulation while it lies in the tray; a plain sky while it flies
  vec2 c=vec2(mod(vM.x,16.),floor(vM.x/16.));vec2 q=(vec2(c.x*26.+1.5+(p<.5?t:0.)*23.,c.y*20.+2.+vU.y*16.))/uAt;vec3 k=texture(tSoft,q).rgb;k*=k*1.6;
  vec3 air=mix(uTab*.42,uSky,.5+.5*n.y);vec3 soft=mix(air,k,vM.y);float occ=mix(1.,smoothstep(.0,.42,dot(k,vec3(.4))),vM.y);float sh=shade(vW,n);
  vec3 base;float gl=.86;
  if(p<.5){base=mix(vec3(.62,.006,.008),vec3(.70,.030,.008),fl*.8);base=mix(base,vec3(.80,.075,.008),smoothstep(.55,1.,t)*(.15+.35*fract(fl*7.)));float wr=vn(vec2(vU.y*22.+vI*50.,t*5.));n=normalize(n+(wr-.5)*.10*vec3(sin(vI*90.),.2,cos(vI*90.)));base*=.90+.2*wr;}
  else if(p<2.5){base=mix(vec3(.10,.24,.018),vec3(.22,.36,.03),vn(vec2(vU.y*30.,t*60.)));gl=.35;}
  else{base=mix(vec3(.13,.28,.02),vec3(.30,.40,.06),t);if(p>3.5)base=vec3(.42,.42,.17);gl=.4;}
  o=enc(lit(base,n,v,soft,sh,gl,occ,.55),1.);}`, this.U));
    this.dark = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: L, vertexShader: HEAD + WHOLE + 'void main(){vec3 w,n,q;build(w,n,q);gl_Position=projectionMatrix*viewMatrix*vec4(w-n*.004,1.);}', fragmentShader: 'precision highp float;out vec4 o;void main(){o=vec4(1.);}' }));
    this.mesh.frustumCulled = this.dark.frustumCulled = false;
  }
  flush() { this.P.needsUpdate = this.Q.needsUpdate = this.M.needsUpdate = true; }
}
```

**`js/trays.js`**

```js
// Three enamel trays shaped like letters, the cloth they stand on, and the two eyes of the i.
import * as THREE from 'three';
import { mat, u, V3, DEPTH, HEAD, L } from './light.js';
import { FOOD } from './chilli.js';
export async function load(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), T = { i16: Int16Array, u8: Uint8Array, f32: Float32Array, i32: Int32Array }, at = (d) => new T[d.t](b, 4 + n + d.o, d.n);
  m.shape = at(m.shape); m.start = at(m.start); m.path = at(m.path); for (const l of m.letters) for (const q of l.loops) { q.p = at(q.p); q.f = at(q.f); q.e = at(q.e); } return m;
}
export class Trays {
  constructor(m, full, empty, scene, dark) {
    this.m = m; this.U = { tFull: u(full), tEmpty: u(empty), uFill: u(0), uSheet: u(new THREE.Vector2(...m.cloth)), uBox: u(m.letters.map((l) => new THREE.Vector4(l.box[0], l.box[1], 44 / m.cloth[0], 44 / m.cloth[1]))), uAt: u(m.letters.map((l) => l.uv[0] / m.cloth[0])), uSize: u(m.letters.map((l) => new THREE.Vector2(l.uv[2] / 44, l.uv[3] / 44))), uPos: u(m.letters.map(() => V3())), uFar: u(V3(...m.far)), uZone: u(new THREE.Vector4(99, 999, 0, 0)), uPup: u([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)]), uCol: u([new THREE.Color(), new THREE.Color(), new THREE.Color()]) };
    const SOFT = `uniform sampler2D tFull,tEmpty;uniform vec4 uBox[3];uniform float uAt[3];uniform vec2 uSize[3];uniform vec3 uPos[3],uFar;uniform vec2 uSheet;
vec3 sheet(int i,vec2 p,float f){vec2 q=clamp(p-uBox[i].xy,vec2(.03),uSize[i]-.03);vec2 t=vec2(uAt[i]+q.x*uBox[i].z,q.y*uBox[i].w);vec3 a=texture(tEmpty,t).rgb,b=texture(tFull,t).rgb;return mix(a*a,b*b,f)*1.6;}
`;
    const wall = mat(`in vec3 aN,aF,aE;in float aR;uniform vec3 uAt3;uniform vec4 uTurn;out vec3 vW,vN,vS;out float vR;uniform float uFill;
void main(){vec3 w=turn(uTurn,position)+uAt3;vW=w;vN=turn(uTurn,aN);vS=mix(aE*aE,aF*aF,uFill)*1.6;vR=aR;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `${FOOD}in vec3 vW,vN,vS;in float vR;uniform vec3 uRim;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);float rim=smoothstep(1.55,1.8,vR)*smoothstep(6.45,6.2,vR);vec3 b=mix(vec3(.84,.83,.81),uRim,rim);o=enc(lit(b,n,v,vS,shade(vW,n),.8,smoothstep(.1,.7,vS.g),0.),1.);}`, this.U, { side: THREE.DoubleSide });
    const floor = mat(`${SOFT}uniform int uI;uniform vec3 uAt3;uniform vec4 uTurn;out vec3 vW,vS;out vec2 vP;void main(){vec3 w=turn(uTurn,position)+uAt3;vW=w;vP=vec2(position.x,-position.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `${SOFT}${FOOD}uniform int uI;uniform float uFill;uniform vec3 uPup[2];in vec3 vW,vS;in vec2 vP;
void main(){vec3 n=vec3(0.,1.,0.),v=normalize(uEye-vW),s=sheet(uI,vP,uFill);float dk=1.;for(int i=0;i<2;i++){float r=uPup[i].z,d=length(vW.xz-uPup[i].xy);if(r>0.){s*=mix(vec3(.26,.035,.03),vec3(1.),smoothstep(r*.74,r*.84,d))*mix(.5,1.,smoothstep(r*.95,r*1.5,d));dk*=smoothstep(r*.74,r*.84,d);}}o=enc(lit(vec3(.84,.83,.81),n,v,s,shade(vW,n)*dk,.72,smoothstep(.1,.7,s.g),0.),1.);}`, this.U, { side: THREE.DoubleSide });
    this.g = []; const dm = mat('uniform vec3 uAt3;uniform vec4 uTurn;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(turn(uTurn,position)+uAt3,1.);}', 'void main(){o=vec4(1.);}', {}, { side: THREE.DoubleSide });
    m.letters.forEach((l, i) => {
      const P = [], N = [], F = [], E = [], R = [], I = [], K = m.prof, k = K.length;
      for (const q of l.loops) {
        const o = P.length / 3, n = q.n; for (let j = 0; j < k; j++) for (let s = 0; s < n; s++) {
          const x = q.p[s * 4] / 4096, y = q.p[s * 4 + 1] / 4096, a = q.p[s * 4 + 2] / 4096, b = q.p[s * 4 + 3] / 4096, d = K[j][0], h = K[j][1], p = K[Math.max(0, j - 1)], z = K[Math.min(k - 1, j + 1)], tx = z[0] - p[0], th = z[1] - p[1], tl = Math.hypot(tx, th), nd = -th / tl, nh = tx / tl;
          P.push(x + a * d, h, -(y + b * d)); N.push(a * nd, nh, -b * nd); const c = (j * n + s) * 3; F.push(q.f[c] / 255, q.f[c + 1] / 255, q.f[c + 2] / 255); E.push(q.e[c] / 255, q.e[c + 1] / 255, q.e[c + 2] / 255); R.push(j);
        }
        for (let j = 0; j < k - 1; j++) for (let s = 0; s < n; s++) { const a = o + j * n + s, b = o + j * n + (s + 1) % n; I.push(a, b, b + n, a, b + n, a + n); }
      }
      const at = u(V3()), tn = u(new THREE.Vector4(0, 0, 0, 1)), own = (mt, x = {}) => { const c = mt.clone(); Object.assign(c.uniforms, L, this.U, { uAt3: at, uTurn: tn, uI: u(i), uRim: u(new THREE.Color(.50, .006, .012)) }, x); return c; };
      const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['aN', N, 3], ['aF', F, 3], ['aE', E, 3], ['aR', R, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I);
      const W = new THREE.Mesh(g, own(wall)), D = new THREE.Mesh(g, own(dm)), sh = [], pts = (q) => Array.from({ length: q.n }, (_, s) => new THREE.Vector2(q.p[s * 4] / 4096, q.p[s * 4 + 1] / 4096));
      const a = new THREE.Shape(pts(l.loops[0])); if (l.k === 'A') a.holes.push(new THREE.Path(pts(l.loops[1]))); sh.push(a); if (l.k === 'I') sh.push(new THREE.Shape(pts(l.loops[1])), new THREE.Shape(pts(l.loops[2])));
      const fg = new THREE.ShapeGeometry(sh, 1); fg.rotateX(-Math.PI / 2); fg.translate(0, .14, 0); const Fm = new THREE.Mesh(fg, own(floor)); for (const x of [W, D, Fm]) x.frustumCulled = false; scene.add(W, Fm); dark.add(D); this.g.push({ at: at.value, turn: tn.value, meshes: [W, D, Fm] });
    });
    // the long table: a blue cloth, then a yellow board, then the steel of the hob
    this.table = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat('out vec3 vW;void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', `${SOFT}${FOOD}uniform float uFill;uniform vec4 uZone;uniform vec3 uCol[3];in vec3 vW;
void main(){vec3 n=vec3(0.,1.,0.),v=normalize(uEye-vW);vec3 s=vec3(1.);for(int i=0;i<3;i++){vec2 p=vec2(vW.x-uPos[i].x,-(vW.z-uPos[i].z));vec2 q=p-uBox[i].xy;vec2 e=smoothstep(vec2(0.),vec2(.7),q)*smoothstep(vec2(0.),vec2(.7),uSize[i]-q);float k=e.x*e.y*smoothstep(1.,0.,uPos[i].y*1.4);if(k>0.)s*=mix(vec3(1.),sheet(i,p,uFill)/uFar,k);}
  float z=vW.z,a=smoothstep(uZone.x-.02,uZone.x+.02,z),b=smoothstep(uZone.y-.02,uZone.y+.02,z);vec3 c=mix(mix(uCol[0],uCol[1],a),uCol[2],b);float ed=min(abs(z-uZone.x),abs(z-uZone.y));
  float g=vn(vW.xz*38.)*.5+vn(vW.xz*90.)*.5;c*=1.+.035*(g-.5)*(1.-b);s*=1.-.45*exp(-max(z-uZone.x,0.)*7.)*step(uZone.x,z)-.45*exp(-max(z-uZone.y,0.)*7.)*step(uZone.y,z);
  o=enc(lit(c,n,v,s*uFar,shade(vW,n),mix(.18,.45,b),.6,0.),1.);}`, this.U)); this.table.frustumCulled = false; scene.add(this.table);
  }
  place(i, x, y, z, q) { const g = this.g[i]; g.at.set(x, y, z); this.U.uPos.value[i].set(x, y, z); if (q) g.turn.copy(q); }
  show(on) { for (const g of this.g) for (const m of g.meshes) m.visible = on; }
}
```

The fall is played back from the file, 30 frames a second with the ones in between interpolated. On top of it come the hops (gravity 26, one or two small bounces) and the flight at the end of the scene: most chillies shoot up past the camera, two out of five hang about in front of it and travel along until the yellow table has come.

**`js/rain.js`**

```js
// The fall of the chillies was simulated once; here it is played back, bumped, and sent into the air.
import * as THREE from 'three';
import { V3 } from './light.js';
const S = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qa = new THREE.Quaternion(), ax = V3(), h = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
export class Rain {
  constructor(m, pile) {
    this.m = m; this.pile = pile; this.n = m.n; this.end = m.frames / m.fps; this.c = []; let i = 0;
    m.letters.forEach((l, j) => { for (let k = 0; k < l.n; k++, i++) {
      const s = m.start[i * 2], o = m.start[i * 2 + 1] * 7, p = m.path, len = m.frames - s, at = (f) => [p[o + f * 7] / 4096, p[o + f * 7 + 1] / 4096, p[o + f * 7 + 2] / 4096], qt = (f) => new THREE.Quaternion(p[o + f * 7 + 4] / 32767, p[o + f * 7 + 5] / 32767, p[o + f * 7 + 6] / 32767, p[o + f * 7 + 3] / 32767), a = at(0), b = at(1), A = qt(0), B = qt(1), d = B.clone().multiply(A.clone().invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
      const w = 2 * Math.acos(Math.min(1, d.w)), sn = Math.sqrt(Math.max(1e-9, 1 - d.w * d.w)), last = at(len - 1), c = { j, s, o, len, p0: a, v: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q0: A, ax: V3(d.x / sn, d.y / sn, d.z / sn), w: Math.min(w, .16), last, hop: 0, hv: 0, hw: 0, wait: -1, spin: V3(h(i, 1) - .5, h(i, 2) - .5, (h(i, 3) - .5) * .5).normalize(), r: h(i, 4), r2: h(i, 5), r3: h(i, 6), x: 0, y: 0, z: 0 }; this.c.push(c);
      pile.S.setXYZW(i, m.shape[i * 5], m.shape[i * 5 + 1], m.shape[i * 5 + 2], h(i, 7)); pile.M.setXYZW(i, i, 0, m.shape[i * 5 + 4], 0);
    } }); this.t = 0; this.busy = false;
  }
  // a bump on the table at x, z: a ring runs out from there and throws up what it meets
  bump(x, z, k, trays) { for (const c of this.c) { const g = trays.g[c.j].at, d = Math.hypot(c.last[0] + g.x - x, -c.last[1] + g.z - z); c.wait = d / 13 + .02; c.push = k * (1.6 + 4.2 * Math.exp(-d * .42)) * (.55 + .9 * c.r) * (.6 + c.last[2] * .9); } this.busy = true; }
  // the pointer runs over the pile and ruffles it
  brush(x, z, k, trays) { for (const c of this.c) { if (c.hop > .02 || c.wait >= 0) continue; const g = trays.g[c.j].at, d = Math.hypot(c.last[0] + g.x - x, -c.last[1] + g.z - z); if (d < .62) { c.wait = .001 + d * .03; c.push = k * (1 - d / .62) * (1.4 + 1.6 * c.r) * (.35 + c.last[2]); } } this.busy = true; }
  // t: seconds since the first one was dropped; go: 0 in the trays .. 1 gone past the camera
  play(t, dt, go, trays, tok, cam) {
    const { pile, m } = this, p = m.path, P = pile.P.array, Q = pile.Q.array, M = pile.M.array, f = Math.min(t * m.fps, m.frames - 1); let any = false;
    for (let i = 0; i < this.n; i++) {
      const c = this.c[i], g = trays.g[c.j], k = f - c.s; let x, y, z;
      if (k <= 0) { x = c.p0[0] + c.v[0] * k; y = c.p0[1] + c.v[1] * k; z = c.p0[2] + c.v[2] * k * 1.25; q0.setFromAxisAngle(c.ax, c.w * k).multiply(c.q0); }
      else { const a = Math.min(c.len - 2, Math.floor(k)), e = Math.min(1, k - a), o = c.o + a * 7, b = o + 7; x = (p[o] + (p[b] - p[o]) * e) / 4096; y = (p[o + 1] + (p[b + 1] - p[o + 1]) * e) / 4096; z = (p[o + 2] + (p[b + 2] - p[o + 2]) * e) / 4096; q0.set(p[o + 4], p[o + 5], p[o + 6], p[o + 3]); q1.set(p[b + 4], p[b + 5], p[b + 6], p[b + 3]); q0.normalize().slerp(q1.normalize(), e); }
      if (c.wait >= 0) { c.wait -= dt; if (c.wait < 0) { c.hv += c.push; c.hw = Math.max(c.hw, c.push); } } if (c.hop > 0 || c.hv > 0) { c.hop += c.hv * dt; c.hv -= 26 * dt; any = true; if (c.hop <= 0) { c.hop = 0; if (tok && c.hv < -3.4) tok(-c.hv / 9); c.hv = c.hv < -2.2 ? -c.hv * .24 : 0; c.hw *= .24; } } if (c.wait >= 0) any = true;
      let up = c.hop, tw = c.hw > 0 ? Math.sin(Math.min(Math.PI, up * 1.6)) * Math.min(1, c.hw * .11) * (c.r - .5) * 1.7 : 0;
      if (go > 0) { const e = Math.max(0, go * 1.25 - c.r * .25), slow = c.r2 < .42, l = slow ? S(e / .9) * (1.2 + cam.y * .74 * c.r3) : e * e * (22 + 30 * c.r2); up += l; tw += e * (slow ? 1.6 + 2.4 * c.r3 : 3 + 5 * c.r3) * (c.r < .5 ? -1 : 1); x += (c.r3 - .5) * l * .10; y += (c.r - .5) * l * .10; // some rise past the camera, some hang about until it has gone by
        if (slow) { const o = 1 + 2.6 * e * e * e, f = S(e / .42) * (.80 + .34 * c.r); x += (x + g.at.x < cam.x ? -1 : 1) * S((e - cam.k) / .5) * (8 + 6 * c.r3) * cam.w; x = (x + g.at.x - cam.x) * o + cam.x - g.at.x; y = -((-y + g.at.z + (cam.z - cam.z0) * f + l * .30 - cam.z) * o + cam.z) + g.at.z; } }
      if (tw) q0.premultiply(qa.setFromAxisAngle(c.spin, tw));
      const X = x + g.at.x, Y = z + g.at.y + up, Z = -y + g.at.z; c.x = X; c.y = Y; c.z = Z; P[i * 4] = X; P[i * 4 + 1] = Y; P[i * 4 + 2] = Z; Q[i * 4] = q0.x; Q[i * 4 + 1] = q0.y; Q[i * 4 + 2] = q0.z; Q[i * 4 + 3] = q0.w;
      if (tok && c.t0 < c.s + 13 && f >= c.s + 13 && f < c.s + 20 && t < 4) tok(.9); c.t0 = f; const still = Math.max(0, Math.min(1, (f - (c.s + 16)) / 22)); M[i * 4 + 1] = still * Math.max(0, 1 - up * 2.6);
    }
    this.busy = any; pile.flush();
  }
}
```

The eyes: a slice of chilli (`wet: 2`: no ribs, no seeds, dark inside) that slides on the floor of its round tray towards the pointer (spring 90, damping 9, at most .235 from the middle), and a peppercorn on it that goes a little further. They drop in at 2.35 and 2.52 s.

## 5. Cutting

Every piece of a chilli is the same instanced mesh: it begins at `from`, ends at `to`, and its two ends are planes (`na`, `nb`) that may lean. The shader builds skin, cut flesh, the hollow, the ribs and ten seeds out of that, and cooks them.

**`js/slices.js`**

```js
// A slice of chilli: skin outside, flesh, the hollow with its ribs, and the seeds. Any part of a chilli between two cuts, each cut leaning as the knife did.
import * as THREE from 'three';
import { mat, u, HEAD, L } from './light.js';
import { FORM, FOOD } from './chilli.js';
const IN = .74; // the hollow, as a part of the girth
function piece(fine) {
  const P = [], I = [], put = (...a) => { P.push(...a); return P.length / 4 - 1; }, quad = (a, b, c, d) => I.push(a, b, c, a, c, d); // x: along 0..1, y: turn 0..1, z: how far from the middle, w: part
  let n = 14, k = fine ? 28 : 18, o = 0; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) put(i / n, j / k, 1, 0); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j; quad(a, a + 1, a + k + 2, a + k + 1); }
  o = P.length / 4; for (let i = 0; i <= 3; i++) for (let j = 0; j <= k; j++) put(i / 3, j / k, IN, 1); for (let i = 0; i < 3; i++) for (let j = 0; j < k; j++) { const a = o + i * (k + 1) + j; quad(a, a + k + 1, a + k + 2, a + 1); }
  for (const e of [0, 1]) { o = P.length / 4; for (const r of [1, .955, (1 + IN) / 2, IN]) for (let j = 0; j <= k; j++) put(e, j / k, r, 2 + e); for (let q = 0; q < 3; q++) for (let j = 0; j < k; j++) { const a = o + q * (k + 1) + j; if (e) quad(a, a + 1, a + k + 2, a + k + 1); else quad(a, a + k + 1, a + k + 2, a + 1); } }
  for (let r = 0; r < 3; r++) { const t = r / 3 + .08; for (const s of [-1, 1]) { const w = s * .012; const a = put(.0, t + w, .10, 4), b = put(.0, t + w * .5, IN, 4), c = put(1., t + w * .5, IN, 4), d = put(1., t + w, .10, 4); if (s > 0) quad(a, b, c, d); else quad(a, d, c, b); } for (const e of [0, 1]) { const a = put(e, t - .012, .10, 5), b = put(e, t - .006, IN, 5), c = put(e, t + .006, IN, 5), d = put(e, t + .012, .10, 5); quad(a, b, c, d); quad(a, d, c, b); } }
  for (const e of [0, 1]) { o = put(e, 0, 0, 5); for (let j = 0; j <= 9; j++) put(e, j / 9, .17, 5); for (let j = 0; j < 9; j++) { I.push(o, o + 1 + j, o + 2 + j, o, o + 2 + j, o + 1 + j); } }
  // ten seeds, five near each end; for them x and y are the place on a small ball and z is the number of the seed
  for (let s = 0; s < 10; s++) { o = P.length / 4; const e = fine ? 6 : 4, f = fine ? 9 : 6; for (let i = 0; i <= e; i++) for (let j = 0; j <= f; j++) put(i / e, j / f, s, 6); for (let i = 0; i < e; i++) for (let j = 0; j < f; j++) { const a = o + i * (f + 1) + j; quad(a, a + 1, a + f + 2, a + f + 1); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(P.length / 4 * 3), 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(P, 4)); g.setIndex(I); return g;
}
const BUILD = `${FORM}
in vec4 aP,iP,iQ,iS,iC,iA,iB;   // place+size, turn, form(b,length,girth,seed), cut(from,to,cooked,wet), the two leaning cuts (normal, 0..1 light)
float lean(vec3 o3,vec3 n,vec3 T){float d=dot(n,T);d=abs(d)<.30?.30*sign(d+1e-5):d;return clamp(-dot(o3,n)/d,-.22,.22);}
void build(out vec3 w,out vec3 n,out vec4 uvp,out vec3 lo){
  float b=iS.x,G=iS.y,R=iS.z,p=aP.w,A=iC.x,B=iC.y;vec3 T,N,m,l;const vec3 Z=vec3(0.,0.,1.);float th=aP.y*6.2831853;
  if(p<5.5){float g=aP.x*aP.x*(3.-2.*aP.x),t=mix(A,B,g);bones(t,b,T,N);float lob=1.+.05*cos(3.*th+iS.w*40.)*smoothstep(0.,.2,t)*(1.-t),pr=prof(t),r=pr*R*lob*aP.z;if(p>.5&&A<=.001&&aP.x<.5)r*=.0;if(p>.5&&B>=.999&&aP.x>.5)r*=0.;vec3 rd=N*cos(th)+Z*sin(th);l=spine(t,b)+rd*r;
    vec3 Ta,Na,Tb,Nb;bones(A,b,Ta,Na);bones(B,b,Tb,Nb);float sa=A<=.001?0.:lean((Na*cos(th)+Z*sin(th))*prof(A)*R*aP.z,iA.xyz,Ta),sb=B>=.999?0.:lean((Nb*cos(th)+Z*sin(th))*prof(B)*R*aP.z,iB.xyz,Tb);l+=T*mix(sa,sb,g);
    float e=.006,d=(prof(t+e)-prof(max(t-e,0.)))/(2.*e)*R;m=p<.5?normalize(rd-T*clamp(d,-5.,5.)):p<1.5?-rd:p<2.5?iA.xyz:p<3.5?iB.xyz:p<4.5?normalize(cross(T,rd))*sign(aP.y-floor(aP.y*3.)/3.-.08):(aP.x<.5?iA.xyz:iB.xyz);uvp=vec4(t,aP.y,p,aP.z);}
  else{float s=aP.z,e=s<4.5?0.:1.,h=h11(s*3.7+iS.w*91.),h2=h11(s*9.1+iS.w*37.),h3=h11(s*5.3+iS.w*13.),t=e<.5?min(A+.012+h*.045,mix(A,B,.5)):max(B-.012-h*.045,mix(A,B,.5));if(e<.5&&A<=.001)t=.12;if(e>.5&&B>=.999)t=.7;bones(t,b,T,N);float an=(mod(s,5.)+h2*.5)/5.*6.2831853,rr=prof(t)*R*(.36+.20*h3);vec3 c=spine(t,b)+(N*cos(an)+Z*sin(an))*rr;
    float la=aP.x*3.14159265,lo2=aP.y*6.2831853;vec3 q=vec3(sin(la)*cos(lo2),cos(la),sin(la)*sin(lo2));vec3 X=normalize(N*cos(an+1.2+h*2.)+Z*sin(an+1.2+h*2.)),Y=normalize(mix(T,cross(X,T),.35)),W=cross(X,Y);float k=min(R*.255,.031);l=c+(X*q.x*(.92-.25*q.y)+Y*q.z*.34+W*q.y*.78)*k;m=normalize(X*q.x+Y*q.z*2.6+W*q.y);uvp=vec4(h,0.,6.,0.);}
  if(iC.w>1.5&&p>3.5)l=spine(mix(A,B,.5),b);lo=l;n=flat3(turn(iQ,m));w=flat3(turn(iQ,(l-spine(mix(A,B,.5),b)*iB.w)*G))*iP.w+iP.xyz;}
`;
export class Slices {
  constructor(n, fine = true) {
    const g = piece(fine), dyn = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }; this.max = n; this.a = {}; for (const k of ['iP', 'iQ', 'iS', 'iC', 'iA', 'iB']) { this.a[k] = dyn(); g.setAttribute(k, this.a[k]); } g.instanceCount = 0; this.g = g; this.i = 0;
    this.U = { uOil: u(-99), uOilC: u(new THREE.Color(.5, .05, .005)), uAir: u(1) };
    this.mesh = new THREE.Mesh(g, mat(`${BUILD}out vec3 vW,vN,vL;out vec4 vU;flat out vec4 vC;flat out vec2 vI;void main(){vec3 w,n;build(w,n,vU,vL);vW=w;vN=n;vC=iC;vI=vec2(iS.w,iA.w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `${FOOD}
in vec3 vW,vN,vL;in vec4 vU;flat in vec4 vC;flat in vec2 vI;uniform float uOil,uAir;uniform vec3 uOilC;
void main(){
  vec3 n=normalize(vN),v=normalize(uEye-vW);float t=vU.x,p=vU.z,r=vU.w,k=vC.z,fl=fract(vI.x*17.3);if(p>.5&&dot(n,v)<0.)n=-n;
  vec3 soft=mix(uTab*.42,uSky,.5+.5*n.y)*mix(.55,1.,vI.y);float sh=shade(vW,n),gl=.86,occ=vI.y,sss=.55;vec3 b;
  if(p<.5){b=cook3(mix(vec3(.62,.006,.008),vec3(.70,.030,.008),fl*.8),vec3(.30,.016,.006),vec3(.020,.012,.010),k);float w=vn(vec2(vU.y*22.+vI.x*50.,t*(5.+20.*k)));b*=.86+.28*w;n=normalize(n+(w-.5)*(.10+.5*k)*vec3(sin(vI.x*90.),.2,cos(vI.x*90.)));gl=mix(.86,.55,smoothstep(.3,1.2,k));}
  else if(p<1.5){b=cook3(vec3(.74,.10,.035),vec3(.36,.05,.012),vec3(.025,.016,.012),k);float rb=smoothstep(.35,.5,abs(fract(vU.y*3.-.24)-.5));b=mix(b,cook3(vec3(.90,.36,.17),vec3(.55,.20,.05),vec3(.04,.03,.02),k),rb*.6);soft*=.45;occ*=.3;sh*=.6;gl=.6;}
  else if(p<3.5){float e=smoothstep(.95,.985,r);b=mix(cook3(vec3(.80,.060,.022),vec3(.50,.055,.012),vec3(.030,.018,.013),k),cook3(vec3(.55,.008,.008),vec3(.26,.015,.006),vec3(.018,.011,.010),k),e);b=mix(b,cook3(vec3(.95,.34,.18),vec3(.55,.14,.03),vec3(.04,.025,.018),k),smoothstep(.86,.75,r)*.65);float w=vn(vec2(vU.y*60.,r*30.));b*=.90+.2*w;gl=.45;sss=.9;n=normalize(n+(w-.5)*.12);}
  else if(p<5.5){b=cook3(vec3(.93,.50,.26),vec3(.66,.30,.09),vec3(.05,.035,.022),k);b*=.86+.24*vn(vec2(vL.x,vL.z)*160.);soft*=p<4.5?.6:.85;gl=.5;}
  else{b=cook3(mix(vec3(.93,.74,.42),vec3(.95,.84,.60),t),vec3(.72,.42,.12),vec3(.06,.04,.02),k);soft*=.8;gl=.62;}
  vec3 c=lit(b,n,v,soft,sh,gl*vC.w+.0,occ,sss);
  float d=uOil-vW.y;if(d>-.02){float a=smoothstep(-.02,.02,d)*(1.-exp(-max(d,0.)*16.)*.72);c=mix(c*mix(vec3(1.),uOilC*1.6,.5*smoothstep(-.02,.02,d)),uOilC*(soft+uSunC*.35),a);}
  o=enc(c,1.);}`, this.U, { side: THREE.DoubleSide }));
    this.dark = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: L, vertexShader: HEAD + BUILD + 'void main(){vec3 w,n,q;vec4 e;build(w,n,e,q);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: 'precision highp float;out vec4 o;void main(){o=vec4(1.);}', side: THREE.DoubleSide })); this.mesh.frustumCulled = this.dark.frustumCulled = false;
  }
  begin() { this.i = 0; }
  // s: {x,y,z,k(size),q,b,L,R,seed,from,to,cook,wet,na,nb,light,mid}
  add(s) { const i = this.i; if (i >= this.max) return; const { iP, iQ, iS, iC, iA, iB } = this.a, na = s.na || [-1, 0, 0], nb = s.nb || [1, 0, 0]; iP.setXYZW(i, s.x, s.y, s.z, s.k ?? 1); iQ.setXYZW(i, s.q.x, s.q.y, s.q.z, s.q.w); iS.setXYZW(i, s.b, s.L, s.R, s.seed); iC.setXYZW(i, s.from, s.to, s.cook || 0, s.wet ?? 1); iA.setXYZW(i, na[0], na[1], na[2], s.light ?? 1); iB.setXYZW(i, nb[0], nb[1], nb[2], s.mid ?? 1); this.i++; }
  end() { this.g.instanceCount = this.i; for (const k in this.a) this.a[k].needsUpdate = true; this.mesh.visible = this.i > 0; }
}
```

**`js/cut.js`**

```js
// Six chillies hang in the air. The pointer is the knife: where it passes, they part. Scroll, and the rest is cut into rings that fall into the pan.
import * as THREE from 'three';
import { V3 } from './light.js';
const RAD = Math.PI / 180, S = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, fr = (x) => x - Math.floor(x), h = (i, k) => fr(Math.sin(i * 91.7 + k * 47.3) * 43758.5453), a = V3(), b = V3(), c = V3(), qt = new THREE.Quaternion(), q2 = new THREE.Quaternion(), AUTO = [.13, .215, .30, .385, .47, .555, .645, .745];
export const spine = (t, k, out) => { const x = t - .45; return out.set(x, k * (x * x - .08), 0); }, dirAt = (t, k, out) => out.set(1, 2 * k * (t - .45), 0).normalize(), toPage = (v) => v.set(v.x, v.z, -v.y), toForm = (v) => v.set(v.x, -v.z, v.y);
export class Cut {
  constructor() { this.c = []; this.bits = []; this.did = 0; this.gap = .06; this.marks = []; }
  // spots: place on the page plane [x, z, turn, size, height] around the middle of the scene
  set(spots) { spots.forEach((s, i) => { const o = this.c[i] || (this.c[i] = { cuts: [], seed: h(i, 1), b: .30 + .24 * h(i, 2), R: .124 + .012 * h(i, 3), q: new THREE.Quaternion(), p: V3(), ph: h(i, 4) * 6.28, wob: 0 }); o.s = s; }); this.c.length = spots.length; }
  reset() { for (const o of this.c) o.cuts = []; this.did = 0; }
  // where each chilli is now; k: 0 not yet there .. 1 hanging
  pose(t, cx, cz, k, still) { this.c.forEach((o, i) => { const [x, z, rot, L, y] = o.s, e = 1 - Math.pow(1 - k, 3), w = still ? 0 : 1; o.L = L; o.p.set(cx + x + Math.sin(t * .5 + o.ph) * .035 * w, y + Math.sin(t * .8 + o.ph * 2) * .05 * w + (1 - e) * (5 + 3 * h(i, 5)), cz + z + Math.cos(t * .6 + o.ph) * .035 * w - (1 - e) * 1.5); o.wob *= .96; qt.setFromAxisAngle(a.set(0, 0, 1), rot + Math.sin(t * .37 + o.ph) * .07 * w + (1 - e) * 2 * (h(i, 6) - .5)); q2.setFromAxisAngle(a.set(1, 0, 0), (.5 + Math.sin(t * .45 + o.ph) * .22) * w + (1 - e) * 3); o.q.copy(qt).multiply(q2); q2.setFromAxisAngle(a.set(0, 1, 0), (h(i, 7) - .5) * .5 + Math.sin(t * .41 + o.ph * 3) * .10 * w); o.q.multiply(q2); }); }
  // the scroll cuts too: au 0..1
  auto(au) { this.c.forEach((o, i) => { AUTO.forEach((t, j) => { const from = (i * .55 + j * .30) / (this.c.length * .55 + 2.4) * .8, k = S((au - from) / .2), was = o.cuts.find((x) => x.j === j); if (k > 0 && !was && !o.cuts.some((x) => x.j === undefined && Math.abs(x.t - t) < .055)) { const n = dirAt(t, o.b, V3()); n.x += (h(i * 9 + j, 8) - .5) * .5; n.y += (h(i * 9 + j, 9) - .5) * .5; n.z += (h(i * 9 + j, 10) - .5) * .5; o.cuts.push({ t, n: n.normalize(), k: 0, j }); this.fresh = [i, t]; o.cuts.sort((x, y) => x.t - y.t); } else if (was) { if (k <= 0) o.cuts.splice(o.cuts.indexOf(was), 1); else was.k = k; } }); }); }
  // the pieces of one chilli: middle in the room, turn, from, to, the two cuts
  pieces(o, i, dt) {
    const L = o.cuts, n = L.length + 1, out = o.pc || (o.pc = []); out.length = n; let tot = 0; for (const x of L) { if (x.j === undefined) x.k += (1 - x.k) * (1 - Math.exp(-dt * 7)); tot += x.k; } let run = -tot / 2;
    for (let m = 0; m < n; m++) {
      const f = m ? L[m - 1].t : 0, g = m < n - 1 ? L[m].t : 1, mid = (f + g) / 2, op = Math.max(m ? L[m - 1].k : 0, m < n - 1 ? L[m].k : 0), x = out[m] || (out[m] = { p: V3(), q: new THREE.Quaternion() }); spine(mid, o.b, a); dirAt(mid, o.b, b); a.addScaledVector(b, run * this.gap); a.y += (h(i * 13 + m, 11) - .5) * .10 * op; a.z += (h(i * 13 + m, 12) - .5) * .12 * op; a.multiplyScalar(o.L).applyQuaternion(o.q); toPage(a); x.p.copy(a).add(o.p);
      qt.setFromAxisAngle(c.set(h(i * 13 + m, 13) - .5, h(i * 13 + m, 14) - .5, h(i * 13 + m, 15) - .5).normalize(), op * (.16 + .30 * h(i * 13 + m, 16))); x.q.copy(o.q).multiply(qt); x.f = f; x.t = g; x.na = m ? L[m - 1].n : null; x.nb = m < n - 1 ? L[m].n : null; x.op = op; run += m < n - 1 ? L[m].k : 0;
    } return out;
  }
  // the knife went from one place of the page to another: s0, s1 as directions from the eye
  slash(eye, s0, s1, seg) {
    const N = a.copy(s0).cross(s1).normalize().clone(); let hits = 0;
    this.c.forEach((o, i) => { if (!o.pc) return; for (const x of o.pc.slice()) {
      const at = (t) => { spine(t, o.b, b); const m = spine((x.f + x.t) / 2, o.b, c); b.sub(m).multiplyScalar(o.L).applyQuaternion(x.q); toPage(b); return b.add(x.p); }, d = (t) => at(t).sub(eye).dot(N); let t0 = x.f + .03, t1 = x.t - .03; if (t1 - t0 < .02) continue; let d0 = d(t0), d1 = d(t1); if (d0 * d1 > 0) continue; for (let k = 0; k < 14; k++) { const m = (t0 + t1) / 2, e = d(m); if (e * d0 > 0) { t0 = m; d0 = e; } else t1 = m; } const t = (t0 + t1) / 2, p = at(t).clone(); if (!seg(p)) continue;
      const n = toForm(N.clone()).applyQuaternion(qt.copy(x.q).invert()); if (n.dot(dirAt(t, o.b, c)) < 0) n.negate(); o.cuts.push({ t, n, k: 0 }); o.cuts.sort((u, v) => u.t - v.t); this.did++; hits++; this.last = p; this.lastN = N; if (this.onhit) this.onhit(p, N, i); break;
    } }); return hits;
  }
}
```

From the pointer to the cut (the stroke is the plane through the eye and the two last places of the pointer, so a fast stroke leaves no gap):

```js
function knife(x, y) { const T = ptr.trail; T.push([x, y, clock]); while (T.length > 2 && clock - T[0][2] > .11) T.shift(); if (sc < 1.15 || sc > s1 + 1.35) return; let a = T[0]; for (const t of T) if (clock - t[2] > .05) a = t; const b = T[T.length - 2]; if (!b || Math.hypot(x - a[0], y - a[1]) < 7) return; slash(a, b, [x, y]); }
function slash(a, b, c) { const dx = c[0] - b[0], dy = c[1] - b[1], l = dx * dx + dy * dy || 1; if (cut.slash(cam.position, ray(a[0], a[1], V3()), ray(c[0], c[1], V3()), (p) => { const q = onPage(p), t = ((q[0] - b[0]) * dx + (q[1] - b[1]) * dy) / l; return t > -.15 && t <= 1.05; })) { count(); play.slash(); } }
// a tap cuts too, straight across
function tap(x, y) { let best = null; for (const o of cut.c) for (const m of o.pc || []) for (let i = 0; i <= 6; i++) { const t = mix(m.f, m.t, i / 6); spine(t, o.b, w); const c = V3(); spine((m.f + m.t) / 2, o.b, c); w.sub(c).multiplyScalar(o.L).applyQuaternion(m.q); c.set(w.x, w.z, -w.y).add(m.p); const q = onPage(c), d = Math.hypot(q[0] - x, q[1] - y); if (!best || d < best.d) best = { d, q, o }; } if (!best || best.d > 34) return; w.set(1, 0, 0).applyQuaternion(best.o.q); const a = onPage(best.o.p), b = onPage(V3(w.x, w.z, -w.y).multiplyScalar(.3).add(best.o.p)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, p = [best.q[0] + dy / l * 30, best.q[1] - dx / l * 30], q = [best.q[0] - dy / l * 30, best.q[1] + dx / l * 30]; slash(p, p, q); }
```

A hit throws 26 bits (`splash`: 12 seeds, 14 drops of juice) that are soon slowed down and fall very slowly, so that they hang in the air. On the page an svg path follows the pointer, a thin white wedge .11 s long: the flash of the blade. The cuts made by the scroll get a short flash of their own (`glint(o, t)`: chilli and place of the cut).

## 6. The pan

**`js/pan.js`**

```js
// The pan from above: steel coloured by the fire, oil that reddens where the rings float, bubbles that crowd around everything wet.
import * as THREE from 'three';
import { mat, u, V3, OVER, DEPTH, L } from './light.js';
import { FOOD } from './chilli.js';
export const RO = 1.72; const RIM = 2.14, wok = (r) => -.62 + .86 * Math.pow(r / RIM, 2.6), fr = (x) => x - Math.floor(x), h = (i, k) => fr(Math.sin(i * 78.23 + k * 37.71) * 43758.5453);
export class Pan {
  constructor(n, scene, dark, bubbles) {
    const pts = []; for (let i = 0; i <= 36; i++) { const r = RIM * i / 36; pts.push(new THREE.Vector2(r, wok(r))); } for (let i = 1; i <= 8; i++) { const a = -Math.PI / 2 * 0 + Math.PI * i / 8; pts.push(new THREE.Vector2(RIM + .035 - Math.cos(a) * .035, wok(RIM) + Math.sin(a) * .03)); } for (let i = 1; i <= 8; i++) { const r = RIM + .07 - i * .14; pts.push(new THREE.Vector2(r, wok(r) - .05 - i * .01)); }
    this.at = u(V3()); this.U = { uAt: this.at, uCook: u(0), uHeat: u(0), uSoak: u(0), tNear: u(null), uOilC: u(new THREE.Color(.5, .05, .005)) };
    const lathe = new THREE.LatheGeometry(pts, 96), VS = 'uniform vec3 uAt;out vec3 vW,vN,vP;void main(){vP=position;vW=position+uAt;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}';
    this.pan = new THREE.Mesh(lathe, mat(VS, `${FOOD}uniform float uHeat;in vec3 vW,vN,vP;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float r=length(vP.xz),a=atan(vP.z,vP.x);float br=vn(vec2(r*90.,a*3.))*.5+vn(vec2(r*220.,a*2.))*.5;
      vec3 tint=.5+.5*cos(vec3(.2,1.1,2.9)+r*6.5+vn(vP.xz*2.6)*2.2);vec3 b=mix(vec3(.030,.031,.036),vec3(.10,.055,.03)*tint*1.6+vec3(.012),smoothstep(1.55,1.95,r)*smoothstep(2.2,2.0,r)*.8);b*=.75+.5*br;
      vec2 d=normalize(vP.xz+1e-4),l=normalize(uSunD.xz);float sp=pow(abs(d.x*l.y-d.y*l.x)<1.?1.-abs(d.x*l.y-d.y*l.x):0.,9.);float sh=shade(vW,n);vec3 c=lit(b,n,v,uSky*smoothstep(-.7,.2,vP.y),sh,.45,1.,0.)+(uSunC*.10*sh+uSky*.06)*sp*(.6+.8*br)*smoothstep(1.5,2.1,r);c+=vec3(1.,.30,.05)*uHeat*.05*smoothstep(1.7,2.15,r)*(.7+.5*vn(vec2(a*6.,uT*3.)));o=enc(c,1.);}`, this.U, { side: THREE.DoubleSide }));
    this.panD = new THREE.Mesh(lathe, mat('uniform vec3 uAt;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position+uAt,1.);}', 'void main(){o=vec4(1.);}', this.U, { side: THREE.DoubleSide }));
    const disc = new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2);
    this.oil = new THREE.Mesh(disc, mat(`uniform vec3 uAt;out vec3 vW,vP;void main(){vP=position*${(RO + .02).toFixed(3)};vW=vP+uAt;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`, `${FOOD}uniform sampler2D tNear;uniform float uCook,uHeat,uSoak;uniform vec3 uOilC;in vec3 vW,vP;
float hgt(vec2 p){float t=uT;return vn(p*2.1+vec2(t*.21,-t*.16))*.55+(vn(p*6.5+vec2(-t*.7,t*.55))*.30+vn(p*15.+vec2(t*1.3,t*1.1))*.15)*(.25+uHeat);}
void main(){vec2 p=vP.xz;float r=length(p),e=.02;vec3 v=normalize(uEye-vW);vec2 g=vec2(hgt(p+vec2(e,0.))-hgt(p-vec2(e,0.)),hgt(p+vec2(0.,e))-hgt(p-vec2(0.,e)))/(2.*e);vec3 n=normalize(vec3(-g.x*.13,1.,-g.y*.13));
  vec2 q=p+(vec2(vn(p*2.4+uT*.08),vn(p*2.4+7.-uT*.07))-.5)*.55;vec4 D=texture(tNear,p/${(RO * 2).toFixed(2)}+.5),D2=texture(tNear,q/${(RO * 2).toFixed(2)}+.5);
  float soak=1.-exp(-uSoak*uSoak*5.5*mix(D2.g,D2.b,clamp(uSoak,0.,1.)))*1.;soak=clamp(soak+smoothstep(.75,1.25,uSoak)*.8,0.,1.);
  float dep=.62-.86*pow(r/${RIM},2.6);dep=max(dep,0.);vec3 gold=vec3(.93,.56,.10),red=vec3(.72,.070,.008),burnt=vec3(.10,.028,.008);vec3 body=mix(gold*1.25,red,soak);body=mix(body,burnt,smoothstep(1.15,1.7,uCook));
  float sh=shade(vW,vec3(0.,1.,0.));float ca=0.;{vec2 z=p*3.2+g*.35;float a=1.-abs(vn(z+uT*.25)*2.-1.),b=1.-abs(vn(z*1.7-uT*.2+5.)*2.-1.);ca=pow(a*b,3.);}
  float th=1.-exp(-dep*5.2);vec3 c=body*(uSky*.42+uSunC*sh*(.30+.75*ca*(1.-D.r*.8)))*mix(.38,1.,th);c*=1.-.42*D.r;c=mix(vec3(.02),c,smoothstep(0.,.10,dep+.02));
  vec3 R=reflect(-v,n);float f=.04+.96*pow(1.-max(dot(n,v),0.),5.);c+=env(R,.02)*f*1.15;vec3 H=normalize(v+uSunD);c+=uSunC*pow(max(dot(n,H),0.),420.)*1.4*sh;
  float ed=smoothstep(${(RO - .05).toFixed(3)},${RO.toFixed(3)},r);c+=body*uSky*ed*.55;o=enc(c,smoothstep(${(RO + .018).toFixed(3)},${(RO + .002).toFixed(3)},r));}`, this.U, { ...OVER }));
    // bubbles: domes that grow around the food and burst
    this.nb = bubbles; const bg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); bg.setAttribute('position', pl.attributes.position); bg.setIndex(pl.index); this.B = new THREE.InstancedBufferAttribute(new Float32Array(bubbles * 4), 4); this.B.setUsage(THREE.DynamicDrawUsage); bg.setAttribute('iB', this.B); bg.instanceCount = 0; this.bg = bg; this.b = [];
    this.foam = new THREE.Mesh(bg, mat('in vec4 iB;uniform vec3 uAt;out vec2 vP;out vec3 vW;flat out float vS;void main(){vP=position.xz;vS=iB.w;vW=uAt+vec3(iB.x,.012+iB.z*.35,iB.y)+position*iB.z;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', `uniform vec3 uOilC;in vec2 vP;in vec3 vW;flat in float vS;void main(){float r=length(vP);if(r>1.)discard;float z=sqrt(1.-r*r);vec3 n=normalize(vec3(vP.x,z+.05,vP.y)),v=normalize(uEye-vW);float f=pow(1.-z,2.2);vec3 c=mix(uOilC*1.1,vec3(1.,.80,.52),.45)*(uSky+uSunC*.5)*f*.85;c+=env(reflect(-v,n),.04)*(.05+.35*f);vec3 H=normalize(v+uSunD);c+=uSunC*pow(max(dot(n,H),0.),260.)*1.6;float a=(.10+.62*f)*smoothstep(1.,.93,r);o=vec4(sqrt(clamp(c*.4,0.,1.)),0.)*smoothstep(1.,.93,r)*(.35+.65*f)+vec4(0.,0.,0.,a);}`, this.U, { ...OVER, depthWrite: false }));
    // the gas under it
    this.fire = new THREE.Mesh(new THREE.RingGeometry(1.7, 3.6, 96, 1).rotateX(-Math.PI / 2), mat('uniform vec3 uAt;out vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+uAt+vec3(0.,-.42,0.),1.);}', `uniform float uHeat;in vec3 vP;void main(){float r=length(vP.xz),a=atan(vP.z,vP.x),k=.35+uHeat;float j=floor(a*7.6394),x=fract(a*7.6394)-.5;float len=(.24+.34*k)*(.75+.5*vn(vec2(j*3.1,uT*5.))),t=(r-2.02)/len;float w=.30*(1.-t*.75)*(1.+.25*sin(uT*17.+j*2.));float f=smoothstep(w,w*.35,abs(x+.10*sin(t*5.-uT*9.+j)*t))*smoothstep(1.,.55,t);float core=smoothstep(w*.6,0.,abs(x))*smoothstep(.75,.1,t);vec3 c=mix(vec3(.05,.22,1.5),vec3(.9,.35,.10)*1.5,smoothstep(.45,1.05,t))*f+vec3(.35,.75,1.6)*core*.6;float gl=exp(-abs(r-2.15)*2.6);c+=mix(vec3(.02,.07,.42),vec3(.5,.14,.03),smoothstep(.3,1.,uHeat))*gl*(.45+.55*k);o=vec4(sqrt(clamp(c*k*.4,0.,1.))*smoothstep(3.5,2.5,r),0.);}`, this.U, { ...OVER, depthWrite: false }));
    this.meshes = [this.pan, this.oil, this.foam, this.fire]; this.oil.renderOrder = 2; this.foam.renderOrder = 6; this.fire.renderOrder = 1; for (const m of [...this.meshes, this.panD]) m.frustumCulled = false; scene.add(...this.meshes); dark.add(this.panD);
    // where everything floats: circles that push each other apart until nobody overlaps much
    this.slots = Array.from({ length: n + 20 }, (_, i) => { const a = i * 2.39996, q = Math.sqrt((i + .5) / (n + 20)) * (RO - .18); return { x: Math.cos(a) * q + (h(i, 1) - .5) * .2, z: Math.sin(a) * q + (h(i, 2) - .5) * .2, r: i < n ? .122 + .02 * h(i, 3) : .125 + .035 * h(i, 3), g: i >= n, i }; }); { const T = this.slots; for (let k = 0; k < 20; k++) { const a = T[n + k], b = T[Math.floor(k * n / 20 + h(k, 9) * 4)]; [a.x, b.x] = [b.x, a.x]; [a.z, b.z] = [b.z, a.z]; } } const T = this.slots; for (let k = 0; k < 90; k++) { for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .001, m = (a.r + b.r) * .97; if (d < m) { const s = (m - d) / d * .5; a.x -= dx * s; a.z -= dz * s; b.x += dx * s; b.z += dz * s; } } for (const a of T) { const d = Math.hypot(a.x, a.z), m = RO - a.r * .8; if (d > m) { a.x *= m / d; a.z *= m / d; } } }
    // a small picture of what lies near what: r the food itself, g and b its neighbourhood
    const N = 192, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true }), k = N / (RO * 2); const lay = (grow, soft) => { c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'lighter'; for (const s of T) { if (s.g && soft > .1) continue; const x = (s.x + RO) * k, y = (s.z + RO) * k, R = (s.r + grow) * k, gr = c.createRadialGradient(x, y, Math.max(0, (s.r - soft) * k), x, y, R); gr.addColorStop(0, 'rgba(255,255,255,' + (soft > .1 ? .55 : 1) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); } return c.getImageData(0, 0, N, N).data; };
    const A = lay(.045, .02), B = lay(.16, .15), C = lay(.42, .15), D = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { D[i * 4] = A[i * 4]; D[i * 4 + 1] = B[i * 4]; D[i * 4 + 2] = C[i * 4]; D[i * 4 + 3] = 255; } const t = new THREE.DataTexture(D, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.U.tNear.value = t;
  }
  show(on) { for (const m of this.meshes) m.visible = on; this.panD.visible = on; }
  // heat 0..1.3: how many bubbles live
  boil(dt, heat, T) {
    const want = Math.round(this.nb * Math.min(1, heat) * .96), b = this.b, wet = T.filter((s) => s.in > .98); if (wet.length) { let add = Math.min(want - b.length, Math.ceil(this.nb * dt * 3.2)); while (add-- > 0) { const s = wet[Math.floor(Math.random() * wet.length)], a = Math.random() * 6.2832, d = s.r * (.86 + Math.random() * .45); b.push({ x: s.x + Math.cos(a) * d, z: s.z + Math.sin(a) * d, r: .010 + .050 * Math.pow(Math.random(), 2.6), t: 0, l: .22 + Math.random() * .7, dx: Math.cos(a) * .10, dz: Math.sin(a) * .10 }); } }
    let n = 0; const A = this.B.array; for (let i = b.length - 1; i >= 0; i--) { const q = b[i]; q.t += dt; if (q.t > q.l) { b[i] = b[b.length - 1]; b.pop(); continue; } q.x += q.dx * dt; q.z += q.dz * dt; } for (const q of b) { const k = q.t / q.l, d = Math.hypot(q.x, q.z); if (d > RO - .03) continue; A[n * 4] = q.x; A[n * 4 + 1] = q.z; A[n * 4 + 2] = q.r * Math.min(1, k * 3.2) * (1 + .25 * k); A[n * 4 + 3] = k; n++; } this.bg.instanceCount = n; this.B.needsUpdate = true;
  }
}
```

**`js/small.js`**

```js
// Small things: peppercorns, seeds, sesame, flakes, drops of juice, slices of garlic.
import * as THREE from 'three';
import { mat, u, HEAD, L } from './light.js';
import { FOOD } from './chilli.js';
const VS = 'in vec4 iA;in vec2 iB;out vec3 vW,vN,vL;void main(){vec3 p=position;float w=vn(p.xy*7.+iB.x*9.)+vn(p.yz*8.+iB.x*5.);float s=sin(iB.x),c=cos(iB.x);vec3 q=p*(1.+.09*(w-1.));vec3 r=vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z);vL=p+iB.x;vW=r*iA.w+iA.xyz;vN=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}';
export class Corns {
  constructor(n) { const g = new THREE.InstancedBufferGeometry(), s = new THREE.IcosahedronGeometry(1, 5); g.setAttribute('position', s.attributes.position); this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('iA', this.A); g.setAttribute('iB', this.B); g.instanceCount = n; this.g = g;
    this.mesh = new THREE.Mesh(g, mat(VS, `${FOOD}in vec3 vW,vN,vL;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);float a=vn(vL.xy*9.)+.6*vn(vL.yz*17.);vec3 g=vec3(vn(vL.xy*9.+vec2(.1,0.))-vn(vL.xy*9.),vn(vL.yz*11.+vec2(0.,.1))-vn(vL.yz*11.),vn(vL.zx*9.+vec2(.1,0.))-vn(vL.zx*9.));n=normalize(n+g*3.4);vec3 b=mix(vec3(.010,.007,.006),vec3(.055,.030,.020),smoothstep(.5,1.2,a));o=enc(lit(b,n,v,mix(uTab*.3,uSky,.5+.5*n.y),shade(vW,n),.72,1.,0.),1.);}`)); this.dark = new THREE.Mesh(g, mat(VS, 'in vec3 vW,vN,vL;void main(){o=vec4(1.);}')); this.mesh.frustumCulled = this.dark.frustumCulled = false; }
  at(i, x, y, z, r, t) { this.A.setXYZW(i, x, y, z, r); this.B.setXY(i, t, 0); }
  end(n) { this.g.instanceCount = n; this.A.needsUpdate = this.B.needsUpdate = true; }
}

// seeds, sesame, flakes and drops: little balls pressed into shape. iB: the three half widths and the shine; iC: colour and how deep in the oil its light goes
export class Grains {
  constructor(n) { const g = new THREE.InstancedBufferGeometry(), s = new THREE.IcosahedronGeometry(1, 2), a = (k) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); x.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, x); return x; }; g.setAttribute('position', s.attributes.position); this.P = a('iP'); this.Q = a('iQ'); this.B = a('iB'); this.C = a('iC'); g.instanceCount = 0; this.g = g; this.max = n; this.i = 0;
    const V = 'in vec4 iP,iQ,iB,iC;out vec3 vW,vN;flat out vec4 vC;flat out float vG;void main(){vec3 k=iB.xyz*iP.w,p=position;p.x*=1.-.28*p.y;vec3 w=turn(iQ,p*k)+iP.xyz;vW=w;vN=turn(iQ,normalize(position/k));vC=iC;vG=iB.w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}';
    this.mesh = new THREE.Mesh(g, mat(V, `${FOOD}in vec3 vW,vN;flat in vec4 vC;flat in float vG;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);o=enc(lit(vC.rgb,n,v,mix(uTab*.4,uSky,.5+.5*n.y)*vC.a,shade(vW,n),vG,vC.a,.6),1.);}`)); this.dark = new THREE.Mesh(g, mat(V, 'in vec3 vW,vN;void main(){o=vec4(1.);}')); this.mesh.frustumCulled = this.dark.frustumCulled = false; }
  begin() { this.i = 0; }
  add(x, y, z, k, q, a, b, c, gloss, col, light = 1) { const i = this.i; if (i >= this.max) return; this.P.setXYZW(i, x, y, z, k); this.Q.setXYZW(i, q.x, q.y, q.z, q.w); this.B.setXYZW(i, a, b, c, gloss); this.C.setXYZW(i, col[0], col[1], col[2], light); this.i++; }
  end() { this.g.instanceCount = this.i; this.mesh.visible = this.i > 0; for (const k of ['P', 'Q', 'B', 'C']) this[k].needsUpdate = true; }
}
// garlic: a thin slice with a rounded, slightly lopsided edge. iC: cooked, seed
export class Garlic {
  constructor(n) { const P = [], I = [], R = [0, .45, .85, .97, 1, .97, .85, .45, 0], Y = [1, 1, .95, .55, 0, -.55, -.95, -1, -1], k = 22; for (let i = 0; i < R.length; i++) for (let j = 0; j <= k; j++) P.push(R[i], Y[i], j / k); for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j; I.push(a, a + k + 2, a + 1, a, a + k + 1, a + k + 2); }
    const g = new THREE.InstancedBufferGeometry(), a = (m) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); x.setUsage(THREE.DynamicDrawUsage); g.setAttribute(m, x); return x; }; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.P = a('iP'); this.Q = a('iQ'); this.C = a('iC'); g.instanceCount = 0; this.g = g; this.max = n; this.i = 0; this.U = { uOil: u(-99), uOilC: u(new THREE.Color(.5, .05, .005)) };
    const V = 'in vec4 iP,iQ,iC;out vec3 vW,vN,vL;flat out vec4 vC;void main(){float a=position.z*6.2831853,s=iC.y*30.,r=1.+.10*cos(a+s)+.07*cos(2.*a+s*1.7)+.035*cos(3.*a+s*.6),h=.11;vec3 d=vec3(cos(a),0.,sin(a));float bend=.10*position.x*position.x*cos(a*2.+s);vec3 p=d*position.x*r+vec3(0.,position.y*h+bend,0.);vec3 n=normalize(d*(1.-abs(position.y))*1.4+vec3(0.,position.y,0.));vL=vec3(position.x,a,position.y);vW=turn(iQ,p*iP.w)+iP.xyz;vN=turn(iQ,n);vC=iC;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}';
    this.mesh = new THREE.Mesh(g, mat(V, `${FOOD}in vec3 vW,vN,vL;flat in vec4 vC;uniform float uOil;uniform vec3 uOilC;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);float r=vL.x,k=vC.x,w=vn(vec2(vL.y*3.+vC.y*20.,r*5.));float kk=k*(1.-.18*w)+(r-.55)*.30*smoothstep(.1,.6,k);vec3 b=mix(vec3(.60,.55,.40),vec3(.66,.42,.12),smoothstep(.1,.62,kk));b=mix(b,vec3(.52,.20,.035),smoothstep(.55,1.05,kk));b=mix(b,vec3(.035,.018,.010),smoothstep(1.1,1.6,kk));b*=.93+.14*w;float core=smoothstep(.20,.12,length(vec2(r*cos(vL.y),r*sin(vL.y)*2.2)));b=mix(b,b*vec3(.86,.92,.62),core*.6*(1.-smoothstep(.3,.9,k)));n=normalize(n+(w-.5)*.18*vec3(1.,0.,1.));
      vec3 soft=mix(uTab*.4,uSky,.5+.5*n.y);vec3 c=lit(b,n,v,soft,shade(vW,n),.80,1.,.55);float d=uOil-vW.y;if(d>-.02){float a=smoothstep(-.02,.02,d)*(1.-exp(-max(d,0.)*16.)*.75);c=mix(c*mix(vec3(1.),uOilC*1.6,.5*smoothstep(-.02,.02,d)),uOilC*(soft+uSunC*.35),a);}o=enc(c,1.);}`, this.U, { side: THREE.DoubleSide })); this.dark = new THREE.Mesh(g, mat(V, 'in vec3 vW,vN,vL;void main(){o=vec4(1.);}', {}, { side: THREE.DoubleSide })); this.mesh.frustumCulled = this.dark.frustumCulled = false; }
  begin() { this.i = 0; }
  add(x, y, z, k, q, cook, seed) { const i = this.i; if (i >= this.max) return; this.P.setXYZW(i, x, y, z, k); this.Q.setXYZW(i, q.x, q.y, q.z, q.w); this.C.setXYZW(i, cook, seed, 0, 0); this.i++; }
  end() { this.g.instanceCount = this.i; this.mesh.visible = this.i > 0; for (const k of ['P', 'Q', 'C']) this[k].needsUpdate = true; }
}
```

`pan.slots` are 104 places for rings and 20 for garlic, spread so that nothing lies on anything. The rings that come from your own cuts go first; the others fall out of the air. 170 grains of sesame follow. Cooking goes by hand (`fry.k` + .33 per second while held) or by the scroll, which never goes beyond .98. Golden counts between .88 and 1.2, black begins at 1.3.

## 7. The jar

A scene of its own with a softer light (`uSet` 1). Thick glass with a neck, oil and crisps inside as one picture seen through the glass, a label that is a 2D canvas, a stream, a lid.

**`js/jar.js`**

```js
// The jar: glass, what is in it, a blue label that looks at you, an enamel lid. It fills while you scroll.
import * as THREE from 'three';
import { mat, u, V3, OVER, L, lin } from './light.js';
import { FOOD } from './chilli.js';
const PROF = [[.02, 0], [.78, 0], [.88, .010], [.945, .045], [.985, .11], [1, .20], [1, 1.40], [.988, 1.50], [.950, 1.595], [.895, 1.665], [.862, 1.72], [.855, 1.78], [.855, 1.93], [.868, 1.955], [.855, 1.985], [.80, 1.985]], rAt = (y, k = 0) => { for (let i = 1; i < PROF.length - 2; i++) if (y <= PROF[i + 1][1] && i > 1) { const a = PROF[i], b = PROF[i + 1], t = (y - a[1]) / Math.max(1e-5, b[1] - a[1]); return a[0] + (b[0] - a[0]) * t - k; } return .85 - k; };
const smooth = (P, n) => { const c = new THREE.SplineCurve(P.map(([x, y]) => new THREE.Vector2(x, y))); return c.getPoints(n); };
export const FLOOR = .085, FULL = 1.70;
export class Jar {
  constructor(crisp, eyesN = 6) {
    this.scene = new THREE.Scene(); this.dark = new THREE.Scene(); this.at = u(V3()); this.spin = u(0); this.U = { uAt: this.at, uSpin: this.spin, tCrisp: u(crisp), uLev: u(0), uPour: u(0), uBg: u(lin('#e2261b')), uBg2: u(lin('#ff5a2c')), uHeat: u(0), uFlow: u(0) };
    const VS = 'uniform vec3 uAt;uniform float uSpin;out vec3 vW,vN,vL;void main(){float c=cos(uSpin),s=sin(uSpin);mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vL=position;vW=m*position+uAt;vN=m*normal;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}';
    // the red room: wall and floor are one surface; the shadow of the jar lies on it
    this.room = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat('uniform mat4 uInv;out vec3 vD;void main(){vec4 p=uInv*vec4(position.xy,1.,1.);vD=p.xyz/p.w-uEye;gl_Position=vec4(position.xy,1.,1.);}', `uniform vec3 uBg,uBg2,uAt;in vec3 vD;void main(){vec3 d=normalize(vD),c0=normalize(vec3(uAt.x,1.0,uAt.z)-uEye);vec2 e=vec2(d.x-c0.x,(d.y-c0.y)*1.15);vec3 base=mix(uBg,uBg2,exp(-dot(e,e)*16.))*1.62;
      float t=d.y<-.002?-uEye.y/d.y:1e3;vec3 p=uEye+d*t;vec2 q=p.xz-uAt.xz;float f=smoothstep(22.,8.,t),r=length(q),lift=smoothstep(.9,.0,abs(uAt.y));float ao=1.-.72*exp(-max(r-.84,0.)*3.6)*lift*step(-.5,uAt.y);float sh=t<60.?shade(p,vec3(0.,1.,0.)):1.;
      vec3 fl=base*mix(1.,ao*mix(.50,1.04,sh),f);fl+=uBg2*.55*exp(-pow((r-1.35)*1.5,2.))*smoothstep(.1,-1.,dot(normalize(q+1e-4),normalize(uSunD.xz)))*lift*f*sh;o=enc(fl,1.);}`, { ...this.U, uInv: u(new THREE.Matrix4()) }, { depthWrite: false, depthTest: false })); this.room.renderOrder = -10;
    const outer = new THREE.LatheGeometry(smooth(PROF, 110), 96), glassF = `uniform float uLev;in vec3 vW,vN,vL;uniform float uBack;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float nv=max(dot(n,v),0.),F=.04+.96*pow(1.-nv,5.);vec3 R=reflect(-v,n);float e=pow(1.-nv,2.6);vec3 c=env(R,.012)*(F*1.15+.045)*(uBack>.5?.35:1.);
      vec3 T=refract(-v,n,.72);c+=env(vec3(T.x,T.y,abs(T.z)),.10)*e*.16;float bot=smoothstep(.13,.0,vL.y);c+=(uTab*.9+vec3(.12))*bot*(.18+.7*pow(abs(sin(vL.y*46.+atan(vL.x,vL.z)*0.)),6.)*.5);float neck=smoothstep(1.92,1.96,vL.y);c+=vec3(.5)*neck*e*.6;float a=(uBack>.5?.10:.06)+e*.34;c+=uTab*e*.10;o=vec4(sqrt(clamp(c*.4,0.,1.)),a);}`;
    this.back = new THREE.Mesh(outer, mat(VS, glassF, { ...this.U, uBack: u(1) }, { ...OVER, side: THREE.BackSide, depthWrite: false })); this.front = new THREE.Mesh(outer, mat(VS, glassF, { ...this.U, uBack: u(0) }, { ...OVER, depthWrite: false })); this.back.renderOrder = 1; this.front.renderOrder = 8;
    // what is in it: the unrolled picture, seen through the bend of the glass; oil stands above the pieces
    const CR = `uniform sampler2D tCrisp;uniform float uLev,uHeat,uFlow;vec3 crisp(vec2 q){vec3 c=texture(tCrisp,vec2(fract(q.x/6.2831853+.5),clamp(q.y/1.75,.004,.996))).rgb;c*=c;return mix(c,c*vec3(.80,.52,.55),uHeat);}`;
    const inner = new THREE.LatheGeometry(smooth(PROF, 110).filter((p) => p.y <= FULL + .05).map((p) => new THREE.Vector2(Math.max(0, p.x * .985 - .002), FLOOR + (p.y) * (FULL + .05 - FLOOR) / (FULL + .05))), 96);
    this.fill = new THREE.Mesh(inner, mat(VS, `${CR}in vec3 vW,vN,vL;void main(){float a=atan(vL.x,vL.z),w=.012*sin(a*3.+uT*2.)*uFlow+.02*(vn(vec2(a*4.,uT*1.4))-.5)*uFlow;if(vL.y>uLev+w)discard;vec3 n=normalize(vN),v=normalize(uEye-vW);float nv=max(dot(n,v),0.);vec3 c=crisp(vec2(a,vL.y-FLOOR_*0.));
      float set=smoothstep(uLev-.02,uLev-.30,vL.y);vec3 oil=mix(vec3(.62,.060,.006),vec3(.36,.016,.004),uHeat)*(.55+.45*vn(vec2(a*6.,vL.y*9.)));c=mix(mix(oil,c,.50),c,set);float k=.34+.95*max(dot(n,normalize(vec3(-.55,.35,.76))),0.)+.18*max(dot(n,vec3(.9,.1,.4)),0.);c*=k*mix(.55,1.15,pow(nv,.7))*1.85;c*=mix(.45,1.,smoothstep(.0,.22,vL.y-.07));c+=oil*.35*pow(1.-nv,2.);float line=smoothstep(.035,.0,abs(vL.y-uLev-w+.012));c+=oil*1.6*line+vec3(.30,.10,.04)*line*.5;o=enc(c,1.);}`.replace('FLOOR_*0.', '0.'), this.U)); this.fill.renderOrder = 3;
    this.top = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), mat('uniform vec3 uAt;uniform float uLev,uRad;out vec3 vW,vL;void main(){vL=position*uRad;vW=vL+vec3(0.,uLev,0.)+uAt;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', `${CR}in vec3 vW,vL;uniform float uRad;void main(){vec3 v=normalize(uEye-vW);float r=length(vL.xz),t=uT;float g=vn(vL.xz*9.+t*uFlow*3.)-.5;vec3 n=normalize(vec3(g*.5*uFlow+vL.x*.2*exp(-r*5.)*uFlow,1.,(vn(vL.zx*9.-t*uFlow*3.)-.5)*.5*uFlow));vec3 c=crisp(vec2(vL.x*1.6,.6+vL.z*.5));vec3 oil=mix(vec3(.66,.075,.008),vec3(.36,.018,.004),uHeat);c=mix(oil*(.8+.4*g),c,.42)*1.7;float f=.04+.96*pow(1.-max(dot(n,v),0.),5.);c+=env(reflect(-v,n),.05)*f*.9;c*=mix(.55,1.,smoothstep(uRad,uRad*.80,r));o=enc(c,1.);}`, { ...this.U, uRad: u(.9) })); this.top.renderOrder = 4;
    // the pour
    const st = new THREE.CylinderGeometry(1, 1, 1, 40, 60, true).translate(0, .5, 0); this.stream = new THREE.Mesh(st, mat(`uniform vec3 uAt;uniform float uLev,uPour,uEnd;out vec3 vW,vN,vL;void main(){float y=uLev+position.y*(7.-uLev),t=uT,a=atan(position.x,position.z);float rad=(.155+.05*smoothstep(1.2,.0,y-uLev)*exp(-(y-uLev)*4.)+.045*(vn(vec2(a*1.3,y*1.6+t*7.))-.5)+.03*(vn(vec2(a*3.+4.,y*4.+t*9.))-.5))*uPour;vec3 p=vec3(sin(a)*rad+.03*sin(y*1.7+t*4.),y,cos(a)*rad);vL=vec3(a,y,rad);vW=p+vec3(uAt.x,uAt.y,uAt.z);vN=vec3(sin(a),0.,cos(a));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`, `${CR}${FOOD}uniform float uPour,uEnd;in vec3 vW,vN,vL;void main(){if(vL.y>uEnd)discard;vec3 v=normalize(uEye-vW);float g=vn(vec2(vL.x*3.,vL.y*3.+uT*8.));vec3 n=normalize(vN+.5*(g-.5));vec3 c=crisp(vec2(vL.x*.5+floor(uT*0.),fract((vL.y*.22+uT*1.15)*.5)*1.6+.05));vec3 oil=vec3(.70,.085,.008);float nv=max(dot(n,v),0.);c=mix(oil*(.7+.5*g),c,.55*smoothstep(.2,.7,nv));c*=(.55+.8*max(dot(n,normalize(vec3(-.5,.4,.75))),0.))*1.9;c+=env(reflect(-v,n),.06)*(.05+.5*pow(1.-nv,4.));o=enc(c,1.);}`, { ...this.U, uEnd: u(99) }, { side: THREE.FrontSide })); this.stream.renderOrder = 5;
    // the label
    const A = 1.30, Y0 = .33, Y1 = 1.31; this.cv = document.createElement('canvas'); this.cv.width = 1344; this.cv.height = Math.round(1344 * (Y1 - Y0) / (2 * A * 1.008)); this.tex = new THREE.CanvasTexture(this.cv); Object.assign(this.tex, { colorSpace: THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
    const lg = new THREE.CylinderGeometry(1.008, 1.008, Y1 - Y0, 72, 1, true, -A, 2 * A).translate(0, (Y0 + Y1) / 2, 0); this.E = { uEyeAt: u(Array.from({ length: eyesN }, () => new THREE.Vector4(0, 0, 0, 0))), uLook: u(Array.from({ length: eyesN }, () => new THREE.Vector2())), uShut: u(0) };
    this.label = new THREE.Mesh(lg, mat('uniform vec3 uAt;uniform float uSpin;out vec3 vW,vN;out vec2 vU;void main(){float c=cos(uSpin),s=sin(uSpin);mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vU=uv;vW=m*position+uAt;vN=m*normal;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', `${FOOD}uniform sampler2D tLab;uniform vec4 uEyeAt[${eyesN}];uniform vec2 uLook[${eyesN}];uniform float uShut,uAsp;in vec3 vW,vN;in vec2 vU;
float disc(vec2 p,float r,float e){return smoothstep(r+e,r-e,length(p));}
void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);vec3 b=texture(tLab,vU).rgb;b*=b;vec2 q=vec2(vU.x*uAsp,vU.y);float e=fwidth(q.y)*.8;for(int i=0;i<${eyesN};i++){vec4 E=uEyeAt[i];if(E.z<=0.)continue;vec2 d=(q-vec2(E.x*uAsp,E.y))/E.z;if(length(d)>1.02)continue;float ee=e/E.z;vec2 l=uLook[i];vec2 w=d-l*.36;vec3 c=b;c=mix(c,vec3(.50,.006,.012),disc(w,.60,ee));c=mix(c,vec3(.78,.05,.03),disc(w,.50,ee));c=mix(c,vec3(.018,.009,.008),disc(w-l*.05,.34,ee));c=mix(c,vec3(1.),disc(w-l*.05-vec2(-.12,.13),.085,ee));
    float lid=uShut*(1.+.0*d.x),up=smoothstep(1.-lid*1.12-ee,1.-lid*1.12+ee,d.y+.16*lid*(1.-d.x*d.x)),dn=smoothstep(1.-lid*.82-ee,1.-lid*.82+ee,-d.y+.10*lid*(1.-d.x*d.x));float in_=disc(d,.985,ee);c=mix(c,vec3(.50,.006,.012),max(up,dn)*in_*step(.001,lid));b=mix(b,c,in_);}
  float g=vn(vU*vec2(900.,340.));b*=.97+.05*g;float ed=min(min(vU.x*uAsp,(1.-vU.x)*uAsp),min(vU.y,1.-vU.y));float k=.40+1.05*max(dot(n,normalize(vec3(-.55,.35,.76))),0.)+.20*max(dot(n,vec3(.9,.1,.4)),0.);vec3 c=b*k*1.75;c+=env(reflect(-v,n),.30)*.035;o=enc(c*mix(.8,1.,smoothstep(0.,.012,ed)),1.);}`, { ...this.U, ...this.E, tLab: u(this.tex), uAsp: u(this.cv.width / this.cv.height) })); this.label.renderOrder = 9;
    const lp = [[0, 2.055], [.60, 2.055], [.80, 2.050], [.890, 2.030], [.928, 1.985], [.934, 1.90], [.934, 1.765], [.950, 1.750], [.956, 1.730], [.948, 1.712], [.930, 1.708], [.90, 1.712]]; this.lidY = u(0); this.lidR = u(0);
    this.lid = new THREE.Mesh(new THREE.LatheGeometry(smooth(lp, 70), 96), mat('uniform vec3 uAt;uniform float uLidY,uLidR;out vec3 vW,vN,vL;void main(){vL=position;vec3 p=position;p.y-=1.71;float a=uLidR*.09;p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;p.y+=1.71;vW=p+uAt+vec3(0.,uLidY,0.);vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', `${FOOD}in vec3 vW,vN,vL;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float rim=smoothstep(1.765,1.750,vL.y);vec3 b=mix(vec3(.82,.81,.79),vec3(.50,.006,.012),rim);float k=.42+.95*max(dot(n,normalize(vec3(-.55,.35,.76))),0.)+.45*max(n.y,0.)+.2*max(dot(n,vec3(.9,.1,.4)),0.);vec3 c=b*(k*1.45+uTab*.35*max(-n.y*.5+.5,0.));float f=.04+.96*pow(1.-max(dot(n,v),0.),5.);c+=env(reflect(-v,n),.03)*(f+.02);o=enc(c,1.);}`, { ...this.U, uLidY: this.lidY, uLidR: this.lidR }, { side: THREE.DoubleSide })); this.lid.renderOrder = 10;
    const dk = (g, vs, un = {}) => new THREE.Mesh(g, mat(vs, 'void main(){o=vec4(1.);}', { ...this.U, ...un }, { side: THREE.DoubleSide })); this.d1 = dk(outer, 'uniform vec3 uAt;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position+uAt,1.);}'); this.d2 = dk(this.lid.geometry, 'uniform vec3 uAt;uniform float uLidY;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position+uAt+vec3(0.,uLidY,0.),1.);}', { uLidY: this.lidY });
    this.scene.add(this.room, this.back, this.fill, this.top, this.stream, this.front, this.label, this.lid); this.dark.add(this.d1, this.d2); for (const s of [this.scene, this.dark]) s.traverse((o) => { o.frustumCulled = false; });
  }
  // level 0..1, pour 0..1, lid 0 (up there) .. 1 (screwed on)
  set(level, pour, lid, flow) { const y = FLOOR + .02 + (FULL - FLOOR - .02) * level; this.U.uLev.value = y; this.top.material.uniforms.uRad.value = Math.max(.05, rAt(y, .02)); this.fill.visible = this.top.visible = level > .001; this.U.uPour.value = pour; this.stream.visible = pour > .01; this.U.uFlow.value = flow; const e = Math.min(1, lid / .62), b = e < 1 ? 0 : Math.abs(Math.sin((lid - .62) / .38 * Math.PI * 1.5)) * .10 * (1 - lid) / .38; this.lidY.value = (1 - e * e) * 5 + b; this.lidR.value = b * 6; this.lid.visible = this.d2.visible = lid > .001; }
}
```

**`js/mark.js`**

```js
// The name in flat: the outlines of the three trays, for the header and for the label.
export const BOX = [-2.62, -.62, 8.50, 4.72], AT = [0, 3.42, 5.78]; // the wide layout, in units of one chilli
const T = .10;
function rings(m) { return m.letters.flatMap((l, i) => l.loops.map((q, j) => ({ hole: l.k === 'A' && j === 1, eye: l.k === 'I' && j > 0 ? j - 1 : -1, p: Array.from({ length: q.n }, (_, s) => [q.p[s * 4] / 4096 + AT[i], q.p[s * 4 + 1] / 4096, q.p[s * 4 + 2] / 4096, q.p[s * 4 + 3] / 4096]) }))); }
const path = (p, off, f) => p.map(([x, y, a, b], i) => (i ? 'L' : 'M') + f(x + a * off, y + b * off)).join('') + 'Z';
// as an svg: the eyes are left to the page, so that they can look around
export function svg(m, red = '#b3101a', white = '#fff') { const f = (x, y) => `${(x - BOX[0]).toFixed(2)} ${(BOX[3] - y).toFixed(2)}`, R = rings(m); let a = '', b = ''; for (const r of R) { a += path(r.p, r.hole ? T : T, f); b += path(r.p, 0, f); } const e = m.eyes.map(([x, y]) => [x + AT[1] - BOX[0], BOX[3] - y]); return `<svg viewBox="0 0 ${(BOX[2] - BOX[0]).toFixed(2)} ${(BOX[3] - BOX[1]).toFixed(2)}" aria-hidden="true"><path fill="${red}" fill-rule="evenodd" d="${a}"/><path fill="${white}" fill-rule="evenodd" d="${b}"/>${e.map(([x, y]) => `<g class="eye" style="transform-origin:${x.toFixed(2)}px ${y.toFixed(2)}px"><circle class="iris" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".36" fill="${red}"/><circle class="iris" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".20" fill="#1a0a08"/></g>`).join('')}</svg>`; }
export function word(g, m, x, y, s, red = '#b3101a') { const f = (a, b) => [x + (a - (BOX[0] + BOX[2]) / 2) * s, y - (b - (BOX[1] + BOX[3]) / 2) * s], R = rings(m), draw = (off, c) => { g.beginPath(); for (const r of R) { r.p.forEach(([a, b, u, v], i) => { const q = f(a + u * off, b + v * off); if (i) g.lineTo(...q); else g.moveTo(...q); }); g.closePath(); } g.fillStyle = c; g.fill('evenodd'); }; draw(T, red); draw(0, '#fffdf8'); return m.eyes.map(([a, b]) => [...f(a + AT[1], b), m.er * s]); }
// the label: one ouch, two, or three, each louder than the one before
export function label(cv, m, n, t, blue = '#86cdde') {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, red = '#a50d17'; g.fillStyle = blue; g.fillRect(0, 0, W, H); g.fillStyle = red; g.fillRect(0, 16, W, 7); g.fillRect(0, H - 23, W, 7);
  const S = [[60], [24, 42], [14, 21.5, 31]][n], hh = BOX[3] - BOX[1], gap = 11, tot = S.reduce((a, s) => a + s * hh, 0) + gap * (S.length - 1); let y = 36 + (H - 36 - 82 - tot) / 2; const E = []; for (const s of S) { E.push(...word(g, m, W / 2, y + s * hh / 2, s, red)); y += s * hh + gap; }
  g.fillStyle = red; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '700 27px "Aie Texte"'; g.fillText(t.what, W / 2, H - 44);
  for (const [x, a, b] of [[W * .150, t.heat[n], t.unit], [W * .850, '250 g', t.net]]) { g.font = '400 58px "Aie Titre"'; g.fillText(a, x, H * .47); g.font = '700 24px "Aie Texte"'; g.fillText(b, x, H * .47 + 36); }
  return E.map(([x, yy, r]) => [x / W, 1 - yy / H, r / H]);
}
```

`label()` draws one, two or three rows of the name and returns where the eyes are, so that the shader can put irises there: they look at the pointer (spring 120/13), blink, and are pressed shut by .10, .34 and .56 as it gets hotter, trembling at the last level.

## 8. The milk

**`js/milk.js`**

```js
// A bath of milk, and two slices of cucumber for the eyes.
import * as THREE from 'three';
import { mat, u, V3, L } from './light.js';
import { FOOD } from './chilli.js';
export class Milk {
  constructor(scene, dark) {
    this.at = u(V3()); this.U = { uAt: this.at, uRip: u(Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -9, 0))), uWet: u([new THREE.Vector3(), new THREE.Vector3()]) }; this.i = 0;
    this.bath = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat('uniform vec3 uAt;out vec3 vW;void main(){vec3 w=position*vec3(60.,1.,60.)+uAt;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', `${FOOD}uniform vec4 uRip[10];uniform vec3 uWet[2];in vec3 vW;
float hgt(vec2 p){float h=.034*vn(p*.55+vec2(uT*.10,uT*.07))+.012*vn(p*1.5-vec2(uT*.16,uT*.05));for(int i=0;i<10;i++){float t=uT-uRip[i].z;if(t<0.||t>4.5||uRip[i].w<=0.)continue;float d=length(p-uRip[i].xy),r=t*1.55;h+=uRip[i].w*exp(-pow((d-r)/.26,2.))*cos((d-r)*11.)*exp(-t*1.05)*smoothstep(4.5,3.,t);}
  for(int i=0;i<2;i++){float d=length(p-uWet[i].xy),r=uWet[i].z;if(r>0.)h+=.035*exp(-abs(d-r)*7.);}return h;}
void main(){vec2 p=vW.xz;float e=.03,h=hgt(p);vec2 g=vec2(hgt(p+vec2(e,0.))-h,hgt(p+vec2(0.,e))-h)/e;vec3 n=normalize(vec3(-g.x*2.1,1.,-g.y*2.1)),v=normalize(uEye-vW);float nl=max(dot(n,uSunD),0.),sh=shade(vW,vec3(0.,1.,0.));vec3 b=vec3(.90,.885,.850);
  float ao=1.;for(int i=0;i<2;i++){float d=length(p-uWet[i].xy),r=uWet[i].z;if(r>0.)ao*=1.-.30*exp(-max(d-r,0.)*5.);}
  vec3 c=b*(uSky*.80*ao+uSunC*(.10+.92*nl)*mix(.58,1.,sh)*.98);c=mix(c,b*b*2.0,.12);vec3 H=normalize(v+uSunD);c+=uSunC*.10*pow(max(dot(n,H),0.),70.)*sh;c+=env(reflect(-v,n),.20)*.035;o=enc(c,1.);}`, this.U)); this.bath.frustumCulled = false; scene.add(this.bath);
    const P = [], I = [], R = [0, .3, .6, .88, .97, 1, 1, .97, .88, 0], Y = [1, 1, 1, 1, .92, .6, -.6, -.92, -1, -1], k = 72; for (let i = 0; i < R.length; i++) for (let j = 0; j <= k; j++) P.push(R[i], Y[i], j / k); for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j; I.push(a, a + 1, a + k + 2, a, a + k + 2, a + k + 1); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.P = new THREE.InstancedBufferAttribute(new Float32Array(8), 4); this.Q = new THREE.InstancedBufferAttribute(new Float32Array(8), 4); g.setAttribute('iP', this.P); g.setAttribute('iQ', this.Q); g.instanceCount = 2;
    const V = 'in vec4 iP,iQ;out vec3 vW,vN,vL;flat out float vI;void main(){float a=position.z*6.2831853,s=float(gl_InstanceID)*2.;vec3 d=vec3(cos(a),0.,sin(a));float r=1.+.018*cos(2.*a+s)+.012*cos(3.*a);vec3 p=d*position.x*r+vec3(0.,position.y*.10+.05*position.x*position.x*cos(2.*a+s),0.);vL=vec3(position.x,a,position.y);vI=s;vW=turn(iQ,p*iP.w)+iP.xyz;vN=turn(iQ,normalize(d*smoothstep(.93,1.,position.x)*1.2+vec3(0.,position.y*(1.05-smoothstep(.95,1.,position.x)),0.)));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}';
    this.cuke = new THREE.Mesh(g, mat(V, `${FOOD}in vec3 vW,vN,vL;flat in float vI;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);float r=vL.x,a=vL.y+vI;vec2 p=vec2(cos(a),sin(a))*r;float w=vn(p*22.),w2=vn(p*60.);vec3 b=mix(vec3(.44,.55,.20),vec3(.56,.65,.32),w);b=mix(b,vec3(.33,.50,.12),smoothstep(.78,.92,r));b=mix(b,mix(vec3(.030,.095,.018),vec3(.085,.20,.035),vn(vec2(a*14.,1.))),smoothstep(.935,.955,r));
      float l=abs(fract(a/6.2831853*3.+.5)-.5)*2.;float rib=smoothstep(.10,.02,abs(l-1.))*smoothstep(.66,.5,r);b=mix(b,vec3(.72,.78,.50),rib*.6);float core=smoothstep(.62,.30,r)*(1.-rib);b=mix(b,vec3(.40,.52,.17)*(.8+.4*w2),core*.75);
      float sd=0.;vec2 q;for(int i=0;i<15;i++){float f=float(i),k=floor(f/5.),an=(k+.5)/3.*6.2831853-1.5708*0.+(mod(f,5.)-2.)*.30,rr=.40+.10*h11(f*3.1)-.05*abs(mod(f,5.)-2.);q=p-vec2(cos(an),sin(an))*rr;vec2 e=vec2(dot(q,vec2(cos(an),sin(an))),dot(q,vec2(-sin(an),cos(an))));float d=length(e*vec2(8.5,19.));sd=max(sd,smoothstep(1.,.72,d));}b=mix(b,vec3(.78,.77,.52),sd*.9);
      n=normalize(n+(vec3(w2,0.,w)-.5)*.16*step(.5,vL.z));vec3 c=lit(b,n,v,uSky*(.55+.45*n.y),shade(vW,n),.80,1.,.5);o=enc(c,1.);}`)); this.cukeD = new THREE.Mesh(g, mat(V, 'in vec3 vW,vN,vL;flat in float vI;void main(){o=vec4(1.);}')); this.cuke.frustumCulled = this.cukeD.frustumCulled = false; scene.add(this.cuke); dark.add(this.cukeD);
  }
  drip(x, z, a) { this.U.uRip.value[this.i++ % 10].set(x, z, L.uT.value, a); }
  slice(i, x, y, z, r, q) { this.P.setXYZW(i, x, y, z, r); this.Q.setXYZW(i, q.x, q.y, q.z, q.w); this.P.needsUpdate = this.Q.needsUpdate = true; }
  show(on, cu) { this.bath.visible = on; this.cuke.visible = this.cukeD.visible = on && cu; }
}
```

## 9. The lens

Bloom, the shimmer of heat, the sweat, the red of the oil that fills the window, and the milk that runs down it. Drops of sweat are round, bend what is behind them, wait, and then run in jerks.

**`js/lens.js`**

```js
// The camera. Bright lines glow a little; heat makes the air tremble; the glass sweats; in the end milk runs down it and puts everything out.
import * as THREE from 'three';
const NOISE = 'float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y);}\n';
const pass = (fs, uniforms, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: 'out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;in vec2 u;out vec4 o;\n' + fs, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...o });
export class Lens {
  constructor(r) {
    this.r = r; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, ...o }), v = (value) => ({ value }), P = () => new THREE.Vector2(); this.main = rt({ depthBuffer: true, samples: 4 }); this.a = rt(); this.b = rt(); this.wet = rt();
    this.hi = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=texture(t,u+d*px).rgb;c+=s*s*2.5;}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(sqrt(c*smoothstep(1.25,2.3,l)*.4),1.);}', { t: v(null), px: v(P()) });
    this.bl = pass('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)/11.);vec3 s=texture(t,u+d*float(i)).rgb;c+=s*s*g;w+=g;}o=vec4(sqrt(c/w),1.);}', { t: v(null), d: v(P()) });
    this.U = { t: v(this.main.texture), h: v(this.a.texture), w: v(this.wet.texture), res: v(P()), T: v(0), k: v(1), hot: v(0), ex: v(.60), sweat: v(0), milk: v(0), film: v(1), flood: v(new THREE.Vector4(0, 0, 0, 0)) };
    this.out = pass(`uniform sampler2D t,h,w;uniform vec2 res;uniform float T,k,hot,ex,sweat,milk,film;uniform vec4 flood;
${NOISE}vec3 S(vec2 p){vec3 c=texture(t,clamp(p,.0005,.9995)).rgb;return c*c*2.5;}
// how far down the milk has run at this place across the glass
float front(float x){float a=res.x/res.y,X=x*a,m=milk,N=clamp(floor(a*4.2+2.2),4.,9.),d=0.;for(int i=0;i<9;i++){float f=float(i);if(f>=N)break;float c=(f+.5+.50*(hh(vec2(f,3.))-.5))/N*a,s=.040+.034*hh(vec2(f,7.)),l=(.20+.60*hh(vec2(f,11.)))*smoothstep(0.,.55,m)*(1.25-.35*m);d+=exp(15.*l*exp(-pow((X-c)/s,2.)*.8))-1.;}
  return 1.10-m*1.32-log(1.+d)/15.*.62-.035*sin(X*5.+1.)*m-.02*sin(X*11.+T*.6)*m;}
void main(){vec2 p=u;float a=res.x/res.y;vec3 add=vec3(0.);float drop=0.;
  if(hot>.004){vec2 q=u*vec2(9.*a,9.);p+=hot*.0030*vec2(vn(q+vec2(0.,-T*1.5))-.5,(vn(q*1.7+vec2(5.,-T*2.1))-.5)*.7);}
  float rim=0.,glow=0.,under=0.;if(sweat>.004){vec2 px=1.5/vec2(textureSize(w,0));float H=texture(w,u).r,X=texture(w,u+vec2(px.x,0.)).r-texture(w,u-vec2(px.x,0.)).r,Y=texture(w,u+vec2(0.,px.y)).r-texture(w,u-vec2(0.,px.y)).r;drop=smoothstep(.10,.24,H)*sweat;vec2 n=vec2(X,Y),m=-n/max(length(n),.0001);p+=-n*vec2(1./a,1.)*.085*drop;
    float l=dot(normalize(vec3(n*3.2,1.)),normalize(vec3(-.55,.62,.55)));add+=vec3(1.)*pow(max(l,0.),20.)*1.7*drop;glow=drop*smoothstep(-.1,1.,dot(m,vec2(.42,-.91)))*smoothstep(.12,.55,H)*smoothstep(1.02,.72,H);rim=drop*(smoothstep(-.2,1.,dot(m,vec2(-.42,.91)))*.42+.16)*smoothstep(.75,.15,H);
    under=(1.-drop)*smoothstep(.10,.55,texture(w,u+vec2(-.0035/a,.0075)).r)*.34*sweat;}
  vec3 col=S(p);vec3 g=texture(h,p).rgb;col+=g*g*2.5*.40;col*=(1.-under)*(1.-rim);col+=(col*1.25+vec3(.05,.035,.03))*glow+add;col=max(col,0.);col*=ex;col=mix(col,flood.rgb*ex*2.,flood.a);
  col*=1.-.16*dot(u-.5,u-.5)*2.;
  vec3 x=min(col,vec3(.72)),y=max(col-.72,0.);col=x+.28*(1.-exp(-y/.34));col=pow(col,vec3(1./2.2));
  if(milk>.001&&film>.001){float e=.004,f=front(u.x),fx=(front(u.x+e)-front(u.x-e))/(2.*e*a),s=(u.y-f)/sqrt(1.+fx*fx*.55);float sh=smoothstep(-.060,.0,s-.012);col*=mix(1.,.62,sh*(1.-smoothstep(0.,.004,s))*film);float on=smoothstep(-.0012,.0012,s);if(on>0.){float b=clamp(s/.052,0.,1.),z=sqrt(1.-(1.-b)*(1.-b));vec2 dn=vec2(-fx,1.)/sqrt(1.+fx*fx)*(1.-b)*1.05;float w1=vn(vec2(u.x*a*7.,u.y*2.2+T*.20)),w2=vn(vec2(u.x*a*7.+.12,u.y*2.2+T*.20));dn.x+=(w1-w2)*1.1*b;vec3 n=normalize(vec3(-dn*.9,z+.12));float dif=.5+.5*dot(n,normalize(vec3(-.45,.62,.64)));vec3 m=mix(vec3(.74,.70,.68),vec3(.985,.972,.945),smoothstep(.38,.92,dif));m+=pow(max(dot(n,normalize(vec3(-.36,.48,.80))),0.),38.)*.22*(1.-b*.75);m=mix(m,vec3(.972,.957,.928),smoothstep(.35,1.,b)*.80);col=mix(col,m,on*film);}}
  col+=(hh(floor(u*res/k)+floor(T*24.)*vec2(17.,31.))-.5)*.016;o=vec4(col,1.);}`, this.U);
    // drops of sweat, drawn small as little hills
    const n = this.n = 120, dg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(2, 2); dg.setAttribute('position', pl.attributes.position); dg.setIndex(pl.index); this.D = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.D.setUsage(THREE.DynamicDrawUsage); dg.setAttribute('iD', this.D); dg.instanceCount = 0; this.dg = dg; this.asp = { value: 1 };
    this.dm = new THREE.Mesh(dg, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { asp: this.asp }, vertexShader: 'in vec4 iD;uniform float asp;out vec2 q;flat out float s;void main(){q=position.xy;s=iD.w;vec2 p=position.xy*iD.z;p.y*=1.+s*1.1;p.y+=iD.z*s*.5;gl_Position=vec4((iD.x+p.x)/asp*2.-1.,(iD.y+p.y)*2.-1.,0.,1.);}', fragmentShader: 'precision highp float;in vec2 q;flat in float s;out vec4 o;void main(){vec2 p=q;p.x*=1.+s*.55*smoothstep(-.3,1.,q.y);float r=dot(p,p);if(r>1.)discard;float h=sqrt(1.-r);o=vec4(h,h,h,1.);}', depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); this.dm.frustumCulled = false; this.ds = new THREE.Scene(); this.ds.add(this.dm); this.d = [];
  }
  size(W, H, d) { const w = Math.round(W * d), h = Math.round(H * d); this.main.setSize(w, h); for (const t of [this.a, this.b]) t.setSize(Math.max(8, w >> 3), Math.max(8, h >> 3)); const q = Math.min(1, 620 / H); this.wet.setSize(Math.max(8, Math.round(W * q)), Math.max(8, Math.round(H * q))); this.U.res.value.set(w, h); this.U.k.value = d; this.w = w; this.h = h; this.asp.value = W / H; }
  draw(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  // how much it sweats: 0, 1 or 2; drops swell where they are, then run, leaving beads behind
  sweat(dt, want) {
    const D = this.d, a = this.asp.value, R = Math.random, max = Math.round(([0, 34, this.n - 26][Math.round(want)] || 0) * Math.min(1, Math.max(.5, a / 1.2))); if (D.length < max) { this.wait = (this.wait || 0) - dt; if (this.wait < 0) { this.wait = (.03 + .06 * R()) / Math.max(.5, want); const y = R(); D.push({ x: R() * a, y: .12 + .95 * (1 - y * y), r: .002, to: .007 + .027 * R() * R() * (want > 1 ? 1.2 : 1), v: 0, s: 0, g: .3 + R(), w: R() * 6, l: 0, t: 0 }); } }
    let n = 0; for (let i = D.length - 1; i >= 0; i--) { const q = D[i]; q.t += dt; if (!max || q.dry) { q.r -= dt * .02; if (q.r < .0012) { D.splice(i, 1); continue; } } else if (q.r < q.to) q.r += dt * .014 * q.g; else if (!q.bead && q.to > .0115) { q.go = true; } if (q.go && max) { q.v += ((.10 + .5 * Math.max(0, Math.sin(q.t * 1.3 + q.w)) * q.g) * (q.r / .016) - q.v) * Math.min(1, dt * 3); q.y -= q.v * dt; q.x += Math.sin(q.y * 34 + q.w) * dt * .012; q.s += (Math.min(1, q.v * 3) - q.s) * Math.min(1, dt * 6); q.l += q.v * dt; if (q.l > .030 && D.length < this.n - 2) { q.l = 0; D.push({ x: q.x + (R() - .5) * .003, y: q.y + q.r * 1.6, r: q.r * (.22 + .24 * R()), to: 0, v: 0, s: 0, g: 1, w: 0, l: 0, t: 0, bead: true, life: 2 + 3 * R() }); q.r *= .987; } if (q.y < -.05) { D.splice(i, 1); continue; } } if (q.bead && q.t > q.life) q.dry = true; }
    for (const q of D) { if (n >= this.n) break; this.D.setXYZW(n++, q.x, q.y, q.r, q.s); } this.dg.instanceCount = n; this.D.needsUpdate = true; this.U.sweat.value = n ? 1 : 0; if (n) { this.r.setRenderTarget(this.wet); this.r.clear(true, false, false); this.r.render(this.ds, this.c); }
  }
  finish(T) { const { hi, bl } = this; hi.uniforms.t.value = this.main.texture; hi.uniforms.px.value.set(2 / this.w, 2 / this.h); this.draw(hi, this.a); bl.uniforms.t.value = this.a.texture; bl.uniforms.d.value.set(1.2 / this.a.width, 0); this.draw(bl, this.b); bl.uniforms.t.value = this.b.texture; bl.uniforms.d.value.set(0, 1.2 / this.a.height); this.draw(bl, this.a); this.U.T.value = T; this.draw(this.out, null); }
}
```

## 10. The camera

```js
function bang(x, z) { rain.bump(x, z, 1, trays); for (const e of eye) { e.vy = 5; e.vx += rr(-3, 3); e.vz += rr(-3, 3); } play.bang(); }
function release() { if (!fry.hold) return; fry.hold = false; if (fry.k > .88 && fry.k < 1.2 && !fry.good) { fry.good = true; fry.st = -1; play.gold(); } }
function batch() { fry.k = 0; fry.re = 0; fry.bad = fry.good = false; fry.st = -1; for (const s of pan.slots) s.in = 0; dom.hold.focus({ preventScroll: true }); }

// ---- where the camera stands
function aim(k) { cam.fov = FOV; cam.aspect = W / Lh; const e = k.el; cam.position.set(k.x, k.y + Math.sin(e) * k.d, k.z + Math.cos(e) * k.d); cam.up.set(0, Math.cos(e), -Math.sin(e)); cam.lookAt(k.x, k.y, k.z); cam.setViewOffset(W, H, -k.ox * W / 2, k.oy * H / 2, W, Lh); cam.updateMatrixWorld(); L.uEye.value.copy(cam.position); }
// the distance from which a set of points fills a window of the page
function fill(P, el, x0, x1, y0, y1) { const c = P.reduce((a, p) => a.add(V3(...p)), V3()).multiplyScalar(1 / P.length); let a = 2, b = 120, box; const f = V3(0, -Math.sin(el), -Math.cos(el)), up = V3(0, Math.cos(el), -Math.sin(el)); const see = (d) => { box = [9, -9, 9, -9]; for (const p of P) { v.set(...p).sub(c); const z = d + v.dot(f), X = v.x / z / TF / (W / H), Y = v.dot(up) / z / TF; box[0] = Math.min(box[0], X); box[1] = Math.max(box[1], X); box[2] = Math.min(box[2], Y); box[3] = Math.max(box[3], Y); } return (box[1] - box[0]) / 2 * W <= x1 - x0 && (box[3] - box[2]) / 2 * H <= y1 - y0; }; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (see(m)) b = m; else a = m; } see(b); return { x: c.x, y: c.y, z: c.z, d: b, el, ox: ((x0 + x1) / W - 1) - (box[0] + box[1]) / 2, oy: (1 - (y0 + y1) / H) - (box[2] + box[3]) / 2 }; }
const ray = (x, y, out = V3()) => out.set(x / W * 2 - 1, 1 - y / Lh * 2, .5).unproject(cam).sub(cam.position).normalize(), onTable = (x, y, at = 0) => { ray(x, y, v); const t = (at - cam.position.y) / v.y; return V3(cam.position.x + v.x * t, at, cam.position.z + v.z * t); }, onPage = (p) => { v.copy(p).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Lh]; };
function size(force) {
  const p = $$('#probe i'), hh = p[0].offsetHeight, l = Math.max(hh, p[1].offsetHeight), wd = root.clientWidth; if (!force && wd === W && hh === H && l === Lh) return; W = wd; H = hh; Lh = l; tall = W / H < 1; body.classList.toggle('tall', tall); const asp = W / H, top = parseFloat(getComputedStyle(root).getPropertyValue('--top')) || 76, box = (s) => { const e = $(s); return [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight]; }; fit.top = top;
  const dpr = Q.get('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, 2, Math.sqrt((tall ? 1.7e6 : 3.6e6) / (W * Lh))) * fine; r.setPixelRatio(dpr); r.setSize(W, Lh, false); lens.size(W, Lh, dpr);
  // the name fills the page between the header and the first words
  const pl = PLACE[tall ? 'tall' : 'wide'], P = []; data.letters.forEach((l, i) => { const [x0, y0, x1, y1] = l.box, [X, , Z] = pl[i]; for (const x of [x0 + 1.4, x1 - 1.4]) for (const y of [y0 + 1.4, y1 - 1.4]) for (const q of [0, .7]) P.push([X + x, q, Z - y]); trays.place(i, ...pl[i]); }); const pad = tall ? 14 : W * .05, ft = box('#s1 .foot')[1]; fit.hero = fill(P, 66 * RAD, pad, W - pad, top + (tall ? 16 : 12), ft - (tall ? 16 : 30)); fit.near = { ...fit.hero, x: pl[1][0], z: pl[1][2] - 3.6, d: fit.hero.d * .34, ox: 0, oy: 0 };
  aim(fit.hero); const zx = onTable(W / 2, H + 40).z + .35, zc = zx + 5.2, zy = zc + 4.4, zw = zy + 4.6; fit.zx = zx; fit.zy = zy; trays.U.uZone.value.set(zx, zy, 0, 0);
  // the chillies in the air
  { const t = box('#s2 .txt'), x0 = tall ? 0 : W * .25, x1 = W * (tall ? 1 : .985), y0 = top * (tall ? .85 : 1.15), y1 = tall ? t[1] - 6 : H * .92, vh = tall ? 1.72 / asp : Math.max(3.1, 4.3 / asp), d = vh / 2 / TF + FLOAT; fit.cut = { x: 0, y: 0, z: zc, d, el: 84 * RAD, ox: 0, oy: 0 }; cut.gap = tall ? .044 : .060; const u = vh / H; cut.set(SPOTS[tall ? 'tall' : 'wide'].map(([a, b, t, l]) => [(mix(x0, x1, (a * .86 + 1) / 2) - W / 2) * u, (mix(y0, y1, (b * .80 + 1) / 2) - H / 2) * u, t * RAD, l * (tall ? .80 : 1), FLOAT])); }
  // the pan
  { const t = box('#s3 .txt'), cx = tall ? W / 2 : W * .675, y1 = tall ? t[1] - 14 : H, R_ = tall ? Math.min(W * .60, (y1 - top * .4) * .56) : Math.min(H * .535, cx - (t[0] + t[2]) - 14), cy = tall ? y1 - R_ * .98 : Math.max(H * .545, top + 16 + R_ * .81), u = 2.14 / R_; fit.fry = { x: 0, y: 0, z: zw, d: u * H / 2 / TF, el: 88 * RAD, ox: cx / W * 2 - 1, oy: 1 - cy / H * 2 }; fit.dive = { x: 0, y: 0, z: zw, d: 1.5, el: 88 * RAD, ox: 0, oy: 0 }; pan.at.value.set(0, .62, zw); }
  // the jar
  { const t = box('#s4 .txt'), x0 = tall ? 0 : t[0] + t[2], cx = tall ? W / 2 : (x0 + W) / 2 + W * .005, y0 = top + (tall ? -6 : H * .03), y1 = tall ? t[1] - 6 : H * .915, u = Math.max((tall ? 2.34 : 2.12) / (y1 - y0), 2.35 / (tall ? W : W - x0)); fit.jar = { x: 0, y: tall ? .98 : 1.02, z: 0, d: u * H / 2 / TF, el: 7.5 * RAD, ox: cx / W * 2 - 1, oy: 1 - (y0 + y1) / H }; }
  // the bath
  { const t = box('#s5 .txt'), rg = document.createRange(); rg.selectNodeContents($('#s5 h2')); const x0 = tall ? 0 : Math.max(t[0] + t[2] * .92, rg.getBoundingClientRect().right + 6), cx = tall ? W / 2 : (x0 + W) / 2, cy = tall ? (top * .5 + t[1]) / 2 : H * .5, u = 5.05 / Math.min(tall ? W : W - x0, tall ? t[1] * 1.4 : H * 1.25); fit.bath = { x: 0, y: 0, z: 90, d: u * H / 2 / TF, el: 80 * RAD, ox: cx / W * 2 - 1, oy: 1 - cy / H * 2 }; milk.at.value.set(0, 0, 90); }
}
const blend = (a, b, t) => { const k = {}; for (const n of ['x', 'y', 'z', 'el', 'ox', 'oy']) k[n] = mix(a[n], b[n], t); k.d = Math.exp(mix(Math.log(a.d), Math.log(b.d), t)); return k; };
function path(s) { if (s >= BATH) return fit.bath; const a = S((s - .16) / 1.3), b = S((s - s1 - 1.55) / .85), c = Math.pow(clamp((s - s2 - 1.78) / .62), 1.6); if (c > 0) return blend(fit.fry, fit.dive, c); if (b > 0) return blend(fit.cut, fit.fry, b); const k = blend(fit.hero, fit.cut, a), i = 1 - S((rainT + .75) / 1.5); return i > 0 ? blend(k, fit.near, i) : k; }
```

The table has three colours, blue `#86cdde`, yellow `#f7ab00`, iron `#26282d`; `fit.zx` and `fit.zy` are the lines between them. All the framing is computed: the letters fill what the first words leave free, the pan never touches its text.

| s | what happens |
|---|---|
| 0 – .30 | the name, the eyes, your fist on the table |
| .12 – 1.37 | the chillies fly, the camera travels to the yellow table |
| 1.4 – 2.2 | six chillies in the air: yours to cut |
| 2.2 – 3.0 | the scroll cuts them into nine pieces each |
| 3.15 – 4.0 | the camera moves on to the pan; rings, garlic and sesame fall in |
| 4.55 – 5.7 | it cooks, if you do not do it yourself |
| 5.78 – 6.4 | the camera dives into the oil; at 6.24 its red fills the window |
| 6.4 – 6.93 | the jar comes up |
| 6.7 – 7.6 | the stream; the jar fills |
| 7.7 – 8.04 | the lid falls, and turns a little |
| 8.72 – 9.46 | milk runs down the window |
| 9.46 – 9.8 | it clears: two eyes in a bath of milk |
| 10.45 – | cucumber on the left eye, then on the right one |

## 11. One frame

```js
function splash(p, N, big = 1) { for (let i = 0; i < 26 * big; i++) { const s = i < 12 * big, d = V3(rr(-1, 1), rr(-.6, 1), rr(-1, 1)).normalize().multiplyScalar(rr(.4, 2.6)).addScaledVector(N, rr(-1.2, 1.2)); fly.push({ p: p.clone(), v: d, q: new THREE.Quaternion(R() - .5, R() - .5, R() - .5, R()).normalize(), ax: V3(R() - .5, R() - .5, R() - .5).normalize(), w: rr(-9, 9), s, k: s ? rr(.026, .036) : rr(.008, .026), t: 0, l: s ? 5 : rr(1.2, 2.6) }); } while (fly.length > 240) fly.shift(); }
// how a ring lies in the oil: mostly flat, some on their side
function rest(t, q) { if (t.y === undefined) { const i = t.i; t.y = -.008; t.f = .16 + .46 * h(i, 21); t.w = .052 + .034 * h(i, 22); t.a = h(i, 23) * TAU; t.b = h(i, 24) < .14 ? 1.2 : .12 + .22 * h(i, 25); t.c = h(i, 26) * TAU; } q.copy(qUp); qs.setFromAxisAngle(AX.set(Math.cos(t.a), Math.sin(t.a), 0), t.b + Math.sin(clock * 1.9 + t.i) * .05 * (1 + fry.heat)); q.premultiply(qs); qs.setFromAxisAngle(AX.set(0, 0, 1), t.c + Math.sin(clock * .3 + t.i) * .15); q.premultiply(qs); t.y = -.008 + Math.sin(clock * 2.3 + t.i * 1.7) * .006 * (1 + fry.heat * 2); return q; }
const land = (t, e) => { if (e >= 1 && !(t.in >= 1)) { if (play.n++ < 3) play.plip(); } t.in = e; };
function tick(dt) {
  clock += dt; L.uT.value = clock; sc += (scT - sc) * (step ? 1 : near(9, dt)); if (Math.abs(scT - sc) < .0002) sc = scT; rainT += dt; fry.re += dt / 1.7; play.n = 0; const s = sc, U = lens.U; page(s, dt);
  U.hot.value = still ? 0 : .35 * S((s - s2) / .6) * (1 - S((s - s2 - 1.5) / .5)) + (s > s3 && s < BATH ? [.0, .45, 1.1][heat] * S((s - s3 - .9) / .5) : 0);
  // milk: once by the scroll, and again whenever somebody asks
  if (extra >= 0) { extra += dt / 1.15; if (extra > 2.1) extra = -1; } const mk = (s - 8.72) / .74; if (extra >= 0 && s > BATH) { U.milk.value = Math.min(1.22, extra * 1.22); U.film.value = 1 - S((extra - 1.25) / .6); if (extra > 1.05 && !fresh.done) { fresh(); fresh.done = true; } } else { fresh.done = false; U.milk.value = clamp(mk, 0, 1) * 1.22; U.film.value = 1 - S((s - BATH - .04) / .34); }
  if (s > BATH) lens.d.length = 0; lens.sweat(dt, still || s < s3 + .8 || s > BATH ? 0 : heat);
  if (s >= s3 && s < BATH) shop(s - s3, dt); else table(s, dt);
  hum(s > s1 + 1.7 && s < s3 ? fry.heat * S((s - s1 - 1.9) * 2) : 0, s >= s3 && s < BATH ? jar.U.uPour.value : 0, (U.milk.value > .02 && U.milk.value < 1.2) ? 1 : 0);
}
const fresh = () => { cukes[0] = cukes[1] = -.6; milk.drip(rr(-1, 1), 90 + rr(-1, 1), .05); };
function table(s, dt) {
  const k = path(s), bath = s >= BATH, inHero = s < 1.55, PX = pan.at.value, tU = trays.U; aim(k);
  const go = clamp((s - .12) / 1.25); pile.mesh.visible = pile.dark.visible = inHero; trays.show(inHero); trays.table.visible = !bath; tU.uFill.value = S((rainT - .3) / 2.2) * (1 - S(go * 3.4)); if (inHero) rain.play(rainT, dt, go, trays, tok, { x: k.x, y: cam.position.y, z: k.z, z0: fit.hero.z, k: tall ? .60 : .46, w: tall ? .5 : 1 });
  // the eyes of the name: a big slice slides in each round tray, after the pointer
  eyes.begin(); let n = 0; if (inHero) { const I = trays.g[1].at, m = ptr.on ? onTable(ptr.x, ptr.y) : null; data.eyes.forEach(([ex, ey], i) => { tU.uPup.value[i].z = 0; if (rainT < 2.35 + i * .17) return; const e = eye[i], X = I.x + ex, Z = I.z - ey; let dx = (m ? m.x : Math.sin(clock * .7) * 3) - X, dz = (m ? m.z : Math.cos(clock * .43) * 2) - Z; const l = Math.hypot(dx, dz) || 1, g = .235 * Math.min(1, l / 1.2); dx *= g / l; dz *= g / l; e.vx += (dx - e.x) * 90 * dt; e.vz += (dz - e.z) * 90 * dt; const f = Math.exp(-dt * 9); e.vx *= f; e.vz *= f; e.x += e.vx * dt; e.z += e.vz * dt; const d = Math.hypot(e.x, e.z); if (d > .26) { e.x *= .26 / d; e.z *= .26 / d; e.vx *= -.4; e.vz *= -.4; } e.vy -= 26 * dt; e.y += e.vy * dt; if (e.y < .27) { if (e.vy < -4) play.tok(2); e.y = .27; e.vy *= -.28; if (Math.abs(e.vy) < .5) e.vy = 0; } if (e.y < .8) tU.uPup.value[i].set(X + e.x, Z + e.z, .485); eyes.add({ x: X + e.x, y: e.y, z: Z + e.z, k: 3.9, q: qUp, b: 0, L: 1, R: .125, seed: .2 + i * .5, from: .30, to: .372, wet: 2, mid: 1 }); corn.at(n++, X + e.x * 1.16, e.y + .02, Z + e.z * 1.16, .215, i * 2 + e.x * 3); }); }
  // the same eyes in the milk, and what puts them to rest
  milk.show(bath, Math.max(...cukes) > 0); if (bath) data.eyes.forEach((_, i) => { const e = eye[i], X = (i ? 1 : -1) * 1.14, Z = 90 + Math.sin(clock * .8 + i) * .03, m = ptr.on ? onTable(ptr.x, ptr.y) : null; let dx = (m ? m.x : Math.sin(clock * .7) * 3) - X, dz = (m ? m.z : 90 + Math.cos(clock * .43) * 2) - Z; const l = Math.hypot(dx, dz) || 1, g = .20 * Math.min(1, l / 1.2); e.mx += (dx * g / l - e.mx) * near(8, dt); e.mz += (dz * g / l - e.mz) * near(8, dt); const y = .02 + Math.sin(clock * 1.1 + i * 2) * .012; if (cukes[i] < 1) eyes.add({ x: X, y, z: Z, k: 5.7, q: qUp, b: 0, L: 1, R: .125, seed: .2 + i * .5, from: .30, to: .352, wet: 2, mid: 1 }); if (cukes[i] < .97) corn.at(n++, X + e.mx, y + .08, Z + e.mz, .27, i * 2 + e.mx * 2); milk.U.uWet.value[i].set(X, Z, .70);
    const want = s > s5 - 1.05 + i * .22 && !(extra >= 0 && extra < 1.5 + i * .25) ? 1 : 0, was = cukes[i]; cukes[i] += still ? want - was : Math.sign(want - was) * Math.min(Math.abs(want - was), dt * 1.5); const c = clamp(cukes[i]), E = c * c; if (c >= 1 && was < 1) { milk.drip(X, Z, .075); play.plop(); } qs.setFromAxisAngle(AX.set(1, .3, i ? -1 : 1).normalize(), (1 - c) * 2.6); q0.setFromAxisAngle(AX.set(0, 1, 0), i * 1.9 + .4 + (1 - c) * 3).premultiply(qs); milk.slice(i, X + (i ? 1 : -1) * ((1 - c) * 3.2 + .05), y + .27 + (1 - E) * 3.4, Z - .03 - (1 - c) * 1.2, .97, q0); }); eyes.end(); corn.end(n);
  // in the air: cut by the pointer, then by the scroll, then down into the pan
  rings.begin(); garlic.begin(); grains.begin(); stems.i = 0; const fp = Math.min((s - s1 - 1.72) / .92, fry.re * 1.05), inPan = s > s1 + 1.35 && s < s3; pan.show(inPan); let used = 0;
  if (s > .55 && s < s3) {
    cut.auto(clamp((s - s1 - .62) / .80)); if (cut.fresh) { const [i, t] = cut.fresh; cut.fresh = null; const o = cut.c[i]; if (o.pc && !still) { glint(o, t); play.slash(); } } cut.pose(clock, k.x, mix(fit.cut.z, k.z, s > s1 + 1.5 ? 1 : S((s - .62) / .9)), clamp((s - .62) / .85), still);
    cut.c.forEach((o, i) => { cut.pieces(o, i, dt).forEach((x, m) => { const mid = (x.f + x.t) / 2, slot = m && used < RINGS ? pan.slots[used++] : null, e = slot ? clamp((fp - .42 * h(slot.i, 5)) / .55) : clamp(fp / .5); let y = x.p.y, X = x.p.x, Z = x.p.z; q0.copy(x.q);
      if (e > 0 && slot) { rest(slot, q1); const f = e * e; X = mix(X, PX.x + slot.x, S(e)); Z = mix(Z, PX.z + slot.z, S(e)); y = mix(y, PX.y + slot.y, f); q0.slerp(q1, S(e)); } else if (e > 0) { X += (i % 2 ? 1 : -1) * e * e * 6; y += e * 2; qs.setFromAxisAngle(AX.set(.3, .2, .9).normalize(), e * 6); q0.premultiply(qs); } if (slot) land(slot, e); if (!slot && e >= 1) return;
      rings.add({ x: X, y, z: Z, k: 1, q: q0, b: o.b, L: o.L, R: o.R, seed: o.seed, from: x.f, to: x.t, cook: slot && e >= 1 ? fry.k * (.85 + .3 * h(slot.i, 10)) : 0, wet: 1, na: x.na ? [-x.na.x, -x.na.y, -x.na.z] : null, nb: x.nb ? [x.nb.x, x.nb.y, x.nb.z] : null, mid: 1 });
      if (!m) { const j = stems.i++; spine(mid, o.b, w); w.multiplyScalar(-o.L).applyQuaternion(q0); stems.P.setXYZW(j, X + w.x, y + w.z, Z - w.y, 0); stems.Q.setXYZW(j, q0.x, q0.y, q0.z, q0.w); stems.S.setXYZW(j, o.b, o.L, o.R, o.seed); stems.M.setXYZW(j, 0, 0, 1, 0); } }); });
    // more rings, the garlic and the sesame rain into the pan
    if (inPan) { for (let j = used; j < RINGS; j++) { const t = pan.slots[j], e = clamp((fp - .10 - .62 * h(j, 5)) / .30); land(t, e); if (e <= 0) continue; rest(t, q0); qs.setFromAxisAngle(AX.set(h(j, 6) - .5, h(j, 7) - .5, h(j, 8) - .5).normalize(), (1 - e) * 5); q0.premultiply(qs); rings.add({ x: PX.x + t.x * (1 + (1 - e) * .5), y: PX.y + t.y + (1 - e * e) * 6.5, z: PX.z + t.z * (1 + (1 - e) * .5), k: 1, q: q0, b: .2, L: 1.08, R: t.r + .004, seed: h(j, 9), from: t.f, to: t.f + t.w, cook: fry.k * (.85 + .3 * h(j, 10)), wet: 1, mid: 1 }); }
      for (let j = RINGS; j < pan.slots.length; j++) { const t = pan.slots[j], e = clamp((fp - .55 - .30 * h(j, 5)) / .26); land(t, e); if (e <= 0) continue; const b = Math.sin(clock * 1.7 + j) * .05; qs.setFromAxisAngle(AX.set(1, 0, 0), b + (1 - e) * 4); q0.setFromAxisAngle(AX.set(0, 1, 0), h(j, 6) * 6 + clock * .02).multiply(qs); garlic.add(PX.x + t.x, PX.y + .012 + Math.sin(clock * 2.1 + j) * .008 + (1 - e * e) * 7, PX.z + t.z, t.r, q0, fry.k * (.86 + .28 * h(j, 9)), h(j, 10)); }
      const se = clamp((fp - .8) / .3), dk = Math.min(1, S((fry.k - 1.1) / .45)); if (se > 0) for (let j = 0; j < 170; j++) { const e = clamp((se - .6 * h(j, 3)) / .4); if (e <= 0) continue; const a = h(j, 1) * TAU, d = Math.sqrt(h(j, 2)) * (RO - .06), u = S(clamp(fry.k * (.8 + .4 * h(j, 5)))); q0.setFromAxisAngle(AX.set(0, 1, 0), h(j, 4) * 6.3 + Math.sin(clock * .6 + j) * .2); grains.add(PX.x + Math.cos(a) * d + Math.sin(clock * .9 + j) * .012, PX.y + .012 + (1 - e * e) * 7, PX.z + Math.sin(a) * d + Math.cos(clock * .8 + j * 2) * .012, 1, q0, .024, .010, .015, .55, [mix(.92, .74, u) * (1 - .92 * dk), mix(.84, .46, u) * (1 - .94 * dk), mix(.62, .15, u) * (1 - .9 * dk)]); } }
  } stems.end();
  for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += dt; if (f.t > f.l || s > s2) { fly.splice(i, 1); continue; } f.v.multiplyScalar(Math.exp(-dt * 2.4)); f.v.y -= .55 * dt; f.p.addScaledVector(f.v, dt); qs.setFromAxisAngle(f.ax, f.w * dt); f.q.premultiply(qs); const a = Math.min(1, (f.l - f.t) * 3); if (f.s) grains.add(f.p.x, f.p.y, f.p.z, f.k * a, f.q, 1, .30, .74, .6, SEED); else grains.add(f.p.x, f.p.y, f.p.z, f.k * a, f.q, 1, 1, 1, .95, JUICE); }
  rings.end(); garlic.end(); grains.end();
  // the fire: held by hand, or by the scroll
  if (inPan) { if (fry.hold) fry.k = Math.min(1.6, fry.k + dt * .33); if (!fry.bad) fry.k = Math.max(fry.k, clamp((s - s2 - .55) / 1.15) * .98); if (fry.k > 1.3 && !fry.bad) { fry.bad = true; fry.good = false; play.burnt(); }
    fry.heat += ((fry.hold ? 1.25 : .42 + .3 * clamp((s - s2 - .5) / 1.2)) * S(fp * 1.4) - fry.heat) * near(5, dt); const p = pan.U, a = S(fry.k), b = 1 - .8 * S((fry.k - 1.15) / .5); p.uCook.value = fry.k; p.uHeat.value = fry.heat; p.uSoak.value = clamp(fry.k * 1.05, 0, 1.4); p.uOilC.value.setRGB(mix(.80, .62, a) * b, mix(.42, .055, S(fry.k * 1.1)) * b, mix(.07, .008, a) * b); rings.U.uOilC.value.copy(p.uOilC.value); garlic.U.uOilC.value.copy(p.uOilC.value); pan.boil(dt, fry.heat * S((fp - .3) * 2), pan.slots); } rings.U.uOil.value = garlic.U.uOil.value = inPan ? PX.y : -99;
  const c = tU.uCol.value; if (bath) L.uTab.value.setRGB(.92, .90, .86); else L.uTab.value.copy(c[0]).lerp(c[1], S((k.z - fit.zx + 2) / 4)).lerp(c[2], S((k.z - fit.zy + 2) / 4));
  const e = k.d * TF; if (inHero && s <= 1.1) sun.aim(0, tall ? .5 : 0, tall ? 6.4 : 6.9, tall ? 8 : 7.2, 0); else sun.aim(k.x, k.z, Math.max(bath ? 3.4 : 3.1, e * W / H * 1.12), Math.max(3.1, e * 1.2), .4);
  U3(0, SUN, 2.35, 2.19, 1.88); flood(s); shoot(scene, dark);
}
const U3 = (on, d, a, b, c) => { L.uSet.value = on; L.uSunD.value = d; L.uSunC.value.setRGB(a, b, c); }, flood = (s) => { const o = pan.U.uOilC.value; lens.U.flood.value.set(o.r, o.g, o.b, S((s - s3 + .16) / .15) * (1 - S((s - s3 - .02) / .16))); };
function shoot(a, b) { sun.draw(r, b); r.setRenderTarget(lens.main); r.clear(true, true, true); r.render(a, cam); lens.finish(clock); }
function shop(p, dt) {
  const J = jar, U = J.U, arrive = clamp((p + .02) / .55), lev = clamp((p - .42) / .75), pour = S((p - .30) / .16) * (1 - S((p - 1.20) / .12)), lid = clamp((p - 1.30) / .34); heatK += (heat - heatK) * near(5, dt); J.at.value.set(0, -3.1 * Math.pow(1 - arrive, 2.2), 0); J.stream.material.uniforms.uEnd.value = p > 1.18 ? mix(7, 0, clamp((p - 1.18) / .13)) : 99; J.set(Math.pow(lev, .92), Math.min(1, pour * 1.2), lid, pour * (.4 + .6 * (1 - lev)) + .02); if (lid >= .62 && !(shop.lid >= .62)) play.lid(); shop.lid = lid;
  U.uHeat.value = clamp(heatK / 2); for (const [t, i] of [[U.uBg, 0], [U.uBg2, 1]]) t.value.copy(BG[0][i]).lerp(BG[1][i], clamp(heatK)).lerp(BG[2][i], clamp(heatK - 1)); L.uTab.value.copy(U.uBg2.value); aim(fit.jar); J.spin.value += ((ptr.on ? (ptr.x / W - .5) * .5 : Math.sin(clock * .5) * .12) - J.spin.value) * near(4, dt);
  labelE.forEach((E, i) => { const a = (E[0] - .5) * 2.6 + J.spin.value; w.set(Math.sin(a) * 1.008, .33 + E[1] * .98, Math.cos(a) * 1.008).add(J.at.value); const q = onPage(w), dx = (ptr.on ? ptr.x : W * (.5 + .4 * Math.sin(clock * .7))) - q[0], dy = (ptr.on ? ptr.y : H * (.5 + .3 * Math.cos(clock * .9))) - q[1], l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / 160), o = looks[i] || (looks[i] = { x: 0, y: 0, vx: 0, vy: 0 }), D = Math.min(dt, .02); o.vx += ((dx / l * m - o.x) * 120 - o.vx * 13) * D; o.vy += ((-dy / l * m - o.y) * 120 - o.vy * 13) * D; o.x = clamp(o.x + o.vx * D, -1, 1); o.y = clamp(o.y + o.vy * D, -1, 1); J.E.uLook.value[i].set(o.x, o.y); });
  const bl = fr(clock * .23) < .035 ? 1 : 0; shut += (Math.max(bl, [.10, .34, .56][heat] + (heat === 2 ? .05 * Math.sin(clock * 23) : 0)) - shut) * near(bl ? 40 : 14, dt); J.E.uShut.value = shut; J.room.material.uniforms.uInv.value.multiplyMatrices(cam.matrixWorld, inv.copy(cam.projectionMatrix).invert()); sun.aim(0, 0, 3.6, 3.6, .9); U3(1, SUN2, 2.3, 2.1, 1.9); flood(p + s3); shoot(J.scene, J.dark);
}
```

`page(s, dt)` does the rest: it fades each block of words in and out with its scene, sets `data-set` on the body (the colour of the text), gives the header the colour of what is behind it at that moment (cream over iron and red, dark red over yellow and milk, so it is always readable), moves the handle of the gauge, lets the Scoville number run (0, 350 at the knife, 1,500 when it is cooked, then the level you chose, 0 in the milk), and turns the two tiny eyes in the logo.

## 12. Words

**`js/copy.js`**

```js
// Every word of the page, twice.
export const COPY = {
  fr: {
    title: 'Aïe : l’huile pimentée qui te regarde', desc: 'Une huile pimentée croustillante que tu prépares toi-même : tu coupes, tu fais frire, tu choisis ta douleur.',
    other: 'EN', otherName: 'Read this page in English', sound: ['Activer le son', 'Couper le son'], cart: 'Panier', nav: ['Couper', 'Frire', 'Le pot', 'Du lait'], unit: 'Scoville',
    hero: { tag: 'Jusqu’ici, tout va bien.', p: 'Huile pimentée croustillante. Pour l’instant, ce ne sont que des piments dans des plats.', bang: 'Taper sur la table' },
    cut: { h: 'Coupe.', p: ['Passe la souris à travers les piments.', 'Passe le doigt à travers les piments.'], none: 'Ils ne vont pas se couper tout seuls. Enfin si, plus bas.', n: (n) => n < 2 ? '1 coupe' : `${n} coupes`, more: ['', 'Pas mal.', 'Doucement.', 'Ils ont compris.'] },
    fry: { h: 'Attends.', p: 'Maintiens le feu. Relâche quand l’ail est doré.', hold: 'Maintenir le feu', st: ['Pâle', 'Presque', 'Doré : relâche !', 'Trop tard.'], good: 'Parfait. Ne touche plus à rien.', bad: 'C’est noir.', again: 'Nouvelle fournée', gauge: 'Cuisson de l’ail' },
    jar: { h: 'Choisis ta douleur.', o: ['Aïe', 'Aïe aïe', 'Aïe aïe aïe'], sco: ['1 500', '15 000', '80 000'], line: ['Ça chauffe, puis ça passe.', 'Ça chauffe, et ça reste.', 'Tu vas entendre des couleurs.'], price: ['9 €', '10 €', '11 €'], cents: [9, 10, 11], money: (n) => `${n} €`, jars: 'Pots', less: 'Un pot de moins', plus: 'Un pot de plus', add: 'Ajouter au panier', added: 'C’est dans le panier', in: 'Pot de 250 g. Piment, ail, sésame, huile de colza, sel.', what: 'HUILE PIMENTÉE CROUSTILLANTE', net: 'net' },
    milk: { h: 'Du lait. Pas de l’eau.', p: 'L’eau étale le piquant partout. Dans le lait, une protéine, la caséine, l’attrape et l’emporte.', then: 'Ensuite, remets-en sur', on: ['des nouilles', 'un œuf au plat', 'une pizza froide', 'une glace à la vanille'] },
    end: { h: 'Ça va mieux ?', yes: 'Oui, j’y retourne', no: 'Non, encore du lait', note: 'Marque imaginaire, créée pour montrer ce site. Aucune bouche n’a été blessée.' },
    fail: 'Cette page a besoin de WebGL 2. Essaie avec un navigateur récent.',
  },
  en: {
    title: 'Aïe: the chilli crisp that looks back at you', desc: 'A chilli crisp you make yourself: cut it, fry it, choose how much it hurts.',
    other: 'FR', otherName: 'Lire cette page en français', sound: ['Turn the sound on', 'Turn the sound off'], cart: 'Basket', nav: ['Cut', 'Fry', 'The jar', 'Milk'], unit: 'Scoville',
    hero: { tag: 'So far, so good.', p: 'Crunchy chilli oil. Aïe is French for ouch, and you say it like “eye”. For now it is only chillies in trays.', bang: 'Bang on the table' },
    cut: { h: 'Cut.', p: ['Run the mouse through the chillies.', 'Run a finger through the chillies.'], none: 'They won’t cut themselves. Well, they will, further down.', n: (n) => n < 2 ? '1 cut' : `${n} cuts`, more: ['', 'Not bad.', 'Easy now.', 'They get the point.'] },
    fry: { h: 'Wait.', p: 'Hold the heat. Let go when the garlic turns gold.', hold: 'Hold the heat', st: ['Pale', 'Nearly', 'Golden: let go!', 'Too late.'], good: 'Perfect. Don’t touch anything.', bad: 'That’s charcoal.', again: 'New batch', gauge: 'How cooked the garlic is' },
    jar: { h: 'Choose your pain.', o: ['Aïe', 'Aïe aïe', 'Aïe aïe aïe'], sco: ['1,500', '15,000', '80,000'], line: ['It burns, then it leaves.', 'It burns, and it stays.', 'You will hear colours.'], price: ['€9', '€10', '€11'], cents: [9, 10, 11], money: (n) => `€${n}`, jars: 'Jars', less: 'One jar less', plus: 'One jar more', add: 'Add to basket', added: 'It’s in the basket', in: '250 g jar. Chilli, garlic, sesame, rapeseed oil, salt.', what: 'CRUNCHY CHILLI OIL', net: 'net' },
    milk: { h: 'Milk. Not water.', p: 'Water spreads the burn around. In milk, a protein called casein grabs it and carries it off.', then: 'Then put some more on', on: ['noodles', 'a fried egg', 'cold pizza', 'vanilla ice cream'] },
    end: { h: 'Better now?', yes: 'Yes, back for more', no: 'No, more milk', note: 'Imaginary brand, made to show this site. No mouths were harmed.' },
    fail: 'This page needs WebGL 2. Please try a recent browser.',
  },
};
```

## 13. Layout and colour

Text dark red `#7d0a12` on blue, `#5a1206` on yellow, cream `#fff3e2` on iron, orange and red, `#8d0a12` on milk. Red `#b3101a`, enamel `#fffdf8`. Buttons are enamel pills with a 3.5 px red line inside and a hard shadow of 7 px below that goes down when pressed, like the trays. Headlines up to 118 px, line height .92, no uppercase, no small labels, no cards.

First screen: logo top left (the name as a flat drawing), four links in the middle, Scoville number, basket, language and sound on the right; tag and sentence at the bottom left, "Bang on the table" at the bottom right. Then the words are always on the left, the thing itself on the right two thirds: headline at the bottom left for the knife, in the middle for the others. The headline "Cut." is two copies of itself clipped along a leaning line; the first cut moves them apart.

The gauge under "Wait.": a pill from pale to black with a red frame round the golden part (55 to 73.5 %), its handle a white circle with a black dot: an eye again. The three levels are a radio group, each a little bigger than the one before.

Upright phone: the letters in two rows, A above ïE; words always at the bottom, the thing above; five chillies, standing; the jar between header and headline; level, quantity and button in the thumb's reach. On phones the browser bars come and go: lay the scenes out in 100 svh, draw the canvas in 100 lvh (`setViewOffset`), ignore resizes that change neither. When the size does change (a phone turned, a window made larger), stay at the same place of the story: remember the position in screens, measure again, then scroll to position × new height at once, and treat a scroll event that arrives before the new height was measured as such a change. Keep the bottom right corner (200 × 46 px) free. Cut by finger: a horizontal stroke cuts while a vertical one scrolls, and a tap cuts straight across.

## 14. Sound

Off until asked for, all synthesised, in `sound.js`: `sound.toggle()`, `play.*` for single noises (`play.n` counts them within one frame) and `hum(fry, pour, milk)`, called every frame, for the ones that last.

`tok(k)`: a chilli on enamel, a short dull knock, at most two a frame. `bang()`: a deep thud (105 → 44 Hz) and a rattle. `slash()`: a hiss that climbs to 7,200 Hz, with a wet click. `plip()`: something falls into the oil. `gold()`: three rising notes. `burnt()`: a falling hiss. `lid()`: it lands and is screwed on. `pick(n)`: one, two or three short yelps. `tick()`, `add()`: quantity and basket. `plop()`: cucumber, more milk. `hum`: frying (random crackles above 2,600 Hz) as loud as the flame, the stream into the jar, and almost nothing while the milk runs.

## 15. Access

Real text for everything, one `h1` "Aïe". The hold button works with space and enter, the levels with the arrow keys; counts and results are `aria-live`. English and French, picked from the browser, with a switch. With reduced motion the trays are already full, nothing sweats or shimmers, the cucumbers lie there at once, links jump.

## 16. Before the first picture

Compile, then draw every scene once behind the loading screen (two enamel eyes that look from side to side), the cucumbers included, and only open the curtain when the graphics card has finished too (`fenceSync`, then ask `clientWaitSync` every 25 ms): otherwise the first visit freezes for a second while the chillies fall. If frames get late, `pace.js` lowers the resolution by steps of 18 %, never below half, and goes back up if it made no difference:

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

- Reload ten times: no chilli lies outside a tray, floats, or sticks through one; the eyes land after the rain.
- Cut slowly, fast, and through three chillies at once: each cut lies on the stroke. Cut a piece again. Scroll on and back: your own cuts stay, those of the scroll close again.
- Hold until golden, let go; hold until it is black, start a new batch; also with the keyboard, and with a finger on the wok.
- Scroll slowly from 5.7 to 8 and back: the jar fills, empties and opens again; the red of the oil and the first colour of the jar scene are the same.
- Level three, then milk: the sweat is gone when the milk has passed; "No, more milk" twice in a row.
- The header can be read at every moment, also when a coloured edge passes behind it.
- 390 × 664 (an iPhone with its bars), 375 × 553, 360 × 640, 390 × 844, 844 × 390, 820 × 1180, 1024 × 768, 1280 × 720, 1440 × 900 and 2560 × 1300, English and French.
