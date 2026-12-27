import { useEffect, useRef } from "react";

// Behind the sale's title on /pricing: a wall of dark tiles, lit from behind,
// the light coming through the seams. A wave leaves the title when the page
// opens, then a softer one now and then. The tiles near the mouse or a finger
// lean and let more light through, and a tap sends a wave of its own. Whoever
// asks for less motion gets one still picture; without WebGL there is the glow
// and the grid of index.css (.sale-wall), which this canvas covers once drawn.
const WAVES = 4;
const LIFE = 2.4; // seconds a wave lasts
const EVERY = 6.5; // seconds between two of the soft ones

const VERTEX = "attribute vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }";
const FRAGMENT = `
precision highp float;
uniform vec2 size;       // the canvas, in CSS pixels
uniform float scale;     // drawn pixels per CSS pixel
uniform float time;
uniform float cell;      // a tile and its seam
uniform vec3 lamp;       // the middle of the title, and half its height
uniform vec3 hand;       // the pointer, and how much it is there
uniform vec4 wave[${WAVES}]; // where from, age, strength

const vec3 PINK = vec3(1.0, 0.105, 0.36);
const vec3 PALE = vec3(1.0, 0.62, 0.77);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// The distance to a tile's edge: negative on the tile, positive in the seam.
float tile(vec2 p, float half_, float r) {
  vec2 q = abs(p) - half_ + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// A beam through the lamp, wider as it goes.
float beam(vec2 v, float angle, float thin, float reach) {
  vec2 way = vec2(cos(angle), sin(angle));
  float along = abs(dot(v, way));
  float off = dot(v, vec2(-way.y, way.x)) / (thin * (0.35 + along / reach));
  return exp(-off * off * off * off) * smoothstep(0.0, reach * 0.3, along) * exp(-along / reach);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  vec2 v = p - lamp.xy;
  float wide = min(size.x * 0.46, 560.0);
  vec2 e = v / vec2(wide, max(108.0, wide * 0.42));
  float d2 = dot(e, e);
  float bulb = exp(-d2 * 1.7);
  float far = exp(-length(v / vec2(1.45, 1.0)) / (wide * 0.95 + 60.0));

  float sway = 0.035 * sin(time * 0.31);
  float reach = max(320.0, wide * 1.4);
  float rays = beam(v, -0.52 + sway, 11.0, reach)
    + 0.62 * beam(v, -0.42 - sway * 0.6, 4.2, reach)
    + 0.3 * beam(v, 1.03 - sway, 9.0, reach * 0.62);

  // The tile this point is on, and how far it leans, towards which side.
  vec2 at = v / cell + 0.5;
  vec2 id = floor(at);
  vec2 q = (at - id - 0.5) * cell;
  vec2 c = lamp.xy + id * cell;
  vec2 from = c - hand.xy;
  float near = hand.z * exp(-dot(from, from) / (cell * cell * 4.6));
  vec2 lean = from / max(length(from), 14.0) * near;
  float open = near;
  for (int i = 0; i < ${WAVES}; i++) {
    float age = wave[i].z / ${LIFE.toFixed(1)};
    if (wave[i].w <= 0.0 || age < 0.0 || age > 1.0) continue;
    vec2 w = c - wave[i].xy;
    float l = length(w);
    float ring = (l - (1.0 - (1.0 - age) * (1.0 - age)) * max(size.x * 0.62, 420.0)) / (cell * 1.25);
    float lift = wave[i].w * exp(-ring * ring) * (1.0 - age);
    lean += w / max(l, 1.0) * lift;
    open += lift;
  }
  open = min(open, 1.4);

  // Each seam has a light of its own, which comes and goes.
  vec2 toward = abs(q.x) > abs(q.y) ? vec2(sign(q.x), 0.0) : vec2(0.0, sign(q.y));
  float seed = hash(id + toward * 0.5 + 31.0);
  float breath = 0.5 + 0.5 * sin(time * (0.35 + 0.6 * seed) + 6.283 * hash(id + toward * 0.5 + 7.0));

  float d = tile(q - lean * 1.6, cell * 0.5 - 0.42 - open * 1.1, cell * 0.14);
  float px = 0.75 / scale;
  float seam = smoothstep(-px, px, d);

  // What stands behind the wall here, and what of it gets through.
  float light = far * (0.30 + 0.42 * breath) + bulb * (0.42 + 0.5 * breath) + rays * 0.45 + open * (0.3 + 0.7 * far);
  // Dimmed behind the words under the title.
  vec2 under = vec2(v.x / 330.0, (v.y - lamp.z - 62.0) / 54.0);
  float hush = 1.0 - 0.72 * exp(-dot(under, under) * dot(under, under));
  light *= hush;
  vec3 color = mix(vec3(0.030, 0.018, 0.024), vec3(0.0), exp(-d2 * 0.5));
  // On the tile: the lamp's halo, the beams, the edge that leans to the light.
  color += PINK * (bulb * bulb * 0.88 + bulb * 0.2 + rays * 0.46) * mix(1.0, hush, 0.55);
  color += PALE * pow(bulb, 5.0) * 0.16;
  float side = max(0.0, dot(q / cell, lean)) * 2.0;
  color += PINK * side * side * (0.35 + 0.8 * far);
  color += PINK * light * (0.24 * exp(min(d, 0.0) / 1.3) + 0.07 * exp(min(d, 0.0) / 6.0));
  // In the seam: the light itself, paler where there is more of it.
  vec3 lit = mix(PINK, PALE, min(1.0, light * 1.1)) * min(1.2, light * 1.05) / (1.0 + max(d - 0.6, 0.0) * 0.16);
  color = mix(color, max(color, lit), seam);

  color *= 1.0 - smoothstep(size.y * 0.60, size.y * 0.985, p.y);
  color *= 0.4 + 0.6 * smoothstep(0.0, 130.0, p.y - max(0.0, lamp.y - 300.0));
  color *= smoothstep(0.0, 70.0, p.y);
  color += (hash(gl_FragCoord.xy + fract(time)) - 0.5) / 200.0;
  gl_FragColor = vec4(color, 1.0);
}`;

