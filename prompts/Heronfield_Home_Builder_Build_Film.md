Build the website of **Heronfield**, a custom home builder on the Eastern Shore of Maryland that builds one house at a time on waterfront lots. The first part of the page is a film the visitor scrubs by scrolling: one fixed aerial view of a riverside lot at golden hour, on which a white modern farmhouse is built from bare ground to lights on (staked lot, basement dig, black-sealed foundation, timber frame, green sheathing, finished board-and-batten house, then the same house at blue hour with every window lit). Each stage of the build gets a serif caption. Then the rooms of the finished house stack over each other as you scroll, then the house in numbers, an aerial map of the neighbourhood with clickable lots, and a dark reservation section ("Hold Lot 7 while you decide.") with a working form. Desktop-first and fully designed for phones: the people who buy this kind of site are home builders who will open it on their phone first.

Plain HTML, CSS and vanilla JS, no libraries, no build step: one `requestAnimationFrame` loop, a `position: sticky` stage, one `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`, `assets/favicon.svg`.

## 1. Assets (hosted, use these URLs as they are)

Base: `https://movento.dev/prompt-assets/heronfield/assets/`

**The film** is 248 still frames (12 per second of a 20.7 s, 16:9 film, 1914 × 1080). The page never plays a video: it loads the stills and draws them on a canvas. Every frame `NNN` (`000` to `247`, three digits) exists in two sizes:

```
light (scrubbing, 960 × 542, ~90 KB):  <base>frames/s/NNN.webp
sharp (at rest, 1920 × 1084, ~330 KB): <base>frames/l/NNN.webp
```

What the film shows, by frame: 0–9 the empty mown lot (river behind, pines on the left, two tall pines and a mossy oak on the right, a gravel track bottom right, low sun from the left), 10–24 dissolve to the staked lot, **28** staked and fenced (string lines, orange tree fence around the oak), **56** a deep basement pit with a yellow excavator, **84** concrete foundation walls coated black, **132** the full timber frame, **172** green sheathing and black roof, **207** the finished white board-and-batten farmhouse with black windows and a gravel drive, then dusk falls and **247** is the house at blue hour with every window lit and path lights along the drive. The whole film as one file (for reference only, the page does not use it): `<base>film.mp4`.

**Photos** (each in two widths: `-2400.webp` for desktop, `-1280.webp` under 900px through `<picture><source media="(max-width: 900px)">`):

| File | What it is |
|---|---|
| `img/porch-*.webp` | Front porch at dusk: cedar posts and ceiling, black steel glass doors, two lit lanterns, hydrangeas |
| `img/kitchen-*.webp` | White oak island with green soapstone top, rush stools, glass wall onto the river at sunset |
| `img/great-*.webp` | Vaulted great room, dark timber trusses, whitewashed brick fireplace lit, tall windows on the river |
| `img/dining-*.webp` | Walnut table for eight, brass linear chandelier, open slider onto the deck and a dock |
| `img/bedroom-*.webp` | Primary bedroom, three tall black windows with linen curtains, river at sunrise |
| `img/aerial-*.webp` | High aerial of the neighbourhood: a wooded peninsula between two rivers, white farmhouses with docks, a pavilion and a long pier, sunset (1280 × 724 ratio) |
| `img/dusk-*.webp` | The finished house at blue hour, windows lit (background of the reservation section) |
| `img/house-1280.webp` | The finished house at golden hour (use as `og:image`) |

**Fonts** (self-host with `@font-face`, `font-display: swap`):
`<base>fonts/newsreader-var.woff2` (Newsreader, weights 300–600, normal), `<base>fonts/newsreader-italic-var.woff2` (italic, 300–500), `<base>fonts/hanken-grotesk-var.woff2` (Hanken Grotesk 400–600), `<base>fonts/plex-mono-400.woff2` and `<base>fonts/plex-mono-500.woff2` (IBM Plex Mono). Preload the Newsreader normal file and frame `s/000.webp`.

## 2. Look

| Token | Value | Use |
|---|---|---|
| `--ink` | `#121813` | page background, film stage, dark sections, footer |
| `--ink-2` | `#1b231d` | success panel of the form |
| `--paper` | `#f1e9da` | light sections (spec, land) |
| `--paper-2` | `#e6dac4` | map placeholder |
| `--text` | `#1a1f1b` | text on paper |
| `--muted` | `#5d6459` | secondary text on paper |
| `--clay` | `#8d5527` | italic words in headlines on paper |
| `--gold` / `--gold-2` | `#dca55c` / `#e8b874` | main button, italic words on dark; hover |
| `--cream` | `#fbf6ec` | text on film, photos and ink |
| `--line` / `--line-light` | `rgba(26,31,27,.16)` / `rgba(251,246,236,.22)` | hairlines on paper / on dark |

