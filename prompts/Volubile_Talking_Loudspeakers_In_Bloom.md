Build **Volubile**, a studio that talks too much. The idea behind everything: **"volubile" is French for a talkative person, and "volubilis" is the morning glory, a flower shaped like a loudspeaker that opens at dawn and climbs whatever stands still. So the page is one street corner, one mast, three horn loudspeakers, and hundreds of real 3D flowers growing out of them.** Scrolling walks round the mast and moves the clock from six in the morning to ten at night.

What the visitor sees and does:

1. **The first seconds.** Sunrise, seen from the pavement, through the frame of an old film camera. A chrome mast with two orange horns and a cream one, a station clock on an arm, sparrows. Vines climb, leaves unroll, buds turn and open, and the mouths of the horns fill up with morning glories. An orange date stamp in the corner shows today's date and the hour of the scene.
2. **A day in eight scenes.** The scroll turns the camera round the mast: 6.12 am, 8.06, 10.21, noon, 3.30 pm, 5.45, 7.30, 9.42 pm. The sun moves, the shadows move, the clouds change colour, the hands of the clock and the date stamp agree. In the evening the flowers close, the clock lights up, the stars come out.
3. **Flowers that step aside.** The pointer is a hand in the leaves: everything near it leans away on a spring and comes back.
4. **Press a loudspeaker.** It says something nobody understands, as in every station. The flowers in its mouth shake with every syllable, the words appear as a subtitle, the birds leave, fly round the mast and come back.
5. **Headlines that are said.** Each letter opens like a mouth, wide and heavy, and closes again. When a loudspeaker talks, the headline moves with it; under the pointer it opens again.
6. **"Louder."** A fader, 0 to 11, called "Volume of flowers". At 0 the metal is bare; at 11 nothing can be seen but flowers, the loudspeaker squeals and says "That is a lot of flowers."
7. **Mind the cables.** Round the back: amplifier, needle, cables, and the four steps of the job.
8. **They couldn't get a word in.** Four clients. Point at one and its colour climbs the mast from the bottom, flower by flower.
9. **Your turn.** It is night and quiet. Type something: every letter is a syllable, the loudspeaker repeats it, and the flowers wake up in the dark and glow.

It must run at a steady 60 fps on a laptop. 240 flowers and 450 leaves, all instanced: 48 draw calls and 370,000 triangles per frame, the shadow map included. Never fake motion with a low frame rate, an image sequence or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no model files, no environment map.

Files: `index.html`, `css/style.css`, `js/main.js` (scroll, camera, words, talking), `js/light.js` (the day), `js/mast.js`, `js/ink.js` (everything printed), `js/garden.js` (vines, leaves, flowers), `js/birds.js`, `js/lens.js` (the camera), `js/type.js` (headlines), `js/voice.js`, `js/copy.js`, `js/pace.js`.

One canvas, `position: fixed`, full screen, behind the text. The page is ordinary HTML: eight sections with a sticky stage of 100 svh each. Everything advances from one `tick(dt)`, `dt` capped at 50 ms.

Names used by the excerpts of `main.js` below:

```js
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, S = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, near = (r, dt) => 1 - Math.exp(-dt * r);
```

`sc` is the scroll in screens, smoothed, `scT` the real one. `step` is a test mode, `still` means reduced motion. `mid(horn, k)`: a point k in front of the mouth of a horn. `places[i]`: distance and shift of the camera for scene i, computed from the measured text (section 7). `wake`: how awake the flowers are at night, 1.25 after typing, falling by .035 per second.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/volubile/` (link to the files or download them into the same paths). 0.3 MB in all.

| File | What it is |
|---|---|
| `assets/petals.webp` | Two corollas seen from above, side by side, 1024 × 512: magenta and white with a pink star. Each is centred in its square; the distance from the middle is the distance along the petal. |
| `assets/leaf.webp` | One heart-shaped leaf, tip up, with transparency. The stalk is at the bottom, at 9 % of the height. |
| `assets/sky.webp` | Clouds: red = how much light a cloud holds, green = how much cloud there is, blue = its relief. Repeats when mirrored. |
| `fonts/voix.woff2` | "Volubile Voix", headlines. Variable: width 50 – 150, weight 100 – 900. |
| `fonts/texte.woff2` | "Volubile Texte", everything else. Variable: width 75 – 100, weight 400 – 700. |

## 3. The day

Eight hours of the same street. Every surface, metal, petal, leaf or bird, uses the same five things: a sun with one shadow map, a sky with real clouds, the roofs around, the ground, and later the lamp of the clock. The sun turns with the camera so that each scene keeps its light.

**`js/light.js`**

```js
// The day. Eight hours of the same street, and the light everything shares: a sun, a sky with real clouds, the roofs around, one shadow map.
import * as THREE from 'three';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const u = (value) => ({ value }), col = () => u(new THREE.Color());
export const L = { uSunD: u(V3(.3, .5, .8)), uSunC: col(), uZen: col(), uHor: col(), uGnd: col(), uClL: col(), uClS: col(), uStar: u(0), uLamp: u(0), uLampP: u(V3()), uDrift: u(0), uT: u(0), tSky: u(null), tSh: u(null), uShM: u(new THREE.Matrix4()), uShT: u(1 / 1536) };
// hour, top of the sky, horizon, ground, sun colour and strength, where the sun is (to the right of the camera's scene, height), clouds in the light and in the shade, stars, lamp
const DAY = [
  [6.2, 0x3a74d2, 0xffbe9c, 0x7a6660, 0xffc08a, 4.4, 58, 17, 0xeaa892, 0x6c6eb0, 0, .30],
  [8.1, 0x2462cc, 0xa9cdf2, 0x807a72, 0xffe0b8, 4.4, 44, 30, 0xd9d3d6, 0x6f92cc, 0, 0],
  [10.35, 0x1a58c8, 0x86bdf2, 0x8a8578, 0xfff0d8, 4.4, 38, 44, 0xd2dae6, 0x6a94d4, 0, 0],
  [12, 0x1550c4, 0x7db8f2, 0x908b7e, 0xfff6e8, 4.6, -34, 54, 0xd4dce8, 0x6c98d8, 0, 0],
  [15.5, 0x1f5ac8, 0x97c4f0, 0x8d8474, 0xffecca, 4.4, -48, 38, 0xdcd8d6, 0x6f92cc, 0, 0],
  [17.75, 0x3568c0, 0xffcf96, 0x8a7560, 0xffc878, 4.4, 26, 24, 0xeec49a, 0x6f80ba, 0, 0],
  [19.5, 0x3d489c, 0xff8a54, 0x5e4a54, 0xff9450, 4.4, -52, 13, 0xf08c68, 0x57508e, .06, .25],
  [21.7, 0x0b1336, 0x2c3a78, 0x0f1224, 0x8fa8ff, 1.7, 62, 36, 0x3c4a84, 0x121a42, 1, 1],
];
const C = DAY.map((d) => [2, 1, 1, 1, 1].length && [d[1], d[2], d[3], d[4], d[8], d[9]].map((h) => new THREE.Color(h))), S = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
// k: which scene, with decimals. yaw: from where the camera looks, so that the sun turns with it
export function hour(k, yaw) {
  const i = Math.max(0, Math.min(DAY.length - 2, Math.floor(k))), t = S(k - i), a = DAY[i], b = DAY[i + 1], A = C[i], B = C[i + 1], put = (q, n, g = 1) => q.value.copy(A[n]).lerp(B[n], t).multiplyScalar(g);
  put(L.uZen, 0, .92); put(L.uHor, 1, .95); put(L.uGnd, 2); put(L.uSunC, 3, mix(a[5], b[5], t)); put(L.uClL, 4, 1.05); put(L.uClS, 5);
  const az = yaw + mix(a[6], b[6], t) * Math.PI / 180, el = mix(a[7], b[7], t) * Math.PI / 180; L.uSunD.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  L.uStar.value = mix(a[10], b[10], t); L.uLamp.value = mix(a[11], b[11], t); return mix(a[0], b[0], t);
}
export const HEAD = `precision highp float; precision highp int;
uniform vec3 uSunD,uSunC,uZen,uHor,uGnd,uClL,uClS,uLampP; uniform float uStar,uLamp,uDrift,uT,uShT; uniform sampler2D tSky; uniform highp sampler2D tSh; uniform mat4 uShM;
float h11(float n){return fract(sin(n*127.1)*43758.5453);} float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=dot(i,vec3(1.,57.,113.));return mix(mix(mix(h11(n),h11(n+1.),f.x),mix(h11(n+57.),h11(n+58.),f.x),f.y),mix(mix(h11(n+113.),h11(n+114.),f.x),mix(h11(n+170.),h11(n+171.),f.x),f.y),f.z);}
vec3 grad(vec3 d){float t=pow(clamp(d.y*1.18+.07,0.,1.),.56);vec3 c=mix(uHor,uZen,t);float s=max(dot(d,uSunD),0.);return c+uSunC*(.028*pow(s,5.)+.07*pow(s,40.));}
vec3 sky(vec3 d,float lod){vec3 c=grad(d);vec2 uv=vec2(atan(d.x,-d.z)*.31831+uDrift,(asin(clamp(d.y,-1.,1.))+.27)/1.42);vec4 k=textureLod(tSky,uv,lod);float a=k.r*smoothstep(1.,.86,uv.y)*smoothstep(-.02,.08,uv.y);return mix(c,mix(uClS,uClL,k.g)+uSunC*.018*k.g*k.g,a);}
// what a polished thing sees: the sky, then a line of roofs, then the street
vec3 around(vec3 r,float rough){float az=atan(r.x,r.z),top=.05+.10*vn(vec3(az*3.,1.,2.))*step(.35,vn(vec3(floor(az*9.),3.,1.)))+.03*vn(vec3(az*14.,5.,1.));vec3 s=sky(normalize(vec3(r.x,max(r.y,.02),r.z)),rough*7.);vec3 g=mix(uGnd*.32,uGnd*1.05,smoothstep(0.,-.75,r.y));float w=.012+rough*.42;return mix(g,s,smoothstep(top-w,top+w,r.y));}
vec3 amb(vec3 n){return mix(uGnd*.62,mix(uHor,uZen,.45)*.86,smoothstep(-.75,.75,n.y));}
float shadow(vec3 P,vec3 N){vec4 q=uShM*vec4(P+N*.028,1.);vec3 p=q.xyz*.5+.5;if(p.x<.01||p.x>.99||p.y<.01||p.y>.99)return 1.;float s=0.,a=6.2832*h21(gl_FragCoord.xy);mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a))*uShT*2.1;for(int i=0;i<6;i++){float f=float(i);vec2 o=m*vec2(cos(f*2.4),sin(f*2.4))*sqrt((f+.5)/6.);s+=step(p.z-.0011,texture(tSh,p.xy+o).r);}return s/6.;}
vec3 lamp(vec3 P,vec3 N){vec3 d=uLampP-P;float r=dot(d,d);return vec3(1.,.70,.38)*uLamp*max(dot(N,d/sqrt(r))*.8+.2,0.)*3.4/(1.+r*.55);}
vec3 surf(vec3 alb,float met,float rgh,vec3 N,vec3 V,vec3 P,float ao){
  float nv=max(dot(N,V),.001),nl=max(dot(N,uSunD),0.),sh=nl>0.?shadow(P,N):0.;vec3 H=normalize(V+uSunD);float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),a=rgh*rgh,a2=a*a,dd=nh*nh*(a2-1.)+1.;
  float D=min(a2/(3.1416*dd*dd),60.),k=(rgh+1.)*(rgh+1.)*.125,G=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));vec3 F0=mix(vec3(.04),alb,met),F=F0+(1.-F0)*pow(1.-vh,5.),dif=alb*(1.-met)*.3183;
  vec3 Fa=F0+(max(vec3(1.-rgh),F0)-F0)*pow(1.-nv,5.);return (dif+D*G*F)*uSunC*nl*sh+dif*3.1416*.80*amb(N)*ao+around(reflect(-V,N),rgh)*Fa*mix(ao,1.,.25*met)+dif*lamp(P,N)*3.;}
vec4 enc(vec3 c){return vec4(sqrt(clamp(c*.5,0.,1.)),1.);}
`;
export const mat = (vs, fs, uniforms = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...L, ...uniforms }, vertexShader: 'precision highp float; uniform float uT;\n' + vs, fragmentShader: HEAD + 'out vec4 o;\n' + fs, ...o });
export const depth = (vs, uniforms = {}, fs = 'void main(){o=vec4(1.);}', o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uT: L.uT, ...uniforms }, vertexShader: 'precision highp float; uniform float uT;\n' + vs, fragmentShader: 'precision highp float; out vec4 o;\n' + fs, side: THREE.DoubleSide, ...o });
// the sky itself, one triangle behind everything
export function dome(cam) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const inv = u(new THREE.Matrix4());
  const m = new THREE.Mesh(g, mat('uniform mat4 uInv;out vec3 vD;void main(){vec4 p=uInv*vec4(position.xy,1.,1.);vD=p.xyz/p.w;gl_Position=vec4(position.xy,1.,1.);}', `in vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=sky(d,0.);float s=max(dot(d,uSunD),0.);
    if(uStar>.01&&d.y>-.1){vec2 q=vec2(atan(d.x,-d.z)*38.,asin(d.y)*38.);for(int i=0;i<2;i++){vec2 g=floor(q),f=fract(q)-.5;float r=h21(g+float(i)*17.);vec2 o=vec2(h21(g+3.1),h21(g+7.7))-.5;float b=smoothstep(.10*r+.02,0.,length(f-o*.7))*step(.62,r);c+=vec3(.85,.9,1.)*b*uStar*(.35+.65*sin(uT*(1.+r*3.)+r*40.)*.5+.3)*r*smoothstep(.55,.12,textureLod(tSky,vec2(atan(d.x,-d.z)*.31831+uDrift,(asin(d.y)+.27)/1.42),1.).r);q=q*1.9+11.;}}
    c+=uSunC*smoothstep(.9994,.99975,s)*1.2*(1.-uStar*.2);o=enc(c);}`, { uInv: inv }, { depthWrite: false, depthFunc: THREE.LessEqualDepth })); m.frustumCulled = false; m.renderOrder = 9;
  m.aim = () => { inv.value.copy(cam.projectionMatrix).multiply(new THREE.Matrix4().extractRotation(cam.matrixWorldInverse)).invert(); }; return m;
}
```

The hours of the scenes are `HOURS` in the texts below. Shadow map: orthographic camera ± 4.1, near 2, far 26, 14 units away in the direction of the sun, 1536² (1024² on small screens), `DepthTexture`. Before the picture, draw everything once from the sun with the `depth()` materials (`mesh.userData.d`); what has none casts no shadow.

## 4. The mast

One unit is roughly the size of a horn's mouth. The pole is the y axis. `HORNS` gives for each horn a matrix: its own z axis comes out of its mouth.

**`js/mast.js`**

```js
// The mast: a chrome pole, three horn loudspeakers, a station clock on an arm, an amplifier at the back and its cables. One mesh for all the metal, a few decals.
import * as THREE from 'three';
import { V3, mat, depth } from './light.js';
import { stickers, face, dial, inside } from './ink.js';
const PI = Math.PI, M4 = () => new THREE.Matrix4(), T = (x, y, z) => M4().makeTranslation(x, y, z), hex = (h) => new THREE.Color(h).toArray();
const ORANGE = hex(0xf2541b), CREAM = hex(0xf4e6cb), CHROME = [.86, .88, .90], DARK = [.022, .021, .022], MINT = hex(0xa8c9b8), STEEL = [.55, .56, .57];
// where the horns look: height on the pole, turn, tilt
export const HORNS = [[1.82, 34, 9, ORANGE, hex(0xffd9b0)], [.20, -37, 2, CREAM, hex(0xf05a1e)], [-1.42, 15, -5, ORANGE, hex(0xffe2c0)]].map(([y, yaw, tilt, out, inn], i) => { const m = T(0, y, 0).multiply(M4().makeRotationY(yaw * PI / 180)).multiply(M4().makeRotationX(-tilt * PI / 180)).multiply(T(0, 0, 1.78)); return { i, y, yaw: yaw * PI / 180, tilt: tilt * PI / 180, m, inv: m.clone().invert(), mouth: V3().applyMatrix4(m), dir: V3(0, 0, 1).transformDirection(m), out, inn, amp: 0 }; });
export const CLOCK = V3(-1.52, 2.42, 0), ARM = 3.28, R = .92, LEN = 1.06, flare = (z) => .15 * Math.exp((z + LEN) * Math.log(R / .15) / LEN);
const BOX = { x: 0, y: -.42, z: -.46, w: 1.06, h: 1.5, d: .5 };

