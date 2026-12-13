# Sky Tear — CRM landing page with a cursor-torn paper sky

Build a SaaS landing page for a fictional sales CRM called **Halden** as one HTML file with plain CSS and vanilla JavaScript plus one small hand-written WebGL shader (no libraries). The signature effect: the hero's cloudy sky behaves like a sheet of printed paper. On load it tears open in the middle to reveal an old-master oil painting behind it — an eye looking out, with a painted hand draped over the torn edge — and wherever the visitor moves the cursor the paper rips open in ragged holes that slowly heal. A second band lower down uses the same tear to rip the daytime sky away to a starry night. Recreate every value, string and asset below exactly.

## 1. Fonts and tokens

- Sans: **Inter Tight** (400, 500, 600); fallbacks "Helvetica Neue", Arial, sans-serif.
- Serif: **Newsreader** variable (optical size 6–72, weight 300–500), used at weight 340; fallbacks "Iowan Old Style", Georgia, serif.
- Blue `#2b8bf2` (hover `#1f78dc`); ink `#14161c`; muted `#7b7f8a`; hairline `#e6e7ea`; paper white; page backdrop `#bdbdbd`.
- Easing for all UI motion: cubic-bezier(.2, .8, .2, 1). Body text 16 px / 1.5, letter-spacing −0.01em. No rounded corners on buttons, tabs or images (only the chart card and avatars are rounded).
- The whole page is a white sheet, max width 1480 px, centred on the grey backdrop with 24 px of white padding on all sides (6 px below 860 px wide), so the hero image has a white frame.

## 2. Assets (all seven must be used)

- Sky, 16:9 photo of vivid blue sky packed with white cumulus clouds — full texture: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=2400&q=88` · small placeholder used as the hero's CSS background while WebGL loads: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=640&q=70`
- Painting, 16:9 baroque oil close-up of a weathered old man's face with one hazel eye at the centre: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093759_e422d95f-ccf0-42a4-ad64-da55c989689a.png&w=2400&q=88`
- Hand, square cut-out with transparent background, an aged painted hand seen from the back, wrist entering top-right, four fingers hanging down: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094238_0cb8b41c-6868-49d6-b48c-0012d95b2932.png&w=900&q=90`
- Statues collage, 5:4, sandstone classical statues against the same cloudy sky, small moon, torn paper sliver on the right: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094339_21b17037-cb1b-43e1-9e92-030a5e55fb67.png&w=1400&q=88`
- Starry night sky, 16:9: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094037_b5fcf34f-3245-4e3e-9e1d-9d2a2d441bf9.png&w=2400&q=88`
- Avatar sheet, a 2×2 grid of four headshots: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094139_ba6408ec-3977-49ad-bba9-e0e20f5f557a.png&w=200&q=85`

All textures load with anonymous cross-origin.

## 3. Hero

- Height: clamp(440px, 48.1vw, 100svh − 48px) (100svh − 12px below 860 px wide). A full-size canvas fills it (crosshair cursor); UI sits on top.
- **Nav** (16 px from the top, 14 px from the sides): left, a white box min(344px, 56vw) × 52 px containing a small quarter-arc logo glyph and the word **"Halden"** (22 px, weight 500, −0.03em) and, flush right inside it, a 46 px blue square menu button with two thin white lines that spread apart on hover. Right: a white **"Sign In"** text link and a blue **"Contact Sales"** button (52 px tall, 32 px side padding, 16 px weight 500).
- Bottom centre: a tiny uppercase hint "Move to tear the sky" (11 px, letter-spacing .14em, white) that fades out on first pointer move.

### 3.1 The torn-paper shader

One full-screen fragment shader composites three textures: the sky (the "paper"), the painting underneath, and the hand on top. Work in aspect-corrected coordinates with the origin at the centre and the height spanning 1 unit.

