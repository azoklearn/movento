Build the one-page portfolio of **Noor Halvik**, a one-person studio: a design engineer and motion designer ("design, motion and code, from one desk"). The whole page is a dark, cinematic journey the visitor scrubs by scrolling: one glowing neon-red laser thread leads through six worlds. It starts tied in a knot in deep space among dark rock shards, whips down into a misty emerald forest with a fallen stone hand and moss-covered glowing green monitors, rises into a crimson desert where it passes through a floating glass cube, loops around a glass orb of molten light in a red night meadow, becomes a glowing path up a hill to a beaming tower on a blue-grey plain, and finally rests along a dawn horizon and lifts into one curve ending in a small star. A fixed interface sits on top: name, chapter counter, sound toggle, chapter list, a progress rail, chapter copy bottom left and two buttons bottom right. The page opens with a loader and a "Best with headphones" gate, shows four projects as tilted glass panels, and ends with the contact.

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop, a `position: sticky` stage, one `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`. Every word on the page is real text.

## 1. Assets (hosted, use these URLs as they are)

**The film.** A 15-second 1080p film, served as 181 still frames (12 per second of film), each in two sizes. The page never plays a video: it preloads the light frames, draws them on a canvas, and fetches the sharp copy only of the frame the film comes to rest on.

```
light (960 × 540):   https://movento.dev/prompt-assets/halvik/assets/frames/s/<NNN>.jpg
sharp (1920 × 1080): https://movento.dev/prompt-assets/halvik/assets/frames/l/<NNN>.jpg
```

`<NNN>` is the frame number on three digits, `000` to `180`. Frame `i` is the picture at `i / 12` seconds. Weight: about 5.9 MB for all light frames (33 KB each), about 105 KB per sharp frame.

What is in it (frame numbers):

| Frames | Picture |
|---|---|
| 0 – 12 | Deep space, dark red nebula, drifting basalt shards; the red thread crosses the frame from left to right and is tied in a loose glowing knot just left of centre |
| 12 – 27 | The knot unties, the thread whips away; nearly black, a single vertical red line dives down |
| 30 – 36 | The camera rushes into a green forest following the line |
| 36 – 51 | Misty emerald ravine: three moss-covered boxy monitors glowing mint-green on the left, a giant fallen stone hand on the right, the thread curling through the ferns around it |
| 54 – 66 | Close past the stone fingers, then a green waterfall gorge, the thread rising vertically |
| 69 – 93 | Crimson desert at dusk, low sun on the left, back-lit pampas grass on the right; a clear glass cube floats in the centre and the thread waves through it (cube fully framed around 81 – 87) |
| 96 – 117 | Red night meadow of thin grass under a dark crimson sky with floating rocks; a large glass orb of swirling pink light sits right of centre, the thread looping round it like a ring and trailing off to the upper left |
| 120 – 123 | The camera passes close by the orb |
| 126 – 162 | Blue-grey dusk over a dark volcanic plain, rocks frozen in the air; the thread is a glowing path snaking from the foreground up a hill to a slender tower that sends a red beam into the sky |
| 165 – 180 | Calm dawn: grey sky, rose glow on the horizon, misty ground; the thread lies along the horizon and, from about 171, lifts on the right into one rising curve ending in a small bright star |

**Project covers** (1280 × 720 WebP, shown inside glass panels):

- Tidal Ledger (teal identity board with a dashboard card): `https://movento.dev/prompt-assets/halvik/assets/work/tidal.webp`
- Okapi Audio (cream and walnut headphones on amber stripes): `https://movento.dev/prompt-assets/halvik/assets/work/okapi.webp`
- Verso Bikes (cobalt e-bike with exploded parts): `https://movento.dev/prompt-assets/halvik/assets/work/verso.webp`
- Fernlight OS (frosted green interface components): `https://movento.dev/prompt-assets/halvik/assets/work/fern.webp`

**Ambient sound** (41 s seamless loop, MP3, 112 kbps, about 575 KB): `https://movento.dev/prompt-assets/halvik/assets/sound/ambient.mp3`

