// The designs the studio builds sites from: prompts of the library
// (prompts/*.md, catalogue in src/App.jsx) chosen for each trade. When a site
// is generated (api/_saas-ai.js), Claude takes one of its trade's designs and
// writes the business's whole site from it.
//
// An entry is { file, title, preview, tags }, title and preview copied from the
// catalogue. A trade lists whole one-page sites first, then the more
// experimental ones; generation rotates through the list so a user's sites of
// one trade do not all get the same design. To add a design: add it to DESIGNS
// (its file must be in prompts/), then name it under the trades it fits.

import { STUDIO_PROMPT_CATALOG } from "./studio-prompt-catalog.js";

const d = (file, title, preview, tags) => ({ file, title, preview, tags });

export const DESIGNS = {
  basilico: d("Basilico_Luxury_Restaurant.md", "Basilico Restaurant", "https://strvid.nyc3.cdn.digitaloceanspaces.com/motionitems/1781521132099-basilico_restaurant.webp", ["Restaurant", "Gold", "GSAP"]),
  capia: d("Capia_Burger_Torn_Paper_Menu.md", "Capiá — Burger Joint, Torn-Paper Menu", "https://res.cloudinary.com/ce2yatay/video/upload/capia/preview.mp4", ["Restaurant", "Exploded Menu Picker", "Torn Paper Edges"]),
  uvra: d("Uvra_Scroll_Harvest_Film.md", "Uvra — Scroll-Scrubbed Harvest Film", "https://www.profitizebuild.com/media/7f57314f-1772-4e8f-a25f-1dabac20f9b7/en/previa-card-d73bdc1d.mp4", ["Scroll Film", "Canvas Frame Sequence", "Chapter Nav"]),
  helio: d("Helio_Hot_Sauce_Glass_Bottle.md", "Helio & Co — Glass Hot Sauce Bottle", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/pinned-bottle-warp.mp4", ["Three.js Glass", "Refraction", "Liquid Wipe"]),
  poke: d("Poke_Pal_Build_Your_Bowl.md", "Poke Pal — Build Your Bowl", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/poke-pal-hero.mp4", ["Drag & Drop", "Glove Cursor", "Sauce Drawing"]),
  sunfizz: d("Sunfizz_Soda_Bottle_Story.md", "SUNFIZZ — Fruit Soda Bottle Story", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/sunfizz-soda-bottle-story.mp4", ["Three.js Bottles", "Drag Carousel", "Back-Label Story"]),
  pearl: d("Pearl_Tea_Boba_Pour.md", "Pearl Tea — Boba Cup Pour", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/pearl-tea-v2.mp4", ["Three.js Cup", "Liquid Wipe", "Topping Physics"]),
  sunbrew: d("Sunbrew_Bottle_Wheel.md", "Sunbrew — Kombucha Bottle Wheel", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/sunbrew-bottle-arc.mp4", ["Bottle Wheel", "Shared Element", "Drag Gallery"]),
  gelato: d("Gelato_Lab_Flavour_Carousel.md", "Gelato Lab — Marble Flavour Carousel", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/gelato-lab-recording.mp4", ["Auto Carousel", "Colour Crossfade", "Flat-Lay"]),
  lumen: d("Lumen_Wick_Forming_Candle.md", "Lumen & Wick — Forming Candle", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/lumen-wick-forming.mp4", ["Particle Video", "Rising Panel", "Lenis Scroll"]),
  moss: d("Moss_Botanical_Commerce.md", "Moss Sea Moss Store", "https://cdn.5sdesign.art/projects/moss.mp4", ["E-commerce", "Dark", "Wellness"]),
  pente: d("Pente_Fino_Barbershop_Spotlight.md", "Pente Fino — Barbershop Under One Spotlight", "https://res.cloudinary.com/ce2yatay/video/upload/pente-fino/preview.mp4", ["Barbershop", "Mirror Lights", "Pinned Hero Dissolve"]),
  crimson: d("Crimson_Rite_Tattoo_Scenes.md", "Crimson Rite — Tattoo Studio in Five Scenes", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/crimson-rite.mp4", ["Tattoo Studio", "Word Behind Statue", "Scroll Scenes"]),
  serene: d("Serene_Wellness_Landing.md", "Serene Wellness", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/uploaded/planetscrollArea.mp4", ["Wellness", "Parallax", "Glass"]),
  amee: d("Amee_Paris_Couture.md", "Amée Paris Couture", "https://cdn.5sdesign.art/projects/amee-paris.mp4", ["Fashion", "Editorial", "Marquee"]),
  vibrant: d("Vibrant_Wellness_Hero.md", "Vibrant Wellness Hero", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/brainhealthArea.mp4", ["Wellness", "Glass", "Video"]),
  equilibrium: d("Equilibrium_Hero.md", "Equilibrium Hero", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(93).webp", ["Wellness", "Glass", "Video"]),
  petalyx: d("Petalyx_Cherry_Blossom_SaaS.md", "Petalyx — Cherry Blossom SaaS", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/petalyx-nature-landing.mp4", ["GSAP", "Lenis", "Watercolor"]),
  tana: d("Tana_Camps_Elephant_Sections.md", "Tana Camps — Elephant Editorial", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/tana-elephant-sections.mp4", ["Editorial", "Didone", "Letter Reveal"]),
  ovra: d("Ovra_Every_Workout.md", "OVRA — Every Workout", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/ovra-full.mp4", ["Strip Reveal", "Stencil Type", "Marquee Card"]),
  lgpsm: d("LGPSM_Future_Forward_Fashion.md", "LGPSM Fashion Reveal", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/synthArea.mp4", ["Fashion", "Minimal", "Interactive"]),
  maison: d("Maison_Vell_Runway_Lookbook.md", "Maison Vell — Runway Depth Lookbook", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/vell-lookbook.mp4", ["Depth Line", "Sprite Crop", "Drag Scroll"]),
  angelo: d("Angelo_Elagage_Nancy_Landing.md", "Angelo Élagage Nancy", "https://res.cloudinary.com/du0hbrmvw/image/upload/v1787706054/Capture_d_e%CC%81cran_2026-08-26_a%CC%80_02.59.26_q9ouvp.png", ["Local Business", "Français", "SEO"]),
  coreos: d("Coreos_Construction_Hero.md", "CoreOS Construction", "https://cdn.sceneai.art/landing-pages/012e77ab-bb14-48ec-ac1e-a2d050b857e6.mov", ["Construction", "Bold", "Video"]),
  graven: d("Graven_Drafting_Works_Scroll.md", "Graven Drafting Works", "https://www.vividsites.app/media/graven.mp4", ["Scroll Scrub", "Blueprint", "Sticky"]),
  litho: d("Litho_Particle_Architecture.md", "LITHO — Particle Architecture Morph", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/litho-particle-scroll.mp4", ["60k Particles", "Shape Morph", "GSAP SplitText"]),
  rastro: d("Rastro_Night_Test_Drive.md", "Rastro — Night Test Drive", "https://res.cloudinary.com/ce2yatay/video/upload/rastro/preview.mp4", ["Scroll Film", "Tachometer Needle", "Road Drawing"]),
  avelon: d("Avelon_Drive_Scroll_Film.md", "Avelon Drive — Scroll Film Car Rental", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/avelon-drive-landing.mp4", ["Frame Sequence", "GSAP ScrollTrigger", "Fleet Carousel"]),
  ducati: d("Ducati_Superleggera_Scroll_Scrub.md", "Ducati Superleggera V4", "https://res.cloudinary.com/dk2kai0as/video/upload/vc_h264:baseline:3.1,w_960,q_auto,ac_none/v1787947016/0828_zq63qm.mp4", ["Scroll Scrub", "Cinematic", "Video"]),
  hunsy: d("Hunsy_Car_Rental_Hero.md", "Hunsy Car Rental", "https://cdn.sceneai.art/landing-pages/abaa1a2b-c06b-49d5-a2c9-986674b6cdb7.mp4", ["Automotive", "Video", "Glass"]),
  baseline: d("Baseline_Tennis_Club.md", "Baseline Tennis Club", "https://storage.getlayers.ai/templates/baseline-preview.mp4", ["Sport", "Club", "Editorial"]),
  deepfrost: d("Deepfrost_Arctic_Cabin_Walkthrough.md", "Deepfrost — Arctic Cabin Walkthrough", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/deepfrost-hero.mp4", ["Frame Scrub", "Camera Walk", "Masked Title"]),
  savarra: d("Savarra_Safari_Lodge_Slat_Renderer.md", "Savarra — Safari Lodge Slat Renderer", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/line-scan-retreat.mp4", ["WebGL Slats", "Scroll Dolly", "GSAP + Lenis"]),
  krung: d("Krung_Travel_Bangkok.md", "Krung Travel — Welcome to Bangkok", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/bangkok-travel-hero.mp4", ["Misty Wipe", "Cloud Layers", "Shared Element"]),
  stride: d("Stride_Protein_Bar_3D_Traveller.md", "Stride — Travelling 3D Protein Bar", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/protein-bars.mp4", ["Three.js", "3D Wrapper", "Scroll Journey"]),
  cloudb: d("CloudB_Sneaker_Hero.md", "CloudB Sneakers", "https://cdn.5sdesign.art/projects/cloudb.mp4", ["Sportswear", "GSAP", "Editorial"]),
  dental: d("Dental_Health_Clinic_Landing.md", "Dental Health Clinic", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(12).webp", ["Health", "Mosaic", "Editorial"]),
  pelmatech: d("Pelmatech_Health_Landing.md", "Pelmatech Health", "https://admin.lafys.com/api/media/file/Pelmatech1.mp4", ["Health", "Editorial", "Carousel"]),
  healcure: d("Healcure_Medical_Hero.md", "Healcure Medical", "https://cdn.sceneai.art/landing-pages/a2a9ca39-628c-4fc1-b0b3-aff67fedf4c6.mov", ["Health", "Trust", "Editorial"]),
  halo: d("Halo_Nutrition_Health_Hero.md", "Halo Nutrition Hero", "https://cdn.jiro.build/Halo/Video/Nutrition-Health%20Hero%2001%20Halo.mp4", ["Health", "Marquee", "Green"]),
  kyne: d("Kyne_Aero_Vision_Sunglasses.md", "KYNE AERO.VISION — Chrome Sunglasses", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/kyne-vision-hero.mp4", ["Chroma Key", "Scene Transitions", "Bubble Morph"]),
  mapple: d("Mapple_Headphone_Store.md", "Mapple Headphones", "https://cdn.5sdesign.art/projects/mapple.mp4", ["E-commerce", "Product", "Glass"]),
  verane: d("Verane_Invest_In_Skyline.md", "Verane — Invest in Skyline", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/skyline-window-estate.mp4", ["Window Pull-back", "Chroma Key", "Property Cards"]),
  lumora: d("Lumora_Studio_Landing.md", "Lumora Studio", "https://storage.getlayers.ai/templates/lumora-preview.mp4", ["Studio", "GSAP", "Editorial"]),
  orvante: d("Orvante_Branding_Agency.md", "Orvante — Monochrome Branding Agency", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/orvante-agency.mp4", ["Editorial", "Monochrome", "Scroll Fill"]),
  muse: d("Muse_Editorial_Gallery.md", "Muse Art Gallery", "https://cdn.5sdesign.art/projects/muse.mp4", ["Editorial", "Museum", "Archive"]),
  kromo: d("Kromo_Photography_Scroll_Scenes.md", "Kromo Photography — Seven Scroll Scenes", "https://res.cloudinary.com/ce2yatay/video/upload/kromo/preview.mp4", ["Lens Zoom Intro", "Sideways Gallery", "Slanted Wipes"]),
  valmax: d("Valmax_Hero.md", "Photographer Portfolio", "https://admin.lafys.com/api/media/file/valmax_NCXFcrZo.mp4", ["Photography", "Stars", "Video"]),
  ombry: d("Ombry_Print_Ring_Portfolio.md", "OMBRY — 3D Ring of Prints Portfolio", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/ombry-print-ring.mp4", ["WebGL2 Ring", "Paper Physics", "Ink-Soak Transition"]),
  kolibrie: d("Kolibrie_Studio_Golden_Hour.md", "Kolibrie — Golden Hour Studio", "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/kolibrie-landing.mp4", ["3D Card Stack", "Cursor Card", "Scroll Theme"]),
};

// Trade id (SAAS_TRADES in shared/saas-config.js) -> design ids, best first.
const BY_TRADE = {
  restaurant: ["basilico", "capia", "uvra", "helio", "poke"],
  fastfood: ["capia", "poke", "helio", "sunfizz"],
  cafe: ["pearl", "sunbrew", "uvra", "basilico"],
  bakery: ["gelato", "sunbrew", "capia", "lumen"],
  food: ["helio", "moss", "uvra", "sunbrew", "gelato"],
  caterer: ["basilico", "uvra", "helio", "poke"],
  hairdresser: ["pente", "crimson", "serene", "amee"],
  beauty: ["serene", "lumen", "moss", "vibrant", "equilibrium"],
  florist: ["petalyx", "moss", "tana", "lumen"],
  fashion: ["amee", "ovra", "lgpsm", "maison"],
  trades: ["angelo", "coreos", "graven", "litho"],
  garage: ["rastro", "avelon", "ducati", "hunsy"],
  driving: ["hunsy", "avelon", "baseline", "rastro"],
  hotel: ["deepfrost", "savarra", "krung", "tana"],
  fitness: ["baseline", "ovra", "stride", "cloudb"],
  health: ["dental", "pelmatech", "healcure", "halo"],
  optician: ["kyne", "dental", "mapple", "pelmatech"],
  realestate: ["verane", "savarra", "deepfrost", "lumora"],
  legal: ["orvante", "lumora", "pelmatech", "muse"],
  photo: ["kromo", "valmax", "ombry", "kolibrie"],
};

export const STUDIO_DESIGNS = Object.fromEntries(Object.entries(BY_TRADE).map(([trade, ids]) => [trade, ids.map((id) => DESIGNS[id])]));
export const designsForTrade = (trade) => STUDIO_DESIGNS[trade] || STUDIO_DESIGNS.restaurant;
const BY_FILE = new Map([...STUDIO_PROMPT_CATALOG, ...Object.values(DESIGNS)].map((x) => [x.file, x]));
export const designByFile = (file) => BY_FILE.get(String(file || "")) || null;

// About 24 designs with a video preview, mixed across trades, for the 3D ring
// of the creation screen: one per trade in turn, so neighbours differ.
const isVideo = (url) => /\.(mp4|mov|webm)(\?|$)/i.test(url) || /\/video\/upload\//.test(url);
export function ringDesigns(count = 24) {
  const lists = Object.values(BY_TRADE).map((ids) => ids.map((id) => DESIGNS[id]).filter((x) => isVideo(x.preview)));
  const out = [];
  const seen = new Set();
  for (let round = 0; out.length < count && lists.some((l) => l.length > round); round++) {
    for (const list of lists) {
      const x = list[round];
      if (x && !seen.has(x.file)) { seen.add(x.file); out.push(x); }
      if (out.length === count) break;
    }
  }
  return out;
}

// What a generated page may load. Scripts only from these CDNs (the CSP of
// api/site.js enforces it); fonts, images and video from any https host,
// since a business's own photos can be anywhere. Fetches (3D models,
// textures, frame sequences) only from the CDNs and the hosts the designs'
// media live on.
export const STUDIO_SCRIPT_HOSTS = ["https://cdnjs.cloudflare.com", "https://cdn.jsdelivr.net", "https://unpkg.com"];
export const STUDIO_STYLE_HOSTS = ["https://fonts.googleapis.com", "https://api.fontshare.com", ...STUDIO_SCRIPT_HOSTS];
export const STUDIO_MEDIA_HOSTS = [
  "https://images.higgs.ai", "https://*.cloudfront.net", "https://res.cloudinary.com", "https://*.r2.dev", "https://raw.githubusercontent.com",
  "https://cdn.5sdesign.art", "https://cdn.sceneai.art", "https://storage.getlayers.ai", "https://api.getlayers.ai", "https://*.digitaloceanspaces.com",
  "https://images.unsplash.com", "https://fonts.gstatic.com",
  // The stock photos of shared/studio-photos.js.
  "https://images.pexels.com",
];
