Build **Do Not Open**, a one-page interactive story about an android who wants to get out of the website. The whole screen is a pane of glass. Behind it stands a white porcelain android with gold-mended cracks and black glass eyes that hold a thin ring of light. Behind her, a huge lit sign fills the wall: **DO NOT OPEN**.

What happens, in order:

1. The sign strikes, letter by letter, behind a fogged pane. Two eyes light up in the mist, a porcelain palm slams against the glass and wipes the condensation from **her** side. From then on she follows the pointer. Moving the pointer wipes the mist from **your** side; clicking makes her flinch and put her palm where you clicked.
2. **She found your hand.** Scrolling leans in close. Her fingertip sits on the glass exactly where your pointer is.
3. **House rules.** Six rules, each with a red "not". She looks up at the sign, kills the three letters of NOT, the sign turns gold and reads DO OPEN, and every "not" on the page flickers and disappears: "Do not wave back" becomes "Do wave back". Then she writes *please* in the condensation with her finger, readable from your side.
4. **Give her a hand.** She puts her palm on the glass. Hold the button on it for 2.5 seconds: gold cracks spread over her, the pane fractures from the palm outwards, and it bursts. She rushes past you. The box is empty, only OPEN is still lit, and one small ember floats in the dark: "She is **not** in the box."

Everything 3D is rendered live. There is no video and no image of her anywhere.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map:

```html
<script type="importmap">{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/" } }</script>
```

Files: `index.html`, `css/style.css`, `js/main.js` (the director: timing, input, chapters), `js/stage.js` (everything behind the glass), `js/glass.js` (the pane), `js/sound.js`. All materials are your own `ShaderMaterial`s. No PBR materials, no environment map, no post-processing library. Set `renderer.outputColorSpace = LinearSRGBColorSpace`, `toneMapping = NoToneMapping`; the last pass does the film curve and gamma.

Helpers used below: `ss(a,b,x)` is smoothstep, `damp(a,b,k,dt) = a + (b - a) * (1 - exp(-k*dt))`, `A` is the window's width / height, "uv" is 0..1 across the screen with v pointing **up**.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/do-not-open/` (link to the files or download them into the same paths)

| File | What it is |
|---|---|
| `assets/bust.glb` | The android: head, neck of stacked rings, shoulders. One mesh, faces +Z, y from -.96 to .96. Vertex colour R is baked ambient occlusion. Eye centres at x = ±.1535, y = .3355; face front at about z = .37. |
| `assets/hand.glb` | Her **left** forearm and hand, skinned. Fingers point +Y, palm faces +Z (towards the viewer). Bones: `arm` > `hand` > `index1..3`, `middle1..3`, `ring1..3`, `little1..3`, `thumb1..3`. Rotating a finger bone by +X curls it into the palm, Z spreads it. Mirror the group with `scale.x = -1` for the right hand. |
| `assets/bust-mat.webp`, `assets/hand-mat.webp` | Material masks on the mesh UVs (`flipY = false`): R = black parts (eyes, joints, seams), G = polished gold (headband, pins), B = soft grey finger pads. |
| `assets/bust-crack.webp`, `assets/hand-crack.webp` | Fracture maps projected **from the front** (planar x/y, default `flipY`, no mipmaps). The bust map covers x and y from -.96 to .96; the hand map covers x from -.36 to .36 and y from -.96 to .96. R = distance to the nearest crack / .02, G = when that crack opens (0..1), B = line weight. |
| `assets/sign.webp` | The six letters D O N T P E in one row of six cells (condensed gothic). Each cell is 1.0824 × 1.84 cap heights. R = signed distance (`(r-.5)*.16` cap heights), G = soft halo around the letter, B = distance to the stroke's core (1 in the middle). |
| `assets/please.json` | `{ "h": .4464, "strokes": [[x,y,x,y,…],…] }`: the word "please" as finger strokes, x 0..1, y down in the same unit, h its height. |
| `fonts/league-gothic-var.woff2` | League Gothic, variable width 75%–100% |
| `fonts/instrument-sans-var.woff2` | Instrument Sans, variable 400–700 |

Both GLBs use `EXT_meshopt_compression` + `KHR_mesh_quantization`: `gltfLoader.setMeshoptDecoder(MeshoptDecoder)` from `three/addons/libs/meshopt_decoder.module.js`, and `await MeshoptDecoder.ready`. All textures are data: `NoColorSpace`, anisotropy 8.

- **Bust:** positions are quantized, so bake the node's matrix into a Float32 position attribute and reset the transform. The shader then works in the units above.
- **Hand:** quantized positions pass through the skeleton, so give the shader `uBind = translate(.037, .022, -.005) * skeleton.boneInverses[arm]`, which turns raw positions into model units. Clone the glTF scene twice (one per side) and rebind a new `Skeleton` with the same `boneInverses`.

## 3. Look

- `--night: #060507`, `--bone: #f3eee6`, `--warn: #ff4a2e`, `--gold: #ffb54d`. The accent `--sign` is `--warn` until she takes over, then `--gold`.
- In linear light the sign is `RED (1, .045, .018)` or `GOLD (1, .42, .075)`.
- Headlines: League Gothic, uppercase, `font-stretch: 84%`, line height .86, `clamp(52px, 7.4vw, 128px)`. Text: Instrument Sans 500 15px/1.5.
- Side padding `--pad: clamp(18px, 2.6vw, 44px)`. Easing `--ease: cubic-bezier(.16, 1, .3, 1)`.
- No cards, no boxes, no panels: type sits straight on the picture, bottom left.

## 4. The page

A fixed canvas (`100vw × 100lvh`) with the scrolling copy on top. Four sections, each with a sticky full-height inner block, so the copy scrolls and the pane never does: `#box` 175vh, `#touch` 230vh, `#rules` 300vh, `#open` 100vh.

