// Search landing pages, written into dist/<lang>/<slug>/index.html after the
// build (called from scripts/seo-pages.mjs). Each page answers one search in
// French or in English ("prompt site web 3D", "3d website prompts"…): its own
// text, the prompts that fit, how it works, a FAQ (also as FAQPage data), and
// links to its twin in the other language (hreflang) and to the other guides.
//
// Plain HTML, no app bundle: fast, readable by every crawler, and what a
// visitor sees is what a search engine reads. The prompt cards link to
// /prompt/<slug>, which opens the prompt in the gallery.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { holidaySale } from "../shared/prompt-pricing.js";

const SITE = "https://movento.dev";
// The card a shared link shows (public/share/movento-card.png).
const SHARE_CARD = "/share/movento-card.png";
const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// What each guide shows: a score per prompt (title, category, tags). 2 = a
// clear match (shown first), 1 = a looser one, 0 = left out. Order within a
// score stays newest first.
const text = (p) => `${p.title} ${p.category} ${(p.tags || []).join(" ")}`;
const scorer = (strong, loose) => (p) => (strong.test(text(p)) ? 2 : loose && loose.test(text(p)) ? 1 : 0);
const MATCH = {
  "3d": scorer(/\b3d\b|three\.?js|webgl|\bglb\b|orbit|configurator|globe|spatial|fly-through/i, /carousel|particle|spinning|rotat|wheel|vortex|morph|build film|teardown|scroll camera/i),
  ai: () => 1,
  lovable: () => 1,
  claude: () => 1,
  scroll: scorer(/scroll|parallax|pinned|scrub/i, /\bfilm\b|story|build/i),
  landing: scorer(/landing/i, /\bhero\b|saas/i),
  ecommerce: scorer(/e-?commerce|\bshop\b|\bstore\b/i, /product|bottle|carton|\bcan\b|brand/i),
  portfolio: scorer(/portfolio/i, /agency|\bstudio\b|creative|archive|photograph/i),
  restaurant: scorer(/restaurant|burger|pizza|ramen|coffee|caf[eé]|bakery|sourdough|\btea\b|matcha|sushi|gelato|chocolate|poke|bowl|\bbun\b|brew|boba/i, /soda|food|kitchen|wine|bar\b/i),
  realestate: scorer(/real estate|villa|\bhome\b|tower|estate|architect|interior|lodge/i, /home builder|construction|skyline|hotel|resort/i),
};
const pick = (prompts, key) => prompts.map((p, i) => [p, MATCH[key](p), i]).filter(([, s]) => s > 0).sort((x, y) => y[1] - x[1] || x[2] - y[2]).map(([p]) => p);

