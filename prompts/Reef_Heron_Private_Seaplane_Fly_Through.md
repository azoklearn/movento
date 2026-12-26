# Reef Heron: fly through a private seaplane (exact recreation brief)

Build a full landing page for a fictional private seaplane company called **Reef Heron**, based at Malé in the Maldives. The page is one long scroll and nearly everything in it is **live 3D in a single WebGL canvas**: no video anywhere. Scrolling flies the camera in through the windscreen, down the whole cabin, out of a bedroom window and down to a jetty; then a dotted globe with ten routes; then the seaplane on paper, seen from above, with its roof lifting off; then the seaplane at the jetty, which the visitor can turn and step aboard; then a sideways photo gallery and a sign-off.

The feel is bright, clean and expensive: deep tropical blue, white, one crimson, warm teak and cream inside, pale grey paper for the technical part, near-black for the globe.

Recreate it exactly as described: every element, text, colour, size, position, font, asset, motion value and the maths behind it.

---

## 1. Tech and structure

- Plain HTML, CSS and ES modules. **three.js r170** by import map: `three` → `https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js`, `three/addons/` → `https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/` (GLTFLoader, MeshoptDecoder). No other library.
- `<title>`: "Reef Heron | Private seaplane flights from Malé". Description: "Fly through the Reef Heron 24, a private seaplane with a lounge, a dining table and a stateroom." `theme-color` `#1560C0`. Viewport `width=device-width,initial-scale=1,viewport-fit=cover`.
- Favicon: inline SVG 32 × 32, `#C8102E` square with radius 7, a white plane seen from above on it.
- Document order: an empty track that gives the page its scroll length · one fixed full-window canvas · fixed header · `main` with four sections (`#flight`, `#routes`, `#aircraft`, `#gallery`) · custom scrollbar · destinations menu · booking `<dialog>` · loader.
- **All four sections are `position:fixed`, 100lvh high.** The script moves them. Section `i` starts at `top[i]`, stays pinned for `len[i]` px, then leaves upward: offset = `top[i] − y` while that is above 0, otherwise `min(0, top[i] + len[i] − y)`. `top[i+1] = top[i] + len[i] + H`. Sections off screen are `visibility:hidden`.
- The canvas draws each visible section into its own part of the window with viewport and scissor, at the same offset as the section's HTML, so 3D and text always move as one.
- Section lengths: flight `18500 × .62 = 11470`; routes `700 + 430 × 10 + 200 = 5200`; aircraft `8300`; gallery `420 + strip overflow × 1.15 (upright: 1.35) + 1300`. At 1440 × 900 the page scrolls 33,776 px.

### Design unit

`--u` is one design pixel. Wide screens: `min(width/1440, height/890)`. Upright screens (width ÷ height below .95): `min(width/390, height/740)` and the body class `tall`, which has its own layout. Wide screens under 520 px high get `low`. All sizes below are in design pixels unless marked px. Text never goes under 11 px, buttons never under 36 px high.

## 2. Fonts and colours

- **Host Grotesk** (300–800) for all text: `https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300..800&display=swap`
- **Archivo**, variable in width, for the logo and wordmark: `https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,200..900&display=swap`
- **JetBrains Mono** (400–700) for small labels: `https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400..700&display=swap`
- Body: Host Grotesk 400, 18 (min 11 px), line height 1.3, tracking −.02em, antialiased.
- Small label: JetBrains Mono 500, 12.5 (min 11 px), tracking .14em, uppercase, line height 1.
- Wordmark: Archivo 800, width 125 %, line height .72, tracking −.025em, word spacing −.02em, one line.

| Name | Value | Use |
| --- | --- | --- |
| Crimson | `#C8102E` (hover `#E0203F`) | buttons, label numbers, red card, route arc `#F01F3C` |
| Ink | `#16181D` | text on light |
| Paper | `#E8E9ED` | aircraft and gallery background |
| Night | `#0A0C10` | globe background |
| Sky | `#1560C0` | loader, page background |
| Quiet grey | `#555A64` | small labels on paper |
| Ticket | `#ECEDF0` | boarding ticket |

## 3. Exact text

