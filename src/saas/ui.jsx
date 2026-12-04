// The studio's building blocks, so every page looks like one product: black
// stage, white type, one gradient (coral → violet → periwinkle), pill buttons.
import React from "react";
import { MoventoLogo } from "../brand.jsx";
import { FOUNDER_BADGE, founderPrice, referencePrice } from "../../shared/saas-config.js";
import { euro } from "./api.js";

export const GRADIENT = "bg-[linear-gradient(120deg,#FF6A7D,#C25BF5_50%,#7C8CFF)]";
export const GRADIENT_TEXT = "bg-[linear-gradient(120deg,#FF8A9A,#C77DFF_50%,#8E9BFF)] bg-clip-text text-transparent";

export function Button({ as = "button", variant = "primary", size = "md", className = "", children, ...rest }) {
  const Tag = as;
  const sizes = { sm: "h-9 px-4 text-[13px]", md: "h-11 px-5 text-[14px]", lg: "h-[52px] px-7 text-[15px]" };
  const variants = {
    primary: "bg-white text-black hover:bg-white/90",
    accent: `${GRADIENT} text-white shadow-[0_18px_50px_-18px_rgba(194,91,245,0.9)] hover:brightness-110`,
    ghost: "text-white/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] hover:text-white hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]",
    danger: "text-red-300 shadow-[inset_0_0_0_1px_rgba(248,113,113,0.35)] hover:bg-red-400/10",
  };
  return (
    <Tag className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-45 ${sizes[size]} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

export const Card = ({ className = "", children, ...rest }) => (
  <div className={`rounded-[22px] bg-[#0c0c0e] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] ${className}`} {...rest}>{children}</div>
);

export const Input = React.forwardRef(function Input({ className = "", ...rest }, ref) {
  return <input ref={ref} className={`h-11 w-full rounded-xl border border-white/10 bg-black px-4 text-[14px] text-white outline-none placeholder:text-white/35 focus:border-white/35 ${className}`} {...rest} />;
});
export const Textarea = React.forwardRef(function Textarea({ className = "", ...rest }, ref) {
  return <textarea ref={ref} className={`w-full resize-y rounded-xl border border-white/10 bg-black px-4 py-3 text-[14px] leading-6 text-white outline-none placeholder:text-white/35 focus:border-white/35 ${className}`} {...rest} />;
});
export const Select = ({ className = "", children, ...rest }) => (
  <select className={`h-11 w-full rounded-xl border border-white/10 bg-black px-3 text-[14px] text-white outline-none focus:border-white/35 ${className}`} {...rest}>{children}</select>
);
export const Label = ({ children, hint, className = "" }) => (
  <span className={`mb-1.5 block text-[12px] font-medium text-white/55 ${className}`}>{children}{hint && <span className="ml-1 text-white/35">{hint}</span>}</span>
);

export const Badge = ({ tone = "neutral", children, className = "" }) => {
  const tones = { neutral: "bg-white/[0.07] text-white/70", green: "bg-emerald-400/10 text-emerald-300", amber: "bg-amber-400/10 text-amber-200", red: "bg-red-400/10 text-red-300", violet: "bg-[#C25BF5]/15 text-[#E2B9FF]" };
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${tones[tone]} ${className}`}>{children}</span>;
};

export const Spinner = ({ className = "" }) => <span className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/15 border-t-white/80 ${className}`} />;

export const ErrorNote = ({ children }) => (children ? <p className="rounded-xl bg-red-400/[0.07] px-4 py-3 text-[13px] leading-5 text-red-200 shadow-[inset_0_0_0_1px_rgba(248,113,113,0.25)]">{children}</p> : null);

// Page title in two tones, the site's signature: "Tes sites" + "en un coup d'œil."
export const PageTitle = ({ title, tail, lede, actions }) => (
  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold leading-[1.05] tracking-[-0.04em] text-white">{title}{tail && <> <span className="text-white/40">{tail}</span></>}</h1>
      {lede && <p className="mt-2 max-w-xl text-[14px] leading-6 text-white/50">{lede}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

// The site's logo mark and wordmark.
export const Logo = ({ className = "" }) => (
  <a href="/" className={`flex items-center text-white ${className}`} aria-label="movento">
    <MoventoLogo className="h-[22px] w-auto" />
  </a>
);

// "−20 % membre fondateur", next to a founding member's price. The struck
// price beside it is the plan's regular price, the one everyone else pays.
const FOUNDER_TAG = {
  dark: "bg-[#C25BF5]/15 text-[#E2B9FF] shadow-[inset_0_0_0_1px_rgba(199,125,255,0.25)]",
  light: "bg-[#B04BF0]/[0.08] text-[#7A2FC0] shadow-[inset_0_0_0_1px_rgba(176,75,240,0.2)]",
};
export const FounderTag = ({ tone = "dark", className = "" }) => (
  <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold leading-none ${FOUNDER_TAG[tone === "light" ? "light" : "dark"]} ${className}`}>{FOUNDER_BADGE}</span>
);
// The reference price struck through (the lowest of the last 30 days), then
// the founder's, inline ("19,99 € 15,99 €"). Screen readers hear "au lieu de".
export const FounderPriceInline = ({ plan, suffix = "", struckClass = "text-white/45", className = "" }) => (
  <span className={`whitespace-nowrap ${className}`}>
    <s className={`font-normal ${struckClass}`}><span className="sr-only">au lieu de </span>{euro(referencePrice(plan))}</s>{" "}
    <span>{euro(founderPrice(plan))}{suffix}</span>
  </span>
);
