# Nocturne: cold brew can slider hero

Build a single-file, full-screen product hero slider for a fictional cold brew brand called **Nocturne**. It has three slides. Each slide shows:

- a tall canned cold brew and a tall iced coffee glass, side by side in the centre of a studio stage;
- a small outlined pill tag above a huge, bold, wide two-line headline;
- two lines of body copy;
- two pill buttons.

The nav, the two round side arrows and the three slide dashes stay fixed while the slides change.

**The three slides:**

- **Night Brew:** deep navy stage, ink-blue can, floating ice and coffee beans.
- **Cold Cream:** pale ice-grey stage, cream can, cream marbling through the coffee, floating vanilla pods and ice.
- **Caramel Dusk:** near-black stage with a caramel tint, copper can, floating caramel cubes and beans.

**Entrance clip.** Every time a slide comes in, its scene plays a short video once. Ice cubes drop into the glass (on Cold Cream, cream pours in and marbles instead). The floating pieces slide out from behind the can and glass to their places, and condensation runs down. The video then holds still on its last frame.

**Slide switch.** This is the signature motion. The old slide's product and text shoot off sideways, accelerating, with a ghosted motion-blur smear. The new slide's text flies in from the same side and settles exponentially, while its product follows at about half the distance. The stage colour cross-dissolves underneath.

**Ways to switch slides:**

- the slider autoplays every 4.5 s;
- the side arrows and the dashes;
- the mouse wheel or trackpad;
- touch swipes;
- the keyboard.

**Add to cart.** Clicking "Shop Now" flies a copy of that slide's can in an arc into the Cart pill, which squishes and shows a count badge.

Mood: a premium beverage ad. The product sits on a dark (or icy) studio stage with a soft spotlight and blurred cans to the far left and right. Type is very bold and wide, with caramel accents.

---

## 1. Fonts

Google Fonts equivalents (the standalone file embeds the same faces as base64 woff2):

```
https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62.5..125,100..900&family=Inter:wght@100..900&family=Newsreader:opsz,wght@6..72,600&display=swap
```

- **"Archivo X"** is the variable Archivo font, with weight 700–900 and width 100–125% (`font-stretch`). "Archivo X" is not a Google family name: declare it yourself with the same variable Archivo woff2 the Google CSS above serves, `@font-face{font-family:"Archivo X";src:url(<that woff2>) format("woff2");font-weight:100 900;font-stretch:62.5% 125%}`, with `Archivo` as fallback:
  - pill tag: weight 760, `font-stretch:115%`;
  - headline: weight 900, `font-stretch:112%`, uppercase.
- **Inter** (variable weight 100–900) is used for the body copy, nav links, buttons, the Cart pill and the badge. Page default: `font-family: Inter, system-ui, sans-serif` with `-webkit-font-smoothing: antialiased`.
- **Newsreader 600** is used for the "Nocturne" logo, falling back to Georgia and then serif.

---

## 2. Assets (direct Higgsfield result links; never re-host or re-encode them)

All images load through the Higgs image proxy:

`https://images.higgs.ai/?default=1&output=webp&url=<urlencoded result_url>&w=<width>&q=85`

Result base: `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/`

| Slide | Plate (final scene, 2048×1360 PNG, `w=2048`) | "Before" still (start frame, 2048×1360 PNG, served as webp 1920×1275 with `w=1920`) | Entrance clip (MAGI-2 MP4, 1920×1080, 25 fps, 130 frames, 5.2 s, no audio) |
|---|---|---|---|
| 1 Night Brew | `hf_20261207_100911_51b2fc42-b0ba-407a-9eeb-28b15bf816d4.png` | `hf_20261207_170409_496bb6ca-6c0d-4197-951a-e70c7912f5d8.png` | `hf_20261207_171126_15e61ce1-6cae-42cf-b9b6-e20890026358.mp4` |
| 2 Cold Cream | `hf_20261207_100950_60a756f6-7fc8-4ccd-9cbd-0de684c1e8c1.png` | `hf_20261207_170412_91af67a7-5b84-4fc2-9424-430922c7bcd8.png` | `hf_20261207_171129_335a7aa6-dc67-4871-bf0c-3f650ed4e3ef.mp4` |
| 3 Caramel Dusk | `hf_20261207_100953_8fcb15c8-0bf8-42f4-9af1-5aa97c9dafa4.png` | `hf_20261207_170414_3c6580f1-b6de-4bd3-8850-3a37d28d9068.png` | `hf_20261207_171132_e50ba198-be5e-4477-9661-dfc3e41d5d9d.mp4` |

