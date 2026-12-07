// Onboarding kit: the small motion effects every screen shares. Letters that type
// in with a blur, digits that roll like a counter, a label that blurs into another, an answer
// that flies into the history, a full-screen light, a zoom-blurred title, a slide-to-confirm
// control and a shake. Plain script, one global (window.obFx), no dependency; the look is in
// ob-fx.css. When the visitor's system asks for less motion every effect takes an instant path.
// Nothing waits on an animationend that may never come: the timings run on the page's animation
// clock (document.timeline), so the browser's animation slow-motion slows the whole choreography.
(() => {
  "use strict";

  // ---- shared helpers ------------------------------------------------------------------
  const motion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let reduced = Boolean(motion && motion.matches);
  if (motion) {
    const follow = (event) => {
      reduced = event.matches;
    };
    if (motion.addEventListener) motion.addEventListener("change", follow);
    else if (motion.addListener) motion.addListener(follow);
  }
  const num = (value, fallback) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  /** The page's animation clock in ms: it slows down and pauses with the animations themselves. */
  const clock = () => {
    const time = document.timeline && document.timeline.currentTime;
    return typeof time === "number" ? time : performance.now();
  };
  /** A timer on that clock: { promise, cancel() }. It resolves true when due, false when cancelled. */
  function timer(ms) {
    let settle = null;
    let anim = null;
    let id = 0;
    const promise = new Promise((resolve) => {
      settle = resolve;
    });
    const end = (value) => {
      if (!settle) return;
      const resolve = settle;
      settle = null;
      resolve(value);
    };
    if (!(ms > 0)) {
      end(true);
      return { promise, cancel() {} };
    }
    try {
      // An animation with no keyframes changes nothing on screen; it only keeps time.
      anim = document.documentElement.animate(null, { duration: ms });
      anim.onfinish = () => end(true);
      anim.oncancel = () => end(false);
    } catch (_) {
      id = setTimeout(() => end(true), ms);
    }
    return {
      promise,
      cancel() {
        if (anim) anim.cancel();
        else clearTimeout(id);
        end(false);
      },
    };
  }
  const wait = (ms) => timer(ms).promise.then(() => undefined);
  /** Stops an element's running animations where they are, so a new one can leave from there. */
  function freeze(node) {
    if (!node || !node.getAnimations) return;
    for (const anim of node.getAnimations()) {
      try {
        anim.commitStyles();
      } catch (_) {}
      anim.cancel();
    }
  }

  // ---- easings ---------------------------------------------------------------------------
  const LINEAR_OK = Boolean(window.CSS && CSS.supports && CSS.supports("transition-timing-function", "linear(0, 1)"));
  /** A CSS easing that follows fn on 0..1 as linear() points, or `fallback` where linear() is unknown. */
  function curve(fn, fallback, points) {
    if (!LINEAR_OK) return fallback;
    const out = [];
    for (let i = 0; i <= points; i++) out.push(Number(fn(i / points).toFixed(4)));
    out[0] = 0;
    out[points] = 1;
    return `linear(${out.join(", ")})`;
  }
  const springs = new Map();
  /** A damped spring from 0 to 1 (mass 1 by default): its CSS easing and how long it takes to settle. */
  function spring(stiffness, damping, mass) {
    const k = Math.max(1, num(stiffness, 300));
    const c = Math.max(0, num(damping, 30));
    const m = Math.max(0.01, num(mass, 1));
    const key = `${k}/${c}/${m}`;
    if (springs.has(key)) return springs.get(key);
    const w0 = Math.sqrt(k / m);
    const zeta = c / (2 * Math.sqrt(k * m));
    let x;
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      x = (t) => 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
    } else if (zeta === 1) {
      x = (t) => 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    } else {
      const s = w0 * Math.sqrt(zeta * zeta - 1);
      const r1 = -zeta * w0 + s;
      const r2 = -zeta * w0 - s;
      x = (t) => 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
    }
    // Settled = the last moment it is still more than 0.1% away from the end, looked at every ms.
    let settle = 0.001;
    for (let t = 0; t <= 5; t += 0.001) if (Math.abs(1 - x(t)) > 0.001) settle = t + 0.001;
    const fallback =
      zeta < 0.6 ? "cubic-bezier(.34,1.56,.64,1)" : zeta < 1 ? "cubic-bezier(.3,1.25,.5,1)" : "cubic-bezier(.2,.9,.3,1)";
    const value = { easing: curve((p) => x(p * settle), fallback, 60), ms: Math.round(settle * 1000) };
    springs.set(key, value);
    return value;
  }
  const springEase = (stiffness, damping, mass) => spring(stiffness, damping, mass).easing;
  const springMs = (stiffness, damping, mass) => spring(stiffness, damping, mass).ms;
  const EASE_TYPE = "cubic-bezier(.2,.7,.2,1)";
  /** Strong ease-out with no overshoot: about 55% of the way after the first 11% of the time. */
  const expoOut = (t) => (t >= 1 ? 1 : (1 - Math.pow(2, -10 * t)) / (1 - Math.pow(2, -10)));
  let rollEasing = "";
  const rollEase = () => (rollEasing ||= springEase(260, 26));

  // ---- letters (graphemes), so an emoji or an accent never splits in two -----------------
  const segmenter =
    typeof Intl === "object" && typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  let clusters = null;
  try {
    clusters = new RegExp(
      "\\p{RI}\\p{RI}|\\r\\n|[^\\p{M}\\u200d\\u{1F3FB}-\\u{1F3FF}][\\p{M}\\u{1F3FB}-\\u{1F3FF}\\u{E0020}-\\u{E007F}]*(?:\\u200d[^\\p{M}\\u200d][\\p{M}\\u{1F3FB}-\\u{1F3FF}]*)*|[\\s\\S]",
      "gu",
    );
  } catch (_) {}
  function graphemes(text) {
    const value = String(text ?? "");
    if (segmenter) return Array.from(segmenter.segment(value), (part) => part.segment);
    if (clusters) return value.match(clusters) || [];
    return Array.from(value);
  }

  // ---- typeIn: each letter goes from transparent and blurred to sharp, one after the other ----
  const typing = new WeakMap();
  function typePace(count, o) {
    const dur = Math.max(0, num(o.dur, 150));
    let stagger = Math.max(0, num(o.stagger, 33));
    const cap = num(o.maxTotal, 0);
    // A long line types faster rather than keeping the visitor waiting.
    if (cap > 0 && count > 1 && (count - 1) * stagger + dur > cap) stagger = Math.max(4, (cap - dur) / (count - 1));
    return { dur, stagger, delay: Math.max(0, num(o.delay, 0)) };
  }
  /** How long typeIn(el, text, o) takes, delay included (0 under reduced motion). */
  function typeTime(text, o = {}) {
    const count = graphemes(text).length;
    if (reduced || !count) return 0;
    const pace = typePace(count, o);
    return pace.delay + (count - 1) * pace.stagger + pace.dur;
  }
  /** When the next line should start so the letters keep their pace with no pause between
   *  the lines: one stagger after this line's last letter starts (0 under reduced motion). */
  function typeNext(text, o = {}) {
    const count = graphemes(text).length;
    if (reduced) return 0;
    const pace = typePace(count, o);
    return pace.delay + count * pace.stagger;
  }
  /** The finished state: plain text (line breaks kept), in a span when a class was asked for. */
  function plain(el, text, className) {
    const nodes = [];
    String(text)
      .split(/\r?\n/)
      .forEach((line, i) => {
        if (i) nodes.push(document.createElement("br"));
        if (line) nodes.push(document.createTextNode(line));
      });
    if (className) {
      const wrap = make("span", className);
      wrap.append(...nodes);
      el.replaceChildren(wrap);
    } else {
      el.replaceChildren(...nodes);
    }
  }
  function settleType(el, finished) {
    const job = typing.get(el);
    if (!job) return;
    typing.delete(el);
    job.clock.cancel();
    // Only when the letters are still ours: the page may have written something else meanwhile.
    if (finished && job.run.parentNode === el) plain(el, job.text, job.className);
    job.resolve(finished);
  }
  function typeIn(el, text, o = {}) {
    if (!el) return Promise.resolve(false);
    settleType(el, false);
    const value = String(text ?? "");
    const parts = graphemes(value);
    if (reduced || !parts.length) {
      plain(el, value, o.className);
      return Promise.resolve(true);
    }
    const { dur, stagger, delay } = typePace(parts.length, o);
    // Every letter is laid out at once, invisible, so nothing moves while the line types. The
    // letters are inline spans and the spaces plain text: the lines break exactly as the
    // finished text will, and swapping to plain text at the end changes no pixel.
    const run = make("span", o.className ? `obfx-run ${o.className}` : "obfx-run");
    run.setAttribute("aria-hidden", "true");
    run.style.setProperty("--obfx-dur", `${dur}ms`);
    run.style.setProperty("--obfx-blur", `${num(o.blur, 4)}px`);
    parts.forEach((part, i) => {
      if (part === "\n" || part === "\r\n") run.append(document.createElement("br"));
      else if (/^\s+$/.test(part)) run.append(part);
      else {
        const glyph = make("span", "obfx-g", part);
        glyph.style.animationDelay = `${Math.round(delay + i * stagger)}ms`;
        run.append(glyph);
      }
    });
    // Screen readers get the whole line once, not letter by letter.
    el.classList.add("obfx-type");
    el.replaceChildren(make("span", "obfx-sr", value), run);
    const total = delay + (parts.length - 1) * stagger + dur;
    return new Promise((resolve) => {
      const job = { text: value, className: o.className, run, resolve, clock: timer(total) };
      typing.set(el, job);
      // Settles even if other page code cancelled the clock (it is an animation on <html>);
      // a run replaced or finished here is no longer in `typing` and is left alone.
      job.clock.promise.then(() => {
        if (typing.get(el) === job) settleType(el, true);
      });
    });
  }
  /** Shows the rest of the line at once (a tap to skip); the pending typeIn resolves true. */
  const finish = (el) => settleType(el, true);

  // ---- roll: a counter whose changed characters roll, like SwiftUI's numericText ----------
  const rolls = new WeakMap();
  const counts = new WeakMap();
  const ROLL_MS = 250;
  const UNIT = "\u0001";
  const DIGIT = /^\d$/;
  const NUMERIC = /^[\d\s.,'\u2019+\-\u2212]*$/; // \s already covers the no-break spaces
  const glyphOf = (token) => (token[0] === UNIT ? token.slice(1) : token);
  function tokens(text, unit) {
    const list = graphemes(text);
    if (unit) for (const part of graphemes(unit)) list.push(UNIT + part);
    return list;
  }
  function valueOf(text) {
    const match = String(text)
      .replace(/\s/g, "")
      .match(/-?\d+(?:[.,]\d+)?/);
    return match ? parseFloat(match[0].replace(",", ".")) : NaN;
  }
  /** One character, drawn by CSS from data-g. The page text of the counter stays its value
   *  alone (in a screen-reader copy), never the digits one by one or a leaving ghost. */
  function glyphFor(token) {
    const glyph = make("span", "obfx-gl");
    glyph.dataset.g = glyphOf(token);
    return glyph;
  }
  function cellFor(token) {
    const cell = make("span", token[0] === UNIT ? "obfx-c obfx-unit" : "obfx-c");
    const glyph = glyphFor(token);
    cell.append(glyph);
    return { token, el: cell, cur: glyph, ghosts: [], move: null };
  }
  /** The old character leaves (up when the value grows, down when it shrinks), then is removed. */
  function rollOut(cell, ghost, dir, gone) {
    ghost.classList.add("obfx-ghost");
    ghost.setAttribute("aria-hidden", "true");
    cell.ghosts.push(ghost);
    // Fast drags (25 values a second) leave a few blurred ghosts in a column, never a pile.
    while (cell.ghosts.length > 3) cell.ghosts.shift().remove();
    // It is gone well before it reaches the end of its travel, so a fast count never smears.
    const anim = ghost.animate([{ opacity: 0, offset: 0.6 }, { transform: `translateY(${-0.5 * dir}em)`, opacity: 0, filter: "blur(3px)" }], {
      duration: ROLL_MS,
      easing: rollEase(),
      fill: "forwards",
    });
    anim.onfinish = anim.oncancel = () => {
      ghost.remove();
      const at = cell.ghosts.indexOf(ghost);
      if (at >= 0) cell.ghosts.splice(at, 1);
      if (gone) gone();
    };
  }
  function rollIn(glyph, dir) {
    glyph.animate(
      [
        { transform: `translateY(${0.5 * dir}em)`, opacity: 0, filter: "blur(3px)" },
        { opacity: 1, offset: 0.55 },
        { transform: "none", opacity: 1, filter: "blur(0px)" },
      ],
      { duration: ROLL_MS, easing: rollEase() },
    );
  }
  function rollBuild(el, list, text, label) {
    const box = make("span", "obfx-rb");
    box.setAttribute("aria-hidden", "true");
    const cells = list.map(cellFor);
    box.append(...cells.map((cell) => cell.el));
    const sr = make("span", "obfx-sr", label);
    el.classList.add("obfx-roll");
    el.replaceChildren(sr, box);
    const state = { box, sr, cells, key: list.join(""), value: valueOf(text) };
    rolls.set(el, state);
    return state;
  }
  function roll(el, text, o = {}) {
    if (!el) return;
    const value = String(text ?? "");
    const unit = o.unit == null ? "" : String(o.unit);
    if (!o.fromCount) stopCount(el, false);
    const list = tokens(value, unit);
    const key = list.join("");
    const state = rolls.get(el);
    if (state && state.box.parentNode === el && state.key === key) return;
    el.dataset.obfxText = value + unit;
    if (!state || state.box.parentNode !== el || reduced || o.instant) {
      rollBuild(el, list, value, value + unit);
      return;
    }
    state.sr.textContent = value + unit;
    const next = valueOf(value);
    const dir = o.dir === 1 || o.dir === -1 ? o.dir : next < state.value ? -1 : 1;
    const old = state.cells;
    const a = old.map((cell) => cell.token);
    // What stays: the common start and the common end. Only the middle rolls.
    let p = 0;
    while (p < a.length && p < list.length && a[p] === list[p]) p++;
    let s = 0;
    while (s < a.length - p && s < list.length - p && a[a.length - 1 - s] === list[list.length - 1 - s]) s++;
    const oa = a.length - p - s;
    const nb = list.length - p - s;
    const k = Math.min(oa, nb);
    const midOld = a.slice(p, p + oa).map(glyphOf).join("");
    const midNew = list.slice(p, p + nb).map(glyphOf).join("");
    // Numbers pair their digits from the right (99 → 100 adds a digit on the left); words from the left.
    const right = o.align === "right" || (o.align !== "left" && NUMERIC.test(midOld) && NUMERIC.test(midNew));
    const offOld = right ? oa - k : 0;
    const offNew = right ? nb - k : 0;
    const pairs = [];
    for (let i = 0; i < k; i++) pairs.push([old[p + offOld + i], list[p + offNew + i]]);
    const leaving = old.slice(p, p + oa).filter((_, i) => i < offOld || i >= offOld + k);
    const cells = old.slice(0, p);
    const fresh = [];
    const add = (token) => {
      const cell = cellFor(token);
      fresh.push(cell);
      cells.push(cell);
    };
    if (right) for (let i = 0; i < nb - k; i++) add(list[p + i]);
    for (const [cell] of pairs) cells.push(cell);
    if (!right) for (let i = k; i < nb; i++) add(list[p + i]);
    cells.push(...old.slice(old.length - s));

    // Same-width digits (tabular numerals) change in place; anything else may move its
    // neighbours, which then glide to their new place (measured before and after, once).
    const moves = oa !== nb || pairs.some(([cell, token]) => !(DIGIT.test(glyphOf(cell.token)) && DIGIT.test(glyphOf(token))));
    let before = null;
    let fading = null;
    if (moves) {
      before = new Map();
      for (const cell of old) {
        const r = cell.el.getBoundingClientRect();
        before.set(cell, { x: r.left, y: r.top });
      }
      // Characters still fading out from an earlier change are placed inside the box; when the
      // box itself moves (a centred counter that grows), they are put back where they were.
      fading = [];
      for (const node of state.box.children) {
        if (!node.classList.contains("obfx-out")) continue;
        const r = node.getBoundingClientRect();
        fading.push([node, r.left, r.top]);
      }
    }
    for (const [cell, token] of pairs) {
      if (cell.token === token) continue;
      const ghost = cell.cur;
      freeze(ghost);
      const glyph = glyphFor(token);
      cell.el.append(glyph);
      cell.cur = glyph;
      cell.token = token;
      rollOut(cell, ghost, dir);
      rollIn(glyph, dir);
    }
    for (const cell of leaving) cell.el.classList.add("obfx-out");
    state.box.append(...cells.map((cell) => cell.el), ...leaving.map((cell) => cell.el));
    state.cells = cells;
    state.key = key;
    state.value = next;
    for (const cell of fresh) rollIn(cell.cur, dir);
    if (moves) {
      for (const cell of cells) if (cell.move) cell.move.cancel();
      const home = state.box.getBoundingClientRect();
      const after = new Map();
      for (const cell of cells) if (before.has(cell)) after.set(cell, cell.el.getBoundingClientRect().left);
      for (const [node, x, y] of fading) {
        node.style.left = `${x - home.left}px`;
        node.style.top = `${y - home.top}px`;
      }
      for (const cell of leaving) {
        // Its glide (if it was still gliding) is already counted in where it was measured.
        if (cell.move) cell.move.cancel();
        cell.move = null;
        const was = before.get(cell);
        cell.el.style.left = `${was.x - home.left}px`;
        cell.el.style.top = `${was.y - home.top}px`;
        for (const ghost of cell.ghosts) ghost.remove();
        cell.ghosts = [];
        freeze(cell.cur);
        rollOut(cell, cell.cur, dir, () => cell.el.remove());
      }
      for (const [cell, x] of after) {
        const dx = before.get(cell).x - x;
        if (Math.abs(dx) < 0.5) continue;
        cell.move = cell.el.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], {
          duration: ROLL_MS,
          easing: rollEase(),
        });
      }
    }
  }
  const frenchNumber = (value) => Math.round(value).toLocaleString("fr-FR");
  function stopCount(el, finished) {
    const job = counts.get(el);
    if (!job) return;
    counts.delete(el);
    cancelAnimationFrame(job.raf);
    job.resolve(finished);
  }
  /** Counts from → to with an ease-out, rolling the digits about 16 times a second. */
  function count(el, from, to, ms, fmt, o = {}) {
    if (!el) return Promise.resolve(false);
    stopCount(el, false);
    const start = num(from, 0);
    const end = num(to, 0);
    const length = Math.max(0, num(ms, 1000));
    const format = typeof fmt === "function" ? fmt : frenchNumber;
    const opts = { unit: o.unit, align: o.align, dir: end < start ? -1 : 1, fromCount: true };
    if (reduced || length === 0) {
      roll(el, format(end), opts);
      return Promise.resolve(true);
    }
    roll(el, format(start), opts);
    return new Promise((resolve) => {
      const t0 = clock();
      let last = -Infinity;
      const job = { resolve, raf: 0 };
      counts.set(el, job);
      const step = () => {
        if (counts.get(el) !== job) return;
        const now = clock();
        const t = Math.min(1, (now - t0) / length);
        if (t >= 1 || now - last >= 60) {
          last = now;
          roll(el, format(t >= 1 ? end : start + (end - start) * (1 - Math.pow(1 - t, 3))), opts);
        }
        if (t >= 1) {
          counts.delete(el);
          resolve(true);
        } else job.raf = requestAnimationFrame(step);
      };
      job.raf = requestAnimationFrame(step);
    });
  }

  // ---- morph and blend: one label blurs away while the next one sharpens ------------------
  /** el holds the label alone (a chip, a button's text span): its children become the new text. */
  function morph(el, text, o = {}) {
    if (!el) return Promise.resolve(false);
    const value = String(text ?? "");
    const ms = clamp(num(o.ms, 170), 0, 1000);
    const blur = num(o.blur, 6);
    let box = el.firstElementChild;
    if (!box || !box.classList.contains("obfx-mb") || el.childNodes.length !== 1) {
      box = make("span", "obfx-mb");
      box.append(make("span", "obfx-ml", el.textContent));
      el.replaceChildren(box);
    }
    el.classList.add("obfx-morph");
    for (const ghost of box.querySelectorAll(".obfx-mghost")) ghost.remove();
    const current = box.querySelector(".obfx-ml");
    if (current && current.textContent === value) return Promise.resolve(true);
    const label = make("span", "obfx-ml", value);
    if (reduced || !current || ms === 0) {
      box.replaceChildren(label);
      return Promise.resolve(true);
    }
    freeze(current);
    current.classList.add("obfx-mghost");
    if (o.align === "start") current.classList.add("is-start");
    else if (o.align === "end") current.classList.add("is-end");
    current.setAttribute("aria-hidden", "true");
    box.append(label);
    current.animate([{ opacity: 0, filter: `blur(${blur}px)` }], { duration: ms * 0.85, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    label.animate([{ opacity: 0, filter: `blur(${blur}px)` }, { opacity: 1, filter: "blur(0px)" }], { duration: ms, easing: EASE_TYPE });
    return timer(ms).promise.then(() => {
      current.remove();
      return true;
    });
  }
  /** A crossfade the caller drives (set(p) with p from 0 to 1), e.g. a title following a slider.
   *  The new title is text, or a node (a span with its own class or colour) that done() keeps. */
  const blends = new WeakMap();
  function blend(el, text) {
    if (!el) return { set() {}, progress: 0, done() {}, cancel() {} };
    // A blend still on this element is put back first, so two boxes never nest.
    if (blends.has(el)) blends.get(el).cancel();
    const from = make("span", "obfx-bl-a");
    from.append(...el.childNodes);
    const to = make("span", "obfx-bl-b");
    if (typeof Node === "function" && text instanceof Node) to.append(text);
    else to.textContent = String(text ?? "");
    to.setAttribute("aria-hidden", "true");
    const box = make("span", "obfx-bl");
    box.append(from, to);
    el.classList.add("obfx-blend");
    el.replaceChildren(box);
    let p = 0;
    const set = (value) => {
      p = clamp(num(value, 0), 0, 1);
      if (reduced) {
        from.style.opacity = p < 0.5 ? "1" : "0";
        to.style.opacity = p < 0.5 ? "0" : "1";
      } else {
        from.style.opacity = String(1 - p);
        from.style.filter = `blur(${(p * 6).toFixed(2)}px)`;
        to.style.opacity = String(p);
        to.style.filter = `blur(${((1 - p) * 6).toFixed(2)}px)`;
      }
      from.toggleAttribute("aria-hidden", p >= 0.5);
      to.toggleAttribute("aria-hidden", p < 0.5);
    };
    set(0);
    // done() and cancel() only touch the element while the blend is still what it shows.
    const own = () => {
      if (blends.get(el) === control) blends.delete(el);
      if (box.parentNode !== el) return false;
      el.classList.remove("obfx-blend");
      return true;
    };
    const control = {
      set,
      get progress() {
        return p;
      },
      /** Keeps the new title as given (plain text, or the node that was passed). */
      done() {
        if (own()) el.replaceChildren(...to.childNodes);
      },
      /** Puts the old content back as it was. */
      cancel() {
        if (own()) el.replaceChildren(...from.childNodes);
      },
    };
    blends.set(el, control);
    return control;
  }

  // ---- lookalike copies (flight, zoom blur) ----------------------------------------------
  // A copy placed on top of the page loses the styles it got from its ancestors, so it takes
  // the computed look of the original, element by element.
  const LOOK = [
    "display", "box-sizing", "padding-top", "padding-right", "padding-bottom", "padding-left",
    "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
    "border-top-style", "border-right-style", "border-bottom-style", "border-left-style",
    "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
    "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius",
    "background-color", "background-image", "background-size", "background-position", "background-repeat",
    "color", "-webkit-text-fill-color", "font-family", "font-size", "font-weight", "font-style", "font-stretch",
    "font-variant-numeric", "line-height", "letter-spacing", "text-transform", "text-align", "text-overflow",
    "white-space", "overflow", "box-shadow", "text-shadow", "align-items", "justify-content", "gap",
    "flex-direction", "fill", "stroke", "stroke-width", "object-fit", "backdrop-filter", "-webkit-backdrop-filter",
  ];
  function copyLook(src, dst, size) {
    const style = getComputedStyle(src);
    for (const name of LOOK) {
      const value = style.getPropertyValue(name);
      if (value) dst.style.setProperty(name, value);
    }
    if (size) {
      // The measured size includes padding and border, whatever box-sizing the page uses.
      dst.style.boxSizing = "border-box";
      dst.style.width = `${size.width}px`;
      dst.style.height = `${size.height}px`;
    }
  }
  function lookalike(src, size) {
    const copy = src.cloneNode(true);
    if (copy.removeAttribute) copy.removeAttribute("id");
    copyLook(src, copy, size);
    const a = src.querySelectorAll ? src.querySelectorAll("*") : [];
    const b = copy.querySelectorAll ? copy.querySelectorAll("*") : [];
    for (let i = 0; i < a.length && i < 60; i++) {
      b[i].removeAttribute("id");
      copyLook(a[i], b[i]);
    }
    copy.setAttribute("aria-hidden", "true");
    return copy;
  }

  // ---- flight: a copy flies from one element to another (the answer bubble into the history) ----
  const landing = new WeakMap(); // how many copies are still on their way to each slot
  function flight(fromEl, toEl, o = {}) {
    if (!toEl) return Promise.resolve(false);
    const ms = Math.max(0, num(o.ms, 300));
    // A source that is gone or not laid out (display:none) has no place to leave from.
    const a = !reduced && fromEl && fromEl.isConnected ? fromEl.getBoundingClientRect() : null;
    if (!a || (!a.width && !a.height) || ms === 0) {
      if (!landing.has(toEl)) toEl.style.visibility = "";
      return Promise.resolve(true);
    }
    toEl.style.visibility = "hidden";
    landing.set(toEl, (landing.get(toEl) || 0) + 1);
    const b0 = toEl.getBoundingClientRect();
    let ghost;
    if (o.html != null) {
      ghost = make("div", o.className || "");
      ghost.innerHTML = String(o.html);
      ghost.setAttribute("aria-hidden", "true");
    } else {
      ghost = lookalike(toEl, b0);
      if (o.className) ghost.classList.add(...String(o.className).split(/\s+/).filter(Boolean));
    }
    ghost.classList.add("obfx-flight");
    ghost.style.opacity = "0";
    document.body.append(ghost);
    const w = ghost.offsetWidth || b0.width;
    const h = ghost.offsetHeight || b0.height;
    const s0 = num(o.fromScale, 1);
    // It leaves from the left of the tapped element, centred on its height, and lands on the slot.
    const x0 = o.origin === "center" ? a.left + (a.width - w * s0) / 2 : a.left;
    const y0 = a.top + (a.height - h * s0) / 2;
    return new Promise((resolve) => {
      const t0 = clock();
      const frame = () => {
        const t = Math.min(1, (clock() - t0) / ms);
        const e = expoOut(t);
        // The slot is read on every frame: the history may still be scrolling up under it.
        const b = toEl.isConnected ? toEl.getBoundingClientRect() : b0;
        const s = s0 + (1 - s0) * e;
        ghost.style.transform = `translate3d(${(x0 + (b.left - x0) * e).toFixed(2)}px, ${(y0 + (b.top - y0) * e).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
        ghost.style.opacity = String(Math.min(1, 0.4 + t / 0.2));
        if (t < 1) {
          requestAnimationFrame(frame);
          return;
        }
        // The slot shows when the last copy flying to it lands, never under one still in the air.
        const left = (landing.get(toEl) || 1) - 1;
        if (left > 0) landing.set(toEl, left);
        else {
          landing.delete(toEl);
          toEl.style.visibility = "";
        }
        ghost.remove();
        resolve(true);
      };
      frame();
    });
  }

  // ---- bloom: a light that grows from a point until it fills the screen --------------------
  const DISC = 240;
  const CORE = 0.6;
  let bloomLayer = null;
  function bloom(o = {}) {
    if (bloomLayer) bloomLayer.remove();
    const W = window.innerWidth;
    const H = window.innerHeight;
    const x = num(o.x, W / 2);
    const y = num(o.y, H / 2);
    const ms = Math.max(0, num(o.ms, 400));
    const layer = make("div", "obfx-bloom");
    const color = typeof o.color === "string" && o.color.trim() ? o.color.trim() : "#fff";
    layer.style.setProperty("--obfx-bloom", color);
    // The faint blue rim belongs to white light; a coloured bloom keeps its own colour to the edge.
    if (!/^(#fff|#ffffff|white)$/i.test(color)) layer.classList.add("is-tint");
    const disc = make("div", "obfx-bloom-disc");
    disc.style.left = `${x}px`;
    disc.style.top = `${y}px`;
    layer.append(disc);
    document.body.append(layer);
    bloomLayer = layer;
    const after = () => {
      // Not when it was replaced or is already fading out (unbloom during the growth).
      if (!layer.isConnected || bloomLayer !== layer) return;
      layer.classList.add("is-full");
      if (o.hold === false) unbloom();
      else if (typeof o.hold === "number") wait(o.hold).then(() => bloomLayer === layer && unbloom());
    };
    if (reduced || ms === 0) {
      after();
      return Promise.resolve(layer);
    }
    // The disc's solid core covers the farthest corner at the end; its soft rim leaves the screen.
    const reach = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
    const full = (reach / ((DISC / 2) * CORE)) * 1.03;
    const start = Math.max(0.02, num(o.from, Math.min(W, H) * 0.35) / DISC);
    disc.animate(
      [
        { transform: `scale(${start})`, opacity: 0.55 },
        { opacity: 1, offset: 0.35 },
        { transform: `scale(${full})`, opacity: 1 },
      ],
      { duration: ms, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" },
    );
    return timer(ms).promise.then(() => {
      after();
      return layer;
    });
  }
  function unbloom(o = {}) {
    const layer = bloomLayer;
    bloomLayer = null;
    if (!layer) return Promise.resolve(false);
    const ms = Math.max(0, num(o.ms, 300));
    if (reduced || ms === 0) {
      layer.remove();
      return Promise.resolve(true);
    }
    layer.style.pointerEvents = "none";
    layer.animate([{ opacity: 0 }], { duration: ms, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
    return timer(ms).promise.then(() => {
      layer.remove();
      return true;
    });
  }

  // ---- zoomBlurIn: a strong horizontal zoom blur that resolves into the sharp element ------
  const zooms = new WeakMap();
  function zoomBlurIn(el, o = {}) {
    if (!el) return Promise.resolve(false);
    const old = zooms.get(el);
    if (old) old.forEach((item) => (item.remove ? item.remove() : item.cancel()));
    zooms.delete(el);
    const ms = Math.max(0, num(o.ms, 600));
    if (reduced || ms === 0) return Promise.resolve(true);
    const r = el.getBoundingClientRect();
    const parts = [];
    // Stretched, fading copies of the element give the streaks; the element itself sharpens.
    [
      [1.22, 0.42, 2],
      [1.5, 0.28, 3],
      [1.9, 0.18, 4],
      [2.5, 0.1, 6],
    ].forEach(([sx, alpha, blur]) => {
      const ghost = lookalike(el, r);
      ghost.classList.add("obfx-zghost");
      ghost.style.left = `${r.left}px`;
      ghost.style.top = `${r.top}px`;
      document.body.append(ghost);
      const anim = ghost.animate(
        [
          { scale: `${sx} 1`, opacity: alpha, filter: `blur(${blur}px)` },
          { scale: "1 1", opacity: 0, filter: "blur(0px)" },
        ],
        { duration: ms * 0.9, easing: "cubic-bezier(.3,.6,.3,1)", fill: "forwards" },
      );
      anim.onfinish = () => ghost.remove();
      parts.push(ghost);
    });
    parts.push(
      el.animate(
        [
          { scale: "2.3 1", opacity: 0, filter: "blur(8px)" },
          { opacity: 1, offset: 0.3 },
          { scale: "1 1", opacity: 1, filter: "blur(0px)" },
        ],
        { duration: ms, easing: "cubic-bezier(.3,.7,.25,1)" },
      ),
    );
    zooms.set(el, parts);
    return timer(ms).promise.then(() => {
      if (zooms.get(el) === parts) zooms.delete(el);
      parts.forEach((item) => item.remove && item.remove());
      return true;
    });
  }

  // ---- shake: a short decaying wobble (a wrong answer) -------------------------------------
  function shake(el, o = {}) {
    if (!el || reduced) return Promise.resolve(false);
    const px = num(o.px, 6);
    const ms = num(o.ms, 250);
    const anim = el.animate(
      [0, -1, 0.8, -0.55, 0.32, -0.15, 0].map((f) => ({ translate: `${(f * px).toFixed(2)}px 0` })),
      { duration: ms, easing: "linear" },
    );
    return anim.finished.then(
      () => true,
      () => false,
    );
  }

  // ---- slide: slide to confirm --------------------------------------------------------------
  const CHEVRONS =
    '<svg class="obfx-sl-ico obfx-sl-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 6.5 11 12l-5.5 5.5M12.5 6.5 18 12l-5.5 5.5"/></svg>';
  const CHECK = '<svg class="obfx-sl-ico obfx-sl-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2 8.8-9.2"/></svg>';
  const slides = new WeakMap();
  function slide(el, o = {}) {
    if (!el) return { reset() {}, destroy() {}, complete() {}, progress: 0 };
    // Mounting again on the same element (a screen rebuilt on show) retires the old control.
    if (slides.has(el)) slides.get(el).destroy();
    const label = String(o.label ?? "");
    const fire = (name, ...args) => typeof o[name] === "function" && o[name](...args);
    el.classList.add("obfx-slide");
    const track = make("div", "obfx-sl-track");
    const clip = make("div", "obfx-sl-clip");
    const trail = make("div", "obfx-sl-trail");
    clip.append(trail);
    const caption = make("span", "obfx-sl-label");
    caption.setAttribute("aria-hidden", "true");
    const words = make("span", "obfx-sl-words", label);
    const shine = make("span", "obfx-sl-shine");
    shine.append(make("span", "obfx-sl-shine-in", label));
    words.append(shine);
    caption.append(words);
    const thumb = make("div", "obfx-sl-thumb");
    thumb.tabIndex = 0;
    thumb.setAttribute("role", "slider");
    thumb.setAttribute("aria-label", o.ariaLabel || label);
    thumb.setAttribute("aria-orientation", "horizontal");
    thumb.setAttribute("aria-valuemin", "0");
    thumb.setAttribute("aria-valuemax", "100");
    thumb.setAttribute("aria-valuenow", "0");
    // What the slider does, rather than "0 %": a screen reader says what moving it will confirm.
    thumb.setAttribute("aria-valuetext", o.ariaLabel || label);
    const knob = make("span", "obfx-sl-knob");
    knob.innerHTML = CHEVRONS + CHECK;
    thumb.append(knob);
    track.append(clip, caption, thumb);
    el.replaceChildren(track);
    el.style.setProperty("--obfx-spring", spring(420, 20).easing);

    // The finger's speed is read from the events' own time stamps (real time): the animation
    // clock may not tick while nothing animates, and a still finger must not read as a flick.
    const stamp = (event) => (event && event.timeStamp > 0 ? event.timeStamp : performance.now());
    let x = 0;
    let max = 1;
    let pad = 2;
    let done = false;
    let drag = null;
    let raf = 0;
    let anim = 0;
    let vel = 0;
    const measure = () => {
      pad = thumb.offsetLeft;
      max = Math.max(1, track.clientWidth - thumb.offsetWidth - 2 * pad);
    };
    const render = () => {
      raf = 0;
      const p = clamp(x / max, 0, 1);
      thumb.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      trail.style.transform = `translate3d(${(x - max - pad).toFixed(2)}px,0,0)`;
      el.style.setProperty("--obfx-p", p.toFixed(4));
      thumb.setAttribute("aria-valuenow", String(Math.round(p * 100)));
      fire("onProgress", p);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };
    const stop = () => {
      cancelAnimationFrame(anim);
      anim = 0;
    };
    /** Moves the thumb to `target` like a spring; `v0` is the release speed in px/s. */
    const springTo = (target, k, c, v0, then) => {
      stop();
      if (reduced) {
        x = target;
        render();
        if (then) then();
        return;
      }
      vel = v0 || 0;
      let last = clock();
      const step = () => {
        const now = clock();
        let left = Math.min(0.064, Math.max(0, (now - last) / 1000));
        last = now;
        while (left > 0) {
          const h = Math.min(0.004, left);
          vel += (-k * (x - target) - c * vel) * h;
          x += vel * h;
          left -= h;
        }
        if (x > max) {
          x = max;
          vel = 0;
        }
        if (x < 0) {
          x = 0;
          vel = -vel * 0.25;
        }
        render();
        if (Math.abs(x - target) < 0.3 && Math.abs(vel) < 20) {
          x = target;
          render();
          anim = 0;
          if (then) then();
          return;
        }
        anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    };
    const complete = () => {
      if (done) return;
      done = true;
      drag = null;
      el.classList.remove("is-held");
      thumb.setAttribute("aria-valuenow", "100");
      measure();
      // Snap to the end without bouncing past it, then the check, then the caller.
      springTo(max, 900, 60, Math.max(0, vel), () => {
        el.classList.add("is-done");
        fire("onDone");
      });
    };
    const down = (event) => {
      if (done || drag || (event.pointerType === "mouse" && event.button !== 0)) return;
      stop();
      measure();
      drag = { id: event.pointerId, dx: event.clientX - x, t: stamp(event), lastX: event.clientX, v: 0 };
      try {
        thumb.setPointerCapture(event.pointerId);
      } catch (_) {}
      el.classList.add("is-held");
      fire("onGrab");
    };
    const move = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const now = stamp(event);
      const dt = now - drag.t;
      // Two events with the same time stamp: the distance counts with the next one.
      if (dt > 0) {
        drag.v = 0.7 * ((event.clientX - drag.lastX) / dt) + 0.3 * drag.v;
        drag.t = now;
        drag.lastX = event.clientX;
      }
      x = clamp(event.clientX - drag.dx, 0, max);
      schedule();
    };
    const up = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      // A finger that stopped before lifting has no speed left.
      const flick = stamp(event) - drag.t > 90 ? 0 : drag.v;
      drag = null;
      el.classList.remove("is-held");
      const p = x / max;
      const ok = event.type === "pointerup" && (p >= 0.85 || (p >= 0.5 && flick > 0.8));
      fire("onRelease", ok);
      vel = flick * 1000;
      if (ok) complete();
      else springTo(0, 380, 26, vel);
    };
    const nudge = (event) => {
      // A tap on the track (not on the thumb) pushes the thumb a little: it shows what to do.
      // On click, not pointerdown, so a page scroll that starts on the track moves nothing.
      if (done || drag || anim || thumb.contains(event.target)) return;
      measure();
      springTo(0, 380, 22, 520);
    };
    // A key moves the thumb a quarter of the way (half for PageUp/PageDown), like any slider, and
    // confirms only at the end: one stray arrow must not commit. Enter, Space and End confirm at
    // once. (ArrowUp and PageUp count too: they are what assistive tech sends to "increment".)
    const STEPS = { ArrowRight: 0.25, ArrowUp: 0.25, PageUp: 0.5, ArrowLeft: -0.25, ArrowDown: -0.25, PageDown: -0.5, Home: -1 };
    const key = (event) => {
      if (["Enter", " ", "Spacebar", "End"].includes(event.key)) {
        event.preventDefault();
        complete();
        return;
      }
      const by = STEPS[event.key];
      if (by == null) return;
      event.preventDefault();
      if (done || drag) return;
      measure();
      const p = clamp(x / max + by, 0, 1);
      if (p >= 0.999) complete();
      else springTo(p * max, 420, 32, 0);
    };
    const listeners = [
      [thumb, "pointerdown", down],
      [thumb, "pointermove", move],
      [thumb, "pointerup", up],
      [thumb, "pointercancel", up],
      [thumb, "lostpointercapture", up],
      [thumb, "keydown", key],
      [track, "click", nudge],
    ];
    for (const [node, type, fn] of listeners) node.addEventListener(type, fn);
    // The shimmer only runs while the control is on screen.
    let seen = null;
    if ("IntersectionObserver" in window) {
      seen = new IntersectionObserver((entries) => {
        for (const entry of entries) el.classList.toggle("is-away", !entry.isIntersecting);
      });
      seen.observe(el);
    }
    // A done thumb stays at the end when the width changes (a phone turned sideways).
    let sized = null;
    if ("ResizeObserver" in window) {
      sized = new ResizeObserver(() => {
        if (!done || anim) return;
        measure();
        x = max;
        render();
      });
      sized.observe(track);
    }
    let gone = false;
    const control = {
      reset() {
        if (gone) return;
        done = false;
        drag = null;
        el.classList.remove("is-done", "is-held");
        measure();
        springTo(0, 380, 30, 0);
      },
      complete,
      get progress() {
        return clamp(x / max, 0, 1);
      },
      destroy() {
        if (gone) return;
        // A destroyed control does nothing more, even if the page still holds it.
        gone = done = true;
        drag = null;
        stop();
        cancelAnimationFrame(raf);
        raf = 0;
        for (const [node, type, fn] of listeners) node.removeEventListener(type, fn);
        if (seen) seen.disconnect();
        if (sized) sized.disconnect();
        if (slides.get(el) !== control) return;
        slides.delete(el);
        el.replaceChildren();
        el.classList.remove("obfx-slide", "is-done", "is-held", "is-away");
        el.style.removeProperty("--obfx-p");
        el.style.removeProperty("--obfx-spring");
      },
    };
    slides.set(el, control);
    return control;
  }

  window.obFx = Object.freeze({
    get reduced() {
      return reduced;
    },
    get bloomLayer() {
      return bloomLayer && bloomLayer.isConnected ? bloomLayer : null;
    },
    typeIn,
    typeTime,
    typeNext,
    finish,
    roll,
    count,
    morph,
    blend,
    flight,
    bloom,
    unbloom,
    zoomBlurIn,
    slide,
    shake,
    springEase,
    springMs,
    wait,
    graphemes,
  });
})();
