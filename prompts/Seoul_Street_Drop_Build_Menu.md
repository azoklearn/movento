# Seoul Street: Drop Build Menu — build prompt

Build a full-screen, three-section restaurant menu page for a fictional Korean street-food kitchen, **Seoul Street**. Each section is one dish, and each dish **builds itself** the first time its section arrives: the ingredients drop into the vessel one by one, a burst of fire or steam finishes it, and the copy fades in. The page never scrolls freely. The mouse wheel, a swipe, the arrow keys, the tabs or the chevron step one whole section at a time with an eased 0.8 s slide. The nav and tabs stay fixed and never move; only the gold underline slides to the active tab. Everything that moves inside the food scene is a pre-rendered video. Code animates only the UI. Plain HTML, CSS and JavaScript in one file, with no framework.

---

## 1. Assets (use these exact URLs)

Each section has three layers, stacked in this order inside a full-bleed `.media` box: the **start still** (empty vessel), the **build video** on top of it, and the **finished plate** still on top of that.

| Section | Layer | URL |
|---|---|---|
| 1 Bibimbap | start still (empty stone bowl) | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_184622_013f0a17-3d41-49a1-882a-6078dee5193c.png&w=1920&q=85` |
| 1 Bibimbap | build video | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261212_184711_d059fa76-242b-4d56-897a-73776729d4f7.mp4` |
| 1 Bibimbap | finished plate | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_184531_4c1d66bb-d81d-4b3f-a4df-5b0837613dc9.png&w=1920&q=85` |
| 2 Dumplings | start still (empty bamboo steamer with a parchment liner) | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_184624_3c9880c6-a7ed-4338-865e-1dee58fff0a8.png&w=1920&q=85` |
| 2 Dumplings | build video | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261212_184714_1d925bed-7735-4b54-88fb-7e8dd1e6fd54.mp4` |
| 2 Dumplings | finished plate | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_184537_8af92c4e-97aa-4845-a6ca-0ce8ff63b28f.png&w=1920&q=85` |
| 3 Chicken | start still (glazed chicken hovering over a flaming skillet) | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_184626_0ba33727-a4ae-48c6-956b-b7b21f6a337d.png&w=1920&q=85` |
| 3 Chicken | build video | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261212_184718_b4dc50b9-9931-46a3-929a-765435f3cb91.mp4` |
| 3 Chicken | finished plate | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_184544_ef140212-c090-4256-a78a-b814a7214469.png&w=1920&q=85` |

All three videos are MAGI-2 clips: **1920×1080, 25 fps, 106 frames, 4.24 s, no audio**, on a near-black stage. The plates are 2688×1520 stills of the same framing (served at 1920×1086 as WebP through the image proxy). Every layer is `object-fit: cover; object-position: 50% 50%`, full-bleed. The video tag is `<video muted playsinline preload="auto">`. Do not add a `<link rel="preload">` for the video: `preload="auto"` on the tag is enough.

### What each build video shows (times are clip time)

**Section 1, The Stone Bowl (bibimbap).** The empty dark stone bowl sits centre frame.
- 0.0–0.3 s: a scoop of white rice falls in and settles.
- 0.4 s: glossy bulgogi beef drops onto the left side.
- 0.6–0.8 s: julienned carrot and sliced shiitake rain in at the back.
- 1.0–1.2 s: scallions and blanched spinach fall in at the front.
- 1.4–1.6 s: a raw egg yolk and a dollop of gochujang drop into the centre.
- 1.8–3.2 s: a huge burst of orange flame engulfs the bowl, peaking around 2.2–2.6 s, while the bowl glides right and grows.
- 3.2–4.24 s: the flames die away, steam rises, and the bowl settles on the right half of the frame (about x 640–1310 of a 1440 frame).

**Section 2, The Steamer (dumplings).** A large round bamboo steamer fills the right of the frame and does not move.
- 0.0–0.4 s: twelve pleated dumplings fall in from the top and settle in a ring.
- 1.2–1.4 s: a small ceramic dish of chili soy sauce with sesame drops into the centre.
- 1.6 s onward: steam starts to curl up from the rim.
- 2.2–3.4 s: finely chopped scallions flutter down over the dumplings.
- 3.4–4.24 s: everything settles with steam drifting.

**Section 3, The Crunch Bucket (fried chicken).** Glazed Korean fried chicken pieces hover in a stack above a cast-iron skillet ringed with flames.
- 0.0–2.2 s: the chicken hovers and slowly sinks, sauce dripping, while sesame seeds and scallion rings start to fall from about 0.6 s.
- 2.3–2.4 s: the chicken drops into the pan with a big flame burst that fills most of the frame.
- 2.6–3.2 s: the skillet moves right and grows.
- 3.2–4.24 s: the flames fade into smoke and the skillet settles on the right side of the frame.

---

## 2. Fonts (self-hosted latin woff2)

| Family | Weight | Used for | Source |
|---|---|---|---|
| Gelasio | 400 | wordmark SEOUL STREET | Google Fonts, `https://fonts.googleapis.com/css2?family=Gelasio:wght@400` (latin woff2) |
| Gelasio | 500 | dish titles, prices, stepper digit, buttons | `https://fonts.googleapis.com/css2?family=Gelasio:wght@500` |
| Montserrat | 500 | nav links and tabs (spaced caps) | `https://fonts.googleapis.com/css2?family=Montserrat:wght@500` |
| Inter | 400 | descriptions, "8 pieces", sauce options | `https://fonts.googleapis.com/css2?family=Inter:wght@400` |

