# Noir & Co Midnight Fudge: scroll story (exact recreation brief)

Build a single-page, scroll-driven landing page for a fictional fudge-brownie house called **Noir & Co — Fudge House**. The page is one fixed full-screen stage. Normal scrolling does not move content. Instead, the scroll position drives a timeline (a "reel frame" from 7 to 141). That timeline does three things: it slides four coloured sections up one after another, fades and types in the text, and scrubs one transparent (green-screen keyed) video.

The video shows, in one continuous take:
1. A cast-iron brownie press opens with steam, and the brownie lifts out.
2. A steel scoop sets a ball of vanilla ice cream on top.
3. Hot fudge pours over it.
4. Raspberries and white chocolate shards fly in, and shavings drop on top.

The four sections, in order:
1. **S1 Hero** (cream): "Baked Daily / Midnight Fudge", with a giant gold "FUDGE." word behind the press.
2. **S2 split** (cream left, wine-red right): "Vanilla Bean" and "Slow Churned" type in letter by letter, with buttons and toggles.
3. **S3** (dark cocoa): six frosted ingredient tags with leader lines and dots on the dessert.
4. **S4** (deep berry): two frosted tags plus a "Build Yours" and a "See Menu" button.

Recreate it exactly as described: every element, colour, size, position, font, asset URL and motion value.

---

## 1. Tech and structure

- One `index.html`, with an inline `<style>` and one inline `<script>` (an IIFE). No frameworks, no libraries.
- A tiny script at the top of `<body>` adds the class `js` to `<html>`, for the load reveal.
- Body order:
  1. `<div class="spacer" id="spacer">`: a 1 px wide block whose height gives the page its scroll length.
  2. `<div class="stage" id="stage">`: `position:fixed; inset:0; overflow:hidden`. It contains, in stacking order:
     - `.bgs`: four background layers, `#b1`–`#b4`, each `position:absolute; inset:0; overflow:hidden; will-change:transform`.
     - `<canvas id="gl">`: the keyed WebGL video. `z-index:2`, `pointer-events:none`, full size.
     - `.fg`: four content layers, `#c1`–`#c4`, as `<section class="layer">`. `z-index:3`, `pointer-events:none`; links and buttons inside get `pointer-events:auto`. `.fg` has `clip-path: inset(max(56px, 84u) 0 0 0)`, so text sliding upward is cut off under the nav.
  3. The fixed UI, after the stage:
     - `<nav class="nav">`, `z-index:6`.
     - The mobile menu panel `.mnav`, `z-index:7`.
     - The progress dashes `.dashes`, `z-index:5`.
     - The round chat button `.chat`, `z-index:5`.
- Background layer `#b1` holds the giant word. `#b2` holds the right-half wine panel. `#b3` is solid cocoa, `#b4` solid berry.

## 2. Assets (direct links; use exactly these)

- **Video**: subject on flat chroma green (about rgb 10,248,19), 1920×1080, 25 fps, 130 frames, 5.2 s, no audio, CORS open.
  `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261220_190106_71a79d2e-759d-47fb-8a04-43e10ca204bb.mp4`
  Load it with `crossOrigin='anonymous'`, `muted`, `playsInline` and `preload='auto'`. It is never shown as a `<video>` element; its frames are drawn into WebGL and keyed.
- **Poster**: the first-frame still, the nearly shut press on green. It is shown until real frames exist.
  `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261220_164135_2869e5a5-f9b7-447d-a575-09a498f0ba5a.png&w=1920&q=85`
  Load it as an `Image` with `crossOrigin='anonymous'`.

Video beats, in clip frames (25 fps):

| Clip frames | What happens |
|---|---|
| 0–1 | Press nearly shut, steam wisp. |
| 1–8 | The hinged lid swings fully open. |
| 8–20 | Steam rises, hold. |
| 20–31 | The brownie lifts out of the press. |
| 32–38 | The empty press exits upward out of frame; the brownie settles. |
| 45–51 | The steel scoop enters from the upper right with vanilla ice cream; its handle runs to the right edge. Show it as it is, with no mask. |
| 51–63 | The scoop sets the ice cream on the brownie, hold. |
| 64–66 | The scoop leaves upward. |
| 67–83 | Hot fudge pours from the top edge over the ice cream and runs down. |
| 76–85 | Raspberries and white chocolate shards fly in around the dessert. |
| 97–110 | White chocolate shavings drop onto the ice cream. |
| 110–129 | Still hold on the finished dessert. |

