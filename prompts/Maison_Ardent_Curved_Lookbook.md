Build a one-page autumn lookbook for **Maison Ardent**, a tailoring house. The page is a 3D gallery driven by the scroll: hundreds of small lookbook "web pages" (cards) hang on a curved, ring-shaped wall in the dark. The camera first glides along the wall like through a tunnel, rises above a lit circular floor where one model stands, then comes down behind her as she walks toward the wall. A card comes off the wall, flies forward and becomes the look in front of you. The rest of the scroll steps through nine looks; each change wipes the card with bright vertical stripes. Black background, bone-and-camel photographs, white Bodoni headlines, small Jost labels.

Stack: plain HTML, CSS and vanilla JS (ES module) plus **three.js r160** for the wall. One `requestAnimationFrame` loop that renders only when something moved. Files: `index.html`, `css/style.css`, `js/main.js`. Import three as `import * as THREE from 'https://movento.dev/prompt-assets/maison-lookbook/js/vendor/three.module.min.js'` (or the same version from a CDN).

## 1. Hosted assets (use these URLs as they are)

All files live under `https://movento.dev/prompt-assets/maison-lookbook/`; every URL below is complete.

**Looks** — nine landscape photographs (2000 × 1131 WebP) of the same woman, long wavy dark-brown hair, against sunlit limewashed plaster in a Mediterranean courtyard. The subject is always in the right third; the left half is empty plaster, so a title can sit on it.

| File | Title | Category | Line (card subtitle and quote) | Card button |
|---|---|---|---|---|
| `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/look-01.webp` | Stone Coat | Outerwear | Timeless structure, modern life. | View Lookbook |
| `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/look-02.webp` | Wide Line | Tailoring | Cut for long strides. | View Lookbook |
| `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/look-03.webp` | Wool Study | Knitwear | Texture tells a quieter story. | Explore |
| `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/look-04.webp` | Soft Tailor | Suiting | Relaxed shapes, refined detail. | Learn More |
| `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/look-05.webp` | Fog Layer | Layering | Lightness in weight and tone. | View Lookbook |
| `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/look-06.webp` | Long Shadow | Evening | Black wool, late light. | View Lookbook |
| `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/look-07.webp` | Quiet Camel | Outerwear | Warmth without a raised voice. | View Lookbook |
| `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/look-08.webp` | Linen Hour | Linen | Made for the slow part of the day. | View Lookbook |
| `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/look-09.webp` | Last Look | Finale | Leave the door open. | View Lookbook |

What each picture shows (for alt text): 01 greige long overcoat, charcoal turtleneck, grey wide trousers, leaning on the wall · 02 open camel overcoat, taupe wide trousers, mid-stride, hard diagonal shadow · 03 chunky charcoal cardigan-coat beside a stone bench with a heap of grey yarn · 04 oatmeal linen-wool suit, leaning, hands in pockets · 05 dove-grey coat over a heather turtleneck by a stone pillar · 06 black coat, very low sun, long shadow · 07 belted camel wrap coat on whitewashed steps · 08 ecru linen shirt-jacket and trousers, seated on a ledge under an olive branch · 09 charcoal-brown coat in an arched doorway, looking back.

Each look also has three pieces, shown in the look sheet (piece — fabric):
01 Long overcoat — Greige double-faced wool · Turtleneck — Charcoal merino · Wide trouser — Grey wool flannel.
02 Open overcoat — Camel wool and cashmere · Fine knit — Charcoal merino · Wide trouser — Taupe wool twill.
03 Cardigan coat — Hand-knit charcoal wool · Knit dress — Ribbed merino · Trouser — Charcoal wool.
04 Unstructured blazer — Oatmeal linen and wool · Tee — Cream cotton jersey · Pleated trouser — Oatmeal linen and wool.
05 Long coat — Dove-grey brushed wool · Turtleneck — Heather-grey cashmere · Trouser — Soft grey flannel.
06 Overcoat — Black melton wool · Turtleneck — Black merino · Wide trouser — Black wool crepe.
07 Wrap coat — Camel wool, tie belt · Mock neck — Cream cashmere · Wide trouser — Camel wool flannel.
08 Shirt jacket — Ecru washed linen · Tank — White ribbed cotton · Wide trouser — Ecru linen.
09 Overcoat — Charcoal-brown wool, raised collar · Knit — Espresso merino · Trouser — Charcoal wool.

