Build the one-page site of **Salterne** ("Chocolat · Caramel · Sel"), a chocolatier that makes one thing: **No. 12**, a filled dark chocolate bar. The top of the page tells how the bar is built, and the visitor builds it by scrolling. One bar stays fixed in the middle of the screen, always at the same place and angle, while five coloured chapters scroll past behind it: **01 Shell** (cream): a closed, quilted bar; **02 Caramel** (slate blue): the lid lifts off upward and out of the screen, a rope of caramel pours into the empty shell and fills it; **03 Salt** (pale grey-green, wavy top edge): twelve hazelnuts drop in one by one, then nib and fleur de sel are raked in from the left; **04 Seal** (near black, wavy top edge): the lid comes back down and closes; **05 Snap** (near black with a warm glow): a pale salt slab slides in under the bar, the bar snaps, the left piece falls away with splinters and stretching caramel strings, a halved hazelnut shows in the break. Then a calm continuation: the salt marsh, the shop, gifts, the atelier, a visit footer.

The bar is not one film. It is a **stack of cut-out layers that share one camera**: every layer file is the same size, already aligned, and is drawn at the same place. Never move, scale or re-crop one layer on its own (the only moving layers are the lid, the falling nuts, the falling crystals and the sliding slab, and each returns exactly to (0, 0)).

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop, one fixed `<canvas>`, sticky text. Files: `index.html`, `css/style.css`, `js/main.js`, plus four self-hosted fonts.

## 1. Assets (hosted, use these URLs as they are)

Base: `https://movento.dev/prompt-assets/salterne/`

**Layers** — every file is **2048 × 1158**, transparent WebP, in the same "layer space", drawn at (0, 0):

