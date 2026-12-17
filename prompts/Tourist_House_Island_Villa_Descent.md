Build the one-page site of **Tourist House**, a private villa on a jungle cliff in St. Lucia, facing the two Pitons. The page is near-black and quiet. The top of the page is one film the visitor scrubs by scrolling, in a single continuous camera move: high above the dark pavilion on its cliff, down onto the front terrace, through the open glass doors into the great room (sofa on the left, armchairs and a burning fireplace on the right), straight across it and out through the far doors to the infinity pool, with the two peaks ahead. Over the film: the hero ("An Island Villa, One Scroll Away"), a "STEP INSIDE" pill in the great room, and "YOU HAVE ARRIVED / Your View Awaits" over the pool. Then four short sections that the header links to (The Villa with a plan of the house, Amenities, Journal, Contact with a working reservation form) and a closing screen: "The scroll ends here. The stay doesn't have to."

Plain HTML, CSS and vanilla JS, no libraries, no build step: one `requestAnimationFrame` loop, a `position: sticky` stage, one `<canvas>`. Files: `index.html`, `css/style.css`, `js/main.js`, `assets/favicon.svg` (the cream A-frame mark of the logo on a `#090907` rounded square).

## 1. Assets (hosted, use these URLs as they are)

Base: `https://movento.dev/prompt-assets/tourist-house/`

**The film** is 181 still frames (12 per second of a 15-second, 16:9 film). The page never plays a video: it loads the stills and draws them on a canvas. Every frame `NNN` (`000` to `180`, three digits) exists in two sizes:

```
light (scrubbing, 960 × 540, ~61 KB):    https://movento.dev/prompt-assets/tourist-house/assets/frames/s/NNN.jpg
sharp (at rest, 1920 × 1080, ~215 KB):   https://movento.dev/prompt-assets/tourist-house/assets/frames/l/NNN.jpg
```

Frame `i` is the picture at `i / 12` seconds. The light set is about 11 MB in all. What the film shows (overcast dusk throughout: slate-grey clouds, dark sea, deep green jungle, warm amber light inside the house):

| Frame | Seconds | Picture |
|---|---|---|
| **0** | 0 | High above: the dark pavilion with a black slate hipped roof sits right of centre on a jungle cliff, its open front glowing amber, a long dark pool on its left, a grey stone terrace with four black loungers in front. Behind it, across a dark bay, the two Pitons (the tall rocky one at about 43% of the width, the smaller cone at about 62%). The left third is open sea |
| 0 – 79 | 0 – 6.6 | The camera glides forward and down in a smooth arc to the front terrace |
| **48** | 4 | Level with the front of the house: the whole open front, the room lit inside, the peaks seen through the far doors |
| **79** | 6.6 | Under the eave at the open front doors, the great room straight ahead |
| 79 – 110 | 6.6 – 9.2 | Through the doors and across the room |
| **103 – 110** | 8.6 – 9.2 | Inside the great room: amber cove light in a dark timber ceiling, oatmeal sofa, round table and paper lamp on the left, two armchairs, a long low fire and an ochre painting on the right, the far glass wall open in the middle onto the pool and the two peaks |
| 110 – 160 | 9.2 – 13.3 | Out through the far doors (black steel frames pass at both edges around 12 s) onto the rear terrace |
| **170 – 180** | 14.2 – 15 | Poolside: a dark turquoise infinity pool across the lower half reflecting the two peaks, the bay, jungle and palms at both sides, the corners of the roof overhang at the top |

**Pictures** (WebP):

- Bedroom, 4:5: `https://movento.dev/prompt-assets/tourist-house/assets/pics/bedroom-800.webp` and `…/assets/pics/bedroom-1400.webp` (1400 × 1750)
- Dinner on the terrace, 3:2: `https://movento.dev/prompt-assets/tourist-house/assets/pics/table-800.webp` and `…/assets/pics/table-1400.webp` (1400 × 930)
- Stone stairs down to a black-sand cove, 3:2: `https://movento.dev/prompt-assets/tourist-house/assets/pics/stairs-800.webp` (800 × 531)
- The pool and the peaks (the last film frame), 16:9: `https://movento.dev/prompt-assets/tourist-house/assets/pics/pool-800.webp` (800 × 450)

