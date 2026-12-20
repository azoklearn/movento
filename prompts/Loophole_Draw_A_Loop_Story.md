Build the one-page site of **Loophole**, a fictional paid apprenticeship network that skips the degree
(contact `hello@loophole.example`). It is not a scrolling page: it is **one fixed screen** that plays a short
illustrated story on a virtual timeline driven by the wheel, touch drags and the keyboard. The story is told in
big two-font headlines (an editorial serif plus a swash script capital) over full-screen scenes that cross-fade
into each other. Three gates stop the visitor: **draw a loop** to enter, **press and hold** between two hands,
and **press and hold** a metal portal. Each gate (and a few scenes) gives **+100 XP**, shown in a pill at the
top. A fixed dock at the bottom always offers "Join the Loophole"; at the end a join form opens and is saved
in the browser only.

Plain HTML, CSS and vanilla JS (one `index.html`, `css/style.css`, `js/main.js`), no framework, no build step,
no outside requests. Every asset is local by relative path; download these into the same paths:

Base: `https://movento.dev/prompt-assets/loophole/`

- Fonts (self-hosted, `font-display:swap`): `fonts/InstrumentSerif-400.woff2`, `fonts/InstrumentSerif-400i.woff2`
  (italic), `fonts/PinyonScript-400.woff2`, `fonts/PixelifySans-700.woff2`, `fonts/DMMono-400.woff2`,
  `fonts/DMMono-500.woff2`, `fonts/Manrope.woff2` (variable, declare `font-weight:400 800`).
- Sea film (intro, seamless loop): `assets/frames/sea/NNN.jpg`, NNN = 000…077 (78 frames, 1280×720, 12 fps).
- Red film (ping-pong loop): `assets/frames/red/NNN.jpg`, NNN = 000…072 (73 frames, 1280×720, 12 fps).
- Backgrounds, 1920 wide WebP: `assets/img/meadow.webp`, `assets/img/red.webp`, `assets/img/clouds.webp`,
  `assets/img/campus.webp` (1920×1086).
- Cut-outs with alpha (WebP): `assets/img/hand-up.webp` (1100×1886, glossy lime-green plastic hand rising
  vertically), `assets/img/hand-reach.webp` (1700×771, the same green hand reaching right, index finger out;
  fingertip at 94.5–95.6 % of the width, 45.3 % of the height), `assets/img/human-hand.webp` (1500×490, a
  real hand reaching left; fingertip at the left edge, 5 % of the height), `assets/img/diploma.webp`
  (1100 wide, aspect 1100/811, an antique "Certificate of Degree" with a red wax seal).

Full paths, e.g. `https://movento.dev/prompt-assets/loophole/assets/frames/sea/000.jpg`.

## Look

- Fonts: headlines **Instrument Serif** 400 (`--serif`), the swash capitals **Pinyon Script** (`--script`),
  the wordmark and the loader number **Pixelify Sans** 700 (`--pix`), small labels **DM Mono** uppercase with
  `letter-spacing:.14em` (`.mono`), UI text **Manrope** (`--sans`).
- Colours: teal `#2c7a70`, deep teal `#174f48`, mint `#e9fff3`, ink `#141716`, page base `#0f5a45`
  (theme-color), stage base `#f3f7f5`. Light headlines are filled with a teal gradient through background-clip
  text: `linear-gradient(172deg,#45a294 0%,#2c7a70 45%,#174f48 100%)`. Headlines on dark scenes (`.dark`)
  are `#f2fff8` with a glow `text-shadow:0 0 22px rgba(200,255,228,.55),0 0 2px rgba(255,255,255,.6)`.
- Favicon: inline SVG data URI, a green disc `#2a9e69` with a mint looping stroke
  (`M10 26c-6-6 2-16 10-10s16 4 10-4M30 14c6 6-2 16-10 10S4 20 10 28`, stroke `#eafff3` 2.4, round caps,
  viewBox 0 0 40 40). The same loop sits in the dock's round green button.

### Headline type system

Each headline ("beat") is an absolutely positioned flex column (`line-height:.86`, `letter-spacing:-.025em`,
`padding:.18em .25em`), every line is a `<span>` with `white-space:nowrap`:

| class | desktop | phone (≤760px) |
|---|---|---|
| `.sm` | `clamp(28px,3.1vw,52px)` | `7.4vw` |
| `.md` | `clamp(42px,5.2vw,88px)` | `11vw` |
| `.lg` | `clamp(66px,9vw,150px)` | `clamp(50px,16vw,84px)` |
| `.xl` | `clamp(100px,15vw,250px)` | `24vw` |
| `.pix` | `clamp(76px,11vw,184px)`, Pixelify 700 | `19vw` |

