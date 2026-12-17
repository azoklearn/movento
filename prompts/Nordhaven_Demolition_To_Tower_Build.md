Build the landing page for **Nordhaven**, a construction and development company that builds timber-framed homes, workplaces and public buildings on a Nordic waterfront. The first part of the page is a film the visitor scrubs by scrolling: giant concrete-block letters spelling NORDHAVEN stand on a sandy building site by a harbour; a yellow excavator smashes them, the rubble is cleared, cranes rise and a timber-and-glass tower goes up in timelapse; the camera lifts into a golden-hour aerial view of the finished tower. There the film stops and the word NORDHAVEN, huge and white, rises *behind* the tower. Then a second film flies down the glass facade to a new street at dusk. The second part is a cream plaster wall above a road: a blue NORDHAVEN dump truck drives in, tips out a heap of bricks and leaves, and the bricks fly up one by one into the words WHAT WE BUILD, under the heading "Construction & Development". Below: Process, Projects and a footer.

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop, two `position: sticky` stages, two `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`.

## 1. Assets (hosted, use these URLs as they are)

Base: `https://movento.dev/prompt-assets/nordhaven/assets/`

**The films, as stills.** Both films are 1080p, 24 fps (1914 × 1080). The page never plays a video: it draws numbered stills, 12 per second of film, on a canvas. There are 242 stills, `000` to `241`, each in two sizes:

```
light (scrubbing, preload all):  <base>frames/s/<NNN>.jpg   960 × 542, ~100 KB
sharp (only the frame at rest):  <base>frames/l/<NNN>.jpg   1920 × 1084, ~240 KB
```

- `NNN` is the index padded to three digits (`000`, `001` … `241`).
- Frames `000`–`180` are film 1 (15 s), frames `181`–`241` are film 2 (5 s). Never blend across the cut between `180` and `181`.
- Preload the light set (about 24 MB) with 6 parallel workers, coarse to fine: frame 0 first, then every 24th, 12th, 6th, 3rd, then the rest. Show a 2px white progress line at the bottom of the stage while it loads; fade it out when done.
- When the film stops on a frame, fetch the sharp version of that frame after 140 ms and fade it in over 0.3 s. Keep at most 20 sharp frames in memory.

What is in them, by frame:

| Frames | Picture |
|---|---|
| 0–5 | Eye level, golden afternoon: giant pale concrete-block letters NORDHAVEN on a sandy site, a yellow excavator on the right, a calm harbour and a pastel waterfront city with a red-brick church spire behind |
| 5–24 | The excavator smashes the letters from right to left in clouds of dust; rubble heaps along the site |
| 24–54 | The excavator loads the rubble into a yellow skip while three workers in hi-vis watch; then the site is empty |
| 54–84 | Timelapse: two yellow tower cranes rise, a concrete core and timber columns go up |
| 84–120 | The glulam frame climbs floor by floor, the lower floors are glazed, a beam hangs from a crane |
| 120–140 | The cranes leave; the camera rises past the finished tower |
| 140–180 | Aerial golden hour: the finished 15-storey timber-and-glass tower with a thin spire on the left third, a green new neighbourhood below, the river with a white cruise boat on the right |
| 181–205 | Film 2: the camera flies toward the tower and along its glass facade, sunset reflections |
| 205–241 | It comes down to street level: a symmetrical boulevard of timber buildings with glowing shopfronts and street trees, purple-pink dusk, the tower far away in the centre |

**The hold.**
- `<base>k5.jpg` (2400 × 1357): the aerial still, the same picture as the last frame of film 1.
- `<base>tower.webp` (2400 × 1357, transparent): the same picture with only the tower kept, pixel-aligned with `k5.jpg`. Stack `k5.jpg`, then the title, then `tower.webp`, all `object-fit: cover` in the same box, so the word passes behind the tower.

**What we build.**
- `<base>wall.jpg` (2400 × 1357): cream plaster wall, soft leaf shadows in the top right. Background, `cover`.
- `<base>truck-chassis.webp` and `<base>truck-bed.webp` (both 1400 × 674, transparent, same canvas): the blue NORDHAVEN dump truck in side view facing left, split in two layers. Stack them in one box with `aspect-ratio: 2386 / 1149`; the bed rotates about `transform-origin: 97.65% 60.9%` (its rear hinge).
- `<base>what-we-build.webp` (2400 × 440, transparent): the words WHAT WE BUILD as freestanding orange clay-brick letters.

**Projects.** `<base>project-tower.jpg`, `<base>project-street.jpg`, `<base>project-district.jpg` (960 × 1200 each).

## 2. Look

- Colours: navy `#1a1f2b` (headings), ink `#232a38` (text), muted `#5d6270`, cream `#f1e7da`, cream 2 `#ebdfd0`, blue `#2f5fc4` (icons, numbers), hairlines `rgba(26,31,43,.16)`.
- Fonts (Google Fonts): **Archivo** with the width axis, `family=Archivo:wdth,wght@62..125,500..900`, always at `font-stretch: 125%`, weight 800–900, for the logo, every heading and the big words; **Manrope** 400–700 for everything else.
- Page padding `--pad: clamp(20px, 3.9vw, 56px)`.
- Eyebrows: a 26 × 1.5px line, then uppercase Manrope 600, 12.5px, letter-spacing 0.3em, muted.
- Section headings: Archivo 900 at 125% width, uppercase, line-height 0.95, `clamp(30px, 5.35vw, 78px)`, navy.

