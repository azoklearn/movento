# Qasr — Lantern Arcade Hero: exact recreation prompt

Build a single-screen, full-viewport hero for "Qasr", a fictional desert oasis retreat. The page is one dark night scene: a rose-sandstone arcade standing in front of a painted desert sky, with a hooded stone guardian on a stepped plinth in the centre arch and a still oasis pool along the bottom. At rest the whole scene is almost black. The visitor's cursor is a lantern: a soft circle of light that glides after the pointer and reveals the full-colour scene underneath. While the light moves, the scene's three layers slide horizontally at different speeds and in different directions (parallax), so new parts of the sky appear between the pillars. There is no headline, no paragraph and no button; the only UI is a six-word italic navigation and a script "Q" monogram. The page never scrolls.

Recreate it exactly as specified below: one HTML file, inline CSS and inline JavaScript, no frameworks, no libraries.

## 1. Assets (use these exact URLs)

All three images are direct Higgsfield results served through the images.higgs.ai WebP proxy. Every lit and dark layer uses the same image; the dark versions are made with CSS filters.

| Layer | What it shows | Source size | URL |
|---|---|---|---|
| Sky | One continuous wide painted landscape, no architecture: deep navy night sky with small stars and a thin crescent moon (upper right of centre), soft rose-pink clouds low near the horizon, plum-rose canyon cliffs at the far left and right, flat mesas in the distance, a still lake reflecting it all along the bottom. Opaque. | 2688 × 1152 | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_092842_21c23a83-852d-488c-be8e-09434b6bc970.png&w=2688&q=85 |
| Arcade | Transparent cutout: rose-sandstone arcade with square carved columns, Corinthian-style capitals, round arches, two carved rosette roundels, a deep cornice band with a carved frieze across the top, a stone ledge, sandy banks with rocks and dry shrubs in both bottom corners, and the oasis pool with the columns' reflections across the bottom. Everything seen through the arches is fully transparent. Four full columns: three full arches in the middle plus a part arch at each side. | 2688 × 1520 (alpha) | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_092851_636d2bca-adf5-470e-ad78-aeba2b9a59b9.png&w=2688&q=85 |
| Statue | Transparent cutout: a hooded, fully cloaked guardian in heavy carved drapery, both hands resting on a tall staff, head turned slightly to his left, standing on a four-step plinth, same plum-rose sandstone. | 2048 × 1360 (alpha); statue bounding box x 699–1348, y 30–1329 | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261127_092859_29381ed5-b5f0-4343-8606-3fc0734faea9.png&w=2048&q=85 |

Give every image an empty alt, `display:block`, `width:100%`, `height:100%`, `user-select:none` and `-webkit-user-drag:none`. Give the three dark-stack images `fetchpriority="high"`.

## 2. Fonts

| Use | Family | Style / weight | Source |
|---|---|---|---|
| Navigation | Montserrat | italic, weight 200 (ExtraLight) | Google Fonts, latin subset: https://fonts.gstatic.com/s/montserrat/v31/JTUFjIg1_i6t8kCHKm459Wx7xQYXK0vOoz6jqyR9WXh0pg.woff2 (or `https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@1,200&display=swap`) |
| Monogram "Q" | Italianno | normal 400 | Google Fonts, latin subset: https://fonts.gstatic.com/s/italianno/v18/dg4n_p3sv6gCJkwzT6RXiJwo.woff2 (or `https://fonts.googleapis.com/css2?family=Italianno&display=swap`) |

Declare both with @font-face and `font-display:swap`. The standalone file embeds both WOFF2 files as base64 data URIs. The body font stack is "Montserrat", system-ui, sans-serif, with `-webkit-font-smoothing:antialiased`.

## 3. Head and colour tokens

- `<html lang="en">`, charset utf-8, viewport `width=device-width, initial-scale=1, viewport-fit=cover`.
- Title: "Qasr · Desert Oasis Retreat". Meta description: "Qasr, a desert oasis retreat. Carry the lantern to light the temple."
- Tokens: `--ink: #f6ecf2` (warm off-white for all text) and `--bg: #0d0b14` (near-black violet behind everything).
- `html, body`: height 100%, background `--bg`, overflow hidden. Universal reset: `box-sizing:border-box; margin:0; padding:0`.
- Inside `<main class="stage">`, add a visually hidden `<h1>` reading "Qasr, a desert oasis retreat" (position absolute, 1 × 1 px, overflow hidden, clip rect(0 0 0 0)).

