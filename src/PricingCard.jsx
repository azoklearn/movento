import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MOVENTO_LOGO_PATH } from "./brand.jsx";
import { mountCard } from "./pricing-card-engine.js";
import "./pricing-card.css";

// The first screen of the pricing page on a phone, version B of the test in
// shared/card-test.js: the access as an engraved card, the prompts as prints
// of the sites they make. Loaded only for those who see it (React.lazy in
// App.jsx, which hands over the prices, the texts' helpers and the checkout).

// The prints, in the order they are dealt: public/prints/<n>.webp, the name,
// and a line on the site, shown on the back. Never the prompt itself.
const SITES = [
  ["Noir & Co", "A brownie house. You scroll: ice cream, hot fudge and raspberries land on the brownie.", "Une maison de brownies. Tu fais défiler : glace, chocolat chaud et framboises se posent sur le brownie."],
  ["Tidewake", "Yachts on the Riviera, by night. The page opens high in the sky and dives to the harbor.", "Des yachts sur la Riviera, de nuit. La page s'ouvre vue du ciel et plonge vers le port."],
  ["Moo-Moo", "An oat milk brand. The carton turns in 3D and each flavor changes the whole scene.", "Une marque de lait d'avoine. La brique tourne en 3D et chaque goût change tout le décor."],
  ["Halden", "A ceramics shop in the dark. Four vases glow, one by one.", "Une boutique de céramique dans le noir. Quatre vases s'allument, un par un."],
  ["Figgo", "Vinyl figures lined up like a street poster, loud and flat.", "Des figurines en vinyle, alignées comme sur une affiche de rue."],
  ["Gelato Lab", "Five bowls of ice cream on a marble ring that turns by itself.", "Cinq coupes de glace sur un anneau de marbre qui tourne tout seul."],
  ["Nordhaven", "A timber-home builder. A tower goes up as you scroll.", "Un constructeur de maisons en bois. La tour se monte pendant que tu fais défiler."],
  ["Maison Stack", "A smash burger restaurant. The burger builds itself on the griddle.", "Un restaurant de smash burgers. Le burger se monte tout seul sur la plaque."],
  ["Oda Nobunaga", "A warlord's portrait. His armour closes on him piece by piece.", "Le portrait d'un seigneur de guerre. Son armure se referme sur lui, pièce par pièce."],
  ["Koko", "Coconut water on a turquoise backdrop. The nut cracks open in slow motion.", "De l'eau de coco sur fond turquoise. La noix s'ouvre au ralenti."],
  ["Noème", "A perfume. Rose gold pours down the page onto the bottle.", "Un parfum. L'or rose coule du haut de la page jusqu'au flacon."],
  ["Harlow & Sons", "A barbershop. You push the door and walk to the chair.", "Un barbier. Tu pousses la porte et tu avances jusqu'au fauteuil."],
  ["Found", "A collection of odd objects, floating on electric blue.", "Une collection d'objets étranges, qui flottent sur un bleu électrique."],
  ["Noccio", "Peanut butter pasta. One stream of sauce runs down the whole page.", "Des pâtes au beurre de cacahuète. Un filet de sauce descend toute la page."],
  ["Halden Peaks", "A tower in the Alps. The page is a lift ride to the top.", "Une tour dans les Alpes. La page est un ascenseur jusqu'au sommet."],
  ["Blendy", "Four smoothies. Each flavor floods the screen with its color.", "Quatre smoothies. Chaque goût remplit l'écran de sa couleur."],
  ["Mons", "Rainwear. Your finger wipes the mask off the model's face.", "Des vêtements de pluie. Ton doigt efface le masque du mannequin."],
  ["Oat & Ember", "A coffee roaster. The pour turns into a ring, then into the page.", "Un torréfacteur. Le café devient un anneau, puis la page."],
  ["Copperline", "A gym. The camera flies down the aisle to the squat rack.", "Une salle de sport. La caméra traverse l'allée jusqu'au rack à squat."],
  ["Morello House", "A chocolate maker. One bar opens, fills with cherries and snaps in two as you scroll.", "Un chocolatier. Une tablette s'ouvre, se remplit de cerises et se casse en deux quand tu fais défiler."],
  ["Kyne", "Sunglasses. They spin over neon, in front of a giant name.", "Des lunettes de soleil. Elles tournent sur un néon, devant un nom géant."],
  ["Tana Camps", "A safari, laid out like a nature magazine.", "Un safari, mis en page comme un magazine de nature."],
  ["Salterne", "A chocolate bar you assemble, layer by layer, by scrolling.", "Une tablette de chocolat que tu montes couche par couche en faisant défiler."],
];

