Build **Moquette**, the ticket shop of a night race. "Moquette" is French for fitted carpet, and that is the secret of the page: **you think you are looking at a city from a satellite, at night, with a lit racing circuit in it. You come down, and the city is a living-room carpet: the roads are masking tape, the street lamps are fairy lights, the stands are books, the public is a box of pawns, the setting sun is a lamp with a cat in front of it. The race starts when the parents are asleep. Everything is one single camera movement, from the ceiling (2.60 m) to the eye of a pawn (8 cm).**

What the visitor sees and does:

1. **The sky.** Black screen, the circuit switches on, then the city. A red felt pen writes "moquette" across the picture, in the order of a real hand, and crosses the two t's last. A yellow tape measure on the left edge says how high you are. Click, scroll, swipe or press the arrow key to go down.
2. **The circuit.** Five stands along the straight. The pen circles them one after the other; a strip of tape from a label maker names each. Hover one: its bulbs light up, its circle gets thicker, its price in marbles and one line about it appear.
3. **The flight.** Click a stand: the camera dives, turns into the direction of the race, flies low along the track and stops in front of the stand: an encyclopaedia of sleep in five volumes (from "Bâiller" to "Zzz"), a shoebox full of matchboxes, video cassettes with handwritten labels, a wall of sugar lumps, or a cushion.
4. **The seat.** Red rings on the free places. Hover one and a red pawn drops into it: that is you. Click, and the camera makes a half turn and backs into the seat.
5. **The view.** The race from the height of a pawn, over the heads of the row in front: the sunset lamp and the cat, a fan with fairy lights and clothes pegs as a big wheel, broccoli trees, torches as searchlights, cars that drag their light behind them. The pawns hop when a car passes and lean after it. The mouse turns your head.
6. **The ticket.** A page from a French exercise book, written in school handwriting exactly on its lines, with the circuit drawn in biro and a cross where you sit. More pawns, more marbles: they really drop into the stub and knock against each other. "Confirm": the stub is torn off behind the red margin, the marbles roll away, and the teacher's red pen writes "Vu".
7. **Do not honk.** There is a horn. If you press it, all the lights go out, the light in the hall goes on behind a glass door, the panes fall across the whole carpet, somebody in a dressing gown comes with a slipper in one hand, every pawn falls back and pretends to sleep, two eyes glow where the cat was, and for five seconds you see the toys as they are, in moonlight. Then the race goes on. The label on the horn changes each time.

It must run at a steady 60 fps on a laptop: at most 30 draw calls and 530,000 triangles. Never fake motion with a low frame rate, an image sequence or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no physics engine, no model files, no environment map.

Files: `index.html`, `css/style.css`, `js/main.js` (states, frame, hands), `js/pose.js` (the camera), `js/world.js` (data and light), `js/floor.js` (carpet and tape), `js/track.js`, `js/lamps.js`, `js/stands.js`, `js/boxes.js` (everything that is a box), `js/pawns.js`, `js/cars.js`, `js/trees.js`, `js/room.js`, `js/pen.js`, `js/lens.js`, `js/print.js` (what is printed on things), `js/tape.js` (label tape, tape measure, rings), `js/paper.js` (ticket), `js/marbles.js`, `js/copy.js`, `js/sound.js`, `js/pace.js`.

One canvas, `position: fixed`, full screen; the words are ordinary HTML above it, four sections in the same place, one at a time. The page does not scroll. Everything advances from one `tick(dt)`, `dt` capped at 50 ms. One unit is one centimetre: x to the right, z towards you, y up. The carpet is at y = 0, the wall with the sunset and the door at z = 250, the window at z = −330.

The place in the story is one number, `X`: 0 the sky, 1 the circuit, 2 the stand, 3 the seat; `to` is where it is going. The three legs take 4.4, 4.6 and 3.3 seconds, 1.45 times faster on the way back, and can be turned round in mid-flight.

Names used by the excerpts of `main.js`: `$` and `$$` are `querySelector` and `querySelectorAll` as an array, `root` the html element, `body` the body, `C()` the words in the language chosen, `still` reduced motion, `tall` an upright window, `k` the stand, `chair` the seat (a number in `pawns.free[k]`), `hover` and `peek` the stand and the seat under the pointer, `qty` the number of pawns, `done` whether the ticket is torn, `hk` seconds since the horn (−1: silence), `ink` seconds since the page opened, `li` how much light the lamps give, `race` the clock of the race, `pull` how far a finger has turned the head, `blind` a switch for tests (no drawing), `ORB` how far the camera gives way to the pointer in each state (centimetres sideways and up, radians left and up). `S(a, b, x)` is smoothstep, `near(r, dt)` is `1 - exp(-dt * r)`.

```js
const LEG = [4.4, 4.6, 3.3], ptr = { x: 0, y: 0, sx: 0, sy: 0, on: false, px: 0, py: 0 }, ORB = [[10, 8, 0, 0], [10, 6, 0, 0], [3.4, 1.5, 0, 0], [0, 0, .40, .10]];
let r, d, ST, scene, cam, lens, lamps, own, W, pawns, cars, rm, pen, path, bag = null, meter, vw = 1, vh = 1, lh = 1, tall = false, fine = 1, clock = 0, race = 8, go = 1, X = 0, to = 0, vX = 0, k = 2, chair = 2, hover = -1, peek = -1, qty = 1, done = 0, doneT = 0, hk = -1, honks = 0, ink = 0, open = false, li = 1, loops = [], bulbs = [], pull = { x: 0 }, fall = 1, at = -1, box = [], blind = false;
```

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/moquette/` (link to the files or download them into the same paths). 1.0 MB in all.

| File | What it is |
|---|---|
| `assets/salon.bin` | A length (uint32), a JSON header, then numbers. The header: `lap` (length of the circuit), `bounds` of the baked light, `stands` (name, foot, direction it looks in, direction of the race, width), `roads` (first point, number of points, width, main road or not), `bar` (the wall of erasers), `pen` (points of the three strokes of the name), and `idx`, where each list begins. `load()` in `world.js` reads it. |
| `assets/light.webp` | The light on the carpet, seen from above, square root of the value: red the lamps, green the strips along the track, blue the moon, all with the shadows of everything that stands there. |
| `assets/sun.webp` | Red: where the sunset lamp reaches the carpet. |
| `fonts/cahier.woff2` | "Moquette Cahier", French school handwriting, 100 – 400: ticket, labels of the cassettes, shoebox. |
| `fonts/etiquette.woff2` | "Moquette Etiquette", round letters for the label tape. |
| `fonts/texte.woff2` | "Moquette Texte", variable, 300 – 900: everything else. |

## 3. World and light

The lamps are never computed live: their light is a picture on the floor, and every object asks for it at its own foot (`around()` in `boxes.js`). That is what makes 13,000 lights possible. Four strengths (`uI`: lamps, track, moon, sunset) let them go out one by one. `hallAt()` is the only live light: the bulb in the hall, through the panes of the door, past whoever stands there.

**`js/world.js`**

```js
// The living room, unit 1 cm: x to the right, z towards you, y up. What the files hold, and the light that every material asks for.
import * as THREE from 'three';
const here = (f) => new URL('../assets/' + f, import.meta.url);
export const U = { // shared by every material
  tL: { value: null }, tS: { value: null }, tTrack: { value: null }, uB: { value: new THREE.Vector4() },
  uI: { value: new THREE.Vector4(1, 1, 1, 0) }, uLap: { value: 1 }, uT: { value: 0 }, uF: { value: new THREE.Vector2(100, 0) }, uHall: { value: 0 }, uWho: { value: new THREE.Vector4(99, 0, 0, 0) },
};
export const WORLD = /* glsl */`
precision highp float; precision highp int;
uniform sampler2D tL,tS; uniform highp sampler2D tTrack; uniform vec4 uB,uI; uniform float uLap,uT,uHall;uniform vec4 uWho; uniform vec2 uF;
const vec3 GOLD=vec3(1.,.585,.225)*7.5, WHITE=vec3(.90,.95,1.)*3.4, BLUE=vec3(.10,.17,.38)*.30, SUN=vec3(1.,.40,.20)*1.15;
#define PI 3.14159265
float h11(float n){return fract(sin(n*127.1)*43758.5453);} float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
// lamps, circuit, moon, setting sun at a place on the floor. Baked, with the shadows of everything that stands there
vec4 poolAt(vec2 p,float lod){vec2 a=(p-uB.xy)*uB.zw,e=min(a,1.-a);float k=smoothstep(0.,.02,min(e.x,e.y));vec3 v=textureLod(tL,a,lod).rgb;float s=textureLod(tS,a,max(0.,lod-1.)).r;
  v*=v;return vec4(v.x*2.25*k,v.y*1.5*k,mix(1.,v.z,k),mix(1.,s*s,k));}
vec4 pool(vec2 p){vec2 a=(p-uB.xy)*uB.zw,e=min(a,1.-a);float k=smoothstep(0.,.02,min(e.x,e.y));vec3 v=texture(tL,a).rgb;float s=texture(tS,a).r;
  v*=v;return vec4(v.x*2.25*k,v.y*1.5*k,mix(1.,v.z,k),mix(1.,s*s,k));}
vec3 lit(vec4 v){return v.x*GOLD*uI.x+v.y*WHITE*uI.y+v.z*BLUE*uI.z;}
// the glass door to the hall. When the light goes on behind it, its panes fall across the whole carpet, and so does whoever stands there
const vec3 BULB_=vec3(196.,232.,402.);
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
// somebody in a dressing gown, one hand on the hip, a slipper in the other
float who(vec2 p){float w=sin(uT*17.)*uWho.y;vec2 h=p-vec2(0.,166.);float a=atan(h.x,h.y),d=length(h/vec2(9.6,12.))*10.6-10.6-2.6*abs(sin(a*4.+.6))*smoothstep(1.9,.9,abs(a));
  float b=clamp((p.y-44.)/102.,0.,1.),g=max(abs(p.x)-mix(25.,14.,b*b*.3+b*.7),abs(p.y-95.)-51.);d=smin(d,seg(p,vec2(0.,140.),vec2(0.,156.))-4.6,3.);d=min(d,smin(g,seg(p,vec2(-13.,139.),vec2(13.,139.))-7.,6.));
  d=min(d,min(seg(p,vec2(-15.,138.),vec2(-37.,118.))-5.4,seg(p,vec2(-37.,118.),vec2(-17.,99.))-4.6));vec2 e=vec2(34.,150.+w*2.),k=e+vec2(-4.+w*7.,27.);d=min(d,min(seg(p,vec2(15.,138.),e)-5.4,seg(p,e,k)-4.4));d=min(d,seg(p,k+vec2(-4.,3.),k+vec2(17.+w*3.,9.+w*5.))-4.4);
  return min(d,min(seg(p,vec2(-9.,4.),vec2(-8.,50.)),seg(p,vec2(9.,4.),vec2(8.,50.)))-4.8);}
// q: a point of the door, x from its middle, y from the floor. How much light gets through, with edges as soft as s
float pane(vec2 q,float s){vec2 g=vec2(abs(q.x),q.y);float in_=smoothstep(s,-s,g.x-35.)*smoothstep(-s,s,q.y-58.)*smoothstep(s,-s,q.y-196.);float bars=smoothstep(-s,s,abs(q.x)-1.6)*smoothstep(-s,s,abs(mod(q.y-58.,46.)-23.)*-1.+21.4);return in_*mix(1.,bars,1./(1.+s*.05))*(1.-.97*smoothstep(s+.6,-s-.6,who(q-vec2(uWho.x,0.))));}
vec3 hallAt(vec3 P,vec3 N){if(uHall<=0.)return vec3(0.);vec3 l=BULB_-P;float t=(l.z-150.)/l.z;vec2 q=mix(P.xy,BULB_.xy,t)-vec2(112.,0.);float d2=dot(l,l);return vec3(1.,.70,.37)*uHall*(.1+.9*max(dot(N,l)/sqrt(d2),0.))*pane(q,1.+(252.-P.z)*.012)*1.7e6/(d2+2.2e5)*step(P.z,250.5);}
float coc(float d){return clamp((d-uF.x)/max(d,.01)*uF.y,-1.,1.);}
vec4 road(float s){float f=fract(s/uLap)*2048.;int i=int(f);float k=f-float(i);vec2 z=texelFetch(tTrack,ivec2((i+2047)&2047,0),0).xy,a=texelFetch(tTrack,ivec2(i&2047,0),0).xy,b=texelFetch(tTrack,ivec2((i+1)&2047,0),0).xy,c=texelFetch(tTrack,ivec2((i+2)&2047,0),0).xy;return vec4(mix(a,b,k),normalize(mix(b-z,c-a,k)));}
`;
const tex = async (f, mip = true) => { const b = await createImageBitmap(await (await fetch(here(f))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
export async function load() {
  const [buf, tL, tS] = await Promise.all([fetch(here('salon.bin')).then((r) => r.arrayBuffer()), tex('light.webp'), tex('sun.webp')]);
  const n = new DataView(buf).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n;
  const get = (k) => { const [o, c, t] = d.idx[k]; return t.endsWith('i2') ? new Int16Array(buf, base + o, c) : new Uint8Array(buf, base + o, c); }; d.get = get;
  const T = d.T = Float32Array.from(get('track'), (v) => v / 64), N = d.n, tr = new THREE.DataTexture(T, N, 1, THREE.RGFormat, THREE.FloatType); tr.needsUpdate = true;
  d.at = (s, o = {}) => { const f = ((s / d.lap) % 1 + 1) % 1 * N, i = Math.floor(f), k = f - i, p = (j) => ((i + j + N) % N) * 2; const a = p(0), b = p(1), z = p(-1), c = p(2); o.x = T[a] + (T[b] - T[a]) * k; o.z = T[a + 1] + (T[b + 1] - T[a + 1]) * k; let tx = (T[b] - T[z]) * (1 - k) + (T[c] - T[a]) * k, tz = (T[b + 1] - T[z + 1]) * (1 - k) + (T[c + 1] - T[a + 1]) * k; const l = Math.hypot(tx, tz); o.tx = tx / l; o.tz = tz / l; return o; };
  d.curve = Float32Array.from({ length: N }, (_, i) => { const p = (j) => ((i + j + N) % N) * 2, a = Math.atan2(T[p(0) + 1] - T[p(-6) + 1], T[p(0)] - T[p(-6)]), b = Math.atan2(T[p(6) + 1] - T[p(0) + 1], T[p(6)] - T[p(0)]); let e = b - a; e -= Math.PI * 2 * Math.round(e / (Math.PI * 2)); return e / (6 * d.lap / N); });
  const [x0, z0, x1, z1] = d.bounds; U.tL.value = tL; U.tS.value = tS; U.tTrack.value = tr; U.uB.value.set(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)); U.uLap.value = d.lap;
  return d;
}
export const mat = (vs, fs, own = {}, opt = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: WORLD + vs, fragmentShader: WORLD + fs, uniforms: { ...U, ...own }, ...opt });
// light that is added on top: the alpha, which holds the sharpness, stays as it is
export const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const MIX = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const mesh = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.matrixAutoUpdate = false; return o; };
```

## 4. Carpet, tape, track

**`js/floor.js`**

```js
// The fitted carpet, and the roads of masking tape stuck on it.
import * as THREE from 'three';
import { mat, mesh } from './world.js';
export const CARPET = /* glsl */`
// a midnight blue carpet from the seventies: large rings and leaves you only see where there is light
vec3 carpet(vec2 p,float d){
  vec2 q=p/46.;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5,i=floor(q);float r=length(f),a=atan(f.y,f.x);float leaf=smoothstep(.05,-.02,r-.36*(.62+.38*abs(cos(a*3.)))),ring=smoothstep(.022,.0,abs(r-.43)-.022),core=smoothstep(.02,-.02,r-.105);
  vec3 c=vec3(.0185,.0230,.0400);c=mix(c,vec3(.0290,.0250,.0420),leaf*.75);c=mix(c,vec3(.0130,.0290,.0430),ring*.8);c=mix(c,vec3(.0420,.0240,.0260),core*.7);
  float big=vn(p*.021)*.6+vn(p*.057)*.4;c*=.72+.62*big;
  // loops of wool, about 3 mm each
  float near_=smoothstep(170.,34.,d);if(near_>0.){vec2 w=p*3.1;w.x+=.5*mod(floor(w.y),2.)+.35*vn(p*2.3);vec2 g=fract(w)-.5;vec2 id=floor(w);float h=1.-smoothstep(.12,.62,length(g*vec2(1.05,.92)+.16*(vec2(h21(id),h21(id+7.))-.5)));float fib=vn(p*26.)*.5+vn(p*51.)*.5;c*=mix(1.,(.34+1.02*h)*(.68+.62*fib)*(.86+.28*h21(id+3.)),near_);}
  return c;}
`;
const FLOOR_V = /* glsl */`out vec3 vP;out float vD;void main(){vP=position;vec4 m=viewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const FLOOR_F = CARPET + /* glsl */`in vec3 vP;in float vD;out vec4 o;
void main(){vec3 c=carpet(vP.xz,vD);vec4 v=pool(vP.xz);
  vec3 L=lit(v)+SUN*v.w*uI.w*.030*smoothstep(330.,40.,250.-vP.z)+hallAt(vP,vec3(0.,1.,0.));
  o=vec4(c*L*1.9,coc(vD));}`;
const TAPE_V = /* glsl */`in vec4 aT;out vec2 vP;out vec4 vT;out float vD;void main(){vP=position.xz;vT=aT;vec4 m=viewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;gl_Position.z-=.00006*gl_Position.w;}`;
const TAPE_F = /* glsl */`in vec2 vP;in vec4 vT;in float vD;out vec4 o;
void main(){float w=vT.z,x=abs(vT.y)*w,edge=w-x-.045*vn(vec2(vT.x*2.2,vT.w));float torn=min(vT.x,abs(vT.w)-vT.x)-.22*vn(vec2(vT.y*7.,vT.w*3.))-.12*vn(vec2(vT.y*31.,1.));float a=min(edge,torn);float aa=max(fwidth(a),.004);if(a<-aa*.5)discard;
  float cr=vn(vec2(vT.x*.9,vT.y*w*5.))*.5+vn(vec2(vT.x*4.1,vT.y*w*9.))*.5;vec3 c=vec3(.66,.52,.33)*(.80+.34*cr);
  // the middle line, drawn by hand with a felt pen
  if(vT.w>0.){float p=mod(vT.x,4.6),k=smoothstep(.075,.045,abs(vT.y*w+.10*sin(vT.x*.31)+.05*(vn(vec2(vT.x*2.,3.))-.5)))*smoothstep(.0,.12,p)*smoothstep(2.6,2.45,p);c=mix(c,vec3(.035,.035,.05),k*.88*smoothstep(260.,120.,vD));}
  c*=.80+.20*smoothstep(0.,.10,a);vec4 v=pool(vP);o=vec4(c*(lit(v)*vec3(.62,.60,.60)+SUN*v.w*uI.w*.04+hallAt(vec3(vP.x,0.,vP.y),vec3(0.,1.,0.))*.9),coc(vD));}`;
export function floor(d) {
  const g = new THREE.BufferGeometry(), X = 480, Z = 330; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-X, 0, -Z, -X, 0, 250, X, 0, 250, X, 0, -Z]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const P = d.get('roadP'), pos = [], tt = [], ix = [];
  d.roads.forEach(([o, n, w, main], r) => { let s = 0; const L = []; for (let i = 0; i < n; i++) { if (i) s += Math.hypot(P[(o + i) * 2] - P[(o + i - 1) * 2], P[(o + i) * 2 + 1] - P[(o + i - 1) * 2 + 1]) / 64; L.push(s); } const b = pos.length / 3; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), c = Math.min(n - 1, i + 1); let tx = P[(o + c) * 2] - P[(o + a) * 2], tz = P[(o + c) * 2 + 1] - P[(o + a) * 2 + 1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; for (const e of [-1, 1]) { pos.push(P[(o + i) * 2] / 64 - tz * e * w * .5, .03 + r * .00012, P[(o + i) * 2 + 1] / 64 + tx * e * w * .5); tt.push(L[i], e, w * .5, main ? s : -s); } if (i) { const k = b + i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } } });
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); t.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(tt), 4)); t.setIndex(ix);
  return [mesh(g, mat(FLOOR_V, FLOOR_F), 0), mesh(t, mat(TAPE_V, TAPE_F, {}, { side: THREE.DoubleSide }), 1)];
}
```

**`js/track.js`**

