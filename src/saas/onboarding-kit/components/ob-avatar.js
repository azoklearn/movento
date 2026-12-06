// OPTIONAL AND GAME-FLAVOURED: this one has a blocky video-game look. Load it only if a screen
// uses it; nothing else in the kit needs it.
//
// A small 3D block character made of CSS boxes (no canvas, no image), standing on a turntable
// that swings slowly from side to side. A value being picked drives it: "build" puts one brick
// per step on a wall beside it (its arm reaches out on each change), "earn" grows two stacks of
// coins and raises its arms as the amount goes up, "idle" just stands there. Exposes
// window.obAvatar.mount(el, options). Styles: ob-avatar.css, where the colours are (the clay
// follows --ob-accent, or --oba-clay) and the coin proportions. Only transforms and opacity
// move; under reduced motion it stands still.
(() => {
  "use strict";

  /** Design space: the stage is 260 x 190 units; one unit becomes --u pixels to fit the box. */
  const STAGE_W = 260;
  const STAGE_H = 190;
  const SCENES = ["idle", "build", "earn"];
  const MAX_BRICKS = 20;
  const MAX_COINS = 18;

  // Bricks are 2x1 or 1x1 studs (a stud every 10 units); rows alternate so the joints overlap.
  const PITCH = 10;
  const BRICK_H = 11;
  const BRICK_D = 10;
  const ROWS = [
    [2, 2, 2],
    [1, 2, 2, 1],
  ];
  const BRICK_COLORS = "slate cream teal cream lava slate cream slate teal cream slate lava cream teal slate cream lava slate teal cream".split(" ");
  /** Where things stand on the turntable, in units (x right, z towards the camera). */
  const WALL = { x: 4, z: -6 };
  const CHAR_AT = { idle: 0, build: -40, earn: -28 }; // same as ob-avatar.css
  // Coins: two stacks, the front one takes two coins of every three.
  const COIN_T = 4.2;
  const STACKS = [
    { x: 26, z: 18 },
    { x: 52, z: -6 },
  ];
  const JITTER = [0, 0.8, -0.6, 0.4, -0.9, 0.7, -0.3, 0.9, -0.7, 0.2, -0.5, 0.6];

  // The pose as the earn value goes 0 -> 1 (keys at 0, .25, .5, .75 and 1), in degrees. An arm
  // is set by its lift (0 hanging down, 90 level, 180 straight up) and how far it opens from
  // pointing forward (0) to the side (90): arms come forward, then open into a wide "hooray"
  // that clears the big head.
  const EARN = {
    lift: [4, 34, 80, 120, 150],
    open: [50, 18, 12, 46, 80],
    lean: [0, 0, 1, 2.5, 4], // upper body leans back
    look: [0, 1.5, 3, 5, 7], // head tips up
    stance: [0, 0, 1.5, 3.5, 5.5], // feet apart
  };

  const U = (n) => `calc(var(--u) * ${+n.toFixed(3)})`;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, f) => a + (b - a) * f;
  const div = (cls, parent) => {
    const node = document.createElement("div");
    node.className = cls;
    if (parent) parent.appendChild(node);
    return node;
  };
  /** Smooth curve through evenly spaced keys (Catmull-Rom), so a scrubbed pose has no kinks. */
  const sample = (keys, t) => {
    const last = keys.length - 1;
    const x = clamp(t, 0, 1) * last;
    const i = Math.min(Math.floor(x), last - 1);
    const f = x - i;
    const p0 = keys[Math.max(i - 1, 0)];
    const p1 = keys[i];
    const p2 = keys[i + 1];
    const p3 = keys[Math.min(i + 2, last)];
    return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
  };

  // The six faces of a w x h x d box centred at (cx, cy, cz) from its group's point (CSS axes:
  // y down, z towards the camera). Each face grows by a fraction of a pixel to hide the seams.
  const FACE = {
    f: (w, h, d) => [w, h, "", d / 2],
    k: (w, h, d) => [w, h, "rotateY(180deg)", d / 2],
    r: (w, h, d) => [d, h, "rotateY(90deg)", w / 2],
    l: (w, h, d) => [d, h, "rotateY(-90deg)", w / 2],
    t: (w, h, d) => [w, d, "rotateX(90deg)", h / 2],
    b: (w, h, d) => [w, d, "rotateX(-90deg)", h / 2],
  };
  const faces = (group, w, h, d, cx, cy, cz, keys) => {
    const out = {};
    for (const key of keys) {
      const [fw, fh, turn, dist] = FACE[key](w, h, d);
      const face = div(`oba-f oba-f-${key}`, group);
      face.style.cssText =
        `width:calc(var(--u) * ${fw} + 1.2px);height:calc(var(--u) * ${fh} + 1.2px);` +
        `margin:calc(var(--u) * ${-fh / 2} - 0.6px) 0 0 calc(var(--u) * ${-fw / 2} - 0.6px);` +
        `transform:translate3d(${U(cx)},${U(cy)},${U(cz)}) ${turn} translateZ(${U(dist)})`;
      out[key] = face;
    }
    return out;
  };
  const box = (parent, cls, w, h, d, cx, cy, cz, keys) => {
    const group = div(`oba-g ${cls}`, parent);
    return { group, faces: faces(group, w, h, d, cx, cy, cz, keys) };
  };
  const place = (node, x, y, z) => {
    node.style.translate = `${U(x)} ${U(y)} ${U(z)}`;
    return node;
  };

  /** The wall's bricks in building order: bottom row first, left to right. */
  const WALL_PLAN = (() => {
    const plan = [];
    for (let row = 0; plan.length < MAX_BRICKS; row++) {
      let x = 0;
      for (const len of ROWS[row % 2]) {
        if (plan.length === MAX_BRICKS) break;
        plan.push({ row, len, x0: x, x1: x + len * PITCH });
        x += len * PITCH;
      }
    }
    return plan;
  })();

  function mount(host, options) {
    if (!host || typeof host.appendChild !== "function") throw new TypeError("obAvatar.mount needs an element");
    const opts = options || {};
    const motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let reduced = !!(motionQuery && motionQuery.matches);
    let unit = 1; // px per design unit
    let scene = "idle";
    let amount = 0; // t, 0..1
    let count = 1; // n bricks
    let dead = false;

    const timers = new Set();
    const later = (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id);
        if (!dead) fn();
      }, ms);
      timers.add(id);
    };

    // ---- build the scene ---------------------------------------------------------------
    const root = div("ob-avatar");
    root.setAttribute("aria-hidden", "true");
    root.dataset.scene = scene;
    root.classList.toggle("oba-reduced", reduced);

    const back = div("oba-back", root);
    div("oba-spot", back);
    div("oba-pool", back);
    const stage = div("oba-stage", root);
    const world = div("oba-g oba-world", stage);
    for (let i = 1; i <= 3; i++) div(`oba-plinth oba-plinth-${i}`, world);
    const turn = div("oba-g oba-turn", world);
    div("oba-disc", turn);

    // The character, feet at the group's point. Chunky: a big head, a short body, stubby legs.
    const char = div("oba-g oba-char", turn);
    div("oba-cshadow", char);
    const hop = div("oba-g oba-sized oba-hop", char);
    const legA = place(div("oba-g oba-leg", hop), -11, -30, 0);
    const legB = place(div("oba-g oba-leg", hop), 11, -30, 0);
    box(legA, "oba-clay oba-legbox", 20, 30, 22, 0, 15, 0, "ftlrk");
    box(legB, "oba-clay oba-legbox", 20, 30, 22, 0, 15, 0, "ftlrk");
    const upper = place(div("oba-g oba-upper", hop), 0, -30, 0);
    const breath = div("oba-g oba-sized oba-breath", upper);
    box(breath, "oba-clay oba-torso", 46, 40, 28, 0, -20, 0, "ftlrk");
    const neck = place(div("oba-g oba-neck", breath), 0, -40, 0);
    const headIdle = div("oba-g oba-sized oba-headidle", neck);
    const head = box(headIdle, "oba-clay oba-head", 54, 46, 48, 0, -23, 0, "ftlrkb");
    const eyes = div("oba-eyes", head.faces.f);
    div("oba-eye", eyes);
    div("oba-eye", eyes);
    // shoulders a little under the head's edge, so a turning arm never cuts into it
    const armA = place(div("oba-g oba-arm oba-arm-a", breath), -30.6, -31, 0);
    const armB = place(div("oba-g oba-arm oba-arm-b", breath), 30.6, -31, 0);
    box(div("oba-g oba-sway", armA), "oba-clay oba-armbox", 15, 37, 17, 0, 13.5, 0, "ftlrkb");
    box(div("oba-g oba-sway", armB), "oba-clay oba-armbox", 15, 37, 17, 0, 13.5, 0, "ftlrkb");

    // The wall: every brick exists from the start, hidden until it is counted.
    const wall = place(div("oba-g oba-wall", turn), WALL.x, 0, WALL.z);
    const wallShadow = div("oba-wshadow", wall);
    const bricks = WALL_PLAN.map((spec, i) => {
      const w = spec.len * PITCH;
      const node = place(div("oba-g oba-brick", wall), (spec.x0 + spec.x1) / 2, -spec.row * BRICK_H, 0);
      node.dataset.c = BRICK_COLORS[i];
      const sides = faces(node, w, BRICK_H, BRICK_D, 0, -BRICK_H / 2, 0, "ftlr");
      const studs = [];
      for (let s = 0; s < spec.len; s++) {
        const stud = div("oba-stud", node);
        const sx = (s - (spec.len - 1) / 2) * PITCH;
        stud.style.transform = `translate3d(${U(sx)},${U(-BRICK_H - 1.9)},0) rotateX(90deg)`;
        studs.push({ node: stud, at: spec.x0 + PITCH / 2 + s * PITCH });
      }
      node.style.display = "none";
      return { ...spec, node, sides, studs, on: false, landed: false, anim: null };
    });

    // The coins: two stacks drawn flat and turned to face the camera, a shadow under each.
    const coinGroup = div("oba-g oba-coins", turn);
    const stacks = STACKS.map((at, s) => {
      const bill = place(div("oba-g oba-bill", coinGroup), at.x, 0, at.z);
      const floor = div("oba-coinshadow", coinGroup);
      floor.style.transform = `translate3d(${U(at.x)},${U(-0.6)},${U(at.z)}) rotateX(90deg)`;
      const plane = div("oba-stack", bill);
      return { plane, floor, glow: s === 0 ? div("oba-coinglow", plane) : null, size: 0 };
    });
    const coins = [];
    for (let k = 0; k < MAX_COINS; k++) {
      const stack = stacks[k % 3 === 2 ? 1 : 0];
      const node = div("oba-coin", stack.plane);
      node.style.bottom = U(stack.size * COIN_T);
      node.style.marginLeft = U(JITTER[stack.size % JITTER.length]);
      node.style.display = "none";
      stack.size++;
      coins.push({ node, stack, on: false, anim: null });
    }

    // ---- size: fit the design stage into the box ----------------------------------------
    // A new scale is a new size, not a move: .oba-snap turns the slide transitions off while
    // --u changes (the first fit, a hidden step being shown, a resize), so nothing glides.
    root.classList.add("oba-snap");
    const fit = () => {
      const w = root.clientWidth;
      const h = root.clientHeight;
      if (!w || !h) return;
      unit = Math.min(w / STAGE_W, h / STAGE_H);
      const next = `${unit.toFixed(4)}px`;
      if (root.style.getPropertyValue("--u") !== next) {
        root.classList.add("oba-snap");
        root.style.setProperty("--u", next);
        void root.offsetWidth; // let the new size land with transitions off
      }
      root.classList.remove("oba-snap");
    };
    let resizer = null; // set up once the root is in the page (end of mount)

    // ---- pose: written straight into the transforms, smoothed over ~60 ms ---------------
    const written = new Map();
    const put = (node, value) => {
      if (written.get(node) !== value) {
        written.set(node, value);
        node.style.transform = value;
      }
    };
    let pose = 0; // the earn amount the body shows now
    let poseTo = 0;
    let poseTau = 60;
    let reach = 0; // 0..1, the arm out to place a brick
    let reachTo = 0;
    let reachUntil = 0;
    let aim = 60; // degrees from hanging down, towards the brick
    let aimTo = 60;
    let cheering = false;

    const apply = () => {
      const t = pose;
      // the right arm leads by a hair, so the two never move like one piece
      const tA = clamp(t - 0.025, 0, 1);
      const tB = clamp(t + 0.025, 0, 1);
      let liftB = sample(EARN.lift, tB);
      let openB = sample(EARN.open, tB);
      if (reach > 0.001) {
        liftB = mix(liftB, aim, reach);
        openB = mix(openB, 80, reach);
      }
      const stance = sample(EARN.stance, t);
      put(armA, `rotateY(${(-sample(EARN.open, tA)).toFixed(2)}deg) rotateX(${sample(EARN.lift, tA).toFixed(2)}deg)`);
      put(armB, `rotateY(${openB.toFixed(2)}deg) rotateX(${liftB.toFixed(2)}deg)`);
      put(upper, `rotateX(${sample(EARN.lean, t).toFixed(2)}deg) rotateZ(${(-reach * 3).toFixed(2)}deg)`);
      put(neck, `rotateY(${(reach * 24).toFixed(2)}deg) rotateX(${(sample(EARN.look, t) + reach * (aim - 70) * 0.12).toFixed(2)}deg)`);
      put(legA, `rotateZ(${stance.toFixed(2)}deg)`);
      put(legB, `rotateZ(${(-stance).toFixed(2)}deg)`);
      const cheer = scene === "earn" && !reduced && (cheering ? t > 0.93 : t > 0.965);
      if (cheer !== cheering) {
        cheering = cheer;
        root.classList.toggle("oba-cheer", cheer);
      }
    };

    let raf = 0;
    let lastFrame = 0;
    let paused = false;
    const settle = () => {
      pose = poseTo;
      reach = 0;
      reachTo = 0;
      aim = aimTo;
    };
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(64, Math.max(1, now - lastFrame));
      lastFrame = now;
      if (reachTo && now > reachUntil) reachTo = 0;
      pose += (poseTo - pose) * (1 - Math.exp(-dt / poseTau));
      reach += (reachTo - reach) * (1 - Math.exp(-dt / (reachTo ? 34 : 52)));
      aim += (aimTo - aim) * (1 - Math.exp(-dt / 40));
      const still = Math.abs(poseTo - pose) < 0.0005 && !reachTo && reach < 0.002 && Math.abs(aimTo - aim) < 0.05;
      if (still) settle();
      apply();
      if (!still) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (dead) return;
      if (reduced || paused) {
        settle();
        apply();
        return;
      }
      if (!raf) {
        lastFrame = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    // ---- bricks ----------------------------------------------------------------------------
    const canAnimate = (node) => !reduced && !paused && typeof node.animate === "function";
    const LAND = 0.45; // the drop touches down at 45% of its 320 ms
    const brickIn = (brick, delay) => {
      brick.on = true;
      if (brick.anim) brick.anim.cancel();
      brick.anim = null;
      brick.node.style.display = "";
      if (!canAnimate(brick.node)) {
        brick.landed = true;
        return;
      }
      // Until it lands, a falling brick hides nothing under it (no open top on the brick below).
      brick.landed = false;
      // a tiny drop, a squash on landing, one small bounce
      const anim = brick.node.animate(
        [
          { transform: `translate3d(0,${-16 * unit}px,0) scale3d(0.6,0.6,0.6)`, easing: "cubic-bezier(.55,0,.9,.55)" },
          { transform: "translate3d(0,0,0) scale3d(1.08,0.84,1.08)", offset: 0.45, easing: "cubic-bezier(.2,.7,.4,1)" },
          { transform: `translate3d(0,${-3.2 * unit}px,0) scale3d(0.97,1.05,0.97)`, offset: 0.72, easing: "cubic-bezier(.6,0,.8,.5)" },
          { transform: "translate3d(0,0,0) scale3d(1.02,0.97,1.02)", offset: 0.88, easing: "ease-out" },
          { transform: "translate3d(0,0,0) scale3d(1,1,1)" },
        ],
        { duration: 320, delay, fill: "backwards" },
      );
      brick.anim = anim;
      later(() => {
        if (brick.anim !== anim) return;
        brick.landed = true;
        tidyWall();
      }, delay + 320 * LAND);
    };
    const brickOut = (brick, delay) => {
      brick.on = false;
      brick.landed = false;
      if (brick.anim) brick.anim.cancel();
      brick.anim = null;
      if (!canAnimate(brick.node) || brick.node.style.display === "none") {
        brick.node.style.display = "none";
        return;
      }
      const anim = brick.node.animate(
        [
          { transform: "translate3d(0,0,0) scale3d(1,1,1)" },
          { transform: `translate3d(0,${-3 * unit}px,0) scale3d(1.06,1.06,1.06)`, offset: 0.3 },
          { transform: `translate3d(0,${-2 * unit}px,0) scale3d(0.01,0.01,0.01)` },
        ],
        { duration: 200, delay, easing: "cubic-bezier(.5,0,.9,.5)", fill: "forwards" },
      );
      brick.anim = anim;
      anim.onfinish = () => {
        if (brick.anim !== anim) return;
        brick.node.style.display = "none";
        brick.anim = null;
        anim.cancel();
      };
    };
    const shown = new Map();
    const show = (node, on) => {
      if (shown.get(node) !== on) {
        shown.set(node, on);
        node.style.display = on ? "" : "none";
      }
    };
    /** Drops what the bricks around now hide (tops and studs under a brick, sides against a
     *  neighbour): fewer layers, and no seams leaking through the joints. Only bricks that
     *  have landed count. */
    const tidyWall = () => {
      const on = bricks.filter((b) => b.on && b.landed);
      for (const brick of bricks) {
        const above = on.filter((b) => b.row === brick.row + 1);
        const overlap = above.reduce((sum, b) => sum + Math.max(0, Math.min(b.x1, brick.x1) - Math.max(b.x0, brick.x0)), 0);
        show(brick.sides.t, overlap < brick.x1 - brick.x0);
        show(brick.sides.l, !on.some((b) => b.row === brick.row && b.x1 === brick.x0));
        show(brick.sides.r, !on.some((b) => b.row === brick.row && b.x0 === brick.x1));
        for (const stud of brick.studs) show(stud.node, !above.some((b) => b.x0 < stud.at && b.x1 > stud.at));
      }
      // the shadow spans the bottom row as far as it goes
      const bottom = on.filter((b) => b.row === 0);
      const width = bottom.length ? Math.max(...bottom.map((b) => b.x1)) : 0;
      const scale = `${Math.max(0.2, (width + 16) / 76).toFixed(3)} 1`;
      if (wallShadow.style.scale !== scale) wallShadow.style.scale = scale;
    };
    /** Shows exactly `want` bricks. `mode`: "enter" staggers them in, "exit" takes all away. */
    const setBricks = (want, mode) => {
      const added = [];
      const removed = [];
      bricks.forEach((brick, i) => {
        const on = i < want;
        if (on && !brick.on) added.push(brick);
        if (!on && brick.on) removed.push(brick);
      });
      const stagger = mode === "enter" ? Math.min(22, 240 / Math.max(1, added.length)) : 26;
      added.forEach((brick, i) => brickIn(brick, i * stagger));
      removed.reverse().forEach((brick, i) => brickOut(brick, mode === "exit" ? i * 8 : i * 18));
      tidyWall();
      if (mode || (!added.length && !removed.length)) return;
      // the arm goes out towards the brick that changed
      const target = added.length ? added[added.length - 1] : removed[0];
      const dx = WALL.x + (target.x0 + target.x1) / 2 - (CHAR_AT.build + 30.6);
      const dy = 61 - (target.row + 1) * BRICK_H;
      aimTo = clamp((Math.atan2(dx, dy) * 180) / Math.PI, 32, 128);
      reachTo = 1;
      reachUntil = performance.now() + 110;
      kick();
    };

    // ---- coins -----------------------------------------------------------------------------
    const coinIn = (coin, delay) => {
      coin.on = true;
      if (coin.anim) coin.anim.cancel();
      coin.anim = null;
      coin.node.style.display = "";
      if (!canAnimate(coin.node)) return;
      coin.anim = coin.node.animate(
        [
          { transform: `translateY(${-15 * unit}px)`, opacity: 0, easing: "cubic-bezier(.55,0,.9,.55)" },
          { transform: "translateY(0)", opacity: 1, offset: 0.5, easing: "cubic-bezier(.2,.7,.4,1)" },
          { transform: `translateY(${-2.6 * unit}px)`, opacity: 1, offset: 0.76, easing: "cubic-bezier(.6,0,.8,.5)" },
          { transform: "translateY(0)", opacity: 1 },
        ],
        { duration: 280, delay, fill: "backwards" },
      );
    };
    const coinOut = (coin, delay) => {
      coin.on = false;
      if (coin.anim) coin.anim.cancel();
      coin.anim = null;
      if (!canAnimate(coin.node) || coin.node.style.display === "none") {
        coin.node.style.display = "none";
        return;
      }
      const anim = coin.node.animate(
        [
          { transform: "translateY(0)", opacity: 1 },
          { transform: `translateY(${-7 * unit}px)`, opacity: 0 },
        ],
        { duration: 160, delay, easing: "cubic-bezier(.4,0,.9,.6)", fill: "forwards" },
      );
      coin.anim = anim;
      anim.onfinish = () => {
        if (coin.anim !== anim) return;
        coin.node.style.display = "none";
        coin.anim = null;
        anim.cancel();
      };
    };
    const setCoins = (want, mode) => {
      const added = [];
      const removed = [];
      coins.forEach((coin, i) => {
        const on = i < want;
        if (on && !coin.on) added.push(coin);
        if (!on && coin.on) removed.push(coin);
      });
      const stagger = mode === "enter" ? Math.min(24, 260 / Math.max(1, added.length)) : 22;
      added.forEach((coin, i) => coinIn(coin, i * stagger));
      removed.reverse().forEach((coin, i) => coinOut(coin, mode === "exit" ? i * 6 : i * 14));
      for (const stack of stacks) stack.floor.classList.toggle("is-on", coins.some((c) => c.on && c.stack === stack));
      stacks[0].glow.style.opacity = mode === "exit" ? "0" : (want / MAX_COINS).toFixed(3);
    };

    // ---- public ---------------------------------------------------------------------------
    // The new scene's props come in 140 ms after the old ones start to leave. Values sent in
    // that window (the page usually calls value() right after scene()) are only stored: the
    // entrance shows them, with no "place a brick" gesture in the middle of the change.
    let entering = 0; // id of the scene entrance still waiting, 0 when none
    let enterId = 0;
    const enterProps = () => {
      entering = 0;
      if (scene === "build") setBricks(count, "enter");
      if (scene === "earn") setCoins(Math.round(amount * MAX_COINS), "enter");
    };
    const setScene = (name) => {
      if (dead) return scene;
      if (name === undefined) return scene;
      if (!SCENES.includes(name) || name === scene) return scene;
      const before = scene;
      scene = name;
      root.dataset.scene = name;
      if (before === "build") setBricks(0, "exit");
      if (before === "earn") setCoins(0, "exit");
      poseTo = name === "earn" ? amount : 0;
      poseTau = 150;
      kick();
      if (reduced || paused) enterProps(); // nothing to wait for: the props are there at once
      else {
        const id = ++enterId;
        entering = id;
        later(() => entering === id && enterProps(), 140);
      }
      return scene;
    };

    const value = (t, n) => {
      if (dead) return;
      amount = clamp(Number(t) || 0, 0, 1);
      count = n === undefined || n === null ? Math.round(1 + amount * (MAX_BRICKS - 1)) : clamp(Math.round(Number(n) || 0), 0, MAX_BRICKS);
      if (scene === "earn") {
        poseTo = amount;
        if (!entering) poseTau = 60;
        kick();
      }
      if (entering) return;
      if (scene === "build") setBricks(count);
      if (scene === "earn") setCoins(Math.round(amount * MAX_COINS));
    };

    // ---- pause off screen or in a background tab; follow the reduced-motion setting ------
    let onScreen = true;
    const syncPause = () => {
      const stop = !onScreen || document.hidden;
      if (stop === paused) return;
      paused = stop;
      root.classList.toggle("oba-paused", paused);
      if (paused && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        settle();
        apply();
      }
    };
    const watcher = window.IntersectionObserver
      ? new IntersectionObserver((entries) => {
          onScreen = entries[entries.length - 1].isIntersecting;
          syncPause();
        })
      : null; // observes the root once it is in the page (end of mount)
    document.addEventListener("visibilitychange", syncPause);
    const onMotion = () => {
      reduced = motionQuery.matches;
      root.classList.toggle("oba-reduced", reduced);
      kick(); // settles the pose at once, or lets the hop come back when motion is allowed again
    };
    if (motionQuery) {
      if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotion);
      else if (motionQuery.addListener) motionQuery.addListener(onMotion);
    }

    const destroy = () => {
      if (dead) return;
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      for (const item of [...bricks, ...coins]) if (item.anim) item.anim.cancel();
      if (resizer) resizer.disconnect();
      else window.removeEventListener("resize", fit);
      if (watcher) watcher.disconnect();
      document.removeEventListener("visibilitychange", syncPause);
      if (motionQuery) {
        if (motionQuery.removeEventListener) motionQuery.removeEventListener("change", onMotion);
        else if (motionQuery.removeListener) motionQuery.removeListener(onMotion);
      }
      root.remove();
    };

    // First state: no entrance animation, it is simply there. It is set before the root joins
    // the page, so no CSS transition (the slide to the side, the shadows) can start from it.
    if (opts.t !== undefined || opts.n !== undefined) {
      amount = clamp(Number(opts.t) || 0, 0, 1);
      count = opts.n === undefined || opts.n === null ? Math.round(1 + amount * (MAX_BRICKS - 1)) : clamp(Math.round(Number(opts.n) || 0), 0, MAX_BRICKS);
    }
    const asked = opts.scene !== undefined ? opts.scene : opts.mode; // "mode" is accepted too
    const first = SCENES.includes(asked) ? asked : "idle";
    scene = first;
    root.dataset.scene = first;
    const keep = reduced;
    reduced = true;
    if (first === "build") setBricks(count, "enter");
    if (first === "earn") setCoins(Math.round(amount * MAX_COINS), "enter");
    reduced = keep;
    if (first === "earn") poseTo = pose = amount;
    apply();

    host.appendChild(root);
    fit();
    if (window.ResizeObserver) {
      resizer = new ResizeObserver(fit);
      resizer.observe(root);
    } else window.addEventListener("resize", fit);
    if (watcher) watcher.observe(root);

    return { scene: setScene, value, destroy, el: root };
  }

  window.obAvatar = { mount };
})();
