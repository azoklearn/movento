# Maren Ostrow, novelist's bookshelf hero

Give me the superdetailed exact prompt to recreate this page exactly as it is, including the correct asset URL, all elements, animations, and fonts. This is that prompt.

## What it is

Build a single-screen **novelist's bookshelf hero** for a fictional crime novelist, Maren Ostrow. Use plain HTML, CSS and vanilla JavaScript in one file, with no framework, no build step and no libraries.

The page is a near-black night-edition page (dark mode: light text on a near-black ground). Across its middle runs a long, endless shelf of worn vintage pulp paperbacks standing side by side, spine out. One paperback, the active book, is pulled out of the shelf and **turned in 3D so its illustrated front cover faces you**. It is tilted a few degrees, lifted slightly and pushed towards the viewer.

- **Changing book:** click any paperback, the arrows, a tab, scroll, drag or use the keyboard. The shelf slides, the open paperback turns back to its side view, and the new one turns out to show its front.
- **Caption:** the book's name, romanised Japanese name, Japanese name and a short third line (1971) sit under the shelf and slide up through a mask whenever the book changes.
- **Cursor:** a large custom ring cursor follows the mouse. It shrinks over the shelf and becomes a filled signal red "OPEN / 開く" disc over the active front.
- **Opening a book:** click the front, the play ring or press Enter. A sheet of paper grows out of the front, rotating from its tilt to straight, until it fills the screen. It becomes a detail page whose large artwork bleeds in like ink blots spreading on paper, while each line of text rises out of its own mask.

Everything is driven by one `requestAnimationFrame` loop plus the Web Animations API, with no CSS keyframes. There is no opacity fade anywhere; every reveal is a mask slide, a clip or a scale.

## Media: every asset URL

All 24 images come from **3 Higgsfield GPT Image 2.5 generation sheets**. Each sheet is loaded through the Higgsfield image proxy as WebP. The art is fictional, unbranded pulp-noir paperback art, with no real publishers or logos.

Never use separate image files. Each side view and front is a **rectangle cut out of one of these sheets** with CSS background cropping, using the exact pixel boxes below.

### Sheets

| Sheet id | Size (px) | Contents | URL |
|---|---|---|---|
| covers | 1744 × 2336 | all 12 covers in a 4 × 3 grid | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261202_120421_27dc164d-35e0-470c-9e1f-55d50cd9acbc.png&w=1744&q=85 |
| spines | 2688 × 1152 | 12 spines in one row (10 are used: all except Glass Staircase and A Room Above the Bakery, whose titles were misspelled) | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261202_120426_c4b331d2-1c97-49a0-a80b-b9a4e30d89d1.png&w=2688&q=85 |
| fix | 1520 × 2688 | re-drawn spines GLASS STAIRCASE (first) and A ROOM ABOVE THE BAKERY (second) | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261202_120816_168fa81d-5a1c-4c60-89ef-d7cd8a9ce846.png&w=1520&q=85 |

### Crop boxes

The boxes are in sheet pixels, as `x, y, w, h`.

- **Side views ("spines"):** a tall, narrow worn paperback spine, about 1:5.3. It has a small black-and-red ink illustration at the top, the title running vertically in a condensed serif, then "OSTROW" and a boxed "PAPERBACK" badge at the bottom. Spines alternate signal red, cream and black.
- **Fronts ("covers"):** about 1:1.8. The front of the same paperback: "A MAREN OSTROW NOVEL" at the top, a big condensed serif title, a red-and-black screen-print noir illustration with cream highlights, and a "PAPERBACK" badge bottom right.

