SCROLL MECHANIC — THE SCRUBBED VIDEO IS THE HERO (read this first, it overrides anything below):
There is NO separate autoplay hero above the scrub. The page opens directly on the sticky
scroll-scrub stage — it is the FIRST element on the page, nothing sits above it.
- ONE <video> element for the whole page. Do not load the clip twice.
- The video has NO autoplay and NO loop attributes, and you NEVER call .play().
- Frame 0 IS the landing state: on load the user sees currentTime = 0 as a still frame.
- Scroll position is the only thing that moves the video.
- The hero copy (headline, dimension annotations, scroll cue) sits on top of that same sticky
  stage as the first caption beat (progress 0.00), not in a section above it.
If the video plays by itself on load, you built two sections instead of one — start over.

Build a long-scroll cinematic landing page for a coachbuilder called GRAVEN CARROZZERIA (Drafting Works) using React, Tailwind CSS, and Lucide React icons. Use Zilla Slab (700 upright, 500 italic) for the wordmark and display headings, Inter Tight (300–600) for body copy, and IBM Plex Mono (400) for labels, annotations and specs, all from Google Fonts. The page is a tall scroll experience: one video is pinned full-bleed while the viewer scrolls, and scroll scrubs the video's playhead so the camera orbits a silver shooting brake while dimension lines and an orbit readout annotate it like a drawing on the board. Cool, precise, draughtsman's treatment; steel-grey lines on deep ink.

CONCEPT:

GRAVEN CARROZZERIA — a coachbuilder that draws its cars before they are built. The footage is a silver shooting brake in a slow orbit; scroll drives the camera around the car (ORBIT 000° → 140°) while the HUD dimensions it — overall length, height — as if it were a sheet on the drafting board. Everything reads like a drawing board: hairline rules, mono annotations, a steel accent, generous whitespace on dark.

BACKGROUND VIDEO — STICKY SCROLL-SCRUBBED:

The footage is NOT autoplayed on a loop. It is scrubbed by scroll. Build it like this:

- A tall outer container: <section> with height 500vh (h-[500vh]) and position: relative. This is the scroll track.
- Inside it, a sticky viewport: a div with position: sticky; top: 0; height: 100vh (then 100svh); width: 100%; overflow: hidden; background #000. The video and all pinned text live here. A ::after layer rgba(4,6,9,0.2) over the video darkens it slightly (the preview reads darker than the source clip).
- The <video> is object-cover, absolutely positioned, w-full h-full, inset-0, z-index 0. Attributes: muted, playsInline, preload="auto", crossOrigin="anonymous". NO autoPlay, NO loop, NO controls.
- Scroll-scrub logic: on scroll, compute progress = clamp((-rect.top) / (rect.height - window.innerHeight), 0, 1) where rect is the outer container's getBoundingClientRect(). Map to targetTime = progress * video.duration. Apply DAMPING via requestAnimationFrame: current += (target - current) * 0.1 each frame, then set video.currentTime = current only when Math.abs(target - current) > 0.01 (guard readyState >= 2 and isFinite(duration); try/catch for iOS). Smooth, deliberate, like a slow turntable.
- Guard the duration: only scrub after loadedmetadata fires and video.duration is finite.

Video URL: the shooting-brake orbit footage (bundled asset: https://zxdefgavgwfxastwmmjm.supabase.co/storage/v1/object/public/assets/graven.mp4)

BLUEPRINT GRID + COLD SCRIM:

Fixed pointer-events-none overlays behind the text, above the video:
- Grid overlay z-index 1, opacity 0.10: two repeating-linear-gradients (90deg and 0deg) of rgba(154,164,174,0.5) 1px lines every 160px, so a faint drawing-board grid sits over the footage.
- Text-readability scrim z-index 2: a bottom mask over backdrop-blur-sm — mask-image: linear-gradient(to top, black 0%, transparent 42%) — keeps low text crisp without lifting the ink around the car.

FONT:

Import Zilla Slab (700, and italic 500) for the wordmark and all display headings; Inter Tight (weights 300–600) for body and sub-copy; IBM Plex Mono (weight 400) for kickers, annotations, dimension labels, and spec cells. Set font-family: 'Inter Tight', sans-serif on the body. Headings use Zilla Slab 700 (fallback Rockwell, Georgia, serif) with slightly negative letter-spacing; emphasis words are Zilla Slab italic 500 in #c9d7ec. Mono labels are uppercase, text-[11px] with wide tracking.

GRAIN:

Fixed pointer-events-none div z-index 3, opacity 0.05, mix-blend-mode: overlay, inline SVG feTurbulence data-URI (fractalNoise, baseFrequency 0.9) — keeps the ink ground from banding.

REUSABLE .liquid-glass CLASS (exact):

background: rgba(255, 255, 255, 0.01); background-blend-mode: luminosity;
backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
border: none; box-shadow: inset 0 1px 1px rgba(255,255,255,0.1);
position: relative; overflow: hidden;
::before — position: absolute; inset: 0; border-radius: inherit; padding: 1.4px;
background: linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.15) 20%, rgba(255,255,255,0) 40%, rgba(255,255,255,0) 60%, rgba(255,255,255,0.15) 80%, rgba(255,255,255,0.45) 100%);
-webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
-webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none;

