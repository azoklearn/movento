Build the one-page site of **Axis / 02**, a game controller made to be taken apart and kept. The top of the page is one film the visitor scrubs by scrolling, in a single continuous move: the controller in eleven parts floating on a diagonal in a grey studio; a dive to its one red button, whose two legs touch the board and wake up a red light; a low flight along a red trace between parts that stand like a city at night; a pull-out over the battery to the open controller seen from above; the front shell closing over it; and the finished controller floating, whole. Two controls play the story as a timed scroll: "Put it together" downwards, "Take it apart" back up. After the film comes one quiet section, "See it close.", where each of the eleven parts can be lit and brought near on the exploded picture, then a one-line footer.

Very little text, one light geometric grotesque, lots of empty space, one colour: red. No logos or symbols of any console maker.

Plain HTML, CSS and vanilla JS, no libraries, no build step: one `requestAnimationFrame` loop, one `position: sticky` stage, one `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`, `assets/favicon.svg` (four round buttons in a diamond on a `#2b2b2c` rounded square: the top one solid red, the other three white outlines).

## 1. Assets (hosted, use these URLs as they are)

Base: `https://movento.dev/prompt-assets/axis-02/`

**The film** is 226 still frames, 16:9. The page never plays a video: it loads the stills and draws them on a canvas. Every frame `NNN` (`000` to `225`, three digits) exists in two sizes:

```
light (scrubbing, 960 × 540, ~45 KB):    https://movento.dev/prompt-assets/axis-02/assets/frames/s/NNN.jpg
sharp (at rest, 1920 × 1080, ~140 KB):   https://movento.dev/prompt-assets/axis-02/assets/frames/l/NNN.jpg
```

| Frames | Picture |
|---|---|
| **0** – 5 | Grey studio. The exploded controller on a diagonal from the upper right to the lower left (15 % to 74 % of the width, 1 % to 99 % of the height): front shell, silicone pad, two sticks and four face buttons (the top one red), board, battery with two motors, four screws, rear shell. Nearly still |
| 6 – 39 | Dive towards the red button, with motion blur in the middle |
| 40 – 50 | Macro: the red button hovers above the board, its two legs touch their pads at 48–49 |
| 51 – **62** | Red light spreads over the board. Button between 49 % and 83 % of the width; the upper left is empty |
| 63 – 76 | Into the left solder pad, a red wash, out above the traces |
| 77 – 105 | Low flight along parallel traces, a red line down the middle, vanishing point at 50 % / 49 % |
| 106 – **117** | It settles: sticks, chips and clear buttons stand on both sides, the red button hangs at the top centre |
| 118 – 134 | Into the dark, close over the battery, blurred, pulling out |
| **135** – 141 | The open controller from above (24 % to 69 % of the width) on dark ground with a diagonal streak of light, the empty front shell at the right edge |
| 142 – 183 | The shell glides over and closes, a light sweeps across it |
| 184 – **225** | The finished controller rises, the ground turns into the grey studio; it rests on the right (38 % to 87 % of the width) |

**The exploded picture** for the parts section, 16:9 WebP:
`https://movento.dev/prompt-assets/axis-02/assets/pics/exploded-1280.webp`, `https://movento.dev/prompt-assets/axis-02/assets/pics/exploded-1920.webp`, `https://movento.dev/prompt-assets/axis-02/assets/pics/exploded-2688.webp` (2688 × 1512)

**Twelve cut-outs** of that same picture, transparent WebP, each to be laid exactly over its place (left, top, width, height in % of the picture):

| File (in the folder `https://movento.dev/prompt-assets/axis-02/assets/parts/`) | left | top | width | height |
|---|---|---|---|---|
| `front-shell.webp` | 48.36 | 1.32 | 25.15 | 28.44 |
| `pad.webp` | 41.29 | 21.56 | 24.03 | 12.3 |
| `stick-left.webp` | 34.6 | 32.94 | 6.99 | 15.08 |
| `stick-right.webp` | 42.49 | 33.47 | 6.85 | 14.95 |
| `buttons-clear.webp` | 52.01 | 36.51 | 9.52 | 12.17 |
| `button-red.webp` | 54.91 | 33.47 | 3.39 | 7.67 |
| `board.webp` | 28.13 | 47.22 | 26.41 | 13.76 |
| `battery.webp` | 31.7 | 61.11 | 11.76 | 9.26 |
| `motor-left.webp` | 23.07 | 61.51 | 8.85 | 7.94 |
| `motor-right.webp` | 43.75 | 62.83 | 8.63 | 7.67 |
| `rear-shell.webp` | 15.33 | 75 | 26.93 | 24.6 |
| `screws.webp` | 27.16 | 69.97 | 15.92 | 7.14 |

