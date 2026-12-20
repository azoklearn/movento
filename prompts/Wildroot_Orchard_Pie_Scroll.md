# Wildroot Orchard Pie: scroll story (exact recreation brief)

Build a single-page, scroll-driven landing page for a fictional bakery called **Wildroot**. The page is one fixed full-screen stage. Scrolling does not move content in the normal way. Instead, the scroll position drives a timeline (a "reel frame" from 20 to 224) that moves the text layers, raises a plum colour section and scrubs one transparent video. The video shows an apple branch, a falling apple, purée pouring into a pie case, apple slices and lattice falling in, the pie going into a wood-fired oven, and the baked pie coming out onto a wooden board.

The story has four beats, in this order:
1. Hero, "1. Crisp has a tart side."
2. "It all bakes together."
3. The oven.
4. "Wildly good pie", with prices and a call-to-action.

Recreate it exactly as described below: every element, colour, size, position, font, asset URL and motion value.

---

## 1. Tech and structure

- One `index.html` with inline `<style>` and one inline `<script>` (an IIFE). No frameworks or libraries.
- The document is: `<div class="spacer">` (gives the page its scroll height), a fixed `<div class="stage">`, then the fixed UI (nav, mobile menu, dot rail, two chevrons, help button) as siblings after the stage.
- The stage contains, in stacking order:
  1. `.bg-plum`: the rising plum section.
  2. `<canvas id="gl">`: the WebGL video. `z-index: 2`, `pointer-events: none`.
  3. `.frame`: the text layers. `z-index: 1`, so the video passes in front of the text.
- The fixed UI sits above everything: nav `z-index: 5`, rail, chevrons and help `z-index: 4`, mobile menu panel `z-index: 6`.
- A script at the top of `<body>` adds the class `js` to `<html>` (used by the load reveal).

## 2. Assets (direct links, use exactly these)

- **Video (transparent subject on flat chroma blue), 1920×1080, 25 fps, 178 frames, 7.12 s, no audio, CORS `*`:**
  `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261218_120245_5b94aaa4-af86-4b1f-a152-a309b563b1b3.mp4`
  Load it with `crossOrigin = 'anonymous'`, `muted`, `playsInline`, `preload = 'auto'`. It is never shown as a `<video>` element; frames are drawn into WebGL.
- **Poster (first-frame still: the apple branch on blue), shown until video frames are ready:**
  `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261218_120109_18f5a787-4b33-4912-82c6-a4c0150fa056.png&w=1600&q=85`
  Load it as an `Image` with `crossOrigin = 'anonymous'`.

Video beats, in video seconds:
| Time | What happens |
|---|---|
| 0–0.6 s | The branch with three apples rises out of the top of the frame. |
| 0.125–0.6 s | A single red apple with two leaves rises into view. |
| 0.6–1.5 s | The apple hangs. |
| 1.5–1.75 s | The apple drops into a white bowl that rises from below. |
| 1.875–2.25 s | Splash. |
| ~2.25–3.0 s | The bowl tilts and pours caramel purée into a pastry case, then exits right at about 2.9–3.0 s. |
| 3.1–4.1 s | Apple slices, cinnamon and lattice strips fall onto the pie. |
| 4.0–4.5 s | A purple dome oven rises and fills the frame; a wooden peel appears. |
| ~4.75–5.2 s | The pie is pushed in. |
| 5.2–5.9 s | It bakes. |
| 5.9–6.25 s | It is pulled out. |
| 6.25–6.5 s | The pie lands on a wooden board. |
| 6.5–6.75 s | The peel exits. |
| to 7.12 s | The pie settles. |

## 3. Fonts

Self-host three latin variable woff2 files (Google Fonts) and declare them with `font-display: swap`:
- **Fraunces** normal, `font-weight: 100 900`. Variable axes opsz 9–144, weights 600–700 used.
- **Fraunces** italic, `font-weight: 100 900`.
- **Outfit** normal, `font-weight: 100 900` (400–600 used).