Full example (slide 1 plate):
`https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261207_100911_51b2fc42-b0ba-407a-9eeb-28b15bf816d4.png&w=2048&q=85`

The videos load their raw CloudFront URL directly, which sends `Access-Control-Allow-Origin: *`. Give them `crossorigin="anonymous"` so frames can be copied to canvas.

**What the images contain**

- **Plates.** Each plate is a 2048×1360 studio photo with the can on the left and the iced glass on the right, centred, with floating pieces around them. Blurred out-of-focus cans sit at the far left and right edges, and a spotlight glows behind. The page shows only the **top 2048×1280** of each plate (16:10), cropped in CSS with `aspect-ratio:2048/1280; object-fit:cover; object-position:50% 0`.
- **"Before" stills.** These are GPT Image edits of the plates with the floating pieces removed. Slides 1 and 3 also have the top two ice cubes in the glass removed. Slide 2's glass is plain dark coffee with no cream.
- **Clips.** Each clip is MAGI-2 image-to-video. Its first frame is the top 16:9 crop (2048×1152) of the before still, and its last frame is the same crop of the plate. The clip shows the entrance:
  - ice drops into the glass on slides 1 and 3;
  - on slide 2, cream pours from above into the coffee and marbles;
  - the pieces glide out from behind the can and glass;
  - droplets run down the can and glass.

---

## 3. Layout: the 1440×900 design frame

Everything inside a slide is laid out in a 1440×900 design frame scaled by `--u` (CSS px per design px). JS sets four variables on `.hero`: `--u`, `--ox` and `--oy` (frame offset), and `--nu` (the scale for the fixed nav).

**Desktop / landscape** (width > 820 and not portrait):

```
contain = min(W/1440, H/900); cover = max(W/1440, H/900)
nu = min(W/1440, max(H/900, .8))
u  = min(cover, contain*1.12, (H - 68*nu)/790)      // the product never slides under the nav
ox = (W - 1440u)/2
oy = min((H - 900u)/2, H - 870u)                    // keep the dashes in view
```

**Phones / tablets / portrait** (`W <= 820` or `H > W`): the product crop sits on top and the copy flows beneath it.

```
copyH = max(240, tallest .copy offsetHeight); navH = 64; dashH = 64
u  = min(W/600, (H - navH - dashH - copyH - 8)/425)
ox = W/2 - 728u                                     // product centre of the frame
oy = navH + max(0, (H - navH - dashH - (425u + copyH))/2) - 80u
nu = max(.62, min(W/760, 1))
```

`fit()` also sets three classes on `.hero`:

- `gx` when the frame doesn't reach both sides;
- `gy` when `oy > 0.5`;
- `sm` for the small layout.

It runs on load, on resize, and again after `document.fonts.ready`.

Page: `html, body { height:100%; overflow:hidden; background:#04070e }`. The `.hero` is `100vw × 100svh` with `overflow:hidden`. Every slide is `position:absolute; inset:0`, filled with its stage colour.

### Art (product image) block

- `.art`:
  - `left:var(--ox); top:var(--oy); width:1440u; height:900u; overflow:hidden`.
  - Holds `.mv`, which is relative and moves during switches.
