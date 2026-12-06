// The kit's shape-shifting particle loader (a "working on it" screen): about 300 dots on a
// 2D canvas, placed in 3D and turning slowly, that morph from one formation to the next (a
// sphere of latitude rings, a twinkling scatter, meridian columns, a breathing ring of dashes,
// a constellation) and at the end fall into their centre, where the page can pop a check mark.
// Front dots are bigger and brighter and the top is lit as if by a spotlight. The loop stops
// while paused, while the tab is hidden and while the canvas is off screen. With reduced motion
// each formation is one still frame and done() resolves at once. No dependency.
//
//   const loader = obLoader.mount(container, { size: 260 });
//   loader.mode("scatter");   // a Promise, resolved once the dots have landed
//   await loader.done();      // resolves as the dots start to fall: pop the check now, they
//                             // fall into it; the canvas is left clear
(function () {
  "use strict";

  const MODES = ["sphere", "scatter", "meridians", "ring", "constellation"];
  /** One dot's travel in a morph, and the spread of start times: a whole morph takes 640–860 ms. */
  const MORPH_MS = 640;
  const STAGGER_MS = 220;
  /** The way in, from the centre point, when mounted or restarted after done(). */
  const INTRO_MS = 700;
  const INTRO_STAGGER_MS = 200;
  /** The final collapse (a short pull outwards, then an accelerating fall) and the glint after it. */
  const COLLAPSE_MS = 520;
  const COLLAPSE_STAGGER_MS = 70;
  const GLINT_MS = 170;
  /**
   * done() resolves this long before the last dot lands: about 120 ms in, as the pull-out turns
   * into the fall, so a check popped then is already there while the dots fall into it (the
   * reference app shows its check for the whole collapse).
   */
  const LEAD_MS = 400;
  /** Backing store cap per side, in device pixels: a page rule fighting the size cannot run away. */
  const MAX_SIDE = 2048;
  /** Sphere radius as a share of the canvas side: leaves room for the scatter shell and the bulge. */
  const RADIUS = 0.34;
  /** Camera distance in sphere radii: enough perspective to read depth, not enough to distort. */
  const CAMERA = 3.4;
  /** Turning speed, radians per second (one turn in about 18 s). */
  const SPIN = 0.34;
  /** How far the top leans towards the viewer, per formation (rings read as ellipses). */
  const TILT = { sphere: 0.34, scatter: 0.26, meridians: 0.08, ring: 0.2, constellation: 0.3, collapse: 0.3 };
  /** Dot radius and dash length, as shares of the sphere radius. */
  const DOT = 0.0195;
  const DASH = 0.13;
  /** Dots swell outwards by this much half-way through a morph, so it breathes instead of imploding. */
  const BULGE = 0.1;
  const TAU = Math.PI * 2;

  const instances = new WeakMap();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  /** A CSS-style cubic-bezier, sampled once into a table (a morph reads it 300 times a frame). */
  function bezier(x1, y1, x2, y2) {
    const SIZE = 128;
    const table = new Float32Array(SIZE + 1);
    const at = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    for (let k = 0; k <= SIZE; k++) {
      let lo = 0;
      let hi = 1;
      for (let j = 0; j < 22; j++) {
        const mid = (lo + hi) / 2;
        if (at(x1, x2, mid) < k / SIZE) lo = mid;
        else hi = mid;
      }
      table[k] = at(y1, y2, (lo + hi) / 2);
    }
    return (x) => {
      const f = clamp(x, 0, 1) * SIZE;
      const i = Math.floor(f);
      return i >= SIZE ? 1 : table[i] + (table[i + 1] - table[i]) * (f - i);
    };
  }
  /** Morphs: moving from the first frames, then a long soft landing. */
  const easeMorph = bezier(0.4, 0, 0.2, 1);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  // A short pull outwards first (7%), then a fall into the centre that speeds up to the end.
  const easeCollapse = (t) => (t < 0.15 ? -0.07 * easeOut(t / 0.15) : -0.07 + 1.07 * Math.pow((t - 0.15) / 0.85, 2.2));

  /** Small seeded random, so the formations are the same on every load. */
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rgbOf(hex) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return null;
    const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  /** Any CSS colour as [r, g, b] (0..255), or null. Hex and rgb() are read here; anything else
   *  the browser knows (a name, hsl(), oklch()...) is painted once on a 1 x 1 canvas. */
  let probe = null;
  function toRGB(value) {
    const text = String(value == null ? "" : value).trim();
    if (!text) return null;
    const hex = rgbOf(text);
    if (hex) return hex;
    const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text);
    if (m) return [m[1], m[2], m[3]].map((v) => clamp(Math.round(Number(v)), 0, 255));
    try {
      if (!probe) {
        const c = document.createElement("canvas");
        c.width = c.height = 1;
        probe = c.getContext("2d", { willReadFrequently: true });
      }
      probe.clearRect(0, 0, 1, 1);
      // An unknown colour leaves this transparent one in place: nothing is drawn, null below.
      probe.fillStyle = "rgba(0,0,0,0)";
      probe.fillStyle = text;
      probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      return d[3] ? [d[0], d[1], d[2]] : null;
    } catch {
      return null;
    }
  }
  /** From `base` towards `to` by k (0..1). */
  const mixRGB = (base, to, k) => base.map((c, i) => Math.round(c + (to[i] - c) * k));
  const css = (rgb, a) => (a === undefined ? `rgb(${rgb.join(",")})` : `rgba(${rgb.join(",")},${a})`);
  // Media query listeners, with the old addListener form for Safari before 14.
  const listen = (mq, fn) => (mq.addEventListener ? mq.addEventListener("change", fn) : mq.addListener(fn));
  const unlisten = (mq, fn) => (mq.removeEventListener ? mq.removeEventListener("change", fn) : mq.removeListener(fn));

  // ---- formations ---------------------------------------------------------------------------
  // Each formation is a list of n slots. The first `shown` slots are the visible ones; the rest
  // hold dots that fade out (they still travel, so they leave smoothly). place(slot, t, out)
  // gives a slot's position at time t, in world space (it turns with the sphere) or, for a
  // `fixed` formation, in view space (it faces the camera).
  function slots(n, name) {
    const f = () => new Float32Array(n);
    return { name, n, shown: n, fixed: false, edges: null, x: f(), y: f(), z: f(), size: f(), alpha: f(), dash: f(), ph: f(), fq: f() };
  }

  function sphere(n) {
    const L = slots(n, "sphere");
    const rings = clamp(Math.round(Math.sqrt(n / 2.1)), 6, 14);
    // Dots per latitude ring in proportion to its circumference, rounded so they add up to n.
    const lat = [];
    const exact = [];
    let total = 0;
    for (let k = 0; k < rings; k++) {
      lat.push(-Math.PI / 2 + ((k + 0.5) * Math.PI) / rings);
      total += Math.cos(lat[k]);
    }
    for (let k = 0; k < rings; k++) exact.push((n * Math.cos(lat[k])) / total);
    const count = exact.map(Math.floor);
    let left = n - count.reduce((a, b) => a + b, 0);
    const byRest = exact.map((v, k) => k).sort((a, b) => exact[b] - count[b] - (exact[a] - count[a]));
    for (let j = 0; left > 0; j = (j + 1) % rings, left--) count[byRest[j]]++;
    let s = 0;
    for (let k = 0; k < rings; k++) {
      const c = Math.cos(lat[k]);
      for (let j = 0; j < count[k]; j++, s++) {
        // Each ring starts a little further round, so the dots never line up into columns.
        const a = (TAU * j) / count[k] + k * 0.41;
        L.x[s] = c * Math.cos(a);
        L.y[s] = Math.sin(lat[k]);
        L.z[s] = c * Math.sin(a);
        L.size[s] = 1;
        L.alpha[s] = 0.82;
      }
    }
    L.place = (i, t, o) => {
      o.x = L.x[i];
      o.y = L.y[i];
      o.z = L.z[i];
      o.size = L.size[i];
      o.alpha = L.alpha[i];
      o.dash = 0;
    };
    return L;
  }

  function scatter(n, rand) {
    const L = slots(n, "scatter");
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1;
      const a = rand() * TAU;
      const r = 0.8 + 0.32 * rand();
      const s = Math.sqrt(1 - u * u);
      L.x[i] = s * Math.cos(a) * r;
      L.y[i] = u * r;
      L.z[i] = s * Math.sin(a) * r;
      L.size[i] = 0.62 + Math.pow(rand(), 2) * 1.05;
      L.alpha[i] = 1.2;
      L.ph[i] = rand() * TAU;
      L.fq[i] = 1.4 + rand() * 2.6;
    }
    // Each dot drifts a little on its own and twinkles at its own pace.
    L.place = (i, t, o) => {
      const ph = L.ph[i];
      const fq = L.fq[i];
      o.x = L.x[i] + 0.04 * Math.sin(t * 0.55 * fq + ph);
      o.y = L.y[i] + 0.04 * Math.sin(t * 0.47 * fq + ph * 1.7);
      o.z = L.z[i] + 0.04 * Math.sin(t * 0.51 * fq + ph * 2.3);
      const tw = 0.5 + 0.5 * Math.sin(t * fq + ph);
      o.alpha = L.alpha[i] * (0.3 + 0.7 * tw * tw);
      o.size = L.size[i] * (0.85 + 0.25 * tw);
      o.dash = 0;
    };
    return L;
  }

  function meridians(n) {
    const L = slots(n, "meridians");
    const cols = clamp(Math.round(Math.sqrt(n / 1.1)), 6, 16);
    const per = Math.max(4, Math.floor(n / cols));
    let s = 0;
    for (let m = 0; m < cols && s + per <= n; m++) {
      const lon = (TAU * m) / cols;
      // Up to 70° only, and dimmer towards the ends, so the columns do not crowd into a crown.
      for (let j = 0; j < per; j++, s++) {
        const lat = -1.22 + (2.44 * j) / (per - 1);
        L.x[s] = Math.cos(lat) * Math.cos(lon);
        L.y[s] = Math.sin(lat);
        L.z[s] = Math.cos(lat) * Math.sin(lon);
        L.size[s] = 1.05;
        L.alpha[s] = 0.6 + 0.45 * Math.cos(lat);
      }
    }
    L.shown = s;
    // The few dots left over hide at the poles, where the columns meet.
    for (let k = 0; s < n; s++, k++) {
      L.y[s] = k % 2 ? 0.985 : -0.985;
      L.size[s] = 0.3;
      L.alpha[s] = 0;
    }
    L.place = (i, t, o) => {
      o.x = L.x[i];
      o.y = L.y[i];
      o.z = L.z[i];
      o.size = L.size[i];
      o.alpha = L.alpha[i];
      o.dash = 0;
    };
    return L;
  }

  function ring(n, rand) {
    const L = slots(n, "ring");
    L.fixed = true;
    const shown = Math.min(64, n);
    L.shown = shown;
    for (let i = 0; i < n; i++) {
      const on = i < shown;
      L.ph[i] = on ? (TAU * i) / shown : rand() * TAU;
      L.size[i] = on ? 1.12 : 0.25;
      L.alpha[i] = on ? 1.2 : 0;
      L.dash[i] = 1;
    }
    // A ring of radial dashes facing the camera, breathing and wobbling like a soft blob.
    L.place = (i, t, o) => {
      const a = L.ph[i] + t * 0.12;
      const r =
        0.9 *
        (1 + 0.055 * Math.sin(2 * a + 1.25 * t) + 0.04 * Math.sin(3 * a - 0.85 * t + 1.1) + 0.022 * Math.sin(5 * a + 1.9 * t + 0.4)) *
        (1 + 0.035 * Math.sin(t * 2.4));
      o.x = Math.cos(a) * r;
      o.y = Math.sin(a) * r;
      o.z = 0;
      o.size = L.size[i];
      o.alpha = L.alpha[i];
      o.dash = L.dash[i];
    };
    return L;
  }

  function constellation(n, rand) {
    const L = slots(n, "constellation");
    const shown = Math.min(64, Math.max(8, Math.round(n * 0.22)));
    L.shown = shown;
    for (let i = 0; i < shown; i++) {
      // Evenly spread nodes (a Fibonacci sphere), then nudged so it does not look like a grid.
      const y = 1 - (2 * (i + 0.5)) / shown;
      const c = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      let x = c * Math.cos(a) + (rand() - 0.5) * 0.36;
      let yy = y + (rand() - 0.5) * 0.36;
      let z = c * Math.sin(a) + (rand() - 0.5) * 0.36;
      const r = (0.88 + 0.14 * rand()) / Math.hypot(x, yy, z);
      L.x[i] = x * r;
      L.y[i] = yy * r;
      L.z[i] = z * r;
      const kind = rand();
      L.size[i] = kind < 0.16 ? 1.95 : kind < 0.5 ? 1.35 : 0.85;
      L.alpha[i] = kind < 0.16 ? 1.25 : kind < 0.5 ? 1.05 : 0.8;
      L.ph[i] = rand() * TAU;
      L.fq[i] = 1 + rand() * 1.6;
    }
    // The other dots sink inside the sphere while they fade out.
    for (let i = shown; i < n; i++) {
      const u = rand() * 2 - 1;
      const a = rand() * TAU;
      const r = 0.25 + 0.3 * rand();
      const s = Math.sqrt(1 - u * u);
      L.x[i] = s * Math.cos(a) * r;
      L.y[i] = u * r;
      L.z[i] = s * Math.sin(a) * r;
      L.size[i] = 0.3;
      L.alpha[i] = 0;
    }
    // Lines: each node to its two nearest neighbours, a third for about a third of them.
    const pairs = new Set();
    for (let i = 0; i < shown; i++) {
      const near = [];
      for (let j = 0; j < shown; j++) {
        if (j !== i) near.push([(L.x[i] - L.x[j]) ** 2 + (L.y[i] - L.y[j]) ** 2 + (L.z[i] - L.z[j]) ** 2, j]);
      }
      near.sort((p, q) => p[0] - q[0]);
      const take = rand() < 0.35 ? 3 : 2;
      for (let k = 0; k < take; k++) {
        const j = near[k][1];
        pairs.add(i < j ? i * 65536 + j : j * 65536 + i);
      }
    }
    L.edges = Uint16Array.from([...pairs].flatMap((p) => [Math.floor(p / 65536), p % 65536]));
    // The big nodes pulse gently.
    L.place = (i, t, o) => {
      o.x = L.x[i];
      o.y = L.y[i];
      o.z = L.z[i];
      o.size = L.size[i] > 1.5 ? L.size[i] * (1 + 0.1 * Math.sin(t * L.fq[i] + L.ph[i])) : L.size[i];
      o.alpha = L.alpha[i];
      o.dash = 0;
    };
    return L;
  }

  /** Everything into the centre point; dots that were hidden stay hidden. */
  function collapse(n, from) {
    const L = slots(n, "collapse");
    for (let i = 0; i < n; i++) {
      L.size[i] = 0.7;
      L.alpha[i] = from[i] > 0.05 ? 1.25 : 0;
    }
    L.place = (i, t, o) => {
      o.x = 0;
      o.y = 0;
      o.z = 0;
      o.size = L.size[i];
      o.alpha = L.alpha[i];
      o.dash = 0;
    };
    return L;
  }

  // ---- mount ----------------------------------------------------------------------------------
  /**
   * mount(target, opts) → { mode, done, pause, resume, destroy, current, canvas }
   * target: a <canvas>, or a container that gets one. opts: size (CSS px of the square, else the
   * element's own CSS size, 260 by default), mode ("sphere"), count (300), color (the dots'
   * colour, any CSS colour; by default the --ob-text custom property where the loader sits, else
   * white), tint (a colour the lit dots warm towards, none by default), tintStrength (0.28),
   * spotlight (true), intro (true: the dots come out of the centre), speed (turning speed,
   * rad/s), reduced (default: the prefers-reduced-motion query).
   */
  function mount(target, opts) {
    if (!target || !target.nodeType) throw new TypeError("obLoader.mount needs a canvas or a container element");
    opts = opts || {};
    if (instances.has(target)) instances.get(target).destroy();

    const own = !(target instanceof HTMLCanvasElement);
    const canvas = own ? document.createElement("canvas") : target;
    const root = own ? target : canvas;
    // What destroy() puts back: a given canvas's own bitmap size, and no empty style attribute.
    const attrs = own ? null : [canvas.getAttribute("width"), canvas.getAttribute("height")];
    const styled = root.hasAttribute("style");
    root.classList.add("ob-loader");
    if (own) {
      canvas.className = "ob-loader__canvas";
      target.appendChild(canvas);
    } else {
      canvas.classList.add("ob-loader--canvas");
    }
    if (opts.size > 0) root.style.setProperty("--ob-loader-size", `${opts.size}px`);
    const hadAria = canvas.hasAttribute("aria-hidden");
    if (!hadAria && !canvas.hasAttribute("aria-label")) canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");

    const n = clamp(Math.round(opts.count || 300), 40, 800);
    const rand = seeded(0x0b10c5);
    const speed = opts.speed > 0 ? opts.speed : SPIN;
    const spotlight = opts.spotlight !== false;
    // The dots' own colour: the option, else the theme's text colour where the loader sits.
    let themed = "";
    try {
      themed = getComputedStyle(root).getPropertyValue("--ob-text");
    } catch {}
    const baseRGB = toRGB(opts.color) || toRGB(themed) || [255, 255, 255];
    const tintRGB = toRGB(opts.tint);
    const tintK = tintRGB ? clamp(Number.isFinite(opts.tintStrength) ? opts.tintStrength : 0.28, 0, 1) : 0;
    // Six shades from the base colour towards the tint (see the shading in draw()).
    const shades = [];
    for (let k = 0; k <= 5; k++) shades.push(css(tintRGB ? mixRGB(baseRGB, tintRGB, (tintK * k) / 5) : baseRGB));
    const lineColor = css(tintRGB ? mixRGB(baseRGB, tintRGB, tintK * 0.5) : baseRGB);
    const glowRGB = tintRGB ? mixRGB(baseRGB, tintRGB, 0.55) : baseRGB;

    const media = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let reduced = typeof opts.reduced === "boolean" ? opts.reduced : !!(media && media.matches);

    const layouts = {
      sphere: sphere(n),
      scatter: scatter(n, rand),
      meridians: meridians(n),
      ring: ring(n, rand),
      constellation: constellation(n, rand),
    };

    // Per dot: where it comes from (a*), which slot of the formation it goes to, when it starts,
    // and what it looks like this frame (v*: view space; s*: on screen).
    const f32 = () => new Float32Array(n);
    const ax = f32(), ay = f32(), az = f32(), as = f32(), aa = f32(), ad = f32();
    const afix = new Uint8Array(n);
    const start = new Float64Array(n);
    const dur = new Float32Array(n).fill(1);
    const assign = new Uint16Array(n);
    const vx = f32(), vy = f32(), vz = f32(), vs = f32(), va = f32(), vd = f32();
    const sx = f32(), sy = f32(), sr = f32(), sa = f32();
    const landed = f32(); // each dot's progress in the current morph, 0..1
    const sc = new Uint8Array(n);
    const qx = f32(), qy = f32(), qz = f32();
    const order = new Uint16Array(n);
    for (let i = 0; i < n; i++) {
      order[i] = i;
      assign[i] = i;
      vs[i] = 0.4;
    }
    const o = { x: 0, y: 0, z: 0, size: 0, alpha: 0, dash: 0 };

    let name = MODES.includes(opts.mode) ? opts.mode : "sphere";
    let layout = layouts[name];
    let ease = easeMorph;
    let bulge = BULGE;
    let clock = 0;
    let last = 0;
    let raf = 0;
    let spin = 0.55;
    let tilt = TILT[name];
    let tiltFrom = tilt;
    let tiltStart = -1e9;
    let glowK = 0;
    let lineK = 0;
    let edgeDots = null;
    let core = 0;
    let modeAt = 0;
    let morphEnd = 0;
    let morph = null; // { resolve, timer } of the pending mode() promise
    let ending = null; // { at, lead, resolve, timer, resolved } while collapsing
    let finished = false;
    let paused = false;
    let hidden = document.visibilityState === "hidden";
    let onscreen = true;
    let destroyed = false;
    let w = 0, h = 0, cx = 0, cy = 0, R = 0;
    let glow = null;

    // Rotation: a turn about the vertical axis (spin), then the top tipped towards the viewer (tilt).
    let cs = 1, sn = 0, ct = 1, st = 0;
    const angles = () => {
      cs = Math.cos(spin);
      sn = Math.sin(spin);
      ct = Math.cos(tilt);
      st = Math.sin(tilt);
    };
    const toView = (x, y, z, out) => {
      const x1 = x * cs + z * sn;
      const z1 = -x * sn + z * cs;
      out.x = x1;
      out.y = y * ct - z1 * st;
      out.z = y * st + z1 * ct;
    };
    const toWorld = (x, y, z, out) => {
      const y1 = y * ct + z * st;
      const z1 = -y * st + z * ct;
      out.x = x * cs - z1 * sn;
      out.y = y1;
      out.z = x * sn + z1 * cs;
    };
    const p3 = { x: 0, y: 0, z: 0 };

    // ---- size: CSS box × device pixels, kept in step by a ResizeObserver ----------------------
    function measure(entry) {
      let cw, ch, pw, ph;
      if (entry) {
        cw = entry.contentRect.width;
        ch = entry.contentRect.height;
        const box = entry.devicePixelContentBoxSize && entry.devicePixelContentBoxSize[0];
        if (box) {
          pw = box.inlineSize;
          ph = box.blockSize;
        }
      } else {
        // Layout size, not the on-screen box: a page scaling the loader in must not shrink it.
        cw = canvas.clientWidth;
        ch = canvas.clientHeight;
      }
      // The device box gives exact pixels; it is trusted only when it agrees with the pixel
      // ratio (device emulation reports the host's ratio there), and the ratio is capped at 3.
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      if (!pw || Math.abs(pw - cw * dpr) > 2 || Math.abs(ph - ch * dpr) > 2) {
        pw = Math.round(cw * dpr);
        ph = Math.round(ch * dpr);
      }
      pw = Math.min(pw, MAX_SIDE);
      ph = Math.min(ph, MAX_SIDE);
      w = cw;
      h = ch;
      if (!(w > 0 && h > 0)) return;
      if (canvas.width !== pw || canvas.height !== ph) {
        const before = canvas.clientWidth;
        canvas.width = pw;
        canvas.height = ph;
        // Without ob-loader.css (a 404, a stale cache) the canvas takes its bitmap size as its
        // CSS size, so each resize would grow it 3x again: pin it to a CSS square, once.
        if (!pinned && Math.abs(canvas.clientWidth - before) > 1) return pin();
      }
      ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
      cx = w / 2;
      cy = h / 2;
      R = Math.min(w, h) * RADIUS;
      if (spotlight) paintGlow();
      // Setting the size wiped the canvas: draw again now if the loop is not about to.
      if (!raf) reduced ? still() : draw();
    }

    let pinned = false;
    const PINNED = ["display", "width", "max-width", "height", "aspect-ratio"];
    function pin() {
      pinned = true;
      const s = canvas.style;
      s.display = "block";
      s.width = `${opts.size > 0 ? opts.size : 260}px`;
      s.maxWidth = "100%";
      s.height = "auto";
      s.aspectRatio = "1 / 1";
      measure(null);
    }

    /**
     * The spotlight: a soft cap of light on the top of the sphere, as if falling from above. It
     * is painted once per size into a half-resolution canvas (it is all blur) and faded out
     * before every edge, so the square never shows.
     */
    function paintGlow() {
      glow = glow || document.createElement("canvas");
      const gw = Math.max(1, Math.round(w / 2));
      const gh = Math.max(1, Math.round(h / 2));
      glow.width = gw;
      glow.height = gh;
      const g = glow.getContext("2d");
      g.setTransform(gw / w, 0, 0, gh / h, 0, 0);
      g.save();
      g.translate(cx, cy - R * 0.9);
      g.scale(1, 1.3);
      const light = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.05);
      light.addColorStop(0, css(glowRGB, 0.11));
      light.addColorStop(0.4, css(glowRGB, 0.055));
      light.addColorStop(0.75, css(glowRGB, 0.015));
      light.addColorStop(1, css(glowRGB, 0));
      g.fillStyle = light;
      g.fillRect(-w, -h, w * 2, h * 2);
      g.restore();
      g.globalCompositeOperation = "destination-in";
      const fade = g.createLinearGradient(0, 0, 0, h);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(0.14, "rgba(0,0,0,1)");
      fade.addColorStop(0.55, "rgba(0,0,0,1)");
      fade.addColorStop(0.82, "rgba(0,0,0,0)");
      g.fillStyle = fade;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over";
    }

    let ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver((entries) => measure(entries[entries.length - 1]));
      try {
        ro.observe(canvas, { box: "device-pixel-content-box" });
      } catch {
        ro.observe(canvas);
      }
    } else {
      window.addEventListener("resize", onResize);
    }
    function onResize() {
      measure(null);
    }
    // A zoom changes the device pixels without changing the CSS size (Safari has no device box).
    let dprQuery = null;
    const watchDpr = () => {
      if (dprQuery) unlisten(dprQuery, onDpr);
      dprQuery = window.matchMedia ? window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`) : null;
      if (dprQuery) listen(dprQuery, onDpr);
    };
    function onDpr() {
      measure(null);
      watchDpr();
    }
    watchDpr();

    let io = null;
    if (window.IntersectionObserver) {
      io = new IntersectionObserver((entries) => {
        onscreen = entries[entries.length - 1].isIntersecting;
        sync();
      });
      io.observe(canvas);
    }
    function onVisibility() {
      hidden = document.visibilityState === "hidden";
      sync();
    }
    document.addEventListener("visibilitychange", onVisibility);
    function onMotionPref() {
      if (typeof opts.reduced === "boolean") return;
      reduced = media.matches;
      if (reduced) {
        if (ending) finish();
        resolveMorph();
        sync();
        still();
      } else {
        sync();
      }
    }
    if (media) listen(media, onMotionPref);

    // ---- the loop -------------------------------------------------------------------------------
    const running = () => !reduced && !paused && !hidden && onscreen && !finished && !destroyed;
    function sync() {
      if (running()) {
        if (!raf) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
        return;
      }
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      // A collapse nobody can watch ends now, so whoever awaits done() is not kept waiting.
      if (ending) finish();
    }

    function frame(now) {
      raf = 0;
      // Never jump more than 3 frames' worth, so a stall or a hidden tab does not skip a morph.
      const dt = last ? Math.min(now - last, 48) : 16.7;
      last = now;
      clock += dt;
      const sinceEnd = ending ? clock - ending.at : 0;
      spin += (dt / 1000) * speed * (ending ? 1 + 6 * clamp(sinceEnd / COLLAPSE_MS, 0, 1) ** 2 : 1);
      tilt = tiltFrom + (TILT[layout.name] - tiltFrom) * easeInOut(clamp((clock - tiltStart) / 800, 0, 1));
      const glowTo = ending ? 0 : 1;
      glowK += (glowTo - glowK) * (1 - Math.exp(-dt / (ending ? 120 : 260)));
      // Lines join in once the nodes are nearly in place, and leave quickly.
      const lineTo = layout.name === "constellation" && clock - modeAt > 300 ? 1 : 0;
      lineK += (lineTo - lineK) * (1 - Math.exp(-dt / (lineTo ? 200 : 90)));
      if (layout.name !== "constellation" && lineK < 0.01) edgeDots = null;
      const arrived = compute(clock / 1000);
      if (ending) core = sinceEnd < COLLAPSE_MS ? arrived / n : 1 - (sinceEnd - COLLAPSE_MS) / GLINT_MS;
      draw();
      if (morph && clock >= morphEnd) resolveMorph();
      if (ending) {
        if (!ending.resolved && sinceEnd >= COLLAPSE_MS - ending.lead) {
          ending.resolved = true;
          ending.resolve();
        }
        if (sinceEnd >= COLLAPSE_MS + GLINT_MS) return finish();
      }
      if (running()) raf = requestAnimationFrame(frame);
    }

    /** Where every dot is this frame (view space), its size, opacity and dash; counts arrivals. */
    function compute(t) {
      angles();
      let arrived = 0;
      const L = layout;
      for (let i = 0; i < n; i++) {
        const p = clamp((clock - start[i]) / dur[i], 0, 1);
        if (p >= 1) arrived++;
        landed[i] = p;
        const e = p >= 1 ? 1 : ease(p);
        L.place(assign[i], t, o);
        let tx = o.x, ty = o.y, tz = o.z;
        if (!L.fixed) {
          toView(tx, ty, tz, p3);
          tx = p3.x;
          ty = p3.y;
          tz = p3.z;
        }
        let fx = ax[i], fy = ay[i], fz = az[i];
        if (e < 1) {
          if (!afix[i]) {
            toView(fx, fy, fz, p3);
            fx = p3.x;
            fy = p3.y;
            fz = p3.z;
          }
          const k = 1 + bulge * Math.sin(Math.PI * clamp(e, 0, 1));
          vx[i] = (fx + (tx - fx) * e) * k;
          vy[i] = (fy + (ty - fy) * e) * k;
          vz[i] = (fz + (tz - fz) * e) * k;
          vs[i] = Math.max(0, as[i] + (o.size - as[i]) * e);
          // Dots on their way out fade early; dashes form only as dots land (and melt as they
          // leave), so a morph never looks like a cloud of streaks.
          const ea = o.alpha < aa[i] ? Math.min(1, e * 1.6) : e;
          const ed = o.dash > ad[i] ? smooth(0.55, 1, e) : smooth(0, 0.45, e);
          va[i] = Math.max(0, aa[i] + (o.alpha - aa[i]) * ea);
          vd[i] = clamp(ad[i] + (o.dash - ad[i]) * ed, 0, 1);
        } else {
          vx[i] = tx;
          vy[i] = ty;
          vz[i] = tz;
          vs[i] = o.size;
          va[i] = o.alpha;
          vd[i] = o.dash;
        }
      }
      return arrived;
    }

    function draw() {
      if (!(w > 0 && R > 0)) return;
      ctx.clearRect(0, 0, w, h);
      if (finished) return;
      ctx.globalAlpha = 1;
      if (spotlight && glow && glowK > 0.01) {
        ctx.globalAlpha = glowK;
        ctx.drawImage(glow, 0, 0, w, h);
      }
      // Project, then shade by depth (front: bigger, brighter) and by the light from the top.
      for (let i = 0; i < n; i++) {
        const z = vz[i];
        const persp = CAMERA / (CAMERA - z);
        sx[i] = cx + vx[i] * R * persp;
        sy[i] = cy - vy[i] * R * persp;
        const d = clamp((z + 1) * 0.5, 0, 1);
        const lit = smooth(-0.7, 0.95, vy[i]);
        sr[i] = R * DOT * vs[i] * (0.55 + 0.7 * d);
        sa[i] = Math.min(1, va[i] * (0.14 + 0.86 * Math.pow(d, 1.25)) * (0.62 + 0.5 * lit));
        // The tint rides on the light: lit dots at the top front warm up, shaded ones stay grey.
        sc[i] = tintRGB ? Math.round(5 * (0.25 + 0.75 * lit) * (0.6 + 0.4 * d)) : 0;
      }
      // Back to front: front dots are drawn last, over the ones behind.
      for (let a = 1; a < n; a++) {
        const v = order[a];
        const z = vz[v];
        let b = a - 1;
        while (b >= 0 && vz[order[b]] > z) {
          order[b + 1] = order[b];
          b--;
        }
        order[b + 1] = v;
      }
      if (edgeDots && lineK > 0.01) {
        const forming = layout.name === "constellation";
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = Math.max(0.6, R * 0.0085);
        for (let k = 0; k < edgeDots.length; k += 2) {
          const p = edgeDots[k];
          const q = edgeDots[k + 1];
          // Entering, a line draws in as both its ends land, never across the sphere mid-flight.
          const both = forming ? Math.min(landed[p], landed[q]) ** 3 : 1;
          const al = lineK * 0.42 * Math.min(sa[p], sa[q]) * both;
          if (al < 0.01) continue;
          ctx.globalAlpha = al;
          ctx.beginPath();
          ctx.moveTo(sx[p], sy[p]);
          ctx.lineTo(sx[q], sy[q]);
          ctx.stroke();
        }
      }
      ctx.lineCap = "round";
      for (let k = 0; k < n; k++) {
        const i = order[k];
        const a = sa[i];
        const r = sr[i];
        if (a < 0.008 || r < 0.12) continue;
        ctx.globalAlpha = a;
        const shade = shades[sc[i]];
        if (vd[i] > 0.03) {
          // A dash pointing away from the centre; dots stretch into dashes as they reach the ring.
          let dx = sx[i] - cx;
          let dy = sy[i] - cy;
          const len = Math.hypot(dx, dy) || 1;
          dx /= len;
          dy /= len;
          const half = vd[i] * R * DASH * 0.5;
          ctx.strokeStyle = shade;
          ctx.lineWidth = r * 2;
          ctx.beginPath();
          ctx.moveTo(sx[i] - dx * half, sy[i] - dy * half);
          ctx.lineTo(sx[i] + dx * half, sy[i] + dy * half);
          ctx.stroke();
        } else {
          ctx.fillStyle = shade;
          ctx.beginPath();
          ctx.arc(sx[i], sy[i], r, 0, TAU);
          ctx.fill();
        }
      }
      // The collapse lights a small core as the dots arrive; it fades right after.
      if (ending && core > 0.01) {
        const c = clamp(core, 0, 1);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * (0.1 + 0.16 * c));
        g.addColorStop(0, css(glowRGB, 0.95 * c));
        g.addColorStop(0.3, css(glowRGB, 0.35 * c));
        g.addColorStop(1, css(glowRGB, 0));
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, R * (0.1 + 0.16 * c), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /** Reduced motion: the formation as one still frame, at a fixed angle. */
    function still() {
      if (finished || destroyed) {
        if (w > 0) ctx.clearRect(0, 0, w, h);
        return;
      }
      for (let i = 0; i < n; i++) {
        assign[i] = i;
        start[i] = -1e9;
      }
      spin = 0.55;
      tilt = tiltFrom = TILT[layout.name];
      glowK = 1;
      core = 0;
      lineK = layout.edges ? 1 : 0;
      edgeDots = layout.edges;
      compute(0);
      draw();
    }

    // ---- morphs -----------------------------------------------------------------------------------
    /** Starts every dot towards `next` from wherever it is now, each to the nearest free slot. */
    function retarget(next, kind) {
      angles();
      const world = !next.fixed;
      for (let i = 0; i < n; i++) {
        if (world) {
          toWorld(vx[i], vy[i], vz[i], p3);
          ax[i] = p3.x;
          ay[i] = p3.y;
          az[i] = p3.z;
        } else {
          ax[i] = vx[i];
          ay[i] = vy[i];
          az[i] = vz[i];
        }
        afix[i] = world ? 0 : 1;
        as[i] = vs[i];
        aa[i] = va[i];
        ad[i] = vd[i];
      }
      tiltFrom = tilt;
      tiltStart = clock;
      if (kind === "collapse") {
        for (let i = 0; i < n; i++) assign[i] = i;
      } else {
        match(next);
      }
      const stagger = kind === "collapse" ? COLLAPSE_STAGGER_MS : kind === "intro" ? INTRO_STAGGER_MS : STAGGER_MS;
      const travel = kind === "collapse" ? COLLAPSE_MS - COLLAPSE_STAGGER_MS : kind === "intro" ? INTRO_MS : MORPH_MS;
      for (let i = 0; i < n; i++) {
        // Mostly random, a little top-first, as if the light from above set them moving.
        const top = 1 - clamp((vy[i] + 1) / 2, 0, 1);
        start[i] = clock + stagger * (kind === "morph" ? 0.55 * rand() + 0.45 * top : rand());
        dur[i] = travel;
      }
      ease = kind === "collapse" ? easeCollapse : kind === "intro" ? easeOut : easeMorph;
      bulge = kind === "collapse" ? 0 : BULGE;
      layout = next;
      modeAt = clock;
      morphEnd = clock + stagger + travel;
      if (next.edges) {
        const dotOf = new Uint16Array(n);
        for (let i = 0; i < n; i++) dotOf[assign[i]] = i;
        edgeDots = next.edges.map((s) => dotOf[s]);
      }
    }

    /** Greedy nearest assignment of slots to dots (visible slots first), then a few swaps. */
    function match(next) {
      const t = clock / 1000;
      const keep = tilt;
      tilt = TILT[next.name];
      angles();
      for (let s = 0; s < n; s++) {
        next.place(s, t, o);
        if (next.fixed) {
          qx[s] = o.x;
          qy[s] = o.y;
          qz[s] = o.z;
        } else {
          toView(o.x, o.y, o.z, p3);
          qx[s] = p3.x;
          qy[s] = p3.y;
          qz[s] = p3.z;
        }
      }
      tilt = keep;
      angles();
      const slotOrder = [];
      const shuffle = (from, to) => {
        const part = [];
        for (let s = from; s < to; s++) part.push(s);
        for (let k = part.length - 1; k > 0; k--) {
          const j = Math.floor(rand() * (k + 1));
          const tmp = part[k];
          part[k] = part[j];
          part[j] = tmp;
        }
        slotOrder.push(...part);
      };
      shuffle(0, next.shown);
      shuffle(next.shown, n);
      const taken = new Uint8Array(n);
      const d2 = (i, s) => (vx[i] - qx[s]) ** 2 + (vy[i] - qy[s]) ** 2 + 0.5 * (vz[i] - qz[s]) ** 2;
      for (const s of slotOrder) {
        let best = -1;
        let bd = Infinity;
        for (let i = 0; i < n; i++) {
          if (taken[i]) continue;
          const d = d2(i, s);
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
        taken[best] = 1;
        assign[best] = s;
      }
      // Greedy leaves a few long trips at the end: swap pairs whenever that shortens them.
      for (let k = 0; k < n * 6; k++) {
        const a = Math.floor(rand() * n);
        const b = Math.floor(rand() * n);
        const sa_ = assign[a];
        const sb_ = assign[b];
        if (d2(a, sb_) + d2(b, sa_) < d2(a, sa_) + d2(b, sb_)) {
          assign[a] = sb_;
          assign[b] = sa_;
        }
      }
    }

    /** The promise of the formation on its way, settled when its last dot lands (see frame()). */
    function pend() {
      const pending = {};
      pending.promise = new Promise((resolve) => (pending.resolve = resolve));
      // A safety net in wall-clock time: the loop may be stopped (hidden, off screen, paused).
      pending.timer = setTimeout(resolveMorph, morphEnd - clock + 400);
      morph = pending;
      return pending.promise;
    }

    function resolveMorph() {
      if (!morph) return;
      clearTimeout(morph.timer);
      const done = morph.resolve;
      morph = null;
      done();
    }

    /** Ends the collapse now: clear canvas, loop stopped, promise resolved. */
    function finish() {
      const e = ending;
      ending = null;
      finished = true;
      core = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (w > 0) ctx.clearRect(0, 0, w, h);
      if (e) {
        clearTimeout(e.timer);
        if (!e.resolved) {
          e.resolved = true;
          e.resolve();
        }
      }
    }

    function setMode(next) {
      if (destroyed) return Promise.resolve();
      if (!MODES.includes(next)) {
        console.warn(`obLoader: unknown mode "${next}" (known: ${MODES.join(", ")})`);
        return Promise.resolve();
      }
      const restart = finished || !!ending;
      if (next === name && !restart) return morph ? morph.promise : Promise.resolve();
      if (ending) finish();
      resolveMorph();
      name = next;
      if (reduced) {
        finished = false;
        layout = layouts[next];
        still();
        return Promise.resolve();
      }
      if (restart) {
        // Out of the centre again, as at mount.
        finished = false;
        for (let i = 0; i < n; i++) {
          vx[i] = vy[i] = vz[i] = 0;
          vs[i] = 0.4;
          va[i] = 0;
          vd[i] = 0;
        }
        glowK = 0;
        lineK = 0;
        edgeDots = null;
      }
      retarget(layouts[next], restart ? "intro" : "morph");
      const promise = pend();
      sync();
      return promise;
    }

    function done(options) {
      if (destroyed || finished) return Promise.resolve();
      if (ending) return ending.promise;
      resolveMorph();
      name = "done";
      // Nothing to watch (reduced motion, paused, hidden, off screen): clear at once.
      if (reduced || !running() || !(w > 0)) {
        finish();
        return Promise.resolve();
      }
      const lead = clamp(options && Number.isFinite(options.lead) ? options.lead : LEAD_MS, 0, COLLAPSE_MS);
      const next = collapse(n, va);
      retarget(next, "collapse");
      ending = { at: clock, lead, resolved: false };
      ending.promise = new Promise((resolve) => (ending.resolve = resolve));
      ending.timer = setTimeout(finish, COLLAPSE_MS + GLINT_MS + 400);
      return ending.promise;
    }

    function destroy() {
      if (destroyed) return;
      if (ending) finish();
      resolveMorph();
      destroyed = true;
      sync();
      if (ro) ro.disconnect();
      else window.removeEventListener("resize", onResize);
      if (io) io.disconnect();
      if (dprQuery) unlisten(dprQuery, onDpr);
      document.removeEventListener("visibilitychange", onVisibility);
      if (media) unlisten(media, onMotionPref);
      if (own) canvas.remove();
      else {
        canvas.classList.remove("ob-loader--canvas");
        if (w > 0) ctx.clearRect(0, 0, w, h);
        // Its own bitmap size again: once the class is gone, a canvas with no page rule for its
        // size would otherwise show at the 3x bitmap size and push the layout sideways.
        attrs.forEach((v, k) => (v === null ? canvas.removeAttribute(k ? "height" : "width") : canvas.setAttribute(k ? "height" : "width", v)));
        if (pinned) PINNED.forEach((p) => canvas.style.removeProperty(p));
      }
      if (!hadAria) canvas.removeAttribute("aria-hidden");
      root.classList.remove("ob-loader");
      root.style.removeProperty("--ob-loader-size");
      if (!styled && !root.getAttribute("style")) root.removeAttribute("style");
      instances.delete(target);
    }

    const handle = {
      /** Morphs to a formation; resolves once the dots have landed (at once with reduced motion). After done(), the dots come back out of the centre. */
      mode: setMode,
      /** Collapses the dots into the centre; resolves `lead` ms (400 by default: ~120 ms in) before the last lands, then the canvas is left clear. */
      done,
      pause() {
        paused = true;
        sync();
      },
      resume() {
        paused = false;
        sync();
      },
      destroy,
      /** The formation shown or on its way, or "done". */
      get current() {
        return name;
      },
      canvas,
    };
    instances.set(target, handle);

    // First frame: the dots start packed in the centre and open into the first formation.
    measure(null);
    if (reduced) {
      still();
    } else if (opts.intro === false) {
      for (let i = 0; i < n; i++) {
        assign[i] = i;
        start[i] = -1e9;
      }
      glowK = 1;
      if (layout.edges) {
        edgeDots = layout.edges;
        lineK = 1;
      }
      sync();
    } else {
      retarget(layout, "intro");
      // So that mode() of this same formation waits for the dots to open, like any morph.
      pend();
      sync();
    }
    return handle;
  }

  window.obLoader = { mount, MODES: MODES.slice() };
})();
