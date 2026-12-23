// The search of the galleries. The prompts are titled and tagged in English
// while many visitors type French, accents or not, singular or plural: "café",
// "montres", "agence immobilière" must find what "coffee", "watch" and "real
// estate" do. Every word typed has to match.
const FR = {
  cafe: "coffee espresso latte brew", the: "tea", mode: "fashion couture runway lookbook apparel clothing", vetement: "fashion clothing apparel raincoat", robe: "dress fashion couture",
  sac: "bag", chaussure: "shoe sneaker footwear", basket: "sneaker shoe", bijou: "jewelry jewellery jewel diamond", bijouterie: "jewelry jewellery", montre: "watch horlogerie timepiece", parfum: "perfume fragrance", luxe: "luxury couture",
  beaute: "beauty skincare cosmetic", cosmetique: "cosmetic skincare beauty", peau: "skincare skin", coiffeur: "hair salon", lunettes: "glasses eyewear",
  restaurant: "restaurant bistro food menu ristorante trattoria", cuisine: "food kitchen cooking recipe", nourriture: "food", pizza: "pizza", pates: "pasta", glace: "gelato icecream ice", gateau: "cake cookie dessert fudge brownie", patisserie: "pastry bakery dessert cake", boulangerie: "bakery bread", chocolat: "chocolate fudge cocoa", bonbon: "candy sweet", fruit: "fruit berry coconut", boisson: "drink soda can energy juice beverage smoothie", canette: "can soda energy drink", biere: "beer brewery", vin: "wine", eau: "water", jus: "juice smoothie",
  voiture: "car automotive motorsport auto supercar", auto: "car automotive", moto: "motorcycle bike", velo: "bike bicycle cycling", avion: "airplane aviation flight jet", bateau: "boat yacht sailing", transport: "logistics freight shipping", livraison: "delivery shipping freight",
  voyage: "travel trip journey tourism safari", hotel: "hotel resort lodge hospitality", vacances: "travel resort", montagne: "mountain peak", mer: "ocean sea coast", plage: "beach coast",
  immobilier: "real estate property realty architecture villa", immobiliere: "real estate property realty", architecte: "architecture architect", architecture: "architecture", maison: "home house interior villa furniture", meuble: "furniture chair sofa", decoration: "interior decor furniture", lampe: "lamp lighting pendant", bougie: "candle wick", jardin: "garden plant botanical", fleur: "flower floral bloom petal", plante: "plant botanical", arbre: "tree forest", nature: "nature forest organic",
  sante: "health medical clinic wellness", medecin: "medical clinic doctor health", dentiste: "dental dentist", bienetre: "wellness spa calm", sport: "sport sports gym fitness tennis motorsport", salle: "gym", musculation: "gym fitness", football: "football soccer", tennis: "tennis", yoga: "yoga wellness",
  musique: "music audio album sound", casque: "headphones audio", film: "film cinema movie", cinema: "cinema film movie", photo: "photo photography photographer", photographe: "photographer photography", jeu: "game gaming arcade", art: "art gallery museum", musee: "museum gallery", livre: "book editorial", journal: "newspaper editorial magazine", ecole: "school education course", enfant: "kids children toy", jouet: "toy kids", animal: "pet animal dog cat", chien: "dog pet", chat: "cat pet",
  agence: "agency studio", entreprise: "business corporate company", argent: "finance money bank", banque: "bank banking finance fintech", assurance: "insurance", avocat: "law legal attorney", securite: "security defence", logiciel: "saas software app", application: "app mobile", appli: "app mobile", telephone: "phone mobile app", ia: "ai agent", robot: "robot", espace: "space cosmic planet orbit", planete: "planet space earth", terre: "earth planet", energie: "energy solar", evenement: "event ticketing conference", billet: "ticket ticketing", billetterie: "ticketing ticket", mariage: "wedding",
  boutique: "ecommerce commerce shop store", magasin: "shop store ecommerce", vente: "shop ecommerce product", produit: "product", ecommerce: "commerce ecommerce shop", portfolio: "portfolio", accueil: "hero landing", connexion: "login signin", contact: "contact", tarif: "pricing", prix: "pricing", avis: "testimonial testimonials", pied: "footer", carte: "card cards map", carrousel: "carousel slider", defilement: "scroll scrubbed scrollytelling", animation: "motion animated", verre: "glass", papier: "paper", metal: "chrome metal", or: "gold golden", noir: "black dark noir", blanc: "white", sombre: "dark black", rouge: "red", bleu: "blue", vert: "green", rose: "pink", violet: "purple", retro: "retro vintage",
};
const clean = (text) => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, " ").replace(/e-commerce/g, "ecommerce").replace(/[^a-z0-9]+/g, " ").trim();
const SMALL = new Set("de du des la le les un une et a au aux pour en avec sur site web the for with and of".split(" "));
const singular = (w) => (w.length > 3 ? w.replace(/(eaux|aux)$/, (m) => (m === "eaux" ? "eau" : "al")).replace(/[sx]$/, "") : w);

const texts = new WeakMap();
const textOf = (item) => {
  if (!texts.has(item)) texts.set(item, ` ${clean(`${item.title} ${item.category} ${item.type || ""} ${(item.tags || []).join(" ")}`)} `);
  return texts.get(item);
};

const found = (text, { word, one, same }, whole) => (whole ? text.includes(` ${word} `) || text.includes(` ${word}s `) : text.includes(` ${word}`) || text.includes(` ${one}`) || (word.length > 4 && text.includes(word)))
  || same.some((w) => text.includes(` ${w} `) || text.includes(` ${w}s `));

// What of `list` answers `query`, in the list's own order. Every word has to
// match; when nothing holds them all, the items that hold one of them. A short
// word is read whole when it can be ("car" is not "card").
export function searchIn(list, query, itemOf = (x) => x) {
  const typed = clean(query).replace("bien etre", "bienetre").split(" ").filter(Boolean);
  const words = typed.length > 1 ? typed.filter((w) => !SMALL.has(w)) : typed;
  if (!words.length) return list;
  const tests = words.map((word) => {
    const one = singular(word);
    const same = Object.keys(FR).filter((k) => k === word || k === one || (one.length >= 4 && k.startsWith(one))).flatMap((k) => FR[k].split(" "));
    const test = { word, one, same };
    const whole = word.length < 4 && list.some((x) => found(textOf(itemOf(x)), test, true));
    return (x) => found(textOf(itemOf(x)), test, whole);
  });
  const all = list.filter((x) => tests.every((test) => test(x)));
  return all.length || tests.length < 2 ? all : list.filter((x) => tests.some((test) => test(x)));
}