// The guides. fr and en are twins (hreflang); "pick" says which prompts show,
// "offset" keeps the generic guides from all showing the same first cards.
export const GUIDES = [
  {
    key: "3d", pick: "3d",
    fr: {
      slug: "prompt-site-web-3d", nav: "Site web 3D",
      title: "Prompts pour créer un site web 3D avec l'IA",
      meta: "Prompts IA pour créer un site web 3D : WebGL, Three.js, carrousels 3D, objets qui tournent au défilement. Copie, colle dans Lovable, Cursor ou Claude, ton site 3D est prêt.",
      h1: "Prompts pour créer un site web 3D",
      lead: "Un site web 3D sans écrire une ligne de Three.js : chaque prompt Movento décrit un site complet, avec ses objets 3D, ses caméras, ses animations au défilement et ses textes. Tu le colles dans Lovable, Cursor ou Claude, et l'IA construit le site.",
      body: [
        ["Pourquoi un prompt plutôt qu'un template 3D ?", "Un template 3D se modifie mal : changer un objet, une couleur ou un mouvement demande de fouiller dans le code WebGL. Un prompt décrit le site en langage clair, section par section. Tu changes le nom de la marque, le produit ou les couleurs dans le texte, et l'IA régénère le site 3D avec tes changements."],
        ["Ce que contiennent ces prompts 3D", "Les dimensions et la position de chaque objet, la caméra et ses mouvements, l'éclairage, les animations liées au défilement, les polices, les couleurs exactes, la version mobile et les liens vers les médias déjà hébergés (modèles 3D, vidéos, images). Rien à générer à côté : le prompt suffit."],
        ["Quels outils utiliser", "Les prompts sont écrits pour Lovable, Cursor, Claude, v0 et Bolt. Pour un site 3D complexe (Three.js, WebGL), Claude et Cursor donnent les résultats les plus fidèles ; Lovable est le plus rapide pour mettre en ligne."],
      ],
      faq: [
        ["Faut-il savoir coder pour créer un site web 3D ?", "Non. Tu copies le prompt, tu le colles dans Lovable, Cursor ou Claude, et l'outil écrit le code 3D pour toi. Tu peux ensuite demander tes modifications en français."],
        ["Les modèles 3D sont-ils fournis ?", "Oui. Quand un site utilise un objet 3D, une vidéo ou une image, le prompt donne le lien vers le fichier déjà hébergé."],
        ["Le site 3D marche-t-il sur mobile ?", "Chaque prompt décrit aussi la version téléphone : tailles, cadrage et animations adaptées."],
        ["Puis-je utiliser ces sites pour des clients ?", "Oui, les prompts servent pour tes projets personnels comme pour tes clients."],
      ],
    },
    en: {
      slug: "3d-website-prompts", nav: "3D websites",
      title: "3D Website Prompts: Build a 3D Website with AI",
      meta: "AI prompts to build 3D websites: WebGL, Three.js, 3D carousels, objects that turn as you scroll. Paste into Lovable, Cursor or Claude and get a full 3D site.",
      h1: "3D website prompts",
      lead: "Build a 3D website without writing a line of Three.js. Each Movento prompt describes a complete site: its 3D objects, camera moves, scroll animations and copy. Paste it into Lovable, Cursor or Claude and the AI builds the site.",
      body: [
        ["Why a prompt instead of a 3D template?", "3D templates are hard to change: swapping an object, a color or a motion means digging through WebGL code. A prompt describes the site in plain language, section by section. Change the brand, the product or the colors in the text and the AI rebuilds the 3D site with your changes."],
        ["What's inside these 3D prompts", "The size and position of every object, the camera and its moves, lighting, scroll-linked animation, fonts, exact colors, the mobile layout, and links to media that is already hosted (3D models, videos, images). Nothing else to generate: the prompt is enough."],
        ["Which tools to use", "The prompts are written for Lovable, Cursor, Claude, v0 and Bolt. For heavy 3D (Three.js, WebGL), Claude and Cursor are the most faithful; Lovable is the fastest way to go live."],
      ],
      faq: [
        ["Do I need to code to build a 3D website?", "No. Copy the prompt, paste it into Lovable, Cursor or Claude, and the tool writes the 3D code. Then ask for your changes in plain English."],
        ["Are the 3D models included?", "Yes. When a site uses a 3D object, a video or an image, the prompt links to the file, already hosted."],
        ["Does the 3D site work on mobile?", "Every prompt also describes the phone layout: sizes, framing and adapted animation."],
        ["Can I use these sites for clients?", "Yes, for your own projects and for client work."],
      ],
    },
  },
  {
    key: "ai", pick: "ai", offset: 0,
    fr: {
      slug: "prompt-ia-site-web", nav: "Prompt IA site web",
      title: "Prompts IA pour créer un site web (Lovable, Cursor, Claude)",
      meta: "La bibliothèque de prompts IA pour créer un site web premium sans coder : landing pages, e-commerce, portfolios, sites animés. Copie, colle, ton site est en ligne.",
      h1: "Prompts IA pour créer un site web",
      lead: "Un bon site fait avec l'IA commence par un bon prompt. Movento rassemble des prompts détaillés qui décrivent chacun un site complet et premium : mise en page, polices, couleurs, animations, version mobile. Tu le colles dans ton outil IA et tu obtiens un site que personne d'autre n'a.",
      body: [
        ["Pourquoi les prompts courts donnent des sites génériques", "« Fais-moi un site pour un restaurant » donne le même site que tout le monde. Un prompt Movento fait plusieurs pages : il fixe chaque section, chaque taille, chaque animation et chaque texte. C'est ce niveau de détail qui donne un site qui a l'air fait par une agence."],
        ["Comment les utiliser", "Ouvre le prompt, regarde l'aperçu (et sur les plus récents, le site fini), copie-le, colle-le dans Lovable, Cursor, Claude, v0 ou Bolt. Ensuite, demande tes changements : ton nom, tes textes, tes images, tes couleurs."],
        ["Pour qui", "Les freelances et agences qui livrent des sites à leurs clients, les fondateurs qui lancent un produit, et tous ceux qui veulent un site haut de gamme sans passer des semaines à le designer."],
      ],
      faq: [
        ["Quel outil IA choisir pour créer un site web ?", "Lovable pour aller vite et mettre en ligne, Cursor ou Claude pour les sites les plus animés. Les prompts marchent avec les trois, ainsi qu'avec v0 et Bolt."],
        ["Combien de prompts contient la bibliothèque ?", "Plus de COUNT, et de nouveaux arrivent chaque jour."],
        ["Puis-je modifier le site après ?", "Oui. Une fois le site généré, tu demandes tes modifications à l'IA en langage normal."],
        ["Y a-t-il un abonnement ?", holidaySale() ? "Tu as le choix : l'accès à vie se paie une seule fois, et le mensuel se résilie quand tu veux. Satisfait ou remboursé 14 jours." : "Tu peux prendre l'accès à vie, payé une fois, ou un pack de quelques prompts. Satisfait ou remboursé 14 jours."],
      ],
    },
    en: {
      slug: "ai-website-prompts", nav: "AI website prompts",
      title: "AI Website Prompts for Lovable, Cursor & Claude",
      meta: "The AI prompt library for building premium websites without code: landing pages, e-commerce, portfolios, animated sites. Copy, paste, go live.",
      h1: "AI website prompts",
      lead: "A great AI-built website starts with a great prompt. Movento collects detailed prompts that each describe a complete, premium site: layout, fonts, colors, animation, mobile. Paste one into your AI tool and get a site nobody else has.",
      body: [
        ["Why short prompts give generic sites", "\u201cMake me a restaurant website\u201d gives everyone the same site. A Movento prompt runs several pages: it pins down every section, size, animation and line of copy. That level of detail is what makes a site look agency-made."],
        ["How to use them", "Open the prompt, watch the preview (and on the newest ones, the live site), copy it, paste it into Lovable, Cursor, Claude, v0 or Bolt. Then ask for your changes: your name, copy, images and colors."],
        ["Who it's for", "Freelancers and agencies shipping client sites, founders launching a product, and anyone who wants a high-end site without weeks of design."],
      ],
      faq: [
        ["Which AI tool is best for building a website?", "Lovable to move fast and publish, Cursor or Claude for the most animated sites. The prompts work with all three, plus v0 and Bolt."],
        ["How many prompts are in the library?", "More than COUNT, with new ones every day."],
        ["Can I edit the site afterwards?", "Yes. Once the site is generated, ask the AI for changes in plain English."],
        ["Is it a subscription?", holidaySale() ? "It's up to you: lifetime access is paid once, and the monthly plan can be cancelled any time. 14-day money-back guarantee." : "You can take lifetime access, paid once, or a pack of a few prompts. 14-day money-back guarantee."],
      ],
    },
  },
  {
    key: "lovable", pick: "lovable", offset: 24,
    fr: {
      slug: "prompt-lovable", nav: "Prompts Lovable",
      title: "Prompts Lovable : des sites premium à coller dans Lovable",
      meta: "Des prompts Lovable prêts à coller pour générer des sites premium et animés : landing pages, boutiques, portfolios. Le site complet en une fois.",
      h1: "Prompts Lovable pour des sites premium",
      lead: "Lovable génère un site en quelques minutes, mais le résultat dépend entièrement du prompt. Ces prompts sont écrits pour donner à Lovable tout ce qu'il lui faut : chaque section, chaque animation, chaque texte, la version mobile et les médias déjà hébergés.",
      body: [
        ["Pourquoi tes sites Lovable se ressemblent", "Lovable remplit les vides avec ses choix par défaut : mêmes polices, mêmes dégradés, mêmes sections. Un prompt détaillé ne laisse pas de vide, et le site sort comme prévu."],
        ["Comment coller un prompt dans Lovable", "Crée un projet, colle le prompt entier dans le premier message et lance. Si le site est long, Lovable le construit en plusieurs passes : demande-lui de continuer section par section. Ensuite, change les textes et les images en conversation."],
        ["Après Lovable", "Tu peux publier depuis Lovable, connecter ton domaine, ou exporter le code vers GitHub pour le reprendre dans Cursor."],
      ],
      faq: [
        ["Les prompts marchent-ils avec la version gratuite de Lovable ?", "Oui, mais les prompts sont longs : un plan payant laisse plus de messages pour finir et ajuster le site."],
        ["Lovable gère-t-il les animations au défilement ?", "Oui. Les prompts décrivent précisément les animations, et Lovable les code en React."],
        ["Puis-je utiliser le même prompt dans Cursor ou Claude ?", "Oui, chaque prompt marche aussi avec Cursor, Claude, v0 et Bolt."],
        ["Les sites peuvent-ils servir à des clients ?", "Oui, pour tes projets perso comme pour tes clients."],
      ],
    },
    en: {
      slug: "lovable-prompts", nav: "Lovable prompts",
      title: "Lovable Prompts: Premium Websites to Paste into Lovable",
      meta: "Ready-to-paste Lovable prompts that generate premium, animated websites: landing pages, stores, portfolios. The whole site in one go.",
      h1: "Lovable prompts for premium websites",
      lead: "Lovable builds a site in minutes, but the result depends entirely on the prompt. These prompts give Lovable everything it needs: every section, animation and line of copy, the mobile layout and media that is already hosted.",
      body: [
        ["Why your Lovable sites all look alike", "Lovable fills the gaps with its defaults: the same fonts, gradients and sections. A detailed prompt leaves no gaps, so the site comes out as designed."],
        ["How to paste a prompt into Lovable", "Create a project, paste the whole prompt into the first message and run it. For long sites Lovable works in passes: ask it to continue section by section. Then change copy and images in chat."],
        ["After Lovable", "Publish from Lovable, connect your domain, or export the code to GitHub and keep going in Cursor."],
      ],
      faq: [
        ["Do the prompts work on Lovable's free plan?", "Yes, but the prompts are long: a paid plan leaves more messages to finish and tweak the site."],
        ["Can Lovable do scroll animations?", "Yes. The prompts describe the animation precisely and Lovable codes it in React."],
        ["Can I use the same prompt in Cursor or Claude?", "Yes, every prompt also works with Cursor, Claude, v0 and Bolt."],
        ["Can I use the sites for clients?", "Yes, for your own and client projects."],
      ],
    },
  },
  {
    key: "claude", pick: "claude", offset: 48,
    fr: {
      slug: "prompt-claude-site-web", nav: "Prompts Claude",
      title: "Prompts Claude pour créer un site web complet",
      meta: "Des prompts pour créer un site web complet avec Claude ou Cursor : un seul fichier HTML ou un projet React, animations, 3D et version mobile compris.",
      h1: "Prompts Claude pour créer un site web",
      lead: "Claude écrit un site entier à partir d'une description précise. Les prompts Movento lui donnent cette description : structure, styles, animations au défilement, 3D, textes et médias. Le résultat se publie tel quel.",
      body: [
        ["Pourquoi Claude pour les sites animés", "Claude suit très bien les consignes longues et détaillées : timings d'animation, tailles exactes, comportements au défilement. C'est l'outil le plus fidèle pour les sites les plus ambitieux."],
        ["Comment faire", "Colle le prompt dans Claude (ou dans Cursor avec Claude), demande le site en un fichier ou en projet, puis ouvre-le dans ton navigateur. Pour publier, glisse le dossier sur Vercel ou Netlify."],
        ["Personnaliser", "Demande à Claude de remplacer le nom, les textes et les images par les tiens. La structure et les animations restent celles du prompt."],
      ],
      faq: [
        ["Faut-il Claude Pro ?", "Le plan gratuit peut suffire pour les prompts courts ; pour les sites longs, un plan payant évite d'être coupé en plein milieu."],
        ["Claude ou Cursor ?", "Claude pour générer d'un coup, Cursor pour travailler dans un vrai projet et ajuster fichier par fichier."],
        ["Où héberger le site ?", "Vercel, Netlify ou ton hébergeur habituel : le site est en HTML/JS standard."],
        ["Les médias sont-ils inclus ?", "Oui, les vidéos, images et modèles 3D sont déjà hébergés et liés dans le prompt."],
      ],
    },
    en: {
      slug: "claude-website-prompts", nav: "Claude prompts",
      title: "Claude Website Prompts: Build a Full Website with Claude",
      meta: "Prompts to build a full website with Claude or Cursor: a single HTML file or a React project, with animation, 3D and mobile included.",
      h1: "Claude website prompts",
      lead: "Claude writes an entire site from a precise description. Movento prompts are that description: structure, styles, scroll animation, 3D, copy and media. The result is ready to publish.",
      body: [
        ["Why Claude for animated sites", "Claude follows long, detailed instructions very closely: animation timings, exact sizes, scroll behaviour. It is the most faithful tool for the most ambitious sites."],
        ["How it works", "Paste the prompt into Claude (or Cursor with Claude), ask for the site as one file or a project, then open it in your browser. To publish, drop the folder on Vercel or Netlify."],
        ["Make it yours", "Ask Claude to swap the name, copy and images for yours. The structure and animation stay as the prompt describes."],
      ],
      faq: [
        ["Do I need Claude Pro?", "The free plan can handle short prompts; for long sites a paid plan avoids being cut off halfway."],
        ["Claude or Cursor?", "Claude to generate in one go, Cursor to work in a real project and refine file by file."],
        ["Where do I host the site?", "Vercel, Netlify or any host: it's standard HTML/JS."],
        ["Is the media included?", "Yes, videos, images and 3D models are already hosted and linked in the prompt."],
      ],
    },
  },
  {
    key: "scroll", pick: "scroll",
    fr: {
      slug: "site-web-anime-au-scroll", nav: "Animations au scroll",
      title: "Prompts pour un site web animé au scroll (scroll storytelling)",
      meta: "Prompts IA pour créer un site animé au défilement : films pilotés par le scroll, objets qui se construisent, transitions cinématiques. À coller dans Lovable, Cursor ou Claude.",
      h1: "Prompts pour un site animé au scroll",
      lead: "Les sites qui racontent une histoire au défilement retiennent l'attention : un produit qui se construit, une caméra qui avance, une scène qui change à chaque section. Ces prompts décrivent chaque étape de l'animation pour que l'IA la reproduise exactement.",
      body: [
        ["Ce qu'on appelle un site animé au scroll", "Le défilement pilote l'animation : une vidéo avance image par image, un objet tourne, des éléments apparaissent au bon moment. Bien fait, le visiteur a l'impression de regarder un film qu'il contrôle."],
        ["Pourquoi c'est difficile à demander à une IA", "Il faut des timings précis, des positions, des courbes d'accélération, et une version mobile qui reste fluide. Les prompts Movento donnent tout ça, avec les vidéos déjà prêtes."],
        ["Les usages qui marchent", "Lancement de produit, marque alimentaire ou cosmétique, immobilier, voitures, portfolios : partout où l'on veut montrer avant d'expliquer."],
      ],
      faq: [
        ["Les animations ralentissent-elles le site ?", "Les prompts prévoient le chargement progressif des images et vidéos pour garder un défilement fluide."],
        ["Ça marche sur téléphone ?", "Oui, chaque prompt décrit la version mobile de l'animation."],
        ["Faut-il créer les vidéos ?", "Non, les films utilisés sont déjà hébergés et liés dans le prompt."],
        ["Quel outil pour ces sites ?", "Claude ou Cursor pour les animations les plus fines, Lovable pour aller vite."],
      ],
    },
    en: {
      slug: "scroll-animation-website-prompts", nav: "Scroll animation",
      title: "Scroll Animation Website Prompts (Scroll Storytelling)",
      meta: "AI prompts for scroll-animated websites: scroll-driven films, objects that build themselves, cinematic transitions. Paste into Lovable, Cursor or Claude.",
      h1: "Scroll animation website prompts",
      lead: "Sites that tell a story as you scroll hold attention: a product that builds itself, a camera that moves forward, a scene that changes with every section. These prompts describe every step of the animation so the AI reproduces it exactly.",
      body: [
        ["What a scroll-animated site is", "Scrolling drives the animation: a video advances frame by frame, an object turns, elements appear on cue. Done well, visitors feel like they're watching a film they control."],
        ["Why it's hard to ask an AI for", "It takes precise timings, positions, easing curves, and a mobile version that stays smooth. Movento prompts spell all of it out, with the videos ready."],
        ["Where it works", "Product launches, food and beauty brands, real estate, cars, portfolios: anywhere you want to show before you explain."],
      ],
      faq: [
        ["Do the animations slow the site down?", "The prompts load images and video progressively to keep scrolling smooth."],
        ["Does it work on phones?", "Yes, every prompt describes the mobile version of the animation."],
        ["Do I have to make the videos?", "No, the films are already hosted and linked in the prompt."],
        ["Which tool should I use?", "Claude or Cursor for the finest animation, Lovable to move fast."],
      ],
    },
  },
  {
    key: "landing", pick: "landing",
    fr: {
      slug: "prompt-landing-page", nav: "Landing pages",
      title: "Prompts landing page : des pages d'accueil qui convertissent",
      meta: "Prompts IA pour créer une landing page premium : hero animé, sections claires, appels à l'action. À coller dans Lovable, Cursor ou Claude.",
      h1: "Prompts pour créer une landing page",
      lead: "Une landing page doit faire forte impression en trois secondes, puis amener au bouton. Ces prompts décrivent des pages d'accueil complètes, du hero animé jusqu'au pied de page, prêtes à être adaptées à ton offre.",
      body: [
        ["Ce qui fait une bonne landing page", "Un hero qui montre le produit, une promesse claire, des preuves, et un seul appel à l'action répété. Les prompts Movento suivent cette structure, avec un vrai travail visuel."],
        ["Adapter à ton offre", "Remplace le nom, la promesse et les textes dans le prompt ou après génération : la mise en page et les animations restent."],
        ["Pour SaaS, apps et produits", "Tu trouveras des landing pages pour logiciels, apps, marques, services et lancements."],
      ],
      faq: [
        ["Une landing page avec l'IA, c'est fiable ?", "Avec un prompt détaillé, oui : la page sort structurée et cohérente, prête à publier."],
        ["Le formulaire marche-t-il ?", "Les prompts décrivent les formulaires ; tu les relies ensuite à ton outil (Formspree, Supabase, ton CRM)."],
        ["Et le SEO de la page ?", "Demande à l'IA d'ajouter titres, descriptions et balises : la structure en sections s'y prête bien."],
        ["Pour des clients ?", "Oui, usage perso et client autorisé."],
      ],
    },
    en: {
      slug: "landing-page-prompts", nav: "Landing pages",
      title: "Landing Page Prompts: AI Landing Pages that Convert",
      meta: "AI prompts for premium landing pages: animated hero, clear sections, calls to action. Paste into Lovable, Cursor or Claude.",
      h1: "Landing page prompts",
      lead: "A landing page has three seconds to impress, then it has to lead to the button. These prompts describe complete landing pages, from the animated hero to the footer, ready to adapt to your offer.",
      body: [
        ["What makes a good landing page", "A hero that shows the product, a clear promise, proof, and one call to action repeated. Movento prompts follow that structure, with real visual craft."],
        ["Adapt it to your offer", "Swap the name, promise and copy in the prompt or after generating: the layout and animation stay."],
        ["For SaaS, apps and products", "You'll find landing pages for software, apps, brands, services and launches."],
      ],
      faq: [
        ["Is an AI landing page reliable?", "With a detailed prompt, yes: the page comes out structured, consistent and ready to publish."],
        ["Does the form work?", "The prompts describe the forms; you then connect them to your tool (Formspree, Supabase, your CRM)."],
        ["What about SEO?", "Ask the AI to add titles, descriptions and tags: the section structure suits it well."],
        ["For clients?", "Yes, personal and client use allowed."],
      ],
    },
  },
  {
    key: "ecommerce", pick: "ecommerce",
    fr: {
      slug: "prompt-site-e-commerce", nav: "E-commerce",
      title: "Prompts pour créer un site e-commerce premium avec l'IA",
      meta: "Prompts IA pour créer une boutique en ligne premium : produits en 3D, animations, pages produit. À coller dans Lovable, Cursor, Claude ou Shopify.",
      h1: "Prompts pour un site e-commerce premium",
      lead: "Une marque se vend par l'image. Ces prompts créent des boutiques qui mettent le produit en scène : bouteilles qui tournent, emballages en 3D, produits qui se construisent au défilement, pages produit soignées.",
      body: [
        ["Mettre le produit au centre", "Les prompts e-commerce décrivent la scène autour du produit : lumière, mouvement, gros plans. Le visiteur voit le produit sous toutes ses coutures avant même de lire."],
        ["Boutique ou vitrine", "Utilise le site comme vitrine qui renvoie vers ta boutique, ou demande à l'IA d'ajouter panier et paiement (Stripe, Shopify)."],
        ["Pour quelles marques", "Boissons, cosmétiques, alimentation, mode, objets design : chaque prompt est pensé pour un type de produit."],
      ],
      faq: [
        ["Peut-on vendre directement sur le site ?", "Oui, demande à l'IA de brancher Stripe ou Shopify sur les boutons d'achat."],
        ["Ça marche avec Shopify ?", "Les prompts servent aussi de base pour un thème ou une page Shopify."],
        ["Faut-il des photos produit ?", "Les médias du prompt sont fournis ; remplace-les par les tiens quand tu veux."],
        ["Le site est-il rapide ?", "Les prompts prévoient des médias optimisés et un chargement progressif."],
      ],
    },
    en: {
      slug: "ecommerce-website-prompts", nav: "E-commerce",
      title: "E-commerce Website Prompts: Premium Stores Built with AI",
      meta: "AI prompts for premium online stores: 3D products, animation, product pages. Paste into Lovable, Cursor, Claude or use with Shopify.",
      h1: "E-commerce website prompts",
      lead: "Brands sell through images. These prompts build stores that stage the product: bottles that turn, 3D packaging, products that build themselves as you scroll, polished product pages.",
      body: [
        ["Put the product first", "E-commerce prompts describe the scene around the product: light, motion, close-ups. Visitors see it from every angle before they read a word."],
        ["Store or showcase", "Use the site as a showcase that links to your store, or ask the AI to add a cart and checkout (Stripe, Shopify)."],
        ["Which brands", "Drinks, beauty, food, fashion, design objects: each prompt is built for a kind of product."],
      ],
      faq: [
        ["Can I sell directly on the site?", "Yes, ask the AI to connect Stripe or Shopify to the buy buttons."],
        ["Does it work with Shopify?", "The prompts also work as a base for a Shopify theme or page."],
        ["Do I need product photos?", "The prompt's media is included; replace it with yours whenever you like."],
        ["Is the site fast?", "The prompts plan optimized media and progressive loading."],
      ],
    },
  },
  {
    key: "portfolio", pick: "portfolio",
    fr: {
      slug: "prompt-portfolio", nav: "Portfolios",
      title: "Prompts portfolio : un portfolio créatif fait avec l'IA",
      meta: "Prompts IA pour créer un portfolio créatif et animé : designers, studios, photographes, agences. À coller dans Lovable, Cursor ou Claude.",
      h1: "Prompts pour créer un portfolio",
      lead: "Un portfolio doit être aussi soigné que le travail qu'il montre. Ces prompts créent des portfolios et sites de studio qui sortent du lot : galeries en 3D, transitions, typographie forte.",
      body: [
        ["Se démarquer", "Les recruteurs et clients voient des centaines de portfolios identiques. Une mise en scène originale de ton travail fait la différence dès la première seconde."],
        ["Ton contenu, leur mise en scène", "Remplace les projets d'exemple par les tiens : images, textes, liens. Les animations s'adaptent."],
        ["Pour qui", "Designers, développeurs, photographes, vidéastes, studios et agences créatives."],
      ],
      faq: [
        ["Puis-je mettre mes propres projets ?", "Oui, demande à l'IA de remplacer les projets d'exemple par les tiens."],
        ["Un portfolio animé est-il lisible sur mobile ?", "Oui, la version mobile est décrite dans chaque prompt."],
        ["Où l'héberger ?", "Vercel, Netlify ou directement depuis Lovable."],
        ["Et pour une agence ?", "Plusieurs prompts sont pensés pour des studios et agences."],
      ],
    },
    en: {
      slug: "portfolio-website-prompts", nav: "Portfolios",
      title: "Portfolio Website Prompts: Creative Portfolios Built with AI",
      meta: "AI prompts for creative, animated portfolio websites: designers, studios, photographers, agencies. Paste into Lovable, Cursor or Claude.",
      h1: "Portfolio website prompts",
      lead: "A portfolio should be as polished as the work it shows. These prompts build portfolios and studio sites that stand out: 3D galleries, transitions, bold typography.",
      body: [
        ["Stand out", "Recruiters and clients see hundreds of identical portfolios. An original way to stage your work makes the difference in the first second."],
        ["Your work, their staging", "Swap the sample projects for yours: images, copy, links. The animation adapts."],
        ["Who it's for", "Designers, developers, photographers, filmmakers, studios and creative agencies."],
      ],
      faq: [
        ["Can I add my own projects?", "Yes, ask the AI to replace the sample projects with yours."],
        ["Is an animated portfolio readable on mobile?", "Yes, every prompt describes the mobile layout."],
        ["Where do I host it?", "Vercel, Netlify or straight from Lovable."],
        ["What about agencies?", "Several prompts are built for studios and agencies."],
      ],
    },
  },
  {
    key: "restaurant", pick: "restaurant",
    fr: {
      slug: "prompt-site-restaurant", nav: "Restaurants & food",
      title: "Prompts pour créer un site de restaurant, café ou marque food",
      meta: "Prompts IA pour créer un site de restaurant, café, boulangerie ou marque alimentaire : menus animés, plats qui se construisent au défilement.",
      h1: "Prompts pour un site de restaurant ou de marque food",
      lead: "La cuisine se vend par les yeux. Ces prompts créent des sites de restaurants, cafés, boulangeries et marques alimentaires où le plat se construit sous les yeux du visiteur : burger qui s'empile, café qui coule, pain qui lève.",
      body: [
        ["Donner faim en un défilement", "Les meilleurs sites food montrent le produit en mouvement. Les prompts décrivent chaque étape de la scène, avec les vidéos déjà prêtes."],
        ["Menu, réservation, commande", "Ajoute ton menu, un bouton de réservation ou de commande ; l'IA les intègre à la mise en page."],
        ["Pour quels établissements", "Restaurants, burgers, ramen, pizzerias, cafés, boulangeries, glaciers, chocolatiers, boissons."],
      ],
      faq: [
        ["Puis-je mettre mon vrai menu ?", "Oui, colle ton menu et demande à l'IA de l'intégrer."],
        ["La réservation en ligne est-elle possible ?", "Oui, en reliant le bouton à ton outil de réservation."],
        ["Faut-il filmer mes plats ?", "Non, les médias sont fournis ; tu peux les remplacer plus tard par les tiens."],
        ["Le site est-il adapté au mobile ?", "Oui, la plupart des clients le verront sur téléphone et c'est prévu."],
      ],
    },
    en: {
      slug: "restaurant-website-prompts", nav: "Restaurants & food",
      title: "Restaurant Website Prompts: Food & Café Sites Built with AI",
      meta: "AI prompts for restaurant, café, bakery and food brand websites: animated menus, dishes that build themselves as you scroll.",
      h1: "Restaurant & food website prompts",
      lead: "Food sells through the eyes. These prompts build sites for restaurants, cafés, bakeries and food brands where the dish builds itself in front of the visitor: a stacking burger, pouring coffee, rising bread.",
      body: [
        ["Make them hungry in one scroll", "The best food sites show the product in motion. The prompts describe every step of the scene, with the videos ready."],
        ["Menu, booking, ordering", "Add your menu and a booking or order button; the AI fits them into the layout."],
        ["Which places", "Restaurants, burgers, ramen, pizzerias, cafés, bakeries, ice cream, chocolate, drinks."],
      ],
      faq: [
        ["Can I add my real menu?", "Yes, paste your menu and ask the AI to add it."],
        ["Is online booking possible?", "Yes, by linking the button to your booking tool."],
        ["Do I need to film my dishes?", "No, the media is included; replace it with yours later."],
        ["Is it mobile-friendly?", "Yes, most guests will see it on a phone and it's built for that."],
      ],
    },
  },
  {
    key: "realestate", pick: "realestate",
    fr: {
      slug: "prompt-site-immobilier", nav: "Immobilier & architecture",
      title: "Prompts pour créer un site immobilier ou d'architecte",
      meta: "Prompts IA pour créer un site immobilier, de promoteur ou d'architecte : visites au défilement, villas, tours, maisons qui se construisent.",
      h1: "Prompts pour un site immobilier ou d'architecte",
      lead: "Un bien se vend quand on s'y projette. Ces prompts créent des sites de promoteurs, d'agences, d'architectes et de locations de luxe où l'on entre dans le lieu au fil du défilement.",
      body: [
        ["La visite comme expérience", "La caméra descend sur la villa, traverse le salon, sort sur la terrasse. Le visiteur vit la visite au lieu de faire défiler des photos."],
        ["Programmes, biens, réservations", "Ajoute tes biens, plans et formulaires de contact ; la structure s'y prête."],
        ["Pour qui", "Promoteurs, agences, architectes, constructeurs, locations de vacances haut de gamme."],
      ],
      faq: [
        ["Puis-je mettre mes propres biens ?", "Oui, remplace les images et textes par les tiens."],
        ["Les visites marchent-elles sur mobile ?", "Oui, la version mobile est prévue dans chaque prompt."],
        ["Faut-il des vidéos de drone ?", "Non, les films d'exemple sont fournis."],
        ["Pour une agence immobilière ?", "Oui, les prompts conviennent aux agences comme aux promoteurs."],
      ],
    },
    en: {
      slug: "real-estate-website-prompts", nav: "Real estate & architecture",
      title: "Real Estate Website Prompts: Property & Architecture Sites",
      meta: "AI prompts for real estate, developer and architecture websites: scroll-driven tours, villas, towers, homes that build themselves.",
      h1: "Real estate & architecture website prompts",
      lead: "Property sells when people can picture themselves in it. These prompts build sites for developers, agencies, architects and luxury rentals where you walk into the place as you scroll.",
      body: [
        ["The tour as an experience", "The camera descends onto the villa, crosses the living room, steps out onto the terrace. Visitors live the tour instead of flicking through photos."],
        ["Listings, plans, bookings", "Add your properties, floor plans and contact forms; the structure is built for it."],
        ["Who it's for", "Developers, agencies, architects, builders and high-end holiday rentals."],
      ],
      faq: [
        ["Can I add my own listings?", "Yes, replace the images and copy with yours."],
        ["Do the tours work on mobile?", "Yes, every prompt includes the mobile layout."],
        ["Do I need drone footage?", "No, sample films are included."],
        ["For a real estate agency?", "Yes, the prompts fit agencies as well as developers."],
      ],
    },
  },
];