**Font** (self-host it): Figtree, variable, weights 300–700: `https://movento.dev/prompt-assets/axis-02/fonts/figtree-var.woff2`

## 2. Look

- **Colours:** text `#f6f6f6`; secondary `rgba(246,246,246,.78)`; numbers `rgba(246,246,246,.56)`; link rule `rgba(246,246,246,.42)`; red `#d9171d` (hover `#ee2a31`), used for one button only; page and footer `#2b2b2c`.
- **Type:** Figtree 400 everywhere. Headlines `clamp(32px, 2.82vw, 56px)`, line-height 1.14, letter-spacing −.004em, always on two short lines except the circuit line. Second lines of copy `clamp(16px, 1.4vw, 25px)`. Header and links `clamp(14px, 1.04vw, 19px)`.
- **Margins:** `--pad: 3vw` for the header, the bottom row and the footer; `--in: 7.6vw` for the headlines, which sit further in. Both 20px on phones.
- **Links** like "See it close" have a 1px rule 6px under the text, full white on hover. The red button is a plain rectangle, no radius: padding 0 24px, height `clamp(46px, 3.15vw, 58px)`, scale .98 when pressed.
- Easing for copy and zooms: `cubic-bezier(.2,.75,.15,1)`. Focus rings: 2px, `#f6f6f6`, 6px offset.

## 3. Header (fixed, no background)

- Left at `--pad`, 29px down: "Axis / 02", `clamp(17px, 1.28vw, 23px)`, → the top. From 19.2vw: Button, Circuit, Controller, 4vw apart, secondary colour; the chapter on screen is full white with `aria-current` (Button for `u` 1.4–3.05, Circuit to 4.95, then Controller until the film has left). Right: "See it close", underlined, → the parts.
- It stays readable thanks to a gradient on the stage: `rgba(16,16,17,.72)` at the top, `.34` at 70px, clear at 150px.
- It fades out (.25s) as soon as the parts section starts to scroll away, so that nothing runs under it.
- Phones: the three chapter links are hidden; only the name (18px) and "See it close" (15px) remain.

## 4. The film (`section#top`, 920svh tall, sticky 100svh stage)

`u` = scroll inside the section in screens, 0 to 8.2. It follows the scroll with `1 − exp(−9·dt)` per frame.

**Scroll → frame.** Between the points: `a + (b − a)·(.45·x + .55·smoothstep(x))`.

| `u` | 0 | .3 | 1.75 | 2.1 | 2.75 | 3.35 | 4 | 4.7 | 5.25 | 5.9 | 7.5 | 8.2 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| frame | 0 | 0 | 44 | 52 | 62 | 77 | 106 | 117 | 135 | 141 | 225 | 225 |

**Engine**

- Canvas at window size × device pixel ratio (at most 2, and at most 2200px on the long side).
- Load the light frames 0, 62, 117, 137 and 225 first, then every 16th, 8th, 4th, 2nd and all, six at a time. While one is missing, draw the nearest loaded one.
- While moving, cross-fade the two neighbouring light frames. After 120 ms at rest, load the sharp copy of the nearest frame and fade it in over .3 s. Keep twelve sharp frames at most.
- Everything is a function of `u`, so scrolling up plays the same film backwards.

**Framing, normal windows.** The picture covers the window. The horizontal centre of the crop moves with the frame (smoothstep between): 0 → .47, 30 → .5, 50 → .55, 70 → .5, 117 → .5, 135 → .45, 183 → .45, 205 → .55.

**Windows wider than 16:9.** At the start and the end the controller must stay whole, so the picture takes the full height there instead of covering: weight 1 on frames 0–3, 0 by frame 14, 0 until 206, 1 again from 222. The backdrop is carried on to the left and right: the outermost 5 columns, reduced to 14 pixels high, stretched over the gap and faded into the picture over 6 % of its width.

**Tall windows (≤ 760px wide, or narrower than 9:10).** The framing is deliberate, by frame: centre x of the crop, visible share of the picture's width, centre y of the picture in the stage, soft edge (share of the picture's height). Smoothstep between rows. A share of .2 means "fill the height": raise it to the share that exactly covers the stage.

