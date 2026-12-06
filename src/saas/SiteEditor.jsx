// /app/sites/<id>: edit a site with a live preview, autosaved, then publish it.
//
// A site made from one of the studio's templates (site.engine "template") is
// edited by TemplateEditor: the business's facts, then what the template lets
// change (its texts section by section, which sections show, prices, pictures,
// colours), drawn by the server (site-editor, site-preview, site-save in
// api/saas.js). A site of before the templates keeps the former editor
// (LegacyEditor) and its seven layouts, until it is created again from a
// template.
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FREE_LOCKED_MESSAGE, SITE_LIMITS, templateForTrade, tradeLabel } from "../../shared/saas-config.js";
import { hasTemplate, readyTemplate, renderSite } from "../../shared/templates/index.js";
import { saas } from "./api.js";
import { Badge, Button, Card, ErrorNote, Input, Label, Spinner, Textarea, GRADIENT } from "./ui.jsx";
import { CopyButton, Icon, useApp } from "./AppShell.jsx";
import { PricingCards } from "./Pricing.jsx";
import { startCheckout } from "./Billing.jsx";

// ---------------------------------------------------------------- shared bits

export function useInView(ref, rootMargin = "250px") {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return undefined; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); }
    }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen, rootMargin]);
  return seen;
}

function useSize(ref) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    if (typeof ResizeObserver === "undefined") { window.addEventListener("resize", read); return () => window.removeEventListener("resize", read); }
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

function useDebounced(value, ms) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

// A whole page shown small: the iframe is laid out at `vw` px wide and scaled
// down to the box. Sandboxed (no same origin): the HTML holds what users typed.
export function SiteFrame({ html, vw = 1280, vh = 800, title = "Aperçu", lazy = true, className = "" }) {
  const ref = useRef(null);
  const seen = useInView(ref);
  const { w } = useSize(ref);
  const scale = w ? w / vw : 0;
  return (
    <div ref={ref} className={`relative w-full overflow-hidden bg-white/[0.04] ${className}`} style={{ aspectRatio: `${vw} / ${vh}` }}>
      {html && scale > 0 && (seen || !lazy) ? (
        <iframe title={title} sandbox="allow-scripts" srcDoc={html} tabIndex={-1} aria-hidden="true" loading="lazy"
          style={{ width: vw, height: vh, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0, pointerEvents: "none", display: "block", background: "#fff" }} />
      ) : <div className="absolute inset-0 animate-pulse bg-white/[0.03]" />}
    </div>
  );
}

export function Dialog({ open, onClose, title, tail, wide = false, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 font-sans text-white backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className={`max-h-[calc(100dvh-24px)] w-full overflow-y-auto rounded-t-[22px] bg-[#0c0c0e] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_40px_120px_-30px_rgba(0,0,0,0.9)] sm:rounded-[22px] sm:p-6 ${wide ? "sm:max-w-5xl" : "sm:max-w-md"}`}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="pt-1.5 text-[19px] font-semibold leading-tight tracking-[-0.03em] text-white">{title}{tail && <> <span className="text-white/40">{tail}</span></>}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white/[0.06] text-white/70 hover:bg-white/[0.1] hover:text-white">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

// A readOnly site (free plan, see shared/saas-config.js) is only seen in the app.
export const siteStatus = (published, readOnly = false) => (published ? <Badge tone="green">En ligne</Badge> : readOnly ? <Badge tone="violet">Aperçu · offre gratuite</Badge> : <Badge tone="amber">Aperçu</Badge>);

export function SiteDelivery({ site, beforeDelivery, size = "md" }) {
  const { me } = useApp() || {};
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const emailId = useId();
  if (!me?.plan?.siteDelivery) return null;

  async function deliver(action) {
    if (busy) return;
    setBusy(action); setError(""); setNotice("");
    try {
      if (action !== "site-transfer-revoke") await beforeDelivery?.();
      const { html, token } = await saas(action, { id: site.id, email });
      if (action === "site-export") {
        const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
        const download = document.createElement("a");
        download.href = url;
        download.download = "index.html";
        document.body.append(download);
        download.click();
        download.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else if (token) {
        setLink(`${window.location.origin}/app/sites#transfert=${site.id}.${token}`);
      } else {
        setLink("");
        setNotice("Tout lien de transfert en cours pour ce site a été annulé.");
      }
    } catch (e) {
      setError(e.message);
    } finally { setBusy(""); }
  }

  return (
    <>
      <Button variant="ghost" size={size} onClick={() => setOpen(true)}>Livrer le site</Button>
      <Dialog open={open} onClose={() => { if (!busy) setOpen(false); }} title="Livrer le site">
        <div className="space-y-5">
          <div>
            <p className="text-[13px] leading-5 text-white/60">Télécharge le fichier <code>index.html</code> et publie-le chez l’hébergeur de ton choix. Les ressources externes restent chargées depuis leurs adresses d’origine.</p>
            <Button className="mt-3" disabled={!!busy} onClick={() => deliver("site-export")}>
              {busy === "site-export" && <Spinner />} Télécharger le code
            </Button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); deliver("site-transfer-invite"); }} className="flex flex-col gap-2 border-t border-white/10 pt-5">
            <label htmlFor={emailId} className="text-sm font-semibold text-white">Transférer à un client</label>
            <p className="text-[13px] leading-5 text-white/60">Saisis l’email de son compte Movento. Dès qu’il accepte, le site quitte ton espace et arrive en brouillon dans le sien.</p>
            <Input id={emailId} type="email" autoComplete="off" placeholder="client@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <div className="mt-1 flex flex-wrap gap-2">
              <Button type="submit" disabled={!!busy}>{busy === "site-transfer-invite" && <Spinner />} Créer un lien de transfert</Button>
              <Button type="button" variant="ghost" disabled={!!busy} onClick={() => deliver("site-transfer-revoke")}>Annuler le lien en cours</Button>
            </div>
          </form>
          {link && <div className="space-y-2"><p className="text-[13px] text-white/60">Envoie le lien à ton client. Il est valable 7 jours.</p><CopyButton text={link} label="Copier le lien de transfert" /></div>}
          {notice && <p role="status" className="text-[13px] text-white/70">{notice}</p>}
          <ErrorNote>{error}</ErrorNote>
        </div>
      </Dialog>
    </>
  );
}

// ---------------------------------------------------------------- preview

// Keeps the preview's scroll position across re-renders and keeps clicks on
// its links inside the editor.
const previewScript = (y) => `<script>(function(){var y=${Math.max(0, Math.round(y) || 0)};function go(){if(y){try{window.scrollTo({top:y,behavior:"instant"})}catch(e){window.scrollTo(0,y)}}}document.addEventListener("DOMContentLoaded",go);window.addEventListener("load",go);if(y){var n=0;(function again(){if(document.documentElement.scrollHeight-window.innerHeight>=y-4){go();return}if(n++<80)setTimeout(again,50)})()}var t;window.addEventListener("scroll",function(){clearTimeout(t);t=setTimeout(function(){parent.postMessage({mvPreviewScroll:window.scrollY},"*")},80)},{passive:true});document.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest("a[href]");if(a&&a.getAttribute("href").charAt(0)!=="#")e.preventDefault()},true);document.addEventListener("submit",function(e){e.preventDefault()},true)})();</script>`;

function withPreviewScript(html, y) {
  const s = previewScript(y);
  const at = html.toLowerCase().lastIndexOf("</body>");
  return at === -1 ? html + s : html.slice(0, at) + s + html.slice(at);
}

