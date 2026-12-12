# Record Wall — interactive living-room wall with a pull-out vinyl shelf

Build a single full-viewport interactive scene as one HTML file with plain CSS and vanilla JavaScript (no libraries). A photograph of a bright white living room fills the screen; its big blank back wall carries a projected smart-home music interface, and a row of 44 vinyl record spines stands on the low ledge beneath it. The visitor browses a row of album covers on the wall, or pulls a record from the shelf: the sleeve rises out of its spine and unfolds on the wall, the vinyl slides out from behind it, a tonearm appears, and pressing play drops the needle and spins the record with a small generated groove. The wall always stays white — there is no colour change when a record is pulled. Recreate every value, string and asset below exactly.

## 1. Fonts and tokens

- UI font: **Manrope** (400, 500, 600, 800) from Google Fonts; fallbacks "Helvetica Neue", Arial, sans-serif.
- Mono font: **JetBrains Mono** (400, 500); fallbacks ui-monospace, Menlo, monospace.
- Ink `#17181c`; soft text = ink at 46 % opacity; page fallback background `#e9e9ec`; tooltip background ink with white text.
- Main easing cubic-bezier(.2, .8, .2, 1).
- The page never scrolls (html and body hidden overflow); text is not selectable.

## 2. Scene and coordinate system

- Room photo (2752×1536, 16:9): `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090202_4d0fafbd-23da-4c57-9c79-70ab572912b6.png&w=2400&q=88`
  A minimalist all-white room shot straight on: a huge blank wall with a faint lilac tint, a long low white ledge along its foot, a grey felt lounge chair on chrome legs at lower left, a round white coffee table with a small black box in the foreground, a white sideboard with a black turntable on the right.
- The photo is laid out on a fixed **1600 × 893 design canvas** which is scaled uniformly to *cover* the viewport and centred (scale = max(viewport width / 1600, viewport height / 893)); everything else is positioned in canvas pixels on top of it, so all elements stay locked to the photograph at any size.
- Wall area on the canvas: x 240–1265, y 62–640. Ledge: the spines stand with their feet at y ≈ 669, from x 420 to x 1226.
- **Responsive rule**: on narrow or tall viewports the photo is cropped at the sides; the interface box is the part of the wall that is actually visible (8 px inset), and the shelf shows only as many spines as fit in the visible ledge width (18.3 px each). Below 700 canvas px of visible wall, hide the weather block and bell, shrink the big title to 27 px, limit the title block to 58 % width, and reduce the player to its three buttons. The pulled sleeve, its disc and the tonearm need 424 canvas px side by side: when the visible wall is narrower than that plus 16 px, scale the three together by (visible width − 16) / 424 (about 90 % on a phone).

## 3. Wall interface (always visible)

