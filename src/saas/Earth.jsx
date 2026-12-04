// A photo-real Earth in WebGL (three.js): NASA's Blue Marble on a sphere, lit
// by a fixed sun so one side falls into night, a blue atmosphere on the rim,
// and, when given a place, a glowing marker with its name. Loaded on demand
// (space.jsx's <Globe>), so only the pages that show it carry three.js.
//
// Behaviour, all driven by props read every frame:
// - `focus` {lat, lon}: the globe turns to bring it to the front, then sways
//   slowly around it. Without it, the globe faces `home` (Europe/Africa) and
//   spins slowly (`idle="spin"`) or sways around it (`idle="sway"`).
// - `latFactor`: how far the tilt follows the place's latitude (1 = centred).
// - `hurry`: shortens a turn under way. `onArrive`: once, when it faces `focus`.
// - `zoom`: the camera dives towards the front (the explorer's search).
// - `paused`: no rendering (hidden behind something else).
// With prefers-reduced-motion: no turn, no spin, no pulse. Without WebGL (or
// if the texture fails): a flat CSS globe from the same image.
import React, { useEffect, useRef, useState } from "react";
import {
  AdditiveBlending, BackSide, CanvasTexture, Group, LinearMipmapLinearFilter, Mesh, PerspectiveCamera,
  RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, Texture, Vector3, WebGLRenderer,
} from "three";

export const EARTH_TEXTURE = "/textures/earth-2k.jpg";
const DEG = Math.PI / 180;
const HOME = { lat: 22, lon: 14 }; // Europe above, Africa below
const ATMO = [0.3, 0.64, 1.0]; // #4da3ff
const SUN = new Vector3(-0.62, 0.42, 0.66).normalize(); // camera space: upper left, in front
const ATMO_R = 1.17;

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeIn = (t) => t * t * t;
const yawOf = (lon) => -(lon + 90) * DEG;
const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const keyOf = (p) => (p ? `${p.lat.toFixed(4)},${p.lon.toFixed(4)}` : "");
const valid = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon);

// One download of the image for every globe on the page.
let imagePromise = null;
function loadImage() {
  if (!imagePromise) {
    imagePromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => { imagePromise = null; reject(new Error("texture")); };
      img.src = EARTH_TEXTURE;
    });
  }
  return imagePromise;
}

export const preloadTexture = () => { loadImage().catch(() => {}); };

const VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vP;
void main() {
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vP = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const EARTH_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uSun;
uniform vec3 uAtmo;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vP;
void main() {
  vec3 tex = texture2D(uMap, vUv).rgb;
  vec3 albedo = pow(tex, vec3(2.2));
  vec3 n = normalize(vN);
  vec3 v = normalize(-vP);
  float ndl = dot(n, uSun);
  float day = smoothstep(-0.18, 0.42, ndl);
  float shade = day * (0.5 + 0.62 * clamp(ndl, 0.0, 1.0));
  vec3 color = albedo * shade * 1.45;
  // The air seen edge-on: blue haze on the lit limb, a trace on the night side.
  float rim = pow(1.0 - max(dot(n, v), 0.0), 2.6);
  float lit = smoothstep(-0.35, 0.55, ndl);
  color = mix(color, uAtmo * (0.10 + 0.75 * lit), rim * (0.18 + 0.4 * lit));
  color += uAtmo * rim * 0.04;
  // A little moonlight, so the night side keeps its shapes.
  color += albedo * 0.012;
  gl_FragColor = vec4(pow(color, vec3(1.0 / 2.2)), 1.0);
}`;

const ATMO_FRAG = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uAtmo;
uniform float uEdge;
varying vec3 vN;
varying vec3 vP;
void main() {
  vec3 n = normalize(vN);
  float t = dot(n, normalize(-vP));
  float g = clamp(-t / uEdge, 0.0, 1.0);
  float glow = pow(g, 2.6) * 0.62 + pow(g, 9.0) * 0.38;
  vec2 side = normalize(n.xy + 1e-5);
  float lit = smoothstep(-0.8, 0.8, dot(side, normalize(uSun.xy)));
  float a = glow * (0.3 + 0.7 * lit);
  gl_FragColor = vec4(uAtmo * a, a);
}`;

// A soft dot for the marker, and a ring for its pulse.
function spriteTexture(kind) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (kind === "dot") {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.14, "rgba(255,255,255,1)");
    r.addColorStop(0.22, "rgba(255,150,165,0.95)");
    r.addColorStop(0.45, "rgba(255,106,125,0.35)");
    r.addColorStop(1, "rgba(255,106,125,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  } else {
    g.strokeStyle = "rgba(255,150,165,1)";
    g.lineWidth = 7;
    g.beginPath();
    g.arc(64, 64, 52, 0, Math.PI * 2);
    g.stroke();
  }
  return new CanvasTexture(c);
}

