// /app/prospects: the businesses saved from the explorer, by stage, with
// their notes, their site and the outreach drawer.
import React, { useEffect, useMemo, useState } from "react";
import { PROSPECT_STAGES, siteReadOnly, tradeLabel } from "../../shared/saas-config.js";
import { euroRange, saas } from "./api.js";
import { Button, Card, ErrorNote, Input, PageTitle, Select, Spinner, Textarea } from "./ui.jsx";
import { Icon, UpgradeCard, tradeColor, useApp } from "./AppShell.jsx";
import Outreach from "./Outreach.jsx";

const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const telOf = (phone) => String(phone || "").replace(/[^\d+]/g, "");
const STAGE_DOT = { new: "#8E9BFF", contacted: "#C25BF5", interested: "#FFB347", won: "#5EE0A0", lost: "rgba(255,255,255,0.3)" };

function ProspectCard({ p, busy, onStage, onNote, onMessage, onSite, onRemove }) {
  const [note, setNote] = useState(p.note || "");
  const [noteState, setNoteState] = useState("");
  const [confirming, setConfirming] = useState(false);
  useEffect(() => { setNote(p.note || ""); }, [p.note]);

  async function saveNote() {
    if (note.trim() === (p.note || "").trim()) return;
    setNoteState("saving");
    const ok = await onNote(p, note);
    setNoteState(ok ? "saved" : "");
    if (ok) setTimeout(() => setNoteState((s) => (s === "saved" ? "" : s)), 1800);
  }

  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words text-[15px] font-semibold leading-snug tracking-[-0.01em] text-white">{p.name}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-white/50">
            <span className="h-2 w-2 flex-none rounded-full" style={{ background: tradeColor(p.trade) }} />
            <span className="truncate">{tradeLabel(p.trade)}{p.city ? ` · ${p.city}` : ""}</span>
          </p>
        </div>
        {confirming ? (
          <div className="flex flex-none items-center gap-1">
            <button type="button" onClick={() => onRemove(p)} disabled={busy === "remove"} className="inline-flex min-h-[40px] items-center rounded-full bg-red-400/10 px-3 text-[12px] font-semibold text-red-200 hover:bg-red-400/20">
              {busy === "remove" ? <Spinner /> : "Supprimer"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} aria-label="Annuler" className="grid h-10 w-10 place-items-center rounded-full text-white/50 hover:text-white"><Icon name="close" className="h-4 w-4" /></button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} aria-label={`Supprimer ${p.name}`} title="Supprimer"
            className="grid h-10 w-10 flex-none place-items-center rounded-full text-white/35 transition hover:bg-white/[0.05] hover:text-red-200">
            <Icon name="trash" className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-4">
        {p.phone ? (
          <a href={`tel:${telOf(p.phone)}`} className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-white/80 hover:text-white"><Icon name="phone" className="h-4 w-4 text-white/45" />{p.phone}</a>
        ) : <span className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] text-white/35"><Icon name="phone" className="h-4 w-4" />Pas de téléphone</span>}
        {p.email && <a href={`mailto:${p.email}`} className="inline-flex min-h-[40px] min-w-0 items-center gap-1.5 text-[13px] font-medium text-white/70 hover:text-white"><Icon name="mail" className="h-4 w-4 text-white/45" /><span className="truncate">{p.email}</span></a>}
      </div>

      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <label className="block min-w-0">
          <span className="mb-1.5 block text-[12px] font-medium text-white/45">Étape</span>
          <Select value={p.stage} onChange={(e) => onStage(p, e.target.value)} disabled={busy === "stage"} className="h-10 text-[16px] sm:text-[13px]">
            {PROSPECT_STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </Select>
        </label>
        <p className="pb-2 text-right text-[12px] leading-4 text-white/40">Prix estimé<span className="block text-[13px] font-semibold text-white/80">{euroRange(p.price || [0, 0])}</span></p>
      </div>

      <label className="mt-3 block">
        <span className="mb-1.5 flex items-center justify-between text-[12px] font-medium text-white/45">
          Note
          <span aria-live="polite" className="text-[12px] font-normal">{noteState === "saving" ? "Enregistrement…" : noteState === "saved" ? <span className="text-emerald-300">Enregistrée</span> : ""}</span>
        </span>
        <Textarea rows={2} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} onBlur={saveNote} placeholder="Rappeler mardi, parler au gérant…" className="min-h-[64px] text-[16px] sm:text-[13px]" />
      </label>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="ghost" size="sm" className="h-10" onClick={() => onMessage(p)}><Icon name="chat" className="h-4 w-4" />Message</Button>
        {p.siteId ? (
          <Button size="sm" className="h-10" onClick={() => onSite(p)}><Icon name="layout" className="h-4 w-4" />Voir le site</Button>
        ) : (
          <Button variant="accent" size="sm" className="h-10" onClick={() => onSite(p)} disabled={busy === "create"}>
            {busy === "create" ? <Spinner className="border-white/25 border-t-white" /> : <Icon name="spark" className="h-4 w-4" />}Créer le site
          </Button>
        )}
      </div>
    </Card>
  );
}

