Build **Hovik**, a one-page 3D website for a fictional hypercar dealership, told as a drive. Everything is real-time WebGL: there is no video and no picture of a car anywhere.

What happens, in order:

1. **The slider.** Four cars, one per gear, each in its own room with its name in huge solid 3D letters behind it. Changing car feels like shifting: the old car accelerates out of the frame to the right, the camera pans to the next room, the new car drives in from the left, brakes, dips on its nose and settles, while its name rises out of the floor letter by letter. An H-shaped gear gate at the bottom is the pagination.
2. **The tunnel.** Scrolling puts the lights out. A tunnel of white LED rings strikes up and the camera walks round the orange Vesper R: front, lamps, paint, wheel, engine under the open rear lid, tail lights, exhausts. A "Rev it" button makes it spit fire.
3. **The run.** The car launches. Rings fly past at 403 km/h, a speedometer climbs, the tunnel opens onto a road over the sea at dusk, the camera rises straight above the car.
4. **Home.** From above: the lit roof of the house with a giant H. The camera drops to the entrance, a gate of light shaped like an H, and goes through it.
5. **The showroom.** Four cars on turntables with floating name and price labels. Click one: the camera glides to it and its sheet opens, with "Back to showroom".

It must run at a steady 60 fps or more. Never fake motion with low frame rates or CSS steps.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map:

```html
<script type="importmap">{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/" } }</script>
```

Files: `index.html`, `css/style.css`, `js/main.js` (the driver: gears, scroll, cameras, copy), `js/world.js` (rooms, tunnel, road, showroom, floor), `js/cars.js`, `js/gfx.js` (reflection, bloom, film), `js/sound.js`. No GSAP, no post-processing library. `outputColorSpace = LinearSRGBColorSpace`, `toneMapping = NoToneMapping`: the last pass does the film curve and gamma.

Helpers: `ss(a,b,x)` is smoothstep, `damp(a,b,k,dt) = a + (b - a) * (1 - exp(-k*dt))`, `A` is the window's width / height. Units are metres, the floor is `y = 0`, a car's nose points to `+Z`.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/hovik/` (link to the files or download them into the same paths)

| File | What it is |
|---|---|
| `assets/vesper.glb` | The supercar, no textures, 129K triangles, already life size and facing +Z. Groups: `body`, `roof`, `bench` (rear seats), `doorL`, `doorR`, `rear` (the whole rear clamshell, pivot at its hinge), `wheelFrontL/FrontR/RearL/RearR` (pivot in the hub, axle on local X) and `calFrontL…` (brake calipers). Material names to replace with your own: `Paint1` (body colour), `Paint2` (black lower parts), `Glass`, `Black`, `Seat`, `Tire`, `Rim1`, `Rim2`, `Disc`, `Brake`, `Hardware`, `Mirror`, `Headlight`, `Brakelight`, `Signallight`. |
| `assets/meridian.glb` | Blue grand tourer, 88K triangles, one textured PBR material. Groups `body` and four wheels as above, but the axle is local Z. |
| `assets/holt.glb` | Yellow boxy rally hatch, 169K triangles, same layout as the Meridian. |
| `assets/letters.json` | Outlines for the solid letters: `{ "VESPER": { w, l: [{ x, c: [["M",x,y],["L",x,y],["Q",x1,y1,x,y],["C",…],["Z"]] }] }, "MERIDIAN", "HOLT 88", "SOLENE", "HOVIK" }`. Cap height is 1, y points up, `x` is the letter's offset, `w` the word's width. |
| `fonts/mona-sans.woff2` | Mona Sans, variable: weight 200–900, width 75%–125%. |

The GLBs use `EXT_meshopt_compression`: `gltfLoader.setMeshoptDecoder(MeshoptDecoder)` and `await MeshoptDecoder.ready`. Load each once and `scene.clone(true)` for every copy.

**Licence:** the Vesper adapts "Car Concept" by Eric Chadwick (Khronos glTF Sample Assets), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Commercial use is allowed as long as a visible credit stays on the site: “Vesper and Solene adapt “Car Concept” by Eric Chadwick, CC BY 4.0.” It sits in the small print of the showroom sheet.

## 3. The cars

| Gear | Name | Model | Look | Room |
|---|---|---|---|---|
| 1 | Vesper R, €2,400,000 | vesper | paint `#f2560e`, lower parts `#0a0a0b`, seats `#6b2c12` | charred timber, cold cove light |
| 2 | Meridian GT, €218,000 | meridian | its own textures | white plaster, afternoon window |
| 3 | Holt 88, €94,500 | holt | its own textures | petrol concrete |
| 4 | Solene Targa, €1,150,000 | vesper, `roof` hidden | paint `#cfe6dc`, lower `#17211f`, seats `#b98a5e` | coral lime wash |

