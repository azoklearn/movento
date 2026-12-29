Build **Verglas**, a mechanical keyboard cut like ice. "Verglas" is French for black ice. The idea behind everything: **the visitor already has a keyboard under their hands, so the product demo is their own typing: every key they press goes down on the screen, sends a ring of light through 61 blocks of ice, and the letters freeze under the lake.** If they stop, the page freezes too, from the edges.

What the visitor sees and does:

1. **The first seconds.** Night. A keyboard of clear ice, lit from below, leans over a black frozen lake that mirrors it. A ghost types the words "black ice"; each letter appears under the ice of the lake, out of focus, as if it had been caught there.
2. **Type.** Any key of the real keyboard presses the same key on the screen (61 keys, QWERTY in English, AZERTY in French): it sinks, tilts, flashes, a wave of light runs through its neighbours, and what is typed freezes under the lake instead of the first words. On a phone, tap the keys.
3. **Cracks, never breaks.** The camera goes down to the letter G. The scroll takes its switch apart: cap, stem, spring, housing with two pins, named by fine lines. Then it falls back together with a click.
4. **Stay in the middle.** A flight between two rows of keys, a crevasse of blue ice, with one lamp per key running ahead of you.
5. **One warm key.** Escape glows orange and steams. Its warmth melts the frost of its neighbours.
6. **Pick your winter.** Four ways to light the lamps: white and calm, aurora, blizzard (every snowflake lights a key), and thaw, where the warmth of Escape spreads over the whole keyboard. The page remembers the last one.
7. **In your name.** Type a text: it is engraved on the space bar while you type. The button reserves it, the lake says "thank you".
8. **Do nothing.** After seven seconds ferns of frost grow in from the edges of the window. Move, and they draw back.

It must run at a steady 60 fps: 17 draw calls, 45,000 triangles, one mirror picture at reduced size. Never fake motion with a low frame rate, an image sequence or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no model files, no environment map.

Files: `index.html`, `css/style.css`, `js/main.js` (scroll, camera, typing, lamps), `js/light.js`, `js/board.js` (keys and tray), `js/parts.js` (the switch), `js/lake.js` (lake, snow, steam), `js/lens.js` (the window and its frost), `js/type.js` (headlines), `js/sound.js`, `js/copy.js`, `js/pace.js`.

One canvas, `position: fixed`, full screen, behind the text. The page is ordinary HTML: six sections, each with a sticky stage of 100 svh. Everything advances from one `tick(dt)`, `dt` capped at 50 ms.

Names used by the excerpts of `main.js` below:

```js
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, S = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, near = (r, dt) => 1 - Math.exp(-dt * r);
```