Declare each with `@font-face { font-display: swap }`. Font stacks: `--serif: Gelasio, Georgia, serif`, `--caps: Montserrat, Arial, sans-serif`, `--sans: Inter, Arial, sans-serif`. In the single-file version, embed each woff2 as a `data:font/woff2;base64,…` URL.

---

## 3. Colours

| Token | Hex | Use |
|---|---|---|
| `--stage` | `#0c0b0b` | page and section background (near-black, warm) |
| `--glow` | `#2e2c2b` | soft corner glow |
| `--cream` | `#efe3cf` | all main text, icons, the Add to order button fill |
| `--accent` | `#b9803a` | the active-link and active-tab underline (warm sesame gold) |
| `--muted` | `#958a80` | descriptions, inactive tabs, "8 pieces" |
| button text | `#16120f` | text on the cream button |
| active sauce option | `#8a6a3c` fill, `#f6ecdc` text | the selected segment |
| hairlines | `rgba(239,227,207,.28)` nav rule, `.38` control borders, `.45` tab separators | |

---

## 4. Layout system

- One design unit: `--u: min(calc(100vw / 1440), calc(100vh / 810))`. Every desktop size and position below is `calc(N * var(--u))`, measured on a 1440×810 frame.
- `html, body { height: 100%; overflow: hidden; background: var(--stage); color: var(--cream) }`. The body never scrolls; a fixed `.track` moves instead.
- `* { box-sizing: border-box; margin: 0; padding: 0 }`; buttons reset (`font: inherit; color: inherit; background: none; border: 0; cursor: pointer`). The native cursor is always visible.

### 4.1 Nav (fixed, never animates)

`header.nav`: `position: fixed; top: 0; left: 0; right: 0; z-index: 20; height: 190u; pointer-events: none` (its children get `pointer-events: auto`).

- **Bar** `.bar`: absolute, `left: 38u; right: 38u; top: 0; height: 100u`, flex, items centred, `border-bottom: 1px solid rgba(239,227,207,.28)`.
  - **Wordmark** "SEOUL STREET": Gelasio 400, 31u, `letter-spacing: .3em`, `margin-left: 30u`, no wrap.
  - **Links** at `left: 509u`, gap 66u: "MENU" (active), "OUR KITCHEN", "VISIT". Montserrat 500, 16u, `letter-spacing: .14em`, cream, opacity .82 (active 1), padding 8u 0. The active link has a 2px `--accent` underline at `bottom: -6u`, full text width.
  - **Bag icon** at `right: 22u`, 36u × 38u, inline SVG `viewBox 0 0 36 38`, stroke cream, width 2: body `M4 12h28l-2 23H6z` (round joins), handle `M12 15V9a6 6 0 0 1 12 0v6`.
- **Tabs** `.tabs`: absolute, `top: 128u`, full width, flex centred, gap 48u: "BIBIMBAP" | "DUMPLINGS" | "CHICKEN". Separators are `<i>` elements 1px × 20u, `rgba(239,227,207,.45)`. Tab text: Montserrat 500, 16u, `.14em`, `--muted`, padding 6u 4u, `transition: color .4s`; the active tab is cream.
- **Tab underline** `.line`: absolute, `top: 40u`, height 2px, `--accent`. JavaScript sets its `width` to the active tab's width and `transform: translateX(tabLeft - tabsLeft)`. `transition: transform .55s, width .55s` with `cubic-bezier(.65,0,.35,1)`. Recompute on resize and after `document.fonts.ready`.

### 4.2 Sections

`main.track`: `position: fixed; inset: 0; will-change: transform; transition: transform .8s cubic-bezier(.65,0,.35,1)`. It holds three `section.sec` elements: absolute, full width, `height: 100vh`, `overflow: hidden`, background `--stage`, at `top: 0`, `100vh` and `200vh` (use `nth-of-type`).