- Logo and wordmark: **REEF HERON**
- Header: label "Discover" with links "Seaplane", "Routes", "Rooms", "Gallery" · label "Home dock", "Malé, MLE" · label "Front desk, 24/7", "+960 555 0142" · button "Book" with an arrow button. Phone: a "Menu" button.
- Hero copy: "Leave from the harbour." / "Land beside the island."
- Flight captions, two lines each: "Two pilots up front. / One blue horizon." · "Lunch is on the table / before the reef ends." · "Sleep above the reef, / wake up beside it." · "Every seat aboard / is a window seat." · "No runway below. / Just the lagoon." · "Out of the cabin door, / straight onto the jetty."
- Routes: "Next hop" · ticket "MLE–CMB", "MALÉ → COLOMBO", "Distance 763 km", "Duration 1h 52m", button "Reserve this hop" · figures "2,900 km / Range", "410 km/h / Travel speed", "Any calm bay / Landing" · giant faint word behind the globe: "Offshore"
- Aircraft: giant words "Open" and "water" · label "Twin-engine seaplane", "RH 24" · "Colombo is under two hours from Malé. She needs no runway at either end, only a sheltered bay and a jetty." · Range 2,900 km · Cruise 410 km/h · Endurance 7h 05m · Guests 8, plus 2 crew · Length 24.0 m · Wingspan 26.5 m · "A short walk from / the door to the bed." · labels "01 Private bath", "02 Stateroom", "03 Lounge", "04 Dining", "05 Entry" · ruler "13.1 m" · "A beach house with wings." · pill "Open door. Step in." · pill "Back to the jetty"
- Gallery: "Hours over the lagoon" · captions "Iced tea, somewhere over Ari", "Lunch for four", "The stateroom", "Low over the lagoon", "The lounge, looking aft", "Two chairs, one book", "Stone and brass", "Jetty, first light" · white card "Islands in reach", "1,190", "Coral islands, one country. Most have no airstrip." · red card "Pick an island. We bring the jetty lights.", button "Book a day" · phone pill "Drag to see more"
- Footer: "Discover" with the four links · "Find us": "Jetty 4, Malé lagoon", "+960 555 0142", "Every day, 24 hours" · "Next flight": "Book a seaplane" with arrow
- Booking dialog: "Book a flight", "To", "Date", "Guests", "Request this flight", then "Thank you. Malé to Phuket, 2 guests. This is a demo, so nothing was sent."

### Destinations, in this order

| Name | Code | Latitude, longitude | Distance | Flight time |
| --- | --- | --- | --- | --- |
| Colombo | CMB | 6.93, 79.85 | 763 km | 1h 52m |
| Kochi | COK | 9.95, 76.25 | 709 km | 1h 44m |
| Mumbai | BOM | 18.95, 72.82 | 1,643 km | 4h 00m |
| Muscat | MCT | 23.6, 58.55 | 2,691 km | 6h 34m |
| Goa | GOI | 15.45, 73.8 | 1,247 km | 3h 02m |
| Phuket | HKT | 7.95, 98.35 | 2,779 km | 6h 47m |
| Port Blair | IXZ | 11.65, 92.73 | 2,269 km | 5h 32m |
| Trincomalee | TRR | 8.55, 81.2 | 980 km | 2h 23m |
| Mahé | SEZ | -4.65, 55.48 | 2,235 km | 5h 27m |
| Baa Atoll | DRV | 5.15, 73.02 | 117 km | 17m |

Home is Malé, MLE, 4.18, 73.51. Flight time = distance ÷ 410 km/h.

## 4. Assets

Pictures (use these links directly):

