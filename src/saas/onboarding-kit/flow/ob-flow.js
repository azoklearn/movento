// ob-flow.js: window.obFlow, a config-driven onboarding step engine.
//
// One plain script (no module, no dependency). It builds an app-like, dark onboarding from a list of
// steps: typed titles, chapter cuts, answers that fly into a conversation, a ruler, a particle loader,
// a fingerprint to hold, a slide to confirm, a booster pack to open. It plays on the kit's components
// when they are on the page and degrades to plain, still usable screens when one is missing:
//   window.obFeel (haptics + sounds), window.obFx (typing, rolls, flights, blooms, slide),
//   window.obRuler, window.obLoader, window.obPack.
//
//   const flow = obFlow.mount(rootElement, {
//     brand: { name, logo }, theme: { bg, surface, text, dim, accent, accentInk, radius, font, fontDisplay },
//     locale: "fr" | "en", strings: { … }, storagePrefix: "ob", resume: true, sound: true, haptics: true,
//     chapters: [{ id, label }], steps: [{ id, chapter, type, lead?, title, body?, when? , … }],
//     initialState: { step: "step-id", answers: {} }, // takes precedence over saved progress
//     onStep(step, answers), onAnswer(stepId, value, answers), onComplete(answers), onExit(answers),
//   });
//   flow.next(); flow.back(); flow.go(stepId); flow.answers; flow.set(stepId, value); flow.destroy();
//
// Step types: choice, multi, text, ruler, info, loader, hold, slide, reveal, custom (see the README).
// Every rule of ob-flow.css sits under the root's class .obf; nothing global is left once destroyed.
(() => {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined" || window.obFlow) return;

  /** The cut between two chapters: the old screen blurs out this long, then a hard cut. */
  const CUT_MS = 120;
  /** The controls start to rise in this soon after the title's last letter starts, 26 ms apart:
   *  the options are there while the title finishes, never after a wait. */
  const GAP = 60;
  const STAGGER = 26;
  const RISE_MS = 260;
  /** How long a lead and a title may take to type, at most: a glance, not a read-along. */
  const LEAD_MS = 240;
  const TITLE_MS = 480;
  /** The controls rise this long after the title starts typing, while it types. */
  const UNDER_TITLE = 160;
  /** A tap this soon after a screen came in was aimed at the screen before (a double tap). */
  const GUARD_MS = 350;
  const EASE = "cubic-bezier(.2,.8,.2,1)";
  const EASE_IN = "cubic-bezier(.4,0,1,1)";
  /** A lead-in longer than this reads as a note: it is set smaller. */
  const NOTE_CHARS = 44;
  const TALK = new Set(["choice", "multi", "text"]);
  const NEEDS = new Set(["choice", "multi", "text", "ruler", "hold", "slide"]);
  const TYPES = new Set(["choice", "multi", "text", "ruler", "info", "loader", "hold", "slide", "reveal", "custom"]);
  const MODES = ["sphere", "scatter", "meridians", "ring", "constellation"];
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PLACEHOLDER = /\{([A-Za-z0-9_.-]+)\}/g;

  const STRINGS = {
    fr: {
      continue: "Continuer",
      back: "Retour",
      skip: "Passer",
      quit: "Quitter",
      send: "Valider",
      soundOn: "Activer le son",
      soundOff: "Couper le son",
      hapticsOn: "Activer les vibrations",
      hapticsOff: "Couper les vibrations",
      chapters: "Étapes",
      holdHint: "Maintiens ton doigt sur l'empreinte",
      holding: "Garde le doigt…",
      held: "C'est signé.",
      slideHint: "Glisse pour confirmer",
      slideDone: "C'est noté.",
      tapToOpen: "Touche le paquet pour l'ouvrir",
      open: "Ouvrir",
      edition: "1 carte · édition 1",
      required: "Réponds pour continuer.",
      emailInvalid: "Cette adresse e-mail ne semble pas valide.",
      numberInvalid: "Écris un nombre.",
      tooMany: "{max} choix au plus.",
      loading: "Préparation en cours…",
      ready: "C'est prêt.",
    },
    en: {
      continue: "Continue",
      back: "Back",
      skip: "Skip",
      quit: "Quit",
      send: "Send",
      soundOn: "Turn sound on",
      soundOff: "Turn sound off",
      hapticsOn: "Turn vibrations on",
      hapticsOff: "Turn vibrations off",
      chapters: "Steps",
      holdHint: "Hold your finger on the print",
      holding: "Keep holding…",
      held: "Signed.",
      slideHint: "Slide to confirm",
      slideDone: "Locked in.",
      tapToOpen: "Tap the pack to open it",
      open: "Open",
      edition: "1 card · edition 1",
      required: "Answer to continue.",
      emailInvalid: "This e-mail address doesn't look right.",
      numberInvalid: "Type a number.",
      tooMany: "{max} choices at most.",
      loading: "Getting it ready…",
      ready: "It's ready.",
    },
  };

  // Built-in option icons (24 × 24, drawn with the current colour).
  const ICONS = {
    spark: '<path d="M12 2.8c.6 4.6 2.9 6.9 7.5 7.5-4.6.6-6.9 2.9-7.5 7.5-.6-4.6-2.9-6.9-7.5-7.5 4.6-.6 6.9-2.9 7.5-7.5z"/><path d="M19 16.2c.25 1.6 1 2.35 2.5 2.5-1.5.15-2.25.9-2.5 2.5-.25-1.6-1-2.35-2.5-2.5 1.5-.15 2.25-.9 2.5-2.5z"/>',
    coins: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6"/><path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18.5 14.8c1.7.8 2.8 2.5 3 5.2"/>',
    rocket: '<path d="M9.2 14.8l-2-2C8.6 7.4 12.8 3.6 20.4 3.6c0 7.6-3.8 11.8-9.2 13.2z"/><path d="M7.2 12.8H3.6l2.6-4.2h4.4"/><path d="M11.2 16.8v3.6l4.2-2.6v-4.4"/><path d="M5.4 16.4c-1.5 1-1.9 4-1.9 4s3-.4 4-1.9"/><circle cx="15" cy="9" r="1.4"/>',
    heart: '<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.2 3.8 4 7.1 4c2 0 3.6 1.1 4.9 3 1.3-1.9 2.9-3 4.9-3 3.3 0 5.5 3.2 4.3 6.7C19.5 15.4 12 20 12 20z"/>',
    star: '<path d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1.03 6L12 17l-5.38 2.85 1.03-6L3.3 9.6l6-.9z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5l-4.6-4.6"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 13h18"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8"/><path d="M12 8v12"/><path d="M12 8H8.5a2.25 2.25 0 1 1 0-4.5C11 3.5 12 8 12 8z"/><path d="M12 8h3.5a2.25 2.25 0 1 0 0-4.5C13 3.5 12 8 12 8z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
    zap: '<path d="M13 2.5L4 14h7l-1 7.5L19 10h-7l1-7.5z"/>',
    arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  };
  const UI = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    soundOn: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    soundOff: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5"/><path d="M21 9.5l-5 5"/>',
    haptics: '<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.5 9v6"/><path d="M19.5 9v6"/><path d="M1.8 10.5v3"/><path d="M22.2 10.5v3"/>',
    hapticsOff: '<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M3 3l18 18"/>',
    quit: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    send: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  };
  const svg = (paths, cls = "obf-ico") =>
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;

  const motion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const fine = window.matchMedia ? window.matchMedia("(pointer: fine)") : { matches: true };
  const reduced = () => Boolean(motion.matches);
  const feel = () => window.obFeel ?? null;
  const fx = () => window.obFx ?? null;
  const report = (error) => {
    try {
      window.reportError(error);
    } catch {
      console.error(error);
    }
  };
  /** Calls a function, reports what it throws and goes on. */
  const guard = (fn, ...args) => {
    try {
      return fn(...args);
    } catch (error) {
      report(error);
      return undefined;
    }
  };
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const button = (className, label) => {
    const el = make("button", className);
    el.type = "button";
    if (label != null) el.setAttribute("aria-label", label);
    return el;
  };
  const esc = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const isSVG = (value) => typeof value === "string" && /^\s*<svg[\s>]/i.test(value);
  /** One answer, copied so a host can never change ours by accident. */
  const copyOf = (value) => {
    if (value == null || typeof value !== "object") return value;
    try {
      return structuredClone(value);
    } catch {
      return Array.isArray(value) ? [...value] : { ...value };
    }
  };

  // ---- the fingerprint: ~23 broken ridges looping round a core, lit from the finger ----------------
  const P = { w: 100, h: 128, cx: 50, cy: 64, rx: 44, ry: 60, core: { x: 50, y: 70 } };
  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const arcGap = (a, b) => {
    const d = Math.abs(a - b) % (2 * Math.PI);
    return d > Math.PI ? 2 * Math.PI - d : d;
  };
  let ridgePaths = "";
  function ridges() {
    if (ridgePaths) return ridgePaths;
    const r = seeded(11);
    const tilt = (-9 * Math.PI) / 180;
    const out = [];
    for (let i = 0; i < 23; i++) {
      const base = 2.2 + i * 2.85;
      const cy = P.core.y - i * 0.55;
      const phi = r() * 6.283;
      const psi = r() * 6.283;
      const gaps = [];
      const n = i < 2 ? 1 : r() < 0.4 ? 2 : 1;
      for (let g = 0; g < n; g++) gaps.push({ at: r() * 6.283, w: 0.1 + r() * (i < 5 ? 0.8 : 0.32) });
      let d = "";
      let pen = false;
      for (let k = 0; k <= 120; k++) {
        const t = (k / 120) * 2 * Math.PI;
        if (gaps.some((g) => arcGap(t, g.at) < g.w / 2)) {
          pen = false;
          continue;
        }
        const rr = base * (1 + 0.04 * Math.sin(2 * t + phi) + 0.022 * Math.sin(5 * t + psi));
        const x0 = Math.cos(t) * rr * 0.86;
        const y0 = Math.sin(t) * rr * 1.1;
        const x = P.core.x + x0 * Math.cos(tilt) - y0 * Math.sin(tilt);
        const y = cy + x0 * Math.sin(tilt) + y0 * Math.cos(tilt);
        d += `${pen ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
        pen = true;
      }
      out.push(`<path d="${d}"/>`);
    }
    ridgePaths = out.join("");
    return ridgePaths;
  }
  function blob(seed) {
    const r = seeded(seed);
    const a = r() * 6.283;
    const b = r() * 6.283;
    const c = r() * 6.283;
    let d = "";
    for (let k = 0; k < 56; k++) {
      const t = (k / 56) * 2 * Math.PI;
      const rr = 1 + 0.07 * Math.sin(3 * t + a) + 0.05 * Math.sin(7 * t + b) + 0.035 * Math.sin(13 * t + c) + (r() - 0.5) * 0.05;
      d += `${k ? "L" : "M"}${(Math.cos(t) * rr).toFixed(3)} ${(Math.sin(t) * rr).toFixed(3)}`;
    }
    return `${d}Z`;
  }
  let prints = 0;
  function printSVG() {
    const n = ++prints;
    return `<svg class="obf-print-svg" viewBox="0 0 ${P.w} ${P.h}" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="obf-pe${n}" cx="50%" cy="50%" r="50%"><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="obf-pf${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="${P.w}" height="${P.h}"><ellipse cx="${P.cx}" cy="${P.cy}" rx="${P.rx}" ry="${P.ry}" fill="url(#obf-pe${n})"/></mask>
    <mask id="obf-pl${n}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${P.w + 40}" height="${P.h + 40}">
      <g class="obf-print-spot" transform="translate(${P.core.x} ${P.core.y}) scale(0)"><path d="${blob(5)}" fill="#fff" fill-opacity=".4" transform="scale(1.14)"/><path d="${blob(9)}" fill="#fff"/></g>
    </mask>
    <g id="obf-pr${n}" fill="none" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${ridges()}</g>
  </defs>
  <g mask="url(#obf-pf${n})">
    <use href="#obf-pr${n}" class="obf-print-base"/>
    <use href="#obf-pr${n}" class="obf-print-lit" mask="url(#obf-pl${n})"/>
  </g>
</svg>`;
  }

  // ---- see-through copies that blur out in place (the cut, a question leaving) ----------------------
  const SVG_RESOURCE = "linearGradient, radialGradient, clipPath, mask, pattern, filter, symbol, marker";
  let clones = 0;
  /** A deep copy for a ghost: no second id, form name or label link in the page; SVG resources renamed. */
  function cleanClone(node) {
    const copy = node.cloneNode(true);
    clones += 1;
    const renamed = new Map();
    for (const el of [copy, ...copy.querySelectorAll("[id], [name], [for]")]) {
      const id = el.getAttribute("id");
      if (id && el.closest?.("svg") && (el.closest("defs") || el.matches(SVG_RESOURCE))) {
        const fresh = `${id}-g${clones}`;
        el.setAttribute("id", fresh);
        renamed.set(id, fresh);
      } else el.removeAttribute("id");
      el.removeAttribute("name");
      el.removeAttribute("for");
    }
    if (renamed.size) {
      const swap = (value) => value.replace(/url\(\s*(['"]?)#([^'")\s]+)\1\s*\)/g, (all, q, id) => (renamed.has(id) ? `url(#${renamed.get(id)})` : all));
      for (const el of copy.querySelectorAll("svg *")) {
        for (const attr of [...el.attributes]) {
          if (attr.value.includes("url(")) el.setAttribute(attr.name, swap(attr.value));
          else if (attr.localName === "href" && attr.value.startsWith("#") && renamed.has(attr.value.slice(1))) el.setAttributeNS(attr.namespaceURI, attr.name, `#${renamed.get(attr.value.slice(1))}`);
        }
      }
    }
    return copy;
  }
  /** A copy of el, fixed where el is, that blurs and fades out, then goes. el itself can go at once. */
  function ghost(el, { ms = CUT_MS, blur = 10, dy = 0 } = {}) {
    if (!el || el.hidden || !el.isConnected || reduced()) return null;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || box.bottom <= 0 || box.top >= window.innerHeight) return null;
    const copy = cleanClone(el);
    copy.classList.add("obf-ghost");
    copy.setAttribute("aria-hidden", "true");
    copy.inert = true;
    copy.style.cssText += `;position:fixed;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;margin:0;z-index:40;pointer-events:none;transform:none`;
    el.after(copy);
    const drop = () => copy.remove();
    try {
      const out = copy.animate(
        [
          { opacity: 1, filter: "blur(0px)", transform: "none" },
          { opacity: 0, filter: `blur(${blur}px)`, transform: `translateY(${dy}px)` },
        ],
        { duration: ms, easing: EASE_IN, fill: "forwards" },
      );
      out.finished.then(drop, drop);
    } catch {
      drop();
    }
    setTimeout(drop, ms + 500);
    return copy;
  }

  // ---- the engine ----------------------------------------------------------------------------------
  const instances = new WeakMap();
  let mounts = 0;

  function mount(root, options) {
    if (!(root instanceof HTMLElement)) throw new TypeError("obFlow.mount(root, options): root must be an element");
    instances.get(root)?.destroy();
    const o = options && typeof options === "object" ? options : {};
    const uid = ++mounts;
    const lang = String(o.locale ?? "fr").toLowerCase().startsWith("en") ? "en" : "fr";
    const numberLocale = lang === "en" ? "en-US" : "fr-FR";
    const S = Object.freeze({ ...STRINGS[lang], ...(o.strings && typeof o.strings === "object" ? o.strings : {}) });
    const prefix = typeof o.storagePrefix === "string" && o.storagePrefix.trim() ? o.storagePrefix.trim() : "ob";
    const KEY = `${prefix}-flow`;
    // The visitor's own choices, under the same keys as obFeel's: "<prefix>-sound", "<prefix>-haptics".
    const prefKey = (name) => `${prefix}-${name}`;
    const resumable = o.resume !== false;
    const brand = o.brand && typeof o.brand === "object" ? o.brand : {};

    // The steps: an id, a known type. Anything else is reported and left out.
    const steps = [];
    const byId = new Map();
    for (const step of Array.isArray(o.steps) ? o.steps : []) {
      if (!step || typeof step !== "object" || typeof step.id !== "string" || !step.id) {
        console.warn("obFlow: a step without an id was left out", step);
        continue;
      }
      if (byId.has(step.id)) {
        console.warn(`obFlow: a second step "${step.id}" was left out`);
        continue;
      }
      if (!TYPES.has(step.type)) console.warn(`obFlow: step "${step.id}" has an unknown type "${step.type}"; it is shown as info`);
      steps.push(step);
      byId.set(step.id, step);
    }
    const typeOf = (step) => (TYPES.has(step?.type) ? step.type : "info");
    const chapters = (Array.isArray(o.chapters) ? o.chapters : []).filter((c) => c && typeof c.id === "string");

    // ---- state ----
    let answers = {};
    const skipped = new Set();
    let alive = true;
    let completed = false;
    /** Bumped on every screen change: a late step of an older animation sees it and stops. */
    let token = 0;
    let screen = null;
    let busy = false;
    let cutTimer = 0;
    let bloomed = false;
    let bloomSafety = 0;
    let chimedAt = -Infinity;
    let pickedAt = -Infinity;
    const opened = new Set();
    const globalTimers = new Set();
    const later = (fn, ms, set = screen?.timers ?? globalTimers) => {
      const t = setTimeout(() => {
        set.delete(t);
        if (alive) guard(fn);
      }, Math.max(0, ms || 0));
      set.add(t);
      return t;
    };
    const wait = (ms) => new Promise((resolve) => later(resolve, ms));

    // ---- storage ----
    const read = (key) => {
      try {
        return JSON.parse(localStorage.getItem(key) || "null");
      } catch {
        return null;
      }
    };
    const write = (key, value) => {
      try {
        if (value == null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(value));
      } catch {}
    };
    /** "on" / "off" once the visitor chose, else null (the config's default applies). */
    const pref = (name) => {
      try {
        const v = localStorage.getItem(prefKey(name));
        return v === "on" ? true : v === "off" ? false : null;
      } catch {
        return null;
      }
    };
    const setPref = (name, on) => {
      try {
        localStorage.setItem(prefKey(name), on ? "on" : "off");
      } catch {}
    };

    // ---- handlers ----
    const fire = (name, ...args) => {
      if (typeof o[name] !== "function") return undefined;
      return guard(() => o[name](...args));
    };
    const snapshot = () => {
      const out = {};
      for (const [key, value] of Object.entries(answers)) out[key] = copyOf(value);
      return out;
    };

    // ---- what a step shows: strings or (answers) => string, with {stepId} placeholders ----------------
    function labelOf(step, value, depth) {
      const option = (Array.isArray(step.options) ? step.options : []).find((opt) => opt && opt.id === value);
      return option ? fill(option.label, depth + 1).text : String(value ?? "");
    }
    /** An answer as words: the option's label, the labels joined, the ruler's figure, the text typed. */
    function display(key, depth = 0) {
      if (depth > 4 || !Object.hasOwn(answers, key)) return "";
      const value = answers[key];
      const step = byId.get(key);
      if (value == null || value === "" || typeof value === "boolean") return "";
      if (!step) return typeof value === "object" ? "" : String(value);
      const type = typeOf(step);
      if (type === "choice") return labelOf(step, value, depth);
      if (type === "multi") return (Array.isArray(value) ? value : [value]).map((v) => labelOf(step, v, depth)).join(", ");
      if (type === "ruler") return rulerWords(step, value);
      return typeof value === "object" ? "" : String(value);
    }
    /**
     * Fills {key} with the answer's words. A key with no answer yet is taken out with its comma
     * ("{name}, on y est presque" → "On y est presque"); a key that is no step and no answer stays.
     * Answers the text and where the filled words are (they show in the accent).
     */
    function fill(template, depth = 0) {
      let t = String(template ?? "");
      const values = new Map();
      for (const m of t.matchAll(PLACEHOLDER)) {
        const key = m[1];
        if (values.has(key)) continue;
        if (!byId.has(key) && !Object.hasOwn(answers, key)) continue;
        values.set(key, display(key, depth));
      }
      let startGone = false;
      for (const [key, value] of values) {
        if (value) continue;
        const k = escapeRe(key);
        t = t.replace(new RegExp(`^\\s*\\{${k}\\}\\s*[,:]?\\s*`), () => {
          startGone = true;
          return "";
        });
        t = t.replace(new RegExp(`\\s*,\\s*\\{${k}\\}`, "g"), "").replace(new RegExp(`\\{${k}\\}\\s*,\\s*`, "g"), "").replace(new RegExp(`\\{${k}\\}`, "g"), "");
      }
      t = t.replace(/ {2,}/g, " ").trim();
      if (startGone && t) t = t.charAt(0).toLocaleUpperCase(numberLocale) + t.slice(1);
      let out = "";
      let last = 0;
      const ranges = [];
      for (const m of t.matchAll(PLACEHOLDER)) {
        if (!values.has(m[1])) continue;
        const value = values.get(m[1]);
        out += t.slice(last, m.index);
        ranges.push([out.length, out.length + value.length]);
        out += value;
        last = m.index + m[0].length;
      }
      out += t.slice(last);
      return { text: out, ranges };
    }
    /** A step's field as a line: { text, ranges }. A function gets a copy of the answers. */
    function line(value) {
      if (typeof value === "function") {
        const got = guard(value, snapshot());
        return fill(got == null ? "" : String(got));
      }
      return fill(value);
    }
    const text = (value) => line(value).text;

    // ---- numbers ----
    const numberFormat = new Intl.NumberFormat(numberLocale);
    /** The figure with its unit, as words: "2 700 €", "6 h". */
    const rulerWords = (step, value) => rulerText(step, value) + (step.unit ? `\u00a0${step.unit}` : "");
    function rulerText(step, value) {
      if (typeof step.format === "function") {
        const got = guard(step.format, value);
        if (got != null) return String(got);
      }
      return numberFormat.format(value);
    }

    // ---- visibility and order ----
    const visible = (step) => {
      if (typeof step.when !== "function") return true;
      try {
        return Boolean(step.when(snapshot()));
      } catch (error) {
        report(error);
        return true;
      }
    };
    const nextIndex = (from) => {
      for (let i = from + 1; i < steps.length; i++) if (visible(steps[i])) return i;
      return -1;
    };
    /** The step before: a loader is one way, it is never shown again going back. */
    const prevIndex = (from) => {
      for (let i = from - 1; i >= 0; i--) if (typeOf(steps[i]) !== "loader" && visible(steps[i])) return i;
      return -1;
    };
    const answered = (step) => Object.hasOwn(answers, step.id) || skipped.has(step.id);

    // ---- the root ------------------------------------------------------------------------------------
    const before = {
      className: root.getAttribute("class"),
      style: root.getAttribute("style"),
      children: [...root.childNodes],
      lang: root.getAttribute("lang"),
    };
    const html = document.documentElement;
    const htmlBefore = { background: html.style.backgroundColor, overflow: html.style.overflow };
    root.replaceChildren();
    root.classList.add("obf");
    if (!before.lang) root.setAttribute("lang", lang);
    const THEME = { bg: "--ob-bg", surface: "--ob-surface", text: "--ob-text", dim: "--ob-dim", accent: "--ob-accent", accentInk: "--ob-accent-ink", radius: "--ob-radius", font: "--ob-font", fontDisplay: "--ob-font-display" };
    const theme = o.theme && typeof o.theme === "object" ? o.theme : {};
    for (const [key, prop] of Object.entries(THEME)) {
      let value = theme[key];
      if (value == null || value === "") continue;
      if (typeof value === "number") value = key === "radius" ? `${value}px` : String(value);
      root.style.setProperty(prop, String(value));
    }

    const glow = make("div", "obf-glow");
    glow.setAttribute("aria-hidden", "true");
    const fade = make("div", "obf-fade");
    fade.setAttribute("aria-hidden", "true");

    // The header: the brand, the sound, the vibrations (only where the device can vibrate), the way out.
    const bar = make("header", "obf-bar");
    const brandEl = make("span", "obf-brand");
    if (brand.logo && typeof brand.logo === "string") {
      if (isSVG(brand.logo)) {
        brandEl.innerHTML = brand.logo;
        const mark = brandEl.querySelector("svg");
        mark?.setAttribute("aria-hidden", "true");
        mark?.setAttribute("focusable", "false");
        mark?.classList.add("obf-logo");
      } else {
        const img = make("img", "obf-logo");
        img.src = brand.logo;
        img.alt = "";
        img.decoding = "async";
        brandEl.append(img);
      }
      if (brand.name) brandEl.append(make("span", "obf-sr", String(brand.name)));
    } else if (brand.name) {
      brandEl.append(make("span", "obf-brand-name", String(brand.name)));
    }
    const end = make("div", "obf-bar-end");
    const soundBtn = button("obf-round obf-sound");
    const hapticsBtn = button("obf-round obf-haptics");
    const quitBtn = button("obf-round obf-quit", S.quit);
    quitBtn.innerHTML = svg(UI.quit);
    quitBtn.title = S.quit;
    end.append(soundBtn, hapticsBtn, quitBtn);
    bar.append(brandEl, end);

    const main = make("div", "obf-main");
    const nav = make("div", "obf-nav");
    const backBtn = button("obf-back", S.back);
    backBtn.innerHTML = svg(UI.back);
    backBtn.title = S.back;
    const chipsEl = make("ol", "obf-chips");
    chipsEl.setAttribute("aria-label", S.chapters);
    for (const chapter of chapters) {
      const li = make("li", "obf-chip");
      li.dataset.chapter = chapter.id;
      li.dataset.state = "next";
      const tick = make("span", "obf-chip-tick");
      tick.innerHTML = svg(UI.check);
      li.append(tick, make("span", "obf-chip-label", String(chapter.label ?? chapter.id)));
      chipsEl.append(li);
    }
    chipsEl.hidden = !chapters.length;
    nav.append(backBtn, chipsEl);
    const stage = make("div", "obf-stage");
    const history = make("ol", "obf-history");
    history.hidden = true;
    stage.append(history);
    main.append(nav, stage);
    const live = make("p", "obf-sr");
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    root.append(glow, fade, bar, main, live);

    // ---- sound: one AudioContext, one volume; obFeel plays through it ----------------------------------
    const audio = (() => {
      let ctx = null;
      let master = null;
      let muted = !(pref("sound") ?? o.sound !== false);
      let held = null;
      const running = () => (!muted && ctx && ctx.state === "running" ? ctx : null);
      const unlock = (event) => {
        if (muted || !alive) return;
        // On a touch screen pointerdown may not start sound; the end of the tap may.
        if (event?.type === "pointerdown" && event.pointerType && event.pointerType !== "mouse") return;
        try {
          if (!ctx) {
            const Ctx = window.AudioContext ?? window.webkitAudioContext;
            if (!Ctx) return;
            ctx = new Ctx();
            master = ctx.createGain();
            master.connect(ctx.destination);
            guard(() => feel()?.setAudio?.(running, master));
          }
          if (ctx.state === "suspended") ctx.resume().catch(() => {});
        } catch {}
      };
      const level = (on) => {
        if (!ctx || !master) return;
        try {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.012);
        } catch {}
      };
      const note = (freq, { at = 0, length = 0.12, type = "triangle", gain = 0.07, to = 0 } = {}) => {
        const c = running();
        if (!c || document.hidden) return;
        const t = c.currentTime + at;
        const osc = c.createOscillator();
        const amp = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (to) osc.frequency.exponentialRampToValueAtTime(to, t + length);
        amp.gain.setValueAtTime(0.0001, t);
        amp.gain.exponentialRampToValueAtTime(gain, t + 0.008);
        amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
        osc.connect(amp).connect(master ?? c.destination);
        osc.start(t);
        osc.stop(t + length + 0.02);
      };
      const tunes = {
        // An answer picked: two quick soft notes, the sound heard most.
        pick: () => (note(523, { length: 0.06, type: "square", gain: 0.018 }), note(784, { at: 0.05, length: 0.09, type: "square", gain: 0.018 })),
        // A new chapter (no sound between two screens of the same chapter).
        chapter: () => (note(392, { length: 0.08, gain: 0.032 }), note(587, { at: 0.07, length: 0.14, gain: 0.032 })),
        back: () => (note(440, { length: 0.08, gain: 0.05 }), note(330, { at: 0.07, length: 0.12, gain: 0.05 })),
        error: () => (note(196, { length: 0.14, type: "sawtooth", gain: 0.035 }), note(147, { at: 0.11, length: 0.2, type: "sawtooth", gain: 0.035 })),
      };
      const play = (name) => {
        if (!Object.hasOwn(tunes, name)) return;
        const at = performance.now();
        // The answer's own sound already says it.
        if (name === "chapter" && (at - pickedAt < 150 || at - chimedAt < 900)) return;
        if (name === "pick") pickedAt = at;
        if (!muted && ctx?.state === "suspended" && !document.hidden) {
          ctx.resume().then(
            () => performance.now() - at < 250 && tunes[name](),
            () => {},
          );
          return;
        }
        tunes[name]();
      };
      // The signature: a tone that climbs while the finger stays down.
      const hold = {
        start() {
          const c = running();
          if (!c || held || document.hidden) return;
          const osc = c.createOscillator();
          const amp = c.createGain();
          osc.type = "triangle";
          osc.frequency.value = 220;
          amp.gain.setValueAtTime(0.0001, c.currentTime);
          amp.gain.exponentialRampToValueAtTime(0.045, c.currentTime + 0.06);
          osc.connect(amp).connect(master ?? c.destination);
          osc.start();
          held = { osc, amp };
        },
        at(p) {
          if (held && ctx) held.osc.frequency.setTargetAtTime(220 + p * 440, ctx.currentTime, 0.03);
        },
        stop() {
          if (!held || !ctx) return;
          const { osc, amp } = held;
          held = null;
          try {
            amp.gain.cancelScheduledValues(ctx.currentTime);
            amp.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
            osc.stop(ctx.currentTime + 0.15);
          } catch {}
        },
      };
      return {
        unlock,
        play,
        hold,
        running,
        get muted() {
          return muted;
        },
        setMuted(next) {
          muted = Boolean(next);
          if (muted) hold.stop();
          else unlock();
          level(!muted);
        },
        close() {
          hold.stop();
          try {
            ctx?.close();
          } catch {}
          ctx = null;
          master = null;
        },
      };
    })();
    guard(() => feel()?.configure?.({ storagePrefix: prefix }));
    guard(() => feel()?.setAudio?.(audio.running));
    const sfx = (name, opts) => guard(() => feel()?.sfx?.(name, opts));
    // Vibrations: the visitor's choice (kept by obFeel too), else the config's default.
    let buzz = pref("haptics") ?? o.haptics !== false;
    // Before the visitor's first tap (a screen resumed on the loader), the browser refuses vibrations.
    const activated = () => navigator.userActivation?.hasBeenActive ?? true;
    const haptic = (kind) => (buzz && activated() ? guard(() => feel()?.haptic?.(kind)) : false);
    const chime = () => {
      chimedAt = performance.now();
      sfx("chime");
    };
    const armTap = (el) => {
      if (!buzz || !el || (el instanceof HTMLButtonElement && el.type !== "button")) return;
      guard(() => feel()?.armTap?.(el));
    };

    function paintSound() {
      soundBtn.innerHTML = svg(audio.muted ? UI.soundOff : UI.soundOn);
      soundBtn.setAttribute("aria-pressed", String(!audio.muted));
      const label = audio.muted ? S.soundOn : S.soundOff;
      soundBtn.setAttribute("aria-label", label);
      soundBtn.title = label;
      armTap(soundBtn);
    }
    soundBtn.addEventListener("click", () => {
      audio.setMuted(!audio.muted);
      if (typeof feel()?.setSound === "function") guard(() => feel().setSound(!audio.muted));
      else setPref("sound", !audio.muted);
      if (!audio.muted) later(() => audio.play("pick"), 60, globalTimers);
      paintSound();
    });
    // Vibrations: only where the device can vibrate. The visitor's own choice wins over the default.
    const canVibrate = Boolean(feel()?.supported?.any ?? (feel()?.supported?.vibrate || feel()?.supported?.iosSwitch));
    function paintHaptics() {
      hapticsBtn.innerHTML = svg(buzz ? UI.haptics : UI.hapticsOff);
      hapticsBtn.setAttribute("aria-pressed", String(buzz));
      const label = buzz ? S.hapticsOff : S.hapticsOn;
      hapticsBtn.setAttribute("aria-label", label);
      hapticsBtn.title = label;
      armTap(hapticsBtn);
    }
    hapticsBtn.hidden = !canVibrate;
    hapticsBtn.addEventListener("click", () => {
      buzz = !buzz;
      // obFeel keeps the choice under "<prefix>-haptics" (and stops a vibration still playing).
      if (typeof feel()?.setHaptics === "function") guard(() => feel().setHaptics(buzz));
      else setPref("haptics", buzz);
      paintHaptics();
      if (buzz) haptic("tap");
    });
    quitBtn.addEventListener("click", () => fire("onExit", snapshot()));
    backBtn.addEventListener("click", () => back());
    paintSound();
    paintHaptics();

    // ---- the first name (or any filled answer) in the accent, while it types and once plain ------------
    /** The glyphs of a line being typed (obFx's run) that belong to filled words take the accent. */
    function markRun(el, ranges) {
      const run = el?.querySelector(":scope > .obfx-run");
      if (!run || !ranges?.length) return;
      const owners = [];
      for (const node of run.childNodes) {
        // A <br> stands for the line's "\n".
        const length = node.nodeName === "BR" ? 1 : node.textContent.length;
        for (let i = 0; i < length; i++) owners.push(node.nodeType === 1 && node.nodeName !== "BR" ? node : null);
      }
      for (const [from, to] of ranges) for (let i = from; i < to; i++) owners[i]?.classList.add("obf-fill");
    }
    /** Wraps the filled words of a plain line in span.obf-fill. */
    function markPlain(el, ranges) {
      if (!el || !ranges?.length || el.querySelector(".obfx-run, .obf-fill")) return;
      const pieces = [];
      let at = 0;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.nodeType === 1) {
          if (node.tagName === "BR") at += 1;
          continue;
        }
        pieces.push({ node, from: at, to: at + node.data.length });
        at += node.data.length;
      }
      for (const { node, from, to } of pieces) {
        const cuts = [];
        for (const [a, b] of ranges) {
          const s = Math.max(a, from);
          const e = Math.min(b, to);
          if (s < e) cuts.push([s - from, e - from]);
        }
        if (!cuts.length) continue;
        const parts = [];
        let last = 0;
        for (const [s, e] of cuts) {
          if (s > last) parts.push(node.data.slice(last, s));
          parts.push(make("span", "obf-fill", node.data.slice(s, e)));
          last = e;
        }
        if (last < node.data.length) parts.push(node.data.slice(last));
        node.replaceWith(...parts);
      }
    }
    const lines = new WeakMap();
    function writeLine(el, value) {
      lines.set(el, value);
      el.textContent = value.text;
      markPlain(el, value.ranges);
    }
    function typeLine(el, value, pace) {
      const f = fx();
      if (!f || reduced()) {
        writeLine(el, value);
        return Promise.resolve(true);
      }
      lines.set(el, value);
      const done = f.typeIn(el, value.text, pace);
      markRun(el, value.ranges);
      return done.then((finished) => {
        if (finished) markPlain(el, value.ranges);
        return finished;
      });
    }

    // ---- the intro: the lead then the title type in, the controls rise ~300 ms after the last glyph ----
    const running = new WeakMap();
    function typedOf(section) {
      const head = section.querySelector(":scope > .obf-head");
      if (!head) return [];
      return [head.querySelector(":scope > .obf-lead"), head.querySelector(":scope > .obf-title")].filter((el) => el && lines.get(el)?.text);
    }
    function controlsOf(section) {
      const head = section.querySelector(":scope > .obf-head");
      const inHead = head ? [...head.children].filter((el) => !el.matches(".obf-title, .obf-lead") && !el.hidden) : [];
      const rest = [];
      for (const el of section.children) {
        if (el === head || el.hidden || el.matches("template, script")) continue;
        if (getComputedStyle(el).display === "none") continue;
        if (el.matches(".obf-list")) rest.push(...[...el.children].filter((child) => !child.hidden));
        else if (el.matches(".obf-primary:disabled.obf-wait-min")) continue;
        else rest.push(el);
      }
      return [...inHead.filter((el) => getComputedStyle(el).display !== "none"), ...rest];
    }
    /** Ends an intro still playing: everything shows as it is. */
    function settle(section) {
      if (!section) return;
      for (const anim of running.get(section) ?? []) anim.cancel();
      running.delete(section);
      section.classList.remove("obf-intro");
      const f = fx();
      if (f) for (const el of section.querySelectorAll(".obfx-type")) guard(() => f.finish(el));
    }
    function intro(section, opts = {}) {
      if (!section) return Promise.resolve(false);
      settle(section);
      const f = fx();
      const typed = typedOf(section);
      const list = opts.controls ?? controlsOf(section);
      if (!f || reduced()) {
        for (const el of typed) writeLine(el, lines.get(el));
        return Promise.resolve(true);
      }
      const delay = Math.max(0, Number(opts.delay) || 0);
      let at = delay;
      let end = delay;
      let titleAt = null;
      for (const el of typed) {
        const value = lines.get(el);
        const lead = el.matches(".obf-lead");
        if (!lead) titleAt = at;
        const pace = { delay: at, maxTotal: lead ? LEAD_MS : TITLE_MS, stagger: lead ? 12 : 22, dur: 120 };
        typeLine(el, value, pace);
        end = f.typeTime(value.text, pace);
        at = f.typeNext(value.text, pace);
      }
      const anims = [];
      const start = opts.gap != null ? end + opts.gap : titleAt != null ? Math.min(end + GAP, titleAt + UNDER_TITLE) : end + GAP;
      list.forEach((el, i) => {
        anims.push(
          el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], {
            duration: RISE_MS,
            delay: start + i * STAGGER,
            easing: EASE,
            fill: "backwards",
          }),
        );
      });
      running.set(section, anims);
      section.classList.add("obf-intro");
      return new Promise((resolve) => {
        later(() => {
          if (running.get(section) === anims) {
            running.delete(section);
            section.classList.remove("obf-intro");
          }
          resolve(true);
        }, start + list.length * STAGGER + RISE_MS);
      });
    }

    // ---- taps that must not land on something not seen yet ------------------------------------------
    let shownAt = -Infinity;
    let swallowUntil = 0;
    let swallowOnUp = false;
    const fingers = new Set();
    function swallowTap({ ms = 700, held = false } = {}) {
      if (held) {
        if (!fingers.size) return false;
        swallowOnUp = true;
        return true;
      }
      swallowUntil = performance.now() + ms;
      return true;
    }
    const listeners = [];
    const listen = (target, type, fn, opts) => {
      target.addEventListener(type, fn, opts);
      listeners.push(() => target.removeEventListener(type, fn, opts));
    };
    for (const type of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) listen(window, type, audio.unlock, { capture: true, passive: true });
    listen(document, "touchstart", () => {}, { passive: true });
    listen(
      document,
      "pointerdown",
      (event) => {
        fingers.add(event.pointerId);
        const section = screen?.section;
        // A tap on a screen still typing its title shows it whole at once; its click is swallowed.
        if (section?.classList.contains("obf-intro") && event.target instanceof Node && stage.contains(event.target)) {
          settle(section);
          swallowTap();
        }
      },
      true,
    );
    const lifted = (event, cancelled) => {
      fingers.delete(event.pointerId);
      if (cancelled) swallowUntil = 0;
      if (!swallowOnUp || fingers.size) return;
      swallowOnUp = false;
      if (!cancelled) swallowTap({ ms: 700 });
    };
    listen(document, "pointerup", (event) => lifted(event, false), true);
    listen(document, "pointercancel", (event) => lifted(event, true), true);
    listen(
      document,
      "click",
      (event) => {
        if (!(event.target instanceof Node) || !root.contains(event.target)) return;
        const now = performance.now();
        let swallow = swallowOnUp;
        if (swallowUntil) {
          swallow ||= now <= swallowUntil;
          swallowUntil = 0;
        }
        // A pointer's click (not a key's, not a script's) on the screen that just came in.
        if (!swallow && event.isTrusted && event.detail > 0 && now - shownAt < GUARD_MS && screen?.section.contains(event.target)) swallow = true;
        if (!swallow) return;
        event.preventDefault();
        event.stopPropagation();
      },
      true,
    );
    listen(
      document,
      "keydown",
      (event) => {
        if ((event.key === "Tab" || event.key === "Enter" || event.key === " ") && screen?.section.classList.contains("obf-intro")) settle(screen.section);
      },
      true,
    );
    // The tap vibration, before the control's own handler: a warning it plays replaces it.
    const TAPPED = ".obf-opt, .obf-primary, .obf-back, .obf-sound, .obf-quit, .obf-send, .obf-skip";
    listen(
      root,
      "click",
      (event) => {
        if (event.defaultPrevented) return;
        const el = event.target instanceof Element ? event.target.closest(TAPPED) : null;
        if (!el || el.disabled || el.closest(".obf-ghost")) return;
        haptic("tap");
      },
      true,
    );
    listen(document, "visibilitychange", () => document.hidden && audio.hold.stop());

    // ---- the fade under a sticky button: only while something is under it ---------------------------
    let edgeFrame = 0;
    function scrollEdge() {
      cancelAnimationFrame(edgeFrame);
      edgeFrame = requestAnimationFrame(() => {
        if (!alive) return;
        const doc = document.documentElement;
        root.classList.toggle("obf-scroll-end", window.scrollY + window.innerHeight >= doc.scrollHeight - 2);
        trimRows();
      });
    }
    listen(window, "scroll", scrollEdge, { passive: true });
    listen(window, "resize", scrollEdge, { passive: true });
    const observer = "ResizeObserver" in window ? new ResizeObserver(scrollEdge) : null;
    observer?.observe(root);
    observer?.observe(stage);

    // ---- the chips: one per chapter, the current one lit ---------------------------------------------
    function paintChips(step, animate) {
      if (!chapters.length) return;
      const at = chapters.findIndex((c) => c.id === step.chapter);
      for (const li of chipsEl.children) {
        const i = chapters.findIndex((c) => c.id === li.dataset.chapter);
        const state = at < 0 ? "next" : i === at ? "now" : i < at ? "done" : "next";
        const was = li.dataset.state;
        li.dataset.state = state;
        if (state === "now") li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
        if (animate && state === "now" && was !== "now" && !reduced()) {
          li.animate([{ opacity: 0.4, filter: "blur(5px)" }, { opacity: 1, filter: "blur(0px)" }], { duration: 260, easing: EASE });
        }
      }
      const now = chipsEl.querySelector('[data-state="now"]');
      if (now) {
        const box = chipsEl.getBoundingClientRect();
        const r = now.getBoundingClientRect();
        const max = chipsEl.scrollWidth - chipsEl.clientWidth;
        const left = clamp(chipsEl.scrollLeft + r.left - box.left - (box.width - r.width) / 2, 0, Math.max(0, max));
        if (Math.abs(left - chipsEl.scrollLeft) > 1) chipsEl.scrollTo({ left, behavior: animate && !reduced() ? "smooth" : "auto" });
      }
    }

    // ---- the conversation's history: "✓ question" and the answer in a bubble ------------------------
    const bubbleOf = (step) => {
      if (skipped.has(step.id) || !Object.hasOwn(answers, step.id)) return "";
      const type = typeOf(step);
      if (type === "multi") return (Array.isArray(answers[step.id]) ? answers[step.id] : []).map((v) => labelOf(step, v, 0)).join(" · ");
      return display(step.id);
    };
    const rowOf = (id) => [...history.children].find((row) => row.dataset.step === id) ?? null;
    function makeRow(step) {
      const row = make("li", "obf-row");
      row.dataset.step = step.id;
      const q = make("div", "obf-row-q");
      const tick = make("span", "obf-row-check");
      tick.innerHTML = svg(UI.check);
      q.append(tick, make("span", "obf-row-text"));
      row.append(q, make("span", "obf-bubble"));
      return row;
    }
    function fillRow(row, step) {
      row.querySelector(".obf-row-text").textContent = text(step.title).replace(/\s+/g, " ");
      const bubble = row.querySelector(".obf-bubble");
      const words = bubbleOf(step);
      if (bubble.textContent !== words) bubble.textContent = words;
      return row;
    }
    /** The talk steps answered just before this one, in its chapter (a run with nothing else between). */
    function rowsFor(index) {
      const step = steps[index];
      const out = [];
      if (!TALK.has(typeOf(step))) return out;
      for (let i = index - 1; i >= 0; i--) {
        const s = steps[i];
        if (!visible(s)) continue;
        if (s.chapter !== step.chapter || !TALK.has(typeOf(s)) || !answered(s)) break;
        out.unshift(s);
      }
      return out;
    }
    function appendRow(step, { flip = false, rise = false } = {}) {
      rowOf(step.id)?.remove();
      const r = reduced();
      const was = flip && !r ? [...history.children].map((row) => [row, row.getBoundingClientRect().top]) : [];
      const row = fillRow(makeRow(step), step);
      history.append(row);
      history.hidden = false;
      for (const [old, top] of was) {
        const dy = top - old.getBoundingClientRect().top;
        if (Math.abs(dy) > 0.5) old.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 200, easing: EASE });
      }
      trimRows();
      if (rise && !r) {
        row.querySelector(".obf-row-q").animate(
          [
            { opacity: 0, filter: "blur(6px)", transform: "translateY(10px)" },
            { opacity: 1, filter: "blur(0px)", transform: "none" },
          ],
          { duration: 240, easing: EASE },
        );
      }
      return row;
    }
    function syncHistory(index, animate) {
      const wanted = rowsFor(index);
      const ids = wanted.map((s) => s.id);
      for (const row of [...history.children]) {
        if (ids.includes(row.dataset.step)) continue;
        if (animate) ghost(row, { ms: 150, dy: 14, blur: 6 });
        row.remove();
      }
      let previous = null;
      for (const step of wanted) {
        const row = fillRow(rowOf(step.id) ?? makeRow(step), step);
        if (previous ? previous.nextElementSibling !== row : history.firstElementChild !== row) {
          if (previous) previous.after(row);
          else history.prepend(row);
        }
        previous = row;
      }
      history.hidden = !history.children.length;
    }
    /** A row that no longer fits whole under the fade at the top leaves (never half a bubble). */
    function trimRows() {
      if (history.hidden || !history.children.length) return;
      const edge = parseFloat(getComputedStyle(history).paddingTop) || 0;
      for (const row of history.children) {
        const top = row.offsetParent === history ? row.offsetTop : row.offsetTop - history.offsetTop - history.clientTop;
        row.classList.toggle("obf-cut", top < edge - 2);
      }
    }
    function rememberStack() {
      const first = history.querySelector(".obf-row");
      return first ? { id: first.dataset.step, top: first.getBoundingClientRect().top } : null;
    }
    function glideStack(was) {
      if (!was || reduced()) return;
      const row = rowOf(was.id);
      if (!row) return;
      const dy = was.top - row.getBoundingClientRect().top;
      if (Math.abs(dy) > 0.5) history.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 280, easing: EASE });
    }

    // ---- answers ---------------------------------------------------------------------------------------
    function save() {
      if (!resumable || completed || !alive) return;
      write(KEY, { v: 1, step: screen?.step.id ?? null, answers, skipped: [...skipped] });
    }
    function setAnswer(id, value, { quiet = false } = {}) {
      if (value === undefined) delete answers[id];
      else answers[id] = copyOf(value);
      skipped.delete(id);
      save();
      if (!quiet) fire("onAnswer", id, copyOf(value), snapshot());
    }

    // ---- moving --------------------------------------------------------------------------------------
    function advance() {
      if (!alive || completed || !screen) return;
      const to = nextIndex(screen.index);
      if (to < 0) return complete();
      show(to, { dir: "forward" });
    }
    function back() {
      if (!alive || completed || busy || !screen) return;
      if (typeOf(screen.step) === "loader") return;
      const to = prevIndex(screen.index);
      if (to < 0) return;
      show(to, { dir: "back" });
    }
    function complete() {
      if (completed || !alive) return;
      completed = true;
      root.classList.add("obf-complete");
      backBtn.hidden = true;
      if (resumable) write(KEY, null);
      fire("onComplete", snapshot());
    }

    /** Where the conversation's answer flies from when it was not a picked option. */
    const flyFrom = (section) => section.querySelector(".obf-field") ?? section.querySelector(":scope > .obf-primary:not([hidden])");

    function show(to, how = {}) {
      if (!alive || to < 0 || to >= steps.length) return;
      const step = steps[to];
      const prev = screen;
      const r = reduced();
      const dir = how.dir ?? (!prev ? "first" : to > prev.index ? "forward" : to < prev.index ? "back" : "same");
      const cut = !prev || Boolean(how.jump) || prev.step.chapter !== step.chapter;
      token += 1;
      const mine = token;
      busy = false;
      clearTimeout(cutTimer);
      const talkNext = TALK.has(typeOf(step));
      let delay = 0;
      let stack = null;
      let tune = null;
      if (prev) {
        settle(prev.section);
        const prevType = typeOf(prev.step);
        if (cut) {
          if (!bloomed) ghost(stage, { ms: CUT_MS, blur: 10 });
          history.replaceChildren();
          history.hidden = true;
          tune = dir === "back" ? "back" : "chapter";
        } else if (dir === "forward" || dir === "same") {
          if (TALK.has(prevType) && talkNext && !prev.played) {
            // Answered another way (a Continue, the field's arrow): the row comes here, its bubble flies.
            stack = rememberStack();
            const row = appendRow(prev.step, { rise: true });
            const bubble = row.querySelector(".obf-bubble");
            const source = flyFrom(prev.section);
            if (bubble.textContent && source && fx() && !r) guard(() => fx().flight(source, bubble, { ms: 280 }).then(() => alive && haptic("tick")));
          } else if (prev.played) stack = null;
          else stack = rememberStack();
          if (!prev.played) ghost(prev.section, { ms: 150, dy: -14, blur: 6 });
          if (!talkNext && !history.hidden) {
            ghost(history, { ms: 150, dy: -14, blur: 6 });
            history.replaceChildren();
            history.hidden = true;
          }
          delay = r ? 0 : prev.played ? 30 : 130;
        } else {
          stack = rememberStack();
          ghost(prev.section, { ms: 120, dy: 10, blur: 6 });
          delay = r ? 0 : 90;
          tune = "back";
        }
        leave(prev);
        prev.section.remove();
      }
      if (bloomed) tune = null;

      // The new screen.
      const section = make("section", `obf-screen obf-t-${typeOf(step)}`);
      section.dataset.step = step.id;
      const current = { step, index: to, section, timers: new Set(), api: {}, played: false, dir };
      screen = current;
      const head = buildHead(step, to, section);
      section.append(head);
      current.api = guard(() => BUILD[typeOf(step)](step, section, current)) ?? {};
      if (Array.isArray(step.links) && step.links.length) {
        const links = make("div", "obf-links");
        for (const link of step.links) {
          if (!link?.href || !link.label) continue;
          const anchor = make("a", "obf-link", link.label);
          anchor.href = link.href;
          links.append(anchor);
        }
        section.append(links);
      }
      root.dataset.step = step.id;
      root.dataset.type = typeOf(step);
      root.dataset.chapter = step.chapter ?? "";
      root.classList.toggle("obf-talk", talkNext);
      root.classList.toggle("obf-has-sticky", Boolean(section.querySelector(":scope > .obf-primary")));
      stage.append(section);
      guard(() => current.api.attached?.());
      syncHistory(to, !cut && dir === "back");
      glideStack(stack);
      if (cut && !r && history.children.length) history.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out", fill: "backwards", delay: prev ? CUT_MS : 0 });
      paintChips(step, Boolean(prev) && cut);
      // The back button comes and goes; the chapters glide over instead of jumping.
      const noBack = completed || typeOf(step) === "loader" || prevIndex(to) < 0;
      if (backBtn.hidden !== noBack) {
        const was = chipsEl.getBoundingClientRect().left;
        backBtn.hidden = noBack;
        const dx = was - chipsEl.getBoundingClientRect().left;
        if (prev && !r && Math.abs(dx) > 0.5) chipsEl.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], { duration: 300, easing: EASE });
      }
      armTap(backBtn);
      // A new screen starts at its top (the page may have been scrolled down a long one).
      const top = root.getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > top + 1) window.scrollTo(0, top);
      const title = head.querySelector(".obf-title");
      if (title?.textContent) guard(() => title.focus({ preventScroll: true }));
      const lead = lines.get(head.querySelector(".obf-lead"))?.text ?? "";
      live.textContent = lead;
      if (tune) audio.play(tune);
      save();
      scrollEdge();
      fire("onStep", step, snapshot());

      const enter = () => {
        if (mine !== token || !alive) return;
        section.classList.remove("obf-wait");
        shownAt = prev ? performance.now() : -Infinity;
        if (bloomed) {
          bloomed = false;
          clearTimeout(bloomSafety);
          guard(() => fx()?.unbloom?.({ ms: r ? 0 : 340 }));
        }
        if (typeof current.api.enter === "function") guard(() => current.api.enter(delay));
        else intro(section, { delay });
      };
      if (cut && prev && !r && !bloomed) {
        section.classList.add("obf-wait");
        cutTimer = setTimeout(enter, CUT_MS);
      } else enter();
    }
    function leave(old) {
      for (const t of old.timers) clearTimeout(t);
      old.timers.clear();
      guard(() => old.api.leave?.());
    }

    // ---- a screen's head: the lead (dim), the title (typed), the body --------------------------------
    function leadFor(step, index) {
      for (let i = index - 1; i >= 0; i--) {
        const p = steps[i];
        if (!visible(p)) continue;
        if (typeof p.note === "function" && answered(p) && !skipped.has(p.id)) {
          const got = guard(p.note, copyOf(answers[p.id]), snapshot());
          if (got) return fill(String(got));
        }
        break;
      }
      return step.lead != null ? line(step.lead) : { text: "", ranges: [] };
    }
    function buildHead(step, index, section) {
      const head = make("div", "obf-head");
      const lead = make("p", "obf-lead");
      const leadLine = leadFor(step, index);
      writeLine(lead, leadLine);
      lead.classList.toggle("obf-note", leadLine.text.length > NOTE_CHARS);
      const title = make("h1", "obf-title");
      title.tabIndex = -1;
      title.id = `obf-t${uid}-${step.id.replace(/[^\w-]/g, "_")}`;
      writeLine(title, line(step.title));
      section.setAttribute("aria-labelledby", title.id);
      head.append(lead, title);
      if (step.body != null) {
        const body = make("p", "obf-body");
        writeLine(body, line(step.body));
        if (body.textContent) head.append(body);
      }
      return head;
    }
    const titleOf = (section) => section.querySelector(":scope > .obf-head > .obf-title");
    const primary = (label, onClick) => {
      const el = button("obf-primary");
      el.textContent = label;
      el.addEventListener("click", onClick);
      return el;
    };

    // ---- the screens, one builder per type -----------------------------------------------------------
    function optionIcon(icon) {
      if (!icon) return null;
      const box = make("span", "obf-opt-ico");
      if (isSVG(icon)) box.innerHTML = icon;
      else if (Object.hasOwn(ICONS, icon)) box.innerHTML = svg(ICONS[icon]);
      else return null;
      box.querySelector("svg")?.setAttribute("aria-hidden", "true");
      return box;
    }
    function optionButton(option, multi) {
      const el = button(`obf-opt${multi ? " obf-opt-multi" : ""}`);
      el.dataset.value = option.id;
      el.setAttribute("aria-pressed", "false");
      const ico = optionIcon(option.icon);
      if (ico) el.append(ico);
      const words = make("span", "obf-opt-text");
      const label = make("b", "", text(option.label));
      words.append(label);
      if (option.hint != null) {
        const hint = text(option.hint);
        if (hint) words.append(make("small", "", hint));
      }
      const mark = make("span", "obf-check");
      mark.setAttribute("aria-hidden", "true");
      mark.innerHTML = svg(UI.check);
      el.append(words, mark);
      return el;
    }
    const optionsOf = (step) => (Array.isArray(step.options) ? step.options.filter((opt) => opt && typeof opt.id === "string") : []);

    const BUILD = {
      choice(step, section, current) {
        const list = make("div", "obf-list");
        list.setAttribute("role", "group");
        list.setAttribute("aria-labelledby", titleOf(section).id);
        const buttons = optionsOf(step).map((option) => {
          const el = optionButton(option, false);
          el.addEventListener("click", () => pick(option, el));
          list.append(el);
          return el;
        });
        section.append(list);
        const sync = () => {
          for (const el of buttons) {
            const on = answers[step.id] === el.dataset.value;
            el.setAttribute("aria-pressed", String(on));
            el.toggleAttribute("data-on", on);
          }
        };
        sync();
        function pick(option, el) {
          if (busy || completed || screen !== current) return;
          busy = true;
          setAnswer(step.id, option.id);
          sync();
          audio.play("pick");
          const to = nextIndex(current.index);
          const nextStep = to >= 0 ? steps[to] : null;
          const sameTalk = Boolean(nextStep) && nextStep.chapter === step.chapter && TALK.has(typeOf(nextStep));
          const mine = token;
          if (reduced() || !fx()) {
            if (sameTalk) {
              appendRow(step);
              current.played = true;
            }
            later(advance, 0);
            return;
          }
          // The pill brightens for two frames; the question and the other answers leave.
          el.classList.add("obf-hit");
          later(() => el.classList.remove("obf-hit"), 50);
          section.classList.add("obf-answered");
          if (!sameTalk) {
            later(() => mine === token && advance(), 260);
            return;
          }
          current.played = true;
          const row = appendRow(step, { flip: true, rise: true });
          const bubble = row.querySelector(".obf-bubble");
          const flies = Boolean(bubble.textContent);
          if (flies) bubble.style.visibility = "hidden";
          wait(70)
            .then(() => (mine === token && flies ? fx().flight(el, bubble, { ms: 240 }) : (bubble.style.visibility = "", false)))
            .then(() => {
              if (mine !== token) return;
              haptic("tick");
              later(() => mine === token && advance(), 30);
            })
            .catch(report);
        }
        current.armed = buttons;
        return {
          attached: () => buttons.forEach(armTap),
          sync,
          enter: (delay) => intro(section, { delay }),
        };
      },

      multi(step, section, current) {
        const min = Math.max(0, Number.isFinite(step.min) ? step.min : 1);
        const max = Number.isFinite(step.max) && step.max > 0 ? step.max : Infinity;
        const list = make("div", "obf-list");
        list.setAttribute("role", "group");
        list.setAttribute("aria-labelledby", titleOf(section).id);
        let picked = Array.isArray(answers[step.id]) ? answers[step.id].filter((v) => optionsOf(step).some((opt) => opt.id === v)) : [];
        const buttons = optionsOf(step).map((option) => {
          const el = optionButton(option, true);
          el.addEventListener("click", () => toggle(option, el));
          list.append(el);
          return el;
        });
        const go = primary(S.continue, () => {
          if (busy || picked.length < min) return;
          busy = true;
          setAnswer(step.id, order(picked));
          advance();
        });
        go.classList.add("obf-wait-min");
        section.append(list, go);
        const order = (values) => optionsOf(step).map((opt) => opt.id).filter((v) => values.includes(v));
        const sync = () => {
          for (const el of buttons) {
            const on = picked.includes(el.dataset.value);
            el.setAttribute("aria-pressed", String(on));
            el.toggleAttribute("data-on", on);
          }
          go.disabled = picked.length < min;
        };
        function toggle(option, el) {
          if (busy || screen !== current) return;
          if (picked.includes(option.id)) picked = picked.filter((v) => v !== option.id);
          else if (picked.length >= max) {
            haptic("warn");
            audio.play("error");
            guard(() => fx()?.shake?.(el));
            live.textContent = String(S.tooMany).replace("{max}", String(max));
            return;
          } else picked = [...picked, option.id];
          audio.play("pick");
          const was = go.disabled;
          sync();
          // The Continue comes up with the first ticked box.
          if (was && !go.disabled && !reduced()) go.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: EASE });
        }
        sync();
        return {
          attached: () => [...buttons, go].forEach(armTap),
          sync() {
            picked = Array.isArray(answers[step.id]) ? [...answers[step.id]] : [];
            sync();
          },
          commit() {
            if (picked.length >= min) setAnswer(step.id, order(picked));
          },
          enter: (delay) => intro(section, { delay }),
        };
      },

      text(step, section, current) {
        const kind = ["email", "tel", "number", "text"].includes(step.inputType) ? step.inputType : "text";
        const field = make("div", "obf-field");
        const input = make("input", "obf-input");
        input.id = `obf-i${uid}-${step.id.replace(/[^\w-]/g, "_")}`;
        input.type = kind === "number" ? "text" : kind;
        if (kind === "number") input.inputMode = "decimal";
        if (kind === "tel") input.inputMode = "tel";
        if (kind === "email") {
          input.inputMode = "email";
          input.autocapitalize = "off";
          input.spellcheck = false;
        }
        if (typeof step.autocomplete === "string") input.autocomplete = step.autocomplete;
        else if (kind === "email") input.autocomplete = "email";
        input.enterKeyHint = "next";
        input.placeholder = step.placeholder != null ? text(step.placeholder) : "";
        if (Number.isFinite(step.maxLength) && step.maxLength > 0) input.maxLength = step.maxLength;
        input.setAttribute("aria-labelledby", titleOf(section).id);
        const value = answers[step.id];
        input.value = value == null || skipped.has(step.id) ? "" : String(value);
        const send = button("obf-send", S.send);
        send.innerHTML = svg(UI.send);
        field.append(input, send);
        const error = make("p", "obf-error");
        error.id = `${input.id}-e`;
        error.setAttribute("aria-live", "assertive");
        section.append(field, error);
        let skip = null;
        if (step.optional) {
          skip = button("obf-skip");
          skip.textContent = S.skip;
          skip.addEventListener("click", () => {
            if (busy || screen !== current) return;
            busy = true;
            input.value = "";
            delete answers[step.id];
            skipped.add(step.id);
            save();
            fire("onAnswer", step.id, null, snapshot());
            advance();
          });
          section.append(skip);
        }
        const state = () => {
          send.disabled = !input.value.trim();
        };
        const clear = () => {
          if (!error.textContent) return;
          error.textContent = "";
          input.removeAttribute("aria-invalid");
          input.removeAttribute("aria-describedby");
        };
        const complain = (message) => {
          error.textContent = message;
          input.setAttribute("aria-invalid", "true");
          input.setAttribute("aria-describedby", error.id);
          haptic("warn");
          audio.play("error");
          guard(() => fx()?.shake?.(field));
          input.focus({ preventScroll: true });
        };
        function submit() {
          if (busy || screen !== current) return;
          const raw = input.value.trim();
          if (!raw) {
            if (!step.optional) complain(S.required);
            return;
          }
          if (kind === "email" && typeof step.validate !== "function" && !EMAIL.test(raw)) return complain(S.emailInvalid);
          let out = raw;
          if (kind === "number") {
            const n = Number(raw.replace(/\s/g, "").replace(",", "."));
            if (!Number.isFinite(n)) return complain(S.numberInvalid);
            out = n;
          }
          if (typeof step.validate === "function") {
            const problem = guard(step.validate, out, snapshot());
            if (problem) return complain(String(problem));
          }
          clear();
          busy = true;
          setAnswer(step.id, out);
          audio.play("pick");
          advance();
        }
        input.addEventListener("input", () => {
          state();
          clear();
        });
        input.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" || event.isComposing) return;
          event.preventDefault();
          submit();
        });
        send.addEventListener("click", submit);
        state();
        // The keyboard is up already when the question before was typed too: the caret goes in at once.
        const keyboard = current.dir === "forward" && screen && typeOf(steps[prevIndexOf(current.index)]) === "text";
        return {
          attached: () => [send, skip].forEach(armTap),
          sync() {
            const v = answers[step.id];
            input.value = v == null ? "" : String(v);
            state();
          },
          enter(delay) {
            const mine = token;
            const played = intro(section, { delay });
            if (fine.matches || keyboard) {
              played.then(() => {
                if (mine === token && screen === current) input.focus({ preventScroll: true });
              });
            }
          },
        };
      },

      ruler(step, section, current) {
        const min = Number.isFinite(step.min) ? step.min : 0;
        const max = Number.isFinite(step.max) && step.max > min ? step.max : min + 10;
        const by = Number.isFinite(step.step) && step.step > 0 ? step.step : 1;
        const decimals = Math.min(6, (String(by).split(".")[1] ?? "").length);
        const values = [];
        for (let i = 0; i <= 2000; i++) {
          const v = Number((min + i * by).toFixed(decimals));
          if (v > max + by / 1e6) break;
          values.push(v);
        }
        const nearest = (v) => {
          let best = 0;
          for (let i = 1; i < values.length; i++) if (Math.abs(values[i] - v) < Math.abs(values[best] - v)) best = i;
          return best;
        };
        const start = Object.hasOwn(answers, step.id) && Number.isFinite(Number(answers[step.id])) ? Number(answers[step.id]) : Number.isFinite(step.initial) ? step.initial : values[0];
        let index = nearest(start);
        const big = make("div", "obf-big");
        big.setAttribute("aria-hidden", "true");
        const num = make("span", "obf-big-n");
        big.append(num);
        if (step.unit) big.append(make("span", "obf-big-unit", String(step.unit)));
        const mountEl = make("div", "obf-ruler");
        const go = primary(step.cta != null ? text(step.cta) : S.continue, () => {
          if (busy || values[index] === 0) return;
          busy = true;
          setAnswer(step.id, values[index]);
          advance();
        });
        section.append(big, mountEl, go);
        const show = (instant) => {
          const words = rulerText(step, values[index]);
          const f = fx();
          if (f && !instant) guard(() => f.roll(num, words));
          else if (f) guard(() => f.roll(num, words, { instant: true }));
          else num.textContent = words;
          go.disabled = values[index] === 0;
        };
        show(true);
        let ruler = null;
        let drag = null;
        let lastTick = 0;
        const last = Math.max(1, values.length - 1);
        return {
          attached() {
            armTap(go);
            if (!window.obRuler) {
              mountEl.append(make("p", "obf-body", rulerText(step, values[index])));
              return;
            }
            ruler = guard(() =>
              window.obRuler.mount(mountEl, {
                values,
                index,
                label: text(step.title),
                format: (v) => rulerWords(step, v),
                onStep(i) {
                  haptic("tick");
                  drag?.tick?.();
                  const now = performance.now();
                  if (now - lastTick >= 30) {
                    lastTick = now;
                    sfx("tick", i / last);
                  }
                },
                onChange(i) {
                  index = i;
                  show(false);
                },
              }),
            );
            if (ruler?.surface && buzz) drag = guard(() => feel()?.armDrag?.(ruler.surface)) ?? null;
          },
          sync() {
            const v = answers[step.id];
            if (!Number.isFinite(Number(v))) return;
            index = nearest(Number(v));
            guard(() => ruler?.set(index));
            show(false);
          },
          commit() {
            if (values[index] !== 0) setAnswer(step.id, values[index]);
          },
          enter: (delay) => intro(section, { delay }),
          leave() {
            guard(() => drag?.destroy?.());
            guard(() => ruler?.destroy());
            drag = null;
            ruler = null;
          },
        };
      },

      info(step, section) {
        if (step.media != null) {
          const media = make("div", "obf-media");
          media.innerHTML = typeof step.media === "function" ? String(guard(step.media, snapshot()) ?? "") : String(step.media);
          section.append(media);
        }
        const go = primary(step.cta != null ? text(step.cta) : S.continue, () => {
          if (busy) return;
          busy = true;
          advance();
        });
        section.append(go);
        return { attached: () => armTap(go) };
      },

      loader(step, section, current) {
        const ms = Number.isFinite(step.ms) && step.ms > 0 ? step.ms : 3500;
        section.classList.add("obf-centre");
        const box = make("div", "obf-loader-stage");
        box.setAttribute("aria-hidden", "true");
        const canvas = make("canvas", "obf-loader-canvas");
        const disc = make("span", "obf-done-disc");
        disc.innerHTML = svg(UI.check);
        disc.hidden = true;
        box.append(canvas, disc);
        section.prepend(box);
        let countEl = null;
        if (step.count && typeof step.count === "object") {
          countEl = make("p", "obf-count");
          section.append(countEl);
        }
        const items = (Array.isArray(step.lines) ? step.lines : []).map((l) => text(l)).filter(Boolean);
        const status = make("p", "obf-status");
        status.setAttribute("aria-hidden", "true");
        const statusText = make("span", "obf-status-text", items[0] ?? "");
        status.append(statusText);
        status.hidden = !items.length;
        const progress = make("div", "obf-progress");
        progress.setAttribute("role", "progressbar");
        progress.setAttribute("aria-valuemin", "0");
        progress.setAttribute("aria-valuemax", "100");
        progress.setAttribute("aria-valuenow", "0");
        progress.setAttribute("aria-labelledby", titleOf(section).id);
        const track = make("span", "obf-bar-track");
        const fillBar = make("i");
        track.append(fillBar);
        const pct = make("span", "obf-pct", "0 %");
        progress.append(track, pct);
        section.append(status, progress);
        section.setAttribute("aria-busy", "true");
        const fmtCount = (n) => {
          const f = step.count?.format;
          if (typeof f === "function") return String(guard(f, n) ?? "");
          return numberFormat.format(Math.round(n));
        };
        if (countEl) countEl.textContent = fmtCount(Number(step.count.from) || 0);
        let loader = null;
        let frame = 0;
        let finished = false;
        let phase = 0;
        let lineAt = 0;
        let pctAt = -1;
        let pctTime = 0;
        const accent = getComputedStyle(root).getPropertyValue("--obf-accent").trim();
        function roll(next) {
          if (reduced() || !statusText.isConnected) {
            statusText.textContent = next;
            return;
          }
          const out = statusText.animate([{ transform: "none", opacity: 1, filter: "blur(0px)" }, { transform: "translateY(-75%)", opacity: 0, filter: "blur(3px)" }], { duration: 170, easing: EASE_IN, fill: "forwards" });
          out.finished
            .then(() => {
              if (!statusText.isConnected) return;
              statusText.textContent = next;
              out.cancel();
              statusText.animate([{ transform: "translateY(75%)", opacity: 0, filter: "blur(3px)" }, { transform: "none", opacity: 1, filter: "blur(0px)" }], { duration: 260, easing: EASE });
            })
            .catch(() => {});
        }
        function finale() {
          if (finished || screen !== current) return;
          finished = true;
          cancelAnimationFrame(frame);
          const pop = () => {
            if (screen !== current) return;
            section.classList.add("obf-loaded");
            section.removeAttribute("aria-busy");
            disc.hidden = false;
            if (!reduced()) {
              disc.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: "scale(1.06)", offset: 0.7 }, { opacity: 1, transform: "none" }], { duration: 460, easing: EASE });
            }
            haptic("success");
            chime();
            live.textContent = S.ready;
            later(advance, reduced() ? 300 : 900);
          };
          const ending = loader ? guard(() => loader.done()) : null;
          Promise.resolve(ending).then(pop, pop);
        }
        function tick(t0) {
          const now = performance.now();
          const p = Math.min(1, (now - t0) / ms);
          const eased = 1 - Math.pow(1 - p, 2.2);
          fillBar.style.transform = `scaleX(${eased.toFixed(4)})`;
          const n = Math.round(eased * 100);
          if (n !== pctAt && (now - pctTime > 60 || n === 100)) {
            pctAt = n;
            pctTime = now;
            pct.textContent = `${n} %`;
            progress.setAttribute("aria-valuenow", String(n));
          }
          const ph = Math.min(MODES.length - 1, Math.floor(eased * MODES.length));
          if (ph !== phase) {
            phase = ph;
            if (loader) Promise.resolve(guard(() => loader.mode(MODES[ph]))).catch(report);
          }
          if (items.length > 1) {
            const li = Math.min(items.length - 1, Math.floor(eased * items.length));
            if (li !== lineAt) {
              lineAt = li;
              roll(items[li]);
              haptic("tick");
            }
          }
          if (p >= 1) return finale();
          frame = requestAnimationFrame(() => tick(t0));
        }
        return {
          enter(delay) {
            live.textContent = S.loading;
            if (window.obLoader) {
              loader =
                guard(() =>
                  window.obLoader.mount(canvas, {
                    mode: "sphere",
                    ...(/^#[0-9a-f]{3,8}$/i.test(accent) ? { tint: accent, tintStrength: 0.2 } : {}),
                  }),
                ) ?? null;
            }
            if (!reduced()) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: EASE });
            intro(section, { delay, controls: [countEl, status, progress].filter((el) => el && !el.hidden) });
            if (countEl && fx()) {
              const from = Number(step.count.from) || 0;
              const to = Number(step.count.to) || 0;
              later(() => guard(() => fx().count(countEl, from, to, Math.max(400, ms - 600), fmtCount)), 200);
            } else if (countEl) countEl.textContent = fmtCount(Number(step.count.to) || 0);
            const t0 = performance.now();
            frame = requestAnimationFrame(() => tick(t0));
          },
          leave() {
            cancelAnimationFrame(frame);
            guard(() => loader?.destroy());
            loader = null;
          },
        };
      },

      hold(step, section, current) {
        const ms = Number.isFinite(step.ms) && step.ms >= 300 ? step.ms : 1600;
        section.classList.add("obf-centre");
        const wrap = make("div", "obf-hold");
        const pad = button("obf-print");
        pad.innerHTML = printSVG();
        const cta = step.cta != null ? text(step.cta) : "";
        const say = make("p", "obf-hold-say", S.holdHint);
        say.id = `obf-s${uid}-${step.id.replace(/[^\w-]/g, "_")}`;
        say.setAttribute("aria-live", "polite");
        pad.setAttribute("aria-label", cta || S.holdHint);
        pad.setAttribute("aria-describedby", say.id);
        wrap.append(pad);
        if (cta) wrap.append(make("p", "obf-hold-cta", cta));
        wrap.append(say);
        section.append(wrap);
        const printSvg = pad.querySelector("svg");
        const spot = printSvg.querySelector(".obf-print-spot");
        const HOLD = reduced() ? Math.min(ms, 700) : ms;
        let progress = 0;
        let started = 0;
        let frame = 0;
        let holding = false;
        let done = false;
        let at = null;
        let stopRamp = () => {};
        function toPrint(x, y) {
          const m = printSvg.getScreenCTM?.();
          if (!m) return null;
          const p = new DOMPoint(x, y).matrixTransform(m.inverse());
          const dx = (p.x - P.cx) / P.rx;
          const dy = (p.y - P.cy) / P.ry;
          const k = Math.hypot(dx, dy);
          if (k > 0.85) return { x: P.cx + (dx / k) * 0.85 * P.rx, y: P.cy + (dy / k) * 0.85 * P.ry };
          return { x: p.x, y: p.y };
        }
        function light(p) {
          const c = at ?? P.core;
          let reach = 0;
          for (let k = 0; k < 48; k++) {
            const t = (k / 48) * 2 * Math.PI;
            reach = Math.max(reach, Math.hypot(P.cx + Math.cos(t) * P.rx * 0.9 - c.x, P.cy + Math.sin(t) * P.ry * 0.9 - c.y));
          }
          const s = clamp(p, 0, 1) * reach * 1.2;
          spot.setAttribute("transform", `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${s.toFixed(2)})`);
        }
        const set = (p) => {
          progress = p;
          pad.style.setProperty("--p", p.toFixed(3));
          light(p);
        };
        function finish() {
          done = true;
          holding = false;
          pad.dataset.state = "done";
          say.textContent = S.held;
          stopRamp();
          stopRamp = () => {};
          haptic("success");
          audio.hold.stop();
          setAnswer(step.id, true);
          // The next screen comes in under the finger still on the print: its lift picks nothing.
          swallowTap({ held: true });
          const f = fx();
          if (f && !reduced()) {
            const b = printSvg.getBoundingClientRect();
            bloomed = true;
            guard(() => f.bloom({ x: b.left + b.width / 2, y: b.top + b.height / 2, ms: 400, from: b.width * 1.1 }))?.then?.(() => alive && chime());
            clearTimeout(bloomSafety);
            bloomSafety = setTimeout(() => {
              if (bloomed && alive) {
                bloomed = false;
                guard(() => f.unbloom({ ms: 300 }));
              }
            }, 2600);
            later(advance, 500);
          } else {
            chime();
            later(advance, 200);
          }
        }
        function climb(now) {
          if (screen !== current) return;
          const p = Math.min(1, (now - started) / HOLD);
          set(p);
          audio.hold.at(p);
          if (p >= 1) return finish();
          frame = requestAnimationFrame(climb);
        }
        function press(event) {
          if (done || holding || screen !== current) return;
          event.preventDefault();
          holding = true;
          cancelAnimationFrame(frame);
          started = performance.now() - progress * HOLD;
          pad.dataset.state = "holding";
          say.textContent = S.holding;
          audio.hold.start();
          const stop = guard(() => feel()?.ramp?.(Math.max(200, HOLD * (1 - progress))));
          stopRamp = typeof stop === "function" ? stop : () => {};
          frame = requestAnimationFrame(climb);
        }
        function release() {
          if (done || !holding) return;
          holding = false;
          guard(stopRamp);
          stopRamp = () => {};
          cancelAnimationFrame(frame);
          audio.hold.stop();
          pad.dataset.state = "";
          say.textContent = S.holdHint;
          const from = progress;
          const began = performance.now();
          const drain = (now) => {
            if (holding || done || screen !== current) return;
            const p = Math.max(0, from - ((now - began) / 400) * from);
            set(p);
            if (p > 0) frame = requestAnimationFrame(drain);
            else at = null;
          };
          frame = requestAnimationFrame(drain);
        }
        pad.addEventListener("pointerdown", (event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          try {
            pad.setPointerCapture(event.pointerId);
          } catch {}
          at = toPrint(event.clientX, event.clientY);
          press(event);
        });
        for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) pad.addEventListener(type, release);
        pad.addEventListener("contextmenu", (event) => event.preventDefault());
        pad.addEventListener("keydown", (event) => {
          if ((event.key === " " || event.key === "Enter") && !event.repeat) {
            at = null;
            press(event);
          }
        });
        pad.addEventListener("keyup", (event) => {
          if (event.key === " " || event.key === "Enter") release();
        });
        pad.addEventListener("blur", release);
        // A click (no pointer hold, e.g. a screen reader's activation) does nothing on its own.
        pad.addEventListener("click", (event) => event.preventDefault());
        set(0);
        return {
          leave() {
            cancelAnimationFrame(frame);
            guard(stopRamp);
            audio.hold.stop();
          },
          commit() {
            if (!done) setAnswer(step.id, true);
          },
        };
      },

      slide(step, section, current) {
        section.classList.add("obf-centre");
        const mountEl = make("div", "obf-slide");
        section.append(mountEl);
        let slider = null;
        let blender = null;
        let confirmed = false;
        const title = titleOf(section);
        function toward(p) {
          const f = fx();
          if (!f || !title) return;
          if (!blender) {
            if (p <= 0) return;
            for (const el of section.querySelectorAll(".obfx-type")) guard(() => f.finish(el));
            const done = make("span", "obf-done-title", step.done != null ? text(step.done) : S.slideDone);
            blender = guard(() => f.blend(title, done)) ?? null;
          }
          guard(() => blender?.set(p));
        }
        const label = step.label != null ? text(step.label) : S.slideHint;
        return {
          attached() {
            const f = fx();
            if (!f?.slide) {
              const go = primary(label, () => {
                if (busy) return;
                busy = true;
                setAnswer(step.id, true);
                advance();
              });
              mountEl.append(go);
              armTap(go);
              return;
            }
            slider = guard(() =>
              f.slide(mountEl, {
                label,
                ariaLabel: label,
                onGrab: () => haptic("tap"),
                onProgress: (p) => {
                  if (!confirmed) toward(p);
                },
                onDone: () => {
                  if (confirmed || screen !== current) return;
                  confirmed = true;
                  toward(1);
                  section.classList.add("obf-confirmed");
                  haptic("success");
                  chime();
                  setAnswer(step.id, true);
                  later(advance, reduced() ? 120 : 520);
                },
              }),
            );
          },
          enter: (delay) => intro(section, { delay }),
          leave() {
            guard(() => slider?.destroy());
            slider = null;
          },
          commit() {
            if (!confirmed) setAnswer(step.id, true);
          },
        };
      },

      reveal(step, section, current) {
        section.classList.add("obf-centre");
        const card = step.card && typeof step.card === "object" ? step.card : {};
        const slot = make("div", "obf-card-slot");
        section.prepend(slot);
        const go = primary(step.cta != null ? text(step.cta) : S.continue, () => {
          if (busy) return;
          busy = true;
          advance();
        });
        // render(box, ctx), optional: the host's own content under the card (a recap,
        // a list), drawn like a custom step's, above the button.
        const extra = typeof step.render === "function" ? make("div", "obf-custom obf-reveal-extra") : null;
        if (extra) section.append(extra);
        section.append(go);
        let extraCleanup = null;
        function mountExtra() {
          if (!extra) return;
          const ctx = Object.freeze({
            get answers() {
              return snapshot();
            },
            next: () => {
              if (screen === current && alive && !busy) {
                busy = true;
                advance();
              }
            },
            step,
          });
          extraCleanup = guard(() => step.render(extra, ctx)) ?? null;
        }
        /** The card's face from the step's card: { title, subtitle, stats: [{label, value}], image }. */
        function face() {
          const kicker = brand.name ? `<p class="obf-cf-kicker">${esc(brand.name)}</p>` : "";
          const image = card.image ? `<div class="obf-cf-image"><img src="${esc(text(card.image))}" alt=""></div>` : "";
          const sub = card.subtitle != null && text(card.subtitle) ? `<p class="obf-cf-sub">${esc(text(card.subtitle))}</p>` : "";
          const stats = (Array.isArray(card.stats) ? card.stats : [])
            .filter((s) => s && s.label != null)
            .map((s) => `<div><dt>${esc(text(s.label))}</dt><dd>${esc(text(s.value))}</dd></div>`)
            .join("");
          return `<div class="obf-cardface">${kicker}${image}<p class="obf-cf-title">${esc(text(card.title ?? step.title))}</p>${sub}${stats ? `<dl class="obf-cf-stats">${stats}</dl>` : ""}</div>`;
        }
        const size = () => {
          const W = window.innerWidth;
          const H = window.innerHeight;
          const cw = Math.min(240, W * 0.66, (H * 0.46 * 240) / 336);
          return { cw, ch: (cw * 336) / 240 };
        };
        const scale = () => (window.innerWidth >= 900 ? 0.74 : window.innerHeight < 720 ? 0.5 : 0.6);
        // The card rests turned a little, as if set down on the screen.
        const FINAL = (k) => `translate(0px, 0px) scale(${k}) perspective(760px) rotateY(-14deg) rotateX(6deg) rotateZ(2deg)`;
        const START = (dx, dy, k) => `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${k.toFixed(3)}) perspective(760px) rotateY(0deg) rotateX(0deg) rotateZ(0deg)`;
        function hold(cardEl, cw, ch) {
          const s = scale();
          slot.style.width = `${(cw * s).toFixed(1)}px`;
          slot.style.height = `${(ch * s).toFixed(1)}px`;
          const holder = make("div", "obf-card-holder");
          holder.style.width = `${cw.toFixed(1)}px`;
          holder.style.height = `${ch.toFixed(1)}px`;
          holder.style.margin = `${(-ch / 2).toFixed(1)}px 0 0 ${(-cw / 2).toFixed(1)}px`;
          holder.style.transform = FINAL(s);
          holder.append(cardEl);
          slot.replaceChildren(holder);
          return holder;
        }
        function stillCard() {
          const { cw, ch } = size();
          const el = make("div", "obp-card obf-card");
          const inner = make("div", "obp-card-face");
          inner.innerHTML = face();
          el.append(inner, make("div", "obp-card-rim"));
          el.style.width = `${cw.toFixed(1)}px`;
          el.style.height = `${ch.toFixed(1)}px`;
          return hold(el, cw, ch);
        }
        let pack = null;
        let packStage = null;
        let flying = false;
        let openedCard = null;
        const unseal = () => {
          root.classList.remove("obf-sealed");
          html.style.overflow = htmlBefore.overflow;
        };
        let watch = null;
        function dropPack() {
          watch?.disconnect();
          watch = null;
          if (pack) guard(() => pack.destroy());
          pack = null;
          packStage?.remove();
          packStage = null;
          unseal();
          section.classList.remove("obf-packing");
        }
        function content(delay) {
          const list = controlsOf(section).filter((el) => el !== slot);
          intro(section, { delay, controls: list });
        }
        function fly() {
          if (flying || !openedCard || screen !== current) return;
          flying = true;
          const cardEl = openedCard;
          const from = cardEl.getBoundingClientRect();
          const cw = cardEl.offsetWidth || size().cw;
          const ch = cardEl.offsetHeight || size().ch;
          section.classList.remove("obf-packing");
          cardEl.classList.add("obf-card");
          const holder = hold(cardEl, cw, ch);
          const to = slot.getBoundingClientRect();
          const dx = from.left + from.width / 2 - (to.left + to.width / 2);
          const dy = from.top + from.height / 2 - (to.top + to.height / 2);
          if (!reduced()) {
            const f = fx();
            const ms = Math.max(560, Number(guard(() => f?.springMs?.(150, 21))) || 600);
            const easing = guard(() => f?.springEase?.(150, 21)) || "cubic-bezier(.22,1.18,.36,1)";
            holder.animate([{ transform: START(dx, dy, from.width / cw) }, { transform: FINAL(scale()) }], { duration: ms, easing, fill: "backwards" });
          }
          sfx("swish");
          if (packStage) {
            packStage.onpointerdown = null;
            const out = packStage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-out", fill: "forwards" });
            out.finished.then(dropPack, dropPack);
          } else unseal();
          // A key opened the pack: the focus leaves it for the screen before the pack goes.
          if (!packStage || packStage.contains(document.activeElement) || document.activeElement === document.body) titleOf(section)?.focus({ preventScroll: true });
          content(140);
        }
        return {
          attached: () => {
            armTap(go);
            mountExtra();
          },
          enter(delay) {
            const play = !reduced() && window.obPack && current.dir !== "back" && !opened.has(step.id);
            // pack: false — no booster to tear open: the card springs straight into place (a
            // second, not the pack's six or seven), for a reveal right before a sign-up.
            if (step.pack === false && play) {
              opened.add(step.id);
              const holder = stillCard();
              const f = fx();
              const ms = Math.max(520, Number(guard(() => f?.springMs?.(170, 20))) || 600);
              const easing = guard(() => f?.springEase?.(170, 20)) || "cubic-bezier(.22,1.18,.36,1)";
              holder.animate([{ opacity: 0, transform: `translate(0px, 40px) scale(${(scale() * 0.7).toFixed(3)}) perspective(760px) rotateY(24deg) rotateX(-8deg) rotateZ(-6deg)` }, { opacity: 1, transform: FINAL(scale()) }], { duration: ms, easing, delay, fill: "backwards" });
              sfx("swish");
              haptic("tap");
              intro(section, { delay: delay + 120 });
              return;
            }
            if (!play) {
              stillCard();
              intro(section, { delay });
              return;
            }
            opened.add(step.id);
            section.classList.add("obf-packing");
            root.classList.add("obf-sealed");
            html.style.overflow = "hidden";
            packStage = make("div", "obf-pack-stage");
            root.append(packStage);
            try {
              pack = window.obPack.mount(packStage, {
                cardHTML: face(),
                labels: { title: text(step.title).replace(/\s+/g, " "), hint: S.tapToOpen, open: S.open, edition: S.edition, ...(brand.name ? { brand: String(brand.name) } : {}) },
                sfx: (name, opts) => sfx(name, opts),
                drone: () => guard(() => feel()?.drone?.()) ?? (() => {}),
                haptic: (name) => haptic(name),
                armDrag: (el) => (buzz && guard(() => feel()?.armDrag?.(el))) || { tick: () => false, destroy() {} },
                onOpened(cardEl) {
                  if (screen !== current) return;
                  openedCard = cardEl;
                  later(fly, 900);
                  if (packStage) packStage.onpointerdown = () => fly();
                },
                reduced: false,
              });
              const openBtn = packStage.querySelector(".obp-open");
              if (openBtn) armTap(openBtn);
              // Once the pack waits for the finger (about 3 s in), its Open button is the keyboard's
              // way in and takes the focus, unless the visitor already put it somewhere else.
              const packRoot = packStage.querySelector(".obp");
              if (packRoot && openBtn && "MutationObserver" in window) {
                watch = new MutationObserver(() => {
                  if (!packRoot.classList.contains("obp-ui-on")) return;
                  watch?.disconnect();
                  watch = null;
                  const at = document.activeElement;
                  if (!at || at === document.body || section.contains(at)) openBtn.focus({ preventScroll: true });
                });
                watch.observe(packRoot, { attributes: true, attributeFilter: ["class"] });
              }
            } catch (error) {
              report(error);
              dropPack();
              stillCard();
              intro(section, { delay });
            }
          },
          leave() {
            dropPack();
            if (typeof extraCleanup === "function") guard(extraCleanup);
            extraCleanup = null;
          },
        };
      },

      custom(step, section, current) {
        const box = make("div", "obf-custom");
        section.append(box);
        if (!text(step.title)) section.querySelector(":scope > .obf-head").hidden = true;
        let cleanup = null;
        const mine = () => screen === current && alive;
        const ctx = Object.freeze({
          get answers() {
            return snapshot();
          },
          next: () => {
            if (mine() && !busy) {
              busy = true;
              advance();
            }
          },
          back: () => mine() && back(),
          set: (value) => mine() && setAnswer(step.id, value),
          feel: window.obFeel ?? null,
          fx: window.obFx ?? null,
          strings: S,
          step,
        });
        return {
          attached() {
            if (typeof step.render !== "function") return;
            cleanup = guard(() => step.render(box, ctx)) ?? null;
          },
          leave() {
            if (typeof cleanup === "function") guard(cleanup);
            cleanup = null;
          },
        };
      },
    };
    function prevIndexOf(index) {
      for (let i = index - 1; i >= 0; i--) if (visible(steps[i])) return i;
      return -1;
    }

    // ---- start: where the visitor left it, never past an unanswered step ----------------------------
    let start = nextIndex(-1);
    const saved = o.initialState ?? (resumable ? read(KEY) : null);
    if (saved && typeof saved === "object" && saved.answers && typeof saved.answers === "object") {
      answers = {};
      for (const [key, value] of Object.entries(saved.answers)) answers[key] = value;
      for (const id of Array.isArray(saved.skipped) ? saved.skipped : []) if (typeof id === "string") skipped.add(id);
      let at = steps.findIndex((s) => s.id === saved.step);
      if (at >= 0 && !visible(steps[at])) at = prevIndexOf(at);
      if (at >= 0) start = at;
      for (let i = 0; i < start; i++) {
        const s = steps[i];
        if (visible(s) && NEEDS.has(typeOf(s)) && !answered(s)) {
          start = i;
          break;
        }
      }
    }

    const api = {
      next() {
        if (!alive || completed || !screen) return;
        guard(() => screen.api.commit?.());
        busy = false;
        advance();
      },
      back() {
        if (!alive) return;
        busy = false;
        back();
      },
      go(stepId) {
        if (!alive) return false;
        const to = steps.findIndex((s) => s.id === stepId);
        if (to < 0) return false;
        if (completed) {
          completed = false;
          root.classList.remove("obf-complete");
        }
        show(to, { dir: screen && to < screen.index ? "back" : "forward", jump: true });
        return true;
      },
      get answers() {
        return snapshot();
      },
      set(stepId, value) {
        if (!alive || typeof stepId !== "string") return;
        setAnswer(stepId, value);
        if (screen?.step.id === stepId) guard(() => screen.api.sync?.());
      },
      destroy() {
        if (!alive) return;
        token += 1;
        clearTimeout(cutTimer);
        clearTimeout(bloomSafety);
        cancelAnimationFrame(edgeFrame);
        if (screen) leave(screen);
        screen = null;
        alive = false;
        for (const t of globalTimers) clearTimeout(t);
        globalTimers.clear();
        for (const off of listeners.splice(0)) off();
        observer?.disconnect();
        if (bloomed) guard(() => fx()?.unbloom?.({ ms: 0 }));
        bloomed = false;
        audio.close();
        guard(() => feel()?.setAudio?.(() => null));
        html.style.overflow = htmlBefore.overflow;
        html.style.backgroundColor = htmlBefore.background;
        for (const el of document.querySelectorAll(".obfx-flight")) el.remove();
        root.replaceChildren(...before.children);
        if (before.className == null) root.removeAttribute("class");
        else root.setAttribute("class", before.className);
        if (before.style == null) root.removeAttribute("style");
        else root.setAttribute("style", before.style);
        if (before.lang == null) root.removeAttribute("lang");
        for (const key of ["step", "type", "chapter"]) delete root.dataset[key];
        instances.delete(root);
      },
    };
    instances.set(root, api);
    // The page behind keeps the stage's colour where the browser bounces past the top or the bottom.
    html.style.backgroundColor = getComputedStyle(root).getPropertyValue("--obf-bg").trim() || "#000";
    if (start >= 0) show(start, { dir: "first" });
    else complete();
    return api;
  }

  window.obFlow = Object.freeze({
    mount,
    icons: Object.freeze(Object.keys(ICONS)),
    strings: Object.freeze({ fr: Object.freeze({ ...STRINGS.fr }), en: Object.freeze({ ...STRINGS.en }) }),
  });
})();