**Fonts** (self-host them):

- Bricolage Grotesque, variable, weights 400–700: `https://movento.dev/prompt-assets/tourist-house/fonts/bricolage-var.woff2`
- Inter, variable, weights 400–700: `https://movento.dev/prompt-assets/tourist-house/fonts/inter-var.woff2`

## 2. Look

- **Colours:** background `#090907`; raised surfaces (form fields, calendar, confirmation) `#11110e`; text `#f3f1ea`; secondary text `rgba(243,241,234,0.62)`; faint labels `rgba(243,241,234,0.4)`; hairlines `rgba(243,241,234,0.12)`; cream `#e1dbbb` (hover `#ece7cc`) for the main buttons with text `#17160f`; plan water `#4fa7a3` at low opacity.
- **Fonts:** Bricolage Grotesque 600 for the logo and every headline (letter-spacing about −0.025em), 500 for small titles and big numbers; Inter for everything else.
- **Small capitals** (nav, tags, eyebrows, labels): Inter 600, 10.5–11.5px, uppercase, letter-spacing 0.16–0.32em.
- **Pills:** fully rounded. Cream (`#e1dbbb`, dark text) or a 1px outline `rgba(243,241,234,0.22)` that brightens on hover. 40px tall (header 42px, big ones 52px with 15.5px text). Scale 0.97 when pressed.
- **Tags** (e.g. "ST. LUCIA, PRIVATE VILLA"): 26px pills, `rgba(20,20,17,0.55)` with a 6px backdrop blur, 11px small capitals.
- **Side padding:** `--pad: clamp(20px, 3.2vw, 48px)`. Focus rings: 2px cream, 3px offset.

## 3. Header (fixed, 84px; 60px on phones)