- **Sky**, 2688 × 1152, blue with small white clouds at the bottom: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261226_103610_6e6550d9-6edd-4bc5-b777-caafab40c792.png&w=2688&q=85`
- **Islands**, transparent sheet with four palm-island strips stacked: `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261226_103614_ccd7e771-e879-4e58-9440-c6afaa27712f.png&w=1600&q=85`
- **Gallery sheet 1**, 2 × 2 photos (iced tea and armchair, laid lunch table, stateroom, island through an oval window): `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261226_121629_e1747d58-2ad7-4aae-ac17-539dae2d28af.png&w=2048&q=85`
- **Gallery sheet 2**, 2 × 2 photos (lounge, stone and brass bathroom, two chairs, jetty at first light): `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261226_121626_2bc719bc-d5b4-43ca-8b8c-1857d8f1f375.png&w=2048&q=85`
- **Planks and rope**, material sheet for the jetty: `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261226_103608_32ddab0e-b4d9-4ca6-97f0-6addf1bf2aaf.png`
- **Woods**, 2 × 2 sheet: teak, walnut, woven cane, pale oak: `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261226_103608_69973b93-f5c3-4dca-ad93-871aa7884a2f.png`
- **Fabrics**, 2 × 2 sheet: cream leather, linen, sand carpet, crimson throw: `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261226_103609_c3c59cf1-16f3-4072-8070-3676c92d7203.png`
- **Instrument panel**: `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261226_103611_3ddd5dcc-6030-4f3c-826d-7a446cee65fc.png`

Furniture models (GLB with textures; reduce to 14,000–22,000 triangles):

- **Cream swivel armchair**: `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261226_103734_b2e20933-2e3d-4778-990e-969711db88c9.glb`
- **Sofa** (recolour its cushions to crimson): `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261226_103734_601c89eb-36d1-4c01-91e8-0716dffae9a5.glb`
- **Bed** with crimson throw: `https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261226_103734_f853fb6f-3741-496a-97b9-1c2391c447b4.glb`

The aircraft, cabin shell and small props are modelled to the measurements below. **Bake the cabin light once** (soft sky from the windows, warm area lights along the ceiling, all bounces) into two 4096 × 4096 textures, one for x under 10.55 and one for the rest, and ship the cabin as two GLB files that show those textures unlit. Compress geometry with meshopt and textures as WebP. Total weight about 7 MB.

## 5. The seaplane (metres)

Axes: **+x from nose to tail, +y up, starboard is −z, y = 0 is the cabin floor.** Length 24, wingspan 26.5.

**Hull.** One smooth loft of cross-sections along x. Interpolate each row with a monotone cubic:

| Value | Pairs of x : value |
| --- | --- |
| Top height | 0: .19, .3: .52, .67: .76, 1.34: 1.08, 2: 1.32, 2.7: 1.72, 3.36: 2.22, 4: 2.40, 4.8: 2.45, 8: 2.46, 15: 2.44, 17.5: 2.38, 19.5: 2.24, 22: 1.86, 24: 1.18 |
| Keel height | 0: .19, .3: −.16, .67: −.45, 1.34: −.9, 2: −1.25, 2.7: −1.5, 3.36: −1.65, 4.2: −1.72, 7: −1.68, 10.39: −1.56, **step** 10.40: −1.34, 13: −1.14, 16: −.86, 19: −.52, 22: .12, 24: .86 |
| Half width | 0: .02, .3: .34, .67: .60, 1.34: .98, 2: 1.26, 2.7: 1.48, 3.4: 1.63, 4.4: 1.73, 5.5–15: 1.77, 17: 1.72, 19: 1.52, 21: 1.1, 23: .5, 24: .12 |

Upper half of each section is a superellipse (exponent 2.35), lower half goes straight down to a chine and then in a V to the keel: a flying-boat hull with a step under the wing.

- **Windows:** ovals (superellipse 2.7) .76 wide, .92 high, centre at height 1.06, brushed metal rims. Starboard at x 7.55, 8.75, 9.95, 11.15, 12.35, 13.55, 14.75, 15.95, 18.35; port the same plus 6.35.
- **Windscreen:** two front panes and two raked outer panes, plus two side panes each side (x 3.98–5.25, height 1.42–2.0). Glass `#1a2a36`, 42 % opaque, very shiny.
- **Door:** starboard, x 6.08–7.0, from the floor to 1.66, corner radius .14. It is a cut-out piece of hull hinged at its lower edge with four oak steps inside; open = rotated 2.05 rad outward and down.
- **Roof piece:** everything above height 1.70 between x 5.92 and 19.0 is its own part, so it can lift off. Cream caps close the cut edge.
- **Wing:** high-mounted, leading edge at x 9.1 at the root (chord 3.9, height 1.74) to x 10.5 at 12.2 m out (chord 2.45, height 2.09). **Crimson winglet** curving up to height 3.75 at 13.25 m.
- **Engines:** above the wing on short pylons, 3.15 m out, height 2.42, x 8.0–10.2. Crimson cowl .985 m in radius, dark intake with 18 blades, steel spinner and exhaust cone, five-blade dark propeller 1.47 m in radius at x 7.82.
- **Tail:** swept white fin from x 19 up to height 6.35; tailplane 9.3 m across on top of it, with a crimson bullet fairing at the joint.
- **Paint:** white `#f1f2f4`, clear-coated (roughness .34, clear coat 1 at .06). A **crimson cheat line** .17 m wide runs nose to tail along height −.22 rising to 0 by x 3.3, then to .50 at the tail. Faint panel lines every 1.2 m with tiny rivets that fade with distance, drawn in the shader from object position, so they stay sharp.
- Spinning propellers are soft transparent discs of radius 1.5 with a pale rim and slowly turning streaks. When stopped, the real blades show.

