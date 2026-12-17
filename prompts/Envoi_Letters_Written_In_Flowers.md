Build the one-page site of **envoi.**, a florist that sells six bouquets, each one tied for one thing people find hard to say ("Letters, written in flowers"). It is not a scrolling page: it is a real-time WebGL scene of six "letters" you step through like slides. Each letter is a bouquet cut-out standing in the middle of a coloured light, with a satin ribbon floating around it in 3D and loose petals drifting in front of and behind it. Moving to the next letter, the bouquet breaks into its own petals, which blow away; the next bouquet's petals sweep in from the right, some huge and out of focus right in front of the lens, and gather into the next bouquet while the light changes colour and the words leave and arrive letter by letter. A loader comes first (petals orbit, spiral in and become one flower seen from above, which rushes at the camera and bursts), and an ending comes last (the six bouquets land in a row with one ribbon around them all, then a gust and a call to action).

Plain HTML, CSS and JavaScript modules, no framework and no library: raw WebGL 2, one `requestAnimationFrame` loop, one transparent `<canvas>` above the page text. Files: `index.html`, `css/style.css`, `js/letters.js` (the data), `js/scene.js` (WebGL), `js/main.js` (page, input, panels, loader).

## 1. Assets (hosted, use these URLs as they are)

```
https://movento.dev/prompt-assets/envoi/assets/bouquets/<n>.webp     1200 × 1600, n = 1…6 (desktop)
https://movento.dev/prompt-assets/envoi/assets/bouquets/<n>-s.webp   720 × 960 (phone, thumbnails, still mode)
https://movento.dev/prompt-assets/envoi/assets/petals.webp           2048 × 1536 petal atlas
https://movento.dev/prompt-assets/envoi/assets/atelier.webp          1400 × 930 photo for the Atelier panel
```

**Bouquets.** Transparent WebP, exactly 3:4, all six with the same framing: front view, the bouquet fills the frame with a 4 % margin; a rounded dome of flowers in the upper half (centred around u = 0.5, v = 0.27 of the picture), a folded paper collar, a satin bow at the waist (about v = 0.62) with two long tails, and a tight bunch of green stems at the bottom. The alpha is clean and was resized premultiplied, so there is no light fringe on dark pages. Weight: 280–360 KB (large), 105–130 KB (small).

| n | Letter | Flowers | Paper, bow |
|---|---|---|---|
| 1 | The Confession | scarlet ranunculus, red anemones with navy-black hearts, smilax vine | cream paper, scarlet bow |
| 2 | The Apology | café au lait dahlias, blush lisianthus, dusty miller | dusty-pink paper, dusty-rose bow |
| 3 | The Thank-you | Iceland poppies in orange, yellow, coral and apricot, craspedia, asparagus fern | kraft paper, butter-yellow bow |
| 4 | The Goodnight | blue and periwinkle hydrangea, violet-blue delphinium, silver eucalyptus | lavender-grey paper, periwinkle bow |
| 5 | The Congratulations | white anemones, ivory lisianthus, olive branches | greige paper, ivory bow |
| 6 | The Birthday | sweet peas in magenta, coral, pink, lilac and white, scabiosa, jasmine | lilac paper, raspberry bow |

**Petal atlas.** 8 columns × 6 rows of 256 px cells. Row `r` (0–5) holds the loose pieces of bouquet `r + 1`. Each piece is centred in its cell, its long side 176 px (so the useful area is `176 / 256` of the cell), petals standing with their narrow base at the bottom. Sprite index = `row * 8 + column`.

| Row | Columns 0–5 | Column 6 | Column 7 |
|---|---|---|---|
| 0 | red ranunculus petals (0–3), anemone petal with a navy base (4), wine-red petal (5) | smilax leaf | **green ranunculus heart, seen from above** (loader only) |
| 1 | dahlia petals (0–3), lisianthus petals (4–5) | dusty miller leaf | small dusty miller leaf |
| 2 | poppy petals in orange, yellow, coral, apricot, tangerine, gold | fern sprig | lobed leaf |
| 3 | hydrangea florets (0–2), hydrangea petal (3), delphinium floret (4), delphinium petal (5) | eucalyptus leaf | oval eucalyptus leaf |
| 4 | white anemone petals (0–3), ivory lisianthus petals (4–5) | olive leaf | olive leaf, silver side |
| 5 | sweet pea petals (0–4), scabiosa petal (5) | jasmine flower | green leaf |

**Fonts** (self-host, `font-display: swap`; preload the two Literata files):

