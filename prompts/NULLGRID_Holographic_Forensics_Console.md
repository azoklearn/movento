Build the one-page site of **NULLGRID**, a fictional simulation and forensics studio. The page is a full-screen black console with four "simulated cases", shown one at a time like screens of a control room: **01 Integrity scan** (a cracked android hologram losing hydraulic fluid), **02 Hangar** (rows of service robots swapping parts with a central robot on a ring platform), **03 Black box** (an x-ray airliner in a left stall, replayed second by second from its flight recorder) and **04 City trace** (a night point-cloud city where red escape routes narrow down to one bridge). Every hologram breathes, sways, flickers and is swept by a scan line; every number counts, jitters or is driven by a timeline. The cases auto-advance every 9 s with a glitch "scan wipe". Everything is invented: no real company, airline, incident, place or person.

Plain HTML, CSS and vanilla JS, no libraries: one `requestAnimationFrame` loop, a few `<canvas>` elements and some inline SVG. Files: `index.html`, `css/style.css`, `js/main.js`.

## 1. Assets (hosted, use these URLs as they are)

Six pictures, all generated on pure black (blacks crushed to `#000`, so they can be drawn with `globalCompositeOperation = 'lighter'` and no visible box):

| File | Size | What it is |
|---|---|---|
| `https://movento.dev/prompt-assets/nullgrid/assets/img/android.webp` | 1568 × 1520, 357 KB | Upper body and hips of a humanoid android, three-quarter view facing left, seen slightly from below, rendered as a white point cloud and fine wireframe, cracked all over like broken porcelain. The right hip glows with torn red-orange fibres. Head top at about v = .03, hip damage centred at (u .536, v .697). |
| `https://movento.dev/prompt-assets/nullgrid/assets/img/robot.webp` | 728 × 1520, 127 KB | One tall slender humanoid service robot, full body, front view, symmetrical, cyan-white point cloud and wireframe; thin cable bundles hang from the pelvis to the floor. Fills the height. |
| `https://movento.dev/prompt-assets/nullgrid/assets/img/airliner.webp` | 1920 × 1086, 280 KB | Generic unbranded twin-engine airliner in x-ray hologram style (pale cyan-blue), nose to the lower left, rolling to its left. The left wing (lower right of the picture) and the left engine (around u .5, v .84) glow red-orange and shed debris. |
| `https://movento.dev/prompt-assets/nullgrid/assets/img/engine.webp` | 1400 × 800, 214 KB | X-ray cutaway of a turbofan, side view, fan on the left; the low-pressure turbine (around u .73, v .53) bursts in three red fragments with spark lines. |
| `https://movento.dev/prompt-assets/nullgrid/assets/img/city.webp` | 1920 × 1086, 661 KB | Night LiDAR point cloud of an invented river city, high oblique aerial view; a dark river crosses diagonally and a single thin bridge sits in the upper centre (u .497, v .262). |
| `https://movento.dev/prompt-assets/nullgrid/assets/img/terrain.webp` | 1400 × 427, 179 KB | Empty hilly terrain as a fine white point cloud (laser ground scan), lower half; a small red impact glow at the right. |

Fonts (self-hosted woff2, `font-display: swap`): Barlow 200, 300, 400, 500, 600 and IBM Plex Mono 400, 500.

```
https://movento.dev/prompt-assets/nullgrid/fonts/barlow-200.woff2
https://movento.dev/prompt-assets/nullgrid/fonts/barlow-300.woff2
https://movento.dev/prompt-assets/nullgrid/fonts/barlow-400.woff2
https://movento.dev/prompt-assets/nullgrid/fonts/barlow-500.woff2
https://movento.dev/prompt-assets/nullgrid/fonts/barlow-600.woff2
https://movento.dev/prompt-assets/nullgrid/fonts/plex-mono-400.woff2
https://movento.dev/prompt-assets/nullgrid/fonts/plex-mono-500.woff2
```

