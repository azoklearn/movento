Build **fanal**, the page of a small company that flies six people at a time to the edge of space, from a heath on the island of Ushant, at the western end of Brittany. A "fanal" is a ship's lantern: a white astronaut with a little lantern on his back floats in a ring of light in the middle of the window, and stays there from the first line to the last. The page scrolls past him.

**Seven sections, seven skies, one man.** Between two sections a bright line comes down from the top of the window. Above it, everything is already in the next colour: the sky, the ring, the planets, the man, and the small lit things on the page. The rows of the picture next to the line tear sideways. Meanwhile he turns (each time differently), falls apart into squares from the feet up, and is put together again in a new pose. All of it is tied to the scroll, forwards and backwards.

What the visitor sees:

1. **fanal** (blue). The ring draws itself, the man comes together out of dust and waves. Big wordmark in front of him, a few facts left and right, the timetable bottom left, the button bottom right. "Grab him, he spins": he does.
2. **The flight** (cyan). The section stays while you scroll through five moments: lift-off (he shakes), engine off, you float, parachutes (he is jerked up), the heath. Three readings on the right, tied by dotted threads to three points on the ring.
3. **If it fails** (green). A sight appears in the ring, three marks, a large number that counts up to 19.
4. **School** (pink). Three cards with corner brackets; the lower part of the picture gets darker behind them.
5. **Pick your flight** (lagoon). Three boxes with date tabs. Choosing one changes the seats at the top of the window, the date on every button and the number on his knees.
6. **Questions** (indigo).
7. **Contact** (blue again). A thin box with four handles opens around him.

Behind "Hold me a seat" he comes close. Six windows seen from above, a field for your first name, **and the name is sewn on his chest while you type**. Nothing is sent: the page says so.

The look: a dark instrument. One ring, one line, one figure, small type at the edges, a black frame with two notches. Every colour comes from one ladder per section, from nearly black to nearly white. Fine scan lines over the picture, never over the words. Do not add: bloom over everything, purple gradients, glass cards, more rings.

It must run at a steady 60 fps on a laptop. Never fake motion with a low frame rate, a video or an image sequence.

## 1. Stack

Plain HTML, CSS and ES modules, no build step. three.js 0.188 through an import map (`https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js`). No GSAP, no GLTFLoader, no post-processing library, no smooth-scroll library.

Files: `index.html`, `css/style.css`, `js/main.js` (window, scroll, one frame, hands), `js/screen.js` (the last picture: sky, ring, line, tearing, colours), `js/palette.js` (the seven skies), `js/astro.js` (reads the man, moves his bones, paints him, lets him fall apart), `js/poses.js` (seven poses, six turns), `js/space.js` (what floats around him), `js/sticker.js` (what is printed on him), `js/hud.js` (frame, marks, seats, clock), `js/page.js` (writes the sections), `js/copy.js`, `js/seat.js` (the choice of a window), `js/sound.js`, `js/pace.js`.

Layers, from back to front: `#c` (the canvas, fixed), `#sight` (marks around the ring, fixed), `main` (the page; **it is the scroller**, so that one CSS mask can let the words fade just before they slip under the frame), `#frame` (one SVG path, black, with a hole), notches, menu, header, seat choice.

The unit: `--u` is one pixel of a 960 × 683 window and grows a little slower than the window does. Everything on the page is counted in it. `Hu` is the height by which ring and man are measured: the ring has a radius of .339 Hu, the man is .433 Hu tall.

## 2. Hosted assets (use as they are, CORS is open)

Base: `https://movento.dev/prompt-assets/fanal/` (link to the files or download them into the same paths). 1.2 MB in all.

| File | What it is |
|---|---|
| `assets/astro.bin` | The man: own format, meshopt-compressed, read by `load()` in `astro.js`. Three sets (`suit`, `gear`, `labels`), 37 bones, 28 bytes a point: place, the order in which he falls apart, normal, four bones, four weights, two greys or the place on the limb, gloss, shade, own light. In metres, y up, face towards +z. |
| `assets/rocks.bin` | Five rocks, 1,500 triangles each, read by `space.js`. |
| `assets/planets.webp` | Two planets in grey, one above the other. |
| `assets/galaxies.webp` | Spiral, ring and cloud on one sheet, in grey. |
| `fonts/host.woff2` | Host Grotesk, variable 300 – 800: titles and text. |
| `fonts/mono.woff2` | Spline Sans Mono, variable 300 – 700: all the small type. |

The meshopt decoder is `https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/libs/meshopt_decoder.module.js`; `astro.js` imports it as `./vendor/meshopt.js`.

## 3. The page

The wordmark is a path with a small lamp at the top of its last letter. The same path is printed on his pack.

