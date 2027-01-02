import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoventoLoader, MoventoLogo } from "./brand.jsx";
import ChromeRibbons from "./ChromeRibbons.jsx";
import PricingInfinity from "./PricingInfinity.jsx";
import SiteLoop from "./SiteLoop.jsx";
import Sheet, { SHOTS, usePageLock } from "./Sheet.jsx";
import UnlockWindow from "./UnlockWindow.jsx";
import PromptSheet from "./PromptSheet.jsx";
import { AnimatePresence, motion } from "framer-motion";
import { loadWhop } from "@whop/elements";
import { Checkout, CheckoutElement, WhopElements } from "@whop/elements-react";
import { track } from "./analytics.js";
import { visitorId } from "./visitor.js";
import { PRICING_B_LIFETIME, PRICING_TEST, lifetimePriceFor, pricingTestOn, pricingVariant } from "../shared/pricing-test.js";
import { DOLLARS_ON, inUnitedStates, priceIn } from "../shared/currency.js";
import { VOTE_OTHER, VOTE_QUESTIONS, voteChoice } from "../shared/vote.js";
import { CARD_FOR_ALL, CARD_TEST, cardTestOn, cardVariant } from "../shared/card-test.js";
import { getRef, refProps } from "./affiliate.js";
import { SOLO, CHRISTMAS_PROMO_END, LIFETIME_PROMO_END, LIFETIME_PROMPT_DAYS, EMAIL_PROMO, emailPromoActive, LIFETIME_ON_SALE, PACK_PRICES, christmasPromoActive, lifetimePriceRises, lifetimePromptPrice, MONTHLY_DAILY_COPIES, OFF_SALE, UPSELL_IDS, UPSELL_PAIR_PRICE, UPSELL_ALL_PRICE, PRICE_LIFETIME_STANDARD, PRICE_MONTHLY as PROMPT_MONTH_PRICE, PRICE_QUARTER, PRICE_YEARLY as PROMPT_YEAR_PRICE, PROMPT_ADDONS_ON_SALE, MCP_PLANS, MCP_PRICE, MCP_DAILY_PROMPTS } from "../shared/prompt-pricing.js";
import PROMPT_ADDED from "./prompt-added.json";
import POSTERS from "./posters.json";
import { applyPageMeta, isKnownPath } from "./pageMeta.js";
import { searchIn } from "./search.js";
import BACKGROUND_CLIPS from "./backgrounds.json";

// The users' journeys of /admin, loaded with that page only.
const AdminJourney = React.lazy(() => import("./AdminJourney.jsx"));
const AdminRefs = React.lazy(() => import("./AdminRefs.jsx"));
const AdminOnboarding = React.lazy(() => import("./AdminOnboarding.jsx"));
// The first screen of the pricing page for half the phones (cardPage).
const PricingCard = React.lazy(() => import("./PricingCard.jsx"));
const LegalPages = React.lazy(() => import("./LegalPages.jsx"));
// Paying here rather than on Mollie's page (/paiement).
const Vote = React.lazy(() => import("./Vote.jsx"));
const PaymentPage = React.lazy(() => import("./PaymentPage.jsx"));
import { ApplePay } from "./ApplePay.jsx";
import { PromptPreview, previewIsPage, unlockUrl } from "./ReadyPrompt.jsx";
const LEGAL_PATHS = new Set(["/cgv", "/remboursement", "/confidentialite", "/mentions-legales"]);

const VIDEO_ASSETS = "https://raw.githubusercontent.com/aayushsoam/motionsites.ai/main/assets/videos/";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:4242" : "");
const CHECKOUT_API_URL = import.meta.env.VITE_CHECKOUT_API_URL || `${API_BASE_URL}/api/create-checkout-session`;

// Sign-in (api/_auth.js). An account is its email plus a password; the session
// is an HttpOnly cookie the browser sends by itself. When an API answer says a
// password is needed (the X-Movento-Auth header: "login", or "setup" for an
// account that has none yet), the dialog opens — whichever page or component
// made the call. Watching fetch in one place is what makes that true for the
// forty-odd calls of this file without touching each of them.
const AUTH_EVENT = "movento:auth";
if (typeof window !== "undefined" && !window.__moventoAuthWatch) {
  window.__moventoAuthWatch = true;
  const plainFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const response = await plainFetch(...args);
    try {
      const mode = response.headers.get("x-movento-auth");
      if (mode === "login" || mode === "setup") {
        window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { mode, email: decodeURIComponent(response.headers.get("x-movento-auth-email") || "") } }));
      }
    } catch {
      // An opaque or odd response: nothing to read, nothing to ask.
    }
    return response;
  };
}
// Signs this browser out and forgets the email, so another one can be used.
async function signOut() {
  try { await fetch(`${API_BASE_URL}/api/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) }); } catch { /* the cookie expires by itself */ }
  try { window.localStorage.removeItem("movento_access_email"); } catch { /* nothing stored */ }
  window.location.assign("/");
}
// Deadline of the launch offer, shown as a live countdown in the bottom banner
// on /pricing. It MUST be a real, fixed date — an ISO string with an offset,
// e.g. "2026-08-31T23:59:59+02:00". Leave it null and the banner falls back to
// the remaining places, which are true whatever the day.
//
// Never make this relative to the visitor's first view: a timer that restarts
// on every reload is a lie the visitor catches the moment they come back, and
// it costs more than the urgency is worth.
// No offer is running: lifetime is sold at its regular price, with no struck
// price and no countdown. A future offer sets a real, fixed end date here.
// Black Friday: the day the lifetime prices go up (LIFETIME_RISE_AT).
const LAUNCH_OFFER_ENDS_AT = "2026-12-01T00:00:00+01:00";

// Support address, shown wherever a visitor is told to write to us.
const SUPPORT_EMAIL = "movento.dev@gmail.com";
// Where buyers who were sold direct support reach a human. It used to be a
// personal WhatsApp number, which put a phone number in the hands of every
// lifetime buyer; the same promise is kept over email, which can be answered
// from anywhere and handed to someone else without changing the offer.
//
// Subject and body are prefilled so the first message is not a blank one, and
// the address is shown under the button as well: a mailto does nothing on a
// machine with no mail client configured. The body names no plan — it used to
// say "lifetime access", which stopped being what the reader had bought.
const supportUrl = () =>
  `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    t("Movento — support", "Movento — support"),
  )}&body=${encodeURIComponent(
    t("Hi! I have Movento access and I have a question.", "Salut ! J'ai un accès Movento et j'ai une question."),
  )}`;
// Free bonus ebook handed to buyers on the post-payment page.
const EBOOK_URL = "https://drive.google.com/file/d/1Rudbr82oNNV1TJ8okGjozPybSxIvAmPs/view?usp=sharing";
// Customer rating, kept in one place: it is shown on the page AND declared as
// AggregateRating in index.html, and Google drops the markup if the two disagree.
const RATING_SCORE = "4.8";
const RATING_COUNT = 120;

// French is the default for everyone, English an explicit opt-in via ?lang=en
// (remembered afterwards). Browser detection used to decide this, but crawlers
// browse in en-US: Google was reading an English page that declared lang="fr",
// which no amount of French keywords could rank.
const lang = (() => {
  try {
    const requested = new URLSearchParams(window.location.search).get("lang");
    if (requested === "en" || requested === "fr") {
      window.localStorage.setItem("movento_lang", requested);
      return requested;
    }
    const stored = window.localStorage.getItem("movento_lang");
    if (stored === "en" || stored === "fr") return stored;
    // Nobody chose: follow the browser. Defaulting to French meant every
    // English-speaking visitor landed on a page they could not read, with the
    // only way out a link buried in the footer.
    const preferred = window.navigator.languages?.[0] || window.navigator.language || "";
    if (preferred && !preferred.toLowerCase().startsWith("fr")) return "en";
  } catch {
    // No storage or no navigator — fall through to the default.
  }
  return "fr";
})();
// Keep the declared language in step with what is actually rendered.
try { document.documentElement.lang = lang; } catch { /* no DOM (SSR/tests) */ }
// French puts a space before ? ! : ; % € and inside « », and that space must
// never let the sign fall alone on the next line: it is made unbreakable here,
// once for every text of the site.
const glue = (text) => (typeof text === "string" ? text.replace(/ ([?!:;%€»])/g, "\u00a0$1").replace(/« /g, "«\u00a0") : text);
function t(en, fr) { return lang === "fr" ? glue(fr) : en; }
// "1 place", "2 places": the word with its number.
const many = (n, one, more = `${one}s`) => `${n} ${n > 1 || (lang !== "fr" && n === 0) ? more : one}`;
// The visitor's currency: dollars in the United States, euros elsewhere
// (shared/currency.js). ?devise=usd or ?devise=eur shows the other one for as
// long as the tab is open. Robots read euros, as declared in index.html.
const CURRENCY = (() => {
  if (!DOLLARS_ON) return "EUR";
  try {
    if (window.location.pathname === "/admin") return "EUR";
    let asked = String(new URLSearchParams(window.location.search).get("devise") || "").toUpperCase();
    if (asked === "USD" || asked === "EUR") window.sessionStorage.setItem("movento_devise", asked);
    else asked = window.sessionStorage.getItem("movento_devise") || "";
    if (asked) return asked;
  } catch { /* no storage: by the place */ }
  try {
    if (/bot|crawl|spider|lighthouse|google-inspection/i.test(window.navigator.userAgent)) return "EUR";
    return inUnitedStates(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "USD" : "EUR";
  } catch { return "EUR"; }
})();
// The round figures of a sentence ("€800 to €2,000"), in that currency.
const inTheirs = (text) => (CURRENCY === "USD" ? text.replace(/€/g, "$") : text);
// API errors ship in both languages; show the visitor theirs.
function apiError(data, fallback) {
  const message = lang === "fr" ? data?.error : data?.errorEn || data?.error;
  return message || fallback;
}

// Language switch. Lives in the header on every page: buried in the footer it
// was unreachable for the visitor who most needs it — the one who cannot read
// the page. Full reload on purpose, `lang` is resolved once at module load.
function LangSwitch({ className = "" }) {
  const other = lang === "fr" ? "en" : "fr";
  return (
    <a
      href={`?lang=${other}`}
      hrefLang={other}
      aria-label={lang === "fr" ? "Switch to English" : "Passer en français"}
      className={`inline-grid h-9 min-w-10 place-items-center rounded-full px-2.5 text-[13px] font-medium uppercase text-white/65 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition hover:text-[#FAFAFA] ${className}`}
    >
      {other}
    </a>
  );
}

const makePreview = (name, ext = "mp4") => `${VIDEO_ASSETS}${name}_0.${ext}`;

const prompts = [
  { title: "Eveee — Furry Cat That Opens the Page", category: "SaaS", type: "Hero", file: "Eveee_Mascot_Preloader_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/mascot-preloader-hero.mp4", tags: ["Giant Cat Preloader", "Letter-by-Letter Headline", "Head That Turns in the Phone"], gradient: "from-[#ececee] via-[#f88584] to-[#20363f]" },
  { title: "Bellacorte — Tennis to Padel in One Scroll", category: "Landing Page", type: "Landing", file: "Bellacorte_Tennis_Club_Scroll_Driven_Film.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/tennis-club.mp4", tags: ["Ball You Serve by Scrolling", "Titles Written by a Pen", "Book a Court on the Plan"], gradient: "from-[#1b3a28] via-[#2b5c8a] to-[#d8e34a]" },
  { title: "Gufo — Lever Espresso Machine That Brews as You Scroll", category: "E-commerce", type: "Landing", file: "Gufo_Lever_Espresso_Machine_That_Brews_As_You_Scroll.md", demo: "https://galerie-movento.vercel.app/gufo/", preview: "https://movento.dev/prompt-assets/gufo/preview.mp4", tags: ["Photoreal 3D Machine", "Seven Pictures, One Movement", "An Owl That Watches You"], gradient: "from-[#ca2b1d] via-[#efe0c4] to-[#2b5439]" },
  { title: "Isolvie — Ray-Traced Perfume Bottle", category: "E-commerce", type: "Landing", file: "Isolvie_Iris_Ray_Traced_Perfume_Bottle.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/iris-perfume-turn.mp4", tags: ["Live Glass Bottle", "Turn It Yourself", "Day to Night Switch"], gradient: "from-[#efe9dc] via-[#b00a2e] to-[#35102b]" },
  { title: "Maren Ostrow — Pulp Paperback Shelf", category: "Portfolio", type: "Hero", file: "Maren_Ostrow_Pulp_Bookshelf_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/night-edition-shelf.mp4", tags: ["Endless 3D Bookshelf", "Books That Turn Out", "Ink Blot Reveal"], gradient: "from-[#141110] via-[#D2372A] to-[#EDE6DC]" },
  { title: "The Wishing Tree — Glass Christmas Toy Shop", category: "E-commerce", type: "Landing", file: "The_Wishing_Tree_Glass_Christmas_Toy_Shop.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/glass-ornaments.mp4", tags: ["Ray-Traced Glass Tree", "Snow You Sweep With a Mitten", "3D Ornaments on Scroll"], gradient: "from-[#050505] via-[#a3121a] to-[#30fe68]" },
  { title: "Moquette — Night Race From Satellite to Seat", category: "Landing Page", type: "Landing", file: "Moquette_Night_Race_From_Satellite_To_Seat.md", demo: "https://galerie-movento.vercel.app/moquette/", preview: "https://movento.dev/prompt-assets/moquette/preview.mp4", tags: ["One Unbroken Camera Move", "Pick Your Stand, Then Your Seat", "13,000 Tiny Lights"], gradient: "from-[#05060d] via-[#ffb04a] to-[#d3131d]" },
  { title: "Aïe — Chilli Crisp You Cut With Your Mouse", category: "E-commerce", type: "Landing", file: "Aie_Chilli_Crisp_You_Cut_With_Your_Mouse.md", demo: "https://galerie-movento.vercel.app/aie/", preview: "https://movento.dev/prompt-assets/aie/preview.mp4", tags: ["Slice It With the Pointer", "Letters Filled by Falling Chillies", "A Screen That Sweats"], gradient: "from-[#7fd0e6] via-[#f7ab00] to-[#d2211b]" },
  { title: "Volubile — Talking Loudspeakers in Bloom", category: "Agency", type: "Landing", file: "Volubile_Talking_Loudspeakers_In_Bloom.md", demo: "https://galerie-movento.vercel.app/volubile/", preview: "https://movento.dev/prompt-assets/volubile/preview.mp4", tags: ["Growing 3D Flowers", "A Day in One Scroll", "Speakers That Answer"], gradient: "from-[#1c56c8] via-[#f2541b] to-[#ff6fc0]" },
  { title: "Verglas — Ice Keyboard You Can Type On", category: "E-commerce", type: "Landing", file: "Verglas_Ice_Keyboard_You_Can_Type_On.md", demo: "https://galerie-movento.vercel.app/verglas/", preview: "https://movento.dev/prompt-assets/verglas/preview.mp4", tags: ["Your Keyboard Plays It", "Words Under the Ice", "Exploded Switch"], gradient: "from-[#05090f] via-[#3f9fd8] to-[#e9f6ff]" },
  { title: "Pfff — Burst the Crisp Bag", category: "E-commerce", type: "Landing", file: "Pfff_Burst_The_Crisp_Bag.md", demo: "https://galerie-movento.vercel.app/pfff/", preview: "https://movento.dev/prompt-assets/pfff/preview.mp4", tags: ["Press-to-Burst 3D Bag", "Foil Balloon Letters", "X-Ray Window"], gradient: "from-[#2453f5] via-[#ffd23c] to-[#ea2a1c]" },
  { title: "Butin — Honey You Can Draw With", category: "E-commerce", type: "Landing", file: "Butin_Honey_You_Can_Draw_With.md", demo: "https://galerie-movento.vercel.app/butin/", preview: "https://movento.dev/prompt-assets/butin/preview.mp4", tags: ["Honey That Sticks to the Pointer", "Pollen Becomes a Jar", "Letter Written by Scrolling"], gradient: "from-[#1b0d38] via-[#6a3bd6] to-[#ffc65a]" },
  { title: "Flunk — 3D Soda Can on a Chalkboard", category: "E-commerce", type: "Landing", file: "Flunk_3D_Soda_Can_On_A_Chalkboard.md", demo: "https://galerie-movento.vercel.app/flunk/", preview: "https://movento.dev/prompt-assets/flunk/preview.mp4", tags: ["Shake-to-Launch Can", "Push-Around 3D Fruit", "Unrolling Label"], gradient: "from-[#153a33] via-[#f0799c] to-[#a9e34b]" },
  { title: "Ambrelune — Liquid Gold Perfume Splash", category: "E-commerce", type: "Landing", file: "Ambrelune_Liquid_Gold_Perfume_Splash.md", demo: "https://galerie-movento.vercel.app/ambrelune/", preview: "https://movento.dev/prompt-assets/ambrelune/preview.mp4", tags: ["Turn-the-Moon Stopper", "Ray-Traced Glass Bottle", "Scroll-Driven Crown Splash"], gradient: "from-[#1a0708] via-[#c8641a] to-[#ffcf5e]" },
  { title: "Loud Weather — 3D Concert Seat Preview", category: "Landing Page", type: "Landing", file: "Loud_Weather_3D_Concert_Seat_Preview.md", demo: "https://galerie-movento.vercel.app/loud-weather/", preview: "https://movento.dev/prompt-assets/loud-weather/preview.mp4", tags: ["3D Stadium Fly-In", "View From Your Seat", "Skybox Upgrade"], gradient: "from-[#07050c] via-[#ff4a22] to-[#9a3dff]" },
  { title: "Evenfall — Walk-In 3D Skyscraper", category: "Landing Page", type: "Landing", file: "Evenfall_Walk_In_3D_Skyscraper.md", demo: "https://galerie-movento.vercel.app/evenfall/", preview: "https://movento.dev/prompt-assets/evenfall/preview.mp4", tags: ["Enter Any Window", "Walkable 3D Apartment", "Dusk City & River"], gradient: "from-[#26343f] via-[#8a6a4a] to-[#ffb566]" },
  { title: "Sangfroid — Living Snake Jewellery", category: "E-commerce", type: "Landing", file: "Sangfroid_Living_Snake_Jewellery.md", demo: "https://galerie-movento.vercel.app/sangfroid/", preview: "https://movento.dev/prompt-assets/sangfroid/preview.mp4", tags: ["Snake That Follows You", "Thermal Heat View", "Skin-Shedding Colours"], gradient: "from-[#dfe6ec] via-[#7f97a8] to-[#1f6b4a]" },
  { title: "Fool House — Shattering Card Trick", category: "Landing Page", type: "Landing", file: "Fool_House_Shattering_Card_Trick.md", demo: "https://galerie-movento.vercel.app/fool-house/", preview: "https://movento.dev/prompt-assets/fool-house/preview.mp4", tags: ["Lamp on Your Cursor", "Shattering Glass Card", "Crystal Jester Reveal"], gradient: "from-[#050506] via-[#7b2cff] to-[#ff5a3c]" },
  { title: "Nikdo — Swappable-Head 3D Figure", category: "Landing Page", type: "Landing", file: "Nikdo_Swappable_Head_3D_Figure.md", demo: "https://galerie-movento.vercel.app/nikdo/", preview: "https://movento.dev/prompt-assets/nikdo/preview.mp4", tags: ["Four Swappable Heads", "Cursor-Following Figure", "Four Colour Worlds"], gradient: "from-[#ffb000] via-[#8a4a00] to-[#2a49ff]" },
  { title: "Chapeau — Try-Your-Seat Cinema", category: "Landing Page", type: "Landing", file: "Chapeau_Try_Your_Seat_Cinema.md", demo: "https://galerie-movento.vercel.app/chapeau/", preview: "https://movento.dev/prompt-assets/chapeau/preview.mp4", tags: ["Sit in Any Seat", "Film That Lights the Hall", "Tear-Off Ticket"], gradient: "from-[#2a1712] via-[#e2a11a] to-[#b3322a]" },
  { title: "Froufroid — Ice Cream Builder Wheel", category: "E-commerce", type: "Landing", file: "Froufroid_Ice_Cream_Builder_Wheel.md", demo: "https://galerie-movento.vercel.app/froufroid/", preview: "https://movento.dev/prompt-assets/froufroid/preview.mp4", tags: ["Real-Photo Ice Cream Physics", "Giant Flavour Wheel", "Sauces That Run"], gradient: "from-[#e2f3f1] via-[#f7a9b8] to-[#3a1d11]" },
  { title: "Toise — Burger by the Centimetre", category: "E-commerce", type: "Landing", file: "Toise_Burger_By_The_Centimetre.md", demo: "https://galerie-movento.vercel.app/toise/", preview: "https://movento.dev/prompt-assets/toise/preview.mp4", tags: ["Stack-It-Yourself Burger", "Letters That Grow", "Live Height & Price"], gradient: "from-[#94cdf3] via-[#142c66] to-[#e09a3a]" },
  { title: "Masumasu — Pack-Your-Own Bento", category: "E-commerce", type: "Landing", file: "Masumasu_Pack_Your_Own_Bento.md", demo: "https://galerie-movento.vercel.app/masumasu/", preview: "https://movento.dev/prompt-assets/masumasu/preview.mp4", tags: ["Chopsticks Cursor", "Nine-Cell Bento Box", "Turning Oak Tray"], gradient: "from-[#f7a8bc] via-[#b3161c] to-[#20304f]" },
  { title: "Reef Heron — Private Seaplane Fly-Through", category: "Landing Page", type: "Landing", file: "Reef_Heron_Private_Seaplane_Fly_Through.md", demo: "https://galerie-movento.vercel.app/reef-heron/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/seaplane-cabin-flight.mp4", tags: ["3D Cabin Fly-Through", "Split-Flap Route Globe", "Lift-Off Roof Cutaway"], gradient: "from-[#1560C0] via-[#E8E9ED] to-[#C8102E]" },
  { title: "loopwell — Crochet Bouquet Slider", category: "E-commerce", type: "Landing", file: "Loopwell_Crochet_Bouquet_Slider.md", demo: "https://galerie-movento.vercel.app/loopwell/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/bouquet-ribbon-slider.mp4", tags: ["Self-Playing Bouquet Slider", "Knitted Ribbon Wrap", "Scroll-Gathered Finale"], gradient: "from-[#a63c51] via-[#f7d3d2] to-[#7568a2]" },
  { title: "Torvane — Big Wave Jet Ski Ride", category: "Hero Section", type: "Hero", file: "Torvane_Big_Wave_Jet_Ski_Ride.md", demo: "https://galerie-movento.vercel.app/torvane/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/big-wave-rider.mp4", tags: ["Playable 3D Jet Ski", "Endless Giant Waves", "Live Crew & Spot Menus"], gradient: "from-[#0b2f4a] via-[#1f9a94] to-[#f2c230]" },
  { title: "Auvane — 3D Hearing Aid Scroll Story", category: "E-commerce", type: "Landing", file: "Auvane_3D_Hearing_Aid_Scroll_Story.md", demo: "https://galerie-movento.vercel.app/auvane/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/auvane-hearing-aids.mp4", tags: ["Opening Charging Case", "Exploded Glowing Core", "Touch Control Hotspots"], gradient: "from-[#1c1413] via-[#e3c8b4] to-[#d5d1cf]" },
  { title: "Hovik — 3D Hypercar Dealership", category: "Landing Page", type: "Landing", file: "Hovik_3D_Hypercar_Dealership.md", demo: "https://galerie-movento.vercel.app/hovik/", preview: "https://movento.dev/prompt-assets/hovik/preview.mp4", tags: ["Gear Shift Car Slider", "Neon Tunnel Drive on Scroll", "Clickable 3D Showroom"], gradient: "from-[#08090b] via-[#ff6a24] to-[#12337e]" },
  { title: "Do Not Open — Android Behind the Glass", category: "Landing Page", type: "Landing", file: "Do_Not_Open_Android_Behind_The_Glass.md", demo: "https://galerie-movento.vercel.app/do-not-open/", preview: "https://movento.dev/prompt-assets/do-not-open/preview.mp4", tags: ["Cursor-Following 3D Android", "Foggy Glass You Can Wipe", "Hold-to-Shatter Pane"], gradient: "from-[#060507] via-[#ff4a2e] to-[#ffb54d]" },
  { title: "PLIP — Kids Raincoat Rail", category: "E-commerce", type: "Landing", file: "PLIP_Kids_Raincoat_Rail.md", demo: "https://galerie-movento.vercel.app/plip/", preview: "https://movento.dev/prompt-assets/plip/preview.mp4", tags: ["Swinging Hanger Rail", "Turning Coat Product View", "Add-to-Bag Size Picker"], gradient: "from-[#f4dccf] via-[#f2b630] to-[#f26b4f]" },
  { title: "NULLGRID — Holographic Forensics Console", category: "Landing Page", type: "Landing", file: "NULLGRID_Holographic_Forensics_Console.md", demo: "https://galerie-movento.vercel.app/nullgrid/", preview: "https://movento.dev/prompt-assets/nullgrid/preview.mp4", tags: ["Point-Cloud Holograms", "Live HUD Counters", "Glitch Case Switcher"], gradient: "from-[#050505] via-[#7fd6e8] to-[#ff4a2e]" },
  { title: "Noir & Co — Midnight Fudge Scroll Story", category: "E-commerce", type: "Landing", file: "Noir_Co_Midnight_Fudge_Scroll_Story.md", demo: "https://galerie-movento.vercel.app/noir-co/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/waffle-layer-scroll.mp4", tags: ["Scroll-Scrubbed Keyed Film", "Four-Section Slide Stack", "Frosted Ingredient Tags"], gradient: "from-[#EFDFCD] via-[#75272F] to-[#3A1D11]" },
  { title: "Arène Solstice — 3D Seat-Picking Ticketing", category: "Landing Page", type: "Landing", file: "Arene_Solstice_3D_Seat_Ticketing.md", demo: "https://galerie-movento.vercel.app/solstice-arena/", preview: "https://movento.dev/prompt-assets/solstice-arena/preview.mp4", tags: ["3D Arena Seat Picker", "Camera Fly-in", "QR Ticket Reveal"], gradient: "from-[#05060f] via-[#d81e5b] to-[#1f4fe0]" },
  { title: "Loophole — Draw-a-Loop Story", category: "Landing Page", type: "Landing", file: "Loophole_Draw_A_Loop_Story.md", demo: "https://galerie-movento.vercel.app/loophole/", preview: "https://movento.dev/prompt-assets/loophole/preview.mp4", tags: ["Draw-to-Enter Gate", "Hold-to-Continue Beats", "XP Reward Timeline"], gradient: "from-[#1c4839] via-[#8af0b8] to-[#b0121c]" },
  { title: "Noor Halvik — Laser Thread Portfolio", category: "Portfolio", type: "Landing", file: "Noor_Halvik_Laser_Thread_Portfolio.md", demo: "https://galerie-movento.vercel.app/halvik/", preview: "https://movento.dev/prompt-assets/halvik/preview.mp4", tags: ["Scroll-Scrubbed Laser Film", "Chapter Rail & Counter", "Glass Project Panels"], gradient: "from-[#0a0506] via-[#e0102a] to-[#1e5c3a]" },
  { title: "Axis / 02 — Controller Teardown", category: "E-commerce", type: "Landing", file: "Axis_02_Controller_Teardown.md", demo: "https://galerie-movento.vercel.app/axis-02/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/game-controller.mp4", tags: ["Scroll-Scrubbed Teardown Film", "Red Pulse Circuit Flight", "Eleven-Part Inspector"], gradient: "from-[#8a8a8c] via-[#d5161c] to-[#1b1b1c]" },
  { title: "Noccio — Peanut Butter Pasta Pour", category: "E-commerce", type: "Landing", file: "Noccio_Peanut_Butter_Pasta_Pour.md", demo: "https://galerie-movento.vercel.app/noccio/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/peanut-pasta.mp4", tags: ["Scroll-Scrubbed Pour", "Colour-Band Headlines", "Pop-Open Boxes"], gradient: "from-[#FDE9AE] via-[#9B1013] to-[#5E070B]" },
  { title: "KOKO — Coconut Water Crack Film", category: "E-commerce", type: "Hero", file: "Koko_Coconut_Water_Crack_Film.md", demo: "https://galerie-movento.vercel.app/koko/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/coconut-water.mp4", tags: ["Scroll Film", "Dual 16:9 / 9:16 Footage", "Scene Text Timing"], gradient: "from-[#ffffff] via-[#0b8f8a] to-[#06504d]" },
  { title: "Oat & Ember — Pour in Spirals", category: "E-commerce", type: "Landing", file: "Oat_Ember_Pour_In_Spirals.md", demo: "https://galerie-movento.vercel.app/oat-ember/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/coffee-spiral-scroll.mp4", tags: ["Spiral Splash Intro", "Chroma-Keyed Film", "3D Bag Carousel"], gradient: "from-[#F2ECE4] via-[#C9A27E] to-[#3B2719]" },
  { title: "Wildroot — Orchard Pie Scroll Story", category: "E-commerce", type: "Landing", file: "Wildroot_Orchard_Pie_Scroll.md", demo: "https://galerie-movento.vercel.app/wildroot/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/orchard-pie-scroll.mp4", tags: ["Chroma-Keyed Video", "Scroll Warp", "Rising Plum Section"], gradient: "from-[#FBE3CC] via-[#E8913A] to-[#5A2C4A]" },
  { title: "Salterne — Filled Chocolate Bar Build", category: "E-commerce", type: "Landing", file: "Salterne_Filled_Chocolate_Bar_Build.md", demo: "https://galerie-movento.vercel.app/salterne/", preview: "https://movento.dev/prompt-assets/salterne/preview.mp4", tags: ["Layered Bar Build", "Caramel Pour Scrub", "Snap on a Salt Slab"], gradient: "from-[#ece4d6] via-[#2d3f49] to-[#12181f]" },
  { title: "envoi — Letters Written in Flowers", category: "E-commerce", type: "Landing", file: "Envoi_Letters_Written_In_Flowers.md", demo: "https://galerie-movento.vercel.app/envoi/", preview: "https://movento.dev/prompt-assets/envoi/preview.mp4", tags: ["WebGL Petal Transitions", "Shake-to-Scatter Bouquet", "Six-Letter Slider"], gradient: "from-[#f3ede4] via-[#c0263a] to-[#1d2a5c]" },
  { title: "Tourist House — Island Villa Descent", category: "Landing Page", type: "Landing", file: "Tourist_House_Island_Villa_Descent.md", demo: "https://galerie-movento.vercel.app/tourist-house/", preview: "https://movento.dev/prompt-assets/tourist-house/preview.mp4", tags: ["Scroll-Scrubbed Villa Descent", "Walk-Through Great Room", "Range Calendar Booking"], gradient: "from-[#e9e4d6] via-[#2f4a45] to-[#0b0b0a]" },
  { title: "Long Pull — Ramen Bowl Builder", category: "E-commerce", type: "Landing", file: "Long_Pull_Ramen_Bowl_Builder.md", demo: "https://galerie-movento.vercel.app/long-pull/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/ramen-bar.mp4", tags: ["Scroll-Scrubbed Noodle Pull", "Live Bowl Builder", "Night Trike Delivery"], gradient: "from-[#f2ece1] via-[#e9693b] to-[#070418]" },
  { title: "Tidewake — Riviera Night Yacht Dive", category: "Landing Page", type: "Hero", file: "Tidewake_Riviera_Night_Yacht_Dive.md", demo: "https://galerie-movento.vercel.app/tidewake/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/yacht-charter.mp4", tags: ["Scroll-Scrubbed Aerial Dive", "Altitude Readout", "Night Riviera Film"], gradient: "from-[#f2ede4] via-[#1c2c4a] to-[#060b16]" },
  { title: "Maison Stack — Smash Burger Build", category: "E-commerce", type: "Landing", file: "Maison_Stack_Smash_Burger_Build.md", demo: "https://galerie-movento.vercel.app/maison-stack/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/smash-burger.mp4", tags: ["Scroll-Scrubbed Burger Film", "Pop-In Price Tags", "Live Cart Count"], gradient: "from-[#f2c230] via-[#6b3a1c] to-[#120b07]" },
  { title: "Nordhaven — Demolition to Tower Build", category: "Landing Page", type: "Landing", file: "Nordhaven_Demolition_To_Tower_Build.md", demo: "https://galerie-movento.vercel.app/nordhaven/", preview: "https://movento.dev/prompt-assets/nordhaven/preview.mp4", tags: ["Scroll-Scrubbed Build Film", "Word Behind the Tower", "Truck Brick Delivery"], gradient: "from-[#ebdfd0] via-[#5d6270] to-[#1a1f2b]" },
  { title: "Choux Choux — Sourdough Bake Film", category: "E-commerce", type: "Landing", file: "Choux_Choux_Sourdough_Bake_Film.md", demo: "https://galerie-movento.vercel.app/choux-choux/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/sourdough-loaf.mp4", tags: ["Scroll-Scrubbed Bake Film", "Floating Dough", "Wood-Fired Oven Finale"], gradient: "from-[#efe9e2] via-[#b98a4e] to-[#2a211c]" },
  { title: "Studioworks — Digital Archive Painted Sky", category: "Portfolio", type: "Landing", file: "Studioworks_Digital_Archive_Painted_Sky.md", demo: "https://galerie-movento.vercel.app/studioworks-archive/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(13).webp", tags: ["Baroque Painted Sky", "Flying Dove Sprites", "Rising Cloud Bank"], gradient: "from-[#f6ead9] via-[#8a2a1a] to-[#2a0605]" },
  { title: "Kumo Studio — Painted Anime Film", category: "Agency", type: "Landing", file: "Kumo_Studio_Painted_Anime_Film.md", demo: "https://galerie-movento.vercel.app/kumo-studio/", preview: "https://storage.getlayers.ai/templates/kumo-0d94304971.mp4", tags: ["Typewriter Sky Loader", "Scroll-Scrubbed Anime Film", "Film Reel Works"], gradient: "from-[#a9bde6] via-[#e9e2d4] to-[#b8862f]" },
  { title: "Maison Ardent — Curved 3D Lookbook", category: "E-commerce", type: "Landing", file: "Maison_Ardent_Curved_Lookbook.md", demo: "https://galerie-movento.vercel.app/maison-lookbook/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/maison-lookbook-tunnel.mp4", tags: ["WebGL Ring Wall", "Camera Tunnel Flight", "Striped Card Wipes"], gradient: "from-[#f2eee7] via-[#1c1915] to-[#060505]" },
  { title: "Halden — Altitude Home Photo / Wireframe", category: "Landing Page", type: "Hero", file: "Halden_Altitude_Home_Photo_Wireframe.md", demo: "https://galerie-movento.vercel.app/alpine-home/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/alpine-home.mp4", tags: ["Photo-to-Wireframe Swap", "Dual Frame Scrub", "Alpine Ridge House"], gradient: "from-[#e9e9e7] via-[#3a4048] to-[#101215]" },
  { title: "Heronfield — Home Builder Build Film", category: "Landing Page", type: "Landing", file: "Heronfield_Home_Builder_Build_Film.md", demo: "https://galerie-movento.vercel.app/heronfield/", preview: "https://movento.dev/prompt-assets/heronfield/preview.mp4", tags: ["Scroll-Scrubbed Build Film", "Stage Captions", "Waterfront Reservation"], gradient: "from-[#e6dac4] via-[#5d6459] to-[#121813]" },
  { title: "Copperline Gym — 3D Gym Fly-Through", category: "Landing Page", type: "Hero", file: "Copperline_Gym_Fly_Through.md", demo: "https://galerie-movento.vercel.app/copperline-gym/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/gym-flythrough.mp4", tags: ["Scroll Camera Flight", "Frame-Exact Scrub", "Glass Plan Cards"], gradient: "from-[#E8B48A] via-[#774424] to-[#150B04]" },
  { title: "Ovra — Pendant Lamp Section Snap", category: "E-commerce", type: "Landing", file: "Ovra_Pendant_Lamp_Section_Snap.md", demo: "https://galerie-movento.vercel.app/ovra-lamp/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/pendant-lamp.mp4", tags: ["Section Snap", "Strip-Masked Words", "Lamp Drop Intro"], gradient: "from-[#F2A688] via-[#F6F1EC] to-[#584838]" },
  { title: "Harlow & Sons — Barbershop Walk-In", category: "Landing Page", type: "Landing", file: "Harlow_Sons_Barbershop_Walk_In.md", demo: "https://galerie-movento.vercel.app/harlow-sons/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/barbershop-walk-in.mp4", tags: ["Scroll Walk-In Film", "Seamless Idle Loop", "Printing Receipts"], gradient: "from-[#D2A65A] via-[#433A2D] to-[#0F141E]" },
  { title: "Seoul Street — Drop Build Menu", category: "Landing Page", type: "Landing", file: "Seoul_Street_Drop_Build_Menu.md", demo: "https://galerie-movento.vercel.app/seoul-street/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/seoul-street-menu.mp4", tags: ["Dish Build Videos", "Section Stepper", "Sliding Tabs"], gradient: "from-[#b9803a] via-[#2e2c2b] to-[#0c0b0b]" },
  { title: "Red Tile Soda — Cherry Float Build", category: "E-commerce", type: "Landing", file: "Red_Tile_Soda_Cherry_Float.md", demo: "https://galerie-movento.vercel.app/red-tile-soda/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/cherry-float-build.mp4", tags: ["WebGL Chroma Key", "Scroll-Scrubbed Film", "Handwritten Notes"], gradient: "from-[#ecebec] via-[#8f5a54] to-[#612420]" },
  { title: "Nocturne — Cold Brew Can Slider", category: "E-commerce", type: "Hero", file: "Nocturne_Cold_Brew_Can_Slider.md", demo: "https://galerie-movento.vercel.app/nocturne/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/nocturne-brew-slider.mp4", tags: ["Motion-Smear Slider", "Entrance Clips", "Fly-to-Cart"], gradient: "from-[#cf9e61] via-[#0a0500] to-[#04070e]" },
  { title: "Halden Peaks — Alpine Tower Elevator Ride", category: "Landing Page", type: "Hero", file: "Halden_Peaks_Alpine_Tower_Ride.md", demo: "https://galerie-movento.vercel.app/halden-peaks/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/alpine-tower-ride.mp4", tags: ["Scroll Camera Flight", "Floor Counter", "Scene Tags"], gradient: "from-[#b9acd8] via-[#294477] to-[#1d2f57]" },
  { title: "Morello House — Cherry Chocolate Scroll Story", category: "E-commerce", type: "Landing", file: "Morello_House_Cherry_Chocolate_Scroll.md", demo: "https://galerie-movento.vercel.app/morello-house/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/morello-cherry-scroll-v2.mp4", tags: ["WebGL Chroma Key", "Pinned Product", "Stepped Scenes"], gradient: "from-[#F2E8DA] via-[#8E2A2C] to-[#1A0807]" },
  { title: "Ember & Bun — Smash Burger Scroll Story", category: "Landing Page", type: "Landing", file: "Ember_Bun_Smash_Burger_Scroll.md", demo: "https://galerie-movento.vercel.app/ember-bun/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/burger-stack.mp4", tags: ["Scroll-Scrubbed Film", "Exploded Layers", "Line-up Landing"], gradient: "from-[#E3B23C] via-[#3a2a14] to-[#110E09]" },
  { title: "Leaf / Still — Stone Mill Matcha Film", category: "E-commerce", type: "Landing", file: "Leaf_Still_Stone_Mill_Matcha.md", demo: "https://galerie-movento.vercel.app/leaf-still/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/stone-mill-matcha.mp4", tags: ["Pinned Scroll Film", "Explode Word", "Shop Dissolve"], gradient: "from-[#FAF6F3] via-[#98A648] to-[#1A2817]" },
  { title: "Redline Works — Motorsport Vortex Hero", category: "Portfolio", type: "Hero", file: "Redline_Works_Motorsport_Vortex.md", demo: "https://galerie-movento.vercel.app/redline-works/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/redline-vortex.mp4", tags: ["Three.js Spiral", "Scroll Pinned", "Card Flight"], gradient: "from-[#D01C35] via-[#3a0d12] to-[#0d0809]" },
  { title: "Kumo — Spinning Matcha Latte Scroll", category: "E-commerce", type: "Landing", file: "Kumo_Matcha_Latte_Scroll.md", demo: "https://galerie-movento.vercel.app/kumo/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/kumo-latte-scroll.mp4", tags: ["Three.js GLB", "Scroll Poses", "Ribbon Marquee"], gradient: "from-[#FFDEE7] via-[#F4A3B8] to-[#4A1B2C]" },
  { title: "Moo-Moo — Oat Milk Carton Wheel", category: "E-commerce", type: "Landing", file: "Moo_Moo_Oat_Milk_Carton.md", demo: "https://galerie-movento.vercel.app/moo-moo/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/moo-moo-oat-milk.mp4", tags: ["Three.js Carton", "GSAP Wheel", "Rainbow Intro"], gradient: "from-[#FBE3A0] via-[#5B93BA] to-[#1E2A3A]" },
  { title: "FIGGO — Vinyl Street Figures", category: "E-commerce", type: "Hero", file: "Figgo_Vinyl_Street_Figures.md", demo: "https://galerie-movento.vercel.app/figgo/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/figgo-vinyl-crowd.mp4", tags: ["360° Turntable", "Colour Flood", "Split-Flap Word"], gradient: "from-[#F2479B] via-[#F03700] to-[#111111]" },
  { title: "LUMÉ — Jasmine Hand Cream Scroll Film", category: "E-commerce", type: "Landing", file: "Lume_Jasmine_Hand_Cream_Scroll.md", demo: "https://galerie-movento.vercel.app/lume/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/jasmine-cream-scroll-v2.mp4", tags: ["Scroll-Scrubbed Video", "WebCodecs Frames", "Chapter Reveals"], gradient: "from-[#FAF9F6] via-[#E6E2DD] to-[#2B2622]" },
  { title: "Chaverse — Japanese Tea House Ink Slider", category: "Landing Page", type: "Landing", file: "Chaverse_Japanese_Tea_House.md", demo: "https://galerie-movento.vercel.app/chaverse/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/chaverse-teahouse-walk-v2.mp4", tags: ["Video Walk-in", "Ink Sweep Slider", "Canvas Petals"], gradient: "from-[#e0b860] via-[#7a1c1a] to-[#140b09]" },
  { title: "Noème — Perfume Pour Hero", category: "E-commerce", type: "Hero", file: "Perfume_Pour_Noeme_Crystal_Bottle.md", demo: "https://galerie-movento.vercel.app/noeme/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/perfume-pour.mp4", tags: ["Video Pour", "WebGL Recolour", "Variant Switcher"], gradient: "from-[#f3cfd2] via-[#b9707f] to-[#3d0f2e]" },
  { title: "Northline Migration — Snow Geese Scroll Story", category: "Landing Page", type: "Landing", file: "Northline_Migration_Snow_Geese.md", demo: "https://galerie-movento.vercel.app/northline/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/sky-creatures-descent.mp4", tags: ["Three.js", "Scroll Camera", "Shader Transitions"], gradient: "from-[#5d585b] via-[#2b292c] to-[#0e0d0f]" },
  { title: "Nightward — Calm Defence Security Landing", category: "SaaS", type: "Landing", file: "Nightward_Calm_Defence_Landing.md", demo: "https://galerie-movento.vercel.app/nightward/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/soft-shield-security-stack.mp4", tags: ["Video Loop", "WebGL Icons", "Marquee"], gradient: "from-[#a9a5f3] via-[#3a3470] to-[#100c20]" },
  { title: "VANTA R — Sports Car Configurator", category: "E-commerce", type: "Page", file: "Vanta_R_Car_Configurator.md", demo: "https://galerie-movento.vercel.app/vanta-r/", preview: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261205_062437_2a8444f8-f6f6-4207-8a98-89a8abfe8f20.png", tags: ["Car Configurator", "Circle Reveal", "Canvas"], gradient: "from-[#8c1526] via-[#2b1017] to-[#080606]" },
  // Display order is by git add date (see availablePrompts), newest first;
  // this array's order only breaks ties. New entries still go at the top.
  // `pinned` overrides all of it and leads the gallery — for the prompts worth
  // showing first whether or not they carry a demo link. Drop the flag once
  // they are no longer the thing to open on.
  // Published with Ciao Energy's agreement; its assets are served from the
  // azoklearn/ciao-energy-site repository through jsDelivr. The preview is the
  // screenshot first shown on the private test card, before the prompt
  // existed — a still on purpose (a clip here lagged), so `lead` is what puts
  // it first.
  { title: "Ciao Energy — 3D Can Carousel", category: "E-commerce", type: "Landing", file: "Ciao_Energy_3D_Can_Carousel.md", demo: "https://www.ciaoenergy.com/", pinned: true, lead: true, preview: "https://res.cloudinary.com/rkke23vr/image/upload/v1793821572/Capture_d_e%CC%81cran_2026-11-04_a%CC%80_20.44.41.png", tags: ["Three.js", "Scroll Camera", "3D Cans"], gradient: "from-[#9089D3] via-[#3D2B68] to-[#000000]" },
  // Fictional placeholder, visible only to the team address (onlyFor): not in
  // the public gallery or any count.
  { title: "GTA 6 — Vice Coast Teaser", category: "Hero Section", type: "Hero", file: "GTA_6_Vice_Teaser_Hero.md", pinned: true, onlyFor: "teammoventoino1@gmail.com", preview: "https://res.cloudinary.com/klc0oxsz/image/upload/v1795056214/Capture_d_e%CC%81cran_2026-11-19_a%CC%80_03.41.46.png", tags: ["Synthwave Sun", "Parallax", "Fan Concept"], gradient: "from-[#ff2e88] via-[#ff8a3d] to-[#0b0614]" },
  { title: "Savarra — Safari Lodge Slat Renderer", category: "Landing Page", type: "Landing", file: "Savarra_Safari_Lodge_Slat_Renderer.md", demo: "https://galerie-movento.vercel.app/savarra/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/line-scan-retreat.mp4", tags: ["WebGL Slats", "Scroll Dolly", "GSAP + Lenis"], gradient: "from-[#c09272] via-[#6d4638] to-[#120c07]" },
  { title: "Record Wall — Pull-Out Vinyl Shelf", category: "Landing Page", type: "Landing", file: "Record_Wall_Vinyl_Shelf.md", demo: "https://galerie-movento.vercel.app/record-wall/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/record-wall.mp4", tags: ["Vinyl Shelf", "Unfolding Sleeve", "Web Audio"], gradient: "from-[#f2d312] via-[#e9e9ec] to-[#17181c]" },
  { title: "Finance Hand — 3D Device Hero", category: "SaaS", type: "Landing", file: "Finance_Hand_3D_Hero.md", demo: "https://galerie-movento.vercel.app/finance-hand/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/finance-hand.mp4", tags: ["Cursor-Turned Video", "Green-Screen Key", "Tilt Cards"], gradient: "from-[#e4e0d1] via-[#7b3237] to-[#2e1816]" },
  { title: "Sky Tear — Torn Paper CRM", category: "SaaS", type: "Landing", file: "Sky_Tear_Torn_Paper_CRM.md", demo: "https://galerie-movento.vercel.app/sky-tear/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/sky-tear.mp4", tags: ["WebGL Paper Tear", "Cursor Rips", "Feature Tabs"], gradient: "from-[#2b8bf2] via-[#bdbdbd] to-[#14161c]" },
  { title: "Pearl Tea — Boba Cup Pour", category: "E-commerce", type: "Landing", file: "Pearl_Tea_Boba_Pour.md", demo: "https://galerie-movento.vercel.app/pearl-tea/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/pearl-tea-v2.mp4", tags: ["Three.js Cup", "Liquid Wipe", "Topping Physics"], gradient: "from-[#D9A066] via-[#AF97CB] to-[#1B0B04]" },
  { title: "Halden — Glowing Stoneware Gallery", category: "E-commerce", type: "Landing", file: "Halden_Glowing_Stoneware_Gallery.md", demo: "https://galerie-movento.vercel.app/halden/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/glow-object-gallery.mp4", tags: ["WebGL Turntable", "Drag Gallery", "Depth Parallax"], gradient: "from-[#e0a149] via-[#3a2a1f] to-[#0b0a09]" },
  { title: "LITHO — Particle Architecture Morph", category: "Agency", type: "Landing", file: "Litho_Particle_Architecture.md", demo: "https://galerie-movento.vercel.app/litho/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/litho-particle-scroll.mp4", tags: ["60k Particles", "Shape Morph", "GSAP SplitText"], gradient: "from-[#d9b892] via-[#c47a52] to-[#120f0b]" },
  { title: "Qasr — Lantern Arcade Hero", category: "Hero Section", type: "Hero", file: "Qasr_Lantern_Arcade_Hero.md", demo: "https://galerie-movento.vercel.app/qasr/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/qasr-lantern-arcade.mp4", tags: ["Lantern Reveal", "Layer Parallax", "Cursor Mask"], gradient: "from-[#c98aa0] via-[#3b2a4a] to-[#0d0b14]" },
  { title: "Helio & Co — Glass Hot Sauce Bottle", category: "E-commerce", type: "Landing", file: "Helio_Hot_Sauce_Glass_Bottle.md", demo: "https://galerie-movento.vercel.app/helio/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/pinned-bottle-warp.mp4", tags: ["Three.js Glass", "Refraction", "Liquid Wipe"], gradient: "from-[#e6c254] via-[#f06414] to-[#14120b]" },
  { title: "Lumen & Wick — Forming Candle", category: "E-commerce", type: "Landing", file: "Lumen_Wick_Forming_Candle.md", demo: "https://galerie-movento.vercel.app/lumen-wick/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/lumen-wick-forming.mp4", tags: ["Particle Video", "Rising Panel", "Lenis Scroll"], gradient: "from-[#f3e7d5] via-[#e3a04a] to-[#181616]" },
  { title: "Deepfrost — Arctic Cabin Walkthrough", category: "Landing Page", type: "Landing", file: "Deepfrost_Arctic_Cabin_Walkthrough.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/deepfrost-hero.mp4", tags: ["Frame Scrub", "Camera Walk", "Masked Title"], gradient: "from-[#a9bedb] via-[#2b3e62] to-[#0b1220]" },
  { title: "OMBRY — 3D Ring of Prints Portfolio", category: "Portfolio", type: "Landing", file: "Ombry_Print_Ring_Portfolio.md", demo: "https://galerie-movento.vercel.app/ombry/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/ombry-print-ring.mp4", tags: ["WebGL2 Ring", "Paper Physics", "Ink-Soak Transition"], gradient: "from-[#fcf7fc] via-[#8a6689] to-[#4a1448]" },
  { title: "Gelato Lab — Marble Flavour Carousel", category: "Hero Section", type: "Hero", file: "Gelato_Lab_Flavour_Carousel.md", demo: "https://galerie-movento.vercel.app/gelato-lab/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/gelato-lab-recording.mp4", tags: ["Auto Carousel", "Colour Crossfade", "Flat-Lay"], gradient: "from-[#9C8FD0] via-[#E8A0B4] to-[#F5D4BA]" },
  { title: "Embers Foundry — Two-State Courtyard Gate", category: "Landing Page", type: "Landing", file: "Embers_Foundry_Two_State_Gate.md", demo: "https://galerie-movento.vercel.app/embers-foundry/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/sanctum-gate-scroll.mp4", tags: ["Camera Scrub", "Masked Text", "Two-State Scroll"], gradient: "from-[#C5794B] via-[#5D3827] to-[#121110]" },
  { title: "SUNFIZZ — Fruit Soda Bottle Story", category: "E-commerce", type: "Landing", file: "Sunfizz_Soda_Bottle_Story.md", demo: "https://galerie-movento.vercel.app/sunfizz/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/sunfizz-soda-bottle-story.mp4", tags: ["Three.js Bottles", "Drag Carousel", "Back-Label Story"], gradient: "from-[#FCD9C8] via-[#E25B45] to-[#4A1E17]" },
  { title: "Reshoot — AI Beauty Photography", category: "AI / SaaS", type: "Landing", file: "Reshoot_AI_Beauty_Photography.md", demo: "https://galerie-movento.vercel.app/reshoot/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/reshoot-landing.mp4", tags: ["Orbiting Photo Ring", "Preloader", "Pinned 3D Steps"], gradient: "from-[#f9f0f5] via-[#cbb6ea] to-[#3a1d43]" },
  { title: "Pente Fino — Barbershop Under One Spotlight", category: "Landing Page", type: "Landing", file: "Pente_Fino_Barbershop_Spotlight.md", pinned: true, preview: "https://res.cloudinary.com/ce2yatay/video/upload/pente-fino/preview.mp4", tags: ["Barbershop", "Mirror Lights", "Pinned Hero Dissolve"], gradient: "from-[#e9e7e3] via-[#8a8884] to-[#0a0a0a]" },
  { title: "Capiá — Burger Joint, Torn-Paper Menu", category: "Landing Page", type: "Landing", file: "Capia_Burger_Torn_Paper_Menu.md", pinned: true, preview: "https://res.cloudinary.com/ce2yatay/video/upload/capia/preview.mp4", tags: ["Restaurant", "Exploded Menu Picker", "Torn Paper Edges"], gradient: "from-[#f9b21c] via-[#de3a26] to-[#171310]" },
  { title: "Crimson Rite — Tattoo Studio in Five Scenes", category: "Landing Page", type: "Landing", file: "Crimson_Rite_Tattoo_Scenes.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/crimson-rite.mp4", tags: ["Tattoo Studio", "Word Behind Statue", "Scroll Scenes"], gradient: "from-[#b21e1a] via-[#560e0a] to-[#050303]" },
  { title: "Rastro — Night Test Drive", category: "Automotive", type: "Landing", file: "Rastro_Night_Test_Drive.md", pinned: true, preview: "https://res.cloudinary.com/ce2yatay/video/upload/rastro/preview.mp4", tags: ["Scroll Film", "Tachometer Needle", "Road Drawing"], gradient: "from-[#f5190f] via-[#3a0a08] to-[#0b0b0c]" },
  { title: "Vaultline — Crystal in a Glass Cube", category: "Fintech", type: "Landing", file: "Vaultline_Crystal_Cube_Scroll.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/crystal-scroll.mp4", tags: ["CSS 3D Cube", "Water Caustics", "Dotted Terrain"], gradient: "from-[#f2f2f4] via-[#cdc8f6] to-[#060607]" },
  { title: "Keel — Chrome Pear Scroll Film", category: "Agency", type: "Landing", file: "Keel_Chrome_Pear_Scroll_Film.md", demo: "https://galerie-movento.vercel.app/keel/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/keel-landing.mp4", tags: ["Scroll Film", "Pixel Dissolve", "Chrome Clouds"], gradient: "from-[#3d69c4] via-[#76a3e2] to-[#07080c]" },
  { title: "Uvra — Scroll-Scrubbed Harvest Film", category: "Landing Page", type: "Landing", file: "Uvra_Scroll_Harvest_Film.md", pinned: true, preview: "https://www.profitizebuild.com/media/7f57314f-1772-4e8f-a25f-1dabac20f9b7/en/previa-card-d73bdc1d.mp4", tags: ["Scroll Film", "Canvas Frame Sequence", "Chapter Nav"], gradient: "from-[#f5efe8] via-[#ecd9e3] to-[#0b0705]" },
  { title: "Kromo Photography — Seven Scroll Scenes", category: "Portfolio", type: "Landing", file: "Kromo_Photography_Scroll_Scenes.md", pinned: true, preview: "https://res.cloudinary.com/ce2yatay/video/upload/kromo/preview.mp4", tags: ["Lens Zoom Intro", "Sideways Gallery", "Slanted Wipes"], gradient: "from-[#e3ddd5] via-[#e8200f] to-[#0e0d0d]" },
  { title: "Lumen & Co. — Podcast Growth Studio", category: "Agency", type: "Landing", file: "Lumen_Co_Podcast_Studio.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/lumen-podcast-landing.mp4", tags: ["3D Stat Block", "Cover Fly-through", "Drawn Route"], gradient: "from-[#f2f3f9] via-[#2644ea] to-[#0b1119]" },
  { title: "VEKTOR LAB — Curved WebGL Gallery", category: "Portfolio", type: "Landing", file: "Vektor_Lab_Curved_Gallery.md", demo: "https://galerie-movento.vercel.app/vektor-lab/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/vektor-lab-gallery.mp4", tags: ["Glass Refraction", "Smile Strip", "Code Scramble"], gradient: "from-[#c9b8ff] via-[#5a6bd6] to-[#0f0e14]" },
  { title: "Folio Room — 3D Book Orbit", category: "E-commerce", type: "Hero", file: "Folio_Room_Book_Orbit.md", demo: "https://galerie-movento.vercel.app/folio-room/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/folio-room-library.mp4", tags: ["CSS 3D Books", "Spring Physics", "Drag & Throw"], gradient: "from-[#f4f1ea] via-[#f26b1d] to-[#141414]" },
  { title: "MONS — Unmask Trail Hero", category: "E-commerce", type: "Hero", file: "Mons_Unmask_Trail_Hero.md", demo: "https://galerie-movento.vercel.app/mons/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/mons-unmask-hero.mp4", tags: ["WebGL Reveal", "Magnetic Parallax", "Glitch Loader"], gradient: "from-[#E6E8EA] via-[#E0313F] to-[#111012]" },
  { title: "Logios — Dithered Marble Bust", category: "Hero Section", type: "Hero", file: "Logios_Dithered_Bust_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/logios-hero.mp4", tags: ["WebGL Dither", "Sprite Turntable", "Pointer Wake"], gradient: "from-[#EFE6D5] via-[#962614] to-[#3a0d06]" },
  { title: "Avelon Drive — Scroll Film Car Rental", category: "Landing Page", type: "Landing", file: "Avelon_Drive_Scroll_Film.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/avelon-drive-landing.mp4", tags: ["Frame Sequence", "GSAP ScrollTrigger", "Fleet Carousel"], gradient: "from-[#f2f2f2] via-[#8e8e8e] to-[#000000]" },
  { title: "Sunbrew — Kombucha Bottle Wheel", category: "E-commerce", type: "Landing", file: "Sunbrew_Bottle_Wheel.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/sunbrew-bottle-arc.mp4", tags: ["Bottle Wheel", "Shared Element", "Drag Gallery"], gradient: "from-[#fcf8ed] via-[#ffd04a] to-[#ce4e17]" },
  { title: "Verane — Invest in Skyline", category: "Landing Page", type: "Landing", file: "Verane_Invest_In_Skyline.md", demo: "https://galerie-movento.vercel.app/verane/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/skyline-window-estate.mp4", tags: ["Window Pull-back", "Chroma Key", "Property Cards"], gradient: "from-[#e3a0b4] via-[#6372c8] to-[#151f3f]" },
  { title: "KYNE AERO.VISION — Chrome Sunglasses", category: "E-commerce", type: "Landing", file: "Kyne_Aero_Vision_Sunglasses.md", demo: "https://galerie-movento.vercel.app/kyne/", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/kyne-vision-hero.mp4", tags: ["Chroma Key", "Scene Transitions", "Bubble Morph"], gradient: "from-[#c6ff3d] via-[#3a3a46] to-[#000000]" },
  { title: "UNIT/0 — Robot-Eye ASCII Loader", category: "Agency", type: "Hero", file: "Unit0_Robot_Eye_Loader.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/unit0-eye-loader.mp4", tags: ["ASCII Canvas", "Pixel Dissolve", "Magazine Covers"], gradient: "from-[#f3ead8] via-[#ff8f5a] to-[#0c0907]" },
  { title: "Tidewell — Tides in Motion", category: "Agency", type: "Landing", file: "Tidewell_Tides_In_Motion.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/tides-in-motion.mp4", tags: ["Pixel Icons", "Card Wheel", "Scroll Story"], gradient: "from-[#EFCEBE] via-[#C0C9D9] to-[#12141B]" },
  { title: "Stride — Travelling 3D Protein Bar", category: "E-commerce", type: "Landing", file: "Stride_Protein_Bar_3D_Traveller.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/protein-bars.mp4", tags: ["Three.js", "3D Wrapper", "Scroll Journey"], gradient: "from-[#ab9ac4] via-[#d396a7] to-[#191a1e]" },
  { title: "Blendy — Smoothie Flavour Slider", category: "E-commerce", type: "Hero", file: "Blendy_Smoothie_Flavour_Slider.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/blendy-smoothie-slider.mp4", tags: ["Panel Wipe", "Parallax", "Product Slider"], gradient: "from-[#C2B0DC] via-[#B4D58A] to-[#F2AFC0]" },
  { title: "KV Freight — Rotating Globe", category: "Landing Page", type: "Landing", file: "KV_Freight_Globe_Landing.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/kv-globe-freight.mp4", tags: ["Dotted Globe", "Horizon Glow", "Scrubbed Video"], gradient: "from-[#eef2ff] via-[#2f63ff] to-[#111111]" },
  { title: "Harborlux — Claim Your Summit", category: "Hero Section", type: "Hero", file: "Harborlux_Claim_Your_Summit.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/harborlux-hero.mp4", tags: ["Door Reveal", "Layer Parallax", "Rain Loop"], gradient: "from-[#F2B8C0] via-[#3a2a6e] to-[#0D0A22]" },
  { title: "Letterbloom — Poppy Type Garden", category: "Component", type: "Page", file: "Letterbloom_Poppy_Type_Garden.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/letterbloom-poppy.mp4", tags: ["Generative Type", "Canvas", "Poster Export"], gradient: "from-[#D9603A] via-[#A8A08A] to-[#1C1C1B]" },
  { title: "Krung Travel — Welcome to Bangkok", category: "Landing Page", type: "Landing", file: "Krung_Travel_Bangkok.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/bangkok-travel-hero.mp4", tags: ["Misty Wipe", "Cloud Layers", "Shared Element"], gradient: "from-[#f7d9c6] via-[#f39419] to-[#5c5156]" },
  { title: "Night ’26 Shell — Shop the Look", category: "E-commerce", type: "Section", file: "Night_26_Shell_Runway_Look.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/runway-look-hero.mp4", tags: ["Depth Carousel", "Skeleton Swap", "Add to Bag"], gradient: "from-[#1f4dff] via-[#1b1d21] to-[#0d0e10]" },
  { title: "Noa Ellsworth — 66,000 Dots", category: "Portfolio", type: "Hero", file: "Noa_Ellsworth_Point_Cloud_Portrait.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/noa-made-of-dots.mp4", tags: ["Point Cloud", "Three.js", "Cursor Light"], gradient: "from-[#c9d4b8] via-[#7fa8a3] to-[#0f110d]" },
  { title: "Glyph Animals — ASCII New Tab", category: "Component", type: "Page", file: "Glyph_Animals_New_Tab.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/glyph-animals.mp4", tags: ["ASCII Canvas", "Liquid Glass", "Live Tweaks"], gradient: "from-[#7aa2ff] via-[#e8a27c] to-[#06070c]" },
  { title: "Poke Pal — Build Your Bowl", category: "E-commerce", type: "Landing", file: "Poke_Pal_Build_Your_Bowl.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/poke-pal-hero.mp4", tags: ["Drag & Drop", "Glove Cursor", "Sauce Drawing"], gradient: "from-[#f2766a] via-[#d5efec] to-[#0d6a6e]" },
  { title: "OVRA — Every Workout", category: "E-commerce", type: "Landing", file: "Ovra_Every_Workout.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/ovra-full.mp4", tags: ["Strip Reveal", "Stencil Type", "Marquee Card"], gradient: "from-[#E4D0EA] via-[#CDB4D6] to-[#26132A]" },
  { title: "Glaze — Crafted for Motion", category: "SaaS", type: "Landing", file: "Glaze_Crafted_For_Motion.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/glaze-motion.mp4", tags: ["3D Keychain", "Physics", "Timeline FLIP"], gradient: "from-[#dbe3ee] via-[#ff5512] to-[#12151b]" },
  { title: "Nectarline — Crystal Koi Studio", category: "AI / SaaS", type: "Landing", file: "Nectarline_Koi_Supply_Studio.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/nectarline-landing.mp4", tags: ["3D Koi", "Ripple Lens", "Dashboard"], gradient: "from-[#6f78ff] via-[#160c40] to-[#0d0830]" },
  { title: "Foldwild — Paper Craft Studio", category: "Portfolio", type: "Landing", file: "Foldwild_Paper_Craft_Studio.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/foldwild-tour-b.mp4", tags: ["Slider Morph", "Intro Film", "Paper 3D"], gradient: "from-[#F7C6B2] via-[#B7D3F3] to-[#BEE5D3]" },
  { title: "Kolibrie — Golden Hour Studio", category: "Agency", type: "Landing", file: "Kolibrie_Studio_Golden_Hour.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/kolibrie-landing.mp4", tags: ["3D Card Stack", "Cursor Card", "Scroll Theme"], gradient: "from-[#faf3e4] via-[#ef4a23] to-[#141110]" },
  { title: "LUNE — Bag Slots Story", category: "Social", type: "Story", file: "Lune_Bag_Slots_Story.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/bag-slots-hero.mp4", tags: ["Slot Reels", "Frame Scrub", "Packshot"], gradient: "from-[#d4d5d3] via-[#b9a8ef] to-[#16161a]" },
  { title: "Main Character Mode — Life-Sim Post", category: "Social", type: "Post", file: "Main_Character_Mode_Life_Sim.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/main-character-hero.mp4", tags: ["Pie Menu", "Spinning Gem", "Game UI"], gradient: "from-[#3f8fd8] via-[#7ad14a] to-[#1f3f8f]" },
  { title: "Haldoren — Laptop Dive Portfolio", category: "Portfolio", type: "Hero", file: "Haldoren_Laptop_Dive_Portfolio.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/laptop-portfolio.mp4", tags: ["Scroll Dive", "Video Scrub", "Lanyard Badge"], gradient: "from-[#cfeee0] via-[#1a5a40] to-[#0b2f20]" },
  { title: "NOWHERE® — Stay Out of the Loop", category: "E-commerce", type: "Landing", file: "Nowhere_Circle_Lookbook.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/look-circle-hero.mp4", tags: ["Spring Ring", "FLIP Focus", "Receipt Slip"], gradient: "from-[#ffffff] via-[#ececec] to-[#000000]" },
  { title: "Mossline — Floating Moss Island", category: "Landing Page", type: "Landing", file: "Mossline_Floating_Island_Scroll.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/mossline-hero.mp4", tags: ["Video Scrub", "Fly-In", "Hotspots"], gradient: "from-[#e7ebe8] via-[#c6f35c] to-[#10291a]" },
  { title: "VirtualFit — Spatial Try-On Arc", category: "E-commerce", type: "Hero", file: "VirtualFit_Spatial_TryOn_Arc.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/virtualfit-arc-hero.mp4", tags: ["Spatial UI", "Glass Arc", "Scan Reveal"], gradient: "from-[#f4f1ea] via-[#c9c2b6] to-[#2b2724]" },
  { title: "Leon Vasari — Curved VHS Archive", category: "Portfolio", type: "Landing", file: "Leon_Vasari_Curved_VHS_Archive.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/vhs-arc-hero.mp4", tags: ["Curved Arc", "Timeline", "Ink Reveal"], gradient: "from-[#ECE8E0] via-[#1F3FB0] to-[#141414]" },
  { title: "Found — Curiosity Cabinet Spider", category: "Portfolio", type: "Landing", file: "Found_Curiosity_Cabinet_Spider.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/found-spider.mp4", tags: ["Canvas 2D", "Verlet Silk", "IK Legs"], gradient: "from-[#dfe4ff] via-[#1129e2] to-[#05081f]" },
  { title: "Petalyx — Cherry Blossom SaaS", category: "SaaS", type: "Landing", file: "Petalyx_Cherry_Blossom_SaaS.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/petalyx-nature-landing.mp4", tags: ["GSAP", "Lenis", "Watercolor"], gradient: "from-[#e7efcf] via-[#b4cd52] to-[#121410]" },
  { title: "Fennec — 3D Fox Workflow Hero", category: "Hero Section", type: "Hero", file: "Fennec_3D_Fox_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/autumn-fox-hero.mp4", tags: ["Three.js", "GLB Model", "Video BG"], gradient: "from-[#f4ece4] via-[#e8742a] to-[#1a1410]" },
  { title: "Folio — Rising Books Hero", category: "Hero Section", type: "Hero", file: "Folio_3D_Bookshelf_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/folio-books-hero.mp4", tags: ["Three.js", "3D Books", "Spring Wave"], gradient: "from-[#efe7d6] via-[#b8a58a] to-[#000000]" },
  { title: "halo — Glass Prism P3 Kit", category: "Hero Section", type: "Hero", file: "Halo_P3_Prism_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/sweifsArea.mp4", tags: ["Three.js", "Glass Prism", "Refraction"], gradient: "from-[#9fe8ff] via-[#b084ff] to-[#151517]" },
  { title: "Nova Agent — Thinking Machines", category: "AI / SaaS", type: "Landing", file: "Nova_Agent_3D_Robot_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/nova-agent-hero.mp4", tags: ["Three.js", "3D Robot", "Scroll Camera"], gradient: "from-[#efece6] via-[#ff3d8b] to-[#141414]" },
  { title: "Halden — Port AI Bowl Glow", category: "SaaS", type: "Landing", file: "Halden_Port_Bowl_Glow_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/halden-port-hero.mp4", tags: ["Canvas Glow", "Letter Reveal", "Scroll Pin"], gradient: "from-[#ffffff] via-[#8fd5f1] to-[#0b1d3a]" },
  { title: "Maison Vell — Runway Depth Lookbook", category: "E-commerce", type: "Landing", file: "Maison_Vell_Runway_Lookbook.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/vell-lookbook.mp4", tags: ["Depth Line", "Sprite Crop", "Drag Scroll"], gradient: "from-[#f1f5fa] via-[#a4adb8] to-[#16191f]" },
  { title: "Lumen Roof — Morning / Night Fog", category: "Landing Page", type: "Landing", file: "Lumen_Roof_Fog_Toggle_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/lumen-roof-hero.mp4", tags: ["WebGL Fog", "Day / Night", "Image Swap"], gradient: "from-[#f7f8dc] via-[#6d8f2a] to-[#0b1426]" },
  { title: "Saltwake — Pirate Two-Scene Hero", category: "Landing Page", type: "Landing", file: "Saltwake_Pirate_Two_Scene_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/saltwake-pirate-hero.mp4", tags: ["SVG Waves", "Scene Change", "Game Art"], gradient: "from-[#e6e0cf] via-[#d3cebe] to-[#16130e]" },
  { title: "Hollowmere — A Night of Lanterns", category: "Landing Page", type: "Landing", file: "Hollowmere_Halloween_Descent.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/hollowmere-halloween.mp4", tags: ["Scroll Descent", "Canvas Falls", "Halloween"], gradient: "from-[#AAEBFF] via-[#FF9A3C] to-[#110A2A]" },
  { title: "Redline — Mars Trips 3D Hero", category: "Landing Page", type: "Landing", file: "Redline_Mars_Three_Step_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/redline-mars-hero.mp4", tags: ["Three.js", "Planet Shader", "Three Step"], gradient: "from-[#d0591f] via-[#e8283c] to-[#2a0d04]" },
  { title: "Mina — 3D Creator Living Portrait", category: "Portfolio", type: "Landing", file: "Mina_3D_Creator_Living_Portrait.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/living-portrait-hero.mp4", tags: ["WebGL", "Living Portrait", "Framer Motion"], gradient: "from-[#D7E2EA] via-[#B600A8] to-[#0C0C0C]" },
  { title: "Leon Vasari — VHS Filmography Shelf", category: "Portfolio", type: "Landing", file: "Leon_Vasari_VHS_Filmography_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/vasari-vhs-hero.mp4", tags: ["3D Shelf", "Custom Cursor", "Ink Reveal"], gradient: "from-[#EDEBE6] via-[#1F3FB0] to-[#141414]" },
  { title: "Oda Nobunaga — Unifiers of Japan", category: "Landing Page", type: "Landing", file: "Oda_Nobunaga_Unifiers_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/oda-nobunaga-hero.mp4", tags: ["WebGL", "Scroll Build", "Editorial"], gradient: "from-[#FAF3E9] via-[#E40038] to-[#201408]" },
  { title: "Orvante — Monochrome Branding Agency", category: "Agency", type: "Landing", file: "Orvante_Branding_Agency.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/orvante-agency.mp4", tags: ["Editorial", "Monochrome", "Scroll Fill"], gradient: "from-[#dadada] via-[#6f6f6f] to-[#000000]" },
  { title: "NORVA — Night City Staffing Hero", category: "SaaS", type: "Hero", file: "Norva_Night_City_Staffing_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/norva-staffing-hero.mp4", tags: ["Scroll Scrub", "Isometric 3D", "Video"], gradient: "from-[#c6ff2e] via-[#3fd8ff] to-[#0f1626]" },
  { title: "Wild — Pill Reveal Hero", category: "Landing Page", type: "Hero", file: "Wild_Pill_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/wild-pill-hero.mp4", tags: ["Reveal", "Travel", "Video"], gradient: "from-[#ffffff] via-[#a9a9a6] to-[#1b1b1b]" },
  { title: "Logistics — Aerial Climb Scroll Hero", category: "Landing Page", type: "Hero", file: "Freight_Scroll_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/logistics-freight-hero.mp4", tags: ["Scroll Scrub", "Aerial", "Logistics"], gradient: "from-[#F7F5EF] via-[#8f8b8a] to-[#0a0b0c]" },
  { title: "KV — Freight Services Scroll Hero", category: "Landing Page", type: "Landing", file: "KV_Freight_Services_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/freight-services-hero.mp4", tags: ["Scroll Scrub", "Product Render", "Blend Mode"], gradient: "from-[#ffffff] via-[#2f63ff] to-[#111111]" },
  { title: "Tana Camps — Elephant Editorial", category: "Landing Page", type: "Landing", file: "Tana_Camps_Elephant_Sections.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/tana-elephant-sections.mp4", tags: ["Editorial", "Didone", "Letter Reveal"], gradient: "from-[#ECE3D1] via-[#A86438] to-[#43282A]" },
  { title: "Melli — Master 3D Artistry", category: "Landing Page", type: "Landing", file: "Melli_Master_3D_Artistry.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/honey-bee-melli-landing.mp4", tags: ["Three.js", "GLB Models", "Scroll Story"], gradient: "from-[#e7e3fb] via-[#5b3bd1] to-[#0d0b1a]" },
  { title: "Meadowbell — Plucky Sprout Squad", category: "Landing Page", type: "Hero", file: "Meadowbell_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/meadowbell-hero.mp4", tags: ["Anime", "Kids TV", "Video"], gradient: "from-sky-200 via-emerald-400 to-[#16240f]" },
  { title: "Feather Atlas — 3D Bird Field Guide", category: "Landing Page", type: "Hero", file: "Feather_Atlas_3D_Bird_Guide.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/feathers-atlas-3d.mp4", tags: ["Three.js", "GLB Models", "Editorial"], gradient: "from-[#f6f1e7] via-[#4d5a3d] to-[#14170f]" },
  { title: "Axion Studio", category: "Agency", type: "Landing", file: "Axion_Studio.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(27).webp", tags: ["Agency", "Shader", "Clean"], gradient: "from-neutral-200 via-orange-400 to-neutral-900" },
  { title: "Prisma Studio", category: "Agency", type: "Landing", file: "Prisma_Studio.md", pinned: true, preview: "https://motionsites.ai/assets/hero-prisma-preview-D4QeI0Bn.gif", previewPosition: "top", tags: ["Studio", "Cinematic", "Video"], gradient: "from-stone-300 via-neutral-600 to-black" },
  { title: "MicroVisuals Hero", category: "AI / SaaS", type: "Hero", file: "MicroVisuals_Hero.md", pinned: true, preview: "https://image.mux.com/i9kUFJpB6GrWoe2UXRZG4lIP02g00LGulS1GTVrMMwZI00/animated.webp?width=640&fps=15", tags: ["AI", "Glass", "Serif"], gradient: "from-zinc-200 via-slate-500 to-black" },
  { title: "Urban Bloom Hero", category: "Landing Page", type: "Hero", file: "Urban_Bloom_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(8).webp", tags: ["Scroll", "Glass", "Video"], gradient: "from-emerald-300 via-green-700 to-black" },
  { title: "Velora Luxury Cars", category: "Landing Page", type: "Hero", file: "Velora_Luxury_Car_Hero.md", pinned: true, preview: "https://cdn.sceneai.art/landing-pages/55730e98-e8a9-438f-b1d9-92c7a3c3440e.mp4", tags: ["Automotive", "Luxury", "Video"], gradient: "from-neutral-300 via-neutral-600 to-[#0a0a0b]" },
  { title: "USD Halo", category: "Fintech", type: "Landing", file: "USD_Halo.md", pinned: true, preview: "https://motionsites.ai/assets/halo-usd-hero-CtMXOklk.gif", tags: ["Stablecoin", "DeFi", "Video"], gradient: "from-neutral-200 via-slate-400 to-[#2B2644]" },
  { title: "Halden — Morphing Dropdown Hero", category: "Landing Page", type: "Hero", file: "Halden_Morphing_Dropdown_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/atlsa-nav-hero.mp4", tags: ["Morphing Menu", "Travel", "Glass"], gradient: "from-[#9ad9dd] via-[#2f6b73] to-[#0b1013]" },
  { title: "Design World — Glass Cuboid Hero", category: "Landing Page", type: "Hero", file: "Design_World_Glass_Cuboid_Hero.md", pinned: true, preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260930_010011_68268ffc-ca74-4686-97ce-3f8ddfb1215d.png&w=1280&q=85", tags: ["Three.js", "Dispersion", "Drag Rotate"], gradient: "from-[#e9e9e9] via-[#4f6b9c] to-black" },
  { title: "Stratum — We Raise the Spirit of Each Street", category: "Landing Page", type: "Hero", file: "Stratum_Chapter_Hero.md", pinned: true, preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260929_080114_067e2a77-6596-4635-906e-b00a55a20f4a.png&w=1920&q=85", tags: ["Chapter Video", "Decode Labels", "Cinematic"], gradient: "from-[#e8d1cb] via-[#3d5378] to-[#04070d]" },
  { title: "Planet Jumping — Space Portal", category: "Landing Page", type: "Landing", file: "Planet_Jumping_Space_Portal.md", pinned: true, preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260914_124045_18663f83-33f3-40f6-821e-40c2a71e41a6.png&w=1920&q=85", tags: ["Canvas Portal", "Fake 3D", "Cinematic"], gradient: "from-[#efe0d2] via-[#b4502e] to-[#090807]" },
  { title: "Cubic — Spatial Scroll Glass Cards", category: "SaaS", type: "Landing", file: "Glass_Menu_Spatial_Scroll.md", pinned: true, preview: "https://admin.lafys.com/api/media/file/Cubic12.mp4", tags: ["Spatial Scroll", "Glass", "Magic Border"], gradient: "from-[#24FF95] via-[#4C6DFF] to-[#0a0d15]" },
  { title: "Geptral — Preserving Nature", category: "Landing Page", type: "Landing", file: "Geptral_Nature_Driven_Landing.md", pinned: true, preview: "https://admin.lafys.com/api/media/file/giptrac_kwvrPePT.mp4", tags: ["Three.js", "Drag Collage", "Cinematic"], gradient: "from-[#f2e7dd] via-[#DE7D4D] to-[#1b1b1b]" },
  { title: "KIMI — GRIDO1 Racing Systems", category: "Automotive", type: "Landing", file: "Kimi_Grido1_Racing_Systems.md", pinned: true, demo: "https://sitemovento.vercel.app/", preview: "https://storage.getlayers.ai/templates/kimi-04a9449ab2-preview.mp4", tags: ["WebGL", "Three.js", "Sticky Stack"], gradient: "from-[#f7fafb] via-cyan-400 to-[#090a0b]" },
  { title: "MindAI — Where Mind Meets the Impossible", category: "AI / SaaS", type: "Hero", file: "MindAI_Scrub_Figure_Hero.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/mind-ai-hero-3d.mp4", tags: ["Mouse Scrub", "Video", "Editorial"], gradient: "from-[#f6eaf2] via-rose-300 to-[#1b1016]" },
  { title: "VEYRA — Electric, Inside Out", category: "Automotive", type: "Landing", file: "Veyra_Interactive_Car.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/veyra-electric.mp4", tags: ["Interactive", "Hotspots", "Video"], gradient: "from-[#e1eaf0] via-[#6b879d] to-[#10190c]" },
  { title: "Vertex Shops — Streamline the Shop Process", category: "E-commerce", type: "Hero", file: "Vertex_Shops_Carousel_Hero.md", pinned: true, preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260912_163540_9f0f8a66-ec5f-46f7-adf8-e094a211d489.png&w=1920&q=85", tags: ["3D Carousel", "Glow Button", "Dark"], gradient: "from-cyan-200 via-sky-700 to-[#020204]" },
  { title: "Cordex — Scroll-Scrubbed Product Tour", category: "Landing Page", type: "Landing", file: "Cordex_Scroll_Scrub_Applications.md", pinned: true, preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/cordex-cabel.mp4", tags: ["Scroll Scrub", "Product", "Video"], gradient: "from-zinc-200 via-red-700 to-[#0a0a0b]" },
  { title: "Cast & Render", category: "Landing Page", type: "Landing", file: "Cast_And_Render_Scroll_Scrub.md", demo: "https://id-preview--f2a45470-143f-4948-9b91-203817c84d37.lovable.app/cast-and-render.html", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/cast-n-render.mp4", tags: ["Scroll Scrub", "Editorial", "3D"], gradient: "from-stone-100 via-stone-400 to-[#0d0c0b]" },
  { title: "Lavender Gaze Footer", category: "Component", type: "Component", file: "Studio_Gaze_Footer.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260908_075426_d8a1ca55-df38-472c-925d-36a9ba5d6226.png&w=1920&q=85", tags: ["Footer", "Eye Tracking", "Video"], gradient: "from-[#f0eefa] via-violet-300 to-[#dfe4f2]" },
  { title: "Built for Intelligent Performance", category: "AI / SaaS", type: "Hero", file: "Intelligent_Performance_Metric_Cards.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/intelligent_performance_saas_t.mp4", tags: ["Glass Cards", "LED Dots", "Video"], gradient: "from-rose-200 via-fuchsia-800 to-[#8c1320]" },
  { title: "Terranova — Signals from the Deep Green", category: "Hero Section", type: "Hero", file: "Terranova_Liquid_Glass_Landing.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260816_131013_d9bf1472-1ae3-4faf-9da6-f0e1b47c9f07.png&w=1280&q=85", tags: ["Liquid Glass", "SVG Filter", "Video"], gradient: "from-white via-slate-300 to-[#c2ccd3]" },
  { title: "The Next Layer of Intelligence", category: "AI / SaaS", type: "Hero", file: "Next_Layer_AI_Infrastructure_Hero.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260811_042402_7cde3e27-e8c9-46aa-b2e6-c93ef1bebe70.png&w=1280&q=85", tags: ["AI", "Cinematic", "Video"], gradient: "from-zinc-200 via-zinc-600 to-[#050505]" },
  { title: "LŪMEN // ÍNDEX", category: "Fintech", type: "Hero", file: "Lumen_Index_Private_Banking_Hero.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260815_192259_f95cf2db-af6f-4b84-a678-20b074e50872.png&w=1280&q=85", tags: ["DeFi", "React", "Grid"], gradient: "from-sky-200 via-sky-700 to-black" },
  { title: "OceanPulse Conservation Hero", category: "Hero Section", type: "Hero", file: "OceanPulse_Conservation_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/ocean-pulse-environment.mp4", tags: ["Nonprofit", "Ocean", "Video"], gradient: "from-sky-200 via-cyan-800 to-[#0b2a3a]" },
  { title: "JungleMind AI Hero", category: "AI / SaaS", type: "Hero", file: "JungleMind_AI_Hero.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260901_011928_0d3bbce7-acfd-42b7-a0af-1340eb5113e7.png&w=1920&q=85", tags: ["AI", "Jungle", "Video"], gradient: "from-lime-200 via-emerald-800 to-[#0d1a0f]" },
  { title: "Heritage Grove Footer", category: "Component", type: "Component", file: "Heritage_Grove_Footer.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/heritage-grove-crafts.mp4", tags: ["Footer", "Ink Art", "Video"], gradient: "from-teal-200 via-teal-800 to-[#EAE3DE]" },
  { title: "Cyber Ronin", category: "Landing Page", type: "Hero", file: "Cyber_Ronin_Spotlight_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/cyber_ronin_ai_robotics.mp4", tags: ["Cyberpunk", "Spotlight", "Video"], gradient: "from-amber-200 via-orange-700 to-[#1a0e06]" },
  { title: "SpaceEdu Planet Switcher", category: "Landing Page", type: "Hero", file: "SpaceEdu_Planet_Switcher_Hero.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260827_214822_d89eea51-6973-4221-bfdb-85e06b20c25e.png&w=1280&q=85", tags: ["Space", "Interactive", "Video"], gradient: "from-cyan-200 via-blue-800 to-[#04101f]" },
  { title: "Ducati Superleggera V4", category: "Landing Page", type: "Landing", file: "Ducati_Superleggera_Scroll_Scrub.md", demo: "https://moventoducatti.vercel.app/", preview: "https://res.cloudinary.com/dk2kai0as/video/upload/vc_h264:baseline:3.1,w_960,q_auto,ac_none/v1787947016/0828_zq63qm.mp4", tags: ["Scroll Scrub", "Cinematic", "Video"], gradient: "from-red-300 via-red-800 to-black" },
  { title: "Fastshot Composer", category: "SaaS", type: "Hero", file: "Fastshot_Composer_Hero.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260826_215009_c2ee8663-5c02-4c13-ad50-e578b76c7fb6.png&w=1920&q=85", tags: ["Composer", "Glassmorphism", "Video"], gradient: "from-orange-200 via-slate-600 to-[#0a0d12]" },
  { title: "Apogee Data Hero", category: "SaaS", type: "Hero", file: "Apogee_Data_Hero.md", demo: "https://celestial-apex.lovable.app/", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260815_191439_307f1c76-0696-4003-9186-fdd50bb30540.png&w=1280&q=85", tags: ["Data", "Glassmorphism", "Video"], gradient: "from-indigo-200 via-indigo-800 to-[#080A19]" },
  { title: "Mainframe A.R.I.A. Dark", category: "Agency", type: "Hero", file: "Mainframe_ARIA_Hero_Dark.md", demo: "https://moventoadz.vercel.app/", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd2ol7oe51mr4n9.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2F44eba8ce-fc5f-4fb4-bc19-de013c1d7404.png&w=1920&q=85", tags: ["Agency", "Scrub Video", "Typewriter"], gradient: "from-neutral-300 via-neutral-700 to-black" },
  { title: "SkyElite Private Jet", category: "Landing Page", type: "Hero", file: "SkyElite_Private_Jet_Hero.md", demo: "https://sky-zenith-hero.lovable.app", preview: "https://motionsites.ai/assets/hero-skyelite-preview-DHaZIgUv.gif", tags: ["Aviation", "Luxury", "Video"], gradient: "from-slate-100 via-slate-400 to-[#202A36]" },
  { title: "Angelo Élagage Nancy", category: "Landing Page", type: "Landing", file: "Angelo_Elagage_Nancy_Landing.md", demo: "https://angelo-self.vercel.app/", preview: "https://res.cloudinary.com/du0hbrmvw/image/upload/v1787706054/Capture_d_e%CC%81cran_2026-08-26_a%CC%80_02.59.26_q9ouvp.png", tags: ["Local Business", "Français", "SEO"], gradient: "from-lime-200 via-emerald-800 to-[#12241a]" },
  { title: "Cyber Spotlight Reveal", category: "Landing Page", type: "Hero", file: "Cyber_Spotlight_Reveal_Hero.md", demo: "https://synth-zenith-38.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(31).webp", tags: ["Cursor Reveal", "Canvas Mask", "Cyberpunk"], gradient: "from-rose-300 via-red-700 to-[#0a0505]" },
  { title: "Vectrus Scroll Video", category: "Landing Page", type: "Landing", file: "Vectrus_Scroll_Tied_Video.md", demo: "https://cine-scrub-react.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/%20%20%20%20Vectrus%20Energynew.mp4", tags: ["Scroll Scrub", "WebCodecs", "Cinematic"], gradient: "from-slate-100 via-slate-400 to-[#1D3045]" },
  { title: "Bali Travel App", category: "Component", type: "Component", file: "Bali_Travel_App_Mockup.md", demo: "https://travel-glow-show.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/mobile%20apps/balitravel.mp4", tags: ["Mobile App", "Liquid Glass", "Travel"], gradient: "from-orange-200 via-neutral-500 to-[#0a0a0c]" },
  { title: "Love Bag Hero", category: "Landing Page", type: "Landing", file: "Love_Bag_Hero.md", demo: "https://orbit-craft-showcase.lovable.app/", preview: "https://admin.lafys.com/api/media/file/bags_EV1r0FBY.mp4", tags: ["E-commerce", "Scroll", "Video"], gradient: "from-amber-100 via-stone-300 to-neutral-900" },
  { title: "Soda 3D Flavor", category: "E-commerce", type: "Hero", file: "Soda_3D_Flavor_Hero.md", demo: "https://fizzy-display-magic.lovable.app/soda.html", preview: "https://storage.getlayers.ai/templates/soda-preview.mp4", tags: ["Three.js", "Product 3D", "Drink"], gradient: "from-lime-200 via-emerald-500 to-[#062012]" },
  { title: "Aurevon Luxury Brand", category: "Landing Page", type: "Hero", file: "Aurevon_Luxury_Brand_Hero.md", demo: "https://aurevon-entrance.lovable.app/", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260820_090556_3e2783f6-b579-4d92-9a0d-eb720a6f90b9.png&w=1920&q=85", tags: ["Video", "Overlay Menu", "Serif"], gradient: "from-stone-200 via-neutral-600 to-black" },
  { title: "Targo Platform", category: "SaaS", type: "Landing", file: "Targo_Platform_Hero_About.md", demo: "https://targo-hero-about.lovable.app/", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260823_072718_54380a25-d4e6-4eec-bc9d-198a0159595d.png&w=1920&q=85", tags: ["Chamfered", "Video", "Cyan"], gradient: "from-cyan-200 via-cyan-500 to-[#1a1c1e]" },
  { title: "JWT 3D Card Carousel", category: "Component", type: "Component", file: "JWT_3D_Card_Carousel.md", demo: "https://spin-card.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/animated%20(8).webp", tags: ["3D", "Carousel", "Cards"], gradient: "from-sky-200 via-fuchsia-600 to-black" },
  // Same Cloudinary account and the same kind of source as Vanta below — a
  // macOS screen recording — so it ships with the transformations already on
  // rather than waiting for the card to go blank on a phone first.
  // The only preview in the catalogue that carries Cloudinary transformations,
  // and they are the point: the untransformed clip played on every desktop and
  // on no phone. vc_h264:baseline:3.1 forces the one H.264 profile every phone
  // decodes inline, w_960 and q_auto cut the weight for mobile data, ac_none
  // drops the audio track a preview never needs. If this card ever goes blank
  // again, drop a baseline-encoded file in public/previews/ and point here at
  // /previews/vanta.mp4 instead — same effect, served from our own origin.
  { title: "Vanta Haute Horlogerie", category: "E-commerce", type: "Landing", file: "Vanta_Haute_Horlogerie_Scroll.md", demo: "https://vanta-scroll-art.lovable.app/", preview: "https://res.cloudinary.com/du0hbrmvw/video/upload/vc_h264:baseline:3.1,w_960,q_auto,ac_none/v1787221958/venta_rlsafx.mp4", tags: ["Three.js", "Scroll Scrub", "Luxury"], gradient: "from-white via-neutral-500 to-black" },
  { title: "Orbit Secure System", category: "Landing Page", type: "Hero", file: "Orbit_Secure_System_Poster.md", demo: "https://petal-wipe-effect.lovable.app/", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260813_012454_d8334c3b-0475-40ff-a5e6-483fe41af52d.png&w=1280&q=85", tags: ["Poster", "Canvas Mask", "Pixel Art"], gradient: "from-pink-200 via-fuchsia-500 to-[#161616]" },
  { title: "Baseline Tennis Club", category: "Landing Page", type: "Landing", file: "Baseline_Tennis_Club.md", demo: "https://court-craft-html.lovable.app", preview: "https://storage.getlayers.ai/templates/baseline-preview.mp4", tags: ["Sport", "Club", "Editorial"], gradient: "from-emerald-200 via-teal-600 to-[#04120e]" },
  { title: "Beauty Categories Grid", category: "E-commerce", type: "Component", file: "Beauty_Categories_Grid.md", demo: "https://radiant-reveal-blocks.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/animated%20(67).webp", tags: ["Beauty", "Video", "Scroll Reveal"], gradient: "from-rose-100 via-neutral-400 to-[#111]" },
  { title: "Photographer Portfolio", category: "Portfolio", type: "Landing", file: "Valmax_Hero.md", demo: "https://valmax-bloom.lovable.app", preview: "https://admin.lafys.com/api/media/file/valmax_NCXFcrZo.mp4", tags: ["Photography", "Stars", "Video"], gradient: "from-lime-300 via-neutral-700 to-black" },
  { title: "Nexum AI Ops", category: "AI / SaaS", type: "Hero", file: "Nexum_AI_Ops_Hero.md", demo: "https://nexum-cinematic-hub.lovable.app", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/Agent%20Grove.mp4", tags: ["AI Agents", "Glass", "Video"], gradient: "from-neutral-200 via-neutral-600 to-[#010101]" },
  { title: "Fearless Studio Hero", category: "Agency", type: "Hero", file: "Fearless_Studio_Hero.md", demo: "https://elevate-reality.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(71).webp", tags: ["Studio", "Bold", "Video"], gradient: "from-violet-400 via-purple-700 to-black" },
  { title: "Gulfselite Private Jet", category: "Landing Page", type: "Hero", file: "Gulfselite_Jet_Hero.md", demo: "https://jetcrest-hero-showcase.lovable.app/", preview: "https://cdn.sceneai.art/landing-pages/42ce5ea2-d807-4a5f-90a9-0f3082988c1b.mov", tags: ["Luxury", "Aviation", "Serif"], gradient: "from-sky-100 via-slate-400 to-slate-900" },
  { title: "Velorah", category: "Agency", type: "Landing", file: "Velorah.md", demo: "https://dream-rise-studio.lovable.app/", preview: "https://motionsites.ai/assets/hero-velorah-preview-CJNTtbpd.gif", tags: ["Agency", "Premium", "Motion"], gradient: "from-pink-300 via-purple-500 to-black" },
  { title: "Mostar Cinematic Scroll", category: "Landing Page", type: "Landing", file: "Mostar_Cinematic_Scroll.md", demo: "https://river-scroll-dream.lovable.app", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/CleanShot%202026-07-31%20at%2007.43.14.mp4", tags: ["Cinematic", "Scroll", "Parallax"], gradient: "from-sky-200 via-cyan-600 to-[#0b1110]" },
  { title: "Hunsy Car Rental", category: "Landing Page", type: "Hero", file: "Hunsy_Car_Rental_Hero.md", demo: "https://grand-ride-intro.lovable.app", preview: "https://cdn.sceneai.art/landing-pages/abaa1a2b-c06b-49d5-a2c9-986674b6cdb7.mp4", tags: ["Automotive", "Video", "Glass"], gradient: "from-slate-200 via-slate-600 to-[#04060b]" },
  { title: "Picway Gallery", category: "Landing Page", type: "Hero", file: "Picway_Gallery_Hero.md", demo: "https://apricot-memory-glow.lovable.app", preview: "https://cdn.5sdesign.art/projects/picway.mp4", tags: ["WebGL", "Editorial", "Gallery"], gradient: "from-orange-100 via-amber-200 to-neutral-800" },
  { title: "Lumora Studio", category: "Agency", type: "Landing", file: "Lumora_Studio_Landing.md", demo: "https://lumora-render.lovable.app/lumora.html", preview: "https://storage.getlayers.ai/templates/lumora-preview.mp4", tags: ["Studio", "GSAP", "Editorial"], gradient: "from-amber-100 via-neutral-500 to-[#0b0b0c]" },
  { title: "NeuralKinetics Hero", category: "Fintech", type: "Hero", file: "NeuralKinetics_Hero.md", demo: "https://nexus-canvas-06.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/prompts%20(i've%20added%20them%20to%20the%20motionsites)/132Area.mp4", tags: ["Fintech", "Video", "Minimal"], gradient: "from-zinc-200 via-slate-400 to-black" },
  { title: "Vesper AI Infrastructure", category: "AI / SaaS", type: "Hero", file: "Vesper_AI_Operational_Infrastructure.md", demo: "https://vesper-one-page-shine.lovable.app/vesper.html", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/darkgradientwhitelineArea.mp4", tags: ["Liquid Metal", "Video", "Dark"], gradient: "from-slate-100 via-neutral-500 to-black" },
  { title: "CozyPaws Pet Store", category: "E-commerce", type: "Hero", file: "CozyPaws_Pet_Store_Hero.md", demo: "https://purrfect-pixel-lab.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/prompts%20(i've%20added%20them%20to%20the%20motionsites)/petsArea.mp4", tags: ["Pets", "Serif", "Playful"], gradient: "from-lime-100 via-emerald-600 to-[#0d2410]" },
  { title: "Laocoön Bronze Scroll", category: "Portfolio", type: "Landing", file: "Laocoon_Bronze_Scroll.md", demo: "https://bronze-time-scroll.lovable.app/", preview: "https://storage.getlayers.ai/templates/laocoon-preview.mp4", tags: ["Three.js", "3D", "Art"], gradient: "from-amber-200 via-amber-700 to-[#0a0806]" },
  { title: "Dental Health Clinic", category: "Landing Page", type: "Landing", file: "Dental_Health_Clinic_Landing.md", demo: "https://luminous-clinic-render.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(12).webp", tags: ["Health", "Mosaic", "Editorial"], gradient: "from-stone-100 via-stone-400 to-stone-800" },
  { title: "Lithos Geology Reveal", category: "Landing Page", type: "Hero", file: "Lithos_Geology_Reveal_Hero.md", demo: "https://lithos-cursor-reveal.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(7).webp", tags: ["Spotlight", "Serif", "Dark"], gradient: "from-orange-200 via-stone-600 to-[#0c0a09]" },
  { title: "Jack — 3D Creator", category: "Portfolio", type: "Landing", file: "Jack_3D_Creator.md", demo: "https://studio-jack-reel.lovable.app", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/uploaded/jackportofplio.mp4", tags: ["3D", "Portfolio", "Video"], gradient: "from-fuchsia-400 via-purple-600 to-[#0C0C0C]" },
  { title: "Mapple Headphones", category: "Landing Page", type: "Landing", file: "Mapple_Headphone_Store.md", demo: "https://glide-panel-sound.lovable.app", preview: "https://cdn.5sdesign.art/projects/mapple.mp4", tags: ["E-commerce", "Product", "Glass"], gradient: "from-amber-200 via-stone-500 to-[#0e0d0b]" },
  { title: "Coffee Profile Screen", category: "Component", type: "Component", file: "Coffee_Profile_Screen.md", demo: "https://warm-glass-profile.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/uploaded/coffeorangeArea.mp4", tags: ["Mobile App", "Liquid Glass", "Warm"], gradient: "from-amber-200 via-orange-700 to-[#180a06]" },
  { title: "Vanguard Agency Hero", category: "Agency", type: "Hero", file: "Vanguard_Agency_Video_Hero.md", demo: "https://digital-collective-showcase.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(10).webp", tags: ["Agency", "Video", "Bold"], gradient: "from-zinc-200 via-zinc-600 to-black" },
  { title: "Serene Wellness", category: "Landing Page", type: "Landing", file: "Serene_Wellness_Landing.md", demo: "https://radiant-serene.lovable.app/", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/uploaded/planetscrollArea.mp4", tags: ["Wellness", "Parallax", "Glass"], gradient: "from-sky-200 via-cyan-700 to-[#010A17]" },
  { title: "Zpeed Motorsport", category: "Landing Page", type: "Hero", file: "Zpeed_Motorsport_Hero.md", demo: "https://zpeed-hero-pulse.lovable.app/", preview: "https://cdn.5sdesign.art/projects/zpeed.mp4", tags: ["Sport", "Editorial", "Video"], gradient: "from-red-300 via-red-700 to-[#181818]" },
  { title: "Graven Drafting Works", category: "Agency", type: "Landing", file: "Graven_Drafting_Works_Scroll.md", preview: "https://www.vividsites.app/media/graven.mp4", tags: ["Scroll Scrub", "Blueprint", "Sticky"], gradient: "from-slate-200 via-slate-600 to-[#0c0f13]" },
  { title: "Meridian Revenue", category: "SaaS", type: "Hero", file: "Meridian_Revenue_Intelligence.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260816_024306_e944b7e6-5f27-4960-8e7c-be1edf8ee0db.png&w=1280&q=85", tags: ["Video", "Editorial", "Sharp"], gradient: "from-orange-200 via-blue-700 to-[#0a0a0a]" },
  { title: "Vantage Dashboards", category: "SaaS", type: "Hero", file: "Vantage_Dashboard_Signal_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/dataflower.mp4", tags: ["Glass", "Video", "Dark"], gradient: "from-neutral-200 via-neutral-600 to-black" },
  { title: "Signal Falcon Login", category: "SaaS", type: "Component", file: "Signal_Falcon_Login.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd2ol7oe51mr4n9.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Ff97e887b-a455-42d1-950c-98cdd971645e.png&w=1280&q=85", tags: ["Login", "Video", "Split"], gradient: "from-amber-100 via-stone-500 to-[#2c3343]" },
  { title: "Evolve AI Platform", category: "AI / SaaS", type: "Hero", file: "Evolve_AI_Platform_Hero.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260812_054351_d1d948b3-b00a-4bf2-b434-55f373010de8.png&w=1280&q=85", tags: ["Dot Matrix", "Video", "Stats"], gradient: "from-sky-100 via-slate-600 to-[#050505]" },
  { title: "Echoid Voice ID", category: "SaaS", type: "Hero", file: "Echoid_Voice_Identity.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260807_021301_8daf3f52-acef-462d-b14c-0aaca9747f87.png&w=1280&q=85", tags: ["Video", "Waitlist", "Mono"], gradient: "from-white via-neutral-500 to-black" },
  { title: "Kollektiva Studio", category: "Agency", type: "Landing", file: "Kollektiva_Studio_Team.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260807_033531_2c5d9aeb-d97f-4a16-bef0-2bd850206a50.png&w=1280&q=85", tags: ["Team", "Portraits", "Editorial"], gradient: "from-neutral-100 via-neutral-400 to-[#0b0b0c]" },
  { title: "Beyond Stacked Type", category: "Landing Page", type: "Hero", file: "Beyond_Hero_Stacked_Type.md", preview: "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260807_010505_d6d4aff0-9f6c-46ca-a1c7-c487a0d4e86f.png&w=1280&q=85", tags: ["Typography", "Scroll", "Marquee"], gradient: "from-lime-200 via-orange-500 to-[#EC612C]" },
  { title: "Basilico Restaurant", category: "Landing Page", type: "Landing", file: "Basilico_Luxury_Restaurant.md", preview: "https://strvid.nyc3.cdn.digitaloceanspaces.com/motionitems/1781521132099-basilico_restaurant.webp", tags: ["Restaurant", "Gold", "GSAP"], gradient: "from-amber-200 via-orange-700 to-[#070707]" },
  { title: "F1 Racing Hub", category: "Landing Page", type: "Hero", file: "F1_Racing_Hub_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/F1%20Racing%20HubArea.mp4", tags: ["Sport", "Mobile App", "Count-up"], gradient: "from-yellow-300 via-red-700 to-[#0a0e1c]" },
  { title: "Flowstate Waitlist", category: "SaaS", type: "Hero", file: "Flowstate_Fluid_Waitlist.md", preview: "https://storage.getlayers.ai/templates/flowstate-4c494408e1-preview.mp4", tags: ["WebGL", "Fluid", "Waitlist"], gradient: "from-cyan-300 via-violet-500 to-[#04050c]" },
  { title: "Aurora Weather Dashboard", category: "SaaS", type: "Landing", file: "Aurora_Weather_Dashboard.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/wetherappArea.mp4", tags: ["Dashboard", "Liquid Glass", "Weather"], gradient: "from-teal-200 via-slate-600 to-[#04121b]" },
  // Newest first below the hand-picked lead above.
  { title: "Orbis NFT", category: "Web3", type: "Landing", file: "Orbis_NFT_Space_Landing.md", preview: "https://motionsites.ai/assets/hero-orbis-nft-preview-C3wvh77a.gif", tags: ["NFT", "Space", "Liquid Glass"], gradient: "from-lime-300 via-indigo-700 to-[#010828]" },
  { title: "S.P.D Red Manifesto", category: "Landing Page", type: "Component", file: "SPD_Red_Manifesto.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/animated%20(48).webp", tags: ["Editorial", "Bold", "Video"], gradient: "from-red-300 via-red-600 to-[#3a0000]" },
  { title: "Max Reed Bento Features", category: "Portfolio", type: "Component", file: "Max_Reed_Bento_Features.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/animated%20(6).webp", tags: ["Bento", "Marquee", "Liquid Glass"], gradient: "from-teal-200 via-neutral-600 to-[#0a0a0a]" },
  { title: "iOS Dual Device Showcase", category: "Component", type: "Component", file: "iOS_Dual_Device_Showcase.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/perplxmobile.mp4", tags: ["Mobile App", "Paywall", "Video"], gradient: "from-sky-100 via-slate-400 to-[#14151d]" },
  { title: "Loopstack", category: "SaaS", type: "Landing", file: "Loopstack_Motion_Landing.md", preview: "https://storage.getlayers.ai/templates/loopstack-preview.mp4", tags: ["Video", "Motion", "Dark"], gradient: "from-rose-200 via-neutral-600 to-[#080808]" },
  { title: "Convix PR Software", category: "SaaS", type: "Hero", file: "Convix_PR_Software_Hero.md", preview: "https://motionsites.ai/assets/convix-software-hero-B6-tdnN6.gif", tags: ["SaaS", "Dashboard", "Video"], gradient: "from-orange-200 via-neutral-400 to-[#0b0f1a]" },
  { title: "Cosmic Portfolio", category: "Portfolio", type: "Landing", file: "Michael_Smith_Portfolio_Landing.md", preview: "https://motionsites.ai/assets/hero-portfolio-cosmic-preview-BpvWJ3Nc.gif", tags: ["Portfolio", "GSAP", "Parallax"], gradient: "from-sky-200 via-slate-600 to-[#0a0a0a]" },
  { title: "Atelier Design Agency", category: "Agency", type: "Hero", file: "Atelier_Design_Agency_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(67).webp", tags: ["Agency", "Serif", "Video"], gradient: "from-neutral-200 via-neutral-500 to-black" },
  { title: "Sentinel AI 3D Hero", category: "SaaS", type: "Hero", file: "Sentinel_AI_Spline_Hero.md", preview: "https://motionsites.ai/assets/hero-sentinel-ai-preview-BXas7Q1_.gif", tags: ["Security", "Spline 3D", "Dark"], gradient: "from-lime-300 via-neutral-700 to-[#141414]" },
  { title: "TinyTrails 404 Screen", category: "Component", type: "Component", file: "TinyTrails_404_Screen.md", preview: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260714_015111_b6301eeb-0a2c-4b2d-b9d2-238eaa3c099e.mp4", tags: ["404", "Kids", "Playful"], gradient: "from-orange-200 via-orange-500 to-[#7a2f0b]" },
  { title: "Alwayzz Creative", category: "Agency", type: "Hero", file: "Alwayzz_Creative_Agency_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/prompts%20(i've%20added%20them%20to%20the%20motionsites)/agencygradientArea.mp4", tags: ["Agency", "Serif", "Minimal"], gradient: "from-white via-neutral-300 to-neutral-700" },
  { title: "Password Vault Hero", category: "SaaS", type: "Hero", file: "Password_Manager_Video_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(68).webp", tags: ["Security", "Video", "Purple"], gradient: "from-violet-200 via-violet-600 to-[#192837]" },
  { title: "VortxLab Immersive", category: "Agency", type: "Landing", file: "VortxLab_Immersive_Landing.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/buttterflies%20purpleArea.mp4", tags: ["Studio", "Video", "Glass"], gradient: "from-violet-200 via-purple-700 to-[#0a0510]" },
  { title: "Halo Nutrition Hero", category: "Landing Page", type: "Hero", file: "Halo_Nutrition_Health_Hero.md", preview: "https://cdn.jiro.build/Halo/Video/Nutrition-Health%20Hero%2001%20Halo.mp4", tags: ["Health", "Marquee", "Green"], gradient: "from-lime-100 via-emerald-800 to-[#04231f]" },
  { title: "Strip Juice Header", category: "E-commerce", type: "Hero", file: "Strip_Juice_Header.md", preview: "https://cdn.jiro.build/videos/header/Juice%20Video%20Header.mp4", tags: ["E-commerce", "Video", "Dark"], gradient: "from-orange-200 via-orange-700 to-black" },
  { title: "Kelo AI Support Hero", category: "AI / SaaS", type: "Hero", file: "Kelo_AI_Support_Hero.md", preview: "https://cdn.jiro.build/Kelo/video/AI%20Customer%20Support%20Hero%20Kelo.mp4", tags: ["AI", "Glass", "Dark"], gradient: "from-slate-200 via-slate-600 to-black" },
  { title: "LGPSM Fashion Reveal", category: "Landing Page", type: "Landing", file: "LGPSM_Future_Forward_Fashion.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/synthArea.mp4", tags: ["Fashion", "Minimal", "Interactive"], gradient: "from-white via-slate-300 to-slate-600" },
  { title: "Wallet Finance Header", category: "Web3", type: "Hero", file: "Wallet_Finance_Scroll_Header.md", preview: "https://cdn.jiro.build/videos/header/Finance%20Header%20-%20Wallet.mp4", tags: ["Web3", "Scroll Video", "Space"], gradient: "from-indigo-200 via-indigo-800 to-[#05060a]" },
  { title: "Verto Agency Scroll", category: "Agency", type: "Landing", file: "Verto_Scroll_Video_Landing.md", preview: "https://cdn.sceneai.art/landing-pages/f3f4ce4a-8688-4dfc-a147-1ea906ec5a59.mp4", tags: ["Agency", "Scroll Video", "Dark"], gradient: "from-orange-300 via-orange-700 to-[#150a08]" },
  { title: "Dreamy Journal Hero", category: "AI / SaaS", type: "Hero", file: "Dreamy_Journal_Hero.md", preview: "https://cdn.5sdesign.art/projects/dreamy.mp4", tags: ["Wellness", "Glass", "Soft"], gradient: "from-sky-100 via-indigo-200 to-slate-400" },
  { title: "Shelter Secure Files", category: "SaaS", type: "Hero", file: "Shelter_Secure_File_Hero.md", preview: "https://cdn.5sdesign.art/projects/shelter.mp4", tags: ["Typography", "Dark", "GSAP"], gradient: "from-neutral-200 via-neutral-600 to-black" },
  { title: "Bingchiling AI Images", category: "AI / SaaS", type: "Hero", file: "Bingchiling_AI_Hero.md", preview: "https://cdn.5sdesign.art/projects/bingchiling.mp4", tags: ["AI", "Cinematic", "Glass"], gradient: "from-amber-200 via-amber-700 to-[#14100a]" },
  { title: "OMMOD RWA Oracle", category: "Web3", type: "Landing", file: "Ommod_RWA_Oracle.md", preview: "https://cdn.5sdesign.art/projects/ommod.mp4", tags: ["Web3", "3D", "Hairline"], gradient: "from-lime-200 via-slate-600 to-[#08090a]" },
  { title: "Seathe Dive Hero", category: "Landing Page", type: "Hero", file: "Seathe_Underwater_Hero.md", preview: "https://cdn.5sdesign.art/projects/seathe.mp4", tags: ["Underwater", "Serif", "Wearable"], gradient: "from-cyan-200 via-teal-800 to-[#050607]" },
  { title: "CloudB Sneakers", category: "Landing Page", type: "Hero", file: "CloudB_Sneaker_Hero.md", preview: "https://cdn.5sdesign.art/projects/cloudb.mp4", tags: ["Sportswear", "GSAP", "Editorial"], gradient: "from-white via-emerald-300 to-[#0a0a0a]" },
  { title: "Labs ISP Hero", category: "Hero Section", type: "Hero", file: "Labs_ISP_Hero.md", preview: "https://cdn.5sdesign.art/projects/labs.mp4", tags: ["Telecom", "Neon", "Dark"], gradient: "from-lime-200 via-lime-600 to-black" },
  { title: "Muse Art Gallery", category: "Landing Page", type: "Landing", file: "Muse_Editorial_Gallery.md", preview: "https://cdn.5sdesign.art/projects/muse.mp4", tags: ["Editorial", "Museum", "Archive"], gradient: "from-orange-100 via-stone-400 to-[#161413]" },
  { title: "Portiva Agency", category: "Agency", type: "Hero", file: "Portiva_Creative_Agency_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/e2747f38-d1b5-4ec1-92da-74efd97dec38.mp4", tags: ["Agency", "Minimal", "Video"], gradient: "from-orange-200 via-orange-700 to-black" },
  { title: "NovaAI Scroll Video", category: "AI / SaaS", type: "Landing", file: "NovaAI_Scroll_Video_Landing.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/preview.mp4", tags: ["AI", "Scroll Video", "Glass"], gradient: "from-amber-200 via-slate-500 to-[#0a0a0a]" },
  { title: "Skybridge 404 Screen", category: "Component", type: "Component", file: "Skybridge_404_Screen.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/Skybridge%20404Area.mp4", tags: ["404", "Video", "Mono"], gradient: "from-slate-200 via-slate-600 to-black" },
  { title: "1Brain Studio", category: "Agency", type: "Hero", file: "1Brain_Cinematic_Video_Hero.md", preview: "https://cdn.5sdesign.art/projects/1brain.mp4", tags: ["Cinematic", "Scroll Video", "Glass"], gradient: "from-neutral-300 via-neutral-600 to-black" },
  { title: "Moss Sea Moss Store", category: "Landing Page", type: "Landing", file: "Moss_Botanical_Commerce.md", preview: "https://cdn.5sdesign.art/projects/moss.mp4", tags: ["E-commerce", "Dark", "Wellness"], gradient: "from-stone-300 via-emerald-900 to-[#060606]" },
  { title: "Paradiso Newsletter CTA", category: "Component", type: "Component", file: "Paradiso_Newsletter_CTA.md", preview: "https://cdn.sceneai.art/landing-pages/33ca7181-9976-4d1d-94b1-41b9c5b5e488.mov", tags: ["CTA", "Real Estate", "Email"], gradient: "from-emerald-200 via-teal-600 to-slate-900" },
  { title: "Amée Paris Couture", category: "Landing Page", type: "Landing", file: "Amee_Paris_Couture.md", preview: "https://cdn.5sdesign.art/projects/amee-paris.mp4", tags: ["Fashion", "Editorial", "Marquee"], gradient: "from-stone-200 via-neutral-400 to-[#0E0E0E]" },
  { title: "Porgas Step Into Wonder", category: "Landing Page", type: "Landing", file: "Porgas_Step_Into_Wonder.md", preview: "https://cdn.5sdesign.art/projects/porgas.mp4", tags: ["Parallax", "Scroll", "Serif"], gradient: "from-amber-200 via-orange-800 to-[#0a0608]" },
  { title: "Marcus Bennet Portfolio", category: "Portfolio", type: "Hero", file: "Marcus_Bennet_Portfolio.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/showcaseareaArea.mp4", tags: ["Portfolio", "Editorial", "Marquee"], gradient: "from-stone-200 via-neutral-500 to-black" },
  { title: "LaunchPad Blog", category: "Component", type: "Component", file: "Launchpad_Insights_Blog.md", preview: "https://cdn.sceneai.art/landing-pages/1947878a-fa95-4ac2-9369-84e343feba2e.mov", tags: ["Blog", "SaaS", "Cards"], gradient: "from-blue-200 via-blue-500 to-slate-900" },
  { title: "Synergeus Fintech", category: "Fintech", type: "Landing", file: "Synergeus_Fintech_Landing.md", preview: "https://admin.lafys.com/api/media/file/synergeus_JaaqgDoA.mp4", tags: ["Fintech", "AI", "Serif"], gradient: "from-lime-200 via-emerald-600 to-black" },
  { title: "Pelmatech Health", category: "Landing Page", type: "Landing", file: "Pelmatech_Health_Landing.md", preview: "https://admin.lafys.com/api/media/file/Pelmatech1.mp4", tags: ["Health", "Editorial", "Carousel"], gradient: "from-stone-200 via-neutral-400 to-neutral-900" },
  { title: "Azaka Creative Director", category: "Portfolio", type: "Hero", file: "Azaka_Creative_Director.md", preview: "https://cdn.5sdesign.art/projects/azaka.mp4", tags: ["Cinematic", "Cursor", "Dark"], gradient: "from-neutral-200 via-neutral-600 to-[#050505]" },
  { title: "Metery Web3", category: "Web3", type: "Hero", file: "Metery_Web3_Hero.md", preview: "https://cdn.5sdesign.art/projects/metery.mp4", tags: ["Web3", "Nature", "Video"], gradient: "from-amber-200 via-lime-600 to-[#0d130f]" },
  { title: "Airlines Travel", category: "Landing Page", type: "Hero", file: "Airlines_Travel_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/9fffaa43-bc70-467c-b53f-f0bd27a5b342.mp4", tags: ["Travel", "Cinematic", "Video"], gradient: "from-sky-200 via-sky-600 to-slate-900" },
  { title: "Farcy AI Agents", category: "AI / SaaS", type: "Hero", file: "Farcy_AI_Agents_Hero.md", preview: "https://cdn.5sdesign.art/projects/farcy.mp4", tags: ["AI", "Glass", "Dark"], gradient: "from-lime-300 via-emerald-700 to-[#0b0d0b]" },
  { title: "Chipmuk Studio", category: "Agency", type: "Hero", file: "Chipmuk_Hero.md", preview: "https://cdn.5sdesign.art/projects/chipmuk.mp4", tags: ["Studio", "Scrub", "Cinematic"], gradient: "from-sky-200 via-blue-700 to-[#010828]" },
  { title: "Relevance AI Search", category: "AI / SaaS", type: "Hero", file: "Relevance_AI_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/856338f8-bbd7-4522-b55b-856e79fe977b.mp4", tags: ["AI", "Search", "Dark"], gradient: "from-zinc-300 via-zinc-600 to-black" },
  { title: "ihouse Smart Home", category: "SaaS", type: "Hero", file: "Ihouse_Smart_Home_Hero.md", preview: "https://cdn.5sdesign.art/projects/ihouse.mp4", tags: ["Smart Home", "Glass", "3D"], gradient: "from-sky-200 via-blue-500 to-[#3f7dd6]" },
  { title: "Norm Architects Studio", category: "Agency", type: "Landing", file: "Norm_Architects_Studio.md", preview: "https://cdn.shipper.now/video/users/cmm7biunr0006k1040dpvere0/1785141891816-6fxw1qs5bfb-Video_Project_10_-_Trim.mp4", tags: ["Studio", "Minimal", "Video"], gradient: "from-stone-200 via-neutral-400 to-neutral-900" },
  { title: "Boomerang", category: "Fintech", type: "Landing", file: "Boomerang_Landing.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/trustflowginArea.mp4", tags: ["Fintech", "AI", "Serif"], gradient: "from-stone-100 via-neutral-400 to-[#191919]" },
  { title: "Adam Roberts Portfolio", category: "Portfolio", type: "Landing", file: "Adam_Roberts_Portfolio.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/digitaldirector.mp4", tags: ["Portfolio", "Pixel", "Video"], gradient: "from-neutral-200 via-neutral-600 to-black" },
  { title: "Healcure Medical", category: "Landing Page", type: "Hero", file: "Healcure_Medical_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/a2a9ca39-628c-4fc1-b0b3-aff67fedf4c6.mov", tags: ["Health", "Trust", "Editorial"], gradient: "from-teal-200 via-teal-600 to-slate-900" },
  { title: "Pizza Restaurant", category: "Landing Page", type: "Landing", file: "Pizza.md", preview: "https://i.imgur.com/79tTQ9Y.jpeg", tags: ["Restaurant", "Food", "Framer"], gradient: "from-red-300 via-orange-600 to-[#1A0D08]" },
  { title: "Wandor Travel Hero", category: "Landing Page", type: "Hero", file: "Wandor_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/where%20willArea.mp4", tags: ["Travel", "Glass", "Video"], gradient: "from-amber-200 via-orange-600 to-[#2A1810]" },
  { title: "Beanro Coffee Shop", category: "Landing Page", type: "Landing", file: "Beanro_Coffee_Shop.md", preview: "https://i.postimg.cc/7LKy8X3y/Capture-d-e-cran-2026-07-19-a-16-34-59.png", tags: ["Coffee Shop", "E-commerce", "Warm"], gradient: "from-amber-200 via-orange-700 to-[#2A1810]" },
  { title: "Aethera Lending Hero", category: "Fintech", type: "Hero", file: "Aethera_Lending_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/handstouchgodArea.mp4", tags: ["Fintech", "Editorial", "Video"], gradient: "from-neutral-100 via-stone-400 to-neutral-900" },
  { title: "GlobalBank Projects", category: "SaaS", type: "Hero", file: "Globalbank_Project_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/dcea62ef-17b9-4e8c-8201-2a65f2ed5ef4.mov", tags: ["SaaS", "Light", "Green"], gradient: "from-emerald-100 via-emerald-400 to-emerald-900" },
  { title: "NHM Hero", category: "Landing Page", type: "Landing", file: "NHM_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(75).webp", tags: ["Museum", "Editorial", "Scroll"], gradient: "from-neutral-300 via-stone-600 to-[#0a0a0a]" },
  { title: "Pallet Ross", category: "Landing Page", type: "Landing", file: "Pallet_Ross_Landing.md", preview: "https://admin.lafys.com/api/media/file/4d32e42469657663b66a3c08aeccd70e_1DkflpwZ.mp4", tags: ["Marketplace", "Scroll", "Video"], gradient: "from-teal-200 via-red-400 to-neutral-900" },
  { title: "Vibrant Wellness Hero", category: "Landing Page", type: "Hero", file: "Vibrant_Wellness_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/brainhealthArea.mp4", tags: ["Wellness", "Glass", "Video"], gradient: "from-emerald-200 via-teal-500 to-stone-900" },
  { title: "CoreOS Construction", category: "Landing Page", type: "Hero", file: "Coreos_Construction_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/012e77ab-bb14-48ec-ac1e-a2d050b857e6.mov", tags: ["Construction", "Bold", "Video"], gradient: "from-stone-300 via-stone-600 to-black" },
  { title: "Axon Hero", category: "SaaS", type: "Hero", file: "Axon_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/a/naturezoompuirple.mp4", tags: ["AI", "Agents", "Video"], gradient: "from-violet-200 via-purple-500 to-[#1B133C]" },
  { title: "dot. Hero", category: "Landing Page", type: "Hero", file: "Dot_Hero.md", preview: "https://motionsites.ai/assets/dot-hero-Csf49OgS.gif", tags: ["Messaging", "Video", "Minimal"], gradient: "from-blue-200 via-sky-400 to-stone-800" },
  { title: "Mainframe A.R.I.A. Hero", category: "Agency", type: "Hero", file: "Mainframe_ARIA_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(46).webp", tags: ["Agency", "Typewriter", "Video"], gradient: "from-stone-200 via-neutral-500 to-black" },
  { title: "SynapseX Hero", category: "AI / SaaS", type: "Hero", file: "SynapseX_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(33).webp", tags: ["AI", "Neural", "Video"], gradient: "from-zinc-300 via-purple-700 to-black" },
  { title: "Aesthetic Login", category: "Component", type: "Component", file: "Aesthetic_Login_Screen.md", preview: "https://cdn.sceneai.art/landing-pages/f4d65ee1-2ebe-4b2b-b468-f678fa323806.mov", tags: ["Login", "Glass", "Gradient"], gradient: "from-orange-200 via-rose-500 to-[#0c0c0e]" },
  { title: "Flowpath Hero", category: "SaaS", type: "Hero", file: "Flowpath_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/prompts%20(i've%20added%20them%20to%20the%20motionsites)/Wellbeing%20OS.mp4", tags: ["SaaS", "Wellness", "Video"], gradient: "from-amber-200 via-orange-500 to-[#2C221C]" },
  { title: "TerraElix Hero", category: "Landing Page", type: "Hero", file: "TerraElix_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(11).webp", tags: ["Wellness", "E-commerce", "Clean"], gradient: "from-emerald-200 via-lime-400 to-neutral-900" },
  { title: "Aurai Hero", category: "Landing Page", type: "Hero", file: "Aurai_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(32).webp", tags: ["Wellness", "Glass", "Video"], gradient: "from-rose-200 via-violet-400 to-slate-900" },
  { title: "Forma Contact", category: "Agency", type: "Landing", file: "Forma_Contact.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(45).webp", tags: ["Contact", "Form", "Video"], gradient: "from-neutral-200 via-neutral-500 to-black" },
  { title: "Clarion AI Landing", category: "AI / SaaS", type: "Landing", file: "Clarion_AI_Landing.md", preview: "https://cdn.sceneai.art/landing-pages/b75535b0-ccb0-49aa-b8be-9581250029e8.mov", tags: ["AI", "Dark", "Full Page"], gradient: "from-neutral-300 via-neutral-700 to-black" },
  { title: "Foldcraft Hero", category: "Agency", type: "Hero", file: "Foldcraft_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(14).webp", tags: ["Studio", "Video", "Minimal"], gradient: "from-neutral-300 via-neutral-600 to-black" },
  { title: "VaultShield Hero", category: "SaaS", type: "Hero", file: "VaultShield_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(64).webp", tags: ["Security", "Video", "Clean"], gradient: "from-violet-300 via-purple-500 to-[#192837]" },
  { title: "CargoX Group Hero", category: "Landing Page", type: "Hero", file: "CargoX_Group_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/prompts%20(i've%20added%20them%20to%20the%20motionsites)/carArea.mp4", tags: ["Logistics", "Video", "Dark"], gradient: "from-yellow-400 via-amber-600 to-slate-900" },
  { title: "Peakflow Footer", category: "Component", type: "Component", file: "Peakflow_Footer.md", preview: "https://cdn.sceneai.art/landing-pages/4c8475cc-4811-487f-9386-72a81debca78.mov", tags: ["Footer", "Contact", "Light"], gradient: "from-zinc-200 via-zinc-500 to-[#111111]" },
  { title: "Portal Cinematic", category: "Landing Page", type: "Hero", file: "Portal_Cinematic.md", preview: "https://motionsites.ai/assets/hero-portal-preview-DEscBr2T.gif", tags: ["Cinematic", "Streaming", "Video"], gradient: "from-slate-300 via-indigo-600 to-black" },
  { title: "Equilibrium Hero", category: "Landing Page", type: "Hero", file: "Equilibrium_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(93).webp", tags: ["Wellness", "Glass", "Video"], gradient: "from-emerald-200 via-teal-500 to-slate-900" },
  { title: "Mainframe Hero", category: "Agency", type: "Hero", file: "Mainframe_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(42).webp", tags: ["Interactive", "Typewriter", "Video"], gradient: "from-neutral-200 via-emerald-700 to-black" },
  { title: "TOONHUB Carousel", category: "Landing Page", type: "Hero", file: "TOONHUB_Carousel.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(24).webp", tags: ["3D", "Carousel", "Playful"], gradient: "from-orange-300 via-pink-500 to-sky-500" },
  { title: "Tenlas Footer", category: "Component", type: "Component", file: "Tenlas_Footer.md", preview: "https://cdn.sceneai.art/landing-pages/b810914e-d5a5-4cec-b72b-147917ca8e6f.mov", tags: ["Footer", "Neon", "Oversized"], gradient: "from-lime-200 via-lime-500 to-[#050505]" },
  { title: "prmpt Archive", category: "Portfolio", type: "Landing", file: "prmpt_Archive.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/fe42Area.mp4", tags: ["Scroll", "Fashion", "Cursor"], gradient: "from-neutral-200 via-neutral-500 to-black" },
  { title: "VEX Ventures", category: "Landing Page", type: "Hero", file: "VEX_Ventures.md", preview: "https://motionsites.ai/assets/hero-vex-ventures-preview-BczMFIiw.gif", tags: ["Ventures", "Video", "Bold"], gradient: "from-zinc-100 via-zinc-500 to-black" },
  { title: "Cortexa FAQ", category: "Component", type: "Component", file: "Cortexa_FAQ.md", preview: "https://cdn.sceneai.art/landing-pages/b64f5a41-4690-4a19-99b3-f6a2f102311f.mov", tags: ["FAQ", "Accordion", "Editorial"], gradient: "from-white via-neutral-300 to-neutral-800" },
  { title: "LinkFlow Hero", category: "SaaS", type: "Hero", file: "LinkFlow_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(55).webp", tags: ["AI", "Workflow", "Video"], gradient: "from-lime-300 via-emerald-600 to-stone-900" },
  { title: "Lumora Hero", category: "Landing Page", type: "Hero", file: "Lumora_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/prompts%20(i've%20added%20them%20to%20the%20motionsites)/endless.mp4", tags: ["Mindfulness", "Video", "Glass"], gradient: "from-amber-200 via-orange-400 to-stone-900" },
  { title: "Veldara Hero", category: "Landing Page", type: "Landing", file: "Veldara_Hero.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(21).webp", tags: ["Scroll", "3D", "Dark"], gradient: "from-blue-400 via-cyan-600 to-black" },
  { title: "Aurelion Blog", category: "Component", type: "Component", file: "Aurelion_Blog_Carousel.md", preview: "https://cdn.sceneai.art/landing-pages/e00d1c5d-731a-48b2-b363-7a6db9cb4027.mov", tags: ["Blog", "Carousel", "Yellow"], gradient: "from-yellow-200 via-yellow-500 to-[#1c1c1c]" },
  { title: "Creative Studio Showcase", category: "Portfolio", type: "Landing", file: "Creative_Studio_Showcase.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/newpsotArea.mp4", tags: ["Studio", "Creative", "Spotlight"], gradient: "from-sky-200 via-cyan-400 to-slate-900" },
  { title: "PureFlow Air Hero", category: "Landing Page", type: "Landing", file: "PureFlow_Air_Hero.md", preview: "https://image.mux.com/WuNDVUgyyrxFhrn2QxrF1LjMS3nBwrD7xjMNnIEn6nU/animated.webp?width=640&fps=15", tags: ["Product", "Clean", "Spotlight"], gradient: "from-gray-200 via-slate-400 to-black" },
  { title: "AI Automation Hero", category: "AI / SaaS", type: "Hero", file: "AI_Automation_Hero.md", preview: "https://motionsites.ai/assets/hero-synapse-ai-preview-BjBuH68i.gif", tags: ["AI", "Hero", "Dark"], gradient: "from-indigo-500 via-violet-500 to-cyan-400" },
  { title: "AI Designer Agency", category: "Landing Page", type: "Landing", file: "AI_Designer_Agency.md", preview: "https://motionsites.ai/assets/hero-ai-designer-agency-preview-vrAje6Od.gif", tags: ["Agency", "AI", "Premium"], gradient: "from-purple-400 via-fuchsia-500 to-black" },
  { title: "Averra Testimonials", category: "Component", type: "Component", file: "Averra_Testimonials.md", preview: "https://cdn.sceneai.art/landing-pages/c58dbf45-2f60-40e6-b230-4d4272c9bc56.mov", tags: ["Testimonials", "Slider", "Sage"], gradient: "from-lime-100 via-lime-400 to-[#181A15]" },
  { title: "AI Designer Portfolio", category: "Landing Page", type: "Landing", file: "AI_Designer_Portfolio.md", preview: "https://motionsites.ai/assets/hero-vortex-studio-preview-BQyvwopD.gif", tags: ["Portfolio", "AI", "Creative"], gradient: "from-violet-400 via-blue-500 to-black" },
  { title: "AKOR Security", category: "Landing Page", type: "Landing", file: "AKOR_Security.md", preview: "https://motionsites.ai/assets/hero-akor-security-preview-hRrwsPNf.gif", tags: ["Security", "Dark", "Corporate"], gradient: "from-red-400 via-orange-500 to-black" },
  { title: "Aethera Studio", category: "Hero Section", type: "Hero", file: "Aethera_Studio.md", preview: "https://motionsites.ai/assets/hero-aethera-preview-DknSlcTa.gif", tags: ["Studio", "Creative", "Hero"], gradient: "from-sky-300 via-blue-500 to-black" },
  { title: "Apex SaaS", category: "SaaS", type: "Landing", file: "Apex_SaaS.md", preview: "https://motionsites.ai/assets/hero-apex-saas-preview-CbnBKSPv.gif", tags: ["SaaS", "Gradient", "Startup"], gradient: "from-purple-400 via-pink-500 to-slate-950" },
  { title: "Designy Footer", category: "Component", type: "Component", file: "Designy_Footer.md", preview: "https://cdn.sceneai.art/landing-pages/8fc3fa87-0fe1-464d-8daf-b119a4f9d490.mov", tags: ["Footer", "Minimal", "Card"], gradient: "from-white via-zinc-300 to-zinc-800" },
  { title: "Asme", category: "Hero Section", type: "Hero", file: "Asme.md", preview: "https://motionsites.ai/assets/hero-asme-preview-B_nGDnTP.gif", tags: ["Hero", "Minimal", "Modern"], gradient: "from-zinc-100 via-zinc-500 to-black" },
  { title: "Automation Machines", category: "Hero Section", type: "Hero", file: "Automation_Machines.md", preview: "https://motionsites.ai/assets/hero-automation-machines-preview-DlTveRIN.gif", tags: ["Automation", "Industry", "Hero"], gradient: "from-amber-300 via-orange-600 to-black" },
  { title: "Bionova Biotech", category: "SaaS", type: "Landing", file: "Bionova_Biotech.md", preview: "https://motionsites.ai/assets/hero-bionova-preview-Sk76d0_D.gif", tags: ["Biotech", "SaaS", "Clean"], gradient: "from-emerald-300 via-teal-500 to-black" },
  { title: "Bloom AI", category: "Hero Section", type: "Hero", file: "Bloom_AI.md", preview: "https://motionsites.ai/assets/hero-bloom-ai-preview-g6RcYLTl.gif", tags: ["AI", "Hero", "Soft"], gradient: "from-pink-300 via-rose-500 to-black" },
  { title: "Bold Portfolio Hero", category: "Portfolio", type: "Hero", file: "Bold_Portfolio_Hero.md", preview: "https://motionsites.ai/assets/hero-portfolio-bold-preview-9Yfbi-Wg.gif", tags: ["Portfolio", "Bold", "Creative"], gradient: "from-red-400 via-orange-500 to-black" },
  { title: "Buzzentic Agency", category: "Agency", type: "Landing", file: "Buzzentic_Agency.md", preview: "https://motionsites.ai/assets/hero-buzzentic-preview-CbopM29R.gif", tags: ["Agency", "Video", "Brand"], gradient: "from-yellow-300 via-orange-500 to-black" },
  { title: "ClearInvoice SaaS Hero", category: "SaaS", type: "Hero", file: "ClearInvoice_SaaS_Hero.md", preview: "https://motionsites.ai/assets/hero-clearinvoice-preview-l3q8sam6.gif", tags: ["Invoice", "SaaS", "Clean"], gradient: "from-blue-300 via-cyan-500 to-black" },
  { title: "ClubX Investors", category: "Landing Page", type: "Landing", file: "ClubX_Investors.md", preview: "https://motionsites.ai/assets/hero-clubx-preview-CpKCe8yV.gif", tags: ["Private Club", "Luxury", "Video"], gradient: "from-amber-200 via-orange-500 to-neutral-950" },
  { title: "CodeNest Coding Platform", category: "Landing Page", type: "Landing", file: "CodeNest_Coding_Platform.md", preview: "https://motionsites.ai/assets/hero-codenest-preview-Cgppc2qV.gif", tags: ["Code", "Platform", "Developer"], gradient: "from-lime-300 via-green-500 to-black" },
  { title: "Planor Planner", category: "Landing Page", type: "Hero", file: "Planor_Planner_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/40582b96-cec9-40e6-8d32-d9ecf7399f7a.mov", tags: ["Planner", "Serif", "Rounded"], gradient: "from-stone-200 via-stone-400 to-black" },
  { title: "Dark Portfolio Hero", category: "Portfolio", type: "Hero", file: "Dark_Portfolio_Hero.md", preview: "https://motionsites.ai/assets/hero-portfolio-dark-preview-RZYzJHIL.gif", tags: ["Portfolio", "Dark", "Hero"], gradient: "from-zinc-200 via-zinc-600 to-black" },
  { title: "Datacore Booking", category: "SaaS", type: "Landing", file: "Datacore_Booking.md", preview: "https://motionsites.ai/assets/hero-datacore-booking-preview-B3t9SRK6.gif", tags: ["Booking", "SaaS", "Data"], gradient: "from-cyan-300 via-blue-500 to-black" },
  { title: "Datacore SaaS Hero", category: "SaaS", type: "Hero", file: "Datacore_SaaS_Hero.md", preview: "https://motionsites.ai/assets/hero-datacore-preview-DWeq7Ls3.gif", tags: ["Data", "SaaS", "Hero"], gradient: "from-blue-400 via-indigo-500 to-black" },
  { title: "DesignPro Academy", category: "Hero Section", type: "Hero", file: "DesignPro_Academy.md", preview: "https://motionsites.ai/assets/hero-designpro-preview-D8c5_een.gif", tags: ["Academy", "Design", "Hero"], gradient: "from-orange-300 via-pink-500 to-black" },
  { title: "Digitwist AI Builder", category: "SaaS", type: "Landing", file: "Digitwist_AI_Builder.md", preview: "https://motionsites.ai/assets/hero-digitwist-preview-s2pJetjQ.gif", tags: ["AI Builder", "SaaS", "No-code"], gradient: "from-violet-300 via-purple-600 to-black" },
  { title: "Adventra Travel", category: "Landing Page", type: "Hero", file: "Adventra_Travel_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/5c7ef3b2-1bf0-4dc6-b3c9-f1b94f154ffd.mov", tags: ["Travel", "App", "Cinematic"], gradient: "from-emerald-200 via-emerald-700 to-black" },
  { title: "E-commerce Website", category: "Landing Page", type: "Landing", file: "E-commerce_Website.md", preview: "https://motionsites.ai/assets/hero-ecommerce-website-preview-D7j_TrNR.gif", tags: ["Shop", "Commerce", "Landing"], gradient: "from-rose-300 via-fuchsia-500 to-black" },
  { title: "EVR Ventures", category: "Hero Section", type: "Hero", file: "EVR_Ventures.md", preview: "https://motionsites.ai/assets/hero-evr-ventures-preview-DZxeVFEX.gif", tags: ["Venture", "Hero", "Premium"], gradient: "from-blue-200 via-indigo-500 to-black" },
  { title: "Finlytic AI Agent", category: "SaaS", type: "Landing", file: "Finlytic_AI_Agent.md", preview: "https://motionsites.ai/assets/hero-finlytic-preview-CV9g0FHP.gif", tags: ["Finance", "AI Agent", "SaaS"], gradient: "from-emerald-300 via-cyan-500 to-black" },
  { title: "Framelix 3D Studios", category: "Agency", type: "Landing", file: "Framelix_3D_Studios.md", preview: "https://motionsites.ai/assets/hero-framelix-preview-DsyIImVY.gif", tags: ["3D", "Studio", "Agency"], gradient: "from-fuchsia-300 via-purple-500 to-black" },
  { title: "Cliently Testimonials", category: "Component", type: "Component", file: "Cliently_Testimonials.md", preview: "https://cdn.sceneai.art/landing-pages/0009a539-0061-40dd-a795-c970a279ef27.mov", tags: ["Testimonials", "Carousel", "Agency"], gradient: "from-white via-zinc-400 to-zinc-900" },
  { title: "Glassmorphism Agency Hero", category: "Agency", type: "Hero", file: "Glassmorphism_Agency_Hero.md", preview: "https://motionsites.ai/assets/hero-glassmorphism-agency-preview-CGqeRoqP.gif", tags: ["Glass", "Agency", "Hero"], gradient: "from-cyan-300 via-violet-500 to-black" },
  { title: "Grow AI Talent Platform", category: "SaaS", type: "Landing", file: "Grow_AI_Talent_Platform.md", preview: "https://motionsites.ai/assets/hero-grow-ai-preview-BlQ8tAQ-.gif", tags: ["Talent", "AI", "SaaS"], gradient: "from-green-300 via-emerald-500 to-black" },
  { title: "HR SaaS Hero", category: "SaaS", type: "Hero", file: "HR_SaaS_Hero.md", preview: "https://motionsites.ai/assets/hero-hr-saas-preview-Cf365Y1O.gif", tags: ["HR", "SaaS", "Hero"], gradient: "from-indigo-300 via-blue-500 to-black" },
  { title: "Investor Deck", category: "Presentation", type: "Deck", file: "Investor_Deck.md", preview: "https://motionsites.ai/assets/hero-deck-preview-CbidQJxW.gif", tags: ["Deck", "Investor", "Slides"], gradient: "from-amber-200 via-yellow-500 to-black" },
  { title: "Liquid Glass Agency", category: "Landing Page", type: "Landing", file: "Liquid_Glass_Agency.md", preview: "https://motionsites.ai/assets/hero-liquid-glass-agency-preview-Cr5Q9-lc.gif", tags: ["Glass", "Agency", "Premium"], gradient: "from-fuchsia-400 via-violet-500 to-indigo-950" },
  { title: "Zyphor Productivity", category: "SaaS", type: "Hero", file: "Zyphor_Productivity_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/1642e396-b3b0-4de5-b338-c82c2de9ebd8.mov", tags: ["SaaS", "Dashboard", "Purple"], gradient: "from-violet-300 via-violet-700 to-[#0b0c10]" },
  { title: "Loader Animation", category: "Component", type: "Component", file: "Loader_Animation.md", preview: "https://motionsites.ai/assets/hero-loader-animation-preview-C3_SX_Io.gif", tags: ["Loader", "Animation", "Component"], gradient: "from-white via-zinc-400 to-black" },
  { title: "Logoisum Video Agency", category: "Agency", type: "Landing", file: "Logoisum_Video_Agency.md", preview: "https://motionsites.ai/assets/hero-logoisum-preview-yhpSc7Yy.gif", tags: ["Video", "Agency", "Brand"], gradient: "from-red-300 via-pink-500 to-black" },
  { title: "Mindloop", category: "SaaS", type: "Landing", file: "Mindloop.md", preview: "https://motionsites.ai/assets/hero-mindloop-preview-BR8xW6xW.gif", tags: ["SaaS", "AI", "Dark"], gradient: "from-violet-300 via-indigo-500 to-black" },
  { title: "Mindloop Landing", category: "Landing Page", type: "Landing", file: "Mindloop_Landing.md", preview: "https://motionsites.ai/assets/hero-mindloop-landing-preview-Bqnstohr.gif", tags: ["Landing", "AI", "Modern"], gradient: "from-blue-300 via-purple-500 to-black" },
  { title: "Alertix Price Alerts", category: "SaaS", type: "Hero", file: "Alertix_Price_Alerts_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/3c3df161-10a0-466a-86dc-302fe6fb5942.mov", tags: ["E-commerce", "Dark", "Serif"], gradient: "from-cyan-200 via-cyan-700 to-[#0a0f14]" },
  { title: "NOVA Space Systems", category: "Landing Page", type: "Landing", file: "NOVA_Space_Systems.md", preview: "https://motionsites.ai/assets/hero-nova-space-preview-ej0OOJ0M.gif", tags: ["Space", "Systems", "Landing"], gradient: "from-cyan-300 via-blue-600 to-black" },
  { title: "NeoVision", category: "Landing Page", type: "Landing", file: "NeoVision.md", preview: "https://motionsites.ai/assets/hero-neovision-preview-qwRNOas1.gif", tags: ["Vision", "AI", "Landing"], gradient: "from-fuchsia-300 via-violet-500 to-black" },
  { title: "Neuralyn", category: "SaaS", type: "Landing", file: "Neuralyn.md", preview: "https://motionsites.ai/assets/hero-neuralyn-preview-Br4FRDQA.gif", tags: ["AI", "Neural", "SaaS"], gradient: "from-purple-300 via-blue-500 to-black" },
  { title: "New Era Automotive Hero", category: "Automotive", type: "Hero", file: "New_Era_Automotive_Hero.md", preview: "https://motionsites.ai/assets/hero-new-era-auto-preview-W56vp0xD.gif", tags: ["Automotive", "Hero", "Premium"], gradient: "from-zinc-100 via-red-500 to-black" },
  { title: "New Era Bold Hero", category: "Agency", type: "Hero", file: "New_Era_Bold_Hero.md", preview: "https://motionsites.ai/assets/hero-new-era-preview-CocuDUm9.gif", tags: ["Bold", "Agency", "Hero"], gradient: "from-orange-300 via-red-500 to-black" },
  { title: "Brightly Productivity", category: "SaaS", type: "Hero", file: "Brightly_Productivity_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/78cdc20b-4df2-471d-a0e0-0c0544c2615a.mov", tags: ["Productivity", "Cinematic", "Gradient"], gradient: "from-orange-300 via-rose-600 to-[#050505]" },
  { title: "Nexora Automation", category: "SaaS", type: "Landing", file: "Nexora_Automation.md", preview: "https://motionsites.ai/assets/hero-nexora-preview-cx5HmUgo.gif", tags: ["Automation", "SaaS", "AI"], gradient: "from-sky-300 via-indigo-500 to-black" },
  { title: "Nexus IT Solutions", category: "Hero Section", type: "Hero", file: "Nexus_IT_Solutions.md", preview: "https://motionsites.ai/assets/hero-nexus-preview-74RfhYpA.gif", tags: ["B2B", "IT", "Clean"], gradient: "from-blue-400 via-sky-500 to-slate-950" },
  { title: "Nickel Payments", category: "SaaS", type: "Landing", file: "Nickel_Payments.md", preview: "https://motionsites.ai/assets/hero-nickel-preview-CnRoBZt5.gif", tags: ["Payments", "Fintech", "SaaS"], gradient: "from-yellow-300 via-amber-500 to-black" },
  { title: "Alumica Fintech", category: "Fintech", type: "Hero", file: "Alumica_Fintech_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/4ce5fb8c-0747-4df8-b614-94606be69465.mov", tags: ["Fintech", "Glass", "Orange"], gradient: "from-amber-300 via-orange-700 to-black" },
  { title: "Orbit Engineers", category: "Agency", type: "Landing", file: "Orbit_Engineers.md", preview: makePreview("Orbit_Engineers"), tags: ["Engineering", "Agency", "Orbit"], gradient: "from-blue-300 via-cyan-500 to-black" },
  { title: "Orbit Web3", category: "Web3", type: "Landing", file: "Orbit_Web3.md", preview: "https://motionsites.ai/assets/hero-orbit-web3-preview-BXt4OttD.gif", tags: ["Web3", "Crypto", "Orbit"], gradient: "from-indigo-300 via-violet-500 to-black" },
  { title: "Planet Orbit", category: "SaaS", type: "Landing", file: "Planet_Orbit.md", preview: "https://motionsites.ai/assets/hero-planet-orbit-preview-DWAP8Z1P.gif", tags: ["Orbit", "SaaS", "Space"], gradient: "from-cyan-300 via-indigo-600 to-black" },
  { title: "Portfolio Cosmic", category: "Portfolio", type: "Portfolio", file: "Portfolio_Cosmic.md", preview: "https://motionsites.ai/assets/hero-portfolio-cosmic-preview-BpvWJ3Nc.gif", tags: ["Portfolio", "Cosmic", "Personal"], gradient: "from-violet-300 via-blue-500 to-black" },
  { title: "Power AI", category: "Hero Section", type: "Hero", file: "Power_AI.md", preview: "https://motionsites.ai/assets/hero-power-ai-preview-BqpSbx41.gif", tags: ["AI", "Hero", "Energy"], gradient: "from-cyan-300 via-blue-600 to-black" },
  { title: "Scene AI 3D", category: "AI / SaaS", type: "Hero", file: "Scene_AI_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/fc0f74d0-bd55-4ab0-9074-38c7ebbfda7f.mov", tags: ["AI", "3D", "Glass"], gradient: "from-purple-300 via-purple-700 to-black" },
  { title: "Price Calculator", category: "SaaS", type: "Component", file: "Price_Calculator.md", preview: "https://motionsites.ai/assets/hero-price-calculator-preview-Dak8DDgY.gif", tags: ["Calculator", "Conversion", "Dark"], gradient: "from-emerald-400 via-teal-500 to-slate-950" },
  { title: "Railroad.ai", category: "Hero Section", type: "Hero", file: "Railroad.ai.md", preview: "https://motionsites.ai/assets/hero-railroad-preview-CqimSb5d.gif", tags: ["Video", "Cinematic", "Landing"], gradient: "from-zinc-200 via-slate-500 to-blue-700" },
  { title: "SkyElite Private Jets", category: "Landing Page", type: "Landing", file: "SkyElite_Private_Jets.md", preview: "https://motionsites.ai/assets/hero-skyelite-preview-DHaZIgUv.gif", tags: ["Luxury", "Jets", "Landing"], gradient: "from-sky-200 via-blue-500 to-black" },
  { title: "Space Voyage", category: "Landing Page", type: "Landing", file: "Space_Voyage.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/designs/space-voyage-video.mp4", tags: ["Space", "Immersive", "Hero"], gradient: "from-cyan-300 via-blue-600 to-black" },
  { title: "Lumina Vision", category: "Agency", type: "Hero", file: "Lumina_Vision_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/d4d77316-49f3-4238-8ed6-2cb5e7a4a1d5.mov", tags: ["Cinematic", "Conic", "Dark"], gradient: "from-blue-300 via-fuchsia-600 to-black" },
  { title: "Stellar AI", category: "Hero Section", type: "Hero", file: "Stellar_AI.md", preview: "https://motionsites.ai/assets/hero-stellar-ai-preview-D3HL6bw1.gif", tags: ["AI", "Stellar", "Hero"], gradient: "from-blue-300 via-violet-500 to-black" },
  { title: "Synapse Dark Hero", category: "SaaS", type: "Hero", file: "Synapse_Dark_Hero.md", preview: "https://motionsites.ai/assets/hero-synapse-preview-CP83ds5W.gif", tags: ["Dark", "AI", "SaaS"], gradient: "from-violet-300 via-purple-600 to-black" },
  { title: "Sync AI", category: "Hero Section", type: "Hero", file: "Sync_AI.md", preview: "https://motionsites.ai/assets/hero-stellar-ai-v2-preview-DjvxjG3C.gif", tags: ["AI", "Sync", "Hero"], gradient: "from-sky-300 via-cyan-500 to-black" },
  { title: "Targo Logistics Hero", category: "SaaS", type: "Hero", file: "Targo_Logistics_Hero.md", preview: "https://motionsites.ai/assets/hero-targo-preview-BF9qQyMr.gif", tags: ["Logistics", "SaaS", "Hero"], gradient: "from-orange-300 via-red-500 to-black" },
  { title: "Taskly", category: "Hero Section", type: "Hero", file: "Taskly.md", preview: "https://motionsites.ai/assets/hero-taskly-preview-Dq2MKaI0.gif", tags: ["Productivity", "Hero", "Dark"], gradient: "from-lime-300 via-green-500 to-black" },
  { title: "Qumica Infrastructure", category: "AI / SaaS", type: "Hero", file: "Qumica_Infrastructure_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/9db75e93-c07f-4a60-933c-8a8c6ecb730a.mov", tags: ["Automation", "Glass", "Marquee"], gradient: "from-orange-300 via-purple-600 to-black" },
  { title: "Taskora SaaS Hero", category: "SaaS", type: "Hero", file: "Taskora_SaaS_Hero.md", preview: "https://motionsites.ai/assets/hero-taskora-preview-BlRBv8IU.gif", tags: ["Tasks", "SaaS", "Hero"], gradient: "from-blue-300 via-indigo-500 to-black" },
  { title: "Terra Geo Map", category: "SaaS", type: "Landing", file: "Terra_Geo_Map.md", preview: "https://motionsites.ai/assets/hero-terra-preview-BFjrCr7T.gif", tags: ["Map", "Geo", "SaaS"], gradient: "from-emerald-300 via-teal-500 to-black" },
  { title: "Transform Data", category: "Hero Section", type: "Hero", file: "Transform_Data.md", preview: "https://motionsites.ai/assets/hero-transform-data-preview-Cx5OU29N.gif", tags: ["Data", "Hero", "B2B"], gradient: "from-cyan-300 via-blue-500 to-black" },
  { title: "Scalable Analytics", category: "SaaS", type: "Hero", file: "Scalable_Saas_Hero.md", preview: "https://cdn.sceneai.art/landing-pages/89c8a5cc-2198-4623-afcb-5d020e8e95b6.mov", tags: ["Analytics", "Dashboard", "oklch"], gradient: "from-indigo-300 via-indigo-700 to-[#0a0a0c]" },
  { title: "Viktor Portfolio", category: "Portfolio", type: "Portfolio", file: "Viktor_Portfolio.md", preview: "https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/hero%20sections/animated%20(89).webp", tags: ["Personal", "Creative", "Motion"], gradient: "from-lime-300 via-green-600 to-black" },
  { title: "Wealth Video Hero", category: "Fintech", type: "Hero", file: "Wealth_Video_Hero.md", preview: "https://motionsites.ai/assets/hero-wealth-preview-B70idl_u.gif", tags: ["Finance", "Video", "Hero"], gradient: "from-emerald-300 via-green-600 to-black" },
  { title: "Web3 EOS Hero", category: "Web3", type: "Hero", file: "Web3_EOS_Hero.md", preview: "https://motionsites.ai/assets/hero-web3-eos-poster-DF0_WdVS.png", tags: ["Web3", "EOS", "Hero"], gradient: "from-purple-300 via-indigo-500 to-black" },
  { title: "Weblex Dark Hero", category: "Landing Page", type: "Hero", file: "Weblex_Dark_Hero.md", preview: "https://motionsites.ai/assets/hero-weblex-preview-BoIbrUHI.gif", tags: ["Dark", "Agency", "Hero"], gradient: "from-zinc-100 via-zinc-500 to-black" },
  { title: "xPortfolio Hero", category: "Hero Section", type: "Hero", file: "xPortfolio_Hero.md", preview: "https://motionsites.ai/assets/hero-xportfolio-preview-D4A8maiC.gif", tags: ["Portfolio", "Hero", "Creative"], gradient: "from-fuchsia-300 via-violet-500 to-black" },
  // Kept at the end on request — the gallery renders this array in order.
  { title: "Maison Horlogerie", category: "E-commerce", type: "Landing", file: "Maison_Horlogerie_Luxury_Watch.md", preview: "https://strvid.nyc3.cdn.digitaloceanspaces.com/motionitems/1780917018587-Maison-watch.webp", tags: ["Luxury", "GSAP", "Pinned Scroll"], gradient: "from-amber-200 via-slate-600 to-black" },
  { title: "Pixzen AI Agency", category: "Agency", type: "Landing", file: "Pixzen_AI_Agency.md", preview: "https://strvid.nyc3.cdn.digitaloceanspaces.com/motionitems/1781522720269-Pixzen.webp", tags: ["Editorial", "Monochrome", "GSAP"], gradient: "from-stone-100 via-stone-400 to-[#0A0A0A]" },
  { title: "Creative Developer Portfolio", category: "Portfolio", type: "Hero", file: "Creative_Developer_Portfolio_Hero.md", preview: "https://strvid.nyc3.cdn.digitaloceanspaces.com/motionitems/1782992185168-my_portfolio_hero.webp", tags: ["Portfolio", "Glass", "Video"], gradient: "from-violet-300 via-indigo-600 to-[#030305]" },
];

// Only prompts whose .md is actually hosted in azoklearn/movento/prompts/ (or that open an
// external link) are shown. Add a filename here as its content is added to the repo.
// Off the site (9 Dec 2026): their images and videos were on Cloudinary
// accounts that are disabled (res.cloudinary.com answers 401 "cloud_name … is
// disabled"), so their previews and assets no longer load. The .md files are
// kept: one comes back here once its media is hosted elsewhere.
// Angelo_Elagage_Nancy_Landing.md, Avelon_Drive_Scroll_Film.md, Capia_Burger_Torn_Paper_Menu.md
// Crimson_Rite_Tattoo_Scenes.md, Deepfrost_Arctic_Cabin_Walkthrough.md, Ducati_Superleggera_Scroll_Scrub.md
// Kromo_Photography_Scroll_Scenes.md, Logios_Dithered_Bust_Hero.md
// (Keel_Chrome_Pear_Scroll_Film.md is back since 17 Dec 2026: its media moved to movento.dev/prompt-assets/keel.)
// Lumen_Co_Podcast_Studio.md, NHM_Hero.md, Pente_Fino_Barbershop_Spotlight.md
// Rastro_Night_Test_Drive.md, SPD_Red_Manifesto.md, Sunbrew_Bottle_Wheel.md
// Uvra_Scroll_Harvest_Film.md, Vanta_Haute_Horlogerie_Scroll.md, Vaultline_Crystal_Cube_Scroll.md
// 21 Dec 2026: 20 prompts whose preview no longer loads (dead links on
// motionsites.ai, cdn.jiro.build, image.mux.com, one R2 file) were taken off
// the gallery; their files and entries stay, to come back with a new preview.
const AVAILABLE_FILES = new Set([
  "Eveee_Mascot_Preloader_Hero.md",
  "Bellacorte_Tennis_Club_Scroll_Driven_Film.md",
  "Gufo_Lever_Espresso_Machine_That_Brews_As_You_Scroll.md",
  "Isolvie_Iris_Ray_Traced_Perfume_Bottle.md",
  "Maren_Ostrow_Pulp_Bookshelf_Hero.md",
  "The_Wishing_Tree_Glass_Christmas_Toy_Shop.md",
  "Moquette_Night_Race_From_Satellite_To_Seat.md",
  "Aie_Chilli_Crisp_You_Cut_With_Your_Mouse.md",
  "Volubile_Talking_Loudspeakers_In_Bloom.md",
  "Verglas_Ice_Keyboard_You_Can_Type_On.md",
  "Pfff_Burst_The_Crisp_Bag.md",
  "Butin_Honey_You_Can_Draw_With.md",
  "Flunk_3D_Soda_Can_On_A_Chalkboard.md",
  "Ambrelune_Liquid_Gold_Perfume_Splash.md",
  "Loud_Weather_3D_Concert_Seat_Preview.md",
  "Evenfall_Walk_In_3D_Skyscraper.md",
  "Sangfroid_Living_Snake_Jewellery.md",
  "Fool_House_Shattering_Card_Trick.md",
  "Nikdo_Swappable_Head_3D_Figure.md",
  "Chapeau_Try_Your_Seat_Cinema.md",
  "Froufroid_Ice_Cream_Builder_Wheel.md",
  "Toise_Burger_By_The_Centimetre.md",
  "Masumasu_Pack_Your_Own_Bento.md",
  "Reef_Heron_Private_Seaplane_Fly_Through.md",
  "Loopwell_Crochet_Bouquet_Slider.md",
  "Torvane_Big_Wave_Jet_Ski_Ride.md",
  "Auvane_3D_Hearing_Aid_Scroll_Story.md",
  "Hovik_3D_Hypercar_Dealership.md",
  "Do_Not_Open_Android_Behind_The_Glass.md",
  "PLIP_Kids_Raincoat_Rail.md",
  "NULLGRID_Holographic_Forensics_Console.md",
  "Noir_Co_Midnight_Fudge_Scroll_Story.md",
  "Arene_Solstice_3D_Seat_Ticketing.md",
  "Loophole_Draw_A_Loop_Story.md",
  "Axis_02_Controller_Teardown.md",
  "Noccio_Peanut_Butter_Pasta_Pour.md",
  "Koko_Coconut_Water_Crack_Film.md",
  "Oat_Ember_Pour_In_Spirals.md",
  "Wildroot_Orchard_Pie_Scroll.md",
  "Salterne_Filled_Chocolate_Bar_Build.md",
  "Envoi_Letters_Written_In_Flowers.md",
  "Tourist_House_Island_Villa_Descent.md",
  "Keel_Chrome_Pear_Scroll_Film.md",
  "Long_Pull_Ramen_Bowl_Builder.md",
  "Tidewake_Riviera_Night_Yacht_Dive.md",
  "Maison_Stack_Smash_Burger_Build.md",
  "Nordhaven_Demolition_To_Tower_Build.md",
  "Choux_Choux_Sourdough_Bake_Film.md",
  "Studioworks_Digital_Archive_Painted_Sky.md",
  "Kumo_Studio_Painted_Anime_Film.md",
  "Maison_Ardent_Curved_Lookbook.md",
  "Halden_Altitude_Home_Photo_Wireframe.md",
  "Heronfield_Home_Builder_Build_Film.md",
  "Copperline_Gym_Fly_Through.md",
  "Ovra_Pendant_Lamp_Section_Snap.md",
  "Harlow_Sons_Barbershop_Walk_In.md",
  "Seoul_Street_Drop_Build_Menu.md",
  "Red_Tile_Soda_Cherry_Float.md",
  "Nocturne_Cold_Brew_Can_Slider.md",
  "Halden_Peaks_Alpine_Tower_Ride.md",
  "Morello_House_Cherry_Chocolate_Scroll.md",
  "Ember_Bun_Smash_Burger_Scroll.md",
  "Leaf_Still_Stone_Mill_Matcha.md",
  "Redline_Works_Motorsport_Vortex.md",
  "Kumo_Matcha_Latte_Scroll.md",
  "Moo_Moo_Oat_Milk_Carton.md",
  "Figgo_Vinyl_Street_Figures.md",
  "Lume_Jasmine_Hand_Cream_Scroll.md",
  "Chaverse_Japanese_Tea_House.md",
  "Perfume_Pour_Noeme_Crystal_Bottle.md",
  "Northline_Migration_Snow_Geese.md",
  "Nightward_Calm_Defence_Landing.md",
  "Vanta_R_Car_Configurator.md",
  "Fennec_3D_Fox_Hero.md",
  "Folio_3D_Bookshelf_Hero.md",
  "Found_Curiosity_Cabinet_Spider.md",
  "Halo_P3_Prism_Hero.md",
  "Nova_Agent_3D_Robot_Hero.md",
  "Halden_Port_Bowl_Glow_Hero.md",
  "Maison_Vell_Runway_Lookbook.md",
  "Lumen_Roof_Fog_Toggle_Hero.md",
  "Saltwake_Pirate_Two_Scene_Hero.md",
  "Hollowmere_Halloween_Descent.md",
  "Redline_Mars_Three_Step_Hero.md",
  "Mina_3D_Creator_Living_Portrait.md",
  "Leon_Vasari_Curved_VHS_Archive.md",
  "VirtualFit_Spatial_TryOn_Arc.md",
  "Ciao_Energy_3D_Can_Carousel.md",
  "Letterbloom_Poppy_Type_Garden.md",
  "Sunfizz_Soda_Bottle_Story.md",
  "Reshoot_AI_Beauty_Photography.md",
  "Embers_Foundry_Two_State_Gate.md",
  "Gelato_Lab_Flavour_Carousel.md",
  "Ombry_Print_Ring_Portfolio.md",
  "Savarra_Safari_Lodge_Slat_Renderer.md",
  "Halden_Glowing_Stoneware_Gallery.md",
  "Pearl_Tea_Boba_Pour.md",
  "Record_Wall_Vinyl_Shelf.md",
  "Finance_Hand_3D_Hero.md",
  "Sky_Tear_Torn_Paper_CRM.md",
  "Litho_Particle_Architecture.md",
  "Qasr_Lantern_Arcade_Hero.md",
  "Helio_Hot_Sauce_Glass_Bottle.md",
  "Lumen_Wick_Forming_Candle.md",
  "Vektor_Lab_Curved_Gallery.md",
  "Folio_Room_Book_Orbit.md",
  "Mons_Unmask_Trail_Hero.md",
  "Verane_Invest_In_Skyline.md",
  "GTA_6_Vice_Teaser_Hero.md",
  "Kyne_Aero_Vision_Sunglasses.md",
  "Unit0_Robot_Eye_Loader.md",
  "Tidewell_Tides_In_Motion.md",
  "Stride_Protein_Bar_3D_Traveller.md",
  "Blendy_Smoothie_Flavour_Slider.md",
  "KV_Freight_Globe_Landing.md",
  "Harborlux_Claim_Your_Summit.md",
  "Krung_Travel_Bangkok.md",
  "Night_26_Shell_Runway_Look.md",
  "Noa_Ellsworth_Point_Cloud_Portrait.md",
  "Glyph_Animals_New_Tab.md",
  "Poke_Pal_Build_Your_Bowl.md",
  "Ovra_Every_Workout.md",
  "Glaze_Crafted_For_Motion.md",
  "Nectarline_Koi_Supply_Studio.md",
  "Foldwild_Paper_Craft_Studio.md",
  "Kolibrie_Studio_Golden_Hour.md",
  "Lune_Bag_Slots_Story.md",
  "Main_Character_Mode_Life_Sim.md",
  "Haldoren_Laptop_Dive_Portfolio.md",
  "Mossline_Floating_Island_Scroll.md",
  "Leon_Vasari_VHS_Filmography_Hero.md",
  "Oda_Nobunaga_Unifiers_Hero.md",
  "Orvante_Branding_Agency.md",
  "Norva_Night_City_Staffing_Hero.md",
  "Wild_Pill_Hero.md",
  "Freight_Scroll_Hero.md",
  "KV_Freight_Services_Hero.md",
  "Petalyx_Cherry_Blossom_SaaS.md",
  "Tana_Camps_Elephant_Sections.md",
  "Melli_Master_3D_Artistry.md",
  "Meadowbell_Hero.md",
  "Feather_Atlas_3D_Bird_Guide.md",
  "Halden_Morphing_Dropdown_Hero.md",
  "Design_World_Glass_Cuboid_Hero.md",
  "Stratum_Chapter_Hero.md",
  "Planet_Jumping_Space_Portal.md",
  "Glass_Menu_Spatial_Scroll.md",
  "Geptral_Nature_Driven_Landing.md",
  "Kimi_Grido1_Racing_Systems.md",
  "MindAI_Scrub_Figure_Hero.md",
  "Veyra_Interactive_Car.md",
  "Vertex_Shops_Carousel_Hero.md",
  "Cordex_Scroll_Scrub_Applications.md",
  "Cast_And_Render_Scroll_Scrub.md",
  "Studio_Gaze_Footer.md",
  "Intelligent_Performance_Metric_Cards.md",
  "Terranova_Liquid_Glass_Landing.md",
  "Next_Layer_AI_Infrastructure_Hero.md",
  "Lumen_Index_Private_Banking_Hero.md",
  "OceanPulse_Conservation_Hero.md",
  "JungleMind_AI_Hero.md",
  "Heritage_Grove_Footer.md",
  "Cyber_Ronin_Spotlight_Hero.md",
  "SpaceEdu_Planet_Switcher_Hero.md",
  "Fastshot_Composer_Hero.md",
  "Apogee_Data_Hero.md",
  "Mainframe_ARIA_Hero_Dark.md",
  "Jack_3D_Creator.md",
  "Pizza.md",
  "Wandor_Hero.md",
  "Beanro_Coffee_Shop.md",
  "Aethera_Lending_Hero.md",
  "Love_Bag_Hero.md",
  "Pallet_Ross_Landing.md",
  "Valmax_Hero.md",
  "Vibrant_Wellness_Hero.md",
  "Axon_Hero.md",
  "Mainframe_ARIA_Hero.md",
  "SynapseX_Hero.md",
  "Urban_Bloom_Hero.md",
  "Viktor_Portfolio.md",
  "Flowpath_Hero.md",
  "TerraElix_Hero.md",
  "Aurai_Hero.md",
  "Forma_Contact.md",
  "Foldcraft_Hero.md",
  "VaultShield_Hero.md",
  "Mainframe_Hero.md",
  "TOONHUB_Carousel.md",
  "Axion_Studio.md",
  "NeuralKinetics_Hero.md",
  "prmpt_Archive.md",
  "Equilibrium_Hero.md",
  "Fearless_Studio_Hero.md",
  "LinkFlow_Hero.md",
  "CargoX_Group_Hero.md",
  "Veldara_Hero.md",
  "Creative_Studio_Showcase.md",
  "Lumora_Hero.md",
  "Adam_Roberts_Portfolio.md",
  "Boomerang_Landing.md",
  "Norm_Architects_Studio.md",
  "Ihouse_Smart_Home_Hero.md",
  "Chipmuk_Hero.md",
  "Zpeed_Motorsport_Hero.md",
  "Mapple_Headphone_Store.md",
  "Farcy_AI_Agents_Hero.md",
  "Metery_Web3_Hero.md",
  "Azaka_Creative_Director.md",
  "Picway_Gallery_Hero.md",
  "Pelmatech_Health_Landing.md",
  "Synergeus_Fintech_Landing.md",
  "Marcus_Bennet_Portfolio.md",
  "Serene_Wellness_Landing.md",
  "Porgas_Step_Into_Wonder.md",
  "Amee_Paris_Couture.md",
  "Moss_Botanical_Commerce.md",
  "1Brain_Cinematic_Video_Hero.md",
  "Mostar_Cinematic_Scroll.md",
  "Skybridge_404_Screen.md",
  "NovaAI_Scroll_Video_Landing.md",
  "Dreamy_Journal_Hero.md",
  "Shelter_Secure_File_Hero.md",
  "Bingchiling_AI_Hero.md",
  "Ommod_RWA_Oracle.md",
  "Seathe_Underwater_Hero.md",
  "CloudB_Sneaker_Hero.md",
  "Labs_ISP_Hero.md",
  "Muse_Editorial_Gallery.md",
  "Echoid_Voice_Identity.md",
  "Kollektiva_Studio_Team.md",
  "Beyond_Hero_Stacked_Type.md",
  "Orbit_Secure_System_Poster.md",
  "Vesper_AI_Operational_Infrastructure.md",
  "Graven_Drafting_Works_Scroll.md",
  "Meridian_Revenue_Intelligence.md",
  "Vantage_Dashboard_Signal_Hero.md",
  "Signal_Falcon_Login.md",
  "Evolve_AI_Platform_Hero.md",
  "Basilico_Luxury_Restaurant.md",
  "Maison_Horlogerie_Luxury_Watch.md",
  "Pixzen_AI_Agency.md",
  "Creative_Developer_Portfolio_Hero.md",
  "Beauty_Categories_Grid.md",
  "Max_Reed_Bento_Features.md",
  "Aurora_Weather_Dashboard.md",
  "Bali_Travel_App_Mockup.md",
  "F1_Racing_Hub_Hero.md",
  "iOS_Dual_Device_Showcase.md",
  "Coffee_Profile_Screen.md",
  "Cyber_Spotlight_Reveal_Hero.md",
  "Vectrus_Scroll_Tied_Video.md",
  "Nexum_AI_Ops_Hero.md",
  "Hunsy_Car_Rental_Hero.md",
  "Lumora_Studio_Landing.md",
  "Flowstate_Fluid_Waitlist.md",
  "Laocoon_Bronze_Scroll.md",
  "Loopstack_Motion_Landing.md",
  "Soda_3D_Flavor_Hero.md",
  "Aurevon_Luxury_Brand_Hero.md",
  "Targo_Platform_Hero_About.md",
  "JWT_3D_Card_Carousel.md",
  "Baseline_Tennis_Club.md",
  "Atelier_Design_Agency_Hero.md",
  "TinyTrails_404_Screen.md",
  "Alwayzz_Creative_Agency_Hero.md",
  "Password_Manager_Video_Hero.md",
  "Lithos_Geology_Reveal_Hero.md",
  "Vanguard_Agency_Video_Hero.md",
  "VortxLab_Immersive_Landing.md",
  "Dental_Health_Clinic_Landing.md",
  "CozyPaws_Pet_Store_Hero.md",
  "Strip_Juice_Header.md",
  "LGPSM_Future_Forward_Fashion.md",
  "Verto_Scroll_Video_Landing.md",
  "Velora_Luxury_Car_Hero.md",
  "Portiva_Creative_Agency_Hero.md",
  "Paradiso_Newsletter_CTA.md",
  "Launchpad_Insights_Blog.md",
  "Airlines_Travel_Hero.md",
  "Relevance_AI_Hero.md",
  "Healcure_Medical_Hero.md",
  "Globalbank_Project_Hero.md",
  "Coreos_Construction_Hero.md",
  "Aesthetic_Login_Screen.md",
  "Clarion_AI_Landing.md",
  "Peakflow_Footer.md",
  "Tenlas_Footer.md",
  "Cortexa_FAQ.md",
  "Aurelion_Blog_Carousel.md",
  "Averra_Testimonials.md",
  "Designy_Footer.md",
  "Gulfselite_Jet_Hero.md",
  "Planor_Planner_Hero.md",
  "Adventra_Travel_Hero.md",
  "Cliently_Testimonials.md",
  "Zyphor_Productivity_Hero.md",
  "Alertix_Price_Alerts_Hero.md",
  "Brightly_Productivity_Hero.md",
  "Alumica_Fintech_Hero.md",
  "Scene_AI_Hero.md",
  "Lumina_Vision_Hero.md",
  "Qumica_Infrastructure_Hero.md",
  "Scalable_Saas_Hero.md",
]);

// A prompt carrying `onlyFor` is absent from availablePrompts above, so it is
// in neither the public gallery nor any count. It comes back for that one
// address, in the gallery only.
//
// This is a display rule and not a secret: the entry ships in the JS bundle
// like every other, and /api/prompt gates on whether the caller has PAID, not
// on this list. Fine for a scratch card to look at; nothing that matters
// belongs behind it.
const privatePromptsFor = (email) => {
  const who = email ? cleanEmail(email) : "";
  if (!who) return [];
  return prompts.filter((p) => p.onlyFor && cleanEmail(p.onlyFor) === who && isPromptAvailable(p));
};

function isPromptAvailable(item) {
  return Boolean(item.link) || AVAILABLE_FILES.has(item.file);
}

// The only list the site is allowed to show or count. `prompts` still holds
// entries whose markdown was never added to the repo — they must not be
// rendered, opened by URL, featured in the showcase, or counted in the copy
// that promises how many prompts a buyer gets.
// The "Voir le site en ligne" button in the prompt popup, which opens the built
// demo (lovable.app, vercel.app…). Shown on the entries that carry a `demo:`
// URL — and, below, what puts those entries first. Declared here rather than
// with the other switches because the sort reads it as the module loads.
const SHOW_DEMO_LINKS = true;

// Whose popup shows the demo as the LIVE SITE in an iframe instead of as a
// clip. Everyone keeps the "see the live site" link; this only changes what the
// popup renders above it, for the addresses listed here.
//
// A Set rather than one string so a second address costs nothing. Matching is
// done by canSeeLivePreviews, declared next to cleanEmail further down because
// it normalises through it.
//
// This is a display preference, NOT a security boundary: the demo URLs are
// already public on every one of those popups, and anyone can put an address in
// their own browser storage. Nothing private is gated on it, and nothing
// private should be.
const LIVE_PREVIEW_EMAILS = new Set(["teammoventoino1@gmail.com"]);

// Pinned prompts lead the gallery in the order they are written in `prompts`
// above — nothing reorders them, which is the point: "put this one first" has
// to mean first, and a pinned prompt with no demo yet would otherwise fall in
// behind every pinned one that has one.
//
// Everything under them sorts itself. Prompts with a live demo first — a design
// you can click through sells better than one you can only watch — then
// everything else. Inside each of those two blocks: newest first, by the day
// the file landed in git (src/prompt-added.json, regenerated with
// `node scripts/prompt-dates.mjs`). A hosted file not yet in the map is newer
// than everything in it; a link-only entry (no file) has no date and goes last
// of its block; ties (the initial import) keep array order.
// Moved up from beside the other preview helpers: the gallery sort below
// reads isStillPreview, and a const declared further down is still in its
// temporal dead zone when this array is built at module level.
// Query strings are matched too: CDNs hand out URLs like ".../clip.mp4?tag=29",
// which an endsWith check alone would misread as "not a video".
const hasPreviewExt = (url, exts) => Boolean(url) && exts.some((ext) => url.endsWith(ext) || url.includes(`${ext}?`));

// Some previews arrive through a resizing proxy that puts the real file in a
// query parameter and ends on the proxy's own options:
// "https://images.higgs.ai/?output=webp&url=<encoded original>&w=1280&q=85".
// The outer URL has no extension at all, so it has to be unwrapped first —
// otherwise the card silently falls back to the generated gradient.
const proxiedPreview = (url) => {
  const q = url ? url.indexOf("?") : -1;
  if (q < 0) return "";
  try {
    return new URLSearchParams(url.slice(q + 1)).get("url") || "";
  } catch {
    return "";
  }
};

// A resizing proxy also says what it CONVERTS to, and that is not what it was
// given: every higgs URL carries "output=webp" over a .png source and returns
// an ANIMATED webp. So the output parameter is read on its own, and it outranks
// both extensions below.
const proxyOutputExt = (url) => {
  const q = url ? url.indexOf("?") : -1;
  if (q < 0) return "";
  try {
    const out = new URLSearchParams(url.slice(q + 1)).get("output");
    return out ? `.${out.trim().toLowerCase()}` : "";
  } catch {
    return "";
  }
};

const PREVIEW_EXTS = [".mp4", ".webm", ".mov", ".png", ".jpg", ".jpeg", ".gif", ".webp"];

// The extension of the file a preview URL actually DELIVERS, from the three
// places it can be stated, most authoritative first:
//   1. the proxy's own "output" — what it converts to;
//   2. the URL's own extension — when nothing is proxied;
//   3. the extension of the original file, unwrapped from the proxy's "url".
//
// The order is the fix: read bottom-up, the 30 higgs previews came out as .png
// and counted as stills, so each one got a nine-second Ken Burns pan laid over
// a clip that was already moving. They are animated webp and now say so.
const deliveredExt = (url) => {
  const converted = proxyOutputExt(url);
  if (converted) return PREVIEW_EXTS.includes(converted) ? converted : "";
  const own = PREVIEW_EXTS.find((ext) => hasPreviewExt(url, [ext]));
  if (own) return own;
  const source = proxiedPreview(url);
  return PREVIEW_EXTS.find((ext) => hasPreviewExt(source, [ext])) || "";
};

// Which element the card mounts — a <video> or an <img>. That IS the container's
// business, so both read deliveredExt.
const isVideoPreview = (url) => [".mp4", ".webm", ".mov"].includes(deliveredExt(url));
const isImagePreview = (url) => [".png", ".jpg", ".jpeg", ".gif", ".webp"].includes(deliveredExt(url));

// Whether the preview MOVES, which the container does not settle: a .webp holds
// either one frame or an animation, and nothing in the URL says which. So this
// one reads the SOURCE and not deliveredExt — a converting proxy changes the
// container and cannot invent frames, so a .png handed to output=webp comes
// back a still webp however the file is now named.
//
// Classifying by the container is exactly the mistake that took the drift off
// the 30 higgs previews: their source is a .png, the proxy labels them .webp,
// and the card left them sitting there with no motion at all. .gif stays out
// because a gif genuinely carries its own animation, and drifting something
// already moving reads as a glitch.
const isStillPreview = (url) => hasPreviewExt(url, [".png", ".jpg", ".jpeg"]) || hasPreviewExt(proxiedPreview(url), [".png", ".jpg", ".jpeg"]);

const addedAt = (item) => PROMPT_ADDED[item.file] ?? (AVAILABLE_FILES.has(item.file) ? Infinity : 0);
const hasDemo = (item) => (SHOW_DEMO_LINKS && item.demo ? 1 : 0);
const isPinned = (item) => (item.pinned ? 1 : 0);
// Free days at the front of the monthly subscription. Keep identical to
// TRIAL_DAYS in api/_shared.js. It grants nothing on its own: the trial is a
// setting on the Whop plan, and this only lets the page say so.
//
// THE TRIAL MUST EXIST ON plan_QSRk1kJUpvHGF IN WHOP BEFORE THIS LEAVES 0.
// Everything below reads it, so one number switches the whole offer: at 0 the
// four showcase prompts are given away for an email, and above 0 nothing is
// given away and the whole catalogue is free for those days instead.
//
// All four of these live above availablePrompts rather than with the other
// catalogue switches further down: the sort reads them and runs at module
// level, so left in place they would still be in their temporal dead zone and
// the page would die before its first render.
const TRIAL_DAYS = 0;

// The four that were the giveaway. Nothing reads this now except a trial, if
// one is ever switched on again: it is the list the free days would cover.
// They no longer lead the gallery — that was a privilege of being free.
const SHOWCASE_FILES = [
  "Mapple_Headphone_Store.md",
  "Vantage_Dashboard_Signal_Hero.md",
  "Lithos_Geology_Reveal_Hero.md",
  "Kimi_Grido1_Racing_Systems.md",
];
const SHOWCASE_SET = new Set(SHOWCASE_FILES);
// Prompts anyone can copy, with no account and no email. Empty: nothing is
// given away, every prompt is behind the offer. A name put back here gets the
// "Free" badge and the place right after the lead card.
//
// The same names must be in the set in api/_shared.js, which is what actually
// lets /api/prompt hand them over — this one only unlocks the copy button.
const FREE_PROMPT_FILES = new Set([]);

// Whether the card moves BY ITSELF — a clip or a gif, as against a still that
// only gets the Ken Burns pan, and against an entry with no preview at all,
// which falls through to the generated gradient. A grid of moving tiles sells
// the catalogue; a still among them reads as a broken one, so the movers lead.
//
// Read from the same isStillPreview the card uses to decide whether to drift,
// so the order and the drift can never disagree about what moves.
const movesItself = (item) => (item.preview && !isStillPreview(item.preview) ? 1 : 0);
const availablePrompts = prompts
  .map((item, i) => ({ item, i }))
  // `onlyFor` entries are excluded here rather than in isPromptAvailable, which
  // means "the markdown exists". This list is what the public gallery renders
  // AND what every "N prompts" count is taken from, so a private card must not
  // be in it or the offer starts quoting a number nobody else can reach.
  .filter(({ item }) => isPromptAvailable(item) && !item.onlyFor)
  .sort(
    (a, b) =>
      // Pinned first — the newest work, which is what a returning visitor came
      // back for. Four cards used to outrank even the pins, because they were
      // the giveaway and an offer only works if it is seen first; with nothing
      // free they have no claim on the front and the rule is gone.
      //
      // Motion sorts inside the pinned block, so the gallery opens on a wall of
      // moving tiles. Within that, array order decides, and new entries go at
      // the top of `prompts` — so the newest prompt carrying a clip is the
      // first thing on the page.
      isPinned(b.item) - isPinned(a.item) ||
      // `lead` opens the gallery whatever its preview is: the one card chosen
      // to come first, even as a still among the clips.
      (b.item.lead ? 1 : 0) - (a.item.lead ? 1 : 0) ||
      movesItself(b.item) - movesItself(a.item) ||
      (isPinned(a.item) ? 0 : hasDemo(b.item) - hasDemo(a.item) || addedAt(b.item) - addedAt(a.item)) ||
      a.i - b.i,
  )
  .map(({ item }) => item);

// The free prompts, in catalogue order — empty while a trial is running, since
// then nothing is given away. With no trial they lead the gallery and carry a
// badge, which is the whole announcement: there is no popup. Filtered by
// availability, so a free prompt whose markdown is missing is not promised.
const freePromptItems = prompts.filter((item) => FREE_PROMPT_FILES.has(item.file) && isPromptAvailable(item));

// One product at three terms. Each carries only its own two numbers — what it
// is charged and what it is discounted from — and everything the page says
// about it is derived: the percentage on the chip, the per-day figure, the
// headline discount. Change a price and no other line has to be found.
//
// THESE MUST MATCH THE WHOP PLANS the checkout opens (api/_shared.js). The
// site only quotes a price; Whop is what charges it.
//
// `days` is what the per-day figure divides by, per term rather than one mean
// month: 30, 90 and 365 are the counts the offer was written against, and
// deriving 3 months from a 30.44-day mean would move a figure that is quoted.
//
// `retired` is the single place a term goes off sale: the card reads it for its
// `hidden`, and the headline discount skips it so the page cannot lead with a
// reduction no button offers. Its price stays defined — people are still on it,
// and their renewals still have to resolve. Mirror it in RETIRED_PLANS
// (api/_shared.js), which is what refuses a new checkout on it.
//
// `banner` is how the sticky bar names the term, which is not its card's
// period: "for a year" reads where "/ yr" does not.
//
// The ids are the ones written into every buyer's record, so they stay as they
// are however the offer is renamed: "m1" is the monthly plan and "m12" the
// annual one, and a subscriber stored under either keeps resolving.
//
// The annual was anchored at twelve times a 18.99 € month — the comparison a
// buyer makes anyway. It is written out as 227.88 now rather than computed: the
// month has been re-priced since, and an anchor that drifts with a live price
// stops being the number the annual's buyers were shown.
//
// `every` is how the headline finishes "All of Movento, …" when the term is the
// only offer on sale. `banner` names it as a price's unit ("le mois"), which is
// what a figure needs; this names it as a rhythm, which is what a sentence
// needs. Both are per-term so that the copy follows the line-up instead of
// being rewritten by hand every time it changes — that is exactly what went
// stale when the single offer stopped being the lifetime.
//
// A retired term's anchor is frozen at the figure its buyers actually saw.
// Live anchors are a real figure, nothing invented: the month's is its regular
// price, the year's is twelve of those months (29,99 x 12 = 359,88), which a
// visitor can check against the card beside it. A self-test holds it to that.
//
// Which line-up is on sale follows who sells it, read from CHECKOUT_PROVIDER
// at build time (exposed by vite.config.js) — the same variable api/_shared.js
// reads for RETIRED_PLANS, so the cards and the checkout switch together on
// the deploy that sets it:
//   (Historical: the line-up once depended on the processor; it no longer does.)
// The line-up is the same whoever sells it: the month and lifetime. What is off sale is
// said once, for here and the checkout (OFF_SALE, shared/prompt-pricing.js).
// The pricing A/B test (shared/pricing-test.js): drawn from this browser's
// visitor id, the same way the checkout draws it, so the price on the card is
// the price charged. B is offered lifetime alone, at PRICING_B_LIFETIME.
const PRICING_VARIANT = typeof window === "undefined" ? "A" : pricingVariant(visitorId());
// Counted once a visit, where the price is read: /pricing, or the window a
// locked prompt opens (api/saas.js "ab-view"). The base of its conversion rate.
function countPriceSeen() {
  if (!pricingTestOn()) return;
  try { const key = `movento_ab_${PRICING_TEST.id}`; if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { /* counted once server-side anyway */ }
  fetch(`${API_BASE_URL}/api/saas`, { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true, body: JSON.stringify({ action: "ab-view", visitor: visitorId() }) }).catch(() => {});
  track("pricing_ab_view", { variant: PRICING_VARIANT });
}
// No lifetime on sale (LIFETIME_ON_SALE).
const MONTH_ONLY = !LIFETIME_ON_SALE;
const offSale = (id) => !MONTH_ONLY && (OFF_SALE.includes(id) || (id === "m1" && PRICING_VARIANT === "B"));
const PLAN_TERMS = [
  // The month: unlimited copies, renewed every month. The months taken before
  // keep their own price.
  { id: "m1", price: PROMPT_MONTH_PRICE, anchor: PROMPT_MONTH_PRICE, days: 30, retired: offSale("m1"), banner: t("a month", "le mois"), every: t("every month.", "chaque mois.") },
  // The 3 months: off sale, MONTHLY_DAILY_COPIES prompt copies a day for those
  // who have it (api/prompt.js).
  { id: "m3", price: PRICE_QUARTER, anchor: PRICE_QUARTER, days: 90, retired: true, banner: t("for 3 months", "les 3 mois"), every: t("every 3 months.", "tous les 3 mois.") },
  // The year: unlimited copies.
  { id: "m12", price: PROMPT_YEAR_PRICE, anchor: PROMPT_YEAR_PRICE, days: 365, retired: offSale("m12"), banner: t("for a year", "l'année"), every: t("every year.", "chaque année.") },
];
const termOf = (id) => PLAN_TERMS.find((term) => term.id === id);
const discountOf = (id) => {
  const term = termOf(id);
  return Math.round((1 - term.price / term.anchor) * 100);
};
// Lifetime, on sale beside the subscriptions. Declared up here rather than beside the
// retired prices further down because the headline discount reads it, and a
// const declared below it is still in its temporal dead zone when runSelfTests
// runs at module level.
//
// One flag retires it, the way `retired` does for a term: the card, the
// headline discount and the featured offer all read it, so none of them can
// disagree about whether it is for sale. Mirror it in RETIRED_PLANS
// (api/_shared.js), which is what refuses a checkout on it.
// On sale with every processor. Off sale, lifetime members
// keep their access, their ebook and their support.
const LIFETIME_RETIRED = MONTH_ONLY;
// The archived Black Friday campaign also covered the lifetime + options offer.
const LIFETIME_RISE_AT = "2026-12-01T00:00:00+01:00";
const LIFETIME_RISEN = Date.now() >= Date.parse(LIFETIME_RISE_AT);
// The Christmas offer is lifetime's.
const CHRISTMAS_PROMO = !MONTH_ONLY && christmasPromoActive();
// Whether lifetime costs more after Christmas. Only then does the page announce
// a later price and count down to it: no countdown to a price that stays.
const LIFETIME_RISES = !MONTH_ONLY && lifetimePriceRises();
const PRICE_LIFETIME = PRICING_VARIANT === "B" ? PRICING_B_LIFETIME : lifetimePromptPrice();
const PRICE_LIFETIME_PLUS = LIFETIME_RISEN ? 199 : 149;
// The prices they go up to, while the offer runs; null once they have.
const PRICE_LIFETIME_NEXT = LIFETIME_RISEN ? null : PRICE_LIFETIME;
const PRICE_LIFETIME_PLUS_NEXT = LIFETIME_RISEN ? null : 199;
const BLACK_FRIDAY = !LIFETIME_RISEN;

// The figure the page leads with — the best of everything a button actually
// offers, so it can never promise a reduction no card gives. Lifetime counts
// only while it is on sale; it used to be spread in unconditionally, which was
// right while it was the one offer and wrong the moment it was not.
const LIVE_TERMS = PLAN_TERMS.filter((term) => !term.retired);
const LIVE_DISCOUNTS = LIVE_TERMS.map((term) => discountOf(term.id));
// Math.max of nothing is -Infinity, so the list is counted before it is spread:
// with nothing on sale the chip has to read 0, not minus infinity.
const BEST_DISCOUNT = LIVE_DISCOUNTS.length ? Math.max(...LIVE_DISCOUNTS) : 0;

// What the sticky bar quotes and what the price anchor divides by: the term the
// page pushes while one is on sale, and the lifetime once none is. FEATURED_TERM
// is null in that case rather than pointing at a retired plan — nothing should
// have to guess which of the plans nobody can buy is the "featured" one.
// The month is on sale but is not what the page pushes while lifetime is: at
// 89 € once, lifetime costs about three months, and the hero, the featured
// card and the anchor all lead with it.
// Lifetime is the offer pushed: no term is featured while it is on sale.
const FEATURED_TERM = LIFETIME_RETIRED ? LIVE_TERMS.find((term) => term.id === "m1") || LIVE_TERMS[0] || null : null;
// Falls back to the lifetime only because something has to be quoted when no
// term is on sale. While the lifetime is retired too, nothing is for sale at
// all and the sticky bar is moot.
const FEATURED_OFFER = FEATURED_TERM || { price: PRICE_LIFETIME, banner: t("for life", "à vie") };
// What each term is owed beyond the catalogue. Keep identical to EBOOK_KINDS
// and SUPPORT_KINDS in api/_shared.js, which decide what gets stored.
//
// The monthly term carries both: it is the only offer on sale, its card promises
// them in as many words, and it bills on the Whop product sold as "Abonnement
// 3 Mois + EBOOK" — a promise made on the page the buyer pays on. It is also
// what makes mergeKind (api/_shared.js) safe, since every past buyer of that
// plan now resolves to "m1".
//
// The three-month term keeps the ebook for the same reason. Both lists carry
// the retired plans that were sold carrying them: retiring an offer never takes
// an extra back off the people who paid for it.
//
// Declared here rather than beside earnedEbook, which is where they read best:
// runSelfTests calls that function at module level, and a const declared
// further down the file is still in its temporal dead zone by then — which
// throws before the first render and takes the whole page with it.
const EBOOK_KINDS = new Set(["m1", "m3", "m12", "lifetime", "yearly"]);
const SUPPORT_KINDS = new Set(["m1", "m3", "m12", "lifetime", "yearly"]);

// Retired. Their prices stay defined because the cards, the ebook rule and the
// access checks still reference the plans for the people who are on them —
// they keep their access and keep being billed by Whop; the site simply stops
// offering them to anyone new.
const PRICE_YEARLY = 99;
const PRICE_MONTHLY = 21.99;
// A price the way an invoice writes it: two decimals when the figure has any,
// none when it is round. 29.9 has to read "29,90€" — a price a digit short
// reads as a typo, which is the last thing a buy button should look like.
const eur = (euros) => amountTag(priceIn(euros, CURRENCY));
// A figure already in the visitor's currency (a price split in ten, the gap
// between two prices): converted once, never twice.
const amountTag = (n, currency = CURRENCY) => {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2);
  if (currency === "USD") return t(`$${s}`, `${s.replace(".", ",")}\u00a0$`);
  return t(`€${s}`, `${s.replace(".", ",")}\u00a0€`);
};
// "soit 0,63€ par jour" — the smallest way to read a price, and the reason a
// three-month term reads as cheaper than a monthly one at a glance.
const perDayOf = (id) => {
  const term = termOf(id);
  return t(`${eur((term.price / term.days).toFixed(2))} / day`, `${eur((term.price / term.days).toFixed(2))} / jour`);
};

// The discount announced on /pricing. It must match CHECKOUT_PROMO_CODE in
// api/_shared.js, which is what actually gets applied — announcing a code the
// checkout does not add is the one failure mode that costs trust. Set the code
// to "" here and there to stop announcing and applying it.
const PROMO_CODE = "";
const PROMO_PERCENT = 10;

// A pack of prompts, without the catalogue. One Whop product covers every
// prompt: the buyer pays once, then picks which prompts the purchase unlocks,
// one at a time.
//
// OFF — not on sale anywhere: not the plan grid, not the prompt popup, not the
// paywall trip.
//
// This switch only controls where it is OFFERED. Every path that spends a
// credit already bought (the /choose screen, the "il te reste N prompts"
// banner, the copy button) keys off promptCredits instead, and the API side is
// untouched, so anyone holding an unspent pack keeps it and can still claim.
//
// Turning it back on is one word. The checkout link ships in api/_shared.js
// (Whop plan_duNdZcsNAOPSx); WHOP_PACK_URL only overrides it. PROMPT_PACK_SIZE
// must match the constant of the same name in api/_shared.js, which is what
// actually credits the buyer — announcing three and crediting one is the one
// failure mode that costs trust.
const PROMPT_PACK_ENABLED = false;

const PROMPT_PACK_SIZE = 3;
const PROMPT_PACK_PRICE = 19.99;

// What the catalogue gives whoever holds it, on any plan. Every card states
// the whole offer rather than a price alone, so this is repeated on all of
// them and what a card adds under it is exactly what the plan buys.
// The catalogue size rounded down to the ten, so the line stays true between
// two additions without being edited: 226 prompts reads "220+".
const CATALOGUE_COUNT = `${Math.floor(availablePrompts.length / 10) * 10}+`;
const FEATURE_BACKGROUNDS = t("Animated backgrounds", "Backgrounds animés");
const FEATURE_APPS = t("Access to apps", "Accès aux apps");
// Movento MCP comes with the plans on sale (MCP_PLANS, shared/prompt-pricing.js).
const FEATURE_MCP = t("Movento MCP included", "MCP Movento offert");
// Fair use on the 3 months, enforced by api/prompt.js
// from the same MONTHLY_DAILY_COPIES (shared/prompt-pricing.js).
const FAIR_USE_DAILY_COPIES = MONTHLY_DAILY_COPIES;
const FEATURE_FAIR_USE = t(`${FAIR_USE_DAILY_COPIES} prompts of your choice a day`, `${FAIR_USE_DAILY_COPIES} prompts au choix par jour`);
const FEATURE_UNLIMITED = t("Unlimited prompts access", "Accès illimité aux prompts");
const FEATURE_CLIENT_WORK = t("For personal & client work", "Pour tes projets perso & clients");
// Lifetime only: its holder can ask for a prompt made to order (api/_custom.js),
// for the site they choose. The card shows it in a panel of its own. Never said
// to be included or free: it is not (LIFETIME_PROMPT_DAYS, shared/prompt-pricing.js).
const FEATURE_MONTHLY = t("You can ask for a made-to-order prompt", "Tu peux demander un prompt sur mesure");
const CATALOGUE_FEATURES = [
  FEATURE_UNLIMITED,
  FEATURE_APPS,
  FEATURE_BACKGROUNDS,
  FEATURE_MCP,
  t("Prompt + site ready to deploy", "Prompt + site prêt à déployer"),
  t("Optimized for Lovable, Cursor, Claude & Shopify", "Optimisé pour Lovable, Cursor, Claude & Shopify"),
  t("New prompts added continuously", "Nouveaux prompts en continu"),
  // The licence in the CGV (section 8): sites for yourself or for clients,
  // commercial use included.
  FEATURE_CLIENT_WORK,
];
// How a feature row is marked on the card: a "new" tag on what was added
// lately, bold on the line a buyer is looking for before paying.
const NEW_FEATURES = new Set([FEATURE_MONTHLY, FEATURE_APPS, FEATURE_BACKGROUNDS, FEATURE_MCP]);
// What lifetime + options holds beyond the catalogue, written as rows of the
// card like everything else it includes (the four options of ADDONS, granted
// with it; keep the wording in step with them).
// The clients first: it is what the plan sells on.
const FEATURE_FIND_CLIENTS = t("We find your clients: local businesses to contact, message ready", "On te trouve tes clients : des entreprises à démarcher, message prêt");
const PLUS_FEATURES = [
  FEATURE_FIND_CLIENTS,
  t("Prompts adapted for you by AI (50)", "Prompts adaptés pour toi par l'IA (50)"),
  t("Freelance kit: quote, contract, messages", "Kit freelance : devis, contrat, messages"),
  t("Agency licence: you + 4 teammates", "Licence agence : toi + 4 personnes"),
];
const STRONG_FEATURES = new Set([FEATURE_MONTHLY, FEATURE_CLIENT_WORK, ...PLUS_FEATURES]);

// The subscriptions renew, so they can be stopped. Lifetime is paid once and
// has nothing to cancel, which is why it does not share this list.
const BASE_FEATURES = CATALOGUE_FEATURES;

// Lifetime + options is sold on Mollie only, the one checkout that grants the
// options. Read from the build's variable directly: CHECKOUT_PROVIDER_PUBLIC
// is declared further down.
// Off sale: the options are offered after the lifetime payment instead
// (PostPurchaseOptions on /success). Mirrored by RETIRED_PLANS in
// api/_shared.js. Buyers keep the options they got with it.
const LIFETIME_PLUS_ON_SALE = false;
const plans = [
  {
    id: "m1",
    // Hidden from the term's own `retired` flag so the card and the headline
    // discount can never disagree. Keep in step with RETIRED_PLANS in
    // api/_shared.js — a card shown here whose plan is retired there is a
    // button the checkout refuses.
    hidden: Boolean(termOf("m1").retired),
    name: t("Monthly", "Mensuel"),
    subtitle: t("Unlimited prompts, month by month", "Prompts illimités, mois par mois"),
    price: eur(termOf("m1").price),
    period: t("/ mo", "/ mois"),
    perDay: perDayOf("m1"),
    // What the buyer is actually agreeing to, in the line directly under the
    // price. With a trial that is three facts, not one: nothing today, how
    // much of the catalogue the free days actually cover, and what is taken on
    // the day they end. "3 days free" alone is the half that gets a card
    // entered and a refund asked for, and "3 days free" over all 200 prompts
    // would be the half that is not even true.
    billedNote: TRIAL_DAYS > 0
      ? t(`${TRIAL_DAYS} days free on ${SHOWCASE_FILES.length} prompts, then ${eur(termOf("m1").price)} a month`, `${TRIAL_DAYS} jours gratuits sur ${SHOWCASE_FILES.length} prompts, puis ${eur(termOf("m1").price)} par mois`)
      : t("Every month, cancel anytime", "Chaque mois, résiliable à tout moment"),
    badge: TRIAL_DAYS > 0 ? t(`${TRIAL_DAYS} days free`, `${TRIAL_DAYS} jours offerts`) : undefined,
    cta: TRIAL_DAYS > 0
      ? t(`Start the ${TRIAL_DAYS} free days`, `Commencer les ${TRIAL_DAYS} jours gratuits`)
      : t("Get the monthly plan", "Prendre l'offre mensuelle"),
    featured: false,
    features: BASE_FEATURES,
    // Both used to be withheld here, to leave the annual something to sell.
    // With the month as the only offer there is nothing to hold them back for,
    // and its Whop product was sold carrying the ebook. EBOOK_KINDS and
    // SUPPORT_KINDS are what honour them — a card may not promise either
    // without its id in those sets, and a self-test below enforces that.
    perk: t("Direct support included", "Support direct inclus"),
    bonus: t("Free bonus ebook included", "Ebook offert inclus"),
  },
  {
    id: "m3",
    hidden: Boolean(termOf("m3").retired),
    name: t("3 months", "3 mois"),
    subtitle: FEATURE_FAIR_USE,
    price: eur(termOf("m3").price),
    period: t("/ 3 mo", "/ 3 mois"),
    perDay: perDayOf("m3"),
    billedNote: t("Every 3 months, cancel anytime", "Tous les 3 mois, résiliable à tout moment"),
    cta: t("Get 3 months access", "Prendre l'accès 3 mois"),
    featured: false,
    // The catalogue, with fair use in place of "unlimited".
    features: BASE_FEATURES.map((f) => (f === FEATURE_UNLIMITED ? FEATURE_FAIR_USE : f)),
    perk: t("Direct support included", "Support direct inclus"),
    // Its Whop product is sold as "Abonnement 3 Mois + EBOOK", so the promise is
    // already made where the buyer pays. EBOOK_KINDS is what honours it.
    bonus: t("Free bonus ebook included", "Ebook offert inclus"),
  },
  {
    id: "m12",
    // On sale from the term's own flag, like the two above it: one place
    // retires a term, and nothing on the page can disagree with it. The card
    // in the middle: unlimited like lifetime, for as long as it is renewed.
    hidden: Boolean(termOf("m12").retired),
    name: t("Yearly access", "Accès annuel"),
    subtitle: t("Unlimited prompts, for a year", "Prompts illimités, pendant un an"),
    price: eur(termOf("m12").price),
    period: t("/ yr", "/ an"),
    perDay: perDayOf("m12"),
    billedNote: t("Every year, cancel anytime", "Tous les ans, résiliable à tout moment"),
    cta: t("Subscribe yearly", "S'abonner à l'année"),
    featured: false,
    features: BASE_FEATURES,
    // Tied to the term rather than to the product, so it stays on the card that
    // carries it and nowhere else. SUPPORT_KINDS is what honours it.
    perk: t("Direct support included", "Support direct inclus"),
    bonus: t("Free bonus ebook included", "Ebook offert inclus"),
  },
  {
    id: "yearly",
    // No longer sold. Kept defined so existing annual subscribers still resolve
    // — that is what keeps their access, their ebook and their support. Mirrored
    // by RETIRED_PLANS in api/_shared.js, which refuses a new checkout on it.
    hidden: true,
    name: t("Yearly", "Annuel"),
    price: eur(PRICE_YEARLY),
    period: t("/ yr", "/ an"),
    billedNote: t("billed once a year", "facturé une fois par an"),
    badge: t("Best value", "Meilleur rapport"),
    description: t("Build premium AI websites all year long.", "Créez des sites premium toute l'année."),
    cta: t("Get the annual plan", "Prendre l'offre annuelle"),
    featured: true,
    // What the annual has that the monthly does not, stated plainly. Both were
    // the lifetime plan's differentiators; they are the annual's now.
    perk: t("Direct support included", "Support direct inclus"),
    perkDesc: t("A question, a prompt that will not behave, a second look at your site — write and a real person answers.", "Une question, un prompt qui ne veut pas, un avis sur ton site — tu écris et une vraie personne te répond."),
    bonus: t("Free bonus ebook included", "Ebook offert inclus"),
    bonusDesc: t("Learn to build your site, sell it, land clients and manage it — A to Z.", "Apprends à créer ton site, le vendre, trouver des clients et le gérer — de A à Z."),
    features: [t("Full Movento catalog", "Catalogue Movento complet"), t("Year-round updates", "Mises à jour toute l'année"), t("New premium categories", "Nouvelles catégories premium"), t("Optimized for Lovable, Cursor, Claude & Shopify", "Optimisé pour Lovable, Cursor, Claude & Shopify"), t("Cancel anytime", "Résiliez à tout moment")],
  },
  {
    id: "lifetime",
    // On sale, from LIFETIME_RETIRED like the terms are from their own flag —
    // one place retires an offer, and the card, the headline discount and the
    // featured offer cannot disagree about it. Mirrored by RETIRED_PLANS in
    // api/_shared.js, which would refuse the checkout while this is hidden.
    hidden: LIFETIME_RETIRED,
    name: t("Lifetime access", "Accès à vie"),
    subtitle: t("Unlimited prompts + made-to-order on request", "Prompts illimités + sur mesure à la demande"),
    price: eur(PRICE_LIFETIME),
    // The price that takes effect when the holiday offer ends.
    nextPrice: LIFETIME_RISES ? eur(PRICE_LIFETIME_STANDARD) : undefined,
    nextWhen: t("From 2 January, lifetime access will cost", "À partir du 2 janvier, l'accès à vie coûtera"),
    deadline: LIFETIME_RISES ? LIFETIME_PROMO_END : undefined,
    // No struck price: see LIFETIME_RISE_AT.
    // No chip: struck against two years of the annual its reduction is small
    // beside the terms', and the card sells on "paid once" instead.
    period: t("forever", "à vie"),
    // No per-day figure: the term it would divide by is the rest of your life.
    // The line the other cards use for their renewal says so instead.
    billedNote: LIFETIME_RISES
      ? t(`During the offer you pay ${eur(PRICE_LIFETIME)} once and keep access for life, nothing more to pay.`, `Pendant l'offre, tu paies ${eur(PRICE_LIFETIME)} une seule fois et tu gardes l'accès à vie, rien d'autre à payer.`)
      : BLACK_FRIDAY
      ? t(`Black Friday · one payment, then ${eur(PRICE_LIFETIME_NEXT)} from 1 December`, `Black Friday · paiement unique, puis ${eur(PRICE_LIFETIME_NEXT)} dès le 1er décembre`)
      : t("One payment, no subscription", "Paiement unique, sans abonnement"),
    cta: t("Pay once, enjoy for life", "Paie une fois, profite à vie"),
    // Only one ribbon per row. It is the lifetime's: of the two offers it is
    // the one worth steering a buyer to, and "best value" is arithmetic anyone
    // can check against the card beside it — unlike "most chosen", which would
    // be a claim about other buyers that nothing here measures.
    // During Christmas the gold "Offre de Noël" is on the card already; this
    // pill says it is the one we recommend.
    badge: CHRISTMAS_PROMO ? t("Recommended", "Recommandé") : BLACK_FRIDAY ? "Black Friday" : t("Best value", "Le plus avantageux"),
    // Put forward only where lifetime + options is not sold.
    featured: !LIFETIME_PLUS_ON_SALE,
    // Its two extras go after support and the ebook, as the last rows. The
    // request for a made-to-order prompt comes first: no other plan has it.
    features: [FEATURE_MONTHLY, ...CATALOGUE_FEATURES],
    extras: [t("Lifetime updates", "Mises à jour à vie"), t("Early access to new prompts before everyone else", "Accès anticipé aux nouveaux prompts avant tout le monde")],
    // Stated plainly rather than buried in the list above. The descriptions the
    // card used to carry are gone: they were most of its height, and beside
    // three shorter cards that read as a mistake rather than as generosity.
    perk: t("Priority support", "Support prioritaire"),
    bonus: t("Free bonus ebook included", "Ebook offert inclus"),
  },
  {
    // Lifetime with every option: the same access, and the four options
    // granted with it (api/_shared.js, plan lifetime_plus). The card the page
    // puts forward.
    id: "lifetime_plus",
    // Sold on Mollie only, the one checkout that grants the options.
    hidden: LIFETIME_RETIRED || !LIFETIME_PLUS_ON_SALE,
    name: t("Lifetime + options", "À vie + options"),
    subtitle: t("Every prompt, and we find your clients", "Tous les prompts, et on te trouve tes clients"),
    price: eur(PRICE_LIFETIME_PLUS),
    period: t("forever", "à vie"),
    billedNote: BLACK_FRIDAY
      ? t(`Black Friday · one payment, then ${eur(PRICE_LIFETIME_PLUS_NEXT)} from 1 December`, `Black Friday · paiement unique, puis ${eur(PRICE_LIFETIME_PLUS_NEXT)} dès le 1er décembre`)
      : t("One payment, no subscription", "Paiement unique, sans abonnement"),
    cta: t("Take it all, for life", "Tout prendre, à vie"),
    badge: t("All included", "Tout compris"),
    featured: true,
    features: [...PLUS_FEATURES, ...CATALOGUE_FEATURES],
    extras: [t("Lifetime updates", "Mises à jour à vie"), t("Early access to new prompts", "Accès anticipé aux nouveautés")],
    perk: t("Direct support included", "Support direct inclus"),
    bonus: t("Free bonus ebook included", "Ebook offert inclus"),
  },
  {
    id: "pack",
    // On sale in the plan grid, alongside lifetime and on the same terms as
    // every other surface that offers it — the popup and the paywall trip.
    // Follows the kill switch so turning the pack off removes it everywhere at
    // once rather than leaving a card that cannot be bought.
    hidden: !PROMPT_PACK_ENABLED,
    name: t(`${PROMPT_PACK_SIZE} prompts`, `${PROMPT_PACK_SIZE} prompts`),
    price: eur(PROMPT_PACK_PRICE),
    period: t("once", "une fois"),
    description: t(`${PROMPT_PACK_SIZE} prompts of your choice, yours forever.`, `${PROMPT_PACK_SIZE} prompts de ton choix, à toi pour toujours.`),
    cta: t("Get the pack", "Prendre le pack"),
    featured: false,
    features: [t(`${PROMPT_PACK_SIZE} prompts of your choice`, `${PROMPT_PACK_SIZE} prompts de ton choix`), t("Pick them after checkout", "Tu les choisis après paiement"), t("Yours forever", "À toi pour toujours"), t("Instant access", "Accès immédiat"), t("No subscription", "Sans abonnement")],
  },
  {
    id: "monthly",
    // No longer sold. Kept defined for the same reason as the annual above:
    // the people already on it must keep resolving. Mirrored by RETIRED_PLANS
    // in api/_shared.js.
    hidden: true,
    name: t("Monthly", "Mensuel"),
    price: eur(PRICE_MONTHLY),
    period: t("/ mo", "/ mois"),
    billedNote: t("billed every month", "facturé chaque mois"),
    badge: t("Flexible", "Flexible"),
    description: t("Full access to the catalog, billed monthly. Cancel anytime.", "Accès complet au catalogue, facturé chaque mois. Résiliez à tout moment."),
    cta: t("Get the monthly plan", "Prendre l'offre mensuelle"),
    featured: false,
    features: [t("Access to all prompts", "Accès à tous les prompts"), t("New prompts added regularly", "Nouveaux prompts ajoutés régulièrement"), t("One-click prompt copy", "Copie en un clic"), t("Cancel anytime", "Résiliez à tout moment")],
  },
];

// Plans without a configured Whop checkout link are hidden rather than shown
// with a button that would fail.
const visiblePlans = plans.filter((plan) => !plan.hidden);
// Tailwind only sees literal class names, so pick whole strings.
// Below 768px the cards stack, one per row, as on motionsites.ai: lifetime, the
// plan put forward, then comes first (useStacked, in PricingPage).
const planGridBase = "grid-cols-1";
// From 768px they sit side by side like motionsites.ai's: cards 364 px wide
// with 24 px between them, the row as wide as its cards (752 px for two, 1140
// px for three). Three and four pair off at md, and run in one row at lg for
// three, at xl for four (four at 1024 px break every line): the third of three,
// lifetime, has a row of its own at md (PlanCard).
const planGridMd = visiblePlans.length === 1 ? "md:grid-cols-1" : "md:grid-cols-2";
const planGridLg = visiblePlans.length === 3 ? "lg:grid-cols-3" : visiblePlans.length === 4 ? "xl:grid-cols-4" : "";
const planGridWidth = visiblePlans.length === 1 ? "max-w-[420px]" : visiblePlans.length === 2 ? "max-w-[752px]" : visiblePlans.length === 4 ? "max-w-[752px] xl:max-w-[1240px]" : "max-w-[752px] lg:max-w-[1140px]";
// With one offer on sale there is nothing to choose between and nothing to be
// the best value of, so the comparison copy steps aside. Derived rather than
// hardcoded: bringing a plan back out of hiding restores it on its own.
const isSinglePlan = visiblePlans.length === 1;
const SEE_PLANS = isSinglePlan ? t("See the offer", "Voir l'offre") : t("See the plans", "Voir les offres");
// The term the one offer runs on, when the one offer is a subscription. The
// copy that speaks for "the offer" reads this instead of restating it: the
// headline said "for life." in so many words, which was true for exactly as
// long as the lifetime was the single offer.
const soloTerm = isSinglePlan ? termOf(visiblePlans[0].id) : null;

// Looked up by id rather than taken from visiblePlans: the popup and the
// paywall trip offer it on their own, whether or not it is currently in the
// grid.
const packPlan = plans.find((plan) => plan.id === "pack");
const lifetimePlan = plans.find((plan) => plan.id === "lifetime" && !plan.hidden);
const yearlyPlan = plans.find((plan) => plan.id === "yearly" && !plan.hidden);
const monthlyPlan = plans.find((plan) => plan.id === "monthly" && !plan.hidden);

// Pricing card used across every purchase surface (paywall modal, pricing
// section, /pricing page). Laid out in four quiet bands — identity, price,
// action, then what you get — separated by hairlines rather than by boxes, so
// nothing is dropped to make it look calm.
// The time left on an offer, to its real end (the price changes by itself at
// that moment: lifetimePromptPrice). Gone once the offer is over.
function useTimeLeft(end) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!end) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [end]);
  const ms = Math.max(0, (end || 0) - now);
  const s = Math.floor(ms / 1000);
  return { over: !end || ms <= 0, d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}
function PromoCountdown({ end, className = "", festive = false }) {
  const left = useTimeLeft(end);
  if (left.over) return null;
  const cells = [[left.d, t("days", "jours")], [pad2(left.h), t("hrs", "h")], [pad2(left.m), t("min", "min")], [pad2(left.s), t("sec", "s")]];
  return (
    <div className={`rounded-[20px] p-4 ${festive ? "bg-[#071a13]/70 shadow-[inset_0_0_0_1px_rgba(229,200,132,0.26)]" : "bg-white/[0.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"} ${className}`} role="timer" aria-label={t("Time left on the offer", "Temps restant sur l’offre")}>
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-white/55">{t("Offer ends in", "Offre valable encore")}</p>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {cells.map(([v, label]) => (
          <div key={label} className="rounded-xl bg-black/30 py-2.5 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
            <span className="block text-[20px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-white">{v}</span>
            <span className="mt-1 block text-[10.5px] font-medium text-white/55">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
function PromoTimeLeftInline({ end }) {
  const left = useTimeLeft(end);
  if (left.over) return null;
  return <span className="tabular-nums">{left.d > 0 ? `${left.d} ${t("d", "j")} ` : ""}{pad2(left.h)}:{pad2(left.m)}:{pad2(left.s)}</span>;
}

// The Christmas lifetime card's decorations: a garland of lights along the
// top, and snow falling slowly through the card (index.css mv-snow).
const GARLAND = ["#ffdc81", "#f36969", "#8ee5ba", "#ffd879", "#8dcfff", "#f17777", "#ffe39a", "#9ee4c4", "#ffce70", "#f36969", "#8dcfff"];
const SNOW = Array.from({ length: 16 }, (_, i) => ({ left: `${(i * 61) % 100}%`, size: 2 + (i % 3), delay: `${-(i * 1.37) % 9}s`, duration: `${8 + (i % 5) * 1.6}s`, drift: `${((i % 4) - 1.5) * 12}px`, opacity: 0.35 + (i % 3) * 0.2 }));
function ChristmasDecor() {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {SNOW.map((f, i) => <span key={i} className="mv-snow" style={{ left: f.left, width: f.size, height: f.size, opacity: f.opacity, animationDelay: f.delay, animationDuration: f.duration, "--drift": f.drift }} />)}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-12 overflow-hidden">
        <svg viewBox="0 0 470 40" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-10 w-full"><path d="M-10 2 Q 115 45 235 9 Q 355 45 480 2" fill="none" stroke="#839b76" strokeWidth="1.5" /></svg>
        <div className="absolute inset-x-0 top-[13px] flex justify-around px-3">
          {GARLAND.map((color, i) => <span key={i} className="mv-twinkle h-2.5 w-2 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 10px 3px ${color}88`, animationDelay: `${i * 170}ms`, transform: `translateY(${[0, 6, 10, 11, 9, 4, 9, 11, 10, 6, 0][i]}px)` }} />)}
        </div>
      </div>
    </>
  );
}

// What only lifetime has, on its card: asking for a prompt made to order, white
// on the dark card so that it is read before the list.
function MonthlyPromptPanel({ className = "" }) {
  return (
    <div data-monthly-prompt className={`overflow-hidden rounded-[20px] bg-[#F5F5F5] text-black ${className}`}>
      <VoteShots className="aspect-[16/7] w-full bg-black/10" />
      <div className="px-5 pb-5 pt-4">
        <p className="text-[23px] font-bold leading-[1.1] tracking-[-0.035em] [text-wrap:balance]">{t("Ask for a prompt of your own", "Demande ton prompt\u00a0sur\u00a0mesure")}</p>
        <p className="mt-2 text-[15px] leading-[1.45] text-black/75">{t("A site in mind that is not in the library? Tell us which one: we create it and show you the result.", "Un site en tête qui n'est pas dans la bibliothèque ? Dis-nous lequel : on le crée et on te montre le résultat.")}</p>
      </div>
    </div>
  );
}

// The plan card, laid out on the motionsites.ai pricing card: 24 px padding and
// radius, a 20 px title, a dashed rule, a 42 px price, a 48 px button and a
// list of 14 px rows 16 px apart. Flat panels (#262626, the plan put forward a
// step lighter, #303030) rather than glows, so the cards read as one row.
// `wide`: alone on its row between 768 and 1023 px, its list in two columns.
function PlanCard({ plan, onBuy, loading, featured, pricingPage = false, wide = false, applePay = null }) {
  // Nothing to line up with, and no other card to be the best of.
  const highlight = featured && !isSinglePlan;
  // The coloured button: on the plan put forward, or on the only plan there is.
  const primary = highlight || isSinglePlan;
  // One list, one tick per row, in the order a buyer reads it: the catalogue,
  // support and the ebook, then what only this plan adds.
  const monthly = Boolean(plan.features?.includes(FEATURE_MONTHLY));
  const rows = [...(plan.features || []).filter((f) => f !== FEATURE_MONTHLY), plan.perk, plan.bonus, ...(plan.extras || [])].filter(Boolean);
  // The options are rows of the lifetime + options card (PLUS_FEATURES). On
  // the month they are offered after the payment, on /success
  // (PostPurchaseOptions), not here.
  return (
    <div id={plan.id} className={`relative isolate flex scroll-mt-32 flex-col overflow-hidden rounded-[24px] p-6 lg:max-xl:p-5 ${highlight ? "bg-[#303030]" : "bg-[#262626]"} ${wide ? "md:max-lg:col-span-2" : ""}`}>
      <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-2 xl:gap-x-3">
        <h2 className="text-xl font-bold leading-7 text-[#F5F5F5]">{plan.name}</h2>
        {(highlight || pricingPage && plan.badge) && <span className="shrink-0 whitespace-nowrap rounded-full bg-[linear-gradient(135deg,#FF6535_0%,#415FFF_50%,#D898FF_100%)] px-2.5 py-1 text-xs font-semibold text-white xl:px-3">{plan.badge || t("Best deal", "Meilleure offre")}</span>}
      </div>
      {(plan.subtitle || plan.description) && <p className={`mb-4 text-sm leading-relaxed ${monthly ? "font-medium text-[#F5F5F5]" : "text-[#ABABAB]"}`}>{plan.subtitle || plan.description}</p>}

      <div className={`mb-6 border-t border-dashed border-[#ABABAB]/20`} />

      {/* Only the plan the page puts forward carries a struck price: the old
          figure beside the new one, same size, so the drop reads at a glance. */}
      <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {(plan.nextPrice || plan.originalPrice) && <span className="text-[42px] font-bold leading-none tracking-[-0.02em] text-[#ABABAB] line-through decoration-2">{plan.nextPrice || plan.originalPrice}</span>}
        <span data-price className={`text-[42px] font-bold leading-none tracking-[-0.02em] text-[#F5F5F5]`}>{plan.price}</span>
        {plan.nextPrice ? <span className="text-sm text-[#ABABAB]">{t("once, for life", "une fois, à vie")}</span> : plan.period && <span className="text-sm text-[#ABABAB]">{plan.period}</span>}
      </div>
      {plan.nextPrice && <p className="text-sm leading-5 text-[#ABABAB]">{plan.nextWhen} {plan.nextPrice}.</p>}
      {plan.deadline && <PromoCountdown end={plan.deadline} className="mt-4" />}
      {plan.billedNote && <p className={`text-sm leading-5 text-[#ABABAB] ${plan.deadline || plan.nextPrice ? "mt-3" : ""}`}>{plan.billedNote}</p>}

      <PlanApplePay order={applePay} from="plan_card" className="mt-6 flex-none">
      <button
        onClick={() => onBuy(plan)}
        disabled={loading}
        className={`flex h-12 w-full items-center justify-center gap-1.5 rounded-[20px] px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${primary ? "bg-[linear-gradient(135deg,#FF6535_0%,#415FFF_50%,#D898FF_100%)] text-white hover:opacity-90" : "bg-white text-black hover:opacity-90"}`}
      >
        {loading ? t("Loading…", "Chargement…") : plan.cta}
      </button>
      </PlanApplePay>
      {/* The guarantee the refund policy (/remboursement) already gives,
          said where the decision is made. */}
      <a href="/remboursement" className="mt-4 inline-flex items-center justify-center gap-1.5 self-center text-xs font-medium text-[#ABABAB] transition hover:text-white">
        <Icon name="shield" className="h-3.5 w-3.5 text-emerald-300" /> {t(`Money back within ${LEGAL.refundDays} days`, `Satisfait ou remboursé ${LEGAL.refundDays} jours`)}
      </a>

      {monthly && <MonthlyPromptPanel className="mt-5" />}

      <ul className={`mt-6 flex flex-1 flex-col gap-4 ${wide ? "md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:gap-x-8" : ""}`}>
        {rows.map((feat) => (
          <li key={feat} className="flex items-start gap-2.5">
            <Icon name="tick" className={`mt-0.5 h-4 w-4 flex-none text-[#F5F5F5]`} />
            <span className={`text-sm leading-5 ${STRONG_FEATURES.has(feat) ? "font-semibold text-[#F5F5F5]" : "text-[#ABABAB]"}`}>
              {feat}
              {NEW_FEATURES.has(feat) && <> <span className="new-pill">New</span></>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Mounts Whop's checkout INLINE, through Whop Elements (@whop/elements-react).
// It replaced the old loader.js, which scanned the DOM for
// [data-whop-checkout-plan-id] and was configured entirely through data
// attributes — including two spellings of the promo one, because the loader
// changed its mind between versions and an attribute it does not read is
// silently inert. Elements takes typed options instead, so a name it does not
// know is a build error rather than a lost discount.
//
// The npm packages are thin: loadWhop() injects Whop's hosted SDK from
// cdn.whop.com at runtime, so the form still comes from Whop and the session
// credential never enters this bundle.
//
// Held in a module singleton rather than called per render. loadWhop() is
// documented as safe to call repeatedly — one script, one shared promise — but
// a new promise identity on each render would re-initialise the provider, and a
// failed load stays failed until retry() is called on that same promise.
let whopLoadPromise = null;
const whopElements = () => (whopLoadPromise ||= loadWhop());

// Dark, to sit in the page the form opens over. Blue is the accent the old
// loader was given, kept so nothing about the form changes colour; "sand" is
// the closest of Whop's gray palettes to this page's warm neutral.
const CHECKOUT_APPEARANCE = { theme: { appearance: "dark", accentColor: "blue", grayColor: "sand" } };

// Whop ships UI text in these; the site only speaks two of them.
const CHECKOUT_LOCALE = lang === "fr" ? "fr" : "en";

// Where an off-site payment step brings the buyer back. NOT optional here:
// European cards trigger SCA on a large share of payments, and Whop's own
// documentation only says where the buyer lands when a returnUrl is set. It is
// also the single success path now — a finished checkout redirects the tab here
// whatever happened — so /success has to read the `status` Whop appends before
// it congratulates anyone. A declined or abandoned step lands on this same URL.
//
// Whop appends `payment` and `status` and keeps our own parameters, so the
// buyer's address rides along to prefill the activation field.
const checkoutReturnUrl = (prefillEmail) => {
  if (typeof window === "undefined") return undefined;
  const url = new URL("/success", window.location.origin);
  if (prefillEmail) url.searchParams.set("email", prefillEmail);
  return url.toString();
};

// Everything the checkout session is minted from, built in one place rather
// than spelled out in the JSX. Elements reads these once, at mount, and refuses
// to change them afterwards — so getting one wrong is not a cosmetic bug, it is
// the wrong order. Collected here so the self-tests can assert the whole object
// without a browser and without Whop's SDK, which is fetched from a CDN and
// cannot be exercised everywhere.
//
// Empty strings become undefined deliberately: Whop treats a present-but-empty
// promo code as a code that failed, and shows the buyer a reason for something
// they never typed.
const checkoutSessionOptions = ({ planId, prefillEmail, promoCode, affiliateCode, metadata }) => ({
  plan: planId,
  promoCode: promoCode || undefined,
  affiliateCode: affiliateCode || undefined,
  metadata,
  returnUrl: checkoutReturnUrl(prefillEmail),
  locale: CHECKOUT_LOCALE,
  appearance: CHECKOUT_APPEARANCE,
});

// The escape hatch. Whop's SDK is fetched from cdn.whop.com at runtime, which
// means the embedded form cannot be exercised anywhere it is unreachable — so
// if this checkout ever misbehaves in production, set this to false and every
// buyer goes straight to Whop's own hosted page, which is the path the overlay
// already takes when a plan has no embeddable id.
const USE_WHOP_ELEMENTS = true;

// A backstop only. Elements reports both outcomes itself — onLoadingChange(false)
// when the form is up, onLoadError when the SDK cannot be fetched — but neither
// fires if the SDK loads and the element then never finishes, which is the one
// failure that would leave a buyer watching a spinner.
const WHOP_EMBED_TIMEOUT_MS = 8000;

function WhopCheckoutEmbed({ planId, prefillEmail, promoCode, affiliateCode, metadata, onComplete, onState }) {
  const onCompleteRef = useRef(onComplete);
  const onStateRef = useRef(onState);
  onCompleteRef.current = onComplete;
  onStateRef.current = onState;
  // First outcome wins: a late timeout must not overwrite a form that arrived,
  // and a retried load must not report "ready" twice.
  const settledRef = useRef(false);
  const settle = (state) => {
    if (settledRef.current) return;
    settledRef.current = true;
    onStateRef.current?.(state);
  };
  // Kept so the failure face can start a fresh load in place: loadWhop() holds a
  // rejected promise and nothing retries on its own, so without calling the
  // retry Elements hands us, every later checkout in this tab would fail too.
  const retryRef = useRef(null);

  useEffect(() => {
    settledRef.current = false;
    const timer = window.setTimeout(() => settle("failed"), WHOP_EMBED_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planId]);

  return (
    <WhopElements
      elements={whopElements()}
      // With this set the provider does not throw, so a blocked or failed SDK
      // shows our own way out instead of taking the page down with it.
      onLoadError={(error, retry) => { retryRef.current = retry; settle("failed"); }}
    >
      <Checkout
        // Built above, and read once when the session is minted — the overlay
        // mounts a fresh checkout per plan rather than updating this one, which
        // Elements refuses. Note affiliateCode: Elements credits the affiliate
        // as a first-class option, which the old loader had no way to do. That
        // is why a referred buyer is STILL sent to the hosted page in
        // CheckoutOverlay — the redirect can go whenever you want to trust this
        // instead, and it is a commission, so not a call to make quietly.
        {...checkoutSessionOptions({ planId, prefillEmail, promoCode, affiliateCode, metadata })}
        onLoadingChange={(loading) => { if (!loading) settle("ready"); }}
        // Fires once per mount, before any returnUrl navigation, which makes it
        // the place for our own analytics and nothing else. Access is granted
        // from the Whop webhook, never from here: a checkout restored on a later
        // page load fires this again for the same payment.
        onComplete={(payload) => {
          if (payload?.result === "payment") onCompleteRef.current?.(payload.paymentId, payload.sessionId);
        }}
      >
        <CheckoutElement
          // The buyer's address, when we already know it, on the field Whop
          // collects it in. Not locked: the address they pay with is theirs to
          // correct, and it is what their access is keyed on.
          buyerEmail={prefillEmail || undefined}
          className="w-full"
          // Whop's own loading UI, rather than an empty box, while the overlay
          // still shows its placeholder over the top.
        />
      </Checkout>
    </WhopElements>
  );
}

const cleanEmail = (v) => String(v).replace(/[\s­​-‍⁠﻿]/g, "").toLowerCase();

// Whether this address is one of the LIVE_PREVIEW_EMAILS (declared up with
// SHOW_DEMO_LINKS). Normalised the same way every other address on the site is,
// so a capital or a stray space does not quietly turn the feature off.
const canSeeLivePreviews = (email) => Boolean(email) && LIVE_PREVIEW_EMAILS.has(cleanEmail(email));

// Shown right after the embedded payment completes: the buyer's checkout email is
// their access key, so we confirm access on this device with a single field.
function CheckoutSuccess({ plan, prefillEmail, onUnlocked }) {
  // A pack purchase never grants full access, so waiting for hasAccess would
  // leave the buyer stuck on "activating" forever.
  const pack = plan?.id === "pack";
  const [email, setEmail] = useState(prefillEmail || "");
  const [st, setSt] = useState({ loading: false, error: "" });

  async function submit(e) {
    e.preventDefault();
    const norm = cleanEmail(email);
    if (!norm) { setSt({ loading: false, error: t("Enter the email used at checkout.", "Entre l'email utilisé au paiement.") }); return; }
    setSt({ loading: true, error: "" });
    try {
      const r = await fetch(`${API_BASE_URL}/api/verify-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: norm }),
      });
      const d = await r.json().catch(() => ({}));
      const recognised = d.hasAccess || Number(d.credits) > 0 || (Array.isArray(d.owned) && d.owned.length > 0);
      if (r.ok && recognised) { onUnlocked(norm, { pack: !d.hasAccess }); return; }
      setSt({ loading: false, error: t("Access is activating — this can take a moment. Retry in a few seconds.", "L'accès s'active — cela peut prendre un instant. Réessaie dans quelques secondes.") });
    } catch {
      setSt({ loading: false, error: t("Unable to verify right now. Please retry.", "Vérification impossible pour le moment. Réessaie.") });
    }
  }

  return (
    <div className="py-4 text-center">
      <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/[0.1]0 text-white"><Icon name="check" className="h-6 w-6" /></div>
      <h3 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">{t("Payment confirmed.", "Paiement confirmé.")}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-white/55">{pack ? t(`Confirm the email you paid with, then pick your ${PROMPT_PACK_SIZE} prompts.`, `Confirme l'email utilisé au paiement, puis choisis tes ${PROMPT_PACK_SIZE} prompts.`) : t("Confirm the email you paid with to unlock the full catalog on this device.", "Confirme l'email utilisé au paiement pour débloquer tout le catalogue sur cet appareil.")}</p>
      <form onSubmit={submit} className="mx-auto mt-5 flex max-w-sm flex-col gap-3 sm:flex-row">
        <input autoFocus value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="email@example.com" className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-[#121214] px-4 py-3 text-sm text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/35 focus:ring-4 focus:ring-white/10" />
        <button type="submit" disabled={st.loading} className="rounded-2xl bg-[#08080A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#141418] hover:scale-[1.01] disabled:opacity-60">{st.loading ? t("Checking…", "Vérification…") : t("Unlock", "Débloquer")}</button>
      </form>
      {st.error && <p className="mx-auto mt-3 flex max-w-sm items-start gap-2 text-left text-xs leading-5 text-amber-300"><Icon name="alert" className="mt-0.5 h-3.5 w-3.5 flex-none" />{st.error}</p>}
    </div>
  );
}

// Gumroad's overlay script. Loaded on first use only: most visitors never open
// a checkout, and it has no business slowing the gallery down.
const GUMROAD_SCRIPT_SRC = "https://gumroad.com/js/gumroad.js";
let gumroadScriptPromise = null;
function loadGumroadScript() {
  if (gumroadScriptPromise) return gumroadScriptPromise;
  gumroadScriptPromise = new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = GUMROAD_SCRIPT_SRC;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => { gumroadScriptPromise = null; reject(new Error("gumroad.js did not load")); };
    document.head.appendChild(el);
  });
  return gumroadScriptPromise;
}

// wanted=true sends the buyer straight to the payment form, past the product
// page. A malformed URL is returned untouched: it still has to be a link.
function gumroadCheckoutHref(url) {
  try {
    const u = new URL(url);
    u.searchParams.set("wanted", "true");
    return u.toString();
  } catch {
    return url;
  }
}

// The Gumroad step of CheckoutOverlay. gumroad.js turns a link to the product
// into its overlay; if the script is blocked or does not take the link, the
// same click opens Gumroad's page instead. Nothing here can leave a buyer
// without a way to pay.
//
// Gumroad tells this page nothing when the payment goes through: access is
// granted by the sale notification (api/gumroad-webhook.js). So the buyer
// says they have paid, and the unlock step checks their email against that.
function GumroadCheckout({ url, plan, onPaid }) {
  const linkRef = useRef(null);
  const openedRef = useRef(false);
  const [script, setScript] = useState("loading");
  const href = gumroadCheckoutHref(url);

  useEffect(() => {
    let alive = true;
    // The link is already on the page here, so the script finds it when it
    // scans the document on load.
    loadGumroadScript()
      .then(() => {
        if (!alive) return;
        setScript("ready");
        // Opened once, on arrival: the buyer has just clicked a buy button and
        // should not have to click a second one. The button stays for reopening.
        if (!openedRef.current) {
          openedRef.current = true;
          window.setTimeout(() => { if (alive) linkRef.current?.click(); }, 60);
        }
      })
      .catch(() => {
        if (!alive) return;
        setScript("failed");
        track("checkout_embed_failed", { plan: plan.id, provider: "gumroad" });
      });
    return () => { alive = false; };
  }, [url, plan.id]);

  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-5 px-5 py-10 text-center">
      <div className="grid h-11 w-11 place-items-center rounded-full border border-white/12 bg-white/[0.05] text-white/70"><Icon name="shield" className="h-5 w-5" /></div>
      <div>
        <p className="text-lg font-semibold tracking-tight text-[#FAFAFA]">{plan.name} · {plan.price} <span className="text-sm font-normal text-white/55">{plan.period}</span></p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-white/55">
          {script === "loading"
            ? t("Opening the secure checkout…", "Ouverture du paiement sécurisé…")
            : t("The payment window opens on top of the site. Not showing? Use the button below.", "La fenêtre de paiement s'ouvre par-dessus le site. Elle ne s'affiche pas ? Utilise le bouton ci-dessous.")}
        </p>
        {/* Gumroad processes every payment in US dollars, whatever currency the
            product is priced in, and no setting changes that. Said here, before
            the overlay, so a buyer who was quoted euros is not surprised by a
            dollar total and does not take it for a different price. */}
        <p className="mx-auto mt-3 max-w-sm text-xs leading-5 text-white/55">
          {t(`Gumroad shows the total in US dollars: it is the dollar equivalent of ${plan.price}, and your bank charges you in euros.`, `Gumroad affiche le total en dollars : c'est l'équivalent de ${plan.price}, et ta banque te débite en euros.`)}
        </p>
      </div>
      {/* What gumroad.js looks for: a link to the product with its class. Kept
          off-screen because the script restyles it as Gumroad's own pink
          button; the visible button below clicks it. If the script never binds
          it, that click is an ordinary link and opens Gumroad's page. */}
      <span className="sr-only" aria-hidden="true">
        <a ref={linkRef} href={href} tabIndex={-1} className="gumroad-button" data-gumroad-overlay-checkout="true">Gumroad</a>
      </span>
      <button
        type="button"
        onClick={() => {
          track("checkout_opened_on_gumroad", { plan: plan.id, script });
          if (script === "ready" && linkRef.current) linkRef.current.click();
          else window.location.assign(href);
        }}
        className="group inline-flex items-center gap-2 rounded-full bg-[#FAFAFA] px-6 py-3 text-sm font-bold text-[#0A0A0B] transition hover:bg-white"
      >
        {t("Pay", "Payer")} {plan.price} <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </button>
      <button type="button" onClick={onPaid} className="text-xs text-white/50 underline underline-offset-4 transition hover:text-white/80">
        {t("Already paid? Unlock my access", "Déjà payé ? Débloquer mon accès")}
      </button>
    </div>
  );
}

// The Paddle step of CheckoutOverlay, in Paddle's INLINE mode: Paddle's
// payment form sits inside a page laid out here, beside an order summary in
// Movento's own style, instead of in Paddle's overlay, which can only be
// themed light or dark. Paddle asks that an inline checkout show what is being
// bought and its totals next to the form; the summary is that, and its
// figures are Paddle's own, from the checkout events (VAT included, in the
// buyer's country). Paddle reports the payment itself (checkout.completed), so
// the unlock step follows on its own with the address the payment was made from.
const PADDLE_FRAME_CLASS = "mv-paddle-frame";

// Paddle.js hands totals as plain numbers in the currency's main unit.
// Anything else is not shown rather than shown wrong.
const formatMoney = (amount, currency) => {
  const n = Number(amount);
  if (!Number.isFinite(n) || !currency) return "";
  try {
    return new Intl.NumberFormat(t("en-IE", "fr-FR"), { style: "currency", currency }).format(n);
  } catch {
    return "";
  }
};

// The order, as the buyer will be charged for it: the left half of the
// Paddle and Mollie checkouts. `totals` are the processor's own figures when
// it reports them (Paddle does, VAT and all); without them the plan's price
// stands, with `priceNote` saying what it includes.
function OrderSummary({ plan, totals, provider, priceNote }) {
  const term = termOf(plan.id);
  const total = totals ? formatMoney(totals.total, totals.currency) : "";
  const tax = totals ? formatMoney(totals.tax, totals.currency) : "";
  const subtotal = totals ? formatMoney(totals.subtotal, totals.currency) : "";
  const included = [...(plan.features || []).filter((f) => f !== t("Cancel anytime", "Résiliation à tout moment")).slice(0, 5), plan.perk, plan.bonus].filter(Boolean);
  // Add-ons ticked on the card, charged with the plan.
  const addons = ADDONS.filter((a) => (plan.addons || []).includes(a.id));
  return (
      <aside className="relative self-start overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.05] to-white/[0.015] p-4 sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#ffa582]/[0.08] blur-3xl" />
        <p className="text-[13px] text-white/55">{t("Your order", "Ta commande")}</p>
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <h3 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">Movento · {plan.name}</h3>
          {plan.discountBadge && <span className="rounded-full border border-[#ffa582]/25 bg-[#ffa582]/[0.08] px-2 py-0.5 text-[11px] font-semibold text-[#ffb89c]">{plan.discountBadge}</span>}
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          {plan.originalPrice && <span className="text-2xl font-bold tracking-[-0.03em] text-white/55 line-through decoration-2">{plan.originalPrice}</span>}
          <span className="text-4xl font-bold tracking-[-0.03em] text-[#FAFAFA]">{plan.price}</span>
          <span className="text-sm text-white/55">{plan.period}</span>
        </div>
        <p className="mt-1 text-xs text-white/55">
          {term ? t(`Renewed ${term.every} Cancel anytime from your account.`, `Renouvelé ${term.every} Résiliable à tout moment depuis ton compte.`) : t("One payment, never renewed.", "Un seul paiement, jamais renouvelé.")}
        </p>

        {/* Open on a wide screen; folded on a phone, where the list would
            push the payment form below the first screen. */}
        <details className="group mt-4 border-t border-white/[0.07] pt-4 md:mt-5 md:pt-5" open={typeof window !== "undefined" && window.innerWidth >= 768}>
          <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] text-white/55 md:pointer-events-none [&::-webkit-details-marker]:hidden">
            {t("What's included", "Ce qui est inclus")}
            <Icon name="arrow" className="h-3.5 w-3.5 rotate-90 transition group-open:-rotate-90 md:hidden" />
          </summary>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            {included.map((f) => (
              <li key={f} className="flex items-start gap-2.5"><Icon name="check" className="mt-0.5 h-3.5 w-3.5 flex-none text-emerald-400" />{f}</li>
            ))}
          </ul>
        </details>

        {/* The processor's figures once it has them (Paddle reports them);
            the plan's price until then, or for good. */}
        <dl className="mt-4 space-y-1.5 border-t border-white/[0.07] pt-4 text-sm md:mt-5 md:pt-5">
          {subtotal && tax && (
            <>
              <div className="flex justify-between text-white/50"><dt>{t("Subtotal", "Sous-total")}</dt><dd>{subtotal}</dd></div>
              <div className="flex justify-between text-white/50"><dt>{t("VAT", "TVA")}{totals.country ? ` (${totals.country})` : ""}</dt><dd>{tax}</dd></div>
            </>
          )}
          {addons.length > 0 && (
            <>
              <div className="flex justify-between text-white/50"><dt>Movento · {plan.name}</dt><dd>{plan.price}</dd></div>
              {addons.map((a) => (
                <div key={a.id} className="flex justify-between text-white/50"><dt>{a.name}</dt><dd>+{eur(a.price)}</dd></div>
              ))}
            </>
          )}
          <div className="flex items-baseline justify-between pt-1 text-[#FAFAFA]">
            <dt className="font-semibold">{t("Total today", "Total aujourd'hui")}</dt>
            <dd className="text-lg font-bold">{total || (addons.length ? eur(money(planBasePrice(plan) + addonsTotal(plan.addons))) : plan.price)}</dd>
          </div>
          {!total && <p className="text-xs text-white/55">{priceNote || t("VAT included, worked out for your country.", "TVA incluse, calculée selon ton pays.")}</p>}
          <p className="flex items-center gap-1.5 pt-1 text-xs font-medium text-emerald-300/90"><Icon name="shield" className="h-3.5 w-3.5" /> {t(`Money back within ${LEGAL.refundDays} days, no questions asked`, `Satisfait ou remboursé ${LEGAL.refundDays} jours, sans justification`)}</p>
        </dl>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-white/55 md:mt-5">
          <span className="flex items-center gap-1.5"><Icon name="shield" className="h-3 w-3" />{t(`Secure payment by ${provider}`, `Paiement sécurisé par ${provider}`)}</span>
          <span className="flex items-center gap-1.5"><Icon name="zap" className="h-3 w-3 text-amber-400" />{t("Instant access", "Accès immédiat")}</span>
        </div>
        <p className="mt-3 text-[11px] leading-4 text-white/55">
          {t("By paying you accept the", "En payant, tu acceptes les")} <a href="/cgv" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white/60">{t("terms of sale", "CGV")}</a> {t("and the", "et la")} <a href="/remboursement" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white/60">{t("refund policy", "politique de remboursement")}</a>.
        </p>
      </aside>
  );
}

function PaddleCheckout({ cfg, plan, prefillEmail, onPaid, fallbackUrl }) {
  const [phase, setPhase] = useState("loading"); // loading | ready | failed
  // Paddle's own reason when the form fails, shown small under the message:
  // "the payment did not open" tells nobody what to fix.
  const [failure, setFailure] = useState("");
  // What Paddle says the buyer will pay, once it knows their country.
  const [totals, setTotals] = useState(null);
  const paidRef = useRef(false);
  // Through a ref: the parent passes a new function on every render, and the
  // effect below must not re-run (and reopen the checkout) because of it.
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;
  const lifetime = plan.id === "lifetime";

  const open = useCallback(() => {
    try {
      const email = cleanEmail(prefillEmail || "");
      window.Paddle.Checkout.open({
        items: [{ priceId: cfg.priceId, quantity: 1 }],
        ...(email ? { customer: { email } } : {}),
        // Read back by the webhook only if Paddle's customer record cannot be.
        customData: { plan: plan.id, ...(email ? { email } : {}) },
        settings: {
          displayMode: "inline",
          frameTarget: PADDLE_FRAME_CLASS,
          frameInitialHeight: 450,
          frameStyle: "width:100%;min-width:286px;background-color:transparent;border:none;",
          // Everything on one step: email, address and card together.
          variant: "one-page",
          theme: "dark",
          locale: t("en", "fr"),
        },
      });
      track("checkout_opened_on_paddle", { plan: plan.id });
    } catch (e) {
      console.error("Paddle checkout did not open:", e);
      setPhase("failed");
    }
  }, [cfg.priceId, plan.id, prefillEmail]);

  useEffect(() => {
    let alive = true;
    const stop = onPaddleEvent((ev) => {
      const name = ev?.name || "";
      const data = ev?.data;
      if (data?.totals && data?.currency_code && alive) {
        setTotals({ ...data.totals, currency: data.currency_code, country: data.customer?.address?.country_code || "" });
      }
      if (name === "checkout.loaded") {
        if (alive) setPhase("ready");
      } else if (name === "checkout.completed" && !paidRef.current) {
        paidRef.current = true;
        track("checkout_completed", { plan: plan.id, provider: "paddle" });
        onPaidRef.current(cleanEmail(data?.customer?.email || ""));
      } else if (name === "checkout.error") {
        console.error("Paddle checkout error:", ev?.error || ev);
        if (alive) {
          setFailure(String(ev?.error?.code || ev?.error?.type || ev?.error?.detail || ev?.detail || ev?.data?.error || ""));
          setPhase("failed");
        }
      }
    });
    loadPaddle({ environment: cfg.environment, token: cfg.token })
      .then(() => { if (alive) open(); })
      .catch((e) => {
        console.error(e);
        if (alive) setPhase("failed");
        track("checkout_embed_failed", { plan: plan.id, provider: "paddle" });
      });
    // A form that never reports in is a spinner for ever; this says so.
    const backstop = window.setTimeout(() => { if (alive) setPhase((p) => (p === "loading" ? "failed" : p)); }, 15000);
    return () => { alive = false; stop(); window.clearTimeout(backstop); };
    // On the values, not the cfg object: a caller that builds cfg inline hands
    // a new object every render, and each one would reopen the checkout.
  }, [cfg.environment, cfg.token, open, plan.id]);

  return (
    <div className="grid gap-3 p-1 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-6 md:p-2">
      <OrderSummary plan={plan} totals={totals} provider="Paddle" />

      {/* Paddle's form. The container is Paddle's frame target; the loader
          and the failure state sit over it, never instead of it, so the frame
          is on the page from the first render. */}
      <section className="relative min-h-[480px] rounded-2xl border border-white/[0.08] bg-[#0d0d10] p-3 sm:p-5">
        <div className={PADDLE_FRAME_CLASS} />
        {phase === "loading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl bg-[#0d0d10]">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-white/70" />
            <p className="text-sm text-white/55">{t("Loading secure payment…", "Chargement du paiement sécurisé…")}</p>
          </div>
        )}
        {phase === "failed" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl bg-[#0d0d10] px-6 text-center">
            <div className="grid h-11 w-11 place-items-center rounded-full border border-white/12 bg-white/[0.05] text-white/70"><Icon name="alert" className="h-5 w-5" /></div>
            <p className="max-w-xs text-sm leading-6 text-white/65">{t("The payment form could not load. Check your connection and try again.", "Le formulaire de paiement n'a pas pu se charger. Vérifie ta connexion et réessaie.")}</p>
            {failure && <p className="max-w-xs break-all font-mono text-[11px] text-white/55">{failure}</p>}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-[#FAFAFA] px-5 py-2.5 text-sm font-bold text-[#0A0A0B] transition hover:bg-white">{t("Retry", "Réessayer")}</button>
              {fallbackUrl && (
                <a href={gumroadCheckoutHref(fallbackUrl)} target="_blank" rel="noopener noreferrer" onClick={() => track("checkout_fallback_gumroad", { plan: plan.id, reason: "paddle_failed" })} className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-[#FAFAFA] transition hover:border-white/40">
                  {t("Pay with the backup link", "Payer via le lien de secours")}
                </a>
              )}
            </div>
          </div>
        )}
      </section>
      {/* The backup, offered under the form as well: a form that loads but
          refuses a card is not a "failed" load, and the buyer still needs a
          way to pay. It opens Gumroad in a new tab, so this layer stays to
          unlock the access once they have paid there. */}
      {fallbackUrl && (
        <div className="flex flex-col items-center gap-1.5 text-center text-xs text-white/55 md:col-span-2 md:flex-row md:justify-center md:gap-3">
          <span>{t("Payment not going through?", "Le paiement ne passe pas ?")}</span>
          <a href={gumroadCheckoutHref(fallbackUrl)} target="_blank" rel="noopener noreferrer" onClick={() => track("checkout_fallback_gumroad", { plan: plan.id, reason: "buyer_choice" })} className="font-semibold text-white/70 underline underline-offset-4 transition hover:text-white">
            {t("Use the backup payment link (Gumroad)", "Utilise le lien de secours (Gumroad)")}
          </a>
          <span className="hidden md:inline">·</span>
          <button type="button" onClick={() => onPaidRef.current("")} className="underline underline-offset-4 transition hover:text-white/80">
            {t("Paid that way? Unlock my access", "Payé par ce lien ? Débloquer mon accès")}
          </button>
        </div>
      )}
    </div>
  );
}

// The Mollie step of CheckoutOverlay: straight to Mollie's hosted payment
// page, with nothing to fill in first (asking the email before paying was
// friction). The order summary shows while the hand-over happens. The buyer
// gives their email on /success after paying, where the claim code in the
// return URL ties it to this payment (api/mollie-claim.js). When the email is
// already known (a returning visitor), it rides along and /success unlocks by
// itself.
//
// No VAT line: the seller is under the French VAT franchise, so the price is
// the whole price.
// The Mollie payment this browser last opened, so a visitor who closes the
// tab without paying can still be offered the year when they come back.
// Cleared once a purchase is confirmed on /success.
const PENDING_PAYMENT_KEY = "movento_mollie_started";
const CHECKOUT_PROVIDER_PUBLIC = String(import.meta.env.CHECKOUT_PROVIDER || "").trim().toLowerCase();
const WINBACK_SEEN_KEY = "movento_winback_seen";
function rememberStartedPayment(claim, plan) {
  if (!claim) return;
  try { window.localStorage.setItem(PENDING_PAYMENT_KEY, JSON.stringify({ claim, plan, at: Date.now() })); } catch {}
}
function forgetStartedPayment() {
  try { window.localStorage.removeItem(PENDING_PAYMENT_KEY); } catch {}
}

// "Attends !" — the plan a buyer left, at its win-back price, offered when
// they come back to the site without having paid. Which payment: `claim`
// when the page knows it (the success page), else ?left= (Mollie's cancel
// button lands there), else the one this browser last opened. The server
// decides whether it still qualifies, what it costs and when it ends
// (api/mollie-offer.js), and is what charges the price; this only shows it.
// The timer is the server's: the offer stands five minutes from the first
// time it is shown, and a reload inside them shows what is left. "No thanks"
// closes it for good for that payment.
// What the offer windows share (Sheet.jsx is their frame).
const OFFER_TITLE = "text-[31px] font-medium leading-[1.02] tracking-[-0.05em] [text-wrap:balance] sm:text-[36px]";
const OFFER_TEXT = "mt-3 text-[15px] leading-[1.5] text-white/60";
const OFFER_CTA = "flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-[16px] font-semibold tracking-[-0.015em] text-black transition-[transform,background-color] duration-200 hover:bg-white/90 active:scale-[0.985] disabled:opacity-60";
const OFFER_NO = "mx-auto mt-1 block h-11 px-5 text-[14px] text-white/50 transition hover:text-white";
const OFFER_FIELD = "h-[52px] w-full rounded-[14px] bg-white/[0.05] px-4 text-[16px] text-[#FAFAFA] outline-none shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] placeholder:text-white/50 focus:shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.7)]";
function OfferClock({ left, ...rest }) {
  return <p role="timer" {...rest} className="flex-none text-right text-[13.5px] leading-[1.35] text-white/55">{t("ends in", "se termine dans")}<br /><span className="text-[17px] font-medium tabular-nums tracking-[-0.02em] text-white">{Math.floor(left / 60)}:{pad2(left % 60)}</span></p>;
}
// Back from Mollie's page with "back": the page is as it was left, the button
// that opened it ready again.
function useReadyAgain(ready) {
  useEffect(() => {
    const back = (e) => { if (e.persisted) ready(); };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
// "Back" closes the offer on top first, as it closes the window and the popup
// under it: an entry of its own in the history, which goes with it however it
// is closed.
function useBackCloses(open, close) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return undefined;
    window.history.pushState({ offer: true }, "");
    const back = () => closeRef.current();
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("popstate", back);
      if (window.history.state?.offer) window.history.back();
    };
  }, [open]);
}
let winbackShown = false; // on this page, since it opened
// back: "back" closes it (the gallery, where it can lie over other windows).
function WinbackOffer({ claim: explicit = "", back = false }) {
  const [offer, setOffer] = useState(null);
  const [claim, setClaim] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  // Anywhere but /success, being on this page means the buyer came back from
  // the payment without paying, so one still open counts as left. On
  // /success a payment just made can read "open" for a moment: no shortcut.
  const cameBack = typeof window !== "undefined" && window.location.pathname !== "/success";
  // Bumped when the page comes back from the back-forward cache (the back
  // button on Mollie's page), where nothing re-mounts by itself.
  const [returns, setReturns] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onShow = (e) => { if (e.persisted) setReturns((n) => n + 1); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    // ?left= from Mollie's cancel button, ?claim= on /success (a payment
    // that failed comes back there): the server only offers on a payment
    // that is over, so a buyer who paid never sees it.
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("left") || params.get("claim") || "";
    let stored = null;
    try { stored = JSON.parse(window.localStorage.getItem(PENDING_PAYMENT_KEY) || "null"); } catch {}
    const candidate = explicit || fromUrl || stored?.claim || "";
    if (!candidate) return undefined;
    let seen = "";
    try { seen = window.localStorage.getItem(WINBACK_SEEN_KEY) || ""; } catch {}
    if (seen === candidate) return undefined;
    let alive = true;
    // A short pause: the offer reads as a reply to leaving, not as a pop-up
    // thrown at the page the moment it opens.
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/api/mollie-offer?claim=${encodeURIComponent(candidate)}${cameBack ? "&left=1" : ""}&visitor=${visitorId()}`);
        const d = await r.json().catch(() => ({}));
        if (!alive || !d.eligible || !(Number(d.endsIn) > 0)) return;
        setClaim(candidate);
        // The end, on this device's clock: the server says how long is left.
        setOffer({ plan: d.plan, price: d.price, regular: d.regular, endsAt: Date.now() + Number(d.endsIn) * 1000 });
        setNow(Date.now());
        winbackShown = true;
        track("winback_shown", { plan: d.plan });
      } catch {}
    }, 900);
    return () => { alive = false; clearTimeout(timer); };
  }, [explicit, cameBack, returns]);

  const forget = useCallback(() => { try { if (claim) window.localStorage.setItem(WINBACK_SEEN_KEY, claim); } catch {} }, [claim]);
  useReadyAgain(() => setBusy(false));

  useEffect(() => {
    if (!offer) return undefined;
    const id = setInterval(() => {
      const t0 = Date.now();
      setNow(t0);
      // Time is up: the offer goes, as the server will now refuse it.
      if (t0 >= offer.endsAt) { forget(); setOffer(null); track("winback_expired", { plan: offer.plan }); }
    }, 250);
    return () => clearInterval(id);
  }, [offer, forget]);

  const close = () => { forget(); setOffer(null); track("winback_dismissed", { plan: offer?.plan }); };
  useBackCloses(back && Boolean(offer), close);
  if (!offer) return null;
  const left = Math.max(0, Math.ceil((offer.endsAt - now) / 1000));
  const life = offer.plan === "lifetime";
  // How often it is paid: said beside the price, never on lifetime.
  const per = offer.plan === "m3" ? t("every 3 months", "tous les 3 mois") : t("a month", "par mois");
  const price = eur(offer.price);
  const regular = eur(offer.regular);

  const take = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, currency: CURRENCY, visitor: visitorId(), ...(getRef() ? { ref: getRef() } : {}), plan: offer.plan, offer: claim, ...(cameBack ? { left: true } : {}) }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.checkoutUrl) throw new Error(apiError(d, t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.")));
      track("winback_taken", { plan: offer.plan });
      rememberStartedPayment(d.claim, offer.plan);
      window.location.assign(d.checkoutUrl);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Sheet data-winback={offer.plan} onClose={close} label={t("Your offer", "Ton offre")} shots={[1, 2, 0]}>
      {(leave) => (
        <div className="px-5 pt-3 sm:px-7 sm:pb-4 sm:pt-7">
          <h2 className={OFFER_TITLE}>{life ? t("Lifetime access, a little cheaper.", "L'accès à vie, un peu moins cher.") : t("The same plan, a little cheaper.", "La même offre, un peu moins chère.")}</h2>
          <p className={OFFER_TEXT}>
            {life
              ? t(`All ${availablePrompts.length} prompts and every new one, for good. And you can ask for a made-to-order prompt.`, `Les ${availablePrompts.length} prompts et tous ceux à venir, pour toujours. Et tu peux demander un prompt sur mesure.`)
              : t(`All ${availablePrompts.length} prompts. You stop whenever you want.`, `Les ${availablePrompts.length} prompts. Tu arrêtes quand tu veux.`)}
          </p>
          <div className="mt-6 flex items-end justify-between gap-4 border-t border-white/[0.09] pt-5">
            <p className="flex items-end gap-2.5"><span className="text-[54px] font-medium leading-[0.86] tracking-[-0.06em] tabular-nums">{price}</span><span className="text-[13.5px] leading-[1.35] text-white/55"><s>{regular}</s><br />{life ? t("paid once", "payé une fois") : per}</span></p>
            <OfferClock left={left} data-winback-timer />
          </div>
          <PlanApplePay order={{ plan: offer.plan, offer: claim, ...(cameBack ? { left: true } : {}) }} from="winback" className="mt-6">
            <button type="button" onClick={take} disabled={busy} className={OFFER_CTA}>{busy ? t("Taking you to the payment…", "Redirection vers le paiement…") : t(`Take it at ${price}`, `Prendre à ${price}`)}</button>
          </PlanApplePay>
          {error && <p role="alert" className="mt-3 text-center text-[13px] text-rose-300">{error}</p>}
          <button type="button" onClick={() => leave()} className={OFFER_NO}>{t("No thanks", "Non merci")}</button>
        </div>
      )}
    </Sheet>
  );
}

// Leaving the paywall without having started a payment: one last offer,
// the downsell on lifetime and on the month (DOWNSELL in api/_shared.js: 79 €
// during the holiday offer, then 149 €; the month at 24.99 €; none for variant B of the pricing test). It shows once a
// visit. On /pricing, when the mouse heads out of the window at the top, or on the phone's back button; on the gallery, when the
// window a locked prompt opens (Unlock) is closed: `closed` counts those times,
// and nothing else there calls for it. The ticket and its ten minutes are the
// server's; one click goes to Mollie.
const EXIT_OFFER_KEY = "movento_exit_offer_seen";
const EXIT_PLANS = [
  { id: "lifetime", name: ["Lifetime access", "Accès à vie"], per: ["once", "une fois"], what: ["Every prompt + made-to-order on request", "Tous les prompts + sur mesure à la demande"], featured: true },
  { id: "m1", name: ["Monthly", "Mensuel"], per: ["a month", "par mois"], what: ["Every prompt, cancel anytime", "Tous les prompts, résiliable"] },
];
function ExitOffer({ blocked = false, closed }) {
  const [offer, setOffer] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  useReadyAgain(() => setBusy(""));

  useEffect(() => {
    if (typeof window === "undefined" || closed === 0 || PRICING_VARIANT === "B") return undefined;
    try { if (window.sessionStorage.getItem(EXIT_OFFER_KEY)) return undefined; } catch {}
    let done = false;
    const armedAt = Date.now();
    async function show(source) {
      // Not over another offer, a checkout, or in the first seconds.
      if (done || blockedRef.current || document.querySelector("[data-winback]") || (closed ? winbackShown : Date.now() - armedAt < 4000)) return;
      done = true;
      try { window.sessionStorage.setItem(EXIT_OFFER_KEY, "1"); } catch {}
      try {
        const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitor: visitorId(), action: "downsell" }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.token || !d.prices) return;
        // Opened again meanwhile: for the next time it is closed.
        if (closed && blockedRef.current) { try { window.sessionStorage.removeItem(EXIT_OFFER_KEY); } catch {} return; }
        // Closed by its cross, the window is still leaving the history: after it.
        if (closed && window.history.state?.unlock) await new Promise((gone) => window.addEventListener("popstate", gone, { once: true }));
        setOffer({ token: d.token, until: Number(d.until), prices: d.prices });
        setNow(Date.now());
        track("exit_offer_shown", { source });
      } catch {}
    }
    if (closed) { show("unlock"); return undefined; }
    const onOut = (e) => { if (!e.relatedTarget && e.clientY <= 0) show("mouse"); };
    // The phone's back button: one entry pushed on arrival; going back to it
    // shows the offer instead of leaving, and a second back leaves. In the first
    // seconds, when there is no offer yet, the first one leaves.
    let pushed = false;
    if (window.matchMedia?.("(pointer: coarse)").matches) {
      try { window.history.pushState({ exitOffer: true }, ""); pushed = true; } catch {}
    }
    const onPop = () => { if (!pushed) return; pushed = false; if (Date.now() - armedAt < 4000) window.history.back(); else show("back"); };
    document.addEventListener("mouseout", onOut);
    window.addEventListener("popstate", onPop);
    return () => { document.removeEventListener("mouseout", onOut); window.removeEventListener("popstate", onPop); };
  }, [closed]);

  useEffect(() => {
    if (!offer) return undefined;
    const id = setInterval(() => {
      const t0 = Date.now();
      setNow(t0);
      if (t0 >= offer.until) { setOffer(null); track("exit_offer_expired"); }
    }, 250);
    return () => clearInterval(id);
  }, [offer]);

  const close = () => { setOffer(null); track("exit_offer_dismissed"); };
  useBackCloses(Boolean(offer) && closed > 0, close);
  if (!offer) return null;
  const left = Math.max(0, Math.ceil((offer.until - now) / 1000));
  const plans = EXIT_PLANS.filter((p) => offer.prices[p.id]);
  const known = cleanEmail(getStoredLeadEmail() || getStoredAccessEmail());

  async function take(plan) {
    if (busy) return;
    setBusy(plan);
    setError("");
    try {
      const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, currency: CURRENCY, visitor: visitorId(), ...(getRef() ? { ref: getRef() } : {}), plan, downsell: offer.token, ...(known ? { email: known } : {}) }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.checkoutUrl) throw new Error(apiError(d, t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.")));
      track("exit_offer_taken", { plan });
      rememberStartedPayment(d.claim, plan);
      window.location.assign(d.checkoutUrl);
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  }

  return (
    <Sheet data-exit-offer onClose={close} label={t("A last offer", "Une dernière offre")} shots={[4, 9, 0]}>
      {(leave) => (
        <div className="px-5 pt-3 sm:px-7 sm:pb-4 sm:pt-7">
          <div className="flex items-start justify-between gap-5">
            <h2 className={OFFER_TITLE}>{t("Before you go.", "Avant de partir.")}</h2>
            <OfferClock left={left} />
          </div>
          <p className={OFFER_TEXT}>{t(`All ${availablePrompts.length} prompts, a little cheaper for the next minutes.`, `Les ${availablePrompts.length} prompts, un peu moins cher pendant quelques minutes.`)}</p>
          <div className="mt-5 border-t border-white/[0.09]">
            {plans.map((p) => {
              const { price, regular } = offer.prices[p.id];
              const what = (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold tracking-[-0.02em]">{t(...p.name)}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-[1.42] text-white/55">{t(...p.what)}</span>
                  </span>
                  <span className="flex-none text-right">
                    <span className="flex items-baseline justify-end gap-1.5"><s className="text-[14px] text-white/55">{eur(regular)}</s><span className="text-[26px] font-medium leading-none tracking-[-0.05em] tabular-nums">{eur(price)}</span></span>
                    <span className="mt-1 block whitespace-nowrap text-[12.5px] text-white/50">{t(...p.per)}</span>
                  </span>
                </>
              );
              return (
                <PlanApplePay key={p.id} order={{ plan: p.id, downsell: offer.token, ...(known ? { email: known } : {}) }} from="exit_offer">{(apple) => (apple ? (
                <div className="border-b border-white/[0.09] py-4">
                  <div className="flex items-center gap-4 text-left">{what}</div>
                  <div className="pay-pair mt-4">
                    <button type="button" disabled={Boolean(busy)} onClick={() => take(p.id)} className={OFFER_CTA}>{busy ? t("Loading…", "Chargement…") : t(`Take it at ${eur(price)}`, `Prendre à ${eur(price)}`)}</button>
                    {apple}
                  </div>
                </div>
                ) : (
                <button type="button" disabled={Boolean(busy)} onClick={() => take(p.id)} className="group flex w-full items-center gap-4 border-b border-white/[0.09] py-4 text-left transition-opacity active:opacity-70 disabled:opacity-60">
                  {what}
                  <span aria-hidden="true" className={`grid h-10 w-10 flex-none place-items-center rounded-full transition ${p.featured ? "bg-white text-black" : "bg-white/[0.08] text-white group-hover:bg-white/[0.14]"}`}>{busy === p.id ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />}</span>
                </button>
                ))}</PlanApplePay>
              );
            })}
          </div>
          {error && <p role="alert" className="mt-3 text-center text-[13px] text-rose-300">{error}</p>}
          <button type="button" onClick={() => leave()} className={`${OFFER_NO} mt-2`}>{t("No thanks", "Non merci")}</button>
        </div>
      )}
    </Sheet>
  );
}

// Packs of prompts, paid once, for a one-off project: pick a size, pay on
// Mollie, give the email after paying, then choose the prompts on /choose.
// Prices are the server's (MOLLIE_PRICES in api/_shared.js); these are only
// what the card shows. Keep the two in step.
// Adaptations the AI option includes, in all. Keep in step with
// AI_EDITS_INCLUDED in api/_shared.js, which is what counts them.
const AI_EDITS_INCLUDED = 50;
// Prompts made to order: requests per purchase, and hours to deliver one.
// Keep in step with MOLLIE_ADDONS.custom.credits and CUSTOM_PROMPT_HOURS in
// api/_shared.js.
const CUSTOM_PROMPTS_INCLUDED = 2;
const CUSTOM_PROMPT_HOURS = 24;
// Add-ons ticked on the lifetime card and charged in the same Mollie payment.
// What is charged is the server's (MOLLIE_ADDONS in api/_shared.js); these are
// what the card shows. Keep the two in step.
const ADDONS = [
  {
    id: "custom",
    // Counted in requests, so it can be bought again and is never part of
    // "every option".
    repeat: true,
    short: t("Made to order", "Sur mesure"),
    blurb: t("Name a site, we write its prompt in under 24 h.", "Donne un site, on écrit son prompt en moins de 24 h."),
    price: 49,
    href: "/sur-mesure",
    name: t(`${CUSTOM_PROMPTS_INCLUDED} prompts made to order`, `${CUSTOM_PROMPTS_INCLUDED} prompts sur mesure`),
    desc: t(`Give us the address of a site you would like to recreate: we write its prompt, by hand, in under ${CUSTOM_PROMPT_HOURS} h. ${CUSTOM_PROMPTS_INCLUDED} sites of your choice.`, `Donne-nous l'adresse d'un site que tu aimerais recréer : on écrit son prompt, à la main, en moins de ${CUSTOM_PROMPT_HOURS} h. ${CUSTOM_PROMPTS_INCLUDED} sites de ton choix.`),
    icon: "code",
    tint: "from-[#38BDF8] to-[#6366F1]",
    open: t("Ask for a prompt", "Demander un prompt"),
  },
  {
    id: "ai",
    short: t("AI adaptation", "Adaptation IA"),
    blurb: t("Same design, rewritten by the AI for your brand or your client, 50 times.", "Même design, réécrit par l'IA pour ta marque ou ton client, 50 fois."),
    price: 29,
    href: "/ai",
    name: t("We adapt the prompt for you", "On adapte le prompt directement pour toi"),
    desc: t(`The base design stays the same. The AI changes everything else but the images and videos: your brand, your business, your copy, your colors. ${AI_EDITS_INCLUDED} adaptations included.`, `Le design de base reste le même. L'IA change tout le reste sauf les images et vidéos : ta marque, ton activité, tes textes, tes couleurs. ${AI_EDITS_INCLUDED} adaptations incluses.`),
    icon: "zap",
    tint: "from-[#F0566B] to-[#B04BF0]",
    open: t("Adapt a prompt", "Adapter un prompt"),
  },
  {
    id: "kit",
    short: t("Freelance kit", "Kit freelance"),
    blurb: t("Quote, contract and messages to sell a site to a client.", "Devis, contrat et messages pour vendre un site à un client."),
    price: 19,
    href: "/kit",
    name: t("Freelance kit", "Kit freelance"),
    desc: t("Quote, contract, outreach messages and price grid to sell a site to a client (in French).", "Devis, contrat, messages de prospection et grille de prix pour vendre un site à un client."),
    icon: "layers",
    tint: "from-[#F7B955] to-[#F0566B]",
    open: t("Open the kit", "Ouvrir le kit"),
  },
  {
    id: "team",
    short: t("Agency licence", "Licence agence"),
    blurb: t("Access for you and 4 teammates, each with their own email.", "L'accès pour toi et 4 membres de ton équipe."),
    price: 29,
    href: "/team",
    name: t("Agency licence", "Licence agence"),
    desc: t("Access for 5 people: you and 4 teammates, each with their own email.", "L'accès pour 5 personnes : toi et 4 membres de ton équipe, chacun avec son email."),
    icon: "users",
    tint: "from-[#7C8CFF] to-[#5B5BF7]",
    open: t("Invite my team", "Inviter mon équipe"),
  },
  {
    id: "leads",
    short: t("Client list", "Liste de clients"),
    blurb: t("Local businesses to contact, with the message ready.", "Des entreprises de ta ville à démarcher, message prêt."),
    price: 39,
    href: "/leads",
    name: t("We find your clients", "On trouve tes clients"),
    desc: t("Three questions, and you get a list of real local businesses to contact, with a ready-made message.", "3 questions, et tu reçois une liste de vraies entreprises de ta ville à démarcher, avec le message prêt à envoyer."),
    icon: "search",
    tint: "from-[#34D399] to-[#0EA5A4]",
    open: t("Find my prospects", "Trouver mes prospects"),
  },
];
// One option to tick, after a subscription is paid and on the account page: its own
// coloured mark, what it is, its price, and a round check that fills when it
// is taken. The real checkbox is kept for the keyboard and screen readers.
function AddonOption({ addon, on, onToggle, disabled = false }) {
  return (
    <label
      data-addon={addon.id}
      className={`group relative flex items-start gap-3.5 rounded-2xl p-3.5 transition duration-200 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white/70 ${disabled ? "opacity-55" : "cursor-pointer"} ${on
        ? "bg-white/[0.08] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.9)]"
        : `bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] ${disabled ? "" : "hover:bg-white/[0.06] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"}`}`}
    >
      <input type="checkbox" checked={on} disabled={disabled} onChange={onToggle} className="sr-only" />
      <span aria-hidden="true" className={`grid h-10 w-10 flex-none place-items-center rounded-xl bg-gradient-to-br ${addon.tint} text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_18px_-10px_rgba(0,0,0,0.9)] transition duration-200 ${disabled ? "" : "group-hover:scale-105"}`}>
        <Icon name={addon.icon} className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold leading-5 text-[#FAFAFA]">{addon.name}</span>
        <span className="mt-1 block text-xs leading-5 text-white/55">{addon.desc}</span>
      </span>
      <span className="flex flex-none flex-col items-end gap-2.5">
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold tabular-nums transition ${on ? "bg-white text-[#0A0A0B]" : "bg-white/[0.08] text-[#FAFAFA]"}`}>+{eur(addon.price)}</span>
        <span aria-hidden="true" className={`grid h-5 w-5 place-items-center rounded-full transition ${on ? "bg-white text-black" : "text-transparent shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.3)]"}`}>
          <Icon name="tick" className="h-3 w-3" />
        </span>
      </span>
    </label>
  );
}

// Movento MCP (api/mcp.js), an option like the others: held by the email,
// offered with them (Upsell.jsx), set up on the account page (McpPanel).
ADDONS.unshift({
  id: "mcp",
  short: "MCP",
  blurb: t("The library inside Lovable, Claude or Cursor.", "La bibliothèque dans Lovable, Claude ou Cursor."),
  price: MCP_PRICE,
  href: "/account#mcp",
  name: "Movento MCP",
  desc: t("The library inside your AI: ask for a site, it takes the right prompt and builds it.", "La bibliothèque dans ton IA : demande un site, elle prend le bon prompt et le construit."),
  icon: "zap",
  tint: "from-[#5a5a60] to-[#2b2b30]",
  open: t("Set it up", "Le brancher"),
});
// The options held once and for all: what an admin can give with lifetime,
// which holds the MCP by itself.
const GIFT_ADDONS = ADDONS.filter((a) => !a.repeat && a.id !== "mcp");
// The options an email can still buy: those it does not hold, and those
// counted in requests, bought again at will.
const addonsToOffer = (held) => ADDONS.filter((a) => a.repeat || !(held || []).includes(a.id));
// Sold on Mollie only: it is the one checkout that adds them to the payment.
const ADDONS_ON_SALE = PROMPT_ADDONS_ON_SALE && CHECKOUT_PROVIDER_PUBLIC === "mollie";
const addonsTotal = (ids) => ADDONS.filter((a) => (ids || []).includes(a.id)).reduce((sum, a) => sum + a.price, 0);

// The options offered once an access is open (Upsell.jsx): on /success, on
// the account page, and to members as they arrive. In their own file, loaded
// only when one of these is shown.
let upsellKit = null;
const loadUpsell = () => (upsellKit ||= import("./Upsell.jsx").then((m) => m.default({ t, eur, Icon, track, apiBase: API_BASE_URL, apiError, visitorId, lang, currency: CURRENCY, tag: amountTag, walletSession, gap: (a, b) => amountTag(priceIn(a, CURRENCY) - priceIn(b, CURRENCY)), promptCount: availablePrompts.length, aiEdits: AI_EDITS_INCLUDED, prices: Object.fromEntries(ADDONS.map((a) => [a.id, a.price])) })));
const UpsellOptions = React.lazy(() => loadUpsell().then((kit) => ({ default: kit.OptionsPanel })));
const OptionsSheet = React.lazy(() => loadUpsell().then((kit) => ({ default: kit.OptionsSheet })));
const McpLaunch = React.lazy(() => loadUpsell().then((kit) => ({ default: kit.McpLaunch })));
const LeadsLaunch = React.lazy(() => loadUpsell().then((kit) => ({ default: kit.LeadsLaunch })));
const LifetimeLaunch = React.lazy(() => loadUpsell().then((kit) => ({ default: kit.LifetimeLaunch })));
const ReadyLaunch = React.lazy(() => loadUpsell().then((kit) => ({ default: kit.ReadyLaunch })));
const upsellLeft = (held) => UPSELL_IDS.filter((id) => !(held || []).includes(id));

// What who has paid is offered, full screen (src/Launches.jsx):
//   ready     a prompt they asked for has just been written: before anything
//             else, at every visit until it is opened (api/_custom.js);
//   lifetime  to who holds packs or a subscription, not lifetime;
//   leads     "On trouve tes clients", to who has an access without it.
// Who can be shown both gets one, then the other at the next visit. The other
// options are on the account page, and the MCP behind its button in the bar.
// By itself every time they come to the site: a new visit, a page read again,
// the return to a tab left for half an hour. Not from one page of the site to
// the next, which is the same visit, nor on the page read again because an
// option was just bought. The "MCP" of the bar opens its launch whenever it is
// asked for.
const MEMBER_OFFER_KEY = "movento_member_offer"; // this tab: "seen", or "bought" for the next page only
const MEMBER_OFFER_AWAY = 30 * 60000;
const memberOfferMark = (value) => { try { window.sessionStorage.setItem(MEMBER_OFFER_KEY, value); } catch { /* storage off */ } };
// Read once per page, whatever renders after.
const memberArrives = (() => {
  let arrives;
  return () => {
    if (arrives !== undefined) return arrives;
    const inside = document.referrer.startsWith(`${window.location.origin}/`);
    const how = performance.getEntriesByType?.("navigation")[0]?.type;
    let mark = inside ? "seen" : "";
    try { mark = window.sessionStorage.getItem(MEMBER_OFFER_KEY) || ""; } catch { /* storage off */ }
    if (mark === "bought") { memberOfferMark("seen"); arrives = false; }
    else arrives = !mark || how === "reload" || (!inside && how !== "back_forward");
    return arrives;
  };
})();
let memberOffered = false; // on this page already
const OPEN_MCP = "movento:open-mcp";
const MEMBER_TURN_KEY = "movento_member_turn"; // the one shown last
let mcpReady = 0; // the pages that can open the MCP's launch in place
function MemberOffers({ email, held = [], fairUse = false, active, lifetime = null, ready = null, delay = 1200, onBought = () => window.location.reload() }) {
  const [show, setShow] = useState("");
  const bought = useRef(false);
  const latest = useRef(lifetime);
  latest.current = lifetime;
  const member = Boolean(active && email);
  const can = [ready ? "ready" : "", lifetime?.quote ? "lifetime" : "", member && !held.includes("leads") ? "leads" : ""].filter(Boolean).join(" ");
  const mcp = member && !held.includes("mcp");
  const options = member && upsellLeft(held).length > 0;
  const waiting = Boolean(lifetime?.pending);
  useEffect(() => {
    if (waiting || (!can && !options)) return undefined;
    let alive = true;
    const open = async (name) => {
      // The first images in hand, so nothing appears half drawn.
      const shots = name === "lifetime" ? ["/prints/mur.webp", ...latest.current.mine] : name === "leads" ? ["/prints/ville.webp"] : name === "sheet" ? SHOTS.slice(0, 10) : SHOTS;
      await Promise.race([Promise.all([loadUpsell(), ...shots.map((src) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); })]), new Promise((ok) => setTimeout(ok, 2500))]);
      if (alive) setShow(name);
    };
    const asked = () => open("mcp");
    if (mcp) { mcpReady += 1; window.addEventListener(OPEN_MCP, asked); }
    let timer = 0;
    // The links of the emails open one of them: ?options=vie, =clients, =mcp,
    // and =1 on all the options.
    const invited = new URLSearchParams(window.location.search).get("options");
    const pick = () => {
      if (invited === "mcp" && mcp) return "mcp";
      if (invited === "1" && options) return mcp ? "all" : "sheet";
      const list = can.split(" ").filter(Boolean);
      if (list.includes("ready") && !invited) return "ready";
      if (invited === "vie" && list.includes("lifetime")) return "lifetime";
      if (invited === "clients" && list.includes("leads")) return "leads";
      let last = "";
      try { last = window.localStorage.getItem(MEMBER_TURN_KEY) || ""; } catch { /* storage off */ }
      return list.find((name) => name !== last && name !== "ready") || list[0] || "";
    };
    const offer = (wait) => {
      clearTimeout(timer);
      timer = setTimeout(function tryOpen() {
        // Not over a window the page opened first, nor over an open prompt.
        if (document.querySelector("[role=dialog][aria-modal=true]")) { timer = setTimeout(tryOpen, 1500); return; }
        const name = pick();
        memberOffered = true;
        memberOfferMark("seen");
        if (invited) { const u = new URL(window.location.href); u.searchParams.delete("options"); window.history.replaceState(window.history.state, "", u); }
        if (!name) return;
        if (name === "lifetime" || name === "leads") try { window.localStorage.setItem(MEMBER_TURN_KEY, name); } catch { /* storage off */ }
        open(name);
      }, wait);
    };
    if (!memberOffered && (invited || memberArrives())) offer(delay);
    let leftAt = 0;
    const onTab = () => {
      if (document.hidden) { leftAt = Date.now(); return; }
      // Already up: it waited for them.
      if (leftAt && Date.now() - leftAt > MEMBER_OFFER_AWAY && !document.querySelector("[data-mcp-launch],[data-member-upsell],[data-member-launch]")) offer(600);
      leftAt = 0;
    };
    document.addEventListener("visibilitychange", onTab);
    return () => { alive = false; clearTimeout(timer); if (mcp) { mcpReady -= 1; window.removeEventListener(OPEN_MCP, asked); } document.removeEventListener("visibilitychange", onTab); };
  }, [can, mcp, options, waiting, delay]);
  if (!show) return null;
  // Something was bought: by default the page is read again, with it open.
  const close = () => { setShow(""); if (bought.current) { memberOfferMark("bought"); onBought(); } };
  const settled = (how) => { if (how === "added") bought.current = true; };
  return (
    <React.Suspense fallback={null}>
      {show === "ready" ? <ReadyLaunch email={email} ready={ready} onClose={close} />
        : show === "lifetime" ? <LifetimeLaunch email={email} {...lifetime} onClose={close} />
        : show === "leads" ? <LeadsLaunch email={email} onClose={close} onSettled={settled} />
        : show === "sheet" ? <OptionsSheet email={email} held={held} onClose={close} onSettled={settled} />
        : <McpLaunch all={show === "all"} email={email} held={held} fairUse={fairUse} onClose={close} onSettled={settled} />}
    </React.Suspense>
  );
}

// "Où as-tu découvert Movento ?", under the upsell on /success: one tap on a
// network sends it (api/saas.js "discovery", for the signed-in buyer);
// "Autre" asks for a word first. Asked once per browser.
const DISCOVERY_KEY = "movento_discovery_done";
const DISCOVERY = [
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "twitter", label: "X (Twitter)" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "other", label: ["Other", "Autre"] },
];
function DiscoverySurvey({ className = "", onDone, large = false, bare = false, force = false }) {
  const [done, setDone] = useState(() => { if (force) return false; try { return Boolean(window.localStorage.getItem(DISCOVERY_KEY)); } catch { return false; } });
  const [other, setOther] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  if (done === true) return null;
  async function send(source, note = "") {
    if (busy) return;
    setBusy(source);
    setError("");
    try {
      const r = await fetch(`${API_BASE_URL}/api/saas`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "discovery", source, other: note }) });
      if (!r.ok) throw new Error();
      track("discovery_answer", { source });
      try { window.localStorage.setItem(DISCOVERY_KEY, source); } catch { /* asked again next time */ }
      setDone("thanks");
      onDone?.();
    } catch {
      setError(t("That did not go through. Try again.", "Ça n'est pas passé. Réessaie."));
    }
    setBusy("");
  }
  // `bare`: inside a window; `large`: a page of its own; else a panel.
  const title = large ? "text-[clamp(2.1rem,8.6vw,3.4rem)] font-medium leading-[1] tracking-[-0.055em]" : "text-[29px] font-medium leading-[1.04] tracking-[-0.045em]";
  return (
    <motion.div data-discovery initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: bare ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }} className={`${bare || large ? "" : "rounded-[24px] bg-[#101012] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:p-7"} ${className}`}>
      {done === "thanks" ? (
        <p className={`${title} text-white`}>{t("Thank you.", "Merci.")}</p>
      ) : (
        <>
          <p className={`${title} text-white [text-wrap:balance]`}>{t("Where did you discover Movento?", "Où as-tu découvert Movento ?")}</p>
          <p className="mt-2.5 text-[15px] text-white/55">{t("One tap, it helps us.", "Un clic, ça nous aide.")}</p>
          <div className="mt-5 border-t border-white/[0.09]">
            {DISCOVERY.map((o) => (
              <button key={o.id} type="button" disabled={Boolean(busy)} aria-pressed={other !== null && o.id === "other"}
                onClick={() => (o.id === "other" ? setOther((v) => (v === null ? "" : v)) : send(o.id))}
                className="group flex h-[54px] w-full items-center justify-between border-b border-white/[0.09] text-left text-[17px] font-medium tracking-[-0.02em] text-white transition-opacity active:opacity-60 disabled:opacity-50">
                {Array.isArray(o.label) ? t(...o.label) : o.label}
                {busy === o.id ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Icon name="arrow" className="h-4 w-4 text-white/55 transition group-hover:translate-x-0.5 group-hover:text-white" />}
              </button>
            ))}
          </div>
          {other !== null && (
            <form onSubmit={(e) => { e.preventDefault(); send("other", other); }} className="mt-3 flex gap-2">
              <input value={other} onChange={(e) => setOther(e.target.value)} maxLength={80} autoFocus placeholder={t("Google, a friend, YouTube…", "Google, un ami, YouTube…")}
                className={`${OFFER_FIELD} min-w-0 flex-1`} />
              <button type="submit" disabled={Boolean(busy)} className="h-[52px] flex-none rounded-full bg-white px-6 text-[15px] font-semibold text-black disabled:opacity-60">{t("Send", "Envoyer")}</button>
            </form>
          )}
          {error && <p role="alert" className="mt-3 text-[13px] text-rose-300">{error}</p>}
        </>
      )}
    </motion.div>
  );
}

// The same question inside the /success email form, asked at the moment the
// buyer types the address their access goes to. Nothing is sent from here:
// the answer rides with the claim (api/mollie-claim.js, which records it), or
// is kept for the session (DISCOVERY_PENDING_KEY) and sent once the buyer is
// signed in. Optional: the access never waits on it.
const DISCOVERY_PENDING_KEY = "movento_discovery_pending";
function DiscoveryChoice({ value, onChange }) {
  return (
    <div data-discovery-choice className="mt-5">
      <p className="text-sm font-semibold text-[#FAFAFA]">{t("Where did you discover Movento?", "Où as-tu découvert Movento ?")}</p>
      <div role="radiogroup" aria-label={t("Where did you discover Movento?", "Où as-tu découvert Movento ?")} className="mt-2.5 flex flex-wrap gap-2">
        {DISCOVERY.map((o) => {
          const on = value.source === o.id;
          return (
            <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => onChange({ source: on ? "" : o.id, other: o.id === "other" ? value.other : "" })}
              className={`inline-flex h-9 items-center rounded-full px-3.5 text-[13.5px] font-medium transition ${on ? "bg-white text-black" : "bg-white/[0.07] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] hover:bg-white/[0.12]"}`}>
              {Array.isArray(o.label) ? t(...o.label) : o.label}
            </button>
          );
        })}
      </div>
      {value.source === "other" && (
        <input value={value.other} onChange={(e) => onChange({ source: "other", other: e.target.value })} maxLength={80} placeholder={t("Google, a friend, YouTube…", "Google, un ami, YouTube…")} aria-label={t("Where?", "Où ?")}
          className="mt-2.5 h-10 w-full rounded-2xl border border-white/10 bg-[#121214] px-4 text-sm text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/35" />
      )}
    </div>
  );
}

// "Où as-tu découvert Movento ?" for a buyer who never answered it (they
// bought before it existed, or left /success without scrolling to it): a
// full-screen window a few seconds into the visit, once no other dialog is
// open. "Plus tard" puts it off until the next visit.
const DISCOVERY_LATER_KEY = "movento_discovery_later";
function DiscoveryPrompt({ active }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    try {
      if (window.localStorage.getItem(DISCOVERY_KEY) || window.sessionStorage.getItem(DISCOVERY_LATER_KEY)) return undefined;
    } catch { /* asked anyway */ }
    let timer = setTimeout(function tryOpen() {
      // Not over the members' offer or any other dialog: wait for it to close.
      if (document.querySelector("[role=dialog][aria-modal=true]")) { timer = setTimeout(tryOpen, 1500); return; }
      setOpen(true);
      track("discovery_prompt_shown");
    }, 4500);
    return () => clearTimeout(timer);
  }, [active]);
  if (!open) return null;
  const later = () => { try { window.sessionStorage.setItem(DISCOVERY_LATER_KEY, "1"); } catch {} setOpen(false); };
  return (
    <Sheet data-discovery-prompt onClose={later} label={t("Where did you discover Movento?", "Où as-tu découvert Movento ?")} z="z-[80]">
      {(leave) => (
        <div className="px-5 pt-4 sm:px-7 sm:pb-3 sm:pt-7">
          <DiscoverySurvey bare onDone={() => setTimeout(() => leave(), 1100)} />
          <button type="button" onClick={() => leave()} className={`${OFFER_NO} mt-3`}>{t("Later", "Plus tard")}</button>
        </div>
      )}
    </Sheet>
  );
}

// Right after the upgrade from packs to lifetime (/success?upgrade=1): a
// full page, over everything, asking where they found Movento. Asked even if
// this browser answered before. "Passer" goes on to the page underneath.
function UpgradeDiscoveryScreen({ onClose }) {
  useEffect(() => {
    track("discovery_upgrade_shown");
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { html.style.overflow = prev; };
  }, []);
  return (
    <motion.div data-upgrade-discovery initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[85] overflow-y-auto bg-[#050506]" role="dialog" aria-modal="true" aria-label={t("Where did you discover Movento?", "Où as-tu découvert Movento ?")}>
      <div className="relative mx-auto flex min-h-full w-full max-w-[600px] flex-col justify-center px-5 py-14">
        <p className="mb-5 text-[15px] text-white/55">{t("Your lifetime access is open.", "Ton accès à vie est ouvert.")}</p>
        <DiscoverySurvey force large onDone={() => setTimeout(onClose, 1400)} />
        <button type="button" onClick={onClose} className="mt-5 h-11 self-start text-[14px] text-white/50 transition hover:text-white">{t("Skip", "Passer")}</button>
      </div>
    </motion.div>
  );
}

// A plan's own price, before any option: lifetime, or the term's price.
const planBasePrice = (plan) => (plan.id === "lifetime" ? PRICE_LIFETIME : plan.id === "lifetime_plus" ? PRICE_LIFETIME_PLUS : termOf(plan.id)?.price || 0);
// A sum in euros with at most two decimals, so 29.99 + 19 is never 48.989999.
const money = (n) => Math.round(n * 100) / 100;

// Under the lifetime card on /pricing, when they are on sale: 2, 5 or 10 prompts
// paid once (PACK_PRICES), picked on /choose after the payment.
const PROMPT_PACKS_ON_SALE = !offSale("pack2");
const PROMPT_PACKS = [
  { id: "pack2", size: 2, price: PACK_PRICES.pack2 },
  { id: "pack5", size: 5, price: PACK_PRICES.pack5 },
  { id: "pack10", size: 10, price: PACK_PRICES.pack10 },
];

// To Mollie's page for a pack; throws with the message to show.
async function openPackCheckout(id) {
  const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, currency: CURRENCY, visitor: visitorId(), ...(getRef() ? { ref: getRef() } : {}), plan: id }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.checkoutUrl) throw new Error(apiError(d, t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.")));
  track("pack_checkout_opened", { pack: id });
  rememberStartedPayment(d.claim, id);
  window.location.assign(d.checkoutUrl);
}

// Apple Pay beside a payment button (ApplePay.jsx), on an iPhone only. What it is
// drawn from: the same order as the button's, asked of the server as a session.
// `most`: the price shown; dearer meanwhile, there is no Apple Pay, and the button
// says so.
async function walletSession(order, most = 0, api = "mollie-checkout") {
  const r = await fetch(`${API_BASE_URL}/api/${api}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, currency: CURRENCY, visitor: visitorId(), ...(getRef() ? { ref: getRef() } : {}), ...order }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.token) throw new Error(`no session (${r.status})`);
  if (most && d.total > most + 0.001) throw new Error("dearer than shown");
  return d;
}
// For a plan or a pack. order: what is sent for it (null: no Apple Pay here).
function PlanApplePay({ order, most, from, children, className }) {
  return (
    <ApplePay lang={lang} off={!order || CHECKOUT_PROVIDER_PUBLIC !== "mollie"} basket={JSON.stringify([order, CURRENCY])} className={className}
      session={() => walletSession({ action: "wallet", site: true, ...order }, most)}
      onPaying={(claim) => { track("apple_pay", { plan: order.plan, from }); rememberStartedPayment(claim, order.plan); }}>{children}</ApplePay>
  );
}
// Lifetime at the price of whoever already paid for something (/upgrade).
function UpgradeApplePay({ email, price, from, off, children, className }) {
  return (
    <ApplePay lang={lang} off={off || !email} basket={`${email} ${price} ${CURRENCY}`} className={className}
      session={() => walletSession({ action: "upgrade", wallet: true, email }, price)}
      onPaying={() => track("apple_pay", { plan: "upgrade", from })}>{children}</ApplePay>
  );
}

// The prompt sold on its own (SOLO), paid like a pack. `label`: set beside the
// button, or over it and Apple Pay (the window over a prompt).
const SOLO_ON_SALE = CHECKOUT_PROVIDER_PUBLIC === "mollie";
function PaySolo({ label, from }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useReadyAgain(() => setBusy(false));
  const buy = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await openPackCheckout(SOLO.plan); } catch (e) { setError(e.message); setBusy(false); }
  };
  const button = <button type="button" onClick={buy} disabled={busy} className="flex h-12 w-full items-center justify-center rounded-[20px] bg-white px-4 text-sm font-semibold text-black transition hover:opacity-90 disabled:opacity-60">{busy ? t("Loading…", "Chargement…") : t("Buy now", "Acheter")}</button>;
  return (
    <div data-solo-pay>
      <PlanApplePay order={{ plan: SOLO.plan }} from={from}>{(apple) => (apple ? (
        <>
          {label && <div className="mb-2.5 flex items-baseline justify-between gap-4">{label}</div>}
          <div className="pay-pair">{button}{apple}</div>
        </>
      ) : label ? (
        <div className="flex items-center justify-between gap-4"><div className="min-w-0">{label}</div><div className="w-[150px] flex-none">{button}</div></div>
      ) : button)}</PlanApplePay>
      {error && <p role="alert" className="mt-3 text-center text-[13.5px] leading-5 text-rose-300">{error}</p>}
    </div>
  );
}
function SoloOffer({ className }) {
  const item = availablePrompts.find((p) => p.file === SOLO.file);
  if (!item) return null;
  return (
    <section id="solo" className={`grid scroll-mt-24 grid-cols-1 items-center ${className}`}>
      <div>
        <h2 className="text-[clamp(1.9rem,4vw,2.6rem)] font-[380] leading-[1.03] tracking-[-0.045em] text-[#FAFAFA]">{t("Just one prompt?", "Juste un prompt ?")}</h2>
        <p className="mt-4 max-w-[320px] text-sm text-[#ABABAB]">{t("The Ciao Energy site and its 3D cans, on its own. Paid once, yours for good, no subscription.", "Le site de Ciao Energy et ses canettes en 3D, tout seul. Payé une fois, à toi pour toujours, sans abonnement.")}</p>
      </div>
      <div className="w-full rounded-[24px] bg-[#262626] p-8">
        <a href={promptPath(item)} className="block overflow-hidden rounded-[14px]"><img src={posterFor(item)} alt={t("The Ciao Energy site", "Le site de Ciao Energy")} loading="lazy" className="aspect-video w-full object-cover transition duration-500 hover:scale-[1.02]" /></a>
        <h3 className="mt-6 text-xl font-bold leading-7 text-[#F5F5F5]">{SOLO.name}</h3>
        <div className="mb-6 mt-3 flex flex-wrap items-baseline gap-2">
          <span className="text-[42px] font-bold leading-none tracking-[-0.02em] text-[#F5F5F5]">{eur(SOLO.price)}</span>
          <span className="text-sm text-[#ABABAB]">{t("paid once", "payé une fois")}</span>
        </div>
        <PaySolo from="pricing" />
      </div>
    </section>
  );
}
// What was paid once before lifetime, as it is called when taken off its price:
// packs, or the prompt sold on its own.
const paidBefore = (packs = []) => {
  const many = packs.length > 1, prompt = packs.length > 0 && packs.every((p) => p.size === 1);
  return { en: `your ${prompt ? "prompt" : "pack"}${many ? "s" : ""}`, fr: `${many ? "tes" : "ton"} ${prompt ? "prompt" : "pack"}${many ? "s" : ""}` };
};

// Lifetime, straight to Mollie's page, from the window a locked prompt opens.
// `upgrade`: what it costs whoever paid for packs (useLifetimeQuote), charged
// by the same rules as /upgrade, to the signed-in email only.
const lifetimeOrder = () => {
  const known = cleanEmail(getStoredLeadEmail() || getStoredAccessEmail());
  return { plan: "lifetime", ...(known ? { email: known } : {}) };
};
async function openLifetimeCheckout(upgrade, email) {
  track("checkout_started", { plan: "lifetime", source: "unlock_window", ...refProps() });
  const order = upgrade
    ? { action: "upgrade", email, lang, currency: CURRENCY, visitor: visitorId() }
    : { lang, currency: CURRENCY, visitor: visitorId(), ...lifetimeOrder(), ...(getRef() ? { ref: getRef() } : {}), ...(testCode() ? { code: testCode() } : {}) };
  const failed = t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.");
  const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(order) }).catch(() => { throw new Error(failed); });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.checkoutUrl) throw new Error(apiError(d, failed));
  // Dearer than the window said (the offer ended meanwhile): shown first.
  if (upgrade && d.price > upgrade.price) { window.location.assign("/upgrade"); return; }
  track("checkout_opened_on_mollie", { plan: "lifetime", addons: "none" });
  if (!upgrade) rememberStartedPayment(d.claim, "lifetime");
  window.location.assign(d.checkoutUrl);
}

function PromptPacks({ className = "relative z-10 mx-auto max-w-4xl gap-10 px-6 py-20 md:grid-cols-[1fr_minmax(0,22rem)] md:gap-14 lg:px-8" }) {
  const [pick, setPick] = useState(PROMPT_PACKS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const buy = async () => {
    setBusy(true);
    setError("");
    try {
      await openPackCheckout(pick.id);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  // Laid out like motionsites.ai's packs block: the heading on the left, a
  // 336 px card on the right (p-8, radius 24), a three-way 2 / 5 / 10 switch
  // with a 2 px outline and a 42 px price above a 48 px button.
  return (
    <section id="packs" className={`grid scroll-mt-24 grid-cols-1 items-center ${className}`}>
      <div>
        <h2 className="text-[clamp(1.9rem,4vw,2.6rem)] font-[380] leading-[1.03] tracking-[-0.045em] text-[#FAFAFA]">{t("Only a few prompts?", "Juste quelques prompts ?")}</h2>
        <p className="mt-4 max-w-[320px] text-sm text-[#ABABAB]">{t("Buy a pack for a one-off project: pick your prompts, keep them for good, no subscription.", "Prends un pack pour un projet ponctuel : tu choisis tes prompts, tu les gardes pour toujours, sans abonnement.")}</p>
      </div>
      <div data-pack-card className="flex w-full flex-col rounded-[24px] bg-[#262626] p-8">
        <h3 className="mb-3 text-xl font-bold leading-7 text-[#F5F5F5]">{t("Prompt packs", "Packs de prompts")}</h3>
        <p className="mb-4 text-sm leading-relaxed text-[#ABABAB]">{t("For a one-off site or app, when you don't need a subscription.", "Pour un site ou une app ponctuelle, quand tu n'as pas besoin d'un abonnement.")}</p>
        <div className="mb-6 border-t border-dashed border-[#ABABAB]/20" />
        <ul className="mb-6 flex flex-col gap-4">
          {[t("Pick from the whole prompt library", "Choisis dans toute la bibliothèque"), t("2 to 10 prompts, yours for good", "2 à 10 prompts, à toi pour toujours"), t("No commitment", "Sans engagement")].map((line) => (
            <li key={line} className="flex items-start gap-2.5"><Icon name="tick" className="mt-0.5 h-4 w-4 flex-none text-[#F5F5F5]" /><span className="text-sm leading-5 text-[#ABABAB]">{line}</span></li>
          ))}
        </ul>
        <div role="radiogroup" aria-label={t("Pack size", "Taille du pack")} className="mb-6 grid w-full grid-cols-3 rounded-lg border-2 border-white/[0.12]">
          {PROMPT_PACKS.map((pack) => (
            <button
              key={pack.id}
              type="button"
              role="radio"
              aria-checked={pick.id === pack.id}
              onClick={() => setPick(pack)}
              className={`flex min-h-[40px] items-center justify-center text-sm font-semibold transition-colors ${pick.id === pack.id ? "-m-0.5 rounded-md border-2 border-white/85 bg-white/[0.04] text-white" : "text-[#ABABAB] hover:text-[#F5F5F5]"}`}
            >
              {pack.size}
            </button>
          ))}
        </div>
        <div className="mb-6 flex items-baseline gap-2">
          <span className="text-[42px] font-bold leading-none tracking-[-0.02em] text-[#F5F5F5]">{eur(pick.price)}</span>
          <span className="text-sm text-[#ABABAB]">{t(`for ${pick.size} prompts`, `pour ${pick.size} prompts`)}</span>
        </div>
        <PlanApplePay order={{ plan: pick.id }} from="packs">
          <button type="button" onClick={buy} disabled={busy} className="flex h-12 w-full items-center justify-center gap-1.5 rounded-[20px] bg-white px-4 text-sm font-semibold text-black transition hover:opacity-90 disabled:opacity-60">
            {busy ? t("Loading…", "Chargement…") : t("Buy now", "Acheter")}
          </button>
        </PlanApplePay>
        {error && <p className="mt-3 text-center text-xs text-red-300">{error}</p>}
      </div>
    </section>
  );
}

function MollieCheckout({ cfg, plan, prefillEmail }) {
  const [st, setSt] = useState({ loading: true, error: "" });
  const startedRef = useRef(false);

  const start = useCallback(async () => {
    setSt({ loading: true, error: "" });
    try {
      const known = cleanEmail(prefillEmail || "");
      const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, currency: CURRENCY, visitor: visitorId(), plan: plan.id, ...(getRef() ? { ref: getRef() } : {}), ...(known ? { email: known } : {}), ...(plan.addons?.length ? { addons: plan.addons } : {}), ...(plan.welcomeToken ? { welcome: plan.welcomeToken } : {}), ...(plan.noelKey ? { promo: plan.noelKey } : {}), ...(plan.id === "lifetime" && testCode() ? { code: testCode() } : {}) }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.checkoutUrl) throw new Error(apiError(d, t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.")));
      track("checkout_opened_on_mollie", { plan: plan.id, addons: (plan.addons || []).join("+") || "none" });
      rememberStartedPayment(d.claim, plan.id);
      window.location.assign(d.checkoutUrl);
    } catch (err) {
      setSt({ loading: false, error: err.message });
    }
  }, [plan.id, plan.addons, prefillEmail]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    start();
  }, [start]);

  return (
    <div className="grid gap-3 p-1 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-6 md:p-2">
      <OrderSummary plan={plan} provider="Mollie" priceNote={t("Final price: VAT not applicable (art. 293 B of the French tax code).", "Prix final : TVA non applicable, art. 293 B du CGI.")} />
      <section className="relative flex min-h-[260px] flex-col items-center justify-center gap-4 rounded-2xl border border-white/[0.08] bg-[#0d0d10] p-6 text-center sm:p-8">
        {cfg?.test && <p className="rounded-full border border-amber-400/30 bg-amber-400/[0.08] px-3 py-1 text-[11px] font-semibold text-amber-300">{t("Test mode: no real charge", "Mode test : aucun débit réel")}</p>}
        {st.loading ? (
          <>
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-white/70" />
            <p className="text-sm text-white/60">{t("Taking you to the secure payment…", "Redirection vers le paiement sécurisé…")}</p>
            <p className="max-w-xs text-xs text-white/55">{t("Card, Apple Pay and more, on Mollie's page. You'll give your email right after paying.", "Carte bancaire, Apple Pay et plus, sur la page de Mollie. Tu donneras ton email juste après le paiement.")}</p>
          </>
        ) : (
          <>
            <div className="grid h-11 w-11 place-items-center rounded-full border border-white/12 bg-white/[0.05] text-white/70"><Icon name="alert" className="h-5 w-5" /></div>
            <p className="max-w-xs text-sm leading-6 text-white/65">{st.error}</p>
            <button type="button" onClick={start} className="rounded-full bg-[#FAFAFA] px-5 py-2.5 text-sm font-bold text-[#0A0A0B] transition hover:bg-white">{t("Retry", "Réessayer")}</button>
          </>
        )}
      </section>
    </div>
  );
}

// Full-screen overlay that runs the whole purchase ON-SITE: fetch the plan id,
// mount the embedded Whop checkout, then confirm access — never leaving the page.
// Falls back to the hosted redirect only when no plan_xxx id is configured.
function CheckoutOverlay({ plan, prefillEmail, onClose, onUnlocked }) {
  const [load, setLoad] = useState({ loading: true, planId: "", promoCode: "", checkoutUrl: "", gumroadUrl: "", paddle: null, error: "" });
  const [done, setDone] = useState(false);
  // The address Paddle took the payment from, handed to the unlock step so the
  // buyer does not have to type it again.
  const [paidEmail, setPaidEmail] = useState("");
  // "loading" until Whop's iframe is on the page, "ready" once it is, "failed"
  // when it never came.
  const [embed, setEmbed] = useState("loading");
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // The layer scrolls on its own; the page under it must not, or a swipe
  // that overshoots the form drags the gallery instead. Escape closes, like
  // every other overlay on the site.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") onCloseRef.current?.(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, []);

  // Back from Mollie's page with the back button, the browser can restore this
  // layer as it was left: a spinner that will never end. Close it, and the
  // page under it answers the return.
  useEffect(() => {
    const onShow = (e) => { if (e.persisted) onCloseRef.current?.(); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  useEffect(() => {
    if (embed === "failed") track("checkout_embed_failed", { plan: plan.id, ...refProps() });
  }, [embed, plan.id]);

  useEffect(() => {
    let alive = true;
    setLoad({ loading: true, planId: "", promoCode: "", checkoutUrl: "", gumroadUrl: "", paddle: null, error: "" });
    (async () => {
      try {
        const r = await fetch(CHECKOUT_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan: plan.id, ref: getRef() }),
        });
        let d = {};
        try { d = await r.json(); } catch { d = {}; }
        if (!r.ok) throw new Error(apiError(d, t(`Payment server error (${r.status}).`, `Erreur serveur paiement (${r.status}).`)));
        // Sold on Gumroad: its own overlay opens on top of this layer, which
        // stays behind it to take the buyer to the unlock step afterwards.
        // Before the referral redirect below on purpose: the affiliate code
        // is a Whop one and means nothing on a Gumroad page.
        // Sold on Paddle: its overlay opens on top of this layer with the
        // price id; nothing to redirect to, and no affiliate code to carry.
        if (d.provider === "mollie" && d.mollie) { if (alive) setLoad({ loading: false, planId: "", promoCode: "", checkoutUrl: "", gumroadUrl: "", paddle: null, mollie: d.mollie, error: "" }); return; }
        if (d.provider === "paddle" && d.paddle?.priceId && d.paddle?.token) { if (alive) setLoad({ loading: false, planId: "", promoCode: "", checkoutUrl: "", gumroadUrl: "", paddle: d.paddle, paddleFallback: d.fallbackUrl || "", error: "" }); return; }
        if (d.provider === "gumroad" && d.checkoutUrl) { if (alive) setLoad({ loading: false, planId: "", promoCode: "", checkoutUrl: d.checkoutUrl, gumroadUrl: d.checkoutUrl, error: "" }); return; }
        // Referred visitors go to Whop's hosted checkout even when the embed is
        // available: the affiliate code rides on the URL (a=...), which is the
        // only path that credits the commission for certain.
        if (d.checkoutUrl && getRef()) { track("checkout_redirected", { plan: plan.id, ...refProps() }); window.location.assign(d.checkoutUrl); return; }
        // The escape hatch, taken before the element is ever mounted: with
        // USE_WHOP_ELEMENTS off every buyer gets Whop's hosted page, which is
        // the same path a plan with no embeddable id already takes.
        if (!USE_WHOP_ELEMENTS && d.checkoutUrl) { track("checkout_redirected", { plan: plan.id, reason: "elements_off", ...refProps() }); window.location.assign(d.checkoutUrl); return; }
        if (d.planId) { if (alive) setLoad({ loading: false, planId: d.planId, promoCode: d.promoCode || "", checkoutUrl: d.checkoutUrl || "", gumroadUrl: "", error: "" }); return; }
        // No embeddable plan id configured — gracefully use the hosted page.
        if (d.checkoutUrl) { window.location.assign(d.checkoutUrl); return; }
        throw new Error(t("Checkout is unavailable for this plan.", "Checkout indisponible pour cette offre."));
      } catch (e) {
        if (alive) setLoad({ loading: false, planId: "", promoCode: "", checkoutUrl: "", gumroadUrl: "", error: getCheckoutErrorMessage(e) });
      }
    })();
    return () => { alive = false; };
  }, [plan.id]);

  // A full-screen layer rather than a capped modal: Whop's form is taller than
  // a phone screen, and a modal with its own scrollbar cropped it — the buyer
  // had to scroll a box inside a box to reach the pay button. Here the layer
  // is the page: it scrolls end to end and nothing is clipped.
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={t("Checkout", "Paiement")} className="fixed inset-0 z-[70] overflow-y-auto overscroll-contain bg-[#0A0A0B]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.06),transparent_70%)]" />
      {/* Safe-area padding: on a notched phone the bar and the close button
          must sit below the status bar, not under it. */}
      <div className="sticky top-0 z-10 border-b border-white/[0.07] bg-[#0A0A0B]/90 backdrop-blur" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className={`mx-auto flex ${(load.paddle || load.mollie) && !done ? "max-w-4xl" : "max-w-xl"} items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4`}>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#FAFAFA]">{plan.name}</p>
            <p className="text-xs text-white/55">{plan.price} <span className="text-white/55">{plan.period}</span></p>
          </div>
          <button onClick={onClose} aria-label={t("Close", "Fermer")} className="grid h-10 w-10 flex-none place-items-center rounded-full border border-white/10 bg-[#121214] text-white/55 transition hover:border-white/25 hover:text-[#FAFAFA]"><Icon name="close" className="h-4 w-4" /></button>
        </div>
      </div>
      {/* Wider for Paddle's step: its summary and form sit side by side. */}
      <div className={`relative mx-auto ${(load.paddle || load.mollie) && !done ? "max-w-4xl" : "max-w-xl"} px-2 pb-16 pt-3 sm:px-4 sm:pt-6`} style={{ paddingBottom: "max(4rem, env(safe-area-inset-bottom))" }}>
        {/* The form gets the full width on a phone (2px of rim, no card
            padding) — Whop's fields are already narrow enough. */}
        {/* Paddle's step brings its own two panels; a card around them
            would only be a frame inside a frame. */}
        <div className={(load.paddle || load.mollie) && !done ? "relative" : "relative overflow-hidden rounded-2xl border border-white/10 bg-[#121214] p-1 shadow-2xl shadow-black/60 sm:rounded-[28px] sm:p-4"}>
          {done ? (
            <CheckoutSuccess plan={plan} prefillEmail={paidEmail || prefillEmail} onUnlocked={onUnlocked} />
          ) : load.loading ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-white/70" />
              <p className="text-sm text-white/55">{t("Loading secure checkout…", "Chargement du paiement sécurisé…")}</p>
            </div>
          ) : load.error ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 px-4 text-center">
              <div className="grid h-11 w-11 place-items-center rounded-full border border-red-400/25 bg-red-400/[0.08] text-red-300"><Icon name="alert" className="h-5 w-5" /></div>
              <p className="max-w-sm text-sm leading-6 text-red-300">{load.error}</p>
              <button onClick={() => setLoad((s) => ({ ...s }))} className="rounded-full bg-[#08080A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#141418]">{t("Retry", "Réessayer")}</button>
            </div>
          ) : load.mollie ? (
            <MollieCheckout cfg={load.mollie} plan={plan} prefillEmail={prefillEmail} />
          ) : load.paddle ? (
            <PaddleCheckout cfg={load.paddle} plan={plan} prefillEmail={prefillEmail} fallbackUrl={load.paddleFallback} onPaid={(email) => { setPaidEmail(email || ""); setDone(true); }} />
          ) : load.gumroadUrl ? (
            <GumroadCheckout url={load.gumroadUrl} plan={plan} onPaid={() => setDone(true)} />
          ) : (
            <div className={embed === "ready" ? "" : "min-h-[540px]"}>
              {/* Keyed on the plan: every option is read once when the session
                  is minted, so changing the plan has to mount a new checkout
                  rather than update this one, which Elements refuses. */}
              <WhopCheckoutEmbed
                key={load.planId}
                planId={load.planId}
                prefillEmail={prefillEmail}
                promoCode={load.promoCode}
                affiliateCode={getRef() || ""}
                metadata={{ plan: plan.id }}
                onState={setEmbed}
                onComplete={(paymentId) => {
                  track("checkout_completed", { plan: plan.id, paymentId: paymentId || "", ...refProps() });
                  // The tab is about to be redirected to returnUrl, so this face
                  // is normally never seen. It stands for the case where it is
                  // not — nothing should leave a buyer who has paid looking at
                  // a payment form.
                  setDone(true);
                }}
              />
              {/* Over the host until the iframe is in: no empty box while the
                  loader works, and a way out when it does not. */}
              {embed === "loading" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#121214] text-center">
                  <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-white/70" />
                  <p className="text-sm text-white/55">{t("Opening the secure checkout…", "Ouverture du paiement sécurisé…")}</p>
                </div>
              )}
              {embed === "failed" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#121214] px-6 text-center">
                  <div className="grid h-11 w-11 place-items-center rounded-full border border-white/12 bg-white/[0.05] text-white/70"><Icon name="shield" className="h-5 w-5" /></div>
                  <p className="max-w-sm text-sm leading-6 text-white/65">{t("The checkout could not open here. Pay on the secure payment page instead — same plan, same price.", "Le paiement n'a pas pu s'ouvrir ici. Paie sur la page de paiement sécurisée — même offre, même prix.")}</p>
                  {load.checkoutUrl && (
                    <a href={load.checkoutUrl} onClick={() => track("checkout_opened_on_whop", { plan: plan.id, ...refProps() })} className="group inline-flex items-center gap-2 rounded-full bg-[#FAFAFA] px-6 py-3 text-sm font-bold text-[#0A0A0B] transition hover:bg-white">{t("Pay on the secure page", "Payer sur la page sécurisée")} <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" /></a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        {/* Stated, not silent: the buyer should see the discount is on before
            they read the total, and notice if it is not. */}
        {load.promoCode && !done && (
          <div className="mt-3 flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-5 py-2.5 text-[11px] font-semibold text-emerald-300">
            <Icon name="check" className="h-3 w-3" /> {t(`Code ${load.promoCode} applied automatically`, `Code ${load.promoCode} appliqué automatiquement`)}
          </div>
        )}
        <div className="mt-4 flex flex-col items-center justify-center gap-2 text-[11px] text-white/55">
          {!((load.paddle || load.mollie) && !done) && <span className="flex items-center gap-1.5"><Icon name="shield" className="h-3 w-3 text-white/55" /> {t("Secure payment", "Paiement sécurisé")}</span>}
          {/* The way out if the embed ever misbehaves on a device: the same
              plan, on Whop's own page, promo and affiliate already applied. */}
          {load.checkoutUrl && !load.gumroadUrl && !done && (
            <a href={load.checkoutUrl} onClick={() => track("checkout_opened_on_whop", { plan: plan.id, ...refProps() })} className="underline underline-offset-4 transition hover:text-white/75">{t("Form not showing? Open the secure payment page", "Le formulaire ne s'affiche pas ? Ouvrir la page de paiement sécurisée")}</a>
          )}
        </div>
      </div>
    </motion.div>
  );
}


// What a buyer wants to know just before paying, answered from the CGV and
// the refund page: nothing here may promise more than they do.
function BeforeYouPay() {
  const [open, setOpen] = useState(0);
  const items = [
    {
      q: t("And if it is not for me?", "Et si ça ne me convient pas ?"),
      a: t(`Write to ${SUPPORT_EMAIL} within ${LEGAL.refundDays} days of your first purchase and you are refunded, no justification asked.`, `Écris à ${SUPPORT_EMAIL} dans les ${LEGAL.refundDays} jours qui suivent ton premier achat : tu es remboursé, sans justification.`),
    },
    MONTH_ONLY ? {
      q: t("Can I cancel whenever I like?", "Je peux résilier quand je veux ?"),
      a: t("Yes, from your account, in one click. Nothing more is charged after the month you are in.", "Oui, depuis ton compte, en un clic. Rien n'est prélevé après le mois en cours."),
    } : {
      q: t("Is lifetime really paid once?", "L'accès à vie, c'est vraiment un seul paiement ?"),
      a: t("Yes. One payment, no subscription, nothing charged afterwards. Every prompt added later is included.", "Oui. Un seul paiement, sans abonnement, rien n'est prélevé ensuite. Tous les prompts ajoutés plus tard sont inclus."),
    },
    ...(MONTH_ONLY ? [] : [{
      q: t("How does the made-to-order prompt work?", "Le prompt sur mesure, comment ça marche ?"),
      a: t(`With lifetime access, you make your request from your account: you say what site you want, we create it and show you the result within ${LIFETIME_PROMPT_DAYS} days. You look at it, then you decide whether to unlock its prompt.`, `Avec l'accès à vie, tu fais ta demande depuis ton compte : tu dis quel site tu veux, on le crée et on te montre le résultat en ${LIFETIME_PROMPT_DAYS} jours maximum. Tu regardes, puis tu décides si tu débloques son prompt.`),
    }]),
    {
      q: t("When do I get access?", "Quand est-ce que j'ai accès ?"),
      a: t("Right after the payment, on the email you paid with: you can copy the prompts straight away, on any device.", "Juste après le paiement, avec l'email utilisé pour payer : tu copies les prompts tout de suite, sur n'importe quel appareil."),
    },
    {
      q: t("Does it work with my tool?", "Ça marche avec mon outil ?"),
      a: t("The prompts are written for Lovable, Cursor, Claude, v0, Bolt and Shopify: you paste them as they are.", "Les prompts sont écrits pour Lovable, Cursor, Claude, v0, Bolt et Shopify : tu les colles tels quels."),
    },
    {
      q: t("Can I use them for clients?", "Je peux les utiliser pour des clients ?"),
      a: t("Yes, the licence covers your own sites and your clients' sites, commercial use included.", "Oui, la licence couvre tes propres sites et ceux de tes clients, usage commercial compris."),
    },
  ];
  return (
    <div className="mx-auto mt-14 max-w-2xl">
      <h2 className="text-center text-[22px] font-semibold tracking-[-0.03em] text-[#FAFAFA] sm:text-[26px]">{t("Before you pay", "Avant de payer")}</h2>
      <div className="mt-6 divide-y divide-white/[0.08] rounded-3xl bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
        {items.map((item, i) => (
          <div key={item.q}>
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-medium text-white sm:px-6">
              {item.q}
              <span className={`grid h-7 w-7 flex-none place-items-center rounded-full bg-white/[0.06] text-white/70 transition ${open === i ? "rotate-45" : ""}`}><Icon name="close" className="h-3.5 w-3.5 rotate-45" /></span>
            </button>
            {open === i && <p className="px-5 pb-5 text-[14px] leading-6 text-white/60 sm:px-6">{item.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

// The cards a payment takes (Mollie's card checkout), as their own marks.
const PAY_MARKS = [
  { name: "Visa", d: "M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z" },
  { name: "Mastercard", d: "M11.343 18.031c.058.049.12.098.181.146-1.177.783-2.59 1.238-4.107 1.238C3.32 19.416 0 16.096 0 12c0-4.095 3.32-7.416 7.416-7.416 1.518 0 2.931.456 4.105 1.238-.06.051-.12.098-.165.15C9.6 7.489 8.595 9.688 8.595 12c0 2.311 1.001 4.51 2.748 6.031zm5.241-13.447c-1.52 0-2.931.456-4.105 1.238.06.051.12.098.165.15C14.4 7.489 15.405 9.688 15.405 12c0 2.31-1.001 4.507-2.748 6.031-.058.049-.12.098-.181.146 1.177.783 2.588 1.238 4.107 1.238C20.68 19.416 24 16.096 24 12c0-4.094-3.32-7.416-7.416-7.416zM12 6.174c-.096.075-.189.15-.28.231C10.156 7.764 9.169 9.765 9.169 12c0 2.236.987 4.236 2.551 5.595.09.08.185.158.28.232.096-.074.189-.152.28-.232 1.563-1.359 2.551-3.359 2.551-5.595 0-2.235-.987-4.236-2.551-5.595-.09-.08-.184-.156-.28-.231z" },
];
function PaymentMarks({ className = "" }) {
  return (
    <span className={`flex items-center gap-1.5 ${className}`}>
      {PAY_MARKS.map((m) => (
        <span key={m.name} title={m.name} className="grid h-7 w-10 place-items-center rounded-md bg-white/[0.07] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
          <svg viewBox="0 0 24 24" className="h-[18px] w-[26px]" fill="currentColor" role="img" aria-label={m.name}><path d={m.d} /></svg>
        </span>
      ))}
    </span>
  );
}
const SECURE_PAYMENT = () => (CHECKOUT_PROVIDER_PUBLIC === "mollie" ? t("Secure payment by Mollie", "Paiement sécurisé par Mollie") : t("Secure payment", "Paiement sécurisé"));

// Reassurance strip shown next to the buy buttons. Every claim here must stay
// true: the refund is section 7 of the CGV (first purchase, on request, within
// LEGAL.refundDays days), the payment is Mollie's.
function Reassurance({ className = "" }) {
  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-center gap-x-6 text-[14px] text-white/65">
        <a href="/remboursement" className="inline-flex min-h-11 items-center text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white">{t(`Money back within ${LEGAL.refundDays} days`, `Satisfait ou remboursé ${LEGAL.refundDays} jours`)}</a>
        <span>{SECURE_PAYMENT()}</span>
        <span>{t("Instant access", "Accès immédiat")}</span>
      </div>
      <PaymentMarks className="text-white/75" />
    </div>
  );
}

// The prompt first in the gallery, whatever the filter or the order.
const GALLERY_LEAD = "Ciao_Energy_3D_Can_Carousel.md";

function Icon({ name, className = "h-4 w-4" }) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  let children = null;

  // Filled star: ratings read as solid marks, so it overrides the outline preset.
  if (name === "star") return <svg {...common} fill="currentColor" stroke="none"><path d="M12 2.6l2.9 5.88 6.5.95-4.7 4.58 1.11 6.47L12 17.43l-5.81 3.05 1.11-6.47-4.7-4.58 6.5-.95z" /></svg>;
  if (name === "menu") children = <><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></>;
  if (name === "search") children = <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>;
  if (name === "copy") children = <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>;
  if (name === "check") children = <path d="M20 6 9 17l-5-5" />;
  // The plan card's own tick: drawn in a 16 box at 1.8 rather than 24 at 2, so
  // it stays a hairline beside 13px copy instead of a bold mark.
  if (name === "tick") return <svg {...common} viewBox="0 0 16 16" strokeWidth={1.8}><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>;
  if (name === "sparkles") children = <><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" /></>;
  if (name === "play") children = <path d="M8 5v14l11-7z" />;
  if (name === "arrow") children = <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>;
  if (name === "users") children = <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>;
  if (name === "zap") children = <path d="M13 2 3 14h8l-1 8 10-12h-8l1-8z" />;
  if (name === "code") children = <><path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" /></>;
  if (name === "layers") children = <><path d="m12 2 10 6-10 6L2 8l10-6z" /><path d="m2 17 10 6 10-6" /><path d="m2 12 10 6 10-6" /></>;
  if (name === "alert") children = <><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></>;
  if (name === "close") children = <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>;
  if (name === "shield") children = <><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></>;
  if (name === "lock") children = <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>;
  if (name === "gift") children = <><path d="M20 12v10H4V12" /><path d="M2 7h20v5H2z" /><path d="M12 22V7" /><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" /><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" /></>;
  if (name === "download") children = <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M7 10l5 5 5-5" /><path d="M12 15V3" /></>;
  if (name === "chat") children = <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.9 8.9 0 0 1-4.1-1L3 20l1.1-4.6A8.4 8.4 0 0 1 3 11.4a8.4 8.4 0 0 1 8.5-8.4h.5a8.4 8.4 0 0 1 9 8.5z" />;
  if (name === "clock") children = <><circle cx="12" cy="12" r="9" /><path d="M12 7.2V12l3.2 2" /></>;
  if (name === "mail") children = <><rect x="3" y="5" width="18" height="14" rx="2.2" /><path d="m3.6 6.6 7.3 5.3a2 2 0 0 0 2.2 0l7.3-5.3" /></>;

  return <svg {...common}>{children}</svg>;
}

// Glowing tail of the hero headline: same font and weight as the rest of the
// sentence, tinted with a gradient clipped to the glyphs and haloed. Everything
// visual lives in .hl-mark (index.css) — including the fallback colour for
// engines without background-clip: text, and the reduced-motion variant, which
// keeps the look and drops the movement.
function Highlight({ children }) {
  return <span className="hl-mark">{children}</span>;
}

// Used in the navbar, the mobile menu, every page header and the footer — one
// change here swaps the logo everywhere. It is the brand logo drawn as a vector
// (src/brand.jsx), in the page's text colour; /public/logo.png (the square app
// icon) is shared with the favicon and versioned so a swap is not cached.
function Logo() {
  return (
    <span className="flex items-center select-none text-[#FAFAFA]">
      <MoventoLogo className="h-[26px] w-auto" title="movento" />
    </span>
  );
}

// Cheap, network-free placeholder shown until a card scrolls near the viewport.
// It carries the loading sweep too: a card that is about to arrive should not
// read as an empty box any more than one whose clip is still downloading.
function PreviewSkeleton({ item }) {
  return <><div className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-20`} /><LoadingSweep transparent /></>;
}

// Laid over a preview until its first frame is painted, so a clip that is
// still downloading shows a light band sweeping across the tile instead of a
// black rectangle. `transparent` keeps what is underneath visible (a poster
// frame, the skeleton's gradient) and only adds the sweep.
function LoadingSweep({ done = false, transparent = false }) {
  return <div aria-hidden="true" className={`mv-loading pointer-events-none z-[1] ${done ? "is-done" : ""}`} style={transparent ? { background: "transparent" } : undefined} />;
}

// Stable, readable identifier for a prompt's shareable URL. Accents are stripped
// so "Jack — 3D Creator" becomes "jack-3d-creator".
const slugify = (value) =>
  String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const promptPath = (item) => `/prompt/${slugify(item.title)}`;


// The still of a prompt's preview and its ratio (scripts/posters.mjs): the
// picture a card shows at once, and until its clip really plays. undefined when
// there is none on disk, never a path to a file that is not there.
const slugOf = (() => { const known = new Map(); return (item) => { if (!known.has(item.title)) known.set(item.title, slugify(item.title)); return known.get(item.title); }; })();
const posterFor = (item) => (POSTERS.p[slugOf(item)] ? `/posters/${slugOf(item)}.webp` : undefined);
const posterRatio = (item) => POSTERS.p[slugOf(item)] || null;
// The same for the clips of /backgrounds, named after their address.
const CLIP_STILLS = new Set(POSTERS.bg);
const clipId = (url) => { let h = 5381; for (const c of url) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const clipStill = (url) => (CLIP_STILLS.has(clipId(url)) ? `/posters/bg/${clipId(url)}.webp` : undefined);
// Asked for less movement, or for less data: the stills are enough.
const STILLS_ONLY = typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || Boolean(navigator.connection?.saveData));

// The popup's media slot, at the ratio every preview is rendered at.
const PREVIEW_RATIO = 1.35;
// The width the live site is laid out at before being scaled down. These are
// desktop designs: an iframe given the popup's own ~500px gets the mobile
// breakpoint, which is not the design anyone opened the card to look at. So the
// site is rendered wide and shrunk, the way a thumbnail is made.
const LIVE_PREVIEW_WIDTH = 1440;

// A demo shown as the running site rather than as a clip. Only reached for the
// addresses in LIVE_PREVIEW_EMAILS, and only inside the popup — the gallery
// holds 189 cards, and 189 third-party iframes is not a page.
function LiveSitePreview({ item }) {
  const hostRef = useRef(null);
  // null until measured: rendering the iframe before the factor is known would
  // flash the site at full width across the popup.
  const [scale, setScale] = useState(null);

  // The popup is as wide as the viewport lets it be, so the factor is measured
  // rather than assumed, and measured again whenever that width changes.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const measure = () => setScale(host.clientWidth / LIVE_PREVIEW_WIDTH);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={hostRef} className="relative w-full flex-none overflow-hidden bg-[#0B0B0D]" style={{ aspectRatio: String(PREVIEW_RATIO) }}>
      {scale !== null && (
        <iframe
          key={item.demo}
          src={item.demo}
          title={`${item.title} — ${t("live site", "site en ligne")}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          // Our own builds, but third-party origins all the same: let them run
          // and be clicked, and keep them off this page. allow-same-origin is
          // about the framed site's own origin, not ours.
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          className="absolute left-0 top-0 border-0"
          style={{ width: LIVE_PREVIEW_WIDTH, height: LIVE_PREVIEW_WIDTH / PREVIEW_RATIO, transform: `scale(${scale})`, transformOrigin: "top left" }}
        />
      )}
    </div>
  );
}

// An open prompt, in a window over the gallery: the preview on the left with
// a way back, and on the right the name, the category, the tags, the copy
// button and how to use it. Opened from any card, right where the visitor is:
// the page behind does not move (it used to jump back up to the top of the
// gallery, a long smooth scroll from a card far down), and closing it (the
// arrow, Escape or a click outside) leaves them on the same card.
const onPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
// Seen on a phone, built on a computer: the prompt's address handed to the
// phone's own share sheet (AirDrop, a message to oneself, an email), or copied.
async function sendToComputer(item) {
  const url = `${window.location.origin}${promptPath(item)}`;
  track("prompt_sent_to_computer", { prompt: item.title });
  try {
    if (navigator.share) { await navigator.share({ title: `${item.title} · Movento`, url }); return "shared"; }
  } catch (error) { if (error?.name === "AbortError") return ""; }
  try { await navigator.clipboard.writeText(url); return "copied"; } catch { return ""; }
}
function PromptFeature({ phone = false, ...props }) {
  return phone ? <PromptOnPhone {...props} /> : <PromptWindow {...props} />;
}
function PromptOnPhone({ item, index = 0, count = 1, itemAt, onStep, onClose, onCopy, copied, access, aiEmail }) {
  const [aiOpen, setAiOpen] = useState(false);
  const [sent, setSent] = useState("");
  useEffect(() => { setSent(""); }, [item.file]);
  if (typeof document === "undefined") return null;
  const unlocked = access.hasPremiumAccess || access.owned || FREE_PROMPT_FILES.has(item.file);
  return createPortal(
    <PromptSheet item={item} index={index} count={count} itemAt={itemAt} onStep={onStep} onClose={onClose} t={t} Icon={Icon}
      media={(x) => ({ poster: posterFor(x), ratio: posterRatio(x), isVideo: isVideoPreview(x.preview), isImage: isImagePreview(x.preview), fallback: <GeneratedPreview item={x} /> })}
      how={t("Copy the prompt, paste it into Lovable, Cursor or Claude, then ask for your changes.", "Copie le prompt, colle-le dans Lovable, Cursor ou Claude, puis demande tes modifs.")}
      action={{ onClick: onCopy, done: copied, label: copied ? t("Copied", "Copié") : unlocked ? t("Copy the prompt", "Copier le prompt") : access.credits > 0 ? t("Choose this one", "Choisir celui-ci") : t("Unlock this prompt", "Débloquer ce prompt") }}
      links={[
        SHOW_DEMO_LINKS && item.demo && { id: "demo", label: t("See the site", "Voir le site"), href: item.demo, out: true, onClick: () => track("prompt_demo_opened", { prompt: item.title, category: item.category }) },
        { id: "send", label: sent === "copied" ? t("Link copied", "Lien copié") : t("Send to my computer", "Envoyer sur mon ordi"), onClick: async () => setSent(await sendToComputer(item)) },
        aiEmail && { id: "ai", wide: true, label: t("Adapt it to my brand", "L'adapter à ma marque"), onClick: () => { setAiOpen(true); track("ai_panel_opened", { prompt: item.title }); } },
      ]}
      extra={aiOpen ? <AiCustomizer item={item} email={aiEmail} onClose={() => setAiOpen(false)} /> : null}
    />, document.body);
}
function PromptWindow({ item, onClose, onCopy, copied, access, live, aiEmail, aiOffer }) {
  const ref = useRef(null);
  const [aiOpen, setAiOpen] = useState(false);
  // The page behind stays where it is and does not scroll under the window.
  usePageLock();
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    // While a window is open over this one, Escape closes that one.
    const onKey = (e) => { if (e.key === "Escape" && !document.querySelector("[data-ai-panel], [data-unlock], [data-exit-offer], [data-winback]")) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.file]);

  const isFree = FREE_PROMPT_FILES.has(item.file);
  const unlocked = access.hasPremiumAccess || access.owned;
  const label = copied
    ? [<Icon key="i" name="check" className="h-4 w-4" />, t("Copied", "Copié")]
    : unlocked ? [<Icon key="i" name="copy" className="h-4 w-4" />, t("Copy prompt", "Copier le prompt")]
    : isFree ? [<Icon key="i" name="gift" className="h-4 w-4" />, t("Copy for free", "Copier gratuitement")]
    : access.credits > 0 ? [<Icon key="i" name="gift" className="h-4 w-4" />, t("Choose it", "Le choisir")]
    : [<svg key="i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-4 w-4 text-amber-500"><path d="M2 7.5 6.5 11 12 4l5.5 7L22 7.5 20 19H4L2 7.5Zm2.5 13h15v1h-15z" /></svg>, t("Unlock", "Débloquer")];

  if (typeof document === "undefined") return null;
  // Under the AI panel (z-[70]), which opens over it.
  return createPortal(
    <motion.div data-prompt-window role="dialog" aria-modal="true" aria-label={item.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <motion.div ref={ref} tabIndex={-1} initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-y-auto overscroll-contain rounded-t-2xl bg-[#101012] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09),0_50px_120px_-60px_rgba(0,0,0,1)] outline-none sm:max-h-[88vh] sm:rounded-2xl md:flex-row">
      <div className="relative min-w-0 bg-[#0B0B0D] md:flex md:flex-1 md:flex-col md:justify-center">
        <PromptPopupMedia key={item.file} item={item} live={live} />
        <button onClick={onClose} aria-label={t("Back to the gallery", "Retour à la galerie")} className="absolute left-3 top-3 z-20 grid h-10 w-10 place-items-center rounded-full bg-black/70 text-white backdrop-blur transition hover:bg-black/90">
          <Icon name="arrow" className="h-4 w-4 rotate-180" />
        </button>
      </div>
      <div className="flex flex-col gap-5 p-5 md:w-[260px] md:flex-none lg:w-[280px] lg:p-6">
        <div>
          <h2 className="text-xl font-bold leading-tight tracking-tight text-white">{item.title}</h2>
          <p className="mt-1 text-sm text-white/50">{item.category}</p>
          {item.tags?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {item.tags.slice(0, 4).map((tag) => <span key={tag} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/60">{tag}</span>)}
            </div>
          )}
        </div>
        <button onClick={onCopy} className={`flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-bold transition ${copied ? "bg-emerald-400/15 text-emerald-300" : "bg-[#FAFAFA] text-[#0A0A0B] hover:bg-white"}`}>
          {label}
        </button>
        {/* For those who bought the AI option: the same prompt rewritten for
            their own brand, from a short brief. */}
        {aiEmail && (
          <button type="button" onClick={() => { setAiOpen(true); track("ai_panel_opened", { prompt: item.title }); }} className="-mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold text-white/80 transition hover:border-white/35 hover:text-white">
            <Icon name="zap" className="h-4 w-4" /> {t("Adapt it with AI", "Adapter avec l'IA")}
          </button>
        )}
        {/* A member without the option: the same button leads to the account
            page, where it can be added. */}
        {!aiEmail && aiOffer && (
          <a href={aiOffer} onClick={() => track("ai_option_offered", { prompt: item.title })} className="-mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold text-white/80 transition hover:border-white/35 hover:text-white">
            <Icon name="zap" className="h-4 w-4" /> {t("Adapt it with AI", "Adapter avec l'IA")} <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white/70">{t("Option", "Option")}</span>
          </a>
        )}
        {aiOpen && <AiCustomizer item={item} email={aiEmail} onClose={() => setAiOpen(false)} />}
        {/* Deliberately not `link`, which REPLACES the copy action: a demo is
            the finished site to look at before copying. */}
        {SHOW_DEMO_LINKS && item.demo && (
          <a href={item.demo} target="_blank" rel="noopener noreferrer" onClick={() => track("prompt_demo_opened", { prompt: item.title, category: item.category })} className="-mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold text-white/85 transition hover:border-white/35 hover:text-white">
            {t("Open the live site", "Ouvrir le site en ligne")} <Icon name="arrow" className="h-3.5 w-3.5 -rotate-45" />
          </a>
        )}
        <div className="border-t border-white/[0.07] pt-4">
          <p className="text-[13px] text-white/55">{t("How to use it", "Comment l'utiliser")}</p>
          <ol className="mt-3 space-y-2">
            {[
              t("Copy the prompt.", "Copie le prompt."),
              t("Paste it into Lovable, Cursor or Claude.", "Colle-le dans Lovable, Cursor ou Claude."),
              t("Ask for your changes: name, copy, images.", "Demande tes modifs : nom, textes, images."),
            ].map((step, i) => (
              <li key={step} className="flex gap-2.5 text-[13px] leading-snug text-white/55">
                <span className="mt-px grid h-[18px] w-[18px] flex-none place-items-center rounded-full bg-white/[0.07] text-[10px] font-semibold text-white/70">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </motion.div>
    </motion.div>,
    document.body,
  );
}

// The window a locked prompt's button opens over it (src/UnlockWindow.jsx), with
// what lifetime costs this visitor now. `upgrade`: their own price, once they
// paid for packs; `asking` while the server works it out.
const UNLOCK_HERE = Boolean(lifetimePlan) && CHECKOUT_PROVIDER_PUBLIC === "mollie";
function Unlock({ item, upgrade, covered, asking, email, onClose }) {
  // The page can have been open since before the price rose.
  const [rises, setRises] = useState(() => LIFETIME_RISES && lifetimePriceRises());
  useEffect(() => {
    if (!rises) return undefined;
    const timer = window.setTimeout(() => setRises(false), Math.max(0, LIFETIME_PROMO_END - Date.now()));
    return () => window.clearTimeout(timer);
  }, [rises]);
  useEffect(countPriceSeen, []);
  const under = testCode() && !upgrade ? t("Test code: charged €1 at checkout", "Code de test : 1 € au paiement")
    : upgrade ? t(`${amountTag(upgrade.lifetime)} less the ${amountTag(upgrade.credit)} of ${paidBefore(upgrade.packs).en}`, `${amountTag(upgrade.lifetime)} moins les ${amountTag(upgrade.credit)} de ${paidBefore(upgrade.packs).fr}`)
    : rises ? <>{t(`${eur(PRICE_LIFETIME_STANDARD)} from January 2`, `${eur(PRICE_LIFETIME_STANDARD)} dès le 2 janvier`)}{"\u00a0· "}<span className="whitespace-nowrap">{t("", "encore ")}<span className="text-white"><PromoTimeLeftInline end={LIFETIME_PROMO_END} /></span>{t(" left", "")}</span></>
    : t("No subscription", "Sans abonnement");
  const smallest = Math.min(...PROMPT_PACKS.map((p) => p.price));
  return (
    <UnlockWindow t={t} Icon={Icon} name={item.title.split(" — ")[0]} count={availablePrompts.length} refundDays={LEGAL.refundDays} onClose={onClose}
      design={{ poster: posterFor(item), ratio: posterRatio(item) || PREVIEW_RATIO, position: item.previewPosition, video: isVideoPreview(item.preview) && !STILLS_ONLY ? item.preview : "", image: isImagePreview(item.preview) ? item.preview : "", drawn: <GeneratedPreview item={item} /> }}
      originalPrice={!asking && !upgrade && rises ? eur(PRICE_LIFETIME_STANDARD) : ""}
      price={asking ? "" : upgrade ? amountTag(upgrade.price) : eur(rises ? PRICE_LIFETIME : lifetimePriceFor(visitorId()))} under={asking ? "" : under}
      offers={isSinglePlan && !PROMPT_PACKS_ON_SALE ? null : { href: `/pricing?from=${encodeURIComponent(slugify(item.title))}#m1`, label: PROMPT_PACKS_ON_SALE ? t(`Or ${eur(termOf("m1").price)} a month, or a pack from ${eur(smallest)}`, `Ou ${eur(termOf("m1").price)} par mois, ou un pack dès ${eur(smallest)}`) : t(`Or ${eur(termOf("m1").price)} a month`, `Ou ${eur(termOf("m1").price)} par mois`), onClick: () => track("unlock_other_offers") }}
      pay={() => (covered ? window.location.assign("/upgrade") : openLifetimeCheckout(upgrade, email))}
      beside={(button) => (upgrade
        ? <UpgradeApplePay email={email} price={upgrade.price} from="unlock_window">{button}</UpgradeApplePay>
        : <PlanApplePay order={asking || covered || testCode() ? null : lifetimeOrder()} most={priceIn(rises ? PRICE_LIFETIME : lifetimePriceFor(visitorId()), CURRENCY)} from="unlock_window">{button}</PlanApplePay>)}
      solo={SOLO_ON_SALE && item.file === SOLO.file ? <PaySolo from="unlock_window" label={<><p className="text-[15px] font-semibold leading-5 tracking-[-0.015em]">{t("Just this prompt", "Juste ce prompt")}</p><p className="text-[14px] leading-5 text-white/75">{t(`${eur(SOLO.price)} once`, `${eur(SOLO.price)} une fois`)}</p></>} /> : null} />
  );
}

// What sits above the title in the popup: the clip, or — for the addresses that
// get them — the live site, with one tap back to the clip. The switch is not a
// nicety: a site that sends X-Frame-Options or a frame-ancestors policy frames
// as a blank box, and nothing cross-origin lets us detect that from here. The
// clip is always one click away, and the link under the title always opens the
// real thing in a tab.
function PromptPopupMedia({ item, live }) {
  const [mode, setMode] = useState(live ? "live" : "clip");
  // Per file, so stepping to another prompt shows the sweep again.
  const [loadedFile, setLoadedFile] = useState(null);
  const loaded = loadedFile === item.file;

  if (mode === "live") {
    return (
      <div className="relative flex-none">
        <LiveSitePreview item={item} />
        <button
          onClick={() => setMode("clip")}
          className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur transition hover:bg-black/85"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {t("Live — show the clip", "En direct — voir le clip")}
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex-none">
      {isVideoPreview(item.preview) ? (
        <video key={item.file} src={item.preview} poster={posterFor(item)} autoPlay loop muted playsInline disablePictureInPicture onLoadedData={() => setLoadedFile(item.file)} onError={() => setLoadedFile(item.file)} className="pointer-events-none w-full flex-none bg-[#0B0B0D] object-contain" style={{ aspectRatio: String(PREVIEW_RATIO), objectPosition: item.previewPosition || "center" }} />
      ) : isImagePreview(item.preview) ? (
        <img key={item.file} src={item.preview} alt={`${item.title} preview`} onLoad={() => setLoadedFile(item.file)} onError={() => setLoadedFile(item.file)} className="w-full flex-none bg-[#0B0B0D] object-contain" style={{ aspectRatio: String(PREVIEW_RATIO), objectPosition: item.previewPosition || "center" }} />
      ) : (
        <div className="relative w-full flex-none overflow-hidden bg-[#0B0B0D]" style={{ aspectRatio: String(PREVIEW_RATIO) }}><GeneratedPreview item={item} /></div>
      )}
      {(isVideoPreview(item.preview) || isImagePreview(item.preview)) && <LoadingSweep done={loaded} transparent={Boolean(posterFor(item))} />}
      {live && (
        <button
          onClick={() => setMode("live")}
          className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur transition hover:bg-black/85"
        >
          <Icon name="arrow" className="h-3 w-3 -rotate-45" /> {t("Show the live site", "Voir en direct")}
        </button>
      )}
    </div>
  );
}

function GeneratedPreview({ item }) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className={`absolute -left-10 -top-10 h-56 w-56 rounded-full bg-gradient-to-br ${item.gradient} opacity-45 blur-3xl`} />
      <div className={`absolute -bottom-16 right-0 h-72 w-72 rounded-full bg-gradient-to-br ${item.gradient} opacity-35 blur-3xl`} />
      <div className="absolute inset-5 rounded-[22px] border border-white/70 bg-white/[0.04] p-4 backdrop-blur-xl shadow-sm">
        <div className="mb-4 flex items-center justify-between"><div className="h-3 w-20 rounded-full bg-white/15" /><div className="flex gap-1.5"><div className="h-2 w-2 rounded-full bg-white/15" /><div className="h-2 w-2 rounded-full bg-white/10" /><div className="h-2 w-2 rounded-full bg-white/[0.07]" /></div></div>
        <div className="grid h-[78%] grid-cols-[0.9fr_1.1fr] gap-3">
          <div className="space-y-3"><div className="h-5 w-24 rounded-full bg-white/15" /><div className="h-16 rounded-2xl bg-white/[0.06]" /><div className="h-3 w-28 rounded-full bg-white/10" /><div className="h-3 w-20 rounded-full bg-white/[0.06]" /><div className="mt-4 h-9 w-24 rounded-full bg-white/20" /></div>
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="relative rounded-[24px] border border-white/70 bg-white/[0.05] p-3 shadow-lg shadow-black/50">
            <div className="mb-3 h-4 w-24 rounded-full bg-white/15" />
            <div className="space-y-2">{[72, 48, 88, 58].map((w, i) => <div key={i} className="flex items-center gap-2"><div className="h-7 w-7 rounded-xl bg-white/[0.07]" /><div className="h-2 rounded-full bg-white/12" style={{ width: `${w}%` }} /></div>)}</div>
            <div className="absolute bottom-3 right-3 rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[10px] text-white/55 backdrop-blur">Preview</div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

// Every preview's ratio, once measured anywhere, for the whole visit and the
// next ones (localStorage). A card's height must never change once it has
// been seen: with the gallery in columns, a card that grows or shrinks above
// the screen shifts its column alone, and no scroll anchoring can make up for
// it — that was the jolting on the way back up the gallery.
const RATIO_KEY = "movento_preview_ratios";
const PREVIEW_RATIOS = (() => {
  try { return new Map(Object.entries(JSON.parse(window.localStorage.getItem(RATIO_KEY) || "{}"))); } catch { return new Map(); }
})();
let ratioSaveTimer = 0;
function rememberRatio(url, ratio) {
  if (!url || !(ratio > 0.2 && ratio < 5)) return;
  const r = Math.round(ratio * 10000) / 10000;
  if (PREVIEW_RATIOS.get(url) === r) return;
  PREVIEW_RATIOS.set(url, r);
  clearTimeout(ratioSaveTimer);
  ratioSaveTimer = setTimeout(() => {
    try { window.localStorage.setItem(RATIO_KEY, JSON.stringify(Object.fromEntries([...PREVIEW_RATIOS].slice(-600)))); } catch {}
  }, 800);
}

function PreviewCard({ item, badge, onClick, onPreview, held, pressed }) {
  const [previewFailed, setPreviewFailed] = useState(false);
  const [near, setNear] = useState(false);        // media is mounted
  const [visible, setVisible] = useState(false);  // media is playing
  // The preview's own ratio, measured once it loads. The tile has to keep its
  // height when the media unmounts, or every card above the viewport collapses
  // to the 1.35 fallback and the page scrolls out from under the reader.
  const still = posterFor(item);
  const known = posterRatio(item);
  const [ratio, setRatioState] = useState(() => known || PREVIEW_RATIOS.get(item.preview) || null);
  const ratioRef = useRef(ratio);
  const inBandRef = useRef(false);
  const setRatio = (r) => {
    // Known from the still: the card has its final height already.
    if (known) return;
    rememberRatio(item.preview, r);
    ratioRef.current = PREVIEW_RATIOS.get(item.preview) || r;
    setRatioState(ratioRef.current);
    // Left mounted only to be measured (see below): it can go now.
    if (!inBandRef.current) setNear(false);
  };
  // First frame painted. Reset when the media unmounts, since it starts
  // loading again from nothing when the card comes back.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { if (!near) setLoaded(false); }, [near]);
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hasVideo = !previewFailed && isVideoPreview(item.preview);
  const hasImage = !previewFailed && isImagePreview(item.preview);
  // Every preview is shown whole, at its own ratio: nothing is cropped, and
  // the navbar and footer of the design — the two parts a buyer looks at
  // first — are always in the tile.
  // Only drift the stills, and only while the card is actually on screen — an
  // off-screen animation still costs a compositor layer on every card.
  const driftClass = hasImage && visible && isStillPreview(item.preview) ? "mv-kenburns" : "";
  // What the placeholder stands in at: the real ratio once it is known, the
  // same 1.35 the media falls back to until then.
  const tileRatio = ratio ? String(ratio) : "1.35";

  // Two bands, because mounting and playing are different costs.
  //
  // `near` MOUNTS and UNMOUNTS the media. It used to be sticky — once a card
  // had been seen its <video> stayed in the tree for good — and pausing an
  // off-screen clip does not release its decoder or its buffer. Measured on an
  // iPhone profile, scrolling the gallery to the foot left 131 mounted videos,
  // every one of them with decoded data, and 3.3s of blocked main thread. That
  // is the bug that made the catalogue unusable on a phone. None of it showed
  // in the JS heap, which sat flat at 9.5MB: video buffers are not on it.
  //
  // `visible` only starts and stops playback, as before.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") { setNear(true); setVisible(true); return undefined; }
    // One viewport of slack either side, so a card is ready before it arrives
    // and is not torn down by a few pixels of overscroll.
    // A card scrolled past before its media reported its size stays mounted
    // until it has (setRatio unmounts it then), so its height is settled
    // before anyone scrolls back to it.
    //
    // With a still in place nothing is empty, so the clip can wait until the
    // card is almost there, and until the reader stops on it: a gallery flown
    // through costs a few kilobytes a card instead of megabytes.
    let dwell = 0;
    const mountIO = new IntersectionObserver(([e]) => {
      inBandRef.current = e.isIntersecting;
      clearTimeout(dwell);
      if (still) {
        if (STILLS_ONLY) return;
        if (e.isIntersecting) dwell = setTimeout(() => setNear(true), 220);
        else setNear(false);
        return;
      }
      if (e.isIntersecting || ratioRef.current || !isVideoPreview(item.preview) && !isImagePreview(item.preview)) setNear(e.isIntersecting);
    }, { rootMargin: still ? "160px 0px" : "900px 0px", threshold: 0 });
    const playIO = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "0px", threshold: 0.01 });
    mountIO.observe(el);
    playIO.observe(el);
    return () => { clearTimeout(dwell); mountIO.disconnect(); playIO.disconnect(); };
  }, []);

  // Play only the previews on screen, so a phone never decodes 40 clips at once.
  // Runs after render, so videoRef is always mounted when this fires.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    // Set muted on the element itself, not only through the JSX prop: iOS
    // grants inline autoplay on the element's own state at play() time, and a
    // freshly created node can reach here before the attribute is reflected.
    // Without it the play() below is refused and the clip sits there paused.
    v.muted = true;
    if (!visible) { v.pause?.(); return; }
    v.play?.().catch(() => {
      // Autoplay can still be refused — iOS Low Power Mode is the common one.
      // Nudge the playhead so the element paints a frame instead of staying an
      // empty rectangle, which is exactly the failure this card had on phones.
      try { if (v.readyState >= 1 && !v.currentTime) v.currentTime = 0.1; } catch { /* seek not ready */ }
    });
  }, [visible, near]);

  // Every card opens the preview popup — the visitor sees the design play at a
  // usable size before deciding, and copies from there. Copying straight from
  // the grid gave no way to actually look at what you were taking.
  const handleClick = () => {
    if (onPreview) onPreview(item);
    else onClick?.();
  };

  return (
    <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} onClick={handleClick} role="button" tabIndex={0} aria-pressed={pressed} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleClick(); } }} className="group relative cursor-pointer transition-transform duration-200 max-sm:active:scale-[0.97]">
      {/* The tile takes the preview's own ratio: a 16:9 clip is a short tile,
          a portrait one a tall tile, and none of them gets letterbox bars. The
          1.35 fallback only holds the space until the media reports its size,
          so the column does not jump as clips arrive. */}
      {/* The hairline is drawn over the clip (after:), so the edge stays crisp
          whatever the clip's own colours are at its border. */}
      <div ref={containerRef} className="relative overflow-hidden rounded-[14px] bg-[#0A0A0C] transition duration-500 after:pointer-events-none after:absolute after:inset-0 after:z-[3] after:rounded-[14px] after:ring-1 after:ring-inset after:ring-white/[0.08] after:transition after:duration-300 group-hover:shadow-[0_34px_70px_-30px_rgba(0,0,0,1)] group-hover:after:ring-white/20">
      {/* One <video> for every viewport. Phones used to get a separate path —
          the static poster instead of the clip, to save bandwidth — but with a
          poster missing for 88 of the 100 clips that path degraded to an empty
          rectangle on real devices, so the gallery simply had no previews on
          mobile. Streaming the on-screen clips costs data; showing nothing
          costs the sale. The IntersectionObserver above still keeps it to the
          two or three cards actually on screen. */}
        {/* pointer-events-none on the clip itself: a tap that lands on a
            <video> hands iOS its native player and the preview takes over the
            whole screen, one card at a time. With the clip transparent to
            hit-testing the tap passes through to the card, which opens the
            popup — the one thing a tap here is supposed to do. */}
        {/* Said on the tile, not in a tooltip: a gift glyph in the corner of
            the title row is only legible to someone already hunting for it,
            and the whole point of the giveaway is that it reads at a glance. */}
        {/* Keyed on what is actually free, NEVER on the showcase set. The two
            used to be the same list, and when the giveaway ended these four
            kept a "Gratuit" badge over a prompt the copy button then refused
            — the worst kind of wrong, since it is read before the click.
            A running trial is the one case where the showcase is the answer,
            because then the free days are exactly what it covers.
            Dropped once the visitor holds the prompt some OTHER way — full
            access or a separate purchase — because the offer is spent. Not
            merely "unlocked": a free prompt is unlocked BY being free, and
            hiding the badge for that would hide it from the only people it is
            aimed at. */}
        {(TRIAL_DAYS > 0 ? SHOWCASE_SET.has(item.file) : FREE_PROMPT_FILES.has(item.file)) && !held && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/55 py-1 pl-2 pr-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16),0_8px_20px_-8px_rgba(0,0,0,0.8)] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" /> {TRIAL_DAYS > 0 ? t(`${TRIAL_DAYS} days free`, `${TRIAL_DAYS} jours offerts`) : t("Free", "Gratuit")}
          </span>
        )}
        {still ? (
          // The still, then the clip over it once it plays: refused by the
          // phone, or its host down, the card keeps its picture.
          <div className="relative transition duration-700 ease-out group-hover:scale-[1.03]" style={{ aspectRatio: tileRatio }}>
            <img src={still} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            {near && hasVideo && <video ref={videoRef} src={item.preview} disablePictureInPicture autoPlay loop muted playsInline preload="metadata" onPlaying={() => setLoaded(true)} onError={() => setPreviewFailed(true)} className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`} />}
            {near && hasImage && <img src={item.preview} alt="" decoding="async" onLoad={() => setLoaded(true)} onError={() => setPreviewFailed(true)} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"} ${driftClass}`} />}
          </div>
        ) : <>
        {!near ? <div className="relative" style={{ aspectRatio: tileRatio }}><PreviewSkeleton item={item} /></div> : hasVideo ? <video ref={videoRef} src={item.preview} disablePictureInPicture className="pointer-events-none block h-auto w-full object-cover transition duration-700 ease-out group-hover:scale-[1.03]" style={{ aspectRatio: ratio ? String(ratio) : "auto 1.35 / 1" }} autoPlay loop muted playsInline preload="metadata" onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth && v.videoHeight) setRatio(v.videoWidth / v.videoHeight); }} onLoadedData={() => setLoaded(true)} onError={() => setPreviewFailed(true)} /> : hasImage ? <img className={`block h-auto w-full object-cover ${driftClass} transition duration-500`} style={{ aspectRatio: ratio ? String(ratio) : "auto 1.35 / 1" }} src={item.preview} alt={`${item.title} preview`} loading="lazy" decoding="async" onLoad={(e) => { const i = e.currentTarget; setLoaded(true); if (i.naturalWidth && i.naturalHeight) setRatio(i.naturalWidth / i.naturalHeight); }} onError={() => setPreviewFailed(true)} /> : <div className="relative" style={{ aspectRatio: tileRatio }}><GeneratedPreview item={item} /></div>}
        {near && (hasVideo || hasImage) && <LoadingSweep done={loaded} />}
        </>}
      </div>
      <div className="flex items-center justify-between gap-2 px-0.5 pb-1.5 pt-2.5 sm:gap-3 sm:px-1 sm:pb-1 sm:pt-3">
        {/* A phone's column is too narrow for the whole title: the name, then
            what it is, each on its line. */}
        <div className="min-w-0 sm:hidden">
          <h3 className="truncate text-[15.5px] font-medium leading-5 tracking-[-0.02em] text-[#FAFAFA]">{item.title.split(" — ")[0]}</h3>
          <p className="truncate text-[13px] leading-5 text-white/60">{item.title.split(" — ").slice(1).join(" — ") || item.category}</p>
        </div>
        <div className="hidden min-w-0 items-baseline gap-2.5 sm:flex">
          <h3 className="max-w-[78%] flex-none truncate text-[15px] font-medium tracking-[-0.015em] text-[#FAFAFA]">{item.title.split(" — ")[0]}</h3>
          <p className="truncate text-[13.5px] tracking-[-0.01em] text-white/55">{item.title.split(" — ").slice(1).join(" — ") || item.category}</p>
        </div>
        {badge}
      </div>
    </motion.div>
  );
}

function extractPrompt(md) {
  const heading = md.match(/^##\s*.*Prompt\s*$/im);
  if (!heading || heading.index === undefined) return md.trimEnd();
  let after = md.slice(heading.index + heading[0].length);
  const end = after.indexOf("* * *");
  if (end >= 0) after = after.slice(0, end);
  return after
    .replace(/^\s*\n/, "")
    .replace(/\n\*?Generated by MotionSites Export Tool\*?[\s\S]*$/g, "")
    .replace(/\n---\s*$/g, "")
    .replace(/^```(?:text)?\s*\n/i, "")
    .replace(/\n```\s*$/g, "")
    .trimEnd();
}

function validatePlanId(planId) {
  return visiblePlans.some((plan) => plan.id === planId);
}

function getCheckoutErrorMessage(error) {
  if (error?.name === "TypeError") {
    return t("The payment service cannot be reached right now. Please try again in a moment.", "Le service de paiement est injoignable pour le moment. Réessaie dans un instant.");
  }
  return error?.message || t("Unable to start the payment right now.", "Impossible de lancer le paiement pour le moment.");
}

function getStoredAccessEmail() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("movento_access_email") || "";
}

function getStoredLeadEmail() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("movento_lead_email") || "";
}


// visitorId (src/visitor.js): an anonymous id this browser keeps, sent with
// free copies so /admin can count who took one, and with the checkout so it
// can tell which buyers did the onboarding.

function fetchPromptText(item, email) {
  return fetch(`${API_BASE_URL}/api/prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ file: item.file, email, ...(FREE_PROMPT_FILES.has(item.file) ? { visitor: visitorId() } : {}) }),
  }).then(async (response) => {
    if (response.status === 429) {
      const data = await response.json().catch(() => ({}));
      throw Object.assign(new Error(apiError(data, t("Daily limit reached.", "Limite du jour atteinte."))), { name: "FairUseLimit" });
    }
    if (!response.ok) throw new Error("Prompt not found");
    const data = await response.json();
    return data.prompt;
  });
}

async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();

    try {
      return document.execCommand("copy");
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

function runSelfTests() {
  // The line-up of each variant of the pricing test (shared/pricing-test.js),
  // mirroring RETIRED_PLANS in api/_shared.js and the checkout's own draw.
  if (MONTH_ONLY) {
    console.assert(!validatePlanId("lifetime") && visiblePlans.map((plan) => plan.id).join() === "m1,m12", "no lifetime: the month and the year");
    console.assert(!CHRISTMAS_PROMO && !LIFETIME_RISES, "no Christmas offer shown");
  } else {
    console.assert(visiblePlans.map((plan) => plan.id).join() === [...(PRICING_VARIANT === "B" ? [] : ["m1"]), "lifetime", ...(LIFETIME_PLUS_ON_SALE ? ["lifetime_plus"] : [])].join(), "the month (variant A) and lifetime are on sale, in this order");
    console.assert(!validatePlanId("m3") && plans.find((plan) => plan.id === "m3")?.subtitle === FEATURE_FAIR_USE, "those who took the 3 months keep their fair use");
    console.assert(termOf("m1").price === 29.99 && plans.find((plan) => plan.id === "m1").features.includes(FEATURE_UNLIMITED), "the month at 29.99 €, unlimited");
    console.assert(termOf("m12").price === 179 && plans.find((plan) => plan.id === "m12")?.features.includes(FEATURE_UNLIMITED), "the years taken are unlimited");
    console.assert(visiblePlans.every((plan) => plan.features.includes(FEATURE_MCP) === MCP_PLANS.includes(plan.id === "lifetime_plus" ? "lifetime" : plan.id)), "a card shows the MCP when its plan includes it, and only then");
    console.assert(!PROMPT_PACKS_ON_SALE, "the prompt packs are off sale");
    console.assert(FEATURED_TERM === null && FEATURED_OFFER.price === PRICE_LIFETIME, "while lifetime is the offer pushed, the bar and the anchor quote it, not the month");
    console.assert(PRICE_LIFETIME === (PRICING_VARIANT === "B" ? 39 : LIFETIME_RISES ? 89 : 399), "lifetime price follows the holiday offer");
    console.assert(visiblePlans.some((plan) => plan.id === "lifetime"), "lifetime is on sale");
  }
  console.assert(["monthly", "yearly"].every((id) => !validatePlanId(id)), "every other plan is retired and none should be purchasable");
  console.assert(pricingVariant("") === "A" && ["A", "B"].includes(PRICING_VARIANT) && (PRICING_TEST.active || PRICING_VARIANT === "A"), "the pricing test draws A or B, and A without a visitor id or once it is off");
  // A card may not promise an extra its kind is not granted: the card is the
  // promise, EBOOK_KINDS and SUPPORT_KINDS are what keep it, and the two going
  // out of step is the one failure here a buyer finds out about after paying.
  // Lifetime + options is stored as a lifetime (api/_mollie.js).
  const kindOfPlan = (id) => (id === "lifetime_plus" ? "lifetime" : id);
  console.assert(visiblePlans.every((plan) => !plan.bonus || EBOOK_KINDS.has(kindOfPlan(plan.id))), "no card may offer the ebook unless its kind is granted it");
  console.assert(visiblePlans.every((plan) => !plan.perk || SUPPORT_KINDS.has(kindOfPlan(plan.id))), "no card may offer support unless its kind is granted it");
  console.assert(earnedEbook({ kind: "m1" }) && earnedEbook({ kind: "m12" }) && earnedEbook({ kind: "lifetime" }), "the ebook comes with the month on sale, and with the terms that carried it");
  console.assert(earnedEbook({ kind: "m3" }), "the retired quarter was sold as \"+ EBOOK\" and its buyers keep it");
  console.assert(earnedEbook({}), "an unidentified plan must not lose the ebook");
  // Retired does not mean cut off: the people already on a subscription keep
  // everything their plan granted them.
  console.assert(earnedEbook({ kind: "yearly" }) && !earnedEbook({ kind: "monthly" }), "annual subscribers keep the ebook, the retired 21.99 monthly never had it");
  console.assert(earnedSupport({ kind: "m1" }) && earnedSupport({ kind: "m12" }) && earnedSupport({ kind: "lifetime" }) && earnedSupport({ kind: "yearly" }), "support follows the month on sale, the twelve-month term, lifetime, and the plans sold with it");
  console.assert(earnedSupport({ kind: "m3" }) && !earnedSupport({ kind: "monthly" }), "3 months carries the support; the old 18,99€ month never did");
  console.assert(!earnedSupport({}), "support must never be handed to an unidentified plan");
  console.assert(canSeeLivePreviews("teammoventoino1@gmail.com") && canSeeLivePreviews(" TeamMoventoino1@Gmail.COM "), "the live-preview address must match however it happens to be typed");
  console.assert(!canSeeLivePreviews("") && !canSeeLivePreviews(null) && !canSeeLivePreviews(undefined) && !canSeeLivePreviews("someone@else.com"), "no other address, and no empty one, gets the live previews");
  console.assert(prompts.filter((item) => item.demo).every((item) => /^https:\/\//.test(item.demo)), "every demo must be an https URL, or the iframe is blocked as mixed content");
  // The popup names whatever is free, so the two have to agree. Not compared
  // against api/_shared.js here — that set is not imported — so the mirror is
  // checked by a script before each commit instead.
  // Nothing is free: every prompt is behind the offer.
  console.assert(FREE_PROMPT_FILES.size === 0 && freePromptItems.length === 0, "no prompt is given away");
  console.assert(SHOWCASE_FILES.every((f) => prompts.some((item) => item.file === f)), "every showcase filename must belong to a catalogue entry");
  console.assert(freePromptItems.every((item) => isPromptAvailable(item) && item.title), "a free prompt with no markdown or no title would be a badge promising a 404");
  // The badge, the sort and the API all key on FREE_PROMPT_FILES, so a name in
  // it that matches no entry is a giveaway nobody can find.
  console.assert([...FREE_PROMPT_FILES].every((f) => prompts.some((item) => item.file === f)), "every free filename must belong to a catalogue entry");
  // Free outranks pinned, which is the whole point of dropping the popup: the
  // offer has to be the first thing in the gallery, not an interruption.
  // What the gallery opens on, now that nothing is free: pinned work, newest
  // first, and every one of it moving. A still tile at the top reads as a
  // broken one.
  // A `lead` card is the one exception: it is placed first on purpose, and the
  // Ciao still is there because its clip made the page stutter.
  console.assert(availablePrompts.slice(0, 8).every((item) => isPinned(item) && (item.lead || movesItself(item))), "the gallery must open on pinned prompts that move by themselves");
  // The container and the motion are two different questions, and a higgs URL
  // answers them from two different places: output=webp says what element to
  // mount, the .png source says there is nothing moving inside it.
  const higgsPreview = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fexample.net%2Fa.png&w=1280&q=85";
  console.assert(deliveredExt(higgsPreview) === ".webp", "a converting proxy's output decides which element is mounted");
  console.assert(isImagePreview(higgsPreview) && !isVideoPreview(higgsPreview), "it is an image, not a video");
  console.assert(isStillPreview(higgsPreview), "a png converted to webp is still a still, and the card must drift it or it does not move at all");
  console.assert(deliveredExt("https://cdn.example/clip.mp4?tag=29") === ".mp4", "a query string must not hide a real extension");
  console.assert(isStillPreview("https://cdn.example/shot.png") && !isStillPreview("https://cdn.example/loop.gif"), "stills drift, gifs animate themselves");
  console.assert(prompts.every((item) => !item.preview || isVideoPreview(item.preview) || isImagePreview(item.preview)), "every preview must classify, or its card falls back to the gradient");
  // The checkout session's options. Whop reads them once and refuses to change
  // them, so a wrong one is the wrong order rather than a cosmetic slip.
  const sessionOpts = checkoutSessionOptions({ planId: "plan_abc123", prefillEmail: "buyer@example.com", promoCode: "", affiliateCode: "", metadata: { plan: "lifetime" } });
  console.assert(sessionOpts.plan === "plan_abc123", "the plan the buyer clicked is the plan that gets charged");
  console.assert(sessionOpts.promoCode === undefined && sessionOpts.affiliateCode === undefined, "an empty code must be absent, not empty: Whop shows a reason for a code nobody typed");
  console.assert(sessionOpts.locale === "fr" || sessionOpts.locale === "en", "the locale must be one Whop ships its text in");
  console.assert(sessionOpts.appearance?.theme?.appearance === "dark", "the form opens over a dark page and has to match it");
  // The return URL is where a declined 3DS step lands too, so it must never
  // assert its own outcome — the status has to come from Whop.
  const back = new URL(sessionOpts.returnUrl);
  console.assert(back.pathname === "/success", "a finished checkout must come back to the page that reads the outcome");
  console.assert(back.searchParams.get("email") === "buyer@example.com", "the address rides along so activation is prefilled");
  console.assert(!back.searchParams.has("status") && !back.searchParams.has("checkout_status"), "we must never assert the outcome ourselves — a declined payment returns to this same URL");
  console.assert(back.protocol === "https:" || back.hostname === "localhost", "Whop only accepts an https return URL, or http on localhost");
  console.assert(!validatePlanId("weekly"), "weekly should be invalid");
  // On sale in the grid while the kill switch is on, and off it entirely when
  // it is not — the card and the checkout must never disagree.
  console.assert(validatePlanId("pack") === PROMPT_PACK_ENABLED, "the pack must be purchasable exactly when it is enabled");
  console.assert(plans.some((plan) => plan.id === "pack"), "the prompt pack must stay defined");
  console.assert(extractPrompt("# Test\n\n## Prompt\nhello\n* * *\nfooter") === "hello", "extractPrompt should parse prompt block");
  console.assert(extractPrompt("plain text") === "plain text", "extractPrompt should fallback to full markdown");
}

if (typeof window !== "undefined" && !window.__MOVENTO_TESTS_RAN__) {
  window.__MOVENTO_TESTS_RAN__ = true;
  runSelfTests();
}

// The sign-in dialog. Opened by an API answer (see AUTH_EVENT), for the email
// that answer was about:
//   setup  the account has no password yet: choose one (once)
//   login  it has one: enter it
// There is no way to close it and keep the access: either the password, or
// signing out, which leaves the visitor's view of the site. After the
// password, the page reloads so everything on it is fetched again, signed in.
function AuthGate() {
  const [ask, setAsk] = useState(null); // { mode, email }
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [state, setState] = useState({ loading: false, error: "" });

  useEffect(() => {
    const onAsk = (event) => {
      const { mode, email } = event.detail || {};
      if (!email || window.location.pathname === "/admin") return;
      // Several answers can ask at once: one dialog, for the first email.
      setAsk((current) => (current && current.email !== email ? current : { mode, email }));
    };
    window.addEventListener(AUTH_EVENT, onAsk);
    return () => window.removeEventListener(AUTH_EVENT, onAsk);
  }, []);
  useEffect(() => {
    if (!ask) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [Boolean(ask)]);

  if (!ask) return null;
  const setup = ask.mode === "setup";
  const submit = async (e) => {
    e.preventDefault();
    if (state.loading) return;
    if (setup && password.length < 8) { setState({ loading: false, error: t("At least 8 characters.", "Au moins 8 caractères.") }); return; }
    if (setup && password !== confirm) { setState({ loading: false, error: t("The two passwords are not the same.", "Les deux mots de passe ne sont pas identiques.") }); return; }
    setState({ loading: true, error: "" });
    try {
      const r = await fetch(`${API_BASE_URL}/api/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: setup ? "setup" : "login", email: ask.email, password }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) {
        try { window.localStorage.setItem("movento_access_email", ask.email); } catch { /* the session still holds */ }
        track(setup ? "password_created" : "signed_in");
        window.location.reload();
        return;
      }
      // Someone set the password in the meantime: it is a sign-in now.
      if (setup && d.auth === "login") { setAsk({ mode: "login", email: ask.email }); setPassword(""); setConfirm(""); }
      setState({ loading: false, error: apiError(d, t("Not possible right now. Try again in a moment.", "Impossible pour le moment. Réessaie dans un instant.")) });
    } catch {
      setState({ loading: false, error: t("Not possible right now. Try again in a moment.", "Impossible pour le moment. Réessaie dans un instant.") });
    }
  };
  const field = OFFER_FIELD;
  return (
    <div data-auth-gate={ask.mode} className="fixed inset-0 z-[90] flex items-end justify-center bg-black/80 sm:items-center sm:p-6">
      <motion.form initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="auth-gate-title" className="w-full max-w-[460px] rounded-t-[26px] bg-[#101012] p-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] sm:rounded-[24px] sm:p-7 sm:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
        <h2 id="auth-gate-title" className={OFFER_TITLE}>{setup ? t("Create your password.", "Crée ton mot de passe.") : t("Your password.", "Ton mot de passe.")}</h2>
        <p className={OFFER_TEXT}>
          {setup
            ? t("Your Movento access is now protected by a password. Choose one for this email: you only do it once.", "Ton accès Movento est maintenant protégé par un mot de passe. Choisis-en un pour cet email : tu ne le fais qu'une fois.")
            : t("To open the access of this email.", "Pour ouvrir l'accès de cet email.")}
        </p>
        <p className="mt-1 break-all text-[15px] font-medium text-white">{ask.email}</p>
        {/* For password managers: the account the password belongs to. */}
        <input type="email" name="email" autoComplete="username" value={ask.email} readOnly hidden />
        <div className="mt-4 space-y-3">
          <div className="relative">
            <input autoFocus type={show ? "text" : "password"} name="password" autoComplete={setup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={setup ? t("8 characters or more", "8 caractères minimum") : t("Password", "Mot de passe")} aria-label={t("Password", "Mot de passe")} className={`${field} pr-20`} />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white/55 transition hover:text-white">{show ? t("Hide", "Masquer") : t("Show", "Afficher")}</button>
          </div>
          {setup && <input type={show ? "text" : "password"} name="confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={t("The same password again", "Le même mot de passe, encore")} aria-label={t("Confirm the password", "Confirme le mot de passe")} className={field} />}
        </div>
        {state.error && <p role="alert" className="mt-3 rounded-xl border border-red-400/25 bg-red-400/[0.07] px-3.5 py-2.5 text-sm text-red-200">{state.error}</p>}
        <button type="submit" disabled={state.loading || !password} className={`${OFFER_CTA} mt-4`}>
          {state.loading ? "…" : setup ? t("Create my password", "Créer mon mot de passe") : t("Sign in", "Me connecter")}
        </button>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <button type="button" onClick={signOut} className="font-semibold text-white/55 underline-offset-4 transition hover:text-white hover:underline">{t("Sign out / use another email", "Me déconnecter / utiliser un autre email")}</button>
          {!setup && <a href={supportUrl()} className="font-semibold text-white/55 underline-offset-4 transition hover:text-white hover:underline">{t("Forgot it? Write to us", "Oublié ? Écris-nous")}</a>}
        </div>
      </motion.form>
    </div>
  );
}

// Every page, plus the sign-in dialog above them all.
export default function MoventoSite() {
  return (
    <>
      <MoventoPages />
      <AuthGate />
    </>
  );
}

function MoventoPages() {
  // Seeded from ?q= so the nav's search, submitted from another page, lands on
  // the gallery already filtered.
  const [query, setQuery] = useState(() => (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("q") || "" : ""));
  // Arriving on /#prompts (or any anchor) from another page: the browser looks
  // for the anchor before the page has rendered it, so nothing scrolls. Look
  // again once it exists, for up to two seconds.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return undefined;
    let tries = 0;
    let frame = 0;
    const find = () => {
      const el = document.getElementById(id);
      if (el) { el.scrollIntoView({ block: "start" }); return; }
      if (tries++ < 120) frame = requestAnimationFrame(find);
    };
    frame = requestAnimationFrame(find);
    return () => cancelAnimationFrame(frame);
  }, []);
  const [copiedCard, setCopiedCard] = useState("");
  const [copyError, setCopyError] = useState("");
  const [unlockNotice, setUnlockNotice] = useState("");
  const [accessEmail, setAccessEmail] = useState(getStoredAccessEmail);
  const [hasPremiumAccess, setHasPremiumAccess] = useState(false);
  // Prompts bought one at a time, and purchases not yet spent on one. The
  // trial's prompts arrive through the same set: the API puts them in `owned`,
  // so everything that unlocks a bought prompt unlocks a trial one unchanged.
  const [ownedPrompts, setOwnedPrompts] = useState(() => new Set());
  // On the free days, as against paying. Not an access level of its own — what
  // is unlocked is already in ownedPrompts — only what the page should say
  // about why the rest is shut.
  const [trialActive, setTrialActive] = useState(false);
  const [promptCredits, setPromptCredits] = useState(0);
  // The options bought with the access (ADDONS). The prompt panel reads it to
  // offer the AI adaptation to those who hold it.
  const [myAddons, setMyAddons] = useState([]);
  // On a plan with a few prompts a day: said where the MCP is sold (to the
  // monthly subscribers), as it shares that count.
  const [readyPrompt, setReadyPrompt] = useState(null); // made for them, delivered, not opened yet
  const [subscriber, setSubscriber] = useState(false); // pays by subscription, which lifetime can replace
  const [accessKnown, setAccessKnown] = useState(false);
  const [fairUse, setFairUse] = useState(false);
  // On a seat of someone else's access: the options are theirs to buy.
  const [inTeam, setInTeam] = useState(false);
  // Back from paying for an option: read once, the account page clears it.
  const [backFromPaying] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("paid"));
  // A buyer who has not said where they found Movento (asked on /success
  // since 11 Dec 2026): asked again on their visits until they answer.
  const [askDiscovery, setAskDiscovery] = useState(false);
  const [accessStatus, setAccessStatus] = useState({ loading: false, message: "", error: "" });
  const [checkoutPlan, setCheckoutPlan] = useState(null); // plan being purchased in the embedded overlay
  const [leadEmail, setLeadEmail] = useState(getStoredLeadEmail);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [pendingFreeItem, setPendingFreeItem] = useState(null);
  const [leadEmailInput, setLeadEmailInput] = useState("");
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [previewItem, setPreviewItem] = useState(null); // prompt preview popup
  // The locked prompt whose offer is open (Unlock), over its popup. An entry of
  // its own in the history: "back" closes it and leaves the popup, and coming
  // back from the payment or from /pricing finds it open again.
  const [unlockItem, setUnlockItem] = useState(null);
  const openUnlock = (item) => {
    window.history.pushState({ unlock: true }, "");
    setUnlockItem(item);
  };
  const closeUnlock = () => {
    setUnlockItem(null);
    if (window.history.state?.unlock) window.history.back();
  };
  // The times it was closed, by its cross as by "back": ExitOffer's cue.
  const [unlockClosed, setUnlockClosed] = useState(0);
  const unlockWas = useRef(null);
  useEffect(() => {
    if (unlockWas.current && !unlockItem) setUnlockClosed((n) => n + 1);
    unlockWas.current = unlockItem;
  }, [unlockItem]);

  // Each prompt still has its own /prompt/<slug> address, so the URL bar can be
  // shared even without a copy button. Opening the popup pushes that URL and
  // closing it puts the gallery back, so the back button closes the popup
  // rather than leaving the site.
  const openPreview = (item) => {
    setPreviewItem(item);
    if (item && typeof window !== "undefined") window.history.pushState({}, "", promptPath(item));
  };
  // From one open prompt to its neighbour (a swipe, on a phone): the address
  // follows, without a history entry per prompt.
  const stepPreview = (d) => {
    const from = filtered.indexOf(previewItem);
    const next = from < 0 ? null : filtered[(from + d + filtered.length) % filtered.length];
    if (!next) return;
    setPreviewItem(next);
    window.history.replaceState({}, "", promptPath(next));
  };
  // Read once, not on every render: opening a card pushes /prompt/<slug> onto
  // the URL, and a flag recomputed from the pathname would swap the page body
  // out from under the open popup.
  const [knownMember] = useState(() => Boolean(getStoredAccessEmail()));
  const [isPromptsPage] = useState(() => typeof window !== "undefined" && window.location.pathname === "/prompts");
  const closePreview = () => {
    setPreviewItem(null);
    if (typeof window !== "undefined" && window.location.pathname.startsWith("/prompt/")) {
      window.history.pushState({}, "", isPromptsPage ? "/prompts" : "/");
    }
  };

  useEffect(() => {
    const syncFromUrl = () => {
      const slug = (window.location.pathname.match(/^\/prompt\/([^/?#]+)/) || [])[1];
      const item = slug ? availablePrompts.find((p) => slugify(p.title) === decodeURIComponent(slug).toLowerCase()) || null : null;
      setPreviewItem(item);
      setUnlockItem(UNLOCK_HERE && window.history.state?.unlock ? item : null);
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const isSuccessPage = typeof window !== "undefined" && window.location.pathname === "/success";
  const legalPath = typeof window !== "undefined" ? window.location.pathname : "";
  // The prompt the address names, when it names one.
  const promptAt = legalPath.startsWith("/prompt/") ? availablePrompts.find((p) => promptPath(p) === decodeURI(legalPath).toLowerCase().replace(/\/$/, "")) : null;
  const [promptGone] = useState(() => legalPath.startsWith("/prompt/") && !promptAt);
  useEffect(() => {
    const count = availablePrompts.length;
    applyPageMeta(legalPath, lang, promptAt ? t(`${promptAt.title} — AI website prompt | Movento`, `${promptAt.title} — prompt IA de site web | Movento`)
      : legalPath === "/prompts" ? t(`The ${count} AI website prompts — Movento`, `Les ${count} prompts IA pour sites web — Movento`) : "");
  }, [legalPath]);
  const isPricingPage = typeof window !== "undefined" && window.location.pathname === "/pricing";
  const isSubscriptionPage = typeof window !== "undefined" && window.location.pathname === "/subscription";
  const isAdminPage = typeof window !== "undefined" && window.location.pathname === "/admin";
  const isTikTokPage = typeof window !== "undefined" && window.location.pathname === "/tiktok";
  const isChoosePage = typeof window !== "undefined" && window.location.pathname === "/choose";
  const isPaddleTestPage = typeof window !== "undefined" && window.location.pathname === "/paddle-test";
  const isBackgroundsPage = typeof window !== "undefined" && window.location.pathname === "/backgrounds";
  const isKitPage = typeof window !== "undefined" && window.location.pathname === "/kit";
  const isTeamPage = typeof window !== "undefined" && window.location.pathname === "/team";
  const isLeadsPage = typeof window !== "undefined" && window.location.pathname === "/leads";
  const isAiPage = typeof window !== "undefined" && window.location.pathname === "/ai";
  const isCustomPage = typeof window !== "undefined" && window.location.pathname === "/sur-mesure";
  const isCustomOrderPage = typeof window !== "undefined" && window.location.pathname === "/prompt-sur-mesure";
  const isAccountPage = typeof window !== "undefined" && window.location.pathname === "/account";
  const isUpgradePage = typeof window !== "undefined" && window.location.pathname === "/upgrade";
  const isStartPage = typeof window !== "undefined" && window.location.pathname === "/commencer";

  useEffect(() => {
    const savedEmail = getStoredAccessEmail();
    if (!savedEmail) return;

    verifyAccess(savedEmail, { silent: true });
  }, []);

  useEffect(() => {
    if (!isSuccessPage || typeof window === "undefined") return;

    const sessionId = new URLSearchParams(window.location.search).get("session_id");
    if (!sessionId) return;

    async function confirmCheckoutSession() {
      setAccessStatus({ loading: true, message: t("Confirming your payment…", "Confirmation de ton paiement…"), error: "" });

      try {
        const response = await fetch(`${API_BASE_URL}/api/checkout-session?session_id=${encodeURIComponent(sessionId)}`);
        const data = await response.json();

        if (!response.ok || !data.hasAccess) throw new Error(apiError(data, t("Payment not confirmed.", "Paiement non confirmé.")));

        window.localStorage.setItem("movento_access_email", data.email);
        setAccessEmail(data.email);
        setHasPremiumAccess(true);
        setAccessStatus({ loading: false, message: `Accès premium activé pour ${data.email}.`, error: "" });
      } catch (error) {
        console.error("Erreur confirmation paiement", error);
        setAccessStatus({ loading: false, message: "", error: error.message || "Impossible de confirmer le paiement." });
      }
    }

    confirmCheckoutSession();
  }, [isSuccessPage]);

  // "all" | "new" | a category name. "new" is the top of the catalogue: entries
  // are added at the front of `prompts`, so position is the only recency we have.
  const [galleryFilter, setGalleryFilter] = useState("all");
  // How the cards are ordered, separate from what they are filtered on:
  // "featured" is the catalogue's own order (pinned, moving, newest first),
  // "recent" is purely by the date each prompt was added: the default, so the
  // latest prompts are always the first thing a visitor sees.
  const [galleryOrder, setGalleryOrder] = useState("recent");
  const chipsRef = useRef(null);
  // How many masonry columns to deal the cards into. JS has to know the number
  // because the cards are distributed in JS, not by CSS.
  //
  // Five across from 1280 up, against a row that now runs the full width of the
  // window: at 1280 that is a 224px card, which still holds a title, a category
  // and the lock, and every wider screen only makes it roomier.
  // Four across at most, however wide the screen gets. A fifth column shrank
  // every card past the point where the design inside it could be read, and
  // the preview IS the product — a row of thumbnails too small to judge sells
  // nothing. Wider cards on a large monitor are the intended trade.
  // Five only on wide screens (1536 and up), where a fifth of the row is
  // still close to 300px of preview.
  const columnsForWidth = () =>
    typeof window === "undefined" ? 2 : window.innerWidth >= 1536 ? 5 : window.innerWidth >= 1024 ? 4 : window.innerWidth >= 768 ? 3 : 2;
  const [galleryColumns, setGalleryColumns] = useState(columnsForWidth);
  const [phone, setPhone] = useState(onPhone);
  // On a phone, one large preview a row or two small ones: theirs to pick,
  // and remembered.
  const [large, setLarge] = useState(() => { try { return window.localStorage.getItem("movento_gallery_large") === "1"; } catch { return false; } });
  const pickLarge = (on) => { setLarge(on); track("gallery_size", { large: on }); try { window.localStorage.setItem("movento_gallery_large", on ? "1" : ""); } catch {} };
  useEffect(() => {
    const sync = () => { setGalleryColumns(columnsForWidth()); setPhone(onPhone()); };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  // availablePrompts plus whatever is private to this viewer, in front. The
  // "new" window counts positions, so for that one address it shifts by the
  // number of private cards — which is the right trade for seeing them first.
  const galleryPrompts = useMemo(
    () => {
      const mine = privatePromptsFor(accessEmail || leadEmail);
      const base = mine.length ? [...mine, ...availablePrompts] : availablePrompts;
      // Without access, the free prompts come right after the lead card:
      // the sample is the first thing a visitor can actually use.
      const all = hasPremiumAccess ? base : [
        ...base.filter((p) => p.lead),
        ...base.filter((p) => !p.lead && FREE_PROMPT_FILES.has(p.file)),
        ...base.filter((p) => !p.lead && !FREE_PROMPT_FILES.has(p.file)),
      ];
      // A pack buyer (or anyone holding prompts one by one, without the whole
      // catalogue) finds the prompts they picked first, in the order they
      // appear in the catalogue. With full access every prompt is theirs and
      // the order stays the catalogue's.
      if (hasPremiumAccess || !ownedPrompts.size) return all;
      return [...all.filter((p) => ownedPrompts.has(p.file)), ...all.filter((p) => !ownedPrompts.has(p.file))];
    },
    [accessEmail, leadEmail, hasPremiumAccess, ownedPrompts],
  );
  const filtered = useMemo(() => {
    // galleryPrompts is already in display order: newest first by git date.
    const list = searchIn(galleryPrompts.filter((p) => galleryFilter === "all" || p.category === galleryFilter), query);
    // Stable: same-day additions keep the catalogue's order between them.
    const ordered = galleryOrder !== "recent" ? list : list.map((p, i) => ({ p, i })).sort((a, b) => (addedAt(b.p) - addedAt(a.p)) || (a.i - b.i)).map(({ p }) => p);
    // Ciao Energy leads the gallery whatever the filter or the order, unless
    // a search is typed (then only what matches it).
    if (query.trim()) return ordered;
    const lead = galleryPrompts.find((p) => p.file === GALLERY_LEAD);
    return lead ? [lead, ...ordered.filter((p) => p.file !== GALLERY_LEAD)] : ordered;
  }, [query, galleryFilter, galleryOrder, galleryPrompts]);

  // The cards are put on the page as the reader comes to them, a screenful or
  // two ahead: 273 at once was most of what a phone had to build on arrival.
  const [shownCards, setShownCards] = useState(() => (onPhone() ? 16 : 40));
  const moreRef = useRef(null);
  useEffect(() => { setShownCards((n) => Math.min(n, onPhone() ? 16 : 40)); }, [query, galleryFilter, galleryOrder]);
  const moreCards = shownCards < filtered.length;
  useEffect(() => {
    const el = moreRef.current;
    if (!el || !moreCards) return undefined;
    if (typeof IntersectionObserver === "undefined") { setShownCards(Infinity); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setShownCards((n) => n + (onPhone() ? 16 : 40)); }, { rootMargin: "1600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [moreCards, shownCards]);

  async function verifyAccess(email = accessEmail, options = {}) {
    // Emails never contain whitespace, so strip every whitespace/zero-width char
    // (mobile autocomplete often injects a non-breaking or zero-width space that trim() misses).
    const normalizedEmail = String(email).replace(/[\s\u00AD\u200B-\u200D\u2060\uFEFF]/g, "").toLowerCase();
    if (!normalizedEmail) {
      setAccessStatus({ loading: false, message: "", error: "Enter the email used at checkout." });
      return false;
    }

    if (!options.silent) {
      setAccessStatus({ loading: true, message: "", error: "" });
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/verify-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      const data = await response.json();

      if (!response.ok) throw new Error(apiError(data, t("Unable to verify access.", "Impossible de vérifier l'accès.")));

      // The email is an account and this browser is not signed in as it: the
      // sign-in dialog is opening (AuthGate), and the page reloads once the
      // password is given. The email is kept, so the dialog comes back on the
      // next visit until then.
      if (data.auth === "login" || data.auth === "setup") {
        setHasPremiumAccess(false);
        setAccessEmail(normalizedEmail);
        if (!options.silent) setAccessStatus({ loading: false, message: "", error: "" });
        return false;
      }

      setHasPremiumAccess(Boolean(data.hasAccess));
      setTrialActive(Boolean(data.trial));
      setAccessEmail(normalizedEmail);
      const owned = Array.isArray(data.owned) ? data.owned : [];
      const credits = Number(data.credits) || 0;
      setOwnedPrompts(new Set(owned));
      setPromptCredits(credits);
      setMyAddons(Array.isArray(data.addons) ? data.addons : []);
      setFairUse(Boolean(data.fairUse));
      setInTeam(Boolean(data.team));
      setSubscriber(Boolean(data.subscriber));
      setReadyPrompt(data.ready || null);
      setAccessKnown(true);
      setAskDiscovery(data.auth === "ok" && data.discovered === false && (Boolean(data.hasAccess) || (Array.isArray(data.owned) && data.owned.length > 0)));

      if (data.hasAccess) {
        window.localStorage.setItem("movento_access_email", normalizedEmail);
        // Only count a deliberate unlock, not the silent re-check on every load.
        if (!options.silent) track("access_unlocked");
        if (!options.silent) setAccessStatus({ loading: false, message: "Premium access activated on this device.", error: "" });
        return true;
      }

      // Someone who bought a single prompt has no full access, but the email is
      // still theirs and still unlocks what they paid for. Forgetting it here
      // would lock them out of the prompt they own on every reload.
      if (owned.length || credits) {
        window.localStorage.setItem("movento_access_email", normalizedEmail);
        if (!options.silent) track("single_access_recognised", { owned: owned.length, credits });
        if (!options.silent) {
          setAccessStatus({
            loading: false,
            message: data.trial
              // A trial member bought nothing yet, so "your purchased prompts"
              // would be a lie, and a worrying one.
              ? t(`Trial running — your ${owned.length} prompt${owned.length > 1 ? "s are" : " is"} unlocked.`, `Essai en cours — ${owned.length > 1 ? `tes ${owned.length} prompts sont débloqués` : "ton prompt est débloqué"}.`)
              : credits
              ? t(`Purchase found — ${credits} prompt${credits > 1 ? "s" : ""} left to pick.`, `Achat trouvé — ${credits} prompt${credits > 1 ? "s" : ""} à choisir.`)
              : t("Your purchased prompts are unlocked on this device.", "Tes prompts achetés sont débloqués sur cet appareil."),
            error: "",
          });
        }
        return true;
      }

      window.localStorage.removeItem("movento_access_email");
      // A paying customer failing here is the outage signal worth watching.
      if (!options.silent) track("unlock_failed");
      if (!options.silent) setAccessStatus({ loading: false, message: "", error: `No payment found for "${normalizedEmail}". Make sure it matches your checkout email exactly.` });
      return false;
    } catch (error) {
      console.error("Access verification error", error);
      if (!options.silent) setAccessStatus({ loading: false, message: "", error: error.message || "Unable to verify access." });
      return false;
    }
  }

  function reportCopyError(error) {
    console.error("Prompt copy error", error);
    setCopiedCard("Error");
    setTimeout(() => setCopiedCard(""), 1600);

    const name = error?.name || "";
    const msg = String(error?.message || "");
    let message;
    if (name === "FairUseLimit") {
      message = msg;
    } else if (msg === "Prompt not found") {
      message = t("Prompt not found on the server (404). This is not your clipboard — please let us know.", "Prompt introuvable sur le serveur (erreur 404). Ce n'est pas votre presse-papiers — signalez-le nous.");
    } else if (name === "TypeError" || msg.toLowerCase().includes("fetch") || msg.toLowerCase().includes("network")) {
      message = t("Cannot reach the server. Check your connection and try again.", "Connexion au serveur impossible. Vérifiez votre réseau et réessayez.");
    } else {
      message = `Copie bloquée par votre navigateur (${name || "NotAllowedError"}). Réessayez, ou copiez depuis un autre navigateur (Chrome).`;
    }
    setCopyError(message);
    setTimeout(() => setCopyError(""), 8000);
  }

  async function fetchAndCopyPrompt(item, emailOverride) {
    const email = emailOverride || accessEmail || leadEmail;
    setCopyError("");
    const textPromise = fetchPromptText(item, email);
    textPromise.catch(() => {}); // avoid unhandled-rejection noise

    // Primary: ClipboardItem with a Promise keeps the click gesture valid across
    // the network round-trip (Safari/iOS/Chrome). Must run synchronously from the
    // click — no await before it.
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard && navigator.clipboard.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ "text/plain": textPromise.then((t) => new Blob([t], { type: "text/plain" })) }),
        ]);
        track("prompt_copied", { prompt: item.title, category: item.category });
        setCopiedCard(item.title);
        setTimeout(() => setCopiedCard(""), 1600);
        return;
      }
    } catch {
      // Fall through — resolve the text to tell a 404 apart from a clipboard block.
    }

    let text;
    try {
      text = await textPromise;
    } catch (error) {
      reportCopyError(error); // server "Prompt not found" / network
      return;
    }

    try {
      const copied = await copyTextToClipboard(text);
      if (!copied) throw Object.assign(new Error("Copy denied by browser"), { name: "NotAllowedError" });
      track("prompt_copied", { prompt: item.title, category: item.category });
      setCopiedCard(item.title);
      setTimeout(() => setCopiedCard(""), 1600);
    } catch (error) {
      reportCopyError(error); // clipboard blocked by browser
    }
  }

  async function copyPrompt(item) {
    const isFree = FREE_PROMPT_FILES.has(item.file);

    // Already bought on its own: the server serves it like any unlocked prompt.
    if (!isFree && !hasPremiumAccess && ownedPrompts.has(item.file)) {
      await fetchAndCopyPrompt(item);
      return;
    }

    // Paid for a pack but has not picked yet: take them to the selection screen
    // with this prompt already ticked, rather than spending a credit on a single
    // click. A credit is spent for good and there is no way back from a misclick.
    if (!isFree && !hasPremiumAccess && promptCredits > 0) {
      window.location.assign(`/choose?pick=${encodeURIComponent(slugify(item.title))}`);
      return;
    }

    if (!isFree && !hasPremiumAccess) {
      track("paywall_shown", { prompt: item.title, category: item.category, ...refProps() });
      // The offer opens over the prompt (Unlock). The pricing page instead when
      // lifetime cannot be paid from here, or when an email gave this device a
      // better price, which that page shows.
      if (!UNLOCK_HERE || emailPromoKey()) window.location.assign(`/pricing?from=${encodeURIComponent(slugify(item.title))}`);
      else openUnlock(item);
      return;
    }

    // A free prompt is copied straight away: no account, no email.
    if (isFree && !hasPremiumAccess) track("free_prompt_copied", { prompt: item.title, ...refProps() });

    if (item.link) {
      window.open(item.link, "_blank", "noopener,noreferrer");
      return;
    }

    await fetchAndCopyPrompt(item);
  }

  async function submitLeadEmail(e) {
    e.preventDefault();
    const email = leadEmailInput.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;

    setLeadSubmitting(true);
    try {
      await fetch(`${API_BASE_URL}/api/collect-lead`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, prompt: pendingFreeItem?.title || null, ref: getRef() }),
      });
    } catch (_) {}

    window.localStorage.setItem("movento_lead_email", email);
    setLeadEmail(email);
    setShowLeadModal(false);
    setLeadSubmitting(false);

    if (pendingFreeItem) {
      await fetchAndCopyPrompt(pendingFreeItem, email);
      setPendingFreeItem(null);
    }
  }

  // Opens the on-site checkout overlay. The overlay fetches the plan id and
  // mounts Whop's form inline, so the buyer pays without leaving movento.dev —
  // and, on a phone, without being handed over to the Whop app.
  function startCheckout(plan) {
    track("checkout_started", { plan: plan.id, ...refProps() });
    setCheckoutPlan(plan);
  }

  // Called once the buyer confirms their access email after paying inline.
  function handleUnlocked(email, info = {}) {
    window.localStorage.setItem("movento_access_email", email);
    setAccessEmail(email);
    setCheckoutPlan(null);
    // A pack buyer must not be marked as having the catalogue, and has nothing
    // unlocked yet — take them to the screen where they pick their prompts.
    if (info.pack) {
      track("pack_purchased");
      window.location.assign("/choose");
      return;
    }
    setHasPremiumAccess(true);
    track("access_unlocked");
  }


  // Holds packs and not the catalogue, or pays for it by subscription: lifetime
  // is offered to them, at what it costs them.
  const packEmail = !hasPremiumAccess && !trialActive && (ownedPrompts.size > 0 || promptCredits > 0) ? cleanEmail(accessEmail) : "";
  const lifetimeAsk = useLifetimeQuote(packEmail || (hasPremiumAccess && !trialActive && !inTeam && subscriber ? cleanEmail(accessEmail) : ""));
  // Unless an email gave them a better price on this device.
  const betterByEmail = Boolean(lifetimeAsk.quote && emailPromoKey() && priceIn(EMAIL_PROMO.price, CURRENCY) < lifetimeAsk.quote.price);
  const packUpgrade = lifetimeAsk.quote?.credit > 0 && !betterByEmail ? lifetimeAsk.quote : null;
  // Not while they have prompts to pick on the page made for it, nor back from
  // a payment.
  const lifetimeOffer = useMemo(() => {
    if (lifetimeAsk.pending) return { pending: true, mine: [] };
    const quote = lifetimeAsk.quote;
    if (!quote || backFromPaying || (isChoosePage && promptCredits > 0) || betterByEmail) return null;
    return {
      quote,
      count: packEmail ? ownedPrompts.size + promptCredits : 0,
      mine: availablePrompts.filter((p) => ownedPrompts.has(p.file)).map(posterFor).filter(Boolean).slice(0, 10),
      perDay: !packEmail && fairUse ? MONTHLY_DAILY_COPIES : 0,
      later: LIFETIME_RISES ? priceIn(PRICE_LIFETIME_STANDARD, CURRENCY) - quote.credit : 0,
    };
  }, [lifetimeAsk.pending, lifetimeAsk.quote, packEmail, ownedPrompts, promptCredits, fairUse, backFromPaying, isChoosePage, betterByEmail]);
  // The bar's MCP button, on every page and from the first image of the next.
  const isMember = hasPremiumAccess && !trialActive && (!inTeam || myAddons.includes("mcp")); // a guest of a team cannot buy it
  useEffect(() => { if (accessKnown) rememberMember(isMember ? (myAddons.includes("mcp") ? "mcp" : "yes") : ""); }, [accessKnown, isMember, myAddons]);

  if (isAdminPage) return <AdminLeadsPage />;
  if (LEGAL_PATHS.has(legalPath)) return <LegalRoute page={legalPath.slice(1)} />;
  // On every page a member comes to. Not when back from paying for an option
  // (?paid=), nor on /success, which waits for the access to open.
  const memberOffers = <MemberOffers email={accessEmail} held={myAddons} fairUse={fairUse} active={hasPremiumAccess && !trialActive && !inTeam && !backFromPaying && !(readyPrompt && isCustomPage)} lifetime={lifetimeOffer} ready={isCustomPage || backFromPaying ? null : readyPrompt} />;
  const withOffers = (page) => <>{page}{memberOffers}</>;
  if (isPricingPage) return withOffers(<PricingPage packUpgrade={packUpgrade} covered={lifetimeAsk.covered} asking={lifetimeAsk.pending} solo={SOLO_ON_SALE && !hasPremiumAccess && !ownedPrompts.has(SOLO.file)} />);
  if (isCustomOrderPage) return withOffers(<CustomOrderPage />);
  if (isTikTokPage) return withOffers(<TikTokPage />);
  if (isChoosePage) return withOffers(<ChoosePromptsPage hasAccess={hasPremiumAccess && !trialActive} packUpgrade={packUpgrade} />);
  if (isSubscriptionPage) return <SubscriptionPage />;
  if (isPaddleTestPage) return <PaddleTestPage />;
  if (isSuccessPage) return <SuccessPage />;
  if (legalPath === "/paiement") {
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-[#f1f1ee]" />}>
        <PaymentPage t={t} lang={lang} currency={CURRENCY} tag={amountTag} count={availablePrompts.length} daily={MONTHLY_DAILY_COPIES} refundDays={LEGAL.refundDays} edits={AI_EDITS_INCLUDED}
          optionPrices={Object.fromEntries(ADDONS.map((a) => [a.id, a.price]))} apiBase={API_BASE_URL} apiError={apiError} track={track} visitor={visitorId} affiliate={getRef}
          knownEmail={cleanEmail(accessEmail || getStoredLeadEmail())} remember={rememberStartedPayment} support={supportUrl()} />
      </React.Suspense>
    );
  }
  if (legalPath === "/vote") return withOffers(<VotePage known={knownMember} />);
  if (isBackgroundsPage) return withOffers(<BackgroundsPage hasAccess={hasPremiumAccess} />);
  if (isKitPage) return withOffers(<KitPage />);
  if (isTeamPage) return withOffers(<TeamPage />);
  if (isLeadsPage) return withOffers(<LeadsPage />);
  if (isAiPage) return withOffers(<AiPage />);
  if (isCustomPage) return withOffers(<CustomPage />);
  if (isAccountPage) return withOffers(<AccountPage packEmail={packEmail} packUpgrade={packUpgrade} upgradeEmail={cleanEmail(accessEmail)} />);
  if (isUpgradePage) return <UpgradePage />;
  if (isStartPage) return <StartQuiz />;
  if (promptGone && legalPath.startsWith("/prompt/")) return <NotFoundPage prompt />;
  if (!isKnownPath(legalPath)) return <NotFoundPage />;

  return (
    <main className="min-h-screen bg-black text-[#FAFAFA] [overflow:clip]">
      <WinbackOffer back />
      {showLeadModal && (
        <Sheet onClose={() => setShowLeadModal(false)} label={t("Free prompt", "Prompt gratuit")} z="z-50">
          {/* Opened by a copy click on a free prompt, never on its own. The
              prompt is named: the visitor clicked something specific and the
              form should say what it is handing over. */}
          <div className="px-5 pt-4 sm:px-7 sm:pb-4 sm:pt-7">
            <h2 className={OFFER_TITLE}>{pendingFreeItem?.title}</h2>
            <p className={OFFER_TEXT}>{t("Enter your email and the whole prompt is yours, free.", "Entre ton email et le prompt entier est à toi, gratuitement.")}</p>
            <form onSubmit={submitLeadEmail} className="mt-6 grid gap-3">
              <input autoFocus value={leadEmailInput} onChange={(e) => setLeadEmailInput(e.target.value)} type="email" inputMode="email" autoComplete="email" required placeholder="email@example.com" aria-label="Email" className={OFFER_FIELD} />
              <button type="submit" disabled={leadSubmitting} className={OFFER_CTA}>{leadSubmitting ? t("Just a moment…", "Un instant…") : t("Copy the prompt", "Copier le prompt")}</button>
            </form>
            <p className="mt-3 text-center text-[13px] leading-5 text-white/55">{t("We keep your email to send you new prompts. Never shared.", "On garde ton email pour t'envoyer les nouveaux prompts. Jamais partagé.")}</p>
            <button type="button" onClick={() => { setShowLeadModal(false); setShowUnlockModal(true); }} className={OFFER_NO}>{t("Already a customer? Open your access", "Déjà client ? Ouvre ton accès")}</button>
          </div>
        </Sheet>
      )}
      {showUnlockModal && (
        <Sheet onClose={() => setShowUnlockModal(false)} label={t("Open your access", "Ouvre ton accès")} z="z-50">
          <div className="px-5 pt-4 sm:px-7 sm:pb-4 sm:pt-7">
            <h2 className={OFFER_TITLE}>{t("Open your access.", "Ouvre ton accès.")}</h2>
            <p className={OFFER_TEXT}>{t("Enter the email used at checkout.", "Entre l'email utilisé lors de l'achat.")}</p>
            <form onSubmit={async (e) => { e.preventDefault(); const ok = await verifyAccess(); if (ok) setShowUnlockModal(false); }} className="mt-6 grid gap-3">
              <input autoFocus value={accessEmail} onChange={(e) => setAccessEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} required placeholder="email@example.com" aria-label="Email" className={OFFER_FIELD} />
              <button type="submit" disabled={accessStatus.loading} className={OFFER_CTA}>{accessStatus.loading ? t("Checking…", "Vérification…") : t("Open", "Ouvrir")}</button>
            </form>
            {accessStatus.error && <p role="alert" className="mt-3 text-center text-[13px] leading-5 text-rose-300">{accessStatus.error}</p>}
            <a href="/pricing" className={`${OFFER_NO} grid w-fit place-items-center`}>{t("Not a customer yet? See the offer", "Pas encore client ? Voir l'offre")}</a>
          </div>
        </Sheet>
      )}
      <AnimatePresence>
        {checkoutPlan && (
          <CheckoutOverlay
            plan={checkoutPlan}
            prefillEmail={leadEmail || accessEmail}
            onClose={() => setCheckoutPlan(null)}
            onUnlocked={handleUnlocked}
          />
        )}
      </AnimatePresence>
      {/* One line, no buttons, gone in a second and a half. Above the checkout
          modal (z-70) so it is never the thing hidden behind something else,
          and clear of the fixed launch banner at the very bottom.
          pointer-events-none: it must never swallow a click meant for the
          popup it appears on top of. */}
      <AnimatePresence>
        {copiedCard && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex justify-center px-4"
            role="status"
            aria-live="polite"
          >
            {/* Cream on dark, not another dark pill: it lands on top of the
                preview popup, whose card is #121214 — a #141418 toast over that
                is a two-value difference and reads as nothing at all. */}
            <span className="flex items-center gap-2 rounded-full bg-[#FAFAFA] px-4 py-2.5 text-sm font-semibold text-[#0A0A0B] shadow-[0_18px_44px_-16px_rgba(0,0,0,0.95)]">
              <Icon name="check" className="h-4 w-4" /> {t("Prompt copied", "Prompt copié")}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      <SiteNav query={query} setQuery={setQuery} />
      {memberOffers}
      <DiscoveryPrompt active={askDiscovery && !trialActive} />

      {/* The pitch is for who does not know the site: a member, and whoever
          asked for the list or searched for something, land on the prompts. */}
      {knownMember || isPromptsPage ? <h1 className="sr-only">{t("The Movento prompts", "Les prompts Movento")}</h1> : <LandingHero />}

      {/* Full width, no max: the gallery is the page, and a capped row left a
          band of empty background down each side on anything above 1560. */}
      <section id="prompts" className="relative z-10 mx-auto scroll-mt-24 px-4 pb-16 pt-10 sm:px-6 lg:pt-12">
        {/* Mid-trial: what is open, and what the conversion brings. No link to
            /pricing — they are already on the plan. */}
        {TRIAL_DAYS > 0 && trialActive && !hasPremiumAccess && (
          <div className="mb-4 flex items-center gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/[0.07] px-5 py-4">
            <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-emerald-400/15 text-emerald-300"><Icon name="gift" className="h-4 w-4" /></span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-[#FAFAFA]">{t(`Trial running — ${ownedPrompts.size} prompt${ownedPrompts.size > 1 ? "s" : ""} unlocked`, `Essai en cours — ${ownedPrompts.size} prompt${ownedPrompts.size > 1 ? "s" : ""} débloqué${ownedPrompts.size > 1 ? "s" : ""}`)}</span>
              <span className="block text-xs leading-5 text-white/55">{t(`The rest of the catalogue opens when it turns into the monthly plan, at ${eur(termOf("m1").price)} a month.`, `Le reste du catalogue s'ouvre quand l'essai bascule sur le mensuel, à ${eur(termOf("m1").price)} par mois.`)}</span>
            </span>
          </div>
        )}
        {/* Not a customer yet. The offer is the four prompts, not the 200 —
            saying "all 200 free" would be a promise the trial does not keep. */}
        {TRIAL_DAYS > 0 && !trialActive && !hasPremiumAccess && (
          <a href="/pricing" className="group mb-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/[0.07] px-5 py-4 text-left transition hover:border-emerald-400/50">
            <span className="flex items-center gap-3">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-emerald-400/15 text-emerald-300"><Icon name="gift" className="h-4 w-4" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-[#FAFAFA]">{t(`${SHOWCASE_FILES.length} prompts free for ${TRIAL_DAYS} days`, `${SHOWCASE_FILES.length} prompts gratuits pendant ${TRIAL_DAYS} jours`)}</span>
                {/* Never the free days on their own. The sentence that gets a
                    card entered has to carry what happens on day 4, or it is
                    a surprise charge dressed up as a gift. */}
                <span className="block text-xs leading-5 text-white/55">{t(`€0 today. Then the whole catalogue at ${eur(termOf("m1").price)} a month — cancel before day ${TRIAL_DAYS} and pay nothing.`, `0€ aujourd'hui. Puis tout le catalogue à ${eur(termOf("m1").price)} par mois — résilie avant le ${TRIAL_DAYS}e jour, tu ne paies rien.`)}</span>
              </span>
            </span>
            <span className="flex flex-none items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 py-2 text-xs font-bold text-[#04150d]">{t("Start", "Commencer")} <Icon name="arrow" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
          </a>
        )}
        {(accessStatus.message || accessStatus.error) && !isSuccessPage && <div className={`mb-8 flex items-start gap-3 rounded-2xl border p-4 text-sm leading-6 ${accessStatus.error ? "border-red-400/25 bg-red-400/[0.08] text-red-300" : "border-emerald-400/25 bg-emerald-400/[0.07] text-emerald-300"}`}><Icon name={accessStatus.error ? "alert" : "check"} className="mt-1 h-4 w-4 flex-none" /><p>{accessStatus.error || accessStatus.message}</p></div>}
        {unlockNotice && <div className="mb-8 flex items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.05] p-4 text-sm leading-6 text-white/80"><Icon name="sparkles" className="mt-1 h-4 w-4 flex-none" /><p>{unlockNotice}</p></div>}
        {copyError && <div className="mb-8 flex items-start gap-3 rounded-2xl border border-red-400/25 bg-red-400/[0.08] p-4 text-sm leading-6 text-red-300"><Icon name="alert" className="mt-1 h-4 w-4 flex-none" /><p>{copyError}</p></div>}
        {/* Someone who paid for a prompt but has not picked one yet would
            otherwise land on a wall of locked cards with no idea the purchase
            is waiting for them. */}
        {promptCredits > 0 && !hasPremiumAccess && (
          <div className="mb-8 flex items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.07] p-4 text-sm leading-6 text-emerald-300">
            <Icon name="gift" className="mt-1 h-4 w-4 flex-none" />
            <p>
              {promptCredits > 1
                ? t(`You have ${promptCredits} prompts left to pick.`, `Il te reste ${promptCredits} prompts à choisir.`)
                : t("You have one prompt left to pick.", "Il te reste un prompt à choisir.")}{" "}
              <a href="/choose" className="font-semibold text-emerald-200 underline underline-offset-4 transition hover:text-white">{t("Choose them now", "Les choisir maintenant")}</a>
              <span className="text-emerald-200/70">{t(" — or pick any prompt below.", " — ou clique sur un prompt ci-dessous.")}</span>
            </p>
          </div>
        )}
        {/* Two groups on one line: how the cards are ordered, then which
            category, in its own capsule that scrolls sideways (with an arrow
            on a mouse). Stacked on a phone. */}
        {/* The gallery's own title, like a section of a magazine: an eyebrow,
            a light title in two tones, the count on the right. */}
        {!query && <VoteLine from="gallery" className="mx-1 mb-8 sm:mb-4" />}
        <div data-gallery-head className="mb-4 mt-1 flex flex-col gap-4 px-1 sm:mb-9 sm:mt-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[clamp(2rem,4.6vw,3.7rem)] font-[380] leading-[1] tracking-[-0.05em] text-[#FAFAFA]">
              {t("Every design,", "Tous les designs,")} <span className="text-white/50">{t("ready to paste.", "prêts à coller.")}</span>
            </h2>
          </div>
          <p className="hidden flex-none text-[13px] text-white/55 sm:block">{filtered.length === availablePrompts.length ? t(`${availablePrompts.length} prompts`, `${availablePrompts.length} prompts`) : `${filtered.length} / ${availablePrompts.length} prompts`}</p>
        </div>
        {/* On a phone: how many, in which order, at which size; then the
            categories, which stay in reach at the top while scrolling. */}
        <div className="flex items-center justify-between px-1 sm:hidden">
          <button type="button" onClick={() => { const key = galleryOrder === "recent" ? "featured" : "recent"; setGalleryOrder(key); track("gallery_order", { order: key }); }} className="flex h-11 items-center gap-2 text-[15px] tracking-[-0.01em] text-white/55">
            {filtered.length} prompts, <span className="font-medium text-white underline decoration-white/30 underline-offset-4">{galleryOrder === "recent" ? t("newest first", "les plus récents") : t("featured first", "à la une")}</span>
          </button>
          <span className="-mr-2 flex">
            {[[false, t("Small previews", "Petits aperçus"), <path key="p" d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />], [true, t("Large previews", "Grands aperçus"), <path key="p" d="M4 4h16v7H4zM4 13h16v7H4z" />]].map(([on, label, shape]) => (
              <button key={label} type="button" onClick={() => pickLarge(on)} aria-pressed={large === on} aria-label={label} className={`grid h-11 w-10 place-items-center transition-colors ${large === on ? "text-white" : "text-white/55"}`}><svg viewBox="0 0 24 24" fill="currentColor" className="h-[19px] w-[19px]">{shape}</svg></button>
            ))}
          </span>
        </div>
        <div data-gallery-bar className="sticky top-[70px] z-20 -mx-4 mb-4 bg-black sm:hidden">
          <div role="tablist" aria-label={t("Categories", "Catégories")} className="flex gap-6 overflow-x-auto border-b border-white/[0.09] px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[["all", t("All", "Tout")], ...GALLERY_CATEGORIES.map((c) => [c, c])].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={galleryFilter === key}
                onClick={(e) => {
                  setGalleryFilter(key); track("gallery_filter", { filter: key });
                  e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
                  // Deep in the list, the new one starts at its first card.
                  const bar = e.currentTarget.closest("[data-gallery-bar]"), top = document.querySelector("[data-gallery-head]");
                  if (bar && top && bar.getBoundingClientRect().top < 90 && top.getBoundingClientRect().bottom < 0) window.scrollTo({ top: window.scrollY + top.getBoundingClientRect().top - 84 });
                }}
                className={`relative h-12 flex-none whitespace-nowrap text-[16px] tracking-[-0.02em] transition-colors ${galleryFilter === key ? "font-medium text-white" : "text-white/50"}`}>
                {label}{galleryFilter === key && <motion.span layoutId="gallery-tab" aria-hidden="true" transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-x-0 -bottom-px h-[2px] bg-white" />}
              </button>
            ))}
          </div>
        </div>
        <div className="mb-6 hidden flex-col gap-3 sm:flex sm:flex-row sm:items-center">
          <div className="flex flex-none items-center gap-1 self-start rounded-full bg-white/[0.02] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            {[["recent", t("Recent", "Récents")], ["featured", t("Featured", "À la une")]].map(([key, label]) => (
              <button
                key={key}
                onClick={() => { setGalleryOrder(key); track("gallery_order", { order: key }); }}
                className={`rounded-full px-4 py-[7px] text-[13px] font-medium tracking-[-0.01em] transition duration-200 sm:px-5 ${galleryOrder === key ? "bg-[#FAFAFA] text-[#0A0A0B]" : "text-white/55 hover:text-white"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative min-w-0 flex-1 rounded-full bg-white/[0.02] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            <div ref={chipsRef} className="flex gap-1 overflow-x-auto pr-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[["all", t("All", "Tout")], ...GALLERY_CATEGORIES.map((c) => [c, c])].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => { setGalleryFilter(key); track("gallery_filter", { filter: key }); }}
                  className={`flex-none whitespace-nowrap rounded-full px-4 py-[7px] text-[13px] font-medium tracking-[-0.01em] transition duration-200 ${galleryFilter === key ? "bg-[#FAFAFA] text-[#0A0A0B]" : "text-white/55 hover:bg-white/[0.05] hover:text-white"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => chipsRef.current?.scrollBy({ left: 240, behavior: "smooth" })}
              aria-label={t("More categories", "Plus de catégories")}
              className="absolute right-1.5 top-1/2 hidden h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-[#1a1a1c] text-white/80 shadow-[-14px_0_18px_#080808,inset_0_0_0_1px_rgba(255,255,255,0.1)] transition hover:text-white sm:grid"
            >
              <Icon name="arrow" className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {filtered.length === 0 && (
          <div className="px-1 py-14 sm:py-20">
            <p className="text-[clamp(1.5rem,3.4vw,2.1rem)] font-[380] leading-[1.1] tracking-[-0.04em] text-[#FAFAFA]">{query.trim() ? t(`No prompt for “${query.trim()}”.`, `Aucun prompt pour « ${query.trim()} ».`) : t("Nothing here yet.", "Rien ici pour l'instant.")}</p>
            <p className="mt-2 max-w-md text-[16px] leading-6 text-white/65">{t("Try one word: coffee, 3D, fashion, portfolio…", "Essaie un seul mot : café, 3D, mode, portfolio…")}</p>
            <button type="button" onClick={() => { setQuery(""); setGalleryFilter("all"); }} className="mt-6 h-12 rounded-[13px] bg-white px-6 text-[15px] font-semibold text-black transition hover:bg-white/90">{t("See all the prompts", "Voir tous les prompts")}</button>
          </div>
        )}
        {/* Masonry, not a grid: each tile is as tall as its own preview, so the
            columns fall out of step with each other instead of lining up in
            rows of identical boxes.

            Real columns rather than CSS `columns`, which fills the first column
            top to bottom before starting the second — the first cards would
            land down the left edge instead of across the top row. Dealing them
            round-robin puts card 1, 2, 3, 4 on the first row, so the order
            above is the order you read. */}
        {(() => {
          // One card, as the masonry deals it.
          const renderCard = (item) => {
              const isFree = FREE_PROMPT_FILES.has(item.file);
              const ownedAlone = ownedPrompts.has(item.file);
              const unlocked = hasPremiumAccess || isFree || ownedAlone;
              return (
                <motion.div key={item.title} data-gallery-card={item.file} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 15 }} className="relative">
                  <PreviewCard item={item} held={hasPremiumAccess || ownedAlone} onClick={() => copyPrompt(item)} onPreview={openPreview} badge={
                    // Icon only, no word: the state is in the glyph (lock,
                    // copy, gift, check) and the label lives in the tooltip.
                    (() => {
                      const state = copiedCard === item.title ? ["check", t("Copied", "Copié"), "bg-emerald-400/15 text-emerald-300"]
                        : copiedCard === "Error" ? ["alert", t("Error", "Erreur"), "bg-red-400/15 text-red-300"]
                        : !unlocked && promptCredits > 0 ? ["gift", t("Choose it", "Le choisir"), "text-emerald-300 group-hover:bg-emerald-400/15"]
                        : !unlocked ? ["lock", "Premium", "text-white/55 group-hover:bg-white/[0.08] group-hover:text-white/80"]
                        : isFree && !hasPremiumAccess ? ["gift", t("Free", "Gratuit"), "text-emerald-300 group-hover:bg-emerald-400/15"]
                        : item.link ? ["arrow", t("Open", "Ouvrir"), "text-white/60 group-hover:bg-white/[0.08] group-hover:text-white"]
                        : ["copy", t("Copy", "Copier"), "text-white/60 group-hover:bg-white/[0.08] group-hover:text-white"];
                      return (
                        <span title={state[1]} aria-label={state[1]} className={`h-8 w-8 flex-none place-items-center rounded-full transition ${state[0] === "lock" ? "hidden sm:grid" : "grid"} ${state[2]}`}>
                          <Icon name={state[0]} className="h-4 w-4" />
                        </span>
                      );
                    })()
                  } />
                </motion.div>
              );
          };
          const column = (items, key) => (
            <div key={key} className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-5">
              <AnimatePresence>{items.map(renderCard)}</AnimatePresence>
            </div>
          );
          // The open prompt is a window over the gallery (PromptFeature): the
          // cards stay where they are, the one clicked included, so the grid
          // never reflows when one is opened or closed.
          const rest = moreCards ? filtered.slice(0, shownCards) : filtered;
          const cols = phone && large ? 1 : galleryColumns;
          const span = 0;
          const dealt = Array.from({ length: cols }, (_, col) => rest.filter((_, i) => i % cols === col));
          const panel = previewItem && (
            <PromptFeature
              key={phone ? "phone" : previewItem.file}
              phone={phone}
              index={filtered.indexOf(previewItem)}
              count={filtered.indexOf(previewItem) < 0 ? 0 : filtered.length}
              itemAt={(i) => filtered[i]}
              onStep={stepPreview}
              item={previewItem}
              onClose={closePreview}
              onCopy={() => copyPrompt(previewItem)}
              copied={copiedCard === previewItem.title}
              access={{ hasPremiumAccess, owned: ownedPrompts.has(previewItem.file), credits: promptCredits }}
              aiEmail={hasPremiumAccess && myAddons.includes("ai") ? accessEmail : ""}
              aiOffer={hasPremiumAccess && ADDONS_ON_SALE && !myAddons.includes("ai") ? accountUrl(accessEmail, "ai") : ""}
              live={SHOW_DEMO_LINKS && Boolean(previewItem.demo) && canSeeLivePreviews(accessEmail)}
            />
          );
          if (!previewItem || span === 0 || span === cols) {
            return (
              <>
                {panel}
                <div className="flex items-start gap-3 lg:gap-3.5">{dealt.map((items, col) => column(items, col))}</div>
              </>
            );
          }
          return (
            <div className="flex items-start gap-3 lg:gap-3.5">
              <div className="flex min-w-0 flex-col gap-4 lg:gap-5" style={{ flex: `${span} 1 0%` }}>
                {panel}
                <div className="flex items-start gap-3 lg:gap-3.5">{dealt.slice(0, span).map((items, col) => column(items, col))}</div>
              </div>
              <div className="flex min-w-0 items-start gap-3 lg:gap-3.5" style={{ flex: `${cols - span} 1 0%` }}>
                {dealt.slice(span).map((items, col) => column(items, span + col))}
              </div>
            </div>
          );
        })()}
        <div ref={moreRef} aria-hidden="true" className="h-px" />
      </section>

      {!hasPremiumAccess && <StickyOffer hidden={Boolean(previewItem)} />}
      {unlockItem && !hasPremiumAccess && !ownedPrompts.has(unlockItem.file) && !(promptCredits > 0) && <Unlock item={unlockItem} upgrade={packUpgrade} covered={lifetimeAsk.covered} asking={lifetimeAsk.pending} email={packEmail} onClose={closeUnlock} />}
      {/* Whoever paid for packs has a better price of their own (packUpgrade). */}
      {!hasPremiumAccess && !packEmail && <ExitOffer closed={unlockClosed} blocked={Boolean(unlockItem)} />}
      <SiteFooter className="pb-24" />
    </main>
  );
}

// The ebook ships with every term on sale and with the retired plans whose
// buyers were promised it — see EBOOK_KINDS. A plan we failed to identify still
// gets it: refusing a paid-for bonus because a lookup came back empty is the
// worse mistake.
function earnedEbook(info) {
  if (info?.type === "lifetime") return true;
  // Unidentified is not the same as excluded: a paying customer must never be
  // denied by a lookup that merely failed to name their plan.
  if (!info?.kind) return true;
  return EBOOK_KINDS.has(info.kind);
}

// Direct support follows SUPPORT_KINDS. Unlike the ebook it does NOT fail open:
// an unidentified plan must not be handed support we did not sell them.
function earnedSupport(info) {
  return info?.type === "lifetime" || SUPPORT_KINDS.has(info?.kind);
}

// How a buyer who was sold direct support reaches a human. Shown on /success
// and on "My subscription", so closing the success tab does not cost them the
// link.
function SupportCard({ className = "" }) {
  return (
    <div className={`rounded-[24px] bg-[#101012] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-7 ${className}`}>
      <div>
        <h2 className="text-[19px] font-semibold tracking-[-0.025em] text-[#FAFAFA]">{t("Your direct support", "Ton support direct")}</h2>
        <p className="mt-1.5 text-[14.5px] leading-[1.5] text-white/55">{t("Stuck on a prompt, a site, a question: write, a real person answers.", "Bloqué sur un prompt, un site, une question : écris, une vraie personne te répond.")}</p>
        {/* Written out as well as linked: a mailto opens nothing on a machine
            with no mail client, and the address still has to be copyable. */}
        <p className="mt-1.5 text-[14.5px] text-white/80">{SUPPORT_EMAIL}</p>
      </div>
      <a href={supportUrl()} onClick={() => track("support_opened", { ...refProps() })} className="mt-5 flex h-11 flex-none items-center justify-center rounded-full px-5 text-[15px] font-semibold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] transition hover:bg-white hover:text-black sm:mt-0">{t("Email me", "M'écrire")}</a>
    </div>
  );
}

// Shown on /success right after the purchase AND on "My subscription", because
// a buyer who closes the success tab had no other way to get the ebook back.
// What was bought with the access, as cards that open it: shown after the
// purchase and under "My subscription", so the pages stay reachable.
function AddonCards({ addons, email, className = "" }) {
  const owned = ADDONS.filter((a) => (addons || []).includes(a.id));
  if (!owned.length) return null;
  return (
    <div className={`rounded-[24px] bg-[#101012] px-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:px-7 ${className}`}>
      {owned.map((addon) => (
        <a key={addon.id} href={addon.href.includes("#") ? addon.href : `${addon.href}${email ? `?email=${encodeURIComponent(email)}` : ""}`} onClick={() => track("addon_opened", { addon: addon.id })} className="group flex items-center gap-5 border-b border-white/[0.09] py-5 last:border-0">
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-semibold tracking-[-0.02em] text-[#FAFAFA]">{addon.name}</span>
            <span className="mt-1 block max-w-[38rem] text-[14px] leading-[1.45] text-white/50">{addon.desc}</span>
          </span>
          <span className="flex flex-none items-center gap-3 text-[14.5px] font-semibold text-white"><span className="hidden sm:inline">{addon.open}</span> <span className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.08] transition group-hover:bg-white group-hover:text-black"><Icon name="arrow" className="h-4 w-4" /></span></span>
        </a>
      ))}
    </div>
  );
}

// The frame the two add-on pages share: the bar, a title, and the email the
// page works for. The email comes from the link (?email=) or from the access
// already unlocked on this device; with neither, the page asks for it.
function AddonPage({ title, tail, lede, wide = false, children }) {
  const [email, setEmail] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    // ?change=1 asks for the email again, whatever this device remembers.
    if (params.get("change")) return "";
    return cleanEmail(params.get("email") || getStoredAccessEmail() || "");
  });
  const [typed, setTyped] = useState("");
  // The site's own bar and foot, a field of dots fading out behind the title.
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-black text-[#FAFAFA]">
      <div aria-hidden="true" className="mv-dots pointer-events-none absolute inset-x-0 top-0 h-[440px]" />
      <SiteNav countdown={false} />
      <section className={`relative z-10 mx-auto min-h-[calc(100svh-84px)] w-full px-5 pb-20 pt-10 sm:px-8 sm:pt-16 ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
        <h1 className={PAGE_TITLE}>
          {title}{tail && <> <span className="text-white/50">{tail}</span></>}
        </h1>
        {lede && <p className="mt-4 max-w-xl text-[16px] leading-7 text-white/65">{lede}</p>}
        {email ? children(email) : (
          <form onSubmit={(e) => { e.preventDefault(); setEmail(cleanEmail(typed)); }} className="mt-9 max-w-xl">
            <label htmlFor="space-email" className="text-[15px] leading-6 text-white/65">{t("The email you bought with", "L'email utilisé lors de l'achat")}</label>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input id="space-email" value={typed} onChange={(e) => setTyped(e.target.value)} type="email" required inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="email@example.com" className="h-[52px] w-full min-w-0 flex-none rounded-[14px] border border-white/15 bg-[#0c0c0e] px-4 text-[16px] text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/45 sm:w-auto sm:flex-1" />
              <button type="submit" className="h-[52px] rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("Continue", "Continuer")}</button>
            </div>
          </form>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}
// One title for every page of the site: light, large, tight.
const PAGE_TITLE = "text-balance text-[clamp(2.3rem,6vw,3.9rem)] font-[380] leading-[1] tracking-[-0.055em] text-[#FAFAFA]";

// The account page, for this email, with one option already ticked.
const accountUrl = (email, addon) => `/account?${new URLSearchParams({ ...(email ? { email } : {}), ...(addon ? { add: addon } : {}) })}`;

// What an add-on page shows to an email that does not hold the add-on.
// `addon` and `email`, when given, turn the first button into the way to add
// that option from the account page.
function AddonMissing({ message, addon, email }) {
  // The three options sold today are added from the account page; the others
  // are not on sale any more, and their pages only serve who bought them.
  const sold = addon && (ADDONS_ON_SALE || UPSELL_IDS.includes(addon));
  return (
    <div className="mt-9 max-w-xl border-t border-white/12 pt-6">
      <p className="text-[16.5px] leading-7 text-white/75">{message}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        {sold
          ? <a href={accountUrl(email, addon)} className="inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("Add this option", "Ajouter cette option")}</a>
          : <a href="/account" className="inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("My account", "Mon compte")}</a>}
        <a href={supportUrl()} className={ACCOUNT_LINK}>{t("Write to us", "Nous écrire")}</a>
        <a href="?change=1" className={ACCOUNT_LINK}>{t("Use another email", "Utiliser un autre email")}</a>
      </div>
    </div>
  );
}

function useAddons(email, action) {
  const [state, setState] = useState({ loading: true, error: "", status: 0, data: null });
  const load = useCallback(async (extra) => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const r = await fetch(`${API_BASE_URL}/api/addons`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, action, ...(extra || {}) }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setState((s) => ({ ...s, loading: false, status: r.status, error: apiError(d, t("Not possible right now. Try again in a moment.", "Impossible pour le moment. Réessaie dans un instant.")) })); return null; }
      setState({ loading: false, error: "", status: 200, data: d });
      return d;
    } catch {
      setState((s) => ({ ...s, loading: false, status: 0, error: t("Not possible right now. Try again in a moment.", "Impossible pour le moment. Réessaie dans un instant.") }));
      return null;
    }
  }, [email, action]);
  return [state, load];
}

// ---------------------------------------------------------------------------
// The AI option (api/customize.js): a prompt rewritten for the buyer's own
// brand from a short brief. AI_EDITS_INCLUDED adaptations in all.
// ---------------------------------------------------------------------------
const AI_LANGS = [
  ["", t("Keep the original", "Garder l'original")],
  ["fr", "Français"], ["en", "English"], ["es", "Español"], ["de", "Deutsch"], ["it", "Italiano"], ["pt", "Português"], ["nl", "Nederlands"],
];
const aiCall = async (body) => {
  const r = await fetch(`${API_BASE_URL}/api/customize`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data: d };
};
const AI_GENERIC_ERROR = () => t("Not possible right now. Try again in a moment.", "Impossible pour le moment. Réessaie dans un instant.");

// Runs one adaptation. The answer arrives a line at a time (NDJSON): pieces of
// the prompt as they are written, then the whole text, or an error. A refusal
// before the stream opens is ordinary JSON.
async function runAiAdaptation({ email, file, brief, onDelta }) {
  const r = await fetch(`${API_BASE_URL}/api/customize`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, action: "run", file, ...brief }) });
  if (!r.ok || !r.body || !String(r.headers.get("content-type") || "").includes("ndjson")) {
    const d = await r.json().catch(() => ({}));
    throw new Error(apiError(d, AI_GENERIC_ERROR()));
  }
  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  let done = null;
  const take = (line) => {
    if (!line.trim()) return;
    let event;
    try { event = JSON.parse(line); } catch { return; }
    if (event.t === "delta") onDelta(event.v);
    else if (event.t === "done") done = event;
    else if (event.t === "error") throw new Error(apiError(event, AI_GENERIC_ERROR()));
  };
  for (;;) {
    const { value, done: ended } = await reader.read();
    pending += decoder.decode(value || new Uint8Array(), { stream: !ended });
    const lines = pending.split("\n");
    pending = lines.pop();
    lines.forEach(take);
    if (ended) break;
  }
  take(pending);
  // The connection closed without a last line: the adaptation may still have
  // finished on the server, where it is kept.
  if (!done) throw new Error(t("The connection dropped. If the adaptation finished, it is on your AI page.", "La connexion a été coupée. Si l'adaptation s'est terminée, elle est sur ta page IA."));
  return done;
}

// The panel opened from a prompt: the brief, then the prompt as it is written,
// then the result to copy. The last adaptation of this prompt is kept on the
// server and shown again when the panel reopens.
function AiCustomizer({ item, email, onClose }) {
  const [brief, setBrief] = useState({ brand: "", business: "", colours: "", language: "", request: "" });
  const [phase, setPhase] = useState("form"); // form | running | done
  const [text, setText] = useState("");
  const [left, setLeft] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const outRef = useRef(null);
  const set = (key) => (e) => setBrief((b) => ({ ...b, [key]: e.target.value }));
  const empty = !Object.values(brief).some((v) => String(v).trim());

  useEffect(() => {
    let alive = true;
    aiCall({ email, action: "status" }).then(({ ok, data }) => { if (alive && ok && data.addon) setLeft(data.left); }).catch(() => {});
    aiCall({ email, action: "result", file: item.file }).then(({ ok, data }) => {
      if (!alive || !ok || !data.text) return;
      setText(data.text);
      setSavedAt(data.at || null);
      if (data.brief) setBrief((b) => ({ ...b, ...data.brief }));
      setPhase("done");
    }).catch(() => {});
    return () => { alive = false; };
  }, [email, item.file]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  // Follow the text while it is written.
  useEffect(() => {
    if (phase === "running" && outRef.current) outRef.current.scrollTop = outRef.current.scrollHeight;
  }, [text, phase]);

  const run = async (e) => {
    e?.preventDefault();
    if (empty || phase === "running") return;
    setError("");
    setText("");
    setSavedAt(null);
    setPhase("running");
    track("ai_adaptation_started", { prompt: item.title, language: brief.language || "original" });
    try {
      const done = await runAiAdaptation({ email, file: item.file, brief, onDelta: (piece) => setText((prev) => prev + piece) });
      setText(done.text);
      setLeft(done.left);
      setPhase("done");
      // Back to the first line: that is where reading it over starts.
      requestAnimationFrame(() => { if (outRef.current) outRef.current.scrollTop = 0; });
      track("ai_adaptation_done", { prompt: item.title });
    } catch (err) {
      setError(err.message || AI_GENERIC_ERROR());
      setPhase("form");
      track("ai_adaptation_failed", { prompt: item.title });
    }
  };
  const copy = async () => {
    if (await copyTextToClipboard(text)) { setCopied(true); setTimeout(() => setCopied(false), 1600); track("ai_adaptation_copied", { prompt: item.title }); }
  };

  const field = "w-full rounded-xl border border-white/10 bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/30";
  const label = "mb-1.5 block text-xs font-semibold text-white/60";
  return (
    <div data-ai-panel className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={t("Adapt this prompt with AI", "Adapter ce prompt avec l'IA")} className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[24px] border border-white/10 bg-[#121214] sm:rounded-[24px]">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[13px] text-white/55">{t("Custom prompt (AI)", "Prompt sur mesure (IA)")}</p>
            <h2 className="mt-1 truncate text-lg font-bold tracking-tight text-[#FAFAFA]">{item.title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t("Close", "Fermer")} className="grid h-9 w-9 flex-none place-items-center rounded-full border border-white/12 text-white/70 transition hover:border-white/30 hover:text-white"><Icon name="close" className="h-4 w-4" /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {phase === "form" && (
            <form onSubmit={run} className="space-y-4">
              <p className="text-sm leading-6 text-white/60">{t("Say what changes. Leave empty whatever stays as it is.", "Dis ce qui change. Laisse vide ce qui reste pareil.")}</p>
              {/* What the option can and cannot touch, said before the brief
                  is written: the server's instructions hold the same line. */}
              <ul className="grid gap-2 rounded-xl bg-white/[0.03] p-3 text-[13px] leading-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] sm:grid-cols-2">
                <li className="flex items-start gap-2 text-white/75"><Icon name="check" className="mt-0.5 h-3.5 w-3.5 flex-none text-emerald-300" /><span><strong className="font-semibold text-white">{t("Changes:", "Ça change :")}</strong> {t("brand, business, copy, colors, language, section content.", "marque, activité, textes, couleurs, langue, contenu des sections.")}</span></li>
                <li className="flex items-start gap-2 text-white/75"><Icon name="lock" className="mt-0.5 h-3.5 w-3.5 flex-none text-white/55" /><span><strong className="font-semibold text-white">{t("Stays the same:", "Ça reste pareil :")}</strong> {t("the base design (layout, animations) and the assets (images, videos).", "le design de base (mise en page, animations) et les assets (images, vidéos).")}</span></li>
              </ul>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block"><span className={label}>{t("Brand name", "Nom de ta marque")}</span><input value={brief.brand} onChange={set("brand")} maxLength={80} placeholder={t("e.g. Maison Lune", "ex. Maison Lune")} className={field} /></label>
                <label className="block"><span className={label}>{t("Language of the site", "Langue du site")}</span>
                  <select value={brief.language} onChange={set("language")} className={field}>{AI_LANGS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
                </label>
              </div>
              <label className="block"><span className={label}>{t("Your business", "Ton activité")}</span><input value={brief.business} onChange={set("business")} maxLength={200} placeholder={t("e.g. hair salon in Lyon, for women, high-end", "ex. salon de coiffure à Lyon, pour femmes, haut de gamme")} className={field} /></label>
              <label className="block"><span className={label}>{t("Colors", "Couleurs")}</span><input value={brief.colours} onChange={set("colours")} maxLength={160} placeholder={t("e.g. midnight blue and gold, or #0b1f3a and #d4af37", "ex. bleu nuit et or, ou #0b1f3a et #d4af37")} className={field} /></label>
              <label className="block"><span className={label}>{t("Anything else", "Autre demande")}</span><textarea value={brief.request} onChange={set("request")} maxLength={800} rows={3} placeholder={t("e.g. put my three services in the pricing section, add my phone number in the footer", "ex. mets mes trois prestations dans la section tarifs, ajoute mon téléphone dans le pied de page")} className={`${field} resize-y`} /></label>
              {error && <p className="rounded-xl border border-red-400/25 bg-red-400/[0.07] px-3.5 py-2.5 text-sm text-red-200">{error}</p>}
            </form>
          )}
          {phase !== "form" && (
            <div>
              <p className="text-sm leading-6 text-white/60">
                {phase === "running"
                  ? t("The AI is rewriting your prompt. It takes one to two minutes; keep this window open.", "L'IA réécrit ton prompt. Compte une à deux minutes ; garde cette fenêtre ouverte.")
                  : savedAt
                    ? t("Your last adapted version of this prompt. Copy it and paste it into Lovable, Cursor or Claude.", "Ta dernière version sur mesure de ce prompt. Copie-la et colle-la dans Lovable, Cursor ou Claude.")
                    : t("Your prompt is ready. Copy it and paste it into Lovable, Cursor or Claude.", "Ton prompt est prêt. Copie-le et colle-le dans Lovable, Cursor ou Claude.")}
              </p>
              <pre ref={outRef} data-ai-output className="mt-4 max-h-[46dvh] overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-white/[0.08] bg-[#0A0A0B] p-4 font-mono text-[12px] leading-5 text-white/75">{text || (phase === "running" ? t("Reading the prompt…", "Lecture du prompt…") : "")}</pre>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-5 py-4 sm:px-6">
          <p className="text-xs text-white/55">{left === null ? "" : t(`${left} of ${AI_EDITS_INCLUDED} adaptations left`, `${left} adaptation${left > 1 ? "s" : ""} restante${left > 1 ? "s" : ""} sur ${AI_EDITS_INCLUDED}`)}</p>
          <div className="flex flex-wrap items-center gap-2">
            {phase === "form" && (
              <button type="button" onClick={run} disabled={empty || left === 0} className="inline-flex items-center gap-2 rounded-full bg-[#FAFAFA] px-5 py-2.5 text-sm font-bold text-[#0A0A0B] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40">
                <Icon name="zap" className="h-4 w-4" /> {left === 0 ? t("No adaptation left", "Plus d'adaptation disponible") : t("Adapt this prompt", "Adapter ce prompt")}
              </button>
            )}
            {phase === "running" && (
              <span className="inline-flex items-center gap-2 text-sm text-white/60"><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/15 border-t-white/70" /> {t("Writing…", "Écriture en cours…")}</span>
            )}
            {phase === "done" && (
              <>
                <button type="button" onClick={() => { setPhase("form"); setError(""); }} className="rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold text-white/75 transition hover:border-white/35 hover:text-white">{t("Change my request", "Modifier ma demande")}</button>
                <button type="button" onClick={copy} className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${copied ? "bg-emerald-400/15 text-emerald-300" : "bg-[#FAFAFA] text-[#0A0A0B] hover:bg-white"}`}>
                  <Icon name={copied ? "check" : "copy"} className="h-4 w-4" /> {copied ? t("Copied", "Copié") : t("Copy my version", "Copier ma version")}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// /ai — what is left of the adaptations, how to use them, and the versions
// already made, each one copied again without spending anything.
function AiContent({ email }) {
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState("");
  useEffect(() => {
    let alive = true;
    aiCall({ email, action: "status" })
      .then(({ ok, data }) => { if (alive) setState({ loading: false, error: ok ? "" : apiError(data, AI_GENERIC_ERROR()), data: ok ? data : null }); })
      .catch(() => { if (alive) setState({ loading: false, error: AI_GENERIC_ERROR(), data: null }); });
    return () => { alive = false; };
  }, [email]);
  if (state.loading) return <p className="mt-8 text-sm text-white/50">{t("Loading…", "Chargement…")}</p>;
  if (!state.data?.addon) {
    return <AddonMissing message={state.error || t(`The AI option is not on ${email}. You can add it from your account.`, `L'option « On adapte le prompt pour toi » n'est pas sur ${email}. Tu peux l'ajouter depuis ton compte.`)} addon="ai" email={email} />;
  }
  const { left, total, results } = state.data;
  const copy = async (file) => {
    setBusy(file);
    try {
      const { ok, data } = await aiCall({ email, action: "result", file });
      if (ok && data.text && (await copyTextToClipboard(data.text))) { setCopied(file); setTimeout(() => setCopied(""), 1600); track("ai_adaptation_copied", { source: "ai_page" }); }
    } finally { setBusy(""); }
  };
  const dateOf = (iso) => { try { return new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" }); } catch { return ""; } };
  return (
    <div className="mt-8 space-y-6">
      <div className="rounded-[28px] border border-white/10 bg-[#121214] p-6 md:p-7">
        <p className="text-4xl font-bold tracking-tight text-[#FAFAFA]">{left} <span className="text-lg font-semibold text-white/55">{t(`of ${total} adaptations left`, `adaptation${left > 1 ? "s" : ""} restante${left > 1 ? "s" : ""} sur ${total}`)}</span></p>
        <ol className="mt-5 space-y-2 text-sm leading-6 text-white/65">
          <li>1. {t("Open any prompt in the gallery.", "Ouvre n'importe quel prompt de la galerie.")}</li>
          <li>2. {t("Click “Adapt it with AI” under the copy button.", "Clique sur « Adapter avec l'IA », sous le bouton de copie.")}</li>
          <li>3. {t("Give your brand, your business, your colors, and copy your version.", "Donne ta marque, ton activité, tes couleurs, et copie ta version.")}</li>
        </ol>
        <a href="/#prompts" className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FAFAFA] px-5 py-2.5 text-sm font-bold text-[#0A0A0B] transition hover:bg-white">{t("Choose a prompt", "Choisir un prompt")} <Icon name="arrow" className="h-4 w-4" /></a>
        <p className="mt-4 text-xs leading-5 text-white/55">{t("An adaptation that fails is not counted. The text is written by an AI: read it once before you build with it.", "Une adaptation qui échoue n'est pas décomptée. Le texte est écrit par une IA : relis-le une fois avant de construire avec.")}</p>
      </div>
      {results.length > 0 && (
        <div>
          <h2 className="text-xl font-bold tracking-tight">{t("Your adapted versions", "Tes versions sur mesure")}</h2>
          <p className="mt-1 text-sm text-white/50">{t("The last one for each prompt is kept. Copying it again is free.", "La dernière de chaque prompt est gardée. La recopier ne coûte rien.")}</p>
          <ul className="mt-4 space-y-3">
            {results.map((r) => {
              const item = prompts.find((p) => p.file === r.file);
              return (
                <li key={r.file} className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-white/10 bg-[#121214] px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#FAFAFA]">{item?.title || r.file}</p>
                    <p className="mt-0.5 truncate text-xs text-white/55">{[r.brief?.brand, r.brief?.business, r.at ? dateOf(r.at) : ""].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex flex-none items-center gap-2">
                    {item && <a href={promptPath(item)} className="rounded-full border border-white/12 px-3.5 py-1.5 text-xs font-semibold text-white/65 transition hover:border-white/30 hover:text-[#FAFAFA]">{t("Open the prompt", "Ouvrir le prompt")}</a>}
                    <button type="button" onClick={() => copy(r.file)} disabled={busy === r.file} className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${copied === r.file ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-white/15 text-white/70 hover:border-white/35 hover:text-[#FAFAFA]"}`}>
                      <Icon name={copied === r.file ? "check" : "copy"} className="h-3.5 w-3.5" /> {copied === r.file ? t("Copied", "Copié") : t("Copy", "Copier")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function AiPage() {
  return (
    <AddonPage title={t("We adapt the prompt for you", "On adapte le prompt pour toi")} lede={t("Any prompt of the catalogue, rewritten for your brand by the AI. The base design stays the same, and so do the images and videos: everything else can change.", "N'importe quel prompt du catalogue, réécrit pour ta marque par l'IA. Le design de base reste le même, les images et vidéos aussi : tout le reste peut changer.")}>
      {(email) => <AiContent email={email} />}
    </AddonPage>
  );
}

// Prompts made to order (api/_custom.js): the buyer names a site, its prompt
// is written by hand and shows on this page when it is ready. Each purchase
// gives CUSTOM_PROMPTS_INCLUDED requests.
const customDate = (iso) => new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
// Lifetime's request of the month (api/_custom.js): the holder says what site
// they want. `monthly.included`: bought with a prompt a month, it is theirs once
// written. Everyone else sees the result first, and opens the prompt for
// `monthly.price` or leaves it: said here, before they ask.
const dayMonth = (iso) => new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long" }).format(new Date(iso));
function MonthlyPromptForm({ email, monthly, onAsked }) {
  const [asked, setAsked] = useState({ what: "", url: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setAsked((a) => ({ ...a, [key]: e.target.value }));
  const enough = asked.what.trim().length >= 8;
  const send = async (e) => {
    e.preventDefault();
    if (busy || !enough) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`${API_BASE_URL}/api/addons`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, action: "custom-request", monthly: true, what: asked.what.trim(), url: asked.url.trim(), notes: asked.notes, lang }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(apiError(d, t("Not possible right now. Try again in a moment.", "Impossible pour le moment. Réessaie dans un instant.")));
      setAsked({ what: "", url: "", notes: "" });
      track("monthly_prompt_requested");
      onAsked(d);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };
  const title = <h2 className="text-[clamp(1.7rem,3.4vw,2.2rem)] font-[380] leading-[1.05] tracking-[-0.045em] text-[#FAFAFA]">{monthly.included ? t("Your prompt of the month,", "Ton prompt du mois,") : t("Ask for your own prompt,", "Demande ton prompt sur mesure,")} <span className="text-white/50">{t("you choose the site.", "tu choisis le site.")}</span></h2>;
  if (!monthly.left) {
    return (
      <div data-monthly="used" className="border-t border-white/12 pt-7">
        {title}
        <p className="mt-3 text-[16px] leading-7 text-white/65">{t(`It has been asked for. You can ask for the next one from ${dayMonth(monthly.next)}${monthly.included ? "" : ", or as soon as this one is yours"}.`, `Il est demandé. Tu pourras demander le prochain à partir du ${dayMonth(monthly.next)}${monthly.included ? "" : ", ou dès que celui-ci est à toi"}.`)}</p>
      </div>
    );
  }
  const field = "mt-2.5 w-full rounded-[14px] border border-white/15 bg-[#0c0c0e] px-4 text-[16px] leading-6 text-[#FAFAFA] outline-none placeholder:text-white/40 focus:border-white/45";
  const label = "text-[15px] leading-6 text-white/80";
  const maybe = <span className="text-white/50">{t("(optional)", "(facultatif)")}</span>;
  return (
    <form data-monthly="open" onSubmit={send} className="border-t border-white/12 pt-7">
      {title}
      <div className="mt-6 space-y-5">
        <label className="block">
          <span className={label}>{t("What site do you want?", "Quel site tu veux ?")}</span>
          <textarea value={asked.what} onChange={set("what")} rows={2} maxLength={200} required placeholder={t("A business site for a hair salon, with a film that plays as you scroll", "Un site vitrine pour un salon de coiffure, avec une vidéo qui avance au scroll")} className={`${field} resize-y py-3`} />
        </label>
        <label className="block">
          <span className={label}>{t("A site that inspires you?", "Un site qui t'inspire ?")} {maybe}</span>
          <input value={asked.url} onChange={set("url")} type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={300} placeholder="https://exemple.com" className={`${field} h-[52px]`} />
        </label>
        <label className="block">
          <span className={label}>{t("Anything to add?", "Une précision ?")} {maybe}</span>
          <textarea value={asked.notes} onChange={set("notes")} rows={3} maxLength={2000} placeholder={t("The name, the colours, the pages, the mood…", "Le nom, les couleurs, les pages, l'ambiance…")} className={`${field} resize-y py-3`} />
        </label>
      </div>
      <button type="submit" disabled={busy || !enough} className="mt-6 inline-flex h-[52px] w-full items-center justify-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">{busy ? t("Sending…", "Envoi…") : t("Ask for my prompt", "Demander mon prompt")}</button>
      {error && <p role="alert" className="mt-3 text-[14.5px] leading-6 text-amber-200">{error}</p>}
      <p data-monthly-terms className="mt-4 text-[14.5px] leading-6 text-white/60">{!monthly.included ? t(`Asking is free. Within ${LIFETIME_PROMPT_DAYS} days, you see here what your site looks like. If you like it, you unlock its prompt for ${eur(monthly.price)}. If not, you pay nothing. One request a month.`, `La demande est gratuite. En ${LIFETIME_PROMPT_DAYS} jours maximum, tu vois ici ce que donne ton site. S'il te plaît, tu débloques son prompt pour ${eur(monthly.price)}. Sinon, tu ne paies rien. Une demande par mois.`) : t(`We write it by hand and deliver it on this page within ${LIFETIME_PROMPT_DAYS} days. One request a month; a month you skip is not carried over.`, `On l'écrit à la main et on te le livre sur cette page en ${LIFETIME_PROMPT_DAYS} jours maximum. Une demande par mois ; un mois sauté ne se cumule pas.`)}</p>
    </form>
  );
}

// A prompt written for them, to look at before it is paid for.
function ReadyRequest({ req, email, waiting, failed }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const price = eur(req.price);
  const pay = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    track("ready_unlock", { from: "page" });
    try {
      window.location.assign(await unlockUrl({ apiBase: API_BASE_URL, apiError, failed: t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant."), email, id: req.id, lang, currency: CURRENCY, visitor: visitorId() }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <section data-ready className="border-t border-white/12 pt-7">
      <h2 className="text-[clamp(1.7rem,3.4vw,2.2rem)] font-[380] leading-[1.05] tracking-[-0.045em] text-[#FAFAFA]">{t("Your prompt is ready.", "Ton prompt est prêt.")}</h2>
      <p className="mt-3 text-[16px] leading-7 text-white/65 [overflow-wrap:anywhere]">{req.what || req.url}</p>
      <PromptPreview src={req.preview} label={req.what || req.url} className="mt-6 max-h-[70svh] w-full rounded-[16px] object-contain" />
      {waiting ? <p role="status" className="mt-6 text-[16px] leading-7 text-white/65">{t("We are checking your payment…", "On vérifie ton paiement…")}</p> : (
        <>
          {failed && <p role="alert" className="mt-6 text-[15px] leading-6 text-amber-200">{t("Your payment did not go through. You can try again, with another card if needed.", "Ton paiement n'a pas abouti. Tu peux réessayer, avec une autre carte si besoin.")}</p>}
          <p className="mt-6 max-w-xl text-[16px] leading-7 text-white/65">{t(`You like it? Unlock its prompt for ${price}, paid once. You copy it, paste it into Lovable, Cursor or Claude, and the site is yours.`, `Ça te plaît ? Débloque son prompt pour ${price}, payé une fois. Tu le copies, tu le colles dans Lovable, Cursor ou Claude, et le site est à toi.`)}</p>
          <div className="mt-5 grid gap-2.5 sm:max-w-[27rem]">
            {previewIsPage(req.preview) && <a href={req.preview} target="_blank" rel="noopener noreferrer" onClick={() => track("ready_preview_opened")} className="inline-flex h-[52px] items-center justify-center rounded-[14px] px-7 text-[16px] font-semibold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28)] transition hover:bg-white/10">{t("See the result", "Voir le résultat")}</a>}
            <ApplePay lang={lang} off={!email} basket={`${req.id} ${CURRENCY}`} session={() => walletSession({ action: "custom-unlock", wallet: true, email, id: req.id }, 0, "addons")} onPaying={() => track("apple_pay", { plan: "custom_unlock", from: "sur_mesure" })}>
              <button type="button" onClick={pay} disabled={busy} className="inline-flex h-[52px] w-full items-center justify-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90 disabled:opacity-60">{busy ? t("Loading…", "Chargement…") : t(`Unlock my prompt · ${price}`, `Débloquer mon prompt · ${price}`)}</button>
            </ApplePay>
          </div>
          {error && <p role="alert" className="mt-3 text-[14.5px] leading-6 text-amber-200">{error}</p>}
          <p className="mt-4 text-[14.5px] leading-6 text-white/60">{t("Secure payment by Mollie.", "Paiement sécurisé par Mollie.")} <a href="/cgv" className="underline underline-offset-4">{t("Terms", "CGV")}</a></p>
        </>
      )}
    </section>
  );
}

function CustomContent({ email }) {
  const [state, load] = useAddons(email, "custom");
  const [data, setData] = useState(null);
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  // Back from the payment of a prompt (?paid=<id>): "" while it settles, then
  // "open" or "failed".
  const [paidFor] = useState(() => new URLSearchParams(window.location.search).get("paid") || "");
  const [settled, setSettled] = useState("");
  useEffect(() => {
    let alive = true;
    let timer = 0;
    let tries = 0;
    const read = async () => {
      const d = await load(paidFor ? { paid: paidFor } : undefined);
      if (!alive || !d) return;
      setData(d);
      if (!paidFor || d.settled === undefined) return;
      if (d.settled === "" && tries++ < 15) { timer = setTimeout(read, 3000); return; }
      setSettled(d.settled || "failed");
      if (d.settled === "open") track("ready_unlocked");
      window.history.replaceState(window.history.state, "", "/sur-mesure");
    };
    read();
    return () => { alive = false; clearTimeout(timer); };
  }, [load, paidFor]);
  // Just paid: straight to it.
  useEffect(() => { if (settled === "open") document.querySelector("[data-requests]")?.scrollIntoView({ block: "start" }); }, [settled]);

  const send = async (e) => {
    e.preventDefault();
    if (busy || !url.trim()) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`${API_BASE_URL}/api/addons`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, action: "custom-request", url: url.trim(), notes }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(apiError(d, t("Not possible right now. Try again in a moment.", "Impossible pour le moment. Réessaie dans un instant.")));
      setData(d);
      setUrl("");
      setNotes("");
      track("custom_prompt_requested");
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };
  const copy = async (id, text) => {
    if (await copyTextToClipboard(text)) { setCopied(id); setTimeout(() => setCopied(""), 1600); track("custom_prompt_copied"); }
  };

  if (state.loading && !data) return <p className="mt-8 text-sm text-white/50">{t("Loading…", "Chargement…")}</p>;
  if (!data) {
    return <AddonMissing message={state.status === 403
      ? <>{t(`There are no made-to-order prompts on ${email}.`, `Il n'y a pas de prompts sur mesure sur ${email}.`)} <a href="/prompt-sur-mesure" className="text-white underline decoration-white/40 underline-offset-4">{t("Order one", "En commander un")}</a></>
      : state.error} addon={state.status === 403 ? "custom" : undefined} email={email} />;
  }
  const hours = data.hours || CUSTOM_PROMPT_HOURS;
  const panel = "rounded-[26px] bg-[#0a0a0c] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]";
  const field = "w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-sm text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/35";
  return (
    <div className="mt-9 space-y-12">
      {(data.requests || []).filter((r) => r.status === "ready").map((r) => <ReadyRequest key={r.id} req={r} email={email} waiting={paidFor === r.id && !settled} failed={paidFor === r.id && settled === "failed"} />)}
      {data.monthly && <MonthlyPromptForm email={email} monthly={data.monthly} onAsked={setData} />}
      {(!data.monthly || data.credits > 0) && <div data-custom-form className={`${panel} p-6 md:p-7`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#FAFAFA]">{t("Ask for a prompt", "Demander un prompt")}</h2>
          <p data-custom-credits className="text-sm text-white/55">{t(`${many(data.credits, "request")} left`, many(data.credits, "demande restante", "demandes restantes"))}</p>
        </div>
        {data.credits > 0 ? (
          <form onSubmit={send} className="mt-5 space-y-3">
            <label className="block">
              <span className="text-xs font-medium text-white/55">{t("Address of the page to recreate", "Adresse de la page à recréer")}</span>
              <input value={url} onChange={(e) => setUrl(e.target.value)} type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} required maxLength={300} placeholder="https://exemple.com" className={`mt-1.5 ${field}`} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-white/55">{t("Anything to add? (optional)", "Une précision ? (facultatif)")}</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={800} placeholder={t("For example: only the top of the page, with its scroll animation.", "Par exemple : seulement le haut de la page, avec son animation au défilement.")} className={`mt-1.5 resize-y ${field}`} />
            </label>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-white/55">{t(`One page per request. Your prompt shows on this page in under ${hours} h.`, `Une page par demande. Ton prompt apparaît sur cette page en moins de ${hours} h.`)}</p>
              <button type="submit" disabled={busy || !url.trim()} className="group inline-flex flex-none items-center justify-center gap-2.5 rounded-full bg-white py-1.5 pl-6 pr-1.5 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40">
                {busy ? t("Sending…", "Envoi…") : t("Send my request", "Envoyer ma demande")}
                <span className="grid h-9 w-9 place-items-center rounded-full bg-black text-white"><Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
              </button>
            </div>
            {error && <p className="flex items-start gap-2 text-xs leading-5 text-amber-300"><Icon name="alert" className="mt-0.5 h-3.5 w-3.5 flex-none" />{error}</p>}
          </form>
        ) : (
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-6 text-white/55">{t("You have used all your requests.", "Tu as utilisé toutes tes demandes.")} <a href="/prompt-sur-mesure" className="text-white underline decoration-white/40 underline-offset-4">{t("Order one more", "En commander un autre")}</a></p>
            {ADDONS_ON_SALE && <a href={accountUrl(email, "custom")} className="inline-flex flex-none items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90">{t(`Add ${CUSTOM_PROMPTS_INCLUDED} more`, `En ajouter ${CUSTOM_PROMPTS_INCLUDED}`)} · {eur(ADDONS.find((a) => a.id === "custom").price)}</a>}
          </div>
        )}
      </div>}

      {(data.requests || []).some((r) => r.status !== "ready") && (
        <div data-requests className="scroll-mt-28">
          <h2 className="text-[22px] font-semibold tracking-[-0.03em] text-[#FAFAFA]">{t("Your requests", "Tes demandes")}</h2>
          <div className="mt-4 space-y-3">
            {data.requests.filter((r) => r.status !== "ready").map((req) => (
              <div key={req.id} data-custom-request={req.status} className={`${panel} p-5 md:p-6`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {req.what
                    ? <span className="min-w-0 text-[15px] font-semibold leading-6 text-[#FAFAFA] [overflow-wrap:anywhere]">{req.what}</span>
                    : /^https?:\/\//.test(req.url)
                    ? <a href={req.url} target="_blank" rel="noopener noreferrer nofollow" className="min-w-0 break-all text-sm font-semibold text-[#FAFAFA] underline decoration-white/25 underline-offset-4 transition hover:decoration-white">{req.url}</a>
                    : <span className="min-w-0 break-all text-sm font-semibold text-[#FAFAFA]">{req.url}</span>}
                  <span className={`inline-flex flex-none items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${req.status === "done" ? "bg-emerald-400/10 text-emerald-300" : req.status === "refused" || req.status === "refunded" ? "bg-white/[0.06] text-white/55" : "bg-amber-400/10 text-amber-200"}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${req.status === "done" ? "bg-emerald-400" : req.status === "refused" || req.status === "refunded" ? "bg-white/40" : "bg-amber-300"}`} />
                    {req.status === "done" ? t("Ready", "Prêt") : req.status === "refused" ? t("Not done", "Non réalisé") : req.status === "refunded" ? t("Refunded", "Remboursé") : t("Being written", "En cours d'écriture")}
                  </span>
                </div>
                {req.what && req.url && <p className="mt-2 break-all text-xs leading-5 text-white/55">{t("Inspired by", "Inspiré de")} <a href={req.url} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">{req.url}</a></p>}
                {req.notes && <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-white/55 [overflow-wrap:anywhere]">{req.notes}</p>}
                {req.status === "pending" && <p className="mt-3 text-sm leading-6 text-white/60">{t(`Asked on ${customDate(req.createdAt)}. ${req.monthly || !data.monthly || data.monthly.included ? "Your prompt" : "The result"} will be here before ${customDate(req.dueAt)}: come back to this page.`, `Demandé le ${customDate(req.createdAt)}. ${req.monthly || !data.monthly || data.monthly.included ? "Ton prompt" : "Le résultat"} sera ici avant le ${customDate(req.dueAt)} : reviens sur cette page.`)}</p>}
                {req.status === "refused" && <p className="mt-3 text-sm leading-6 text-white/60">{req.reason} {t("This request was given back to you.", "Cette demande t'a été rendue.")}</p>}
                {req.status === "done" && (
                  <>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <p className="text-xs text-white/55">{t(`Delivered on ${customDate(req.deliveredAt)}`, `Livré le ${customDate(req.deliveredAt)}`)}</p>
                      <button type="button" onClick={() => copy(req.id, req.prompt)} className={`inline-flex flex-none items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${copied === req.id ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-white/15 text-white/75 hover:border-white/35 hover:text-white"}`}>
                        <Icon name={copied === req.id ? "check" : "copy"} className="h-3.5 w-3.5" /> {copied === req.id ? t("Copied", "Copié") : t("Copy the prompt", "Copier le prompt")}
                      </button>
                    </div>
                    <pre className="mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl bg-black p-4 font-sans text-[13px] leading-6 text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">{req.prompt}</pre>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// /prompt-sur-mesure — a prompt made to order, bought on its own by anyone:
// a site that inspires them, or their own brand, described in words and
// pictures; 79 € on Mollie; written by hand and delivered on a private link
// (?order=&k=) within CUSTOM_ORDER_HOURS (api/custom-order.js). The orders
// land in /admin with the requests made with the option.
const CUSTOM_ORDER_PRICE = 79; // keep identical to api/_shared.js
const CUSTOM_ORDER_HOURS = 48;
const CUSTOM_ORDER_MAX_IMAGES = 6;
const CUSTOM_ORDERS_KEY = "movento_custom_orders";
// A picture made small enough to travel and to keep: at most 1600 px on its
// long side, WebP (keeps a logo's transparency), quality lowered until it fits.
async function shrinkImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    let max = 1600;
    for (let round = 0; round < 6; round++) {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.86, 0.74, 0.6]) {
        let data = c.toDataURL("image/webp", q);
        if (!data.startsWith("data:image/webp")) data = c.toDataURL("image/jpeg", q);
        if (data.length <= 850_000) return data;
      }
      max = Math.round(max * 0.75);
    }
    throw new Error("too big");
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Packs to lifetime (/upgrade, api/mollie-checkout.js "upgrade"): lifetime at
// today's price less what the email paid for its packs, worked out on the
// server from the payments. Signed in as the email (the sign-in dialog opens
// by itself when the quote asks for it).
function UpgradePage() {
  return (
    <AddonPage title={t("Go lifetime.", "Passe à vie.")} lede={t("Every prompt for good, paid once. Your packs and the last payment of your subscription come off the price, and the subscription stops. And you can ask for a made-to-order prompt.", "Tous les prompts pour toujours, payés une fois. Tes packs et le dernier paiement de ton abonnement sont déduits, et l'abonnement s'arrête. Et tu peux demander un prompt sur mesure.")}>
      {(email) => <UpgradeOffer email={email} />}
    </AddonPage>
  );
}

// What lifetime costs who holds packs (less what the packs cost) or has a
// subscription (less its last payment, and it then stops): asked for only when the site already knows
// they do, which also means they are signed in. Kept ten minutes for the tab.
// Its amounts come in the visitor's own currency: amountTag, never eur, which
// would convert them a second time. `covered`: they have already paid as much as
// lifetime costs. No price then: /upgrade tells them how it is opened.
const LIFETIME_QUOTE_KEY = "movento_lifetime_quote";
function useLifetimeQuote(email) {
  const [state, setState] = useState({ for: "", quote: null });
  useEffect(() => {
    if (!email) return undefined;
    const id = `${email}|${CURRENCY}`;
    try {
      const kept = JSON.parse(window.sessionStorage.getItem(LIFETIME_QUOTE_KEY));
      if (kept?.id === id && Date.now() - kept.at < 600000) { setState({ for: email, quote: kept.quote, covered: kept.covered }); return undefined; }
    } catch { /* asked again */ }
    let live = true;
    const done = (quote, covered) => {
      if (!live) return;
      setState({ for: email, quote, covered });
      try { window.sessionStorage.setItem(LIFETIME_QUOTE_KEY, JSON.stringify({ id, at: Date.now(), quote, covered })); } catch { /* storage off */ }
    };
    fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "upgrade-quote", email, lang, currency: CURRENCY, visitor: visitorId() }) })
      .then(async (r) => { const d = await r.json().catch(() => ({})); done(r.ok && d.price > 0 && (d.credit > 0 || d.subscription) ? d : null, d.covered === true); })
      .catch(() => { if (live) setState({ for: email, quote: null }); });
    return () => { live = false; };
  }, [email]);
  const known = Boolean(email) && state.for === email;
  return { pending: Boolean(email) && !known, quote: known ? state.quote : null, covered: known && Boolean(state.covered) };
}
function PackUpgrade({ quote, from, className = "" }) {
  if (!quote) return null;
  return (
    <div data-pack-upgrade className={`flex flex-col gap-5 border-y border-white/12 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-10 ${className}`}>
      <div className="min-w-0">
        <p className="text-[19px] font-medium leading-6 tracking-[-0.025em] text-[#FAFAFA]">{t(`Lifetime access for ${amountTag(quote.price)}`, `L'accès à vie pour ${amountTag(quote.price)}`)}</p>
        <p className="mt-1.5 text-[15px] leading-6 text-white/65">{quote.subscription
          ? t(`The ${amountTag(quote.credit)} ${quote.packs?.length ? "you already paid" : "of your last payment"} come off the ${amountTag(quote.lifetime)}. ${quote.subscription.stops ? "Your subscription stops." : "No more subscription."}`, `Les ${amountTag(quote.credit)} ${quote.packs?.length ? "déjà payés" : "de ton dernier paiement"} sont déduits des ${amountTag(quote.lifetime)}. ${quote.subscription.stops ? "Ton abonnement s'arrête." : "Plus d'abonnement."}`)
          : t(`The ${amountTag(quote.credit)} of ${paidBefore(quote.packs).en} come off the ${amountTag(quote.lifetime)}. You keep the prompts you chose.`, `Les ${amountTag(quote.credit)} de ${paidBefore(quote.packs).fr} sont déduits des ${amountTag(quote.lifetime)}. Tu gardes les prompts déjà choisis.`)}</p>
      </div>
      <a href="/upgrade" onClick={() => track("pack_upgrade_opened", { from })} className="inline-flex h-[52px] flex-none items-center justify-center rounded-[14px] bg-white px-6 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("Pay the difference", "Payer la différence")}</a>
    </div>
  );
}

function UpgradeOffer({ email }) {
  const [quote, setQuote] = useState({ loading: true });
  const [paying, setPaying] = useState({ loading: false, error: "" });
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "upgrade-quote", email, lang, currency: CURRENCY, visitor: visitorId() }) });
        const d = await r.json().catch(() => ({}));
        if (!live) return;
        if (r.status === 401) return setQuote({ loading: false, signIn: true });
        if (!r.ok) return setQuote({ loading: false, ...d, error: apiError(d, t("Not possible right now.", "Impossible pour le moment.")) });
        setQuote({ loading: false, ...d });
      } catch {
        if (live) setQuote({ loading: false, error: t("Not possible right now. Try again in a moment.", "Impossible pour le moment. Réessaie dans un instant.") });
      }
    })();
    return () => { live = false; };
  }, [email]);
  const pay = async () => {
    if (paying.loading) return;
    setPaying({ loading: true, error: "" });
    try {
      const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "upgrade", email, lang, currency: CURRENCY, visitor: visitorId() }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.checkoutUrl) { track("upgrade_checkout", { price: d.price }); window.location.assign(d.checkoutUrl); return; }
      setPaying({ loading: false, error: apiError(d, t("The payment could not start.", "Le paiement n'a pas pu démarrer.")) });
    } catch {
      setPaying({ loading: false, error: t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.") });
    }
  };
  const box = "mt-9 max-w-xl border-t border-white/12 pt-6";
  const other = <a href="/upgrade?change=1" className={`mt-2 ml-5 ${ACCOUNT_LINK}`}>{t("Not you? Use another email", "Pas toi ? Utiliser un autre email")}</a>;
  if (quote.loading) return <div className={box}><p className="text-sm text-white/55">{t("Working out your price…", "Calcul de ton prix…")}</p></div>;
  if (quote.signIn) return <div className={box}><p className="text-[15px] leading-6 text-white/65">{t("Sign in to see your price.", "Connecte-toi pour voir ton prix.")}</p><p className="mt-2 break-all text-sm font-medium text-white">{email}</p>{other}</div>;
  if (quote.already) return <div className={box}><p className="text-[15px] leading-6 text-white/75">{t("This email already has lifetime access.", "Cet email a déjà l'accès à vie.")}</p><a href="/" className="mt-5 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black hover:bg-white/90">{t("Open the prompts", "Voir les prompts")}</a></div>;
  if (quote.error) return <div className={box}><p role="alert" className="text-[15px] leading-6 text-white/75">{quote.error}</p>{quote.contact && <a href={supportUrl()} className="mt-5 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black hover:bg-white/90">{t("Write to us", "Nous écrire")}</a>}{other}</div>;
  if (!quote.credit && !quote.subscription) return <div className={box}><p className="text-[15px] leading-6 text-white/75">{t("No pack paid with this email was found.", "Aucun pack payé avec cet email n'a été trouvé.")}</p><p className="mt-2 text-sm text-white/50">{t("Lifetime access is at the price shown on the pricing page.", "L'accès à vie est au prix affiché sur la page Tarifs.")}</p><a href="/pricing" className="mt-5 inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black hover:bg-white/90">{t("See pricing", "Voir les tarifs")}</a>{other}</div>;
  const row = "flex items-baseline justify-between gap-4 py-2.5 text-[15px]";
  return (
    <div className={box}>
      <p className="break-all text-xs font-medium text-white/55">{email}</p>
      <dl className="mt-4 divide-y divide-white/[0.07]">
        <div className={row}><dt className="text-white/60">{t("Lifetime access", "Accès à vie")}</dt><dd className="font-medium text-white">{amountTag(quote.lifetime)}</dd></div>
        {quote.packs.map((p, i) => (
          <div key={i} className={row}><dt className="text-white/60">{p.size === 1 ? t("Prompt already paid", "Prompt déjà payé") : t(`Pack of ${p.size} prompts already paid`, `Pack de ${p.size} prompts déjà payé`)}{p.paidAt ? <span className="text-white/55"> · {new Date(p.paidAt).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US")}</span> : null}</dt><dd className="font-medium text-emerald-300">−{amountTag(p.amount)}</dd></div>
        ))}
        {quote.subscription?.paid > 0 && <div className={row}><dt className="text-white/60">{t("Last payment of your subscription", "Dernier paiement de ton abonnement")}{quote.subscription.paidAt ? <span className="text-white/55"> · {new Date(quote.subscription.paidAt).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US")}</span> : null}</dt><dd className="flex-none font-medium text-emerald-300">−{amountTag(quote.subscription.paid)}</dd></div>}
        {quote.subscription?.stops && <div className={row}><dt className="text-white/60">{t("Your subscription", "Ton abonnement")}</dt><dd className="font-medium text-white">{t("stops, nothing more charged", "s'arrête, plus rien de prélevé")}</dd></div>}
        <div className={`${row} pt-4`}><dt className="font-semibold text-white">{t("You pay", "Tu paies")}</dt><dd className="text-2xl font-semibold tracking-tight text-white">{amountTag(quote.price)}</dd></div>
      </dl>
      <UpgradeApplePay email={email} price={quote.price} from="upgrade_page" className="mt-6">
        <button type="button" onClick={pay} disabled={paying.loading} className="flex w-full items-center justify-center rounded-full bg-white px-5 py-3.5 text-sm font-bold text-black transition hover:bg-white/90 disabled:opacity-60">
          {paying.loading ? "…" : t(`Go lifetime for ${amountTag(quote.price)}`, `Passer à vie pour ${amountTag(quote.price)}`)}
        </button>
      </UpgradeApplePay>
      {paying.error && <p role="alert" className="mt-3 text-sm text-red-300">{paying.error}</p>}
      <p className="mt-4 text-xs leading-5 text-white/55">{t("Paid once, secure payment by Mollie. Every prompt, and every one added later, for this email.", "Payé une fois, paiement sécurisé par Mollie. Tous les prompts, et tous ceux à venir, pour cet email.")}{" "}{t("VAT not applicable (art. 293 B of the French tax code).", "TVA non applicable, art. 293 B du CGI.")}</p>
      {other}
    </div>
  );
}

function CustomOrderPage() {
  const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const orderId = params.get("order") || "";
  const orderKey = params.get("k") || "";
  return (
    <main className="relative min-h-screen overflow-x-clip bg-black text-[#FAFAFA]">
      <SiteNav countdown={false} />
      <div className="relative z-10 mx-auto max-w-[1080px] px-5 pb-20 pt-10 sm:px-8 sm:pt-16">
        {orderId && orderKey ? <CustomOrderStatus id={orderId} k={orderKey} left={params.get("left") === "1"} wallet={params.get("pay") === "wallet"} /> : <CustomOrderForm />}
      </div>
      <SiteFooter />
    </main>
  );
}

function CustomOrderForm() {
  const [kind, setKind] = useState("inspiration");
  const [url, setUrl] = useState("");
  const [brand, setBrand] = useState("");
  const [notes, setNotes] = useState("");
  const [email, setEmail] = useState(() => getStoredAccessEmail() || getStoredLeadEmail() || "");
  const [images, setImages] = useState([]); // { id, data }
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const draft = useRef(null); // { order, key, sent: the pictures there already }
  useEffect(() => { track("custom_order_viewed"); }, []);

  // The brief as it is now, kept on the server: the same order each time.
  // `early`: for the Apple Pay button, before anything is ordered.
  const post = async (body) => {
    const r = await fetch(`${API_BASE_URL}/api/custom-order`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(apiError(d, t("Something went wrong. Try again.", "Un souci est survenu. Réessaie.")));
    return d;
  };
  async function save({ early = false, say = () => {} } = {}) {
    const known = draft.current;
    const { order, key } = await post({ action: "draft", email: cleanEmail(email), kind, url, brand, notes, ...(early ? { early } : {}), ...(known ? { order: known.order, key: known.key, images: images.length } : {}) });
    const kept = (draft.current = known || { order, key, sent: [] });
    for (let n = 0; n < images.length; n++) {
      if (kept.sent[n] === images[n].id) continue;
      say(n);
      await post({ action: "image", order, key, n, data: images[n].data });
      kept.sent[n] = images[n].id;
    }
    kept.sent.length = images.length;
    return { order, key };
  }
  function remember({ order, key }) {
    try {
      const saved = JSON.parse(window.localStorage.getItem(CUSTOM_ORDERS_KEY) || "[]").filter((o) => o.order !== order);
      window.localStorage.setItem(CUSTOM_ORDERS_KEY, JSON.stringify([{ order, key, at: Date.now(), what: kind === "brand" ? brand : url }, ...saved].slice(0, 10)));
      window.localStorage.setItem("movento_lead_email", cleanEmail(email));
    } catch {}
    track("custom_order_checkout", { kind, images: images.length, ...refProps() });
  }
  // Apple Pay stands beside the button once there is a whole brief to pay for,
  // and typing has stopped. What was still changed after that goes with the payment.
  const site = /^\S+\.[^\s.]{2,}$/.test(url.trim());
  const whole = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail(email)) && notes.trim().length >= 15 && (kind === "brand" ? brand.trim().length >= 2 && (!url.trim() || site) : site);
  const brief = whole ? JSON.stringify([cleanEmail(email), kind, url.trim(), kind === "brand" ? brand.trim() : "", images.map((i) => i.id)]) : "";
  const [settled, setSettled] = useState("");
  useEffect(() => { const timer = setTimeout(() => setSettled(brief), 900); return () => clearTimeout(timer); }, [brief]);

  async function addFiles(list) {
    const files = [...(list || [])].filter((f) => /^image\//.test(f.type)).slice(0, CUSTOM_ORDER_MAX_IMAGES - images.length);
    if (!files.length) return;
    setError("");
    setBusy(t("Preparing your pictures…", "Préparation des images…"));
    const added = [];
    for (const f of files) {
      try { added.push({ id: `${f.name}-${f.size}-${Math.random()}`, data: await shrinkImage(f) }); }
      catch { setError(t(`“${f.name}” could not be read.`, `« ${f.name} » n'a pas pu être lue.`)); }
    }
    setImages((prev) => [...prev, ...added].slice(0, CUSTOM_ORDER_MAX_IMAGES));
    setBusy("");
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    try {
      setBusy(t("Saving your brief…", "Enregistrement de ta demande…"));
      const { order, key } = await save({ say: (n) => setBusy(t(`Sending picture ${n + 1} of ${images.length}…`, `Envoi de l'image ${n + 1} sur ${images.length}…`)) });
      setBusy(t("Taking you to the payment…", "Redirection vers le paiement…"));
      const { checkoutUrl } = await post({ action: "checkout", lang, currency: CURRENCY, order, key, visitor: visitorId(), ref: getRef() || undefined });
      remember({ order, key });
      window.location.assign(checkoutUrl);
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  }

  const field = "h-12 w-full rounded-2xl bg-white/[0.04] px-4 text-[15px] text-white outline-none ring-1 ring-white/10 transition placeholder:text-white/50 focus:ring-white/35";
  const steps = [
    [t("Describe it", "Tu décris"), t("A site that inspires you, or your own brand, in words and pictures.", "Un site qui t'inspire, ou ta propre marque, avec du texte et des images.")],
    [t("We write it", "On l'écrit"), t(`By hand, for your site, within ${CUSTOM_ORDER_HOURS} h.`, `À la main, pour ton site, en ${CUSTOM_ORDER_HOURS} h maximum.`)],
    [t("You paste it", "Tu le colles"), t("Into Claude, Cursor or Lovable, and your site comes out.", "Dans Claude, Cursor ou Lovable, et ton site sort.")],
  ];
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
      <div className="lg:sticky lg:top-32 lg:self-start">
        <h1 className={PAGE_TITLE}>
          {t("Your prompt,", "Ton prompt,")} <span className="text-white/50">{t("made for your site.", "fait pour ton site.")}</span>
        </h1>
        <p className="mt-5 max-w-[30rem] text-[16px] leading-7 text-white/55">
          {t(`A site that inspires you, or your own site with your logo and your brand: tell us, and we write its prompt by hand. Delivered within ${CUSTOM_ORDER_HOURS} h.`, `Un site qui t'inspire, ou ton propre site avec ton logo et ta marque : dis-nous tout, on écrit son prompt à la main. Livré en ${CUSTOM_ORDER_HOURS} h maximum.`)}
        </p>
        <ol className="mt-8">
          {steps.map(([title, text], i) => (
            <li key={title} className="grid grid-cols-[1.75rem_1fr] border-t border-white/12 py-4">
              <span className="text-[15.5px] leading-6 text-white/50">{i + 1}</span>
              <span><span className="block text-[16px] font-medium leading-6 tracking-[-0.015em] text-white">{title}</span><span className="mt-0.5 block text-[15px] leading-6 text-white/60">{text}</span></span>
            </li>
          ))}
        </ol>
      </div>

      <form onSubmit={submit} noValidate className="relative rounded-[24px] bg-[#0c0c0e] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] sm:p-7">
        <div role="radiogroup" aria-label={t("What is it for", "C'est pour quoi")} className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white/[0.04] p-1.5 ring-1 ring-white/[0.08]">
          {[["inspiration", t("A site that inspires me", "Un site qui m'inspire")], ["brand", t("My own site", "Mon propre site")]].map(([id, label]) => (
            <button key={id} type="button" role="radio" aria-checked={kind === id} onClick={() => setKind(id)} className={`h-11 rounded-xl text-[14px] font-medium transition ${kind === id ? "bg-white text-black shadow-[0_6px_20px_-8px_rgba(255,255,255,0.5)]" : "text-white/60 hover:text-white"}`}>{label}</button>
          ))}
        </div>

        {kind === "inspiration" ? (
          <label className="mt-5 block">
            <span className="text-[13px] font-medium text-white/70">{t("The site's address", "L'adresse du site")}</span>
            <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoCapitalize="none" spellCheck={false} placeholder="exemple.com" className={`mt-2 ${field}`} />
          </label>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-medium text-white/70">{t("Your brand", "Ta marque")}</span>
              <input value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={120} placeholder={t("Café Lune", "Café Lune")} className={`mt-2 ${field}`} />
            </label>
            <label className="block">
              <span className="text-[13px] font-medium text-white/70">{t("Your current site (optional)", "Ton site actuel (facultatif)")}</span>
              <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoCapitalize="none" spellCheck={false} placeholder="monsite.fr" className={`mt-2 ${field}`} />
            </label>
          </div>
        )}

        <label className="mt-5 block">
          <span className="text-[13px] font-medium text-white/70">{t("What you want", "Ce que tu veux")}</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={6} maxLength={4000}
            placeholder={kind === "brand"
              ? t("Your activity, your colors, the sections you need, the mood, sites you like… Everything that helps.", "Ton activité, tes couleurs, les sections voulues, l'ambiance, des sites que tu aimes… Tout ce qui aide.")
              : t("What you like about it, what to change (colors, texts, your brand), the sections to keep…", "Ce qui te plaît dans ce site, ce qu'il faut changer (couleurs, textes, ta marque), les sections à garder…")}
            className="mt-2 w-full resize-y rounded-2xl bg-white/[0.04] px-4 py-3 text-[15px] leading-6 text-white outline-none ring-1 ring-white/10 transition placeholder:text-white/50 focus:ring-white/35" />
        </label>

        <div className="mt-5">
          <span className="text-[13px] font-medium text-white/70">{t("Pictures: logo, photos, screenshots", "Images : logo, photos, captures")} <span className="text-white/55">({images.length}/{CUSTOM_ORDER_MAX_IMAGES})</span></span>
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
            className={`mt-2 grid grid-cols-3 gap-2 rounded-2xl border border-dashed p-2 transition sm:grid-cols-4 ${drag ? "border-white/45 bg-white/[0.07]" : "border-white/15 bg-white/[0.02]"}`}
          >
            {images.map((img) => (
              <div key={img.id} className="group relative aspect-square overflow-hidden rounded-xl bg-white/[0.04]">
                <img src={img.data} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => setImages((prev) => prev.filter((x) => x.id !== img.id))} aria-label={t("Remove", "Retirer")} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white/85 transition hover:bg-black"><Icon name="close" className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            {images.length < CUSTOM_ORDER_MAX_IMAGES && (
              <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl text-white/50 transition hover:bg-white/[0.04] hover:text-white">
                <span className="text-[22px] leading-none">+</span>
                <span className="px-1 text-center text-[11.5px] leading-4">{t("Add pictures", "Ajouter des images")}</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        </div>

        <label className="mt-5 block">
          <span className="text-[13px] font-medium text-white/70">{t("Your email (where your prompt is sent)", "Ton email (pour recevoir ton prompt)")}</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder={t("you@email.com", "ton@email.com")} className={`mt-2 ${field}`} />
        </label>

        <div className="mt-6 flex items-baseline justify-between gap-3 border-t border-white/[0.08] pt-5">
          <span className="text-[14px] text-white/55">{t(`One prompt, delivered within ${CUSTOM_ORDER_HOURS} h`, `Un prompt, livré en ${CUSTOM_ORDER_HOURS} h maximum`)}</span>
          <span className="text-[30px] font-semibold tracking-[-0.04em] text-white">{eur(CUSTOM_ORDER_PRICE)}</span>
        </div>
        <ApplePay lang={lang} off={!brief || brief !== settled} basket={`${settled} ${CURRENCY}`} className="mt-4"
          session={async () => walletSession({ action: "checkout", wallet: true, ...await save({ early: true }) }, 0, "custom-order")}
          onPaying={async () => { remember(await save()); }}>
        <button type="submit" disabled={Boolean(busy)} className="mv-chrome-wrap group relative flex w-full rounded-full p-[1.5px] transition hover:-translate-y-0.5 active:scale-[0.98] disabled:translate-y-0 disabled:opacity-70">
          <span aria-hidden="true" className="mv-chrome-spin" />
          <span className="mv-chrome relative flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold"><span className="relative z-[1]">{busy || t(`Order my prompt — ${eur(CUSTOM_ORDER_PRICE)}`, `Commander mon prompt — ${eur(CUSTOM_ORDER_PRICE)}`)}</span></span>
        </button>
        </ApplePay>
        {error && <p role="alert" className="mt-3 text-center text-[13px] text-red-300">{error}</p>}
        <p className="mt-3.5 text-center text-[11.5px] leading-5 text-white/55">
          {t("Secure payment by Mollie. If we cannot make your request, you are refunded.", "Paiement sécurisé par Mollie. Si on ne peut pas réaliser ta demande, tu es remboursé.")} <a href="/cgv" className="underline underline-offset-2 hover:text-white/70">{t("Terms", "CGV")}</a>
        </p>
      </form>
    </div>
  );
}

function CustomOrderStatus({ id, k, left, wallet = false }) {
  const [state, setState] = useState({ loading: true });
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.origin}/prompt-sur-mesure?order=${id}&k=${k}` : "";
  useEffect(() => {
    let alive = true;
    let tries = 0;
    const load = async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/api/custom-order`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "status", order: id, key: k, ...(wallet ? { wallet } : {}) }) });
        const d = await r.json().catch(() => ({}));
        if (!alive) return;
        if (!r.ok) { setState({ loading: false, error: apiError(d, t("Order not found.", "Commande introuvable.")) }); return; }
        setState({ loading: false, ...d });
        // Just back from Mollie: the payment may take a few seconds to settle.
        if (!d.paid && !d.failed && !left && tries++ < 15) setTimeout(load, 3000);
        if (d.paid && tries <= 1) track("custom_order_paid");
      } catch {
        if (alive) setState({ loading: false, error: t("Could not load your order. Reload the page.", "Impossible de charger ta commande. Recharge la page.") });
      }
    };
    load();
    return () => { alive = false; };
  }, [id, k, left, wallet]);

  async function retry() {
    setBusy(true);
    try {
      const r = await fetch(`${API_BASE_URL}/api/custom-order`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "checkout", lang, currency: CURRENCY, order: id, key: k, visitor: visitorId() }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.checkoutUrl) throw new Error(apiError(d, t("The payment could not start.", "Le paiement n'a pas pu démarrer.")));
      window.location.assign(d.checkoutUrl);
    } catch (err) {
      setState((s) => ({ ...s, error: err.message }));
      setBusy(false);
    }
  }

  const req = state.request;
  const card = "mv-wheel-card relative mx-auto max-w-[680px] rounded-[28px] p-6 sm:p-9";
  if (state.loading) return <div className="grid min-h-[50vh] place-items-center"><MoventoLoader size={44} label={t("Loading your order…", "Chargement de ta commande…")} /></div>;
  if (state.error && !state.hours) return <div className={card}><p className="text-center text-white/70">{state.error}</p><div className="mt-5 text-center"><a href="/prompt-sur-mesure" className="text-sm font-semibold text-white underline underline-offset-4">{t("Make a new order", "Faire une nouvelle commande")}</a></div></div>;
  if (!state.paid) {
    const waiting = !state.failed && !left;
    return (
      <div className={`${card} text-center`}>
        {waiting ? <MoventoLoader size={44} label={t("Confirming your payment…", "Confirmation de ton paiement…")} /> : (
          <>
            <h1 className="text-[30px] font-[400] tracking-[-0.04em] text-white">{t("Your payment did not go through", "Ton paiement n'a pas abouti")}</h1>
            <p className="mt-3 text-[15px] leading-7 text-white/55">{t("Your brief and your pictures are kept. You can pay again, with another card if needed.", "Ta demande et tes images sont gardées. Tu peux payer à nouveau, avec une autre carte si besoin.")}</p>
            <ApplePay lang={lang} basket={`${id} ${CURRENCY}`} className="mt-6" session={() => walletSession({ action: "checkout", wallet: true, order: id, key: k }, 0, "custom-order")} onPaying={() => track("apple_pay", { plan: "custom_order", from: "order_page" })}>
            <button type="button" onClick={retry} disabled={busy} className="inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-[15px] font-semibold text-black transition hover:bg-white/90 disabled:opacity-60">{busy ? t("Loading…", "Chargement…") : t(`Pay ${eur(CUSTOM_ORDER_PRICE)}`, `Payer ${eur(CUSTOM_ORDER_PRICE)}`)}</button>
            </ApplePay>
            {state.error && <p className="mt-3 text-[13px] text-red-300">{state.error}</p>}
          </>
        )}
      </div>
    );
  }
  const done = req?.status === "done";
  const refused = req?.status === "refused";
  return (
    <div className={card}>
      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium ${done ? "bg-emerald-400/12 text-emerald-300" : refused ? "bg-red-400/12 text-red-300" : "bg-white/[0.06] text-white/70"}`}>
        <Icon name={done ? "check" : refused ? "alert" : "sparkles"} className="h-3.5 w-3.5" />
        {done ? t("Delivered", "Livré") : refused ? t("Could not be made", "Pas réalisable") : t("Order received", "Commande reçue")}
      </span>
      <h1 className="mt-4 text-[clamp(1.9rem,4.5vw,2.8rem)] font-[400] leading-[1.04] tracking-[-0.045em] text-white">
        {done ? t("Your prompt is ready.", "Ton prompt est prêt.") : refused ? t("We could not make this one.", "On n'a pas pu réaliser celui-ci.") : t("Thank you! We are on it.", "Merci ! On s'en occupe.")}
      </h1>
      <p className="mt-3 text-[15px] leading-7 text-white/55">
        {done
          ? t("Copy it and paste it into Claude, Cursor or Lovable.", "Copie-le et colle-le dans Claude, Cursor ou Lovable.")
          : refused
          ? `${req.reason || ""} ${t("You will be refunded.", "Tu seras remboursé.")}`
          : t(`Your prompt will be written by hand and delivered here before ${new Intl.DateTimeFormat(t("en-GB", "fr-FR"), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(req.dueAt))}. Keep this page's link: it is your access.`, `Ton prompt sera écrit à la main et livré ici avant ${new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(req.dueAt))}. Garde le lien de cette page : c'est ton accès.`)}
      </p>
      {!done && !refused && (
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl bg-white/[0.04] p-2 pl-4 ring-1 ring-white/10">
          <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-white/55">{link}</span>
          <button type="button" onClick={async () => { if (await copyTextToClipboard(link)) { setCopied(true); setTimeout(() => setCopied(false), 1600); } }} className="h-9 flex-none rounded-full bg-white px-4 text-[13px] font-semibold text-black">{copied ? t("Copied", "Copié") : t("Copy the link", "Copier le lien")}</button>
        </div>
      )}
      {done && (
        <>
          <pre className="mt-6 max-h-[50vh] overflow-auto whitespace-pre-wrap rounded-2xl bg-black/60 p-4 font-mono text-[12.5px] leading-6 text-white/80 ring-1 ring-white/10">{req.prompt}</pre>
          <button type="button" onClick={async () => { if (await copyTextToClipboard(req.prompt)) { setCopied(true); track("custom_order_copied"); setTimeout(() => setCopied(false), 1600); } }} className="mv-chrome-wrap group relative mt-4 flex w-full rounded-full p-[1.5px]">
            <span aria-hidden="true" className="mv-chrome-spin" />
            <span className="mv-chrome relative flex h-12 w-full items-center justify-center rounded-full text-[15px] font-semibold"><span className="relative z-[1]">{copied ? t("Copied!", "Copié !") : t("Copy my prompt", "Copier mon prompt")}</span></span>
          </button>
        </>
      )}
      {req && (
        <div className="mt-6 border-t border-white/[0.08] pt-5 text-[13.5px] leading-6 text-white/50">
          <p className="break-all"><span className="text-white/70">{req.kind === "brand" ? t("Your site", "Ton site") : t("Inspiration", "Inspiration")} :</span> {req.url}</p>
          <p className="mt-1.5 whitespace-pre-wrap">{req.notes}</p>
          {req.images > 0 && <p className="mt-1.5">{t(`${many(req.images, "picture")} attached`, `${req.images} image${req.images > 1 ? "s" : ""} jointe${req.images > 1 ? "s" : ""}`)}</p>}
        </div>
      )}
    </div>
  );
}

function CustomPage() {
  return (
    <AddonPage title={t("Prompts made to order", "Prompts sur mesure")} lede={t("Tell us what site you want. We write its prompt by hand, and you find it here.", "Dis-nous quel site tu veux. On écrit son prompt à la main, et tu le retrouves ici.")}>
      {(email) => <CustomContent email={email} />}
    </AddonPage>
  );
}

// /account — one page for what an email holds: its access, the options it
// has (each opening its own page) and the ones it can still add. Options are
// sold with the lifetime access, so only its holder can add one here; the
// payment is a Mollie one-off that comes back to this page (?paid=<claim>).
const ACCESS_KIND_NAMES = () => ({
  lifetime: t("Lifetime access", "Accès à vie"),
  m1: t("Monthly subscription", "Abonnement mensuel"),
  monthly: t("Monthly subscription", "Abonnement mensuel"),
  m3: t("3-month subscription", "Abonnement 3 mois"),
  m12: t("Annual subscription", "Abonnement annuel"),
  yearly: t("Annual subscription", "Abonnement annuel"),
});

function AccountContent({ email, pack = false }) {
  const [state, load] = useAddons(email, "status");
  const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const [picked, setPicked] = useState(() => (ADDONS.some((a) => a.id === params.get("add")) ? [params.get("add")] : []));
  const [pay, setPay] = useState({ loading: false, error: "" });
  // Back from Mollie: "confirming" until the payment is confirmed.
  const [paid, setPaid] = useState(() => (params.get("paid") ? { status: "confirming", message: "" } : null));

  useEffect(() => { load(); }, [load]);

  // The return from Mollie. The claim names one payment; asking for it here
  // opens the options at once instead of waiting for Mollie's notification.
  useEffect(() => {
    const claim = params.get("paid");
    if (!claim) return undefined;
    let alive = true;
    let tries = 0;
    const clean = () => { try { const u = new URL(window.location.href); u.searchParams.delete("paid"); window.history.replaceState({}, "", u); } catch { /* keep the URL */ } };
    const ask = async () => {
      tries += 1;
      try {
        const r = await fetch(`${API_BASE_URL}/api/mollie-claim`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ claim, email }) });
        const d = await r.json().catch(() => ({}));
        if (!alive) return;
        if (r.status === 202 && tries < 15) { setTimeout(ask, 2000); return; }
        if (r.ok && r.status !== 202) { clean(); setPaid({ status: "ok", message: "" }); track("addons_bought_after"); load(); return; }
        if (r.status === 202) { setPaid({ status: "late", message: "" }); return; }
        clean();
        setPaid({ status: "failed", message: apiError(d, t("This payment did not go through: nothing was charged.", "Ce paiement n'a pas abouti : rien n'a été prélevé.")) });
      } catch {
        if (alive) setPaid({ status: "late", message: "" });
      }
    };
    ask();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email]);

  const ready = Boolean(state.data);
  useEffect(() => {
    if (!ready || window.location.hash !== "#mcp") return undefined;
    const timer = setTimeout(() => document.getElementById("mcp")?.scrollIntoView({ behavior: "smooth", block: "start" }), 500);
    return () => clearTimeout(timer);
  }, [ready]);

  const data = state.data;
  if (state.loading && !data) return <p className="mt-8 text-sm text-white/50">{t("Loading…", "Chargement…")}</p>;
  if (!data) return <AddonMissing message={state.error} />;

  const held = data.addons || [];
  const lifetime = data.kind === "lifetime";
  const toAdd = addonsToOffer(held);
  // Options are bought on top of an access of one's own: the month, or the
  // prompts-only lifetime. Those already held are not offered.
  const canBuy = data.hasAccess && !data.memberOf;
  const chosen = picked.filter((id) => toAdd.some((a) => a.id === id));
  const total = addonsTotal(chosen);
  const kindName = ACCESS_KIND_NAMES()[data.kind];
  const toggle = (id) => { setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])); setPay({ loading: false, error: "" }); };

  const buy = async () => {
    if (!chosen.length || pay.loading) return;
    setPay({ loading: true, error: "" });
    track("addons_checkout_after", { addons: chosen.join("+") });
    try {
      const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, currency: CURRENCY, visitor: visitorId(), plan: "addons", email, addons: chosen }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.checkoutUrl) throw new Error(apiError(d, t("The payment could not start. Try again in a moment.", "Le paiement n'a pas pu démarrer. Réessaie dans un instant.")));
      window.location.assign(d.checkoutUrl);
    } catch (err) {
      setPay({ loading: false, error: err.message });
    }
  };

  const rise = (i) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: 0.08 + i * 0.07, ease: [0.22, 1, 0.36, 1] } });
  const panel = "rounded-[26px] bg-[#0a0a0c] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]";
  const statusLine = data.hasAccess
    ? data.memberOf
      ? t(`On the team of ${data.memberOf}`, `Dans l'équipe de ${data.memberOf}`)
      : kindName || t("Catalogue open", "Catalogue ouvert")
    : pack ? t("Prompt pack", "Pack de prompts") : t("No access on this email", "Aucun accès sur cet email");
  const stats = [
    [t("Access", "Accès"), data.memberOf ? statusLine : data.hasAccess ? (lifetime ? t("For life", "À vie") : data.memberOf ? t("Team", "Équipe") : { m1: t("Monthly", "Mensuel"), m3: t("3 months", "3 mois"), m12: t("Yearly", "Annuel") }[data.kind] || t("Active", "Actif")) : statusLine],
    [t("Options", "Options"), held.length > 2 ? many(held.length, "option") : held.length ? held.map((id) => ADDONS.find((a) => a.id === id)?.name || "").filter(Boolean).join(", ") : t("None yet", "Aucune pour l'instant")],
    ...(data.hasAccess ? [[t("Prompts open", "Prompts ouverts"), String(availablePrompts.length)]] : []),
  ];
  return (
    <div className="mt-10 space-y-10">
      {paid && (
        <div data-account-notice={paid.status} className={`flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm leading-6 ${paid.status === "ok" ? "bg-emerald-400/[0.08] text-emerald-200 shadow-[inset_0_0_0_1px_rgba(52,211,153,0.3)]" : paid.status === "failed" ? "bg-red-400/[0.07] text-red-200 shadow-[inset_0_0_0_1px_rgba(248,113,113,0.25)]" : "bg-white/[0.04] text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]"}`}>
          {paid.status === "confirming" && <span className="h-4 w-4 flex-none animate-spin rounded-full border-2 border-white/15 border-t-white/70" />}
          {paid.status === "ok" && <span className="grid h-5 w-5 flex-none place-items-center rounded-full bg-emerald-400 text-[#04150d]"><Icon name="tick" className="h-3 w-3" /></span>}
          <span>
            {paid.status === "confirming" && t("Confirming your payment…", "Confirmation de ton paiement…")}
            {paid.status === "ok" && t("Payment received: your new options are open below.", "Paiement reçu : tes nouvelles options sont ouvertes ci-dessous.")}
            {paid.status === "late" && t("Your payment is still being confirmed. Reload this page in a minute: the options appear as soon as it is.", "Ton paiement est encore en cours de confirmation. Recharge cette page dans une minute : les options apparaissent dès qu'il est confirmé.")}
            {paid.status === "failed" && paid.message}
          </span>
        </div>
      )}

      {/* Who is signed in and what they hold, one line per fact. */}
      <motion.div {...rise(0)} className="max-w-2xl">
        <dl className="border-t border-white/12">
          {[["Email", email], ...stats].map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-6 border-b border-white/12 py-4">
              <dt className="flex-none text-[15px] text-white/60">{label}</dt>
              <dd className="min-w-0 break-words text-right text-[16px] font-medium tracking-[-0.015em] text-[#FAFAFA]">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          {data.hasAccess || pack
            ? <a href="/prompts" className="inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("See the prompts", "Voir les prompts")}</a>
            : <a href="/pricing" className="inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{SEE_PLANS}</a>}
          {data.hasAccess && !lifetime && !data.memberOf && <a href="/subscription" className={ACCOUNT_LINK}>{t("Manage my subscription", "Gérer mon abonnement")}</a>}
          <button type="button" onClick={signOut} className={ACCOUNT_LINK}>{t("Sign out", "Se déconnecter")}</button>
        </div>
        {(data.hasAccess || pack || held.length > 0) && <PasswordChange />}
      </motion.div>

      {data.monthly && (
        <motion.div {...rise(1)} data-account-monthly className="max-w-2xl">
          <h2 className="text-[clamp(1.7rem,3.4vw,2.2rem)] font-[380] leading-[1.05] tracking-[-0.045em] text-[#FAFAFA]">{data.monthly.included ? t("Your prompt of the month,", "Ton prompt du mois,") : t("Ask for your own prompt,", "Demande ton prompt sur mesure,")} <span className="text-white/50">{t("you choose the site.", "tu choisis le site.")}</span></h2>
          <p className="mt-3 text-[16px] leading-7 text-white/65">{!data.monthly.included
            ? data.monthly.left
              ? t("Tell us what site you want. We create it, you see the result, then you decide whether to unlock its prompt.", "Dis-nous quel site tu veux. On le crée, tu vois le résultat, puis tu décides si tu débloques son prompt.")
              : t("Your request has been received. You will find it on its page.", "Ta demande est bien reçue. Tu la retrouves sur sa page.")
            : data.monthly.left
            ? t("Your lifetime access gives you one made-to-order prompt a month. Tell us what site you want, we write it.", "Ton accès à vie te donne un prompt sur mesure par mois. Dis-nous quel site tu veux, on l'écrit.")
            : t(`This month's has been asked for. The next one from ${dayMonth(data.monthly.next)}.`, `Celui de ce mois est demandé. Le prochain à partir du ${dayMonth(data.monthly.next)}.`)}</p>
          {data.monthly.left
            ? <a href="/sur-mesure" className="mt-5 inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("Choose my site", "Choisir mon site")}</a>
            : <a href="/sur-mesure" className={`${ACCOUNT_LINK} mt-3 inline-flex min-h-11 items-center`}>{t("See my request", "Voir ma demande")}</a>}
        </motion.div>
      )}

      {held.length > 0 && (
        <motion.div {...rise(1)}>
          <h2 className="text-[clamp(1.7rem,3.4vw,2.2rem)] font-[380] leading-[1.05] tracking-[-0.045em] text-[#FAFAFA]">{t("Your options", "Tes options")} <span className="text-white/50">{t("ready to use.", "prêtes à l'emploi.")}</span></h2>
          <AddonCards addons={held} email={email} className="mt-5" />
        </motion.div>
      )}

      {data.hasAccess && !data.memberOf && (
        <motion.div {...rise(2)} id="mcp" className="scroll-mt-24">
          {held.includes("mcp") ? <McpPanel email={email} refresh={paid?.status} /> : null}
          {upsellLeft(held).length > 0 && (
            <div id="options" className={`scroll-mt-24 ${held.includes("mcp") ? "mt-10" : ""}`}>
              <div className="max-w-[560px] rounded-[24px] bg-[#101012] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:p-7">
                <React.Suspense fallback={<div className="h-[400px]" />}><UpsellOptions key={held.join()} email={email} held={held} source="account" title={t("Add to your access.", "Ajoute à ton accès.")} onSettled={(how) => how === "added" && setTimeout(load, 2500)} /></React.Suspense>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {ADDONS_ON_SALE && toAdd.length > 0 && (
        <motion.div {...rise(2)}>
          <h2 className="text-[clamp(1.7rem,3.4vw,2.2rem)] font-[380] leading-[1.05] tracking-[-0.045em] text-[#FAFAFA]">{held.length ? t("Add an option,", "Ajoute une option,") : t("The options,", "Les options,")} <span className="text-white/50">{canBuy ? t("paid once.", "payée une seule fois.") : t("with a Movento access.", "avec un accès Movento.")}</span></h2>
          <div className={`${panel} mt-5 p-3 sm:p-4`}>
            <div className="space-y-2.5">
              {toAdd.map((addon) => <AddonOption key={addon.id} addon={addon} on={chosen.includes(addon.id)} disabled={!canBuy} onToggle={() => toggle(addon.id)} />)}
            </div>
            <div className="mt-3 flex flex-col gap-3 rounded-2xl bg-white/[0.025] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] sm:flex-row sm:items-center sm:justify-between">
              {canBuy ? (
                <>
                  <p className="text-sm text-white/50">
                    {chosen.length
                      ? <>{t("Total", "Total")} <strong className="ml-1 text-[19px] font-semibold tracking-[-0.02em] text-white">{eur(total)}</strong> <span className="ml-1">· {t("one payment, no subscription", "un seul paiement, sans abonnement")}</span></>
                      : t("Tick an option: it opens right after the payment.", "Coche une option : elle s'ouvre juste après le paiement.")}
                  </p>
                  <button type="button" onClick={buy} disabled={!chosen.length || pay.loading} className="group inline-flex flex-none items-center justify-center gap-2.5 rounded-full bg-white py-1.5 pl-6 pr-1.5 text-sm font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40">
                    {pay.loading ? t("Taking you to the payment…", "Redirection vers le paiement…") : chosen.length ? t(`Pay ${eur(total)}`, `Payer ${eur(total)}`) : t("Choose an option", "Choisis une option")}
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-black text-white"><Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm text-white/50">{t("The options are added to a Movento access.", "Les options s'ajoutent à un accès Movento.")}</p>
                  <a href="/pricing" className="group inline-flex flex-none items-center justify-center gap-2.5 rounded-full bg-white py-1.5 pl-6 pr-1.5 text-sm font-semibold text-black transition hover:bg-white/90">{t("See the lifetime access", "Voir l'accès à vie")} <span className="grid h-9 w-9 place-items-center rounded-full bg-black text-white"><Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" /></span></a>
                </>
              )}
            </div>
          </div>
          {canBuy && <p className="mt-3 text-xs text-white/55">{t("Secure payment by Mollie.", "Paiement sécurisé par Mollie.")}</p>}
          {pay.error && <p className="mt-3 text-sm text-red-300">{pay.error}</p>}
        </motion.div>
      )}
    </div>
  );
}

// Movento MCP (api/mcp.js) for the emails that hold it: their key (shown
// once, a new one cuts the old) and how to plug it into each tool.
const MCP_ENDPOINT = "https://movento.dev/api/mcp";
function McpPanel({ email, refresh }) {
  const [state, setState] = useState({ loading: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [key, setKey] = useState("");
  const [tool, setTool] = useState("lovable");
  const [copied, setCopied] = useState("");
  const call = (action) => fetch(`${API_BASE_URL}/api/mcp`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, email }) }).then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }));
  useEffect(() => {
    let live = true;
    call("status").then(({ ok, d }) => { if (live) setState(ok ? { loading: false, ...d } : { loading: false, failed: true }); }).catch(() => live && setState({ loading: false, failed: true }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email, refresh]);
  if (state.loading || state.failed || !state.owned) return null;
  const makeKey = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const { ok, d } = await call("key");
      if (!ok) throw new Error(apiError(d, t("Not possible right now.", "Impossible pour le moment.")));
      setKey(d.key); setState((s) => ({ ...s, hasKey: true })); track("mcp_key_created");
    } catch (err) { setError(err.message); }
    setBusy(false);
  };
  const copy = async (id, value) => { try { await navigator.clipboard.writeText(value); setCopied(id); setTimeout(() => setCopied(""), 1600); } catch { /* select by hand */ } };
  const shown = key || t("YOUR_MOVENTO_KEY", "TA_CLE_MOVENTO");
  // Each tool in its own steps: a sentence, and what to paste when there is.
  const setups = {
    lovable: { label: "Lovable", steps: [
      [t("In Lovable, open Connectors, then Add custom, then MCP server. Paste this address:", "Dans Lovable, ouvre Connectors, puis Add custom, puis MCP server. Colle cette adresse :"), MCP_ENDPOINT],
      [t("For the authentication, choose the token (Bearer) and paste your key:", "Pour l'authentification, choisis le jeton (Bearer) et colle ta clé :"), shown],
    ] },
    claude: { label: "Claude", steps: [
      [t("In Claude (site or app), open Customize, then Connectors, then Add custom connector. Paste this address, your key is in it:", "Dans Claude (site ou appli), ouvre Personnaliser, puis Connecteurs, puis Ajouter un connecteur personnalisé. Colle cette adresse, ta clé est dedans :"), `${MCP_ENDPOINT}?key=${shown}`],
    ] },
    cursor: { label: "Cursor", steps: [
      [t("Put this in the file ~/.cursor/mcp.json:", "Mets ceci dans le fichier ~/.cursor/mcp.json :"), JSON.stringify({ mcpServers: { movento: { url: MCP_ENDPOINT, headers: { Authorization: `Bearer ${shown}` } } } }, null, 2)],
    ] },
    code: { label: "Claude Code", steps: [
      [t("In your terminal:", "Dans ton terminal :"), `claude mcp add --transport http movento ${MCP_ENDPOINT} --header "Authorization: Bearer ${shown}"`],
    ] },
    codex: { label: "Codex", steps: [
      [t("Put this in the file ~/.codex/config.toml:", "Mets ceci dans le fichier ~/.codex/config.toml :"), `[mcp_servers.movento]\nurl = "${MCP_ENDPOINT}"\nbearer_token_env_var = "MOVENTO_MCP_KEY"`],
      [t("Then, in your terminal or your shell profile:", "Puis, dans ton terminal ou ton profil shell :"), `export MOVENTO_MCP_KEY="${shown}"`],
    ] },
  };
  const codeBox = (id, value) => (
    <div className="mt-2.5 flex items-start gap-2 rounded-[14px] bg-black p-2 pl-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
      <pre tabIndex={0} className="min-w-0 flex-1 overflow-x-auto py-2.5 text-[13px] leading-5 text-white/85 [scrollbar-width:none]"><code>{value}</code></pre>
      <button type="button" onClick={() => copy(id, value)} className="h-10 flex-none rounded-[10px] bg-white/[0.1] px-3.5 text-[13.5px] font-semibold text-white transition hover:bg-white hover:text-black">{copied === id ? t("Copied", "Copié") : t("Copy", "Copier")}</button>
    </div>
  );
  return (
    <div>
      <h2 className="text-[clamp(1.7rem,3.4vw,2.2rem)] font-[380] leading-[1.05] tracking-[-0.045em] text-[#FAFAFA]">Movento MCP <span className="text-white/50">{t("in your AI.", "dans ton IA.")}</span></h2>
      <div className="mt-5 rounded-[24px] bg-[#101012] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div>
            <p className="text-[19px] font-semibold tracking-[-0.025em]">{key ? t("Your key, to copy now.", "Ta clé, à copier maintenant.") : state.hasKey ? t("Your key is active.", "Ta clé est active.") : t("First, create your key.", "D'abord, crée ta clé.")}</p>
            <p className="mt-1 text-[14px] leading-5 text-white/55">{key ? t("It will not be shown again. It is already in the steps below.", "Elle ne sera plus affichée. Elle est déjà dans les étapes ci-dessous.") : state.hasKey ? t("Lost it? Make a new one, it cuts the old one.", "Perdue ? Crées-en une autre, elle coupe l'ancienne.") : t("It is personal, and connects your AI to your access.", "Elle est personnelle, et relie ton IA à ton accès.")}</p>
          </div>
          {!key && <button type="button" onClick={makeKey} disabled={busy} className={state.hasKey ? "h-11 rounded-full px-5 text-[15px] font-semibold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] transition hover:bg-white hover:text-black disabled:opacity-50" : "h-[52px] rounded-full bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90 disabled:opacity-50 max-sm:w-full"}>{busy ? "…" : state.hasKey ? t("New key", "Nouvelle clé") : t("Create my key", "Créer ma clé")}</button>}
        </div>
        {key && codeBox("key", key)}
        <div role="tablist" className="-mx-5 mt-6 flex gap-5 overflow-x-auto border-b border-white/[0.09] px-5 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {Object.entries(setups).map(([id, x]) => (
            <button key={id} type="button" role="tab" aria-selected={tool === id} onClick={() => setTool(id)} className={`relative h-12 flex-none text-[15.5px] font-medium tracking-[-0.015em] transition ${tool === id ? "text-white" : "text-white/55 hover:text-white"}`}>{x.label}{tool === id && <motion.span layoutId="mcp-tab" aria-hidden="true" className="absolute inset-x-0 -bottom-px h-[2px] bg-white" />}</button>
          ))}
        </div>
        {setups[tool].steps.map(([say, paste], i) => (
          <div key={tool + i} className="mt-5">
            <p className="max-w-[34rem] text-[15px] leading-6 text-white/75">{say}</p>
            {codeBox(`${tool}-${i}`, paste)}
          </div>
        ))}
        <p className="mt-6 border-t border-white/[0.09] pt-5 text-[15px] leading-6 text-white/75">{t("Then just ask: \"Find a Movento prompt for a 3D restaurant site and build it.\"", "Ensuite, demande simplement : « Trouve un prompt Movento pour un site de restaurant en 3D et construis-le. »")} <span className="text-white/55">{t(`${state.usedToday} of ${state.limit} prompts taken today, searching is unlimited.`, `${state.usedToday} prompt${state.usedToday > 1 ? "s" : ""} sur ${state.limit} pris aujourd'hui, la recherche est illimitée.`)}</span></p>
        {error && <p role="alert" className="mt-3 text-[14px] text-rose-300">{error}</p>}
      </div>
    </div>
  );
}

// The password changed from the account page: the current one, then the new
// one. Every other browser signed in as this email is signed out.
function PasswordChange() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [state, setState] = useState({ loading: false, error: "", done: false });
  const submit = async (e) => {
    e.preventDefault();
    if (next.length < 8) { setState({ loading: false, error: t("At least 8 characters.", "Au moins 8 caractères."), done: false }); return; }
    setState({ loading: true, error: "", done: false });
    try {
      const r = await fetch(`${API_BASE_URL}/api/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "change", current, password: next }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setState({ loading: false, error: apiError(d, t("Not possible right now.", "Impossible pour le moment.")), done: false }); return; }
      setCurrent(""); setNext(""); setOpen(false);
      setState({ loading: false, error: "", done: true });
    } catch {
      setState({ loading: false, error: t("Not possible right now.", "Impossible pour le moment."), done: false });
    }
  };
  const field = "h-[52px] w-full min-w-0 flex-none sm:w-auto sm:flex-1 rounded-[14px] border border-white/15 bg-[#0c0c0e] px-4 text-[16px] text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/45";
  return (
    <div className="mt-2">
      {!open ? (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => { setOpen(true); setState({ loading: false, error: "", done: false }); }} className={ACCOUNT_LINK}>{t("Change my password", "Changer mon mot de passe")}</button>
          {state.done && <span className="text-sm text-emerald-300">{t("Password changed.", "Mot de passe changé.")}</span>}
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder={t("Current password", "Mot de passe actuel")} aria-label={t("Current password", "Mot de passe actuel")} className={field} />
            <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} placeholder={t("New password (8+)", "Nouveau mot de passe (8+)")} aria-label={t("New password", "Nouveau mot de passe")} className={field} />
          </div>
          {state.error && <p role="alert" className="text-sm text-red-300">{state.error}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={state.loading || !current || !next} className="rounded-full bg-[#FAFAFA] px-5 py-2.5 text-sm font-bold text-[#0A0A0B] transition hover:bg-white disabled:opacity-50">{state.loading ? "…" : t("Change", "Changer")}</button>
            <button type="button" onClick={() => setOpen(false)} className="text-sm text-white/55 hover:text-white/75">{t("Cancel", "Annuler")}</button>
          </div>
        </form>
      )}
    </div>
  );
}

// A second-rank action of the account page.
const ACCOUNT_LINK = "inline-flex min-h-11 items-center text-[15.5px] text-white/75 underline decoration-white/30 underline-offset-4 transition hover:text-white";

function AccountPage({ packEmail = "", packUpgrade = null, upgradeEmail = "" }) {
  return (
    <AddonPage wide title={t("My account.", "Mon compte.")} tail={t("Everything in one place.", "Tout au même endroit.")} lede={t("Your access, your options, and the ones you can add.", "Ton accès, tes options, et celles que tu peux ajouter.")}>
      {(email) => <>
        {packUpgrade && cleanEmail(email) === upgradeEmail && <PackUpgrade quote={packUpgrade} from="account" className="mt-10 max-w-2xl" />}
        <AccountContent email={email} pack={Boolean(packEmail) && cleanEmail(email) === packEmail} />
      </>}
    </AddonPage>
  );
}

// The freelance kit (api/_kit.js), for an email that bought it: each model in
// its own block, copied as is, and the whole kit as one text file.
function KitContent({ email }) {
  const [state, load] = useAddons(email, "kit");
  const [copied, setCopied] = useState("");
  useEffect(() => { load(); }, [load]);
  const kit = state.data?.kit;
  if (state.loading && !kit) return <p className="mt-8 text-sm text-white/50">{t("Loading…", "Chargement…")}</p>;
  if (!kit) {
    return <AddonMissing message={state.status === 403
      ? t(`The freelance kit is not on ${email}, and is no longer sold.`, `Le Kit freelance n'est pas sur ${email}, et n'est plus en vente.`)
      : state.error} addon={state.status === 403 ? "kit" : undefined} email={email} />;
  }
  const copy = async (key, text) => {
    if (await copyTextToClipboard(text)) { setCopied(key); setTimeout(() => setCopied(""), 1600); track("kit_block_copied", { block: key }); }
  };
  const download = () => {
    const text = [kit.title, kit.intro, kit.notice, ...kit.sections.flatMap((sec) => ["", "=".repeat(60), sec.title, sec.intro, ...sec.blocks.flatMap((b) => ["", `--- ${b.title} ---`, b.text])])].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "kit-freelance-movento.txt";
    a.click();
    URL.revokeObjectURL(url);
    track("kit_downloaded");
  };
  return (
    <div className="mt-6">
      <p className="text-sm leading-6 text-white/65">{kit.intro}</p>
      <p className="mt-4 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-xs leading-5 text-amber-200/90">{kit.notice}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={download} className="inline-flex items-center gap-2 rounded-full bg-[#FAFAFA] px-5 py-2.5 text-sm font-bold text-[#0A0A0B] transition hover:bg-white"><Icon name="download" className="h-4 w-4" /> {t("Download everything (.txt)", "Tout télécharger (.txt)")}</button>
        {kit.sections.map((sec) => (
          <a key={sec.id} href={`#${sec.id}`} className="rounded-full border border-white/12 px-3.5 py-2 text-xs font-semibold text-white/65 transition hover:border-white/30 hover:text-[#FAFAFA]">{sec.title}</a>
        ))}
      </div>
      {kit.sections.map((sec) => (
        <section key={sec.id} id={sec.id} className="mt-12 scroll-mt-6">
          <h2 className="text-2xl font-bold tracking-tight">{sec.title}</h2>
          <p className="mt-2 text-sm leading-6 text-white/55">{sec.intro}</p>
          {sec.blocks.map((block) => {
            const key = `${sec.id}:${block.title}`;
            return (
              <div key={key} className="mt-4 rounded-[22px] border border-white/10 bg-[#121214] p-5 md:p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-semibold text-[#FAFAFA]">{block.title}</h3>
                  <button type="button" onClick={() => copy(key, block.text)} className={`inline-flex flex-none items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${copied === key ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-white/15 text-white/70 hover:border-white/35 hover:text-[#FAFAFA]"}`}>
                    <Icon name={copied === key ? "check" : "copy"} className="h-3.5 w-3.5" /> {copied === key ? t("Copied", "Copié") : t("Copy", "Copier")}
                  </button>
                </div>
                <pre className="mt-4 whitespace-pre-wrap break-words font-sans text-sm leading-6 text-white/75">{block.text}</pre>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}

function KitPage() {
  return (
    <AddonPage title={t("Freelance kit", "Kit freelance")} lede={t("Everything to sell a site to a client (in French).", "Tout pour vendre un site à un client.")}>
      {(email) => <KitContent email={email} />}
    </AddonPage>
  );
}

// The agency licence: the buyer invites teammates by email, and each of them
// then unlocks the catalogue with their own address.
function TeamContent({ email }) {
  const [state, load] = useAddons(email, "status");
  const [member, setMember] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [team, setTeam] = useState(null);
  useEffect(() => { load().then((d) => setTeam(d?.team || null)); }, [load]);

  const change = async (action, address) => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`${API_BASE_URL}/api/addons`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, action, member: cleanEmail(address) }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(apiError(d, t("Not possible right now. Try again in a moment.", "Impossible pour le moment. Réessaie dans un instant.")));
      setTeam(d.team);
      if (action === "team-add") setMember("");
      track(action === "team-add" ? "team_member_added" : "team_member_removed");
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  if (state.loading && !state.data) return <p className="mt-8 text-sm text-white/50">{t("Loading…", "Chargement…")}</p>;
  if (!state.data) return <AddonMissing message={state.error} />;
  if (!team) {
    return <AddonMissing message={state.data.memberOf
      ? t(`${email} is on the team of ${state.data.memberOf}: the catalogue is open to you. Only the buyer of the licence manages the team.`, `${email} fait partie de l'équipe de ${state.data.memberOf} : le catalogue t'est ouvert. Seul l'acheteur de la licence gère l'équipe.`)
      : t(`The agency licence is not on ${email}, and is no longer sold.`, `La Licence agence n'est pas sur ${email}, et n'est plus en vente.`)} addon={state.data.memberOf ? undefined : "team"} email={email} />;
  }
  const free = team.seats - team.members.length;
  return (
    <div className="mt-8 rounded-[28px] border border-white/10 bg-[#121214] p-6 md:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("Your team", "Ton équipe")}</h2>
        <p className="text-sm text-white/55">{t(`${team.members.length} of ${team.seats} seats used`, `${many(team.members.length, "place utilisée", "places utilisées")} sur ${team.seats}`)}</p>
      </div>
      <ul className="mt-4 divide-y divide-white/[0.07] rounded-2xl border border-white/[0.07]">
        <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
          <span className="min-w-0 truncate text-[#FAFAFA]">{email}</span>
          <span className="flex-none text-xs text-white/55">{t("You (buyer)", "Toi (acheteur)")}</span>
        </li>
        {team.members.map((m) => (
          <li key={m} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="min-w-0 truncate text-white/80">{m}</span>
            <button type="button" disabled={busy} onClick={() => change("team-remove", m)} className="flex-none rounded-full border border-white/12 px-3 py-1 text-xs font-semibold text-white/60 transition hover:border-red-400/40 hover:text-red-300 disabled:opacity-50">{t("Remove", "Retirer")}</button>
          </li>
        ))}
      </ul>
      {free > 0 && team.invitesLeft > 0 ? (
        <form onSubmit={(e) => { e.preventDefault(); if (member.trim()) change("team-add", member); }} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input value={member} onChange={(e) => setMember(e.target.value)} type="email" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder={t("teammate@agency.com", "collegue@agence.fr")} className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-[#0A0A0B] px-4 py-3 text-sm text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/35" />
          <button type="submit" disabled={busy} className="rounded-2xl bg-[#FAFAFA] px-6 py-3 text-sm font-bold text-[#0A0A0B] transition hover:bg-white disabled:opacity-60">{busy ? t("Adding…", "Ajout…") : t("Add", "Ajouter")}</button>
        </form>
      ) : (
        <p className="mt-5 text-sm text-white/55">{free > 0
          ? t("This licence has used all its invitations. Write to us to change a seat.", "Cette licence a utilisé toutes ses invitations. Écris-nous pour changer une place.")
          : t("All seats are taken. Remove someone to free one.", "Toutes les places sont prises. Retire quelqu'un pour en libérer une.")}</p>
      )}
      {error && <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-amber-300"><Icon name="alert" className="mt-0.5 h-3.5 w-3.5 flex-none" />{error}</p>}
      <p className="mt-5 text-xs leading-5 text-white/55">{t(`Each teammate opens movento.dev/account, enters their own email and chooses a password. A seat can be given to someone else ${many(team.invitesLeft, "more time", "more times")}.`, `Chaque membre ouvre movento.dev/account, entre son propre email et choisit son mot de passe. Une place peut encore être attribuée ${team.invitesLeft} fois.`)}</p>
    </div>
  );
}

function TeamPage() {
  return (
    <AddonPage title={t("Agency licence", "Licence agence")} lede={t("Your access for 5 people: you and 4 teammates.", "Ton accès pour 5 personnes : toi et 4 membres de ton équipe.")}>
      {(email) => <TeamContent email={email} />}
    </AddonPage>
  );
}

// The leads finder (api/_leads.js), for an email that bought it: a three-
// question form, then real businesses from OpenStreetMap, the ones with no
// website listed first, each with a message ready to send.
const LEAD_STATUS = {
  none: { label: t("No website listed", "Aucun site référencé"), tone: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" },
  social: { label: t("Social page only", "Réseaux sociaux seulement"), tone: "border-amber-400/40 bg-amber-400/10 text-amber-300" },
  site: { label: t("Already has a site", "A déjà un site"), tone: "border-white/15 bg-white/[0.04] text-white/55" },
};
// The first message, filled in for one business. Says only what is known:
// that no site was found, never that there is none.
const leadMessage = (lead, noun, city) => (lead.status === "site"
  ? `Bonjour,\n\nJe suis tombé sur ${lead.name} en cherchant ${noun} à ${city}. J'ai regardé votre site et j'ai une idée pour le moderniser : plus rapide, mieux adapté au téléphone, avec des animations qui donnent envie de vous contacter.\n\nJe crée des sites pour des entreprises comme la vôtre. Je peux vous préparer gratuitement une maquette de votre nouvelle page d'accueil. Est-ce que ça vous intéresse ?\n\nBonne journée,\n[Ton prénom]\n[Ton téléphone]`
  : `Bonjour,\n\nJe suis tombé sur ${lead.name} en cherchant ${noun} à ${city}. Je n'ai pas trouvé de site internet à votre nom, et c'est dommage : la plupart de vos clients vous cherchent d'abord sur leur téléphone.\n\nJe crée des sites modernes pour des entreprises comme la vôtre. Je peux vous préparer gratuitement une maquette de votre page d'accueil, pour vous montrer ce que ça donnerait. Est-ce que ça vous intéresse ?\n\nBonne journée,\n[Ton prénom]\n[Ton téléphone]`);

function LeadsContent({ email }) {
  const [form, loadForm] = useAddons(email, "leads-form");
  const [trade, setTrade] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("France");
  const [onlyNoSite, setOnlyNoSite] = useState(true);
  const [search, setSearch] = useState({ loading: false, error: "", data: null });
  const [history, setHistory] = useState([]);
  const [left, setLeft] = useState(null);
  const [copied, setCopied] = useState("");
  useEffect(() => { loadForm().then((d) => { if (d) { setHistory(d.history || []); setLeft(d.left); } }); }, [loadForm]);

  const run = async (params) => {
    setSearch({ loading: true, error: "", data: null });
    try {
      const r = await fetch(`${API_BASE_URL}/api/addons`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, action: "leads", ...params }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(apiError(d, t("The search did not work. Try again in a minute.", "La recherche n'a pas abouti. Réessaie dans une minute.")));
      setSearch({ loading: false, error: "", data: d });
      setHistory(d.history || []);
      setLeft(d.left);
      track("leads_search", { trade: params.trade, found: d.counts?.total || 0 });
    } catch (err) {
      setSearch({ loading: false, error: err.message, data: null });
    }
  };
  const submit = (e) => {
    e.preventDefault();
    if (trade && city.trim()) run({ trade, city: city.trim(), country, onlyNoSite });
  };
  const reopen = (h) => {
    setTrade(h.trade); setCity(h.city); setCountry(h.country);
    run({ trade: h.trade, city: h.city, country: h.country, onlyNoSite });
  };

  if (form.loading && !form.data) return <p className="mt-8 text-sm text-white/50">{t("Loading…", "Chargement…")}</p>;
  if (!form.data) {
    return <AddonMissing message={form.status === 403
      ? t(`The leads finder is not on ${email}. You can add it from your account.`, `L'option « On trouve tes clients » n'est pas sur ${email}. Tu peux l'ajouter depuis ton compte.`)
      : form.error} addon={form.status === 403 ? "leads" : undefined} email={email} />;
  }
  const trades = form.data.trades || [];
  const tradeLabel = (id) => { const tr = trades.find((x) => x.id === id); return tr ? t(tr.labelEn, tr.label) : id; };
  const data = search.data;
  const copy = async (key, text) => {
    if (await copyTextToClipboard(text)) { setCopied(key); setTimeout(() => setCopied(""), 1600); track("lead_message_copied"); }
  };
  const exportCsv = () => {
    const cell = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
    const rows = [["Nom", "Statut", "Téléphone", "Email", "Site", "Réseaux", "Adresse", "Carte"], ...data.leads.map((l) => [l.name, LEAD_STATUS[l.status]?.label, l.phone, l.email, l.website, l.social, l.address, l.map])];
    // Semicolons and a BOM: what a French Excel opens without a wizard.
    const url = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `prospects-${data.trade.id}-${data.place.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    track("leads_exported");
  };
  const field = "w-full rounded-2xl border border-white/10 bg-[#0A0A0B] px-4 py-3 text-sm text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/35";

  return (
    <div className="mt-8">
      <form onSubmit={submit} className="rounded-[28px] border border-white/10 bg-[#121214] p-6 md:p-7">
        <div className="grid gap-5 md:grid-cols-2">
          <label className="block md:col-span-2">
            <span className="text-sm font-semibold text-[#FAFAFA]">{t("1. Which businesses do you want to reach?", "1. Quel type de commerce veux-tu démarcher ?")}</span>
            <select value={trade} onChange={(e) => setTrade(e.target.value)} required className={`${field} mt-2`}>
              <option value="">{t("Pick a trade…", "Choisis un métier…")}</option>
              {trades.map((tr) => <option key={tr.id} value={tr.id}>{t(tr.labelEn, tr.label)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-[#FAFAFA]">{t("2. In which city?", "2. Dans quelle ville ?")}</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} required maxLength={80} placeholder={t("e.g. Lyon", "ex. Lyon")} className={`${field} mt-2`} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-[#FAFAFA]">{t("Country", "Pays")}</span>
            <select value={country} onChange={(e) => setCountry(e.target.value)} className={`${field} mt-2`}>
              {(form.data.countries || ["France"]).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <fieldset className="md:col-span-2">
            <legend className="text-sm font-semibold text-[#FAFAFA]">{t("3. Which ones do you want?", "3. Lesquelles veux-tu ?")}</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {[[true, t("Without a website listed", "Sans site web référencé"), t("The easiest to convince.", "Les plus faciles à convaincre.")], [false, t("All of them", "Toutes"), t("Including those to redesign.", "Y compris les sites à refaire.")]].map(([value, label, hint]) => (
                <label key={String(value)} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition ${onlyNoSite === value ? "border-emerald-400/50 bg-emerald-400/[0.07]" : "border-white/12 hover:border-white/30"}`}>
                  <input type="radio" name="which" checked={onlyNoSite === value} onChange={() => setOnlyNoSite(value)} className="mt-1 h-4 w-4 flex-none accent-emerald-400" />
                  <span><span className="block text-sm font-semibold text-[#FAFAFA]">{label}</span><span className="block text-xs text-white/50">{hint}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={search.loading} className="rounded-full bg-[#FAFAFA] px-6 py-3 text-sm font-bold text-[#0A0A0B] transition hover:bg-white disabled:opacity-60">{search.loading ? t("Searching…", "Recherche en cours…") : t("Find my prospects", "Trouver mes prospects")}</button>
          {left !== null && <span className="text-xs text-white/55">{t(`${left} new searches left today`, `${many(left, "nouvelle recherche possible", "nouvelles recherches possibles")} aujourd'hui`)}</span>}
        </div>
        {search.loading && <p className="mt-4 text-xs leading-5 text-white/50">{t("Reading the map of the city. It can take up to a minute.", "Lecture de la carte de la ville. Ça peut prendre jusqu'à une minute.")}</p>}
        {search.error && <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-amber-300"><Icon name="alert" className="mt-0.5 h-3.5 w-3.5 flex-none" />{search.error}</p>}
      </form>

      {history.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-white/55">{t("Past searches:", "Recherches précédentes :")}</span>
          {history.map((h) => (
            <button key={`${h.trade}-${h.city}-${h.country}`} type="button" disabled={search.loading} onClick={() => reopen(h)} className="rounded-full border border-white/12 px-3 py-1.5 text-xs font-semibold text-white/65 transition hover:border-white/30 hover:text-[#FAFAFA] disabled:opacity-50">{tradeLabel(h.trade)} · {h.city}</button>
          ))}
        </div>
      )}

      {data && (
        <div className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{t(`${data.leads.length} prospects in ${data.place.name}`, `${data.leads.length} prospects à ${data.place.name}`)}</h2>
              <p className="mt-1 text-sm text-white/55">{t(`${data.counts.total} businesses found: ${data.counts.none} with no website listed, ${data.counts.social} with a social page only, ${data.counts.site} with a site.`, `${data.counts.total} entreprises trouvées : ${data.counts.none} sans site référencé, ${data.counts.social} avec seulement une page sur les réseaux, ${data.counts.site} avec un site.`)}{data.more > 0 ? t(` Showing the first ${data.leads.length}.`, ` Les ${data.leads.length} premières sont affichées.`) : ""}</p>
            </div>
            {data.leads.length > 0 && <button type="button" onClick={exportCsv} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/75 transition hover:border-white/35 hover:text-[#FAFAFA]"><Icon name="download" className="h-3.5 w-3.5" /> {t("Export as CSV", "Exporter en CSV")}</button>}
          </div>
          <p className="mt-4 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-xs leading-5 text-amber-200/90">{t("Check each business before writing: “no website listed” means none is recorded on the map, not that none exists. Introduce yourself, write to the business, and stop if asked to.", "Vérifie chaque fiche avant d'écrire : « aucun site référencé » veut dire qu'aucun site n'est enregistré sur la carte, pas qu'il n'en existe pas. Présente-toi, écris à l'entreprise, et arrête si on te le demande.")}</p>
          {data.leads.length === 0 && <p className="mt-6 text-sm text-white/55">{t("Nothing matches. Try “All of them”, a larger city nearby or another trade.", "Aucune entreprise ne correspond. Essaie « Toutes », une ville voisine plus grande ou un autre métier.")}</p>}
          <ul className="mt-5 space-y-3">
            {data.leads.map((lead) => {
              const q = encodeURIComponent(`${lead.name} ${data.place.name}`);
              return (
                <li key={lead.id} className="rounded-[22px] border border-white/10 bg-[#121214] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#FAFAFA]">{lead.name}</h3>
                      {lead.address && <p className="mt-0.5 text-xs text-white/50">{lead.address}</p>}
                    </div>
                    <span className={`flex-none rounded-full border px-2.5 py-1 text-[11px] font-semibold ${LEAD_STATUS[lead.status]?.tone}`}>{LEAD_STATUS[lead.status]?.label}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
                    {lead.phone && <a href={`tel:${lead.phone.replace(/[^+\d]/g, "")}`} className="text-white/80 underline decoration-white/25 underline-offset-4 hover:text-white">{lead.phone}</a>}
                    {lead.email && <a href={`mailto:${lead.email}`} className="text-white/80 underline decoration-white/25 underline-offset-4 hover:text-white">{lead.email}</a>}
                    {lead.website && <a href={lead.website} target="_blank" rel="noopener noreferrer" className="text-white/80 underline decoration-white/25 underline-offset-4 hover:text-white">{t("Website", "Site web")}</a>}
                    {lead.social && <a href={lead.social} target="_blank" rel="noopener noreferrer" className="text-white/80 underline decoration-white/25 underline-offset-4 hover:text-white">{t("Social page", "Page réseaux")}</a>}
                    {!lead.phone && !lead.email && <span className="text-white/55">{t("No contact details on the map", "Pas de coordonnées sur la carte")}</span>}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={() => copy(lead.id, leadMessage(lead, data.trade.noun, data.place.name))} className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${copied === lead.id ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-white/15 text-white/75 hover:border-white/35 hover:text-[#FAFAFA]"}`}>
                      <Icon name={copied === lead.id ? "check" : "copy"} className="h-3.5 w-3.5" /> {copied === lead.id ? t("Message copied", "Message copié") : t("Copy the message", "Copier le message")}
                    </button>
                    <a href={`https://www.google.com/search?q=${q}`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white/75 transition hover:border-white/35 hover:text-[#FAFAFA]">{t("Check on Google", "Vérifier sur Google")}</a>
                    {lead.map && <a href={lead.map} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white/75 transition hover:border-white/35 hover:text-[#FAFAFA]">{t("See on the map", "Voir sur la carte")}</a>}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-6 text-xs text-white/55">{t("Data © OpenStreetMap contributors (ODbL).", "Données © les contributeurs d'OpenStreetMap (ODbL).")}</p>
        </div>
      )}
    </div>
  );
}

function LeadsPage() {
  return (
    <AddonPage title={t("We find your clients", "On trouve tes clients")} lede={t("Three questions, and you get real local businesses to contact, the ones without a website first.", "Trois questions, et tu reçois de vraies entreprises locales à démarcher, celles sans site web en premier.")}>
      {(email) => <LeadsContent email={email} />}
    </AddonPage>
  );
}

function EbookCard({ className = "" }) {
  return (
    <div className={`rounded-[24px] bg-[#101012] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-7 ${className}`}>
      <div>
        <h2 className="text-[19px] font-semibold tracking-[-0.025em] text-[#FAFAFA]">{t("Your bonus ebook", "Ton ebook offert")}</h2>
        <p className="mt-1.5 text-[14.5px] leading-[1.5] text-white/55">{t("Build your site, sell it, find clients and manage it all, from A to Z.", "Créer ton site, le vendre, trouver des clients et tout gérer, de A à Z.")}</p>
      </div>
      <a href={EBOOK_URL} target="_blank" rel="noopener noreferrer" onClick={() => track("ebook_opened", { ...refProps() })} className="mt-5 flex h-11 flex-none items-center justify-center rounded-full px-5 text-[15px] font-semibold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] transition hover:bg-white hover:text-black sm:mt-0">{t("Download it", "Le télécharger")}</a>
    </div>
  );
}

// The site's top bar: one full-width strip, the logo and the catalogue's own
// sections on the left (Prompts, Backgrounds, TikTok), the account side on
// the right (pricing, subscription, language, search, the call to action).
// `query`/`setQuery` make the search filter the page live; without them the
// search sends the visitor to the gallery with ?q= set.
const NAV_PRIMARY = () => [
  { href: "/prompts", label: "Prompts", match: (p) => p === "/" || p === "/prompts" || p.startsWith("/prompt/") },
  { href: "/vote", label: t("Vote", "Vote") },
  { href: "/backgrounds", label: "Backgrounds" },
  { href: "/tiktok", label: "TikTok" },
  { wide: "max-xl:hidden", href: "/prompt-sur-mesure", label: t("Made to order", "Sur mesure") },
];
const NAV_SECONDARY = () => [
  { href: "/pricing", label: t("Pricing", "Tarifs") },
  { href: "/account", label: t("My account", "Mon compte") },
];

// The marks of the tools the prompts are written for (24 × 24, one path
// each): Lovable, Cursor, Claude, v0 and Shopify are their own marks, from the
// open icon sets (Simple Icons, CC0; LobeHub Icons, MIT); Bolt carries the
// lightning of StackBlitz, its publisher, the open sets having no Bolt mark.
// Shown to say which tools a prompt works with, nothing more.
const TOOL_LOGOS = [
  { name: "Lovable", d: "M7.082 0c3.91 0 7.081 3.179 7.081 7.1v2.7h2.357c3.91 0 7.082 3.178 7.082 7.1 0 3.923-3.17 7.1-7.082 7.1H0V7.1C0 3.18 3.17 0 7.082 0z" },
  { name: "Cursor", d: "M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23" },
  { name: "Claude", d: "m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z" },
  { name: "v0", d: "M14.066 6.028v2.22h5.729q.075-.001.148.005l-5.853 5.752a2 2 0 0 1-.024-.309V8.247h-2.353v5.45c0 2.322 1.935 4.222 4.258 4.222h5.675v-2.22h-5.675q-.03 0-.059-.003l5.729-5.629q.006.082.006.166v5.465H24v-5.465a4.204 4.204 0 0 0-4.205-4.205zM0 8.245l8.28 9.266c.839.94 2.396.346 2.396-.914V8.245H8.19v5.44l-4.86-5.44Z" },
  { name: "Bolt", d: "M10.797 14.182H3.635L16.728 0l-3.525 9.818h7.162L7.272 24l3.524-9.818Z" },
  { name: "Shopify", d: "M15.337 23.979l7.216-1.561s-2.604-17.613-2.625-17.73c-.018-.116-.114-.192-.211-.192s-1.929-.136-1.929-.136-1.275-1.274-1.439-1.411c-.045-.037-.075-.057-.121-.074l-.914 21.104h.023zM11.71 11.305s-.81-.424-1.774-.424c-1.447 0-1.504.906-1.504 1.141 0 1.232 3.24 1.715 3.24 4.629 0 2.295-1.44 3.76-3.406 3.76-2.354 0-3.54-1.465-3.54-1.465l.646-2.086s1.245 1.066 2.28 1.066c.675 0 .975-.545.975-.932 0-1.619-2.654-1.694-2.654-4.359-.034-2.237 1.571-4.416 4.827-4.416 1.257 0 1.875.361 1.875.361l-.945 2.715-.02.01zM11.17.83c.136 0 .271.038.405.135-.984.465-2.064 1.639-2.508 3.992-.656.213-1.293.405-1.889.578C7.697 3.75 8.951.84 11.17.84V.83zm1.235 2.949v.135c-.754.232-1.583.484-2.394.736.466-1.777 1.333-2.645 2.085-2.971.193.501.309 1.176.309 2.1zm.539-2.234c.694.074 1.141.867 1.429 1.755-.349.114-.735.231-1.158.366v-.252c0-.752-.096-1.371-.271-1.871v.002zm2.992 1.289c-.02 0-.06.021-.078.021s-.289.075-.714.21c-.423-1.233-1.176-2.37-2.508-2.37h-.115C12.135.209 11.669 0 11.265 0 8.159 0 6.675 3.877 6.21 5.846c-1.194.365-2.063.636-2.16.674-.675.213-.694.232-.772.87-.075.462-1.83 14.063-1.83 14.063L15.009 24l.927-21.166z" },
];

// The landing hero, kept minimal: a title in two tones, one line, the button
// to the gallery and a quiet link to the guided start. Nothing else: the
// gallery right under it shows what is sold.
// A new prompt is published every day at this hour, Paris time.
const DROP_HOUR_PARIS = 19;
const parisSecondsOfDay = (ms) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map((x) => [x.type, Number(x.value)]));
  return p.hour * 3600 + p.minute * 60 + p.second;
};
// The next drop, as an instant: today's 19:00 in Paris, or tomorrow's once it
// has passed, wherever the visitor's own clock is set.
function nextDropAt(now = Date.now()) {
  const base = Math.floor(now / 1000) * 1000;
  const wait = (DROP_HOUR_PARIS * 3600 - parisSecondsOfDay(base) + 86400) % 86400 || 86400;
  const at = base + wait * 1000;
  // A clock change in between moves Paris by an hour: land on 19:00 all the same.
  return at - (parisSecondsOfDay(at) - DROP_HOUR_PARIS * 3600) * 1000;
}
// The time left before the next drop, a second at a time. At zero it starts
// again for the next day's.
function useNextDrop() {
  const [at, setAt] = useState(() => nextDropAt());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => {
      const t0 = Date.now();
      setNow(t0);
      setAt((current) => (t0 >= current ? nextDropAt(t0) : current));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  const total = Math.max(0, Math.ceil((at - now) / 1000));
  return { h: pad2(Math.floor(total / 3600)), m: pad2(Math.floor((total % 3600) / 60)), s: pad2(total % 60) };
}
const DropDot = () => (
  <span aria-hidden="true" className="relative flex h-2 w-2 flex-none">
    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70 motion-reduce:hidden" />
    <span className="relative h-2 w-2 rounded-full bg-emerald-400" />
  </span>
);
// The countdown, floating under the bar on every page: it stays on screen at
// the top of the home page, down the gallery and across the site.
const NO_DROP_OVERLAY = new Set(["/vote", "/commencer", "/success", "/admin", "/subscription", "/cgv", "/remboursement", "/confidentialite", "/mentions-legales"]);
function NextDropOverlay({ path }) {
  const { h, m, s } = useNextDrop();
  // Shown at the top of the page only: once the reader scrolls it fades out,
  // so it never sits over the gallery or the plans. Back when they return.
  const [away, setAway] = useState(false);
  useEffect(() => {
    const onScroll = () => setAway(window.scrollY > 140);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (NO_DROP_OVERLAY.has(path)) return null;
  const tile = "grid h-[24px] min-w-[28px] place-items-center rounded-[7px] bg-white/[0.06] px-1 font-mono text-[12.5px] font-medium tabular-nums leading-none text-[#FAFAFA] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:h-[26px] sm:min-w-[30px] sm:text-[13px]";
  const colon = <span aria-hidden="true" className="font-mono text-[12px] text-white/55">:</span>;
  return (
    <div aria-hidden={away || undefined} className={`pointer-events-none fixed inset-x-0 top-[78px] z-30 flex justify-center px-3 transition-[opacity,transform] duration-300 ease-out ${away ? "-translate-y-2 opacity-0" : "opacity-100"}`}>
      <motion.a href="/#prompts" data-next-drop onClick={() => track("next_drop_clicked")} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }} tabIndex={away ? -1 : undefined} className="pointer-events-auto rounded-full bg-[#0b0b0c]/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),0_16px_40px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18),0_16px_40px_-18px_rgba(0,0,0,0.9)]">
        <span className="flex items-center gap-2.5 rounded-full py-[5px] pl-3.5 pr-[6px] sm:gap-3 sm:pl-4">
          <DropDot />
          {/* One line at any width: the short form on a narrow phone. */}
          <span className="whitespace-nowrap text-[13px] text-white/60">{t("New prompts", "Nouveaux prompts")}<span className="hidden min-[400px]:inline"> {t("in", "dans")}</span></span>
          <span role="timer" className="flex items-center gap-1">
            <span className={tile}>{h}</span>{colon}<span className={tile}>{m}</span>{colon}<span className={tile}>{s}</span>
          </span>
          <span className="hidden pr-2 text-[12px] text-white/55 md:inline">{t("every day at 7 pm, Paris time", "chaque jour à 19 h")}</span>
        </span>
      </motion.a>
    </div>
  );
}

function LandingHero() {
  // Framed like a product shot: a dark panel with a soft light, film grain and
  // a faded blueprint grid, hairlines running off its edges across the page.
  const rise = (delay) => ({ initial: { opacity: 0, y: 14, filter: "blur(6px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] } });
  const node = "mv-node";
  return (
    <header data-hero className="relative z-10 mx-auto max-w-[1320px] px-3 pt-1 sm:px-5">
      <div className="relative">
        <span aria-hidden="true" className="mv-hairline top-0" />
        <span aria-hidden="true" className="mv-hairline bottom-0" />
        <span aria-hidden="true" className={`${node} -left-[3px] -top-[3px]`} />
        <span aria-hidden="true" className={`${node} -right-[3px] -top-[3px]`} />
        <span aria-hidden="true" className={`${node} -bottom-[3px] -left-[3px]`} />
        <span aria-hidden="true" className={`${node} -bottom-[3px] -right-[3px]`} />
        <div className="mv-hero-frame flex flex-col items-center px-5 pb-8 pt-12 text-center sm:px-10 sm:pb-9 sm:pt-[72px]">
          <ChromeRibbons />
          <div aria-hidden="true" className="mv-hero-scrim" />
          <div className="hidden sm:block"><motion.span {...rise(0)} className="mv-eyebrow"><DropDot /> {t(`${availablePrompts.length} prompts · new ones every day`, `${availablePrompts.length} prompts · des nouveaux chaque jour`)}</motion.span></div>
          <motion.h1 {...rise(0.08)} className="max-w-[16ch] text-[clamp(2.5rem,7vw,5.6rem)] sm:mt-7 font-[380] leading-[0.98] tracking-[-0.055em] text-[#FAFAFA]">
            {t("Premium websites,", "Des sites premium,")} <span className="text-white/60">{t("built with AI.", "créés avec l'IA.")}</span>
          </motion.h1>
          <motion.p {...rise(0.16)} className="mt-6 max-w-[34rem] text-[16px] leading-7 text-white/75 sm:text-[17.5px]">
            {t("Copy a prompt, paste it into Claude, Cursor or Lovable, and get an animated site nobody else has.", "Copie un prompt, colle-le dans Claude, Cursor ou Lovable, et obtiens un site animé que personne d'autre n'a.")}
          </motion.p>
          <motion.div {...rise(0.24)} className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            {/* One door: the prompts. */}
            <a href="#prompts" onClick={() => track("hero_cta_gallery")} data-hero-prompts className="mv-door group">
              <span className="mv-door-word">{t("See the prompts", "Voir les prompts")}</span>
              <span className="mv-door-arrow"><Icon name="arrow" className="h-[18px] w-[18px]" /></span>
            </a>
          </motion.div>
          {/* The tools the prompts are written for. */}
          <motion.div {...rise(0.4)} className="mt-12 w-full border-t border-white/[0.07] pt-6 sm:mt-14">
            <p className="text-[13px] text-white/65">{t("Works with", "Fonctionne avec")}</p>
            <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-11">
              {TOOL_LOGOS.map((tool) => (
                <li key={tool.name} className="flex items-center gap-2 text-white/70 transition duration-300 hover:text-white/80">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px]" fill="currentColor" fillRule="evenodd"><path d={tool.d} /></svg>
                  <span className="text-[14.5px] font-medium tracking-[-0.01em]">{tool.name}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </header>
  );
}

// /commencer — a short guided start, one question a screen, in the manner of
// a good onboarding: a thin progress line, the question in two tones, big
// answers that move on by themselves, each screen arriving out of a blur.
// Nothing is sent anywhere: the answers only shape the last screen (which
// designs to open first, what the plan says) and the events counted.
const QUIZ_GOALS = () => [
  { id: "clients", icon: "zap", label: t("For clients", "Pour des clients"), hint: t("You want to sell sites as a freelancer", "Tu veux vendre des sites en freelance"), plan: t("sell your first site", "vendre ton premier site") },
  { id: "agency", icon: "users", label: t("For my agency", "Pour mon agence"), hint: t("You already deliver projects", "Tu livres déjà des projets"), plan: t("deliver more, faster", "livrer plus, plus vite") },
  { id: "self", icon: "sparkles", label: t("For my own projects", "Pour mes projets"), hint: t("Your brand, your product, your portfolio", "Ta marque, ton produit, ton portfolio"), plan: t("launch your own site", "lancer ton propre site") },
  { id: "learn", icon: "search", label: t("I'm exploring", "Je découvre"), hint: t("You want to see what AI can build", "Tu veux voir ce que l'IA sait faire"), plan: t("build your first site with AI", "créer ton premier site avec l'IA") },
];
const QUIZ_LEVELS = () => [
  { id: "none", icon: "gift", label: t("Not at all", "Pas du tout"), hint: t("You have never written a line", "Tu n'as jamais écrit une ligne") },
  { id: "some", icon: "layers", label: t("A little", "Un peu"), hint: t("You tinker with HTML or no-code", "Tu bidouilles du HTML ou du no-code") },
  { id: "dev", icon: "code", label: t("Yes", "Oui"), hint: t("You are a developer", "Tu es développeur") },
];
// The types of site the fourth question offers, named by who the site is for:
// local businesses first, since that is who most buyers build for. Each type
// is shown with a real design of the catalogue:
//   - "businesses" takes the newest entry whose title or tags name a local
//     business (`words`), so a new restaurant, salon or practice prompt
//     appears here by itself as soon as its tags say so;
//   - the others take the newest pinned entry of their `category`.
// `client` is how the plan names whose site it is ("le commerce de ton
// client"), article included so the sentence agrees in French.
const QUIZ_TYPES = () => [
  { id: "business", label: t("For local businesses", "Pour les commerces"), hint: t("Restaurants, salons, practices, hotels", "Restaurants, salons, cabinets, hôtels"), client: t("your client's business", "le commerce de ton client"),
    // Tried in this order, so a restaurant stands for the type before a salon,
    // a practice or a hotel does.
    words: [
      /restaurant|pizz|caf[eé]|coffee|bistro|brasserie|bakery|boulang|burger|sushi/i,
      /beauty|beaut[eé]|salon|barber|coiff|hair|nail|spa\b|wellness|tattoo|tatou/i,
      /dental|dentist|clinic|doctor|kin[eé]|plumb|garage|lawyer|avocat|artisan|\bcoach\b|\bgym\b|fitness|immobil|real estate/i,
      /\bh[oô]tel\b|\btravel\b|voyage|resort/i,
    ] },
  { id: "shop", label: t("For online shops", "Pour les boutiques en ligne"), hint: t("Brands and product pages", "Marques et pages produit"), client: t("your client's shop", "la boutique de ton client"), category: "E-commerce" },
  { id: "portfolio", label: t("For freelancers", "Pour les indépendants"), hint: t("Portfolios, photographers, creatives", "Portfolios, photographes, créatifs"), client: t("your client", "ton client"), category: "Portfolio" },
  { id: "saas", label: t("For startups", "Pour les startups"), hint: t("SaaS, apps, AI tools", "SaaS, applis, outils IA"), client: t("your client's product", "le produit de ton client"), category: "SaaS" },
  { id: "agency", label: t("For agencies", "Pour les agences"), hint: t("Agencies and creative studios", "Agences et studios créatifs"), client: t("your client's agency", "l'agence de ton client"), category: "Agency" },
  { id: "brand", label: t("For brands", "Pour les marques"), hint: t("Launches and campaign pages", "Lancements et pages de campagne"), client: t("your client's brand", "la marque de ton client"), category: "Landing Page" },
];
const QUIZ_SITE_PRICE = 900;
// A business design is a whole site, never an app screen or a single block,
// and is not looked for among the SaaS entries that merely share a word.
const QUIZ_BUSINESS_CATEGORIES = new Set(["Landing Page", "E-commerce", "Agency", "Portfolio", "Hero Section"]);
// Every design of the catalogue that fits a type, in the order the quiz
// shows them: for the business type, restaurants first, then salons,
// practices and hotels; for the others, the pinned entries of the category
// first. Within each group, a playing clip before a still, newest first.
function quizMatches(type) {
  if (!type) return [];
  const usable = (p) => isPromptAvailable(p) && !p.onlyFor && (isVideoPreview(p.preview) || isImagePreview(p.preview));
  const byMotion = (list) => [...list.filter((p) => isVideoPreview(p.preview)), ...list.filter((p) => !isVideoPreview(p.preview))];
  const groups = type.words
    ? type.words.map((words) => prompts.filter((p) => usable(p) && QUIZ_BUSINESS_CATEGORIES.has(p.category) && words.test(`${p.title} ${(p.tags || []).join(" ")}`)))
    : [prompts.filter((p) => usable(p) && p.category === type.category && p.pinned), prompts.filter((p) => usable(p) && p.category === type.category && !p.pinned)];
  const seen = new Set();
  return groups.flatMap(byMotion).filter((p) => (seen.has(p.file) ? false : seen.add(p.file)));
}
const quizSample = (type) => quizMatches(type)[0];
// The design's preview at any size: the clip playing, or the still.
function QuizPreview({ item, className = "" }) {
  return (
    <span className={`relative block overflow-hidden bg-gradient-to-br ${item?.gradient || "from-white/20 to-white/5"} ${className}`}>
      {item && (isVideoPreview(item.preview)
        ? <video src={item.preview} muted loop playsInline autoPlay preload="metadata" disablePictureInPicture className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
        : <img src={item.preview} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />)}
    </span>
  );
}

// The goal's range, in euros a month, and the number of sites it takes.
const QUIZ_INCOME_MIN = 500;
const QUIZ_INCOME_MAX = 10000;
const quizSitesFor = (income) => Math.max(1, Math.ceil(income / QUIZ_SITE_PRICE));

// The commitment at the end of the questions: a fingerprint to hold, like a
// phone's Touch ID. Holding fills it from the bottom; letting go early
// empties it again. Space or Enter held works the same way.
const COMMIT_HOLD_MS = 1400;
function QuizCommit({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const holding = useRef(false);
  const frame = useRef(0);
  const value = useRef(0);
  const last = useRef(0);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const loop = (now) => {
    const dt = last.current ? now - last.current : 16;
    last.current = now;
    // Fills at the hold's pace, drains three times faster when released.
    value.current = Math.min(1, Math.max(0, value.current + (holding.current ? dt / COMMIT_HOLD_MS : -dt / (COMMIT_HOLD_MS / 3))));
    setProgress(value.current);
    if (value.current >= 1) {
      holding.current = false;
      setDone(true);
      try { navigator.vibrate?.(40); } catch { /* no vibration here */ }
      setTimeout(onDone, reduced ? 200 : 900);
      return;
    }
    if (holding.current || value.current > 0) frame.current = requestAnimationFrame(loop);
    else last.current = 0;
  };
  const press = (e) => {
    if (done) return;
    e?.preventDefault?.();
    holding.current = true;
    last.current = 0;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(loop);
  };
  const release = () => { holding.current = false; };
  const r = 58;
  const c = 2 * Math.PI * r;
  const print = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-[64px] w-[64px]">
      <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" /><path d="M14 13.12c0 2.38 0 6.38-1 8.88" /><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" /><path d="M2 12a10 10 0 0 1 18-6" /><path d="M2 16h.01" /><path d="M21.8 16c.2-2 .131-5.354 0-6" /><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" /><path d="M8.65 22c.21-.66.45-1.32.57-2" /><path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
    </svg>
  );
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.18 }} className="mt-8 flex flex-col items-center text-center">
      <button
        type="button"
        data-commit
        aria-label={t("Hold to commit to giving it everything to reach your goal", "Maintiens pour t'engager à te donner à fond pour atteindre ton objectif")}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); press(e); }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) press(e); }}
        onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") release(); }}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative grid h-[148px] w-[148px] touch-none select-none place-items-center rounded-full transition-transform duration-200 [-webkit-touch-callout:none] ${progress > 0 && !done ? "scale-[0.96]" : ""}`}
        style={{ WebkitTapHighlightColor: "transparent" }}
      >
        <span aria-hidden="true" className={`absolute inset-3 rounded-full transition-colors duration-500 ${done ? "bg-emerald-400/15" : "bg-white/[0.04]"} shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]`} />
        <span aria-hidden="true" className="absolute inset-0 rounded-full blur-2xl transition-opacity duration-300" style={{ opacity: done ? 0.55 : progress * 0.5, background: done ? "radial-gradient(closest-side,rgba(52,211,153,0.6),transparent)" : "radial-gradient(closest-side,rgba(194,91,245,0.6),transparent)" }} />
        <svg viewBox="0 0 132 132" aria-hidden="true" className="absolute inset-0 h-full w-full -rotate-90">
          <circle cx="66" cy="66" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
          <circle cx="66" cy="66" r={r} fill="none" stroke={done ? "#34d399" : "url(#commit-ring)"} strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - progress)} />
          <defs><linearGradient id="commit-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF6A7D" /><stop offset="0.5" stopColor="#C25BF5" /><stop offset="1" stopColor="#7C8CFF" /></linearGradient></defs>
        </svg>
        <span aria-hidden="true" className="relative grid place-items-center">
          <span className="text-white/55">{print}</span>
          {/* The same print in colour, revealed from the bottom as it fills. */}
          <span className={`absolute inset-0 grid place-items-center ${done ? "text-emerald-300" : "text-[#d9a6ff]"}`} style={{ clipPath: `inset(${(1 - progress) * 100}% 0 0 0)` }}>{print}</span>
          {done && <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }} className="absolute -bottom-2 -right-3 grid h-8 w-8 place-items-center rounded-full bg-emerald-400 text-[#04150d] shadow-[0_8px_24px_-6px_rgba(52,211,153,0.8)]"><Icon name="tick" className="h-4 w-4" /></motion.span>}
        </span>
      </button>
      <p className="mt-6 max-w-xs text-[15.5px] font-semibold leading-6 tracking-[-0.01em] text-white">
        {done ? t("Commitment made. Let's go.", "Engagement pris. C'est parti.") : t("I commit to giving it everything to reach my goal.", "Je m'engage à me donner à fond pour atteindre mon objectif.")}
      </p>
      <p className="mt-2 text-[13px] text-white/55" aria-live="polite">{done ? "" : progress > 0 ? t("Keep holding…", "Garde le doigt…") : t("Hold your finger on the print", "Maintiens ton doigt sur l'empreinte")}</p>
    </motion.div>
  );
}

// The entrance is framer-motion's, which writes the transform frame by frame.
// The CSS transition is therefore limited to the colours: Tailwind's plain
// `transition` also covers transform and opacity, smooths each of those writes
// a second time, and the answer trails in after the title has settled.
function QuizOption({ selected, onClick, icon, media, label, hint, index }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.08 + index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      aria-pressed={selected}
      className={`group flex w-full items-center gap-4 rounded-2xl p-3.5 text-left transition-[background-color,box-shadow] duration-200 ${selected ? "bg-white/[0.08] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.9)]" : "bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"}`}
    >
      {media || <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-white/[0.06] text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"><Icon name={icon} className="h-[18px] w-[18px]" /></span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold tracking-[-0.01em] text-[#FAFAFA]">{label}</span>
        {hint && <span className="mt-0.5 block text-[13px] text-white/55">{hint}</span>}
      </span>
      <span className={`grid h-6 w-6 flex-none place-items-center rounded-full transition ${selected ? "bg-white text-black" : "text-transparent shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.2)]"}`}><Icon name="tick" className="h-3.5 w-3.5" /></span>
    </motion.button>
  );
}

// The screen between the questions and the plan: a ring filling up while the
// lines of the plan are ticked one by one. It takes three seconds on purpose:
// the plan reads as made for the visitor, which it is.
function QuizLoader({ onDone }) {
  const [pct, setPct] = useState(0);
  const lines = [t("Your goal", "Ton objectif"), t("Your level", "Ton niveau"), t("Your tool", "Ton outil"), t("The designs that fit you", "Les designs qui te correspondent"), t("The plan for you", "Ta formule")];
  useEffect(() => {
    const started = performance.now();
    const total = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 600 : 3200;
    let frame = 0;
    const tick = (now) => {
      const p = Math.min(1, (now - started) / total);
      // Eased, so it starts briskly and settles at the end.
      setPct(Math.round((1 - Math.pow(1 - p, 2.2)) * 100));
      if (p < 1) frame = requestAnimationFrame(tick);
      else setTimeout(onDone, 350);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="mt-10 flex flex-col items-center">
      <div className="relative grid h-36 w-36 place-items-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
          <circle cx="60" cy="60" r={r} fill="none" stroke="url(#quiz-ring)" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
          <defs><linearGradient id="quiz-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF6A7D" /><stop offset="0.5" stopColor="#C25BF5" /><stop offset="1" stopColor="#7C8CFF" /></linearGradient></defs>
        </svg>
        <span className="text-[34px] font-semibold tracking-[-0.04em] tabular-nums text-[#FAFAFA]">{pct}<span className="text-lg text-white/55">%</span></span>
      </div>
      <ul className="mt-9 space-y-3">
        {lines.map((line, i) => {
          const done = pct >= (i + 1) * 20;
          const active = !done && pct >= i * 20;
          return (
            <li key={line} className={`flex items-center gap-3 text-[15px] transition duration-300 ${done ? "text-white/85" : active ? "text-white/60" : "text-white/55"}`}>
              <span className={`grid h-5 w-5 flex-none place-items-center rounded-full transition duration-300 ${done ? "bg-emerald-400 text-[#04150d]" : active ? "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.45)]" : "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.14)]"}`}>
                {done ? <Icon name="tick" className="h-3 w-3" /> : active ? <span className="h-2.5 w-2.5 animate-spin rounded-full border-[1.5px] border-white/20 border-t-white/80" /> : null}
              </span>
              {line}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StartQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ goal: "", level: "", tool: "", type: "", income: 2700 });
  // The five questions and the commitment; the loader and the plan are not
  // counted.
  const QUESTIONS = 6;
  const goals = QUIZ_GOALS();
  const levels = QUIZ_LEVELS();
  useEffect(() => { track("quiz_started"); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  const next = () => setStep((n) => n + 1);
  // An answer shows as chosen for a beat, then the next question comes.
  const choose = (key, value) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    track("quiz_answer", { question: key, answer: value });
    setTimeout(next, 340);
  };

  const goal = goals.find((g) => g.id === answers.goal) || goals[0];
  const types = QUIZ_TYPES();
  const type = types.find((x) => x.id === answers.type);
  // The goal is set in euros a month, and read back as a number of sites at
  // QUIZ_SITE_PRICE each.
  const monthly = answers.income;
  const sites = quizSitesFor(answers.income);
  const euros = (n) => inTheirs(lang === "en" ? `€${new Intl.NumberFormat("en-US").format(n)}` : `${new Intl.NumberFormat("fr-FR").format(n)} €`);
  const sells = answers.goal === "clients" || answers.goal === "agency";
  const reaction = answers.income <= 1000 ? t("A good start.", "Un bon début.") : answers.income <= 3000 ? t("A real side income.", "Un vrai complément de revenu.") : answers.income <= 6000 ? t("Ambitious. We like it.", "Ambitieux, on aime.") : t("An agency's pace.", "Un rythme d'agence.");

  const heading = (eyebrow, first, second, sub) => (
    <div className="text-center">
      <p className="text-[13px] text-white/55">{eyebrow}</p>
      <h1 className="mt-5 text-[clamp(2.1rem,6vw,3.4rem)] font-[380] leading-[1.02] tracking-[-0.05em] text-[#FAFAFA]">
        <span className="block">{first}</span>
        <span className="block text-white/50">{second}</span>
      </h1>
      {sub && <p className="mx-auto mt-4 max-w-sm text-[16px] leading-6 text-white/50">{sub}</p>}
    </div>
  );
  const bigButton = "group mt-8 flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-white text-[16px] font-semibold tracking-[-0.005em] text-black shadow-[0_24px_60px_-22px_rgba(255,255,255,0.45)] transition duration-300 hover:-translate-y-0.5 disabled:opacity-40";

  let screen;
  if (step === 0) {
    screen = (
      <>
        {heading(t("Let's get to know you", "Faisons connaissance"), t("Who do you want", "Pour qui veux-tu"), t("to build sites for?", "créer des sites ?"), t("The rest adapts to your answer.", "La suite s'adapte à ta réponse."))}
        <div className="mt-9 space-y-2.5">{goals.map((o, i) => <QuizOption key={o.id} index={i} {...o} selected={answers.goal === o.id} onClick={() => choose("goal", o.id)} />)}</div>
        {/* No questionnaire for someone who came for the prompts: straight to
            the gallery. */}
        <div className="mt-5 flex items-center gap-3 text-[13px] text-white/55"><span className="h-px flex-1 bg-white/[0.08]" />{t("or", "ou")}<span className="h-px flex-1 bg-white/[0.08]" /></div>
        <div className="mt-5">
          <QuizOption index={goals.length} icon="arrow" label={t("I just want the prompts", "Je veux juste les prompts")} hint={t("No questions: straight to the gallery", "Pas de questions : direct à la galerie")} selected={false} onClick={() => { track("quiz_skipped", { at: "start" }); window.location.assign("/#prompts"); }} />
        </div>
      </>
    );
  } else if (step === 1) {
    screen = (
      <>
        {heading(t("Your level", "Ton niveau"), t("Do you know", "Est-ce que tu sais"), t("how to code?", "coder ?"), t("Be honest: the prompts do the hard part.", "Sois honnête : les prompts font le plus dur."))}
        <div className="mt-9 space-y-2.5">{levels.map((o, i) => <QuizOption key={o.id} index={i} {...o} selected={answers.level === o.id} onClick={() => choose("level", o.id)} />)}</div>
      </>
    );
  } else if (step === 2) {
    screen = (
      <>
        {heading(t("Your tool", "Ton outil"), t("Which AI tool", "Quel outil IA"), t("do you use?", "utilises-tu ?"), t("Every prompt works with all of them.", "Chaque prompt fonctionne avec tous."))}
        <div className="mt-9 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {[...TOOL_LOGOS.slice(0, 5), { name: t("None yet", "Aucun pour l'instant"), d: "" }].map((tool, i) => {
            const on = answers.tool === tool.name;
            return (
              <motion.button key={tool.name} type="button" onClick={() => choose("tool", tool.name)} aria-pressed={on} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.08 + i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                className={`flex h-[104px] flex-col items-center justify-center gap-3 rounded-2xl transition-[background-color,box-shadow] duration-200 ${on ? "bg-white/[0.09] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.9)]" : "bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"}`}>
                {tool.d ? <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7 text-white/85" fill="currentColor" fillRule="evenodd"><path d={tool.d} /></svg> : <Icon name="sparkles" className="h-7 w-7 text-white/60" />}
                <span className="px-2 text-center text-[13.5px] font-semibold leading-tight text-[#FAFAFA]">{tool.name}</span>
              </motion.button>
            );
          })}
        </div>
      </>
    );
  } else if (step === 3) {
    screen = (
      <>
        {heading(t("Your first site", "Ton premier site"), t("What type of site", "Quel type de site"), t("do you want to build?", "veux-tu créer ?"), t("Each type opens on a real design from the catalogue.", "Chaque type s'ouvre sur un vrai design du catalogue."))}
        {/* Tiles, not rows: here the picture is the answer. */}
        <div className="mt-9 grid grid-cols-2 gap-2.5">
          {types.map((kind, i) => {
            const item = quizSample(kind);
            const on = answers.type === kind.id;
            return (
              <motion.button key={kind.id} type="button" onClick={() => choose("type", kind.id)} aria-pressed={on} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.08 + i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                className={`group relative overflow-hidden rounded-2xl p-1.5 text-left transition-[background-color,box-shadow] duration-200 ${on ? "bg-white/[0.09] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.9)]" : "bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.06] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]"}`}>
                <QuizPreview item={item} className="aspect-[16/9] rounded-[11px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]" />
                <span className={`absolute right-3.5 top-3.5 grid h-6 w-6 place-items-center rounded-full transition ${on ? "bg-white text-black" : "bg-black/45 text-transparent shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.35)] backdrop-blur-sm"}`}><Icon name="tick" className="h-3.5 w-3.5" /></span>
                <span className="block px-2 pb-2 pt-2.5">
                  <span className="block text-[14.5px] font-semibold leading-tight tracking-[-0.01em] text-[#FAFAFA]">{kind.label}</span>
                  <span className="mt-1 block text-[12px] leading-snug text-white/55">{kind.hint}</span>
                </span>
              </motion.button>
            );
          })}
        </div>
      </>
    );
  } else if (step === 4) {
    screen = (
      <>
        {heading(t("Your goal", "Ton objectif"), t("How much do you want", "Combien veux-tu"), t("to earn each month?", "gagner par mois ?"), t("Slide. Aim high, you decide.", "Fais glisser le curseur. Vise haut, c'est toi qui décides."))}
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.1 }} className="mt-9 rounded-[26px] bg-[#0a0a0c] px-6 pb-7 pt-8 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
          <p className="text-[13px] text-white/55">{t("Each month", "Chaque mois")}</p>
          <p className="mt-3 text-[64px] font-semibold leading-none tracking-[-0.05em] tabular-nums text-[#FAFAFA] sm:text-[72px]">{euros(answers.income)}</p>
          <p className="mt-4 text-[15px] font-semibold text-[#FFD98A]">{reaction}</p>
          <input type="range" min={QUIZ_INCOME_MIN} max={QUIZ_INCOME_MAX} step="100" value={answers.income} onChange={(e) => setAnswers((a) => ({ ...a, income: Number(e.target.value) }))} aria-label={t("Income a month", "Revenu par mois")} className="mv-range mt-8 w-full" style={{ "--fill": `${((answers.income - QUIZ_INCOME_MIN) / (QUIZ_INCOME_MAX - QUIZ_INCOME_MIN)) * 100}%` }} />
          <div className="mt-2 flex justify-between text-xs text-white/55"><span>{euros(QUIZ_INCOME_MIN)}</span><span>{euros(QUIZ_INCOME_MAX)}</span></div>
          {/* Then the same goal counted in sites: what it takes. */}
          <div className="mt-6 flex items-center justify-center gap-3 rounded-2xl bg-white/[0.04] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">
            <span className="text-[28px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-white">{sites}</span>
            <span className="text-left text-[13.5px] leading-5 text-white/60">{sites > 1 ? t("sites a month", "sites par mois") : t("site a month", "site par mois")}<br /><span className="text-white/55">{t(`at ${inTheirs("€")}${QUIZ_SITE_PRICE} a site (an estimate)`, `à ${QUIZ_SITE_PRICE} ${inTheirs("€")} le site (estimation)`)}</span></span>
          </div>
        </motion.div>
        <button type="button" onClick={() => { track("quiz_answer", { question: "income", answer: answers.income, sites }); next(); }} className={bigButton}>{t("Continue", "Continuer")} <Icon name="arrow" className="h-[18px] w-[18px] transition group-hover:translate-x-0.5" /></button>
      </>
    );
  } else if (step === 5) {
    screen = (
      <>
        {heading(t("Last step", "Dernière étape"), t("To get there, you will deliver", "Pour y arriver, tu vas livrer"), sites > 1 ? t(`${sites} sites a month.`, `${sites} sites par mois.`) : t("one site a month.", "un site par mois."), t("That is the only rule. Showing up every month is what grows the business.", "C'est la seule règle. La régularité, c'est ce qui fait grandir ton activité."))}
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.1 }} className="mt-8 rounded-[22px] bg-[#0a0a0c] px-5 py-4 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
          <p className="text-[13px] text-white/55">{t("Your goal", "Ton objectif")}</p>
          <p className="mt-2 text-[22px] font-semibold tracking-[-0.03em] text-white">{t(`${euros(answers.income)} a month`, `${euros(answers.income)} par mois`)}</p>
          <p className="mt-1 text-[13.5px] text-white/50">{t(`${sites} site${sites > 1 ? "s" : ""} at ${inTheirs("€")}${QUIZ_SITE_PRICE}`, `${sites} site${sites > 1 ? "s" : ""} à ${QUIZ_SITE_PRICE} ${inTheirs("€")}`)}{type ? ` · ${type.label.charAt(0).toLowerCase() + type.label.slice(1)}` : ""}</p>
        </motion.div>
        <QuizCommit onDone={() => { track("quiz_committed", { income: answers.income, sites }); next(); }} />
      </>
    );
  } else if (step === 6) {
    screen = (
      <>
        {heading(t("Working on it", "Calcul en cours"), t("We are looking for", "On cherche"), t("the plan that fits you.", "la formule qui te correspond."), "")}
        <QuizLoader onDone={() => { track("quiz_completed", { goal: answers.goal, level: answers.level, tool: answers.tool, type: answers.type, income: answers.income, sites }); next(); }} />
      </>
    );
  } else {
    const tool = TOOL_LOGOS.find((x) => x.name === answers.tool);
    const toolName = tool ? tool.name : "Lovable";
    // The whole catalogue is the offer, never the one design used as an
    // example: the plan names the type's share of it, then the rest.
    const matches = quizMatches(type);
    const forType = type ? type.label.charAt(0).toLowerCase() + type.label.slice(1) : "";
    const fill = availablePrompts.filter((p) => isVideoPreview(p.preview) && !matches.includes(p));
    const wall = [...matches, ...fill].slice(0, 6);
    const others = availablePrompts.length - wall.length;
    const planSteps = [
      matches.length > 1
        ? t(`Pick a design among the ${availablePrompts.length}, ${matches.length} of them ${forType}, and copy its prompt.`, `Choisis un design parmi les ${availablePrompts.length}, dont ${matches.length} ${forType}, et copie son prompt.`)
        : t(`Pick a design among the ${availablePrompts.length} and copy its prompt.`, `Choisis un design parmi les ${availablePrompts.length} et copie son prompt.`),
      tool ? t(`Paste it into ${toolName}: the site builds itself.`, `Colle-le dans ${toolName} : le site se construit tout seul.`) : t("Paste it into Lovable (free to start): the site builds itself.", "Colle-le dans Lovable (gratuit pour commencer) : le site se construit tout seul."),
      sells && type?.client
        ? t(`Put in ${type.client}: the name, the copy, the photos. Then send it.`, `Mets-y ${type.client} : son nom, ses textes, ses photos. Puis envoie-le.`)
        : sells ? t("Change the name, the copy, the images, and send it to your client.", "Change le nom, les textes, les images, et envoie-le à ton client.") : t("Change the name, the copy, the images, and put it online.", "Change le nom, les textes, les images, et mets-le en ligne."),
      sells
        ? t("Next client, next design: every prompt is yours, as often as you like.", "Client suivant, design suivant : tous les prompts sont à toi, autant de fois que tu veux.")
        : t("Next site, next design: every prompt is yours, as often as you like.", "Site suivant, design suivant : tous les prompts sont à toi, autant de fois que tu veux."),
    ];
    screen = (
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
        <div>
          <h1 className={PAGE_TITLE}>
            {t("Your plan", "Ton plan")} <span className="text-white/50">{t("is ready.", "est prêt.")}</span>
          </h1>
          <p className="mt-4 text-[16px] leading-7 text-white/55">{t(`Here is how to ${goal.plan}, with the ${availablePrompts.length} prompts of the catalogue.`, `Voici comment ${goal.plan}, avec les ${availablePrompts.length} prompts du catalogue.`)}</p>
          <ol className="mt-7 space-y-2.5">
            {planSteps.map((line, i) => (
              <motion.li key={line} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, delay: 0.15 + i * 0.1 }} className="flex items-start gap-3.5 rounded-2xl bg-white/[0.03] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-white text-[12px] font-bold text-black">{i + 1}</span>
                <span className="text-[14.5px] leading-6 text-white/80">{line}</span>
              </motion.li>
            ))}
          </ol>
          <a href={`/pricing?${new URLSearchParams({ from: "quiz", income: String(answers.income), ...(answers.type ? { type: answers.type } : {}), ...(answers.goal ? { goal: answers.goal } : {}) })}`} onClick={() => track("quiz_cta_clicked")} className="group mt-8 flex h-14 w-full items-center justify-center gap-3 rounded-full bg-white pl-6 pr-2 text-[16px] font-semibold text-black shadow-[0_24px_70px_-18px_rgba(194,91,245,0.7)] transition duration-300 hover:-translate-y-0.5">
            <span className="flex-1 text-center">{t("See the plans", "Voir les formules")}</span>
            <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-black text-white"><Icon name="arrow" className="h-[18px] w-[18px] transition group-hover:translate-x-0.5" /></span>
          </a>
          <p className="mt-4 text-center"><a href="/#prompts" className="text-sm font-semibold text-white/70 underline decoration-white/25 underline-offset-4 transition hover:text-white">{t("Browse the prompts first", "Voir d'abord les prompts")}</a></p>
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }} className="relative">
          <div aria-hidden="true" className="absolute inset-x-8 -bottom-8 h-24 rounded-full bg-[radial-gradient(closest-side,rgba(124,140,255,0.5),transparent)] blur-2xl" />
          <div className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,#151a2e,#0a0b12_60%)] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
            <div className="flex items-center justify-between gap-3 px-1.5 pb-3 pt-1">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 text-[12.5px] font-medium text-white/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {t(`All ${availablePrompts.length} prompts included`, `Les ${availablePrompts.length} prompts inclus`)}</span>
              {matches.length > 1 && <span className="hidden truncate text-[12.5px] text-white/55 sm:block">{t(`${matches.length} ${forType}`, `${matches.length} ${forType}`)}</span>}
            </div>
            {/* A wall of the catalogue, the type's designs first: what is
                unlocked is all of it, and the picture has to say so. */}
            <div className="grid grid-cols-3 gap-1.5">
              {wall.map((item, i) => (
                <div key={item.file} className={`relative overflow-hidden rounded-[14px] bg-gradient-to-br ${item.gradient || "from-white/15 to-white/5"} ${i === 0 ? "col-span-2 row-span-2" : "aspect-[4/3]"}`}>
                  <QuizPreview item={item} className="absolute inset-0 h-full w-full" />
                  {i === 0 && <span className="absolute bottom-2.5 left-2.5 right-2.5 truncate rounded-full bg-black/60 px-2.5 py-1 text-[11.5px] font-medium text-white/85 backdrop-blur-md sm:right-auto sm:max-w-[90%]"><span className="font-semibold text-white">{t("To start with:", "Pour commencer :")}</span> {item.title.split(" — ")[0]}</span>}
                  {i === wall.length - 1 && others > 0 && (
                    <span className="absolute inset-0 grid place-items-center bg-black/60 text-center backdrop-blur-[2px]">
                      <span><span className="block text-[22px] font-semibold leading-none tracking-[-0.03em] text-white">+{others}</span><span className="mt-1 block text-[11px] text-white/70">{t("more designs", "autres designs")}</span></span>
                    </span>
                  )}
                </div>
              ))}
            </div>
            <div className="p-4 pt-5">
              <p className="text-[20px] font-semibold tracking-[-0.03em] text-[#FAFAFA]">{t("Every prompt, unlocked at once.", "Tous les prompts, débloqués d'un coup.")}</p>
              <ul className="mt-4 space-y-2.5">
                {[
                  matches.length > 1
                    ? t(`${availablePrompts.length} designs, ${matches.length} of them ${forType}`, `${availablePrompts.length} designs, dont ${matches.length} ${forType}`)
                    : t(`${availablePrompts.length} designs: landing pages, shops, portfolios`, `${availablePrompts.length} designs : landing pages, boutiques, portfolios`),
                  t("Every new prompt included, for life", "Tous les nouveaux prompts inclus, à vie"),
                  answers.level === "dev" ? t("Clean code you can take further", "Un code propre que tu peux pousser plus loin") : t("Not a line of code to write", "Aucune ligne de code à écrire"),
                  t(`Your goal: ${euros(monthly)} a month, ${sites} site${sites > 1 ? "s" : ""} at ${inTheirs("€")}${QUIZ_SITE_PRICE}`, `Ton objectif : ${euros(monthly)} par mois, soit ${sites} site${sites > 1 ? "s" : ""} à ${QUIZ_SITE_PRICE} ${inTheirs("€")}`),
                ].map((line) => (
                  <li key={line} className="flex items-start gap-3 text-[14.5px] leading-6 text-white/75"><span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-white/10 text-white"><Icon name="tick" className="h-3 w-3" /></span>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  const isPlan = step > 6;
  const progress = Math.min(1, (step + 1) / (QUESTIONS + 1));
  return (
    <main data-quiz className="relative min-h-screen overflow-hidden bg-black text-[#FAFAFA]">
      <div aria-hidden="true" className="mv-dots pointer-events-none absolute inset-x-0 top-0 h-[420px]" />
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <a href="/" aria-label="Movento"><Logo /></a>
        <a href="/" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-white/60 transition hover:text-white"><Icon name="close" className="h-4 w-4" /> {t("Quit", "Quitter")}</a>
      </header>
      <div className={`relative z-10 mx-auto px-5 pb-20 pt-4 sm:px-8 ${isPlan ? "max-w-5xl" : "max-w-[600px]"}`}>
        {!isPlan && (
          <>
            <div className="h-[2px] overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-white transition-[width] duration-500 ease-out" style={{ width: `${progress * 100}%` }} /></div>
            <div className="mt-4 flex h-6 items-center justify-between text-[13px] text-white/55">
              {step > 0 && step < 6
                ? <button type="button" onClick={() => setStep((n) => n - 1)} className="inline-flex items-center gap-1.5 transition hover:text-white"><Icon name="arrow" className="h-3.5 w-3.5 rotate-180" /> {t("Previous question", "Question précédente")}</button>
                : <span />}
              <span className="font-medium tabular-nums tracking-[0.08em]">{String(Math.min(step + 1, QUESTIONS + 1)).padStart(2, "0")} / {QUESTIONS + 1}</span>
            </div>
          </>
        )}
        {/* initial={false}: the first question, answers included, is in place
            when the page opens, with nothing sliding in; the move is kept for
            going from one question to the next. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} initial={{ opacity: 0, y: 18, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -14, filter: "blur(8px)" }} transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }} className={isPlan ? "mt-6" : "mt-10"}>
            {screen}
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
  );
}

// Floating at the bottom of the home page once the hero is out of sight, for
// visitors without access: the offer and the way to it, always one tap away
// while they browse the gallery. Out of the way while a prompt is open.
function StickyOffer({ hidden }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > 640);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <AnimatePresence>
      {shown && !hidden && (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3">
          <div className="pointer-events-auto flex w-full max-w-[560px] items-center gap-3 rounded-full bg-[#0c0c0e]/85 py-2 pl-5 pr-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),0_24px_60px_-20px_rgba(0,0,0,1)] backdrop-blur-xl">
            <p className="min-w-0 flex-1 truncate text-[13px] text-white/60">
              <span className="font-semibold text-white">{t(`${availablePrompts.length} prompts`, `${availablePrompts.length} prompts`)}</span> · {MONTH_ONLY ? <>{eur(termOf("m1").price)} {t("a month", "par mois")}</> : <>{eur(PRICE_LIFETIME)} {t("for life", "à vie")}</>}<span className="hidden sm:inline"> · <span className="text-emerald-300">{t(`money back within ${LEGAL.refundDays} days`, `remboursé sous ${LEGAL.refundDays} jours`)}</span></span>
            </p>
            <a href="/pricing" onClick={() => track("sticky_offer_clicked")} className="group inline-flex flex-none items-center gap-2 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-[13px] font-semibold text-black transition hover:bg-white/90">
              {t("Unlock", "Débloquer")} <span className="grid h-7 w-7 place-items-center rounded-full bg-black text-white"><Icon name="arrow" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------------------
// Whether this device belongs to a member, and one with the MCP: what the bar
// needs on every page, before the page has asked.
const NAV_MEMBER_KEY = "movento_nav_member";
const navMember = () => { try { return getStoredAccessEmail() ? window.localStorage.getItem(NAV_MEMBER_KEY) || "" : ""; } catch { return ""; } };
function rememberMember(value) {
  if (navMember() === value) return;
  try { if (value) window.localStorage.setItem(NAV_MEMBER_KEY, value); else window.localStorage.removeItem(NAV_MEMBER_KEY); } catch { return; }
  window.dispatchEvent(new Event(NAV_MEMBER_KEY));
}
function SiteNav({ query, setQuery, searchLabel, countdown = true }) {
  const [memberIs, setMemberIs] = useState(navMember);
  useEffect(() => {
    const again = () => setMemberIs(navMember());
    window.addEventListener(NAV_MEMBER_KEY, again);
    return () => window.removeEventListener(NAV_MEMBER_KEY, again);
  }, []);
  const member = Boolean(memberIs);
  const hasMcp = memberIs === "mcp";
  // The MCP, for members: its launch when they do not have it, else its setup.
  const openMcp = () => { track("nav_mcp"); if (hasMcp) window.location.assign("/account#mcp"); else if (mcpReady) window.dispatchEvent(new Event(OPEN_MCP)); else window.location.assign("/account?options=mcp"); };
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(Boolean(query));
  const [draft, setDraft] = useState("");
  const inputRef = useRef(null);
  const path = typeof window !== "undefined" ? window.location.pathname : "/";
  // Known on this device: the bar leads to their account, not to the offer.
  const known = Boolean(getStoredAccessEmail());
  const isActive = (link) => (link.match ? link.match(path) : path === link.href);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    // On a phone the bar steps aside while reading down and is back at the
    // first move up (index.css, html[data-nav]).
    const root = document.documentElement;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      // Never while something is being searched: the field is in it.
      if (y < 240 || document.querySelector("[data-nav-bar] form")) delete root.dataset.nav;
      else if (y > last + 6) root.dataset.nav = "off";
      else if (y < last - 6) delete root.dataset.nav;
      else return;
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); delete root.dataset.nav; };
  }, []);
  const live = typeof setQuery === "function";
  const value = live ? query : draft;

  useEffect(() => { if (searchOpen) inputRef.current?.focus(); }, [searchOpen]);
  // The open phone menu holds the page still, closes on Escape, and goes away
  // by itself if the window grows past the phone layout.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => { if (wide.matches) setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    wide.addEventListener?.("change", onWide);
    return () => { html.style.overflow = prev; window.removeEventListener("keydown", onKey); wide.removeEventListener?.("change", onWide); };
  }, [menuOpen]);

  const submit = (e) => {
    e.preventDefault();
    if (live) return;
    const q = draft.trim();
    window.location.assign(q ? `/prompts?q=${encodeURIComponent(q)}` : "/prompts");
  };
  const closeSearch = () => {
    if (live) setQuery("");
    setDraft("");
    setSearchOpen(false);
  };

  // Fixed, so the way to the offer follows the reader down the gallery:
  // frosted black on a hairline, a little denser once the page has moved. The
  // spacer under it keeps the page where it was.
  return (
    <>
    <header data-nav-bar className="fixed inset-x-0 top-0 z-30 w-full px-3 pt-3 sm:px-5">
      <div className={`mx-auto flex h-[58px] max-w-[1320px] items-center gap-6 rounded-full pl-5 pr-2 transition-[background-color,box-shadow] duration-300 max-md:!bg-[#0c0c0e] sm:pl-6 md:backdrop-blur-xl ${scrolled ? "bg-[#0a0a0b]/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09),inset_0_1px_0_rgba(255,255,255,0.05),0_20px_50px_-24px_rgba(0,0,0,0.95)]" : "bg-[#0a0a0b]/40 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07),inset_0_1px_0_rgba(255,255,255,0.04)]"}`}>
        <a href="/" className={`flex h-11 flex-none items-center transition hover:opacity-85 ${searchOpen ? "max-sm:hidden" : ""}`} aria-label="Movento"><Logo /></a>
        <nav className="hidden items-center gap-1 md:flex" aria-label={t("Sections", "Sections")}>
          {NAV_PRIMARY().map((link) => (
            <a key={link.href} href={link.href} aria-current={isActive(link) ? "page" : undefined} className={`${link.wide || ""} whitespace-nowrap rounded-full px-3 py-1.5 text-[14px] font-[450] tracking-[-0.01em] transition ${isActive(link) ? "bg-white/[0.06] text-[#FAFAFA] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]" : "text-white/55 hover:text-[#FAFAFA]"}`}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className={`ml-auto flex items-center gap-1 ${searchOpen ? "max-sm:min-w-0 max-sm:flex-1" : ""}`}>
          <nav className="hidden items-center gap-1 lg:flex" aria-label={t("Pricing and account", "Tarifs et compte")}>
            {NAV_SECONDARY().map((link) => (
              <a key={link.href} href={link.href} aria-current={isActive(link) ? "page" : undefined} className={`${link.wide || ""} whitespace-nowrap rounded-full px-3 py-1.5 text-[14px] font-[450] tracking-[-0.01em] transition ${isActive(link) ? "bg-white/[0.06] text-[#FAFAFA] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]" : "text-white/55 hover:text-[#FAFAFA]"}`}>
                {link.label}
              </a>
            ))}
            {getStoredAccessEmail() && (
              <button type="button" onClick={signOut} className="whitespace-nowrap rounded-full px-3 py-1.5 text-[14px] font-[450] text-white/55 transition hover:text-[#FAFAFA]">{t("Sign out", "Se déconnecter")}</button>
            )}
          </nav>
          {member && !searchOpen && (
            <button type="button" onClick={openMcp} className="hidden h-9 flex-none items-center rounded-full px-3.5 text-[14px] font-medium tracking-[-0.01em] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] transition hover:bg-white hover:text-black md:inline-flex">MCP</button>
          )}
          <LangSwitch className="mx-2 !hidden md:!inline-grid" />
          {searchOpen ? (
            <form onSubmit={submit} role="search" className="flex h-10 items-center gap-2 rounded-full border border-white/10 bg-[#1A1A1D] pl-3.5 pr-1.5 max-sm:-ml-3 max-sm:h-11 max-sm:min-w-0 max-sm:flex-1">
              <Icon name="search" className="h-4 w-4 flex-none text-white/55" />
              <input
                ref={inputRef}
                value={value}
                onChange={(e) => {
                  if (!live) { setDraft(e.target.value); return; }
                  setQuery(e.target.value);
                  // What is found is in the gallery: brought into view.
                  const el = document.getElementById("prompts");
                  if (el && onPhone() && el.getBoundingClientRect().top > 90) el.scrollIntoView({ block: "start" });
                }}
                onKeyDown={(e) => { if (e.key === "Escape") closeSearch(); }}
                placeholder={searchLabel || t("Search a prompt…", "Chercher un prompt…")}
                aria-label={searchLabel || t("Search a prompt", "Chercher un prompt")}
                enterKeyHint="search"
                className="bg-transparent text-sm text-[#FAFAFA] placeholder:text-white/50 focus:outline-none max-sm:min-w-0 max-sm:flex-1 sm:w-48"
              />
              <button type="button" onClick={closeSearch} aria-label={t("Close search", "Fermer la recherche")} className="grid h-7 w-7 place-items-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-[#FAFAFA]">
                <Icon name="close" className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <button type="button" onClick={() => setSearchOpen(true)} aria-label={t("Search", "Rechercher")} className="grid h-10 w-10 place-items-center rounded-full text-white/60 transition hover:bg-white/[0.06] hover:text-[#FAFAFA]">
              <Icon name="search" className="h-[18px] w-[18px]" />
            </button>
          )}
          {!known && <a href="/commencer" className="group ml-2 hidden items-center gap-2 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-[13px] font-semibold tracking-[-0.005em] text-black transition hover:bg-white/90 lg:inline-flex">{t("Get started", "Commencer")} <span className="grid h-7 w-7 place-items-center rounded-full bg-black text-white"><Icon name="arrow" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span></a>}
          <button onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? t("Close the menu", "Fermer le menu") : t("Open the menu", "Ouvrir le menu")} aria-expanded={menuOpen} aria-controls="mobile-menu" className="relative ml-1 grid h-10 w-10 flex-none place-items-center rounded-full bg-white/[0.06] text-[#FAFAFA] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-colors hover:bg-white/[0.1] lg:hidden">
            <span aria-hidden="true" className={`absolute h-[1.5px] w-[16px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${menuOpen ? "rotate-45" : "-translate-y-[3.5px]"}`} />
            <span aria-hidden="true" className={`absolute h-[1.5px] w-[16px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${menuOpen ? "-rotate-45" : "translate-y-[3.5px]"}`} />
          </button>
        </div>
      </div>
    </header>
    {!menuOpen && countdown && <NextDropOverlay path={path} />}
    {/* Room for the countdown floating under the bar. */}
    <div aria-hidden="true" className={!countdown || NO_DROP_OVERLAY.has(path) ? "h-[84px]" : "h-[128px]"} />

      {/* The phone menu: the whole screen, under the bar, whose button turns
          into the close cross in place. Large links on hairlines, the account
          and the call to action where the thumb is. One soft fade, nothing
          that moves for its own sake. */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div id="mobile-menu" role="dialog" aria-modal="true" aria-label={t("Menu", "Menu")}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-[25] flex flex-col overflow-y-auto bg-[#060607] px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-[100px] lg:hidden">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[320px] bg-[radial-gradient(70%_100%_at_50%_0%,rgba(255,255,255,0.05),transparent_70%)]" />
            <nav aria-label={t("Sections", "Sections")} className="relative">
              <p className="px-1 pb-3 text-[13px] text-white/55">{t("Explore", "Explorer")}</p>
              <ul className="border-t border-white/[0.07]">
                {[...NAV_PRIMARY(), NAV_SECONDARY()[0]].map((link, i) => (
                  <motion.li key={link.href} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: 0.04 + i * 0.03, ease: [0.22, 1, 0.36, 1] }} className="border-b border-white/[0.07]">
                    <a href={link.href} onClick={() => setMenuOpen(false)} aria-current={isActive(link) ? "page" : undefined}
                      className={`group flex h-[60px] items-center justify-between px-1 text-[26px] font-semibold tracking-[-0.035em] transition-colors ${isActive(link) ? "text-[#FAFAFA]" : "text-white/75 hover:text-[#FAFAFA]"}`}>
                      <span className="flex items-center gap-3">
                        {link.label}
                        {isActive(link) && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                      <Icon name="arrow" className="h-4 w-4 -rotate-45 text-white/55 transition-colors group-hover:text-white/70" />
                    </a>
                  </motion.li>
                ))}
                {member && (
                  <motion.li initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: 0.22, ease: [0.22, 1, 0.36, 1] }} className="border-b border-white/[0.07]">
                    <button type="button" onClick={() => { setMenuOpen(false); openMcp(); }} className="flex h-[60px] w-full items-center justify-between px-1 text-[26px] font-semibold tracking-[-0.035em] text-white/75">
                      MCP <span className="text-[14px] font-normal tracking-[-0.01em] text-white/55">{hasMcp ? t("Set it up", "Le brancher") : t("Movento in your AI", "Movento dans ton IA")}</span>
                    </button>
                  </motion.li>
                )}
              </ul>
            </nav>
            <div className="relative mt-auto pt-10">
              <div className="grid gap-2.5">
                <a href={known ? "/prompts" : "/commencer"} onClick={() => setMenuOpen(false)} className="flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#FAFAFA] text-[15px] font-semibold tracking-[-0.01em] text-black transition-colors hover:bg-white">
                  {known ? t("See the prompts", "Voir les prompts") : t("Get started", "Commencer")} <Icon name="arrow" className="h-4 w-4" />
                </a>
                <a href={NAV_SECONDARY()[1].href} onClick={() => setMenuOpen(false)} className="flex h-[52px] items-center justify-center rounded-full text-[15px] font-semibold tracking-[-0.01em] text-[#FAFAFA] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] transition-colors hover:bg-white/[0.05]">
                  {NAV_SECONDARY()[1].label}
                </a>
              </div>
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-5 text-[12px] text-white/55">
                <span className="min-w-0 truncate text-[13px]">{known ? getStoredAccessEmail() : t("Secure payment, money back 14 days", "Paiement sécurisé, remboursé 14 jours")}</span>
                <div className="flex items-center gap-3">
                  {getStoredAccessEmail() && <button type="button" onClick={signOut} className="min-h-11 flex-none text-[14px] font-medium text-white/75 transition-colors hover:text-white">{t("Sign out", "Déconnexion")}</button>}
                  <LangSwitch />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// "Movento" repeated on a slant across a background clip. Drawn as an SVG tile
// in a CSS background, so it is one node however many times the word repeats,
// and white with a thin dark edge so it reads on a pale clip and on a dark one.
// It marks the preview on the page; the file behind the link is untouched.
const WATERMARK_TILE = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='128'>" +
    "<g font-family='Inter,system-ui,-apple-system,Segoe UI,sans-serif' font-weight='700' font-size='19' letter-spacing='-0.4' fill='#fff' fill-opacity='.26' stroke='#000' stroke-opacity='.16' stroke-width='.6' paint-order='stroke'>" +
      "<text x='6' y='40' transform='rotate(-22 46 34)'>Movento</text>" +
      "<text x='116' y='104' transform='rotate(-22 156 98)'>Movento</text>" +
    "</g>" +
  "</svg>",
)}")`;
function Watermark() {
  return <div aria-hidden="true" data-watermark className="pointer-events-none absolute inset-0 z-[1] select-none" style={{ backgroundImage: WATERMARK_TILE, backgroundSize: "220px 128px" }} />;
}

// One background clip: mounted only near the viewport and played only on it,
// like the gallery cards, since a page of autoplaying clips is the one thing
// that brings a phone to its knees. A clip that fails to load drops out.
function BackgroundTile({ clip, hasAccess }) {
  const ref = useRef(null);
  const videoRef = useRef(null);
  const still = clipStill(clip.url);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setNear(true); setVisible(true); return undefined; }
    // Same as the gallery's cards: the still is there, the clip comes when the
    // reader stops on it.
    let dwell = 0;
    const mountIO = new IntersectionObserver(([e]) => {
      clearTimeout(dwell);
      if (!still) setNear(e.isIntersecting);
      else if (e.isIntersecting && !STILLS_ONLY) dwell = setTimeout(() => setNear(true), 220);
      else setNear(false);
    }, { rootMargin: still ? "160px 0px" : "700px 0px", threshold: 0 });
    const playIO = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    mountIO.observe(el);
    playIO.observe(el);
    return () => { clearTimeout(dwell); mountIO.disconnect(); playIO.disconnect(); };
  }, []);
  useEffect(() => { if (!near) setLoaded(false); }, [near]);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    if (!visible) { v.pause?.(); return; }
    v.play?.().catch(() => {});
  }, [visible, near]);

  if (failed && !still) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(clip.url);
      setCopied(true);
      track("background_copied", { prompt: clip.item.title });
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt(t("Copy the link:", "Copie le lien :"), clip.url);
    }
  };

  return (
    <div className="group">
      <div ref={ref} className="relative aspect-video overflow-hidden rounded-[16px] bg-[#0B0B0D] ring-1 ring-white/[0.06] transition duration-300 group-hover:ring-white/20">
        {still && <img src={still} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />}
        {near && !failed && <video ref={videoRef} src={clip.url} muted loop playsInline autoPlay preload="metadata" disablePictureInPicture onPlaying={() => setLoaded(true)} onError={() => setFailed(true)} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />}
        {!still && <LoadingSweep done={near && loaded} />}
        {(still || (near && loaded)) && <Watermark />}
        <div className="absolute inset-x-0 bottom-0 z-[2] flex items-center gap-2 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 pt-10 opacity-100 transition duration-300 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          {hasAccess ? (
            <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full bg-[#FAFAFA] px-3.5 py-2 text-xs font-bold text-[#0A0A0B] transition hover:bg-white">
              <Icon name={copied ? "check" : "copy"} className="h-3.5 w-3.5" /> {copied ? t("Copied", "Copié") : t("Copy link", "Copier le lien")}
            </button>
          ) : (
            <a href="/pricing?from=backgrounds" className="inline-flex items-center gap-1.5 rounded-full bg-[#FAFAFA] px-3.5 py-2 text-xs font-bold text-[#0A0A0B] transition hover:bg-white">
              <Icon name="lock" className="h-3.5 w-3.5" /> {t("Unlock", "Débloquer")}
            </a>
          )}
          <a href={promptPath(clip.item)} className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/40 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-black/70">
            {t("See the prompt", "Voir le prompt")}
          </a>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-1 pt-2.5">
        <p className="truncate text-[14.5px] font-medium tracking-[-0.015em] text-[#FAFAFA]">{clip.item.title}</p>
        <p className="flex-none text-[13px] text-white/55">{clip.item.category}</p>
      </div>
    </div>
  );
}

// /backgrounds — every background clip the catalogue's prompts use, in the
// gallery's own order (newest first), each linked back to its prompt. The list
// is built from the markdown at build time (scripts/backgrounds.mjs); only
// prompts that are on sale contribute.
// The weekly vote: what the next prompt will be (src/Vote.jsx).
function VotePage({ known }) {
  return (
    <main className="min-h-screen overflow-x-clip bg-black text-[#FAFAFA]">
      <SiteNav />
      <React.Suspense fallback={<div className="min-h-[90vh]" />}>
        <Vote t={t} lang={lang} Icon={Icon} apiBase={API_BASE_URL} apiError={apiError} track={track} visitor={visitorId} known={known} lifetimePrice={eur(PRICE_LIFETIME)} />
      </React.Suspense>
      <SiteFooter />
    </main>
  );
}

// The way to it, over the gallery and under the plans: a line of its own, with
// stills of what can be asked for changing in front.
const VOTE_SHOTS = ["drink", "restaurant", "car", "fashion", "gym", "beauty"].map((id) => voteChoice("for", id).shot);
function VoteShots({ className = "" }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (STILLS_ONLY) return undefined;
    const id = window.setInterval(() => { if (!document.hidden) setAt((n) => (n + 1) % VOTE_SHOTS.length); }, 2600);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span aria-hidden="true" className={`relative block overflow-hidden ${className}`}>
      {VOTE_SHOTS.map((shot, i) => (i === at || i === (at + 1) % VOTE_SHOTS.length || i === (at + VOTE_SHOTS.length - 1) % VOTE_SHOTS.length ? <img key={shot} src={`/posters/${shot}.webp`} alt="" width="640" height="400" decoding="async" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === at ? "opacity-100" : "opacity-0"}`} /> : null))}
    </span>
  );
}
function VoteLine({ from, className = "" }) {
  return (
    <a href="/vote" data-vote-line onClick={() => track("vote_line_clicked", { from })} className={`group flex items-center gap-3.5 border-y border-white/12 py-4 sm:gap-6 sm:py-5 ${className}`}>
      <VoteShots className="aspect-[16/11] w-[72px] flex-none rounded-[10px] bg-white/[0.06] sm:w-[112px] sm:rounded-[12px]" />
      <span className="min-w-0 flex-1">
        <span className="block text-[16.5px] font-medium leading-[1.2] tracking-[-0.025em] text-[#F5F5F5] [text-wrap:balance] sm:text-[21px]">{t("You choose next week's prompt", "Tu choisis le prompt de la semaine prochaine")}</span>
        <span className="mt-1 block text-[14px] leading-5 text-white/60 sm:text-[15.5px]">{t("One vote per person, every week.", "Un vote par personne, chaque semaine.")}</span>
      </span>
      <span className="inline-flex h-11 flex-none items-center justify-center rounded-full px-5 text-[15px] font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28)] transition group-hover:bg-white group-hover:text-black sm:h-12 sm:px-7">{t("Vote", "Voter")}</span>
    </a>
  );
}

function BackgroundsPage({ hasAccess }) {
  const [query, setQuery] = useState("");
  const clips = useMemo(() => {
    const byFile = new Map();
    for (const clip of BACKGROUND_CLIPS) {
      if (!byFile.has(clip.file)) byFile.set(clip.file, []);
      byFile.get(clip.file).push(clip.url);
    }
    // A clip with no still comes last: if its host is down the tile goes away,
    // and nothing above it moves.
    const all = availablePrompts.flatMap((item) => (byFile.get(item.file) || []).map((url) => ({ url, item })));
    return [...all.filter((c) => clipStill(c.url)), ...all.filter((c) => !clipStill(c.url))];
  }, []);
  const shown = useMemo(() => {
    return searchIn(clips, query, ({ item }) => item);
  }, [clips, query]);

  return (
    <main className="min-h-screen bg-black text-[#FAFAFA]">
      <SiteNav query={query} setQuery={setQuery} searchLabel={t("Search a background…", "Chercher un background…")} />
      <section className="px-5 pb-1 pt-8 sm:px-7 sm:pt-14 lg:px-9">
        <h1 className={PAGE_TITLE}>{t("Backgrounds", "Backgrounds")}</h1>
        <p className="mt-4 max-w-xl text-[16.5px] leading-7 text-white/65">
          {t(`${clips.length} background videos taken from the prompts. Copy the link and drop it into your own site.`, `${clips.length} vidéos de fond tirées des prompts. Copie le lien et mets-le dans ton propre site.`)}
        </p>
      </section>
      <section className="px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        {shown.length ? (
          <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {shown.map((clip) => <BackgroundTile key={clip.url} clip={clip} hasAccess={hasAccess} />)}
          </div>
        ) : (
          <p className="py-20 text-center text-sm text-white/55">{t("No background matches this search.", "Aucun background ne correspond à cette recherche.")}</p>
        )}
      </section>
    </main>
  );
}

// On a refused payment: an email to be helped by, since Mollie takes payments
// without one (api/_payment-help.js).
function PaymentHelp({ known }) {
  const [claim] = useState(() => new URLSearchParams(window.location.search).get("claim") || "");
  const [typed, setTyped] = useState(null);
  const [state, setState] = useState({ busy: false, sent: "", error: "" });
  const email = typed ?? known ?? "";
  if (!claim) return null;
  const send = async (e) => {
    e.preventDefault();
    if (state.busy) return;
    const address = cleanEmail(email);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) { setState({ busy: false, sent: "", error: t("Enter a valid email address.", "Entre une adresse email valide.") }); return; }
    setState({ busy: true, sent: "", error: "" });
    const failed = t("That could not be sent. Email us at movento.dev@gmail.com.", "L'envoi n'a pas marché. Écris-nous à movento.dev@gmail.com.");
    try {
      const r = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "help", claim, email: address }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) { setState({ busy: false, sent: "", error: d.tooMany ? failed : apiError(d, failed) }); return; }
      track("payment_help_asked");
      setState({ busy: false, sent: address, error: "" });
    } catch {
      setState({ busy: false, sent: "", error: failed });
    }
  };
  return (
    <div data-payment-help className="mt-12 border-t border-white/12 pt-8">
      <h2 className="text-[21px] font-medium leading-[1.2] tracking-[-0.03em] text-[#FAFAFA]">{t("Still stuck? Leave your email.", "Ça bloque ? Laisse ton email.")}</h2>
      {state.sent ? (
        <p role="status" className="mt-2 text-[16px] leading-7 text-white/75 [overflow-wrap:anywhere]">{t(`Got it. We will write to you at ${state.sent}.`, `C'est reçu. On t'écrit à ${state.sent}.`)}</p>
      ) : (
        <>
          <p className="mt-2 text-[16px] leading-7 text-white/65">{t("We look at what went wrong and write back to you.", "On regarde ce qui a coincé et on te répond.")}</p>
          <form onSubmit={send} noValidate className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input value={email} onChange={(e) => setTyped(e.target.value)} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label={t("Your email", "Ton email")} placeholder="email@example.com" className={`${OFFER_FIELD} min-w-0 flex-none sm:w-auto sm:flex-1`} />
            <button type="submit" disabled={state.busy} className="h-[52px] flex-none rounded-[14px] px-7 text-[15.5px] font-semibold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28)] transition hover:bg-white hover:text-black disabled:opacity-60">{state.busy ? t("Sending…", "Envoi…") : t("Get help", "Demander de l'aide")}</button>
          </form>
          {state.error && <p role="alert" className="mt-3 text-[14.5px] leading-6 text-rose-300">{state.error}</p>}
        </>
      )}
    </div>
  );
}

function SuccessPage() {
  const [email, setEmail] = useState(getStoredAccessEmail);
  // Signed in (the account made on the onboarding): the email is already
  // known, so the buyer has nothing to type.
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE_URL}/api/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "me" }) })
      .then((r) => r.json()).then((d) => { if (alive && d?.email) setEmail((current) => current || d.email); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const [status, setStatus] = useState({ loading: false, ok: false, error: "" });
  // "Où as-tu découvert Movento ?", answered in the email form
  // (DiscoveryChoice). Kept for the session so the answer survives the
  // password step's reload.
  const [disc, setDiscState] = useState(() => {
    try { return JSON.parse(window.sessionStorage.getItem(DISCOVERY_PENDING_KEY)) || { source: "", other: "" }; } catch { return { source: "", other: "" }; }
  });
  const setDisc = (next) => {
    setDiscState(next);
    try { window.sessionStorage.setItem(DISCOVERY_PENDING_KEY, JSON.stringify(next)); } catch { /* sent with the claim anyway */ }
  };
  const [discAnswered, setDiscAnswered] = useState(() => { try { return Boolean(window.localStorage.getItem(DISCOVERY_KEY)); } catch { return false; } });
  // Back from the upgrade to lifetime (/upgrade): the full-page question first.
  const [upgradeAsk, setUpgradeAsk] = useState(() => { try { return new URLSearchParams(window.location.search).get("upgrade") === "1"; } catch { return false; } });
  // Which plans the bonus ebook ships with is EBOOK_KINDS' business, not this
  // page's. Unknown plans get it: a paying customer must never be denied by a
  // lookup that merely failed to identify their plan.
  const [ebookEarned, setEbookEarned] = useState(true);
  // Support follows SUPPORT_KINDS, and an unidentified plan does NOT get the
  // contact block — promising support we did not sell is the worse mistake here.
  const [supportEarned, setSupportEarned] = useState(false);
  const [lifetimeOpen, setLifetimeOpen] = useState(false);
  // The add-ons paid with the access (freelance kit, agency licence).
  const [addons, setAddons] = useState([]);
  const [fairUse, setFairUse] = useState(false);

  // What Whop says happened. The embedded checkout sends every finished
  // checkout here, not only the paid ones: an off-site step that was declined
  // or abandoned lands on this exact URL with status=failed or status=canceled.
  // So the outcome is read before anything on this page congratulates anyone —
  // "Paiement confirmé" over a declined card is the one thing this page must
  // never say. Absent means a buyer arrived some other way, which this page has
  // always handled by simply asking for the address.
  const [outcome] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("status") || "";
  });
  // The prompt sold on its own: once open, the buyer goes straight to it.
  const [soloPaid] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("plan") === SOLO.plan);
  // Mollie sends the buyer here whatever became of the payment, refused ones
  // too, so it is asked before saying anything of it: "asking", then "failed" or
  // "canceled", or nothing for a payment that is not lost.
  const [viaWallet, setViaWallet] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return params.get("claim") && (params.get("provider") === "mollie" || params.get("pay") === "wallet") ? "asking" : "";
  });
  useEffect(() => {
    if (!viaWallet) return undefined;
    let alive = true;
    (async () => {
      const claim = new URLSearchParams(window.location.search).get("claim");
      let known = "";
      let why = "";
      for (let n = 0; n < 5 && alive; n += 1) {
        known = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "status", claim }) }).then((r) => r.json()).then((d) => { why = d.reason || ""; return d.status || ""; }).catch(() => "");
        if (known && known !== "open") break;
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      // Anything but a refusal: the form below, which checks again by itself.
      if (alive) setViaWallet(known === "failed" ? (why === "canceled" ? "canceled" : "failed") : "");
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const paymentFailed = outcome === "failed" || outcome === "canceled" || viaWallet === "failed" || viaWallet === "canceled";
  const cancelled = outcome === "canceled" || viaWallet === "canceled";
  // Really back from a payment, and not here from a bookmark or a typed
  // address: only then does the page say a payment went through.
  const [cameFromPayment] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return ["claim", "payment", "checkout_status", "provider", "status", "upgrade", "receipt_id"].some((k) => params.has(k));
  });

  // Prefill from ?email= if the checkout redirect carried it, and log a custom
  // event (separate from the automatic /success pageview) so purchase landings
  // are easy to isolate in Vercel Analytics.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("email");
    if (fromUrl && !email) setEmail(fromUrl);
    // What was just paid changes what lifetime costs.
    try { window.sessionStorage.removeItem(LIFETIME_QUOTE_KEY); } catch { /* storage off */ }
    track("success_page_viewed", {
      fromCheckout: params.get("checkout_status") === "success" || Boolean(params.get("payment")),
      status: params.get("status") || "",
      payment: params.get("payment") || "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clean = (v) => String(v).replace(/[\s\u00AD\u200B-\u200D\u2060\uFEFF]/g, "").toLowerCase();

  // The claim code Mollie's return carries when the buyer has not given an
  // email yet: the form below then asks for it.
  const [mollieClaim] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return params.get("provider") === "mollie" && !params.get("email") ? params.get("claim") || "" : "";
  });

  // Back from Mollie with the email: the payment is confirmed by Mollie's
  // webhook, which can land a few seconds after the buyer does. So the page
  // checks by itself, every few seconds for half a minute, instead of asking
  // the buyer to press a button and read "not yet".
  useEffect(() => {
    // Mollie first says whether it went through.
    if (typeof window === "undefined" || viaWallet) return;
    // Back after the password was given (see unlock): finish opening the
    // access without asking for the email a second time.
    try {
      const resume = window.sessionStorage.getItem("movento_resume_unlock");
      if (resume) window.sessionStorage.removeItem("movento_resume_unlock");
      // Not for an upgrade to lifetime, whose own check follows: the prompts
      // still to pick would send the buyer to the picker before it is open.
      if (resume && new URLSearchParams(window.location.search).get("upgrade") !== "1") { setEmail(resume); unlock(null, resume); return; }
    } catch { /* no storage: the form is still there */ }
    const params = new URLSearchParams(window.location.search);
    const fromUrl = clean(params.get("email") || "");
    if (params.get("provider") !== "mollie" || !fromUrl) return;
    let alive = true;
    (async () => {
      setStatus({ loading: true, ok: false, error: "" });
      for (let attempt = 0; attempt < 10 && alive; attempt += 1) {
        try {
          const r = await fetch(`${API_BASE_URL}/api/verify-access`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: fromUrl }) });
          const d = await r.json().catch(() => ({}));
          if (d.hasAccess) { if (alive) unlock(null, fromUrl); return; }
          // Paid, and the password is asked for (AuthGate): the page reloads
          // once it is given and this runs again, signed in.
          if (d.auth === "login" || d.auth === "setup") { if (alive) setStatus({ loading: false, ok: false, error: "" }); return; }
        } catch {}
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
      if (alive) setStatus({ loading: false, ok: false, error: t("We have not received the payment confirmation yet. If you paid, retry in a minute; if you cancelled, nothing was charged.", "On n'a pas encore re\u00E7u la confirmation du paiement. Si tu as pay\u00E9, r\u00E9essaie dans une minute ; si tu as annul\u00E9, rien n'a \u00E9t\u00E9 pr\u00E9lev\u00E9.") });
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viaWallet]);

  // `address` lets the Mollie return check pass the email it read from the
  // URL: the state set from it is not visible yet in this render's closure.
  async function unlock(e, address) {
    if (e) e.preventDefault();
    const normalized = clean(address || email);
    if (!normalized) { setStatus({ loading: false, ok: false, error: t("Enter the email used at checkout.", "Entre l'email utilisé lors de l'achat.") }); return; }
    setStatus({ loading: true, ok: false, error: "" });
    // Back from Mollie with a claim code: this email is first attached to
    // the payment (api/mollie-claim.js), asking again while Mollie has not
    // confirmed it, and only then is the access checked like any other.
    if (mollieClaim && !address) {
      let claimed = false;
      for (let attempt = 0; attempt < 10 && !claimed; attempt += 1) {
        try {
          const r = await fetch(`${API_BASE_URL}/api/mollie-claim`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ claim: mollieClaim, email: normalized, ...(disc.source ? { discovery: disc } : {}) }) });
          const d = await r.json().catch(() => ({}));
          if (r.status === 202) { await new Promise((resolve) => setTimeout(resolve, 3000)); continue; }
          if (!r.ok) { setStatus({ loading: false, ok: false, error: apiError(d, t("Unable to verify right now. Please retry.", "Vérification impossible pour le moment. Réessaie.")) }); return; }
          claimed = true;
        } catch {
          setStatus({ loading: false, ok: false, error: t("Unable to verify right now. Please retry.", "Vérification impossible pour le moment. Réessaie.") });
          return;
        }
      }
      if (!claimed) { setStatus({ loading: false, ok: false, error: t("Your payment is still being confirmed by Mollie. Retry in a minute.", "Ton paiement est encore en cours de confirmation chez Mollie. Réessaie dans une minute.") }); return; }
    }
    try {
      const response = await fetch(`${API_BASE_URL}/api/verify-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalized }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "error");
      // The purchase is on this email and the password is asked for
      // (AuthGate). The page reloads once it is given; remembered here so this
      // step is taken again by itself, signed in.
      if (data.auth === "login" || data.auth === "setup") {
        try { window.sessionStorage.setItem("movento_resume_unlock", normalized); } catch { /* the buyer clicks again */ }
        setStatus({ loading: false, ok: false, error: "" });
        return;
      }
      // The prompt sold on its own, open: its page, where it is copied.
      const owned = Array.isArray(data.owned) ? data.owned : [];
      if (!data.hasAccess && owned.includes(SOLO.file) && (soloPaid || !(Number(data.credits) > 0))) {
        window.localStorage.setItem("movento_access_email", normalized);
        forgetStartedPayment();
        window.location.assign(promptPath(availablePrompts.find((p) => p.file === SOLO.file)));
        return;
      }
      if (data.hasAccess) {
        window.localStorage.setItem("movento_access_email", normalized);
        forgetStartedPayment();
        setAddons(Array.isArray(data.addons) ? data.addons : []);
        setFairUse(Boolean(data.fairUse));
        setStatus({ loading: false, ok: true, error: "" });
        try {
          const sub = await fetch(`${API_BASE_URL}/api/subscription-status`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: normalized }),
          });
          const subData = await sub.json().catch(() => ({}));
          setEbookEarned(earnedEbook(subData));
          setSupportEarned(earnedSupport(subData));
          setLifetimeOpen(subData?.type === "lifetime");
        } catch { setEbookEarned(true); }
      } else if (Number(data.credits) > 0) {
        // A pack: nothing to unlock here, prompts to pick. Straight to the
        // picker, signed in with this email.
        window.localStorage.setItem("movento_access_email", normalized);
        forgetStartedPayment();
        window.location.assign("/choose");
      } else {
        setStatus({ loading: false, ok: false, error: t("No access found for this email yet. If you just paid, wait a minute and retry — activation can take a moment.", "Aucun accès trouvé pour cet email pour l'instant. Si tu viens de payer, patiente une minute et réessaie — l'activation peut prendre un instant.") });
      }
    } catch (_) {
      setStatus({ loading: false, ok: false, error: t("Unable to verify right now. Please retry.", "Vérification impossible pour le moment. Réessaie.") });
    }
  }

  // The access is open, so the buyer is signed in: the answer given in the
  // email form is recorded (again, harmlessly, when the claim carried it).
  useEffect(() => {
    if (!status.ok || discAnswered || !disc.source) return;
    fetch(`${API_BASE_URL}/api/saas`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "discovery", source: disc.source, other: disc.other }) })
      .then((r) => {
        if (!r.ok) return;
        track("discovery_answer", { source: disc.source, where: "email_form" });
        try { window.localStorage.setItem(DISCOVERY_KEY, disc.source); window.sessionStorage.removeItem(DISCOVERY_PENDING_KEY); } catch {}
        setDiscAnswered(true);
      }).catch(() => {});
  }, [status.ok, discAnswered, disc.source, disc.other]);

  return (
    <main className="relative flex min-h-screen flex-col bg-black text-[#FAFAFA]">
      {status.ok && upgradeAsk && !viaWallet && <UpgradeDiscoveryScreen onClose={() => { setUpgradeAsk(false); try { setDiscAnswered(Boolean(window.localStorage.getItem(DISCOVERY_KEY))); } catch {} }} />}
      <WinbackOffer />
      {/* The MCP, shown to a new member once their access is open. */}
      <MemberOffers email={clean(email)} held={addons} fairUse={fairUse} active={status.ok && !upgradeAsk && !viaWallet} delay={2600} onBought={() => {}} />
      <SiteNav countdown={false} />

      {viaWallet === "asking" ? (
        <section className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-5 pb-24 pt-12 text-center sm:px-8 sm:pt-20"><h1 role="status" className={PAGE_TITLE}>{t("Checking your payment…", "On vérifie ton paiement…")}</h1></section>
      ) : paymentFailed ? (
        <section className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-5 pb-24 pt-12 sm:px-8 sm:pt-20">
          <h1 className={PAGE_TITLE}>{cancelled ? t("Payment cancelled.", "Paiement annulé.") : t("The payment did not go through.", "Le paiement n'est pas passé.")}</h1>
          {/* No charge and no access, said plainly. A buyer who thinks they
              paid and cannot copy a prompt writes to support; a buyer who
              knows the card was declined just pays again. */}
          <p className="mt-5 max-w-lg text-[16.5px] leading-7 text-white/65">
            {cancelled
              ? t("Nothing was charged. You can pick up where you left off whenever you like.", "Rien n'a été prélevé. Tu peux reprendre où tu t'es arrêté quand tu veux.")
              : t("Your bank did not approve it: nothing was charged and no access was opened. You can try again with the same card or another one.", "Ta banque ne l'a pas validé : rien n'a été prélevé et aucun accès n'a été ouvert. Tu peux réessayer avec la même carte ou une autre.")}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href={soloPaid ? "/pricing#solo" : upgradeAsk ? "/upgrade" : "/pricing"} className="inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("Try again", "Réessayer")}</a>
            {/* The one case where a buyer genuinely did pay and still landed
                here: the webhook is the record, so point them at a human
                rather than at the form again. */}
            <a href={supportUrl()} className="inline-flex min-h-11 items-center text-[14.5px] text-white/60 underline decoration-white/30 underline-offset-4 transition hover:text-white">{t("Already charged? Write to us", "Déjà débité ? Écris-nous")}</a>
          </div>
          {!cancelled && <PaymentHelp known={email} />}
        </section>
      ) : (
      <section className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-5 pb-24 pt-12 sm:px-8 sm:pt-20">
        <div className="text-center">
          <h1 className={PAGE_TITLE}>{status.ok ? t("Your access is open.", "Ton accès est ouvert.") : cameFromPayment ? t("Payment confirmed.", "Paiement confirmé.") : t("Open your access.", "Ouvre ton accès.")}</h1>
          <p className="mx-auto mt-4 max-w-md text-[16px] leading-[1.5] text-white/60">{status.ok ? t("Thank you. Your prompts are ready to copy, here and on any device.", "Merci. Tes prompts sont prêts à copier, ici et sur tous tes appareils.") : cameFromPayment ? t("Thank you. One last step to open your access.", "Merci. Encore une étape pour ouvrir ton accès.") : t("Your purchase is tied to the email you paid with.", "Ton achat est lié à l'email utilisé au paiement.")}</p>
          {status.ok && <a href="/#prompts" className="mx-auto mt-7 flex h-[54px] w-full max-w-[340px] items-center justify-center gap-2.5 rounded-full bg-white text-[16px] font-semibold tracking-[-0.015em] text-black transition hover:bg-white/90">{t("See my prompts", "Voir mes prompts")} <Icon name="arrow" className="h-4 w-4" /></a>}
        </div>

        {/* The access to open: gone once it is. */}
        {!status.ok && <div className="mt-8 rounded-[24px] bg-[#101012] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:p-7">
          <div>
            <h2 className="text-[19px] font-medium tracking-[-0.025em] text-[#FAFAFA]">{mollieClaim ? t("Where should we send your access?", "Où envoyer ton accès ?") : t("Your email", "Ton email")}</h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-white/55">{mollieClaim
            ? t("Last step: enter your email. Your access is tied to it: it opens your prompts here and on any device.", "Dernière étape : entre ton email. Ton accès y est lié : il ouvre tes prompts ici et sur tous tes appareils.")
            : t("Enter the email you used at checkout. It opens your prompts on this device and on any other, whenever you like.", "Entre l'email que tu as utilisé au paiement. Il ouvre tes prompts sur cet appareil et sur tous les autres, quand tu veux.")}</p>
            <>
              {!discAnswered && <DiscoveryChoice value={disc} onChange={setDisc} />}
              <form onSubmit={unlock} className="mt-5 flex flex-col gap-3 sm:flex-row">
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="email@example.com" className={`${OFFER_FIELD} min-w-0 flex-none sm:w-auto sm:flex-1`} />
                <button type="submit" disabled={status.loading} className="h-[52px] flex-none rounded-full bg-white px-7 text-[15px] font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60">{status.loading ? t("Checking…", "Vérification…") : t("Unlock", "Débloquer")}</button>
              </form>
              {status.error && <p role="alert" className="mt-3 text-[14.5px] leading-6 text-amber-200">{status.error}</p>}
            </>
        </div>}

        {status.ok && <AddonCards addons={addons} email={clean(email)} className="mt-4" />}

        {status.ok && lifetimeOpen && <a href="/sur-mesure" data-success-monthly className="mt-4 flex min-h-[60px] items-center justify-between gap-4 border-y border-white/12 py-3 text-[16px] tracking-[-0.015em] text-white transition hover:text-white/75">{t("Ask for a made-to-order prompt", "Demander un prompt sur mesure")} <Icon name="arrow" className="h-4 w-4 flex-none" /></a>}

        {/* The clients come up by themselves (MemberOffers); the rest is there. */}
        {status.ok && upsellLeft(addons).length > 0 && <a href="/account#options" className="mt-4 flex min-h-[60px] items-center justify-between gap-4 border-y border-white/12 py-3 text-[16px] tracking-[-0.015em] text-white transition hover:text-white/75">{t("The options for your access", "Les options pour ton accès")} <Icon name="arrow" className="h-4 w-4 flex-none" /></a>}

        {/* Opened without the form (back from the payment with the email, or
            after the password step) and not answered there: the same question,
            right under the access. */}
        {status.ok && !discAnswered && !disc.source && <DiscoverySurvey className="mt-4" onDone={() => setDiscAnswered(true)} />}

        {/* Bonus ebook — on the plans EBOOK_KINDS grants it to */}
        {status.ok && ebookEarned && <EbookCard className="mt-4" />}

        {status.ok && supportEarned && <SupportCard className="mt-4" />}

        <p className="mt-6 text-center text-[14px] leading-6 text-white/55">{t("Keep this email address: it is what opens Movento.", "Garde bien cet email : c'est lui qui ouvre Movento.")}</p>
      </section>
      )}

      <SiteFooter />
    </main>
  );
}

// Creator programme: Movento supplies the footage, the creator edits and posts
// it on their own TikTok and is paid on views. Deliberately a plain page with a
// mailto rather than a form — the first step really is a conversation with
// support, and a form would promise an automated onboarding that does not exist.
// An address that leads nowhere says so, and offers the way on.
function NotFoundPage({ prompt = false }) {
  const latest = newestPrompts(4);
  return (
    <main className="flex min-h-screen flex-col bg-black text-[#FAFAFA]">
      <SiteNav countdown={false} />
      <section className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-12 sm:px-8 sm:pt-20">
        <h1 className={PAGE_TITLE}>{prompt ? t("This prompt is no longer online.", "Ce prompt n'est plus en ligne.") : t("This page does not exist.", "Cette page n'existe pas.")}</h1>
        <p className="mt-4 max-w-lg text-[16.5px] leading-7 text-white/65">{prompt ? t("It was taken down or renamed. New ones are added all the time.", "Il a été retiré ou renommé. De nouveaux arrivent tout le temps.") : t("The address may have changed, or the link has a typo.", "L'adresse a peut-être changé, ou le lien contient une erreur.")}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
          <a href="/prompts" className="inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("See the prompts", "Voir les prompts")}</a>
          <a href={supportUrl()} className="inline-flex min-h-11 items-center text-[14.5px] text-white/60 underline decoration-white/30 underline-offset-4 transition hover:text-white">{t("Write to us", "Nous écrire")}</a>
        </div>
        <h2 className="mt-16 text-[17px] font-medium tracking-[-0.02em] text-white/75">{t("The latest designs", "Les derniers designs")}</h2>
        <div className="mt-5 grid grid-cols-2 items-start gap-x-3 gap-y-5 sm:gap-x-5 lg:grid-cols-4">
          {latest.map((item) => <PreviewCard key={item.file} item={item} onClick={() => window.location.assign(promptPath(item))} />)}
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}

function TikTokPage() {
  const RATE = t("€0.50 per 1,000 views", "0,50 € pour 1 000 vues");
  const mailSubject = encodeURIComponent(t("Movento TikTok programme", "Programme TikTok Movento"));
  const mailBody = encodeURIComponent(
    t(
      "Hi,\n\nI would like to join the Movento TikTok programme (face cam).\n\nMy TikTok account: @\n\nThanks!",
      "Bonjour,\n\nJe souhaite rejoindre le programme TikTok Movento (face cam).\n\nMon compte TikTok : @\n\nMerci !",
    ),
  );
  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${mailSubject}&body=${mailBody}`;

  const steps = [
    {
      title: t("Contact support", "Contacte le support"),
      body: t(
        `Write to ${SUPPORT_EMAIL} with your TikTok handle. We answer and walk you through the whole thing.`,
        `Écris à ${SUPPORT_EMAIL} avec ton pseudo TikTok. On te répond et on t'explique tout.`,
      ),
    },
    {
      title: t("Get your talking points", "Reçois les points à dire"),
      body: t(
        "We send you what to cover about Movento. You say it in your own words — nothing is scripted for you.",
        "On t'envoie ce qu'il faut aborder sur Movento. Tu le dis avec tes mots — rien n'est écrit à ta place.",
      ),
    },
    {
      title: t("Film and post", "Filme et poste"),
      body: t(
        "You film yourself on camera and post on your own TikTok account. A phone is enough.",
        "Tu te filmes face caméra et tu postes sur ton propre compte TikTok. Un téléphone suffit.",
      ),
    },
    {
      title: t("Get paid on views", "Sois payé aux vues"),
      body: t(`${RATE} on the videos you post.`, `${RATE} sur les vidéos que tu publies.`),
    },
  ];

  const cta = (placement) => (
    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
      <a href={mailto} onClick={() => track("tiktok_contact_clicked", { placement })} className="inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("Write to us", "Nous écrire")}</a>
      <span className="text-[15px] text-white/60">{SUPPORT_EMAIL}</span>
    </div>
  );
  // Every part of the page is the same thing: its title on the left, what it
  // says on the right, a hairline above.
  const band = (title, children) => (
    <section className="grid gap-x-12 gap-y-6 border-t border-white/12 py-12 md:grid-cols-[1fr_1.7fr] md:py-16">
      <h2 className="text-[clamp(1.7rem,3.4vw,2.3rem)] font-[380] leading-[1.05] tracking-[-0.045em] text-[#FAFAFA]">{title}</h2>
      <div>{children}</div>
    </section>
  );

  return (
    <main className="min-h-screen bg-black text-[#FAFAFA]">
      <SiteNav countdown={false} />
      <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-8">
        <section className="grid gap-x-12 gap-y-10 pb-14 pt-10 sm:pt-16 md:grid-cols-[1.45fr_1fr] md:items-end md:pb-20">
          <div>
            <h1 className={PAGE_TITLE}>{t("Get paid to talk about Movento", "Sois payé pour parler de Movento")} <span className="text-white/50">{t("on TikTok.", "sur TikTok.")}</span></h1>
            <p className="mt-5 max-w-lg text-[16.5px] leading-7 text-white/65">
              {t(
                "You film yourself on camera, you post on your own account, and you are paid on the views your videos make.",
                "Tu te filmes face caméra, tu postes sur ton propre compte, et tu es payé sur les vues que font tes vidéos.",
              )}
            </p>
            {cta("hero")}
          </div>
          {/* The rate is the offer, so it is the biggest thing on the page. */}
          <p className="md:text-right">
            <span className="block text-[clamp(4.6rem,13vw,8.2rem)] font-[380] leading-[0.86] tracking-[-0.07em] text-[#FAFAFA]">{t("€0.50", "0,50 €")}</span>
            <span className="mt-3 block text-[16px] text-white/60">{t("per 1,000 views", "pour 1 000 vues")}</span>
          </p>
        </section>

        {band(t("What we look for", "Ce qu'on cherche"), (
          <ul className="space-y-4 text-[16.5px] leading-7 text-white/75">
            {[
              t("You appear on camera and you speak. This programme is face cam only.", "Tu apparais à l'écran et tu parles. Ce programme est uniquement du face cam."),
              t("You show what you really built with the prompts.", "Tu montres ce que tu as réellement créé avec les prompts."),
              t("We send you the points to cover, you say them in your own words.", "On t'envoie les points à aborder, tu les dis avec tes mots."),
              t("A phone is enough. No audience, no editing experience, nothing to pay.", "Un téléphone suffit. Pas besoin d'audience, ni de savoir monter, ni d'avancer d'argent."),
            ].map((item) => <li key={item}>{item}</li>)}
          </ul>
        ))}

        {band(t("How it goes", "Comment ça se passe"), (
          <ol className="-mt-1">
            {steps.map((step, i) => (
              <li key={step.title} className="grid grid-cols-[2rem_1fr] border-b border-white/10 py-5 first:pt-0 last:border-0 last:pb-0">
                <span className="text-[16px] leading-7 text-white/50">{i + 1}</span>
                <div>
                  <h3 className="text-[17.5px] font-medium leading-7 tracking-[-0.02em] text-[#FAFAFA]">{step.title}</h3>
                  <p className="mt-0.5 text-[15.5px] leading-6 text-white/65">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        ))}

        {band(t("Ready to start?", "Prêt à commencer ?"), (
          <>
            <p className="max-w-md text-[16.5px] leading-7 text-white/65">{t("Write to us with your TikTok handle. We answer and explain the rest.", "Écris-nous avec ton pseudo TikTok. On te répond et on t'explique la suite.")}</p>
            {cta("footer")}
          </>
        ))}
      </div>
      <SiteFooter />
    </main>
  );
}

// Where a pack buyer picks their prompts.
//
// Deliberately a separate screen rather than a claim on every card: a credit is
// spent for good, and one stray click on a card that says "use my purchase"
// used to burn a third of the purchase with no confirmation and no way back.
// Here the choice is reviewed as a set, and nothing is spent until Confirm.
// The last designs put online, newest first, as the gallery sorts them.
const newestPrompts = (n) => availablePrompts.map((p, i) => ({ p, i })).sort((a, b) => (addedAt(b.p) - addedAt(a.p)) || (a.i - b.i)).slice(0, n).map(({ p }) => p);

// A long gallery drawn a screenful at a time: the next cards are added as the
// reader gets near the end of the ones there are.
function useMore(total, step = 24) {
  const [count, setCount] = useState(step);
  const end = useRef(null);
  useEffect(() => { setCount(step); }, [total, step]);
  useEffect(() => {
    const el = end.current;
    if (!el || count >= total) return undefined;
    if (typeof IntersectionObserver === "undefined") { setCount(total); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setCount((n) => n + step); }, { rootMargin: "1200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [count, total, step]);
  return [count, <div key="more" ref={end} aria-hidden="true" />];
}

function ChoosePromptsPage({ hasAccess = false, packUpgrade = null }) {
  const [email, setEmail] = useState(getStoredAccessEmail);
  const [emailInput, setEmailInput] = useState(getStoredAccessEmail() || "");
  const [state, setState] = useState({ loading: true, credits: 0, owned: [], error: "" });
  const [picked, setPicked] = useState(() => {
    // Arriving from a card carries that prompt through, so the visitor does not
    // have to find again the prompt they were just looking at.
    if (typeof window === "undefined") return new Set();
    const slug = new URLSearchParams(window.location.search).get("pick");
    const match = slug && availablePrompts.find((p) => slugify(p.title) === slug.toLowerCase());
    return new Set(match ? [match.file] : []);
  });
  const [query, setQuery] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [claimed, setClaimed] = useState([]); // files unlocked in this session
  const [copiedFile, setCopiedFile] = useState("");

  const load = React.useCallback(async (address) => {
    if (!address) { setState({ loading: false, credits: 0, owned: [], error: "" }); return; }
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const response = await fetch(`${API_BASE_URL}/api/claim-prompt?email=${encodeURIComponent(address)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(apiError(data, t("Unable to read your purchase.", "Impossible de lire ton achat.")));
      setState({ loading: false, credits: Number(data.credits) || 0, owned: Array.isArray(data.owned) ? data.owned : [], error: "" });
    } catch (error) {
      setState({ loading: false, credits: 0, owned: [], error: error.message });
    }
  }, []);

  useEffect(() => { load(email); }, [email, load]);

  const owned = new Set(state.owned);
  const remaining = state.credits;
  // Never offer a prompt they already own — it would look like a slot spent on
  // something they can already copy.
  const pickable = availablePrompts.filter((p) => !owned.has(p.file));
  const shown = searchIn(pickable, query);

  const [count, more] = useMore(shown.length);

  function toggle(file) {
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(file)) next.delete(file);
      else if (next.size < remaining) next.add(file);
      return next;
    });
  }

  async function confirm() {
    if (!picked.size || confirming) return;
    setConfirming(true);
    setState((s) => ({ ...s, error: "" }));
    const done = [];
    try {
      // One request per prompt: each claim is atomic server-side, so a failure
      // half way leaves the prompts already claimed claimed, and the rest of the
      // credits untouched.
      for (const file of picked) {
        const response = await fetch(`${API_BASE_URL}/api/claim-prompt`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, file }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(apiError(data, t("Unable to unlock this prompt.", "Impossible de débloquer ce prompt.")));
        done.push({ file, prompt: data.prompt });
        track("prompt_pack_claimed", { prompt: file });
      }
      setClaimed(done);
      setPicked(new Set());
      await load(email);
    } catch (error) {
      setState((s) => ({ ...s, error: error.message }));
      setClaimed(done);
      await load(email);
    } finally {
      setConfirming(false);
    }
  }

  async function copyClaimed(entry) {
    const copied = await copyTextToClipboard(entry.prompt);
    if (!copied) return;
    setCopiedFile(entry.file);
    setTimeout(() => setCopiedFile(""), 1600);
  }

  return (
    <main className="relative flex min-h-screen flex-col bg-black text-[#FAFAFA]">
      <SiteNav countdown={false} />
      <section className={`relative z-10 mx-auto min-h-[calc(100svh-84px)] w-full max-w-6xl px-4 pt-10 sm:px-8 sm:pt-16 ${remaining > 0 ? "pb-36" : "pb-20"}`}>
        <h1 className={`${PAGE_TITLE} px-1`}>{hasAccess ? t("Every prompt is already yours.", "Tous les prompts sont déjà à toi.") : claimed.length && !remaining ? t("Your prompts are ready.", "Tes prompts sont prêts.") : t("Choose your prompts.", "Choisis tes prompts.")}</h1>

        {hasAccess ? (
          <>
            <p className="mt-4 max-w-lg px-1 text-[16px] leading-7 text-white/65">{t("Your access opens the whole library: there is nothing to choose here, copy the ones you like.", "Ton accès ouvre toute la bibliothèque : il n'y a rien à choisir ici, copie ceux qui te plaisent.")}</p>
            <a href="/prompts" className="mx-1 mt-7 inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("See the prompts", "Voir les prompts")}</a>
          </>
        ) : (
          (!email || remaining > 0) && <p className="mt-4 max-w-lg px-1 text-[16px] leading-7 text-white/65">{t("Tap the ones you want, then confirm. Nothing is used up before that.", "Touche ceux que tu veux, puis confirme. Rien n'est décompté avant.")}</p>
        )}

        {/* No email on this device: the purchase is tied to the address used at
            checkout, so that is the way in. */}
        {!hasAccess && !email && (
          <form
            onSubmit={(e) => { e.preventDefault(); const clean = cleanEmail(emailInput); if (!clean) return; window.localStorage.setItem("movento_access_email", clean); setEmail(clean); }}
            className="mt-9 max-w-xl px-1"
          >
            <label htmlFor="choose-email" className="text-[15px] leading-6 text-white/65">{t("The email you bought with", "L'email utilisé lors de l'achat")}</label>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input id="choose-email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} type="email" required inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="email@example.com" className="h-[52px] w-full min-w-0 flex-none rounded-[14px] border border-white/15 bg-[#0c0c0e] px-4 text-[16px] text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/45 sm:w-auto sm:flex-1" />
              <button type="submit" className="h-[52px] rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("Continue", "Continuer")}</button>
            </div>
          </form>
        )}

        {!hasAccess && email && state.loading && !claimed.length && <p role="status" className="mt-10 px-1 text-[16px] text-white/60">{t("One moment…", "Un instant…")}</p>}

        {!hasAccess && email && (!state.loading || claimed.length > 0) && (
          <>
            {claimed.length > 0 && (
              <div role="status" className="mt-8">
                <p className="px-1 text-[16px] leading-7 text-white/65">{claimed.length > 1 ? t(`${claimed.length} prompts unlocked, yours for good. Tap one to copy it.`, `${claimed.length} prompts débloqués, à toi pour de bon. Touche-en un pour le copier.`) : t("Prompt unlocked, yours for good. Tap it to copy it.", "Prompt débloqué, à toi pour de bon. Touche-le pour le copier.")}</p>
                {/* The same cards again, not a list of names: this is the
                    moment the buyer sees what they just bought, and the whole
                    card copies so the button is a reminder, not the only way. */}
                <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 lg:grid-cols-3">
                  {claimed.map((entry) => {
                    const item = availablePrompts.find((p) => p.file === entry.file);
                    if (!item) return null;
                    return (
                      <PreviewCard
                        key={entry.file}
                        item={item}
                        onClick={() => copyClaimed(entry)}
                        badge={<span className={`flex h-9 flex-none items-center rounded-full px-3.5 text-[13.5px] font-semibold transition ${copiedFile === entry.file ? "bg-white/15 text-white" : "bg-white text-black"}`}>{copiedFile === entry.file ? t("Copied", "Copié") : t("Copy", "Copier")}</span>}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {state.error && <p role="alert" className="mt-6 max-w-xl px-1 text-[15px] leading-6 text-rose-300">{state.error}</p>}

            {remaining === 0 ? (
              <div className="mt-8 px-1">
                {!claimed.length && (
                  <p className="max-w-lg text-[16px] leading-7 text-white/65">
                    {state.owned.length
                      ? t("Nothing left to choose: your prompts are open in the gallery.", "Plus rien à choisir : tes prompts sont ouverts dans la galerie.")
                      : <>{t("No purchase found on", "Aucun achat trouvé sur")} <span className="break-all text-white">{email}</span>. {t("If you paid with another email, use that one.", "Si tu as payé avec un autre email, utilise celui-là.")}</>}
                  </p>
                )}
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <a href="/prompts" className="inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{t("Go to the gallery", "Aller à la galerie")}</a>
                  {!claimed.length && !state.owned.length && <button type="button" onClick={() => { setEmail(""); setEmailInput(""); }} className="inline-flex min-h-11 items-center text-[14.5px] text-white/60 underline decoration-white/30 underline-offset-4 transition hover:text-white">{t("Use another email", "Utiliser un autre email")}</button>}
                </div>
                <PackUpgrade quote={packUpgrade} from="choose" className="mt-10 max-w-2xl" />
              </div>
            ) : (
              <>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  type="search"
                  placeholder={t("Search a prompt…", "Chercher un prompt…")}
                  aria-label={t("Search a prompt", "Chercher un prompt")}
                  className="mt-7 h-[52px] w-full max-w-xl rounded-[14px] border border-white/15 bg-[#0c0c0e] px-4 text-[16px] text-[#FAFAFA] outline-none placeholder:text-white/50 focus:border-white/45"
                />

                {/* The real preview cards, not a list of titles: nobody picks
                    three prompts out of a hundred and fifty from their names.
                    Passing onClick and no onPreview turns the whole card into
                    the toggle. */}
                <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 lg:grid-cols-3">
                  {shown.slice(0, count).map((item) => {
                    const isPicked = picked.has(item.file);
                    const full = !isPicked && picked.size >= remaining;
                    return (
                      <div key={item.file} className={`rounded-[16px] transition duration-200 ${isPicked ? "outline outline-2 outline-offset-4 outline-white" : ""} ${full ? "opacity-40" : ""}`}>
                        <PreviewCard
                          item={item}
                          pressed={isPicked}
                          onClick={() => toggle(item.file)}
                          badge={<span aria-hidden="true" className={`grid h-7 w-7 flex-none place-items-center rounded-full transition ${isPicked ? "bg-white text-black" : "text-transparent shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.4)]"}`}><Icon name="check" className="h-4 w-4" /></span>}
                        />
                        {item.demo && <a href={item.demo} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center px-0.5 text-[13.5px] text-white/60 underline decoration-white/25 underline-offset-4 transition hover:text-white sm:px-1">{t("Open the site", "Ouvrir le site")}</a>}
                      </div>
                    );
                  })}
                </div>
                {more}
                {!shown.length && <p className="mt-8 text-[15px] text-white/60">{t("No prompt matches that search.", "Aucun prompt ne correspond à cette recherche.")}</p>}

                {/* The count and the button, always under the thumb. */}
                <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/12 bg-[#0b0b0d] px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 sm:px-8">
                  <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
                    <p aria-live="polite" className="min-w-0 text-[15px] leading-5 text-white/65"><span className="block text-[17px] font-medium tracking-[-0.02em] text-white">{t(`${picked.size} of ${remaining} chosen`, `${picked.size} sur ${remaining} choisi${picked.size > 1 ? "s" : ""}`)}</span>{picked.size < remaining ? t(`${remaining - picked.size} to go`, `encore ${remaining - picked.size}`) : t("that's all of them", "le compte est bon")}</p>
                    <button type="button" onClick={confirm} disabled={!picked.size || confirming} className="h-[52px] flex-none rounded-[14px] bg-white px-6 text-[16px] font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/55">
                      {confirming ? t("Unlocking…", "Déblocage…") : t("Unlock", "Débloquer")}
                    </button>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}

// ---------------------------------------------------------------------------
// The seller's legal identity, shown on every legal page. Filled in by the
// owner; an empty field is simply left out, never replaced by a placeholder,
// so nothing on these pages pretends to a detail that is not there.
const LEGAL = {
  name: "", // legal name, exactly as in the payment accounts (person or company)
  status: "", // e.g. "Entrepreneur individuel (micro-entreprise)"
  siret: "",
  address: "",
  email: "movento.dev@gmail.com",
  refundDays: 14,
};
// Who takes the payment, as the CGV must say. Read from the same setting as
// the line-up, at build time.
const PAYMENT_PROVIDER = (() => {
  const p = String(import.meta.env.CHECKOUT_PROVIDER || "").trim().toLowerCase();
  if (p === "mollie") return { name: "Mollie B.V.", role: "prestataire de paiement" };
  if (p === "paddle") return { name: "Paddle.com", role: "revendeur agréé et marchand officiel (Merchant of Record)" };
  return { name: "Gumroad, Inc.", role: "plateforme de vente" };
})();

// The foot of the home and pricing pages: the mark and what it is, the links
// in three short columns, and the legal line under a hairline.
function SiteFooter({ className = "" }) {
  const columns = [
    [t("Product", "Produit"), [["/#prompts", t("Prompts", "Prompts")], ["/vote", t("Vote for the next one", "Vote pour le prochain")], ["/backgrounds", "Backgrounds"], ["/pricing", t("Pricing", "Tarifs")], ["/prompt-sur-mesure", t("Made-to-order prompt", "Prompt sur mesure")], ["/tiktok", t("Monetize TikTok", "Monétise TikTok")]]],
    [t("Guides", "Guides"), lang === "fr"
      ? [["/fr/prompt-site-web-3d", "Site web 3D"], ["/fr/site-web-anime-au-scroll", "Site animé au scroll"], ["/fr/prompt-landing-page", "Landing page"], ["/fr/prompt-site-e-commerce", "Site e-commerce"], ["/fr/prompt-lovable", "Prompts Lovable"], ["/fr/", "Tous les guides"]]
      : [["/en/3d-website-prompts", "3D websites"], ["/en/scroll-animation-website-prompts", "Scroll animation"], ["/en/landing-page-prompts", "Landing pages"], ["/en/ecommerce-website-prompts", "E-commerce"], ["/en/lovable-prompts", "Lovable prompts"], ["/en/", "All guides"]]],
    [t("Account", "Compte"), [["/account", t("My account", "Mon compte")], ["/subscription", t("My subscription", "Mon abonnement")], [supportUrl(), t("Contact", "Nous écrire")]]],
    [t("Legal", "Légal"), [["/cgv", t("Terms of sale", "CGV")], ["/remboursement", t("Refunds", "Remboursement")], ["/confidentialite", t("Privacy", "Confidentialité")], ["/mentions-legales", t("Legal notice", "Mentions légales")]]],
  ];
  return (
    <footer className={`relative z-10 mt-10 ${className}`}>
      <div aria-hidden="true" className="mx-auto h-px max-w-7xl bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.14)_20%,rgba(255,255,255,0.14)_80%,transparent)]" />
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-9 px-6 py-12 lg:grid-cols-[1.4fr_repeat(4,1fr)] lg:px-8">
        <div className="col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-6 text-white/60">{t("Premium prompts to build, with AI, the sites your clients pay for.", "Des prompts premium pour créer, avec l'IA, les sites que tes clients paient.")}</p>
        </div>
        {columns.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <p className="text-[14px] font-medium tracking-[-0.01em] text-[#FAFAFA]">{title}</p>
            <ul className="mt-2.5">
              {links.map(([href, label]) => (
                <li key={href}><a href={href} className="-mx-1 inline-flex min-h-9 items-center px-1 text-[14.5px] text-white/60 transition hover:text-[#FAFAFA]">{label}</a></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 border-t border-white/[0.08] px-6 py-4 text-[13px] text-white/55 sm:flex-row lg:px-8">
        <p>© {new Date().getFullYear()} movento.dev. {t("All rights reserved.", "Tous droits réservés.")}</p>
        {/* Full reload on purpose: `lang` is resolved once at module load. */}
        <a href={`?lang=${lang === "fr" ? "en" : "fr"}`} hrefLang={lang === "fr" ? "en" : "fr"} className="inline-flex min-h-11 items-center px-2 font-medium text-white/75 transition hover:text-[#FAFAFA]">{lang === "fr" ? "English" : "Français"}</a>
      </div>
    </footer>
  );
}


// Terms of sale, refunds, privacy, legal notice (src/LegalPages.jsx): their
// text is only loaded by whoever opens one.
function LegalRoute({ page }) {
  const c = {
    ADDONS, AI_EDITS_INCLUDED, CUSTOM_ORDER_HOURS, CUSTOM_ORDER_PRICE, CUSTOM_PROMPTS_INCLUDED, CUSTOM_PROMPT_HOURS, DOLLARS_ON, LEGAL, LIFETIME_ON_SALE, LIFETIME_PROMPT_DAYS,
    MCP_DAILY_PROMPTS, MCP_PRICE, MONTHLY_DAILY_COPIES, PAYMENT_PROVIDER, PRICE_LIFETIME_STANDARD, PRICING_B_LIFETIME, pricingTestOn,
    PRICE_MONTH: termOf("m1").price, SOLO, UPSELL_ALL_PRICE, UPSELL_PAIR_PRICE, eur, lifetimePriceRises, lifetimePromptPrice,
  };
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-black" />}>
      <LegalPages page={page} lang={lang} c={c} nav={<SiteNav countdown={false} />} footer={<SiteFooter />} />
    </React.Suspense>
  );
}


// Real customer quotes only, reproduced as they were written and attributed to
// buyers who agreed to be named. The section hides itself while this list is
// empty, so nothing invented ever ends up on the page.
// Every quote here is a real message from a buyer, reproduced word for word.
// Entries without a name are published unattributed rather than signed with an
// invented one; `highlight` only ever restates a figure the quote itself gives.
const TESTIMONIALS = [
  {
    id: "vente-800",
    name: null,
    highlight: t("First site sold €800", "Premier site vendu 800 €"),
    quote: "Je n'avais jamais codé de ma vie. Après avoir utilisé les prompts de Movento, j'ai créé mon premier site et je l'ai vendu 800 €. Je ne pensais vraiment pas que c'était possible.",
    quoteEn: "I had never written a line of code in my life. After using Movento's prompts I built my first site and sold it for €800. I really did not think that was possible.",
  },
  {
    id: "vente-1000",
    name: null,
    highlight: t("€1,000 for a first project", "1 000 € pour un premier projet"),
    quote: "Je partais de zéro en développement. Grâce aux prompts, j'ai pu livrer un site professionnel à un client et encaisser 1 000 € pour mon premier projet.",
    quoteEn: "I was starting from zero in development. Thanks to the prompts I delivered a professional site to a client and took €1,000 for my first project.",
  },
  {
    id: "vente-900",
    name: null,
    highlight: t("First sale at €900", "Première vente à 900 €"),
    quote: "J'ai lancé mon activité sans compétences techniques. Les prompts m'ont permis de créer des sites que mes clients adorent, et j'ai signé ma première vente à 900 €.",
    quoteEn: "I started my business with no technical skills. The prompts let me build sites my clients love, and I closed my first sale at €900.",
  },
  {
    id: "plusieurs-projets",
    name: null,
    highlight: t("Several projects sold", "Plusieurs projets vendus"),
    quote: "Avant, je n'osais pas proposer de création de sites parce que je ne savais pas coder. Aujourd'hui, j'ai déjà vendu plusieurs projets en utilisant uniquement les prompts.",
    quoteEn: "I used to avoid offering website work because I could not code. Today I have already sold several projects using nothing but the prompts.",
  },
  {
    id: "thomas-morel",
    name: "Thomas Morel",
    role: t("Freelance web designer", "Freelance web designer"),
    quote: "Franchement impressionné. J'ai créé un site premium avec Claude en moins d'une heure grâce aux prompts de Movento. Le résultat était largement au niveau de ce que je faisais en plusieurs jours. J'ai même signé un client quelques jours après. L'investissement est rentabilisé très vite.",
    quoteEn: "Genuinely impressed. I built a premium site with Claude in under an hour using Movento's prompts. The result easily matched what used to take me several days. I even signed a client a few days later. It pays for itself very quickly.",
  },
  {
    id: "lucas-bernard",
    name: "Lucas Bernard",
    role: t("Web agency", "Agence web"),
    quote: "On utilise Movento pour accélérer la création de maquettes et gagner du temps sur les premiers jets. Les prompts sont très bien structurés et permettent d'obtenir des designs modernes sans partir d'une page blanche. C'est devenu un outil indispensable dans notre workflow.",
    quoteEn: "We use Movento to speed up mockups and save time on first drafts. The prompts are very well structured and produce modern designs without starting from a blank page. It has become essential to our workflow.",
  },
  {
    id: "maxime-rousse",
    name: "Maxime Rousse",
    role: t("Beginner", "Débutant"),
    quote: "Je n'avais quasiment aucune expérience avec Claude avant de découvrir Movento. Les prompts sont simples à utiliser et le rendu est bluffant. J'ai réussi à créer mon premier site professionnel en quelques heures seulement. Je recommande à tous ceux qui veulent vendre des sites rapidement.",
    quoteEn: "I had almost no experience with Claude before finding Movento. The prompts are simple to use and the result is stunning. I built my first professional site in a matter of hours. I recommend it to anyone who wants to sell sites fast.",
  },
];


// The title every section of the pricing page opens on.
const SECTION_TITLE = "text-balance text-[clamp(2rem,4.8vw,3.2rem)] font-[380] leading-[1.02] tracking-[-0.05em] text-[#FAFAFA]";

// The product itself, right after its price: the newest designs, each opening
// on its own page.
function PricingShowcase() {
  return (
    <section className="relative z-10 mx-auto max-w-6xl border-t border-white/12 px-5 py-14 sm:px-8 lg:py-20">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 className={SECTION_TITLE}>{t("The latest designs.", "Les derniers designs.")}</h2>
        <a href="/prompts" className="inline-flex min-h-11 items-center text-[16px] text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white">{t(`See all ${availablePrompts.length}`, `Voir les ${availablePrompts.length}`)}</a>
      </div>
      <div className="mt-8 grid grid-cols-2 items-start gap-x-3 gap-y-5 sm:gap-x-5 lg:grid-cols-4">
        {newestPrompts(8).map((item) => <PreviewCard key={item.file} item={item} onClick={() => { track("pricing_design_opened", { prompt: item.title }); window.location.assign(promptPath(item)); }} />)}
      </div>
    </section>
  );
}

// How many cards from the top of the catalogue count as "new": about the last
// month of additions at the current pace.
const NEW_PROMPT_COUNT = 24;
// Category chips, most populated first, only those with enough cards that
// picking one does not land on a near-empty page.
const GALLERY_CATEGORIES = Object.entries(availablePrompts.reduce((acc, p) => ((acc[p.category] = (acc[p.category] || 0) + 1), acc), {}))
  .filter(([, n]) => n >= 4)
  .sort((a, b) => b[1] - a[1])
  .map(([c]) => c);

// What a one-off site goes for at a freelancer or a small agency: the range
// the testimonials on this page land in (800, 900, 1 000 €). Set next to what
// Movento costs, line by line, with no arithmetic that a new price could make
// false.
function PriceCompare({ onPick, reselling }) {
  const rows = [
    [t("Price", "Prix"), inTheirs(t("€800 to €2,000, for every site", "800 à 2 000 €, à chaque site")), `${eur(FEATURED_OFFER.price)} ${FEATURED_OFFER.banner}, ${t("for as many sites as you like", "pour autant de sites que tu veux")}`],
    [t("Time", "Délai"), t("Two to six weeks", "Deux à six semaines"), t("An afternoon", "Un après-midi")],
    [t("Designs", "Designs"), t("One", "Un seul"), t(`All ${availablePrompts.length}, and every new one`, `Les ${availablePrompts.length}, et tous les nouveaux`)],
  ];
  return (
    <section className="relative z-10 mx-auto max-w-6xl border-t border-white/12 px-5 py-14 sm:px-8 lg:py-20">
      <h2 className={`${SECTION_TITLE} max-w-[18ch]`}>{t("A website sells for", "Un site se vend entre")} {inTheirs(t("€800 to €2,000.", "800 et 2 000 €."))}</h2>
      <p className="mt-4 max-w-xl text-[16.5px] leading-7 text-white/65">{t("That is what a freelancer or a small agency charges for one showcase site.", "C'est ce qu'un freelance ou une petite agence facture pour un seul site vitrine.")}</p>
      <dl className="mt-10">
        <div aria-hidden="true" className="hidden grid-cols-[0.7fr_1fr_1.3fr] gap-6 pb-3 text-[15px] text-white/60 md:grid"><span /><span>{t("A site made for you", "Un site fait pour toi")}</span><span className="text-white">Movento</span></div>
        {rows.map(([label, them, us]) => (
          <div key={label} className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-white/12 py-5 md:grid-cols-[0.7fr_1fr_1.3fr]">
            <dt className="col-span-2 text-[15px] leading-6 text-white/60 md:col-span-1">{label}</dt>
            <dd className="text-[16px] leading-6 text-white/60"><span className="mb-0.5 block text-[13.5px] text-white/55 md:hidden">{t("A site made for you", "Un site fait pour toi")}</span>{them}</dd>
            <dd className="text-[16px] font-medium leading-6 text-[#FAFAFA]"><span className="mb-0.5 block text-[13.5px] font-normal text-white/55 md:hidden">Movento</span>{us}</dd>
          </div>
        ))}
      </dl>
      {reselling && <p className="mt-6 max-w-xl border-t border-white/12 pt-6 text-[16.5px] leading-7 text-white/65">{t("To sell your sites, an ebook comes with your access: setting a price, writing the offer, handling the client, delivering and getting paid.", "Pour vendre tes sites, un ebook est offert avec ton accès : fixer un prix, rédiger l'offre, gérer le client, livrer et te faire payer.")}</p>}
      <button type="button" onClick={onPick} className="mt-8 inline-flex h-[52px] items-center rounded-[14px] bg-white px-7 text-[16px] font-semibold text-black transition hover:bg-white/90">{SEE_PLANS}</button>
    </section>
  );
}

function Testimonials() {
  // Signed ones first; six of them, four on a phone.
  const items = [...TESTIMONIALS].sort((a, b) => (b.name ? 1 : 0) - (a.name ? 1 : 0)).slice(0, 6);
  if (!items.length) return null;
  return (
    <section className="relative z-10 mx-auto max-w-6xl border-t border-white/12 px-5 py-14 sm:px-8 lg:py-20">
      <h2 className={SECTION_TITLE}>{t("What buyers say.", "Ce qu'en disent les acheteurs.")}</h2>
      <div className="mt-8 grid gap-x-10 md:grid-cols-3">
        {items.map((review, i) => (
          <figure key={review.id} className={`flex flex-col border-t border-white/12 py-6 ${i > 3 ? "max-md:hidden" : ""}`}>
            <blockquote className="flex-1 text-[16px] leading-7 text-white/80">{lang === "fr" ? glue(`« ${review.quote} »`) : `“${review.quoteEn || review.quote}”`}</blockquote>
            <figcaption className="mt-4 text-[14.5px] leading-6 text-white/60"><span className="text-white">{review.name || t("Movento customer", "Client Movento")}</span>{review.role && <>, {review.role}</>}{lang !== "fr" && review.quoteEn && <span className="block">Translated from French</span>}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

// Ticks once a second while a real deadline is ahead. Returns null when there
// is no deadline or it has passed, so callers drop the countdown entirely
// rather than freezing on 00:00:00.
function useCountdownParts(iso) {
  const target = useMemo(() => {
    if (!iso) return null;
    const ms = Date.parse(iso);
    return Number.isNaN(ms) ? null : ms;
  }, [iso]);

  const [left, setLeft] = useState(() => (target ? Math.max(0, target - Date.now()) : 0));

  useEffect(() => {
    if (!target) return;
    setLeft(Math.max(0, target - Date.now()));
    const id = window.setInterval(() => setLeft(Math.max(0, target - Date.now())), 1000);
    return () => window.clearInterval(id);
  }, [target]);

  if (!target || left <= 0) return null;
  const total = Math.floor(left / 1000);
  return { d: Math.floor(total / 86400), h: Math.floor((total % 86400) / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 };
}

const pad2 = (n) => String(n).padStart(2, "0");

function useCountdown(iso) {
  const parts = useCountdownParts(iso);
  if (!parts) return null;
  const clock = `${pad2(parts.h)}:${pad2(parts.m)}:${pad2(parts.s)}`;
  return parts.d > 0 ? `${parts.d}${t("d", "j")} ${clock}` : clock;
}


// The offer floating at the bottom of /pricing, the same capsule as on the
// home page. The countdown is appended only when a real deadline is
// configured; otherwise the offer stands on its own rather than inventing an
// urgency.
function PricingBanner({ onPick }) {
  const countdown = useCountdown(LAUNCH_OFFER_ENDS_AT);
  const tail = countdown ? t(`${countdown} left`, `plus que ${countdown}`) : null;

  // Out of the way while the plan cards are on screen: it would only repeat
  // the price they are already showing.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const plans = document.getElementById("plans");
    if (!plans || typeof IntersectionObserver === "undefined") { setShown(true); return undefined; }
    const io = new IntersectionObserver(([entry]) => setShown(!entry.isIntersecting));
    io.observe(plans);
    return () => io.disconnect();
  }, []);

  return (
    <AnimatePresence>
      {shown && (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-3">
          <div className="pointer-events-auto flex w-full max-w-[600px] items-center gap-3 rounded-full bg-[#0c0c0e]/85 py-2 pl-5 pr-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),0_24px_60px_-20px_rgba(0,0,0,1)] backdrop-blur-xl">
            <p className="min-w-0 flex-1 truncate text-[13px] text-white/60">
              {/* The plan the page puts forward, priced exactly as its card is. */}
              {MONTH_ONLY ? <>{t("Every prompt", "Tous les prompts")} · <span className="font-semibold text-white">{eur(termOf("m1").price)}</span> {t("a month", "par mois")}</> : <>{LIFETIME_RISES && <span className="hidden sm:inline"><span className="font-semibold text-white">{t("Limited offer", "Offre limitée")}</span> · </span>}<span className={BLACK_FRIDAY ? "hidden sm:inline" : ""}>{t("lifetime access", "accès à vie")} · </span><span className="font-semibold text-white">{eur(PRICE_LIFETIME)}</span></>}{LIFETIME_RISES && <span className="hidden sm:inline"> · {t(`${eur(PRICE_LIFETIME_STANDARD)} from 2 Jan.`, `${eur(PRICE_LIFETIME_STANDARD)} à partir du 2 janvier`)}</span>}{BLACK_FRIDAY && <span className="hidden sm:inline"> · {t(`${eur(PRICE_LIFETIME_NEXT)} from 1 Dec.`, `${eur(PRICE_LIFETIME_NEXT)} dès le 1er déc.`)}</span>}{tail ? <> · {tail}</> : null}
            </p>
            <button
              onClick={() => {
                track("pricing_banner_click", { countdown: Boolean(countdown), ...refProps() });
                onPick?.();
              }}
              className="group inline-flex flex-none items-center gap-2 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-[13px] font-semibold text-black transition hover:bg-white/90"
            >
              {SEE_PLANS} <span className="grid h-7 w-7 place-items-center rounded-full bg-black text-white"><Icon name="arrow" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// The automatic discount as a popup on /pricing. Shown once per session and
// after a delay, so it lands on a visitor who is already reading rather than
// interrupting the page load — and never again on the same visit.
const PROMO_POPUP_KEY = "movento_christmas_popup_2026";

function PromoPopup({ onPick, welcome, onActivate, seconds }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!CHRISTMAS_PROMO) return undefined;
    try { if (sessionStorage.getItem(PROMO_POPUP_KEY)) return undefined; } catch {}
    const timer = setTimeout(() => { setOpen(true); track("christmas_popup_shown"); try { sessionStorage.setItem(PROMO_POPUP_KEY, "1"); } catch {} }, 2600);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    closeRef.current?.focus();
    const key = (event) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); previous?.focus?.(); };
  }, [open]);
  return (
    <AnimatePresence>{open && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="promo-popup-title" initial={{ opacity: 0, y: 20, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 15 }} onClick={(event) => event.stopPropagation()} className="relative max-h-[90dvh] w-full max-w-[470px] overflow-y-auto rounded-[28px] border border-[#dfc78d]/25 bg-[#111715] px-6 pb-6 pt-16 text-center shadow-[0_30px_120px_rgba(0,0,0,.8)] sm:px-8 sm:pb-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgba(33,114,75,.38),transparent_72%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-12 overflow-hidden">
          <svg viewBox="0 0 470 40" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-10 w-full"><path d="M-10 2 Q 115 45 235 9 Q 355 45 480 2" fill="none" stroke="#839b76" strokeWidth="1.5" /></svg>
          <div className="absolute inset-x-0 top-[15px] flex justify-around px-2">{["#ffdc81", "#f36969", "#8ee5ba", "#ffd879", "#8dcfff", "#f17777", "#ffe39a", "#9ee4c4", "#ffce70"].map((color, i) => <span key={i} className="h-2.5 w-2 rounded-full motion-safe:animate-pulse" style={{ backgroundColor: color, boxShadow: `0 0 10px 3px ${color}88`, animationDelay: `${i * 170}ms`, transform: `translateY(${[0,7,10,9,2,9,10,7,0][i]}px)` }} />)}</div>
        </div>
        <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label={t("Close", "Fermer")} className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white/75 hover:text-white focus-visible:outline-2 focus-visible:outline-white"><Icon name="close" className="h-4 w-4" /></button>
        <div className="relative"><span aria-hidden="true" className="text-[36px]">🎁</span>
          <p className="mt-3 text-[11px] font-bold uppercase tracking-[.2em] text-[#edcf86]">{t("Christmas offer", "Offre de Noël")}</p>
          <h2 id="promo-popup-title" className="mt-3 text-[clamp(1.7rem,6vw,2.4rem)] font-semibold leading-[1.05] tracking-[-.04em] text-white">{t("Your prompts, for life.", "Tes prompts, pour la vie.")}</h2>
          <p className="mt-3 text-sm leading-6 text-white/65">{t("Enjoy unlimited access to the prompt library with a single payment.", "Profite de l’accès illimité à la bibliothèque de prompts en un seul paiement.")}</p>
          <div className="mt-5 flex flex-wrap items-baseline justify-center gap-3"><span className="text-3xl font-semibold text-white/55 line-through">{eur(PRICE_LIFETIME_STANDARD)}</span><span className="text-5xl font-bold tracking-[-.05em] text-white">{eur(PRICE_LIFETIME - (welcome ? 10 : 0))}</span><span className="text-sm text-white/60">{t("once", "une fois")}</span></div>
          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#e7d18f]/30 bg-white/[0.05] p-4 text-left"><input type="checkbox" checked={!!welcome} disabled={busy || !!welcome} onChange={async () => { setBusy(true); setError(""); try { await onActivate(); } catch (e) { setError(e.message); } finally { setBusy(false); } }} className="mt-1 h-5 w-5 shrink-0 accent-emerald-400" /><span className="text-sm font-semibold text-white">{busy ? "Activation…" : welcome ? "Réduction activée !" : "Activer mon offre de bienvenue : −10 €"}<span className="mt-1 block text-xs font-normal leading-5 text-white/60">{welcome ? `Valable encore ${seconds} s.` : "Accès à vie à 89 € pendant 2 minutes après activation."}</span></span></label>{error && <p role="alert" className="mt-2 text-xs text-red-300">{error}</p>}
          <PromoCountdown end={CHRISTMAS_PROMO_END} className="mt-5 text-left" />
          <button type="button" onClick={() => { track("christmas_popup_cta"); setOpen(false); onPick?.(); }} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#f7e1a3] px-5 text-sm font-bold text-[#162217] transition hover:bg-[#ffedbe] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{t("See the offers", "Voir les offres")} <Icon name="arrow" className="h-4 w-4" /></button>
          <button type="button" onClick={() => setOpen(false)} className="mt-2 min-h-10 px-4 text-xs text-white/55 hover:text-white">{t("Later", "Plus tard")}</button>
        </div>
      </motion.div>
    </motion.div>}</AnimatePresence>
  );
}


// ---- the paywall for who comes from the onboarding: how it goes from here
// (their profile and the designs picked for them are on the onboarding's
// last screen, src/saas/Onboarding.jsx Recap).
function HowItGoes({ from }) {
  const shop = from.pour === "shop";
  const steps = shop
    ? [
      [t("Pick your design", "Tu choisis ton design"), t(`Among the ${availablePrompts.length}, the one that looks like you.`, `Parmi les ${availablePrompts.length}, celui qui te ressemble.`)],
      [t("Paste the prompt", "Tu colles le prompt"), t("Into Claude, Lovable or Cursor: it describes your whole site, section by section.", "Dans Claude, Lovable ou Cursor : il décrit tout ton site, section par section.")],
      [t("Your site is ready", "Ton site est prêt"), t("Put your texts and photos in, and it goes online.", "Tu y mets tes textes et tes photos, et il part en ligne.")],
    ]
    : [
      [t("Pick a design", "Choisis un design"), t("A different style for every client.", "Un style différent pour chaque client.")],
      [t("Paste the prompt", "Colle le prompt"), t("Fonts, colors, animations: everything is described.", "Polices, couleurs, animations : tout est décrit.")],
      [t("Deliver faster", "Livre plus vite"), t("A premium base in minutes, to tailor to the client.", "Une base premium en quelques minutes, à adapter au client.")],
    ];
  const net = shop
    ? t("Not at ease with AI? Right after your purchase, we can adapt the prompt for you, with your business and your copy.", "Pas à l'aise avec l'IA ? Juste après l'achat, on peut modifier le prompt pour toi, avec ton activité et tes textes.")
    : t("Short of clients? Right after your purchase, we can find them for you.", "Pas assez de clients ? Juste après l'achat, on peut te les trouver.");
  return (
    <div className="mx-auto mt-10 w-full max-w-4xl">
      <p className="text-center text-[13px] text-white/55">{t("How it goes, for you", "Comment ça se passe, pour toi")}</p>
      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        {steps.map(([title, text], i) => (
          <li key={title} className="rounded-2xl bg-white/[0.035] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[13px] font-bold text-black">{i + 1}</span>
            <p className="mt-3 text-[15px] font-semibold text-white">{title}</p>
            <p className="mt-1 text-[13px] leading-5 text-white/55">{text}</p>
          </li>
        ))}
      </ol>
      <p className="mt-4 flex items-start justify-center gap-2 text-center text-[13px] leading-5 text-[#E2B9FF]"><Icon name="sparkles" className="mt-0.5 h-3.5 w-3.5 flex-none" />{net}</p>
    </div>
  );
}

// A test code given by the site's owner (/pricing?code=…): kept for the tab,
// sent with the lifetime checkout; the server alone decides what it is worth.
function testCode() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("code");
    if (fromUrl) window.sessionStorage.setItem("movento_test_code", fromUrl.trim().slice(0, 40));
    return window.sessionStorage.getItem("movento_test_code") || "";
  } catch { return ""; }
}

// The Christmas email's link (/pricing?noel=<key>, EMAIL_PROMO): the key is
// kept on this device until the offer ends and shown as applied only once it
// matches the published hash. The server checks it again before charging.
function emailPromoKey() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("noel");
    if (fromUrl) window.localStorage.setItem("movento_noel", fromUrl.trim().slice(0, 64));
    return emailPromoActive() ? window.localStorage.getItem("movento_noel") || "" : "";
  } catch { return ""; }
}
async function verifiedEmailPromo() {
  const key = emailPromoKey();
  if (!key || !window.crypto?.subtle) return "";
  try {
    const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    return hex === EMAIL_PROMO.sha256 ? key : "";
  } catch { return ""; }
}

// The rating is declared as AggregateRating in index.html; Google only
// honours that markup when the same figure is visible on the page.
function PricingRating({ className = "" }) {
  return (
    <div className={`inline-flex w-fit items-center gap-2 text-[13px] ${className}`}>
      <span className="flex items-center gap-0.5 text-amber-400">{[0, 1, 2, 3, 4].map((i) => <Icon key={i} name="star" className="h-3.5 w-3.5" />)}</span>
      <span className="font-semibold text-[#FAFAFA]">{RATING_SCORE}/5</span>
      <span className="text-white/55">· {t(`${RATING_COUNT}+ reviews`, `+${RATING_COUNT} avis`)}</span>
    </div>
  );
}

// The pricing page a visitor gets (shared/card-test.js): on a phone, the card
// first. ?carte=1 or ?carte=0 shows the card or the page as it was to whoever
// asks, for as long as the tab is open; neither is counted.
const CARD_FORCED = "movento_carte";
function cardPage() {
  const page = { card: false, variant: "" };
  if (typeof window === "undefined" || !window.matchMedia("(max-width: 767px)").matches || MONTH_ONLY) return page;
  if (!["lifetime", "m3"].every((id) => visiblePlans.some((p) => p.id === id))) return page;
  let forced = new URLSearchParams(window.location.search).get("carte");
  try { if (forced) sessionStorage.setItem(CARD_FORCED, forced); else forced = sessionStorage.getItem(CARD_FORCED); } catch { /* this page only */ }
  if (forced) return { ...page, card: forced === "1" };
  const variant = cardTestOn() ? cardVariant(visitorId()) : "";
  return { card: variant === "B" || (CARD_TEST.active && CARD_FOR_ALL), variant };
}
// The names engraved on the card: every site of the library.
const siteNames = () => [...new Set(availablePrompts.map((p) => p.title.split(/ [—–] |: /)[0].trim()))].filter((n) => n.length <= 22);

// Whether the plan cards are one under the other, followed when a phone turns.
function useStacked() {
  const [stacked, setStacked] = useState(onPhone);
  useEffect(() => {
    const asked = window.matchMedia("(max-width: 767px)");
    const sync = () => setStacked(asked.matches);
    asked.addEventListener("change", sync);
    return () => asked.removeEventListener("change", sync);
  }, []);
  return stacked;
}

function PricingPage({ packUpgrade = null, covered = false, asking = false, solo = false }) {
  // Side by side, from the shortest to lifetime. One under the other, the other
  // way round: lifetime first, the year still in the middle.
  const cards = useStacked() ? [...visiblePlans].reverse() : visiblePlans;
  useEffect(() => {
    if (!LIFETIME_RISES) return undefined;
    const timer = window.setTimeout(() => window.location.reload(), Math.max(0, LIFETIME_PROMO_END - Date.now()));
    return () => window.clearTimeout(timer);
  }, []);
  const [checkoutPlan, setCheckoutPlan] = useState(null); // plan being purchased in the embedded overlay
  const [welcome, setWelcome] = useState(() => { try { const v = JSON.parse(sessionStorage.getItem("movento_welcome") || "null"); return v?.until > Date.now() ? v : null; } catch { return null; } });
  const [welcomeNow, setWelcomeNow] = useState(Date.now());
  useEffect(() => { if (!welcome) return undefined; const timer = setInterval(() => setWelcomeNow(Date.now()), 500); return () => clearInterval(timer); }, [welcome]);
  const welcomeActive = welcome && welcome.until > welcomeNow;
  const [noelKey, setNoelKey] = useState("");
  useEffect(() => { verifiedEmailPromo().then((key) => { setNoelKey(key); if (key) track("email_promo_seen", { offer: "noel" }); }); }, []);
  const noelActive = Boolean(noelKey) && emailPromoActive();
  const noelPlan = (plan) => ({ ...plan, price: eur(EMAIL_PROMO.price), originalPrice: eur(PRICE_LIFETIME), nextPrice: undefined, noelKey, welcomeToken: undefined, billedNote: t("Christmas offer from your email, until 25 December 11:59 pm. Paid once.", "Offre de Noël de ton email, jusqu'au 25 décembre 23 h 59. Payé une fois.") });
  useEffect(() => { track("pricing_seen", refProps()); }, []);
  // The link to the other offers under a locked prompt (Unlock) leads to the
  // month, with the packs right after: on a phone, lifetime's card comes first.
  useEffect(() => { const id = window.location.hash.slice(1); if (id === "m1" || id === "solo") document.getElementById(id)?.scrollIntoView(); }, []);
  // The plans were seen, for the pricing test.
  useEffect(countPriceSeen, []);
  async function activateWelcome() {
    const response = await fetch(`${API_BASE_URL}/api/mollie-checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitor: visitorId(), action: "welcome" }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.token) throw new Error(data.error || "Impossible d'activer la réduction.");
    setWelcome(data); setWelcomeNow(Date.now()); try { sessionStorage.setItem("movento_welcome", JSON.stringify(data)); } catch {}
  }
  // The prompt the visitor was trying to copy, carried over in ?from= so the
  // page answers the click they actually made rather than starting from zero.
  const [fromPrompt] = useState(() => {
    if (typeof window === "undefined") return null;
    const slug = new URLSearchParams(window.location.search).get("from");
    return slug ? availablePrompts.find((p) => slugify(p.title) === slug.toLowerCase()) || null : null;
  });

  // Arriving from the questionnaire: the goal it set, and the type of site,
  // so the page can say which plan it found and why.
  const [fromQuiz] = useState(() => {
    if (typeof window === "undefined") return null;
    const q = new URLSearchParams(window.location.search);
    if (q.get("from") !== "quiz") return null;
    const income = Math.min(QUIZ_INCOME_MAX, Math.max(QUIZ_INCOME_MIN, Number(q.get("income")) || 0));
    const type = QUIZ_TYPES().find((x) => x.id === q.get("type"));
    return { income: Number(q.get("income")) ? income : null, type };
  });
  useEffect(() => { if (fromQuiz) track("quiz_result_viewed", { income: fromQuiz.income, type: fromQuiz.type?.id }); }, [fromQuiz]);

  // Arriving from the onboarding (src/saas/Onboarding.jsx): a shopkeeper and
  // the most they would put in a site, or a web pro and their income goal.
  const [fromOnboarding] = useState(() => {
    if (typeof window === "undefined") return null;
    const q = new URLSearchParams(window.location.search);
    if (q.get("from") !== "onboarding") return null;
    const pour = ["shop", "pro"].includes(q.get("pour")) ? q.get("pour") : null;
    if (!pour) return null;
    const figure = (v) => Math.min(10000, Math.max(500, Math.round((Number(v) || 0) / 100) * 100));
    return { pour, budget: q.get("budget") ? figure(q.get("budget")) : null, income: q.get("income") ? figure(q.get("income")) : null };
  });
  useEffect(() => { if (fromOnboarding) track("onboarding_paywall_viewed", { icp: fromOnboarding.pour }); }, [fromOnboarding]);
  const personal = Boolean(fromQuiz || fromOnboarding);
  // With the owner's test code, the page as it was: it says the price is 1 €.
  const [page] = useState(() => (testCode() ? { card: false, variant: "" } : cardPage()));
  useEffect(() => {
    if (!page.variant) return;
    try { if (sessionStorage.getItem("movento_card_view")) return; sessionStorage.setItem("movento_card_view", "1"); } catch { /* counted once server-side anyway */ }
    fetch(`${API_BASE_URL}/api/saas`, { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true, body: JSON.stringify({ action: "ab-view", test: CARD_TEST.id, visitor: visitorId() }) }).catch(() => {});
    track("card_test_view", { variant: page.variant });
  }, [page]);
  const packsOnSale = PROMPT_PACKS_ON_SALE && CHECKOUT_PROVIDER_PUBLIC === "mollie";
  const frEuros = (n) => inTheirs(`${new Intl.NumberFormat("fr-FR").format(n)}\u00a0€`);

  function onUnlocked(email, info = {}) {
    window.localStorage.setItem("movento_access_email", email);
    // A pack buyer has nothing unlocked yet — the catalogue would be a wall of
    // locked cards. Send them where the purchase is actually spent.
    if (info.pack) {
      track("pack_purchased");
      window.location.assign("/choose");
      return;
    }
    track("access_unlocked");
    window.location.assign("/#prompts");
  }

  function startCheckout(plan, source) {
    // Someone who holds packs, or has a subscription, never pays them twice.
    if (plan.id === "lifetime" && (packUpgrade || covered)) { track("pack_upgrade_opened", { from: "lifetime_button" }); window.location.assign("/upgrade"); return; }
    track("checkout_started", { plan: plan.id, source, ...refProps() });
    setCheckoutPlan(plan.id === "lifetime" && noelActive ? noelPlan(plan) : plan.id === "lifetime" ? (welcomeActive && welcome.until > Date.now() ? { ...plan, price: eur(PRICE_LIFETIME - 10), welcomeToken: welcome.token } : { ...plan, price: eur(PRICE_LIFETIME), welcomeToken: undefined }) : plan);
  }

  // The same for the Apple Pay button of a plan's card; none for lifetime when it
  // costs this visitor something else than the card says.
  const prefill = cleanEmail(getStoredLeadEmail() || getStoredAccessEmail());
  const orderFor = (id) => {
    if (id === "lifetime" && (packUpgrade || covered || asking || testCode())) return null;
    return { plan: id, ...(prefill ? { email: prefill } : {}), ...(id === "lifetime" && noelActive ? { promo: noelKey } : id === "lifetime" && welcomeActive ? { welcome: welcome.token } : {}) };
  };

  // "The longer the term, the less a day costs" had three terms to prove it
  // against. With one offer left there is no comparison to draw, so the line
  // states what you get and what you are committing to.
  // The sale's title, until lifetime goes up: not on a page made for what the
  // visitor answered, which has its own.
  const sale = LIFETIME_RISES && !personal;
  const lede = sale
            ? <><span className="block [text-wrap:balance]">{t(`${availablePrompts.length} premium prompts, and every one added next.`, `${availablePrompts.length} prompts premium, et tous ceux à venir.`)}</span> <span className="block [text-wrap:balance]">{t(`Lifetime access is ${eur(PRICE_LIFETIME)} until January\u00a02, then ${eur(PRICE_LIFETIME_STANDARD)}.`, `L'accès à vie est à ${eur(PRICE_LIFETIME)} jusqu'au 2\u00a0janvier, puis ${eur(PRICE_LIFETIME_STANDARD)}.`)}</span></>
            : !MONTH_ONLY && fromOnboarding?.pour === "shop"
            ? t(`No need for ${inTheirs("€")}${new Intl.NumberFormat("en-US").format(fromOnboarding.budget || 2000)}: all ${availablePrompts.length} premium designs, for life, paid once.`, `Pas besoin de ${frEuros(fromOnboarding.budget || 2000)} : les ${availablePrompts.length} designs premium, à vie, payés une fois.`)
            : !MONTH_ONLY && fromOnboarding?.pour === "pro"
            ? t(`To reach ${inTheirs("€")}${new Intl.NumberFormat("en-US").format(fromOnboarding.income || 3000)} a month: all ${availablePrompts.length} premium designs and every one added next, for life. One payment.`, `Pour viser ${frEuros(fromOnboarding.income || 3000)} par mois : les ${availablePrompts.length} designs premium et tous ceux à venir, à vie. Un seul paiement.`)
            : !MONTH_ONLY && fromQuiz
            ? (() => {
                const forType = fromQuiz.type ? ` ${t("building sites", "avec des sites")} ${fromQuiz.type.label.charAt(0).toLowerCase() + fromQuiz.type.label.slice(1)}` : "";
                const goal = fromQuiz.income ? t(`To reach ${inTheirs("€")}${new Intl.NumberFormat("en-US").format(fromQuiz.income)} a month${forType}`, `Pour viser ${frEuros(fromQuiz.income)} par mois${forType}`) : t(`For your goal${forType}`, `Pour ton objectif${forType}`);
                return t(`${goal}: lifetime access. All ${availablePrompts.length} prompts and every one added next, and you can add the options that find your clients. You pay once and keep it all.`, `${goal} : l'accès à vie. Les ${availablePrompts.length} prompts et tous ceux à venir, et tu peux y ajouter les options qui te trouvent tes clients. Tu paies une fois et tu gardes tout.`);
              })()
            : isSinglePlan
            ? soloTerm
              ? t(`All ${availablePrompts.length} premium prompts and every one added next, unlimited. Cancel whenever you like, no commitment.`, `Les ${availablePrompts.length} prompts premium et tous ceux à venir, en illimité. Résiliation quand tu veux, sans engagement.`)
              : t(`All ${availablePrompts.length} premium prompts and every one added next. One payment, no subscription, no renewal.`, `Les ${availablePrompts.length} prompts premium et tous ceux à venir. Un seul paiement, pas d'abonnement, pas de renouvellement.`)
            : t(`The same ${availablePrompts.length} premium prompts in every plan, and every one added next. Take them by the month, or keep them for good.`, `Les mêmes ${availablePrompts.length} prompts premium dans toutes les offres, et tous ceux à venir. Prends-les au mois, ou garde-les pour toujours.`);
  const scrollToPlans = () => document.getElementById("plans")?.scrollIntoView({ behavior: "smooth", block: "start" });
  // Suppressed while the pack has its own card in the grid above: offering the
  // same thing twice on one screen reads as two different deals.
  const showPackOffer = Boolean(!page.card && PROMPT_PACK_ENABLED && fromPrompt && packPlan && !visiblePlans.includes(packPlan));

  return (
    <main className="pricing-page relative min-h-screen overflow-x-clip bg-black text-[#FAFAFA]">
      <WinbackOffer />
      {/* Leaving the paywall: the exit offer (the email is asked after the
          payment, on /success). */}
      <ExitOffer blocked={Boolean(checkoutPlan || packUpgrade)} />
      <AnimatePresence>
        {checkoutPlan && (
          <CheckoutOverlay
            plan={checkoutPlan}
            prefillEmail={getStoredLeadEmail() || getStoredAccessEmail()}
            onClose={() => setCheckoutPlan(null)}
            onUnlocked={onUnlocked}
          />
        )}
      </AnimatePresence>

      <div aria-hidden="true" className="pricing-light pointer-events-none absolute inset-x-0 top-0 h-[740px]" />
      <SiteNav countdown={!page.card} />

      {page.card && (
        // Here before the card is: what watches for the plans finds them.
        <div id="plans">
          <h1 className="sr-only">{t("Movento pricing: lifetime access, a year, 3 months or a prompt pack", "Les tarifs de Movento : l'accès à vie, un an, 3 mois ou un pack de prompts")}</h1>
          {/* The same light, the same height, while the card loads. */}
          <React.Suspense fallback={<div className="relative z-10 -mt-[84px] h-[calc(100svh-14px)] max-h-[860px] min-h-[580px] rounded-b-[26px] bg-[#e7e7e5]" />}>
            <PricingCard
              t={t} eur={eur} each={(euros, n) => amountTag(priceIn(euros, CURRENCY) / n)} count={availablePrompts.length} daily={MONTHLY_DAILY_COPIES} refundDays={LEGAL.refundDays} names={siteNames()}
              prices={{ life: noelActive ? EMAIL_PROMO.price : welcomeActive ? PRICE_LIFETIME - 10 : PRICE_LIFETIME, m3: termOf("m3").price, packs: packsOnSale ? Object.fromEntries(PROMPT_PACKS.map((p) => [p.size, p.price])) : {} }}
              lifeNote={noelActive ? t("your price until December 25", "jusqu'au 25 décembre") : LIFETIME_RISES ? t(`${eur(PRICE_LIFETIME_STANDARD)} from January 2`, `${eur(PRICE_LIFETIME_STANDARD)} dès le 2 janvier`) : ""}
              promoEnd={LIFETIME_RISES ? LIFETIME_PROMO_END : 0} originalLife={LIFETIME_RISES ? PRICE_LIFETIME_STANDARD : 0}
              from={fromPrompt ? { name: fromPrompt.title.split(/ [—–] /)[0], src: `/seo-img/${slugify(fromPrompt.title)}.webp` } : null}
              busy={Boolean(checkoutPlan)}
              onPick={(offer) => track("card_offer_picked", { offer })}
              onBuy={async (offer) => {
                const pack = PROMPT_PACKS.find((p) => String(p.size) === offer);
                if (pack) await openPackCheckout(pack.id);
                else startCheckout(visiblePlans.find((p) => p.id === (offer === "life" ? "lifetime" : offer)), "card_page");
              }}
            />
          </React.Suspense>
        </div>
      )}

      <section className="relative z-10 mx-auto flex max-w-7xl flex-col px-6 pb-20 pt-8 sm:pt-24 lg:px-8">
        {page.card ? (
          <>
            {personal && <p className="mx-auto mb-7 mt-1 max-w-[30rem] text-center text-[16px] leading-7 text-white/65">{lede}</p>}
            <PricingRating className="mx-auto mt-2" />
          </>
        ) : (
        <motion.div initial={{ opacity: 0, y: 16, ...(sale ? {} : { filter: "blur(8px)" }) }} animate={{ opacity: 1, y: 0, ...(sale ? {} : { filter: "blur(0px)" }) }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="mx-auto flex max-w-5xl flex-col items-center text-center">
          {/* The reduction, then the promise, then the instruction — in that
              order, because the figure is what earns the next two lines a
              reading. */}
          {personal ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/[0.08] py-1 pl-2 pr-3.5 text-[12.5px] font-medium text-emerald-200">
              <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-400 text-[#04150d]"><Icon name="tick" className="h-2.5 w-2.5" /></span>
              {t("Your result", "Ton résultat")}
            </span>
          ) : LIFETIME_RISES || isSinglePlan ? null : (
          <span className="hidden items-center gap-2 sm:inline-flex rounded-full border border-white/10 bg-white/[0.04] py-1 pl-3 pr-3.5 text-[12.5px] font-medium text-white/80">
            <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" /></span>
            {LIFETIME_RISES
              ? <>{t("Christmas offer", "Promo de Noël")} <span className="text-white/55">·</span> <span className="font-semibold text-white">{eur(PRICE_LIFETIME)}</span> {t(`lifetime access`, `l'accès à vie`)}<span className="hidden sm:inline">{t(", paid once", ", payé une fois")} <span className="text-white/55">·</span> {t(`${eur(PRICE_LIFETIME_STANDARD)} from 2 Jan.`, `${eur(PRICE_LIFETIME_STANDARD)} à partir du 2 janvier`)} <span className="text-white/55">·</span> <span className="text-white/60">{t("ends in", "fin dans")} <PromoTimeLeftInline end={LIFETIME_PROMO_END} /></span></span></>
              : BLACK_FRIDAY
              ? <>Black Friday <span className="text-white/55">·</span> <span className="font-semibold text-white">{eur(PRICE_LIFETIME)}</span> {t(`for life, ${eur(PRICE_LIFETIME_NEXT)} from 1 Dec.`, `à vie, ${eur(PRICE_LIFETIME_NEXT)} dès le 1er déc.`)}</>
: LIFETIME_RETIRED
              ? <><span className="font-semibold text-white">{eur(termOf("m1").price)}</span> {t("a month", "par mois")} <span className="text-white/55">·</span> {t("or", "ou")} <span className="font-semibold text-white">{eur(termOf("m12").price)}</span> {t("a year", "par an")}</>
              : <><span className="font-semibold text-white">{eur(termOf("m1").price)}</span> {t("a month", "par mois")} <span className="text-white/55">·</span> {t("or", "ou")} <span className="font-semibold text-white">{eur(PRICE_LIFETIME)}</span> {t("for life", "à vie")}</>}
          </span>
          )}
          {sale ? (
          <h1 className="sale-title mt-[132px] sm:mt-7">
            <SiteLoop />
            {t("Unlimited access", "Accès illimité")} <span className="sale-off">{t(`${eur(PRICE_LIFETIME)} for life`, `${eur(PRICE_LIFETIME)} à vie`)}</span>
          </h1>
          ) : (
          <h1 className={`pricing-title ${personal ? "mt-4" : "mt-[132px]"} sm:mt-7 ${fromOnboarding ? "text-[clamp(2.2rem,5.6vw,4.4rem)]" : "text-[clamp(2.6rem,6.6vw,5.8rem)]"} font-[470] leading-[0.98] tracking-[-0.055em] text-[#FAFAFA]`}>
            {personal ? <PricingInfinity /> : <SiteLoop />}
            {/* Nothing to choose between with one offer on sale, so the
                headline stops asking and states what is being sold. */}
            {!MONTH_ONLY && fromOnboarding?.pour === "shop"
              ? <>{t("Your premium site,", "Ton site premium,")} <span className="pricing-title-accent block">{t("without the agency bill.", "sans te ruiner.")}</span></>
              : !MONTH_ONLY && fromOnboarding?.pour === "pro"
              ? <>{t("Sites", "Des sites que")} <span className="pricing-title-accent block">{t("no one else has.", "personne n'a.")}</span></>
              : !MONTH_ONLY && fromQuiz
              ? <>{t("We found", "On a trouvé")} <span className="pricing-title-accent block">{t("the right plan for you.", "la bonne formule pour toi.")}</span></>
              : isSinglePlan
              ? soloTerm
                ? <>{t("Every prompt,", "Tous les prompts,")} <span className="pricing-title-accent block">{soloTerm.every}</span></>
                : <>{t("Unlimited access", "Accès illimité")} <span className="pricing-title-accent block">{CHRISTMAS_PROMO ? t("Christmas offer", "Promo de Noël") : t("for life.", "à vie.")}</span></>
              : <>{t("Choose your", "Choisis ton")} <span className="pricing-title-accent block">{t("plan.", "plan.")}</span></>}
          </h1>
          )}
          <p className={`mx-auto ${sale ? "mt-5 max-w-[34rem] text-[15px] leading-6 text-white/85 sm:mt-7 sm:text-[17px] sm:leading-7" : "mt-3 max-w-[30rem] text-[16px] leading-7 text-white/55 sm:mt-5 sm:text-[17px]"}`}>{lede}</p>
          {noelActive && (
            <p className="mx-auto mt-4 w-fit max-w-full rounded-full border border-emerald-300/30 bg-emerald-300/[0.08] px-4 py-1.5 text-center text-xs font-medium text-emerald-100">{t(`Your Christmas offer is applied: lifetime access at ${eur(EMAIL_PROMO.price)} instead of ${eur(PRICE_LIFETIME)}, until December 25.`, `Ton offre de Noël est appliquée : l'accès à vie à ${eur(EMAIL_PROMO.price)} au lieu de ${eur(PRICE_LIFETIME)}, jusqu'au 25 décembre.`)}</p>
          )}
          {typeof window !== "undefined" && testCode() && (
            <p className="mx-auto mt-4 w-fit rounded-full border border-amber-300/30 bg-amber-300/[0.08] px-4 py-1.5 text-xs font-medium text-amber-100">{t("Test code: lifetime access is charged €1 at checkout.", "Code de test : l'accès à vie est facturé 1 € au paiement.")}</p>
          )}
          {fromPrompt && (
            <p className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs text-white/60">
              <Icon name="lock" className="h-3 w-3" /> {t(`To copy “${fromPrompt.title}”`, `Pour copier « ${fromPrompt.title} »`)}
            </p>
          )}
          <PricingRating className="mt-4 sm:mt-6" />
        </motion.div>
        )}

        {/* One column, centred: the offer is the page. Proof lives further down
            so nothing competes with the cards at the moment of the decision.
            The made-to-order prompt follows the cards (see below). */}
        <div className={page.card ? "" : fromOnboarding ? "mt-8 sm:mt-12" : "mt-8 sm:mt-16"}>
          <PackUpgrade quote={packUpgrade} from="pricing" className={`mx-auto mb-10 w-full ${isSinglePlan ? "max-w-[712px]" : planGridWidth}`} />
          {!page.card && <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }} id="plans" className={`mx-auto grid w-full scroll-mt-28 items-stretch gap-6 ${planGridWidth} ${planGridBase} ${planGridMd} ${planGridLg}`}>
            {cards.map((plan) => (
              <PlanCard key={plan.id} wide={visiblePlans.length === 3 && plan === visiblePlans[2]} plan={{ ...plan, ...(plan.id === "lifetime" && noelActive ? noelPlan(plan) : plan.id === "lifetime" && welcomeActive ? { price: eur(PRICE_LIFETIME - 10), billedNote: `Offre bienvenue : −10 € · expire dans ${Math.ceil((welcome.until - welcomeNow) / 1000)} s` } : {}), ...(personal && plan.id === "lifetime" ? { badge: t("Recommended for you", "Recommandé pour toi") } : isSinglePlan ? { badge: "" } : {}) }} pricingPage applePay={orderFor(plan.id)} featured={plan.featured} loading={Boolean(checkoutPlan)} onBuy={(p) => startCheckout(p, fromOnboarding ? `onboarding_${fromOnboarding.pour}` : fromQuiz ? "quiz_result" : "plan_card")} />
            ))}
          </motion.div>}
          {/* Right under the plans: the prompt sold on its own, the prompt packs,
              then the prompt made to order. Packs only sell on Mollie, the only checkout they exist on. */}
          {!page.card && solo && <SoloOffer className="mx-auto mt-20 w-full max-w-[712px] gap-8 md:mt-24 md:grid-cols-2 md:gap-10" />}
          {!page.card && packsOnSale && <PromptPacks className="mx-auto mt-20 w-full max-w-[712px] gap-8 md:mt-24 md:grid-cols-2 md:gap-10" />}
          {!page.card && <VoteLine from="pricing" className={`mx-auto mt-10 w-full ${packsOnSale || isSinglePlan ? "max-w-[712px]" : planGridWidth}`} />}
          {/* The prompt made to order (/prompt-sur-mesure), for a visitor
              with one precise site in mind. */}
          <a href="/prompt-sur-mesure" onClick={() => track("custom_order_from_pricing")} className={`group mx-auto mt-10 flex w-full flex-col items-start gap-5 border-y border-white/12 py-6 sm:flex-row sm:items-center sm:gap-10 ${packsOnSale || isSinglePlan ? "max-w-[712px]" : planGridWidth}`}>
            <span className="min-w-0 flex-1">
              <span className="block text-[19px] font-medium leading-6 tracking-[-0.025em] text-[#F5F5F5]">{t("A precise site in mind?", "Un site précis en tête ?")}</span>
              <span className="mt-1.5 block text-[15px] leading-6 text-white/60">{t("Send us a site that inspires you, or your brand and your logo. We write its prompt by hand, delivered within 48 h.", "Envoie-nous un site qui t'inspire, ou ta marque et ton logo. On écrit son prompt à la main, livré en 48 h.")}</span>
            </span>
            <span className="inline-flex h-12 flex-none items-center justify-center rounded-[13px] px-5 text-[15px] font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)] transition group-hover:bg-white group-hover:text-black">{t(`Order one, ${eur(CUSTOM_ORDER_PRICE)}`, `Le commander, ${eur(CUSTOM_ORDER_PRICE)}`)}</span>
          </a>
          {/* Only when the visitor arrived from a specific prompt. Without one
              there is nothing to buy on its own, and a price with no prompt
              attached would just read as a cheaper catalogue. */}
          {showPackOffer && (
            <div className="mx-auto mt-4 w-full max-w-sm lg:max-w-2xl">
              <div className="flex flex-col items-center gap-3 rounded-[20px] bg-[#0c0c0e] px-5 py-4 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] sm:flex-row sm:justify-between sm:text-left">
                <div>
                  <p className="text-sm font-semibold text-[#FAFAFA]">{t("Don't need the whole catalogue?", "Tu ne veux pas tout le catalogue ?")}</p>
                  <p className="mt-0.5 text-xs leading-5 text-white/50">{t(`“${fromPrompt.title}” and ${PROMPT_PACK_SIZE - 1} more of your choice, yours forever.`, `« ${fromPrompt.title} » et ${PROMPT_PACK_SIZE - 1} autres de ton choix, à toi pour toujours.`)}</p>
                </div>
                <button
                  onClick={() => startCheckout(packPlan, "prompt_pack")}
                  disabled={Boolean(checkoutPlan)}
                  className="flex-none rounded-full border border-white/15 bg-transparent px-5 py-2.5 text-sm font-semibold text-[#FAFAFA] transition hover:border-white/35 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {t(`Get ${PROMPT_PACK_SIZE} for ${eur(PROMPT_PACK_PRICE)}`, `En prendre ${PROMPT_PACK_SIZE} pour ${eur(PROMPT_PACK_PRICE)}`)}
                </button>
              </div>
            </div>
          )}
          <Reassurance className="mt-8" />
          {fromOnboarding && <HowItGoes from={fromOnboarding} />}
          <BeforeYouPay />
        </div>
      </section>



      <PricingShowcase />

      {/* The ebook is about reselling sites: not for a shopkeeper who wants
          their own. */}
      <PriceCompare onPick={scrollToPlans} reselling={fromOnboarding?.pour !== "shop"} />

      <Testimonials />

      <SiteFooter />

      {/* The banner is fixed, so without this the last rows of the footer sit
          under it once the page is scrolled to the bottom. */}
      <div aria-hidden="true" className="h-16" />
      <PricingBanner onPick={scrollToPlans} />
    </main>
  );
}

function formatDate(value) {
  if (!value) return "";
  // Whop sends ISO strings; older records may still be unix seconds.
  const date = typeof value === "number" ? new Date(value * 1000) : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { year: "numeric", month: "long", day: "numeric" });
}

// Monthly-equivalent price of each recurring plan, derived from PLAN_TERMS so
// it can never drift from what the pricing page actually charges.
//
// Two gaps are deliberate. "yearly" has no price written down anywhere in this
// repo, and lifetime buyers have paid several different amounts as the price
// moved — so neither is priced, only counted, and the page says how many it
// could not price. A revenue figure resting on an invented number is worse
// than one that admits what it does not know. "monthly" is the retired
// 18.99 €/month plan a few subscribers never left; that one IS on record.
const MONTHLY_EQUIV = {
  m1: termOf("m1").price / (termOf("m1").days / 30),
  m3: termOf("m3").price / (termOf("m3").days / 30),
  m12: termOf("m12").price / (termOf("m12").days / 30),
  monthly: 18.99,
};

// How the admin grant button names each plan it can give.
const GRANT_PLAN_LABELS = { m1: "mensuel", m3: "3 mois", m12: "annuel", lifetime: "à vie" };

const KIND_LABELS = {
  m1: "Mensuel",
  m3: "3 mois",
  m12: "Annuel",
  monthly: "Mensuel 18,99€ (ancien)",
  yearly: "Annuel (ancien)",
  lifetime: "À vie",
  pack: "Pack de prompts",
};

// The business, above the per-email tools. The access list answers "did this
// person pay"; this answers "how is the shop doing" — which the dashboard had
// no way to ask at all.
// Prompts made to order, for the owner: the requests waiting, each with the
// box to paste its prompt in. Delivering shows it to the buyer on /sur-mesure;
// refusing gives them the request back, with the reason.
function AdminCustomPrompts({ token }) {
  const [state, setState] = useState({ loading: false, error: "", pending: [], recent: [] });
  const [drafts, setDrafts] = useState({});
  const [refusing, setRefusing] = useState("");
  const [busy, setBusy] = useState("");
  const call = async (body) => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin-custom`, body
        ? { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }
        : { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) throw new Error("Token refusé.");
      if (!response.ok || !Array.isArray(data.pending)) throw new Error(data.error || "Lecture des demandes impossible.");
      setState({ loading: false, error: "", pending: data.pending, recent: Array.isArray(data.recent) ? data.recent : [] });
      return true;
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error: error.message }));
      return false;
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (token) call(); }, [token]);
  if (!token) return null;

  const when = (iso) => new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  const draft = (id) => drafts[id] || { prompt: "", preview: "", free: false, reason: "" };
  const edit = (id, patch) => setDrafts((d) => ({ ...d, [id]: { ...draft(id), ...patch } }));
  const act = async (id, body) => {
    setBusy(id);
    if (await call({ id, ...body })) { setDrafts((d) => { const next = { ...d }; delete next[id]; return next; }); setRefusing(""); }
    setBusy("");
  };
  const [pics, setPics] = useState({});
  const loadPics = async (id) => {
    setPics((p) => ({ ...p, [id]: "loading" }));
    try {
      const r = await fetch(`${API_BASE_URL}/api/admin-custom`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: "images", id }) });
      const d = await r.json().catch(() => ({}));
      setPics((p) => ({ ...p, [id]: Array.isArray(d.images) ? d.images : [] }));
    } catch { setPics((p) => ({ ...p, [id]: [] })); }
  };
  // Orders bought on their own (/prompt-sur-mesure) are read on their private link.
  const orderLink = (req) => (req.order && req.orderKey ? `https://movento.dev/prompt-sur-mesure?order=${req.id}&k=${req.orderKey}` : "");
  const mailtoOrder = (req) => `mailto:${req.email}?subject=${encodeURIComponent("Ton prompt sur mesure est prêt")}&body=${encodeURIComponent(`Bonjour,\n\nTon prompt sur mesure est prêt. Tu le trouves ici :\n${orderLink(req)}\n\nCopie-le et colle-le dans Claude, Cursor ou Lovable.\n\nÀ bientôt,\nMovento`)}`;
  // To be paid for after its preview: the message says where to look at it.
  const mailtoReady = (req) => (req.lang === "en"
    ? `mailto:${req.email}?subject=${encodeURIComponent("Your prompt is ready")}&body=${encodeURIComponent(`Hello,\n\nThe prompt you asked for${req.what ? ` (${req.what})` : ""} is ready. See what the site looks like here:\nhttps://movento.dev/sur-mesure\n\nIf you like it, you can unlock its prompt on the same page.\n\nThe movento.dev team`)}`
    : `mailto:${req.email}?subject=${encodeURIComponent("Ton prompt est prêt")}&body=${encodeURIComponent(`Bonjour,\n\nLe prompt que tu as demandé${req.what ? ` (${req.what})` : ""} est prêt. Regarde ce que donne le site ici :\nhttps://movento.dev/sur-mesure\n\nS'il te plaît, tu peux débloquer son prompt sur la même page.\n\nL'équipe movento.dev`)}`);
  const mailto = (req) => req.status === "ready" ? mailtoReady(req) : req.order ? mailtoOrder(req) : `mailto:${req.email}?subject=${encodeURIComponent("Ton prompt sur mesure est prêt")}&body=${encodeURIComponent(`Bonjour,\n\nTon prompt${req.what ? ` (${req.what})` : ` pour ${req.url}`} est prêt. Tu le trouves ici :\nhttps://movento.dev/sur-mesure\n\nL'équipe movento.dev`)}`;
  const box = "w-full rounded-xl border border-white/10 bg-black px-3 py-2.5 text-sm text-[#FAFAFA] outline-none placeholder:text-white/35 focus:border-white/35";
  return (
    <section data-admin-custom className="mt-6 rounded-2xl border border-white/10 bg-[#121214] p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">Prompts sur mesure · {state.pending.length} à livrer</p>
        <button type="button" onClick={() => call()} disabled={state.loading} className="text-xs font-semibold text-white/60 transition hover:text-white disabled:opacity-50">{state.loading ? "…" : "Actualiser"}</button>
      </div>
      {state.error && <p className="mt-3 text-sm text-red-300">{state.error}</p>}
      {!state.pending.length && !state.error && <p className="mt-3 text-sm text-white/45">Aucune demande en attente.</p>}
      {state.pending.map((req) => {
        const late = Date.now() > Date.parse(req.dueAt);
        return (
          <div key={req.id} data-admin-request className="mt-4 rounded-xl border border-white/[0.08] bg-black/40 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-[#FAFAFA]">{req.email}{req.order && <span className="ml-2 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">Commande payée · {req.kind === "brand" ? "son site" : "inspiration"}</span>}{(req.monthly || req.ask) && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/80">Accès à vie · {req.price ? `${req.price} € après l'aperçu` : "prompt du mois, offert"}</span>}</p>
              <p className={`text-xs font-semibold ${late ? "text-red-300" : "text-amber-200"}`}>{late ? "En retard, promis pour le" : "À livrer avant le"} {when(req.dueAt)}</p>
            </div>
            {req.what && <p className="mt-1.5 text-[15px] font-semibold leading-6 text-white [overflow-wrap:anywhere]">{req.what}</p>}
            {!req.url ? null : /^https?:\/\//.test(req.url)
              ? <a href={req.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-1.5 block break-all text-sm text-emerald-300 underline underline-offset-4">{req.url}</a>
              : <p className="mt-1.5 break-all text-sm text-white/70">{req.url}</p>}
            {req.notes && <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-white/55">{req.notes}</p>}
            {req.images > 0 && (
              Array.isArray(pics[req.id])
                ? <div className="mt-3 flex flex-wrap gap-2">{pics[req.id].map((src, i) => <a key={i} href={src} download={`${req.id}-${i + 1}`} target="_blank" rel="noopener noreferrer"><img src={src} alt="" className="h-20 w-20 rounded-lg object-cover ring-1 ring-white/10" /></a>)}</div>
                : <button type="button" onClick={() => loadPics(req.id)} disabled={pics[req.id] === "loading"} className="mt-3 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/70 transition hover:text-white">{pics[req.id] === "loading" ? "…" : `Voir les ${req.images} image${req.images > 1 ? "s" : ""}`}</button>
            )}
            <textarea value={draft(req.id).prompt} onChange={(e) => edit(req.id, { prompt: e.target.value })} rows={6} placeholder="Colle ici le prompt écrit pour ce site." className={`mt-3 resize-y ${box}`} />
            {!req.order && (
              <>
                <input data-admin-preview value={draft(req.id).preview} onChange={(e) => edit(req.id, { preview: e.target.value })} type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={300} placeholder={`Lien de l'aperçu : vidéo ou image${req.price && !draft(req.id).free ? "" : " (facultatif)"}`} aria-label="Lien de l'aperçu" className={`mt-2 ${box}`} />
                {req.price > 0 && (
                  <>
                    <p className="mt-1.5 text-xs leading-5 text-white/45">Le client voit l'aperçu, puis paie {req.price} € pour avoir le prompt. Mets une vidéo (.mp4) ou une image : avec le lien d'un site en ligne, il pourrait récupérer le code sans payer.</p>
                    <label className="mt-2 flex min-h-8 w-fit items-center gap-2 text-xs text-white/70"><input type="checkbox" checked={draft(req.id).free} onChange={(e) => edit(req.id, { free: e.target.checked })} className="h-4 w-4 accent-white" /> Lui offrir ce prompt</label>
                  </>
                )}
              </>
            )}
            {refusing === req.id && <input value={draft(req.id).reason} onChange={(e) => edit(req.id, { reason: e.target.value })} maxLength={400} placeholder="Pourquoi cette demande ne peut pas être faite (le client lira cette phrase)." className={`mt-2 ${box}`} />}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" disabled={busy === req.id || draft(req.id).prompt.trim().length < 200 || (req.price > 0 && !draft(req.id).free && !draft(req.id).preview.trim())} onClick={() => act(req.id, { action: "deliver", prompt: draft(req.id).prompt, preview: draft(req.id).preview.trim(), free: draft(req.id).free })} className="rounded-full bg-emerald-400 px-4 py-2 text-xs font-bold text-[#04150d] transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40">{busy === req.id ? "…" : req.price > 0 && !draft(req.id).free ? `Envoyer l'aperçu (${req.price} € pour débloquer)` : "Livrer au client"}</button>
              {refusing === req.id
                ? <button type="button" disabled={busy === req.id || draft(req.id).reason.trim().length < 5} onClick={() => act(req.id, { action: "refuse", reason: draft(req.id).reason })} className="rounded-full border border-red-400/40 px-4 py-2 text-xs font-bold text-red-300 transition hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-40">Confirmer le refus et rendre la demande</button>
                : <button type="button" onClick={() => setRefusing(req.id)} className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white/60 transition hover:text-white">Refuser</button>}
            </div>
          </div>
        );
      })}
      {state.recent.length > 0 && (
        <div className="mt-5 border-t border-white/[0.07] pt-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">Dernières demandes traitées</p>
          <ul className="mt-2 space-y-1.5">
            {state.recent.map((req) => (
              <li key={req.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-white/55">
                <span className="min-w-0 break-all">{req.status === "ready" ? "Aperçu envoyé" : req.status === "refused" ? "Refusé" : "Livré"} le {when(req.deliveredAt)} · {req.email} · {req.what || req.url}{req.status === "ready" ? ` · pas encore payé (${req.price} €)` : req.status === "refunded" ? " · remboursé" : req.paidAt ? ` · payé le ${when(req.paidAt)}` : ""}</span>
                {(req.status === "done" || req.status === "ready") && <a href={mailto(req)} className="flex-none font-semibold text-emerald-300 underline underline-offset-4">Prévenir par email</a>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

// The weekly vote, week by week: what is asked for, and what people wrote.
function AdminVotes({ token }) {
  const [state, setState] = useState({ weeks: null, error: "" });
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE_URL}/api/vote?admin=1`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok || !Array.isArray(d.weeks)) throw new Error(d.error || "Lecture impossible."); setState({ weeks: d.weeks, error: "" }); })
      .catch((e) => setState({ weeks: null, error: e.message }));
  }, [token]);
  const week = state.weeks?.[at];
  const day = (ms) => new Date(ms).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });
  return (
    <section data-admin-votes className="mt-6 rounded-2xl border border-white/10 bg-[#121214] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#FAFAFA]">Vote de la semaine</h2>
        {state.weeks?.length > 1 && (
          <select value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label="Semaine" className="rounded-lg border border-white/10 bg-black px-2 py-1 text-xs text-white">
            {state.weeks.map((w, i) => <option key={w.id} value={i}>{i === 0 ? "En cours" : `${day(w.from)} au ${day(w.to - 1)}`}</option>)}
          </select>
        )}
      </div>
      {state.error ? <p className="mt-3 text-sm text-red-300">{state.error}</p> : !week ? <p className="mt-3 text-sm text-white/40">Chargement…</p> : (
        <>
          <p className="mt-1 text-sm text-white/55">{day(week.from)} au {day(week.to - 1)} · {week.voters} votant{week.voters > 1 ? "s" : ""}</p>
          <div className="mt-4 grid gap-6 md:grid-cols-3">
            {VOTE_QUESTIONS.map((q) => (
              <div key={q.id}>
                <h3 className="text-sm font-semibold text-white">{q.ask[1]}</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-white/70">
                  {week.questions[q.id].ranked.filter((x) => x.votes).map((x) => <li key={x.id} className="flex justify-between gap-3"><span>{x.id === VOTE_OTHER ? "Autre" : voteChoice(q.id, x.id)?.fr}</span><span className="tabular-nums">{x.votes} · {x.share} %</span></li>)}
                  {!week.voters && <li className="text-white/40">Aucun vote.</li>}
                </ul>
                {week.questions[q.id].written.length > 0 && <p className="mt-2.5 text-sm leading-6 text-white/55 [overflow-wrap:anywhere]">Écrit : {week.questions[q.id].written.map((w) => `« ${w.text} »${w.votes > 1 ? ` (${w.votes})` : ""}`).join(", ")}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function AdminOverview({ token }) {
  const [state, setState] = useState({ loading: true, error: "", data: null });
  // Registers the bot's commands (/ventes, /derniers, /abonnes) with Telegram.
  const [tgSetup, setTgSetup] = useState({ loading: false, ok: false, error: "" });

  async function connectTelegram(test = false) {
    setTgSetup({ loading: true, ok: false, error: "", test });
    try {
      const response = await fetch(`${API_BASE_URL}/api/telegram-setup${test ? "?action=test" : ""}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Erreur ${response.status}.`);
      setTgSetup({ loading: false, ok: true, error: "", test });
    } catch (error) {
      setTgSetup({ loading: false, ok: false, error: error.message, test });
    }
  }

  async function load() {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin-overview`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) throw new Error("Token refusé.");
      if (!response.ok) throw new Error(data.error || "Lecture impossible.");
      // Checked before it is stored, not while it is rendered. This component
      // sits above the lookup and block tools, so an unexpected body — a 200
      // carrying an error, a proxy page, a half-written deploy — used to take
      // the whole admin page down with it and leave no way to unblock anyone.
      if (!data || typeof data.customers !== "object" || !data.customers || typeof data.leads !== "object" || !data.leads) {
        throw new Error("Réponse inattendue de /api/admin-overview.");
      }
      setState({ loading: false, error: "", data });
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error: error.message }));
    }
  }

  useEffect(() => {
    if (!token) return;
    load();
    // Loaded once, not on a timer: it walks the whole Whop membership list, so
    // it is far too expensive to sit beside a list that refreshes every ten
    // seconds. The refresh button is the opt-in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Static, so it needs no endpoint: the catalogue ships inside this bundle.
  const catalogue = useMemo(() => {
    const listed = new Set(prompts.map((p) => p.file).filter(Boolean));
    return {
      shown: availablePrompts.length,
      entries: prompts.length,
      // In the catalogue with no markdown behind it. The gallery filters them
      // out, so they cost nothing and are not a fault — but the gap between
      // "entries written" and "prompts on sale" is otherwise invisible.
      hidden: prompts.filter((p) => !isPromptAvailable(p)).length,
      // The other way round: a prompt file nobody can reach, because no
      // catalogue entry points at it.
      unlisted: [...AVAILABLE_FILES].filter((f) => !listed.has(f)),
      withPreview: availablePrompts.filter((p) => p.preview).length,
      withVideo: availablePrompts.filter((p) => p.preview && isVideoPreview(p.preview)).length,
      withDemo: availablePrompts.filter((p) => p.demo).length,
      free: FREE_PROMPT_FILES.size,
    };
  }, []);

  const d = state.data;

  // Counted here rather than on the server so the prices have exactly one home.
  const money = useMemo(() => {
    if (!d) return null;
    let mrr = 0;
    let unpriced = 0;
    for (const [kind, count] of Object.entries((d.customers && d.customers.byKind) || {})) {
      if (kind === "lifetime" || kind === "pack") continue;      // not recurring
      if (MONTHLY_EQUIV[kind]) mrr += MONTHLY_EQUIV[kind] * count;
      else unpriced += count;                                     // "yearly", or a plan we do not recognise
    }
    return { mrr, unpriced };
  }, [d]);

  const pct = (part, whole) => (whole > 0 ? `${Math.round((part / whole) * 1000) / 10} %` : "—");

  if (!d && state.loading) {
    return <div className="mt-6 rounded-2xl border border-white/10 bg-[#121214] p-5 text-sm text-white/40">Chargement de la vue d'ensemble…</div>;
  }

  if (!d) {
    return (
      <div className="mt-6 rounded-2xl border border-white/10 bg-[#121214] p-5">
        <p className="text-sm text-red-300">{state.error || "Vue d'ensemble indisponible."}</p>
        <button type="button" onClick={load} className="mt-3 rounded-xl border border-white/10 bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white/60 transition hover:text-[#FAFAFA]">Réessayer</button>
      </div>
    );
  }

  const c = d.customers;
  const l = d.leads;
  const perDay = Array.isArray(l.perDay) ? l.perDay : [];
  const maxDay = Math.max(1, ...perDay.map((p) => p.count));

  // Only the things that cost money or lose a customer. An empty list here is
  // the normal state, and saying so is more useful than a row of zeroes.
  const alerts = [
    c.canceling && { tone: "text-amber-300", text: `${c.canceling} résiliation${c.canceling > 1 ? "s" : ""} en cours — payées jusqu'à la fin de la période, puis parties.` },
    c.pastDue && { tone: "text-amber-300", text: `${c.pastDue} impayé${c.pastDue > 1 ? "s" : ""} — le renouvellement a échoué, l'accès tient encore.` },
    c.unpaid && { tone: "text-white/60", text: `${c.unpaid} accès sans paiement trouvé sur Whop — cadeaux, testeurs, ou attributions manuelles.` },
    c.missingRecord && { tone: "text-red-300", text: `${c.missingRecord} paie${c.missingRecord > 1 ? "nt" : ""} sur Whop sans accès enregistré ici — un webhook qui n'est jamais arrivé. À corriger : ils ont payé et n'ont rien.` },
    c.blocked && { tone: "text-white/50", text: `${c.blocked} email${c.blocked > 1 ? "s" : ""} bloqué${c.blocked > 1 ? "s" : ""}.` },
    catalogue.unlisted.length && { tone: "text-white/50", text: `${catalogue.unlisted.length} fichier${catalogue.unlisted.length > 1 ? "s" : ""} de prompt sans entrée au catalogue, donc introuvable${catalogue.unlisted.length > 1 ? "s" : ""}.` },
  ].filter(Boolean);

  const HEALTH = [
    ["Clé API Whop", d.health.whopApiKey, "sans elle, l'accès ne repose que sur Redis"],
    ["Signature webhook", d.health.webhookSecret, "sans elle, le webhook accepte des requêtes non signées"],
    ["Token GitHub", d.health.githubToken, "sans lui, les prompts ne viennent que du dépôt public"],
    ["Telegram", d.health.telegram, "notifications de nouvelle vente et de nouvel email"],
  ];

  const tile = (label, value, note) => (
    <div key={label} className="rounded-2xl border border-white/10 bg-[#121214] p-4">
      <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">{label}</p>
      <p className="mt-1 text-2xl font-bold text-[#FAFAFA]">{value}</p>
      {note && <p className="mt-0.5 text-[11px] leading-4 text-white/35">{note}</p>}
    </div>
  );

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight text-[#FAFAFA]">Vue d'ensemble</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/35">
            {state.loading ? "Actualisation…" : `Lu à ${new Date(d.generatedAt).toLocaleTimeString("fr-FR")}`}
          </span>
          <button type="button" onClick={load} disabled={state.loading} className="rounded-xl border border-white/10 bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white/60 transition hover:text-[#FAFAFA] disabled:opacity-50">Actualiser</button>
        </div>
      </div>

      {state.error && <p className="mt-3 text-sm text-red-300">{state.error}</p>}
      {!d.whop.audited && (
        <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-4 py-3 text-xs text-amber-300">
          {d.whop.configured
            ? `Whop n'a pas répondu${d.whop.error ? ` (${d.whop.error})` : ""} — les chiffres ci-dessous ne comptent que ce qui est enregistré ici.`
            : "Clé API Whop absente — impossible de distinguer qui paie de qui a reçu un accès."}
        </p>
      )}

      {/* Money first. It is the question the old dashboard could not answer at
          all, and every other number here is a way of explaining it. */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tile("MRR estimé", eur(Math.round(money.mrr * 100) / 100), money.unpriced ? `+ ${money.unpriced} abonné(s) au tarif inconnu` : "abonnements récurrents")}
        {tile("Clients payants", c.paying, `${c.subscriptions} abonnement(s) · ${c.lifetimes} à vie`)}
        {tile("Nouveaux (30 j)", c.newLast30, `${c.newLast7} sur 7 jours`)}
        {tile("Packs de prompts", c.packOnly, "achetés sans accès complet")}
      </div>

      {/* The giveaway's whole purpose, in one line. */}
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tile("Emails collectés", l.total, `${l.today} aujourd'hui · ${l.last7} sur 7 j`)}
        {tile(
          "Convertis en clients",
          l.converted,
          l.partial ? `${pct(l.converted, l.matchedAgainst)} des ${l.matchedAgainst} plus récents` : `${pct(l.converted, l.total)} des emails collectés`,
        )}
        {tile("Essais en cours", c.trialing, "pas encore facturés")}
        {tile("Catalogue", catalogue.shown, `${catalogue.withVideo} vidéos${catalogue.free ? ` · ${catalogue.free} gratuits` : ""}${catalogue.hidden ? ` · ${catalogue.hidden} masqués` : ""}`)}
      </div>

      {/* Free prompts: how many people took one, and which. */}
      {d.freeCopies && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-[#121214] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">Prompts gratuits copiés</p>
            <p className="text-sm text-white/70"><span className="text-lg font-bold text-[#FAFAFA]">{d.freeCopies.people}</span> personne(s) · {d.freeCopies.copies} copie(s)</p>
          </div>
          <table className="mt-3 w-full text-left text-sm">
            <thead><tr className="text-[11px] uppercase tracking-wide text-white/35"><th className="pb-2 font-medium">Prompt</th><th className="pb-2 text-right font-medium">Personnes</th><th className="pb-2 text-right font-medium">Copies</th></tr></thead>
            <tbody>
              {d.freeCopies.prompts.map((row) => (
                <tr key={row.file} className="border-t border-white/[0.06]">
                  <td className="py-2 pr-2 text-white/80">{prompts.find((p) => p.file === row.file)?.title || row.file}{!row.free && <span className="ml-2 text-[11px] text-white/35">(plus gratuit)</span>}</td>
                  <td className="py-2 text-right font-semibold text-[#FAFAFA]">{row.people}</td>
                  <td className="py-2 text-right text-white/60">{row.copies}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {alerts.length > 0 && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-[#121214] p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">À regarder</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {alerts.map((a, i) => <li key={i} className={a.tone}>{a.text}</li>)}
          </ul>
        </div>
      )}

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {/* Emails per day. A bar chart because the shape is the point: a flat
            week and a spike after a post are different news. */}
        <div className="rounded-2xl border border-white/10 bg-[#121214] p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">Emails par jour · {perDay.length} j</p>
          <div className="mt-3 flex h-24 items-end gap-1">
            {perDay.map((p) => (
              <div key={p.day} className="group relative flex-1" title={`${p.day} — ${p.count}`}>
                <div
                  className={`w-full rounded-t transition ${p.count ? "bg-emerald-400/70 group-hover:bg-emerald-300" : "bg-white/[0.06]"}`}
                  style={{ height: `${Math.max(p.count ? 6 : 2, (p.count / maxDay) * 96)}px` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-white/30">
            <span>{perDay[0]?.day.slice(5)}</span>
            <span>max {maxDay}/j</span>
            <span>{perDay[perDay.length - 1]?.day.slice(5)}</span>
          </div>
        </div>

        {/* Which plans the paying customers are actually on — including the
            retired ones, which is the only place they are still visible. */}
        <div className="rounded-2xl border border-white/10 bg-[#121214] p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">Répartition par offre</p>
          {Object.keys(c.byKind).length === 0 ? (
            <p className="mt-3 text-sm text-white/40">Aucun client payant identifié.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {Object.entries(c.byKind)
                .sort((a, b) => b[1] - a[1])
                .map(([kind, count]) => (
                  <li key={kind} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-white/70">
                      {KIND_LABELS[kind] || kind}
                      {!MONTHLY_EQUIV[kind] && kind !== "lifetime" && kind !== "pack" && <span className="ml-1.5 text-[11px] text-white/30">tarif inconnu</span>}
                    </span>
                    <span className="flex-none font-semibold text-[#FAFAFA]">{count}</span>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>

      {/* The settings whose absence shows up as a customer complaint days
          later, rather than as an error anyone would notice today. */}
      <div className="mt-3 rounded-2xl border border-white/10 bg-[#121214] p-4">
        <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">Configuration</p>
        <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {HEALTH.map(([label, ok, why]) => (
            <li key={label} className="flex items-start gap-2 text-sm">
              <span className={`mt-0.5 flex-none ${ok ? "text-emerald-300" : "text-red-300"}`}>{ok ? "✓" : "✗"}</span>
              <span className="min-w-0">
                <span className={ok ? "text-white/70" : "text-red-300"}>{label}</span>
                {!ok && <span className="block text-[11px] leading-4 text-white/40">{why}</span>}
              </span>
            </li>
          ))}
        </ul>
        {/* What Paddle last sent and what came of it: the first thing to
            read when a sale did not ping or did not unlock. */}
        {/* What each payment webhook last received and what came of it: the
            first thing to read when a sale did not ping or did not unlock.
            The processor selling now first; another only once it has called. */}
        {[["mollie", "Mollie", "https://movento.dev/api/mollie-webhook", "Mollie l'appelle tout seul à chaque paiement : vérifie que MOLLIE_API_KEY est dans Vercel et fais un paiement test."], ["paddle", "Paddle", "https://movento.dev/api/paddle-webhook", "vérifie la destination dans Paddle → Developer Tools → Notifications."]]
          .filter(([key]) => d.webhooks?.[key] || d.checkoutProvider === key)
          .map(([key, name, url, hint]) => {
            const w = d.webhooks?.[key];
            return (
              <div key={key} className="mt-4 border-t border-white/[0.07] pt-4 text-sm">
                <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">Dernière notification {name}</p>
                {w ? (
                  <p className={`mt-1.5 ${w.code >= 400 ? "text-red-300" : "text-white/70"}`}>
                    {new Date(w.at).toLocaleString("fr-FR")} · {w.event || "?"} · code {w.code} · {w.outcome}
                    <span className="block text-xs text-white/45">Telegram : {w.telegram}</span>
                  </p>
                ) : (
                  <p className="mt-1.5 text-red-300">Aucune reçue. {name} n'a jamais appelé {url} : {hint}</p>
                )}
              </div>
            );
          })}
        {d.health.telegram && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/[0.07] pt-4">
            <button type="button" onClick={() => connectTelegram(false)} disabled={tgSetup.loading} className="rounded-xl border border-white/10 bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white/70 transition hover:text-[#FAFAFA] disabled:opacity-50">
              {tgSetup.loading && !tgSetup.test ? "Connexion…" : "Activer les commandes Telegram"}
            </button>
            <button type="button" onClick={() => connectTelegram(true)} disabled={tgSetup.loading} className="rounded-xl border border-white/10 bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white/70 transition hover:text-[#FAFAFA] disabled:opacity-50">
              {tgSetup.loading && tgSetup.test ? "Envoi…" : "Envoyer une notif test"}
            </button>
            <span className={`text-xs ${tgSetup.error ? "text-red-300" : "text-white/45"}`}>
              {tgSetup.error || (tgSetup.ok ? (tgSetup.test ? "Notif test envoyée : regarde Telegram." : "C'est fait : écris /ventes à ton bot.") : "Pour demander tes ventes au bot : /ventes, /derniers, /abonnes.")}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

// The /admin page: the business above, then the per-email tools, then the live
// list of captured emails. Unlisted, gated by ADMIN_TOKEN server-side, and
// never linked from the site: the API is what actually protects the data, this
// page only carries the token.
function AdminLeadsPage() {
  const [token, setToken] = useState(() => {
    try { return window.localStorage.getItem("movento_admin_token") || ""; } catch { return ""; }
  });
  const [input, setInput] = useState("");
  const [state, setState] = useState({ loading: false, error: "", total: 0, leads: [], fetchedAt: null });
  // A signed-in account listed in ADMIN_EMAILS (server side) gets in without
  // the token: its session cookie rides along on every call, and "session"
  // stands in for the token so the page loads.
  const [sessionAdmin, setSessionAdmin] = useState(() => (token ? "no" : "checking"));
  useEffect(() => {
    if (token) return undefined;
    let off = false;
    fetch(`${API_BASE_URL}/api/admin-overview`, { credentials: "include" })
      .then((r) => { if (off) return; if (r.ok) setToken("session"); else setSessionAdmin("no"); })
      .catch(() => { if (!off) setSessionAdmin("no"); });
    return () => { off = true; };
  }, [token]);
  const [live, setLive] = useState(true);
  // Emails that showed up while the page was open, so a new signup is visible
  // at a glance instead of silently appearing in the list.
  const seenRef = useRef(null);
  const [fresh, setFresh] = useState(() => new Set());

  // "Why does this email have access" for a support case: reads the same
  // sources the site itself checks (the Redis grant, then the live Whop
  // membership) so the answer traces back to a specific reason instead of a
  // guess.
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookup, setLookup] = useState({ loading: false, error: "", data: null });
  // Two clicks to actually delete something: the first arms it, the second (on
  // the same email) fires. Same shape as the subscription page's cancel flow.
  const [revoke, setRevoke] = useState({ confirming: false, loading: false, error: "" });
  const [grant, setGrant] = useState({ confirming: false, loading: false, error: "" });
  // Which plan a manual grant records. Monthly by default: it is what a
  // Gumroad buyer whose sale did not reach the site has bought.
  const [grantPlan, setGrantPlan] = useState("m1");
  // The options given with a lifetime grant (kit, team, leads).
  const [grantAddons, setGrantAddons] = useState([]);

  async function fetchLookup(value) {
    setLookup({ loading: true, error: "", data: null });
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin-lookup?email=${encodeURIComponent(value)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setLookup({ loading: false, error: "Token refusé.", data: null });
        return;
      }
      if (!response.ok) throw new Error(data.error || "Recherche impossible.");
      setLookup({ loading: false, error: "", data });
    } catch (error) {
      setLookup({ loading: false, error: error.message, data: null });
    }
  }

  async function runLookup(e) {
    e.preventDefault();
    const value = lookupEmail.trim();
    if (!value) return;
    setRevoke({ confirming: false, loading: false, error: "" });
    setGrant({ confirming: false, loading: false, error: "" });
    await fetchLookup(value);
  }

  // A forgotten password: taken off, the customer's browsers signed out. Two
  // clicks, as it signs a customer out.
  const [pwReset, setPwReset] = useState({ confirming: false, loading: false, error: "" });
  async function resetPassword() {
    if (!pwReset.confirming) { setPwReset({ confirming: true, loading: false, error: "" }); return; }
    setPwReset({ confirming: true, loading: true, error: "" });
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin-lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email: lookup.data.email, action: "reset-password" }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Réinitialisation impossible.");
      setLookup({ loading: false, error: "", data });
      setPwReset({ confirming: false, loading: false, error: "" });
    } catch (error) {
      setPwReset({ confirming: false, loading: false, error: error.message });
    }
  }

  // The Studio plan given by hand (no payment, no end date) or taken back.
  const [studioPlan, setStudioPlan] = useState("agence");
  const [studioAct, setStudioAct] = useState({ loading: false, error: "" });
  async function runStudio(action) {
    setStudioAct({ loading: true, error: "" });
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin-lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email: lookup.data.email, action, studioPlan }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Action impossible.");
      setLookup({ loading: false, error: "", data });
      setStudioAct({ loading: false, error: "" });
    } catch (error) {
      setStudioAct({ loading: false, error: error.message });
    }
  }

  async function runRevoke() {
    if (!revoke.confirming) {
      setRevoke({ confirming: true, loading: false, error: "" });
      return;
    }
    setRevoke({ confirming: true, loading: true, error: "" });
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin-lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email: lookup.data.email, action: "revoke" }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Retrait impossible.");
      setLookup({ loading: false, error: "", data });
      setRevoke({ confirming: false, loading: false, error: "" });
    } catch (error) {
      setRevoke({ confirming: false, loading: false, error: error.message });
    }
  }

  // Hands the catalogue and the ebook to an email that never paid — a gift, a
  // tester, a refund made good. Two clicks like the revoke below, because it
  // gives away the product.
  async function runGrant() {
    if (!grant.confirming) {
      setGrant({ confirming: true, loading: false, error: "" });
      return;
    }
    setGrant({ confirming: true, loading: true, error: "" });
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin-lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email: lookup.data.email, action: "grant", plan: grantPlan, ...(grantPlan === "lifetime" && grantAddons.length ? { addons: grantAddons } : {}) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Attribution impossible.");
      setLookup({ loading: false, error: "", data });
      setGrant({ confirming: false, loading: false, error: "" });
    } catch (error) {
      setGrant({ confirming: false, loading: false, error: error.message });
    }
  }

  const LOOKUP_REASONS = {
    blocked: { label: "Bloqué — l'accès est refusé quoi que dise Whop", tone: "text-red-300" },
    redis_grant: { label: "Accès enregistré sur le site (paiement reçu ou ajout manuel)", tone: "text-emerald-300" },
    whop_free_trial: { label: "Essai gratuit Whop en cours — pas encore facturé", tone: "text-amber-300" },
    whop_membership: { label: "Adhésion Whop active (achat ou ajout manuel)", tone: "text-emerald-300" },
    pack_only: { label: "A acheté le pack de prompts, pas l'accès complet", tone: "text-white/70" },
    none: { label: "Aucun accès trouvé", tone: "text-white/40" },
  };

  // The full access list, and the block switch that goes with it. Blocking is
  // the durable one: revoking above only deletes our record, which a live Whop
  // membership rewrites on the next check.
  const [access, setAccess] = useState({ loading: false, error: "", rows: [], blocked: [], loaded: false, audited: false });

  // What Whop says about each row's payment. "unpaid" is the one that matters:
  // access on our side with no membership behind it.
  const PAYMENT_LABELS = {
    paid: { label: "payé", tone: "text-emerald-300" },
    paid_pack: { label: "pack payé", tone: "text-emerald-300" },
    trial: { label: "essai — pas encore payé", tone: "text-amber-300" },
    past_due: { label: "impayé — renouvellement en échec", tone: "text-amber-300" },
    canceling: { label: "payé — se termine bientôt", tone: "text-white/50" },
    unpaid: { label: "aucun paiement trouvé", tone: "text-red-300" },
    blocked: { label: "bloqué", tone: "text-white/40" },
    unknown: { label: "non vérifié", tone: "text-white/40" },
  };
  const [accessQuery, setAccessQuery] = useState("");
  const [busyEmail, setBusyEmail] = useState("");
  const [showAccess, setShowAccess] = useState(false);

  async function callAccess(method, body, audit) {
    const response = await fetch(`${API_BASE_URL}/api/admin-access${audit ? "?audit=1" : ""}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) throw new Error("Token refusé.");
    if (!response.ok) throw new Error(data.error || "Lecture impossible.");
    return data;
  }

  async function loadAccess(audit = access.audited) {
    setAccess((a) => ({ ...a, loading: true, error: "" }));
    try {
      const data = await callAccess("GET", null, audit);
      setAccess({
        loading: false,
        error: data.auditError ? `Whop: ${data.auditError}` : "",
        rows: data.rows || [],
        blocked: data.blocked || [],
        loaded: true,
        audited: Boolean(data.audited),
      });
    } catch (error) {
      setAccess((a) => ({ ...a, loading: false, error: error.message }));
    }
  }

  async function toggleBlock(email, blocked) {
    setBusyEmail(email);
    try {
      // Carries the audit flag through, so blocking someone does not silently
      // drop the payment column the list was just showing.
      const data = await callAccess("POST", { email, action: blocked ? "unblock" : "block" }, access.audited);
      setAccess({ loading: false, error: "", rows: data.rows || [], blocked: data.blocked || [], loaded: true, audited: Boolean(data.audited) });
      // Keep the single-email panel above honest if it is showing this address.
      // Re-read it rather than patching the fields by hand: unblocking restores
      // whatever access was underneath, and only the server knows what that is.
      if (lookup.data?.email === email) await fetchLookup(email);
    } catch (error) {
      setAccess((a) => ({ ...a, error: error.message }));
    } finally {
      setBusyEmail("");
    }
  }

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;

    async function load() {
      setState((s) => ({ ...s, loading: true }));
      try {
        const response = await fetch(`${API_BASE_URL}/api/leads?limit=500`, { headers: { Authorization: `Bearer ${token}` } });
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (response.status === 401) {
          setState({ loading: false, error: "Token refusé.", total: 0, leads: [], fetchedAt: null });
          return;
        }
        if (!response.ok) throw new Error(data.error || "Lecture impossible.");

        const leads = data.leads || [];
        if (seenRef.current) {
          const added = leads.map((l) => l.email).filter((e) => !seenRef.current.has(e));
          if (added.length) setFresh((prev) => new Set([...prev, ...added]));
        }
        seenRef.current = new Set(leads.map((l) => l.email));
        setState({ loading: false, error: "", total: data.total || leads.length, leads, fetchedAt: new Date() });
      } catch (error) {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error: error.message }));
      }
    }

    load();
    if (!live) return () => { cancelled = true; };
    const id = window.setInterval(load, 10000);
    return () => { cancelled = true; window.clearInterval(id); };
  }, [token, live]);

  function saveToken(e) {
    e.preventDefault();
    const value = input.trim();
    if (!value) return;
    try { window.localStorage.setItem("movento_admin_token", value); } catch (_) {}
    setToken(value);
    setInput("");
  }

  function forget() {
    try { window.localStorage.removeItem("movento_admin_token"); } catch (_) {}
    setToken("");
    setState({ loading: false, error: "", total: 0, leads: [], fetchedAt: null });
    seenRef.current = null;
    setFresh(new Set());
  }

  // Everyone known without a paid access today (api/leads.js ?export=prospects),
  // for a follow-up mailing: leads, onboarding accounts, Studio users.
  // And everyone with a running access and an option left to take (api/
  // admin-access.js ?export=members), with which ones.
  const [prospectBusy, setProspectBusy] = useState("");
  const exportProspects = () => downloadList("prospects", "/api/leads?export=prospects&format=csv", "movento-emails-sans-acces");
  const exportMembers = () => downloadList("members", "/api/admin-access?export=members", "movento-abonnes-options");
  async function downloadList(id, path, name) {
    setProspectBusy(id);
    try {
      const response = await fetch(`${API_BASE_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error(response.status === 401 ? "Token refusé." : "Export impossible.");
      const url = URL.createObjectURL(await response.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      window.alert(error.message);
    } finally {
      setProspectBusy("");
    }
  }

  function exportCsv() {
    const rows = [["email", "date", "prompt", "ref", "source", "dernier paiement"]].concat(
      state.leads.map((l) => [l.email, l.registeredAt || "", l.prompt || "", l.ref || "", l.source || "", l.lastAttempt ? `${l.lastAttempt.status} ${l.lastAttempt.plan} ${l.lastAttempt.amount}` : ""]),
    );
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "movento-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const ago = (iso) => {
    if (!iso) return "";
    const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (seconds < 60) return `il y a ${seconds}s`;
    if (seconds < 3600) return `il y a ${Math.round(seconds / 60)} min`;
    if (seconds < 86400) return `il y a ${Math.round(seconds / 3600)} h`;
    return `il y a ${Math.round(seconds / 86400)} j`;
  };

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const today = state.leads.filter((l) => l.registeredAt && new Date(l.registeredAt) >= startOfDay).length;
  const last24h = state.leads.filter((l) => l.registeredAt && Date.now() - new Date(l.registeredAt).getTime() < 86400000).length;

  if (!token && sessionAdmin === "checking") {
    return <main className="grid min-h-screen place-items-center bg-[#0A0A0B] text-sm text-white/45">Vérification…</main>;
  }

  if (!token) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#0A0A0B] px-6 text-[#FAFAFA]">
        <form onSubmit={saveToken} className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#121214] p-8 shadow-sm">
          <Logo />
          <h1 className="mt-6 text-xl font-bold tracking-tight text-[#FAFAFA]">Emails en direct</h1>
          <p className="mt-2 text-sm leading-6 text-white/55">Colle le token d'administration pour voir les inscriptions aux prompts gratuits.</p>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="ADMIN_TOKEN"
            className="mt-5 w-full rounded-2xl border border-white/10 px-4 py-3 text-sm outline-none transition focus:border-white/35 focus:ring-4 focus:ring-white/10"
          />
          <button type="submit" className="mt-3 w-full rounded-2xl bg-[#08080A] py-3 text-sm font-semibold text-white transition hover:bg-[#141418]">Entrer</button>
          <p className="mt-4 text-center text-xs text-white/45">Compte admin ? <a href="/connexion?next=%2Fadmin" className="font-semibold text-white/75 underline-offset-4 hover:underline">Connecte-toi</a> avec ton email.</p>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0A0A0B] pb-24 text-[#FAFAFA]">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-white/[0.05] backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-4">
          <a href="/" className="transition hover:opacity-80"><Logo /></a>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button onClick={() => setLive((v) => !v)} className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${live ? "border-emerald-400/25 bg-emerald-400/[0.07] text-emerald-300" : "border-white/10 bg-[#121214] text-white/55"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${live ? "animate-pulse bg-emerald-400/[0.1]0" : "bg-slate-300"}`} />
              {live ? "En direct" : "En pause"}
            </button>
            <button onClick={exportCsv} className="rounded-full border border-white/10 bg-[#121214] px-3.5 py-2 text-xs font-semibold text-white/60 transition hover:text-[#FAFAFA]">CSV</button>
            <button onClick={exportProspects} disabled={Boolean(prospectBusy)} title="Tous les emails connus sans accès payant : prompts gratuits, roue, paiements non aboutis, questionnaire, Studio" className="rounded-full border border-emerald-400/25 bg-emerald-400/[0.08] px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:text-white disabled:opacity-50">{prospectBusy === "prospects" ? "…" : "Emails sans accès (CSV)"}</button>
            <button onClick={exportMembers} disabled={Boolean(prospectBusy)} title="Tous les abonnés à qui il manque au moins une option, avec les options à leur proposer" className="rounded-full border border-emerald-400/25 bg-emerald-400/[0.08] px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:text-white disabled:opacity-50">{prospectBusy === "members" ? "…" : "Abonnés (CSV)"}</button>
            <button onClick={forget} className="rounded-full border border-white/10 bg-[#121214] px-3.5 py-2 text-xs font-semibold text-white/40 transition hover:text-[#FAFAFA]">Quitter</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-6 pt-10">
        <h1 className="text-3xl font-bold tracking-[-0.03em] text-[#FAFAFA]">Tableau de bord</h1>
        <p className="mt-2 text-sm text-white/55">movento.dev — clients, revenus, emails et santé de la boutique.</p>

        {state.error && <div className="mt-6 rounded-2xl border border-red-400/25 bg-red-400/[0.08] p-4 text-sm text-red-300">{state.error}</div>}

        <React.Suspense fallback={null}><AdminRefs token={token} base={API_BASE_URL} /></React.Suspense>
        <AdminVotes token={token} />
        <AdminOverview token={token} />
        <React.Suspense fallback={null}><AdminOnboarding token={token} base={API_BASE_URL} /></React.Suspense>
        <React.Suspense fallback={null}><AdminJourney token={token} base={API_BASE_URL} /></React.Suspense>
        <AdminCustomPrompts token={token} />

        <form onSubmit={runLookup} className="mt-6 rounded-2xl border border-white/10 bg-[#121214] p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">Pourquoi cet email a-t-il accès ?</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <input
              type="email"
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="client@exemple.com"
              className="min-w-[220px] flex-1 rounded-xl border border-white/10 bg-[#0A0A0B] px-3.5 py-2.5 text-sm outline-none transition focus:border-white/35 focus:ring-4 focus:ring-white/10"
            />
            <button type="submit" disabled={lookup.loading} className="rounded-xl bg-[#08080A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#141418] disabled:opacity-60">{lookup.loading ? "…" : "Chercher"}</button>
          </div>
          {lookup.error && <p className="mt-3 text-sm text-red-300">{lookup.error}</p>}
          {lookup.data && (
            <div className="mt-4 space-y-3 border-t border-white/[0.07] pt-4 text-sm">
              <p className={`font-semibold ${LOOKUP_REASONS[lookup.data.reason]?.tone || "text-white/70"}`}>
                {LOOKUP_REASONS[lookup.data.reason]?.label || lookup.data.reason} {lookup.data.hasAccess ? "· accès complet actif" : ""}
              </p>
              {lookup.data.redis && (
                <div className="text-white/55">
                  <p className="text-white/40">Accès enregistré sur le site</p>
                  <p>{KIND_LABELS[lookup.data.redis.kind] || lookup.data.redis.kind || "?"} · {lookup.data.redis.plan?.startsWith("admin_grant") ? "ajout manuel" : lookup.data.redis.provider === "gumroad" ? "paiement Gumroad" : "paiement Whop"} · accordé {formatDate(lookup.data.redis.grantedAt) || "?"}</p>
                </div>
              )}
              {lookup.data.gumroad && (
                <div className="text-white/55">
                  <p className="text-white/40">Abonnement Gumroad</p>
                  <p>
                    {!lookup.data.gumroad.configured
                      ? "GUMROAD_ACCESS_TOKEN absent — impossible de vérifier sur Gumroad."
                      : lookup.data.gumroad.found
                        ? `${KIND_LABELS[lookup.data.gumroad.kind] || lookup.data.gumroad.kind} · statut ${lookup.data.gumroad.status}`
                        : "Aucun abonnement actif sur Gumroad pour cet email."}
                  </p>
                </div>
              )}
              {lookup.data.whop.found && (
                <div className="text-white/55">
                  <p className="text-white/40">Adhésion Whop</p>
                  <p>{lookup.data.whop.product || "?"} · statut {lookup.data.whop.status || "?"} · plan {lookup.data.whop.planKind || lookup.data.whop.planId || "inconnu"}{lookup.data.whop.renewalPeriodEnd ? ` · renouvelle le ${formatDate(lookup.data.whop.renewalPeriodEnd)}` : ""}</p>
                </div>
              )}
              {!lookup.data.whop.configured && <p className="text-white/40">Clé API Whop non configurée — vérification limitée à Redis.</p>}
              {lookup.data.whop.error && <p className="text-red-300/80">Whop: {lookup.data.whop.error}</p>}
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-white/70">
                <span>Mot de passe : {lookup.data.passwordSet ? "créé" : "pas encore créé"}</span>
                {lookup.data.passwordSet && <button type="button" onClick={resetPassword} disabled={pwReset.loading} className="text-xs font-semibold text-amber-300 underline-offset-4 hover:underline disabled:opacity-60">{pwReset.loading ? "…" : pwReset.confirming ? "Confirmer la réinitialisation" : "Réinitialiser (mot de passe oublié)"}</button>}
                {lookup.data.passwordReset && <span className="text-xs text-emerald-300">Réinitialisé : le client en crée un nouveau à sa prochaine visite.</span>}
                {pwReset.error && <span className="text-xs text-red-300">{pwReset.error}</span>}
              </p>
              {lookup.data.studio && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-white/70">
                  <span>Studio : formule <strong className="text-white">{({ free: "Gratuit", starter: "Starter", pro: "Pro", agence: "Agence" })[lookup.data.studio.plan] || lookup.data.studio.plan}</strong>{lookup.data.studio.granted ? " (offerte)" : lookup.data.studio.until ? ` jusqu'au ${formatDate(lookup.data.studio.until)}` : ""}</span>
                  <select value={studioPlan} onChange={(e) => setStudioPlan(e.target.value)} className="rounded-lg border border-white/10 bg-black px-2 py-1 text-xs text-white">
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                    <option value="agence">Agence</option>
                  </select>
                  <button type="button" onClick={() => runStudio("studio-grant")} disabled={studioAct.loading} className="text-xs font-semibold text-emerald-300 underline-offset-4 hover:underline disabled:opacity-60">{studioAct.loading ? "…" : "Offrir cette formule Studio"}</button>
                  {lookup.data.studio.plan !== "free" && <button type="button" onClick={() => runStudio("studio-revoke")} disabled={studioAct.loading} className="text-xs font-semibold text-red-300 underline-offset-4 hover:underline disabled:opacity-60">Retirer la formule Studio</button>}
                  {studioAct.error && <span className="text-xs text-red-300">{studioAct.error}</span>}
                </div>
              )}
              {lookup.data.addons?.length > 0 && <p className="text-white/70">Options : {lookup.data.addons.map((id) => ADDONS.find((a) => a.id === id)?.name || id).join(" · ")}</p>}
              {lookup.data.teamOwner && <p className="text-white/70">Membre de l'équipe de {lookup.data.teamOwner} (Licence agence).</p>}
              {(lookup.data.packCredits > 0 || lookup.data.ownedPrompts.length > 0) && (
                <div className="text-white/55">
                  <p>Pack: {lookup.data.packCredits} crédit(s) restant(s), {lookup.data.ownedPrompts.length} prompt(s) débloqué(s).</p>
                  {lookup.data.ownedPrompts.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-white/70">
                      {lookup.data.ownedPrompts.map((file) => {
                        const item = prompts.find((p) => p.file === file);
                        return <li key={file}>{item ? <a href={promptPath(item)} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">{item.title}</a> : file}</li>;
                      })}
                    </ul>
                  )}
                </div>
              )}
              <p className={lookup.data.webhookSecretConfigured ? "text-white/40" : "font-semibold text-red-300"}>
                {lookup.data.webhookSecretConfigured ? "Signature du webhook Whop vérifiée." : "⚠ WHOP_WEBHOOK_SECRET absent — le webhook accepte des requêtes non signées."}
              </p>

              {lookup.data.revoked && <p className="font-semibold text-emerald-300">Accès retiré.</p>}

              {/* The durable one. Offered whatever the records say — an email
                  with nothing on file can still be blocked ahead of time, and a
                  blocked one always needs a way back. */}
              <div className="border-t border-white/[0.07] pt-3">
                <button
                  type="button"
                  onClick={() => toggleBlock(lookup.data.email, lookup.data.blocked)}
                  disabled={busyEmail === lookup.data.email}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${lookup.data.blocked ? "border border-white/15 bg-[#0A0A0B] text-white/70 hover:text-[#FAFAFA]" : "bg-red-500 text-white hover:bg-red-400"}`}
                >
                  {busyEmail === lookup.data.email ? "…" : lookup.data.blocked ? "Débloquer" : "Bloquer définitivement"}
                </button>
                <p className="mt-2 text-xs text-white/40">
                  {lookup.data.blocked
                    ? "Débloquer rend l'accès que cet email avait avant le blocage, s'il en avait un."
                    : "Bloquer refuse l'accès avant même de consulter Whop — contrairement au retrait ci-dessous, une adhésion active ne le contourne pas."}
                </p>
              </div>

              {/* Gives the catalogue away, so it is shown whether or not a
                  record exists — granting to an email with nothing on file is
                  the whole point. Lifts a block too: a block is checked before
                  everything else, so a grant on a blocked email would change
                  nothing. */}
              <div className="border-t border-white/[0.07] pt-3">
                {/* The plan the grant records. Re-granting on another plan
                    replaces the record, which is how a grant is corrected. */}
                <div className="mb-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Offre à donner">
                  {[["m1", "Mensuel"], ["lifetime", "À vie"], ["m3", "3 mois"], ["m12", "Annuel"]].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={grantPlan === id}
                      onClick={() => { setGrantPlan(id); setGrant({ confirming: false, loading: false, error: "" }); }}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${grantPlan === id ? "bg-[#FAFAFA] text-[#0A0A0B]" : "border border-white/10 bg-[#0A0A0B] text-white/55 hover:text-[#FAFAFA]"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {/* The options sold with lifetime, given with it: same record
                    as a purchase, so /kit, /team and /leads open for this
                    email. Already-held options stay; a grant only adds. */}
                {grantPlan === "lifetime" && (
                  <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2" role="group" aria-label="Options à donner">
                    {GIFT_ADDONS.map((addon) => (
                      <label key={addon.id} className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-white/70">
                        <input
                          type="checkbox"
                          checked={grantAddons.includes(addon.id)}
                          onChange={(e) => { setGrantAddons((list) => (e.target.checked ? [...list, addon.id] : list.filter((id) => id !== addon.id))); setGrant({ confirming: false, loading: false, error: "" }); }}
                          className="h-4 w-4 accent-emerald-400"
                        />
                        {addon.name}
                      </label>
                    ))}
                    <button type="button" onClick={() => { setGrantAddons(grantAddons.length === GIFT_ADDONS.length ? [] : GIFT_ADDONS.map((a) => a.id)); setGrant({ confirming: false, loading: false, error: "" }); }} className="text-xs font-semibold text-emerald-300 hover:text-emerald-200">
                      {grantAddons.length === GIFT_ADDONS.length ? "Aucune option" : "Toutes les options"}
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={runGrant}
                  disabled={grant.loading}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${grant.confirming ? "bg-emerald-500 text-white hover:bg-emerald-400" : "border border-emerald-400/30 bg-emerald-400/[0.08] text-emerald-300 hover:bg-emerald-400/[0.14]"}`}
                >
                  {grant.loading ? "…" : `${grant.confirming ? "Confirmer" : "Donner"} l'accès ${GRANT_PLAN_LABELS[grantPlan]}${grantPlan === "lifetime" && grantAddons.length ? ` + ${grantAddons.length} option${grantAddons.length > 1 ? "s" : ""}` : ""}`}
                </button>
                {grant.confirming && !grant.loading && (
                  <button type="button" onClick={() => setGrant({ confirming: false, loading: false, error: "" })} className="ml-2 text-sm text-white/40 hover:text-white/70">Annuler</button>
                )}
                <p className="mt-2 text-xs text-white/40">
                  {grantPlan === "lifetime"
                    ? `Tout le catalogue et l'ebook, pour toujours, sans paiement${grantAddons.length ? `, avec ${grantAddons.map((id) => ADDONS.find((x) => x.id === id)?.name || id).join(", ")}` : ""}`
                    : "Tout le catalogue et l'ebook, enregistré comme un abonnement Gumroad : la page « Mon abonnement » renvoie vers Gumroad pour le gérer"}
                  {lookup.data.redis ? " — remplace l'accès déjà enregistré" : ""}
                  {lookup.data.blocked ? " — et le blocage de cet email sera levé." : "."}
                </p>
                {lookup.data.granted && <p className="mt-2 text-sm font-semibold text-emerald-300">Accès {GRANT_PLAN_LABELS[lookup.data.redis?.kind] || ""} accordé.</p>}
                {grant.error && <p className="mt-2 text-sm text-red-300">{grant.error}</p>}
              </div>

              {/* Deletes only our own record — never touches Whop. A live Whop
                  membership re-grants itself through the fallback this same
                  endpoint reads, the next time that email is checked, so this
                  button is the fix for a stray record, not a way to stop
                  billing. The warning underneath says so whenever one exists. */}
              {lookup.data.redis && (
                <div className="border-t border-white/[0.07] pt-3">
                  {lookup.data.whop.found && (
                    <p className="mb-2 text-xs text-amber-300/90">
                      Une adhésion Whop est toujours active pour cet email — retirer l'accès ici ne l'annule pas, il reviendra au prochain contrôle tant qu'elle existe. Annule-la sur Whop pour un retrait définitif.
                    </p>
                  )}
                  {/* type="button" is load-bearing: this sits inside the search
                      <form>, and a bare <button> there defaults to type="submit"
                      — every click would have re-run the search first, which
                      resets `revoke` and made the confirm step unreachable. */}
                  <button
                    type="button"
                    onClick={runRevoke}
                    disabled={revoke.loading}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${revoke.confirming ? "bg-red-500 text-white hover:bg-red-400" : "border border-red-400/30 bg-red-400/[0.08] text-red-300 hover:bg-red-400/[0.14]"}`}
                  >
                    {revoke.loading ? "…" : revoke.confirming ? "Confirmer le retrait" : "Retirer l'accès"}
                  </button>
                  {revoke.confirming && !revoke.loading && (
                    <button type="button" onClick={() => setRevoke({ confirming: false, loading: false, error: "" })} className="ml-2 text-sm text-white/40 hover:text-white/70">Annuler</button>
                  )}
                  {revoke.error && <p className="mt-2 text-sm text-red-300">{revoke.error}</p>}
                </div>
              )}
            </div>
          )}
        </form>

        {/* Behind a toggle rather than always open: it scans the keyspace, so
            it is the one thing on this page worth asking for explicitly instead
            of running beside a list that refreshes every ten seconds. */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#121214] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">
              Tous les accès{access.loaded ? ` · ${access.rows.length}` : ""}
              {access.blocked.length ? ` · ${access.blocked.length} bloqué${access.blocked.length > 1 ? "s" : ""}` : ""}
            </p>
            <button
              type="button"
              onClick={() => { setShowAccess((v) => !v); if (!access.loaded) loadAccess(); }}
              className="rounded-xl border border-white/10 bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white/60 transition hover:text-[#FAFAFA]"
            >
              {showAccess ? "Masquer" : access.loaded ? "Afficher" : "Charger la liste"}
            </button>
          </div>

          {showAccess && (
            <div className="mt-4 border-t border-white/[0.07] pt-4">
              {access.error && <p className="mb-3 text-sm text-red-300">{access.error}</p>}
              {access.loading && <p className="text-sm text-white/40">Chargement…</p>}

              {access.loaded && !access.loading && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="search"
                      value={accessQuery}
                      onChange={(e) => setAccessQuery(e.target.value)}
                      placeholder="Filtrer par email…"
                      className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-[#0A0A0B] px-3.5 py-2 text-sm outline-none transition focus:border-white/35"
                    />
                    <button type="button" onClick={() => loadAccess(true)} className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${access.audited ? "border border-white/10 bg-[#0A0A0B] text-white/60 hover:text-[#FAFAFA]" : "bg-[#FAFAFA] text-[#0A0A0B] hover:bg-white"}`}>
                      {access.audited ? "Revérifier sur Whop" : "Vérifier les paiements"}
                    </button>
                    <button type="button" onClick={() => loadAccess()} className="rounded-xl border border-white/10 bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white/60 transition hover:text-[#FAFAFA]">Actualiser</button>
                  </div>

                  {/* Counts first: the question is "how many did not pay", and
                      scanning a list of rows to answer it is the slow way. */}
                  {access.audited && (
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      {["paid", "paid_pack", "trial", "past_due", "canceling", "unpaid", "blocked"].map((key) => {
                        const count = access.rows.filter((r) => r.payment === key).length;
                        if (!count) return null;
                        return <span key={key} className={PAYMENT_LABELS[key].tone}><span className="font-semibold">{count}</span> {PAYMENT_LABELS[key].label}</span>;
                      })}
                    </div>
                  )}
                  {access.audited && access.rows.some((r) => r.missingRecord) && (
                    <p className="mt-2 text-xs text-amber-300/90">
                      {access.rows.filter((r) => r.missingRecord).length} personne(s) paient sur Whop sans aucun accès enregistré ici — un webhook qui n'est jamais arrivé. Elles apparaissent en bas de la liste.
                    </p>
                  )}

                  {access.rows.length === 0 ? (
                    <p className="py-8 text-center text-sm text-white/40">Aucun accès enregistré.</p>
                  ) : (
                    <ul className="mt-3 divide-y divide-white/[0.07]">
                      {access.rows
                        .filter((r) => !accessQuery.trim() || r.email.toLowerCase().includes(accessQuery.trim().toLowerCase()))
                        .map((r) => (
                          <li key={r.email} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-3">
                            <span className="min-w-0 flex-1">
                              <button type="button" onClick={() => { setLookupEmail(r.email); fetchLookup(r.email); }} title="Voir le détail" className={`block max-w-full truncate text-left text-sm font-medium transition hover:text-white/70 ${r.blocked ? "text-red-300 line-through" : "text-[#FAFAFA]"}`}>{r.email}</button>
                              <span className="block truncate text-xs text-white/40">
                                {r.missingRecord ? "Aucun accès enregistré ici" : r.fullAccess ? `Accès complet${r.kind ? ` · ${r.kind}` : ""}${r.grantedAt ? ` · ${formatDate(r.grantedAt)}` : ""}` : "Pack"}
                                {r.credits > 0 || r.owned > 0 ? ` · ${r.credits} crédit(s), ${r.owned} prompt(s)` : ""}
                                {r.blocked ? " · bloqué" : ""}
                                {r.payment && r.payment !== "unknown" && (
                                  <> · <span className={PAYMENT_LABELS[r.payment]?.tone || "text-white/40"}>{PAYMENT_LABELS[r.payment]?.label || r.payment}</span>{r.whopProduct ? ` (${r.whopProduct})` : ""}</>
                                )}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleBlock(r.email, r.blocked)}
                              disabled={busyEmail === r.email}
                              className={`flex-none rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${r.blocked ? "border border-white/15 bg-[#0A0A0B] text-white/60 hover:text-[#FAFAFA]" : "border border-red-400/30 bg-red-400/[0.08] text-red-300 hover:bg-red-400/[0.16]"}`}
                            >
                              {busyEmail === r.email ? "…" : r.blocked ? "Débloquer" : "Bloquer"}
                            </button>
                          </li>
                        ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* The live end of the same data the overview summarises: this one
            refreshes on a timer, so it carries its own counters rather than
            leaving the reader to wonder whether the snapshot above moved. */}
        <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-lg font-bold tracking-tight text-[#FAFAFA]">
            Emails collectés <span className="text-white/35">{state.total}</span>
          </h2>
          <p className="text-xs text-white/40">
            {today} aujourd'hui · {last24h} sur 24 h
            {state.fetchedAt ? ` · lu à ${state.fetchedAt.toLocaleTimeString("fr-FR")}` : ""}
            {live && " · toutes les 10 s"}
          </p>
        </div>

        <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#121214]">
          {state.leads.length === 0 && !state.loading ? (
            <p className="px-5 py-10 text-center text-sm text-white/40">Aucun email pour l'instant.</p>
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {state.leads.map((lead) => (
                <li key={lead.email} className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3.5 transition ${fresh.has(lead.email) ? "bg-emerald-400/[0.1]/70" : ""}`}>
                  <span className="min-w-0 flex-1">
                    <button onClick={() => copyTextToClipboard(lead.email)} title="Copier" className="block max-w-full truncate text-left text-sm font-medium text-[#FAFAFA] transition hover:text-white/70">{lead.email}</button>
                    {lead.prompt && <span className="block truncate text-xs text-white/40">{lead.prompt}{lead.ref ? ` · via ${lead.ref}` : ""}</span>}
                    {(lead.source === "discount" || lead.source === "checkout" || lead.lastAttempt) && (
                      <span className="mt-0.5 block truncate text-xs text-white/45">
                        {lead.source === "discount" ? "🎁 email contre −10 €" : lead.source === "checkout" ? "Email donné au paiement" : ""}
                        {lead.lastAttempt && <span className={lead.lastAttempt.status === "failed" ? "text-red-300" : "text-amber-200"}>{lead.source === "discount" || lead.source === "checkout" ? " · " : ""}{lead.lastAttempt.status === "failed" ? "❌ paiement refusé" : "paiement abandonné"} ({lead.lastAttempt.plan === "lifetime" ? "à vie" : lead.lastAttempt.plan === "m1" ? "mensuel" : lead.lastAttempt.plan}, {lead.lastAttempt.amount} €) · {ago(lead.lastAttempt.at)}</span>}
                      </span>
                    )}
                  </span>
                  <span className="flex-none text-xs text-white/40">{ago(lead.registeredAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}

// Paddle.js, shared by the real checkout and the /paddle-test page.
// Paddle.Initialize may only run once per page and takes a single event
// callback, so that callback hands every event to whoever is listening now:
// the checkout layer that is open, or the test page's log.
const PADDLE_SCRIPT_URL = "https://cdn.paddle.com/paddle/v2/paddle.js";
let paddleReady = null;
const paddleListeners = new Set();
function onPaddleEvent(fn) {
  paddleListeners.add(fn);
  return () => paddleListeners.delete(fn);
}

function loadPaddle(cfg) {
  const onEvent = (ev) => paddleListeners.forEach((fn) => { try { fn(ev); } catch (e) { console.error(e); } });
  if (paddleReady) return paddleReady;
  paddleReady = new Promise((resolve, reject) => {
    const start = () => {
      try {
        const P = window.Paddle;
        if (!P) throw new Error("Paddle.js s'est chargé sans exposer Paddle.");
        // Before Initialize, or the sandbox token is checked against production.
        if (cfg.environment === "sandbox") P.Environment.set("sandbox");
        P.Initialize({ token: cfg.token, eventCallback: onEvent });
        resolve(P);
      } catch (e) {
        reject(e);
      }
    };
    if (window.Paddle) return start();
    const s = document.createElement("script");
    s.src = PADDLE_SCRIPT_URL;
    s.async = true;
    s.onload = start;
    s.onerror = () => reject(new Error("Impossible de charger Paddle.js."));
    document.head.appendChild(s);
  });
  paddleReady.catch(() => { paddleReady = null; });
  return paddleReady;
}

function PaddleTestPage() {
  const [state, setState] = useState({ phase: "loading", error: "", cfg: null });
  const [log, setLog] = useState([]);
  const add = (line) => setLog((l) => [...l.slice(-40), `${new Date().toLocaleTimeString("fr-FR")} · ${line}`]);

  useEffect(() => {
    let alive = true;
    const stop = onPaddleEvent((ev) => {
      const name = ev?.name || ev?.type || "événement";
      const detail = ev?.data?.status || ev?.error?.detail || ev?.detail || "";
      add(detail ? `${name} — ${detail}` : name);
    });
    (async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/api/paddle-config`);
        let cfg = {};
        try { cfg = await r.json(); } catch { cfg = {}; }
        if (!r.ok || !cfg.token) throw new Error(cfg.error || `La configuration Paddle a répondu ${r.status}.`);
        if (cfg.warning) add(`attention : ${cfg.warning}`);
        await loadPaddle(cfg);
        if (alive) {
          setState({ phase: "ready", error: "", cfg });
          add(`Paddle prêt, environnement ${cfg.environment}`);
        }
      } catch (e) {
        if (alive) setState({ phase: "error", error: e.message, cfg: null });
      }
    })();
    return () => { alive = false; stop(); };
  }, []);

  // The address the test pays with. In sandbox the webhook only unlocks the
  // addresses in PADDLE_TEST_EMAILS (and teammoventoino1@gmail.com), so this
  // has to be one of them for the unlock check below to pass.
  const [testEmail, setTestEmail] = useState("teammoventoino1@gmail.com");
  const [access, setAccess] = useState("");

  function openCheckout(planId) {
    const { cfg } = state;
    const priceId = cfg.prices[planId];
    if (!priceId) { add(`aucun prix configuré pour ${planId}`); return; }
    add(`ouverture du paiement ${planId}, prix ${priceId}`);
    try {
      window.Paddle.Checkout.open({
        items: [{ priceId, quantity: 1 }],
        customer: testEmail ? { email: testEmail } : undefined,
        customData: { plan: planId, email: testEmail },
        settings: { displayMode: "overlay", theme: "dark", locale: "fr" },
      });
    } catch (e) {
      add(`erreur : ${e.message}`);
    }
  }

  // The site's own checkout (PaddleCheckout: inline form beside the order
  // summary), opened here on either plan, so the real design can be tried
  // against the real Paddle before the buy buttons are switched to it.
  const [inlinePlan, setInlinePlan] = useState(null);

  // The same check the site makes after a purchase: did the webhook (or the
  // API fallback) record access for this address?
  async function checkAccess() {
    setAccess("…");
    try {
      const r = await fetch(`${API_BASE_URL}/api/verify-access`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: cleanEmail(testEmail) }) });
      const d = await r.json().catch(() => ({}));
      setAccess(d.hasAccess ? "Accès débloqué ✓" : "Pas encore d'accès — le webhook n'est pas arrivé, ou l'adresse n'est pas dans PADDLE_TEST_EMAILS.");
    } catch {
      setAccess("Vérification impossible.");
    }
  }

  return (
    <main className="min-h-screen bg-[#0A0A0B] px-6 py-16 text-[#FAFAFA]">
      <div className="mx-auto max-w-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300/80">{state.cfg?.environment === "production" ? "Production" : "Sandbox"} · page de test</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Test du paiement Paddle</h1>
        <p className="mt-3 text-sm leading-6 text-white/55">Ouvre la fenêtre de paiement Paddle, puis vérifie que le webhook a bien débloqué l'accès. En sandbox, seules les adresses de test sont débloquées.</p>

        {state.cfg?.warning && <p className="mt-6 rounded-2xl border border-amber-400/25 bg-amber-400/[0.07] p-4 text-sm leading-6 text-amber-300">{state.cfg.warning}</p>}
        {state.phase === "loading" && <p className="mt-8 text-sm text-white/55">Chargement de Paddle…</p>}
        {state.phase === "error" && <p className="mt-8 rounded-2xl border border-red-400/25 bg-red-400/[0.08] p-4 text-sm leading-6 text-red-300">{state.error}</p>}
        {state.phase === "ready" && (
          <div className="mt-8 space-y-3">
            <input value={testEmail} onChange={(e) => setTestEmail(e.target.value)} type="email" placeholder="email de test" className="w-full rounded-2xl border border-white/10 bg-[#121214] px-4 py-3 text-sm text-[#FAFAFA] outline-none focus:border-white/35" />
            <div className="grid gap-3 sm:grid-cols-2">
              <button onClick={() => openCheckout("m1")} className="rounded-2xl bg-[#FAFAFA] px-6 py-4 text-sm font-bold text-[#0A0A0B] transition hover:bg-white">Payer · mensuel</button>
              <button onClick={() => openCheckout("lifetime")} className="rounded-2xl bg-[#FAFAFA] px-6 py-4 text-sm font-bold text-[#0A0A0B] transition hover:bg-white">Payer · à vie</button>
            </div>
            <p className="pt-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/40">Checkout Movento (nouveau design)</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button onClick={() => { add("checkout Movento · mensuel"); setInlinePlan("m1"); }} className="rounded-2xl border border-white/15 px-6 py-4 text-sm font-bold text-[#FAFAFA] transition hover:border-white/35">Checkout Movento · mensuel</button>
              <button onClick={() => { add("checkout Movento · à vie"); setInlinePlan("lifetime"); }} className="rounded-2xl border border-white/15 px-6 py-4 text-sm font-bold text-[#FAFAFA] transition hover:border-white/35">Checkout Movento · à vie</button>
            </div>
            <button onClick={checkAccess} className="w-full rounded-2xl border border-white/15 px-6 py-3 text-sm font-semibold text-white/80 transition hover:border-white/30">Vérifier l'accès de cet email</button>
            {access && <p className="text-sm text-white/70">{access}</p>}
          </div>
        )}

      </div>

      {/* Wider than the page: the summary and the form sit side by side. Keyed
          on the plan so switching plans mounts a fresh checkout. */}
      {inlinePlan && state.cfg && (
        <div className="mx-auto mt-8 max-w-4xl">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">Aperçu du checkout du site</p>
            <button onClick={() => setInlinePlan(null)} className="text-xs text-white/50 underline underline-offset-4 hover:text-white/80">Fermer</button>
          </div>
          <PaddleCheckout
            key={inlinePlan}
            cfg={{ environment: state.cfg.environment, token: state.cfg.token, priceId: state.cfg.prices[inlinePlan] }}
            plan={plans.find((p) => p.id === inlinePlan)}
            prefillEmail={testEmail}
            onPaid={(email) => { add(`paiement terminé${email ? ` pour ${email}` : ""}`); setInlinePlan(null); checkAccess(); }}
          />
        </div>
      )}

      <div className="mx-auto max-w-xl">
        <div className="mt-8 rounded-2xl border border-white/10 bg-[#121214] p-5 text-sm leading-6 text-white/65">
          <p className="font-semibold text-[#FAFAFA]">Carte de test (sandbox uniquement)</p>
          <p className="mt-2 font-mono text-[#FAFAFA]">4242 4242 4242 4242</p>
          <p>Date d'expiration : n'importe quelle date future · CVC : 100 · Nom : n'importe lequel</p>
        </div>

        <div className="mt-6 rounded-2xl border border-white/10 bg-black/40 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/40">Journal</p>
          {log.length === 0 ? <p className="mt-2 text-xs text-white/35">Rien pour l'instant.</p> : (
            <ol className="mt-2 space-y-1 font-mono text-xs text-white/70">{log.map((l, i) => <li key={i}>{l}</li>)}</ol>
          )}
        </div>
      </div>
    </main>
  );
}

function SubscriptionPage() {
  return (
    <AddonPage title={t("My subscription.", "Mon abonnement.")} lede={t("When it renews, and how to stop it.", "Quand il se renouvelle, et comment l'arrêter.")}>
      {(email) => <SubscriptionContent email={email} />}
    </AddonPage>
  );
}

function SubscriptionContent({ email }) {
  const [status, setStatus] = useState({ loading: true, error: "", data: null });
  const [cancel, setCancel] = useState({ confirming: false, loading: false, done: false, error: "", renewalDate: null });
  const [addons, setAddons] = useState([]);
  const post = (path, body) => fetch(`${API_BASE_URL}/api/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  const load = useCallback(async () => {
    setStatus({ loading: true, error: "", data: null });
    try {
      const response = await post("subscription-status", { email });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Error");
      setStatus({ loading: false, error: "", data });
      // The add-ons bought with the access, so their pages stay reachable.
      if (data.found) post("addons", { email, action: "status" }).then((r) => r.json()).then((d) => setAddons(Array.isArray(d.addons) ? d.addons : [])).catch(() => setAddons([]));
    } catch {
      setStatus({ loading: false, error: t("Your subscription could not be loaded.", "Impossible de charger ton abonnement."), data: null });
    }
  }, [email]);
  useEffect(() => { load(); }, [load]);

  async function doCancel() {
    setCancel((c) => ({ ...c, loading: true, error: "" }));
    try {
      const response = await post("cancel-subscription", { email });
      const d = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(apiError(d, t("Cancellation failed. Please retry.", "La résiliation a échoué. Réessaie.")));
      setCancel({ confirming: false, loading: false, done: true, error: "", renewalDate: d.renewalDate || null });
    } catch (error) {
      setCancel((c) => ({ ...c, loading: false, error: error.message }));
    }
  }

  const data = status.data;
  const lifetime = data?.type === "lifetime";
  const ended = cancel.done || data?.cancelAtPeriodEnd || data?.status === "canceling";
  const day = formatDate(cancel.renewalDate || data?.renewalDate);
  const other = <a href="?change=1" className="inline-flex min-h-11 items-center text-[14.5px] text-white/60 underline decoration-white/30 underline-offset-4 transition hover:text-white">{t("Use another email", "Utiliser un autre email")}</a>;
  const solid = "inline-flex h-12 items-center justify-center rounded-[13px] bg-white px-6 text-[15px] font-semibold text-black transition hover:bg-white/90";
  const quiet = "inline-flex h-12 items-center justify-center rounded-[13px] px-5 text-[15px] font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] transition hover:bg-white/[0.07] disabled:opacity-50";

  if (status.loading) return <p role="status" className="mt-10 text-[16px] text-white/60">{t("One moment…", "Un instant…")}</p>;
  if (status.error) return (
    <div role="alert" className="mt-10 max-w-xl border-t border-white/12 pt-6">
      <p className="text-[17px] text-[#FAFAFA]">{status.error}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2"><button type="button" onClick={load} className={solid}>{t("Try again", "Réessayer")}</button>{other}</div>
    </div>
  );
  if (!data?.found) return (
    <div className="mt-10 max-w-xl border-t border-white/12 pt-6">
      <p className="text-[17px] leading-7 text-[#FAFAFA]">{t("There is no subscription on", "Il n'y a pas d'abonnement sur")} <span className="break-all">{email}</span>.</p>
      <p className="mt-1.5 text-[15px] leading-6 text-white/60">{t("If you bought with another email, use that one.", "Si tu as payé avec un autre email, utilise celui-là.")}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2"><a href="/pricing" className={solid}>{SEE_PLANS}</a>{other}</div>
    </div>
  );

  // One line per fact, on hairlines.
  const state = lifetime ? t("Lifetime, nothing to renew", "À vie, rien à renouveler")
    : ended ? t("Cancelled", "Résilié")
    : ({ trialing: t("Free trial", "Essai gratuit"), past_due: t("Payment overdue", "Paiement en retard") })[data.status] || t("Active", "Actif");
  const rows = [
    [t("Plan", "Offre"), lifetime ? t("Lifetime access", "Accès à vie") : { m1: t("Monthly", "Mensuel"), monthly: t("Monthly", "Mensuel"), m3: t("3 months", "3 mois"), m12: t("Yearly", "Annuel"), yearly: t("Yearly", "Annuel") }[data.kind] || data.plan],
    [t("Status", "État"), state],
    ...(!lifetime && day ? [[ended ? t("Access until", "Accès jusqu'au") : data.status === "trialing" ? t("Trial ends on", "Fin de l'essai le") : t("Next renewal", "Prochain renouvellement"), day]] : []),
    ["Email", email],
  ];
  return (
    <>
      <dl className="mt-10 max-w-xl border-t border-white/12">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-6 border-b border-white/12 py-4">
            <dt className="flex-none text-[15px] text-white/60">{label}</dt>
            <dd className={`min-w-0 break-words text-right text-[16px] font-medium tracking-[-0.015em] ${data.status === "past_due" && value === state ? "text-rose-300" : "text-[#FAFAFA]"}`}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 max-w-xl">
        {lifetime ? null : data.provider === "gumroad" ? (
          // Billed by Gumroad: the site cannot cancel it, so the place where it
          // can be done takes the button's place.
          <>
            <a href={data.manageUrl} target="_blank" rel="noopener noreferrer" className={quiet}>{t("Manage on Gumroad", "Gérer sur Gumroad")}</a>
            <p className="mt-3 text-[14px] leading-6 text-white/60">{t("Your subscription is billed by Gumroad: cancel it there, or from the “Manage membership” link in your receipt. You keep access until the end of the period you paid for.", "Ton abonnement est facturé par Gumroad : résilie-le là-bas, ou depuis le lien « Manage membership » de ton reçu. Tu gardes l'accès jusqu'à la fin de la période payée.")}</p>
          </>
        ) : ended ? (
          <p role="status" className="text-[15px] leading-6 text-white/65">{t("Nothing more will be charged. Your access stays open until", "Plus rien ne sera prélevé. Ton accès reste ouvert jusqu'au")} {day}.</p>
        ) : cancel.confirming ? (
          <div>
            <p className="text-[17px] font-medium tracking-[-0.02em]">{t("Cancel your subscription?", "Résilier ton abonnement ?")}</p>
            <p className="mt-1.5 text-[15px] leading-6 text-white/60">{day ? t(`You keep your access until ${day}, and nothing more is charged.`, `Tu gardes ton accès jusqu'au ${day}, et plus rien n'est prélevé.`) : t("You keep your access until the end of the current period.", "Tu gardes ton accès jusqu'à la fin de la période en cours.")}</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={doCancel} disabled={cancel.loading} className={`${solid} disabled:opacity-50`}>{cancel.loading ? t("Cancelling…", "Résiliation…") : t("Yes, cancel", "Oui, résilier")}</button>
              <button type="button" onClick={() => setCancel((c) => ({ ...c, confirming: false, error: "" }))} disabled={cancel.loading} className={quiet}>{t("Keep my subscription", "Garder mon abonnement")}</button>
            </div>
            {cancel.error && <p role="alert" className="mt-3 text-[14.5px] leading-6 text-rose-300">{cancel.error}</p>}
          </div>
        ) : (
          <button type="button" onClick={() => setCancel({ confirming: true, loading: false, done: false, error: "", renewalDate: null })} className={quiet}>{t("Cancel my subscription", "Résilier mon abonnement")}</button>
        )}
        <div className="mt-2">{other}</div>
      </div>

      {/* The ebook, the options and the support link live here too, so they
          survive closing the success page. */}
      <AddonCards addons={addons} email={email} className="mt-10" />
      {earnedSupport(data) && <SupportCard className="mt-4" />}
      {earnedEbook(data) && <EbookCard className="mt-4" />}
    </>
  );
}