Preload barlow-500, barlow-200 and plex-mono-400. Load the six pictures with `new Image()` (`decoding = 'async'`) and start only when all are loaded and `document.fonts.ready` has resolved (or after 1.5 s).

## 2. Look

- Background `#000`; ink `#f1f1ee`; dim ink `rgba(241,241,238,.56)`; faint `.3`; lines `.2`. One accent: red-orange `#ff4a2e`. Holograms are cool white `rgb(232,240,242)`, the robot `214,236,240`, the airliner `190,226,246`.
- Type: Barlow 500 12 px for UI, uppercase labels with .04–.1em tracking, IBM Plex Mono 400 10–10.5 px for data, times and tables. Big numerals are huge and light: integrity 108 px/500 in grey `#c9c9c6`, the actuator "23" 150 px, the hangar "20" 104 px and "96" 156 px (both `mix-blend-mode: screen`), the roll "36°" 132 px weight 200, the city "59%" 178 px weight 300.
- 1 px lines, tick rulers, small square markers, crosshair circles, hatched red bands (45° 1.2 px red stripes every 5 px). Buttons are flat dark `#1d2123` or `#222628`, with a cut bottom-right corner (`clip-path: polygon(0 0,100% 0,100% 72%,94% 100%,0 100%)`); the primary is red `#ff4a2e` with white text; DEPLOY is pale `#e9f1f3` with black text.
- Text on top of holograms gets `text-shadow: 0 0 3px #000, 0 0 10px rgba(0,0,0,.9)` so it stays readable. No text ever sits on other text, in any state, on desktop or phone.
- Film texture over everything (fixed, `pointer-events: none`, z 40): grain = a 192 × 192 canvas of random grey noise as a tiled background at 7.5 % opacity, jumping by `steps(4)` every .5 s; scanlines = `repeating-linear-gradient(rgba(0,0,0,.22) 0 1px, transparent 1px 3px)` at .55, plus a faint 22vh bright band rolling down every 7 s; a vignette `radial-gradient(ellipse, transparent 58%, rgba(0,0,0,.55))`.
- Keep the bottom-right 200 × 46 px of the viewport empty on every screen, desktop and phone: a fixed "Built with movento.dev" badge goes there later.

## 3. Page frame

- **Top bar**, fixed, 44 px (50 px on phones), bottom border `rgba(241,241,238,.09)`, background gradient `#000` → `rgba(0,0,0,.82)`. Left: logo (a 15 px 3 × 3 grid square drawn in 1 px lines with the centre cell filled red) + "NULLGRID" 600 12.5 px tracked .3em + "Simulation & forensics" in mono 10 px after a 1 px divider. Centre: four tabs "01 Integrity scan", "02 Hangar", "03 Black box", "04 City trace" (number in mono, label uppercase 10.5 px; the active tab is ink with a red number). Under each tab a 1 px track; the active tab's track fills left to right with the auto-advance progress (`scaleX`). Right: "All cases simulated · all data invented" (mono 10 px dim), an "AUTO" toggle button (`aria-pressed`, small red dot that blinks while on) and a live UTC clock `HH:MM:SS UTC`.
- **Stage** below the bar. On desktop every module is laid out in absolute pixels on a **1440 × 856 design surface** centred in the stage and scaled with `transform: translate(-50%,-50%) scale(min(stageW/1440, stageH/856))`. Canvases are sized at `css size × scale × devicePixelRatio (max 2)`. Each module is a `<section class="mod">` with `visibility: hidden` unless `.on`, `contain: layout paint`, and an `aria-label` ("Case 01, android integrity scan", …).
- **Boot** (about 950 ms, skipped with reduced motion): black overlay with a 48 px grid fading in, "NULLGRID" tracked .4em, five mono lines appearing every 140 ms — "> case store ok", "> point clouds 4/4", "> scan heads ok", "> recorder index ok", "> all data invented" (value in red) — and a 340 px red progress line. Then it fades out (.5 s) and case 01 starts.
- **Navigation**: auto-advance every **9 s** (1 → 2 → 3 → 4 → 1). Tabs, keys (→ ↓ PageDown Space = next, ← ↑ PageUp = previous, Home, End, 1–4), wheel (accumulate deltaY, step at 60, lock 950 ms, `preventDefault`), touch swipe over 50 px. Any click on a control holds auto-advance for 15 s; hovering a control with a mouse holds it too. The AUTO button turns it off and on.
- **Transition (760 ms, cubic ease-in-out)**: the new case is revealed from the top by `clip-path: inset(0 0 X% 0)` going from 100 % to 0; a glowing 1 px white line (white and red box-shadow glow) rides the edge; two extra glitch bars (`mix-blend-mode: difference`, 2–14 px tall, random left/right insets up to 40 %) flash near the edge at random; the old case jitters ±4 px horizontally during the first half and fades to .4. Both cases keep animating during the wipe. Each case restarts its intro (`enter()`) when shown.
- `aria-live="polite"` region announces the case name and actions ("Swap complete, 20 robots ready", …).
- Test hook: `window.nullgrid = { go(n), cur, auto(bool), seek(seconds), m3(seconds) }`.

