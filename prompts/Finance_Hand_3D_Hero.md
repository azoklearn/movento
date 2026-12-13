# Finance Hand — 3D interactive finance hero (exact recreation prompt)

Build a single-page landing hero for an invented finance-automation product called **ostrel.** (lower-case wordmark with a full stop). The page has two stacked sections: a warm beige hero with a photographic hand holding a small sage-green device that **turns in 3D to face the cursor**, and a dark oxblood "About us" section with a large statement and three stats. Everything is flat, square-cornered and editorial; the only photographic element is the hand. No real brands anywhere.

## Assets (use these exact URLs)

1. Hand rotation clip (green screen, 1244×1664, 24 fps, 5.04 s, 121 frames; it has an audio track, so keep the video muted): https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261201_070502_bacae70d-69f5-465a-a251-724e51cef5d2.mp4
2. Hand still on green (shown until the clip is cached, and for reduced motion): https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261201_070316_b451f241-844e-4014-9990-8d306472fdfd.png&w=900&q=90
3. Fonts from Google Fonts: Inter Tight 400 and 500; JetBrains Mono 400 and 500. Stylesheet: https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap

Total media: 1 video, 1 image, 2 font families. No other images: the logo, icons, wires, chips, charts and the bronze panel are all drawn in SVG/CSS.

The clip shows a dark-skinned left hand, forearm entering from the bottom right in a dark teal knit cuff, gripping a matte sage-green rounded-square device with a debossed five-petal asterisk and a warm amber light strip along its right and bottom edge. Over the clip the wrist rotates in one direction only: at the start the device is turned to the viewer's left (amber edge and thickness prominent), at about 36% of the clip it is face-on, at the end it is turned to the right (fingers and knuckles nearer the camera). The background is flat chroma green throughout.

## Colour tokens

- Hero background (beige): #e4e0d1
- Ink (text): #1b1613
- Taupe (second word of headline): #8f8279
- Muted text: #8a857a; dimmed half of hero paragraph: #8d887e
- Maroon (primary buttons, badges): #7b3237; hover #8d3b41
- Deep oxblood (about section, page backdrop): #2e1816
- Card background: #351b1b; card text #f3ebe3; card secondary text #a8958d
- Cream (about text, chips on dark): #efe6d8
- Wire stroke: #cfcabb; chip fill #dcd8c8 with 1px #d1ccbc border
- Pulse on wires: #b98a55
- Orange investor tile: #f26a2c

## Sizing system

Use a root font size of min(100vw / 143.2, 100vh / 86), so 1rem is 10px on a 1432px-wide design and the whole hero always fits one screen. Every dimension below is in rem at that scale. Hero height 100vh with a minimum of 86rem, overflow hidden, CSS perspective 140rem. Body font Inter Tight, antialiased.

## Hero — layers from back to front

**1. Wire layer (full bleed SVG, viewBox 1432×860, slice).** Nine thin 1.6px paths in the wire colour with 16px rounded corners, forming a circuit diagram that leaves the centre clear. Where a wire turns, "to x…" gives the end of its straight part; the 16px corner comes next, so for example "to x140, down" means the vertical runs at x156:
- left top: from the left edge at y262 to x140, down to y444, right to x296
- left: from the left edge at y318 to x280, then straight down to the bottom at x296
- a long line from the left edge at y500, stepping up to y452 at x86 and running right to x1136
- a long line from the left edge at y556, stepping up to y510 at x114, running to x1300, stepping down to y564 and out the right edge
- a stub from the left edge at y618 to x120
- a line rising from x140,y606 to y556, running right to x1280, stepping down to y622 and out the right edge
- right top (mirror of the first): from the right edge at y262 to x1290, down to y444, left to x1136
- right: from the right edge at y318 to x1152, then straight down to the bottom at x1136
- a short step at the right: x1340,y452 down to y500 and out the right edge
Four of these paths carry a travelling pulse: a 60px amber dash (2px, round caps, 75% opacity) that runs the length of the path in a loop of 7, 8, 9 and 11 seconds with staggered negative delays.

**2. Chip layer.** Eight small rounded chips (0.6rem radius, chip fill, hairline border, faint shadow) sitting on the wires, each with a row of tiny dots inside: a 2.7rem square at left (50% − 64rem, top 30.5rem); a tall 2.2×4.2rem chip (50% − 61.4rem, 43.2rem); 5.2×2.3rem (50% − 34.2rem, 44.1rem); 4.6×2.3rem (50% + 29rem, 44.1rem); 5.6×2.3rem (50% + 57rem, 44.1rem); 5.2×2.5rem (50% − 62.5rem, 60.6rem); a 2.7rem circle (50% + 60.4rem, 30.5rem); a 3.2rem square (50% + 57.4rem, 60.6rem).

