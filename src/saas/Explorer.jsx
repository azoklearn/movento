// /app/explorer: a city + a trade -> the businesses with no website, as a
// list and on a map (OpenStreetMap data).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { SAAS_TRADES, tradeLabel } from "../../shared/saas-config.js";
import { euroRange, saas } from "./api.js";
import { Badge, Button, Card, ErrorNote, Input, Label, PageTitle, Select, Spinner } from "./ui.jsx";
import { Icon, UpgradeCard, tradeColor, useApp } from "./AppShell.jsx";

const STATUS_COLOR = { none: "#FF6A7D", social: "#8E9BFF" };
const FILTERS = [
  { id: "all", label: "Tous" },
  { id: "none", label: "Pas de site" },
  { id: "social", label: "Réseaux sociaux" },
];
const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const parisMonth = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);
const validTrade = (id) => SAAS_TRADES.some((t) => t.id === id);
const hasPoint = (l) => Number.isFinite(l.lat) && Number.isFinite(l.lon);

const MAP_CSS = `
.mv-map{background:#0c0c0e;font-family:inherit}
.mv-map .leaflet-tile-pane{filter:invert(100%) hue-rotate(180deg) brightness(92%) contrast(88%) saturate(55%)}
.mv-map .leaflet-control-attribution{background:rgba(0,0,0,.65);color:rgba(255,255,255,.6);font-size:11px;padding:1px 6px;border-top-left-radius:8px}
.mv-map .leaflet-control-attribution a{color:rgba(255,255,255,.8)}
.mv-map .leaflet-bar{border:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);border-radius:12px;overflow:hidden}
.mv-map .leaflet-bar a{background:#0c0c0e;color:#fff;border-bottom:1px solid rgba(255,255,255,.1);width:36px;height:36px;line-height:36px}
.mv-map .leaflet-bar a:hover{background:#18181b}
.mv-map .leaflet-tooltip{background:#0c0c0e;color:#fff;border:0;border-radius:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);font-size:12px;font-weight:600;padding:4px 9px}
.mv-map .leaflet-tooltip-top:before{border-top-color:#0c0c0e}
@keyframes mv-radar{to{transform:rotate(360deg)}}
@keyframes mv-ping{0%{transform:scale(.6);opacity:.9}100%{transform:scale(2.4);opacity:0}}
`;

function markerStyle(lead, active) {
  return {
    radius: active ? 11 : 7,
    color: active ? "#ffffff" : "#000000",
    weight: active ? 3 : 1.5,
    fillColor: STATUS_COLOR[lead.status] || "#ffffff",
    fillOpacity: active ? 1 : 0.9,
  };
}

function LeadMap({ leads, place, fitKey, selected, onSelect, className = "" }) {
  const box = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const markers = useRef(new Map());
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    const m = L.map(box.current, { zoomControl: true, scrollWheelZoom: true, preferCanvas: false });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 19 }).addTo(m);
    m.attributionControl.setPrefix(false);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    m.setView([46.6, 2.4], 5);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => m.invalidateSize()) : null;
    ro?.observe(box.current);
    return () => { ro?.disconnect(); m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    layer.current.clearLayers();
    markers.current.clear();
    for (const lead of leads) {
      if (!hasPoint(lead)) continue;
      const mk = L.circleMarker([lead.lat, lead.lon], markerStyle(lead, false));
      const tip = document.createElement("span");
      tip.textContent = lead.name;
      mk.bindTooltip(tip, { direction: "top", offset: [0, -8] });
      mk.on("click", () => select.current(lead.id, "map"));
      mk.addTo(layer.current);
      markers.current.set(lead.id, mk);
    }
  }, [leads]);

  useEffect(() => {
    const m = map.current;
    if (!m || !fitKey) return;
    const pts = leads.filter(hasPoint).map((l) => [l.lat, l.lon]);
    if (pts.length > 1) m.fitBounds(pts, { padding: [36, 36], maxZoom: 16 });
    else if (pts.length === 1) m.setView(pts[0], 15);
    else if (Number.isFinite(place?.lat) && Number.isFinite(place?.lon)) m.setView([place.lat, place.lon], 13);
  }, [fitKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    for (const [id, mk] of markers.current) {
      const lead = leads.find((l) => l.id === id);
      if (lead) mk.setStyle(markerStyle(lead, id === selected));
    }
    const mk = selected && markers.current.get(selected);
    if (mk) {
      mk.bringToFront();
      const ll = mk.getLatLng();
      if (!m.getBounds().pad(-0.1).contains(ll)) m.panTo(ll, { animate: true });
    }
  }, [selected, leads]);

  // `relative` of its own: Leaflet only adds it when the box is static at
  // load, and the box is sticky on desktop, static below.
  return <div ref={box} className={`mv-map relative isolate overflow-hidden rounded-[22px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] ${className}`} role="region" aria-label="Carte des commerces" />;
}

