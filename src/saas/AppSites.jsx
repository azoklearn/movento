// /app/sites: every site of the account, with a thumbnail (its template's
// picture; a live one for a site of before the templates), its link and its
// status, plus a quick way to start one without a prospect.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { FREE_LOCKED_MESSAGE, SAAS_TRADES, templateById, tradeLabel } from "../../shared/saas-config.js";
import { renderSite } from "../../shared/templates/index.js";
import { saas } from "./api.js";
import { Button, Card, ErrorNote, Input, Label, PageTitle, Select, Spinner, GRADIENT } from "./ui.jsx";
import { CopyButton, Icon, tradeColor, useApp } from "./AppShell.jsx";
import { Dialog, SiteDelivery, SiteFrame, UpgradeDialog, siteStatus, useInView } from "./SiteEditor.jsx";

const templateName = (id) => templateById(id)?.name || "";

const fmtDay = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(d);
};

// The list only carries summaries: each thumbnail fetches its site once it
// scrolls into view, a few at a time, and keeps the HTML for the session.
const thumbCache = new Map();
const queue = [];
let running = 0;
function fetchSite(id) {
  return new Promise((resolve, reject) => {
    queue.push({ id, resolve, reject });
    pump();
  });
}
function pump() {
  while (running < 3 && queue.length) {
    const job = queue.shift();
    running += 1;
    saas("site-get", { id: job.id })
      .then(job.resolve, job.reject)
      .finally(() => { running -= 1; pump(); });
  }
}

// A template site shows its template's picture: drawing every site live
// would start a dozen pages at once.
function Thumb({ site }) {
  if (site.readOnly && site.promptLocked && site.hasHtml) {
    return <div className="grid aspect-[16/10] w-full place-items-center bg-[radial-gradient(circle_at_50%_35%,rgba(194,91,245,0.22),#0b0b10_68%)] text-center text-[13px] font-semibold text-white/75"><span><Icon name="lock" className="mx-auto mb-2 h-5 w-5" />Site prêt · choisis une formule pour le voir</span></div>;
  }
  if (site.engine === "template" && site.preview) {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-white/[0.04]">
        <img src={site.preview} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      </div>
    );
  }
  return <LiveThumb site={site} />;
}

function LiveThumb({ site }) {
  const ref = useRef(null);
  const seen = useInView(ref, "300px");
  const key = `${site.id}:${site.updatedAt || ""}`;
  const [html, setHtml] = useState(() => thumbCache.get(key) || "");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!seen || html) return undefined;
    let alive = true;
    fetchSite(site.id)
      .then((full) => {
        let out = "";
        try { out = full.site?.engine === "template" ? renderSite(full.site) : full.html || ""; } catch (e) { console.error("Thumbnail failed:", e); }
        if (out) thumbCache.set(key, out);
        if (alive) { setHtml(out); setFailed(!out); }
      })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [seen, html, key, site.id]);
  return (
    <div ref={ref} className="relative">
      {failed ? (
        <div className="grid aspect-[16/10] w-full place-items-center bg-white/[0.03] text-[12px] text-white/40">Aperçu indisponible</div>
      ) : (
        <SiteFrame html={html} vw={1280} vh={800} title={`Aperçu de ${site.name || "ce site"}`} lazy={false} />
      )}
    </div>
  );
}

