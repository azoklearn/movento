## FreshBox — Fast Food & Restaurant Landing Prompt

Build a **single-page landing site** for **FreshBox**, a burger / pizza / fast-food restaurant. The look is **warm and appetising**: cream (`#fff7e8`) page, deep tomato-red (`#920711`) bands, a condensed all-caps display face (Tanker) for headings, cut-out food photography floating over a wavy red hero, and orange-fill hover buttons with diagonal corners.

**Stack (pinned):** vanilla **HTML5 + CSS + JavaScript**, three files: `index.html`, `css/style.css`, `js/main.js`. No framework, no build step, no external JS library. Icons are inline SVG. All motion is CSS transitions + the Web Animations API + `IntersectionObserver`. Respect `prefers-reduced-motion: reduce` (show everything in its final state, no carousel / ticker / counter motion).

**Breakpoints (use exactly these):**
- Desktop: `min-width: 1200px`
- Tablet: `768px – 1199.98px`
- Phone: `max-width: 767.98px`

**Head:**
- `<title>FreshBox — Fast Food &amp; Restaurant Framer Template</title>`
- `<meta name="viewport" content="width=device-width, initial-scale=1">`
- Meta description / og:description (use restaurant copy, not the old grocery text): `FreshBox is a modern fast food & restaurant website — fresh burgers, stone-baked pizza, catering and table booking.`
- Favicon: `https://framerusercontent.com/images/XDhymzkEA6AaDsbEusR7acKypTQ.svg`
- Apple touch icon: `https://framerusercontent.com/images/X5hDat06E74iJTnTptDu3q5suYg.png`
- og:image / twitter:image: `https://framerusercontent.com/images/88MPTeWoZPXJQAtG5sf59gE45JE.png` (`twitter:card` = `summary_large_image`)
- No analytics, no Framer scripts, no editor bar, no "Made in Framer" badge.

---

### 1. Fonts

Load with `@font-face` (`font-display: swap`) from these hosted files:

```css
@font-face { font-family: "Tanker"; src: url("https://framerusercontent.com/third-party-assets/fontshare/wf/ATKS7EHYU4PKFTXRA4UFAHPY7XS75QMY/OYTCFLQCR7FVKK7FIO7TCJPY4YG22I3S/GKSURDSYOFIC3Y6F5SMWSENDSAB2YMKC.woff2"); font-weight: 400; }
@font-face { font-family: "Inter Display"; src: url("https://framerusercontent.com/assets/bHYNJqzTyl2lqvmMiRRS6Y16Es.woff2"); font-weight: 400; }
@font-face { font-family: "Inter Display"; src: url("https://framerusercontent.com/assets/iwWTDc49ENF2tCHbqlNARXw6Ug.woff2"); font-weight: 500; }
@font-face { font-family: "Inter Display"; src: url("https://framerusercontent.com/assets/PfdOpgzFf7N2Uye9JX7xRKYTgSc.woff2"); font-weight: 600; }
@font-face { font-family: "Inter Display"; src: url("https://framerusercontent.com/assets/qITWJ2WdG0wrgQPDb8lvnYnTXDg.woff2"); font-weight: 700; }
@font-face { font-family: "Inter Display"; src: url("https://framerusercontent.com/assets/P0JCAnd2N1Q6qwTQohre3XmQ.woff2"); font-weight: 400; font-style: italic; }
@font-face { font-family: "Inter Display"; src: url("https://framerusercontent.com/assets/RkMAGv2iAm3rw7tZzs7FaZf0rM.woff2"); font-weight: 500; font-style: italic; }
@font-face { font-family: "Inter Display"; src: url("https://framerusercontent.com/assets/MzumQQZJQBC6KM1omtmwOtsogtI.woff2"); font-weight: 700; font-style: italic; }
@font-face { font-family: "Inter"; src: url("https://framerusercontent.com/assets/GrgcKwrN6d3Uz8EwcLHZxwEfC4.woff2"); font-weight: 400; }
@font-face { font-family: "Inter"; src: url("https://framerusercontent.com/assets/syRNPWzAMIrcJ3wIlPIP43KjQs.woff2"); font-weight: 700; }
@font-face { font-family: "Inter"; src: url("https://framerusercontent.com/assets/pKRFNWFoZl77qYCAIp84lN1h944.woff2"); font-weight: 400; font-style: italic; }
@font-face { font-family: "Inter"; src: url("https://framerusercontent.com/assets/ia3uin3hQWqDrVloC1zEtYHWw.woff2"); font-weight: 700; font-style: italic; }
```

- **Tanker** (weight 400 only, an uppercase condensed display face) — every heading (h1–h4), prices-free titles, badge percentages, counters.
- **Inter Display** — all body copy, nav, buttons, labels.

### 2. Colours

```css
:root {
  --cream:      #fff7e8;   /* page + light sections */
  --red:        #920711;   /* red sections, active nav, accents */
  --red-dark:   #5f070d;   /* buttons, menu / feature cards */
  --red-deep:   #2c0205;   /* bottom of catering-card gradient */
  --red-70:     #920711b3; /* CTA paragraph */
  --orange:     #fc9e25;   /* button hover fill, discount pill */
  --brown:      #482820;   /* headings & nav text on cream */
  --taupe:      #7f675c;   /* body text on cream */
  --grey-light: #e9e9e9;   /* body text on red */
  --white:      #ffffff;
  --white-50:   #ffffff80; /* footer divider line */
  --green:      #0a4d3b;   /* (token, used in green burger art) */
  --cream-2:    #ffeabe;
}
html, body { background: var(--cream); overflow-x: clip; scroll-behavior: smooth; }
```

### 3. Type scale (desktop / tablet / phone)