The single-file standalone version embeds all three as `data:font/woff2;base64,...` URLs.

How they are used:
- `.serif` (all headlines and the logo): `font-family: "Fraunces", Georgia, serif; font-weight: 700; font-variation-settings: "opsz" 144; letter-spacing: -.02em`.
- Italic accent words (`em` inside `.serif`): `font-style: italic; font-weight: 600; color: #E8913A; letter-spacing: -.025em`.
- Body and UI text: `"Outfit", system-ui, sans-serif`, with `-webkit-font-smoothing: antialiased`.

## 4. Colours

| Token | Hex | Use |
|---|---|---|
| `--apricot` | `#FBE3CC` | Page background (`html`), mobile menu panel |
| `--plum-ink` | `#48213B` | All dark text, the "Read more" pill, the help button |
| `--orange` | `#E8913A` | Italic accent words and the final CTA pill |
| `--plum` | `#5A2C4A` | The rising final section |
| `--cream` | `#FBE3CC` | Text and UI colour on plum |

- Price divider: `1.5px solid rgba(251,227,204,.55)`.
- Mobile menu shadow: `0 10px 30px rgba(72,33,59,.18)`.

## 5. Units and layout tiers

**Desktop tier: viewport width ≥ 820 px and width/height ≥ 1.0.**
- `u = min(W/1440, H/900)`, where `W` is `document.documentElement.clientWidth` (excluding the scrollbar) and `H` is `innerHeight`. Exposed as `--u` in px. All text-layer sizes are written as `calc(N * var(--u))` against a 1440×900 design.
- `.frame` spans the full viewport width (`left: 0; width: 100%`), is `900u` tall and is vertically centred (`top: 50%; transform: translateY(-50%)`). Left-aligned items therefore anchor to the left edge of the screen and right-aligned items to the right edge.
- `--nu` (nav unit) = `u`, except when the desktop width is under 1100 px, where it is `u × 1.2`. In that case the nav gets the class `compact`: links hidden, the menu button shown, Sign In pushed right.

**Mobile tier (phones and portrait tablets): everything else.** `<html>` gets the class `m`.
- `.frame` becomes `left: 0; top: 0; width: 100vw; height: 100vh; transform: none`.
- `--s = min(W/390, H/844, 1.6)` in px.
- `--vh = H` in px.

The page's scroll height is `spacer.height = H + UNITS × 20 × (H/900)` px, where `UNITS` is the total of the scroll warp in section 9 (151 units, 3020 px at a 900 px tall viewport). Set it before reading `clientWidth`, so the scrollbar is already present. Re-run the layout on `resize`, and from a `ResizeObserver` on `<html>` whenever `clientWidth` changes.

## 6. Elements and exact text

### Nav (fixed, top)
- Height `84nu`, `display: flex; align-items: center`, padding `0 82nu`. Colour plum-ink, with `transition: color .35s ease`. The class `on-plum` turns it cream.
- **Logo:** "Wildroot", `.serif` style at `max(20px, 40nu)`, `letter-spacing: -.03em; line-height: 1`.
- **Links (ul):** Home · Products · Promotions · Stores · About · Contact · Log In. Outfit 600, `max(11px, 18nu)`, letter-spacing `-.005em`. Gap `41nu`, `margin-left: auto`, `margin-right: 85nu`.
- **"Sign In" pill:** `2px solid currentColor` border, `border-radius: 999px`, height `46nu` (min 30 px), padding `0 26nu`, Outfit 600 `max(12px, 18nu)`.
- **Menu button:** hidden on desktop. 40×40 px with a 22 px three-line hamburger SVG (stroke 2, round caps; paths `M4 7h16 M4 12h16 M4 17h16`). It toggles the `.mnav` panel: fixed at `top: 64px; right: 16px`, apricot background, `border-radius: 18px`, padding `14px 22px`, the same seven links stacked (Outfit 600 16 px, padding 9 px 0), with `aria-expanded` updated.
- **Mobile:** nav height 64 px, padding `0 18px`, logo `26 × s`, links hidden, Sign In `margin-left: auto`, height 36 px, padding `0 16px`, 14 px; menu button shown.