```
https://movento.dev/prompt-assets/envoi/fonts/Literata-normal-200_500.woff2   Literata, variable 200–500, roman
https://movento.dev/prompt-assets/envoi/fonts/Literata-italic-200_500.woff2   Literata, variable 200–500, italic
https://movento.dev/prompt-assets/envoi/fonts/Mukta-normal-400.woff2          Mukta 400
https://movento.dev/prompt-assets/envoi/fonts/Mukta-normal-500.woff2          Mukta 500
https://movento.dev/prompt-assets/envoi/fonts/Mukta-normal-600.woff2          Mukta 600
https://movento.dev/prompt-assets/envoi/fonts/IBMPlexMono-normal-400.woff2    IBM Plex Mono 400
https://movento.dev/prompt-assets/envoi/fonts/IBMPlexMono-normal-600.woff2    IBM Plex Mono 600
```

Serif (`--serif: Literata, Georgia, serif`) for headlines, prices and notes; sans (`--sans: Mukta, system-ui`) for body and buttons; mono (`--mono: "IBM Plex Mono"`) for small labels.

## 2. The data (`js/letters.js`)

Everything on the page is built from this list. `bg` is the radial light (centre, middle, edge); `ribbon` is dark, body, highlight; `shadow` is the bouquet and petal shadow colour, rgb 0–1 plus opacity; `gain` multiplies the bouquet and petal colour (0.95 on the two dark pages).

```js
export const LETTERS = [
  { id: 'confession', no: '01', name: 'The Confession', roman: ['Say it', 'before the'], italic: 'petals fall.',
    line: 'Some things are braver said in scarlet.', price: 86, ghost: 'Ranunculus',
    inside: 'Scarlet ranunculus · red anemone · smilax vine', sentFor: 'First times, last chances', card: 'I should have said it sooner.',
    bg: ['#2b524d', '#1b3435', '#0d1819'], ink: '#f4f0e9', accent: '#f0938b', dark: true,
    ribbon: ['#6e1420', '#c8424c', '#ffc4c0'], shadow: [0.01, 0.04, 0.04, 0.62], gain: 0.95 },
  { id: 'apology', no: '02', name: 'The Apology', roman: ['Softer', 'than'], italic: 'sorry.',
    line: 'When words arrive late, let these go first.', price: 78, ghost: 'Dahlias',
    inside: 'Café au lait dahlia · blush lisianthus · dusty miller', sentFor: 'Mended plans, mended hearts', card: 'Let me make it up to you.',
    bg: ['#f3eae4', '#e7dbd3', '#d1bfb3'], ink: '#3a2826', accent: '#a35653', dark: false,
    ribbon: ['#8a5559', '#cf9ea0', '#fdf1f0'], shadow: [0.32, 0.2, 0.17, 0.34], gain: 1 },
  { id: 'thank-you', no: '03', name: 'The Thank-you', roman: ['Gratitude', 'in full'], italic: 'colour.',
    line: 'For the friend who always turns up.', price: 64, ghost: 'Poppies',
    inside: 'Iceland poppy · craspedia · asparagus fern', sentFor: 'Favours, rescues, ordinary Tuesdays', card: 'You didn’t have to. You did.',
    bg: ['#eaf2f8', '#d7e2ec', '#bccddc'], ink: '#1d2c45', accent: '#c25f1f', dark: false,
    ribbon: ['#8d6a10', '#dcb53c', '#fff6c9'], shadow: [0.14, 0.24, 0.36, 0.34], gain: 1 },
  { id: 'goodnight', no: '04', name: 'The Goodnight', roman: ['Sleep', 'well,'], italic: 'my dear.',
    line: 'A quiet blue for the long way home.', price: 92, ghost: 'Hydrangea',
    inside: 'Blue hydrangea · delphinium · silver eucalyptus', sentFor: 'Long distances, late nights', card: 'Same moon. Not far.',
    bg: ['#3a3977', '#1f1e4a', '#090a1f'], ink: '#f0effa', accent: '#b4b2f2', dark: true, rays: true,
    ribbon: ['#4f5a9c', '#aab5e8', '#ffffff'], shadow: [0.01, 0.01, 0.06, 0.62], gain: 0.95 },
  { id: 'congratulations', no: '05', name: 'The Congratulations', roman: ['To all', 'you’ve'], italic: 'become.',
    line: 'Clean lines for a brand-new beginning.', price: 80, ghost: 'Anemones',
    inside: 'White anemone · lisianthus · olive branch', sentFor: 'Graduations, new keys, new names', card: 'Look at you.',
    bg: ['#eff4e9', '#dfe7d7', '#c5d0bb'], ink: '#26342a', accent: '#63764f', dark: false,
    ribbon: ['#8f8973', '#ddd7c6', '#ffffff'], shadow: [0.18, 0.25, 0.16, 0.36], gain: 1 },
  { id: 'birthday', no: '06', name: 'The Birthday', roman: ['Another', 'year,'], italic: 'more you.',
    line: 'Ruffled, scented and a little extra.', price: 72, ghost: 'Sweet peas',
    inside: 'Sweet pea · scabiosa · jasmine vine', sentFor: 'Birthdays, half-birthdays, just because', card: 'Make a wish. Then another.',
    bg: ['#f3dbe8', '#e3c2d5', '#c193ab'], ink: '#42122d', accent: '#ad2460', dark: false,
    ribbon: ['#560d33', '#a8245f', '#f3a8ca'], shadow: [0.34, 0.12, 0.25, 0.36], gain: 1 },
];
// the cream paper of the loader and of the ending
export const PAPER = { bg: ['#fcfaf5', '#f2eee6', '#dfd8cc'], ink: '#231c1a', accent: '#8f753c', dark: false,
  ribbon: ['#a08f66', '#e6dabc', '#fffdf6'], shadow: [0.3, 0.25, 0.18, 0.3], gain: 1 };
```

