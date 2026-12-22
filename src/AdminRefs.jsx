// /admin: the tracked links (movento.dev/?ref=…, api/_refs.js). What each
// brought: clicks, who came, how far they went, the sales, and the commission
// owed. Loaded on demand by the admin page only.
import React, { useEffect, useState } from "react";

const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n || 0);
const eur = (n) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n || 0);
const pct = (a, b) => (b ? `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format((a / b) * 100)} %` : "—");
const when = (t) => (t ? new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(t)) : "—");
const PLAN = { lifetime: "À vie", lifetime_plus: "À vie + options", m1: "Mensuel", m3: "3 mois", m12: "Annuel", custom_order: "Prompt sur mesure", addons: "Options", mcp: "Option MCP" };
const planName = (p) => PLAN[p] || p || "—";
const STEP = { paywall: "bloqué par le paywall", free: "prompt gratuit copié", pricing: "a vu les tarifs", offer: "a choisi une offre", pay: "page de paiement ouverte" };
const names = (type) => { try { return new Intl.DisplayNames(["fr"], { type }); } catch { return null; } };
const regions = names("region");
const languages = names("language");
const named = (list, code) => { try { return list?.of(code) || code; } catch { return code; } };
const flag = (code) => (/^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0))) : "");
const country = (code) => (code ? `${flag(code)} ${named(regions, code)}` : "Pays inconnu");
const place = (v) => (v.city ? `${flag(v.country)} ${v.city.replace(/, [A-Z]{2}$/, "")}` : country(v.country));
const source = (host) => (/^(t\.co|x\.com|twitter\.com|mobile\.twitter\.com)$/.test(host) ? "X (Twitter)" : host);

function Tile({ label, value, note, strong }) {
  return (
    <div className={`min-w-0 rounded-xl p-3 ${strong ? "bg-emerald-400/[0.1]" : "bg-white/[0.04]"}`}>
      <p className={`text-[22px] font-semibold ${strong ? "text-emerald-300" : "text-white"}`}>{value}</p>
      <p className="text-[12px] leading-4 text-white/50">{label}</p>
      {note && <p className="mt-0.5 text-[11px] leading-4 text-white/35">{note}</p>}
    </div>
  );
}