**`index.html`**

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>fanal, suborbital flights from the world’s end</title>
<meta name="description" content="Twelve minutes, 108 kilometres up, and back to the heath of Ushant. Scroll, and an astronaut takes you through the flight, one section and one colour at a time.">
<meta name="theme-color" content="#05060b">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%2305060b'/%3E%3Cpath d='M9 6h6v20H9z' fill='%23eef2fb'/%3E%3Cpath d='M18 6h6v6h-6z' fill='%238ec4ff'/%3E%3C/svg%3E">
<link rel="preload" href="fonts/host.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/mono.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/astro.bin" as="fetch" crossorigin>
<link rel="stylesheet" href="css/style.css">
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.min.js"}}</script>
</head>
<body class="wait">
<canvas id="c" aria-hidden="true"></canvas>
<div id="sight" aria-hidden="true"></div>
<main tabindex="-1"></main>
<svg id="frame" aria-hidden="true"><path fill-rule="evenodd"/></svg>
<div class="notch" id="seats"></div>
<div class="notch" id="clock" aria-hidden="true"></div>
<nav id="nav" aria-label="Menu"></nav>
<header><a class="home" href="#">fanal</a><button id="menu" type="button" aria-expanded="false" aria-controls="nav"><i></i><span>Menu</span></button></header>
<div id="seat" role="dialog" aria-modal="true"></div>
<p id="nogl"></p>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<g id="fanal"><path d="M129 840V359H18V240H130V125Q130 61 164 31Q198 0 259 0H430V119H280V240H418V359H281V840ZM682 851Q577 851 517 800Q458 749 458 665Q458 577 519 529Q580 481 694 481H874V457Q874 350 749 350Q642 350 619 426H468Q486 329 559 279Q631 228 749 228Q881 228 950 288Q1020 348 1020 461V688H1092V840H936V744H894Q863 795 810 823Q758 851 682 851ZM704 734Q753 734 791 716Q830 698 852 667Q874 636 874 598V584H701Q603 584 603 658Q603 694 630 714Q657 734 704 734ZM1233 840V392H1157V240H1313V336H1355Q1388 285 1442 257Q1495 229 1573 229Q1695 229 1763 297Q1831 365 1831 479V840H1679V507Q1679 437 1642 401Q1604 364 1532 364Q1460 364 1423 401Q1385 437 1385 507V840ZM2156 851Q2051 851 1991 800Q1932 749 1932 665Q1932 577 1993 529Q2054 481 2168 481H2348V457Q2348 350 2223 350Q2116 350 2093 426H1942Q1960 329 2033 279Q2105 228 2223 228Q2355 228 2424 288Q2494 348 2494 461V688H2566V840H2410V744H2368Q2337 795 2284 823Q2232 851 2156 851ZM2178 734Q2227 734 2265 716Q2304 698 2326 667Q2348 636 2348 598V584H2175Q2077 584 2077 658Q2077 694 2104 714Q2131 734 2178 734ZM2672 840V0H2824V840z"/><rect class="lamp" x="2864" y="0" width="122" height="122"/></g></defs></svg>
<noscript><p style="position:fixed;inset:auto 0 45% 0;text-align:center;font:16px/1.5 sans-serif">fanal needs JavaScript to take off.</p></noscript>
<script type="module" src="js/main.js"></script>
</body>
</html>
```

**`js/page.js`**

```js
// Writes the page: seven sections out of the words in copy.js. Things with the class "a" wear the colour of the sky they stand in.
import { COPY, FLIGHTS } from './copy.js';
const two = (n) => String(n).padStart(2, '0'), rows = (r) => r.map(([a, b]) => `<p><span>${a}</span> <b>${b}</b></p>`).join('');
export const LOGO = '<svg viewBox="0 -12 3060 866" aria-hidden="true"><use href="#fanal"/></svg>';
const label = (c, i) => `<p class="label r"><svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.75 8v6L5.500 19H200" vector-effect="non-scaling-stroke"/></svg><span>${c.names[i]}</span><b>${two(i + 1)}</b></p>`;
const head = (c, i, t) => `${label(c, i)}<h2 class="r" aria-label="${t.join(' ')}">${t.map((l) => `<span aria-hidden="true"><i>${l}</i></span>`).join('')}</h2>`;
const go = (c, f) => `<button class="go a r" type="button" data-go><em>${FLIGHTS[f].tab}</em><span><i>${c.go}</i><svg viewBox="0 0 16 9" aria-hidden="true"><path d="M0 0h1.800L4.600 4.500 1.800 9H0l2.800-4.500z"/><path d="M5.700 0h1.800l2.800 4.500L7.500 9H5.700l2.800-4.500z"/><path d="M11.400 0h1.800L16 4.500 13.200 9h-1.800l2.800-4.500z"/></svg></span></button>`;
const box = (n) => `<u>${n}</u>`, cut = (p) => `<svg class="cut ${p}" viewBox="0 0 32 32" aria-hidden="true"><path d="${p === 'tl' ? 'M.5 32V8.500l8-8H32' : 'M31.500 0v23.500l-8 8H0'}"/></svg>`;
export function write(main, lang, f, who) {
  const c = COPY[lang], h = c.hero;
  main.innerHTML = `
<section id="s1" aria-label="${c.names[0]}">
  <div class="facts l r">${rows(h.l)}</div><div class="facts f r">${rows(h.r)}</div>
  <p class="pax r"><span data-you>${who || c.you}, ${c.days[f]}</span></p>${cut('tl')}${cut('br')}<p class="hint1 r" aria-hidden="true">${c.drag}</p>
  <h1 class="r"><span class="sr">fanal</span>${LOGO}<i class="beam"></i></h1><p class="tag r">${h.tag}</p>
  <table class="plan r"><tbody>${h.plan.map((r, i) => `<tr${i === 2 ? ' class="a on"' : ''}><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>${go(c, f)}
</section>
<section id="s2" aria-label="${c.names[1]}"><div class="pin">
  <div class="top">${head(c, 1, c.fly.t)}</div>
  <div class="step r" aria-live="polite"><p class="a now"></p><p class="say"></p></div>
  <ul class="read r">${c.fly.r.map((t, i) => `<li>${box(i + 1)}<span>${t}</span><b></b></li>`).join('')}</ul>
</div></section>
<section id="s3" aria-label="${c.names[2]}"><div class="top">${head(c, 2, c.safe.t)}</div><p class="dim r">${c.safe.dim}</p><p class="count r"><b class="a big" data-n="${c.safe.n}">${c.safe.n}</b><span>${c.safe.cap}</span></p></section>
<section id="s4" aria-label="${c.names[3]}"><div class="top">${head(c, 3, c.school.t)}</div><div class="cards">${c.school.c.map(([t, p], i) => `<article class="r" style="--i:${i}">${box(i + 1)}<h3>${t}</h3><p>${p}</p></article>`).join('')}</div></section>
<section id="s5" aria-label="${c.names[4]}"><div class="top">${label(c, 4)}</div><p class="all r">${c.pick.text}</p>
  <div class="boxes" role="group" aria-label="${c.names[4]}">${FLIGHTS.map((v, i) => `<button type="button" class="r${i === f ? ' on' : ''} a" style="--i:${i}" data-f="${i}" aria-pressed="${i === f}" aria-label="${c.pick.choose(v.n, v.tab, c.left2(6 - v.taken.length))}"><em>${v.tab}</em><span>${c.left2(6 - v.taken.length).replace(/ (places?|seats?) /, ' <i>$1</i> ')}</span><b class="big">${v.n}</b></button>`).join('')}</div>${go(c, f)}</section>
<section id="s6" aria-label="${c.names[5]}"><div class="top">${head(c, 5, c.ask.t)}</div><div class="asks">${[0, 2].map((k) => `<dl class="r">${c.ask.q.slice(k, k + 2).map(([q, a]) => `<div><dt><svg class="a" viewBox="0 0 8 8" aria-hidden="true"><path d="M2.700 0h2.600v2.700H8v2.600H5.300V8H2.700V5.300H0V2.700h2.700z"/></svg>${q}</dt><dd>${a}</dd></div>`).join('')}</dl>`).join('')}</div></section>
<section id="s7" aria-label="${c.names[6]}"><address class="r"><p>${c.end.a[0]}</p><p><a href="mailto:${c.end.a[1]}">${c.end.a[1]}</a><br><a href="tel:${c.end.a[2].replace(/ /g, '')}">${c.end.a[2]}</a></p></address><address class="f r"><p>${c.end.b[0]}</p><p>${c.end.b[1]}<br>${c.end.b[2]}</p></address>
  <p class="see big a r">${c.end.t}</p><p class="legal r">${c.end.c.join('<br>')}</p>${go(c, f)}</section>`;
}
```

## 4. Words

**`js/copy.js`**

```js
// Every word of the page, in French and in English.
export const FLIGHTS = [
  { n: 41, tab: '14.05.27', taken: [0, 1, 2, 4] },
  { n: 42, tab: '20.08.27', taken: [3] },
  { n: 43, tab: '05.11.27', taken: [] },
];
export const COPY = {
  fr: {
    title: 'fanal, vols suborbitaux depuis le bout du monde',
    desc: 'Douze minutes, 108 kilomètres, et retour sur la lande d’Ouessant. Fais défiler la page : un astronaute te montre le vol, section par section et couleur par couleur.',
    home: 'fanal, retour au début', menu: 'Menu', close: 'Fermer', other: 'English', otherLang: 'en', sound: ['Son : coupé', 'Son : allumé'], flight: 'Vol', time: 'Heure d’Ouessant', where: 'Ouessant',
    left: (n) => `Reste ${n} ${n > 1 ? 'places' : 'place'} sur 6`, left2: (n) => n > 1 ? `${n} places libres` : `${n} place libre`,
    days: ['le 14 mai', 'le 20 août', 'le 5 novembre'], long: ['vendredi 14 mai 2027, 6 h 40', 'vendredi 20 août 2027, 6 h 55', 'vendredi 5 novembre 2027, 8 h 20'], you: 'Toi', go: 'Garde-moi une place', drag: 'Attrape-le, il tourne',
    names: ['fanal', 'Le vol', 'Et si ça rate', 'L’école', 'Choisis ton vol', 'Questions', 'Contact'],
    hero: {
      tag: 'Vols suborbitaux depuis le bout du monde',
      l: [['Tout en haut', '108 km'], ['Sans poids', '3 min 20 s'], ['École', '4 jours']], r: [['Vols déjà faits', '40'], ['Depuis', '2019'], ['Départ', 'Pern, Ouessant']],
      plan: [['DÉ', '0:00', 'Décollage'], ['MC', '2:18', 'Moteur coupé'], ['TF', '2:35', 'Tu flottes'], ['PA', '8:10', 'Parachutes'], ['LA', '12:00', 'La lande']],
    },
    fly: {
      t: ['Douze minutes,', 'porte à porte'], r: ['Altitude', 'Ton poids', 'Vitesse'],
      s: [
        ['T+0:00', 'Décollage', 'La lande tremble, puis Ouessant n’est plus qu’une miette dans la mer. Pendant deux minutes, tu pèses trois fois ton poids.', ['0–50 km', '× 3,1', '3 800 km/h']],
        ['T+2:18', 'Moteur coupé', 'Le bruit s’arrête d’un coup, au milieu d’une phrase. La suite, personne n’a encore trouvé comment la raconter.', ['50–66 km', '× 0', '3 200 km/h']],
        ['T+2:35', 'Tu flottes', 'Tu détaches ta ceinture. Trois minutes vingt pour faire une roulade et chercher ta maison.', ['108 km', '× 0', '0 km/h']],
        ['T+8:10', 'Parachutes', 'Trois parachutes s’ouvrent l’un après l’autre. Une petite secousse, puis une longue balançoire.', ['3 km', '× 2', '45 km/h']],
        ['T+12:00', 'La lande', 'Tu te poses dans la bruyère à l’allure d’un vélo. Quelqu’un arrive déjà avec la soupe.', ['30 m', '× 1', '6 km/h']],
      ],
    },
    safe: { t: ['Si la fusée lâche,', 'tu es déjà parti'], n: 19, cap: 'vols à vide avant le premier passager', dim: 'La capsule s’arrache toute seule', m: ['Moteur de fuite, 0,3 s', '3 parachutes', 'Bouclier'] },
    school: {
      t: ['D’abord, quatre', 'jours d’école'],
      c: [
        ['Le docteur, puis le tableau', 'Un médecin écoute ton cœur. Après, l’équipage te dessine les douze minutes à la craie.'],
        ['La centrifugeuse, jusqu’à 4 g', 'Deux tours. Tu apprends à respirer avec un éléphanteau assis sur la poitrine.'],
        ['Le scaphandre et la capsule', 'On le coupe à ta taille. Puis tu répètes le plus dur : retourner t’asseoir.'],
      ],
    },
    pick: { text: 'Tout est dedans : l’école, le scaphandre à ta taille, quatre nuits au phare et la soupe. Le prix se demande.', choose: (n, d, k) => `Vol ${n}, ${d}, ${k}` },
    ask: {
      t: ['Avant', 'de dire', 'oui'],
      q: [
        ['Et s’il y a du brouillard ?', 'On attend. Ici il finit toujours par se lever, au pire dans deux jours.'],
        ['Je peux changer de vol ?', 'Oui, tant qu’il reste un siège dans un autre.'],
        ['Qu’est-ce que j’emporte ?', 'Un pull, et un petit objet à faire flotter. Pas une tortue.'],
        ['Qui peut monter ?', 'Toute personne majeure, entre 1,50 m et 1,95 m, si le médecin est d’accord.'],
      ],
    },
    end: { a: ['Contact', 'bonjour@fanal.example', '+33 2 61 91 00 41'], b: ['Pas de tir', 'Pern, Ouessant', '48°27’N 5°08’O'], t: 'On se voit à Pern.', c: ['© 2027 fanal', 'Site de démonstration, sans fusée'] },
    seat: {
      up: 'Ta place', t: 'Quel hublot ?', free: 'libre', taken: 'pris', side: ['côté Cornouailles', 'côté Normandie', 'côté Brest', 'côté Espagne', 'côté grand large', 'côté Irlande'], who: ['Maïwenn', 'Yann', 'Mme Le Gall', 'Soazig', 'Corentin', 'Nolwenn'],
      name: 'Ton prénom', hint: 'Regarde sa poitrine : il le coud en direct.', ok: 'C’est la mienne', done: (n) => n ? `C’est noté, ${n}.` : 'C’est noté.', text: (f, d, s) => `Vol ${f}, ${d}. Hublot ${s}. Prends un pull.`, truth: 'Rien n’est parti : ce site est une démonstration, et la fusée aussi.', back: 'Retour là-haut', seatN: (n, s, f) => `Siège ${n}, ${s}, ${f}`,
    },
    nogl: 'Ton navigateur ne sait pas dessiner l’astronaute. Le reste du vol est bien là.',
  },
  en: {
    title: 'fanal, suborbital flights from the world’s end',
    desc: 'Twelve minutes, 108 kilometres up, and back to the heath of Ushant. Scroll, and an astronaut takes you through the flight, one section and one colour at a time.',
    home: 'fanal, back to the start', menu: 'Menu', close: 'Close', other: 'Français', otherLang: 'fr', sound: ['Sound: off', 'Sound: on'], flight: 'Flight', time: 'Ushant time', where: 'Ushant',
    left: (n) => `${n} of 6 seats left`, left2: (n) => n > 1 ? `${n} seats left` : `${n} seat left`,
    days: ['14 May', '20 August', '5 November'], long: ['Friday 14 May 2027, 6.40 am', 'Friday 20 August 2027, 6.55 am', 'Friday 5 November 2027, 8.20 am'], you: 'You', go: 'Hold me a seat', drag: 'Grab him, he spins',
    names: ['fanal', 'The flight', 'If it fails', 'School', 'Pick your flight', 'Questions', 'Contact'],
    hero: {
      tag: 'Suborbital flights from the world’s end',
      l: [['At the top', '108 km'], ['Weightless', '3 min 20 s'], ['School', '4 days']], r: [['Flights so far', '40'], ['Since', '2019'], ['From', 'Pern, Ushant']],
      plan: [['LO', '0:00', 'Lift-off'], ['EO', '2:18', 'Engine off'], ['FL', '2:35', 'You float'], ['PC', '8:10', 'Parachutes'], ['HH', '12:00', 'The heath']],
    },
    fly: {
      t: ['Twelve minutes,', 'door to door'], r: ['Altitude', 'Your weight', 'Speed'],
      s: [
        ['T+0:00', 'Lift-off', 'The heath shakes, then Ushant is a crumb in the sea. For two minutes you weigh three times yourself.', ['0–50 km', '× 3.1', '3,800 km/h']],
        ['T+2:18', 'Engine off', 'The noise stops in the middle of a sentence. Nobody has found the right words for what comes next.', ['50–66 km', '× 0', '3,200 km/h']],
        ['T+2:35', 'You float', 'You unbuckle. Three minutes twenty to turn a somersault and look for your house.', ['108 km', '× 0', '0 km/h']],
        ['T+8:10', 'Parachutes', 'Three parachutes, one after the other. A small jolt, then a very long swing.', ['3 km', '× 2', '45 km/h']],
        ['T+12:00', 'The heath', 'You sit down in the heather at the speed of a bicycle. Somebody is already bringing the soup.', ['30 m', '× 1', '6 km/h']],
      ],
    },
    safe: { t: ['If the rocket quits,', 'you’ve already left'], n: 19, cap: 'empty flights before the first passenger', dim: 'The capsule gets away on its own', m: ['Getaway motor, 0.3 s', '3 parachutes', 'Shield'] },
    school: {
      t: ['First, four days', 'of school'],
      c: [
        ['The doctor, then the blackboard', 'A doctor listens to your heart. Then the crew draws you the twelve minutes in chalk.'],
        ['The spinner, up to 4 g', 'Two rides. You learn to breathe with a baby elephant sitting on your chest.'],
        ['The suit and the capsule', 'We cut it to your size. Then you rehearse the hard part: going back to your seat.'],
      ],
    },
    pick: { text: 'It’s all in there: school, a suit in your size, four nights in the lighthouse and the soup. Ask us the price.', choose: (n, d, k) => `Flight ${n}, ${d}, ${k}` },
    ask: {
      t: ['Before', 'you say', 'yes'],
      q: [
        ['What if there’s fog?', 'We wait. It always lifts here in the end, two days later at worst.'],
        ['Can I swap flights?', 'Yes, as long as there’s an empty seat on another one.'],
        ['What do I pack?', 'A jumper, and one small thing to let float. Not a tortoise.'],
        ['Who can go up?', 'Any adult between 1.50 and 1.95 m, if the doctor agrees.'],
      ],
    },
    end: { a: ['Contact', 'hello@fanal.example', '+33 2 61 91 00 41'], b: ['Launch pad', 'Pern Point, Ushant', '48°27’N 5°08’W'], t: 'See you at Pern.', c: ['© 2027 fanal', 'Demo site, no rocket'] },
    seat: {
      up: 'Your seat', t: 'Which window?', free: 'free', taken: 'taken', side: ['Cornwall side', 'Normandy side', 'Brest side', 'Spain side', 'open sea side', 'Ireland side'], who: ['Maïwenn', 'Yann', 'Mme Le Gall', 'Soazig', 'Corentin', 'Nolwenn'],
      name: 'Your first name', hint: 'Watch his chest: he sews it on as you type.', ok: 'That one’s mine', done: (n) => n ? `Got it, ${n}.` : 'Got it.', text: (f, d, s) => `Flight ${f}, ${d}. Window ${s}. Bring a jumper.`, truth: 'Nothing was sent: this site is a demo, and so is the rocket.', back: 'Back up there', seatN: (n, s, f) => `Seat ${n}, ${s}, ${f}`,
    },
    nogl: 'Your browser can’t draw the astronaut. The rest of the flight is here.',
  },
};
// figures keep their units, and a French question mark never starts a line
const tie = (o, fr) => { for (const k in o) { const v = o[k]; if (typeof v === 'string') o[k] = (fr ? v.replace(/ ([?!:;])/g, '\u00a0$1') : v).replace(/(\d) (km|min|s|g|m|h|jours|days|t|×)\b/g, '$1\u00a0$2').replace(/× /g, '×\u00a0'); else if (v && typeof v === 'object') tie(v, fr); } }; tie(COPY.fr, true); tie(COPY.en, false);
```

## 5. The picture is grey until the very end

This is the idea that makes the change of colour so clean. The scene (man, rocks, planets, stars) is drawn in grey into one antialiased target: red is brightness, green says "this is him", blue is light of its own, alpha covers the sky. Then one full-screen triangle does everything else, in this order: it tears the rows next to the line, draws the sky (a soft light from above, a little fog), the ring with its glow, the scene on top, the line, the flash of the lantern, and looks the brightness up in the ladder of the section: `skyA` above the line, `skyB` below it. Last come the scan lines: one dark row out of every 2.45 CSS pixels.

Three details that are easy to miss: the ring tears with the rows, the man covers the ring, and he stands in a little shade where his own name is written over him, otherwise white letters on a white suit cannot be read.

**`js/palette.js`**

```js
// Six skies. The picture is made in grey; every section has its own ladder from dark to light. a = the colour of the lit things on the page
const AT = [0, 4, 10, 19, 34, 56, 86, 124, 170, 218, 255];
export const SKIES = [
  { a: '#8ec4ff', l: '00000c 010512 040b20 051538 0a2462 173c94 3a5cae 6384cd 95b5ee cce7ff f6ffff' },   // blue
  { a: '#7ce2ff', l: '000105 010609 030d13 041822 072a39 0b465e 166c85 2d96b3 5dc5e2 aaf0ff f6ffff' },   // cyan
  { a: '#7cefc0', l: '000202 010607 020d0e 031917 052c28 094a40 127159 259e7f 4ccfad a1f7e4 f4ffff' },   // green
  { a: '#ff93c2', l: '04000a 0d030c 1b0518 320928 561142 7e2358 a04379 c06a9c dba2c8 f3dcf3 fdfcff' },   // pink
  { a: '#7cefe2', l: '000205 000609 020d11 04181e 062b33 0a4752 196c70 2d989d 57c9cc 93f7fb f4ffff' },   // lagoon
  { a: '#9ba8ff', l: '000010 010513 020b27 041444 08237a 173aaa 3b59bd 6681d4 99b0f1 d0e5ff f6ffff' },   // indigo
  { a: '#8ec4ff', l: '00000f 020611 040b21 05153a 0a2466 143c98 395bb0 6383cd 96b3ee cde6ff f6ffff' },   // blue again
];
export function ladder() {                          // 256 steps x one row per sky
  const d = new Uint8Array(256 * SKIES.length * 4), hex = (h) => [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16));
  SKIES.forEach((s, r) => { const c = s.l.split(' ').map(hex); for (let i = 0; i < 256; i++) { let k = 0; while (k < AT.length - 2 && i > AT[k + 1]) k++; const t = (i - AT[k]) / (AT[k + 1] - AT[k]); for (let j = 0; j < 3; j++) d[(r * 256 + i) * 4 + j] = Math.round(c[k][j] * (1 - t) + c[k + 1][j] * t); d[(r * 256 + i) * 4 + 3] = 255; } });
  return d;
}
```

**`js/screen.js`**

```js
// The last picture: takes the grey scene, draws sky, ring and the line that sweeps down, tears the rows next to the line, and colours everything.
import * as THREE from 'three';
import { SKIES, ladder } from './palette.js';
const FS = `precision highp float; precision highp int;
uniform sampler2D tex, lut; uniform vec2 css, mid; uniform vec3 lamp; uniform vec4 veil; uniform float ly, skyA, skyB, rows, R, hu, time, u, scan, dark, lift, calm, shelf, flow, sweep, day, dim; in vec2 uv; out vec4 o;
float h(float a){ return fract(sin(a*127.1)*43758.5453); } float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
void main(){
  vec2 p=vec2(uv.x,1.-uv.y)*css; float H=hu, dy=(p.y-ly)/H, on=step(-.5*H,ly), env=on*exp(-pow(abs(dy)*12.5,1.7))*calm;
  float bh=7.2*u, k=floor(p.y/bh), ts=floor(time*12.), f=fract(p.y/bh)-.5, g=floor(k/5.+h(ts)*3.), r1=h(k+ts*17.)-.5, r2=h(k*1.7+ts*5.+3.)-.5, r3=h(g*3.1+ts*11.)-.5, tear=env*(r3*.085+step(.25,h(k+ts*3.+9.))*(r1*.050+f*r2*.034));
  vec2 q=vec2(p.x+tear*H,p.y), d=(q-mid)/H; vec4 s=texture(tex,vec2(q.x/css.x,uv.y)); float r=length(d)-R/H, a=abs(r);
  vec2 t=(p-mid)/H; float fog=vn(t*2.3+vec2(time*.012,flow*.6))*.6+vn(t*5.1-vec2(time*.017,-flow*.9))*.3+vn(t*11.+flow)*.1;
  float ang=fract(atan(d.x,-d.y)/6.28318+1.), arc=smoothstep(0.,.004,sweep-ang), arw=1.-smoothstep(0.,.055,ang<sweep?0.:min(ang-sweep,1.-ang));
  float L=.030+.108*exp(-(t.x*t.x*3.0+(t.y+.52)*(t.y+.52)*4.6))+.050*(fog-.42)*smoothstep(.25,.75,abs(t.x))+.012*(fog-.5); L=max(L,.012)*day;
  L+=(.112*exp(-a/.0262)+.030*exp(-a/.078)*step(r,0.)+.012*exp(-a/.12))*arw; L*=1.-shelf*smoothstep(.10,.34,t.y)*.72;
  float sh=smoothstep(veil.x-20.*u,veil.x+30.*u,p.x)*(1.-smoothstep(veil.z-30.*u,veil.z+20.*u,p.x))*smoothstep(veil.y-16.*u,veil.y+22.*u,p.y)*(1.-smoothstep(veil.w-10.*u,veil.w+16.*u,p.y)); s.r*=1.-dim*sh*s.g; s.r*=1.-shelf*smoothstep(.12,.32,t.y)*mix(.68,.25,s.g);       // he stands in the shade of his own name
  L=L*(1.-s.a)+s.r; L=mix(L,min(1.,L*1.22+.34),env*env*s.g*step(.22,s.r));
  float w=1.05*u, aa=.6; float core=(1.-smoothstep(w-aa,w+aa,a*H))*arc; L=mix(L,.90,core*(1.-s.g)*(1.-shelf*.62*smoothstep(.06,.30,t.y)));
  float up=(ly-p.y)/H, glow=on*(step(0.,up)*.15*exp(-up/.042)+step(up,0.)*.10*exp(min(up,0.)/.010)); L+=glow*(1.-s.g*.6); float ln=on*(1.-smoothstep(.45*u,1.25*u,abs(p.y-ly))); L=mix(L,.90,ln);
  vec2 b=(p-lamp.xy)/u; float e=length(b); L+=lamp.z*(.62*exp(-e/7.)+.20*exp(-e/34.)+.34*exp(-abs(b.y)/1.3)*exp(-abs(b.x)/70.));       // the lantern on his back
  L+=lift; vec3 c=texture(lut,vec2((clamp(L,0.,1.)*255.+.5)/256.,((p.y<ly&&on>.5?skyA:skyB)+.5)/rows)).rgb; c=mix(c,vec3(1.,.93,.80),clamp(s.b,0.,1.)*.55);
  c*=mod(floor(gl_FragCoord.y),scan)<.5?dark:1.; c+=(h2(gl_FragCoord.xy+fract(time)*61.)-.5)/255.*1.4; o=vec4(c,1.); }`;
export class Screen {
  constructor(canvas) {
    const g = this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false }); g.autoClear = false; g.info.autoReset = true; g.outputColorSpace = THREE.LinearSRGBColorSpace; this.scale = 1;
    const lut = new THREE.DataTexture(ladder(), 256, SKIES.length, THREE.RGBAFormat); lut.magFilter = lut.minFilter = THREE.LinearFilter; lut.needsUpdate = true;
    this.u = { tex: { value: null }, lut: { value: lut }, css: { value: new THREE.Vector2() }, mid: { value: new THREE.Vector2() }, rows: { value: SKIES.length }, lamp: { value: new THREE.Vector3() }, veil: { value: new THREE.Vector4() } }; for (const k of ['ly', 'skyA', 'skyB', 'R', 'time', 'u', 'scan', 'dark', 'lift', 'calm', 'shelf', 'flow', 'hu', 'sweep', 'day', 'dim']) this.u[k] = { value: 0 }; this.u.calm.value = this.u.sweep.value = this.u.day.value = 1; this.u.ly.value = -9999;
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; out vec2 uv; void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FS });
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new THREE.Mesh(t, this.mat); this.quad.frustumCulled = false; this.cam = new THREE.Camera(); this.top = new THREE.Scene(); this.top.add(this.quad); this.scene = new THREE.Scene();
  }
  size(w, h, dpr, inner = 1) {
    this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false); this.u.css.value.set(w, h); this.u.scan.value = Math.max(3, Math.round(2.45 * dpr)); this.u.dark.value = dpr < 1.3 ? .74 : .58; this.dpr = dpr; this.inner = inner;
    const W = Math.round(w * dpr * inner), H = Math.round(h * dpr * inner); if (!this.rt) this.u.tex.value = (this.rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false })).texture; else this.rt.setSize(W, H);
  }
  draw() { const g = this.gl; g.setRenderTarget(this.rt); g.setClearColor(0, 0); g.clear(true, true, false); g.render(this.scene, this.cam); g.setRenderTarget(null); g.render(this.top, this.cam); }
}
```

## 6. The man

Poses are written as directions ("the upper arm points there, the palm looks there"), not as angles: that is how you can change them without trying. `solve()` turns them into joints, `put()` walks down the bones and writes the matrices into a small texture. He never keeps quite still: every joint has its own slow sine, his head follows the pointer, and in the first section he waves now and then.

Falling apart: every point has a number from 0 (heart) to 1 (soles). `gone` is the limit; what lies above it is not drawn, with an edge made of small cubes of noise so that it crumbles in squares. At the same time 13,000 of his points are drawn as squares: each is set free as soon as the limit has passed it, drifts with the wind of that turn, and fades. One in ten is large and bright.

**`js/astro.js`**

```js
// The man in the suit: reads astro.bin, moves his bones, paints him in grey (colour comes later) and lets him fall apart into squares.
import * as THREE from 'three';
import { MeshoptDecoder } from './vendor/meshopt.js';
import { POSES, BALL, TURNS } from './poses.js';
const V = (a) => new THREE.Vector3(...a), un = (a) => V(a).normalize();

// ---- reading. 28 bytes a point: place + order of falling apart, normal, four bones, four weights, two greys + two lines, gloss + shade + light
export async function load(url) {
  const buf = await (await fetch(url)).arrayBuffer(), n = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), bin = new Uint8Array(buf, 4 + n), geo = {}; await MeshoptDecoder.ready;
  for (const s of meta.sets) {
    const v = new Uint8Array(s.n * 28), f = new Uint8Array(s.k * s.i); MeshoptDecoder.decodeVertexBuffer(v, s.n, 28, bin.subarray(s.v[0], s.v[0] + s.v[1])); MeshoptDecoder.decodeIndexBuffer(f, s.k, s.i, bin.subarray(s.f[0], s.f[0] + s.f[1]));
    const g = geo[s.name] = new THREE.BufferGeometry(), u16 = new THREE.InterleavedBuffer(new Uint16Array(v.buffer), 14), i16 = new THREE.InterleavedBuffer(new Int16Array(v.buffer), 14), u8 = new THREE.InterleavedBuffer(v, 28), at = (b, c, o, norm) => new THREE.InterleavedBufferAttribute(b, c, o, norm);
    g.setAttribute('position', at(u16, 4, 0, true)); g.setAttribute('aN', at(i16, 2, 4, true)); g.setAttribute('aBone', at(u8, 4, 12, false)); g.setAttribute('aWeight', at(u8, 4, 16, true)); g.setAttribute(s.name === 'gear' ? 'aTone' : 'aUV', s.name === 'gear' ? at(u8, 4, 20, true) : at(u16, 2, 10, true)); g.setAttribute('aMat', at(u8, 4, 24, true));
    g.setIndex(new THREE.BufferAttribute(s.i === 2 ? new Uint16Array(f.buffer) : new Uint32Array(f.buffer), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  }
  return { meta, geo };
}

// ---- bones. Every bone keeps the axes of the room in the pose the model was made in; a pose says where arms and legs point, not by how many degrees they turn
export class Rig {
  constructor(meta) {
    const B = this.bones = meta.bones, ix = this.ix = {}; B.forEach((b, i) => { ix[b.n] = i; b.at = V(b.at); }); const at = (n) => B[ix[n]].at, tip = Object.fromEntries(Object.entries(meta.tips).map(([k, v]) => [k, V(v)]));
    this.q = B.map(() => new THREE.Quaternion()); this.p = B.map((b) => b.at.clone()); this.data = new Float32Array(B.length * 12); this.tex = new THREE.DataTexture(this.data, B.length * 3, 1, THREE.RGBAFormat, THREE.FloatType); this.rest = {};
    const dir = (a, b) => b.clone().sub(a).normalize();
    for (const s of 'LR') {
      const m = s === 'L' ? 1 : -1, u = dir(at('arm' + s), at('fore' + s)), f = dir(at('fore' + s), at('hand' + s)), h = dir(at('hand' + s), tip['tip' + s]), t = dir(at('leg' + s), at('shin' + s)), c = dir(at('shin' + s), at('foot' + s)), o = dir(at('foot' + s), tip['toe' + s]);
      const k = at('ind1' + s).clone().sub(at('pin1' + s)).normalize(), palm = k.clone().cross(h).normalize().multiplyScalar(-m);      // across the knuckles, and the way the palm looks
      const th = dir(at('thu1' + s), at('thu2' + s)), into = palm.clone().multiplyScalar(.8).addScaledVector(k, -.7); this.rest[s] = { u, f, n: u.clone().cross(f).normalize(), h, palm, k: h.clone().cross(palm).normalize(), th: th.cross(into).normalize(), t, c, x: new THREE.Vector3(1, 0, 0), o };
    }
  }
  // frame(d,n): the turn that carries the pair (d0,n0) onto (d,n)
  static frame(d0, n0, d, n, out) {
    const a = this._a ||= new THREE.Matrix4(), b = this._b ||= new THREE.Matrix4(), x = this._x ||= [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3());
    x[0].copy(d0).normalize(); x[1].copy(n0).addScaledVector(x[0], -n0.dot(x[0])).normalize(); x[2].crossVectors(x[0], x[1]); a.makeBasis(x[0], x[1], x[2]);
    x[3].copy(d).normalize(); x[4].copy(n).addScaledVector(x[3], -n.dot(x[3])).normalize(); x[5].crossVectors(x[3], x[4]); b.makeBasis(x[3], x[4], x[5]); return out.setFromRotationMatrix(b.multiply(a.transpose()));
  }
  // solve(pose): pose -> turns of the joints, all seen from the chest (arms, head) or the hips (legs)
  solve(P) {
    const o = {}, Q = () => new THREE.Quaternion(), E = (e, k = 1) => Q().setFromEuler(new THREE.Euler(...e.map((v) => v * k * Math.PI / 180), 'YXZ')); o.bend = E(P.spine || [0, 0, 0]); o.half = E(P.spine || [0, 0, 0], .5); o.head = E(P.head || [0, 0, 0]); o.neck = E(P.head || [0, 0, 0], .4);
    for (const s of 'LR') {
      const r = this.rest[s], a = P['arm' + s], l = P['leg' + s], u = un(a.u), f = un(a.f), n = u.clone().cross(f); if (n.length() < .08) n.copy(r.n); n.normalize();
      o['arm' + s] = Rig.frame(r.u, r.n, u, n, Q()); const fore = Rig.frame(r.f, r.n, f, n, Q()), h = un(a.h || a.f), hand = Rig.frame(r.h, r.palm, h, un(a.p), Q());
      // the forearm takes half of the twist of the hand
      const rel = fore.clone().invert().multiply(hand), ax = r.f, tw = new THREE.Quaternion(0, 0, 0, rel.w), d = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z; tw.set(ax.x * d, ax.y * d, ax.z * d, rel.w).normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); o['fore' + s] = fore.multiply(Q().slerp(tw, .42)); o['hand' + s] = hand;
      const t = un(l.t), c = un(l.s), kx = V([1, 0, .0]); o['leg' + s] = Rig.frame(r.t, r.x, t, l.k ? un(l.k) : kx, Q()); o['shin' + s] = Rig.frame(r.c, r.x, c, l.k ? un(l.k) : kx, Q()); o['foot' + s] = Rig.frame(r.o, r.x, un(l.o), l.k ? un(l.k) : kx, Q());
      const g = a.curl || 0, F = Array.isArray(g) ? g : [g, g, g, g, g * .6];       // -1 open ... 0 loose ... 1 fist
      ['ind', 'mid', 'rin', 'pin', 'thu'].forEach((n, i) => { const v = F[i], t = i === 4, a = (v < 0 ? 20 : 62) * v * Math.PI / 180, b = (v < 0 ? 46 : 130) * v * Math.PI / 180, ax = t ? r.th : r.k; o[n + 1 + s] = Q().setFromAxisAngle(ax, a * (t ? .55 : 1)); o[n + 2 + s] = Q().setFromAxisAngle(ax, b * (t ? .6 : 1)); });
    }
    return o;
  }
  // put(turns, root): walks down the tree and writes the matrices into the texture
  put(o, root, w = 0) {
    const { bones: B, q, p, data: D } = this, t = this._t ||= new THREE.Vector3(), chest = this._c ||= new THREE.Quaternion();
    B.forEach((b, i) => {
      const n = b.n, k = n.length > 1 ? n.slice(0, -1) : n;
      if (b.p < 0) { q[i].copy(root.q); p[i].copy(root.p); } else {
        t.copy(b.at).sub(B[b.p].at).applyQuaternion(q[b.p]); p[i].copy(p[b.p]).add(t);
        if (n === 'spine') q[i].copy(root.q).multiply(o.half); else if (n === 'chest') { q[i].copy(root.q).multiply(o.bend); chest.copy(q[i]); } else if (n === 'neck') q[i].copy(chest).multiply(o.neck); else if (n === 'head') q[i].copy(chest).multiply(o.head);
        else if (/^(leg|shin|foot)/.test(k)) q[i].copy(root.q).multiply(o[n]); else if (/\d$/.test(k)) q[i].copy(q[this.ix['hand' + n.slice(-1)]]).multiply(o[n]); else q[i].copy(chest).multiply(o[n]);
      }
      const { x, y, z, w } = q[i], a = b.at, m = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], j = i * 12;
      for (let r = 0; r < 3; r++) { D[j + r * 4] = m[r * 3]; D[j + r * 4 + 1] = m[r * 3 + 1]; D[j + r * 4 + 2] = m[r * 3 + 2]; D[j + r * 4 + 3] = (r ? r > 1 ? p[i].z : p[i].y : p[i].x) - (m[r * 3] * a.x + m[r * 3 + 1] * a.y + m[r * 3 + 2] * a.z); }
    });
    this.tex.needsUpdate = true;
  }
}
export const mix = (a, b, k) => { const o = {}; for (const n in a) o[n] = a[n].clone().slerp(b[n], k); return o; };

// ---- paint. Everything is grey here: R = brightness, G = "this is him", B = light of its own, A = covers the sky
const SKIN = `
uniform highp sampler2D bones; uniform vec3 lo; uniform float size; uniform mat4 view, proj, place;
in vec4 position; in vec2 aN; in vec4 aBone, aWeight, aMat;
vec3 oct(vec2 e){ vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }
mat3x4 bone(float i){ int k=int(i+.5)*3; return mat3x4(texelFetch(bones,ivec2(k,0),0),texelFetch(bones,ivec2(k+1,0),0),texelFetch(bones,ivec2(k+2,0),0)); }
void skin(out vec3 rest,out vec3 p,out vec3 n){ rest=position.xyz*size+lo; mat3x4 m=bone(aBone.x)*aWeight.x+bone(aBone.y)*aWeight.y+bone(aBone.z)*aWeight.z+bone(aBone.w)*aWeight.w; p=vec4(rest,1.)*m; n=normalize(vec4(oct(aN),0.)*m); }`;
const LIGHT = `
uniform vec3 key, rim; uniform float flash; 
float shade(vec3 N,vec3 V,float alb,float gloss,float ao){
  float d=dot(N,key), w=clamp((d+.30)/1.30,0.,1.), f=clamp(dot(N,V),0.,1.);
  float dif=pow(w,1.2)*1.02+.17+.10*(N.y*.5+.5), r=pow(clamp(dot(N,rim),0.,1.),1.4)*pow(1.-f,1.4)*1.15;
  vec3 H=normalize(key+V); float e=mix(6.,190.,gloss*gloss), s=pow(clamp(dot(N,H),0.,1.),e)*(.02+gloss*gloss*.55);
  float win=smoothstep(.80,.93,dot(reflect(-V,N),normalize(vec3(-.55,.62,.56))))*gloss*gloss*.16;           // a window of light in everything that shines
  float fr=pow(1.-f,4.)*gloss*.42; return alb*(dif*ao+r)+(s+win+fr*(.4+.6*clamp(N.y+.4,0.,1.)))*mix(.35,1.,ao); }`;
const BREAK = `
uniform float gone, time; float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float edge(vec3 r){ vec3 a=floor(r/.030), b=floor(r/.0125); return (h31(a)-.5)*.085+(h31(b+7.)-.5)*.055; }`;
const head = `precision highp float; precision highp int;`;
export const uniforms = () => ({ bones: { value: null }, lo: { value: new THREE.Vector3() }, size: { value: 1 }, view: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, place: { value: new THREE.Matrix4() }, key: { value: new THREE.Vector3(-.40, .46, .79).normalize() }, rim: { value: new THREE.Vector3(.86, .10, -.50).normalize() }, flash: { value: 0 }, gone: { value: 2 }, time: { value: 0 }, line: { value: .02 }, px: { value: 1 }, wind: { value: new THREE.Vector3() }, atlas: { value: null }, mist: { value: 1 } });
const mat = (u, v, f, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: head + v, fragmentShader: head + f, ...o });
const END = `float L=shade(N,V,alb,vM.x,mix(vM.y,1.,.30)); L+=vM.z*(.55+flash*1.2); L+=smoothstep(.035,.0,gone-c)*.55*step(gone,1.2); o=vec4(L,1.,vM.z*flash,1.); }`;
// gear: two greys and the line between them
export const gearMaterial = (u) => mat(u, SKIN + `in vec4 aTone; out vec3 vR,vN; out vec4 vT,vM; out float vC; void main(){ vec3 p,n; skin(vR,p,n); vN=mat3(place)*n; vT=aTone; vM=aMat; vC=position.w; gl_Position=proj*view*place*vec4(p,1.); }`,
  LIGHT + BREAK + `uniform float line; in vec3 vR,vN; in vec4 vT,vM; in float vC; out vec4 o;
