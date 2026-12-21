Build the ticketing site of **Arène Solstice**, an invented indoor arena in Marseille, for one fight night: **SOLSTICE FIGHT NIGHT 07**, Saturday 5 September 2027, 20:00. The whole site is one full-screen interactive 3D scene, in French. The visitor sees the octagonal arena at night from above; hovering a seat block shows its label; clicking a block flies the camera down in front of it, where the free seats glow green; clicking a seat flies to that seat and cuts to a photograph of the view from it; "Réserver" slides up an electronic ticket with a QR code. Nothing is sold: the ticket is a demo and says so ("Billet de démonstration").

Plain HTML, CSS and JavaScript ES modules, no build step. Files: `index.html`, `css/style.css`, `js/arena.js` (builds the scene), `js/main.js` (states, camera, UI). **Three.js r184** is vendored locally (no CDN): `js/vendor/three.module.min.js` + `three.core.min.js`, and from `examples/jsm`: `postprocessing/EffectComposer.js, RenderPass.js, UnrealBloomPass.js, OutputPass.js, ShaderPass.js, MaskPass.js, Pass.js` and `shaders/CopyShader.js, LuminosityHighPassShader.js, OutputShader.js`, unmodified, with an import map `{"three": "./js/vendor/three.module.min.js"}` in `index.html`. Every asset is local and loaded by relative path; the page requests nothing from another host.

## 1. Assets (hosted, use these URLs as they are)

**Seat views** (2560 × 1440 WebP, a packed fight arena at night, crowd lit red on the left and blue on the right, the octagonal cage lit white in the middle under a round truss of spotlights, a thin blue LED ribbon around the bowl, no logos, no text):

- Ringside, first rows, the cage big and close: `https://movento.dev/prompt-assets/solstice-arena/assets/views/ringside.webp`
- Middle of the lower ring, the cage mid-size: `https://movento.dev/prompt-assets/solstice-arena/assets/views/mid.webp` (1920 × 1080; it is the first frame of the loop below)
- High in the upper ring, looking down a stairway over the whole bowl: `https://movento.dev/prompt-assets/solstice-arena/assets/views/high.webp`

**Ambience loop for the middle view:** a 4.46 s silent 1920 × 1080 H.264 clip (spotlights sweep, haze drifts, crowd sways; it loops seamlessly and its first frame is exactly `mid.webp`). It sits in the same folder as the views, `https://movento.dev/prompt-assets/solstice-arena/assets/views/`, under the file name `mid-loop` with the extension `.mp4`. Play it muted, looped, `playsinline`, `preload="none"`, only once the middle view is shown.

**No-WebGL picture:** `https://movento.dev/prompt-assets/solstice-arena/assets/overview.jpg` (1920 × 1080, a render of the arena overview, used only when WebGL is missing).

**Fonts** (self-host as latin woff2): **Inter Tight** variable 100–900 for everything, **JetBrains Mono** 400–600 for the ticket number.

## 2. Look

- Page background `#020306`, text `#f4f5fa`, muted text `rgba(232,236,250,0.62)`, hairlines `rgba(232,236,250,0.22)`. Accents: red `#ff2d55`, blue `#3d6bff`, green `#3dff8a` (free seats, focus rings, the "Mes billets" counter).
- Labels are uppercase Inter Tight with wide tracking (0.12–0.18em, 9–11px); names and numbers are Inter Tight 800 with tight tracking (−0.03 to −0.045em).
- Side padding `--pad: clamp(18px, 2.6vw, 40px)` (16px on phones). Body does not scroll (`overflow: hidden`), the canvas fills the window.
- **Keep the bottom-right corner (200 × 46 px) free on every screen**: a "Built with movento.dev" badge goes there later. Nothing fixed may sit in it.

## 3. The arena (`js/arena.js`, built once)

Units are metres; Y is up; the cage is at the origin. Every ring is an octagon made with `THREE.LatheGeometry(points, 8, −π/8, 2π)`: 8 segments make flat sides, and side `k` (0–7) faces the direction `n_k = (sin(kπ/4), 0, cos(kπ/4))` with tangent `t_k = (cos(kπ/4), 0, −sin(kπ/4))`. Profile points are given as an apothem `d` (distance to the flat side) and converted to the lathe radius `d / cos(π/8)`.