- Three columns. **Left:** the logo, an A-frame roof mark (20px line drawing: an inverted V, a cross bar and a small inner V at the foot, 1.7px stroke) and "Tourist House" in Bricolage Grotesque 600 18px. **Centre:** THE VILLA, AMENITIES, JOURNAL, CONTACT in 11.5px small capitals at 80% white, a 1px underline growing from the left on hover and under the section on screen (`aria-current`). **Right:** cream pill "Reserve Your Stay".
- Over the film it has no background (the film's top gradient keeps it readable over the bright clouds). Once the film starts to leave (its bottom above 92% of the window) it fades to `rgba(9,9,7,0.82)` with a 14px backdrop blur and a hairline under it.
- **Links:** THE VILLA → `#villa`, AMENITIES → `#amenities`, JOURNAL → `#journal`, CONTACT and "Reserve Your Stay" → `#reserve`, the logo → the top. Smooth scroll so that the section's top lands just under the header; keyboard focus follows.
- **Phones:** the nav is hidden; logo 16.5px, the pill 36px tall.

## 4. The film (a `section#top` 620svh tall with a sticky 100svh stage)

`u` is the scroll inside the section in screens (`scrollY − section top) / window height`, 0 to 5.2. Follow it with an easing of `1 − exp(−8·dt)` per frame so the film glides.

**Scroll → film time.** Between these points (`u` → seconds) use `s0 + (s1 − s0) · (0.35·x + 0.65·smoothstep(x))`, so the film slows down into each hold without stopping:

| `u` | 0 | 0.3 | 1.7 | 2.3 | 2.9 | 4.1 | 4.4 → 5.2 |
|---|---|---|---|---|---|---|---|
| seconds | 0 | 0 | 6.6 | 8.6 | 9.2 | 14.2 | 15 |

So: the hero is held on frame 0, the descent ends at the front doors, the great room is held between 8.6 and 9.2 s, and the last picture stays until the stage scrolls away.

**Engine.**

- Canvas 1920 × 1080 (1280 × 720 on phones), `object-fit: cover`.
- Load frame 0 first, then the frames of the holds, then every 16th, 8th, 4th, 2nd and finally all, six at a time. While a frame is missing, draw the nearest one loaded.
- While scrolling, cross-fade the two neighbouring light frames. Once the film is at rest for 120 ms, load the sharp copy of that frame and fade it in over 0.3 s. Keep at most 12 sharp frames.
- Everything on the stage is a pure function of `u`, so scrolling back up plays the same film and copy in reverse.

**Veil** over the canvas: a top gradient for the header (`rgba(6,7,6,0.62)` at 0 → 0.28 at 90px → clear at 190px), a left gradient for the hero (0.5 → 0.22 at 34% → clear at 56%), and a light darkening of the bottom (clear at 64% → 0.38).

**Copy on the stage.** Each block fades in from 22px lower and out 18px upwards, with a blur of up to 8px, over the `u` ranges below; never two at once.

| Block | Shown | Where | Copy |
|---|---|---|---|
| Hero | from load, out 0.32 → 0.7 | left, top at 34.5%, max `min(560px, 46vw)` | tag "ST. LUCIA, PRIVATE VILLA"; `h1` "An Island Villa,<br>One Scroll Away" (`clamp(40px, 4.1vw, 72px)`, line-height 1.04); "Descend from the clouds, step through the great room, and arrive poolside—without leaving this page." (`clamp(15px, 1.2vw, 18px)`, 80% white) |
| Cue | out 0.08 → 0.3 | bottom centre | "SCROLL TO BEGIN" (11px, 0.22em) over a 26px line that grows downwards and fades, every 2.4 s |
| Step inside | in 2.05 → 2.35, out 3.0 → 3.3 | bottom centre, `clamp(30px, 8vh, 72px)` up | a dark 32px tag "STEP INSIDE" (`rgba(12,12,10,0.62)`, letter-spacing 0.24em) |
| Arrived | in 4.05 → 4.45, then stays | centred, top at 58% | "YOU HAVE ARRIVED" (11.5px, 0.32em, 72% white), then "Your View Awaits" (`clamp(40px, 4.4vw, 72px)`) |

"Your View Awaits" is part of the stage, so it scrolls away with the film, as in the reference.

**Chapter rail** (`aria-hidden`): right edge, vertically centred: ABOVE, INSIDE, POOLSIDE in 10.5px small capitals, each followed by a 14px line; the current one is white with a 30px line, the others at 38%. ABOVE until `u` 1.6, INSIDE until 3.5, then POOLSIDE. It fades out as the stage scrolls away.

**Phones (≤ 760px).** The film is a band at the top, 58svh tall, with a fade to the background over its lowest 26%; the stage below it is dark, and all copy sits there: the hero from `58svh − 8px` (`h1` `clamp(31px, 9.2vw, 40px)`, lede 15px), STEP INSIDE at `58svh + 6vh`, "Your View Awaits" at `58svh + 2vh` (`clamp(34px, 10vw, 44px)`). The crop is deliberate: keep the house and the peaks in frame by moving the horizontal centre of the crop with the film time — 0.57 of the picture width at 0 s, 0.55 at 3 s, 0.5 from 5.4 s on (as `object-position`: `p = (c − v/2) / (1 − v)` where `v` is the visible fraction of the width). The chapter rail becomes a row of three equal columns 22px above the bottom (label under a full-width line), fading in between `u` 0.3 and 0.6 once SCROLL TO BEGIN has gone.

## 5. The Villa (`#villa`)

Every section: max width 1440px, centred, top padding `clamp(96px, 11vw, 168px)`. A head row in two columns (1 : 3): a faint small-capital label on the left ("The Villa") and the `h2` on the right (`clamp(32px, 3.7vw, 58px)`, line-height 1.08, max 19ch). Then a hairline.

- `h2` "One house on a cliff, open at both ends."
- Three columns (1 : 1.05 : 0.8):
  1. Two paragraphs in secondary text: "Tourist House is a single pavilion on the ridge above Soufrière Bay: a great room between two walls of glass, two bedrooms, and a pool at each end. The doors slide all the way back, so the house is less a building than a frame around the Pitons." / "The plan is the walk you just took. You arrive at the front terrace, cross the great room in nineteen steps and come out at the water, with the two peaks straight ahead." Then four facts in a 2 × 2 grid with hairlines: Bedrooms 2 · Guests Up to 4 · Pools 2 · Above the bay 180 m (values in Bricolage 500 26px).
  2. **The plan**, an inline SVG (viewBox 520 × 600, 1.2px lines at 42% white, the house walls at 70%): the infinity pool across the top (x 60–460, y 40–136, water tint), the rear terrace under it, the house (x 90–430, y 198–412) with two inner walls at x 160 and 360 (a bedroom on each side, a bed in each, the labels "BEDROOM" turned vertical), both glass walls open between x 190 and 330, the sofa and round table on the left of the great room, two armchairs and an amber fireplace bar on the right, the front terrace (y 412–496) and a narrow long pool down the left. Small-capital labels: "INFINITY POOL · THE PITONS AHEAD", "GREAT ROOM", "FRONT TERRACE", "LONG POOL". **The line of the film**: a dotted cream line (2px, dash 2 / gap 7, round caps) with a 6px cream dot at its head runs straight up the middle at x 260 from y 590 to y 112; it draws itself as the plan scrolls into view (from its top at 85% of the window, over 75% of its height). Caption "The plan, with the line of the film".
  3. The bedroom picture, 4:5, 4px radius, caption "The main bedroom, east side of the great room".

## 6. Amenities (`#amenities`)

- `h2` "Everything a house needs, and nobody else in it."
- Two columns (1 : 1.15): the dinner picture (3:2) sticky under the header on the left; on the right a ledger of six rows with hairlines, each row a small title (Bricolage 500 20px) and a line of secondary text side by side (0.9 : 1.3):
  - A cook, when you want one — Breakfast on the terrace every morning. Dinner when you ask, from whatever came in on the boats at Soufrière.
  - Two pools — A long dark pool by the front terrace for laps, and the infinity pool at the back for doing nothing at all.
  - Stairs to the cove — A stone path down through the jungle to a small black-sand beach you will have to yourselves.
  - A driver from Hewanorra — Met at arrivals, the hour along the coast road, and taken back on the last morning.
  - A boat to the Pitons — A morning on the water under the peaks, with snorkels, ending at the cove for lunch.
  - Quiet — No other guests and no staff on the grounds after ten, unless you call.
- No icons and no cards.

## 7. Journal (`#journal`)

- `h2` "Notes from the house."
- Three rows with hairlines: a 280px picture (3:2) on the left; on the right the date and reading time (13px, faint), the title (`clamp(22px, 2vw, 28px)`) and a `<details>` whose summary reads "Read the note +" in cream (the + turns into a × and the text becomes "Close" when open). Inside, two paragraphs in secondary text.
  1. Stairs picture — 4 November 2026 · 3 min — **The two hundred steps to the cove** — "The path leaves the front terrace on the left of the long pool and goes down through the trees in short flights, each with a low light at its foot. It takes six minutes down and a little more than ten back up." / "At the bottom there is a crescent of black sand, a shelf of rock to swim from and nothing else. Go in the morning, when the bay is flat and the shade still reaches the water."
  2. Dinner picture — 12 October 2026 · 2 min — **Dinner is whatever came in on the boats** — "There is no menu. Around four the cook walks down to the jetty in Soufrière and comes back with what the boats brought: snapper, mahi-mahi, sometimes lobster in season." / "It is grilled over wood on the rear terrace and served at the long table by the pool, with breadfruit, green fig salad and whatever is ripe in the garden."
  3. Pool picture — 2 September 2026 · 2 min — **Why the doors stay open** — "The great room was drawn around one line: from the front steps to the edge of the far pool, straight at the gap between the two peaks. Both walls of glass fold back completely so nothing stands on that line." / "The trade wind does the rest. With both ends open the room stays cool without air conditioning for most of the year, and you hear the sea from the sofa."

## 8. Contact and reservation (`#reserve`)

- Label "Contact", `h2` "Ask for your dates."
- Two columns (1.7 : 0.8): the form, and a contact list with hairlines: Write `stay@touristhouse.example` (mailto) · Call `+1 758 555 0142` (tel) · Find "Ridge Road, above Soufrière Bay / St. Lucia, West Indies" · Answer "Within a day, every day".

**The form** (`novalidate`, nothing is sent anywhere, no network request):

1. **Dates.** Two boxes, "Arrive" and "Leave", showing the chosen days ("Fri 5 Feb") or "Pick a day" / "—". Under them a calendar on a raised panel: two months side by side (one under 900px), round prev/next buttons at the top corners (disabled before the current month and after 23 months), weekday initials Mo–Su, days as 40px buttons (44px on phones) with a 36px round face. Past days are disabled. The first click sets the arrival, the second the departure; a click on or before the arrival starts again. **Minimum three nights:** while only the arrival is set, the next two days are dimmed, and clicking one keeps the selection and turns the hint amber: "Stays are three nights or more: leave on Mon 8 Feb or later." Arrival and departure get a cream face with dark text, the nights in between a band of `rgba(225,219,187,0.13)` (half-bands on the end days); today has a thin ring; with a mouse, hovering previews the range. Each day has an `aria-label` with the full date (", arrival" / ", departure") and `aria-pressed`; one day is in the tab order and the arrow keys move by a day or a week, changing month when needed. Default hint: "Stays are three nights or more. Pick the day you arrive, then the day you leave."
2. **Guests:** a stepper (two 44px round buttons around the number, 1 to 4, default 2) and "The house sleeps four."
3. **Name** and **Email** side by side (one column on phones), **Anything we should know (optional)** below.
4. **Summary** above the submit button, updated live: "Choose your dates to see the length of your stay." → "Now pick the day you leave." → "**7 nights** · 3 guests · Fri, 5 Feb 2027 → Fri, 12 Feb 2027" (nights computed from the dates). Cream 52px pill "Request these dates".

**Submitting** checks everything and shows messages under the fields: "Pick the days you arrive and leave." (or "Pick the day you leave."), "Tell us who is coming.", "We need an email to answer you." / "This email looks incomplete."; focus goes to the first problem. When valid, the form is hidden and a confirmation panel takes its place (raised, 14px radius): tag "REQUEST NOTED", "Thank you, Ada." (first name), "7 nights for 3 guests, arriving Friday, 5 February 2027 and leaving Friday, 12 February 2027. We hold the house for a day while we write back to ada@example.com with the rate and the details.", "Reference TH-0502-7N3" (arrival day and month, nights, guests), a faint line "This page is a demonstration: nothing has been sent anywhere." and an outlined pill "Change the request", which brings the form back with everything kept. The panel takes the focus.

## 9. Closing (`#end`) and footer

- A full screen, centred: a faint tag "NOW BOOKING 2027" (`rgba(243,241,234,0.07)` background, 60% text), `h2` "The scroll ends here.<br>The stay doesn’t have to." (`clamp(36px, 4.5vw, 66px)`, line-height 1.12, balanced), "One villa, one party at a time. Come see the rest of the view in person." (secondary, max 26em), then the cream pill "Reserve Your Stay" (with a soft cream glow, → `#reserve`) and the outlined pill "Scroll Back Up" (→ the top, which plays the film backwards). On phones the two buttons stack, full width up to 320px.
- Footer: one line between hairline and bottom, 13px faint: "© 2026 Tourist House", "Soufrière, St. Lucia", "Back to the clouds ↑" (→ the top).

## 10. Details

- The canvas and the rail are `aria-hidden`; all copy is real text with a single `h1`. A "Skip the film" link (to `#villa`) appears on focus.
- Under 1100px: the villa in two columns (the photo below, max 520px), the reservation in one column with the contact list in two. Under 900px: one calendar month, amenities in one column (the photo no longer sticky). Under 760px: everything in one column, ledger rows stacked.
- `prefers-reduced-motion`: no scroll easing, blur, rise or cue animation; the film does not scrub but shows one sharp still per chapter (frame 0 until `u` 1.0, the great room at 8.9 s until 3.5, then the pool); the copy only fades; the plan's line is drawn at once; links jump.
- No horizontal scroll at any width, no console errors, every request returns 200.

## 11. Checks

- **Top, 1440 × 900:** the house and both peaks, the hero on the left over the sea, the header readable over the clouds.
- **Scrolling slowly down and back up:** the camera comes down to the front doors, STEP INSIDE appears in the great room (sofa left, fire right) and is gone before the far doors, "Your View Awaits" arrives over the pool; no two texts on screen at once; the same in reverse.
- **Phone, 390 × 844:** the band keeps the house and the peaks in frame at the top and the pool at the end; the copy under the band never overlaps the rail.
- **Form:** pick 5 → 6 (warning), 5 → 12, + one guest, name and email, submit: the summary says 7 nights · 3 guests and the confirmation repeats it. Works with clicks and with taps.
