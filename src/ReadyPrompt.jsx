import React from "react";

// A prompt made to order that has just been delivered (api/_custom.js): what it
// looks like, and the way to its payment. Shown by /sur-mesure and by the
// window that opens when its owner comes back (src/Launches.jsx).
const kindOf = (src) => {
  let path = "";
  try { path = new URL(src).pathname.toLowerCase(); } catch { return ""; }
  return /\.(mp4|webm|mov)$/.test(path) ? "film" : /\.(png|jpe?g|webp|gif|avif)$/.test(path) ? "picture" : "page";
};
export const previewIsPage = (src) => kindOf(src) === "page";

/** The film or the picture. A page is opened by its own link, not shown here. */
export function PromptPreview({ src, label, className = "" }) {
  const kind = kindOf(src);
  if (kind === "film") return <video data-preview="film" src={src} aria-label={label} autoPlay muted loop playsInline controls preload="metadata" className={`block bg-[#111113] ${className}`} />;
  if (kind === "picture") return <img data-preview="picture" src={src} alt={label} className={`block bg-[#111113] ${className}`} />;
  return null;
}

/** Opens the payment of a prompt after its preview: its Mollie page. */
export async function unlockUrl({ apiBase, apiError, failed, ...order }) {
  const r = await fetch(`${apiBase}/api/addons`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "custom-unlock", ...order }) }).catch(() => null);
  const d = await r?.json().catch(() => ({}));
  // Paid already, from another tab or another phone: its page has it.
  if (d?.paid) return "/sur-mesure";
  if (!r?.ok || !d?.checkoutUrl) throw new Error(d?.error ? apiError(d, failed) : failed);
  return d.checkoutUrl;
}