### Dot rail (fixed, left)
- `left: 34nu; top: 50%; transform: translateY(-62%)`, a column with gap `11nu`.
- Six `<i>` dots, each `14nu` (min 9 px): a circle with a `1.5px solid currentColor` border at opacity .75. The active dot (`.on`) is filled with `currentColor` at opacity 1. Transitions: background-color and opacity .3 s ease; the rail colour .35 s ease.
- Active dot by reel frame `f`: f < 56 → dot 1; f < 128 → dot 3; f < 167 → dot 4; otherwise dot 5. Dots 2 and 6 never light up, as in the reference.
- Mobile: `left: 10px`, gap 9 px, dots 9 px.

### Chevrons (fixed)
- Two `max(28px, 44nu)` square buttons at `top: 50%; transform: translateY(-55%)`: the left one at `left: 82nu`, the right one at `right: 28nu`.
- SVG at 58% size, stroke 2, round caps and joins. Left path `M15 5l-7 7 7 7`; right path `M9 5l7 7-7 7`.
- The left chevron fades out (opacity 0, `.35s`) at f ≥ 180.
- Hidden on mobile.

### Help button (fixed, bottom right)
- `right: 28nu; bottom: 30nu`, a `max(36px, 56nu)` circle, background plum-ink, text cream.
- Shows a "?" (Outfit 700, `max(15px, 24nu)`). At f ≥ 221 it swaps to an up-arrow SVG (stroke 2.4, path `M12 19V5 M6 11l6-6 6 6`); `aria-label` changes from "Help" to "Back to top", and clicking then smooth-scrolls to the top.
- `on-plum` inverts it: cream background, plum-ink icon. Background and colour transition .35 s.
- Mobile: `right: 14px; bottom: 14px`, 42 px, 18 px glyph.

### Section 1: hero (`.layer.hero`, centred)
- **h1 (`.serif`):** three block lines, "1. *Crisp*" / "has a" / "tart side." ("Crisp" is the orange italic `em`). `top: 318u`, `font-size: 92u`, `line-height: .9`, centred.
- **p:** "Orchard apples, naturally bold and full of flavour." then `<br>` then "The first step to a pie that’s anything but ordinary." Outfit 500, `21u`, `line-height: 1.3`, `top: 576u`, centred.
- **"Read more →" pill:** `left: 50%; translateX(-50%); top: 656u`, height `56u` (min 24 px), padding `0 31u`, `border-radius: 999px`, plum-ink background, cream text, Outfit 600 `21u`, gap `10u`. Arrow SVG `22u`, stroke 2, path `M4 12h15 M13 6l6 6-6 6`.
- **Mobile:**
  - h1: `top: vh × 150/844`, `54 × s`.
  - p: `top: vh × 150/844 + 166s`, `15s`, side padding `38s`; the `<br>` is hidden.
  - Pill: `top: … + 246s`, height `46s`, `16s`, padding `0 24s`, arrow `18s`.

### Section 2 (`.layer.s2`)
- **h2 (`.serif`):** "It all bakes" (block span), then "*together.*" (block `em`, orange italic, `font-size: 1.08em`, `padding-left: 28u`).
- `right: 88u; top: 150u`, left-aligned text, `font-size: 94u`, `line-height: .98`.
- Mobile: full width, centred, `top: vh × 120/844`, `46s`, no em padding.