**Cabin, nose to tail.** Ceiling cream with two thin warm light lines per side; walls cream above, teak below .64, walnut rail between; each window has a cream reveal and a champagne ring.

| Room | x | What is in it |
| --- | --- | --- |
| Cockpit | 2.6–5.85 | two cream seats at x 4.42, instrument panel at 3.02, glare shield, centre pedestal with four levers, overhead panel, two control yokes, ribbed rubber floor |
| Entry | 5.85–8.05 | two armchairs facing each other on the port side, round teak table with lamp, teak cabinet with stone top and red flowers on starboard, oak floor |
| Dining | 8.05–10.55 | oval teak table 1.55 × .86 at x 9.32 on the port side, four chairs with curved cane backs, white runner, flowers, two plates; long teak and cane sideboard on starboard with lamp and a bowl of oranges |
| Lounge | 10.55–14.15 | sofa 2.75 m wide on starboard, oval coffee table with flowers and books, two armchairs on port with a lamp table between, sand carpet |
| Stateroom | 14.15–17.6 | bed 2.18 m long, headboard against the rear wall with a cane panel, night table and lamp, low cane-front cabinet along port with flowers |
| Bath | 17.6–19 | teak vanity with stone top, white basin, brass tap, square mirror, stone floor |

Partitions are teak with **arched openings** (1.25 wide, 2.02 high) trimmed in walnut, lined up so the bed can be seen from the cockpit.

Cabin material: the baked picture times 1, plus a small live gloss on wood, stone and metal: Fresnel `.04 + .96(1 − n·v)^5` times a warm highlight where the reflection points up or to the side.

## 6. World

- **Sky:** sphere of radius 900. Horizontal position in the picture = `angle/π × 2 + .33` (mirrored repeat), vertical = `(elevation/.80)^.86`. Below the horizon it blends to `rgb(.52,.72,.9)`.
- **Sun:** direction (−.52, .62, −.58), colour `#fff1dc`, strength 2.6, soft shadows from a 2048 map. Reflections come from a prefiltered map of the same sky, a grey-blue sea disc and a bright sun ball. For the paper scenes use a second, pale grey version.
- **Sea:** a disc of radius 880 with a shader: four layers of drifting noise give the wave normals (weaker with distance), Fresnel reflection of the sky, a tight sun glitter, deep blue `rgb(.004,.075,.20)` to `rgb(.012,.19,.36)`, turquoise shallows `rgb(.02,.33,.42)` to `rgb(.10,.55,.58)` around the jetty, foam along the hull, a wake behind it during landing, and haze at the horizon.
- **Islands:** seven wide planes 250–380 m across, 330–620 m away, facing the aircraft, tinted 24 % towards `rgb(.42,.62,.80)`.
- **Jetty:** plank deck 20 × 2.6 m beside the starboard door at height −.80, a long walkway 54 m out from it at x 16, wooden posts every 3.2 m and sagging rope between them.
- Tone mapping: Khronos neutral. Antialiasing on. Pixel ratio at most 1.5, lowered in steps of .2 (never under .85) when frames run late.

## 7. Scroll engine

- One clock. The page scrolls natively, the wheel is taken over to add up exactly (`target = target + delta`), and a critically damped spring follows it: `acceleration = 13² × (target − y) − 2 × 13 × velocity`, three steps per frame. **Every layer reads the same smoothed `y`.** When scrolling stops, the scene settles and only the water, propellers, stars and the pulse on the route dots keep moving.
- Every camera value is **one smooth curve** through its keys (monotone cubic, tangents from the harmonic mean of the slopes), so nothing stops or jumps at a key.
- `ss(a, b, v)` below means smoothstep of v from a to b.
- Links to a far section fade through night in .28 s and jump, instead of flying the whole film. Near targets glide for .7–1.6 s with a quintic ease.
- Before the loader leaves, draw every state of the page once so nothing is built during a scroll.

## 8. Header