- Headlines: Newsreader weight 330–340, letter-spacing −0.028 to −0.03em, line-height 0.95–1; one phrase in italic weight 300 (`<em>`). Text: Hanken Grotesk 16px/1.6. Labels: `.mono` = IBM Plex Mono 11px, uppercase, letter-spacing 0.12em.
- Gutter `--gutter: clamp(20px, 5.2vw, 88px)`; content width `min(1360px, 100% − 2 × gutter)`. Header height `--head: 72px` (62px under 700px).
- Buttons are pills 46px tall, mono 11px uppercase: `.btn--light` (cream on ink text), `.btn--ghost` (cream outline over a 15% ink glass with 6px backdrop blur), `.btn--gold` (gold, full width, 52px). `:active` scales to 0.97. Focus ring: 2px gold.
- Text over the film and the photos gets `text-shadow: 0 1px 24px rgba(10,14,11,.35)`.

## 3. Fixed chrome

- **Header** (fixed, 72px, padding = gutter): left, a small heron silhouette (inline SVG, 30px, `currentColor`), "Heronfield" in Newsreader 23px and under it, in mono 9.5px at 72% opacity, "Custom homes · Eastern Shore, MD". Right: links "Homes" (→ `#inside`), "The build" (→ `#build`), "The land" (→ `#land`) and an outlined pill "Reserve a lot" (→ `#reserve`; fills cream on hover). Over the film and photos the header is transparent with cream text and a soft dark gradient behind it (`rgba(10,14,11,.55)` → 0, extending 40px below). When the middle of the header sits over a `.paper` section, add `.is-paper`: text `--text`, background `rgba(241,233,218,.86)` with a 14px backdrop blur and a hairline under it. Under 1100px only the "Reserve a lot" pill stays; under 700px the sub-line goes too.
- **Watch button** (fixed bottom right, 44px pill, ink glass with a cream hairline): a 22px cream circle with "▶", then "Watch it get built". It fades out once the film track has scrolled away (track bottom above 60% of the viewport) unless it is playing.
- **Phone bar** (only under 700px, fixed at the bottom, ink glass, safe-area padding): two pills, "Call" (`tel:+14105550147`, outlined) and "Reserve a lot" (gold, 1.6× wider). The watch button then sits 82px from the bottom.

## 4. Part one: the build (`<section id="build" class="track">`, 1100vh tall)

A sticky stage (`top: 0; height: 100svh; overflow: hidden; background: --ink`) holding the canvas (`object-fit: cover`, full size), a shade (bottom gradient from `rgba(10,14,11,.62)` to 0 at 52%, plus a left gradient from .38 to 0 at 46%), the copy, a stage rail and a day meter.

**Timing.** Track progress `p` = 0 → 1. The first 8.5% holds on frame 0 (the intro, then the first caption), the last 4% holds on the last frame; in between the film plays linearly: `position = clamp((p − 0.085) / 0.875) × 247`. Stage keyframes `STAGES = [0, 28, 56, 84, 132, 172, 207, 247]`, build days `DAYS = [0, 21, 34, 52, 78, 104, 196, 214]`. `progressAt(frame) = 0.085 + frame / 247 × 0.875`.

**Copy.** All blocks sit at `left: gutter; bottom: clamp(36px, 11vh, 120px)`, max-width 560px (intro 760px). Visibility `v = smoothstep(inFrom, inTo, p) × (1 − smoothstep(outFrom, outTo, p))`, applied as opacity, up to 8px of blur, and 22px of rise when coming in (16px of lift when leaving).

