# Perfume Pour — rose-gold liquid pours over a crystal block and the block becomes the perfume bottle (exact recreation prompt)

Build a one-screen product hero for an invented perfume house called **Noème**. One HTML file, vanilla JavaScript, one WebGL canvas, no framework and no libraries. No real brands.

The idea: On a pale blush-pink studio background, a thin stream of rose-gold liquid pours down from the top of the page onto a faceted crystal block at the left. The liquid runs down the facets, and the block transforms in one continuous motion into a faceted crystal perfume bottle with a heavy crystal cap and a rose-gold collar, then holds on the bottle. The text sits on the right. Three dashes at the bottom switch the fragrance, which re-tints the whole scene live (blush, champagne gold, lilac) and swaps the title and text.

## Asset (use this exact URL)

1. **Pour video** (16:9, 1920 × 1080, 5.04 s, 24 fps, H.264, no sound; served with CORS headers, so load it with `crossorigin="anonymous"` to draw it into WebGL. First frame: a faceted crystal block at about 30% across with a rose-gold stream splashing on top. Last frame: the finished perfume bottle in the same place with a last drop above the cap. Background: flat pale blush pink with a glossy floor reflection.)
   https://movento.dev/prompt-assets/noeme-perfume-pour.mp4

Fonts (Google Fonts): **Cormorant Garamond** 500 (logo and the big title), **Poppins** 400/500/600 (everything else).

## Video layer

- The video element itself is hidden; each new video frame is drawn into a full-viewport WebGL canvas. Nothing is transparent: the clip is drawn at 100% opacity.
- **Placement**: the point 30.5% across the video (where the object is) is placed at 29.0% of the viewport width. Scale = 1 × min(viewport width / video width, 1.12 × viewport height / video height), vertically centred.
- **Edge extension**: wherever the canvas is not covered by the video the nearest edge pixel of the video is repeated, so the background and the pouring stream simply continue to the edge of the window. Below the video the extended floor blends into the page background colour over the next 22% of the video height.
- **Page background colour** is sampled from the video itself (a point at 93% across, 30% down) and used for the page behind the canvas.
- **Playback**: muted, inline, plays once automatically when it can play through, then stays on its last frame. It does not loop and never plays backwards.

## Variants (live recolour)

Each pixel is converted to YIQ, its colour is rotated by a hue angle, converted back, raised to a gamma and multiplied per channel. The tint is applied to **every pixel** of the video (background included), and the page background colour gets the same maths so the page and the video always match. All values ease to the new variant at about 3.2 per second.

| Variant | Hue rotation | Gamma | Multiply (R, G, B) | Accent dot |
|---|---|---|---|---|
| Rosée (default) | 0° | 1 | 1, 1, 1 | rgb(226, 150, 150) |
| Ambrée | -34° | 1.05 | 1.02, 1, 0.94 | rgb(226, 176, 110) |
| Lilas | 62° | 1.02 | 0.99, 0.99, 1.03 | rgb(176, 150, 226) |

Text per variant:

- **Rosée**: eyebrow "EAU DE PARFUM", title "Rosée", subtitle "FIRST LIGHT", paragraph "A delicate bloom of peach, rose and white musk, captured in a luminous accord. Rosée evokes the first light of day — fresh, tender and unforgettable."
- **Ambrée**: eyebrow "EAU DE PARFUM", title "Ambrée", subtitle "GOLDEN HOUR", paragraph "Warm amber, honeyed neroli and a trace of vanilla smoke. Ambrée holds the last hour of sun on skin — soft, glowing and slow to fade."
- **Lilas**: eyebrow "EAU DE PARFUM", title "Lilas", subtitle "BLUE DUSK", paragraph "Lilac blossom, iris and cool white tea over pale woods. Lilas is the hush after sunset — airy, powdery and quietly magnetic."

Switching: click a dash, or press the left/right arrow keys. Each text line (eyebrow, title, subtitle, paragraph) slides up and out inside its own clipping box (0.5 s, staggered), then the new text slides in from below. The small dot on the chat button takes the accent colour.

## Page layout

Sizes are in rem, where 1 rem = 16 px at 1600 × 900 and scales with min(1vw, 1.778vh). Text colour #3D0F2E.

- **Nav** (8 rem tall, 5.2 rem side padding): logo "Noème" in Cormorant Garamond 500 at 4.1 rem on the left. On the right, links Home (underlined), Fragrances, The House, Journal, About at 1.22 rem with 3.5 rem gaps; hovering draws a thin underline from the left. Then a search icon and a bag icon (1.9 rem, 1.5 px strokes).
- **Copy block**: left edge at 57.8% of the width, vertically centred and shifted down by 4% of its own height (`top: 50%; transform: translateY(-46%)`), 30 rem wide:
  - eyebrow, 1.36 rem, weight 500, letter-spacing 0.17em, uppercase
  - title, Cormorant Garamond 500, 9.4 rem, line-height 0.9, letter-spacing −0.025em; slides up out of a clipping mask over 1.1 s on load
  - subtitle, 1.5 rem, weight 600, letter-spacing 0.2em, uppercase
  - paragraph, 1.24 rem, line-height 1.52, colour #7D5C6D
  - pill button "Discover": background #3D0F2E, text #FBEEF0, 1.36 rem, padding 1.05 rem × 2.7 rem; lifts 0.15 rem with a soft shadow on hover
- **Pagination**: three dashes centred 3.4 rem from the bottom, each 4.2 rem wide and 0.22 rem thick; the active one is solid, the others 22% opacity. Hovering a dash thickens it and shows its variant name above it.
- **Chat button**: 5.2 rem dark circle at the bottom right with a light speech-bubble icon and a small accent-coloured dot; scales up slightly with a springy ease on hover.

## Responsive

- **Landscape and near-square** windows use the placement above, so the product stays in the left half and clear of the text.
- **Portrait** (narrower than 11:10): the video is centred horizontally and anchored to the top, scaled to at least 60% of the height; the nav links are hidden; the copy block moves to the bottom with 2.6 rem side margins and the title drops to 7.6 rem.
