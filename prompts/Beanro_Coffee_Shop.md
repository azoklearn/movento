## Beanro Coffee Shop Prompt

Build a **single-page landing** for **Beanro**, a warm, playful specialty cold-coffee café. The look is **cream paper + chocolate brown + hot orange**: huge ultra-wide display capitals (Boldonse), condensed poster labels (Bayon), rounded cream cards, tilted orange tags, a real-time **3D iced-latte cup** sitting on a coffee-splash image in the hero, a **scroll-scrubbed video that grows** from a small pill to full width, marquees, tabs and an accordion.

Page title: `Beanro — Coffee Shop Template`
Meta description: `Beanro is a modern coffee shop template crafted for cafés, roasteries, and specialty coffee brands. Showcase your menu, locations, blog, and reservations with a clean design, smooth experience, and fully responsive layout.`
Favicon: `https://framerusercontent.com/images/xMGe8omKIRzt5yQbpmXd5CcRuY.png`

All copy is in **English** and must be used verbatim (respect the curly `’` and em dashes `—` exactly as written below).

---

### Stack

- **Vanilla HTML5 + CSS + JavaScript**: `index.html`, `css/style.css`, `js/main.js` (classic script, interactions) and `js/hero-cup.js` (ES module, 3D cup). No framework, no build step.
- **three.js 0.169.0** from jsDelivr, mapped with an import map, only for the hero cup:
  ```html
  <script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js" } }</script>
  ```
  Addons (import by full URL):
  - `https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/loaders/GLTFLoader.js`
  - `https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/loaders/DRACOLoader.js`
  - `https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/controls/OrbitControls.js`
  - `https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/environments/RoomEnvironment.js`
  - (GLTFLoader pulls `https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/utils/BufferGeometryUtils.js` itself)
  - Draco decoder path: `https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/libs/draco/gltf/` (`draco_wasm_wrapper.js` + `draco_decoder.wasm`)
- Everything else is plain CSS transitions/keyframes + `IntersectionObserver` + `requestAnimationFrame`. No GSAP, no Framer runtime, no analytics, no "Made in Framer" badge.
- Breakpoints (same as the original): **desktop ≥ 1440px**, **tablet 810–1439px** (`@media (max-width: 1439.98px)`), **phone < 810px** (`@media (max-width: 809.98px)`).

---

### Fonts

Load the four Google Fonts with `@font-face` rules pointing at their hosted latin woff2 files (with `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` and a `<link rel="preload" as="font" type="font/woff2" crossorigin>` for Boldonse and Bayon):

```css
@font-face { font-family: "Boldonse"; font-weight: 400; font-display: swap;
  src: url("https://fonts.gstatic.com/s/boldonse/v1/ZgNQjPxGPbbJUZemjB37jGA.woff2") format("woff2"); }
@font-face { font-family: "Bayon"; font-weight: 400; font-display: swap;
  src: url("https://fonts.gstatic.com/s/bayon/v36/9XUrlJNmn0LPFm-uMBc.woff2") format("woff2"); }
@font-face { font-family: "Manrope"; font-weight: 200 800; font-display: swap;   /* variable */
  src: url("https://fonts.gstatic.com/s/manrope/v23/xn7gYHE41ni1AdIRggexSg.woff2") format("woff2"); }
@font-face { font-family: "Inter Tight"; font-weight: 600; font-display: swap;
  src: url("https://fonts.gstatic.com/s/intertight/v9/NGSnv5HMAFg6IuGlBNMjxJEL2VmU3NS7Z2mj0QiaWy5S.woff2") format("woff2"); }
```

- **Display** — `"Boldonse", "Arial Black", sans-serif`, weight 400, always UPPERCASE. Hero title, big section titles, About sentence, Chill-up block, CTA pills, footer ticker.
- **Label** — `"Bayon", "Arial Narrow", sans-serif`, weight 400, UPPERCASE. Buttons, card titles, prices, ratings, eyebrow, FAQ questions, testimonial quotes, footer links.
- **Body** — `"Manrope", system-ui, sans-serif`, 500 for paragraphs, 600 for supporting lines, 700 for nav links and chips. Body base: 18px / 1.5.
- Inter Tight 600 is loaded as in the original but is not needed for any visible block.

---

### Colours

```css
:root {
  --cream:   #F9EEDC;  /* page background */
  --cream-2: #FCF7EE;  /* nav bar, cards, panels, light text on dark */
  --orange:  #FF8342;  /* primary buttons, eyebrow, stars, links, tags */
  --brown:   #7D2C0F;  /* main text, announcement bar, chill box, footer */
  --rust:    #AF4F28;  /* nav links, supporting text, paragraphs */
  --cocoa:   #664237;  /* tabs text / active tab */
  --peach:   #FFEFD5;  /* announcement text, active tab text, chip text */
  --yellow:  #FED16A;  /* chip */
  --green:   #485F4E;  /* chip */

  --display: "Boldonse", "Arial Black", sans-serif;
  --label:   "Bayon", "Arial Narrow", sans-serif;
  --body:    "Manrope", system-ui, sans-serif;

  --gutter: 60px;                                   /* 40px tablet, 20px phone */
  --wrap: min(1320px, calc(100% - 2 * var(--gutter)));
  --sec-gap: 160px;                                 /* 140px tablet, 80px phone */
  --ease: cubic-bezier(.3,.7,.4,1);                 /* used for every reveal */
}
body { background: var(--cream); color: var(--brown); font-family: var(--body); font-size: 18px; line-height: 1.5; overflow-x: hidden; -webkit-font-smoothing: antialiased; }
```

---

### Page background (grid lines)

Behind everything, an absolutely positioned full-page image (`position:absolute; inset:0; z-index:-1; width:100%; height:100%; object-fit:cover; pointer-events:none`):

`https://framerusercontent.com/images/yFMiL0dAy524jepy7ESdyoUZMk.svg`

It is a 1440 × 10612 cream (`#F9F0E1`) sheet with **five thin vertical lines** (1.5px, 10% opacity, `#7D2C0F` gradient fading out toward the bottom) at x = 199, 459, 719, 979, 1239 — the faint column guides visible behind the hero and all sections.

---

### Shared type presets