export default function Prospects({ openId = null }) {
  const { me, navigate, refreshMe, signIn, openPlans } = useApp();
  const [prospects, setProspects] = useState(null);
  const [error, setError] = useState("");
  const [upgrade, setUpgrade] = useState("");
  const [stage, setStage] = useState("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState({});

  const fail = (e) => {
    if (e.status === 401) return signIn();
    if (e.status === 402) { setUpgrade(e.message); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else setError(e.message);
  };
  const setItemBusy = (id, v) => setBusy((b) => { const n = { ...b }; if (v) n[id] = v; else delete n[id]; return n; });
  const replace = (p) => setProspects((list) => (list || []).map((x) => (x.id === p.id ? p : x)));

  useEffect(() => {
    let live = true;
    saas("prospects").then((d) => { if (live) setProspects(d.prospects || []); }).catch((e) => { if (live) { setProspects([]); fail(e); } });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const counts = useMemo(() => {
    const c = { all: prospects?.length || 0 };
    for (const s of PROSPECT_STAGES) c[s.id] = 0;
    for (const p of prospects || []) if (c[p.stage] !== undefined) c[p.stage] += 1;
    return c;
  }, [prospects]);

  const shown = useMemo(() => {
    const q = fold(query);
    return (prospects || [])
      .filter((p) => (stage === "all" || p.stage === stage) && (!q || fold(p.name).includes(q) || fold(p.city).includes(q)))
      .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  }, [prospects, stage, query]);

  async function changeStage(p, next) {
    const before = p;
    replace({ ...p, stage: next });
    setItemBusy(p.id, "stage"); setError("");
    try {
      const d = await saas("prospect-save", { id: p.id, stage: next });
      replace(d.prospect);
    } catch (e) { replace(before); fail(e); }
    finally { setItemBusy(p.id, null); }
  }

  async function saveNote(p, note) {
    setError("");
    try {
      const d = await saas("prospect-save", { id: p.id, note });
      replace(d.prospect);
      return true;
    } catch (e) { fail(e); return false; }
  }

  async function remove(p) {
    setItemBusy(p.id, "remove"); setError("");
    try {
      await saas("prospect-remove", { id: p.id });
      setProspects((list) => (list || []).filter((x) => x.id !== p.id));
      if (openId === p.id) navigate("/app/prospects", { keepScroll: true });
    } catch (e) { fail(e); }
    finally { setItemBusy(p.id, null); }
  }

  // On the free plan a site is seen, not edited: its creation screen writes
  // it the first time and shows it after.
  async function site(p) {
    if (p.siteId) return navigate(`/app/${siteReadOnly(me?.plan) ? "creation" : "sites"}/${encodeURIComponent(p.siteId)}`);
    setItemBusy(p.id, "create"); setError(""); setUpgrade("");
    try {
      const d = await saas("site-create", { prospectId: p.id, trade: p.trade });
      refreshMe();
      navigate(`/app/${d.site.readOnly ? "creation" : "sites"}/${encodeURIComponent(d.site.id)}`);
    } catch (e) {
      setItemBusy(p.id, null);
      if (e.status === 402) openPlans(e.message);
      else fail(e);
    }
  }

  const open = (p) => navigate(`/app/prospects/${encodeURIComponent(p.id)}`, { keepScroll: true });
  const close = () => navigate("/app/prospects", { keepScroll: true });
  const openProspect = openId && prospects ? prospects.find((p) => p.id === openId) || null : null;

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Prospects." tail="Ton suivi, commerce par commerce."
        actions={<Button as="a" href="/app/explorer" variant="ghost" size="md"><Icon name="plus" className="h-4 w-4" />Trouver des commerces</Button>} />

      {upgrade && <UpgradeCard message={upgrade} />}
      <ErrorNote>{error}</ErrorNote>

      {!prospects ? <div className="grid h-48 place-items-center"><Spinner className="h-6 w-6" /></div> : prospects.length === 0 ? (
        <Card className="p-6 text-center sm:p-10">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.07] text-white/80"><Icon name="users" className="h-6 w-6" /></span>
          <p className="mt-4 text-[18px] font-semibold tracking-[-0.03em] text-white">Pas encore de prospect <span className="text-white/40">dans ta liste.</span></p>
          <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-5 text-white/55">Dans l'explorateur, clique sur « Enregistrer » sur un commerce : il arrive ici, avec son téléphone, ta note et le message prêt à envoyer.</p>
          <Button as="a" href="/app/explorer" variant="accent" size="md" className="mt-5">Ouvrir l'explorateur</Button>
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0" role="tablist" aria-label="Étapes">
              {[{ id: "all", label: "Tous" }, ...PROSPECT_STAGES].map((s) => (
                <button key={s.id} type="button" role="tab" aria-selected={stage === s.id} onClick={() => setStage(s.id)}
                  className={`inline-flex min-h-[40px] flex-none items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition ${stage === s.id ? "bg-white text-black" : "bg-white/[0.05] text-white/65 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:text-white"}`}>
                  {s.id !== "all" && <span className="h-2 w-2 rounded-full" style={{ background: STAGE_DOT[s.id] }} />}
                  {s.label}<span className={stage === s.id ? "text-black/45" : "text-white/35"}>{counts[s.id]}</span>
                </button>
              ))}
            </div>
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher un nom, une ville…" aria-label="Chercher un prospect" className="h-10 text-[16px] sm:text-[13px] lg:w-[260px]" />
          </div>

          {shown.length ? (
            <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {shown.map((p) => (
                <ProspectCard key={p.id} p={p} busy={busy[p.id]} onStage={changeStage} onNote={saveNote} onMessage={open} onSite={site} onRemove={remove} />
              ))}
            </div>
          ) : <p className="rounded-2xl bg-white/[0.03] p-4 text-[13px] text-white/50">Aucun prospect à cette étape.</p>}
        </>
      )}

      {openId && prospects && (
        <Outreach id={openId} prospect={openProspect} onClose={close}
          onCreateSite={openProspect ? () => site(openProspect) : undefined} creating={openProspect ? busy[openProspect.id] === "create" : false} />
      )}
    </div>
  );
}
