Recreate this EXACT weather dashboard UI as a single self-contained HTML page (inline CSS, SVG icon sprite, no frameworks, no JS required). Pixel-faithful to the reference “Aurora Weather / Weather Forecast — Central Jakarta” liquid-glass dashboard.

═══════════════════════════════════════
TITLE / META
═══════════════════════════════════════
- Document title: Weather Forecast — Central Jakarta
- lang="en"
- viewport: width=device-width, initial-scale=1, viewport-fit=cover
- Fallback page bg: #04121b
- Color ink: #ffffff
- Antialiased Inter stack; font-feature-settings: "kern" 1
- html/body: height 100%; overflow hidden on desktop

═══════════════════════════════════════
FONTS (exact families + weights)
═══════════════════════════════════════
Use Inter + Inter Tight (SIL OFL). Preferred load:

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@500&display=swap" rel="stylesheet">

OR embed WOFF2 @font-face for:
- Inter 400, 500, 600, 700
- Inter Tight 500 only

Body font-family:
'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif

Headline (h1) font-family:
'Inter Tight', 'Inter', sans-serif
Weight 500, size calc(63*u), line-height calc(78*u), letter-spacing calc(.25*u)

═══════════════════════════════════════
ASSETS (exact URLs / files)
═══════════════════════════════════════
1) FULL-BLEED BACKGROUND (storm landscape photo, 1600×1200 JPEG):
   Local export from original file:
   ./assets/storm-background.jpg
   (Originally embedded as a data:image/jpeg;base64 URI inside CSS.)
   Subject: dramatic dark cumulonimbus storm clouds with multiple lightning bolts over a green field; cool teal-green / deep blue-black atmosphere.
   CSS:
   background-image: url("./assets/storm-background.jpg");
   background-size: cover;
   background-position: center 25%;
   background-repeat: no-repeat;

2) AVATAR PHOTO (only remote image in the original):
   https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&h=160&fit=crop&crop=faces&q=80&auto=format
   alt="Calfin Danang"
   loading="eager" decoding="async"
   onerror="this.remove()"  (falls back to inline SVG avatar #i-avatar)
   Circular crop 52×52 (desktop).

3) NO other remote assets. All icons are inline SVG <symbol>s.

═══════════════════════════════════════
SCALING SYSTEM (critical)
═══════════════════════════════════════
Reference canvas: 1357 × 871 CSS px.
Define:
:root {
  --u: min(100vw / 1357, 100dvh / 871);
  --ink: #ffffff;
  --glass: rgba(255,255,255,.155);
  --glass-line: rgba(255,255,255,.20);
  --e-out: cubic-bezier(.16,1,.3,1);
  --e-soft: cubic-bezier(.22,.61,.36,1);
  --e-pen: cubic-bezier(.37,.01,.2,1);
}
@supports not (height: 100dvh) {
  :root { --u: min(100vw / 1357, 100vh / 871); }
}
Every size/spacing uses calc(N * var(--u)). Layout is absolute / edge-anchored so there is never a blank band.

═══════════════════════════════════════
LIQUID GLASS LANGUAGE (exact recipes)
═══════════════════════════════════════
Stage vignette (::after on .stage, pointer-events:none):
  linear-gradient(105deg, rgba(4,16,24,.34) 0%, rgba(4,16,24,.20) 40%, rgba(4,16,24,.06) 78%, transparent 100%),
  linear-gradient(180deg, rgba(4,16,24,.12) 0%, transparent 22%),
  linear-gradient(0deg, rgba(4,16,24,.07), rgba(4,16,24,.07));

SIDEBAR glass:
  background: linear-gradient(180deg,
    rgba(255,255,255,.125) 0%,
    rgba(255,255,255,.135) 13%,
    rgba(255,255,255,.098) 34%,
    rgba(255,255,255,.092) 100%);
  backdrop-filter: blur(calc(18*var(--u))) saturate(115%);
  -webkit-backdrop-filter: same;
  border-radius: calc(26*var(--u));

TOOL BUTTONS / CHIP glass:
  background: rgba(255,255,255,.15)  /* tools */  /  rgba(255,255,255,.175) /* chip */
  backdrop-filter: blur(calc(16*var(--u))) saturate(115%);
  tools: circle 52×52; chip: pill height 36, radius 18, padding-x 15

