// The studio's pages, by path. Loaded on demand so the prompt gallery does not
// carry them. `saasPage(path)` returns the element for a path the studio owns,
// or null for every other path (the gallery and its pages keep them).
import React, { Suspense, lazy, useEffect, useState } from "react";
import { saas } from "./api.js";
import { STUDIO_SUBSCRIPTIONS_OPEN } from "../../shared/saas-config.js";

const StudioHome = lazy(() => import("./StudioHome.jsx"));
const Pricing = lazy(() => import("./Pricing.jsx"));
const Onboarding = lazy(() => import("./Onboarding.jsx"));
const Login = lazy(() => import("./Login.jsx"));
const AppShell = lazy(() => import("./AppShell.jsx"));

const Loading = () => <div className="grid min-h-screen place-items-center bg-black"><span className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-white/70" /></div>;

// The Studio is no longer sold (STUDIO_SUBSCRIPTIONS_OPEN): its pages open
// for an account with a running subscription; anyone else is taken to the
// prompts' offer.
function StudioGate({ children }) {
  const [open, setOpen] = useState(STUDIO_SUBSCRIPTIONS_OPEN);
  useEffect(() => {
    if (STUDIO_SUBSCRIPTIONS_OPEN) return undefined;
    let alive = true;
    saas("me")
      .then((me) => {
        if (!alive) return;
        if (me?.email && me.plan?.id && me.plan.id !== "free") setOpen(true);
        // Signed out: a subscriber signs in first, then comes back here.
        else if (!me?.email) window.location.replace(`/connexion?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        else window.location.replace("/pricing");
      })
      .catch(() => alive && setOpen(true)); // the page itself says what went wrong
    return () => { alive = false; };
  }, []);
  return open ? children : <Loading />;
}
function GoTo({ to }) {
  useEffect(() => { window.location.replace(to); }, [to]);
  return <Loading />;
}

export function saasPage(path) {
  let page = null;
  // Movento Studio: a design from the catalogue, made for a business.
  if (path === "/studio" || path === "/studio/") page = <StudioGate><StudioHome /></StudioGate>;
  else if (path === "/tarifs") page = STUDIO_SUBSCRIPTIONS_OPEN ? <Pricing /> : <GoTo to="/pricing" />;
  else if (path === "/onboarding") page = <Onboarding />;
  else if (path === "/connexion") page = <Login />;
  else if (path === "/app" || path.startsWith("/app/")) page = <StudioGate><AppShell path={path} /></StudioGate>;
  return page ? <Suspense fallback={<Loading />}>{page}</Suspense> : null;
}