```css
.title-lg   { font-family: var(--display); font-size: 48px; line-height: 1.5; letter-spacing: -2px; text-transform: uppercase; color: var(--brown); }
.supporting { font-family: var(--body); font-weight: 600; font-size: 18px; line-height: 1.3; text-transform: uppercase; color: var(--rust); }
.eyebrow    { font-family: var(--label); font-size: 26px; line-height: 1.2; letter-spacing: -0.5px; color: var(--orange); text-transform: uppercase; text-align: center; }
```

**Split head** (used by Explore, Testimonials, FAQ): a flex row, `justify-content: space-between; align-items: flex-end; gap: 40px`; the `.title-lg` is max 486px wide, the `.supporting` paragraph max 350px (400px in the wide variants). On phone it stacks (`flex-direction: column; align-items: flex-start; gap: 24px`).

---

### Buttons

**Primary button** (`.btn.btn--primary`) — "Order Now", "Learn more about us":
- `display:inline-flex; height:60px; padding:0 36px; border-radius:64px; background:#FF8342; color:#fff; overflow:hidden; isolation:isolate;` Bayon 24px, line-height 20px, letter-spacing -0.5px, uppercase, nowrap. The two "Order Now" buttons are 166px wide.
- **Filler hover:** a `::before` bar pinned to the bottom (`left:0; right:0; bottom:0; height:6px; background:#7D2C0F; border-radius:30px; z-index:-1`) that grows to `height:100%; border-radius:64px` on hover/focus — `transition: height .45s cubic-bezier(.44,0,.2,1)`. So the button always shows a thin brown underline strip that floods the whole pill on hover.
- **Rolling letters:** JS splits the label into one `<span>` per character inside a 20px-tall `overflow:hidden` wrapper; each char has an `::after` copy (`content: attr(data-ch)`) placed at `top:100%`. On hover every char `translateY(-100%)` with `transition: transform .45s cubic-bezier(.44,0,.2,1)` and a stagger of `i × 0.018s`. Spaces become a 0.28em spacer. Keep `aria-label` = original text.

**Secondary button** (`.btn-sec`) — "Get This Brew" inside product cards:
- Bayon 20px / 24px, uppercase, `color:#FF8342`, gap 6px, followed by a 16px right arrow (orange `#FF8342`, a standard "arrow → with rounded stroke" icon, viewBox 0 0 16 16).
- Text is a 24px `overflow:hidden` stack of two copies of the label; the arrow box holds two arrows, the second parked at `translateX(-100%)`.
- On **card hover**: the text stack slides `translateY(-100%)` (second copy rolls in), the first arrow slides out `translateX(100%)` while the second slides in to `0`. `.4s cubic-bezier(.44,0,.2,1)`.

---

## Section 0 — Fixed header (announcement bar + nav)

`<header>` is `position:fixed; top:0; left:0; right:0; z-index:50`. Total height on desktop ≈ 143px (47 + 96).

### 0a. Announcement bar
- `background:#7D2C0F; color:#FFEFD5; min-height:47px; padding:10px 60px;` content centred.
- Row with gap 6px: a small coffee-bean image 26×24 — `https://framerusercontent.com/images/Yl9i2UZYRcEo4BLFiUCCuw7T5g.png?width=104&height=96` — then the text (Manrope 500, 18px / 27px, uppercase, centred):
  > Experience the perfect balance of flavor, warmth, and comfort in every sip — **Explore Our Menu**
  "Explore Our Menu" is a link to `#menu`, colour `#FF8342`, underlined (`text-underline-offset: 2px`).
- Close button absolutely positioned `right:40px`, vertically centred, 20×20: an "×" drawn with two round-capped 2px strokes in `#F9EEDC` (`M4.164 4.167 15.83 15.833` and `M4.17 15.833 15.836 4.167`, viewBox 0 0 20 20).
- Clicking × stores the bar height in `--announce-h` and adds `.no-announce` to the header → the bar slides up with `margin-top: calc(-1 * var(--announce-h)); transition: margin-top .4s ease;` and the nav rides up to the top.
- Tablet: text `font-size: clamp(13px, 1.25vw, 18px)`. Phone: `min-height:92px; padding:10px 20px;` bean and × hidden, text 16px / 24px (wraps on 3–4 lines).

### 0b. Nav bar
- `height:96px; padding:0 82px; background:#FCF7EE; display:flex; align-items:center; justify-content:space-between; position:relative`. (Tablet padding 0 40px.)
- **Left links** (block 260px wide, gap 20px): `About` → `#about`, `Blog` → `#blog`, `Menu` → `#menu`. Manrope 700, 16px / 24px, uppercase, `color:#AF4F28`, hover `#FF8342` (.2s).
- **Centre logo** absolutely centred (`left:50%; top:32px; translateX(-50%)`), 170×32, link to top:
  `https://framerusercontent.com/images/rOpPYjItbog20HVbNmRWXDw8.svg` (two-tone coffee-bean mark in `#FF8342` / `#AF4F29` + "BEANRO" wordmark in `#664237`).
- **Right:** primary button `Order Now` (166px wide) → `#order`.

### 0c. Mobile nav (< 810px)
- Nav height 84px, padding 0 20px; links and Order button hidden; logo becomes static (left).
- Hamburger on the right: 44×44, `border-radius:12px; background:#FF8342`, two white bars 20×2 (radius 2px) with gap 6px. When open they form an ×: first `translateY(4px) rotate(45deg)`, second `translateY(-4px) rotate(-45deg)` (.3s). Toggle `aria-expanded` and label "Open menu"/"Close menu".
- Dropdown panel directly under the nav, `background:#FCF7EE; padding:8px 20px 28px; display:flex; flex-direction:column; align-items:flex-start; gap:18px; box-shadow: 0 20px 30px -20px rgba(125,44,15,.25)`. Items: `About`, `Blog`, `Menu` (Bayon 32px / 1.1, uppercase, `#7D2C0F`) and an `Order Now` primary button (`margin-top:6px`).
- Reveal: `clip-path: inset(0 0 100% 0); visibility:hidden` → open `clip-path: inset(0 0 0 0); visibility:visible` with `transition: clip-path .45s var(--ease)`. Clicking any link closes it.

---

## Section 1 — Hero (`#hero`)