There are 8 steps: the six letters (0–5), "Six letters. Every feeling." (6) and "What will you say?" (7).

## 3. Page structure and look (desktop, 1440 × 900 as the base)

`html, body` are `height: 100%; overflow: hidden`. Layers, bottom to top: `.bg` (the light), `main.stage` (all the words), `header.top`, `.foot` and the loader (z-index 2), `canvas#scene` (fixed, full window, `pointer-events: none`, z-index 3: petals and bouquets pass over everything, and clicks go through), the custom cursor, and `<dialog>` panels.

Use a size unit `--s: clamp(.9px, .0694vw, 1.3px)` (1 px at 1440 wide) for all small type, so text grows on wide screens: kicker `12.5 × --s`, body line `16 × --s`, buttons `13 × --s`, notes `16.5` and `11.5 × --s`, logo `38 × --s`, menu `15.5 × --s`. Side margin `--pad: clamp(22px, 3.5vw, 64px)`, text column `--col: clamp(44px, 6.25vw, 120px)`.

**The light.** One fixed layer per letter plus one for the paper, each `radial-gradient(72% 88% at 54% 40%, c0 0, c1 46%, c2 100%)`. Changing letter puts the new layer on top (`z-index` counter) and fades it in with `opacity .42s linear`; the old ones are switched off half a second later. Letter 04 adds faint turning rays: an `::after` with `inset: -60%`, `opacity .38`, `repeating-conic-gradient(from 0deg at 52% 46%, rgba(150,150,255,.13) 0deg 2.6deg, transparent 6deg 10deg)`, masked by `radial-gradient(closest-side at 52% 46%, transparent 8%, #000 26%, transparent 74%)`, rotating once in 240 s. Setting a letter also sets `--ink`, `--accent`, `data-dark` on `<html>` and the `theme-color` meta.

**The bouquet slot.** An empty `.slot` gives the bouquet's place: `left: 54.5%; top: 52.5%; height: min(76.5vh, 44vw); aspect-ratio: 3/4; transform: translate(-50%, -50%)`. The scene reads its rectangle on every resize.

**A letter** (`<article class="letter">`, absolutely filling the stage, `visibility: hidden` unless `.is-in` or `.is-out`):
- **Left column** `.say` at `left: var(--col); top: 23%`:
  - Kicker, mono uppercase, tracking .14em, 74 % ink: `Nº <b>01</b>`, a 5em hairline, `The Confession`.
  - Headline `h2`: Literata weight 250, `font-size: var(--head)` with `--head: min(5.5vw, 10.6vh)`, line-height 1.02, tracking −.022em, margin-top .34em. The `roman` lines are uppercase; the `italic` line is italic, 1.08em, in `--accent`. One line per entry, `white-space: nowrap`.
  - The `line` sentence, max-width 15.5em, 78 % ink, margin-top 1.55em.
  - `SEND THIS LETTER €86 →`: sans 600 uppercase tracking .15em, the price in italic serif 300 at 1.7em in accent, a 54 × 10 px arrow that slides 9 px right on hover.