function weld(parts) {
  let n = 0, k = 0; for (const p of parts) { n += p.g.attributes.position.count; k += p.g.index.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), M = new Float32Array(n * 3), I = new Uint32Array(k); let a = 0, b = 0;
  for (const { g, c, m } of parts) { const p = g.attributes.position, q = g.index.array, cnt = p.count; P.set(p.array, a * 3); N.set(g.attributes.normal.array, a * 3); for (let i = 0; i < cnt; i++) { const cc = typeof c === 'function' ? c(g.old[i * 3], g.old[i * 3 + 1], g.old[i * 3 + 2]) : c; C.set(cc, (a + i) * 3); M.set(m, (a + i) * 3); } for (let i = 0; i < q.length; i++) I[b + i] = q[i] + a; a += cnt; b += q.length; }
  const g = new THREE.BufferGeometry(), A = (s, v) => g.setAttribute(s, new THREE.BufferAttribute(v, 3)); A('position', P); A('normal', N); A('aC', C); A('aM', M); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const slab = (w, h, d, r = .03, b = .015) => { const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -d / 2 + b); return g; };
const lathe = (pts, seg = 72) => new THREE.LatheGeometry(pts.map(([z, r]) => new THREE.Vector2(r, z)), seg).applyMatrix4(M4().makeRotationX(PI / 2));
export const curve = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => p.isVector3 ? p : V3(...p)), false, 'centripetal');

const HARD_V = 'in vec3 aC,aM;out vec3 vP,vN,vC,vM;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(modelMatrix)*normal;vC=aC;vM=aM;gl_Position=projectionMatrix*viewMatrix*p;}';
const HARD_F = `in vec3 vP,vN,vC,vM;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),alb=vC;if(dot(N,V)<0.)N=-N;float met=vM.x,rgh=vM.y;
  if(vM.z>1.5){N=normalize(N+(vec3(vn(vP*vec3(9.,3.,9.)),vn(vP*7.+9.),vn(vP*7.+19.))-.5)*.045);rgh+=.09*vn(vP*21.);alb*=.92+.08*vn(vP*60.);}
  else if(vM.z>.5){float n=vn(vP*vec3(9.,1.6,9.)+4.),q=vn(vP*31.)*.7+vn(vP*83.)*.3,d=smoothstep(.50,.92,n);alb*=1.-d*vec3(.16,.22,.30);float c=smoothstep(.845,.865,q+.03*d);alb=mix(alb,vec3(.20,.11,.06),c);rgh=mix(rgh+.22*d,.75,c);N=normalize(N+(vec3(vn(vP*24.),vn(vP*24.+9.),vn(vP*24.+19.))-.5)*.035);}
  o=enc(surf(alb,met,min(rgh,1.),N,V,vP,1.));}`;
const DECAL_V = 'out vec3 vP,vN;out vec2 vU;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(modelMatrix)*normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*p;}';
const DECAL_F = 'uniform sampler2D tMap;uniform float uGlow,uDim;in vec3 vP,vN;in vec2 vU;void main(){vec4 t=texture(tMap,vU);if(t.a<.02)discard;vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(dot(N,V)<0.)N=-N;vec3 a=t.rgb/max(t.a,.001);vec3 c=surf(a*uDim,0.,.32,N,V,vP,1.);c+=a*uGlow*vec3(1.,.80,.52);o=enc(c);o.a=t.a;}';