`.sw` is the swash capital: Pinyon Script at `1.62em`, `line-height:0`, `margin:0 .02em 0 .04em`,
`position:relative; top:.08em`. So the big script capitals never touch the next letter or the small line above:
`.sm` followed by a line containing a `.sw` gets `margin-bottom:.5em`; a `.lg` with a `.sw` followed by `.sm`/`.md`
gets `margin-top:.12em`. `.r` aligns a line to the right (`align-self:flex-end`). `<i>` is Instrument Serif italic.

## Layers (bottom to top, all `position:absolute; inset:0` inside `#stage{position:fixed;inset:0;overflow:hidden;overflow:clip;touch-action:none}`)

1. `canvas#sea` — the sea frames, drawn "cover".
2. `#bg-white` — `radial-gradient(120% 90% at 50% 45%,#fff 40%,#e3f1ec 78%,#c8e4db 100%)`.
3. `#bg-aqua` — `radial-gradient(90% 80% at 50% 60%,#e8fbf8 0%,#b9e8e4 45%,#8fd4d2 100%)`.
4. `#meadow` — `meadow.webp` (object-fit cover) + `.rays` (inset −20 %, `repeating-linear-gradient(112deg, transparent 0 6%, rgba(255,255,255,.34) 7% 9%, transparent 11% 15%)`, masked by `radial-gradient(70% 60% at 85% 5%,#000,transparent 75%)`, blur 14px, screen, 9 s alternate drift) + `.haze` (three soft mint radial gradients at bottom, left and right).
5. `canvas#red` — the red frames (background `#5c0508`).
6. `#shards` — 12 full-screen divs, each `background:#7a0a0d url(red.webp) center/cover` cut with a clip-path polygon (a 4×3 cracked-glass pattern, listed below).
7. `#bg-green` — `radial-gradient(80% 70% at 50% 45%,#1b3a2b,#0e2219 55%,#07110c)` + `canvas#chalk` at opacity .55 + film grain (`::after`, SVG feTurbulence noise, opacity .16, overlay).
8. `#bg-dark` — `radial-gradient(70% 60% at 50% 50%,#161a18,#0a0c0b 70%)` + the same grain.
9. `#clouds` — `clouds.webp` on white.
10. `#campus` — `campus.webp` + `.scan`: three green scan beams (16vh tall, skewY −6°, blur 6px, screen) sweeping top to bottom in 7 s / 8.5 s / 6.2 s loops.
11. Objects: `#blob`, `img#hand-up`, `#chips`, `img#hand-reach`, `img#hand-human`, `#glass` (stat shards), `canvas#diploma`, `canvas#strips`, `#clips`, `canvas#petals`.
12. Gates `#hold1`, `#portal`; `#copy` (all beats); `#stat-note`; `#spots`.
13. Fixed UI: `header#top`, `#hint`, `footer#dock`, the three sheets.
14. Intro: `canvas#wordmark`, `canvas#ink`, `#gate` (cursor ring, label, skip), `#flash`, `canvas#loader` (z-index 20).

The stage must never scroll: transformed layers (the rising hand, the zoomed ink) overflow it, so a focused
button or `scrollIntoView` could shift the whole scene up. Use `overflow:clip` on `html`, `body` and `#stage`
(after an `overflow:hidden` fallback), reset `scrollTop/scrollLeft` to 0 on any `scroll` event of the stage or
window, and when the intro hands over to the story, reset the scroll again and blur the focused element (the
Skip button). Skipping and drawing must leave exactly the same state.

Every layer starts at `opacity:0`; a helper `setO(node, v)` sets opacity and `visibility:hidden` under .002.
All scene curves use `ss(a,b,T)` = smoothstep of `(T−a)/(b−a)` clamped to 0…1.

## 1. Loader (countdown 99 → 00)

Full-screen canvas: `linear-gradient` from top-left `#0c4a39` → `#2f8a70` (55 %) → `#d9f2e9`. A two-digit
number in Pixelify Sans 700 at the bottom-left (x 18, baseline H−18; size `min(7.5vw,120px)`, phone 20vw),
white, counting down from 99 to 00 with load progress: `n = round(99·(1−p))`, `p = min(elapsed/2600 ms,
loaded/total)` (600 ms with reduced motion). On 35 % of frames the number is drawn as 6 horizontal slices,
each jittered ±5px (a glitch). Progress = the 78 sea frames + 8 images (meadow, clouds, campus, hand-up,
hand-reach, human-hand, diploma, red); a 12 s safety timeout forces 100 %. Red frames load after the sea.
At 00 the canvas dissolves in square blocks (30px, phone 22px): each block has a random threshold and is
erased with `destination-out` as `out` goes 0→1 over 800 ms (250 ms reduced). Then phase = `gate`.