// A readOnly site (free plan) is seen on its creation screen; editing, the
// assistant and its link open the plans. A site published before going back
// to free keeps its link.
function SiteCard({ site, onDelete }) {
  const { navigate, openPlans } = useApp() || {};
  const readOnly = !!site.readOnly;
  const view = `/app/creation/${encodeURIComponent(site.id)}`;
  const edit = readOnly || site.engine === "legacy" ? view : `/app/sites/${encodeURIComponent(site.id)}`;
  const linked = !readOnly || site.published;
  const unlock = () => openPlans?.(site.promptLocked ? "Choisis une formule pour découvrir le site créé avec ton prompt." : FREE_LOCKED_MESSAGE);
  return (
    <Card className="flex min-w-0 flex-col overflow-hidden">
      <a href={edit} className="group relative block overflow-hidden border-b border-white/[0.06]" aria-label={`${readOnly ? "Voir" : "Modifier"} ${site.name || "ce site"}`}>
        <Thumb site={site} />
        <span className="pointer-events-none absolute inset-0 bg-black/0 transition group-hover:bg-black/20" />
        <span className="absolute left-3 top-3 rounded-full bg-black/85 shadow-[0_4px_16px_rgba(0,0,0,0.35)] backdrop-blur">{siteStatus(site.published, readOnly)}</span>
      </a>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <p className="truncate text-[16px] font-semibold tracking-[-0.02em] text-white" title={site.name}>{site.name || "Sans nom"}</p>
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[12px] text-white/50">
            <span className="h-2 w-2 flex-none rounded-full" style={{ background: tradeColor(site.trade) }} />
            <span className="truncate">{tradeLabel(site.trade)}{templateName(site.template) ? ` · Modèle ${templateName(site.template)}` : ""}{site.updatedAt ? ` · modifié le ${fmtDay(site.updatedAt)}` : ""}</span>
          </p>
        </div>
        {linked ? (
          <div className="flex min-w-0 items-center gap-1 rounded-full bg-black py-0.5 pl-3.5 pr-0.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            <span className="min-w-0 flex-1 truncate text-[12px] text-white/65" title={site.url}>{String(site.url || "").replace(/^https?:\/\//, "")}</span>
            <CopyButton text={site.url} />
          </div>
        ) : (
          <p className="flex min-h-[40px] items-center gap-2 rounded-full bg-white/[0.03] px-3.5 text-[12px] leading-4 text-white/50 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
            <Icon name="lock" className="h-4 w-4 text-white/40" />À voir ici. Modifier, publier et partager : formule payante.
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-2">
          {readOnly ? (
            <>
              <Button size="sm" className="h-10 flex-1" onClick={() => navigate ? navigate(view) : window.location.assign(view)}>Voir le site</Button>
              <Button variant="accent" size="sm" className="h-10" onClick={unlock}><Icon name="lock" className="h-4 w-4" />Débloquer</Button>
            </>
          ) : (
            <>
              <Button size="sm" className="h-10 flex-1" onClick={() => navigate ? navigate(edit) : window.location.assign(edit)}>{site.engine === "legacy" ? "Ouvrir Studio" : "Modifier"}</Button>
              {site.engine === "template" && <a href={view} aria-label={`Ouvrir ${site.name || "ce site"} avec l'assistant`} title="Ouvrir avec l'assistant"
                className="grid h-10 w-10 flex-none place-items-center rounded-full text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] transition hover:text-white hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]">
                <Icon name="spark" className="h-[18px] w-[18px]" />
              </a>}
            </>
          )}
          {linked && (
            <Button as="a" href={site.url} target="_blank" rel="noopener noreferrer" variant="ghost" size="sm" className="h-10">
              <Icon name="external" className="h-4 w-4" />Ouvrir
            </Button>
          )}
          <SiteDelivery site={site} size="sm" />
          <button type="button" onClick={() => onDelete(site)} aria-label={`Supprimer ${site.name || "ce site"}`} title="Supprimer"
            className="grid h-10 w-10 flex-none place-items-center rounded-full text-white/50 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition hover:bg-red-400/10 hover:text-red-300">
            <Icon name="trash" className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </Card>
  );
}

function NewSiteDialog({ open, onClose, onUpgrade }) {
  const { navigate, refreshMe } = useApp() || {};
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [trade, setTrade] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { if (open) setErr(""); }, [open]);

  async function submit(e) {
    e.preventDefault();
    if (!name.trim() || !trade) { setErr("Indique le nom du commerce et son métier."); return; }
    setBusy(true); setErr("");
    try {
      const { site } = await saas("site-create", { lead: { name: name.trim(), city: city.trim(), address: "", phone: "", id: "" }, city: city.trim(), trade });
      refreshMe?.();
      onClose();
      setName(""); setCity(""); setTrade("");
      // Its creation screen writes it into its template and shows it.
      const to = `/app/creation/${encodeURIComponent(site.id)}`;
      if (navigate) navigate(to); else window.location.assign(to);
    } catch (x) {
      if (x.status === 402) { onClose(); onUpgrade(x.message); } else setErr(x.message);
    } finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onClose={onClose} title="Nouveau site." tail="En une minute.">
      <p className="text-[13px] leading-5 text-white/55">Pour un commerce que tu connais déjà. Choisis un prompt, puis Movento Studio crée son site et t'aide à l'ajuster dans le chat.</p>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <label className="block"><Label>Nom du commerce</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Café Martin" autoFocus />
        </label>
        <label className="block"><Label>Ville</Label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} placeholder="Nantes" />
        </label>
        <label className="block"><Label>Métier</Label>
          <Select value={trade} onChange={(e) => setTrade(e.target.value)}>
            <option value="" disabled>Choisis un métier</option>
            {SAAS_TRADES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </Select>
        </label>
        <ErrorNote>{err}</ErrorNote>
        <Button type="submit" variant="accent" size="lg" disabled={busy} className="mt-1 w-full">
          {busy ? <Spinner className="border-white/25 border-t-white" /> : <Icon name="spark" className="h-4 w-4" />}Créer le site
        </Button>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ site, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { setErr(""); }, [site]);
  async function confirm() {
    setBusy(true); setErr("");
    try {
      await saas("site-delete", { id: site.id });
      onDeleted(site);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <Dialog open={!!site} onClose={busy ? () => {} : onClose} title="Supprimer ce site ?" tail="C'est définitif.">
      <p className="text-[14px] leading-6 text-white/60">
        <span className="font-semibold text-white">{site?.name || "Ce site"}</span> sera supprimé et son lien ne fonctionnera plus, y compris pour le commerçant à qui tu l'as envoyé.
      </p>
      {err && <div className="mt-3"><ErrorNote>{err}</ErrorNote></div>}
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose} disabled={busy}>Annuler</Button>
        <Button variant="danger" onClick={confirm} disabled={busy}>{busy ? <Spinner /> : <Icon name="trash" className="h-4 w-4" />}Supprimer</Button>
      </div>
    </Dialog>
  );
}

function Stat({ label, value, limit }) {
  return (
    <div className="min-w-0 rounded-[18px] bg-white/[0.035] px-4 py-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
      <p className="text-[12px] text-white/50">{label}</p>
      <p className="mt-0.5 text-[22px] font-semibold tabular-nums tracking-[-0.03em] text-white">{value}<span className="text-[15px] text-white/40"> / {limit}</span></p>
    </div>
  );
}

function ReceiveSiteDialog({ transfer, onClose, onAccepted }) {
  const { me } = useApp() || {};
  const [id, token] = transfer.split(".");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    saas("site-transfer-info", { id, token }).then(
      (data) => { if (active) setName(data.name); },
      (e) => { if (active) setError(e.message); },
    );
    return () => { active = false; };
  }, [id, token]);

  async function accept() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      await saas("site-transfer-accept", { id, token });
      onAccepted(name);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  return (
    <Dialog open onClose={() => { if (!busy) onClose(); }} title="Recevoir un site">
      <div className="space-y-3">
        {name ? <p className="text-[14px] leading-6 text-white/75"><strong>{name}</strong> sera ajouté à ton espace en brouillon. Une formule payante te permettra de le publier.</p> : !error && <Spinner />}
        <p className="break-all text-[13px] text-white/55">Compte connecté {me?.email}</p>
        <ErrorNote>{error}</ErrorNote>
        {name && <Button variant="accent" disabled={busy} onClick={accept}>{busy && <Spinner />} Accepter le transfert</Button>}
      </div>
    </Dialog>
  );
}