- **Right column** `dl.notes` at `left: 78%; top: 49%`, centred vertically, width `285 × --s`: three entries "In the letter" / "Sent for" / "The card reads", each with a mono uppercase label after a 1.4em hairline and a serif value (the card line in italic, in curly quotes).
- **Ghost word** behind the bouquet: the flower name (Ranunculus, Dahlias…) in Literata italic 200, centred at `left 54.5%; top 54%`, size `min(96 / letters × 1.42 vw, 150 / letters × 1.42 vh)`, colour ink at 4 % (on the two dark letters `rgba(0,0,0,.16)` with a faint 1 px light `text-shadow`). It fades in over 1 s.

**Header** (`.top`, padding 22px `--pad`): logo `envoi` in Literata italic 300 with a red dot `<b>.</b>` (`#b81f2d`, `#f0575f` on dark pages) on the left; on the right the links Letters, Atelier, Write a bouquet, Delivery (Mukta 500, an underline grows on hover) and `Bag` with the count in a 24 px circle (mono 12px; it pops red when something is added).

**Footer**: bottom left `Nº 01 / 06`, the number a rolling reel of serif 300 digits `35 × --s` (each step slides it by 1.04em). Bottom centre (at 54.5 %, under the bouquet) the pager: ← arrow, six dashes (30 px wide, 1 px, 50 % opacity; the current one 64 px, 2 px, full), → arrow; dashes are buttons that jump to their letter. Bottom right a square postage stamp, `108 × --s`: a 1.1 px square frame, a dotted perforation circle, and the text `ENVOI · LETTERS IN FLOWERS · SCROLL TO OPEN · ` on a circular `textPath` (mono 8.4 px) turning once every 48 s, around a small mark of three wavy lines and a down arrow. Clicking the stamp opens the next letter (on the ending: back to the first). On the ending (`data-end` on `<html>`) the number and pager fade out and the stamp glides up to the top right (`bottom: calc(100vh - 250px)`, 0.9 s).

**Ending sections** (`#six` and `#say`, centred text, `top: 12.2%`, always on paper colours): `SIX LETTERS.` / *Every feeling.* and `WHAT WILL` / *you say?*, Literata 250 at `min(7vw, 11.4vh)`, the second line italic in `#8f753c`. Under "What will you say?": "Hand-tied in our atelier and delivered the same day, with your words on the card." (`#5d5450`, max 23em) and a pill button: 1 px border, 56 × --s high, a small red dot, `WRITE YOUR LETTER`, an arrow; it fills dark on hover and opens the writing desk.

**Text in and out.** Split every headline into one `<span class="ch">` per character (with `--i` its index and `--n` the total). In: from `opacity 0; filter: blur(9px); translateY(.16em)` to sharp, with `opacity .42s linear, filter .55s, transform .7s` (ease `cubic-bezier(.22,.8,.24,1)`), delayed `--i × 21 ms`. Out: reversed order (`(--n − --i) × 7 ms`), 0.16–0.22 s. The other lines (`.rv`, with `--d` 0–5) fade and rise 9 px, delayed `--d × 90 ms + .12 s`. Give the `h2` an `aria-label` with the plain sentence and hide the spans from screen readers. Inactive letters are `inert`.

**Cursor** (fine pointers only): hide the system cursor, draw a 98 px ring scaled to .41 with a 5 px dot (scaled .62 over links). Over the bouquet's flowers (an ellipse on the slot: `((u − .5)/.46)² + ((v − .34)/.4)² < 1`) it grows to full size, turns white on a 16 % dark fill and shows `SHAKE` in mono 10.5 px.

## 4. The WebGL scene (`js/scene.js`)

One WebGL 2 context: `{ alpha: true, premultipliedAlpha: true, antialias: false, depth: false }`. Everything is premultiplied: load pictures with `createImageBitmap(blob, { premultiplyAlpha: 'premultiply' })`, upload with `UNPACK_PREMULTIPLY_ALPHA_WEBGL`, `generateMipmap`, `LINEAR_MIPMAP_LINEAR`, clamp to edge, 4× anisotropy, and blend `ONE, ONE_MINUS_SRC_ALPHA`. If `getContext` fails or a shader does not compile, fall back to still mode (section 8).

**World.** 10 units = the window height at z = 0; the camera is 18 units away and z grows towards it. Project in the vertex shader with `gl_Position = vec4(x · 2/W, y · 2/10, 0, (18 − z)/18)` where W = 10 × aspect, after a pointer parallax `p.xy += uCam · p.z` (`uCam = pointer × (−.028, −.02)`, the pointer eased with rate 3/s). Convert the slot and the row boxes from pixels to this world on resize.