## 2. Gate 1 — draw a loop around the island

- The sea canvas draws the current sea frame "cover" with a crossfade to the next frame
  (frame = `time·12`, second frame drawn at alpha = fractional part), plus a slow breathing zoom
  `1 + .03·sin(now/9000)`. Canvas DPR capped at 1.5.
- The island's round lagoon sits at picture fraction **(0.543, 0.684)** of the 16:9 cover rect.
- Wordmark: the word `loophole` in Pixelify 700 (size `min(15vw,230px)`, phone 21vw) at bottom-left
  (x 22, baseline H−26; phone x 14, baseline H−64) is rasterised off-screen and turned into square particles
  (6px blocks, phone 5px) drawn white at alpha `.55+.35·sin(now·.004+seed)` — a twinkling pixel wordmark that
  builds in over 900 ms in random order. On the first stroke (or after 6 s) each particle drifts up-right
  (`vx 20–90, vy −30…−120 px`) and fades over 1.4 s.
- `#cursor-ring`: 170px (phone 220px) SVG ring r=90, track `rgba(255,255,255,.28)` 7px, progress stroke white
  7px with round caps and a white glow, `stroke-dasharray:565.5`, a small dot riding the ring
  (`rotate(progress·360°)`). With a mouse it eases after the pointer (k = .18 per frame); on touch or phone it
  sits on the lagoon. Idle progress pulses at `.15 + .03·sin(now/400)`. Label `DRAW A LOOP` (mono 13px,
  white) centred in the ring.
- Drawing: pointerdown on `#gate` (pointer capture) starts a stroke; points closer than 3px are skipped. On
  every move redraw the **whole** path as one continuous brush stroke (quadratic curves through midpoints):
  a white outer stroke `w+6` drawn `destination-over`, the main stroke `#1e7a6a` width 32 (phone 26) with a
  white `shadowBlur 22`, and an inner highlight `rgba(140,230,205,.45)` at `0.3·w`, round caps and joins.
- Scoring: centroid of all points; sum the signed angle steps of each point around it (wrapped to ±π);
  `turn = |sum|`, `r` = mean distance. Ring progress = `turn/2π`. **Success when `turn ≥ 5.24` rad (~300°)
  and `r ≥ 44px` (phone 34px).** Releasing early fades the ink out in .45 s and resets.
- `Can’t draw? Skip ›` (mono 10.5px pill, `rgba(10,50,40,.35)`, bottom 26px centred) appears after 7 s
  (at once with reduced motion) and draws a perfect loop round the lagoon (radius 90, phone 70, 41 points).
- Success: fill the closed path with a radial gradient from the centroid (`#fff` → `#bff3e2` 25 % → `#1e7a6a`
  at 160px) with a white 40px glow and a white 14px (phone 10px) outline; then, timed from that moment
  (`t` in ms): the ink canvas scales `1 + 13·easeInCubic(t/900)` from the centroid; a white `#flash` fades
  in `ss(260,820)` and out `ss(2500,3200)`; a yellow ✦ (64px, `#f6c939`, golden glow) pops `ss(900,1300)` and
  spins (`rotate(t·.08deg)`) until `ss(2300,2700)`; `+100 XP` (mono 20px, `#b9d6cf`) fades in at 1200–1550 and
  rises 30 %. At 900 ms the sea, wordmark, ink and gate are hidden; at **1900 ms** phase = `story`, the top bar
  and dock fade in (`body.ui`, .6 s), XP +100, timeline T = 0.

## 3. The story timeline

`END = 23.1`. State: current `cT`, target `tT`. Input moves the target:
wheel `tT += clamp(deltaY, −240, 240)·0.0014` (deltaMode 1 ×32, 2 ×H; `preventDefault`, passive false);
touch drag `tT += (Δy/H)·2.1`; keys ↓ .6, ↑ −.6, PageDown 1, PageUp −1, Space .8, Home → 0, End → the current
limit. The target is clamped to `[0, limit()]` where `limit() = 4.9` until the hold gate is passed, `15.45`
until the portal is passed, then `END`. Each frame `cT += (tT−cT)·(1−e^(−5.5·dt))` (instant with reduced motion).
Jumps (menu, back, End, after a gate) are tweens with easeInOutCubic, `min(2600, 500+|Δ|·260)` ms (250 ms reduced).

