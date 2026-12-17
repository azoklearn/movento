Build the one-page site of **Long Pull**, a Tokyo-style ramen bar where every bowl is pulled by hand. The top of the page is a film the visitor scrubs by scrolling: in a dark kitchen lit by orange lanterns, a cook kneads a ball of dough, pulls it into long noodles and swings them over his head. Then a ramen bowl appears in his raised hand, fills with broth and noodles, and the visitor picks its toppings in a small builder. The kitchen heats up (18 to 98 °C), the bowl comes to the centre between the words ORDER and UP., falls onto a cream page where it becomes a receipt, then drops into the box of an orange delivery trike that rides across a night street while its ETA counts down. A four-bowl menu and a dark footer close the page.

**The main idea: there is only one bowl.** It is a single fixed element above the whole page, made of stacked transparent pictures. It travels from the cook's hand to the trike, always carrying the toppings the visitor picked.

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop, two `position: sticky` stages, one `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`.

## 1. Assets (hosted, use these URLs as they are)

**The film.** A 15-second 1080p film, served as 181 still frames (12 per second of film), each in two sizes. The page never plays a video: it preloads the light frames and draws them on a canvas, and fetches the sharp copy only of the frame the film comes to rest on.

```
light (960 × 540):   https://movento.dev/prompt-assets/long-pull/assets/frames/s/<NNN>.jpg
sharp (1920 × 1080): https://movento.dev/prompt-assets/long-pull/assets/frames/l/<NNN>.jpg
```

`<NNN>` is the frame number on three digits, `000` to `180`. Frame `i` is the picture at `i / 12` seconds. Weight: about 10 MB for all light frames, about 210 KB per sharp frame.

The camera never moves: a dark kitchen, steaming pots on the left, shelves of bowls on the right, an orange paper lantern at each edge, a long wooden counter along the bottom.

| Frame | Seconds | Picture |
|---|---|---|
| **0** | 0 | The cook (cream T-shirt, navy apron) stands right of centre behind the counter, looking at a ball of dough |
| 6 – 38 | 0.5 – 3.2 | He steps to the dough and leans over it |
| **38** | 3.2 | Both hands pressing the dough in the middle of the picture |
| **56** | 4.7 | The dough is a flat oval under his hands |
| 56 – 97 | 4.7 – 8.1 | He lifts it, stretches it into a rope, then pulls his arms wide |
| **97 – 125** | 8.1 – 10.4 | Arms wide, a bundle of long thin noodles hanging in a U between his fists |
| 125 – 151 | 10.4 – 12.6 | He steps left and swings the noodles up |
| **151 – 180** | 12.6 – 15 | One fist high on the left, the noodles in a wide arc over his head to his other open hand. The right third of the picture is free |

**The bowl.** The first three are 1200 × 1031 and line up pixel for pixel: stack them at the same place.

- Empty bowl: `https://movento.dev/prompt-assets/long-pull/assets/bowl/empty.webp`
- With broth: `https://movento.dev/prompt-assets/long-pull/assets/bowl/broth.webp`
- With broth and noodles: `https://movento.dev/prompt-assets/long-pull/assets/bowl/noodles.webp`
- Toppings (transparent, 640px wide): `https://movento.dev/prompt-assets/long-pull/assets/bowl/chashu.webp`, `https://movento.dev/prompt-assets/long-pull/assets/bowl/egg.webp`, `https://movento.dev/prompt-assets/long-pull/assets/bowl/nori.webp`, `https://movento.dev/prompt-assets/long-pull/assets/bowl/chili.webp`

**The ride.**

- Night street, 1920 × 1080, empty sky, city skyline, lantern houses at both edges: `https://movento.dev/prompt-assets/long-pull/assets/ride/street.jpg`
- Trike and rider facing right, 1280 × 964, transparent, **without wheels**: `https://movento.dev/prompt-assets/long-pull/assets/ride/trike.webp`
- One wheel, 420 × 420, transparent: `https://movento.dev/prompt-assets/long-pull/assets/ride/wheel.webp`
- Orange moon, 420 × 420, transparent: `https://movento.dev/prompt-assets/long-pull/assets/ride/moon.webp`
- Cloud strip, 1600 × 506, transparent: `https://movento.dev/prompt-assets/long-pull/assets/ride/clouds.webp`

