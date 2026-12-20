# Copperline Gym: scroll-driven 3D gym fly-through hero (exact recreation brief)

Build one self-contained `index.html` (HTML, CSS and vanilla JS, with no framework and no build step) for a fictional gym called **Copperline Gym**. The whole page is one pinned, full-screen hero 900vh tall. Scrolling scrubs a 6-second camera film that flies down the gym aisle under hanging signs, turns left to a squat rack, holds there, then rises to an overhead cutaway of the whole floor. UI beats (signs, a wall slogan, a glass zone card, three membership cards, two overview slides) are placed over the film. All of them are driven by **one reel-time value `T` (0–9.8 s)**, so every beat plays backwards when you scroll up.

The look is warm espresso and copper: dark timber walls, copper strip lights, an apricot accent, white flat uppercase type with a slight perspective skew, and frosted dark-copper glass cards.

---

## 1. Fonts

Both are variable latin woff2 files, self-hosted. In a standalone file, embed them as base64 data URIs.

```css
@font-face{font-family:"Montserrat";src:url(<montserrat-var.woff2>) format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:"Outfit";src:url(<outfit-var.woff2>) format("woff2");font-weight:100 900;font-display:swap}
```

Source files: the `/* latin */` woff2 listed by `https://fonts.googleapis.com/css2?family=Montserrat:wght@100..900` and by `https://fonts.googleapis.com/css2?family=Outfit:wght@100..900`.

- **Montserrat** sets every headline, sign, slogan, card title and the logo: weight 800 (signs 700), uppercase, `letter-spacing:-.01em`.
- **Outfit** sets the body, nav links, labels and buttons: 500 for links, 600 for buttons and labels, 400 for copy.
- `body{font-family:"Outfit",system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:hidden}`

## 2. Colours and units

```css
:root{
  --stage:#150B04; --wall:#311508; --wood:#774424; --copper:#C06B35; --apricot:#E8B48A; --text:#fff;
  /* UI unit: a 1440x900 design frame, contain-fit so the nav never overflows */
  --u:min(calc(100vw / 1440), calc(100vh / 900));
  /* scene unit: a 1600x900 (16:9) film frame, cover-fit exactly like the film */
  --s:max(calc(100vw / 1600), calc(100vh / 900));
  --ease:cubic-bezier(.22,1,.36,1);
}
html,body{background:var(--stage);color:#fff}
```

- Every UI size is written as `calc(N * var(--u))`, where N is the pixel size in the 1440×900 design.
- On small screens (`max-width:820px` or `max-aspect-ratio:3/4`), `--u` becomes `min(100vw/390, 100vh/844)`.

## 3. Assets (direct Higgsfield result links)

Images go through the image proxy:
`https://images.higgs.ai/?default=1&output=webp&url=<encodeURIComponent(result_url)>&w=<width>&q=85`.
The film is fetched directly; it serves `Access-Control-Allow-Origin: *`.

| Key | Result URL | Used for |
|---|---|---|
| plate | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261216_073007_fd088ed5-20f7-442a-bb2f-c7918a9896ce.png | Poster, shown until the film is decoded (2688×1520, 16:9). The long dark gym aisle with a timber ceiling and copper strip lights, cardio rows right, racks left, a black rubber runway down the middle, w=1920 |
| athletes | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261216_073050_dd53c3b9-fb22-4501-baad-2df28fde9e1d.png | 2×2 sheet for the plan cards: TL woman in a black long-sleeve top, TR man in a grey tee, BL woman in a copper zip jacket, BR man taping his wrists, w=900 |
| film | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261216_075950_92b83b6a-b2f5-4cc9-8670-b633e9ff612d.mp4 | The camera film: H.264, 1920×1080, 25 fps, 6.16 s, 154 frames. Measured motion: ease-in 0–0.6 s, fly down the aisle 0.6–2.7, turn left to the squat rack 2.5–3.6, hold 3.6–4.45, rise and pull back to the overhead cutaway 4.45–5.95, hold. Used as is, never re-encoded |

## 4. Page structure

