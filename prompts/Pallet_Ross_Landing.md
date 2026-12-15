## Pallet Ross Landing Prompt

Build a single-page scroll-driven landing page for an artist marketplace called Pallet Ross. Use React with Vite, TypeScript, Tailwind CSS, Framer Motion, and lucide-react icons.

**Fonts.** Load the Google Font Inter Tight (weights 300 to 900) and configure Tailwind so font-heading, font-body, and font-sans all map to "Inter Tight", sans-serif.

**Page structure.** The page is one vertical scroll surface with three full-height sections stacked inside a single container ref. The global page background is the off-white color #F2F2F0 applied to the outermost container, which also gets overflow-x: clip (the cards and tags must never cause horizontal scrolling).

**Background blobs.** Behind everything, render a fixed full-viewport layer at z-index 0 that holds three soft radial-gradient blur blobs as decoration. First blob: top 5%, left 8%, 300x300, radial-gradient circle from rgba(180,180,180,0.12) at 0% to transparent at 70%, blur 40px. Second blob: top 8%, right 10%, 250x250, same gradient and blur. Third blob: top 30%, left 50% translateX -50%, 600x400, radial-gradient circle from rgba(160,160,160,0.08) to transparent at 70%, blur 60px. These blobs are pointer-events none.

**Navbar.** Fixed top navbar at z-index 50, transparent background, padding ~46px 76px, full width: logo group on the left, then the link group and the icon group together on the right (the links sit right next to the icons, ~26px gap, not centred).
- Left group: small logo plus the wordmark "Pallet Ross". The logo is a 28x28 SVG composed of two overlapping diamond/parallelogram shapes filled with #4ECDC4 (the back shape at full opacity, the front shape at 0.85 opacity, slightly offset down and right to suggest layered palettes). Wordmark uses font-heading, 18px, weight 600, color #111111, with 10px gap from the logo.
- Link group is a row of small text buttons in font-heading 14px, color #111111, padding 14px horizontal 8px vertical, no background, cursor pointer: "Get Started", then a special button labeled "Create strategy" prefixed with a 14px solid #4ECDC4 circle (6px right margin), then "Pricing", "Contact", "Solution", "E-Commerce".
- Right group: two icon buttons 8px apart, lucide User and lucide Settings, each a white (#FFFFFF) 36x36 circle (border-radius 50%) with the icon at ~18px, color #111, padding 8px.

**Scroll indicator.** Fixed scroll indicator at right 24px, vertically centered, z-index 40. It is only shown (opacity fade 0.4s) while Section 2 is on screen (Section 2 crosses the viewport middle), hidden and non-interactive otherwise. It is a vertical column (gap 8px) of two round 36x36 buttons with 1.5px solid rgba(0,0,0,0.15) border, border-radius 50%, transparent background, lucide ChevronUp and ChevronDown icons at 16px color #111. Clicking up scrolls the window by minus one viewport height with smooth behavior, clicking down scrolls by plus one viewport height. Hover tints the background to rgba(0,0,0,0.05).

### GLOBAL SCROLLCARDS OVERLAY

Above all sections sits a global ScrollCards overlay component that owns the seven artwork cards across the entire page. It uses framer-motion's useScroll bound to the page container ref with offset start start to end end, and tracks the scrollYProgress motion value. It also measures, on mount and on resize plus a 300ms timeout for layout settle, the document position of the section with data-section="two": it computes containerTop, containerScrollHeight minus innerHeight as the scrollable height, sectionTwoTop, then derives lockProgress = clamp((sectionTwoTop minus containerTop) divided by scrollableHeight, 0.05, 0.99). It also stores sectionTwoTop and section height for anchoring.

The seven cards use images /card-1.png through /card-7.png loaded from the public folder (sourced originally from qclay.design/lovable/pallet/card-1.png through card-7.png). Every card is a square, base width and height ~210px, border-radius 18px, overflow hidden, box-shadow 0 20px 60px rgba(0,0,0,0.20), with an inner img tag that fills 100 percent width and height with object-fit cover and draggable false. Card draw order, in both the Section 1 fan and the Section 2 cascade, is z = slot + 1 (1 to 7, rightmost card on top), and any hovered card jumps to z-index 30.

There are two visual states for the card overlay: an intro animation in Section 1 (scroll progress approximately 0) and a scroll-linked state once the intro completes.

**Intro animation.** While intro plays, render a non-interactive fixed full-viewport div at z-index 5. Inside it render all seven cards, each as a motion.div positioned absolutely at top 0 left 0 with translateX -50% translateY -50% so x and y values describe the card center. Card 1 (the lead) takes slot 6, cards 2 to 7 take slots 0 to 5; each card keeps its slot index as its cascade step in Section 2.

The fan layout, all values relative to the viewport center on x and to a fixed HERO_ROW_Y of 522px on y, is: slot 0 x -394 y 18 rotate -18 scale 0.88 z 1, slot 1 x -254 y 6 rotate -10 scale 0.92 z 2, slot 2 x -127 y -2 rotate -4 scale 0.96 z 3, slot 3 x 0 y -8 rotate 0 scale 1 z 4, slot 4 x 127 y -2 rotate 5 scale 0.96 z 5, slot 5 x 254 y 6 rotate 12 scale 0.92 z 6, slot 6 x 394 y 18 rotate 20 scale 0.88 z 7.

Card 1 is the lead card and gets a two-phase choreographed entrance:

```ts
// smoothEase = [0.22, 1, 0.36, 1]; t in seconds from intro start
// Phase 1, t 0.15 -> 1.05 (~0.9s, smoothEase): the lead card rises tilted from below the viewport to the centre.
//   x: vp.w/2 + 30 -> vp.w/2;  y: vp.h + 0.3*card -> HERO_ROW_Y + slot3.y;  rotate: 24 -> 0;  scale: 0.9 -> 1;
//   opacity 0 -> 1 over the first 0.25s. The other six cards are hidden (opacity 0) behind it at the centre.
// Phase 2, t 1.1 -> 1.75 (0.65s, smoothEase): all seven cards fan out together from behind the centre card,
//   each going from (centre, rotate 0, scale 1) to its own fan slot; the lead card ends in slot 6 (rightmost).
```

When the fan-out completes, set introDone true and switch the overlay to scroll-linked mode.

**Scroll-linked mode.** In scroll-linked mode the wrapper changes between two CSS positions but the seven inner card components stay continuously mounted with stable keys so React never remounts them (this prevents the visible reset when crossing into Section 2):

```ts
const isLocked = currentProgress >= lockProgress;
const wrapperStyle = isLocked
  ? { position: "absolute", top: lockProgress * scrollableHeight, left: 0, width: "100%", height: vp.h, zIndex: 5 }
  : { position: "fixed", inset: 0, zIndex: 5 };
```

Each of the seven cards in scroll-linked mode is a ScrollLinkedCard whose x, y, rotate, and scale are useTransform values driven by a clamped scroll progress (clamped to lockProgress so values cannot keep changing past the lock). The keyframes are anchored at four scroll points 0, p1 = lp*0.33, p2 = lp*0.66, lp where lp = max(lockProgress, 0.05):

```ts
const s1Cx = vp.w/2 + slot.x;            // Section 1 fan center x
const s1Cy = HERO_ROW_Y + slot.y;        // Section 1 fan center y
const stackCx = vp.w/2;                  // mid-transition stack center x
const stackCy = vp.h/2;                  // mid-transition stack center y
const s2Cx = vp.w * 0.375 + 183 * i + 282/2; // Section 2 ladder center x
const s2Cy = 452 + 60 * i + 282/2;            // Section 2 ladder center y
x        = useTransform(clamped, [0, p1, p2, lp], [s1Cx, stackCx, stackCx, s2Cx]);
y        = useTransform(clamped, [0, p1, p2, lp], [s1Cy, stackCy, s2Cy, s2Cy]);
rotate   = useTransform(clamped, [0, p1, lp],     [slot.rotate, 0, 0]);
scaleX   = useTransform(clamped, [0, p1, lp],     [slot.scale, 1, 282/210]);
scaleY   = useTransform(clamped, [0, p1, lp],     [slot.scale, 1, 282/210]);
```

This means the cards first collapse from the fan into a single centered stack (all seven occupy the exact same center between 0 and p1, scaling and unrotating to 1.0 at scale 1 and rotate 0, which produces the visible "gather into one" moment), then between p1 and p2 the stack slides downward to the Section 2 cascade y while the x stays centered, then between p2 and lp the stack fans out horizontally into the diagonal ladder. Because all seven cards share identical x, y, rotate, scale, and shadow during the stack moment, they perfectly overlap and read as one card with one shadow, no shadow stacking artifact.

The cascade target layout for Section 2, rendered relative to the wrapper origin, is a 7-step ladder going from upper-left to lower-right, with cards grown to 282px (scale 282/210): for i in 0..6, top = 452 + i*60, left = 37.5vw + i*183 (left and top are the card's top-left corner), rotate = 0, z = slot + 1 (rightmost / lowest card on top). Each card is rendered absolutely at top 0 left 0 with translate -50% -50% so x and y are the card center.

The card markup for both intro and scroll-linked modes uses `onMouseEnter` to set hovered true, `onMouseLeave` to set hovered false, and `whileHover={{ transition: { duration: 0.2, ease: [0.34, 1.56, 0.64, 1] } }}`.

### SECTION 1 — HERO

Section is a `<section>` with min-height 100vh and overflow hidden. Inside, a centered main element with paddingTop 140px holds an h1 in font-heading, font-size 78px, weight 500, line-height 1.1, letter-spacing -3px, color #111111, max-width 1100px. The headline is two lines: line one "A place to display your", line two "masterpiece." Each word is wrapped in a motion.span with display inline-block, marginRight 0.25em, that animates from initial opacity 0 y 28 to opacity 1 y 0, duration 0.5s, ease easeOut, delay equal to globalWordIndex * 0.08s (so words appear in order across both lines).

Below the headline there is a 260px tall, 100% wide spacer with marginTop 40px that holds the chat bubble overlay; this is where the Section 1 cards visually live in the overlay.

**Chat bubbles.** Two chat bubbles sit absolutely above the cards layer at z-index 20:
- @coplin bubble at left calc(50% - 320px), top -12px, background #4D7EFF, padding 18px horizontal 8px vertical, border-radius 9999, font-heading 18px weight 500 color white. A small triangle tail under the bubble at bottom -8px left 16px built with borderLeft 8px solid transparent, borderRight 4px solid transparent, borderTop 10px solid #4D7EFF.
- @andrea bubble at right calc(50% - 420px), top -20px, background #3DBF7A, same padding, font, and border-radius, tilted rotate 6deg (keep the tilt through the jelly animation). Tail at bottom -8px right 16px with borderLeft 4px solid transparent, borderRight 8px solid transparent, borderTop 10px solid #3DBF7A.

Both bubbles do a jelly squash-and-stretch microanimation: opacity from 0 to 1 and scaleX keyframes [1, 1.25, 0.75, 1.15, 0.95, 1.05, 1] with simultaneous scaleY keyframes [1, 0.75, 1.25, 0.85, 1.05, 0.95, 1], duration 0.8s. Coplin starts at delay ~1.95s, Andrea at ~2.1s, so they pop in just after the cards finish fanning out.

Beneath the bubble spacer, a paragraph in font-body, 16px, weight 400, near-black color rgba(0,0,0,0.82), line-height 1.6, max-width 480px, marginTop 48px, with copy: "Artists can display their masterpieces, and buyers can discover and purchase works that resonate with them." It reveals word by word: each word goes from opacity 0 blur 6px y 6 to opacity 1 blur 0 y 0 over 0.45s easeOut, the first word starting at ~1.15s and each next word 0.035s later.

Below it a flex row gap 16px with marginTop 28px and paddingBottom 80px, fading in with delay 2.4s, holds two buttons. Primary button: background #111111, color white, 15px weight 600, padding 14px 28px, border-radius 9999, no border, hover background #333333, label "Join for $9.99/m". Secondary button: transparent background, color #111111, 15px weight 500, padding 14px 20px, border-radius 9999, no border, hover background rgba(0,0,0,0.06), label "Read more".

### SECTION 2 — SHOWCASE

Section has data-section="two", background #F2F2F0, min-height calc(100vh - 30px), padding 80px 104px 0, display flex, align-items flex-start, position relative, overflow hidden. It contains only a left text column 520px wide with paddingTop 32px, plus two floating tag bubbles. The right side is intentionally empty so the global cards overlay can drop the cards into the cascade ladder starting at 37.5vw. The card cascade visually occupies the right two-thirds of the section.

Left column from top to bottom:
- An eyebrow div in font-heading, 13px, weight 500, letter-spacing 2.5px, color #111111, marginBottom 20px, text "E-COMMERCE", entering with initial opacity 0 filter blur 8px y 16 to opacity 1 filter blur 0 y 0, duration 0.6s easeOut, viewport once with margin -80px.
- An h2 in font-heading, 70px, weight 500, line-height 1.05, letter-spacing -1.5px, margin 0, made of three lines: "Showcase, Sell," in #111111, then "& acquire arts to" in the brand red #C0392B, then "our marketplace." in #111111. Every word in every line is a motion.span with display inline-block, marginRight 0.25em, animating from opacity 0 filter blur 10px y 20 to opacity 1 filter blur 0 y 0, duration 0.5s easeOut, with delay equal to globalWordIndex * 0.06s.
- A paragraph in font-body, marginTop 28px, 15px, weight 400, color rgba(0,0,0,0.55), line-height 1.65, max-width 272px, text "Dynamic community where artists and buyers seamlessly merge. ArtFusion brings together creators and enthusiasts to share creativity." Fades from blur 8px y 16 with delay 0.5s.
- A flex row marginTop 48px gap 12px holding the same primary "Join for $9.99/m" black pill button and secondary "Read more" outline pill button (this one with a 1.5px solid rgba(0,0,0,0.15) border, hover background rgba(0,0,0,0.05)), entering with delay 0.7s.

**Floating tags.** Two floating tags overlay the cards in Section 2, animating in only when the section is at least 95 percent in view (useInView with amount 0.95, but cap the required amount to what the viewport can show, i.e. min(0.95, 0.95 * viewportHeight / sectionHeight), otherwise it never fires on a phone where the section is taller than the screen), going from opacity 0 scale 0.6 to opacity 1 scale 1 over 0.5s easeOut. Both tags are positioned from the cascade card positions, not fixed offsets.
- @howard tag sits just above the first cascade card (card in cascade step 0, ~37px above its top edge, horizontally around 74% of the card width), z-index 20, background brand red #C0392B, border-radius 9999, padding 9px 20px, label "@howard" in font-heading 15px weight 600 color white. Triangle tail centered under the bubble: bottom -9px, left 50% translateX -50%, borderLeft 8px solid transparent, borderRight 8px solid transparent, borderTop 10px solid #C0392B.
- @robin tag sits just above the third cascade card (cascade step 2, ~31px above its top edge), z-index 20, background #111111, same padding and font, label "@robin" white. Tail at bottom -9px left 20px with borderLeft 8px solid transparent, borderRight 8px solid transparent, borderTop 10px solid #111111. Robin appears with delay 0.15s after Howard.

While the user scrolls through Section 2 and into Section 3, once scroll progress crosses lockProgress the overlay's wrapper switches from fixed to absolute and is pinned to top = lockProgress * scrollableHeight. The seven cards remain mounted, useTransform is clamped, so their on-screen pose is frozen exactly as the final cascade. They cannot move further regardless of additional scrolling, and they scroll with the document like normal content. They never unmount or rebuild. The visible result is: cards gather into one centered overlapped stack, descend together, fan out into the diagonal ladder, then lock in place anchored to Section 2's top.

### SECTION 3 — GATEWAY / BANNER

Section has data-section="three", background #F2F2F0, min-height 100vh, padding 80px 104px 80px, position relative, overflow hidden.

At the top, a text block max-width 520px marginBottom 40px, position relative z-index 10. Eyebrow in font-heading 11px weight 500, letter-spacing 2.5px, color rgba(0,0,0,0.45), marginBottom 20px, text "CLASS BY REATHA C. PHELAN", entering from blur 8px y 12 opacity 0 to blur 0 y 0 opacity 1, 0.55s easeOut, viewport once. Then an h2 in font-heading, 72px, weight 500, line-height 1.0, letter-spacing -2.5px, color #111111, margin 0, with words "Gateway", "to", "artist", "people." Each word is a motion.span display inline-block marginRight 0.2em, animating from opacity 0 filter blur 10px y 20 to opacity 1 filter blur 0 y 0, duration 0.5s easeOut, delay i * 0.07s, viewport once.

A floating @reatha tag sits absolutely at top 180px, right 160px, z-index 10, tilted rotate 8deg (keep the tilt through the jelly animation). Background #111111, border-radius 9999, padding 10px 22px, label "@reatha" in font-heading 16px weight 600 color white. Triangle tail at bottom -9px right 24px with borderLeft 8px solid transparent, borderRight 4px solid transparent, borderTop 10px solid #111111. It animates in with the same jelly squash and stretch as the hero bubbles: opacity 0 to 1 and scaleX [1, 1.25, 0.75, 1.15, 0.95, 1.05, 1] with scaleY [1, 0.75, 1.25, 0.85, 1.05, 0.95, 1], duration 0.8s, delay 0.65s, viewport once.

**Autoplay banner.** Below the text block is the autoplay banner. It is a motion.div with width 100%, border-radius 24, overflow hidden, height 500px, background #111111, entering from opacity 0 y 40 filter blur 12px to opacity 1 y 0 filter blur 0, duration 0.8s easeOut, delay 0.4s, viewport once with margin -60px. Inside it three slides /banner-1.png, /banner-2.png, /banner-3.png (sourced from qclay.design/lovable/pallet/banner-1.png through banner-3.png) are stacked as absolutely positioned img tags filling inset 0 with object-fit cover and object-position center top. Each slide animates opacity to 1 if its index equals activeSlide otherwise 0, and scale 1 if active otherwise 1.04, transition duration 0.5s easeInOut. The component holds activeSlide in useState starting at 0 and runs a setInterval every 3000ms that advances activeSlide to (activeSlide + 1) mod 3, with cleanup on unmount and on activeSlide change.

Inside the banner at top 24px right 24px z-index 10 sits a row of 3 dot buttons gap 5px. Each dot has height 6px, the active one is 18px wide and rgba(255,255,255,0.95), inactive ones are 6px wide and rgba(255,255,255,0.45), border-radius 9999, no border, no padding, transition all 0.3s ease, cursor pointer; clicking a dot sets activeSlide to that index.

At bottom 28px left 28px sits the Watch CTA. It is a relative inline-block container with two pulsing ring spans behind it, both pointer-events none, both border-radius 9999 with no fill: ring one inset -8px, border 2px solid rgba(255,255,255,0.40), animating scale [1, 1.5] and opacity [0.8, 0], duration 2s, repeat Infinity, easeOut; ring two inset -4px, border 2px solid rgba(255,255,255,0.25), same animation but delay 0.5s. In front of the rings sits a motion.button at z-index 2, background white, color #111111, font-heading 15px weight 600, padding 12px 28px, border-radius 9999, no border, flex align-items center gap 8, label "Watch", whileHover scale 1.05 over 0.2s.

At bottom 28px right 28px sits a row gap 10px of two 44x44 circular motion.buttons, background rgba(255,255,255,0.90), border-radius 50%, box-shadow 0 4px 16px rgba(0,0,0,0.15), no border, flex centered, cursor pointer, whileHover scale 1.08 with background #FFFFFF over 0.2s. They render lucide ChevronLeft and ChevronRight icons at size 20, color #111111, with aria-labels "Previous slide" and "Next slide". Prev sets activeSlide to (activeSlide - 1 + 3) mod 3, Next sets activeSlide to (activeSlide + 1) mod 3.

### ASSETS & TOKENS

Place card-1.png through card-7.png and banner-1.png through banner-3.png in the public folder, downloaded from https://qclay.design/lovable/pallet/.

**Color tokens used directly.** Page background #F2F2F0, primary text #111111, brand red #C0392B (Section 2 highlight + @howard), brand teal #4ECDC4 (logo + Create strategy dot), brand blue #4D7EFF (@coplin), brand green #3DBF7A (@andrea), white #FFFFFF, plus translucent blacks rgba(0,0,0,0.45) for eyebrow text, rgba(0,0,0,0.55) for body copy, rgba(0,0,0,0.15) for button outlines, rgba(0,0,0,0.05) and rgba(0,0,0,0.06) for hover backgrounds.

**Easing tokens used throughout.** smoothEase [0.22, 1, 0.36, 1] for hero choreography and scroll cascade, hoverEase [0.34, 1.56, 0.64, 1] for snappy hover and re-reveal, easeOut for text reveals, easeInOut for slide cross-fades.

RESPONSIVE (required): the site must be fully responsive — it has to display and work correctly on mobile, tablet and desktop, with no horizontal scrolling at any screen width.