## 4. The hologram renderer (shared)

A `Holo` class draws one picture as a living hologram inside a rectangle `rect = {x, y, w, h}` on a canvas:

1. **Point cloud sampling** (once): draw the picture into a small canvas (`sw` = 220–460 px wide), read the pixels, keep those with luminance `(.3r + .55g + .15b)/255` above a threshold `thr` (.24–.34), or red pixels (`r > 80, r > 1.6g, r > 1.4b, r > 120`). Pick `n` points at random weighted by brightness (6–9k on desktop, about half on phones). Each point keeps u, v (with sub-pixel jitter), a depth `z = (l − .5) × .8 ± .3`, brightness, red flag, a random phase, and a 3–7 % chance to be a "dust" particle. Bucket them into 4 brightness levels × white/red so each bucket is drawn with one `fillStyle` (alpha `.22 + level × .2`).
2. **Sway**: angle `a = sin(t × .32) × sway` (sway .035–.085). The picture is drawn scaled horizontally by `cos(a)` around a centre `cx`; points move by `(x − cx) cos a + z sin a × rect.w × depth`, which gives a pseudo-3D turn. Each point also breathes ±.8 px with `sin(t × 1.3 + phase)`, `cos(t × 1.1 + 1.7 phase)`. Provide `map(u, v)` that returns the canvas position with the sway applied, so HTML callouts can follow the body.
3. **Picture layer** with `lighter` blending at alpha .52–.7 × flicker (`.9 + .1 sin(31.7t) sin(7.3t)`), plus two pre-tinted copies (picture multiplied by `#ff2a10` and `#2ac8ff`, 560 px wide) offset ±1.6 px at alpha .14 for chromatic fringes.
4. **Glitch** every 2.6–6.8 s for 90–210 ms: the picture is drawn in 6 horizontal strips each shifted ±11 px, with the red and cyan copies offset ±5 px at alpha .5.
5. **Scan bar**: every 3.2–6.5 s a band 7 % of the height sweeps down; inside it the picture is redrawn at .75 alpha, a 1 px gradient line marks its edge, and points within it are drawn at double size.
6. **Dust**: dust points drift up to 70 px upwards and 46 px sideways over a 9 s cycle, fading out.
7. **Reveal**: on entering a case the hologram is uncovered top to bottom (clip to `y < rect.y + reveal × rect.h`, eased over 1.2–1.4 s). A `flash` value (0–1, decays ×.9 per frame) brightens it on events.

## 5. Case 01 — Integrity scan

Canvas `#c1holo` at left 250, top 0, 860 × 856. The android fills it (height × 1.06, centred at 47 %), n 8,200, thr .24, alpha .52, sway .085, depth .32, scan every 4.2 s.