export class Mast {
  constructor(words) {
    this.group = new THREE.Group(); const parts = [], put = (g, c, m, x) => { if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); } g.old = g.attributes.position.array.slice(); if (x) g.applyMatrix4(x); parts.push({ g, c, m }); };
    const chrome = [1, .10, 2], enamel = [0, .34, 1], rubber = [0, .55, 0], cyl = (r, h, s = 40, r2 = r) => new THREE.CylinderGeometry(r, r2, h, s), ring = (r, t, s = 40) => new THREE.TorusGeometry(r, t, 14, s), rod = (a, b, r, c, m) => { const d = V3().subVectors(b, a), l = d.length(); put(cyl(r, l, 20), c, m, M4().compose(V3().addVectors(a, b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1))); };
    put(cyl(.105, 12, 48), CHROME, chrome, T(0, -2.2, 0)); put(new THREE.SphereGeometry(.14, 32, 20), CHROME, chrome, T(0, 3.86, 0));
    for (const y of [3.28, 2.9, 1.0, -.62, -2.3]) { put(cyl(.135, .13, 40), STEEL, [1, .28, 2], T(0, y, 0)); put(slab(.36, .13, .05), STEEL, [1, .28, 2], T(0, y, .13)); for (const s of [-1, 1]) put(cyl(.026, .10, 6), CHROME, [1, .2, 0], T(s * .145, y, .17).multiply(M4().makeRotationX(PI / 2))); }
    // the horns, turned on a lathe: driver, neck, bell with a rolled lip; inside, the small trumpet that throws the voice back
    for (const h of HORNS) {
      const P = [], Q = [], n = 34, th = .022; for (let i = 0; i <= n; i++) { const z = -LEN + LEN * Math.pow(i / n, .8); P.push([z, flare(z)]); Q.unshift([z - .012 * (1 - i / n), flare(z) - th]); }
      const deep = (x, y, z) => { const k = Math.pow(Math.min(1, Math.max(0, (z + LEN) / LEN)), 1.25); return h.inn.map((c, j) => c * (.05 + .95 * k) * (j ? .9 + .1 * k : 1)); };
      put(lathe(P), h.out, enamel, h.m); put(lathe(Q), deep, [0, .42, 1], h.m); put(ring(R, .036, 72), h.out, enamel, h.m); put(lathe([[-.98, .05], [-.86, .10], [-.66, .20], [-.60, .215], [-.58, .20], [-.60, .15], [-.62, 0]], 40), h.inn.map((c) => c * .42), [0, .4, 1], h.m);
      put(lathe([[-1.02, .16], [-1.12, .17], [-1.15, .27], [-1.18, .295], [-1.48, .295], [-1.52, .27], [-1.55, .20], [-1.56, 0]], 48), CREAM, enamel, h.m); put(ring(.296, .014, 48), STEEL, [1, .25, 2], h.m.clone().multiply(T(0, 0, -1.26))); put(ring(.296, .014, 48), STEEL, [1, .25, 2], h.m.clone().multiply(T(0, 0, -1.40)));
      for (const s of [-1, 1]) { put(slab(.035, .11, .62, .012, .008), STEEL, [1, .3, 2], h.m.clone().multiply(T(s * .335, 0, -1.34))); put(cyl(.045, .05, 6), CHROME, [1, .2, 0], h.m.clone().multiply(T(s * .37, 0, -1.12)).multiply(M4().makeRotationZ(PI / 2))); } put(slab(.70, .11, .035, .012, .008), STEEL, [1, .3, 2], h.m.clone().multiply(T(0, 0, -1.655)));
    }
    // the arm and the clock
    rod(V3(0, ARM, 0), V3(-2.28, ARM, 0), .046, CHROME, chrome); put(new THREE.SphereGeometry(.075, 24, 16), CHROME, chrome, T(-2.3, ARM, 0)); put(new THREE.TubeGeometry(curve([[-.10, 2.9, 0], [-.42, 2.96, 0], [-.70, 3.12, 0], [-.92, ARM - .01, 0]]), 24, .028, 10), CHROME, chrome); for (const s of [-1, 1]) rod(V3(CLOCK.x + s * .17, ARM, 0), V3(CLOCK.x + s * .17, CLOCK.y + .5, 0), .02, CHROME, chrome);
    const K = T(CLOCK.x, CLOCK.y, 0); put(lathe([[-.15, .56], [-.155, .625], [-.12, .655], [0, .665], [.12, .655], [.155, .625], [.15, .56]], 72), ORANGE, enamel, K); for (const s of [-1, 1]) put(ring(.60, .024, 72), CHROME, chrome, K.clone().multiply(T(0, 0, s * .15)));
    // the amplifier
    const B = T(BOX.x, BOX.y, BOX.z); put(slab(BOX.w, BOX.h, BOX.d, .07, .03), MINT, enamel, B); put(slab(.92, 1.34, .05, .05, .02), MINT, enamel, B.clone().multiply(T(0, 0, -.255))); for (let i = 0; i < 6; i++) put(slab(.42, .026, .03, .012, .004), DARK, rubber, B.clone().multiply(T(.19, -.40 - i * .052, -.283))); put(slab(.56, .33, .04, .05, .015), DARK, rubber, B.clone().multiply(T(0, .42, -.275))); put(cyl(.05, .05, 24), CHROME, [1, .2, 0], B.clone().multiply(T(-.38, .02, -.30)).multiply(M4().makeRotationX(PI / 2))); for (const [x, y] of [[-.41, .60], [.41, .60], [-.41, -.60], [.41, -.60]]) put(cyl(.026, .03, 6), CHROME, [1, .2, 0], B.clone().multiply(T(x, y, -.285)).multiply(M4().makeRotationX(PI / 2)));
    for (const y of [.35, -1.2]) put(slab(.5, .08, .16, .02, .01), STEEL, [1, .3, 2], T(0, y, -.17));
    // cables: from the box to every horn, one up to the clock, one down the pole
    const tail = (h) => V3(0, .12, -1.57).applyMatrix4(h.m), wire = (pts, r = .021) => put(new THREE.TubeGeometry(curve(pts), 60, r, 9), DARK, rubber);
    { const a = HORNS.map(tail); wire([[.30, .30, -.46], [.42, .62, -.62], [.30, 1.20, -.44], a[0].clone().add(V3(.16, -.05, -.22)), a[0]]); wire([[-.36, .30, -.46], [-.60, .66, -.62], [-.50, .72, -.20], a[1].clone().add(V3(-.10, .20, -.24)), a[1]]); wire([[.36, -1.14, -.46], [.44, -1.52, -.60], [.30, -1.78, -.34], a[2].clone().add(V3(.10, .16, -.20)), a[2]]); wire([[-.10, .31, -.50], [-.22, .86, -.74], [-.16, 1.70, -.34], [-.13, 2.6, -.06], [-.20, 3.12, -.06], [-.8, 3.20, -.04], [-1.52, 3.0, -.03], [-1.52, 2.98, 0]], .015); wire([[-.12, -1.14, -.46], [-.16, -1.7, -.52], [-.13, -2.6, -.12], [-.12, -4, -.04], [-.12, -6, -.04]], .024); wire([[.10, -1.14, -.50], [.30, -1.66, -.86], [-.24, -2.02, -.74], [-.14, -2.9, -.10], [-.02, -4, -.12], [0, -6, -.12]]); }
    const G = weld(parts); this.hardM = mat(HARD_V, HARD_F, {}, { side: THREE.DoubleSide }); this.hardD = depth('void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}'); const solid = (g) => { const m = new THREE.Mesh(g, this.hardM); m.userData.d = this.hardD; m.frustumCulled = false; this.group.add(m); return m; }; solid(G);
    // printed things
    this.inside = inside(words); const st = stickers(), decal = (g, map, o = {}, glow = 0) => { const m = new THREE.Mesh(g, mat(DECAL_V, DECAL_F, { tMap: { value: map }, uGlow: { value: glow }, uDim: { value: 1 } }, { transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, premultipliedAlpha: true, depthWrite: false, ...o })); m.renderOrder = 2; this.group.add(m); return m; };
    for (const h of HORNS) { const seg = 96, rows = 6, g = new THREE.PlaneGeometry(1, 1, seg, rows), p = g.attributes.position, w = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = w.getX(i) * 2 * PI, v = w.getY(i), z = mix(-.40, -.075, v), r = flare(z) - .030; p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, z + .006); w.setXY(i, -w.getX(i) * 1, 1 - (h.i + 1 - v) / 3); } g.computeVertexNormals(); g.applyMatrix4(h.m); decal(g, this.inside).material.uniforms.uDim.value = .62; }
    const cell = (g, i) => { const w = g.attributes.uv; for (let k = 0; k < w.count; k++) w.setXY(k, (i % 4 + w.getX(k)) / 4, 1 - ((i >> 2) + 1 - w.getY(k)) / 2); return g; }, back = (i, x, y, s, r) => decal(cell(new THREE.PlaneGeometry(s, s), i).applyMatrix4(T(BOX.x + x, BOX.y + y, BOX.z - .283).multiply(M4().makeRotationY(PI)).multiply(M4().makeRotationZ(r))), st), round = (i, y, a, s) => decal(cell(new THREE.CylinderGeometry(.1075, .1075, s, 20, 1, true, a - s / .215, s / .1075), i).applyMatrix4(T(0, y, 0)), st);
    back(0, .27, .06, .42, .14); back(3, -.24, -.42, .40, -.12); back(5, -.24, -.10, .34, .10); back(2, .22, -.18, .40, -.06); round(6, .86, -.3, .30); round(4, -.36, .2, .28); round(7, 2.42, .5, .30); round(1, -2.05, -.35, .32); round(2, -2.75, .4, .34);
    { const g = cell(new THREE.PlaneGeometry(.34, .34), 5); decal(g.applyMatrix4(HORNS[1].m.clone().multiply(T(0, .2975, -1.33)).multiply(M4().makeRotationX(-PI / 2))), st); }
    const f = face(); this.faces = [1, -1].map((s) => { const g = new THREE.CircleGeometry(.585, 64); if (s < 0) g.rotateY(PI); g.translate(CLOCK.x, CLOCK.y, s * .150); const m = decal(g, f, { transparent: false, depthWrite: true }); m.material.uniforms.uDim.value = .60; return m; });
    this.hands = [1, -1].map((s) => { const q = new THREE.Group(); q.position.set(CLOCK.x, CLOCK.y, s * .162); if (s < 0) q.rotation.y = PI; const mk = (w, l, z, c) => { const g = slab(w, l, .012, w * .45, .003); g.translate(0, l / 2 - .07, z); g.old = g.attributes.position.array.slice(); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const m = new THREE.Mesh(weld([{ g, c, m: [0, .4, 0] }]), this.hardM); m.userData.d = this.hardD; q.add(m); return m; }; const hands = [mk(.050, .40, 0, DARK), mk(.036, .56, .014, DARK), mk(.014, .60, .028, hex(0xe0301c))]; this.group.add(q); return hands; });
    const dg = new THREE.PlaneGeometry(.50, .27); dg.rotateY(PI); dg.translate(BOX.x, BOX.y + .42, BOX.z - .297); decal(dg, dial(), { transparent: false, depthWrite: true }, .55); { const g = slab(.010, .20, .006, .004, .001); g.translate(0, .10, 0); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.old = g.attributes.position.array.slice(); this.needle = new THREE.Mesh(weld([{ g, c: DARK, m: [0, .5, 0] }]), this.hardM); this.needle.userData.d = this.hardD; this.needle.position.set(BOX.x, BOX.y + .305, BOX.z - .304); this.needle.rotation.y = PI; this.group.add(this.needle); }
  }
  // h: the hour with decimals; amp: how loud somebody talks
  tick(h, clock, amp, lampOn) { const m = (h % 1) * 60; for (const [a, b, c] of this.hands) { a.rotation.z = -(h % 12) / 12 * 2 * PI; b.rotation.z = -m / 60 * 2 * PI; c.rotation.z = -(Math.floor(clock) + Math.min(1, (clock % 1) * 7)) / 60 * 2 * PI; } for (const f of this.faces) f.material.uniforms.uGlow.value = lampOn * .95; this.needle.rotation.z = -(-.86 + 1.72 * Math.min(1, amp)); }
}
const mix = (a, b, t) => a + (b - a) * t;
```

**`js/ink.js`**

```js
// Everything printed: stickers, the clock face, the needle dial, the words painted inside the horns. All drawn here, no picture files.
import * as THREE from 'three';
const sheet = (w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; Object.assign(t, o); t.redraw = (q) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); (q || f)(g, w, h); t.needsUpdate = true; }; return t; };
const V = (px, wg = 850, wd = 100) => `${wg} ${px}px "Volubile Voix"`;
const word = (g, t, x, y, px, wd = 100, wg = 850) => { g.font = V(px, wg); if ('fontStretch' in g) g.fontStretch = wd > 112 ? 'expanded' : wd < 88 ? 'condensed' : 'normal'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const pill = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, r); g.fill(); };
export const stickers = () => sheet(1024, 512, (g) => {
  const at = (i, f) => { g.save(); g.translate(128 + (i % 4) * 256, 128 + (i >> 2) * 256); f(); g.restore(); };
  at(0, () => { g.fillStyle = '#fff6e6'; g.beginPath(); g.ellipse(0, 0, 122, 82, 0, 0, 7); g.fill(); g.fillStyle = '#e8431c'; g.beginPath(); g.ellipse(0, 0, 112, 72, 0, 0, 7); g.fill(); g.fillStyle = '#fff6e6'; word(g, 'BLA', 0, -26, 58, 130); word(g, 'BLA', 0, 28, 58, 130); });
  at(1, () => { g.fillStyle = '#fff6e6'; g.beginPath(); g.roundRect(-112, -84, 224, 140, 60); g.fill(); g.beginPath(); g.moveTo(-58, 40); g.lineTo(-78, 106); g.lineTo(-2, 48); g.fill(); g.fillStyle = '#23201c'; for (const x of [-52, 0, 52]) { g.beginPath(); g.arc(x, -14, 17, 0, 7); g.fill(); } });
  at(2, () => { g.rotate(-.05); g.fillStyle = '#17140f'; pill(g, 0, 0, 236, 112, 10); g.fillStyle = '#ffd23a'; word(g, 'NE PAS', 0, -24, 46, 112); word(g, 'COUPER', 0, 26, 46, 112); });
  at(3, () => { g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.fill(); g.fillStyle = '#17140f'; for (const x of [-38, 38]) { g.beginPath(); g.ellipse(x, -34, 10, 17, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, 34, 42, 46, 0, 0, 7); g.fill(); g.fillStyle = '#ff6d8c'; g.beginPath(); g.ellipse(0, 58, 26, 18, 0, 0, 7); g.fill(); });
  at(4, () => { g.fillStyle = '#fff6e6'; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.fill(); g.fillStyle = '#7a35d6'; g.beginPath(); g.arc(0, 0, 88, 0, 7); g.fill(); g.fillStyle = '#ffe7f4'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 20 : 84; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
  at(5, () => { g.fillStyle = '#ff7fb4'; pill(g, 0, 0, 220, 150, 26); g.fillStyle = '#fff6e6'; word(g, 'OUI', 0, -30, 62, 130); word(g, 'OUI', 0, 32, 62, 130); });
  at(6, () => { g.fillStyle = '#fff6e6'; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.fill(); g.fillStyle = '#17140f'; word(g, 'CHUT', 0, 4, 54, 100); g.strokeStyle = '#e0261c'; g.lineWidth = 20; g.beginPath(); g.arc(0, 0, 90, 0, 7); g.moveTo(-64, 64); g.lineTo(64, -64); g.stroke(); });
  at(7, () => { g.fillStyle = '#f3ecdc'; pill(g, 0, 0, 236, 150, 12); g.fillStyle = '#17140f'; word(g, 'VOL. 11', 0, -38, 44, 100); let x = -96; for (let i = 0; x < 92; i++) { const w = 2 + (i * 7 % 5) * 1.6; g.fillRect(x, 2, w, 52); x += w + 2 + (i * 5 % 4); } });
});
export const face = () => sheet(512, 512, (g) => {
  g.fillStyle = '#fbf3e2'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.fillStyle = '#1d1a16';
  for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); if (i % 5) g.fillRect(-1.6, -232, 3.2, 12); else g.fillRect(-6, -232, 12, i % 15 ? 30 : 44); g.restore(); }
  g.font = V(27, 800); g.textAlign = 'center'; g.fillStyle = '#e8431c'; g.fillText('volubile', 0, 98);
}, {});
export const dial = () => sheet(256, 128, (g) => {
  g.fillStyle = '#ffe9b0'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#2a2118'; g.lineWidth = 3; g.beginPath(); g.arc(128, 142, 96, Math.PI * 1.22, Math.PI * 1.62); g.stroke(); g.strokeStyle = '#e0261c'; g.lineWidth = 8; g.beginPath(); g.arc(128, 142, 96, Math.PI * 1.62, Math.PI * 1.78); g.stroke();
  g.strokeStyle = '#2a2118'; g.lineWidth = 3; for (let i = 0; i <= 11; i++) { const a = Math.PI * (1.22 + .56 * i / 11), l = i % 5 ? 8 : 15; g.beginPath(); g.moveTo(128 + Math.cos(a) * 99, 142 + Math.sin(a) * 99); g.lineTo(128 + Math.cos(a) * (99 + l), 142 + Math.sin(a) * (99 + l)); g.stroke(); } g.fillStyle = '#2a2118'; g.font = V(20, 800); g.textAlign = 'center'; g.fillText('BLA/s', 128, 106);
});
// three rows, one per horn; the words come from copy.js
export const inside = (words) => { const f = (w) => (g, W, H) => w.forEach((t, i) => { g.save(); g.beginPath(); g.rect(0, i * H / 3, W, H / 3); g.clip(); g.fillStyle = '#fff3dc'; g.font = V(92, 900); g.textAlign = 'left'; g.textBaseline = 'middle'; const m = g.measureText(t).width, n = Math.max(1, Math.round(W / m)); g.scale(W / (m * n), 1); for (let k = 0; k < n; k++) g.fillText(t, k * m, (i + .54) * H / 3); g.restore(); }); const t = sheet(2048, 384, f(words)); t.wrapS = THREE.RepeatWrapping; t.say = (w) => t.redraw(f(w)); return t; };
```

## 5. The garden

The heart of the page. Rules:

- Everything that grows has a birthday `g` between −.24 and 1: the volume (0 to 1.1) at which it comes out. The fader, the opening of the page and the typing at the end all move one number, `vol`, and vines, leaves, stalks and flowers follow by themselves, in the right order: vine, leaf, bud, flower.
- **A flower is a formula, not a model.** `shape(s, a, o)`: s runs along the trumpet, a goes round it, o says how far it has unfurled. A bud is the same trumpet, narrow and twisted by 3.6 rad. So every flower can open and close by itself, with the hour, with its own delay, and shut for a moment on every syllable.
- The photograph is laid on by distance along the petal (`uv = direction · r`), so the star of the flower stays right in a half-open bud. Colour is turned in YIQ (`iB`), which keeps the light of the photograph while a client's colour climbs.
- The hand: each flower and leaf has a spring (stiffness 95, damping 11) and is pushed away from the pointer's ray inside .62 units.

**`js/garden.js`**

```js
// Morning glories. Vines climb the mast, leaves and flowers come out along them, and the mouths of the horns are full of flowers that step aside for the pointer.
import * as THREE from 'three';
import { V3, mat, depth } from './light.js';
import { HORNS, R, LEN, flare, curve, CLOCK, ARM } from './mast.js';
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), S = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const inst = (g, n) => { const q = new THREE.InstancedBufferGeometry(); q.index = g.index; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.instanceCount = n; return q; }, live = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };

// s runs from the stalk to the rim, a goes round, k says how far the flower has unfurled: a bud is the same trumpet, narrow and twisted
const SHAPE = `vec3 shape(float s,float a,float o){float f=clamp((s-.35)/.65,0.,1.);
  float ro=s<.35?mix(.028,.085,s/.35):mix(.085,.5,pow(f,.80));ro*=1.+.030*f*cos(10.*a+.6)+.018*f*cos(5.*a+2.);float zo=s<.35?mix(-.46,-.15,s/.35):-.15*(1.-f)*(1.-f)-.035*f*f*f*f;zo+=.026*f*f*cos(5.*a-1.571);
  float rb=s<.35?mix(.028,.062,s/.35):mix(.062,.018,f*f)+.085*sin(3.1416*pow(f,.8));rb*=1.+.18*sin(3.1416*f)*cos(5.*a);float zb=s<.35?mix(-.46,-.15,s/.35):mix(-.15,.20,f);
  float k=smoothstep(0.,1.,clamp(o*1.4-.4*f,0.,1.)),b=a+(1.-k)*f*3.6,r=mix(rb,ro,k*k),z=mix(zb,zo,k);return vec3(cos(b)*r,sin(b)*r,z);}
mat3 frame(vec3 n,float r){vec3 x=normalize(cross(abs(n.y)>.97?vec3(1.,0.,0.):vec3(0.,1.,0.),n)),y=cross(n,x);float c=cos(r),s=sin(r);return mat3(x*c+y*s,y*c-x*s,n);}
`;
const FLOWER_V = SHAPE + `in vec2 aS;in vec3 iP,iN;in vec4 iA,iB;out vec3 vP,vN;out vec2 vU;out vec4 vK;out float vF,vO;
void main(){float s=aS.x,a=aS.y,o=iA.y;vec3 p=shape(s,a,o),pa=shape(s,a+.05,o)-p,ps=shape(min(s+.03,1.03),a,o)-p;mat3 m=frame(normalize(iN),iA.z);vN=m*normalize(cross(ps,pa)+vec3(0.,0.,1e-5));p*=iA.x;vec4 w=vec4(iP+m*p,1.);vP=w.xyz;
  float f=clamp((s-.35)/.65,0.,1.),r=s<.35?.17*s/.35:mix(.17,1.,pow(f,.80));vU=vec2(cos(a),sin(a))*r;vK=iB;vO=o;vF=mix(f,.15,.35*(1.-o));gl_Position=projectionMatrix*viewMatrix*w;}`;
const FLOWER_F = `uniform sampler2D tPet;uniform float uWake;in vec3 vP,vN;in vec2 vU;in vec4 vK;in float vF,vO;
void main(){vec2 q=vU*.492+.5;q.x=(clamp(q.x,.003,.997)+vK.x)*.5;vec3 a=texture(tPet,q).rgb;float y=dot(a,vec3(.299,.587,.114));vec2 iq=vec2(dot(a,vec3(.596,-.274,-.322)),dot(a,vec3(.211,-.523,.312)));iq=vec2(iq.x*vK.y-iq.y*vK.z,iq.x*vK.z+iq.y*vK.y)*vK.w;a=max(vec3(y+.956*iq.x+.621*iq.y,y-.272*iq.x-.647*iq.y,y-1.106*iq.x+1.703*iq.y),0.);
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP);bool back=dot(N,V)<0.;if(back)N=-N;if(back)a=mix(a,vec3(dot(a,vec3(.33)))*vec3(1.05,.95,1.05),.35)*1.05;
  float nl=dot(N,uSunD),sh=shadow(vP,nl>0.?N:-N),ao=mix(.42,1.,smoothstep(0.,.55,vF));vec3 c=a*(uSunC*sh*(max(nl,0.)*.36+max(-nl,0.)*.30*a+.03)+amb(N)*ao*.86)+a*lamp(vP,N);
  float nv=max(dot(N,V),0.);c+=uSunC*sh*max(nl,0.)*.05*pow(1.-nv,3.);c+=a*a*uWake*vO*(.35+1.5*smoothstep(.75,.0,vF));o=enc(c);}`;
const LEAF_V = SHAPE + `in vec3 iP,iN;in vec4 iA;out vec3 vP,vN;out vec2 vU;out float vB;
void main(){vec2 u=uv;float x=u.x-.5,y=u.y-.09;vec3 p=vec3(x,y,-.30*x*x*4.*iA.y-y*y*iA.y*.55+.05*sin(y*9.+iA.w)*x),n=normalize(vec3(2.4*x*iA.y,1.1*y*iA.y,1.));mat3 m=frame(normalize(iN),iA.z);vN=m*n;vec4 w=vec4(iP+m*(p*iA.x),1.);vP=w.xyz;vU=u;vB=iA.w;gl_Position=projectionMatrix*viewMatrix*w;}`;
const LEAF_F = `uniform sampler2D tLeaf;in vec3 vP,vN;in vec2 vU;in float vB;
void main(){vec4 t=texture(tLeaf,vU);float al=clamp((t.a-.5)/max(fwidth(t.a),.02)+.5,0.,1.);if(al<.02)discard;vec3 a=t.rgb*mix(vec3(.62,.80,.55),vec3(1.05,1.02,.80),fract(vB*7.3));vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(dot(N,V)<0.)N=-N;
  float nl=dot(N,uSunD),sh=shadow(vP,nl>0.?N:-N);vec3 c=a*(uSunC*sh*(max(nl,0.)*.30+max(-nl,0.)*.34*vec3(.9,1.1,.35)+.02)+amb(N)*.62)+a*lamp(vP,N)*.8;vec3 H=normalize(V+uSunD);c+=uSunC*sh*max(nl,0.)*.10*pow(max(dot(N,H),0.),26.)+around(reflect(-V,N),.5)*.05;o=enc(c);o.a=al;}`;
