Build the one-screen shop of **PLIP**, a brand of glossy raincoats for small children ("Spring rain, made to splash"). There is no scrolling page: the whole site is a clothes rail. Six shiny toy-like raincoats hang side-on on black hangers along a thin dark rail. Hovering a coat makes it swing round to face you and grow a little, and its name and price appear at the bottom left. Clicking it zooms into a product view: the rail shrinks to the back left with the coats faded, the chosen coat hangs big on the left, sways on its hook and now and then turns side-on and back, a dark price tag dangles beside it on a string, and the right column has the name, sizes, "Add to bag" and arrows that swap coats along the rail. "Back to rail" zooms back out.

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop moves everything. Files: `index.html`, `css/style.css`, `js/main.js`.

## 1. Assets (hosted, use these URLs as they are)

**Coats.** Twelve transparent WebP cut-outs: each of the six coats seen from the front and in side profile, on the same black hanger. Every file is the same frame (1060 × 1410 for the large size) and the **tip of the hanger hook is always at 50% across and 1.63% down** (y = 23 of 1410). From the hook tip to the hem the coat is **96.95%** of the frame tall. So the front and side files of a coat lie exactly on top of each other, and any coat can be hung from the same point.

```
light (520 × 692):    https://movento.dev/prompt-assets/plip/assets/coats/s/<coat>-<view>.webp
sharp (1060 × 1410):  https://movento.dev/prompt-assets/plip/assets/coats/l/<coat>-<view>.webp
```

`<view>` is `front` or `side`. `<coat>`, in rail order:

| # | `<coat>` | Name | Price | Line under the name | What it looks like |
|---|---|---|---|---|---|
| 01 | `cherry` | Cherry Coat | $58 | Ladybird red | glossy cherry red, hidden placket, slanted pockets |
| 02 | `cloud` | Cloud Coat | $62 | Sky zip | pastel sky blue, chunky white zip with a ring pull |
| 03 | `duck` | Duck Coat | $64 | Sunny buttons | sunflower yellow, four cream buttons, flap pockets |
| 04 | `pond` | Pond Coat | $68 | Frog print | cream with little green frogs, green buttons |
| 05 | `candy` | Candy Coat | $66 | Coral stripe | wide coral and white stripes, coral buttons |
| 06 | `drop` | Drop Coat | $60 | Clear vinyl | see-through frosted plastic (really transparent in the file) |

The side views all face left (the buttons are on the left edge, the hood bulges to the right). Load the light files first; once the page has loaded, preload the sharp ones (in `requestIdleCallback`, `img.decode()`) and swap each `src` when ready.

**Fonts** (self-hosted woff2, `font-display: swap`; preload the first two):

- Work Sans, variable 400–800: `https://movento.dev/prompt-assets/plip/fonts/worksans-var.woff2`
- Rubik Italic 800–900 (the logo only): `https://movento.dev/prompt-assets/plip/fonts/rubik-italic-800-900.woff2`
- IBM Plex Mono 400: `https://movento.dev/prompt-assets/plip/fonts/plex-mono-400.woff2`

## 2. Look

- Colours: background peach `#f8dccb`; ink (a very dark brown, used for all text, lines and the dark button) `#30100e`; yellow `#f5b72a`; cream button text `#fff3e8`; dark button hover `#4a1c17`.
- Work Sans 700 for everything in caps and for the coat names; Plex Mono for the line under the name, the counter and the phone hint; Rubik 900 italic for the logo.
- `html, body { height: 100%; overflow: hidden }`: nothing scrolls vertically, ever.
- Side padding `--pad: 5.2vw` (20px on phones).
- Sizes below are for a 1440px-wide window and scale with `vw` through `clamp()`.

## 3. Marquee strip (fixed, top, above everything)

- Height `clamp(30px, 3.06vw, 44px)`, yellow, `overflow: hidden`, text centred vertically.
- One flex track repeating eight times: **PLIP / SPRING RAIN • MADE TO SPLASH** (Work Sans 700, `clamp(13px, 1.53vw, 22px)`, uppercase, 1.5em gaps; the "/" has −0.45em side margins; "•" is a 0.36em ink dot).
- It scrolls left forever: `translateX(0 → −50%)`, 26s linear, infinite. Static with reduced motion.