**Colour by angle.** `redness(x, z) = smoothstep(−0.32, 0.32, sin(atan2(x, z)))`; colour = blue `(0.1, 0.2, 1.0)` mixed towards red `(1.0, 0.07, 0.22)` by redness (linear values). So the half with x > 0 is red, x < 0 is blue, and the two sides that face ±z turn magenta in the middle. Geometry gets per-vertex colours = this hue × a shade; everything uses `MeshBasicMaterial` (no lights), so the look comes from colours, HDR values above 1 and bloom.

**Bowl profile** (one lathe, `vertexColors`, double-sided; corner points are duplicated so treads and risers keep their own shade: risers 0.16, treads 0.075, walls 0.11):

- Front wall at d = 14 from y = 0 to 0.7.
- Lower ring: 14 rows, tread depth 0.9, first tread at y = 0.9, rise 0.38 per row.
- Walkway at the top of the lower ring (shade 0.05) to d = 28.6, then a balcony wall (shade 0.2) up to y = 8.6.
- Upper ring: 16 rows from d = 28.6, depth 0.85, first tread y = 8.6, rise 0.55.
- Back wall up to y = 19.2 (1.8 above the last tread), a rim 1.1 wide mixed 40% with white, then the outer facade down to the ground (shade 0.04 → 0.012, 12% white).

**LED ribbons** (thin vertical lathe bands, HDR): at the front of the lower ring (y 0.35–0.65, hue × 2.0), along the balcony (y 8.1–8.38, × 1.9, 15% white), on the back rim (× 1.3, 20% white), and a facade band outside (75% white, × 0.9).

**Stair lines:** 32 thin boxes (0.06 × 0.22 section) laid on the slope from the first to the last row of each ring, at the middle of every side and along every corner, coloured hue mixed 35% with white × 0.6 (corners × 0.95). They draw the radial lines of the overview.

**Seat blocks: 32**, two per side and per ring. `B01`–`B16` are the lower ring ("Anneau bas"), `B17`–`B32` the upper ring ("Anneau haut"); number = ring × 16 + k × 2 + h + 1, `h = 0` on the +t half of side k and `h = 1` on the −t half. Even sides face the cage ("Face à la cage"), odd ones are diagonal ("En biais"). Compass names by k: sud, sud-est, est, nord-est, nord, nord-ouest, ouest, sud-ouest; gates by k: S, S, E, E, N, N, O, O.

- Rows: in each row the seats keep 0.7 from the middle of the side and 1.0 from the corner, at a 0.55 pitch, centred in the space left (`uMax = tan(π/8) × d_front − 1.0`). That gives 8 to 17 seats per row below and 18 to 28 above: 173 seats per lower block, 381 per upper block, 8,864 in all. Seat 1 is the leftmost as seen from the cage.
- Each block is one `InstancedMesh` of a chair (seat box 0.44 × 0.07 × 0.36 at y 0.34; back box 0.44 × 0.46 × 0.06 tilted −0.16 rad behind it), rotated by `kπ/4` so it faces the cage. The chair has vertex colours as shading (0.38 at the seat to 1 at the top of the back, its rear half as dark) and the instance colour gives the state.
- **Prices** (by ring, row and orientation): lower rows 1–4 category 1, 390 € face / 320 € biais; lower rows 5–14 category 2, 190 € / 145 €; upper rows 1–8 category 3, 110 € / 95 €; upper rows 9–16 category 4, 80 € / 65 €.
- **Availability** is seeded and stable: a mulberry32 generator seeded with an FNV hash of `"solstice-07-" + id`; a seat is free if `r() < rate − (cat 1 ? 0.12 : 0) − centrality × 0.08`, with rate 0.42 below and 0.55 above and centrality 1 in the middle of the row, 0 at its ends.
- Each block also gets an invisible hit surface: a quad on the slope from its first to its last row (white, additive, opacity 0), used for raycasting and, at opacity 0.11, as the hover highlight. Keep the block's seat centroid, the centre of the quad, and a label anchor above the back of the block.

**Cage:** a black octagonal platform (apothem 4.9, 1 m high), a white canvas (colour 0.95, slightly HDR), a fence of translucent grey (opacity 0.28), a bright top rail (2.2) and a blue-white lower rail, 8 black posts at the corners, two small glowing capsules for the fighters (one reddish, one bluish).

**Light rig** at y = 21, turning slowly (0.06 rad/s): a dark octagonal truss (apothem 6.8–7.3), 40 white HDR bulbs (4.0) under it, a dark centre cluster with a white disc, 4 arms, and 8 additive light cones (open cylinders, radius 0.25 → 2.2, 20 long, gradient from opaque at the rig to 8% at the bottom) aimed down at the cage. Their shared opacity is `level × (0.12 + 0.03 sin(1.3t))`, where `level` eases to 1 in the overview and to 0.05 in the other views.