void main(){ float c=vC+edge(vR); if(c>gone) discard; vec3 N=normalize(vN), V=vec3(0.,0.,1.); float l=(vT.z-.5)*2.*line, alb=mix(vT.y,vT.x,clamp(l/max(fwidth(l),1e-5)+.5,0.,1.)); ` + END);
// suit: one white, three sailor's stripes round each arm, seams. vT.x = along the limb, vT.y = round it
export const suitMaterial = (u) => mat(u, SKIN + `in vec2 aUV; out vec3 vR,vN; out vec4 vM; out vec2 vT; out float vC,vS; float arm(float i){ return step(4.5,i)*step(i,7.5)+step(10.5,i)*step(i,13.5); }
void main(){ vec3 p,n; skin(vR,p,n); vN=mat3(place)*n; vT=vec2(aUV.x*2.-.2,aUV.y*.5-.25); vM=aMat; vC=position.w; vS=arm(aBone.x)*aWeight.x+arm(aBone.y)*aWeight.y+arm(aBone.z)*aWeight.z+arm(aBone.w)*aWeight.w; gl_Position=proj*view*place*vec4(p,1.); }`,
  LIGHT + BREAK + `in vec3 vR,vN; in vec4 vM; in vec2 vT; in float vC,vS; out vec4 o; float ink(float d,float w,float a){ return 1.-clamp((abs(d)-w)/max(a,1e-5)+.5,0.,1.); }
void main(){ float c=vC+edge(vR); if(c>gone) discard; vec3 N=normalize(vN), V=vec3(0.,0.,1.); float alb=.95, sm=0., mm=(length(dFdx(vR))+length(dFdy(vR)))*.5;
  if(vS>.5){ float x=vT.x-.142, b=x-.024*clamp(floor(x/.024+.5),-1.,1.); alb=mix(alb,.11,ink(b,.0064,fwidth(vT.x))); } else sm=max(ink(vT.y,.0011,fwidth(vT.y))*step(vS,.2),ink(abs(vR.x)-.0085,.0009,fwidth(vR.x))*step(.05,vR.z)*step(.96,vR.y));
  sm=max(sm,ink((vS-.5)/max(fwidth(vS),1e-5)*mm,.0011,mm)*step(1.1,vR.y));       // where the sleeve is sewn on
  alb*=1.-.40*sm; ` + END);
export const labelMaterial = (u) => mat(u, SKIN + `in vec2 aUV; out vec3 vR,vN; out vec2 vU; out float vC,vA; void main(){ vec3 p,n; skin(vR,p,n); vN=mat3(place)*n; vU=aUV; vC=position.w; vA=aMat.y; gl_Position=proj*view*place*vec4(p,1.); gl_Position.z-=.0007*gl_Position.w; }`,
  LIGHT + BREAK + `uniform sampler2D atlas; in vec3 vR,vN; in vec2 vU; in float vC,vA; out vec4 o; void main(){ if(vC+edge(vR)>gone) discard; vec4 t=texture(atlas,vU); if(t.a<.5) discard; o=vec4(shade(normalize(vN),vec3(0.,0.,1.),t.r*.95+.02,.2,vA),1.,0.,1.); }`);
// the squares: some of the points of his surface, set free as soon as the edge has passed them
export const dustMaterial = (u) => mat(u, SKIN + BREAK + `uniform vec3 wind; uniform float px, mist; out float vL,vA; 
float n1(float x){ return fract(sin(x*78.233)*43758.5453); }
void main(){ vec3 r,p,n; skin(r,p,n); float id=float(gl_VertexID), a=n1(id), b=n1(id+.37), c=n1(id+.71), e=n1(id+.13), go=position.w+edge(r)-gone; vec4 w=place*vec4(p,1.);
  float life=clamp(go/.50,0.,1.), fl=fract(time*(.10+.12*a)+b); float t=clamp(life*(.55+.9*c)+.16*fl*smoothstep(0.,.2,life),0.,1.);
  vec3 sw=vec3(sin(w.y*9.+time*.9+a*6.3),sin(w.x*8.+time*.7+b*6.3),cos(w.y*7.-time*.8+c*6.3)); w.xyz+=wind*pow(t,1.35)*(.25+1.1*c*c+.25*a)+(sw*.10+(vec3(a,b,c)-.5)*.34)*t*length(wind)*.75+mat3(place)*n*.03*t;
  gl_Position=proj*view*w; float big=pow(e,10.); gl_PointSize=max(1.,px*(.70+.75*b+big*6.0)*(1.-.34*t)); vA=step(.0,go)*step(.0001,life)*(1.-smoothstep(.45,1.,t))*(.30+.70*c)*mist; vL=mix(.32,1.1,a*a*a)*(.86+.14*sin(time*9.+id))*(1.+.9*big); if(go<0.) gl_Position=vec4(2.,2.,2.,1.); }`,
  `in float vL,vA; out vec4 o; void main(){ o=vec4(vL*vA,vA*.6,0.,vA); }`, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
// which points become squares: as many per area everywhere
export function dustGeometry(geo, count, seed = 7) {
  const P = geo.getAttribute('position'), I = geo.index.array, w = new Float32Array(P.count), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let sum = 0, r = seed;
  for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); const s = b.cross(c).length(); w[I[i]] += s; w[I[i + 1]] += s; w[I[i + 2]] += s; sum += s * 3; }
  const ids = []; for (let i = 0; i < P.count; i++) { r = (r * 16807) % 2147483647; if (r / 2147483647 < w[i] / sum * count) ids.push(i); } const g = new THREE.BufferGeometry(); for (const n of ['position', 'aN', 'aBone', 'aWeight', 'aMat']) g.setAttribute(n, geo.getAttribute(n)); g.setIndex(ids); g.boundingSphere = geo.boundingSphere; return g;
}

// ---- the man himself
const D2R = Math.PI / 180, sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Man {
  constructor({ meta, geo }, scene, dust = 1) {
    const u = this.u = uniforms(), rig = this.rig = new Rig(meta); this.meta = meta; u.bones.value = rig.tex; u.lo.value.set(...meta.lo); u.size.value = meta.size; u.line.value = meta.line; this.meshes = [];
    const put = (o) => { o.frustumCulled = false; scene.add(o); this.meshes.push(o); return o; }; put(new THREE.Mesh(geo.suit, suitMaterial(u))); put(new THREE.Mesh(geo.gear, gearMaterial(u))); put(new THREE.Mesh(geo.labels, labelMaterial(u))); this.dust = [put(new THREE.Points(dustGeometry(geo.suit, 7600 * dust), dustMaterial(u))), put(new THREE.Points(dustGeometry(geo.gear, 5600 * dust, 11), dustMaterial(u)))];
    this.poses = POSES.map((p) => ({ o: rig.solve(p), q: this.root(p.root), at: p.at, size: p.size || 1 })); this.ball = rig.solve(BALL); this.q = new THREE.Quaternion(); this.spin = new THREE.Quaternion(); this.look = { x: 0, y: 0 }; this.lamp = new THREE.Vector3(); this.born = 1; this.focus = 0; this.face = new THREE.Vector2(); this.near = 2.6; this.jolt = { y: 0, r: 0 };
  }
  root([y, x, z]) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D2R, y * D2R, z * D2R, 'ZYX')); }
  // P: 0 .. 6, whole numbers are sections, in between he turns. t: seconds
  set(P, t, size, calm = 1) {
    const u = this.u, n = this.poses.length, i = Math.min(n - 2, Math.max(0, Math.floor(P))), f = Math.min(1, Math.max(0, P - i)), A = this.poses[i], B = this.poses[i + 1], T = TURNS[i], k = sst(.02, 1, f), mid = Math.sin(Math.PI * k), hump = mid * mid;
    let o = mix(A.o, B.o, k); if (hump > .002) { const b = {}; for (const m in o) b[m] = this.ball[m] || o[m]; o = mix(o, b, hump * T.ball); }
    if (this.focus > 0) { const C = this.poses[2].o; for (const m in o) if (/^(arm|fore|hand)|\d[LR]$/.test(m)) o[m] = o[m].clone().slerp(C[m], this.focus); }
    // he never keeps quite still
    const w = (a, b, c = 0) => Math.sin(t * a + c) * b * calm * D2R, e = this._e ||= new THREE.Euler(), q = this._q ||= new THREE.Quaternion(), turn = (m, x, y, z) => { o[m].premultiply(q.setFromEuler(e.set(x, y, z))); };
    turn('armR', w(.53, 3.2), w(.37, 2.2, 1), w(.61, 3.4, 2)); turn('foreR', w(.53, 4.5, -.5), w(.37, 2.5, .6), w(.61, 4.6, 1.5)); turn('armL', w(.47, 3.4, 4), w(.41, 2.4, 2), w(.57, 3.6, .4)); turn('foreL', w(.47, 4.8, 3.4), 0, w(.57, 5.0, -.2)); for (const s of 'RL') { const c = s === 'R' ? 0 : 2.3; turn('leg' + s, w(.43, 3, c), 0, w(.31, 1.6, c)); turn('shin' + s, w(.43, 4.6, c - .8), 0, w(.31, 1.6, c)); turn('foot' + s, w(.43, 6, c - 1.5), 0, 0); turn('hand' + s, w(.7, 5, c), 0, w(.6, 5, c + 1)); }
    const hi = Math.max(0, 1 - Math.abs(P) * 3) * calm, wave = hi * sst(.35, .75, Math.sin(t * .62 + 1.1) * .5 + .5); if (wave > 0) { const a = Math.sin(t * 6.4) * wave * 15 * D2R; turn('foreR', 0, 0, a); turn('handR', 0, 0, a * 1.9); }      // hello
    o.head.premultiply(q.setFromEuler(e.set(this.look.y * .34 + w(.5, 1.6), this.look.x * .46 + w(.33, 2.4, 1), w(.29, 1.6)))); o.neck.premultiply(q.setFromEuler(e.set(this.look.y * .12, this.look.x * .18, 0)));
    const Q = this.q.copy(A.q).slerp(B.q, k), ax = (this._a ||= new THREE.Vector3()).set(...T.axis).normalize(); Q.premultiply(q.setFromAxisAngle(ax, k * Math.PI * 2)); Q.premultiply(q.setFromEuler(e.set(this.look.y * .10 + w(.31, 1.7, 2), this.look.x * .16 + w(.23, 3.0), w(.27, 1.8, 1)))); Q.premultiply(this.spin); const F = this.focus; if (F > 0) Q.slerp((this._f ||= new THREE.Quaternion()).setFromEuler(e.set(.02 + this.look.y * .10, .20 + this.look.x * .16, -.05, 'ZYX')), F * .92);
    const hip = this.rig.bones[0].at; if (this.jolt.r) Q.premultiply(q.setFromEuler(e.set(0, 0, this.jolt.r, 'XYZ'))); this.rig.put(o, { q: (this._i ||= new THREE.Quaternion()), p: hip }); const s = size * (A.size + (B.size - A.size) * k) * (1 - T.dip * hump) * (1 + (this.near - 1) * F) / 1.9, at = (a) => A.at[a] + (B.at[a] - A.at[a]) * k, m = u.place.value, y = .95 + .09 * hump + .40 * F;
    m.compose((this._p ||= new THREE.Vector3()).set((at(0) + T.drift[0] * hump) * size / .433 + Math.sin(t * .31) * .0035 * calm + this.face.x * F, (-at(1) + T.drift[1] * hump) * size / .433 + Math.sin(t * .47) * .0065 * calm + this.jolt.y * size + this.face.y * F, 0), Q, (this._s ||= new THREE.Vector3()).setScalar(s)); m.multiply((this._m ||= new THREE.Matrix4()).makeTranslation(0, -y, 0));
    const gone = sst(.10, .45, f) * (1 - sst(.55, .92, f)); u.gone.value = gone > 0 ? 1.08 - (1.08 - T.deep) * gone : 2; const N = this.born; if (N < 1) u.gone.value = Math.min(u.gone.value, -.12 + 1.24 * N); u.time.value = t; if (N < 1) u.wind.value.set(-.25, -.9, .1).multiplyScalar(size * .8); else u.wind.value.set(...T.wind).multiplyScalar(size * .95); this.dust.forEach((d) => { d.visible = gone > 0 || N < 1; });
    this.lamp.set(...this.meta.lamp).applyMatrix4(m); return this;
  }
}
```

**`js/poses.js`**

```js
// What he does in every section. Directions are seen from his chest: x = to his left (our right), y = up, z = out of his chest. u upper arm, f forearm, h hand, p where the palm looks, curl of the fingers (-1 open, 0 loose, 1 fist); t thigh, s shin, o foot
export const POSES = [
  // 1 hello
  { root: [28, 2, -7], at: [.008, .010], size: 1.02, spine: [-2, 3, -2], head: [2, -13, 0],
    armR: { u: [-.60, -.80, -.02], f: [-.18, .95, .22], h: [-.12, .98, .08], p: [-.40, -.05, 1], curl: [-.7, -.8, -.6, -.5, -.5] }, armL: { u: [.72, -.68, .04], f: [.86, -.46, .18], h: [.78, -.58, .22], p: [-.42, -.55, -.6], curl: .1 },
    legR: { t: [-.20, -.96, .18], s: [-.26, -.94, -.16], o: [-.34, -.80, .46] }, legL: { t: [.14, -.94, .30], s: [.02, -.90, -.40], o: [.34, -.86, .36] } },
  // 2 gliding
  { root: [26, 4, -11], at: [-.008, .006], size: 1, spine: [-3, 3, 2], head: [3, 4, -6],
    armR: { u: [-.84, -.46, .20], f: [-.90, -.30, .30], h: [-.90, -.38, .16], p: [-.20, -.90, .30], curl: -.15 }, armL: { u: [.86, -.50, .02], f: [.88, -.42, .20], h: [.74, -.66, .06], p: [-.30, -.50, -.75], curl: .05 },
    legR: { t: [-.08, -.98, .16], s: [-.14, -.96, -.22], o: [-.16, -.88, .42] }, legL: { t: [.12, -.94, .32], s: [.04, -.88, -.46], o: [.10, -.97, .20] } },
  // 3 hand on the box
  { root: [38, 4, -11], at: [-.010, .006], size: 1, spine: [3, 5, 0], head: [9, 4, -4],
    armR: { u: [-.36, -.90, .16], f: [.66, .22, .72], h: [.86, .22, .44], p: [.40, -.20, -.90], curl: .35 }, armL: { u: [.64, -.76, .12], f: [.52, -.80, .32], h: [.42, -.88, .22], p: [-.72, -.30, -.42], curl: .25 },
    legR: { t: [-.10, -.97, .22], s: [-.14, -.92, -.36], o: [-.12, -.94, .30] }, legL: { t: [.10, -.96, .26], s: [.06, -.88, -.46], o: [.06, -.99, .12] } },
  // 4 warming up
  { root: [37, 2, -12], at: [.008, .010], size: 1, spine: [0, 4, 0], head: [5, 2, 0],
    armR: { u: [-.30, -.93, -.06], f: [.56, -.12, .82], h: [.74, -.06, .66], p: [.52, -.30, -.80], curl: .75 }, armL: { u: [.66, -.72, .16], f: [.52, .16, .84], h: [.44, .18, .88], p: [-.60, -.66, .30], curl: .95 },
    legR: { t: [-.14, -.97, .18], s: [-.18, -.94, -.28], o: [-.20, -.86, .46] }, legL: { t: [.06, -.95, .30], s: [.02, -.90, -.42], o: [.04, -.97, .24] } },
  // 5 what day is it
  { root: [41, 4, -15], at: [.014, .008], size: 1, spine: [4, 3, 0], head: [13, -6, 0],
    armR: { u: [-.30, -.92, .22], f: [.58, .10, .80], h: [.80, .08, .58], p: [.20, -.92, -.30], curl: .2 }, armL: { u: [.44, -.88, .18], f: [-.16, .12, .98], h: [-.20, .02, .98], p: [-.10, -.98, .05], curl: .45 },
    legR: { t: [-.08, -.95, .30], s: [-.12, -.90, -.42], o: [-.10, -.95, .28] }, legL: { t: [.10, -.90, .42], s: [.06, -.84, -.54], o: [.06, -.98, .14] } },
  // 6 thinking
  { root: [32, 2, -11], at: [.010, .008], size: 1, spine: [2, 4, 1], head: [8, -4, 6],
    armR: { u: [-.28, -.84, .46], f: [.46, .78, .42], h: [.62, .72, .30], p: [.34, .10, -.94], curl: [.25, .9, .95, .95, .1] }, armL: { u: [.70, -.70, .08], f: [.62, -.72, .30], h: [.56, -.80, .18], p: [-.60, -.44, -.50], curl: .3 },
    legR: { t: [-.12, -.97, .18], s: [-.16, -.94, -.28], o: [-.16, -.86, .48] }, legL: { t: [.16, -.94, .28], s: [.10, -.90, -.40], o: [.30, -.90, .26] } },
  // 7 come in
  { root: [20, 2, -9], at: [.008, .002], size: 1.02, spine: [-2, 2, -1], head: [2, 2, 0],
    armR: { u: [-.46, -.86, .10], f: [-.34, .26, .90], h: [-.36, .10, .92], p: [.20, .94, .10], curl: -.35 }, armL: { u: [.84, -.52, .06], f: [.92, -.14, .34], h: [.94, .06, .30], p: [.02, .86, .46], curl: -.45 },
    legR: { t: [-.16, -.97, .16], s: [-.20, -.95, -.22], o: [-.24, -.82, .50] }, legL: { t: [.12, -.95, .28], s: [.02, -.90, -.42], o: [.18, -.92, .32] } },
];

// curled up, for somersaults
export const BALL = { spine: [26, 0, 0], head: [16, 0, 0], armR: { u: [-.50, -.70, .50], f: [-.10, -.30, .95], h: [.05, -.35, .93], p: [.6, -.7, -.3], curl: .5 }, armL: { u: [.62, -.50, .55], f: [.30, -.20, .93], h: [.15, -.30, .94], p: [-.6, -.7, -.3], curl: .5 }, legR: { t: [-.14, -.52, .84], s: [-.14, -.66, -.74], o: [-.12, -.99, -.10] }, legL: { t: [.14, -.64, .75], s: [.10, -.52, -.85], o: [.10, -.96, -.26] } };
// How he gets from one section to the next: axis of the turn (x right, y up, z to us), how much of a ball he makes, how small he gets, the way he drifts, where his squares are blown, how deep he falls apart
export const TURNS = [
  { axis: [0, 1, 0], ball: .25, dip: .03, drift: [0, .035], wind: [0, -1, .1], deep: .62 },            // round himself
  { axis: [1, .05, -.10], ball: .44, dip: .02, drift: [-.01, -.01], wind: [.05, 1, .1], deep: .60 },   // head over heels
  { axis: [.04, 0, -1], ball: .30, dip: .07, drift: [-.03, .01], wind: [-.35, .95, .1], deep: .56 },   // like the hand of a clock
  { axis: [.30, -1, .38], ball: .55, dip: .08, drift: [.07, -.005], wind: [-1, -.05, .1], deep: .60 }, // round and over the side
  { axis: [.62, 0, -.78], ball: .48, dip: .04, drift: [-.01, .01], wind: [.10, 1, .1], deep: .60 },    // a dive
  { axis: [.22, -1, .42], ball: .50, dip: .46, drift: [.02, .02], wind: [.95, -.45, .1], deep: .60 },  // far away and back
];
```

**`js/sticker.js`**

```js
// Everything printed on him: the round patch, the name on his chest, the number on his knees, the labels on his pack. One sheet of 512 x 512, in grey.
import * as THREE from 'three';
export class Stickers {
  constructor(path, lamp) { this.c = document.createElement('canvas'); this.c.width = this.c.height = 512; this.g = this.c.getContext('2d', { willReadFrequently: false }); this.logo = new Path2D(path); this.lamp = lamp; this.tex = new THREE.CanvasTexture(this.c); this.tex.flipY = false; this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.generateMipmaps = true; this.tex.anisotropy = 4; }
  mark(x, y, w, a, b) { const g = this.g; g.save(); g.translate(x, y); g.scale(w / 2980, w / 2980); g.fillStyle = a; g.fill(this.logo); g.fillStyle = b; g.fillRect(...this.lamp); g.restore(); }
  draw(name, n, up) {
    const g = this.g, T = (s, x, y, f, c, w) => { g.font = f; g.fillStyle = c; let k = 1; if (w) k = Math.min(1, w / g.measureText(s).width); g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(s, 0, 0); g.restore(); }; g.clearRect(0, 0, 512, 512); g.textBaseline = 'middle'; g.textAlign = 'center';
    // the patch: a tower, its light, the sea
    g.save(); g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fillStyle = '#141414'; g.fill(); g.beginPath(); g.arc(128, 128, 98, 0, 7); g.fillStyle = '#e9e9e9'; g.fill(); g.clip(); g.fillStyle = '#1c1c1c'; g.beginPath(); g.moveTo(0, 190); for (let x = 0; x <= 256; x += 4) g.lineTo(x, 184 + Math.sin(x * .11) * 5); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128, 82); g.lineTo(128 + s * 130, 46); g.lineTo(128 + s * 130, 112); g.fillStyle = '#b9b9b9'; g.fill(); } g.fillStyle = '#1c1c1c'; g.beginPath(); g.moveTo(111, 96); g.lineTo(145, 96); g.lineTo(153, 192); g.lineTo(103, 192); g.fill(); g.fillStyle = '#e9e9e9'; for (const y of [112, 136, 160]) g.fillRect(100, y, 56, 10); g.fillStyle = '#1c1c1c'; g.fillRect(104, 92, 48, 6); g.fillRect(114, 70, 28, 22); g.fillRect(110, 62, 36, 8); g.fillStyle = '#fff'; g.fillRect(119, 74, 18, 15); g.restore();
    g.save(); g.translate(128, 128); g.fillStyle = '#eee'; g.font = '600 19px Spline, monospace'; const ring = 'FANAL · PERN · 48°27’N · '; [...ring].forEach((c, i) => { g.save(); g.rotate(i / ring.length * Math.PI * 2 - .9); g.fillText(c, 0, -111); g.restore(); }); g.restore();
    // the name
    g.fillStyle = '#151515'; g.fillRect(256, 0, 256, 84); g.strokeStyle = '#8a8a8a'; g.lineWidth = 2; g.setLineDash([7, 4]); g.strokeRect(263, 7, 242, 70); g.setLineDash([]); T(name.toUpperCase(), 384, 44, '600 47px Host, sans-serif', '#fff', 216);
    // the number, the small label, the big one
    g.fillStyle = '#1a1a1a'; g.fillRect(256, 128, 128, 128); T(String(n), 320, 196, '600 84px Host, sans-serif', '#f4f4f4', 104);
    g.fillStyle = '#1a1a1a'; g.fillRect(384, 128, 128, 128); g.fillStyle = '#f0f0f0'; g.beginPath(); g.moveTo(448, 144); g.lineTo(478, 180); g.lineTo(458, 180); g.lineTo(458, 206); g.lineTo(438, 206); g.lineTo(438, 180); g.lineTo(418, 180); g.fill(); T(up, 448, 230, '600 30px Spline, monospace', '#f0f0f0', 108);
    g.fillStyle = '#eee'; g.fillRect(0, 256, 512, 200); this.mark(64, 292, 392, '#161616', '#161616'); this.tex.needsUpdate = true;
  }
}
```

## 7. Around him

Every thing sinks at its own speed while the page scrolls; near rocks sink faster. Forty-four rocks are scattered by chance and stay small; eighteen more are placed by hand in `NEAR`, always behind him and mostly towards the sides, and the biggest arrive in the last three sections, so space gets fuller as the story goes on. They are lit softly from the front left, with a thin bright rim along the upper edge. The rocks make way for the pointer. Planets are flat squares that know they are balls. Now and then a shooting star, more often during the flight.

**`js/space.js`**

```js
// What floats around him: stars, three galaxies, a comet, two planets, sixty rocks, now and then a shooting star. Grey, like everything here. Unit: height of the window, middle = 0,0. `fall` = how far a thing sinks while the page goes one screen further.
import * as THREE from 'three';
const head = 'precision highp float; precision highp int;', rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const quad = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99); return g; };
const PLANETS = [ { x: -.316, y: .480, fall: .0315, r: .0855, tex: 0, tilt: .35, turn: .020, glow: .34 }, { x: .436, y: -.150, fall: .0330, r: .0530, tex: 1, tilt: -.25, turn: .030, glow: .5 } ];
const FAR = [                                        // part of the picture, place, half size, angle, brightness
  { k: 0, x: .200, y: -.292, fall: .0150, w: .084, h: .132, a: -.10, l: .74, turn: -.016 }, { k: 0, x: .470, y: -.452, fall: .0170, w: .125, h: .075, a: .30, l: .36, turn: .012 }, { k: 1, x: .556, y: -.146, fall: .0170, w: .070, h: .056, a: .05, l: .80, turn: 0 },
  { k: 2, x: .532, y: .116, fall: .0190, w: .066, h: .074, a: 0, l: .78, turn: 0 }, { k: 3, x: .255, y: .292, fall: .0185, w: .0125, h: .040, a: -.22, l: .95, turn: 0 }, { k: 4, x: .014, y: .492, fall: .0120, w: .060, h: .0034, a: .28, l: .80, turn: 0 }, { k: 1, x: -.610, y: -.560, fall: -.030, w: .11, h: .05, a: -.5, l: .30, turn: 0 },
];
const NEAR = [                                       // rocks placed by hand: x, the screen on which it crosses the middle, fall, half size, shape. The bigger, the faster; the biggest come last
  [-.600, 1.90, .20, .023, 0], [-.215, 1.75, .22, .022, 1], [-.335, -.60, .26, .027, 2], [-.500, 2.60, .30, .033, 3], [.330, 3.60, .26, .029, 4], [-.430, 4.20, .28, .038, 2], [-.335, 3.95, .27, .028, 0], [-.560, 6.30, .33, .033, 4], [.400, 6.60, .30, .027, 3],
  [.585, 7.00, .36, .039, 0], [-.475, 7.30, .38, .044, 1], [.600, 8.30, .42, .055, 4], [-.610, 8.55, .36, .044, 3], [-.495, 9.00, .30, .031, 2], [.300, 9.55, .31, .031, 0], [-.130, 9.90, .33, .027, 1], [.165, 8.05, .24, .022, 2], [-.210, 7.95, .26, .020, 3],
];
export class Space {
  constructor(scene, rocks, n = 44) {
    const u = this.u = { view: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, time: { value: 0 }, go: { value: 0 }, wide: { value: 1 }, tall: { value: 1 }, born: { value: 1 }, look: { value: new THREE.Vector2() }, hand: { value: new THREE.Vector2(9, 9) }, px: { value: 1 }, planets: { value: null }, galaxies: { value: null }, star: { value: new THREE.Vector4() }, shot: { value: 0 } }, add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
    const P = 'uniform mat4 view,proj; uniform float time,go,wide,tall,born,px; uniform vec2 look,hand;', raw = (v, f, o) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: head + P + v, fragmentShader: head + P + f, ...o }), put = (o, r) => { o.frustumCulled = false; o.renderOrder = r; scene.add(o); return o; };
    // stars
    let r = rnd(77); const s = new Float32Array(170 * 4); for (let i = 0; i < 170; i++) s.set([(r() - .5) * 2.1, (r() - .5) * 1.25, r(), r()], i * 4); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(s, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99);
    put(new THREE.Points(g, raw('in vec4 position; out float l; void main(){ float y=mod(position.y-go*(.010+.016*position.z)+.62,1.24)-.62; vec4 p=vec4(position.x*wide+look.x*.006,y*tall+look.y*.006,0.,1.); gl_Position=proj*view*p; gl_Position.z=gl_Position.w*.995; gl_PointSize=max(1.,px*(.55+1.1*pow(position.w,6.))); l=(.16+.62*pow(position.w,5.))*(.75+.25*sin(time*(.6+position.z*2.)+position.w*40.)); }', 'in float l; out vec4 o; void main(){ o=vec4(l*born,0.,0.,0.); }', add)), 0);
    // far things: a picture, or a smudge of light
    const q = quad(), inst = (list, set) => { const g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.boundingSphere = q.boundingSphere; for (const k in set) { const a = list.map(set[k]); g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a.flat()), a[0].length)); } g.instanceCount = list.length; return g; };
    put(new THREE.Mesh(inst(FAR, { a: (f) => [f.x, f.y, f.fall, f.l], b: (f) => [f.w, f.h, f.a, f.k], c: (f) => [f.turn] }), raw('in vec3 position; in vec4 a,b; in float c; out vec2 v; out float l,k; void main(){ v=position.xy; l=a.w; k=b.w; float t=c*time; vec2 q=position.xy; q*=b.xy; q=mat2(cos(b.z),sin(b.z),-sin(b.z),cos(b.z))*q; v=mat2(cos(t),sin(t),-sin(t),cos(t))*v; gl_Position=proj*view*vec4(a.x*wide+q.x+look.x*.010,(a.y-go*a.z)*tall+q.y+look.y*.010,0.,1.); gl_Position.z=gl_Position.w*.99; }',
      'uniform sampler2D galaxies; in vec2 v; in float l,k; out vec4 o; void main(){ float s; if(k<2.5){ vec2 p=v*vec2(.5,-.5)+.5; s=max(abs(v.x),abs(v.y))<1.?texture(galaxies,(vec2(mod(k,2.),floor(k/2.))+clamp(p,.004,.996))*.5).r:0.; s=pow(s,k<.5?1.5:k<1.5?1.25:1.75); } else if(k<3.5) s=exp(-dot(v*vec2(2.1,1.),v*vec2(2.1,1.))*3.6)*.9+exp(-dot(v*vec2(3.,2.),v*vec2(3.,2.))*5.)*.35; else s=exp(-v.y*v.y*5.)*(exp(-abs(v.x)*3.4)+.9*exp(-v.x*v.x*160.))*(1.-smoothstep(.8,1.,abs(v.x))); o=vec4(s*l*born,0.,0.,0.); }', add)), 1);
    // planets: a flat square that knows it is a ball
    put(new THREE.Mesh(inst(PLANETS, { a: (f) => [f.x, f.y, f.fall, f.r], b: (f) => [f.tex, f.tilt, f.turn, f.glow] }), raw('in vec3 position; in vec4 a,b; out vec2 v; out vec4 w; void main(){ v=position.xy*1.45; w=b; gl_Position=proj*view*vec4(a.x*wide+v.x*a.w+look.x*.016,(a.y-go*a.z)*tall+v.y*a.w+look.y*.016,0.,1.); gl_Position.z=gl_Position.w*.97; }',
      `uniform sampler2D planets; in vec2 v; in vec4 w; out vec4 o; void main(){ float r=length(v), e=fwidth(r)*1.1, a=1.-smoothstep(1.-e,1.+e*.2,r); vec3 n=vec3(v,sqrt(max(0.,1.-r*r))), L=normalize(vec3(-.80,.46,.34)); float d=dot(n,L), c=cos(w.y), s=sin(w.y); vec3 m=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z); float u=atan(m.x,m.z)/6.28318+.5+time*w.z*.16+w.x*.3, y=acos(clamp(m.y,-1.,1.))/3.14159;
        float t=textureLod(planets,vec2(fract(u),(clamp(y,.004,.996)+w.x)*.5),0.).r, lit=clamp(d*1.25+.30,0.,1.), g; if(w.x<.5) g=t*(.26+.40*lit)+pow(1.-n.z,3.)*clamp(d+.35,0.,1.)*.22; else g=t*(.012+.50*pow(lit,1.5))+pow(1.-n.z,2.4)*clamp(d,0.,1.)*.95+.01;
        float h=exp(-max(r-1.,0.)*9.)*clamp(.20+dot(v/max(r,.01),L.xy)*.9,0.,1.)*w.w*.34*(1.-a); o=vec4((g*a+h)*born,0.,0.,a*born); }`, { ...add, blendDst: THREE.OneMinusSrcAlphaFactor })), 2);
    // rocks
    const h = new DataView(rocks), hn = h.getUint32(0, true), shapes = JSON.parse(new TextDecoder().decode(new Uint8Array(rocks, 4, hn))); let at = 4 + hn; r = rnd(2026); const list = shapes.map(() => []);
    for (let i = 0; i < n; i++) { const near = Math.pow(r(), 1.9), size = .0075 + .040 * near * (.6 + .4 * r()), fall = .045 + .165 * near + .03 * r(); let x = (r() - .5) * 1.62; const top = .62 + fall * 8.6, y = -.60 + r() * (top + .60); if (size > .016 && Math.abs(x) < .17) x = Math.sign(x || 1) * (.19 + r() * .5); list[i % 5].push({ x, y, fall, size, z: near * .55 - .5 + (r() > .86 ? .55 : 0), a: [r() - .5, r() - .5, r() - .5], s: (.10 + .28 * r()) * (r() < .5 ? -1 : 1), o: r() * 6.28, l: .62 + .38 * r() }); }
    for (const [x, at, fall, size, k] of NEAR) list[k].push({ x, y: at * fall, fall, size, z: -.25, a: [r() - .5, r() - .5, r() - .5], s: (.08 + .12 * r()) * (r() < .5 ? -1 : 1), o: r() * 6.28, l: 1 });
    const mat = raw(`in vec3 position,nor; in vec4 a,b,c; out vec3 n,p; out float l; vec3 turn(vec3 v,vec3 k,float t){ return v*cos(t)+cross(k,v)*sin(t)+k*dot(k,v)*(1.-cos(t)); }
      void main(){ vec3 k=normalize(b.xyz); float t=c.y+time*b.w; n=turn(nor,k,t); p=position*3.; vec2 q=vec2(a.x*wide+look.x*(.02+.06*(c.x+.5)),(a.y-go*a.z)*tall+look.y*(.02+.06*(c.x+.5))+sin(time*.3+c.y)*.004), d=q-hand; q+=d*exp(-dot(d,d)*60.)*.9; l=c.z; gl_Position=proj*view*vec4(vec3(q,c.x)+turn(position,k,t)*a.w*smoothstep(c.w,c.w+.5,born),1.); }`,
      `in vec3 n,p; in float l; out vec4 o; float h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); } float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 m=normalize(n), N=normalize(n+(vec3(vn(p*2.1),vn(p*2.1+9.),vn(p*2.1+19.))-.5)*.48); float d=dot(N,normalize(vec3(-.55,.62,.50))), w=clamp((d+.25)/1.25,0.,1.); float g=(.075+.33*pow(w,1.3))*(.78+.34*vn(p*4.))*l+pow(1.-abs(m.z),3.)*clamp(m.y*.9+m.x*.3+.10,0.,1.)*.62*l; o=vec4(g*born,0.,0.,1.); }`, {});
    list.forEach((L, i) => { const [nv, nf] = shapes[i], g = inst(L, { a: (f) => [f.x, f.y, f.fall, f.size], b: (f) => [...f.a, f.s], c: (f) => [f.z, f.o, f.l, f.o / 6.28 * .5] }); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(rocks.slice(at, at + nv * 8)), 4, true)); at += nv * 8; g.setAttribute('nor', new THREE.BufferAttribute(new Int8Array(rocks.slice(at, at + nv * 4)), 4, true)); at += nv * 4; g.setIndex(new THREE.BufferAttribute(new Uint16Array(rocks.slice(at, at + nf * 2)), 1)); at += nf * 2 + (nf % 2) * 2; put(new THREE.Mesh(g, mat), 3); });
    // the shooting star: star = from x,y / way x,y; shot = 0..1
    this.meteor = put(new THREE.Mesh(quad(), raw('uniform vec4 star; uniform float shot; in vec3 position; out vec2 v; void main(){ v=position.xy; vec2 d=normalize(star.zw), q=star.xy+star.zw*shot+d*(position.x-1.)*.055+vec2(-d.y,d.x)*position.y*.0028; gl_Position=proj*view*vec4(q,-.3,1.); }', 'uniform float shot; in vec2 v; out vec4 o; void main(){ float t=v.x*.5+.5, s=pow(t,2.2)*exp(-v.y*v.y*(2.+7.*(1.-t)))*(1.-smoothstep(.96,1.,t))+exp(-dot((v-vec2(.93,0.))*vec2(14.,1.),(v-vec2(.93,0.))*vec2(14.,1.))*3.); o=vec4(s*sin(3.1416*clamp(shot,0.,1.))*.95,0.,0.,0.); }', add)), 4);
    this.next = 3.4; this.rare = 1; this.rand = rnd(9); this.meteor.visible = false;
  }
  shoot(x, y) { const r = this.rand, a = -.55 - r() * .5 + (r() < .4 ? Math.PI + 1.9 : 0); this.u.star.value.set(x ?? (r() - .5) * 1.1, y ?? r() * .4, Math.cos(a) * .42, Math.sin(a) * .42); this.t0 = this.u.time.value; this.meteor.visible = true; }
  set(t, go) { const u = this.u; u.time.value = t; u.go.value = go; if (this.meteor.visible) { const k = (t - this.t0) / .95; u.shot.value = k; if (k > 1 || k < 0) this.meteor.visible = false; } else if (t > this.next) { this.next = t + (4 + this.rand() * 6) * this.rare; this.shoot(); this.seen?.(); } }
}
```

