# Red Tile Soda: Cherry Float — build prompt

Build a single-page scroll story for a fictional soda bar, **Red Tile Soda**, whose product is the **Cherry Float**. A real glass of the drink is built step by step by gold and glass bar tools as you scroll: syrup, ice, soda, cream, cocoa, a stir and two cherries. The whole build is one chroma-green video keyed out live in WebGL and scrubbed frame by frame by the scroll position. Four full-height sections of text sit on the left, the glass stays fixed on the right side of the screen, a handwritten note names each step, and the last section brings in a product card. Plain HTML, CSS and JavaScript in one file; no framework.

---

## 1. Assets (use these exact URLs)

| Asset | URL | Use |
|---|---|---|
| Build clip, original (Seedance 2.5, upscaled, 1080×1920, 24 fps, 361 frames, 15.04 s) | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261211_150315_39226edb-0050-43ce-8e18-5664045f3339.mp4` | Source A of the spliced build clip |
| Soda-step clip (Seedance 2.5, upscaled, 1080×1920, 24 fps, 97 frames, 4.04 s) | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261211_184302_9ba11d5a-ed37-4ff5-a21d-db8b1d7336fc.mp4` | Source B: replaces the original soda step |
| Empty-glass still (1520×2688 PNG, an approximation of the clip's first frame: the glass is drawn slightly differently) | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261211_090451_b2391564-aa45-40cf-8781-f70f9da2b319.png` | Shown until the first clip frames are ready, and for reduced motion |
| Finished-drink still (1520×2688 PNG) | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261211_100115_3e8b073c-0b4a-4dca-a752-dfcd54eff77f.png` | Reduced motion, last 0.3 s of the timeline |

Load both stills through the image proxy, 1080 px wide, with `crossOrigin = 'anonymous'`:
`https://images.higgs.ai/?default=1&output=webp&url=<encodeURIComponent(url)>&w=1080&q=85`

Both clips and stills are 9:16 frames on a flat chroma green of about rgb(6, 162, 66). The glass is centred horizontally: its rim is at **54.7 %** of the frame height, its base at **89.2 %**, and it is **45.6 %** of the frame width wide. Every tool glides in from the top of the frame, does its step and glides back out of the top.

### What the clip shows (final spliced timeline, 355 frames = 14.79 s at 24 fps)

| Clip time | Step |
|---|---|
| 0–0.5 s | Empty clear tumbler with a sculpted glass mountain inside its base |
| 0.5–3.45 s | A fluted rose-gold jigger tilts in from the top right and pours a glossy dark cherry syrup ribbon over the mountain; it pools ruby red at the base |
| 3.45–5.2 s | Slim gold claw tongs drop crystal-clear square ice cubes in one by one |
| 5.2–8.9 s | A teardrop clear glass bottle comes down over the glass, tips **forward toward the camera** (its round base going back, so it is foreshortened and stays fully on screen) and pours fizzing soda; the drink turns softly pink and fills to just under the rim |
| 8.9–10.45 s | A ribbed glass jug of blush-pink cream comes in from the top right and pours a flat foam layer level with the rim |
| 10.45–11.65 s | A fine gold sieve with a long handle reaching off the right edge dusts cocoa onto the foam |
| 11.65–13.3 s | A twisted gold bar spoon stirs; red swirls spiral up through the ice |
| 13.3–14.79 s | Two glossy cherries fall from the top: one lands on the foam, one catches on the rim by its stem |

### Splicing the build clip at load time

The page plays one 355-frame sequence made from the two clips:

1. Frames **0–123** of clip A, unchanged.
2. Frames **124–126**: a blend of clip A frames 124–126 (underneath, full opacity) with clip B frames 0–2 drawn on top at opacity **1/4, 2/4, 3/4**.
3. Frames **127–220**: clip B frames 3–96.
4. Frames **221–354**: clip A frames 227–360.

Clip B is slightly smaller and offset in its frame, so every clip B frame is drawn **transformed** to line up with clip A's glass. In 1080×1920 frame space, fill the frame with `#08a443` on the left strip (x 0–10), then draw the B frame at **x = 9, y = −3, width = 1099, height = 1954**. Scale those four numbers by `cw / 1080` when the cache frames are smaller than 1080 wide.

---

## 2. Fonts

| Role | Family | Settings | Public source |
|---|---|---|---|
| Headlines, logo, card title, price | **Newsreader** (variable, optical size axis) | weight 540 (logo and price 520), `font-variation-settings: "opsz" 72` for headlines, `"opsz" 60` card title, `"opsz" 48` logo and price | `https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400..600&display=swap` |
| Body, nav, buttons, tags | **Instrument Sans** | 400–600 | `https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..600&display=swap` |
| Handwritten step notes | **Gaegu** | 400 | `https://fonts.googleapis.com/css2?family=Gaegu&display=swap` |

In the standalone file all three are embedded as base64 woff2 `@font-face` rules (`font-display: swap`), Latin subset: Newsreader 400–600, Instrument Sans 400–600, Gaegu 400.

Fallbacks: `'Newsreader', Georgia, serif`, `'Instrument Sans', system-ui, sans-serif`, `'Gaegu', cursive`.

---

## 3. Colours and scale

```
--page:   #ecebec   page background (cool off-white)
--shade:  #d2cfd0
--syrup:  #612420
--foam:   #f1dcdc
--accent: #8f5a54   step numbers, notes, buttons, tag text
--ink:    #261616   all text
```

The design is drawn on a 1440×900 canvas. One design pixel is `--u: min(100vw / 1440, 100vh / 900)`, so the layout scales with whichever side is tighter. All sizes below are in `--u` unless marked px.

Global: `box-sizing: border-box`, no margins, `-webkit-font-smoothing: antialiased`, background `--page` on html and body, and `overflow-x: clip` on body only (`overflow-x: hidden` on html or body would break the sticky `.pin` blocks).

---

## 4. Layout and every element

### Fixed stage (z-index 1, pointer-events none, fixed full screen)

- **#shadow**: an ellipse under the glass base. Radial gradient `closest-side, rgba(38,22,22,.26), rgba(38,22,22,.10) 55%, transparent`. Left = glass centre − 0.42 × glass width, top = glass base − 0.07 × glass width, width 1.35 × glass width, height 0.16 × glass width.
- **#glass**: a WebGL2 canvas (premultiplied alpha) that draws the keyed clip frame. It is sized and positioned to cover only the visible part of the frame rectangle (see "Frame placement"), at device pixel ratio capped at 2.

### Nav (fixed, z-index 5, height 102, padding 0 48, flex, items centred)

- Logo **"Red Tile Soda"**: Newsreader 520, `opsz 48`, size max(17px, 30), letter-spacing −0.02em, ink, links to `#s1`.
- Centre links, absolutely centred, gap 64: **MENU**, **THE BUILD**, **VISIT** (to `#s2`, `#s3`, `#s4`). Instrument Sans 500, max(11px, 13), letter-spacing 0.24em, uppercase, ink.
- Right pill **"ORDER 3"**: margin-left auto, Instrument Sans 600, max(11px, 13), letter-spacing 0.2em, white on `--accent`, radius 999, padding 11 × 24, min-height 28px.

### Handwritten note (fixed, z-index 4, one at a time)

Gaegu, max(20px, 38), `--accent`, line-height 1, rotated −6°, no wrap, starts at opacity 0. After the text, an SVG arrow (62 × 40, overflow visible, stroke currentColor 2.4, round caps and joins, no fill) with path `M2 4 C 18 6, 30 30, 56 30 M46 22 L57 30 L47 37`, positioned right −78, bottom −18 of the note so it curls down and right toward the glass.

### Sections (main, z-index 3, each section `position: relative`; inside each, a sticky `.pin` 100vh tall at top 0, overflow hidden)

Heights: `#s1` 100vh, `#s2` 130vh, `#s3` 130vh, `#s4` 160vh (total 520vh).

Shared text styles:
- **.step** number: left 56, top 178, Instrument Sans 500, max(13px, 24), `--accent`, letter-spacing 0.02em.
- **.copy**: left 46, bottom 300, Instrument Sans max(14px, 23), line-height 1.42, ink, max-width 420.
- **.head**: left 40, bottom 118, Newsreader 540, `opsz 72`, size 118, line-height 0.9, letter-spacing −0.028em, ink, no wrap. The text is inside `.line > span`; `.line` is `display: block; overflow: hidden; padding: .22em 0 .14em; margin: -.22em 0 -.14em` so the reveal mask never clips the tall glyph tops. **Fit:** on desktop, after layout and again when fonts load, any headline whose natural width would pass `glass centre − 0.5 × glass width − 28 px` gets its font-size scaled down by `room / width` (room = that limit − the headline's left edge) so it ends before the glass (only "Fizz in the middle" is affected on 16:9 screens).

Content, exactly:

1. **#s1**: copy "Dark cherry, cold soda and / a blush cream float." (line break after "and"); h1 **"Cherry Float"**.
2. **#s2**: step "01"; copy "A rich, tart cherry syrup / sets the foundation."; h2 **"Cherry first"**.
3. **#s3**: step "02"; copy "Crisp ice and sparkling soda / lift the flavours and add sparkle."; h2 **"Fizz in the middle"**.
4. **#s4**: step "03"; the product card.

### Product card (in #s4)

Absolute: left 64, bottom 150, width 520, padding 40 / 38 / 34, radius 22, background `rgba(246,244,244,.9)`, box-shadow `0 1px 0 rgba(255,255,255,.6) inset, 0 20px 50px -30px rgba(38,22,22,.25)`. Hidden by default (opacity 0, translateY 24, pointer-events none).

- Title **"Cherry Float"**: Newsreader 540, `opsz 60`, size 60, letter-spacing −0.025em, line-height 1, margin-bottom 14.
- Text "Dark cherry syrup, crisp soda, iced and topped with a blush cream float and cocoa dust.": max(14px, 23), line-height 1.42, margin-bottom 22.
- Tags **Iced**, **Sparkling**, **Real cherry**: flex, gap 12, margin-bottom 24, wrap; each max(12px, 18), `--accent` text on `rgba(143,90,84,.12)`, radius 999, padding 5 × 18.
- Bottom row: flex, space-between, top border `1px solid rgba(38,22,22,.12)`, padding-top 26. Price **"$8"** in Newsreader 520 `opsz 48` size 46; button **"ORDER NOW"**: Instrument Sans 600, max(11px, 16), letter-spacing 0.2em, white on `--accent`, radius 999, padding 17 × 60, min-height 32px.

---

## 5. Frame placement (the video's rectangle on screen)

Desktop (width > 820 and landscape):
- Frame height **Hf = viewport height**, width **Wf = Hf × 9/16**, top **0** (the frame's top edge is always the top of the screen, so nothing is cut at the top).
- Frame left **fx = min(W − Wf, 0.6 × W − Wf/2)**: the glass sits at about 60 % of the screen width.
- **Right-edge extension**: the quad continues past the frame's right edge to the screen edge, with texture u running from 0 to `ext = (W − fx) / Wf`. With `CLAMP_TO_EDGE` the frame's last pixel column is stretched across that strip, so the sieve's long handle (the only thing that reaches the frame's side edge) carries on to the screen edge; the green there is keyed out like the rest.

Phones and tablets (width ≤ 820 or portrait):
- Hf = min(W × 16/9, 0.84 × H), Wf = Hf × 9/16, top 0.
- If Wf ≥ W the frame is centred (fx = (W − Wf)/2, no extension); otherwise use the desktop rule.

Glass geometry for notes and shadow: centre x = fx + Wf/2, base y = 0.892 × Hf, glass width = 0.456 × Wf, glass height = (0.892 − 0.547) × Hf.

The canvas covers x from max(0, floor(fx)) to min(W, ceil(fx + Wf × ext)) and y from 0 to min(H, ceil(Hf)); its pixel size is that rectangle × DPR. Recompute on resize.

---

## 6. WebGL keying shader

Two textures (current frame A and next frame B) and a mix value. Fragment shader, per texture:

```
K = vec3(.024, .635, .259)                       // the screen green in 0–1
d = c.g − max(c.r, c.b)
a = 1 − smoothstep(.07, .24, d)                  // matte
if (.02 < a < .98) c = clamp((c − (1 − a)·K) / a, 0, 1)   // unmix the green share of edge pixels (no grey rim)
c.g = min(c.g, max(c.r, c.b) · .96)              // spill clamp
```

Erode the matte about one texel: sample the matte at ±1 texel in x and y, take the minimum `e`, then `a = min(a, mix(a, e, .85))`. This removes the thin compression fringe along tool edges.

Blend the two frames **premultiplied**: `k = mix(vec4(A.rgb·A.a, A.a), vec4(B.rgb·B.a, B.a), uMix)`. Mixing unpremultiplied colours leaks the keyed-out green of one frame into the other as a grey ghost.

Edge fade multiplier: `smoothstep(0, fadeL, u) · (fadeR > 0 ? 1.0 − smoothstep(1 − fadeR, 1.0, u) : 1) · smoothstep(0, fadeTop, v) · (1.0 − smoothstep(.99, 1.0, v))` (never write smoothstep with edge0 > edge1: it is undefined in GLSL), with fadeL = 0.01 when the frame's left edge is on screen (else 0.002), fadeR = 0 when the right edge is extended (else 0.002), fadeTop = 0.002 (0.08 only if the frame top were below the screen top). Output `o = k · edge`. Blend mode `ONE, ONE_MINUS_SRC_ALPHA`, clear to transparent.

Upload textures with `texImage2D(RGBA, RGBA, UNSIGNED_BYTE, ImageBitmap)` only when the bitmap changes (RGB uploads from GPU bitmaps force a slow readback). Skip the whole draw when the frame pair and the mix (rounded to 1/16) are unchanged.

---

## 7. Frame cache (why: a `<video>` cannot seek smoothly frame by frame)

A blob Web Worker loads everything off the main thread:
1. `importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js')`. A blob worker cannot resolve relative paths: every URL it uses (script and clips) must be absolute; if you self-host, build it on the page with `new URL(path, location.href).href` and pass it in.
2. Fetch both clips as ArrayBuffers, demux with MP4Box (extract all samples, read `avcC` into the decoder description).
3. Decode both clips at the same time with WebCodecs `VideoDecoder`. Back-pressure: wait while more than 16 frames are out at the encoders or the decode queue is over 6. Both decode loops can be waiting at the same time, so keep a list of waiting resolvers (wake them all) rather than one shared promise slot, or one loop blocks forever.
4. Each decoded frame → `createImageBitmap` → routed by the splice rules above → one of **4 nested encoder workers**, which draw it into an `OffscreenCanvas` of the cache size (with the clip B transform, and for the 3 blend frames the clip A frame underneath and the B frame at 1/4, 2/4, 3/4 opacity) and `convertToBlob({ type: 'image/jpeg', quality: .9 })`.
5. Post `{ total: 355 }` first, then `{ i, blob }` per frame as they finish (any order), then `{ done }`.

Cache frame size = the size the frame is drawn at: `ch = clamp(ceil(Hf × DPR / 64) × 64, 640, 1920)`, `cw = round(ch × 9/16 / 2) × 2`.

On the page: keep the blobs in `slots[]`; `avail` = the length of the contiguous run from frame 0; frames are usable as soon as `avail > 2`. Decode blobs to ImageBitmaps on demand with a small LRU cache (72 bitmaps), at most 8 `createImageBitmap` calls in flight, always requesting the frames nearest the shown one first in the direction the scroll is heading (up to the target frame plus 24 ahead, and 3 behind). Close evicted bitmaps (never the one on screen). If a frame isn't decoded yet, keep showing the last drawn frame. Retry the worker up to 3 times (1.5 s, 3 s, 4.5 s) if it fails before any frame arrived.

---

## 8. Scroll → clip time (scrubbed, reversible)

Smooth scrolling with **Lenis 1.1.13** (`https://unpkg.com/lenis@1.1.13/dist/lenis.min.js`): `duration 1.4, wheelMultiplier .9, smoothWheel true, easing t => min(1, 1.001 − 2^(−10t))`, driven from the page's own requestAnimationFrame loop with `lenis.raf(now)` (this version ignores `autoRaf`). Nav anchor links call `lenis.scrollTo(href, { duration: 2 })`. Add the Lenis helper CSS: `html.lenis, html.lenis body { height: auto }` and `.lenis.lenis-smooth { scroll-behavior: auto !important }`.

Scroll position in viewport heights, `v = scroll / innerHeight`, maps piecewise-linearly to clip time:

| v | clip time | rests on |
|---|---|---|
| 0 | 0 | empty glass (hero) |
| 1.05 | 3.1 s | syrup poured, jigger leaving ("Cherry first") |
| 2.35 | 190/24 = 7.92 s | soda nearly full, the bottle still tipped forward and fully visible ("Fizz in the middle") |
| 3.35 | 14.79 s (end) | finished drink with both cherries (product card) |

Beyond 3.35 the time stays at the end.

Every animation frame:
- `target = map(v)`, `goal = min(target, (avail − 2) / 24)` while frames are still loading (the build waits for its frames instead of skipping).
- Damped follow with a speed cap: `step = (goal − t) × (1 − e^(−9·dt))`, clamped to ±`4·dt` (never more than ~1.7 clip frames per screen frame), `dt` capped at 0.1 s.
- When within 0.01 s of the goal, ease onto the nearest whole frame (`t += (round(goal·24)/24 − t) × min(1, 12·dt)`), so a resting frame is never a blend.
- Draw frame `i = floor(t·24)` and frame `i + 1` with mix `t·24 − i`.

Before the first frames arrive, draw the empty-glass still (and the finished-drink still in the last 0.3 s).

---

## 9. Handwritten notes (driven by clip time)

| From | To | Text |
|---|---|---|
| 0.5 | 3.45 | dark cherry syrup |
| 3.5 | 5.2 | clear ice |
| 5.25 | 8.9 | cold soda |
| 9.1 | 10.45 | blush cream |
| 10.5 | 11.65 | cocoa dust |
| 11.7 | 13.3 | a slow stir |
| 13.35 | end | cherries on top |

Opacity = `min(1, (t − from + .05) / .35, (to − t) / .3)`: a 0.35 s fade in and 0.3 s fade out in clip time. Position (re-measured whenever the text changes): desktop left = glass centre − 0.9 × glass width − note width, top = max(120 px, glass base − 1.22 × glass height). Phones: left = clamp(glass centre − 0.5 × glass width − 0.35 × note width, 12 px, W − note width − 16 px), top = max(96 px, glass base − 1.42 × glass height). The arrow points down-right at the glass.

---

## 10. Text reveals and the product card

- Each `.pin` is observed with an IntersectionObserver (threshold 0.35) and gets the class `in` once.
- Before `in`: headline spans `translateY(105%)`, opacity 0 (masked by `.line`); `.fade` elements `translateY(18px)`, opacity 0. Transition `transform 1s cubic-bezier(.2,.8,.2,1), opacity 1s ease-out`. Stagger delays: `.d1` 0.08 s, `.d2` 0.16 s, `.d3` 0.24 s.
- **Card**: shown (class `show`) once the scroll is at least **3.15 viewport heights**, i.e. as soon as the last section is mostly on screen, while the cream, cocoa, stir and cherries play beside it. Transition `opacity .5s ease-out, transform .5s cubic-bezier(.2,.8,.2,1)` from opacity 0, translateY 24 to opacity 1, none; pointer events on when shown. Scrolling back above 3.15 hides it again.

---

## 11. Small screens (max-width 820px or portrait)

- `--u: 100vw / 820`. Nav height 64px, padding 0 18px, centre links hidden, logo 20px.
- `.step`: top 84px, left 20px, 15px.
- `.head`: left 18px, right 18px, bottom 6vh, font-size `min(12vw, 6.5vh)`, wrapping allowed.
- `.copy`: left 20px, right 20px, bottom `calc(6vh + 1.9 × min(12vw, 6.5vh) + 12px)`, 15px, no max width.
- Notes 22px.
- Card: left 16px, right 16px, auto width, bottom 16px, padding 20/20/18, radius 16px; title 30px (margin 8px), text 14px (margin 12px), tags gap 8px, margin 12px, padding 3 × 12px; row padding-top 12px; price 28px; button padding 10 × 26px.
- Frame placement as in section 5 (frame up to 84 % of the screen height, glass centred).

---

## 12. Reduced motion (`prefers-reduced-motion: reduce`)

- No Lenis, no frame cache: the stage shows the empty-glass still and switches to the finished-drink still when the mapped time reaches the end; clip time jumps straight to the mapped target.
- Text reveals are disabled (everything visible, no transitions). Notes and the card still follow the scroll.

---

## 13. Performance notes that matter

- Never use a full-screen canvas for the glass: size it to the visible frame rectangle.
- No `backdrop-filter` on the card (it is over a flat background and costs a blur every frame).
- Re-upload a texture only when its bitmap changes; skip the draw when nothing changed.
- The cursor is never hidden.