const VINE_V = `in vec3 aCe;in vec2 aG;uniform float uVol;out vec3 vP,vN;void main(){float k=smoothstep(0.,.05,uVol-aG.x);vec4 w=vec4(aCe+normal*aG.y*k,1.);vP=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const STEM_V = `in vec3 iQ,iE;in vec2 iW;in vec2 aS;out vec3 vP,vN;void main(){float s=aS.x;vec3 m=mix(iQ,iE,.5)+vec3(0.,.05,0.),p=mix(mix(iQ,m,s),mix(m,iE,s),s),t=normalize(iE-iQ),x=normalize(cross(t,vec3(.3,1.,.2))),y=cross(t,x);vN=x*cos(aS.y)+y*sin(aS.y);vec4 w=vec4(p+vN*.011*iW.x,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const GREEN_F = `in vec3 vP,vN;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(dot(N,V)<0.)N=-N;vec3 a=mix(vec3(.10,.20,.035),vec3(.21,.30,.06),vn(vP*9.));float nl=max(dot(N,uSunD),0.);o=enc(a*(uSunC*nl*shadow(vP,N)*.34+amb(N)*.7)+a*lamp(vP,N));}`;

export class Garden {
  constructor(tPet, tLeaf, small) {
    this.group = new THREE.Group(); this.f = []; this.l = []; this.strands = []; const F = this.f, Lf = this.l;
    const flower = (p, n, g, s, horn = -1, from = null) => { const r = rnd(), k = r < .30 ? 1 : 0; F.push({ p, n: n.normalize(), g, s, k, h: k ? rnd(-.12, .12) : r > .72 ? rnd(.85, 1.12) : rnd(-.14, .16), hv: 0, spin: rnd(0, TAU), o: rnd(), horn, from, x: V3(), v: V3(), ph: rnd(0, 9) }); }, leaf = (p, n, g, s, horn = -1) => Lf.push({ p, n: n.normalize(), g, s, spin: rnd(-.7, .7) + PI, b: rnd(.35, 1.25), o: rnd(), horn, x: V3(), v: V3(), ph: rnd(0, 9) });
    // in the mouths
    for (const h of HORNS) {
      const w = (x, y, z) => V3(x, y, z).applyMatrix4(h.m), d = (x, y, z) => V3(x, y, z).transformDirection(h.m), N = small ? 28 : 34, g0 = .30 + h.i * .04;
      for (let i = 0; i < N; i++) { const q = Math.sqrt((i + .5) / N), a = i * 2.39996 + h.i, r = q * R * 1.02 + rnd(-.04, .04), x = Math.cos(a) * r, y = Math.sin(a) * r, e = q > .8 ? 1.25 : .8; flower(w(x, y, .18 + .30 * (1 - q * q) + (i % 3 - 1) * .055 + rnd(-.03, .03)), d(x * e + rnd(-.26, .26), y * e + rnd(-.26, .26), 1), g0 + .42 * q + rnd(0, .10), rnd(.42, .53), h.i, w(rnd(-.07, .07), rnd(-.07, .07), -.70)); }
      for (let i = 0; i < 30; i++) { const q = Math.sqrt(rnd(.12, 1.12)), a = rnd(0, TAU), r = q * R, x = Math.cos(a) * r, y = Math.sin(a) * r; leaf(w(x, y, .04 + .20 * (1 - q * q)), d(x * 1.1 + rnd(-.4, .4), y * 1.1 + rnd(-.4, .4), .9), g0 + .30 * q + rnd(0, .1), rnd(.30, .44), h.i); }
      for (let i = 0; i < 13; i++) { const a = -PI / 2 + rnd(-1.15, 1.15), r = R + rnd(.02, .20), x = Math.cos(a) * r, y = Math.sin(a) * r - rnd(0, .14); if (i % 2) leaf(w(x, y, rnd(-.12, .10)), d(x + rnd(-.3, .3), y * .6, .8), g0 + .36 + rnd(0, .15), rnd(.28, .40), h.i); else flower(w(x, y, rnd(.0, .16)), d(x * .8, y * .5, 1), g0 + .42 + rnd(0, .14), rnd(.34, .44), h.i); }
    }
    // along the vines
    const strand = (pts, r, g0, g1, out, fl = .30, lf = .115, big = 1) => { const c = curve(pts), len = c.getLength(); this.strands.push([c, r, g0, g1, len]); let q = 0; for (let s = rnd(.02, .1); s < len; s += lf * rnd(.7, 1.3)) { const t = s / len, p = c.getPointAt(t), o = out(p, t), side = q++ % 2 ? 1 : -1, tan = c.getTangentAt(t), n = o.clone().addScaledVector(V3().crossVectors(tan, o), side * rnd(.4, 1.1)).add(V3(0, rnd(0, .5), 0)); leaf(p.clone().addScaledVector(o, .035), n, mix(g0, g1, t) + rnd(.01, .05), rnd(.20, .34) * big); } if (fl) for (let s = rnd(.1, fl); s < len; s += fl * rnd(.65, 1.35)) { const t = s / len, p = c.getPointAt(t), o = out(p, t), n = o.clone().add(V3(rnd(-.35, .35), rnd(.05, .55), rnd(-.35, .35))); flower(p.clone().addScaledVector(o, .19).add(V3(rnd(-.05, .05), rnd(-.03, .07), rnd(-.05, .05))), n, mix(g0, g1, t) + rnd(.05, .12), rnd(.29, .40) * big, -1); } };
    const radial = (p) => V3(p.x, 0, p.z).normalize();
    for (let k = 0; k < 3; k++) { const pts = []; for (let y = -6.4; y < 3.7 - k * .5; y += .16) { const a = k * 2.1 + y * (1.55 + k * .12), r = .132 + .02 * Math.sin(y * 5 + k); pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); } strand(pts, .017, -.24, .80, radial, .50, .20); }
    for (const h of HORNS) for (let k = 0; k < 2; k++) { const pts = [], w = (x, y, z) => V3(x, y, z).applyMatrix4(h.m), a0 = k * 2.7 + h.i * 1.3 + .6; for (let i = 0; i <= 15; i++) { const t = i / 15, z = mix(-1.62, -.02, t), r = (z > -1.02 ? flare(z) : z > -1.15 ? .18 : .30) + .032, a = a0 + t * 2.6 * (k ? 1 : -1); pts.push(w(Math.cos(a) * r, Math.sin(a) * r, z)); } const ax = V3(0, 0, 1).transformDirection(h.m), c0 = V3(0, 0, 0).applyMatrix4(h.m); strand(pts, .013, .26, .62, (p) => { const e = p.clone().sub(c0); return e.addScaledVector(ax, -e.dot(ax)).normalize(); }, .42, .17, .92); }
    for (const h of HORNS) for (const e of [-.85, .35, 1.0]) { const a = -PI / 2 + e, p = V3(Math.cos(a) * (R + .03), Math.sin(a) * (R + .03), 0).applyMatrix4(h.m), l = rnd(.35, .85), o = V3(0, 0, 1).transformDirection(h.m), sx = rnd(-.10, .10); strand([p, p.clone().add(V3(sx, -.12 * l, 0)).addScaledVector(o, .07), p.clone().add(V3(sx * 2, -.55 * l, 0)).addScaledVector(o, .06), p.clone().add(V3(sx * 1.4, -l, 0)).addScaledVector(o, .02)], .009, .62, .97, () => o.clone().add(V3(rnd(-.7, .7), 0, rnd(-.4, .4))).normalize(), .27, .12, .84); }
    { const o = (p) => V3(rnd(-.3, .3), .35, p.z > 0 ? 1 : -.6).normalize(), pts = []; for (let i = 0; i <= 22; i++) { const x = -2.25 * i / 22, a = i * .9; pts.push([x, ARM + Math.sin(a) * .065, Math.cos(a) * .065]); } strand(pts, .012, .50, .92, () => V3(rnd(-.4, .4), rnd(.2, 1), rnd(-1, 1)).normalize(), .30, .13, .92); }
    { const pts = [], K = (a, r, z) => [CLOCK.x + Math.cos(a) * r, CLOCK.y + Math.sin(a) * r, z]; pts.push([CLOCK.x + .17, ARM, .03], [CLOCK.x + .19, ARM - .16, .05]); for (let i = 0; i <= 13; i++) pts.push(K(.95 - i * .22, .690, .05 * Math.sin(i))); strand(pts, .011, .70, 1.0, (p) => V3(p.x - CLOCK.x, p.y - CLOCK.y, .7).normalize(), .30, .14, .84); }
    strand([[.13, -1.32, -.10], [.40, -1.26, -.20], [.60, -1.0, -.42], [.60, -.4, -.50], [.59, .12, -.46], [.36, .38, -.44], [0, .37, -.56], [-.38, .38, -.50], [-.59, .16, -.60], [-.60, -.30, -.52]], .014, .28, .90, (p) => V3(p.x * 1.2, p.y + .42, -.42 + rnd(-.4, .2)).normalize(), .30, .13);
    // geometry: one flower, one leaf, one stem, all the vines
    const RG = small ? [0, .14, .35, .46, .60, .78, 1] : [0, .14, .35, .43, .53, .66, .80, .91, 1], NA = small ? 20 : 30, nr = RG.length, pf = new Float32Array(nr * (NA + 1) * 2), idx = []; RG.forEach((s, i) => { for (let j = 0; j <= NA; j++) { pf[(i * (NA + 1) + j) * 2] = s; pf[(i * (NA + 1) + j) * 2 + 1] = j / NA * TAU; if (i < nr - 1 && j < NA) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } } });
    const fg = new THREE.BufferGeometry(); fg.setAttribute('aS', new THREE.BufferAttribute(pf, 2)); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pf.length / 2 * 3), 3)); fg.setIndex(idx);
    const n = F.length, FI = inst(fg, n); this.fP = live(n, 3); this.fN = live(n, 3); this.fA = live(n, 4); this.fB = live(n, 4); FI.setAttribute('iP', this.fP); FI.setAttribute('iN', this.fN); FI.setAttribute('iA', this.fA); FI.setAttribute('iB', this.fB);
    const add = (g, m, d) => { const q = new THREE.Mesh(g, m); q.userData.d = d; q.frustumCulled = false; this.group.add(q); return q; }, U = { uVol: { value: 0 } }; this.U = U;
    this.flowers = add(FI, mat(FLOWER_V, FLOWER_F, { tPet: { value: tPet }, uWake: this.W = { value: 0 } }, { side: THREE.DoubleSide }), depth(SHAPE + 'in vec2 aS;in vec3 iP,iN;in vec4 iA;void main(){vec3 p=shape(aS.x,aS.y,iA.y)*iA.x;gl_Position=projectionMatrix*viewMatrix*vec4(iP+frame(normalize(iN),iA.z)*p,1.);}'));
    const m = Lf.length, LI = inst(new THREE.PlaneGeometry(1, 1, 4, 5).translate(0, .5, 0), m); this.lP = live(m, 3); this.lN = live(m, 3); this.lA = live(m, 4); LI.setAttribute('iP', this.lP); LI.setAttribute('iN', this.lN); LI.setAttribute('iA', this.lA);
    this.leaves = add(LI, mat(LEAF_V, LEAF_F, { tLeaf: { value: tLeaf } }, { side: THREE.DoubleSide, alphaToCoverage: true }), depth(LEAF_V.replace(/vB=iA.w;/, 'vB=0.;'), { tLeaf: { value: tLeaf } }, 'uniform sampler2D tLeaf;in vec2 vU;void main(){if(texture(tLeaf,vU).a<.5)discard;o=vec4(1.);}'));
    { const P = [], N_ = [], G = [], C = [], I = []; for (const [c, r, g0, g1, len] of this.strands) { const seg = Math.max(8, Math.round(len / .055)), rad = 6, fr = c.computeFrenetFrames(seg, false), b = C.length / 3; for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPointAt(t), a = fr.normals[i], q = fr.binormals[i]; for (let j = 0; j <= rad; j++) { const e = j / rad * TAU, x = Math.cos(e), y = Math.sin(e); C.push(p.x, p.y, p.z); N_.push(a.x * x + q.x * y, a.y * x + q.y * y, a.z * x + q.z * y); G.push(mix(g0, g1, t), r * mix(1.15, .55, t)); P.push(0, 0, 0); if (i < seg && j < rad) { const k = b + i * (rad + 1) + j, l = k + rad + 1; I.push(k, l, k + 1, l, l + 1, k + 1); } } } } const g = new THREE.BufferGeometry(), A = (s, v, k) => g.setAttribute(s, new THREE.BufferAttribute(new Float32Array(v), k)); A('position', P, 3); A('normal', N_, 3); A('aCe', C, 3); A('aG', G, 2); g.setIndex(I); add(g, mat(VINE_V, GREEN_F, U, { side: THREE.DoubleSide }), depth(VINE_V, U)); }
    const st = F.filter((f) => f.from), k = st.length, sg = new THREE.BufferGeometry(), sp = [], si = []; for (let i = 0; i <= 5; i++) for (let j = 0; j <= 4; j++) { sp.push(i / 5, j / 4 * TAU); if (i < 5 && j < 4) { const a = i * 5 + j, b = a + 5; si.push(a, b, a + 1, b, b + 1, a + 1); } } sg.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(sp), 2)); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp.length / 2 * 3), 3)); sg.setIndex(si); const SI = inst(sg, k); this.st = st; this.sQ = live(k, 3); this.sE = live(k, 3); this.sW = live(k, 2); SI.setAttribute('iQ', this.sQ); SI.setAttribute('iE', this.sE); SI.setAttribute('iW', this.sW); st.forEach((f, i) => this.sQ.setXYZ(i, f.from.x, f.from.y, f.from.z)); add(SI, mat(STEM_V, GREEN_F, {}, { side: THREE.DoubleSide }), null);
    this.hue = [0, 0]; this.sat = 1; this.gust = 0;
  }
  // vol 0..1.1, open 0..1 the hour, ray where the pointer is (or null), amp per horn, dye {a: angle, s: saturation, y: front that climbs}
  tick(dt, t, vol, open, ray, amps, dye, night) {
    this.U.uVol.value = vol; const RP = .62, h = Math.min(dt, .033), move = (q) => {
      let tx = 0, ty = 0, tz = 0; const p = q.p; if (ray) { const wx = p.x - ray.o.x, wy = p.y - ray.o.y, wz = p.z - ray.o.z, s = wx * ray.d.x + wy * ray.d.y + wz * ray.d.z, cx = wx - ray.d.x * s, cy = wy - ray.d.y * s, cz = wz - ray.d.z * s, d = Math.hypot(cx, cy, cz) + 1e-4; if (d < RP) { const f = (RP - d) / d * ray.k; tx = cx * f; ty = cy * f; tz = cz * f; } }
      const K = 95, D = 11, x = q.x, v = q.v; v.x += ((tx - x.x) * K - v.x * D) * h; v.y += ((ty - x.y) * K - v.y * D) * h; v.z += ((tz - x.z) * K - v.z * D) * h; x.x += v.x * h; x.y += v.y * h; x.z += v.z * h;
    };
    const F = this.f, n = F.length, wind = .012 + .05 * this.gust; let si = 0;
    for (let i = 0; i < n; i++) {
      const f = F[i]; move(f); const k = clamp((vol - f.g) / .075), g = k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2), a = f.horn >= 0 ? amps[f.horn] : 0, w = Math.sin(t * 1.5 + f.ph + f.p.y) * wind, w2 = Math.cos(t * 1.13 + f.ph * 2) * wind, P = f.p, N = f.n, X = f.x, out = a * .11 * (1 + .5 * Math.sin(t * 31 + f.ph));
      const px = P.x + X.x + w + N.x * out, py = P.y + X.y + w2 * .5 + N.y * out, pz = P.z + X.z + w2 + N.z * out; let nx = N.x + X.x * 1.5 + w * 3, ny = N.y + X.y * 1.5 + w2 * 2, nz = N.z + X.z * 1.5; const l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l;
      const o = S(clamp(open * 1.5 - f.o * .5)) * mix(.55, 1, k) * (1 - .52 * a * (.5 + .5 * Math.sin(t * 24 + f.ph))), sc = f.s * g * mix(.86, 1, o); this.fP.setXYZ(i, px, py, pz); this.fN.setXYZ(i, nx, ny, nz); this.fA.setXYZW(i, sc, o, f.spin, 0);
      const want = f.p.y < dye.y ? dye.a[f.k] : dye.b[f.k]; f.hv += (want - f.hv) * (1 - Math.exp(-dt * 7)); const an = f.h + f.hv; this.fB.setXYZW(i, f.k, Math.cos(an), Math.sin(an), dye.s);
      if (f.from) { const q = .44 * sc; this.sE.setXYZ(si, px - nx * q, py - ny * q, pz - nz * q); this.sW.setXY(si, S(k * 2), 0); si++; }
    }
    const L_ = this.l, m = L_.length; for (let i = 0; i < m; i++) { const f = L_[i]; move(f); const k = clamp((vol - f.g) / .06), a = f.horn >= 0 ? amps[f.horn] : 0, w = Math.sin(t * 1.7 + f.ph + f.p.y * 1.4) * wind, X = f.x, P = f.p, N = f.n; this.lP.setXYZ(i, P.x + X.x + w * .6 + N.x * a * .05, P.y + X.y + N.y * a * .05, P.z + X.z + w * .4 + N.z * a * .05); this.lN.setXYZ(i, N.x + X.x * 1.4 + w * 5, N.y + X.y * 1.4, N.z + X.z * 1.4 + w * 3); this.lA.setXYZW(i, f.s * S(k), f.b, f.spin + w * 2, f.o); }
    for (const a of [this.fP, this.fN, this.fA, this.fB, this.lP, this.lN, this.lA, this.sE, this.sW]) a.needsUpdate = true;
  }
}
```

## 6. The birds

Five sparrows: four on the arm of the clock (y = `ARM`), one on top of the pole. One small mesh, instanced: a few stretched balls for body, head, beak and eyes, a flat tail, two wings of four strips each that beat and fold in the vertex shader; brown back, pale belly, lit by `mat()`. Sitting: wings folded, they turn from side to side and hop now and then. `scare()`: one leaves every .13 s, flies once round the mast (radius 2.6 to 4, a different height for each, 6.4 to 8.4 s, one clockwise, the next the other way), leans into the turn, beats its wings 7 times a second with short glides, and lands on its own place.

## 7. The camera of the scenes

```js
const LONG = [1.7, 1.7, 1.7, 2.15, 2.0, 2.0, 1.95, 1.45], STAY = [.62, .62, .62, .86, .92, .60, .86, 9], START = LONG.map((_, i) => LONG.slice(0, i).reduce((a, b) => a + b, 0));
const mid = (h, k = 0) => h.mouth.clone().addScaledVector(h.dir, k);
// what the camera looks at: centre, radius, from where (turn, from below, roll) and on which side of the words
const SCENES = [
  { c: V3(-.12, .72, .3), r: 2.86, yaw: -15, up: 14, roll: -4, side: 1 }, { c: mid(HORNS[1], .1), r: 1.22, yaw: -25, up: 7, roll: 3, side: -1 }, { c: mid(HORNS[0], .1), r: 1.24, yaw: 20, up: 14, roll: -3, side: 1 }, { c: mid(HORNS[2], -.1), r: 1.42, yaw: 33, up: 9, roll: 4, side: -1 },
  { c: V3(.02, -.36, -.35), r: 1.42, yaw: 160, up: 6, roll: -2, side: 1 }, { c: CLOCK.clone().add(V3(.10, .12, 0)), r: 1.06, yaw: 203, up: 13, roll: 5, side: -1 }, { c: V3(.05, .45, .5), r: 2.75, yaw: 384, up: 10, roll: 3, side: -1 }, { c: V3(-.12, .62, .3), r: 2.62, yaw: 346, up: 15, roll: -3, side: 1 },
];
```

`c` is what the camera looks at, `r` the radius that must stay in the picture, `yaw` and `up` where it stands (from below), `side` the side of the picture (1: the words are on the left). Lens 34°.

**The words come first.** Measure the text of each scene, then give the scene the rectangle that is left: distance `max(r / (tan 17° · hy), r · w / (tan 17° · aspect · hx)) · .95`, where hx and hy are the shares of the width and the height that are free and w is .66 to 1; then move the picture there with `camera.setViewOffset(W, H, −x · W/2, y · H/2, W, L)`. On an upright phone the free rectangle is what is above the words.

The camera stays on a scene for `STAY` screens, then goes to the next one:

```js
function at(s) { let i = 0; while (i < 7 && s >= START[i + 1] - .05) i++; const a = START[i] + STAY[i], b = i < 7 ? START[i + 1] - .05 : 99, u = clamp((s - a) / (b - a)), t = u * u * u * (u * (6 * u - 15) + 10), j = Math.min(7, i + 1), A = SCENES[i], B = SCENES[j], P = places[i], N = places[j], q = pose; q.c.lerpVectors(A.c, B.c, t); q.yaw = mix(A.yaw, B.yaw, t); q.up = mix(A.up, B.up, t); q.roll = mix(A.roll, B.roll, t); q.d = Math.exp(mix(Math.log(P.d), Math.log(N.d), t)) * (1 + .16 * Math.sin(Math.PI * t)); q.x = mix(P.x, N.x, t); q.y = mix(P.y, N.y, t); q.k = i + t * (j - i); q.i = i; q.go = Math.sin(Math.PI * t); return q; }
```

On top: `s` is smoothed (`s += (target − s)(1 − e^(−7.5 dt))`), the camera breathes by ± 1.3° and follows the pointer by ± 3.2°, and in the first 4.4 s it comes 16 % closer.

What the frame does with the hour and the volume:

```js
const h = hour(q.k, q.yaw * RAD), night = clamp((h - 19.8) / 1.6); L.uT.value = clock % 1000; L.uDrift.value = .30 + clock * .0011 + q.k * .012;
  // growth: the first seconds show it, then the fader decides
  const grown = still ? 1 : .10 + .90 * S(age / 4.6); vol += (volT * grown - vol) * near(6, dt); wake = Math.max(0, wake - dt * .035);
  const open = Math.max(S((h - 5.0) / 1.9) * (1 - S((h - 19.75) / 1.5)) * (still ? 1 : S((age - 1.1) / 3.2)), S(wake) * S((h - 19.5) / 1.5));