## 8. Time, scroll and hands

`place(y)` turns the scroll into `P`, from 0 to 6: whole numbers are sections, in between he turns while the next section comes in over one window height. The line is `l = (f − .24) / .54` of the way down. `hue(y)` answers for any height on the page which colour it has now; every element with the class `a` asks it. Everything else has a clock.

`?step` in the address stops the clock: then `ev.jump(4.2)` (in window heights) and `ev.tick(1/30)` in the console show any moment.

**`js/main.js`**

```js
// fanal: seven sections, seven skies, one man in a suit. The page scrolls by itself, as pages do; everything behind it follows.
import * as THREE from 'three';
import { Screen } from './screen.js';
import { Space } from './space.js';
import { load, Man } from './astro.js';
import { Stickers } from './sticker.js';
import { SKIES } from './palette.js';
import { COPY, FLIGHTS } from './copy.js';
import { write } from './page.js';
import { frame, sight, marks, seats, clock } from './hud.js';
import { Seat } from './seat.js';
import { sound, play, cabin } from './sound.js';
import { pace } from './pace.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], Q = new URLSearchParams(location.search), step = Q.has('step'), film = step && Q.has('grow'), now = () => film ? clockT * 1000 : performance.now(), body = document.body, root = document.documentElement, main = $('main');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (r, dt) => 1 - Math.exp(-dt * r), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lang = Q.get('lang'); try { lang ||= localStorage.getItem('fanal-lang'); } catch {} if (!COPY[lang]) lang = /^fr/i.test(navigator.language) ? 'fr' : 'en';
const G = { W: 0, H: 0, u: 1, in: 16, R: 1, Hu: 1, mid: [0, 0], tall: false }, ptr = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1, in: false }, spring = { y: 0, vy: 0, r: 0, vr: 0 }, spinV = new THREE.Vector2();
let scr = null, space = null, man = null, stick = null, secs = [], tinted = [], view = null, Y = 0, P = 0, at = -1, flight = 0, who = '', clockT = 0, age = 0, fine = 1, focus = 0, drag = null, free = 9, ride = null, moved = 0, lastFlash = 0, lineAt = -9999, skyB = 0, sec = 0;
const C = () => COPY[lang], D = .5 / Math.tan(Math.PI / 15);

// ---- words
function words(keep) {
  const c = C(), y = main.scrollTop; root.lang = lang; document.title = c.title; $('meta[name=description]').content = c.desc; $('.home').setAttribute('aria-label', c.home); $('#menu span').textContent = body.classList.contains('menu') ? c.close : c.menu; $('#nogl').textContent = c.nogl; write(main, lang, flight, who); seats(lang, flight);
  $('#nav').innerHTML = `<ol>${c.names.map((n, i) => `<li style="--i:${i};--c:${SKIES[i].a}"><button type="button" data-n="${i}"><small>${String(i + 1).padStart(2, '0')}</small>${n}</button></li>`).join('')}</ol><div class="mono"><button type="button" id="lang" lang="${c.otherLang}">${c.other}</button><button type="button" id="sound" aria-pressed="${sound.on}">${c.sound[+sound.on]}</button></div>`;
  $$('#nav li button').forEach((b) => { b.onclick = () => { menu(false); go(+b.dataset.n); }; }); $('#lang').onclick = () => { lang = c.otherLang; try { localStorage.setItem('fanal-lang', lang); } catch {} words(true); size(true); $('#lang').focus(); }; $('#sound').onclick = (e) => { const on = sound.toggle(); e.target.textContent = C().sound[+on]; e.target.setAttribute('aria-pressed', on); };
  $$('[data-go]').forEach((b) => { b.onclick = () => seat.show(lang, flight, b); }); $$('.boxes button').forEach((b) => { b.onclick = () => { pick(+b.dataset.f); play.click(); }; }); at = -1; if (!body.classList.contains('wait')) watch(); if (keep) { $$('.r', main).forEach((e) => e.classList.add('in')); main.scrollTop = y; } print();
}
function pick(f) { flight = f; seats(lang, f); $$('.boxes button').forEach((b, i) => { b.classList.toggle('on', i === f); b.setAttribute('aria-pressed', i === f); }); $$('.go em', main).forEach((e) => { e.textContent = FLIGHTS[f].tab; }); you(); print(); measure(); }
const you = () => { $('[data-you]').textContent = `${who || C().you}, ${C().days[flight]}`; }, print = () => { if (stick) stick.draw(who || C().you, FLIGHTS[flight].n, lang === 'fr' ? 'HAUT' : 'UP'); };
// words come in when they enter the window
function watch() { view?.disconnect(); view = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); view.unobserve(e.target); } }), { root: main, rootMargin: '0px 0px -3% 0px' }); $$('.r', main).forEach((e) => view.observe(e)); }
function menu(on) { const n = $('#nav'); if (on === n.classList.contains('open')) return; n.classList.toggle('open', on); n.inert = !on; body.classList.toggle('menu', on); $('#menu').setAttribute('aria-expanded', on); $('#menu span').textContent = on ? C().close : C().menu; $$('#nav li button').forEach((b, i) => b.setAttribute('aria-current', i === sec)); play.click(); if (on) $('#nav li button').focus({ preventScroll: true }); else $('#menu').focus({ preventScroll: true }); }
// a slow ride to a section
function go(i) { const y1 = i === 1 ? secs[1].top + G.H * .02 : secs[i].top, y0 = main.scrollTop; if (still || (step && !film)) { main.scrollTop = y1; return; } ride = { y0, y1, t: 0, T: clamp(Math.abs(y1 - y0) / G.H * .75, .9, 4) }; }

// ---- the window. u = one pixel of a 960 x 683 window, Hu = the height that the circle and the man are measured by
function size(force) {
  const W = root.clientWidth, H = innerHeight; if (!force && W === G.W && H === G.H) return; const tall = W / H < 1.02, m = Math.min(W / 960, H / 683), u = tall ? clamp(Math.min(W / 390, H / 690), .84, 1.7) : m > 1 ? 1 + (m - 1) * .78 : Math.max(.90, 1 - (1 - m) * .5), y = main.scrollTop, n = Math.max(0, secs.findLastIndex((a) => a.top <= y + 2)), q = secs.length ? (y - secs[n].top) / secs[n].h : 0;
  Object.assign(G, { W, H, u, tall, in: (tall ? 9 : 16) * u, Hu: tall ? Math.min(H * .84, (W / 2 - 19 * u) / .339) : Math.min(H, (W / 2 - 236 * u) / .339) }); G.R = .339 * G.Hu; G.mid = [W / 2, tall ? Math.max(G.R + 84 * u, H * .385) : H / 2]; G.aside = tall && !!$('[data-corner]'); body.classList.toggle('tall', tall); body.classList.toggle('low', tall && H / u < 760); body.classList.toggle('flat', !tall && H / u < 560);
  for (const [k, v] of [['--u', u], ['--R', G.R], ['--cx', G.mid[0]], ['--cy', G.mid[1]], ['--H', H], ['--in', (tall ? 22 : 32) * u]]) root.style.setProperty(k, v.toFixed(3) + 'px'); frame(G); sight(G, lang); measure();
  if (scr) {
    const d = Q.get('dpr') ? +Q.get('dpr') : Math.min(devicePixelRatio || 1, 2, Math.sqrt(5.4e6 / (W * H))) * Math.sqrt(fine), inner = Math.min(1, Math.sqrt(3.9e6 / (W * H * d * d))) * Math.sqrt(fine); scr.size(W, H, d, Q.get('dpr') ? 1 : inner); const v = scr.u; v.mid.value.set(...G.mid); v.R.value = G.R; v.hu.value = G.Hu; v.u.value = u;
    const n = .1, k = n / D / G.Hu, pr = new THREE.Matrix4().makePerspective(-G.mid[0] * k, (W - G.mid[0]) * k, G.mid[1] * k, (G.mid[1] - H) * k, n, 20), vw = new THREE.Matrix4().makeTranslation(0, 0, -D), px = G.Hu / 683 * d * (Q.get('dpr') ? 1 : inner); for (const o of [man, space]) { o.u.proj.value.copy(pr); o.u.view.value.copy(vw); o.u.px.value = px; } space.u.wide.value = clamp(W / G.Hu / 1.4056, .5, 1.7); space.u.tall.value = Math.max(1, H / G.Hu * .94);
    man.face.set((tall ? 0 : W * .272 - G.mid[0]) / G.Hu, (G.mid[1] - (tall ? H * .205 : H * .56)) / G.Hu); man.near = tall ? clamp((H * .205 - 26 * u) / (.137 * G.Hu), 1.2, 1.95) : 2.85;
  }
  if (force !== 'pace' && y) { main.scrollTop = secs[n].top + q * secs[n].h; measure(); }
}
function measure() {
  const y = main.scrollTop, pin = $('.pin')?.getBoundingClientRect(); secs = [...main.children].map((e) => ({ e, top: e.offsetTop, h: e.offsetHeight })); tinted = $$('.a', main).map((e) => { const r = e.getBoundingClientRect(), p = e.closest('.pin'), g = r.height; return { e, pin: !!p, y: r.top + g / 2 - (p ? pin.top : -y), c: '' }; });
}
// scroll -> where he is: one turn between two sections, while the next one comes in
const place = (y) => { let p = 0; for (let k = 1; k < secs.length; k++) p += clamp((y - secs[k].top + G.H) / G.H); return p; };

// ---- colours: what stands above the line is already in the next section
const DEEP = ['#4a84ff', '#1ba6d8', '#23b88a', '#ec3f8c', '#20b2a4', '#5a68ff', '#4a84ff'], hue = (y) => lineAt > -9000 && y < lineAt ? Math.min(6, Math.floor(P) + 1) : skyB, paint = (o, n) => { if (o.c === n) return; o.c = n; o.e.style.setProperty('--a', SKIES[n].a); o.e.style.setProperty('--b', DEEP[n]); };
const fixed = [{ e: $('#seats'), y: 12 }, { e: $('#clock'), y: -13 }, { e: $('header'), y: 38 }, { e: $('#seat'), y: 300 }, { e: $('#nav'), y: 200 }];
function colours() {
  const s2 = secs[1], off = clamp(Y - s2.top, 0, s2.h - G.H); for (const t of tinted) { const y = (t.pin ? s2.top + off + t.y : t.y) - Y; if (y > -200 && y < G.H + 200) paint(t, hue(y)); } for (const f of fixed) paint(f, hue(f.y < 0 ? G.H + f.y * G.u : f.y * G.u));
}

// ---- section two: five moments
function moment(i) {
  if (i === at) return; const c = C().fly.s[i], first = at < 0, line = $('.now'), say = $('.say'), read = $$('.read b'); line.textContent = `${String(i + 1).padStart(2, '0')} / 05 · ${c[0]} · ${c[1]}`; say.textContent = c[2]; read.forEach((b, k) => { const t = c[3][k]; if (b.textContent !== t) { b.textContent = t; if (!first) again(b); } }); if (!first) { again(line); again(say); play.step(i); if (i === 3) { spring.vy += .62; spring.vr -= 1.1; } if (i === 4) { spring.vy -= .40; spring.vr += .5; } } at = i;
}
const again = (e) => { e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); };

// ---- one frame
const v3 = new THREE.Vector3(), q0 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Yx = new THREE.Vector3(0, 1, 0), I = new THREE.Quaternion();
function tick(dt) {
  clockT += dt; age += dt; if (ride) { ride.t += dt; const k = clamp(ride.t / ride.T), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; main.scrollTop = mix(ride.y0, ride.y1, e); if (k >= 1) ride = null; }
  const top = main.scrollTop, was = P; Y += (top - Y) * (still ? 1 : near(15, dt)); if (Math.abs(top - Y) < .2) Y = top; P = place(Y); if (still) P = Math.round(P);
  const i = Math.min(5, Math.floor(P)), f = P - i, l = (f - .24) / .54, H = G.H; lineAt = f > 0 && l > -.12 && l < 1.14 ? l * H : -9999; skyB = l >= 1.14 ? i + 1 : i; sec = Math.round(P); colours();
  const s2 = secs[1], run = s2.h - H, k = clamp((Y - s2.top) / run); moment(Math.min(4, Math.floor(k * 5))); const out = clamp((Y - s2.top - run) / H); marks(P, out, (y) => SKIES[hue(y)].a);
  const num = $('.count b'); if (num) { const v = String(Math.round(+num.dataset.n * (still ? 1 : S(1.70, 1.99, P)))); if (num.textContent !== v) { num.textContent = v; if (P > was) play.tick(); } }
  if (!step || Q.has('now')) clock(lang, G.aside); else clock(lang, G.aside, new Date(Date.UTC(2027, 4, 14, 4, 40, 0) + clockT * 1000));
  // the double flash of a lighthouse, every ten seconds
  const t = clockT % 10, fl = still ? 0 : Math.max(S(1.9, 2.02, t) * (1 - S(2.1, 2.55, t)), S(3.1, 3.22, t) * (1 - S(3.3, 3.75, t))); if (Math.abs(fl - lastFlash) > .004 || (fl === 0) !== (lastFlash === 0)) { const e = $('.lamp'); if (e) e.style.opacity = (.80 + .20 * fl).toFixed(3); const b = $('.beam'); if (b) b.style.opacity = (fl * .34).toFixed(3); if (fl > .5 && lastFlash <= .5 && P < .5) play.flash(); lastFlash = fl; }
  if (scr) picture(dt, i, f, l, fl, k, run);
}
function picture(dt, i, f, l, fl, k) {
  const v = scr.u, go_ = Y / G.H, e = near(still ? 30 : 3.4, dt); ptr.sx += (ptr.x - ptr.sx) * e; ptr.sy += (ptr.y - ptr.sy) * e; focus += ((seat.open ? 1 : 0) - focus) * near(still ? 30 : 3.6, dt); if (focus < .0004) focus = 0;
  man.look.x = still ? 0 : ptr.sx * (1 - focus * .55); man.look.y = still ? 0 : ptr.sy * (1 - focus * .55); man.focus = S(0, 1, focus); space.u.look.value.set(still ? 0 : -ptr.sx, still ? 0 : ptr.sy); const hx = ptr.in ? (ptr.px - G.mid[0]) / G.Hu : 9, hy = ptr.in ? (G.mid[1] - ptr.py) / G.Hu : 9, h = space.u.hand.value; if (h.x > 5 || hx > 5) h.set(hx, hy); else h.lerp(v3.set(hx, hy, 0), near(7, dt));
  // thrown about by a hand, by a parachute, by the ground
  free += dt; if (drag?.on) free = 0; else { spinV.multiplyScalar(Math.exp(-dt * 1.5)); man.spin.premultiply(q0.setFromAxisAngle(Yx, spinV.x * dt)).premultiply(q0.setFromAxisAngle(X, spinV.y * dt)); const b = S(.7, 2.4, free) * near(1.7, dt); if (b > 0) man.spin.slerp(I, b); }
  for (let n = 0; n < 2; n++) { const d = dt / 2; spring.vy += (-spring.y * 46 - spring.vy * 4.2) * d; spring.y += spring.vy * d; spring.vr += (-spring.r * 30 - spring.vr * 2.6) * d; spring.r += spring.vr * d; } const shake = still ? 0 : S(.82, 1, P) * (k < .2 ? 1 - S(.14, .2, k) : 0); man.jolt.y = spring.y * .11 + shake * .0022 * (Math.sin(clockT * 61) + Math.sin(clockT * 47 + 1)); man.jolt.r = spring.r * .16 + shake * .004 * Math.sin(clockT * 53);
  const grow = still ? 9 : age; man.born = clamp((grow - .55) / 1.9); man.u.mist.value = S(.12, .9, grow); space.u.born.value = S(.15, 1.7, grow); v.day.value = S(0, 1.1, grow) * (1 - .25 * focus); v.sweep.value = grow > 1.6 ? 2 : S(.05, 1.45, grow) * 1.05; space.rare = P > .8 && P < 1.3 ? .32 : 1;
  man.set(P, clockT, .433, still ? 0 : 1); space.set(still ? 4 : clockT, go_); man.u.flash.value = fl;
  const z = v3.copy(man.lamp), p = D / (D - z.z); v.lamp.value.set(G.mid[0] + z.x * p * G.Hu, G.mid[1] - z.y * p * G.Hu, fl * man.born * (man.u.gone.value > 1 ? 1 : .35) * (1 + focus)); const rx = G.tall ? 0 : (G.W * .272 - G.mid[0]) * man.focus; v.mid.value.set(G.mid[0] + rx, G.mid[1]); v.R.value = G.R * (1 + (G.tall ? 0 : .16) * man.focus); v.dim.value = G.tall ? .30 : .42; v.ly.value = lineAt; v.veil.value.set(G.mid[0] - 150 * G.u, G.mid[1] - 30 * G.u - Y - 999 * +seat.open, G.mid[0] + 150 * G.u, G.mid[1] + (G.tall ? 84 : 76) * G.u - Y); v.skyA.value = Math.min(6, i + 1); v.skyB.value = skyB; v.time.value = still ? 4 : clockT; v.flow.value = go_; v.calm.value = still ? 0 : 1; v.shelf.value = G.tall ? 0 : Math.max(S(2.72, 3, P) * (1 - S(3.18, 3.6, P)), .62 * S(4.72, 5, P) * (1 - S(5.18, 5.6, P)));
  cabin(lineAt > -9000 ? Math.max(0, 1 - Math.abs(l * 2 - 1) * .9) : 0, 1 - clamp(l), shake); scr.draw();
}

// ---- hands
const hit = (e) => Math.hypot(e.clientX - G.mid[0], e.clientY - G.mid[1]) < G.R * .96 && !e.target.closest('button,a,input,article,dl,.step') && !seat.open;
function hands() {
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') { ptr.x = clamp((e.clientX - G.mid[0]) / (G.W * .5), -1, 1); ptr.y = clamp((e.clientY - G.mid[1]) / (G.H * .5), -1, 1); ptr.px = e.clientX; ptr.py = e.clientY; ptr.in = true; if (!drag) { const c = hit(e) ? 'grab' : ''; if (main.style.cursor !== c) main.style.cursor = c; } }
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on) { if (Math.hypot(dx, dy) < 5) return; drag.on = true; body.classList.add('spin'); } const n = now(), d = Math.max(.008, (n - drag.t) / 1000), a = 5.4 / G.Hu, vx = dx * a, vy = dy * a * .8; if (man) { man.spin.premultiply(q0.setFromAxisAngle(Yx, vx)).premultiply(q0.setFromAxisAngle(X, vy)); } spinV.lerp({ x: clamp(vx / d, -11, 11), y: clamp(vy / d, -9, 9) }, .4); drag.x = e.clientX; drag.y = e.clientY; drag.t = n;
  }, { passive: true });
  main.addEventListener('pointerdown', (e) => { ride = null; if (e.button > 0 || !hit(e)) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now(), on: false }; main.style.cursor = 'grabbing'; if (e.pointerType === 'mouse') e.preventDefault(); main.focus({ preventScroll: true }); });
  const up = (e) => { if (!drag || e.pointerId !== drag.id) return; if (now() - drag.t > 90) spinV.set(0, 0); drag = null; main.style.cursor = ''; body.classList.remove('spin'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); root.addEventListener('pointerleave', () => { ptr.x = ptr.y = 0; ptr.in = false; });
  main.addEventListener('wheel', () => { ride = null; }, { passive: true }); main.addEventListener('touchstart', () => { ride = null; }, { passive: true });
  // the page itself does not scroll, "main" does: hand it the keys and the wheel that land next to it
  addEventListener('wheel', (e) => { if (!main.contains(e.target) && !seat.open && !body.classList.contains('menu')) main.scrollTop += e.deltaY * (e.deltaMode ? 18 : 1); }, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); if (seat.open || body.classList.contains('menu') || e.metaKey || e.ctrlKey || e.altKey) return; if (/^(Arrow(Up|Down)|Page|Home|End| )/.test(e.key)) { ride = null; const on = document.activeElement; if (!on || on === body || $('header').contains(on) && e.key !== ' ') main.focus({ preventScroll: true }); } });
  $('#menu').onclick = () => menu(!body.classList.contains('menu')); $('.home').onclick = (e) => { e.preventDefault(); menu(false); go(0); }; $('#nav').onclick = (e) => { if (e.target === $('#nav')) menu(false); }; addEventListener('resize', () => size()); document.addEventListener('visibilitychange', () => { moved = 0; });
}
const seat = new Seat({ open: (on) => { body.classList.toggle('seat', on); main.inert = on; $('header').inert = on; }, name: (n) => { who = n; you(); print(); measure(); }, yes: () => { spring.vy += .5; spinV.x += 7.5; free = 0; } });

// ---- start
async function start() {
  const path = $('#fanal path').getAttribute('d'), lamp = ['x', 'y', 'width', 'height'].map((k) => +$('#fanal rect').getAttribute(k)); words(); size(true); hands(); $('#nav').inert = $('#seat').inert = true;
  try { scr = new Screen($('#c')); } catch { scr = null; }
  const shown = () => { body.classList.remove('wait'); watch(); main.focus({ preventScroll: true }); };
  if (scr) {
    const pic = async (f) => { const t = await new THREE.TextureLoader().loadAsync(f); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
    try {
      const [data, rocks, a, b] = await Promise.all([load('assets/astro.bin'), fetch('assets/rocks.bin').then((r) => r.arrayBuffer()), pic('assets/planets.webp'), pic('assets/galaxies.webp'), document.fonts.load('600 40px Host'), document.fonts.load('600 20px Spline')]);
      man = new Man(data, scr.scene, G.tall ? .7 : 1); space = new Space(scr.scene, rocks, G.tall ? 34 : 54); space.seen = () => { if (P > .5 && P < 1.5) play.star(); }; space.u.planets.value = a; space.u.galaxies.value = b; stick = new Stickers(path, lamp); man.u.atlas.value = stick.tex; print(); size(true); age = clockT = 0; if (step && !film) { age = 9; clockT = 4; space.next = 7; }
      tick(.0001); scr.gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 500); });
    } catch (e) { console.error(e); scr = null; }
  }
  if (!scr) { body.classList.add('nogl'); age = 9; } document.fonts.ready.then(() => measure()); if (still || !scr || (step && !film)) shown(); else if (step) ev0 = shown; else setTimeout(shown, 620);
  const keep = scr ? pace((q) => { fine = q; size('pace'); }) : () => {};
  window.ev = { tick: (dt = 1 / 60) => { tick(dt); if (ev0 && age > .62) { ev0(); ev0 = null; } }, go, pick, seat, menu, size: () => size(true), r: scr?.gl, G, set y(v) { main.scrollTop = v * G.H; }, get y() { return main.scrollTop / G.H; }, get top() { return secs.map((s) => s.top / G.H); }, jump: (v) => { main.scrollTop = Y = v * G.H; tick(.0001); }, get state() { return { P: +P.toFixed(3), Y: Y / G.H, at, sec, fine, focus, flight, who, lineAt }; }, man, space, scr };
  if (!step) { const loop = (t) => { const ms = moved ? t - moved : 16; moved = t; keep(ms); tick(Math.min(ms, 50) / 1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop); } window.__ready = true;
}
let ev0 = null;
start();
```

