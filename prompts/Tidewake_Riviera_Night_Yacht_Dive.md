Build the one-page site of **Tidewake®**, a private yacht charter on the French Riviera, at night ("Yachts, delivered anywhere on the coast"). The whole page is dark navy. The top of the page is one aerial film the visitor scrubs by scrolling: high above a glittering coastal town and its harbour at night, the camera dives past a lighthouse on a rocky point, levels out behind a white superyacht cruising out with its wake, runs low alongside the hull, then rises onto the flybridge and settles behind a man at the helm with the harbour lights ahead. Over the film, a huge "SAIL THE RIVIERA NIGHT" hero, then four chapters of copy that scroll up normally while the film plays underneath, and an "ALTITUDE" readout bottom left that counts down from 342 M as the camera dives. A short contact footer closes the page.

Plain HTML, CSS and vanilla JS, no libraries, no build step: one `requestAnimationFrame` loop, a `position: sticky` stage, one `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`, `assets/favicon.svg` (a small cream wave-and-hull mark on navy).

## 1. Assets (hosted, use these URLs as they are)

Base: `https://movento.dev/prompt-assets/tidewake/`

**The film** is 181 still frames (12 per second of a 15-second, 16:9 film). The page never plays a video: it loads the stills and draws them on a canvas. Every frame `NNN` (`000` to `180`, three digits) exists in two sizes:

```
light (scrubbing, 960 × 540, ~61 KB):   https://movento.dev/prompt-assets/tidewake/assets/frames/s/NNN.jpg
sharp (at rest, 1920 × 1080, ~200 KB):  https://movento.dev/prompt-assets/tidewake/assets/frames/l/NNN.jpg
```

Frame `i` is the picture at `i / 12` seconds. What the film shows:

| Frame | Seconds | Picture |
|---|---|---|
| **0** | 0 | Full night, very high above a Riviera town wrapped around a curved, lit marina (upper half and right), dark hills with lights behind, a small white lighthouse on a rocky granite point at the lower centre, dark navy sea on the left |
| 0 – 36 | 0 – 3 | Slow descent, then a steep dive towards the lighthouse |
| **36** | 3 | The lighthouse big and close in the centre, lantern glowing, the harbour curving away behind it |
| 36 – 72 | 3 – 6 | The lantern sweeps past (about 3.5 s), the camera goes out over the dark sea, a white superyacht slides in from the left |
| **72** | 6 | Three-quarter rear view of the white superyacht cruising away to the right, a wide white wake, the lit town along the top; the left 45% is dark water |
| 72 – 102 | 6 – 8.5 | The camera catches the stern and swings alongside the hull |
| **102** | 8.5 | Low alongside the glossy white hull (right half, lit portholes and windows, deck lights), a bow wave spraying white at the lower left, coast lights far away |
| **120** | 10 | Still alongside, closer to the bow, the wave spraying |
| 120 – 144 | 10 – 12 | The camera rises over the side rail onto the flybridge |
| **180** | 15 | Behind a man in a navy sweater at the chrome helm wheel (right third), glowing navigation screens, a cream leather seat bottom right, the wake running straight back to the glittering harbour |

The six bold rows are the anchor pictures: `STOPS = [0, 0.2, 0.4, 0.567, 0.667, 1]` in film progress (frame / 180).

**Fonts** (self-host with `@font-face`, `font-display: swap`, latin variable woff2):
- `https://movento.dev/prompt-assets/tidewake/fonts/inter-tight-var.woff2`: Inter Tight, declare `font-weight: 700 900`.
- `https://movento.dev/prompt-assets/tidewake/fonts/inter-var.woff2`: Inter, declare `font-weight: 400 700`.

Preload both fonts and frame `s/000.jpg`.

## 2. Look

| Token | Value | Use |
|---|---|---|
| `--navy` | `#07101d` | page, stage and footer background; text on cream buttons |
| `--cream` | `#f4f0e9` | headlines, logo, nav, solid buttons |
| `--text` | `#e9e5de` | paragraphs |
| `--dim` | `#bdb7ad` | the second (greyed) line of every chapter headline |
| `--sand` | `#d8ccb6` | "YACHTS, DELIVERED", list items and their dots, footer labels |
| `--year` | `#e7dcc9` | "Y26" |
| `--line` | `rgba(244,240,233,.16)` | footer hairlines |