// The program and its settings, or null where it cannot run.
function light(canvas) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const set = Object.fromEntries(["size", "scale", "time", "cell", "lamp", "hand", "wave"].map((name) => [name, gl.getUniformLocation(program, name)]));
  return { gl, set };
}

export default function SaleWall() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const title = canvas.closest("h1");
    let wall = light(canvas);
    if (!wall) return undefined;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hand = { x: 0, y: 0, there: 0 };
    const goal = { ...hand };
    const waves = [];
    const packed = new Float32Array(WAVES * 4);
    let w = 0, h = 0, lamp = 0, time = 0, last = 0, frame = 0, visible = true, soft = EVERY;

    const send = (x, y, strength) => {
      waves.push({ x, y, strength, since: time });
      if (waves.length > WAVES) waves.shift();
    };
    const paint = () => {
      const { gl, set } = wall;
      packed.fill(0);
      waves.forEach((wave, i) => packed.set([wave.x, wave.y, time - wave.since, wave.strength], i * 4));
      gl.uniform1f(set.time, time);
      gl.uniform3f(set.hand, hand.x, hand.y, hand.there);
      gl.uniform4fv(set.wave, packed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (canvas.dataset.on === undefined) canvas.dataset.on = "";
    };
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      const elapsed = Math.min(64, now - last);
      // Every frame while something moves, half of them the rest of the time.
      const busy = waves.length > 0 || goal.there !== hand.there || Math.abs(goal.x - hand.x) + Math.abs(goal.y - hand.y) > 0.5;
      if (elapsed < (busy ? 12 : 30)) return;
      last = now;
      time += elapsed / 1000;
      while (waves.length && time - waves[0].since > LIFE) waves.shift();
      if (time > soft) { send(w / 2, lamp, 0.5); soft = time + EVERY; }
      const ease = 1 - Math.exp(-elapsed / 90);
      hand.x += (goal.x - hand.x) * ease;
      hand.y += (goal.y - hand.y) * ease;
      hand.there += (goal.there - hand.there) * (goal.there ? ease : 1 - Math.exp(-elapsed / 300));
      if (Math.abs(goal.there - hand.there) < 0.004) hand.there = goal.there;
      paint();
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!wall || !visible || document.hidden || !w || !h) return;
      if (calm.matches) { waves.length = 0; hand.there = goal.there = 0; paint(); }
      else frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!wall || !w || !h) return;
      const { gl, set } = wall;
      const box = title.getBoundingClientRect();
      lamp = box.top + box.height / 2 - canvas.getBoundingClientRect().top;
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2200000 / (w * h)));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(set.size, w, h);
      gl.uniform1f(set.scale, scale);
      gl.uniform1f(set.cell, Math.max(56, Math.min(84, w / 6.6)));
      gl.uniform3f(set.lamp, w / 2, lamp, box.height / 2);
      update();
    };
    const leave = () => { goal.there = 0; };
    const move = (event) => {
      if (!visible || calm.matches) return;
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left, y = event.clientY - bounds.top;
      if (x < 0 || y < 0 || x > w || y > h * 0.9) { leave(); return; }
      goal.x = x;
      goal.y = y;
      goal.there = 1;
      if (hand.there < 0.01) { hand.x = x; hand.y = y; }
      if (event.type === "pointerdown") send(x, y, 0.9);
    };
    const release = (event) => { if (event.pointerType !== "mouse") leave(); };
    const lost = (event) => { event.preventDefault(); cancelAnimationFrame(frame); wall = null; delete canvas.dataset.on; };
    const back = () => { wall = light(canvas); resize(); };

    send(0, 0, 1);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    const ro = new ResizeObserver(() => { resize(); if (time === 0 && waves[0]) { waves[0].x = w / 2; waves[0].y = lamp; } });
    io.observe(canvas);
    ro.observe(canvas);
    ro.observe(title);
    const page = canvas.closest("main");
    const controller = new AbortController();
    const options = { signal: controller.signal, passive: true };
    page.addEventListener("pointermove", move, options);
    page.addEventListener("pointerdown", move, options);
    page.addEventListener("pointerleave", leave, options);
    page.addEventListener("pointercancel", leave, options);
    page.addEventListener("pointerup", release, options);
    window.addEventListener("scroll", leave, options);
    document.addEventListener("visibilitychange", update, options);
    calm.addEventListener("change", update, options);
    canvas.addEventListener("webglcontextlost", lost, { signal: controller.signal });
    canvas.addEventListener("webglcontextrestored", back, { signal: controller.signal });
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  return <span aria-hidden="true" className="sale-wall"><canvas ref={ref} /></span>;
}