export default function AppSites() {
  const { me, refreshMe } = useApp() || {};
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [upgrade, setUpgrade] = useState(null);
  const [transfer, setTransfer] = useState(() => {
    try { return sessionStorage.getItem("movento.siteTransfer") || ""; } catch { return ""; }
  });
  const [received, setReceived] = useState("");

  function closeTransfer() {
    try { sessionStorage.removeItem("movento.siteTransfer"); } catch { /* storage disabled */ }
    setTransfer("");
  }

  const load = useCallback(async () => {
    try {
      setData(await saas("sites"));
      setError("");
    } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const plan = data?.plan || me?.plan || {};
  const sites = data?.sites || [];
  const hosted = data?.hosted ?? me?.hosted ?? 0;

  // The server decides (the free plan has one site a month): a 402 from
  // site-create opens the plans with its message.
  function newSite() {
    setCreating(true);
  }

  const newButton = (
    <Button variant="accent" onClick={newSite}><Icon name="plus" className="h-4 w-4" />Nouveau site</Button>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Tes sites" tail="en un coup d'œil." lede={plan.id === "free" ? "Avec l'offre gratuite, tu crées 1 site par mois et tu le vois ici. Pour le modifier, l'envoyer au commerçant et le mettre en ligne, passe à une formule payante." : "Chaque site a son lien d'aperçu à envoyer au commerçant. Publie-le quand il a dit oui."} actions={newButton} />
      {received && <p role="status" className="rounded-xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{received} a été ajouté à tes sites.</p>}

      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <Stat label="Sites en ligne" value={hosted} limit={plan.hosted ?? 0} />
        <Stat label="Créés ce mois-ci" value={me?.usage?.sites ?? 0} limit={plan.sites ?? 0} />
      </div>

      {error && (
        <div className="flex flex-col items-start gap-3">
          <ErrorNote>{error}</ErrorNote>
          <Button size="sm" variant="ghost" className="h-10" onClick={() => { setError(""); load(); }}>Réessayer</Button>
        </div>
      )}

      {!data && !error && <div className="grid min-h-[30vh] place-items-center"><Spinner className="h-6 w-6" /></div>}

      {data && sites.length === 0 && (
        <Card className="relative overflow-hidden px-5 py-10 text-center sm:px-10 sm:py-14">
          <div aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-0 h-40 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl ${GRADIENT}`} />
          <p className="relative text-[clamp(1.3rem,2.6vw,1.7rem)] font-semibold leading-tight tracking-[-0.04em] text-white">Pas encore de site. <span className="text-white/40">On commence ?</span></p>
          <p className="relative mx-auto mt-2 max-w-md text-[14px] leading-6 text-white/55">Trouve un commerce sans site dans l'explorateur, garde-le en prospect et génère son site en un clic.</p>
          <div className="relative mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
            <Button as="a" href="/app/explorer" size="lg"><Icon name="search" className="h-4 w-4" />Ouvrir l'explorateur</Button>
            <Button variant="ghost" size="lg" onClick={newSite}>Créer un site à la main</Button>
          </div>
        </Card>
      )}

      {sites.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sites.map((s) => <li key={s.id} className="min-w-0"><SiteCard site={s} onDelete={setToDelete} /></li>)}
        </ul>
      )}

      {transfer && <ReceiveSiteDialog transfer={transfer} onClose={closeTransfer} onAccepted={(name) => {
        closeTransfer(); setReceived(name); load(); refreshMe?.();
      }} />}
      <NewSiteDialog open={creating} onClose={() => setCreating(false)} onUpgrade={(m) => setUpgrade(m || "")} />
      <DeleteDialog site={toDelete} onClose={() => setToDelete(null)}
        onDeleted={(s) => {
          setToDelete(null);
          setData((d) => (d ? { ...d, sites: d.sites.filter((x) => x.id !== s.id), hosted: Math.max(0, (d.hosted || 0) - (s.published ? 1 : 0)) } : d));
          refreshMe?.();
        }} />
      <UpgradeDialog open={upgrade !== null} onClose={() => setUpgrade(null)} message={upgrade} current={me?.plan?.id}
        title="Crée tes sites." tail="Choisis ta formule." />
    </div>
  );
}