- **Top bar** (fixed): hexagon mark + "Elpis Institute" on the left; nav "The unit / House rules / Do not open it" in the centre; a "Sound off" toggle on the right. An accent-coloured underline wipes in on hover. The bar has a soft dark text shadow, because her white hair passes behind it.
- **#box**, bottom left: "**Box 09** One unit. Fired porcelain, gold repairs, 412 motors. She is not awake." Bottom right: "**Wipe the glass** / Scroll to lean in". Visually hidden `h1`: Do not open.
- **#touch**, bottom left: h2 "She found your hand", then "Move slowly. Whatever you do on this side of the glass, she does on hers."
- **#rules**, bottom left: small heading "House rules", then a list in League Gothic `clamp(28px, min(3.3vw, 5.8vh), 60px)`: *Do not wave back. / She is not awake. / She does not breathe. / She is not listening. / You are not in danger. / It is not too late to leave.* Each "not" is `<span class="not"><span>not&nbsp;</span></span>` in red.
- **#open**: h2 "Give her a hand", "Put yours on hers and keep pressing. She will do the rest.", and a round **Hold** button (`clamp(104px, 9.6vw, 150px)`, thin ring, a gold ring that fills while held) placed by JS over her palm. It only appears once her palm is on the glass.
- **After**: huge h2 "She is *not* in the box" ("not" in gold) bottom left; right column "Opened by you at 21:47:08. One thing stayed at the bottom: hope. The Greeks called it *elpis*." with the real time, and a gold pill button "Put her back". They rise in 1.9 s after the burst. The nav hides.
- **Cursor** (mouse only): a 7px white dot in a 34px ring. When her fingertip meets it, both turn gold and the ring shrinks to 22px with a glow.
- **Loading**: centred "Unlocking box 09" with a 1px red progress line.

When she takes over, add `is-hers` to `<html>`:

```css
.not { display: inline-grid; grid-template-columns: 1fr; vertical-align: bottom; color: var(--warn); transition: grid-template-columns .55s var(--ease) .62s; }
.not > span { min-width: 0; overflow: hidden; }
.is-hers .not { grid-template-columns: 0fr; }
.is-hers .not > span { animation: dying .62s steps(1) both; }
@keyframes dying { 0%, 22%, 48%, 74% { opacity: 1 } 8%, 34%, 60%, 88%, 100% { opacity: .06 } }
```

Stagger lines 2–6 by .05, .11, .16, .24 and .32 s (animation and transition). The nav scrambles over .62 s into "Me / My rules / Do open it", the list heading into "My rules", and `document.title` from "Do not open" to "Do open". When the tab is hidden the title says "Come back" (after the burst: "She is behind you").

## 5. One frame

1. Hands only, white on black where they are within .05 of the pane, into a 540px-high target: `tTouch`.
2. Condensation step (ping-pong half-float targets, 540px high).
3. The scene into a half-float target with 4× MSAA.
4. Blur pyramid: 7 half-size levels down (13-tap filter, first level divided by `1 + max(rgb)*.12`), then back up with a 3×3 tent, each level mixed 62% into the next larger one.
5. Final pass to the screen (section 8).
6. After the burst: the shards on top.

**The camera is a window.** The pane is the plane z = 0 and never moves; the point of view slides behind it. For a view `{x, y, h, px, py}` with a 28° field of view: `D = h / 2 / tan(14°)`, camera at `(x + px, y + py, D)` looking straight at -Z, and an off-axis projection whose frustum passes through the window's edges: left `(-w/2 - px) * n/D`, right `(w/2 - px) * n/D`, top `(h/2 - py) * n/D`, bottom `(-h/2 - py) * n/D` (n = .05, w = h·A). `px = damp(px, (pointer.u - .5) * .42, 3.2)`, `py = damp(py, (pointer.v - .5) * .20, 3.2)`. So whatever touches the glass stays under the pointer while everything behind it shifts in depth. That is what sells the glass.

## 6. Her: porcelain, gold and light

One shader for bust and hands. Six rectangular lights: 0 DO, 1 NOT, 2 OPEN (their centre, half size and brightness follow the letters, `signColor * lit * 5.2`), 3 key, 4 pointer, 5 side strip.

```glsl
// vertex
#include <common>
#include <skinning_pars_vertex>
attribute vec4 color;
varying vec3 vP, vN, vB; varying vec2 vUv; varying float vAo;
uniform vec4 uHead; uniform vec3 uPivot; uniform float uIsBust; uniform mat4 uBind;
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  vUv = uv; vAo = color.r;
  vec3 objectNormal = normal, transformed = position;
  vB = (uBind * vec4(position, 1.)).xyz;
  #ifdef USE_SKINNING
    transformed.y += min(0., vB.y + .14) * 1.0 / uBind[1][1];   // a longer forearm, so its end stays out of frame
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
  #endif
  if (uIsBust > .5) {                               // the head turns, the neck rings share the twist
    float w = smoothstep(-.52, -.13, position.y);
    vec4 q = normalize(vec4(uHead.xyz * w, mix(1., uHead.w, w)));
    transformed = uPivot + turn(q, transformed - uPivot);
    objectNormal = turn(q, objectNormal);
  }
  vec4 world = modelMatrix * vec4(transformed, 1.);
  vP = world.xyz; vN = mat3(modelMatrix) * objectNormal;
  gl_Position = projectionMatrix * viewMatrix * world;
}
```