- `.mv` contains, in order:
  1. `<img>` of the plate: full width, 16:10 top crop as above.
  2. `i.mir.l` and `i.mir.r`: horizontally mirrored copies of the plate, `background: var(--img) 50% 0/100% auto; transform:scaleX(-1)`.
     - They sit just outside the left and right edges (`right:100%` and `left:100%`, full width and height).
     - They fill the gap during the sideways switch (`.art` clips them, so they are only seen inside its 1440u × 900u box).
  3. `div.vid`: the clip box.
     - `position:absolute; left:0; top:0; width:100%; height:90%` (the 16:9 part of the 16:10 frame).
     - `transform: translateY(var(--vy)) scale(var(--vs)); transform-origin:50% 0`, with per-clip alignment measured against the plate:
       - slide 1: `--vy:0.185%; --vs:0.9975`;
       - slide 2: `--vy:0.185%; --vs:0.9975`;
       - slide 3: `--vy:0.37%; --vs:0.9975`.
     - Hidden (`opacity:0`) until the class `on` is added.
     - Inside it:
       - `img.pre`: the before still, `object-fit:cover; object-position:50% 0` so its top 16:9 shows;
       - the `<video muted playsinline disablepictureinpicture crossorigin="anonymous">`, at `object-fit:fill`, with `opacity:0` until the class `on`. Slide 1 uses `preload="auto"`; slides 2 and 3 use `metadata`.
  4. `i.seam`: the plate again (`background: var(--img) 0 0/100% auto`), masked with `linear-gradient(180deg, transparent 77.4%, #000 90%)`. The clip's bottom edge melts into the plate's floor, and this layer is static, so it is drawn only once.
- `.art::after`: soft edge fades in the stage colour (z-index 3, pointer-events none). They're four linear-gradients from `var(--stage)` to transparent:
  - left/right width `--mx`: 0, or 7% with `gx`;
  - top `--my`: 0, 6% with `gy`, or 9% with `sm`;
  - bottom `--mb`: equals `--my`, or 24% with `sm`.

  Use this instead of a CSS mask, because masks over a playing video drop frames.

### Copy block (`.copy`, z-index 4, above the edge fades)

- Position: `left: ox + 320u; top: oy + 491u; width: 801u`.
- Layout: column, centred, `text-align:center`, `color: var(--ink)`.
- **Pill tag:**
  - `height:43u; padding: 0 19u 0 20.5u; border: 1.6u solid var(--pill); border-radius:999px; color: var(--pill)`;
  - Archivo X 760 / 115% width, `15.4u`, `letter-spacing:.13em`, uppercase text.
- **Headline** (`h1` on slide 1, `h2` on the others):
  - `margin-top:12u`; Archivo X 900 / 112% width, `font-size:83u; line-height:71u; letter-spacing:-.005em`, uppercase;
  - two `<span>` lines displayed as blocks; `white-space:nowrap`.
- **Body:** `margin-top:8u`, Inter 400, `16u / 24u`, `color: var(--muted)`, two spans displayed as blocks.
- **Buttons:**
  - Row: `margin-top:17u; gap:15u`.
  - Each button is `152u × 45u`, pill-shaped (`border-radius:999px`), Inter 550, `13.6u`.
  - `.btn.fill`: `background: var(--fill); color: var(--fillInk)`.
  - `.btn.line`: `border: 1.6u solid var(--line); color: var(--lineInk)`.
  - Hover: `translateY(-1px)`, with a 0.35 s `cubic-bezier(.2,.7,.2,1)` transition.

### Slides: exact content and colours

| | Slide 1 | Slide 2 | Slide 3 |
|---|---|---|---|
| `--stage` | `#04070e` | `#c3cdd7` | `#0a0500` |
| `--ink` | `#e2e8ef` | `#03050e` | `#f3e9de` |
| `--muted` | `#c4ccd7` | `#3b4352` | `#d2c4b4` |
| `--pill` | `#cf9e61` | `#8a5d28` | `#d9a86c` |
| `--fill` / `--fillInk` | `#d0a473` / `#15100a` | `#cf9e61` / `#15100a` | `#d0a473` / `#15100a` |
| `--line` / `--lineInk` | `#cf9e61` / `#ffffff` | `#03050e` / `#03050e` | `#cf9e61` / `#ffffff` |
| `--navInk` | `#ffffff` | `#03050e` | `#ffffff` |
| Pill | SLOW STEEPED | SWEET CREAM | SALTED CARAMEL |
| Headline | Night / Brew | Cold / Cream | Caramel / Dusk |
| Body line 1 | Bold, smooth cold brew coffee, crafted for late hours. | Silky vanilla cream swirled into our slow cold brew. | Golden caramel folded into dark, velvety cold brew. |
| Body line 2 | Less acidity. More flavour. | Soft, sweet and chilled. | Rich, smooth and mellow. |
| Buttons | Shop Now · Learn More | Shop Now · Learn More | Shop Now · Learn More |