```
.stage (fixed, inset 0, overflow hidden, bg --stage)
  #plate   div, 1600*--s by 900*--s, centred, background cover = plate
  #film    canvas 1280x720, same box, opacity 0 -> 1 (.4s) when the first frame is drawn;
           when that transition ends, hide #plate
  .vignette  top: linear-gradient(180deg, rgba(10,5,2,.55) 0, transparent 16%)
             bottom: linear-gradient(0deg, rgba(10,5,2,.45) 0, transparent 30%)
  .scene   1600x900 px layer, left/top 50%, transform-origin 0 0,
           transform: translate(-800*S px, -450*S px) scale(S), S = max(innerWidth/1600, innerHeight/900)
           (the same cover-fit as the film, so scene x/y line up with film pixels)
    #signA  "Copperline" + <small>Performance</small>
    #signB  "Earn<br>every rep."
    #wall   "Every<br>rep."
    #zone   glass card
    #plans  three glass plan cards
header.nav (fixed, z 20)
#hero   (fixed, bottom-left)  h1: Stronger / starts / here.
#over   (fixed, centred)  #s1 and #s2 slides
#arrows (fixed, vertical middle; beside the dots in portrait), #dots (fixed, bottom centre), button.dot (fixed, bottom-right)
#track  900vh tall (the only thing that scrolls)
```

## 5. Nav (height 90u, padding 0 26u 0 46u, flex, align centre)

- Logo: Montserrat 800 uppercase, 29u, line-height .88. "COPPERLINE" in white, with "GYM" below it on its own line in `--apricot`.
- Links (margin-left 60u, gap 40u, Outfit 500, 17u, white): Home, Training ▾, Zones ▾, Coaches, Membership ▾, Visit ▾. The caret is an 11u chevron SVG (`M2.5 4.5 6 8l3.5-3.5`, stroke 1.8).
- Right side (margin-left auto, gap 40u):
  - "Login" text;
  - a 26u search icon (circle r 7 plus a handle line, stroke 2);
  - the **Start Free Trial** pill: 46u high, padding 0 26u, Outfit 600, 18u, background `--apricot`, text `#2a1406`, radius 999px.
- Small screens: nav height 70u, logo 20u. Links, Login and search are hidden. The pill becomes 38u high at 14u.
- Bottom-right `.dot`: a 32u apricot circle at right 26u, bottom 27u (26u at 16u/18u on small screens). It is the "next scene" button: a click scrolls smoothly to the next of T = 0, 5.2, 7.15, 8.65, 9.8, and from the last one back to 0.

## 6. Hero headline (screen space)

- Position: `position:fixed; left:40u; bottom:40u; transform-origin:0 100%`.
- h1: Montserrat 800 uppercase, 84u, line-height .92. One word per line: STRONGER / STARTS / HERE.
- **Flat type with a slight skew, not 3D:** `transform: perspective(1400u) rotateY(16deg) rotateZ(-3deg); transform-origin:0 100%`.
- Small screens: left 18u, bottom 70u, font size 52u.
- **Exit:** as the camera sets off, the headline grows, slides out to the left, blurs and fades. It is gone by T = 1.15:

```js
h = lin(T, .35, 1.15)
show(hero, 1 - h^3, `translate(${-100*h*h}u, ${40*h*h}u) scale(${1 + .3*h*h})`, 14*h^3 u)   // u = the --u unit, resolved to px
```

## 7. Scene beats (all in 1600×900 scene pixels)

Helpers:

```js
clamp(v,a=0,b=1); lin(t,a,b) = clamp((t-a)/(b-a)); mix(a,b,t)
easeOut(x)=1-(1-x)^3; easeIn(x)=x^3; easeIO(x)= x<.5 ? 4x^3 : 1-(-2x+2)^3/2
show(el, opacity, transform, blurPx)   // sets opacity, visibility (hidden below .01), filter blur, transform
```

**Visible-frame clamp.** On tall screens the 16:9 frame is cropped at the sides. To keep cards on screen:

```js
VW = innerWidth/S; VX0 = 800 - VW/2; narrow = VW < 760;
fx(x, w, pad=24) = min(max(x, VX0+pad), VX0+VW-w-pad)
```

### 7.1 Hanging signs (perspective fly-past)

- Vanishing point: `VP.y = 455`; `VP.x = aisleX(f)`, read from the film so that the signs stay attached to the aisle.
- `f = filmTime(T)*25` is the film position in frames that the canvas is showing (sections 9 and 10).
- `q` is the fraction of the distance travelled: 0 is far away, about .93 is passing over the camera.
- As the camera turns left, the end of the aisle pans right. `aisleX(f)` interpolates linearly between these measured `[frame, x]` pairs, and holds the first or last value outside them. Do not replace it with an easing: the signs would drift away from the aisle.

```js
table(pts)(f)   // piecewise-linear interpolation, clamped at both ends
aisleX = table([[44,800],[46,808],[48,817],[50,822],[51,828],[52,835],[53,843],[54,852],[55,864],[56,877],[57,892],
  [58,908],[59,927],[60,948],[61,973],[62,1033],[63,1069],[64,1110],[65,1155],[66,1205],[67,1261],[68,1325],[69,1392],
  [70,1471],[71,1551],[72,1643],[73,1737],[74,1737],[75,1836],[76,1937],[78,2140],[84,2700]])
```

