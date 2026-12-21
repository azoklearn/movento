// The X "drops": one free prompt, unlocked at movento.dev/free/<slug> by a
// visitor who pastes a link to one of the account's posts, follows it and
// leaves an email (public/free/index.html, api/drop.js).
//
// The follow is not checked (that would take the paid X API): the page asks
// and opens the follow page, nothing more, and never claims to have checked.
// The post link is checked for its shape only, so it names this account.
export const DROP_HANDLE = "azkcook";

export const DROPS = {
  salterne: {
    file: "Salterne_Filled_Chocolate_Bar_Build.md",
    title: "Salterne — Filled Chocolate Bar Build",
    blurb: "A chocolate brand site where the bar builds itself as you scroll: the lid lifts, caramel pours, hazelnuts drop in, salt is raked, and the bar snaps on a salt slab.",
    preview: "https://movento.dev/prompt-assets/salterne/preview.mp4",
    live: "https://galerie-movento.vercel.app/salterne/",
  },
};

export const dropPostPattern = (handle = DROP_HANDLE) => new RegExp(`^https://(?:www\\.|mobile\\.)?(?:x|twitter)\\.com/${handle}/status/\\d{5,25}(?:[/?#].*)?$`, "i");
