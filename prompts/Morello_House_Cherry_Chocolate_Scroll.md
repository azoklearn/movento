# Morello House — Cherry Chocolate Scroll Story: exact recreation brief

Build a five-section scroll story for a fictional chocolatier, "Morello House — Chocolate & Kirsch". One milk-chocolate bar stays pinned in the left half of the screen while the page scrolls past it, and a single 12-second video clip (keyed live from a green screen in WebGL) tells its whole story:
1. The solid bar breaks open into a hollow shell (load intro).
2. Kirsch cherries and dark syrup pour in.
3. Chocolate curls fall on top.
4. A chocolate lid drops on and seals it.
5. The bar lands on a dark stone plate and snaps in half, showing the cherries inside.

Sections 1→2→3 are ordinary smooth page scrolling: the sections slide up under a solid nav bar while the bar stays put. Sections 3→4 and 4→5 are timed steps: one wheel, swipe or key gesture plays one full transition.

Rebuild it exactly as described below. Every value is taken from the final source.

The page is one HTML file: plain DOM and CSS for the interface, one full-screen WebGL2 canvas for the bar, and two libraries:
- **Lenis 1.1.13** for smooth page scrolling;
- **mp4box 0.5.2**, loaded inside a Web Worker, to demux the clip for WebCodecs.

No other libraries.

---

## 1. Assets

### 1.1 The story clip (one video)