| Role | Font | Size | Line-height | Letter-spacing | Default colour |
|---|---|---|---|---|---|
| H1 hero | Tanker 400 | 80 / 68 / 48px | 1.15 | -0.025em | white |
| H2 section title | Tanker 400 | 48 / 36 / 32px | 1.2 | 0 | `--brown` (white on red) |
| H3 offer card | Tanker 400 | 32 / 28 / 24px | 1.2 | 0 | white |
| H4 card title | Tanker 400 | 24 / 22 / 22px | 1.2 | 0.02em | white or brown |
| Nav link / big label | Inter Display 400 | 18px | 1.5 | 0 | `--brown` |
| Lead paragraph | Inter Display 500 | 16px | 1.5 | 0 | `--taupe` |
| Body | Inter Display 400 | 16px | 1.5 | 0 | `--taupe` |
| Tag label | Inter Display 400 | 14px | 1.7 | 0 | `--brown` |
| Footer column heading | Inter Display 600 | 20px | 1.7 | 0 | white |

Headings use `text-wrap: balance`.

### 4. Shared components

**Section tag (eyebrow pill):** inline-flex, `gap: 10px`, `padding: 4px 24px`, no background or border. A 6×6px round dot + 14px label. On cream sections dot = `--red`, label = `--brown`; on red sections dot and label = white.

**Section layout:** each section is full-width, content wrapper `max-width: 1120px; margin: 0 auto`. Vertical gap between section header and body = 64px (40px in Testimonials). Section paddings (desktop / tablet / phone):
- Hero: see §6.
- Categories: `60px 0` / `40px 0` / `30px 20px`.
- Offers and Blog: `60px 30px 120px` / `40px 30px 80px` / `30px 20px 60px`.
- Menu, About, Why Choose Us, Catering, Testimonials: `120px 30px` / `80px 30px` / `60px 20px`.
- FAQ: `120px 30px 60px` / `80px 30px 40px` / `60px 20px 30px`.
- Gallery: `60px 30px` / `40px 30px` / `30px 20px`.

Backgrounds: Hero, Categories, Offers, About, Catering, FAQ, Gallery, Blog = `--cream`; Menu, Why Choose Us, Testimonials = `--red`.

**Arrow button (primary CTA — "Contact Us", "Book Your Table", "Explore Menu", "Explore Blog", "Order Now" in CTA, "Read Article"):**
- `display: inline-flex; align-items: center; gap: 10px; padding: 12px 40px; position: relative; overflow: hidden;`
- Asymmetric corners: `border-radius: 40px 0 40px 0` (top-left and bottom-right 40px, the other two square).
- Background `--red-dark` (`--red` for "Book Your Table" in About, "Explore Blog" and "Read Article").
- Label: Inter Display 16px white, `z-index: 1`.
- Icon: 24×24 inline SVG arrow pointing up-right, white stroke 2, round caps: `<svg viewBox="0 0 24 24"><path d="M 0 8 L 8 0 M 8 0 L 8 5 M 8 0 L 3 0" transform="translate(8 8)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`.
- Hover fill: an absolutely positioned layer (same corner radii, `--orange`, full width/height, `bottom: -40px; left: 0; transform: scale(0.1)`). On hover it goes to `bottom: 3px; transform: none` (transition `transform .4s linear, bottom .4s linear`), so an orange slab rises and grows behind the label. The arrow rotates 45° on hover (`transition: transform .4s linear`).

**White pill button with flame ("Order Now" in offer cards):** `padding: 8px 24px; gap: 12px; background: #fff; border-radius: 40px 0 40px 0;` label Inter Display 500 16px `--brown`, followed by a 24px flame icon `https://framerusercontent.com/images/BAruMtP09ylMxhxVyDeiWUp9Jks.svg`. Same orange rising layer on hover, and the label turns white (`transition: color .4s linear`).

**Scroll reveal:** almost every block starts hidden and animates in once when it enters the viewport (`IntersectionObserver`, threshold 0), duration ~1s with a soft spring ease `cubic-bezier(.22,.9,.3,1)`:
- Tags, titles, paragraphs, buttons: from `opacity:0; translateY(60px)`.
- Offer cards V1/V2 and image blocks (video, gallery, FAQ list): from `translateY(100px)`; offer card V3 from `translateX(100px)`.
- Menu cards, feature cards, catering cards, blog cards, phone testimonial cards: from `opacity:0; scale(0.5)`.
- Counter row: from `translateY(20px)`.
- CTA food images: left one from `translateX(-150px)`, right one from `translateX(150px)`.
- Stagger siblings with delays 0.1 / 0.2 / 0.3 / 0.4 / 0.5 / 0.6s (title 0.1, paragraph 0.2, button 0.3; cards 0.3, 0.4, 0.5, 0.6).

---

### 5. Header (fixed)

- `position: fixed; top: 0; left: 50%; transform: translateX(-50%); z-index: 10; width: 100%; display: flex; justify-content: center`.
- On load it drops in: from `translateY(-100px)`, opacity 0 → 1, spring, delay 0.1s.

**Desktop (≥1200px) bar:** `width: 1080px; max-width: 100%; padding: 16px 32px; background: --cream; border-radius: 0 0 30px 30px`. Row, `justify-content: space-between; align-items: center`.
- Left: logo image `https://framerusercontent.com/images/4V0XvuRqNZgZlZ6hbED1Lm2yt9I.png`, 104×30px (orange outlined "FRESHBOX" wordmark), links to `#top`.
- Centre: links with `gap: 20px`, Inter Display 18px `--brown`: **Home** (`#top`, active), **Menu** (`#menu-section`), **Offers** (`#offer-section`), **Event** (`#catering-section`), **About** (`#about-section`), **Blog** (`#blog-section`). Each link has a 1px underline below it (full text width, `padding-bottom: 1px`). Active link: colour `--red` and underline visible (`--red`). Others: underline `opacity: 0`; on hover the text turns `--red` and the underline fades in (0.4s `cubic-bezier(.44,0,.56,1)`).
- Right: arrow button **Contact Us** (`#contact`, `--red-dark`).