- Desktop: `position:relative; height:898px; padding-top:230px; overflow:hidden`. Tablet/phone: `height:auto; padding-top: header height + 70px` (phone: 200px).
- **Title** `<h1>` (z-index 2), two lines, centred: Boldonse 70px, line-height 105px, letter-spacing -4px, uppercase, `#7D2C0F`:
  ```
  Freshly Brewed
  Moments Start Here
  ```
  Each word is its own inline-block span. Tablet: `font-size: clamp(44px, 4.86vw, 70px); line-height:1.5; letter-spacing:-3px`. Phone: 36px / 54px, letter-spacing -2px, padding 0 20px (wraps to 3–4 lines).
- **Splash image** (z-index 1): a `<figure>` absolutely anchored to the bottom centre (`left:50%; bottom:0; width:1072px; max-width:calc(100% - 40px); translateX(-50%)`), image `width:100%; height:auto`:
  `https://framerusercontent.com/images/snawRh3kduwUM969MzVgQuJ8JM.png?scale-down-to=2048` (2048 × 856, transparent PNG: two big coffee-and-milk splashes flying left and right with droplets — the cup is NOT in the image, it is the 3D model). Tablet/phone: the figure becomes `position:relative; margin:0 auto` below the title; phone `width: calc(100% - 40px)`.

### 1a. 3D cup (overlay on the splash)
- A `<div id="cup3d" role="img" aria-label="3D iced latte cup, drag to rotate">` positioned inside the figure: `position:absolute; z-index:2; left:5.13%; top:0; width:89.74%; aspect-ratio: 962 / 888; margin-top:-17.82%; cursor:grab` (`:active` → grabbing). Phone: `left:0; width:100%; aspect-ratio: 350 / 233; margin-top:-2.86%`. The canvas fills it (`width/height:100%`).
- The cup sits in the gap between the two splashes and overlaps the bottom of the title, exactly like a clear plastic iced-latte cup standing in the splash.
- **Model:** `https://3drop-assets.framercoder.com/bfc790a0-31ac-4f94-8ed6-0a2c1a6d2682/993fc949-f772-457a-a76d-359ed42a1984.glb` (Draco-compressed — use `GLTFLoader` + `DRACOLoader` with the jsDelivr decoder path above).
- **Settings (recreate the Framer "3D Space" component exactly):**
  ```js
  renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);                 // transparent canvas

  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;                   // studio env at 0.75
  scene.add(new THREE.AmbientLight(0xffffff, 1));      // white base light

  camera = new THREE.PerspectiveCamera(80, aspect, 0.1, 200);
  camera.position.set(0, 2, 15);
  camera.zoom = 2.5;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.5;
  controls.minPolarAngle = 0; controls.maxPolarAngle = Math.PI;
  controls.target.set(0, 0, 0);
  renderer.domElement.style.touchAction = 'pan-y pinch-zoom';   // page still scrolls on touch

  model.scale.setScalar(5.99);
  ```
- **Contact shadow:** a 6.5 × 6.5 plane, rotated `-π/2` on X, at `y = -3.5`, `MeshBasicMaterial` with a radial-gradient canvas texture (black centre → 55% at 0.45 → transparent edge), `transparent:true; opacity:0.25; depthWrite:false`.
- Resize with a `ResizeObserver` on the host (update aspect + projection). Render loop runs only while the host is intersecting the viewport and the tab is visible.
- **Entrance:** host starts `opacity:0; transform:translateY(150px)`, and when the GLB has loaded gets `.is-ready` → `opacity:1; transform:none` (`transition: opacity 1s .3s, transform 1.2s .3s var(--ease)`). If WebGL or loading fails, leave the splash image alone.

### 1b. Hero entrance animation
- On load (double rAF) the hero gets `.is-in`.
- Words: from `opacity:0; translateY(60%); filter:blur(6px)` to normal, `transition: .8s` (transform uses `var(--ease)`), stagger `0.08s + i × 0.09s` across the 5 words.
- Splash image: from `opacity:0; translateY(80px)` → normal, `opacity 1s .35s, transform 1.2s .35s var(--ease)`.

---

## Section 2 — About (`#about`)

- Container `width: min(1145px, 100% - 2·gutter); margin: 160px auto 0` (section gap).
- Eyebrow `<h5>`: `About Beanro`.
- Paragraph as `<h2>` (`margin-top:60px`), Boldonse 48px / 72px, letter-spacing -2px, uppercase, centred, `#7D2C0F`, with **two inline images** set into the text flow:

  > At Beanro, we believe coffee **[cup pill]** is more than a drink — it’s an experience. sourcing **[bean]** premium beans to perfecting each brew

  (keep the lowercase "sourcing" after the full stop — it is that way on the live site.)
  - **Cup pill:** inline-block, `vertical-align:middle; margin-top:-10px`, a white (`#fff`) pill 133×62, `border-radius:1000px`, with a coffee-cup image 79×121 anchored bottom-centre so the cup pops out above the pill:
    `https://framerusercontent.com/images/mAJ49eFrnsg4sH11nksIz5FP0.png`
  - **Bean:** inline-block 74×60, `vertical-align:middle; margin-top:-10px`:
    `https://framerusercontent.com/images/tY8YxgotM6gMQRc5vO5l6zlamE.png`
  - **Magnetic hover** (only on `(hover: hover)` devices): on mousemove each inline image translates toward the cursor by `0.35 ×` the offset from its centre; on mouseleave it returns. `transition: transform .35s var(--ease)`.
- Tablet: `font-size: clamp(32px, 3.33vw, 48px); line-height:1.5`. Phone: eyebrow 22px; text `margin-top:20px`, 24px / 36px; pill 86×40 with a 45×69 cup; bean 46×36; image `margin-top:-6px`.

---

## Section 3 — Explore / Menu (`#menu`)

- `width: var(--wrap); margin-top: 160px`. Inner panel: `background:#FCF7EE; border-radius:32px; padding:80px 60px` (tablet 60px 40px; phone `border-radius:20px; padding:40px 20px 20px`).
- Split head: title `Explore Our` / `Signature Brews` (line break after "Our") · supporting text `A selection of favorites crafted to delight every coffee lover.`
- **Tabs** (`margin-top:80px`, flex-wrap, gap 8px; phone margin-top 40px, gap 12px). Three pill buttons, `role="tab"`:
  `Signature Brews` (active) · `Cold Brew` · `Frappuccino`
  - `height:47px; padding:0 16px; border-radius:100px; background:#F9EEDC; color:#664237;` Manrope 500, 16px / 27.2px, uppercase. Hover background `#F3E2C6`. Active: `background:#664237; color:#FFEFD5`. `transition: background-color .3s, color .3s`.