| Item id | Spine sheet | Spine box | Cover sheet | Cover box |
|---|---|---|---|---|
| key | spines | 52, 56, 184, 1008 | covers | 40, 64, 368, 668 |
| bells | spines | 260, 56, 188, 1008 | covers | 460, 60, 388, 672 |
| platform | spines | 468, 56, 184, 1008 | covers | 900, 60, 380, 672 |
| stair | fix | 296, 40, 340, 2548 | covers | 1336, 60, 376, 672 |
| phone | spines | 884, 56, 184, 1008 | covers | 40, 812, 372, 672 |
| train | spines | 1096, 56, 184, 1008 | covers | 464, 812, 384, 676 |
| lamp | spines | 1316, 56, 188, 1008 | covers | 900, 812, 380, 676 |
| coat | spines | 1532, 56, 192, 1008 | covers | 1336, 812, 376, 676 |
| ferry | spines | 1756, 56, 196, 1008 | covers | 40, 1568, 372, 676 |
| alibi | spines | 1980, 56, 200, 1008 | covers | 464, 1572, 384, 672 |
| witness | spines | 2212, 56, 200, 1008 | covers | 900, 1572, 380, 672 |
| bakery | fix | 884, 40, 340, 2548 | covers | 1336, 1572, 376, 672 |

### How the images are used

Put the two tables into JS as `SHEET[id] = [url, W, H]` and `CROP['spine-<id>' | 'cover-<id>'] = [sheet, x, y, w, h]`.

- **Crops** are drawn as a cropped background. For a box `x, y, w, h` on a sheet of size `W × H`, set:
  - `background-image: url(sheet)`
  - `background-size: (W/w·100)% (H/h·100)%`
  - `background-position: (x/(W−w)·100)% (y/(H−h)·100)%`

  The crop is stretched to fill its face exactly, so the spine is exactly `--ws` wide and the cover exactly `--d` wide.
- **The detail artwork** is an SVG `<image>` of the cover's sheet, inside a `<g clip-path>` with a 474 × 846 rect, so the ink mask can still be applied.
  - Set the image's `href` to the sheet URL, with `x = −x·474/w`, `y = −y·846/h`, `width = W·474/w` and `height = H·846/h` (`preserveAspectRatio="none"`).
  - Only the cover's box then shows, stretched to 474 × 846 (the cover's own proportions).
- **Preloading:** preload every sheet URL as an `Image()` on start, so the first turn never shows an empty face.

## Fonts

Self-host all five. The single-file version embeds them as base64 WOFF2 data URLs.

| Family | Weight / style | Use | Source |
|---|---|---|---|
| Newsreader (variable, optical size 6–72) | 400 regular, plus 400 italic | Caption title, detail title, synopsis, italic credit line | https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400 and `ital,opsz,wght@1,6..72,400` (Latin subset) |
| Inter Tight (variable) | 500 and 600 | Every small uppercase label, tab, button, caption third line, meta line | https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600 (Latin subset) |
| Noto Sans JP | 500 | Every Japanese character in labels and names; second in the sans stack | https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500&text=… subset to exactly the characters used on the page |
| Noto Serif SC | 700 | The logo characters 玛伦·奥斯特罗 only | https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@700&text=玛伦·奥斯特罗 |

- **Sans stack:** `"Inter Tight", "Noto Sans JP", system-ui, sans-serif`.
- **Serif stack:** `"Newsreader", Georgia, serif`.
- **Japanese subset string (exact):** `玛伦·奥斯特罗年〜すべて著作抜粋を読む雪の下鍵エイダ九つ鐘静かなホームガラス階段赤い電話オテンド行き終虚ろ灯借りたコト真夜中フェリ紙アバ第二証人パ屋上部戻る閉じ開く`. Romanised names are written without macrons, so the Latin subset is enough.

## Palette and tokens

| Token | Value | Used for |
|---|---|---|
| `--paper` | `#141110` | Page background |
| `--sheet` | `#1B1715` | Detail sheet background |
| `--ink` | `#EDE6DC` | All text, borders, cursor ring |
| `--muted` | `#9B9187` | Detail meta line and italic credit |
| `--cobalt` (the accent, signal red) | `#D2372A` | Logo, tab indicator, subtitles, play ring, OPEN cursor, detail button |
| `--rule` | `rgba(237,230,220,.85)` | 1px borders of every boxed label |
| `--ease` | `cubic-bezier(.2,.8,.2,1)` | Every CSS transition and text slide |
| `--H` | `min(46vh,31vw)` on desktop, `min(60vw,40svh)` on mobile | Height of every paperback; all geometry scales from it |

