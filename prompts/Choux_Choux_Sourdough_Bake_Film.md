Build the one-page site of **Choux Choux**, an artisan sourdough bakery ("Light, clean, lifted. Fresh bake with zero noise."). The top of the page is a film the visitor scrubs by scrolling: the life of one sourdough loaf, shot like a luxury food advert on a warm beige studio backdrop. A wooden scoop pours flour and a piece of bubbly starter floats over an empty cane proofing basket; the dough twists and folds in mid-air; it rises in the basket into a smooth dome; it lifts out, is dusted with flour and scored; the studio turns into a wood-fired oven with flames on both sides while the floating loaf bakes to a deep brown crust; then back to beige, wooden tongs hold half the cut loaf beside a croissant and a brioche bun. Six chapters, each with its copy, a big serif chapter number and an index on the right. Then a three-product "Bread selection" with add-to-cart buttons, and a dark "Visit" footer.

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop, a `position: sticky` stage, one `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`.

## 1. Assets (hosted, use these URLs as they are)

**The film.** A 15-second 1080p film, served as 181 still frames (12 per second of film), each in two sizes. The page never plays the video: it preloads the light frames and draws them on a canvas, and fetches the sharp copy only of the frame the film comes to rest on.

```
light (960 × 540):   https://movento.dev/prompt-assets/choux-choux/assets/frames/s/<NNN>.jpg
sharp (1920 × 1080): https://movento.dev/prompt-assets/choux-choux/assets/frames/l/<NNN>.jpg
```

`<NNN>` is the frame number on three digits, `000` to `180`. Frame `i` is the picture at `i / 12` seconds. Weight: about 8 MB for all light frames (46 KB each), 165 KB per sharp frame.

What is in it, in film progress `f` (0 = frame 0, 1 = frame 180):

| `f` | Seconds | Picture |
|---|---|---|
| **0** | 0 | Warm beige seamless backdrop, soft light from the upper left. Upper centre: an olive-wood scoop pouring a stream of flour, and a large piece of bubbly ivory starter floating with a few salt crystals. Lower centre: an empty round cane banneton dusted with flour |
| 0 – 0.15 | 0 – 2.25 | The scoop leaves the top; flour and starter merge into dough |
| **0.15** | 2.25 | A mass of silky dough twisting and folding in mid-air above the basket |
| 0.15 – 0.317 | 2.25 – 4.75 | The dough drops into the basket and rises |
| **0.317** | 4.75 | A smooth high dome of proofed dough in the basket |
| 0.317 – 0.55 | 4.75 – 8.25 | Flour falls from above; the dough lifts out of the basket; a curved score opens |
| **0.55** | 8.25 | The floured, scored dough floats just above the now empty basket |
| 0.55 – 0.783 | 8.25 – 11.75 | The studio dissolves into a dark wood-fired oven (fully dark from about 0.61): flames on both sides, a warm spotlight; the loaf browns |
| **0.783** | 11.75 | In the oven: the loaf, deep golden-brown and crackled, steam rising, floating above the basket |
| 0.783 – 1 | 11.75 – 15 | Wooden tongs come in, the oven fades back to beige (light again from about 0.86), the basket disappears |
| **1** | 15 | Beige backdrop: light-wood tongs from the upper left holding half a cut sourdough loaf (open crumb), a croissant to its right, a glossy brioche bun below, a soft shadow and reflection on the floor |

The bold rows are the six chapter pictures: `STOPS = [0, 0.15, 0.317, 0.55, 0.783, 1]`. The film is "dark" (the oven) while `0.61 < f < 0.86`.

**Product photos** (1200 × 896, warm beige backdrop, crumpled baking paper):

- Sourdough boule: `https://movento.dev/prompt-assets/choux-choux/assets/products/boule.webp`
- Brioche buns (three, one torn open): `https://movento.dev/prompt-assets/choux-choux/assets/products/brioche.webp`
- Butter croissants (two): `https://movento.dev/prompt-assets/choux-choux/assets/products/croissant.webp`

## 2. Look

