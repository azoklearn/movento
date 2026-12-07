// obRuler: a horizontal ruler picker for a value among stops (minutes a day, a weekly goal...).
// Our own drag instead of a native scroller: it follows the finger 1:1, glides after a flick and
// slows down onto a stop, stretches past either end and springs back, and calls onStep from
// inside the very pointermove (or animation frame) where the centred stop changes, which is
// where an iOS haptic trick has to run. One canvas draws only the ticks in view.
//
//   const ruler = obRuler.mount(el, { values, index, format, label, onStep, onChange, onSettle });
//   ruler.set(i, { animate, notify }); ruler.get(); ruler.surface; ruler.destroy();
//
// Touch: the surface is `touch-action: pan-y`. A swipe that is mostly vertical over its first
// 8 px is left to the browser, which scrolls the page natively (momentum, pull-to-refresh) and
// sends pointercancel. A horizontal one is ours: the browser has no horizontal pan to start, and
// a non-passive touchmove keeps vertical drift from turning into a scroll halfway through.
// (`touch-action: none` would trap a vertical swipe: the page could only be scrolled by hand,
// without the platform's own feel.)
(() => {
  "use strict";

  const STOP = 11; // px between two stops
  const HEIGHTS = [12, 17, 24]; // px: a minor tick, every 5th, every 10th
  // Measured on a reference app at 3x: ticks 5 device px wide with round ends, the needle 8, and
  // the longer the tick the brighter it is. Strengths multiply the CSS colour of the ticks.
  const TICK_W = 1.6; // css px, rounded to whole device pixels
  const NEEDLE_W = 2.67; // css px, rounded to whole device pixels
  const INK = [0.4, 0.6, 0.82]; // a minor tick, every 5th, every 10th
  const SLOP = 8; // px a touch moves before it counts as horizontal (ours) or vertical (the page's)
  const DECEL = 0.0035; // px/ms²: how quickly a flick runs out
  const SNAP = 0.028; // 1/ms: critically damped spring onto a stop, settled in about 200 ms
  const BOUNCE = 0.02; // 1/ms: the spring that brings an overshoot back to an end
  const MAX_SPEED = 6; // px/ms: the fastest flick taken into account
  const EDGE_SPEED = 2.4; // px/ms: the most speed carried past an end
  const live = new WeakMap(); // element → its ruler, so mounting twice replaces the first one

  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const kindOf = (i) => (i % 10 === 0 ? 2 : i % 5 === 0 ? 1 : 0);
  const report = (error) => (typeof window.reportError === "function" ? window.reportError(error) : console.error(error));

  function mount(el, options = {}) {
    if (!(el instanceof Element)) throw new TypeError("obRuler.mount: el must be an element");
    const values = Array.from(options.values ?? []);
    if (values.length === 0) throw new TypeError("obRuler.mount: values must not be empty");
    live.get(el)?.destroy();

    const last = values.length - 1;
    const max = last * STOP;
    const format = typeof options.format === "function" ? options.format : String;
    // Tick heights follow the position in the list (every 5th, every 10th) unless told otherwise.
    const pickKind = typeof options.tick === "function" ? options.tick : kindOf;
    const kinds = values.map((v, i) => clamp(Number(pickKind(i, v)) | 0, 0, 2));
    const numeric = values.every((v) => typeof v === "number" && Number.isFinite(v));
    let dead = false; // destroyed: no more callbacks, frames or moves, even from inside a callback
    // A caller's error must not break a drag halfway: report it and carry on.
    const fire = (fn, ...args) => {
      if (dead || typeof fn !== "function") return;
      try {
        fn(...args);
      } catch (error) {
        report(error);
      }
    };
    const said = (v) => {
      try {
        return String(format(v));
      } catch (error) {
        report(error);
        return String(v);
      }
    };

    // ---- markup: a focusable slider holding the canvas and the fixed needle ----------------
    const ownClass = !el.classList.contains("obruler");
    el.classList.add("obruler");
    const surface = document.createElement("div");
    surface.className = "obruler-surface";
    surface.tabIndex = 0;
    surface.setAttribute("role", "slider");
    surface.setAttribute("aria-orientation", "horizontal");
    if (options.label) surface.setAttribute("aria-label", String(options.label));
    surface.setAttribute("aria-valuemin", String(numeric ? Math.min(...values) : 0));
    surface.setAttribute("aria-valuemax", String(numeric ? Math.max(...values) : last));
    const canvas = document.createElement("canvas");
    canvas.className = "obruler-ticks";
    canvas.setAttribute("aria-hidden", "true");
    const needle = document.createElement("span");
    needle.className = "obruler-needle";
    needle.setAttribute("aria-hidden", "true");
    surface.append(canvas, needle);
    el.append(surface);
    const ctx = canvas.getContext("2d");

    // ---- state ----------------------------------------------------------------------------
    let pos = clamp(Math.round(Number(options.index) || 0), 0, last) * STOP; // px under the needle
    let index = pos / STOP; // the stop under the needle, as last reported
    let anim = null; // the running glide or spring, if any
    let drag = null; // the pointer being followed, if any
    let user = false; // a motion started by the visitor runs: onSettle is owed at its end
    let moved = false; // ...and it has moved the ruler
    let notify = true; // index changes reach onStep and onChange
    let frame = 0;
    let dirty = true;
    let wheelTimer = 0;
    let width = 0; // css px
    let dpr = 1;
    let centre = 0; // device px, a whole pixel so the needle and the centred tick stay sharp
    let base = 14; // css px from the bottom to the foot of the ticks
    let ink = "#fff";
    const rounded = typeof ctx.roundRect === "function";
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionQuery.matches;

    function aria() {
      surface.setAttribute("aria-valuenow", String(numeric ? values[index] : index));
      surface.setAttribute("aria-valuetext", said(values[index]));
    }
    aria();

    /** A new motion; `byUser` motions call back and end with onSettle. */
    function begin(byUser) {
      if (!(byUser && user)) moved = false;
      user = byUser;
      notify = byUser;
    }

    /** Puts `p` under the needle; reports a change of stop right away (synchronously). */
    function moveTo(p) {
      if (p !== pos) {
        pos = p;
        moved = true;
        dirty = true;
        schedule();
      }
      const i = clamp(Math.round(p / STOP), 0, last);
      if (i === index) return;
      const dir = i > index ? 1 : -1;
      index = i;
      aria();
      if (!notify) return;
      fire(options.onStep, i, values[i], dir);
      fire(options.onChange, i, values[i]);
    }

    function finish() {
      anim = null;
      const owed = user && moved;
      user = false;
      moved = false;
      notify = true;
      if (owed) fire(options.onSettle, index, values[index]);
    }

    const nearest = (p) => clamp(Math.round(p / STOP), 0, last) * STOP;

    // ---- past the ends: the ruler gives less and less, like an iOS scroll view --------------
    const give = () => Math.max(120, width / 2);
    const stretch = (x) => (1 - 1 / ((x * 0.55) / give() + 1)) * give();
    const unstretch = (y) => (give() / 0.55) * (1 / (1 - Math.min(y, give() * 0.98) / give()) - 1);
    const rubber = (raw) => (raw < 0 ? -stretch(-raw) : raw > max ? max + stretch(raw - max) : raw);
    const unrubber = (p) => (p < 0 ? -unstretch(-p) : p > max ? max + unstretch(p - max) : p);

    // ---- motions ----------------------------------------------------------------------------
    /** Critically damped spring onto `to`: (x0 + (v0 + w·x0)·t)·e^(−w·t). No wobble from rest. */
    function spring(to, v0, w, t0 = performance.now()) {
      anim = { type: "spring", t0, to, x0: pos - to, v0, w };
      schedule();
    }

    /** From the release speed down to rest on `to` (cubic ease-out); `edge` when it runs past an end. */
    function glide(to, ms, edge) {
      anim = { type: "glide", t0: performance.now(), from: pos, to, ms, edge };
      schedule();
    }

    // After each moveTo, `anim !== a` means a callback took over (set() or destroy()): stop here.
    function advance(now) {
      const a = anim;
      const t = Math.max(0, now - a.t0);
      if (a.type === "glide") {
        const u = Math.min(1, t / a.ms);
        const p = a.from + (a.to - a.from) * (1 - (1 - u) ** 3);
        if (a.edge !== undefined && (a.to > a.edge ? p >= a.edge : p <= a.edge)) {
          // It reaches an end still moving: the speed it has left becomes a small overshoot.
          const v = (3 * (a.to - a.from) * (1 - u) ** 2) / a.ms;
          moveTo(p);
          if (anim === a) spring(a.edge, clamp(v, -EDGE_SPEED, EDGE_SPEED), BOUNCE, now);
          return;
        }
        moveTo(p);
        if (u >= 1 && anim === a) finish();
        return;
      }
      const e = Math.exp(-a.w * t);
      const b = a.v0 + a.w * a.x0;
      const x = (a.x0 + b * t) * e;
      const v = (a.v0 - a.w * b * t) * e;
      if (Math.abs(x) < 0.05 && Math.abs(v) < 0.01) {
        moveTo(a.to);
        if (anim === a) finish();
      } else moveTo(a.to + x);
    }

    /** The finger lets go at speed `v` (px/ms, positive towards the end of the list). */
    function release(v) {
      if (reduced) return snapNow();
      if (pos < 0 || pos > max) return spring(pos < 0 ? 0 : max, clamp(v, -EDGE_SPEED, EDGE_SPEED), BOUNCE);
      if (Math.abs(v) < 0.08) return settle(v);
      // Where a steady braking would stop it, then aimed at the stop nearest to that point.
      const travel = (v * Math.abs(v)) / (2 * DECEL);
      const land = pos + travel;
      if (land < 0 || land > max) return glide(land, clamp((3 * travel) / v, 120, 1600), v > 0 ? max : 0);
      const to = nearest(land);
      const ms = (3 * (to - pos)) / v; // so the glide starts exactly at the finger's speed
      if (!(ms >= 150 && ms <= 2000)) return spring(to, v, SNAP);
      glide(to, Math.min(ms, 1600));
    }

    function settle(v = 0) {
      if (reduced) return snapNow();
      const to = pos < 0 ? 0 : pos > max ? max : nearest(pos);
      if (to === pos && Math.abs(v) < 0.01) return finish();
      spring(to, v, pos < 0 || pos > max ? BOUNCE : SNAP);
    }

    function snapNow() {
      anim = null;
      moveTo(nearest(pos));
      finish();
    }

    /** The running motion's speed (px/ms), so a new target (a held arrow key) carries it on. */
    function speedNow() {
      const a = anim;
      if (!a) return 0;
      const t = Math.max(0, performance.now() - a.t0);
      if (a.type === "glide") return t >= a.ms ? 0 : (3 * (a.to - a.from) * (1 - t / a.ms) ** 2) / a.ms;
      return (a.v0 - a.w * (a.v0 + a.w * a.x0) * t) * Math.exp(-a.w * t);
    }

    function goTo(i, animate) {
      const v = speedNow();
      anim = null;
      if (!animate || reduced) {
        moveTo(i * STOP);
        finish();
      } else spring(i * STOP, v, SNAP);
    }

    // ---- drawing ----------------------------------------------------------------------------
    function schedule() {
      if (!frame && !dead) frame = requestAnimationFrame(tick);
    }

    function tick(now) {
      frame = 0;
      if (dead) return;
      if (anim) advance(now);
      if (dirty) draw();
      if (anim) schedule();
    }

    function measure() {
      if (dead) return;
      width = surface.clientWidth;
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(surface.clientHeight * dpr));
      base = parseFloat(getComputedStyle(needle).bottom) || 0;
      ink = getComputedStyle(canvas).color || ink;
      centre = Math.round(canvas.width / 2);
      // The needle on whole device pixels, centred the same way as the ticks, so it stays sharp.
      const nw = Math.max(1, Math.round(NEEDLE_W * dpr));
      needle.style.width = `${nw / dpr}px`;
      needle.style.transform = `translateX(${Math.round(centre - nw / 2) / dpr}px)`;
      dirty = true;
      draw();
    }

    function draw() {
      dirty = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!width) return;
      ctx.fillStyle = ink;
      const w = Math.max(1, Math.round(TICK_W * dpr)); // whole device pixels: sharp sides
      const foot = Math.round(canvas.height - base * dpr);
      const reach = canvas.width / 2 / dpr / STOP + 2;
      const from = Math.max(0, Math.floor(pos / STOP - reach));
      const to = Math.min(last, Math.ceil(pos / STOP + reach));
      // One path per kind of tick, each filled at its own strength.
      for (let k = 0; k < 3; k++) {
        ctx.globalAlpha = INK[k];
        ctx.beginPath();
        const h = Math.round(HEIGHTS[k] * dpr);
        for (let i = from; i <= to; i++) {
          if (kinds[i] !== k) continue;
          const x = Math.round(centre + (i * STOP - pos) * dpr - w / 2);
          if (rounded) ctx.roundRect(x, foot - h, w, h, w / 2);
          else ctx.rect(x, foot - h, w, h);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // ---- pointer: drag, flick, tap ------------------------------------------------------------
    function onDown(event) {
      if (drag || (event.pointerType === "mouse" && event.button !== 0)) return;
      const caught = anim !== null || wheelTimer !== 0; // a touch stops a running glide, like iOS
      anim = null;
      clearTimeout(wheelTimer);
      wheelTimer = 0;
      begin(true);
      // No preventDefault: the browser's own mousedown focuses the slider without a focus ring
      // (user-select: none already keeps a drag from selecting text).
      const mouse = event.pointerType === "mouse";
      drag = {
        id: event.pointerId,
        mouse,
        x0: event.clientX,
        y0: event.clientY,
        raw0: unrubber(pos),
        axis: mouse ? "x" : "",
        caught,
        far: 0,
        t0: event.timeStamp,
        track: [{ t: event.timeStamp, p: pos }],
      };
      try {
        surface.setPointerCapture(event.pointerId);
      } catch {}
    }

    function onMove(event) {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x0;
      const dy = event.clientY - drag.y0;
      drag.far = Math.max(drag.far, Math.hypot(dx, dy));
      if (!drag.axis) {
        if (drag.far < SLOP) return;
        drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (drag.axis === "y") return letGo();
        // The ruler sat still through the slop: take it off, as iOS does, instead of jumping
        // most of a stop in one frame. From here on it follows the finger 1:1. The samples
        // taken so far shift too, so a quick flick keeps its full release speed.
        const off = Math.sign(dx) * Math.min(Math.abs(dx), SLOP);
        drag.x0 += off;
        for (const sample of drag.track) sample.p += off;
      }
      surface.classList.add("is-dragging");
      const d = drag;
      moveTo(rubber(d.raw0 - (event.clientX - d.x0))); // onStep runs here, inside this pointermove
      if (drag !== d) return; // a callback ended the drag (set() or destroy())
      const track = d.track;
      track.push({ t: event.timeStamp, p: pos });
      while (track.length > 2 && event.timeStamp - track[0].t > 120) track.shift();
    }

    /** A vertical swipe: hand it to the page, which scrolls it natively. */
    function letGo() {
      const d = drag;
      drag = null;
      try {
        surface.releasePointerCapture(d.id);
      } catch {}
      if (d.caught) settle();
      else finish();
    }

    function onUp(event) {
      if (!drag || event.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      surface.classList.remove("is-dragging");
      try {
        surface.releasePointerCapture(d.id);
      } catch {}
      if (event.type !== "pointerup") return settle();
      const tap = d.far < (d.mouse ? 4 : SLOP) && event.timeStamp - d.t0 < 600;
      if (tap && !d.caught) {
        // A tap on a tick goes there.
        const offset = event.clientX - surface.getBoundingClientRect().left - centre / dpr;
        const i = clamp(Math.round((pos + offset) / STOP), 0, last);
        if (i * STOP === pos) return finish();
        return goTo(i, true);
      }
      release(speed(d, event.timeStamp));
    }

    /** Speed over the last ~100 ms of the drag; none if the finger stopped before lifting. */
    function speed(d, now) {
      const track = d.track;
      const end = track[track.length - 1];
      if (d.axis !== "x" || now - end.t > 80) return 0;
      let start = end;
      for (let k = track.length - 2; k >= 0 && end.t - track[k].t <= 100; k--) start = track[k];
      const dt = end.t - start.t;
      return dt > 0 ? clamp((end.p - start.p) / dt, -MAX_SPEED, MAX_SPEED) : 0;
    }

    // Once a touch is ours, vertical drift must not start a page scroll (iOS Safari). Not when
    // the finger is on a native control inside the ruler (obFeel.armDrag's hidden switch): that
    // switch already keeps the page still, and a cancelled touchmove skips the default handling
    // WebKit's haptic runs in, so every tick would be lost.
    function onTouchMove(event) {
      if (drag && drag.axis === "x" && event.cancelable && !(event.target instanceof HTMLInputElement)) event.preventDefault();
    }

    // ---- keyboard, wheel ------------------------------------------------------------------------
    function onKey(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return; // browser shortcuts (Alt+← = back)
      const delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 5, PageDown: -5 }[event.key];
      const from = anim && user && anim.type === "spring" ? Math.round(anim.to / STOP) : index;
      let target;
      if (delta) target = from + delta;
      else if (event.key === "Home") target = 0;
      else if (event.key === "End") target = last;
      else return;
      event.preventDefault();
      if (drag) return;
      begin(true);
      goTo(clamp(target, 0, last), true);
    }

    // A trackpad's sideways swipe (or shift + wheel) moves it; a vertical wheel scrolls the page.
    function onWheel(event) {
      if (drag) return;
      let dx = event.deltaX;
      let dy = event.deltaY;
      if (event.shiftKey && !dx) [dx, dy] = [dy, 0];
      if (Math.abs(dx) <= Math.abs(dy)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1;
      if (!wheelTimer || anim) begin(true);
      anim = null;
      moveTo(clamp(pos + dx * unit, 0, max));
      if (dead) return;
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {
        wheelTimer = 0;
        settle();
      }, 140);
    }

    // ---- page and screen changes ------------------------------------------------------------
    // A hidden page gets no frames: end any glide at once so onSettle is not left waiting.
    function onVisibility() {
      if (!document.hidden || !anim) return;
      const to = anim.type === "glide" && anim.edge !== undefined ? anim.edge : anim.to;
      anim = null;
      moveTo(nearest(to));
      finish();
    }
    const onMotion = () => {
      reduced = motionQuery.matches;
    };
    let dprQuery = null;
    function watchDpr() {
      dprQuery?.removeEventListener("change", onDpr);
      dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      dprQuery.addEventListener("change", onDpr);
    }
    function onDpr() {
      measure();
      watchDpr();
    }
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(() => measure()) : null;
    const noMenu = (event) => event.preventDefault();

    surface.addEventListener("pointerdown", onDown);
    surface.addEventListener("pointermove", onMove);
    surface.addEventListener("pointerup", onUp);
    surface.addEventListener("pointercancel", onUp);
    surface.addEventListener("lostpointercapture", onUp);
    surface.addEventListener("touchmove", onTouchMove, { passive: false });
    surface.addEventListener("keydown", onKey);
    surface.addEventListener("wheel", onWheel, { passive: false });
    surface.addEventListener("contextmenu", noMenu);
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener("change", onMotion);
    watchDpr();
    if (resize) resize.observe(surface);
    else window.addEventListener("resize", measure);
    measure();

    const api = {
      surface,
      /** Moves to stop `i`. Quiet by default (no callbacks); `notify` makes it behave like the visitor. */
      set(i, { animate = false, notify: tell = false } = {}) {
        if (dead) return;
        const target = clamp(Math.round(Number(i) || 0), 0, last);
        if (drag) {
          try {
            surface.releasePointerCapture(drag.id);
          } catch {}
          drag = null;
          surface.classList.remove("is-dragging");
        }
        clearTimeout(wheelTimer);
        wheelTimer = 0;
        begin(Boolean(tell));
        goTo(target, animate);
      },
      /** The stop under the needle, and the exact position in stops (fractional while moving). */
      get() {
        return { index, value: values[index], position: pos / STOP };
      },
      destroy() {
        if (live.get(el) !== api) return;
        live.delete(el);
        dead = true;
        cancelAnimationFrame(frame);
        frame = 0;
        clearTimeout(wheelTimer);
        anim = null;
        drag = null;
        resize?.disconnect();
        window.removeEventListener("resize", measure);
        document.removeEventListener("visibilitychange", onVisibility);
        motionQuery.removeEventListener("change", onMotion);
        dprQuery?.removeEventListener("change", onDpr);
        surface.remove();
        if (ownClass) el.classList.remove("obruler");
      },
    };
    live.set(el, api);
    return api;
  }

  window.obRuler = { mount };
})();