Active tab text is white (`#fff`) on the accent block.

### Paper grain

A fixed, full-screen layer (`z-index 40`, `pointer-events none`) sits above the shelf and caption, under the detail sheet.
- **Pattern:** a 220 × 220 inline SVG tile, made from `feTurbulence` fractalNoise (baseFrequency `.85`, 3 octaves, stitchTiles) through an `feColorMatrix` that maps it to warm light grey `rgb(.85,.8,.74)` at alpha `.14`.
- **Blend:** `mix-blend-mode: screen` at `opacity .4`. The whole page reads as printed paper at night and the paperbacks pick up the grain too.

### Global behaviour
- `body` hides overflow and uses `user-select: none` and antialiased smoothing.
- On fine pointers (`@media (pointer:fine)`) the native cursor is hidden on html, body, buttons and links.

## Label system

- **`.lbl`:** Inter Tight 600, 10.5px, line height 1, letter-spacing `.09em`, uppercase.
- **`.box`:** inline-flex, 21px tall, 0 8px padding, 1px `--rule` border. It looks like the small boxed tags in a printed catalogue.

## Layout, top to bottom (desktop)

Everything is `position: fixed` and positioned from the centre of the viewport using `--H`, so the composition is identical at any desktop size.

### 1. Top bar

- **Bar:** 84px tall, 32px side padding, a 3-column grid `1fr auto 1fr`, items centred vertically.
- **Left:** a boxed label link "BACK / 戻る", aligned to the start, ink colour, no underline.
- **Centre, the logo:** a two-line stack centred with a 5px gap, all signal red.
  - Line 1: "玛伦·奥斯特罗" in Noto Serif SC 700, 22px, letter-spacing `.04em`.
  - Line 2: "MAREN OSTROW" in Inter Tight 600, 9px, letter-spacing `.34em`, with matching left padding so it is optically centred.
- **Right:** "NOVELS 1952年〜1988年" as a `.lbl`, aligned to the end.

### 2. Tabs

- **Position:** centred horizontally, top at `50% − H/2 − 86px`, so they float just above the shelf.
- **Buttons:** five boxed `.lbl` buttons in a row, each 23px tall with 0 11px padding and a 1px border. `margin-left: −1px` makes neighbours share one border. Labels: "All / すべて", "1950s", "1960s", "1970s", "1980s" (uppercased by the label style), with `data-dec` keys `all`, `1950`, `1960`, `1970`, `1980`. Labels never wrap.
- **Indicator:** an signal red block, absolutely positioned behind the buttons. It is the full 23px tall, and its `width` and `transform: translateX()` are set to the active tab's `offsetWidth` and `offsetLeft`. Both transition over `.6s var(--ease)`, so the block slides and stretches from tab to tab.
- **Active tab:** its text turns white via a `.45s` colour transition.
- **Which tab is active:** always the tab whose key equals the active item's `k` field. For example, The Hollow Lamp (`k: 1970`) highlights "1970s". "ALL" is never highlighted.

### 3. The shelf (3D stage)

- **Section:** full width; top at `50% − H/2 − 40px`; height `H + 80px`.
- **Perspective:** `perspective: 2200px`, `perspective-origin: 50% 50%`, `touch-action: pan-y`.
- **Stage:** a zero-size `.stage` at `left 50%; top 50%` with `transform-style: preserve-3d`, holding every paperback.
- **Item element:** `.tape` is a zero-size box at the stage origin, with `transform-style: preserve-3d` and `will-change: transform`.

**Dimensions**, measured from the real `--H` at load and on resize. Measure it by inserting an off-screen probe element with `height: var(--H)` and reading its height.