```js
placeSign(el, q, off, basePx, fadeIn):
  s = 1 / max(.06, 1-q)
  x = aisleX(f) + off.x*s;  y = VP.y + off.y*s
  blur = max(0, s-2.6)*1.6
  op = clamp(fadeIn) * (1 - lin(s, 3.4, 5.2))     // fades out as it reaches the nav
  font-size = basePx; transform = translate(x,y) translate(-50%,-50%) scale(s); filter blur(blur/s)
```

- Sign style: Montserrat 700 uppercase, white, centred, nowrap. `small` is .34em, letter-spacing .34em, weight 600, `display:block`, margin-top .25em, opacity .9.
- **Sign A:** `placeSign(signA, easeIn(lin(T,0,1.65))*.93, {x:0,y:-70}, 34, 1)`. It is visible from the first frame, hanging at the end of the aisle, and passes overhead about 1.6 s in.
- **Sign B:** `placeSign(signB, mix(-1.4, .93, easeIn(lin(T,1.5,3.4))), {x:0,y:-60}, 30, lin(T,1.5,1.9))`. It fades in deep in the aisle at 1.5 s, grows as the camera turns, and leaves with the aisle past the right edge at about 3.3 s, before the wall slogan appears.

### 7.2 Wall slogan "EVERY REP." (on the timber wall right of the rack)

```js
wIn = easeOut(lin(T,3.3,4.2)); wOut = easeIn(lin(T,6.0,6.6))
show(wall, wIn*(1-wOut)*.92,
  `translateX(${-wOut*420}px) ${onWall(f, fx(1040, wall.offsetWidth), 175, wall.offsetWidth)}`,
  (1-wIn)*6 + wOut*8)
```

Style: Montserrat 800 uppercase, 78px, line-height .9, `rgba(255,255,255,.88)`, nowrap, `transform-origin:0 0`.

The slogan is painted on the wall: it starts small at about x 700, then moves right and grows with the timber as the camera arrives, and its right side recedes. `onWall` gets this from the two ends of the copper strip on that wall, measured in the film (`lx,ly` left end, `rx,ry` right end, same `table` helper, frames on the left):

```js
lx = table([[66,504],[67,500],[68,498],[69,496],[70,497],[71,499],[72,506],[73,514],[74,514],[75,521],[76,530],[77,535],
  [78,541],[79,545],[80,549],[81,551],[82,552.5],[84,554],[86,554],[88,551],[90,548],[92,544],[94,540],[96,534.5],[98,528.5],[100,525],[104,513],[108,500]])
ly = table([[66,305],[67,293],[68,280],[69,268],[70,257],[71,247],[72,236],[73,225],[74,225],[75,216.5],[76,207],[77,198.5],
  [78,191],[79,184.5],[80,179],[82,171],[84,163.5],[86,157],[88,151.5],[90,149],[92,148],[96,147],[100,146.5],[108,146]])
rx = table([[66,679],[67,697],[68,718],[69,742],[70,769],[71,797],[72,827],[73,862],[74,862],[75,892],[76,921],[77,952],
  [78,979],[79,1004],[80,1029],[81,1050],[82,1069],[83,1086],[84,1101],[85,1113],[86,1126],[87,1138],[88,1146],[90,1152],[94,1153],
  [96,1150.5],[98,1147.5],[100,1145],[104,1137],[108,1130]])
ry = table([[66,353],[67,347],[68,342],[69,336],[70,329.5],[71,322],[72,314],[73,305.5],[74,305.5],[75,298],[76,291],[77,284],
  [78,277],[79,271],[80,264.5],[81,258.5],[82,253],[83,248],[84,243],[85,239],[86,235],[88,226.5],[90,223],[92,221.8],[96,220.3],[100,219.8],[108,218]])

HORIZON = 460
plane(f): wl = 1/(HORIZON-ly(f)); wr = 1/(HORIZON-ry(f))
          return {A: lx(f)*wl, B: rx(f)*wr - lx(f)*wl, C: wl, D: wr-wl}
ref = plane(91)                                  // the camera has arrived

onWall(f, x, y, w):                              // x, y, w: top-left corner and width of the text at frame 91
  at(X) = (X*ref.C - ref.A) / (ref.B - X*ref.D)
  u0 = at(x);  wc = ref.C + ref.D*at(x + w/2)
  ku = wc*wc / (ref.B*ref.C - ref.A*ref.D);  kh = wc
  h0 = (HORIZON - y) * (ref.C + ref.D*u0)
  p = plane(f);  t = p.C + p.D*u0
  m = [p.B*ku, HORIZON*p.D*ku, 0, p.D*ku,   0, kh, 0, 0,   0, 0, t, 0,   p.A + p.B*u0, HORIZON*t - h0, 0, t]
  return `matrix3d(${m.map(v => v/t)})`
```