RIGHT RAIL CARDS glass (the main “liquid glass” panels):
  background: linear-gradient(180deg,
    rgba(255,255,255,.20) 0%,
    rgba(255,255,255,.258) 24%,
    rgba(255,255,255,.252) 78%,
    rgba(255,255,255,.232) 100%);
  backdrop-filter: blur(calc(26*var(--u))) saturate(118%);
  border-radius: calc(24*var(--u))  /* big card: 26 */

Specular sheen coda (cards + chip):
  ::after width 38%, gradient
  linear-gradient(100deg, transparent 0%, rgba(255,255,255,.17) 50%, transparent 100%);
  skewX(-18deg); animation sheen 1.15s var(--e-soft) 2.55s 1 both;
  @keyframes sheen { from { transform: translate3d(-150%,0,0) skewX(-18deg) }
                      to   { transform: translate3d(260%,0,0) skewX(-18deg) } }

Do NOT use opaque white cards, heavy drop shadows, or purple gradients. Glass must feel frosted over the storm photo.

═══════════════════════════════════════
LAYOUT STRUCTURE (desktop absolute positions)
═══════════════════════════════════════
.stage { position:fixed; inset:0; overflow:hidden; }

1) LEFT SIDEBAR (.sidebar)
   left:16u  top:14u  bottom:7u  width:72u
   flex column, align center
   padding-top:22u  padding-bottom:52u
   - Active white pip: left:-2u  top:131u  width:5u height:29u radius:3u
     box-shadow: 0 0 10u rgba(255,255,255,.55)
   - Logo SVG 40×40 (wave-circle mark, rounded square rx=12, white stroke waves)
   - Nav: margin-top 57.5u, gap 43u, icons 23×23 white
     Links aria-labels: Dashboard (aria-current=page), Reports, Explore regions, Calendar, Settings
   - Logout at bottom: Sign out

2) HEADER (.header)
   top:22u  left:126u  right:37u  height:52u
   Left:
     "Welcome" — 16u / weight 400 / color rgba(255,255,255,.93)
     "Calfin Danang" — 19.5u / weight 700 / letter-spacing -0.35u / margin-top 13u
   Right tools gap 16u: Add location (+), Search, Notifications, avatar

3) HERO (.hero)
   left:126u  top:136u  max-width:560u
   Chip text EXACTLY: Weather Forecast
   H1 EXACT spelling (keep the typo): 
     line1: "Strom"
     line2: "with Heavy Rain"
     Each line wrapped as <span class="ln"><span>…</span></span> for mask reveal
     H1 margin-top 9u (below the chip)
   Blurb EXACT copy (with soft line breaks as in original):
     "Partly cloudy with occasional snow showers. High around 50°F.
      Wind from the east 11 to 21 mph. Snow chance is 40%, with
      rainfall expected to be less than an inch."
   Blurb: margin-top 14u, width 480u, 15.2u / lh 24u / weight 500 / tracking -0.3u / color rgba(255,255,255,.95)

4) FORECAST STRIP (.forecast)
   left:126u  right:396u  bottom:99u
   Hourly/daily temps row (space-between):
     11° cloud | 13° cloud2 | 14° cloud2 | 10° hail | 19° sun | 12° cloud
     Temp type: 37u weight 400 tracking -0.7u
   SVG wave chart viewBox="0 0 835 230" preserveAspectRatio="none"
     height 230u, margin-top 43u, width 100%
     Fill path + 3 stroked outline paths (stroke-width 6.2@opacity.17, 4.6@.26, 3.4@1)
     Stroke uses horizontal white opacity gradient #wg
     Fill uses #wf + vertical fade mask #wfade + clipPath #wclip / #wclipr for wipe-in
       #wf: horizontal linearGradient (x1=0 y1=0 x2=1 y2=0), white (#fff) stops
         offset→opacity: 0→0, .15→.10, .3→.32, .5→.75, .62→.95, .72→.85, .85→.50, 1→0
       #wfade: mask whose rect covers the chart, filled with a vertical linearGradient
         (x1=0 y1=0 x2=0 y2=1), white stops offset→opacity: 0→1, .47→.56, .67→.39, 1→.06
       Both gradients in objectBoundingBox units (the default; do not switch them to
       userSpaceOnUse with 0–1 coordinates, or Chrome draws nothing).
     Use pathLength="1" + stroke-dasharray:1 for drawLine animation
     Exact cubic path (the 3 stroked lines):
       M0,79 C35,70 65,55 100,55 C125,55 145,60 170,60 C230,60 280,23 337,23 C425,23 455,75 503,75 C560,75 600,13 663,13 C725,13 785,84 820,85 L835,86
     Fill path: the same path closed to the bottom with L835,230 L0,230 Z
   Days under chart (margin-top -31u):
     Sunday Monday Tuesday Wednesday(on/active weight 600) Thursday Friday
     Font 18u weight 500 color rgba(255,255,255,.88); .on = #fff weight 600