**Tablet & phone (<1200px) bar:** full-width cream bar, no rounded corners, `padding: 20px`. Logo left, hamburger right: 40×40 `--red` square with `border-radius: 5px`, two white 20×2px bars at 37.5% and 62.5% height. Clicking toggles the menu:
- Bars move to the vertical centre and rotate to ±45° (an X), 0.4s `cubic-bezier(.44,0,.56,1)`.
- A full-height panel opens under the logo row (`height: 100vh`, cream, 1px `--red` top border, `padding: 20px`, column, `gap: 16px`) listing **Home, Menu, Offers, Event, About, Blog, Contact** (Inter Display 18px `--brown`, same underline hover). Items fade/slide in from `translateY(-10px)` with 40ms stagger. Page scroll is locked while open; clicking a link closes the menu; resizing to desktop closes it.

---

### 6. Hero section ("Crafted for Cravings")

Section: `--cream` background, `overflow: clip`, position relative. Desktop inner frame `padding: 150px 30px 60px` (tablet `150px 30px …`, phone `padding: 100px 20px 0`).

**Red wave:** an absolutely positioned SVG behind everything (`z-index: 0; top: -3px; left: -1%; width: 102%; height: 768px`, tablet height 637px, phone height 100%). Use `preserveAspectRatio="none"`:

```html
<svg viewBox="-1 -1 1202 768" preserveAspectRatio="none"><path d="M0 0V513H133.087C198.114 513 258.629 546.24 293.512 601.118C350.803 691.249 471.079 716.508 559.788 657.039L634.532 606.931C707.09 558.289 802.619 561.472 871.778 614.836C937.96 665.904 1028.67 671.221 1100.36 628.237L1200 568.5V0H0Z" fill="#920711"/></svg>
```

So the top ~2/3 of the hero is red, ending in a soft wave; the bottom is cream.

**Decor (static, desktop):**
- Falling chillies cluster top-left: `https://framerusercontent.com/images/efZbiaxkt4S7qZOEiT35wKtzlA.png`, 281×274px, `top: 97px; left: -34px`.
- Falling cherry tomatoes and basil top-right: `https://framerusercontent.com/images/MI9CJPJjOLwLa8oeaVKPWbwChzM.png`, 346×347px, `top: 107px; right: -84px`.

**Copy (centred, z-index 1, max-width 664px, gap 16px; content block has `padding-bottom: 416px` on desktop, 280px tablet, 120px phone, to leave room for the food):**
- Tag (white dot + white 18px Inter Display): **Fresh • Fast • Flavorful**
- H1 (white, Tanker 80/68/48px, centred): **Crafted for Cravings Served with Perfection**
- Both appear on load from `translateY(60px)`, spring, delay 0.1s.

**Food carousel (six absolutely positioned cut-out layers, `object-fit: cover`):**

Images:
- Salad bowl: `https://framerusercontent.com/images/hXqR9wP2PmGMjgu4zIGdxkTbiRw.png`
- Burger with sauce splash: `https://framerusercontent.com/images/kZ1AHLZFQ9NSUnVYH0vsag03Cvk.png`
- Tilted burger: `https://framerusercontent.com/images/zOewDJhXAeRdBt4kpWy6aStvzg.png`
- Margherita pizza: `https://framerusercontent.com/images/oLgh5qLEZk1Z56ZHctTJR2hEFkI.png`

Layers (A–F) and their desktop positions in the three states. All positions are `bottom`/`left`/`right` inside the hero frame; layers that are off-canvas are simply clipped.

| Layer | Image | State 1 (initial) | State 2 | State 3 |
|---|---|---|---|---|
| A | salad bowl | 298×298, bottom 223, left -113 | left -392 (exits left) | left -758 |
| B | splash burger (tilted burger in state 2) | **centre hero**: 702×452, bottom 73, left calc(45.75% − 351px), z 2, `rotate(-9deg)` | 298×298, bottom 228, left -30, rotate -9° | 298×298, bottom 264, left -457 |
| C | pizza | 505×337, bottom 94, right -175 | **centre hero**: 662×452, bottom 49, left calc(47.75% − 331px), z 2 | 298×298, bottom 194, left -94 |
| D | salad bowl | 298×298, bottom 133, right -360 (hidden) | right -96 | **centre hero**: 535×519, bottom 0, left calc(48.83% − 267.5px), z 2 |
| E | tilted burger | 298×298, bottom 133, right -669 | right -419 | 324×324, bottom 124, right -32, rotate -9° |
| F | pizza | 298×298, bottom 133, right -1009 | right -806 | right -341 |

Behaviour:
- On load, layers A, B, C rise from `translateY(60px)`, opacity 0 → 1 (0.7s, ease `cubic-bezier(.44,0,.56,1)`, delay 0.4s); B ends at `rotate(-9deg)`.
- 1.2s after load, then every **3s**: advance State 1 → 2 → 3 → 1. Animate each layer from its old box to its new box with a FLIP transform (translate + scale + rotation), **1.1s**, ease `cubic-bezier(.2,.85,.25,1)`. Pause while the tab is hidden.
- The result: the big centre dish rotates burger → pizza → salad bowl, with the next dish sliding in from the right and the previous one shrinking to the left.