**Fonts** (self-host with `@font-face`, `font-display: swap`):

- Geist, variable weight 100–900, latin: `https://movento.dev/prompt-assets/halvik/fonts/geist-latin.woff2`
- Geist Mono 400, latin: `https://movento.dev/prompt-assets/halvik/fonts/geist-mono-latin.woff2`

## 2. Look

- **Colours:** background `#050303`; ink `#f2eee7`; dim text ink at 55%; faint text ink at 38%; red `#ff3b2a` (soft red `rgba(255,59,42,0.55)`); hairlines ink at 15%; chips `rgba(8,4,4,0.45)`.
- **Type:** Geist everywhere (Geist Mono only for the loader counter). Headlines are weight 300 with letter-spacing −0.035em and line-height 1; body weight 400–450.
- **Sizes for a 1440 × 900 window:**
  - Chapter headlines `clamp(44px, 5vw, 72px)`; project names `clamp(40px, 4.2vw, 62px)`; the outro line `clamp(40px, 4.6vw, 66px)`.
  - Sub-lines `clamp(16px, 1.45vw, 21px)`, line-height 1.42, ink at 86%, at most 34em wide.
  - The intro line `clamp(22px, 1.75vw, 25px)`, weight 400.
  - Interface text 13px; eyebrows 12px; small notes 11–12.5px.
- **Side padding** `--pad: clamp(18px, 3.2vw, 46px)`.
- **Pills:** 34px tall, padding 0 12px, 6px radius, 13px text, chip background with an 8px backdrop blur and a hairline border (40% on hover), scale 0.97 when pressed. The solid variant is ink with dark `#120c0a` text.
- **Copy legibility:** every chapter block has `text-shadow: 0 1px 18px rgba(0,0,0,0.35)`.
- **Focus rings:** 2px red outline, 3px offset.

## 3. Loader and gate (fixed, full screen, above everything)

- **Background** `#050303`; one centred column with 14px gaps.
- **The knot:** a 240 × 60 SVG path drawn in red (1.6px, round caps, a red glow from two drop-shadows): `M4 34 C 40 34, 70 40, 96 36 C 124 32, 150 6, 132 8 C 112 10, 104 44, 124 48 C 146 52, 160 30, 236 26`. It is drawn with `stroke-dasharray`/`stroke-dashoffset` set to its length, and the offset shrinks to 0 with loading progress, so the thread ties itself.
- **Under it:** "Spinning the thread" (12px, `#8f8681`) and a three-digit counter "000" → "100" (Geist Mono 12px, letter-spacing 0.08em).
- **Progress:** the counter and the knot follow the loading of the first set of film frames: frame 0, the thirteen resting frames (section 4) and every 8th frame, six downloads at a time. When they are all in (never sooner than 0.9 s after the start, and after 9 s at the latest), the label and counter hide and the **gate** rises in (fade and 10px over 0.8s):
  - "Best with headphones" (12px, `#8f8681`);
  - a 14px ring with a filled 6px dot;
  - two round pills, 36px tall, padding 0 16px: "Enter with sound" (solid) and "Enter muted" (chip), 10px apart. The first gets focus;
  - "or just scroll" (11px, ink at 30%).
- **Entering:** either button, or any wheel, swipe, Space, ↓ or Page Down while the gate shows, fades the loader out over 0.9s and unlocks the page (the body has `overflow: hidden; height: 100svh` until then). "Enter with sound" also starts the ambient sound. The rest of the frames load in the background (every 4th, then 2nd, then the rest).
- `history.scrollRestoration = 'manual'` and the page starts at the top.

## 4. The film (a `section#track`, 2200vh tall)

The stage is sticky (`top: 0; height: 100svh; overflow: hidden`) on `#050303`. It holds:

