# loopwell. Crochet bouquets: build brief

Build this page exactly as described: a two-section page for a fictional crochet flower shop, **loopwell.** Make one self-contained HTML file with inline CSS and plain JavaScript. Use no framework and no 3D or animation library: the picture is raw WebGL2.

1. **Hero:** an intro in which a crochet rose grows until it fills the screen, then a six-slide bouquet slider that moves on by itself. At each change a knitted ribbon wraps the new bouquet once and slips away.
2. **Finale:** a pinned section in which all six bouquets gather in one row as you scroll, under two headlines.

Mood: handmade, warm and calm. Each slide is one full-screen colour with one large bouquet, a giant pale flower name behind it, a few drifting petals and small, quiet text. Keep the stage clean, with no cards, panels, borders or extra decoration.

---

## 1. Assets (use these exact URLs)

All nine are images. There is no video. Load each with `crossOrigin = "anonymous"`, decode it, and upload it as a WebGL texture with premultiplied alpha, mipmaps and trilinear filtering. Clamp every texture to its edge except the knit texture, which repeats.

| Key | What it is | URL |
|---|---|---|
| rose | Transparent 4:5 cut-out, 1100×1375: nine crochet roses, cream felt wrap, rose-red knitted bow | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064049_421649b1-a9ad-4cfa-a2c7-94474fb7b47e.png&w=1100&q=85 |
| tulip | Transparent 4:5 cut-out, 1100×1375: five pink tulips, blush felt wrap, pink bow | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064049_c542117f-f914-430e-9d66-11600656d5b5.png&w=1100&q=85 |
| daisy | Transparent 4:5 cut-out, 1100×1375: five daisies, pale sage wrap, cream bow | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064049_1c513949-f2c8-4fa0-9a41-434263dfff57.png&w=1100&q=85 |
| lavender | Transparent 4:5 cut-out, 1100×1375: tall lavender stems, lilac wrap, violet bow | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064050_33fee120-0ace-4779-87b0-54b09fe7222e.png&w=1100&q=85 |
| sunflower | Transparent 4:5 cut-out, 1100×1375: three sunflowers, tan wrap, golden bow | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064053_f629d2e0-9eb5-4076-8485-8118281f1414.png&w=1100&q=85 |
| bluebell | Transparent 4:5 cut-out, 1100×1375: eight drooping bluebells, pale blue wrap, blue bow | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064052_72fc4098-edd5-480d-a1ca-a060ea8e29c0.png&w=1100&q=85 |
| petals | Transparent sheet, 4 columns × 3 rows, of small crochet petals. Cells 0–1 crimson, 2–3 blush, 4 hot pink, 5 soft pink, 6–7 cream, 8–9 violet, 10 golden, 11 soft blue | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064051_54b177d1-366b-41a8-ba7b-2d6ddfffe44f.png&w=1600&q=85 |
| big | Transparent sheet, 2 × 2, of large upright rose petals, point at the bottom: 0 deep rose, 1 medium rose, 2 blush, 3 pale blush | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064051_f03bcdcf-77ec-44fe-b959-6f65a074b8d6.png&w=1600&q=85 |
| knit | Seamless cream knitted texture, stitch rows running left to right | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261223_064051_59d0524d-6ae6-4775-b419-e06b74199218.png&w=512&q=85 |

## 2. Fonts

Google Fonts, latin subset, `font-display: block`:

- **Newsreader** (variable, weights 300–600, no optical-size axis): https://fonts.gstatic.com/s/newsreader/v26/cY9AfjOCX1hbuyalUrK4397yjA.woff2
- **Newsreader Italic** (variable, 300–600): https://fonts.gstatic.com/s/newsreader/v26/cY9CfjOCX1hbuyalUrK439vCjohC.woff2
- **Instrument Sans** (variable, 400–700): https://fonts.gstatic.com/s/instrumentsans/v4/pxiTypc9vsFDm051Uf6KVwgkfoSxQ0GsQv8ToedPibnr0SZe1Q.woff2

Newsreader sets the logo, headlines, slide number, composition line and giant names. Instrument Sans sets everything else, with a base weight of 500. Use antialiased font smoothing.

## 3. Colours

| Use | Hex |
|---|---|
| Light text (on dark slides) | #fff3e6 |
| Dark text, finale text, intro logo | #4a2f3a |
| Italic line of the finale headlines | #b04a60 |
| Page, intro and finale background | #f3e6cf |

The slide colours are in section 5.

## 4. Page structure and units