## 2. Look

- **Colours:** ink `#0c0b11`; film stage `#0a0909`; cream `#f2ece1` (text on dark, background of the receipt and the menu); orange `#e9693b` (hover `#f07a4d`); ride background `#070418`. Secondary text is cream at 66%, or ink at 76–78% on cream.
- **Fonts** (Google Fonts, self-hosted as woff2 is fine):
  - **Anton** for the logo, the header links, every headline, prices and counters: uppercase, weight 400, line-height about 1 to 1.06.
  - **Inter** (variable) for everything else.
- **Two-colour headlines:** one word or phrase in orange, the rest in cream (ink on cream sections).
- **Sizes:**
  - "LONG PULL": `clamp(72px, min(9.9vw, 18vh), 176px)`.
  - Film titles: `clamp(42px, min(4.2vw, 7.4vh), 80px)`. Keep them this small: "SWINGS." has to stop before the cook's raised fist.
  - Receipt and menu headlines: `clamp(54px, 6.7vw, 104px)`. "OR WE RIDE.": `clamp(64px, min(8.6vw, 15vh), 150px)`.
  - Eyebrows: 12.5px Inter 700, uppercase, letter-spacing 0.18em. Body: 14.5 to 16px.
- **Buttons:** 50px pills. Orange with white text, or an ink outline that fills with ink on hover. Scale 0.97 when pressed.
- **Side padding:** `--pad: clamp(20px, 3.7vw, 60px)`; the cream sections and the footer add 1.2vw.

## 3. Header (fixed, 66px tall, above everything)

- **Left:** THE BOWL, DELIVERY. **Centre:** the logo LONG ● PULL, the dot being an orange disc 0.68em wide. **Right:** MENU and a 46px orange pill PULL A BOWL. All in Anton, 16.5px (logo 28px). Links get an orange underline that grows from the left on hover.
- **Colour:** cream text on no background over dark sections; ink text on a solid cream bar over cream sections. Switch to cream when a cream section's top is within 12px of the window's top, and back when the next dark section's top is within 48px.
- **Links:** THE BOWL → the receipt. DELIVERY → the ride. MENU → the menu. PULL A BOWL → the builder moment inside the film (`u = 5.68`, see below). The logo → the top. Smooth scroll.

## 4. The film (a `section` 1070svh tall with a sticky 100svh stage)

Scroll progress is measured in screens: `u` runs from 0 to 9.7 across the section. Follow it with an easing of `1 − exp(−8·dt)` per frame, so the page glides.

**Scroll → film**, linear between these points (`u` → seconds): 0 → 0, 0.32 → 0.5, 0.95 → 3.2, 1.6 → 4.7, 2.15 → 8.1, 2.85 → 10.4, 3.42 → 12.6, 4.15 → 15. After 4.15 the last picture stays.

**Engine.**

- The canvas is 1920 × 1080 (1280 × 720 on phones) and is placed with a CSS transform.
- Load frame 0 first, then the frames of the table above, then every 16th, 8th, 4th, 2nd and finally all, six at a time. While a frame is missing, draw the nearest one loaded.
- While scrolling, cross-fade the two neighbouring light frames. After 120 ms at rest, load the sharp frame and fade it in over 0.3 s. Keep at most 12 sharp frames.

**Framing.** The film is `max(100vw, 100vh × 16/9 × 0.86)` wide. If it is shorter than the window it stands on the bottom edge and the dark ceiling continues above it; if it is taller, 60% of the excess is cut from the top. If it is wider than 1.15 × the window, the crop starts to follow the cook (fully at 1.6 ×); his horizontal centre by seconds: 0 → 0.69, 2.4 → 0.575, 6 → 0.52, 10.8 → 0.52, 12.4 → 0.385.

