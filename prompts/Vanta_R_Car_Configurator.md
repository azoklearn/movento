# VANTA R: four-step sports-car configurator with circle-reveal transitions

Give me the superdetailed exact prompt to recreate this page exactly as it is, including the correct asset URL, all elements, animations, and fonts.

Build a single-file, full-screen **car configurator** for a fictional crimson track coupe called **VANTA R**. The page never scrolls like a document. It is one fixed viewport with four configuration steps, and each step change is a scripted camera or mask transition:

1. **Colours:** a side view of the car on a blackish stage, with a colour row underneath (Crimson, Ember, Carbon, Bone). Picking a colour reveals the newly painted car (and its own stage tint) inside a circle that grows from the car's centre.
2. **Wheels:** the camera zooms 2.23× onto the rear wheel, which then spins and slows. Three wheel cards appear on the right. Picking a wheel spins the old rim into a motion blur and lands the new one.
3. **Interior:** a circle opens on the rear wheel hub and floods the screen with a cabin photo that zooms from about 3× down to 1×. Five material cards appear along the bottom. Picking a material cuts to a close-up and grows the new trim out of a dot.
4. **Finish:** a pale summary panel wipes in from the right with a top-down view of the car sliding in and four spec cards. Going back wipes the dark scene in from the right.

**How the user moves between steps:**
- The tabs (Colours, Wheels, Interior, Finish) and the "Next step" button are the **only** way to change step.
- Mouse wheel, touch swipe and the arrow keys only step through the options of the current step, and stop at the first and last option.
- Clicking an option only previews it. Nothing ever auto-advances.

Use plain HTML, CSS and JS in one `index.html`, with no libraries. Every animation runs on a `requestAnimationFrame` tween helper using `performance.now()`.

---

## 1. Fonts

- **Inter**, variable, weights 300, 400, 500 and 600, used for everything: `font-family:Inter,system-ui,sans-serif; -webkit-font-smoothing:antialiased`.
  - Google Fonts: `https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap`
  - Direct woff2 (latin, variable): `https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2`
- The standalone file embeds that woff2 as base64 in one `@font-face` rule with `font-weight:100 900; font-display:swap`.

## 2. Assets (all direct Higgsfield results, never re-hosted)

Every image is loaded through the images.higgs.ai resizer, in the form `https://images.higgs.ai/?default=1&output=webp&url=<encodeURIComponent(result URL)>&w=<width>&q=85`. That host answers with `Access-Control-Allow-Origin: *`, so images loaded with `crossOrigin="anonymous"` can be read back from a canvas.