- Top left (36, 26): **"62"** counting from 0 to 62 in 1.3 s, a small grey decimal that flickers ".2"–".6" every 220 ms, label "% INTEGRITY" to its right, a 300 px × 3 px bar filling to the value, and a mono line "Sample 0921 · 240 Hz · ±0.3" where the sample number runs at 240 per second and the ± value jitters.
- Top right: "Case NG-1147 · Unit KAEL-9 · simulated" (mono 10 px dim).
- **Three crosshair callouts** (34 px circles with a dashed cross, a ring pinging out to 2.3× every 2.4 s, staggered .7 s): Head (white) at (888, 110) "08:14 / HEAD / 86%"; Torso (red) at (1000, 330) "21:37 / TORSO / 71%"; R shoulder (red, label below) at (206, 500) "17:52 / R SHOULDER / 64%". The percentages tick ±1 now and then. From each, a fan of 5–6 thin SVG lines (white .42 or red .5 alpha, .7 px) draws out to points on the body (via `map(u, v)`, so they follow the sway); they grow in one after another 0.55 s after entering. Hover, focus or click shows a small mono card next to it — Head: "Head · optical array / 12 microfractures, lens B clouded / last ping 08:14:07 / integrity 86%"; Torso: "Torso · core frame / coolant loop breached at C4 / plate C4 displaced 3.1 mm / integrity 71%"; R shoulder: "R shoulder · servo pack / torque down 36% / bearing at 71 °C / integrity 64%".
- **Damaged hip**: a pulsing red radial glow (70 px) at (u .536, v .697) and a stream of red sparks (short 1 px strokes thrown left and down with gravity, .5–1.4 s life).
- Right edge (top 104, 470 px tall): **fluid gauge** — a 1 px vertical rule with 14 ticks, "14 L. FLUID" at the top, a glowing blue 2 px fill that drains from 14 L to 3.3 L in 1.8 s, then leaks 0.8 L/min. A level marker rides the fill: "3.3 L" (24 px), "EMPTY IN 04:08" (red, counts down), "LEAK 0.8 L/MIN". "KAEL-9 · MISSION 14" under it at top 600.
- Bottom centre (660, 618): **"23"** counting down from 100 in 1.6 s, glitching (red/cyan text-shadow, 2 px shift, −4° skew) for 120 ms every 3.3 s; "% R ACTUATOR" and blinking red "RUPTURED" at left 312; a 300 × 62 px pressure trace: a flat line at 210 bar with a fine ripple, a spike, a drop to 55 bar and a damped wobble, scrolling continuously with a red square at its head; labels "210 BAR BEFORE" and "55 BAR AFTER" beside the two levels.
- (1102, 618): "5.1 KN. IMPACT" and "3.7° ROD OFFSET", jittering slightly every .45 s.
- Bottom left (36, 774): a 280 px mission timeline — 52 minute ticks (every 5th taller) and a red cursor at "28:44" that keeps running in real seconds, "52 MIN" at the end.

## 6. Case 02 — Hangar

One full-surface canvas `#c2`. The robot picture is reused small (150 px wide copy, plus a red-tinted copy) for the rows.

- **Three curved tiers**, each a floor line `y = base + k × ((x − W/2)/(W/2))²` (a slight smile), lit left to right one tier after another (a bright 28 px glint slides along each floor as it lights up, .32 s apart):
  - Unfit (base 20.5 % of the height, robots 12.8 % tall, k 10): 10 on the left (x 10–35.5 %) and 10 on the right (63–97 %), alpha .34. IDs RK-40 … RK-62.
  - Repairable (base 46.8 %, 20.5 % tall, k 22): 6 left (13.5–35 %), 6 right (65.5–95.5 %); their lower half (legs and cables) is overlaid with the red copy, so the broken parts glow red. IDs RK-13 … RK-33.
  - Ready (base 78 %, 29 % tall, k 40): at x 14, 23.5, 33, 66.5, 84.5, 95.5 %, alpha .8, with "RK-03 91%", "RK-11 89%", "RK-18 93%", "RK-22 88%", "RK-29 97%", "RK-34 90%" written under them.
  - Robots light up one by one (row × .32 s + index × .028 s), with a brief over-bright flash; each flickers softly on its own phase; half of them are mirrored; sizes vary ±4 %.
  - Red dashed cables (5/3 dash, marching) link each repairable robot to the nearest unfit donor above it.