- **URL:** https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261210_171916_9f530c06-4809-4ecf-9052-1e9b716f0c8e.mp4
- **Format:** H.264 MP4, **vertical 3:4**, 1248×1664, 25 fps, 306 frames (12.24 s), no audio. It has only one keyframe.
- **Content:** a single milk-chocolate bar, high three-quarter view, long axis turned about 20° clockwise, centred in the frame with lots of empty green above and below it, on flat chroma green (#00B140-ish). Everything stays inside the frame except what enters from the top edge (stream, curls, lid) and the plate rising from the bottom edge.
- **Timeline** (clip seconds):

  | Clip time | What happens |
  |---|---|
  | 0 – 2.0 | The top of the solid 8-square bar melts open from the centre, leaving a clean hollow shell (empty by 1.5 s, held still until 2.1 s). |
  | 2.04 – 4.4 | A stream of dark syrup with glossy morello cherries enters at the frame top (2.12 s) and pours in; the shell fills with ten cherries. |
  | 4.4 – 5.9 | Dark-chocolate curls and shavings rain down and cover the cherries. |
  | 5.9 – 7.6 | A chocolate lid (the bar's top, 8 squares) drops from above and seals the shell. The result looks like the original solid bar. |
  | 7.6 – 9.85 | A round dark slate plate rises from the bottom edge and the bar lands flat on it; the plate ends fully inside the frame. |
  | 9.85 – 11.8 | The bar snaps in two, showing cherries and syrup inside, and crumbs scatter on the plate. |

### 1.2 The load still (shown until the clip is decoded)

A still of the solid bar on green, served as WebP. It's 810×1085 (not exactly 3:4) and slightly warmer than the clip's first frame; draw it stretched into the clip's 3:4 frame:

https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261210_171720_a6fb38d4-4bf8-4a45-b2ae-01b97577a138.png&w=810&q=85

Load it with `crossOrigin = "anonymous"` (it's uploaded to WebGL). It goes through the same keyer as the clip.

### 1.3 Fonts

- **Prata 400** (Google Fonts): logo and all headlines.
- **Inter** variable, weights 400–600 (Google Fonts): everything else.

Self-host both as woff2 (the standalone embeds them as base64 data URLs) with `font-display: swap`.

### 1.4 Libraries

- **Lenis:** `https://unpkg.com/lenis@1.1.13/dist/lenis.min.js` (UMD, global `Lenis`).
- **mp4box:** inside the worker, `importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js')`.

---

## 2. Colour tokens and type scale

| Token | Hex | Use |
|---|---|---|
| ink | #2A0F0D | Dark text, dark chat bubble |
| cream | #F2E8DA | Section 1 base, nav on sections 1–2 |
| cream2 | #F8F1E7 | Section 3 base, nav once section 3 is under it |
| red | #8E2A2C | Section 2 base, filled button |
| dark | #1A0807 | Sections 4–5 base, dark nav |
| light | #F6EADB | Light text on red and dark |
| button text on red | #F8EDE3 | Text and light chat bubble |

**Scale unit:** `--u = min(innerWidth/1440, innerHeight/900)` px. It's recomputed on resize. Every desktop size below is `N × --u`.

**Section backgrounds** are full-screen radial gradients:

| Section | Gradient |
|---|---|
| bg1 | `radial-gradient(70% 70% at 42% 48%, #F7EFE4 0%, #F2E8DA 55%, #EADCC8 100%)` |
| bg2 | `radial-gradient(70% 70% at 42% 52%, #9A3234 0%, #8E2A2C 55%, #7A2224 100%)` |
| bg3 | `radial-gradient(70% 70% at 42% 48%, #FBF6EE 0%, #F8F1E7 55%, #EFE3D2 100%)` |
| bg4 | `radial-gradient(75% 75% at 40% 55%, #2A120D 0%, #1A0807 60%, #120504 100%)` |

`html, body` use background cream, colour ink, Inter, antialiased. The scrollbar is hidden (`scrollbar-width: none` and `::-webkit-scrollbar { display: none }`).

---

## 3. Layer stack (all `position: fixed`, full screen)

From back to front:

| z-index | Layer | Contents |
|---|---|---|
| — | `#spacer` | In flow, 1 px wide, height `MAXA + H` (see §6). It only creates scroll length for Lenis. |
| 0 | `#bgs` | Four background panels `.bg1–.bg4`. |
| 1 | `#shadow` | One soft elliptical floor shadow. |
| 2 | `canvas#gl` | WebGL2, `pointer-events: none`, sized to `W × DPR` by `H × DPR` with DPR capped at 2. |
| 3 | `#texts` | Four text panels `#t1–#t4`. `pointer-events: none`, except on their links and buttons. |
| 5 | `nav` | Solid bar. |

Each background panel and text panel is `position: absolute; left: 0; top: 0; width: 100%; height: 100vh`, and is moved only with `translate3d(0, y, 0)` (`will-change: transform`). A panel is set `visibility: hidden` when it's off-screen.

---

## 4. Nav (pinned, solid background)

**Bar:** height 74u, background #F2E8DA. Colour and background switch instantly (no transition) as in §8.

- **Left links:** Shop · Cellar · Inside · Story. Inter 18u, line-height 1.4, gap 35u, left 46u, top 24u.
- **Right links:** Home · Gifts · Visit. Same style, right 150u.
- **Icons:** search (circle r 6.5 at 10.5/10.5 plus a line from 15.2/15.2 to 21/21) and bag (path `M5 8h14l-1 13H6z` plus handle `M9 8V6a3 3 0 016 0v2`). 24u each, stroke currentColor 1.6, no fill. Right 44u, top 22u, gap 26u.
- **Centred logo:** top 13u.
  - "MORELLO HOUSE": Prata 34u, line-height 1, letter-spacing −.005em.
  - Under it, "CHOCOLATE & KIRSCH": Inter 500, 9.5u, letter-spacing .34em, margin-top 7u.
- **Two hairline rules:** top 72u, 1 px, currentColor at opacity .28. The left rule sits at left 43u, width 535u; the right rule at right 43u, width 538u. They leave a gap under the logo.
- **Hrefs:** the nav links go to `/`, and every in-page `#` link has its default prevented.

---

## 5. Section copy (text panels)

All five sections share one layout. The h1 is uppercase in the source text below.

- **h1:** absolute, `left: 64.9vw`, `top: --hy` px. Prata 400 72u, line-height 1.11, letter-spacing −.008em, uppercase, nowrap.
- **.copy:** absolute, left 43u, `bottom: --cb` px.
  - The paragraph is Inter 18.5u, line-height 1.62, max-width 380u.
  - The pill button below it has margin-top 30u, height 54u, padding 0 38u, radius 999px, 1.5 px currentColor border. Its text is Inter 600 15u, letter-spacing .15em, uppercase.
  - Hover: background currentColor, with the text in the section's `--hov` colour, over .25 s.
  - Filled variant (section 3): background #8E2A2C, text #F8EDE3. It hovers to #7A2224.
- **.dash:** centred at `bottom: --db`. Five 33u × 2 px bars, gap 16u, currentColor at opacity .25. The current one is at 1.
- **.chev:** "next" chevron (path `M2 2l12 15L2 32`, 16u × 34u, stroke 1.6). Button 32u × 48u at right 36u, `top: --cy`. Clicking it calls `nextSection()` (§7.4).
- **.chat:** 53u circle at right 34u, `bottom: --chb`. It holds a speech bubble icon, 24u (path `M12 3.5c-5 0-9 3.3-9 7.5 0 2.3 1.2 4.3 3.1 5.7L5.4 20.5l4.3-2.3c.7.2 1.5.3 2.3.3 5 0 9-3.4 9-7.5S17 3.5 12 3.5z`). Section 1 adds three dots (r 1.2 at x 8/12/16, y 11) in #2A0F0D.
  - Variants: dark #2A0F0D on #F2E8DA; light #F8EDE3 on #2A0F0D; red #8E2A2C on #F8EDE3.

**Desktop positions** for sections 1, 3 and 4/5 (H = innerHeight):

| Variable | Value |
|---|---|
| `--hy` | `round(H × .165)` |
| `--cb` | `round(53u + H × .02)` |
| `--db` | `round(42u)` |
| `--chb` | `round(26u + H × .02)` |
| `--cy` | `round(H × .165 + 160u − 24u)` |

Section 2 is shorter (height H2, §6), so its values come from H2:

| Variable | Value |
|---|---|
| `--hy` | `round(H2 × .2 + NAVH × .2)` |
| `--cb` | `round(H2 × .085)` |
| `--cy` | `round(H2 × .2 + NAVH × .2 + 136u)` |
| `--db` | `round(H2 × .045)` |
| `--chb` | `round(H2 × .045)` |

**Content:**

| # | Text colour | h1 | Paragraph (line breaks as shown) | Button | Chat | Dash on | `--hov` |
|---|---|---|---|---|---|---|---|
| 1 | ink | BREAK / THE / ORDINARY | A hollow chocolate shell, / crafted to be broken. / Pure chocolate. Endless possibility. | SHOP NOW (outline) | dark, with dots | 1 | #F2E8DA |
| 2 | light | RED AT / HEART | The same hollow shell, filled / with our signature kirsch cherry. / Bold flavour. Real ingredients. | READ MORE (outline) | light | 2 | #8E2A2C |
| 3 | ink | CURLS / WITHIN | Every cherry tucked under / curls of dark chocolate. / Texture meets temptation. | READ MORE (filled red) | red | 3 | #F8F1E7 |
| 4 | light | SEALED IN / CHOCOLATE | A lid of pure chocolate / closes over every layer. / Nothing escapes until you break it. | READ MORE (outline) | light | 4 | #1A0807 |
| 5 | light | MADE TO / CRACK, then cross-fades to CHERRY / INSIDE | Real cherry and kirsch, / wrapped in pure chocolate. / A little indulgence goes a long way. | READ MORE (outline) | light | 5 | — |

**How sections 4 and 5 are built:** they share one panel `#t4` holding two absolute full-size groups.
- `#g4` holds section 4's h1, copy and dashes.
- `#g5` holds two stacked h1s (`#h5a` "Made to crack" and `#h5b` "Cherry inside"), the copy and the dashes.

The chevron and chat button sit outside both groups.

---

## 6. Scroll geometry

| Name | Desktop | Phones |
|---|---|---|
| NAVH | `round(74u)` | 64 |
| H2 (section 2's height) | `round(H × .65)` | `H` |
| MAXA (scroll where section 3's top reaches the screen top) | `H + H2` | `H + H2` |

`#spacer` height is `MAXA + H`. Section 2's text panel and background panel are both H2 tall.

**Lenis:**

```js
new Lenis({
  duration: 1.25,
  easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
  wheelMultiplier: 1,
  autoRaf: false,
})
```

- Call `lenis.raf(now)` yourself at the top of the page's own rAF loop. Version 1.1.13 ignores autoRaf.
- Call `lenis.stop()` at start-up, and `lenis.start()` when the intro finishes.
- Add the Lenis CSS: `html.lenis, html.lenis body { height: auto }`, `.lenis.lenis-smooth { scroll-behavior: auto !important }`, `.lenis.lenis-stopped { overflow: hidden }`.

**Panel positions every frame** (`sc` = `lenis.scroll`):

- `top2 = H − sc`
- `top3 = H + H2 − sc`
- `c = easeInOutCubic(seg(P3, 0, .38))`. This is the dark section's descent (§7.2).

| Panels | translateY | Visible when |
|---|---|---|
| bg1, t1 | `−sc` | `sc < H` |
| bg2, t2 | `top2` | `top2 < H` and `top2 > −H2` |
| bg3, t3 | `top3 + c × H` | `top3 < H` and `c < 1` |
| bg4, t4 | `−H + c × H` | `c > 0` |

**Helpers:**
- `seg(t, a, b) = clamp((t − a) / (b − a), 0, 1)`
- `lerp`
- `ss(t) = t²(3 − 2t)`
- `eo3 = 1 − (1 − t)³`
- `eio` = easeInOutCubic (`4t³` below .5, otherwise `1 − (−2t + 2)³ / 2`)

---

## 7. The story

### 7.1 Phase A: free scrolling through sections 1 to 3 (`state = 3`)

The page scrolls normally with Lenis. The bar never moves; only the clip time changes. Two time-based beats start from the scroll position and run in sequence:

| Beat | Runs | Duration | Starts when |
|---|---|---|---|
| Q1, pour | clip 2.04 → 4.4 | 1.9 s | `top2 < H × .5` (section 2 is half-way up) |
| Q2, curls | clip 4.4 → 5.9 | 1.0 s | `top3 < H × .45`, and only once Q1 = 1 |

Per frame, with dt in seconds (capped at .1):

```
want1 = top2 < .5H;  want2 = top3 < .45H
if (want1 && Q1 < 1 && Q2 <= 0)   Q1 += dt / 1.9
if (!want1 && Q2 <= 0 && Q1 > 0)  Q1 -= dt / (1.9 × .6)
if (want2 && Q1 >= 1 && Q2 < 1)   Q2 += dt / 1.0
if (!want2 && Q2 > 0 && P3 <= 0)  Q2 -= dt / (1.0 × .6)
```

Clamp both to 0..1. Scrolling back up plays a beat backwards at 1/0.6 speed. Curls reverse before the pour.

### 7.2 Phase B: timed steps (states 4 and 5)

| Transition | Progress | Duration |
|---|---|---|
| 3 → 4 | P3 | 1.75 s |
| 4 → 5 | P4 | 3.2 s |

A step runs P linearly from its current value to 1 (forward) or 0 (back). The duration is `DUR × |target − current|`, and backward steps play at 0.7 × that duration. With reduced motion, every step lasts 0.5 s.

- Entering state 4 or 5 calls `lenis.stop()`.
- When a backward step lands back in state 3, it calls `lenis.start()`.

**P3, from sealed section 3 into section 4:**
- **p 0 → .38:** the dark section drops from the top: `bg4` and `t4` at `translateY(−H + c × H)` with `c = eio(seg(p, 0, .38))`. It pushes section 3 down with it (section 3 is at `top3 + c × H`).
- **p .38 → 1:** the lid drops and seals (clip 5.9 → 7.6).
- The bar's colour is dimmed by `uDark = c` (§9.2).

**P4, from section 4 to section 5:**
- **Old copy (`#g4`):** with `xo = seg(p, 0, .15)`, opacity is `1 − ss(xo)` and the transform is `translateY(−xo² × H × .3)` (ease-in, moving up 0.3 of the screen).
- **New copy (`#g5`):** with `xi = seg(p, .09, .2)`, opacity is `ss(xi)` and the transform is `translateY((1 − eo3(xi)) × H × .06)` (rising 6%). It's `visibility: hidden` while `xi = 0`.
- **p .2 → .6:** the plate rises and the bar lands (clip 7.6 → 9.85). Over p .2 → .58, the bar's placement eases (eio) from the bar frame to the plate frame (§9.3).
- **p .63 → .9:** the bar cracks (clip 9.85 → 11.8).
- **p .92 → 1:** with `y = ss(seg(p, .92, 1))`, `#h5a` opacity is `1 − y` and `#h5b` opacity is `y`. "Made to crack" cross-fades to "Cherry inside".

### 7.3 Clip time from the state

```
if P4 > 0:  p < .62 ? lerp(7.6, 9.85, seg(p, .2, .6)) : lerp(9.85, 11.8, seg(p, .63, .9))
elif P3 > 0: lerp(5.9, 7.6, seg(P3, .38, 1))
elif Q2 > 0: lerp(4.4, 5.9, Q2)
elif Q1 > 0: lerp(2.04, 4.4, Q1)
else:        introCT
```

### 7.4 Input

**Wheel** (`{ passive: false }`): call `preventDefault` while `state > 3` or the intro is still running. The step detector is the impulse plus sustained rule:

```
d = |dY| >= |dX| ? dY : dX
(deltaMode 1 → × 33; deltaMode 2 → × innerHeight)
gap = now − lastEvt;  lastEvt = now
if |d| < 1 → ignore
if gap > 180 ms → clear history, armed = true
prev = last 4 magnitudes;  avg = their mean
push |d| (keep 8)
if |d| < previous × .97 → armed = true
impulse = armed && (no history || |d| > avg × 1.35 + 2);  if impulse → armed = false
sustained = history ≥ 2 && |d| ≥ avg × .98 && |d| ≥ 8 && now − lastStep ≥ 1100 ms
state 3: only (d > 0 && impulse && atBottom) → step(+1)
state 4/5: impulse || sustained → step(sign d)
```

Never re-arm on a quiet gap alone (no "stuck until the mouse moves" bug).

**`step(dir)`:**
- In state 3 a backward step is ignored, because the page scroll handles it.
- `wait = max(lastStep + 1100 − now, time left in the running animation)`.
- If `wait > 0` (or state 3 can't step yet), queue it one deep: `pending = dir`, with a timer of `max(wait, 120)` ms that calls `step(pending)` again. Requests are never dropped.
- In state 3 it only queues once the page is at the bottom.
- **State 3 can step forward only when all of these hold:** the intro is done, Q2 ≥ 1, and the page has been at the bottom for more than 250 ms.
  - "At the bottom" means `!anim && sc ≥ MAXA − 2 && |lenis.velocity| < .5`.
  - `atBottomSince` records when that first became true.

**Touch:** a vertical swipe of more than 40 px (and more vertical than horizontal) steps up or down, but only in states 4 and 5, or forward from the bottom of section 3. In states 4 and 5, `touchmove` calls `preventDefault`.

**Keys:**
- ArrowDown, PageDown and Space step forward.
- ArrowUp and PageUp step back.
- Same conditions as touch.

**Chevron, `nextSection()`:**
- In state 4 or 5: `step(+1)`.
- If `sc < H − NAVH − 4`: Lenis `scrollTo(H − round(.28H))` (phones: `H`) with duration 1.3.
- Otherwise, if `sc < MAXA − 4`: `scrollTo(MAXA)` with duration 1.1.
- Otherwise: `step(+1)`.

### 7.5 Load intro

1. Show the still (§1.2) and start decoding the clip.
2. Text reveal: on `document.fonts.ready`, every `.reveal` in section 1 (h1, copy, chevron, dashes, chat) plays `opacity 0 → 1` and `translateY(14px) → 0`. Duration 1000 ms, `cubic-bezier(.2,.7,.2,1)`, delays `120 + i × 70` ms, fill forwards. A 2.5 s failsafe forces opacity 1.
3. Once 56 decoded frames exist, start the intro clock.
4. Hold for 0.35 s, then play for 1.75 s:
   ```
   introCT = lerp(0, 2.04, eio(s) × .25 + s × .75),  s = seg(introT, .35, 2.10)
   ```
   This is the bar breaking open into the empty shell.
5. Mark the intro done, set clip time 2.04 and call `lenis.start()`.
6. A 12 s timer guarantees the intro starts. If the clip never became ready, it unlocks scrolling with the still.
7. With reduced motion, jump straight to 2.04.

---

## 8. Nav colour (instant switch)

```
navDark = c × H > NAVH × .5         (the dark section has reached the bar)
background = navDark ? #1A0807 : (top3 < NAVH ? #F8F1E7 : #F2E8DA)
color      = navDark ? #F6EADB : #2A0F0D
```

---

## 9. The bar: WebGL2 keyed video

### 9.1 Decoding: Web Worker plus WebCodecs

Create the worker from a Blob URL. It does the following:
1. `fetch(CLIP_URL, { mode: 'cors' })` the whole file.
2. Demux with mp4box: `onReady` → `setExtractionOptions(track.id, null, { nbSamples: 100000 })` → `start`, collecting `onSamples`.
3. Get the avcC box from `trak.mdia.minf.stbl.stsd.entries[0]` and write it into a big-endian DataStream. The bytes after the first 8 are the decoder `description`.
4. Create a `VideoDecoder` with `{ codec: track.codec, codedWidth, codedHeight, description }`.
5. Decode every sample as an `EncodedVideoChunk`:
   - type `key` or `delta` from `is_sync`;
   - timestamp `cts × 1e6 / timescale`;
   - duration `duration × 1e6 / timescale`.
6. For each output frame, the frame index is `i = round(timestamp / 1e6 × 25)`. Draw it into an 810×1080 `OffscreenCanvas`, call `convertToBlob({ type: 'image/jpeg', quality: .9 })`, and post `{ i, blob }`.
7. When everything is decoded, post `{ done }`. Errors post `{ err }`.

The main thread stores the blobs in `frames[i]` and turns them into ImageBitmaps lazily:
- An LRU cache holds 48 entries, oldest closed first.
- On every draw it also requests a look-ahead of frames i − 3 … i + 8.
- A frame that isn't decoded yet holds the last decoded one.

**Fractional clip times** cross-fade between frames `floor(f)` and `floor(f) + 1`, with mix `f − floor(f)` and `f = ct × 25`.

There are no jumps in this take, so every clip time uses plain frame cross-fading.

### 9.2 Shader

Draw a single textured quad (`TRIANGLE_STRIP`) with premultiplied blending `ONE, ONE_MINUS_SRC_ALPHA`. The context is `premultipliedAlpha: true, alpha: true, antialias: false`. Textures are RGB, LINEAR, CLAMP_TO_EDGE, and are re-uploaded only when the source changes.

```glsl
#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB; uniform float uMix, uExt, uDark;
vec4 key(vec3 c){ float d=c.g-max(c.r,c.b); float a=1.-smoothstep(.07,.24,d);
  c.g=min(c.g,(c.r*.62+c.b*.38)*1.02); return vec4(c,a); }          // chroma key + green despill
void main(){
  vec2 uv=vec2(vUv.x, max(vUv.y,0.));                                  // rows above the frame repeat the top row
  vec4 k=mix(key(texture(uA,uv).rgb), key(texture(uB,uv).rgb), uMix);
  float edge=smoothstep(0.,.012,vUv.x)*(1.-smoothstep(.988,1.,vUv.x))*(1.-smoothstep(.95,1.,vUv.y))
             *(uExt>0. ? 1. : smoothstep(0.,.04,vUv.y));             // side + bottom fades; soft 4% top fade when not extended
  vec3 c=k.rgb*vec3(1.05,.96,.92);                                      // warm grade
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12);               // +12% saturation
  c*=mix(1.,.9,uDark);                                                  // 10% darker on the dark section
  float al=k.a*edge;
  o=vec4(c*al,al);
}
```

On desktop the frame is taller than the screen, so its top edge sits under the solid nav and the stream, curls and lid enter from behind the nav. On phones the frame top sits below the nav: the 4% top fade lets the curls and lid fade in instead of appearing on a hard line.

- **`uExt`** applies only while the stream is falling (`2.08 < ct < 3.6`) and is otherwise 0, because on phones the repeated top row would leave a grey column above the stream once it stops. Its value is `max(0, (frameTop − NAVH) / frameHeight)`. The quad's top edge moves up to the bottom of the nav, with uv.y going down to `−uExt`. This makes the falling stream reach the nav instead of stopping at the clip's top edge.

### 9.3 Placement

The clip frame is drawn at `(x, y, w)` with height `w × 4/3` (`CAR = 1440 / 1080`). The anchors are measured in clip-normalised coordinates:

| Anchor | ax | ay | aw (share of frame width) |
|---|---|---|---|
| Bar (centre and width of the bar) | .50 | .47 | .75 |
| Plate | .49 | .52 | .88 |

Targets on screen (centre x, centre y, width):

| Device | Bar | Plate |
|---|---|---|
| Desktop | `(.40W, .53H, min(.39W, .65H))` | `(.37W, .585H, min(.60W, .99H))` |
| Phones | `(.5W, .47H, min(.78W, .34H))` | `(.5W, .55H, min(.96W, .5H))` |

For each anchor: `frameW = targetW / aw`, `x = cx − ax × frameW`, `y = cy − ay × frameW × 4/3`. Placement eases from the bar frame to the plate frame with `m = eio(seg(P4, .2, .58))`, interpolating x, y and w linearly by m.

### 9.4 Floor shadow (`#shadow`, a DOM element)

- **Background:** `radial-gradient(closest-side, rgba(60,30,15,.42), rgba(60,30,15,.18) 55%, rgba(60,30,15,0))`, blur 6 px, border-radius 50%.
- **Size:** width `bar target width × 1.05`, height `bar target width × .13`.
- **Position:** left `cx − width/2 + tw × .04`, top `cy + tw × .36`.
- **Opacity:** `(1 − seg(P4, .2, .45)) × (intro started ? 1 : 0) × lerp(1, .25, c) × lerp(1, .8, onRed)`, where `onRed = clamp(1 − |top2 + H2/2 − .55H| / (.6H))`. It fades out as the plate arrives, because the clip has its own plate shadow.

---

## 10. Tablet and mobile (`W ≤ 820`, or portrait with `W ≤ 1100`)

- **Nav:** 64 px high. Links hidden. A burger icon (three 18 px lines) at left 18, top 20.
- **Logo:** top 12; "MORELLO HOUSE" at `clamp(18px, 5.4vw, 25px)`, tagline 8 px with margin 6.
- **Icons:** 21 px at right 18, top 20, gap 16.
- **Rules:** top 62, from 18 px in to `50% − 120px` wide.
- **h1:** left 22, `clamp(40px, 12vw, 64px)`.
- **Copy:** left and right 22; 15 px, line-height 1.55, no max-width.
- **Buttons:** 44 px high, padding 0 26, 12.5 px, margin-top 16.
- **Chevron:** button 32 × 48 px at right 8, icon 14 × 30 px. **Chat:** 46 px, right 16, icon 22 px. **Dashes:** 24 px wide, gap 10.
- **Every section** (section 2 included, since H2 = H): `--hy = round(max(84, .115H))`, `--cb = round(.095H)`, `--db = round(.045H)`, `--chb = round(.03H)`, `--cy = round(.5H − 24)`.
- **Bar and plate:** the phone targets in §9.3, so the bar sits above the headline area and the copy is at the bottom.

---

## 11. Reduced motion

- Skip the intro animation (clip time 2.04 at once).
- Q1 and Q2 snap to their targets.
- Phase B steps last 0.5 s.
- No CSS transitions.

---

## 12. Acceptance checklist

1. **Load:** the solid bar shows first. After 0.35 s it cracks open into an empty shell over 1.75 s while section 1's text fades up. Scrolling stays locked until the intro ends.
2. **Scrolling down:** the red section (65% of the screen tall on desktop) slides up under the solid cream nav as ordinary smooth scrolling. When it's half-way up, syrup and cherries pour in for 1.9 s, with the stream reaching up to the nav.
3. **Further scrolling:** the cream section 3 slides up. Curls fall for 1 s, and the nav background turns #F8F1E7.
4. **At the end of the page:** one more wheel gesture drops the dark section in from the top (pushing section 3 down) and the nav turns dark at once. Then the lid seals the bar. "SEALED IN CHOCOLATE".
5. **Next gesture:** the copy slides up and fades, "MADE TO CRACK" rises in, the plate rises, the bar lands and snaps, and the headline cross-fades to "CHERRY INSIDE".
6. **Going back:** every step reverses, and Lenis scrolling resumes back in section 3. Rapid or continuous wheel spins step at most once per 1.1 s and never get stuck.
7. **Clip display:** no green fringe, nothing is cut off: the pour, curls and lid come from under the nav on desktop (the stream reaches the nav on phones), and the plate is fully visible at the end. Phones and tablets keep the bar above the headline and the copy at the bottom.
