# Eveee: Mascot Preloader Hero, build brief

Build this page exactly as described: a one-screen hero for a language-learning app called **Eveee**, opened by a preloader in which a huge pink furry cat fills the screen, looks around, laughs and drops out of the page while the hero builds up behind it. Make it one self-contained `index.html` with inline CSS and plain JavaScript. No frameworks, no libraries.

The order of events:
1. An empty light-grey page.
2. The big cat pops up from the bottom, eyes to the left, looks to the middle, then laughs with closed eyes and an open mouth. The navbar slides in above its head.
3. The cat drops straight down out of the page. The headline rises letter by letter in the space it leaves.
4. A white loop line, three flags, a phone, a second cat in the corner, a toy plane, a star, the copy with two store buttons and a phrase card arrive. The small cat head in the phone makes one full turn.
5. After about 3.9 seconds everything rests and stays still. Nothing loops.

---

## 1. Assets (use these exact URLs)

| Asset | URL | What it is and how it is used |
|---|---|---|
| Big cat clip | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261231_155846_7dd674c2-84d7-499b-b08f-773a12bb0aa0.mp4` | 1920×1080, 24 fps, 4 s, silent, on flat chroma green. Keyed in WebGL (section 7) and played at 2.1× speed. CORS is open. |
| Corner cat | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261231_155727_b4a5b252-ad34-4a9b-af11-f8f9de40184f.png&w=1400&q=85` | Square transparent cut-out of the same cat looking at the viewer. |
| Props sheet | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261231_155712_cb359e20-1e23-4974-ae2c-0e8db7a98e81.png&w=1536&q=85` | Square transparent 2×2 sheet: orange felt toy plane (top left), pink furry star (top right), app icon with the cat on purple (bottom left). |

**Cropping the props sheet.** Plane and star: a square box with `overflow:hidden` and, inside it, the sheet at `width:200%`; for the star add `margin-left:-100%`. App icon: a CSS background, `background-size:286.6%`, `background-position:11.6% 88.4%`.

**Turning head in the phone.** This is a sprite of 72 pictures of a small furry cat head, 288×288 px each, 9 columns × 8 rows, 5° of turn per picture, transparent. Picture 0 faces the viewer. It has no public URL: it is embedded as base64 in the page's HTML code and ships in the React project as `public/images/head-turn.webp`. If you have neither, show the corner cat image at the same size and leave out the turn.

## 2. Fonts

Both are Google Fonts, variable, latin subset, `font-display:block`:

- **TikTok Sans** (axes opsz 12–36, wdth 75–150, wght 300–900): `https://fonts.gstatic.com/s/tiktoksans/v8/70lAu7g-Lm8OXGnh_Ow1sUfFMmdd9dRE425wpTDUXE9f.woff2`. Used for everything except the navbar links. Turn `font-optical-sizing` off and set `font-variation-settings:"opsz" N` by hand; the optical size changes the letter shapes a lot.
- **Plus Jakarta Sans** (wght 200–800): `https://fonts.gstatic.com/s/plusjakartasans/v12/LDIoaomQNQcsA88c7O9yZ4KMCoOg4Ko20yw.woff2`. Used for the navbar links, Login and the button.

| Text | Font | Weight | opsz | Size | Line height | Tracking | Colour |
|---|---|---|---|---|---|---|---|
| Logo word | TikTok Sans | 800 | 30 | 32n | 1 | −.022em | #050505 |
| Nav links | Plus Jakarta Sans | 500 | – | max(11px, 14.15n) | 1 | −.022em | #111 |
| Login | Plus Jakarta Sans | 700 | – | same | 1 | −.015em | #111 |
| Button | Plus Jakarta Sans | 600 | – | same | 1 | .008em | #fff |
| Headline | TikTok Sans | 680 | 36 | 118.4u | 119.5u | −.036em | #20363f |
| Copy | TikTok Sans | 500 | 20 | max(11px, 20.4u) | 1.225 | −.018em | #20363f |
| Phone time | TikTok Sans | 600 | 20 | max(11px, 17p) | 1 | .01em | #000 |
| Card tag | TikTok Sans | 750 | 24 | max(9.5px, 9.7p); 11px minimum outside desktop | 1 | −.01em | #fff |
| Card phrase | TikTok Sans | 750 | 30 | 31.4p | 38p | −.010em | #000 |
| Card meaning | TikTok Sans | 400 | 20 | max(11px, 14.9p) | 19p | −.022em | #858585 |