```js
// The slot track: black plastic, two grooves with their rails, kerbs in the bends, and a strip of small white lights along both edges.
import * as THREE from 'three';
import { mat, mesh } from './world.js';
export const CARS = 8;
export const GLOW = /* glsl */`uniform vec4 uCar[${CARS}];uniform vec3 uHue[${CARS}];
// what the passing cars leave on the plastic
vec3 wake(float s,float l){vec3 c=vec3(0.);for(int i=0;i<${CARS};i++){float d=uCar[i].x-s;d-=uLap*floor(d/uLap+.0);float e=l-uCar[i].y,back=exp(-d/(uCar[i].z*.85+.5)),front=uLap-d;c+=uCar[i].w*(vec3(1.,.13,.05)*1.1*back*exp(-e*e*1.6)+vec3(1.,.88,.62)*(1.5*exp(-front*.17)*exp(-e*e*(1.1/(1.+front*.10)))+.55*back*exp(-e*e*2.6)));}return c;}`;
const V = /* glsl */`in vec3 aS;out vec3 vP,vN;out vec2 vS;out float vD,vK;void main(){vS=aS.xy;vK=aS.z;vP=position;vN=normal;vec4 m=viewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const F = GLOW + /* glsl */`uniform float uStart;in vec3 vP,vN;in vec2 vS;in float vD,vK;out vec4 o;
float line(float x,float w,float aa){return smoothstep(w+aa,w-aa,abs(x));}
void main(){float s=vS.x,l=vS.y,al=abs(l),aa=max(fwidth(l)*.75,.006);vec3 V=normalize(cameraPosition-vP),N=normalize(vN);
  float pc=s/17.24,seam=min(fract(pc),1.-fract(pc))*17.24;vec3 c=vec3(.030,.031,.036)*(.86+.22*vn(vec2(s*.8,l*2.)));c*=1.-.6*smoothstep(.09,.03,seam)*step(al,4.3);
  float m=0.;vec2 g=vec2(abs(al-1.9),0.);float slot=line(al-1.9,.085,aa),rail=line(g.x-.30,.05,aa);c=mix(c,vec3(.004),slot);m=rail;
  c=mix(c,vec3(.72),line(al-3.42,.055,aa)*.9);c=mix(c,vec3(.55),line(l,.045,aa)*step(.5,fract(s/5.)) *.55);
  float bend=smoothstep(.010,.016,abs(vK));float k=step(3.62,al)*step(al,4.26);float st=smoothstep(-.02,.02,sin(s*PI/1.7));c=mix(c,mix(vec3(.62,.035,.028),vec3(.80),st),k*bend);
  // the start: a chequered line and the places on the grid
  float a=s-uStart;a-=uLap*floor(a/uLap+.5);if(abs(a)<.8&&al<3.4){float q=mod(floor((a+.8)/.4)+floor((l+3.4)/.4),2.);c=mix(c,vec3(mix(.02,.80,q)),1.-slot);}
  c=mix(c,vec3(.72),step(.9,al)*step(al,2.9)*(1.-slot)*step(-26.,a)*step(a,-2.)*smoothstep(.10,.04,abs(mod(a,6.)-1.))*.9);
  vec4 v=pool(vP.xz);vec3 L=lit(v)+hallAt(vP,N)+SUN*v.w*uI.w*.05;float fr=pow(1.-clamp(dot(N,V),0.,1.),4.);
  vec3 col=c*L*.85;col+=m*(vec3(.55,.58,.62)*L*.55);
  // the two strips mirror in the plastic
  float q=4.6-al;vec3 led=vec3(.90,.95,1.)*uI.y;col+=led*(.030+.55*fr)*exp(-q*.9)*step(al,4.3);
  vec3 w=wake(s,l);col+=w*(c*2.2+.035+.30*fr+m*.8)*step(al,4.3);
  // the strip itself: one light every 12 mm; from far away only its mean is left
  if(al>4.34){float d=(fract(s/1.25)-.5)*1.25,t=(al-4.62);float near_=smoothstep(90.,30.,vD);float dot_=exp(-(d*d+t*t)*46.)*9.,mean=exp(-t*t*30.)*1.15;col=vec3(.10)*L*.5+led*mix(mean,dot_+.10,near_)*mix(2.4,1.5,near_);}
  o=vec4(col,coc(vD));}`;
export function track(d, W) {
  const n = 1024, prof = [[-5, 0, -1, .1], [-4.86, .46, -.9, .45], [-4.36, .52, 0, 1], [-1.9, .5, 0, 1], [0, .5, 0, 1], [1.9, .5, 0, 1], [4.36, .52, 0, 1], [4.86, .46, .9, .45], [5, 0, 1, .1]], m = prof.length, pos = new Float32Array((n + 1) * m * 3), nor = new Float32Array(pos.length), aS = new Float32Array(pos.length), ix = [], o = {};
  for (let i = 0; i <= n; i++) { const s = i / n * d.lap; d.at(s, o); const nx = -o.tz, nz = o.tx, k = d.curve[Math.round(i / n * d.n) % d.n]; prof.forEach(([l, y, a, b], j) => { const q = (i * m + j) * 3; pos[q] = o.x + nx * l; pos[q + 1] = y; pos[q + 2] = o.z + nz * l; const h = Math.hypot(a, b); nor[q] = nx * a / h; nor[q + 1] = b / h; nor[q + 2] = nz * a / h; aS[q] = s; aS[q + 1] = l; aS[q + 2] = k; if (i && j) { const u = i * m + j; ix.push(u - m - 1, u - m, u - 1, u - 1, u - m, u); } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 3)); g.setIndex(ix);
  return mesh(g, mat(V, F, W, { side: THREE.DoubleSide }), 2);
}
```

## 5. Thirteen thousand lights

Points of light are not blurred with the picture: they are drawn after it has been focused, each as large as its blur, so far from the sharp plane every one is a clean disc. A vertex looks into the depth of the picture to know whether it is hidden. The moving lights (head and tail lamps, the big wheel, the bulbs of the stands) are appended to the same list every frame.

**`js/lamps.js`**

```js
// Thirteen thousand small lights. They are drawn after the picture has been focused: far from the sharp plane each one is a clean disc.
import * as THREE from 'three';
import { mat, U } from './world.js';
const V = /* glsl */`in vec2 aC;in vec4 iL;in vec3 iC;uniform sampler2D tDepth;uniform vec2 uRes;uniform vec4 uP;uniform vec2 uNF;out vec2 vC;out vec3 vL;out float vR,vS;
float depth(vec2 u){float z=textureLod(tDepth,u,0.).r;return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
void main(){vC=aC;vec4 m=viewMatrix*vec4(iL.xyz,1.);float d=-m.z;vec4 q=projectionMatrix*m;vec2 n=q.xy/q.w;
  // how much of it is hidden
  vec2 u=n*.5+.5;float see=0.;if(d>.5){vec2 e=2.2/uRes;for(int i=0;i<4;i++){vec2 k=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);see+=step(d-.35-d*.004,depth(u+e*k));}see*=.25;}
  float px=projectionMatrix[1][1]*uRes.y*.5/max(d,.01),c=abs(coc(d))*uP.x,r0=iL.w*px,r=max(r0,uP.y),R=sqrt(r*r+c*c);
  float tw=1.-.16*sin(uT*(1.3+2.1*h11(iL.x))+iL.z*3.);
  // the same light, spread over a larger disc
  vS=smoothstep(1.2,5.,c/r);float area=r0*r0/(R*R);vL=iC*see*tw*uI.x*mix(area*uP.z,min(area*uP.w,3.),vS);vR=R;
  if(see<.01||d<.5||max(vL.x,vL.y)<.0004){gl_Position=vec4(2.,2.,2.,1.);return;}
  gl_Position=vec4(n+aC*(R*mix(2.6,1.12,vS)+1.)*2./uRes,0.,1.);}`;
const F = /* glsl */`in vec2 vC;in vec3 vL;in float vR,vS;out vec4 o;void main(){float k=mix(2.6,1.12,vS),r=length(vC)*(k+1./vR);float g=exp(-r*r*1.35),d=smoothstep(1.+1.2/vR,1.-1.2/vR,r)*(.72+.38*smoothstep(.55,1.,r));o=vec4(vL*mix(g,d,vS),0.);}`;
export class Lamps {
  constructor(d) {
    const P = d.get('lampP'), K = d.get('lampK'), n = P.length / 2, L = new Float32Array(n * 4), C = new Float32Array(n * 3), col = [[1, .56, .20], [1, .80, .52], [.68, .82, 1]];
    for (let i = 0; i < n; i++) { L.set([P[i * 2] / 64, .62, P[i * 2 + 1] / 64, .17], i * 4); const b = K[i * 2] / 110, c = col[K[i * 2 + 1]]; C.set(c.map((v) => v * b), i * 3); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.L = L; this.C = C; this.n = n; this.max = n + 160; const A = new Float32Array(this.max * 4), B = new Float32Array(this.max * 3); A.set(L); B.set(C); g.setAttribute('iL', this.aL = new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iC', this.aC = new THREE.InstancedBufferAttribute(B, 3)); g.instanceCount = n;
    // uP: size of the blur in points, smallest size, strength of a point, strength of a disc
    this.u = { tDepth: { value: null }, uRes: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector4(0, 1.1, 26, 3) }, uNF: { value: new THREE.Vector2(1, 1000) } };
    this.mesh = new THREE.Mesh(g, mat(V, F, this.u, { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh);
  }
  // lights that move: the cars, the big wheel. Only their part of the list is sent again
  extra(list) { const n = Math.min(list.length, this.max - this.n), { aL, aC } = this; for (let i = 0; i < n; i++) { const l = list[i], a = (this.n + i) * 4, c = (this.n + i) * 3; aL.array[a] = l.x; aL.array[a + 1] = l.y; aL.array[a + 2] = l.z; aL.array[a + 3] = l.r; aC.array[c] = l.c[0]; aC.array[c + 1] = l.c[1]; aC.array[c + 2] = l.c[2]; } for (const [t, k] of [[aL, 4], [aC, 3]]) { t.clearUpdateRanges(); t.addUpdateRange(this.n * k, n * k); t.needsUpdate = true; } this.mesh.geometry.instanceCount = this.n + n; }
}
```

## 6. The stands and everything that is a box

Wooden houses, sugar, dominoes, erasers, matchboxes, books, cassettes, cardboard, pencils: one instanced box with bevelled edges, one material that knows a dozen substances.

**`js/stands.js`**

```js
// The five stands: how each one is stacked up from things found in the flat, where its rows are, and its string of bulbs.
import { WORLD } from './world.js';
export const ROWS = 5, STEP = 2.6, RISE = 1.6, FOOT = 1.3, BULB = 12.4;
export function stands(d) {
  return d.stands.map((s, k) => { const n = s.n, r = [n[1], -n[0]], yaw = Math.atan2(n[0], n[1]); // r: to the right for somebody who looks at the stand
    const o = { ...s, k, r, yaw, seats: Math.floor((s.w - 2.4) / 1.55) }; o.at = (a, y, b) => [s.p[0] + r[0] * a - n[0] * b, y, s.p[1] + r[1] * a - n[1] * b]; // a: right, b: backwards
    o.row = (i) => FOOT + RISE * i; o.seat = (i, j) => o.at((j - (o.seats - 1) / 2) * 1.55, o.row(i), i * STEP + 1.25); return o; });
}
// somebody sits everywhere but there
export const FREE = [[4, 3], [4, 11], [3, 7], [2, 2], [2, 13], [1, 9], [1, 5], [0, 12], [3, 14]];
export const free = (st) => FREE.filter(([, j]) => j < st.seats - 1);
export function build(st, add) {
  const q = (yaw, roll = 0) => { const a = yaw / 2, b = roll / 2; return [Math.sin(a) * Math.sin(b), Math.sin(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.cos(a) * Math.cos(b)]; };
  let seed = st.k * 37 + 1; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // a box given by its middle in the coordinates of the stand, its size, what it is made of, colour, row of the label
  const box = (a, y, b, w, h, dp, kind, col, lab = -1, turn = 0, roll = 0, soft = .07) => add({ p: st.at(a, y, b), q: q(st.yaw + turn, roll), s: [w / 2, h / 2, dp / 2], k: [kind, R(), lab, st.k], c: col, b: soft });
  const W = st.w, post = (a, b, h, col) => box(a, h / 2, b, .62, h, .62, 9, col, -1, .4, 0, .16);
  if (st.id === 'encyclopedie') {
    for (let i = 0; i < ROWS; i++) { const h = i ? RISE : FOOT, dp = 17.4 - i * STEP; box((R() - .5) * .5, FOOT + RISE * i - h / 2, i * STEP + dp / 2 - .1, W - R() * .5, h, dp, 5, [.028, .062, .046], i, (R() - .5) * .012); }
    for (const e of [-1, 1]) { const t = -e * .13; box(e * 8.1, 14.55, 7.6, 16.4, .28, 21.6, 5, [.030, .052, .100], e > 0 ? -3 : -2, 0, t); box(e * 7.9, 13.95, 7.6, 15.3, .95, 20.4, 8, [.72, .66, .54], -1, 0, t); for (const b of [-1.4, 16.4]) post(e * 13.9, b, 12.75, [.62, .40, .04]); }
  } else if (st.id === 'boite') {
    const K = [.34, .235, .135]; box(0, .14, 8.5, W + .4, .28, 18.4, 7, K); for (const e of [-1, 1]) box(e * (W / 2 + .1), 6.9, 8.5, .3, 13.6, 18.4, 7, K, e > 0 ? 40 : -1); box(0, 13.75, 8.0, W + .5, .3, 19.6, 7, K, 41); box(0, 6.9, 17.6, W + .4, 13.6, .3, 7, K);
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < 5; j++) { const h = i ? RISE : FOOT; box((j - 2) * 5.32 + (R() - .5) * .1, FOOT + RISE * i - h / 2, i * STEP + 1.75, 5.24, h - .03, 3.5, 4, [.50, .34, .16], (i * 2 + j * 3) % 4, (R() - .5) * .03); if (i) box((j - 2) * 5.32, FOOT + RISE * i - h - .75, i * STEP + 2.2, 5.24, 1.5, 3.2, 4, [.5, .34, .16], 0); }
  } else if (st.id === 'cassettes') {
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < 3; j++) { const h = i ? RISE : FOOT, m = (i * 3 + j) % 10; box((j - 1) * 9.02 + (R() - .5) * .14, FOOT + RISE * i - h / 2, i * STEP + 3.5, 8.92, h - .04, 7, 6, [[.05, .11, .20], [.10, .10, .11], [.30, .16, .05], [.05, .16, .13]][m % 4], m, (R() - .5) * .025); }
    for (let j = 0; j < 3; j++) box((j - 1) * 9.02, 3.2, 14.4, 8.9, 6.4, 5, 6, [.06, .07, .08], -1);
    for (const e of [-1, 1]) for (const b of [-1.2, 15.4]) post(e * 12.8, b, 13, [.05, .16, .34]);
    box(0, 13.2, 7.1, W + 1.6, .22, 19.4, 10, [.42, .47, .50], 42, .012);                                   // the sleeve of a record as a roof
  } else if (st.id === 'sucre') {
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < 16; j++) for (let e = 0; e < 2; e++) { const h = i ? RISE : FOOT; if (R() < .02) continue; box((j - 7.5) * 1.68 + (R() - .5) * .08, FOOT + RISE * i - .8, i * STEP + .78 + e * 1.62, 1.6, 1.6, 1.56, 1, [.80, .79, .76], -1, (R() - .5) * .07, 0, .12); }
    for (let i = 0; i < 9; i++) box(-15.6 + R() * 1.2, .8 + (i > 6 ? 1.6 : 0), i % 7 * 1.9 + .8, 1.6, 1.6, 1.56, 1, [.80, .79, .76], -1, R() * 3, 0, .12);
    for (const e of [-1, 1]) post(e * 13.9, -1.2, 13.2, [.62, .60, .56]);
  } else {
    for (let i = 0; i < ROWS; i++) box(0, FOOT + RISE * i - 1.25, i * STEP + 4.2, W + 1.2 - i * .3, 2.5, 8.4, 12, [.200, .060, .130], -1, 0, 0, 1.1);
    box(0, 2.4, 12.4, W + .8, 4.8, 8.4, 12, [.200, .060, .130], -1, 0, 0, 1.3); for (const e of [-1, 1]) { box(e * (W / 2 + 1.5), 4.4, 7.4, 3.6, 8.8, 15.4, 12, [.170, .048, .110], -1, 0, 0, 1.6); post(e * 12.6, -1.6, 13.2, [.50, .32, .12]); }
  }
  // two strings of thread between toothpicks, in front
  const F = -4.6; for (let j = 0; j <= 8; j++) box((j / 8 - .5) * (W + 3), 1.55, F, .17, 3.1, .17, 0, [.52, .38, .22], -1, 0, 0, .05); for (const y of [1.5, 2.6]) box(0, y, F, W + 3, .05, .05, 0, [.60, .58, .54], -1, 0, 0, .01);
}
export const LIGHTS = /* glsl */`
uniform vec4 uSp[5],uSn[5];uniform float uBulb; // where each stand is, which way it looks, how wide it is
// the six bulbs of a stand on a place that belongs to it
vec3 bulbs(vec3 P,vec3 N,vec3 V,float sharp,int k,out vec3 spec){spec=vec3(0.);if(k<0)return vec3(0.);vec4 a=uSp[k],b=uSn[k];float s=0.,g=0.;for(int i=0;i<6;i++){vec2 q=a.xy+b.xy*1.6+a.zw*(float(i)-2.5)*.168*b.z;vec3 l=vec3(q.x,${BULB.toFixed(1)},q.y)-P;float r2=dot(l,l);l/=sqrt(r2);float at=1./(r2*.045+1.);s+=max(dot(N,l)*.86+.14,0.)*at;g+=pow(max(dot(N,normalize(l+V)),0.),sharp)*at;}float on=uBulb*(1.+b.w);spec=vec3(1.,.70,.38)*g*on;return vec3(1.,.66,.34)*s*on;}
`;
```

**`js/boxes.js`**

```js
// Everything that is a box: wooden blocks, sugar, dominoes, erasers, matchboxes, books, cassettes, cardboard. One mesh, one material.
import * as THREE from 'three';
import { mat, mesh } from './world.js';
import { LIGHTS } from './stands.js';
import { ATLAS } from './print.js';
export const SHADE = LIGHTS + /* glsl */`
// light on something that stands on the carpet: the lamps are low, so they light its sides near the ground
vec3 around(vec3 P,vec3 N,float lod){float u=clamp(N.y,0.,1.),sd=length(N.xz),hi=smoothstep(3.,10.,P.y);lod+=hi*5.; // high up, the shadows on the floor no longer count
  vec4 a=poolAt(P.xz,lod),b=poolAt(P.xz+N.xz*1.5,lod+1.);a.zw=mix(a.zw,vec2(1.),hi);b.zw=mix(b.zw,vec2(1.),hi);float low=.10+1.35*exp(-max(P.y,0.)*.52);vec3 L=lit(vec4(a.xy*exp(-max(0.,P.y-1.2)*.25),a.z,0.))*u+lit(vec4(b.xy*low,b.z*.35,0.))*sd*.75;L+=BLUE*uI.z*b.z*max(dot(N,normalize(vec3(.36,.72,-.92))),0.)*2.4;
  L+=SUN*uI.w*b.w*max(dot(N,normalize(vec3(-.05,.20,1.))),0.)*.55*smoothstep(-120.,230.,P.z+120.);L+=hallAt(P,N)*.8;return L+vec3(.0042,.0052,.0085)*(.6+.4*N.y);}
`;
const V = /* glsl */`in vec3 iP;in vec4 iR;in vec3 iS;in vec4 iK;in vec4 iC;out vec3 vP,vL,vN,vM;flat out vec3 fS;flat out vec4 fK;flat out vec3 fC;out float vD;
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 b=vec3(min(iC.w,min(iS.x,min(iS.y,iS.z))*.9)),l=position*iS-position*(1.-abs(normal))*b;vL=l;vM=normal;fS=iS;fK=iK;fC=iC.rgb;vN=turn(iR,normal);vP=iP+turn(iR,l);vec4 m=viewMatrix*vec4(vP,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const F = SHADE + ATLAS + /* glsl */`in vec3 vP,vL,vN,vM;flat in vec3 fS;flat in vec4 fK;flat in vec3 fC;in float vD;out vec4 o;
vec3 ink(vec3 c){return pow(c,vec3(2.2));}
void main(){vec3 N=normalize(vN),M=normalize(vM),V=normalize(cameraPosition-vP),c=fC;int k=int(fK.x+.5);float sd=fK.y,gloss=0.,sharp=40.;vec3 a=abs(M);vec2 q=a.x>a.y&&a.x>a.z?vL.zy:(a.y>a.z?vL.xz:vL.xy),h=a.x>a.y&&a.x>a.z?fS.zy:(a.y>a.z?fS.xz:fS.xy);bool front=M.z>.6,side=a.x>.6,top=a.y>.6;float near_=smoothstep(160.,50.,vD);
  if(k==0){float g=vn(vec2(q.x*.7+sd*40.,q.y*9.))*.6+vn(vec2(q.x*2.2,q.y*27.+sd*9.))*.4;c*=mix(1.,.72+.5*g,near_);gloss=.05;}
  else if(k==1){c*=.62;float g=h21(floor(vL.xy*26.)+floor(vL.z*26.)*7.+sd*99.);c*=.86+.20*g;gloss=.25*step(.93,g)*near_;sharp=8.;}
  else if(k==2){c=vec3(.022);if(top){vec2 p=vec2(vL.x/fS.x,vL.z/fS.z);float dv=smoothstep(.06,.02,abs(vL.x));c+=dv*.05;vec2 e=vec2(abs(vL.x)-fS.x*.5,vL.z);int n=1+int(sd*5.9);float t=1e3;t=min(t,length(e)+(n%2==0?9.:0.));vec2 w=abs(e)-vec2(.62);if(n>1)t=min(t,(n<4&&e.x*e.y<0.)?9.:length(w));c=mix(c,vec3(.74),smoothstep(.24,.19,t));}gloss=.35;}
  else if(k==3){float e=vL.x+vL.y*.5;c=mix(vec3(.085,.17,.40),vec3(.66,.24,.20),smoothstep(-.06,.06,e-.2));c*=.86+.2*vn(vL.xz*5.+sd*30.);}
  else if(k==4){if(top)c=ink(matchAt(fK.z<0.?0.:fK.z,vec2(vL.x/fS.x,vL.z/fS.z)*.5+.5).rgb);else if(front||M.z<-.6){float g=vn(vL.xy*vec2(9.,30.));c=mix(vec3(.105,.052,.034)*(.6+.7*g),vec3(.40,.28,.14),smoothstep(h.y-.24,h.y-.18,abs(vL.y)));}else c=vec3(.42,.30,.16);}
  else if(k==5){bool lid=fK.z<-1.5;if(side||M.z<-.6){float y=vL.y,e=fS.y-.16;if(abs(y)<e&&!lid){float g=vn(vec2(vL.z*1.3+vL.x*1.3,y*46.));c=vec3(.66,.58,.44)*(.58+.52*g)*(.7+.3*smoothstep(e,e-.1,abs(y)));}}
    else if(front&&fK.z>=0.){vec4 t=lineAt(fK.z,vec2(vL.x/fS.x*.5+.5,.5-vL.y/fS.y*.5));c=mix(c,vec3(.64,.45,.16),t.r*.95);c*=.86+.2*vn(vL.xy*vec2(3.,11.));gloss=.10+t.r*.35;}
    else{c*=.82+.3*vn(vL.xz*7.);gloss=.10;if(lid&&M.y>.5){ // an open book lies on top as a roof: gold lines, and the title on the front cover
      vec2 e=fS.xz-abs(vL.xz);float f=min(e.x,e.y),g=smoothstep(.12,.05,abs(f-.95))+smoothstep(.07,.03,abs(f-1.35));vec2 t=vec2(vL.x/13.2,(vL.z+3.4)/1.75)+.5;if(fK.z<-2.5&&max(abs(t.x-.5),abs(t.y-.5))<.5)g+=lineAt(0.,vec2(mix(.066,.443,t.x),t.y)).r;c=mix(c,vec3(.64,.45,.16),min(1.,g)*.95);gloss+=min(1.,g)*.3;}}sharp=26.;}
  else if(k==6){c=vec3(.016);gloss=.5;sharp=70.;if(front){vec2 p=vec2(vL.x/fS.x,vL.y/fS.y);float in_=step(abs(p.x),.955)*step(abs(p.y),.80);vec4 t=tapeAt(fK.z,p*vec2(.5,-.5)+.5);c=mix(c,mix(vec3(.72,.70,.64),fC*1.4,step(p.x,-.80))*(1.-t.g*.92),in_);gloss*=1.-.5*in_;}}
  else if(k==7){float w=vn(vec2(vL.x*2.6+vL.z*2.6,vL.y*2.))*.5+vn(vec2(vL.x*21.,vL.y*3.+vL.z*3.))*.5;c*=.82+.3*w;if(fK.z>40.5&&M.y>.5){ // the lid of the shoebox: a stripe and a boot
      float st=smoothstep(.08,-.08,abs(abs(vL.z)-7.4)-.42);vec2 p=vec2(vL.x,-vL.z)/1.25;p.x+=.10*p.y;vec2 a=abs(p-vec2(-1.6,1.3))-vec2(.85,1.9);float d=smin(length(max(a,0.))-.55,length(max(abs(p-vec2(-.2,-1.25))-vec2(2.0,.35),0.))-.85,1.1);d=smin(d,length(p-vec2(2.0,-1.05))-1.15,.5);d=max(d,.13-abs(p.y+1.62));d=max(d,-max(abs(p.x+.35)-.55,p.y+1.62));c=mix(c,vec3(.42,.035,.030),max(st,smoothstep(.06,-.06,d))*.92);}}
  else if(k==8){float e=side||M.z>.6||M.z<-.6?vn(vec2(vL.z*1.3+vL.x*1.3,vL.y*46.)):.6;c*=.60+.5*e;if(M.y<-.5){float ln=smoothstep(.5,.4,abs(fract(vL.z*2.1)-.5))*step(abs(vL.x),fS.x-1.6)*step(abs(vL.z),fS.z-1.8)*step(.12,vn(vec2(vL.x*1.6,floor(vL.z*2.1)*3.7)));c*=1.-.55*ln;}}
  else if(k==9){float e=atan(vL.z,vL.x);c*=.8+.4*step(.5,fract(e*.9549));float y=(vL.y+fS.y);c=mix(c,vec3(.50,.50,.52),step(fS.y*2.-1.5,y));gloss=.3;}
  else if(k==10){vec2 p=vL.xz;float r=length(p-vec2(0.,1.));if(M.y>.5||M.y<-.5){c=mix(vec3(.60,.33,.05),vec3(.06,.15,.24),smoothstep(-.3,.3,sin(r*1.7)));}gloss=.2;}
  else if(k==12){float w=vn(vL.xz*vec2(16.,16.)+vL.y*9.)*.5+.5;float rim=pow(1.-clamp(dot(N,V),0.,1.),2.2);c=c*(.55+.5*w)+c*rim*2.2;}
  vec3 sp,L=around(vP,N,max(0.,log2(vD/150.))),B=bulbs(vP,N,V,sharp,int(fK.w+.5)-(fK.w<0.?1:0),sp);
  // underneath and inside it is darker
  float occ=smoothstep(-.4,.9,vP.y)*.35+.65;if(N.y<-.5&&vP.y>9.)B*=.34;vec3 col=c*(L*1.5+B*.62)*occ+sp*gloss*.9;
  o=vec4(col,coc(vD));}`;
export function boxGeometry() {
  const P = [], N = [], ix = [], id = {}, sg = [-1, 1]; for (const x of sg) for (const y of sg) for (const z of sg) for (let a = 0; a < 3; a++) { id[[x, y, z, a]] = P.length / 3; P.push(x, y, z); N.push(a === 0 ? x : 0, a === 1 ? y : 0, a === 2 ? z : 0); }
  const tri = (a, b, c, o) => { const g = (i) => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).multiplyScalar(1).addScaledVector(new THREE.Vector3(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]), .2), A = g(a), B = g(b), C = g(c); const n = B.sub(A).cross(C.sub(A)); ix.push(...(n.dot(o) > 0 ? [a, b, c] : [a, c, b])); }, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let a = 0; a < 3; a++) for (const s of sg) { const u = (a + 1) % 3, v = (a + 2) % 3, c = (i, j) => { const p = [0, 0, 0]; p[a] = s; p[u] = i; p[v] = j; return id[[...p, a]]; }, o = [0, 0, 0]; o[a] = s; const O = V3(...o); tri(c(-1, -1), c(1, -1), c(1, 1), O); tri(c(-1, -1), c(1, 1), c(-1, 1), O); }
  for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3; for (const i of sg) for (const j of sg) { const c = (e, f) => { const p = [0, 0, 0]; p[a] = e; p[u] = i; p[v] = j; return id[[...p, f]]; }, o = [0, 0, 0]; o[u] = i; o[v] = j; const O = V3(...o); tri(c(-1, u), c(1, u), c(1, v), O); tri(c(-1, u), c(1, v), c(-1, v), O); } }
  for (const x of sg) for (const y of sg) for (const z of sg) tri(id[[x, y, z, 0]], id[[x, y, z, 1]], id[[x, y, z, 2]], V3(x, y, z));
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(ix); return g;
}
export function boxes(list, own) {
  const g = boxGeometry(), n = list.length, A = { iP: [3, (b) => b.p], iR: [4, (b) => b.q], iS: [3, (b) => b.s], iK: [4, (b) => b.k], iC: [4, (b) => [...b.c, b.b]] };
  for (const [k, [m, f]] of Object.entries(A)) { const a = new Float32Array(n * m); list.forEach((b, i) => a.set(f(b), i * m)); g.setAttribute(k, new THREE.InstancedBufferAttribute(a, m)); } g.instanceCount = n;
  return mesh(g, mat(V, F, own), 3);
}
// the houses of the towns, and the wall of erasers along the track
const WOOD = [[.46, .31, .17], [.46, .31, .17], [.42, .28, .15], [.42, .28, .15], [.40, .10, .06], [.07, .17, .34], [.50, .34, .05], [.09, .24, .13]];
export function houses(d) {
  const P = d.get('houseP'), K = d.get('houseK'), out = []; const q = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
  for (let i = 0; i < P.length / 2; i++) { const a = K[i * 6] / 255 * Math.PI * 2, w = K[i * 6 + 1] / 20, dp = K[i * 6 + 2] / 20, h = K[i * 6 + 3] / 20, k = K[i * 6 + 4], s = K[i * 6 + 5]; out.push({ p: [P[i * 2] / 64, h / 2, P[i * 2 + 1] / 64], q: q(-a), s: [w / 2, h / 2, dp / 2], k: [[0, 1, 2, 3, 4][k], s / 256, k === 4 ? s % 4 : -1, -1], c: k === 0 ? WOOD[s % 8] : k === 1 ? [.80, .79, .76] : [.5, .34, .16], b: k === 1 ? .12 : .07 }); }
  for (const [x, z, a] of d.bar) out.push({ p: [x, .8, z], q: q(-a), s: [2.12, .8, .65], k: [3, Math.abs(Math.sin(x * 9.1)), -1, -1], c: [1, 1, 1], b: .14 });
  return out;
}
```

**`js/print.js`**

```js
// Everything that is printed or written on the things in the room, drawn once on one sheet of 2048 by 1024.
import * as THREE from 'three';
const TOMES = [['ENCYCLOPÉDIE DU SOMMEIL', 'BÂILLER · COUETTE', 'I'], ['ENCYCLOPÉDIE DU SOMMEIL', 'DODO · FAUTEUIL', 'II'], ['ENCYCLOPÉDIE DU SOMMEIL', 'GIGOTER · MOQUETTE', 'III'], ['ENCYCLOPÉDIE DU SOMMEIL', 'NUIT BLANCHE · OREILLER', 'IV'], ['ENCYCLOPÉDIE DU SOMMEIL', 'PYJAMA · ZZZ', 'V']];
const TAPES = ['Vacances 94', 'NE PAS EFFACER', 'Mariage tonton', 'Finale (effacée)', 'Film du dimanche', 'Noël, le chat', '???', 'Dents de lait', 'Mamie danse', 'Dessins animés'];
export const ATLAS = /* glsl */`uniform sampler2D tA;
vec4 sheet(vec4 r,vec2 q){return texture(tA,(r.xy+clamp(q,.004,.996)*r.zw)/vec2(2048.,1024.));}
vec4 lineAt(float i,vec2 q){return sheet(vec4(0.,i*64.,2048.,64.),q);}
vec4 tapeAt(float i,vec2 q){return sheet(vec4(mod(i,4.)*512.,400.+floor(i/4.)*90.,512.,90.),q);}
vec4 matchAt(float i,vec2 q){return sheet(vec4(mod(i,4.)*384.,700.,384.,256.),q);}
vec4 numAt(float i,vec2 q){return sheet(vec4(1536.+mod(i,4.)*128.,700.+floor(i/4.)*128.,128.,128.),q);}
`;
export function print() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1024); x.textBaseline = 'middle';
  const T = (s, X, Y, f, col = '#fff', al = 'left', sp = 0) => { x.font = f; x.fillStyle = col; x.textAlign = al; x.letterSpacing = sp + 'px'; x.fillText(s, X, Y); x.letterSpacing = '0px'; };
  // the backs of the books: red is gold leaf
  TOMES.forEach(([a, b, n], i) => { const y = i * 64; x.fillStyle = '#f00'; for (const X of [70, 86, 1950, 1966]) x.fillRect(X, y, X % 100 > 70 ? 5 : 9, 64); T(a, 140, y + 34, '600 32px "Moquette Texte"', '#f00', 'left', 9); T(b, 1010, y + 34, '600 27px "Moquette Texte"', '#f00', 'left', 6); T(n, 1900, y + 34, '700 40px "Moquette Texte"', '#f00', 'right', 3); for (const X of [938, 1680]) { x.beginPath(); x.moveTo(X, y + 18); x.lineTo(X + 15, y + 33); x.lineTo(X, y + 48); x.lineTo(X - 15, y + 33); x.fill(); } });
  // cassettes: green is ink
  TAPES.forEach((s, i) => { const X = i % 4 * 512, Y = 400 + Math.floor(i / 4) * 90; x.save(); x.beginPath(); x.rect(X, Y, 512, 90); x.clip(); x.fillStyle = '#0a0'; x.fillRect(X + 70, Y + 66, 420, 2); T(s, X + 78, Y + 46, '400 34px "Moquette Cahier"', '#0f0'); T('E-180', X + 14, Y + 74, '700 13px "Moquette Texte"', '#0f0'); x.restore(); });
  // four matchboxes, in colour
  const box = (i, bg, f) => { const X = i * 384, Y = 700; x.save(); x.beginPath(); x.rect(X, Y, 384, 256); x.clip(); x.translate(X, Y); x.fillStyle = bg; x.fillRect(0, 0, 384, 256); f(); x.restore(); }, frame = (col) => { x.strokeStyle = col; x.lineWidth = 7; x.strokeRect(15, 15, 354, 226); x.lineWidth = 2; x.strokeRect(25, 25, 334, 206); };
  box(0, '#c9331f', () => { frame('#f6dfae'); x.fillStyle = '#f6dfae'; x.beginPath(); x.arc(192, 138, 62, Math.PI, 0); x.fill(); for (let i = 0; i < 9; i++) { x.save(); x.translate(192, 138); x.rotate(-Math.PI / 2 + (i - 4) * .37); x.fillRect(74, -4, 26, 8); x.restore(); } x.fillRect(80, 146, 224, 7); x.fillRect(110, 160, 164, 5); T('LE PETIT SOLEIL', 192, 200, '800 27px "Moquette Texte"', '#f6dfae', 'center', 3); });
  box(1, '#17375f', () => { frame('#f0c64a'); x.fillStyle = '#f0c64a'; x.beginPath(); x.arc(192, 108, 56, 0, 7); x.fill(); x.fillStyle = '#17375f'; x.beginPath(); x.arc(216, 96, 50, 0, 7); x.fill(); x.fillStyle = '#f0c64a'; for (const [a, b, s] of [[90, 80, 6], [288, 74, 7], [108, 138, 4], [300, 134, 5], [262, 50, 4]]) { x.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? s * .8 : s * 2, w = k * Math.PI / 5 - Math.PI / 2; x.lineTo(a + Math.cos(w) * q, b + Math.sin(w) * q); } x.fill(); } T('NUIT COURTE', 192, 200, '800 30px "Moquette Texte"', '#f0c64a', 'center', 4); });
  box(2, '#e2b13a', () => { frame('#20262f'); x.fillStyle = '#20262f'; x.beginPath(); x.ellipse(196, 140, 58, 34, 0, 0, 7); x.fill(); x.beginPath(); x.arc(134, 106, 27, 0, 7); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(134 + s * 25, 100); x.lineTo(134 + s * 21, 66); x.lineTo(134 + s * 4, 84); x.fill(); } x.lineWidth = 13; x.strokeStyle = '#20262f'; x.lineCap = 'round'; x.beginPath(); x.moveTo(248, 130); x.bezierCurveTo(300, 120, 262, 62, 306, 56); x.stroke(); x.fillStyle = '#e2b13a'; x.beginPath(); x.arc(125, 104, 5, 0, 7); x.arc(144, 104, 5, 0, 7); x.fill(); T('LE CHAT · 60 ALLUMETTES', 192, 204, '800 21px "Moquette Texte"', '#20262f', 'center', 2); });
  box(3, '#1f5a43', () => { frame('#f4ead2'); x.fillStyle = '#f4ead2'; for (let i = 0; i < 3; i++) { x.fillRect(120 + i * 60, 80, 9, 84); x.beginPath(); x.ellipse(124.5 + i * 60, 74, 11, 17, 0, 0, 7); x.fill(); } T('NE PAS JOUER AVEC', 192, 204, '800 24px "Moquette Texte"', '#f4ead2', 'center', 3); });
  // race numbers: red is the round, green the figure
  for (let i = 0; i < 8; i++) { const X = 1536 + i % 4 * 128 + 64, Y = 700 + Math.floor(i / 4) * 128 + 64; x.fillStyle = '#f00'; x.beginPath(); x.arc(X, Y, 58, 0, 7); x.fill(); T(String([7, 3, 24, 8, 12, 5, 19, 1][i]), X, Y + 5, '900 78px "Moquette Texte"', '#0f0', 'center', -2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
```

## 7. The public

**`js/pawns.js`**

```js
// The public: pawns from every board game in the flat. They hop when a car goes by, and their heads follow it. The red one is you.
import * as THREE from 'three';
import { mat, mesh } from './world.js';
import { SHADE } from './boxes.js';
import { CARS } from './track.js';
import { ROWS, free } from './stands.js';
const COL = [[.035, .12, .46], [.03, .25, .10], [.78, .46, .03], [.72, .66, .55], [.022, .022, .028], [.44, .28, .14], [.62, .20, .30], [.03, .30, .36]];
const V = /* glsl */`in vec4 iP;in vec4 iC;uniform vec4 uCar[${CARS}];uniform vec4 uYou;uniform float uDead,uK;uniform vec2 uDir[5];uniform vec4 uSn[5];out vec3 vP,vN;out vec4 vC;out float vD,vH;flat out int fK;
void main(){float w=fract(iC.w),k=floor(iC.w);fK=int(k);vec3 p=position,n=normal;float ph=iP.w*6.283,hop=0.,lean=0.;
  for(int i=0;i<${CARS};i++){float d=uCar[i].x-w*uLap;d-=uLap*floor(d/uLap+.5);float e=exp(-d*d/420.)*uCar[i].w;hop+=e;lean+=clamp(d*.03,-1.,1.)*exp(-d*d/2600.)*uCar[i].w;}
  hop=min(hop,1.)*(1.-uDead);lean=clamp(lean,-1.,1.)*(1.-uDead);
  float y=pow(abs(sin(uT*(7.+2.4*iP.w)+ph)),1.4)*hop*(.55+.75*iP.w);float sq=1.+.10*hop*cos(uT*(14.+4.8*iP.w)+ph*2.);
  float br=sin(uT*(1.1+iP.w)+ph)*.018*(1.-uDead);p.y*=sq;p.xz/=sqrt(sq);
  // it leans along the track towards the car, and a little to the front
  vec2 t=uDir[fK];float a=lean*.24+br;vec2 h=vec2(t.x,t.y)*a+vec2(t.y,-t.x)*0.;float c=1.-dot(h,h)*.5;p=vec3(p.x+h.x*p.y,p.y*c,p.z+h.y*p.y);n=normalize(vec3(n.x+h.x*n.y,n.y-dot(h,n.xz),n.z+h.y*n.y));
  // when the light goes on in the hall they fall back against the step behind them, one after the other, and pretend to sleep
  float z=clamp(uDead*1.9-iP.w*.9,0.,1.);z=z*z*(3.-2.*z);if(z>0.){float g=z*(.80+.22*iC.w-.22*floor(iC.w)+.10*sin(ph*3.))+.03*sin(uT*1.6+ph)*z,cg=cos(g),sg=sin(g);vec2 b=-uSn[fK].xy;float u=dot(p.xz,b)-.55,v=p.y,nu=dot(n.xz,b);p.xz+=b*(u*cg+v*sg-u);p.y=v*cg-u*sg;n.xz+=b*(nu*cg+n.y*sg-nu);n.y=n.y*cg-nu*sg;}
  vH=position.y;vP=iP.xyz+p+vec3(0.,y,0.);vN=n;vC=vec4(iC.rgb,iP.w);vec4 m=viewMatrix*vec4(vP,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const F = SHADE + /* glsl */`in vec3 vP,vN;in vec4 vC;in float vD,vH;flat in int fK;out vec4 o;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),c=vC.rgb,sp;float nv=clamp(dot(N,V),0.,1.),fr=pow(1.-nv,4.);
  c*=.90+.14*vn(vec2(atan(N.z,N.x)*3.+vC.w*50.,vH*9.));
  vec3 L=around(vP,N,max(0.,log2(vD/150.))),B=bulbs(vP,N,V,90.,fK,sp);float occ=mix(.32,1.,smoothstep(-.1,1.7,vH))*(.75+.25*smoothstep(1.35,1.75,vH)+.25*smoothstep(1.55,1.35,vH));
  // varnish: the string of lights above and the white strips of the track mirror in the round head
  vec3 R=reflect(-V,N);float up=smoothstep(.55,.95,R.y);vec3 col=c*(L*1.5+B*.62)*occ+sp*1.5*occ+(vec3(1.,.72,.42)*uBulb*.010*up+WHITE*uI.y*.05*exp(-pow((R.y+.12)*7.,2.)))*(.25+fr*2.);
  o=vec4(col,coc(vD));}`;
const lathe = (seg, pts) => { const g = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg); g.deleteAttribute('uv'); return g; };
const head = (n) => Array.from({ length: n + 1 }, (_, i) => { const a = -1.12 + (Math.PI / 2 + 1.12) * i / n; return [Math.max(0, Math.cos(a) * .45), 2.10 + Math.sin(a) * .45]; });
export class Pawns {
  constructor(d, S, own, W) {
    this.S = S; this.sets = []; let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647; this.free = [];
    S.forEach((s, k) => { const F_ = free(s), L = []; this.free.push(F_); for (let i = 0; i < ROWS; i++) for (let j = 0; j < s.seats; j++) { if (F_.some(([a, b]) => a === i && b === j)) continue; if (i > 2 && R() < .06) continue; const p = s.seat(i, j), w = s.i / d.n + (j - s.seats / 2) * 1.55 / d.lap * (s.r[0] * s.t[0] + s.r[1] * s.t[1]); L.push([[p[0] + (R() - .5) * .22, p[1], p[2] + (R() - .5) * .22, R()], [...COL[Math.floor(R() * 7.99)], k + Math.min(.9999, Math.max(0, w))]]); } this.sets.push(L); });
    this.u = { ...own, uCar: W.uCar, uDead: { value: 0 }, uYou: { value: new THREE.Vector4() }, uK: { value: 0 }, uDir: { value: S.map((s) => new THREE.Vector2(s.t[0], s.t[1])) } };
    const m = mat(V, F, this.u), make = (g, n) => { const q = new THREE.InstancedBufferGeometry(); q.index = g.index; q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); q.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); q.instanceCount = 0; return mesh(q, m, 3); };
    this.near = make(lathe(26, [[.001, 0], [.60, 0], [.645, .05], [.645, .17], [.60, .25], [.47, .33], [.37, .50], [.28, .84], [.225, 1.2], [.205, 1.40], [.30, 1.47], [.335, 1.53], [.31, 1.60], [.20, 1.66], ...head(12)]), 128);
    this.far = make(lathe(9, [[.60, 0], [.645, .15], [.40, .42], [.22, 1.3], [.31, 1.53], ...head(4)]), 512); this.you = make(this.near.geometry, 1); this.you.geometry.instanceCount = 1; this.you.visible = false; this.k = -2; this.pick(-1);
  }
  fill(o, L) { const a = o.geometry.attributes.iP, b = o.geometry.attributes.iC; L.forEach(([p, c], i) => { a.array.set(p, i * 4); b.array.set(c, i * 4); }); a.needsUpdate = b.needsUpdate = true; o.geometry.instanceCount = L.length; o.visible = L.length > 0; }
  // the stand somebody looks at gets the finely turned pawns
  pick(k) { if (k === this.k) return; this.k = k; this.fill(this.near, k < 0 ? [] : this.sets[k]); this.fill(this.far, this.sets.flatMap((L, i) => i === k ? [] : L)); }
  sit(k, i, j, y = 0, on = true) { this.you.visible = on; if (!on) return; const s = this.S[k], p = s.seat(i, j); this.fill(this.you, [[[p[0], p[1] + y, p[2], .5], [.62, .012, .016, k + s.i / 2048]]]); }
}
```

## 8. The cars

**`js/cars.js`**

```js
// Eight cars, seven centimetres long, and the light they drag behind them.
import * as THREE from 'three';
import { mat, mesh } from './world.js';
import { SHADE } from './boxes.js';
import { ATLAS } from './print.js';
import { CARS } from './track.js';
const PAINT = [[.012, .10, .38], [.62, .30, .015], [.70, .68, .62], [.02, .20, .12], [.55, .05, .015], [.02, .02, .025], [.09, .33, .42], [.60, .47, .05]], BAND = [[.70, .30, .02], [.02, .06, .20], [.02, .12, .40], [.75, .70, .55], [.80, .76, .66], [.70, .52, .10], [.80, .22, .03], [.03, .03, .035]];
const st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
function shape() {
  const P = [], M = [], ix = [], line = (L, u) => { let i = 0; while (i < L.length - 2 && u > L[i + 1][0]) i++; const [a, b] = [L[i], L[i + 1]]; return a[1] + (b[1] - a[1]) * st(a[0], b[0], u); };
  const deck = [[0, .34], [.05, .50], [.22, .70], [.36, .80], [.72, .94], [.93, .98], [1, .80]], nu = 54, nv = 30, half = (u) => 1.42 * (1 - .20 * (1 - st(0, .13, u)) - .10 * st(.90, 1, u)) * (1 - .035 * bump(u, .5, .16));
  const top = (u, v) => { const a = Math.abs(v), cab = st(.31, .47, u) * (1 - st(.60, .86, u)) * (1 - st(.42, .80, a)) * .60, f = bump(u, .20, .085) * bump(a, .80, .22) * .24 + bump(u, .79, .10) * bump(a, .82, .24) * .26; return line(deck, u) + cab + f; };
  const grid = (n, m, f, id) => { const b = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { P.push(...f(i / n, j / m)); M.push(id); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = b + i * (m + 1) + j; ix.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } };
  // one skin: up one side, over the top, down the other side
  grid(nu, nv, (u, w) => { const v = w * 2 - 1, a = Math.abs(v), k = .80, x = 3.5 - 7 * u, h = half(u), lo = .20 + .10 * (1 - st(0, .10, u)) + .16 * st(.9, 1, u); if (a < k) { const q = v / k; return [x, top(u, q * .985) - .10 * Math.abs(q) ** 9, q * h * .985]; } const q = (a - k) / (1 - k), e = top(u, .985) - .10; return [x, e + (lo - e) * q, Math.sign(v) * h * (.985 + .015 * Math.sin(Math.min(1, q * 1.5) * Math.PI))]; }, 0);
  for (const [u, s] of [[0, 1], [1, -1]]) { const b = P.length / 3, x = 3.5 - 7 * u + s * .001, h = half(u), lo = .20 + .10 * (1 - st(0, .10, u)) + .16 * st(.9, 1, u); for (let j = 0; j <= 16; j++) { const v = j / 8 - 1; P.push(x, top(u, v * .985) - .10 * Math.abs(v) ** 9, v * h * .985, x, lo, v * h * .985); M.push(0, 0); if (j) { const q = b + j * 2; ix.push(...(s > 0 ? [q - 2, q - 1, q, q, q - 1, q + 1] : [q - 2, q, q - 1, q, q + 1, q - 1])); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = [...g.attributes.normal.array], add = (q, x, y, z, id) => { q = q.toNonIndexed(); const a = q.attributes.position.array, n = q.attributes.normal.array, b = P.length / 3; for (let i = 0; i < a.length; i += 3) { P.push(a[i] + x, a[i + 1] + y, a[i + 2] + z); N.push(n[i], n[i + 1], n[i + 2]); M.push(id); ix.push(b + i / 3); } };
  for (const x of [2.10, -2.03]) for (const z of [-1.17, 1.17]) add(new THREE.CylinderGeometry(.55, .55, .58, 26).rotateX(Math.PI / 2), x, .55, z, 1);
  add(new THREE.BoxGeometry(.80, .06, 2.7).rotateZ(-.10), -3.22, 1.56, 0, 3); for (const z of [-1.36, 1.36]) add(new THREE.BoxGeometry(.92, .34, .05), -3.22, 1.50, z, 3); for (const z of [-.62, .62]) add(new THREE.BoxGeometry(.34, .62, .06), -3.12, 1.24, z, 3);
  const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('aM', new THREE.Float32BufferAttribute(M, 1)); G.setIndex(ix); G.instanceCount = CARS; return G;
}
const V = /* glsl */`in float aM;uniform vec4 uPos[${CARS}];uniform vec3 uTilt[${CARS}];out vec3 vP,vN,vL,vM;out float vD;flat out int fI;flat out float fM;
void main(){vec4 q=uPos[gl_InstanceID];vec3 e=uTilt[gl_InstanceID];float c=cos(q.w),s=sin(q.w);vec3 p=position,n=normal;vL=p;vM=n;fI=gl_InstanceID;fM=aM;if(aM<.5||aM>2.5){p.y+=p.z*e.x+p.x*e.y;n=normalize(vec3(n.x-n.y*e.y,n.y,n.z-n.y*e.x));}
  vP=q.xyz+vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);vN=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);vec4 m=viewMatrix*vec4(vP,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const F = SHADE + ATLAS + /* glsl */`uniform vec4 uCar[${CARS}],uPos[${CARS}];uniform vec3 uPaint[${CARS}],uBand[${CARS}];in vec3 vP,vN,vL,vM;in float vD;flat in int fI;flat in float fM;out vec4 o;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),R=reflect(-V,N),c=uPaint[fI],em=vec3(0.),sp;float gloss=1.,x=vL.x,y=vL.y,z=vL.z,az=abs(z),nv=clamp(dot(N,V),0.,1.),fr=.06+.94*pow(1.-nv,5.),on=uCar[fI].w,cc=cos(uPos[fI].w),ss=sin(uPos[fI].w);
  if(fM<.5){vec3 b=uBand[fI];
    if(vM.y>.35)c=mix(c,b,smoothstep(.36,.33,az)*(fI%3==0?1.:0.)+(fI%3==1?smoothstep(.10,.08,abs(az-.62)):0.));if(fI%3==2)c=mix(c,b,smoothstep(.03,-.03,x+1.1+az*.5)); 
    vec2 q=vec2(x+.15,(z-0.)*1.)/.62;if(vM.y>.6&&x>.95&&x<2.6){q=vec2(-(z),-(x-1.72))/.60;}else if(az>1.05&&y<.86){q=vec2((x+.10)*sign(z),(y-.55)*-1.)/.40;}else q=vec2(9.);
    if(max(abs(q.x),abs(q.y))<1.){vec4 t=numAt(float(fI),q*.5+.5);c=mix(c,mix(vec3(.80,.78,.72),vec3(.02),t.g),t.r);}
    // windows: everything of the cabin that is steep
    float cab=y-(.80+.14*smoothstep(1.2,-1.6,x));float win=smoothstep(.10,.16,cab)*(1.-smoothstep(.72,.84,vM.y)*smoothstep(.36,.44,cab))*step(-2.,x)*step(x,1.35)*step(az,1.12);win*=1.-smoothstep(.05,.03,abs(x+.32))*step(.55,az);c=mix(c,vec3(.006),win);gloss=mix(1.,1.8,win);
    // round the wheels it is black
    for(int i=0;i<2;i++){float e=length(vec2(x-(i==0?2.10:-2.03),y-.52));c=mix(c,vec3(.004),smoothstep(.69,.66,e)*step(1.,az));}
    c=mix(c,vec3(.010),smoothstep(.36,.32,y));if(x>3.35){c=mix(c,vec3(.008),step(y,.36)*step(az,.9));}
    float hl=smoothstep(.30,.24,length(vec2((z-sign(z)*.86)*.9,(x-3.02)*.62)))*step(.1,vM.x)*step(0.,vM.y+.2);c=mix(c,vec3(.02),hl);em+=hl*vec3(1.,.90,.70)*7.*on;
    float tl=smoothstep(.13,.10,abs(y-.74))*smoothstep(.36,.33,abs(az-.88))*step(x,-3.44);c=mix(c,vec3(.02,0.,0.),tl);em+=tl*vec3(1.,.05,.02)*5.*on;}
  else if(fM<1.5){float e=length(vec2(x-(x>0.?2.10:-2.03),y-.55));c=mix(vec3(.010),mix(vec3(.34),vec3(.03),step(.5,fract(atan(y-.55,x-(x>0.?2.10:-2.03))*.7958))),smoothstep(.34,.31,e)*step(.9,abs(vM.z)));gloss=.25;}
  else{c=uBand[fI];gloss=.7;}
  float occ=.45+.55*smoothstep(.1,.9,y);vec3 L=around(vP,N,max(0.,log2(vD/150.)));int k=-1;float bd=30.;for(int i=0;i<5;i++){float e=distance(uSp[i].xy,vP.xz);if(e<bd){bd=e;k=i;}}vec3 B=bulbs(vP,N,V,120.,k,sp);
  // what mirrors in the paint: both white strips, the bulbs of the stand, the lamp that plays the sun
  vec2 lat=vec2(-ss,cc);float side=abs(dot(R.xz,lat));vec3 env=WHITE*uI.y*(1.15*exp(-pow((R.y-.09)*9.,2.))*smoothstep(.35,.9,side)+.05);env+=vec3(1.,.70,.38)*uBulb*.05*smoothstep(.75,.95,R.y)*smoothstep(30.,14.,bd);env+=SUN*uI.w*1.6*smoothstep(.80,.98,dot(R,normalize(vec3(-.05,.12,1.))));env+=GOLD*uI.x*.006;
  vec3 col=c*(L*1.4+B*.55+WHITE*uI.y*.065*(1.-.6*abs(N.y)))*occ+(env*fr+sp*.8)*gloss*occ+em;o=vec4(col,coc(vD));}`;
// a thin band of light along the track, drawn after focusing, like the lamps
const TV = /* glsl */`in vec2 aU;in vec4 iT;uniform vec4 uCar[${CARS}];uniform vec2 uRes;uniform vec4 uP;out float vX,vE,vS,vA;out vec3 vL;out float vD;
vec3 pt(float s,float l,float h){vec4 q=road(s);return vec3(q.x-q.w*l,h,q.y+q.z*l);}
void main(){vec4 c=uCar[int(iT.x)];float len=c.z,u=aU.x,s=c.x+iT.w-u*u*len-step(.0001,u)*0.,l=c.y+iT.y;vec3 a=pt(s,l,iT.z),b=pt(s-.6-len*.006,l,iT.z);vec4 A=viewMatrix*vec4(a,1.),B=viewMatrix*vec4(b,1.);vD=-A.z;vec4 p=projectionMatrix*A,q=projectionMatrix*B;vec2 n=p.xy/p.w*uRes*.5,m=q.xy/q.w*uRes*.5,d=n-m;float L=length(d);d=L>1e-4?d/L:vec2(1.,0.);
  float px=projectionMatrix[1][1]*uRes.y*.5/max(vD,.01),co=abs(coc(vD))*uP.x,r0=.11*px,r=max(r0,.8),R=sqrt(r*r+co*co);vE=min(1.,r0/R*1.2)+.06*step(r0,1.);vS=smoothstep(1.,4.,co/r);
  bool white=iT.w>0.;float f=(1.-u)*(1.-u);vL=(white?vec3(1.,.80,.50)*.55:vec3(1.,.075,.03)*1.5)*f*c.w;vX=aU.y*1.6;vec2 e=vec2(-d.y,d.x)*aU.y*(R*1.6+1.);
  vec4 z=projectionMatrix*viewMatrix*vec4(pt(c.x+iT.w,l,iT.z),1.);vA=length(n-z.xy/z.w*uRes*.5)/(2.*co+2.);if(vD<.8||vD-(-B.z)>50.||z.w<.5&&u<.02){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=vec4((n+e)*2./uRes,0.,1.);}`;
const TF = /* glsl */`uniform sampler2D tDepth;uniform vec2 uRes,uNF;in float vX,vE,vS,vA,vD;in vec3 vL;out vec4 o;void main(){float z=texture(tDepth,gl_FragCoord.xy/uRes).r,d=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));float see=smoothstep(-1.2,-.1,d-vD+.002*vD);float g=mix(exp(-vX*vX*1.8),sqrt(max(0.,1.-vX*vX*.7)),vS);o=vec4(vL*g*vE*see*2.6*smoothstep(0.,1.,vA),0.);}`;
export class Cars {
  constructor(d, S, own, W, lamps) {
    this.d = d; this.W = W; this.lamps = lamps; const arr = (f) => ({ value: Array.from({ length: CARS }, (_, i) => f(i)) });
    // the speed follows the bends, and the table of times says where a car is
    const n = d.n, v = new Float32Array(n), ds = d.lap / n; for (let i = 0; i < n; i++) v[i] = Math.min(74, .92 / Math.sqrt(Math.abs(d.curve[i]) + 1e-5) * 6.2); for (let k = 0; k < 3; k++) { for (let i = 0; i < n * 2; i++) { const a = i % n, b = (i + 1) % n; v[b] = Math.min(v[b], Math.sqrt(v[a] ** 2 + 2 * 46 * ds)); } for (let i = n * 2; i > 0; i--) { const a = i % n, b = (i - 1 + n) % n; v[b] = Math.min(v[b], Math.sqrt(v[a] ** 2 + 2 * 70 * ds)); } } this.v = v; this.t = new Float32Array(n + 1); for (let i = 0; i < n; i++) this.t[i + 1] = this.t[i] + ds / v[i]; this.lapT = this.t[n];
    this.u = { ...own, uCar: W.uCar, uPos: arr(() => new THREE.Vector4()), uTilt: arr(() => new THREE.Vector3()), uPaint: arr((i) => new THREE.Vector3(...PAINT[i])), uBand: arr((i) => new THREE.Vector3(...BAND[i])) }; this.mesh = mesh(shape(), mat(V, F, this.u, { side: THREE.DoubleSide }), 4);
    const g = new THREE.InstancedBufferGeometry(), seg = 110, a = [], ix = [], I = []; for (let i = 0; i <= seg; i++) { a.push(i / seg, -1, i / seg, 1); if (i) { const q = i * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); } } for (let i = 0; i < CARS; i++) for (const z of [-.88, .88]) { I.push(i, z, .78, -3.4); I.push(i, z * .98, .62, 3.0); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((seg + 1) * 6), 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(a, 2)); g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(I), 4)); g.setIndex(ix); g.instanceCount = CARS * 4;
    this.trail = new THREE.Mesh(g, mat(TV, TF, { ...lamps.u, uCar: W.uCar }, { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); this.trail.frustumCulled = false; lamps.scene.add(this.trail); this.x = Array.from({ length: CARS }, () => ({ s: 0 })); this.o = {};
  }
  where(T) { T = (T % this.lapT + this.lapT) % this.lapT; let a = 0, b = this.d.n; while (b - a > 1) { const m = (a + b) >> 1; if (this.t[m] <= T) a = m; else b = m; } return (a + (T - this.t[a]) / (this.t[a + 1] - this.t[a])) / this.d.n * this.d.lap; }
  // time: the clock of the race, on: head lights and trails, eye: where somebody looks from
  tick(time, on, eye, go = 1) {
    const { d, o } = this, L = []; for (let i = 0; i < CARS; i++) { const lane = i % 2 ? 1.9 : -1.9, q = Math.floor(i / 2), T = time * (i % 2 ? 1 : .955) + q * this.lapT / 4 + (i % 2) * 1.7 + Math.sin(time * .11 + q * 1.9) * .55, s = this.where(T), k = Math.floor(s / d.lap * d.n) % d.n, v = this.v[k]; d.at(s, o); const nx = -o.tz, nz = o.tx, x = o.x + nx * lane, z = o.z + nz * lane, slide = -d.curve[(k + 6) % d.n] * v * .055, a = Math.atan2(o.tz, o.tx) + slide * .55; this.x[i] = { s, x, z, a, v };
      this.W.uCar.value[i].set(s, lane, 26 + v * 1.05 * go, on); this.u.uPos.value[i].set(x, .52, z, a); this.u.uTilt.value[i].set(d.curve[k] * v * .012, Math.sin(time * 31 + i) * .002, 0);
      const c = Math.cos(a), f = Math.sin(a); if (eye) for (const z_ of [-.86, .86]) { const px = x + c * 3.2 - f * z_, pz = z + f * 3.2 + c * z_, ex = eye.x - px, ey = eye.y - 1.1, ez = eye.z - pz, l = Math.hypot(ex, ey, ez), h = Math.max(0, (ex * c + ez * f) / l), up = Math.min(1, Math.max(0, ey / l)); const w = (.10 + 2.6 * h * h * h + .35 * up) * on; L.push({ x: px, y: 1.12, z: pz, r: .20, c: [1 * w, .88 * w, .66 * w] }); const bx = x - c * 3.55 - f * z_, bz = z - f * 3.55 + c * z_, e = Math.max(0, -(ex * c + ez * f) / l), y = (.15 + .9 * e + .3 * up) * on; L.push({ x: bx, y: 1.28, z: bz, r: .17, c: [1 * y, .05 * y, .02 * y] }); } }
    return L;
  }
}
```

## 9. Trees and room

**`js/trees.js`**

```js
// The wood is broccoli.
import * as THREE from 'three';
import { mat, mesh } from './world.js';
import { SHADE } from './boxes.js';
const V = /* glsl */`in float aB;in vec4 iP;in float iQ;out vec3 vP,vN,vL;out float vD,vB;void main(){float c=cos(iP.w),s=sin(iP.w);vec3 p=position*iP.z;vL=position;vB=aB;vP=vec3(iP.x+p.x*c-p.z*s,p.y,iP.y+p.x*s+p.z*c);vN=vec3(normal.x*c-normal.z*s,normal.y,normal.x*s+normal.z*c);vec4 m=viewMatrix*vec4(vP,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const F = SHADE + /* glsl */`in vec3 vP,vN,vL;in float vD,vB;out vec4 o;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),c;float near_=smoothstep(140.,40.,vD);
  if(vB>.5){vec3 q=vL*26.;float g=vn(q.xz+q.y*1.7)*.5+vn(q.xy*1.9+q.z)*.5;N=normalize(N+(vec3(vn(q.yz+3.),vn(q.zx+9.),vn(q.xy+5.))-.5)*1.1*near_);c=mix(vec3(.020,.070,.028),vec3(.075,.150,.050),g);c*=.55+.45*vB;}else{c=vec3(.33,.42,.20)*(.8+.3*vn(vec2(atan(vL.z,vL.x)*6.,vL.y*3.)));}
  vec3 L=around(vP,N,max(0.,log2(vD/150.)));float occ=mix(.25,1.,smoothstep(0.,.9,vL.y))*(vB>.5?.55+.45*(vB*2.-1.):.8);float rim=pow(1.-clamp(dot(N,V),0.,1.),2.);o=vec4(c*L*1.9*occ+c*rim*SUN*uI.w*1.2*poolAt(vP.xz,2.).w,coc(vD));if(any(isnan(o)))o=vec4(0.);}`;
export function trees(d) {
  let q = 5; const R = () => (q = q * 16807 % 2147483647) / 2147483647, P = [], N = [], B = [], ix = [];
  const blob = (x, y, z, r, n = 9, m = 6) => { const b = P.length / 3; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = i / m * 2.2, f = j / n * Math.PI * 2, nx = Math.sin(a) * Math.cos(f), ny = Math.cos(a), nz = Math.sin(a) * Math.sin(f), e = r * (1 + .10 * Math.sin(f * 5 + x * 9) * Math.sin(a * 4 + z * 7)); P.push(x + nx * e, y + ny * e, z + nz * e); N.push(nx, ny, nz); B.push(.5 + .5 * Math.min(1, Math.max(0.02, ny * .6 + .55))); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const k = b + i * (n + 1) + j; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } };
  const stem = (x0, y0, z0, x1, y1, z1, r0, r1) => { const b = P.length / 3, n = 7; for (const [x, y, z, r] of [[x0, y0, z0, r0], [x1, y1, z1, r1]]) for (let j = 0; j <= n; j++) { const f = j / n * Math.PI * 2; P.push(x + Math.cos(f) * r, y, z + Math.sin(f) * r); N.push(Math.cos(f), .2, Math.sin(f)); B.push(0); } for (let j = 0; j < n; j++) { const k = b + j; ix.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } };
  stem(0, 0, 0, 0, .52, 0, .17, .15); blob(0, .98, 0, .30); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3, r = .30 + R() * .05; stem(Math.cos(a) * .05, .34, Math.sin(a) * .05, Math.cos(a) * r, .72, Math.sin(a) * r, .08, .07); blob(Math.cos(a) * r, .80 + R() * .08, Math.sin(a) * r, .22 + R() * .04); } for (let i = 0; i < 7; i++) { const a = i * .8976, r = .50 + R() * .05; blob(Math.cos(a) * r, .64 + R() * .07, Math.sin(a) * r, .17 + R() * .04, 8, 5); }
  const T = d.get('tree'), n = T.length / 4, I = new Float32Array(n * 4); for (let i = 0; i < n; i++) I.set([T[i * 4] / 64, T[i * 4 + 1] / 64, T[i * 4 + 2] / 64, T[i * 4 + 3] / 64], i * 4);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 1)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(I, 4)); g.setIndex(ix); g.instanceCount = n; return [mesh(g, mat(V, F, d.own), 4), I];
}
```

**`js/room.js`**

```js
// What stands round the carpet: the wall with the lamp that plays the sunset, the door to the hall, the window; the fan that is a big wheel, and the torches.
import * as THREE from 'three';
import { mat, mesh } from './world.js';
import { SHADE } from './boxes.js';
export const SKY = [-75, 30, 37], FAN = { x: -168, z: 148, y: 29, R: 22, a: Math.atan2(104, -193) };
export const TORCH = [[-116, 172, .20, .9], [-214, 128, -.16, 2.1], [34, 186, -.22, 4.0]];
const WV = /* glsl */`out vec3 vP,vN;out float vD;void main(){vP=position;vN=normal;vec4 m=viewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const WF = /* glsl */`uniform vec4 uCat;in vec3 vP,vN;in float vD;out vec4 o;
float tri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
// a cat that sits and looks at the sunset; its tail beats time
float cat(vec2 p,float look){p/=1.32;float t=uT*.9,sw=sin(t)*.6+sin(t*2.3)*.25;float d=length((p-vec2(0.,7.))/vec2(8.6,10.5))*9.-9.;d=smin(d,length((p-vec2(0.,14.5))/vec2(5.4,8.5))*6.-6.,3.);vec2 h=p-vec2(look*1.5,24.6);d=smin(d,length(h/vec2(6.2,4.7))*5.4-5.4,1.2);
  float tw=max(0.,sin(uT*.7)-.93)*18.;for(float s=-1.;s<2.;s+=2.){vec2 q=vec2(h.x*s-look*s*.9,h.y);d=min(d,tri(q,vec2(.9,3.4),vec2(6.1,.9),vec2(5.7+(s>0.?tw:0.),9.2))-.35);}
  vec2 a=vec2(6.,2.),b=vec2(13.,1.9),c=vec2(18.5,4.6+sw*2.),e=vec2(20.4+sw*3.,11.5+sw*1.5);d=min(d,min(seg(p,a,b),min(seg(p,b,c),seg(p,c,e)))-1.25);return d*1.32;}
