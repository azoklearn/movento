# Lumen & Wick — "Forming Object" candle landing (hero + scroll panel + grid)

Build one single-page website for a fictional premium candle house called **Lumen & Wick**. It is a fixed full-screen stage with three states: (1) a cream loading screen whose small portrait video tile grows to a full-bleed dark hero, (2) a cream rounded panel that rises over the bottom 37.5% of the hero on the first scroll, and (3) the same panel taking over the screen while two tilted photo tiles grow and straighten into an editorial photo grid. Everything is scroll-linked and reverses when scrolling back up. No other sections, no footer.

## 1. Media (use these exact URLs, nothing is re-hosted)

| Asset | URL | How it is used |
|---|---|---|
| Hero video (Kling 3.0, 1276×720, 5.04 s, no sound): for ~2.1 s the jar exists only as a shimmering cloud of thousands of glowing amber particles and wax droplets in its exact shape, with particles streaming up from the rim; at ~2.4 s the flame appears first at the top, then the particles condense into solid amber glass from the rim down and the base up (~2.7–3.6 s), the cream label resolves (~3.9–4.2 s) and the candle holds still | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261129_074232_e46c42af-f698-4426-8a68-ef2865859682.mp4 | `<video muted playsinline preload="auto">`, no loop, no autoplay attribute (started by script), object-fit cover, covers the whole stage. Plays once and holds its last frame. |
| Video poster (start frame: the jar made of glowing amber particles, 2688×1520) | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261129_074107_a654ec59-243b-4b13-8c7c-b5b5494e3a9b.png&w=1600&q=85 | A div behind the video with this as background-image, cover, centred. |
| Photo sheet (2880×2880, 2×2 grid with thin white gutters): TL woman in cream high-neck knit smelling a lit amber candle facing left; TR the same woman, eyes closed, candle at her cheek on a dark warm backdrop; BL a hand lighting an amber candle with a long match; BR top-down stone tray with a lit candle, dried orange slices, cinnamon, a bowl of matches, linen | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261129_065447_3be331e2-131d-4a8a-9536-15be32842c1a.png&w=2400&q=85 | One sheet, cropped by CSS per cell (see "cell crop" below). Preload it with `<link rel="preload" as="image">`. |
| Product plate (finished lit jar, 2688×1520) | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261129_065442_c1705a89-4082-4678-9314-ff89de986495.png&w=1600&q=85 | Third shot of the photo-card montage: background-size 290% auto, background-position 50% 60% (a close-up of the jar). |
| Smooth scroll | https://unpkg.com/lenis@1.1.13/dist/lenis.min.js | Global `Lenis`. |

**Cell crop (how one sheet cell fills any box):** the box has `container-type:size; overflow:hidden`. Inside it a child `.ph` is absolutely centred (`left:50%; top:50%; transform:translate(-50%,-50%) scale(var(--k,1))`), square (`aspect-ratio:1`), with width `calc(max(100cqw,100cqh)*1.03)`, background-image = the sheet, `background-size:201.5% 201.5%`, and background-position `0 0` (TL), `100% 0` (TR), `0 100%` (BL) or `100% 100%` (BR). The 201.5% removes the white gutters and the 1.03 overscan hides the cell edges, so each photo behaves like object-fit cover.

## 2. Fonts (self-host the latin woff2 files; font-display:block)

| Family | Weights | Source | Used for |
|---|---|---|---|
| Inter (variable 100–700) | 100, 300, 400, 500, 600 | https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2 | Body, nav, hero title (100), section title (100 + 600), labels (500) |
| Libre Caslon Text | 400 | https://fonts.gstatic.com/s/librecaslontext/v5/DdT878IGsGw1aF1JU10PUbTvNNaDMfq41-I.woff2 | Logo wordmark, award year "1872" |
| Fraunces | 300 | https://fonts.gstatic.com/s/fraunces/v38/6NUu8FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0K7iN7iQcIfJD58nht1Yc7qv8.woff2 | Text card heading |