Use `-webkit-font-smoothing:antialiased`.

## 3. Colours

- Page background: `linear-gradient(#ececee, #f3f3f4 45%, #fff)`; html and body #fff.
- Ink #20363f · coral button #f88584, hover #f26c6e · store buttons #2f2f2f, hover #111 · loop line #fff · nav link pills #fff.
- Phone frame #fff. Screen: `linear-gradient(100deg, #ffd6c4 0%, #ffbdb1 45%, #ffb0ac 78%, #fdb5ae 100%)`.
- Card #fff, tag #f48984, speaker chip #f9d9a1 with a #3a2d18 icon.
- Flag discs #f1f1f2 with a white ring.

## 4. Units and layers

The desktop frame is **1440 × 917 units**:

- `u = min(100vw/1440, 100svh/917)`: one design unit.
- `n = max(u, .8px)`: the navbar's unit. `p = max(u, .72px)`: the phone's unit.
- `mx = (100vw − 1440u)/2`: spare width per side. `ey = 100svh − 917u`: spare height. Elements share out the spare space as given below, so the layout opens up on wide or tall windows instead of leaving bars.

The page is `100svh` tall with `overflow:hidden`. Layers from back to front: loop line; plane and star (1); phone (2); headline and copy (3); corner cat (4); big cat (5); navbar (6); cover (9).

## 5. Elements on desktop

**Loop line.** A full-page SVG, `viewBox="0 0 1440 917"`, `preserveAspectRatio="xMidYMid slice"`, one path, no fill, white stroke 10.5, round caps:

`M420,-30C412.5 -25.3 397.5 -14.8 375 -2C352.5 10.8 316.7 27 285 47C253.3 67 215.2 91.2 185 118C154.8 144.8 122.2 179.3 104 208C85.8 236.7 77.5 263.8 76 290C74.5 316.2 85.5 340.7 95 365C104.5 389.3 117.2 416.2 133 436C148.8 455.8 165.5 469 190 484C214.5 499 247.5 516.5 280 526C312.5 535.5 348.3 540.7 385 541C421.7 541.3 457.5 537.8 500 528C542.5 518.2 602 499.2 640 482C678 464.8 700.3 447.8 728 425C755.7 402.2 786.5 372.8 806 345C825.5 317.2 840.7 281.5 845 258C849.3 234.5 840 215.8 832 204C824 192.2 811.5 187.2 797 187C782.5 186.8 762.2 190.5 745 203C727.8 215.5 708.2 236.7 694 262C679.8 287.3 667 323.7 660 355C653 386.3 650.7 419.2 652 450C653.3 480.8 658.7 510 668 540C677.3 570 689.3 604 708 630C726.7 656 754.7 681.2 780 696C805.3 710.8 832.5 716.3 860 719C887.5 721.7 906.7 722.7 945 712C983.3 701.3 1047.5 675 1090 655C1132.5 635 1165 616.2 1200 592C1235 567.8 1269.2 539.5 1300 510C1330.8 480.5 1360 445.8 1385 415C1410 384.2 1424.2 365 1450 325C1475.8 285 1508.3 232.5 1540 175C1571.7 117.5 1623.3 12.5 1640 -20`

**Navbar.** 100n tall at the top; everything is centred on the line 50n from the top.
- Left, at 29n: the app icon, 50n square, radius 10n, then a 14.5n gap and the word "Eveee".
- Centre: four white pills, 4.7n apart: "Language", "Features", "About", "Community". Each is 37.5n tall, with 18.4n side padding and fully round ends. Hover: ink background, white text, .25 s.
- Right, at 29n: "Login" as plain text (underline on hover), a 23n gap, then the coral button "Let it work", 50n tall, 16n side padding, radius 9n.

