import React, { useEffect, useState } from "react";
import { STUDIO_SEO } from "../../shared/saas-config.js";
import { euro, saas } from "./api.js";
import { CopyButton } from "./AppShell.jsx";
import { Badge, Button, Card, ErrorNote, Select, Spinner } from "./ui.jsx";

export default function SeoOffer({ receipt, returning, onSkip }) {
  const [purchase, setPurchase] = useState(null);
  const [siteId, setSiteId] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    let active = true;
    let retry;
    async function check(remaining) {
      try {
        const status = await saas("seo-status");
        if (!active) return;
        setPurchase(status);
        setError("");
        if (returning && status.status === "pending" && remaining) retry = setTimeout(() => check(remaining - 1), 2000);
      } catch (e) {
        if (!active) return;
        if (returning && remaining) retry = setTimeout(() => check(remaining - 1), 2000);
        else setError(e.message);
      }
    }
    check(12);
    return () => { active = false; clearTimeout(retry); };
  }, [returning]);

  async function run(action) {
    if (busy) return;
    setBusy(action); setError("");
    try {
      const result = await saas(action, { receipt, id: siteId });
      if (result.checkoutUrl) { window.location.assign(result.checkoutUrl); return; }
      if (action === "seo-apply") setApplied(true);
      else if (result.report) setPurchase({ status: "paid", ...result });
      else if (result.purchased) setPurchase(await saas("seo-status"));
    } catch (e) { setError(e.message); }
    finally { setBusy(""); }
  }

  if (purchase?.status === "paid") {
    const { report, sites = [], ownsSite } = purchase;
    return (
      <Card className="space-y-4 p-5 sm:p-6">
        <Badge tone="green">Option payée</Badge>
        <h2 className="text-[22px] font-semibold tracking-tight text-white">{STUDIO_SEO.name}</h2>
        {report ? <>
          <p className="text-sm text-white/65">Ton plan SEO pour {report.siteName}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <ReportField label="Titre de la page" value={report.title} />
            <ReportField label="Description pour les résultats de recherche" value={report.description} />
          </div>
          {ownsSite && <Button variant="ghost" disabled={!!busy || applied} onClick={() => run("seo-apply")}>
            {busy === "seo-apply" && <Spinner />}{applied ? "Titre et description appliqués" : "Appliquer au site"}
          </Button>}
          <div className="grid gap-4 text-sm leading-6 text-white/70 sm:grid-cols-2">
            <div><h3 className="font-semibold text-white">Requêtes locales à travailler</h3><ul className="mt-1 list-disc pl-5">{report.queries.map((query, i) => <li key={i}>{query}</li>)}</ul></div>
            <div><h3 className="font-semibold text-white">Suivi à proposer chaque mois</h3><ul className="mt-1 list-disc pl-5">{report.monthly.map((task, i) => <li key={i}>{task}</li>)}</ul></div>
          </div>
        </> : sites.length ? (
          <form onSubmit={(e) => { e.preventDefault(); run("seo-report"); }} className="flex max-w-md flex-col items-start gap-3">
            <label htmlFor="seo-site" className="text-sm text-white/70">Choisis le site à optimiser. Le forfait couvre un site.</label>
            <Select id="seo-site" value={siteId} onChange={(e) => setSiteId(e.target.value)} required>
              <option value="">Sélectionner un site</option>
              {sites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
            </Select>
            <Button type="submit" variant="accent" disabled={!siteId || !!busy}>{busy === "seo-report" && <Spinner />} Préparer mon plan SEO</Button>
          </form>
        ) : <p className="text-sm text-white/70">L’option couvre un site. <a href="/app/sites" className="font-medium text-white underline underline-offset-4">Crée d’abord ton site</a>, puis reviens ici pour préparer son plan SEO.</p>}
        <ErrorNote>{error}</ErrorNote>
      </Card>
    );
  }

  if (!receipt && !returning && purchase?.status !== "pending") return null;
  if (!purchase && !error) return returning ? <p role="status" className="text-sm text-white/65">Vérification du paiement SEO…</p> : null;
  if (purchase?.status === "pending" && (returning || !receipt)) {
    return <Card className="space-y-3 p-5"><p role="status" className="text-sm text-white/80">Ton paiement SEO est en attente de confirmation.</p>
      {purchase.checkoutUrl && <Button as="a" href={purchase.checkoutUrl}>Reprendre le paiement</Button>}
      <ErrorNote>{error}</ErrorNote>
    </Card>;
  }
  if (!receipt) return <ErrorNote>{error || "Le paiement SEO n’a pas été confirmé."}</ErrorNote>;

  return (
    <Card className="space-y-4 p-5 ring-1 ring-[#C77DFF]/30 sm:p-6">
      <Badge tone="violet">Option pour un site</Badge>
      <div>
        <h2 className="text-[24px] font-semibold tracking-tight text-white">{STUDIO_SEO.name}</h2>
        <p className="mt-2 max-w-xl text-[14px] leading-6 text-white/70">Aide les moteurs de recherche à mieux comprendre le site avec un titre, une description et des mots-clés adaptés au commerce et à sa ville.</p>
        <p className="mt-2 max-w-xl text-[14px] leading-6 text-white/70">Le plan inclut des actions de suivi que tu peux proposer à ton client et lui facturer chaque mois.</p>
      </div>
      <p className="text-sm font-semibold text-white">{euro(STUDIO_SEO.price)} · paiement unique</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="accent" disabled={!!busy} onClick={() => run("seo-checkout")}>
          {busy === "seo-checkout" && <Spinner />}{purchase?.status === "pending" ? "Reprendre le paiement SEO" : `Ajouter pour ${euro(STUDIO_SEO.price)}`}
        </Button>
        <Button variant="ghost" disabled={!!busy} onClick={onSkip}>Continuer sans l’option</Button>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </Card>
  );
}

function ReportField({ label, value }) {
  return <div className="rounded-xl bg-white/[0.04] p-3">
    <h3 className="text-[13px] font-semibold text-white">{label}</h3>
    <p className="my-2 text-sm text-white/70">{value}</p>
    <CopyButton text={value} />
  </div>;
}
