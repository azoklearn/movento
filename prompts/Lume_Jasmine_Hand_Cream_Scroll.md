# LUMÉ Jasmine Hand Cream — exact recreation prompt

Build one self-contained `index.html` for the fictional brand **LUMÉ** (jasmine hand & body cream in a pearl-white squeeze tube with a gold cap). The page has two parts:

1. **The story** (`#story`): a tall section, 800 vh, holding a sticky full-screen stage (`.stage`, `position:sticky; top:0; height:100vh` / `100svh`). The stage shows **one continuous 10-second video**. The video does not play by itself. The scroll position through the story is turned into a video time `t` (0–10 s), and the matching frame is drawn on a full-screen canvas. Scrolling down plays the film forward; scrolling up plays it backward. Four text chapters fade in and out at fixed video times.
2. **The shop section** (`#shop`): a light product section that rises over the stage when the story ends. It holds a product card, specs, an "Add to bag" button, three feature columns and a footer wordmark.

What the film shows, in order:
- The tube stands in a pool of pearl cream with concentric ripples.
- A milky drop falls in beside the tube with a crown splash and a small rebound jet (about 1.2–2 s).
- A white jasmine flower falls in from the top right in a slow turning arc and lands on the pool (about 1.7–3.3 s).
- The camera pushes in and tilts to straight top-down over one glossy milky drop in the middle of the rings (about 3.6–4.5 s).
- In extreme macro, the drop stays centred and the same size while the pool thins and turns into smooth skin underneath it (about 4.5–5.75 s).
- Two large soft-focus fingertips come in from the right, press the drop and drag it into a thin glossy smear that melts into the skin (about 6.25–8 s).
- The film ends on a macro of dewy skin with the fingertips resting at the right edge.

---

## 1. Assets (direct links, nothing re-hosted)