Chosen by glyph comparison with the design: Inter 100 has the straight-sided M of the thin "LUMEN" title.

## 3. Head, tokens and the unit system

- `<title>Lumen &amp; Wick — Slow light candles</title>`, viewport `width=device-width, initial-scale=1`.
- Colour tokens: stage `#181616`, stage2 `#2a2723`, amber `#e3a04a`, panel cream `#f3e7d5`, ink `#1a140c`, text card `#221d18`, photo-card placeholder `#2a2320`.
- Landscape unit: `--u: min(100vw/1440, 100vh/900)` (1 u = 1 px on a 1440×900 screen). Portrait tier (`@media (max-aspect-ratio:1/1)`): `--u: min(100vw/390, 100vh/844)`.
- All small text uses `max(11px, …)` floors.
- `html, body` background cream `#f3e7d5`, ink text, Inter, antialiased; `body{overflow-x:hidden}`; links inherit colour, no underline.
- Page height: a spacer of `100vh + 0.91 × 100vh` (set in JS from innerHeight). Everything visible lives in `#stage`: `position:fixed; inset:0; overflow:hidden; background:#f3e7d5`.

## 4. DOM in order (desktop measurements at 1440×900)

Stacking: loader glow and caption (bottom), video layer, nav z 20, hero side UI z 11, title block / Discover / Explore z 12, panel z 30.

1. **Loader glow**: circle 620u, centred at left 50%, top 60%, radial-gradient(closest-side, rgba(227,160,74,.55), rgba(227,160,74,.22) 45%, transparent 100%), blur 18u.
2. **Loader caption** "Where slow light begins.": full-width centred line at top 80.6%, Inter 300, 13u, rgba(26,20,12,.55), letter-spacing .01em.
3. **Video layer `.vid`**: absolute inset 0, background `#181616`, `clip-path: inset(var(--ct) var(--cr) var(--cb) var(--cl) round var(--cr0))`. Holds the poster div and the video, both absolute inset 0, 100%×100%, object-fit cover, centred. An `::after` overlay adds side shading `linear-gradient(90deg, rgba(14,12,11,.35), transparent 30%, transparent 62%, rgba(14,12,11,.35))` with opacity = grow progress.
4. **Nav** (absolute top 0, height 72u, colour driven by `--navc`, starts ink, ends white):
   - Logo "LUMEN & WICK", Libre Caslon Text 24u, line-height 1, letter-spacing .01em, at left 32u, top 24u, link to /.
   - Links "OUR STORY", "PRODUCTS", "SUSTAINABILITY": centred (left 50%, translateX(-50%)), top 28u, gap 40u, Inter 500 13.5u, letter-spacing .02em, plain links to /.
   - Menu icon: right 30u, top 29u, 46u × 23u (min 24×24 touch), two 1.5 px lines top and bottom.
   - Hairline: left 32u to right 30u, top 71u, 1 px currentColor at .55 opacity.