- Left column: "21 UNFIT", "13 REPAIRABLE" (red), "7 READY" at tops 78, 222, 446. Top: nav "HANGAR · MISSIONS · WORKSHOP" (Hangar underlined) and on the right a "FIND A ROBOT" search (magnifier; the input opens to 74 px; typing "RK-18" and Enter brackets that robot with four red corner marks for 5 s and prints "RK-18 · ready · 93%", or "No match").
- **Centre robot**: the hologram, 86.5 % of the height, centred, n 5,600, scan every 3.2 s, revealed from .7 s. Under its feet a **ring platform**: a dashed ellipse (rx 15.5 % of the width, ry 34 px, dash 16/7, rotating), two inner ellipses, a red dashed arc segment wandering around it, and a faint light cone rising from it.
- **Swap popover** at (1052, 470): red "CABLES", "FROM RK-27 / TO RK-07", a "CONFIRM" button and "OTHER PART". A red leader line runs from the popover to the donor robot (RK-27 in the right repairable row) with a 4 px red square on it. At 4.4 s it confirms itself once (if auto is on): a red bezier (bulging 120 px up) draws from the donor to the centre robot's chest and a glowing dot travels along it in 1.3 s; on arrival the hologram flashes, the matching stat jumps to 99 in red and the percentage recounts; the popover moves on to the next part (Hands from RK-26, Arms from RK-55, Head from RK-31). OTHER PART cycles them.
- Bottom left (24, 724): **"20"** counting up from 0, "READY AFTER SWAP", red "14 PARTS, 14 DONORS" and the red **START SWAP** button (196 × 36). Clicking it turns every repairable robot ready one by one (.22 s apart: the red overlay fades and they brighten), while the tier counters move 13 → 0 and 7 → 20; the button reads "SWAPPING PARTS…" then "SWAP COMPLETE ✓" (click again to reset).
- Bottom centre (786, 680): **"96"** (average of the four stats) with "% RK-07" and ‹ › buttons that cycle four robots on the ring — RK-07 (head 98, arms 95, hands 97, cables 94), RK-12 (95/90/94/92), RK-19 (93/96/88/91), RK-24 (90/92/86/89) — and a row "98 HEAD · 95 ARMS · 97 HANDS · 94 CABLES"; numbers count up from 0 on entering.
- Bottom right (1250, 760): DEPLOY (pale) and INSPECT (dark) side by side, 34 px tall. DEPLOY briefly reads "RK-07 deployed"; INSPECT triggers a hologram glitch and reads "Scanning…".
- Hovering any robot shows a mono tooltip: "RK-26 / repairable · 61% / donor: hands".

## 7. Case 03 — Black box (simulated case "NX 214, twin-jet")

All data are keyed on seconds `s` after 09:17:00 (20 → 60). The replay starts at s = 40 and plays at 1×, so the roll reaches 36° about 6 s in; it stops 1.4 s at 60 then loops to 20.

Flight data (piecewise linear through these points):

```
N1 right 94; N1 left 88 until 24, 28 at 25, 12 from 30
hydraulic (×100 psi) 30 until 24.6, 0 at 29.2 (a small 4 blip at 45)
slats right 22; slats left 22 until 27, 0 from 32
airspeed 186@20 183@30 177@42 175@43 172@44 171@45 169@46 164@50 166@54 175@60
left stall speed 147 until 41.8, 176 from 43.2; right stall speed 147
AoA 8.6@20 9.2@30 13.8@42 14.9@43 16.2@44 17.9@45 19.4@46 22.5@50 24@60
pitch 7.2@20 10.4@42 10.6@43 10.9@44 10.2@45 8.7@46 2@50 −14@60
left roll 0 until 42.4, 2@43 8@44 21@45 36@46 37@48 38@50 50@52 64@56 74@60
right sidestick 8 until 42.5, 15@43 97@44 100 from 45
altitude 3612@20 3588@42 3590@43 3581@44 3560@45 3519@46 3437@48 3270@50 2964@52 2471@54 1730@56 840@58 0@60
```

