// obFeel: what an onboarding makes you feel, beside what it shows. Small vibrations where the
// phone allows them (Android: navigator.vibrate; iPhone: a real tap on an invisible switch), and
// the sound effects of the big moments, all made here with WebAudio (no file). It never makes
// its own AudioContext: the page hands one over with setAudio, already unlocked by a tap, or
// null while the sound is off. One global, window.obFeel; no dependency.
//
// Two preferences are remembered on the device, in localStorage: "<prefix>-haptics" and
// "<prefix>-sound" ("on" / "off"). The prefix is "ob" unless the page calls
// obFeel.configure({ storagePrefix: "mv" }) first (then "mv-haptics", "mv-sound").
(() => {
  "use strict";

  const media = (query) => {
    try {
      return window.matchMedia(query);
    } catch {
      return null;
    }
  };
  const motion = media("(prefers-reduced-motion: reduce)");
  const reduced = () => Boolean(motion?.matches);
  const now = () => performance.now();
  // Names come from callers: "toString" or "__proto__" must not be read off Object.prototype.
  const own = (table, key) => typeof key === "string" && Object.prototype.hasOwnProperty.call(table, key);

  // ---- haptics -------------------------------------------------------------------------------
  // A finger, not a mouse: Chrome on a computer has navigator.vibrate but no motor. Firefox on
  // Android passes this test and then does nothing, which is harmless.
  const coarse = Boolean(media("(pointer: coarse)")?.matches);
  const VIBRATE = coarse && typeof navigator.vibrate === "function";
  // iPhone and iPad (WebKit 18+): no vibrate, but a real tap on an <input type=checkbox switch>
  // plays one light impact. Testing the switch property also covers iPads that say "MacIntel".
  const SWITCH = coarse && !VIBRATE && typeof HTMLInputElement === "function" && "switch" in HTMLInputElement.prototype;
  const supported = Object.freeze({ vibrate: VIBRATE, iosSwitch: SWITCH, any: VIBRATE || SWITCH });

  // ---- preferences remembered on this device ---------------------------------------------------
  // Keys are "<prefix>-haptics" and "<prefix>-sound"; anything but "off" (or nothing) means on.
  let prefix = "ob";
  const PREFIX_OK = /^[A-Za-z0-9_.:-]{1,40}$/;
  const keyOf = (name) => `${prefix}-${name}`;
  const readPref = (name) => {
    try {
      return localStorage.getItem(keyOf(name)) !== "off";
    } catch {
      return true;
    }
  };
  const writePref = (name, value) => {
    try {
      localStorage.setItem(keyOf(name), value ? "on" : "off");
    } catch {}
  };
  let on = readPref("haptics");
  let soundPref = readPref("sound");

  // Android pulses (ms). Ticks and taps stay short or the motor buzzes; one meaning per pattern.
  const PATTERNS = { tick: 10, tap: 16, thump: 40, success: [18, 60, 28], warn: [30, 60, 30, 60, 30], heavy: [40, 30, 60] };
  const TICK_GAP = 45;
  const length = (pattern) => (Array.isArray(pattern) ? pattern.reduce((sum, ms) => sum + ms, 0) : pattern);
  const vibrate = (pattern) => {
    try {
      return navigator.vibrate(pattern) === true;
    } catch {
      return false;
    }
  };
  let lastTick = -Infinity;
  let busyUntil = 0;
  const ramps = new Set();
  const endRamps = (hush) => {
    if (!ramps.size) return;
    for (const r of ramps) clearTimeout(r.timer);
    ramps.clear();
    if (hush) vibrate(0);
  };

  /** One vibration: 'tick' | 'tap' | 'success' | 'warn' | 'thump' | 'heavy'. Android only; true if accepted. */
  function haptic(kind) {
    if (!own(PATTERNS, kind) || !on || !VIBRATE || document.hidden) return false;
    const pattern = PATTERNS[kind];
    const t = now();
    if (kind === "tick") {
      // A tick never cuts a longer pattern short, and never comes within 45 ms of the last one
      // (the motor would blur them into a buzz): it is skipped, never queued.
      if (t - lastTick < TICK_GAP || t < busyUntil || ramps.size) return false;
      lastTick = t;
    } else {
      // Anything stronger takes over: a running ramp ends here (each call cancels the last pattern).
      endRamps(false);
      busyUntil = t + length(pattern);
    }
    return vibrate(pattern);
  }

  /**
   * A buzz that rises while a finger holds (pulses of 8 → 30 ms, every 140 → 50 ms), for `ms`
   * at most, then it stops by itself. Answers stop(). Under reduced motion it is a single tap.
   */
  function ramp(ms = 1500) {
    const idle = () => {};
    if (!on || !VIBRATE || document.hidden) return idle;
    if (reduced()) {
      haptic("tap");
      return idle;
    }
    endRamps(false);
    // Never a long buzz, whatever is asked.
    const span = Math.min(3000, Math.max(200, Number(ms) || 1500));
    const start = now();
    const r = { timer: 0 };
    const pulse = () => {
      const p = Math.min(1, (now() - start) / span);
      const ms = Math.round(8 + 22 * p);
      vibrate(ms);
      busyUntil = now() + ms;
      if (p < 1) r.timer = setTimeout(pulse, Math.round(140 - 90 * p));
      else ramps.delete(r);
    };
    ramps.add(r);
    pulse();
    // Only a ramp still running is silenced: a success played after it must not be cut.
    return () => {
      if (!ramps.delete(r)) return;
      clearTimeout(r.timer);
      vibrate(0);
    };
  }

  /** A hidden switch that only keeps its native look (stripping it, WebKit stops the haptic). */
  const makeSwitch = (className, css) => {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.className = className;
    input.tabIndex = -1;
    input.setAttribute("aria-hidden", "true");
    input.style.cssText = css;
    // Its own click, input and change events stay here: page listeners never see them.
    for (const type of ["click", "input", "change"]) input.addEventListener(type, (event) => event.stopPropagation());
    return input;
  };
  // The overlays are inset:0, so their host must be positioned. Only called on connected
  // elements: a detached one has no computed position yet.
  const anchor = (el) => {
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
  };
  const isDisabled = (el) => el.matches(":disabled") || Boolean(el.closest("[aria-disabled='true'], [inert]"));

  const armedTaps = new WeakMap();
  // Elements that cannot hold a label, or whose own default action a label would swallow.
  const NOT_HOSTS = "input, select, textarea, option, img, video, audio, canvas, iframe, label, summary";
  // Controls the overlay would cover: inside a host, they could no longer be tapped.
  const CONTROLS =
    "a[href], button, input, select, textarea, label, summary, [contenteditable=''], [contenteditable='true'], " +
    "[role='button'], [role='link'], [role='checkbox'], [role='switch'], [role='slider'], [role='textbox']";
  const holdsControls = (el) => [...el.querySelectorAll(CONTROLS)].some((node) => !node.closest(".obf-tap"));

  /**
   * iPhone: a real tap on `el` plays the system's light impact, at release (ios-haptics 3.3.0):
   * a transparent <label> over it holds a 1 px hidden switch, so the tap toggles the switch and
   * still bubbles to `el` as a normal click. Never on a link or a submit button (the label would
   * take their click's default action, follow or submit, for itself), inside a <summary>, on a
   * host that holds its own controls (they could no longer be tapped), on <body>, or on an
   * element not yet in the document (with no computed position, the overlay would cover its
   * whole positioned ancestor): arm after it is attached. No-op elsewhere. Answers whether
   * `el` is armed. Arming twice changes nothing; after `el`'s content was replaced
   * (textContent, innerHTML), arming again puts the same overlay back.
   */
  function armTap(el) {
    if (!SWITCH || !(el instanceof HTMLElement) || !el.isConnected) return false;
    const known = armedTaps.get(el);
    if (known) {
      if (known.parentNode !== el) el.append(known);
      anchor(el);
      return true;
    }
    if (el === document.body || el === document.documentElement || el.matches(NOT_HOSTS)) return false;
    const button = el.closest("button");
    if ((button && button.type !== "button") || el.closest("a[href], label, summary") || holdsControls(el)) return false;
    const label = document.createElement("label");
    label.className = "obf-tap";
    label.setAttribute("aria-hidden", "true");
    label.style.cssText =
      "position:absolute;inset:0;display:block;margin:0;padding:0;border-radius:inherit;cursor:inherit;" +
      "touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none";
    const input = makeSwitch("obf-sw", "position:absolute;left:0;top:0;width:1px;height:1px;margin:0;padding:0;visibility:hidden");
    // A disabled switch does not toggle: no buzz for a disabled button, nor with vibrations off.
    const sync = () => {
      input.disabled = !on || isDisabled(el);
    };
    label.addEventListener("pointerdown", sync, { passive: true });
    label.addEventListener("touchstart", sync, { passive: true });
    sync();
    label.append(input);
    anchor(el);
    el.append(label);
    armedTaps.set(el, label);
    return true;
  }

  const drags = new WeakMap();
  const NO_DRAG = Object.freeze({ tick: () => false, destroy: () => {} });

  /**
   * iPhone, EXPERIMENTAL and never tried on a device: one impact per call of
   * tick() while a finger drags on `surface`. A huge invisible switch sits under the finger with
   * its middle far off to the left; flipping its CSS direction makes WebKit's own drag tracking
   * flip the switch, and each flip plays an impact. WebKit only tracks after a 200 ms hold, so
   * quick flicks get nothing. Pointer events on the switch bubble to `surface` as usual; nothing
   * here calls preventDefault, and pointer capture stays the surface owner's business. The
   * surface must not scroll natively (touch-action: none). Clicks on the strip are swallowed:
   * use pointer events. Answers { tick() → true when it flipped, destroy() }; no-op elsewhere.
   */
  function armDrag(surface) {
    // Detached, the surface has no computed position yet and the switch would cover its ancestor.
    if (!SWITCH || !(surface instanceof HTMLElement) || !surface.isConnected) return NO_DRAG;
    const known = drags.get(surface);
    if (known) return known;
    // The box clips the switch to the surface (it is five times wider) without touching the
    // surface's own overflow; it lets every touch through except on the switch itself.
    const box = document.createElement("div");
    box.className = "obf-drag";
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = `position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2147483000;border-radius:inherit;visibility:${on ? "inherit" : "hidden"}`;
    const sw = makeSwitch(
      "obf-sw",
      "position:absolute;top:0;left:-400%;width:500%;height:100%;margin:0;padding:0;opacity:0;direction:ltr;pointer-events:auto",
    );
    // Thumb on the right, like the finger (always right of the middle): no flip of its own.
    sw.checked = true;
    let down = 0;
    let touching = false;
    let last = -Infinity;
    let rtl = false;
    sw.addEventListener(
      "touchstart",
      () => {
        down = now();
        touching = true;
      },
      { passive: true },
    );
    // Back to the start once the finger is up (never from script during a drag: that stops
    // WebKit's tracking), also after the click a plain tap ends with.
    const reset = () =>
      setTimeout(() => {
        sw.checked = true;
        rtl = false;
        sw.style.direction = "ltr";
      });
    const release = () => {
      touching = false;
      reset();
    };
    sw.addEventListener("touchend", release, { passive: true });
    sw.addEventListener("touchcancel", release, { passive: true });
    sw.addEventListener("click", reset);
    box.append(sw);
    // What the surface had inline, so destroy() can give it back.
    const before = { position: surface.style.position, isolation: surface.style.isolation };
    anchor(surface);
    // Keeps the box's z-index inside the surface, so it never covers anything around it.
    surface.style.isolation = "isolate";
    const mine = { position: surface.style.position, isolation: surface.style.isolation };
    surface.append(box);
    const handle = Object.freeze({
      tick() {
        const t = now();
        if (!on || !touching || t - down < 220 || t - last < 50) return false;
        last = t;
        rtl = !rtl;
        sw.style.direction = rtl ? "rtl" : "ltr";
        // Style only (no layout), so the default handler of this same touchmove sees the change.
        void getComputedStyle(sw).direction;
        return true;
      },
      destroy() {
        if (drags.get(surface) !== handle) return;
        box.remove();
        drags.delete(surface);
        // Undo only what is still ours: the page may have set these itself since.
        for (const prop of ["position", "isolation"]) if (surface.style[prop] === mine[prop]) surface.style[prop] = before[prop];
      },
    });
    drags.set(surface, handle);
    return handle;
  }

  /** Vibrations on or off, remembered on this device ("<prefix>-haptics"). Answers the new state. */
  function setHaptics(value) {
    applyHaptics(Boolean(value));
    writePref("haptics", on);
    return on;
  }
  function applyHaptics(value) {
    on = value;
    if (!on && VIBRATE) {
      // Off means now: a pattern or a ramp still playing stops too.
      const busy = ramps.size > 0 || now() < busyUntil;
      endRamps(false);
      busyUntil = 0;
      if (busy) vibrate(0);
    }
    // With vibrations off a tap on the ruler must not buzz at release either.
    for (const box of document.querySelectorAll(".obf-drag")) box.style.visibility = on ? "inherit" : "hidden";
    return on;
  }
  const hapticsOn = () => on;

  // ---- sound ---------------------------------------------------------------------------------
  let getCtx = null;
  let target = null;
  const drones = new Set();
  /**
   * The page's AudioContext, through `getCtx()` (null while muted or not yet unlocked). `out` is
   * where the sounds go (default: the context's speakers), e.g. a meter in a test page.
   */
  function setAudio(getter, out) {
    getCtx = typeof getter === "function" ? getter : null;
    target = out ?? null;
  }

  /**
   * Sound on or off, remembered on this device ("<prefix>-sound"). Off, sfx() and drone() do
   * nothing and a drone still playing fades out. On by default. The page can still mute through
   * the setAudio getter as before; both have to allow a sound. Answers the new state.
   */
  function setSound(value) {
    applySound(Boolean(value));
    writePref("sound", soundPref);
    return soundPref;
  }
  function applySound(value) {
    soundPref = value;
    if (!soundPref) for (const stop of [...drones]) stop();
    return soundPref;
  }
  const soundOn = () => soundPref;

  /**
   * Settings for the whole page. `storagePrefix` (letters, digits, _ . : -, at most 40) names the
   * stored preferences "<prefix>-haptics" and "<prefix>-sound"; the default is "ob". Changing it
   * reads both preferences again under the new names. Call it once, before the first screen.
   * Answers the settings now in force: { storagePrefix }.
   */
  function configure(options) {
    const next = options && typeof options === "object" ? options.storagePrefix : undefined;
    if (typeof next === "string" && PREFIX_OK.test(next) && next !== prefix) {
      prefix = next;
      applyHaptics(readPref("haptics"));
      applySound(readPref("sound"));
    }
    return Object.freeze({ storagePrefix: prefix });
  }
  const isOffline = (c) =>
    (typeof OfflineAudioContext === "function" && c instanceof OfflineAudioContext) ||
    (typeof window.webkitOfflineAudioContext === "function" && c instanceof window.webkitOfflineAudioContext);
  /** A context that plays now, or null. A suspended one would play everything at once later. */
  const audio = () => {
    let c = null;
    try {
      c = getCtx?.() ?? null;
    } catch {
      return null;
    }
    if (!c || typeof c.createGain !== "function" || c.state === "closed") return null;
    // An offline context (a test, a pre-render) is always ready.
    return c.state === "running" || isOffline(c) ? c : null;
  };

  // The end of every sound: a master gain, a limiter, then a soft clipper that can never reach
  // full scale, so any pile of sounds stays clean. The WebAudio compressor adds its own makeup
  // gain ((1 / gain at 0 dBFS) ^ 0.6, from the spec), taken back here so a single sound keeps
  // its level: threshold −6 dB at ratio 20 gives −5.7 dB at full scale, so +3.42 dB of makeup.
  const LIMIT = { threshold: -6, knee: 0, ratio: 20, attack: 0.002, release: 0.12 };
  const AT_FULL_SCALE = LIMIT.threshold - LIMIT.threshold / LIMIT.ratio;
  const MAKEUP_BACK = 10 ** ((0.6 * AT_FULL_SCALE) / 20);
  let clipCurve = null;
  const softClip = () => {
    if (clipCurve) return clipCurve;
    // Straight up to 0.8, then bends towards 0.99 and never past it.
    clipCurve = new Float32Array(2049);
    for (let i = 0; i < clipCurve.length; i++) {
      const x = (i / 1024) - 1;
      const m = Math.abs(x);
      clipCurve[i] = Math.sign(x) * (m <= 0.8 ? m : 0.8 + 0.19 * Math.tanh((m - 0.8) / 0.19));
    }
    return clipCurve;
  };
  const buses = new WeakMap();
  function bus(c) {
    const out = target && target.context === c ? target : c.destination;
    let b = buses.get(c);
    if (b) {
      if (b.out !== out) {
        b.clip.disconnect();
        b.clip.connect(out);
        b.out = out;
      }
      return b;
    }
    const master = c.createGain();
    master.gain.value = MAKEUP_BACK;
    const limiter = c.createDynamicsCompressor();
    for (const [name, value] of Object.entries(LIMIT)) limiter[name].value = value;
    // A new compressor fades its gain in from zero at its release speed, which would swallow
    // the first sound (−4 to −8 dB): release at once for 20 ms, then the normal value.
    limiter.release.setValueAtTime(0.001, c.currentTime);
    limiter.release.setValueAtTime(LIMIT.release, c.currentTime + 0.02);
    const clip = c.createWaveShaper();
    clip.curve = softClip();
    clip.oversample = "2x";
    master.connect(limiter).connect(clip).connect(out);
    b = { master, limiter, clip, out, noise: null, room: null, voices: 0 };
    buses.set(c, b);
    return b;
  }
  /** Two seconds of white noise, made once per context and shared by every noisy sound. */
  const noiseBuffer = (c) => {
    const b = bus(c);
    if (!b.noise) {
      b.noise = c.createBuffer(1, Math.round(c.sampleRate * 2), c.sampleRate);
      const data = b.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return b.noise;
  };
  /** A room for the pack's hits: a 2.2 s decaying-noise reverb, made the first time it is needed. */
  const room = (c) => {
    const b = bus(c);
    if (!b.room) {
      const seconds = 2.2;
      const ir = c.createBuffer(2, Math.round(c.sampleRate * seconds), c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        let soft = 0;
        for (let i = 0; i < data.length; i++) {
          const t = i / c.sampleRate;
          // Darker as it fades, like a real room.
          soft += (Math.random() * 2 - 1 - soft) * (0.5 - 0.42 * (t / seconds));
          data[i] = soft * Math.exp(-3.2 * t) * Math.min(1, t / 0.012);
        }
      }
      b.room = c.createConvolver();
      b.room.normalize = true;
      b.room.buffer = ir;
      b.room.connect(b.master);
    }
    return b.room;
  };

  // Voices: every node of one sound is kept and disconnected when its last source has ended.
  // They are counted per context: a context closed with sounds pending never ends them, and
  // must not use up the next context's voices.
  const MAX_VOICES = 64;
  function voice(c, level, delay) {
    const b = bus(c);
    const nodes = [];
    let sources = 0;
    const out = c.createGain();
    out.gain.value = level;
    out.connect(b.master);
    nodes.push(out);
    b.voices++;
    const free = () => {
      b.voices--;
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {}
      }
    };
    const ended = () => {
      if (--sources === 0) free();
    };
    const v = {
      c,
      out,
      // A few ms ahead, so nothing is scheduled in the past (that clicks).
      t: c.currentTime + 0.006 + delay,
      keep(node) {
        nodes.push(node);
        return node;
      },
      gain(value = 0, to = out) {
        const g = v.keep(c.createGain());
        g.gain.value = value;
        g.connect(to);
        return g;
      },
      filter(type, freq, q = 0.7, to) {
        const f = v.keep(c.createBiquadFilter());
        f.type = type;
        f.frequency.value = freq;
        f.Q.value = q;
        if (to) f.connect(to);
        return f;
      },
      play(src, start, stop, offset = 0) {
        v.keep(src);
        sources++;
        src.onended = ended;
        src.start(start, offset);
        src.stop(stop);
        return src;
      },
      tone(type, freq, start, stop, to, glide) {
        const o = c.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(freq, start);
        if (to) o.frequency.exponentialRampToValueAtTime(to, start + (glide ?? stop - start));
        return v.play(o, start, stop);
      },
      hiss(start, stop) {
        const s = c.createBufferSource();
        s.buffer = noiseBuffer(c);
        s.loop = true;
        return v.play(s, start, stop, Math.random() * 1.8);
      },
      send(amount) {
        out.connect(v.gain(amount, room(c)));
      },
      // A sound that failed half-built: silence what started, free the rest now.
      fail() {
        out.gain.value = 0;
        if (!sources) free();
      },
    };
    return v;
  }

  // Envelopes. pluck: up to `peak` in `attack` s, then away with time constant `decay` s
  // (gone after about 7 × decay). swell: an exponential climb to `peak`, then a short cut.
  const pluck = (param, t, peak, attack, decay) => {
    param.setValueAtTime(0, t);
    param.linearRampToValueAtTime(peak, t + attack);
    param.setTargetAtTime(0, t + attack, decay);
    return t + attack + decay * 7;
  };
  const swell = (param, t, from, peak, rise, cut) => {
    param.setValueAtTime(from, t);
    param.exponentialRampToValueAtTime(peak, t + rise);
    param.linearRampToValueAtTime(0, t + rise + cut);
    return t + rise + cut;
  };
  // tanh(4x): a hard drive with a round top, for the crackle.
  let crunchCurve = null;
  const crunch = () => {
    if (!crunchCurve) {
      crunchCurve = new Float32Array(1025);
      for (let i = 0; i < crunchCurve.length; i++) crunchCurve[i] = Math.tanh(4 * ((i / 512) - 1)) / Math.tanh(4);
    }
    return crunchCurve;
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp01 = (x) => Math.min(1, Math.max(0, Number(x) || 0));

  // Levels are peaks measured at the speakers (dBFS), after the limiter, matched to a reference
  // app recording where it has them, a little softer for the biggest hits.
  const SOUNDS = {
    // The milestone chime: D6 A6 D7 A7 D8, 65 ms apart, near-pure tones with a 5 ms attack
    // (the first one struck harder), then the same climb from A6, 12 dB quieter, 300 ms later.
    // About −19 dBFS at its peak.
    chime(v) {
      const notes = [1175, 1760, 2350, 3520, 4700];
      let end = v.t;
      const pass = (from, at, level) =>
        notes.slice(from).forEach((freq, i) => {
          const t = v.t + at + i * 0.065;
          const first = from === 0 && i === 0;
          // The top notes pierce: a little softer as they climb.
          const g = v.gain();
          end = Math.max(end, pluck(g.gain, t, level * (first ? 1 : 0.42) * (1175 / freq) ** 0.3, 0.005, first ? 0.06 : 0.075));
          v.tone("sine", freq, t, end).connect(g);
        });
      pass(0, 0, 0.1);
      pass(1, 0.3, 0.1 * 0.25);
    },
    // The mini pack flying in: air through a band that climbs, swelling for 400 ms (−26 dBFS).
    whoosh(v, { ms = 400 }) {
      const d = ms / 1000;
      const g = v.gain();
      const end = swell(g.gain, v.t, 0.0005, 0.11, d * 0.82, d * 0.18);
      const hp = v.filter("highpass", 300, 0.7, g);
      const bp = v.filter("bandpass", 500, 0.9, hp);
      bp.frequency.setValueAtTime(500, v.t);
      bp.frequency.exponentialRampToValueAtTime(4200, v.t + d);
      v.hiss(v.t, end + 0.01).connect(bp);
    },
    // One half-turn of the spinning pack: a low whomp falling 480 → 300 Hz with a quick decay, a
    // sub under it and a soft knock at the start (about −14 dBFS).
    thump(v) {
      const g = v.gain();
      let end = pluck(g.gain, v.t, 0.19, 0.004, 0.05);
      v.tone("sine", 480, v.t, end, 300, 0.09).connect(g);
      const sub = v.gain();
      end = Math.max(end, pluck(sub.gain, v.t, 0.1, 0.006, 0.065));
      v.tone("sine", 150, v.t, end, 72, 0.12).connect(sub);
      const knock = v.gain();
      const lp = v.filter("lowpass", 1100, 0.7, knock);
      v.hiss(v.t, pluck(knock.gain, v.t, 0.16, 0.001, 0.01)).connect(lp);
    },
    // Foil settling: a run of tiny clicks of high band-passed noise over 140 ms (quiet, −36 dBFS).
    crinkle(v) {
      const g = v.gain();
      const hp = v.filter("highpass", 2200, 0.7, g);
      const bp = v.filter("bandpass", 4200, 1.4, hp);
      let t = v.t;
      while (t < v.t + 0.14) {
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(rand(0.015, 0.035), t + 0.0008);
        g.gain.setTargetAtTime(0, t + 0.0008, rand(0.002, 0.006));
        bp.frequency.setValueAtTime(rand(3000, 7000), t);
        t += rand(0.006, 0.02);
      }
      v.hiss(v.t, t + 0.05).connect(bp);
    },
    // A crunch under the finger tearing the pack: four jagged spikes of mid noise in 45 ms over
    // a tiny low knock (about −15 dBFS). The spikes are driven into a saturator, which makes them
    // crunchier and keeps the loudest call within about 1 dB of the softest.
    crackle(v) {
      const sat = v.keep(v.c.createWaveShaper());
      sat.curve = crunch();
      sat.connect(v.gain(0.2));
      const g = v.gain(0, sat);
      const bp = v.filter("bandpass", rand(1600, 2400), 0.8, g);
      let t = v.t;
      for (const level of [0.5, 0.36, 0.42, 0.28]) {
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(3 * level * rand(0.9, 1.1), t + 0.0006);
        g.gain.setTargetAtTime(0, t + 0.0006, rand(0.004, 0.007));
        t += rand(0.008, 0.013);
      }
      v.hiss(v.t, t + 0.06).connect(bp);
      const body = v.gain();
      v.tone("triangle", rand(190, 240), v.t, pluck(body.gain, v.t, 0.09, 0.001, 0.012), 110, 0.03).connect(body);
    },
    // The seam glowing: a bright shimmer climbing from 5 to 7 kHz that swells for `ms`
    // (−24 → −17 dBFS), cut short at the end for the burst.
    riser(v, { ms = 1060 }) {
      const d = Math.max(0.2, ms / 1000);
      const g = v.gain();
      const end = swell(g.gain, v.t, 0.004, 0.16, d - 0.03, 0.03);
      // The shimmer: a tremolo that speeds up as it climbs.
      const trem = v.gain(0.65, g);
      const lfo = v.tone("sine", 13, v.t, end, 27, d);
      lfo.connect(v.gain(0.35, trem.gain));
      const bp = v.filter("bandpass", 5000, 3.2, trem);
      bp.frequency.setValueAtTime(5000, v.t);
      bp.frequency.exponentialRampToValueAtTime(7200, v.t + d);
      v.hiss(v.t, end).connect(bp);
      const air = v.gain(0.06, trem);
      v.tone("sine", 5200, v.t, end, 7000, d).connect(air);
      v.tone("sine", 5830, v.t, end, 7600, d).connect(air);
      v.send(0.22);
    },
    // The pack rips open: a wide crack of noise closing from bright to dark, a low body falling
    // under it, and some room (about −12 dBFS).
    burst(v) {
      const crack = v.gain();
      const lp = v.filter("lowpass", 9000, 0.6, crack);
      lp.frequency.setValueAtTime(9000, v.t);
      lp.frequency.exponentialRampToValueAtTime(600, v.t + 0.4);
      v.hiss(v.t, pluck(crack.gain, v.t, 0.36, 0.002, 0.11)).connect(lp);
      const snap = v.gain();
      const bp = v.filter("bandpass", 1900, 1.1, snap);
      v.hiss(v.t, pluck(snap.gain, v.t, 0.4, 0.0008, 0.016)).connect(bp);
      const body = v.gain();
      v.tone("sine", 120, v.t, pluck(body.gain, v.t, 0.22, 0.004, 0.15), 42, 0.35).connect(body);
      v.send(0.35);
    },
    // The open pack glowing: a soft D major chord of detuned triangles under a closing low-pass,
    // fading over `ms` (−16 → −23 dBFS).
    pad(v, { ms = 1800 }) {
      const d = Math.max(0.4, ms / 1000);
      const g = v.gain();
      g.gain.setValueAtTime(0, v.t);
      g.gain.linearRampToValueAtTime(0.085, v.t + 0.07);
      g.gain.exponentialRampToValueAtTime(0.038, v.t + d);
      g.gain.linearRampToValueAtTime(0, v.t + d + 0.25);
      const end = v.t + d + 0.26;
      const lp = v.filter("lowpass", 2600, 0.8, g);
      lp.frequency.setValueAtTime(2600, v.t);
      lp.frequency.exponentialRampToValueAtTime(650, v.t + d);
      // Eight detuned voices rarely line up: at 3/8 each they sum to about the envelope's level.
      const each = v.gain(3 / 8, lp);
      for (const freq of [293.66, 440, 587.33, 739.99]) {
        for (const cents of [-7, 7]) {
          const o = v.tone("triangle", freq, v.t, end);
          o.detune.value = cents;
          o.connect(each);
        }
      }
      v.send(0.3);
    },
    // The card rising: a pitch climbing for `ms` (about −20 dBFS), cut short so the drop lands.
    sweep(v, { ms = 1500 }) {
      const d = Math.max(0.2, ms / 1000);
      const g = v.gain();
      const end = swell(g.gain, v.t, 0.012, 0.13, d - 0.025, 0.025);
      const bp = v.filter("bandpass", 400, 1.6, g);
      bp.frequency.setValueAtTime(400, v.t);
      bp.frequency.exponentialRampToValueAtTime(3000, v.t + d);
      v.tone("sawtooth", 190, v.t, end, 1500, d).connect(bp);
      const high = v.gain(0.35, bp);
      v.tone("triangle", 380, v.t, end, 3000, d).connect(high);
      v.send(0.2);
    },
    // The card reveal, the loudest hit (about −10 dBFS): a sub boom, a knock, a crack of noise, a
    // bright metallic ring and a 2 s tail of air and room.
    impact(v) {
      const boom = v.gain();
      let end = pluck(boom.gain, v.t, 0.36, 0.003, 0.32);
      v.tone("sine", 95, v.t, end, 36, 0.5).connect(boom);
      const knock = v.gain();
      v.tone("sine", 280, v.t, pluck(knock.gain, v.t, 0.22, 0.002, 0.035), 90, 0.08).connect(knock);
      const crack = v.gain();
      const lp = v.filter("lowpass", 7500, 0.6, crack);
      lp.frequency.setValueAtTime(7500, v.t);
      lp.frequency.exponentialRampToValueAtTime(500, v.t + 0.45);
      v.hiss(v.t, pluck(crack.gain, v.t, 0.3, 0.001, 0.085)).connect(lp);
      for (const [freq, level] of [[1568, 0.034], [2349, 0.026], [3136, 0.019], [4699, 0.012]]) {
        const p = v.gain();
        end = Math.max(end, pluck(p.gain, v.t, level, 0.004, 0.52));
        v.tone("sine", freq * rand(0.998, 1.002), v.t, end).connect(p);
      }
      const air = v.gain();
      const bp = v.filter("bandpass", 3200, 0.5, air);
      v.hiss(v.t, Math.max(end, pluck(air.gain, v.t, 0.045, 0.02, 0.42))).connect(bp);
      v.send(0.5);
    },
    // Star sparkles: six tiny glassy pings at random high notes over 0.7 s, on a loose grid so
    // that two never strike together (about −24 dBFS).
    sparkle(v) {
      const notes = [2637, 2960, 3520, 3951, 4699, 5274];
      for (let i = 0; i < 6; i++) {
        const t = v.t + i * 0.115 + (i ? rand(0, 0.05) : 0);
        const freq = notes[Math.floor(Math.random() * notes.length)];
        const g = v.gain();
        const end = pluck(g.gain, t, rand(0.042, 0.05), 0.002, rand(0.04, 0.07));
        v.tone("sine", freq, t, end).connect(g);
        v.tone("sine", freq * 2.01, t, end).connect(v.gain(0.25, g));
      }
      v.send(0.4);
    },
    // A card flying past: `ms` (200) of air around 7 kHz (−22 dBFS).
    swish(v, { ms = 200 }) {
      const d = Math.max(0.06, ms / 1000);
      const g = v.gain();
      g.gain.setValueAtTime(0.0005, v.t);
      g.gain.exponentialRampToValueAtTime(0.2, v.t + d * 0.4);
      g.gain.exponentialRampToValueAtTime(0.0005, v.t + d);
      const bp = v.filter("bandpass", 5200, 1.3, g);
      bp.frequency.setValueAtTime(5200, v.t);
      bp.frequency.exponentialRampToValueAtTime(8600, v.t + d);
      v.hiss(v.t, v.t + d + 0.01).connect(bp);
    },
    // A count landing: a bright bell strike, then 1.3 s of shimmer (about −15 dBFS).
    ding(v) {
      const base = 2093;
      let end = v.t;
      for (const [ratio, level, decay] of [[1, 0.13, 0.3], [2, 0.035, 0.16], [2.76, 0.03, 0.1], [4.07, 0.015, 0.06]]) {
        const g = v.gain();
        end = Math.max(end, pluck(g.gain, v.t, level, 0.0015, decay));
        v.tone("sine", base * ratio, v.t, end).connect(g);
      }
      // Two close tones beating at 6 Hz: the shimmer of the tail.
      const tail = v.gain();
      end = Math.max(end, pluck(tail.gain, v.t, 0.03, 0.01, 0.19));
      v.tone("sine", base, v.t, end).connect(tail);
      v.tone("sine", base + 6, v.t, end).connect(tail);
      const click = v.gain();
      const hp = v.filter("highpass", 4000, 0.7, click);
      v.hiss(v.t, pluck(click.gain, v.t, 0.05, 0.0005, 0.003)).connect(hp);
      v.send(0.25);
    },
    // A ruler step: a very quiet click whose pitch follows the value (`share`, 0 to 1). The click
    // is a damped high sine, not noise, so that every step of a drag sounds the same.
    tick(v, { share = 0 }) {
      const s = clamp01(share);
      const freq = 1100 + 1400 * s;
      const click = v.gain();
      v.tone("sine", freq * 2.4, v.t, pluck(click.gain, v.t, 0.043, 0.0003, 0.0025)).connect(click);
      const blip = v.gain();
      v.tone("sine", freq, v.t, pluck(blip.gain, v.t, 0.0043, 0.001, 0.01)).connect(blip);
    },
    // An answer picked: two soft notes a fifth apart.
    pick(v) {
      const lp = v.filter("lowpass", 2600, 0.7, v.out);
      for (const [freq, at, level] of [[660, 0, 0.05], [990, 0.055, 0.042]]) {
        const g = v.gain(0, lp);
        const t = v.t + at;
        v.tone("triangle", freq, t, pluck(g.gain, t, level, 0.003, 0.04)).connect(g);
      }
    },
  };
  // Each sound's trim (dB), so that its peak lands on the level written in its comment: measured
  // offline through the bus (an OfflineAudioContext in Chrome), the loudest of several renders.
  const TRIM = { chime: 1.3, whoosh: -3.7, thump: -1.4, crinkle: -1.7, crackle: -1.8, riser: 4.1, burst: -5.9, pad: 0.7, sweep: -0.7, impact: -6.7, sparkle: 0.4, swish: -4.9, ding: -2.5, tick: -10, pick: -4 };
  // A bare number stands for the sound's main setting: sfx('riser', 900), sfx('tick', 0.4).
  const MAIN = { whoosh: "ms", riser: "ms", pad: "ms", sweep: "ms", swish: "ms", tick: "share" };
  // Lengths that can be asked for: [default, shortest, longest] in ms. A wrong value (NaN, a
  // timestamp) gets the default or the nearest bound, never a sound that plays for hours.
  const SPANS = { whoosh: [400, 100, 2000], riser: [1060, 200, 4000], pad: [1800, 400, 6000], sweep: [1500, 200, 4000], swish: [200, 60, 1000] };
  const within = (value, [fallback, lo, hi]) => {
    const n = value === undefined || value === null || value === "" ? NaN : Number(value);
    return Number.isNaN(n) ? fallback : Math.min(hi, Math.max(lo, n));
  };
  // A multiplier between silence and +12 dB; anything that is not a number counts as 1.
  const level = (gain) => within(gain, [1, 0, 4]);
  let lastTickSound = -Infinity;

  /**
   * Plays one sound: chime, whoosh, thump, crinkle, crackle, riser, burst, pad, sweep, impact,
   * sparkle, swish, ding, tick, pick. `opts`: { gain = 1 (a multiplier, 0 to 4), delay = 0 (ms,
   * on the audio clock), ms (whoosh 100–2000, riser 200–4000, pad 400–6000, sweep 200–4000,
   * swish 60–1000), share (tick, 0 to 1) } or a bare number for the main one. Answers whether it
   * was scheduled (false for an unknown name, while muted, hidden or locked). Never throws.
   */
  function sfx(name, opts) {
    if (!own(SOUNDS, name) || !soundPref || document.hidden) return false;
    const c = audio();
    if (!c) return false;
    const o = typeof opts === "number" ? { [own(MAIN, name) ? MAIN[name] : "gain"]: opts } : { ...(opts && typeof opts === "object" ? opts : {}) };
    if (own(SPANS, name)) o.ms = within(o.ms, SPANS[name]);
    let b = null;
    try {
      b = bus(c);
    } catch {
      return false;
    }
    if (name === "tick") {
      // A fast drag crosses a step per frame: fewer clicks, and never at the cost of a big sound.
      const t = now();
      if (t - lastTickSound < 28 || b.voices > MAX_VOICES / 2) return false;
      lastTickSound = t;
    }
    if (b.voices >= MAX_VOICES) return false;
    let v = null;
    try {
      v = voice(c, level(o.gain) * 10 ** (TRIM[name] / 20), Math.max(0, Number(o.delay) || 0) / 1000);
      SOUNDS[name](v, o);
      return true;
    } catch {
      v?.fail();
      return false;
    }
  }

  /**
   * The tension bed under the pack's hint: a very low 50–150 Hz drone that fades in, sinks
   * slowly (−20 → −30 dBFS) and holds until stop() (a 120 ms fade), or 60 s at most.
   * `opts`: { gain = 1 }. Answers stop().
   */
  function drone(opts) {
    const idle = () => {};
    if (!soundPref || document.hidden) return idle;
    const c = audio();
    if (!c) return idle;
    let v = null;
    let g = null;
    const sources = [];
    try {
      if (bus(c).voices >= MAX_VOICES) return idle;
      v = voice(c, level(opts?.gain), 0);
      g = v.gain();
      const t = v.t;
      const cap = t + 60;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.35);
      g.gain.setTargetAtTime(0.02, t + 0.35, 0.9);
      // A sawtooth under a moving low-pass gives the bed its slow breathing; the sines its weight.
      const lp = v.filter("lowpass", 150, 2.2, g);
      for (const [type, freq] of [["sine", 0.23], ["sawtooth", 55], ["sine", 55], ["sine", 82.4], ["sine", 110.6]]) sources.push(v.tone(type, freq, t, cap));
      sources[0].connect(v.gain(45, lp.frequency));
      sources[1].connect(v.gain(0.55, lp));
      sources[2].connect(v.gain(0.7, g));
      sources[3].connect(v.gain(0.35, g));
      sources[4].connect(v.gain(0.12, g));
    } catch {
      // Half-built: silence it, let what started end now, and never throw at the caller.
      if (v) {
        v.fail();
        for (const src of sources) {
          try {
            src.stop();
          } catch {}
        }
      }
      return idle;
    }
    const stop = () => {
      if (!drones.delete(stop)) return;
      const at = c.currentTime;
      try {
        if (typeof g.gain.cancelAndHoldAtTime === "function") g.gain.cancelAndHoldAtTime(at);
        else {
          const value = g.gain.value;
          g.gain.cancelScheduledValues(at);
          g.gain.setValueAtTime(value, at);
        }
        g.gain.linearRampToValueAtTime(0, at + 0.12);
        for (const src of sources) src.stop(at + 0.13);
      } catch {}
    };
    drones.add(stop);
    // At the 60 s cap it ends on its own: forget it then, so quiet() has nothing stale to stop.
    sources[0].addEventListener("ended", () => drones.delete(stop));
    return stop;
  }

  // ---- a hidden page is quiet ------------------------------------------------------------------
  const quiet = () => {
    endRamps(true);
    for (const stop of [...drones]) stop();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) quiet();
  });
  window.addEventListener("pagehide", quiet);
  // A hold cannot go on while the window is away (a call, a notification).
  window.addEventListener("blur", () => endRamps(true));

  window.obFeel = Object.freeze({
    supported,
    kinds: Object.freeze(Object.keys(PATTERNS)),
    haptic,
    ramp,
    armTap,
    armDrag,
    setHaptics,
    hapticsOn,
    sounds: Object.freeze(Object.keys(SOUNDS)),
    setAudio,
    sfx,
    drone,
    // Added for the kit (optional): the stored sound preference and the storage prefix.
    setSound,
    soundOn,
    configure,
  });
})();
