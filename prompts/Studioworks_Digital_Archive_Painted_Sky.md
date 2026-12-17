Build a one-page site for **Studioworks Exhibits**, presenting **Digital Archive**, an online exhibition about Still Frame, a gallery that kept its artists going when everything shut down. The whole page is a baroque oil painting of the sky. It opens on a golden, stormy painted sky with white doves flying across it and the title in the middle. Scrolling makes a bank of painted clouds, draped with a red silk ribbon, rise over the sky; its base sinks into deep maroon, and the page continues in maroon: a short "Still Frame" statement beside a dusky cloud and a hovering dove, then a two-column interview ("Q&A"). At the very end the clouds part again over a pale dawn sky and a closing quote. A glassy pill menu stays at the top and a thin legal bar at the bottom.

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop, one `position: sticky` stage for the hero, CSS for everything else. Files: `index.html`, `css/style.css`, `js/main.js`.

## 1. Assets (hosted, use these URLs as they are)

All on `https://movento.dev/prompt-assets/studioworks-archive/assets/`:

| File | Size | What it is |
|---|---|---|
| `sky.webp` | 2400 × 1357, 620 KB | The hero background: a baroque oil-painted sky, golden-orange light bursting through the centre, cerulean blue patches left and right, dark umber storm clouds in the top corners, peach and rose cumulus along the bottom third. Visible brushstrokes and canvas grain. |
| `cloud-bank.webp` | 2400 × 1107, transparent, 280 KB | A wide bank of painted cumulus clouds (peach, cream, rose-brown) spanning the full width, bumpy silhouette along the top, flat bottom edge. A crimson silk ribbon drapes over the left part and hangs down. Transparent above and around the silhouette. |
| `cloud-side.webp` | 2400 × 1357, transparent, 180 KB | A tall painted cloud tower on the left that spreads into a low bank along the bottom edge; the upper right is empty (transparent). |
| `dawn.webp` | 2400 × 1357, 400 KB | A calm painted dawn sky: lavender-blue above, pale gold and cream light across the middle, glowing butter yellow at the bottom. |
| `dove-sprite.webp` | 4500 × 220, transparent, 180 KB | **One wingbeat of a white painted dove, 15 frames side by side**, each frame 300 × 220, the bird facing right. Frame 0 is wings level, then the down-stroke, the up-stroke, and back. Loops seamlessly. |

Full URLs, for example: `https://movento.dev/prompt-assets/studioworks-archive/assets/dove-sprite.webp`.

## 2. Look

- **Colours:** maroon `#3a0a07`, deep maroon `#2a0605` (page background), cream `#f6ead9` (questions), answer text `rgba(255, 236, 222, 0.78)`, everything else white.
- **Fonts (Google Fonts):** `Gilda Display` 400 (all serif text: "DIGITAL", body line, "Still Frame", Q&A questions, quote) and `Inter` 400/500/600/800 (tracked caps labels, "ARCHIVE", answers).
- **Tracked caps label:** Inter 600, 9–10px, `letter-spacing: 0.22–0.26em`, uppercase.
- **Oval link** (used for "ENTER GALLERY" and "VIEW THEIR ARCHIVE"): an outlined **ellipse**, not a pill: `border: 1px solid rgba(255,245,232,.55); border-radius: 50%; padding: 15px 36px;` with the tracked caps label inside. On hover it fills cream (`rgba(255,245,232,.94)`) and the text turns maroon, 0.35s.

## 3. Fixed chrome (always on screen, `z-index: 50`)

**Top menu**: a pill centred 14px from the top, 44px tall, `padding: 0 30px`, `gap: 34px`, 1px border `rgba(255,240,225,.28)`, background `rgba(60,22,12,.14)`, `backdrop-filter: blur(12px) saturate(1.2)`, inset highlight `inset 0 1px 0 rgba(255,255,255,.12)`. Inside, tracked caps 10px: **GALLERY · TALENTS · [logo] · JOURNAL · STORY**. The logo in the middle is a white four-petal flower, 22 × 22px, which turns 45° on hover. Draw it as one petal rotated four times:

```html
<svg viewBox="-12 -12 24 24" fill="#fff">
  <path id="petal" d="M0-.6C-.6-4.2-3.4-9.6-7.6-9.4-10.6-9.2-10.4-5.2-8.4-3.6-6.2-1.8-2.6-.8 0-.6Z"/>
  <use href="#petal" transform="rotate(90)"/>
  <use href="#petal" transform="rotate(180)"/>
  <use href="#petal" transform="rotate(270)"/>
</svg>
```

Links: Gallery → `#still`, Talents and Journal → `#qa`, Story → `#finale`, logo → top. Use the same flower on a maroon rounded square as the favicon.

**Bottom bar**: 46px tall, `padding: 0 26px`, a faint gradient behind it (`linear-gradient(to top, rgba(30,6,4,.42), transparent)`). Left: Facebook, Twitter and LinkedIn icons (13px, white) then "PRIVACY NOTICE" (9px tracked caps). Right: "TERMS & POLICIES", a small bar-chart icon and an outlined globe icon.

