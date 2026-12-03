// /connexion: sign in to the studio. Also exports the password field shared
// with the onboarding's sign-up screen.
import React, { useEffect, useId, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { auth } from "./api.js";
import { Button, Card, ErrorNote, Input, Label, Logo, Spinner } from "./ui.jsx";

export const PASSWORD_MIN = 8;

const param = (name) => {
  try { return new URLSearchParams(window.location.search).get(name) || ""; } catch { return ""; }
};

// Only a studio path, never another site.
export const safeNext = (next) => (/^\/app(\/|\?|$)/.test(String(next || "")) && !String(next).startsWith("//") ? String(next) : "/app");

export function PasswordField({ value, onChange, autoComplete = "current-password", label = "Mot de passe", hint, ...rest }) {
  const [shown, setShown] = useState(false);
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block"><Label hint={hint}>{label}</Label></label>
      <div className="relative">
        <Input id={id} type={shown ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} className="h-12 pr-[88px] text-[16px] sm:text-[15px]" {...rest} />
        <button type="button" onClick={() => setShown((s) => !s)} aria-pressed={shown} aria-label={shown ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          className="absolute right-1 top-1/2 inline-flex h-10 -translate-y-1/2 items-center rounded-full px-3 text-[12px] font-semibold text-white/60 transition hover:text-white">
          {shown ? "Masquer" : "Afficher"}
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
    document.title = "Connexion · movento.dev";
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
      <div className="flex min-h-[100dvh] flex-col overflow-x-clip bg-black font-sans text-white antialiased">
        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(194,91,245,0.14),transparent_70%)]" />
        <header className="relative z-10 mx-auto flex w-full max-w-[1100px] items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Logo />
          <a href="/onboarding" className="inline-flex min-h-[40px] items-center rounded-full px-3 text-[13px] font-semibold text-white/60 transition hover:text-white">Commencer</a>
        </header>

        <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-16 pt-6 sm:px-6">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="w-full max-w-[420px]">
            <h1 className="text-center text-[clamp(2rem,7vw,2.75rem)] font-semibold leading-[1.02] tracking-[-0.04em]">
              Connexion <span className="text-white/40">à ton studio.</span>
            </h1>
            <p className="mx-auto mt-3 max-w-[320px] text-center text-[14px] leading-6 text-white/55">Retrouve tes prospects, tes sites et tes messages là où tu les as laissés.</p>

            {signedIn && (
              <Card className="mt-7 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 text-[13px] leading-5 text-white/65">Tu es déjà connecté avec <span className="break-all font-semibold text-white">{signedIn}</span>.</p>
                <Button as="a" href={next} size="sm" className="h-10 flex-none">Ouvrir le studio</Button>
              </Card>
            )}

            <Card className="mt-7 p-5 sm:p-7">
              <form onSubmit={submit} noValidate className="flex flex-col gap-4">
                <EmailField value={email} onChange={setEmail} autoFocus={!email} required />
                <PasswordField value={password} onChange={setPassword} autoFocus={!!email} required />
                <ErrorNote>{error}</ErrorNote>
                <Button type="submit" size="lg" disabled={busy} className="mt-1 w-full">
                  {busy && <Spinner className="border-black/15 border-t-black/70" />}Se connecter
                </Button>
              </form>
              <p className="mt-5 text-center text-[13px] leading-5 text-white/45">
                Mot de passe oublié ? Écris-nous depuis la <a href="/account" className="font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline">page Contact</a>.
              </p>
            </Card>

            <p className="mt-6 text-center text-[14px] text-white/55">
              Pas encore de compte ?{" "}
              <a href="/onboarding" className="inline-flex min-h-[40px] items-center font-semibold text-white underline-offset-4 hover:underline">Commencer</a>
            </p>
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