### 7.3 Glass zone card (left of the rack)

- `.glass` style:
  - `background:linear-gradient(160deg,rgba(60,32,16,.55),rgba(22,11,5,.62))`
  - `border:1px solid rgba(232,180,138,.28)`
  - `backdrop-filter:blur(14px) saturate(1.2)`
  - `border-radius:16px`
  - `box-shadow:0 30px 60px rgba(0,0,0,.35)`
- Card: 330px wide, padding 26px 26px 24px, transform-origin 0 50%.
- Content:
  - h3: "STRENGTH<br>ZONE", Montserrat 800, 30px, line-height 1.02.
  - p: "Racks, platforms and certified coaches on the floor every hour." 14px/1.45, white at 78%.
  - A collapsed `.more` row (`display:grid; grid-template-rows:0fr → 1fr`, .45s `--ease`) holding the label "START A PROGRAM": 12px, letter-spacing .16em, apricot, weight 600.
  - Buttons: an apricot "Explore" pill (38px high, padding 0 18px, 14px), then a hidden "Book a Coach" outline pill (transparent, 1px white border at 70%).
- **Hover:** `.open` expands `.more` and shows "Book a Coach".

```js
zIn = easeOut(lin(T,3.95,4.3)); zOut = lin(T,5.9,6.2)
show(zone, zIn*(1-zOut),
  `translate(${fx(170,330) - zOut*160}px, ${narrow ? 390 : 330}px) perspective(1000px) rotateY(16deg) scale(${.94+.06*zIn})`,
  (1-zIn)*10 + zOut*12)
pointer-events only while zIn*(1-zOut) > .5
```

### 7.4 Membership cards (a receding fan over the rack)

- `#plans`: flex, `align-items:flex-end`, gap 0, perspective 1200px.
- Each `.plan.glass`:
  - 240px wide, `margin-right:-14px`, padding 14px 14px 16px, transform-origin 50% 100%, transition transform .5s `--ease`.
  - Photo `.ph`: 150px high, radius 10px, `background-image:var(--ath)`, `background-size:200% 200%`.
  - h4: Montserrat 800, 22px.
  - `.sub`: 11px, letter-spacing .14em, apricot, 600.
  - p: 12.5px/1.45, white at 75%.
  - Pill: 100% wide, 36px high, 13px.
- Cards:
  - **Core:** photo pos `0 0`, "Gym floor access", "Every zone, open early till late.", apricot "Choose Core".
  - **Pro:** photo pos `100% 0`, "Classes and gym", "All classes plus the full gym floor.", outline "Start Free Trial".
  - **Elite:** photo pos `0 100%`, "Unlimited access", "Coaching, recovery and every class, any time you like.", apricot "Start Free Trial". z-index 2.
- **Elite hover** (`.lift`): `transform:perspective(1200px) rotateY(-6deg) translateY(-20px) scale(1.4) !important; transform-origin:30% 100%`. Remove `.lift` when T leaves 6.4–7.4.

```js
pOut = easeIn(lin(T,7.25,7.85))
pw = tight ? 440 : 692;  pfit = min(1, (VW-100)/pw)        // tight = VW < 560 -> .plan margin-right:-150px, Pro z-index 1
plans.transform = `translate(${fx(250, pw*pfit, 20) - pOut*40}px, ${250 + pOut*60 + (1-pfit)*120}px) scale(${pfit*(1-pOut*.45)})`, origin 0 100%
for i, t0 in [6.15, 6.35, 6.75]:
  k = easeOut(lin(T,t0,t0+.3)); sc = [.78,.89,1][i]
  show(card_i, k*(1-lin(T,7.4,7.68)), `perspective(1200px) rotateY(-16deg) translateY(${(1-k)*30}px) scale(${sc})`, (1-k)*12)
#plans pointer-events only while 6.4 < T < 7.4
```

## 8. Overview slides (screen space, over the overhead cutaway)

- `#over`: fixed, centred, `transform:translate(-50%,-46%)`, width 1000u (360u on small screens), text centred, pointer-events none.
- Each slide is absolutely positioned at `top:50%; transform:translateY(-50%)`.
- **s1:**
  - h2 "OUTWORK<br>YESTERDAY.": Montserrat 800, 92u (50u on small screens), line-height .94, `text-shadow:0 4px 30px rgba(0,0,0,.45)`.
  - Outline pill "Start your free trial": `rgba(20,10,4,.25)` fill, 1px white border at 80%, 48u high, 17u, margin-top 30u.