- the canvas (`object-fit: cover`, 1920 × 1080; 1280 × 720 under 760px);
- a vignette: `linear-gradient(to top, rgba(4,2,2,0.62) 0%, rgba(4,2,2,0.18) 34%, transparent 52%)`, `linear-gradient(to bottom, rgba(4,2,2,0.45), transparent 18%)` and a radial darkening of the corners (transparent to 55%, `rgba(0,0,0,0.45)` at the edge);
- a film-grain layer: an SVG `feTurbulence` noise tile (baseFrequency 0.9, 2 octaves) at 7% opacity in `overlay` blend, jittering on a 0.8s `steps(4)` loop;
- the overlays below.

**Steps.** The track has 13 resting points ("steps" 0–12). Each has a film position `f` (0 = frame 0, 1 = frame 180) and a chapter number for the interface:

| Step | `f` (frame) | Chapter | Copy on screen |
|---|---|---|---|
| 0 | 0 (0) | 00 | intro line |
| 1 | 0.05 (9) | 01 | One desk |
| 2 | 0.25 (45) | 02 | The old playbook is overgrown |
| 3 | 0.467 (84) | 03 | Five crafts, one frame + floating labels |
| 4 | 0.567 (102) | 04 | Selected work |
| 5 | 0.583 (105) | 04 | project 01 Tidal Ledger + panel |
| 6 | 0.6 (108) | 04 | project 02 Okapi Audio + panel |
| 7 | 0.617 (111) | 04 | project 03 Verso Bikes + panel |
| 8 | 0.633 (114) | 04 | project 04 Fernlight OS + panel |
| 9 | 0.817 (147) | 05 | Shipped |
| 10 | 0.933 (168) | 06 | What's next |
| 11 | 0.967 (174) | 06 | "One desk. One thread." |
| 12 | 1 (180) | 06 | contact |

`STOPS = [0, 0.05, 0.25, 0.467, 0.567, 0.583, 0.6, 0.617, 0.633, 0.817, 0.933, 0.967, 1]`, `CHAPTER = [0, 1, 2, 3, 4, 4, 4, 4, 4, 5, 6, 6, 6]`.

**Scroll → film.** Progress `p` = `clamp(−track.top / (track.height − innerHeight))`, eased each frame `shown += (p − shown) × (1 − exp(−dt × 6))` (`dt` capped at 0.05s). `step = shown × 12`. Inside step `k` (`local = step − k`), the film rests on `STOPS[k]` for the first 24%, plays to `STOPS[k+1]` over the middle 52% with an ease-in-out cubic, and rests on `STOPS[k+1]` for the last 24%: `f = STOPS[k] + (STOPS[k+1] − STOPS[k]) × easeInOutCubic(clamp((local − 0.24) / 0.52))`.

**Painting.** The film position is `f × 180`. While moving, draw the light frame below it, then the one above with `globalAlpha` equal to the fraction (a cross-fade, so 12 frames a second reads as smooth); if a neighbour is missing, draw the nearest loaded frame and retry next tick. At rest (`|p − shown| < 0.0003`) snap to the nearest whole frame, request its sharp copy after 120ms and fade it in over 0.3s; keep the last 16 sharp frames.

**Push-in.** While the projects pass, the canvas scales up slightly: `work = 1 − smoothstep(1.6, 2.6, |step − 6.5|)`, `transform: scale(1 + 0.05 × work)` (none under reduced motion).

## 5. Chapter copy (bottom left)

Each block sits at `left: pad; bottom: 56px`, at most `min(600px, 52vw)` wide, and ignores the pointer except its links.

- **Visibility:** block `s` is shown by `1 − smoothstep(0.132, 0.324, |step − s|)`, applied as opacity, up to 8px blur and 24px of vertical travel (it rises in from below and lifts out upward).
- **Eyebrow:** red two-digit number, a 56 × 1px red line with a soft red glow, then "Chapter" in dim text; 14px gaps, 18px below it.
- **Headline:** split into letters, each in an `overflow: hidden` box; when the block passes 50% visibility it gets `.is-on` and the letters slide up from `translateY(105%)` over 0.9s `cubic-bezier(0.22,1,0.36,1)`, 28ms apart. The headline keeps its full text in `aria-label`.

Copy:

- **Step 0 (intro, `h1`, bottom 50px):** "Noor Halvik — design, motion / and code, from one desk."
- **01 One desk:** "Design engineer and motion designer. / Identity, product, film and code — under one roof."
- **02 The old playbook / is overgrown:** "Six agencies, forty hand-offs and a deck nobody reads. It grew moss."
- **03 Five crafts, / one frame:** "One pair of hands from the first sketch to the last commit."
- **04 Selected work:** "Four launches across climate, audio, mobility and software."
- **Projects (steps 5–8, `article`):** a small eyebrow (number, a 28px red line, the disciplines; 12px below), the name (`h3`), then "View case ↗" (12.5px dim, red underline on hover; opens the plain version):
  - 01 · Identity · Product · Web · **Tidal Ledger**
  - 02 · Brand · Launch film · **Okapi Audio**
  - 03 · Product · 3D · Motion · **Verso Bikes**
  - 04 · Interface · Design system · **Fernlight OS**
- **05 Shipped:** "Products, campaigns and launch films that moved real numbers. And pages like this one." Then two stats in a row (gap `clamp(28px, 4vw, 60px)`, 28px above): a figure at `clamp(30px, 3vw, 44px)` weight 300 and a 12px dim caption at most 210px wide: "3 → 41" / "markets for Tidal Ledger in its first year"; "1.2M → 4.8M" / "plays after the Okapi launch film".
- **06 What's next:** "Bring the rough idea. I'll carry it all the way to launch day." Stats: "60+" / "launches designed and shipped"; "12" / "years of motion and code".
- **Step 11 (bottom 52px):** "One desk. One thread." on one line, the second sentence at 42% ink.

## 6. Floating craft labels (chapter 03)

Five labels pinned to the glass cube of frame 84: Identity, 3D, Interface, Motion, Code.

- **Anchors** in film coordinates (fractions of the 1920 × 1080 picture) and the side the pill sits on:
  - Identity (0.455, 0.30) left;
  - 3D (0.60, 0.26) right;
  - Interface (0.445, 0.56) left;
  - Motion (0.615, 0.52) right;
  - Code (0.54, 0.74) right.
- **Mapping:** map each anchor through the cover crop: `scale = max(vw/1920, vh/1080)`, `x = (vw − 1920·scale)/2 + ax·1920·scale`, likewise for y. Under 760px, clamp left-side anchors to x ≥ 120 and right-side anchors to x ≤ vw − 104 so the pills stay on screen.
- **Each label:**
  - a 6px white dot with a white glow exactly on the anchor;
  - a 52px line at ink 55% (26px on phones);
  - a pill: 13px text, padding 7px 12px, `rgba(30,8,6,0.62)`, hairline border, 6px backdrop blur.
- **Appearance:**
  - the group shows by `vis = 1 − smoothstep(0.12, 0.312, |step − 3|)`;
  - label `i` (in the order above) by `smoothstep(0.35 + 0.08i, 0.7 + 0.06i, vis)`, rising 14px as it appears;
  - each label bobs `sin(t/900 + 1.7i) × 4px`.

## 7. Project panels (steps 5–8)

- **Panel:** one glass panel per project (a `figure` with the cover), at `left: pad; top: 15vh`, `min(44vw, 660px)` wide.
- **Glass:**
  - 9px padding, 12px radius;
  - a diagonal white-to-red gradient at 3–16%, a 22% white border, a 10px backdrop blur;
  - a deep shadow plus a red glow `0 0 60px rgba(255,45,25,0.3)`;
  - a screen-blended sheen over the image.
- **Visibility:** `1 − smoothstep(0.16, 0.42, |d|)` with `d = step − panelStep`; `m = clamp(d, −1, 1)`.
- **Desktop transform:** with `perspective: 1400px` on the container and `transform-origin: 0 50%`, `translate3d(−m·26vw, m·3vh, −|m|·260px) rotateY(14 + m·34 deg) rotateZ(−1.5 + m·4 deg)`. The panel swings in from the right and away to the left as the next one arrives.
- **Phone transform:** centred, 86vw wide, top 30vh, `translate3d(−m·70vw, 0, 0) rotateY(m·30deg) rotateZ(−1.5 + m·3deg)`.
- **Reduced motion:** no movement, only the fade.