**Headline.** Three centred lines: "Learn a new", "language", "by talking". The block is centred on x = 50vw + 5.7u, with its top at 137.2u + .4ey.
- Line 2 is shifted right by 1.232em, line 3 left by .052em and down by .056em.
- Each line clips its letters (`overflow:hidden`), with .06em side and .22em bottom padding cancelled by negative margins, so descenders stay whole.
- The h1 has `aria-label="Learn a new language by talking"`; the visual lines are `aria-hidden`.
- To the left of "language", .287em before it and starting .442em above the middle of the line, sit three overlapping flag discs, .835em wide with a .036em white border. The second overlaps the first by .092em, the third overlaps the second by .135em. In each is a round flag, .445em wide, drawn on a 40×40 grid:
  - Denmark: #cf2440, with a white upright from x 12 to 17.6 and a white bar from y 17.2 to 22.8.
  - Czech Republic: white top half, #de2128 bottom half, #38619c triangle (0,0)–(20,20)–(0,40).
  - Costa Rica: #1b1bb5, white from y 6.5 to 33.5, #de1f26 from y 13 to 27.

**Copy.** Centred on x = 232u + .4mx, top at 644u + .75ey. Three fixed lines: "Your AI tutor, Eva, gets you" / "speaking from day one and helps" / "you build fluency faster."
34u below: two square buttons, 96u, radius 25%, 13u apart, #2f2f2f, with white icons 37% wide and 40% tall (24×24 grid). Hover: #111, and the icon grows to 1.1 in .35 s, `cubic-bezier(.2,.8,.2,1)`. Labels for screen readers: "Download on the App Store", "Get it on Google Play".
- Apple icon: `M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701`
- Play icon: `M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z`

**Phone.** 398p wide, centred on x = 50vw + 29u, from y = 538u + .6ey down to the page's bottom edge, which cuts it off. White 8p border on the top and sides, outer radius 66p, inner radius 56p. Inside the screen (all in p, from the screen's top left):
- Rings: a 620 circle centred at the screen's middle, y 118: `repeating-radial-gradient(closest-side, rgba(255,150,146,.10) 0 9%, rgba(255,214,200,.08) 9.4% 18%)`, faded out by the mask `radial-gradient(closest-side, #000 40%, transparent)`.
- Bottom fade, 190 tall: `linear-gradient(rgba(252,244,242,0), rgba(251,243,241,.6) 65%, rgba(249,245,244,.96))`.
- Status bar at y 15, 37 tall: "9:41" at x 29; a black pill at x 128.5, 127.5 wide, with an 11 px camera lens 11 from its right end (`radial-gradient(#141a4a 20%, #0a0a18 70%)`); signal, wifi and battery icons in black at x 285, 82 wide.
- The turning head: 115 square, centred at x 189, y 115.5. Behind it is a soft red glow, 76% wide and 52% tall, hanging 10% below: `radial-gradient(closest-side, rgba(238,72,84,.5), rgba(240,90,96,0))`.
- Phrase card at x 50, y 184: 286 × 170, radius 20, white, 17 padding.
  - Tag "REPEAT THE PHRASE": top left, 20 tall (at least 16px), 7 side padding, radius 5.
  - Speaker chip: top right, 20 square, radius 6, with a line icon (stroke 1.5, round).
  - Phrase at y 48, two lines: "Un café con" / "leche, por favor." The words café, leche and favor have a black squiggle underline, 3.8 tall, a repeated wave (tile 12×7, path `M0 5.2Q3 -1.6 6 3.5T12 5.2`, stroke 2.3). Mark it `lang="es"`.
  - Meaning at y 135: "A coffee with milk, please."

**Corner cat.** 612u square, 188u past the right edge and 120u below the bottom edge, so the page crops it. Alt text: "Eva, a round pink furry cat, looking at you".

**Plane.** 280u wide, left 13u + .4mx, top 300u + .4ey. **Star.** 212u wide, 80u past the right edge, top 90u + .2ey.

**Big cat.** A fixed 16:9 box, centred at the bottom of the window, `max(1800u, 100vw, 177.78svh)` wide, no pointer events, transform origin 82.86% 6.4%.

## 6. Other screens

Every size here is a designed layout, not a scaled desktop.