| Name | Value | Meaning |
|---|---|---|
| H | resolved `--H` in px | Paperback height |
| ws | `H × 0.19` | Side-view width (front face at rest) |
| d | `H × 0.56` | Front width = box depth |
| gap | `H × 0.03` | Gap between paperbacks |

`ws` and `d` are written onto the stage as the CSS variables `--ws` and `--d`.

**Faces.** Each face is absolutely positioned, `H` tall, top at `−H/2`, with `backface-visibility: hidden` and a 2px radius.
- **Spine face `.sp`:** width `--ws`, left `−ws/2`, `transform: translateZ(d/2)`. This is the front of the cuboid.
- **Cover face `.cv`:** width `--d`, left `−d/2`, `transform: rotateY(90deg) translateZ(ws/2)`. This is the right-hand side of the cuboid. It also has `box-shadow: 0 30px 60px −28px rgba(0,0,0,.9)` so the pulled-out paperback casts a soft shadow on the page.
- **Shading:** each face has an `::after` overlay of solid black whose opacity comes from a `--shade` variable. As the paperback turns, the spine darkens to 55 % and the cover brightens from 50 % dark to fully lit. It reads as light falling across a turning object.

**Endless shelf.**
- **Copies:** render the 12 items **three times**, 36 elements with virtual index `v = copy × 12 + i`. Wrapping then always happens far off-screen.
- **Relative position:** each element's position comes from its relative index `r` to the current scroll value `s`. Take `(v − s)` modulo 36 into the range −18 … +18.
- **Culling:** elements whose computed x is more than `W/2 + 1.5 d` from centre get `visibility: hidden` and are skipped.

**Horizontal placement.**
- **Formula:** the centre of an element at relative index `r` sits at `x = F(r) = r·(ws + gap) + (d − ws + 1.6·gap)·B(r)`.
- **The smooth step `B(r)`:** for `|r| < 1` it is `(r + sin(πr)/π) / 2`, otherwise `±0.5`.
- **Effect:** side views step by their width plus gap, and the open front pushes neighbours apart by exactly half its extra width on each side. Because `B` is continuous, a fractional `s` slides everything smoothly with no jumps.

**Turning.**

| Quantity | Formula |
|---|---|
| Openness `o` | `smoothstep(max(0, 1 − |r|))`, where smoothstep(x) = x²(3 − 2x). 1 for the active item, 0 at rest; in between while the shelf moves, so items the shelf passes half-open and close |
| rotateY | `−90°·o + tiltY·o` (the box turns left until its right side, the front, faces you) |
| rotateX | `tiltX·o` |
| rotateZ | `−4.5°·o` (the pulled-out paperback leans slightly anticlockwise) |
| translateZ | `o · 0.2 H` (pulled towards the viewer, so it looks bigger) |
| translateY | `−o · 0.025 H − lift · 0.045 H` (raised slightly; hovered items rise more) |
| Transform order | `translate3d(x, y, z) rotateZ() rotateX() rotateY()` |
| z-index | `round(100 − |r|·4)`, so nearer items stack on top |
| `--shade` | Spine face: `o × .55`. Cover face: `(1 − o) × .5` |

**Hover lift.**
- **When it lifts:** hovering any item that is not the active one (`|r| > .5`) sets its lift target to 1. It eases towards the target at `1 − e^(−12·dt)` per frame, so it rises by 4.5 % of H, like a finger pulling it halfway out.
- **Tracking:** hover is tracked with `pointerenter` / `pointerleave` on each element.

**Tilt towards the cursor.**
- **When the cursor is "on the front":** within `0.55 d` horizontally of screen centre, within `0.55 H` vertically of the shelf centre, not in the detail view, and the shelf almost settled (`|T − s| < .3`).
- **On the front:** `tiltY` targets `(mx − W/2) / (0.55 d) × 9°` and `tiltX` targets `−(my − cy) / (H/2) × 6°`.
- **Elsewhere:** `tiltY` drifts to `(mx − W/2)/W × 5°` and `tiltX` to 0.
- **Smoothing:** both ease at `1 − e^(−7·dt)`. The open paperback leans gently towards the mouse like something held in the hand.