Events: 1 at 24.0 "Left turbine bursts / N1 from 88 to 28% in 1 s"; 2 at 24.6 "Hydraulic line severed / 3,000 to 0 psi in 4.6 s"; 3 at 27.0 "Left slats retract / 22° to 0°, no warning"; 4 at 41.8 "Left wing stalls / stall speed up 147 to 176 kt"; 5 at 59.6 "Impact / 3,588 ft lost in 18 s". Cockpit voice: 26.2 "Engine one, thrust is gone", 33 "Engine failure checklist", 44.6 "It's rolling left", 49.5 "Full right stick".

- Header row (top 12): "Black box", tabs "Reconstruction (red square) · Recorders · Wreckage · Crew · Report", on the right "NX 214, twin-jet, simulated case", ghost button "Compare" and solid "Add to report" (both toggle red). Under it a full-width tick ruler (1 px every 8 px, taller every 80 px).
- **Airliner** canvas at (200, 50), 900 × 580: the hologram (n 7,800, thr .3), rotated around the centre by `−roll × .22 + (pitch − 8) × −.15` degrees. Over it, 13 dashed airflow lines stream left to right (dash 22/14, moving 90 px/s); the ones over the left wing turn red and turbulent once the stall begins (41–44). Nine small red squares tumble off the left engine. Behind it an SVG **attitude ring**, radius 300, with ticks every 2° (longer every 10° and 30°, numbers 0–90 on the upper half), a horizon line labelled "horizon", rotated by −roll; a red 9 px arc on radius 262 from the bottom grows with the roll and carries a red "36.5°" label.
- **Callouts** follow the aircraft (position = `map(u, v)` then the same rotation): numbered red boxes "1 Low-pressure turbine / three pieces, casing pierced", "2 Hydraulic line severed / 3,000 to 0 psi in 4.6 s", "3 Left slats retracted / 0°, 22° commanded", "4 Separated airflow / from nacelle to wingtip", red "Left wing lift 50% / of the right wing", and white "Right slats extended / 22°", "Right wing lift / full span", "Recorders / FDR and CVR, intact", "Cabin / 11.2 psi, no alarm" (only when the Cabin layer is on). Each appears when the replay passes its event time, with a 1 px leader line and a 6 px square on the aircraft.
- Layers row (270, 600): checkboxes Skin (picture), Structure (points), Systems (numbered callouts), Cabin (off), Airflow.
- Top left (20, 60): **roll numeral** "36°" (132 px, weight 200) and "left roll at 09:17:46.0" (the replay clock). Under it a mono table (10.5 px) of the last five seconds :42 … :46 — Airspeed, Stall L, Stall R, AoA, Pitch, Roll L, Stick R, N1 right, N1 left, Hydraul., Slats R, Slats L, Altitude — with the bad values in red, future columns faded to .18 and the current column highlighted.
- (20, 396): "Left engine / low-pressure turbine breaks in three, fragments pierce the casing" and a 232 × 146 corner-bracketed box with the engine picture, red spark lines re-randomised 9 times a second around the turbine, a pale scan line crossing it, and labels "Engine axis", red "Ø 1.7 m", "Fan", red "LP turbine".
- Right column (1104, 60), 316 wide: "Final 18 seconds" (and "altitude in ft, aircraft ×7"), a 270 px box with the terrain picture at the bottom and an SVG descent path from upper left to an impact circle; the red path draws in as s goes 42 → 60, seven small aircraft marks with altitudes (3,519 … 840) appear along it, and "Impact, 09:18:00" pulses at the end. Below (top 362): "Causal chain / evidence from the traces", the five events as rows (red number box, mono time, title + sub, a 70 × 22 mini trace — hatched red step for 1–3, white curve for 4–5), lit when reached; then "Raw frame, 13 channels, last 2 seconds" — a 316 × 50 canvas of scrolling white bit-blocks.
- **Timeline** (20, 628), 1120 × 222: labels on the left (N1 right and left, Hydraulic pressure, Slats right and left, Airspeed + "and left stall speed", Angle of attack, Roll and sidestick, Altitude, Cockpit voice at y 24, 44, 63, 86, 112, 134, 160, 182), an 880 px canvas, and the live values on the right ("94 / 12%", "0 psi", "22 / 0°", "169 kt / 176 kt", "19.4°", "36° left / 100% right", "3,519 ft", "0 to 4 kHz"). Each channel is a ±9 px band: white and red lines with 2 px dots every 2 s, red hatching between the two engines, the two slats and below the hydraulic line; a dashed stall-speed line; the voice channel is a waveform that gets louder while someone speaks, with the transcript under it (white once spoken). One-second grid, five red event markers with numbered squares on top, everything after the playhead dimmed, a mono time axis every 5 s and a white playhead with a white time chip. Drag the timeline to scrub (pauses). Transport below: ⏮ (back to 20), play/pause, ⏭ (next event) and a speed button cycling .25x, .5x, 1x, 2x, 4x.
- (1162, 628): "Damage map" — a small top-view plane in 1 px lines with the left wing hatched red, a red engine block, red numbers 1–3 and a scan line sweeping across.