- **One unit, u.** On normal screens u = min(width / 1440, height / 900) px. On upright screens (width / height below 0.9) u = min(width / 390, height / 844) px. Every size below is in u unless marked px. "max(22px, 35u)" means the larger of the two. Recalculate whenever the stage changes size, from before the images load (use a ResizeObserver): the page may open inside a frame that starts at zero size. Fill the canvas with #f3e6cf until the first picture is drawn, so it never flashes black.
- **Main:** height = 2 × the small viewport height (svh) + 2900 px. Inside it, one sticky stage (top 0, height 100svh, overflow clip).
- **The stage** holds one full-size canvas, then the hero text layer and the finale text layer, both absolute and filling the stage. Both sections are drawn on the same canvas. Nothing scrolls natively: JavaScript moves the two layers and the two drawings together.
- Over everything sits a cover with colour rgba(74,47,58,.004), no pointer events and `will-change: transform`. It can't be seen. It stops Chrome on Windows from stalling when a text layer leaves the screen.
- **Canvas resolution:** device pixel ratio capped at 1.5, multiplied by a quality factor that starts at 1. No antialiasing, opaque, high-performance. If more than 18 of the last 90 frames took longer than 22 ms (and no change or intro is running), multiply quality by .85, but only while it is above .75.
- Title: "loopwell. Crochet bouquets, made to be kept". Favicon: a #a63c51 circle with a small #fff3e6 circle inside.

### Navigation (both sections, same place)

A zero-height flex row centred on top 41, left 48, right 46.
- Left: "loopwell." in Newsreader 500, max(22px, 35u), tracking −.02em.
- Right: "Bouquets", "Our Yarn", "Make a Bunch" at max(13px, 17.4u), weight 450, tracking −.005em, gap max(18px, 56u), then a thin outlined shopping bag, max(24px, 28u) × max(28px, 34u).
- All icons are outlines: 1.6 stroke in the current text colour, round caps and joins.
- Logo, "Bouquets" and "Our Yarn" glide to the top. "Make a Bunch" and the bag glide to the end.

### Hero text

- **Copy block:** left 58, bottom 126, stacked and left-aligned.
  1. Label, for example "01 - CROCHET ROSES": max(11px, 13u), tracking .2em, line height 1.2.
  2. Headline, 26 below: three lines of Newsreader 400, 63.5u, line height 1.087, tracking −.012em. The third line is italic, 1.25 times larger, line height .93. Every line has its own overflow mask, with extra room at the bottom for descenders that a negative margin cancels.
  3. One line of copy, 27 below: max(12px, 19u), weight 450, line height 1.3.
  4. Text link "SEE THE COLLECTION" and a thin right arrow, 28 below: max(11px, 15.5u), weight 600, tracking .2em. It glides to the finale.
- **Composition:** right 53, top 151, right-aligned. Label "COMPOSITION" in the label style, then 12 below a line of Newsreader italic 400, max(14px, 22u), tracking −.01em.
- **Bottom row:** a zero-height flex row at bottom 47, left 58, right 56.
  - Left: the slide number in Newsreader italic 600 at 1.42em, then "/  06", at max(12px, 17u), tracking .08em.
  - Centre (at 49.8%): two thin arrow buttons, max(38px, 51u) × max(36px, 44u), arrows max(22px, 29u) wide. On hover the arrow moves 4 px outward over .35 s with cubic-bezier(.2,.8,.2,1).
  - Right: "SCROLL TO GATHER", max(11px, 14.5u), tracking .2em. It also glides to the finale.

### Finale text

Two headlines in the same place, left 72, top 113: Newsreader 400, 102u, line height .905, tracking −.025em. The first line is caps, the second is italic in #b04a60 with tracking −.02em.
- Headline 1: "SIX BUNCHES." / "Endless hugs."
- Headline 2: "NEVER WILTS." / "Always yours."

## 5. The six slides

