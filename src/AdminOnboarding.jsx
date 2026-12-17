// /admin: who did the onboarding, how far, and whether the buyers came
// through it (api/admin-journey.js ?onboarding=1, api/_onboarding-track.js).
// Loaded on demand by the admin page only.
import React, { useEffect, useState } from "react";
import { BUSINESSES, HAS_SITE, PAINS, ROLES, labelOf } from "./onboardingProfile.js";

const ICP = { shop: "Commerçant", pro: "Pro du web", prompts: "Prompts", browse: "A vu les sites" };
const STEP_LABELS = {
  account: "Création du compte", icp: "1er écran (choix du profil)", business: "Son commerce", site: "A déjà un site ?", budget: "Budget max", shock: "« Pas besoin de mettre autant »",
  role: "Son métier", pain: "Ce qui lui coûte", income: "Objectif de revenus", why: "Douleur → solution", card: "« Pour toi »",
  paywall: "Arrivé sur l'offre", browse: "« Voir directement les sites »", closed: "A fermé l'onboarding",
};
const FUNNEL = ["icp", "business", "site", "role", "pain", "account", "budget", "shock", "income", "why", "card", "paywall", "browse", "closed"];
const fmt = (n) => new Intl.NumberFormat("fr-FR").format(n);
const when = (t) => (t ? new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(t)) : "—");
const PLAN = { lifetime: "À vie", lifetime_plus: "À vie + options", m1: "Mensuel", m3: "3 mois", m12: "Annuel" };

function answersText(a = {}) {
  const parts = [ICP[a.icp] || ""];
  if (a.icp === "shop") parts.push(labelOf(BUSINESSES, a.business), labelOf(HAS_SITE, a.site), a.budget ? `budget ${fmt(a.budget)} €` : "");
  if (a.icp === "pro") parts.push(labelOf(ROLES, a.role), labelOf(PAINS, a.pain), a.income ? `objectif ${fmt(a.income)} €/mois` : "");
  return parts.filter(Boolean).join(" · ");
}

