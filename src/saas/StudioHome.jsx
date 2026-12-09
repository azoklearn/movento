// /studio: Movento Studio. One box ("colle le lien de ton site, ou parle-moi
// de ton business"), the catalogue of designs (the prompt library), and for a
// design a panel to give the business's files and words. The AI reads them
// (api/_studio-brief.js), then the creation screen (/app/creation/<id>)
// writes the design for the business, live, with the assistant to refine it,
// publishing and export after.
//
// Works signed out: the brief and the files wait in the session while the
// visitor signs up, and come back here (?reprendre=1).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MoventoLogo } from "../brand.jsx";
import { SAAS_PLANS } from "../../shared/saas-config.js";
import { STUDIO_PROMPT_CATALOG } from "../../shared/studio-prompt-catalog.js";
import { auth, saas, track } from "./api.js";
import { Spinner } from "./ui.jsx";
import { Icon, PlansModal } from "./AppShell.jsx";

const DRAFT_KEY = "movento.studio.draft.v1";
const SUPPORT = "movento.dev@gmail.com";
const PAGE = 24;
const MAX_FILES = 8;
const PDF_MAX = 3 * 1024 * 1024;
const IMAGE_MAX = 400 * 1024;

const isVideo = (url) => /\.(mp4|webm|mov)(\?|$)/i.test(String(url || ""));
const CATALOG = STUDIO_PROMPT_CATALOG.filter((d) => d.preview);
const STILLS = CATALOG.filter((d) => !isVideo(d.preview)).slice(0, 14);
const CATEGORIES = (() => {
  const count = new Map();
  for (const d of CATALOG) count.set(d.category, (count.get(d.category) || 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 12);
})();

// ---------------------------------------------------------------- files

const readAsDataUrl = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result || ""));
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});

// A picture made small enough to send: at most 1600 px, WebP (JPEG where the
// browser cannot write WebP), at the best quality under IMAGE_MAX.
async function compressImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const toBlob = (type, q) => new Promise((res) => canvas.toBlob(res, type, q));
  let type = "image/webp";
  for (const q of [0.86, 0.76, 0.66, 0.54, 0.42]) {
    let blob = await toBlob(type, q);
    if (blob && blob.type !== type) { type = "image/jpeg"; blob = await toBlob(type, q); }
    if (blob && blob.size <= IMAGE_MAX) return readAsDataUrl(blob);
  }
  throw new Error("Cette image est trop lourde, même compressée.");
}

async function prepareFiles(list, current) {
  const out = [...current];
  const errors = [];
  for (const file of list) {
    if (out.length >= MAX_FILES) { errors.push(`${MAX_FILES} fichiers au plus.`); break; }
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    try {
      if (isPdf) {
        if (out.some((f) => f.kind === "pdf")) { errors.push("Un seul PDF par site."); continue; }
        if (file.size > PDF_MAX) { errors.push(`${file.name} : 3 Mo au plus pour un PDF.`); continue; }
        out.push({ id: `${Date.now()}-${out.length}`, kind: "pdf", name: file.name, data: await readAsDataUrl(file) });
      } else if (/^image\/(png|jpe?g|webp|gif|heic|heif|avif)$/i.test(file.type) || /\.(png|jpe?g|webp|gif|heic|avif)$/i.test(file.name)) {
        const data = await compressImage(file);
        const logo = /logo/i.test(file.name) && !out.some((f) => f.logo);
        out.push({ id: `${Date.now()}-${out.length}`, kind: "image", name: file.name, data, logo });
      } else errors.push(`${file.name} : envoie des images (JPG, PNG, WebP) ou un PDF.`);
    } catch (e) {
      errors.push(`${file.name} : ${e.message || "illisible."}`);
    }
  }
  return { files: out, error: errors[0] || "" };
}

function saveDraft(draft) {
  try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); return true; } catch {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, files: draft.files.filter((f) => f.kind !== "pdf") })); return true; } catch {
      try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, files: [] })); } catch { /* nothing kept */ }
      return false;
    }
  }
}
function takeDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    const d = raw ? JSON.parse(raw) : null;
    return d && typeof d === "object" ? { prompt: String(d.prompt || ""), text: String(d.text || ""), files: Array.isArray(d.files) ? d.files : [] } : null;
  } catch { return null; }
}

// ---------------------------------------------------------------- pieces

