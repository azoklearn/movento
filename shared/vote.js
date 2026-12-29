// The weekly vote: which site gets its prompt next. The page (src/Vote.jsx)
// and the server (api/vote.js) read the same three questions here, so a
// choice the page shows is a choice the server counts.
//
// The three answers make one sentence: "A landing page for a restaurant, with
// a 3D object that turns". `fr` and `en` are written to sit in it as they are.
// `shot` is the still of a prompt of ours that shows what the words mean
// (public/posters). An id is what a vote is stored under: reword a choice
// freely, but give a new one a new id.
export const VOTE_QUESTIONS = [
  {
    id: "site",
    ask: ["What kind of site?", "Quel type de site ?"],
    gap: ["what site?", "quel site\u00a0?"],
    eg: ["a wedding site", "un site de mariage"],
    choices: [
      { id: "landing", en: "a landing page", fr: "une landing page", shot: "koko-coconut-water-crack-film" },
      { id: "shop", en: "an online store", fr: "une boutique en ligne", shot: "cloudb-sneakers" },
      { id: "showcase", en: "a business site", fr: "un site vitrine", shot: "norm-architects-studio" },
      { id: "portfolio", en: "a portfolio", fr: "un portfolio", shot: "marcus-bennet-portfolio" },
      { id: "app", en: "an app website", fr: "un site d'application", shot: "aurora-weather-dashboard" },
      { id: "booking", en: "a booking site", fr: "un site de réservation", shot: "airlines-travel" },
    ],
  },
  {
    id: "for",
    ask: ["For which business?", "Pour quel commerce ?"],
    gap: ["whose?", "quel commerce\u00a0?"],
    eg: ["a flower shop", "un fleuriste"],
    choices: [
      { id: "restaurant", en: "a restaurant", fr: "un restaurant", shot: "long-pull-ramen-bowl-builder" },
      { id: "hotel", en: "a hotel", fr: "un hôtel", shot: "savarra-safari-lodge-slat-renderer" },
      { id: "drink", en: "a drinks brand", fr: "une marque de boisson", shot: "ciao-energy-3d-can-carousel" },
      { id: "fashion", en: "a fashion brand", fr: "une marque de mode", shot: "lgpsm-fashion-reveal" },
      { id: "beauty", en: "a beauty brand", fr: "une marque de beauté", shot: "ambrelune-liquid-gold-perfume-splash" },
      { id: "salon", en: "a hair salon", fr: "un salon de coiffure", shot: "harlow-sons-barbershop-walk-in" },
      { id: "gym", en: "a gym", fr: "une salle de sport", shot: "copperline-gym-3d-gym-fly-through" },
      { id: "realestate", en: "a real estate agency", fr: "une agence immobilière", shot: "heronfield-home-builder-build-film" },
      { id: "car", en: "a car brand", fr: "une marque de voitures", shot: "hovik-3d-hypercar-dealership" },
      { id: "ai", en: "an AI startup", fr: "une startup d'IA", shot: "farcy-ai-agents" },
    ],
  },
  {
    id: "with",
    ask: ["With what in it?", "Avec quoi dedans ?"],
    gap: ["what in it?", "quoi dedans\u00a0?"],
    eg: ["a map of the world", "une carte du monde"],
    choices: [
      { id: "object3d", en: "a 3D object that turns", fr: "un objet 3D qui tourne", shot: "flunk-3d-soda-can-on-a-chalkboard" },
      { id: "scrollfilm", en: "a film that plays as you scroll", fr: "une vidéo qui avance au scroll", shot: "leaf-still-stone-mill-matcha-film" },
      { id: "mouse", en: "effects that follow the mouse", fr: "des effets qui suivent la souris", shot: "mons-unmask-trail-hero" },
      { id: "type", en: "giant moving type", fr: "un texte géant animé", shot: "beyond-stacked-type" },
      { id: "videobg", en: "a video background", fr: "un fond vidéo", shot: "seathe-dive-hero" },
      { id: "intro", en: "an animated intro", fr: "une intro animée", shot: "hollowmere-a-night-of-lanterns" },
      { id: "game", en: "a mini-game", fr: "un mini-jeu", shot: "pfff-burst-the-crisp-bag" },
      { id: "minimal", en: "a very plain look", fr: "un style très épuré", shot: "alwayzz-creative" },
    ],
  },
];
export const VOTE_OTHER = "other";
export const VOTE_OTHER_MAX = 60;
// What a vote weighs: one, or two with lifetime access.
export const VOTE_WEIGHT_LIFETIME = 2;

export const voteChoice = (question, id) => VOTE_QUESTIONS.find((q) => q.id === question)?.choices.find((c) => c.id === id) || null;
// What was typed under "other", made safe to keep: one line, no control or
// invisible characters, no angle brackets.
export const cleanOther = (text) => [...String(text ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, " ").replace(/\s+/g, " ").trim()].slice(0, VOTE_OTHER_MAX).join("").trim();

// A vote runs from Monday 0:00 to Sunday midnight, Paris time.
const parisParts = (ms) => Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map((p) => [p.type, Number(p.value)]));
// Midnight in Paris at the start of a day, as an instant.
function parisMidnight(y, m, d) {
  const guess = Date.UTC(y, m - 1, d);
  const p = parisParts(guess);
  return guess - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - guess);
}
// The week an instant falls in: its ISO name ("2026-W53"), its start and end.
export function voteWeek(now = Date.now()) {
  const p = parisParts(now);
  const day = Date.UTC(p.year, p.month - 1, p.day);
  const monday = new Date(day - ((new Date(day).getUTCDay() + 6) % 7) * 86400000);
  const thursday = new Date(monday.getTime() + 3 * 86400000);
  const year = thursday.getUTCFullYear();
  const n = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / 86400000 / 7) + 1;
  const next = new Date(monday.getTime() + 7 * 86400000);
  return {
    id: `${year}-W${String(n).padStart(2, "0")}`,
    from: parisMidnight(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate()),
    to: parisMidnight(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate()),
  };
}
export const previousVoteWeek = (now = Date.now()) => voteWeek(voteWeek(now).from - 1);
