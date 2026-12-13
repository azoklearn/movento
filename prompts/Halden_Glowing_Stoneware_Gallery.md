# Halden. Glowing stoneware gallery: full recreation prompt

Build a single-screen, full-bleed e-commerce hero for a fictional ceramics studio called **Halden.** that sells hand-thrown stoneware vessels. The page never scrolls. A near-black stage shows a huge condensed serif wordmark "Halden." at the top centre, a dark frosted-glass navigation panel in the top-right corner, and a row of four photoreal stoneware vessels standing on an invisible floor along the bottom, each glowing softly amber from inside its mouth. The row loops forever and is dragged sideways with a grab cursor; when released it keeps gliding and slowly comes to rest. Clicking a vessel plays a cinematic product reveal: the vessel turns one full 360° on a real 3D turntable, the wordmark, nav and other vessels fade out, a very dark plaster alcove fades in behind it while the vessel glides on one curved path onto a dark-oak plinth, then a giant serif product name fades in at the bottom-left and a frosted product card fades in on the right with a "Close" pill top-right. While the product view is open, moving the mouse makes the room move away from the cursor in depth layers (the arch interior moves most, the wall less, the bench, plinth and vessel almost not at all). "Close" plays everything back in reverse and the vessel flies back into its slot in the row. Everything below must match exactly.

## 1. Media (all direct, public, CORS-enabled)

All images and videos are loaded with `crossOrigin = "anonymous"` because they are drawn into WebGL.

Base: `CDN = https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/`

Every still image is requested through the Higgsfield image proxy, built at runtime as:
`https://images.higgs.ai/?default=1&output=webp&url=<encodeURIComponent(original URL)>&w=<width>&q=90`
with `w = 1600` for vessel stills on desktop (`900` on phones) and `w = 2048` for the room (`1200` on phones).

### 1a. Vessels