void main(){vec3 col;float hal=uHall;
  if(vN.z<-.5){vec2 p=vP.xy;
    // wallpaper of the seventies, only a little lighter than the night
    vec2 q=p/vec2(24.,30.);q.x+=.5*mod(floor(q.y),2.);vec2 f=(fract(q)-.5)*vec2(24.,30.);float r=length(f*vec2(1.,.86));float pat=.5+.5*cos(r*1.05);pat=mix(pat,.4,smoothstep(12.,13.,r));vec3 paper=mix(vec3(.17,.085,.055),vec3(.33,.19,.085),pat);
    vec3 L=vec3(.0100,.0098,.0190)+vec3(.0,.0,.004)*smoothstep(0.,180.,p.y);
    // the lamp on the floor throws a round sun: yellow in the middle, red at the rim, a thin bright edge
    vec2 s=(p-vec2(${SKY[0]}.,${SKY[1]}.))/vec2(1.,1.06);float d=length(s)/${SKY[2]}.;float in_=smoothstep(1.012,.985,d);vec3 sun=mix(vec3(1.,.52,.16)*1.5,vec3(1.,.20,.05)*1.15,smoothstep(.10,.92,d));sun=mix(sun,vec3(1.,.09,.10)*.95,smoothstep(.86,.97,d));sun+=vec3(1.,.72,.30)*1.3*smoothstep(.965,.985,d);sun*=1.12-.32*(s.y/${SKY[2]}.);
    sun*=smoothstep(-.5,.7,cat(p-vec2(${SKY[0]}.+uCat.x,0.),uCat.y));vec3 halo=vec3(1.,.17,.10)*.17*exp(-max(0.,d-1.)*1.9)+vec3(.55,.10,.24)*.050*exp(-max(0.,d-1.)*.62);
    L+=(sun*in_+halo)*uI.w*1.5;vec2 ey=(p-vec2(${SKY[0]}.+uCat.x+uCat.y*2.6,33.6))/1.32;float eye=smoothstep(1.35,.95,length(vec2((abs(ey.x)-2.5)*1.05,ey.y*1.5)))*smoothstep(.22,.42,abs(abs(ey.x)-2.5)+step(1.,uCat.z)*0.);
    float rail=step(p.y,10.);vec3 c=mix(paper,vec3(.62,.58,.52)*(.75+.25*smoothstep(8.2,9.6,p.y)),rail);
    // a socket that has heard everything
    vec2 k=p-vec2(12.,23.);float pl=smoothstep(.4,0.,max(abs(k.x),abs(k.y))-4.2);c=mix(c,vec3(.70,.67,.60),pl);c*=1.-pl*.8*smoothstep(.2,-.2,abs(length(k)-3.3)-.14);c*=1.-.96*smoothstep(.62,.5,min(length(k-vec2(1.,.2)),length(k+vec2(1.,-.2))));
    // the door to the hall, with its panes of frosted glass
    vec2 dq=p-vec2(112.,0.);float dx=abs(dq.x),door=step(dx,43.)*step(p.y,208.),frame=step(dx,49.)*step(p.y,214.)*(1.-door),lite=pane(dq,.35),glass=smoothstep(.3,-.3,dx-35.)*smoothstep(-.3,.3,p.y-58.)*smoothstep(.3,-.3,p.y-196.)*smoothstep(-.3,.3,dx-1.6)*smoothstep(-.3,.3,21.4-abs(mod(p.y-58.,46.)-23.));
    c=mix(c,vec3(.56,.52,.46),frame);if(door>.5){float ed=smoothstep(1.4,.2,abs(max(dx-32.,abs(p.y-29.)-19.)));c=vec3(.50,.47,.42)*(1.-.35*ed);c=mix(c,vec3(.10,.12,.17),glass);}
    L+=vec3(1.,.72,.40)*hal*.05*exp(-dx*.012-p.y*.004);col=c*L*2.;
    float fr=.80+.20*vn(p*1.7)+.10*vn(p*5.);col+=vec3(1.,.66,.31)*(hal*2.1*(.55+.65*smoothstep(40.,190.,p.y))*lite*fr)+vec3(.020,.022,.036)*glass*fr*(1.-hal);
    col+=vec3(1.,.74,.42)*hal*(3.*step(dx,42.4)*smoothstep(2.4,1.2,p.y)*(1.-.9*smoothstep(1.5,-1.5,who(vec2(dq.x-uWho.x,6.))))+1.5*(smoothstep(.5,.1,abs(dx-43.1))*step(p.y,208.)+smoothstep(.5,.1,abs(p.y-208.4))*step(dx,43.)));
    vec2 kn=p-vec2(75.,104.);col=mix(col,vec3(.05,.04,.03)*(1.+hal),smoothstep(2.8,2.3,length(kn)));col+=vec3(.55,1.,.35)*eye*uCat.z*1.6;
  }else if(vN.z>.5){vec2 p=vP.xy;vec3 L=vec3(.006,.008,.016);col=vec3(.20,.11,.08)*L*2.;
    // the window behind the stands: a clear night, a street lamp far away, two heavy curtains
    float wx=abs(p.x+60.);float in_=step(wx,112.)*step(3.,p.y)*step(p.y,232.);float bar=smoothstep(2.2,1.8,abs(mod(wx,56.)-0.))+smoothstep(2.,1.6,abs(mod(p.y+20.,78.)-39.));vec3 sky=mix(vec3(.050,.085,.21),vec3(.012,.022,.075),smoothstep(0.,210.,p.y));sky+=vec3(.5,.62,.9)*.9*smoothstep(12.,11.,length(p-vec2(18.,176.)))+vec3(.10,.15,.30)*exp(-length(p-vec2(18.,176.))*.018);sky*=.86+.14*vn(p*.02+uT*.01);
    float roof=30.+18.*step(.4,fract(p.x*.013))+10.*step(.5,fract(p.x*.031+.3));sky=mix(sky,vec3(.006,.008,.02),step(p.y,roof));float li=step(.93,h21(floor(p*vec2(.16,.13))))*step(p.y,roof-6.)*step(14.,p.y);sky+=vec3(1.,.62,.25)*.55*li;col=mix(col,sky*1.4*(1.-min(1.,bar)*.94),in_);
    float cu=smoothstep(70.,74.,wx)*step(wx,150.)*step(2.,p.y);float fold=.5+.5*cos(p.x*.62+sin(p.x*.13)*3.);col=mix(col,vec3(.055,.030,.075)*(.10+.5*fold*fold)*(.5+.5*smoothstep(150.,70.,wx)),cu);
  }else{vec2 p=vec2(vP.z,vP.y);vec2 q=p/vec2(24.,30.);q.x+=.5*mod(floor(q.y),2.);float pat=.5+.5*cos(length((fract(q)-.5)*vec2(24.,30.)*vec2(1.,.86))*1.05);col=mix(vec3(.17,.085,.055),vec3(.33,.19,.085),pat)*vec3(.0060,.0065,.0130)*2.;col=mix(col,vec3(.0030),step(p.y,10.));
    if(vN.x<0.){ // to the east an aquarium that nobody switched off
      vec2 a=(p-vec2(-60.,96.))/vec2(58.,30.);float d=max(abs(a.x),abs(a.y));vec3 w=mix(vec3(.02,.20,.30),vec3(.10,.62,.70),smoothstep(-1.,1.,a.y));w*=.72+.28*vn(a*vec2(5.,2.)+vec2(uT*.12,uT*.07));w+=vec3(.25,.55,.50)*pow(vn(vec2(a.x*7.+a.y*1.6+uT*.25,uT*.2)),4.)*smoothstep(-.6,1.,a.y)*1.6;
      for(int i=0;i<4;i++){float k=float(i),x=fract(uT*(.018+.007*k)+k*.37)*2.6-1.3,s=(i%2==0)?1.:-1.;vec2 f=(a-vec2(x*s,.45-.30*k+.08*sin(uT*.6+k*2.)))*vec2(58.*s,30.)/(4.2+k);float b=length(f*vec2(.62,1.25))-.62;b=min(b,max(abs(f.y)-(-f.x-.72)*.9,max(-f.x-1.5,f.x+.72)));w=mix(w,i==1?vec3(1.1,.30,.05):vec3(.01,.04,.06),smoothstep(.10,-.10,b));}
      w=mix(w,vec3(.02,.05,.03),min(1.,smoothstep(.12,-.12,a.y+.80-.12*vn(vec2(a.x*9.,1.)))+smoothstep(.09,.0,abs(a.x+.62+.05*sin(a.y*6.+uT*.8)))*step(a.y,.35)+smoothstep(.07,.0,abs(a.x-.70+.05*sin(a.y*5.+uT*.7)))*step(a.y,.05)));
      float on=.35+.65*uI.w+.0;on=.9*max(uI.x,.0);col=mix(col,w*1.25*on,smoothstep(1.,.985,d));col+=vec3(.03,.16,.20)*on*.55*exp(-max(0.,d-1.)*2.4)*step(1.,d);col=mix(col,vec3(.004),step(abs(p.x+60.),70.)*step(p.y,64.)*step(10.,p.y));
    }else{ // to the west the clock of the video recorder
      vec2 a=(p-vec2(-52.,62.))/vec2(30.,13.);float ca=smoothstep(1.01,.99,max(abs(a.x)*.72,abs(a.y)*.80));col=mix(col,vec3(.004,.004,.006),ca);vec2 g=vec2(-a.x*2.45+2.45,a.y);float dg=0.;for(int i=0;i<4;i++){int n=i==0?2:i==1?1:i==2?4:7;vec2 f=(g-vec2(.62+float(i)*1.06+(i>1?.48:0.),0.))/vec2(.40,.74);f.x-=f.y*.10;int m=n==2?93:n==1?36:n==4?46:37;// segments: top, upper left, upper right, middle, lower left, lower right, bottom
        for(int s=0;s<7;s++){bool on=((m>>s)&1)==1;vec2 c=s==0?vec2(0.,1.):s==1?vec2(-1.,.5):s==2?vec2(1.,.5):s==3?vec2(0.):s==4?vec2(-1.,-.5):s==5?vec2(1.,-.5):vec2(0.,-1.);vec2 h=(s==0||s==3||s==6)?vec2(.72,.07):vec2(.13,.36);vec2 e=abs(f-c)-h;if(on)dg=max(dg,smoothstep(.10,-.02,max(e.x,e.y)));}}
      float col_=step(.5,fract(uT*.5))*(smoothstep(.12,.05,length((g-vec2(2.45,.30))*vec2(1.,1.)))+smoothstep(.12,.05,length(g-vec2(2.45,-.30))));col+=vec3(1.,.055,.03)*(dg+col_)*2.2*max(uI.x,.25);col+=vec3(.20,.012,.006)*.30*uI.x*exp(-max(0.,max(abs(a.x)*.72,abs(a.y)*.80)-1.)*2.2)*(1.-ca);col=mix(col,vec3(.004),step(abs(p.x+52.),110.)*step(p.y,51.)*step(10.,p.y));
    }}
  o=vec4(col,coc(vD));}`;
const OV = /* glsl */`in float aM;in vec3 aO;uniform vec4 uFan;out vec3 vP,vN;out float vD;flat out float fM;
void main(){vec3 p=position,n=normal;float m0=floor(aM);fM=aM;if(m0==1.||m0==2.){float c=cos(uFan.w),s=sin(uFan.w);vec3 a=m0==2.?aO:p;a=vec3(a.x*c-a.y*s,a.x*s+a.y*c,a.z);if(m0==1.)n=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);p=m0==2.?a+p:a;p.y+=${FAN.y}.;}
  float c=cos(uFan.z),s=sin(uFan.z);if(m0<4.){p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+vec3(uFan.x,0.,uFan.y);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);}vP=p;vN=n;vec4 m=viewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const OF = SHADE + /* glsl */`in vec3 vP,vN;in float vD;flat in float fM;out vec4 o;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(dot(N,V)<0.)N=-N;float m=floor(fM),f=fract(fM);vec3 c=vec3(.10,.11,.12);if(m==2.)c=f<.2?vec3(.60,.10,.06):f<.45?vec3(.08,.28,.50):f<.7?vec3(.66,.46,.06):vec3(.10,.38,.20);if(m==1.&&f>.4)c=vec3(.16,.24,.26);if(m==4.)c=vec3(.42,.05,.03);if(m==5.)c=vec3(.30);
  vec3 L=around(vP,N,1.);L+=GOLD*uI.x*.05*(m<4.?1.:.2)*exp(-abs(length(vP-vec3(${FAN.x}.,${FAN.y}.,${FAN.z}.))-${FAN.R}.)*.16);L+=SUN*uI.w*.05*max(N.z,0.);o=vec4(c*L*1.8+pow(1.-min(1.,abs(dot(N,V))),4.)*L*.2,coc(vD));}`;