```

At the start `vol` goes from .10 to the value of the fader (8 of 11) in 4.6 s and the flowers open from 1.1 s on: this is the opening of the page, there is no other intro.

## 8. The lens

The scene is drawn into a half-float target with 4 samples, then once to the screen: an old compact camera. The picture ends at the frame of the film, with soft corners; light gets in at the hinge at the start and at every change of scene.

**`js/lens.js`**

```js
// The camera: an old compact with a plastic lens. Colours split near the edges, highlights bleed red into the film, light gets in at the hinge, and the picture ends at the frame of the film.
import * as THREE from 'three';
const VS = 'out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fs, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: VS, fragmentShader: 'precision highp float;in vec2 u;out vec4 o;\n' + fs, depthTest: false, depthWrite: false });
export class Lens {
  constructor(r) {
    this.r = r; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera();
    const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, ...o }); this.main = rt({ depthBuffer: true, samples: 4 }); this.a = rt(); this.b = rt(); this.a2 = rt(); this.b2 = rt();
    const v = (x) => ({ value: x }), P = () => new THREE.Vector2();
    this.hi = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=texture(t,u+d*px).rgb;c+=s*s*2.;}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(sqrt(c*smoothstep(.72,1.55,l)*.5),1.);}', { t: v(null), px: v(P()) });
    this.bl = pass('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)/11.);vec3 s=texture(t,u+d*float(i)).rgb;c+=s*s*g;w+=g;}o=vec4(sqrt(c/w),1.);}', { t: v(null), d: v(P()) });
    this.U = { t: v(this.main.texture), h1: v(this.a.texture), h2: v(this.a2.texture), res: v(P()), gate: v(new THREE.Vector4()), rad: v(12), T: v(0), leak: v(0), kick: v(0), night: v(0), fade: v(1), k: v(1), box: v(new THREE.Vector4()), dim: v(0) };
    this.out = pass(`uniform sampler2D t,h1,h2;uniform vec2 res;uniform vec4 gate;uniform vec4 box;uniform float rad,T,leak,kick,night,fade,k,dim;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 S(vec2 p){vec3 c=texture(t,clamp(p,.001,.999)).rgb;return c*c*2.;}
void main(){vec2 p=u*res,c=(gate.xy+gate.zw)*.5,hs=(gate.zw-gate.xy)*.5;float fr=floor(T*24.);vec2 q=(p-c)/max(hs.x,hs.y);float r2=dot(q,q);
  float ed=(n(p*.05+3.)-.5)*1.6+(n(p*.35)-.5)*.9;vec2 a=abs(p-c)-hs+rad;float sd=length(max(a,0.))+min(max(a.x,a.y),0.)-rad+ed;float ins=smoothstep(.8,-.8,sd);
  vec2 w=(vec2(h(vec2(fr,1.)),h(vec2(fr,2.)))-.5)*.9*k/res;vec2 d=(u-c/res)*(-.030*r2+.016)+w;float ca=(.0010+.0050*r2+.006*kick);vec2 e=(u-c/res)*ca;
  vec3 col=vec3(S(u+d+e*1.2).r,S(u+d+e*.2).g,S(u+d-e).b);vec3 b1=texture(h1,u+d).rgb,b2=texture(h2,u+d).rgb;b1=b1*b1*2.;b2=b2*b2*2.;
  col+=b1*vec3(.62,.20,.09)+b2*vec3(.50,.24,.15)*(1.+.8*night);
  col*=1.-.42*smoothstep(.25,1.35,r2);{vec2 m=max(abs(p-box.xy)-box.zw,0.);col*=mix(vec3(1.),vec3(.40,.47,.62),dim*smoothstep(1.,0.,length(m)/(min(res.x,res.y)*.30)));}
  float x=(p.x-gate.x)/(gate.z-gate.x),y=(p.y-gate.y)/(gate.w-gate.y);float l=pow(max(0.,1.-abs(x-(.02+.10*n(vec2(T*.21,3.))))*(2.6-1.2*n(vec2(y*2.+T*.3,1.)))),4.)+.55*pow(max(0.,1.-abs(1.-x)*(4.6-2.*n(vec2(y*3.-T*.2,7.)))),5.);col+=l*mix(vec3(1.35,.34,.06),vec3(1.3,.80,.22),smoothstep(.3,1.,l))*leak;
  col=max(col,0.);col=1.-exp(-col*1.42);col=mix(col,col*col*(3.-2.*col),.34);col=mix(vec3(.026,.030,.040),vec3(1.0,.985,.95),col);
  col=pow(col,vec3(1./2.2));float g=h(floor(p/(1.15*k))+fr*vec2(17.,31.))+h(floor(p/(1.9*k))+fr*vec2(7.,13.))-1.;col+=g*.042*(1.15-dot(col,vec3(.33)));
  vec3 rim=vec3(.040,.036,.033)+vec3(1.,.36,.10)*exp(-max(sd,0.)/(5.*k))*.16*(.25+dot(b2,vec3(.6))+leak);col=mix(rim,col*fade+vec3(1.,.62,.30)*(1.-fade)*.0,ins);o=vec4(col,1.);}`, this.U);
  }
  size(W, H, d) { const w = Math.round(W * d), h = Math.round(H * d); this.main.setSize(w, h); for (const [t, k] of [[this.a, 4], [this.b, 4], [this.a2, 16], [this.b2, 16]]) t.setSize(Math.max(8, w / k | 0), Math.max(8, h / k | 0)); this.U.res.value.set(w, h); this.U.k.value = d; this.w = w; this.h = h; this.d = d; }
  gate(l, t, r, b, rad) { const d = this.d; this.U.gate.value.set(l * d, this.h - b * d, r * d, this.h - t * d); this.U.rad.value = rad * d; }
  draw(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  finish(T) {
    const { hi, bl } = this, go = (f, t, x, y) => { bl.uniforms.t.value = f.texture; bl.uniforms.d.value.set(x, y); this.draw(bl, t); }; hi.uniforms.t.value = this.main.texture; hi.uniforms.px.value.set(1 / this.w, 1 / this.h); this.draw(hi, this.a);
    go(this.a, this.b, 1 / this.a.width, 0); go(this.b, this.a, 0, 1 / this.a.height); go(this.a, this.b2, 1.3 / this.a2.width, 0); go(this.b2, this.a2, 0, 1.3 / this.a2.height); this.U.T.value = T; this.draw(this.out, null);
  }
}
```

`gate(left, top, right, bottom, radius)` is the frame of the film in pixels. On a phone its bottom edge follows the browser's bars (`innerHeight`), nothing else does.

## 9. Headlines that are said

**`js/type.js`**

```js
// Headlines that are said, not shown: every letter opens like a mouth, wide and heavy, and closes again. The typeface has two axes, width and weight.
const S = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export class Talk {
  constructor(el, calm) { this.el = el; this.calm = calm; this.l = []; this.t0 = -1; this.on = false; this.rest = true; }
  set(lines) { this.el.setAttribute('aria-label', lines.join(' ')); this.el.innerHTML = lines.map((t) => `<span class="ln" aria-hidden="true">${[...t].map((c) => c === ' ' ? '<i class="sp">&nbsp;</i>' : `<i>${c}</i>`).join('')}</span>`).join(''); this.l = [...this.el.querySelectorAll('i')].map((e) => ({ e, w: 100, g: 820, o: 1, x: 0, y: 0 })); if (this.on || this.calm) this.put(9, 0, null, true); else this.hide(); }
  // the widest line at rest decides the size of the letters
  fit(room) { const e = this.el, c = e.cloneNode(true); e.style.fontSize = ''; const f = parseFloat(getComputedStyle(e).fontSize); c.style.cssText = 'position:absolute;visibility:hidden;width:max-content;contain:none'; for (const i of c.querySelectorAll('i')) i.style.cssText = 'font-variation-settings:"wdth" 100,"wght" 820'; e.after(c); const w = Math.max(...[...c.children].map((l) => { l.style.width = 'max-content'; return l.offsetWidth; })); c.remove(); this.tight = w > room * .84; e.style.fontSize = w > room ? `${(f * room / w).toFixed(2)}px` : ''; }
  hide() { this.on = false; for (const q of this.l) this.style(q, 50, 300, 0); }
  say(t) { if (this.on) return; this.on = true; this.t0 = t; this.rest = false; }
  style(q, w, g, o) { w = Math.round(w); g = Math.round(g / 10) * 10; if (w !== q.w || g !== q.g) { q.e.style.fontVariationSettings = `"wdth" ${w},"wght" ${g}`; q.w = w; q.g = g; } if (o !== q.o) { q.e.style.opacity = o; q.o = o; } }
  measure() { const b = this.el.getBoundingClientRect(); this.box = b; for (const q of this.l) { const r = q.e.getBoundingClientRect(); q.x = r.left + r.width / 2 - b.left; q.y = r.top + r.height / 2 - b.top; } }
  // amp: somebody is talking; ptr: the pointer in the page
  tick(t, amp, ptr) { if (!this.on || this.calm) return; const near = ptr && this.box && ptr.x > this.box.left - 60 && ptr.x < this.box.right + 60 && ptr.y > this.box.top - 60 && ptr.y < this.box.bottom + 60; const e = t - this.t0; if (this.rest && !near && amp < .02 && !this.busy) return; this.put(e, amp, near ? ptr : null); this.busy = near || amp >= .02; if (!this.rest && e > this.l.length * .045 + 1) { this.rest = true; this.measure(); } }
  put(e, amp, ptr) { const n = this.l.length; for (let i = 0; i < n; i++) { const q = this.l[i], k = e - i * Math.min(.045, .85 / n); if (k < 0) { this.style(q, 50, 300, 0); continue; } const a = S(k / .16), b = k < .62 ? Math.sin(Math.PI * Math.pow(k / .62, .6)) : 0; const T = this.tight ? .25 : 1; let w = 50 + 50 * a + 46 * T * b * a, g = 300 + 520 * a + 80 * b; if (amp > .02) w += 34 * T * amp * Math.max(0, Math.sin(e * 17 - i * 1.1)); if (ptr) { const dx = ptr.x - this.box.left - q.x, dy = ptr.y - this.box.top - q.y, f = Math.exp(-(dx * dx + dy * dy) / (this.box.height * this.box.height * .16)); w += 44 * T * f; g += 80 * f; } this.style(q, Math.min(150, w), Math.min(900, g), 1); } }
}
```

`amp` is the loudness of whoever is talking. The size of a headline is computed so that its widest line fills the column at rest.

## 10. The voices

No recording and no speech synthesis: a sentence becomes syllables, and a syllable is a saw wave through two formants that move and one that does not, a distorted horn (band 420 – 3100 Hz) and the echo of the street (115, 230 and 420 ms). The timing exists without sound too: flowers, headline, needle and subtitle follow `loud(s, t)` and `said(s, t)` even when the sound is off.

```js
let ctx = null, out = null, noise = null, on = false, air = null, seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
export const sound = { get on() { return on; }, toggle() { on = !on; if (on && !ctx) begin(); if (ctx) { ctx.resume(); out.gain.setTargetAtTime(on ? .9 : 0, ctx.currentTime, .08); } return on; } };
function begin() {
  ctx = new (window.AudioContext || window.webkitAudioContext)(); out = gain(0); const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .96 + (Math.random() * 2 - 1) * .2; d[i] = b; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); air = gain(0); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; s.connect(f); f.connect(air); air.connect(out); s.start();
}
// a sentence becomes syllables: when, how long, how high, how loud, and how many letters have been said
export function lay(text, pitch, rate = 1) {
  const q = [], end = /[?]\s*$/.test(text); let t = .08, c = 0; const words = text.split(/\s+/);
  words.forEach((w, i) => { const v = w.match(/[aeiouyàâäéèêëîïôöûüùœ]+|\d/gi) || ['a'], from = c; v.forEach((x, k) => { const d = (.085 + rnd() * .055 + (x.length > 1 ? .025 : 0)) * rate, u = (i + k / v.length) / words.length; q.push({ t, d, f: pitch * (1.16 - .30 * u + .13 * Math.sin(i * 2.3 + k * 1.7) + (end && u > .75 ? (u - .75) * 1.9 : 0)), a: .62 + .38 * rnd(), m: rnd(), c: from + Math.ceil(w.length * (k + 1) / v.length) }); t += d * 1.04; }); c += w.length + 1; t += /[.!?…:]$/.test(w) ? .24 : /[,;]$/.test(w) ? .13 : .028; });
  return { q, len: t + .1, text };
}
export const loud = (s, t) => { for (const y of s.q) if (t >= y.t && t < y.t + y.d) return y.a * Math.pow(Math.sin(Math.PI * (t - y.t) / y.d), .55); return 0; };
export const said = (s, t) => { let c = 0; for (const y of s.q) if (t >= y.t) c = y.c; return s.text.slice(0, c); };
export function speak(s, k = 1, vol = 1) {
  if (!on || !ctx) return; const t0 = ctx.currentTime + .01, o = ctx.createOscillator(), o2 = ctx.createOscillator(), sh = ctx.createWaveShaper(), g = gain(0), m = gain(.22 * vol), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), F = [0, 1, 2].map(() => { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; return f; });
  const cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 2.6); sh.curve = cv; o.type = 'sawtooth'; o2.type = 'square'; const g2 = gain(.18); o2.connect(g2); hp.type = 'highpass'; hp.frequency.value = 420; hp.Q.value = .9; lp.type = 'lowpass'; lp.frequency.value = 3100; lp.Q.value = 1.2; F[0].Q.value = 5; F[1].Q.value = 7; F[2].Q.value = 5; F[2].frequency.value = 2700 * k; const w3 = gain(.35);
  for (const f of F) { o.connect(f); g2.connect(f); } F[0].connect(g); F[1].connect(g); F[2].connect(w3); w3.connect(g); g.connect(sh); sh.connect(hp); hp.connect(lp); lp.connect(m); m.connect(out);
  let last = m; for (const [dl, v] of [[.115, .34], [.23, .20], [.42, .10]]) { const e = ctx.createDelay(1), w = gain(v), l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1500; e.delayTime.value = dl; m.connect(e); e.connect(l); l.connect(w); w.connect(out); }
  for (const y of s.q) { const t = t0 + y.t, d = y.d, a = 300 + 480 * y.m, b = 820 + 1250 * ((y.m * 7.3) % 1); for (const x of [o, o2]) { x.frequency.setTargetAtTime(y.f, t, .018); x.frequency.setTargetAtTime(y.f * .93, t + d * .6, .03); } g.gain.setTargetAtTime(y.a * 1.5, t, .012); g.gain.setTargetAtTime(0, t + d * .72, .018); F[0].frequency.setValueAtTime(260 * k, t); F[0].frequency.linearRampToValueAtTime(a * k, t + d * .45); F[0].frequency.linearRampToValueAtTime(290 * k, t + d); F[1].frequency.setValueAtTime(700 * k, t); F[1].frequency.linearRampToValueAtTime(b * k, t + d * .5); F[1].frequency.linearRampToValueAtTime(760 * k, t + d); }
  o.start(t0); o2.start(t0); o.stop(t0 + s.len + .1); o2.stop(t0 + s.len + .1); return () => m.gain.setTargetAtTime(0, ctx.currentTime, .015);
}
const env = (t, a, p, d, to = out) => { const g = gain(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + a + d); g.connect(to); return g; };
const tone = (f, d, p, at = 0, to = 0, type = 'sine', a = .004) => { const t = ctx.currentTime + at, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d * .8); o.connect(env(t, a, p, d)); o.start(t); o.stop(t + a + d + .05); };
const ok = (f) => (...a) => { if (on && ctx) f(...a); };
```

The first horn is a high voice at .94 of the speed of speech with a chime of four notes before its first sentence (659, 523, 587, 392 Hz), the second (cream) a normal one, the third a low slow one. If nobody touches anything for 6 s, the cream one says "We will not repeat ourselves. We will not repeat ourselves." once. The street: soft air that follows the volume of flowers, a bird every few seconds by day, crickets at night. Sound is off until asked for.

## 11. The colours of the clients

Each client is a turn of the hue for the magenta flowers, one for the white ones, and a saturation: `[[0,0,1], [−1.0,−.9,1.1], [1.15,1.2,1.1], [−2.0,−1.4,.75], [−.62,−.5,1.3]]` in radians. `dye.y` is a line that rises from −3.4 at 9.5 units per second: below it a flower takes the new colour, above it keeps the old one.

## 12. Words

**`js/copy.js`**

```js
// Every word of the page, in English and French. A headline is a list of lines. After changing a language here, nothing else has to move.
export const HOURS = [6.2, 8.1, 10.35, 12, 15.5, 17.75, 19.5, 21.7];
export const COPY = {
  en: {
    title: 'Volubile: a talkative studio', desc: 'Brands, websites and films by people who never stop talking.', other: 'FR', otherName: 'Version française', sound: ['Turn the sound on', 'Turn the sound off'],
    nav: ['Hello', 'Definition', 'Names', 'Sites', 'Backstage', 'On time', 'Work', 'Your turn'],
    s: [
      { h: ['We talk', 'a lot.'], p: 'Volubile is a studio for brands, websites and films. We start at sunrise and stop when the flowers close.', hint: 'Press a loudspeaker' },
      { h: ['volubile,', 'adj.'], p: 'French for someone who talks too much, too fast, for too long. Not to be confused with <em>volubilis</em>, the morning glory, which opens at dawn and climbs anything that stands still. We are both.' },
      { h: ['The right', 'word.'], p: 'Names, voices, logos. We bring a hundred, you keep one, and the other ninety-nine get discussed over lunch.', tags: ['Naming', 'Voice', 'Identity'] },
      { h: ['Louder.'], p: 'Websites you can hear from across the street, even with the sound off. Try it: everything that grows here follows the volume.', vol: 'Volume of flowers' },
      { h: ['Mind', 'the cables.'], p: 'Round the back, it is less tidy and more useful.', steps: [['Listen', 'We can. It takes us one morning.'], ['Say it back', 'In fewer words. This part hurts.'], ['Make it', 'Then we go quiet. You will worry.'], ['Turn it up', 'It goes out. People look round.']] },
      { h: ['On time.'], p: 'We talk through the whole meeting, then deliver on the day we said. One late job in nine years: the clocks had changed.' },
      { h: ['They couldn’t', 'get a word in.'], jobs: [['Café Muet', 'Name, sign, website'], ['Radio Placard', 'Identity, opening film'], ['Lointain Opticians', 'Website you can read from afar'], ['Volcan Herbal Tea', 'Brand, tins, apology']], hint: 'Point at a client: the flowers change side.' },
      { h: ['Your turn.'], p: 'We are quiet now. Type something: the loudspeaker repeats.', field: 'Type here', copy: 'Copy my message', copied: 'Copied. Send it to anyone.', empty: 'Say something first.', again: 'Start the day again', note: 'Volubile is a made-up studio. The flowers are real.' },
    ],
    say: [['May I have your attention, please.', 'The 8.12 has left. Without us.', 'A small dog is waiting for its studio at the front desk.'], ['We will not repeat ourselves. We will not repeat ourselves.', 'Between us, about Tuesday’s lunch…', 'That was all. Oh, wait.'], ['Hello? Hello? It’s on.', 'Turn it down. No, not ours.', 'The flowers close in five minutes.']],
    loud: 'That is a lot of flowers.', inside: ['NAMES · VOICES · LOGOS · ', 'BLAH · BLAH · BLAH · ', 'SITES · FILMS · NOISE · '], speaker: 'Loudspeaker',
  },
  fr: {
    title: 'Volubile : studio bavard', desc: 'Des marques, des sites et des films par des gens qui n’arrêtent pas de parler.', other: 'EN', otherName: 'English version', sound: ['Mettre le son', 'Couper le son'],
    nav: ['Bonjour', 'Définition', 'Noms', 'Sites', 'Coulisses', 'À l’heure', 'Travaux', 'À vous'],
    s: [
      { h: ['On parle', 'beaucoup.'], p: 'Volubile est un studio de marques, de sites et de films. On commence au lever du soleil, on s’arrête quand les fleurs ferment.', hint: 'Appuyez sur un haut-parleur' },
      { h: ['volubile,', 'adj.'], p: 'Qui parle trop, trop vite, trop longtemps. À ne pas confondre avec le <em>volubilis</em>, qui ouvre à l’aube et grimpe sur tout ce qui se tient tranquille. Chez nous, c’est les deux.' },
      { h: ['Le mot', 'juste.'], p: 'Des noms, des voix, des logos. On en apporte cent, vous en gardez un, et on parle des quatre-vingt-dix-neuf autres au déjeuner.', tags: ['Nom', 'Voix', 'Identité'] },
      { h: ['Plus fort.'], p: 'Des sites qu’on entend de l’autre bout de la rue, même sans le son. Essayez : tout ce qui pousse ici suit le volume.', vol: 'Volume des fleurs' },
      { h: ['Attention', 'aux câbles.'], p: 'Derrière, c’est moins rangé et plus utile.', steps: [['Écouter', 'On sait faire. Ça nous prend une matinée.'], ['Reformuler', 'En moins de mots. C’est là que ça fait mal.'], ['Fabriquer', 'On ne dit plus rien. Vous vous inquiétez.'], ['Monter le son', 'Ça sort. Les gens se retournent.']] },
      { h: ['À l’heure.'], p: 'On parle pendant toute la réunion, puis on livre le jour dit. Un seul retard en neuf ans : on venait de passer à l’heure d’été.' },
      { h: ['Ils n’ont pas pu', 'en placer une.'], jobs: [['Café Muet', 'Nom, enseigne, site'], ['Radio Placard', 'Identité, film d’ouverture'], ['Lointain Opticiens', 'Un site qui se lit de loin'], ['Tisane Volcan', 'Marque, boîtes, excuses']], hint: 'Montrez un client : les fleurs changent de camp.' },
      { h: ['À vous.'], p: 'On se tait. Écrivez quelque chose : le haut-parleur répète.', field: 'Écrivez ici', copy: 'Copier mon message', copied: 'Copié. Envoyez-le à qui vous voulez.', empty: 'Dites d’abord quelque chose.', again: 'Recommencer la journée', note: 'Volubile est un studio inventé. Les fleurs, elles, existent.' },
    ],
    say: [['Votre attention, s’il vous plaît.', 'Le 8 h 12 est parti. Sans nous.', 'Un petit chien attend son studio à l’accueil.'], ['On ne va pas se répéter. On ne va pas se répéter.', 'Entre nous, pour la cantine du mardi…', 'C’était tout. Ah non.'], ['Allô ? Allô ? Ça marche.', 'Baissez le son. Non, pas le nôtre.', 'Fermeture des fleurs dans cinq minutes.']],
    loud: 'Ça fait beaucoup de fleurs.', inside: ['NOMS · VOIX · LOGOS · ', 'BLA · BLA · BLA · BLA · ', 'SITES · FILMS · BRUIT · '], speaker: 'Haut-parleur',
  },
};
```

## 13. Layout and colour

Text is cream `#fff3dd`, orange `#ff5a24` for the one button and the fader, `#ff9a3d` for everything printed on the edge of the film, Volubile Voix for headlines and buttons. Around the picture runs the black edge of the film: at the top the name on the left, a menu numbered like the frames of a film (1 Hello, 2A Definition, 3 Names, 4A Sites …, the current one with a small arrow), language and sound on the right; at the bottom "VOLUBILE 400", the frame number and "24 × 36". The lens darkens the picture softly behind the text (`uniform vec4 box`, `dim`), never a box in CSS.

