Build the one-page site of **Maison Stack**, a smash-burger restaurant ("Smash it hot."). The top of the page is a film the visitor scrubs by scrolling: one burger being made on a round black cast-iron griddle plate, shot like a dark, smoky food advert in a brown-black studio with warm amber light. A ball of raw beef hangs over the hot plate while salt and pepper rain onto it; it is smashed flat and a steel spatula scrapes its crust; cheese melts over it; the burger floats in layers above the plate; the layers close into a tall triple cheeseburger; pickles drop at its foot. Six chapters, each with its copy, a big serif chapter number and an index on the right; the last one adds three paper price tags. Then a "Three stacks, smashed to order." menu with three cards and add-to-cart buttons, and a yellow "Visit" footer.

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop, a `position: sticky` stage, one `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`.

## 1. Assets (hosted, use these URLs as they are)

**The film.** A 15-second 1080p film, served as 181 still frames (12 per second of film), each in two sizes. The page never plays the video: it preloads the light frames and draws them on a canvas, and fetches the sharp copy only of the frame the film comes to rest on.

```
light (960 × 540):   https://movento.dev/prompt-assets/maison-stack/assets/frames/s/<NNN>.jpg
sharp (1920 × 1080): https://movento.dev/prompt-assets/maison-stack/assets/frames/l/<NNN>.jpg
```

`<NNN>` is the frame number on three digits, `000` to `180`. Frame `i` is the picture at `i / 12` seconds. Weight: about 11 MB for all light frames (61 KB each), 225 KB per sharp frame.

What is in it, by frame (the whole film is dark: a brown-black backdrop, a warm amber glow behind the plate, a golden light streak in the upper right corner, a lit floor at the bottom; the plate sits in the lower half, centred):

| Frame | Seconds | Picture |
|---|---|---|
| **0** | 0 | A ball of raw red ground beef floats above the empty plate; coarse salt and black pepper rain onto it from the top, tiny orange sparks, smoke curls on both sides, the plate glistening with hot fat |
| 0 – 39 | 0 – 3.25 | The ball drops onto the plate; a steel spatula comes in from the upper right and presses it flat; smoke bursts up |
| **39** | 3.25 | A wide smashed patty with lacy, crisp edges and a pink, peppered top; the spatula slides under its right edge, scraping the crust; thick smoke above |
| 39 – 63 | 3.25 – 5.25 | The spatula leaves; an orange cheese slice drops onto the patty and melts |
| **63** | 5.25 | The patty covered with molten orange cheese running over its edges, smoke drifting behind |
| 63 – 99 | 5.25 – 8.25 | The spatula lifts the patty; the burger assembles itself in mid-air |
| **99** | 8.25 | The burger floating in layers with gaps above the plate: sesame bun, lettuce, tomato, pickles, cheesy patty, a swirl of pink sauce, the toasted bottom bun |
| 99 – 138 | 8.25 – 11.5 | The layers come down and close onto each other |
| **138** | 11.5 | A tall closed burger on the plate: sesame brioche bun, lettuce, tomato, pickles, three patties with dripping cheese, pink sauce over the bottom bun |
| 138 – 180 | 11.5 – 15 | Pickle slices fall in from the left; salt crystals scatter on the plate |
| **180** | 15 | The same burger with three large pickle slices leaning at its foot on the left, salt and sesame on the plate, a wisp of steam |

The bold rows are the six chapter pictures: `STOPS = [0, 39, 63, 99, 138, 180] / 180`. The free space is the left third and the right quarter of the picture.

**Menu photos** (1200 × 896, the same dark studio and black plate, 4:3):

- The Single (one patty): `https://movento.dev/prompt-assets/maison-stack/assets/menu/single.webp`
- The Double (two patties): `https://movento.dev/prompt-assets/maison-stack/assets/menu/double.webp`
- The Triple (three patties, a wooden skewer on top): `https://movento.dev/prompt-assets/maison-stack/assets/menu/triple.webp`

## 2. Look

