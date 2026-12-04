// The outreach drawer of a prospect: the email, the call script and the SMS,
// written for that business, each ready to copy.
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { tradeLabel } from "../../shared/saas-config.js";
import { saas } from "./api.js";
import { Button, ErrorNote, Spinner } from "./ui.jsx";
import { CopyButton, Icon, useApp } from "./AppShell.jsx";

const telOf = (phone) => String(phone || "").replace(/[^\d+]/g, "");

function Section({ title, icon, children, aside }) {
  return (
    <section className="rounded-[20px] bg-white/[0.03] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[14px] font-semibold text-white"><Icon name={icon} className="h-[18px] w-[18px] text-white/50" />{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Field({ label, value, empty, multiline = false }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-white/45">{label}</span>
        {value ? <CopyButton text={value} /> : null}
      </div>
      {value ? (
        <div className={`rounded-xl bg-black px-3.5 py-2.5 text-[13px] leading-6 text-white/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] ${multiline ? "whitespace-pre-wrap" : "break-all"}`}>{value}</div>
      ) : <p className="rounded-xl bg-black px-3.5 py-2.5 text-[13px] leading-5 text-white/40 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">{empty}</p>}
    </div>
  );
}

const SIGNATURE_KEY = "movento.signature.v1";
function readSignature() {
  try {
    const v = JSON.parse(localStorage.getItem(SIGNATURE_KEY) || "{}");
    return { sender: typeof v.sender === "string" ? v.sender : "", phone: typeof v.phone === "string" ? v.phone : "" };
  } catch { return { sender: "", phone: "" }; }
}
function writeSignature(sig) {
  try { localStorage.setItem(SIGNATURE_KEY, JSON.stringify(sig)); } catch { /* private mode: kept for this visit only */ }
}

const inputCls = "h-11 w-full rounded-xl bg-black px-3.5 text-[16px] text-white placeholder:text-white/30 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] outline-none transition focus:shadow-[inset_0_0_0_1px_rgba(199,125,255,0.7)] sm:text-[14px]";

export default function Outreach({ id, prospect, onClose, onCreateSite, creating = false }) {
  const { signIn, openPlans } = useApp();
  const [data, setData] = useState(null);
  const [siteUrl, setSiteUrl] = useState("");
  const [sitePhoto, setSitePhoto] = useState("");
  const [error, setError] = useState("");
  const [sig, setSig] = useState(readSignature);
  const [sigSent, setSigSent] = useState(sig);
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const siteId = prospect?.siteId || null;

  // The texts are rewritten with the signature a moment after typing stops.
  useEffect(() => {
    writeSignature(sig);
    const t = setTimeout(() => setSigSent(sig), 450);
    return () => clearTimeout(t);
  }, [sig]);

  useEffect(() => {
    let live = true;
    setError("");
    saas("outreach", { id, sender: sigSent.sender.trim(), phone: sigSent.phone.trim() }).then((o) => { if (live) setData(o); }).catch((e) => {
      if (!live) return;
      if (e.status === 401) signIn();
      else setError(e.message);
    });
    return () => { live = false; };
  }, [id, sigSent, signIn]);

  useEffect(() => {
    let live = true;
    setSiteUrl(""); setSitePhoto("");
    if (siteId) saas("site-get", { id: siteId }).then((s) => {
      if (!live || !s) return;
      if (s.url) setSiteUrl(s.url);
      const photos = s.site?.data?.photos;
      if (Array.isArray(photos) && typeof photos[0] === "string") setSitePhoto(photos[0]);
    }).catch(() => {});
    return () => { live = false; };
  }, [siteId]);

  useEffect(() => {
    const prev = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") close.current(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      if (prev && prev.focus) prev.focus();
    };
  }, []);

  const name = prospect?.name || "Ce commerce";
  const phone = prospect?.phone || "";
  const email = data?.email;
  const mailto = email ? `mailto:${email.to || ""}?subject=${encodeURIComponent(email.subject || "")}&body=${encodeURIComponent(email.body || "")}` : "";
  const fullScript = data?.script?.map((s) => `${s.title}\n${s.lines.map((l) => `- ${l}`).join("\n")}`).join("\n\n") || "";

  const locked = (data?.followups || []).some((f) => f.locked);
  const city = prospect?.city || "";

  // In a portal: the app's content column is its own stacking context, and
  // this page has to cover the top bar and the tab bar on phones.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-end lg:items-stretch" role="dialog" aria-modal="true" aria-labelledby="outreach-title">
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-[2px]" />
      <div ref={panel} tabIndex={-1}
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0A0A0B] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),0_-30px_80px_-20px_rgba(0,0,0,0.9)] outline-none lg:w-[560px] lg:rounded-l-[26px]">
        <div className="relative flex-none px-14 pb-4 pt-[max(16px,env(safe-area-inset-top))] text-center sm:pt-6">
          <button type="button" onClick={onClose} aria-label="Fermer" className="absolute right-3 top-[max(12px,env(safe-area-inset-top))] grid h-10 w-10 place-items-center rounded-full bg-white/[0.06] text-white/70 transition hover:bg-white/[0.1] hover:text-white sm:top-5">
            <Icon name="close" className="h-5 w-5" />
          </button>
          <h2 id="outreach-title" className="text-[24px] font-semibold leading-[1.1] tracking-[-0.035em] text-white">Voici quoi dire<br />à ton prospect</h2>
          <p className="mx-auto mt-2 max-w-[340px] text-[13px] leading-5 text-white/50">Ce qu'il faut dire {prospect ? <>à <span className="text-white/80">{name}</span></> : "au commerçant"} pour lui présenter son site et répondre à ses questions.</p>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(24px,env(safe-area-inset-bottom))] sm:px-6">
          {error ? <ErrorNote>{error}</ErrorNote> : !data ? <div className="grid h-48 place-items-center"><Spinner className="h-6 w-6" /></div> : (
            <div className="flex flex-col gap-3">
              {siteId ? (
                <section className="flex items-center gap-3 rounded-[20px] bg-white/[0.03] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">
                  <div className="h-[68px] w-[92px] flex-none overflow-hidden rounded-[12px] bg-[linear-gradient(135deg,#FF6A7D33,#C25BF533,#7C8CFF33)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                    {sitePhoto && <img src={sitePhoto} alt="" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" onError={() => setSitePhoto("")} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-white/45">Site prêt pour</p>
                    <p className="truncate text-[15px] font-semibold tracking-[-0.02em] text-white">{name}</p>
                    {city && <p className="truncate text-[12.5px] text-white/50">{city}</p>}
                  </div>
                  <div className="flex flex-none flex-col gap-1.5">
                    <Button as="a" href={`/app/creation/${encodeURIComponent(siteId)}`} variant="ghost" size="sm" className="h-9">Voir</Button>
                    {siteUrl && data.email?.body?.includes(siteUrl) && <CopyButton text={siteUrl} label="Lien" className="min-h-[36px]" />}
                  </div>
                </section>
              ) : (
                <Section title="Son site" icon="globe">
                  <div className="flex flex-col gap-3">
                    <p className="text-[13px] leading-5 text-white/55">Pas encore de site pour ce commerce. Crée-le : le lien d'aperçu s'ajoutera tout seul à tes messages.</p>
                    {onCreateSite && (
                      <Button variant="accent" size="sm" className="h-10 self-start" onClick={onCreateSite} disabled={creating}>
                        {creating ? <Spinner className="border-white/25 border-t-white" /> : <Icon name="spark" className="h-4 w-4" />}Créer le site
                      </Button>
                    )}
                  </div>
                </Section>
              )}

              <Section title="Ta signature" icon="user">
                <p className="-mt-1 mb-3 text-[12.5px] leading-5 text-white/45">Elle est reprise dans tous tes messages.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-white/45">Ton prénom</span>
                    <input value={sig.sender} onChange={(e) => setSig((v) => ({ ...v, sender: e.target.value.slice(0, 40) }))} placeholder="Ex. Lucas" autoComplete="given-name" className={inputCls} />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-white/45">Ton numéro (facultatif)</span>
                    <input value={sig.phone} onChange={(e) => setSig((v) => ({ ...v, phone: e.target.value.slice(0, 24) }))} placeholder="06 12 34 56 78" inputMode="tel" autoComplete="tel" className={inputCls} />
                  </label>
                </div>
              </Section>

              <Section title="Ton script d'appel" icon="phone" aside={<CopyButton text={fullScript} label="Tout copier" />}>
                {phone && (
                  <Button as="a" href={`tel:${telOf(phone)}`} variant="ghost" size="sm" className="mb-3 h-10"><Icon name="phone" className="h-4 w-4" />Appeler le {phone}</Button>
                )}
                <ol className="flex flex-col gap-4">
                  {(data.script || []).map((s, i) => (
                    <li key={i}>
                      <p className="flex items-center gap-2 text-[13px] font-semibold text-white">
                        <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-[linear-gradient(120deg,#FF6A7D,#C25BF5_50%,#7C8CFF)] text-[11.5px] font-bold text-white">{i + 1}</span>{s.title}
                      </p>
                      <ul className="mt-2 flex flex-col gap-1.5">
                        {(s.lines || []).map((l, j) => <li key={j} className="rounded-xl bg-black px-3.5 py-2.5 text-[13px] leading-6 text-white/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">{l}</li>)}
                      </ul>
                    </li>
                  ))}
                </ol>
              </Section>

              <Section title="Ton premier message" icon="mail"
                aside={mailto && <Button as="a" href={mailto} size="sm" className="h-10">Ouvrir</Button>}>
                <div className="flex flex-col gap-3">
                  <Field label="À" value={email.to} empty="Pas d'email connu pour ce commerce. Cherche-le sur sa page ou demande-le par téléphone." />
                  <Field label="Objet" value={email.subject} />
                  <Field label="Message" value={email.body} multiline />
                </div>
              </Section>

              <Section title="Par SMS" icon="chat"
                aside={phone ? <Button as="a" href={`sms:${telOf(phone)}?&body=${encodeURIComponent(data.sms || "")}`} variant="ghost" size="sm" className="h-10">Envoyer</Button> : null}>
                <Field label="Texte" value={data.sms} multiline />
              </Section>

              {data.followups?.length > 0 && (
                <Section title="Tes relances, s'il ne répond pas" icon="clock">
                  <ol className="flex flex-col gap-2.5">
                    {data.followups.map((f) => (
                      <li key={f.day}>
                        {f.locked ? (
                          <button type="button" onClick={() => openPlans?.("Les relances sont incluses dans les formules payantes.")}
                            className="flex w-full items-center gap-3 rounded-xl bg-black px-3.5 py-3 text-left shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] transition hover:bg-white/[0.04]">
                            <span className="w-9 flex-none text-[12px] font-semibold tabular-nums text-white/40">J+{f.day}</span>
                            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-white/80">{f.title}</span>
                            <Icon name="lock" className="h-4 w-4 flex-none text-white/40" />
                          </button>
                        ) : (
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12.5px] font-semibold text-white/70"><span className="mr-2 tabular-nums text-white/40">J+{f.day}</span>{f.title}</span>
                              <CopyButton text={f.text} />
                            </div>
                            <div className="whitespace-pre-wrap rounded-xl bg-black px-3.5 py-2.5 text-[13px] leading-6 text-white/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">{f.text}</div>
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                  {locked && <p className="mt-3 text-[12px] leading-5 text-white/40">Les relances se débloquent avec une formule payante, avec la mise en ligne du site.</p>}
                </Section>
              )}

              <p className="px-1 text-[12px] leading-5 text-white/40">Relis et adapte avant d'envoyer : ces textes sont un point de départ, ta voix compte.</p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