- **Display:** Inter Tight 900, uppercase, letter-spacing −0.055em, line-height 0.88–0.9, `margin-left: −0.04em` so the letters line up with the text below. It reads as a heavy condensed grotesque.
- **Text:** Inter 16.5px / 1.55. **Labels** (nav, eyebrows, list items, altitude label): Inter weight 650, uppercase, 12.5–14px, letter-spacing about 0.
- **Side padding** `--pad: clamp(20px, 2.95vw, 56px)` (42px at 1440).
- **Buttons:** 49px tall, radius 4px, padding 0 26px, Inter 700 14.5px uppercase. `.btn--solid`: cream with navy text, white on hover. `.btn--line`: 1px border `rgba(244,240,233,.7)`, cream text, fills cream with navy text on hover. Pressed: scale 0.97. Focus ring: 2px cream, offset 3px.

## 3. Header (fixed, transparent, above everything)

Two states, crossfaded over 0.35s (opacity plus 6–8px of vertical travel):

- **At the top of the page** (`scrollY ≤ 24`):
  - Left, 30px from the top: the logo "TIDEWAKE" + a small "®" (`<sup>`, 0.42em, raised), Inter Tight 800, 21px, letter-spacing −0.035em. 18px under it the links **About, Fleet, Process, Contact** (Inter 650, 13.5px, uppercase, 37px apart).
  - Right: two lines right-aligned, Inter 650 16px uppercase, "YACHTS, DELIVERED" in sand over "ANYWHERE ON THE COAST" in white; 20px under them a solid **RESERVE** button, 210 × 49px, 15px text.
- **Once scrolled:** the links under the logo and the right-hand block fade out, and the same four links fade in at the top right, in line with the logo. A soft gradient (`rgba(5,11,21,.55)` → 0, 110px tall) fades in behind the header so it stays readable over the film. Hidden links get `tabindex="-1"` and no pointer events.
- **Links:** each has a 1px underline that grows from the left on hover; **Contact** keeps its underline all the time. About → the footer's about block, Fleet → chapter 01, Process → chapter 02, Contact and every Reserve button → the footer. Fleet and Process scroll to the chapter's resting point (see § 4). Every scroll is smooth.

## 4. The film (`<section id="track">`)

The section holds a sticky **stage** (`top: 0; height: 100svh; overflow: hidden; background: --navy`) and, after it, a **flow** column with `margin-top: −100svh` and `z-index: 2`, so the copy scrolls normally over the pinned film. The track is exactly as tall as the flow; when the flow ends, the stage unpins and the footer scrolls up over it.

**Stage:** the canvas (full size, `object-fit: cover`), a shade, and the altitude readout.
- Shade: `linear-gradient(90deg, rgba(5,11,21,.62) 0%, rgba(5,11,21,.34) 32%, transparent 58%)` plus `linear-gradient(rgba(5,11,21,.45) 0%, transparent 18%, transparent 72%, rgba(5,11,21,.45) 100%)`.
- Altitude, bottom left (`left: pad; bottom: clamp(28px, 4.6vh, 44px)`): "ALTITUDE" (Inter 650, 12.5px) over the number + "M" in Inter Tight 800, `clamp(34px, 2.9vw, 44px)`, tabular figures, e.g. "342M".

**Flow, top to bottom** (each block is an anchor, numbered 0–5):

0. **Hero**, `100svh`, content aligned to the bottom (padding-bottom `clamp(28px, 5vh, 44px)`), space-between:
   - Left, the only `h1`: "SAIL THE / RIVIERA / NIGHT" (three lines), `clamp(56px, 7.75vw, 150px)`, cream.
   - Right, on the same baseline: "Y26" in Inter Tight 900, `clamp(48px, 7.3vw, 140px)`, line-height 0.8, colour `--year`.
1. **The dive:** an empty spacer, 95vh, no copy.
2. **Chapter 01**, then 3. **Chapter 02**, 4. **Chapter 03**: each `min-height: 135vh`, the copy vertically centred, left-aligned at the side padding, max-width 720px.
5. **Chapter 04**: exactly `100svh` tall, the copy at the top with `padding-top: clamp(140px, 21vh, 220px)`. When the track ends, this is the resting state.