Image alt texts:

- Slide 1: "Nocturne Night Brew can beside an iced coffee glass with floating ice and coffee beans".
- Slide 2: "Nocturne Cold Cream can beside an iced coffee with a sweet cream swirl, ice and vanilla pods".
- Slide 3: "Nocturne Caramel Dusk can beside an iced coffee with caramel drizzle, beans and caramel pieces".

### Fixed UI (doesn't take part in the switch)

**Nav** (`header.nav`): absolute, top, `height:78nu`, z-index 5, `color: var(--navInk)` with a 0.45 s colour transition. The nav colour switches to the incoming slide's `--navInk` halfway through each dissolve.

- **Logo:** "Nocturne", Newsreader 600, `31.6nu`, `letter-spacing:-.01em`, `line-height:1.1`, at `left:112nu; top:25nu`.
- **Links:** Home · Shop · Our Story · Contact Us · Journal.
  - Inter 400, `13.5nu`, `gap:44nu`, `top:30.5nu`.
  - The first link starts at design x 546: `left:50%; transform:translateX(-174nu)`.
  - Opacity .96, or .7 on hover.
- **Search:** a 20nu SVG magnifier (circle r 7 at 10.5,10.5, plus the line 16,16 → 21.5,21.5, stroke 2.2, round caps) at `right:190nu; top:29nu`.
- **Cart:** `<a class="cart">` with the text "Cart".
  - `right:102nu; top:22nu; 68nu × 33nu`, pill-shaped.
  - `background:#cd9f6e; color:#16100a`, Inter 500, `14.4nu`, `overflow:visible` (for the badge).

**Arrows** (`#prev`, `#next`):

- 46u white circles (`#fafafa`, minimum 32px), at `top: oy + 367u`, `left`/`right: 20nu`.
- Icon: a chevron SVG at 42% size, stroke 2.6, colour `#0b0f18`.
- `box-shadow:0 2px 10px rgba(0,0,0,.16)`; hover `scale(1.06)`.

**Dashes** (`#dashes`, role tablist):

- Three `46u × 4u` bars (minimum height 3px), `gap:8u`, centred at `top: oy + 843u`.
- `background: var(--navInk)`, opacity .32; the active dash is opacity 1 (0.45 s transition).
- Each dash has an invisible ±10 px hit area.

---

## 4. Entrance clips (on every slide entry)

- **Start.** When a slide becomes current (on load, and at the start of every switch to it):
  - add `.vid.on`, so the before still shows at once;
  - set the video to `currentTime = 0`, `playbackRate = defaultPlaybackRate = 1.5`, and play it;
  - on the first decoded frame (`requestVideoFrameCallback`, with a `playing` fallback), add `on` to the video so it covers the identical still.
- **Duration.** 5.2 s at 1.5× = **3.47 s**.
- **End.** At the end the video stays paused on its last frame, which matches the plate. Nothing moves after that; the slide stays completely still.
- **Leaving.** When a slide has fully left, its video pauses and its `.vid` loses `on`. The plate underneath matches the last frame.
- **First load.** Start slide 1's clip once all three plate images have decoded (`img.decode()`). When slide 1's video fires `playing`, warm the other two decoders one at a time: play hidden for 120 ms, pause, then seek back to 0. This way the first switch to them doesn't stall.
- **Tab hidden.** On `visibilitychange`, pause the current clip and stop autoplay while the tab is hidden, and resume both when it's shown.

---

## 5. Slide switch (measured frame by frame from the reference reel)

The engine runs on rAF with `t` = seconds since the switch, `u` = the current `--u`, and `d` = direction (+1 = next, −1 = back).

**Constants:** `K=2302, P=2.4, oldCopy=1.13, A=214, T0=0.533, TAU=0.197, CAP=900, inArt=0.47, F0=0.18, F1=0.82, END=1.7, V0=750, KS=0.07`