## 3. Fonts

Self-host latin woff2 files from Google Fonts, all with `font-display:swap`. The standalone embeds them as base64 `data:font/woff2` URLs.

- **Libre Caslon Text** 400 normal and 400 italic: the brand, the headlines, the S2 words and the overline.
- **Playfair Display** 400 normal: the giant "FUDGE." word.
- **Pinyon Script** 400: the S2 script initials "V" and "S".
- **Inter**, variable `100 900`, normal: all UI. Weight 450 for most UI text, 500 in the mobile menu.

Preload Libre Caslon normal and Inter. Body text: `font-family: Inter, system-ui, sans-serif; -webkit-font-smoothing: antialiased`.

## 4. Colours (CSS variables)

```
--cream:#EFDFCD   S1 background, html background
--panel:#75272F   S2 right half (wine)
--cocoa:#3A1D11   S3 background
--berry:#4D181F   S4 background
--ink:#24160F     dark text
--milk:#F7F2EA    light text
--tan:#AB7F56     filled pills (Order Now, Choose Flavor, Choose Style)
--gold:#B78D63    giant FUDGE. word and the script initials
--green:#2F412E   Build Yours pill
```

Other colours:
- Chat button `#A3774F`.
- S2 left toggle active half `#B0845B` with milk text. S2 right toggle active half `#F5E9D9` with ink text.
- Menu panel background `--milk`, shadow `0 12px 30px rgba(36,22,15,.2)`.
- Dashes: off `#BB9C7C`, on `#2D140A`. In light mode, off `#A98D72`, on `#F8EEDC`.
- Frosted tags (desktop): `rgba(232,196,160,.2)`, S4 `rgba(242,200,200,.2)`, `backdrop-filter: blur(10px)`, `box-shadow: inset 0 0 0 1px rgba(255,236,214,.08)`, milk text.
- Leader lines `stroke: rgba(255,248,238,.85)`, `stroke-width: 1.4`. Dots `fill: #FFF8EE`, radius `max(2.5, 3.6u)`.
- See Menu pill `#F4E7D6` with ink text.
- Build Yours pill: `linear-gradient(90deg, #2F412E 70%, rgba(47,65,46,.75))`, with a milk circle holding an ink pencil icon.

## 5. Units and scaling

All sizes are in design px of a 1440×900 frame.

- `--u = min(W/1440, H/900)`: the UI unit. `.cy` elements are placed vertically at `top: calc(50% + (y − 450)·u)`, where `y` is the design y.
- Video cover scale (desktop): `vs = max(W/1920, H/1080)`. Video rect: width `1920·vs`, height `1080·vs`, centred (`x = (W − vw)/2`, `y = (H − vh)/2`).
- The design frame maps to the video as `toScreen(dx, dy) = [VRx + (dx + 80)·1.2·vs, VRy + dy·1.2·vs]`. The 1440×900 design frame is the centre crop of the 1920×1080 clip scaled by 1.2. Use it for the leader-line dots, so they stay locked to the video.
- Tag unit `--kt = min(1.2·vs, W/1440·1.04)`. Tags sit at `left: calc(50% + (x − 720)·kt)`, `top: clamp(navh + 6px + 36kt, 50% + (y − 450)·kt, 100% − 70px − 36kt)`, `transform: translate(-50%, -50%)`. `--navh` is set from the nav's `offsetHeight`.
- **Mobile tier:** applies when `W < 820` or `W/H < 1.45`. Add class `m` to `<html>`. Then:
  - Video width `vw = min(W·1.9, H·.62·16/9)`, height `vw·9/16`, horizontally centred, `y = 0`. It is pinned to the top and wider than the screen, so the dessert fills the width. `vs = vw/1920`.
  - `--s = min(W/390, H/844, 1.7)`.
  - Copy top `--y0 = max(vh·.86 + 12, H·.5)`. Mobile `.cy` elements: `top: calc(y0 + my·s)`.
  - `--t3 = y0 + max(0, (H − 60 − y0) − 168s)·.55 + 20s` and `--t4 = y0 + max(0, (H − 60 − y0) − 108s)·.55 + 20s`. These are the tag block tops for S3 and S4: centred slightly low in the free space under the dessert.
  - `--gs = min(W/5.2, H·.2)` sets the giant word's size.