**Fixed-UI tone**: `body[data-tone=dark]` for `5.25 < T < 15.9`, else light.

### Scene curves (T)

- White bg: `1−ss(.75,1.35)`. Aqua bg: `ss(.6,1.2)·(1−ss(3.0,3.7))`.
- **Blob**: `ss(.75,1.35)·(1−ss(2.2,2.75))`, scale `.2+.8·ss(.75,1.6)+.35·ss(2.2,2.75)`, centred at 50 %/64 %,
  `min(78vmin,760px)` wide, aspect 1.25, blur 18px: two stacked morphing blobs (border-radius keyframes 7 s
  and 5 s alternate) filled with `radial-gradient(closest-side,#fff,#c9fbf6 22%,#37c7cf 58%,transparent)`.
- **Rising hand** (`hand-up`, 78vh tall, phone 60vh, bottom-centred, origin bottom): opacity
  `ss(.9,1.2)·(1−out)`, `rise = ss(.9,2.0)`, `out = ss(2.15,2.65)`;
  `translate(−50%, (1−rise)·.75H + 6·sin(t·1.1) − out·.08H) rotate(−6°+8°·rise) scale(1+.3·out)`, blur `10·out` px.
- **Chips**: 7 white glossy discs (68px, `radial-gradient(circle at 35% 30%,#fff,#f2f6f5 45%,#cfdcd8)`, soft
  teal shadow) with small inline SVG icons (mortarboard, diploma, coin, open book, briefcase, star, clock)
  orbiting the hand on a flattened ellipse: angle `a = i/7·2π + T·.9 + t·.12`, radius
  `min(W,H)·.26 (phone .34)·(.6+.7·ss(1.1,2.8))·r_i` (r_i .85/.97/1.09), x stretched ×1.6 on desktop, y
  `.46H + sin(a)·R·.35 ± (.1….26)·H`; depth = `(sin a+1)/2` drives scale `.65+.6·depth`, opacity and z-index;
  `rotateY(a·57°)`. Visible `ss(1.1,1.5)·(1−ss(2.3,2.85))`.
- **Meadow**: opacity `ss(2.9,3.7)` (cut to 0 at T ≥ 6.5), image `scale(1.14−.1·ss(2.9,4.9))`, blur
  `14·(1−ss(3.0,3.9))` px.
- **The two hands** (the "creation" scene), meeting at `cx = .5W`, `cy = .52H` (phone .5H) with a gap of
  `.032W` (phone `.05W`) each side:
  green `hand-reach` 60vw (phone 118vw), placed so its fingertip (94.5 % × 45.3 %) lands at `cx−gap, cy`;
  `human-hand` 44vw (phone 92vw), its fingertip (0 % × 5 %) at `cx+gap, cy`. Green: opacity `ss(2.3,2.7)`,
  slides in from `−.6W` with `ss(2.3,3.1)`, bobs `5·sin(t·.9)`. Human: opacity `ss(3.55,3.9)`, slides from
  `+.5W, +.1H` with `ss(3.55,4.35)`. Both fade out at `ss(6.3,6.45)`. While holding the gate each hand is pulled
  toward the other by `holdProg·.022W` (phone .03W). Drop shadows `0 18px 30px rgba(20,80,60,.25)` /
  `0 18px 26px rgba(60,50,40,.22)`.
- **Petals** (canvas, 42 / phone 26): pink bezier petals (gradient `#ffd3df`→`#f07aa0`), depth z sets size
  `6+34z²`, speed and alpha; they flutter (`scaleY .55+.45·sin`), drift right and fall, respawning above.
  Alpha `ss(2.8,3.4)·(1−ss(5.0,5.4))`; none with reduced motion.
- **Gate 2 — hold** at **T = 4.9** (see below).
- **Tint and shake** after the hold: `k = ss(4.95,5.35)` adds `saturate(1−.7k) sepia(k) hue-rotate(−45k°)
  brightness(1−.45k)` to the meadow and both hands; between 4.95 and 5.45 both hands shake ±4px.