**Stage dissolve:**

- `f = smoothstep((t-0.18)/(0.82-0.18))`, where smoothstep is `x²(3-2x)` clamped to 0–1.
- The incoming slide has opacity `max(f, 0.001)`, so it is never exactly 0 and is always already drawn. It sits at z-index 2, with the outgoing slide at z-index 1.
- When `f ≥ 0.5`, the nav colour and the active dash change to the new slide.
- When `f` reaches 1, the outgoing slide gets `visibility:hidden`.

**Outgoing slide** (while `f < 1`), accelerating out to the left for "next":

- **Plate:** `x = d·(−K·t^P) + carry·inArt`, with velocity `K·P·t^(P−1)`.
- **Text:** `x = d·(−K·t^P)·1.13 + carry`.

**Incoming slide**, which flies in from the right for "next" and settles exponentially:

- **Text:** `ix = A·e^(−(t−T0)/TAU)`, capped at 900 design px. Its speed is `ix/TAU`, or 0 while capped.
- **Plate:** `0.47 × ix`, with speed `0.47 × (ix/TAU)`.

All positions are in design px × `u`, applied as `translate3d(x,0,0)`. At `t = 1.7` s, end the switch: clear every transform, remove the ghost copies, and stop the outgoing clip.

**Motion smear (ghost streak).** This copies the reel's doubled-letter motion blur, with no filters:

- Streak length: `L = max(0, speed − 750) · 0.07` design px, capped at 220.
- At the click, create the copies at opacity 0.001 so the GPU has them ready before anything moves:
  - **3 plate copies:** shallow clones of `.mv` with the img, mirrors and seam. If the clip is visible, also include a 960×540 canvas snapshot of the current video frame (or of the still's top 16:9) in a `div.vid.on` before the seam.
  - **9 text copies:** deep clones of `.copy`, marked inert and aria-hidden, with alt text cleared.
- Each frame, spread the main layer and its copies evenly over `L`: offset `(j/(n−1) − 0.5)·L`.
  - **Plates:** opacities 1, 1/2, 1/3, 1/4, an exact average of opaque images.
  - **Text:** for both the outgoing and the incoming slide, every copy gets `w = 1 − 0.75·min(1, L/20)`, and the main text layer also gets `w`.
- When `L < 1.5`, every copy sits on the main transform at opacity 0.001.

**Interrupting a switch.** A new switch during the settle starts from where the slide currently is: its `carry` is the last `d·ix`, so nothing snaps. The new switch first ends the running one, then hides every slide except the old and new ones.

---

## 6. Inputs

- **Autoplay:** `go(cur+1)` every **4500 ms**, wrapping to the first slide. The timer restarts on every click, arrow, dash, wheel step, swipe, key press and Shop Now.
- **Arrows:** prev goes −1 and next goes +1, wrapping.
- **Dashes:** jump to that slide; the direction is −1 if it's before the current slide, else +1.
- **Wheel, touch and keys** step one slide at a time with the same switch and stop at the first and last slides (no wrap):
  - A step can run only 1100 ms after the last one. A step requested inside that window is queued one deep and fires when the window ends, as long as it's under 1600 ms old.
  - **Wheel** (`passive:false`, always `preventDefault`): use deltaY, or deltaX if it's larger. Normalise `deltaMode` (lines × 40, pages × innerHeight), and ignore deltas below 1.
    - Reset the run and arm on a gap of more than 180 ms (400 ms while inside the step window) or a direction change.
    - Arm again whenever the delta falls below 0.97 × the previous one (an inertia tail).
    - **Impulse:** if armed and either it's the first event of the run, or `a > avg(last 4)·1.35 + 2` and `a > prev·1.1`, request a step and disarm.
    - **Sustained:** with at least 2 previous events, `a ≥ avg·0.98`, `a ≥ 8`, and 1100 ms since the last step, request a step.
    - Keep the last 8 deltas.
  - **Touch:** on touchend, a move over 40 px is a swipe. Use the dominant axis: up or left = next, down or right = back. `touchmove` calls `preventDefault`.
  - **Keys:** ArrowDown, ArrowRight, PageDown and Space (on the body) = next; ArrowUp, ArrowLeft and PageUp = back.

---

## 7. Shop Now: the can flies into the cart

Clicking a slide's "Shop Now" calls `preventDefault`, flies the can, and restarts the autoplay timer.

- **Can box** in the 2048-wide plate: x 806–1030, y 134–698 (224 × 564).
- **Scale:** `k` = rendered plate width / 2048, read from that slide's `.mv img` `getBoundingClientRect()`.
- **Flying element:** a fixed `div.fly`, z-index 20, pointer-events none.
  - Size: `224k × 564k`.
  - Background: the plate's `currentSrc`, `background-size: <imgWidth>px auto; background-position: −806k −134k`.
  - `border-radius: 13% / 4.2%` (the can's rounded ends).
  - `filter: drop-shadow(0 14px 18px rgba(0,0,0,.28))`.
- **Path:** a quadratic Bézier from the can's centre (`sx, sy`) to the cart's centre (`ex`, `cart.top + 0.55·height`).
  - Control point: `cx = sx + 0.8(ex − sx)`, `cy = max(6, ey − 80)`. The can stays on screen and ends by dropping into the pill.
  - Duration: 1050 ms, easeInOutCubic (`t<.5 ? 4t³ : 1 − (−2t+2)³/2`).
- **Pick-up pop:** in the first 14% of the time the scale grows to 1.06 (`1 + .06·sin(p/.14·π/2)`), then holds at 1.06 as the lift factor.
- **Scale:** `lift · (1 + (end − 1)·t^0.6)`, where `end = 0.95·cartHeight / canHeight`.
- **Rotation:** `14°·sin(πt)`, toward the cart side.
- **Fade:** opacity fades to 0 over the last 10% of the time.
- **On landing:** remove the element and bump the cart:
  - **Cart squish** (WAAPI, 560 ms, ease-out): scale `1 → (1.14, .84) at 28% → (.95, 1.08) at 58% → (1.02, .98) at 80% → 1`.
  - **Badge:** `span.badge`, created on the first add.
    - Style: `right:−6px; top:−6px`, 19 px tall, min 19 px wide, `padding:0 5px`, pill-shaped, `#fbf7f1` with `#16100a` text, Inter 700 at 11px, `box-shadow 0 2px 6px rgba(0,0,0,.25)`.
    - It shows the count. The count animates `scale 0 (first time) or 1 → 1.35 at 45% → 1` over 420 ms with `cubic-bezier(.2,.7,.3,1)`, `fill: forwards`.
  - The cart's `aria-label` becomes "Cart, N item(s)".

---

## 8. Mobile / small layout (`max-width:820px` or portrait)

- **Copy:** `left/right:16px`, `top: oy + 505u`.
- **Pill:** 34 px tall, 12.5px text, padding `0 15px 0 16px`, 1.4 px border.
- **Headline:** `min(84px, 12.6vw)`, line-height .86, `margin-top:14px`.
- **Body:** 15/22 px, max 30em, lines flow inline.
- **Buttons:** 44 px tall, auto width with 24 px side padding, 14.5px text, 12 px gap, 1.4 px outline border.
- **Nav:** links hidden; logo, search and Cart stay.
- **Dashes:** at `bottom:24px`, each `34 × 3px`, 7 px gap.
- **Arrows:** 40 px, at `top: oy + 300u`, 12 px from the edges.
- **Swipes:** horizontal or vertical swipes switch slides.

---

## 9. Reduced motion (`prefers-reduced-motion: reduce`)

- All CSS transitions are off.
- No clips play: the static plates show.
- Switches swap instantly: they set the UI and toggle `is-on`, with no streak and no dissolve.
- No autoplay.
- Shop Now only bumps the cart badge, with no flight.

---

## 10. Build notes

- Single HTML file with no libraries; fonts are embedded as base64 woff2.
- The switch, clip and flight are each one rAF loop or WAAPI animation. Use GPU transforms only, with no blur filters, no masks over video, and no per-frame layout reads (apart from the `getBoundingClientRect` calls at the start of the flight).
- Only the visible slides' videos decode.