## 4. Header (fixed under the marquee, `clamp(66px, 8.6vw, 124px)` tall)

A three-column grid (`1fr auto 1fr`), centred vertically, padding `0 var(--pad)`:

- **Left:** "COLLECTION 04" (700, `clamp(11px, 1.53vw, 22px)`, uppercase). In the product view it fades out upward (−8px) and a **"BACK TO RAIL"** button fades in from 8px below, in the same spot (0.35s fade, 0.45s move). The button underlines on hover (2px, offset 4px).
- **Centre: the logo.** A yellow oval: `width: clamp(96px, 15.6vw, 226px)`, `aspect-ratio: 226 / 80`, `border-radius: 50%`, a `clamp(2px, .18vw, 2.6px)` ink border, with **PLIP** in Rubik 900 italic `clamp(19px, 3.05vw, 44px)`. On hover it tilts −4° and grows 4%.
- **Right: the bag pill.** `clamp(34px, 4vw, 58px)` tall, 2px ink border, fully rounded, padding `0 clamp(14px, 1.9vw, 28px)`, "BAG" and a two-digit count ("00") with a `clamp(14px, 2.6vw, 38px)` gap, 700 `clamp(12px, 1.53vw, 22px)`. Once something is in the bag it turns yellow and the count reads "01", "02"… Each add makes it bump (scale 1.1 and −3° at 30% of a 0.5s keyframe). Its `aria-label` is "Bag, n items".

## 5. The scene (the rail and the coats)

A fixed full-window layer (`.track`, `position: fixed; inset: 0`) holding a `.scene` box. In the scene:

- **The rail:** an absolutely placed bar 9px tall made of a 2.4px ink top border and a 2.4px ink bottom border (a tube outline), with an end bracket at each end: an ink rounded rectangle 12 × 48px (radius 3px) centred on the bar end, with two 4px peach "screw" dots near its top and bottom. JS sets its left/width/top and opacity; the brackets also get `scale(var(--rs))`.
- **Six coats**, each a box `.coat > .swing > .turn > (img.side, img.front)`, all `position: absolute; inset: 0` inside. The front image is on top of the side image.
  - `.coat` and `.swing` use `transform-origin: 50% 1.631%` (the hook tip), `.turn` uses `50% 30%`.
  - Every coat box is sized once per resize to the **big coat's** frame (see below) and only ever scaled **down**, so nothing is upscaled.
  - `.coat` transform: `translate3d(x − boxW/2, y − 0.01631 × boxH, 0) scale(s)` where `(x, y)` is where the hook tip should be and `s = (coatHeight / 0.9695) / boxH`.
- **Hit areas:** six transparent `<button>`s (label "Duck Coat, $64") laid over the rail slots, from 12px above the rail to 12px below the coat's height. They carry all the pointer and keyboard interaction of the rail.
- **The price tag** (product view only): an element pinned at its string's top, sized by `--s = 0.19 × bigCoatHeight` (0.2 on phones): a 0.12s ink dot at the pivot, a 2px ink string 0.6s long, then a dark card 0.66s × 1s (radius 0.06s, soft shadow) with a peach hole near its top and the price (e.g. "$68") in yellow Work Sans 800 at 0.27s, **rotated −90°** so it reads bottom to top.

### Layout (recomputed on resize)

Let `W, H` be the window, `hb` the header's bottom edge, `infoTop` the top of the bottom info row (§6). `N = 6`, the facing coat's slot is **1.75** side slots wide (`WIDE`), and the facing coat on the rail is **1.14×** taller (`GROW`).

**Desktop rail:**
- Rail at `y = hb + 0.06H`, from `x0 = 0.043W` to `x1 = 0.957W`.
- Slots run from `x0 − 0.011W` to `x1 + 0.011W`: `unit = (x1 − x0 + 0.022W) / 6.75`. Walking left to right, each slot is `unit` wide, the active coat's slot `1.75 × unit`; each coat hangs at its slot's centre.
- Side coat height `hs = min(unit / 0.5, (infoTop − railY − 40) / 1.14)`; the active coat is `1.14 × hs`.