| Key | Result URL | Loaded at `w=` | Size | Content |
|---|---|---|---|---|
| side crimson | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062437_2a8444f8-f6f6-4207-8a98-89a8abfe8f20.png` | 3840 | 3840×2160 | pure side profile, nose left, deep crimson metallic, near-black stage `#080606` |
| side ember | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062536_f2ef62ae-678c-4bbe-8709-72a2b92d65c3.png` | 3840 | 3840×2160 | same car and framing, burnt orange-copper |
| side carbon | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062537_5960ed82-0103-42e9-b21f-70447b19c036.png` | 3840 | 3840×2160 | same, dark graphite grey |
| side bone | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062538_dc38f3f7-adb0-4614-844f-1db89777eb04.png` | 3840 | 3840×2160 | same, warm off-white pearl |
| top crimson | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062439_5628c6a1-be6d-4042-9ca3-4f1740da7b18.png` | 2000 | 2688×1520 source | top-down view, nose left, on pale `#f2eeed` |
| top ember | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062540_a7c18593-44fc-4826-bdd9-86bdebb7ad04.png` | 2000 | 2688×1520 source | same, ember |
| top carbon | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062541_875bfe39-024f-403d-82c6-c86fe4100f11.png` | 2000 | 2688×1520 source | same, carbon |
| top bone | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062543_baee512f-6629-4405-a392-60c2748f8b08.png` | 2000 | 2688×1520 source | same, bone |
| interior 1 carbon | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062440_a0501d36-5f4e-4989-a442-0e135e3a190c.png` | 2688 | 2688×1520 | cabin, two carbon racing buckets, near black-and-white with red stitching |
| interior 2 leather | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062544_3b1ec3d5-5f77-4a44-b066-60c164b2b966.png` | 2688 | 2688×1520 | same cabin, perforated black leather |
| interior 3 alcantara | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062546_1bcd073a-21dc-4136-8987-3b376b5aa645.png` | 2688 | 2688×1520 | same, charcoal Alcantara with red stripes |
| interior 4 nappa | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062625_5d775aee-fd95-44ed-9bb3-0bcf480e6b33.png` | 2688 | 2688×1520 | same, diamond-quilted black Nappa |
| interior 5 mix | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062627_143b26f2-346a-4e17-8b67-9cfb8f01bcd0.png` | 2688 | 2688×1520 | same, leather bolsters with Alcantara centres |
| wheel sheet | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062442_a369c22f-07bd-424c-9224-afc99d191f94.png` | 2688 | 2688×1152 | three wheels in flat side view on near-black: Aero Spoke (gunmetal 5 double-spoke), Track Mesh (black cross-mesh, gold centre lock), Turbine (gloss black blades); all with red calipers |

The top views and interiors are used as they are, as `<img>` src. Everything else is **made in the browser at load time** from these originals, into canvases turned into blob URLs (`canvas.toBlob`).

**Side views** (one canvas per paint, full resolution):
- Draw the image, then pass every R, G and B value through the lookup `round((v − 10) × 255 / 245)`, clamped to 0–255. This levels clip makes the stage behind the car pure black.
- Export as JPEG at quality 0.92.

**Wheel layers.** The wheel hubs on the sheet are at (477,545), (1343,535) and (2200,525). For each wheel:
- Crop a 680×680 square centred on the hub (half 340).
- Compute a *redness* value per pixel: `clamp((R − 1.5·max(G,B) − 25) / 40, 0, 1)`.
- Grow it with a 7×7 max filter, where each neighbour is weighted by `1 − 0.12·max(|dx|,|dy|)`.
- Make a round alpha: `clamp((330 − distance from centre) / 6, 0, 1)`.
- Output two layers:
  - **Rotating rim:** each pixel is blended toward the dark disc grey rgb(34,33,34) by the grown redness, with alpha = the round alpha. This removes the red caliper from the layer that spins.
  - **Static caliper:** the original pixels, with alpha = round alpha × grown redness.
- Export both as WebP at quality 0.9.

**Wheel thumbnails:**
- Crop 780×780 around the same hub.
- Set alpha = `clamp((382 − distance from centre) / 4, 0, 1)`.
- Scale to 300×300 with `imageSmoothingQuality:'high'` and export as WebP.

**Material swatches:**
- From each interior image, take the 700×700 square at (380,560) (scaled by naturalWidth / 2688).
- Draw it to 240×240.

The page stays at `opacity:0` until `document.fonts.ready` and this asset build have both finished and every processed `<img>` has `decode()`d.

## 3. Colours and tokens

| Token | Value | Use |
|---|---|---|
| `--stage` | `#070505` | page and default stage |
| `--bar` | `#2a2525` | dark tab bar |
| `--card` | `#342c2c` | wheel and material cards |
| `--text` | `#fff` | |
| `--muted` | `#a89c9c` | numbers, subtitles, inactive ticker names |
| `--accent` | `#c42a2a` | Next step outline and text, selected card titles, the orange-red arrow |
| `--light` | `#f0ece9` | active pill, selected cards, summary panel bg |
| `--ltext` | `#342c2c` | summary text |
| `--lbar` | `#e4dfdc` | light tab bar |
| `--lcard` | `#f6f3f1` | spec cards |
| `--lline` | `#dcd5d1` | spec card border |
| Interior bg | `#0b0a0a` | behind the cabin photo |
| Dip disc | `#050404` | dark disc behind the rims during a wheel swap |

**Paints:**

| Paint | Ticker dot | Stage tone (layer background) |
|---|---|---|
| Crimson | `#b3171d` | `#1a0809` |
| Ember | `#5a2a1e` | `#1c0e08` |
| Carbon | `#3a3838` | `#111214` |
| Bone | `#b2aba3` | `#27231f` |

- Each car image sits on its paint's stage tone with `mix-blend-mode:screen`, inside a layer with `isolation:isolate`. The pure-black stage of the image therefore disappears into the tone.
- The car image also gets two intersected linear-gradient masks: horizontal transparent→black 0–5% and 95–100%, vertical 0–24% and 82–100%. This feathers away any box edge.

## 4. Page structure