const HUB = {
  fr: { slug: "", title: "Guides : créer un site web avec l'IA — Movento", meta: "Tous les guides Movento pour créer un site web avec l'IA : sites 3D, animations au scroll, landing pages, e-commerce, portfolios, restaurants, immobilier.", h1: "Créer un site web avec l'IA", lead: "Choisis ce que tu veux construire : chaque guide montre les prompts qui s'y prêtent et explique comment les utiliser." },
  en: { slug: "", title: "Guides: Build a Website with AI — Movento", meta: "Every Movento guide to building a website with AI: 3D sites, scroll animation, landing pages, e-commerce, portfolios, restaurants, real estate.", h1: "Build a website with AI", lead: "Pick what you want to build: each guide shows the prompts that fit and how to use them." },
};

const UI = {
  fr: { prompts: "Les prompts", pricing: "Tarifs", guides: "Guides", browse: "Voir tous les prompts", get: "Voir les tarifs", how: "Comment ça marche", steps: [["Choisis un prompt", "Regarde l'aperçu, et sur les plus récents, ouvre le site fini."], ["Copie-le dans ton outil", "Lovable, Cursor, Claude, v0 ou Bolt : l'IA construit le site complet."], ["Personnalise et publie", "Change le nom, les textes et les images, puis mets en ligne."]], examples: "Exemples de prompts", faq: "Questions fréquentes", more: "Autres guides", cta: "Accède à tous les prompts", ctaText: "Plus de COUNT prompts de sites premium, et de nouveaux chaque jour. Accès à vie payé une fois, ou pack de quelques prompts. Satisfait ou remboursé 14 jours.", other: "English", home: "Accueil", alt: (t) => `Aperçu du site créé avec le prompt ${t}`, open: "Voir le prompt" },
  en: { prompts: "Prompts", pricing: "Pricing", guides: "Guides", browse: "Browse all prompts", get: "See pricing", how: "How it works", steps: [["Pick a prompt", "Watch the preview, and on the newest ones, open the live site."], ["Paste it into your tool", "Lovable, Cursor, Claude, v0 or Bolt: the AI builds the full site."], ["Make it yours and publish", "Change the name, copy and images, then go live."]], examples: "Example prompts", faq: "FAQ", more: "More guides", cta: "Get every prompt", ctaText: "More than COUNT premium website prompts, with new ones every day. Lifetime access paid once, or a pack of a few prompts. 14-day money-back guarantee.", other: "Français", home: "Home", alt: (t) => `Preview of the website built with the ${t} prompt`, open: "View prompt" },
};