**Phones (below 600px wide): 390 units wide, sized by width only.** `u = 100vw/390`, `n = .84u`, `p = .88u`. The page is `max(100svh, 962u)` tall and scrolls when it is taller than the window; `ey` is the page height minus 962u.
- Navbar: logo at 18u, coral button at least 44u tall (radius 11u, text 15u), and an 8u gap to a white 44u menu button (radius 11u) with two 18u × 2u bars, 7u apart. The links and Login are hidden.
- Menu: the button opens a white panel 80u from the top, 12u from both sides, 8u padding, radius 22u, shadow `0 18u 50u rgba(32,54,63,.18)`. Rows: Language, Features, About, Community, Login, each 54u tall, 19u text, weight 600. It unrolls from the top with clip-path and moves down 8u in .4 s, `cubic-bezier(.2,.8,.2,1)`; the two bars turn into a cross in .35 s. It closes on a link, a tap outside or Escape (focus goes back to the button). Keep `aria-expanded` up to date.
- Headline 56u / 56u, centred at 50vw + 2u, top 98u + .2ey. Copy 17u / 1.3, centred, top 288u + .3ey; store buttons 60u, 11u apart, 18u below.
- Phone centred, top 468u + .5ey. Corner cat 206u, right −14u, bottom −30u. Plane 112u, left 6u, top 358u + .3ey. Star 104u, right −34u, top 360u + .3ey. Big cat `min(205vw, 177.78svh)` wide.

**Tablets and narrow windows (600–1000px wide and taller than 520px, or any portrait window from 600px): 768 units wide.** `u = min(100vw/768, max(1.12px, 100svh/1024))`, `n = .9u`, `p = .96u`, page `max(100svh, 1024u)` tall, scrolls if needed.
- Headline 108u / 106u, centred at 50vw + 4u, top 112u + .3ey. Copy 20u / 1.25, centred, top 460u + .4ey; store buttons 76u, 12u apart, 18u below.
- Phone centred at 50vw − 96u, top 658u + .6ey. Corner cat 352u, right −24u, bottom −28u. Plane 200u, left 28u + .6mx, top 450u + .4ey. Star 170u, right −50u, top 470u + .4ey. Big cat `max(100vw, min(190vw, 177.78svh))` wide.

**Phones on their side (from 600px wide, up to 520px tall): 844 × 390 units.** `u = min(100vw/844, 100svh/390)`, `n = max(.8u, .78px)`, `p = .72u`.
- Text on the left: headline 50u / 48.5u centred at 204u + mx, top 82u; copy max(11px, 12.5u) / 1.24, top 238u; store buttons 46u, 9u apart, 12u below.
- Phone centred at 526u + mx, top 80u. Corner cat 196u, right −8u, bottom −14u. Plane 104u, left 10u + mx, top 262u. Star 96u, right −30u, top 84u.

No screen may scroll sideways, and the navbar stays on one line.

## 7. Keying the big cat

Draw the video into a 1600×900 WebGL canvas (smaller if the box is smaller; pixel ratio up to 2) with alpha, premultiplied, linear filtering. For each pixel:

1. **Colour fix.** The clip was written as BT.601 but browsers read it as BT.709. Undo it: `y = dot(rgb, (.2126,.7152,.0722))`, `cb = (b−y)/1.8556`, `cr = (r−y)/1.5748`; then `r = y+1.402cr`, `g = y−.344136cb−.714136cr`, `b = y+1.772cb`, clamped.
2. **Greenness** `k = min(g − .84r, g − b − .05)`, so gold fur and eye whites are never keyed. Take `d` as the larger of `k` at the pixel and the average of `k` at four neighbours 1.5 px away.
3. `alpha = 1 − smoothstep(.015, .36, d)`.
4. **Spill:** `g = min(g, max(.82r, min(r, b+.10)))`.
5. **Edge:** mix the colour towards (1, .83, .62) where alpha is low: `mix(gold, colour, smoothstep(.55, 1, alpha))`. The outline then melts into the fur's golden rim.
6. Output colour × alpha, alpha.

A uniform `down` moves the drawn quad down by a number of canvas heights. It is used for the drop.

## 8. Loading and the start