Taglines: "Twelve cylinders, forty cars in the world." / "Leave after dinner. Arrive for breakfast." / "Gravel, snow, school run." / "The roof stays at home." Specs (hp, s 0–100, km/h, kg): 1,340 · 2.4 · 403 · 1,295 / 640 · 3.3 · 322 · 1,740 / 410 · 3.9 · 248 · 1,190 / 980 · 2.8 · 356 · 1,260.

- Paint: `MeshPhysicalMaterial`, metalness .62, roughness .34, clearcoat 1, clearcoatRoughness .02. Glass: black, opacity .62, roughness .02. The textured cars get clearcoat .9.
- **Rolling:** `rotation += distance / radius` (radius .361, .397 Meridian, .333 Holt). Never spin wheels on a timer: distance only, so they stop when the car stops.
- **Weight:** a damped spring on the body's pitch, fed by the car's acceleration (stiffness 210, damping 17, force −acc × .10). It squats when leaving and dives when braking.
- Lamps: head and tail lamps are `MeshBasicMaterial` with colours above 1, plus an additive sprite at each lamp whose strength is `max(0, dot(car direction, camera direction))^1.6`.
- Added to the Vesper by code: two titanium exhaust rings at (±.17, .43, −1.93), a thin red light line across the tail (raycast the points onto the clamshell at y ≈ .86), and a W12 built from primitives where the hidden `bench` was: two copper cylinder covers with black ribs, twelve intake trumpets, twelve steel runners, four turbos, polished pipes:

```js
// P(o) = new THREE.MeshPhysicalMaterial(o); add(geometry, material, x, y, z, parent) puts a mesh in the car. V3 = THREE.Vector3
engine(add) {
  const g = this.motor = new THREE.Group(); this.lean.add(g); const cu = P({ color: '#c4551a', metalness: 1, roughness: .26 }), al = P({ color: '#c9ccd0', metalness: 1, roughness: .22 }), bk = P({ color: '#0d0d0e', roughness: .45, metalness: .3 }), st = P({ color: '#8b8f96', metalness: 1, roughness: .33 }); this.mats.push(cu, al, bk, st); this.motorMats = [cu, al, bk, st];
  const M = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = add(geo, m, x, y, z, g); o.rotation.set(rx, ry, rz); return o; };
  M(new THREE.BoxGeometry(.74, .24, .92), bk, 0, .58, -1.18); M(new THREE.BoxGeometry(1.5, .03, 1.35), P({ color: '#060606', roughness: .8 }), 0, .47, -1.14); M(new THREE.BoxGeometry(1.36, .42, .03), P({ color: '#0a0a0a', roughness: .6 }), 0, .70, -.56);
  for (const s of [-1, 1]) {
    const b = M(new THREE.CapsuleGeometry(.105, .72, 8, 24), cu, s * .2, .755, -1.18, Math.PI / 2, 0, 0); b.scale.set(1, 1, .7);
    for (let i = 0; i < 9; i++) M(new THREE.TorusGeometry(.106, .0075, 8, 32), bk, s * .2, .755, -1.5 + i * .08).scale.y = .72;
    for (let i = 0; i < 6; i++) { const z = -1.49 + i * .125; M(new THREE.CylinderGeometry(.043, .03, .09, 24, 1, true), al, s * .052, .835, z, 0, 0, -s * .18).material.side = 2; const t = new THREE.CatmullRomCurve3([new V3(s * .29, .72, z), new V3(s * .4, .74, z), new V3(s * .44, .62, z - .02)]); M(new THREE.TubeGeometry(t, 14, .021, 10), st, 0, 0, 0); }
    M(new THREE.TorusGeometry(.085, .045, 16, 40), al, s * .33, .73, -1.72, 0, s * .5, 0); M(new THREE.CylinderGeometry(.045, .06, .1, 24), st, s * .33, .73, -1.74, Math.PI / 2, 0, 0); M(new THREE.TorusGeometry(.075, .04, 16, 40), al, s * .56, .74, -1.0, Math.PI / 2, 0, 0); M(new THREE.CylinderGeometry(.035, .05, .09, 24), st, s * .56, .77, -1.0); M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(s * .56, .78, -1.08), new V3(s * .52, .86, -1.3), new V3(s * .36, .86, -1.55), new V3(s * .33, .8, -1.68)]), 24, .026, 12), cu, 0, 0, 0);
    M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(s * .33, .8, -1.7), new V3(s * .26, .9, -1.6), new V3(s * .1, .9, -1.55), new V3(0, .87, -1.5)]), 24, .034, 14), al, 0, 0, 0);
  }
  this.motor.traverse(o => { o.frustumCulled = false; });
}
```

The wheels and the springs, called every frame with the distance the car covered:

```js
// `ds` metres travelled this frame, forwards positive
drive(ds, dt, steer = 0) {
  const v = ds / Math.max(dt, .001), acc = Math.max(-30, Math.min(30, (v - this.v) / Math.max(dt, .001))); this.v = damp(this.v, v, 22, dt);
  this.roll += ds / this.radius; this.pv += (-this.pitch * 210 - this.pv * 17 - acc * .10) * dt; this.pitch += this.pv * dt;            // springs: dives when braking, squats when leaving
  this.lean.rotation.x = -this.pitch; this.lean.position.y = -Math.abs(this.pitch) * .25; this.steer = damp(this.steer, steer, 8, dt);
  for (const { w, hub, front } of this.wheels) { w.rotation[this.axis] = this.roll * this.dir; if (front) hub.rotation.y = this.steer; hub.position.y = hub.userData.y ??= hub.position.y; }
}
```

**Light.** Bake one small environment map per place with `PMREMGenerator.fromScene` (a gradient sphere plus 3–5 glowing boxes): four rooms, tunnel, dusk, showroom. Give each car's materials the map of the place it is in. No shadow maps, no lights: contact shadows are computed in the floor shader. `glow(r, g, b)` is a `MeshBasicMaterial` whose colour may exceed 1:

```js
const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
export function makeEnvs(r) {
  const pm = new THREE.PMREMGenerator(r), bake = (sky, floor, lights) => {
    const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.ShaderMaterial({ side: 1, uniforms: { a: { value: new Color(...sky) }, b: { value: new Color(...floor) } }, vertexShader: 'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p; uniform vec3 a,b; void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.12,.35,normalize(p).y)),1.);}' })));
    for (const [x, y, z, w, h, d, c] of lights) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glow(...c)); m.position.set(x, y, z); s.add(m); }
    const t = pm.fromScene(s, .012).texture; return t;
  };
  return {
    rooms: [
      bake([.05, .07, .09], [.03, .03, .035], [[0, 7, -5, 22, .5, 1.6, [9, 13, 17]], [-7, 5, 7, 6, 1.4, .3, [9, 9.5, 10]], [6, 6, 6, 3, .5, 3, [10, 9, 8]], [9, 2.5, 3, .3, 4, 5, [3.4, 2, 1.1]], [-10, 2, -1, .3, 5, 3, [2, 3.4, 4.6]]]),
      bake([.72, .70, .66], [.40, .39, .37], [[-6, 7, 5, 7, .3, 6, [7, 6.8, 6.4]], [9, 4, 3, .3, 6, 6, [5, 4.6, 4]], [0, 9, -3, 14, .3, 3, [3.4, 3.4, 3.6]]]),
      bake([.16, .24, .25], [.09, .12, .12], [[0, 8, 3, 12, .3, 2.2, [9, 9.4, 9]], [-9, 3, 4, .3, 5, 4, [4.4, 5, 5]], [8, 5, 6, 3, 3, .3, [7, 6, 4.4]]]),
      bake([.62, .40, .32], [.34, .22, .18], [[-5, 8, 4, 9, .3, 4, [8, 6.8, 6]], [9, 3, 3, .3, 6, 5, [6, 4.6, 4]], [0, 6, -6, 16, 1.4, .3, [2.6, 1.6, 1.2]]]),
    ],
    tunnel: bake([.055, .058, .065], [.035, .036, .04], [[0, 6.4, 0, 1.2, .2, 22, [2.2, 2.3, 2.5]], [-6, 2.6, 0, .2, .5, 26, [2.4, 1.0, .3]], [6, 2.6, 0, .2, .5, 26, [2.4, 1.0, .3]], [-5, 4.4, 7, 2.4, 2.4, .2, [5, 5.2, 5.6]], [5, 4.6, -7, 2.4, 2, .2, [4, 4.2, 4.6]]]),
    dusk: bake([.10, .16, .42], [.02, .03, .07], [[0, 1.5, 26, 40, 2.6, .5, [2.6, 1.2, .7]], [-7, 4, 3, .3, 1.2, 1.6, [9, 9, 9.5]], [7, 4, 3, .3, 1.2, 1.6, [9, 9, 9.5]], [0, 5, 9, 5, .3, .3, [8, 8, 8.4]]]),
    show: bake([.16, .13, .11], [.30, .29, .28], [[-4, 8, 2, .35, .2, 16, [14, 14, 14]], [-2, 8.2, 2, .35, .2, 16, [14, 14, 14]], [2, 8.2, 2, .35, .2, 16, [14, 14, 14]], [4, 8, 2, .35, .2, 16, [14, 14, 14]], [0, 3, -9, 20, 3, .3, [2.6, 1.3, .6]], [0, 5, 10, 9, 2, .3, [4.6, 4.7, 5]]]),
  };
}
```

**The rings in the lacquer.** This is what makes the paint look alive: the tunnel's rings are solved analytically inside the paint shader, so they slide over the body for free. Add it with `onBeforeCompile` to paint, lower parts and glass (pass the world position as `vWp`), just before `#include <opaque_fragment>`:

```glsl
if (uRings > .001) {
  vec3 vd = normalize(vViewPosition), rv = inverseTransformDirection(reflect(-vd, normal), viewMatrix);
  vec2 o = vWp.xy - vec2(0., 1.5), dd = rv.xy; float a = dot(dd, dd) + 1e-4, b = dot(o, dd), cc = dot(o, o) - 21.; float t = (-b + sqrt(max(0., b * b - a * cc))) / a;
  float z = vWp.z + rv.z * t, w = .10 + min(.36, t * .010), f = abs(fract((z + uFlow) / uGap) - .5) * 2.;
  float ph = (z + uFlow) / uGap, den = fwidth(ph); float ring = mix(smoothstep(1. - w - .16, 1. - w * .5, f), .22, smoothstep(.07, .24, den)) * smoothstep(-.25, .15, vWp.y + rv.y * t) * step(z, uEnd) * exp(-abs(z - vWp.z) * .014);
  float fr = .05 + .95 * pow(1. - clamp(dot(vd, normal), 0., 1.), 4.);
  outgoingLight += uRings * ring * (vec3(fr * 2.0) + diffuseColor.rgb * .46);
}
```

`uGap` = 3.2 m between rings, `uFlow` = metres travelled, `uRings` = brightness (0 outside the tunnel), `uEnd` = z of the tunnel's exit.

## 4. The picture

One frame: (1) the scene seen from under the floor, into a half-float target at 55% size with mipmaps; (2) the scene into a half-float target with 4× MSAA; (3) a six-level blur pyramid for bloom; (4) one final pass.

**Floor reflection:** mirror the camera through `y = 0` (position, view direction and up vector), copy the projection matrix, replace its near plane with the floor plane (oblique clipping), hide the floor, render. The floor samples it with `textureLod`, blurrier for rougher ground.

```js
// the scene once more, seen from under the floor (the plane y = 0)
reflect(scene, cam, hide) {
  const v = this.vcam, d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); cam.getWorldDirection(d);
  v.position.set(cam.position.x, -cam.position.y, cam.position.z); v.up.set(up.x, -up.y, up.z); v.lookAt(v.position.x + d.x, v.position.y - d.y, v.position.z + d.z); v.updateMatrixWorld(true);
  v.projectionMatrix.copy(cam.projectionMatrix);
  this.mirror.uMirror.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  const c = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.004).applyMatrix4(v.matrixWorldInverse), e = v.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.normal.x) + e[8]) / e[0], (Math.sign(c.normal.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
  const k = new THREE.Vector4(c.normal.x, c.normal.y, c.normal.z, c.constant); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
  hide.visible = false; const r = this.r; r.setRenderTarget(this.t.mirror); r.clear(); r.render(scene, v); hide.visible = true;
}
```

**Final pass** (`speed` 0..1 stretches the edges of the picture, `scrim` darkens the left behind copy, `foot` the bottom on phones):

```glsl
varying vec2 vUv; uniform sampler2D tScene, tBloom; uniform float aspect, time, bloom, speed, fade, grain, scrim, foot; uniform vec2 shake;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 aces(vec3 x) { x *= .82; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec2 uv = vUv + shake, d = uv - vec2(.5, .46); vec3 c = texture2D(tScene, uv).rgb;
  if (speed > .01) {                                          // the edges of the picture stretch with speed, the car stays sharp
    float m = smoothstep(.10, .62, length(d * vec2(mix(1., aspect, .4), 1.))) * speed, j = h(gl_FragCoord.xy) * .9; vec3 a = c; float w = 1.;
    for (int i = 1; i < 13; i++) { a += min(texture2D(tScene, uv - d * m * .15 * (float(i) + j) / 13.).rgb, vec3(12.)); w += 1.; } c = a / w;
  }
  c += texture2D(tBloom, uv).rgb * bloom;
  vec2 v = (vUv - .5) * vec2(mix(1., aspect, .35), 1.); c *= 1. - .55 * smoothstep(.2, 1., dot(v, v) * 2.2);
  c *= 1. - scrim * .84 * smoothstep(.62, .04, vUv.x) * mix(1., .55, smoothstep(.0, .5, abs(vUv.y - .5))); c *= 1. - .74 * step(.001, scrim + foot) * smoothstep(.80, 1., vUv.y); c *= 1. - foot * .8 * smoothstep(.5, .05, vUv.y);
  c = pow(aces(c * fade), vec3(1. / 2.2)); c += (h(gl_FragCoord.xy * .713 + fract(time) * 61.7) - .5) * grain;
  gl_FragColor = vec4(c, 1.);
}
```

**One floor for every place**, a 900 m plane. `uStory` switches between rooms and drive; `uCar[i]` is (x, z, yaw, strength), `uSize[i]` half sizes of each car:

```glsl
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0., k = .5; for (int i = 0; i < 4; i++) { a += k * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; k *= .5; } return a; }
varying vec3 vW; uniform sampler2D tMirror; uniform mat4 uMirror; uniform float uTime, uStory, uEdge, uSide, uEnd, uHome, uFlow, uGap, uStrike, uBeam, uBrake, uTail, uLit; uniform vec3 uFa, uFb, uGa, uGb; uniform vec4 uCar[6]; uniform vec2 uSize[6];
// h21(), vn() and fbm() from above
vec3 mir(vec2 off, float l) { vec4 q = uMirror * vec4(vW.x + off.x, 0., vW.z + off.y, 1.); vec2 u = q.xy / q.w, e = exp2(l) * .5 / vec2(textureSize(tMirror, 0)); return min((textureLod(tMirror, u + e, l).rgb + textureLod(tMirror, u - e, l).rgb + textureLod(tMirror, u + vec2(e.x, -e.y), l).rgb + textureLod(tMirror, u - vec2(e.x, -e.y), l).rgb) * .25, vec3(9.)); }
float line(float x, float w) { float a = fwidth(x); return smoothstep(w + a, w - a, abs(x)) * min(1., w / max(a, 1e-4) + .35); }
void main() {
  vec2 p = vW.xz; float sh = 1.; vec3 V = normalize(cameraPosition - vW); float fr = pow(1. - clamp(V.y, 0., 1.), 4.); vec3 c, r; float k;
  for (int i = 0; i < 6; i++) { if (uCar[i].w <= 0.) continue; vec2 d = p - uCar[i].xy; float s = sin(uCar[i].z), o = cos(uCar[i].z); d = vec2(d.x * o - d.y * s, d.x * s + d.y * o); vec2 q = abs(d) - uSize[i] + .32; float b = length(max(q, 0.)) + min(max(q.x, q.y), 0.); sh *= 1. - uCar[i].w * (.93 * smoothstep(.34, -.30, b) + .28 * smoothstep(1.5, -.2, b)) ; }
  float dirt = fbm(p * .9), fine = vn(p * 9.);
  if (uStory < .5) {
    float side = step(0., (p.x - uEdge) * uSide), e = abs(p.x - uEdge); vec3 base = mix(uFa, uFb, side), g = mix(uGb, uGa, smoothstep(-.4, .4, (uEdge - p.x) * uSide));
    r = mir(vec2(0.), 1.2) * .45 + mir(vec2(0.), 3.2) * .55; k = .20 + .55 * fr + .06 * dirt; float near = smoothstep(13., 2., length((p - vec2(cameraPosition.x, 0.)) * vec2(.8, 1.)));
    c = base * (.72 + .34 * dirt + .05 * fine) * (.35 + .75 * near) * uLit; c = mix(c, r, k); c += g * (.9 * exp(-e * 26.) + .10 * exp(-e * 1.6)) * uLit;
  } else {
    float ax = abs(p.x), inT = step(p.y, uEnd), home = smoothstep(uHome - 26., uHome - 20., p.y) * step(ax, 26.), in2 = step(uHome, p.y) * step(ax, 23.) * step(p.y, uHome + 30.); float z = p.y + uFlow;
    // tunnel: wet asphalt
    vec3 t = vec3(.011, .0115, .013) * (.7 + .6 * dirt); vec3 rt = mir(vec2(0.), .6 + 1.4 * dirt) * .7 + mir(vec2(0.), 3.) * .3; vec3 tun = mix(t, rt, .34 + .5 * fr) + vec3(1.6, .46, .06) * uStrike * (line(ax - 4.35, .035) + .05 * exp(-abs(ax - 4.35) * 3.)) + vec3(.9) * uStrike * line(p.x, .018) * .5;
    // the road over the sea
    float wv = vn(vec2(p.x * .9, z * .35) + uTime * .5) + .5 * vn(vec2(p.x * 2.3, z * 1.1) - uTime * .7) - .75; vec3 sea = mix(vec3(.004, .012, .045), mir(vec2(wv * 1.4, wv * 2.6), 2.4), .30 + .62 * fr) + vec3(.01, .03, .12) * (.5 + wv) * .5;
    vec3 rd = mix(vec3(.010, .016, .036) * (.7 + .5 * dirt), mir(vec2(0.), 1.6 + dirt), .20 + .5 * fr) * (1. - .35 * line(fract(z / 6.) - .5, .004)); float road = smoothstep(5.9, 5.8, ax);
    vec3 ext = mix(sea, rd, max(road, home)); ext += vec3(2.6, 2.7, 3.) * (line(ax - 5.85, .05) + .07 * exp(-abs(ax - 5.85) * 2.)) * (1. - home); ext += vec3(2.4, .55, .06) * line(p.x, .03) * (1. - home);
    ext += vec3(1.7) * home * line(fract((p.x + 1.9) / 3.8) - .5, .012) * step(uHome - 11., p.y) * step(p.y, uHome - 4.) * step(ax, 15.2);
    // showroom: pale terrazzo
    vec3 ins = vec3(.27, .26, .25) * (.86 + .16 * dirt + .10 * step(.82, vn(p * 21.))); ins = mix(ins * .62, mir(vec2(0.), 1.3) * .6 + mir(vec2(0.), 3.4) * .4, .24 + .5 * fr);
    c = mix(ext, tun, inT); c = mix(c, ins, in2); c += vec3(1., .97, .92) * exp(-abs(p.y - uEnd) * .5) * .5 * step(uEnd, p.y) * step(ax, 6.);
  }
  c *= sh;
  // what the car throws on the ground: headlamps ahead, brake lamps behind
  vec2 f = p - vec2(uCar[0].x, uCar[0].y + 2.2); float cone = exp(-pow(abs(f.x) / (.7 + max(f.y, 0.) * .26), 2.)) * smoothstep(0., 1.6, f.y) * exp(-f.y * .085); c += vec3(1., 1.04, 1.12) * cone * uBeam;
  vec2 b = p - vec2(uCar[0].x, uCar[0].y - 2.7); c += vec3(1.5, .035, .02) * uBrake * exp(-dot(b * vec2(.75, .55), b * vec2(.75, .55)));
  gl_FragColor = vec4(max(c, 0.), 1.);
}
```