const BV = /* glsl */`in vec2 aU;in vec4 iB;in vec4 iD;uniform vec2 uRes;uniform vec4 uP;out vec2 vU;out float vD,vI;void main(){vec3 a=iB.xyz,d=normalize(iD.xyz),p=a+d*aU.x*iD.w;vec3 w=normalize(cross(d,cameraPosition-p));float r=1.9+aU.x*iD.w*.115;p+=w*aU.y*r*1.5;vec4 m=viewMatrix*vec4(p,1.);vD=-m.z;vU=aU;vI=iB.w*3.4/(r+5.);gl_Position=projectionMatrix*m;}`;
const BF = /* glsl */`uniform sampler2D tDepth;uniform vec2 uRes,uNF;in vec2 vU;in float vD,vI;out vec4 o;void main(){float z=texture(tDepth,gl_FragCoord.xy/uRes).r,d=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));float e=vU.y*1.5,g=exp(-e*e*1.9)*smoothstep(1.,.25,vU.x)*smoothstep(0.,.012,vU.x);g*=.86+.28*vn(vec2(vU.x*9.-uT*.05,vU.y*2.+uT*.03));o=vec4(vec3(.80,.90,1.)*g*vI*.42*smoothstep(-3.,1.,d-vD)*uI.x,0.);}`;
export function room(own, lamps) {
  const g = new THREE.BufferGeometry(), P = [], N = [], ix = [], wall = (a, b, c, d, n) => { const k = P.length / 3; for (const v of [a, b, c, d]) { P.push(...v); N.push(...n); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }, X = 480, Y = 262, S = 250, T = -330;
  wall([X, 0, S], [-X, 0, S], [-X, Y, S], [X, Y, S], [0, 0, -1]); wall([-X, 0, T], [X, 0, T], [X, Y, T], [-X, Y, T], [0, 0, 1]); wall([-X, 0, S], [-X, 0, T], [-X, Y, T], [-X, Y, S], [1, 0, 0]); wall([X, 0, T], [X, 0, S], [X, Y, S], [X, Y, T], [-1, 0, 0]); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(ix);
  const u = { ...own, uCat: { value: new THREE.Vector4(-17, 0, 0, 0) }, uFan: { value: new THREE.Vector4(FAN.x, FAN.z, FAN.a, 0) } };
  // the fan: its cage turns, the clothes pegs that hang on it stay upright
  const p = [], n = [], m = [], o = [], add = (q, id, org = [0, 0, 0], M = new THREE.Matrix4()) => { q.applyMatrix4(M); q = q.index ? q.toNonIndexed() : q; const a = q.attributes.position.array, b = q.attributes.normal.array; for (let i = 0; i < a.length; i++) { p.push(a[i]); n.push(b[i]); if (i % 3 === 0) { m.push(id); o.push(...org); } } }, R = FAN.R, V3 = THREE.Vector3;
  for (const z of [-3, 3]) { add(new THREE.TorusGeometry(R, .42, 6, 64), 1.1, [0, 0, 0], new THREE.Matrix4().makeTranslation(0, 0, z)); add(new THREE.TorusGeometry(R * .62, .2, 5, 48), 1.1, [0, 0, 0], new THREE.Matrix4().makeTranslation(0, 0, z * 1.4)); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; add(new THREE.CylinderGeometry(.16, .16, R - 3.4, 5), 1.1, [0, 0, 0], new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(0, (R + 3.4) / 2, z * 1.4))); } add(new THREE.CylinderGeometry(3.7, 3.7, .8, 28), 1.6, [0, 0, 0], new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, z * 1.5)); }
  for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(1, 16, 8), 1.6, [0, 0, 0], new THREE.Matrix4().makeRotationZ(i * Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, 10.5, 0)).multiply(new THREE.Matrix4().makeRotationY(.5)).multiply(new THREE.Matrix4().makeScale(5.2, 8.4, .25)));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = [Math.cos(a) * R, Math.sin(a) * R, 0]; for (const s of [-1, 1]) add(new THREE.BoxGeometry(.95, 7.2, 1.0), 2 + (i % 4) * .25 + .1, c, new THREE.Matrix4().makeRotationZ(s * .075).setPosition(s * .75, -3.0, 0)); }
  add(new THREE.CylinderGeometry(1.1, 1.4, FAN.y - 3, 14), 3.1, [0, 0, 0], new THREE.Matrix4().makeTranslation(0, (FAN.y - 1) / 2, -6)); add(new THREE.CylinderGeometry(3.6, 4, 9, 20), 3.1, [0, 0, 0], new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, FAN.y, -7.5)); add(new THREE.CylinderGeometry(12.5, 13.5, 2.2, 40), 3.1, [0, 0, 0], new THREE.Matrix4().makeTranslation(0, 1.1, -5));
  this_torches(add); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('aM', new THREE.Float32BufferAttribute(m, 1)); G.setAttribute('aO', new THREE.Float32BufferAttribute(o, 3));
  // three beams, drawn after focusing
  const b = new THREE.InstancedBufferGeometry(), au = [], bi = []; for (let i = 0; i <= 12; i++) { au.push(i / 12, -1, i / 12, 1); if (i) { const k = i * 2; bi.push(k - 2, k - 1, k, k, k - 1, k + 1); } } b.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(26 * 3), 3)); b.setAttribute('aU', new THREE.Float32BufferAttribute(au, 2)); b.setIndex(bi); const iB = new Float32Array(TORCH.length * 4), iD = new Float32Array(TORCH.length * 4); TORCH.forEach(([x, z], i) => iB.set([x, 11.4, z, 1], i * 4)); b.setAttribute('iB', new THREE.InstancedBufferAttribute(iB, 4)); const D = new THREE.InstancedBufferAttribute(iD, 4); b.setAttribute('iD', D); b.instanceCount = TORCH.length;
  const beam = new THREE.Mesh(b, mat(BV, BF, { ...lamps.u }, { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); beam.frustumCulled = false; lamps.scene.add(beam);
  const ca = Math.cos(FAN.a), sa = Math.sin(FAN.a), HUE = [[1, .62, .22], [1, .24, .14], [.35, .72, 1], [.55, 1, .45]];
  return { u, beam, walls: mesh(g, mat(WV, WF, u, { side: THREE.DoubleSide }), 0), things: mesh(G, mat(OV, OF, u, { side: THREE.DoubleSide }), 4),
    tick(t, L, on) { const w = u.uFan.value.w = t * .16; for (let i = 0; i < 36; i++) { const a = w + i / 36 * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R, z = 3.4, h = HUE[Math.floor(i / 3) % 4], f = on * (.7 + .5 * Math.sin(t * 2.2 - i * .52)); L.push({ x: x * ca + z * sa + FAN.x, y: y + FAN.y, z: -x * sa + z * ca + FAN.z, r: .5, c: h.map((v) => v * f * 1.4) }); } for (let i = 0; i < 24; i++) { const a = w + (i % 8) / 8 * Math.PI * 2, q = R * (.38 + .2 * Math.floor(i / 8)), x = Math.cos(a) * q, y = Math.sin(a) * q, z = 4.6; L.push({ x: x * ca + z * sa + FAN.x, y: y + FAN.y, z: -x * sa + z * ca + FAN.z, r: .4, c: [1 * on, .66 * on, .28 * on].map((v) => v * .8) }); }
      TORCH.forEach(([x, z, tilt, ph], i) => { const a = Math.sin(t * .21 + ph) * .34 + tilt, b_ = Math.sin(t * .17 + ph * 1.7) * .22 - .05; iD.set([Math.sin(a), Math.cos(a), b_, 190], i * 4); L.push({ x, y: 11.6, z, r: 1.3, c: [.8 * on, .9 * on, 1 * on].map((v) => v * 1.1) }); }); D.needsUpdate = true; } };
}
function this_torches(add) { for (const [x, z] of TORCH) { const M = (y) => new THREE.Matrix4().makeTranslation(x, y, z); add(new THREE.CylinderGeometry(1.7, 1.7, 8, 20), 4, [0, 0, 0], M(4)); add(new THREE.CylinderGeometry(2.5, 1.7, 2.6, 20), 4, [0, 0, 0], M(9.3)); add(new THREE.CylinderGeometry(2.6, 2.6, .9, 20), 5, [0, 0, 0], M(11)); } }
```

## 10. The red pen

The same ribbon writes the name and circles the stands. The name lies in a plane just in front of the first picture (`uAt`), so the camera goes through it; it fades between X = .10 and .34.

**`js/pen.js`**

```js
// A red felt pen: it writes the name over the satellite picture, and circles the stands.
import * as THREE from 'three';
import { mat } from './world.js';
const V = /* glsl */`in vec3 aA,aB,aC;in vec4 aU;uniform vec2 uRes;uniform mat4 uAt;uniform vec4 uShow[8];uniform float uWide;out vec4 vU;out float vR,vO;
vec4 put(vec3 p){return aU.w<2.5?uAt*vec4(p,1.):vec4(p,1.);}
void main(){int k=int(aU.w+.5);vec4 a=projectionMatrix*viewMatrix*put(aA),b=projectionMatrix*viewMatrix*put(aB),c=projectionMatrix*viewMatrix*put(aC);vec4 s=uShow[min(k,7)];vO=s.y;if(b.w<2.||s.x<=0.||s.y<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 A=a.xy/a.w*uRes*.5,B=b.xy/b.w*uRes*.5,C=c.xy/c.w*uRes*.5,d=C-A;float l=length(d);d=l>1e-4?d/l:vec2(1.,0.);
  // width: in centimetres for the name, in parts of the window for the circles
  float px=projectionMatrix[1][1]*uRes.y*.5/b.w,w=k<3?uWide*px:s.z*uRes.y;w=max(w,1.2);vR=w;float cap=aU.z;vec2 q=B+vec2(-d.y,d.x)*aU.x*(w+1.)+d*cap*(w+1.);vU=vec4(aU.x*(w+1.)/w,cap*(w+1.)/w,aU.y,s.x);gl_Position=vec4(q*2./uRes,0.,1.);}`;
const F = /* glsl */`uniform vec4 uInk;in vec4 vU;in float vR,vO;out vec4 o;
void main(){float left=(vU.w-vU.z)*60.;if(left<-1.)discard;vec2 q=vec2(vU.x,vU.y);if(left<0.)q.y=max(q.y,-left);float r=length(q),n=vn(vec2(vU.z*420.,vU.x*2.+7.)),e=1.-r-.10*(n-.5)*smoothstep(3.,8.,vR),aa=1.2/vR;float a=smoothstep(-aa*.5,aa*.7,e);
  // the ink runs in stripes along the stroke, and gathers at its sides
  float st=vn(vec2(vU.z*60.,vU.x*5.))*.6+vn(vec2(vU.z*260.,vU.x*11.))*.4;vec3 c=uInk.rgb*(.80+.34*st)*(1.+.22*smoothstep(.55,1.,r));o=vec4(c,a*vO*uInk.w*(.90+.10*st));}`;
export class Pen {
  constructor(d) {
    const P = d.get('pen'); let o = 0; this.name = d.pen.map((n) => { const L = []; for (let i = 0; i < n; i++, o++) L.push([P[o * 2] / 32000, -P[o * 2 + 1] / 32000, 0]); return L; });
    const show = Array.from({ length: 8 }, () => new THREE.Vector4(0, 1, .0045, 0)); this.show = show; this.u = { uRes: { value: new THREE.Vector2() }, uAt: { value: new THREE.Matrix4() }, uShow: { value: show }, uWide: { value: 3 }, uInk: { value: new THREE.Vector4(.80, .010, .014, .97) } };
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat(V, F, this.u, { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.lens = this.name.map((L) => L.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0)); this.make([]);
  }
  // the name is stroke 0 to 2, the circles are stroke 3 to 7
  make(loops) {
    const A = [], B = [], C = [], U = [], ix = []; [...this.name, ...loops].forEach((L, k) => { if (!L.length) return; let s = 0; const T = []; L.forEach((p, i) => { if (i) s += Math.hypot(...p.map((v, j) => v - L[i - 1][j])); T.push(s); }); const n = L.length, put = (i, cap) => { const a = L[Math.max(0, i - 1)], b = L[i], c = L[Math.min(n - 1, i + 1)]; for (const e of [-1, 1]) { A.push(...a); B.push(...b); C.push(...c); U.push(e, T[i] / s, cap, k); } }, q = B.length / 3; put(0, -1); for (let i = 0; i < n; i++) put(i, 0); put(n - 1, 1); for (let i = 1; i < n + 2; i++) { const b = q + i * 2; ix.push(b - 2, b - 1, b, b, b - 1, b + 1); } });
    const g = this.mesh.geometry; g.dispose(); const f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(B, 3)); g.setAttribute('aA', f(A, 3)); g.setAttribute('aB', f(B, 3)); g.setAttribute('aC', f(C, 3)); g.setAttribute('aU', f(U, 4)); g.setIndex(ix);
  }
  // how far the name is written: t from 0 to 1 over its three strokes, with the pauses of a hand
  write(t) { const l = this.lens, w = [l[0], .20, .16], sum = w.reduce((a, b) => a + b, 0) + .24; let x = t * sum; for (let k = 0; k < 3; k++) { this.show[k].x = Math.max(0, Math.min(1.02, x / w[k] * 1.02)); x -= w[k] + .12; } }
}
// a loop drawn by hand round a set of points: the outline, widened, softened, not quite closed
export function loop(pts, grow, seed) {
  const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (Q) => { const h = []; for (const p of Q) { while (h.length > 1) { const [a, b] = h.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 0) h.pop(); else break; } h.push(p); } h.pop(); return h; }; let H = [...half(P), ...half([...P].reverse())];
  const c = H.reduce((a, p) => [a[0] + p[0] / H.length, a[1] + p[1] / H.length], [0, 0]); H = H.map((p, i) => { const a = H[(i + H.length - 1) % H.length], b = H[(i + 1) % H.length], e = (u, v) => { const x = v[1] - u[1], y = u[0] - v[0], l = Math.hypot(x, y); return [x / l, y / l]; }, n = e(a, p), m = e(p, b), k = 1 + n[0] * m[0] + n[1] * m[1]; return [p[0] + (n[0] + m[0]) / k * grow, p[1] + (n[1] + m[1]) / k * grow]; });
  for (let r = 0; r < 4; r++) H = H.flatMap((p, i) => { const q = H[(i + 1) % H.length]; return [[p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]]; });
  const n = 150, len = [0]; H.forEach((p, i) => { const q = H[(i + 1) % H.length]; len.push(len[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }); const all = len[H.length], at = (s) => { s = (s % all + all) % all; let i = 0; while (len[i + 1] < s) i++; const p = H[i], q = H[(i + 1) % H.length], k = (s - len[i]) / (len[i + 1] - len[i]); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  let s0 = 0, best = -1e9; H.forEach((p, i) => { const v = p[1] - (p[0] - c[0]) * .9; if (v > best) { best = v; s0 = len[i]; } }); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = at(s0 - all * (t * 1.10 - .02)), a = t * 6.283, w = grow * (.34 * Math.sin(a * 1.3 + seed) + .20 * Math.sin(a * 2.7 + seed * 2.1)) + (t - .5) * grow * .85, x = p[0] - c[0], y = p[1] - c[1], l = Math.hypot(x, y); return [p[0] + x / l * w, p[1] + y / l * w]; });
}
```

## 11. The camera

**`js/pose.js`**

```js
// Where the camera is, from the ceiling to the seat, in one single movement. 0: the sky, 1: the circuit, 2: a stand, 3: a seat.
import { STEP } from './stands.js';
const RAD = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
const back = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)]; // from the target to the camera
export const axes = (yaw, pitch) => { const b = back(yaw, pitch), r = [Math.cos(yaw), 0, -Math.sin(yaw)]; return { r, u: [b[1] * r[2] - b[2] * r[1], b[2] * r[0] - b[0] * r[2], b[0] * r[1] - b[1] * r[0]], b }; };
const orbit = (T, D, yaw, pitch) => { const b = back(yaw, pitch); return [T[0] + b[0] * D, T[1] + b[1] * D, T[2] + b[2] * D]; };
const look = (p, t) => { const x = t[0] - p[0], y = t[1] - p[1], z = t[2] - p[2]; return [Math.atan2(-x, -z), Math.atan2(y, Math.hypot(x, z))]; };
const turn = (a, b, t) => { let d = b - a; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); return a + d * t; };
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
// the point and the distance from which a set of points fills a part of the window: rect in parts, y downwards
export function fit(P, yaw, pitch, fov, asp, [x0, y0, x1, y1], keep) {
  const { r, u, b } = axes(yaw, pitch), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], tf = Math.tan(fov * RAD / 2); let T = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length, a[2] + p[2] / P.length], [0, 0, 0]), D = 100;
  for (let i = 0; i < 40; i++) { let a = 9, c = -9, e = 9, f = -9; for (const p of P) { const q = [p[0] - T[0], p[1] - T[1], p[2] - T[2]], z = Math.max(1, D - dot(q, b)), X = dot(q, r) / z / tf / asp, Y = dot(q, u) / z / tf; a = Math.min(a, X); c = Math.max(c, X); e = Math.min(e, Y); f = Math.max(f, Y); } const k = Math.max((c - a) / 2 / (x1 - x0), (f - e) / 2 / (y1 - y0)), dx = (a + c) / 2 - (x0 + x1 - 1), dy = (e + f) / 2 - (1 - y0 - y1); D *= mix(1, k, .7); const m = D * tf * .8; T = T.map((v, j) => v + r[j] * dx * asp * m + u[j] * dy * m); }
  return { T, D, yaw, pitch, p: orbit(T, D, yaw, pitch) };
}
export class Path {
  constructor(d, S_) { this.d = d; this.S = S_; }
  corners(s, front = 0) { const L = []; for (const a of [-1, 1]) for (const [y, b] of [[0, -1.5], [13.5, -1.8], [13.5, 17], [3, 17]].slice(0, front || 4)) L.push(s.at(a * (s.w / 2 + .6), y, b)); return L; }
  size(W, H) {
    const asp = this.asp = W / H, tall = this.tall = asp < .86, all = this.S.flatMap((s) => this.corners(s)); this.H = H;
    this.sky = tall ? { T: [18, 0, -24], D: Math.max(1040, 345 / asp / 2 / Math.tan(17.5 * RAD)), yaw: Math.PI / 2, pitch: -89.9 * RAD, fov: 35 } : { T: [-38, 0, -2], D: 640 * Math.max(1, 1.5 / asp) * Math.min(1, Math.max(.76, 1.79 / asp)), yaw: 0, pitch: -88.5 * RAD, fov: 35 };
    const y1 = tall ? 62 * RAD : 7 * RAD, w = 35; this.high = { ...fit(all, y1, (tall ? -46 : -40) * RAD, w, asp, tall ? [.05, .105, .95, .105 + Math.max(.20, (H - 172 - (H > 740 ? 290 : 240)) / H - .105)] : [.07, .20, .93, .66]), fov: w };
    this.front = this.S.map((s) => { const f = tall ? 46 : 40, q = fit(this.corners(s, 2), s.yaw, -8.5 * RAD, f, asp, tall ? [-.10, .22, 1.10, .62] : H < 500 ? [.17, .05, .87, .70] : [.12, .075, .88, .80]); return { ...q, fov: f }; });
  }
  seat(k, i, j) { const s = this.S[k], p = s.seat(i, j), eye = [p[0] + s.n[0] * .25, p[1] + 2.10, p[2] + s.n[1] * .25], [yaw] = look(eye, this.tall ? [-84, 0, 250] : [-134, 0, 250]); return { p: eye, yaw, pitch: (this.tall ? -13 : -12) * RAD, fov: this.tall ? 66 : 53, F: 13 + i * STEP + 1.3 }; }
  // x: 0 to 3, k: which stand, [i, j]: which seat
  at(x, k, i, j) {
    const o = { shift: 0 }, leg = Math.min(2, Math.floor(x)), e = ease(x - leg), { sky: A, high: B } = this, H = this.H;
    if (leg === 0) {
      const D = Math.exp(mix(Math.log(A.D), Math.log(B.D), e)), g = (D - B.D) / (A.D - B.D), T = mix3(B.T, A.T, g), a = S(.30, 1, e); o.yaw = mix(A.yaw, B.yaw, S(.12, 1, e)); o.pitch = mix(A.pitch, B.pitch, a); o.p = orbit(T, D, o.yaw, o.pitch); o.fov = mix(A.fov, B.fov, e); o.F = D; o.K = 1.5 * S(.45, 1, e); o.R = .017 * S(.45, 1, e); o.e = mix(1.12, .92, e); o.g = mix(.16, .13, e); o.moon = mix(1, 2.6, S(.4, 1, e)); o.sun = 0;
    } else if (leg === 1) {
      const C = this.front[k], s = this.S[k], c0 = s.i / this.d.n * this.d.lap, t = {}; const G = (ds, y) => { this.d.at(c0 + ds, t); return [t.x + s.n[0] * 5.5, y, t.z + s.n[1] * 5.5]; }, P = [B.p, G(-104, 20), G(-42, 9.2), C.p], Kn = [0, .50, .77, 1], V = P.map((q, n) => q.map((v, j) => n === 0 ? (P[1][j] - v) / .50 * .75 : n === 3 ? (v - P[2][j]) / .23 * .55 : (P[n + 1][j] - P[n - 1][j]) / (Kn[n + 1] - Kn[n - 1]))); for (const n of [1, 2]) { const a = (P[n][1] - P[n - 1][1]) / (Kn[n] - Kn[n - 1]), b = (P[n + 1][1] - P[n][1]) / (Kn[n + 1] - Kn[n]); V[n][1] = a * b <= 0 ? 0 : 2 * a * b / (a + b); }
      const pos = (e) => { let n = 0; while (n < 2 && e > Kn[n + 1]) n++; const h = Kn[n + 1] - Kn[n], u = (e - Kn[n]) / h, u2 = u * u, u3 = u2 * u, q = [0, 1, 2].map((j) => (2 * u3 - 3 * u2 + 1) * P[n][j] + (u3 - 2 * u2 + u) * h * V[n][j] + (3 * u2 - 2 * u3) * P[n + 1][j] + (u3 - u2) * h * V[n + 1][j]); return q; }; o.p = pos(e);
      // it turns into the direction of the race while it dives, looks along the track, then at the stand
      const h5 = look(pos(.5), G(10, 3)), ahead = G(mix(-40, 60, Math.max(e, .5)), 3), h = look(o.p, ahead), q = S(.5, .72, e), w1 = ease((e + .02) / .60), w2 = ease((e - .50) / .5), yb = turn(h5[0], h[0], q), pb = mix(h5[1], h[1], q); o.yaw = turn(turn(B.yaw, yb, w1), C.yaw, w2); o.pitch = mix(mix(B.pitch, pb, w1), C.pitch, w2);
      o.fov = mix(mix(B.fov, 50, S(.1, .6, e)), C.fov, S(.6, 1, e)); const F = Math.min(B.D, Math.hypot(ahead[0] - o.p[0], ahead[1] - o.p[1], ahead[2] - o.p[2])); o.F = mix(mix(B.D, F, w1), C.D + 5, w2); o.K = mix(1.5, 1.05, e); o.R = mix(.017, .023, e); o.e = mix(.92, .66, S(.45, 1, e)); o.g = mix(.13, .085, S(.4, 1, e)); o.moon = 2.6; o.sun = 0;
    } else {
      const C = this.front[k], E = this.seat(k, i, j), s = this.S[k]; const lift = Math.sin(Math.PI * e) * .9, go = S(.0, 1, e); o.p = mix3(C.p, E.p, mix(e, go, .5)); o.p[1] += lift; let yw = E.yaw - C.yaw; yw -= Math.PI * 2 * Math.ceil(yw / (Math.PI * 2)); o.yaw = C.yaw + yw * S(.02, .97, e); o.pitch = mix(C.pitch, E.pitch, S(.1, .8, e)); o.fov = mix(C.fov, E.fov, e); o.F = mix(C.D + 5, E.F, S(.1, .8, e)); o.K = mix(1.05, .50, S(.3, 1, e)); o.R = mix(.023, .020, e); o.e = mix(.66, .95, S(.25, .9, e)); o.g = mix(.085, .12, e); o.moon = mix(2.6, 1.6, e); o.sun = S(.15, .7, e);
    }
    return o;
  }
}
```

`fit()` computes every distance from the window: the five stands fill what the title and, on a phone, the list leave free. When the window changes, everything that depends on it is computed again:

```js
function size(force) {
  const p = $$('#probe i'), hh = p[0].offsetHeight, l = Math.max(hh, p[1].offsetHeight), w = root.clientWidth; if (!force && w === vw && hh === vh && l === lh) return; vw = w; vh = hh; lh = l; tall = vw / vh < .86; body.classList.toggle('tall', tall);
  const dpr = Q.get('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, 2, Math.sqrt((tall ? 1.6e6 : 3.3e6) / (vw * lh))) * fine; r.setPixelRatio(dpr); r.setSize(vw, lh, false); lens.size(Math.round(vw * dpr), Math.round(lh * dpr)); cam.aspect = vw / lh; path.size(vw, lh); pen.u.uRes.value.set(vw * dpr, lh * dpr);
  // the name lies across the first picture, whatever its shape
  const A = path.sky, { r: R_, u: up, b } = axes(A.yaw, A.pitch), wide = 2 * A.D * Math.tan(A.fov * Math.PI / 360) * vw / lh, s = Math.min(wide * (tall ? .88 : .64), 520), c = A.T.map((v, j) => v + b[j] * 30 + up[j] * s * (tall ? .02 : .045) + R_[j] * s * (tall ? 0 : .035)); pen.u.uAt.value.set(R_[0] * s, up[0] * s, b[0], c[0], R_[1] * s, up[1] * s, b[1], c[1], R_[2] * s, up[2] * s, b[2], c[2], 0, 0, 0, 1); pen.u.uWide.value = s * .0092;
  const H = path.high, a = axes(H.yaw, H.pitch), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; loops = ST.map((s, i) => { const o = s.at(0, 6, 7), L = path.corners(s).map((p) => { const q = p.map((v, j) => v - o[j]); return [dot(q, a.r), dot(q, a.u)]; }); return loop(L, 2.2, i * 2.3 + 1).map(([x, y]) => o.map((v, j) => v + a.r[j] * x + a.u[j] * y + a.b[j] * 9)); }); pen.make(loops);
}
```

## 12. The lens

**`js/lens.js`**

```js
// The lens: what is not sharp becomes soft, bright things glow, and the night gets its contrast.
import * as THREE from 'three';
const Q = /* glsl */`precision highp float;out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,0.,1.);}`;
const H = 'precision highp float;in vec2 u;out vec4 o;';
const HALF = H + `uniform sampler2D t;uniform vec2 px;void main(){vec4 a=texture(t,u+px*vec2(-.5,-.5)),b=texture(t,u+px*vec2(.5,-.5)),c=texture(t,u+px*vec2(-.5,.5)),d=texture(t,u+px*vec2(.5,.5));vec4 k=1./(1.+vec4(max(a.r,a.g),max(b.r,b.g),max(c.r,c.g),max(d.r,d.g)));o=(a*k.x+b*k.y+c*k.z+d*k.w)/dot(k,vec4(1.));if(any(isnan(o)))o=vec4(0.);}`;
// a disc of 44 samples: what lies behind may not run over what lies in front, and what is too near spills over everything
const SOFT = H + `uniform sampler2D t;uniform vec2 px;uniform float R,lod;const int N=44;void main(){vec4 c=texture(t,u);float cs=abs(c.a)*R,sp=0.;vec3 col=c.rgb;float tot=1.;for(int i=0;i<N;i++){float rad=sqrt((float(i)+.7)/float(N))*R,a=float(i)*2.399963;vec4 s=textureLod(t,u+vec2(cos(a),sin(a))*rad*px,lod);float ss=abs(s.a)*R;if(s.a>c.a)ss=min(ss,cs*2.);float m=smoothstep(rad-1.2,rad+1.2,ss);col+=mix(col/tot,s.rgb,m);tot+=1.;sp+=m*step(s.a,c.a-.04);}o=vec4(col/tot,sp/float(N));}`;
const JOIN = H + `uniform sampler2D t,b;uniform float R;void main(){vec4 a=texture(t,u),s=texture(b,u);float k=max(smoothstep(.35,1.6,abs(a.a)*R),smoothstep(.02,.35,s.a)*step(.6,R));vec3 c=mix(a.rgb,s.rgb,k);if(any(isnan(c))||any(isinf(c)))c=vec3(0.);o=vec4(c,1.);}`;
const DOWN = H + `uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=texture(t,u).rgb*.25,a=vec3(0.),b=vec3(0.);for(int i=0;i<4;i++){vec2 k=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);a+=texture(t,u+k*px).rgb;b+=texture(t,u+k.x*vec2(k.y<0.?1.:0.,k.y<0.?0.:1.)*2.*px).rgb;}c+=a*.125+b*.0625;if(first>.5){float m=max(c.r,max(c.g,c.b));c*=min(1.,14./max(m,1e-4));}o=vec4(c,1.);}`;
const UP = H + `uniform sampler2D t,s;uniform vec2 px;uniform float k;void main(){vec3 c=texture(t,u).rgb*4.;for(int i=0;i<4;i++){vec2 q=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);c+=texture(t,u+q*px).rgb+texture(t,u+q.x*vec2(q.y<0.?1.:0.,q.y<0.?0.:1.)*px).rgb*2.;}o=vec4(texture(s,u).rgb+c/16.*k,1.);}`;
const OUT = H + `uniform sampler2D t,g;uniform vec4 uG;uniform vec3 uK;uniform float T,asp;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 c=texture(t,u).rgb+texture(g,u).rgb*uG.x;vec2 q=(u-.5)*vec2(asp,1.)/max(1.,asp*.62);c*=mix(1.,smoothstep(1.02,.18,length(q)),uG.y);c*=uG.z;c=mix(vec3(dot(c,vec3(.25,.6,.15))),c,uK.x);c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(u*917.+fract(T))-.5)*uG.w;c*=uK.y;o=vec4(c,1.);}`;
export class Lens {
  constructor(r) {
    this.r = r; this.cam = new THREE.Camera(); this.s = new THREE.Scene(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.s.add(this.q);
    const m = (f, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: Q, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }), v = (x = null) => ({ value: x }), v2 = () => v(new THREE.Vector2());
    this.half = m(HALF, { t: v(), px: v2() }); this.soft = m(SOFT, { t: v(), px: v2(), R: v(10), lod: v(1) }); this.join = m(JOIN, { t: v(), b: v(), R: v(10) }); this.down = m(DOWN, { t: v(), px: v2(), first: v(0) }); this.up = m(UP, { t: v(), s: v(), px: v2(), k: v(1) }); this.out = m(OUT, { t: v(), g: v(), uG: v(new THREE.Vector4(.16, .5, 1.2, .02)), uK: v(new THREE.Vector3(1.06, 1, 0)), T: v(0), asp: v(1) });
    this.L = []; this.R = 0;
  }
  size(w, h) {
    for (const x of [this.main, this.full, this.a, this.b, ...this.L]) if (x) { x.dispose(); x.up?.dispose(); } const rt = (W, H_, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W)), Math.max(2, Math.round(H_)), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    this.w = w; this.h = h; const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); dt.minFilter = dt.magFilter = THREE.NearestFilter; this.main = rt(w, h, { depthBuffer: true, samples: 4, depthTexture: dt }); this.full = rt(w, h); this.a = rt(w / 2, h / 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.b = rt(w / 2, h / 2); this.L = []; let k = 2; for (let i = 0; i < 6; i++) { this.L.push(rt(w / k, h / k)); this.L[i].up = rt(w / k, h / k); k *= 2; }
    this.out.uniforms.asp.value = w / h;
  }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  // R: the largest blur, in points of the full picture
  draw(R, lamps, cam, glow = 1) {
    const { r } = this, U = (m) => m.uniforms; this.R = R;
    if (R > .6) { U(this.half).t.value = this.main.texture; U(this.half).px.value.set(1 / this.w, 1 / this.h); this.pass(this.half, this.a); const s = U(this.soft); s.t.value = this.a.texture; s.px.value.set(1 / this.a.width, 1 / this.a.height); s.R.value = R / 2; s.lod.value = Math.max(0, Math.log2(R / 2 * .27)); this.pass(this.soft, this.b); }
    U(this.join).t.value = this.main.texture; U(this.join).b.value = this.b.texture; U(this.join).R.value = R > .6 ? R : 0; this.pass(this.join, this.full);
    if (lamps) { lamps.u.tDepth.value = this.main.depthTexture; lamps.u.uRes.value.set(this.w, this.h); lamps.u.uNF.value.set(cam.near, cam.far); lamps.u.uP.value.x = R; r.autoClear = false; r.setRenderTarget(this.full); r.render(lamps.scene, cam); }
    let src = this.full; this.L.forEach((t, i) => { const d = U(this.down); d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; this.pass(this.down, t); src = t; });
    let top = this.L[5]; for (let i = 4; i >= 0; i--) { const t = this.L[i], p = U(this.up); p.t.value = top.texture; p.s.value = t.texture; p.px.value.set(1 / top.width, 1 / top.height); p.k.value = [.9, .92, 1, 1.05, 1.1][i]; this.pass(this.up, t.up); top = t.up; }
    const o = U(this.out); o.t.value = this.full.texture; o.g.value = top.texture; this.pass(this.out, null);
  }
}
```

## 13. Putting it together, and one frame

The order in which `start()` builds the scene (`own` is what the materials of things share, `W` what the cars tell the track and the pawns):

```js
ST = stands(d); scene = new THREE.Scene(); scene.matrixAutoUpdate = false; cam = new THREE.PerspectiveCamera(35, 1, .5, 1900); lens = new Lens(r); for (const s of ST) for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .168 * s.w; bulbs.push([s.p[0] + s.n[0] * 1.6 + s.r[0] * a, BULB, s.p[1] + s.n[1] * 1.6 + s.r[1] * a, s.k]); } lamps = new Lamps(d);
  own = d.own = { tA: { value: print() }, uSp: { value: ST.map((s) => new THREE.Vector4(s.p[0], s.p[1], s.r[0], s.r[1])) }, uSn: { value: ST.map((s) => new THREE.Vector4(s.n[0], s.n[1], s.w, 0)) }, uBulb: { value: 3.3 } }; W = { uCar: { value: Array.from({ length: CARS }, () => new THREE.Vector4(0, 0, 60, 0)) }, uStart: { value: 1960 / 2048 * d.lap } };
  const list = houses(d); ST.forEach((s) => build(s, (b) => list.push(b))); pawns = new Pawns(d, ST, own, W); cars = new Cars(d, ST, own, W, lamps); rm = room(own, lamps); pen = new Pen(d); lamps.scene.add(pen.mesh); path = new Path(d, ST); scene.add(...floor(d), track(d, W), boxes(list, own), pawns.near, pawns.far, pawns.you, cars.mesh, trees(d)[0], rm.walls, rm.things);