- **Header** (28 px inset from the wall's sides, 22 px from its top, space-between):
  - Left: a 34 px round avatar photo `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091142_4df1dac5-3f19-4814-8d95-b9e4deee83cf.png&w=160&q=88`, the name **"Michael"** (16 px, weight 500) and under it "⇥  Logout" (10 px, soft).
  - Right, 34 px apart: a thin outline cloud-and-sun icon with **"18°C"** over "Little bit cloudy"; a centred live clock — current time as HH:MM (24 h) over the date as "Monday 30 November" (weekday, day, month; refreshed every 15 s); then a small bell icon separated by a 1 px vertical rule.
- **View toggle**, centred at the top of the wall (26 px down): a two-segment outlined control in 9 px mono, in normal case, not uppercase — "Wall" and "Shelf" — the active segment filled ink with white text. "Wall" puts the current record back; "Shelf" pulls the cover currently in focus.
- **Hint**, centred low on the wall just above the spines: "Pull a record from the shelf" in 9 px uppercase mono, soft; hidden while a record is out.

## 4. Wall view: cover row

- A horizontal strip 158 px below the wall's top, 250 px tall, clipped to the wall, holding the twelve album covers as 120 × 120 squares with 9 px gaps, 4 px corner radius and a soft violet-tinted drop shadow (0 14px 26px −14px).
- One cover is "in focus": it is scaled 1.3×, gets 22 px extra margin on each side and sits exactly at the horizontal centre of the wall; under it a centred caption — artist (weight 600), album title, year (soft) — in 10 px.
- Changing focus slides the whole row (0.7 s) and re-scales the covers (0.6 s). Starts focused on the sixth cover.
- Interaction: drag left/right (one cover per 129 px, grab / grabbing cursor), mouse wheel or trackpad (one step per gesture), left/right arrow keys, or click any cover to focus it. Clicking the focused cover pulls that record.
- When a record is pulled the row fades out and drops 18 px.

## 5. The shelf

- 44 spines standing side by side on the ledge, each 17.4 px wide with a 0.9 px gap, heights varying deterministically between 101 and 111 px, each leaning by a tiny fixed angle (within ±0.85°) around its foot. A soft blurred contact shadow runs under the row.
- Each spine is a flat colour with a light highlight on its left edge and a dark inner shadow on its right, tiny rounded top corners; text runs bottom-to-top: the album title in 6.6 px Manrope 800 uppercase followed by the artist in 5.2 px mono at 75 % opacity; at the foot a small ring with a centre dot (a record glyph). Text is cream `#f6f3ec` on dark spines and ink on light ones (by luminance).
- Hover or keyboard focus lifts a spine 12 px and shows a dark tooltip above it: title (600) and artist (60 %).
- Pulling an illustrated record also moves the cover row to that album, so the row is already on it when it comes back.
- The pulled spine stays raised 34 px and slightly darkened until the record is put back.
- Order: the twelve illustrated albums are spread evenly through the shelf, each followed by three (every third one by two) of the plain albums.

### 5.1 The twelve illustrated albums (covers are 1:1 images)

1. **Cautionary Bloom** — Odessa Vale, 2017 · spine colour `#f2d312` · grade VG+ · €30 · first track "Moth Season" · yellow sleeve with a black engraved moth and wildflowers
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090400_76b6c330-8f70-4c36-835d-34f2bb31b76c.png&w=800&q=85`
2. **Salt Arcade** — The Paper Moths, 2011 · spine colour `#d8ccb0` · grade NM · €26 · first track "Low Tide Hymn" · cream paper sleeve with a teal diving helmet and crossed oars
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091108_3bedfa0b-da92-44d1-88ea-c2f3a8693981.png&w=800&q=85`
3. **Mesa Hours** — Lumen Kato, 2019 · spine colour `#2c8c84` · grade NM · €28 · first track "Dry Lightning" · teal sky over a red desert mesa
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090438_64a26b3b-b0ef-47e6-90e6-d972bca28c84.png&w=800&q=85`
4. **Slow Orbit** — Wren Halloway, 2021 · spine colour `#e7c2c3` · grade M · €34 · first track "Apogee" · dusty pink sleeve with a pale moon and a falling dancer
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090504_0e399c06-9148-4e0c-bbd5-5535103f5ca0.png&w=800&q=85`
5. **Third Summer** — Kid Meridian, 2016 · spine colour `#ee4f4d` · grade VG+ · €24 · first track "Blue Jacket" · coral clouds and a cyclist in a blue jacket
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090544_acb269ad-4031-4c64-8d4b-ab755b86cec1.png&w=800&q=85`
6. **Profile in Grey** — Imani Rhodes, 2014 · spine colour `#18181a` · grade NM · €32 · first track "Upturned" · black-and-white profile portrait
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091343_6b4e429d-c76b-47ba-b24a-32e075a56f13.png&w=800&q=85`
7. **Kaleido** — Sable Arcade, 2009 · spine colour `#d65f2a` · grade VG · €19 · first track "Diamond Eyes" · painted patchwork of diamonds and eyes
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090724_281119a3-bfb3-43e1-b1d9-115c6464875b.png&w=800&q=85`
8. **Night Swim** — Nova Tern, 2022 · spine colour `#222a6c` · grade M · €36 · first track "Portal" · indigo dunes with a glowing violet doorway
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090751_d9ffd9d8-0b0c-4024-b6a5-b6eb642138a0.png&w=800&q=85`
9. **Soft Machines** — Halcyon Dept, 2018 · spine colour `#d61f5b` · grade NM · €27 · first track "Bloomfilter" · blurred bands of pink, crimson and green
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090846_980d0c2a-fb8e-4042-b673-c450a322bbbd.png&w=800&q=85`
10. **Field Recordings** — Marlo Finch, 2013 · spine colour `#b6995c` · grade VG+ · €22 · first track "Bare Tree" · film photo of a golden field with a bare tree
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091235_e3b77c94-f495-40b5-b2bb-949a99ba064a.png&w=800&q=85`
11. **Red Room** — Ottoline, 2020 · spine colour `#c5141d` · grade NM · €29 · first track "Eyes Closed" · red duotone portrait with braids
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091006_ee5809cd-2a07-4a43-b98a-09c8250bb061.png&w=800&q=85`
12. **Static Bloom** — Glass Canyon, 2015 · spine colour `#0d0d0f` · grade VG+ · €25 · first track "Carrier Wave" · black sleeve with a white sine wave
   `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091037_9f5d0ca4-8c4a-4348-85da-85a2153b2c61.png&w=800&q=85`

### 5.2 Thirty-two plain albums (title — artist (colour))

Harbour Lights — Tessa Quill (#3d6b8e); Paper Planets — Moss & Ivory (#8a9a5b); Good Static — Rue Calder (#e08a2e); Lowlands — The Fennel Club (#5c4a3d); Undertow — Mira Sol (#1f4e5f); Golden Hour Tapes — Bo Lindqvist (#d9a441); After the Parade — June Okafor (#b23a48); Small Engines — Pilot Year (#6c757d); Velvet Static — Anouk Vey (#6a3d9a); Northern Rooms — Hollis Park (#3a5a40); Saltwater Hymns — Dune Choir (#7fb7be); Plain Language — Ada Brandt (#e9e2d0); Long Division — Kestrel Hours (#c1440e); Second Light — Yuki Marrow (#f0a6ca); Night Buses — Tom Ferrant (#14213d); Green Room — Sunday Static (#2a9d8f); Loose Change — Petra Vale (#9c6644); Halfway Houses — The Quiet Sea (#577590); Tangerine Sky — Lola Beck (#f3722c); Open Windows — Arlo Senn (#a7c957); Minor Planets — Odd Numbers (#4a4e69); Paper Tigers — Ines Roux (#e63946); Slow Dissolve — Hana Whit (#cdb4db); Bright Corners — Field Day (#ffb703); Cold Harbour — Elias Rook (#264653); Sugar Glass — Mono Lake (#ff8fab); The Long Way — Cass Arden (#606c38); Quiet Riot Act — Vera Lune (#22223b); Tin Roof — Delta Fold (#bc6c25); Swimmers — Oslo Fern (#48cae4); Homecoming — Nell Travers (#7f5539); Parallels — Atlas Minor (#e5e5e5)

Each plain album gets a drawn square sleeve in its own colour with the artist name in bold caps top-left, the year in mono top-right, the title in bold bottom-left, and one of five simple motifs in a slightly lighter or darker shade, cycling in order: concentric rings; diagonal stripes; a sun disc over a horizon band; a grid of dots of varying size; a row of rounded waveform bars. With k the album's position in this list, from 0: year = 1998 + (7k mod 27), grade = VG+, NM, VG or M for k mod 4 = 0 to 3, price = €14 + (5k mod 23), motif = k mod 5. Their first track is always "Side A, track one".

## 6. Pulling a record (Shelf view)

Triggered by clicking any spine (or the focused cover, or "Shelf").

1. **Sleeve**: a 260 × 260 cover with a deep soft shadow, positioned 143 px below the wall's top and centred 30 px left of the wall's centre. It starts exactly over the clicked spine — squeezed to the spine's width and height and darkened to 70 % brightness — and over 0.82 s (ease cubic-bezier(.3, .7, .2, 1)) rises and unfolds to full size, passing a midpoint where it is about a quarter wide and already most of its height.
2. **Vinyl**: when the sleeve lands, a 236 px black disc with fine concentric grooves, a subtle rotating sheen and a centre label in a shade of the album colour slides 128 px to the right from behind the sleeve (0.8 s), so a little over half of it shows.
3. **Tonearm**: fades in to the right of the disc — a round pivot, a thin 112 px rod and a small angled headshell, all ink — resting at −8°.
4. **Title block**, bottom-left of the wall above the spines, rising 14 px as it fades in: artist in 9 px uppercase mono; album title in Manrope 800, 44 px, uppercase, line-height 0.92, letter-spacing −0.04em, max-width 300 px so long titles wrap; then "GRADE · LP · €PRICE · YEAR" in 9 px mono, soft.
5. **Player card**, bottom-right, 236 px wide: frosted white (55 % white, 10 px backdrop blur, hairline border, soft shadow, 9 px radius) with a 40 px cover thumbnail, "Title · Artist" over the first track name (10 px, ellipsised), a four-bar equaliser, and previous / play-pause / next icon buttons.
6. The wall itself does **not** change colour.

Pulling another spine while one is out swaps directly: the old spine drops back, the new sleeve rises from its own spine. Previous / next (and the arrow keys) step through the visible shelf in order.

**Putting it back**: clicking the sleeve, pressing Escape or choosing "Wall" retracts the vinyl, fades the text, and after 0.22 s the sleeve folds back down into its spine in 0.52 s; then the cover row returns.

## 7. Playback

- Clicking the vinyl, the play button or pressing Space toggles play.
- Playing: the tonearm swings to +27° onto the record (0.9 s), the disc spins one turn every 1.8 s, the equaliser bars bounce and the play icon becomes pause.
- Sound is synthesised in the browser with the Web Audio API — no audio files: soft vinyl crackle (sparse clicks in filtered noise), a quiet three-note triangle pad and a gentle plucked sine arpeggio on a six-note scale. Root note, note order and tempo are derived from the record's shelf position so every record sounds different. Volume fades in over 1.2 s and out in 0.25 s. Pulling another record or putting it back stops playback.

## 8. Accessibility and motion

Spines are real buttons labelled "Title by Artist"; the disc and sleeve are labelled "Play record" and "Put the record back". With reduced-motion preference all transitions and the unfold animation become instant.