- **Product grid** (`margin-top:40px`): `grid-template-columns: repeat(3, 1fr); gap: 25px 24px` (phone: 1 column, gap 24px).
- **Product card** (`<a href="#order">`): `background:#F9EEDC; border-radius:24px; padding:24px; display:flex; flex-direction:column; align-items:center` (phone radius 20px).
  1. **Rating** top-right (`align-self:flex-end`): Bayon 20px / 24px, e.g. `4.8` + a 20px orange star (solid five-point star, `#FF8342`), gap 2px (phone 18px).
  2. **Image** 236×333 (`margin-top:30px`, `object-fit:contain`); tablet keeps the 236/333 ratio; phone 162×228. Hover: `transform: scale(1.05) rotate(-2deg)`, `.5s var(--ease)`.
  3. **Name** `<h4>` (`margin-top:8px`): Bayon 32px / 1.1, letter-spacing -1px, uppercase, centred (phone 24px).
  4. **Footer row** (`margin-top:30px`, stretched, space-between): price `<h5>` Bayon 26px / 1.2 (phone 22px) on the left, `Get This Brew` secondary button on the right.
- **Products** (name · price · rating · image):

  **Signature Brews** (shown by default, 6 cards)
  | Name | Price | Rating | Image |
  |---|---|---|---|
  | Frosted Velvet | $7.50 | 4.8 | `https://framerusercontent.com/images/OLImv5ZR4hvnhTgwisp3puYNG2Q.png?scale-down-to=512` |
  | Iced Caramel Drift | $6.75 | 4.8 | `https://framerusercontent.com/images/AIyRkThoOE6nslTFVrzoIc9VaQ0.png?scale-down-to=512` |
  | Vanilla Ice Latte | $5.50 | 4.6 | `https://framerusercontent.com/images/FCfsJ9IEg8jvw4Pfm7XnxdRCuQ.png?scale-down-to=512` |
  | Cocoa Ice Latte | $6.00 | 4.9 | `https://framerusercontent.com/images/BciCaLADsOPd99V126kUQYvico.png?scale-down-to=512` |
  | Cold Brew Cloud | $7.00 | 4.8 | `https://framerusercontent.com/images/Zok31qJL968dd4hH6Kk0FiKLkrs.png?scale-down-to=512` |
  | Iced Hazelnut | $7.25 | 4.8 | `https://framerusercontent.com/images/3NQqSTSUXOUI9jmudguVNWBtQk.png?scale-down-to=512` |

  **Cold Brew** (3 cards)
  | Name | Price | Rating | Image |
  |---|---|---|---|
  | Iced Ember Latte | $6.50 | 4.7 | `https://framerusercontent.com/images/8r1JTFWTRo7RrQ4kJU5GIvXnls.png?scale-down-to=512` |
  | Polar Espresso | $7.50 | 4.8 | `https://framerusercontent.com/images/4hE6FA3TyMVvd8BSDjPBKa2V59c.png?scale-down-to=512` |
  | Arctic White Coffee | $6.75 | 4.8 | `https://framerusercontent.com/images/0fXj1ber9giiWleJuDBML5iYBfM.png?scale-down-to=512` |

  **Frappuccino** (2 cards)
  | Name | Price | Rating | Image |
  |---|---|---|---|
  | Frosted Coffee | $7.50 | 4.6 | `https://framerusercontent.com/images/vXbzV7ZRk05EIXq9MREfUor3xI.png?scale-down-to=512` |
  | Frozen Black Tie | $6.25 | 4.5 | `https://framerusercontent.com/images/FFCGc5tVkEtBxuavXFEOWtmTI.png?scale-down-to=512` |

  (All images are transparent cut-outs of iced/frozen coffee drinks in clear plastic cups.)
- **Tab behaviour:** clicking a tab sets it active (`aria-selected`), hides cards of other categories (`hidden`) and replays the card entrance on the shown ones: `@keyframes card-in { from { opacity:0; transform: translateY(24px) } }`, `.55s var(--ease) both`, stagger `n × 0.07s`.

---

## Section 4 — Growing video (`#video`)

- `margin-top:160px`. Centred title (`.title-lg` centred): `A New Standard For` / `Premium Coffee`.
- **Track:** `position:relative; width: var(--wrap); height:1641px; margin:80px auto 0`. Inside, a sticky stage `position:sticky; top: calc(50vh - 150px); height:500px; display:flex; align-items:center; justify-content:center`.
- **Video frame:** starts at **440 × 250**, `border-radius:60px; overflow:hidden; background:#2A1A12`. Inside a `<video muted loop playsinline preload="metadata" aria-label="Barista grinding coffee">` with `object-fit:cover`.
  - **Video:** close-up footage of a barista grinding / dosing coffee at an espresso grinder in warm café light (cinematic, slow, loops cleanly). **video file: supplied separately.**
  - Plays only while visible (`IntersectionObserver`, threshold 0.05 → `play()`, otherwise `pause()`).
- **Scroll scrub (tablet & desktop only):** on scroll (rAF-throttled) and resize:
  ```js
  const r = track.getBoundingClientRect();
  let p = (innerHeight * 0.445 - r.top) / 1143;  p = clamp(p, 0, 1);
  const maxW = track.clientWidth;          // 1320 at 1440px
  const minW = maxW / 3;                   // 440 at 1440px
  const w = minW + (maxW - minW) * p;
  frame.style.width  = w + 'px';
  frame.style.height = (w * 750 / 1320) + 'px';   // keeps 1320:750
  ```
  So as you scroll, the small rounded video in the middle grows smoothly to the full 1320 × 750 container while staying pinned in the viewport.
- **Side labels** (absolute in the track, Bayon 26px / 1.2, letter-spacing -0.5px, uppercase, `#AF4F28`):
  - left `top:122px; left:0`: `Smooth` / `cold brew`
  - right `top:370px; right:0`: `Balanced` / `sweetness`
  (The growing video slides over them.)