SIGNATURE — DRAWN RULES + DIMENSION LINES:

.rule { height: 1px; background: linear-gradient(90deg, transparent, rgba(154,164,174,0.8), transparent); }
.rule-v { width: 1px; background: linear-gradient(180deg, transparent, rgba(154,164,174,0.65), transparent); }
.dim-label { color: #9aa4ae; font-family: 'IBM Plex Mono'; letter-spacing: 0.28em; }
Use thin .rule dividers under kickers and .rule-v between spec cells so the layout looks traced on the same board.

ANIMATIONS:

@keyframes blurFadeUp — From: opacity 0; filter: blur(20px); transform: translateY(40px). To: opacity 1; filter: blur(0); transform: translateY(0). Class .animate-blur-fade-up: animation: blurFadeUp 1.1s ease-out forwards; initial opacity 0. Stagger via inline animationDelay.
@keyframes drawLine — from { transform: scaleX(0); } to { transform: scaleX(1); } (transform-origin: left) so every .rule "draws" in when a beat reveals — like a line pulled across the sheet. A drawLineV twin (scaleY, transform-origin top) draws the vertical dimension line.
Each scroll beat's text fades in on enter (IntersectionObserver, threshold 0.4, add .animate-blur-fade-up once) and its rules run drawLine. The beats are NOT keyed to scroll progress: they are stacked in a section AFTER the sticky video and simply reveal as they enter the viewport.

NAVBAR (fixed, z-index 50):

Fixed top-0 w-full, height 76px, padding 0 64px, flex justify-between items-center, no background and no blur (the bar itself is pointer-events none, its children auto).
- Left: wordmark "GRAVEN CARROZZERIA" in Zilla Slab 700, 27.5px, letter-spacing 0.07em, uppercase, line-height 1. blur-fade-up 0ms.
- Right: IBM Plex Mono line "DRG N° 001 · SHOOTING BRAKE · SCALE 1:1", 12.5px, tracking 0.2em, uppercase, color rgba(222,226,234,0.78). blur-fade-up 150ms. Hidden below sm.
- A 1px hairline rgba(255,255,255,0.16) along the bottom of the bar, from 64px to 64px, drawn in (drawLine, 120ms).
- No nav links, no CTA button, no hamburger menu.

DIMENSION HUD (on the sticky stage, z-index 10, pointer-events none; replaces any progress rail — there is none):

Dimension colour: rgba(205,214,220,0.74). All labels IBM Plex Mono 11px, tracking 0.2em, uppercase.
- Overall length: top 84px, left/right 112px (64 + 48). Label "4 987 — OVERALL" centred above a 1px horizontal line with small 45° tick arrowheads (6px) at both ends. Line draws in at 380ms, label blur-fades at 420ms.
- Height: a 1px vertical line at left 64px, from top 20.5% to bottom 21%, with a 120px gap in its middle where the label "1 322 — HEIGHT" sits rotated −90deg; arrowheads at both ends. Line draws down at 420ms, label fades at 520ms.
- Orbit readout: top 182px, right 112px: an 86px line, then "ORBIT 000°", color rgba(214,220,224,0.8). The value is Math.round(progress × 140), zero-padded to three digits (000 → 140). blur-fade-up 560ms.
- Coordinate pill: fixed bottom-right (right 28px, bottom 20px, z-index 45), background #e9efe6, color #3c4246, IBM Plex Mono 10.5px, tracking 0.16em, padding 6px 12px 5px, radius 1px: "E 0000.0 · N 0000.0 · GRID 10". On mouse move, E = x / innerWidth × 4987 and N = (innerHeight − y) / innerWidth × 4987, one decimal, zero-padded to 6 characters. It fades in at 300ms and hides once the scroll track's bottom is above 60% of the viewport.

HERO BEAT (first viewport, low-left):

Inside the sticky viewport, z-index 10: a block at left/right 64px, bottom 0, height 143px.
- A 1px hairline rgba(255,255,255,0.16) across its top (drawLine, 200ms).
- Headline "The long roof, honoured." — Zilla Slab 700, 69px, line-height 1, letter-spacing -0.012em, white, nowrap, positioned bottom 50px. "honoured." is an <em> in Zilla Slab italic 500, color #c9d7ec. blur-fade-up 120ms.
- Scroll cue on the right (bottom 64px): "SCROLL TO ORBIT ↓" IBM Plex Mono 11px, tracking 0.24em, color rgba(225,230,236,0.82); the arrow bounces gently (4px, 1.8s). blur-fade-up 680ms. It fades out once progress > 0.02.
- No metadata row, no kicker above the headline, no sub-line, no CTA.

SCROLL BEATS (4 — stacked in a section AFTER the sticky video, alternating sides, z-index 10, solid #0c0f13 background with a faint 40px grid of rgba(154,164,174,0.05) lines, padding 140px 64px 120px). Each: a mono kicker with a drawn 120px .rule beneath, a Zilla Slab 700 heading (clamp(40px,5vw,72px), line-height 1), one Inter Tight 300 sub-line (18px, white/60, max-w 32rem), and a 3-cell spec row divided by .rule-v hairlines (IBM Plex Mono values 14px + 10px dim labels).

Section head before the beats: kicker "SHEET SET 0001 · FOUR DRAWINGS", rule, heading "Drawn before it's built." (Zilla Slab 700, clamp(44px,6.4vw,96px), line-height 0.95), sub "Every object begins as a line. The car you just orbited started as four sheets on the board."

BEAT 1 — THE SHEET (left):
Kicker "01 · THE SHEET".
Heading "A blank field." Sub "It starts with nothing but a border and a title block — the whole object still only an intention."
Spec: "SIZE · A1" | "MEDIUM · vellum" | "MARKS · 0".

BEAT 2 — THE FRAME (right):
Kicker "02 · THE FRAME".
Heading "Lines find their order." Sub "Construction lines lay down the geometry — axes, centres, and the bones the drawing will hang on."
Spec: "AXES · 3" | "TOLERANCE · ±0.1mm" | "PROJECTION · first-angle".

BEAT 3 — THE SECTION (left):
Kicker "03 · THE SECTION".
Heading "Cut it open." Sub "A section reveals the inside — hatching, wall thickness, and how every part meets the next."
Spec: "CUT · A–A" | "HATCH · 45°" | "WALL · 2.4mm".

BEAT 4 — THE BUILD (centered, final):
Kicker "04 · THE BUILD".
Heading "Ready to make." — "make." in an <em>: Zilla Slab italic 500, color #c9d7ec. Sub "Fully dimensioned, checked, and signed. The line becomes a thing you can hold."
Spec: "STATUS · released" | "CHECKED · yes" | "SHEETS · 6".
Final CTA row: "See the work" (bg-[#9aa4ae] text-[#0c0f13] rounded-full px-7 py-3 font-medium + Lucide ArrowRight) + "Read the method" (rounded-full liquid-glass px-7 py-3 text-white + Lucide BookOpen). blur-fade-up staggered.

FOOTER (after the tall container, solid bg #0c0f13):
Full-width .rule, then px-6 md:px-12 py-10 flex flex-col sm:flex-row justify-between gap-4 text-xs text-white/40: left small "GRAVEN" wordmark (Zilla Slab 700, 15px, tracking 0.12em, white/80) + "Graven Carrozzeria — Drafting Works · Sheet set 0001", right "Work · Method · Studio · Contact".

COLOR PALETTE:

Background: deep drafting-ink #0c0f13 (bg-[#0c0f13]).
Text: white, white/60–white/70 for sub-copy and labels.
Accent: #9aa4ae (steel/draughtsman grey) — kickers, drawn rules, spec labels, the one solid CTA.
Emphasis: #c9d7ec (ice blue) — the italic Zilla Slab words ("honoured.", "make.").
Coordinate pill: #e9efe6 background, #3c4246 text.

STAGGER TIMING SUMMARY:

Intro: Wordmark 0ms · headline 120ms · nav hairline 120ms · DRG line 150ms · hero hairline 200ms · overall line 380ms · overall label 420ms · height line 420ms · height label 520ms · orbit readout 560ms · scroll cue 680ms.
Per beat (on intersect): kicker 0ms · rule draw 120ms · heading 200ms · sub 320ms · spec row 440ms · (Beat 4 CTAs 560/680ms).

RESPONSIVE BREAKPOINTS:

Below lg (<1024px): side padding 32px, hero headline 60px, beats tighten padding.
Below md (<768px): scroll container h-[360vh]; hero headline 46px and allowed to wrap (max-width 9.5em, line-height 1.02), hero block height 196px, scroll cue moves to the top of the hero block; HUD insets shrink to padding + 16px.
Below sm (<640px): side padding 20px, navbar 64px tall, wordmark 19px, DRG line hidden, headline 40px, vertical dimension at left 14px (top 24%, bottom 30%), orbit readout at top 140px with a 40px line, coordinate pill smaller (9px, right/bottom 12px), spec rows stack to 1 col with horizontal .rule dividers instead of vertical.
md+ : alternating beat sides, larger display sizes, vertical .rule-v spec dividers.
Respect prefers-reduced-motion: skip the damped scrub (seek directly), draw rules instantly, reveal text with a plain fade (no blur), stop the cue bounce, and hide the grain.

RESPONSIVE (required): the site must be fully responsive — it has to display and work correctly on mobile, tablet and desktop, with no horizontal scrolling at any screen width.