// A point on the unit sphere in three.js's SphereGeometry layout (u = 0 at -180°).
function surface({ lat, lon }, r = 1) {
  const phi = (lon + 180) * DEG;
  const theta = (90 - lat) * DEG;
  return new Vector3(-Math.cos(phi) * Math.sin(theta) * r, Math.cos(theta) * r, Math.sin(phi) * Math.sin(theta) * r);
}

// The flat stand-in: the image scrolling inside a shaded disc.
function FlatEarth({ focus, home, fit }) {
  const lon = valid(focus) ? focus.lon : home.lon;
  // The strip holds two copies of the map, each twice the disc's width (180° in view).
  const start = (((lon + 180) / 360 - 0.25 + 1) % 1) * 50;
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="relative overflow-hidden rounded-full" style={{ width: `${fit * 100}%`, aspectRatio: "1", boxShadow: "0 0 60px 6px rgba(77,163,255,0.35), 0 0 160px 30px rgba(77,163,255,0.12)" }}>
        <div className="mv-earth-strip absolute inset-y-0 left-0 w-[400%]" style={{ backgroundImage: `url(${EARTH_TEXTURE})`, backgroundSize: "50% 100%", backgroundRepeat: "repeat-x", "--mv-from": `-${start}%`, "--mv-to": `-${start + 50}%`, transform: `translateX(-${start}%)` }} />
        <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle at 32% 30%, rgba(255,255,255,0.10), transparent 45%), radial-gradient(circle at 30% 28%, transparent 48%, rgba(0,0,0,0.55) 78%, rgba(0,0,0,0.9) 100%)", boxShadow: "inset 0 0 24px 4px rgba(120,180,255,0.45)" }} />
      </div>
      <style>{"@keyframes mv-earth-scroll{from{transform:translateX(var(--mv-from))}to{transform:translateX(var(--mv-to))}}.mv-earth-strip{animation:mv-earth-scroll 160s linear infinite}@media (prefers-reduced-motion: reduce){.mv-earth-strip{animation:none}}"}</style>
    </div>
  );
}