```glsl
// fragment
varying vec3 vP, vN, vB; varying vec2 vUv; varying float vAo;
uniform sampler2D tMat, tCrack; uniform vec4 uBox; uniform float uOpen, uHeat, uIsBust, uTime;
uniform vec3 uRc[6], uRk[6], uRh[6];
uniform vec3 uSky, uFloor, uBack; uniform vec4 uGaze; uniform vec4 uEye; uniform vec3 uEyeColor;
float box(vec2 p, vec2 h) { vec2 d = abs(p) - h; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
vec3 raise(vec3 P, vec3 N, float h) {
  vec3 px = dFdx(P), py = dFdy(P), a = cross(py, N), b = cross(N, px); float det = dot(px, a);
  return normalize(abs(det) * N - sign(det) * (dFdx(h) * a + dFdy(h) * b));
}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  if (dot(N, V) < 0.) N = normalize(N - V * dot(N, V) * 1.02);
  vec3 mt = texture2D(tMat, vUv).rgb;
  float black = mt.r, gold = mt.g, pad = mt.b;

  // gold repairs, and the fractures that follow
  vec3 ck = texture2D(tCrack, (vB.xy - uBox.xy) * uBox.zw).rgb;
  float d = ck.r * .02, wd = mix(.0010, .0044, ck.b), aa = max(fwidth(d), 1e-5) * .8;
  float open = smoothstep(.012, -.012, ck.g - uOpen), skin = (1. - black) * (1. - gold);
  float line = (1. - smoothstep(wd - aa, wd + aa, d)) * open * skin * smoothstep(-.35, .05, vB.z + .25);
  N = raise(vP, N, (1. - smoothstep(0., wd * 2.2, d)) * open * skin * .0035);
  gold = max(gold, line);

  float ao = mix(vAo * vAo * vAo, vAo, .35);
  vec3 alb = mix(vec3(.86, .825, .775), vec3(.008, .008, .010), black);
  alb = mix(alb, vec3(.055, .055, .06), pad); alb = mix(alb, vec3(.62, .30, .055), gold);
  vec3 F0 = mix(vec3(mix(.085, .05, black)), vec3(1., .66, .27), gold);
  float rough = mix(mix(.035, .10, black), .30, pad); rough = mix(rough, .24, gold);

  float nv = clamp(dot(N, V), 0., 1.);
  vec3 F = F0 + (1. - F0) * pow(1. - nv, 5.) * (1. - rough * .6), R = reflect(-V, N);
  vec3 diff = vec3(0.), spec = vec3(0.), soft = vec3(0.);
  for (int i = 0; i < 6; i++) {
    vec3 c = uRc[i], hs = uRh[i], k = uRk[i];
    vec3 L = c - vP; float r2 = dot(L, L); L *= inversesqrt(r2);
    float ar = hs.x * hs.y * 4., nl = max(0., (dot(N, L) + .10) / 1.10);
    diff += k * nl * (.25 + .75 * abs(L.z)) * ar / (r2 + ar);
    float t = (c.z - vP.z) / (abs(R.z) < 1e-4 ? 1e-4 : R.z);     // mirror image of the panel in the glaze
    if (t > 0.) {
      vec2 q = vP.xy + R.xy * t - c.xy; float b = box(q, hs.xy);
      float s1 = hs.z + rough * t, s2 = hs.z + .42 * t;
      spec += k * (1. - smoothstep(-s1, s1, b)) * ar / ((2. * hs.x + s1) * (2. * hs.y + s1)) * (i == 3 ? 1.7 : 1.);
      soft += k * (1. - smoothstep(-s2, s2, b)) * ar / ((2. * hs.x + s2) * (2. * hs.y + s2));
    }
  }
  vec3 env = mix(uFloor, uSky, smoothstep(-.7, .9, R.y)) + uBack * smoothstep(.15, -.9, R.z);
  vec3 amb = mix(uFloor, uSky, N.y * .5 + .5) + uBack * .35 * smoothstep(.3, -1., N.z);
  float so = mix(ao, 1., .3);
  vec3 col = alb * (diff + amb) * ao + (spec + env) * F * so + soft * (.05 * skin + .16 * gold * vec3(1., .62, .24)) * ao;

  // light trapped under the glaze
  float under = exp(-max(0., d - wd) / .0045) * open * skin;
  col += vec3(3.6, 1.45, .30) * line * uHeat * (1.2 + .5 * sin(uTime * 7. + vB.y * 30.));
  col += vec3(1.5, .42, .055) * under * uHeat * .55;
  col += vec3(6., 2.8, .8) * exp(-abs(ck.g - uOpen) / .012) * (1. - smoothstep(wd, wd * 2.5, d)) * step(.02, ck.g) * step(.02, uOpen) * skin * min(1., uHeat * 2.5);

  // eyes: a ring of light behind black glass
  if (uIsBust > .5) {
    vec2 e = vB.xy - vec2(sign(vB.x) * .1535, .3355);
    float inEye = smoothstep(.35, .75, black) * step(abs(e.x), .10) * step(abs(e.y), .05) * step(.2, vB.z);
    if (inEye > 0.) {
      vec2 g = e - uGaze.xy; g.y /= max(uEye.y, .02);
      float r = length(g), an = atan(g.y, g.x), ro = .0265, ri = uEye.x, w = fwidth(r) * .7;
      float ring = smoothstep(.0019 + w, .0004, abs(r - ro)) + .85 * smoothstep(.0014 + w, .0002, abs(r - ri));
      float bl = smoothstep(ri, ri + .002, r) * smoothstep(ro, ro - .002, r);
      float ribs = .5 + .5 * sin(an * 34. + r * 520.);
      float iris = bl * (.035 + .26 * ribs * smoothstep(ro, ri, r) + .20 * smoothstep(ri + .005, ri, r));
      float core = smoothstep(.0034, .0008, r) * .9;
      float halo = exp(-r / .017) * .05;
      col += inEye * uEyeColor * uEye.z * (ring + iris + core + halo) * smoothstep(.0, .18, uEye.y);
    }
  }
  col *= uIsBust > .5 ? smoothstep(-.95, -.60, vB.y) : smoothstep(-.95, -.72, vB.y);   // the cut edges dissolve in the dark
  gl_FragColor = vec4(col, 1.);
}
```