1. Until the entrance starts, only the empty page background shows, under a cover layer (same background, opacity .998, so the browser really paints what lies behind it).
2. Wait for the fonts, the images, the head sprite and the **whole clip** (fetched as a blob, so it can't stall). Give up after 12 s and play without the big cat. If the tab is hidden, wait until it is visible.
3. Behind the cover, show every layer for at least 450 ms and until 12 calm frames in a row (under 40 ms each), 900 ms at most, drawing the clip's first frame each time. This prevents stutter during the entrance.
4. Start the clip at `playbackRate 2.1`. When its first moving frame is drawn, start the entrance and remove the cover.

## 9. The entrance

One clock. Times are in seconds; the page starts moving at **0.43**, so an animation's delay is its time minus 0.43. Use the Web Animations API with `fill:both`.

| Start | Length | Element | Motion | Easing |
|---|---|---|---|---|
| 0.444 | .283 | Big cat box | translate(2.3%, 95%) scale(.3) → none | cubic-bezier(.232,.447,.008,.985) |
| 0.74 | .55 | Logo, links, account | 9px up → place | cubic-bezier(.3,.3,.4,1) |
| 0.74 | .50 | same | opacity 0 → 1 | linear |
| 1.793 | .637 | Big cat (inside the canvas) | drops 1.14 canvas heights | cubic-bezier(.37,.299,.004,.905) |
| see below | .30 | Each headline letter | translateY(132%) → 0, from behind its line's edge | cubic-bezier(.16,.8,.3,1) |
| 1.955 | .75 | Loop line | revealed top to bottom, inset(0 0 100% 0) → 0 | cubic-bezier(.2,.75,.4,1) |
| 2.055, 2.105, 2.155 | .24 | Flags | scale 0 → 1 | cubic-bezier(.2,.7,.3,1) |
| 2.029 | .636 | Phone | translateY(100%) → 0 | cubic-bezier(.009,.642,.011,.899) |
| 2.335 | .50 | Corner cat | opacity 0 → 1 | cubic-bezier(.35,.2,.6,1) |
| 2.648 | .701 | Plane | translateX(5%) scale(.4) → none | cubic-bezier(.001,.929,.781,.911) |
| 2.648 | .701 | Star | translateX(−20%) scale(.4) → none | same |
| 2.64 | .03 | Plane, star | opacity 0 → 1 | linear |
| 2.64 | .82 | Copy and store buttons | opacity 0 → 1 | linear |
| 2.781 | 1.026 | Phrase card | scale .8 → 1 | cubic-bezier(.059,.685,.219,.988) |
| 2.775 | .03 | Phrase card | opacity 0 → 1 | linear |

**Letter start times** (spaces skipped):
- "Learn a new": 1.783, 1.795, 1.802, 1.812, 1.820, 1.834, 1.852, 1.882, 1.933
- "language": 2.000, 2.012, 2.020, 2.029, 2.046, 2.065, 2.098, 2.165
- "by talking": 2.198, 2.206, 2.216, 2.228, 2.249, 2.264, 2.282, 2.316, 2.388

**Turning head** (time → degrees): 2.02 → −184, 2.2 → −143, 2.4 → −97, 2.55 → −64, 2.7 → −32, 2.86 → 2, 3 → 48, 3.2 → 120, 3.4 → 180, 3.6 → 226, 3.8 → 281, 4 → 336, 4.15 → 356, 4.3 → 360. Join the points with one monotone cubic (harmonic-mean slopes, first slope 215°/s, last 0). The picture is `round(degrees/5) mod 72`, always positive.

**Smoothness rule for the big cat.** Never move, hide or remove the canvas after the drop, and keep redrawing it until 4.4 s. Chrome on Windows freezes for about 0.3 s when a large canvas moves away or stops updating in the middle of an animation. The cat drops inside the canvas, and the empty transparent canvas stays. Pause the clip once it passes 3.7 s.

On phones and tablets, scrolling is locked until 2.45 s and then released.

## 10. Reduced motion and failures

- `prefers-reduced-motion: reduce`: no clip and no entrance. Show the finished page straight away, with the head facing the viewer.
- If the clip or WebGL fails, skip the big cat: the clock starts at 1.78 and the navbar comes in at 1.8.

## 11. Accessibility and checks

- Links and buttons get a 3px ink focus outline, 3px away. Decorative images have an empty alt.
- Page title: "Eveee | Learn a new language by talking". Description: "Your AI tutor, Eva, gets you speaking from day one and helps you build fluency faster."
- Check 1440×900, 768×1024, 390×844, 390×664, 844×390 and 1920×1080: nothing overlaps, nothing scrolls sideways, and touch targets on phones are at least 44px.