Fixed, 98 high, five columns 268 / 436 / 230 / 272 / 234, divided by 1 px lines (`rgba(255,255,255,.28)` on dark, `rgba(22,24,29,.16)` on light) and one line below. Logo Archivo 700, 27, width 118 %, tracking −.045em. Links 20 with an underline that grows from the left in .35 s, also on the current section. Background: blurred 12 px, `rgba(9,44,98,.30)` over the flight, `rgba(10,12,16,.74)` over the globe, `rgba(232,233,237,.9)` with ink text over paper. Buttons: crimson, 48 high, radius 9, 2 px between button and arrow (60 wide).

Upright: 62 high, logo 21, "Menu" and "Book"; the menu drops down white with links at 28.

## 9. Section 1: the flight

- **Hero:** wordmark 144, centred, top 172, white. Copy at left 52, bottom 58, size 40, line height 1.1, tracking −.045em. The seaplane flies straight at the visitor, wings filling 74 % of the width, above a calm sea with islands on the horizon.
- **Camera path.** `s` = pinned scroll ÷ .62. Yaw 0 looks towards the tail; 90 looks to starboard; 270 looks at the aircraft from its starboard side.

| s | x | y | z | yaw° | pitch° | field of view° |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | -26 | -2.2 | 0 | 0 | 7 | 30 |
| 450 | -25.4 | -2.05 | -0.02 | 0 | 7 | 30 |
| 1100 | -17 | -0.9 | -0.12 | 0 | 6.6 | 33 |
| 1750 | -8.6 | 0.7 | -0.3 | 0 | 4.2 | 40 |
| 2300 | -3 | 1.72 | -0.41 | 0 | 0 | 50 |
| 2750 | 0.5 | 1.95 | -0.42 | 0 | -4.5 | 58 |
| 3200 | 2.75 | 1.75 | -0.28 | 0 | -8.8 | 64 |
| 4000 | 3.35 | 1.7 | -0.12 | 0 | -8.2 | 64 |
| 4800 | 5.6 | 1.6 | -0.02 | 0 | -5.4 | 63 |
| 5500 | 7.9 | 1.55 | -0.16 | 1 | -6.2 | 62 |
| 6200 | 10.3 | 1.55 | -0.14 | 0 | -6 | 62 |
| 6900 | 13.2 | 1.55 | 0.02 | 0 | -6 | 62 |
| 7450 | 14.35 | 1.56 | 0.16 | 4 | -8 | 62 |
| 8050 | 14.85 | 1.55 | 0.26 | 14 | -8.4 | 62 |
| 8700 | 15.45 | 1.44 | 0.12 | 56 | -7 | 61 |
| 9200 | 15.86 | 1.22 | -0.62 | 84 | -3.6 | 60 |
| 9550 | 15.95 | 1.1 | -1.55 | 92 | -1 | 60 |
| 9900 | 16 | 1.1 | -2.55 | 112 | 0 | 60 |
| 10850 | 16.35 | 1.2 | -4.6 | 178 | 0.5 | 59 |
| 11850 | 16.9 | 1.45 | -7.8 | 240 | -1 | 54 |
| 12700 | 16 | 2 | -17 | 264 | -1.4 | 40 |
| 13400 | 13.4 | 2.4 | -42 | 269 | -0.8 | 24.5 |
| 14100 | 11.6 | 2.6 | -72 | 270.4 | -0.5 | 16.2 |
| 14600 | 11.5 | 2.6 | -74 | 270.5 | -0.5 | 16 |
| 16100 | 10.4 | 2.9 | -68 | 271 | -1.2 | 15.8 |
| 17200 | 8.7 | 3.4 | -58.5 | 271.6 | -2.45 | 15.5 |
| 18500 | 8.5 | 3.4 | -58 | 271.7 | -2.5 | 15.5 |

  So: rest in front of the nose → through the left windscreen pane → cockpit, almost still → entry, dining, lounge → stateroom → a turn to the oval window → out through the glass → look back at the window → pull away until the whole side shows → landing → the door opens at the jetty.