- Canvas backing size: `W·dpr × H·dpr`, with `dpr = min(devicePixelRatio, 2)`.
- Scroll length: `spacer height = H + UNITS·20·(H/900)` px, with UNITS = 127. One scroll unit is 20 design px.

## 6. Elements, text and positions (desktop, 1440×900 design)

### Nav (fixed)

- **Bar:** height `98u` (min 56px), flex, `align-items:center`, padding `0 60u 0 74u`.
- **Brand (left):**
  - "NOIR & CO" in Libre Caslon 400, `max(17px, 33u)`, letter-spacing .01em.
  - Then, with a `18u` gap, the italic "— Fudge House" in Libre Caslon italic, `max(14px, 28u)`. The "— " is a `::before` in normal style.
  - Colour ink. It turns milk when S3 is under the nav.
- **Right group:** `margin-left:auto`, gap `38u`.
  - "Log In": Inter 450, `max(12px, 22u)`, min-height 28px.
  - "Sign Up": an outlined pill, height `58u` (min 32px), padding `0 36u`, 1.5px border in currentColor, radius 999px, `max(12px, 22u)`.
  - Round menu button: `58u` (min 32px), 1.5px border, radius 50%, with a three-line hamburger SVG at 42%, stroke 2.2.
  - Colour ink. It turns milk when the wine half (S2 right) or S3 is under it.
  - The colour transition is `color .35s ease`.
- **Menu:** clicking the menu button toggles `.mnav.open`, a milk panel at `top: 96u + 6px; right: 60u`, radius 18px, padding `12px 22px`. Links: Menu, Bakery, Gifts, Visit, Log In (Inter 500, 16px, padding 9px 0). Update `aria-expanded`.

### Fixed UI

- **Dashes:**
  - Centred at `bottom: 36u`, gap `13u`. Four bars, each `30u` wide (min 18px), `max(3px, 5u)` tall, radius 3px.
  - The active bar follows the reel frame: f < 36 → 1, < 70 → 2, < 101 → 3, else 4.
  - They switch to light colours once S3 has covered the bottom of the screen.
  - The colour transition is `background-color .3s`.
- **Chat:** a circle at `right: 31u; bottom: 31u`, `68u` (min 40px), `#A3774F`, holding a milk speech-bubble SVG at 44%.

### S1 (#b1 cream, #c1)

- **Giant word:** "FUDGE." in Playfair Display 400, `258u`, line-height 1, letter-spacing .148em, colour gold, at `left: 50% − 568u; top: 50% + 196u`. It sits on the background layer, so the video press is in front of it and its lower part runs off the bottom edge.
- **"Baked Daily":** Libre Caslon italic `40u`, letter-spacing −.01em, at `left: 75u`, y 233.
- **h1 "Midnight" / "Fudge":** two block spans, Libre Caslon 400, `91u`, line-height .94, letter-spacing −.022em, ink, at `left: 71u`, y 283.
- **"Order Now":** a tan pill with milk text, height `66u` (min 30px), padding `0 44u`, `max(13px, 25u)`, at `left: 74u`, y 497.

### S2 (#b2 holds `.panel`: wine from 50% to the right edge; #c2)

The section has two blocks, `.s2l` (ink text) and `.s2r` (milk text).