```

```js
function tick(dt) {
  clock += dt; if (open) ink += dt; const goal = Math.sign(to - X); if (goal) { const leg = goal > 0 ? Math.min(2, Math.floor(X + 1e-6)) : Math.max(0, Math.ceil(X - 1e-6) - 1); vX += (goal / LEG[leg] * (goal < 0 ? 1.45 : 1) - vX) * near(9, dt); X += vX * dt; if ((to - X) * goal <= .0006) { X = to; vX = 0; } } else vX = 0;
  if (Math.round(X) !== at || (at >= 0 && Math.abs(X - at) > .10)) state();
  // the horn: light in the hall, everybody plays dead
  let hall = 0, who = 96, dead = 0, L = 1; if (hk >= 0) { const t = hk += dt; L = t < .46 ? 1 : t < 4.35 ? .0 : S(4.35, 5.1, t) * (.72 + .28 * Math.sign(Math.sin(t * 61))); if (t > 5.1) L = 1; hall = t < .5 || t > 3.95 ? 0 : t < .72 ? (Math.sin(t * 90) > .1 ? 1 : .15) : 1; who = mix(96, 2, S(1.05, 1.75, t)) + 96 * S(3.1, 3.8, t); dead = clamp((t - .18) / .62) * (1 - clamp((t - 4.55) / .75)); for (const [n, a] of [['fall', .30], ['fall', 4.55], ['click', .5], ['step', 1.05], ['step', 1.32], ['step', 1.6], ['step', 3.15], ['step', 3.42], ['step', 3.68], ['click', 3.95]]) if (t >= a && t - dt < a) play[n](); const shh = $('#shh'), on = t > .55 && t < 4.3; if (on !== shh.classList.contains('on')) { if (on) shush(); shh.classList.toggle('on', on); body.classList.toggle('hush', on); } if (t > 5.3) { hk = -1; label(); } }
  go += ((dead > .3 ? 0 : 1) - go) * near(dead > .3 ? 7 : 1.6, dt); race += dt * go; li = L; doneT += (done - doneT) * near(still ? 60 : 3.2, dt);
  // the camera
  const F = pawns.free[k], [si, sj] = F[chair], o = path.at(X, k, si, sj), a = Math.min(2, Math.floor(X)), f = X - a, g = [0, 1, 2, 3].map((j) => mix(ORB[a][j], ORB[a + 1][j], f * f * (3 - 2 * f))); ptr.sx += (ptr.x - ptr.sx) * near(4.5, dt); ptr.sy += (ptr.y - ptr.sy) * near(4.5, dt); const calm = hk > 0 ? 1 - S(.45, 1.2, hk) * (1 - S(3.8, 4.8, hk)) : 1, mx = still ? 0 : ptr.sx * calm, my = still ? 0 : ptr.sy * calm, E = axes(o.yaw, o.pitch), ox = mx * g[0] + Math.sin(clock * .21) * g[0] * .22, oy = -my * g[1] + Math.sin(clock * .17 + 1) * g[1] * .22;
  o.p = o.p.map((q, j) => q + E.r[j] * ox + E.u[j] * oy); o.yaw += Math.atan(ox / o.F) - mx * g[2] - pull.x * S(2.5, 3, X) * calm; o.pitch += -Math.atan(oy / o.F) - my * g[3]; if (hk > 0 && X > 2.9) { const w = S(.55, 1.4, hk) * (1 - S(3.7, 4.7, hk)), n = ST[k].n, go = w * (si * 2.6 + 3.4); o.p[0] += n[0] * go; o.p[2] += n[1] * go; o.p[1] += w * .8; o.yaw += w * (tall ? .84 : .52); o.K *= 1 - .6 * w; o.pitch += w * (tall ? .24 : .335); o.fov += w * (tall ? 4 : 9); }
  cam.fov = o.fov; cam.position.set(...o.p); cam.rotation.set(o.pitch, o.yaw, 0, 'YXZ'); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // the light
  const dim = 1 - .62 * doneT; U.uT.value = clock; U.uF.value.set(o.F, o.K + doneT * .5); const s0 = still ? 1 : S(.15, 1.0, ink) * (ink < .8 ? .86 + .14 * Math.sin(ink * 70) : 1), s1 = still ? 1 : S(0, .35, ink); U.uI.value.set(li * dim * s0, li * dim * s1, o.moon * (hall ? 1.6 : 1), o.sun * li * dim); U.uHall.value = hall; U.uWho.value.set(who, S(2.0, 2.15, hk) * (1 - S(2.8, 2.95, hk)), 0, 0); own.uBulb.value = 3.3 * li * dim; pawns.u.uDead.value = dead; ST.forEach((s, i) => { const u = own.uSn.value[i]; u.w += ((i === hover && X > .9 && X < 1.1 ? 1.1 : 0) - u.w) * near(8, dt); });
  const list = cars.tick(race, li * dim, cam.position, go); rm.tick(clock, list, li * dim); { const q = li * dim * mix(1, .16, S(2.2, 2.9, X)); for (const [x, y, z, i] of bulbs) { const b = q * (1 + own.uSn.value[i].w * .8); list.push({ x, y, z, r: .28, c: [1.35 * b, .86 * b, .42 * b] }); } } lamps.extra(list); rm.u.uCat.value.z = hk > .9 && hk < 4.2 ? (Math.abs(hk - 2.3) < .07 ? 0 : 1) : 0; rm.u.uCat.value.y = hk > .4 ? S(.4, .7, hk) * (1 - S(4.4, 5, hk)) * 1.6 : Math.sin(clock * .23) * .5;
  // the pawns: finely turned ones where you look, and the red one
  pawns.pick(X > 1.05 ? k : -1); if (X > 1.4 && X < 2.72 && (peek >= 0 || to === 3)) { const n = to === 3 ? chair : peek, [i, j] = F[n]; fall = Math.min(1, fall + dt * 3.4); const b = fall < .55 ? 1 - (fall / .55) ** 2 : .16 * Math.sin((fall - .55) / .45 * Math.PI); pawns.sit(k, i, j, b * 5); } else pawns.sit(0, 0, 0, 0, false);
  // the red pen
  pen.u.uInk.value.set(.80 * (.35 + .65 * li), .010, .014, .97); const sh = pen.show; if (ink >= 0) pen.write(still ? 1 : clamp((ink - .75) / 2.2)); for (let i = 0; i < 3; i++) sh[i].y = 1 - S(.10, .34, X); for (let i = 0; i < 5; i++) { const q = sh[3 + i], b = Math.abs(X - 1) < .06 && to === 1 ? 1 : 0; q.x = b ? Math.min(1.02, q.x + dt / .62 * (q.w > i * .10 ? 1 : 0)) : Math.max(0, q.x - dt * 3.5 * (X > 1 ? 1 : 1)); q.w = b ? q.w + dt : 0; q.y = 1; q.z += ((hover === i ? .0062 : .0036) - q.z) * near(12, dt); }
  const y = o.p[1], hi = path.high.p[1], top = path.sky.D; meter(y > hi ? 92 * Math.pow(260 / 92, Math.log(y / hi) / Math.log(top / hi)) : y > 12 ? mix(12, 92, (y - 12) / (hi - 12)) : y, lh);
  hum(X, li, go, cars, cam); if (!blind) draw(o); dom(dt);
}
function draw(o) { const R = (o.R + doneT * .012) * lens.h, u = lens.out.uniforms, e = hk > .5 && hk < 4.3 ? (X < .5 || X > 2.6 ? 1.5 : .92) : 1; u.uG.value.set(o.g, .55, o.e * e, .022); u.T.value = clock * 7; r.setRenderTarget(lens.main); r.setClearColor(0x020308, 1); r.clear(); r.render(scene, cam); lens.draw(R, lamps, cam); }
// what is tied to the picture: names of the stands, rings on the free seats
function dom(dt) {
  if (at === 1 && !tall) { let any = -1; box = loops.map((L) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9; const P = L.filter((_, i) => i % 5 === 0).map((p) => { const q = place(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); return q; }); return { P, x: (x0 + x1) / 2, y: y0 }; }); if (ptr.on && ptr.over) { any = box.findIndex((b) => inside(b.P, ptr.px, ptr.py)); if (any >= 0) hover = any; else if (hover >= 0 && !ptr.btn && !document.activeElement?.closest('#s1 li')) hover = -1; } $$('#s1 li').forEach((e, i) => { e.style.transform = `translate3d(${box[i].x.toFixed(1)}px,${(box[i].y - 4).toFixed(1)}px,0)`; e.classList.toggle('hot', i === hover); }); $('#view').style.cursor = any >= 0 ? 'pointer' : ''; } else if (at === 1) $$('#s1 li').forEach((e, i) => { e.style.transform = ''; e.classList.toggle('hot', i === hover); });
  if (at === 2) $$('.seats button').forEach((e, n) => { const [i, j] = pawns.free[k][n], p = ST[k].seat(i, j), q = place([p[0], p[1] + 1.05, p[2]]); e.style.transform = `translate3d(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px,0)`; }); if (at !== 1) $('#view').style.cursor = '';
  if (bag) { if (bag.wait && X > 2.93) { bag.wait = false; bag.set(PRICE[ST[k].id] * qty); } bag.tick(dt); }
}
function state() { const n = Math.abs(X - to) < .10 && Number.isInteger(to) ? to : -1; if (n === at) return; at = n; body.dataset.at = Math.round(X); $$('main section').forEach((e, i) => e.classList.toggle('on', i === n && open)); if (n >= 0) { body.dataset.at = n; const c = C(); $('#live').textContent = open && n ? [0, c.pick.tape, c.seat.tape, `${c.ticket.name}. ${c.seat.at(...pawns.free[k][chair].map((v) => v + 1))}`][n].replace(/\|/g, ' ') : ''; } }
```

## 14. The words around it

**`js/copy.js`**

```js
// Every word of the page, twice. A bar in a title cuts the strip of tape.
export const COPY = {
  fr: {
    title: 'Moquette, le grand prix de nuit du salon', desc: 'Une course de nuit vue du ciel. Le ciel, c’est le plafond. Choisis ta tribune, ta place, et paie en billes.',
    other: 'EN', otherName: 'Read this page in English', sound: ['Mettre le son', 'Couper le son'], home: 'Moquette, revenir au départ', back: 'Remonter', drag: 'Glisse pour regarder autour',
    alt: 'Altitude', cm: (n) => n >= 100 ? `${(n / 100).toFixed(2).replace('.', ',')} m` : `${Math.round(n)} cm`,
    sky: { tape: 'GRAND PRIX|DE NUIT', p: 'Départ quand les parents dorment.', go: 'DESCENDRE' },
    pick: { tape: 'CHOISIS|TA TRIBUNE', p: 'Ce n’est pas une ville. Baisse la voix.', marbles: (n) => n < 2 ? '1 bille' : `${n} billes`,
      st: { cassettes: ['Les Cassettes', 'Près du virage. Ça secoue.'], boite: ['La Boîte à chaussures', 'Pointure 38. Couverte, un peu sourde.'], encyclopedie: ['L’Encyclopédie', 'Cinq tomes, pile sur la ligne droite.'], sucre: ['Le Sucre', 'Interdit de lécher son siège.'], coussin: ['Le Coussin VIP', 'On s’y endort au troisième tour.'] } },
    seat: { tape: 'CHOISIS|TA PLACE', p: 'Le pion rouge, c’est toi.', at: (r, p) => `Rang ${r}, place ${p}`, other: 'Autre tribune' },
    ticket: { name: 'Moquette, grand prix de nuit', stand: 'Tribune', seat: 'Rang et place', start: 'Départ', when: '21 h 47, si personne ne tousse', you: 'toi', price: 'Prix', ok: 'Valider', other: 'Autre place', seen: 'Vu', n: ['un pion', 'deux pions', 'trois pions', 'quatre pions'], less: 'Un pion de moins', more: 'Un pion de plus' },
    done: { tape: 'À CE SOIR', p: 'Viens en chaussettes. Ne réveille personne.', again: 'RECOMMENCER' },
    horn: { label: 'NE PAS KLAXONNER', shh: 'PLUS|UN BRUIT', p: 'Tout le monde fait semblant de dormir.', after: ['ENCORE UNE FOIS ?', 'ON AVAIT DIT NON', 'TU LE FAIS EXPRÈS', 'KLAXONNER'] },
    note: 'Course imaginaire, créée pour montrer ce site.', fail: 'Cette page a besoin de WebGL 2. Essaie avec un navigateur récent.',
  },
  en: {
    title: 'Moquette, the living-room night grand prix', desc: 'A night race seen from the sky. The sky is the ceiling. Choose your stand, your seat, and pay in marbles.',
    other: 'FR', otherName: 'Lire cette page en français', sound: ['Turn the sound on', 'Turn the sound off'], home: 'Moquette, back to the start', back: 'Go up', drag: 'Drag to look around',
    alt: 'Altitude', cm: (n) => n >= 100 ? `${(n / 100).toFixed(2)} m` : `${Math.round(n)} cm`,
    sky: { tape: 'THE NIGHT|GRAND PRIX', p: 'Starts when the parents are asleep.', go: 'GO DOWN' },
    pick: { tape: 'CHOOSE|YOUR STAND', p: 'That is not a city. Keep your voice down.', marbles: (n) => n < 2 ? '1 marble' : `${n} marbles`,
      st: { cassettes: ['The Tapes', 'Next to the bend. It shakes.'], boite: ['The Shoebox', 'Size 38. Covered, a little deaf.'], encyclopedie: ['The Encyclopaedia', 'Five volumes, right on the straight.'], sucre: ['The Sugar', 'Please do not lick your seat.'], coussin: ['The VIP Cushion', 'Guests fall asleep by lap three.'] } },
    seat: { tape: 'CHOOSE|YOUR SEAT', p: 'The red pawn is you.', at: (r, p) => `Row ${r}, seat ${p}`, other: 'Another stand' },
    ticket: { name: 'Moquette, night grand prix', stand: 'Stand', seat: 'Row and seat', start: 'Start', when: '9.47 pm, if nobody coughs', you: 'you', price: 'Price', ok: 'Confirm', other: 'Another seat', seen: 'Vu', n: ['one pawn', 'two pawns', 'three pawns', 'four pawns'], less: 'One pawn less', more: 'One pawn more' },
    done: { tape: 'SEE YOU TONIGHT', p: 'Come in your socks. Don’t wake anybody.', again: 'START AGAIN' },
    horn: { label: 'DO NOT HONK', shh: 'NOT|A SOUND', p: 'Everybody pretends to be asleep.', after: ['ONCE MORE?', 'WE SAID NO', 'YOU DO IT ON PURPOSE', 'HONK'] },
    note: 'Imaginary race, made to show this site.', fail: 'This page needs WebGL 2. Please try a recent browser.',
  },
};
export const PRICE = { cassettes: 1, boite: 1, encyclopedie: 2, sucre: 3, coussin: 5 };
```

**`js/tape.js`**

```js
// What the children had at hand to label things: a label maker, a tape measure, a sheet of squared paper.
let q = 7; const R = () => (q = q * 16807 % 2147483647) / 2147483647;
// a strip of plastic tape, every letter struck on its own; a bar in the text cuts the strip
export const tape = (s, c = '') => `<span class="tapes ${c}" role="text" aria-label="${s.replace(/\|/g, ' ')}">${s.split('|').map((l) => `<span class="tape" aria-hidden="true" style="--n:${l.length + 1};--t:${(R() - .5) * 1.1}deg;--x:${(R() * .5).toFixed(2)}em">${[...l].map((x) => x === ' ' ? '<i> </i>' : `<i style="--y:${((R() - .5) * .07).toFixed(3)}em;--o:${(.82 + R() * .18).toFixed(2)}">${x}</i>`).join('')}</span>`).join('')}</span>`;
// a paper tape measure along the left side: how high above the carpet you are
export function ruler(el) {
  const u = 11, H = 262, w = 38; let t = ''; for (let i = 0; i <= H; i++) { const y = (H - i) * u, l = i % 10 === 0 ? 20 : i % 5 === 0 ? 14 : 8; t += `<path d="M${w} ${y}h-${l}" stroke-width="${i % 10 ? 1 : 1.6}"/>`; if (i % 10 === 0 && i) t += `<text x="4" y="${y + 13}">${i}</text>`; }
  el.innerHTML = `<svg width="${w}" height="${H * u}" viewBox="0 0 ${w} ${H * u}">${t}</svg><i></i>`; const s = el.firstChild; let was = -1; return (cm, h) => { const y = h / 2 - (H - cm) * u; if (Math.abs(y - was) < .2) return; was = y; s.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; };
}
// rings drawn with the same red pen, for the free seats
export const ring = (i) => { const a = i * 2.4, P = []; for (let k = 0; k <= 26; k++) { const t = a + k / 26 * 6.9, r = 17 + Math.sin(t * 1.7 + i) * 1.3 + k * .09; P.push(`${(24 + Math.cos(t) * r).toFixed(1)} ${(24 + Math.sin(t) * r * 1.05).toFixed(1)}`); } return `<svg viewBox="0 0 48 48" aria-hidden="true"><path pathLength="1" d="M${P.join('L')}"/></svg>`; };
```

The ticket: `--q` is one square of the paper (8 mm), 27 to 42 px. The type size is half a square, so that the small letters are exactly one of the four thin lines high, and every line of text is one square, moved down by a quarter so that the letters stand on the violet line. That alignment is what makes it look like a real exercise book.

**`js/paper.js`**

```js
// The ticket: a page from a French exercise book, with the circuit drawn in biro. The part behind the red margin is torn off.
import { PRICE } from './copy.js';
let q = 3; const R = () => (q = q * 16807 % 2147483647) / 2147483647;
const jag = () => { let x = 0; return Array.from({ length: 34 }, (_, i) => { x = x * .55 + (R() - .5) * 5.4; return [x + (R() - .5) * 1.6, i / 33 * 100]; }); };
export function plan(d, k) { // the circuit as somebody draws it from memory
  const T = d.T, n = d.n, P = [], st = 24; for (let i = 0; i < n; i += st) P.push([T[i * 2], T[i * 2 + 1]]); const x = P.map((p) => p[0]), y = P.map((p) => p[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), s = 100 / (x1 - x0), at = (p, i) => [(p[0] - x0) * s + 4 + Math.sin(i * 1.9) * .32, (p[1] - y0) * s + 4 + Math.sin(i * 1.3 + 2) * .32]; const Q = P.map(at), m = Q.length, mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; let D = `M${mid(Q[m - 1], Q[0])}`; for (let i = 0; i < m + 2; i++) D += `Q${Q[i % m].map((v) => v.toFixed(1)).join(' ')} ${mid(Q[i % m], Q[(i + 1) % m])}`;
  const S = d.stands[k], c = at([S.p[0] + S.n[0] * 13, S.p[1] + S.n[1] * 13], 0), h = (Math.max(...y) - y0) * s + 8; return { D, c, h };
}
export function ticket(d, c, k, seat, n) {
  const id = d.stands[k].id, t = c.ticket, { D, c: [x, y], h } = plan(d, k), J = jag(); const L = J.map(([a, b]) => `calc(100% - 6px + ${a.toFixed(1)}px) ${b.toFixed(1)}%`).join(','), M = [...J].reverse().map(([a, b]) => `calc(6px + ${a.toFixed(1)}px) ${b.toFixed(1)}%`).join(',');
  return `<div class="ticket" style="--tear:polygon(0 0,${L},0 100%);--torn:polygon(${M},100% 0,100% 100%)"><div class="sheet"><p class="ti">${t.name}</p><p>${c.pick.st[id][0]}</p><p>${c.seat.at(seat[0] + 1, seat[1] + 1)}</p><p>${t.when}</p><p class="qty"><button type="button" class="less" aria-label="${t.less}"><svg viewBox="0 0 24 24"><path d="M5 12.400Q12 11 19 12"/></svg></button><output aria-live="polite">${t.n[n - 1]}</output><button type="button" class="plus" aria-label="${t.more}"><svg viewBox="0 0 24 24"><path d="M5 12.400Q12 11 19 12M12.300 5Q11.500 12 12 19"/></svg></button></p>
<svg class="plan" viewBox="0 0 108 ${h.toFixed(0)}" aria-hidden="true"><path pathLength="1" d="${D}"/><g><path pathLength="1" d="M${x - 4} ${y - 4.5}L${x + 4.4} ${y + 4}M${x + 4} ${y - 4.8}L${x - 4.4} ${y + 4.4}"/></g><text x="${x - 1}" y="${y - 7.5}">${t.you}</text></svg><span class="seen" aria-hidden="true">${t.seen}<svg viewBox="0 0 120 40"><path pathLength="1" d="M4 26C20 4 30 6 26 22S20 38 30 20 48 6 46 20s2 14 10 2 14-8 14 2 10 6 18-4 18-6 28-8"/></svg></span></div>
<div class="stub"><div class="bag" role="img" aria-label="${t.price} : ${c.pick.marbles(PRICE[id] * n)}"></div><p>${c.pick.marbles(PRICE[id] * n)}</p><button type="button" class="ok"><span>${t.ok}</span></button></div></div>`;
}
```

```js
/* the ticket: squared paper of a French exercise book. --q is one square of eight millimetres; the small letters are two millimetres high */
.ticket{position:absolute;left:var(--pad);bottom:clamp(26px,4.4vh,52px);display:flex;font:300 calc(var(--q)*.5)/var(--q) "Moquette Cahier";color:#1f2f93;filter:drop-shadow(0 14px 22px rgba(0,0,8,.6));transform:translateY(130%) rotate(3deg);opacity:0;transition:transform .5s cubic-bezier(.5,0,.8,.4),opacity .3s}
.on .ticket{transform:rotate(-.7deg);opacity:1;transition:transform .8s cubic-bezier(.2,1.2,.35,1) .1s,opacity .2s .1s}.sheet,.stub{position:relative;height:calc(var(--q)*6.5);background-color:#fbf8ee;background-image:linear-gradient(90deg,rgba(142,120,190,.62) 0 1.2px,transparent 1.2px),linear-gradient(180deg,rgba(120,104,190,.66) 0 1.2px,transparent 1.2px),linear-gradient(180deg,rgba(128,160,214,.42) 0 1px,transparent 1px);background-size:var(--q) 100%,100% var(--q),100% calc(var(--q)/4);background-position:calc(var(--q)*.55) 0,0 calc(var(--q)*.70),0 calc(var(--q)*.70)}
.sheet{width:calc(var(--q)*14);padding:calc(var(--q)*.95) 0 0 calc(var(--q)*.75);border-radius:3px 0 0 3px}.sheet p{white-space:nowrap}.sheet .ti{display:inline-block;background:linear-gradient(#e0222c,#e0222c) 0 calc(100% + -1px)/100% 1.8px no-repeat;font-weight:380;height:var(--q);margin-bottom:0}
.stub{width:calc(var(--q)*5);border-left:2.2px solid #e8505a;border-radius:0 3px 3px 0;background-position:-1px 0,0 calc(var(--q)*.70),0 calc(var(--q)*.70)}.bag{position:absolute;left:0;right:0;top:0;height:calc(var(--q)*3.7)}.stub p{position:absolute;left:0;right:0;top:calc(var(--q)*3.95);text-align:center}
.marble{position:absolute;left:0;top:0;border-radius:50%;will-change:transform;box-shadow:0 .28em .42em rgba(30,24,60,.34)}.marble i,.marble b{position:absolute;inset:0;background-size:100% 100%}.marble.gone{opacity:0;transition:opacity .25s}
.ok{position:absolute;left:calc(var(--q)*.5);right:calc(var(--q)*.5);bottom:calc(var(--q)*.35);height:calc(var(--q)*1.15);min-height:36px}.ok span{display:grid;place-items:center;height:100%;border-radius:.35em;background:var(--red);color:#fff;font:700 calc(var(--q)*.52)/1 "Moquette Texte";box-shadow:0 2px 0 #8d0910,0 5px 10px rgba(120,0,10,.35);transition:transform .15s,box-shadow .15s}.ok:hover span{transform:translateY(-1px)}.ok:active span{transform:translateY(2px);box-shadow:0 0 0 #8d0910}
.qty{display:flex;align-items:center;margin-left:calc(var(--q)*-.35)}.qty button{width:calc(var(--q)*1.1);height:var(--q);position:relative}.qty button::before{content:"";position:absolute;inset:-6px -3px}.qty svg{width:.95em;height:.95em;margin-top:calc(var(--q)*.18);fill:none;stroke:#d8202a;stroke-width:2.8;stroke-linecap:round}.qty button:hover svg{transform:scale(1.3) rotate(-6deg)}.qty output{min-width:calc(var(--q)*3.6);text-align:center}
.plan{position:absolute;right:calc(var(--q)*.40);top:calc(var(--q)*.85);width:calc(var(--q)*4.9);overflow:visible;fill:none;stroke:#2a3fae;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.plan path{stroke-dasharray:1.02;stroke-dashoffset:1.02}.on .plan path{stroke-dashoffset:0;transition:stroke-dashoffset 1.5s ease-in-out .7s}.plan g{stroke:#e0141f;stroke-width:2.6}.on .plan g path{transition:stroke-dashoffset .35s ease-out 2.1s}.plan text{font:300 8.500px "Moquette Cahier";fill:#e0141f;stroke:none;text-anchor:middle;opacity:0}.on .plan text{opacity:1;transition:opacity .3s 2.4s}
.seen{position:absolute;left:61%;top:60%;color:#df1822;font-size:calc(var(--q)*.92);line-height:1.5;transform:rotate(-8deg);display:none;white-space:nowrap}.seen svg{display:block;width:calc(var(--q)*3.5);fill:none;stroke:#df1822;stroke-width:2.6;stroke-linecap:round;margin:-1.0em 0 0 2.05em}.seen path{stroke-dasharray:1.02;stroke-dashoffset:1.02}
```

**`js/marbles.js`**

```js
// The price is paid in marbles: glass, with a twisted ribbon inside. They drop into the stub, knock against each other, and roll away when you confirm.
const HUES = [[[226, 38, 44], [255, 214, 66]], [[28, 104, 214], [255, 255, 255]], [[22, 158, 92], [250, 226, 90]], [[244, 128, 24], [38, 92, 190]], [[150, 54, 178], [120, 220, 240]]], N = 132;
const st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const paint = (f) => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), I = x.createImageData(N, N), D = I.data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + .5) / N * 2 - 1, v = (j + .5) / N * 2 - 1, r = Math.hypot(u, v), q = (j * N + i) * 4, o = f(u, v, r); D[q] = o[0]; D[q + 1] = o[1]; D[q + 2] = o[2]; D[q + 3] = o[3] * 255 * st(1, 1 - 2.4 / N, r); } x.putImageData(I, 0, 0); return c.toDataURL('image/webp', .92); };
// what turns: a ribbon seen through the glass, which enlarges its middle and folds its ends round the rim
const ribbon = ([a, b]) => paint((u, v, r) => { const k = .60 + .62 * r * r, x = u * k, y = v * k, z = Math.sqrt(Math.max(0, 1 - r * r)); let c = [176, 214, 204], al = .50 + .28 * st(.55, 1, r); for (let i = 0; i < 3; i++) { const t = i * 1.047 + .3, X = x * Math.cos(t) + y * Math.sin(t), Y = -x * Math.sin(t) + y * Math.cos(t), d = Math.abs(Y - .16 * Math.sin(X * 4.4 + i)) / (.115 * (1 - .75 * X * X)), w = st(1.15, .8, d) * st(.98, .80, Math.abs(X)), e = st(.35, .75, d), h = i % 2 ? b : a, m = .80 + .34 * z - .22 * e; c = c.map((q, j) => q * (1 - w) + Math.min(255, h[j] * m) * w); al = Math.max(al, w * .97); } return [...c, al]; });
// what stays: the light of the lamps on the glass, and the bright spot where it leaves
const glass = () => paint((u, v, r) => { const z = Math.sqrt(Math.max(0, 1 - r * r)), h = st(.24, .10, Math.hypot((u + .36) * 1.15, (v + .44) * 1.6)) + .5 * st(.09, .03, Math.hypot(u + .06, v + .62)), g = st(.62, 0, Math.hypot(u - .34, v - .44)) * .50, d = st(.60, 1, r) * .62 + .22 * st(.2, 1, v) * st(.4, 1, r); const a = Math.min(1, h + g + d), s = (h * 255 + g * 255) / Math.max(.001, h + g + d); return [Math.min(255, s + g * 60), Math.min(255, s * .98), Math.min(255, s * .90 + d * 20), a * (z > -1 ? 1 : 0)]; });
let art = null;
export class Marbles {
  constructor(el, hit) { this.el = el; this.hit = hit; this.L = []; this.open = false; art ||= { r: HUES.map(ribbon), g: glass() }; }
  box() { const e = this.el; this.w = e.clientWidth; this.h = e.clientHeight; }
  set(n, quick) {
    this.box(); const area = this.w * this.h * .52, r = Math.min(this.h * .20, this.w * .17, Math.sqrt(area / Math.max(n, 1) / Math.PI)) * .98; this.r = r; const L = this.L; while (L.length > n) { const m = L.pop(); m.e.classList.add('gone'); setTimeout(() => m.e.remove(), 260); }
    while (L.length < n) { const i = L.length, e = document.createElement('span'); e.className = 'marble'; e.innerHTML = `<i style="background-image:url(${art.r[(i * 2 + (i > 4 ? 1 : 0)) % 5]})"></i><b style="background-image:url(${art.g})"></b>`; this.el.append(e); L.push({ e, i: e.firstChild, x: this.w * (.25 + .5 * ((i * .618) % 1)), y: -r * (1.4 + (n - i) * 1.9), vx: (i % 2 ? 1 : -1) * 34, vy: 0, a: i * 1.3, w: 0 }); }
    for (const m of L) { m.e.style.width = m.e.style.height = `${r * 2}px`; m.e.style.margin = `${-r}px`; } if (quick) for (let i = 0; i < 160; i++) this.move(1 / 60, true); this.show();
  }
  move(dt, quiet) {
    const { L, r, w, h } = this, n = 3, s = dt / n; for (let k = 0; k < n; k++) { for (const m of L) { m.vy += 1500 * s; m.x += m.vx * s; m.y += m.vy * s; if (!this.open) { if (m.y > h - r) { m.y = h - r; if (m.vy > 120 && !quiet) this.hit(Math.min(1, m.vy / 700)); m.vy *= -.30; m.vx *= .985; } if (m.x < r) { m.x = r; m.vx = Math.abs(m.vx) * .4; } if (m.x > w - r) { m.x = w - r; m.vx = -Math.abs(m.vx) * .4; } } else { if (m.y > h - r && m.x < this.edge) { m.y = h - r; m.vy *= -.25; m.vx += 900 * s; } } }
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y) || 1; if (d < 2 * r) { const X = x / d, Y = y / d, o = (2 * r - d) / 2; a.x -= X * o; a.y -= Y * o; b.x += X * o; b.y += Y * o; const v = (b.vx - a.vx) * X + (b.vy - a.vy) * Y; if (v < 0) { if (v < -110 && !quiet) this.hit(Math.min(1, -v / 700)); const q = v * .62; a.vx += q * X; a.vy += q * Y; b.vx -= q * X; b.vy -= q * Y; } } } }
    for (const m of L) { m.a += m.vx * dt / r; if (Math.abs(m.vx) < 5) m.vx *= .9; }
  }
  show() { for (const m of this.L) { m.e.style.transform = `translate3d(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px,0)`; m.i.style.transform = `rotate(${m.a.toFixed(3)}rad)`; } }
  tick(dt) { if (!this.L.length || this.done) return; this.move(Math.min(dt, .033)); this.show(); if (this.open && this.L.every((m) => m.y > innerHeight * 1.2)) this.done = true; }
  roll(edge) { this.open = true; this.edge = edge; for (const [i, m] of this.L.entries()) { m.vx += 60 + i * 9; m.vy -= 60; } }
}
```

## 15. Layout and colour

Night `#04050b`, white text, red `#d3131d`. Three things only make up the interface: black tape with embossed white letters for titles and names (each letter in a cell of .80 em, a little out of line, the strip appears letter by letter with `clip-path` in steps), red tape for buttons, the red pen for whatever can be chosen. No cards, no glass, no grey labels.

```js
/* the strip of tape from the label maker */
.tapes{display:inline-flex;flex-direction:column;align-items:flex-start;gap:.20em;font:400 1em/1 "Moquette Etiquette"}
.tape{--c1:#23242a;--c2:#131419;--c3:#08080b;display:inline-block;white-space:nowrap;padding:.30em .46em .31em;color:#fff;transform:translateX(var(--x,0)) rotate(var(--t,0));background:linear-gradient(180deg,rgba(255,255,255,.30) 0,rgba(255,255,255,.05) 7%,transparent 16%,transparent 84%,rgba(0,0,0,.35) 100%),linear-gradient(180deg,var(--c1),var(--c2) 45%,var(--c3));box-shadow:0 .10em .22em rgba(0,0,0,.55),inset 0 0 0 .5px rgba(255,255,255,.12);border-radius:1.5px}
.tape i{font-style:normal;display:inline-block;width:.80em;text-align:center;transform:translateY(var(--y,0));opacity:var(--o,1);text-shadow:0 0 .10em rgba(255,255,255,.55),0 -.03em .02em rgba(0,0,0,.35),0 .035em 0 rgba(255,255,255,.30)}
.red .tape{--c1:#ef3038;--c2:#cf1019;--c3:#a5070f}
h2 .tapes{font-size:clamp(26px,2.75vw,52px)}#s0 .big{font-size:clamp(24px,2.3vw,44px);line-height:1}body:not(.tall) h2 .tapes,body:not(.tall) .big .tapes{flex-direction:row;gap:.16em}
```

Sky: tape "GRAND PRIX DE NUIT", one sentence and the button at the lower left. Circuit: title and sentence at the lower left, names over the stands, tied to the picture by projection. Stand: rings on the free seats, title at the lower left over the wall of erasers. Seat: the ticket at the lower left, the horn (a brass bell with a red rubber bulb, drawn in svg, that is squeezed when pressed) at the lower right above the free corner. Paid: the picture darkens and blurs, the ticket glides to the middle, "SEE YOU TONIGHT" above it, "START AGAIN" below. Logo (the same handwriting as a line) top left, sound and language top right. Tape measure along the left edge, 38 px, 11 px per centimetre, with a red pointer in the middle: 260 cm at the ceiling, 92 at the circuit, then the real height of the camera.

Upright phone: the map is turned by 90° so that the circuit fills the height, the camera looks along the row of stands, their names become a list with price and line at the bottom, the ticket is folded (stub below), no tape measure, the horn under the header. Turned phone: everything smaller, ticket 19 px a square. Keep the bottom right corner (200 × 46 px) free. The canvas is 100 lvh high, the words live in 100 svh.

## 16. Hands

Click, wheel (one step per gesture: add up `deltaY` to 24, then 650 ms of rest), swipe up and down, arrow keys, page keys, Escape for back, Home for the start. A click on the canvas picks the stand whose circle it hits. On the seat a sideways drag turns the head by up to .62 rad. While the camera flies nothing can be clicked twice. The horn:

| s | what happens |
|---|---|
| 0 | the horn; cars brake |
| .18 – .8 | the pawns fall back, one after the other |
| .46 | lamps, track, sunset and beams go out |
| .50 | the switch: light in the hall, two flickers |
| 1.05 – 1.75 | slippers, a shadow comes into the door; from the seat the camera turns and looks up at it |
| 2.0 – 2.95 | the slipper shakes; the cat blinks at 2.3 |
| 3.1 – 3.8 | the shadow leaves |
| 3.95 | the light goes out |
| 4.35 – 5.1 | the lamps come back, flickering; the pawns get up |

## 17. Sound

Off until asked for, all synthesised, in `sound.js`: `sound.toggle()`, `play.*` for single noises, `hum(X, li, go, cars, cam)` every frame for the ones that last.

`hum`: the two nearest cars as small electric motors (saw and square wave, 120 Hz + 7 Hz per cm/s, band-pass, a little hiss, Doppler, stereo), a fridge at 100 Hz, a clock that ticks once a second, and next door somebody who snores: low-passed hiss shaken at 27 Hz while breathing in, softer while breathing out, one breath in 4.6 s. The snoring stops when you honk and starts again six seconds later. `horn()`: two honks, .20 and .32 s, detuned saw waves at 262 Hz that bend up and down, through two band-passes at 760 and 1,720 Hz. `click()` the light switch, `step()` a slipper, `fall()` sixteen small wooden knocks spread over half a second, `sit()` a pawn on a book, `pen()` three squeaks, `tear()` a rising hiss with crackle, `glass(v)` two marbles, as loud as they meet, `down(n)` and `up()` air.

## 18. Access

Real text for everything, one `h1` "Moquette", stands and seats are buttons with names ("Row 3, seat 8") in the order of the tab key, the new place is announced in a live region, the tape strips have a readable label and hide their single letters. English and French, picked from the browser, with a switch that is remembered. With reduced motion the camera jumps from place to place, the name is already written, the picture does not follow the mouse.

## 19. Before the first picture

Load the fonts first (they are drawn into a texture), draw every state once behind the black screen, then wait until the graphics card has finished too:

```js
function settled() { return new Promise((ok) => { const g = r.getContext(), f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(), look = () => { if (!f) return ok(); if (g.clientWaitSync(f, 0, 0) === g.TIMEOUT_EXPIRED && performance.now() - t0 < 8000) setTimeout(look, 25); else { g.deleteSync(f); ok(); } }; g.flush(); setTimeout(look, 0); }); }
```

If frames get late, `pace.js` lowers the resolution by steps of 18 %, never below half, and goes back up if it made no difference:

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

## 20. Check before you say it is done

- From the ceiling nobody should guess that it is a carpet. Two metres lower everybody should.
- Go down and up again, turn round in mid-flight, click a stand during the flight: no jump, no jerk, no name left hanging in the picture.
- All five stands, from the first and the last row: the camera never goes through a pawn, a roof or a tree.
- The letters of the ticket stand on the violet lines at every window size; a stand with 5 marbles times 4 pawns still fits into the stub.
- Honk in all three places, and twice in a row. Honk, and change the language meanwhile.
- No pixel may hold a number that is not one (`pow` of a negative number, `exp` of a far extrapolated height at the edge of tiny triangles): one of them turns into a black square in the bloom. Keep the `isnan` guards of `lens.js`.
- 390 × 664 (an iPhone with its bars), 360 × 640, 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900 and 2560 × 1300, English and French.