- `#app`: fixed, inset 0, `overflow:clip`, `opacity:0` with `transition:opacity .7s ease`. `.ready` sets it to 1.
- **`#dark`**, the dark scene, full screen. It holds:
  - **Header** (`header.dark`): absolute, top 0, height 100 px, flex, `align-items:center`, padding `0 42px 0 52px`, gap 28 px, z-index 20.
    - Brand **"VANTA R"**: 20 px, weight 300, letter-spacing .2em, width 150 px.
    - Tab bar: background `#2a2525`, height 44 px, `flex:0 1 724px`. Six equal tabs: Power, Aero, Colours, Wheels, Interior, Finish. Text 11 px weight 400 `#e8e2e0`; the active tab is `#1c1717` with a `.45s` colour transition. Power and Aero are inactive decoration (`cursor:default`).
    - Sliding pill: absolute, full height, background `#f0ece9`, behind the active tab.
    - Price **"$ 189,000"**: 24 px weight 300, letter-spacing −.01em, `margin-left:auto`.
    - **"Next step →"** button: height 44 px, padding 0 30 px, 1 px `--accent` border, accent text 12 px weight 500, a 12 px arrow icon. Hover sets opacity .55.
  - **`#world`**, the camera layer (`transform-origin:0 0`). It holds `#layers` (four paint layers, each with one `.carbox` holding the side image) and `#rimbox` (a `.carbox` at z-index 5 holding two wheel **slots**, front and rear).
    - Each slot holds a `.dip` disc (inset 2%, round, `#050404`, opacity 0) and three `.rs` stacks. Each `.rs` holds the rotating rim `<img class="rim">` and the static `<img class="cal">` on top. Only the selected wheel's stack is at opacity 1.
  - **`#ticker`**, the colour row: absolute, full width, height 110 px, z-index 5. The `#track` inside slides horizontally.
    - Each item `.tk` is 200 px wide and centred on its x (`margin-left:-100px`). It holds a number "01–04" (16 px weight 300 muted), the name (22 px weight 400, white when centred, `#a89c9c` otherwise) and a 24 px round dot in the paint colour (`margin-top:14px`).
    - Items 1–3 have a 1 px × 58 px `#2a2424` separator 21 px to their right.
  - **`#arrow`:** a 28 px orange-red arrow icon (`→`, stroke 1.6) that follows the pointer (see interactions). `pointer-events:none`, z-index 25.
  - **`#wheelCards`:** a column of three cards, `pointer-events:none` on the container, z-index 6.
    - Each `.wc` is a 365×137 button, background `#342c2c`, padding 0 24 px, `opacity:0`.
    - Content: the title "01 Aero Spoke" / "02 Track Mesh" / "03 Turbine" (17 px; the number in weight 300 muted, 8 px gap), the subtitle "Forged Aluminium" (13 px weight 300 muted, indented 30 px), and the 96 px wheel thumbnail on the right.
    - Selected card: background `#f0ece9`, title and number in accent, subtitle `#b8aca8`. Background and colour transition `.4s ease-out`. Hover: `filter:brightness(.9)`.
  - **`#interior`:** absolute, inset 0, z-index 4, background `#0b0a0a`, `clip-path:circle(0px …)`.
    - It holds `#frame` with five `.shot` layers, each an `<img>` with `object-fit:cover`.
  - **`#matCards`:** a row of five cards at right 56 px, bottom 28 px, gap 20 px, z-index 6.
    - Each `.mc` is a 210×160 button, background `#342c2c`, padding 18 px 20 px, opacity 0.
    - Title, 14 px with line-height 1.3, on two lines:
      - "01 Carbon Fibre / Racing Buckets"
      - "02 Leather / Sport Seats"
      - "03 Alcantara / Track Package"
      - "04 Nappa Leather / Luxury Seats"
      - "05 Leather + Alcantara / Performance Trim"
    - Under the title, a 70 px swatch strip of two halves, both using the material's swatch as background:
      - left half: `background-size:200%`, position 0 0
      - right half: `background-size:320%`, position 100% 60%, `brightness(.75)`
    - Selected card: background `#f0ece9`, title in accent, `.35s` transitions.
