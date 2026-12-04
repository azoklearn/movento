// Every site template, by id (see SAAS_TEMPLATES in shared/saas-config.js).
// hotel, health, fitness, office and boutique are being redone: until their
// files are back, their trades get FALLBACK_TEMPLATE, whose words follow the
// site's trade.
import restaurant from "./restaurant.js";
import cafe from "./cafe.js";
import barber from "./barber.js";
import beauty from "./beauty.js";
import florist from "./florist.js";
import artisan from "./artisan.js";
import garage from "./garage.js";

export const TEMPLATES = { restaurant, cafe, barber, beauty, florist, artisan, garage };
export const FALLBACK_TEMPLATE = "florist";
export const hasTemplate = (id) => Object.hasOwn(TEMPLATES, String(id || ""));
// The template a site is drawn with: its own, else the fallback.
export const readyTemplate = (id) => (hasTemplate(id) ? String(id) : FALLBACK_TEMPLATE);
// The HTML of a site with its template (the fallback if that one is missing).
export const renderSite = (site) => TEMPLATES[readyTemplate(site?.template)].render(site);