- **Paragraph** below the track: `width:min(620px, 100% - 40px); margin:168px auto 0;` Manrope 500, 18px / 27px, centred, `#7D2C0F`:
  > At Beanro, cold coffee is more than just iced espresso — it’s a carefully layered experience. From slow-brewed coffee bases to rich cream finishes, every element is designed to create balance, depth, and smoothness in every cup.
- **Phone:** no scrub, no sticky: track `height:auto; margin-top:40px`, frame `width:100%; aspect-ratio: 350 / 199; border-radius:20px`; side labels hidden; paragraph `margin-top:32px`, 16px / 24px.

---

## Section 5 — "Light up / Chill up" block

- `width: var(--wrap); margin-top:160px`. Box: `background:#7D2C0F; border-radius:60px; padding:80px 20px` (phone radius 20px, padding 60px 10px).
- Inner frame `position:relative; width:min(1000px, 100%); margin:0 auto; display:flex; flex-direction:column; align-items:center`.
- Three stacked lines, Boldonse 72px / 108px, letter-spacing -2px, white, uppercase, centred (tablet `clamp(48px, 5vw, 72px)`, line-height 1.5; phone 32px / 48px):
  1. `Stir up your daily` / `routine and` (line break after "daily")
  2. **Orange tag**: `background:#FF8342; border-radius:16px; padding:0 26px; margin:-10px 0 10px; transform: rotate(-5deg)` (phone padding 0 20px, margin -6px 0 6px), containing the **word flip** (below).
  3. `With every sip of rich, creamy coffee`
- **Word flip:** a 140px-tall `overflow:hidden` box (phone 68px) with two words stacked: `LIGHT UP` (initially visible) and `CHILL UP`. Boldonse 72px, line-height 140px, letter-spacing -0.2px, `#7D2C0F`, nowrap (tablet clamp(48px,5vw,72px); phone 35px / 68px). Every **2 s** the current word leaves upward (`translateY(-100%) skewX(8deg) scale(.9); opacity:0`) while the next one enters from below (`from translateY(100%) skewX(-8deg)` to none, opacity 1) — `transition: transform .7s cubic-bezier(.6,0,.2,1), opacity .7s`. Pause while the tab is hidden; no flip with reduced motion. Update the box `aria-label` ("Light up" / "Chill up").
- **Four floating chips** (absolute, z-index 3): `padding:10px 15px; border-radius:100px;` Manrope 700, 16px / 24px, uppercase, nowrap; each rotated and bobbing with `@keyframes chip-float { 50% { transform: rotate(var(--r)) translateY(-8px) } }` `5s ease-in-out infinite`, delays 0 / -1.2s / -2.4s / -3.6s.
  | Chip | Colours | Position (desktop) | Rotation |
  |---|---|---|---|
  | `Bold Flavor` | bg `#FED16A`, text `#7D2C0F` | left 43.5%, top -40px | -11° |
  | `Creamy Texture` | bg `#FF8342`, text `#FFEFD5` | left 83%, top 318px | -9.5° |
  | `Premium Beans` | bg `#485F4E`, text `#FFEFD5` | left -3%, top 328px | 9.5° |
  | `Freshly Roasted` | bg `#FFEFD5`, text `#7D2C0F` | left 41.5%, top 540px | 9.5° |
  Phone: "Creamy Texture" and "Premium Beans" hidden; "Bold Flavor" at left 30%, top -47px, 10°; "Freshly Roasted" at left 22%, top 292px, 16°.
- Paragraph under the frame: `width:min(415px,100%); margin:100px auto 0;` Manrope 500, 18px / 27px, `#F9EEDC`, centred (phone margin-top 80px, 16px / 24px):
  > Designed to refresh your mood, elevate your taste, and turn every coffee break into something worth remembering.

---

## Section 6 — Value cards

- `width: var(--wrap); margin-top:160px; padding-top:60px; display:grid; grid-template-columns: repeat(3, 1fr); gap:40px` (phone: 1 column, gap 58px, padding-top 50px).
- **Card:** `position:relative; background:#FCF7EE; border-radius:32px; padding:80px 40px 40px; min-height:359px` (phone radius 20px, padding 50px 20px 40px, min-height 243px).
- **Badge** hanging off the top-left corner (`position:absolute; left:0; top:-50px; 98×95`): an orange `#FF8342` **scalloped seal / rosette** shape (24 soft scallops around a circle, viewBox 0 0 96 95) drawn at 124×123 (`inset:-14px -13px`), rotated **200°**; on card hover it spins to **290°** (`transition: transform .8s var(--ease)`). On top, the number in Bayon 40px / 48px, letter-spacing -1px, `#FCF7EE` (phone 22px / 26.4px; seal 104×103 at `inset:-4px -3px`).
  Seal path (use as inline SVG):
  ```svg
  <svg viewBox="0 0 96 95"><path fill="#FF8342" d="M 96 47.5 C 96 50.717 93.401 52.995 91.1 54.998 C 89.875 56.086 88.353 57.402 88.135 58.238 C 87.884 59.153 88.547 61.146 89.097 62.737 C 90.07 65.587 91.158 68.793 89.601 71.506 C 88.009 74.242 84.632 74.894 81.667 75.489 C 80.053 75.81 78.016 76.211 77.374 76.852 C 76.734 77.493 76.333 79.508 76.012 81.145 C 75.429 84.121 74.764 87.486 72.028 89.078 C 69.659 90.44 66.282 89.593 63.271 88.586 C 61.531 87.99 59.596 87.384 58.761 87.612 C 57.937 87.818 56.609 89.352 55.532 90.589 C 53.518 92.878 51.24 95.488 48.011 95.488 C 44.795 95.488 42.494 92.878 40.49 90.577 C 39.426 89.33 38.098 87.818 37.273 87.589 C 36.415 87.384 34.537 87.979 32.809 88.551 C 29.672 89.627 26.364 90.44 24.006 89.078 C 21.258 87.475 20.594 84.109 20.022 81.145 C 19.69 79.508 19.301 77.493 18.66 76.852 C 18.019 76.211 15.981 75.81 14.344 75.489 C 11.379 74.894 8.013 74.242 6.434 71.506 C 4.865 68.793 5.953 65.576 6.937 62.737 C 7.464 61.123 8.139 59.153 7.899 58.238 C 7.67 57.413 6.159 56.074 4.911 54.998 C 2.61 52.995 0 50.717 0 47.5 C 0 44.26 2.61 41.982 4.911 39.967 C 6.159 38.891 7.67 37.563 7.899 36.739 C 8.139 35.823 7.464 33.854 6.937 32.263 C 5.953 29.401 4.865 26.184 6.434 23.471 C 8.013 20.735 11.379 20.071 14.367 19.488 C 15.981 19.167 18.019 18.766 18.66 18.125 C 19.301 17.484 19.69 15.458 20.022 13.832 C 20.594 10.867 21.258 7.502 24.006 5.899 C 26.364 4.537 29.741 5.373 32.763 6.426 C 34.412 6.975 36.449 7.594 37.273 7.387 C 38.098 7.17 39.426 5.624 40.49 4.4 C 42.494 2.099 44.795 -0.5 48.011 -0.5 C 51.24 -0.5 53.518 2.11 55.532 4.4 C 56.609 5.624 57.937 7.158 58.761 7.387 C 59.573 7.582 61.6 6.975 63.271 6.426 C 66.328 5.373 69.659 4.537 72.028 5.899 C 74.764 7.502 75.429 10.867 76.012 13.832 C 76.333 15.458 76.734 17.484 77.374 18.125 C 78.016 18.766 80.053 19.167 81.667 19.488 C 84.632 20.071 88.009 20.735 89.589 23.471 C 91.158 26.196 90.059 29.401 89.097 32.252 C 88.547 33.831 87.884 35.823 88.135 36.739 C 88.353 37.563 89.875 38.891 91.1 39.967 C 93.424 41.982 96.023 44.26 96 47.5 Z"/></svg>
  ```