- **Shatter** (5.0 < T < 6.5): the `#shards` layer goes black `ss(5.0,5.45)`; each of the 12 shards (random
  delay o ∈ 0….5) flies in with `p = ss(5.5+o, 5.85+o)`: `translate((1−p)·dx, (1−p)·dy) rotate((1−p)·r)
  scale(.92+.08p)` where `(dx,dy) = (centroid−50 %)·1.4 px` and r ∈ ±8°, origin at its centroid — the red
  scene breaks in like glass. Shard polygons:
  `polygon(0 0,38% 0,30% 34%,0 42%)`, `polygon(38% 0,72% 0,58% 28%,30% 34%)`, `polygon(72% 0,100% 0,100% 30%,58% 28%)`,
  `polygon(0 42%,30% 34%,44% 56%,18% 70%,0 66%)`, `polygon(30% 34%,58% 28%,64% 52%,44% 56%)`, `polygon(58% 28%,100% 30%,100% 58%,64% 52%)`,
  `polygon(0 66%,18% 70%,26% 100%,0 100%)`, `polygon(18% 70%,44% 56%,56% 80%,48% 100%,26% 100%)`, `polygon(44% 56%,64% 52%,78% 74%,56% 80%)`,
  `polygon(64% 52%,100% 58%,100% 82%,78% 74%)`, `polygon(56% 80%,78% 74%,84% 100%,48% 100%)`, `polygon(78% 74%,100% 82%,100% 100%,84% 100%)`.
- **Red scene**: opacity `ss(6.3,6.45)·(1−ss(10.2,10.6))`; draws the red frames as a ping-pong loop
  (period `2·(73−1)` frames at 12 fps, crossfaded), zoom `1.02+.04·ss(6.4,10.4)`, and goes grey at the end
  (`grayscale(g) contrast(1+.3g)`, `g = ss(9.9,10.3)`).
- **Glass stat shards** (4): each a `min(44vw,560px)` box (phone 86vw), aspect 1.45, clipped by its own
  polygon, filled with frosted glass (`backdrop-filter:blur(7px) saturate(1.3)` over white/pink/blue gradient
  highlights) with a 2px white edge (mask-composite exclude). Inside, rotated (−8°, 6°, −12°, 4°): a big serif
  number (`clamp(64px,7.4vw,120px)`, phone 19vw) and an italic caption (`clamp(15px,1.45vw,22px)`, phone 4.4vw,
  max 9.5em). Shard i lives `st = 8.55 + i·.46`, `q = (T−st)/.46`, opacity `ss(0,.22,q)·(1−ss(.78,1,q))`,
  flies in 3D (`perspective:1100px`): `translate3d(x, y − 40q, −320+420q px) rotateX(rx(1−q)) rotateY(ry(1−.6q))
  rotateZ(rz)` with x = ±.17W alternating (phone 0), y = −.04H for the first two, +.05H after (phone ±.13H),
  rx 12/−10/8/−14, ry −18/16/−12/20, rz −6/5/9/−4. Stats (illustrative):
  `48%` "of graduates say their first job never needed the degree"; `6.5` "years, on average, to pay back the
  student loan"; `1 in 3` "hiring teams dropped degree requirements last year"; `72%` "of managers would
  rather see a shipped project". A mono note bottom-left `Illustrative figures · Loophole is a fictional brand`
  (10px, `rgba(255,230,230,.7)`; phone top 62px, 9px) shows `ss(8.5,8.7)·(1−ss(10.2,10.4))`.
- **Green chalkboard**: `ss(10.2,10.6)·(1−ss(14.5,14.9))`. `canvas#chalk` scatters 30 (phone 14) faint maths
  formulas (DM Mono 14–30px, `rgba(205,255,225,.22)`, slight rotation, seeded random, some with a chalk circle)
  such as `E[X] = μ`, `∫₀¹ e^(−x²) dx`, `σ² = E[(X − μ)²]`, `F = G·m₁m₂/r²`, `ROI = (G − C)/C`.
- **Diploma**: canvas `min(46vw,700px)` (phone 86vw), centred at left 58 %, top 47 % (phone 50 %/38 %).
  Opacity `ss(10.35,10.75)·(1−ss(11.85,12.0))`, `translateY((1−ss(10.35,11))·60 + 6·sin(t·.8)) rotate(−6°+7°·ss(10.35,11.9))`.
  **It burns** with `b = −.06 + 1.14·clamp(T−11.0)` (T 11 → 12): a 96×72 value-noise field (3 octaves 4/8/16,
  weights .5/.3/.2, seeded) mixed 45/55 with the distance to the lower-right corner, normalised; per cell
  `v = noise − b`. Mask alpha `clamp(v/.035)` applied `destination-in`; a char layer
  `rgb(46,24,10)` at alpha `235·(1−clamp(v/.09))` drawn `source-atop` (the scorched brown rim); a glow layer
  with `e = 1−clamp(|v−.012|/.022)`, colour `(255, 120+110e, 30+90e²)`, alpha `255e²`, drawn `lighter` (a thin
  burning edge). Embers: on hot cells (e > .9, 0.4 % chance) spawn 2.5px orange sparks that rise (`vy −40…−110`)
  and fade in ~1.1 s (max 180). XP +100 once T passes 11.95.
