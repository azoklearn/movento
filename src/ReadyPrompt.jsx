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

/** The result before it is paid for: blurred, a padlock over it, and the way to
 *  open it (`children`). A file named "…-blur" is blurred already, so nothing
 *  sharp reaches the browser; any other one is blurred here. */
export function LockedPreview({ src, label, title, children, className = "" }) {
  const kind = kindOf(src);
  const soft = /-blur\.\w+$/.test(src || "") ? "" : "blur-[16px]";
  const media = `absolute inset-0 h-full w-full scale-110 object-cover ${soft}`;
  return (
    <div data-locked className={`relative isolate overflow-hidden rounded-[18px] bg-[#16161a] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)] ${className}`}>
      {kind === "film" && <video data-preview="film" src={src} aria-label={label} autoPlay muted loop playsInline disablePictureInPicture preload="auto" className={media} />}
      {kind === "picture" && <img data-preview="picture" src={src} alt={label} className={media} />}
      <div className="absolute inset-0 bg-[radial-gradient(closest-side,rgba(0,0,0,0.5),rgba(0,0,0,0.28))]" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-9 items-center gap-1.5 bg-black/45 px-4">{[0, 1, 2].map((i) => <i key={i} className="h-2.5 w-2.5 rounded-full bg-white/35" />)}</div>
      <div className="relative flex min-h-[inherit] flex-col items-center justify-center px-5 pb-7 pt-14 text-center">
        <span className="grid h-[68px] w-[68px] place-items-center rounded-full bg-white text-black"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg></span>
        <p className="mt-5 text-[20px] font-semibold leading-tight tracking-[-0.03em] text-white">{title}</p>
        <div className="mt-5 w-full max-w-[21rem]">{children}</div>
      </div>
    </div>
  );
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