## 8. Fixed interface

- **Header** (fixed, padding 30px pad 0, a three-column grid):
  - **Left:** a 32px round monogram "NH" (10.5px, weight 600) on a dark radial gradient with a red ring and a soft red glow, then "Noor Halvik" (13px, 500). It scrolls back to step 0.
  - **Centre:** the counter "00 / 06": the current chapter in ink, the slash at ink 30%, "06" dim.
  - **Right:** the sound button: four 2px bars, "Sound", and "off" or "on" in faint ink. While on, the bars animate between 2px and 10px (0.9s, alternate, staggered).
- **Chapter list** (`nav`, fixed top 86px, right pad, right-aligned, 23px rows):
  - The items are buttons "01 One desk", "02 The old playbook is overgrown", "03 Five crafts, one frame", "04 Selected work", "05 Shipped", "06 What's next".
  - Each number is 9px red at 55%, with 8px after it; each label is 13px faint.
  - The current chapter is ink with its number fully red; on hover the label turns ink.
  - Clicking scrolls smoothly to steps 1, 2, 3, 4, 9 and 10: `track.offsetTop + (step / 12) × (track.offsetHeight − innerHeight)`.
- **Progress rail** (hidden under 1024px):
  - A 1px line at 28% red, `right: pad + 42px`, from 29vh, 42vh tall, with 9px ticks at steps 1, 2, 3, 4, 9 and 10.
  - A red fill with a glow grows to the progress; a 13px red marker rides on it.
  - The marker carries a 9.5px dim label, 22px to its left: "00 Intro", "01 One desk", "02 The old playbook", "03 Five crafts", "04 Selected work", "05 Shipped", "06 What's next".
- **Bottom bar** (fixed, right pad, bottom 42px, 8px gap):
  - "Book a call", a `mailto:hello@halvik.example` link;
  - "Plain version ↗", which opens the plain version.
  - It fades out and drops 8px when the contact arrives (step > 11.4).
- **Scroll hint:** centred 34px from the bottom of the stage, "SCROLL" (10.5px, letter-spacing 0.3em, dim) over a 26px red line that drips down on a loop. It hides past step 0.08.
- **Cursor:** only for fine pointers.
  - A 30px ring (1.5px ink at 75%) with a 5px dot, following the mouse with a 0.22 lerp each frame.
  - Over links and buttons it grows to 44px and turns red.

## 9. Contact (step 12)

- **Block:** full width at the bottom of the stage, padding 0 pad 26px, background `linear-gradient(to top, rgba(12,7,7,0.9), rgba(12,7,7,0.72) 70%, transparent)`.
- **Top line:** a 1px red line (fading to 35% on the right, with a glow), 30px above the content.
- **Row (space-between, 28px bottom padding, hairline under it):**
  - **Left:** "Open for new work · 2027" (12px faint), then "Let's tie the next one." at `clamp(32px, 3.2vw, 46px)`, weight 400, "the next one." at 55% ink.
  - **Right**, right-aligned:
    - The email "hello@halvik.example →" at `clamp(16px, 1.4vw, 20px)` with a 1px underline that turns red on hover while the arrow moves 4px.
    - A solid "Book a call" pill, 38px tall.
    - Under them, 12.5px dim links "Archive ↗", "Vimeo ↗", "LinkedIn ↗" (they open the plain version).
- **Foot row** (12.5px faint, 16px above): "© 2026 Noor Halvik" and, 28px after it on the left (keep the bottom-right corner free), "Begin again ↑", which scrolls smoothly back to step 0.

## 10. Sound

- **Element:** `<audio loop preload="none">` with the ambient track.
- **Turning on:** sets `preload = auto`, plays, and fades the volume from 0 to 0.55 over 0.9s.
- **Turning off:** fades to 0 and pauses. If `play()` is refused, the toggle falls back to off.
- **Hidden tab:** sound pauses while the tab is hidden and resumes when it returns.
- **State:** the button uses `aria-pressed`.

