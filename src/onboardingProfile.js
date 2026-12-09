// The onboarding's questions and the answers kept on this browser: asked by
// src/saas/Onboarding.jsx, read back by the prompts' paywall (src/App.jsx) to
// say who it is talking to and which designs to show first. Plain data, no
// React, so the gallery's bundle carries only this.

export const ONBOARDING_KEY = "movento.onboarding.v4";

// `match`: words in a prompt's title, category or tags that fit the business.
export const BUSINESSES = [
  { id: "food", label: "Restaurant, café", trade: "restaurant", match: /restaurant|\bcaf[eé]\b|coffee|bakery|boulang|\bfood\b|pizza|sushi|bistro|\btea\b|\bthé\b|\bchef\b|kitchen|burger|\bwine\b|cocktail|boba|matcha|brunch|cuisine/i },
  { id: "beauty", label: "Coiffure, beauté", trade: "beauty", match: /beauty|beaut[eé]|\bsalon\b|\bspa\b|\bhair\b|barber|coiff|cosmetic|skincare|\bnails?\b|perfume|parfum|makeup|esthéti/i },
  { id: "craft", label: "Artisan, BTP", trade: "renovation", match: /architect|construction|renovation|rénovation|interior|intérieur|real estate|immobilier|furniture|menuis|charpent|plomb|bâtiment|\bbtp\b|artisan/i },
  { id: "retail", label: "Boutique", trade: "", match: /e-commerce|shop|store|boutique|fashion|mode\b|watch|jewel|bijou|sneaker|product|configurator|collection/i },
  { id: "care", label: "Santé, bien-être", trade: "health", match: /health|santé|clinic|dental|dentist|\byoga\b|wellness|bien-être|fitness|\bgym\b|medical|therapy|pilates|massage/i },
  { id: "other", label: "Autre", trade: "", match: null },
];
export const HAS_SITE = [
  { id: "none", label: "Non, pas encore", short: "Pas encore de site", hint: "Tes clients te cherchent sur Google" },
  { id: "old", label: "Oui, mais il a vieilli", short: "Un site qui a vieilli", hint: "Il ne te ressemble plus" },
  { id: "social", label: "Juste Insta ou Facebook", short: "Juste Insta ou Facebook", hint: "Pas idéal pour être trouvé" },
];
export const ROLES = [
  { id: "agency", label: "Agence de com'" },
  { id: "designer", label: "Freelance, web designer" },
  { id: "dev", label: "Développeur" },
  { id: "starting", label: "Je me lance" },
];
export const PAINS = [
  { id: "same", label: "Des sites qui se ressemblent", short: "Sortir du lot", hint: "Tes clients le voient" },
  { id: "time", label: "Le temps par maquette", short: "Aller plus vite", hint: "Des heures avant un premier rendu" },
  { id: "ideas", label: "L'inspiration", short: "De l'inspiration", hint: "Repartir de zéro à chaque projet" },
  { id: "clients", label: "Trouver des clients", short: "Trouver des clients", hint: "Le carnet ne se remplit pas seul" },
];
export const TOOLS = [
  { id: "claude", label: "Claude" },
  { id: "lovable", label: "Lovable" },
  { id: "cursor", label: "Cursor" },
  { id: "other", label: "Un autre outil" },
];

export const optionOf = (list, id) => list.find((o) => o.id === id) || null;
export const labelOf = (list, id) => optionOf(list, id)?.label || "";

/** The answers saved on this browser ({} when there are none). */
export function onboardingAnswers() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(ONBOARDING_KEY) || "{}");
    return saved?.answers && typeof saved.answers === "object" ? saved.answers : {};
  } catch {
    return {};
  }
}

/**
 * The designs to show first to who answered: for a shop, those whose words fit
 * its business; for a web pro, the newest. Topped up with the newest, `count`
 * in all. `prompts` is the catalogue, newest first.
 */
export function picksFor(answers, prompts, count = 6) {
  const words = (p) => `${p.title} ${p.category || ""} ${(p.tags || []).join(" ")}`;
  const business = answers.icp === "shop" ? optionOf(BUSINESSES, answers.business) : null;
  const fitting = business?.match ? prompts.filter((p) => business.match.test(words(p))) : [];
  const picks = [...fitting];
  for (const p of prompts) {
    if (picks.length >= count) break;
    if (!picks.includes(p)) picks.push(p);
  }
  return { picks: picks.slice(0, count), fitting: fitting.length };
}