Tablet layout (state 1): salad 230×230 top 330 left -49; splash burger 465×299 bottom 66 centred (`left: calc(49.09% − 232.5px)`), rotate -9°; pizza 345×230 bottom 26 right -99; off-canvas layers 220px at bottom 23, right -290 / -525 / -785. Phone (state 1): salad 122px bottom 0 left -47; splash burger 235×150 bottom -3 centred, rotate -9°; pizza 186×124 bottom 5 right -71; off-canvas 122px at right -204 / -355 / -535. Tablet and phone cycle through the same three states with proportionally scaled positions (tablet state 3 tilts the burger -12°).

---

### 7. Categories section (`#categorie-section`)

Header (centred, max-width 696px, gap 16px):
- Tag: **Categories**
- H2: **Explore Our Popular Dishes**
- Lead (Inter Display 500, `--taupe`, centred): **Discover a variety of freshly prepared meals, crafted to satisfy every craving with rich flavors, premium ingredients, and delightful taste experience for everyone.**

**Infinite ticker** (full section width, `overflow-x: clip`): a row of items, `gap: 12px`, scrolling **right-to-left at 75px per second**, endless (clone the set until it covers 2× viewport width; loop seamlessly; does not slow on hover). Each item: column, `gap: 16px`, width 177px, centred; a 177×178px image with `border-radius: 10px`, `object-fit: cover`, then a 16px Inter Display 500 `--brown` label. On tablet/phone item images are 145px tall (aspect 1.22).

Items in order (labels exactly as on the live site):
1. `https://framerusercontent.com/images/kvPVAAWFeVR4t13Jrj2VdVIIu8w.png` — **Burger**
2. `https://framerusercontent.com/images/rwuiZgFnQOwvF0OJSq0FrL7lX8.png` — **Pizza**
3. `https://framerusercontent.com/images/olua11LiLGixBmZar3RLrl6Of0.png` — **Fried Chicken**
4. `https://framerusercontent.com/images/egmqsnkCPbkqWBi6grH37s18ULA.png` — **French Fries**
5. `https://framerusercontent.com/images/mT85liBc3WncZAZjOYPm0hxwqw.png` — **Sandwich**
6. `https://framerusercontent.com/images/R3hDGTxsRwb7RxBngwboES0Mm10.png` — **Sandwich** (pasta photo; live label)
7. `https://framerusercontent.com/images/rajT3ykS2nZOMcmFbyOUMvQDnY.png` — **Pasta** (poke-bowl photo; live label)

---

### 8. Special Offers section (`#offer-section`)

Header (centred, max-width 696px):
- Tag: **Special Offers**
- H2: **Delicious Deals You Can’t Miss**
- Lead: **Enjoy your favorite meals at unbeatable prices — freshly made and full of flavor with delicious ingredients, great quality, amazing taste, and satisfying portions for everyone.**

Cards: row, `gap: 24px`. Left column (`flex: 1`, column, gap 24px) holds cards V1 and V2; right card V3 (`flex: 1; max-width: 572px`). All cards: `border-radius: 20px; padding: 24px; overflow: hidden; position: relative`, full-bleed background image (`object-fit: cover`). Text sits above at `z-index: 2`.

**Card V1 — Chef’s Selection** (column, gap 88px between text block and button):
- Background: `https://framerusercontent.com/images/PDrjHbZPzqvaYnSBHOi3BevkHEA.png` (orange-yellow gradient with a bowl of glazed chicken on the right).
- Text block (max-width 209px, gap 12px): small label **Chef’s Selection** (16px 500, `#e9e9e9`), H3 **Freshly Prepared Served at Its Best** (white).
- Button: white pill **Order Now** + flame, links `#menu-section`.
- Badge: yellow starburst `https://framerusercontent.com/images/3Pzdh2wAuyNnoARYxr1z1XxY.png`, 126×126 (110px phone), absolutely at `top: 50%; right: 170px; transform: translateY(-50%)`. Centred inside: **Save up to** (16px 500 `--taupe`) and **40%** (Tanker 24px `--brown`), gap 8px.

**Card V2 — Oven Special** (same structure, text max-width 230px):
- Background: `https://framerusercontent.com/images/G9pCFoPAGXfnPwcyrzkEgyB4F8.png` (red with a stone-baked pizza on the right).
- Label **Oven Special**, H3 **Stone-Baked Melty & Flavorful**, white **Order Now** pill.
- Badge: orange starburst `https://framerusercontent.com/images/yiKoj1dHI5eWJkn415Gt5eCcc.png`, 153×153 (118px phone), `bottom: 24px; right: 165px` (phone `bottom: 50px; right: 40px`). Text **Save up to** / **50%**, both white.

**Card V3 — Signature Beef Burgers** (tall card, column, items aligned to the end, gap 436px; tablet gap 416px; phone full width, gap 281px):
- Background: `https://framerusercontent.com/images/yBpDxeFHBzSGgy8HDjSPCQLxo.png` (dark green with burger pattern).
- Centre burger: `https://framerusercontent.com/images/LSG8mgoQxRghiP10xoZP88BBmec.png`, 424×523, centred (`top: calc(50% − 261.5px); left: calc(50% − 212px)`); tablet 335×429; phone 303×280 at `top: 57px`.
- H3 (top, max-width 293px, white): **Signature Beef Burgers Rich. Juicy. Satisfying.**
- Badge: white starburst `https://framerusercontent.com/images/7AilhkeRKXGe30uL97uTydB4sHg.png`, 153×153 (120px phone; tablet 140×140 at `top: 170px; right: 0`), `top: 171px; right: 50px` (phone `top: 81px; right: 15px`). Text **Save up to** (16px 400) / **30%** (Tanker 24px), both `--taupe`.
- Two rotated pills (`transform: rotate(-30deg)`, `padding: 4px 24px`, fully rounded, 18px Inter Display): white pill with `--taupe` text **Special Discount** at `bottom: 110px; left: 110px`; orange (`--orange`) pill with white text **Special Discount** at `bottom: 48px; left: 113px` (phone: `left: 39px`, bottoms 120px / 60px).
- Bottom-right: white **Order Now** pill with flame.