## 4. The scaling system

Everything in the scene lives in one design frame of **1440 × 960 units** (3:2). JavaScript computes `--u`, the number of CSS pixels per unit, and every scene size is written as `calc(N px * var(--u))`.

- The stage is `position:fixed; inset:0; overflow:hidden; touch-action:none; background:--bg`.
- `extra = min(250, max(0, (vw/vh − 1.6) × 400))`. Wide screens may show up to 250 extra units of the layers' side overscan, so less height has to be cropped.
- `u = max(vw / (1440 + extra), vh / 960)` (cover).
- Frame size: 1440u × 960u. Horizontal position `fx = (vw − 1440u) / 2` (centred).
- Vertical position `fy = min(0, max(vh − 960u, vh − 900u, −90u))`. This keeps the frame's y = 900 line (below the pool edge and the monogram) in view where possible, but never crops more than 90 units off the top, so the arch tops stay visible. On very short screens the water at the bottom crops instead.
- The frame is `position:absolute` at 0,0 with `transform: translate3d(fx, fy, 0)`.
- It starts at `opacity:0` with `transition: opacity .7s ease-out`, and a `ready` class on `<html>` sets opacity 1. Add `ready` once every scene image has fired load or error, with a 2.5 s failsafe timer.
- `halfVis = vw / (2u)` is the half-width of the visible area in units, used by the parallax clamp below.
- Re-run the layout on `resize` and once `document.fonts.ready` resolves.

## 5. The layer stacks (DOM in order inside the frame, `aria-hidden="true"`)

There are two identical stacks: `#dark` (the idle night) and `#lit` (full colour, revealed by the lantern). The lit stack comes after the dark stack and paints on top of it.

Each stack is `position:absolute; top:0; left:−400u; width:2240u; height:100%; pointer-events:none`. Its x origin is therefore 400 units left of the frame. Inside each stack there are three layer wrappers (`.L`), in this order:

| Order | Class | data-k (parallax gain) | left | top | width | height |
|---|---|---|---|---|---|---|
| 1 (back) | `.L.sky` | −0.28 | 0 | 0 | 2240u | 960u |
| 2 | `.L.arcade` | 0.175 | 271.15u | 0 | 1697.7u | 960u |
| 3 (front) | `.L.statue` | 0.079 | 690.5u | 226.4u | 859.3u | 570.6u |

Every `.L` is `position:absolute; will-change:transform; transform: translate3d(var(--tx), 0, 0)` and holds one `<img>` that fills it.

What these numbers mean in frame units:
- **Sky:** spans frame x −400 to 1840, so 400 units of overscan on each side.
- **Arcade:** scaled so its 1520 px source height fills the 960-unit frame (0.6316 units per px). It spans frame x −128.85 to 1568.85, which is 128.85 units of overscan per side, and its centre arch is exactly on the frame centre (x = 720). Its stone ledge falls at y ≈ 757 and the arch tops at y ≈ 138.
- **Statue:** scaled at 0.4196 units per source px. Its head top lands at frame y = 239, its plinth bottom at y = 784, and its centre at x = 720. It is 272 units wide.

**Dark stack filters (the idle state):**

| Layer | Filter |
|---|---|
| Sky | `filter: brightness(.15) saturate(.55)` |
| Statue | `filter: brightness(.2) saturate(.5)` |
| Arcade | `filter: brightness(.42) saturate(.6)` |

The sky and statue go almost black (about 16–19/255, measured from the reference) while the stone stays dimly readable.

**Lit stack:** no filters. The whole `#lit` element carries the lantern mask (section 7).

## 6. Navigation and monogram

**Nav.** A `<nav class="nav" aria-label="Main">` outside the frame, absolute, z-index 3, containing six links in this order with these `data-x` values (frame units, left edge of the word):