5) RIGHT RAIL (.rail)
   right:38u  top:134u  bottom:95u  width:310u
   flex column gap 20u
   Card A (.card.big):
     padding 26u 30u 24u (top / sides / bottom)
     Central Jakarta + pin icon (place: 18.5u weight 500)
     10° C  (big-temp 92u weight 500 tracking -4.4u, margin-top 14u; “C” in <i>)
     metrics: 19 mph (wind) | 40% (drop) | 15km/h (gust)  (15.5u, gap 20u)
   Card B (.card.row height 120u):
     row cards: padding 0 20u; country 15u; city 18.5u weight 600;
     condition 15.5u; temperature 40u
     Indonesia / North Jakarta / Mostly Sunny | 12° cloud
   Card C:
     Indonesia / Bandung / Cloudy | 10° cloud
   Card D:
     Indonesia / South Jakarta / Sunny | 14° cloud2

═══════════════════════════════════════
ICON SPRITE (inline SVG symbols, white/currentColor)
═══════════════════════════════════════
Implement exact symbols: i-grid, i-chart, i-globe, i-cal, i-gear, i-out,
i-plus, i-search, i-bell, i-pin, i-wind, i-drop, i-gust,
i-cloud, i-cloud2, i-hail, i-sun, i-avatar (vector fallback portrait).
Paste this sprite at the top of <body> and use them as <svg><use href="#i-…"/></svg>:
```html
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
<defs>
  <symbol id="i-grid" viewBox="0 0 24 24">
    <rect x="3" y="3" width="8" height="8" rx="2.3" fill="currentColor"/>
    <rect x="13" y="3" width="8" height="8" rx="2.3" fill="currentColor"/>
    <rect x="3" y="13" width="8" height="8" rx="2.3" fill="currentColor"/>
    <rect x="13" y="13" width="8" height="8" rx="2.3" fill="currentColor"/>
  </symbol>
  <symbol id="i-chart" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5"/>
    <path d="M8.5 12.5v3.5M12 9v7M15.5 11v5"/>
  </symbol>
  <symbol id="i-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
    <path d="M19.2 11.3a8.2 8.2 0 1 0-7.9 8.2"/>
    <path d="M11 3.1c-2.3 2.2-3.4 5-3.4 8.2s1.1 6 3.4 8.2M11.6 3.1c2 2 3.1 4.5 3.3 7.4"/>
    <path d="M3.4 8.6h15.2M3.3 14h7"/>
    <circle cx="17.3" cy="17.3" r="2.9"/>
    <path d="M19.4 19.4l2 2"/>
  </symbol>
  <symbol id="i-cal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <rect x="3.5" y="5" width="17" height="15.5" rx="3.6"/>
    <path d="M3.5 9.8h17M8 3v3.6M16 3v3.6"/>
    <g fill="currentColor" stroke="none">
      <circle cx="8.2" cy="13.4" r="1.05"/><circle cx="12" cy="13.4" r="1.05"/><circle cx="15.8" cy="13.4" r="1.05"/>
      <circle cx="8.2" cy="16.8" r="1.05"/><circle cx="12" cy="16.8" r="1.05"/><circle cx="15.8" cy="16.8" r="1.05"/>
    </g>
  </symbol>
  <symbol id="i-gear" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
    <circle cx="12" cy="12" r="3.2"/>
  </symbol>
  <symbol id="i-out" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M13.5 4h3.8A2.7 2.7 0 0 1 20 6.7v10.6a2.7 2.7 0 0 1-2.7 2.7h-3.8"/>
    <path d="M15 12H4.5M8.6 7.8 4.4 12l4.2 4.2"/>
  </symbol>
  <symbol id="i-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
    <path d="M12 5v14M5 12h14"/>
  </symbol>
  <symbol id="i-search" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
    <circle cx="11" cy="11" r="6.4"/>
    <path d="M15.8 15.8 20 20"/>
  </symbol>
  <symbol id="i-bell" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6.2 16.5v-5.3a5.8 5.8 0 0 1 11.6 0v5.3l1.6 1.9H4.6z"/>
    <path d="M10.2 20.6a2 2 0 0 0 3.6 0"/>
  </symbol>
  <symbol id="i-pin" viewBox="0 0 24 24">
    <path fill="currentColor" fill-rule="evenodd" d="M12 2.2c-4 0-7.2 3.2-7.2 7.2 0 5.3 7.2 12.4 7.2 12.4s7.2-7.1 7.2-12.4c0-4-3.2-7.2-7.2-7.2zm0 4.5a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4z"/>
  </symbol>
  <symbol id="i-wind" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
    <path d="M3 8.5h9.5a2.5 2.5 0 1 0-2.5-2.5"/>
    <path d="M3 12.5h14.5a2.5 2.5 0 1 1-2.5 2.5"/>
    <path d="M3 16.5h7.5"/>
  </symbol>
  <symbol id="i-drop" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
    <path d="M12 3.4s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z"/>
  </symbol>
  <symbol id="i-gust" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
    <path d="M2.8 9.2h3.4M2.8 14.8h3.4"/>
    <rect x="8.4" y="7.4" width="12.8" height="9.2" rx="4.6"/>
    <path d="M12.2 12h5.2"/>
  </symbol>
  <symbol id="i-cloud" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
    <path d="M7.4 18.2h9.6a3.9 3.9 0 0 0 .5-7.8 5.6 5.6 0 0 0-10.7 1.1 3.4 3.4 0 0 0 .6 6.7z"/>
  </symbol>
  <symbol id="i-cloud2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
    <path d="M12.6 8.2a4.6 4.6 0 0 1 8.4 2.4 3.2 3.2 0 0 1-1.7 5.6"/>
    <path d="M5.4 19.4h8.8a3.4 3.4 0 0 0 .4-6.8 4.9 4.9 0 0 0-9.3 1 2.9 2.9 0 0 0 .1 5.8z"/>
  </symbol>
  <symbol id="i-hail" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
    <path d="M7.4 15h9.6a3.9 3.9 0 0 0 .5-7.8 5.6 5.6 0 0 0-10.7 1.1 3.4 3.4 0 0 0 .6 6.7z"/>
    <path d="M12 17.4v2.2"/>
    <circle cx="12" cy="21.6" r=".5" fill="currentColor"/>
  </symbol>
  <symbol id="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <circle cx="12" cy="12" r="3.8"/>
    <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.35 5.35l1.55 1.55M17.1 17.1l1.55 1.55M5.35 18.65l1.55-1.55M17.1 6.9l1.55-1.55"/>
  </symbol>
  <symbol id="i-avatar" viewBox="0 0 52 52">
    <circle cx="26" cy="26" r="26" fill="#5b6f76"/>
    <circle cx="26" cy="21" r="9" fill="#e9d8cc"/>
    <path d="M17 19c0-7 5-10 9-10s9 3 9 9c-2-3-5-4-9-4s-7 1-9 5z" fill="#3a2c24"/>
    <path d="M8 46c3-8 10-12 18-12s15 4 18 12a26 26 0 0 1-36 0z" fill="#2c3e4a"/>
  </symbol>
</defs>
</svg>
```
Logo: circular clip with 7 horizontal wavy polyline strokes + soft square. Exact markup (40×40):
```html
<svg viewBox="0 0 40 40" aria-hidden="true">
  <defs><clipPath id="logo-clip"><circle cx="20" cy="20" r="17"/></clipPath></defs>
  <rect x="1" y="1" width="38" height="38" rx="12" fill="rgba(255,255,255,.06)"/>
  <g clip-path="url(#logo-clip)" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="1,5.5 5,3.5 9,5.5 13,3.5 17,5.5 21,3.5 25,5.5 29,3.5 33,5.5 37,3.5 41,5.5"/>
    <polyline points="1,10.5 5,8.5 9,10.5 13,8.5 17,10.5 21,8.5 25,10.5 29,8.5 33,10.5 37,8.5 41,10.5"/>
    <polyline points="1,15.5 5,13.5 9,15.5 13,13.5 17,15.5 21,13.5 25,15.5 29,13.5 33,15.5 37,13.5 41,15.5"/>
    <polyline points="1,20.5 5,18.5 9,20.5 13,18.5 17,20.5 21,18.5 25,20.5 29,18.5 33,20.5 37,18.5 41,20.5"/>
    <polyline points="1,25.5 5,23.5 9,25.5 13,23.5 17,25.5 21,23.5 25,25.5 29,23.5 33,25.5 37,23.5 41,25.5"/>
    <polyline points="1,30.5 5,28.5 9,30.5 13,28.5 17,30.5 21,28.5 25,30.5 29,28.5 33,30.5 37,28.5 41,30.5"/>
    <polyline points="1,35.5 5,33.5 9,35.5 13,33.5 17,35.5 21,33.5 25,35.5 29,33.5 33,35.5 37,33.5 41,35.5"/>
  </g>
</svg>
```