Reveal: V1, V2 from `translateY(100px)`; V3 from `translateX(100px)`. Tablet keeps the two-column layout (cards `padding: 20px`). Phone stacks all three cards (`gap: 16px`, `border-radius: 16px`, `padding: 20px`).

---

### 9. Our Menu section (`#menu-section`, red background)

Header row (`justify-content: space-between; align-items: flex-end`):
- Left (max-width 600px, gap 16px): white tag **Our Menu**; H2 white **Discover Flavors You’ll Love**; paragraph `#e9e9e9`, left-aligned: **Explore our carefully crafted dishes — made with fresh ingredients and bold flavors, rich taste, premium quality, and delightful aroma.**
- Right: arrow button **Book Your Table** (`--red-dark`, links `#contact`).
- Phone: stack vertically.

Cards grid: `grid-template-columns: repeat(3, 1fr); gap: 16px` (tablet 2 columns, phone 1). Each card is a link to `#contact`:
- `background: --red-dark; border-radius: 20px (16px phone); overflow: hidden`, column.
- Top image 286px tall (243px phone), top corners rounded, `object-fit: cover`. Hover on the card: image `transform: scale(1.1) rotate(4deg)`, transition `.45s cubic-bezier(.3,1.25,.5,1)`.
- Text block `padding: 24px` (20px phone), gap 12px: row with H4 title (white, `flex: 7`) and price (Inter Display 18px white, `flex: 1`, right side); then description 16px `#e9e9e9`.

Cards:
1. `https://framerusercontent.com/images/WaUcPXj1Lw9rC3n3HkJdwyGF8U.png` — **Signature Burger** — **$18** — **Juicy beef patty with melted cheddar, fresh lettuce, and house-made sauce.**
2. `https://framerusercontent.com/images/t7O6pbw05MR4c8nExI16tMxQxs.png` — **Tuscan Tomato Pasta** — **$20** — **Rich tomato sauce with herbs, parmesan, and perfectly cooked pasta.**
3. `https://framerusercontent.com/images/Eb7M05XvDgIq6BvR0VVIk7fm8c.png` — **Grilled Ribeye** — **$36** — **Tender ribeye steak grilled to perfection, served with savory sides**

---

### 10. About Us section (`#about-section`, cream)

**Top row** (`gap: 60px`, centred; tablet gap 24px; phone column, gap 40px):
- Left image column (max-width 510px): cut-out photo of a smiling woman holding a burger, `https://framerusercontent.com/images/MzwaY3mYVxJm5xCnwxTJZ6hGiX8.png`, height 730px, `object-fit: cover; object-position: center top`, no radius. Tablet aspect 0.698 (~490px tall); phone aspect 0.743.
- Right text column (gap 32px):
  - Tag **About Us**; H2 **Exceptional Experience with premium quality, rich flavors**; paragraph (16px `--taupe`): **We bring together premium ingredients, expert craftsmanship, and a passion for flavor — creating unforgettable dining experiences in every bite with rich taste and quality.** (gap 16px inside, 52px to the next block)
  - Opening hours block (gap 16px): H4 `--brown` **Opening Hours**, then two lines (16px 500 `--taupe`, gap 3px): **Mon – Thu: 10:00 AM – 01:00 AM** and **Fri – Sun: 11:00 AM – 10:00 PM**
  - Arrow button **Book Your Table** (`--red` background, links `#contact`).

**Counter row** (row, `gap: 100px`, centred; tablet gap 32px; phone 2×2 grid, gap 24px). Four counters (each 181px wide, column, gap 12px, centred):
- Number: Tanker 72px (46px phone), `--brown`, letter-spacing -0.013em, tabular numerals. Counts from 0 to the target with an ease-out cubic over 1s when it enters the viewport, resets to 0 when it leaves (replays). Reserve the final width with an invisible copy of the final value.
- Label: 16px `--taupe`, centred.
- Values: **8K** — **Dishes Served Monthly**; **60K** — **Unique Recipes**; **80K** — **Returning Customers**; **600K** — **Events Catered**.

**Video** (full width, height 544px; tablet 400px; phone aspect-ratio 1.75), `border-radius: 20px; object-fit: cover`, autoplay muted loop playsinline (play only while in view, pause when out): chef working in a restaurant kitchen.
- Video file: `https://framerusercontent.com/assets/QEtmYI8ZAubplXvonm1wqhrGOvU.mp4`
- Reveal from `translateY(100px)`.

---

### 11. Why Choose Us section (red)

Header (centred, max-width 600px): white tag **Why Choose Us**; H2 white **Loved by Food Lovers**; paragraph `#e9e9e9` centred: **We combine quality ingredients, expert cooking, and exceptional service to deliver an unforgettable dining experience.**

Cards: row of four, `gap: 24px` (tablet 2-column grid, gap 16px; phone single column). Each card: `background: --red-dark; border-radius: 20px; padding: 24px;` column, centred, `gap: 32px`; 86×86 illustrated icon on top; then H4 white centred + paragraph `#e9e9e9` centred (max-width 214px), gap 12px.