- Colours: backdrop `#e9e1d8`; ink `#2a211c`; muted text `#7a6c60`; caramel `#b98a4e` (hover `#a37639`); selection section `#efe9e2` with cards `#e4d9cd`; footer `#211915` with text `#f2e9df`; on the oven chapter the copy is `#f6eee4` and the eyebrow `#d9ad70`.
- Fonts (Google Fonts):
  - **Inter Tight** 500 for headlines: uppercase, letter-spacing −0.035em, line-height 0.92 (0.9 for the largest).
  - **Bodoni Moda** 500 for the serif sub-lines and 400 for the chapter numbers.
  - **DM Sans** 400/500 for everything else.
- Sizes for a 1440px-wide window:
  - Headlines: the first one and "Bread selection." are `clamp(52px, 7.2vw, 112px)`; chapter headlines are `clamp(40px, 4.6vw, 72px)`.
  - Serif sub-lines: `clamp(20px, 2.35vw, 36px)`.
  - Body: 15px, line-height 1.55, at most 34 characters wide.
  - Eyebrows: 11px, uppercase, letter-spacing 0.22em, caramel.
  - Small notes: 11.5px, letter-spacing 0.06em, muted.
- Buttons: caramel pills, 40px tall, padding 0 20px, white 11.5px uppercase text (letter-spacing 0.14em), followed by "→". On hover they darken and the arrow moves 3px right; when pressed they scale to 0.97.
- Side padding: `clamp(20px, 4.2vw, 60px)`.

## 3. Header (fixed, 76px tall, above everything)

- **Left:** the logo is "CHOUX" over "CHOUX": two lines of Inter Tight 600, 13px, line-height 0.95, uppercase. Next to it the links Shop, Our bread, Selection, Visit (14px, 28px apart, with an underline that grows from the left on hover).
- **Right:** a caramel "Cart" pill, 34px tall, with a small outlined cart icon. A dark round counter badge appears at its top-right once something is in the cart.
- **Colour:** transparent over the film with ink-coloured text. The text turns `#f4ece2` while the oven chapter is dark. After the film, the header gets a frosted `rgba(240,233,226,0.9)` background, a blur and a hairline bottom border.
- **Links:** "Our bread" scrolls to chapter 2; Shop and Selection go to the selection section; Visit goes to the footer. Every scroll is smooth.

## 4. The film (a `section` 820vh tall)

The stage is sticky (`top: 0; height: 100svh; overflow: hidden`) on the backdrop colour. It holds the canvas (`object-fit: cover`), a soft veil, the six chapter blocks, the chapter number, the index and a "Scroll" hint.

**Veil:** a left-to-right gradient, backdrop colour at 55% on the left edge, clear from 28% to 72%, then 40% at the right edge. It helps the copy read, and it is hidden while the film is dark.

**Scroll → film.** Track progress `p` runs from 0 to 1. With `step = p × 5`, step `k` runs from chapter `k` to chapter `k + 1`:

- For the first 24% of the step the film rests on chapter `k`'s picture.
- Over the middle 52% it plays to the next picture with an ease-in-out cubic.
- For the last 24% it rests on the next picture.

So `f = STOPS[k] + (STOPS[k+1] − STOPS[k]) × easeInOutCubic(clamp((local − 0.24) / 0.52))`, where `local = step − k`. The film always stands still while the copy is readable.

**Chapters.**

- **Visibility:** chapter `c` is visible by `1 − smoothstep(0.13, 0.32, |step − c|)`.
- **Animation:** apply it as opacity, up to 8px of blur and 24px of vertical travel. The copy rises in from below and lifts out upward.
- **Interaction:** blocks ignore the pointer except their buttons.

| # | Where | Eyebrow | Headline | Serif line | Body |
|---|---|---|---|---|---|
| 01 | left, 17vh from the top | LUXURIANT MORNINGS · MATINS LUXURIANTS | LIGHT, / CLEAN, / LIFTED. (`h1`, large size) | Fresh bake with zero noise. | — |
| 02 | right, vertically centred | STEP TWO · PÉTRIR | WORK IT / SMOOTH. | Strength, by hand. | Twenty minutes of folding and stretching until the dough turns silky and holds its own shape. |
| 03 | left, 17vh from the top | STEP THREE · LEVER | LET IT / RISE. | Naturally fermented. | Eighteen hours in a cane basket, cool and slow, while the starter does the work that yeast cannot. |
| 04 | right, centred | STEP FOUR · GRIGNER | DUST IT, / SCORE IT. | One clean cut. | A veil of flour and a single curved blade stroke, so the loaf opens exactly where we want it to. |
| 05 | right, centred, light text with a soft dark text-shadow | STEP FIVE · CUIRE | DARK / CRUST. | Balanced finish. | Two hundred and fifty degrees on stone, with steam, until the crust crackles and the inside stays soft and open. |
| 06 | left, low (bottom at 22vh) | EVERY MORNING · CHAQUE MATIN | BAKED DAILY. / LIFTED LIGHTLY. (smaller, `clamp(34px, 3.5vw, 54px)`) | Bread Selection · $6 | Sourdough, brioche and butter croissants, out of the oven before seven. + button "SEE THE SELECTION →" |