## 5. The slider

- Camera: 26° field of view, at (x, 1.5, 11) looking at (x, 1.02, 0), with a slight pointer parallax. On narrow windows multiply the distance by `(1.3 / A)^.82`.
- Rooms sit side by side along X and are **only as wide as the window needs**: `2·tan(13°)·(distance + 4.4)·A + 1.3`. That way one car is still leaving when the next arrives. The next room is always on the **left**; use a running slot number so it loops forever. Between two rooms a thin strip of light glows on wall and floor.
- A car's path, `s` metres from its mark: `x = .9s`, `z = .47s` for s ≥ 0 and `.47s·e^(.35s)` for s < 0. Its heading follows the path, so it steers in.
- A change lasts 1.95 s. Leaving: `s = 15·(t/1.5)^2.5`. Arriving: `s = −10.5·(1 − (t − .02)/1.75)^3.1`. Camera: cubic ease in-out over 1.45 s. "Previous" plays it in reverse gear, wheels included.
- Three thin bars in the car's colour trail behind it and vanish one after the other as it stops.
- Letters: `ShapePath` → `ExtrudeGeometry` (depth .16, bevel .018), in the car's colour, 2.35 m behind it, bottom at y = 1.42. They rise from under the floor with a stagger of .05 and a small overshoot, and sink the same way.
- Bottom left: name and tagline. Bottom right: four specs. Centre: the gear gate (an H, four numbers, a knob that **follows the lines** from gear to gear). Arrows at the sides, arrow keys, swipe. It shifts by itself after 5 s until the visitor touches it. Text turns dark in the light rooms.

The walls:

```glsl
varying vec2 vUv; varying vec3 vW; uniform float uKind, uLit, uTime; uniform vec2 uWH; // h21(), vn() and fbm() from above
void main() {
  vec2 p = (vUv - vec2(.5, 0.)) * uWH; vec3 c; float n = fbm(p * .55), f = fbm(p * 2.6 + 9.), y = p.y;
  if (uKind < .5) {                                              // charred timber under a cold cove light
    float b = p.x * 3.4, i = floor(b), g = fract(b), grain = fbm(vec2(p.x * 9., y * .5) + h21(vec2(i, 2.)) * 40.); c = vec3(.020, .018, .017) * (.4 + 1.8 * grain) * (.6 + .8 * h21(vec2(i, 7.))) * smoothstep(0., .06, g) * smoothstep(1., .94, g);
    float cove = exp(-max(0., 6.0 - y) * .62); c += c * vec3(16., 26., 34.) * min(cove, .62) * mix(1.6, .5, smoothstep(5.4, 7., y)) + vec3(2.6, 4.2, 5.6) * smoothstep(.10, .0, abs(y - 5.9)) * 1.4 + vec3(.05, .09, .12) * cove; c += vec3(.30, .09, .02) * exp(-y * 1.1) * .10;
  } else if (uKind < 1.5) {                                      // white plaster, afternoon window
    c = vec3(.80, .775, .73) * (.80 + .16 * n + .10 * f); vec2 q = vec2(p.x + y * .62, y); float w = smoothstep(-5.2, -4.7, q.x) * smoothstep(3.6, 3.1, q.x), bar = smoothstep(.10, .22, abs(fract(q.x / 2.15 + .1) - .5) * 2.15 - .0) , row = smoothstep(.06, .16, abs(q.y - 3.6)); float leaf = smoothstep(.42, .62, fbm(q * 1.3 + vec2(uTime * .05, sin(uTime * .3) * .1)));
    c *= .74; c += vec3(.62, .55, .44) * w * bar * row * mix(.35, 1., leaf) * smoothstep(.2, 2.2, y);
  } else if (uKind < 2.5) {                                      // petrol concrete
    c = vec3(.040, .135, .140) * (.55 + .7 * n + .35 * f); vec2 t = vec2(fract(p.x / 2.8) - .5, fract((y - .4) / 1.9) - .5) * vec2(2.8, 1.9); c *= 1. - .5 * max(smoothstep(.02, .0, abs(abs(t.x) - 1.4)), smoothstep(.02, .0, abs(abs(t.y) - .95))); c *= 1. - .6 * smoothstep(.05, .03, length(abs(t) - vec2(1.05, .62)));
    c *= .55 + 1.7 * exp(-pow((p.x + 1.5) * .20, 2.)) * smoothstep(-1., 5., y);
  } else {                                                       // coral lime wash, low sun
    c = vec3(.86, .375, .235) * (.66 + .42 * n + .12 * f); float s = smoothstep(.0, 1.2, p.x * .55 + y - 1.4) * smoothstep(8.4, 7., p.x * .55 + y); c *= .55 + .75 * s;
  }
  c *= .82 + .18 * smoothstep(0., .9, y);
  gl_FragColor = vec4(c * uLit, 1.);
}
```

