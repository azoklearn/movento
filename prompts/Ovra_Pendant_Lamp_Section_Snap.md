# OVRA: pendant-lamp landing page with section snap and strip-masked giant words (recreation brief)

Build a four-section product landing page for a fictional ceramic pendant lamp called Ovra. Every section is exactly one viewport tall. The page never scrolls natively (`html, body { overflow: hidden }`). Instead, one wheel gesture, swipe or arrow key glides the whole page by exactly one section in 1.6 s with an ease-in-out cubic curve. Each section owns a giant heavy lowercase word (ovra, concept, preorder) that leaves and arrives as dozens of thin vertical strips sliding through a mask at random staggers.

On load, the hero plays a short intro:
- The small word "ovra" assembles from strips at the centre of the screen.
- It holds, then grows to full size anchored just below its baseline.
- Four pendant lamps drop in on their cords from above the screen, one after another.
- The nav, price, copy and button fade in.

The page is warm, quiet and editorial: an off-white stage, a near-black espresso ink, and matte terracotta / cocoa / cream / apricot ceramic lamps with glowing opal undersides.

The only assets are three transparent PNGs (with a faint background residue to filter out, see §3) generated for this page and two font files. Everything else (logo, social icons, arrows, line-art lamps, cords) is drawn in code.

---

## 1. Fonts

| Family name in CSS | Weight | File URL | Use |
|---|---|---|---|
| `Inter` | variable 100–900 | https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2 | All UI text: nav (450), price (700), body copy (400), buttons (700), specs (400 / 700), preorder headline (600) |
| `Inter Tight` | 800 | https://fonts.gstatic.com/s/intertight/v9/NGSnv5HMAFg6IuGlBNMjxJEL2VmU3NS7Z2mjjwiaWy5S.woff2 | The giant words only |

- Declare both fonts with `@font-face`, `font-display: block`, and `format('woff2')`.
- The `Inter` face has `font-weight: 100 900`. The `Inter Tight` face has `font-weight: 800`.
- In the shipped standalone file both woff2 files are embedded as base64 data URIs.
- Fallbacks: `system-ui, sans-serif` for Inter and `sans-serif` for Inter Tight.
- Wait for `document.fonts.load('800 100px "Inter Tight"')`, `document.fonts.load('400 16px Inter')` and `document.fonts.load('700 16px Inter')` before the first layout. The giant words are sized by measuring their rendered width, so the real font must be loaded first.

## 2. Colours

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#F6F1EC` | Page / every section background (warm off-white) |
| `--ink` | `#21170F` | All text, logo, icons, button border, line-art strokes, bullet dots |
| cord apricot | `#C88F6F` | Cord of the apricot hero lamp |
| cord coral | `#D58767` | Cord of the coral hero lamp |
| cord cocoa | `#715849` | Cord of the cocoa hero lamp |
| cord cream | `#CCBCAA` | Cord of the cream hero lamp |
| cord concept | `#C58159` | Cord of the big tilted concept lamp |
| cord exploded | `#775540` | Cord of the exploded-view lamp |

The cord colours above are base tones: the cords of the photographed lamps are drawn with the gradients of §3.

Lamp colours come from the images themselves: apricot `#F2A688`, coral `#F49A77`, cocoa `#584838` and a warm cream.

## 3. Image assets (direct Higgsfield result links through images.higgs.ai)

All three are transparent PNGs. Load each through the images.higgs.ai resizer:

`https://images.higgs.ai/?default=1&output=webp&url=<encodeURIComponent(result_url)>&w=2048&q=85`

| Key | Result URL | Size | Content |
|---|---|---|---|
| `a` | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261215_192941_a8fc605c-0e19-4dd4-bd85-4425a57e3fe1.png | 2048×2048 | 2×2 sheet of four pendant lamps, each with a straight cord running to the top of its quadrant: apricot (top-left), coral (top-right), cocoa (bottom-left), cream (bottom-right) |
| `b` | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261215_192943_f5325b01-3cc7-4b2d-902a-1f36fb60bbe0.png | 2048×1360 | One large apricot dome lamp tilted about 15°, its glowing opal underside visible, cord to the top |
| `c` | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261215_192945_54e7ccc1-eedc-4b01-9f5d-7701355abdce.png | 1360×2048 | Exploded view of a cocoa lamp: shade with cord, four screws, LED ring with warm diodes, opal diffuser disc, ceiling canopy |

