# Nightward: Calm Defence for Busy Teams (full landing page brief)

Build a single-file, three-section landing page for **Nightward**, a fictional cybersecurity company. The concept is "security sold as comfort": a thick blackish-indigo frame holds a pale grey stage. On the stage, rippling velvet sheets in periwinkle, indigo, lilac and butter cushion one white ceramic shield. Below the hero, two dark panels continue the frame colour, so scrolling feels like going deeper inside the vault: a partners marquee, then three service cards with live 3D icons.

Everything below is exact. Build it as one `index.html` with inline CSS and JS, no framework. It uses one font (Inter), the Lenis smooth-scroll library and the Higgsfield asset links listed here. Nothing else is downloaded.

---

## 1. Assets (use these links exactly; never re-host or re-encode)

| Use | URL |
|---|---|
| Hero loop video (MAGI-2, 1440×1440, 25 fps, 106 frames, 4.24 s, silent) | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_061330_6f7ef758-7bc7-48b9-a65e-31c47deb6927.mp4` |
| Hero poster (still the loop was made from) | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261205_061154_818fb339-eea3-4c90-abc3-5274eb8ef6c2.png&w=1080&q=85` |
| Service-icon sheet video (MAGI-2, 1920×1080, 25 fps, 106 frames: radar dish, server stack with gear, shield with tick, on near-black #100c20) | `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_061337_fd48b3f8-6b0c-40d8-91f0-27bb47dada0f.mp4` |
| Service-icon sheet still (2688×1520, same framing ×1.4), used as the icon poster | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261205_061158_b9af0310-4271-49f3-9dbf-bd3b6c4adfad.png&w=1600&q=85` |
| Font | Inter (Google Fonts, latin subset, variable 400–600), woff2: `https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2`. Self-host it next to the page, or embed it as base64 in the single-file version. `font-display: swap`. |
| Smooth scroll | Lenis **1.1.13** UMD: `https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js` (inline it in the single-file version) |

All `<video>` elements: `muted playsinline preload="auto" crossorigin="anonymous"`, no `loop` and no `autoplay` attribute (the loop is driven by script, §6). The CDN sends `Access-Control-Allow-Origin: *`, which WebGL needs.

---

## 2. Design tokens

| Token | Value | Use |
|---|---|---|
| page | `#fcfcfc` | body background, the thin gutters between blocks |
| frame | `#100c20` | hero frame, tabs, both dark panels (matches the icon video's ground) |
| stage | `#e8e8e8` | hero stage (matches the hero video's ground) |
| ink | `#141123` | dark text, nav pill border, dark buttons |
| lilac | `#a9a5f3` | "On" pill, card numbers, "Learn more" on dark |
| indigo | `#9898ea` | layers-icon mid tone |
| butter | `#f8ec9e` | card hover fill |
| muted | `#5d5b66` | hero paragraph |
| soft | `#b7b5c6` | panel paragraphs |
| card outline | `rgba(196,193,255,.5)` | card border and number tab lines |

**Typography:** Inter everywhere. Display weight 400, card titles and logo 500. Antialiased (`-webkit-font-smoothing: antialiased`).

**Layout unit `--u`:** the page was designed on a 1440×900 frame.
- **Desktop (above 820 px):** `--u = contentWidth / 1440`. Set it from `document.documentElement.clientWidth` in JS (on load and on resize), with `calc(100vw/1440)` as the CSS fallback. The scrollbar is excluded, so right-anchored pieces line up exactly.
- **820 px and below:** `--u = min(contentWidth / 390, 1.5px)`.

Every size below is in `u` (write `calc(N * var(--u))`). Card internals use container-query units (`cqw`) of the card's own width.

---

## 3. Section 1: hero (desktop)

**Frame:** margin `10u 15u 0`, height `835u`, background frame, radius `30u`, `position: relative`.

**Stage:** absolute; left `31u`, top `26u`, right `32u`, bottom `35u`; background stage; radius `34u`; `overflow: hidden`.

**Hero video pair:** both inside the stage, absolute, left `-98u`, top `-8u`, `905u × 905u`, `object-fit: cover`. Each has a right-edge fade, `mask-image: linear-gradient(to right, #000 82%, transparent 99%)`, so the video's ground melts into the stage. The second video starts at opacity 0. The poster goes on the first video.

**Cut-out tabs:** frame-coloured blocks laid over the stage, z-index 2. They make the stage look notched.
- **Logo tab:** left `31u`, top `26u`, `250u × 90u`, bottom-right radius `40u`.
- **Right tab:** right `32u` (anchored to the right), top `26u`, `343u × 86u`, bottom-left radius `40u`.
- **Crazy-mode tab:** left `31u`, top `740u`, `314u × 60u`, top-right radius `40u`.

**Six concave fillets:** each is a `32u` square with `radial-gradient(circle at <corner>, transparent calc(32u − .5px), frame 32u)`, z-index 2. They round the inside corners where the tabs meet the stage edge.
- `f1`: left `281u`, top `26u`, circle at 100% 100%.
- `f2`: left `31u`, top `116u`, circle at 100% 100%.
- `f3`: right `375u`, top `26u`, circle at 0 100%.
- `f4`: right `32u`, top `112u`, circle at 0 100% (the stage's top-right corner under the right tab).
- `f5`: left `31u`, top `708u`, circle at 100% 0.
- `f6`: left `345u`, top `768u`, circle at 100% 0.

**Logo:** in the logo tab, absolute, left `47u`, top `50u`, white, 24u weight 500, letter-spacing .005em, gap `13u`.
- **Mark:** `37u` square with a `1.6u` white border and `9u` radius, holding a white 4-point star at 64% size. Star path, viewBox 24: `M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.6.6-9.9 4.9-10.5 10.5C11.4 16.9 7.1 12.6 1.5 12 7.1 11.4 11.4 7.1 12 1.5z`.
- **Wordmark:** "NIGHTWARD".
- **Link:** to the page top.

**Nav pill:** on the light strip of stage between the two top tabs.
- **Box:** absolute, left `302u`, width `712u`, top `50u`, height `47u`, `1px` ink border, fully round. It must fill that strip.
- **Links:** 16u ink, spread with `justify-content: space-evenly`, in this order: Services → #services, Pricing → #top, About → #partners, Contact us → #contact. Hover: opacity .55 over .25 s.

**Right tab contents:** flex, right `43u`, top `46u`, gap `23u`.
- **Pills:** height `44u`, padding `0 19u`, 16u white, fully round.
- **"English" pill:** `1px rgba(255,255,255,.35)` border, followed by a small chevron (`9u`, stroke white 1.4, path `M2 3.5l3 3 3-3` in a viewBox of 10).
- **"Let's Connect" pill:** `1.5u` white border, left padding `14u`. Before the text, a `23u` white circle with an ink arrow → #contact.
- **Arrow icon (used everywhere):** viewBox 24, stroke 2.4–2.6, round caps and joins, path `M5 12h13M13 6l6 6-6 6`, drawn at 52% of its circle.

**Headline block:** absolute in the stage, left `716u`, top `250u`, width `640u`, z-index 3 (above the videos).
- **h1:** 76u, weight 400, line-height 88u, letter-spacing −0.05em, `white-space: nowrap`, ink.
  - **Line 1:** "Calm Defence".
  - **Line 2:** a flex row with gap `14u`, starting with a layers icon (`64u × 68u`, `margin-top: 6u`), then "for Busy Teams.".
  - **Layers icon:** an SVG of three stacked isometric rhombus slabs, each with a darker 5u side band (viewBox 75×80):
    - Bottom slab: butter gradient `#fbf3b8→#efdc84`, side `#e2cd6c`.
    - Middle slab: indigo gradient `#8c87ec→#6b66d4`, side `#5b56c2`.
    - Top slab: lilac gradient `#c4c1fb→#9e99f0`, side `#8a85e6`.
    - Top-face rhombi: `(37.5,44)(73,58)(37.5,72)(2,58)`, then the same shape at y offsets −16 and −36.
  - **Accessible name:** the h1 carries `aria-label="Calm Defence for Busy Teams."`.
- **"Contact Us" row:** link to #contact, flex, `margin-top: 70u`, height `30u`, 19u ink.
  - **Arrow circle:** `27u`, ink fill, white arrow, margin `0 14u 0 1u`.
  - **Text:** "Contact Us".
  - **Short rule:** after the text, a `237u × 1px` rule in `rgba(20,17,35,.22)`, margin-left `30u`.
- **Full rule:** `455u × 1px`, `rgba(20,17,35,.42)`, margin-top `13u`.
- **Paragraph:** margin-top `19u`, width `428u`, 20.5u, line-height 27u, muted, letter-spacing −0.01em. Text: "Nightward helps modern teams stay ahead of threats with intelligent monitoring, rapid response and security built for what's next." It wraps to 3 lines.

**Crazy mode:** absolute, left `54u`, top `766u`, in the bottom-left tab.
- **Label:** "Crazy mode", 19u `#c8c6d6`, margin-right `8u`.
- **Buttons:** "On" and "Off", gap `11u`, height `36u`, padding `0 16u`, 18u, fully round, `1px rgba(255,255,255,.5)` border, white text.
- **Pressed state:** the `aria-pressed="true"` button is filled lilac with a lilac border and ink text. "On" starts pressed.
- **Behaviour:** clicking either button presses it and releases the other. It changes nothing else. Colour transitions take .3 s.

---

## 4. Section 2: partners (desktop)

**Panel:** margin `15u 15u 0` (side margins match the hero frame so all three blocks line up), height `717u`, background frame, radius `30u`, white text, `overflow: hidden` (the overflow clips the title slide). Give it `id="partners"`.

- **Title block:** absolute, left `66u`, top `84u`. The h2 reads "Our Partners", 79u, weight 400, line-height 96u, letter-spacing −0.04em, nowrap.
- **Hairline:** absolute, left `66u`, right `67u`, top `187u`, 1px `rgba(255,255,255,.26)`.
- **Paragraph:** absolute, left `66u`, top `213u`, width `548u`, 21.4u, line-height 27u, soft, letter-spacing −0.01em. Text: "We work with industry-leading technology partners to build stronger, safer and more resilient organisations. Together, we make security simpler, smarter and more effective."
- **Link:** absolute, left `66u`, top `343u`, `id="contact"`, 21u white, gap `14u`. A `30u` white circle with an ink arrow, then "Contact Us".
- **Marquee:** absolute, full width, top `443u`, height `175u`.
  - **Track:** a flex row, gap `23u`, `width: max-content`, `will-change: transform`.
  - **Logo cards:** `265u × 175u`, `1.5u rgba(255,255,255,.5)` border, radius `16u`. The contents are centred: a `44u` SVG mark, gap `12u`, then the wordmark (36u, weight 500, letter-spacing −0.02em, `#eceaf4`).
  - **The 5 invented partners**, in order (all SVGs viewBox 44, fill or stroke `#eceaf4`):
    1. **zenith:** two lightning bolts, the second at .75 opacity.
    2. **vexora:** two concentric open arcs, stroke 4.5, round caps.
    3. **solstice:** four r8 circles around a 10×10 centre square (a clover).
    4. **cortrex:** an "A" peak triangle with a .7-opacity inner notch.
    5. **omnic:** a hexagon outline (stroke 5) with an r5 centre dot.
  - **Clones:** JS appends 3 clone sets (`aria-hidden`), so the strip always overflows the viewport.

---

## 5. Section 3: services (desktop)

**Panel:** same style as partners, height `953u`, margin-bottom `15u`, `id="services"`.

- **Title block:** absolute, left `62u`, top `37u`. The h2 reads "How can Nightward help?", 76.5u, line-height 96u, −0.04em, nowrap.
- **Hairline:** absolute, left `62u`, top `138u`, width `548u` (short, unlike the partners hairline).
- **Paragraph:** left `62u`, top `167u`, same style as the partners paragraph. Text: "From 24/7 monitoring to proactive testing, we give you the visibility and control to stay ahead of threats, meet compliance and build long-term resilience."
- **Link:** left `64u`, top `279u`, gap `12u`, with a `28u` white arrow circle. Text: "Services" → #services.
- **Cards grid:** absolute, left `52u`, right `52u`, top `358u`, 3 equal columns, gap `32u`.

### Card (an `<article>`, `tabindex="0"`)

Each card has `aspect-ratio: 418/503` and `container-type: inline-size`; all units below are its cqw. It holds two stacked faces plus one icon canvas.

- **Faces:** absolutely positioned over the whole card, radius `4.8cqw`, opacity transition `.57s` with easing `linear(0,.01,.04,.09,.18,.28,.40,.52,.62,.70,.77,.82,.87,.91,.94,.96,.98,.99,1)`. That easing is the reference's measured per-frame opacity: a soft S-curve that leads slightly.
- **Base face (dark):** border `max(1px,.36cqw)` card-outline colour, transparent fill.
  - **Number tab:** at the top-left, `21.5cqw × 12.7cqw`, with right and bottom borders in the outline colour, bottom-right radius `4.3cqw`, nudged `−.36cqw` to sit on the card border. It holds "/01", "/02" or "/03" in lilac, 5.4cqw, −0.02em.
  - **Title:** an h3, centred, top `73cqw`, 7.25cqw, line-height 8.6cqw, weight 500, −0.04em, white.
  - **"Learn more":** top `104cqw`, centred, gap 2.9cqw, 5.05cqw lilac. Before it, a `6cqw` lilac-filled circle with a frame-coloured arrow.
- **Fill face (hover):** butter background, ink text, opacity 0 at rest, `aria-hidden`. It has the same number tab (lines `rgba(20,17,35,.75)`, ink text) and the same title in ink at the same position.
  - **Description:** at top `87cqw`, left and right `12cqw`, centred, 4.35cqw, line-height 6.1cqw.
  - **"Learn more" link:** ink text, with an ink-filled circle and a butter arrow.
- **Two-line title:** card 2's title "Compliance<br>on autopilot" sits at top `70.5cqw` on both faces, and its description at `90cqw` with line-height 5.8cqw.
- **Hover (or `.on`):** the fill face goes to opacity 1 and the base face to opacity 0, both on the same curve.

| # | Title | Description | Icon crop x (in the 1920×1080 sheet) |
|---|---|---|---|
| /01 | Always-on watch | We detect and respond to threats before they become incidents. | 109 |
| /02 | Compliance on autopilot (2 lines) | Audit-ready controls and evidence, kept current without the busywork. | 690 |
| /03 | Steady pen testing | Regular, realistic attack tests that find the gaps before anyone else does. | 1280 |

**Icon canvas:** one per card, the last child, above both faces.
- **Placement:** z-index 2, `pointer-events: none`, `aria-hidden`, left 50% with `translateX(−50%)`, top `6.5cqw`, `58.6cqw` square.
- **Edge fade:** `mask-image: radial-gradient(closest-side, #000 72%, transparent 100%)`.
- **Poster:** until the first WebGL frame, the canvas background is the icon-sheet still with `background-size: 369.2% auto` and `background-position: X% 49.85%`, where X = 7.79 / 49.29 / 91.43 for cards 1–3.
- **Hiding the poster:** the background is removed (class `.live`) after the first draw, and also while the card is hovered or `.on`.

---

## 6. Video loops (exact method)

Both MAGI clips used the same still as first and last frame, so **frame 100 matches frame 0**. Frames 24, 49 and 74 are near-duplicates. Leave them; they read as three 40 ms holds.

**LoopPair(videoA, videoB):** two `<video>` elements on the same URL. Constants: E = 4.0 s (frame 100), X = 0.2 s, playbackRate = 1.04 (re-applied on `loadedmetadata`). One loop lasts 4.0 / 1.04 ≈ 3.85 s.

**Start:** both videos at time 0; play A.

**Every animation frame:**
1. If A is paused (not ended, not fading), play it.
2. When A reaches E (or ends): set B to 0, play it, and mark the pair as fading. A keeps playing through frames 100–105.
3. While fading: w = clamp(B.currentTime / X). When B reaches X, or A ends: pause A, set A back to 0 so it's ready, swap the roles (B is now the active video), and reset w to 0.

**Hero rendering:** the active video gets `opacity: 1; z-index: 1`. The idle one gets `z-index: 2; opacity: w`. At the seam this shows (1−w)·end + w·start, the same pose on both sides, so there is no ghost.

**Icon rendering (WebGL 1, one context per card canvas):** the icon sheet's LoopPair uses two hidden feed videos (`position: fixed`, 2×2 px, opacity .01; never `display: none`, which stops decoding).
- **Per frame, only for canvases within 50 px of the viewport:**
  - **Size:** set the canvas to its CSS width × min(DPR, 2).
  - **Textures:** upload the active video as texture 0. Upload the idle video as texture 1 while w > 0 (otherwise the active video again).
  - **Draw:** a full-screen quad.
- **Fragment shader:**
  - **Crop:** `t = crop.xy + uv * crop.zw`, with `crop = (x0/1920, 282/1080, 520/1920, 520/1080)`.
  - **Seam mix:** `c = mix(texA(t), texB(t), w)`.
  - **Key out the dark ground:** `bg = (0.059, 0.045, 0.118)` and `a = smoothstep(.03, .15, distance(c, bg))`. This is difference matting.
  - **Unpremultiply:** `f = clamp((c − bg·(1−a)) / a, 0, 1)`.
  - **Output:** premultiplied `(f·a, a)`.
- **Result:** the same live icon sits correctly on the dark card face and on the butter hover face. The icon stays visible on hover.

**Reduced motion:** don't play. Seek to the loop start, draw the hero frame and each icon once, and redraw the icons on scroll.

**Deterministic hook (for recordings):** `seekPhase(p)` with p in media seconds.
- ph = p mod E.
- If this is not the first pass and ph < X: show A at E+ph and B at ph, with w = ph/X.
- Otherwise show A at ph.
- Expose `window.__loops = {hero, icons, draw()}`, and skip the live ticks when `window.__REC` is set.

---

## 7. Motion (all timings measured frame by frame from the reference video)

**Smooth scroll:**
- **Settings:** Lenis 1.1.13 with `lerp: 0.067`, `wheelMultiplier: 1`, `smoothWheel: true`. The reference's 752 px glide decays ×0.87 every 1/30 s.
- **Driving it:** Lenis 1.1.13 ignores `autoRaf`, so call `lenis.raf(now)` from your own single requestAnimationFrame loop.
- **Anchor links:** use `lenis.scrollTo(target, {offset: −10})`; #top goes to 0.

**Partners marquee:**
- **Motion:** moves left at a constant `90u` px per second (linear, never eased). The same rAF loop drives it with `translate3d`, clamping dt to 100 ms.
- **Wrap:** when the offset passes one set width (the sum of the 5 card widths plus their gaps), add that width back. It is not tied to scroll and never stops.

**Entrance guard:** JS adds `html.anim`. Then:
- **Panel titles:** `visibility: hidden` until their head gets `.in`.
- **Panel paragraphs and links:** opacity 0.
- **Services cards:** hidden until they get `.in`.
- **Without JS:** everything stays visible.

**Section-title slide** ("Our Partners", "How can Nightward help?"):
- **Path:** the h2 moves from `translateX(−491u)` to 0, clipped by the panel's left edge, in 530 ms. The whole block moves as one.
- **Curve:** the reference's measured right-edge steps per 1/30 s are [13,63,69,66,57,47,40,32,26,22,17,13,10,7,5,3,1]. Turn their running sums, normalised, into 18 linear WAAPI keyframes: a 2-frame ease-in, then a strong ease-out. Use `fill: backwards`.
- **Paragraph:** fades in 0→1 over 650 ms, linear, starting 330 ms after the title starts.
- **Link:** the same fade, 120 ms after the paragraph. Use `fill: both`.

**Triggers** (checked every animation frame; each runs once and never replays on scroll up):
- **Partners:** fires when the panel top is above 25% of the viewport height.
- **Services (desktop):** fires when the panel top is above 25% of the viewport height. Then, in this order:
  - **Card 1:** rises at 0 ms.
  - **Title:** slides at 270 ms.
  - **Card 2:** rises at 333 ms.
  - **Card 3:** rises at 667 ms.
- **Card rise:** each card (icon included) rises from `translateY(448u)` to 0 in 550 ms. The curve is the reference's measured per-frame steps [87,71,61,51,42,34,28,21,17,13,9,6,5,2,1] (exponential ease-out, ×0.82 per frame) as normalised linear WAAPI keyframes, with `fill: backwards`.

**Card hover:** the .57 s crossfade from §5. On touch devices (`hover: none`), tapping a card toggles `.on` and clears it on the other cards; a tap on its link while open follows the link. Enter or Space toggles it from the keyboard.

**Cursor:** keep the native arrow. No custom cursor. No load intro; the page opens on the settled hero.

---

## 8. Small screens (820 px and below; checked at 768×1024 and 390×844)

`--u = min(width/390, 1.5px)`. All absolute panel pieces become normal flow (`position: relative`, no left, right or top).

**Hero:**
- **Frame:** margin `6u 6u 0`, radius `24u`, padding `60u 8u 52u`, height auto.
- **Stage:** in flow, radius `24u`, padding `74u 18u 0`, a flex column. Tabs and fillets are hidden.
- **Logo:** left `18u`, top `17u`, 18u text, with a `28u` mark (`7u` radius, `1.3u` border).
- **Top-right:** right `14u`, top `13u`. Only "Let's Connect" shows, with height `34u`, 13.5u text and a `19u` arrow circle.
- **Nav pill:** left and right `24u`, top `76u`, height `40u`, 13.5u, links still spaced evenly.
- **Copy first, then the object:**
  - **h1:** 39u, line-height 45u. "for Busy Teams." stays on one line, with a `34u × 36u` layers icon and a gap of `10u`.
  - **Contact row:** margin-top `30u`, 16u, a `24u` arrow circle and a flexible short rule (max `160u`, margin-left `22u`).
  - **Full rule:** 100% width.
  - **Paragraph:** 16u, line-height 22u.
  - **Object:** a media box `330u` tall that bleeds `−18u` to both sides. The videos are `430u` square, centred with `translateX(−50%)`, top `−50u`, with no mask.
- **Crazy mode:** bottom `10u`, left `18u`, 14.5u label, `30u`-tall buttons.

**Panels:**
- **Box:** margin `8u 6u 0`, radius `24u`, padding `46u 20u 48u`, height auto.
- **Titles:** 44u, line-height 52u (services 40u, line-height 46u), allowed to wrap.
- **Hairlines:** 100% width.
- **Paragraphs:** 16u, line-height 22u, max `520u`.
- **Links:** 16u, with `26u` circles.
- **Marquee:** bleeds `−20u` to both sides. Cards are `170u × 112u` with `12u` radius, 23u wordmarks and `28u` marks, gap `14u`, same 90u px/s speed.
- **Cards:** 1 column, gap `16u`. From 560 to 820 px: 2 columns, and the last card spans both columns at half width, centred (the 2 + 1 layout).

**Small-screen triggers:**
- **Titles:** slide when their panel top is above 60% of the viewport.
- **Cards:** each card rises by itself when its top passes 92% of the viewport height. The rise distance is ×1.2 (`537.6u`).

---

## 9. Accessibility and performance

- **Semantics:** real `<header>`, `<section>`, `<nav aria-label="Main">`, h1/h2/h3. Decorative SVGs and all media are `aria-hidden`. The crazy-mode buttons are a `role="group"` with `aria-pressed`.
- **Reduced motion** (`prefers-reduced-motion: reduce`): no Lenis, no entrances (everything visible), no marquee movement, still video frames (§6), and instant card crossfades.
- **Video:** only one hero pair and one icon pair ever decode (four 1080p-class decoders in total). Icon canvases draw only when on screen.
- **Contrast:** body text on the stage is muted `#5d5b66` on `#e8e8e8`; panel text is soft `#b7b5c6` on `#100c20`.
