// Helpers every template uses. Everything a user typed goes through esc() or
// safeUrl() before it reaches the HTML: sites are public pages.
export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Only http(s) links, escaped for an attribute. Anything else becomes "".
export const safeUrl = (value) => {
  const s = String(value || "").trim();
  if (!/^https?:\/\//i.test(s)) return "";
  try { return esc(new URL(s).href); } catch { return ""; }
};
export const safeColor = (value, fallback = "#C25BF5") => (/^#[0-9a-f]{6}$/i.test(String(value || "")) ? String(value) : fallback);
export const telHref = (phone) => { const d = String(phone || "").replace(/[^\d+]/g, ""); return d ? `tel:${d}` : ""; };
export const mailHref = (email) => (/^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(String(email || "")) ? `mailto:${esc(email)}` : "");
export const mapsHref = (address, city) => { const q = [address, city].filter(Boolean).join(", "); return q ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(q)}` : ""; };
export const lines = (text) => String(text || "").split(/\n+/).map((l) => l.trim()).filter(Boolean);
export const initials = (name) => String(name || "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
export const photosOf = (data) => (Array.isArray(data?.photos) ? data.photos.map(safeUrl).filter(Boolean) : []);
// A hex colour with alpha, for tints of the accent.
export const alpha = (hex, a) => { const h = safeColor(hex).slice(1); const n = parseInt(h, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
// The <head> every template starts with: title, description, social preview,
// the business as schema.org LocalBusiness for search engines.
export function head({ data, fontsHref = "", extra = "" }) {
  const title = `${data.name || "Site"}${data.city ? ` · ${data.city}` : ""}`;
  const desc = data.tagline || data.about || "";
  const ld = { "@context": "https://schema.org", "@type": "LocalBusiness", name: data.name || "", address: [data.address, data.city].filter(Boolean).join(", ") || undefined, telephone: data.phone || undefined, email: data.email || undefined, openingHours: lines(data.hours).length ? lines(data.hours) : undefined, description: desc || undefined };
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc).slice(0, 300)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc).slice(0, 300)}">${fontsHref ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${esc(fontsHref)}">` : ""}<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>${extra}`;
}