| frame | cx | share | cy | edge |
|---|---|---|---|---|
| 0 and 3 | .445 | .63 | .535 | 0 |
| 15 | .53 | .2 | .5 | 0 |
| 32 | .56 | .2 | .5 | 0 |
| 46 | .64 | .33 | .42 | .2 |
| 52 | .665 | .37 | .36 | .24 |
| 62 | .672 | .37 | .36 | .24 |
| 67 | .6 | .2 | .5 | .1 |
| 74 | .52 | .2 | .5 | .1 |
| 80 and 117 | .5 | .31 | .43 | .16 |
| 121 | .49 | .2 | .5 | .1 |
| 130 | .477 | .2 | .5 | .1 |
| 137 and 183 | .475 | .6 | .56 | .08 |
| 204 | .52 | .58 | .57 | .08 |
| 225 | .627 | .585 | .58 | .08 |

Never let the picture's top go below 0 when it is taller than the stage needs: clamp y to `0 … stage height − picture height`. Above and below it, the studio goes on: the first (last) 5 rows of the frame, reduced to 14 pixels wide, are stretched over the gap, then drawn once more over the picture's edge with a fade (opaque at the rim, .72 at 35 %, clear at the end of the soft edge).

For both kinds of gap take the edge pixels from a frame whose rim is empty backdrop: frame 0 while the frame is under 15, frame 137 between 141 and 178 (a light crosses the rim there), otherwise the frame itself.

**The pulse.** While the circuit is on screen (fades in over frames 100–108, out 117–119) one press runs down the trace every 1.7 s: an additive radial spot on the centre line (x 50.15 %), from the bottom to the vanishing point. With `p` 0→1 and `e = 1/(1 + 9p)`: centre y `.492 + .56·e` of the picture, radius `.2·e` of its height, squeezed to 36 % of its width, colours `rgba(255,214,196,1)` → `rgba(255,64,50,.85)` at 22 % → clear red. Opacity `min(1, 8p, 5(1 − p))`.

**Veils:** at the bottom 38 % of the stage, clear → `rgba(5,5,6,.84)` at 78 %, shown during the circuit (in over frames 80–100, out 118–124) and, on tall windows, also during the macro (in 44–54, out 64–70). As the stage leaves (`u` 8.2 → 8.5) its lower 60 % fades to `#2b2b2c`, so the next section joins without a line.

**Copy.** Each line rises from behind its own mask (112 % → 0, .85 s, starting after .3 s, .09 s apart); links fade in after it (.5 s). A block leaves by fading in .32 s. The .3 s wait and the gaps between ranges mean there are never two blocks at once.

| Block | Shown for `u` | Where | Copy |
|---|---|---|---|
| Hero | to .28 | left `--in`, top 20.4 % | `h1` "Built to be / taken apart." |
| Hero row | to .28 | bottom 3.6 %, full width between `--pad` | left: link "Put it together"; right: "Eleven parts, four screws, no glue." |
| Button | 1.95 – 2.72 | left `--in`, top 20.4 % | "One red button / finds its place." |
| Circuit | 3.7 – 4.6 | centred, bottom 8 % | "This is what a press looks like." |
| Open | 5.2 – 5.85 | left `--in`, top 20.4 % | "Every part / lifts out." and "Four screws hold it." |
| Final | 7.3 – 8.2 | left `--in`, top 20.4 % | "Now pick / it up.", "Axis 02, made to be kept.", red button "Take it apart" |

The final block fades to nothing with the scroll itself between 8.2 and 8.235 (no transition), so the leaving stage never carries it under the header.

On phones: headlines 33px, top 92px; the button line sits at the bottom (8 %) under the macro picture; the circuit line is 25px at bottom 9 %; the hero row is stacked at the bottom left, 26px up, the sentence above the link.

**Anchors.** Button `u` 2.35, Circuit 4.3, Controller 7.8. Links glide there with a cubic ease-in-out lasting 520 ms per screen, between .7 and 3.6 s.

**Playing the story.** "Put it together" runs from wherever the page is to `u` 7.8, "Take it apart" back to 0. The scroll position follows a smooth curve (cubic Hermite through the points, slope 0 at both ends) that lingers on the copy; upwards runs 1.2 times as fast:

| seconds | 0 | 2.9 | 4.7 | 6 | 7.9 | 8.8 | 10.2 | 12.3 | 13 |
|---|---|---|---|---|---|---|---|---|---|
| `u` | 0 | 1.95 | 2.7 | 3.7 | 4.6 | 5.2 | 5.85 | 7.3 | 7.8 |

Wheel, touch, pointer down or a scrolling key (arrows, Page Up/Down, Home, End, space, Escape, Tab) stops it at once and leaves the page where it is. When it was started from the keyboard, focus goes to the other button on arrival.

## 5. See it close (`#parts`)