**Left block:**
- Script "V": Pinyon Script, `196u`, gold, at `left: 62u`, y 196.
- "anilla" at `left: 178u`, y 262, and "Bean" at `left: 178u`, y 340. Both Libre Caslon `78u`, letter-spacing −.02em, ink. Together with the V they read "Vanilla Bean".
- "Real Vanilla": Inter 450, `max(11px, 24u)`, centred on `left: 196u` with `translateX(-50%)`, y 451.
- "Choose Flavor": a tan pill, height `56u` (min 28px), padding `0 32u`, `max(11px, 21u)`, centred on `196u`, y 505.
- Toggle "Classic | Rich": centred on `190u`, y 596. Height `58u` (min 28px), 1.5px currentColor border, radius 999px, overflow hidden. Each half is `120u` wide (min 58px), `max(11px, 21u)`. The "Rich" half is active: `#B0845B` with milk text.

**Right block:**
- Script "S" at `left: 100% − 428u`, y 182.
- "low" at `right: 122u`, y 251, and "Churned" at `right: 72u`, y 330. Together with the S they read "Slow Churned".
- "Extra Creamy" centred on `100% − 196u`, y 441.
- "Choose Style" pill centred on `100% − 196u`, y 498.
- Toggle "Light | Indulgent" centred on `100% − 190u`, y 594. "Light" is active: `#F5E9D9` with ink text.

**Accessibility:** each block has a visually hidden `<h2>` with the full words. The visible type spans are `aria-hidden`.

### S3 (#b3 cocoa, #c3)

- An `<svg class="lines">` covers the section, with six frosted tags.
- Tags are pill shaped: height `66kt` (min 30px), padding `0 36kt`, `max(12px, 29kt)`, Inter 450, milk.
- Each tag has a design centre (x, y), a desktop dot (dx, dy) in design-frame px, a mobile dot, and a reveal frame t:

| Tag | x, y | dot | mobile dot | t |
|---|---|---|---|---|
| Dark Cocoa | 330, 196 | 540, 322 | 470, 600 | 70 |
| Warm Pour | 222, 398 | 343, 478 | 560, 630 | 72 |
| Sea Salt | 206, 648 | 420, 616 | 650, 655 | 74 |
| Hot Fudge | 1012, 146 | 798, 226 | 850, 650 | 76 |
| Brown Butter | 1228, 356 | 1040, 440 | 960, 615 | 78 |
| Slow Drip | 1203, 638 | 1024, 612 | 1050, 575 | 80 |

- **Leader line (desktop):** from the tag pill's left or right edge (whichever faces the dot), at its vertical centre, straight to the dot. Convert the dot with `toScreen`.
- **Leader line (mobile):** from the top-centre of the tag straight up to its mobile dot.

### S4 (#b4 berry, #c4)

| Element | x, y | dot | mobile dot | t |
|---|---|---|---|---|
| Fresh Raspberry (frost tag) | 190, 222 | 392, 214 | 444, 244 | 104 |
| White Chocolate (frost tag) | 1226, 126 | 1008, 168 | 1012, 186 | 106 |
| Build Yours (link) | 166, 524 | none | none | 108 |
| See Menu (link) | 1312, 716 | none | none | 110 |

- **Build Yours:**
  - Green gradient pill, height `72kt`, padding `0 6kt 0 34kt`, gap `26kt`.
  - Text in `<em>` with normal style.
  - Then a `62kt` milk circle (min 26px) holding the pencil SVG at 45%, stroke 2: `M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4`.
- **See Menu:** a `#F4E7D6` pill, height `70kt`, gap `20kt`, ink text, followed by a chevron SVG `M9 5l7 7-7 7`, stroke 2.4, `22kt`.

## 7. Scroll timeline (the core)

- **Target:** `targetU = clamp(scrollY / (20·H/900), 0, 127)` in scroll units.
- **Playhead:** a critically damped spring follows the target: `OM = 7`, `a = OM²·d − 2·OM·vel`, `vel` capped at ±48 units/s. When `|d| < .02` and `|vel| < .5`, it snaps to the target. With `prefers-reduced-motion`, it jumps straight to the target.
- **Scroll units → reel frame:** piecewise linear `WARP`.
  ```
  WARP=[[0,7],[3,12],[11,14],[22,24],[24,26],[30,36],[42,41],[54,56],[58,61],[59,62],[71,95],[74,100],[83,107],[95,110],[108,126],[114,135],[127,141]]
  ```
