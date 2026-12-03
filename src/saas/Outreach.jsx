// The outreach drawer of a prospect: the email, the call script and the SMS,
// written for that business, each ready to copy.
import React, { useEffect, useRef, useState } from "react";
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

export default function Outreach({ id, prospect, onClose, onCreateSite, creating = false }) {
  const { signIn } = useApp();
  const [data, setData] = useState(null);
  const [siteUrl, setSiteUrl] = useState("");
  const [error, setError] = useState("");
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const siteId = prospect?.siteId || null;

  useEffect(() => {
    let live = true;
    setData(null); setError(""); setSiteUrl("");
    const jobs = [saas("outreach", { id }), siteId ? saas("site-get", { id: siteId }).catch(() => null) : Promise.resolve(null)];
    Promise.all(jobs).then(([o, s]) => {
      if (!live) return;
      setData(o);
      if (s?.url) setSiteUrl(s.url);
    }).catch((e) => {
      if (!live) return;
      if (e.status === 401) signIn();
      else setError(e.message);
    });
    return () => { live = false; };
  }, [id, siteId, signIn]);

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

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end lg:items-stretch" role="dialog" aria-modal="true" aria-labelledby="outreach-title">
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-[2px]" />
      <div ref={panel} tabIndex={-1}
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[26px] bg-[#0A0A0B] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1),0_-30px_80px_-20px_rgba(0,0,0,0.9)] outline-none lg:max-h-none lg:w-[540px] lg:rounded-none lg:rounded-l-[26px]">
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-4 pb-4 pt-4 sm:px-6 sm:pt-5">
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/40">Message</p>
            <h2 id="outreach-title" className="mt-1 break-words text-[20px] font-semibold leading-tight tracking-[-0.03em] text-white">{name}</h2>
            {prospect && <p className="mt-0.5 text-[13px] text-white/50">{tradeLabel(prospect.trade)}{prospect.city ? ` · ${prospect.city}` : ""}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white/[0.06] text-white/70 transition hover:bg-white/[0.1] hover:text-white">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-6">
          {error ? <ErrorNote>{error}</ErrorNote> : !data ? <div className="grid h-48 place-items-center"><Spinner className="h-6 w-6" /></div> : (
            <div className="flex flex-col gap-3">
              <Section title="Aperçu du site" icon="globe">
                {siteUrl ? (
                  <div className="flex flex-col gap-2.5">
                    <a href={siteUrl} target="_blank" rel="noopener noreferrer" className="break-all rounded-xl bg-black px-3.5 py-2.5 text-[13px] font-medium text-[#C9B5FF] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:underline">{siteUrl}</a>
                    <div className="flex flex-wrap gap-2">
                      <CopyButton text={siteUrl} label="Copier le lien" />
                      <Button as="a" href={siteUrl} target="_blank" rel="noopener noreferrer" variant="ghost" size="sm" className="h-10"><Icon name="external" className="h-4 w-4" />Ouvrir</Button>
                      {siteId && <Button as="a" href={`/app/sites/${encodeURIComponent(siteId)}`} variant="ghost" size="sm" className="h-10">Modifier</Button>}
                    </div>
                    <p className="text-[12px] leading-5 text-white/40">Le lien est déjà dans l'email et le SMS ci-dessous.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <p className="text-[13px] leading-5 text-white/55">Pas encore de site pour ce commerce. Crée-le : le lien d'aperçu s'ajoutera tout seul à tes messages.</p>
                    {onCreateSite && (
                      <Button variant="accent" size="sm" className="h-10 self-start" onClick={onCreateSite} disabled={creating}>
                        {creating ? <Spinner className="border-white/25 border-t-white" /> : <Icon name="spark" className="h-4 w-4" />}Créer le site
                      </Button>
                    )}
                  </div>
                )}
              </Section>

              <Section title="Email" icon="mail"
                aside={mailto && <Button as="a" href={mailto} size="sm" className="h-10">Ouvrir dans ma messagerie</Button>}>
                <div className="flex flex-col gap-3">
                  <Field label="À" value={email.to} empty="Pas d'email connu pour ce commerce. Cherche-le sur sa page ou demande-le par téléphone." />
                  <Field label="Objet" value={email.subject} />
                  <Field label="Message" value={email.body} multiline />
                </div>
              </Section>

              <Section title="Script d'appel" icon="phone" aside={<CopyButton text={fullScript} label="Tout copier" />}>
                {phone && (
                  <Button as="a" href={`tel:${telOf(phone)}`} variant="ghost" size="sm" className="mb-3 h-10"><Icon name="phone" className="h-4 w-4" />Appeler le {phone}</Button>
                )}
                <ol className="flex flex-col gap-4">
                  {(data.script || []).map((s, i) => (
                    <li key={i}>
                      <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-white/45">{i + 1}. {s.title}</p>
                      <ul className="mt-1.5 flex flex-col gap-1.5">
                        {(s.lines || []).map((l, j) => <li key={j} className="rounded-xl bg-black px-3.5 py-2.5 text-[13px] leading-6 text-white/85 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">{l}</li>)}
                      </ul>
                    </li>
                  ))}
                </ol>
              </Section>

              <Section title="SMS" icon="chat"
                aside={phone ? <Button as="a" href={`sms:${telOf(phone)}?&body=${encodeURIComponent(data.sms || "")}`} variant="ghost" size="sm" className="h-10">Envoyer</Button> : null}>
                <Field label="Texte" value={data.sms} multiline />
              </Section>

              <p className="px-1 text-[12px] leading-5 text-white/40">Relis et adapte avant d'envoyer : ces textes sont un point de départ, ta voix compte.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