- **s2:**
  - Lead "See every zone before<br>your very first visit.": Outfit 500, 30u (19u on small screens).
  - "BOOK A FREE TOUR": Montserrat 800, 64u (34u on small screens), margin-top 18u.
  - Apricot "Start Free Trial" pill.
- **Arrows:** 44u circles (36u on small screens) at left and right 30u, vertical centre. 1px border white at 55%, fill `rgba(20,10,4,.35)`, chevron SVGs. In portrait (`max-aspect-ratio:3/4`) the headline fills the width, so the arrows move down beside the dots: 40u circles at bottom 18u, with left and right `calc(50% - 92u)`, and the dots at bottom 36u. Next and prev set `slideManual` to 1 or 0.
- **Dots:** 2 bars at bottom 34u, gap 8u. Each bar is 10u×3u, white at 40%; the active one is 30u wide and solid white (transition .4s).

```js
oIn = easeOut(lin(T,7.7,8.1)); autoSlide = lin(T,8.85,9.3)
if (T < 8.8) slideManual = null
slideMix += (goal - slideMix) * (slideManual===null ? 1 : .12)   // goal = slideManual ?? autoSlide
a = 1 - lin(sm, 0, .54); b = lin(sm, .47, 1)                 // one headline leaves before the other arrives
show(s1, oIn*a, `translateY(-50%) scale(${1.25-.25*oIn})`, (1-oIn)*14 + (1-a)*10)
show(s2, oIn*b, 'translateY(-50%)', (1-b)*10)
arrows opacity = lin(T,8.75,9.0); dots opacity = oIn; active dot = sm >= .5
```

## 9. Scroll → reel time → film time

```js
target = scrollY / (scrollHeight - innerHeight)        // passive scroll listener
p += (target - p) * (1 - exp(-dt*7))                   // in rAF, dt capped at .05 s (reduced motion: p = target)
T = p * 9.8
```

The reel time maps to film time piecewise-linearly. Both card stops play while the film holds at the rack:

```js
const KEYS = [[0,0],[4.3,3.62],[6.0,3.95],[7.0,4.3],[7.6,4.45],[8.6,5.96],[9.8,6.12]];
```

The resulting reel structure:

| Reel time (s) | What happens |
|---|---|
| 0–4.3 | Fly down the aisle |
| 4.3–6.0 | Zone card |
| 6.0–7.0 | Plans arrive |
| 7.0–7.6 | Elite moment |
| 7.6–8.6 | Rise to overhead |
| 8.6–9.8 | Overview slides |

## 10. Film scrubbing (frame-exact, both directions)

Video `currentTime` seeking is too slow for scrubbing, so decode every frame once in a Blob worker:

1. In the worker: `importScripts('https://cdn.jsdelivr.net/npm/mp4box@0.5.2/dist/mp4box.all.min.js')`, then fetch the mp4 as an ArrayBuffer and demux it with MP4Box (`setExtractionOptions(track, null, {nbSamples:1e6})`).
2. Build the `avcC` description: write the box to a DataStream and take the bytes from offset 8.
3. Configure a `VideoDecoder` and decode every sample as `EncodedVideoChunk`, key or delta by `is_sync`.
4. For each output frame, draw it onto a 1280×720 `OffscreenCanvas`, run `convertToBlob({type:'image/jpeg', quality:.86})`, and `postMessage({i, blob})`. Send `{meta, n, fps}` first and `{done}` at the end.

On the main thread:

- Keep `frames[i] = blob`.
- Turn blobs into `ImageBitmap`s on demand, in an LRU of 36. Evict the bitmap farthest from the current frame and `close()` it.
- Each frame, at `x = filmTime*fps`, request frames `i0-2 … i0+6` in the scroll direction.
- Draw `b0`, then draw `b1` on top at `globalAlpha = x - i0`. This blends neighbouring frames so slow scrolls stay smooth.
- Skip the draw when the `i0:alpha` key hasn't changed.
- If `VideoDecoder` is missing, leave the plate visible.

## 11. Reduced motion and responsive

- `prefers-reduced-motion`: `*{transition:none !important}` and `p = target`, with no smoothing.
- Check at 1440×900, 768×1024 and 390×844 that every card stays fully on screen. The `fx` clamp, `pfit` scaling and the `tight` fan handle tall screens. On narrow screens the zone card drops to y 390 so it clears the wall slogan.