| # | Giant word | Label | Headline (3rd line italic) | Copy line | Composition | Background | Text | Ribbon | Petal cells | Bow at (x, y of image) |
|---|---|---|---|---|---|---|---|---|---|---|
| 01 | Roses | CROCHET ROSES | MADE / TO BE / kept. | A bouquet that never needs water. | Nine roses in cotton yarn | #a63c51 | light | #c02a4e | 0, 1, 2, 3 | 0.492, 0.69 |
| 02 | Tulips | CROCHET TULIPS | SPRING / ALL / year. | Soft stems that open every day. | Five tulips in cotton yarn | #f7d3d2 | dark | #ec8fa4 | 4, 5, 4, 2 | 0.508, 0.685 |
| 03 | Daisies | CROCHET DAISIES | SUNDAY / IN A / stitch. | Five daisies for slow mornings. | Five daisies in cotton yarn | #f3e6cf | dark | #aebb90 | 6, 7, 6, 7 | 0.484, 0.69 |
| 04 | Lavender | CROCHET LAVENDER | A CALM / TO / hold. | A quiet violet, worked by hand. | Tall stems in cotton yarn | #7568a2 | light | #c4aef0 | 8, 9, 8, 9 | 0.497, 0.705 |
| 05 | Sunny | CROCHET SUNFLOWERS | LIGHT / ALL / winter. | Three suns for a north window. | Three blooms in cotton yarn | #f0d9a0 | dark | #e3a433 | 10, 10, 10, 10 | 0.507, 0.695 |
| 06 | Bluebells | CROCHET BLUEBELLS | A WOOD / IN / blue. | Small bells from a shaded path. | Eight bells in cotton yarn | #c5cfea | dark | #6a92e0 | 11, 11, 11, 11 | 0.43, 0.69 |

### What a slide looks like at rest (draw order, back to front)

1. **Background:** the slide colour with a very soft vignette centred at 50%, 42%. It brightens the centre by 3% and darkens the edges by up to 11% on the dark slides (roses, lavender) and about a third of that on light ones. Add half a level of noise to stop banding.
2. **Floor shadow:** a soft ellipse at 70 above the bottom edge. Radii .42 and .05 of the bouquet height. Dark slides use (.14,.03,.08) at 42%; light ones use the slide colour mixed 75% toward (.25,.12,.16), at 30%. Falloff is (1 − distance)^1.7.
3. **Giant word:** Newsreader italic 300, tracking about −.02em, centred at 49.2% across and 21.5% down, up to 900 wide. Text colour at 20% on dark slides and 10% on light ones. Draw each word once to a texture.
4. **Four resting petals** behind the bouquet.
5. **Bouquet:** image 694 tall (4:5), centred at 49.5% across. Its centre sits 74 + .484 × 694 above the bottom edge, so the stems touch the shadow.
6. **One resting petal** in front.

**Resting petals:** five per slide at (11.1%, 22.2%), (24.7%, 54.8%), (82.6%, 52.2%), (70.2%, 84.5%) and (91.5%, 73.5%). Sizes 58, 62, 64, 60 and 44, times 1.32. Offset each by a small fixed random amount (±1.5% across, ±2.5% down). On slides 2–6 the second petal sits at (26.2%, 37.5%), so it stays off the copy. On slides 2, 4 and 6 the first, third and fourth move 35% of the way toward their vertical mirror. The fifth is slightly blurred. Each drifts on a slow sine: ±13 across, ±10 down, about .32 radians per second, tilting gently.

**Bouquet sway:** ±.009 radians at .7 radians per second, turning around the bow.

**Petals are real bent surfaces:** an 8 × 8 grid per petal, bent by a curve, turned on three axes, with light perspective (1 / (1 − z/1800)) and simple shading from the upper left (.90 + .16 × light). Draw them all in one instanced call.

## 6. Easing names used below

- **smooth(t)** = t²(3 − 2t)
- **out3** = 1 − (1 − t)³, **out5** = 1 − (1 − t)⁵, **in2** = t²
- **glide** = 1 − (1 − t^1.6)³: a soft start and a long, gentle settle
- "a–b s, smooth" means progress runs from 0 to 1 between those times through that curve.

## 7. Intro (2.7 s, once on load)

Load every image and font first, draw every slide and the finale once off-clock so nothing uploads mid-move, then start.

- Background #f3e6cf. "loopwell." in Newsreader 500, max(30px, 46u), is centred at 50%, 78%. It fades out .55–.95 s, smooth.
- **Crochet rose** centred at 50%, 46%, built from the large petal sheet:
  - 46 petals in a golden-angle spiral (2.4 radians apart). Inner ones are short (36% of the radius), upright and deep rose; outer ones are long (118%), flat and blush. Each is hinged at its base, lightly bent and shaded darker at the base.
  - 7 small petals form the heart.
  - Radius grows from 11.5% of min(width, 1.3 × height) to 74% of the screen diagonal between .35 and 1.5 s, using 55% in2 + 45% smooth.
  - The whole rose turns .22 radians per second. Outer petals open from the inside out between .3 and 1.3 s.
- **17 loose petals** start in a ring at 21.5% of the same base size and fly out past the edges in .9 s, tumbling, doubling in size and softening.
- Draw this scene to a buffer at 70% resolution, then fade it out over the first slide, 1.5–2.25 s, smooth.
- **Slide 1 under it:** the text layer fades in 1.4–1.75 s. Headline lines rise from 136% below their masks with out5, starting at 1.45, 1.57 and 1.69 s, .65 s each. The bouquet fades in 1.7–2.0 s and gathers 1.75–2.3 s from five offset soft copies (spread 5% of its size, plus blur) into one sharp image. Label, copy line and link fade in 1.9–2.4 s; composition 2.2–2.7 s.

