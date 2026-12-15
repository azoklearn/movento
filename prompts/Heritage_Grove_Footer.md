Create exactly ONE file, named `index.html`, in the project root.
Do not create any other file: no footer.html, no styles.css, no script.js, no assets
folder, no README, no config. Everything — markup, CSS, SVG icons — lives inside
`index.html`. If `index.html` already exists, overwrite it.

Build a single, self-contained, full-viewport website footer section. No build step,
no frameworks, no external JS. Only external resource allowed: Google Fonts.
Set the document title to "Heritage Grove — Footer".

=== BACKGROUND VIDEO (use these exact URLs verbatim, do not download or substitute) ===
Video (MP4):
https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260901_122529_931c22c8-8d2d-47c0-ad51-b97f56a91e42.mp4
Poster / reduced-motion still (WebP served under a .png URL, 1920x1086):
https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/4f690bd1-881a-4192-82f2-d714d34c8fb9.png

The clip is a 10s, 1080p, 16:9 loop of a hand-drawn teal ink landscape — misty layered
mountains, a still lake, pine-covered rocky outcrops on both edges, two cranes gliding
across a cream paper sky. Static camera. It is the section's only imagery.

=== FONTS ===
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Poppins:wght@300;400;500;600&display=swap
- Body/UI: Poppins, fallback "Helvetica Neue", Arial, sans-serif
- Brand wordmark only: Cormorant Garamond 500, fallback Georgia, serif

=== COLOR TOKENS (:root) ===
--ink: #175A67          (all text, icons, borders, button fill)
--ink-soft: #2A707C     (input placeholder, at .85 opacity)
--cream: #EAE3DE        (page + section background; set on html AND body AND .site-footer)
--max: 1440px
--fs-nav: clamp(.9rem, .55vw + .75rem, 1.02rem)
Button hover fill: #0F454F

=== DOM STRUCTURE ===
<footer class="site-footer">
  <div class="footer-media" aria-hidden="true">
    <video class="footer-bg" autoplay muted loop playsinline preload="auto" poster="[POSTER URL]">
      <source src="[VIDEO URL]" type="video/mp4">
    </video>
  </div>
  <div class="footer-inner">
    <div class="footer-grid">
      <div class="brand">…</div>
      <nav class="col" aria-label="Shop">…</nav>
      <nav class="col" aria-label="Heritage">…</nav>
      <nav class="col" aria-label="Care and service">…</nav>
      <div class="newsletter">…</div>
    </div>
    <div class="footer-bottom">
      <div class="socials">…</div>
      <nav class="legal" aria-label="Legal">…</nav>
    </div>
  </div>
</footer>

=== EXACT COPY ===
Brand wordmark: Heritage Grove
Blurb: Crafting digital experiences that connect, delight, and leave a lasting imprint
Contacts (icon + text rows, in order):
  envelope icon  → care@heritage.com   (mailto:care@heritage.com)
  phone icon     → +91 00000 00000     (tel:+910000000000)
  map-pin icon   → India               (plain <span>, not a link)