// A design's moving preview: plays only while on screen.
function Preview({ item, className = "", eager = false }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(eager);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setSeen(true);
      const v = el.querySelector("video");
      if (v) { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`relative overflow-hidden bg-[#111114] ${className}`}>
      {seen && (isVideo(item.preview)
        ? <video src={item.preview} muted loop playsInline autoPlay preload="metadata" disablePictureInPicture className="absolute inset-0 h-full w-full object-cover object-top" />
        : <img src={item.preview} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-top" />)}
    </div>
  );
}

function DesignCard({ item, onOpen }) {
  return (
    <button type="button" onClick={() => onOpen(item)} className="group block w-full text-left outline-none">
      <div className="overflow-hidden rounded-[18px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_24px_60px_-28px_rgba(194,91,245,0.6),inset_0_0_0_1px_rgba(255,255,255,0.18)] group-focus-visible:ring-2 group-focus-visible:ring-[#C77DFF]">
        <Preview item={item} className="aspect-[16/10]" />
      </div>
      <div className="mt-2.5 flex items-center gap-2 px-1">
        <span className="min-w-0 truncate text-[14.5px] font-semibold tracking-[-0.01em] text-white">{item.title.split(" — ")[0]}</span>
        <span className="flex-none text-[12.5px] text-white/45">{item.category}</span>
        <Icon name="arrow" className="ml-auto h-4 w-4 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white" />
      </div>
    </button>
  );
}

function FileChips({ files, onRemove, onLogo }) {
  if (!files.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {files.map((f) => (
        <span key={f.id} className="group relative flex items-center gap-2 rounded-xl bg-white/[0.06] py-1.5 pl-1.5 pr-2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
          {f.kind === "image"
            ? <img src={f.data} alt="" className="h-8 w-8 rounded-lg object-cover" />
            : <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-[10px] font-bold text-white/80">PDF</span>}
          <span className="max-w-[110px] truncate text-[12px] text-white/75">{f.name}</span>
          {f.kind === "image" && onLogo && (
            <button type="button" onClick={() => onLogo(f.id)} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${f.logo ? "bg-white text-black" : "bg-white/[0.08] text-white/60 hover:text-white"}`}>{f.logo ? "Logo" : "Logo ?"}</button>
          )}
          <button type="button" onClick={() => onRemove(f.id)} aria-label={`Retirer ${f.name}`} className="grid h-6 w-6 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"><Icon name="close" className="h-3.5 w-3.5" /></button>
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- the design panel

function DesignDialog({ item, text, setText, files, setFiles, onClose, onStart, busy, error, me }) {
  const input = useRef(null);
  const panel = useRef(null);
  const [fileError, setFileError] = useState("");
  const [drag, setDrag] = useState(false);
  useEffect(() => {
    const prev = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e) => { if (e.key === "Escape" && !busy) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; document.removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, [busy, onClose]);
  const add = async (list) => {
    if (!list?.length) return;
    const { files: next, error: e } = await prepareFiles([...list], files);
    setFiles(next); setFileError(e);
  };
  const free = !me?.plan || me.plan.id === "free";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="design-title">
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={() => !busy && onClose()} className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-[3px]" />
      <motion.div ref={panel} tabIndex={-1} initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex max-h-[94dvh] w-full max-w-[1120px] flex-col overflow-hidden rounded-t-[26px] bg-[#0c0c0e] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),0_40px_120px_-30px_rgba(0,0,0,1)] outline-none sm:rounded-[26px] lg:flex-row">
        <div className="relative flex-none bg-black lg:min-w-0 lg:flex-1">
          <Preview item={item} eager className="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[480px]" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-5 sm:p-6 lg:w-[380px] lg:flex-none">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="design-title" className="text-[20px] font-semibold leading-tight tracking-[-0.03em] text-white">{item.title.split(" — ")[0]}</h2>
              <p className="mt-0.5 text-[13px] text-white/50">{item.category}</p>
            </div>
            <button type="button" onClick={onClose} disabled={busy} aria-label="Fermer" className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white/[0.06] text-white/70 transition hover:bg-white/[0.1] hover:text-white"><Icon name="close" className="h-5 w-5" /></button>
          </div>

          <p className="mt-5 text-[13px] font-semibold text-white/80">Tes fichiers</p>
          <button type="button" onClick={() => input.current?.click()} disabled={busy}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
            className={`mt-2 flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed px-4 py-6 text-center transition ${drag ? "border-[#C77DFF] bg-[#C25BF5]/10" : "border-white/15 bg-white/[0.02] hover:border-white/30"}`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-white/70" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4" /></svg>
            <span className="text-[13.5px] text-white/80">Clique ou glisse tes fichiers</span>
            <span className="text-[12px] text-white/40">Ton logo, tes photos, ou un PDF sur ton business</span>
          </button>
          <input ref={input} type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          <div className="mt-3"><FileChips files={files} onRemove={(id) => setFiles(files.filter((f) => f.id !== id))} onLogo={(id) => setFiles(files.map((f) => ({ ...f, logo: f.id === id ? !f.logo : false })))} /></div>
          {fileError && <p className="mt-2 text-[12.5px] text-red-300">{fileError}</p>}

          <label htmlFor="design-brief" className="mt-5 text-[13px] font-semibold text-white/80">Ton business</label>
          <textarea id="design-brief" value={text} onChange={(e) => setText(e.target.value.slice(0, 2000))} disabled={busy} rows={4}
            placeholder="Le lien de ton site, ou le nom de ton business et ce que tu fais"
            className="mt-2 w-full resize-none rounded-2xl bg-white/[0.04] px-4 py-3 text-[15px] leading-6 text-white placeholder:text-white/30 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] outline-none transition focus:shadow-[inset_0_0_0_1.5px_rgba(199,125,255,0.7)] sm:text-[14px]" />

          {error && <p className="mt-3 rounded-xl bg-red-400/[0.07] px-3.5 py-2.5 text-[13px] leading-5 text-red-200 shadow-[inset_0_0_0_1px_rgba(248,113,113,0.25)]">{error}</p>}

          <div className="mt-auto pt-5">
            <button type="button" onClick={onStart} disabled={!!busy}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-[15px] font-semibold text-black transition hover:bg-white/90 disabled:opacity-60">
              {busy ? <><Spinner className="border-black/15 border-t-black/70" />{busy}</> : <>Personnaliser ce design<Icon name="arrow" className="h-4 w-4" /></>}
            </button>
            <p className="mt-3 text-center text-[12px] leading-5 text-white/40">
              {free ? `Gratuit : ${SAAS_PLANS.free.sites} design personnalisé par mois, à voir avant de t'abonner.` : `L'IA écrit ton site avec tes infos, puis tu l'ajustes en lui parlant.`}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ---------------------------------------------------------------- sidebar

function Sidebar({ me, sites, onNew, onClose, mobile = false, onLogout }) {
  const signedIn = Boolean(me?.email);
  const clientsLocked = signedIn && !(me.plan?.searches > 0);
  return (
    <div className="flex h-full flex-col px-3 py-4">
      <div className="flex items-center justify-between px-2">
        <a href="/studio" className="flex items-center gap-2 text-white" aria-label="Movento Studio">
          <MoventoLogo className="h-[19px] w-auto" /><span className="text-[15px] font-semibold tracking-[-0.02em] text-white/55">studio</span>
        </a>
        {mobile && <button type="button" onClick={onClose} aria-label="Fermer le menu" className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.06] text-white/70"><Icon name="close" className="h-5 w-5" /></button>}
      </div>
      <button type="button" onClick={onNew} className="mt-6 flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 text-[14px] font-medium text-white/80 transition hover:bg-white/[0.05] hover:text-white">
        <Icon name="plus" className="h-[18px] w-[18px]" />Nouveau projet
      </button>
      {signedIn && (
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          <p className="px-3 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-white/35">Mes projets</p>
          {sites === null ? <div className="px-3 py-3"><Spinner /></div> : sites.length ? (
            <ul className="mt-1.5 flex flex-col gap-0.5">
              {sites.slice(0, 30).map((s) => (
                <li key={s.id}>
                  <a href={`/app/creation/${encodeURIComponent(s.id)}`} className="flex min-h-[38px] items-center gap-2 rounded-xl px-3 text-[13.5px] text-white/65 transition hover:bg-white/[0.05] hover:text-white">
                    <span className={`h-1.5 w-1.5 flex-none rounded-full ${s.published ? "bg-emerald-400" : "bg-white/25"}`} />
                    <span className="truncate">{s.name || "Sans nom"}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : <p className="px-3 py-2 text-[12.5px] leading-5 text-white/40">Tes sites apparaîtront ici.</p>}
        </div>
      )}
      {!signedIn && <div className="flex-1" />}
      <div className="mt-4 flex flex-col gap-1 border-t border-white/[0.07] pt-4">
        <a href="/app/explorer" className="flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 text-[14px] font-medium text-white/70 transition hover:bg-white/[0.05] hover:text-white">
          <Icon name="target" className="h-[18px] w-[18px]" />Trouver des clients
          {(clientsLocked || !signedIn) && <span className="ml-auto rounded-full bg-[linear-gradient(120deg,#FF6A7D,#C25BF5_50%,#7C8CFF)] px-2 py-0.5 text-[10.5px] font-bold text-white">PRO</span>}
        </a>
        <a href="/tarifs" className="flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 text-[14px] font-medium text-white/70 transition hover:bg-white/[0.05] hover:text-white"><Icon name="card" className="h-[18px] w-[18px]" />Tarifs</a>
        <a href={`mailto:${SUPPORT}`} className="flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 text-[14px] font-medium text-white/70 transition hover:bg-white/[0.05] hover:text-white"><Icon name="mail" className="h-[18px] w-[18px]" />Contact</a>
        {signedIn ? (
          <div className="mt-2 rounded-2xl bg-white/[0.04] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">
            <p className="truncate text-[12.5px] text-white/60" title={me.email}>{me.email}</p>
            <p className="mt-0.5 text-[12px] text-white/40">Formule {me.plan?.name || "Gratuit"} · {me.usage?.sites ?? 0}/{me.plan?.sites ?? 0} designs ce mois</p>
            <div className="mt-2.5 flex gap-2">
              <a href="/app/abonnement" className="flex h-9 flex-1 items-center justify-center rounded-full bg-white text-[13px] font-semibold text-black">Mon abonnement</a>
              <button type="button" onClick={onLogout} aria-label="Se déconnecter" className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.07] text-white/70 hover:text-white"><Icon name="logout" className="h-4 w-4" /></button>
            </div>
          </div>
        ) : (
          <div className="mt-2 flex flex-col gap-2">
            <a href="/connexion?next=%2Fstudio" className="flex h-11 items-center justify-center rounded-full bg-white text-[14px] font-semibold text-black transition hover:bg-white/90">Créer un compte</a>
            <a href="/connexion?next=%2Fstudio" className="text-center text-[12.5px] text-white/50 hover:text-white">Déjà un compte ? Se connecter</a>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the page

export default function StudioHome() {
  const [me, setMe] = useState(null);
  const [sites, setSites] = useState(null);
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [heroError, setHeroError] = useState("");
  const [category, setCategory] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [menu, setMenu] = useState(false);
  const [plans, setPlans] = useState(null);
  const [nudge, setNudge] = useState(false);
  const boxRef = useRef(null);
  const galleryRef = useRef(null);
  const heroInput = useRef(null);

  useEffect(() => { document.title = "Studio · Movento"; track("page", { path: "/studio" }); }, []);
  useEffect(() => {
    let alive = true;
    saas("me").then((m) => {
      if (!alive) return;
      setMe(m || {});
      if (m?.email) saas("sites").then((r) => alive && setSites(r.sites || [])).catch(() => alive && setSites([]));
    }).catch(() => alive && setMe({}));
    // Back from signing up: the design and the brief as they were left.
    if (/[?&]reprendre=1/.test(window.location.search)) {
      const d = takeDraft();
      try { window.history.replaceState(null, "", "/studio"); } catch { /* kept */ }
      if (d) {
        setText(d.text); setFiles(d.files);
        const item = CATALOG.find((x) => x.file === d.prompt);
        if (item) setOpen(item);
      }
    }
    return () => { alive = false; };
  }, []);

  const list = useMemo(() => (category ? CATALOG.filter((d) => d.category === category) : CATALOG), [category]);

  const newProject = useCallback(() => {
    setMenu(false); setOpen(null); setText(""); setFiles([]); setError(""); setNudge(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => boxRef.current?.focus(), 350);
  }, []);

  // The hero's box: the brief comes first, the design next.
  function submitHero(e) {
    e?.preventDefault();
    if (text.trim().length < 3 && !files.length) { setHeroError("Colle le lien de ton site, ou dis-nous en quelques mots ce que fait ton business."); boxRef.current?.focus(); return; }
    setHeroError("");
    setNudge(true);
    track("studio_brief");
    galleryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function addHeroFiles(fl) {
    const { files: next, error: e } = await prepareFiles([...fl], files);
    setFiles(next); setHeroError(e);
  }

  async function start() {
    if (!open || busy) return;
    if (text.trim().length < 3 && !files.some((f) => f.kind === "pdf")) { setError("Dis-nous en quelques mots ce que fait ton business, ou colle le lien de ton site."); return; }
    setError("");
    track("studio_start", { prompt: open.file });
    if (!me?.email) {
      saveDraft({ prompt: open.file, text, files });
      window.location.assign(`/connexion?next=${encodeURIComponent("/studio?reprendre=1")}`);
      return;
    }
    try {
      setBusy(files.length || /https?:\/\/|www\.|\.[a-z]{2,}\b/i.test(text) ? "Lecture de ton business…" : "Préparation…");
      const pdf = files.find((f) => f.kind === "pdf")?.data || undefined;
      const { site } = await saas("site-create", { brief: { prompt: open.file, text, pdf } });
      const images = files.filter((f) => f.kind === "image").sort((a, b) => Number(a.logo) - Number(b.logo));
      for (let i = 0; i < images.length; i++) {
        setBusy(`Envoi de tes images (${i + 1}/${images.length})…`);
        await saas("site-asset", { id: site.id, kind: images[i].logo ? "logo" : "photo", data: images[i].data }).catch(() => {});
      }
      setBusy("C'est parti…");
      window.location.assign(`/app/creation/${encodeURIComponent(site.id)}`);
    } catch (e) {
      setBusy("");
      if (e.status === 401) { saveDraft({ prompt: open.file, text, files }); window.location.assign(`/connexion?next=${encodeURIComponent("/studio?reprendre=1")}`); return; }
      if (e.status === 402) { setPlans({ message: e.message }); return; }
      setError(e.message || "La création n'a pas pu démarrer. Réessaie dans un instant.");
    }
  }

  async function logout() {
    try { await auth("logout"); } catch { /* signed out below */ }
    window.location.assign("/studio");
  }

  const sidebar = <Sidebar me={me} sites={sites} onNew={newProject} onLogout={logout} />;

  return (
    <div className="min-h-[100dvh] bg-[#050506] font-sans text-white antialiased">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] border-r border-white/[0.06] bg-[#0A0A0B] lg:block">{sidebar}</aside>

      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.06] bg-black/85 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <a href="/studio" className="flex items-center gap-2" aria-label="Movento Studio"><MoventoLogo className="h-[18px] w-auto" /><span className="text-[14px] font-semibold text-white/55">studio</span></a>
        <button type="button" onClick={() => setMenu(true)} aria-label="Ouvrir le menu" className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.06] text-white/80">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>
        </button>
      </header>
      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label="Fermer le menu" tabIndex={-1} onClick={() => setMenu(false)} className="absolute inset-0 bg-black/70" />
            <motion.div initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-y-0 left-0 w-[280px] bg-[#0A0A0B] shadow-[1px_0_0_rgba(255,255,255,0.08)]">
              <Sidebar me={me} sites={sites} onNew={newProject} onClose={() => setMenu(false)} onLogout={logout} mobile />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="px-4 pb-20 pt-5 sm:px-6 lg:ml-[256px] lg:px-8 lg:pt-8">
        <div className="mx-auto max-w-[1240px]">
          <h1 className="sr-only">Movento Studio : ton site à partir d'un design premium</h1>

          {/* the box, over a wall of designs */}
          <section className="relative overflow-hidden rounded-[28px] bg-black shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="mv-studio-wall absolute -inset-[10%] grid grid-cols-3 gap-3 opacity-60 sm:grid-cols-4 lg:grid-cols-5">
                {[...STILLS, ...STILLS].slice(0, 20).map((d, i) => (
                  <div key={`${d.file}-${i}`} className={`overflow-hidden rounded-2xl ${i % 3 === 1 ? "translate-y-8" : ""}`}>
                    <img src={d.preview} alt="" loading={i < 8 ? "eager" : "lazy"} className="aspect-[4/3] w-full object-cover object-top" />
                  </div>
                ))}
              </div>
              <div className="absolute inset-0 bg-[radial-gradient(75%_75%_at_50%_45%,rgba(5,5,6,0.78),rgba(5,5,6,0.95))]" />
            </div>
            <div className="relative flex min-h-[440px] flex-col items-center justify-center px-4 py-12 sm:min-h-[480px] sm:px-10">
              <p className="text-center text-[13px] font-semibold uppercase tracking-[0.16em] text-white/55">Movento Studio</p>
              <p className="mt-3 max-w-2xl text-center text-[clamp(1.7rem,4.2vw,3rem)] font-semibold leading-[1.05] tracking-[-0.045em] text-white">Un design premium, <span className="text-white/50">fait pour ton business.</span></p>
              <form onSubmit={submitHero} className="mt-7 w-full max-w-[860px] rounded-[24px] bg-white/[0.08] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18),0_30px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
                <textarea ref={boxRef} value={text} onChange={(e) => setText(e.target.value.slice(0, 2000))} rows={3}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submitHero(); } }}
                  placeholder="Colle le lien de ton site, ou parle-moi de ton business…" aria-label="Ton site ou ton business"
                  className="w-full resize-none bg-transparent px-3 pt-2 text-[16px] leading-7 text-white placeholder:text-white/45 outline-none sm:text-[17px]" />
                <div className="mt-1 flex items-end gap-2">
                  <button type="button" onClick={() => heroInput.current?.click()} aria-label="Ajouter des fichiers (logo, photos, PDF)" title="Logo, photos ou PDF"
                    className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white/[0.08] text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition hover:text-white">
                    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11.5l-8.2 8.2a5 5 0 01-7.1-7.1l8.5-8.5a3.3 3.3 0 014.7 4.7l-8.5 8.5a1.7 1.7 0 01-2.4-2.4l7.8-7.8" /></svg>
                  </button>
                  <input ref={heroInput} type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => { addHeroFiles(e.target.files); e.target.value = ""; }} />
                  <div className="min-w-0 flex-1"><FileChips files={files} onRemove={(id) => setFiles(files.filter((f) => f.id !== id))} /></div>
                  <button type="submit" aria-label="Choisir un design" className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white text-black transition hover:bg-white/90">
                    <Icon name="arrow" className="h-[18px] w-[18px]" />
                  </button>
                </div>
              </form>
              {heroError && <p className="mt-3 text-center text-[13px] text-red-300">{heroError}</p>}
              <p className="mt-4 text-center text-[12.5px] text-white/45">Puis choisis un design : l'IA le personnalise avec tes infos, tes photos et ton logo.</p>
            </div>
          </section>

          {/* the designs */}
          <section ref={galleryRef} className="scroll-mt-20 pt-8">
            <AnimatePresence>
              {nudge && (
                <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-4 flex items-center gap-2 rounded-2xl bg-[#C25BF5]/[0.12] px-4 py-3 text-[14px] text-white shadow-[inset_0_0_0_1px_rgba(199,125,255,0.3)]">
                  <Icon name="spark" className="h-4 w-4 text-[#E2B9FF]" />Maintenant, choisis le design de ton site : clique sur celui qui te plaît.
                </motion.p>
              )}
            </AnimatePresence>
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-[22px] font-semibold tracking-[-0.03em] text-white">Les designs <span className="text-white/40">· {CATALOG.length}</span></h2>
            </div>
            <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0" role="tablist" aria-label="Catégories">
              {["", ...CATEGORIES].map((c) => (
                <button key={c || "all"} type="button" role="tab" aria-selected={category === c} onClick={() => { setCategory(c); setShown(PAGE); }}
                  className={`h-10 flex-none rounded-full px-4 text-[13.5px] font-semibold transition ${category === c ? "bg-white text-black" : "bg-white/[0.05] text-white/65 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:text-white"}`}>
                  {c || "Tout"}
                </button>
              ))}
            </div>
            <div className="mt-5 grid gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
              {list.slice(0, shown).map((item) => <DesignCard key={item.file} item={item} onOpen={(it) => { setOpen(it); setError(""); track("studio_design", { prompt: it.file }); }} />)}
            </div>
            {shown < list.length && (
              <div className="mt-8 flex justify-center">
                <button type="button" onClick={() => setShown((n) => n + PAGE)} className="h-11 rounded-full bg-white/[0.06] px-6 text-[14px] font-semibold text-white/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] hover:bg-white/[0.1]">
                  Voir plus de designs <span className="text-white/45">({list.length - shown})</span>
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      <AnimatePresence>
        {open && <DesignDialog key={open.file} item={open} text={text} setText={setText} files={files} setFiles={setFiles} onClose={() => setOpen(null)} onStart={start} busy={busy} error={error} me={me} />}
      </AnimatePresence>
      {plans && <PlansModal message={plans.message} current={me?.plan?.id} founder={Boolean(me?.founder)} libraryAccess={Boolean(me?.libraryAccess)} onClose={() => setPlans(null)} />}
      <style>{`.mv-studio-wall{animation:mvStudioDrift 60s linear infinite alternate}@keyframes mvStudioDrift{to{transform:translate3d(-4%,-6%,0)}}@media (prefers-reduced-motion:reduce){.mv-studio-wall{animation:none}}`}</style>
    </div>
  );
}