## 9. Frame, marks, seats, clock

Every mark is a layer of its own, so that only opacity and transform ever change: nothing is painted again while you scroll. The clock shows the real time on the island; a figure rolls when it changes.

**`js/hud.js`**

```js
// What is drawn over the picture: the black frame with its two notches, the marks on the circle, the seats, the clock.
import { COPY, FLIGHTS } from './copy.js';
const $ = (s, e = document) => e.querySelector(s), S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, D = Math.PI / 180;
export const ANGLES = [-35, 0, 35];

// a window with round corners; one notch hangs from the top, one stands on the floor
export function frame(G) {
  const { W, H, u } = G, i = G.in, r = 16 * u, n = Math.min(320 * u, W - 2 * i - 2.4 * r) / 2, d = 10 * u, c = W / 2, m = G.aside ? 74 * u : n, e = G.aside ? i + 1.2 * r + m : c, x0 = i, x1 = W - i, y0 = i, y1 = H - i;
  $('#clock').style.left = e + 'px'; $('#frame').setAttribute('viewBox', `0 0 ${W} ${H}`); $('#frame path').setAttribute('d', `M0 0H${W}V${H}H0zM${x0 + r} ${y0}H${c - n}a${d} ${d} 0 0 0 ${d} ${d}H${c + n - d}a${d} ${d} 0 0 0 ${d} ${-d}H${x1 - r}a${r} ${r} 0 0 1 ${r} ${r}V${y1 - r}a${r} ${r} 0 0 1 ${-r} ${r}H${e + m}a${d} ${d} 0 0 0 ${-d} ${-d}H${e - m + d}a${d} ${d} 0 0 0 ${-d} ${d}H${x0 + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y0 + r}a${r} ${r} 0 0 1 ${r} ${-r}z`);
}

// the marks: three points with their dotted threads (2), a gun sight for nobody (3), a box with four handles (7). Each part is a layer of its own, so that only opacity and transform ever change
let N = null;
export function sight(G, lang) {
  const { W, H, u, R, tall } = G, [x, y] = G.mid, c = COPY[lang], el = $('#sight'), w = Math.max(1, .6 * u), t = (k) => [x + Math.cos(k * D) * R, y + Math.sin(k * D) * R], sheet = (cls, s) => `<svg class="${cls}" viewBox="0 0 ${W} ${H}">${s}</svg>`;
  let ticks = ''; for (let k = 0; k < 180; k++) { const a = k * 2 * D, r0 = R * .689, r1 = R * .719; ticks += `M${(x + Math.cos(a) * r0).toFixed(1)} ${(y + Math.sin(a) * r0).toFixed(1)}L${(x + Math.cos(a) * r1).toFixed(1)} ${(y + Math.sin(a) * r1).toFixed(1)}`; }
  const to = tall ? [0, 1, 2].map((k) => [W * [.14, .5, .84][k], y + R + 26 * u]) : [0, 1, 2].map((k) => [W - 171 * u, y + [-91, 2, 95][k] * u]), at = (tall ? [126, 90, 54] : ANGLES).map(t), r = R * .515, q = R * .52, y0 = Math.max(y - G.Hu * .314, tall ? 120 * u : 0);
  const m = tall ? [[x + R * .34, y - R * .615], [x + R * .40, y + R * .58], [x - R * .40, y + R * .58]] : [[x + R * .532, y - R * .463], [x + R * .572, y + R * .412], [x - R * .572, y + R * .412]], tri = '<path d="M-3.600 3.200h7.200L0 -3.400z" fill="none" stroke="#eef2fb" stroke-width=".800"/>';
  el.innerHTML = at.map((p, k) => `<div class="dot" style="--k:${k};--x:${p[0].toFixed(1)}px;--y:${p[1].toFixed(1)}px">${sheet('', `<path d="M${p[0]} ${p[1]}L${to[k][0]} ${to[k][1]}" stroke="#dfe6fa" stroke-opacity=".6" stroke-width="${w}" stroke-dasharray="${1.4 * u} ${2 * u}"/>`)}<i></i><b></b></div>`).join('')
    + sheet('cross', `<path d="M${x - R} ${y}H${x + R}M${x} ${y - R}V${y + R}" stroke="#dfe6fa" stroke-opacity=".34" stroke-width="${w}"/><path d="${ticks}" stroke="#dfe6fa" stroke-opacity=".25" stroke-width="${w}"/>`) + `<svg class="wheel" viewBox="${-q} ${-q} ${2 * q} ${2 * q}" style="left:${x - q}px;top:${y - q}px;width:${2 * q}px;height:${2 * q}px"><circle r="${r}" fill="none" stroke="#dfe6fa" stroke-opacity=".36" stroke-width="${w}" stroke-dasharray="${1.5 * u} ${3.2 * u}"/></svg>`
    + m.map((p, k) => sheet('sign', `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})"><g transform="scale(${u})">${tri}</g><text x="${(k === 2 ? -11 : 11) * u}" y="${3.8 * u}" fill="#dfe6fa" text-anchor="${k === 2 ? 'end' : 'start'}">${tall ? c.safe.m[k].split(',')[0] : c.safe.m[k]}</text></g>`)).join('')
    + `<div class="box" style="left:${W * (tall ? .08 : .2)}px;right:${W * (tall ? .08 : .2)}px;top:${y0}px;height:${y + G.Hu * .314 - y0}px"><i></i><i></i><i></i><i></i></div>`;
  N = { G, dots: [...el.querySelectorAll('.dot')], cross: [el.querySelector('.cross'), el.querySelector('.wheel')], signs: [...el.querySelectorAll('.sign')], box: el.querySelector('.box'), y: at.map((p) => p[1]) };
}
const op = (e, v) => { const k = v < .004 ? 0 : v > .996 ? 1 : +v.toFixed(3); if (e.__o === k) return; if (!k !== !e.__o || e.__o === undefined) e.style.visibility = k ? 'visible' : 'hidden'; e.__o = k; e.style.opacity = k; };
// P: where he is in the seven sections; out: how far the second one has left
export function marks(P, out, col) {
  if (!N) return; const k2 = S(.80, .99, P) * (1 - S(0, .10, out)), k3 = S(1.62, 1.90, P) * (1 - S(2.10, 2.34, P)), k7 = S(5.62, 5.98, P);
  N.dots.forEach((e, i) => { op(e, S(i * .22, i * .22 + .55, k2)); if (k2 > 0) { const c = col(N.y[i]); if (e.__c !== c) { e.__c = c; e.style.setProperty('--c', c); } } }); N.cross.forEach((e) => op(e, k3)); N.signs.forEach((e, i) => op(e, .8 * S(1.80 + i * .045, 1.92 + i * .045, P) * (1 - S(2.12, 2.34, P)))); op(N.box, k7); if (k7 > 0) { const s = (.55 + .45 * k7).toFixed(4); if (N.box.__s !== s) { N.box.__s = s; N.box.style.transform = `scale(${s})`; } }
}