1. `https://framerusercontent.com/images/t6Vc8Uf3xdcgamma35bup6Posk.png` — **Delicious Food** — **Crafted with fresh ingredients and bold flavors you’ll love.**
2. `https://framerusercontent.com/images/rwUFDwCrMcIRGeKwZUgXQAT6rjM.png` — **Relaxing Ambience** — **Enjoy your meal in a cozy and welcoming atmosphere.**
3. `https://framerusercontent.com/images/hQFDHwF7zFZ7JlpTobXqYhj55Dg.png` — **Friendly Service** — **Our team is dedicated to fast seamless service.**
4. `https://framerusercontent.com/images/Vgx372HTrjvNBEzuhNnem5XzVY.png` — **Fresh Ingredients** — **We use freshest ingredients to ensure quality in dishes.**

---

### 12. Catering section (`#catering-section`, cream)

Header row (`justify-content: space-between`):
- Left (max-width 405px): tag **Catering**; H2 **Catering for Every Celebration**.
- Right (max-width 437px, gap 32px, right-aligned on desktop): paragraph `--taupe` **From intimate gatherings to grand events, we deliver exceptional food experiences that leave a lasting impression.**; arrow button **Explore Menu** (`--red-dark`, links `#menu-section`).
- Phone: stack, left-aligned.

Cards grid: `repeat(3, 1fr); gap: 24px` (tablet 2 columns, gap 16px; phone 1). Each card: `border-radius: 20px; overflow: hidden; position: relative`.
- Photo fills the card, height 354px (310px phone), `object-fit: cover`.
- Gradient overlay at the bottom, height 242px (195px phone): `linear-gradient(180deg, rgba(146,7,17,0) 0%, #2c0205 100%)`.
- Tag top-left (`top: 24px; left: 24px`): white, `padding: 12px 40px; border-radius: 40px 0 40px 0`, label 16px `--red`.
- Text bottom-left (`bottom: 24px; left: 24px; width: 80%`, gap 12px): H4 white + paragraph `#e9e9e9`.

1. `https://framerusercontent.com/images/MTMqdglCS4lnccrM6MYyMHoonOw.png` — **DISH 1** — **Truffle Risotto** — **Creamy Arborio rice infused with truffle oil and finished with parmesan**
2. `https://framerusercontent.com/images/PdOkbbnJb9s1oLRaHZs17983bs.png` — **DISH 2** — **Gourmet Burger Platter** — **Juicy burgers stacked with fresh ingredients, perfect for sharing.**
3. `https://framerusercontent.com/images/Q7SrMMajZKsExYsR1AGymr6olwU.png` — **DISH 3** — **Grilled Chicken Sandwich** — **Tender grilled chicken with fresh veggies and signature sauce.**

---

### 13. Testimonials section (red)

A slideshow of four slides (desktop and tablet); four stacked cards on phone.

**Slide layout (desktop, 1120px wide, row, gap 40px):**
- Left: main photo 386×386, `border-radius: 20px`, `object-position: center top`.
- Right content (row, `align-items: flex-end`, gap 54px):
  - Text column (gap 102px between the title block and the quote block):
    - Title block (gap 12px): white tag **Testimonials**; then (gap 16px) H2 white **What Our Customers Say**; quote-mark icon 45×38 `https://framerusercontent.com/images/JKxdyAqYY4I9jDd959ZmvZUAOX8.png`.
    - Quote block (gap 32px): quote paragraph 16px `#e9e9e9`; author row (gap 24px): name, a 1px white vertical divider (stretches), role — all 16px `#e9e9e9`.
  - Small preview image of the next reviewer: 190×190 (column max-width 190px), `border-radius: 16px`.

Slides:
1. Main `https://framerusercontent.com/images/DTyEWjgxXVHiprhDicjOkSY6r0.png`, small `https://framerusercontent.com/images/qEq4OOzgjjfINR2LMhbSG60PVs.png` — **“The food was absolutely amazing! Every bite was fresh, flavorful, and perfectly cooked. I’ll definitely be coming back with great satisfaction, happiness, and memorable experience.”** — **James Carter** | **Food Blogger**
2. Main `https://framerusercontent.com/images/mFLw1mionxQN9EW131GWS2Xf8.png`, small `https://framerusercontent.com/images/g70d44oB1EZTQu5yrXJS82KQ5bU.png` — **“Great service and even better food. The ambiance was perfect for a relaxing dinner with friends, family, great music, cozy atmosphere, and warm lighting.”** — **Olivia Brown** | **Customer**
3. Main `https://framerusercontent.com/images/uZMAxPZBjYD24RPz01MHKlQcgQ.png`, small `https://framerusercontent.com/images/GXekj0nub3e6eQ5Xb4mKxEYdvk.png` — **“I ordered for a small event, and everything was on point — delicious food and timely delivery, professional service, great packaging, and amazing customer satisfaction.”** — **Daniel Smith** | **Event Organizer**
4. Main `https://framerusercontent.com/images/GXekj0nub3e6eQ5Xb4mKxEYdvk.png`, small `https://framerusercontent.com/images/m4adLnumDxTnaHZbopp6fqixYg.png` — **“One of the best dining experiences I’ve had. Highly recommended for anyone who loves quality food, excellent service, great ambiance, and unforgettable taste experience.”** — **Olivia Brown** | **Customer**

**Slideshow behaviour:**
- Horizontal track, one slide per view, endless loop (clone slides before/after and jump silently at the ends). Slide change: `transform .8s cubic-bezier(.2,.9,.25,1)`.
- Arrow controls (round image buttons, no background): Previous `https://framerusercontent.com/images/6dqy5LkEKH2ubWVihNvsUo6pZJ0.png`, Next `https://framerusercontent.com/images/3opAQeDEqKqptq03v7eAfIGhRc.png`. Desktop: 42×42, gap 19px, absolutely placed `top: 115px; right: 41px` (to the right of the title). Tablet: 40×40, gap 12px, `bottom: 180px; right: 39px`. Hover `scale(1.06)`; press `scale(.92)` blip.
- Swipe/drag left/right (> 40px) also changes slide. No autoplay.