- Title `<h4>`: Bayon 32px / 1.1, letter-spacing -1px, uppercase, `#7D2C0F` (phone 24px). Text `<p>` `margin-top:48px; max-width:333px;` Manrope 500, 18px / 27px, `#AF4F28` (phone margin-top 28px, 16px / 24px).
- Cards:
  1. `01` — `Quality Without` / `Compromise` — `We carefully select our beans and refine every step of the process to ensure each cup delivers.`
  2. `02` — `Craft In` / `Every Detail` — `From slow brewing to creamy finishes, we focus on precision and care to create coffee that feels rich.`
  3. `03` — `All the Moments` / `That Matter` — `Beanro is more than coffee — it’s about creating space to pause, connect, and enjoy moments in your day.`
- The three cards reveal with a 0.12s stagger.

---

## Section 7 — Testimonials (`#blog`)

- `margin-top:160px`. Wide split head (`width: var(--wrap)`): title `Loved By Every` / `Coffee Moment` · supporting `Real experiences from people who made Beanro part of their daily ritual.`
- **Marquee** (full viewport width, `margin-top:80px; overflow:hidden`): a flex track (`gap:40px; width:max-content`) moving **left continuously at 60 px/s** (rAF loop, `translate3d`). Clone the three cards as many times as needed for `2 × viewport + one set` and wrap seamlessly when the offset passes one set width (cards width + gap). Only animate while in view; static with reduced motion.
- **Testimonial card:** `width:520px; min-height:502px; padding:40px; border-radius:32px; background:#FCF7EE; display:flex; flex-direction:column` (tablet width 460px).
  - Five orange stars (136×24 row, `#FF8342`, 24px stars with 4px gaps).
  - Quote `<h4>` `margin-top:80px`: Bayon 32px / 1.1, letter-spacing -1px, uppercase, `#7D2C0F`.
  - Author `<p>` pushed to the bottom (`margin-top:auto; padding-top:40px`): Manrope 500, 18px / 27px, `#AF4F28`.
- Quotes (verbatim):
  1. `“Beanro completely changed how I see cold coffee. The texture, the creaminess, the balance — everything feels intentional. It’s not just a drink, it’s an experience I look forward to every day.”` — `— A Regular Customer`
  2. `“I never knew cold coffee could be this delightful. The unique blend of flavors and the perfect chill make it a refreshing choice, and it has quickly become my go-to beverage for every occasion.”` — `— A Loyal Patron`
  3. `“Every sip of Beanro's cold coffee is like a little joyful celebration. The rich aroma and smooth velvety finish elevate my mornings, and I can't imagine starting my day without it anymore — absolutely refreshing.”` — `— A Satisfied User`
- **Phone:** no marquee — a slideshow. Viewport `width: calc(100% - 40px); margin:40px auto 0; overflow:hidden`, track gap 10px with `transition: transform .6s var(--ease)`, each card `width: calc(100vw - 40px); min-height:473px`, quote 24px / 26.4px, author 16px / 24px. Auto-advance every **4 s**, swipe left/right (> 40px) to change (and stop auto-play). Below, a dots pill: `margin:37px auto 0; padding:10px; gap:10px; border-radius:50px; background:rgba(0,0,0,.2)`, three 10px white dots at 50% opacity, active dot 100%.

---

## Section 8 — Image + text ("story")

- `width: var(--wrap); margin-top:160px; display:flex; align-items:center; gap:80px` (tablet gap 48px; phone column, gap 40px).
- **Image** (left, `flex: 0 0 51.2%; aspect-ratio: 675 / 520; border-radius:60px; overflow:hidden`; phone radius 20px, ratio 350 / 269):
  `https://framerusercontent.com/images/9BOQjMuTjInl3CMPRrkdP4QKJZU.png?scale-down-to=1024` — a warm café interior with a brick wall and pendant lights (alt: "Warm Beanro café interior with brick wall and pendant lights"), `object-fit:cover`.
  - **Curtain reveal:** a solid `#7D2C0F` overlay covers the image; when it scrolls into view the overlay slides up out of the frame (`translateY(-101%)`, `1s cubic-bezier(.7,0,.2,1)`) and the image settles from `scale(1.03)` to `scale(1)` (`1.2s var(--ease)`).
- **Content** (right, `flex:1`):
  - `.title-lg`: `Crafted For Your Perfect Coffee Moment with us`
  - Paragraph (`margin-top:32px`, Manrope 500 18px / 27px, `#AF4F28`; phone 16px / 24px): `At Beanro, every cup is thoughtfully crafted to deliver more than just coffee. We combine slow-brewed richness with velvety cream to create a balanced, refreshing experience.`
  - Primary button (`margin-top:32px`): `Learn more about us` → `#about`.
  - The three items reveal with a 0.12s stagger.