| File | What it is |
|---|---|
| `assets/layers/shell.webp` | The empty shell: an open dark chocolate tray, 2 × 6 quilted bar seen from a high three-quarter view, rising to the right (about −20°). |
| `assets/layers/lid.webp` | The quilted lid, cut from the closed bar. `shell + lid` = the closed bar, pixel for pixel. |
| `assets/layers/caramel.webp` | Only the inside of the tray: smooth salted caramel filled to just under the rim. Draw it over the shell. |
| `assets/layers/nuts.webp` | Same inside, with twelve hazelnuts sitting in the caramel. |
| `assets/layers/nutfall.webp` | Only the twelve nut bodies (no caramel), at their resting places: the falling nuts are cut from it. |
| `assets/layers/tops.webp` | Same inside, with the nuts plus nib and fleur de sel scattered all over. |
| `assets/layers/slab.webp` | A rough pale grey salt slab, alone, under where the bar sits. |
| `assets/layers/slabset.webp` | The closed bar resting on the slab, with its contact shadow (the slab's resting state before the snap). |
| `assets/layers/broken.webp` | The broken bar on the slab: left piece (2 columns) turned and moved to the lower left, caramel strings and a halved hazelnut in the break, crumbs and salt on the slab, right piece in place. |
| `assets/layers/sprites.webp` | 1344 × 760 sheet of small cut-out ingredients (salt crystals and nib bits are used). |

Sprite rectangles in `sprites.webp` (`[x, y, w, h]`):

```
salt: [38,479,123,113] [201,486,138,95] [390,482,92,94] [523,491,141,86] [707,483,98,94] [863,486,123,98] [1032,477,113,115] [1175,490,141,89]
bit:  [45,628,121,96] [207,630,108,98] [371,627,103,99] [535,626,108,101] [699,629,112,98] [868,629,99,96] [1021,627,106,100] [1177,630,114,87]
```

**The pour** — 73 transparent frames, 1080 × 1080, a caramel rope falling from the top edge into the shell and spreading until full; the stream thins and breaks at the end:

```
https://movento.dev/prompt-assets/salterne/assets/pour/<NNN>.webp      NNN = 000 … 072
```

Each frame contains only caramel (the stream and the inside of the tray); the shell walls come from `shell.webp` underneath. The square sits in layer space at **x 251.5, y −563.8, size 1547 × 1547** (its top is above the layer). Frame 000 shows nothing but the empty inside; frame 072 equals `caramel.webp`. Weight about 2.2 MB in all.

**The snap** — 49 transparent frames, 1440 × 810, covering the whole layer space (draw at 0, 0, size 2048 × 1158): the closed bar on the slab cracks a third of the way from the left (frame 8), a burst of splinters flies up and left, the left piece slides to the lower left and turns, caramel strings stretch and sag, crumbs settle:

```
https://movento.dev/prompt-assets/salterne/assets/snap/<NNN>.webp      NNN = 000 … 048
```

Frame 000 equals `slabset.webp` + `shell.webp` + `lid.webp`; frame 048 equals `broken.webp`. About 3.3 MB in all.

**Photos** (opaque WebP): `assets/photos/marsh.webp` (1920 × 1086, salt pans at dawn under a pink-grey sky, a rake and a small heap of salt on a dike), `assets/photos/gift.webp` (1100 × 1375, a slate-blue box lined with tissue holding the quilted bar, a tied card, a linen pouch of salt), `assets/photos/atelier.webp` (1100 × 1375, a copper pan of amber caramel on a stove at night, a wooden spatula, a thermometer).

**Fonts** (woff2, latin, variable): `fonts/fraunces.woff2` and `fonts/fraunces-italic.woff2` (Fraunces, weight 300–600, axes opsz, SOFT, WONK), `fonts/albert-sans.woff2` (Albert Sans 400–600), `fonts/jetbrains-mono.woff2` (JetBrains Mono 400–600).

**Geometry in layer space** (put these in the JS):

```
OPEN (the tray opening): [1678,398] [1672,416] [1655,426] [549,773] [516,771] [501,762] [365,605] [354,587]
                         [356,574] [361,562] [392,542] [1478,197] [1517,199] [1535,211] [1670,384]
NUTS (twelve resting centres, left to right): [532,565] [597,653] [698,513] [765,607] [898,458] [947,556]
                         [1060,405] [1141,496] [1257,349] [1327,449] [1427,303] [1484,395]
Bar centre used for placement: (1018, 574). Lid pivot: (1018, 420).
```

## 2. Look

- Colours: cream `#ebe5d6`, slate `#2d3f49`, mist `#e5e8e2`, ink `#12181f`, footer `#0c1015`, text `#1a1512`, copper `#c7652e` (on light), copper-light `#e0864b` (on dark).
- Headlines: Fraunces, weight 400, `font-variation-settings: "opsz" 9, "WONK" 1`, uppercase, letter-spacing −0.055em, line-height 0.86, size `clamp(50px, 6.6vw, 104px)`. Always two lines; the second is italic (weight 350) and indented by 0.62em: "EMPTY ON / *PURPOSE*".
- Labels: JetBrains Mono 11px, letter-spacing 0.16em, uppercase. Body: Albert Sans 15px/1.55, at 86 % opacity, max 34ch.
- Eyebrow above each headline: the copper chapter number, a 44px hairline, then "NO. 12 · THE SHELL".
- Buttons are mono "pills": 1px border, radius 999px, padding 11px 20px; hover fills with the text colour.
- The bar is the only picture in the chapters. No cards, no icons grids, no gradients except the glow of chapter 05.

## 3. Fixed UI

- **Header** (fixed, 76px, z 40, transparent): left the logo "SALTERNE" (Fraunces 23px, tracking 0.12em) over "CHOCOLAT · CARAMEL · SEL" (mono 9px); centre The Bar, Marsh, Atelier, Gifts (14px, underline grows on hover); right "SOUND OFF" (three tiny bars + mono label, ON in bold), Visit, "Bag (0)". Its colour switches from ink to cream **per element, where the section edge passes it**: take the section under the element's own y; a section with a wavy edge counts from the middle of its wave. Once past the chapters the header gets a 90 % cream (or ink) blurred backdrop.
- **Chapter list** (fixed, right, vertically centred): "01 SHELL … 05 SNAP" in mono 11px, each with a 64px hairline under the name that fills with that chapter's progress; the active one at full opacity and bold, others at 55 %. Clicking one scrolls (smoothly) to the end state of that chapter. It fades out after the snap (u > 4.85), or earlier as soon as the top edge of the Marsh section reaches it, so it never sits over that section's headline on a phone; the round button bottom right does the same once the Marsh section's top passes 20px above the bottom of the screen. Same colour switch.
- **Round button** (fixed, bottom right, 52px circle, ink with a cream cube outline icon; cream with ink icon on dark sections). It opens **"Inside No. 12"**: a dialog showing the bar built layer by layer on a canvas, with five radio buttons (01 Shell "70% dark · 3.2 mm", 02 Caramel "salted butter · 118 °C", 03 Hazelnuts "twelve, Piedmont", 04 Salt & nib "fleur de sel · 0.6 g", 05 Lid "70% dark · quilted"). Step k draws shell, caramel, nuts, tops up to k; step 05 draws the full inside with the lid hovering above and gliding down from 320 to 150 layer px in 0.7 s. It opens on the step the scroll is showing. Arrow keys move between steps, Esc closes, focus returns to the button. Hidden after the chapters.

## 4. The chapters (sticky text, fixed stage)

Five `section`s, heights **170vh, 260vh, 250vh, 190vh, 340vh**. Backgrounds: cream, slate, mist, ink, ink + `radial-gradient(60% 45% at 50% 50%, #2a2622, transparent 70%)`. Sections 02, 03 and 04 (and later the marsh and the atelier) have a **wavy top edge**: an SVG 90px tall (45px on phones) placed just above the section, filled with the section colour, a sine path of 6–7 half-waves with amplitude 22–32px.

Each section holds a `position: sticky; top: 0; height: 100vh` text layer (z 5, above the canvas) on a two-column grid with padding `calc(76px + 46px) 56px 46px`: the eyebrow and headline top left; bottom right (330px wide, 96px from the right edge) a metric line, the body text and a pill. The text is shown only while the section's top is above 22 % of the viewport and its bottom below 90 %; otherwise it is hidden with opacity 0, `blur(10px)` and 24px down (0.7 s in, 0.3 s out), so two chapters never share the screen.

| # | Headline | Metric (live number in copper) | Body | Pill → target |
|---|---|---|---|---|
| 01 | EMPTY ON / *PURPOSE* | — SHELL **3.2** MM | A shell of 70% dark chocolate, tempered thin as porcelain. Empty, for now. | SHOP THE BAR → `#shop` |
| 02 | POURED / *AT 118°* | — COPPER **26→118** °C | Salted butter caramel, cooked slow in copper and poured warm. Twelve Piedmont hazelnuts follow. | THE CARAMEL → `#atelier` |
| 03 | RAKED / *BY HAND* | — FLEUR DE SEL **0.0→0.6** G | Fleur de sel from the marsh at dawn, over toasted hazelnut and nib. Sweet, then salt, then sweet. | THE MARSH → `#marsh` |
| 04 | KEPT IN / *THE DARK* | — SEAL **0.0→3.2** MM | A lid of dark chocolate closes over every layer. Nothing gets out until you break it. | HOW IT KEEPS → `#keeps` (flashes that block) |
| 05 | LISTEN / *FOR IT*, then SLOW / *GOLD* | — SNAP **0.0→2.4** KHZ | One clean snap, then the caramel takes its time. Dark, gold, salt: the order you taste it in. | ORDER NO. 12 · €14 (filled pill: adds a bar and opens the bag) |

In 05 the two headlines are stacked in one grid cell; at `u ≥ 4.5` the first blurs up and out and "SLOW / GOLD" blurs in.

**Scroll depth `u`.** For section i (0–4) with top `T_i` and height `H_i`: `u = i + (scrollY − T_i) / H_i`. Everything on the stage is a **pure function of `u`** (a jump to any depth draws the right state, scrolling back undoes every step). The drawn `u` follows the real one with `uc += (u − uc) × 0.2` per frame, and snaps straight to it when the gap is over 0.6 or when reduced motion is asked.

**Placement.** Canvas fixed full screen, z 1 (above section backgrounds, below the text), device pixel ratio capped at 2. Scale `S = min(0.80·vw, 1.30·vh) / 2048`; the layer point (1018, 574) goes to (50 % vw, 55 % vh). Then `ctx.setTransform(S·dpr, 0, 0, S·dpr, ox·dpr, oy·dpr)` and draw every layer at (0, 0, 2048, 1158).

**Timeline** (`span(u, a, b)` = clamped 0–1):

| `u` | What happens |
|---|---|
| 0 – 0.45 | Closed bar: shell + lid. |
| 0.45 – 1.02 | The lid cracks up 26 layer px in the first 20 %, then (ease in-out) rises off the top of the screen: `dy` goes to (layer y of the screen top) − 860, `dx` to +90, rotation to −0.05 rad, around (1018, 420). The slate section rises behind it at the same time. |
| 1.05 – 1.58 | Pour: frame `round(p × 72)` drawn in its square over the shell. **Stream above the film**: when the screen top is above the square, stretch the frame's top 2 pixel rows from the screen top down to the square, so the rope always comes from beyond the screen on tall screens. Copper counts 26 → 118. After 1.58: `caramel.webp`. |
| 2.04 – 2.36 | Twelve hazelnuts, left to right, landing at `2.09 + i × 0.0245`, each falling for 0.05 from above the screen (ease in). Cut each falling nut from `nutfall.webp` (a 120 × 110 box around its centre); on landing it bounces 14 layer px once and the matching patch of `nuts.webp` (an ellipse 62 × 52 around the centre, feathered from 72 % of its radius) fades in under it over 0.02. |
| 2.36 – 2.58 | Salt and nib: `tops.webp` revealed through about 230 soft round blobs (radius 30–56 layer px) inside `OPEN`, each opening when progress passes `0.72 × (x − 350)/1330 + 0.22 × random`, so it rakes in from left to right (seeded random, same every visit). Render the mask on a half-size offscreen canvas. 34 crystals from the sprite sheet (26–42 layer px tall, spinning) fall onto blobs just before each opens. Fleur de sel counts 0.0 → 0.6. |
| 3.05 – 3.42 | The lid comes back from above the screen (ease out) and settles with an 8 px bump; once closed nothing inside is drawn. Seal counts 0.0 → 3.2. |
| 4.02 – 4.20 | The slab slides in from the right under the bar (ease out, from one screen width away, 40 px low). |
| 4.16 – 4.25 | It cross-fades into `slabset.webp` (contact shadow). |
| 4.26 – 4.56 | The snap: frame `round(p × 48)` drawn alone (it already contains slab and bar). Snap counts 0.0 → 2.4 from just before the crack (frame 8, `u ≈ 4.31`). After 4.56: `broken.webp`. |
| > 5.25 | Canvas hidden (the continuation covers it). |

If a film frame has not loaded yet, draw the nearest loaded one. Load the ten layers first, then all frames.

## 5. Sound (off by default, WebAudio only, no files)

"SOUND OFF/ON" toggles a master gain; the `AudioContext` is created on the first click.
- **Pour:** a looping brown-noise buffer through a low-pass (Q 2.5), gain following scroll speed while the stream runs (`0.25 + |Δu| × 90`, max 1, smoothed), filter rising 300 → 1200 Hz with the fill.
- **Nut tap** (each nut landing, pitch varied): a triangle blip 620 → 240 Hz in 70 ms plus a 50 ms band-passed noise click.
- **Thud** (lid closed, slab arrived): a sine 150 → 52 Hz, 0.26 s.
- **Snap** (at the crack): a high-passed noise burst sweeping 2400 → 900 Hz, a 20 ms square click, seven tiny band-passed splinter ticks over 0.25 s, and a 110 → 60 Hz knock.
Cues fire only going forward through their moment, never on a jump of more than 0.25.

## 6. Continuation (opaque sections, z 10, above the canvas)

- **06 The marsh · Guérande** (cream, wavy edge, `#marsh`): "SALT THAT / *FLOATS*"; the marsh photo on columns 4–12 with a mono caption "47.29° N · 2.43° W — 05:48, wind from the west"; left of it, in Fraunces 20px: "Fleur de sel only forms on still, dry evenings: a skin of crystals that floats on the brine and has to be lifted, not raked from the clay. Our paludier skims it at first light, before the breeze breaks it up."; a small harvest chart (JUN 25 %, JUL 80 %, AUG 100 %, SEP 45 %, copper bars) and "Each bar carries 0.6 g, laid by hand: about forty crystals."
- **07 The bar · Order** (mist, `#shop`): "TAKE / *NO. 12 HOME*", "Made in batches of 240 on Tuesdays and Fridays. Sent in a cool pouch, or kept for you at the atelier." Three ruled lines, each with a letter, name, description, price, a − n + stepper and ADD TO BAG: A "No. 12, the bar" (Shell, caramel, twelve hazelnuts, fleur de sel. 96 g.) €14; B "No. 12, box of three" (Three bars in a slate sleeve, for the week. 288 g.) €39; C "Fleur de sel, the pouch" (The same salt we lay on the bar, from this summer's harvest. 60 g.) €9.
- **08 Gifts** (cream, `#gifts`): the gift photo left; "SEALED / *FOR SOMEONE*", "One bar in a slate box, a pouch of fleur de sel and a card in your words, written by hand at the atelier."; a 120-character card field (italic serif, live "YOUR CARD · n LEFT") and "€46 ADD THE GIFT BOX" (the card text goes into the bag line).
- **09 The atelier · Nantes** (ink, wavy edge, `#atelier`): "COPPER, / *SLOWLY*", "Butter, cane sugar and cream go into a hammered copper pan and stay there for forty minutes, stirred by hand, until the thermometer reads 118 °C and the caramel holds a soft thread."; three steps 26 °C "Butter melts into the sugar.", 104 °C "Cream goes in, the foam rises and falls.", 118 °C "Off the heat, a pinch of salt, poured warm."; then `#keeps`: "HOW IT KEEPS — Sealed under its lid the bar keeps six weeks between 16 and 18 °C, away from light. Never the fridge: the shell would lose its snap." The atelier photo right.
- **10 Visit** (footer `#0c1015`, `#visit`): "COME HEAR / *IT SNAP*"; ATELIER 9 quai de la Fosse, 44000 Nantes; HOURS Wednesday – Saturday, 10:00 – 18:30; TASTING Saturdays at 11:00, six seats, €18, "Hold a seat" (adds "Tasting seat, Saturday 11:00", €18, to the bag). Bottom row: logo, "CHOCOLAT · CARAMEL · SEL — © 2026", "BACK TO THE SHELL ↑".

All `#` links scroll smoothly (instantly with reduced motion).

## 7. The bag

A cream panel sliding in from the right (410px, scrim behind, Esc or × or scrim closes, `visibility: hidden` when closed). Lines with name, line price, − n + stepper (1–24, 0 removes), REMOVE, and the gift card text in italics. Delivery line: "COOL-POUCH DELIVERY €6 · FREE FROM €40, €x TO GO", or "COOL-POUCH DELIVERY FREE" from €40. TOTAL in Fraunces 30px. CHECKOUT shows "DEMO SHOP: NOTHING IS CHARGED. YOUR BAG STAYS ON THIS DEVICE." The bag is kept in `localStorage`. Every add bumps "Bag (n)", shows a small ink toast ("NO. 12, THE BAR · ADDED") and plays a high tap if sound is on.

## 8. Phones (≤ 760px)

- Header 60px: logo, "MENU" (opens a cream dropdown with The Bar, Marsh, Atelier, Gifts, Visit in Fraunces 22px), the sound bars alone, "Bag (n)".
- The bar is large: `S = min(1.36·vw, 0.76·vh) / 2048`, centred at 49 % of the height. Text in one column: headline top (`clamp(42px, 13vw, 58px)`), metric, body and pill at the bottom, 92px above the edge.
- The chapter list becomes a row of five numbers with 30px progress lines at the bottom left, the active one showing its name. Round button 46px.
- Continuation sections stack in one column; the toast sits under the header.

## 9. Details

- `prefers-reduced-motion`: no smoothing of `u`, nuts fade in instead of falling, no falling crystals, no bumps, text without blur or slide; the films still follow the scroll.
- The canvas is `aria-hidden`; every control is a real button or link with a visible focus ring (2px copper).
- Redraw only when `uc` changes or an image arrives.

## 10. Checks

- Scroll slowly through 0 → 5 at 1440 × 900 and 390 × 844: the lid always sits exactly on the shell when closed, the caramel never leaks outside the rim, no layer jumps at 1.58, 4.25, 4.26 or 4.56 (difference two frames either side of each swap: only noise).
- Jump straight to `u` 2.3, then back to 0.2, then to 4.4: each shows its own state.
- No text over text at any depth; the header, chapter list and round button change colour where the wave passes them.
- Sound, bag, steppers, gift card, chapter list, "Inside No. 12" all work by click, tap and keyboard; no console errors.