### Section 4: final (`.layer.s4`, cream text)
- **h2 (`.serif`):** "Wildly" / "good *pie*" (orange italic "pie"). `left: 122u; top: 110u`, `font-size: 90u`, `line-height: .95`.
- **Price list:** `right: 85u; top: 178u; width: 312u`, Outfit 600 `19u`. Two flex rows with `space-between`: "Classic Apple Pie / $24.00" and "Orchard Apple Pie / $28.00". Each row has padding `8u 0`; the second row has a top border (`1.5px rgba(251,227,204,.55)`), `margin-top: 12u` and `padding-top: 18u`.
- **`.ui` group (slides up at the end; see motion):**
  - **Badge link** "Pick your favourite": `left: 160u; top: 548u; width: 220u; height: 200u`. Inline SVG with `viewBox="0 0 220 200"`:
    - Text on an arc path `M18 128a92 92 0 0 1 184 0` (`startOffset 50%`, `text-anchor middle`) reading "PICK YOUR FAVOURITE", Outfit 600, 18 px, letter-spacing .03em, cream fill.
    - A circle at `cx 110, cy 128, r 72`: no fill, cream stroke 1.5.
    - An arrow, path `M84 128h50 M120 114l14 14-14 14`, cream stroke 2.5, round caps and joins.
  - **CTA pill** "PICK YOUR FAVOURITE" (uppercase): `left: 117u; top: 728u`, height `62u` (min 28 px), padding `0 32u`, orange background, plum-ink text, Outfit 600 `20u`, letter-spacing .03em, fully rounded. It overlaps the bottom of the badge circle.
- **Mobile:**
  - h2: centred, `top: vh × 100/844`, `52s`.
  - Prices: `left: calc(50% − 140s); width: 280s; top: … + 120s; 15s`.
  - Badge: `left: calc(50% − 142s); top: … + 228s`, `96s` square.
  - CTA: `left: calc(50% − 30s); top: … + 252s`, height `46s`, `14s`, padding `0 18s`.

## 7. Video compositing (WebGL chroma-blue key)

The clip was generated on flat chroma blue, not green, because the leaves are green. Draw it to the full-screen canvas with a textured quad. The canvas is sized to `W × H × devicePixelRatio`, with the ratio capped at 2.

- **Vertex shader:** `v = p; q = r.xy + p*r.zw; gl_Position = vec4(q.x*2−1, 1−q.y*2, 0, 1)`, where `r` is the video rectangle normalised to the canvas.
- **Fragment shader:** it solves the share of blue in each edge pixel and takes it out, then clamps the violet light that is left. Away from an edge only strong blue is removed, so the purple oven stays solid.
  ```
  precision highp float;
  varying vec2 v; uniform sampler2D t; uniform float warm, feather, dome;
  float blue(vec2 p){ vec3 c = texture2D(t, p).rgb; return c.b - max(c.r, c.g); }
  void main(){
    vec3 c = texture2D(t, v).rgb;
    float d = blue(v), n1 = 0., n2 = 0.;
    for (int i = 0; i < 8; i++) {                      // is the blue screen 3 px or 12 px away?
      float a = float(i) * .785398;
      vec2 o = vec2(cos(a) * 3./1920., sin(a) * 3./1080.);
      n1 = max(n1, blue(v + o)); n2 = max(n2, blue(v + o*4.));
    }
    float near = smoothstep(.25, .6, n1);
    float edge = max(near, mix(.5, 1., warm) * smoothstep(.25, .6, n2));
    float lo = mix(.24, 0., near);
    float share = clamp(1. - (d - lo) / (.74 - lo), 0., 1.);   // how much of the pixel is the subject
    vec3 col = clamp((c - (1. - share) * vec3(0., .23, 1.)) / max(share, .15), 0., 1.);
    float m = max(col.r, col.g), least = min(col.r, col.g), avg = .5 * (col.r + col.g);
    float inside = mix(m*.97 + .02, mix(avg, least, smoothstep(.3, .65, col.g)), warm);
    float rim = mix(avg, mix(avg, least, .8), warm) * .95;
    col.b = min(col.b, mix(inside, rim, edge));                // blue spill clamp
    float a = smoothstep(.22, .92, share);
    if (feather > 0.) {                                        // mobile only
      float x = (v.x - .5) / .3, top = dome * (.015 + .34*x*x);
      a *= smoothstep(top, top + mix(feather, .006, dome), v.y);
    }
    gl_FragColor = vec4(col*a, a);
  }
  ```
  With `ts` the time in seconds of the frame on screen, `warm = 1 − smoothstep(4, 4.1, ts) × (1 − smoothstep(6.36, 6.44, ts))`: it is 0 only while the purple oven is in the picture (1 for the poster). `feather` and `dome` are 0 on desktop. On mobile `feather = .12` softens the top edge of the picture, and `dome = smoothstep(4.02, 4.1, ts) × (1 − smoothstep(5.98, 6.3, ts))` gives the oven its dome outline.