- The shader declares the `color` attribute itself, so leave `vertexColors` off. `uIsBust` is 1 or 0. `uBind` is the identity for the bust and the matrix of section 2 for the hands. `uHead` is the head's rotation as a quaternion. `uGaze.xy` and `uEye` move and shape the irises.
- `uBox`: `(-.96, -.96, 1/1.92, 1/1.92)` for the bust, `(-.36, -.96, 1/.72, 1/1.92)` for the hands. `uPivot = (0, -.27, -.07)`, `uEyeColor = (1, .56, .17)`. `uEye` is (inner ring radius, lid opening 0..1, brightness 1.75).
- Key light: at her face + (-1.25, 1.0), z 1.15, half size (.42, .62, .10), cold white `(.80, .90, 1)` × 3.5. Side strip: face + (1.5, .1), z .5, half size (.10, .85, .08), `(.55, .66, .82)` × 1.1. Pointer light: on the pane under the pointer, z .16, half size (.10, .10, .05), `(1, .93, .86)` × 1.7, turning to `(1, .66, .30)` × 3.3 while her finger is on yours. `uBack = signColor * .30 * share of letters lit`. Sky `(.020, .023, .029)`, floor `(.006, .006, .008)`.
- `uOpen` (how many cracks show) is .005 at first, .1 in chapter 2, .2 in chapter 4, then 1 during the hold. `uHeat` (molten gold) is 0 at rest, about .2 when touching, 1.5 at full hold.

**Head.** Aim at the pointer's position on the pane, .30 beyond it in depth: `yaw = clamp(atan2(dx, dz), ±.98)`, `pitch = clamp(-atan2(dy, dz), -.55, .60)`. The head takes 70% of the yaw and 62% of the pitch (`damp` 5.2, faster when startled), with a little counter-roll. The eyes get there first: `uGaze.x = clamp((yaw - headYaw) * .085, ±.033)`, `uGaze.y = clamp(-(pitch - headPitch) * .055, -.011, .010)`, `damp` 22. Blink every 2–6 s (.19 s). The inner iris ring (`uEye.x`) is .0105 and opens to .016 when the pointer is near her face. With no pointer for 5 s she looks around by herself. Breathing: 6 mm up and down.

## 7. Her hands, the sign and the room

**Hands.** Poses are degrees of curl per joint (index, middle, ring, little, thumb) and are cross-faded by weights:

```js
flat:  [[-4,-2,-2],[-4,-2,-2],[-4,-2,-2],[-4,-2,-2],[-4,-4,-4]]       // palm on the glass
rest:  [[10,15,8],[16,20,11],[22,26,14],[27,30,16],[6,8,10]]
touch: [[4,9,5],[58,82,44],[66,86,46],[70,82,44],[20,24,26]]           // index out, the others folded
claw:  [[20,34,26],[22,36,28],[24,38,28],[26,38,28],[10,18,20]]
spread (Z at the first joint): flat 4,0,-4,-9 · rest 1,0,0,-1 · touch 0,0,0,2 · claw 6,1,-5,-11
wrist pitch: flat 0, rest 12, touch 43, claw 6 (minus the forearm's own 24° tilt)
```

Place a hand by its **contact point**, never by its wrist: pose the bones, update matrices, read the fingertip (`index3` local `(0, .112, .027)`) or the palm (`hand` local `(-.007, .262, .060)`), then move the whole group so that point lands on the wanted spot of the pane, `lift` behind it (0 when pressed). Tilt the forearm so it comes from her shoulder, let fast moves drag the wrist and curl the fingers a little, and add small idle motion per finger. Scale .98 (.72 on phones).

**Sign.** Nine quads (D O, N O T, O P E N), one per letter so each can be lit alone, at z = -2.4. Each quad is one atlas cell (1.0824 × 1.84 caps) centred on its letter; `uCell` is the letter's index in D O N T P E and `uOn` its brightness 0..1. Letters and wall share a plain vertex shader that passes `vUv` and the world position `vP`. Widths in cap heights: D .351, O .314, N .336, T .306, P .335, E .280; tracking .034, word gap .19. On wide screens it is one line at y = .24 and **she stands in the gap between NOT and OPEN**: `gap = 1.02` (.82 if A < 1.25), `W2 = 2A(D - z)/D` with `D = 1/tan(14°)`, `cap = min(1.42, (W2 * .925 - gap) / 3.28)`. On tall screens it is two lines, "DO NOT" at y = 1.09 and "OPEN" 1.1 caps below, `cap = min(.54, 1.17A)`. Blend `ONE, ONE_MINUS_SRC_ALPHA`:

```glsl
varying vec2 vUv; varying vec3 vP; uniform sampler2D tSign; uniform float uCell, uOn, uTime, uSeed; uniform vec3 uCol, uHot;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0., k = .5; for (int i = 0; i < 4; i++) { a += k * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; k *= .5; } return a; }
vec3 falloff(vec3 c, float h) { return c * pow(vec3(h), vec3(1., 1.28, 1.6)); }
void main() {
  vec3 s = texture2D(tSign, vec2((uCell + clamp(vUv.x, .003, .997)) / 6., vUv.y)).rgb;
  float sd = (s.r - .5) * .16, w = fwidth(sd);
  float face = smoothstep(-w, w, sd - .006), can = smoothstep(-w, w, sd + .008);
  float tube = pow(s.b, 1.3);
  vec3 lit = mix(uCol * (.55 + 1.7 * tube), uHot * 1.25, tube * tube * .72) * (.92 + .08 * vn(vUv * 9. + uSeed));
  vec3 dead = vec3(.030, .026, .027) + uCol * .004;
  vec3 c = mix(vec3(.004), mix(dead, lit * 3.3, uOn), face);
  float plaster = .70 + .55 * fbm(vP.xy * 4.);
  vec3 halo = falloff(uCol, uOn * (pow(s.g, 3.6) * .50 + pow(s.g, 1.4) * .06)) * plaster;
  vec2 q = smoothstep(vec2(0.), vec2(.07), vUv) * smoothstep(vec2(0.), vec2(.07), 1. - vUv);
  halo *= q.x * q.y;
  gl_FragColor = vec4(mix(halo, c, can), can);
}
```