- **Reel frame → clip frame:** a monotone cubic (Fritsch–Carlson) through `VMAP`.
  ```
  VMAP=[[7,1],[12,8],[14,20],[24,31],[26,32],[36,38],[41,51],[56,63],[61,66],[62,67],[95,75],[100,77],[107,85],[110,97],[126,110],[135,115],[141,129]]
  ```
- **Skip the repeated seam frames:** clip frames 12, 37, 50, 74, 99 and 112 are near-copies of the frame before them (MAGI-2 seams) and must never be shown, or the motion freezes for a frame and then jumps. Let REAL be frames 0–129 without them. For a clip frame r from VMAP, find j with REAL[j] ≤ r < REAL[j+1], set v = j + (r − REAL[j])/(REAL[j+1] − REAL[j]), and show REAL[round(v)]. This spreads each repeated frame’s time over its neighbours.
- **Section edges:** each edge comes from the reference reel, as `[reel frame, y on a 1006 px frame]` pairs. Normalise each so it runs from 900 (bottom) to 0 (top): `y' = max(0, (y − end)/(1006 − end)·900)`. Interpolate linearly.
  ```
  E2 (end 75): [26,1006],[29,982],[30,833],[31,771],[32,638],[33,568],[34,506],[35,400],[36,352],[37,308],[38,229],[39,195],[40,166],[41,113],[42,92],[43,75]
  E3 (end 58): [63,1006],[64,910],[65,780],[66,701],[67,614],[68,443],[69,373],[70,311],[71,214],[72,173],[73,142],[74,94],[75,72],[76,58]
  E4 (end 51): [94,1006],[95,939],[96,889],[97,819],[98,631],[99,530],[100,438],[101,291],[102,234],[103,181],[104,101],[105,67],[106,53],[107,51]
  ```
- **Layer offsets:** with `k = H/900`, `ty = [e2 − 900, e2 + e3 − 900, e3 + e4 − 900, e4]`. Background `#bN` and content `#cN` both get `translate3d(0, ty[N]·k px, 0)`. Each section rises in on its own curve, and the previous section is pushed up by the same amount, like a page scroll.
- **S2 reveals:**
  - Every `.fade` element (V, S, labels, pills, toggles) has `opacity = clamp((f − 40)/4, 0, 1)`.
  - The S2 words are split into one `<span>` per letter (a space becomes `\u00a0`).
  - Letter i of each side (left: "anilla" then "Bean"; right: "low" then "Churned") goes over `p = clamp((f − (40 + i))/3, 0, 1)`: `opacity = p`, `filter: blur((1 − p)·8 px)`, and `none` at 1. Both sides type together.
- **Tags:**
  - Each tag goes over `p = clamp((f − t)/4)`: `opacity = p`, `blur((1 − p)·10 px)`.
  - Its line draws over `q = clamp((f − t − 3)/4)`, using `stroke-dasharray = length` and `dashoffset = (1 − q)·length`. The line is hidden while `q = 0`.
  - The dot appears when `q = 1`.
  - Everything reverses on the way up.
- **Fixed UI colours:**
  - With `navY = 45/k`: the brand turns light when `e3 < navY`, and the right nav group when `e2 < navY` or `e3 < navY`.
  - The dashes turn light when `e3 < (H − 40)/k`.
- Recompute the per-frame styles only when the reel frame changes.

## 8. Video engine (keyed, scrubbed, no blending)

- **WebGL keyer:**
  - One quad positioned to the video rect. Premultiplied alpha, blend `ONE, ONE_MINUS_SRC_ALPHA`, clear to transparent.
  - Fragment shader:
    ```
    d = g − max(r,b);  a = 1 − smoothstep(.06, .32, d)
    a *= 1 − smoothstep(0, .05, g − r)·smoothstep(−.06, 0, b − r)        // removes grey haze
    g' = min(g, max(r,b)·.96, (r+b)/2 + .05)                              // spill
    out = vec4(rgb'·a, a)
    ```