export function seats(lang, f) { const c = COPY[lang], F = FLIGHTS[f]; $('#seats').innerHTML = `<b style="font-weight:400">${c.flight} ${F.n}</b><p>${[0, 1, 2, 3, 4, 5].map((i) => `<i${i < F.taken.length ? '' : ' class="free"'} style="--k:${i}"></i>`).join('')}</p><span>${c.left(6 - F.taken.length)}</span>`; }
// the time over there, a figure rolls when it changes
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); let now = '';
export function clock(lang, short, date = new Date()) {
  const s = fmt.format(date), el = $('#clock'); if (el.dataset.l !== lang + short) { el.dataset.l = lang + short; now = ''; el.innerHTML = `<span>${COPY[lang][short ? 'where' : 'time']}</span><b></b>`; } if (s === now) return; const b = $('b', el);
  if (!now) b.innerHTML = [...s].map((c) => c === ':' ? ':' : `<i><s>${c}</s></i>`).join(''); else { const c = [...b.children]; let k = 0; [...s].forEach((d, i) => { if (d === ':') return; const e = c[k++]; if (d !== now[i]) { e.classList.remove('roll'); e.innerHTML = `<s>${now[i]}<br>${d}</s>`; void e.offsetWidth; e.classList.add('roll'); } }); } now = s;
}
```

## 10. Choosing a window

**`js/seat.js`**

```js
// "Which window?" : six seats seen from above, a name for the chest. Nothing leaves the page.
import { COPY, FLIGHTS } from './copy.js';
import { play } from './sound.js';
const $ = (s, e = document) => e.querySelector(s), A = [0, 1, 2, 3, 4, 5].map((i) => [Math.sin(i * Math.PI / 3), -Math.cos(i * Math.PI / 3)]);
export class Seat {
  constructor(on) { this.el = $('#seat'); this.on = on; this.pick = {}; this.open = false; this.el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); this.hide(); } }); }
  write(lang, f) {
    const c = COPY[lang], s = c.seat, F = FLIGHTS[f], free = [5, 3, 0, 1, 4, 2].filter((i) => !F.taken.includes(i)); this.lang = lang; this.f = f; if (!free.includes(this.pick[f])) this.pick[f] = free[0]; this.el.setAttribute('aria-label', s.t);
    const go = (k, t, em) => `<button class="go" type="${k}"><em>${em}</em><span><i>${t}</i><svg viewBox="0 0 16 9" aria-hidden="true"><path d="M0 0h1.800L4.600 4.500 1.800 9H0l2.800-4.500z"/><path d="M5.700 0h1.800l2.800 4.500L7.500 9H5.700l2.800-4.500z"/><path d="M11.400 0h1.800L16 4.500 13.200 9h-1.800l2.800-4.500z"/></svg></span></button>`;
    this.el.innerHTML = `<form novalidate><div class="pickit"><p class="label in"><svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.75 8v6L5.500 19H200" vector-effect="non-scaling-stroke"/></svg><span>${s.up}</span><b>${F.n}</b></p><h2>${s.t}</h2><p class="when">${c.flight} ${F.n}, ${c.long[f]}. ${c.left2(6 - F.taken.length)}.</p>
<div class="cabin" role="radiogroup" aria-label="${s.t}"><svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="98"/><circle r="92"/><circle r="30"/><path d="M0 -30V-41M26 -15L35.500 -20.500M26 15L35.500 20.500M0 30V41M-26 15L-35.500 20.500M-26 -15L-35.500 -20.500"/></svg>${A.map(([x, y], i) => `<button type="button" role="radio" style="--x:${x.toFixed(3)};--y:${y.toFixed(3)}" data-i="${i}" ${F.taken.includes(i) ? 'disabled ' : ''}aria-label="${s.seatN(i + 1, s.side[i], F.taken.includes(i) ? s.taken : s.free)}">${i + 1}</button><span style="--x:${x.toFixed(3)};--y:${y.toFixed(3)}" aria-hidden="true">${F.taken.includes(i) ? s.who[i] : s.side[i]}</span>`).join('')}</div>
<label for="who">${s.name}</label><input id="who" name="who" type="text" maxlength="11" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"><p class="hint">${s.hint}</p>${go('submit', s.ok, '')}</div>
<div class="done" aria-live="polite"><h2></h2><p class="what"></p><p class="truth">${s.truth}</p>${go('button', s.back, F.tab)}</div></form><button class="x" type="button">${c.close}</button>`;
    const who = $('#who', this.el); who.value = this.name || ''; who.placeholder = lang === 'fr' ? 'Léa' : 'Lou'; who.addEventListener('input', () => { this.name = who.value.trim(); play.key(); this.on.name(this.name); });
    this.seats = [...this.el.querySelectorAll('.cabin button')]; this.seats.forEach((b) => { b.onclick = () => { this.choose(+b.dataset.i); play.click(); }; b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); let i = this.pick[this.f]; do i = (i + d + 6) % 6; while (F.taken.includes(i)); this.choose(i); this.seats[i].focus(); }; });
    $('form', this.el).addEventListener('submit', (e) => { e.preventDefault(); if (!this.el.classList.contains('ok')) this.confirm(); }); $('.x', this.el).onclick = () => this.hide(); $('.done .go', this.el).onclick = () => this.hide(); this.choose(this.pick[f]);
  }
  choose(i) { this.pick[this.f] = i; const c = COPY[this.lang]; this.seats.forEach((b, k) => { const on = k === i; b.classList.toggle('on', on); b.nextElementSibling.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); $('.pickit .go em', this.el).textContent = (this.lang === 'fr' ? 'Siège ' : 'Seat ') + (i + 1); }
  confirm() { const c = COPY[this.lang].seat, i = this.pick[this.f]; $('.done h2', this.el).textContent = c.done(this.name || ''); $('.done .what', this.el).textContent = c.text(FLIGHTS[this.f].n, COPY[this.lang].long[this.f], `${i + 1}, ${c.side[i]}`); this.el.classList.add('ok'); play.yes(); this.on.yes(); $('.done .go', this.el).focus({ preventScroll: true }); }
  show(lang, f, from) { this.from = from; this.write(lang, f); this.el.classList.remove('ok'); this.el.classList.add('open'); this.el.inert = false; this.open = true; this.on.open(true); play.click(); setTimeout(() => { if (this.open) (matchMedia('(pointer: coarse)').matches ? this.seats[this.pick[f]] : $('#who', this.el)).focus({ preventScroll: true }); }, 60); }
  hide() { if (!this.open) return; this.open = false; this.el.classList.remove('open'); this.el.inert = true; this.on.open(false); play.click(); this.from?.isConnected && this.from.focus({ preventScroll: true }); }
}
```

## 11. Layout

Left margin and right margin are 32 `--u`. Titles: Host Grotesk 300 at 28.5, two lines, sliding up from behind an edge. Small type: Spline Sans Mono 450 at 11, capitals. Text: 12, grey at two thirds. Labels are a line with a hook and a white number chip with one cut corner; buttons are an outline with one cut corner and a date tab in the colour of the sky. Upright windows: the ring goes up, the words go under it. If something of yours lives in the bottom right corner, give it `data-corner` and the page makes room.

**`css/style.css`**

```css
@font-face { font-family: Host; src: url(../fonts/host.woff2) format('woff2'); font-weight: 300 800; font-display: swap; }
@font-face { font-family: Spline; src: url(../fonts/mono.woff2) format('woff2'); font-weight: 300 700; font-display: swap; }