- Use a premultiplied-alpha context (`{premultipliedAlpha: true, alpha: true, antialias: false}`), blending `ONE, ONE_MINUS_SRC_ALPHA`, LINEAR filtering and CLAMP_TO_EDGE wrapping. Upload with `texImage2D` the first time, then `texSubImage2D` while the size stays the same.
- **Video rectangle on desktop** (`sec` = video seconds at the playhead, from VMAP in section 9): `fit = H × 16/9`, `vw = fit + (max(W, fit) − fit) × smoothstep(.5, 1.4, sec)`, `vh = vw × 9/16`, centred horizontally. On screens wider than 16:9 the branch therefore fits the height and stays clear of the headline, then the picture grows to cover the viewport while the apple hangs. Vertically, `y = 20u × (1 − smoothstep(0, .5, sec) + smoothstep(6.4, 6.9, sec)) − .6 × (vh − H)`. The 20u offset lets the branch clear the nav and sets the final board; in between the picture reaches the top edge, so no bare strip shows above the oven.
- **Video rectangle on mobile:** `vw = min(W × 1.7, H × 0.8)`, `vh = vw × 0.5625`, centred horizontally, flush with the bottom of the screen at `y = H − vh`, below the copy.
- Show the poster until a real frame is ready.

## 8. Frame cache and scrubbing

Generated clips have few keyframes, so seeking is slow. Cache every frame up front:
1. **Pass 1:** play the hidden video through once (muted). In each `requestVideoFrameCallback`, wrap the current frame in `new VideoFrame(video)` and take its index from its own timestamp, `round(timestamp / 1e6 × 25)`. Never use the callback time: a late callback would file a frame under the wrong number. Draw the VideoFrame to a 1280×720 canvas, close it, and keep the canvas as a JPEG blob (`toBlob`, quality .9). Frames within 4 of the wanted frame also go straight to an `ImageBitmap`. Skip this pass if the tab is hidden, or if `requestVideoFrameCallback` or `VideoFrame` is unsupported.
2. **Pass 2:** seek to any frame pass 1 missed, nearest to the wanted frame first, and store it the same way.
3. **Decoding:** keep a window of decoded `ImageBitmap`s around the playhead. Decode up to 22 frames ahead in the scroll direction and 6 behind, with at most 6 decodes in flight (`createImageBitmap(blob, {premultiplyAlpha: 'none', colorSpaceConversion: 'none'})`). Keep at most 56; evict the farthest first, but never one within 24 frames of the playhead.
4. **Display whole frames only, never blended, and always the exact frame for the playhead.** If the exact frame is not decoded yet and the frame on screen is within 6 frames of it, keep the current frame until it is ready, so the sequence never jumps ahead and steps back. Only if the frame on screen is further away, use a decoded neighbour within 2 frames. If that frame's blob doesn't exist yet either, seek a second hidden `<video>` to that time and upload it directly.

## 9. Scroll timeline and motion (all values measured from the reference reel at 24 fps)

**Scroll warp: scroll distance follows the video.** The story clock is the reel frame `f` (20–224), but scroll does not map to it evenly. Each VMAP segment (from one beat point to the next) gets a scroll length in units, where 1 unit is 20 design px:
- `rf` = reel frames in the segment, `vf` = video frames in it (seconds difference × 25).
- Hero exit (segments ending at or before reel frame 52, the branch lifting away): length = `vf / 2.5`. The branch leaves fast, like in the clip, over 6 units (120 design px).
- Otherwise, if `vf < rf`: length = `max(vf, rf × .25)`, or `rf × .1` when `vf = 0` (a hold). Where the clip has few frames, the beat takes less scroll, so each scroll step still shows a new frame.
- Otherwise (`vf ≥ rf`): length = `max(rf, vf / 1.25)`. The 151 → 152 segment (the bake: pie in, baking, out on the board, 18.75 video frames) therefore takes 15 units of scroll and plays fully instead of being skipped.
- WARP is the table of cumulative units → reel frame at each beat point, starting at [0, 20]. `UNITS` is its last value.