| Block | in | out | Content |
|---|---|---|---|
| Intro | always | 0.018 → 0.036 | eyebrow "Lot 7 · Heron Neck Road · Queen Anne’s County"; `h1` (clamp(3rem, 6.6vw, 7rem)) "A house on the water," / *"built start to finish."*; lede (17px, max 470px): "We build one custom home at a time on Maryland’s Eastern Shore. Scroll at your own pace and watch Lot 7 go from bare ground to lights on, or press Watch."; buttons "▶ Watch it get built" (light) and "Reserve a lot" (ghost). |
| Stage 1 | 0.04 → 0.058 | progressAt(10) → progressAt(18) | "01 / 08 · Day 0" / **Bare ground at golden hour.** / "Two acres of mown field, 340 feet of shoreline and an oak older than the county road. We walk every lot at this hour before we draw a line." |
| Stages 2–8 | progressAt(k − 14) → progressAt(k − 4) | progressAt(next − 18) → progressAt(next − 10); the last never leaves | see below, `k` = the stage keyframe |

Stage captions (eyebrow / `h2` / paragraph; `h2` is clamp(2.5rem, 4.8vw, 4.9rem)):
2. "02 / 08 · Day 21" / **Staked, fenced, permitted.** / "Batter boards and string lines set the corners. Silt fence on the low side, a tree fence around the oak, a stone entrance off the road."
3. "03 / 08 · Day 34" / **A nine-foot basement dig.** / "Down to firm sand, checked by the engineer before a single form goes in. The spoil stays on site for the grading."
4. "04 / 08 · Day 52" / **Poured walls, sealed black.** / "Ten-inch concrete walls on a footing drain, then a full waterproof membrane. This close to the river, the basement stays dry for good."
5. "05 / 08 · Day 78" / **2×6 walls, sixteen inches apart.** / "Thicker walls hold more insulation and stand up to the wind off the water. Every wall is framed on site by our own carpenters."
6. "06 / 08 · Day 104" / **Sheathed, roofed, closed in.** / "Taped structural panels, windows and roof underlayment in one week. From here on, the weather stays outside."
7. "07 / 08 · Day 196" / **Board and batten and stone.** / "White cedar siding, a standing-seam roof, a fieldstone base from a quarry forty miles up the road."
8. "08 / 08 · Day 214" / **Lights on. Welcome home.** / "Seven months from permit to keys, on one fixed price signed before we dig." + light button "Step inside ↓" (→ `#inside`).

**Rail** (right edge, vertically centred, hidden under 900px): eight buttons 140 × 26px, each a 14px cream hairline at 55% opacity with a mono 10px label to its left (Land, Stake, Dig, Pour, Frame, Close in, Finish, Lights) that only shows on hover or for the current stage; the current hairline grows to 38px at full opacity. Current stage = the last keyframe the film is within 6 frames of. Clicking smooth-scrolls to `progressAt(keyframe)`.

**Day meter** (right, `bottom: clamp(92px, 12vh, 124px)`, mono 10.5px): "Day **NNN** of 214" (three digits, tabular) above a 180px hairline that fills left to right with the film. The day is interpolated linearly between `DAYS` at the `STAGES` keyframes.

**Engine.**
- Progress each frame: `target = clamp(−track.getBoundingClientRect().top / (track.offsetHeight − innerHeight))`, eased `shown += (target − shown) × (1 − exp(−dt × 7))`, `dt` capped at 0.05s (no easing while Watch plays or with reduced motion).
- Canvas is 1920 × 1080 (1280 × 720 when the shorter screen side is under 600px). Loading never blocks: frame 0 first, then the eight stage keyframes, then every 16th, 8th, 4th, 2nd frame, then all, eight downloads at a time.
- While moving: if both light frames around `position` are loaded, draw the lower one, then the upper one with `globalAlpha` = the fraction (12 fps reads as smooth); otherwise draw the nearest loaded frame and keep trying.
- At rest (`|target − shown| < 0.0003`): snap to the nearest whole frame; after 140ms there, fetch its sharp version and fade it in over 0.3s over the light one. Keep the last 24 sharp frames.
- **Watch**: the page scrolls itself from wherever it is in the film (or from the top of the track if outside it) to `progressAt(247) + 0.02`, linearly, in 26 s for the whole film (proportionally less from further in). The button reads "❚❚ Pause" while playing. Any wheel, touch or key other than Tab/Enter/Space stops it.

**Phones and portrait screens** (`max-aspect-ratio: 1/1`): the film becomes a band under the header so the whole house stays in view: canvas `top: var(--head); left: 50%; width: 165vw; height: 165vw × 9/16; transform: translateX(−50%)`. The shade becomes one gradient that turns the bottom 70px of the band into solid ink; all copy moves below the band (`top: head + band + 18px`, right gutter too, no text-shadow) on the ink; the day meter sits just above the bottom of the band (bar 110px). Under 700px: intro `h1` clamp(2.5rem, 11.5vw, 3.6rem), captions clamp(2.1rem, 10vw, 3rem), paragraphs 15px, the intro eyebrow drops " · Queen Anne’s County", and the intro buttons are hidden (the fixed Watch button and the phone bar do their job).