---

## Section 9 — FAQ

- `margin-top:160px`. Wide split head: title `Frequently` / `Asked Questions` · supporting `Real experiences from people who made Beanro part of their daily ritual.` (same line as the testimonials — keep it).
- List: `width: var(--wrap); margin:80px auto 0; display:flex; flex-direction:column; gap:25px` (phone margin-top 40px, gap 20px).
- **Item:** `background:#FCF7EE; border-radius:32px; padding:40px` (phone radius 20px, padding 20px). Question row is a full-width button, space-between, gap 20px:
  - Question `<h4>` Bayon 32px / 1.1, letter-spacing -1px, uppercase, `#7D2C0F` (phone 24px / 26.4px).
  - Icon: 32px orange (`#FF8342`) up-arrow with a rounded stroke (viewBox 0 0 32 32). **Closed = rotated 180° (pointing down); open = 0° (pointing up)**, `transition: transform .4s var(--ease)`.
- **Answer:** height animation with `display:grid; grid-template-rows: 0fr → 1fr` (`.45s var(--ease)`), inner `overflow:hidden`; `<p>` `max-width:602px; padding-top:24px;` Manrope 500, 18px / 27px, `#AF4F28` (phone 16px / 24px).
- **One open at a time**; the first item is open on load. Keep `aria-expanded` in sync.
- Questions & answers (verbatim):
  1. **What makes Beanro coffee different?** — At Beanro, we focus on quality in every step — from sourcing premium beans to crafting each drink with precision.
  2. **Do you offer takeaway and delivery?** — Yes, we offer both takeaway and delivery options so you can enjoy Beanro wherever you are. Simply order online or visit our café.
  3. **Are your ingredients ethically sourced?** — We work with trusted suppliers who follow responsible sourcing practices, ensuring quality while supporting production.
  4. **Do you have non-coffee options?** — Yes, we offer a selection of non-coffee beverages, including chocolate-based drinks and refreshing alternatives for those who prefer.
  5. **Is Beanro a good place to work or relax?** — Definitely. Our space is designed to be comfortable and welcoming, whether you’re working, meeting friends, or simply enjoying.

---

## Section 10 — CTA (`#order`)

- `position:relative; margin-top:160px; padding:60px var(--gutter) 160px; text-align:center` (phone `padding:0 20px 80px`).
- Top block `position:relative; width:min(1200px,100%); margin:0 auto` with two stacked **title pills** (flex column, centred), Boldonse 64px / 109px, letter-spacing -3px, uppercase, `#FCF7EE`, `padding:16px 32px; border-radius:16px; transform: rotate(-1deg)`:
  1. `Make Your Coffee` — background `#7D2C0F`
  2. `Moment special` — background `#AF4F28`, `margin-top:-13px` (overlapping the first slightly)
  Tablet `font-size: clamp(44px, 4.44vw, 64px); line-height:1.6`. Phone: both pills full width, 35px / 52.5px, second `margin-top:-6px`.
- **Two frappé images** flanking the pills (absolute, z-index 3, vertically centred: `top:50%; margin-top:-205px; height:413px; width:auto`; tablet `height: clamp(300px, 28.7vw, 413px)`; hidden on phone):
  - left `left:1%`, rotated **11°**: `https://framerusercontent.com/images/Z0KeHbmC2mM79qT3Yfa9SW2iGHE.png` (796 × 1660)
  - right `right:0.5%`, rotated **-11°**: `https://framerusercontent.com/images/RkYrhKAtkpUFiJk71vbp8lSe1P0.png` (692 × 1660)
  - Both bob gently: `@keyframes cta-bob { 50% { transform: rotate(var(--r)) translateY(-10px) } }`, `6s ease-in-out infinite`, the right one delayed `-3s`.
- Paragraph `width:min(500px,100%); margin:74px auto 0;` Manrope 500, 18px / 27px, `#AF4F28` (phone margin-top 40px, 16px / 24px):
  > Every day deserves a better cup of coffee — one that feels refreshing, indulgent, and made with intention.
- Primary button `Order Now` (166px, `margin-top:40px`; phone 20px) → back to top.

---

## Section 11 — Footer

`background:#7D2C0F; color:#FCF7EE; overflow:hidden; position:relative`.

### 11a. Ticker
- Orange band `background:#FF8342; padding:40px 0` (phone 20px 0).
- Track moves left at **30 px/s** (same Marquee logic as testimonials, cloned for seamless loop). Group: `Brew Bold ✦ Chill Smooth ✦ Crafted Cold ✦ Sip Slow ✦` — words as `<h2>` Boldonse 48px / 72px, letter-spacing -2px, uppercase, `#FCF7EE`, nowrap (tablet clamp(36px, 3.33vw, 48px); phone 24px / 36px, -1px); separators are 24px **brown (`#7D2C0F`) scalloped seals** (same rosette shape as the value badges, viewBox 0 0 24 24) (phone 16px). Gap 24px between all items (phone 16px).

### 11b. Content (`width: var(--wrap); padding-top:120px`; phone 60px)
- **Top row** (space-between, align top):
  - Logo link (→ top): the Beanro bean mark (45×32) + "BEANRO" wordmark (120×34), gap 8px, both filled **`#FCF7EE`**. Use the same artwork as the header logo `https://framerusercontent.com/images/rOpPYjItbog20HVbNmRWXDw8.svg`, inlined with its fills switched to `#FCF7EE` (on phone show the wordmark only).
  - Tagline `<h4>` on the right, max-width 305px, right-aligned, Bayon 32px / 1.1, letter-spacing -1px, uppercase: `Make every coffee moment feel intentional` (phone: left-aligned, 24px, stacked under the logo with gap 40px).