**Veil:** a dark gradient from the bottom-left corner (82% to clear at 52%), and a fade from solid `#0a0909` at the film's top edge to clear 130px lower, so the edge of the picture never shows.

**Titles.** Letters come out of a 12px blur one after the other over 0.3 of `u`. The whole block then fades and blurs out over 0.2.

| `u` in → out | Where | Copy |
|---|---|---|
| on load → 0.42 | bottom left | Eyebrow "TOKYO STYLE · PULLED BY HAND", `h1` "LONG PULL", "Every bowl pulled by hand and swung high. You pick what lands in it.", a dark outlined pill with a phone icon "(555) 555-0142" |
| 0.85 → 1.65 | top left, two lines | NO / MACHINES. |
| 2.05 → 2.85 | top left, two lines | PULLED / **LONG.** |
| 3.3 → 4.05 | top left, two lines | THEN IT / **SWINGS.** |
| 4.35 → 5.15 | bottom left | BROTH. **NOODLES.** and "Twelve-hour broth first, then the pull." |
| 7.35 → 8.45 | bottom left | A huge counter (`clamp(120px, min(15vw, 27vh), 260px)`) "18 °C", eyebrow "BROTH ROLLING · 12 HRS" |
| 9.02 → the stage leaves | centre | ORDER [bowl] UP. |

Bold is orange.

**What happens over the last picture:**

- **4.2 – 4.42:** the empty bowl pops in (a small overshoot) on the raised fist.
- **4.5 – 4.68:** the broth layer fades in. **4.82 – 5.0:** the noodles.
- **5.3 – 7.24:** the builder panel (section 5).
- **7.2 – 8.75:** the scene dims by up to 70% under a red-orange radial glow rising from the bottom. Between 7.45 and 8.3 the counter goes from 18 to 98. Three soft blurred puffs of steam rise from the bowl.
- **8.55 – 9.15:** the bowl grows and moves to the centre of the window. A dim of 50% and 40% of the glow stay.
- **9.02:** "ORDER" and "UP." appear on each side of the bowl, at half its width + 1.8vw from the centre. They fade out over the first 30% of a screen once the stage starts to leave.

## 5. The builder

A dark panel on the right, vertically centred (18px lower): `clamp(330px, 27.5vw, 430px)` wide, `rgba(16,15,24,0.9)`, 22px radius, a hairline border. It appears out of a 14px blur and is `inert` while hidden.

- Eyebrow "STEP IN · LARGE BOWL", headline "NOW IT'S / **YOURS.**", "Pick what goes in. Tap again to take it off."
- Four toggle buttons in a 2 × 2 grid, each with its topping picture, name and price: Chashu +$3, Ajitama egg +$2, Nori +$1, Chili oil +$1. When on: orange border, 18% orange fill, and an orange tick that pops in at the bottom right.
- A wide orange button: "FIRE IT" on the left, the total on the right. The bowl alone is $15.
- A note under it by number of toppings: 0 "Plain and proud.", 1 "Good start.", 2 and 3 "Now we're talking.", 4 "The full pull."

**Picking** a topping makes it fly in 0.46 s from the counter (36.5% across and 83% down the film) to its place in the bowl, turning as it goes; the bowl dips a little when it lands. Taking it off lifts and fades it.

**Before the visitor touches anything**, scrolling through the builder adds the toppings one by one, at `u` = 5.8 (chashu), 6.08 (egg), 6.36 (nori) and 6.64 (chili), and removes them when scrolling back. After the first click, the choice is theirs and scrolling never changes it.

**FIRE IT:** a light streak crosses the button, the note says "Firing it…", the order time is fixed, and after 0.45 s the page scrolls by itself to `u` = 9.55 in 4.2 s, through the heat to ORDER UP. Any wheel, touch, key or mouse press stops that scroll.

## 6. The travelling bowl