Each chapter's copy: an eyebrow (Inter 650 14px, cream, `[0N]` then two spaces then the name, 20px under it the headline), the `h2` in two lines, `clamp(44px, 5.5vw, 104px)`, the first line cream and the second in `--dim`; then the paragraph (30px above, max 430px wide, a soft `0 1px 18px rgba(5,11,21,.5)` text-shadow).

| # | Eyebrow | Headline (line 1 / greyed line 2) | Paragraph | Extra |
|---|---|---|---|---|
| 01 | [01]  THE FLEET | FORTY YACHTS. / ONE COASTLINE. | An exclusive fleet across the Riviera, from sleek day cruisers to full superyachts — delivered, crewed, and managed end-to-end by Tidewake. | A list 30px below, 13px between items, each item Inter 650 14px uppercase in sand with a 5px sand dot: "Curated fleet · 40 yachts", "Full crew & concierge", "Delivery to any marina" |
| 02 | [02]  DELIVERY | AT YOUR PIER / IN SIXTY MINUTES. | Name the marina and the hour. Your yacht arrives fuelled, provisioned and crewed, with the captain already on board. | — |
| 03 | [03]  THE CRUISE | NOTHING BETWEEN / YOU AND THE SEA. | No queues, no shared decks, no timetable. Just the hull, the wake and the lights of the coast sliding past. | — |
| 04 | [04]  THE CHARTER | YOUR HELM / IS WAITING. | Take the wheel yourself or leave it to the captain. Night charters from four hours to four weeks. | Two buttons 30px below, 14px apart, at least 182px wide: solid "RESERVE A YACHT" (→ footer) and outlined "VIEW THE FLEET" (→ chapter 01) |

**Copy fade.** Each frame, for the hero title, "Y26" and every chapter copy block, from its bounding box: `in = clamp((innerHeight − top) / (0.32 × innerHeight))` (always 1 for the two hero pieces), `out = clamp((bottom − 96) / (0.2 × innerHeight))`, `v = smoothstep(min(in, out))`. Apply `opacity: v` and, while it is still coming in, `translateY((1 − v) × 36px)`. So copy rises in from the bottom of the screen and fades away as it slides under the header. Hide it (`visibility: hidden`) under 0.01.