- **Paper strips** (canvas, 44 / phone 26): long thin pale-green ribbons (length .2–.65H, width 8–24px, tilt ±.45
  rad) made of 12 quads each whose width is `w·cos(now·.0012 + phase + k·.45)` — they twist like falling
  shredded paper; they fall slowly and wrap. Opacity `ss(12.4,12.9)·(1−ss(14.5,14.9))`; static with reduced motion.
- **Clippings**: two paper cards (`#cfdcc8`, ink `#25301f`, `min(23vw,300px)`, phone 62vw, deep shadow,
  italic serif quote `clamp(17px,1.5vw,22px)`, mono 10px caption):
  c1 at left 7vw / top 58vh (phone left 5vw, bottom 24vh), rotate −5°, `translateY((13.6−T)·50px)`,
  opacity `ss(12.85,13.2)·(1−ss(14.35,14.7))`: “We stopped reading the education line on CVs two years ago. We read
  the work.” — **Mara Ilves**, Head of Talent, Northwind Robotics.
  c2 at right 7vw / top 16vh (phone right 5vw, top 13vh), rotate 4°, `translateY((13.8−T)·40px)`,
  `ss(13.05,13.4)·(1−ss(14.4,14.75))`: “Our best hire this year never finished a degree. She had already shipped
  four apps.” — **Tobi Asante**, CTO, Fernlight. (Both people and companies are invented.)
- **Dark bg**: `ss(14.4,14.8)·(1−ss(15.9,16.3))`.
- **Gate 3 — portal** at **T = 15.45** (see below), then a white flash `ss(15.5,15.85)·(1−ss(16.0,16.5))`.
- **Clouds**: `ss(15.8,16.3)·(1−ss(20.6,21.1))`, image `scale(1+.6·ss(15.8,21.0))` (flying down into them).
- **Campus**: `ss(20.1,20.9)`, `scale(1.32−.27·ss(20.1,22.2))` from the screen centre; on phone the object
  position pans `36 % → 50 %` with `ss(20.4,22.4)`. XP +100 when T passes 20.9.
- **Track hotspots** (4 buttons): a 22px glowing dot `#3dff9a` (6px halo, 22px glow, a 2s ping ring) and a
  dark glass pill tag (`rgba(12,22,17,.78)`, 1px `rgba(61,255,154,.35)` border, 12px/600 name + mono 10px
  weeks). Positions are picture fractions mapped through the cover rect and the zoom:
  Product Design 14 wks (.18,.62), Data & AI 16 wks (.48,.20), Growth 12 wks (.77,.47), Software 20 wks
  (.55,.80); on phone (.41,.60), (.47,.30), (.585,.45), (.53,.74). Each fades in `ss(20.75+.12i, 21.05+.12i)`,
  hides when off-screen, above the "Pick a track" heading (heading bottom + 28px) or below `H−150`, and while
  the join sheet is open. The tag flips to the left of the dot when the dot is right of 55 % W. Clicking one
  selects that track and opens the join sheet.

### Headlines (beat windows `[a, z]`: opacity `ss(a,a+.3)·(1−ss(z−.3,z))`, entering from `translateY(34px)` and blur 10px, leaving with `scale(1.08)` and blur 8px; no blur with reduced motion)

Centred beats use `left:50%; top:50%; translate(−50%,−50%)`; `--pad = clamp(20px,6vw,96px)` (phone 6vw).