export default function Earth({
  focus = null, home = null, idle = "spin", latFactor = 0.55, marker = false, label = "", turnMs = 2600, spinIn = 1.3, hurry = false,
  zoom = false, zoomMs = 700, paused = false, interactive = true, fit = 0.8, onArrive, className = "",
}) {
  const wrap = useRef(null);
  const host = useRef(null);
  const tag = useRef(null);
  const live = useRef({});
  live.current = { focus: valid(focus) ? focus : null, home: valid(home) ? home : HOME, idle, latFactor, marker, interactive, hurry, zoom, zoomMs, paused, onArrive, turnMs, spinIn, fit };
  const [flat, setFlat] = useState(false);
  const [shown, setShown] = useState(false);
  // The flat stand-in does not turn: it "arrives" as soon as there is a place.
  const flatArrived = useRef(false);
  const hasFocus = valid(focus);
  useEffect(() => {
    if (flat && hasFocus && !flatArrived.current) { flatArrived.current = true; live.current.onArrive?.(); }
  }, [flat, hasFocus]);

  useEffect(() => {
    const box = wrap.current;
    const reduced = reducedMotion();
    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFlat(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;";
    host.current.appendChild(canvas);

    const scene = new Scene();
    const camera = new PerspectiveCamera(22, 1, 0.05, 50);
    const tilt = new Group();
    const globe = new Group();
    tilt.add(globe);
    scene.add(tilt);

    const sphere = new SphereGeometry(1, 128, 96);
    const earthMat = new ShaderMaterial({
      vertexShader: VERT, fragmentShader: EARTH_FRAG,
      uniforms: { uMap: { value: null }, uSun: { value: SUN }, uAtmo: { value: new Vector3(...ATMO) } },
    });
    const earth = new Mesh(sphere, earthMat);
    globe.add(earth);

    const atmoGeo = new SphereGeometry(ATMO_R, 96, 64);
    const atmoMat = new ShaderMaterial({
      vertexShader: VERT, fragmentShader: ATMO_FRAG, side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { uSun: { value: SUN }, uAtmo: { value: new Vector3(...ATMO) }, uEdge: { value: Math.sqrt(1 - 1 / (ATMO_R * ATMO_R)) } },
    });
    scene.add(new Mesh(atmoGeo, atmoMat));

    const dotTex = spriteTexture("dot");
    const ringTex = spriteTexture("ring");
    const dot = new Sprite(new SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false }));
    const ring = new Sprite(new SpriteMaterial({ map: ringTex, transparent: true, depthWrite: false }));
    dot.scale.setScalar(0.1);
    dot.visible = ring.visible = false;
    globe.add(dot, ring);

    let texture = null;
    const s = {
      t: 0, ready: false, size: [0, 0], dist: 6, d0: 6,
      yaw: 0, pitch: 0, base: 0, basePitch: 0,
      turn: null, settledAt: 0, key: "", hurried: false, arrivedOnce: false,
      userYaw: 0, userPitch: 0, vel: 0, drag: null, zoomAt: null, last: "",
    };
    const world = new Vector3();
    const markerAt = new Vector3();

    const resize = () => {
      const w = Math.max(1, box.clientWidth);
      const h = Math.max(1, box.clientHeight);
      s.size = [w, h];
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // The Earth's radius is `fit` of half the shorter side.
      const half = (1 / live.current.fit) * (w < h ? h / w : 1);
      s.d0 = half / Math.tan((camera.fov / 2) * DEG);
      if (s.zoomAt === null) s.dist = s.d0;
      camera.updateProjectionMatrix();
      s.last = "";
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(box);

    const targetOf = (p) => [yawOf(p.lon), p.lat * DEG * live.current.latFactor];
    // A turn towards `p`, eastwards like the planet, never more than a turn.
    const plan = (p, dur) => {
      const [ty, tp] = targetOf(p);
      let to = ty + 2 * Math.PI * Math.round((s.yaw - ty) / (2 * Math.PI));
      if (to < s.yaw - 0.3) to += 2 * Math.PI;
      s.turn = { from: [s.yaw, s.pitch], to: [to, tp], t0: s.t, dur: Math.max(0.05, dur / 1000) };
    };
    const arrive = () => {
      s.settledAt = s.t;
      // `onArrive` is about a place: facing `home` does not count.
      if (!s.arrivedOnce && live.current.focus) { s.arrivedOnce = true; live.current.onArrive?.(); }
    };

    const start = () => {
      const f = live.current.focus;
      s.key = keyOf(f);
      if (f) {
        const [ty, tp] = targetOf(f);
        s.base = ty; s.basePitch = tp;
        if (reduced) { s.yaw = ty; s.pitch = tp; arrive(); } else {
          s.yaw = ty - live.current.spinIn; s.pitch = tp * 0.7;
          plan(f, live.current.turnMs);
        }
      } else {
        s.yaw = s.base = yawOf(live.current.home.lon);
        s.pitch = s.basePitch = live.current.home.lat * DEG;
        arrive();
      }
    };

    const frame = (dt) => {
      const L = live.current;
      s.t += dt;
      const f = L.focus;
      const key = keyOf(f);
      if (key !== s.key && f) {
        s.key = key;
        if (reduced) { [s.base, s.basePitch] = targetOf(f); s.turn = null; arrive(); } else {
          const left = s.turn ? s.turn.dur * 1000 - (s.t - s.turn.t0) * 1000 : 0;
          plan(f, L.hurry ? 300 : s.turn ? Math.max(450, left) : L.turnMs);
        }
      }
      if (L.hurry && !s.hurried && s.turn) {
        s.hurried = true;
        const left = s.turn.dur - (s.t - s.turn.t0);
        if (left > 0.3) plan(f || L.home, 300);
      }
      if (s.turn) {
        const k = Math.min(1, (s.t - s.turn.t0) / s.turn.dur);
        const e = easeInOut(k);
        s.yaw = s.turn.from[0] + (s.turn.to[0] - s.turn.from[0]) * e;
        s.pitch = s.turn.from[1] + (s.turn.to[1] - s.turn.from[1]) * e;
        if (k >= 1) { s.base = s.turn.to[0]; s.basePitch = s.turn.to[1]; s.turn = null; arrive(); }
      } else if (!reduced) {
        const since = s.t - s.settledAt;
        // Around a place: a slow sway that keeps it in sight. Else a slow spin.
        s.yaw = f || L.idle === "sway" ? s.base + 0.3 * Math.sin((since * 2 * Math.PI) / 90) : s.base + since * 0.035;
        s.pitch = s.basePitch;
      } else { s.yaw = s.base; s.pitch = s.basePitch; }

      if (!s.drag) {
        s.userYaw += s.vel * dt;
        s.vel *= Math.exp(-dt * 2.5);
        s.userPitch *= Math.exp(-dt * 1.2);
      }
      if (L.zoom && s.zoomAt === null) s.zoomAt = s.t;
      if (s.zoomAt !== null) {
        const k = reduced ? 1 : Math.min(1, (s.t - s.zoomAt) / (L.zoomMs / 1000));
        s.dist = s.d0 - (s.d0 - 1.12) * easeIn(k);
      }

      globe.rotation.y = s.yaw + s.userYaw;
      tilt.rotation.x = s.pitch + s.userPitch;
      camera.position.set(0, 0, s.dist);
      camera.lookAt(0, 0, 0);

      // The marker: faded out as it nears the edge, hidden behind.
      const showMarker = L.marker && f;
      let facing = -1;
      if (showMarker) {
        const p = surface(f, 1.004);
        dot.position.copy(p); ring.position.copy(p);
        tilt.updateMatrixWorld(true);
        markerAt.copy(p).applyMatrix4(globe.matrixWorld);
        world.copy(markerAt).normalize();
        facing = world.dot(new Vector3(0, 0, 1));
        const o = Math.min(1, Math.max(0, (facing - 0.08) / 0.22));
        dot.visible = ring.visible = o > 0;
        dot.material.opacity = o;
        const k = reduced ? 0.4 : (s.t % 2.2) / 2.2;
        ring.scale.setScalar(0.06 + k * 0.2);
        ring.material.opacity = o * (reduced ? 0.5 : (1 - k) ** 1.6) * 0.9;
      } else { dot.visible = ring.visible = false; }

      // Its name, beside it once the turn is over.
      if (tag.current) {
        const on = showMarker && !s.turn && facing > 0.3 && s.zoomAt === null;
        if (on) {
          const v = markerAt.clone().project(camera);
          const x = ((v.x + 1) / 2) * s.size[0];
          const y = ((1 - v.y) / 2) * s.size[1];
          tag.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        }
        tag.current.style.opacity = on ? "1" : "0";
      }

      // Drawn only when something moved.
      const sig = `${globe.rotation.y.toFixed(5)}|${tilt.rotation.x.toFixed(5)}|${s.dist.toFixed(4)}|${s.size}|${showMarker ? ring.scale.x.toFixed(3) : ""}`;
      if (sig !== s.last) { s.last = sig; renderer.render(scene, camera); }
    };

    // The loop: paused when the tab is hidden, when the globe is off screen,
    // or when the page says so.
    let raf = 0;
    let prev = 0;
    let onScreen = true;
    const loop = (now) => {
      raf = 0;
      const dt = prev ? Math.min(0.1, (now - prev) / 1000) : 0.016;
      prev = now;
      if (s.ready) frame(dt);
      schedule();
    };
    const schedule = () => {
      if (raf) return;
      if (document.hidden || !onScreen || live.current.paused) { prev = 0; idle = setTimeout(schedule, 250); return; }
      raf = requestAnimationFrame(loop);
    };
    let idle = 0;
    const wake = () => { clearTimeout(idle); schedule(); };
    document.addEventListener("visibilitychange", wake);
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; wake(); }) : null;
    io?.observe(box);

    // Drag to turn it a little.
    const down = (e) => {
      if (!live.current.interactive || e.button > 0) return;
      s.drag = { x: e.clientX, y: e.clientY, t: performance.now() };
      s.vel = 0;
      canvas.setPointerCapture?.(e.pointerId);
    };
    const move = (e) => {
      if (!s.drag) return;
      const k = 2.2 / Math.max(200, Math.min(...s.size));
      const dx = e.clientX - s.drag.x;
      const dy = e.clientY - s.drag.y;
      const now = performance.now();
      s.userYaw += dx * k;
      s.userPitch = Math.max(-0.6, Math.min(0.6, s.userPitch + dy * k));
      s.vel = (dx * k) / Math.max(0.008, (now - s.drag.t) / 1000);
      s.drag = { x: e.clientX, y: e.clientY, t: now };
    };
    const up = () => { if (s.drag && performance.now() - s.drag.t > 80) s.vel = 0; s.drag = null; };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    const lost = (e) => { e.preventDefault(); setFlat(true); };
    canvas.addEventListener("webglcontextlost", lost);

    let alive = true;
    loadImage().then((img) => {
      if (!alive) return;
      texture = new Texture(img);
      texture.wrapS = RepeatWrapping;
      texture.minFilter = LinearMipmapLinearFilter;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      texture.needsUpdate = true;
      earthMat.uniforms.uMap.value = texture;
      start();
      s.ready = true;
      frame(0);
      setShown(true);
    }).catch(() => {
      if (!alive) return;
      setFlat(true);
    });
    schedule();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", wake);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("webglcontextlost", lost);
      sphere.dispose(); atmoGeo.dispose(); earthMat.dispose(); atmoMat.dispose();
      dot.material.dispose(); ring.material.dispose(); dotTex.dispose(); ringTex.dispose();
      texture?.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      canvas.remove();
    };
  }, []);

  return (
    <div ref={wrap} className={`relative h-full w-full ${className}`}>
      {/* a wide, faint blue haze behind the planet */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle closest-side, rgba(77,163,255,0.2) ${fit * 100}%, rgba(77,163,255,0.06) ${(fit * 100 + 100) / 2}%, transparent 100%)`, opacity: shown || flat ? 1 : 0, transition: "opacity 1.2s ease" }} />
      {flat ? <FlatEarth focus={focus} home={valid(home) ? home : HOME} fit={fit} /> : (
        <div ref={host} aria-hidden="true" className="absolute inset-0" style={{ opacity: shown ? 1 : 0, transition: "opacity 1.1s ease" }} />
      )}
      {label && !flat && (
        <div ref={tag} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 transition-opacity duration-500" style={{ opacity: 0 }}>
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0B0B10] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8)]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-[#FF6A7D]"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
            {label}
          </span>
        </div>
      )}
    </div>
  );
}