/* --u is one pixel of a 960 x 683 window. Everything on the page is counted in it. */
:root { --u: 1px; --ink: #eef2fb; --soft: rgba(222, 228, 246, .66); --line: rgba(222, 228, 246, .22); --black: #05060b; --a: #8ec4ff; --b: #4a84ff; --cx: 50vw; --cy: 50vh; --R: 33.9vh; --H: 100vh; --in: calc(var(--u) * 32); --foot: var(--in); --ease: cubic-bezier(.2, .75, .15, 1); }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { height: 100%; overflow: hidden; overscroll-behavior: none; background: var(--black); color: var(--ink); -webkit-text-size-adjust: 100%; }
body { font: 400 calc(var(--u) * 12)/1.44 Host, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased; }
button, input { font: inherit; color: inherit; background: none; border: 0; border-radius: 0; }
button { cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
a { color: inherit; text-decoration: none; }
:focus-visible { outline: calc(var(--u) * 1.5) solid var(--ink); outline-offset: calc(var(--u) * 4); }
main:focus { outline: none; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
i, em, u { font-style: normal; text-decoration: none; }
ul { list-style: none; }

#c, #sight, #frame { position: fixed; inset: 0; width: 100%; height: 100%; display: block; }
#sight, #frame { pointer-events: none; }
#sight > * { position: absolute; visibility: hidden; opacity: 0; will-change: opacity; } #sight svg { overflow: visible; } #sight > svg:not(.wheel), .dot, .dot svg { inset: 0; width: 100%; height: 100%; } .dot svg { position: absolute; }
.dot i, .dot b { position: absolute; left: var(--x); top: var(--y); width: calc(var(--u) * 7.400); height: calc(var(--u) * 7.400); margin: calc(var(--u) * -3.700); border-radius: 50%; background: var(--c); } .dot i { background: none; box-shadow: 0 0 0 calc(var(--u) * .700) var(--c); animation: ping 2.4s calc(var(--k) * -.75s) linear infinite; } @keyframes ping { from { transform: none; opacity: .6; } to { transform: scale(2.900); opacity: 0; } }
.wheel { animation: turn 160s linear infinite; } @keyframes turn { to { transform: rotate(360deg); } }
.box { border: 1px solid rgba(223, 230, 250, .22); } .box i { position: absolute; width: calc(var(--u) * 5); height: calc(var(--u) * 5); margin: calc(var(--u) * -2.500 - .5px); background: var(--ink); animation: pinch 4.2s linear infinite; } .box i:nth-child(1) { left: 0; top: 0; } .box i:nth-child(2) { left: 100%; top: 0; animation-delay: 1.05s; } .box i:nth-child(3) { left: 100%; top: 100%; animation-delay: 2.1s; } .box i:nth-child(4) { left: 0; top: 100%; animation-delay: 3.15s; } @keyframes pinch { 0%, 24%, 100% { transform: none; } 10%, 14% { transform: scale(1.800); } }
#frame path { fill: var(--black); }

/* something of yours in the right corner (a chat, a badge)? Give it data-corner, and the words on the floor stand a little higher */
body:has([data-corner]) { --foot: max(var(--in), 55px); }

/* ---- small type */
header, .notch, .label, .facts, .pax, .hint1, .tag, .plan, .go, .now, .read, .count span, .dim, .boxes button > span, .boxes em, address, .legal, #sight text, .mono { font: 450 calc(var(--u) * 11)/1.214 Spline, ui-monospace, Menlo, monospace; text-transform: uppercase; letter-spacing: -.005em; }

/* ---- what stays: names, seats, clock */
header > * { position: fixed; top: calc(var(--u) * 38.5 - 1.4em); padding: .8em 0; z-index: 5; }
header .home { left: var(--in); } #menu { right: var(--in); text-transform: uppercase; }
#menu i { display: inline-block; width: 0; height: .62em; margin-right: 0; background: var(--a); transition: width .3s var(--ease), margin .3s var(--ease); }
@media (hover: hover) { #menu:hover i { width: .62em; margin-right: .6em; } .home:hover { color: var(--a); } }
.notch { position: fixed; left: 50%; transform: translateX(-50%); white-space: nowrap; display: flex; align-items: center; z-index: 3; pointer-events: none; }
#seats { top: calc(var(--u) * 12 - .607em); gap: calc(var(--u) * 11); } #seats span { color: var(--soft); }
#clock { bottom: calc(var(--u) * 13 - .607em); gap: calc(var(--u) * 13); }
#seats p { display: flex; gap: calc(var(--u) * 4.1); }
#seats i { position: relative; width: calc(var(--u) * 6.6); height: calc(var(--u) * 6.6); background: var(--a); animation: wave 3.4s calc(var(--k) * .13s) infinite both; }
#seats i.free { background: none; box-shadow: inset 0 0 0 calc(var(--u) * .8) var(--a); animation: none; }
#seats i.free::after { content: ''; position: absolute; inset: 30%; background: var(--a); animation: knock 3.4s calc(var(--k) * .13s + .1s) infinite both; }
@keyframes wave { 0%, 60%, 100% { transform: none; opacity: 1; } 68% { transform: scale(.45); opacity: .55; } 76% { transform: scale(1.2); opacity: 1; } 84% { transform: none; } }
@keyframes knock { 0%, 62%, 86%, 100% { opacity: 0; transform: scale(.4); } 70%, 78% { opacity: 1; transform: none; } }
#clock b { font-weight: 400; display: inline-flex; } #clock b i { display: inline-block; height: 1.214em; overflow: hidden; } #clock b s { display: block; text-decoration: none; } #clock b i.roll s { animation: roll .26s var(--ease) both; }
@keyframes roll { from { transform: translateY(0); } to { transform: translateY(-50%); } }

/* ---- the page that scrolls. Words fade just before they slip under the frame */
main { position: fixed; inset: 0; overflow: hidden auto; scrollbar-width: none; overscroll-behavior: none; touch-action: pan-y pinch-zoom; -webkit-mask: linear-gradient(transparent calc(var(--u) * 19), #000 calc(var(--u) * 58)); mask: linear-gradient(transparent calc(var(--u) * 19), #000 calc(var(--u) * 58)); cursor: default; }
main::-webkit-scrollbar { display: none; } h1, .tag, .pax, .hint1, .spin main { -webkit-user-select: none; user-select: none; }
section { position: relative; min-height: var(--H); } #s4, #s6 { min-height: max(var(--H), calc(var(--u) * 500)); }
#s2 { height: calc(var(--H) * 3.75); } .pin { position: sticky; top: 0; height: var(--H); }
.top { position: absolute; left: var(--in); top: calc(var(--u) * 85); }
.label { position: relative; display: inline-flex; align-items: stretch; height: calc(var(--u) * 19); margin-left: calc(var(--u) * -.5); padding-left: calc(var(--u) * 9); }
.label span { padding: calc(var(--u) * 3) calc(var(--u) * 17) 0 0; }
.label b { font-weight: 500; width: calc(var(--u) * 24); display: grid; place-items: center; background: var(--ink); color: var(--black); clip-path: polygon(0 0, calc(100% - var(--u) * 5) 0, 100% calc(var(--u) * 5), 100% 100%, 0 100%); }
.label svg { position: absolute; left: 0; bottom: 0; width: 100%; height: 100%; overflow: visible; fill: none; stroke: var(--ink); stroke-width: calc(var(--u) * 1.5); }
h2 { font: 300 calc(var(--u) * 28.5)/1.036 Host, 'Helvetica Neue', Arial, sans-serif; letter-spacing: -.012em; margin-top: calc(var(--u) * 18); white-space: nowrap; }
h2 span { display: block; overflow: hidden; padding: .06em 0 .17em; margin-bottom: -.23em; } h2 i { display: block; }
.big { color: transparent; background: linear-gradient(100deg, var(--a) 8%, var(--b) 92%); -webkit-background-clip: text; background-clip: text; }
u { position: relative; display: grid; place-items: center; width: calc(var(--u) * 16.5); height: calc(var(--u) * 16.5); --c: calc(var(--u) * 4.5); --w: max(1px, calc(var(--u) * .7)); font: 400 calc(var(--u) * 11)/1 Spline, monospace;
  background: linear-gradient(var(--ink) 0 0) 0 0/var(--c) var(--w), linear-gradient(var(--ink) 0 0) 0 0/var(--w) var(--c), linear-gradient(var(--ink) 0 0) 100% 0/var(--c) var(--w), linear-gradient(var(--ink) 0 0) 100% 0/var(--w) var(--c), linear-gradient(var(--ink) 0 0) 0 100%/var(--c) var(--w), linear-gradient(var(--ink) 0 0) 0 100%/var(--w) var(--c), linear-gradient(var(--ink) 0 0) 100% 100%/var(--c) var(--w), linear-gradient(var(--ink) 0 0) 100% 100%/var(--w) var(--c); background-repeat: no-repeat; }

/* 1 */
.facts { position: absolute; top: calc(var(--cy) - var(--u) * 12.5); } .facts b { font-weight: 400; margin-left: calc(var(--u) * 6.6); } .facts p { white-space: nowrap; }
.facts.l { right: calc(100% - var(--cx) + var(--R) + var(--u) * 41.5); text-align: right; } .facts.f { left: calc(var(--cx) + var(--R) + var(--u) * 41.5); }
.pax { position: absolute; left: calc(var(--cx) - var(--u) * 106.5); top: calc(var(--cy) - var(--u) * 164); white-space: nowrap; }
.cut { position: absolute; width: calc(var(--u) * 32); height: calc(var(--u) * 32); fill: none; stroke: var(--ink); stroke-width: 1; } .cut.tl { left: calc(var(--cx) - var(--u) * 107); top: calc(var(--cy) - var(--u) * 146); } .cut.br { left: calc(var(--cx) + var(--u) * 75); top: calc(var(--cy) + var(--u) * 143); }
h1 { position: absolute; left: calc(var(--cx) - var(--u) * 132); top: calc(var(--cy) - var(--u) * 31.700); width: calc(var(--u) * 284); } h1 svg { display: block; width: 100%; fill: var(--ink); overflow: visible; } h1 path, h1 rect { transform-box: fill-box; }
.lamp { fill: var(--a); } .beam { position: absolute; left: 97.400%; top: -5%; width: 62vw; height: 24%; opacity: 0; background: linear-gradient(90deg, var(--a), transparent 88%); clip-path: polygon(0 34%, 100% -60%, 100% 160%, 0 74%); mix-blend-mode: screen; pointer-events: none; }
.hint1 { position: absolute; right: calc(100% - var(--cx) - var(--u) * 107); top: calc(var(--cy) + var(--u) * 181); color: var(--soft); white-space: nowrap; } @media (hover: none) { .hint1 { display: none; } } .tall .hint1 { display: none; }
.tag { position: absolute; left: var(--cx); transform: translateX(-50%); top: calc(var(--cy) + var(--u) * 65); white-space: nowrap; }
.plan { position: absolute; left: var(--in); bottom: calc(var(--in) - var(--u) * 1); border-collapse: collapse; } .plan td { padding: 0; height: calc(var(--u) * 13.350); } .plan td:nth-child(1) { width: calc(var(--u) * 32); } .plan td:nth-child(2) { width: calc(var(--u) * 54); } .plan .on { color: var(--a); } .plan .on td:last-child::after { content: ''; display: inline-block; width: .6em; height: .82em; margin-left: .5em; vertical-align: -.06em; background: currentColor; animation: blink 1.1s steps(1) infinite; } @keyframes blink { 50% { opacity: 0; } }
.go { position: absolute; right: var(--in); bottom: var(--foot); min-width: calc(var(--u) * 136); text-align: left; color: var(--a); }
.go em, .boxes em { display: block; width: calc(var(--u) * 80); height: calc(var(--u) * 16); padding-left: calc(var(--u) * 10.500); line-height: calc(var(--u) * 16.500); background: var(--a); color: var(--black); clip-path: polygon(0 calc(var(--u) * 2), calc(var(--u) * 2) 0, calc(100% - var(--u) * 5) 0, 100% calc(var(--u) * 5), 100% 100%, 0 100%); }
.go em { font-weight: 500; }
.go > span { position: relative; display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 5); height: calc(var(--u) * 32); padding: 0 calc(var(--u) * 13); white-space: nowrap; text-transform: uppercase; }
.go > span::before, .go > span::after { content: ''; position: absolute; inset: 0; --w: max(1px, calc(var(--u) * .8)); --n: calc(var(--u) * 5); clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--n)), calc(100% - var(--n)) 100%, 0 100%); }
.go > span::before { background: var(--a); clip-path: polygon(evenodd, 0 0, 100% 0, 100% calc(100% - var(--n)), calc(100% - var(--n)) 100%, 0 100%, 0 0, var(--w) var(--w), var(--w) calc(100% - var(--w)), calc(100% - var(--n) - var(--w) * .42) calc(100% - var(--w)), calc(100% - var(--w)) calc(100% - var(--n) - var(--w) * .42), calc(100% - var(--w)) var(--w), var(--w) var(--w)); }
.go > span::after { background: var(--a); transform: scaleX(0); transform-origin: 0 50%; transition: transform .45s var(--ease); }
.go i, .go svg { position: relative; z-index: 1; transition: color .25s, fill .25s; } .go svg { width: calc(var(--u) * 14); height: calc(var(--u) * 7.900); fill: currentColor; } .go svg path { animation: run 1.5s linear infinite both; } .go svg path:nth-child(2) { animation-delay: .16s; } .go svg path:nth-child(3) { animation-delay: .32s; } @keyframes run { 0%, 45%, 100% { opacity: .35; } 15% { opacity: 1; } }
@media (hover: hover) { .go:hover > span::after { transform: none; } .go:hover i, .go:hover svg { color: var(--black); fill: var(--black); } } .go:active > span::after { transform: none; } .go:active i, .go:active svg { color: var(--black); fill: var(--black); }

/* 2 */
.step { position: absolute; left: var(--in); top: calc(var(--H) - var(--u) * 109); width: calc(var(--u) * 222); } .now { color: var(--a); white-space: nowrap; } .say { margin-top: calc(var(--u) * 10.500); min-height: calc(var(--u) * 52); text-wrap: pretty; }
.now.new { animation: wipe .5s linear both; } .say.new { animation: rise .6s var(--ease) both; } @keyframes wipe { from { clip-path: inset(-10% 100% -10% 0); } to { clip-path: inset(-10% 0 -10% 0); } } @keyframes rise { from { opacity: 0; transform: translateY(calc(var(--u) * 7)); } }
.read { position: absolute; left: calc(100% - var(--u) * 167); top: 0; } .read li { position: absolute; white-space: nowrap; left: 0; top: calc(var(--cy) + var(--u) * var(--y)); display: grid; grid-template-columns: calc(var(--u) * 24.5) auto; align-items: center; } .read li:nth-child(1) { --y: -99; } .read li:nth-child(2) { --y: -6; } .read li:nth-child(3) { --y: 87; } .read b { grid-column: 2; font-weight: 400; color: var(--soft); } .read b i { display: inline-block; } .read b.new { animation: wipe .5s linear both; }

/* 3 */
.dim { position: absolute; left: var(--in); bottom: var(--in); color: var(--soft); }
.count { position: absolute; right: var(--in); bottom: var(--foot); text-align: right; } .count b { display: block; width: max-content; margin-left: auto; font: 300 calc(var(--u) * 104)/.86 Host, sans-serif; letter-spacing: -.03em; padding: 0 .03em .03em 0; font-variant-numeric: tabular-nums; } .count span { display: block; margin-top: calc(var(--u) * 12); }

/* 4 */
.cards { position: absolute; left: var(--in); right: var(--in); bottom: calc(var(--u) * 92); display: grid; grid-template-columns: repeat(3, 1fr); gap: calc(var(--u) * 16); }
article { position: relative; min-height: calc(var(--u) * 140); padding: calc(var(--u) * 15.500) calc(var(--u) * 24) calc(var(--u) * 18) calc(var(--u) * 26.500); } article::before { content: ''; position: absolute; inset: 0; --c: calc(var(--u) * 13); --w: max(1px, calc(var(--u) * .6)); background: linear-gradient(var(--ink) 0 0) 0 0/var(--c) var(--w), linear-gradient(var(--ink) 0 0) 0 0/var(--w) var(--c), linear-gradient(var(--ink) 0 0) 100% 0/var(--c) var(--w), linear-gradient(var(--ink) 0 0) 100% 0/var(--w) var(--c), linear-gradient(var(--ink) 0 0) 0 100%/var(--c) var(--w), linear-gradient(var(--ink) 0 0) 0 100%/var(--w) var(--c), linear-gradient(var(--ink) 0 0) 100% 100%/var(--c) var(--w), linear-gradient(var(--ink) 0 0) 100% 100%/var(--w) var(--c); background-repeat: no-repeat; opacity: .8; }
h3, dt { font: 500 calc(var(--u) * 14.500)/1.25 Host, sans-serif; letter-spacing: -.006em; } h3 { margin-top: calc(var(--u) * 16); } article p { margin-top: calc(var(--u) * 7); color: var(--soft); text-wrap: pretty; }

/* 5 */
.all { position: absolute; left: calc(100% - var(--u) * 168); top: calc(var(--u) * 85); width: calc(var(--u) * 140); color: var(--soft); text-wrap: pretty; }
.boxes { position: absolute; left: var(--in); bottom: var(--in); display: flex; gap: calc(var(--u) * 16); }
.boxes button { position: relative; width: calc(var(--u) * 136); text-align: left; } .boxes em { color: var(--ink); background: #22424b; background: color-mix(in srgb, var(--a) 30%, #0b1420); transition: background .3s, color .3s; }
.boxes button > span { display: block; height: calc(var(--u) * 136); padding: calc(var(--u) * 11) 0 0 calc(var(--u) * 10.500); color: var(--soft); box-shadow: inset 0 0 0 max(1px, calc(var(--u) * 1)) rgba(222, 228, 246, .34); transition: color .3s, box-shadow .3s; }
.boxes b { position: absolute; left: calc(var(--u) * 11); bottom: calc(var(--u) * 5); font: 300 calc(var(--u) * 56)/1.1 Host, sans-serif; letter-spacing: -.04em; font-variant-numeric: lining-nums; padding-right: .06em; } .boxes button:not(.on) b { background: none; color: rgba(222, 228, 246, .56); transition: color .3s; }
.boxes .on em { background: var(--a); color: var(--black); font-weight: 500; } .boxes .on > span { color: var(--ink); box-shadow: inset 0 0 0 max(1px, calc(var(--u) * 1.2)) var(--ink); }
.boxes button > span { position: relative; overflow: hidden; } .boxes .on > span::after { content: ''; position: absolute; inset: 0 0 auto; height: calc(var(--u) * 30); background: linear-gradient(transparent, color-mix(in srgb, var(--a) 22%, transparent) 96%, var(--a) 97%); animation: scan 3.6s linear infinite; } @keyframes scan { from { transform: translateY(-100%); } to { transform: translateY(calc(var(--u) * 136)); } }
@media (hover: hover) { .boxes button:hover > span { color: var(--ink); box-shadow: inset 0 0 0 max(1px, calc(var(--u) * 1)) var(--ink); } .boxes button:not(.on):hover b { color: var(--ink); } }

/* 6 */
.asks { position: absolute; left: var(--in); right: var(--in); bottom: var(--foot); display: flex; justify-content: space-between; align-items: flex-end; } dl { width: calc(var(--u) * 212); border-bottom: 1px solid var(--line); } dl div { min-height: calc(var(--u) * 106.500); padding: calc(var(--u) * 13) 0 calc(var(--u) * 12) calc(var(--u) * 18.500); border-top: 1px solid var(--line); } dt { position: relative; } dt svg { position: absolute; left: calc(var(--u) * -18.500); top: calc(var(--u) * 4); width: calc(var(--u) * 8); fill: var(--a); animation: plus 6s var(--ease) infinite; } @keyframes plus { 0%, 80% { transform: none; } 100% { transform: rotate(180deg); } } dd { margin-top: calc(var(--u) * 7); color: var(--soft); text-wrap: pretty; }

/* 7 */
address { position: absolute; left: var(--in); top: calc(var(--u) * 85.500); } address.f { left: calc(100% - var(--u) * 168); } address p:first-child, .legal { color: var(--soft); } address p + p { margin-top: calc(var(--u) * 8); white-space: nowrap; } address a { transition: color .2s; } @media (hover: hover) { address a:hover { color: var(--a); } }
.see { position: absolute; left: var(--cx); transform: translateX(-50%); top: calc(var(--cy) + var(--R) + var(--u) * -1.5); font: 500 calc(var(--u) * 14.500)/1.4 Host, sans-serif; white-space: nowrap; } .legal { position: absolute; left: var(--in); bottom: calc(var(--in) - var(--u) * 3); line-height: 1.7; }

/* ---- how words arrive */
.r { transition: opacity .7s var(--ease), transform .9s var(--ease); transition-delay: calc(var(--i, 0) * .09s); }
.r:not(.in) { opacity: 0; transform: translateY(calc(var(--u) * 10)); } .tag.r:not(.in), .see.r:not(.in) { transform: translate(-50%, calc(var(--u) * 10)); }
.go.r:not(.in) { transform: none; } .label.r, h2.r, h1.r { opacity: 1; transform: none; transition: none; }
.label span, .label b, .label svg { transition: clip-path .7s var(--ease); clip-path: inset(-20% 0 -20% -2%); } .label b { transition: clip-path .4s .45s var(--ease); clip-path: polygon(0 0, calc(100% - var(--u) * 5) 0, 100% calc(var(--u) * 5), 100% 100%, 0 100%); }
.label:not(.in) span, .label:not(.in) svg { clip-path: inset(-20% 100% -20% -2%); } .label:not(.in) b { clip-path: polygon(0 100%, calc(100% - var(--u) * 5) 100%, 100% 100%, 100% 100%, 0 100%); }
h2 i { transition: transform 1s var(--ease); } h2 span + span i { transition-delay: .09s; } h2 span + span + span i { transition-delay: .18s; } h2:not(.in) i { transform: translateY(112%); }
.cut { transition: opacity .6s .5s, transform .9s .4s var(--ease); } .wait .cut { opacity: 0; } .wait .cut.tl { transform: translate(40%, 40%); } .wait .cut.br { transform: translate(-40%, -40%); }
h1 svg { transition: clip-path 1.2s var(--ease); clip-path: inset(-40% -40% -20% -2%); } .wait h1 svg, h1:not(.in) svg { clip-path: inset(-40% 100% -20% -2%); }
.wait header, .wait #clock { opacity: 0; } .wait #seats i { animation-duration: 1.15s; } header, .notch { transition: opacity .8s .2s; }

/* ---- menu */
#nav { position: fixed; inset: 0; z-index: 4; display: grid; align-content: center; justify-content: end; padding: calc(var(--u) * 70) var(--in); visibility: hidden; opacity: 0; transition: opacity .35s, visibility 0s .35s; background: linear-gradient(90deg, rgba(5, 6, 11, 0) 30%, rgba(5, 6, 11, .82) 72%); } #nav.open { visibility: visible; opacity: 1; transition: opacity .35s; }
#nav ol { list-style: none; } #nav li { overflow: hidden; } #nav li button { display: flex; align-items: baseline; gap: calc(var(--u) * 14); width: calc(var(--u) * 300); padding: calc(var(--u) * 5) 0; font: 300 calc(var(--u) * 28.500)/1.1 Host, sans-serif; letter-spacing: -.012em; text-align: left; transform: translateY(105%); transition: transform .7s calc(var(--i) * .035s) var(--ease), color .2s, padding .4s var(--ease); } #nav.open li button { transform: none; } #nav li small { font: 400 calc(var(--u) * 11)/1 Spline, monospace; color: var(--c); } #nav li button[aria-current='true'] { color: var(--c); } @media (hover: hover) { #nav li button:hover { color: var(--c); padding-left: calc(var(--u) * 10); } }
#nav .mono { display: flex; gap: calc(var(--u) * 26); margin-top: calc(var(--u) * 22); padding-top: calc(var(--u) * 12); border-top: 1px solid var(--line); } #nav .mono button { text-transform: uppercase; padding: .5em 0; } @media (hover: hover) { #nav .mono button:hover { color: var(--a); } }
.menu main { opacity: .07; } .menu #sight { opacity: .2; } #sight { transition: opacity .4s; }

/* ---- choosing a seat */
#seat { position: fixed; inset: 0; z-index: 6; visibility: hidden; opacity: 0; transition: opacity .4s, visibility 0s .4s; } #seat.open { visibility: visible; opacity: 1; transition: opacity .4s .1s; } .seat main, .seat header, .seat #sight { opacity: 0; pointer-events: none; } main { transition: opacity .35s; } .seat .notch { opacity: 1; }
#seat form { position: absolute; left: calc(50% + var(--u) * 84); top: 50%; transform: translateY(-50%); width: min(calc(var(--u) * 372), calc(50% - var(--u) * 116)); } #seat .x { position: absolute; right: var(--in); top: calc(var(--u) * 38.500 - 1.4em); padding: .8em 0; text-transform: uppercase; }
#seat h2 { margin-top: calc(var(--u) * 14); } #seat .when { margin-top: calc(var(--u) * 12); color: var(--soft); }
.cabin { position: relative; width: calc(var(--u) * 250); height: calc(var(--u) * 200); margin: calc(var(--u) * 22) auto calc(var(--u) * 18); } .cabin > svg { position: absolute; left: calc(var(--u) * 25); top: 0; width: calc(var(--u) * 200); height: calc(var(--u) * 200); fill: none; stroke: var(--line); stroke-width: 1; overflow: visible; }
.cabin button { position: absolute; left: calc(var(--u) * 125 + var(--x) * var(--u) * 66); top: calc(var(--u) * 100 + var(--y) * var(--u) * 66); width: calc(var(--u) * 42); height: calc(var(--u) * 42); margin: calc(var(--u) * -21); font: 400 calc(var(--u) * 12)/1 Spline, monospace; box-shadow: inset 0 0 0 max(1px, calc(var(--u) * 1)) var(--ink); transition: background .25s, color .25s; clip-path: polygon(0 0, calc(100% - var(--u) * 7) 0, 100% calc(var(--u) * 7), 100% 100%, 0 100%); } .cabin button[disabled] { cursor: default; color: var(--soft); box-shadow: inset 0 0 0 1px var(--line); background: rgba(222, 228, 246, .10); } .cabin button.on { background: var(--a); color: var(--black); box-shadow: none; } @media (hover: hover) { .cabin button:not([disabled]):not(.on):hover { background: color-mix(in srgb, var(--a) 30%, transparent); } }
.cabin span { position: absolute; left: calc(var(--u) * 125 + var(--x) * var(--u) * 118); top: calc(var(--u) * 100 + var(--y) * var(--u) * 101); transform: translate(calc(-50% + var(--x) * 50%), -50%); font: 400 calc(var(--u) * 9.500)/1 Spline, monospace; color: var(--soft); white-space: nowrap; } .cabin span.on { color: var(--a); }
#seat label { display: block; color: var(--soft); } #seat input { display: block; width: 100%; margin-top: calc(var(--u) * 6); padding: calc(var(--u) * 7) 0; font: 300 max(16px, calc(var(--u) * 24))/1.15 Host, sans-serif; border-bottom: max(1px, calc(var(--u) * 1)) solid var(--ink); outline: none; } #seat input:focus { border-color: var(--a); } #seat input::placeholder { color: rgba(222, 228, 246, .28); } #seat .hint { margin-top: calc(var(--u) * 7); color: var(--soft); }
#seat .go { position: relative; right: auto; bottom: auto; display: block; margin-top: calc(var(--u) * 20); } #seat .done { display: none; } #seat.ok .pickit { display: none; } #seat.ok .done { display: block; } #seat .done p { margin-top: calc(var(--u) * 14); text-wrap: pretty; } #seat .done .truth { color: var(--soft); }

#seat .x, #seat label, #seat .cabin button, .mono { letter-spacing: -.005em; } #seat .x { font: 450 calc(var(--u) * 11)/1.214 Spline, monospace; } #seat label { font: 450 calc(var(--u) * 11)/1.214 Spline, monospace; text-transform: uppercase; }

/* ---- a low window: the choice of a seat gets smaller */
.flat #seat form { zoom: .74; }

/* ---- upright windows: the circle goes up, the words go under it */
.tall { --stand: max(calc(var(--in) + var(--u) * 10), var(--foot)); }
.tall h1 { left: calc(var(--cx) - var(--u) * 122); width: calc(var(--u) * 262); top: calc(var(--cy) - var(--u) * 20); } .tall .tag { top: calc(var(--cy) + var(--u) * 70); font-size: calc(var(--u) * 10); }
.tall .facts { top: calc(var(--cy) + var(--R) + var(--u) * 26); } .tall .facts.l { right: auto; left: var(--in); text-align: left; } .tall .facts.f { left: calc(50% + var(--u) * 14); } .tall .facts b { margin-left: 0; } .tall .facts span { color: var(--soft); } .tall .facts p { margin-bottom: calc(var(--u) * 4); } .tall .facts span, .tall .facts b { display: block; }
.tall .pax { left: calc(var(--cx) - var(--u) * 96); top: calc(var(--cy) - var(--u) * 138); } .tall .cut.tl { left: calc(var(--cx) - var(--u) * 96); top: calc(var(--cy) - var(--u) * 121); } .tall .cut.br { left: calc(var(--cx) + var(--u) * 66); top: calc(var(--cy) + var(--u) * 106); }
.tall .plan { bottom: calc(var(--stand) + var(--u) * 62); } .tall .go { left: var(--in); bottom: var(--stand); } .tall .count { bottom: calc(var(--stand) + var(--u) * 4); } .low .plan { display: none; }
.tall .read { left: var(--in); right: var(--in); top: calc(var(--cy) + var(--R) + var(--u) * 34); display: grid; grid-template-columns: repeat(3, auto); justify-content: space-between; } .tall .read li { position: static; display: block; } .tall .read u { display: none; } .tall .read span, .tall .read b { display: block; }
.tall .step { width: auto; right: var(--in); top: auto; bottom: calc(var(--stand) + var(--u) * 2); min-height: calc(var(--u) * 92); } .tall .say { min-height: calc(var(--u) * 70); font-size: calc(var(--u) * 13.500); }
.tall .top { top: calc(var(--u) * 66); } .tall h2 { font-size: calc(var(--u) * 30); }
.tall .dim { bottom: calc(var(--stand) + var(--u) * 142); } .tall .count span { max-width: calc(var(--u) * 200); margin-left: auto; }
.tall #s4 { min-height: calc(var(--H) * 1.25); } .tall .cards { grid-template-columns: 1fr; gap: calc(var(--u) * 12); bottom: calc(var(--stand) + var(--u) * 24); } .tall article { min-height: 0; padding: calc(var(--u) * 13) calc(var(--u) * 20) calc(var(--u) * 15); background: rgba(5, 6, 11, .42); } .tall article p, .tall dd, .tall .all { font-size: calc(var(--u) * 13.500); } .tall h3, .tall dt { font-size: calc(var(--u) * 16); } .tall h3 { margin-top: calc(var(--u) * 9); }
.tall .boxes button > span i { display: none; } .tall .all { left: var(--in); right: var(--in); width: auto; top: auto; bottom: calc(var(--stand) + var(--u) * 212); } .tall .boxes { right: var(--in); gap: calc(var(--u) * 8); bottom: calc(var(--stand) + var(--u) * 64); } .tall .boxes button { width: auto; flex: 1; } .tall .boxes em { width: calc(var(--u) * 76); padding-left: calc(var(--u) * 8); } .tall .boxes button > span { height: calc(var(--u) * 118); padding-left: calc(var(--u) * 9); white-space: normal; } .tall .boxes b { font-size: calc(var(--u) * 50); left: calc(var(--u) * 8); }
.tall #s6 { min-height: calc(var(--H) * 1.2); } .tall .asks { display: block; bottom: calc(var(--stand) + var(--u) * 24); } .tall dl { width: auto; } .tall dl + dl { margin-top: -1px; } .tall dl div { min-height: 0; padding-bottom: calc(var(--u) * 15); background: rgba(5, 6, 11, .42); }
.tall address.f { left: calc(50% + var(--u) * 14); } .tall address { top: calc(var(--u) * 70); } .tall .see { top: calc(var(--cy) + var(--R) + var(--u) * 16); font-size: calc(var(--u) * 17); } .tall .legal { bottom: calc(var(--stand) + var(--u) * 60); }
.tall #seat form { left: var(--in); right: var(--in); width: auto; top: auto; bottom: calc(var(--stand) - var(--u) * 2); transform: none; } .tall #seat h2 { margin-top: calc(var(--u) * 8); } .tall .cabin { margin: calc(var(--u) * 10) auto calc(var(--u) * 8); height: calc(var(--u) * 170); } .tall .cabin > svg { top: calc(var(--u) * -15); } .tall .cabin button { top: calc(var(--u) * 85 + var(--y) * var(--u) * 58); } .tall .cabin span { top: calc(var(--u) * 85 + var(--y) * var(--u) * 90); } .tall #seat .go { left: 0; margin-top: calc(var(--u) * 12); } .tall #seat::before { content: ''; position: absolute; inset: 36% 0 0; background: linear-gradient(transparent, rgba(5, 6, 11, .86) 26%); } .tall #seat .when { margin-top: calc(var(--u) * 6); } .tall #seat input { margin-top: 0; } .tall #seat .hint { display: none; }
.tall #nav { background: rgba(5, 6, 11, .78); justify-content: start; } .tall #nav li button { padding: calc(var(--u) * 8) 0; }

/* ---- without WebGL, without motion */
.nogl #c, .nogl #sight, .nogl .hint1 { display: none; } .nogl { background: radial-gradient(circle at 50% 50%, #051538 0 33vh, #0a2462 33.2vh 33.500vh, #040b20 34vh, #05060b 90vh); } #nogl { display: none; } .nogl #nogl { display: block; position: fixed; left: 50%; top: calc(var(--u) * 50); transform: translateX(-50%); width: min(90vw, 40em); text-align: center; color: var(--soft); z-index: 3; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition-duration: .01s !important; transition-delay: 0s !important; } }
```

## 12. Sound

Off until asked for (it is in the menu), everything is synthesised: a fan, a little air, a swish that follows the line, a rumble during lift-off.

**`js/sound.js`**

```js
// The cabin: a fan, a little static, a swish when the line comes down. Made here out of hiss and sine waves; silent until you ask.
let ctx = null, out = null, hiss = null, L = null;
export const sound = { on: false, toggle() { this.on = !this.on; if (this.on) { wake(); ctx.resume(); } if (out) out.gain.setTargetAtTime(this.on ? .9 : 0, ctx.currentTime, .08); return this.on; } };
function wake() {
  if (ctx) return; ctx = new (window.AudioContext || window.webkitAudioContext)(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 5; out = ctx.createGain(); out.gain.value = 0; out.connect(lim); lim.connect(ctx.destination);
  const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; hiss = b;
  const loop = (type, f, q, g0) => { const s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = g0; s.connect(k); k.connect(g); g.connect(out); s.start(0, Math.random()); return { k, g }; };
  L = { fan: loop('lowpass', 170, .9, .11), air: loop('bandpass', 620, .8, .012), line: loop('bandpass', 900, 2.2, 0), engine: loop('lowpass', 90, 1.1, 0) };
  const hum = ctx.createOscillator(), hg = ctx.createGain(); hum.frequency.value = 98; hg.gain.value = .012; hum.connect(hg); hg.connect(out); hum.start();
}
const ok = (f) => (...a) => { if (sound.on && ctx) f(...a); };
function tone(f, dur, g, at = 0, to = 0, type = 'sine') { const t = ctx.currentTime + at, o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(v); v.connect(out); o.start(t); o.stop(t + dur + .02); }
function puff(f, q, dur, g, at = 0, to = 0) { const t = ctx.currentTime + at, s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = hiss; k.type = 'bandpass'; k.Q.value = q; k.frequency.setValueAtTime(f, t); if (to) k.frequency.exponentialRampToValueAtTime(to, t + dur); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + dur); s.connect(k); k.connect(v); v.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + .02); }
export const play = {
  tick: ok(() => { tone(1900, .025, .05, 0, 1500); }), click: ok(() => { tone(880, .05, .07, 0, 660); puff(3000, 3, .015, .10); }), key: ok(() => { puff(2400, 4, .02, .16); tone(520, .03, .03); }),
  flash: ok(() => { tone(1320, .5, .016); tone(1980, .4, .007, .02); }), step: ok((i) => { puff(1500, 3, .05, .09); tone([392, 330, 440, 294, 262][i] || 392, .16, .04, .03); }), star: ok(() => { puff(5200, 2, .7, .022, 0, 1500); }), yes: ok(() => { [523, 659, 784].forEach((f, i) => tone(f, .35, .045, i * .09)); }),
};
// line: how near the sweeping line is, 0..1, and how high it stands; engine: the two minutes that shake
export const cabin = (line, high, engine) => { if (!L || !sound.on) return; const t = ctx.currentTime; L.line.g.gain.setTargetAtTime(line * .10, t, .05); L.line.k.frequency.setTargetAtTime(420 + 1700 * high, t, .05); L.engine.g.gain.setTargetAtTime(engine * .55, t, .25); };
```

## 13. If a computer is slow

**`js/pace.js`**

```js
// Keep it fluid: when frames keep arriving late, draw fewer pixels; when they come easily again, give them back. If fewer pixels change nothing (a phone saving its battery), stop trying.
export function pace(apply) {
  let q = 1, a = [], skip = 80, was = 0, vain = 0, good = 0, ups = 0, off = false; const set = (v) => { q = v; skip = 24; apply(q); };
  return (ms) => {
    if (off || document.hidden || ms > 250) return; if (skip > 0) { skip--; return; } a.push(ms); if (a.length < 45) return; const m = a.sort((x, y) => x - y)[22]; a = [];
    if (was) { if (m > was * .92) { if (++vain > 1) { off = true; return set(1); } } else vain = 0; was = 0; }
    if (m > 21 && q > .5) { was = m; good = 0; set(q * .82); } else if (q < 1 && m < 13 && ups < 2 && ++good > 2) { good = 0; ups++; set(Math.min(1, q / .82)); }
  };
}
```

## 14. Access

Native scrolling, so wheel, trackpad, finger and keys work as everywhere; the arrow, page, space, Home and End keys go to `main`. Real headings, buttons and one form. Menu and seat choice can be left with Escape and give the focus back. English and French, remembered. With reduced motion he changes his pose without turning, there is no line, no tearing, no lantern flash and no drifting. Without WebGL the page is still there to read, with a sentence that says what is missing.

## 15. Check before you say it is done

- Stop the scroll in the middle of every turn: is the sky above the line completely in the new colour, down to the small squares at the top of the window and the date on the button?
- Go back up slowly: the same pictures in the opposite order, no jump.
- Is the wordmark easy to read over the white suit? Are the title and the cards easy to read over the planets?
- Close up, are the three stripes on his sleeves clean lines, and is the name straight?
- Type a name of eleven letters: it must fit on the label.
- Grab him, let go: he turns on, slows down, and looks at you again.
- Windows: 390 × 664, 390 × 844, 360 × 640, 844 × 390, 820 × 1180, 1024 × 768, 1440 × 900, 1920 × 1080, 2560 × 1300, English and French. No word may be cut, nothing may cover the button.
