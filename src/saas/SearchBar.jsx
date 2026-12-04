// The city + trade bar of the studio: on the home hero, on the explorer's
// starry stage and, read-only, at the start of the search sequence. Kept out
// of Explorer.jsx so the home page does not load the map to show it.
import React from "react";
import { SAAS_TRADES } from "../../shared/saas-config.js";
import { Icon } from "./AppShell.jsx";

export const validTrade = (id) => SAAS_TRADES.some((t) => t.id === id);
export const explorerSearchHref = (trade, city) => `/app/explorer?trade=${encodeURIComponent(trade)}&city=${encodeURIComponent(city)}&go=1`;

const Briefcase = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`flex-none ${className}`}>
    <path d="M4 8h16v11H4zM9 8V5.5h6V8M4 13h16" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function SearchBar({ city, trade, onCity, onTrade, onSubmit, busy = false, readOnly = false, inputRef, autoFocus = false, idPrefix = "sb", className = "" }) {
  const submit = (e) => { e.preventDefault(); if (!busy && !readOnly) onSubmit?.(); };
  return (
    <form onSubmit={submit} role="search" aria-label="Chercher des commerces sans site"
      className={`w-full rounded-[26px] bg-white/[0.07] p-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16),0_30px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl ${className}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 rounded-[20px] bg-white p-1.5 text-[#0B0B10] sm:flex sm:gap-0">
        <label htmlFor={`${idPrefix}-city`} className="col-span-2 flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-[14px] px-3 sm:col-span-1">
          <Icon name="pin" className="h-5 w-5 text-black/40" />
          <span className="sr-only">Ville</span>
          <input id={`${idPrefix}-city`} ref={inputRef} value={city} onChange={(e) => onCity?.(e.target.value)} readOnly={readOnly} tabIndex={readOnly ? -1 : undefined}
            placeholder="Une ville… ex : Lyon" maxLength={80} autoComplete="address-level2" enterKeyHint="search" autoFocus={autoFocus}
            className="h-full w-full min-w-0 bg-transparent text-[16px] font-medium text-[#0B0B10] outline-none placeholder:font-normal placeholder:text-black/40" />
        </label>
        <span aria-hidden="true" className="hidden h-7 w-px flex-none bg-black/10 sm:block" />
        <label htmlFor={`${idPrefix}-trade`} className="relative flex h-12 min-w-0 items-center gap-2.5 rounded-[14px] bg-black/[0.04] px-3 sm:w-[230px] sm:flex-none sm:bg-transparent">
          <Briefcase className="h-5 w-5 text-black/40" />
          <span className="sr-only">Métier</span>
          <select id={`${idPrefix}-trade`} value={trade} onChange={(e) => onTrade?.(e.target.value)} disabled={readOnly} tabIndex={readOnly ? -1 : undefined}
            className="h-full w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent pr-6 text-[16px] font-medium text-[#0B0B10] outline-none disabled:cursor-default disabled:opacity-100 sm:text-[15px]">
            {SAAS_TRADES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute right-3 h-4 w-4 text-black/40"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </label>
        <button type="submit" disabled={busy || readOnly} aria-label="Lancer la recherche" tabIndex={readOnly ? -1 : undefined}
          className="ml-0 grid h-12 w-12 flex-none place-items-center rounded-full bg-[linear-gradient(135deg,#FF6A7D,#C25BF5_52%,#7C8CFF)] text-white shadow-[0_10px_30px_-10px_rgba(194,91,245,0.95)] transition hover:brightness-110 disabled:cursor-default sm:ml-1.5">
          {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Icon name="arrow" className="h-5 w-5 -rotate-90" strokeWidth={2.2} />}
        </button>
      </div>
    </form>
  );
}
