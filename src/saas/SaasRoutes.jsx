// The studio's pages, by path. Loaded on demand so the prompt gallery does not
// carry them. `saasPage(path)` returns the element for a path the studio owns,
// or null for every other path (the gallery and its pages keep them).
import React, { Suspense, lazy } from "react";

const StudioHome = lazy(() => import("./StudioHome.jsx"));
const Pricing = lazy(() => import("./Pricing.jsx"));
const Onboarding = lazy(() => import("./Onboarding.jsx"));
const Login = lazy(() => import("./Login.jsx"));
const AppShell = lazy(() => import("./AppShell.jsx"));

const Loading = () => <div className="grid min-h-screen place-items-center bg-black"><span className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-white/70" /></div>;

export function saasPage(path) {
  let page = null;
  // Movento Studio: a design from the catalogue, made for a business.
  if (path === "/studio" || path === "/studio/") page = <StudioHome />;
  else if (path === "/tarifs") page = <Pricing />;
  else if (path === "/onboarding") page = <Onboarding />;
  else if (path === "/connexion") page = <Login />;
  else if (path === "/app" || path.startsWith("/app/")) page = <AppShell path={path} />;
  return page ? <Suspense fallback={<Loading />}>{page}</Suspense> : null;
}