## 3. Header (fixed, 76px tall, `pointer-events: none` except links)

- Left: "Nordhaven" in Archivo 800, 125% width, 19px. Right: "What we build", "Process", "Projects" (Manrope 500, 14px, gaps `clamp(20px, 2.7vw, 38px)`), anchors to the sections, with a 1px underline that grows from the left on hover.
- White over the films (with a soft `0 1px 12px rgba(10,30,70,.25)` text-shadow); it turns navy (0.35 s) while the "What we build" section or anything below it is under the header, and back to white over the footer.
- Below 640px: 64px tall, logo 16px, links 12.5px with 16px gaps, "What we build" hidden.

## 4. The film section

- A track `900vh` tall holding a sticky stage `100svh` tall, `overflow: hidden`, background `#6f9ad8` while frames load.
- In the stage, all `position: absolute; inset: 0; width/height 100%; object-fit: cover`: the canvas (sized to the sharp frame width, 1920 or 1280, at the film's ratio 1914/1080), `k5.jpg`, the title, `tower.webp`.
- Smooth the scroll: `shown += (target − shown) × (1 − 0.0008^dt)` each frame (dt in seconds), where `target` is the track's scroll progress 0–1. Use plain linear progress inside each part below.

| Track progress | What happens |
|---|---|
| 0 – 0.60 | Film 1: frame = progress × 180 (blend the two neighbouring frames by the fraction) |
| 0.60 – 0.625 | `k5.jpg` and `tower.webp` fade in over the last frame |
| 0.635 – 0.70 | The title comes in: opacity 0→1, blur 16px→0, `translateX(−7vw → 0)`, scale 1.06→1 |
| 0.70 – 0.745 | Hold: tower in front of the word |
| 0.745 – 0.785 | The title leaves: opacity →0, blur →16px, `translateX(0 → 7vw)`, scale →1.06 |
| 0.775 – 0.80 | `k5.jpg` and the tower fade out (film 2 starts on the same picture) |
| 0.80 – 1 | Film 2: frame = 181 + progress × 60 |

All in-out curves are smoothstep.

- **Title:** "NORDHAVEN", Archivo 900, 125% width, white, `clamp(46px, 11.6vw, 230px)`, line-height 0.9, letter-spacing −0.01em, centred on one line, its centre at 33% of the stage height (30% below 640px).
- **Scroll hint:** bottom centre, 26px up: "SCROLL" (Manrope 700, 11px, letter-spacing 0.32em, white) above a 1px × 34px white line that grows down and fades in a 1.8 s loop. Visible at the very top (fades out between 1% and 4% of the track) and again during the hold (in 0.66–0.70, out 0.75–0.78).
- The film paints only while the track is on screen.

## 5. What we build (truck and bricks)

A track `340vh` tall with a sticky stage `100svh` tall, `overflow: hidden`, background `wall.jpg`.

**Copy**, absolute, left and right at `--pad`, top `clamp(96px, 16.5vh, 140px)`, a flex row with the text on the left and the icon tabs on the right (column below 1180px):
- Eyebrow "Our expertise".
- `<h2>`: "Construction&nbsp;&" / line break / "Development". Size `clamp(30px, 4.4vw, 78px)` (6.2vw, max 64px, below 1180px).
- Lede: "Timber-framed homes, workplaces and public buildings for the northern waterfront, built to stand for a century." Manrope, `clamp(15px, 1.25vw, 18px)`, muted, max 34em.
- Three tabs: Residential (house), Commercial (office block), Public (three people). 28px line icons, stroke `#2f5fc4` 1.3, round caps, label 15px navy below, each `clamp(110px, 11.2vw, 162px)` wide, separated by 1px hairlines.

**Ground**, at the bottom of the stage:
- The road: `clamp(72px, 15vh, 132px)` tall (72px below 640px), dark asphalt (`radial-gradient(120% 140% at 50% 0%, #3b3e45, #2a2c31 70%)`, a 14px dark shadow at its top edge, a faint 5px dot texture), and a dashed white centre line at 46% of its height (4px tall, 40px dashes, 48px gaps).
- The truck box: `clamp(230px, 23vw, 420px)` wide (46vw below 640px), its bottom at `road height − 0.9vw`, `left: 0`, moved with `translate3d`.
- `what-we-build.webp`: 92vw wide, 4vw from each side, bottom at `road height − 0.35vw`, starts at opacity 0.
- A full-stage canvas on top for the bricks (device pixel ratio up to 2).

**Timeline** (section progress q, 0–1, smoothed like the film):

| q | Truck |
|---|---|
| 0 – 0.20 | Drives in from the right edge (x = stage width + 30px) to x = 6% of the width (3% below 640px), ease-out cubic, tiny ±0.8px bounce |
| 0.20 – 0.31 | The bed rotates 0 → 42° about its rear hinge; a grey hydraulic ram (SVG line in the truck's 2386 × 1149 coordinates, from 760,735 to the point 1000,690 of the bed rotated about 2330,700, stroke `#9ba0a8`, width 26, round caps) appears while the bed is up |
| 0.255 – 0.415 | Bricks pour from the rear of the bed onto a heap behind the truck, bottom layer first |
| 0.42 – 0.49 | The bed comes back down |
| 0.48 – 0.60 | The truck drives off to the left (ease-in cubic) |

**Bricks:**
- When the words image loads, draw it on a small offscreen canvas and sample a grid over the words' box: 76 columns (62 below 1100px, 44 below 640px), cell height = 0.46 × cell width. Each cell whose centre alpha is above 170 becomes one brick, with that pixel's colour and that cell as its target.
- Each brick also gets a place in the heap (a mound behind the truck's hinge: centre 0.16 truck widths behind it, 0.62 truck widths wide, 0.34 truck heights tall, `h = random^1.7` up the mound and narrower toward the top), a random spin and tilt. Use a seeded random so the heap is the same every time.
- Pour: brick i (sorted by height in the heap) starts at q = 0.255 + 0.16 × i/N and falls in 0.03 from the bed's rear corner to its heap place, the fall eased by t².
- Fly: each brick leaves the heap at q = 0.55 + 0.16 × (its column / columns) + random × 0.07 (left letters first) and takes 0.085 to reach its target along a quadratic curve whose middle is 18–34% of the stage height above the higher end, spinning to 0, ease-out cubic.
- Draw each brick as a rectangle 0.94 × 0.84 of its cell in its colour, a darker band on its lower 22% (`rgba(60,20,10,.28)`) and a light band on its top 16% (`rgba(255,220,190,.16)`).
- At q 0.80–0.88 the words image fades in, at q 0.85–0.90 the brick canvas fades out.

**Copy reveal:** eyebrow, heading, lede, then each tab, fade and rise 18px, item i over q = 0.60 + 0.03i to 0.70 + 0.03i.

## 6. Process

Cream section, top hairline, padding about 150px top and 130px bottom, max width 1600px.
- Eyebrow "Process", heading "From bare ground" / "to keys in hand".
- Four columns under a hairline, hairlines between them: number (Archivo 800, 13px, blue), title (Archivo 800, 125%, 22px, uppercase, 44px below the number), text (15px, muted):
  - 01 **Survey**: "Soil, tide lines, wind and sun. We read the site for a season before we draw a single wall."
  - 02 **Design**: "Architects and engineers in one room, with the timber mill on the phone. Every beam is sized before it is cut."
  - 03 **Build**: "Prefabricated glulam frames go up a floor a week. Quiet, dry sites, and far fewer trucks on your street."
  - 04 **Hand over**: "We stay for ten years of checks after the keys change hands, because we plan to be here for the next hundred."
- Two columns below 900px, one below 640px.

## 7. Projects

Section on cream 2 (`#ebdfd0`).
- Eyebrow "Projects", heading "Built on" / "the waterfront", and on the right (bottom-aligned) "Forty-two buildings since 1998, every one of them still standing, still lived in and still ours to look after."
- Three cards: picture at 4:5, 3px radius, zoom 1.04 on hover (0.9 s); a meta row (12.5px uppercase, letter-spacing 0.08em, muted, space-between); title (Archivo 800, 125%, 24px, uppercase); one line of text.
  - `project-tower.jpg`: "Residential · 2025" / "15 floors"; **Havnetårnet**; "112 apartments in a glulam frame, the tallest timber building on the fjord."
  - `project-street.jpg`: "Commercial · 2024" / "1.2 km"; **Strandgata**; "A new high street of shops, cafés and studios over two floors of workplaces."
  - `project-district.jpg`: "Public · 2023" / "9 buildings"; **Elvebredden**; "A school, a library and a swimming hall set around a park on the old docks."
- Two cards (third hidden) below 900px, one column below 640px.
- Process steps and cards fade and rise 26px when they enter the screen (IntersectionObserver, 0.9 s, staggered 0.1 s).

## 8. Footer

Navy background.
- "Have a site by the water?" then the email `hello@nordhaven.example` in `#9db8f2` with a faint underline (Archivo 800, 125% width, `clamp(22px, 2.4vw, 34px)`, white).
- On the right, three small columns: Office "Kaigata 14, N-0150 Oslo"; Call "+47 22 00 00 00"; Follow "LinkedIn", "Instagram".
- Then a huge "NORDHAVEN" in Archivo 900, 125% width, 11.2vw, white at 7% opacity, on one line.
- A bottom row: "© 2026 Nordhaven Bygg AS" and "Back to top ↑".

## 9. Details

- `prefers-reduced-motion`: no easing on the scroll, no blur or slide on the title, no hint loop; the film and the bricks still follow the scroll.
- No horizontal scroll at any width. Check 1440 × 900, 1200 × 800, 1024 × 768 and 390 × 844.
- Page title "Nordhaven — Construction & Development"; an inline SVG favicon (navy rounded square with a white N).