| Link | href | data-x |
|---|---|---|
| oasis | #oasis | 135.7 |
| dunes | #dunes | 242.6 |
| camps | #camps | 360.7 |
| qasr | #qasr | 1013.9 |
| suites | #suites | 1115.2 |
| contact | #contact | 1229.8 |

- Link style: Montserrat italic 200, lowercase as written, `letter-spacing: .005em`, `line-height: 1`, colour `--ink`, opacity .94, no underline, `white-space: nowrap`.
  - Font size `calc(19.2px * var(--nu))`.
  - `padding: 7px 4px; margin: −7px 0 0 −4px`, which gives a 24 px+ tap target without moving the text.
  - `transition: opacity .3s`; on hover and focus-visible: opacity 1. On focus-visible also show `outline: 1px solid currentColor; outline-offset: 4px`.
- **Desktop layout** (when not small):
  - `nu = clamp(u, 0.62, 1.6)`.
  - Each link's left = `fx + data-x × u`.
  - All baselines sit on the carved cornice band at frame y = 54.1, but never closer than 16 px to the viewport top: `baselineY = max(fy + 54.1u, 16 + fontSize × baseRatio)`. Each link's top = `baselineY − fontSize × baseRatio`.
  - `baseRatio` is computed from the real font metrics with a canvas: measure "Hxg" at 100 px, take `fontBoundingBoxAscent` a and `fontBoundingBoxDescent` d, then `baseRatio = ((100 − (a + d)) / 2 + a) / 100` (the baseline offset inside a line-height:1 box).
- **Small layout** (vw < 820 or vw/vh < 1.05, so phones and portrait tablets):
  - One centred row at the top, top = 22 px.
  - Font size = `clamp(vw / 30, 11.5, 15)` px.
  - Measure the six link widths, then gap = `clamp((vw − 24 − totalWidth) / 5, 6, 26)`, and start x = `(vw − total − 5 × gap) / 2`.

**Monogram.** `<a class="mono" href="#top" aria-label="Qasr home">Q</a>`, absolute, z-index 3.
- Style: Italianno 400, colour `--ink`, opacity .95, line-height 1, `padding: 6px 10px; margin: −6px 0 0`, `transform: translateX(−50%)`, so its centre sits at its left coordinate.
- Font size `qfs = max(vh < 420 ? 28 : 34, 50u)` px.
- Left = `fx + 725u`.
- Top places the Q's ink top at frame y = 791, on the pool edge just below the plinth (the Q's ink ascent is 0.56 em): `top = min(fy + 791u + 0.56·qfs − baseRatio(Italianno)·qfs, vh − qfs − 18)`.
- The nav and the monogram never move with the parallax.

## 7. The lantern (light reveal)

- **Mask.** The `#lit` stack has
  `mask-image: radial-gradient(circle var(--r) at var(--mx) var(--my), #000 0%, #000 22%, rgba(0,0,0,.94) 30%, rgba(0,0,0,.75) 40%, rgba(0,0,0,.65) 48%, rgba(0,0,0,.5) 58%, rgba(0,0,0,.3) 68%, rgba(0,0,0,.2) 75%, rgba(0,0,0,.1) 85%, transparent 100%)`.
  Use the same value for `-webkit-mask-image`, and add `will-change: mask-image`. This is the falloff measured on the reference: full light to 22% of the radius, half at 58%, gone at the edge.
- **Radius.** `--r = min(320u, 0.45 × min(vw, 1.2·vh))` px. That's 22% of the frame width on desktop, capped on narrow screens so it stays a lantern and not a floodlight.
- **Follow (the "magnetic" glide).**
  - Keep `target` (the pointer in frame units) and `pos` (the light).
  - On `pointermove` and `pointerdown` (window, passive), convert the client position to frame units: `x = (clientX − fx) / u`, `y = (clientY − fy) / u`.
  - Every animation frame: `k = 1 − exp(−dt / 0.13)` with dt in seconds, capped at 0.05. Then `pos += (target − pos) × k`. This is frame-rate independent, with a 130 ms time constant.
  - Write `--mx = (pos.x + 400) × u` px (the stack begins 400 units left of the frame) and `--my = pos.y × u` px.