**Tablet slide:** 708px wide, gap 24px; main photo flexible (aspect 0.977, ~350px), no small preview image; title/quote gap 40px; quote icon 38×32.

**Phone:** no slideshow — the four testimonials stacked (1-column grid, gap 40px), each card in column: photo full width × 300px (radius 20px), then tag, title, quote icon, quote, author row (gaps 24px). Each card reveals from `scale(0.5)`.

---

### 14. FAQ section (`#faq-section`, cream)

Row, `gap: 52px` (phone: column):
- Left (max-width 438px, gap 16px): tag **FAQ**; H2 **Frequently Asked Questions**; paragraph `--taupe` **Got questions? We’ve got answers to help you enjoy your experience with us quickly, easily, and comfortably.**
- Right: accordion (width 630px, column, gap 34px), reveals from `translateY(100px)`.

Accordion item: `padding-bottom: 34px; border-bottom: 1px solid #482820; cursor: pointer`. Question row (`justify-content: space-between`): H4 Tanker 24px `--brown` + 24px chevron (stroke `#000`, width 2, round caps; down when closed `M 0 0 L 8 8 L 16 0`, up when open `M 0 8 L 8 0 L 16 8`, both `translate(4 8)` in a 24×24 viewBox). Answer (16px `--taupe`, max-width 458px) shows 16px under the question.

Only one item open at a time; the first is open by default. Opening: height 0 → auto + fade in, 0.4s `cubic-bezier(.44,0,.56,1)`, chevron flips; closing 0.3s. Keyboard: Enter / Space toggle; `aria-expanded` kept in sync.

Q&A (verbatim from the live site):
1. **How long does a typical project take?** — **Most projects take between two to six weeks depending on scope, research depth, and revision rounds. Clear timelines are shared before we begin.**
2. **How long does delivery take usually?** — **Delivery usually takes 30–45 minutes depending on your location, traffic, order size, and distance conditions.**
3. **Do you offer catering services?** — **Yes, we provide catering for events, parties, and special occasions with professional service, quality food, and timely delivery.**
4. **Can I reserve a table online?** — **Absolutely! You can easily book a table through our website quickly, conveniently, anytime, and with instant confirmation and support.**
5. **Are your ingredients fresh?** — **We use only high-quality, fresh ingredients in all our dishes to ensure amazing taste, safety, nutrition, and consistent premium quality always.**

---

### 15. Gallery section (`#gallery-section`, cream)

Header (centred, max-width 696px): tag **Gallery**; H2 **A Feast for Your Eyes**; paragraph centred **Explore our delicious creations — beautifully crafted and served with passion, love, care, quality, freshness, and unforgettable dining experience always.**

Masonry of three columns (`gap: 24px`, each column `gap: 24px`), all images `border-radius: 20px` (16px phone), `object-fit: cover`, reveal together from `translateY(100px)`:
- Column 1: tall 429px `https://framerusercontent.com/images/GFKcZBjOIWmkTPX6PGWoAkB06o.png` (platter), then short 237px `https://framerusercontent.com/images/poWpuvm8Y7LquNolHShRIkBnKAk.png` (burger at a diner).
- Column 2: short 237px `https://framerusercontent.com/images/JzXalahHuUh5P17Hvh92YtKXrPw.png` (table spread), then tall 429px `https://framerusercontent.com/images/yt66gj5vWeZVujdBkvD4Ty5u0.png` (flatbread).
- Column 3: tall 429px `https://framerusercontent.com/images/WdYDoXsCRF182zo0nlTq93LyZ94.png` (burger & mac), then short 237px `https://framerusercontent.com/images/n2bjxGaQ2NJtR3Gj9yY0pjd0o.png` (pizza).

Tablet: tall images 280px. Phone: columns stack (gap 16px); heights 412 / 237 / 227 / 410 / 371 / 224px.

---

### 16. Blog section (`#blog-section`, cream)

Header row (`justify-content: space-between`):
- Left (max-width 408px, gap 12px): tag **Blog**; H2 **Insights, Trends & Food Stories**.
- Right (max-width 437px, gap 32px): paragraph left-aligned **Discover the latest food trends, recipes, and stories from our kitchen, chefs, and culinary journey updates.**; arrow button **Explore Blog** (`--red`, links `#blog-section`).

Cards: row, `gap: 24px` (phone column, gap 16px). Each card (548px desktop, 350px tablet/phone) is a link: `background: #fff; border-radius: 20px; padding: 24px (20px phone)`, column, gap 24px.
- Image 358px tall (250px tablet, 200px phone), `border-radius: 20px`, `object-fit: cover`; hover: `scale(1.1) rotate(4deg)`, `transition: transform .4s linear`.
- Meta row (`justify-content: space-between`): read-time and date, 16px `--red-dark`.
- H4 `--brown`, max-width 260px (280px tablet/phone).
- Arrow button **Read Article** (`--red`).

1. `https://framerusercontent.com/images/MYzH9eyGRtT91VQNZEz9lrtUAUA.png` — **Read time: 4 min** · **Apr 24, 2026** — **The Secret to a Perfect Juicy Burger**
2. `https://framerusercontent.com/images/lLgVuH0b05INFT57guXDCC0Jw.png` — **Read time 4 min** · **Jun 15, 2026** — **Why Fresh Ingredients Make All the Difference**

---

### 17. CTA + Footer (`#contact`)

A single block, column, no gap.