Upright phone: the picture on top, the words below, no menu. On phones the browser bars come and go: lay the scenes out in 100 svh, draw the canvas in 100 lvh, ignore resizes that change neither. When the size does change (a phone turned, a window made larger), stay at the same place of the story: remember the position in screens, measure again, then scroll to position × new height at once, and treat a scroll event that arrives before the new height was measured as such a change. Keep the bottom right corner (200 × 46 px) free.

The date stamp is an SVG of seven-segment figures, orange, with a glow, today's date and the hour of the scene. It sits in the bottom right corner of the picture, above those free 46 px; on an upright phone at the bottom left, on the film border.

## 14. Access

The loudspeakers are three real buttons that follow the horns ("Loudspeaker 1"); the fader is a range input; the clients are buttons and work with the keyboard; the subtitle is a live region. English and French, picked from the browser, with a switch. With reduced motion: no growth, no swaying, the letters stand still, links jump.

## 15. Before the first picture

Compile, then draw one full frame and wait until the graphics card has finished it (`fenceSync`, then ask `clientWaitSync` every 25 ms; otherwise the first visit freezes for half a second) before the loading screen goes away (black, a small orange ring that turns). If frames get late, `pace.js` lowers the resolution by steps of 18 %, never below half, and goes back up if it made no difference:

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

## 16. Check before you say it is done

- Fader at 0: not one leaf left, bare chrome. At 11: the horns disappear. In between, vines are always ahead of their leaves.
- Move the pointer through a horn: the flowers part and close behind it without shaking.
- The clock, the date stamp and the light always show the same hour, scrolling down and up.
- Press each loudspeaker with the sound off: subtitle, flowers, headline and birds all move.
- At night the flowers are closed; type ten letters and they open and glow.
- 390 × 664 (an iPhone with its bars), 375 × 553, 390 × 844, 844 × 390, 768 × 1024, 1024 × 768, 1280 × 720, 1440 × 900 and 2560 × 1080, English and French: no word ever lies on a loudspeaker.