Never crop or re-host them. Each lamp is a `div.lamp` holding a `div.pic` (`position: absolute; inset: 0`) whose `background-image` is the sheet, with `background-size` and `background-position` set so that a single crop box fills the div exactly.

The PNGs carry a faint residue of their old background (very low alpha, strongest between the parts of the exploded view), which shows as smudges on the off-white page. Remove it with an inline SVG filter, applied to `.pic` only (`filter: url(#clean)`), never to `.lamp`, so that the cord is not clipped by the filter region:

```
<svg width="0" height="0" style="position:absolute"><filter id="clean" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feComponentTransfer><feFuncA type="linear" slope="1.48" intercept="-0.41"/></feComponentTransfer>
</filter></svg>
```

### Crop boxes (source pixels of the image)

The cord fields describe each image's own cord: `cx` is its centre as a fraction of the crop width, `cw` is its width as a fraction of the crop width, and `colour` is its base tone.

| Crop | Image | x | y | w | h | natural width | cx | cw | colour |
|---|---|---|---|---|---|---|---|---|---|
| q0 apricot | a | 76 | 4 | 872 | 849 | 2048 | .5017 | .0310 | #C88F6F |
| q1 coral | a | 1100 | 4 | 872 | 849 | 2048 | .5023 | .0321 | #D58767 |
| q2 cocoa | a | 76 | 1028 | 872 | 849 | 2048 | .5029 | .0310 | #715849 |
| q3 cream | a | 1100 | 1028 | 872 | 849 | 2048 | .5023 | .0321 | #CCBCAA |
| b concept | b | 230 | 0 | 1515 | 1294 | 2048 | .5281 | .0290 | #C58159 |
| c exploded | c | 72 | 0 | 1212 | 1956 | 1360 | .5008 | .0312 | #775540 |

### Placing a lamp

Every lamp is described by `[centreX, bottomY, width, blur?]` in design units (see §4).

```
w = width * S
k = w / crop.w
h = crop.h * k
left = centreX * X - w/2
top  = bottomY * Y - h
on .pic:
background-size     = (crop.naturalWidth * k)px auto
background-position = (-crop.x * k)px (-crop.y * k)px
on .lamp:
filter = blur ? `blur(${blur * S}px)` : none
```

### Cord extension