### 4. Play ring

- **Shape:** a fixed 42px circle with a 1px signal red border, signal red colour, `rgba(20,17,16,.75)` fill, and a 12px solid play triangle nudged 2px right.
- **Position:** at `left = W/2 − 0.5 d − 6px` and `top = shelf centre + 0.36 H` (the open front's lower-left corner).
- **Scale:** `smoothstep(max(0, 1 − |T − s|·3))`. It pops in once the shelf settles and shrinks to 0 while the shelf moves or the detail is open.
- **Action:** clicking it opens the detail.

### 5. Caption

- **Position:** a centred stack, top at `50% + H/2 + 30px`, 9px gap, `pointer-events none`.
- **Masked lines:** each line is an `overflow: hidden` mask, `width: min(92vw, 760px)`, centred text.
  - **Name:** Newsreader 400, 31px, line height 1.12, letter-spacing −.01em (e.g. "The Hollow Lamp").
  - **Subtitle:** a `.lbl` in signal red at weight 500: romaji, " / ", Japanese (e.g. "UTSURO NO TOMOSHIBI / 虚ろの灯").
  - **Third line:** Inter Tight 500, 11px, letter-spacing .08em, the item's `y` field (e.g. "1971").
- **Swap animation, whenever the active item changes:**
  - A new span is appended. Its siblings are absolutely positioned over the first, so the two overlap inside the mask.
  - The new span slides from `translateY(dir × 105%)` to 0.
  - Every older span that is not already leaving slides from its current transform to `translateY(−dir × 105%)` and is removed when done.
  - Timing: 650ms, `cubic-bezier(.2,.8,.2,1)`, `fill: both`.
  - `dir` is the direction of travel: +1 going right, so text comes up from below; −1 going left, so it comes down from above.
  - When you flip quickly through several items, each intermediate name passes through the mask in turn.
  - Calling setActive also updates the tab indicator.

### 6. Arrows

- **Buttons:** two 44px buttons at the caption name's height (`top: 50% + H/2 + 40px`), 20px in from each side.
- **Icons:** 18 × 10 SVG arrows, a 1.2px stroke in currentColor. Left: a chevron `M5 1 L1 5 L5 9` plus a shaft to x 17. Right: the mirror image.
- **Action:** each moves the target one item left or right.

### 7. Footer

- **Position:** fixed 32px from the sides and 26px from the bottom, `justify-content: space-between`.
- **Left:** "© MAREN OSTROW. ALL RIGHTS RESERVED."
- **Right:** "FB / TW", where both are links in ink with no underline.
- Both are `.lbl`.

### 8. Custom cursor

- **Element:** 58 × 58px, fixed, centred on the pointer with −29px margins, `z-index 100`, shown only on fine pointers.
- **Parts:**
  - A 1.5px ink ring (border radius 50 %).
  - A 6px ink centre dot.
  - A hidden label "OPEN" over "開く" in Inter Tight 600, 10px, line height 1.25, letter-spacing .1em, white, centred.
- **Movement:** it follows the mouse with exponential smoothing, `1 − e^(−16·dt)` per frame, positioned with `translate3d`.

| State | When | Ring | Dot | Label |
|---|---|---|---|---|
| default | anywhere else | scale 1, ink border, transparent | scale 1 | hidden (scale 0) |
| `.spine` | over a non-active paperback | scale .72 | 1 | hidden |
| `.btn` | over any button or link outside the shelf | scale .55 | scale 0 | hidden |
| `.open` | over the open front (the tilt test above) | scale 1.75, signal red fill, signal red border | scale 0 | scale 1 |

- **Transitions:** the ring's transform, background colour and border colour run over `.5s / .4s / .4s var(--ease)`. The dot and label scale over `.4s / .45s`. Entering the front, the ring swells into an signal red disc and "OPEN / 開く" pops out of its centre.

## Data: the twelve items (shelf order)

Fields: `id`, `t` name, `ro` romaji, `jp` Japanese, `y` caption third line, `k` tab key, `m` detail meta line, `p` description.

| # | id | Name | Romaji | Japanese | Third line | Tab | Meta line | Description |
|---|---|---|---|---|---|---|---|---|
| 0 | key | A Key Under Snow | YUKI NO SHITA NO KAGI | 雪の下の鍵 | 1952 | 1950 | 1952 / Mystery / 224 pages | A locksmith finds a stranger's key in the snow outside her shop, and every door in the village it opens has a body behind it. |
| 1 | bells | Nine Bells for Ada | ADA NO KOKONOTSU NO KANE | エイダの九つの鐘 | 1956 | 1950 | 1956 / Mystery / 248 pages | A bell-ringer counts nine strokes where there should be eight, and the extra one marks the hour his sister disappeared. |
| 2 | platform | The Quiet Platform | SHIZUKANA HOMU | 静かなホーム | 1959 | 1950 | 1959 / Noir / 212 pages | Two strangers wait on a platform for a train that was cancelled years ago, and only one of them knows why. |
| 3 | stair | Glass Staircase | GARASU NO KAIDAN | ガラスの階段 | 1963 | 1960 | 1963 / Thriller / 264 pages | In a hotel built entirely of glass, a night porter watches a guest climb the staircase and never reach the top. |
| 4 | phone | Red Telephone | AKAI DENWA | 赤い電話 | 1966 | 1960 | 1966 / Noir / 236 pages | A switchboard girl overhears a call that names her as the next witness, three days before the crime happens. |
| 5 | train | Last Train to Ostend | OSUTENDO YUKI SHUDEN | オステンド行き終電 | 1969 | 1960 | 1969 / Mystery / 302 pages | Six passengers, one sleeper car and a conductor who swears there were seven when the train left the station. |
| 6 | lamp | The Hollow Lamp | UTSURO NO TOMOSHIBI | 虚ろの灯 | 1971 | 1970 | 1971 / Noir / 288 pages | A retired detective walks the same street every night, under the one lamp that has burned since the night his partner vanished. |
| 7 | coat | The Borrowed Coat | KARITA KOTO | 借りたコート | 1974 | 1970 | 1974 / Noir / 254 pages | A clerk borrows a coat from a cloakroom in the rain, and finds a ticket in its pocket for a ship that sank in 1951. |
| 8 | ferry | Midnight Ferry | MAYONAKA NO FERI | 真夜中のフェリー | 1977 | 1970 | 1977 / Thriller / 276 pages | On the last crossing of the season, the ferry docks with one more car on board than it carried out. |
| 9 | alibi | Paper Alibi | KAMI NO ARIBAI | 紙のアリバイ | 1981 | 1980 | 1981 / Mystery / 240 pages | A forger writes the perfect alibi for a client, then reads it in the newspaper as a confession. |
| 10 | witness | The Second Witness | DAINI NO SHONIN | 第二の証人 | 1984 | 1980 | 1984 / Thriller / 312 pages | The first witness saw everything. The second saw the first witness, and has spent thirty years keeping quiet about it. |
| 11 | bakery | A Room Above the Bakery | PAN-YA NO UE NO HEYA | パン屋の上の部屋 | 1988 | 1980 | 1988 / Mystery / 228 pages | Every morning at four the baker hears footsteps in the empty room upstairs, and every morning one loaf is missing. |

The page opens on **The Hollow Lamp** (index 6, in the middle copy, so `s = 6 + 12 = 18`).

## Motion engine

### State
- `s`: the current scroll position in item units.
- `T`: the target.
- `hover`: the hovered virtual index, or −1.
- `active`: the item index currently in the caption.
- `mx, my`: the raw pointer; `cx, cy`: the smoothed cursor.
- `tiltX, tiltY`, `onCover`, `isOpen`.

### Each frame
- **Time step:** `dt` is clamped to 50ms.
- **Spring:** `s += (T − s) × (1 − e^(−k·dt))`, with `k = 5.2` normally and `18` while dragging. It snaps when within 1e−4. A one-step move settles in about 0.9s, and multi-step jumps glide through every item in between.
- **Normalising:** if `s` drifts beyond ±4 full loops, both `s` and `T` shift by whole loops.
- **Caption:** the active item is `round(s) mod 12`. When it changes, run the caption swap with `dir = sign(T − s)`.

### Inputs
- **Click an item:** if it is the active one (`|r| < .5`), open the detail. Otherwise set `T = round(T + r)`, so the shelf glides that item to the centre.
- **Arrows:** `T = round(T) ± 1`.
- **Keyboard:** Left and Right do the same. Enter opens the detail when focus is on the body. Escape closes it.
- **Tabs:** jump to the first item whose `k` equals the tab key, by the shortest way round the loop (1950s → A Key Under Snow, 1960s → Glass Staircase, 1970s → The Hollow Lamp, 1980s → Paper Alibi). "ALL" jumps to A Key Under Snow.
- **Wheel:** both axes; use whichever delta is larger. `T += delta / (ws + gap) × 0.5`. After 160ms of no wheel input, `T` snaps to the nearest integer. Wheel input is ignored while the detail is open.
- **Drag:**
  - `pointerdown` on the shelf records the start x and `T`.
  - Once the pointer moves more than 5px it becomes a drag: `T = T0 − dx / (ws + gap)`, with the faster spring.
  - `pointerup` snaps `T` to the nearest integer.
  - A drag suppresses the click on the item it ended over.

## Opening an item: paper sheet and ink reveal

The detail is a fixed full-screen `.detail` dialog (`z-index 60`, `--sheet` background, `visibility hidden` until opened).
- **Grid:** two equal columns with a `4vw` gap and padding `110px 6vw 56px 7vw`.

### Contents

- **Close button:** a boxed `.lbl` "CLOSE / 閉じる" at the top left (32px, 31px).
- **Logo:** a copy of the signal red logo, centred in an 84px top band.
- **Left column**, centred vertically, `max-width 520px`, 18px gap, top to bottom. Every line is wrapped in its own overflow mask:
  1. The signal red subtitle `.lbl`, "ROMAJI / Japanese".
  2. The name, Newsreader 400, `clamp(44px, 5.4vw, 84px)`, line height 1, letter-spacing −.025em.
  3. The meta `.lbl` in muted grey: the item's `m` field (e.g. "1971 / NOIR / 288 PAGES").
  4. The description, Newsreader 400, 17px, line height 1.5, `max-width 42ch`.
  5. An italic credit, Newsreader italic, 15px, muted: "A novel by Maren Ostrow. 著作".
  6. A 44px boxed button, signal red border and text, 0 20px padding, 10px top margin: "READ AN EXCERPT / 抜粋を読む".
- **Right column: the artwork.** Height `min(100%, 78vh)` with aspect ratio 474/846, centred.
  - It is an inline SVG with viewBox `0 0 474 846` holding one clipped `<image>` of the item's cover crop (see Media), masked by an ink mask.
  - **The ink mask:** a `<mask>` in user space (−200, −200, 874 × 1246) containing a group of seven white circles.
  - **Ink filter on that group:** `feTurbulence` fractalNoise, baseFrequency .011, 3 octaves, seed 7, feeding an `feDisplacementMap` with scale 120 on the R and G channels. The circles' edges become ragged, bleeding blots.

| Blob | cx | cy | Delay (ms) |
|---|---|---|---|
| 1 | 150 | 310 | 0 |
| 2 | 340 | 564 | 120 |
| 3 | 250 | 113 | 220 |
| 4 | 90 | 714 | 300 |
| 5 | 400 | 235 | 360 |
| 6 | 260 | 808 | 420 |
| 7 | 230 | 442 | 180 |

### Open sequence (`openDetail`)

1. **Prepare.**
   - Snap `T` to an integer and fill the detail texts from the active item.
   - Point the artwork `<image>` at its cover's sheet, positioned so only its crop box shows (see Media).
   - Reset all blob radii to 0.
   - Read the screen rect of the active item's cover face (`getBoundingClientRect`, which gives the projected 3D rect).
2. **The sheet grows out of the front.**
   - Make the dialog visible and set its `transform-origin` to the front's centre.
   - Animate it with the Web Animations API over **1050ms**, `cubic-bezier(.76,0,.18,1)`, `fill both`.
   - From `clip-path: inset(top right bottom left round 3px)`, matching that rect, with `transform: rotate(−4.5deg)`.
   - To `clip-path: inset(0 0 0 0 round 0)` with `rotate(0)`.
   - A blank rectangle of paper the exact size and tilt of the front straightens and expands until it covers the screen.
3. **Text rises.** Every masked line slides from `translateY(110%)` to 0 over **900ms**, `cubic-bezier(.2,.8,.2,1)`. Delays are `620ms + index × 75ms`, so the lines arrive one after another.
4. **The artwork bleeds in.**
   - Starting 520ms after open, a rAF loop grows each circle's radius from 0 to 720 over **1250ms** after its own delay, with an ease-out cubic `1 − (1 − p)³`.
   - The front appears as spreading ink blots that merge into the full artwork.
   - The loop stops after 2.4s.
5. **Hide the rest.** The play ring scales to 0, and the cursor drops its OPEN and spine states while over the sheet.

### Close (`closeDetail`: the Close button or Escape)

- Animate the sheet back from full screen to the current front rect, with `rotate(−4.5deg)`, over **850ms** with the same ease.
- When it finishes, hide the dialog and cancel all its animations so the next open starts fresh.

## Responsive (≤ 767px)

- `--H: min(60vw,40svh)`. Every dimension follows from it.
- **Top bar:** 64px tall, 16px padding. The logo becomes 17px over 7.5px. Labels are 9px. **The right-hand label is hidden.**
- **Tabs:** sit at `50% − H/2 − 70px`, with 0 7px padding and 9px text.
- **Caption name:** 24px.
- **Arrows:** 6px from the edges.
- **Footer:** 16px sides, 18px bottom, 9px labels.
- **Detail:** a single column that scrolls vertically.
  - Padding `84px 22px 40px`, 24px gap.
  - The artwork moves first and is `46svh` tall.
  - Name 42px, description 16px. The Close button sits at 16px, 21px, and the logo band is 64px.
- **Touch:** the custom cursor is not shown. Dragging the shelf with a finger scrubs it, because the shelf uses `touch-action: pan-y`.

## Reduced motion

With `prefers-reduced-motion: reduce`:
- The scroll spring and hover lift become instant (k = 1), so items snap between states.
- Caption swaps replace the text without sliding.
- The sheet open, close and text rises run with 1ms duration and no delay.
- The ink starts 5s in the past, so the artwork is fully visible at once.

## Accessibility

- The tabs are a `<nav aria-label="Decades">` and the shelf is a `<section aria-label="Bookshelf">`.
- The caption container is `aria-live="polite"`, so changes are announced.
- Arrow and play buttons have `aria-label`s ("Previous book", "Next book", "Open book").
- The detail is `role="dialog" aria-modal="true"` with `aria-label="Book detail"`. The artwork SVG is `aria-hidden`.
- All controls are real `<button>`s and links.

## Acceptance checklist

- On load, The Hollow Lamp is turned out at the centre: tilted −4.5°, lifted and casting a soft shadow. The other eleven paperbacks repeat endlessly on both sides.
- Clicking a paperback two places to the right glides the shelf: the open paperback turns back to its side view while the next ones turn out in passing, and the caption rolls through each name.
- The signal red tab block slides to the new tab.
- The cursor ring shrinks over the shelf and becomes an signal red "OPEN / 開く" disc over the front, which leans towards it.
- Clicking the front grows a tilted sheet of paper out of it to full screen. The detail text rises line by line, and the artwork bleeds in as ragged ink blots.
- There are no opacity fades anywhere.
