Build a one-screen landing page for **Halden**, an architecture studio, presenting **Altitude Home /27**: a long black-glass house on stilts on an alpine ridge.

The page is one walk that the visitor scrubs by scrolling, filmed twice:
- once as a photograph at blue hour,
- once as a white, untextured architectural model, like a SketchUp hidden-line render.

Both films run at the same moment of the walk.
- One fills the screen. The other rides in a small card in the bottom-right corner.
- Twice, the card grows to take the whole screen, and the old picture sinks back and reappears in the card.

The walk goes like this:
1. A herd of ibex climbs a snowy slope.
2. The camera rises over the ridge to the house.
3. It follows the house's flank to an open oak door.
4. It goes down the hallway, past the kitchen island.
5. It ends on a stone fireplace in front of a glass corner over the valley.

The copy is uppercase, set in one grotesque. Captions blur in word by word at the bottom left. An elevation figure rolls like an odometer.

Use plain HTML, CSS and vanilla JS with no libraries: one `requestAnimationFrame` loop, a `position: sticky` stage and two `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`.

## 1. Assets (hosted: use these URLs as they are)

### The two films

Each film is 15 seconds long. Each is hosted as **150 numbered WebP stills, 10 per second**, in two sizes:

```
https://movento.dev/prompt-assets/alpine-home/assets/frames/real/s/NNN.webp   photograph, 960 × 542, ~29 KB each (4.3 MB in all)
https://movento.dev/prompt-assets/alpine-home/assets/frames/real/l/NNN.webp   photograph, 1920 × 1084, ~80 KB each
https://movento.dev/prompt-assets/alpine-home/assets/frames/wire/s/NNN.webp   white model, 960 × 542, ~17 KB each (2.5 MB in all)
https://movento.dev/prompt-assets/alpine-home/assets/frames/wire/l/NNN.webp   white model, 1920 × 1084, ~50 KB each
```

- `NNN` is the frame number from `000` to `149`, padded to three digits. Frame `i` is the moment `i / 10` seconds.
- Picture ratio: `1920 / 1084`.
- `s` is the light version. Preload all of it for scrubbing.
- `l` is the sharp version. Fetch it only for the frame the page comes to rest on.

The same films as plain 1080p videos, for reference only (the page never plays them):
- https://movento.dev/prompt-assets/alpine-home/assets/film-real.mp4
- https://movento.dev/prompt-assets/alpine-home/assets/film-wire.mp4

What is in the films at film progress `f` (0 = first frame, 1 = last). The two films follow the same path, so the white model always matches the photograph.

| `f` | Photograph | White model |
|---|---|---|
| 0 – 0.27 | Low in the snow at blue hour, nine ibex with long ridged horns climb a steep slope past a lichen-covered boulder; the camera follows them up; the house shows at the top right of the ridge | The same slope as a white plane, the ibex as low-poly grey figures, the boulder as a faceted rock, the mountains as faceted pyramids |
| 0.27 – 0.40 | Over the ridge: the long black-glass house on slim stilts, amber light inside, a sea of cloud and peaks behind | An outlined glass box on stilts, a grey band across the glazing, pyramid mountains |
| 0.40 – 0.60 | Along the house's flank to a tall oak pivot door standing open, warm light spilling onto the snow; then through it | The facade and the open door as outlined white planes |
| 0.60 – 0.82 | A warm walnut hallway, then the long kitchen: pale concrete island, oak stools, window wall over the mountains, a dining table | The same rooms as white boxes and outlined windows |
| 0.82 – 1 | A rough stone fireplace with a log fire, glass walls on both sides over the snowy valley, a boucle sofa and an oak table in front | A white block fireplace with a grey opening, a white sofa and table |

### The logo

`https://movento.dev/prompt-assets/alpine-home/assets/logo-mark.webp` (133 × 360, transparent) is a white line drawing of an ibex standing on a rock, inside a tall thin pill outline.

Use it as a CSS mask over `background: currentColor` so that it takes the text colour. Use `https://movento.dev/prompt-assets/alpine-home/assets/logo-mark.png` (the same mark as PNG) as the favicon.

## 2. Look