const pathOf = (lang, slug) => `/${lang}/${slug ? `${slug}/` : ""}`.replace(/\/$/, slug ? "" : "/");

const STYLE = `@font-face{font-family:Geist;src:url(/fonts/geist/latin.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{--bg:#000;--card:#0c0c0e;--line:rgba(255,255,255,.12);--text:#fafafa;--muted:rgba(250,250,250,.68);--dim:rgba(250,250,250,.6)}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--text);font-family:Geist,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased;line-height:1.6}
a{color:inherit}.wrap{max-width:1160px;margin:0 auto;padding:0 20px}
header.top{position:sticky;top:0;z-index:5;background:rgba(0,0,0,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
header.top .wrap{display:flex;align-items:center;gap:18px;height:62px}.logo{height:22px;width:auto;fill:currentColor;display:block}
header.top nav{margin-left:auto;display:flex;align-items:center;gap:18px;font-size:14px}header.top nav a{text-decoration:none;color:var(--muted);display:inline-flex;align-items:center;min-height:44px}header.top>.wrap>a{display:inline-flex;align-items:center;min-height:44px}header.top nav a:hover{color:var(--text)}header.top nav a.btn{color:#000}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:50px;padding:0 24px;border-radius:14px;background:var(--text);color:#000;font-weight:600;font-size:16px;text-decoration:none}
.btn.ghost{background:transparent;color:var(--text);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}.btn.sm{height:40px;min-height:40px!important;padding:0 16px;font-size:14px;border-radius:12px}
.crumbs{font-size:13px;color:var(--dim);margin:28px 0 0}.crumbs a{text-decoration:none}.crumbs a:hover{color:var(--text)}
.hero{padding:26px 0 8px}
h1{font-size:clamp(34px,5.6vw,64px);line-height:1.02;letter-spacing:-.055em;margin:14px 0 18px;font-weight:380;max-width:18ch;text-wrap:balance}
.lead{font-size:clamp(16px,2vw,19px);color:var(--muted);max-width:62ch;margin:0}.ctas{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}
h2{font-size:clamp(27px,3.4vw,40px);font-weight:380;letter-spacing:-.045em;line-height:1.05;margin:0 0 20px;text-wrap:balance}
section{padding:64px 0 0}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.card{display:block;text-decoration:none}
.card img{display:block;width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;background:#111;border-radius:14px;transition:opacity .2s}.card:hover img{opacity:.86}
.card div{padding:11px 2px 6px}.card b{display:block;font-size:15.5px;font-weight:500;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.card span{font-size:14px;color:var(--dim)}
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;counter-reset:s}.step{padding:18px 0;border-top:1px solid var(--line)}
.step b{display:block;font-size:17px;font-weight:500;letter-spacing:-.02em;margin-bottom:6px}.step b:before{counter-increment:s;content:counter(s);color:var(--dim);font-weight:400;margin-right:12px}
.step p{margin:0;color:var(--muted);font-size:15.5px}.prose{max-width:760px}.prose h3{font-size:21px;font-weight:500;letter-spacing:-.025em;margin:28px 0 8px}.prose p{color:var(--muted);margin:0}
details{border-bottom:1px solid var(--line);padding:16px 0}summary{cursor:pointer;font-weight:500;font-size:17px;letter-spacing:-.015em;list-style:none;display:flex;justify-content:space-between;gap:16px}summary::-webkit-details-marker{display:none}summary:after{content:"+";color:var(--dim)}details[open] summary:after{content:"–"}details p{color:var(--muted);margin:10px 0 0}
.cta{margin-top:72px;padding:44px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}.cta p{color:var(--muted);max-width:60ch}
.links{display:flex;flex-wrap:wrap;gap:8px}.links{gap:4px 24px}.links a{font-size:16px;color:var(--text);display:inline-flex;align-items:center;min-height:44px;text-decoration:underline;text-decoration-color:rgba(255,255,255,.3);text-underline-offset:4px}.links a:hover{color:var(--text)}
footer.bottom{margin-top:72px;border-top:1px solid var(--line);padding:18px 0 30px;font-size:14px;color:var(--dim)}footer.bottom .wrap{display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between}footer a{text-decoration:none;display:inline-flex;align-items:center;min-height:44px;padding:0 4px;color:var(--muted)}footer.bottom .wrap{align-items:center}
@media (max-width:640px){header.top nav a.hide{display:none}section{padding-top:52px}.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px}.card img{aspect-ratio:4/3}}`;