`uHot` is `(1, .46, .30)` for red and `(1, .84, .48)` for gold. Every lit letter buzzes by 3%, and the P drops out now and then.

**Wall**, a 30 × 16 plane .05 behind the letters, lit by the first three lights (`uAmb = (.012, .012, .014)`):

```glsl
varying vec3 vP; uniform vec3 uRc[6], uRk[6], uRh[6]; uniform vec3 uAmb;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0., k = .5; for (int i = 0; i < 4; i++) { a += k * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; k *= .5; } return a; }
vec3 falloff(vec3 c, float h) { return c * pow(vec3(h), vec3(1., 1.28, 1.6)); }
void main() {
  vec3 e = uAmb;
  for (int i = 0; i < 3; i++) { vec2 d = max(abs(vP.xy - uRc[i].xy) - uRh[i].xy, 0.); e += falloff(uRk[i], .16 / (.35 + dot(d, d) * 5.)) * .34; }
  float seam = smoothstep(.012, .0, abs(fract(vP.x / 1.18 + .5) - .5) * 1.18);
  float a = (.45 + .75 * fbm(vP.xy * 2.2)) * (1. - .55 * seam);
  gl_FragColor = vec4(e * a * .34, 1.);
}
```

Plus 260 dust points drifting up in the sign's colour (additive, very faint).

## 8. The pane

Shared noise:

```glsl
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
```

**Condensation** (R = fogged, G = freshly wiped). Up to 28 segments per frame clear it: the pointer's path (radius .062, .020 in chapter 2, .05 on phones), her palm's sweep (.205), and up to 12 drops that hesitate, then run down (one is born for every half screen height of wiping). Whatever she presses on the glass clears it too, so her hand leaves a print.

```glsl
varying vec2 vUv;
uniform sampler2D tPrev, tTouch; uniform float dt, aspect, refog, floorFog, time;
uniform vec4 seg[28]; uniform vec2 segR[28]; uniform vec4 breath, keep; uniform float reset, local;
// h21() and vnoise() from section 8
void main() {
  vec4 s = texture2D(tPrev, vUv);
  vec2 p = vec2(vUv.x * aspect, vUv.y);
  float n = vnoise(p * 11.) * .6 + vnoise(p * 31.) * .4;
  // where it settles: everywhere, or only around one spot and in the corners once the light turns warm
  float spot = 1. - smoothstep(.6, 1.12, length((p - keep.xy) / keep.zw) + (n - .5) * .4);
  float rim = smoothstep(.95, 1.5, length((vUv - .5) * vec2(2., 2.1)) + (n - .5) * .3);
  float level = floorFog * mix(1., max(spot, rim), local);
  s.r += (level - s.r) * (1. - exp(-refog * dt * (.55 + .9 * n)));
  s.g *= exp(-dt * .7);
  for (int i = 0; i < 28; i++) {
    float r = segR[i].x; if (r <= 0.) continue;
    vec2 a = seg[i].xy, b = seg[i].zw, ba = b - a;
    float h = clamp(dot(p - a, ba) / max(dot(ba, ba), 1e-7), 0., 1.);
    float d = length(p - a - ba * h) + (n - .5) * r * mix(.10, .34, smoothstep(.012, .04, r));
    float w = (1. - smoothstep(r * .5, r, d)) * segR[i].y;
    s.r *= 1. - w; s.g = max(s.g, w);
  }
  float t = texture2D(tTouch, vUv).r;                       // whatever presses against the pane clears it
  s.r *= 1. - t; s.g = max(s.g, t);
  vec2 q = (p - breath.xy) / max(breath.z, 1e-4);           // warm air makes it worse
  s.r = min(1., s.r + exp(-dot(q, q)) * breath.w * (.7 + .5 * n));
  s.r = mix(s.r, floorFog, reset);
  gl_FragColor = s;
}
```

Coordinates of segments are `uv * (A, 1)`. Start with `reset = 1` for one step. `floorFog` is 1, and 0 after the burst. `refog` per second: .02 during the opening, .034 at rest, .10 in chapter 2, 1.9 just before she writes, .05 while she writes, .3 in chapter 4, 6 after the burst. `local` goes to 1 once the sign has turned gold: the mist then stays only in the corners and in one ellipse `keep = (centre x, centre y, radius x, radius y)` around the word she writes (radii .74 and .40 of its width), so "DO OPEN" stays readable. `breath = (x, y, radius, amount)`: every 3.4 s a puff under her mouth grows from .06 to .14 over 1.1 s, about three times stronger after the take-over.

**Beads**, drawn once into a 1024² repeating texture with mipmaps:

```glsl
varying vec2 vUv;
// h21() and vnoise() from section 8
void layer(inout vec4 acc, float n, float prob, float r0, float r1, float seed, float cls) {
  vec2 g = vUv * n, id = floor(g);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = mod(id + vec2(x, y), n) + seed;
    if (h21(c * 1.7) > prob) continue;
    vec2 o = vec2(h21(c + 3.1), h21(c + 7.7));
    float r = mix(r0, r1, pow(h21(c + 11.3), 2.2));
    vec2 d = g - (id + vec2(x, y) + o); d.y *= .92; d.x += sin(d.y * 9. + seed) * .03 * r;
    float l = length(d) / r;
    if (l < 1.) { float m = 1. - smoothstep(.86, 1., l); acc = mix(acc, vec4(d / r * .5 + .5, 1., cls), m); acc.b = max(acc.b, m); }
  }
}
void main() {
  vec4 a = vec4(.5, .5, 0., 0.);
  layer(a, 150., .82, .18, .55, 1., .15);
  layer(a, 84., .55, .16, .56, 19., .4);
  layer(a, 40., .34, .14, .5, 43., .7);
  layer(a, 17., .16, .12, .4, 71., 1.);
  gl_FragColor = a;
}
```

**Final pass.** `tFrost` is the up-sampled pyramid level that is about 84px high (whatever the window size, so the frost always looks equally soft), `tWide` is two levels smaller, `tBloom` is the largest one.

```glsl
varying vec2 vUv;
uniform sampler2D tScene, tBloom, tFrost, tWide, tFog, tBeads, tCrack;
uniform float aspect, time, fogMax, crack, flash, exposure, vignette, grain, warm, punch, pane;
uniform vec2 res, shake, frostPx, par;
uniform vec3 drops[12];
// h21() and vnoise() from section 8
vec3 bicubic(sampler2D t, vec2 uv, vec2 px) {
  vec2 st = uv / px - .5, i = floor(st), f = st - i, f2 = f * f, f3 = f2 * f;
  vec2 w1 = (4. - 6. * f2 + 3. * f3) / 6., g0 = (1. - f) * (1. - f) * (1. - f) / 6. + w1, g1 = 1. - g0;
  vec2 h0 = (i - .5 + w1 / g0) * px, h1 = (i + 1.5 + f3 / 6. / g1) * px;
  return g0.y * (g0.x * texture2D(t, vec2(h0.x, h0.y)).rgb + g1.x * texture2D(t, vec2(h1.x, h0.y)).rgb)
       + g1.y * (g0.x * texture2D(t, vec2(h0.x, h1.y)).rgb + g1.x * texture2D(t, vec2(h1.x, h1.y)).rgb);
}
vec3 film(vec3 x) {                                          // contrasty, keeps reds red, only the hottest parts wash out
  x = max(vec3(0.), x);
  float l = max(x.r, max(x.g, x.b)) + 1e-5, m = l * (2.35 * l + .10) / (l * (2.18 * l + .74) + .16);
  vec3 c = pow(x / l, vec3(mix(1.12, .82, smoothstep(.6, 5., l)))) * m;
  return clamp(mix(c, vec3(m), smoothstep(3.5, 14., l) * .5), 0., 1.);
}
void main() {
  vec2 uv = (vUv - .5) * (1. - punch * .02) + .5 + shake;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec4 fogs = texture2D(tFog, uv);
  float f = smoothstep(.02, .95, fogs.r) * fogMax;
  // condensation is made of beads
  vec4 b = texture2D(tBeads, p * 1.05);
  float show = b.b * smoothstep(.88 - b.a * .92, 1.04 - b.a * .55, f) * smoothstep(.03, .3, f);
  vec2 nrm = (b.rg * 2. - 1.);
  vec2 rf = -nrm * show * mix(.004, .03, b.a);
  // a film of water where a finger just passed
  rf += vec2(vnoise(p * 26.) - .5, vnoise(p * 26. + 9.) - .5) * .006 * smoothstep(.1, .9, fogs.g);
  float hl = 0., dk = 0.;
  for (int i = 0; i < 12; i++) {                             // drops that run down the pane
    if (drops[i].z <= 0.) continue;
    vec2 q = (p - drops[i].xy) / drops[i].z; q.y *= q.y > 0. ? .62 : 1.; float l = dot(q, q);
    if (l < 1.) { float h = sqrt(1. - l); rf = -q * .045 * (1. - h * .4); f *= .1; show = 0.; hl += smoothstep(.55, .95, dot(normalize(vec3(q, h)), normalize(vec3(-.4, .6, .7)))) ; dk += smoothstep(.55, 1., l); }
  }
  // fractures
  vec4 ck = texture2D(tCrack, uv);
  float on = ck.r * smoothstep(0., .035, crack - ck.g);
  rf += (ck.ba * 2. - 1.) * on * .02;
  vec2 ca = (uv - .5) * (.0007 + punch * .010 + on * .01);
  vec3 sharp = vec3(texture2D(tScene, uv + rf + ca).r, texture2D(tScene, uv + rf).g, texture2D(tScene, uv + rf - ca).b);
  vec3 frost = bicubic(tFrost, uv + rf * 1.6, frostPx);
  vec3 wide = texture2D(tWide, uv).rgb;
  vec3 mist = frost * .74 + wide * .10 + vec3(.0045, .005, .006) * (1. - warm) + vec3(.085, .044, .013) * warm;
  float fine = vnoise(p * 420.) * .5 + vnoise(p * 210.) * .5;
  mist *= .93 + .16 * fine;
  mist += wide * show * (smoothstep(.1, .9, -nrm.y) * .75 - smoothstep(.2, .95, nrm.y) * .22) * (.35 + b.a * .5);
  vec3 col = mix(sharp, mist, clamp(f, 0., 1.));
  col += wide * hl * .9 + .02 * hl; col *= 1. - .35 * min(dk, 1.);
  col += texture2D(tBloom, uv).rgb * .10;
  // the pane itself: a faint slanted reflection that slides with your point of view
  float g = p.x * .86 + p.y * .5 - par.x * .6;
  float bands = smoothstep(.42, .5, g) * (1. - smoothstep(.62, .74, g)) + .5 * smoothstep(.8, .83, g) * (1. - smoothstep(.86, .9, g));
  col += vec3(.9, .95, 1.) * bands * .0065 * pane * (.4 + .6 * uv.y);
  col += (wide * 1.6 + .05 + vec3(1.2, .62, .2) * warm * .5) * on * ck.r;
  col *= exposure;
  col = mix(col, vec3(7., 4.4, 2.1), flash);
  vec2 v = (vUv - .5) * vec2(mix(1., aspect, .35), 1.); col *= 1. - vignette * smoothstep(.22, .95, dot(v, v) * 2.2);
  col = film(col);
  col = pow(col, vec3(1. / 2.2));
  float gr = h21(gl_FragCoord.xy * .713 + fract(time) * 61.7) - .5;
  col += gr * grain * (1. - .6 * col.g);
  gl_FragColor = vec4(col, 1.);
}
```