export default function AdminOnboarding({ token, base = "" }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!token) return;
    fetch(`${base}/api/admin-journey?onboarding=1&limit=300`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json().then((d) => (r.ok ? d : Promise.reject(new Error(d.error || "Erreur")))))
      .then(setData)
      .catch((e) => setError(e.message));
  }, [token, base]);

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-[#121214] p-5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-white/40">Onboarding → achats</p>
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      {!data && !error && <p className="mt-3 text-sm text-white/45">Chargement…</p>}
      {data && (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[
              ["Ont commencé l'onboarding", data.visits],
              ["Ont créé un compte", data.accountsCount],
              ["Sont arrivés à l'offre", data.done],
              ["Acheteurs avec onboarding", data.withOnboarding],
              ["Acheteurs sans onboarding", data.withoutOnboarding],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-white/[0.04] p-3">
                <p className="text-[22px] font-semibold text-white">{fmt(value || 0)}</p>
                <p className="text-[12px] leading-4 text-white/50">{label}</p>
              </div>
            ))}
          </div>
          {data.untracked > 0 && <p className="mt-2 text-[12px] text-white/40">{fmt(data.untracked)} acheteur{data.untracked > 1 ? "s" : ""} sans suivi (achat avant la mise en place, ou navigateur qui bloque le stockage).</p>}

          <details className="mt-4">
            <summary className="cursor-pointer text-[13px] font-semibold text-white/75">Entonnoir, écran par écran</summary>
            <ul className="mt-2 grid gap-1">
              {FUNNEL.map((s) => {
                const n = data.funnel?.[s] || 0;
                const pct = data.visits ? Math.round((n / data.visits) * 100) : 0;
                return (
                  <li key={s} className="flex items-center gap-3 text-[13px]">
                    <span className="w-56 flex-none text-white/60">{STEP_LABELS[s]}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]"><span className="block h-full rounded-full bg-[#C25BF5]" style={{ width: `${pct}%` }} /></span>
                    <span className="w-24 flex-none text-right tabular-nums text-white/80">{fmt(n)} · {pct} %</span>
                  </li>
                );
              })}
            </ul>
          </details>

          {data.discovery && (
            <div className="mt-5">
              <p className="text-[13px] font-semibold text-white/75">Où ils ont découvert Movento (après l'achat)</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[["instagram", "Instagram"], ["tiktok", "TikTok"], ["twitter", "X (Twitter)"], ["linkedin", "LinkedIn"], ["other", "Autre"]].map(([k, label]) => (
                  <div key={k} className="rounded-xl bg-white/[0.04] p-3">
                    <p className="text-[22px] font-semibold text-white">{fmt(data.discovery.counts?.[k] || 0)}</p>
                    <p className="text-[12px] text-white/50">{label}</p>
                  </div>
                ))}
              </div>
              {data.discovery.answers?.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-[12.5px] text-white/60">Réponses une par une ({fmt(data.discovery.answers.length)})</summary>
                  <ul className="mt-2 grid gap-1 text-[12.5px]">
                    {data.discovery.answers.map((d) => <li key={d.email} className="text-white/70">{when(d.at)} · {d.email} · <span className="font-semibold text-white">{d.source === "other" ? `Autre${d.other ? ` : ${d.other}` : ""}` : d.source}</span></li>)}
                  </ul>
                </details>
              )}
            </div>
          )}

          {data.ab && (
            <div className="mt-5">
              <p className="text-[13px] font-semibold text-white/75">Test A/B du pricing {data.ab.active ? `(en cours depuis le ${data.ab.started})` : "(arrêté)"}</p>
              <p className="mt-1 text-[12px] text-white/45">A : à vie + mensuel (prix normaux) · B : mensuel seul à 29,99 €. Visiteurs tirés au hasard, 50/50.</p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-[13px]">
                  <thead className="text-white/45"><tr><th className="py-1.5 pr-3 font-medium">Version</th><th className="pr-3 font-medium">Ont vu les offres</th><th className="pr-3 font-medium">Paiements commencés</th><th className="pr-3 font-medium">Ventes</th><th className="pr-3 font-medium">Conversion</th><th className="pr-3 font-medium">CA</th><th className="font-medium">CA / visiteur</th></tr></thead>
                  <tbody>
                    {["A", "B"].map((v) => {
                      const r = data.ab.variants?.[v] || {};
                      const pct = r.views ? `${(Math.round((r.sales / r.views) * 1000) / 10).toString().replace(".", ",")} %` : "—";
                      const per = r.views ? `${(r.revenue / r.views).toFixed(2).replace(".", ",")} €` : "—";
                      const plans = Object.entries(r.plans || {}).map(([k, n]) => `${n} ${k === "lifetime" ? "à vie" : k === "m1" ? "mensuel" : k}`).join(", ");
                      return (
                        <tr key={v} className="border-t border-white/[0.06] align-top text-white/75">
                          <td className="py-2 pr-3 font-semibold text-white">{v}</td>
                          <td className="pr-3">{fmt(r.views || 0)}</td>
                          <td className="pr-3">{fmt(r.starts || 0)}</td>
                          <td className="pr-3">{fmt(r.sales || 0)}{plans ? <span className="block text-[12px] text-white/45">{plans}</span> : null}</td>
                          <td className="pr-3">{pct}</td>
                          <td className="pr-3">{(r.revenue || 0).toFixed(2).replace(".", ",")} €</td>
                          <td>{per}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="mt-5">
            <p className="text-[13px] font-semibold text-white/75">Liens trackés (movento.dev/?ref=…)</p>
            {!data.refs?.length ? (
              <p className="mt-2 text-[12.5px] text-white/50">Aucune visite pour l'instant. N'importe quel code marche : movento.dev/?ref=nom</p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-[13px]">
                  <thead className="text-white/45"><tr><th className="py-1.5 pr-3 font-medium">Lien</th><th className="pr-3 font-medium" title="Ouvertures dans TikTok/Instagram, avant l'écran « ouvre dans ton navigateur »">Taps dans l'app</th><th className="pr-3 font-medium">Visites</th><th className="pr-3 font-medium">Visiteurs uniques</th><th className="pr-3 font-medium">Ventes</th><th className="pr-3 font-medium">CA</th><th className="font-medium">Conversion</th></tr></thead>
                  <tbody>
                    {data.refs.map((r) => (
                      <tr key={r.ref} className="border-t border-white/[0.06] align-top text-white/75">
                        <td className="py-2 pr-3 font-semibold text-white">{r.ref}{r.list?.length > 0 && (
                          <details className="mt-1 font-normal"><summary className="cursor-pointer text-[12px] text-white/50">Ventes</summary>
                            <ul className="mt-1 grid gap-0.5 text-[12px] text-white/65">{r.list.map((v, i) => <li key={i}>{when(v.at)} · {v.email} · {v.plan} · {fmt(v.amount)} €</li>)}</ul>
                          </details>
                        )}</td>
                        <td className="pr-3">{fmt(r.inapp || 0)}</td>
                        <td className="pr-3">{fmt(r.clicks)}</td>
                        <td className="pr-3">{fmt(r.uniques)}</td>
                        <td className="pr-3">{fmt(r.sales)}</td>
                        <td className="pr-3">{fmt(r.revenue)} €</td>
                        <td>{r.uniques ? `${(Math.round((r.sales / r.uniques) * 1000) / 10).toString().replace(".", ",")} %` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="mt-5 text-[13px] font-semibold text-white/75">Inscrits sur l'onboarding ({fmt(data.accountsCount || 0)})</p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="text-[11px] uppercase tracking-wide text-white/40">
                <tr><th className="py-2 pr-3 font-medium">Inscrit</th><th className="py-2 pr-3 font-medium">Parcours</th><th className="py-2 font-medium">Achat</th></tr>
              </thead>
              <tbody>
                {(data.accounts || []).map((a) => (
                  <tr key={a.email} className="border-t border-white/[0.06] align-top">
                    <td className="py-2 pr-3"><span className="text-white/90">{a.name || "—"}</span><br /><span className="text-white/55">{a.email}</span><br /><span className="text-white/35">{when(a.at)}{a.source ? ` · via ${a.source}` : ""}</span></td>
                    <td className="py-2 pr-3 text-white/60">{a.done ? <span className="font-semibold text-emerald-300">Jusqu'à l'offre</span> : <span className="text-amber-200">Arrêté à : {STEP_LABELS[a.last] || a.last || "—"}</span>}<br />{answersText(a.answers)}</td>
                    <td className="py-2">{a.bought ? <span className="font-semibold text-emerald-300">{PLAN[a.bought.plan] || a.bought.plan}{a.bought.amount ? ` · ${a.bought.amount} €` : ""}</span> : <span className="text-white/40">Pas encore</span>}</td>
                  </tr>
                ))}
                {!(data.accounts || []).length && <tr><td colSpan={3} className="py-3 text-white/45">Personne ne s'est encore inscrit sur l'onboarding.</td></tr>}
              </tbody>
            </table>
          </div>

          <p className="mt-5 text-[13px] font-semibold text-white/75">Acheteurs</p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="text-[11px] uppercase tracking-wide text-white/40">
                <tr><th className="py-2 pr-3 font-medium">Acheteur</th><th className="py-2 pr-3 font-medium">Achat</th><th className="py-2 font-medium">Onboarding</th></tr>
              </thead>
              <tbody>
                {data.list.map((b) => (
                  <tr key={b.email} className="border-t border-white/[0.06] align-top">
                    <td className="py-2 pr-3 text-white/85">{b.email}</td>
                    <td className="py-2 pr-3 text-white/55">{PLAN[b.plan] || b.plan}{b.amount ? ` · ${b.amount} €` : ""}<br />{when(b.paidAt)}</td>
                    <td className="py-2">
                      {b.onboarding
                        ? <><span className="font-semibold text-emerald-300">Oui</span>{b.onboarding.done ? "" : <span className="text-amber-200"> (pas jusqu'au bout, dernier écran : {STEP_LABELS[b.onboarding.last] || b.onboarding.last})</span>}<br /><span className="text-white/60">{answersText(b.onboarding.answers)}</span>{b.onboarding.source && <span className="text-white/40"> · via {b.onboarding.source}</span>}</>
                        : b.tracked ? <span className="font-semibold text-white/60">Non</span> : <span className="text-white/35">Non suivi</span>}
                    </td>
                  </tr>
                ))}
                {!data.list.length && <tr><td colSpan={3} className="py-3 text-white/45">Aucun achat suivi pour l'instant.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