| Asset | URL | Use |
|---|---|---|
| Story video (MAGI-2, 1920×1080, H.264 High, 25 fps, 250 frames, 10.0 s, no audio, 9.67 MB, 3 keyframes) | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261209_073855_a6c40a19-14e8-498f-b726-bef52661e64b.mp4` | decoded to frames and scrubbed by scroll |
| Hero still (GPT Image 2.5, 2688×1520; the film's first frame without any UI) | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261208_115638_b8a8604f-1e8e-4fd0-8b71-5528cf5c26b5.png` | the shop product card |
| Hero poster (the film's frame 3 at 1920 px, WebP quality 80, 28 KB) | inlined as a `data:image/webp;base64,…` URL in the standalone file | poster behind the canvas until the first frame is drawn |

Always load the still through the images.higgs.ai wrapper:
`https://images.higgs.ai/?default=1&output=webp&url=<encodeURIComponent(url)>&w=<width>&q=85`
- Product card: `w=2048`.

## 2. Fonts

**Inter Tight**, Google Fonts, weights 300 / 400 / 500 / 600, latin subset:
`https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600&display=swap`.
Google serves Inter Tight as one variable latin woff2 for all four weights, so the standalone embeds that single file as base64 in one `@font-face` rule with `font-weight:300 600` (`font-display:swap`).
- Body: `-webkit-font-smoothing:antialiased`, fallback `system-ui, sans-serif`.

## 3. Colour tokens

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#2B2622` | all text, dark buttons, Shop pill |
| `--ink2` | `#5a524b` | secondary text (spec values, small lines) |
| `--stage` | `#E6E2DD` | story background behind the canvas |
| `--section` | `#FAF9F6` | page and shop background |
| `--gold` | `#C9A86A` | bag count badge |
| `--line` | `rgba(43,38,34,.14)` | hairlines |
| light second headline line | `#3d3631` | the lighter (300) line of each chapter headline |
| product name accent | `#B8925A` | "Cream" in "Lumé Cream" |
| button hover | `#4a423c` | dark pill hover |

## 4. Scale unit

- `--u: min(100vw / 1440, 100vh / 900)`. Every size below written as `N u` means `calc(var(--u) * N)`, from a 1440×900 design frame.
- Easing token `--ease: cubic-bezier(.22,.8,.2,1)`.

## 5. Navbar (fixed, one for the whole page)

- `position:fixed; z-index:20; top:max(14px, 18u)`, centred with `left:50%; translateX(-50%)`.
- Frosted white pill:
  - Height `max(38px, 38u)`; padding `0 6u 0 22u` (each with a px floor).
  - Gap between groups `max(20px, 26u)`.
  - `background: rgba(255,255,255,.78)`, `backdrop-filter: blur(14px) saturate(1.2)`, `border-radius:999px`.
  - Shadow `0 1px 0 rgba(255,255,255,.9) inset, 0 6px 24px rgba(43,38,34,.06)`.
  - Font size `max(12px, 12.5u)`.
- Contents, left to right:
  1. **Wordmark** "LUMÉ": weight 400, `letter-spacing:.42em`, size `max(12px, 13u)`. It is followed by a 1 px vertical divider, 16u tall, `rgba(43,38,34,.3)`.
  2. **Three links**, 28u apart, weight 400:
     - "The bloom" scrolls to video time 1.5 s.
     - "The skin" scrolls to 6.6 s.
     - "The scent" goes to `#shop`.
  3. **Bag icon**, 24 px box with a 19 px outline bag SVG:
     - Paths: `M5.5 8.5h13l-1 12h-11z` and `M9 8.5V7a3 3 0 0 1 6 0v1.5`, stroke width 1.4.
     - Gold count badge at top −4 px, right −7 px: 15 px tall, white 9 px weight 500, starting at "1".
  4. **"Shop" pill**: height 28u, padding 0 15u, dark `--ink` background, white text weight 500. Links to `#shop`.
- Smooth scroll jumps use `scrollTo({behavior:'smooth'})` to `storyTop + (0.015 + 0.97·(t − 0.12)/9.88)·(storyHeight − viewportHeight)`.

## 6. The story stage

### Layers, back to front

1. `<img class="poster">`: the frame-3 hero poster, `object-fit:cover`, centred.
2. `<canvas>`: full screen, DPR capped at 2. It starts at `opacity:0` and turns to 1 (`transition .4s`) on the first drawn frame.
3. The copy layers.

### Hero copy (visible at t = 0)

- **Top**, `top:84u`, centred: eyebrow "JASMINE HAND CREAM · 75 ML".
  - Eyebrow style everywhere: weight 600, uppercase, `letter-spacing:.32em`, size `max(10px, 11u)`.
- **Bottom description** (`.hero-desc`, `bottom:128u`, centred): "A soft jasmine cream for / dry hands and wrists."
  - Two lines with a `<br>`.
  - Size 27u, weight 400, `letter-spacing:-.03em`, `line-height:1.08`.
- **CTA row** (`bottom:58u`, centred, gap 32u):
  - Outlined pill "Add to bag · $32":
    - Height 44u (min 40 px), padding 0 34u.
    - 1 px `--ink` border, background `rgba(255,255,255,.5)`.
    - Text 16u weight 500, no underline.
    - On hover it fills `--ink` with white text.
    - Clicking adds one to the bag badge, then jumps to `#shop`.
  - Underlined text link "See how it works": 16u, underline offset 4 px, thickness 1 px. It scrolls to t = 6.6 s.
- **Scroll cue**, bottom-right (`right:38u; bottom:34u`):
  - "SCROLL" in 9.5u weight 500, `letter-spacing:.2em`.
  - Above a 1 px × 20u ink line that draws down and retracts in a loop: 2.4 s, keyframes `scaleY 0 → 1` (origin top) `→ 1 → 0` (origin bottom).

### Load entrance (once)

- Every hero element starts at `opacity:0; translateY(14px)`.
- Two animation frames after load, `body.on` is added (failsafe timeout 1.5 s). The elements then fade and rise in 1 s with `--ease`.
- Stagger:
  - eyebrow .15 s
  - description .27 s
  - pill .42 s
  - link .5 s
  - cue .6 s

### Chapters

- Default position: centred under the navbar at `top:92u`.
- Each chapter has an eyebrow, then an `<h2>` 16u below it:
  - Size 46u, `line-height:1.04`, `letter-spacing:-.035em`.
  - First line weight 400; second line class `.lt`, weight 300, colour `#3d3631`.

| # | Video window (in → out) | Position | Eyebrow | Headline | Line stagger |
|---|---|---|---|---|---|
| 1 | 1.35 → 3.15 s | **bottom**: `top:auto; bottom:64u` | THE FORMULA | White jasmine, / in a tube. (both lines 400) | .09 s |
| 2 | 4.95 → 6.0 s | top (bottom on small screens, so it clears the big drop) | THE PROBLEM | Dry hands / *feel tight.* (light) | .25 s |
| 3 | 6.45 → 7.95 s | top | HOW TO USE | A pea-sized drop. / *Smooth it in.* | .09 s |
| 4 | 8.35 → 9.75 s | top | THE RESULT | Skin softens. / *Hands feel new.* | .09 s |

- Chapter 4 also has a dark pill "Shop the cream" 20u below the headline:
  - Height 38u, padding 0 22u, 13.5u text, `--ink` background, white text.
  - Links to `#shop`.
- **Skin haze (chapters 2, 3 and 4, the ones over skin):** a `<span class="haze" aria-hidden>` first inside the chapter, so the dark copy keeps its contrast against the skin texture. It's a frosted patch in the hand's own skin tone, never white:
  - `position:absolute; z-index:-1; left:50%; translateX(-50%)`, `top:-70u; bottom:-74u; width:860u`; the chapter gets `isolation:isolate`.
  - `background: radial-gradient(closest-side, rgba(229,184,158,.78), rgba(229,184,158,.6) 50%, rgba(229,184,158,0))` (the average skin colour behind the copy, sampled from the film).
  - `backdrop-filter: blur(30px)`, plus `mask-image: radial-gradient(closest-side, #000 45%, transparent)` so the edges melt away.
  - Its opacity follows the chapter's strongest line each frame, so it fades in and out with the copy and is never seen alone.

## 7. Scroll → video time (the core)

- **Scroll progress**: `p = clamp(−storyRect.top / (storyHeight − viewportHeight), 0, 1)`.
- **Target time**: `tt = 0.12 + 9.88 · clamp((p − 0.015) / 0.97, 0, 1)`. The film starts at frame 3 (0.12 s): frames 0–2 still show the start image's jasmine, which pops out at frame 3, so they are never shown. There is a tiny dead zone at each end.
- **Smoothing**, every animation frame: `t += (tt − t)·(1 − e^(−dt·5.5))`, with `dt` capped at 0.05 s. When the difference is under 0.002 s, `t` snaps to `tt`. This gives a soft glide that catches up about 0.5 s after the scroll stops.
- **Frame drawn**: `f = clamp(t·25, 0, 249)`; `i = floor(f)`.
  - Frame `i` is drawn with cover fit: `scale = max(VW/1920, VH/1080)`, centred.
  - Frame `i+1` is drawn on top with `globalAlpha = f − i` when that is over 0.02. This cross-blend makes the 25 fps film scrub smoothly.
  - Redraw only when the (frame, next frame, mix, viewport) signature changes.

### Copy states (reversible, all driven by `t`)

- **Ease**: `ease(x) = 1 − (1 − clamp(x,0,1))³`.
- **Hero copy, CTA row and cue**: opacity `h = 1 − ease((t − .2)/.6)` and `translateY((1 − h)·−14 px)`. They become `visibility:hidden` at `h = 0`.
- **Chapter line k** (eyebrow, line 1, line 2, button):
  - Visibility `k = min(ease((t − (a + n·stagger)) / .45), 1 − ease((t − (b + n·.04)) / .35))`, where `n` is the line index.
  - Style: opacity `k`, `translateY((1 − k)·16 px)`, `filter: blur((1 − k)·5 px)`.
  - At `k ≥ .999` the transform and filter are cleared.
  - A chapter whose lines are all at 0 gets `visibility:hidden`.

### Release into the shop section

- When the story's bottom edge rises above the viewport bottom: `out = clamp((VH − storyRect.bottom)/VH, 0, 1)`, `k = ease(out)`.
- The stage moves down `k·18 %` of VH (a parallax lag).
- The canvas and poster get `blur(k·10 px)`.
- The shop section has a 140u gradient above its top edge, from transparent to `#FAF9F6`, so its edge is soft as it rises.

## 8. Frame cache (WebCodecs worker)

MAGI-2 clips have a single keyframe, so seeking a `<video>` is far too slow for scrubbing. Instead:

- **Inline Blob worker pipeline**:
  1. `HEAD` the video to get its size.
  2. `Range` fetch the last 256 KB, which holds the `moov` index.
  3. `Range` fetch the body and stream it into one ArrayBuffer.
  4. A minimal MP4 parser reads the avc1 sample table: `stsd/avcC`, `stsz`, `stsc`, `stco`/`co64`, `stss`. It gives the codec string, the description and the sample byte ranges.
  5. `VideoDecoder` decodes each sample as soon as its bytes have arrived. Timestamps are `i·40000` µs, and at most 12 frames are in flight.
  6. Each `VideoFrame` becomes `createImageBitmap(frame, {resizeWidth, resizeHeight, resizeQuality:'high'})`:
     - 1920×1080 when `max(screen w, h)·min(DPR,2) > 1700`, otherwise 1440×810.
  7. It goes round-robin to 3 nested encoder workers, which draw it to an `OffscreenCanvas` (`willReadFrequently`) and run `convertToBlob('image/jpeg', .86)`.
- The main thread stores the blobs by frame index. All 250 frames arrive in about 5–6 s on broadband, and the first ones within about 1 s.
- **Fallback** (no WebCodecs or a failed decode): a muted, `crossOrigin='anonymous'` `<video>` seeks to every `(i+.5)/25` s and draws to a 1440×810 canvas → JPEG blob.
- **Bitmaps**:
  - Up to 10 `createImageBitmap(blob)` calls run in parallel.
  - Frames are decoded from the current frame along the path toward the target (24 ahead, within the range ±3).
  - Far frames are evicted when the map holds over 48 bitmaps (down to 36).
  - While a frame is still loading, the nearest ready frame within ±40 is shown.

## 9. Shop section

- **Container**: `#shop`, `min-height:100vh`, flex column, centred vertically, padding `96u 0 40u`, background `--section`, `z-index:2` (above the stage).
- **Width**: 780u, centred.
- **Product grid**: two columns, `326u 1fr`, gap 62u.
- **Card** (left):
  - `aspect-ratio:326/372`, radius 14u, background `#E3DFDA`, soft 1 px shadow.
  - The hero still is a CSS background crop: `background-size:306.8% auto; background-position:50% 47%`. This frames the tube with the pool ripples and the jasmine at the bottom right.
- **Info** (right, padding-top 14u):
  - Eyebrow "SHOP": 9.5u, `letter-spacing:.24em`, `--ink2`.
  - Name "Lumé **Cream**": 40u, weight 400, `letter-spacing:-.035em`, "Cream" in `#B8925A`, 12u below the eyebrow.
  - Description "A luxurious jasmine hand & body cream for soft, hydrated skin.": 14.5u, line height 1.45, max width 270u.
  - Price "$32": 27u, 20u gap above.
  - Spec rows: 20u gap above, hairline top and bottom on each row, row padding 9u, 10.5u text, columns `140u 1fr`. Labels weight 600 with `letter-spacing:.16em`; values in `--ink2`:
    - KEY INGREDIENT — Jasmine extract, shea butter
    - TEXTURE — Light, silky cream
    - USE — Hands, wrists and body
    - PACK — Recyclable tube, 75 ml
  - Dark pill button "Add to bag": height 36u, padding 0 22u, 12.5u weight 500. It adds one to the badge.
- **Features**: three columns, gap 30u, 34u below the product. Each has a hairline on top, padding-top 18u, a small number (9.5u), a title (17u, weight 400) and one line (10.5u, `--ink2`):
  - 01 Clean hands — Helps keep hands soft and healthy.
  - 02 A small drop — Goes a long way, absorbs quickly.
  - 03 Any time — Morning, night, whenever.
- **Footer wordmark**: "LUMÉ" centred, 14u, `letter-spacing:.42em`, 72u above.
- **Reveal** (once, via IntersectionObserver at threshold .2):
  - Each element fades up from `translateY(18px)` in 1 s with `--ease`.
  - Stagger: card 0; eyebrow .08; name .14; description .2; price .26; specs .32; button .38; feature columns 0 / .1 / .2 s.
- **Badge bump** on every add: `scale 1 → 1.35 → 1` over .5 s.

## 10. Small screens (`max-width:820px` or portrait)

- `--u = 100vw / 820`.
- Navbar: links hidden (wordmark, bag and Shop remain).
- Hero eyebrow: `top:max(78px, 150u)`.
- Hero description: `bottom:max(150px, 240u)`, size `max(22px, 46u)`.
- CTA: stacked in a column, gap 14 px, `bottom:max(40px, 90u)`, pill 44 px tall.
- Scroll cue hidden.
- Chapters: `top:max(84px, 160u)`, headline `max(32px, 72u)`. Chapters 1 and 2 sit at `bottom:max(56px, 110u)` (chapter 2 would otherwise cover the big macro drop). The skin haze is `width:min(118vw, 980u); top:-48px; bottom:-52px`.
- Video stays cover-fit and centred: the tube, the flower, the drop and the fingertips stay in view.
- Shop:
  - Padding 96 px / 32 px; width `min(560px, 100% − 40px)`; single column, gap 28 px.
  - Card `width:min(100%, 420px)`, centred.
  - Name 36 px, price 26 px, spec columns `130px 1fr`, button 42 px tall.
  - Features in one column, gap 18 px.

## 11. Reduced motion

- `prefers-reduced-motion: reduce` turns off the entrance and the reveal transitions and the cue animation.
- The scrub has no smoothing: `t` follows the scroll exactly.
- Nav jumps scroll instantly.

## 12. Accessibility

- The navbar has `aria-label="Main"`. The story region and the shop region have labels.
- The poster has alt text; the canvas is `aria-hidden`.
- The product card is `role="img"` with a label.
- All text is real text, and the native cursor is never hidden.