## 4. Sections

### 4.1 Hero (`#top`)

A 210vh-tall section holding a `position: sticky; top: 0; height: 100svh; overflow: hidden` stage. Inside the stage, bottom to top:

1. **Sky**: `sky.webp` as `background: center 40% / cover`, positioned `inset: -6% -2% -2%` so it can move. Over it, a soft vignette: `radial-gradient(ellipse 46% 40% at 50% 46%, rgba(70,28,8,.26), transparent 72%)` and a top shade `linear-gradient(to bottom, rgba(40,12,6,.28), transparent 24%)`.
2. **Doves** (see 5).
3. **Copy**, centred (`top: 50%`, `translate(-50%, -54%)`, max 760px wide), white with `text-shadow: 0 2px 24px rgba(80,30,6,.35)`:
   - "STUDIOWORKS" (10px, tracking 0.42em) and below it "EXHIBITS" (8px, tracking 0.5em, 72% opacity);
   - **DIGITAL**: Gilda Display, uppercase, `clamp(54px, 8.4vw, 132px)`, tracking 0.02em;
   - **ARCHIVE**: Inter 800, uppercase, `clamp(50px, 7.6vw, 120px)`, tracking −0.015em; the two lines at `line-height: 0.92`;
   - "A showcase honoring the makers, visionaries and creators who turned a hard season into something rare." Gilda Display `clamp(15px, 1.3vw, 19px)`, line-height 1.5, max 470px;
   - oval link "ENTER GALLERY" → `#still`.
   On load (once `sky.webp` has arrived, or after 1.8 s at most) the four blocks fade up 18px over 1.2s, staggered 0 / 0.15 / 0.35 / 0.5s.
4. **The rising bank**: an absolutely positioned layer holding `cloud-bank.webp` (full width, at least 900px, centred) and right below it a 130vh block filled `linear-gradient(#3a0a07, #2a0605 90%)`. Over the lower 58% of the cloud picture lay a gradient from transparent to `rgba(58,10,7,.55)` at 45% to solid `#3a0a07`, so the base of the clouds sinks into maroon without a seam.