- **Right-hand blocks:** they sit `pad + 70px` from the right edge and are at most 27vw wide.
- **Chapter 01 extra column:** a second column at the bottom right, 310px wide, its bottom at 14vh:
  - "Flour, water, salt and a living starter. Nothing else, and nothing rushed. Bread the way mornings should feel."
  - The small note "Léger, net, suspendu — fraîchement cuit, sans excès."
  - The button "TRY TODAY · À GOÛTER →", which goes to the selection.
- **Chapter 06 stage cards:** three small white cards at the bottom right, 108px wide, 8px radius, white at 86%, a soft shadow, tilted −2°, 1.5° and −1°, the middle one 10px lower. Each has:
  - A serif label in caps: LEVAIN, BAKE, FINISH.
  - A tiny caramel line chart: an 80 × 26 SVG path. LEVAIN is a rising curve, BAKE a step up then a plateau, FINISH a falling curve.
  - Two lines of small text: "Starter / 18 h", "250 °C / 42 min", "Rest / 1 hour".

  The paths draw themselves (stroke-dashoffset 120 → 0, staggered) as the chapter appears.

**Chapter number:** bottom left, Bodoni Moda 400, `clamp(52px, 6vw, 88px)`, reading "01" to "06" for the nearest chapter (`round(step)`). When it changes it fades out downward and back in. It is cream while the film is dark.

**Index:** vertically centred on the right edge, it lists 01 to 06 (10.5px) with a 5px dot under each number and a 10px hairline between items. The current one is fully opaque and its dot turns caramel and grows 1.5×. The others are at 50%. Clicking one scrolls smoothly to that chapter's resting point: `track.top + (c / 5) × (track.height − innerHeight)`.

**Scroll hint:** centred at the bottom: "SCROLL" (10.5px, letter-spacing 0.3em, muted), with a 26px line that drips down under it on a loop. It hides once the visitor scrolls.

**Engine.**

- Progress: each frame, `target = clamp(−track.getBoundingClientRect().top / (track.height − innerHeight), 0, 1)`, eased `shown += (target − shown) × (1 − exp(−dt × 7))`, `dt` capped at 0.05s.
- Loading: frame 0 first, then the six chapter frames (0, 27, 57, 99, 141, 180), then every 16th, 8th, 4th, 2nd frame, then the rest, six downloads at a time. Never block the page.
- Painting while moving: the canvas is 1920 × 1080 (1280 × 720 on phones). The film position is `f × 180`. If the two light frames on either side are loaded, draw the lower one, then the upper one with `globalAlpha` equal to the fraction, so 12 frames a second reads as smooth. Otherwise draw the nearest loaded frame and keep trying.
- At rest (`|target − shown| < 0.0003`): snap to the nearest whole frame; after 120ms, request its sharp version and fade it in over 0.3s on top. Keep the last 16 sharp frames.
- The stage gets an `is-dark` class while `0.61 < f < 0.86`. It drives the header colour, the hidden veil, the cream chapter number and the cream index.

## 5. Bread selection

- **Section:** background `#efe9e2`, padding about 150px top and 130px bottom.
- **Header row:**
  - Left: the headline "BREAD / SELECTION." at the large size.
  - Right, bottom-aligned and at most 330px wide: "Three things, baked every morning and gone by early afternoon. Order before nine and we keep yours aside.", then the small note "Sélection de pains · cuit le jour même."