**Extra wall pictures** (same 2000 px WebP, same light): `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/rack.webp` (oak rail with five long coats), `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/terrace.webp` (whitewashed terrace, terracotta amphora, hazy valley, no person), `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/portrait.webp` (close portrait over the shoulder, charcoal collar up), `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/steps.webp` (seated on stone steps in charcoal), `https://movento.dev/prompt-assets/maison-lookbook/assets/looks/arcade.webp` (walking away down a sunlit arcade in an ivory coat).

**Thumbnails** for drawing the wall cards: the same 14 names at 800 px in `https://movento.dev/prompt-assets/maison-lookbook/assets/thumbs/<name>.webp` (about 30 KB each).

**Walk cycle** — `https://movento.dev/prompt-assets/maison-lookbook/assets/walker.webp`, 2160 × 3360, transparent background: 24 frames of the model seen from behind (long charcoal belted coat, dark wide trousers), in a 6 × 4 grid of 360 × 840 cells, read left to right then top to bottom. In every cell she is centred horizontally, the top of her head is at y = 16 and her heels at y = 806. Frame 0 is her standing still; frames 1–23 are one walk forward, away from the viewer.

**Fonts** (variable WOFF2, Latin): `https://movento.dev/prompt-assets/maison-lookbook/fonts/bodoni.woff2` (Bodoni Moda, roman, weights 400–900, optical size axis), `https://movento.dev/prompt-assets/maison-lookbook/fonts/bodoni-italic.woff2` (italic), `https://movento.dev/prompt-assets/maison-lookbook/fonts/jost.woff2` (Jost 100–900). Declare them with `@font-face` and `font-display: swap`.

The thumbnails are drawn into a canvas that becomes a WebGL texture, so load every image with `crossOrigin = 'anonymous'`. If the host does not send `Access-Control-Allow-Origin`, copy the files next to `index.html` and load them by relative path instead (`assets/…`, `fonts/…`).

## 2. Look and type

- Background `#070606`; text `#f2eee7`; muted text `rgba(242,238,231,.62)`; hairlines `rgba(242,238,231,.55)`; card paper `#e9e3d9`, card ink `#1c1915`.
- Display: Bodoni Moda 400, tight (`letter-spacing: -0.01em`), `font-variation-settings: 'opsz' 96` for big sizes. Quotes in Bodoni italic. Everything else Jost 400/500, 12.5–15 px.
- White text over the 3D sits on a soft dark radial patch (a `::before` radial gradient, about 60 % black at its centre) plus `text-shadow: 0 1px 14px rgba(0,0,0,.55)`, so it stays readable over bright cards.

## 3. Page structure

- **Top bar** (fixed, 32 px from the top, side padding `clamp(20px, 3.3vw, 48px)`): left "Maison Ardent" in Bodoni 21 px; right "Index", a 54 px hairline, "Sound on". During the looks the right side fades to 55 %.
- **Track**: a section `1500vh` tall with a `position: sticky; top: 0; height: 100svh` stage. Track progress `p` = scrolled distance / (track height − viewport height), 0–1. Smooth it: `prog += (p − prog) * (1 − e^(−5.5·dt))`.
- Stage layers, bottom to top: the WebGL canvas · the look card (DOM) · a 2D canvas for the walking model · a dark corner gradient that fades in with the looks (`radial-gradient(ellipse 52% 62% at 100% 100%, rgba(6,5,5,.78), rgba(6,5,5,.4) 55%, transparent 80%)` plus a weaker one at the right top, under the index) · all copy.
- After the track, a plain **footer** on black: "Maison Ardent" in Bodoni at `clamp(56px, 11vw, 190px)`, then three columns (Atelier: 14 rue des Tanneurs, 13002 Marseille · Appointments: atelier@maison-ardent.example, Tue – Sat, 11:00 – 19:00 · Season: Autumn tailoring, Nine looks, one wall), then "Back to the wall ↑" and "© 2026 Maison Ardent".
- A small centred "SCROLL" label with a dripping hairline at the bottom of the stage, hidden once `p > 0.008`.