- **Rest position.** Frame (720, 470), on the statue's chest. The light starts there and stays wherever it last was when the pointer leaves the page.
- **Touch.** A finger drag moves the light the same way. The stage's `touch-action:none` prevents scrolling.
- **Cursor orb.**
  - A 14 × 14 px circle, `position:fixed`, z-index 5, `pointer-events:none`, margin −7 px so it centres on the pointer.
  - Background `radial-gradient(circle, #fffbe8 0%, #ffe9a6 38%, #ffcf5e 70%, rgba(255,196,80,0) 100%)`.
  - `box-shadow: 0 0 10px 3px rgba(255,214,120,.55), 0 0 26px 8px rgba(255,190,90,.22)`.
  - It follows the raw pointer with no lag (`translate3d(clientX, clientY, 0)`).
  - It is visible (opacity 1, `transition: opacity .25s`) only after a mouse-type pointermove, which adds a `has-pointer` class on `<html>`. pointerleave and mouseleave on the document remove that class.
  - It is hidden entirely under `@media (hover:none)`. The native arrow cursor stays visible, and the orb sits on its tip.

## 8. Layer parallax

Each layer slides horizontally in proportion to how far the light is from the frame centre (x = 720), eased a second time so the layers lag the light and settle softly.

- `par` starts at 0. Every frame: `kp = 1 − exp(−dt / 0.18)`, then `par += ((pos.x − 720) − par) × kp`.
- For each `.L`: shift in units = `clamp(k × par, −lim, +lim)`, where `lim = max(0, halfWidth − halfVis)`. Set `--tx` to that shift × u px, to 2 decimals.
  - halfWidth is 1120 for the sky, 848.85 for the arcade and unlimited for the statue.
  - The clamp means a layer's edge can never slide into view.
- **Gains, measured from the reference reel** (a light offset of −294 px moved the pillars −49.3 px; fit RMS 1.6 px):
  - Sky: k = −0.28. It moves **opposite** to the light.
  - Arcade, including its pool reflections: k = +0.175. It moves **with** the light.
  - Statue: k = +0.079. It moves with the light, less than half as far as the arcade.
- **Horizontal only:** there is no vertical parallax, scale or rotation.
- **Result:** with the light at the left edge (offset −720 units) the sky shifts about +202 units right and the arcade about −126 units left. The two move apart, so a different part of the sky shows between every pair of pillars.

## 9. Behaviour summary (timings)

| Event | What happens | Timing |
|---|---|---|
| Load | Frame fades in once all six images have loaded; the light is at rest on the statue | opacity 0 → 1, 0.7 s ease-out (2.5 s failsafe) |
| Pointer moves | Light glides to the pointer | exponential, τ = 0.13 s |
| Light moves | Sky, arcade and statue slide with gains −0.28 / +0.175 / +0.079 of the light's offset | exponential, τ = 0.18 s after the light (so about 0.3 s behind the raw pointer) |
| Pointer leaves | Light and layers stay where they are; the orb fades out | 0.25 s |
| Nav hover | Link opacity .94 → 1 | 0.3 s |

There are no other animations, entrance effects, idle drifts or flourishes.

## 10. Reduced motion

Under `prefers-reduced-motion: reduce`, the light jumps straight to the pointer (k = 1) and the parallax is off (every `--tx` is 0, `par` is held at 0). The reveal itself still works.

## 11. Acceptance checklist

- At rest the scene is near-black, except for the lantern's resting circle on the statue. The sky and statue are barely visible and the stone is dim. Only the six nav words and the Q are bright.
- Moving the pointer shows a soft full-colour circle (about 320 px radius at 1440 wide) that glides after the pointer, with a small warm glowing orb on the arrow tip.
- While the light sweeps left, the arcade and statue drift left and the sky drifts right. New sky appears between the pillars, and no layer edge ever shows.
- The nav sits on the cornice band; the Q sits centred on the pool edge below the plinth.
- At 390 × 844 the nav is one centred row at the top, the statue is fully visible, and dragging a finger moves the light.
- At every size from 320 × 568 to 2560 × 1440: no horizontal or vertical scroll, the statue is never cut, all text is at least 11 px, and every link is at least 24 px tall.