Each vessel has (1) a still photo, front view, on a flat pure chroma-green background (#00FF00-ish, measured rgb(5,248,7)), the vessel fully visible with margin, and (2) a **Kling 3 Pro turntable clip**: 5.04 s, 24 fps (121 frames), H.264, no audio, same chroma-green background, the vessel standing in place and turning one full 360° around its vertical axis as one rigid object, starting and ending on the same front view.

| # | key | Product name | Price | Row height (frame px) | Row offset | Still (original URL = CDN + …) | Still size | Turntable clip (CDN + …) | Clip size |
|---|---|---|---|---|---|---|---|---|---|
| 1 | bottle | Sora Vase | £180 | 553 | 0 | `hf_20261128_094908_429bbe89-9629-4a3c-b0c3-ed0fc38936e4.png` | 1520×2688 | `hf_20261128_095048_96128d1f-a966-4828-9c71-2cc9b774946c.mp4` | 1080×1920 |
| 2 | moon | Ora Jar | £240 | 377 | 367 | `hf_20261128_094912_71a0174d-b10d-4155-a245-b1f02f96e34a.png` | 2048×2048 | `hf_20261128_095055_8408e735-c48b-4e72-b6cb-3f9b4566ddf7.mp4` | 1440×1440 |
| 3 | amphora | Vela Urn | £320 | 407 | 790 | `hf_20261128_094917_c15ce17c-37e9-4139-8934-804c1213126f.png` | 1744×2336 | `hf_20261128_095101_e87fd2c6-e204-4bc4-b16b-0b0f059637af.mp4` | 1080×1920 |
| 4 | bowl | Nami Bowl | £150 | 209 | 1162 | `hf_20261128_094921_2e786694-467d-40a9-82fd-e07c615615b8.png` | 2336×1744 | `hf_20261128_095106_5c61b6b0-b34d-4ce0-b443-c98c23094a41.mp4` | 1920×1080 |

What each vessel looks like:
1. **Sora Vase**: a tall, slender bottle vase in burnished terracotta orange, narrow neck, a warm amber glow inside the mouth.
2. **Ora Jar**: a wide round moon jar, cream stoneware with rust-brown iron speckles and a large dark rust patch on its right side, glowing amber inside its small mouth.
3. **Vela Urn**: a ribbed dark-brown amphora with two loop handles, tenmoku-style glaze pooling dark in the grooves, glowing inside the neck.
4. **Nami Bowl**: a low, wide pinched bowl-vase with a wavy rim, cream with rust drips, glowing inside.

Product copy for the card (each exactly 210 characters):
1. Sora: "Sora is thrown tall and slender from red terracotta, then burnished by hand until the clay holds a low sheen. Lit from inside, its narrow neck glows like a struck match: one stem, one candle, or nothing at all."
2. Ora: "Ora is thrown by hand from iron-flecked stoneware and fired twice, until the glaze runs like weather on stone. Set a candle inside and the rim wakes slowly: speckles warm, and the whole room settles into amber."
3. Vela: "Vela is ribbed with a wooden comb while the clay is still soft, then dipped in a tenmoku glaze that pools dark in every groove. Lit from within, each rib catches the light. Two loop handles, made to be carried."
4. Nami: "Nami is pinched from a single ball of clay, its rim left to wave the way the hand made it. Light a candle in its hollow and the waves throw soft shadows. A low bowl for fruit, keys or a small pool of lamplight."

### 1b. Room plate

`CDN + hf_20261128_094925_07a61229-fd7a-4660-a2ee-844051c3093d.png`, 1024×688. A very dark, moody plaster alcove with no text: deep charcoal-brown limewash wall, a tall dark arched niche left of centre (arch opening x 282–522, from the top edge down to y ≈ 575), a dried branch in a small black vase at the far left (x 0–195, y 80–380), a stone bench draped with a raw linen throw at the bottom-left (x 0–345, y 360–688), an empty dark-oak plinth right of centre (x 452–828, y 474–688, its top surface centre at plate pixel (627, 496)), a soft warm light spot on the plaster above the plinth, floor from y ≈ 560.

### 1c. Fonts (self-hosted latin woff2; the standalone file embeds them as base64)

- **Gloock 400** (Google Fonts, latin subset), used for the wordmark, nav links, product title and price. It is always drawn horizontally squeezed: every serif text sits in a `span.sq` with `display:inline-block; transform: scaleX(0.66); transform-origin: 0 50%; white-space: nowrap` (`--squeeze: .66`). This reproduces the very condensed high-contrast display serif of the design.
- **Inter 400–500** (Google Fonts variable, latin subset), used for the search label, superscripts, card copy, glaze labels and buttons.
- `@font-face { font-display: block }` for Gloock (preloaded), `swap` for Inter.

## 2. Page structure and layout

Root: `html, body { height:100%; overflow:hidden; background:#0b0a09; color:#f3e6da }`, `-webkit-font-smoothing:antialiased`.

`#stage` is `position:fixed; inset:0; overflow:hidden; touch-action:none; user-select:none; cursor:grab` (`grabbing` while dragging, `pointer` when hovering a vessel). Inside, in this stacking order:
1. `canvas#room`: full screen WebGL2 canvas for the room plate with depth parallax (opacity animated, starts 0, `pointer-events:none`).
2. `div#shadow`: the vessel's contact shadow, `border-radius:50%`, `background: radial-gradient(closest-side, rgba(0,0,0,.75), rgba(0,0,0,.35) 55%, rgba(0,0,0,0))`, opacity 0 by default.
3. `canvas#gl`: full screen WebGL2 canvas (premultipliedAlpha) that draws all vessels.
4. `h1#brand` "Halden.", then `nav#nav`, then `section#pdp` (title, card, Close), then a visually-hidden list of buttons (one per vessel, "Ora Jar, £240", that open it) for screen readers.

Units: `--u: min(100vw/1440, 100vh/900)` for the big type (a 1440×900 design frame), `--ui: clamp(.72px, 100vw/1440, 1.1px)` for UI chrome. Below, "N u" means `calc(N * var(--u))`, "N ui" means `calc(N * var(--ui))`.

### Desktop (landscape, width > 820px)

- **Wordmark** `#brand`: Gloock, `font-size: 178u`, `line-height:1`, `letter-spacing:-.01em`, centred (`left:50%; translateX(-50%)`), `top: 18u`; the squeeze origin is the centre. Colour #f3e6da.
- **Nav panel** `#nav`: `top 17ui; right 13ui; width 164ui; border-radius 18ui; padding 8ui 8ui 20ui; background rgba(30,22,17,.62); backdrop-filter: blur(18px) saturate(1.2)`.
  - Search row: height 30ui, padding 0 10ui, radius 12ui, background rgba(243,230,218,.05), Inter 13ui "Search" at 50% opacity on the left, a 13ui outline magnifier icon (circle r5 + handle, stroke 1.5) on the right.
  - Category list (Gloock 31ui, line-height 30.5ui, padding 0 10ui, margin-top 22ui): **New, Vessels, Tableware, Objects, Gifts**.
  - Account list (margin-top 30ui, padding-top 26ui, a 1px top border rgba(243,230,218,.12)): **Bag** with superscript "2", **Wishlist** with superscript "10", **Account**. Superscripts: Inter, `max(11px, 9ui)`, top-aligned, nudged down 2ui, 3ui left margin, counter-scaled `scaleX(1/.66)` so they are not squeezed.
  - Links fade to 60% opacity on hover (.25 s).
- **Vessel row** (in the WebGL canvas): scale `S = min(W/1440, H/900)`; each vessel is drawn with its object (not its image) exactly `h × S` tall, standing on the floor line `BASE = H − 93·S`. Horizontal centres are `(offset + 138)·S + scroll`, wrapped modulo a period of `1530·S`, and each vessel is drawn in three copies (k = 0, 1, 2 → x − P + k·P) so the row is endless. At scroll 0 the four centres are 138, 505, 928 and 1300 frame px: bottle at the far left, moon jar, amphora, and the bowl at the right edge (partly cut off at 1440×900, fully visible on wider shapes such as 1440×810).
- **Product title** `#pdp .title`: Gloock 222u, `left 30u; bottom 74u`, line-height 1. If the squeezed title would reach the vessel, its font size is scaled down so it ends 24·S px before the vessel's left edge.
- **Product card** `#card`: `right 15ui; top 50%; translateY(-50%); width 271ui; padding 26ui 25ui 25ui; radius 16ui; background rgba(22,16,12,.55); 1px border rgba(243,230,218,.09); backdrop-filter blur(16px)`.
  - Copy: Inter 13.4ui, line-height 1.63, rgba(243,230,218,.72).
  - Glaze row (margin-top 22ui, gap 22ui, Inter 500 13.4ui): two buttons each with a 13ui round dot: "Ember" (dot #e0a149, selected, full cream text) and "Ash" (dot #7d736c, 50% text). Clicking one selects it (aria-pressed) and nothing else.
  - Price: Gloock 46ui, squeezed, margin-top 26ui.
  - "Add to cart": pill, height 37ui, padding 0 18ui, background #fbf3ea, text #1a120d Inter 500 13.4ui, margin-top 22ui, scales to 1.04 on hover (.25 s).
- **Close** `#close`: pill top 18ui, right 15ui, height 38ui, padding 0 14ui, background rgba(22,16,12,.62), 1px border rgba(243,230,218,.1), blur(14px), Inter 500 13.4ui.

### Phones and portrait screens (`max-width:820px` or `orientation:portrait`)

- Wordmark top-left: `left: 16px + safe-area; top: 14px; font-size: clamp(58px, 17vw, 96px)`, squeeze origin left.
- Nav panel: top 14px, right 12px, width 124px, radius 14px, padding 6px 6px 14px; search 26px tall, 11px text; list padding 0 8px; categories margin-top 12px; account margin-top 14px, padding-top 12px; links Gloock 21px / 22px; superscripts 11px.
- Vessel scale `SI = min(H/900 × .74, W/520)`, floor line `BASE = H − max(56, H × .085)`.
- Product title top-left: `left 16px; top clamp(70px, 13vh, 120px); font-size clamp(66px, 19vw, 120px)`, fitted to `W − 32px`.
- Card becomes a bottom sheet: left/right 12px, bottom 12px + safe-area, padding 16px 18px, a 2-column grid (copy and glaze rows span both columns; price left, Add to cart right), copy 12px / 1.55, price 36px, button 36px tall 12px text.
- Close: top 14px, right 12px, 36px tall, 12px text.
- The room is centred horizontally at 61% (instead of 50%) so the plinth stays in view.

## 3. WebGL vessel rendering (chroma key)

One WebGL2 context on `#gl`, canvas size `W × H × min(devicePixelRatio, 2)`, blending `ONE, ONE_MINUS_SRC_ALPHA`. Each vessel is a single textured quad. The fragment shader keys green out:

```
vec4 key(vec4 c){ float d = c.g - max(c.r, c.b);
  float a = 1.0 - smoothstep(.10, .38, d);
  c.g = min(c.g, max(c.r, c.b) * .96);      // green spill clamp
  return vec4(c.rgb * a, a); }
```

Still textures use mipmaps (LINEAR_MIPMAP_LINEAR). **Object box**: for every source, the page draws a 160-px-wide copy into a 2D canvas and finds the bounding box of pixels where `g − max(r,b) < 60`; the quad is placed so that this box maps exactly onto the vessel's target rect (height `h × S`, width from the box's aspect). The quad is widened by 50% of the box width on each side and 2% top and bottom (clamped to the image) so turning handles are not clipped. This keeps the still and the turntable frames the same size and position even though their framings differ.

### Turntable frame cache (loaded after all stills)

For each vessel in row order, one hidden muted `<video playsinline>` plays its clip once at normal speed (`playbackRate = 1`, so every slot gets its own frame). On every `requestVideoFrameCallback`, the frame is drawn into a 2D canvas (height 640 px on desktop, 420 px on phones, width by aspect, capped at 1100 px) and uploaded with `texSubImage3D` into a `TEXTURE_2D_ARRAY` of **48 layers**; the layer index is `round(mediaTime / duration × 48) % 48`. When the clip ends, every empty layer points to its nearest filled neighbour. If a pass caught no frames it retries up to 5 times (1.5 s × attempt delay); a 20 s timeout ends a pass. During the spin the shader blends two neighbouring layers (`mix(layerA, layerB, fract)`), each keyed. The object box of layer 0 is measured separately and used while spinning. A vessel whose cache is not ready simply skips the spin.

## 4. Load sequence

Once all four stills are loaded, the wordmark, nav and row fade in together over 1 s with a cubic ease-out (`1 − (1−x)³`); the vessels also rise 40·SI px into place during that second.

## 5. Row interaction

- **Drag** (pointer events with pointer capture): the row follows the pointer 1:1 horizontally. Velocity is smoothed as `vel = vel·0.6 + (dx/dt)·0.4`. On release, if the pointer was still for more than 80 ms the velocity is zeroed; otherwise the row keeps gliding: `scroll += vel·dt; vel *= exp(−dt / 0.38)` until |vel| < 1 px/s (the reel's glide constant was 0.26 s, softened to 0.38 s).
- **Click** = pointer up with less than 6 px of movement over a vessel's rect → open that vessel.
- **Mouse wheel / trackpad** (added): the larger of deltaX/deltaY moves a scroll target (`target −= delta`, lines × 32), and the row eases to it with `1 − exp(−dt/0.16)` per frame.
- **Keyboard**: ← / → move the target by 380·SI px; Enter opens the vessel nearest the screen centre; Escape closes.
- Hovering a vessel shows the pointer cursor.

## 6. Open sequence (timeline in seconds, all driven by one rAF clock)

| Segment | Start → end | What happens | Easing |
|---|---|---|---|
| spin | 0 → 0.8 | the clicked vessel turns one full 360° in place from the cached frames | sine in-out on the turn fraction |
| ui | 0.8 → 1.2 | wordmark, nav and all other vessels fade from 1 to 0 (the nav is hidden below 2%) | cubic out |
| room | 1.0 → 1.55 | `#room` fades 0 → 1 | sine in-out |
| fly | 1.05 → 1.8 | the vessel moves from its row rect to its plinth rect | see below |
| title | 1.8 → 2.2 | product title fades in and rises from 18·S px below | cubic out |
| card | 2.05 → 2.6 | card and Close fade in | cubic out |

**Fly path** (one continuous move, no second leg): x eases with cubic in-out over 1.05–1.75 s, y with cubic in-out over 1.05–1.8 s, size with cubic in-out over 1.09–1.8 s, and the vessel lifts above that path by `sin(π·f^0.8)^1.4 × 62·S` px (f = fly progress), so it rises, arcs and settles down onto the plinth.

**Plinth rect**: the room plate is mapped like `object-fit: cover` but scaled by an extra **1.05** overscan: `sc = max(W/1024, H/688) × 1.05`, offset `x = (W − 1024·sc) × 0.5` (0.61 on phones), `y = (H − 688·sc) × 0.5`. The vessel's bottom-centre lands on plate pixel (627, 496); its height is `213·sc × (h / 377)`, so the moon jar is 213 plate px tall and every vessel keeps its row proportions.

**Contact shadow**: once landed, `#shadow` sits under the vessel: left = x + 6% of width, top = bottom − 5% of width, width 88% of the vessel, height 10% of its width; opacity = room opacity × (progress of 1.55→1.8 s)².

**Close** (button, Escape): the timeline runs backwards from its current point down to 0.8 s at 1.15× speed (no spin back), and the vessel flies back to the nearest copy of its slot in the row. Then the row is interactive again. While opening or closing, all row input is ignored.

Reduced motion (`prefers-reduced-motion: reduce`): no spin, the sequence jumps straight to its end state, no parallax and no CSS transitions.

## 7. Room depth parallax (product view, mouse only)

Measured on the reference: while the product view is open, the scene moves away from the cursor, and layers farther back move more. Per pixel of cursor offset from the screen centre: far layer 0.040 px horizontally and 0.028 px vertically; wall about 0.023; front furniture 0.005; the product almost 0.

- `#room` is its own WebGL2 canvas. A **depth map** of the plate is drawn at 512×344 in a 2D canvas (plate coordinates × 0.5), red channel = depth: wall 0.55 everywhere; arch interior 1.0 (polygon from (282, 575) up to (282, 95), quadratic curves through (285, 0)→(400, −2) and (518, 0)→(522, 95), down to (522, 575)); floor a vertical gradient from 0.40 at y 560 to 0.14 at y 688; branch and vase rect (0, 80, 195, 300) at 0.36; bench and throw polygon (0,360) (285,368) (345,395) (345,688) (0,688) at 0.12; plinth rect (452, 474, 376, 214) at 0.12. The map is then blurred by 5 px so layer edges stretch softly.
- Cursor: `target = (clientX − W/2, clientY − H/2)` on every mouse `pointermove` (touch is ignored); leaving the document recentres it. It is smoothed per frame with `1 − exp(−dt / 0.07)`.
- Depth-1 shift in screen px: `shift = (−0.040 × x, −0.028 × y)`.
- Fragment shader, for each screen pixel `px`: `uv(p) = (p − offset) / sc / (1024, 688)`; `d = depth(uv(px))`, then twice more `d = depth(uv(px − shift·d))` (fixed-point refinement), and the colour is `plate(uv(px − shift·d))`. Opaque output; the canvas's CSS opacity is the room fade.
- The vessel and its shadow move with the plinth layer: offset `shift × 0.12 × room opacity`.
- The 1.05 overscan leaves at least 36 px of picture beyond each edge at 1440 px wide, more than the largest shift (about 29 px), so no edge ever shows.

## 8. Accessibility and states

- `#pdp` has `aria-live="polite"` and `aria-hidden="true"` while the row is shown; the card is `role="dialog"` labelled by the title; focus moves to Close when the view finishes opening.
- Card and Close only receive pointer events while open or opening (`.open` on the stage).
- Nothing from the product view is visible or clickable in the row state; nothing from the row is visible in the product view.