Inputs: `frostPx` is one texel of `tFrost`; `drops[i]` is `(x, y, radius)` in `uv * (A, 1)`, radius 0 when unused, about .009 when born; `par` is the view's `(px, py)`; `pane` is 1 until the burst, then 0; `crack` and `flash` come from sections 9 and 10. `fogMax` is .86 in chapter 1, .74 in 2, 1 while she writes, .7 after, 0 once the glass is gone. `vignette` .8, `grain` .022, `exposure` 1, `warm` follows the sign to gold (.8). `shake` is a decaying offset (knocks .3–.5, slam 1.15); `punch` is a decaying zoom and colour split for the slam. The copy layer gets a small spring kick on every knock.

## 9. The director

**Shots** (centre x, y and height h of the window; where her eyes land on screen u, v; depth z; scale s). `gu` is where the sign's gap lands on screen: gap centre `gx = -(3.28cap + gap)/2 + 1.913cap + gap/2`, `gu = .5 + gx * D/(D - z) / (2A)`.

| | wide screens | tall screens (A < .86) |
|---|---|---|
| 1 box | 0, 0, h 2 · gu, .585 · z -.95 · s 1.22 | 0, 0, h 2 · .5, .39 · z -.95 · s .88 |
| 2 touch | -.06, .06, h 1.62 · .585, .57 · z -.55 · s 1.3 | 0, .02, h 1.7 · .46, .62 · z -.62 · s 1.02 |
| 3 rules | 0, -.35, h 2.2 · gu+.012, .565 · z -.98 · s 1.2 | 0, -.20, h 2.6 · .5, .475 · z -1.0 · s .9 |
| 4 open | 0, .03, h 1.74 · .5, .63 · z -.60 · s 1.16 | 0, .02, h 1.9 · .47, .66 · z -.62 · s .92 |

Turn the scroll (damped, rate 9) into `c`: the section index plus the progress to the next one. Blend shots 1→2 over `ss(.18, .92, c)`, 2→3 over `ss(.42, .98, c-1)`, 3→4 over `ss(.52, .98, c-2)`.

**Opening** (seconds): letters strike at D .62, O .95, N .40, O 1.18, T .74, O .52, P 1.05, E .86, N 1.30, each stuttering for half a second. Eyes flicker on at 1.42 and glow five times brighter while there is mist in front of them. Her left palm hits the pane at **1.98** (shake, colour split, knock). From 2.2 to 3.05 it sweeps through uv (.80,.40) (.70,.56) (.50,.58) (.33,.40) and clears her face; four drops start to run. Bar and copy fade in at 2.5.

**Clicks** (before chapter 4): she flinches, snaps her head to the spot, and the nearest palm lands on it in under .2 s and stays 1.5 s. If nobody moves for 4.5 s in chapter 1, she knocks twice with one finger next to the pointer, and again every 6–10 s.

**Touch** (.52 < c < 1.93): the index fingertip follows the pointer (`damp` 11), with whichever hand is on that side of her face, pressed only once the other fingers are folded.

**Take-over** at c > 2.34 (undone below 2.12): she looks up at the word, N, O and T flicker for .8 s and die, the light dips, the sign goes from red to gold between .7 and 1.9 s. 1.6 s in (wide screens only) she writes "please" for 3.1 s: spanning u .632 to .957 around v .325, brush radius .010, the finger lifting between strokes, her eyes on the pen.

**Hold** (from c > 2.6 her left palm rises to u `.5 + .46/A`, v .47; on phones .75, .345). While pressed `hold` climbs 0→1 in 2.5 s: the other palm joins at .18, both tremble, they claw at .75, light goes from cold to gold, cracks open (`uOpen = hold^.8` smoothstepped), the view tightens 7%, and the pane cracks (`crack = hold^1.25`). Let go early and it all heals at 1.5 per second while the sign flashes **NO** (only the N and O of NOT) for .75 s.

**Put her back** resets everything, scrolls to the top and plays the opening again.

## 10. Breaking the glass

On press, build the fracture around the palm in `uv * (A, 1)`:

- 14 slightly wavy rays from the hit to beyond the corners. Between two rays, cross-joints at radii that grow by ×1.5 to ×2.2 each time, at random, **staggered from sector to sector**. Beyond a radius of about .3 every sector forks into two. Sample all rays at the same radii so neighbouring shards share their edges exactly. This is what makes it read as glass and not as a honeycomb.
- Draw the same lines as thin quads into an RGBA8 target `tCrack`: R 1, G when the crack reaches that point (log-scaled distance from the hit), BA the line's normal. The final pass reveals and refracts them.

At `hold = 1`: render the final pass once more without cracks into an RGBA8 target, then draw the shards textured with that frozen picture over the live scene. `D = 2` is the viewer's distance; pieces that touch the frame stay in it.