- **`#light`**, the Finish panel: absolute, inset 0, z-index 30, background `#f0ece9`, `clip-path:inset(0 0 0 100%)` (hidden off the right edge).
  - **Light header:** the same markup. Tab bar `#e4dfdc` with tab text `#6e6461`. The pill is `#121010` with white active text. The button reads **"Checkout →"** with an accent background and white text. Clicking it confirms the build without leaving the page: the label becomes "Build saved ✓" for 1.8 s (announced through an `aria-live="polite"` region), then returns to "Checkout →". Connect a real checkout there.
  - **`#topbox`:** four stacked top-view images. Only the chosen paint shows (opacity 1). They are feathered with `radial-gradient(closest-side,#000 88%,transparent 100%)`.
  - **`#specs`:** a two-column grid with a 16 px gap. Each card: 1 px `#dcd5d1` border, background `#f6f3f1`, padding 20 px 20 px 18 px, min-height 100 px. Labels are 9 px uppercase with letter-spacing .12em, `#8c827f`, weight 500. Values are 16 px.
    - **Range:** 620 km, with "(est.)" 12 px weight 300 `#a89e9b`.
    - **Upgrades:** Track Handling Package, with "+15 hp / −20 kg".
    - **Colour:** the paint name and a 22 px dot.
    - **Wheels:** the wheel name and the 66 px thumbnail on the right.
    - **Interior:** spans two columns; the full material name and a 70×50 swatch pair on the right.

## 5. Layout maths (recomputed on resize)

The side images are 3840×2160. Their geometry is:
- car spans x 230 to 3526, car centre (1878, 1104), wheel bottoms at y 1601
- hubs at (903,1333) front and (2920,1333) rear (the car faces left)
- rim radius 220; slot disc radius 220 × 340/322

Variables: `vw`, `vh`, `mob = vw ≤ 600`, `tab = vw ≤ 1100`, and `hdr` = bottom of the dark header.

**Car (side view):**
- `carW` = 0.55·vw on desktop, 0.8·vw on tablet, 0.94·vw on mobile. It is capped at `avail × 3296 / 961`, where `avail` = 0.42·vh on desktop, 0.34·vh on tablet, 0.36·vh on mobile.
- `k = carW / 3296`. The image box is 3840k × 2160k.
- Car centre y: 0.46·vh on desktop, `hdr + 0.43·(vh − hdr)` on tablet, `hdr + 0.38·(vh − hdr)` on mobile.
- Box left = `vw/2 − 1878k`; box top = `cy − 1104k`.
- Both `.carbox` elements (paint layers and rimbox) get this box. Each slot is placed in % of the box around its hub, with diameter `2 × discR`.

**Camera:** `#world` transform = `translate(ox,oy) scale(s) translate(−ox,−oy)`.
- `s = 1 + 1.23·zoom + push`.
- `oy` = screen y of the wheel bottoms (`top + 1601k`), so the ground line stays pinned.
- `ox = (2.23·hubX − target) / 1.23`, where `hubX` = the rear hub's screen x and `target` = 0.36·vw on desktop or 0.5·vw on tablet/mobile. At full zoom, the rear hub lands on that x.

**Ticker:**
- Top = `vh·0.57 + max(0, oy − 0.57·vh) + 40` on desktop, `oy + 70` on tablet, `oy + 60` on mobile. It is capped at `vh − 130` (mobile `vh − 110`).
- Item spacing is 242 px (mobile 130). `#track` translateX = `vw/2 − tickerPos × spacing`.
- Each item's distance from centre `d = min(1, |i − tickerPos|)` sets opacity `1 → 0.38` and scale `1 → 0.86`.

**Wheel cards:**
- Desktop: right 40 px, top `max(hdr + 20, 0.5·vh − 176)`.
- Tablet: a row at left/right 28 px, bottom 28 px.
- Mobile: left/right 16 px, bottom 18 px.

**Summary:**
- Desktop: car width 0.41·vw, centred at (0.305·vw, 0.56·vh). Specs are 0.37·vw wide, right-aligned with a 0.038·vw margin, centred on 0.56·vh.
- Tablet: car width `min(0.7·vw, vh − hdr)` (mobile 0.86·vw), centred horizontally at `hdr + 0.24·(vh − hdr) + 10` (mobile 0.2). Specs sit below the car, max 640 px wide, and the panel scrolls (`overflow-y:auto`).
- Top-image box width = `carW / ((2476 − 208)/2688)`, height = width × 1131/2000. It is centred so the car's centre sits on `cx`; the slide offset is described in section 6.

## 6. Interactions and transitions (all timings measured from the reference reel)

**Eases:**
- `outCubic`, `inOutCubic`, `inOutQuart`
- ticker: `cubic-bezier(.6,0,.2,1)`
- wipe: a measured table of normalised time → progress, linear between points: (0,0) (.03,.03) (.086,.26) (.157,.53) (.229,.68) (.3,.77) (.371,.85) (.443,.895) (.57,.945) (.72,.975) (1,1)

**Circle radii:** each reveal uses a radius table measured in reel pixels (reel screen 533×343). The radius is interpolated in **log space** between points, then scaled to the screen.