One `position: fixed` element, `pointer-events: none`, above the sections and below the header. Layers from back to front: empty, broth, noodles, nori, chili, chashu, egg. Toppings as a percentage of the bowl's box (left, top, width): nori 54, −14, 31; chili 40.5, 18, 27; chashu 9.5, 22, 46; egg 51, 24, 40.

Each frame, compute its centre and width from the page, and apply one `transform`:

1. **In the hand:** centre at 26.2% across and 19% down the film, width 17.8% of the film. It sways by about 1°.
2. **Order up:** centre of the window, width `min(31vw, 54vh)`.
3. **On the receipt:** as the stage leaves (from 4% to 86% of a screen), it moves to the empty slot on the right of the cream section. It must not slide under the header: when the slot goes higher, the bowl waits just below the header, and its shadow and caption fade.
4. **Into the trike:** as the ride section comes up (12% to 98% of a screen), it goes down, then across **above** the rider's head, shrinking to 80% of the box's width, then drops into the box and fades. Keep it at about 1.76 box widths above the box until the last fifth, so it never covers the headline or the rider.

## 7. The receipt (cream, at least one screen tall, two columns)

- **Left:** "HOT IN **14 MIN.**"; a Pickup / Delivery toggle (ink pill on the active side); the order lines ("Large tonkotsu ramen $15.00", then each topping); a hairline; "TOTAL" and the sum in 54px Anton; one sentence; an orange "Call it in · 555-0142" (a `tel:` link) and an outlined "Build another".
- **The sentence:** pickup: "Ready for pickup at **2:36 PM**. Walk in, say your name, grab it hot."; delivery: "At your door at **2:36 PM**. Free within two miles, tracked live below." The time is the visitor's clock + 14 minutes; it updates until FIRE IT fixes it.
- **Right:** the slot where the bowl lands, `min(540px, 100%, 66vh)` wide, a soft shadow under it and the caption "A BOWL PULLED TO ORDER", both fading in once the bowl has landed.
- **Build another** empties the bowl and scrolls back to the builder.

## 8. The ride (a `section` 360svh tall with a sticky stage)

- **Back to front:** the street (anchored to the bottom, 10% wider than the window, sliding slightly against the trike); the moon (73.5% from the left, 11% from the top, `clamp(84px, min(9.3vw, 17vh), 170px)`, a wide orange glow, a solid `#e8710f` behind it); the cloud strip repeating across the top 58% at 70% opacity, drifting slowly by itself and a little with the scroll; a light dark veil at the top and bottom.
- **Copy, top left:** eyebrow "DELIVERY · TRACKED LIVE", "OR WE **RIDE.**" (letters out of a blur as the section arrives), then a dark blue outlined pill "ETA 14 MIN". The pill appears only once the bowl is in the box.
- **The trike:** `min(29.5vw, 50vh)` wide, 10.8% from the bottom. The two wheels sit behind the body, as a percentage of its box (left, top, width): rear 4.95, 63.95, 26.4; front 69.51, 61.45, 28.1. The box is at 3.3, 27, 30.5 × 34.7%. A soft dark shadow under it and a blurred pale beam from the headlamp.
- **Motion:** over the section it rides from the left edge to the right edge (ease-in-out, from 6% to 92% of the progress). The wheels turn by the distance covered (× 2.6, because the street moves too), and the body bobs by 1px.
- **ETA:** counts from 14 to 1; from 94% of the progress it says "HERE" without "MIN".
- **Four steps** along the bottom, spread across the width, each with a time: Fired (−4 min), Boxed (−1), On the move (+1), At your door (+14), all from the order time. Done steps are orange, the current one white, the next ones grey. "On the move" is current until the trike arrives, then "At your door".
- **The road:** a line of amber dashes (34px on, 28px off, 3px thick) 24px from the bottom, moving backwards with the trike.

## 9. Menu and footer