**Outside:** a 104 × 104 square plinth whose top is a green lawn texture (radial gradient `#36d24a` → `#1d8a2a` → `#0b2f10`, tinted `#5d6e5f`) with a pale edge line; a dark octagonal concourse ring (d 43.4–49.5) with a warm line at its edge; 4 dark light towers (14 high) on the diagonals with glowing caps; 72 warm path lights on a 62 m circle and 48 on a 75 m circle; a car park on the west (x ≈ −88 to −116) shown as pairs of red tail lights and white headlights; 46 dark tree spheres; a near-black ground. `Fog(#020306, 260, 700)`.

## 4. Rendering

- `WebGLRenderer({ antialias: true })`, pixel ratio `min(dpr, 1.6)` (2 under 760px), `NeutralToneMapping`, exposure 1.05.
- `EffectComposer`: RenderPass → `UnrealBloomPass(strength 0.62, radius 0.45, threshold 0.86)` → OutputPass.
- Camera: `PerspectiveCamera(38°, near 0.5, far 900)`, 50° when the window is narrower than 0.8 aspect.
- While the photo covers the screen (seat view and ticket, after the flight), skip `composer.render()`.

## 5. States and camera

Four states: `overview → block → seat → ticket`. The `body` carries `data-state`. Clicks are ignored while the camera flies.

**Flights** use an eased (cubic in-out) quadratic Bézier from the current camera position to the new one, with the control point at the midpoint raised by `arc`, while the look-at target is eased linearly. Durations: overview → block 1.9 s (arc 14); block → overview 1.7 s (arc 22); block → seat 1.35 s (straight); seat → block 1.1 s (straight). With `prefers-reduced-motion` or no WebGL every flight is a cut, covered by a black flash that fades in 0.45 s.

**Overview pose.** Target `(0, 1, 3)`; camera at distance `D = 150 × max(1, 1.55/aspect)^0.85`, elevation 44°, azimuth 0 (from the south). On portrait screens (aspect < 0.8): exponent 0.34, elevation 56°, target `(0, 4, 6)`. A slow drift fades in over 4 s after arriving: azimuth `0.14 sin(0.045t)`, elevation `+0.02 sin(0.07t)`. The pointer adds a little parallax (±2.2 m sideways, ±1.1 up, smoothed with `1 − e^(−3dt)`); in the block view ±0.35. No drift or parallax with reduced motion.

**Block pose.** Target = the block's seat centroid + (0, 0.6 lower / 0.9 upper, 0); camera = centroid − n × dist + (0, 5 / 7, 0), dist 25 below, 31 above (× `(1.3/aspect)^0.55` for aspects between 0.8 and 1.3).

**Seat pose.** Camera at the seat + 1.15 m up (and 5 cm towards the cage), looking at `(0, 2.6, 0)`.

**Seat colours** (instance colours, linear, HDR allowed):

- Overview, idle: hue × (0.85–1.15 random per seat, seeded) × 0.36 for free seats, × 0.26 for taken ones.
- Overview, hovered block: hue mixed 50% with white × 1.1 (taken × 0.7), plus its hit quad at opacity 0.11.
- Selected block (block, seat and ticket states): free seats green `(0.12, 1.05, 0.38)` (with a slight per-seat variation), taken seats hue × 0.16, the hovered or chosen seat `(1.9, 1.85, 2.0)`, booked seats gold `(2.0, 1.35, 0.35)`. Other blocks are dimmed × 0.7.

**Picking.** Raycast the 32 hit quads in the overview. In the block view raycast that block's InstancedMesh; if the ray misses a free seat, take the nearest free seat on screen within 14px on hover, 16px on click, 30px on touch.

## 6. Interface (French copy)

**Header** (fixed, padding `pad − 4px`, never covers the bottom corner):

- Left: "ARÈNE SOLSTICE" (800, 14px), a 1 × 14px hairline, "BILLETTERIE" (500, 10.5px, 0.16em, muted). It links to `./`.
- Right, right-aligned: "SOLSTICE FIGHT NIGHT 07" (800, 13px) over "SAMEDI 5 SEPTEMBRE 2027 · 20:00 · NUIT DES COMBATS" (500, 10.5px, 0.12em, muted). Under them, once a ticket exists, a ghost pill "MES BILLETS" with a green round counter; it reopens the last ticket.