Column 1 heading "Shop": Full Collection / Vases / Tableware / Decor / Limited Releases / Gift Sets
Column 2 heading "Heritage": Our Roots / Our Craftwork / Responsibility / Join Us / Media Enquiry
Column 3 heading "Care & Service": FAQs / Shipping & Dispatch / Where's My Order / Talk To Us
   (use &rsquo; for the apostrophe in Where's)
Column 4 heading "The Letter":
   paragraph: Sign up for early notice on new arrivals, stories & members-only offers.
   form with visually-hidden <label for="nl-email">Email address</label>,
   <input id="nl-email" type="email" name="email" placeholder="Leave your email"
    autocomplete="email" required>, and a submit button aria-label="Subscribe"
    containing a right-arrow SVG.
Bottom bar left: Facebook, Twitter, Instagram, LinkedIn links (aria-labels, href="#")
Bottom bar right: Privacy Notice / Terms & Policies / Cookie Notice
Elements: the wordmark is <p class="brand-name"> (inside .brand-lockup with the SVG);
each column heading, including "The Letter", is <h2 class="col-title">.
The form is <form class="subscribe" action="#" method="post"> with no script (the page
has no JS): submitting it simply reloads the page. This is intended for the demo.
All headings are written in title case in the HTML and uppercased via CSS text-transform.

=== ICONS — inline SVG only, no icon fonts, no images ===
Contact + social + arrow icons: 24x24 viewBox, fill="currentColor" (arrow is
fill="none" stroke="currentColor" stroke-width="1.8", round caps/joins, path "M4 12h15M13 6l6 6-6 6").
Exact paths (one <path> each, viewBox="0 0 24 24"):
  envelope:  M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1 2.3V17h16V7.3l-7.4 5.6a1 1 0 0 1-1.2 0L4 7.3ZM5.7 7l6.3 4.8L18.3 7H5.7Z
  phone:     M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1L6.6 10.8Z
  map-pin:   M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z
  Facebook:  M12 2a10 10 0 0 0-1.56 19.88v-7H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v7A10 10 0 0 0 12 2Z
  Twitter (the bird, as in the preview — not the X logo):
             M22 5.9a8.2 8.2 0 0 1-2.36.65 4.12 4.12 0 0 0 1.8-2.27 8.2 8.2 0 0 1-2.6 1 4.1 4.1 0 0 0-7 3.74A11.65 11.65 0 0 1 3.4 4.74a4.1 4.1 0 0 0 1.27 5.48 4.1 4.1 0 0 1-1.86-.51v.05a4.1 4.1 0 0 0 3.3 4.02 4.1 4.1 0 0 1-1.86.07 4.1 4.1 0 0 0 3.83 2.85A8.23 8.23 0 0 1 2 18.4a11.6 11.6 0 0 0 6.29 1.84c7.55 0 11.67-6.25 11.67-11.67l-.01-.53A8.3 8.3 0 0 0 22 5.9Z
  Instagram: M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2Zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8A3.6 3.6 0 0 0 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6A3.6 3.6 0 0 0 16.4 4H7.6Zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z
  LinkedIn:  M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14Zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79ZM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68Zm1.39 9.94v-8.37H5.5v8.37h2.77Z
Brand mark: class="brand-mark", viewBox="0 0 96 120", fill="none",
stroke="currentColor", stroke-width="2" — an upright oval frame containing a small
sprig/seedling. Exact paths:
  <ellipse cx="48" cy="60" rx="45" ry="57"/>
  <path d="M48 88V46" stroke-linecap="round"/>
  <path d="M48 58c-8-2-14-8-16-16 9 0 15 5 16 16Zm0 0c8-2 14-8 16-16-9 0-15 5-16 16Z"/>
  <path d="M48 74c-9-2-15-8-17-17 10 0 16 6 17 17Zm0 0c9-2 15-8 17-17-10 0-16 6-17 17Z"/>
  <path d="M48 46c-6-3-9-9-8-16 6 3 9 9 8 16Zm0 0c6-3 9-9 8-16-6 3-9 9-8 16Z"/>
  <path d="M30 44c-5 1-9-1-12-5 5-2 9-1 12 5Zm36 0c5 1 9-1 12-5-5-2-9-1-12 5Z"/>

=== DESKTOP LAYOUT (>1100px) ===
.site-footer: position:relative; isolation:isolate; display:flex; flex-direction:column;
  min-height:100vh then min-height:100svh; overflow:hidden; overflow-wrap:break-word;
  background #EAE3DE; padding:
    clamp(2.25rem,4.5vh,4rem)
    max(clamp(1.25rem,4vw,4.5rem), env(safe-area-inset-right))
    max(clamp(1.5rem,3vh,2.75rem), env(safe-area-inset-bottom))
    max(clamp(1.25rem,4vw,4.5rem), env(safe-area-inset-left));
.footer-media: position:absolute; inset:0; z-index:-2; pointer-events:none;
.footer-bg (video): position:absolute; inset:0; width:100%; height:100%;
  object-fit:cover; object-position:center bottom; pointer-events:none.
  FULL-BLEED — there is NO scrim, veil, tint, blur or gradient over the video on desktop.
  Text sits directly on the artwork.
.footer-inner: position:relative; width:100%; max-width:1440px; margin:0 auto; flex:1;
  display:flex; flex-direction:column.
.footer-grid: display:grid; align-items:start; gap:clamp(1.5rem,3vw,3.25rem);
  grid-template-columns: minmax(240px,1.45fr) repeat(3,minmax(130px,.85fr)) minmax(260px,1.25fr);
.brand-lockup: flex, align-items:center, gap:clamp(.65rem,1vw,1rem)
.brand-mark: width:clamp(52px,4.4vw,74px); height:auto
.brand-name: Cormorant Garamond 500; font-size:clamp(1.85rem,2.5vw,2.9rem); line-height:1; margin:0
.brand-blurb: margin-top clamp(1.15rem,2.4vh,1.9rem); max-width:24ch; line-height:1.62
.contact-list: list-style none; margin-top clamp(1.15rem,2.4vh,1.9rem);
  column flex, gap clamp(.6rem,1.2vh,.95rem); each li flex/center with .85rem gap;
  icons 19x19; links no underline, underline on hover with text-underline-offset:3px
.col-title: margin 0 0 clamp(1.15rem,2.4vh,1.85rem); font-size clamp(.95rem,.5vw + .8rem,1.12rem);
  font-weight 600; letter-spacing .055em; text-transform uppercase
.link-list: column flex, gap clamp(.62rem,1.35vh,1.05rem); links inline-block, no underline,
  transition opacity .2s ease, transform .2s ease; hover → opacity .62 and translateX(2px)
.newsletter p: margin 0 0 clamp(1rem,2.2vh,1.6rem); max-width 32ch; line-height 1.62
.subscribe: flex row; width 100%; max-width 380px; border 1px solid var(--ink);
  background rgba(255,255,255,.4)
.subscribe input: flex:1; min-width:0; border 0; outline 0; background transparent;
  padding .95rem 1.05rem; font-family inherit; font-size var(--fs-nav);
  placeholder color var(--ink-soft) at .85 opacity;
  :focus-visible → box-shadow inset 0 0 0 2px rgba(23,90,103,.25)
.subscribe button: width clamp(56px,4vw,66px); no border; background var(--ink);
  color var(--cream); display:grid; place-items:center; transition background .2s ease;
  hover #0F454F; svg 22x22
.footer-bottom: margin-top:auto; padding-top clamp(2.5rem,6vh,4.5rem);
  flex row, align-items center, justify-content space-between, gap 1.25rem 2rem, flex-wrap wrap
.socials: flex row, gap clamp(.9rem,1.5vw,1.5rem); svg 26x26;
  hover → opacity .65 and translateY(-2px)
.legal: flex row, gap clamp(1.15rem,2.6vw,3rem), flex-wrap wrap; links underline on hover
.sr-only: absolute 1px/1px clip-rect visually-hidden helper
Also: *,*::before,*::after{box-sizing:border-box} and html{-webkit-text-size-adjust:100%}
body{margin:0;font-family:Poppins,"Helvetica Neue",Arial,sans-serif;font-size:var(--fs-nav);
  font-weight:400;line-height:1.5;color:var(--ink);background:var(--cream)}

=== RESPONSIVE — 5 breakpoints, in this order ===
@media (max-width:1100px)
  .footer-grid → 1fr 1fr 1fr; row-gap clamp(2rem,4vh,2.75rem)
  .brand and .newsletter → grid-column: 1 / -1
  .brand-blurb → max-width 42ch

@media (max-width:720px)   ← phones
  KEY CHANGE: the video stops being an absolute background and becomes a real
  flex item AFTER the copy, so nothing overlaps and nothing is zoom-cropped.
  .site-footer → height:auto; min-height:100svh; padding-right/bottom/left:0;
    overflow-x:hidden; overflow-y:visible
  .footer-inner → order:0; padding-right/left max(clamp(1.25rem,4vw,4.5rem), env(safe-area-inset-*));
    padding-bottom clamp(1.25rem,3vh,2rem)
  .footer-media → position:relative; inset:auto; order:1; flex-shrink:0; width:100%;
    height:auto; margin-top:auto; z-index:0
  .footer-bg → position:relative; inset:auto; width:100%; height:auto; max-width:100%;
    object-fit:contain; object-position:center bottom; transform:none; display:block
  .footer-grid → 1fr 1fr; gap clamp(1.75rem,5vw,2.25rem)
  .brand-blurb → max-width 34ch
  .footer-bottom → column, align-items flex-start, gap 1.5rem,
    padding-top clamp(2rem,7vh,3rem), padding-bottom clamp(1.25rem,3vh,2rem)
  .legal → gap 1.1rem 1.5rem
  Touch ergonomics (trade list gap for tap padding, ~40px targets):
    .link-list{gap:.2rem} .link-list a{padding:.55rem 0}
    .contact-list{gap:.25rem} .contact-list a,.contact-list span{padding:.4rem 0}
    .legal a{padding:.45rem 0}
    .socials a{padding:.3rem;margin:-.3rem} .socials svg{width:28px;height:28px}
  .subscribe input{font-size:16px;padding:1rem 1.05rem}  ← 16px stops iOS focus-zoom

@media (max-width:440px)
  :root{--fs-nav:.92rem}; .footer-grid{gap:1.35rem 1.25rem};
  .col-title{margin-bottom:.85rem}; .brand-blurb,.newsletter p{max-width:none};
  .subscribe{max-width:none}

@media (max-width:359px)
  .footer-grid → single column

@media (min-width:721px) and (max-width:1100px)   ← tablets
  Apply the identical bottom-of-page video treatment as the phone block above
  (.site-footer, .footer-inner, .footer-media, .footer-bg rules repeated verbatim),
  while keeping the 3-column grid and desktop touch/spacing rules.

@media (max-width:1100px)   ← soft seam, mobile + tablet only, never on desktop
  .footer-media::after — content:""; position:absolute; left/right/top:0;
  height:clamp(52px,16vw,120px); pointer-events:none; z-index:1;
  background:linear-gradient(to bottom,#EAE3DE 0%,rgba(234,227,222,.65) 38%,rgba(234,227,222,0) 100%)
  (this only blends the top edge of the clip into the page; it is NOT a scrim over the art)

Requirement: zero horizontal overflow at every width from 320px to 1440px.

=== ENTRANCE ANIMATIONS (CSS only, opacity + transform, no layout shift) ===
@keyframes rise-in  { from{opacity:0;transform:translate3d(0,14px,0)} to{opacity:1;transform:translate3d(0,0,0)} }
@keyframes fade-in  { from{opacity:0} to{opacity:1} }
.footer-bg → animation: fade-in 1.35s ease both
These all get `animation: rise-in .72s cubic-bezier(.22,1,.36,1) both`:
  .brand-lockup, .brand-blurb, .contact-list li, .col .col-title, .col .link-list li,
  .newsletter .col-title, .newsletter p, .subscribe, .socials a, .legal a
Delays (exact):
  .brand-lockup .04s | .brand-blurb .12s
  .contact-list li 1/2/3 → .2s / .28s / .36s
  Per-column stagger token: .footer-grid > .col:nth-child(2){--col-stagger:.16s}
    nth-child(3){--col-stagger:.24s} nth-child(4){--col-stagger:.32s}
  .col .col-title → var(--col-stagger,.2s)
  .col .link-list li:nth-child(1..6) → calc(var(--col-stagger,.2s) + .08s … + .48s) in .08s steps
  .newsletter .col-title .4s | .newsletter p .48s | .subscribe .56s
  .socials a 1–4 → .64s / .7s / .76s / .82s
  .legal a 1–3 → .7s / .78s / .86s

=== REDUCED MOTION ===
@media (prefers-reduced-motion:reduce)
  .footer-bg → display:none; animation:none
  .site-footer → background-color #EAE3DE + background-image url([POSTER URL]);
    background-position center bottom; background-size cover; background-repeat no-repeat
  nested @media (max-width:1100px) inside it → .site-footer{background-size:100% auto}
  .footer-media::after → content:none
  All rise-in elements → animation:none; .link-list a:hover,.socials a:hover → transform:none

=== DESIGN INTENT — do not "improve" these ===
1. NO overlay of any kind on the video on desktop: no gradient veil, no tint, no blur,
   no darkening. The copy sits directly on the artwork. This was deliberate.
2. Desktop is full-bleed cover. Portrait viewports (≤1100px) must NOT use cover — the
   16:9 clip would zoom ~2.5x and drag the cranes up through the link columns. It becomes
   a flow item under the copy at its own aspect ratio instead.
3. Everything is one file. No JS. The video is the only motion besides CSS keyframes.

=== DELIVERABLE ===
A single file at `index.html`. Nothing else. Do not split the CSS out, do not emit a
second HTML file, do not rename it.

RESPONSIVE (required): the site must be fully responsive — it has to display and work correctly on mobile, tablet and desktop, with no horizontal scrolling at any screen width.