**Playhead (video-like), on scroll units.** `target = clamp(scrollY / (20 × H/900), 0, UNITS)`. `cur` (in units) follows `target` with a critically damped spring and a speed cap. Running it in scroll units (not reel frames) paces the video evenly, even through the bake, which spans a single reel frame. Each animation frame:
```
dt  = min(0.1, elapsed seconds)
d   = target − cur
acc = OM²·d − 2·OM·vel        // OM = 7
vel = clamp(vel + acc·dt, −cap, cap)
cur += vel·dt
if (|d| < .02 && |vel| < .5) { cur = target; vel = 0 }
```
`cap` is 48 units/s. Inside the hero (`cur` up to 6.5 units) it is `min(48, 50 / density)`, where density is the video frames per unit at `cur` (measured over ±0.05 units). This holds playback to 2× real time (50 frames/s), so every hero frame shows even though the scroll is short.

Track the scroll direction (the sign of `d`) for decode prefetching. Then `f` = WARP interpolated linearly at `cur`, clamped to 20–224. Everything below is computed from `f`. Every offset is in 1440×900 design px, multiplied by `u` on desktop and by `H/900` on mobile.

**Squarer windows.** `frameTop = (H − 900u)/2` on desktop and 0 on mobile: the room above and below the frame. A layer that is off stage moves that much further, or it would wait in sight. Add to its `translateY`, in px: hero `−frameTop × min(1, travel/815)` (`travel` = the upward hero offset in design px); section 2 `+frameTop × clamp((S2(f) − 96)/824, 0, 1)`; s4 `+frameTop × e/900`.

**Video frame for `f`.** VMAP gives the beat points (pairs of reel frame → video seconds). Interpolate between them with one monotone cubic (Fritsch–Carlson) through every point, so the video speed changes smoothly between beats; segments with no change keep zero slope. The position `x = seconds × 25 − .5`, clamped to 0–177.

**Seam frames.** The clip repeats a frame at each 1 s seam: frames 24, 49, 73, 99 and 124 are copies of the frame before. Skip them and spread the rest evenly, so motion never stalls. REAL is the list of the 173 other frames. Map `x` to a list position with a piecewise-linear table: [0, 0], then for each pair of neighbouring seam frames their midpoint `m` → `m − (seam frames below m)`, then [177, 172]. The video frame shown is `REAL[round(position)]`.
```
const VMAP=[[20,0],[27,.125],[52,.6],[62,1.5],[74,1.75],[99,3.0],[100,3.1],[127,4.1],[141,4.55],[145,4.75],[151,5.15],[152,5.9],[162,5.9],[173,6.25],[181,6.5],[198,6.8],[224,7.08]];
```

**Hero layer `translateY`.** For f ≤ 61, interpolate the cumulative page travel table `P` (index = reel frame), then negate it. After frame 61, continue at −815 − (f − 61) × 20.
```
const P=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,10,15,25,35,50,65,85,105,125,150,175,205,235,265,300,335,370,400,430,460,490,515,540,565,585,605,620,635,650,665,675,685,695,705,715,730,745,765,790,815];
```