**Desktop product view:**
- Big coat: hook tip at `(0.337W, hb − 0.02H)`, height `bh = max(200, min(H − 24 − hookY, 0.5W))`.
- Small rail at the back: from `0.115W` to `0.577W`, at the same height as the big rail, opacity 0.38, brackets at 0.75 scale.
- The other five coats hang side-on on it at `min(0.67 × hs, …)` tall and **42% opacity**, with the same slot walk (`unit = (0.462W + 0.011W) / 6.75`, starting 0.0055W left of the small rail) **leaving the chosen coat's 1.75-wide slot empty**.

**Phones (≤ 760px, and portrait tablets ≤ 1100px with aspect ratio ≤ 4/5):**
- `hs = clamp(150, min((infoTop − hb − 60) / 1.14, 0.74W), 330)`, `unit = max(0.5 × hs, (W − 28) / 6.75)`. The scene is `unit × 6.75 + 28` wide (wider than the screen), the rail runs from 14px to the scene's width − 14px, and `.track` scrolls horizontally (`overflow-x: auto`, hidden scrollbar, smooth) in the rail view only. The rail is centred vertically: `railY = hb + max(26, (infoTop − hb − 1.14 hs) / 2 − 22)`. On load and whenever a coat becomes active, the track scrolls so that coat is centred.
- Product view: big coat hook at `(0.4W + scrollLeft, hb + 4)`, `bh = max(160, min(panelTop − hookY − 30, 1.15W))` where `panelTop` is the top of the info panel (§7). The small rail spans `0.05W–0.95W` at `hookY + 0.04 bh`, coats at 30% opacity and at most `0.46 bh` tall. Everything is offset by the track's `scrollLeft`, so it sits in view; the track stops scrolling (`overflow: hidden`) while the product view is open.

Measure `infoTop` and `panelTop` with `offsetTop` (they ignore the fade-in transforms).

### Motion (one rAF loop, `dt` capped at 0.05s)

Each coat keeps current `x, y, height, facing f (0 side → 1 front), opacity`, eased to its target each frame with `v += (target − v) × (1 − e^(−k·dt))`: `k = 6.5` for position and height, `7.5` for facing, `6` for opacity. The rail does the same (`k = 6.5`). On the first frame and with reduced motion everything snaps.

- **Rail targets:** active coat `f = 1`, height `1.14 hs`, z-index 4; others `f = 0`, height `hs`, z-index 2; all opacity 1.
- **Product targets:** chosen coat at the big position, opacity 1, z-index 6, `f` from the **turn loop**: every 5s measured from when it opened, `p = ((t − openedAt) / 5000) mod 1`, `f = 1` while `p < 0.6`, then `f = 1 − sin²(π (p − 0.6) / 0.4)` (it turns side-on and back over 2s). Others on the small rail (z-index 1; the coat that just left the big spot gets z-index 5 so it slides off above the others).
- **Turning a coat** from `f`: `m = sin(π f)`; `.turn` gets `scaleX(1 − 0.2 m) skewY(2.2 m deg)`; the front image's opacity is `smoothstep(0.4, 0.6, f)` and the side image's `1 − smoothstep(0.52, 0.7, f)` (the side stays solid under the front until the front is nearly in, so the coat never looks hollow).
- **Pendulum** on `.swing` (`rotate(θ deg)`): each coat's hook velocity and acceleration are taken from its own eased `x` (`acc` smoothed 35% per frame). `θ'' = −28 (θ − rest) − 3.4 θ' − 0.02 × acc / max(0.6, height / 300)`, θ clamped to ±16°. So coats swing by themselves whenever they slide along the rail. `rest` is `2.4 sin(t / 620 ms)` for the big coat in the product view, `0.9 sin(t / 540 ms)` for the active coat on the rail, else 0. Kicks: a newly hovered coat gets `θ' += 40` (sign = direction of travel along the rail); opening gives the chosen coat `θ' −= 30`; next/prev gives the coat that leaves `+50`; going back gives `+25`.
- **Price tag:** pinned at `(bigCoat.x + 0.31 bh, bigCoat.y + 0.05 bh)`, its own pendulum: `θ'' = −22 (θ − rest) − 2.6 θ'`, `rest = 13 + 3.2 sin(t / 830 ms + 1.3)` degrees. Opacity eases to 1 in the product view (`k = 4`) and to 0 on the rail (`k = 9`); scale `0.85 + 0.15 × opacity`. Kicks: `+90` on next/prev, `−60` on add. Its text is the chosen coat's price.