**3. Asterisk node.** A 6rem tile at left 50% + 46.1rem, top 36.3rem, radius 1.3rem, light gradient #f1eee2 → #dedacb at 160°, soft drop shadow (0 1.2rem 2.2rem rgba(70,55,30,.2)) and a white inner top highlight, containing a 3.2rem near-black five-petal asterisk (five teardrop petals rotated 72° apart).

**4. Navigation (top, 1.4rem inset).** Left: a 25×4.7rem bar with a left-to-right gradient #dedacb → #cfcaba, holding a 2.6rem near-black rounded tile with a white asterisk, the wordmark "ostrel." (1.75rem, weight 500, −0.03em), and at the right end a 4rem square #3a1a1a menu button with two 1.9rem cream hairlines. Clicking it turns the lines into an X and wipes down (clip-path, 0.45s) a dropdown the width of the bar in #3a1a1a with four rows: Product 01, Automation 02, Pricing 03, Customers 04 (numbers in JetBrains Mono at 50% opacity; row hover #52262a). Right: two 4.7rem-high square buttons, "Log in" (maroon, cream text) and "Sign up" (white, ink text), 1.3rem weight 500, 1rem gap. Buttons lift 0.2rem on hover; white ones invert to ink.

**5. Headline block (centred, top 9rem).**
- Line "Backed by [F] Fernhollow": 1.65rem, weight 500; the F sits in a 1.6rem orange tile with white text.
- H1, two lines, 6.3rem, weight 400, line-height 0.96, letter-spacing −0.065em: "Smarter Financial" / "Management". "Financial" is taupe, the rest ink. Each word slides up from below its line (translateY 110% → 0, 1s, cubic-bezier(.2,.8,.2,1), 0.08s stagger) on load.
- Sub copy, 38rem wide, 1.75rem, line-height 1.42, muted: "Gain complete and confident control over each of your valuable assets with ease."
- Two 5.4rem-high square buttons with a 1.2rem gap: "Get started" (maroon) and "Request demo" (white), 1.5rem weight 500.

**6. The hand (the 3D centrepiece).** A canvas 42rem wide × 56rem tall (internal 660×880), horizontally centred with its left edge 20.2rem left of centre, bottom −7.5rem so the cuff is cut by the hero's bottom edge and the fingertips start just under the buttons.
- Rendering: draw the current frame through a WebGL fragment shader that keys out the green. For each pixel take d = green − max(red, blue); alpha = 1 − smoothstep(0.10, 0.38, d); suppress spill by pulling green down to 0.96 × max(red, blue), blended in by smoothstep(0.05, 0.16, d) so the sage device keeps its colour; output premultiplied alpha.
- Loading: show the keyed still first. Then play the clip once, muted and off-screen, and store a frame as a texture roughly every 0.068 s of media time (about 65 frames) so any pose can be shown instantly. Once the clip ends the cached frames take over. If autoplay is blocked, start on the first pointer press.
- Interaction: the horizontal cursor position chooses the frame. Cursor at the left edge shows the first frame, cursor in the middle shows the face-on pose (36% into the clip), cursor at the right edge shows the last frame (piecewise linear, slightly over-driven by 1.12 and clamped). The pose eases toward its target with an exponential follow (rate 9 per second), so the hand turns smoothly to "look at" the cursor. No fades or crossfades between frames.
- The canvas wrapper also moves in space: it shifts up to ±0.8rem horizontally and ±0.4rem vertically with the cursor, tilts on X up to ±3.5° with cursor height and rolls up to ±1.1°.
- Idle: before the first pointer move, after 4 s without movement, or when the pointer leaves the page, the virtual cursor drifts on slow sine waves (x: 0.5 ± 0.34 at 0.7 rad/s; y: 0.5 ± 0.2 at 0.45 rad/s), so the hand keeps turning gently by itself.