**Request queue:**
- Every action is a request (`step`, `colour`, `wheel`, `mat`, `scroll`).
- While one runs, the newest request waits, one deep. It runs as soon as the current one ends. Requests are never dropped.

**Colour change** (ticker click, arrow click, scroll, ←/→ keys; Colours step only):
- The arrow cursor ghosts: its opacity multiplier is `1 − 0.75·sin(π·t)` over 0.55 s, starting at 0.05 s.
- The ticker glides from the old to the new index over 0.62 s with the ticker ease.
- 0.1 s after the start, the new paint layer is put on top. A `clip-path:circle()` centred on (vw/2, car centre y) grows over 0.53 s through the radius table (0 s, 15), (0.25 s, 64), (0.53 s, 316). Screen radius = table ÷ 316 × the distance to the farthest viewport corner.
- When it finishes, the clip is removed and the old layer hidden.

**Arrow cursor** (Colours step only; hidden on mobile):
- An orange-red arrow rides beside the pointer at offset (+16, +14).
- Each frame it eases toward the pointer by 0.22 of the gap. Its rotation eases (×0.18) to 180° when the pointer is in the left half of the screen, and 0° in the right half.
- Its visibility eases (×0.12) to 0 outside the Colours step.
- Clicking the dark stage (not the header, ticker or a button) steps the colour −1 in the left half and +1 in the right half.
- The native cursor is always visible (pointer cursor on the stage).

**Colours → Wheels:**
- Pill slides to Wheels, 0.6 s outCubic.
- Ticker fades out, 0.6 s.
- Zoom from 0 to 1 over 1.25 s inOutQuart, starting at 0.6 s.
- Wheel cards fade in: 0.5 s outCubic each, starting at 0.71 s, staggered 0 / 0.1 / 0.17 s.
- At 1.58 s the selected rim starts its **landing spin**, counter-clockwise: angle `t < 0.3 ? 95t²/0.6 : 14.25 + 95(t − 0.3) − 95(t − 0.3)²/5.8` over 3.2 s, about 152° in total. The calipers stay still.

**Wheels → Colours:** cards fade out (stagger 0.2 / 0.13 / 0), zoom back over 1.25 s inOutQuart after 0.25 s, then the ticker fades in over 0.6 s.

**Wheel change** (card click or scroll; Wheels step only):
- The card highlight switches at once.
- After 0.12 s, the old rim spins up from its angle at 1400°/s² for 0.22 s. Over the same time its rim gets `blur(0 → 3.2·b px) brightness(1 → 0.3)` and its stack fades out after 60% of that time. `b` = on-screen wheel scale ÷ 0.55.
- Each slot's dark `.dip` disc pulses to 0.85 opacity on `sin(π·t)` over 0.36 s, starting at 0.05 s.
- The new rim starts at 0.17 s, already turned 210° (1400 × 0.3 / 2). It decelerates linearly to 0° over 0.3 s, with `blur(3.2·b → 0)` and `brightness(0.3 → 1)`, and fades in over the first 25%. Its calipers brighten in step. It ends perfectly still.

**Wheels → Interior:**
- Wheel cards fade out (stagger 0 / 0.13 / 0.2, 0.5 s). Pill slides to Interior after 0.1 s.
- The camera pushes in: `push` goes 0 → 0.22 over 1.3 s outCubic.
- At 0.42 s, a disc opens **on the rear hub** (its live screen position) with the radius table, in reel px with rim = 25: (0,9) (.07,14) (.15,19) (.22,25) (.28,29) (.37,38) (.43,62) (.52,110) (.58,200) (.65,330).
  - Screen radius = value ÷ 25 × the rim's on-screen radius (220 · k · camera scale), capped at 1.2 × the viewport diagonal.
  - Inside the disc, `#frame` is scaled by `max(1, 330 / value)^0.45` around the hub (about 3.2× at the start, 1× at the end).
- Then the clip is removed and the frame settles from 1.02 to 1 in 0.2 s outCubic.
- Material cards fade in, 0.2 s each, from 0.5 s, staggered 0.075 s.

**Interior → Wheels:** the same disc curve in reverse (it shrinks to 0 over the last 15%). The push returns to 0 over 1.1 s inOutCubic after 0.3 s; material cards fade out in reverse order; wheel cards fade back in.