- **Hole field**: a signed field that is positive where the paper is torn away. It is the smooth union (soft maximum, blend 0.045) of:
  - the *base hole*: centred slightly below the middle (0, −0.03), radius 0.235 × an opening factor, stretched horizontally by about 1.25 so it is a little wider than tall, with low-frequency fractal noise (±0.08) making its outline irregular;
  - up to 18 *cursor tears*: circles around recent pointer positions, radius about 0.085–0.115, each growing in over the first 7 % of its life and shrinking away with a smoothstep over 2.8 s; the live cursor position always carries a 0.075 circle while the pointer is over the canvas; a click drops a big 0.17 tear that lasts 4.2 s. A new tear is added each time the pointer has travelled 0.055 units.
  - Then three octaves of edge noise are added to the whole field (total range, peak to peak, 0.05 at frequency 13, 0.022 at 42 and 0.01 at 120, that is ±0.025, ±0.011 and ±0.005) so every edge is ragged like ripped paper.
- **Paper edge**: just outside the hole runs a white torn-paper core whose width varies with noise between 0.007 and 0.023; it is off-white (about #fbfaf6) with fine fibre noise and darkens slightly right at the hole. Outside the core the printed sky is darkened up to 13 % in a soft 0.05-wide band (the lifted lip) with a thin highlight just before the core.
- **Inside the hole**: the painting, darkened to 42 % at the rim and reaching full brightness 0.075 units in, so the paper visibly casts a shadow into the opening.
- **Sky**: cover-fitted, zoomed 6 %, drifting sideways very slowly (±1.2 % on a 2-minute sine), warped by a slow noise flow of 0.6 %, and shifted up to 0.6 % with the pointer. The painting is cover-fitted, zoomed 10 % and shifted up to 1.6 % the opposite way, giving parallax depth.
- **Hand**: drawn last, a square 0.5 units wide centred 0.045 right of and 0.165 below the hole centre, so the knuckles sit inside the hole and the fingertips hang over the bottom torn edge onto the sky. Its wrist corner (top-right) fades out over the inner half of the image so it melts into the painting. Inside the hole the hand is shaded to 62 %; outside it is fully lit and casts a soft offset shadow (42 %) onto the paper. It appears as the hole passes half open and drops 0.05 units into place.
- A touch of animated film grain (±0.9 %) over everything.
- **Opening**: once all textures are loaded, wait 0.35 s, then open the base hole over 1.5 s with a quartic ease-out and a slight overshoot.
- Render at device pixel ratio up to 1.5, only while the canvas is on screen. With reduced-motion the hole is simply open and nothing animates. Without WebGL the hero shows the plain sky photo.

## 4. Intro and logo strip

- Centred row with hairlines fading out to both sides: four overlapping 22 px circular avatars (the four quadrants of the avatar sheet, white ring, popping in one after another), a thin divider, and **"Used by 1,000+ sales teams"** (17 px, grey).
- Headline, serif, clamp(40px, 4.7vw, 68px), line-height 0.92, letter-spacing −0.045em, two lines: **"All-in-One CRM"** / **"for Sales Teams"**. Each line slides up from behind a mask over 1 s, the second 90 ms later.
- Logo strip: full-bleed row between two hairlines, cells 224.5 × 67 px separated by vertical hairlines, scrolling left endlessly (26 s per set, three copies). Seven invented grey wordmarks, each in its own style with a small glyph where noted: "Orbita" (ring-and-dot glyph, light), "Quillhub" (compass disc, semibold), "Bascule" (circle with a rising line), "tessera" (serif, lowercase), "MONOROW" (caps), "INTERLOCK" (small wide-tracked caps with a barcode square), "clove" (chain-link glyph). Hovering a cell turns it ink on a very light grey.

## 5. Features

Two columns (text left, image right at 43.5 % width), generous vertical padding (clamp(70px, 7.2vw, 150px) top).

- **Tab bar**: a solid blue bar up to 580 px wide and 52 px tall with 6 px padding and four equal tabs — "Outreach", "Automation", "Analytics", "Integrations" — white 14 px labels. A white slab slides under the active tab (0.55 s) and its label turns ink. A thin white progress line under the active tab fills over 4.2 s, then the next tab activates automatically; hovering the bar pauses it, and clicking any tab stops the auto-advance.
- **Heading** (serif, clamp(34px, 3.75vw, 54px), line-height 1.02, max 8.7em) and **paragraph** (17.5 px grey, max 27.5em). On tab change they blur 6 px, drop 14 px and fade, swap text, and return.
- **Four feature items** in a 2 × 2 grid pinned to the bottom of the column: a small blue line icon, a 16.5 px medium label and the grey line "Small description in here".
- Content per tab (heading · paragraph · four labels · chart tag · bar heights Mon–Sun in % · highlighted day · dashed-line height):
  1. "Enhanced your team productivity" · "Halden is an advanced analytics tools provide insights into team performance, engagement, and satisfaction." · Insights, Engagement, Performance, Satisfaction · "Interactions" · 14, 56, 74, 100, 74, 56, 56 · Wed · 60 %
  2. "Automate the busywork away" · "Sequences, reminders and hand-offs run on their own, so reps spend the day talking to customers." · Sequences, Reminders, Routing, Hand-offs · "Tasks saved" · 40, 48, 62, 70, 96, 30, 22 · Fri · 38 %
  3. "See the whole pipeline clearly" · "Live dashboards show where every deal stands and which ones need attention before the week is out." · Forecasts, Dashboards, Win rates, Cohorts · "Pipeline" · 30, 44, 58, 88, 72, 90, 64 · Thu · 50 %
  4. "Plug into the tools you use" · "Calendar, inbox, calls and billing connect in a click and stay in sync without a single spreadsheet." · Calendar, Inbox, Telephony, Billing · "Syncs" · 52, 92, 66, 60, 78, 36, 44 · Tue · 30 %
- **Image card**: the statues collage, min-height clamp(340px, 37.5vw, 540px), slightly oversized so it can shift up to 10 px against the pointer. Over its top-right corner floats a **glass chart card** (54 % wide, max 340 px): a frosted translucent frame (34 % white, 14 px blur, 10 px radius, soft shadow) around a white panel with seven rounded bars (light grey; the highlighted day blue with a white dot and dash), a dashed white guide line with a blue pill tag at its left end, and weekday labels beneath. Bars animate to new heights over 0.9 s with a 45 ms stagger. The card moves up to 14 px with the pointer and tilts a few degrees in 3D.
- Everything in this section fades and rises 26 px into place when scrolled into view, staggered by 60–80 ms.

## 6. Night band

- A band clamp(300px, 28.8vw, 460px) tall, inset to the page padding, running the same shader with the sky on top and the starry sky underneath, no base hole and no hand. Instead the paper is torn away along a ragged, slightly slanted vertical line at about 60 % across (noise amplitude ±0.17), so the left is daytime clouds and the right is stars, with the same white torn edge. The split sweeps in from the right on load, overshoots well to the left, then settles at 60 %. Cursor tears work here too and last 3.6 s.
- Over it in white: serif headline **"Turn Data Into"** / **"Decisions"** (clamp(36px, 4.4vw, 64px), line-height 0.98) top-left with the same line reveal; bottom-left the sentence "Every call, email and deal in one place, so the next move is always obvious."; bottom-right a white **"Contact Sales"** button that turns blue on hover.
- Footer row: "© 2026 Halden Labs" left, "Privacy · Terms · Status" right, 13.5 px grey.

## 7. Responsive

- Below 860 px: hide "Sign In", shrink nav controls to 46 px, stack the features with the image first, narrow logo cells to 170 px. Below 480 px: single-column feature list, wider chart card (66 %).
- The shader always works in aspect-corrected units, so the hole, hand and tears keep their proportions at any size; touch drags tear the paper the same way.
