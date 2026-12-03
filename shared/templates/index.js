// Every site template, by id (see SAAS_TEMPLATES in shared/saas-config.js).
import restaurant from "./restaurant.js";
import cafe from "./cafe.js";
import barber from "./barber.js";
import beauty from "./beauty.js";
import florist from "./florist.js";
import artisan from "./artisan.js";
import garage from "./garage.js";
import hotel from "./hotel.js";
import health from "./health.js";
import fitness from "./fitness.js";
import office from "./office.js";
import boutique from "./boutique.js";

export const TEMPLATES = { restaurant, cafe, barber, beauty, florist, artisan, garage, hotel, health, fitness, office, boutique };
// The HTML of a site with its template, the restaurant one if the id is unknown.
export const renderSite = (site) => (TEMPLATES[site?.template] || TEMPLATES.restaurant).render(site);