**Bottom-left panel** (left `pad`, bottom `pad − 6px`): a back link (11px, 600, 0.14em, muted, "←" then the label; the arrow gap grows on hover), then a row on a dark gradient glass (radius 12px, blur 6px): a big id (800, `clamp(40px, 4.4vw, 58px)`, −0.045em) and two lines (13.5px 700 uppercase / 10.5px 500 uppercase muted). Under it a ghost pill "⤢ PLEIN ÉCRAN" (Fullscreen API; "Quitter le plein écran" when active; hidden if unsupported).

| State | Back link | Id | Line | Meta |
|---|---|---|---|---|
| overview, nothing hovered | — | "07" drawn as an outline (transparent fill, 1.2px white stroke) | Choisis ton bloc | 32 blocs · 2 anneaux · dès 65 € |
| overview, block hovered | — | B07 | Anneau bas · En biais | 173 places · 67 places libres · dès 145 € |
| block | Tous les blocs | B07 | Anneau bas · En biais | Côté nord-est · 67 places libres · dès 145 € |
| seat / ticket | Bloc B07 | B07 | Rang 8 · Place 8 | Côté nord-est · En biais · Catégorie 2 |

"dès" is the lowest price among the block's free seats; "places libres" counts free, unbooked seats. In the block state a green pill "PLACE CONSEILLÉE →" sits under the row: it picks the free seat closest to row 8 (6 above) and to the middle of its row and goes to it (it is also the keyboard and small-screen shortcut). In the ticket state the panel fades to 35%.

**Hint pill** (centred at the bottom; under 1100px it moves to `top: 92px`): a pulsing 7px dot (white; green in the block view) and "SURVOLE UN BLOC, CLIQUE POUR Y DESCENDRE" / on touch screens "TOUCHE UN BLOC POUR Y DESCENDRE"; block view "CHOISIS UNE PLACE LIBRE" / "TOUCHE UNE PLACE LIBRE"; seat view "VUE DEPUIS TA PLACE". Hidden on the ticket.

**Block label (overview hover):** a 1px stem 46px tall (fading towards the bottom) ending in a glowing 7px dot, pinned every frame to the block's projected label anchor; above it, centred: the id (800, 30px), "ANNEAU BAS · EN BIAIS" (700, 10.5px) and "173 PLACES · DÈS 145 €" (9.5px, 75% white), with a dark text shadow. The cursor becomes a pointer.

**Seat tooltip (block view):** pinned above the hovered seat: a dark box (radius 8px, 1px border, small arrow) with "RANG 10 · PLACE 9" (9.5px muted) over the price (800, 17px). A taken seat shows "Déjà prise" in muted 12px; your own booked seat "Ton billet".

**Seat view.** After the flight the photo layer fades in over 0.8s above the canvas, `object-fit: cover`, and slowly pushes in (`scale` 1 → 1.09 over 28 s). Which photo: upper ring → `high`; lower rows 1–5 → `ringside`; lower rows 6–14 → `mid` (then the loop starts and fades in over 1.2 s once it plays). The photos have red on the left: mirror them (`scaleX(−1)`) when, from that seat, the far-left part of the bowl is bluer than the far-right part. A shade darkens the top 18% and the bottom 42% so the header and panel read. The photo of the chosen block's likely seat is preloaded when its block opens.

**Call to action:** a white pill 46px tall at `right: pad; bottom: 96px` (above the badge corner): "RÉSERVER · 190 € →" (700, 12.5px), green on hover, a soft green glow; it reads "VOIR MON BILLET · 190 € →" for a seat already booked.

**Ticket** (a layer above everything; the photo behind turns `brightness(0.42)`): a card `min(800px, 100%)` wide, white to `#eef0f5`, radius 16px, deep shadow, sliding up from 70px below with a slight scale (0.6s, `cubic-bezier(0.2, 0.8, 0.2, 1)`).