**Section 2 layer `translateY` = `S2(f) − 96`.** S2 is linearly interpolated (reel frame → headline top in design px). The headline enters from below, holds at 96 from frame 98 to 128, then exits upward; at frame 146 it jumps far off-screen (−700).
```
const S2=[[44,920],[45,897],[46,872],[47,852],[48,837],[49,822],[50,806],[51,790],[52,778],[53,766],[54,758],[55,746],[56,734],[57,722],[58,706],[59,682],[60,662],[61,634],[62,606],[63,578],[64,550],[65,526],[66,502],[67,482],[68,462],[69,447],[70,432],[71,422],[72,416],[73,413],[74,412],[75,412],[76,404],[77,392],[78,376],[79,352],[80,328],[81,300],[82,272],[83,244],[84,224],[85,200],[86,184],[87,168],[88,156],[89,144],[90,136],[91,128],[92,120],[93,116],[94,112],[95,104],[96,100],[97,100],[98,96],[128,96],[129,91],[130,86],[131,81],[132,71],[133,61],[134,51],[135,41],[136,26],[137,11],[138,1],[139,-9],[140,-19],[141,-24],[142,-29],[143,-34],[144,-39],[145,-44],[146,-700]];
```

**Final section and plum.** `e = EDGE(f)`, linearly interpolated (reel frame → top edge in design px).
- The s4 layer gets `translateY(e)`, plus the `frameTop` share above.
- `.bg-plum` (absolute, 200vh tall, plum) gets `translateY(min(e, 900 − 40 × smoothstep(151.6, 151.9, f)) / 900 × H)` px, so it starts exactly below the screen and ends at its top. The 40 units shown early fill the gap that opens under the oven when it starts to lift, before the section is due.
```
const EDGE=[[0,900],[160,900],[161,896],[162,888],[163,872],[164,852],[165,824],[166,796],[167,760],[168,712],[169,660],[170,604],[171,540],[172,472],[173,412],[174,352],[175,304],[176,260],[177,224],[178,200],[179,180],[180,168],[181,160],[182,156],[183,148],[192,88],[193,84],[194,76],[195,72],[196,68],[214,0],[240,0]];
```

**Bottom UI rise.** `pu = f < 201 ? 0 : min(1, (f − 201)/21)`; the `.ui` group gets `translateY(110 × (1 − easeOutCubic(pu)))`, where `easeOutCubic(x) = 1 − (1 − x)³`. The badge never rotates.

**UI colour switching.** Let `ey = e / 900 × H` be the plum edge on screen in px (without the early 40 units), and let `oven` be true on desktop while the displayed video time is between 4.45 s and 6.3 s, when the oven fills the screen. Then:
- The nav is cream when `oven || ey < 42`.
- The rail is cream when `oven ||` the edge is above the rail's vertical centre.
- The chevrons are cream when `oven || ey < H/2`.
- The help button inverts when `oven || ey < H − 40`.

All of these use .35 s colour transitions.

**Loop.** Run one `requestAnimationFrame` loop. Recompute the layers, the video frame and the WebGL draw only while `|d| > .0005`, while the spring is moving, or when something sets `need` (a new frame decoded, a resize).

## 10. Load reveal (runs once)

- Elements with `.rv` (the three h1 lines, the paragraph and the "Read more" pill) start at `opacity: 0; translateY(22px)`.
- When `document.fonts.ready` resolves (failsafe `setTimeout` 1500 ms), add `ready` to `<html>`. They then animate to `opacity: 1; transform: none` over `1s cubic-bezier(.16,1,.3,1)`, `forwards`, with delay `--i × .08s + .1s` (`--i` = 0, 1, 2, 3, 4).
- The pill keeps its `translateX(-50%)` throughout, through a separate keyframe.

## 11. Reduced motion

With `prefers-reduced-motion: reduce`:
- No reveal animation; everything is visible.
- No colour transitions.
- The playhead jumps straight to the target (no spring); the scroll warp still applies.
- The scroll snaps the timeline to four resting frames: 20 (hero), 110 (pie being filled, section 2 headline), 150 (oven) and 224 (final), chosen by which quarter of the scroll range you are in.

## 12. Mobile summary

- Text sits at the top of the screen and the transparent video plays below it.
- The plum section rises over the full screen.
- The oven appears as a dome at the bottom (the `dome` outline of the key shader), and the UI does not switch to cream for it.
- The nav collapses to the logo, Sign In and a menu button.
- There is no sideways scroll.