function Bars({ title, rows, total, label = (v) => v }) {
  if (!rows?.length) return null;
  return (
    <div className="min-w-0">
      <p className="text-[12.5px] font-semibold text-white/70">{title}</p>
      <ul className="mt-1.5 grid gap-1.5">
        {rows.slice(0, 10).map(([key, n]) => (
          <li key={key} className="text-[13px]">
            <div className="flex justify-between gap-3"><span className="min-w-0 truncate text-white/75">{label(key)}</span><span className="flex-none tabular-nums text-white/60">{fmt(n)} · {pct(n, total)}</span></div>
            <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-[#C25BF5]" style={{ width: `${total ? Math.min(100, (n / total) * 100) : 0}%` }} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Detail({ d }) {
  const b = d.breakdown;
  const known = b.device.reduce((n, [, c]) => n + c, 0);
  const maxDay = Math.max(1, ...d.days.map(([, n]) => n));
  const funnel = [["Visiteurs uniques", d.uniques], ["Ont vu les tarifs", d.steps.pricing], ["Ont choisi une offre", d.steps.offer], ["Page de paiement ouverte", d.steps.pay], ["Ventes", d.sales]];
  return (
    <div className="mt-4 grid gap-6">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile strong label="Ventes" value={fmt(d.sales)} note={d.uniques ? `${pct(d.sales, d.uniques)} des visiteurs` : ""} />
        <Tile strong label="Chiffre d'affaires" value={eur(d.net)} note={d.refunded ? `${eur(d.refunded)} remboursés déduits` : ""} />
        {d.rate > 0 && <Tile label={`Commission à lui payer (${Math.round(d.rate * 100)} %)`} value={eur(d.commission)} note="remboursements déduits" />}
        {d.rate > 0 && <Tile label="Ce qu'il te reste" value={eur(d.net - d.commission)} note="avant le prix du post et les frais" />}
        <Tile label="Clics sur le lien" value={fmt(d.clicks)} />
        <Tile label="Visiteurs uniques" value={fmt(d.uniques)} note={d.returns ? `${fmt(d.returns)} retour${d.returns > 1 ? "s" : ""} plus tard` : ""} />
        <Tile label="Emails laissés" value={fmt(d.emails)} />
        <Tile label="Revenu par visiteur" value={d.uniques ? eur(Math.round((d.net / d.uniques) * 100) / 100) : "—"} />
        {d.inapp > 0 && <Tile label="Ouvertures dans TikTok / Instagram" value={fmt(d.inapp)} />}
      </div>

      <Bars title="Jusqu'où ils vont" rows={funnel} total={d.uniques} />

      <div>
        <p className="text-[12.5px] font-semibold text-white/70">Ventes ({fmt(d.sales)})</p>
        {!d.list.length && <p className="mt-1 text-[13px] text-white/45">Aucune vente pour l'instant.</p>}
        <ul className="mt-1.5 grid gap-1.5 text-[13px]">
          {d.list.map((s, i) => (
            <li key={s.id || i} className="rounded-xl bg-white/[0.04] px-3 py-2">
              <div className="flex justify-between gap-3"><span className="font-semibold text-white">{planName(s.plan)}</span><span className={s.refunded ? "text-red-300" : "text-emerald-300"}>{eur(s.amount)}{s.refunded ? ` (remboursé ${eur(s.refunded)})` : ""}</span></div>
              <p className="break-words text-white/55">{when(s.at)} · {s.email || "email pas encore donné"}{s.country ? ` · ${place(s)} · ${s.device}` : ""}</p>
            </li>
          ))}
        </ul>
        {d.laterList.length > 0 && (
          <details className="mt-2">
            <summary className="cursor-pointer text-[12.5px] text-white/60">Achats suivants de ses clients : {eur(d.later)} (hors commission)</summary>
            <ul className="mt-1 grid gap-1 text-[12.5px] text-white/60">
              {d.laterList.map((s) => <li key={s.id} className="break-words">{when(s.at)} · {s.email} · {s.kind === "renewal" ? "Renouvellement " : ""}{planName(s.plan)} · {eur(s.amount)}{s.refunded ? ` (remboursé ${eur(s.refunded)})` : ""}</li>)}
            </ul>
          </details>
        )}
      </div>

      {d.days.length > 0 && (
        <div>
          <p className="text-[12.5px] font-semibold text-white/70">Clics par jour</p>
          <div className="mt-2 flex h-20 items-end gap-1">
            {d.days.map(([day, n]) => <div key={day} title={`${day} : ${n}`} className="min-w-0 max-w-10 flex-1 rounded-t bg-emerald-400/70" style={{ height: `${Math.max(5, (n / maxDay) * 100)}%` }} />)}
          </div>
          <p className="mt-1 text-[11px] text-white/40">Du {d.days[0][0].split("-").reverse().join("/")} au {d.days[d.days.length - 1][0].split("-").reverse().join("/")} · maximum {fmt(maxDay)} par jour</p>
        </div>
      )}

      {known > 0 && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Bars title="Pays" rows={b.country} total={known} label={country} />
          <Bars title="Villes (approximatif)" rows={b.city} total={known} />
          <Bars title="Appareil" rows={b.device} total={known} />
          <Bars title="Système" rows={b.os} total={known} />
          <Bars title="Navigateur" rows={b.browser} total={known} />
          <Bars title="Langue" rows={b.lang} total={known} label={(l) => named(languages, l)} />
          <Bars title="Arrivés depuis" rows={b.from} total={known} label={source} />
          <Bars title="Heure d'arrivée (Paris)" rows={[...b.hour].sort((x, y) => y[1] - x[1])} total={known} label={(h) => `${h} h`} />
        </div>
      )}

      {d.visitors.length > 0 && (
        <details>
          <summary className="cursor-pointer text-[13px] font-semibold text-white/75">Visiteurs un par un ({fmt(d.visitors.length)} derniers)</summary>
          <ul className="mt-2 grid gap-1.5 text-[12.5px]">
            {d.visitors.map((v, i) => (
              <li key={i} className="rounded-xl bg-white/[0.04] px-3 py-2">
                <p className="text-white/80">{when(v.at)} · {place(v)}{v.bought && <span className="font-semibold text-emerald-300"> · a acheté</span>}</p>
                <p className="text-white/50">{[v.device, v.os, v.browser, v.lang && named(languages, v.lang), v.visits > 1 && `${v.visits} visites`].filter(Boolean).join(" · ")}</p>
                {v.steps.length > 0 && <p className="text-white/50">{v.steps.map((s) => STEP[s]).join(" → ")}</p>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function LinkCard({ row, open: opened, load }) {
  const [open, setOpen] = useState(opened);
  const [d, setD] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const url = `https://movento.dev/?ref=${row.ref}`;
  useEffect(() => {
    if (!open) return undefined;
    let off = false;
    setError("");
    load({ ref: row.ref }).then((x) => { if (!off) setD(x); }).catch((e) => { if (!off) setError(e.message); });
    return () => { off = true; };
  }, [open, row, load]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { window.prompt("Copie le lien :", url); }
  };
  return (
    <div className="border-t border-white/[0.07] py-4">
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="min-w-0 text-left">
          <span className="break-all text-[15px] font-semibold text-white">{open ? "▾" : "▸"} {row.ref}</span>
          <span className="block text-[13px] text-white/55">{fmt(row.clicks)} clic{row.clicks > 1 ? "s" : ""} · {fmt(row.sales)} vente{row.sales > 1 ? "s" : ""} · {eur(row.net)}</span>
        </button>
        <button type="button" onClick={copy} className="flex-none rounded-full border border-white/10 px-3.5 py-2 text-xs font-semibold text-white/75">{copied ? "Copié" : "Copier le lien"}</button>
      </div>
      {open && error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      {open && !d && !error && <p className="mt-3 text-sm text-white/45">Chargement…</p>}
      {open && d && <Detail d={d} />}
    </div>
  );
}

export default function AdminRefs({ token, base = "" }) {
  const [refs, setRefs] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = React.useCallback(async (query) => {
    const r = await fetch(`${base}/api/admin-journey?${new URLSearchParams(query)}`, { headers: { Authorization: `Bearer ${token}` } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || "Lecture impossible.");
    return d;
  }, [token, base]);
  const refresh = React.useCallback(() => {
    setBusy(true);
    setError("");
    load({ refs: "1" }).then((d) => setRefs(d.refs || [])).catch((e) => setError(e.message)).finally(() => setBusy(false));
  }, [load]);
  useEffect(() => { if (token) refresh(); }, [token, refresh]);
  return (
    <section id="liens" className="mt-6 rounded-2xl border border-white/10 bg-[#121214] p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight text-white">Liens trackés</h2>
        <button type="button" onClick={refresh} disabled={busy} className="rounded-full border border-white/10 px-3.5 py-2 text-xs font-semibold text-white/60 disabled:opacity-50">{busy ? "…" : "Actualiser"}</button>
      </div>
      <p className="mb-4 mt-1 text-[12.5px] leading-5 text-white/45">Nouveau partenaire : donne-lui movento.dev/?ref=collab-sonnom. Le lien marche tout de suite, avec 20 % de commission calculés.</p>
      {error && <p className="mb-3 text-sm text-red-300">{error}</p>}
      {!refs && !error && <p className="text-sm text-white/45">Chargement…</p>}
      {refs?.map((row, i) => <LinkCard key={row.ref} row={row} open={i === 0} load={load} />)}
    </section>
  );
}