**CTA band** (desktop `padding: 60px 30px`; tablet `50px 30px`; phone `40px 30px`), `position: relative; overflow: visible`:
- Background: sunburst rays image `https://framerusercontent.com/images/Dysv83hSR9nnEHr6aWRexPubX74.png`, absolute, `top: 0; left: 0; width: 100%; height: 851px; z-index: 0` (it continues behind the footer; phone height 600px).
- Left food: fried chicken bucket `https://framerusercontent.com/images/pZQYV6u2cKzqxQTKuJp3yzETCY.png`, 643×458, `top: -60px; left: -246px`, reveals from `translateX(-150px)`. Tablet 417×297 at `top: -68px; left: -214px`; phone 167×148 at `top: -39px; left: -95px`.
- Right food: seafood pizza `https://framerusercontent.com/images/SXpxP4p7RRgl4JfVSbOBbMrCc.png`, 674×543, `top: -119px; right: -206px`, reveals from `translateX(150px)`. Tablet 465×375 at `top: -156px; right: -207px`; phone 154×140 at `top: -59px; right: -63px`.
- Centre content (`z-index: 2`, max-width 466px; 434px tablet, 330px phone; gap 24px, centred):
  - H2 `--red`, centred: **Hungry? We’re Ready Come and Enjoy**
  - Paragraph `--red-70`, centred: **Order your favorite meals now and enjoy fresh, flavorful food delivered fast right to your doorstep with quick service.** (reveal from `translateY(40px)`)
  - Arrow button **Order Now** (`--red-dark`, links `#menu-section`).

**Footer** (desktop `padding: 130px 30px 24px`; tablet `50px 30px 24px`; phone column, `padding: 40px 20px 24px`), `position: relative`:
- Background: red panel with a zig-zag/scalloped top edge, absolute `bottom: 0; left: -0.5%; width: 101%; height: 460px` (tablet 363px, phone 528px), `preserveAspectRatio="none"`:

```html
<svg viewBox="-1 -1 1202 461" preserveAspectRatio="none"><path d="M984.574 47.7355L1195.13 1.0781C1197.63 0.524702 1200 2.42536 1200 4.98336V455C1200 457.209 1198.21 459 1196 459H4C1.79086 459 0 457.209 0 455V5.08664C0 2.49579 2.42542 0.588509 4.9432 1.19943L195.452 47.4248C212.279 51.5078 229.859 51.3247 246.597 46.8922L395.188 7.54395C413.814 2.61175 433.443 2.95059 451.887 8.52269L571.424 44.6355C590.881 50.5136 611.634 50.5614 631.118 44.773L751.83 8.91129C771.394 3.09912 792.236 3.17171 811.759 9.12001L931.764 45.6832C948.897 50.9034 967.087 51.6103 984.574 47.7355Z" fill="#920711"/></svg>
```

- Divider: 1px line `--white-50`, full width, absolute `bottom: 64px` (tablet 70px, phone 104px).
- Content (max-width 1120px, column, gap 64px; tablet 50px; phone 40px; `z-index: 2`), reveals from `translateY(60px)`.

Top row (`justify-content: space-between; align-items: flex-start`; phone column, gap 16px):
- Left column (gap 40px; tablet 32px, max-width 255px; phone 24px):
  - Footer logo 167px wide (aspect 4.41): `https://framerusercontent.com/images/EAXMpVOGAzqBvjaoLmAgV2N1E.png`
  - H4 white **Address**, then (gap 4px, max-width 257px) two links 16px `#e9e9e9`: **FreshBox Restaurant  123 Main Street, New York, NY 10001** (→ `https://maps.app.goo.gl/bQzDKdhKk8HmYSt6A`, new tab) and **📞 +1 (234) 567-890** (→ `tel:+1234567890`).
- Right: four link columns (row, gap 52px; tablet/phone gap 40px), each: heading Inter Display 600 20px white, then links (gap 12px) 16px `#e9e9e9` with the same 1px underline-on-hover treatment as the nav (hover colour white, underline fades in):
  - **Menu**: Menu (`#menu-section`), Offers (`#offer-section`), Categories (`#categorie-section`)
  - **Company**: About (`#about-section`), Catering (`#catering-section`), Gallery (`#gallery-section`)
  - **Support**: FAQ (`#faq-section`), Contact (`#contact`)
  - **Legal**: Privacy Policy (`#contact`), Terms of Service (`#contact`)

Bottom row (`justify-content: space-between`; phone column, gap 16px):
- **© 2026 FreshBox. All rights reserved.** (16px `#e9e9e9`)
- Social icons (gap 24px), each a 24×24 white inline SVG, opening in a new tab: YouTube (`https://youtube.com`), X (`https://x.com`), Instagram (`https://instagram.com`), LinkedIn (`https://linkedin.com`). Hover: a second copy of the icon slides up from below while the first slides out above (24px box, `overflow: hidden`, 0.3s ease).

---

### 18. Anchors

Give sections these ids: `top` (body/hero), `categorie-section`, `offer-section`, `menu-section`, `about-section`, `catering-section`, `faq-section`, `gallery-section`, `blog-section`, `contact` (CTA + footer wrapper). Smooth scrolling; account for the fixed header (`scroll-margin-top: 80px`).

### 19. Responsive summary

- **≥1200px:** layout as specified; header is the floating cream bar with inline menu.
- **768–1199px:** hamburger header; hero tablet sizes; offer cards keep two columns with 20px padding; menu, catering and feature cards 2 columns; testimonial slideshow 708px wide; gallery tall images 280px; footer 768px variant.
- **<768px:** hamburger header; all rows stack vertically with 16–40px gaps; section padding 20px horizontal; H1 48px, H2 32px, H3 24px, H4 22px; counters in a 2×2 grid at 46px; testimonials become four stacked cards; footer columns stack.
- No horizontal scrolling at any width (`overflow-x: clip` on `html, body` and every section).