- Colours: page `#120c08`; film stage `#110a04` (the colour of the film's edges); cream `#f3ead9` (hover `#e4d6bd`) for text, buttons and the Cart pill; body text cream at 76%; small notes cream at 50%; amber `#e3a93a` for eyebrows; yellow `#f4b61f` for prices, the active index dot, the cart badge and the footer; ink `#1a120c` on cream and yellow; menu panel `#17110d` with cards `#1f1814`; price tags `#ede6d8` with ink text, `#4b3d31` notes and a `#c9962c` squiggle.
- Fonts (Google Fonts, self-hosted as woff2 is fine):
  - **Bodoni Moda** (variable, with the `opsz` axis) for the logo, every headline, the chapter number and the price tags. Headlines are weight 600 at `font-variation-settings: 'opsz' 28`, uppercase, letter-spacing −0.005em, line-height 0.86 (0.84 for the largest). At the default high optical size the hairlines are too thin: keep `opsz` low.
  - **DM Sans** 400/500 for everything else.
- Sizes for a 1440px-wide window:
  - The first headline: `clamp(60px, 9vw, 144px)`. Chapter headlines: `clamp(44px, 4.7vw, 80px)`. "Three stacks, smashed to order." and the footer headline: `clamp(50px, 6.3vw, 104px)`.
  - Body: 15.5px, line-height 1.5, at most 36 characters wide, with a soft dark text-shadow (`0 1px 14px rgba(10,6,3,0.9)`) over the film.
  - Eyebrows: 11.5px, uppercase, letter-spacing 0.24em, amber, 500.
- Buttons: cream pills, 46px tall, padding 0 22px, ink 14px text in sentence case ("Order now", "See the menu", "Add to cart"), followed by "→" 14px apart. On hover they darken a little and the arrow moves 3px right; when pressed they scale to 0.97.
- Side padding: `clamp(20px, 4.2vw, 66px)`.

## 3. Header (fixed, 76px tall, above everything)

- **Left:** the logo "Maison Stack" in Bodoni Moda 600, `opsz` 18, 25px, normal case. Next to it the links Shop, Our story, Burgers, Visit (14px cream, 28px apart, with an underline that grows from the left on hover).
- **Right:** a cream "Cart" pill, 34px tall, ink 13px text, with a small filled cart icon. A yellow round counter badge (ink number) appears at its top-right once something is in the cart.
- **Colour:** transparent over the film. As soon as the film's stage starts to scroll away, the header gets a `rgba(18,12,8,0.86)` background, a 12px blur and a hairline bottom border.
- **Links:** "Our story" scrolls to chapter 2; Shop and Burgers go to the menu; Visit goes to the footer. Every scroll is smooth.

## 4. The film (a `section` 820vh tall)

The stage is sticky (`top: 0; height: 100svh; overflow: hidden`), background `#110a04`. It holds the canvas, a veil, the six chapter blocks, the chapter number, the index and a "Scroll" hint.

**Framing.** On a landscape screen wider than 759px (`min-aspect-ratio: 5/4`) the film is framed, not cropped: the canvas is 16:9, `min(88vw, 100svh × 1.62)` wide, centred and standing on the bottom edge of the stage. Its left and right 9% and its top 14% fade out with a CSS mask (two linear gradients, intersected), so the film melts into the stage colour. This keeps the burger in the middle third with clear space for the copy, as in a 16:9 shot. Otherwise the canvas covers the stage.

**Veil:** a left-to-right gradient of `#120c08`, 60% on the left edge, clear from 30% to 68%, then 55% at the right edge, plus 35% at the very top fading out by 18%.

**Scroll → film.** Track progress `p` runs from 0 to 1. With `step = p × 5`, step `k` runs from chapter `k` to chapter `k + 1`:

- For the first 24% of the step the film rests on chapter `k`'s picture.
- Over the middle 52% it plays to the next picture with an ease-in-out cubic.
- For the last 24% it rests on the next picture.

So `f = STOPS[k] + (STOPS[k+1] − STOPS[k]) × easeInOutCubic(clamp((local − 0.24) / 0.52))`, where `local = step − k`. The film always stands still while the copy is readable.

**Chapters.**

- **Visibility:** chapter `c` is visible by `1 − smoothstep(0.13, 0.32, |step − c|)`.
- **Animation:** apply it as opacity, up to 8px of blur and 24px of vertical travel. The copy rises in from below and lifts out upward.
- **Interaction:** blocks ignore the pointer except their buttons.

| # | Where | Eyebrow | Headline | Body |
|---|---|---|---|---|
| 01 | left, top `clamp(130px, 18vh, 170px)`, eyebrow 34px above the headline | SMASH BURGERS · GRIDDLED TO ORDER | SMASH / IT / HOT. (`h1`, large size) | — |
| 02 | right, vertically centred (+2vh) | THE CRUST | SEAR / THE / CRUST. | Ninety seconds a side, until the edges go lacy and the top turns deep mahogany. |
| 03 | left, top `clamp(120px, 17vh, 160px)` | THE CHEESE | MELT / IT / DOWN. | One slice, straight onto the heat, left alone until it runs over the edge. |
| 04 | right, centred (+2vh) | THE BUILD | STACK / IT / TALL. | Brioche, lettuce, tomato, pickles, patty, sauce. Every layer earns its place. |
| 05 | left, top as 03 | THE SAUCE | SAUCE / IT / UP. | House sauce, mixed every morning and poured on with a heavy hand. |
| 06 | right, centred | — | MAKE / HUNGER / WORTH / IT. | Smashed patties, melted cheese, real ingredients. The kind of burger worth every craving. + button "See the menu →" (to the menu) |

- **Right-hand blocks:** they sit `pad + 70px` from the right edge and are at most 26vw wide; chapter 06 sits `pad + 30px` from the right, at most 22vw wide.
- **Chapter 01 extra column:** at the bottom right, `pad + 4px` from the right edge, `min(330px, 24vw)` wide, its bottom at `clamp(110px, 14vh, 140px)`: "Fresh beef, a ripping-hot griddle and one hard press. Thin patties, loud crust, no shortcuts." then the button "Order now →", which goes to the menu.
- **Chapter 06 price tags:** three paper tags to the left of the burger, `clamp(130px, 11.4vw, 180px)` wide, `#ede6d8`, 2px radius, a deep soft shadow:
  - SINGLE at left 7.2vw, top 16vh, tilted −4°: "$9", "one patty, one cheese".
  - DOUBLE at left 22vw, top 20vh, tilted −3°: "$12", "the house favourite".
  - TRIPLE at left 8.2vw, top 51vh, tilted −2°: "$15", "for the very hungry".

  Each has the name in Bodoni caps, a hand-drawn squiggle (a 100 × 24 SVG path, gold stroke 1.8, about 72% of the tag width), the price in Bodoni and the note in small DM Sans. As chapter 06 arrives (`t = clamp(1 − |step − 5| / 0.42)`), the tags pop in one after the other: tag `i` fades in by `smoothstep(0.15 + 0.16i, 0.45 + 0.16i, t)` and scales from 0.6 to 1 with a slight overshoot (back-out), keeping its tilt; then each squiggle draws itself (stroke-dashoffset 130 → 0).

**Chapter number:** bottom left (bottom `clamp(34px, 7vh, 66px)`), Bodoni Moda 500 at `opsz` 28, `clamp(52px, 5.6vw, 92px)`, cream, reading "01" to "06" for the nearest chapter (`round(step)`). When it changes it fades out downward and back in.

**Index:** vertically centred on the right edge, it lists 01 to 06 (10.5px) with a 5px dot under each number and a 12px hairline between items. The current one is fully opaque and its dot turns yellow and grows 1.5×. The others are at 50%. Clicking one scrolls smoothly to that chapter's resting point: `track.top + (c / 5) × (track.height − innerHeight)`.

**Scroll hint:** centred at the bottom: "SCROLL" (10.5px, letter-spacing 0.3em, muted), with a 26px line that drips down under it on a loop. It hides once the visitor scrolls.

**Engine.**

- Progress: each frame, `target = clamp(−track.getBoundingClientRect().top / (track.height − innerHeight), 0, 1)`, eased `shown += (target − shown) × (1 − exp(−dt × 7))`, `dt` capped at 0.05s.
- Loading: frame 0 first, then the six chapter frames (0, 39, 63, 99, 138, 180), then every 16th, 8th, 4th, 2nd frame, then the rest, six downloads at a time. Never block the page.
- Painting while moving: the canvas is 1920 × 1080 (1280 × 720 on phones). The film position is `f × 180`. If the two light frames on either side are loaded, draw the lower one, then the upper one with `globalAlpha` equal to the fraction, so 12 frames a second reads as smooth. Otherwise draw the nearest loaded frame and keep trying.
- At rest (`|target − shown| < 0.0003`): snap to the nearest whole frame; after 120ms, request its sharp version and fade it in over 0.3s on top. Keep the last 16 sharp frames.

## 5. Menu

- **Section:** background `#17110d`, top corners rounded 28px, pulled up 28px so the corners sit over the end of the film; padding about 140px top and 110px bottom.
- **Header row:**
  - Left: the headline "THREE STACKS, / SMASHED / TO ORDER.".
  - Right, top-aligned, at most 300px wide and 5vw in from the right: "Same beef, same griddle, same sauce. Pick how tall you want it and we will do the rest." (14.5px).
- **Cards:** three equal columns, a 32px gap, `#1f1814`, 6px radius, a faint inner hairline.
  - The photo is 4:3, `object-fit: cover`, and zooms to 1.04 over 1.1s on hover. The card also gets a long dark shadow on hover.
  - Below the photo, padding 26px 32px 32px: the name (18px, 400, cream), the price (15px, 500, yellow), then a 44px "Add to cart →" button.
  - Contents: The Single / $9; The Double / $12; The Triple / $15.
- **Card entrance:** the cards rise 26px and fade in over 0.8s when they enter the viewport, staggered by 0.08s.
- **Cart:** each click adds one burger:
  - The header badge appears and counts the burgers added.
  - The Cart pill bumps: it scales to 1.12 and back with a springy ease.
  - The clicked button turns yellow and reads "Added ✓" for 1.4s.
  - A cream pill toast at the bottom centre says "<Burger> added to your order" for 2.2s.

  Clicking the Cart pill shows "<n> burgers in your order — ready in 8 minutes" ("1 burger" when there is one), or "Your cart is empty for now".

## 6. Visit (the yellow band)

- **Section:** background `#f4b61f`, ink text.
- **Two columns:**
  - Left: the eyebrow "VISIT · COME HUNGRY" (`#7a4f0c`) and the headline "HOT OFF / THE GRIDDLE.".
  - Right: three rows, each with an ink hairline at 22% on top, a caps label in ink at 60% and a value: Hours "Tuesday – Sunday / 12:00 – 23:00"; Griddle "27 Rue de la Fonte / Old Town"; Orders "hello@maisonstack.example" (a `mailto:` link).
- **Bottom row:** the logo (22px), "Beef, heat, pressure. © 2026" in ink at 62%, and "Back to the top ↑" at the right, which scrolls back to chapter 1.

## 7. Small screens

**Up to 1023px**

- Right-hand chapter blocks may be 34vw wide (chapter 06: 30vw). The chapter 01 column is 30vw. The DOUBLE tag moves to left 20vw.

**Up to 759px**

- **Header:** 64px tall, logo 22px; the links are hidden (logo and Cart remain).
- **Track:** 760vh.
- **Film:** sits in a band 36% from the top and 50% of the stage tall, `object-fit: cover`. Its top and bottom 14% fade out with a CSS mask. No veil.
- **Chapter blocks:** all start 92px from the top at full width. Headlines are 44px (64px for the first, 38px for chapter 06); eyebrows wrap at 68% width. The body text of chapters 02–06 is hidden, and so is the chapter 06 button.
- **Chapter 01 column:** pinned to the bottom (30px), 14px text, the button 42px tall.
- **Price tags:** in a centred row at the bottom (26px up, 8px apart), 100px wide, the middle one 8px lower.
- **Chapter number:** moves to the top right (78px from the top, 40px).
- **Index:** reduced to its dots, 8px from the right.
- **Scroll hint:** hidden.
- **Menu:** 20px corners; the header stacks and the cards go to one column.
- **Footer:** the columns stack.

## 8. Details

- The canvas is decorative (`aria-hidden`). All copy is real text, with a single `h1`. The index items are buttons; the price tags are a list labelled "Prices".
- The cart counter is announced through the Cart button's `aria-label` ("Cart, 2 items"), and the toast is a `role="status"` live region.
- `prefers-reduced-motion`: no scroll easing; no blur or travel on the copy; the tags appear without the pop; sharp frames swap in without a fade; cards appear without animation; the scroll hint does not drip.
- Focus rings: 2px amber outline with a 3px offset.
- No horizontal scroll at any width.

## 9. Checks

- **At the top:** the beef ball under falling salt over the hot plate, "SMASH IT HOT." large on the left, the paragraph and "Order now" at the bottom right, "01" bottom left and index 01 active.
- **Scrolling slowly:** the film moves smoothly both ways and stops on each chapter picture while its copy is on screen: the spatula scraping the smashed patty (02), the melted cheese (03), the burger floating in layers (04), the closed burger (05).
- **Chapter 06:** the burger with pickles at its foot, "MAKE HUNGER WORTH IT." on the right, and the three price tags popping in on the left one after the other, their squiggles drawing.
- **Stopping anywhere:** the picture sharpens within half a second, and one `frames/l/NNN.jpg` request appears.
- **Cart:** each "Add to cart" increments the yellow badge on the Cart pill and shows the toast.
- **Phone, 390 × 844:** the film band with the copy above it and nothing cropped.
- **Errors:** none in the console, and every frame request returns 200.