## 8. Slide change (1.7 s)

Direction: "next" sends things out left and brings them in from the right. "Previous" mirrors everything. Times are seconds from the start.

| Time | What happens |
|---|---|
| 0–.28 | Old headline lines leave upward (134%), in2, .2 s each, .04 s apart. The label, copy line, link and composition fade out 0–.2 |
| 0–.32 | Old giant word fades |
| 0–.6 | Old resting petals fly out sideways, in2, .025 s apart, 115% of the width |
| 0–.55 | Old bouquet slides 20% of the width toward the exit side, in2. It fades and softens .16–.54 |
| .06–.4 | Old background shifts toward a cool, paler tint of the new colour |
| .2–.7 | The new background opens as a growing circle from the entry edge, 48% down, until it covers the screen, smooth. A paler rim of 26u + 5% of the radius runs ahead of it |
| .34–.62 | The ribbon draws itself across the centre in a shallow arc, out3 |
| .42–1.45 | New bouquet arrives from 20% of the width on the entry side, out5. It fades in .44–.74 and sharpens .44–.86 |
| .5 | Words swap to the new slide. Text colour changes between the light and dark tone .22–.5 |
| .5–1.3 | New giant word fades in (.5–1.0) and slides 6% of the width into place, out3 |
| .56–1.2 | The ribbon winds round the bouquet, passing behind and in front |
| .66–1.52 | New headline lines rise from 136% below their masks, out5, .7 s each, .08 s apart |
| .3–1.49 | New resting petals drift in from the entry side, out3, .95 s each, .06 s apart, and stay |
| .85–1.6 | Background warms from its cool tint to the final slide colour |
| .98–1.7 | The ribbon runs off its own end and is gone. **No ribbon stays at rest** |
| .85–1.35 | Label, copy line and link fade in; composition 1.0–1.5 |

- **Cool tint:** dark slides mix 22% toward (.20,.16,.42); light slides mix 42% toward (.70,.77,.96).
- **Breeze petals:** only nine small, sharp petals per change: five in the old colours (starting .04 s apart) and four in the new (from .16 s, .07 s apart). Each is 46–86 in size and crosses the full width in .75–1.05 s on a slightly waving line, half behind and half in front of the bouquet. Never use large blurred petals close to the lens.
- **Lavender only:** sixteen soft light rays from the centre turn slowly (.12 radians per second), at 13%. They fade in .3–.7 and out 1.0–1.65.

### The ribbon

A flat strip, 23 wide, along 260 points, covered with the knit texture and coloured from the old slide's ribbon colour (25% of the way) to the new one by .95 s. It has darker edges, light shading and tapered ends.

Its path is a spiral around the bow. At angle a: x = centre + sin(a) × radius, y = centre + cos(a) × vertical radius − climb, depth = cos(a).
- Radius 392, narrowing 10% as it winds. The vertical radius goes from −34 (the shallow arc) to 78 (the loop) .56–.95 s.
- It starts as an arc from −82° to 82°, then the leading end travels 500° further while climbing 47% of the bouquet height. From .98 s the tail end catches up with the leading end.
- Add a small moving ripple of 3–4 px.
- Draw it twice: the part with negative depth before the bouquet, the part with positive depth after it.

### What moves the slider

- **By itself:** 1 s after a slide settles, the next one starts, looping 1 to 6 and round again. It runs only while the page is within 30% of a screen from the top, and pauses while the visitor holds a drag.
- Arrow buttons, the left and right arrow keys (in the top half screen), and a sideways drag or swipe of more than 40 px that is clearly more horizontal than vertical.
- One request made during a change is remembered and played next. Requests during the intro are ignored.
- The mouse wheel never changes slides. It scrolls the page.

## 9. Scrolling

- Everything follows one smoothed scroll value: a critically damped spring toward the real scroll position with rate 7.5 (acceleration = 7.5² × distance − 2 × 7.5 × speed), stepped at 4 ms or finer. Nothing reads the raw scroll.
- For the first screen height, the hero moves up and the finale follows below it, picture and text in the same frame. Round the offset to whole device pixels. Then the finale stays pinned for 2900 px.
- **Finale progress q** = (smoothed scroll − .58 × height) / (2900 + .42 × height − 60), limited to −.06–1.
- Links to the end glide there over 6.5 s, and links to the top over 1.6 s, both smooth. A wheel or touch cancels the glide.