- Main part (padding 26px 32px): a top row "ARÈNE SOLSTICE · BILLET ÉLECTRONIQUE · NUIT DES COMBATS" spread across (9.5px, grey `#8a8d9a`); the title "SOLSTICE FIGHT NIGHT 07" (800, `clamp(28px, 3.4vw, 40px)`); five fields DATE "Sam. 5 sept. 2027", HEURE "20:00", BLOC, RANG, PLACE (labels 9px grey, values 16px 600); a hairline, then "ACCÈS" "Anneau bas · Côté nord-est · En biais · Catégorie 2" and the price (800, 30px) on the right.
- Stub (210px, dashed left edge with two round notches): a fake QR code drawn on a canvas (25 × 25 modules: three finder squares, the timing row and column, the rest seeded from the ticket number; it encodes nothing), the number "N° AS-B07-08-08" in JetBrains Mono, "PORTE E · ADMIS 1", and "BILLET DE DÉMONSTRATION" in pale grey.
- Under the card: two text buttons with an underline, "CLIQUE POUR REVENIR À TA PLACE" (back to the seat view) and "CHANGER DE PLACE" (back to the block). Clicking outside the card or pressing Escape also closes it.
- Booking marks the seat as yours (gold in the block), shows "MES BILLETS 1" in the header and a toast "Billet ajouté à « Mes billets » · démonstration, rien n’est vendu" (dark pill, 150px from the bottom, 2.8s).

**Keyboard:** Escape goes back one level. A visually hidden block list ("Tous les blocs", 32 buttons "B07 · Anneau bas · En biais · côté nord-est · dès 145 €") appears as a panel on the right when it receives focus; focusing an item highlights the block, choosing it flies there and moves focus to the back link. Focus rings: 2px green outline, 3px offset.

**Loader:** a black screen with "ARÈNE SOLSTICE" and a shimmering 120px line, fading out (0.7s) after the first frame once fonts are ready.

## 7. Small screens (≤ 760px)

- Header: brand 11.5px, sub 9px; event name 10.5px over the date line at 8.5px, wrapped to 150px.
- The canvas works by tap: tap a block to fly into it, tap a seat (30px snapping) to go to its view.
- The hint sits at `top: 84px` (hidden in the seat view).
- The panel spans the width (`left/right: 16px`) at `bottom: 62px`, id 40px, no fullscreen button. In the seat view the CTA spans the width at `bottom: 62px` and the panel moves up to `bottom: 120px`.
- The ticket layer scrolls from 124px down: the card is one column (title 26px; fields in three columns with DATE spanning two; the middle header item hidden) and the stub becomes a dashed-top row with the QR (96px) on the left and the texts on the right.
- The no-WebGL list spans the width between 96px and 150px from the bottom.

## 8. Without WebGL, reduced motion

- **No WebGL** (renderer creation fails, or `?nogl` in the URL for testing): `body.no-gl`, the stage shows `overview.jpg` (cover), no canvas, no hint, and the block list is always visible on the right (360px, from 96px to 96px). Choosing a block goes straight to the seat view of its recommended seat; the back link returns to the list. Reservation and ticket work the same.
- **`prefers-reduced-motion`:** every camera move is a cut with the black flash, no drift, no parallax, no rig rotation or beam flicker, no push-in, no loop video, transitions near-instant, no pulsing dot.

## 9. Test hook

Expose `window.solstice` with getters `state`, `busy`, `ready`, `gl`, `block`, `seat`, `viewShown`, `tickets`, and helpers `blocks()`, `blockScreen(id)` (screen position of a block's hit quad centre), `seatScreen(row, num)`, `freeSeat(id?)`, `pickBlock(id)`, `pickSeat(row, num)`, `book()`, `back()`.

## 10. Checks

- **Overview (1440 × 900):** the octagonal bowl seen from the south at about 45°, blue half on the left and red half on the right meeting in magenta, glowing ribbons and stair lines, the lit cage under the turning rig and its light cones, the green lawns and rings of path lights outside. It drifts slowly.
- **Hover** B07: the block turns pale, the label "B07 / ANNEAU BAS · EN BIAIS / 173 PLACES · DÈS 145 €" stands on its stem above it and the panel repeats it.
- **Click:** the camera arcs down in front of B07: a wall of seat rows with the free seats green; a tooltip "RANG 8 · PLACE 8 / 145 €" follows the pointer.
- **Click a seat:** the camera dives to it, the arena photo fades in and slowly pushes in (the middle view comes alive); the panel reads "B07 · RANG 8 · PLACE 8" and the white "RÉSERVER · 145 € →" pill stands above the bottom-right corner.
- **Réserver:** the ticket slides up with its QR code and "BILLET DE DÉMONSTRATION"; "MES BILLETS 1" appears; "Revenir à ta place" closes it.
- **Phone 390 × 844:** the whole bowl fits the width, tap a block, tap a seat, a full-width ticket.
- **`?nogl`:** the picture and the list; choosing a block shows its view and the ticket works.
- No console error, no request to another host, nothing in the bottom-right 200 × 46 corner.