**Desktop.** One screen (min 720px). The exploded picture fills the height, 16:9. If it is wider than the window it is aligned to the right edge and loses its empty left; if narrower, it is placed at 35 % of the free space and the backdrop is carried on at both sides (two 1 × 14 canvases painted from the outermost 8 columns, with the picture's sides masked over 6 %). Over it: `h2` "See it close." at the place of the film's headlines, and at the right (`--pad`, width `clamp(272px, 22vw, 400px)`, centred vertically) the list. The picture is darkened at the top (190px) and towards the right (clear at 58 %, `.62` of `#2b2b2c` at 82 %).

**The list** is an `<ol>` of buttons with 1px hairlines: a two-digit number, the name, and a line that opens under the name when the part is chosen.

| | Name | Line |
|---|---|---|
| 01 | Front shell | One matte piece. The cross and the two small keys belong to it. |
| 02 | Silicone pad | Gives every press its spring. Rinse it and put it back. |
| 03 | Left stick | Stands in a knurled metal ring and lifts straight off the board. |
| 04 | Right stick | The same part as the left one, so one spare fits both. |
| 05 | Clear buttons | A set of three, each on two legs. |
| 06 | Red button | The only colour on it. Two legs, two pads. |
| 07 | Circuit board | Every trace ends at the chip in the middle. |
| 08 | Battery | Flat, and held by the shell instead of glue. |
| 09 | Left motor | The rumble in your left hand. |
| 10 | Right motor | The rumble in your right hand. |
| 11 | Rear shell | Everything else sits in it. |
| (no number) | Four screws | Cross heads. One small screwdriver opens all of it. |

**Lighting a part:** the base picture goes to `brightness(.36)` and the part's cut-out fades in over it at full light (.22 s in, .45 s out). It happens on hovering a row, on keyboard focus of a row, and on hovering the part in the picture (the smallest box containing the pointer wins; the cursor becomes a hand).

**Choosing a part** (click, tap, Enter or Space on a row, or a click or tap on the part itself): it stays lit (`aria-pressed`), its line opens, and the picture glides and zooms to it in 1 s: scale = the smaller of 42 % of the width / part width and 50 % of the height / part height, between 1.15 and 2.6, the part centred at 42 % / 52 % of the view, the picture never leaving the view. Meanwhile the headline fades out and the right side darkens further (clear at 60 % → `.86` at 78 %), so the list reads over plain ground. The same part again, an empty place in the picture or Escape lets go. Arrow keys, Home and End move between rows.

**Phones.** The picture is a sticky band, 47svh, on `#2b2b2c`, showing the whole stack (width = window / .63, or 94 % of the band's height if larger; centred on 44.5 % of the picture); headline and list scroll under it, rows 17px with 11px padding. A chosen part takes up to 74 % of the band's width or 60 % of its height, centred at 50 % / 56 %.

## 6. Footer

One row on `#2b2b2c`, 44px / 40px padding: "Axis / 02", "Made to be taken apart, and kept." (starting at the x of the chapter links), Button · Circuit · Controller · Parts, and `parts@axis02.example` (mailto, underlined). Stacked on phones.

## 7. Details

- The canvas and veils are `aria-hidden`; all copy is real text with a single `h1`. "Skip the film" (→ `#parts`) appears on focus. When "See it close" is used from the keyboard, focus goes to the first row.
- `prefers-reduced-motion`: no easing, pulse or line animation; one sharp still per chapter (frame 0 until `u` 1.2, 62 until 3.2, 117 until 4.9, 137 until 6.2, then 225) with its copy shown over the same ranges; the two play buttons and all links jump; parts light and zoom at once.
- Without JavaScript: one screen with the sharp frame 0 as its background and the hero copy, then the parts picture and the footer.
- No horizontal scroll at any width, no console errors, every request returns 200.

## 8. Checks

- **Top, 1440 × 900 and 1920 × 945:** the whole exploded controller, the headline on the left, the link and the sentence in the bottom corners.
- **Scrolling slowly down and up:** the legs touch before the red light spreads; "This is what a press looks like." over the traces with pulses running away; the open controller with its shell at the right; one headline at a time; the same backwards.
- **Put it together / Take it apart:** about 13 s down, 11 s up, smooth; a turn of the wheel or a touch stops it.
- **Phone, 390 × 844:** the controller whole at the top and at the end, no hard edge between the picture and the backdrop, the copy never on the controller.
- **Parts:** hover row 2, click row 6 (the red button comes near, lit), click the battery in the picture, Escape; then Tab, arrows and Enter; on a phone, tap rows and parts.