function Scanning({ city, trade }) {
  return (
    <Card className="overflow-hidden p-6 sm:p-8">
      <div className="flex flex-col items-center text-center">
        <div className="relative h-28 w-28" aria-hidden="true">
          <span className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]" />
          <span className="absolute inset-5 rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]" />
          <span className="absolute inset-10 rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]" />
          <span className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, transparent 0deg, rgba(194,91,245,0.55) 60deg, transparent 61deg)", animation: "mv-radar 1.6s linear infinite" }} />
          <span className="absolute left-[30%] top-[28%] h-2 w-2 rounded-full bg-[#FF6A7D]" style={{ animation: "mv-ping 1.6s ease-out infinite" }} />
          <span className="absolute left-[62%] top-[58%] h-2 w-2 rounded-full bg-[#8E9BFF]" style={{ animation: "mv-ping 1.6s ease-out .7s infinite" }} />
        </div>
        <p className="mt-6 text-[20px] font-semibold tracking-[-0.03em] text-white" aria-live="polite">On parcourt {city}…</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-[13px] text-white/55">
          <li>On liste les commerces « {tradeLabel(trade).toLowerCase()} » sur OpenStreetMap</li>
          <li>On écarte ceux qui ont déjà un site</li>
          <li className="text-white/40">Ça prend en général quelques secondes.</li>
        </ul>
      </div>
    </Card>
  );
}

