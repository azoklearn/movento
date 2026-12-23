// /connexion: sign in to the studio, on the same night-sky stage as the
// sign-up (AuthStage.jsx). Also exports the email and password fields shared
// with the onboarding's sign-up screen.
import React, { useEffect, useId, useState } from "react";
import { MotionConfig } from "framer-motion";
import { auth } from "./api.js";
import { ErrorNote, Input, Label, Spinner } from "./ui.jsx";
import AuthStage, { blueButton } from "./AuthStage.jsx";

const Eye = ({ off }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-[18px] w-[18px]">
    <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="m3 3 18 18" />}
  </svg>
);

export const PASSWORD_MIN = 8;

const param = (name) => {
  try { return new URLSearchParams(window.location.search).get(name) || ""; } catch { return ""; }
};

// Only a studio path, never another site.
export const safeNext = (next) => (/^\/(app|admin|studio)(\/|\?|$)/.test(String(next || "")) && !String(next).startsWith("//") ? String(next) : "/studio");

export function PasswordField({ value, onChange, autoComplete = "current-password", label = "Mot de passe", hint, ...rest }) {
  const [shown, setShown] = useState(false);
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block"><Label hint={hint}>{label}</Label></label>
      <div className="relative">
        <Input id={id} type={shown ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} className="h-12 pr-12 text-[16px] sm:text-[15px]" {...rest} />
        <button type="button" onClick={() => setShown((s) => !s)} aria-pressed={shown} aria-label={shown ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          title={shown ? "Masquer" : "Afficher"}
          className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-white/50 transition hover:text-white">
          <Eye off={shown} />
        </button>
      </div>
    </div>
  );
}

export function EmailField({ value, onChange, ...rest }) {
  const id = useId();
  return (
    <label htmlFor={id} className="block">
      <Label>Email</Label>
      <Input id={id} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="toi@exemple.fr" value={value} onChange={(e) => onChange(e.target.value)} className="h-12 text-[16px] sm:text-[15px]" {...rest} />
    </label>
  );
}

export default function Login() {
  const [email, setEmail] = useState(() => param("email"));
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [signedIn, setSignedIn] = useState("");
  const next = safeNext(param("next"));

  useEffect(() => {
    document.title = "Connexion au Studio — Movento";
    let live = true;
    auth("me").then((d) => { if (live && d?.email) setSignedIn(d.email); }).catch(() => {});
    return () => { live = false; };
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!email.trim()) return setError("Entre ton adresse email.");
    if (!password) return setError("Entre ton mot de passe.");
    setBusy(true);
    try {
      await auth("login", { email: email.trim(), password });
      window.location.assign(next);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <AuthStage>
        <h1 className="text-[clamp(1.9rem,4.2vw,2.5rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[#FAFAFA]">
          Content de <span className="text-white/55">te revoir.</span>
        </h1>
        <p className="mt-2.5 text-[14.5px] leading-6 text-white/65">Tes prospects, tes sites et tes messages t'attendent là où tu les as laissés.</p>

        {signedIn && (
          <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-white/[0.04] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] sm:flex-row sm:items-center sm:justify-between">
            <p className="min-w-0 text-[13px] leading-5 text-white/65">Tu es déjà connecté avec <span className="break-all font-semibold text-white">{signedIn}</span>.</p>
            <a href={next} className="inline-flex h-10 flex-none items-center justify-center rounded-full bg-white px-4 text-[13px] font-semibold text-black transition hover:bg-white/90">Ouvrir le studio</a>
          </div>
        )}

        <form onSubmit={submit} noValidate className="mt-7 flex flex-col gap-4">
          <EmailField value={email} onChange={setEmail} autoFocus={!email} required />
          <PasswordField value={password} onChange={setPassword} autoFocus={!!email} required />
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" disabled={busy} className={`${blueButton} mt-1`}>
            {busy && <Spinner className="border-white/25 border-t-white" />}Se connecter
          </button>
        </form>
        <p className="mt-5 text-center text-[13.5px] leading-6 text-white/60">
          Mot de passe oublié ? Écris-nous : <a href="mailto:movento.dev@gmail.com?subject=Mot%20de%20passe" className="text-white underline decoration-white/40 underline-offset-4">movento.dev@gmail.com</a>
        </p>
        <p className="mt-3 text-center text-[14px] text-white/55">
          Tu cherches tes prompts ?{" "}
          <a href="/account" className="inline-flex min-h-[40px] items-center font-semibold text-white underline decoration-white/40 underline-offset-4">Mon compte</a>
        </p>
      </AuthStage>
    </MotionConfig>
  );
}