**Menu** (cream): the headline "ONE BROTH. **FOUR WAYS.**" and, on the right, "Same twelve-hour tonkotsu, same noodles, pulled when you order. Start from one of ours, then change it." Four columns, each a bowl built from the same layers, with a soft shadow, a hairline, the name and the price in 27px Anton, one line of text and an outlined "Pull this one". The cards rise and fade in one after the other; the bowl lifts and tilts on hover.

| Name | Toppings | Price | Text |
|---|---|---|---|
| Plain and proud | none | $15 | Broth and noodles. Nothing to hide behind. |
| Red eye | egg, chili oil | $18 | Ajitama egg and chili oil. For the late ones. |
| Counter regular | chashu, nori | $19 | Chashu and nori, the way the cooks eat it. |
| The full pull | all four | $22 | Chashu, egg, nori, chili oil. Everything lands. |

"Pull this one" puts those toppings in the travelling bowl and scrolls to the receipt, which shows that order.

**Footer** (ink): four columns with orange Anton titles: COUNTER "Every night / 5 PM to 1 AM"; FIND US "14 Lantern Row / Down the steps"; CALL IT IN "(555) 555-0142 / Twelve seats, no bookings"; GO TO, links to the four places. Then the logo at 22vw across the full width with a round orange dot, and a last line: "© 2026 Long Pull", "Back to the top".

## 10. Small screens

**Up to 1100px:** header gaps 28px, smaller names and ticks in the builder (the tick must not cover "Ajitama egg"), the menu in two columns.

**Up to 760px:**

- **Header:** 60px; only the logo (left) and the pill.
- **Film:** a band starting 52px from the top, 55% of the window tall, cropped around the cook with the centres given in section 4. The rest of the stage is dark: all titles go to the bottom, at `min(19vw, 12vh)`.
- **Builder:** a sheet 12px from the sides and the bottom. The headline is on one line, the buttons are 66px tall with the picture on the left and the tick at the top right.
- **Order up:** ORDER above the bowl, UP. below it; the bowl is `min(72vw, 40vh)` wide. The words are gone after 10% of a screen of scroll, before the bowl's foot reaches UP.
- **Receipt:** one column, the bowl first (`min(300px, 78vw, 38vh)`). Here the bowl does **not** wait under the header: it scrolls away with the receipt. A small bowl then fades in above the trike and drops into its box.
- **Ride:** 300svh. Moon at 68% / 34%, trike `min(62vw, 42vh)` wide, 13.6% from the bottom; the street is 160% of the window wide and slides more.
- **Menu:** one column. **Footer:** two columns.

## 11. Details

- The canvas and the travelling bowl are `aria-hidden`. All copy is real text with a single `h1`; titles split into letters keep their text in an `aria-label`. Toppings and the toggle use `aria-pressed`; the note is a `role="status"`.
- `prefers-reduced-motion`: no scroll easing, no blur, no flight, sway, steam or drifting clouds; titles only fade; links and FIRE IT jump straight to their place; sharp frames swap in at once.
- Focus rings: 2px orange, 3px offset. No horizontal scroll at any width.

## 12. Checks

- **At the top:** the cook on the right looking at the dough, both lanterns whole at 1440 × 900, "LONG PULL" at the bottom left.
- **Scrolling slowly:** kneading with NO MACHINES., the noodles hanging in a U with PULLED LONG., the arc with THEN IT SWINGS. (the full stop does not touch the fist).
- **Builder:** untouched, the four toppings land while scrolling and the price goes from $15 to $22. After one click, only clicks change it. FIRE IT plays through to ORDER UP.
- **Between the receipt and the ride:** stop at several depths; the bowl never covers the headline, the ETA or the rider's face.
- **Receipt:** its lines and total match the bowl. "Pull this one" on Red eye gives $18.00 with egg and chili oil.
- **Ride:** the wheels turn, the ETA falls from 14 to 1 then says HERE, and "At your door" turns white.
- **Phone, 390 × 844:** the film band on top, the titles under it, the builder sheet fully visible.
- **Errors:** none in the console, and every request returns 200.
