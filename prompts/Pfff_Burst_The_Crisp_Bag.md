Build **Pfff**, honest crisps. Everybody knows the bag is mostly air; this brand prints it. The idea behind everything: **on every bag a line says how much is air and how much is crisps, and the line is exactly where the crisps stop. Air is the material of the whole page: the bags float on a blower, the flavour is written in foil balloons, the sets are changed behind clouds, the order flies away.**

What the visitor sees and does:

1. **The first seconds.** A real 3D foil bag hovers over a white blower with a pressure gauge, streamers fluttering. Behind it the name of the flavour in balloon letters, blown up one after the other. On the wall, isobars, like a weather map. Top left "62 % air", top right "38 % crisps".
2. **Press the bag.** A finger dents it, the foil creases, the needle climbs, the hint says "Press. Hard.", "Harder.", "Go on…". It bursts: bang, crisps everywhere, the bag tears open and tumbles away, the balloons are blown off, and the counters say "0 % air, 100 % on the floor". Half a second later the next flavour inflates.
3. **Seven flavours.** Two balloon arrows, seven lamps on the blower, the arrow keys, or a swipe. The bags change place like a carousel, the old letters let their air go and whirl off, the page changes colour from the middle out.
4. **Nothing.** The scroll lifts the bag into the clouds: the eighth flavour is a transparent bag with nothing in it. "ZERO CRISPS." "We forgot the crisps."
5. **Nothing to declare.** An airport belt. A window that follows the pointer shows every bag as the X-ray machine does: glass-like foil, orange crisps, green salt. The line on the print and the top of the crisps are the same line. In the cheese there is a whistle.
6. **Hot air.** A sentence of balloons rides a wave across the screen: "We sell you hot air. It is delicious." Stickers and snapshots blow past; they can be dragged.
7. **Get some air.** Six, twelve or twenty-four bags are tied to a cardboard box. Six: it stays put. Twelve: it hesitates. Twenty-four: it takes off. Order, and it flies away.
8. **Close the bag properly.** The name of the brand in eight balloons, each smaller than the one before, losing its air. A button blows it up again.

It must run at a steady 60 fps: 9 to 19 draw calls, at most 70,000 triangles. Never fake motion with a low frame rate, an image sequence or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no physics engine, no environment map.

Files: `index.html`, `css/style.css`, `js/main.js` (scroll, sets, hands, words), `js/flavours.js`, `js/light.js`, `js/bag.js`, `js/label.js` (the print), `js/letters.js` (balloons), `js/crumbs.js` (what flies, clouds), `js/set.js` (wall, blower, belt, box, cloud curtain, wave), `js/lens.js`, `js/type.js` (headlines), `js/copy.js`, `js/sound.js`, `js/pace.js`.

One canvas, `position: fixed`, full screen, behind the text. The page is ordinary HTML: six sections with a sticky stage of 100 svh each, 155, 190, 220, 290, 170 and 125 svh high. Everything advances from one `tick(dt)`, `dt` capped at 50 ms. One unit is about the height of a bag (a bag is 1.3 high and .86 wide). Lens 28°.

Names used by the excerpts of `main.js` below:

```js
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, S = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, near = (r, dt) => 1 - Math.exp(-dt * r), R = Math.random, rr = (a, b) => a + (b - a) * R();
```

```js
const spring = (o, k, vk, to_, st, da, dt) => { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { o[vk] += ((to_ - o[k]) * st - o[vk] * da) * h; o[k] += o[vk] * h; } };
```

```js
const posDir = () => (to - pos >= 0 ? 1 : -1), piece = (bit, x, y, z, s, soft = false) => ({ bit, x, y, z, s, soft, vx: 0, vy: 0, vz: 0, ax: rr(0, TAU), ay: rr(0, TAU), az: rr(0, TAU), sx: rr(-.5, .5), sy: rr(-.5, .5), sz: rr(-.35, .35), c1: bit[0] === 'c' && bit[1] === 'h' && bit !== 'cheese' ? rr(.20, .42) : rr(.02, .10), c2: bit[0] === 'c' && bit[1] === 'h' && bit !== 'cheese' ? rr(-.05, .28) : rr(-.05, .08), ph: rr(0, TAU), q: new THREE.Quaternion(), g: 0, life: 9e9 });
```

`cur` is the flavour on the blower, `tint[i]` the colour of its foil, `word` the balloons that belong to it, `loose` the ones that were let go, `bits` everything that flies. `fit` holds the measures computed from the text: `fit.word` (room for the letters), `fit.bs` and `fit.by` (size and height of the bag), `fit.hh` (half the height of the picture). `tall` means an upright window, `still` reduced motion. `eul(q, x, y, z)` writes angles into a quaternion.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/pfff/` (link to the files or download them into the same paths). 1.5 MB in all.

| File | What it is |
|---|---|
| `assets/bag.bin` | Six shapes of the same foil tube, 128 × 88 points, 16 bits: empty, a quarter, half, nearly full, tight, torn. |
| `assets/folds.webp` | For the same six shapes, one above the other: the slope of every crease (three grey pictures side by side) and how deep it lies (the fourth). |
| `assets/crumbs.webp` | 2048 × 1024, cut out: two crisps, cucumber, truffle, onion, pepper, lemon with a sprig of thyme, cheese. The squares are in `BITS`. |
| `assets/cloud.webp`, `bank.webp` | One small cloud, one long bank of clouds, white with alpha. |
| `assets/controle.webp`, `equipe.webp`, `coffre.webp`, `air.webp` | Four snapshots: hands opening a bag, one potato on a plate, a car boot full of silver bags, a bag held out of a train window. |
| `fonts/ballon.woff2` | "Pfff Ballon", the balloons, the brand, the big figures. |
| `fonts/texte.woff2` | "Pfff Texte", everything else. Variable: size, weight 200 – 800, width 75 – 100. |

## 3. Eight flavours

**`js/flavours.js`**

```js
// Eight flavours. bag: the print; deep: under the line; ink: letters on the bag; bg and hi: the page; foil: the balloons; text: words on the page; bits: what flies about (squares of crumbs.webp)
export const BITS = { chip: [0, 0, 512, 512], chip2: [512, 0, 512, 512], cucumber: [1024, 0, 512, 512], truffle: [1536, 0, 512, 512], onion: [0, 512, 512, 512], pepper: [512, 512, 512, 512], lemon: [1024, 564, 408, 408], thyme: [1436, 512, 96, 512], cheese: [1536, 512, 512, 512] };
export const F = [
  { id: 'sel', air: 62, bag: '#2453f5', deep: '#0f2fb0', ink: '#ffffff', bg: '#a9d2ff', hi: '#e2f1ff', foil: '#dfe9f7', text: '#0b2a86', bits: ['salt'] },
  { id: 'vinaigre', air: 58, bag: '#0f8f4c', deep: '#075c2f', ink: '#eaff62', bg: '#cfe83a', hi: '#f1ff9c', foil: '#35c464', text: '#0a4a28', bits: ['cucumber'] },
  { id: 'piment', air: 66, bag: '#ea2a1c', deep: '#a10f12', ink: '#ffe6cf', bg: '#ffab98', hi: '#ffdccf', foil: '#ff3a28', text: '#7c0c10', bits: ['pepper'] },
  { id: 'fromage', air: 55, bag: '#ffb20f', deep: '#ee7b00', ink: '#4d1c00', bg: '#ffe98c', hi: '#fff8d2', foil: '#ffb716', text: '#6a2c00', bits: ['cheese'] },
  { id: 'truffe', air: 74, bag: '#3b271d', deep: '#1d120c', ink: '#f0cfa2', bg: '#d8b894', hi: '#f2dfc6', foil: '#a8662f', text: '#33190c', bits: ['truffle'] },
  { id: 'oignon', air: 60, bag: '#8d1c73', deep: '#5b0f4c', ink: '#ffd9ee', bg: '#f7aedb', hi: '#ffe2f3', foil: '#cc2f9e', text: '#5b0f4c', bits: ['onion'] },
  { id: 'thym', air: 64, bag: '#f3e64a', deep: '#c6bb12', ink: '#1b5a31', bg: '#93d8b3', hi: '#d9f7e4', foil: '#f3e23a', text: '#0f4a33', bits: ['lemon', 'thyme'] },
  { id: 'rien', air: 100, bag: '#000000', deep: '#000000', ink: '#ffffff', bg: '#7ec2ff', hi: '#d8eeff', foil: '#ffffff', text: '#0b3f7a', bits: [] },
];
```

## 4. The studio

Foil is a mirror, so what it mirrors matters: a room painted in the colour of the page (`uC` below, `uC2` above), two windows and a lamp. When the flavour changes, the reflections change with the page.

**`js/light.js`**

```js
// The studio. It is painted in the colour of the page, so foil shows that colour back; two windows and a lamp above draw the bright lines.
import * as THREE from 'three';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const u = (value) => ({ value });
export const L = { uT: u(0), uC: u(new THREE.Color(.5, .7, 1)), uC2: u(new THREE.Color(.8, .9, 1)), uEye: u(V3(0, 0, 5)), uWin: u(new THREE.Vector4(0, 0, 0, 0)) }; // uWin: left, right, bottom, top of the scanner's window, in pixels
export const HEAD = `precision highp float; precision highp int; precision highp sampler2DArray;
uniform float uT;uniform vec3 uC,uC2,uEye;uniform vec4 uWin;
float h11(float p){return fract(sin(p*127.1)*43758.5453);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
float win(vec3 r,vec3 c,vec3 x,vec3 y,vec2 s,float b){float d=dot(r,c);vec2 p=vec2(dot(r,x),dot(r,y))/max(d,.001);vec2 e=smoothstep(s+b,s-b,abs(p));return d>0.?e.x*e.y:0.;}
const vec3 KEY=vec3(-.5202,.5865,.6206);
// what a mirror sees in direction r; b: how dull the mirror is
vec3 env(vec3 r,float b){
  vec3 c=mix(uC*uC*.22,uC*.95,smoothstep(-.75-b,.55+b,r.y));
  c=mix(c,uC2*1.05,smoothstep(.35-b,.95,r.y)*.6);
  float flag=smoothstep(.26+b,.02,abs(r.y+.10+.22*r.x))*smoothstep(.0,.45,r.z)*(1.-b*1.3);c*=1.-.62*max(flag,0.);
  c+=vec3(1.,.985,.96)*2.5*win(r,KEY,vec3(.7660,0.,.6428),vec3(.3770,.8090,-.4494),vec2(.34,.56),.03+b*1.2)*(1.-.10*step(abs(dot(r,vec3(.7660,0.,.6428))/max(dot(r,KEY),.01)),.018));
  c+=vec3(1.)*1.7*win(r,vec3(.9285,.1486,.3404),vec3(-.3442,0.,.9389),vec3(0.,1.,0.),vec2(.10,.95),.03+b);
  c+=vec3(1.)*.8*win(r,vec3(0.,.9701,-.2425),vec3(1.,0.,0.),vec3(0.,.2425,.9701),vec2(1.1,.22),.06+b);
  return c;}
vec4 enc(vec3 c,float a){return vec4(sqrt(clamp(c*.4,0.,1.))*a,a);}
`;
// premultiplied "over": everything that has a soft edge is drawn from back to front
export const OVER = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
export const mat = (vs, fs, uniforms = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...L, ...uniforms }, vertexShader: HEAD + vs, fragmentShader: HEAD + 'bool scanned(){return gl_FragCoord.x>uWin.x&&gl_FragCoord.x<uWin.y&&gl_FragCoord.y>uWin.z&&gl_FragCoord.y<uWin.w;}\nout vec4 o;\n' + fs, ...o });
export const TURN = 'vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}\n';
export const lin = (hex) => { const c = new THREE.Color(); c.setStyle(hex, THREE.SRGBColorSpace); return c; };
```

## 5. The bag

The foil was let up and down in a cloth simulation; the page only glides from one of the six shapes to the next in the vertex shader. `k` is the air (0 empty … 3.7 at rest … 5 about to burst), `torn` goes to the sixth shape. The finger is a formula on top: a dent, a raised rim and creases that run towards it. `flap` makes an empty bag flutter.

**`js/bag.js`**

```js
// The bag. Six shapes of the same foil tube, computed beforehand by letting air into it and out again: empty, a quarter, half, nearly full, tight, torn. The page only glides from one to the next.
import * as THREE from 'three';
import { mat, OVER, TURN } from './light.js';
const COLS = 128, ROWS = 88, NU = 512, NV = 349, NS = 6;
const VS = `uniform highp sampler2D tPos;uniform float uSoft;
in vec4 iP,iQ,iS,iD,iE;out vec3 vL,vW;out vec2 vU;flat out vec4 vQ,vS,vD,vE;out float vSide;
vec3 P(int c,int r,int s){return texelFetch(tPos,ivec2(c&127,r+s*88),0).xyz;}
${TURN}
void main(){int c=int(position.x+.5),r=int(position.y+.5);float k=clamp(iS.x,0.,5.);int a=int(min(floor(k),3.));float f=k-float(a);if(f>1.)f=1.+(f-1.)*.30;
  vec3 p=mix(P(c,r,a),P(c,r,a+1),f);if(iS.y>.001)p=mix(p,P(c,r,5),iS.y);
  float sd=position.z;vec2 q=(p.xy-iD.xy);float g=exp(-dot(q,q)/.034),rim=length(q)-.30;p.z-=sd*iS.z*(.38*g-.05*exp(-rim*rim/.012))*smoothstep(0.,.12,abs(p.z)+.02);p.xy+=normalize(q+1e-5)*iS.z*.03*exp(-rim*rim/.03);
  p.z+=iE.x*(.05*sin(p.y*6.+uT*11.+iD.z)+.03*sin(p.x*9.-uT*14.+iD.z*2.));p.x+=iE.x*.03*sin(p.y*8.-uT*9.+iD.z);
  vL=p;vSide=sd;vU=vec2(position.x/128.,position.y/87.);vQ=iQ;vS=iS;vD=iD;vE=iE;vec3 w=turn(iQ,p*iP.w)+iP.xyz;vW=w;
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);float b=iD.w;if(uSoft>.5?b<.02:b>.98)gl_Position=vec4(2.,2.,2.,0.);}`;
const FS = `uniform sampler2DArray tFold;uniform sampler2D tLab;uniform float uSoft,uClear;
in vec3 vL,vW;in vec2 vU;flat in vec4 vQ,vS,vD,vE;in float vSide;
${TURN}
vec4 fold(vec2 u,int s){return texture(tFold,vec3(u,float(s)));}
void main(){
  float row=vU.y*348.;float edge=min(row,348.-row),tooth=2.6*abs(fract(vU.x*96.)-.5)*2.;if(edge<tooth&&!(vS.y>.5&&vU.y>.5))discard;if(vS.y>.5&&vU.y>.5&&348.-row<6.+13.*vn(vec2(vU.x*46.,3.))+8.*vn(vec2(vU.x*13.,9.)))discard;
  float k=clamp(vS.x,0.,4.);int a=int(min(floor(k),3.));vec2 fu=vec2(vU.x,(row+.5)/349.);vec4 F=mix(fold(fu,a),fold(fu,a+1),k-float(a));if(vS.y>.001)F=mix(F,fold(fu,5),vS.y);
  vec3 n=F.xyz*2.-1.;float cav=F.w;
  // the finger
  vec2 q=vL.xy-vD.xy;float d2=dot(q,q),g=exp(-d2/.034),d=sqrt(d2),an=atan(q.y,q.x);n.xy-=vS.z*.38*g*q*(-2./.034)*vec2(1.)*-1.*step(0.,vSide*n.z+.2);float pk=vS.z*exp(-pow((d-.26)/.11,2.));n.xy+=pk*vec2(-q.y,q.x)/max(d,.02)*(.55*sin(an*17.+3.*sin(an*3.))+.3*sin(an*29.));
  // seals: fine ribs
  float seal=smoothstep(14.,12.6,edge);if(vS.y>.5&&vU.y>.5)seal=0.;n.x+=seal*.62*sin(vU.x*6.2832*150.);n.y+=seal*.25*sin(edge*1.9);
  n+=.018*vec3(vn(vU*vec2(300.,180.))-.5,vn(vU*vec2(280.,190.)+7.)-.5,0.);
  vec3 N=normalize(turn(vQ,normalize(n))),V=normalize(uEye-vW);bool inside=dot(N,V)<-.02&&vS.y>.3;if(inside)N=-N;float nv=dot(N,V);if(nv<0.)N=normalize(N-V*nv*1.02);nv=clamp(dot(N,V),0.,1.);
  bool front=vSide>0.;float lab=vS.w;vec2 lu=vec2(front?vU.x*2.:(vU.x-.5)*2.,vU.y);vec2 uv=front?vec2((mod(lab,4.)+clamp(lu.x,.004,.996))*.25,1.-(floor(lab/4.)*1400.+(1.-lu.y)*1400.)/4096.):vec2((lab+clamp(lu.x,.008,.992))*.125,1.-(2800.+(1.-lu.y)*700.)/4096.);
  if(scanned()&&vE.y>.5){ // seen by the machine: foil is thin, thicker where it folds; what it hides is drawn apart
    float t=1./max(abs(nv),.10);float fo=1.-exp(-.050*t-.16*max(.5-cav,0.)-.30*seal);vec3 X=front?texture(tLab,vec2((lab+clamp(lu.x,.008,.992))*.125,1.-(3500.+(1.-lu.y)*590.)/4096.)).rgb:vec3(0.);
    vec3 c=vec3(.90,.95,.98);c*=exp(-fo*vec3(1.75,.62,.20));c*=exp(-X.r*vec3(.10,1.15,3.2)*1.5);c*=exp(-X.g*vec3(2.6,.55,1.0)*1.6);o=enc(c,1.);return;}
  vec3 ink=texture(tLab,uv).rgb;float mx=max(ink.r,max(ink.g,ink.b)),mn=min(ink.r,min(ink.g,ink.b));
  float metal=smoothstep(.05,.02,mx-mn)*smoothstep(.25,.33,mx)*smoothstep(.60,.52,mx);metal=max(metal,inside?1.:0.);
  vec3 R=reflect(-V,N);float key=max(dot(N,KEY),0.),F0=.05+.95*pow(1.-nv,5.),ao=mix(.42,1.,smoothstep(.12,.55,cav));
  vec3 dull=env(R,.34),sharp=env(R,.055);
  if(uClear>.5){float w=mx*(front?1.:.16);float film=.13+.60*F0+.16*smoothstep(.5,.15,cav);vec3 c=sharp*(.16+.80*F0)+vec3(1.)*film*.60;float A=clamp(film+.22*max(sharp.r-1.2,0.),0.,1.);vec3 wh=vec3(1.)*(1.0+.45*key)*mix(.80,1.,ao);c=mix(c,wh+sharp*.06,w*.94);A=mix(A,1.,w*.94);if(seal>.5){c+=.10;A=max(A,.30);}vec4 e=enc(c,1.);o=vec4(e.rgb*A,A);return;}
  vec3 dif=ink*(mix(uC*.35,uC2*.62,.5+.5*N.y)*.62+vec3(.30)+.80*key)*ao;
  vec3 film=dif*.74+ink*dull*.36+sharp*(.055+.55*F0);vec3 foil=vec3(.86,.89,.93)*mix(env(R,.10),sharp,.5)*mix(.55,1.05,ao)+.03;
  vec3 c=mix(film,foil,metal);if(inside)c*=.62;c+=ink*seal*.04;
  float A=uSoft>.5?smoothstep(0.,1.,vD.w):1.;o=enc(c*vE.z,1.)*vec4(A);}`;
