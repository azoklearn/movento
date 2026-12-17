Build the landing page for **Kumo**, a small studio that makes hand-painted 2D animated films ("We paint the city one frame at a time."). The page looks like an old screen: warm paper, faint scanlines, rounded dark corners. It opens on a loader that draws the sky in blue typewriter characters, which then opens into a painted anime-style film the visitor scrubs by scrolling: big soft clouds, down through them onto a long avenue of blazing autumn trees, a young woman looking up between the buildings, a cloud passes, the studio's lit window, the small sunlit room where an animator works, then out of the open window over a sea of orange treetops and the skyline. Short lines of copy come into focus letter by letter over the film. Then two rings of film stills turn around six film titles, and the page ends back in the sky with a huge line of type drifting past and an email address.

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop, `position: sticky` stages, one `<canvas>`, CSS 3D for the rings. Files: `index.html`, `css/style.css`, `js/main.js`.

## 1. Assets (hosted, use these URLs as they are)

Base: `https://movento.dev/prompt-assets/kumo-studio/assets/`

**The film.** One 24-second film (1080p, painted anime style) cut into **240 stills**, 10 per second, numbered `000` to `239`, in three widths. The page never plays a video: it draws these stills on a canvas.

```
light (scrubbing, desktop):  https://movento.dev/prompt-assets/kumo-studio/assets/frames/s/NNN.webp   960 × 542,  ~60 KB each, 14 MB in all
light (scrubbing, phones):   https://movento.dev/prompt-assets/kumo-studio/assets/frames/m/NNN.webp   640 × 361,  ~33 KB each,  8 MB in all
sharp (at rest):             https://movento.dev/prompt-assets/kumo-studio/assets/frames/l/NNN.webp  1920 × 1084, ~155 KB each, fetched one at a time
```

`NNN` is the frame number on three digits (`String(i).padStart(3, '0')`). Use `m` for scrubbing when `innerWidth < 760`, otherwise `s`. Use `l` as the sharp frame unless the screen is a phone or `max(innerWidth, innerHeight × 16/9) × min(devicePixelRatio, 2) < 1300`, in which case the sharp frame is the `s` one.

What is in the film, in film progress `f` (0 = frame 0, 1 = frame 239):

| `f` | Picture |
|---|---|
| 0 – 0.05 | A bright blue sky completely filled with big soft painted cumulus clouds |
| 0.05 – 0.2 | The camera tilts down through the clouds to a high aerial view of a long straight avenue lined with red and orange trees, old stone buildings with green copper roofs, towers on the horizon |
| 0.2 – 0.42 | It sinks to street level and glides down the avenue between the trees; a white bus passes on the left |
| 0.42 – 0.55 | Low angle between tall buildings: a young woman with a short dark bob, white blouse and red scarf, looks up at the sky; maple leaves fall |
| 0.55 – 0.6 | The camera passes behind her to a pale stone facade with one large, warmly lit window |
| 0.6 – 0.75 | Through the window into a small sunlit animation studio: an animator from behind at a desk with a glowing monitor, sketches pinned on the right wall, a curtain and a sheet of paper fluttering |
| 0.75 – 0.83 | Over the animator's shoulder to the back window, whose casements are open; leaves blow in |
| 0.83 – 1 | Out of the window, rising over a sea of blazing autumn treetops to the city skyline under a blue sky, leaves tumbling past |

**The sky.** `https://movento.dev/prompt-assets/kumo-studio/assets/sky.webp` (2400 × 1357): the same painted cloud sky as frame 0. Used as the contact background and, read into a tiny canvas, as the picture the loader draws in characters.

**Work stills.** `https://movento.dev/prompt-assets/kumo-studio/assets/works/01.webp` to `https://movento.dev/prompt-assets/kumo-studio/assets/works/14.webp` (560 × 316): fourteen stills from across the film, used as the cards of the two rings (cropped with `background-size: cover`).

## 2. Look