- Wordmark and copy fade over s 700–1250; the wordmark also rises 60.
- **Landing** (scroll values s): sea level rises from −22 to −1.1 between 14600 and 16150; the nose lifts to 3.1° at 15550 and settles at 16350; wake 15850–17100; the jetty slides in from 95 m ahead between 15800 and 17400; propellers stop 16800–17500; the door opens 17350–18050. The drifting waves slow to a stop.
- **Captions** at left 52, bottom 58, size 52, line height 1.06, white with a soft dark glow. Shown for s 3050–4250, 4950–6350, 6800–8650, 12250–14350, 14950–15950 and from 17450 until the section has left. Letters fade in left to right, 11 ms apart, .22 s each, and out together in .16 s. A light dark-blue gradient sits behind them at the bottom and top only while one shows.

## 10. Section 2: routes

- Night background with 900 small stars that shift slightly as the globe turns.
- **Globe:** about 17,000 land dots on a near-black ball with a bright rim and a soft glow above the horizon. Only its upper part shows: its top edge sits at 50 % of the height (upright 36 %) and it is 73–100 % of the window wide. It rises from below as the section arrives. "Offshore", Host Grotesk 300, spans the full width low behind the dots at 8.5 % white.
- **Arcs:** thin white great-circle arcs (26 %) from Malé to all ten places stay visible. The current one is crimson, thicker, and draws itself in .75 s with an ease-out; a white dot marks Malé and a red dot the destination, both with a pulse. For each route the globe turns, tilts and zooms on a critically damped spring (7.5) so the middle of the arc sits centred at 74 % of the height. Baa Atoll is only 117 km away, so its zoom may be three times larger: a finale.
- **Every 430 px of scroll is the next route.** Board, ticket, arc and globe change together.
- **Split-flap board:** centred row, top 135: "Next hop" (mono, 20), a 50 wide line, a small plane, then 11 dark flaps 52 × 68, radius 4, gap 4, letters 45 semibold, with a line through the middle. On a change each flap runs through random letters, 75 ms each, 2 to 7 of them, later flaps longer, each flipping down from −62°.
- **Ticket:** left 55, top 250, 397 × 390, radius 18, with round notches of radius 7 on both sides at 115 and 299 from the top. Route code 65 light, barcode of uneven stripes 37 × 228 at the right, two hairlines, details at 21, crimson button 58 high. It slides up 260 while fading in.
- **Figures:** right 56, top 236, 246 wide: number 45, mono label 17, hairline between. Their characters scramble and settle left to right as the section arrives.
- **A second seaplane** in side view rides on the dark edge of this section as it scrolls in, crossing from left to right, then climbs away.

## 11. Section 3: the aircraft

Paper background. The camera orbits a target; elevation 90 = straight above, azimuth 0 = starboard side.

| scroll | target x | y | z | distance | elevation° | azimuth° | roll° | field of view° |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 12 | 0 | 0.8 | 59 | 90 | 0 | 0 | 34 |
| 2300 | 12 | 0 | 0.8 | 59 | 90 | 0 | 0 | 34 |
| 3150 | 12.45 | 0.4 | 0.95 | 17.6 | 90 | 0 | 0 | 38 |
| 3700 | 12.45 | 0.4 | 0.95 | 17.6 | 90 | 0 | 0 | 38 |
| 4500 | 12.2 | 0.2 | 2 | 26 | 50 | 0 | -15 | 34 |
| 5700 | 12.2 | 0.2 | 2 | 25.7 | 49.4 | 0 | -15 | 34 |
| 6300 | 12.2 | 0.3 | 1.7 | 26.5 | 47 | 0 | -14 | 34 |
| 7300 | 11.2 | 1.1 | 0 | 58 | 2.5 | 1.7 | 0 | 15.5 |
| 7301 | 11.2 | 1.1 | 0 | 58 | 2.5 | 1.7 | 0 | 15.5 |

Upright screens use these keys, with the nose pointing up:

| scroll | target x | y | z | distance | elevation° | azimuth° | roll° | field of view° |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 13 | 0 | 0 | 103 | 90 | 0 | -90 | 34 |
| 2300 | 13 | 0 | 0 | 103 | 90 | 0 | -90 | 34 |
| 3150 | 10.6 | 0.4 | 1.5 | 33 | 90 | 0 | -90 | 38 |
| 3700 | 10.6 | 0.4 | 1.5 | 33 | 90 | 0 | -90 | 38 |
| 4500 | 11.6 | 0.2 | 2.1 | 36 | 60 | 0 | -80 | 34 |
| 5700 | 11.6 | 0.2 | 2.1 | 35.6 | 59.5 | 0 | -80 | 34 |
| 6300 | 11.8 | 0.3 | 1.4 | 40 | 55 | 0 | -70 | 34 |
| 7300 | 11.4 | 1.1 | 0 | 58 | 2.5 | 1.7 | 0 | 15.5 |
| 7301 | 11.4 | 1.1 | 0 | 58 | 2.5 | 1.7 | 0 | 15.5 |