```glsl
// shard vertex: position.xy and pivot in uv*(A,1), edge 0 at the centroid and 1 on the outline, rnd = 4 random numbers per shard
attribute vec2 pivot; attribute float edge; attribute vec4 rnd;
uniform float t, aspect; uniform vec2 hit; varying vec2 vUv; varying float vE, vStay, vZ; varying vec3 vN;
mat3 rot(vec3 a, float g) { float c = cos(g), s = sin(g), k = 1. - c; return mat3(a.x*a.x*k+c, a.y*a.x*k+a.z*s, a.z*a.x*k-a.y*s, a.x*a.y*k-a.z*s, a.y*a.y*k+c, a.z*a.y*k+a.x*s, a.x*a.z*k+a.y*s, a.y*a.z*k-a.x*s, a.z*a.z*k+c); }
void main() {
  vUv = vec2(position.x / aspect, position.y); vE = edge;
  vec2 d = pivot - hit; float l = length(d);
  // pieces that touch the frame stay in it
  float border = min(min(pivot.x, aspect - pivot.x), min(pivot.y, 1. - pivot.y));
  vStay = step(border, .055 + .05 * rnd.w);
  float T = max(0., t - l * .1 - rnd.x * .03) * (1. - vStay);
  vec3 v = vec3(normalize(d + (rnd.xy - .5) * .02) * (.35 + .75 * rnd.y) * (1.2 - .5 * min(l, 1.)), (1.5 + 3.2 * rnd.z) * (1.15 - .5 * min(l, 1.)));
  vec3 c = vec3(pivot, 0.) + v * T + vec3(0., -1.9 * T * T, 0.);
  mat3 m = rot(normalize(rnd.zxy - .5 + 1e-3), T * (3. + 9. * rnd.y) + vStay * (rnd.x - .5) * .05 * min(t * 6., 1.));
  vec3 q = m * vec3(position.xy - pivot, 0.) * (1. - vStay * .015) + c; vN = m * vec3(0., 0., 1.); vZ = q.z;
  const float D = 2.; float w = max(.02, (D - q.z) / D);
  vec2 s = (q.xy - vec2(aspect * .5, .5)) ;
  gl_Position = vec4(s.x / aspect * 2., s.y * 2., 0., w);
  if (q.z > D * .97) gl_Position = vec4(9., 9., 9., 1.);
}
```

```glsl
// shard fragment: tPic = frozen picture, tNow = blurred live scene, keep = .9 (0 to drop the pieces left in the frame)
varying vec2 vUv; varying float vE, vStay, vZ; varying vec3 vN; uniform sampler2D tPic, tNow; uniform float t, keep, warm;
void main() {
  vec3 n = normalize(vN); vec2 r = n.xy * .035;
  vec3 pic = texture2D(tPic, clamp(vUv + r, .002, .998)).rgb;
  vec3 now = pow(max(texture2D(tNow, clamp(vUv + r, .002, .998)).rgb * .9, 0.), vec3(.4545));
  vec3 c = mix(pic, now + .015, vStay);
  float e = smoothstep(1. - fwidth(vE) * 2.2, 1., vE);
  float bev = smoothstep(.90, 1., vE);
  float glint = pow(max(0., dot(n, normalize(vec3(-.35, .5, .8)))), 60.);
  c += vec3(1., .82, .55) * glint * .8 * (1. - vStay);
  c += mix(vec3(.75, .8, .86), vec3(1., .74, .4), warm) * (bev * .10 + e * .55) * (.35 + .65 * abs(n.y + n.x * .5) + .2);
  float a = mix(1. - smoothstep(.9, 1.7, vZ), .82 * keep, vStay);
  gl_FragColor = vec4(c, a);
}
```

Behind them: a .16 s warm flash, exposure from .55 back to 1 over 2 s, and she rushes out past the camera (`z += 9t² + 1.4t`, `x += 2.4t²`, hidden after .62 s). Then only O P E N stay lit, and an additive ember (small hot core, soft orange halo, faint rays) rises from 1.3 s on and drifts near the pointer.

## 11. Sound (off by default, all synthesized with WebAudio)

A transformer hum at 50/100/200 Hz that follows how many letters are lit, low room noise, a knock (118→48 Hz thump, a short click, four glassy partials), an electric zap when letters die, small ticks that speed up during the hold, and a burst of 90 random glass pings over a low boom.

## 12. Phones, access, speed

- Tall layout below 700px or A < .86: two-line sign, nav hidden, a fixed dark gradient under the copy (bottom 48%), body 14px, hold button 104px. The canvas uses `100lvh` and only resizes when its own size changes, so the address bar never resets the mist: copy the condensation over when targets are rebuilt.
- On touch, a drag wipes and scrolls; only a real tap makes her react. The hold button has `touch-action: none`, no context menu, and works with Space or Enter held down.
- `prefers-reduced-motion`: skip the opening (pane already wiped), no flicker, no scroll smoothing, a fifth of the shake, no flying shards.
- Without WebGL the page still reads: hide the canvas and use a dark red radial gradient.
- Pixel ratio `min(devicePixelRatio, 1.5)` (1.2 above 2.2 million CSS pixels). If most recent frames take more than 24 ms, multiply the resolution by .82, down to half. Pause when the tab is hidden.

## 13. Check before you finish

- [ ] Her fingertip is **exactly** under the pointer in chapter 2, at every window size and pointer position.
- [ ] In the first two seconds you see the sign strike, two rings of light in the fog, then the slap; no copy before that.
- [ ] The wiped area is crisp and the rest is really frosted: big soft shapes, beads, runs. Not a grey overlay.
- [ ] Porcelain is white and glossy with sharp panel reflections; the sign tints it from behind; it never looks like grey plastic.
- [ ] All six "not" are gone after the take-over, the gaps close, and scrolling back up brings them back.
- [ ] "please" reads the right way round for the visitor.
- [ ] Releasing the button early never opens the box. "Put her back" replays everything without a reload.
- [ ] No console errors, no horizontal scroll at 360px.