export function writeGuides({ dist, prompts, logoPath, count }) {
  const cardOf = (lang, p) => `<a class="card" href="/prompt/${p.slug}"><img src="/seo-img/${p.slug}.webp" alt="${esc(UI[lang].alt(p.title))}" loading="lazy" decoding="async" width="720" height="450"><div><b>${esc(p.title)}</b><span>${esc(p.category)}</span></div></a>`;
  const pages = [];
  const twin = (key, lang) => (key === "hub" ? pathOf(lang, "") : pathOf(lang, GUIDES.find((g) => g.key === key)[lang].slug));
  const head = ({ lang, path, title, meta, image, key, jsonLd }) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(meta)}"><link rel="canonical" href="${SITE}${path}">
<link rel="alternate" hreflang="fr" href="${SITE}${twin(key, "fr")}"><link rel="alternate" hreflang="en" href="${SITE}${twin(key, "en")}"><link rel="alternate" hreflang="x-default" href="${SITE}${twin(key, "en")}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Movento"><meta property="og:locale" content="${lang === "fr" ? "fr_FR" : "en_US"}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(meta)}"><meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(meta)}"><meta name="twitter:image" content="${SITE}${image}">
<link rel="icon" href="/favicon.ico?v=4" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=4"><meta name="theme-color" content="#050506">
<link rel="preload" as="font" type="font/woff2" href="/fonts/geist/latin.woff2" crossorigin><style>${STYLE}</style>
${jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("")}</head>`;
  const top = (lang, key) => `<header class="top"><div class="wrap"><a href="/" aria-label="Movento"><svg class="logo" viewBox="55 185 1895 297" fill-rule="evenodd" aria-hidden="true"><path d="${logoPath}"/></svg></a><nav><a class="hide" href="${pathOf(lang, "")}">${UI[lang].guides}</a><a class="hide" href="/prompts">${UI[lang].prompts}</a><a href="${twin(key, lang === "fr" ? "en" : "fr")}" hreflang="${lang === "fr" ? "en" : "fr"}">${UI[lang].other}</a><a class="btn sm" href="/pricing">${UI[lang].pricing}</a></nav></div></header>`;
  const bottom = (lang) => `<footer class="bottom"><div class="wrap"><span>© ${new Date().getFullYear()} Movento · movento.dev</span><span><a href="/prompts">${UI[lang].prompts}</a> · <a href="/pricing">${UI[lang].pricing}</a> · <a href="/mentions-legales">${lang === "fr" ? "Mentions légales" : "Legal notice"}</a></span></div></footer>`;
  const fill = (s) => String(s).replace(/COUNT/g, String(count));
  // French signs never alone at the start of a line (as in src/App.jsx).
  const glue = (html) => html.replace(/ ([?!:;»%€])(?=[^{}]*<)/g, "\u00a0$1").replace(/« /g, "«\u00a0");
  const write = (path, page) => { const html = path.startsWith("/fr") ? page.replace(/<body>[\s\S]*$/, glue) : page; return put(path, html); };
  const put = (path, html) => { const dir = join(dist, path.replace(/^\//, "")); mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, "index.html"), html); pages.push(path); };

  for (const lang of ["fr", "en"]) {
    for (const g of GUIDES) {
      const c = g[lang];
      const path = pathOf(lang, c.slug);
      const pool = pick(prompts, g.pick);
      const chosen = (g.offset ? [...pool.slice(g.offset), ...pool.slice(0, g.offset)] : pool).slice(0, 24);
      const image = SHARE_CARD;
      const faq = c.faq.map(([q, a]) => [q, fill(a)]);
      const jsonLd = [
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Movento", item: `${SITE}/` }, { "@type": "ListItem", position: 2, name: UI[lang].guides, item: `${SITE}${pathOf(lang, "")}` }, { "@type": "ListItem", position: 3, name: c.h1, item: `${SITE}${path}` }] },
        { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
        { "@context": "https://schema.org", "@type": "ItemList", name: c.h1, numberOfItems: chosen.length, itemListElement: chosen.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/prompt/${p.slug}`, name: p.title, image: `${SITE}/seo-img/${p.slug}.webp` })) },
      ];
      const others = GUIDES.filter((o) => o !== g).map((o) => `<a href="${pathOf(lang, o[lang].slug)}">${esc(o[lang].nav)}</a>`).join("");
      const html = `${head({ lang, path, title: `${c.title} | Movento`, meta: fill(c.meta), image, key: g.key, jsonLd })}<body>${top(lang, g.key)}
<main><div class="hero"><div class="wrap"><p class="crumbs"><a href="/">${UI[lang].home}</a> / <a href="${pathOf(lang, "")}">${UI[lang].guides}</a> / ${esc(c.nav)}</p>
<h1>${esc(c.h1)}</h1><p class="lead">${esc(fill(c.lead))}</p><div class="ctas"><a class="btn" href="/prompts">${UI[lang].browse}</a><a class="btn ghost" href="/pricing">${UI[lang].get}</a></div></div></div>
<div class="wrap"><section><h2>${UI[lang].examples}</h2><div class="grid">${chosen.map((p) => cardOf(lang, p)).join("")}</div></section>
<section><h2>${UI[lang].how}</h2><div class="steps">${UI[lang].steps.map(([t, d]) => `<div class="step"><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join("")}</div></section>
<section class="prose">${c.body.map(([h, p]) => `<h3>${esc(h)}</h3><p>${esc(fill(p))}</p>`).join("")}</section>
<section><h2>${UI[lang].faq}</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
<div class="cta"><h2>${UI[lang].cta}</h2><p>${esc(fill(UI[lang].ctaText))}</p><div class="ctas"><a class="btn" href="/pricing">${UI[lang].get}</a><a class="btn ghost" href="/prompts">${UI[lang].browse}</a></div></div>
<section><h2>${UI[lang].more}</h2><div class="links">${others}</div></section></div></main>${bottom(lang)}</body></html>`;
      write(path, html);
    }
    const h = HUB[lang];
    const hubPath = pathOf(lang, "");
    const used = new Set();
    const cards = GUIDES.map((g) => { const c = g[lang]; const list = pick(prompts, g.pick); const first = [...list.slice(g.offset || 0), ...list].find((p) => !used.has(p.slug)); if (first) used.add(first.slug); return `<a class="card" href="${pathOf(lang, c.slug)}">${first ? `<img src="/seo-img/${first.slug}.webp" alt="${esc(c.h1)}" loading="lazy" decoding="async" width="720" height="450">` : ""}<div><b>${esc(c.nav)}</b><span>${esc(c.h1)}</span></div></a>`; }).join("");
    write(hubPath, `${head({ lang, path: hubPath, title: h.title, meta: h.meta, image: SHARE_CARD, key: "hub", jsonLd: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Movento", item: `${SITE}/` }, { "@type": "ListItem", position: 2, name: UI[lang].guides, item: `${SITE}${hubPath}` }] }] })}<body>${top(lang, "hub")}
<main><div class="hero"><div class="wrap"><p class="crumbs"><a href="/">${UI[lang].home}</a> / ${UI[lang].guides}</p><h1>${esc(h.h1)}</h1><p class="lead">${esc(h.lead)}</p></div></div>
<div class="wrap"><section><div class="grid">${cards}</div></section><div class="cta"><h2>${UI[lang].cta}</h2><p>${esc(fill(UI[lang].ctaText))}</p><div class="ctas"><a class="btn" href="/pricing">${UI[lang].get}</a><a class="btn ghost" href="/prompts">${UI[lang].browse}</a></div></div></div></main>${bottom(lang)}</body></html>`);
  }
  return pages;
}