## 6. The drive

The page is 1750vh tall over a fixed canvas. Scroll gives `p` from 0 to 15, damped at rate 6.5. Between .24 and .41 the picture fades to black, at .42 the rooms are swapped for the tunnel, and by 1 the rings have struck one after the other from near to far.

**The car never moves: the world drives past it.** `B` is how far away the house is: 340 m until p = 9, 160 at 10.2, 15 at 12.1. The tunnel ends at `B − 190`. On top of the scroll, a speed `v = 62·ss(8.7, 9.25, p)·(1 − ss(11, 12, p))` m/s keeps adding to `uFlow`, so **the car keeps driving even when nobody scrolls**. Rings, lamps, wheels and gauge all read the same distance.

Cameras round the car as (angle from the nose, radius, height, target, fov), blended with `ss(.16, .84, fraction)` so each one holds for a moment. Shift the lens (`projectionMatrix.elements[8] -= .34 to .46`) to put the car on the right without changing the perspective:

| p | Camera | Copy |
|---|---|---|
| 1 | 33°, 7.2, 1.15, (0,.55,0), 36° | **Built for corners.** 1 of 40 worldwide, then 1,180 km, then €2,400,000: rare first, price last |
| 2 | 2°, 7.6, .92, (0,.58,.4), 30° | **A calm face, a bad temper.** |
| 3 | 24°, 3.5, 1.0, (.6,.66,1.9), 30° | **One blade of light.** The lamps wake here |
| 4 | 62°, 6.0, 2.5, (.1,.62,0), 32° | **Copper that glows.** |
| 5 | 76°, 3.1, .6, (1,.42,1.42), 30° | **16 kg off the wheels.** 265/30 R20, 345/25 R21 |
| 6 | 112°, 1.9, 3.75, (0,.62,−1.16), 31° | **Twelve cylinders. Four turbos.** `rear.rotation.x` goes to −1.5 |
| 7 | 180°, 7.4, 1.25, (0,.62,−.4), 30° | **One line, end to end.** |
| 8 | 163°, 3.0, .74, (0,.5,−1.9), 30° | **3D-printed titanium.** Hold "Rev it": flames, glowing tips, shake, needle |
| 9 | 180°, 9.2, 1.9, (0,.9,2), 36° | **It owns the road.** fov opens by 9° |
| 10 | 180°, 11, 2.7, (0,1.3,4), 38° | the sea |
| 11 | 27 m straight above, up = +Z | |
| 12 | 66 m above the roof | **Home.** |
| 13 | (0,2.2,−10.5) looking at the gate | |
| 14 | just inside the gate | **Pick a car.** |

Keep the camera inside |x| ≤ 4 and y ≤ 4.4 while in the tunnel, or a ring will cut the view.

- **Tunnel:** 64 instanced octagonal rings (radius 4.92/4.66, centre at y = 1.5) `vec3(2., 2.1, 2.3)` with a darker rib behind each, an eight-sided wall that glows next to the rings, an orange light rail on each side. Everything past `uEnd` is discarded, and daylight shows at the end.
- **Road:** a dusk sky dome (orange horizon, violet, deep blue), dark blue water that breaks the reflection, white edge lines, an orange centre line, pairs of leaning lamps every 11 m. Headlamps draw a cone on the ground, brake lamps a red glow. The sky sphere (radius 420, back side, no depth write) follows the camera, whose position is `o`:

```glsl
varying vec3 vW; uniform vec3 o; /* noise from section 4 */ void main() { vec3 d = normalize(vW - o); float y = max(d.y, 0.); vec3 c = mix(vec3(1.25, .50, .24), vec3(.46, .24, .44), smoothstep(0., .10, y)); c = mix(c, vec3(.055, .11, .40), smoothstep(.06, .36, y)); c = mix(c, vec3(.010, .022, .10), smoothstep(.3, 1., y)); c += vec3(.9, .35, .16) * exp(-y * 16.) * pow(max(0., d.z), 3.); float cl = smoothstep(.52, .8, fbm(d.xz / (y + .12) * .8)); c = mix(c, c * 1.35 + vec3(.10, .035, .03), cl * .5 * smoothstep(.02, .2, y)); gl_FragColor = vec4(c, 1.); }
```