5. **Hero side UI** (white text):
   - Note at left 2.2%, top 12.9%: "Discover the world of Lumen & Wick" (Inter 500, 13.5u) + pill "EST 1872" (12u, letter-spacing .08em, padding 3u 12u, 1 px amber border, fully rounded, 10u left margin); below with 10u gap, two lines "Premium candles for slower days, / brighter moments." 13u, line-height 1.45, 80% opacity.
   - Award card at left 2.3%, top 28.6%, width 22%, height 24.6%: 1 px border rgba(227,160,74,.75), radius 16u, centred text, padding-top 20u. Row: laurel branch SVG (46u × 62u, stroke #f3e7d5 1.3, a curved stem with five leaf pairs), centre "SINCE" (9.5u, letter-spacing .2em, amber, 500) over "1872" (Libre Caslon 36u), mirrored laurel; then "The art of slow light" (Inter 300, 22u, 14u above); "Hand-poured. Naturally inspired. / For a more beautiful tomorrow." (12.5u, line-height 1.45, 80%); a thin arrow (36u wide) 12u below.
   - Photo card at left 2.3%, top 55.6%, width 22%, height 31.8%, radius 14u, overflow hidden, background #2a2320: three stacked shots: sheet TL, sheet BL, product plate close-up. Only one is visible at a time.
6. **Title block** (shared element, white in the hero): `h1` "LUMEN" Inter 100, 112u, line-height .82, letter-spacing -.005em; paragraph 28u below, width 390u, Inter 400 16.5u, line-height 1.6: "More than a candle. Lumen & Wick creates moments of calm with pure ingredients, timeless design and the gentle glow of nature's own light." Hero slot: left 69.1%, top 35.2%. Loader slot: horizontally centred, top 10.6% (same size, ink colour). Two invisible copies of the block mark the two slots; the visible block is positioned at the hero slot and moved by transform.
7. **Hero "DISCOVER →"** at left 69.1%, top 62.4%: Inter 500 15u, letter-spacing .32em, 16u gap, then a 34u arrow.
8. **"EXPLORE MORE"** centred at top 94.3%: Inter 500 13u, letter-spacing .24em, with a 1 px × 40u vertical line 10u below (70% opacity). Colour goes from ink to white with the nav.
9. **Panel** `<section>`: absolute, full width, height 91vh, cream, top corners radius 28u, `transform: translateY(top)`, z 30. Contents (panel-local coordinates):
   - Title "OUR RITUAL": "OUR " Inter 100 + "RITUAL" Inter 600, line-height .82, ink, transform-origin 0 0. Its own font size is the step-2 size (104u); it is scaled down to the step-1 size (88u) by transform.
   - Copy (two layered copies, centred and left-aligned, cross-faded): width 430u, Inter 14.5u, line-height 1.55, rgba(26,20,12,.82): "Small moments. A deeper pace. Lumen & Wick turns everyday rituals into something more, with candles crafted for the art of slow living."
   - "DISCOVER →" link, ink.
   - Text card: background #221d18, text #f3e7d5, radius 14u, padding 30u. A 26u round outline icon with a plus at top-right (14u inset); heading "What is the art / of slow evenings?" Fraunces 300 33u, line-height 1.18; body "It's the pause between the noise, the warmth of a candle and the comfort of simply being." 13.5u, line-height 1.55, 85%, max-width 330u; "Learn more →" bottom-right (30u, 26u), 13u, underlined with a 1 px line.
   - Tile L (sheet TR, the woman with eyes closed) with a ↗ circle icon; Tile R (sheet BR, the tray) with a → circle icon. Both radius 14u, shadow `0 10u 30u rgba(26,20,12,.18)`. Tile R stacks above the text card, which passes under it while they move. Icons: 26u (min 22 px), 1 px white border, centred SVG.

**Panel slots (invisible measuring boxes, panel-local):**

| Slot | Step 1 (peek) | Step 2 (grid) |
|---|---|---|
| Title | centred, top 9.2vh, 88u | left 24u, top 22u, 104u |
| Copy | centred, top 9.2vh + 96u, centred text | right 170u, top 20u, left-aligned |
| Discover | centred, top 9.2vh + 192u | left edge = left edge of the left-aligned copy, top 92u |
| Tile L | centre at 12.5vw / 13.7vh, 144u square | left 24u, top 128u, width 56% − 32u, bottom 16u |
| Tile R | centre at 89.7vw / 22.5vh, 144u square | right 24u, bottom 16u, width 44% − 32u, height 58% of (panel − 160u) − 16u |
| Text card | (off-screen right) | right 24u, top 128u, width 44% − 32u, height 42% of (panel − 160u) |

## 5. Portrait tier (phones and upright tablets: max-aspect-ratio 1/1)

- Nav: links hidden; logo left 20u, top 22u, 19u (min 14 px); menu right 20u, top 20u, 30u wide; hairline 20u to 20u at top 58u; nav height 60u.
- Title block centred (text-align centre): "LUMEN" 76u; paragraph width 320u, 13.5u (min 12 px), 16u below, auto margins. Both the hero slot and the loader slot are centred at top 12.2%, so the shared title only fades colour while staying in place.
- Hero DISCOVER centred at top 30.6%.
- Video and poster: not full-cover. Width `min(260vw, 150vh)`, aspect 1276/720, centred at left 50%, top 44%, with a vertical mask `linear-gradient(to bottom, transparent, #000 14%, #000 86%, transparent)` so it melts into the stage. The jar sits at roughly half the screen width, between the copy and the cards.
- Note hidden. Award card left 4.6%, bottom 10.4%, width 44%, auto height, padding 14u 10u 12u, laurels 26u × 36u, year 26u, title 16u, copy 11 px with `white-space: nowrap` and slightly tighter letter-spacing so each line still fits at 390 px. Photo card right 4.6%, bottom 10.4%, width 44%, height 168u.
- Explore More at 93.2%, line 24u. Caption at 77%. Glow 420u.
- Panel step 1: title 50u at top 8vh; copy width 300u at 8vh + 58u; discover at 8vh + 150u; tiles 76u squares at left 14u / 8vh + 140u and right 14u / 8vh + 162u (flanking the Discover link).
- Panel step 2: title 56u at left 16u, top 18u; copy (width 300u) at left 16u, top 76u; discover at left 16u, top 174u; Tile L full width (16u margins) from top 206u down to 33% + 16u above the bottom; text card bottom-left and tray bottom-right, each 50% − 22u wide and 33% − 12u tall, 16u from the bottom. Text card: padding 14u, heading 19u with 30u right padding, body hidden, "Learn more" at right 14u, bottom 12u.
- The loader tile in portrait is 50vw wide × 32vh tall (landscape: 18.3vw × 36vh), centred at x 50%, y 60%.

## 6. Opening animation (auto, once), all driven by one requestAnimationFrame loop

Timings are the reference reel's measured times × 1.6. t = seconds since start. Start = the video's `canplay`, or a 2.5 s failsafe, whichever comes first. At start: remove the `pre` class (which hid the side UI at opacity 0) and call `video.play()`. Scrolling (Lenis) is stopped until the intro ends.

| Element | Start | End | Motion | Easing |
|---|---|---|---|---|
| Loader idle | 0 | 0.59 | tile shows the playing video, glow and caption visible | — |
| Video clip: tile → full bleed | 0.592 | 1.488 | clip-path insets go from the tile rect to 0 (top, bottom, left, right); corner radius 4 px → 0; side shading opacity 0 → 1 | cubic-bezier(.88,.08,.48,.84), fitted to the reel (slow start, fast middle, short settle) |
| Glow | 0.592 | ~1.15 | opacity 1 → 0 (1 − grow × 1.6) | follows grow |
| Caption | 0.592 | 0.942 | opacity 1 → 0 | linear |
| Title block (shared) | 0.96 | 1.488 | translate from loader slot offset to 0 (moves down-right into the hero slot) | easeInOutCubic |
| Title, nav, Explore colour | with grow | grow ≈ 0.71 | rgb(26,20,12) → white (channel = lerp(ink, 255, clamp(grow × 1.4))) | follows grow |
| Award card and photo card | 1.168 | 1.488 | slide in from beyond the left edge: translateX from −(offsetLeft + width + 20 px) to 0 (portrait: the photo card comes from beyond the right edge) | easeOutCubic |
| Note and hero Discover | 1.232 | 1.6 | opacity 0 → 1, translateY 12 px → 0 | easeOutCubic |
| Intro done | 1.65 | — | `introDone = true`, Lenis starts | — |

The hero video keeps playing through the whole intro and ends on the lit candle.

**Photo card montage:** from t = 1.168, hard cuts (no crossfade) every 2.08 s (reel 1.30 s × 1.6), cycling TL → BL → plate close-up. Each shot has a slow push-in: `--k` = 1 + 0.06 × (time within shot / 2.08).

## 7. Scroll interactions (scroll-linked, reversible)

- Lenis: `lerp .06, smoothWheel true, syncTouch true, syncTouchLerp .06`. lenis@1.1.13 ignores autoRaf, so call `lenis.raf(now)` inside the single rAF loop. s = `lenis.scroll`, H = innerHeight, W = innerWidth.
- **Panel:** top = max(H − s, 0.09 H); `transform: translateY(top)`. Step 1 (peek) is reached at s = 0.375 H (panel covers the bottom 37.5%). Step 2 ends at s = 0.91 H (panel top just under the nav). Max scroll = 0.91 H.
- **Hero foreground** (note, award, photo card, hero Discover, Explore More, title block) moves up 1:1 via the CSS `translate` property: `translate: <intro x> <intro y − s>`. Each element fades and blurs as its centre nears the top: o = clamp((offsetTop + height/2 − s − 0.1 H) / (0.32 H)); opacity = intro opacity × o; `filter: blur((1 − o) × 9 px)` while o < 1. Before any scroll every element is fully visible: o = 1 at s = 0, and the formula is blended in over the first 0.04 H of scroll. The video stays pinned and is covered by the panel.
- **Grid progress:** g = clamp((s − 0.375 H) / (0.535 H)), linear in panel travel, as measured on the reel.
  - Title: translate lerp(step-1 slot, step-2 slot, g), scale lerp(h1/h2, 1, g), transform-origin 0 0.
  - Copy: both copies translate between the slots; the centred one fades out and the left one fades in over g 0.38 → 0.46.
  - Discover: translate between the slots.
  - Tile L and Tile R: left, top, width and height lerp from the step-1 square to the grid rect (real size change, so the cell crop re-covers at every aspect).
  - Tile rotation trails the panel: target −12° × (1 − g) for L and +12° × (1 − g) for R, followed each frame with factor f = 1 − (1 − 0.14)^(dt × 60).
  - Text card sits in its grid slot and slides in from the right: k follows clamp((g − 0.3) / 0.6) with the same trailing factor f; `translateX((1 − easeOutCubic(k)) × (W − slotLeft + 30))`.
- Resize: re-measure every slot (panel-local `getBoundingClientRect` minus the panel's), the loader tile rect, the title offset and the spacer height.

## 8. Reduced motion

`prefers-reduced-motion: reduce`: no intro (clip insets 0, glow and caption hidden, title, nav and Explore white), video jumps to its last frame once loaded, no Lenis (native scroll drives the same scroll-linked layout), no CSS animations or transitions.

## 9. Acceptance checklist

- Loader: cream page, ink "LUMEN" and copy centred near the top, small video tile with an amber glow, caption, Explore More; the copy never overlaps the tile.
- The tile grows into a full-bleed dark hero on the fitted curve, while the title glides to the right side and turns white, the cards slide in from the left and the note and Discover fade in.
- Hero video: the wax swirl forms the jar and the flame lights; it plays once and holds.
- The photo card hard-cuts every ~2 s with a slow push-in.
- First scroll: the cream panel rises over the bottom 37.5%; the hero text and cards scroll up, fade and blur; tilted tiles flank the centred "OUR RITUAL".
- Second scroll: the panel stops just under the nav; the portrait tile grows into the big left photo, the tray tile into the bottom-right slot, both straightening slightly after the panel; the text card slides in from the right; the title goes top-left and the copy top-right.
- Scrolling back up reverses everything.
- Checked at 1440×900, 768×1024 and 390×844: nothing off-screen, no overlaps, text ≥ 11 px, touch targets ≥ 24 px.