`s` is the scroll in screens, smoothed. `still` means reduced motion, `tall` an upright window. `KEY` turns an `event.code` into the number of the key, `ESC` and `SPACE` are two of them. `places[i]`: distance and shift of the camera for scene i, computed from the measured text (section 7). `board.k[i]`: the state of a key (`flash`, `flake`, colour `c`).

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/verglas/` (link to the files or download them into the same paths). 0.45 MB in all.

| File | What it is |
|---|---|
| `assets/ice.webp` | 1024², three pictures in one, all repeat: red = ferns of frost for the edges of the window, green = fine powder on the keys, blue = the cracks of a lake seen from above. |
| `fonts/givre.woff2` | "Verglas Givre", headlines and everything written on the product. Made of small crystals. Variable: weight 100 – 900, shape of the crystals (`ELSH` 0 – 16), `ELGR` 1 – 2. |
| `fonts/texte.woff2` | "Verglas Texte", everything else. |

## 3. Night, ice and lamps

No light of three.js is used. Polished ice reflects three pale windows in the dark; everything else comes from the 61 lamps. Their colours are a tiny picture of 32 × 12 texels, one per half key, drawn again at every frame, and each surface reads the light of its neighbourhood in it, blurred by the mipmaps. That is why the glow under the keyboard, on the tray and on the lake is always right.

**`js/light.js`**

```js
// Night, ice, and lamps under it. What every surface shares: three pale windows in the dark that polished ice reflects, the colours of the 61 lamps as a tiny picture, and the way light spreads in cloudy ice.
import * as THREE from 'three';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const u = (value) => ({ value });
// one texel per half key: 32 x 12, drawn again at every frame
export const LED = { w: 32, h: 12, data: new Uint8Array(32 * 12 * 4) }; LED.tex = new THREE.DataTexture(LED.data, LED.w, LED.h, THREE.RGBAFormat); LED.tex.magFilter = THREE.LinearFilter; LED.tex.minFilter = THREE.LinearMipmapLinearFilter; LED.tex.generateMipmaps = true;
export const L = { uT: u(0), tIce: u(null), tLed: u(LED.tex), uB: u(new THREE.Matrix4()), uBi: u(new THREE.Matrix4()), uSky: u(1), uWarm: u(0) };
export const HEAD = `precision highp float; precision highp int;
uniform float uT,uSky,uWarm;uniform sampler2D tIce,tLed;uniform mat4 uB,uBi;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// windows in the dark: a long cold one above, a thin one behind, a small one on the left
float win(vec3 r,vec3 c,vec3 x,vec3 y,vec2 s,float b){float d=dot(r,c);vec2 p=vec2(dot(r,x),dot(r,y))/max(d,.001);vec2 e=smoothstep(s+b,s-b,abs(p));return d>0.?e.x*e.y:0.;}
vec3 env(vec3 r,float b){vec3 c=mix(vec3(.004,.007,.012),vec3(.016,.028,.046),smoothstep(-.3,.9,r.y));
  c+=vec3(.62,.82,1.)*1.5*win(r,normalize(vec3(-.25,1.,-.35)),normalize(vec3(1.,.25,0.)),normalize(vec3(0.,.35,1.)),vec2(.95,.20),.03+b);
  c+=vec3(.50,.72,1.)*2.0*win(r,normalize(vec3(.15,.32,-1.)),vec3(1.,0.,0.),vec3(0.,1.,0.),vec2(1.3,.05),.02+b);
  c+=vec3(.75,.88,1.)*1.1*win(r,normalize(vec3(-1.,.45,.25)),normalize(vec3(.25,0.,1.)),vec3(0.,1.,0.),vec2(.10,.55),.03+b);return c*uSky;}
vec3 led(vec2 b,float lod){return textureLod(tLed,(b+vec2(8.,3.))/vec2(16.,6.),lod).rgb;}
vec4 enc(vec3 c){return vec4(sqrt(clamp(c*.4,0.,1.)),1.);}
`;
export const mat = (vs, fs, uniforms = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...L, ...uniforms }, vertexShader: 'precision highp float;uniform float uT;uniform mat4 uB,uBi;\n' + vs, fragmentShader: HEAD + 'out vec4 o;\n' + fs, ...o });
```

`uB` places the keyboard in the world, `uBi` is its inverse: light is always looked up in the keyboard's own coordinates.

## 4. The keyboard

One unit is one key (19 mm). The keyboard is 15 wide and 5 deep, its centre is the origin, the row with Escape is at z = −2. `KEYS` lists width, place and the browser's `event.code` of each key.

One key is one mesh, drawn 61 times: 12 numbers per key are updated at each frame (`iP` place, `iA` tilt, light, seed, warmth, `iB` width, cell on the legend sheet, powder, engraving, `iC` colour of the lamp under it). The legends are drawn once on a sheet with canvas 2D; the space bar has its own strip, redrawn at every letter of the engraving.

**`js/board.js`**

```js
// The keyboard: 61 keys that are one block of ice drawn 61 times, a tray cut from the same block, a lamp under every key.
import * as THREE from 'three';
import { V3, L, LED, mat } from './light.js';
const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const R = (n) => Array(n).fill(1), row = (s) => s.split(' ');
// width of each key, and the name the browser gives it, row by row
const W = [[...R(13), 2], [1.5, ...R(12), 1.5], [1.75, ...R(11), 2.25], [2.25, ...R(10), 2.75], [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25]], CODE = [row('Escape Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace'), row('Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash'), row('CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter'), row('ShiftLeft KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight'), row('ControlLeft MetaLeft AltLeft Space AltRight MetaRight ContextMenu ControlRight')];
export const KEYS = []; W.forEach((r, j) => { let x = -7.5; r.forEach((w, i) => { KEYS.push({ i: KEYS.length, w, x: x + w / 2, z: j - 2, r: j, code: CODE[j][i], tilt: [.13, .05, -.02, -.10, -.14][j], h: [.10, .03, 0, .02, .05][j] }); x += w; }); });
export const at = Object.fromEntries(KEYS.map((k) => [k.code, k.i])), SPACE = at.Space, ESC = 0, H = .66;
// what is written on them
export function legends(rows) { const t = {}; const put = (c, s) => c.forEach((k, i) => { t[k] = s[i] ? s[i].toUpperCase() : ''; }); put(CODE[0].slice(1, 13), [...rows[0]].slice(1)); put(CODE[1].slice(1), [...rows[1]]); put(CODE[2].slice(1, 12), [...rows[2]]); put(CODE[3].slice(1, 11), [...rows[3]]); Object.assign(t, { Escape: 'esc', Backspace: '←', Tab: 'tab', CapsLock: 'caps', Enter: '↵', ShiftLeft: '↑', ShiftRight: '↑', ControlLeft: 'ctrl', MetaLeft: 'cmd', AltLeft: 'alt', Space: '', AltRight: 'alt', MetaRight: 'fn', ContextMenu: '···', ControlRight: 'ctrl' }); return t; }
const CELL = 128;
export function printKeys(rows) { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), t = legends(rows); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const k of KEYS) { const s = t[k.code], x = (k.i % 8 + .5) * CELL, y = ((k.i >> 3) + .5) * CELL; if (!s) continue; if (s === '↵' || s === '←' || s === '↑') { g.lineWidth = 7; g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (s === '↑') { g.moveTo(x, y + 24); g.lineTo(x, y - 24); g.moveTo(x - 18, y - 6); g.lineTo(x, y - 24); g.lineTo(x + 18, y - 6); } else { if (s === '↵') { g.moveTo(x + 24, y - 22); g.lineTo(x + 24, y + 6); g.lineTo(x - 24, y + 6); } else { g.moveTo(x + 26, y + 6); g.lineTo(x - 24, y + 6); } g.moveTo(x - 8, y - 12); g.lineTo(x - 26, y + 6); g.lineTo(x - 8, y + 24); } g.stroke(); continue; } g.font = `600 ${s.length > 1 ? 40 : 66}px "Verglas Texte"`; g.fillText(s, x, y + (s.length > 1 ? 0 : 4)); } return c; }
// one key: a rounded block, narrower at the top, hollowed for the finger. Points near the middle stay at the middle, so any width keeps its corners
export function capGeometry(rich = true) {
  const around = [], q = rich ? 5 : 3; for (let c = 0; c < 4; c++) { for (let i = 0; i <= q; i++) { const a = c * PI / 2 + i / q * PI / 2; around.push([Math.cos(a), Math.sin(a), [1, -1, -1, 1][c], [1, 1, -1, -1][c]]); } } const n = around.length, P = [], I = [];
  // height, half width, half depth, corner radius, how much of the hollow
  const rings = [[-.02, .425, .425, .07, 0], [0, .462, .462, .095, 0], [.03, .468, .468, .10, 0], [.26, .435, .440, .11, 0], [.50, .388, .398, .12, 0], [.605, .366, .377, .125, .35], [.640, .350, .361, .13, .8], [.656, .326, .338, .13, 1], [.660, .24, .25, .11, 1], [.660, .12, .13, .06, 1]];
  const dish = (x, z) => -.052 * (1 - clamp((x / .35) ** 2)) - .012 * (1 - clamp((z / .36) ** 2)); for (const [y, a, b, r, k] of rings) for (const [c, s, sx, sz] of around) { const x = sx * (a - r) + c * r, z = sz * (b - r) + s * r; P.push(x, y + k * dish(x, z), z); } P.push(0, .660 + dish(0, 0), 0);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); } const l = (rings.length - 1) * n, e = P.length / 3 - 1; for (let i = 0; i < n; i++) I.push(l + i, e, l + (i + 1) % n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const CAP_V = `in vec4 iP,iA,iB;in vec3 iC;uniform mat4 uM;out vec3 vQ,vN,vP,vE;flat out vec4 vA,vB;flat out vec3 vC;
void main(){float w=iP.w,h=(w-1.)*.5;vec3 p=position;p.x+=sign(p.x)*h*step(.0001,abs(p.x));vQ=p;float c=cos(iA.x),s=sin(iA.x);vec3 q=vec3(p.x,p.y*c+p.z*s,p.z*c-p.y*s)+iP.xyz,n=vec3(normal.x,normal.y*c+normal.z*s,normal.z*c-normal.y*s);mat4 M=uM;vec4 W=M*vec4(q,1.);vP=W.xyz;vN=normal;
  vec3 e=(inverse(M)*vec4(cameraPosition,1.)).xyz-iP.xyz;e=vec3(e.x,e.y*c-e.z*s,e.z*c+e.y*s);vE=p-e;vA=iA;vB=iB;vC=iC;gl_Position=projectionMatrix*viewMatrix*W;}`;
// iA: tilt, light, seed, warmth. iB: width, cell on the legend sheet, powder, engraving
export const CAP_F = `uniform sampler2D tKeys,tBar;uniform mat4 uM;in vec3 vQ,vN,vP,vE;flat in vec4 vA,vB;flat in vec3 vC;
void main(){vec3 n=normalize(vN),v=normalize(vE);float w=vB.x,hw=(w-1.)*.5,seed=vA.z,light=vA.y,top=smoothstep(.55,.85,n.y);vec2 tu=n.y>.6?vQ.xz:abs(n.x)>abs(n.z)?vQ.zy+3.:vQ.xy+7.;
  vec3 tx=texture(tIce,tu*.42+seed*vec2(3.7,5.1)).rgb;float pw=tx.g;vec2 dg=vec2(texture(tIce,tu*.42+seed*vec2(3.7,5.1)+vec2(.004,0.)).g,texture(tIce,tu*.42+seed*vec2(3.7,5.1)+vec2(0.,.004)).g)-pw;
  float close=smoothstep(2.6,.5,length(vE));if(close>.01){vec3 t2=texture(tIce,tu*1.9+seed*vec2(1.7,8.3)).rgb;pw=mix(pw,pw*.55+t2.g*.6,close);dg+=close*.8*(vec2(texture(tIce,tu*1.9+seed*vec2(1.7,8.3)+vec2(.006,0.)).g,texture(tIce,tu*1.9+seed*vec2(1.7,8.3)+vec2(0.,.006)).g)-t2.g);}
  float ex=max(abs(vQ.x)-hw,0.),edge=smoothstep(.27,.47,max(ex,abs(vQ.z)))*(1.-top*.55),frost=clamp((pw*1.5-.72)*(.10+.90*edge)+edge*edge*.16+smoothstep(.22,.0,vQ.y)*.20,0.,1.)*vB.z;
  // letters and the engraved bar are clear ice: light comes straight up through them
  float ink=0.;if(top>.01){if(vB.w>.5){vec2 q=vec2((vQ.x+hw+.33)/(2.*hw+.66),(vQ.z+.30)/.60);ink=texture(tBar,vec2(q.x,1.-q.y)).r;}else if(vB.y>=0.){vec2 q=vec2(vQ.x+min(hw,.42),vQ.z)/.74+.5;q=clamp(q,.02,.98);ink=texture(tKeys,(vec2(mod(vB.y,8.),7.-floor(vB.y/8.))+vec2(q.x,1.-q.y))/8.).r*step(abs(vQ.x+min(hw,.42)),.36);}ink*=top;}
  frost*=1.-.85*ink;vec3 nb=normalize(n+vec3(dg.x,0.,dg.y)*(.9+1.2*frost)*(n.y>.6?1.:.4)+.10*frost*(tx-.5));
  // inside: four steps along the bent ray, towards a lamp under the middle; two sheets of cracks on the way
  vec3 r=refract(v,nb,.76);float g=0.,cr=0.;for(int i=0;i<4;i++){float t=.04+.17*float(i);vec3 q=vQ+r*t;q.x-=clamp(q.x,-hw,hw);float d=dot(q-vec3(0.,-.10,0.),q-vec3(0.,-.10,0.));g+=exp(-d*6.2)*(1.-.12*float(i));}
  vec3 q1=vQ+r*.16,q2=vQ+r*.42;cr=texture(tIce,q1.xz*.36+q1.y*.25+seed*vec2(1.3,2.9)).b+.8*texture(tIce,q2.xz*.30+q2.y*.2+seed*vec2(4.1,.7)).b;if(close>.01)cr+=close*.7*texture(tIce,q1.xy*.9+q1.z*.6+seed*vec2(6.1,3.3)).b;
  vec3 lamp=vC*light,deep=lamp*lamp*vec3(.55,.8,1.),c=vec3(.002,.006,.012)+vec3(.004,.012,.024)*uSky*(.4+.6*max(n.y,0.));
  c+=lamp*(g*g*.40+cr*(g*.62+.10)+frost*(.08+.30*g+.26*exp(-vQ.y*4.)))+deep*g*.55+lamp*ink*(1.25+.9*g);
  vec3 N=normalize(mat3(uM)*nb),V=normalize(mat3(uM)*v),E=env(reflect(V,N),.05+.35*frost);float f=.04+.96*pow(1.-max(dot(-v,nb),0.),5.);
  c+=E*(f*(1.-.5*frost)+.035)+frost*vec3(.60,.82,1.)*.020*uSky*(.35+max(N.y,0.));c+=vec3(.55,.80,1.)*pow(1.-max(dot(-v,n),0.),3.)*(.05+.42*light*dot(vC,vec3(.33)))*(.4+.6*edge);
  c+=vA.w*vec3(1.,.30,.06)*(.10+.9*g)*1.25;o=enc(c);}`;
export class Board {
  constructor(rich) {
    this.group = new THREE.Group(); this.rich = rich; const n = KEYS.length, g = new THREE.InstancedBufferGeometry(), c = capGeometry(rich); g.index = c.index; g.setAttribute('position', c.attributes.position); g.setAttribute('normal', c.attributes.normal); g.instanceCount = n; const A = (s, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(s, a); return a; }; this.P = A('iP', 4); this.A = A('iA', 4); this.B = A('iB', 4); this.C = A('iC', 3);
    this.k = KEYS.map((k) => ({ d: 0, v: 0, held: 0, flash: 0, l: 0, c: [0, 0, 0] })); this.tKeys = new THREE.CanvasTexture(printKeys(['', '', '', ''])); this.tKeys.anisotropy = 8; this.bar = document.createElement('canvas'); this.bar.width = 1024; this.bar.height = 96; this.tBar = new THREE.CanvasTexture(this.bar); this.tBar.anisotropy = 8; this.U = { tKeys: { value: this.tKeys }, tBar: { value: this.tBar }, uM: L.uB };
    this.caps = new THREE.Mesh(g, mat(CAP_V, CAP_F, this.U, { side: THREE.DoubleSide })); this.caps.frustumCulled = false; this.group.add(this.caps); KEYS.forEach((k, i) => { this.B.setXYZW(i, k.w, i === SPACE ? -1 : i, 1, i === SPACE ? 1 : 0); });
    // the tray: a slab with rounded edges, cracks that move with the eye, lamps that show through the side
    const shape = (x, z, r) => { const s = new THREE.Shape(); s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.absarc(x - r, -z + r, r, -PI / 2, 0); s.lineTo(x, z - r); s.absarc(x - r, z - r, r, 0, PI / 2); s.lineTo(-x + r, z); s.absarc(-x + r, z - r, r, PI / 2, PI); s.lineTo(-x, -z + r); s.absarc(-x + r, -z + r, r, PI, PI * 1.5); return s; }; const slab = new THREE.ExtrudeGeometry(shape(7.98, 2.98, .42), { depth: .80, bevelEnabled: true, bevelSize: .10, bevelThickness: .10, bevelSegments: 5, curveSegments: 14 }); slab.rotateX(PI / 2); slab.translate(0, -.02, 0);
    this.tray = new THREE.Mesh(slab, mat('out vec3 vQ,vN,vP,vE;void main(){vQ=position;vN=normal;vec4 w=uB*vec4(position,1.);vP=w.xyz;vE=position-(uBi*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*w;}', `in vec3 vQ,vN,vP,vE;void main(){vec3 n=normalize(vN),v=normalize(vE);vec2 tu=n.y>.6?vQ.xz:abs(n.x)>abs(n.z)?vQ.zy+3.:vQ.xy+7.;vec3 tx=texture(tIce,tu*.30).rgb;float up=smoothstep(.7,.95,n.y),well=up*step(abs(vQ.x),7.62)*step(abs(vQ.z),2.62);
      float frost=clamp(tx.g*1.5-.75,0.,1.)*(.35+.65*smoothstep(-.35,-.85,vQ.y))*(1.-well);vec3 nb=normalize(n+(tx-.5)*vec3(.12,.05,.12)*(1.+frost));vec3 r=refract(v,nb,.76);
      vec3 g=vec3(0.);float cr=0.;for(int i=0;i<5;i++){vec3 q=vQ+r*(.06+.34*float(i));vec2 b=clamp(q.xz,vec2(-7.4,-2.4),vec2(7.4,2.4));float d=length(q.xz-b)+max(q.y+.05,0.)+max(-q.y-.55,0.);g+=led(b,1.6)*exp(-d*2.1)*.30;}cr=texture(tIce,(vQ+r*.3).xz*.22+(vQ+r*.3).y*.3).b+.7*texture(tIce,(vQ+r*.9).xz*.17+.4).b;
      vec3 c=vec3(.002,.005,.010)+vec3(.004,.010,.018)*uSky;c+=g*(.55+cr*1.5+frost*.6);c+=well*(led(vQ.xz,0.)*1.05-c*.4);
      vec3 N=normalize(mat3(uB)*nb),V=normalize(mat3(uB)*v);float f=.04+.96*pow(1.-max(dot(-v,nb),0.),5.);c+=env(reflect(V,N),.03+.3*frost)*(f+.04)*(1.-.7*well)+frost*vec3(.6,.82,1.)*.022*uSky;c+=(led(clamp(vQ.xz,vec2(-7.4,-2.4),vec2(7.4,2.4)),2.4)*.5+.04)*vec3(.6,.85,1.)*pow(1.-max(dot(-v,n),0.),3.5)*(1.-well);o=enc(c);}`, {}, { side: THREE.DoubleSide })); this.tray.frustumCulled = false; this.group.add(this.tray);
    // sockets on the back edge: a cable, a small switch with three notches
    const hole = (x, w, h, z) => { const s = new THREE.Shape(), r = h / 2; s.moveTo(-w / 2 + r, -r); s.lineTo(w / 2 - r, -r); s.absarc(w / 2 - r, 0, r, -PI / 2, PI / 2); s.lineTo(-w / 2 + r, r); s.absarc(-w / 2 + r, 0, r, PI / 2, PI * 1.5); const g = new THREE.ShapeGeometry(s, 12); g.rotateY(PI); g.translate(x, -.42, z); return g; }, flat = (g, f, u = {}) => { const m = new THREE.Mesh(g, mat('out vec3 vQ;void main(){vQ=position;gl_Position=projectionMatrix*viewMatrix*uB*vec4(position,1.);}', 'in vec3 vQ;' + f, u, { side: THREE.DoubleSide })); m.frustumCulled = false; this.group.add(m); return m; };
    flat(hole(-5.4, .74, .27, -3.086), 'void main(){vec2 p=vec2(vQ.x+5.4,vQ.y+.42);float r=.135,d=length(vec2(max(abs(p.x)-.235,0.),p.y));vec3 c=mix(vec3(.004),vec3(.30,.36,.42),smoothstep(.100,.112,d)*smoothstep(.136,.128,d))*(.5+p.y*3.);c+=vec3(.28,.32,.36)*step(abs(p.y),.022)*step(abs(p.x),.19);o=enc(c);}'); flat(hole(-3.7, .92, .24, -3.086), 'void main(){vec2 p=vec2(vQ.x+3.7,vQ.y+.42);float k=.02;vec3 c=vec3(.004,.006,.010);float d=length(vec2(max(abs(p.x+.28)-.06,0.),p.y));c=mix(c,vec3(.55,.70,.82)*(.6+p.y*3.),smoothstep(.092,.080,d));for(int i=0;i<3;i++)c+=vec3(.5,.8,1.)*smoothstep(.018,.008,length(p-vec2(float(i)*.2-.05,0.)));o=enc(c);}');
  }
  print(rows) { this.tKeys.image = printKeys(rows); this.tKeys.needsUpdate = true; }
  engrave(t) { const c = this.bar, g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let p = 74; do { g.font = `${p}px "Verglas Givre"`; if ('fontVariationSettings' in g) g.fontVariationSettings = '"wght" 700, "ELSH" 16'; p -= 3; } while (g.measureText(t).width > 960 && p > 20); g.fillText(t, 512, 50); this.tBar.needsUpdate = true; }
  press(i, hold = .09) { const k = this.k[i]; if (!k) return; k.held = Math.max(k.held, hold); k.flash = 1; } down(i) { const k = this.k[i]; if (k) { k.held = 9; k.flash = 1; } } up(i) { const k = this.k[i]; if (k) k.held = 0; }
  // light(key, state) gives the lamp of each key: [r, g, b]; lift: extra height per key; warm: how hot Escape is; hide: a key taken away
  tick(dt, light, o) {
    const h = Math.min(dt, .033), D = LED.data; D.fill(0); for (let i = 0; i < KEYS.length; i++) {
      const k = KEYS[i], s = this.k[i]; s.held -= dt; const to = s.held > 0 ? 1 : 0; const n = Math.ceil(h / .005), q_ = h / n; for (let a = 0; a < n; a++) { s.v += ((to - s.d) * 1500 - s.v * (to ? 58 : 44)) * q_; s.d += s.v * q_; } s.flash *= Math.exp(-dt * 3.6); const c = light(k, s), up = o.lift ? o.lift(k) : 0, W_ = i === ESC ? o.warm : o.heat ? o.heat(k) : 0; s.c = c;
      this.P.setXYZW(i, k.x, k.h + .05 - s.d * .20 + up, k.z, o.hide === i ? 0 : k.w); if (o.hide === i) this.P.setY(i, -40); this.A.setXYZW(i, k.tilt, 1, (i * .618) % 1, W_); this.C.setXYZ(i, c[0], c[1], c[2]); this.B.setZ(i, i === ESC ? .15 : i === SPACE ? .4 : clamp(1 - W_ * 1.4) * (o.frost ?? 1));
      const x0 = Math.round((k.x - k.w / 2 + 8) * 2), x1 = Math.round((k.x + k.w / 2 + 8) * 2), y0 = (k.z + 2.5) * 2; for (let y = y0; y < y0 + 2; y++) for (let x = x0; x < x1; x++) { const q = (y * LED.w + x) * 4, e = k.w > 2.5 ? .8 : 1; D[q] = clamp(c[0] * e + W_ * .9) * 255; D[q + 1] = clamp(c[1] * e + W_ * .26) * 255; D[q + 2] = clamp(c[2] * e + W_ * .05) * 255; D[q + 3] = 255; }
    } LED.tex.needsUpdate = true; for (const a of [this.P, this.A, this.B, this.C]) a.needsUpdate = true;
  }
}
```

What to keep when you change it: ice is not glass. It is cloudy inside, brighter near the lamp, darker at the sides, with white powder in the hollows, bubbles, and a sharp highlight along the edges. The letters are frosted on top, so they catch the light from below.

## 5. The switch

**`js/parts.js`**

```js
// What is under a key, taken apart along its axis: housing with two pins, spring, stem, lid. The cap itself is the key of the keyboard, lifted.
import * as THREE from 'three';
import { V3, mat } from './light.js';
const PI = Math.PI, M = () => new THREE.Matrix4(), T = (x, y, z) => M().makeTranslation(x, y, z);
export const OFF = [1.56, 2.26, 2.90, 3.62, 4.26]; // housing, spring, stem, lid, cap: how far each one goes up
const slab = (w, h, d, r = .03, b = .012) => { const s = new THREE.Shape(), x = w / 2 - b, y = d / 2 - b; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 5 }); g.rotateX(-PI / 2); g.translate(0, -h / 2 + b, 0); return g; };
export class Parts {
  constructor() {
    const L_ = [], put = (g, part, kind, x) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); if (x) g.applyMatrix4(x); L_.push([g, part, kind]); };
    // kinds: 0 smoky ice, 1 steel, 2 the stem, 3 gold
    put(slab(.70, .34, .70, .06), 0, 0, T(0, -.36, 0)); put(slab(.78, .06, .78, .05), 0, 0, T(0, -.16, 0)); put(new THREE.CylinderGeometry(.10, .10, .20, 24), 0, 0, T(0, -.60, 0)); for (const [x, z] of [[-.19, -.12], [.13, -.26]]) { put(slab(.075, .36, .022, .006, .004), 0, 3, T(x, -.68, z)); } for (const s of [-1, 1]) put(new THREE.CylinderGeometry(.045, .040, .12, 16), 0, 0, T(s * .25, -.58, 0)); put(new THREE.CylinderGeometry(.055, .055, .26, 20), 0, 0, T(0, -.10, 0));
    { const pts = []; for (let i = 0; i <= 260; i++) { const t = i / 260, a = t * PI * 2 * 9.5; pts.push(V3(Math.cos(a) * .125, -.30 + t * .56, Math.sin(a) * .125)); } put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 620, .016, 8), 1, 1); }
    put(slab(.42, .20, .30, .04), 2, 2, T(0, -.02, 0)); put(slab(.34, .10, .24, .03), 2, 2, T(0, .12, 0)); put(slab(.27, .24, .085, .012, .006), 2, 2, T(0, .27, 0)); put(slab(.085, .24, .27, .012, .006), 2, 2, T(0, .27, 0)); for (const s of [-1, 1]) put(slab(.06, .26, .16, .015, .008), 2, 2, T(s * .20, -.18, .02)); put(new THREE.CylinderGeometry(.05, .05, .18, 18), 2, 2, T(0, -.20, 0));
    // the lid: four walls and a roof with an opening
    const w = (sx, sy, sz, x, y, z) => put(slab(sx, sy, sz, .02), 3, 0, T(x, y, z)); w(.70, .24, .07, 0, 0, .315); w(.70, .24, .07, 0, 0, -.315); w(.07, .24, .56, .315, 0, 0); w(.07, .24, .56, -.315, 0, 0); w(.17, .05, .60, .235, .13, 0); w(.17, .05, .60, -.235, .13, 0); w(.32, .05, .15, 0, .13, .22); w(.32, .05, .15, 0, .13, -.22);
    let n = 0, k = 0; for (const [g] of L_) { n += g.attributes.position.count; k += g.index.count; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 2), I = []; let a = 0; for (const [g, part, kind] of L_) { P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3); for (let i = 0; i < g.attributes.position.count; i++) { K[(a + i) * 2] = part; K[(a + i) * 2 + 1] = kind; } for (const i of g.index.array) I.push(i + a); a += g.attributes.position.count; } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('aK', new THREE.BufferAttribute(K, 2)); G.setIndex(I);
    this.U = { uE: { value: 0 }, uAt: { value: V3() }, uGlow: { value: new THREE.Color(.5, .8, 1) }, uTw: { value: 0 }, uPush: { value: 0 } };
    this.mesh = new THREE.Mesh(G, mat(`in vec2 aK;uniform float uE,uTw,uPush;uniform vec3 uAt;out vec3 vQ,vN,vP,vE;flat out vec2 vK;void main(){float O[4]=float[4](${OFF.slice(0, 4).map((x) => x.toFixed(2)).join()});int p=int(aK.x+.5);vec3 q=position;if(p==1)q.y=-.30+(q.y+.30)*mix(.62-.25*uPush,1.,smoothstep(0.,.5,uE));float a=uTw*float(p)*.25,c=cos(a),s=sin(a);q.xz=mat2(c,s,-s,c)*q.xz;vec3 n=normal;n.xz=mat2(c,s,-s,c)*n.xz;vQ=q;q.y+=O[p]*uE-(p==2?uPush*.16:0.);vec4 w=uB*vec4(q+uAt,1.);vP=w.xyz;vN=mat3(uB)*n;vE=w.xyz-cameraPosition;vK=aK;gl_Position=projectionMatrix*viewMatrix*w;}`, `uniform vec3 uGlow;uniform float uE;in vec3 vQ,vN,vP,vE;flat in vec2 vK;void main(){vec3 N=normalize(vN),V=normalize(vE);if(dot(N,V)>0.)N=-N;float f=pow(1.-max(dot(-V,N),0.),4.);vec3 c;vec3 tx=texture(tIce,vQ.xy*.5+vQ.zx*.4).rgb;
      if(vK.y<.5){vec3 n=normalize(N+(tx-.5)*.10);float g=exp(-dot(vQ,vQ)*2.2);float e=pow(1.-max(dot(-V,n),0.),2.);c=vec3(.002,.006,.012)+uGlow*(.035+.75*e+.30*g*g+tx.b*.55*(.3+g)+smoothstep(.72,.95,tx.g)*.16)*(.55+.45*N.y)+env(reflect(V,n),.03)*(.05+.95*f);}
      else if(vK.y<1.5){c=env(reflect(V,N),.06)*vec3(.95,1.,1.05)*1.3+uGlow*.10+vec3(.03,.04,.05);}
      else if(vK.y<2.5){float d=max(N.y,0.)*.5+.5;float l=max(dot(N,normalize(vec3(.35,.8,.5))),0.);c=uGlow*vec3(.42,.78,1.)*(.10+.62*l*l+.16*d+.55*f+.25*exp(-pow((vQ.y+.1)*4.,2.)))+env(reflect(V,N),.06)*(.12+.8*f);}
      else c=env(reflect(V,N),.08)*vec3(1.5,1.05,.45)*1.2+vec3(.16,.10,.03);o=enc(c);}`, this.U, { side: THREE.DoubleSide })); this.mesh.frustumCulled = false;
  }
}
```

`uE` (0 to 1) is how far it is open. The cap is the G key itself, lifted by `OFF[4] · uE`. When it is fully open the stem is pressed once in a while (`max(0, sin 1.5 t)^8`). The four names are HTML; an SVG line goes from each part, projected on the screen, to its name. Keep the names on the page: never under the header, never past the right edge.

## 6. The lake

Black ice, y = 0. It mirrors the scene (a second camera under the ice, at reduced size, softened with depth), shows cracks at three depths that slide against each other when the camera moves, and carries the word: the text is drawn on a small canvas, laid 0.4 under the surface, and read through the frosted ice with a little blur.

**`js/lake.js`**

```js
// The lake: black ice that mirrors the keyboard, with cracks at three depths and the words you type frozen underneath. And what falls and rises over it: snow, a little steam.
import * as THREE from 'three';
import { L, V3, mat } from './light.js';
const S = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export class Lake {
  constructor(r) {
    this.r = r; this.c = document.createElement('canvas'); this.c.width = 2048; this.c.height = 512; this.t = new THREE.CanvasTexture(this.c); this.t.anisotropy = 8; this.t.generateMipmaps = true; this.t.minFilter = THREE.LinearMipmapLinearFilter; this.mir = new THREE.WebGLRenderTarget(8, 8, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = false;
    this.U = { tMir: { value: this.mir.texture }, uMir: { value: new THREE.Matrix4() }, tTxt: { value: this.t }, uTxt: { value: new THREE.Vector4(0, 6, 10, 2.5) }, uInk: { value: 0 }, uDeep: { value: .5 }, uHue: { value: new THREE.Color(.45, .80, 1.) }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uTurn: { value: 0 } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), mat('out vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', `uniform sampler2D tMir,tTxt;uniform mat4 uMir;uniform vec4 uTxt,uHole;uniform float uInk,uDeep,uTurn;uniform vec3 uHue;in vec3 vP;
    vec2 tq(vec2 p){p-=uTxt.xy;float c=cos(uTurn),s=sin(uTurn);p=vec2(p.x*c+p.y*s,p.y*c-p.x*s);return vec2(p.x/uTxt.z+.5,.5-p.y/uTxt.w);}
    float ink(vec2 p,float lod){vec2 q=tq(p);vec2 e=smoothstep(vec2(-.25),vec2(.06),q)*smoothstep(vec2(1.25),vec2(.94),q);return textureLod(tTxt,clamp(q,.004,.996),lod).r*(lod>3.?e.x*e.y:step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.));}
    float crack(vec2 p,float s){return texture(tIce,p*s).b;}
    // the light of the keyboard as it lands on the ice
    vec3 fall(vec3 p){vec3 b=(uBi*vec4(p,1.)).xyz;vec2 c=clamp(b.xz,vec2(-7.4,-2.4),vec2(7.4,2.4));float d=length(vec3(b.xz-c,min(b.y+.6,0.)*.9+max(b.y,0.)*.6));return led(c,2.8)*(exp(-d*.85)*.95+.16/(1.+d*d*.10));}
    void main(){vec3 e=vP-cameraPosition;float far=length(e);vec3 V=e/far;vec3 t1=texture(tIce,vP.xz*.075).rgb,t2=texture(tIce,vP.xz*.021+.37).rgb;vec2 g=vec2(texture(tIce,vP.xz*.075+vec2(.003,0.)).g,texture(tIce,vP.xz*.075+vec2(0.,.003)).g)-t1.g;
      vec3 N=normalize(vec3(g.x*.10+(t2.g-.5)*.03,1.,g.y*.10+(t2.r-.3)*.02)),r=refract(V,N,.76);float dn=1./max(-r.y,.12);vec2 p1=vP.xz+r.xz*dn*uDeep,p2=vP.xz+r.xz*dn*1.1,p3=vP.xz+r.xz*dn*2.6;
      float c0=crack(vP.xz,.075),c1=crack(vP.xz+r.xz*dn*.18+3.1,.050),c2=crack(p2+7.7,.034),c3=crack(p3+1.7,.024);
      float a=ink(p1,.8),b1=ink(p1,3.2),b2=ink(vP.xz+r.xz*dn*.25,5.);vec3 lt=fall(vP+vec3(0.,.02,0.)),ld=fall(vec3(p2.x,-1.1,p2.y));vec3 hue=uHue;
      vec3 c=vec3(.0014,.0030,.0052)+vec3(.0012,.004,.007)*uSky;c+=(lt+vec3(.010,.020,.034)*uSky)*(c0*.75+c1*.65)+(ld+vec3(.006,.014,.024)*uSky)*(c2*.60+c3*.42)+lt*.030;
      c+=hue*uInk*(a*1.05+b1*.34+b2*(.10+1.7*(c0+c1)+1.0*c2));
      // where the keyboard goes through: a ring of broken ice
      if(uHole.w>.01){vec3 b=(uBi*vec4(vP,1.)).xyz;vec3 q=abs(b-vec3(0.,-.45,0.))-vec3(8.05,.62,3.05);float d=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);float n=texture(tIce,vP.xz*.16).g,k=smoothstep(.16+.55*n,.0,d);c+=uHole.w*k*(.10+.9*n)*(lt*1.1+vec3(.10,.17,.24)*uSky);float an=atan(b.x*.4,b.z+b.y);float ray=smoothstep(.93,1.,vn1(an*7.))*smoothstep(4.5,.3,d);c+=uHole.w*ray*(lt+vec3(.05,.09,.13)*uSky)*.8;}
      vec4 m=uMir*vec4(vP,1.);vec2 uv=m.xy/m.w*.5+.5+N.xz*vec2(.35,.6);vec3 R=textureLod(tMir,uv,1.6+1.2*t1.g).rgb;R=R*R*2.5;vec3 Rb=textureLod(tMir,uv,4.2).rgb;Rb=Rb*Rb*2.5;float F=.045+.955*pow(1.-max(-V.y,0.),4.2);c+=mix(R,Rb,.35)*F*(1.-.5*c0)*1.05;c+=env(reflect(V,N),.12)*F*.35;
      c*=exp(-max(far-14.,0.)*.055);o=enc(c);}`.replace('void main(){vec3 e=vP', 'float vn1(float x){float i=floor(x),f=fract(x);return mix(h21(vec2(i,3.)),h21(vec2(i+1.,3.)),f*f*(3.-2.*f));}\n    void main(){vec3 e=vP'), this.U)); this.mesh.frustumCulled = false; this.say('');
  }
  say(t) { if (t === this.was) return; this.was = t; const g = this.c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 512); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let p = 470; const F = () => { g.font = `${p}px "Verglas Givre"`; }; F(); if ('fontVariationSettings' in g) g.fontVariationSettings = '"wght" 760, "ELSH" 16'; while (g.measureText(t).width > 1960 && p > 90) { p -= 14; F(); } g.fillText(t, 1024, 268); this.t.needsUpdate = true; }
  size(w, h) { this.mir.setSize(Math.max(8, w >> 1), Math.max(8, h >> 1)); }
  // the scene once more, seen from under the ice
  mirror(scene, cam, hide) { const k = this.cam; k.projectionMatrix.copy(cam.projectionMatrix); const M = new THREE.Matrix4().makeScale(1, -1, 1); k.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, M); k.matrixWorld.copy(k.matrixWorldInverse).invert(); k.projectionMatrixInverse.copy(cam.projectionMatrixInverse); this.U.uMir.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); /* the image of a mirrored world: a point of the ice is at the same place in both */ for (const o of hide) o.visible = false; const a = scene.matrixWorldAutoUpdate; this.r.setRenderTarget(this.mir); this.r.clear(); k.matrixWorldAutoUpdate = false; this.r.render(scene, k); scene.matrixWorldAutoUpdate = a; for (const o of hide) o.visible = true; }
}
export class Air {
  constructor(n) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('iS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; this.g = g; this.n = n; this.U = { uC: { value: V3() }, uAmt: { value: 0 }, uFall: { value: 0 }, uPx: { value: 1 }, uTint: { value: new THREE.Color(.75, .9, 1) } };
    this.mesh = new THREE.Mesh(g, mat(`in vec4 iS;uniform vec3 uC;uniform float uFall,uPx,uAmt;out vec2 q;out float vK;void main(){q=position.xy;vec3 b=vec3(22.,13.,20.),s=iS.xyz*b;s.y-=uFall*(.7+.6*iS.w);s.x+=sin(uFall*.6+iS.w*20.)*.5+uFall*.12;vec3 p=mod(s-uC+b*.5,b)-b*.5+uC;p.y=max(p.y,.02);vec4 v=viewMatrix*vec4(p,1.);float z=-v.z,r=(.010+.022*iS.w*iS.w)*(1.+smoothstep(5.,1.2,z)*3.);v.xy+=q*max(r,uPx*z*.8);vK=smoothstep(.6,2.2,z)*smoothstep(22.,9.,z)*step(iS.w*.6+iS.x*.4,uAmt)*min(1.,r/(uPx*z*.8))/(1.+smoothstep(5.,1.2,z)*5.);gl_Position=projectionMatrix*v;}`, 'uniform vec3 uTint;in vec2 q;in float vK;void main(){float a=smoothstep(1.,.15,length(q))*vK;o=vec4(sqrt(uTint*.4)*a*.85,a*.0);}', this.U, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
}
// steam over the warm key: a few soft puffs that lean and thin out
export class Steam {
  constructor(n = 16) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array([...Array(n)].flatMap((_, i) => [i / n, (i * .618) % 1])), 2)); g.instanceCount = n; this.U = { uAt: { value: V3() }, uK: { value: 0 } };
    this.mesh = new THREE.Mesh(g, mat('in vec2 iS;uniform vec3 uAt;out vec2 q;out float vA,vS;void main(){q=position.xy;float a=fract(iS.x+uT*.13);vec3 p=(uB*vec4(uAt,1.)).xyz+vec3(sin(a*5.+iS.y*6.)*.16*a+(iS.y-.5)*.36*(1.-a*.4)+a*a*.35,a*2.1,cos(a*4.+iS.y*9.)*.12);vec4 v=viewMatrix*vec4(p,1.);v.xy+=q*(.16+.52*a);vA=smoothstep(0.,.14,a)*pow(1.-a,1.5);vS=iS.y;gl_Position=projectionMatrix*v;}', `uniform float uK;in vec2 q;in float vA,vS;void main(){float r=length(q);vec2 p=q*.16+vec2(vS*3.,vS*5.-uT*.035);float n=texture(tIce,p).g*.6+texture(tIce,p*2.1+.3).g*.4;float a=smoothstep(1.,.0,r+(n-.5)*1.1)*vA*uK;o=vec4(sqrt(mix(vec3(.60,.75,.9),vec3(1.,.42,.14),vA*vA*1.2)*.4)*a*.34,0.);}`, this.U, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
}
```

`uTxt` says where the word lies: compute it from the screen. Choose the point of the screen where the word must appear (below the keyboard, clear of the text), send a ray to y = 0 for its middle and both ends, and take centre, width and angle from that. So it reads well from every camera, on every screen.

## 7. The camera

```js
const LONG = [1.7, 2.2, 2.3, 1.8, 1.9, 1.3], STAY = [.60, 1.05, 1.20, .70, .80, 9], START = LONG.map((_, i) => LONG.slice(0, i).reduce((a, b) => a + b, 0));
const G = KEYS[KEY.KeyG], E_ = KEYS[ESC], quat = (a, b, y) => new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), y * RAD).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), b * RAD)).multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), a * RAD)), FLAT = quat(0, 0, 0);
// where the keyboard is (p, q) and what the camera looks at: centre, half height and half width to keep in the frame, turn, from above, roll, lens, side of the words
const scenes = (tall) => [
  { p: V3(1.5, 3.3, 0), q: quat(60, tall ? 66 : 57, -14), c: tall ? V3(1.2, 4.2, 0) : V3(1.7, 4.3, 0), h: tall ? 5.4 : 4.9, w: tall ? 4.2 : 4.6, yaw: 4, up: -11, roll: 0, f: 34, side: 1, ink: tall ? [0, -.30, 1.5, 2.2] : [-.34, -.76, 1.0, 2.3] },
  { p: V3(0, 1.3, 0), q: FLAT, c: V3(G.x + .35, 3.78, G.z), h: 2.92, w: 2.0, yaw: 26, up: -13, roll: 0, f: 34, side: 1, ink: [.1, -.8, .3] },
  { p: V3(0, 1.3, 0), q: FLAT, c: V3(4.2, 1.78, -.5), to: V3(-9.5, 1.78, -.5), h: 0, d: 5.4, yaw: 90, up: -2.2, roll: 0, f: 50, side: 0, ink: [0, -.8, .3] },
  { p: V3(0, 1.3, 0), q: FLAT, c: V3(-6.1, 1.45, -2.2), h: 1.75, w: 2.3, yaw: 211, up: -25, roll: 0, f: 34, side: -1, ink: [0, -.8, .3] },
  { p: V3(0, tall ? 7.4 : 3.7, 0), q: tall ? quat(54, 62, 16) : quat(50, -11, 16), c: V3(0, tall ? 7.4 : 3.7, 0), h: tall ? 7.7 : 4.2, w: tall ? 4.6 : 7.8, yaw: 352, up: -9, roll: 0, f: 34, side: 1, ink: tall ? [0, -.18, 1.5, 2] : [.36, -.80, .8, 2] },
  { p: V3(0, 1.12, 0), q: FLAT, c: tall ? V3(0, 1.2, 1.35) : V3(0, 1.2, .55), h: tall ? 2.6 : 3.4, w: tall ? 4.7 : 8.5, yaw: 360, up: -50, roll: 0, f: 30, side: 1, ink: tall ? [0, -.2, 1.3, 1.5] : [.36, -.84, .8, 1.5] },
];
```

`p`, `q`: where the keyboard is. `c`: what the camera looks at, `h` and `w`: half height and half width that must stay in the picture. `yaw`, `up`: from where. `f`: lens in degrees. `side`: on which side the words are (1 left, −1 right). The third scene has no size but a distance and a path (`to`): that is the flight.

**The words come first.** Measure the text of each scene and give the scene the rectangle that is left (on an upright phone: what is above the words). Distance = the larger of `h / (tan(f/2) · hy)` and `w / (tan(f/2) · aspect · hx)`, with hx and hy the free shares of width and height; then move the picture into the middle of that rectangle with `camera.setViewOffset`. The camera never goes below y = .35.

```js
function at(s) {
  let i = 0; while (i < 5 && s >= START[i + 1] - .04) i++; const a = START[i] + STAY[i], b = i < 5 ? START[i + 1] - .04 : 99, u = clamp((s - a) / (b - a)), t = u * u * u * (u * (6 * u - 15) + 10), j = Math.min(5, i + 1), A = SC[i], B = SC[j], P = places[i], N = places[j], q = pose; const run = (o, n) => { const p = clamp((s - START[n] + .04) / (STAY[n] + .04)); return o.to ? w.copy(o.c).lerp(o.to, p * .82 + .18 * S(p)).clone() : o.c; };
  q.c.lerpVectors(run(A, i), run(B, j), t); q.p.lerpVectors(A.p, B.p, t); q.q.slerpQuaternions(A.q, B.q, t); q.yaw = mix(A.yaw, B.yaw, t); q.up = mix(A.up, B.up, t); q.f = mix(A.f, B.f, t); q.d = Math.exp(mix(Math.log(P.d), Math.log(N.d), t)); q.x = mix(P.x, N.x, t); q.y = mix(P.y, N.y, t); q.k = i + t * (j - i); q.i = i; q.u = t; q.ink = (t < .5 ? P : N).ink; q.wet = Math.abs(t - .5) * 2; const hump = Math.sin(Math.PI * t); if (i === 1) { q.up -= 26 * hump; q.d *= 1 + .35 * hump; } if (i === 2) { q.up -= 20 * hump; q.d *= 1 + .6 * hump; } q.hump = hump; return q;
}
```

On top: `s` is smoothed (`s += (target − s)(1 − e^(−7 dt))`), the camera breathes by ± 1° and follows the pointer by ± 3°, comes 14 % closer in the first 3.4 s, and the keyboard floats by .16 in the fifth scene.

## 8. Typing

- `keydown`: find the key by `event.code`, press it (`board.press`), start a ripple there, play the sound. `event.key` gives the letter for the lake. Backspace takes one off, Enter clears, more than 13 letters start a new word. Leave the browser's own shortcuts alone (Ctrl, Cmd, Alt), and do not swallow the space bar when a button or a link has the focus. In the engraving field the keys still move on the screen.
- A press is a spring (see `Board`), always computed in small steps so that a slow frame cannot make a key fly away.
- Mouse and finger: a ray in keyboard coordinates against the plane y = .62 gives the key.
- Escape: `warmth = 1`, a puff of steam, falls back in 4 s.
- A ghost types the first words at the start, and again after 14 s without a letter.

## 9. The lamps

```js
const COLD = [.36, .74, 1], out = [0, 0, 0];
function lamp(k, s) {
  const t = clock, x = k.x, z = k.z; let R = 0, g = 0, b = 0; const add = (c, a) => { R += c[0] * a; g += c[1] * a; b += c[2] * a; };
  if (modeK[0] > .01) add(COLD, modeK[0] * (.60 + .10 * Math.sin(t * .9 + x * .35 + z * .8)));
  if (modeK[1] > .01) { const a = .5 + .5 * Math.sin(x * .48 + Math.sin(z * .8 + t * .45) * 1.4 - t * 1.15), e = .16 + .62 * Math.pow(.5 + .5 * Math.sin(x * .29 - t * .8 + z * .5), 2); add([mix(.04, .62, a), mix(1, .20, a), mix(.50, 1, a)], modeK[1] * e); }
  if (modeK[2] > .01) add([.42, .60, 1], modeK[2] * (.10 + .95 * (s.flake || 0)));
  if (modeK[3] > .01) { const d = Math.hypot(x - E_.x, (z - E_.z) * 1.4), f = S((thaw * 17 - d) / 4.5); add(COLD, modeK[3] * .30 * (1 - f)); add([1, .44, .12], modeK[3] * f * (.40 + .10 * Math.sin(t * 2.1 + x + z * 2))); }
  for (const q of ripples) { const d = Math.hypot(x - q.x, z - q.z), e = d - q.t * 11; if (e > 2.2 || e < -4) continue; add([.62, .88, 1], q.k * .9 * Math.exp(-e * e * .9) * Math.exp(-q.t * 1.9)); }
  const y = 1 - lampo.dim * S((Math.hypot(x - lampo.x, z - lampo.z) - lampo.r) / 3); R *= y; g *= y; b *= y; if (lampo.run) add(COLD, lampo.run * .75 * Math.exp(-Math.pow((x - lampo.rx) * .55, 2))); add([.80, .94, 1], s.flash * .85); if (hover === k.i) add(COLD, .28);
  s.c1 = s.c1 || [0, 0, 0]; out[0] = Math.min(1.3, R); out[1] = Math.min(1.3, g); out[2] = Math.min(1.3, b); return [out[0], out[1], out[2]];
}
```

`modeK` glides from one winter to the next (rate 3.2 per second). `thaw` grows by .22 per second: the front of warmth starts at Escape, and where it has passed the powder melts (`heat`). `lampo` darkens the rest of the keyboard when one key is the subject, and is the light that runs ahead during the flight. In a blizzard every .05 s a flake lands on a random key: its lamp jumps to 1 and falls at 3.2 per second.

## 10. The window

**`js/lens.js`**

```js
// What stands between you and the lake: a window. It blooms a little, and it freezes from the edges when nothing moves.
import * as THREE from 'three';
const pass = (fs, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: 'out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;in vec2 u;out vec4 o;\n' + fs, depthTest: false, depthWrite: false });
export class Lens {
  constructor(r, tIce) {
    this.r = r; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, ...o }); this.main = rt({ depthBuffer: true, samples: 4 }); this.a = rt(); this.b = rt(); this.a2 = rt(); this.b2 = rt(); const v = (value) => ({ value }), P = () => new THREE.Vector2();
    this.hi = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=texture(t,u+d*px).rgb;c+=s*s*2.5;}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(sqrt(c*smoothstep(.10,1.1,l)*.4),1.);}', { t: v(null), px: v(P()) });
    this.bl = pass('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)/11.);vec3 s=texture(t,u+d*float(i)).rgb;c+=s*s*g;w+=g;}o=vec4(sqrt(c/w),1.);}', { t: v(null), d: v(P()) });
    this.U = { t: v(this.main.texture), h1: v(this.a.texture), h2: v(this.a2.texture), tIce: v(tIce), res: v(P()), T: v(0), ice: v(.12), k: v(1), fade: v(0), lit: v(new THREE.Color(.5, .8, 1)), rush: v(0), box: v(new THREE.Vector4()), dim: v(0) };
    this.out = pass(`uniform sampler2D t,h1,h2,tIce;uniform vec2 res;uniform vec4 box;uniform float T,ice,k,fade,rush,dim;uniform vec3 lit;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// one picture of ferns, folded into the four corners and bent a little so that they differ
vec2 fern(vec2 p){float a=res.x/res.y;p+=.030*vec2(sin(p.y*7.+1.3)+.5*sin(p.y*17.),sin(p.x*6.+.4)+.5*sin(p.x*13.+2.));vec2 q=(.5-abs(p-.5))*2.+.10;q=max(q,0.);q.x*=a;q*=a>1.?.62:.80;float f=texture(tIce,clamp(q*vec2(.62,.80),.002,.998)).r;return vec2(f,(min(q.x,q.y)-.06)*1.35);}
vec3 S(vec2 p){vec3 c=texture(t,clamp(p,.001,.999)).rgb;return c*c*2.5;}
void main(){vec2 p=u*res;vec2 f=fern(u);float dx=fern(u+vec2(1.6*k,0.)/res).x-f.x,dy=fern(u+vec2(0.,1.6*k)/res).x-f.x;float grow=smoothstep(ice+.05,ice-.16,f.y+.10*(1.-f.x)),a=f.x*grow;vec2 w=vec2(dx,dy)*.020*grow;
  vec2 c=u-.5;vec3 col;if(rush>.01){col=vec3(0.);for(int i=0;i<6;i++){float s=1.-rush*.045*dot(c,c)*4.*float(i)/5.;col+=S(.5+c*s+w);}col/=6.;}else col=S(u+w);vec3 b1=texture(h1,u+w).rgb,b2=texture(h2,u+w).rgb;b1=b1*b1*2.5;b2=b2*b2*2.5;col+=b1*.30+b2*.42;
  vec2 m=max(abs(p-box.xy)-box.zw,0.);col*=1.-.62*dim*smoothstep(1.,0.,length(m)/(min(res.x,res.y)*.26));
  col*=1.-.38*smoothstep(.30,.95,length(c*vec2(1.,.9)));vec3 light=lit*.10+b2*2.2+vec3(.020,.032,.045);col=mix(col,col*.55,grow*.35);col+=a*light*(.75+.9*clamp(dx-dy,-.5,.5))+a*a*light*.5;
  col=1.-exp(-col*1.55);col=mix(col,col*col*(3.-2.*col),.20);col=pow(col,vec3(1./2.2));float fr=floor(T*24.);col+=(h(floor(p/k)+fr*vec2(17.,31.))-.5)*.030;o=vec4(col*fade,1.);}`, this.U);
  }
  size(W, H, d) { const w = Math.round(W * d), h = Math.round(H * d); this.main.setSize(w, h); for (const [t, k] of [[this.a, 4], [this.b, 4], [this.a2, 16], [this.b2, 16]]) t.setSize(Math.max(8, w / k | 0), Math.max(8, h / k | 0)); this.U.res.value.set(w, h); this.U.k.value = d; this.w = w; this.h = h; this.d = d; }
  draw(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  finish(T) { const { hi, bl } = this, go = (f, t, x, y) => { bl.uniforms.t.value = f.texture; bl.uniforms.d.value.set(x, y); this.draw(bl, t); }; hi.uniforms.t.value = this.main.texture; hi.uniforms.px.value.set(1 / this.w, 1 / this.h); this.draw(hi, this.a); go(this.a, this.b, 1 / this.a.width, 0); go(this.b, this.a, 0, 1 / this.a.height); go(this.a, this.b2, 1.3 / this.a2.width, 0); go(this.b2, this.a2, 0, 1.3 / this.a2.height); this.U.T.value = T; this.draw(this.out, null); }
}
```

`ice` is how far the frost has grown: .62 when the page opens, then .13, plus .42 after `idle > 7 s` over 24 s, plus .10 during the flight. It grows slowly (rate .5) and draws back quickly (3.2). Any key, scroll or movement sets `idle` to 0. `rush` blurs the edges when the camera is fast. The picture is darkened softly behind the text (`box`, `dim`), never with a box in CSS.

## 11. Headlines that freeze

**`js/type.js`**

```js
// Headlines that freeze: every letter starts as a handful of sparks, the sparks grow and join. The typeface is made of small crystals whose shape and weight are axes.
const S = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export class Freeze {
  constructor(el, calm) { this.el = el; this.calm = calm; this.l = []; this.on = false; this.done = true; }
  set(lines) { this.el.setAttribute('aria-label', lines.join(' ')); this.el.innerHTML = lines.map((t) => `<span class="ln" aria-hidden="true">${[...t].map((c) => c === ' ' ? '<i class="sp">&nbsp;</i>' : `<i>${c}</i>`).join('')}</span>`).join(''); this.l = [...this.el.querySelectorAll('i')].map((e, i) => ({ e, r: (i * .618) % 1, s: '' })); if (this.on || this.calm) for (const q of this.l) this.put(q, 1); else this.hide(); }
  put(q, k) { const o = k <= 0 ? 0 : Math.min(1, k * 5), w = Math.round((160 + 500 * S((k - .12) / .80)) / 20) * 20, sh = Math.round(mix(14, 16, S((k - .30) / .5)) * 4) / 4, s = `${o.toFixed(2)}|${w}|${sh}`; if (s === q.s) return; q.s = s; q.e.style.opacity = o; q.e.style.fontVariationSettings = `"wght" ${w},"ELGR" 1,"ELSH" ${sh}`; }
  hide() { this.on = false; this.done = true; for (const q of this.l) this.put(q, 0); }
  say(t) { if (this.on) return; this.on = true; this.done = false; this.t0 = t; }
  tick(t) { if (this.done || this.calm) return; const e = t - this.t0, n = this.l.length; let end = true; this.l.forEach((q, i) => { const k = (e - i * Math.min(.035, .5 / n) - q.r * .22) / .95; this.put(q, k); if (k < 1) end = false; }); this.done = end; }
}
const mix = (a, b, t) => a + (b - a) * t;
```

## 12. Words

**`js/copy.js`**

```js
// Every word of the page, in English and French. The keyboard itself changes too: QWERTY in English, AZERTY in French.
export const COPY = {
  en: {
    title: 'Verglas: a keyboard that does not melt', desc: 'Sixty-one keys cut like ice and lit from below. Type, it holds.', other: 'FR', otherName: 'Version française', sound: ['Turn the sound on', 'Turn the sound off'], nav: ['Keyboard', 'Switch', 'Crevasse', 'Escape', 'Winters', 'Reserve'],
    first: 'black ice', key: 'Key', rows: ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'],
    s: [
      { h: ['Type hard.', 'It holds.'], p: 'Verglas, French for black ice, is a 61-key keyboard cut like ice and lit from below. It does not melt: we left one on a radiator all summer.', hint: ['Type on your own keyboard. Go on.', 'Tap the keys.'] },
      { h: ['Cracks,', 'never breaks.'], p: 'Under every key, a switch you can change by hand. It sounds like one step on a frozen lake: short, clean, slightly worrying.', parts: [['Keycap', '1.5 mm'], ['Stem', '45 g, straight down'], ['Spring', '14 mm'], ['Housing', 'two pins, no solder']] },
      { h: ['Stay in', 'the middle.'], p: 'To an ant, this is a crevasse. One lamp per key, two millimetres of air between the rows, and no crumbs. They freeze.' },
      { h: ['One warm', 'key.'], p: 'Escape stays at 31 °C, the temperature of a hand that hesitates. Rest a finger on it when the meeting drags on.', specs: [['Cable', 'USB-C, 1000 times a second'], ['Air', 'three devices, forty days']] },
      { h: ['Pick your', 'winter.'], p: 'The lamps know four of them. They remember the last one.', modes: [['Firn', 'White, calm, very early'], ['Aurora', 'Green and violet, on the move'], ['Blizzard', 'Every flake lights a key'], ['Thaw', 'The warmth of Escape spreads']] },
      { h: ['In your name.'], p: 'The space bar is engraved before it ships, at no charge. Eighteen letters. Check your spelling.', field: 'Your text', engraved: 'do not lick', buy: 'Reserve mine, €189', bought: 'Reserved. Dress warmly.', note: 'Verglas is a made-up brand. No lake was harmed.' },
    ],
  },
  fr: {
    title: 'Verglas : un clavier qui ne fond pas', desc: 'Soixante et une touches taillées comme de la glace, éclairées par dessous. Tapez, ça tient.', other: 'EN', otherName: 'English version', sound: ['Mettre le son', 'Couper le son'], nav: ['Clavier', 'Interrupteur', 'Crevasse', 'Échap', 'Hivers', 'Réserver'],
    first: 'verglas', key: 'Touche', rows: ['²&é"\'(-è_çà)=', 'azertyuiop^$*', 'qsdfghjklmù', 'wxcvbn,;:!'],
    s: [
      { h: ['Tapez fort.', 'Ça tient.'], p: 'Verglas est un clavier de 61 touches taillées comme de la glace, éclairées par dessous. Il ne fond pas : on en a laissé un tout l’été sur un radiateur.', hint: ['Tapez sur votre clavier. Là, maintenant.', 'Touchez les touches.'] },
      { h: ['Craque', 'sans casser.'], p: 'Sous chaque touche, un interrupteur qui se change à la main. Il fait le bruit d’un pas sur un lac gelé : court, net, un peu inquiétant.', parts: [['Capuchon', '1,5 mm'], ['Tige', '45 g, bien droit'], ['Ressort', '14 mm'], ['Boîtier', 'deux broches, sans soudure']] },
      { h: ['Restez', 'au milieu.'], p: 'Pour une fourmi, c’est une crevasse. Une lampe par touche, deux millimètres d’air entre les rangées, et pas une miette. Elles gèlent.' },
      { h: ['Une seule', 'touche chaude.'], p: 'Échap reste à 31 °C, la température d’une main qui hésite. Posez un doigt dessus quand la réunion s’éternise.', specs: [['Câble', 'USB-C, 1 000 fois par seconde'], ['Sans fil', 'trois appareils, quarante jours']] },
      { h: ['Choisissez', 'votre hiver.'], p: 'Les lampes en connaissent quatre. Elles se souviennent du dernier.', modes: [['Névé', 'Blanc, calme, très tôt'], ['Boréale', 'Vert et violet, ça bouge'], ['Tempête', 'Chaque flocon allume une touche'], ['Dégel', 'La chaleur d’Échap gagne tout le monde']] },
      { h: ['À votre nom.'], p: 'La barre d’espace est gravée avant l’envoi, sans supplément. Dix-huit lettres. Relisez-vous.', field: 'Votre texte', engraved: 'ne pas lécher', buy: 'Réserver le mien, 189 €', bought: 'Réservé. Couvrez-vous.', note: 'Verglas est une marque inventée. Aucun lac n’a été abîmé.' },
    ],
  },
};
```

## 13. Layout and colour

Text `#e9f6ff` on black, secondary text `#9db7ca`, orange `#ff8a3c` only for warmth. The one button is a block of ice: white, 12 px corners, a blue edge under it that disappears when it is pressed. Header: the name in Givre, six links with a fine line under the current one, language, sound. No boxes, no cards: words on the left, the keyboard on the right, each scene.