Overlays on each section:
- `::before` (z 1): `radial-gradient(60% 70% at 85% 15%, rgba(46,44,43,.35), transparent 70%)`, a faint warm glow in the top right.
- `::after` (z 2): `linear-gradient(180deg, rgba(12,11,11,.72) 0%, rgba(12,11,11,0) 26%)`, keeping the nav and tabs readable over steam and flames.
- Section 2 only adds a left scrim behind its copy (the steamer runs under the text): `linear-gradient(90deg, rgba(12,11,11,.9) 0%, rgba(12,11,11,.72) 33%, rgba(12,11,11,0) 56%)`, layered after the top fade.

**Copy block** `.copy`: absolute, z 3, `left: 93u; width: 560u`. Its tops are `232u` (section 1), `232u` (section 2) and `200u` (section 3).
- Title `.title`: Gelasio 500, 82u, `line-height: 1.02`, `letter-spacing: -.005em`, cream, two lines with a `<br>`.
- Description `.desc`: Inter 400, 20u, `--muted`, `margin-top: 26u`.
- Size `.size` (section 3 only): Inter 400, 18u, `--muted`, `margin-top: 22u`.
- Price `.price`: Gelasio 500, 52u, `line-height: 1`, `margin-top: 40u` (18u when it follows `.size`).
- Row `.row`: flex, gap 22u, `margin-top: 42u` (section 2 uses 80u), items centred.
- Stepper `.step` (section 1 only): 175u × 64u, `border: 1px solid rgba(239,227,207,.38)`, radius 12u, padding 0 26u, flex space-between. It holds a minus button, the quantity "1" (Gelasio 21u) and a plus button. The buttons are 28u squares holding 18u SVG icons (`viewBox 0 0 18 18`, stroke cream 1.8): minus `M3 9h12`, plus `M3 9h12M9 3v12`. Clicking changes the number, clamped to 1–9.
- Button `.add` "Add to order": height 64u, padding 0 42u, `min-width: 233u`, radius 12u, cream fill, text `#16120f`, Gelasio 23u, `transition: transform .2s`, `:active { transform: scale(.97) }`.
- Sauce segments `.opts` (section 3 only): "Soy garlic" (selected), "Yangnyeom", "Honey butter". Joined pill with a 1px `rgba(239,227,207,.38)` border, radius 9u, `overflow: hidden`, `width: max-content`, `margin-top: 42u`. Each segment is 54u high, padding 0 29u, Inter 17u, cream, with a 1px left divider (none on the first). The selected segment has fill `#8a6a3c` and text `#f6ecdc`, with `transition: background .25s, color .25s`. Clicking selects one. The Add to order button follows 36u below.
- **Chevron** `.chev`: absolute, z 3, centred (`left: 50%; translateX(-50%)`), `bottom: 80u`, 34u × 20u, opacity .9, SVG `viewBox 0 0 34 20` stroke cream 2, path `M2 2l15 15L32 2`. In sections 1 and 2 it steps to the next section; in section 3 it returns to section 1.

**Section content (exact text):**

| | Section 1 | Section 2 | Section 3 |
|---|---|---|---|
| Title | The Stone / Bowl | The / Steamer | The Crunch / Bucket |
| Description | Sizzling rice. Bulgogi beef. Gochujang. | Pork and chive. Chili soy. Twelve pieces. | Double fried. Sticky glaze. Sesame. |
| Extra | | | 8 pieces |
| Price | $19 | $15 | $22 |
| Controls | stepper − 1 + and Add to order | Add to order | Soy garlic / Yangnyeom / Honey butter, then Add to order |
| Copy reveal (clip time) | 2.0 s | 2.2 s | 1.9 s |

---

## 5. Motion

### 5.1 Section build (once per section)

Media layers: the start still is always visible. The video starts at `opacity: 0` and becomes `opacity: 1` when `.media` gets `.playing` or `.done`. The end plate starts at `opacity: 0` and becomes `opacity: 1` on `.done`. Every `.copy > *` starts at `opacity: 0`.

`build(i)` runs only the first time a section becomes active (guarded with `data-built`):
1. `video.currentTime = 0; video.play()`. If the play promise rejects, jump straight to the finished state.
2. When the video is playing, add `.playing`, so it covers the start still with no visible change, because the clip's first frame is that still.
3. A `requestAnimationFrame` loop watches `video.currentTime`. As soon as it passes the section's `data-reveal` time (2.0 / 2.2 / 1.9 s), add `.shown` to the section. Then all copy children fade in: `transition: opacity .35s ease-out`, with delays 0 / .05 s (second child) / .09 s (third child onward). This is the reel's beat: the copy pops in all at once, mid-build.
4. On `ended`, swap `.playing` for `.done`: the end plate (the same frame) sits on top and the section holds on the finished dish for good.
5. Failsafe: if the video has not started 9 s after `build()`, show the finished state.