**Material change** (card click or scroll; Interior step only):
- The card highlight switches at once.
- At 0.13 s, all shots hard-cut to the next close-up framing, cycling between scale 1.55 at (28%, 38%) and scale 1.45 at (72%, 62%). Framing 0 (scale 1, centred) is used only when the interior first opens.
- The new shot goes on top with `circle(0)` at the centre. At 0.36 s it grows over 0.99 s through the radius table (0,2.6) (.15,5) (.22,9) (.3,14) (.39,21) (.45,28) (.54,40) (.62,57) (.69,80) (.77,130) (.84,190) (.92,260) (.99,350). Screen radius = value ÷ 316 × the half-diagonal.

**To Finish** (from any step):
- The summary is rendered: spec values, the paint's top view, and the thumbnail and swatch for the current wheel and material.
- Pill slides to Finish (0.6 s, after 0.05 s).
- `#light` clip goes from `inset(0 0 0 100%)` to `inset(0 0 0 0)` over 1.4 s with the wipe ease.
- At the same time the top-view car slides in from `slide` px to the left of its place (slide = 0.3125·vw, tablet 0.16·vw), over 1.8 s outCubic.
- The dot, thumbnail and swatch fade in over 0.3 s, after 0.45 s.
- The step counts as Finish 0.4 s after the wipe ends.

**Back from Finish** (Colours, Wheels or Interior tab):
- The dark scene is set straight to that step's state.
- `#light` clip goes from `inset(0 0% 0 0)` to `inset(0 100% 0 0)` over 1.4 s with the wipe ease, so the dark panel wipes in from the right edge.
- At the same time `#world`, `#ticker`, `#wheelCards`, `#interior` and `#matCards` slide from `translate: slide 0` to 0 over 1.8 s outCubic.

**Scroll, swipe and keys:**
- One step per wheel gesture. A new gesture is any of: 180 ms of quiet, a direction change, or a push of at least 12 that is 1.6× stronger than the last event and comes at least 250 ms after the gesture started.
- Steps are at least 1.1 s apart. A gesture made too early or mid-transition is queued, one deep, and fires as soon as allowed.
- Touch: a vertical swipe of 50 px or more (more vertical than 1.2 × horizontal) is one step.
- Keys: ArrowDown / PageDown / Space go to the next option; ArrowUp / PageUp to the previous one; ←/→ change the colour in the Colours step.
- Steps stay inside the current section. In Finish on tablet and mobile, the wheel scrolls the summary panel natively.

**Load:** the dark Colours step with Crimson. The page fades in over 0.7 s once fonts and the processed images are ready.

## 7. Tablet (≤ 1100 px) and mobile (≤ 600 px)

**Tablet:**
- Header wraps: padding 22 px 28 px 0, gaps 14 px / 20 px. Brand flexes; price 20 px; Next button 40 px tall with padding 0 20 px.
- The tab bar drops to its own full-width row, 40 px tall.
- Wheel cards become a row of three: 14 px padding, thumbnail (72 px) on top, text below.
- Material cards are 190×150 and scroll horizontally in a strip at left/right 28 px, bottom 24 px.

**Mobile:**
- Header padding 16 px; brand 16 px; price 17 px; Next button 36 px tall with padding 0 14 px and 11 px text; tab bar 36 px, tab text 10 px.
- The arrow cursor is hidden; tapping either half of the stage still steps the colour.
- Ticker items 130 px wide (names 18 px, numbers 13 px, dots 20 px, separators at −1 px).
- Wheel cards: 10 px padding, 58 px thumbnails, titles 13 px, subtitles 10 px.
- Material cards 150×130 (titles 12 px, swatches 54 px), at left/right 16 px, bottom 18 px, gap 10 px.
- Spec grid gap 10 px; cards 14 px padding, min-height 86 px; values 14 px; thumbnails 50 px.

## 8. Acceptance checklist

- No element is loaded from a local path. Every image comes from the images.higgs.ai links above, and all processing happens in canvas at load.
- The car side views show no box edge and no grey stage rectangle. Each paint has its own stage tone.
- The colour circle starts as a small dot at the car centre and covers the screen in 0.53 s. The ticker glides with it.
- The rear wheel spins and slows after the zoom lands. A newly picked wheel blurs in and stops dead. The red calipers never rotate.
- The interior disc grows from the hub with the cabin zoomed inside. Material picks cut to a close-up and grow from a dot.
- Finish wipes in from the right with the car sliding in. Going back wipes the dark scene in from the right with its content sliding.
- Scroll never changes the tab. Tabs and Next step are the only step changes. Option clicks only preview.
- Desktop 1440×900, tablet 768×1024 and mobile 390×844 all show every element without overlap.