export class Bags {
  constructor(shapes, folds, labels, max, coarse) {
    this.max = max; const g = this.geo = new THREE.InstancedBufferGeometry(), st = coarse ? 2 : 1, pos = [], idx = [];
    for (let s = 0; s < 2; s++) { const base = pos.length / 3, nc = COLS / 2 / st, nr = Math.floor((ROWS - 1) / st) + 1, R = [...Array(nr).keys()].map((r) => r * st); if (R[R.length - 1] !== ROWS - 1) R.push(ROWS - 1); for (const r of R) for (let c = 0; c <= nc; c++) pos.push(s * 64 + c * st, r, s ? -1 : 1); const w = nc + 1; for (let r = 0; r < R.length - 1; r++) for (let c = 0; c < nc; c++) { const a = base + r * w + c; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const A = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.P = A('iP'); this.Q = A('iQ'); this.S = A('iS'); this.D = A('iD'); this.E = A('iE'); g.instanceCount = 0;
    this.U = { tPos: { value: shapes }, tFold: { value: folds }, tLab: { value: labels }, uSoft: { value: 0 }, uClear: { value: 0 } };
    this.mesh = new THREE.Mesh(g, mat(VS, FS, this.U, { side: THREE.DoubleSide })); this.n = 0;
    // the clear one is drawn after the rest, back then front
    const h = this.geoC = new THREE.InstancedBufferGeometry(); h.setAttribute('position', g.attributes.position); h.setIndex(g.index); const B = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(4), 4); h.setAttribute(n, a); return a; }; this.c = { P: B('iP'), Q: B('iQ'), S: B('iS'), D: B('iD'), E: B('iE') }; h.instanceCount = 1; const U2 = { ...this.U, uSoft: { value: 0 }, uClear: { value: 1 } }; this.clear = new THREE.Group(); for (const side of [THREE.BackSide, THREE.FrontSide]) { const m = new THREE.Mesh(h, mat(VS, FS, U2, { ...OVER, side, depthWrite: false })); m.renderOrder = side === THREE.BackSide ? 30 : 31; this.clear.add(m); }
  }
  // b: { x y z s q k torn dent label dx dy ph blur flap xray lum }
  put(i, b, set = this) { const { P, Q, S, D, E } = set, q = b.q; P.setXYZW(i, b.x, b.y, b.z, b.s ?? 1); Q.setXYZW(i, q.x, q.y, q.z, q.w); S.setXYZW(i, b.k ?? 3.6, b.torn || 0, b.dent || 0, b.label); D.setXYZW(i, b.dx || 0, b.dy || 0, b.ph || 0, b.blur || 0); E.setXYZW(i, b.flap || 0, b.xray ? 1 : 0, b.lum ?? 1, 0); }
  draw(list, clear) { this.n = Math.min(this.max, list.length); for (let i = 0; i < this.n; i++) this.put(i, list[i]); this.geo.instanceCount = this.n; for (const a of [this.P, this.Q, this.S, this.D, this.E]) a.needsUpdate = true; this.mesh.visible = this.n > 0; this.clear.visible = !!clear; if (clear) { this.put(0, clear, this.c); for (const k in this.c) this.c[k].needsUpdate = true; } }
}
// the two files made from the physics
export async function shapes(url, img) {
  const b = await (await fetch(url)).arrayBuffer(), h = new Uint16Array(b, 0, 4), f = new Float32Array(b.slice(8, 32)), q = new Uint16Array(b, 32), out = new Float32Array(COLS * ROWS * NS * 4); for (let i = 0; i < COLS * ROWS * NS; i++) { for (let k = 0; k < 3; k++) out[i * 4 + k] = f[k] + (f[3 + k] - f[k]) * q[i * 3 + k] / 65535; out[i * 4 + 3] = 1; } if (h[0] !== NS) throw 0;
  const pos = new THREE.DataTexture(out, COLS, ROWS * NS, THREE.RGBAFormat, THREE.FloatType); pos.needsUpdate = true;
  const c = document.createElement('canvas'); c.width = NU * 4; c.height = NV * NS; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(NU * NV * NS * 4); let o = 0; for (let s = 0; s < NS; s++) for (let v = 0; v < NV; v++) { const y = (s * NV + NV - 1 - v) * c.width * 4; for (let x = 0; x < NU; x++) { a[o++] = d[y + x * 4]; a[o++] = d[y + (NU + x) * 4]; a[o++] = d[y + (2 * NU + x) * 4]; a[o++] = d[y + (3 * NU + x) * 4]; } }
  const tex = new THREE.DataArrayTexture(a, NU, NV, NS); tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true; return [pos, tex];
}
```

## 6. The print

Drawn once with canvas 2D on one sheet: eight fronts, eight backs, and what the X-ray machine sees. The height of the line is computed from the figure in `flavours.js`, and the crisps of the window are photographed onto the bag up to that same line. Change the figure and everything follows.

**`js/label.js`**

```js
// The print, drawn on one big sheet: eight fronts, eight backs, and what the airport machine would see. The line on the bag is exactly where the crisps stop.
import * as THREE from 'three';
import { F, BITS } from './flavours.js';
const rnd = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; }, TAU = Math.PI * 2;
const TOP = 74, END = 1326, level = (f) => TOP + (END - TOP) * f.air / 100; // between the two seals
const say = (g, size, w = 800, wd = 100) => { g.font = `${w} ${size}px "Pfff Texte"`; if ('fontStretch' in g) g.fontStretch = wd < 85 ? 'condensed' : wd < 95 ? 'semi-condensed' : 'normal'; }, fat = (g, size) => { g.font = `400 ${size}px "Pfff Ballon"`; };
// the name loses height as it loses air
export function pfff(g, x, y, s, n = 3) { fat(g, s); const k = [1, .90, .74, .56, .42, .31, .23, .17], W = [g.measureText('P').width]; let t = W[0]; const w0 = g.measureText('f').width; for (let i = 1; i <= n; i++) { W.push(w0 * k[i] * .97); t += W[i]; } let px = x - t / 2; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; for (let i = 0; i <= n; i++) { fat(g, s * k[i]); g.fillText(i ? 'f' : 'P', px, y); px += W[i]; } return t; }
function heap(g, crumbs, f, y0, y1, x0, x1, seed, big) { // crisps and bits, the lower the denser
  const R = rnd(seed), list = [], n = Math.round((y1 - y0) / big * (x1 - x0) / big * 2.9); for (let i = 0; i < n; i++) { const t = i / n, bit = f.bits.length && f.bits[0] !== 'salt' && R() < .20 ? f.bits[R() * f.bits.length | 0] : R() < .55 ? 'chip' : 'chip2'; list.push([x0 + (x1 - x0) * R(), y0 + big * .42 + (y1 - y0) * Math.pow(t, .85) * 1.02, big * (.86 + .34 * R()) * (bit[0] === 'c' && bit[1] === 'h' ? 1 : .78), R() * TAU, .60 + .40 * R(), bit]); }
  for (const [x, y, s, a, sq, b] of list) { const [u, v, w, h] = BITS[b], k = s / Math.max(w, h); g.save(); g.translate(x, y); g.rotate(a); g.scale(1, sq); g.shadowColor = 'rgba(50,12,0,.55)'; g.shadowBlur = big * .16; g.shadowOffsetY = big * .06; g.drawImage(crumbs, u, v, w, h, -w * k / 2, -h * k / 2, w * k, h * k); g.restore(); }
}
function front(g, f, c, i, crumbs) {
  const y = level(f), none = f.air === 100, X0 = 212, X1 = 812; g.fillStyle = f.bag; g.fillRect(0, 0, 1024, 1400);
  if (!none) { const h = g.createLinearGradient(0, y, 0, 1400); h.addColorStop(0, f.deep); h.addColorStop(1, f.deep); g.fillStyle = h; g.fillRect(0, y, 1024, 1400 - y); heap(g, crumbs, f, y + 26, 1400, 40, 984, 7 + i * 13, 190); }
  g.fillStyle = f.ink; g.strokeStyle = f.ink; pfff(g, 512, 392, 330);
  g.textAlign = 'center'; const name = c.names[i]; let s = 104; do { say(g, s); s -= 2; } while (g.measureText(name).width > 560); g.fillText(name, 512, 500); say(g, 35, 600); g.fillText(none ? c.pack.kindZero : c.pack.kind, 512, 552);
  // graduations, as on a measuring jug, counted from the top because air rises
  g.lineWidth = 4; g.lineCap = 'butt'; for (let p = 0; p <= 100; p += 2.5) { const yy = TOP + (END - TOP) * p / 100; if (!none && yy > y + 4) break; if (yy < TOP + 40 || yy > END - 14) continue; const L = p % 10 === 0 ? 54 : p % 5 === 0 ? 34 : 18; for (const d of [-1, 1]) { const x = d < 0 ? X0 - 26 : X1 + 26; g.beginPath(); g.moveTo(x, yy); g.lineTo(x - d * L, yy); g.stroke(); } }
  if (!none) { g.fillRect(0, y - 5, 1024, 10); g.textAlign = 'center'; fat(g, 128); const a = `${f.air}${c.pct}`; let w = g.measureText(a).width; say(g, 50, 800); const b = c.pack.air, wb = g.measureText(b).width, x = 512 - (w + 20 + wb) / 2; fat(g, 128); g.textAlign = 'left'; g.fillText(a, x, y - 44); say(g, 50, 800); g.fillText(b, x + w + 20, y - 44); g.textAlign = 'center';
    const t = `${100 - f.air}${c.pct} ${c.pack.chips}`; say(g, 44, 800); w = g.measureText(t).width + 58; g.fillStyle = f.ink; g.beginPath(); g.roundRect(512 - w / 2, y + 28, w, 78, 39); g.fill(); g.fillStyle = f.deep; g.fillText(t, 512, y + 82); }
  else { fat(g, 196); g.textAlign = 'center'; g.fillText(`100${c.pct}`, 512, 850); say(g, 70, 800); g.fillText(c.pack.air, 512, 934); say(g, 40, 700); g.fillText(`0${c.pct} ${c.pack.chips}`, 512, 1226); g.fillRect(X0 + 60, 1254, X1 - X0 - 120, 8); }
  if (!none) { g.fillStyle = f.ink; say(g, 34, 700); g.textAlign = 'center'; }
  if (none) { g.fillStyle = '#3a3a3a'; } else g.fillStyle = f.bag; g.fillRect(0, 0, 1024, 56); g.fillRect(0, 1344, 1024, 56);
}
function back(g, f, c, i) { // 512 x 700
  const none = f.air === 100, R = rnd(90 + i); g.fillStyle = f.bag; g.fillRect(0, 0, 512, 700); g.fillStyle = f.ink; g.strokeStyle = f.ink; g.textBaseline = 'alphabetic'; g.globalAlpha = .16; g.fillRect(243, 0, 26, 700); g.globalAlpha = 1;
  pfff(g, 256, 128, 92); say(g, 21, 700); g.textAlign = 'left'; const x = 118, X = 394; let y = 176; for (const [a, b] of c.pack.facts) { g.textAlign = 'left'; g.fillText(a, x, y); g.textAlign = 'right'; g.fillText(b.replace('#', `${f.air}${c.pct}`), X, y); g.fillRect(x, y + 9, X - x, 1.6); y += 34; } y += 18; say(g, 19, 600); g.textAlign = 'left'; c.pack.how.forEach((t, k) => { g.fillText(`${k + 1}. ${t}`, x, y + k * 27); });
  g.fillStyle = none ? '#fff' : f.ink; g.fillRect(x, 540, X - x, 84); g.fillStyle = none ? '#000' : f.bag; let px = x + 14; while (px < X - 16) { const w = 1.5 + 4.5 * R() * R(); g.fillRect(px, 550, w, 64); px += w + 1.5 + 3 * R(); }
}
function xray(g, f, i) { // 512 x 590, added light: red is food, green is everything else
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 590); const y = level(f) / 1400 * 590, R = rnd(31 + i * 17); g.save(); g.beginPath(); g.rect(0, 0, 512, 590); g.clip(); g.globalCompositeOperation = 'lighter'; const n = f.air === 100 ? 0 : Math.round((590 - y) / 11);
  for (let k = 0; k < n; k++) { const cx = 60 + 392 * R(), t = Math.pow(k / n, .8), cy = y + 26 + (566 - y - 30) * t, r = 46 + 20 * R(), sq = .34 + .62 * R(); g.save(); g.translate(cx, cy); g.rotate(R() * TAU); g.scale(1, sq); g.beginPath(); for (let a = 0; a <= 30; a++) { const q = a / 30 * TAU, rr = r * (1 + .05 * Math.sin(q * 5 + k) + .03 * Math.sin(q * 11 + k * 2)); g[a ? 'lineTo' : 'moveTo'](Math.cos(q) * rr, Math.sin(q) * rr); } const h = g.createRadialGradient(0, 0, r * .2, 0, 0, r); h.addColorStop(0, 'rgb(84,0,0)'); h.addColorStop(.84, 'rgb(100,0,0)'); h.addColorStop(1, 'rgb(178,0,0)'); g.fillStyle = h; g.fill(); g.restore(); }
  if (f.id === 'fromage') { g.strokeStyle = 'rgb(0,200,0)'; g.fillStyle = 'rgb(0,150,0)'; g.save(); g.translate(262, y + 104); g.rotate(-.5); g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.stroke(); g.fill(); g.fillStyle = 'rgb(0,170,0)'; g.fillRect(-8, -48, 96, 30); g.beginPath(); g.arc(-52, 0, 11, 0, TAU); g.lineWidth = 6; g.stroke(); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgb(20,40,0)'; g.fillRect(24, -48, 13, 18); g.restore(); } // a whistle fell in
  g.restore();
}
export function sheet(crumbs, c, S) {
  const cv = sheet.cv || (sheet.cv = document.createElement('canvas')), g = cv.getContext('2d'); cv.width = cv.height = 4096 * S; g.scale(S, S); const at = (x, y, w, h, fn) => { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(); g.restore(); };
  F.forEach((f, i) => { at(i % 4 * 1024, Math.floor(i / 4) * 1400, 1024, 1400, () => front(g, f, c, i, crumbs)); at(i * 512, 2800, 512, 700, () => back(g, f, c, i)); at(i * 512, 3500, 512, 590, () => xray(g, f, i)); });
  return cv;
}
export function print(crumbs, c, S) { const cv = sheet(crumbs, c, S); if (print.tex) { print.tex.needsUpdate = true; return print.tex; } const t = print.tex = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
```

## 7. The balloons

Any letter of any language: the glyph is drawn once, then its skin is blown up by solving the shape a soap film takes over that outline (a Poisson equation, a few milliseconds per letter), and the seam is puckered. After that `k` (0 … 1.1) is the air in it.

**`js/letters.js`**

```js
// Balloons in the shape of letters. The glyph is drawn once, its skin is blown up by solving the shape a soap film would take over it, and the seam is puckered; after that, letting the air in or out is one number.
import * as THREE from 'three';
import { mat, OVER, TURN } from './light.js';
const SEAM = .025; // of the cell
function skin(a, n) { // a: coverage 0..255 of one glyph, n x n -> slope of the film, slope of the puckers, height, distance to the edge
  const N = n * n, bx = new Float32Array(N), by = new Float32Array(N), d = new Float32Array(N), e = 1e6; for (let i = 0; i < N; i++) { const x = i % n, y = i / n | 0, v = a[i], in_ = v > 127, r = x + 1 < n ? a[i + 1] : 0, l = x ? a[i - 1] : 0, b = y + 1 < n ? a[i + n] : 0, t = y ? a[i - n] : 0; if ((r > 127) !== in_ || (l > 127) !== in_ || (b > 127) !== in_ || (t > 127) !== in_) { const gx = r - l, gy = b - t, g = Math.hypot(gx, gy) || 1, q = (127.5 - v) / Math.max(g / 2, 60); bx[i] = x + gx / g * Math.max(-.7, Math.min(.7, q)); by[i] = y + gy / g * Math.max(-.7, Math.min(.7, q)); d[i] = Math.hypot(bx[i] - x, by[i] - y); } else { bx[i] = by[i] = -e; d[i] = e; } }
  const near = (i, j, x, y) => { const q = Math.hypot(bx[j] - x, by[j] - y); if (q < d[i]) { d[i] = q; bx[i] = bx[j]; by[i] = by[j]; } };
  for (let k = 0; k < 2; k++) { for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { const i = y * n + x; if (y) { near(i, i - n, x, y); if (x) near(i, i - n - 1, x, y); if (x < n - 1) near(i, i - n + 1, x, y); } if (x) near(i, i - 1, x, y); } for (let x = n - 2; x >= 0; x--) near(y * n + x, y * n + x + 1, x, y); } for (let y = n - 1; y >= 0; y--) { for (let x = n - 1; x >= 0; x--) { const i = y * n + x; if (y < n - 1) { near(i, i + n, x, y); if (x) near(i, i + n - 1, x, y); if (x < n - 1) near(i, i + n + 1, x, y); } if (x < n - 1) near(i, i + 1, x, y); } for (let x = 1; x < n; x++) near(y * n + x, y * n + x - 1, x, y); } }
  const s = SEAM * n, u = new Float32Array(N), ins = []; for (let i = 0; i < N; i++) if (a[i] > 127 && d[i] > s) ins.push(i); const red = ins.filter((i) => ((i % n) + (i / n | 0)) & 1), blk = ins.filter((i) => !(((i % n) + (i / n | 0)) & 1)); for (const i of ins) { const q = d[i] - s; u[i] = q * n * .07; }
  for (let k = 0; k < 64; k++) for (const set of [red, blk]) for (let j = 0; j < set.length; j++) { const i = set[j]; u[i] += 1.86 * ((u[i - 1] + u[i + 1] + u[i - n] + u[i + n] + 1) * .25 - u[i]); }
  const h = new Float32Array(N), p = new Float32Array(N); for (let i = 0; i < N; i++) { h[i] = Math.sqrt(Math.max(0, u[i] * 2)) / n; if (a[i] > 127) { const q = Math.max(0, d[i] - s * .6) / n, w = 150 / n, X = bx[i] * w, Y = by[i] * w; p[i] = (.55 * Math.sin(X * .95 + 1.9 * Math.sin(Y * .33)) * Math.sin(Y * .90 + 1.7 * Math.sin(X * .29)) + .30 * Math.sin((X + Y) * .62) + .25 * Math.sin((X - Y) * 1.31 + 1)) * Math.exp(-q * 15) * Math.min(1, q * 60) * .020; } }
  const soft = (f, m) => { for (let k = 0; k < m; k++) { const g = f.slice(); for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; f[i] = (4 * g[i] + 2 * (g[i - 1] + g[i + 1] + g[i - n] + g[i + n]) + g[i - n - 1] + g[i - n + 1] + g[i + n - 1] + g[i + n + 1]) / 16; } } }; soft(h, 2); soft(p, 1);
  const rib = new Float32Array(N), w = 144 / n; for (let i = 0; i < N; i++) if (d[i] < s * 2) rib[i] = .55 * Math.sin((bx[i] * 1.55 + by[i] * .85) * w) + .55 * Math.sin((by[i] * 1.6 - bx[i] * .8) * w);
  return { h, p, d, rib };
}
export class Letters {
  constructor(max = 36) { this.max = max; this.cells = {}; this.list = [];
    const g = this.geo = new THREE.InstancedBufferGeometry(), M = 26, pos = [], idx = []; for (let y = 0; y <= M; y++) for (let x = 0; x <= M; x++) pos.push(x / M, y / M, 0); for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const a = y * (M + 1) + x; idx.push(a, a + 1, a + M + 2, a, a + M + 2, a + M + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const A = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.P = A('iP'); this.Q = A('iQ'); this.S = A('iS'); this.C = A('iC'); g.instanceCount = 0; this.U = { tG: { value: null }, tH: { value: null }, uGrid: { value: new THREE.Vector2(1, 1) }, uPx: { value: 128 }, uShade: { value: 0 } };
    const VS = `uniform sampler2D tH;uniform vec2 uGrid;uniform float uShade;in vec4 iP,iQ,iS,iC;out vec2 vC,vG;out vec3 vW;flat out vec4 vQ,vS,vT;${TURN}
void main(){vec2 g=vec2(mod(iS.x,uGrid.x),floor(iS.x/uGrid.x));vC=position.xy;vG=(g+clamp(vec2(vC.x,1.-vC.y),.004,.996))/uGrid;vQ=iQ;vS=iS;vT=iC;float k=iS.y,h=textureLod(tH,vG,0.).r;vec3 p=vec3(vC-.5,h*k*1.05);
  float sag=max(0.,1.-k);p.y-=sag*sag*.10*smoothstep(.0,1.,vC.y)*(1.+.6*sin(vC.x*7.+iS.z*9.));p.z+=sag*.10*sin(vC.y*4.+iS.z*5.);p.x+=sag*.04*sin(vC.y*8.+iS.z*3.);
  vec3 w=turn(iQ,p*iP.w)+iP.xyz;if(uShade>.5)w+=vec3(.10,-.16,-.45)*iP.w*.6;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
    const FS = `uniform sampler2D tG,tH;uniform float uPx,uShade;in vec2 vC,vG;in vec3 vW;flat in vec4 vQ,vS,vT;${TURN}
void main(){vec4 H=texture(tH,vG);float sd=H.b;
  if(uShade>.5){float a=smoothstep(-.10,.035,sd)*.26*vS.w;o=vec4(0.,0.,0.,a)*1.;vec3 c=uC*uC*.30;o=vec4(sqrt(clamp(c*.4,0.,1.))*a,a);if(a<.004)discard;return;}
  float w=fwidth(sd)*.75,A=smoothstep(-w,w,sd)*vS.w;if(A<.004)discard;float k=vS.y;vec4 G=texture(tG,vG);float sag=max(0.,1.-k);vec2 cr=vec2(vn(vC*9.+vS.z*7.)-.5,vn(vC*9.+vS.z*7.+40.)-.5)*sag*2.4+vec2(vn(vC*23.+vS.z*3.)-.5,vn(vC*21.+vS.z*5.+9.)-.5)*sag*1.6;
  float seam=smoothstep(${(SEAM * 1.7).toFixed(4)},${(SEAM * .8).toFixed(4)},sd);vec2 s=G.xy*k*1.05+G.zw*(1.+1.4*sag)+cr*(1.-seam);s*=1.-seam;
  vec3 n=normalize(vec3(-s,1.)),N=normalize(turn(vQ,n)),V=normalize(uEye-vW);float nv=dot(N,V);if(nv<0.)N=normalize(N-V*nv*1.02);nv=clamp(dot(N,V),0.,1.);vec3 R=reflect(-V,N),T=vT.rgb;
  float F=.04+.96*pow(1.-nv,4.);vec3 m=env(R,.05+.30*seam),soft=env(R,.42);vec3 c=T*(m*.80+soft*.42)+m*(.05+.30*F);c*=mix(1.,.80+.30*H.a,seam)*mix(1.,.72+.5*smoothstep(-.01,.012,H.g),.7);
  vec4 e=enc(c,1.);o=vec4(e.rgb*A,A);}`;
    this.group = new THREE.Group(); this.mesh = new THREE.Mesh(g, mat(VS, FS, this.U, { ...OVER, side: THREE.DoubleSide, depthWrite: true })); this.shade = new THREE.Mesh(g, mat(VS, FS, { ...this.U, uShade: { value: 1 } }, { ...OVER, side: THREE.DoubleSide, depthWrite: false })); this.shade.renderOrder = 4; this.mesh.renderOrder = 5; this.group.add(this.shade, this.mesh);
  }
  // draw and blow up the glyphs needed
  build(chars, n) { const L = [...new Set(chars)], gx = 6, gy = Math.ceil(L.length / gx), W = gx * n, H = gy * n, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }), G = new Uint16Array(W * H * 4), Q = new Uint16Array(W * H * 4), hf = THREE.DataUtils.toHalfFloat; this.cells = {};
    const size = n * .80; g.font = `400 ${size}px "Pfff Ballon"`; const cap = g.measureText('H'), capH = cap.actualBoundingBoxAscent;
    L.forEach((ch, k) => { g.clearRect(0, 0, n, n); g.font = `400 ${size}px "Pfff Ballon"`; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; let m = g.measureText(ch), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, t = m.actualBoundingBoxAscent, b = m.actualBoundingBoxDescent, bw = l + r, bh = t + b, f = Math.min(1, n * .93 / Math.max(bw, bh)); g.setTransform(f, 0, 0, f, n / 2 - (r - l) / 2 * f, n / 2 + (t - b) / 2 * f); g.fillText(ch, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
      const D = g.getImageData(0, 0, n, n).data, a = new Uint8Array(n * n); for (let i = 0; i < n * n; i++) a[i] = D[i * 4 + 3]; const S_ = skin(a, n), ox = k % gx * n, oy = Math.floor(k / gx) * n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, o = ((oy + y) * W + ox + x) * 4, X0 = x ? i - 1 : i, X1 = x < n - 1 ? i + 1 : i, Y0 = y ? i - n : i, Y1 = y < n - 1 ? i + n : i, q = n / 2, cl = (v) => hf(Math.max(-7, Math.min(7, v))); G[o] = cl((S_.h[X1] - S_.h[X0]) * q); G[o + 1] = cl(-(S_.h[Y1] - S_.h[Y0]) * q); G[o + 2] = cl((S_.p[X1] - S_.p[X0]) * q); G[o + 3] = cl(-(S_.p[Y1] - S_.p[Y0]) * q); Q[o] = hf(S_.h[i]); Q[o + 1] = hf(S_.p[i]); Q[o + 2] = hf((a[i] > 127 ? 1 : -1) * Math.min(S_.d[i], 60) / n); Q[o + 3] = hf(S_.rib[i]); }
      this.cells[ch] = { i: k, w: m.width / size, x: (r - l) / 2 / size, y: (t - b) / 2 / size, s: 1 / (f * .80) }; }); this.cap = capH / size;
    const T = (d) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; if (this.U.tG.value) { this.U.tG.value.dispose(); this.U.tH.value.dispose(); } this.U.tG.value = T(G); this.U.tH.value = T(Q); this.U.uGrid.value.set(gx, gy); this.U.uPx.value = n; }
  // places of the letters of a word one unit high (capitals), centred on 0: [{ c, x, y, s }]
  set(word, track = -.012) { const L = [...word], k = 1 / this.cap; let x = 0; const o = L.map((ch) => { const c = this.cells[ch]; const r = { c: c.i, ch, x: (x + c.x) * k, y: c.y * k - .5, s: c.s * k, w: c.w * k }; x += c.w + track; return r; }); const w = (x - track) * k; o.forEach((r) => { r.x -= w / 2; }); o.width = w; return o; }
  draw(list) { list.sort((a, b) => a.z - b.z); const n = Math.min(this.max, list.length), { P, Q, S, C } = this; for (let i = 0; i < n; i++) { const b = list[i], q = b.q; P.setXYZW(i, b.x, b.y, b.z, b.s); Q.setXYZW(i, q.x, q.y, q.z, q.w); S.setXYZW(i, b.c, b.k, b.seed || 0, b.a ?? 1); C.setXYZW(i, b.t.r, b.t.g, b.t.b, 0); } this.geo.instanceCount = n; for (const a of [P, Q, S, C]) a.needsUpdate = true; this.group.visible = n > 0; }
}
```

How they are placed around the bag, and how they come and go. Each balloon hangs on springs (place 70/8, turn 60/7, air 95/8.2: stiffness/damping) and steps aside for the pointer inside .55 units.

```js
const letter = (c, s, x, y, z, rot, t, wait, i) => ({ c: c.c, s, x, y: y - .10, z, home: [x, y, z, rot], vx: 0, vy: 0, vz: 0, r: rot + rr(-.5, .5), vr: 0, ry: rr(-.5, .5), k: still ? 1 : .06, vk: 0, wait: still ? 0 : wait, t, seed: i * .37 + R(), q: new THREE.Quaternion(), a: 1 });
function spell(text, wait = 0) {
  const i = cur, half = Math.floor(text.length / 2), A = letters.set(text.slice(0, half)), B = letters.set(text.slice(half)), f = fit.word, wd = Math.max(A.width, B.width), t = tint[i]; word = [];
  if (tall) { const one = text.length < 6, L_ = one ? [[letters.set(text), .80]] : [[A, .99], [B, .55]], s = Math.min(one ? .68 : .43, f.w / (one ? L_[0][0].width : wd)); L_.forEach(([K, y], j) => K.forEach((c, n) => word.push(letter(c, c.s * s, c.x * s, y + c.y * s, -.62 + j * .10 + n * .012, Math.sin((n + j * 3) * 2.3 + i) * .07, t, wait + (n + j * K.length) * .045, n + j * 4)))); return; }
  const s = Math.min(f.h, f.w / wd), gap = f.x; A.forEach((c, n) => word.push(letter(c, c.s * s, -gap - A.width * s / 2 + c.x * s, f.y0 + c.y * s + .05 * s * Math.sin(n * 2.1 + i), -.55 + n * .012, Math.sin(n * 2.3 + i) * .08, t, wait + (A.length - n) * .05, n))); B.forEach((c, n) => word.push(letter(c, c.s * s, gap + B.width * s / 2 + c.x * s, f.y0 + c.y * s + .05 * s * Math.sin(n * 2.7 + 1 + i), -.55 + n * .012, Math.sin(n * 2.9 + 2 + i) * .08, t, wait + n * .05, n + 5)));
}
```

A letter that is let go loses its air in 1.2 s and is pushed by it, turning faster and faster:

```js
loose = loose.filter((l) => { l.free += dt; const t = l.free; l.a0 += l.turn * dt * (1 + t); const th = 26 * Math.exp(-t * 1.1); l.vx += Math.cos(l.a0) * th * dt; l.vy += (Math.sin(l.a0) * th - 3 * t) * dt; const dr = Math.exp(-dt * 1.9); l.vx *= dr; l.vy *= dr; l.x += l.vx * dt; l.y += l.vy * dt; l.z += dt * .35; l.k = Math.max(.10, 1.02 - t * 1.15); l.r = l.a0 - 1.57; l.ry += dt * 6; eul(l.q, Math.sin(t * 9) * .5, Math.sin(l.ry) * .7, l.r); l.a = clamp((1.35 - t) / .3); if (l.a <= 0) return false; air.push(l); return true; });
}
```

## 8. Crisps, slices, clouds

**`js/crumbs.js`**

```js
// What flies about: crisps, slices, sprigs, all cut out of photographs and bent like real ones; and grains of salt.
import * as THREE from 'three';
import { mat, OVER, TURN } from './light.js';
import { BITS } from './flavours.js';
const inst = (g, max, names) => { const o = {}; for (const [k, n] of Object.entries(names)) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); o[k] = a; } return o; };
export class Crumbs {
  constructor(tex, max = 90) {
    this.max = max; const g = this.geo = new THREE.InstancedBufferGeometry(), M = 12, pos = [], idx = []; for (let y = 0; y <= M; y++) for (let x = 0; x <= M; x++) pos.push(x / M * 2 - 1, y / M * 2 - 1, 0); for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const a = y * (M + 1) + x; idx.push(a, a + 1, a + M + 2, a, a + M + 2, a + M + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); this.A = inst(g, max, { P: 'iP', Q: 'iQ', R: 'iR', B: 'iB' }); g.instanceCount = 0;
    this.U = { tC: { value: tex }, uSoft: { value: 0 } };
    this.mesh = new THREE.Mesh(g, mat(`uniform float uSoft;in vec4 iP,iQ,iR,iB;out vec2 vC,vU;out vec3 vW,vN;flat out vec4 vB;${TURN}
void main(){vec2 p=position.xy;float a=iB.x,b=iB.y,w=.06*iB.x;vec3 q=vec3(p.x*iB.w,p.y,a*p.x*p.x-b*p.y*p.y+w*sin(p.x*7.+iB.y*20.)*cos(p.y*5.+iB.x*9.));vec3 n=normalize(vec3(-(2.*a*p.x+w*7.*cos(p.x*7.+iB.y*20.)*cos(p.y*5.+iB.x*9.)),2.*b*p.y+w*5.*sin(p.x*7.+iB.y*20.)*sin(p.y*5.+iB.x*9.),1.));vC=p;vU=(iR.xy+(vec2(p.x,-p.y)*.5+.5)*iR.zw)/vec2(2048.,1024.);vU.y=1.-vU.y;vN=turn(iQ,n);vW=turn(iQ,q*iP.w)+iP.xyz;vB=iB;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);float s=iB.z;if(uSoft>.5?s<.5:s>.5)gl_Position=vec4(2.,2.,2.,0.);}`,
      `uniform sampler2D tC;uniform float uSoft;in vec2 vC,vU;in vec3 vW,vN;flat in vec4 vB;
void main(){vec4 t=texture(tC,vU);if(t.a<.03)discard;vec3 V=normalize(uEye-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;float key=dot(N,KEY),lit=max(key,0.),thru=max(-key,0.),l=dot(t.rgb,vec3(.33));N=normalize(N+vec3(dFdx(l),dFdy(l),0.)*-1.5);vec3 R=reflect(-V,N);float F=.04+.5*pow(1.-max(dot(N,V),0.),5.);
  vec3 c=t.rgb*(mix(uC*.5,uC2*.75,.5+.5*N.y)*.55+vec3(.26)+1.05*lit*vec3(1.,.97,.92)+thru*.75*vec3(1.,.80,.48))+env(R,.16)*F*.8;float a=smoothstep(.05,.62,t.a);vec4 e=enc(c,1.);o=vec4(e.rgb*a,a);}`, this.U, { ...OVER, side: THREE.DoubleSide, depthWrite: true })); this.mesh.renderOrder = 20;
    // salt: little cubes
    const s = this.saltGeo = new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry(1, 1, 1)); this.SA = inst(s, 80, { P: 'iP', Q: 'iQ' }); s.instanceCount = 0;
    this.salt = new THREE.Mesh(s, mat(`in vec4 iP,iQ;out vec3 vN,vW;${TURN}void main(){vN=turn(iQ,normal);vW=turn(iQ,position*iP.w)+iP.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`, 'in vec3 vN,vW;void main(){vec3 N=normalize(vN),V=normalize(uEye-vW);float k=max(dot(N,KEY),0.);vec3 c=vec3(.92,.96,1.)*(.55+.75*k)+env(reflect(-V,N),.08)*.25;c=mix(c,uC2,.18);o=enc(c,1.);}')); this.group = new THREE.Group(); this.group.add(this.mesh, this.salt);
  }
  draw(list) { const salt = list.filter((b) => b.bit === 'salt'), L = list.filter((b) => b.bit !== 'salt').sort((a, b) => a.z - b.z), n = Math.min(this.max, L.length), { P, Q, R, B } = this.A; for (let i = 0; i < n; i++) { const b = L[i], q = b.q, r = BITS[b.bit]; P.setXYZW(i, b.x, b.y, b.z, b.s); Q.setXYZW(i, q.x, q.y, q.z, q.w); R.setXYZW(i, r[0], r[1], r[2], r[3]); B.setXYZW(i, b.c1, b.c2, b.soft ? 1 : 0, r[2] / Math.max(r[2], r[3])); } this.geo.instanceCount = n; for (const a of [P, Q, R, B]) a.needsUpdate = true; this.mesh.visible = n > 0; const m = Math.min(80, salt.length); for (let i = 0; i < m; i++) { const b = salt[i], q = b.q; this.SA.P.setXYZW(i, b.x, b.y, b.z, b.s); this.SA.Q.setXYZW(i, q.x, q.y, q.z, q.w); } this.saltGeo.instanceCount = m; this.SA.P.needsUpdate = this.SA.Q.needsUpdate = true; this.salt.visible = m > 0; }
}
// Clouds: two photographs on cards; the thick bank also hides the cuts between two sets
export class Clouds {
  constructor(one, bank, max = 24) { this.max = max; const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = inst(g, max, { P: 'iP', S: 'iS' }); g.instanceCount = 0; this.U = { tA: { value: one }, tB: { value: bank }, uSoft: { value: 0 } };
    this.mesh = new THREE.Mesh(g, mat('uniform float uSoft;in vec4 iP,iS;out vec2 vC;flat out vec4 vS;void main(){vC=position.xy*.5+.5;if(iS.y<0.)vC.x=1.-vC.x;vS=iS;vec3 w=iP.xyz+vec3(position.xy*iP.w*vec2(1.,iS.x>.5?.3057:.573),0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(uSoft>.5?iS.w<.5:iS.w>.5)gl_Position=vec4(2.,2.,2.,0.);}', 'uniform sampler2D tA,tB;in vec2 vC;flat in vec4 vS;void main(){vec4 t=vS.x>.5?texture(tB,vC):texture(tA,vC);float a=t.a*vS.z;if(vS.x>.5)a*=smoothstep(0.,.35,vC.y);if(a<.004)discard;vec3 c=mix(uC*.62,vec3(1.10),smoothstep(.45,1.,t.r));vec4 e=enc(c,1.);o=vec4(e.rgb*a,a);}', this.U, { ...OVER, side: THREE.DoubleSide, depthWrite: false })); this.mesh.renderOrder = 25; }
  // { x y z s bank flip a soft }
  draw(list) { list.sort((a, b) => a.z - b.z); const n = Math.min(this.max, list.length), { P, S } = this.A; for (let i = 0; i < n; i++) { const b = list[i]; P.setXYZW(i, b.x, b.y, b.z, b.s); S.setXYZW(i, b.bank ? 1 : 0, b.flip ? -1 : 1, b.a ?? 1, b.soft ? 1 : 0); } this.geo.instanceCount = n; P.needsUpdate = S.needsUpdate = true; this.mesh.visible = n > 0; }
}
```

About 14 pieces hang around the bag, held by weak springs (16/5.5), two or three of them close to the lens and out of focus.

## 9. Pressing

Pointer on the front of the bag: a ray against the plane z = .30, in the bag's own measures (`|x| < .43`, `|y| < .66`). Each press adds .10, holding adds 1 in .95 s, letting go takes .75 per second away. The dent follows the finger with a lag of .3 per event and springs back (260/17). The air goes to `3.72 + 1.2 · press`, the needle to `.30 + .62 · press` with a tremble, the isobars are pushed outwards by `.55 · press`. A quick tap adds .22 more, so a few taps are enough. At 1:

```js
function burst() {
  const f = F[cur], y = fit.by, s = fit.bs; torn = { t: 0, x: 0, y, z: .1, vx: rr(-.5, .5), vy: 1.9, rz: 0, vr: rr(-1.4, 1.4) || 1, rx: 0, label: cur, q: new THREE.Quaternion() }; press = 0; held = false; dent.k = 0; play.bang(); hud.floor = 1; busy = clock + .62;
  v.set(0, y + .35 * s, 0).project(cam); lens.U.hit.value.set((v.x + 1) / 2, (v.y + 1) / 2 * 1, 0, still ? 0 : 1); iso = 1;
  const kinds = ['chip', 'chip2', 'chip', 'chip2', ...f.bits.filter((b) => b !== 'salt')]; const n = tall ? 34 : 52; for (let k = 0; k < n; k++) { const a = rr(-1.15, 1.15) + (k % 3 === 0 ? rr(-1.6, 1.6) : 0), sp = rr(2.2, 5.4), b = piece(kinds[R() * kinds.length | 0], rr(-.25, .25) * s, y + rr(.0, .5) * s, rr(-.1, .3), rr(.075, .15)); b.vx = Math.sin(a) * sp; b.vy = Math.cos(a) * sp * .95 + .6; b.vz = rr(-1.6, 3.4); b.g = 7.5; b.life = 2.2; b.sx = rr(-9, 9); b.sy = rr(-9, 9); b.sz = rr(-7, 7); b.fly = true; bits.push(b); }
  if (f.bits[0] === 'salt') for (let k = 0; k < 40; k++) { const b = piece('salt', 0, y + .4 * s, .1, rr(.012, .026)); const a = rr(-2, 2), sp = rr(2, 6); b.vx = Math.sin(a) * sp; b.vy = Math.cos(a) * sp; b.vz = rr(-1, 3); b.g = 7; b.life = 1.8; b.fly = true; bits.push(b); }
  for (const l of word) { const dx = l.x, dy = l.y - y; const d = Math.hypot(dx, dy) + .2; l.vx += dx / d * 7; l.vy += dy / d * 5 + 1.5; l.vr += rr(-9, 9); l.vk -= 3; } for (const b of bits) if (b.home) { const d = Math.hypot(b.x, b.y - y) + .3; b.vx += b.x / d * 5; b.vy += (b.y - y) / d * 4; }
}
```

The torn bag falls and turns for 1.3 s (gravity 5.2), `torn = 1`, `k = 4`, `flap = 1.1`. After .62 s the next flavour comes in: its bag starts at `k = .2` on the blower and fills up. The picture gets one shock wave from the point of the burst (see `hit` in the lens).

## 10. The sets

**`js/set.js`**

```js
// The sets: the wall with its weather map, the blower that keeps a bag in the air, the airport belt, the box that would like to leave.
import * as THREE from 'three';
import { mat, OVER, L, V3 } from './light.js';
const BODY = 'out vec3 vN,vW,vL;out vec2 vU;void main(){vL=position;vU=uv;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', IN = 'in vec3 vN,vW,vL;in vec2 vU;\n';
const GLOSS = 'vec3 gloss(vec3 a,vec3 N,vec3 V,float r){float k=max(dot(N,KEY),0.),F=.045+.6*pow(1.-max(dot(N,V),0.),5.);return a*(mix(uC*.42,uC2*.72,.5+.5*N.y)*.62+vec3(.24)+.72*k)+env(reflect(-V,N),r)*F;}\n';

// the wall: a pool of light, a floor that begins softly, and isobars, because this is about pressure
export class Room { constructor() { this.U = { uA: { value: new THREE.Color() }, uA2: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uB2: { value: new THREE.Color() }, uG: { value: 0 }, uAsp: { value: 1.6 }, uAt: { value: new THREE.Vector2(0, .05) }, uFloor: { value: -.62 }, uIso: { value: 1 }, uPush: { value: 0 }, uOff: { value: 0 } };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.mesh = new THREE.Mesh(g, mat('out vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,.99999,1.);}', `uniform vec3 uA,uA2,uB,uB2;uniform float uG,uAsp,uFloor,uIso,uPush,uOff;uniform vec2 uAt;in vec2 vP;
void main(){if(scanned()){o=enc(vec3(.92,.965,.99)*(1.02-.05*vP.y),1.);return;}vec2 q=vP*vec2(uAsp,1.)-uAt;float r=length(q);vec3 a=mix(uA2,uA,smoothstep(.05,1.25,r)),b=mix(uB2,uB,smoothstep(.05,1.25,r));float R=uG*(uAsp*1.1+1.1),wob=.05*sin(atan(q.y,q.x)*5.+uT*3.)*uG*(1.-uG)*4.,e=smoothstep(R+.02,R-.02,r+wob);vec3 c=mix(a,b,uG>.001?e:0.);c+=.35*c*smoothstep(.10,.0,abs(r+wob-R))*step(.001,uG)*(1.-uG);
  float f=vP.y-uFloor,fl=smoothstep(.05,-.09,f);c=mix(c,c*c*.62+c*.30,fl*.42);c*=1.+.10*smoothstep(-.10,-.55,f);
  vec2 w=q*vec2(1.,1.18)+vec2(0.,uOff);float n=vn(w*1.25+vec2(uT*.045,3.))+.5*vn(w*2.6-vec2(uT*.03,7.));float phi=(length(w)*3.1+n*1.15-uPush*1.6*exp(-r*1.1))*2.1,g=fwidth(phi),l=1.-smoothstep(0.,1.6,abs(fract(phi)-.5)/max(g,.0001));float big=step(.5,fract(floor(phi)*.25+.1));l*=mix(.55,1.,1.-big);c=mix(c,mix(vec3(1.),c*c,.0),l*.42*uIso*smoothstep(.5,.2,g)*(1.-fl)*smoothstep(.25,.8,r));
  c*=1.-.10*smoothstep(1.,2.2,r);o=enc(c,1.);}`, this.U, { depthWrite: false, depthTest: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; } }

export class Blower { constructor() { const G = this.group = new THREE.Group(); this.U = { uDeep: { value: new THREE.Color() }, uSpin: { value: 0 }, uNeed: { value: 0 }, uNow: { value: 0 }, uLamp: { value: [...Array(8)].map(() => new THREE.Color()) } };
  const add = (g, vs, fs, u = this.U, o = {}) => { const m = new THREE.Mesh(g, mat(vs, IN + GLOSS + fs, u, o)); G.add(m); return m; };
  const P = [[0, -.36], [.60, -.36], [.665, -.345], [.70, -.30], [.70, -.05], [.695, .0], [.672, .035], [.63, .05], [.585, .048], [.56, .03], [.552, -.02]].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(P, 96), BODY, `uniform vec3 uDeep;uniform vec3 uLamp[8];uniform float uNow;void main(){vec3 N=normalize(vN),V=normalize(uEye-vW);float a=atan(vL.x,vL.z);float band=smoothstep(.004,-.004,abs(vL.y+.265)-.022);vec3 c=mix(vec3(.90,.89,.86),uDeep,band);vec3 g=gloss(c,N,V,.07);
    float sl=(abs(a)-.36)/.135,sj=floor(sl+.5);int i=a<0.?3-int(sj):4+int(sj);if(abs(vL.y+.155)<.05&&sj>=0.&&sj<4.&&vL.z>0.){vec2 q=vec2((sl-sj)*.135*.70,vL.y+.155);float d=length(q),on=float(i)==uNow?1.:0.;vec3 k=uLamp[i];g=mix(g,g*.55,smoothstep(.040,.034,d));g=mix(g,k*(on>.5?1.5:.55)+vec3(on*.25),smoothstep(.029,.025,d));g+=k*on*.35*exp(-d*d*260.);}
    float ring=smoothstep(.012,.0,abs(length(vL.xz)-.605)-.010)*step(.03,vL.y);g=mix(g,vec3(1.7,1.65,1.5),ring);o=enc(g,1.);}`);
  const disc = new THREE.CircleGeometry(.56, 64); disc.rotateX(-Math.PI / 2); disc.translate(0, .012, 0);
  add(disc, BODY, `uniform float uSpin;uniform vec3 uDeep;void main(){float r=length(vL.xz),a=atan(vL.z,vL.x);vec3 V=normalize(uEye-vW);float bl=.5+.5*sin(a*5.+r*5.+uSpin);vec3 c=mix(vec3(.012),uDeep*.22,smoothstep(.45,.95,bl)*smoothstep(.10,.2,r))+vec3(.02);c+=uC*.05;
    float w=fwidth(r)*1.2;float rings=smoothstep(.0095+w,.0095-w,abs(fract(r*15.)-.5)/15.);float spokes=smoothstep(.010,.004,abs(fract(a*8./6.2832+.5)-.5)*6.2832/8.*r)*step(.12,r);float hub=smoothstep(.128,.122,r);float m=max(max(rings,spokes),hub);vec3 N=normalize(vec3(vL.x*.6,1.,vL.z*.6+.25*sin(r*94.)*rings));vec3 g=gloss(vec3(.88,.87,.84),N,V,.08);c=mix(c*(.7+.3*uC2),g,m);if(r<.108){float d=abs(r-.082);c=mix(c,uDeep,smoothstep(.006,.003,d));}o=enc(c,1.);}`);
  // the gauge: pressure in the bag
  const dial = new THREE.CylinderGeometry(.158, .168, .07, 48, 1); dial.rotateX(Math.PI / 2); const D = add(dial, BODY, `uniform float uNeed;uniform vec3 uDeep;void main(){vec3 N=normalize(vN),V=normalize(uEye-vW);if(vL.z<.0349){o=enc(gloss(vec3(.80,.81,.83)*.6,N,V,.05)+env(reflect(-V,N),.05)*.5,1.);return;}vec2 p=vL.xy/.158;float r=length(p),a=atan(p.x,p.y);vec3 c=vec3(.97,.96,.92);float t=(a+2.2)/4.4;float w=fwidth(r)*1.;float red=step(.78,t)*step(t,1.);c=mix(c,vec3(.93,.12,.06),red*smoothstep(.62-w,.62+w,r)*smoothstep(.84+w,.84-w,r));float tk=smoothstep(.030,.014,abs(fract(t*20.+.5)-.5)/20.*4.4*r)*step(0.,t+.01)*step(t,1.01);c=mix(c,vec3(.06),tk*smoothstep(.66,.68,r)*smoothstep(.84,.82,r));float mj=smoothstep(.034,.018,abs(fract(t*5.+.5)-.5)/5.*4.4*r)*step(-.01,t)*step(t,1.01);c=mix(c,vec3(.05),mj*smoothstep(.54,.56,r)*smoothstep(.84,.82,r));
    float an=-2.2+4.4*uNeed;vec2 u=vec2(sin(an),cos(an));float al=dot(p,u),ac=abs(p.x*u.y-p.y*u.x);float nd=smoothstep(.030+w,.030-w,ac*(1.+al*.6))*step(-.20,al)*step(al,.72);c=mix(c,vec3(.90,.10,.05),nd);c=mix(c,vec3(.10),smoothstep(.11+w,.11-w,r));c*=mix(.72,1.,smoothstep(1.,.80,r));c=mix(c,vec3(.55),smoothstep(.91-w,.91+w,r));vec3 R=reflect(-V,normalize(vec3(p*.25,1.)));c=c*.92+env(R,.05)*.10;o=enc(c,1.);}`); D.position.set(0, -.155, .70); this.dial = D;
  // streamers that show the wind
  const g = new THREE.InstancedBufferGeometry(), pos = [], idx = [], N = 34; for (let i = 0; i <= N; i++) pos.push(-1, i / N, 0, 1, i / N, 0); for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const K = 13, s = new Float32Array(K * 4); for (let i = 0; i < K; i++) { const a = i / K * Math.PI * 2 + .3; s.set([a, .50 + .05 * Math.sin(i * 5), .62 + .36 * ((i * .618) % 1), i], i * 4); } g.setAttribute('iS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = K; this.W = { value: 1 };
  this.rib = new THREE.Mesh(g, mat(`uniform float uWind;in vec4 iS;out vec3 vN,vW,vL;out vec2 vU;flat out float vI;vec3 C(float t){float a=iS.x,w=uWind,l=iS.z*mix(.45,1.,w);float r=iS.y+.10*t*(1.-w)+.16*t*t*w;vec3 p=vec3(cos(a)*r,l*t*mix(.1,1.,w)-.35*t*t*(1.-w),sin(a)*r);float k=t*w;p.x+=k*(.10*sin(t*7.-uT*9.+iS.w*2.)+.05*sin(t*13.-uT*15.+iS.w));p.z+=k*(.10*cos(t*6.-uT*8.+iS.w*3.));p.y+=k*.02*sin(t*9.-uT*12.+iS.w);return p;}
void main(){float t=position.y;vec3 p=C(t),d=normalize(C(t+.02)-C(t-.02)+1e-5);float tw=iS.x+1.57+1.3*sin(t*4.-uT*5.+iS.w)*uWind;vec3 s=normalize(cross(d,vec3(cos(tw),.2,sin(tw))));vec3 q=p+s*position.x*.017;vN=normalize(cross(d,s));vec4 w=modelMatrix*vec4(q,1.);vW=w.xyz;vL=q;vU=vec2(position.x,t);vI=iS.w;gl_Position=projectionMatrix*viewMatrix*w;}`, IN + GLOSS + 'uniform vec3 uDeep;flat in float vI;void main(){vec3 N=normalize(vN),V=normalize(uEye-vW);if(dot(N,V)<0.)N=-N;vec3 a=mod(vI,3.)<.5?uDeep:mod(vI,3.)<1.5?vec3(.95):mix(uDeep,uC2,.5);o=enc(gloss(a,N,V,.10)+env(reflect(-V,N),.08)*.25,1.);}', { ...this.U, uWind: this.W }, { side: THREE.DoubleSide })); G.add(this.rib); } }

// a soft patch of shade on a floor
export const shade = () => { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat('uniform float uK;out vec2 vC;void main(){vC=uv*2.-1.;vec4 w=modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;}', 'uniform float uK;in vec2 vC;void main(){float a=exp(-dot(vC,vC)*3.2)*smoothstep(1.,.7,length(vC))*uK;vec3 c=uC*uC*.22;o=vec4(sqrt(clamp(c*.4,0.,1.))*a,a);}', { uK: { value: .7 } }, { ...OVER, depthWrite: false })); m.renderOrder = 3; return m; };

// the belt of the airport: ribbed rubber, two steel sides, rollers under it
export class Belt { constructor() { const G = this.group = new THREE.Group(); this.U = { uRun: { value: 0 } }; const add = (g, fs) => { const m = new THREE.Mesh(g, mat(BODY, IN + GLOSS + `uniform float uRun;vec3 rx(float t){return vec3(.90,.95,.98)*exp(-t*vec3(1.9,.8,.28));}\n` + fs, this.U)); G.add(m); return m; };
  const top = new THREE.PlaneGeometry(30, 1.5); top.rotateX(-Math.PI / 2); add(top, 'void main(){float r=fract((vL.x-uRun)*5.);float s=smoothstep(.0,.12,r)*smoothstep(1.,.88,r);if(scanned()){o=enc(rx(.42+.35*(1.-s)),1.);return;}vec3 V=normalize(uEye-vW),N=normalize(vec3((1.-s)*(r<.5?-.7:.7),1.,0.));vec3 c=gloss(vec3(.055,.058,.066)*(.55+.45*s),N,V,.30);float seam=smoothstep(.03,.0,abs(mod(vL.x-uRun,9.)-4.5)-.015);c+=seam*.05;o=enc(c,1.);}');
  const side = new THREE.BoxGeometry(30, .16, .10); side.translate(0, -.02, .80); add(side, 'void main(){if(scanned()){o=enc(rx(1.5),1.);return;}vec3 N=normalize(vN),V=normalize(uEye-vW);vec3 c=gloss(vec3(.60,.62,.65),N,V,.12)+env(reflect(-V,N),.12)*.35;float sc=length(vec2(mod(vL.x,1.2)-.6,vL.y+.02));c*=1.-.5*smoothstep(.022,.018,sc);o=enc(c,1.);}');
  const low = new THREE.BoxGeometry(30, .52, .04); low.translate(0, -.36, .74); add(low, 'void main(){float r=length(vec2(mod(vL.x,.46)-.23,(vL.y+.24)));if(scanned()){o=enc(rx(.5+1.0*smoothstep(.12,.10,r)),1.);return;}vec3 V=normalize(uEye-vW);vec2 q=vec2(mod(vL.x,.46)-.23,vL.y+.24);float in_=smoothstep(.115,.108,r);vec3 N=normalize(vec3(q*7.,1.));vec3 c=mix(gloss(vec3(.17,.18,.20),vec3(0.,0.,1.),V,.3),gloss(vec3(.62,.64,.67),N,V,.10)+env(reflect(-V,N),.1)*.3,in_);c*=.55+.45*smoothstep(-.62,-.2,vL.y);o=enc(c,1.);}'); } }

// cardboard, tape, two arrows that do not agree
export class Box { constructor() { const G = this.group = new THREE.Group(), cv = this.cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.U = { tP: { value: this.tex } };
  const fs = 'uniform sampler2D tP;void main(){vec3 N=normalize(vN),V=normalize(uEye-vW);vec3 A=abs(vN);bool side=A.y<.5;float corr=side?sin(vL.x*180.+vL.z*180.):0.;vec3 k=vec3(.66,.42,.235);k*=.90+.16*vn(vL.xy*vec2(9.,60.)+vL.z*40.)+.05*corr;float ink=0.;if(vN.z>.5||vN.z<-.5){ink=1.-texture(tP,vU).r;}float tape=0.;if(vN.z>.5)tape=smoothstep(.095,.090,abs(vL.x))*smoothstep(.10,.12,vL.y);if(A.y>.5)tape=smoothstep(.095,.090,abs(vL.x));k=mix(k,vec3(.05,.035,.03),ink*.88);k=mix(k,vec3(.80,.62,.36),tape*.75);if(A.y>.5){float s=abs(vL.x);k*=1.-.5*smoothstep(.006,.0,s);}vec3 c=gloss(k,N,V,.45);c+=tape*env(reflect(-V,N),.12)*.10;float e=min(.5*1.5-abs(vL.x),.5-abs(vL.y));c*=.72+.28*smoothstep(-.52,.25,vL.y);o=enc(c,1.);}';
  G.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 1.1), mat(BODY, IN + GLOSS + fs, this.U)));
  // strings from the handle to the bags
  const g = this.geo = new THREE.InstancedBufferGeometry(), pos = [], idx = [], N = 16; for (let i = 0; i <= N; i++) pos.push(-1, i / N, 0, 1, i / N, 0); for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); this.a = new THREE.InstancedBufferAttribute(new Float32Array(24 * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(24 * 4), 4); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.instanceCount = 0; this.uW = { value: .005 };
  this.str = new THREE.Mesh(g, mat('uniform float uW;in vec4 iA,iB;out float vX;void main(){float t=position.y;vec3 c=(iA.xyz+iB.xyz)*.5+vec3(0.,-iA.w,0.)+vec3(.05*sin(uT*1.3+iB.w),0.,.05*cos(uT*1.1+iB.w));vec3 p=mix(mix(iA.xyz,c,t),mix(c,iB.xyz,t),t),q=mix(iB.xyz-c,c-iA.xyz,1.-t);vec3 s=normalize(cross(q,uEye-p));vX=position.x;gl_Position=projectionMatrix*viewMatrix*vec4(p+s*position.x*uW,1.);}', 'in float vX;void main(){o=enc(mix(vec3(.95),uC,.25)*(1.-.45*vX*vX),1.);}', { uW: this.uW }, { side: THREE.DoubleSide })); }
  print(c) { const g = this.cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 640); g.fillStyle = '#000'; g.strokeStyle = '#000'; c(g); this.tex.needsUpdate = true; } }

// a bank of cloud crossing in front of the lens: behind it, the set is changed
export class Curtain { constructor(tex) { this.U = { tB: { value: tex }, uY: { value: 0 }, uAsp: { value: 1.6 } }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.mesh = new THREE.Mesh(g, mat('out vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,-.9999,1.);}', `uniform sampler2D tB;uniform float uY,uAsp;in vec2 vP;
float fb(vec2 p){return (vn(p)+.5*vn(p*2.1+3.)+.25*vn(p*4.3+7.)+.125*vn(p*8.7))/1.875;}
void main(){vec2 q=vec2(vP.x*uAsp,vP.y-uY);float v=abs(q.y)/1.55;if(v>1.42)discard;float l=mix(texture(tB,q/vec2(5.2,1.59)+vec2(.5,.62)).r,texture(tB,q*vec2(-1.,1.)/vec2(8.1,2.48)+vec2(.18,.30)).r,.42),e=(fb(q*1.35+vec2(0.,uY*.15))-.5)*.62+(l-.8)*.5;float k=smoothstep(1.20,1.06,v-e);if(k<.004)discard;float rim=smoothstep(.80,1.12,v-e);vec3 c=mix(uC*.66+.14,vec3(1.13),clamp(smoothstep(.42,.97,l)+rim*.4,0.,1.));vec4 z=enc(c,1.);o=vec4(z.rgb*k,k);}`, this.U, { ...OVER, depthTest: false, depthWrite: false })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 60; }
  show(y, asp) { this.U.uY.value = y; this.U.uAsp.value = asp; } }
// the wave the sentence rides on; the same one can cover the page from below
export class Wave { constructor() { this.U = { uL: { value: 0 }, uH: { value: new THREE.Vector2(1, 1) }, uK: { value: new THREE.Color() }, uK2: { value: new THREE.Color() }, uTm: { value: 0 } }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.mesh = new THREE.Mesh(g, mat('out vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,.9999,1.);}', `uniform float uL,uTm;uniform vec2 uH;uniform vec3 uK,uK2;in vec2 vP;
void main(){vec2 p=vP*uH;float w=.17*sin(p.x*1.15+uTm*.75)+.07*sin(p.x*2.7-uTm*1.15)+.10*sin(p.x*.5+1.),d=uL+w-p.y,f=fwidth(p.y);float a=smoothstep(-f,f,d);if(a<.004)discard;vec3 c=mix(uK2,uK,smoothstep(0.,1.1,d));float k=abs(fract(d*2.6-.12)-.5)/max(fwidth(d*2.6),.0001);c=mix(c,vec3(1.),(1.-smoothstep(.2,1.7,k))*.34*smoothstep(.1,.3,d));vec4 q=enc(c,1.);o=vec4(q.rgb*a,a);}`, this.U, { ...OVER, depthTest: false, depthWrite: false })); this.mesh.frustumCulled = false; this.mesh.visible = false; }
  set(level, hh, half, c, c2, front, t) { const U = this.U; U.uL.value = level; U.uH.value.set(half, hh); U.uK.value.copy(c); U.uK2.value.copy(c2); U.uTm.value = t; this.mesh.renderOrder = front ? 50 : -5; this.mesh.visible = true; } }
```

The carousel: `pos` springs to the chosen number (62/12.5). A bag at distance p from the middle stands at `x = ± side · |p|^.82`, turned by −.28 p, .35 further back, and its focus goes: `blur = S((|p| − .10) / .62)`. The page changes colour as a circle that grows from the bag in .85 s (`uG`).

## 11. The scroll

`s` is the scroll in screens, smoothed (`s += (target − s)(1 − e^(−8 dt))`). The set is changed at 1.12, 3.30, 5.74, 8.50 and 9.94, always while something covers the whole picture:

- at 1.12, 3.30 and 9.94 a bank of clouds goes by (`curtain.show(−u · 2.75)`, `u = (s − cut) / h`, h = .40, .36, .34);
- at 5.74 the blue wave rises from below (from 5.28) and becomes the sky of the next set;
- at 8.50 the yellow wave has already filled the picture and becomes the wall.

| s | set | what moves |
|---|---|---|
| 0 – .57 | blower | From .66 the camera and the bag rise together: 7 · S((s − .66)/.62)² |
| 1.12 – 3.30 | clouds | "ZERO" and "CRISPS" in white balloons, the clear bag in front, three layers of cloud drifting. |
| 3.30 – 5.74 | belt | Eight bags 1.26 apart on an endless belt that runs by itself (.20 per second) and with the scroll (2.1 per screen). |
| 5.74 – 8.50 | wind | The sentence goes from right to left between 5.72 and 8.07. It stands on `y(x) = .17 sin(1.15 x + .75 t) + .07 sin(2.7 x − 1.15 t) + .10 sin(.5 x + 1)` and leans with its slope. Sixteen pieces of food and three empty bags blow past. |
| 8.50 – 9.94 | box | See below. |
| 9.94 – 10.50 | end | Eight balloons, sizes 1, .90, .76, .62, .50, .40, .31, .24, on a pink sky. The air leaves them from the last to the first in 12 s, and they sag. |

**The window of the scanner** is a rectangle in pixels (`uWin`) that every material knows (`scanned()`): inside it the bag, the belt and the wall are drawn as X-rays, outside as they are. It follows the pointer (120/19), or drifts by itself; on a phone it is dragged. Under it an HTML frame with four corners and the word "X-ray". Above each bag its figure, orange when it is in the window. When the cheese is in the middle of the window for the first time: a whistle blows, and the sentence appears.

**The box.** Height above the floor 0, .20 or .92 for 6, 12, 24 bags (26/4.6), twelve make it hop. The bags hang over it on a golden-angle spiral, each on its string (a line that is always 1.5 pixels wide, see `Box`), and swing. Order: the speed grows by `1.2 + 9 t`, the camera stays, the button says "Gone. Look up."; after 2.6 s a new box comes up from below. Before the end the camera follows upwards.

**Stickers and snapshots** are HTML cards carried by the wind: they come in from the right one after the other from s = 5.86 on, sway, leave to the left from 7.05 on. The stickers are holographic: a slanted rainbow that slides with the pointer. Each can be taken and moved.

## 12. The lens

**`js/lens.js`**

```js
// The camera: what is out of focus is filmed apart, small, and blurred; the bright lines of the foil glow a little; a bang shakes the glass.
import * as THREE from 'three';
const pass = (fs, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: 'out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;in vec2 u;out vec4 o;\n' + fs, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
export class Lens {
  constructor(r) {
    this.r = r; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, ...o }), v = (value) => ({ value }), P = () => new THREE.Vector2(); this.main = rt({ depthBuffer: true, samples: 4 }); this.soft = rt({ depthBuffer: true }); this.s2 = rt(); this.a = rt(); this.b = rt();
    this.hi = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=texture(t,u+d*px).rgb;c+=s*s*2.5;}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(sqrt(c*smoothstep(1.15,2.2,l)*.4),1.);}', { t: v(null), px: v(P()) });
    this.bl = pass('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)/11.);vec3 s=texture(t,u+d*float(i)).rgb;c+=s*s*g;w+=g;}o=vec4(sqrt(c/w),1.);}', { t: v(null), d: v(P()) });
    this.bs = pass('uniform sampler2D t;uniform vec2 d;void main(){vec4 c=vec4(0.);float w=0.;for(int i=-7;i<=7;i++){float g=exp(-float(i*i)/20.);c+=texture(t,u+d*float(i))*g;w+=g;}o=c/w;}', { t: v(null), d: v(P()) });
    this.U = { t: v(this.main.texture), sf: v(this.soft.texture), h: v(this.a.texture), res: v(P()), T: v(0), k: v(1), hit: v(new THREE.Vector4(0, 0, 9, 0)), fade: v(0), rush: v(0), son: v(1), sa: v(1) };
    this.out = pass(`uniform sampler2D t,sf,h;uniform vec2 res;uniform vec4 hit;uniform float T,k,fade,rush,son,sa;
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 S(vec2 p){vec3 c=texture(t,clamp(p,.0005,.9995)).rgb;return c*c*2.5;}
void main(){vec2 p=u,a=vec2(res.x/res.y,1.),d=(u-hit.xy)*a;float r=length(d),R=hit.z,w=exp(-pow((r-R)/.09,2.))*hit.w*smoothstep(.02,.20,R);p-=d/max(r,.001)/a*w*.055;vec2 c=(u-.5);float ca=(.0012+.010*rush+.012*hit.w*exp(-R*2.))*dot(c,c)*4.;
  vec3 col;if(rush>.01){col=vec3(0.);for(int i=0;i<5;i++){float s=1.-rush*.05*float(i)/4.;col+=S(.5+(p-.5)*s);}col/=5.;}else{col.g=S(p).g;col.r=S(p+c*ca).r;col.b=S(p-c*ca).b;}
  if(son>.5){vec4 b=texture(sf,p);vec3 bc=b.rgb/max(b.a,.004);col=mix(col,bc*bc*2.5,b.a*sa);}
  vec3 g=texture(h,p).rgb;col+=g*g*2.5*.42;col+=w*.20;
  vec3 x=min(col,vec3(.72)),y=max(col-.72,0.);col=x+.28*(1.-exp(-y/.34));col=pow(col,vec3(1./2.2));
  col+=(hh(floor(u*res/k)+floor(T*24.)*vec2(17.,31.))-.5)*.022;o=vec4(col*fade,1.);}`, this.U);
  }
  size(W, H, d) { const w = Math.round(W * d), h = Math.round(H * d); this.main.setSize(w, h); const q = Math.min(1, 300 / Math.min(W, H)) , sw = Math.max(8, Math.round(W * q)), sh = Math.max(8, Math.round(H * q)); this.soft.setSize(sw, sh); this.s2.setSize(sw, sh); for (const t of [this.a, this.b]) t.setSize(Math.max(8, w >> 3), Math.max(8, h >> 3)); this.U.res.value.set(w, h); this.U.k.value = d; this.w = w; this.h = h; this.d = d; }
  draw(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  finish(T, soft) { const { hi, bl, bs } = this; if (soft) { bs.uniforms.t.value = this.soft.texture; bs.uniforms.d.value.set(1 / this.soft.width, 0); this.draw(bs, this.s2); bs.uniforms.t.value = this.s2.texture; bs.uniforms.d.value.set(0, 1 / this.soft.height); this.draw(bs, this.soft); } this.U.son.value = soft ? 1 : 0; hi.uniforms.t.value = this.main.texture; hi.uniforms.px.value.set(2 / this.w, 2 / this.h); this.draw(hi, this.a); for (let i = 0; i < 1; i++) { bl.uniforms.t.value = this.a.texture; bl.uniforms.d.value.set(1.2 / this.a.width, 0); this.draw(bl, this.b); bl.uniforms.t.value = this.b.texture; bl.uniforms.d.value.set(0, 1.2 / this.a.height); this.draw(bl, this.a); } this.U.T.value = T; this.draw(this.out, null); }
}
```

What is out of focus is drawn apart into a small picture and blurred there, then laid over the sharp one, so a bag at the edge of the carousel really is out of focus. `sa` fades that layer while a cloud passes.

## 13. Words

**`js/copy.js`**

```js
// Every word, in English and French. The bags are printed from here too.
export const COPY = {
  en: {
    title: 'Pfff: crisps, mostly air', desc: 'Eight flavours, and the exact amount of air printed on the bag.', other: 'FR', otherName: 'Version française', sound: ['Turn the sound on', 'Turn the sound off'], pct: '%',
    nav: ['Flavours', 'Nothing', 'Scanner', 'Wind', 'Order'], cart: 'Basket', prev: 'Previous flavour', next: 'Next flavour', bag: 'Press the bag until it bursts', press: ['Press. Hard.', 'Harder.', 'Go on…'],
    names: ['Salt', 'Vinegar', 'Chilli', 'Cheese', 'Truffle', 'Onion', 'Thyme', 'Nothing'], words: ['SALT', 'VINEGAR', 'CHILLI', 'CHEESE', 'TRUFFLE', 'ONION', 'THYME', 'NOTHING'],
    pack: { kind: 'potato crisps', kindZero: 'no crisps at all', air: 'air', chips: 'crisps', facts: [['Energy', 'a little'], ['Fat', 'yes'], ['Salt', 'obviously'], ['Air', '#'], ['Regrets', 'none']], how: ['Press.', 'Pfff.', 'Eat quickly.'] },
    hud: ['air', 'crisps', 'on the floor'], head: 'Crisps. Mostly air.', add: 'Add 12 bags', price: '€24', added: 'Added. It weighs nothing.',
    lines: ['Grey salt, one potato, plenty of air. In reverse order.', 'It stings your nose before your tongue. The air comes out first.', 'As hot as a slammed door. Open away from the curtains.', 'Eighteen months in the cellar, nine seconds in your hand.', 'There is truffle in it. Not a lot: it says so on the bag.', 'If you are crying, the bag is already empty.', 'Thyme, a lemon, some air from the hills. The rest is crisps.', 'No crisps. Just air, but nicely wrapped.'],
    zero: { big: ['ZERO', 'CRISPS'], h: 'We forgot the crisps.', p: 'One Tuesday the machine sealed a whole pallet without putting anything in. We opened one. We kept the idea.', fact: ['0 g', 'of everything'] },
    scan: { h: ['Nothing', 'to declare.'], p: ['Move the window along the belt. On every bag, the printed line sits exactly where the crisps stop.', 'Drag the window along the belt. On every bag, the printed line sits exactly where the crisps stop.'], found: 'That is a whistle. It works on air too.', tag: 'X-ray' },
    wind: { path: 'We sell you hot air. It is delicious.', cards: [['78 % nitrogen', 'the same as outside'], ['168 °C', 'three minutes, not one more'], ['1 potato', 'per bag. We count.'], ['5 months closed', 'five minutes open']], photos: ['Quality control', 'The staff', 'Full load, 11 kg', 'Fresh air'] },
    order: { h: ['Get some', 'air.'], p: 'Assorted flavours, posted flat out. The box weighs less than its label.', packs: [['6', '€13'], ['12', '€24'], ['24', '€44']], unit: 'bags', notes: ['Six bags. The box stays put.', 'Twelve bags. It starts to hesitate.', 'Twenty-four bags. It delivers itself.'], buy: 'Order', done: 'Gone. Look up.', post: 'Postage: free. It weighs nothing.' },
    end: { p: 'Close the bag properly.', again: 'Blow it up again', note: 'Pfff is a made-up brand. The air is real.' },
  },
  fr: {
    title: 'Pfff : des chips, surtout de l’air', desc: 'Huit goûts, et la quantité exacte d’air imprimée sur le sachet.', other: 'EN', otherName: 'English version', sound: ['Mettre le son', 'Couper le son'], pct: ' %',
    nav: ['Goûts', 'Rien', 'Scanner', 'Vent', 'Commander'], cart: 'Panier', prev: 'Goût précédent', next: 'Goût suivant', bag: 'Appuyer sur le sachet jusqu’à ce qu’il éclate', press: ['Appuyez. Fort.', 'Plus fort.', 'Encore…'],
    names: ['Sel', 'Vinaigre', 'Piment', 'Fromage', 'Truffe', 'Oignon', 'Thym', 'Rien'], words: ['SEL', 'VINAIGRE', 'PIMENT', 'FROMAGE', 'TRUFFE', 'OIGNON', 'THYM', 'RIEN'],
    pack: { kind: 'chips de pomme de terre', kindZero: 'aucune chips', air: 'd’air', chips: 'de chips', facts: [['Énergie', 'un peu'], ['Matières grasses', 'oui'], ['Sel', 'évidemment'], ['Air', '#'], ['Regrets', 'aucun']], how: ['Appuyer.', 'Pfff.', 'Manger vite.'] },
    hud: ['d’air', 'de chips', 'par terre'], head: 'Des chips. Surtout de l’air.', add: 'Ajouter 12 sachets', price: '24 €', added: 'Ajouté. Ça ne pèse rien.',
    lines: ['Du sel gris, une pomme de terre, beaucoup d’air. Dans l’ordre inverse.', 'Ça pique le nez avant la langue. C’est l’air qui sort en premier.', 'Fort comme une porte qui claque. Ouvrez loin des rideaux.', 'Dix-huit mois de cave, neuf secondes dans votre main.', 'Il y a de la truffe dedans. Pas beaucoup : c’est écrit dessus.', 'Si vous pleurez, c’est que le sachet est déjà vide.', 'Du thym, un citron, l’air des collines. Le reste, ce sont des chips.', 'Zéro chips. Que de l’air, mais bien emballé.'],
    zero: { big: ['ZÉRO', 'CHIPS'], h: 'On a oublié les chips.', p: 'Un mardi, la machine a fermé toute une palette sans rien mettre dedans. On en a ouvert un. On a gardé l’idée.', fact: ['0 g', 'de tout'] },
    scan: { h: ['Rien', 'à déclarer.'], p: ['Déplacez la fenêtre au-dessus du tapis. Sur chaque sachet, la ligne imprimée est exactement là où les chips s’arrêtent.', 'Faites glisser la fenêtre au-dessus du tapis. Sur chaque sachet, la ligne imprimée est exactement là où les chips s’arrêtent.'], found: 'C’est un sifflet. Il marche aussi à l’air.', tag: 'Rayons X' },
    wind: { path: 'On vous vend du vent. Il est très bon.', cards: [['78 % d’azote', 'comme dehors'], ['168 °C', 'trois minutes, pas une de plus'], ['1 pomme de terre', 'par sachet. On compte.'], ['5 mois fermé', 'cinq minutes ouvert']], photos: ['Contrôle qualité', 'L’équipe', '11 kg en tout', 'Le grand air'] },
    order: { h: ['Prenez', 'de l’air.'], p: 'Goûts assortis, expédiés sans tarder. Le carton pèse moins que son étiquette.', packs: [['6', '13 €'], ['12', '24 €'], ['24', '44 €']], unit: 'sachets', notes: ['Six sachets. Le carton reste là.', 'Douze sachets. Il commence à hésiter.', 'Vingt-quatre sachets. Il se livre tout seul.'], buy: 'Commander', done: 'Parti. Levez la tête.', post: 'Port offert. Ça ne pèse rien.' },
    end: { p: 'Refermez bien le sachet.', again: 'Regonfler', note: 'Pfff est une marque inventée. L’air est vrai.' },
  },
};
```

Headlines are blown up one letter at a time, standing on their base line (.85 s each, the next one 26 ms later): weight 200 to 800, from `scale(.5, .2)` over `scale(1.13, 1.17)` to 1.

## 14. Layout and colour

The page takes the colours of the flavour: `text` for the words, `bag` for the button and the current link, `ink` on the button; from set to set they glide in .5 s. The button is a foil pouch: round ends, light above, shade below, it is squeezed under the pointer. Header: the brand (one P and six f that get smaller), five links, basket, language, sound.

First screen: counters under the header left and right with a row of ticks like a measuring jug; headline and one sentence at the bottom left; the button at the bottom right; the blower between them. Real buttons lie over the arrows, the lamps and the bag.

**Measure the words first and give the scene the room they leave.** Upright phone: counters, name of the flavour (one row under six letters, two rows otherwise), bag, blower, then the words and the button. If the words at the bottom left end closer than .40 × H + 6 px to the middle of the window, the balloon arrows go up beside the streamers (.48 of a bag higher, at .84 instead of 1.0 from the middle), so that they never touch the text or the button. On phones the browser bars come and go: lay the scenes out in 100 svh, draw the canvas in 100 lvh, ignore resizes that change neither. When the size does change (a phone turned, a window made larger), stay at the same place of the story: remember the position in screens, measure again, then scroll to position × new height at once, and treat a scroll event that arrives before the new height was measured as such a change. Keep the bottom right corner (200 × 46 px) free.

## 15. Sound

Off until asked for, all synthesised, everything is air: a fan (noise in a band around 380 Hz that rises with the pressure and the speed of the scroll), crackling foil (high-passed grains), squeaks while you press, one honest bang (a low thump from 150 to 42 Hz, noise from 900 to 180 Hz, foil, nine crumbs; it peaks at .7 at most, everything else stays under .35: loud next to the rest, never a fright in headphones), "pfff" (noise falling from 5200 to 1300 Hz) when a balloon lets go, a beep when a bag enters the scanner, a whistle.

## 16. Access

The bag is a button ("Press the bag until it bursts": three presses with the Enter key), so are the arrows and the lamps, each with the name of its flavour. The packs are a radio group with arrow keys. The line under the headline and the note under the packs are live regions. English and French, picked from the browser, with a switch: the bags are printed again and the balloons blown up again in the other language. With reduced motion: no swaying, no shock wave, balloons are full at once, links jump.

## 17. Before the first picture

Draw every material once (bag, clear bag, balloon, crisp, salt, cloud, both render targets) behind the loading screen, wait until the graphics card has finished (`fenceSync`, then ask `clientWaitSync` every 25 ms; otherwise the first visit freezes for half a second), then show the page. If frames get late, `pace.js` lowers the resolution by steps of 18 %, never below half, and goes back up if it made no difference:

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

## 18. Check before you say it is done

- Burst all seven bags one after the other: crisps of the right kind, counters, colours, name, needle and lamps always agree.
- Press five times quickly, hold, slide off the bag, let go: it always comes back to the same shape.
- Go right ten times quickly, then left: the carousel never shows an empty place.
- Move the window over the belt: the crisps stop at the printed line on every bag. The clear bag has none.
- Scroll slowly through each cut, down and up: the set is never seen changing.
- 24 bags, order, scroll away and back: a box with 24 bags is waiting.
- 390 × 664 (an iPhone with its bars), 375 × 553, 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900 and 2560 × 1080, English and French (VINAIGRE is the longest name).