Section 1 builds on load as soon as its video fires `canplaythrough`, or after a 4 s fallback timer. Sections 2 and 3 build when the slide into them lands (0.8 s after the step). Clips play at `playbackRate` 1.

### 5.2 Section stepping

`goTo(i)`: clamp i to 0–2 and ignore it if it equals the current index or a slide is running. Set the index, update the tabs (the `.on` class and the underline slide) right away, and set `track.style.transform = translateY(-i * 100vh)`, an 0.8 s `cubic-bezier(.65,0,.35,1)` slide. After 800 ms, clear the busy flag and call `build(i)`. **The nav and tabs never hide, fade or move.**

Triggers:
- **Wheel** (`passive: false`, `preventDefault`). Never wait for wheel silence. Normalise `deltaMode` (line ×33, page ×innerHeight) and use the larger of deltaY and deltaX. Keep the last 8 absolute deltas.
  - A gap over 180 ms since the last event starts a new run and re-arms.
  - A delta below 0.97× the previous one (an inertia tail) re-arms.
  - **Impulse** = armed and (first event of a run, or delta > 1.35 × the average of the previous 4, + 2) → one step, then disarm.
  - **Sustained** = at least 2 previous events, delta ≥ 0.98 × average ("average" = the mean of the previous 8 deltas at most), delta ≥ 8, and 1.1 s since the last step → one step.
  - `step(dir)` ignores steps past the first or last section and keeps steps at least 1100 ms apart. A request made too early is queued, one deep, and fires when the 1.1 s window ends.
- **Touch**: a vertical move over 40 px (and larger than the horizontal move) steps once per touch, up or down.
- **Keys**: ArrowDown, PageDown and Space step forward; ArrowUp and PageUp step back (`preventDefault`).
- **Tabs**: clicking a tab calls `goTo(tab index)` directly.
- **Chevron**: sections 1 and 2 step forward; section 3 calls `goTo(0)`.

Expose `window.__menu = { goTo, step, build, idx }` for testing.

---

## 6. Small screens (width ≤ 820 px, or portrait narrower than 3:4)

Unit: `--m: min(calc(100vw / 390), 1.3px)`.
- Bar: `left/right: 16m`, height 62m. Wordmark 17m with no left margin. The nav links are hidden. Bag icon 26m × 28m, flush right.
- Tabs: `top: 76m`, gap 16m, text 12m with `.12em` tracking, separators 14m high, underline at `top: 28m`.
- Media: `.media` stays at `inset: 0`; the img and video layers take `top: auto; bottom: 0; height: 62%`, object-position `68% 50%` (section 2: `60% 50%`), so the dish fills the lower part of the screen.
- Hide the `::before` glow. Add a `.media::after` fade where the video starts: `top: calc(38% - 1px); height: 32%`, `linear-gradient(180deg, #0c0b0b 0%, rgba(12,11,11,.85) 25%, rgba(12,11,11,.4) 60%, rgba(12,11,11,0) 100%)`. The video then melts into the page background with no visible edge.
- Copy: `left: 22m; width: 346m; top: 122m` in every section. Title 40m, description 14m (`margin-top: 12m`), size 13m (8m), price 30m (14m, or 8m after size), row `margin-top: 16m` (section 2 too), gap 12m.
- Stepper 118m × 44m (padding 0 14m, text 16m, radius 10m, 26m buttons, 14m icons). Button height 44m, padding 0 22m, text 16m, radius 10m, no min-width. Segments 40m high, padding 0 13m, text 13m, radius 8m, `margin-top: 16m`; the button is 14m below the segments.
- Chevron: `bottom: 18m`, 26m × 15m.
- Tablets (width ≥ 600 px within that range): media `height: 52%`, fade `top: calc(48% - 1px); height: 26%`.

---

## 7. Reduced motion

With `prefers-reduced-motion: reduce`: no transitions on the track or the tab underline, and the copy is fully visible at once. `build()` jumps straight to the finished state (`.done` plus `.shown`), so the end plate shows with no video playback. Steps still work but land instantly.

---

## 8. Accessibility

Buttons have aria-labels: "Bag", "Less", "More", "Next dish" and "Back to top". The end plates have alt text ("Stone pot bibimbap", "Steamed dumplings", "Korean fried chicken"); the start stills have empty alt. The first title is an `h1`; the other two are `h2`.