The images' cords stop at the top of the crop, so every lamp gets a `::before` that continues the cord up past the top of the screen:
- `position: absolute`, `bottom: calc(100% - 2px)` (it overlaps the image's cord by 2 px), `height: 3000px`
- `left: cx*100%`, `transform: translateX(-50%)`
- `width: max(1.5px, cw * w)`
- `background` = `linear-gradient(to right, …)` with the seven colours measured across the image's own cord (a flat colour shows a step where the two meet):

| Crop | Cord gradient, left to right |
|---|---|
| q0 | `#a67459, #a37054, #b07655, #c68a68, #d89c7a, #e7ac89, #eab190` |
| q1 | `#b57056, #b3684d, #bf6d4d, #d37f5e, #e79573, #efa280, #f2a784` |
| q2 | `#624e40, #594535, #5b4435, #6a5141, #816654, #886d59, #8a6f5c` |
| q3 | `#b5a594, #ae9f8b, #b5a491, #d0beab, #ddccba, #e5d6c3, #e9dac8` |
| b | `#ae6e4b, #a8643f, #aa653e, #c37b53, #d48f65, #d49166, #e8a87f` |
| c | `#664937, #5d3f2c, #5d3d29, #6d4a36, #78543e, #95705a, #8d6852` |

## 4. Layout system

There are two design frames:
- landscape: 1440 × 810
- portrait: 390 × 844, used when `innerWidth / innerHeight < 1.05`, or when `innerWidth < 820` and `innerWidth / innerHeight < 1.3`. A phone held sideways therefore gets the landscape frame. Add class `port` to `<html>` in portrait.

Scale factors:
- `X = innerWidth / frame.W`
- `Y = innerHeight / frame.H`
- `S = min(X, Y)`

Rules:
- x positions multiply by X, y positions by Y, and sizes (widths, font sizes, line-heights) by S.
- Everything is `position: absolute` inside its section.
- Re-run the whole layout on `resize` (debounced 80 ms).
- Every section's height is set to `innerHeight` px.

Text elements use `[x, top, width, fontSize, lineHeight]`:
- font-size = `max(11, fontSize*S)`
- line-height = `max(14, lineHeight*S)`
- width = `width * max(S, fontSizeOnScreen / fontSize)`, so the column grows once the text has reached its 11 px minimum
- the spec bullets never wrap (`white-space: nowrap`); on small screens push a bullet column right so it starts at least `12 + 4*S` px after the previous one (in landscape, also after the "Specs" label)

Buttons use `[x, top, width, height, fontSize]`:
- width = `max(120, w*S)`
- height = `max(40, h*S)`
- font-size = `max(14, f*S)`
- horizontal padding = `max(14, 18*S)`
- arrow icon width = `max(13, 16*S)`

Giant words use `[left, baseline, width]`:
1. Set font-size to 100 px and measure the word's natural width `w0` from a hidden inline-block ghost span.
2. Set `fontSize = 100 * width*X / w0`.
3. Set `left = left*X` and `top = baseline*Y - fontSize*1.05`.
4. The word box has `line-height: 1.16`, so its real baseline sits about 0.94em below the box top. The word therefore stands about 0.11em above the `baseline` value of the tables; that is intended, keep the 1.05 factor.

Giant word style: `font-family: 'Inter Tight'; font-weight: 800; letter-spacing: -0.045em; line-height: 1.16; white-space: nowrap; pointer-events: none`.

### Shared chrome (repeated in every section)

| Element | Landscape | Portrait |
|---|---|---|
| Logo: SVG viewBox `0 0 24 22`, path `M12 0 24 10H0Z M12 9 24 19H0Z` filled `#21170F` (two stacked chevron triangles) | x 60, y 36, width 24 | x 20, y 22, width 20 |
| Nav links "Specs", "About", "Store": Inter 450, ink colour, no underline | x 144 / 227 / 307, y 34, size max(12, 17·S) | x 64 / 115 / 165, y 22, size max(12, 13·S) |
| Social icons (Instagram rounded square with ring and dot, Twitter bird, Facebook square with knocked-out "f"; all ink, inner details `#F6F1EC`), each in a 20×20 viewBox, in a flex row | x 1288, y 38, icon size max(16, 20·S), gap (26−20)·S | Hidden (`html.port .soc { display: none }`) |

## 5. Sections, elements and exact text

DOM order equals stacking order (later elements paint on top).

### Section 1: hero (`#s0`)

| Key | Element | Landscape | Portrait |
|---|---|---|---|
| L1 | Cream lamp (q3) | [1076, 259, 302] | [318, 150, 104] |
| L4 | Coral lamp (q1) | [1220, 620, 320] | [332, 322, 112] |
| w0 | Giant word **ovra** | [48, 424, 692] | [16, 530, 358] |
| L2 | Cocoa lamp (q2), in front of the word, crossing the "a" | [877, 443, 314] | [200, 240, 128] |
| L3 | Apricot lamp (q0), lowest, largest | [768, 783, 375] | [218, 424, 172] |
| price | Inter 700, letter-spacing −0.02em: a superscript **$** (0.5em, raised 0.75em, margin-right 0.06em) then **249** | x 58, y 505, size 28 | x 20, y 570, size 22 |
| copy0 | "Ovra is a pendant lamp that brings soft, ambient light to any space, with a simple dome form, matte ceramic finish, and a warm, diffused glow." (Inter 400) | [190, 508, 330, 17, 26] | [20, 610, 350, 15, 22] |
| btn0 | Outline button "Preorder" plus a right arrow (see §6) | [190, 662, 178, 48, 18] | [20, 722, 156, 44, 16] |

### Section 2: concept (`#s1`)

| Key | Element | Landscape | Portrait |
|---|---|---|---|
| B1 | Cream lamp (q3), out of focus, blur 14 | [1175, 190, 330, 14] | [338, 110, 150, 10] |
| B2 | Cocoa lamp (q2), out of focus, cut off by the bottom-right corner, blur 18 | [1425, 905, 470, 18] | [392, 800, 210, 12] |
| C | Big tilted apricot lamp (image b) | [455, 576, 550] | [225, 372, 300] |
| copy1 | Two paragraphs, Inter 400, 30·S gap between them: "The project explores a pendant lamp that distills light to its essentials, finding a balance between form, material, and atmosphere." / "The dome is inspired by a timeless silhouette, reinterpreted for modern spaces with a matte ceramic finish and a soft, uniform glow from an opal diffuser." | [822, 199, 372, 17, 27] | [20, 410, 350, 14, 21] |
| w1 | Giant word **concept** | [36, 756, 1022] | [12, 790, 366] |

### Section 3: exploded view (`#s2`)

| Key | Element | Landscape | Portrait |
|---|---|---|---|
| copy2 | "Ovra is built for lasting, everyday use, with an efficient LED light engine, a high-transmission opal diffuser, and a simple, serviceable design that comes apart with ease." | [133, 175, 420, 18, 27] | [20, 452, 350, 14, 21] |
| btn2 | Outline button "Preorder" plus arrow | [133, 355, 182, 48, 18] | [20, 560, 156, 44, 15] |
| specsL | "Specs" label, Inter 700 | x 55, y 540, size 18 | x 20, y 642, size 15 |
| b1 | "24W integrated" / "LED (2300 lm)" | [147, 540, 170, 16, 24] | [34, 672, 100, 12, 17] |
| b2 | "2700K warm white" / "(CRI 90)" | [333, 540, 170, 16, 24] | [142, 672, 100, 12, 17] |
| b3 | "Dimmable" / "(triac / 0–10V)" | [538, 540, 170, 16, 24] | [271, 672, 100, 12, 17] |
| b4 | `12" (300 mm)` / "diameter" | [147, 652, 170, 16, 24] | [34, 740, 100, 12, 17] |
| b5 | "Matte ceramic" / "shade" | [333, 652, 170, 16, 24] | [142, 740, 100, 12, 17] |
| b6 | "10 ft (3 m)" / "fabric cord" | [538, 652, 170, 16, 24] | [271, 740, 100, 12, 17] |
| X | Exploded lamp (image c) | [997, 790, 447] | [250, 428, 196] |

- Each spec bullet is two lines with a `<br>`.
- Each bullet has a round ink dot (`::before`): diameter `d = max(3, 4·S)`, left `−3.2·d`, top `0.62em`.
- This section has no giant word.

### Section 4: preorder (`#s3`)

| Key | Element | Landscape | Portrait |
|---|---|---|---|
| head | "Preorder now for $" followed by a `<span id="tick">249</span>`, Inter 600, letter-spacing −0.025em | x 108, y 128, size 46 | x 20, y 440, size 27 |
| btn3 | Outline button "Preorder" plus arrow | [109, 222, 172, 48, 18] | [20, 492, 156, 44, 15] |
| LA | Large line-art lamp | [909, 330, 306] | [292, 380, 170] |
| LB | Small line-art lamp | [1202, 234, 228] | [226, 205, 90] |
| w3 | Giant word **preorder** | [44, 700, 1024] | [12, 700, 366] |

Line-art lamps are given as `[centreX, domeBottomY, width]`. Each is a `div.line-art` containing an SVG with viewBox `0 0 306 300`:
- `w = width·S`, `h = w·300/306`, `left = cx·X − w/2`, `top = by·Y − h·282/300`.

The SVG draws, with no fill, stroke `#21170F`, round caps and joins, and stroke width `1.6·306/w` (so it renders 1.6 px on screen):
- cap `M145 88 h16 l2 12 h-20 Z`
- dome `M6 262 C 6 170, 70 100, 153 100 C 236 100, 300 170, 300 262`
- rims `ellipse(153,264, 149×30)` and `ellipse(153,268, 138×24)`

The whole double cord, from the cap upwards, is one `::before` (drawing its lower part in the SVG would show a step in width):
- `height: 3000px`, `bottom: calc(100% − cap)` with `cap = h·88/300`, `left: 50%`, `translateX(−50%)`
- `box-sizing: content-box`, `width: max(3.8px, 4·w/306 + 1.6px)` (the gap between the two lines)
- `border-left` and `border-right` of 1.4 px ink (a double line)

### Portrait cord fade

In portrait the nav strip is crowded, so every cord (`.lamp::before` and `.line-art::before`) gets a mask that makes it invisible above about 58 px of the design frame and fades it in over 50 px:

```
mask-image: linear-gradient(to bottom, transparent var(--ft), #000 calc(var(--ft) + 50px));
--ft = 3000 - elementTop + 58*Y         (px, set per element in layout)
--ft = 3000 - elementTop - cap + 58*Y   (line-art lamps, whose cord starts at the cap)
```

A lamp whose picture itself starts inside the fade (`0 < top < 58*Y`, not blurred: the cream hero lamp) would keep a hard-cut cord. Give that `.lamp` its own mask: `linear-gradient(to bottom, transparent (58*Y − top)px, #000 (80*Y − top)px)`.

## 6. Buttons

`<a>` elements laid out as a flex row with `justify-content: space-between` and `align-items: center`:
- 1.5 px solid ink border, transparent background, ink text, Inter 700, letter-spacing −0.01em
- arrow SVG: viewBox `0 0 16 16`, path `M2 8h11M9 4l4 4-4 4`, stroke `currentColor`, width 1.6

On hover, background becomes ink and text becomes `#F6F1EC`, with a 0.25 s transition.

Links are real anchors: the logo goes to section 1 (`#ovra`), "About" to section 2 (`#about`), "Specs" to section 3 (`#specs`), "Store" and the hero and exploded-view "Preorder" buttons to section 4 (`#store`). Their clicks are `preventDefault`-ed and call `goTo` (§7), which updates the address; no element may carry those names as its `id`, or the browser would scroll natively. The "Preorder" button of section 4 opens a small `<dialog>` (finish, quantity, email) that saves in the browser only and says that nothing is charged; gestures are ignored while it is open. Social icons open instagram.com, x.com and facebook.com in a new tab. Keep the native cursor everywhere (never `cursor: none`).

## 7. Section stepping (measured from the reference reel)

All four sections stack inside `#track` (absolute, `will-change: transform`) inside a fixed full-screen `#stage`.
- State: `pos` (float section index) and `idx` (target section).
- Render: `#track.style.transform = translate3d(0, -pos*innerHeight px, 0)`.

`go(dir)`:
1. `to = idx + dir` (ignored outside 0..3).
2. Tween `pos` from its current value to `to` over **1600 ms** with easeInOutCubic, `t<.5 ? 4t³ : 1 − (−2t+2)³/2`, driven by `requestAnimationFrame`.
3. On the same call, start the word transitions (§8) and the section-enter effects (§9).

`goTo(section)`, for links, does the same for any target. When it crosses n sections, add `extra = 300·(n−1)` ms to the tween, to the arriving word's delay and to the section-enter delays, and stamp `lastStep = now + extra`.

### Hero parallax

The four hero lamps leave about 1.8× faster than the page. Measured, they move 1.82–1.84× the page scroll. Implementation:
- `p0 = clamp(pos, 0, 1)`
- each hero lamp gets CSS `translate: 0 (−0.82·p0·innerHeight)px`
- this is the `translate` property, separate from `transform`, so it doesn't fight the intro animation

### Wheel input

Never wait for wheel silence. A wheel spun continuously, or a trackpad's inertia tail, never goes silent, and a silence rule makes the page get stuck. Compare speeds (distance over time), never raw deltas: a busy browser merges two events into one of double size, which would look like a new flick, and a noisy tail would re-arm too early. Per `wheel` event (`passive: false`, `preventDefault`), with `now = event.timeStamp`:

```
start: run = [], runDir = 0, peak = 0, armed = false, lastEvt = lastFire = -Infinity

d = |deltaY| >= |deltaX| ? deltaY : deltaX
if deltaMode == 1: d *= 33      if deltaMode == 2: d *= innerHeight
a = |d|;  if a < 1 return
gap = now - lastEvt
turned = runDir != 0 && sign(d) != runDir
if turned && a < 4 return
lastEvt = now
if turned || gap > 400 || (gap > 180 && a >= 4): run = [], peak = 0, armed = false   // a new run
runDir = sign(d)
run.push({t: now, a});  drop the events older than 700 ms;  n = index of the last one

speed(i, j) = sum of a over events i+1..j / max(1, t[j] - t[i]) * 16.7               // px per frame

fire = (n == 0)                                                                      // first event of a run
if n >= 3:
  v = speed(n-3, n);  peak = max(peak, v)
  if now - lastFire > 200 && v < peak*0.6: armed = true                              // the flick has died down
  if armed && n >= 8: fire = v > speed(n-8, n-3)*1.5 + 2                             // a new flick on top of it
  if !fire && v >= 8 && now - lastFire >= 1650:                                      // still turning or dragging
    i = first event with t >= now-600;  j = first event with t >= now-250
    if j > i && n > j: fire = speed(j, n) >= speed(i, j)*0.92                        // an inertia tail has slowed
  if fire: peak = v
if fire: armed = false, lastFire = now, step(sign(d))
```

`step(dir)`:
- Ignored until the intro is done (3.3 s after start).
- If less than 1650 ms (1.6 s + 50 ms) have passed since the last step, store `dir` as a single pending step. Only one is queued and it is never dropped. Fire it with `setTimeout` when the window opens.
- Otherwise call `go(dir)` and stamp `lastStep`.

Results of the scripted tests:
- a single notch moves 1 section
- a wheel spun at 100 every 70 ms for 4.5 s walks to the end
- one decaying flick moves 1
- two overlapping flicks move 2
- a 3 s steady drag moves 2

Other inputs:
- **Keys:** ArrowDown / PageDown / Space go to the next section; ArrowUp / PageUp go back. All `preventDefault`.
- **Touch:** on `touchstart`, remember clientY. On `touchmove` (`passive: false`, `preventDefault`), the first move past 40 px steps once (up-swipe = next), then the gesture is consumed.

## 8. Giant-word strip mask (measured)

Each `.giant` div holds:
- a hidden inline-block `.ghost` span with the word, which gives the size
- N strip divs, where `N = ceil(wordWidth / sw) + 1` and the strip width `sw = max(6, 26·S)` px

Each strip:
- is `position: absolute; top: 0; height: 100%; overflow: hidden`
- has `left = i·sw` and `width = sw + 0.6` px (the 0.6 px overlap hides seams)
- contains an absolutely positioned span with the full word, shifted `left: −i·sw`, so the strips together re-form the word
- has a seeded random `r ∈ [0,1)` (LCG `s = (s·9301 + 49297) % 233280`, seed = `len·7 + firstCharCode`)

Word states:
- **in:** span transform none
- **out up:** `translateY(−105%)`
- **out down:** `translateY(105%)`

Each strip's span is animated with the Web Animations API, 330 ms long, delay `base + r·260` ms, `fill: backwards`:
- **Leaving** (`base` = 400 ms after the step starts): `none → out`, easing `cubic-bezier(.6,0,.8,.4)` (accelerating). Moving forward it leaves upward; moving back it leaves downward.
- **Arriving** (`base` = 1100 ms): `out → none`, easing `cubic-bezier(.22,.8,.3,1)`. Moving forward it comes up from below; moving back it comes down from above.

Cancel all running animations on a strip before starting a new one.

Initial states: the concept and preorder words start "out down" and the hero word starts "in".

## 9. Section-enter effects

- **Concept (forward only):** the whole word `w1` drifts from `translateY(0.1·innerHeight)` to `none` over 2400 ms, delay 900 ms, easing `cubic-bezier(.2,.7,.3,1)`. The reel's concept word keeps rising after the section lands.
- **Exploded:** the six bullets rise in from `opacity 0, translateY(14·S px)` to `opacity 1, none`. Each takes 420 ms, with delays 1000 + i·100 ms (one after another, 0.1 s apart) and easing `cubic-bezier(.2,.7,.3,1)`.
- **Preorder:** the headline price counts down from 268 to 249. It starts 300 ms after entering and runs 800 ms with easeOutCubic `1 − (1−t)³`, rounded to whole numbers.

## 10. Load intro (measured from the reel; lamps adapted to drop on their cords)

Every hero element except the giant word has class `intro-hide` and stays at `opacity: 0` until `<html>` gets class `ready`. That class is added when the intro starts, and the animations' `fill: backwards` keeps elements hidden until their delay.

Timeline from t = 0, when the fonts are loaded and layout is done:

1. **t = 200 ms, small word assembles.** The word box gets `transform-origin: 0 (fontSize·1.05)px`, a point at its left edge about 0.11em below its baseline. Its starting transform is `translate(cx, 0) scale(0.345)`, where `cx = innerWidth/2 − (left + width·0.345/2)`. This puts the word centred horizontally at 34.5% of its final width, with its baseline about 0.07em (of the full-size font) below the final one. Its strips arrive from below exactly as in §8 (330 ms each, random 0–260 ms stagger).
2. **t = 1600 ms, grow.** `translate(cx,0) scale(.345) → none` over 1600 ms, easing `cubic-bezier(.65,0,.35,1)` (easeInOutCubic). The origin stays at the same height, so the baseline rises by that 0.07em while the word grows to its final size at the left.
3. **t = 1600 ms, chrome fades in.** Logo, nav, social icons and button fade `opacity 0 → 1` over 300 ms, linear.
4. **t = 2000, 2200, 2400, 2600 ms, lamps drop.** In that order: cream L1, cocoa L2, coral L4, apricot L3. Each drops from `translateY(−(rect.bottom + 40)px)`, fully above the screen, to `none` over 850 ms with easeOutCubic `cubic-bezier(.33,1,.68,1)`. The cords come down with them because they are part of each lamp.
5. **t = 2200 ms, text fades in.** The price and copy fade and rise from `opacity 0, translateY(10·S)` to resting over 400 ms with `cubic-bezier(.2,.7,.3,1)`.
6. **t ≈ 3450 ms:** everything has settled. Input is enabled at 3300 ms.

A failsafe adds `ready` and enables input after 6 s regardless.

## 11. Reduced motion

With `prefers-reduced-motion: reduce`:
- `.intro-hide` elements are visible immediately and there is no intro.
- Section steps jump `pos` straight to the target with no tween.
- Strip transitions, the concept drift and the bullet stagger are skipped.
- The price shows 249 at once.
- Input still steps one section per gesture.

## 12. Mobile and tablet

- **Portrait layout (narrower than 1.05:1, or under 820 px wide and narrower than 1.3:1):** uses the 390×844 frame from §5.
  - Hero: the four lamps hang in the upper half on the right two-thirds, the apricot lamp overlaps the top of the "ovra" word, and the price, copy and button sit below.
  - Concept: lamp on top, copy beneath, giant word at the bottom.
  - Exploded: lamp on top, then copy and button, then the 3×2 specs grid.
  - Preorder: both line-art lamps on top right, then headline and button, then the giant word.
- Socials are hidden and cords fade out under the nav strip.
- Tablet portrait (768×1024) uses the same portrait frame scaled by X/Y/S.
- Landscape tablets, phones held sideways and every desktop use the 1440×810 frame.
- Use `100lvh` for section height as a CSS fallback, but the script sets an explicit pixel height of `innerHeight`.