**Anchors → film.** Measure on load and resize (offsets inside the flow equal offsets inside the track):
- `A[0] = 0`.
- `A[k]` for the spacer and chapters 01–03 = (centre of the block's copy, or of the spacer) − 0.45 × `innerHeight`, so the copy rests a little above the middle of the screen.
- `A[5] = track.offsetHeight − innerHeight` (the end of the track).

For a scroll offset `s` inside the track, find `k` with `A[k] ≤ s < A[k+1]`, `t = (s − A[k]) / (A[k+1] − A[k])`, `u = k + t`. The film position is `STOPS[k] + (STOPS[k+1] − STOPS[k]) × glide(t)` with `glide(t) = 0.3 t + 0.7 easeInOutCubic(t)`: the film slows almost to a stop on each anchor picture, where the copy is readable, but never freezes.

**Altitude readout.** Interpolate (same `glide`) through these `[u, metres]` pairs: `[0, 342], [1, 89], [2, 14], [3, 9], [4, 15], [4.5, 10], [5, 11]`, rounded to whole metres. Its opacity is `smoothstep(0.3 × innerHeight, 0.7 × innerHeight, s) × (1 − smoothstep(4.82, 4.99, u))`: it appears as the hero leaves and fades out as chapter 04 settles.

**Engine.**
- Progress: each frame, `target = clamp(scrollY − trackTop, 0, A[5])`, eased `shown += (target − shown) × (1 − exp(−dt × 7))` with `dt` capped at 0.05s; snap when within 0.5px.
- The canvas is 1920 × 1080 (1280 × 720 when the shorter screen side is under 600px).
- Loading never blocks: frame 0 first, then the anchor frames (0, 36, 72, 102, 120, 180), then every 16th, 8th, 4th, 2nd frame, then the rest, six downloads at a time.
- While moving: if both light frames around `position = film × 180` are loaded, draw the lower one, then the upper one with `globalAlpha` = the fraction (so 12 frames a second read as smooth); otherwise draw the nearest loaded frame and keep trying.
- At rest (`|target − shown| < 1.5px`): snap to the nearest whole frame; after 120ms there, fetch its sharp version and fade it in over 0.3s on top. Keep the last 16 sharp frames.

## 5. Footer (`#contact`)

Navy, a hairline on top, padding `clamp(80px, 11vw, 150px) pad 36px`. Two columns (`1.25fr 1fr`, gap `clamp(40px, 7vw, 120px)`):
- **Left** (`#about`): the eyebrow "[05]  CONTACT", then in Inter Tight 800, `clamp(28px, 2.7vw, 42px)`, uppercase, max 20ch: "Tidewake is a private yacht charter on the Riviera, after dark. Tell us the marina and the hour; we bring the boat."
- **Right:** a list of three rows, each with a hairline on top (and one under the last): a 140px sand label, then the value in 15.5px:
  - Reservations: "helm@tidewake.example" (`mailto:`) / "+33 4 93 00 01 26" (`tel:`), both with a faint underline that brightens on hover.
  - Harbours: "Monaco · Antibes · Cannes / Saint-Tropez · Villefranche".
  - Hours: "Departures 18:00 – 04:00 / Desk open every day".

A base row `clamp(70px, 9vw, 130px)` lower, Inter 600 12.5px uppercase at 55% cream: the logo (18px), "Yachts, delivered anywhere on the coast. © 2026", and "Back to the top ↑" (→ the hero).

## 6. Small screens

**Up to 1023px:** nav gap 26px; the footer columns stack.

**Up to 760px:**
- **Header:** the logo (19px) and a small solid "RESERVE" button (38px tall, 12.5px text) stay in both states; the links and the tagline are hidden.
- **Shade:** `linear-gradient(rgba(5,11,21,.5) 0%, rgba(5,11,21,.12) 24%, rgba(5,11,21,.42) 50%, rgba(5,11,21,.82) 100%)` plus a light left gradient.
- **Hero:** the title `clamp(50px, 15.5vw, 76px)` 96px from the bottom; "Y26" (46px) bottom right.
- **Chapters:** `min-height: 120vh`; chapter 04 back to `100svh` with its copy 108px from the top. Headlines `clamp(30px, 10vw, 52px)` (so "NOTHING BETWEEN" fits on one line at 390px), eyebrows 12.5px, paragraphs 15px, list items 12.5px, buttons 44px tall.
- **Anchors:** on phones (shorter side under 600px) the chapter copy rests with its centre at 60% of the screen height instead of 45%.
- **Film crop:** when the screen is portrait, the canvas follows the subject with `object-position: X% 50%`, X interpolated (same `glide`, by `u`) through `FOCUS = [50, 55, 70, 64, 66, 72]`: lighthouse, lighthouse, yacht, hull, hull, the man at the helm.
- **Altitude:** 24px from the bottom, number 30px.
- **Footer:** list labels above their values; base row stacked.

## 7. Details

- A "Skip the film" link (→ `#contact`) as the first focusable element, visible on focus.
- The stage is decorative (`aria-hidden`): all copy is real text, a single `h1`, chapters are `article`s with `h2`.
- Links to the footer (`#contact`, `#about`) also move keyboard focus there as they scroll.
- `prefers-reduced-motion`: no scroll easing, no travel on the copy (opacity only), the sharp frame swaps in without a fade, no CSS transitions.
- No horizontal scroll at any width.

## 8. Checks

- **At the top:** the town and the small lighthouse, "SAIL THE RIVIERA NIGHT" bottom left, "Y26" bottom right, links under the logo, tagline and RESERVE top right.
- **First scroll:** the hero slides up, the header links jump to the top right, and "ALTITUDE" appears bottom left, counting down from about 342 M while the camera dives onto the lighthouse (89 M on it).
- **Chapter 01** rests on the yacht and its wake (14 M), **02** alongside the hull (9 M), **03** on the bow wave (15 M), **04** behind the man at the helm with the buttons (11 M, then the readout fades).
- **Scrolling slowly both ways:** the film moves smoothly and slows on each anchor picture while its copy is in the middle of the screen.
- **Stopping anywhere:** the picture sharpens within half a second and one `frames/l/NNN.jpg` request appears.
- **After chapter 04:** the film unpins and the contact footer scrolls up.
- **Phone, 390 × 844:** full-screen film following the subject, copy readable over the darker lower half, no horizontal scroll.
- **Errors:** none in the console, and every frame request returns 200.