**Scroll behaviour** (progress `p` from 0 when the hero's top hits the top of the screen to 1 when the stage is released; `smoothstep` is `t*t*(3-2t)`):

- sky: `translateY(p * 5%)` and `scale(1 + p * 0.08)`;
- copy: with `c = smoothstep(p / 0.5)`, opacity `1 - c` and it lifts by `c * 14vh`;
- doves of the hero fade out between `p` 0.35 and 0.8;
- bank: with `b = smoothstep((p - 0.04) / 0.96)`, its top moves from `0.98 * innerHeight` (just below the screen) to `-0.8 * cloudHeight`, so at the end the maroon block below it covers the whole stage and only the dusky base of the clouds is left at the top.

### 4.2 Still Frame (`#still`)

Pulled up with `margin-top: -55vh` and `z-index: 6` so it slides in over the end of the pinned hero; `min-height: 120vh`, `padding: 26vh 24px 30vh`, background `linear-gradient(transparent, #3a0a07 26%, #2a0605)`, `overflow-x: clip`.

- `cloud-side.webp` at the bottom left (`left: -6vw; bottom: -4vh; width: max(1000px, 84vw)`), darkened to dusk with `filter: brightness(.62) saturate(.85) sepia(.15)` and faded at both ends with `mask-image: linear-gradient(to bottom, transparent 2%, #000 16%, #000 55%, transparent 98%)`. Parallax: with `k` = the section centre's distance from the screen centre in screen heights (−1…1), `translate(k * -3vw, k * 9vh)`.
- Centred copy: "Still Frame" (Gilda Display `clamp(38px, 4.4vw, 62px)`), then "gave the world beauty / born from the silence / of empty studios." on three lines (Gilda Display `clamp(22px, 2.3vw, 32px)`, line-height 1.22), then the oval link "VIEW THEIR ARCHIVE" → `#qa`.
- One dove hovering at the bottom right (see 5).

### 4.3 Q&A (`#qa`)

Background `#2a0605`, `padding: 14vh 24px 30vh`. Title "Q&A" centred in Gilda Display `clamp(56px, 6vw, 86px)`, the ampersand italic at 0.55em; 10vh below it, a two-column grid (max 980px, column gap 7vw); the right column starts 110px lower. Each item: the question in Gilda Display 15px uppercase cream, tracking 0.02em; the answer in Inter 13.5px, line-height 1.65, 78% cream. 70px between items, max 440px wide.

Left column:

1. **Welcome Maren. So how did Still Frame begin its journey?** — Less than a year into launching the gallery, everything shut down. I had to close our doors, cancel every exhibit, and rethink it all. But I never stopped curating because I was so determined not to let the artists’ momentum die. We hit the ground running to build a digital space, and we’ve been evolving since.
2. **How did you know where to begin?** — I didn’t wait until we had the perfect platform. I saw artists struggling, isolated, uninspired, overwhelmed, and set to the task of creating ways to share their work with the world as quickly as possible.
3. **So what was the first exhibit?** — We were one of the first galleries to open a virtual exhibition after the shutdown. Our artists saw how hard we worked to honor their craft, and they trusted us while we kept refining the digital experience, room by room.

Right column:

1. **What was the initial reaction?** — We had so many people writing and reaching out that the online exhibits and archived works saved them in isolation. The atmosphere was so intimate, and it was really powerful to have people connecting through art, even though we were all in our own rooms, in different cities.
2. **Where did you evolve from there?** — The in-person pop-ups have been really special, now that enough people feel comfortable to gather again. Our first open-air exhibit in the courtyard last month was so beautiful that half of us were close to tears.
3. **Why does art matter so much right now?** — Because this is our one life, our one chance, and we don’t have time to be indifferent anymore. We’re gonna create like there’s no tomorrow, we’re gonna create for a better world, we’re gonna create to reclaim our voice in this life, and we’re gonna create because we deserve to feel beauty and wonder.

### 4.4 Finale (`#finale`)

150vh tall (min 900px), deep maroon, `overflow: hidden`:

- `dawn.webp` covering from 40% of the section's height to the bottom, its top edge faded with `mask-image: linear-gradient(to bottom, transparent, #000 22%)`;
- `cloud-bank.webp` again, centred, `top: 6%`, `width: max(1100px, 106vw)`, its flat bottom faded into the dawn with `mask-image: linear-gradient(to bottom, #000 72%, transparent 99%)`. Its bumpy top sits against the maroon. Parallax: while the section crosses the screen (`k` 0…1), it rises by `k * 16vh`;
- the quote, centred near the bottom (`bottom: 16vh`, max 820px), maroon `#3a0a07`: "“Art, resilience and vision *are more important than ever.*”" in Gilda Display `clamp(30px, 3.8vw, 54px)`, line-height 1.14, the second half italic; below it "MAREN, FOUNDER OF STILL FRAME" in 9.5px tracked caps at 75%.

### 4.5 Reveals

The Still Frame copy, the Q&A title, each Q&A item and the quote start at 12% opacity, 26px lower, and settle in over 1s / 1.1s (`cubic-bezier(.2,.8,.2,1)`) when an IntersectionObserver sees them (`rootMargin: 0px 0px -14% 0px`, threshold 0.12). Each reveals once.

## 5. Doves

Each dove is a `div` with `dove-sprite.webp` as background, sized `w × w*220/300`, with `background-size: (w * 15)px h`. The wingbeat is pure CSS: `animation: flap var(--flap) steps(15) infinite`, `@keyframes flap { to { background-position-x: calc(var(--fw) * -15); } }` where `--fw` is the dove's width in px; give each a random negative `animation-delay` so they don't beat in sync. The JS loop moves each one with `translate3d(x, y, 0) scaleX(dir)` (`dir -1` mirrors it to fly left):

- it travels `speed` screen-widths per second and wraps around off-screen;
- it bobs ±6px in time with its own wingbeat (`sin(t * 2π / flap)`), and drifts slowly up and down (`sin(t * 0.35)` × `amp` × flock height).

Hero flock (positions as fractions of the stage):

| width | y | amp | speed (vw/s) | dir | start x | flap (s) |
|---|---|---|---|---|---|---|
| 150 | 0.18 | 0.025 | 0.045 | → | 0.08 | 0.95 |
| 190 | 0.12 | 0.03 | 0.05 | ← | 0.86 | 1.05 |
| 120 | 0.44 | 0.02 | 0.04 | → | 0.04 | 0.85 |
| 110 | 0.66 | 0.02 | 0.035 | ← | 0.64 | 0.8 |
| 140 | 0.74 | 0.02 | 0.042 | ← | 0.98 | 0.9 |
| 80 | 0.32 | 0.015 | 0.028 | → | 0.58 | 0.7 (far: 82% opacity, 0.6px blur) |

Still Frame: one 210px dove at x 0.8, y 0.74, flap 1.1s, that does not travel: it hovers and sways ±18px sideways (`sin(t * 0.3)`).

## 6. Phones (≤ 760px)

- Doves at 62% size, only the first four of the hero.
- Menu: 40px tall, `gap: 18px`, `padding: 0 20px`, labels 8.5px tracking 0.16em, logo 18px. Bottom bar: labels 8px; hide the two right-hand icons.
- Hero 190vh tall; body line max 320px.
- Still Frame cloud: `left: -40vw; width: 190vw`.
- Q&A in one column, right column no longer offset, 52px between items.
- Finale 120vh (min 720px), dawn from 30%, cloud bank `top: 4%; width: 230vw`, quote at `bottom: 14vh`.

## 7. Reduced motion

With `prefers-reduced-motion: reduce`: no smooth scrolling, no parallax, no sky movement, reveals shown at once, doves stay still on one frame (frame 3) at their starting places.