## 6. Bottom info row (rail view)

Fixed, `left: 4vw; right: 3.6vw; bottom: clamp(40px, 5.8vh, 56px)`, a flex row, items aligned to the bottom, space between:

- **Left:** the active coat's name, Work Sans 700 `clamp(28px, 3.62vw, 54px)`, line-height 1, letter-spacing −0.012em, and under it the price ("$64", 400, `clamp(15px, 1.67vw, 24px)`). When the active coat changes the text block replays a 0.32s entrance (opacity 0.25 → 1, 8px up). It is an `aria-live="polite"` region; the name is the page's only `h1`.
- **Right:** **"VIEW THE COAT"**, an outline pill: `clamp(40px, 4vw, 58px)` tall, at least `clamp(150px, 22.2vw, 320px)` wide, 2px ink border, 700 `clamp(12px, 1.53vw, 22px)` caps, `margin-bottom: clamp(10px, 1.4vw, 20px)`. Hover fills it with ink and peach text; pressed it scales to 0.97. It opens the active coat.
- In the product view the row fades out and drops 16px.

## 7. Product panel (product view)

Fixed at `left: 64.1vw`, `width: max(300px, 27.1vw)`, from the header's bottom to 60px above the window's bottom, contents centred vertically (`display: flex; flex-direction: column; justify-content: center`). Hidden (opacity 0, 24px to the right, `inert`) on the rail; it slides in over 0.55s with a 0.12s delay.

- **Name:** Work Sans 700 `clamp(28px, 3.9vw, 58px)`, line-height 1, −0.015em ("Pond Coat").
- **Line:** Plex Mono `clamp(14px, 1.8vw, 26px)`, 0.3em above ("Frog print").
- **Sizes:** four square-ish chips 2Y 4Y 6Y 8Y, `5.9vw × 5.2vw` (at least 52 × 44px), `1.18vw` apart, `2.5vw` below the line; 1.5px ink border, radius 4px, 700 `clamp(14px, 1.67vw, 24px)`. A `role="radiogroup"`; the selected chip is yellow (default **6Y**); hover tints them yellow at 35%.
- **Add to bag:** full width, `5.55vw` tall (at least 50px), `1.8vw` below the chips, ink background, cream 700 caps `clamp(15px, 1.94vw, 28px)`, radius 4px. Adding puts "coat + size" in the bag: the button turns yellow with ink text and reads **"IN THE BAG"**, the header pill turns yellow and counts up. Adding the same coat and size again changes nothing; changing size or coat shows "Add to bag" again unless that pair is already in the bag.
- **Arrows:** `3vw` below, a row with space between: a round button (`6.7vw`, 48–96px, 1.5px ink border) with a left arrow, the counter "04 / 06" (Plex Mono `clamp(13px, 1.53vw, 22px)`, letter-spacing 0.04em), and a round button with a right arrow. The arrows are 2.2px round-capped SVG strokes at 42% of the button. Hover fills the circle yellow; pressed 0.94. They go to the previous/next coat, wrapping from 06 to 01. When the coat changes, the panel's contents replay the 0.32s entrance and the price tag text updates.

Between 761px and 1100px wide (landscape), the panel moves to `left: 57vw; width: calc(43vw − 28px)` and the chips share the width.

## 8. Behaviour