## 8. Case 04 — City trace (simulated case "Target T-2208, on foot")

Time `T` runs from 0 (23:42:00, last seen) to 360 (23:48:00, now) in 6.5 s on entering; the forecast horizon is 840 (23:56).

Log of what ruled routes out: 23:42:31 camera 1204 902; 23:43:10 camera 1204 88; 23:43:41 camera 518 713; 23:43:47 camera 1730 236; 23:43:58 phone ping 611 (red); 23:44:15 camera 1712 71; 23:44:40 camera 518 205; 23:45:29 door badge 452 (red); 23:47:06 shop sensor 58 (red); then "others 719" spread evenly. Total 4,055 of 4,096, so **41 routes left** at "now".

- The **city** fills the lower part (canvas at top 140, 1440 × 716, cover-fitted, n 9,000, picture alpha .6, no sway) and drifts slowly (scale 1.02–1.05, ±10 px). Gradients darken its top, bottom and left edges so the panels stay readable.
- Header like case 03: "City trace", tabs "Manhunt · Signals · Units · Evidence · Report", "Target T-2208, on foot, simulated case", ghost "Hold units" ("Units held"), solid "Send three units" ("Three units sent ✓", which also speeds up Unit 12).
- (20, 50): "Routes still possible / 4,096 when last seen, 41 now" (the number counts down with T) and buttons Replay (T = 0, clears the log), 1x/2x/4x, Go to now.
- **Histogram** (290, 46), 1130 × 96: log₂ y-axis labelled 4,096 / 256 / 16 / 1; thin white bars every 2 s of "routes still possible" stepping down at each log event with a white line on top; after "now" (dashed line) red bars of forecast arrivals (three bumps around 23:49:40, 23:51:50, 23:53:20) that grow in as the replay ends; three white lines where units are in place (23:48:52, 23:50:41, 23:51:12); axis 23:42 … 23:56 every 2 min; a white playhead with a time chip. Notes on the right: "forecast arrivals at the three points, white line when a unit is there" and below "farthest reach at 23:56, 2,140 m on foot / 8,731,406 signals, one dot each".
- (20, 170): "What ruled them out" — the mono log table; each row slides in (red flash) when T passes its time, the total counts up.
- **On the city**: from the last-seen ring (u .45, v .72), about 52 grey routes along the street grid (two street directions, along and across the river) each end in a small "×" when their log event rules them out and fade from red to grey; nine surviving red dashed routes (marching) lead to Bridge 5 (six), the Quay junction (two) and the South square (one), with small red squares travelling along them. Over Bridge 5 a fan of 34 thin red lines rises up to 190 px ("height is time", with a "23:56 / height is time" tick label), flickering. A white ellipse rings the South square. Unit 12 is a white dot driving along a white polyline to the bridge.
- Labels pinned to the city (HTML, moved with the drift, thin leader lines): "1 Bridge 5 / 58.6% pass here" (15 px), "2 Quay junction / 13.9%", "3 South square / 4.2%", "Unit 12 in place / 57 s before the target", "Unit 12 / car, 2 min 10 s away", "Unit 18 / 69 s before", "Unit 40 / on hold", "Shop sensor / 23:47:06", "Door badge / 23:45:29", "Phone ping / 23:43:58" (each appears when T passes it), "Last seen / 23:42:00", red "41 routes left / each square is a possible position", "4,055 ruled out / cross = dead end" and a white chip "23:48 now" (reads "replay" while T < 360).
- Bottom left (20, 642): **"59%"** (178 px, weight 300) counting from 0, "of forecasts reach Bridge 5 after Unit 12 is in place".
- (470, 700), 620 wide, on a blurred black backing: "Three points stop 76.7% of forecasts by 23:56" and three columns — Bridge 5 58.6% (Unit 12, car 23:50:41; target, early 23:51:38; target, likely 23:52:14 red; margin 57 s), Quay junction 13.9% (Unit 07, on foot 23:48:52; 23:49:30; 23:50:41; 38 s), South square 4.2% (Unit 18, car 23:51:12; 23:52:21; 23:54:02; 69 s) — each with a small time bar (white unit tick, dashed wait, red hatched arrival window that grows in, red likely tick).
- (1150, 420): a 260 px **circular minimap** — a rotating close-up of the bridge area cropped from the city picture inside a circle, red crossing lines, three white lines, a dark edge, a ring of 60 ticks (thicker every 30°) slowly turning, a 13 px centre circle, labels "Bridge 5 / street level" and "Unit 12".