- **Moving the world:** `RINGS` holds the four uniforms of section 3, `fu.uHome` is `B`, `D` is a spare `Object3D`. `ring` and `rib` are instanced `N = 64` times, `lamp` is 192 instances of a .09 × 1.5 × .09 box that glows, `mouth` is the octagon of daylight at the exit, `home` the group with the house and the showroom:

```js
// place everything along the road. `E`: end of the tunnel, `B`: the front of the house, both in metres ahead of the car
story(E, B, flow) {
  const gap = RINGS.uGap.value; RINGS.uEnd.value = E; RINGS.uFlow.value = flow; this.fu.uHome.value = B; this.home.position.z = B; const o = ((flow % gap) + gap) % gap;
  this.gTunnel.visible = E > -24; if (this.gTunnel.visible) { for (let i = 0; i < this.N; i++) { D.position.set(0, 1.5, (i - 26) * gap - o); D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.updateMatrix(); this.ring.setMatrixAt(i, D.matrix); D.position.z += .13; D.updateMatrix(); this.rib.setMatrixAt(i, D.matrix); } this.ring.instanceMatrix.needsUpdate = this.rib.instanceMatrix.needsUpdate = true; this.mouth.position.z = Math.min(E, 118); }
  this.gOut.visible = E < 100; if (this.gOut.visible) { const G = 11, q = ((flow % G) + G) % G; let k = 0; for (let i = 0; i < 48; i++) for (const s of [-1, 1]) for (const j of [0, 1]) { D.position.set(s * (8.2 + j * .75), 1.5 + j * .0, (i - 6) * G - q); D.rotation.set(0, 0, s * (j ? .55 : -.0)); D.scale.set(1, j ? .7 : 1.1, 1); D.updateMatrix(); this.lamp.setMatrixAt(k++, D.matrix); } this.lamp.instanceMatrix.needsUpdate = true; }
}
```

- **House:** a 46 × 30 m roof slab with a blue light edge, a faint grid, the H and HOVIK in white light, a dial with a moving needle. In front, the gate: an H made of light bars, posts at x = ±1.95…2.85, crossbar at 3 m so the camera passes under it.
- **Gauge:** bottom right, −120° to +120°, 0 to 403 km/h, driven by the real speed.

## 7. The showroom

A curved bronze ribbed wall, a dark ceiling with twelve light lines fanning out in a V, terrazzo floor, four black turntables edged with an orange line of light: Vesper in front at (0, 11.5), Meridian and Holt at (∓5.9, 15), Solene on a plinth behind at (0, 19.6). They turn slowly. The camera drifts with the pointer. Labels are real `<button>`s placed by projecting a point above each car, on a thin line. A click glides the camera (damp 3.4) and opens the sheet on the left: Year, Mileage, Power, 0–100, Top speed, Engine, Gearbox, Colour. Small print: "Price, year and mileage are examples." Escape closes it.

## 8. Look

- Type: Mona Sans only. Headlines weight 720, `font-stretch: 125%`, `clamp(34px, 4.1vw, 68px)`, line height 1.02. Text 15px. Accent `#ff6a24`, night `#08090b`.
- No cards, no boxes, no panels: type sits straight on the picture. Copy rises 34px with a small stagger.
- Header: an H mark and "Hovik", the line "Original concept cars. Hovik is not a real brand.", a "Sound off" toggle.
- Loader: the H draws itself with a percentage.

## 9. Sound (off by default, WebAudio only)

Four detuned oscillators through a soft clipper and a low-pass filter whose pitch and brightness follow the engine speed, wind noise that follows the car, a click for each gear.

## 10. Speed, phones, access

- **Draw every place once behind the loader** (all four rooms, engine, run, sea, roof, showroom), so no shader compiles during the visit.
- Pixel ratio `min(devicePixelRatio, 1.6)`, 1.25 above 2.2 million CSS pixels. If the 60th percentile of 45 frames is above 21 ms, multiply the resolution by .84, down to half.
- Phones: specs under the header, copy at the bottom over a gradient, gauge top right, turntables closer together with the camera higher.
- `prefers-reduced-motion`: no autoplay, instant changes, no shake, no speed stretch.
- The canvas is decorative; copy, gears, labels and sheet are real HTML with keyboard focus.

## 11. Check before you finish

- [ ] Halfway through a change, one car is leaving and the next is arriving; wheels match the ground, no sliding.
- [ ] The nose dips when a car stops.
- [ ] Rings slide over the paint during the run, and the car keeps driving when the scroll stops.
- [ ] Scrolling back up plays everything in reverse, down to the slider.
- [ ] Text stays readable over the light rings.
- [ ] The engine is visible under the open lid.
- [ ] A steady 60 fps on a laptop, no console errors, no horizontal scroll at 360px.