## 4. The 3D wall

- Renderer: antialias, clear colour `#060505`, `outputColorSpace = SRGBColorSpace`, pixel ratio `min(devicePixelRatio, 1.75)` (2 on phones). Camera: perspective, `fov` 50 (70 when the viewport is taller than wide), near 0.05, far 120.
- **Ring**: radius `R = 12` at the floor. Six rows of cards, card 1.6 × 1.0 world units, 0.14 gap; row centres at `y = 0.72 + row × 1.14`. The wall flares outward as it rises: radius at height y is `R + 0.045·y²`. Each row holds `floor(2π·r / 1.74)` cards, odd rows shifted by half a card. Each card faces the ring's axis and is tipped up by `atan(0.09·y)` (the slope of the flare): build its matrix with `Object3D.lookAt(position + n)` where `n = (−cosθ·cos s, sin s, −sinθ·cos s)`.
- All cards are **one `InstancedMesh`** of a `PlaneGeometry(1.6, 1)` with a `ShaderMaterial` (`side: DoubleSide`) and two instanced attributes: `aCell` (the atlas cell's corner in UV, so each card shows a different design) and `aSeed` (0–1, for ±3 % brightness variety). The fragment shader: rounded corners by a rounded-box SDF (radius 0.045, anti-aliased with `fwidth`, `discard` outside), sample the atlas with a 3 px inset inside the cell, light it by how much it faces the camera (`0.78 + 0.22·facing`), fade toward black with view depth (`smoothstep(10, 34, depth)`, up to −82 %), darken the outer 3 cm like a printed board's edge, multiply by a `uDim` uniform, end with `#include <colorspace_fragment>`. Until the atlas is ready the cards show plain paper `(0.82, 0.79, 0.74)`; cross-fade to the printed atlas over 0.7 s.
- **Card atlas**: one canvas, 8 × 8 cells of 512 × 320 px (256 × 160 on phones), turned into a `CanvasTexture` (sRGB, mipmaps, anisotropy 8). Wait for the fonts, load the 14 thumbnails, then draw 64 different small "landing pages". Use six layouts in rotation: (a) full-bleed photo with "Maison Ardent" small top-left, a big Bodoni title on the plaster, a Jost line and an outlined "View Lookbook" button; (b) cream panel on the left with a tiny three-word nav (Shop, About, Journal), a two-line title and a "Shop Now" button, photo on the right 56 %; (c) photo on the left 58 %, title and "Discover" button on a cream right side; (d) an "edit": tiny nav, centred title, four tall photo crops in a row; (e) a large photo with a cream caption box holding the title; (f) a cream card with a tall photo crop and the title low on the left. Crop every photo around its subject (subject x for the 14 pictures: look-01 0.74, 02 0.72, 03 0.86, 04 0.74, 05 0.74, 06 0.86, 07 0.73, 08 0.66, 09 0.88, rack 0.78, terrace 0.62, portrait 0.8, steps 0.7, arcade 0.82). Titles come from: the nine look titles plus Modern Tailoring, Winter Essentials, New Arrivals, Seasonal Edit, City Layers, A Wider View, Fine Materials, Timeless Pieces, Effortless Style, Soft Textures, Earth Tones, Everyday Elegance, The Coat Edit, The Outerwear Edit, Autumn Light, Quiet Confidence, Soft Structure, Fall Mood, The Collection, Lookbook, City Essentials. When a card's title is a look title, use that look's own picture. Each wall card picks a cell at random (seeded).
- **Floor**: a `CircleGeometry(R + 0.3, 96)` lying flat at y = 0 with its own shader: a pool of light around the model (`0.035 + 0.6·pool^1.6`, where `pool = 1 − smoothstep(0, 0.95, distance/R)`), a little extra brightness right at her feet, her soft shadow as a dark ellipse offset 0.85 to her right and 0.35 behind her (−55 % at its centre), a soft rim fading to black at the edge, times `uDim`.

## 5. Camera path

Keyframes `[p, camera position, look-at target]`, joined with two centripetal `CatmullRomCurve3` (positions and targets); map `p` to the curve parameter per segment, with smoothstep easing inside each segment:

```
wide screens                                   tall screens (width < height)
0.000  (-10.6, 3.5, 5.6)  → (-6.9, 3.2, -7.4)   (-9.2, 4.4, 5.6)  → (-6.8, 3.6, -8.0)
0.120  (-8.0, 5.7, -2.2)  → (-1.8, 2.7, -11.2)  (-7.2, 4.0, -1.6) → (-2.4, 2.4, -11.0)
0.220  (-3.6, 5.6, 3.8)   → (0.4, 0.4, -4.4)    (-3.2, 6.4, 5.4)  → (0.2, 0.6, -3.4)
0.310  (0.25, 13.2, 6.2)  → (0.1, 0.0, -0.4)    (0.25, 15.5, 8.4) → (0.1, 0.0, -0.2)
0.375  (0.45, 4.2, 5.4)   → (0.0, 1.0, -3.2)    (0.45, 4.6, 6.2)  → (0.1, 1.0, -3.0)
0.440  (0.4, 1.95, 1.5)   → (-0.35, 1.45, -12)  (0.35, 1.9, 2.6)  → (0.1, 1.55, -12)
1.000  (0.32, 1.92, 1.25) → (-0.35, 1.43, -12)  (0.32, 1.86, 2.35)→ (0.1, 1.55, -12)
```

So: 0–0.12 the camera hugs the left wall and the ring recedes to the right like a tunnel; 0.12–0.22 it swings inward and the lit floor appears; 0.31 it is high above, looking down at the small model in her pool of light with the cards around the rim; 0.375–0.44 it comes down behind her at eye height, facing the wall. From 0.4 on, add a small pointer parallax (camera x ± 0.22, y ± 0.1, eased).

Once a look is out (p 0.385 → 0.445) the wall dims to 46 % (`uDim`) and the floor to 40 %.

## 6. The model

Not in the 3D scene: draw her on a 2D canvas above the card, so she stands in front of it.
- She stands at floor point `(x, 0, z)` with x = 0.42 (0.18 on phones); z goes from 0.2 to −1.75 (−1.0 on phones) as she walks, p 0.33 → 0.43, eased.
- Each frame, project her feet with the camera; her on-screen height is `1.72 m / distance × (viewportHeight / 2) / tan(fov / 2)`; scale the cell so that 790 px (head to heel) matches it and draw it with the heels (y = 806 in the cell) on the projected feet.
- Frame: 0 (standing) before and after the walk; during it, frame `1 + floor(t × 23)` (max 23), scrubbed by the scroll. Over the last 14 % of the walk cross-fade back to frame 0 so she settles into the standing pose.
- Slightly darker when seen from high up (`brightness(1 − 0.15·k)`, k from camera height).
- Keep the floor shader's model position in sync so her pool of light and shadow follow her.

## 7. Copy during the flight

Three blocks on the right (right edge `pad + 12px`, right-aligned), each fading in and out with an 18 px rise. `data-show="in-from, in-to, out-from, out-to"` in track progress:

1. `0.015, 0.045, 0.11, 0.14` at 62 vh from the top: small "—— 01 / 03" (dash before), then "Every card is a look." (Bodoni `clamp(30px, 2.75vw, 42px)`), then "The autumn tailoring season, / one curved gallery." (Jost 13.5 px, 78 % white).
2. `0.13, 0.16, 0.21, 0.24` at 14.5 vh from the top: "02 / 03 ——", "Each one is cut by hand.", "Lift a card off the wall / and the look comes with it."
3. `0.24, 0.27, 0.35, 0.385` at 62 vh: "03 / 03 ——", "Pull one off the wall.", "At the floor, a look lifts out / and comes forward to meet you."

On phones the blocks span the width, near the bottom (block 2 near the top).

## 8. The look card

A DOM `article`, absolutely placed at left 5.9 vw, top 12.2 vh, width 52 vw, `aspect-ratio: 1.42`, radius 7 px, a thin warm outline and glow (`0 0 0 1px rgba(255,236,214,.35), 0 0 22px rgba(255,220,180,.14), 0 40px 80px rgba(0,0,0,.55)`). Its face is a miniature landing page: the look picture `object-fit: cover; object-position: 72% 50%`; "Maison Ardent" in Bodoni top-left; "Work About Journal" tiny top-right; at left 8.3 %, top 27 %: the title in Bodoni (`clamp(30px, 4.6vw, 72px)`, dark ink), the line in Jost, and an outlined uppercase button (the table's "Card button") that opens the look sheet. On phones: left 5 vw, width 90 vw, ratio 1.3.

- **Coming off the wall** (p 0.395 → 0.445, eased in-out cubic): start from the screen projection of the wall point (−3.4, 1.9, −11.2) at the size a wall card has there, then fly to its place. `transform: translate(dx, dy) perspective(1500px) rotateY(22° → 7°) rotateX(pointer) scale(s)`, opacity 0 → 1 over the first quarter. On phones no rotation.
- **Which look**: `i = floor((p − 0.45) / ((1 − 0.45) / 9))`, clamped 0–8. When it changes:
  - **Stripe swap on the card**: add the new face over the old and reveal it through 6–8 vertical bands. Each band has a random centre and a random delay (0–35 % of 820 ms); it grows from zero width to cover its share, eased in-out cubic. Build the reveal as one `clip-path: polygon(...)` made of rectangles joined along the bottom edge. Ride a bright bar (`rgba(255,252,246,.7)`, `box-shadow: 0 0 14px rgba(255,250,240,.8)`, `mix-blend-mode: screen`) on each band edge, 2 → 10 → 2 px wide and fading by `sin(π·t)`. At the end remove the old face.
  - **Text on the right** (bottom 7.4 vh, right `pad + 12px`, right-aligned, width `min(520px, 42vw)`): "01 / 09" with a 72 px hairline after it; the title in Bodoni `clamp(44px, 5.1vw, 78px)` inside a box one line tall with `overflow: hidden` — the old title slides up 62 % and fades (620 ms), the new one comes up from 70 % below (720 ms, 120 ms delay; reversed when scrolling back); then "Category · Look 01" (Jost 16–19 px), the quote in Bodoni italic with curly quotes, then "Step inside →" (500 weight, 1 px underline 7 px below) and "Open in a new tab ↗" (opens the look picture).
- **Index** list on the right under the top bar (top 11.4 vh), visible during the looks: the nine titles, each preceded by a hairline tick (13 px, right-aligned list) that grows leftward to 42 px and brightens for the current look; clicking one scrolls to the middle of that look's range. The top-bar "Index" scrolls to the looks (on phones it opens the list as a small dark panel instead).

## 9. Step inside

"Step inside" or the card's button opens a full-screen sheet: the look picture on the left (1.45 fr, `object-position: 78% 50%`, settling from scale 1.06 to 1 over 1.4 s), and on the right "Category · Look 01", the title in Bodoni `clamp(44px, 4.6vw, 76px)`, the quote, the three pieces as rows (piece left, fabric right in muted text, hairlines between), then "Book a fitting →" (mailto) and "Back to the wall". Fade 450 ms; Escape closes; lock page scroll while open. On phones the picture is on top (46 vh).

## 10. Sound

"Sound on" starts a quiet generated room tone with the Web Audio API (no file): four soft oscillators at 110, 164.8, 220.4 and 329.6 Hz (sine/triangle, slightly detuned, each with a slow gain LFO), plus looping band-passed noise at 600 Hz, through a 900 Hz low-pass, master gain eased to 0.22. The label becomes "Sound off"; clicking again fades it to silence.

## 11. Details

- Render only when the smoothed progress or the pointer moved (or after a load), to keep the GPU cool.
- `prefers-reduced-motion`: no progress smoothing, no stripe swap or title slide.
- Keyboard: real buttons and links; the index buttons carry `aria-current`.
- Sizes and spacing should read like the example at 1440 × 900 and still work at 390 × 844.