- **Font:** **Inter Tight** 400 (Google Fonts), uppercase everywhere, with fallback `"Helvetica Neue", Helvetica, Arial`.
- **Type sizes** (scale with `clamp`):
  - big title: `clamp(44px, 6.1vw, 112px)`, line-height 0.93, letter-spacing −0.035em
  - captions and elevation: `clamp(19px, 2.05vw, 36px)`, line-height 0.93, letter-spacing −0.02em
  - navigation and buttons: 12px
- **Colours:**
  - Type is white over the photograph.
  - While the white model fills the screen, the type turns `#101215`, with a 0.45 s colour transition.
  - Page background `#12161d`.
- **Contrast veil:** over the photograph only, add a soft dark gradient at the top (rgba(10,16,26,.32) → 0 over 18%) and at the bottom (.38 → 0 over 30%). It fades out over the model.
- **Edge margin** (`--pad`): `clamp(16px, 1.5vw, 24px)`.

## 3. Structure

- `main#track` is `1000vh` tall (`900vh` on phones). Inside it, a `position: sticky; top: 0` stage of `100svh` holds everything.
- Scroll progress `p` = `scrollY / (track height − viewport height)`, clamped to 0–1.
- Ease `p` toward the scroll target every frame: `p += (target − p) * (1 − 0.0018^(dt/1000))`.
- The film position is `p × 149` (fractional).

### The two film boxes

- Two absolutely positioned `div.layer`s, one per film. Each holds a canvas with `width/height: 100%; object-fit: cover`.
- Canvas size: 1920 × 1084, or 1280 wide when `innerWidth < 760` or when `max(innerWidth, innerHeight × 16/9) × min(dpr, 2) < 1300`.
- Draw the fractional frame by drawing frame `floor` and then frame `floor + 1` at `globalAlpha = fraction`. This cross-fade makes 10 stills a second look smooth. If a frame is not loaded yet, draw the nearest one that is.
- **Loading:** load frame 0 of both films first. Then load from coarse to fine (every 32nd frame, then every 16th, 8th, 4th, 2nd, 1st), alternating between the films, over 8 parallel connections.
- **At rest:** when `p` has not moved for 160 ms, fetch the `l/` still of the rounded frame for the film on screen and fade it in over 260 ms on top. Keep the last 16 in memory.

### Where each box is

- **Full** is the whole stage.
- **Card (desktop):** width `clamp(W × 0.222, 230, 420)`, 16:9, right gap `clamp(W × 0.0095, 12, 18)`, 35px above the bottom, radius 7px, shadow `0 10px 40px rgba(0,0,0,.22)`.
- **Card (phone, `< 760px`):** 46% of the width, 16:9, 14px from the right, 64px from the top, radius 6px.

### Timeline

| `p` | Full screen | Card |
|---|---|---|
| 0 – 0.27 | photograph | white model (hidden during the opening title: fades in from `p` 0.02 to 0.05) |
| 0.27 – 0.305 | **swap 1** | |
| 0.305 – 0.525 | white model | photograph |
| 0.525 – 0.56 | **swap 2** | |
| 0.56 – 1 | photograph | white model |

**The swap.** Let `t` = eased (cubic in-out) progress through the swap window.
- The card's box interpolates from the card rectangle to the full stage: position, size, and radius going to 0. It stays on top.
- The full-screen box shrinks toward its centre by `7% × t` on every side, gets radius `10px × t`, and gets `filter: blur(8t px) brightness(1 − 0.45t)` underneath.
- Once the swap ends, the old film drops into the card rectangle. It fades in and scales from 0.92 to 1 over the next `p` 0.018.
- The type turns dark from the middle of swap 1 to the middle of swap 2.

## 4. Fixed chrome

- **Header:**
  - Padding `--pad`, flex, space-between.
  - Left: the logo, 80px tall on the opening. It shrinks to 24px tall (64 → 22px on phones) while `p` goes from 0.004 to 0.03.
  - Next to the logo, the word "HALDEN" (12px) fades in and slides 6px into place over the same range.
  - Right: "STORY" (scrolls back to the top), "PRIVATE VIEW" (a `mailto:`) and, after an extra 14px gap, "+1 805 555 0142" (a `tel:` link, hidden on phones). On hover, an underline grows from the left.