- **Cards:** three equal columns, a 30px gap, `#e4d9cd`, 4px radius.
  - The photo is 4:3, `object-fit: cover`, and zooms to 1.04 over 1.1s on hover. The card also gets a long soft shadow on hover.
  - Below the photo, padding 24px 28px 28px: the name (18px, 500), the French line (small, muted), the price (15px), then a button.
  - Contents:
    - Sourdough boule / Pain au levain / $6
    - Brioche buns / Brioche · trio / $6
    - Butter croissant / Croissant au beurre · deux / $6
  - Each button reads "ADD TO CART →".
- **Card entrance:** the cards rise 26px and fade in over 0.8s when they enter the viewport, staggered by 0.08s.
- **Cart:** each click adds one item:
  - The header counter appears and increments.
  - The Cart pill bumps: it scales to 1.12 and back with a springy ease.
  - The clicked button turns ink-coloured and reads "Added ✓" for 1.4s.
  - A dark pill toast at the bottom centre says "<Item> added to your cart" for 2.2s.

  Clicking the Cart pill shows "<n> items waiting — pick up from 7:00", or "Your cart is empty for now".

## 6. Visit (footer)

- **Section:** background `#211915`, text `#f2e9df`.
- **Two columns:**
  - Left: the eyebrow "VISIT · VENIR" (`#d6a96d`), the headline "COME EARLY." at the large size, and the serif line "The first loaves leave the oven at 6:40."
  - Right: a list of three rows, each with a hairline on top, a caps label in 55% cream and a value: Hours "Tuesday – Sunday / 7:00 – 14:00"; Bakery "14 Rue du Levain / Old Town"; Orders "bonjour@chouxchoux.example" (a `mailto:` link).
- **Bottom row:** the logo, "Flour, water, salt, time. © 2026" in 50% cream, and "Back to the top ↑" at the right, which scrolls back to chapter 1.

## 7. Small screens

**Up to 1023px**

- Right-hand chapter blocks may be 34vw wide.
- The chapter 01 column is 30vw.

**Up to 759px**

- **Header:** 64px tall; the links are hidden (logo and Cart remain).
- **Track:** 760vh.
- **Film:** sits in a band 33% from the top and 50% of the stage tall, still `object-fit: cover`. Its top and bottom 16% fade out with a CSS mask (`linear-gradient(transparent, #000 16%, #000 84%, transparent)`), so the bakes stay whole and the copy has the space above. The stage background turns `#24150d` while the film is dark, so the oven still fills the screen. No veil.
- **Chapter blocks:** all start 92px from the top at full width. Headlines are 40px (52px for the first), serif lines 21px, and eyebrows wrap at 68% width. The body text of chapters 02–06 is hidden, and so is the chapter 06 button.
- **Chapter 01 column:** pinned to the bottom (34px), without its small note.
- **Stage cards:** bottom left, 94px wide.
- **Chapter number:** moves to the top right (40px).
- **Index:** reduced to its dots, 10px from the right.
- **Scroll hint:** hidden.
- **Selection:** the header stacks and the cards go to one column.
- **Footer:** the columns stack.

## 8. Details

- The canvas is decorative (`aria-hidden`). All copy is real text, with a single `h1`. The index items are buttons.
- The cart counter is announced through the Cart button's `aria-label` ("Cart, 2 items"), and the toast is a `role="status"` live region.
- `prefers-reduced-motion`: no scroll easing; no blur or travel on the copy; sharp frames swap in without a fade; cards appear without animation; the scroll hint does not drip.
- Focus rings: 2px caramel outline with a 3px offset.
- No horizontal scroll at any width.

## 9. Checks

- **At the top:** the scoop pours flour over the empty basket, with "LIGHT, CLEAN, LIFTED." on the left, the paragraph and button at the bottom right, "01" bottom left and index 01 active.
- **Scrolling slowly:** the film moves smoothly both ways and stops on each chapter picture while its copy is on screen. The dough twists (02), rises (03), and is scored over the empty basket (04).
- **Chapter 05:** the stage turns into the oven, and the header, number and index turn cream.
- **Chapter 06:** the tongs, half loaf, croissant and brioche, with the copy low on the left and three cards drawing their little charts at the bottom right.
- **Stopping anywhere:** the picture sharpens within half a second, and one `frames/l/NNN.jpg` request appears.
- **Cart:** each "Add to cart" increments the header counter and shows the toast.
- **Phone, 390 × 844:** the film band with the copy above it and nothing cropped.
- **Errors:** none in the console, and every frame request returns 200.