- **Links row** (`margin-top:81px`, three columns space-between, gap 40px; phone stacked, margin-top 60px). All link labels Bayon 32px / 1.1, letter-spacing -1px, uppercase (phone 24px / 26.4px), hover `#FF8342` (.25s):
  - **Pages** (left, 200px, gap 16px / phone 14px): `About` · `Blog` · `Menu` · `Location` · `Reservation` · `404`
  - **Info** (centre, 200px, centred text; phone left-aligned):
    - `Contact` (Bayon heading) → `hello@beanro.com` (mailto) → `+880 1234 567 890` (tel:+8801234567890)
    - `Beanro Coffee` (heading, margin-top 40px) → `1258 Melrose Ave Los` / `Angeles, CA 90046` / `United States`
    - Info links: Manrope 400, 18px / 27px, `#F9EEDC`, margin-top 8px, hover orange.
  - **Social** (right, 200px, right-aligned; phone left): `Instagram` · `Facebook` · `Twitter` · `Pinterest`
- **Credit** (`margin-top:80px`; phone 60px):
  - A 1px `#AF4F28` line that draws from left (`transform: scaleX(0) → none; transform-origin:left; 1.4s var(--ease)`) when it enters view.
  - Row (`margin-top:24px`, space-between, Manrope 18px / 27px, `#F9EEDC`): `© 2026 Beanro. All rights reserved.` · `Privacy Policy` (with `margin-left:130px` on desktop, 0 on tablet) · `Back to top` (smooth-scrolls to the top). Phone: stacked column, gap 4px.
- **Giant wordmark** at the very bottom: `width: var(--wrap); margin:163px auto -43px` (phone `100px auto -12px`), image `width:100%`:
  `https://framerusercontent.com/images/sMRY0L6VTBO99vZ4afLEdx5uI.png?scale-down-to=2048` (2048 × 221, "BEANRO CAFE" in large cream letters, alt "Beanro Cafe"), cut off slightly by the bottom edge of the footer. It starts `translateY(140px)` and rises to place (`1.1s var(--ease)`) when the credit row enters view.

---

## Scroll reveals & motion summary

- Generic reveal `[data-appear]` (only when JS is on: add `.js` to `<html>`): `opacity:0; transform:translateY(40px)` → `opacity:1; none`, `transition: opacity .9s var(--ease), transform .9s var(--ease)`, via `IntersectionObserver` with `rootMargin: '0px 0px -8% 0px'`, unobserve after first reveal. Elements with their own rotation keep it (chill tag `rotate(-5deg)`, CTA pills `rotate(-1deg)`).
- Applied to: eyebrow + About text, every split-head title and supporting line, tabs-section title, video title & paragraph, chill lines/tag/paragraph, value cards, story title/text/button, CTA pills/text/button.
- Stagger 0.12s between `[data-appear]` siblings inside `.values`, `.split-head`, `.story__content` and `.cta__titles`.
- Continuous motion: hero cup auto-rotate (0.5), word flip every 2s, chips bob 5s, CTA frappés bob 6s, testimonial marquee 60px/s, footer ticker 30px/s.
- `prefers-reduced-motion: reduce`: disable all animations/transitions, show every reveal target immediately, stop marquees, flip and slideshow auto-play.
- All `href="#top"` links smooth-scroll to the top; other nav anchors jump to `#about`, `#blog` (testimonials), `#menu`, `#order` (CTA).

---

## Responsive summary

| | Desktop ≥ 1440 | Tablet 810–1439 | Phone < 810 |
|---|---|---|---|
| Gutter / section gap | 60 / 160 | 40 / 140 | 20 / 80 |
| Header | 47 bar + 96 nav, links + logo + Order Now | same, nav padding 40 | 92 bar (text only) + 84 nav, logo + orange burger |
| Hero title | 70px / 105 | clamp(44px, 4.86vw, 70px) | 36px / 54 |
| Titles `.title-lg` | 48px | clamp(36px, 3.33vw, 48px) | 24px / 36 |
| Products | 3 columns | 3 columns | 1 column |
| Video | 440×250 → 1320×750 scroll scrub | scrub (min = width/3) | static, full width, radius 20 |
| Chill text | 72px | clamp(48px, 5vw, 72px) | 32px, 2 chips |
| Values | 3 columns | 3 columns | 1 column |
| Testimonials | marquee 520px cards | marquee 460px cards | slideshow + dots |
| Story | row, image 51.2% | row, gap 48 | column |
| CTA frappés | 413px tall | clamp(300px, 28.7vw, 413px) | hidden |
| Footer | 3 link columns | 3 columns | stacked, wordmark only logo |

---

## Asset list (original hosted URLs)

- Favicon — `https://framerusercontent.com/images/xMGe8omKIRzt5yQbpmXd5CcRuY.png`
- Page grid background — `https://framerusercontent.com/images/yFMiL0dAy524jepy7ESdyoUZMk.svg`
- Announcement bean — `https://framerusercontent.com/images/Yl9i2UZYRcEo4BLFiUCCuw7T5g.png?width=104&height=96`
- Header logo — `https://framerusercontent.com/images/rOpPYjItbog20HVbNmRWXDw8.svg`
- Hero splash — `https://framerusercontent.com/images/snawRh3kduwUM969MzVgQuJ8JM.png?scale-down-to=2048`
- Hero 3D cup (GLB, Draco) — `https://3drop-assets.framercoder.com/bfc790a0-31ac-4f94-8ed6-0a2c1a6d2682/993fc949-f772-457a-a76d-359ed42a1984.glb`
- About cup — `https://framerusercontent.com/images/mAJ49eFrnsg4sH11nksIz5FP0.png`
- About bean — `https://framerusercontent.com/images/tY8YxgotM6gMQRc5vO5l6zlamE.png`
- 11 product images — see the tables in Section 3
- Growing video (barista at the grinder) — video file: supplied separately
- Café interior — `https://framerusercontent.com/images/9BOQjMuTjInl3CMPRrkdP4QKJZU.png?scale-down-to=1024`
- CTA frappé left — `https://framerusercontent.com/images/Z0KeHbmC2mM79qT3Yfa9SW2iGHE.png`
- CTA frappé right — `https://framerusercontent.com/images/RkYrhKAtkpUFiJk71vbp8lSe1P0.png`
- Footer "Beanro Cafe" wordmark — `https://framerusercontent.com/images/sMRY0L6VTBO99vZ4afLEdx5uI.png?scale-down-to=2048`
- Small icons (draw as inline SVG): close ×, single star, 5-star row, right arrow, FAQ up-arrow, scalloped seal (orange for badges, brown for ticker), footer logo in `#FCF7EE`.