Upright phone: the keyboard above, the words below, no links; the keyboard leans more so that it fills the narrow picture (the `tall` values above). On phones the browser bars come and go: lay the scenes out in 100 svh, draw the canvas in 100 lvh, ignore resizes that change neither. When the size does change (a phone turned, a window made larger), stay at the same place of the story: remember the position in screens, measure again, then scroll to position × new height at once, and treat a scroll event that arrives before the new height was measured as such a change. Keep the bottom right corner (200 × 46 px) free.

## 14. Sound

Off until asked for, all synthesised. One key is one step on ice: noise at 5200 Hz for 18 ms, noise at 1500 Hz for 30 ms, a knock from 205 to 120 Hz, two thin rings at 2350 and 3720 Hz, all a little different for each key and lower for wide ones; letting go is a small tick. The lake sings: a tone that falls from 5200 to 420 Hz in .15 s while another goes from 2600 to 130 in .3 s, then two weaker echoes: in a sheet of ice high notes travel first. Wind through a narrow band around 260 Hz, a creak every 5 to 13 s.

## 15. Access

The four winters are a radio group with arrow keys, the engraving a labelled field, language and sound are buttons. English and French, picked from the browser, with a switch. With reduced motion: no breathing camera, no snow, the letters stand still, links jump, the frost stays at the edges. The canvas is decoration: every word is real text.

## 16. Before the first picture

Compile, then draw one full frame, switch included, and wait until the graphics card has finished it (`fenceSync`, then ask `clientWaitSync` every 25 ms; otherwise the first visit freezes for half a second) before the loading screen goes away. If frames get late, `pace.js` lowers the resolution by steps of 18 %, never below half, and goes back up if it made no difference:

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

- Type quickly with both hands, hold a key, press two at once: every key goes down and comes back to exactly 0.
- Type "hello": the lake says hello, in English and in French, at the same place of the screen on every page size.
- The switch opens and closes with the scroll, both ways; when it is closed the G key is where it was.
- Four winters, then reload: the last one is still on.
- Leave the page alone for 30 s: the frost never covers a word. Move the mouse: it is gone in a second.
- Engrave 18 letters: they fit on the bar.
- 390 × 664 (an iPhone with its bars), 375 × 553, 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900 and 2560 × 1080, English and French: no word lies on the keyboard.