- **Rail:** pointer-enter (mouse) or keyboard focus on a coat's hit area makes it the active coat; moving the mouse off the rail keeps the last one. Click opens it. **Touch:** the first tap on a coat makes it active (and centres it), a tap on the active coat opens it (ignore the focus event that comes within 600ms of a pointer-down, otherwise a tap would select and open at once). The page starts with **Duck Coat** active.
- **Open:** the chosen coat flies from its rail slot to the big spot (turning to face front as it travels), the others shrink with the rail to the back left, the tag fades in, the panel slides in, the header swaps to "BACK TO RAIL". If focus was on a hit area or the View button, move it to "Back to rail".
- **Next/prev:** the current coat swings off back to its slot on the small rail (turning side-on and fading to 42%), the next one comes forward into the big spot; its turn loop restarts facing front.
- **Back:** everything eases back to the full rail with the chosen coat active and facing front; focus goes to "View the coat" if it was inside the panel.
- **Keyboard:** ← / → change the active coat on the rail and switch coats in the product view; Enter (not on a button) opens the active coat; **Esc** goes back.
- `inert` on whichever of the info row, the panel and the hit areas is not in use.
- Expose `window.plip = { open(i), back(), next(), prev(), add() }` (`i` from 0).

## 9. Phones (≤ 760px, and portrait tablets as above)

- Marquee 30px (13px text), header 66px: "COLLECTION 04" 11.5px, logo 98px wide (PLIP 20px), bag pill 34px tall (12px, 14px padding and gap, 1.6px border).
- Rail brackets 9 × 34px, bar 7px with 2px borders.
- **Info row:** `left/right 20px, bottom 64px`, wrapping: first a full-width hint "SWIPE THE RAIL · TAP A COAT" (Plex Mono 11px, 0.06em, 65% opacity), then the name (30px) and price (16px) on the left and the "VIEW THE COAT" pill (42px tall, 18px padding, 12.5px) on the right.
- **Panel:** stacked under the coat, `left/right 20px, bottom 64px`: name 30px, line 14px, chips each a quarter of the width (44px tall, 10px gaps, 16px above), Add to bag 52px tall (12px above), then ← 04 / 06 → aligned left with 22px gaps and 48px circles (14px above).
- Below 700px tall: no hint, name 26px, chips 40px, Add 46px, circles 44px.
- **Keep the bottom-right corner free:** nothing interactive or textual in the bottom 46px × right 200px at any state and width (the lowest controls end at least 50px above the bottom).

## 10. Details

- The coat images are decorative (`alt=""`); the hit buttons carry the names and prices. The marquee is `aria-hidden`.
- Focus rings: 2px ink outline, 4px offset (−4px inside the hit areas).
- `prefers-reduced-motion`: no marquee, no pendulums, no turn loop (the big coat stays facing front), every position change is instant, CSS transitions off.
- No console errors; every coat image returns 200.

## 11. Checks

- **At 1440 × 900:** the marquee, "COLLECTION 04", the PLIP oval and "BAG 00"; the rail across the window with Cherry, Cloud side-on, **Duck facing front and bigger**, Pond, Candy, Drop side-on; "Duck Coat / $64" bottom left, "VIEW THE COAT" bottom right.
- **Hover Pond:** the yellow coat swings back side-on, the coats slide along the rail and sway, the frog coat turns to face front; the name changes to "Pond Coat / $68".
- **Open Pond:** the small faded rail at the back left with a gap where Pond hung, Pond big on the left swaying, turning side-on and back every five seconds, the "$68" tag dangling at its right shoulder; on the right "Pond Coat", "Frog print", 2Y 4Y **6Y** 8Y, ADD TO BAG, ← 04 / 06 →.
- **→:** Pond slides back to the small rail, Candy comes forward, "Candy Coat / Coral stripe / 05 / 06", tag "$66".
- **Add to bag:** the button turns yellow, "IN THE BAG"; the header pill turns yellow, "BAG 01".
- **Esc:** back to the full rail with Candy facing front.
- **Phone, 390 × 844:** the rail scrolls sideways with Duck centred; a tap picks a coat, a second tap opens it; the product view has the coat on top and the info stacked below, nothing overlapping.
