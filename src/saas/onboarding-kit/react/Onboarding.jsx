// Onboarding.jsx: the kit's step engine (window.obFlow) inside a React app (Vite, Next "use client", CRA).
//
// The kit is plain JavaScript: each file publishes one global on window (obFeel, obFx, obRuler,
// obLoader, obPack, obAvatar, then obFlow). Importing them for their side effect, in this order,
// is enough; no other dependency.
//
//   import Onboarding, { reactStep } from "./onboarding-kit/react/Onboarding.jsx";
//   import config from "./onboarding.config.js";          // a module-level object: stable across renders
//
//   <Onboarding config={config} onComplete={(answers) => save(answers)} onExit={() => navigate("/")} />
//
// Pass a config that keeps the same identity between renders (defined at module level, or wrapped in
// useMemo): a new object remounts the whole flow from its saved step.

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { createRoot } from "react-dom/client";

import "../components/ob-feel.css";
import "../components/ob-fx.css";
import "../components/ob-ruler.css";
import "../components/ob-loader.css";
import "../components/ob-pack.css";
import "../components/ob-avatar.css";
import "../flow/ob-flow.css";

import "../components/ob-feel.js";
import "../components/ob-fx.js";
import "../components/ob-ruler.js";
import "../components/ob-loader.js";
import "../components/ob-pack.js";
import "../components/ob-avatar.js";
import "../flow/ob-flow.js";

const HANDLERS = ["onStep", "onAnswer", "onComplete", "onExit"];

/**
 * The whole onboarding, mounted into one div.
 * Props: config (the obFlow config), the four handlers (they win over the same ones in config and may
 * change on every render), className and style for the host div.
 * Ref: { next(), back(), go(stepId), set(stepId, value), answers }.
 */
const Onboarding = forwardRef(function Onboarding({ config, className, style, ...props }, ref) {
  const root = useRef(null);
  const flow = useRef(null);
  // The latest handlers, read when the engine calls them: a new arrow function each render stays fine.
  const latest = useRef({});
  latest.current = props;

  useEffect(() => {
    if (!root.current || !window.obFlow) return undefined;
    const handlers = {};
    for (const name of HANDLERS) {
      handlers[name] = (...args) => (latest.current[name] ?? config?.[name])?.(...args);
    }
    flow.current = window.obFlow.mount(root.current, { ...config, ...handlers });
    // StrictMode mounts, destroys and mounts again in development: destroy() leaves nothing behind.
    return () => {
      flow.current?.destroy();
      flow.current = null;
    };
  }, [config]);

  useImperativeHandle(ref, () => ({
    next: () => flow.current?.next(),
    back: () => flow.current?.back(),
    go: (id) => flow.current?.go(id),
    set: (id, value) => flow.current?.set(id, value),
    get answers() {
      return flow.current?.answers ?? {};
    },
  }), []);

  return <div ref={root} className={className} style={style} />;
});

export default Onboarding;

/**
 * A `custom` step drawn with React, for a host's own sign-up, payment or 3D globe:
 *
 *   { id: "signup", chapter: "plan", type: "custom", title: "Crée ton compte",
 *     render: reactStep((ctx) => <AuthStage onDone={() => ctx.next()} />) }
 *
 * ctx = { answers, next(), back(), set(value), feel, fx, strings }.
 * The step gets its own React root, so context providers from the app (router, theme, query client)
 * don't reach it: wrap the element in the providers it needs.
 */
export function reactStep(render) {
  return (container, ctx) => {
    const step = createRoot(container);
    step.render(render(ctx));
    // Unmounted after the engine's own update, never in the middle of a React render.
    return () => queueMicrotask(() => step.unmount());
  };
}