- Colours: paper `#e9e2d4`; ink `#1c1914`; cream (type over the film) `#f4ede1`; amber dot `#b8862f`; loader characters periwinkle `#5d6fb5`. Behind the canvas, `#a9bde6` while frames load.
- Fonts (Google Fonts): **Amarante** for every headline (a flared, slightly calligraphic display face), always with `-webkit-text-stroke` of about 1px in its own colour to make it heavier; **Onest** 400/500 for body and navigation; **IBM Plex Mono** 500 for small labels (uppercase, 0.1–0.12em tracking, 10–11px); **Noto Serif JP** 600 for the kanji.
- Sizes for a 1440px-wide window, scaled with `vw` and clamped: film headlines `clamp(40px, 5.15vw, 84px)` / line-height 1.02; centred lines `clamp(32px, 3.5vw, 56px)`; side paragraphs `clamp(14px, 1.15vw, 17px)`; nav 15px.
- Page padding `clamp(18px, 3.3vw, 48px)` (20px on phones).
- **The screen** (fixed above everything, `pointer-events: none`): scanlines `repeating-linear-gradient(to bottom, rgba(20,14,8,.075) 0 1px, transparent 1px 3px)` with `mix-blend-mode: multiply`; and a full-size box with `border-radius: 26px` (18px on phones) and `box-shadow: 0 0 0 40px #12100d, inset 0 0 110px 6px rgba(26,18,10,.32), inset 0 0 18px 2px rgba(26,18,10,.3)`, which darkens the corners like a CRT.

## 3. Fixed chrome

- **Logo**: the kanji 雲 (cloud) in Noto Serif JP, 27px, centred in a 54px square drawn only by its four corner brackets (eight thin `linear-gradient(currentColor, currentColor)` backgrounds, 11px long, 1.5px thick).
- **Header** (fixed, 26px from the top, page padding at the sides), a grid: logo left; then a nav of three short columns, 15px Onest, line-height 1.75, with an underline that grows from the left on hover: "Films / Clips / Brand films", "About / Process / Journal", "Say hello / Careers"; then a slate (only ≥ 1000px wide): a live clock `HH:MM:SS` in mono inside a 1.5px rounded box, and under it the scene name and number in mono ("ABOVE THE CITY / SC 01"); right, "Start a project" with a 9px amber dot that pulses (a fading ring of box-shadow, 2.4s). Below 1000px the nav is hidden.
- **Header colour**: ink over light pictures, cream over dark ones, cross-faded over 0.5s. Ink while `f < 0.065`, while the cloud passes (`0.545 < f < 0.598`), and over the works and contact sections; cream otherwise.
- **Ticker**: a 34px strip fixed at the bottom, mono 11px, endlessly sliding left (38px/s, faster while the page scrolls), items separated by 6px amber dots. During the film: `<scene line> • FRAME 0123 / 0450 • 24 FPS • PAINTED BY HAND • <scene name>, HH:MM • SCENE 0N — <scene line>`, repeated. The frame number is `round(page progress × 450)`, four digits. In the contact section it becomes `THANKS FOR WATCHING • HELLO@KUMO.STUDIO • SCENE 07 — BACK TO THE SKY • FRAME 0450 / 0450`.
- **Scenes** (slate and ticker), by film progress: `f < 0.06` Above the city / SC 01 / "Sky over the city"; `< 0.42` The avenue / SC 02 / "Down the avenue"; `< 0.58` Looking up / SC 03 / "Someone looks up"; `< 0.83` One room / SC 04 / "The room with the lamp on"; then Out the window / SC 05 / "Over the treetops". When the works section's top passes the middle of the screen: The ring / SC 06 / "Six films". Contact: Back to the sky / SC 07.

## 4. Loader

Full screen, paper background, above everything but the screen overlay. Top row: logo + the word "Kumo" (Onest 500, 27px) on the left, "HAND-PAINTED 2D ANIMATION STUDIO" in mono on the right. Bottom row: "DRAWING THE CITY" in mono on the left, a counter "000%" → "100%" in Amarante 44px on the right. The page cannot scroll while it is up.

In the middle, a `<pre>` of **112 × 38 characters** (46 × 34 on phones), IBM Plex Mono 600, periwinkle, line-height 1.08, sized so it takes about 80% of the width or 55% of the height, whichever is smaller. It draws the sky:

- Load `sky.webp`, draw it (centre-cropped to the box's aspect, about `cols × 0.62 : rows × 1.08`) into a canvas of 112 × 38 pixels and read the pixels. For each cell: `blue = clamp((b − (r+g)/2) / 110)`, `dark = 1 − luminance`, density `= 0.75 × blue + 0.6 × dark`, normalised to 0–1 over the picture. Level `= 0.16 + density^0.8 × 0.84`, mapped onto the ramp `" .:-=+*#%@"`: white cloud becomes dots and colons, deep blue sky becomes `#%@`.
- The drawing fills in from the top as the counter rises: a cell shows once `row/(rows−1) + (random − 0.5) × 0.22` is below `pct × 1.18 − 0.08`; cells just at that front flicker with random lower levels (changing every 90ms).
- The counter follows real loading: 85% is the first pass of film frames (every 8th frame plus the last, 31 stills) and 15% the sky. It never runs faster than a 2.6-second minimum.
- At 100% (and once frame 0 is in): paint frame 0, clip the film stage to the exact rectangle of the `<pre>` (`clip-path: inset(… round 14px)`), fade the loader's background and characters away (0.35–0.9s) so the picture appears where the drawing was, then after 0.42s transition the clip to `inset(0 round 0)` over 1.25s (`cubic-bezier(.7,0,.2,1)`): the sky opens to full screen. Header and ticker fade in, the first headline comes into focus.

## 5. Part one: the film (`#film-track`, 1000vh tall)

A sticky stage (`top: 0; height: 100svh; overflow: hidden`) holding the canvas (`object-fit: cover`), a haze layer, a bottom shade and the blocks of copy.

**Engine.**

- Progress: each frame `target = clamp(−track.top / (track.height − innerHeight))`, eased `shown = lerp(shown, target, 1 − 0.0004^dt)` (dt in seconds, capped at 0.05). Film position `= shown × 239`.
- Loading: the first pass (every 8th frame and the last), then every 4th, every 2nd, then the rest; six downloads at a time.
- Painting: the canvas is 1920 × 1084 (960 × 542 when the sharp frame is `s`). If both light frames around the position are loaded, draw the lower one, then the upper one with `globalAlpha` = the fraction, so 10 stills a second read as smooth; otherwise draw the nearest loaded frame and keep trying.
- At rest (position unchanged for 120ms): stay on the nearest whole frame; after 160ms request its sharp version and fade it in over 0.3s. Keep the last 20 sharp frames.
- **Clouds passing** (the haze): a layer 12% larger than the stage made of three soft white radial gradients, `filter: blur(18px)`. Its opacity is the larger of `bump(f, 0.03, 0.06, 0.075, 0.12)` (between the sky and the avenue) and `0.97 × bump(f, 0.53, 0.556, 0.582, 0.615)` (between the woman and the window), where `bump = smoothstep(a,b) × (1 − smoothstep(c,d))`; it scales up by 8% at its peak.
- **Bottom shade**: a gradient from `rgba(28,18,10,.42)` to transparent over the lower 55%, at full strength while `0.2 < f < 0.555` or `f > 0.84`, otherwise 0.3.

**Copy.** Each block has `data-show="a,b,c,d"`; it is on while `(a+b)/2 ≤ f < (c+d)/2`. Headlines are split into letters (words kept whole); every letter has a random delay up to 0.55s and goes from `opacity: 0; filter: blur(14px)` to sharp in 0.7s when its block turns on, and back when it turns off. Side paragraphs and kanji fade, unblur (8px) and rise 8px, 0.3s after the headline starts. Big headlines sit at the left, their bottom at `52px + 4.5vh`; side paragraphs at the same height on the right (about 330px wide, ending 150px from the right edge); a vertical kanji label at the far right with a tiny two-line mono caption under it.

| `data-show` | Colour | Content |
|---|---|---|
| `-1,0,0.04,0.06` | ink at 72% | Top right, at 21vh: "We make animated films the slow way: / pencil first, paint second, software last." |
| `-1,0,0.045,0.065` | ink | `h1` "We paint the city / one frame at a time." · kanji 秋の街, caption "AUTUMN / CITY" |
| `0.22,0.26,0.39,0.42` | cream | "Small team. / Slow pencils. / Big skies." · "Eleven artists who still start on paper. Every shot is painted in layers, so it can breathe, move and change without starting over." · 秋の街 AUTUMN CITY |
| `0.43,0.46,0.525,0.55` | cream | "Films, clips / and brand stories" · "From a fifteen-second loop to a seven-minute short, for musicians, brands and festivals." · 見上げる LOOK UP |
| `0.55,0.57,0.62,0.64` | ink, white glow, centred | "When did you / last look up?" |
| `0.635,0.655,0.73,0.75` | cream, centred | "It all starts in one room." |
| `0.86,0.89,1.1,1.2` | cream | "Sketch, layout, / paint, motion." · "Sketches go up on one wall. Every layer is painted by hand and moves at its own pace." · 描く TO DRAW |

Cream type gets a soft dark text-shadow (`0 2px 24px rgba(40,24,10,.25)`; side text `0 1px 14px rgba(40,24,10,.4)`).

## 6. Part two: works (`#works`, 620vh tall)

A sticky paper-coloured stage with `perspective: 2300px`.

- A faint "works" in Amarante (6vw, ink at 14%) at the top left, fading out over the first 5% of the section.
- **Two rings of cards** (CSS 3D, `transform-style: preserve-3d`), each a zero-size box at the centre of the stage: the top ring moved up by 27% of the screen height and tilted `rotateX(-6deg)`, the bottom ring down by 25% and `rotateX(4deg)`. Each ring has 22 cards (14 on phones) placed with `rotateY(angle) translateZ(R) translateY(jitter)`, angles evenly spread plus up to 8° of randomness, `R = min(0.44 × innerWidth, 820)` (0.62 on phones), a vertical jitter of ±5% of the screen height. Cards are 300×400, 400×300, 320×420 or 420×300 scaled by `0.5 × min(1.1, innerWidth/1440)` (0.3 on phones), times 0.78–1.18 at random, the top ring at 74% of that; each shows one of the fourteen work stills as a cover background. Every card fades to nothing at its bottom (`mask-image: linear-gradient(to bottom, #000 62%, transparent)`). Use a seeded random so the layout is the same on every visit.
- The rings turn with the scroll: angle `= lerp(angle, progress × 330, 1 − 0.001^dt)` plus a slow drift of 1.2° per second; the top ring turns the opposite way. Each card's opacity follows how much it faces the viewer: `clamp(0.28 + 0.72 × cos(card angle + ring angle), 0.14, 1)`.
- **Centre**: the current film title (Amarante, `clamp(36px, 4.4vw, 70px)`) with its meta line under it (Onest, 55% ink). Six films, one per sixth of the section; on change the old title blurs out, and after 0.38s the new one comes into focus letter by letter:
  1. Above the City — Short film · 11:20 · 2026
  2. Paper Weather — Brand film · 1:30 · 2026
  3. Upstairs — Short film · 7:40 · 2025
  4. Kite Season — Short film · 5:20 · 2025
  5. Last Tram — Music video · 4:05 · 2024
  6. Window Seat — Music video · 3:12 · 2024
- Bottom left, mono: "SCROLL TO TURN THE RING". Bottom right, mono: "02 / 06" at 45% opacity, then an underlined link "PAPER WEATHER — WATCH FILM".

## 7. Part three: contact

A section at least 112vh tall. Background: `sky.webp` (cover, `saturate(.82) blur(1.5px)`), faded in from the paper at the top (`mask-image: linear-gradient(to bottom, transparent 0, #000 34vh)`) and veiled with paper at 55% → 5%.

- At 26vh from the top, between two 1px ink-at-30% hairlines (inset by the page padding): a marquee of "Write to us • Have a story? • Say hello • " in Amarante `clamp(64px, 10.4vw, 170px)` with a 1.6px text stroke, sliding left at 70px/s (faster while scrolling) and also shifted by a quarter of the scroll.
- Under it, 40px lower: "hello@kumo.studio_→" (Onest 500, `clamp(22px, 2.1vw, 32px)`), a `mailto:` link, the underscore blinking like a cursor.
- 22vh lower, four faint columns (ink at 62%), each a mono label and two lines: STUDIO "Third floor, the window / with the lamp on"; HOURS "Monday to Friday, 9 to 6 / Pencils down at 5"; ELSEWHERE "Instagram · Vimeo / Letterboxd"; © 2026 KUMO "Painted by hand, / above the city". Two columns on phones.

## 8. Small screens (≤ 760px)

- Only the logo and "Start a project" in the header. Loader without the right-hand label.
- Film headlines `clamp(38px, 11.2vw, 56px)`, starting at 46vh from the top (the first one stays at the bottom), with a stronger shadow; side paragraphs below them, full width minus the kanji; the top-right intro becomes a full-width line at 15vh.
- Works: smaller rings; the counter and link move to the left, above the hint.

## 9. Details

- In-page links jump straight to their section ("Process" jumps to the room in the film); nothing smooth-scrolls through the whole film.
- Restore scroll to the top on load (`history.scrollRestoration = 'manual'`).
- `prefers-reduced-motion`: no easing on the film, letters appear without the blur, no pulsing dot, no drift.
- The canvas, rings, haze and ticker are decorative (`aria-hidden`); split headlines keep their full text in `aria-label`.

## 10. Checks

- On load: the counter climbs while the sky is drawn in blue characters from the top down; at 100% the drawing turns into the painted sky, which opens to full screen; "We paint the city one frame at a time." comes into focus letter by letter.
- Scrolling moves the film smoothly both ways; clouds pass between the sky and the avenue and again before the lit window; each line of copy appears at its scene; the slate and ticker change scene; stopping anywhere sharpens the picture within half a second.
- The works rings turn in opposite directions, the title changes six times, the counter reads 01 / 06 to 06 / 06.
- The contact sky, the drifting "Write to us • Have a story?" and the email are readable; no horizontal scroll; no console errors; every frame request returns 200.