- **Frame cache:**
  - A hidden muted video plays once. On each `requestVideoFrameCallback`, wrap it in a `VideoFrame`, file it as frame index `round(timestamp·25)`, draw it to a 1280×720 canvas and save a JPEG blob at quality .9.
  - Then seek to any missing frames, nearest to the wanted frame first (seek to `(i + .5)/25`).
  - Frames near the wanted frame are also turned into an ImageBitmap at once.
- **Second video:** until the needed frame is cached, a second video element seeks to it and is uploaded directly, if the wanted frame is still within 3.
- **Decode window:** `createImageBitmap(blob)` for 22 frames ahead and 6 behind in the scroll direction. At most 6 pending, keep at most 56 bitmaps, and close the farthest ones first (never within 24 of the current frame).
- **Show whole frames only:**
  - If the exact frame is decoded, upload it.
  - Else, if the shown frame is within 6, hold it.
  - Else, show the nearest decoded frame within 2.
  - Upload through one texture with `texSubImage2D` when the size is unchanged.
- **Poster:** upload the poster image until the first real frame arrives.
- **Render loop:** one `requestAnimationFrame` loop. It renders only when the playhead moves or something new is ready.
- **Resize:** run `layout()` on resize and from a ResizeObserver when the width changes. Recompute the units, spacer, video rect, canvas size and leader lines. After the fonts load, re-place the lines.

## 9. Load reveal

- `.js .rv{opacity:0; translate:0 22px}`. When `.ready` is added: `animation: 1s cubic-bezier(.16,1,.3,1) forwards` to `opacity:1; translate:0 0`, with delay `i·.08s + .1s`.
- The S1 order is: "Baked Daily" (i 0), "Midnight" (1), "Fudge" (2), "Order Now" (3).
- `.ready` is added when `document.fonts.ready` resolves, with a 1.5 s failsafe.

## 10. Mobile layout (`html.m`)

- **Nav:**
  - Height 64px, padding `0 16px`. Brand 18px; italic 15px, hidden below 441px wide. "Log In" is hidden.
  - Sign Up: height 36px, padding `0 16px`, 14px. Menu button 36px.
  - The menu panel sits at `top:70px; right:16px`.
- `.fg` clip-path inset is 60px.
- **S1:**
  - Giant word: centred (`left:50%`, `translateX(-50%)`), `bottom: .12·gs`, size `gs`, letter-spacing .06em.
  - "Baked Daily" at `left:24px`, my 0, `24s`.
  - h1 at `left:22px`, my 34, `52s`.
  - "Order Now" at `left:24px`, my 150, height `46s`, padding `0 28s`, `max(12px, 16s)`.
- **S2:**
  - Script initials `86s`; words `34s`.
  - Left column centred on 25%, right on 75%.
  - Left: V at `25% − 72s`, my −6. "anilla" and "Bean" at `25% − 34s`, my 22 and 56.
  - Right: S at `75% − 76s`, my −10. "low" at `75% − 30s`, my 22. "Churned" at `75% − 64s`, my 56.
  - Labels at my 112, `max(11px, 14s)`.
  - Pills at my 146, height `max(28px, 38s)`, padding `0 16s`, `max(11px, 13s)`.
  - Toggles at my 200, height `max(28px, 36s)`, halves `max(64px, 80s)`.
- **S3 and S4 tags:**
  - Two columns, centred at 27% and 73%. Rows at my 0, 64, 128 (S3) and 0, 64 (S4), measured from `--t3` and `--t4`.
  - Height `max(30px, 40s)`, padding `0 18s`, `max(12px, 15s)`.
  - Solid backgrounds instead of frosted: `#5B3A2B` (S3) and `#6E3A3F` (S4).
  - Build Yours height `44s`, circle `36s`. See Menu height `44s`, chevron `14s`.
- **Fixed UI:** dashes at `bottom:18px`, 20×3px, gap 8px. Chat at `right:14px; bottom:14px`, 44px.
- Minimum text 11px and touch targets at least 28px everywhere.

## 11. Reduced motion

`prefers-reduced-motion: reduce` turns off:
- the reveal animation (elements are shown at once),
- the colour transitions,
- the spring: the playhead jumps to the scroll target, and the video shows the matching frame directly.