## 10. Finale

Background #f3e6cf with a faint vignette and a wide, soft floor shade at 96% down. Bouquets stand in a row and overlap slightly. Positions are in the 1440 × 900 frame (x centre, bottom edge, height). Spread them sideways with the width, up to 1.22 times.

| Arrives | Bouquet | x | Bottom | Height | From | Progress q |
|---|---|---|---|---|---|---|
| 1 | Roses (front, drawn last) | 792 | 812 | 541 | below | −.03–.24 |
| 2 | Tulips | 357 | 793 | 392 | left | .13–.38 |
| 3 | Sunflowers | 152 | 793 | 408 | left | .25–.50 |
| 4 | Lavender | 553 | 793 | 466 | above | .37–.62 |
| 5 | Daisies | 1040 | 795 | 404 | right | .49–.74 |
| 6 | Bluebells | 1262 | 795 | 404 | right | .61–.86 |

Draw order: sunflowers, bluebells, lavender, tulips, daisies, roses.

- **Each arrival uses glide.** It starts half its own height away (roses: 17.5% below) and grows from 90% to 100% around its base. It fades in over the first half and sharpens over the first 55%. Side arrivals lean .05 radians and straighten. No bounce and no overshoot. Arrivals overlap, so something is always gliding.
- **Shadow:** an ellipse under each one, .3 and .045 of its height, up to 36%.
- **Rose petals gather:** eight loose rose petals drift inward to the first bouquet, q −.06–.2, fading as it forms.
- **Small puff:** as each bouquet lands, six of its petals (30–56 in size) spread out softly, sink a little and fade, over q ±.13 around its landing.
- **Seven petals stay** in the air once their bouquet has landed, at (60%, 5.5%), (68.3%, 19%), (92.5%, 32.5%), (4%, 39.5%), (32.2%, 92.5%), (48.7%, 27.5%) and (83%, 12%), coloured rose, lavender, bluebell, sunflower, tulip, daisy and rose. They float ±9 across and ±8 down.
- Bouquets sway ±.006 radians.
- **Headline 1** fades in and rises 30, q .50–.66, then fades and rises 22 more, q .78–.86. **Headline 2** fades in and rises 30, q .84–.97, and stays.
- Everything is tied to the scroll, so it runs backwards when scrolling up.

## 11. Upright screens (phones and tablets)

- Navigation: left and right 20 px, top 34. Logo max(24px, 27u). Under 620 px wide, hide the three text links and keep the bag.
- Copy block: left 20 px, bottom 74. Headline 42u, 9 below the label. Copy line max(12px, 14.5u), 15 below. Link max(11px, 12u), tracking .14em, 5 below. Labels max(11px, 11u), tracking .14em.
- Composition: right 20 px, bottom 204, line max(14px, 16u). Under 620 px, wrap it to 7.6em wide.
- Bottom row: left and right 20 px, bottom 36. Counter max(12px, 13u). Hint max(11px, 11u), tracking .08em (.04em under 620 px). Arrows centred at 47% under 620 px, and at 39% under 340 px.
- Bouquet: centred, as large as fits between 60 from the top and the copy block, at most 1.16 × the width tall. The giant word is 94% of the width, near the top of the flowers. Resting petals are 78% size and stay in the upper part.
- Finale headlines: left 20 px, top 92, 51u. Bouquets stand in two rows (x%, bottom%, height): lavender 50, 62, 270; sunflowers 17, 65.5, 250; bluebells 82, 65.5, 250; tulips 20, 89, 250; daisies 81, 89, 250; roses 50, 91, 330.
- Vertical swipes scroll; sideways swipes change the slide (`touch-action: pan-y`).
- No sideways scroll at any size. No text under 11 px and no touch target under 24 px.

## 12. Reduced motion and accessibility

- With `prefers-reduced-motion`: skip the intro, don't move on automatically, swap slides instantly, hold every loop still and follow the scroll directly. Arrows, keys and links still work.
- The hero is a labelled carousel section and its headline is a polite live region. The canvas is hidden from screen readers. Arrows are labelled "Previous bouquet" and "Next bouquet", and the bag "Bag". Focus shows a 2 px outline in the current colour, offset 4 px.

## 13. Check before you finish

- Slides change by themselves every 2.7 s (1 s pause + 1.7 s change) in order, and pause when scrolled away.
- The ribbon passes behind and in front of the bouquet, wraps once and leaves nothing behind.
- Wheel steps never show in the finale: everything glides.
- It works at 320 × 568, 390 × 844, 768 × 1024, 1440 × 900 and 2560 × 1440.