## 5. Part two: inside (`<section id="inside">`)

Five `<article class="room">`, each `position: sticky; top: 0; height: 100svh; overflow: hidden`, so each new room slides up over the previous one. Photo `object-fit: cover`, scaled with `transform: scale(var(--k))` from origin 50% 60%. Overlays: a dark layer `rgba(10,14,11,var(--cover))` and a gradient like the film's. Caption bottom-left like the film captions; its children fade and rise 18px with `--t`.

Per room each frame: `e = clamp(1 − rect.top / innerHeight)` (0 → 1 while it slides up), `covered` = the same value for the next room. `--k = 1.1 − 0.1 e + 0.03 covered`, `--t = smoothstep(0.55, 0.95, e)`, `--cover = 0.6 × covered`.

| Photo | Eyebrow | Headline | Text |
|---|---|---|---|
| porch | Front porch | Your first night home. | A cedar ceiling, steel-and-glass doors and a hallway that lines up with the river, so the water is the first thing you see. |
| kitchen | Kitchen | Straight through to the water. | A twelve-foot white oak island and a wall of sliding glass. On Lot 7 the back of the house faces west, so the sunset lands on the counters. |
| great | Great room | A vaulted great room. | Eighteen feet to the ridge, reclaimed oak trusses and a fireplace you can actually sit by. |
| dining | Dining | Dinner with the river. | A ten-foot slider at the end of the table opens straight onto the deck and the dock. |
| bedroom | Primary suite | Wake up to the water. | The bed faces the river and the morning light. No neighbours in the view, by design. |

On phones the caption sits 96px from the bottom (above the phone bar).

## 6. The house in numbers (`.spec.paper`)

Paper section, padding clamp(96px, 14vw, 190px) top. Eyebrow "The house on Lot 7 · “The Heron” plan"; display headline (clamp(2.4rem, 5.2vw, 5.4rem), max 18ch) "Built the way we would build our own, *and priced before we dig.*" (italic in clay). Then a 4-column `<dl>` under a hairline, each cell with a right hairline: mono muted label, then a Newsreader number clamp(3rem, 6vw, 5.6rem) with a small mono unit: Living space **3,840** sq ft · Bedrooms **4** · Baths **3½** · Permit to keys **214** days (2 × 2 under 900px). Then three columns (one under 900px), Newsreader 26px titles and muted text: "One price, in writing." — "Your contract lists every allowance, from the windows to the door handles. If we go over, we pay the difference." / "One builder on site." — "The person who walks your lot on day one is the one who hands you the keys. Weekly photos and a call every Friday." / "Ten-year structural warranty." — "Foundation, framing and roof, backed by us and by a third-party insurer, transferable if you ever sell."

## 7. The land (`#land`, `.land.paper`)

Top hairline. Two columns: eyebrow "The land" + display "From the river *to your front door.*"; right, muted 17px: "Heron Neck is a wooded peninsula between two tidal rivers. Ten lots of two acres or more, each with its own deep-water dock. Tap a lot to see where it stands."

Below, a grid `1fr 330px` (one column under 1100px): the **map** (aerial photo in a box with its own 1280/724 ratio, radius 6px; 4/3.4 under 700px with `object-position: 52% 50%`) and a **lot card**.

Pins are buttons placed at `left/top` in percent of the photo, `transform: translate(−50%, −100%)`: a cream 26px pill (mono 10.5px, shadow) with a status dot and the two-digit lot number, over a 14px cream stem; the active pin turns ink with cream text. Dots: available `#4c9a5c` with a pulsing halo, held/building `--gold`, home `#9aa197`. Legend pill bottom-left of the map: Available · Held / building · Home.