1. The aircraft slides in from the left, seen from above. "Open" (236, tracking −.065em) rises in at the top right, "water" enters from the left at the bottom left. Both drop out over scroll 1050–1500.
2. 1350–2550: "RH 24" (140) top left under its label, the paragraph top right (330 wide, line above), six figures along the bottom (26) under a line. They arrive one after another from 46 below.
3. 2350–2720: wings fade away. 2500–3150: the roof lifts 2.2 m and fades while the camera closes in on the open cabin. Heading (56) fades in top left; the five labels stand above the rooms with a tick below, and a ruler with "13.1 m" runs under the plan.
4. 3700–4500: the plan tilts into a three-quarter cutaway, and the far wing and engine return. Labels rise one after another on thin vertical lines ending in small white dots on the rooms. "A beach house with wings." (74) bottom left.
5. 5650–6350: labels go, roof closes, near wing returns.
6. 6300–7300: the camera swings to the side view while sky, sea, islands and jetty fade in over the paper (6450–7150). 7000–7550: the door opens. The pill "Open door. Step in." appears.

**At the jetty:** dragging turns the aircraft up to 32° each way and tilts up to 16°, following with a soft lag. Clicking the door, or the pill, **steps aboard in 2.9 s**: across the jetty, through the doorway, then a turn towards the tail, ending at head height in the entry with the field of view at 64°. Inside, dragging looks around 75° each way and 18° up and down. "Back to the jetty", Escape or scrolling returns the same way.

## 12. Section 4: gallery and sign-off

- Heading 66 at left 52, top 140; letters fade in left to right.
- **Photo strip** from left 33, top 224, gap 22, pictures 410 high, captions 18 below. Widths: 690, 460, 480, 600, white card 300, 640, 520, 440, 500, red card 360. Vertical scrolling moves it sideways; dragging moves it too and carries on a little after release. Pictures grow 3.5 % on hover in .9 s. White card number 84; red card text 50.
- The wordmark (162, ink) rises from the bottom edge as the section arrives and stays.
- After the last card the strip moves up and left and fades, the seaplane glides in from the left in side view and levels out, and three footer columns appear at top 520.

## 13. Small parts

- **Loader:** sky blue, wordmark 74, a 220 wide 2 px line that fills with real progress. It fades in .6 s; then the header drops in, the two wordmark words rise 35 % and the copy follows (1.1 s, `cubic-bezier(.16,.8,.24,1)`, .08 and .18 s delays). Once only.
- **Scrollbar:** native one hidden; a slim grey thumb (4 px, 7 px on hover) at the right edge that can be dragged and clicked.
- **Destinations menu:** white, 230 px wide, radius 12, name left and distance right, opens beside the arrow that was clicked, works with arrow keys and Escape. Choosing a place moves the page to that route. Clicking a dot on the globe does the same.
- **Booking dialog:** native `<dialog>`, 420 px, radius 18, with the current route and tomorrow's date filled in.

## 14. Upright screens (phones and tablets held upright)

- Hero: wordmark on two lines, 73, left 17, top 96; copy 29 at the bottom left; the aircraft starts further away so both wings show.
- Routes: board wraps to two rows; the three figures sit in one row under it; the ticket becomes a wide card (218 high) at the bottom without notches.
- Aircraft: seen with the nose up; labels stand at the left edge with short lines to the rooms; figures in two rows of three; giant words 122.
- Gallery: pictures 424 high and narrower, a "Drag to see more" pill that fades after the first drag, wordmark 43, footer in two columns.
- Touch: vertical swipes scroll, sideways swipes move the gallery, drags turn the aircraft. All bottom positions respect the browser bar.

## 15. Reduced motion and access

- With `prefers-reduced-motion`: no spring, no drifting water, no scramble, no flips; everything jumps to its scrolled state; links jump directly.
- Real links, buttons, headings and lists; captions and split letters carry their full text as `aria-label`; visible focus outlines; keyboard focus brings its section into view; Page keys, arrows, Home and End scroll normally.
- No sideways page scroll and no overlapping text from 320 × 568 to 2560 × 1440.