**7. Info block (bottom left, 2.4rem / 2.6rem inset, 51rem wide).** A JetBrains Mono tag "✻ /Info/" (1rem, #77726a, small asterisk icon), then 3.4rem below a paragraph at 3rem, line-height 1.075, −0.05em: "Ostrel helps finance managers automate manual work, gain real-time visibility into financial performance, and make faster, data-driven decisions with intelligent AI-powered automation." — ink up to "financial", the remainder in the dim grey.

**8. Finance cards (bottom right, 1.3rem from the right edge and 2rem from the bottom, 0.9rem gap, above the hand).** Two 27.5×19.6rem cards, radius 0.3rem, card background, shadow 0 1.6rem 3rem rgba(40,15,10,.22).
- Card 1 "Total Expenses", date "Feb 01, 2025 - Feb 05, 2025", amount "$ 678.23", badge "10.5%" + "from last month", legend "All categories": Dining & Drinks $603.19, Charity & Donations $44.70, Uncategorized $30.00.
- Card 2 "Total Income", same date, amount "$ 15,000.00", badge "9.5%", legend: Salary & Wages $7,000.00, Freelance Income $7,300.00, Uncategorized $700.00.
- Shared details: title 0.92rem weight 500; date 0.68rem in the secondary colour; top-right a cream icon tile (clock), a maroon icon tile (bars) and a maroon "Total ⌄" pill, each 1.75rem high; amount 1.85rem; the badge is a maroon mono chip with a small trend icon; bottom-left a 6.8rem donut (cream ring, 11-unit stroke, with a grey #8d8784 arc that draws in over 1.6s half a second after load); legend in 0.52–0.65rem type with cream bullet dots.
- 3D: each card tilts toward the cursor in a 90rem perspective — rotateY up to about ±22° × horizontal offset and rotateX ±18° × vertical offset (offsets measured from the card's own centre as a fraction of the viewport) — drifts up to ±0.6rem with the cursor, and carries a soft warm radial glare (rgba(255,225,190,.09), 22rem) that slides across it with the pointer.

**Parallax depths.** With the cursor offset from centre (−0.5…0.5), layers translate opposite to it by depth × 1.6rem (x) and × 1.2rem (y): wires −0.35 (moves with the cursor), headline 0.25, info 0.45, chips 0.7, asterisk node 1.9. The node additionally rotates in 3D: rotateY ±17°, rotateX ±15°, pushed 2rem toward the viewer. All pointer values are smoothed with an exponential follow (rate 7 per second when active, 2.2 when idle).

## About section (directly under the hero)

Deep oxblood background, cream text, centred, padding-top 10rem.
- Pill: cream 2.7rem-high tag with a small asterisk and "ABOUT US" (1.3rem, weight 500), with a faint 0.15rem cream outline.
- Statement, 88rem wide, 5.75rem, line-height 1.04, −0.055em, 6.4rem below the pill: "Ostrel [three tiles] helps finance managers eliminate manual work, gain real-time visibility into financial performance, and make faster, data-driven decisions through intelligent AI automation." After "Ostrel" sits a row of three overlapping rounded tiles (0.66em, colours #3b3432, #8c8683, cream) each with an asterisk; on hover the outer tiles fan out and rotate ±12°. Every word starts dim (#8b7b75) and turns cream in reading order as the section scrolls into view (progress = how far the paragraph's top has risen from 95% of the viewport height over a 75%-viewport distance; 0.35s colour transition per word).
- Stats, 13rem below: three equal columns separated by 1px cream hairlines at 45% opacity. Numbers 5.2rem, −0.05em, tabular: "500+", "80%", "$20B+"; labels 2.15rem in #b9aaa2: "Companies Optimizing", "Faster Financial Reporting", "Financial Data Processed". When the row is 40% visible the numbers count up from zero over 1.4s with a cubic ease-out.
- Bronze panel, 17rem below: a 26rem-tall block with a 2rem margin on the left and right, and only the top corners rounded (1.6rem), filled with a metallic gradient at 100° (#6a4a37 → #3a211c → #3d241e → #8d7458 → #d8c7a4 → #9c8463 → #b9a583), darkened at top and bottom, with a blurred diagonal light streak whose horizontal position follows the cursor (20%–80%).

## Responsive and accessibility

- Below 760px: root size 100vw / 46; the hero becomes a normal stacked flow (headline, hand, info paragraph, cards one above the other); chips and the asterisk node are hidden; the statement drops to 3.4rem; stats stack with horizontal dividers.
- prefers-reduced-motion: no wire pulses, no headline slide-in, and the hand stays on the keyed still.
- All motion is transform-only; no opacity fades on the hand video.