## 9. Phone (≤ 760 px)

No scaled surface: every module is laid out fluidly in the viewport; hide everything marked desktop-only (case tags, side tables, engine, descent, causal chain, damage map, minimap, log, header nav and buttons, popover, deploy/inspect). Point counts are halved. Always leave 56 px free at the bottom (badge zone).

- 01: integrity numeral 72 px top left, fluid readout "3.2 L / Empty in … / Leak 0.8 L/min" top right, the android between 112 px and 200 px from the bottom, the three crosshairs in percent positions (74 %/24 %, 80 %/42 %, 11 %/52 %), then "23" (104 px), "% R ACTUATOR", "RUPTURED" and the pressure trace full width.
- 02: the same three tiers with fewer robots (unfit 2 + 4, repairable 2 + 3, ready 1 + 1, labels under the two ready ones), the centre robot at half the height with a narrower ring, the tier counters at the left, "20 / READY AFTER SWAP / START SWAP" then "96 / RK-07 / ‹ › / 98 95 97 94".
- 03: "36°" 84 px, the airliner with the ring scaled to .52 and only the numbered callout 1, layer toggles, then the timeline as seven stacked 24 px rows (labels and values on small black backings), axis every 10 s, transport.
- 04: routes header with the three buttons on the right, histogram 84 px, the city between 196 px from the top and 250 px from the bottom (only the main labels), "59%" 92 px, then the Bridge 5 forecast column only.

## 10. Reduced motion

With `prefers-reduced-motion: reduce`: no boot, no auto-advance (the AUTO button starts off), no wipe (instant switch), no sway, glitch, flicker, dust, scan bar, sparks, marching dashes or grain animation. Each case is drawn once in its final state (integrity 62, fluid 3.3 L, the replay parked at s = 46 with 36° roll, the city at "now" with all labels), and is redrawn only after a click.

## 11. Performance

One `requestAnimationFrame` loop draws only the visible case (and the outgoing one during a wipe), stops when the tab is hidden, caps `dt` at 50 ms and DPR at 2. Cache element offsets and label widths on resize instead of reading layout every frame; only write `textContent` when the text changed. Target 60 fps at 1440 × 900.