const FULL = ["life", "m3"];
const nbsp = "\u00a0";

// `count`: prompts in the library; `prices`: { life, m3, packs: { 2: 49 } };
// `lifeNote`: the lifetime price to come and its day, while one is announced;
// `from`: { name, src }, the site of the prompt the visitor was copying;
// `names`: every site's name, for the engraving; `onBuy(offer)` resolves once
// the checkout is open, or throws with the message to show.
export default function PricingCard({ t, eur, each, count, daily, refundDays, prices, lifeNote, promoEnd = 0, originalLife = 0, from, names, onBuy, onPick, busy = false }) {
  const packs = Object.keys(prices.packs || {});
  const [offer, setOffer] = useState("life");
  const [clock, setClock] = useState(Date.now());
  useEffect(() => { if (!promoEnd) return undefined; const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer); }, [promoEnd]);
  const secondsLeft = Math.max(0, Math.floor((promoEnd - clock) / 1000));
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState("");
  const stage = useRef(null);
  const table = useRef(null);
  const direction = useRef(1);
  const foot = useRef(null);
  const isPack = packs.includes(offer);
  const lastPack = useRef(packs.includes("5") ? "5" : packs[0]);
  if (isPack) lastPack.current = offer;

  const spaced = (tag) => t(tag, String(tag).replace(/\s?([€$])/, `${nbsp}$1`));
  const euro = (n) => spaced(eur(n));
  const texts = {
    life: {
      name: t("Lifetime", "À vie"), price: prices.life,
      notes: [t("paid once", "payé une fois"), lifeNote || t("yours for good", "à toi pour toujours")],
      get: [t("You get", "Tu reçois"), t(`${count} prompts, and every new one`, `${count} prompts, et tous les prochains`)],
      buy: t("Get lifetime access", "Prendre l'accès à vie"),
    },
    m3: {
      name: t("3 months", "3 mois"), price: prices.m3,
      notes: [t("every 3 months", "tous les 3 mois"), t("cancel anytime", "tu arrêtes quand tu veux")],
      get: [t("You pick", "Tu choisis"), t(`any ${daily} prompts a day, from all ${count}`, `${daily} prompts par jour, parmi les ${count}`)],
      buy: t("Get 3 months", "Prendre 3 mois"),
    },
    ...Object.fromEntries(packs.map((n) => [n, {
      name: t(`${n} prompts`, `${n} prompts`), price: prices.packs[n],
      notes: [t("paid once", "payé une fois"), t(`${each(prices.packs[n], n)} each`, `${spaced(each(prices.packs[n], n))} pièce`)],
      get: [t("You pick", "Tu choisis"), t(`any ${n} of the ${count} prompts, for life`, `${n} prompts parmi les ${count}, à toi à vie`)],
      buy: t(`Get ${n} prompts`, `Prendre ${n} prompts`),
    }])),
  };
  const now = texts[offer];

  const pick = (id, dir) => {
    if (id === offer || !texts[id]) return;
    const order = [...FULL, ...packs];
    direction.current = dir || (order.indexOf(id) > order.indexOf(offer) ? 1 : -1);
    setError("");
    setOffer(id);
    onPick?.(id);
  };
  const step = (list, dir) => { const id = list[(list.indexOf(offer) + dir + list.length) % list.length]; pick(id, dir); return id; };
  // The table calls back long after it was mounted: always the latest step.
  const swipe = useRef(null);
  swipe.current = (side) => step(isPack ? packs : FULL, -side);

  const deck = useMemo(() => SITES.map(([name, en, fr], i) => ({ name, text: t(en, fr), src: `/prints/${String(i).padStart(2, "0")}.webp` })), [t]);
  useEffect(() => {
    const front = from ? { name: from.name, src: from.src, text: t("The prompt you wanted to copy. It builds this site.", "Le prompt que tu voulais copier. C'est ce site qu'il donne.") } : null;
    const metal = { life: 0, m3: 1 };
    const start = { life: 0, m3: 24 };
    table.current = mountCard({
      stage: stage.current,
      logo: MOVENTO_LOGO_PATH,
      deck: front ? deck.filter((s) => !front.name.toLowerCase().startsWith(s.name.toLowerCase())) : deck,
      front,
      names,
      offers: Object.fromEntries(Object.entries(texts).map(([id, o], i) => [id, { label: o.name, metal: metal[id] ?? 2, prints: id === "life" ? 0 : id === "m3" ? 3 : Number(id), from: start[id] ?? 24 * i }])),
      onSwipe: (side) => swipe.current(side),
    });
    return () => { table.current?.destroy(); table.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { table.current?.go(offer, direction.current); }, [offer]);

  // The line over the offer picked.
  useLayoutEffect(() => {
    const place = () => foot.current?.querySelectorAll(".pcard-g").forEach((g) => {
      const b = g.querySelector("[aria-checked=true]");
      if (!b) return;
      const left = parseFloat(getComputedStyle(b).paddingLeft) || 0;
      g.querySelector("u").style.transform = `translateX(${b.offsetLeft + left}px) scaleX(${b.offsetWidth - left - (b.nextElementSibling.tagName === "U" ? 0 : 12)})`;
    });
    place();
    const watch = new ResizeObserver(place);
    watch.observe(foot.current);
    return () => watch.disconnect();
  }, [offer]);

  const buy = async () => {
    setError("");
    setBuying(true);
    try { await onBuy(offer); } catch (e) { setError(e.message); }
    setBuying(false);
  };

  const group = (list, off, label, chosen, className = "") => (
    <div className={`pcard-g ${className} ${off ? "off" : ""}`} role="radiogroup" aria-label={label} aria-hidden={off || undefined}
      onKeyDown={(e) => {
        const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        const id = step(list, dir);
        e.currentTarget.querySelector(`[data-offer="${id}"]`)?.focus();
      }}>
      {list.map((id) => (
        <button key={id} type="button" role="radio" data-offer={id} aria-checked={id === chosen} tabIndex={!off && id === chosen ? 0 : -1} onClick={() => pick(id)}>
          <span>{texts[id].name}</span>
          <strong>{id === "life" && originalLife > 0 && secondsLeft > 0 && <s style={{ color: "#888", fontSize: ".65em", marginRight: 6 }}>{euro(originalLife)}</s>}{euro(texts[id].price)}</strong>
          <small>{texts[id].notes[0]}<br />{texts[id].notes[1]}</small>
        </button>
      ))}
      <u aria-hidden="true" />
    </div>
  );

  return (
    <section className="pcard" data-pricing-card={offer}>
      <div ref={stage} className="pcard-stage" aria-hidden="true" />
      <div ref={foot} className="pcard-foot">
        <div className="pcard-gs">
          {group(FULL, isPack, t("Full access", "Accès complet"), isPack ? "life" : offer)}
          {packs.length > 0 && group(packs, !isPack, t("Prompt packs", "Packs de prompts"), isPack ? offer : lastPack.current, "pack")}
        </div>
        {offer === "life" && secondsLeft > 0 && <p role="timer" style={{ textAlign: "center", fontSize: 12, margin: "8px 0", color: "#705321", fontWeight: 700 }}>{t("Holiday offer ends in", "Offre des fêtes · fin dans")} {Math.floor(secondsLeft / 86400)}j {String(Math.floor(secondsLeft % 86400 / 3600)).padStart(2, "0")}h {String(Math.floor(secondsLeft % 3600 / 60)).padStart(2, "0")}m {String(secondsLeft % 60).padStart(2, "0")}s</p>}
        <dl aria-live="polite">
          <dt key={`t-${now.get[0]}`} className="pcard-sw">{now.get[0]}</dt>
          <dd key={`d-${offer}`} className="pcard-sw">{now.get[1]}</dd>
          <dt>{t("You paste", "Tu colles")}</dt>
          <dd>{t("into Lovable, Cursor or Claude", "dans Lovable, Cursor ou Claude")}</dd>
          <dt>{t("It builds", "Tu obtiens")}</dt>
          <dd>{t("the site in the picture, ready to edit", "le site de la photo, prêt à modifier")}</dd>
        </dl>
        <button type="button" className="pcard-go" onClick={buy} disabled={buying || busy}>
          <span key={buying ? "wait" : offer} className="pcard-sw">{buying ? t("One moment…", "Un instant…") : now.buy}</span>
        </button>
        <div className="pcard-ln">
          {error ? <span role="alert">{error}</span> : <span>{t(`${refundDays}-day refund`, `Remboursé sous ${refundDays}${nbsp}jours`)}</span>}
          {packs.length > 0 && (
            <button type="button" onClick={() => pick(isPack ? "life" : lastPack.current)}>
              {isPack ? t("See full access", "Voir l'accès complet") : t(`Just a few? Packs from ${eur(prices.packs[packs[0]])}`, `Plutôt un pack ? Dès ${euro(prices.packs[packs[0]])}`)}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