| beat | text (`|` = new line, *S* = script capital) | window | place |
|---|---|---|---|
| b-promised (h1) | They (sm, right) \| *P*romised (lg) | −0.3 – 1.15 | centre |
| b-degree | A *D*egree (lg) \| would (sm, right) | 2.45 – 3.85 | left pad, top 11vh (phone 13vh) |
| b-you | get (sm) \| *Y*ou (lg) | 2.6 – 3.85 | right pad, bottom 21vh (phone 27vh), right-aligned |
| b-hired | *H*ired (lg), darker gradient `#2a8174→#1a5a52→#0e3a35` | 3.95 – 4.6 | centre, top 31 % (phone 33 %) |
| b-except (dark) | Except. (lg) | 6.6 – 7.65 | centre |
| b-didnt (dark) | It *D*idn’t. (lg) | 7.6 – 8.5 | centre |
| b-sell (dark) | Schools (lg) \| *sell* (md italic, right) | 10.5 – 11.95 | left pad, bottom 22vh (phone 28vh) |
| b-parch (dark) | *P*archment (lg) | 11.9 – 12.75 | centre |
| b-teams (dark) | but Teams \| hire people (md, indented .6em) \| who can (sm, right) | 12.8 – 13.7 | centre |
| b-ship (dark) | *S*hip. (xl) | 13.7 – 14.3 | centre |
| b-gap (dark) | mind the (sm) \| *G*ap (lg) | 14.3 – 14.9 | centre |
| b-why (dark) | and that’s (sm) \| *W*hy (lg) | 14.8 – 15.75 | left pad, top 14vh (phone 13vh) |
| b-built (dark) | we *B*uilt (sm) \| the Loophole (md, right) | 14.95 – 15.75 | right pad, bottom 22vh (phone 28vh) |
| b-intro | *Introducing* (lg italic) | 16.5 – 17.6 | centre |
| b-mark | the (sm, left) \| `loophole` (.pix) | 17.5 – 18.5 | centre |
| b-real | where WORK (sm, pulled left 1.4em) \| gets *R*eal (lg) | 18.4 – 19.4 | centre |
| b-skills | *R*eal skills (lg) \| teams hire for (sm, right) | 19.3 – 20.3 | centre |
| b-track | Pick a *track* (md, italic word), white with a dark shadow | 20.65 – end | left pad, top 12vh (phone 11vh) |

## 4. Gate 2 — press and hold between the fingertips (T = 4.9)

`#hold1`: a 96px button centred exactly between the fingertips (`cx, cy`). SVG (rotated −90°), r = 34:
a soft white blurred glow ring, a white 5px track, a teal `#2c7a70` 5px progress ring
(`stroke-dasharray:213.6`). Label `PRESS / HOLD` (mono 500 13px, white, glowing) **above** the ring, centred
(so it never sits on the fingers). Visible `ss(4.6,4.85)` until passed; it only takes pointer events when
visible. The gate is active when `|cT − 4.9| < .12` and no tween runs. Holding anywhere on the stage (pointer),
or Space / Enter, fills `holdProg` over **1500 ms**; letting go drains it at 2.2/s. The ring scales `1+.15·holdProg`
and the hands are pulled together. At 1: XP +100, then a 2.6 s tween to **T = 6.6** (through the tint, shake,
blackout and the shatter into the red scene).

## 5. Gate 3 — the portal (T = 15.45)

`#portal`: `min(64vmin,440px)` square, centred. SVG viewBox 400: an outer metal ring r 178, 14px, dashed
`96 44`, round caps, stroked with a diagonal gradient `#e9fff4 → #3fae7c → #0f4d33 → #bff5da`, spinning in 26 s;
an inner green ring r 138, 3px `#2fbf7f`, dashed `40 18`, spinning backwards in 16 s; an orb r 104 filled with a
radial gradient (white core to 18 %, `#9aa39f` 32 %, `#2a2f2d` 70 %, `#151816`) with a soft white glow; a
progress ring r 120, 4px `#e9fff4` (`stroke-dasharray:754`, starts at 12 o’clock); a black core dot r 14.
Label `PRESS / HOLD` at 63 % left. Fades in `ss(14.85,15.3)`; hold **1800 ms**; the portal shrinks
`1−.12·progress` while filling, then grows `+.6·ss(15.45,15.8)` and fades `1−ss(15.45,15.7)` as the white
flash fires; XP +100; tween 2.6 s to **T = 16.8** (clouds, "Introducing").

## 6. Fixed UI

- `header#top` (76px, padding 16px 20px, phone 64px / 14px 12px): left a 40px round back button
  (white 75 % glass, chevron up; jumps to the previous chapter; hidden on phone); centre a **ruler**
  280px wide at top 12px: 14px tick marks every 11.6px (masked at both ends), a 2px × 20px needle at
  `T/END` of the width and a mono 10px label `NNN TO GO` (`100·(1−T/END)`, 3 digits) that follows the needle
  (phone: ruler `calc(100vw − 150px)` wide on the right, label pinned right); right the **XP pill** (40px high,
  `rgba(244,246,245,.85)`, ✦ `#f4c430` glowing, the number counting up by 12 % steps, grey "XP"); on gain it
  gets a gold ring + glow for 1.6 s. Dark tone: back and XP turn `rgba(40,44,42,.62)` with light text, ticks
  and needle white.