| Lot | x % | y % | Status | Acres | Shore (ft) | Lot price | Faces | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | 37.1 | 54.6 | home | 2.4 | 310 | | | The first Heronfield home on the Neck, finished in 2021. |
| 2 | 33.6 | 42.2 | home | 2.2 | 280 | | | Finished in 2022. A four-bedroom with a screened porch on the water. |
| 3 | 35.9 | 33.2 | home | 2.6 | 300 | | | Finished in 2023. |
| 4 | 43.8 | 27.2 | home | 2.3 | 0 (shared dock) | | | An inland lot with a shared dock. Finished in 2023. |
| 5 | 57.8 | 21.8 | home | 3.1 | 0 | | | Finished in 2024. |
| 6 | 69.8 | 23.2 | held | 2.5 | 290 | | | Under contract. Framing starts in March. |
| 7 | 52.6 | 67.5 | open | 2.1 | 340 | $465,000 | West, over the river | The lot in the film. Flat ground, the old oak and the best sunset on the Neck. |
| 8 | 66.8 | 30.6 | held | 2.4 | 270 | | | Under construction, week 19 of 31. |
| 9 | 65.4 | 40.6 | home | 2.2 | 300 | | | Finished in 2025. |
| 10 | 60.5 | 52.8 | open | 2.8 | 260 | $420,000 | South-east, over the creek | The largest open lot, sheltered, with morning sun on the dock. |

The card (hairline border, radius 6px, `rgba(251,246,236,.55)`): mono "Heron Neck", "Lot N" in Newsreader 64px, the status with its dot, then rows (Size, Shoreline "N ft, own dock" or "Shared dock", Faces, Lot price, "Lot + The Heron: from $" lot + $1,280,000), the note, and at the bottom an ink pill "Hold Lot N →" (→ `#reserve`, also selects that lot in the form) or, for other lots, a disabled outlined pill "Sold and lived in" / "Not available". Lot 7 is selected on load.

Under the map, three columns under a hairline: "Community pier" — "Two hundred feet into deep water, with slips for visiting boats and a fish-cleaning station." / "Waterfront pavilion" — "Cedar posts, a stone fireplace and a long table for the neighbourhood oyster roast." / "Ten homes, no more" — "The peninsula is under a conservation easement. Nobody will ever build a second row."

## 8. Reserve (`#reserve`)

Dark section, padding clamp(110px, 13vw, 180px); background the dusk photo (cover) under a gradient `rgba(12,17,13,.9)` → `.72` at 45% → `.5`. Grid `1.1fr minmax(320px, 440px)` (one column under 900px).

Left: eyebrow "Step three · Reserve"; display "Hold **Lot 7** *while you decide.*" (the lot number follows the form; italic in `--gold-2`); text: "A $25,000 deposit takes the lot off the market for fourteen days. It is fully refundable in that time, held in escrow by a Maryland title company, and credited to your contract if you go ahead."; a list of three mono steps with hairlines: "01 Hold the lot", "02 Walk it with us at golden hour", "03 Sign one fixed price".

Right, a form card (radius 8px, `rgba(14,19,15,.72)` with an 18px backdrop blur, cream hairline, big soft shadow): header row "Reservation" / a blinking green dot "2 lots open"; a select of the open lots ("Lot 7 · 2.1 ac · 340 ft of shoreline", "Lot 10 · …"); rows Faces, Lot price, The Heron plan "from $1,280,000", **Deposit today $25,000** (hairline above), Refundable for 14 days; fields Full name, Email, Phone (44px, translucent, gold border on focus); gold button "Hold this lot →"; note "No payment today. We call you within one business day to set up the escrow." On submit, check name and email (red-orange border `#e38a6b` and focus on the first bad one), then cover the card with a success panel: mono green "Request received", "Lot N is held for you." in Newsreader 40px, and "Thank you, <first name>. Nobody else can reserve it until <today + 14 days, e.g. December 31>. A builder will call you within one business day to set up the escrow and a walk of the lot." Nothing is sent anywhere.

## 9. Footer

Ink, hairline on top, four columns (two under 900px, one under 700px): "Heronfield" in Newsreader 32px + "Custom homes on the water since 2009. One house at a time." / Office: "112 Bay Street, Suite 2, Chestertown, MD 21620" / Talk to a builder: "(410) 555-0147", "build@heronfield.example" / Hours: "Mon–Fri 8–5 · Sat by appointment" and a live status computed in America/New_York: green dot "Open now" or orange dot "Closed now · we call back first thing". Base row in mono 10px: "MHIC #158392 · Licensed & insured" and "© <year> Heronfield Homes".

## 10. Details

- A "Skip the film" link (→ `#inside`) as the first focusable element.
- `prefers-reduced-motion`: no easing on the film, the sharp frame appears at once, rooms do not zoom, no pulsing dots.
- Every photo below the film is `loading="lazy" decoding="async"` with a real `alt`.