═══════════════════════════════════════
ENTRY CHOREOGRAPHY (must match timings)
═══════════════════════════════════════
Keyframes:
- riseIn: opacity 0 → 1, translateY(var(--ry,14px)) → none
- slideL: from -26px X
- slideR: from +30px X + scale(.985)
- popIn: scale .7 → 1
- growY: scaleY 0 → 1 (pip)
- lineUp: translateY(115%) → none (headline mask)
- wipeDown / wipeRight (clip-path)
- drawLine: stroke-dashoffset 1 → 0
- wipeX: scaleX 0 → 1 on #wclipr (fill follows pen)
- sheen: as above

Beat timing (animation-fill-mode: both):
1. Sidebar slideL .92s delay .05s; logo popIn .70s @.26s;
   nav items riseIn .60s delays .36/.41/.46/.51/.56s; logout @.70s; pip growY .50s @.68s
2. hello riseIn .70s @.14s; who .80s @.22s;
   tools popIn .58s delays .30/.365/.43/.495s
3. chip wipeRight .80s @.44s;
   h1 line1 lineUp 1.05s @.56s; line2 @.67s;
   blurb wipeDown .90s @.90s (--e-soft)
4. cards slideR .95s delays .80/.92/1.03/1.14s;
   place/big-temp/metrics + row children staggered ~1.04–1.36s