## 11. Plain version

- **Dialog:** a `role="dialog"` overlay, `rgba(5,3,3,0.94)` with a 12px blur, scrollable, rising in over 0.5s.
- **Close:** a fixed "Close ✕" at the top right. Escape and Close return focus.
- **Content:** a 640px column:
  - "Plain version" (12px faint);
  - "Noor Halvik" (44px, 300);
  - the line "Design engineer and motion designer working alone, from one desk. Identity, product, launch films and the code that ships them.";
  - "Selected work", in a red 12px heading, then four rows with hairlines (a red 11px number, an 18px name and a 13px dim line):
    - Tidal Ledger: "Identity · Product · Web — a climate-accounting platform, 2025"
    - Okapi Audio: "Brand · Launch film — wireless headphones, 2025"
    - Verso Bikes: "Product · 3D · Motion — a one-piece e-bike frame, 2024"
    - Fernlight OS: "Interface · Design system — a calm operating system, 2024"
  - "Contact", in a red 12px heading, then the email underlined in red.

## 12. Small screens

**Up to 1023px**

- Chapter blocks may be 62vw wide.
- The rail is hidden.

**Up to 759px (the film still fills the screen, `object-fit: cover`, so you see the middle of each picture)**

- **Header:** top 16px, 12.5px text; the counter is hidden; the monogram is 28px.
- **Chapter list:** stays at the top right, from 58px, 11.5px text, 21px rows.
- **Track:** 1780vh.
- **Chapter blocks:** `left/right: 18px; bottom: 66px`, full width.
  - Headlines 34px (12px under them); sub-lines 14.5px with their line breaks removed; eyebrows 11px with a 40px line; project names 36px.
  - Stat figures 26px, captions 11px.
  - The outro is 36px at bottom 76px; the intro is 20px on one flow at bottom 70px.
- **Bottom bar:** centred at 16px from the bottom, 30px pills with 12px text.
- **Labels:** 11.5px pills with 26px lines.
- **Contact:** spans the full width (`left/right: 0`), padding 0 18px 18px.
  - The row stacks with 22px gaps; the title is 30px.
  - The email (15.5px) and a 36px "Book a call" share one row.
  - The links sit under them.
- **Scroll hint:** hidden.

## 13. Details

- **Accessibility:**
  - The canvas, labels, panels, rail and cursor are `aria-hidden`.
  - There is one `h1` (the intro).
  - The chapter list items are buttons.
- **Reduced motion** (`prefers-reduced-motion`):
  - no scroll easing, no blur or travel on the copy, no letter animation;
  - no bobbing or push-in;
  - the panels only fade, sharp frames swap in without a fade;
  - the grain, the drip and the bars do not animate.
- No horizontal scroll at any width, no console errors, and no request to another host than your own.

## 14. Checks

- **Opening:** the knot draws itself with the counter to 100, then the gate. Scrolling or either button opens the space scene with the intro line bottom left, "00 / 06" and the drip hint.
- **Scrolling slowly:** the film moves smoothly both ways and rests on each step while its copy is up.
  - 01: the knot.
  - 02: the green ravine with the stone hand and the monitors.
  - 03: the cube with five labels pinned around it.
  - 04: the orb.
  - Then the four glass panels swing in one after another on the left while the orb stays on the right.
  - 05: the tower path with the two stats.
  - 06: the dawn horizon.
  - "One desk. One thread."
  - Then the contact, with the bottom bar gone.
- **Interface:** the counter, the chapter list and the rail follow along; clicking a chapter scrolls there; "Begin again" returns to the start.
- **Resting:** stopping anywhere sharpens the picture within half a second (one `frames/l/NNN.jpg` request).
- **Sound:** "Enter with sound" starts the drone and the bars move; the header toggle fades it out and back.
- **Plain version:** opens and closes, also with Escape.
- **Phone, 390 × 844:** the film fills the screen behind the copy, the labels stay on screen, the panels sit in the middle, and the contact fits under the dawn line. No text ever sits on other text.