Use a seeded random generator, so every load plays the same way.

**Petals: one instanced draw.** A 6 × 6 grid quad (−1…1, y = −1 the petal's base), 16 floats per instance in a dynamic buffer: position x, y, z and half size; a rotation quaternion; atlas cell, bend across, bend along, alpha; blur level, light, dark base, mirror (±1). The vertex shader scales the grid by `256/176` (so the sprite fills the quad), bends it into a cupped shape (`z = bx·x² + by·y² + .12·bx·x·y`, with the matching normal), mirrors x, rotates and places it. The fragment shader:
- samples the atlas cell with a soft 7 % window at the quad border (never shows the neighbour cell);
- **depth of field without post-processing:** blur level = `max(0, |z| − 1.1) × .44`, at most 5.4, used as a mipmap level read with a cubic B-spline lookup (four bilinear taps per level, mixed between two levels), so a petal blown up to half the screen is a smooth soft blob and not a grid of squares; below level .35 use the plain texture;
- lights the petal: `light = .56 + .52 · max(d, 0) + .2 · max(−d, 0)` with `d = dot(n, normalize(−.42, .62, .66))` (light through the petal when it is seen from behind), back faces × .82, and a **thin bright edge** while it turns side-on (`pow(1 − |n.z|, 3)`, mixed at 70 % towards `rgb × 1.5`, clamped to alpha);
- multiplies by the letter's `gain`; petals near the lens (z > 12) fade out over the last 1.6 units, and very blurred ones lose up to 10 % opacity.

Sort the live petals by z every frame. Draw order: all petal **shadows** (the same instances projected onto a wall at z = −2.6, shifted `(+.16, −.2) × distance`, blur level `2.4 + distance × .34`, alpha `.2 × (1 − distance/7)`, in the letter's `shadow` colour), the bouquet shadows, the petals behind the bouquet (z < 0), the back half of the ribbon, the bouquets, the front half of the ribbon, the petals in front.

Pool: 760 petals (420 on phones); if the pool is full, skip the petal. Petal counts below are multiplied by `dust` = 1 (desktop) or .55 (phone). Each petal has a kind: free (1), gathering (2) or loader flower (3). Free petals ease their velocity towards a target velocity (rate `drag`), with a wind wobble (`sin(age·2.6)·.9`, `cos(age·1.9)·.5`) scaled by `loose`, slowed in calm air and pushed by the current `gust` (which jumps to 1 on every move and decays at `e^(−1.05 t)`); they spin around a random axis, fade in over .12 s when shed, fade out over their last .6 s of life, and die off screen.

**The bouquet.** A 16 × 22 grid plane, `.75h × h`, textured with the bouquet. In the vertex shader: a dome that comes forward (`z = .75 · exp(−(6x² + 9(y − .2)²)) · h/8`), a lean of the top (`bend`), the ribbon tails waving gently (`sin(1.25t + 9y + 3x) · .022`, only below the bow), then roll, yaw (pointer x × .1) and pitch (pointer y × −.05) around a pivot at −.14h, plus a slow breath (`sin(.7t)·.007` roll, `sin(.9t)·.025` bob). Its shadow is the same plane on a wall at z = −1.6, offset `(+.085h, −.062h)`, drawn with the bouquet's alpha read at mip level 5.2 through the bicubic lookup, in the letter's shadow colour.

**Torn edges, not a fade.** Two uniforms: `fin` (0 → 1 while it gathers) and `fout` (0 → 1 while it comes apart), and a direction (−1 = the wind blows to the left, so the front runs right to left). For each pixel: `s = (dir < 0 ? 1 − u : u) · .7 + noise · .3` with a two-octave value noise at `(13, 17)` and `(37, 49)` cells. The pixel is shown when `fin` has passed `s` and hidden once `fout` has passed it, each through a `smoothstep` only ±.012 wide, so the picture tears into petal-sized bits. The shadow uses the same fronts with a .22-wide edge.

**Where the petals come from.** When a bouquet has loaded, sample it at 96 × 128 and pick 190 points: 158 inside the flower dome (`((u − .5)/.46)² + ((v − .27)/.26)² < 1`, v ≤ .56, alpha ≥ 200), each given the atlas sprite of that bouquet's row whose mean colour (precomputed per cell) is nearest to the pixel, plus a little randomness; and 32 lower down (u .2–.8, v .56–.96) given random petals (columns 0–5). Never give the loader's green heart (row 0, column 7) to a bouquet.
- **Coming apart (`fly`)**: for each point, a petal (size `.2–.34 × h/8.2`) starts at that point at z .1–1.2, held back until the tear front reaches it (`delay + .4 s × the same s`), then flies with the wind: start velocity `(dir · .2–1.4, −.3–1.4)`, target `(dir · 10–16, .4–3.4, −.6–2.2)`, drag 1.3–2.4, loose .2, life 1.5–2.1 s. The bouquet's own wipe and its petals leave at the same moment, so it looks like the bouquet breaks into them.
- **Gathering (`gather`)**: for 62 % of the dome points (v ≤ .58), a petal flies a cubic Bézier from off screen on the side the wind comes from, at depth 1–10.5 (near the lens), through a control point 3–7 units in, and another 1–3.4 units before its target, landing at z .15–.6 exactly when the reveal front reaches that point (flight .62–.95 s, ease-out power 1.7); on arrival it fades out in .18 s, so the petals become the picture.
- **Sweep**: 150 extra petals of the arriving bouquet (random sprites of its row) cross the whole screen at every depth: 36 % at z −2…2, 34 % at 2…7, 30 % at 7…12.8 (those ×1.25 bigger, huge and soft in front of the lens), entering from beyond the edge, speed `10.5–20 × (18 − .62z)/18` units/s, staggered over .62 s.

**The ribbon.** One triangle strip of 260 segments, built in the vertex shader along an ellipse around the bouquet: centre `(slot x, slot y + .1h)`, radii `.375h × 1.1` (×1.04 on phones) by 2.5 in depth, a tilt `−.07h` and a drop `.075h` so it runs lower at the front, a long slow wave (`sin(2a + .7t)·.6 + sin(3a − .5t + 1.3)·.4`) scaled by a flutter that jumps by .45 on each move and settles, a twist along its length, a half width `.021h`, tapered ends. It covers 5.35 radians of the ellipse and turns slowly (`.1 + gust × .5` rad/s), drawn in two passes (`z < 0` behind the bouquet, `z > 0` in front), so it passes behind and in front. Shading: dark → body by `|n · light|`, a satin highlight `pow(d, 9) × .85`, rolled darker edges, an antialiased side edge with `fwidth`. On a new letter its colours sweep from one end to the other (mix 1.15/s) and its ellipse eases (rate 3.6/s) to the new target. It grows in over about one second the first time.

**Loose petals at rest.** While a letter is shown, one petal of its row falls every .35–.8 s (÷ `dust`) from above the top edge, drifting left and down, mostly near the bouquet's depth, a quarter of them closer to the camera.

**Shaking.** Over the bouquet, when the mouse moves faster than 650 px/s, every 70 px of travel sheds up to 4 petals from the dome point nearest the cursor, thrown with the hand's speed and falling; the bouquet springs: roll (stiffness 62, damping 5.2) and lean (88, 4.6), pushed by the horizontal speed. A tap or click on the bouquet sheds 7–9 petals.

## 5. Moving between letters

Keep an `intent` and a `busyUntil` time. Input changes `intent` (clamped 0–7); whenever the clock passes `busyUntil` and `intent ≠ current`, play one move **straight to the intent** (a fast series of key presses goes 1 → 5 in one move, never queued one by one). All timings run on one app clock `now` with a small `after(seconds, fn, tag)` scheduler, so they can be stepped.

A move to letter `to` from `from` (wind `dir = −1` forwards, `+1` backwards):
1. At 0: the old words leave (char by char, reversed). The scene: the current bouquet(s) come apart after .06 s over .4 s with their petals flying off (`fly`); `gust = 1`; the ribbon gets its new target and colours; the arriving letter's petals start to `sweep` in at .04 s.
2. At .34 s: the light cross-fades to the new letter.
3. At .7 s: the new bouquet is revealed over .5 s by the torn front, its gathering petals landing on it.
4. At .86 s: the new words arrive.
5. Busy until 1.18 s.

To the ending (6): the six bouquets land in a row (order red, pink, poppy, blue, white, sweet pea), each with a short drop and a little bounce (`drop` from 1 to 0 in .62 s, a hop of `drop^2.2 × 1.9` with a damped swing), entering at `.62 + .17 × i` s with a .3 s reveal and a few gathering petals; the ribbon grows into one wide ellipse around the whole row (radius = half the row width × 1.02, at the height of the flowers); the light goes to the paper. Desktop row: bouquet height `min(.285w, .62h)`, centres at x = `[.545, .315, .14, .44, .715, .87] × width`, tops at `h − .8 × height` (so their lower fifth is cut off by the bottom edge; the blue one raised by 5 %), depths `[.35, 0, .05, −.9, 0, .05]` (the blue one behind), rolls `[0, .05, .07, −.02, −.05, −.08]`. When arriving at 6 forwards, go on to 7 by itself after 4.6 s.

Between 6 and 7 the bouquets stay: only a gust (150 petals of all six bouquets sweep across over .5 s), the text changes at .45 s, busy .7 s. Leaving the ending, the row comes apart bouquet by bouquet (.04 s apart, in the direction of the wind) with fewer petals.

**Input.** Wheel and trackpad: one step per gesture. A gesture starts after 200 ms without wheel events; it moves once its accumulated delta passes 26 px; a long, still strong spin (|delta| > 60) may take one more step every .9 s. Keys: → ↓ PageDown Space forward, ← ↑ PageUp back, Home first, End last. The arrows, dashes and stamp. Touch: a swipe over 40 px (horizontal or vertical) moves; a tap on the bouquet shakes it. Ignore all of these while a panel or the phone menu is open. The URL hash follows (`#letter-3`, `#six`; `history.replaceState`), and a page opened on `#letter-N` starts on that letter. An `aria-live` line announces "Letter 03 of 06, The Thank-you".

## 6. The loader

On cream paper, `envoi.` (Literata italic 300, 58 px) at 78.5 % of the height and below it `LETTERS, WRITTEN IN FLOWERS 000` (mono 12 px, tracking .2em, `#6f655d`), both arriving out of a blur. The counter shows `min(loaded, t / 1.2 s)` rising at most 0.9 per second, on three digits.

152 petals (red petals from row 0, the green heart in the middle) form the flower. Each has a place in a **golden-angle** spiral (`angle = i × 2.39996`, radius `.17 + 1.29 × q^.62` for q = i/151, so the outer ones are larger: size `.17 + .44 × q^.75`), an orientation lying almost flat facing the camera with the outer petals opening outwards, a slight cup, and a darker base. Phases:
1. **Orbit** while loading (at least 1.15 s): every petal circles on a ring of radius 3.25–4.9 at its own speed, at depths −2…2.6, tumbling.
2. **Spiral** (1.05 s): each petal leaves the ring in order from the centre outwards and slides along the spiral into its place in the flower, its orientation slerping to the flower's; the flower slowly turns.
3. **Hold** (.6 s): a ranunculus seen from above, sharp.
4. **Zoom** (.6 s): the loader text fades; the flower scales by `1 + 5.2 × zoom^2.6`, filling the screen, its petals blurring as they come close; at zoom .55 the light switches to the first letter.
5. **Burst**: every petal of the flower is freed at a depth 0–11.5, flying outwards from the centre at 5–12 units/s, life 1.2–1.9 s, and the first letter starts as a normal move. Remove the loader node .6 s later.

A key press, a click or a tap during loading shortens the spiral and the hold.

## 7. Panels and the bag (all real)

Use `<dialog>` with `showModal()`, closing on Escape, on the backdrop and with a `CLOSE` link. Side sheets slide in from the right (520 px; "wide" ones 980 px), on paper `#f7f3ec`, ink `#231c1a`, headings in Literata italic 300 44 px. Header links and `#letters`, `#atelier`, `#write`, `#delivery`, `#bag` in the URL open the matching panel.

- **Letters:** "Six letters", "Pick the thing you want to say. Each one opens its bouquet." and a 3 × 2 grid of the six small bouquets on their own light, `01 · The Confession  €86`; clicking one closes the panel and goes to that letter.
- **Atelier:** the atelier photo, "One table, one window, six letters.", a short paragraph ("We keep the list short on purpose. Each bouquet is tied for one thing people find hard to say, and we tie it the same way every time: by hand, in a spiral, so it stands on its own when you let go."), three numbered steps (Flowers first / Then your words / Then the bow) and a pill to the desk.
- **Delivery:** a live line from the clock ("Write within the next 2 h 15 min and your letter leaves today." before 2 pm, otherwise "Today's letters have left. Write now and yours leaves tomorrow morning.") and five facts: Same day (before 2 pm, every day), Price (delivery included), On the way (stems in water, upright, card tied to the bow), Nobody home (left with a neighbour, and we tell you which), At home (cut a centimetre off the stems, fresh water every second day, away from the radiator).
- **Write a bouquet (the desk):** left, "1. The bouquet": six radio tiles (thumbnail on its light, short name); "2. The card": To (28 chars), Your words (140 chars, prefilled with the letter's card line until the visitor edits it, a live "N left" counter), From. Right, a live preview: the bouquet on its light with a slightly turned cream card over its lower part showing "To …,", the words in italic, "— from", and the letter number in a small stamp; under it a dark pill `ADD TO BAG €92`. It opens on the current letter (or the first).
- **Bag:** a smaller sheet dropping from the top right: lines with thumbnail, name, the card text, price and Remove; the total; "Delivery included. When does it leave?" (opens Delivery); when empty, "Nothing to say yet. Write a letter". `SEND THIS LETTER` adds the current bouquet with its default card and opens the bag; the header count pops. Keep the bag in `localStorage` (`envoi-bag`).
- **Phone only, "In the letter":** the notes of the current letter in a small sheet (the right column does not fit on a phone).

## 8. Phone, reduced motion, fallback, performance

**Phone and portrait** (`max-aspect-ratio: 1/1` or `max-width: 760px`, designed at 390 × 844): `--pad: 22px; --col: 22px; --head: min(13.2vw, 7.2vh); --s: 1px`. The header shows the logo, `Menu` and `Bag`; Menu opens a full-screen cream menu with the four links in Literata italic 40 px. The kicker and headline sit at the top (`top: 11.2%`); the bouquet below them (`left 50%; top 57.6%; height min(44.5vh, 100vw)`); at the bottom, above the footer, the `line` sentence, then `SEND THIS LETTER €86 →` on the left and `In the letter` (underlined) on the right, 44 px tap targets. The notes and the stamp are hidden; the pager moves to the bottom right (dashes 16/32 px, 40 px arrows) beside `Nº 01 / 06`. The ending row becomes two rows of three (back row `min(.3h, .62w)` high at x .22/.5/.78 with its bottoms at `h − .3 × height`, front row `min(.33h, .7w)` at x .17/.5/.83 with its bottoms at `h + .14 × height`); the ending headlines use `min(14vw, 8vh)`. The scene loads the `-s` bouquets and uses 420 petals with `dust = .55`.

**Reduced motion** (`prefers-reduced-motion: reduce`, also forced with `?still`), **no WebGL**, or **context lost**: still mode. No loader and no canvas; the bouquets are `<img>` (the `-s` files) in the slot with a soft CSS `drop-shadow`, cross-faded in .6 s; the ending row is six `<img>` at the same boxes; the text fades without blur or movement; the stamp and rays stop turning; panels fade instead of sliding. Everything else (input, panels, bag) works the same.

**Performance.** Device pixel ratio capped at 1.75 (1.6 on phones), lowered by .35 (not below 1) after 90 frames slower than 1/40 s. Stop the loop while the tab is hidden and resume on `visibilitychange`. Load the petal atlas first (the loader needs it), then the six bouquets in order, decoded off the main thread with `createImageBitmap`; a bouquet that is not loaded yet waits before it is revealed. Never delete a texture or buffer while the page lives. Without JavaScript, a `noscript` paragraph lists the six letters and their prices.

**Hooks for testing** (keep them, they cost nothing):
- `?hold`: do not start the animation loop; `window.envoi.step(dt)` advances the app clock, the scene and every CSS transition and animation by `dt` (pause each of `document.getAnimations()` and set its `currentTime`), so a page can be screenshotted frame by frame, deterministically.
- `window.envoi.go(±1)`, `.jump(k)`, `.shake(x, y, vx, vy, n)`, `.state` (current step, intent, clock, petal count, canvas size), `.frameTimes()` (milliseconds of scene work for the last 600 frames).
- `?bench`: wait for the GPU (`gl.finish()`) each frame, so `frameTimes()` measures the real cost.

## 9. Check before you finish

At 1440 × 900, 1280 × 720, 1920 × 1080 and 390 × 844, look at: every letter at rest; several frames in the middle of every move, forwards and backwards; the loader (ring, spiral, flower, zoom, burst); the ending (row, ribbon, gust, call to action); every panel open. Check that the cut-outs show no light edge on letters 01 and 04, that no text overlaps other text, that the headline stays readable where the bouquet or the ribbon crosses it, that a fast flick of the trackpad moves exactly one letter, and that the console is empty.