- `#hint` (mono 10px pill, bottom 118px, a bobbing dot + `SCROLL`) shows after 2.6 s without input, not at a
  gate, not during a tween, not with a sheet open, not at the end.
- `footer#dock` (bottom 16px, centred, z 5): a grey glass pill `Cohort 03 is open to everyone.` + a white
  `Apply now` button; under it a glass bar with a 46px round green orb button (the loop mark; opens About), a
  black `Join the Loophole` button (46px high, `min(320px,52vw)`, `#1d1b1b`, white 600 15px; phone flexes to
  fill `calc(100vw − 20px)`), and a 46px white round menu button (two lines; opens the chapter menu).
  Top bar and dock stay `visibility:hidden` until the intro is passed.
  Keep the bottom-right corner free for a small fixed badge (about 190 × 32px at right 14px, bottom 14px): at 860px
  wide and below, where the dock would reach it, the dock moves up to bottom 58px (52px on phone), and `#hint`,
  the small sheets and the phone join sheet move up by the same 42px.
- **Sheets** (glass `rgba(250,252,251,.9)` + blur 18px, radius 26px, big soft shadow; open with opacity and a
  .55 s ease-out slide; Escape or × closes; a wheel over the stage closes the small ones):
  - `#join` (desktop: right 28px, vertically centred, 390px; phone: a bottom sheet from 10px to 10px above the
    dock at bottom 118px): eyebrow `COHORT 03 · STARTS 2 MARCH`, title “*F*ind your loophole.” (serif 44px,
    phone 36px), First name, Email (`ada@mail.example` placeholder), Track chips (Product Design, Data & AI,
    Growth, Software; `aria-pressed`), errors in red (“Tell us your first name.”, “That email does not look
    right.”, “Pick a track.”), black `Claim my seat →`, fine print “Saved in this browser only. Nothing is sent
    anywhere.” Submitting stores `{name,email,track,at}` in `localStorage['loophole.seat']`, adds +100 XP and
    swaps to the done state: the title hides, “*Y*ou’re in, Ada.” (serif 48px), “We kept your seat in **Data & AI**.
    Cohort 03 starts 2 March — the first brief lands in your inbox a week before.” and a `Not you? Start over`
    link that clears it. A saved seat is restored on load. The join sheet **opens by itself when T > END − .7**
    (unless the visitor closed it there) and closes again if they scroll back below END − 1.4.
  - `#menu` (small, centred above the dock at bottom 122px, 340px): eyebrow `CHAPTERS`, a numbered list
    (mono 01…12 + serif 22px) of 12 chapters — They promised (0), The reach (1.7), A degree would get you (3.2),
    Hired? (4.9), Except (7.0), The numbers (8.6), Parchment (11.3), Ship (13.2), Why we built it (15.45),
    Introducing (16.9), Pick a track (21.0), Join (23.1); chapters beyond the current gate limit are disabled;
    clicking tweens there. Fine print `hello@loophole.example`.
  - `#about` (small): “**Loophole** is a paid apprenticeship network. Sixteen weeks on real briefs from partner
    teams, a mentor who ships for a living, and a portfolio instead of a transcript.” + “A fictional brand made
    for a design study. hello@loophole.example”.

XP total: draw 100, hold 100, burn 100, portal 100, campus 100, form 100 = **600**.

## 7. Phone (≤ 760px) and accessibility

- All sizes above marked "phone"; the cursor ring stays on the lagoon; the stroke and loop radius are smaller;
  the stats stack vertically (x 0, y ±.13H); the campus pans and uses the phone hotspot positions.
- No text ever sits on other text: beats are timed so neighbours only cross-fade, the clippings sit in the
  free corners, the hold label sits above the ring, hotspots stay below the heading and above the dock.
- `prefers-reduced-motion`: loader 600 ms; the sea and red films hold their first frame; no petals, no ink
  zoom, no shakes, no blur on beats, strips static, CSS animations (rays, scan beams, portal rings, blob, ping,
  hint) off; the timeline follows input instantly; tweens 250–300 ms; Skip shows at once.
- Gates are real `<button>`s with labels; Space/Enter hold them; the copy container is `aria-live="polite"`;
  the canvases are `aria-hidden`; `<noscript>` gives the one-line pitch and contact.
- Expose a read-only test hook `window.loophole = { t, target, phase, xp }`.