5. temps riseIn delays 1.26…1.61s step ~.07s
6. Signature: .wline drawLine 1.60s --e-pen @1.50s;
   #wclipr wipeX 1.42s --e-pen @1.72s (fill ~220ms behind pen)
7. days riseIn from 2.10s step .055s
8. Coda sheen @2.55s

prefers-reduced-motion: reduce → kill all animations/transitions; hide sheen ::after; show chart fully drawn.

Mobile ≤860px: reflow to single scrolling column; --u: min(100vw/430, 1.22px);
sidebar becomes fixed bottom dock height 64u; cards/forecast order change; pip hidden;
sidebar/cards use riseIn instead of slideL/slideR.
≤420px: --u: calc(100vw / 430).

═══════════════════════════════════════
INTERACTION MICROSTATES
═══════════════════════════════════════
.nav a:hover → opacity 1 + translateY(-1u)
.tool:hover → background rgba(255,255,255,.24)
:focus-visible → 2u white outline, offset 2u

═══════════════════════════════════════
HARD CONSTRAINTS
═══════════════════════════════════════
- Keep the typo “Strom” (not Storm).
- Keep all copy, temps, cities, metrics exactly as listed.
- Absolute desktop composition on the 1357×871 unit grid — not a generic CSS Grid dashboard.
- Liquid glass via backdrop-filter + translucent white gradients + final specular sheen — not solid frosted panels.
- Chart must DRAW itself (stroke dash) then FILL wipe left→right.
- No purple theme, no Inter-default marketing look-alikes beyond the specified Inter/Inter Tight, no card shadows stacks, no emoji.
- Single HTML file preferred; background may be external file at ./assets/storm-background.jpg and avatar at the Unsplash URL above.

---

**Asset notes**
- **Background:** not a public CDN URL in the original — it was a ~238KB embedded JPEG. Use `./assets/storm-background.jpg` (exported from this project) or re-embed the same data URI.
- **Avatar:**  
  `https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&h=160&fit=crop&crop=faces&q=80&auto=format`
- **Fonts:** Google Fonts Inter 400–700 + Inter Tight 500.

RESPONSIVE (required): the site must be fully responsive — it has to display and work correctly on mobile, tablet and desktop, with no horizontal scrolling at any screen width.