function PreviewViewport({ html, device, resetKey }) {
  const boxRef = useRef(null);
  const frameRef = useRef(null);
  const { w, h } = useSize(boxRef);
  const scrollY = useRef(0);
  const lastKey = useRef(resetKey);

  useEffect(() => {
    const onMessage = (e) => {
      if (frameRef.current && e.source === frameRef.current.contentWindow && typeof e.data?.mvPreviewScroll === "number") scrollY.current = e.data.mvPreviewScroll;
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const srcDoc = useMemo(() => {
    if (lastKey.current !== resetKey) { lastKey.current = resetKey; scrollY.current = 0; }
    return withPreviewScript(html, scrollY.current);
  }, [html, resetKey]);

  const vw = device === "mobile" ? 390 : 1280;
  const scale = w ? Math.min(1, w / vw) : 0;
  return (
    <div ref={boxRef} className="relative h-full w-full overflow-hidden">
      {scale > 0 && h > 0 && (
        <div className={`mx-auto overflow-hidden bg-white ${device === "mobile" ? "rounded-[26px] shadow-[0_0_0_6px_#1a1a1d,0_0_0_7px_rgba(255,255,255,0.12)]" : "rounded-[14px]"}`}
          style={{ width: Math.floor(vw * scale), height: device === "mobile" ? h - 14 : h, marginTop: device === "mobile" ? 7 : 0 }}>
          <iframe ref={frameRef} title="Aperçu du site" sandbox="allow-scripts" srcDoc={srcDoc}
            style={{ width: vw, height: (device === "mobile" ? h - 14 : h) / scale, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0, display: "block", background: "#fff" }} />
        </div>
      )}
    </div>
  );
}

function DeviceToggle({ device, setDevice }) {
  const items = [["desktop", "Ordinateur"], ["mobile", "Mobile"]];
  return (
    <div role="group" aria-label="Taille de l'aperçu" className="inline-flex rounded-full bg-white/[0.05] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">
      {items.map(([id, label]) => (
        <button key={id} type="button" onClick={() => setDevice(id)} aria-pressed={device === id}
          className={`min-h-[36px] rounded-full px-3.5 text-[13px] font-semibold transition ${device === id ? "bg-white text-black" : "text-white/60 hover:text-white"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- form bits

// The layouts of before the templates, for the sites still drawn with them.
const READY_TEMPLATES = [["restaurant", "Braise"], ["cafe", "Mousse"], ["barber", "Lame"], ["beauty", "Nacre"], ["florist", "Pétale"], ["artisan", "Établi"], ["garage", "Piston"]]
  .map(([id, name]) => ({ id, name })).filter((t) => hasTemplate(t.id));
const layoutName = (id) => READY_TEMPLATES.find((t) => t.id === id)?.name || id;

const ACCENTS = ["#C2410C", "#B45309", "#15803D", "#0F766E", "#1D4ED8", "#7C3AED", "#BE185D", "#111827"];
const CTA_IDEAS = ["Réserver", "Appeler", "Prendre rendez-vous", "Demander un devis", "Nous écrire"];

function normalize(d) {
  const s = (v) => (typeof v === "string" ? v : v == null ? "" : String(v));
  const list = (v) => (Array.isArray(v) ? v : []);
  return {
    ...d,
    name: s(d?.name), tagline: s(d?.tagline), about: s(d?.about), city: s(d?.city), address: s(d?.address),
    phone: s(d?.phone), email: s(d?.email), hours: s(d?.hours), cta: s(d?.cta), social: s(d?.social),
    accent: /^#[0-9a-f]{6}$/i.test(s(d?.accent)) ? s(d.accent) : "#C25BF5",
    services: list(d?.services).map((x) => ({ title: s(x?.title), text: s(x?.text), price: s(x?.price) })),
    reviews: list(d?.reviews).map((x) => ({ author: s(x?.author), text: s(x?.text), rating: Math.min(5, Math.max(1, Math.round(Number(x?.rating) || 5))) })),
    photos: list(d?.photos).filter((x) => typeof x === "string"),
  };
}

const Chevron = ({ open }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={`h-5 w-5 flex-none text-white/45 transition-transform ${open ? "rotate-180" : ""}`}>
    <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function Section({ id, title, hint, open, onToggle, children }) {
  return (
    <Card className="overflow-hidden">
      <button type="button" onClick={() => onToggle(id)} aria-expanded={open} aria-controls={`section-${id}`}
        className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left sm:px-5">
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold tracking-[-0.02em] text-white">{title}</span>
          {hint && <span className="mt-0.5 block truncate text-[12px] text-white/45">{hint}</span>}
        </span>
        <Chevron open={open} />
      </button>
      {open && <div id={`section-${id}`} className="flex flex-col gap-4 border-t border-white/[0.06] px-4 pb-5 pt-4 sm:px-5">{children}</div>}
    </Card>
  );
}

const Field = ({ label, hint, children, className = "" }) => (
  <label className={`block min-w-0 ${className}`}><Label hint={hint}>{label}</Label>{children}</label>
);

function Counter({ value, max }) {
  const n = String(value || "").length;
  return <span className={`text-[12px] ${n > max * 0.9 ? "text-amber-200" : "text-white/35"}`}>{n}/{max}</span>;
}

function SmallButton({ label, icon, onClick, disabled, danger = false, children }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={`grid h-10 min-w-[40px] place-items-center rounded-full px-2 text-[12px] font-semibold transition disabled:opacity-30 ${danger ? "bg-red-400/[0.08] text-red-300 hover:bg-red-400/15" : "bg-white/[0.06] text-white/70 hover:bg-white/[0.1] hover:text-white"}`}>
      {icon ? <Arrow dir={icon} /> : children}
    </button>
  );
}

const Arrow = ({ dir }) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
    {dir === "up" && <path d="M10 15V5M5.5 9.5L10 5l4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />}
    {dir === "down" && <path d="M10 5v10M5.5 10.5L10 15l4.5-4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />}
    {dir === "remove" && <path d="M5 6h10M8.5 6V4h3v2M6.5 6l.7 10h5.6l.7-10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />}
  </svg>
);

const move = (list, i, d) => {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = list.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

function TemplatePicker({ site, data, template, onPick }) {
  // Mini previews follow the business's name, colour and first photo, not every keystroke.
  const look = useDebounced(JSON.stringify({ name: data.name, tagline: data.tagline, accent: data.accent, photo: data.photos[0] || "", cta: data.cta }), 900);
  const htmls = useMemo(() => {
    const out = {};
    for (const t of READY_TEMPLATES) {
      try { out[t.id] = renderSite({ ...site, template: t.id, data }); } catch { out[t.id] = ""; }
    }
    return out;
  }, [look]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {READY_TEMPLATES.map((t) => {
        const on = t.id === template;
        return (
          <button key={t.id} type="button" onClick={() => onPick(t.id)} aria-pressed={on}
            className={`group relative rounded-[16px] p-[2px] text-left transition ${on ? GRADIENT : "bg-white/[0.06] hover:bg-white/[0.14]"}`}>
            <span className="block overflow-hidden rounded-[14px] bg-[#0c0c0e]">
              <SiteFrame html={htmls[t.id]} vw={1280} vh={960} title={`Modèle ${t.name}`} />
              <span className="flex min-h-[40px] items-center justify-between gap-2 px-2.5 py-2">
                <span className="truncate text-[13px] font-semibold text-white">{t.name}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function AccentPicker({ value, onChange }) {
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {ACCENTS.map((c) => (
          <button key={c} type="button" onClick={() => onChange(c)} aria-label={`Couleur ${c}`} aria-pressed={value.toLowerCase() === c.toLowerCase()}
            className={`h-10 w-10 rounded-full transition ${value.toLowerCase() === c.toLowerCase() ? "shadow-[0_0_0_2px_#0c0c0e,0_0_0_4px_#fff]" : "shadow-[inset_0_0_0_1px_rgba(255,255,255,0.15)] hover:scale-105"}`}
            style={{ background: c }} />
        ))}
        <label className="relative grid h-10 w-10 cursor-pointer place-items-center overflow-hidden rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)]" title="Couleur personnalisée"
          style={{ background: "conic-gradient(#ff6a7d,#ffb347,#9bd26a,#4fd1c5,#7c8cff,#c25bf5,#ff6a7d)" }}>
          <span className="sr-only">Couleur personnalisée</span>
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="h-10 w-10 flex-none rounded-xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.15)]" style={{ background: value }} />
        <Input aria-label="Code couleur" value={hex} maxLength={7} spellCheck={false} className="max-w-[140px] font-mono uppercase"
          onChange={(e) => {
            let v = e.target.value.trim();
            if (v && !v.startsWith("#")) v = `#${v}`;
            setHex(v);
            if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v);
          }}
          onBlur={() => setHex(value)} />
      </div>
    </div>
  );
}

function PhotoThumb({ url }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [url]);
  return broken
    ? <div className="grid aspect-[4/3] w-full place-items-center bg-white/[0.04] px-2 text-center text-[12px] text-white/45">Image introuvable</div>
    : <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="aspect-[4/3] w-full object-cover" />;
}

function PhotosEditor({ photos, onChange }) {
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const full = photos.length >= SITE_LIMITS.photo;
  function add(e) {
    e.preventDefault();
    const v = url.trim();
    let ok = false;
    try { ok = /^https:\/\/\S+$/i.test(v) && !!new URL(v).hostname; } catch { ok = false; }
    if (!ok) { setErr("Colle un lien d'image qui commence par https://"); return; }
    if (photos.includes(v)) { setErr("Cette photo est déjà dans la liste."); return; }
    onChange([...photos, v]);
    setUrl(""); setErr("");
  }
  return (
    <>
      <p className="text-[13px] leading-5 text-white/55">
        Colle le lien des photos du commerce : clic droit sur une photo de sa page Facebook, Instagram ou Google, puis « Copier l'adresse de l'image ». La première sert de photo principale. Sans photo, le modèle reste complet.
      </p>
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p, i) => (
            <li key={p} className="overflow-hidden rounded-[14px] bg-black shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
              <PhotoThumb url={p} />
              <div className="flex items-center justify-between gap-1 p-1.5">
                {i === 0 ? <span className="px-1.5 text-[12px] font-medium text-white/50">Principale</span>
                  : <SmallButton label="Mettre en premier" onClick={() => onChange([p, ...photos.filter((x) => x !== p)])}><span className="px-1">1re</span></SmallButton>}
                <SmallButton label="Retirer la photo" icon="remove" danger onClick={() => onChange(photos.filter((x) => x !== p))} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
        <Input type="url" inputMode="url" placeholder="https://…/photo.jpg" value={url} disabled={full} onChange={(e) => { setUrl(e.target.value); setErr(""); }} aria-label="Lien de la photo" />
        <Button type="submit" size="md" variant="ghost" disabled={full || !url.trim()} className="flex-none">Ajouter</Button>
      </form>
      {err && <p className="text-[12px] text-red-300">{err}</p>}
      <p className="text-[12px] text-white/40">{photos.length}/{SITE_LIMITS.photo} photos</p>
    </>
  );
}

function Stars({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Note" className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} sur 5`} onClick={() => onChange(n)}
          className={`grid h-10 w-9 place-items-center text-[20px] leading-none transition ${n <= value ? "text-amber-300" : "text-white/20 hover:text-white/40"}`}>★</button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- dialogs

export function UpgradeDialog({ open, onClose, message, current, beforeLeave, title = "Passe à la formule supérieure.", tail = "Ton site t'attend." }) {
  const { me } = useApp() || {};
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState("");
  async function choose(planId, opts) {
    setBusy(planId); setErr("");
    try { await beforeLeave?.(); await startCheckout(planId, opts); } catch (e) { setErr(e.message); setBusy(null); }
  }
  return (
    <Dialog open={open} onClose={onClose} title={title} tail={tail} wide>
      {message && <p className="mb-5 max-w-2xl text-[14px] leading-6 text-white/60">{message}</p>}
      {err && <div className="mb-4"><ErrorNote>{err}</ErrorNote></div>}
      <PricingCards current={current} onChoose={choose} busy={busy} founder={Boolean(me?.founder)} libraryAccess={Boolean(me?.libraryAccess)} />
    </Dialog>
  );
}

function DomainDialog({ open, onClose, site, canUse, current, onDomain, beforeLeave }) {
  const [value, setValue] = useState(site.domain || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState(null);
  const [upgrade, setUpgrade] = useState("");
  useEffect(() => { if (open) { setValue(site.domain || ""); setErr(""); setResult(null); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e, domain = value) {
    e?.preventDefault();
    setBusy(true); setErr("");
    try {
      const r = await saas("site-domain", { id: site.id, domain: domain.trim() });
      setResult(r.domain ? r : null);
      onDomain(r);
      setValue(r.domain);
    } catch (x) {
      if (x.status === 402) setUpgrade(x.message); else setErr(x.message);
    } finally { setBusy(false); }
  }

  if (!canUse || upgrade) {
    return (
      <UpgradeDialog open={open} onClose={() => { setUpgrade(""); onClose(); }} current={current} beforeLeave={beforeLeave}
        message={upgrade || "Relier le site au nom de domaine du commerçant (www.son-commerce.fr) est inclus dans les formules Pro et Agence."} />
    );
  }
  return (
    <Dialog open={open} onClose={onClose} title="Nom de domaine.">
      <p className="text-[13px] leading-5 text-white/55">Saisis le domaine du commerçant, puis ajoute les enregistrements DNS chez son registrar (OVH, Gandi, IONOS…). Vérifie les DNS après les avoir ajoutés.</p>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-2">
        <Field label="Domaine"><Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="www.chez-lucette.fr" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="url" /></Field>
        <Button type="submit" disabled={busy || !value.trim()}>{busy ? <Spinner className="border-black/20 border-t-black/70" /> : null}{value.trim() === site.domain ? "Vérifier les DNS" : "Relier ce domaine"}</Button>
      </form>
      {err && <div className="mt-3"><ErrorNote>{err}</ErrorNote></div>}
      {site.domainStatus === "active" && site.domain && (
        <div className="mt-5 flex items-center justify-between gap-2">
          {site.published ? (
            <a href={`https://${site.domain}/`} target="_blank" rel="noopener noreferrer" className="break-all text-[14px] font-semibold text-white underline underline-offset-4">{site.domain}</a>
          ) : (
            <span className="text-[13px] text-white/55">Publie le site pour l’afficher sur {site.domain}.</span>
          )}
          <Badge tone="green">DNS vérifiés</Badge>
        </div>
      )}
      {result?.status === "pending" && (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14px] font-semibold text-white">{result.domain}</p>
            <Badge tone="amber">En attente des DNS</Badge>
          </div>
          <p className="mt-1.5 text-[13px] leading-5 text-white/55">Si le registrar ajoute déjà ton domaine au nom, saisis uniquement le préfixe, ou @ pour le domaine sans préfixe. La propagation peut prendre jusqu’à 48 h.</p>
          <ul className="mt-3 flex flex-col gap-2">
            {result.dns.map((r, i) => (
              <li key={`${r.type}-${r.name}-${i}`} className="rounded-2xl bg-black p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                <div className="flex items-center gap-2 text-[12px] text-white/50"><span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 font-mono font-semibold text-white/80">{r.type}</span>Nom : <span className="font-mono text-white/80">{r.name}</span></div>
                <div className="mt-2 flex items-center gap-2">
                  <code className="min-w-0 flex-1 break-all font-mono text-[13px] text-white">{r.value}</code>
                  <CopyButton text={r.value} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {site.domain && (
        <button type="button" onClick={() => submit(null, "")} disabled={busy} className="mt-4 min-h-[40px] text-[13px] font-semibold text-red-300/90 hover:text-red-300">
          Retirer le domaine {site.domain}
        </button>
      )}
    </Dialog>
  );
}

// ---------------------------------------------------------------- view-only

// A readOnly site (free plan): the page as it was made, a banner, and the
// plans. Nothing here saves: the server refuses it anyway (402).
function ReadOnlyView({ site, html, device, setDevice, onUnlock }) {
  const name = site.data?.name || "Sans nom";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <a href="/app/sites" className="-ml-2 inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-full px-2 text-[13px] font-semibold text-white/55 hover:text-white">
          <Icon name="arrow" className="h-4 w-4 rotate-180" />Mes sites
        </a>
        <div className="min-w-0">
          <h1 className="truncate text-[clamp(1.5rem,3vw,2.1rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-white">
            {name} <span className="text-white/40">{tradeLabel(site.trade)}{site.data?.city ? `, ${site.data.city}` : ""}</span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">{siteStatus(site.published, true)}</div>
        </div>
      </div>

      <Card className="relative overflow-hidden p-4 sm:p-5">
        <div aria-hidden="true" className={`pointer-events-none absolute -right-14 -top-14 h-32 w-32 rounded-full opacity-25 blur-3xl ${GRADIENT}`} />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white/[0.06] text-white/80"><Icon name="lock" className="h-[18px] w-[18px]" /></span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold tracking-[-0.02em] text-white">Aperçu de l'offre gratuite</p>
              <p className="mt-1 max-w-xl text-[13px] leading-5 text-white/55">{FREE_LOCKED_MESSAGE} Tu pourras aussi le changer avec l'assistant IA et envoyer son lien au commerçant.</p>
            </div>
          </div>
          <Button variant="accent" size="md" className="flex-none" onClick={onUnlock}><Icon name="spark" className="h-4 w-4" />Débloquer avec Starter</Button>
        </div>
      </Card>

      <div className="flex h-[calc(100dvh-300px)] min-h-[440px] flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <DeviceToggle device={device} setDevice={setDevice} />
          <a href={`/app/creation/${encodeURIComponent(site.id)}`} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-white/65 hover:text-white">
            Écran de création<Icon name="arrow" className="h-4 w-4" />
          </a>
        </div>
        <div className="min-h-0 flex-1 rounded-[18px] bg-[#0c0c0e] p-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] sm:p-3">
          {html ? <PreviewViewport html={html} device={device} resetKey={site.id} /> : <div className="grid h-full place-items-center"><Spinner /></div>}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the editor

const SAVE_LABEL = { saved: "Enregistré", dirty: "Modifié", saving: "Enregistrement…", error: "Non enregistré" };

function LegacyEditor({ id }) {
  const { me, refreshMe, navigate, signIn, openPlans } = useApp() || {};
  const [site, setSite] = useState(null);
  const [page, setPage] = useState("");
  const [draft, setDraft] = useState(null);
  const [template, setTemplate] = useState("");
  const [loadError, setLoadError] = useState("");
  const [saveState, setSaveState] = useState("saved");
  const [saveError, setSaveError] = useState("");
  const [open, setOpen] = useState({ identity: true });
  const [tab, setTab] = useState("edit");
  const [device, setDevice] = useState(() => (typeof window !== "undefined" && window.matchMedia?.("(min-width: 1024px)").matches ? "desktop" : "mobile"));
  const [publishing, setPublishing] = useState(false);
  const [actionError, setActionError] = useState("");
  const [upgrade, setUpgrade] = useState(null);
  const [domainOpen, setDomainOpen] = useState(false);

  const draftRef = useRef(null);
  const templateRef = useRef("");
  draftRef.current = draft;
  templateRef.current = template;
  const rev = useRef(0);
  const savedRev = useRef(0);
  const saving = useRef(null);
  const timer = useRef(0);

  const onAuthError = useCallback((e) => { if (e?.status === 401 && signIn) { signIn(); return true; } return false; }, [signIn]);

  useEffect(() => {
    let alive = true;
    saas("site-get", { id })
      .then(({ site: s, url, html: generated }) => {
        if (!alive) return;
        setSite({ ...s, url: s.url || url });
        setPage(typeof generated === "string" ? generated : "");
        setDraft(normalize(s.data));
        setTemplate(readyTemplate(s.template));
      })
      .catch((e) => { if (alive && !onAuthError(e)) setLoadError(e.status === 404 ? "Ce site n'existe plus ou n'est pas à toi." : e.message); });
    return () => { alive = false; };
  }, [id, onAuthError]);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    while (saving.current) await saving.current.catch(() => {});
    if (rev.current === savedRev.current || !draftRef.current) return;
    const at = rev.current;
    setSaveState("saving");
    const p = saas("site-save", { id, data: draftRef.current, template: templateRef.current })
      .then(({ site: s }) => {
        savedRev.current = Math.max(savedRev.current, at);
        setSite((old) => ({ ...old, ...s, url: s.url || old?.url }));
        setSaveError("");
        setSaveState(rev.current === savedRev.current ? "saved" : "dirty");
      })
      .catch((e) => { if (!onAuthError(e)) { setSaveError(e.message); setSaveState("error"); } })
      .finally(() => { saving.current = null; });
    saving.current = p;
    return p;
  }, [id, onAuthError]);

  const flushRef = useRef(flush);
  flushRef.current = flush;

  const touched = useCallback(() => {
    rev.current += 1;
    setSaveState("dirty");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flushRef.current(), 1200);
  }, []);

  useEffect(() => () => { clearTimeout(timer.current); if (rev.current !== savedRev.current) flushRef.current(); }, []);
  useEffect(() => {
    const onLeave = (e) => { if (rev.current !== savedRev.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);

  const set = useCallback((field, value) => { setDraft((d) => ({ ...d, [field]: typeof value === "function" ? value(d[field]) : value })); touched(); }, [touched]);
  const pickTemplate = useCallback((t) => { setTemplate(t); touched(); }, [touched]);
  const toggle = useCallback((k) => setOpen((o) => ({ ...o, [k]: !o[k] })), []);

  const doc = useMemo(() => (draft ? { template, data: draft } : null), [template, draft]);
  const shown = useDebounced(doc, 250);
  const html = useMemo(() => {
    if (!site || !shown) return "";
    try { return renderSite({ ...site, template: shown.template, data: shown.data }); } catch (e) { console.error("Preview failed:", e); return ""; }
  }, [site?.id, site?.slug, site?.trade, shown]); // eslint-disable-line react-hooks/exhaustive-deps

  async function togglePublish() {
    setPublishing(true); setActionError("");
    try {
      await flush();
      const { site: s } = await saas("site-publish", { id, published: !site.published });
      setSite((old) => ({ ...old, ...s, url: s.url || old.url }));
      refreshMe?.();
    } catch (e) {
      if (onAuthError(e)) return;
      if (e.status === 402) setUpgrade({ message: e.message });
      else setActionError(e.message);
    } finally { setPublishing(false); }
  }

  if (loadError) {
    return (
      <Card className="mx-auto mt-6 max-w-md p-6 text-center">
        <p className="text-[17px] font-semibold tracking-[-0.03em] text-white">Impossible d'ouvrir ce site.</p>
        <p className="mt-1.5 text-[13px] leading-5 text-white/55">{loadError}</p>
        <Button as="a" href="/app/sites" size="sm" className="mt-4">Retour à mes sites</Button>
      </Card>
    );
  }
  if (!site || !draft) return <div className="grid min-h-[50vh] place-items-center"><Spinner className="h-6 w-6" /></div>;
  if (site.readOnly) return <ReadOnlyView site={site} html={page || html} device={device} setDevice={setDevice} onUnlock={() => openPlans?.(FREE_LOCKED_MESSAGE)} />;

  const url = site.url || "";
  const plan = me?.plan || {};
  const L = SITE_LIMITS;
  const newTemplate = Number.isFinite(site.generationsLeft) && site.generationsLeft <= 0 ? "" : templateForTrade(site.trade, draft) || "";
  const services = draft.services;
  const reviews = draft.reviews;
  const setItem = (field, i, patch) => set(field, (list) => list.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const saveBadge = (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${saveState === "error" ? "text-red-300" : "text-white/45"}`} aria-live="polite">
      {saveState === "saving" ? <Spinner className="h-3 w-3" /> : <span className={`h-1.5 w-1.5 rounded-full ${saveState === "saved" ? "bg-emerald-400" : saveState === "error" ? "bg-red-400" : "bg-amber-300"}`} />}
      {SAVE_LABEL[saveState]}
    </span>
  );

  const preview = (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <DeviceToggle device={device} setDevice={setDevice} />
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-white/65 hover:text-white">
          <Icon name="external" className="h-4 w-4" />Ouvrir
        </a>
      </div>
      <div className="min-h-0 flex-1 rounded-[18px] bg-[#0c0c0e] p-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] sm:p-3">
        {html ? <PreviewViewport html={html} device={device} resetKey={shown?.template} /> : <div className="grid h-full place-items-center"><Spinner /></div>}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* top bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <a href="/app/sites" className="-ml-2 inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-2 text-[13px] font-semibold text-white/55 hover:text-white">
            <Icon name="arrow" className="h-4 w-4 rotate-180" />Mes sites
          </a>
          {saveBadge}
        </div>
        <div className="flex flex-col gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-[clamp(1.5rem,3vw,2.1rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-white">
              {draft.name || "Sans nom"} <span className="text-white/40">{tradeLabel(site.trade)}{draft.city ? `, ${draft.city}` : ""}</span>
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {siteStatus(site.published)}
              <span className="text-[12px] text-white/45">Ancienne mise en page {layoutName(template)}</span>
              {site.domain && <span className="text-[12px] text-white/45">· {site.domain}</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 max-w-full items-center gap-1 rounded-full bg-white/[0.04] py-0.5 pl-4 pr-0.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
              <a href={url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-[13px] text-white/70 hover:text-white" title="Ouvrir le site">{url.replace(/^https?:\/\//, "")}</a>
              <CopyButton text={url} />
            </div>
            <Button as="a" href={`/app/creation/${encodeURIComponent(id)}`} variant="ghost" size="md"><Icon name="spark" className="h-4 w-4" />Ouvrir avec l'assistant</Button>
            {me?.customDomainsEnabled && <Button variant="ghost" size="md" onClick={() => setDomainOpen(true)}><Icon name="globe" className="h-4 w-4" />Nom de domaine</Button>}
            <SiteDelivery site={site} beforeDelivery={async () => { await flush(); if (rev.current !== savedRev.current) throw new Error("Enregistre tes modifications avant de livrer le site."); }} />
            <Button variant={site.published ? "ghost" : "accent"} size="md" onClick={togglePublish} disabled={publishing}>
              {publishing ? <Spinner /> : null}{site.published ? "Dépublier" : "Publier"}
            </Button>
          </div>
        </div>
        <ErrorNote>{actionError}</ErrorNote>
        {saveState === "error" && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-red-400/[0.07] px-4 py-2 text-[13px] text-red-200 shadow-[inset_0_0_0_1px_rgba(248,113,113,0.25)]">
            <span className="min-w-0 flex-1">{saveError || "Tes dernières modifications ne sont pas enregistrées."}</span>
            <button type="button" onClick={() => { rev.current += 1; flush(); }} className="min-h-[40px] font-semibold text-white">Réessayer</button>
          </div>
        )}
      </div>

      {/* mobile tabs */}
      <div className="sticky top-[61px] z-20 -mx-4 bg-black/90 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden">
        <div role="tablist" aria-label="Éditeur" className="grid grid-cols-2 rounded-full bg-white/[0.05] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">
          {[["edit", "Modifier"], ["preview", "Aperçu"]].map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); window.scrollTo(0, 0); }}
              className={`min-h-[40px] rounded-full text-[14px] font-semibold transition ${tab === k ? "bg-white text-black" : "text-white/60"}`}>{label}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        {/* form */}
        <div className={`flex min-w-0 flex-col gap-3 ${tab === "edit" ? "" : "hidden lg:flex"}`}>
          <Card className="relative overflow-hidden p-4 sm:p-5">
            <div aria-hidden="true" className={`pointer-events-none absolute -right-14 -top-14 h-32 w-32 rounded-full opacity-20 blur-3xl ${GRADIENT}`} />
            <p className="relative text-[15px] font-semibold tracking-[-0.02em] text-white">Envoie cet aperçu au commerçant</p>
            <p className="relative mt-1 text-[13px] leading-5 text-white/55">Il voit son futur site tel quel, même avant la mise en ligne.</p>
            <div className="relative mt-3 flex items-center gap-1 rounded-2xl bg-black py-1 pl-3.5 pr-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
              <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-white/80">{url}</span>
              <CopyButton text={url} />
            </div>
            {site.prospectId && (
              <a href={`/app/prospects/${encodeURIComponent(site.prospectId)}`} className="relative mt-3 inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-semibold text-white/75 hover:text-white">
                <Icon name="mail" className="h-4 w-4" />Préparer l'email et le script d'appel<Icon name="arrow" className="h-4 w-4" />
              </a>
            )}
          </Card>

          {newTemplate && (
            <Card className="p-4 sm:p-5">
              <p className="text-[15px] font-semibold tracking-[-0.02em] text-white">Passe ce site sur un nouveau modèle</p>
              <p className="mt-1 text-[13px] leading-5 text-white/55">Ce site date d'avant les nouveaux modèles Movento. Recrée-le en un clic : l'IA réécrit ses textes dans le modèle choisi pour son métier, et tu pourras en changer ensuite.</p>
              <Button as="a" href={`/app/creation/${encodeURIComponent(id)}?modele=${encodeURIComponent(newTemplate)}`} variant="accent" size="md" className="mt-3" onClick={() => { flush(); }}>
                <Icon name="spark" className="h-4 w-4" />Recréer avec un nouveau modèle
              </Button>
            </Card>
          )}

          <Section id="template" title="Mise en page" hint={`${layoutName(template)} · ${READY_TEMPLATES.length} anciennes mises en page`} open={!!open.template} onToggle={toggle}>
            <TemplatePicker site={site} data={draft} template={template} onPick={pickTemplate} />
          </Section>

          <Section id="identity" title="Identité" hint="Nom, accroche, couleur, bouton" open={!!open.identity} onToggle={toggle}>
            <Field label="Nom du commerce"><Input value={draft.name} maxLength={L.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Accroche" hint={<Counter value={draft.tagline} max={L.tagline} />}>
              <Input value={draft.tagline} maxLength={L.tagline} placeholder="Ce qui le rend unique, en une phrase" onChange={(e) => set("tagline", e.target.value)} />
            </Field>
            <div><Label>Couleur principale</Label><AccentPicker value={draft.accent} onChange={(v) => set("accent", v)} /></div>
            <Field label="Texte du bouton principal">
              <Input value={draft.cta} maxLength={40} onChange={(e) => set("cta", e.target.value)} />
            </Field>
            <div className="-mt-2 flex flex-wrap gap-1.5">
              {CTA_IDEAS.filter((c) => c !== draft.cta).map((c) => (
                <button key={c} type="button" onClick={() => set("cta", c)} className="min-h-[36px] rounded-full bg-white/[0.05] px-3 text-[12px] font-medium text-white/65 hover:bg-white/[0.1] hover:text-white">{c}</button>
              ))}
            </div>
          </Section>

          <Section id="about" title="À propos" hint="L'histoire et le savoir-faire" open={!!open.about} onToggle={toggle}>
            <Field label="Présentation" hint={<Counter value={draft.about} max={L.about} />}>
              <Textarea rows={7} value={draft.about} maxLength={L.about} onChange={(e) => set("about", e.target.value)} placeholder="Depuis quand, qui est derrière, ce qui fait la différence." />
            </Field>
          </Section>

          <Section id="services" title="Services" hint={`${services.length} sur ${L.service} max.`} open={!!open.services} onToggle={toggle}>
            {services.length === 0 && <p className="text-[13px] text-white/50">Aucun service pour l'instant.</p>}
            <ol className="flex flex-col gap-3">
              {services.map((s, i) => (
                <li key={i} className="rounded-2xl bg-black p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-white/45">Service {i + 1}</span>
                    <div className="flex gap-1.5">
                      <SmallButton label="Monter" icon="up" disabled={i === 0} onClick={() => set("services", (l) => move(l, i, -1))} />
                      <SmallButton label="Descendre" icon="down" disabled={i === services.length - 1} onClick={() => set("services", (l) => move(l, i, 1))} />
                      <SmallButton label="Supprimer ce service" icon="remove" danger onClick={() => set("services", (l) => l.filter((_, j) => j !== i))} />
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px]">
                    <Input aria-label="Titre" placeholder="Titre" value={s.title} maxLength={80} onChange={(e) => setItem("services", i, { title: e.target.value })} />
                    <Input aria-label="Prix" placeholder="Prix (facultatif)" value={s.price} maxLength={40} onChange={(e) => setItem("services", i, { price: e.target.value })} />
                  </div>
                  <Textarea aria-label="Description" rows={2} className="mt-2" placeholder="En une ou deux phrases" value={s.text} maxLength={L.text} onChange={(e) => setItem("services", i, { text: e.target.value })} />
                </li>
              ))}
            </ol>
            <Button variant="ghost" size="md" disabled={services.length >= L.service} onClick={() => set("services", (l) => [...l, { title: "", text: "", price: "" }])}>
              <Icon name="plus" className="h-4 w-4" />Ajouter un service
            </Button>
          </Section>

          <Section id="infos" title="Infos pratiques" hint="Adresse, contact, horaires" open={!!open.infos} onToggle={toggle}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Adresse" className="sm:col-span-2"><Input value={draft.address} maxLength={200} autoComplete="off" onChange={(e) => set("address", e.target.value)} /></Field>
              <Field label="Ville"><Input value={draft.city} maxLength={80} onChange={(e) => set("city", e.target.value)} /></Field>
              <Field label="Téléphone"><Input type="tel" inputMode="tel" value={draft.phone} maxLength={40} onChange={(e) => set("phone", e.target.value)} /></Field>
              <Field label="Email" className="sm:col-span-2"><Input type="email" inputMode="email" autoCapitalize="none" value={draft.email} maxLength={120} onChange={(e) => set("email", e.target.value)} /></Field>
            </div>
            <Field label="Horaires" hint="une ligne par jour ou groupe de jours">
              <Textarea rows={4} value={draft.hours} maxLength={L.text} placeholder={"Mardi – Samedi : 9h–19h\nDimanche et lundi : fermé"} onChange={(e) => set("hours", e.target.value)} />
            </Field>
            <Field label="Réseau social" hint="Instagram, Facebook…">
              <Input type="url" inputMode="url" autoCapitalize="none" placeholder="https://instagram.com/…" value={draft.social} maxLength={300} onChange={(e) => set("social", e.target.value)} />
            </Field>
          </Section>

          <Section id="photos" title="Photos" hint={`${draft.photos.length} sur ${L.photo}`} open={!!open.photos} onToggle={toggle}>
            <PhotosEditor photos={draft.photos} onChange={(p) => set("photos", p)} />
          </Section>

          <Section id="reviews" title="Avis" hint={`${reviews.length} sur ${L.review}`} open={!!open.reviews} onToggle={toggle}>
            <p className="rounded-xl bg-amber-400/[0.06] px-3.5 py-2.5 text-[13px] leading-5 text-amber-100/85 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.18)]">
              Uniquement de vrais avis de clients, que le commerçant t'autorise à reprendre. Jamais d'avis inventés.
            </p>
            <ol className="flex flex-col gap-3">
              {reviews.map((r, i) => (
                <li key={i} className="rounded-2xl bg-black p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Stars value={r.rating} onChange={(n) => setItem("reviews", i, { rating: n })} />
                    <div className="flex gap-1.5">
                      <SmallButton label="Monter" icon="up" disabled={i === 0} onClick={() => set("reviews", (l) => move(l, i, -1))} />
                      <SmallButton label="Descendre" icon="down" disabled={i === reviews.length - 1} onClick={() => set("reviews", (l) => move(l, i, 1))} />
                      <SmallButton label="Supprimer cet avis" icon="remove" danger onClick={() => set("reviews", (l) => l.filter((_, j) => j !== i))} />
                    </div>
                  </div>
                  <Input aria-label="Auteur" className="mt-2" placeholder="Prénom du client" value={r.author} maxLength={80} onChange={(e) => setItem("reviews", i, { author: e.target.value })} />
                  <Textarea aria-label="Avis" rows={3} className="mt-2" placeholder="Le texte de l'avis, tel quel" value={r.text} maxLength={L.text} onChange={(e) => setItem("reviews", i, { text: e.target.value })} />
                </li>
              ))}
            </ol>
            <Button variant="ghost" size="md" disabled={reviews.length >= L.review} onClick={() => set("reviews", (l) => [...l, { author: "", text: "", rating: 5 }])}>
              <Icon name="plus" className="h-4 w-4" />Ajouter un avis
            </Button>
          </Section>
        </div>

        {/* preview */}
        <div className={`min-w-0 ${tab === "preview" ? "" : "hidden lg:block"}`}>
          <div className="h-[calc(100dvh-250px)] min-h-[440px] lg:sticky lg:top-8 lg:h-[calc(100dvh-64px)]">{preview}</div>
        </div>
      </div>

      <UpgradeDialog open={!!upgrade} onClose={() => setUpgrade(null)} message={upgrade?.message} current={plan.id} beforeLeave={flush} />
      <DomainDialog open={domainOpen} onClose={() => setDomainOpen(false)} site={site} canUse={!!plan.domains} current={plan.id} beforeLeave={flush}
        onDomain={({ domain, status }) => setSite((s) => ({ ...s, domain, domainStatus: status }))} />
    </div>
  );
}

// ---------------------------------------------------------------- template sites

const COLOR_LABEL = {
  "--c-primary": "Couleur principale", "--c-on-primary": "Texte sur la principale", "--c-secondary": "Couleur secondaire", "--c-on-secondary": "Texte sur la secondaire",
  "--c-accent": "Accent", "--c-bg": "Fond de page", "--c-surface": "Fond des blocs", "--c-text": "Texte",
};
const FACTS = ["name", "city", "address", "phone", "email", "hours", "social"];
const factsOf = (d) => Object.fromEntries(FACTS.map((k) => [k, typeof d?.[k] === "string" ? d[k] : ""]));
const emptyDelta = () => ({ values: {}, numbers: {}, media: {}, colors: {} });
const mergeDelta = (a, b) => ({
  values: { ...a.values, ...b.values }, numbers: { ...a.numbers, ...b.numbers }, media: { ...a.media, ...b.media }, colors: { ...a.colors, ...b.colors },
  ...(b.hidden || a.hidden ? { hidden: b.hidden || a.hidden, shown: b.shown || a.shown } : {}),
});
const deltaEmpty = (d) => !d.hidden && !Object.keys(d.values).length && !Object.keys(d.numbers).length && !Object.keys(d.media).length && !Object.keys(d.colors).length;

function Toggle({ on, onChange, disabled, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 flex-none rounded-full transition disabled:opacity-40 ${on ? "bg-emerald-400/80" : "bg-white/[0.12]"}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
    </button>
  );
}

function Notice({ children }) {
  return <p className="rounded-xl bg-amber-400/[0.06] px-3.5 py-2.5 text-[13px] leading-5 text-amber-100/85 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.18)]">{children}</p>;
}

// The templates a site can be made from. Picking another one creates the site
// again (the AI writes its texts for that template): it counts as a creation.
function TemplateChoice({ site, current, templates, onPick }) {
  const [all, setAll] = useState(false);
  const fitting = templates.filter((t) => t.fits || t.id === current);
  const list = all || fitting.length < 2 ? templates : fitting;
  const left = Number.isFinite(site.generationsLeft) ? site.generationsLeft : null;
  return (
    <>
      <p className="text-[13px] leading-5 text-white/55">
        Changer de modèle recrée le site : l'IA réécrit les textes pour le nouveau modèle.
        {left !== null && <> {left > 0 ? `Il reste ${left} création${left > 1 ? "s" : ""} sur 3 pour ce site.` : "Les 3 créations de ce site sont utilisées."}</>}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {list.map((t) => {
          const on = t.id === current;
          return (
            <button key={t.id} type="button" onClick={() => onPick(t)} aria-pressed={on} disabled={left === 0}
              className={`group relative rounded-[16px] p-[2px] text-left transition disabled:cursor-not-allowed ${on ? GRADIENT : "bg-white/[0.06] hover:bg-white/[0.14]"}`}>
              <span className="block overflow-hidden rounded-[14px] bg-[#0c0c0e]">
                <img src={t.preview} alt="" loading="lazy" decoding="async" className="block aspect-[16/10] w-full bg-white/[0.04] object-cover" />
                <span className="flex min-h-[44px] flex-col justify-center px-2.5 py-1.5">
                  <span className="truncate text-[13px] font-semibold text-white">{t.name}{on && <span className="ml-1.5 font-medium text-white/45">actuel</span>}</span>
                  <span className="truncate text-[11.5px] text-white/45">{t.kind}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {fitting.length >= 2 && fitting.length < templates.length && (
        <button type="button" onClick={() => setAll((v) => !v)} className="min-h-[40px] self-start text-[13px] font-semibold text-white/65 hover:text-white">
          {all ? "Voir seulement ceux de son métier" : `Voir les ${templates.length} modèles`}
        </button>
      )}
    </>
  );
}

function PictureRow({ item, url, alt, photos, onUrl, onAlt }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const changed = url !== item.base;
  const submit = () => {
    const v = text.trim();
    if (!v) return;
    if (!/^https:\/\/\S+$/i.test(v)) { setErr("Colle une adresse d'image qui commence par https://"); return; }
    setErr(""); setText(""); onUrl(v);
  };
  if (item.type !== "image") {
    return (
      <li className="flex items-center gap-3 rounded-2xl bg-black p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
        <span className="grid h-14 w-20 flex-none place-items-center rounded-lg bg-white/[0.05] text-[11px] font-semibold text-white/50">Vidéo</span>
        <span className="min-w-0 text-[12.5px] leading-5 text-white/50">La vidéo d'ambiance du modèle. Elle ne se remplace pas pour l'instant.</span>
      </li>
    );
  }
  return (
    <li className="rounded-2xl bg-black p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
      <div className="flex items-start gap-3">
        <img src={url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-14 w-20 flex-none rounded-lg bg-white/[0.05] object-cover" />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-white/55">{changed ? "Photo remplacée" : "Photo du modèle"}</p>
          <div className="mt-1.5 flex gap-2">
            <Input aria-label="Adresse de la nouvelle photo" placeholder="https://… (adresse d'une image)" value={text} inputMode="url" autoCapitalize="none" spellCheck={false}
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }} className="h-10" />
            <Button variant="ghost" size="sm" className="h-10 flex-none" onClick={submit} disabled={!text.trim()}>Remplacer</Button>
          </div>
          {err && <p className="mt-1 text-[12px] text-red-300">{err}</p>}
        </div>
      </div>
      {photos.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11.5px] text-white/40">Photos du commerce :</span>
          {photos.map((p) => (
            <button key={p} type="button" onClick={() => onUrl(p)} aria-label="Utiliser cette photo" aria-pressed={url === p}
              className={`h-10 w-14 overflow-hidden rounded-md ${url === p ? "shadow-[0_0_0_2px_#fff]" : "shadow-[inset_0_0_0_1px_rgba(255,255,255,0.15)] hover:opacity-80"}`}>
              <img src={p} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <Input aria-label="Description de la photo" className="mt-2.5 h-10" placeholder="Ce que montre la photo (pour Google et les lecteurs d'écran)" value={alt} maxLength={200} onChange={(e) => onAlt(e.target.value)} />
      {changed && <button type="button" onClick={() => onUrl("")} className="mt-1.5 min-h-[36px] text-[12.5px] font-semibold text-white/60 hover:text-white">Remettre la photo du modèle</button>}
    </li>
  );
}

function TemplateEditor({ id, initial }) {
  const { me, refreshMe, signIn } = useApp() || {};
  const [site, setSite] = useState({ ...initial.site, url: initial.site.url || initial.url });
  const [content, setContent] = useState(initial.content);
  const [html, setHtml] = useState(initial.html || "");
  const [facts, setFacts] = useState(() => factsOf(initial.site.data));
  // What was typed here since the page opened: shown instead of what the
  // server answers, so a save never moves the text under the cursor.
  const [edits, setEdits] = useState({ values: {}, numbers: {}, media: {}, colors: {} });
  const [hiddenNow, setHiddenNow] = useState(() => Object.fromEntries(initial.content.sections.map((x) => [x.id, x.hidden])));
  const [saveState, setSaveState] = useState("saved");
  const [saveError, setSaveError] = useState("");
  const [open, setOpen] = useState({ facts: true });
  const [tab, setTab] = useState("edit");
  const [device, setDevice] = useState(() => (typeof window !== "undefined" && window.matchMedia?.("(min-width: 1024px)").matches ? "desktop" : "mobile"));
  const [publishing, setPublishing] = useState(false);
  const [actionError, setActionError] = useState("");
  const [upgrade, setUpgrade] = useState(null);
  const [domainOpen, setDomainOpen] = useState(false);
  const [switchTo, setSwitchTo] = useState(null);

  const onAuthError = useCallback((e) => { if (e?.status === 401 && signIn) { signIn(); return true; } return false; }, [signIn]);

  // What changed and is not saved yet: the facts, and the part of the fill.
  const factsRef = useRef(facts);
  factsRef.current = facts;
  const factsDirty = useRef(false);
  const pending = useRef(emptyDelta());
  const inflight = useRef(null);
  const saving = useRef(null);
  const saveTimer = useRef(0);
  const viewTimer = useRef(0);
  const viewSeq = useRef(0);
  const dirty = () => factsDirty.current || !deltaEmpty(pending.current);

  const refreshView = useCallback(() => {
    clearTimeout(viewTimer.current);
    const seq = ++viewSeq.current;
    const fill = inflight.current ? mergeDelta(inflight.current.fill, pending.current) : pending.current;
    saas("site-preview", { id, data: factsRef.current, fill })
      .then((r) => { if (seq === viewSeq.current && typeof r.html === "string") setHtml(r.html); })
      .catch(() => {});
  }, [id]);

  const flush = useCallback(async () => {
    clearTimeout(saveTimer.current);
    while (saving.current) await saving.current.catch(() => {});
    if (!dirty()) return;
    const sent = { fill: pending.current, facts: factsDirty.current };
    pending.current = emptyDelta();
    factsDirty.current = false;
    inflight.current = sent;
    setSaveState("saving");
    const body = { id };
    if (sent.facts) body.data = factsRef.current;
    if (!deltaEmpty(sent.fill)) body.fill = sent.fill;
    const p = saas("site-save", body)
      .then((r) => {
        inflight.current = null;
        if (r.site) setSite((old) => ({ ...old, ...r.site, url: r.site.url || r.url || old?.url }));
        if (r.content) setContent(r.content);
        if (!dirty() && typeof r.html === "string") { viewSeq.current += 1; clearTimeout(viewTimer.current); setHtml(r.html); }
        setSaveError("");
        setSaveState(dirty() ? "dirty" : "saved");
      })
      .catch((e) => {
        inflight.current = null;
        pending.current = mergeDelta(sent.fill, pending.current);
        factsDirty.current = factsDirty.current || sent.facts;
        if (!onAuthError(e)) { setSaveError(e.message); setSaveState("error"); }
      })
      .finally(() => { saving.current = null; });
    saving.current = p;
    return p;
  }, [id, onAuthError]); // eslint-disable-line react-hooks/exhaustive-deps

  const flushRef = useRef(flush);
  flushRef.current = flush;
  const touched = useCallback(() => {
    setSaveState("dirty");
    clearTimeout(viewTimer.current);
    viewTimer.current = setTimeout(refreshView, 450);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => flushRef.current(), 1600);
  }, [refreshView]);

  useEffect(() => () => { clearTimeout(saveTimer.current); clearTimeout(viewTimer.current); if (dirty()) flushRef.current(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onLeave = (e) => { if (dirty() || saving.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setFact = (k, v) => { setFacts((f) => ({ ...f, [k]: v })); factsDirty.current = true; touched(); };
  // `sent`: what goes to the server (null = back to the template's).
  const change = (kind, key, shown, sent = shown) => {
    setEdits((e) => ({ ...e, [kind]: { ...e[kind], [key]: shown } }));
    pending.current = { ...pending.current, [kind]: { ...pending.current[kind], [key]: sent } };
    touched();
  };
  const setSection = (sid, hide) => {
    const next = { ...hiddenNow, [sid]: hide };
    setHiddenNow(next);
    pending.current = {
      ...pending.current,
      hidden: content.sections.filter((x) => next[x.id] && !x.locked).map((x) => x.id),
      shown: content.sections.filter((x) => x.reviews && !next[x.id]).map((x) => x.id),
    };
    touched();
  };
  const toggle = useCallback((k) => setOpen((o) => ({ ...o, [k]: !o[k] })), []);

  async function togglePublish() {
    setPublishing(true); setActionError("");
    try {
      await flush();
      const { site: s } = await saas("site-publish", { id, published: !site.published });
      setSite((old) => ({ ...old, ...s, url: s.url || old.url }));
      refreshMe?.();
    } catch (e) {
      if (onAuthError(e)) return;
      if (e.status === 402) setUpgrade({ message: e.message });
      else setActionError(e.message);
    } finally { setPublishing(false); }
  }

  async function recreate(tpl) {
    await flush();
    window.location.assign(`/app/creation/${encodeURIComponent(id)}?modele=${encodeURIComponent(tpl.id)}`);
  }

  const url = site.url || "";
  const plan = me?.plan || {};
  const current = site.design?.id || site.template;
  const currentName = initial.templates.find((t) => t.id === current)?.name || site.design?.name || current;
  const valueOf = (f) => (typeof edits.values[f.id] === "string" ? edits.values[f.id] : f.value);
  const numberOf = (n) => (n.id in edits.numbers ? edits.numbers[n.id] : n.value === null ? "" : String(n.value));
  const bySection = useMemo(() => {
    const map = new Map();
    for (const f of content.fields) { if (!map.has(f.section)) map.set(f.section, { fields: [], numbers: [] }); map.get(f.section).fields.push(f); }
    for (const n of content.numbers) { if (!map.has(n.section)) map.set(n.section, { fields: [], numbers: [] }); map.get(n.section).numbers.push(n); }
    return map;
  }, [content]);
  const known = new Set(content.sections.map((x) => x.id));
  const groups = [
    ...content.sections.filter((x) => bySection.has(x.id)).map((x) => ({ id: x.id, title: x.label, section: x })),
    ...[...bySection.keys()].filter((k) => !known.has(k)).map((k) => ({ id: k, title: k === "page" ? "Menu, pied de page et référencement" : "Autres textes", section: null })),
  ];
  const photos = Array.isArray(site.data?.photos) ? site.data.photos.filter((p) => typeof p === "string" && /^https:\/\//.test(p)).slice(0, 8) : [];
  const shownCount = content.sections.filter((x) => !hiddenNow[x.id]).length;

  const saveBadge = (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${saveState === "error" ? "text-red-300" : "text-white/45"}`} aria-live="polite">
      {saveState === "saving" ? <Spinner className="h-3 w-3" /> : <span className={`h-1.5 w-1.5 rounded-full ${saveState === "saved" ? "bg-emerald-400" : saveState === "error" ? "bg-red-400" : "bg-amber-300"}`} />}
      {SAVE_LABEL[saveState]}
    </span>
  );

  const fieldInput = (f) => {
    const v = valueOf(f);
    const set = (e) => change("values", f.id, e.target.value);
    return (
      <Field key={f.id} label={f.price ? `${f.label} (vide : non affiché)` : f.label} hint={f.long ? <Counter value={v} max={f.max} /> : null}>
        {f.long
          ? <Textarea rows={Math.min(7, Math.max(2, Math.ceil(String(v).length / 60)))} value={v} maxLength={f.max} onChange={set} />
          : <Input value={v} maxLength={f.max} onChange={set} placeholder={f.price ? "ex. 19 €" : ""} />}
      </Field>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <a href="/app/sites" className="-ml-2 inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-2 text-[13px] font-semibold text-white/55 hover:text-white">
            <Icon name="arrow" className="h-4 w-4 rotate-180" />Mes sites
          </a>
          {saveBadge}
        </div>
        <div className="flex flex-col gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-[clamp(1.5rem,3vw,2.1rem)] font-semibold leading-[1.1] tracking-[-0.04em] text-white">
              {facts.name || "Sans nom"} <span className="text-white/40">{tradeLabel(site.trade)}{facts.city ? `, ${facts.city}` : ""}</span>
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {siteStatus(site.published)}
              <span className="text-[12px] text-white/45">Modèle {currentName}</span>
              {site.domain && <span className="text-[12px] text-white/45">· {site.domain}</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 max-w-full items-center gap-1 rounded-full bg-white/[0.04] py-0.5 pl-4 pr-0.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
              <a href={url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-[13px] text-white/70 hover:text-white" title="Ouvrir le site">{url.replace(/^https?:\/\//, "")}</a>
              <CopyButton text={url} />
            </div>
            <Button as="a" href={`/app/creation/${encodeURIComponent(id)}`} variant="ghost" size="md" onClick={() => { flush(); }}><Icon name="spark" className="h-4 w-4" />Ouvrir avec l'assistant</Button>
            {me?.customDomainsEnabled && <Button variant="ghost" size="md" onClick={() => setDomainOpen(true)}><Icon name="globe" className="h-4 w-4" />Nom de domaine</Button>}
            <SiteDelivery site={site} beforeDelivery={async () => { await flush(); if (dirty()) throw new Error("Enregistre tes modifications avant de livrer le site."); }} />
            <Button variant={site.published ? "ghost" : "accent"} size="md" onClick={togglePublish} disabled={publishing}>
              {publishing ? <Spinner /> : null}{site.published ? "Dépublier" : "Publier"}
            </Button>
          </div>
        </div>
        <ErrorNote>{actionError}</ErrorNote>
        {saveState === "error" && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-red-400/[0.07] px-4 py-2 text-[13px] text-red-200 shadow-[inset_0_0_0_1px_rgba(248,113,113,0.25)]">
            <span className="min-w-0 flex-1">{saveError || "Tes dernières modifications ne sont pas enregistrées."}</span>
            <button type="button" onClick={() => flush()} className="min-h-[40px] font-semibold text-white">Réessayer</button>
          </div>
        )}
      </div>

      <div className="sticky top-[61px] z-20 -mx-4 bg-black/90 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden">
        <div role="tablist" aria-label="Éditeur" className="grid grid-cols-2 rounded-full bg-white/[0.05] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">
          {[["edit", "Modifier"], ["preview", "Aperçu"]].map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); window.scrollTo(0, 0); }}
              className={`min-h-[40px] rounded-full text-[14px] font-semibold transition ${tab === k ? "bg-white text-black" : "text-white/60"}`}>{label}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        <div className={`flex min-w-0 flex-col gap-3 ${tab === "edit" ? "" : "hidden lg:flex"}`}>
          <Card className="relative overflow-hidden p-4 sm:p-5">
            <div aria-hidden="true" className={`pointer-events-none absolute -right-14 -top-14 h-32 w-32 rounded-full opacity-20 blur-3xl ${GRADIENT}`} />
            <p className="relative text-[15px] font-semibold tracking-[-0.02em] text-white">Envoie cet aperçu au commerçant</p>
            <p className="relative mt-1 text-[13px] leading-5 text-white/55">Il voit son futur site tel quel, même avant la mise en ligne.</p>
            <div className="relative mt-3 flex items-center gap-1 rounded-2xl bg-black py-1 pl-3.5 pr-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
              <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-white/80">{url}</span>
              <CopyButton text={url} />
            </div>
            {site.prospectId && (
              <a href={`/app/prospects/${encodeURIComponent(site.prospectId)}`} className="relative mt-3 inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-semibold text-white/75 hover:text-white">
                <Icon name="mail" className="h-4 w-4" />Préparer l'email et le script d'appel<Icon name="arrow" className="h-4 w-4" />
              </a>
            )}
          </Card>

          {!site.hasHtml && (
            <Card className="p-4 sm:p-5">
              <p className="text-[15px] font-semibold tracking-[-0.02em] text-white">Ce site n'est pas encore écrit</p>
              <p className="mt-1 text-[13px] leading-5 text-white/55">Les textes sont ceux du commerce de démonstration du modèle. Laisse l'IA les écrire pour {facts.name || "ce commerce"}, ou remplace-les ici à la main. Son lien affiche « en préparation » en attendant.</p>
              {!(Number.isFinite(site.generationsLeft) && site.generationsLeft <= 0) && (
                <Button as="a" href={`/app/creation/${encodeURIComponent(id)}`} variant="accent" size="md" className="mt-3" onClick={() => { flush(); }}>
                  <Icon name="spark" className="h-4 w-4" />Écrire le site avec l'IA
                </Button>
              )}
            </Card>
          )}

          <Section id="template" title="Modèle" hint={`${currentName} · ${initial.templates.length} modèles`} open={!!open.template} onToggle={toggle}>
            <TemplateChoice site={site} current={current} templates={initial.templates} onPick={setSwitchTo} />
          </Section>

          <Section id="facts" title="Infos du commerce" hint="Nom, adresse, contact, horaires" open={!!open.facts} onToggle={toggle}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nom du commerce" className="sm:col-span-2"><Input value={facts.name} maxLength={SITE_LIMITS.name} onChange={(e) => setFact("name", e.target.value)} /></Field>
              <Field label="Adresse" className="sm:col-span-2"><Input value={facts.address} maxLength={200} autoComplete="off" onChange={(e) => setFact("address", e.target.value)} /></Field>
              <Field label="Ville"><Input value={facts.city} maxLength={80} onChange={(e) => setFact("city", e.target.value)} /></Field>
              <Field label="Téléphone"><Input type="tel" inputMode="tel" value={facts.phone} maxLength={40} onChange={(e) => setFact("phone", e.target.value)} /></Field>
              <Field label="Email" className="sm:col-span-2"><Input type="email" inputMode="email" autoCapitalize="none" value={facts.email} maxLength={120} onChange={(e) => setFact("email", e.target.value)} /></Field>
            </div>
            <Field label="Horaires" hint="une ligne par jour ou groupe de jours">
              <Textarea rows={4} value={facts.hours} maxLength={SITE_LIMITS.text} placeholder={"Mardi – Samedi : 9h–19h\nDimanche et lundi : fermé"} onChange={(e) => setFact("hours", e.target.value)} />
            </Field>
            <Field label="Réseau social" hint="Instagram, Facebook…">
              <Input type="url" inputMode="url" autoCapitalize="none" placeholder="https://instagram.com/…" value={facts.social} maxLength={300} onChange={(e) => setFact("social", e.target.value)} />
            </Field>
            <p className="text-[12.5px] leading-5 text-white/45">Ce qui est vide n'apparaît pas sur le site : pas de téléphone inventé, pas d'horaires par défaut.</p>
          </Section>

          <Section id="sections" title="Sections affichées" hint={`${shownCount} sur ${content.sections.length}`} open={!!open.sections} onToggle={toggle}>
            <ul className="flex flex-col gap-2">
              {content.sections.map((x) => {
                const on = !hiddenNow[x.id];
                return (
                  <li key={x.id} className="rounded-2xl bg-black p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-[14px] font-medium text-white">{x.label}</span>
                      <Toggle on={on} disabled={x.locked} label={`Afficher la section ${x.label}`} onChange={(v) => setSection(x.id, !v)} />
                    </div>
                    {x.locked && <p className="mt-1 text-[12px] text-white/40">Toujours affichée.</p>}
                    {on && x.reviews && <p className="mt-1.5 text-[12.5px] leading-5 text-amber-100/85">Uniquement de vrais avis de clients, que le commerçant t'autorise à reprendre. Écris-les dans les textes de cette section : elle est vide tant que tu n'y as rien mis.</p>}
                    {on && (x.figures || x.team) && <p className="mt-1.5 text-[12.5px] leading-5 text-amber-100/85">{x.team ? "Remplace les personnes du modèle par la vraie équipe." : "Remplace les chiffres du modèle par les vrais chiffres du commerce."}</p>}
                  </li>
                );
              })}
            </ul>
          </Section>

          {groups.map((g) => {
            const part = bySection.get(g.id);
            const off = g.section ? !!hiddenNow[g.id] : false;
            return (
              <Section key={g.id} id={`s:${g.id}`} title={g.title} hint={off ? "Section masquée" : `${part.fields.length + part.numbers.length} texte${part.fields.length + part.numbers.length > 1 ? "s" : ""}`} open={!!open[`s:${g.id}`]} onToggle={toggle}>
                {g.section?.reviews && <Notice>Uniquement de vrais avis de clients. Jamais d'avis inventés.</Notice>}
                {part.numbers.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {part.numbers.map((n) => (
                      <Field key={n.id} label={`${n.label} (vide : non affiché)`}>
                        <Input inputMode="decimal" value={numberOf(n)} maxLength={10}
                          onChange={(e) => { const t = e.target.value; const v = Number(t.replace(",", ".").replace(/[^\d.]/g, "")); change("numbers", n.id, t, t.trim() && Number.isFinite(v) ? v : null); }} />
                      </Field>
                    ))}
                  </div>
                )}
                {part.fields.map(fieldInput)}
              </Section>
            );
          })}

          <Section id="colors" title="Couleurs" hint="La palette du modèle" open={!!open.colors} onToggle={toggle}>
            <div className="grid gap-3 sm:grid-cols-2">
              {content.colors.map((c) => {
                const v = edits.colors[c.key] || c.value;
                return (
                  <div key={c.key} className="flex items-center gap-3 rounded-2xl bg-black p-2.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                    <label className="relative h-10 w-10 flex-none cursor-pointer overflow-hidden rounded-xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)]" style={{ background: v }}>
                      <span className="sr-only">{COLOR_LABEL[c.key] || c.key}</span>
                      <input type="color" value={/^#[0-9a-f]{6}$/i.test(v) ? v : "#000000"} onChange={(e) => change("colors", c.key, e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                    </label>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-white">{COLOR_LABEL[c.key] || c.key}</span>
                      {v.toLowerCase() !== String(c.base).toLowerCase()
                        ? <button type="button" onClick={() => change("colors", c.key, c.base, "")} className="text-[12px] font-semibold text-white/55 hover:text-white">Remettre celle du modèle</button>
                        : <span className="font-mono text-[12px] uppercase text-white/35">{v}</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          </Section>

          {content.media.length > 0 && (
            <Section id="media" title="Photos" hint={`${content.media.filter((m) => m.type === "image").length} photos`} open={!!open.media} onToggle={toggle}>
              <p className="text-[12.5px] leading-5 text-white/50">Le site garde les photos du modèle tant que tu ne les remplaces pas. Utilise des photos que le commerçant a le droit de publier.</p>
              <ul className="flex flex-col gap-2.5">
                {content.media.map((m) => {
                  const altId = `media.${m.id}.alt`;
                  return (
                    <PictureRow key={m.id} item={m} photos={photos}
                      url={m.id in edits.media ? edits.media[m.id] || m.base : m.url}
                      alt={typeof edits.values[altId] === "string" ? edits.values[altId] : m.alt}
                      onUrl={(u) => change("media", m.id, u, u || null)}
                      onAlt={(t) => change("values", altId, t)} />
                  );
                })}
              </ul>
            </Section>
          )}
        </div>

        <div className={`min-w-0 ${tab === "preview" ? "" : "hidden lg:block"}`}>
          <div className="h-[calc(100dvh-250px)] min-h-[440px] lg:sticky lg:top-8 lg:h-[calc(100dvh-64px)]">
            <div className="flex h-full flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <DeviceToggle device={device} setDevice={setDevice} />
                <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-white/65 hover:text-white">
                  <Icon name="external" className="h-4 w-4" />Ouvrir
                </a>
              </div>
              <div className="min-h-0 flex-1 rounded-[18px] bg-[#0c0c0e] p-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] sm:p-3">
                {html ? <PreviewViewport html={html} device={device} resetKey={current} /> : <div className="grid h-full place-items-center"><Spinner /></div>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={!!switchTo} onClose={() => setSwitchTo(null)} title={switchTo?.id === current ? "Réécrire les textes ?" : `Passer au modèle ${switchTo?.name || ""} ?`}>
        <p className="text-[13.5px] leading-6 text-white/65">
          {switchTo?.id === current
            ? "L'IA réécrit tous les textes du site dans ce modèle. Ce que tu as modifié à la main dans les textes sera remplacé."
            : "Le site est recréé dans ce modèle : l'IA réécrit ses textes, et ce que tu as modifié à la main dans les textes sera remplacé. Les infos du commerce sont gardées."}
          {Number.isFinite(site.generationsLeft) && <> Il reste {site.generationsLeft} création{site.generationsLeft > 1 ? "s" : ""} sur 3 pour ce site.</>}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" size="md" onClick={() => setSwitchTo(null)}>Annuler</Button>
          <Button variant="accent" size="md" onClick={() => recreate(switchTo)}><Icon name="spark" className="h-4 w-4" />{switchTo?.id === current ? "Réécrire avec l'IA" : "Recréer le site"}</Button>
        </div>
      </Dialog>
      <UpgradeDialog open={!!upgrade} onClose={() => setUpgrade(null)} message={upgrade?.message} current={plan.id} beforeLeave={flush} />
      <DomainDialog open={domainOpen} onClose={() => setDomainOpen(false)} site={site} canUse={!!plan.domains} current={plan.id} beforeLeave={flush}
        onDomain={({ domain, status }) => setSite((s) => ({ ...s, domain, domainStatus: status }))} />
    </div>
  );
}

// Which editor a site opens in: the template one, the former one for a site
// of before the templates, or the view-only page of the free plan.
export default function SiteEditor({ id }) {
  const { signIn, openPlans } = useApp() || {};
  const [state, setState] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [device, setDevice] = useState(() => (typeof window !== "undefined" && window.matchMedia?.("(min-width: 1024px)").matches ? "desktop" : "mobile"));

  useEffect(() => {
    let alive = true;
    setState(null);
    saas("site-get", { id })
      .then(async (r) => {
        const s = r.site || {};
        if (s.readOnly) return { kind: "locked", site: { ...s, url: s.url || r.url }, html: typeof r.html === "string" ? r.html : "" };
        if (s.engine !== "template") return { kind: "legacy" };
        const e = await saas("site-editor", { id });
        return e.content ? { kind: "template", initial: e } : { kind: "legacy" };
      })
      .then((next) => { if (alive) setState(next); })
      .catch((e) => {
        if (!alive) return;
        if (e?.status === 401 && signIn) { signIn(); return; }
        setLoadError(e.status === 404 ? "Ce site n'existe plus ou n'est pas à toi." : e.message);
      });
    return () => { alive = false; };
  }, [id, signIn]);

  if (loadError) {
    return (
      <Card className="mx-auto mt-6 max-w-md p-6 text-center">
        <p className="text-[17px] font-semibold tracking-[-0.03em] text-white">Impossible d'ouvrir ce site.</p>
        <p className="mt-1.5 text-[13px] leading-5 text-white/55">{loadError}</p>
        <Button as="a" href="/app/sites" size="sm" className="mt-4">Retour à mes sites</Button>
      </Card>
    );
  }
  if (!state) return <div className="grid min-h-[50vh] place-items-center"><Spinner className="h-6 w-6" /></div>;
  if (state.kind === "locked") return <ReadOnlyView site={state.site} html={state.html} device={device} setDevice={setDevice} onUnlock={() => openPlans?.(FREE_LOCKED_MESSAGE)} />;
  if (state.kind === "template") return <TemplateEditor key={id} id={id} initial={state.initial} />;
  return <LegacyEditor key={id} id={id} />;
}