- **Play button:**
  - A 40px circle with a 1px border in the type colour at 55%, and a small ▶ (‖ while playing).
  - Desktop: centred, 40px from the bottom. Phones: bottom left, 30px from the bottom.
  - A click scrolls the page by itself through the whole track in 30 seconds, restarting from the top if at the end. Wheel, touch or a key stops it.
- **"SEE IT FIRST" button:**
  - A pill at the bottom right, 41px from the bottom (30px on phones), padding 12px 20px.
  - Light `#e9e9e7` with dark text over the photograph; `#17191d` with light text over the model.
  - Shown on the opening (after the load intro), while the title is back (`p` 0.445 – 0.545), and at the very end (`p > 0.965`). It fades and rises 8px.
- **Progress line:** 3px at the very bottom in the type colour, `scaleX(p)` from the left.

## 5. Type on the film

### Title

- `h1`, placed at `top: 44.5%`, full width between the margins.
- "/27" sits on the left. "ALTITUDE" over "HOME" sits on the right, right-aligned.
- Every letter is its own `inline-block`.
- **On load:** the letters blur in (from 12px blur and 0 opacity) in a wave from left to right over 1.6 s, starting 250 ms after load.
- **Leaving:** as `p` goes from 0.012 to 0.05, they blur out (to 14px, 0 opacity) in the same wave.
- **Back over the model:** "ALTITUDE HOME" alone (not "/27") blurs back in from 0.435 to 0.465, in dark type. It blurs out from 0.545 to 0.585, which is already over the photograph again.
- **Wave function** for item `n` of `N` with progress `x`: `clamp(x × (1 + s) − (n / (N − 1)) × s)`, with `s` = 0.55 for letters.

### Elevation

- Right-aligned at `top: 46.5%`: "2,1xx M" over "ELEVATION".
- It fades and blurs in from `p` 0.05 to 0.075 and out from 0.405 to 0.425.
- The number goes from 2,112 to 2,190 as `p` goes from 0.04 to 0.42.
- Each digit is an `overflow: hidden` box, `0.6em` wide and `0.95em` tall, holding a strip "0…9,0".
  - The units strip moves continuously.
  - A higher digit rolls only while the part below it passes from .9 to 1, like a mechanical counter.
- Keep the comma and the "M" in boxes of the same height so they sit on the digits' baseline.

### Captions

- Bottom left, 38px from the bottom (92px on phones, above the play button), two lines, at most one shown at a time.
- Each word is an `inline-block` that blurs in and out in a wave (`s` = 0.8).
- `data-show="in-from, in-to, out-from, out-to"`, in `p`:

| Caption | in | out |
|---|---|---|
| IBEX HOLD THE SLOPE. / NOTHING ELSE YET. | with the load intro | 0.115 – 0.135 |
| MELTWATER DRAWS / THE FIRST LINE. | 0.13 – 0.15 | 0.265 – 0.29 |
| BLACK GLASS. A RIDGE / DRAWN, NOT YET BUILT. | 0.30 – 0.32 | 0.40 – 0.42 |
| DESIGNED BY HALDEN. / RENDERED BY MACHINE. | 0.415 – 0.435 | 0.53 – 0.555 |
| THE DOOR IS OPEN. / STEP INSIDE. | 0.565 – 0.585 | 0.665 – 0.685 |
| A KITCHEN FACING / THE MOUNTAIN. | 0.68 – 0.70 | 0.785 – 0.805 |
| EVERY ROOM IMAGINED / BEFORE IT EXISTS. | 0.80 – 0.82 | 0.865 – 0.885 |
| THE HALL ENDS / AT THE FIRE. | 0.88 – 0.90 | stays |

## 6. Phones (`max-width: 760px`)

- The title moves to `bottom: 30%` and stacks: "/27" on the left, then "ALTITUDE / HOME" on the right, at `clamp(40px, 13.2vw, 64px)`.
- The elevation sits at `top: 40%`, 24px.
- The card moves to the top right under the header.
- The films keep `object-fit: cover`, centred.

## 7. Details

- Compare style keys before writing them, so that nothing is written to the DOM when nothing changes.
- With `prefers-reduced-motion`, drop all blur and follow the scroll without easing.
- `<title>`: "Halden — Altitude Home".
- Write a meta description.
- Use `aria-label`s on the title, the play button (`aria-pressed`) and the logo link.