function EmptyState() {
  const steps = [
    ["search", "Choisis une ville et un métier", "On cherche tous les commerces de ce métier dans la ville."],
    ["target", "On garde ceux sans site", "Aucun site connu, ou seulement une page sur les réseaux sociaux."],
    ["spark", "Tu crées leur site en un clic", "Un modèle fait pour leur métier, prérempli avec leurs infos."],
  ];
  return (
    <Card className="p-5 sm:p-7">
      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map(([icon, title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-white/[0.07] text-white/80"><Icon name={icon} className="h-5 w-5" /></span>
            <span>
              <span className="block text-[14px] font-semibold text-white"><span className="text-white/35">{i + 1}. </span>{title}</span>
              <span className="mt-0.5 block text-[13px] leading-5 text-white/50">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-5 rounded-2xl bg-white/[0.035] px-4 py-3 text-[12px] leading-5 text-white/50">
        Les données viennent d'OpenStreetMap, la carte libre et collaborative. Elles peuvent être incomplètes ou un peu datées : un commerce peut avoir un site qui n'y est pas encore indiqué. Vérifie rapidement avant de le contacter.
      </p>
    </Card>
  );
}

function LeadCard({ lead, trade, active, busy, onSelect, onSave, onCreate, cardRef }) {
  return (
    <li ref={cardRef}>
      <Card className={`p-4 transition sm:p-5 ${active ? "ring-2 ring-[#C25BF5]/80" : ""}`}>
        <button type="button" onClick={() => onSelect(lead.id, "list")} className="block w-full text-left" aria-pressed={active}>
          <span className="flex items-start gap-2.5">
            <span className="mt-[7px] h-2.5 w-2.5 flex-none rounded-full" style={{ background: tradeColor(trade) }} title={tradeLabel(trade)} />
            <span className="min-w-0 flex-1">
              <span className="block break-words text-[15px] font-semibold leading-snug tracking-[-0.01em] text-white">{lead.name}</span>
              {lead.address && <span className="mt-0.5 block text-[13px] leading-5 text-white/50">{lead.address}</span>}
            </span>
          </span>
        </button>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {lead.status === "social" ? <Badge tone="violet">Seulement réseaux sociaux</Badge> : <Badge tone="red">Pas de site</Badge>}
          {lead.saved && <Badge tone="green"><Icon name="check" className="h-3 w-3" strokeWidth={2.4} />Enregistré</Badge>}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          {lead.phone ? (
            <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-white/80 hover:text-white">
              <Icon name="phone" className="h-4 w-4 text-white/45" />{lead.phone}
            </a>
          ) : <span className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] text-white/35"><Icon name="phone" className="h-4 w-4" />Pas de téléphone connu</span>}
          {lead.social && (
            <a href={lead.social} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-white/60 hover:text-white">
              <Icon name="external" className="h-4 w-4 text-white/40" />Sa page
            </a>
          )}
          {lead.map && (
            <a href={lead.map} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-white/60 hover:text-white">
              <Icon name="pin" className="h-4 w-4 text-white/40" />Fiche OpenStreetMap
            </a>
          )}
        </div>
        <div className="mt-2 flex flex-col gap-3 border-t border-white/[0.06] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] leading-5 text-white/45">Prix de vente estimé <span className="block whitespace-nowrap text-[14px] font-semibold text-white/85 sm:inline sm:pl-1 sm:text-[13px]">{euroRange(lead.price || [0, 0])}</span></p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" className="h-10 flex-1 sm:flex-none" onClick={() => onSave(lead)} disabled={lead.saved || !!busy}>
              {busy === "save" ? <Spinner /> : <Icon name={lead.saved ? "check" : "bookmark"} className="h-4 w-4" />}{lead.saved ? "Enregistré" : "Enregistrer"}
            </Button>
            <Button variant="accent" size="sm" className="h-10 flex-1 sm:flex-none" onClick={() => onCreate(lead)} disabled={!!busy}>
              {busy === "create" ? <Spinner className="border-white/25 border-t-white" /> : <Icon name="spark" className="h-4 w-4" />}Créer son site
            </Button>
          </div>
        </div>
      </Card>
    </li>
  );
}

export default function Explorer() {
  const { me, patchMe, refreshMe, navigate, location, signIn, openPlans } = useApp();
  const initial = useMemo(() => {
    const q = new URLSearchParams(location.search || "");
    const t = q.get("trade") || me.onboarding?.trade || "";
    return { trade: validTrade(t) ? t : SAAS_TRADES[0].id, city: (q.get("city") || me.onboarding?.city || "").slice(0, 80), fromUrl: Boolean(q.get("trade") && q.get("city")) };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [trade, setTrade] = useState(initial.trade);
  const [city, setCity] = useState(initial.city);
  const [loading, setLoading] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [upgrade, setUpgrade] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState({});
  const [history, setHistory] = useState(null);
  const cards = useRef(new Map());
  const upgradeRef = useRef(null);
  const autoRan = useRef(false);

  const plan = me.plan || {};
  const left = Math.max(0, (plan.searches || 0) - (me.usage?.searches || 0));

  const run = useCallback(async (t, c) => {
    const cityName = String(c || "").trim();
    setError(""); setUpgrade("");
    if (!validTrade(t)) return setError("Choisis un métier.");
    if (cityName.length < 2) return setError("Entre le nom d'une ville.");
    setTrade(t); setCity(cityName);
    setLoading({ city: cityName, trade: t });
    setSelected(null); setFilter("all"); setQuery("");
    try {
      const data = await saas("search", { trade: t, city: cityName });
      setResult({ ...data, key: `${data.trade}:${data.city}:${Date.now()}` });
      if (data.usage) patchMe({ usage: data.usage });
      navigate(`/app/explorer?trade=${encodeURIComponent(data.trade)}&city=${encodeURIComponent(data.city)}`, { replace: true, keepScroll: true });
      setHistory((h) => {
        const item = { trade: data.trade, city: data.city, at: new Date().toISOString(), count: data.leads.length };
        return [item, ...(h || []).filter((s) => !(s.trade === item.trade && fold(s.city) === fold(item.city)))].slice(0, 20);
      });
    } catch (e) {
      if (e.status === 401) return signIn();
      if (e.status === 402) setUpgrade(e.message);
      else setError(e.message);
    } finally {
      setLoading(null);
    }
  }, [navigate, patchMe, signIn]);

  useEffect(() => {
    let live = true;
    saas("searches").then((d) => {
      if (!live) return;
      const list = d.searches || [];
      setHistory(list);
      // Re-open a search already made this month (free) when the link names it.
      if (initial.fromUrl && !autoRan.current) {
        const month = parisMonth();
        const hit = list.find((s) => s.trade === initial.trade && fold(s.city) === fold(initial.city) && parisMonth(new Date(s.at)) === month);
        if (hit) { autoRan.current = true; run(hit.trade, hit.city); }
      }
    }).catch(() => { if (live) setHistory([]); });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (upgrade) upgradeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [upgrade]);

  const leads = result?.leads || [];
  const shown = useMemo(() => {
    const q = fold(query);
    return leads.filter((l) => (filter === "all" || l.status === filter) && (!q || fold(l.name).includes(q) || fold(l.address).includes(q)));
  }, [leads, filter, query]);
  const filterCount = { all: leads.length, none: leads.filter((l) => l.status === "none").length, social: leads.filter((l) => l.status === "social").length };

  const onSelect = useCallback((id, from) => {
    setSelected(id);
    if (from === "map") {
      const el = cards.current.get(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, []);

  const markLead = (id, patch) => setResult((r) => (r ? { ...r, leads: r.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)) } : r));
  const setLeadBusy = (id, v) => setBusy((b) => { const n = { ...b }; if (v) n[id] = v; else delete n[id]; return n; });

  async function save(lead) {
    setLeadBusy(lead.id, "save"); setError("");
    try {
      await saas("prospect-save", { lead, trade: result.trade, city: result.city });
      markLead(lead.id, { saved: true });
    } catch (e) {
      if (e.status === 401) return signIn();
      setError(e.message);
    } finally { setLeadBusy(lead.id, null); }
  }

  async function create(lead) {
    setLeadBusy(lead.id, "create"); setError("");
    try {
      const { site } = await saas("site-create", { lead, trade: result.trade, city: result.city });
      refreshMe();
      navigate(`/app/sites/${encodeURIComponent(site.id)}`);
    } catch (e) {
      setLeadBusy(lead.id, null);
      if (e.status === 401) return signIn();
      if (e.status === 402) openPlans(e.message);
      else setError(e.message);
    }
  }

  const month = parisMonth();
  const counts = result?.counts;

  return (
    <div className="flex flex-col gap-5">
      <style>{MAP_CSS}</style>
      <PageTitle title="Explorateur." tail="Les commerces sans site, près de toi." />

      <Card className="p-4 sm:p-5">
        <form onSubmit={(e) => { e.preventDefault(); if (!loading) run(trade, city); }} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <label className="block">
            <Label>Ville</Label>
            <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Lyon, Nantes, Bordeaux…" maxLength={80} autoComplete="address-level2" enterKeyHint="search" className="h-12 text-[16px] sm:text-[14px]" />
          </label>
          <label className="block">
            <Label>Métier</Label>
            <Select value={trade} onChange={(e) => setTrade(e.target.value)} className="h-12 text-[16px] sm:text-[14px]">
              {SAAS_TRADES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </Select>
          </label>
          <Button type="submit" variant="accent" size="lg" disabled={!!loading} className="w-full sm:w-auto">
            {loading ? <Spinner className="border-white/25 border-t-white" /> : <Icon name="search" className="h-[18px] w-[18px]" />}Explorer
          </Button>
        </form>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-white/45">
          <span>{plan.searches ? <>Il te reste <span className="font-semibold text-white/75">{left} recherche{left > 1 ? "s" : ""}</span> ce mois-ci (formule {plan.name}).</> : "Recherche incluse dans les formules payantes."}</span>
          {!!history?.length && <span>Rouvrir une recherche de ce mois ne compte pas.</span>}
        </div>
        {!!history?.length && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {history.slice(0, 12).map((s, i) => {
              const thisMonth = parisMonth(new Date(s.at)) === month;
              return (
                <button key={`${s.trade}-${s.city}-${i}`} type="button" disabled={!!loading} onClick={() => run(s.trade, s.city)}
                  title={thisMonth ? "Déjà faite ce mois-ci : gratuite" : "Faite un mois précédent : compte comme une nouvelle recherche"}
                  className="inline-flex min-h-[40px] flex-none items-center gap-2 rounded-full bg-white/[0.05] px-3.5 text-[13px] font-medium text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] transition hover:bg-white/[0.09] hover:text-white disabled:opacity-50">
                  <span className="h-2 w-2 rounded-full" style={{ background: tradeColor(s.trade) }} />
                  {tradeLabel(s.trade)} · {s.city}
                  {thisMonth && <span className="text-[12px] text-emerald-300/80">gratuit</span>}
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {upgrade && <div ref={upgradeRef}><UpgradeCard message={upgrade} /></div>}
      <ErrorNote>{error}</ErrorNote>

      {loading ? <Scanning city={loading.city} trade={loading.trade} /> : !result ? (!upgrade && <EmptyState />) : (
        <>
          <div className="flex flex-col gap-1">
            <h2 className="text-[clamp(1.25rem,2.6vw,1.6rem)] font-semibold leading-tight tracking-[-0.04em] text-white">
              {leads.length} commerce{leads.length > 1 ? "s" : ""} sans site <span className="text-white/40">· {tradeLabel(result.trade)} à {result.city}</span>
            </h2>
            {counts && (
              <p className="text-[13px] leading-5 text-white/50">
                Sur {counts.total} trouvé{counts.total > 1 ? "s" : ""} sur OpenStreetMap : {counts.none} sans aucun site, {counts.social} avec seulement des réseaux sociaux.
                {leads.length < counts.none + counts.social && ` On t'en montre ${leads.length}.`}
                {result.cached && " Recherche déjà faite ce mois-ci : elle ne compte pas."}
              </p>
            )}
          </div>

          {leads.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-[15px] font-semibold text-white">Aucun commerce sans site ici.</p>
              <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-5 text-white/55">Tous les commerces de ce métier trouvés sur OpenStreetMap ont déjà un site, ou il n'y en a pas encore sur la carte. Essaie une ville voisine ou un autre métier.</p>
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
              <div className="order-2 flex min-w-0 flex-col gap-3 lg:order-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex gap-1 rounded-full bg-white/[0.05] p-1" role="tablist" aria-label="Filtrer">
                    {FILTERS.map((f) => (
                      <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
                        className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-semibold transition sm:flex-none ${filter === f.id ? "bg-white text-black" : "text-white/60 hover:text-white"}`}>
                        {f.label}<span className={filter === f.id ? "text-black/50" : "text-white/35"}>{filterCount[f.id]}</span>
                      </button>
                    ))}
                  </div>
                  <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher un nom…" aria-label="Chercher un commerce par son nom" className="h-10 text-[16px] sm:text-[13px]" />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-white/45">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLOR.none }} />Pas de site</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLOR.social }} />Seulement réseaux sociaux</span>
                </div>
                {shown.length ? (
                  <ul className="flex flex-col gap-3 lg:max-h-[calc(100vh-250px)] lg:overflow-y-auto lg:pr-1 lg:[scrollbar-width:thin]">
                    {shown.map((lead) => (
                      <LeadCard key={lead.id} lead={lead} trade={result.trade} active={selected === lead.id} busy={busy[lead.id]}
                        onSelect={onSelect} onSave={save} onCreate={create}
                        cardRef={(el) => { if (el) cards.current.set(lead.id, el); else cards.current.delete(lead.id); }} />
                    ))}
                  </ul>
                ) : <p className="rounded-2xl bg-white/[0.03] p-4 text-[13px] text-white/50">Aucun commerce ne correspond à ce filtre.</p>}
              </div>
              <div className="order-1 min-w-0 lg:order-2">
                <LeadMap leads={shown} place={result.place} fitKey={result.key} selected={selected} onSelect={onSelect}
                  className="h-[260px] sm:h-[340px] lg:sticky lg:top-8 lg:h-[calc(100vh-210px)]" />
                {leads.some((l) => !hasPoint(l)) && <p className="mt-2 text-[12px] text-white/40">Certains commerces n'ont pas de position précise et n'apparaissent que dans la liste.</p>}
              </div>
            </div>
          )}
        </>
      )}
      {!loading && result && <p className="text-[12px] leading-5 text-white/40">Données © les contributeurs d'OpenStreetMap. Elles peuvent être incomplètes : vérifie qu'un commerce n'a pas déjà de site avant de le contacter.</p>}
    </div>
  );
}
