import { useEffect, useRef } from "react";

// Behind the sale's title on /pricing: the library itself. Twenty-four of its
// sites on a band that closes into an infinity sign, in three dimensions, going
// round without end. The title stands where the band crosses itself; on a phone,
// just under it. The unlock window has it over its title as well, on a phone.
// The scene
// turns a little with the pointer. Whoever asks for less motion gets one still
// picture; without WebGL the title keeps its black ground.
const SITES = 24; // public/pricing-loop.webp: 4 across, 6 down, 512 x 320 each
const CUTS = 16; // each site follows the bend in this many steps
const STEPS = 720; // points the band is measured with
const FAR = 9; // from the eye to the middle of the band

const VERTEX = `
attribute vec2 at;      // along the site, and across it: -1 to 1
uniform vec3 path[${CUTS + 1}];
uniform vec3 along[${CUTS + 1}];
uniform float tall;     // half a site's height
uniform mat3 turn;
uniform vec2 size;      // the canvas, in CSS pixels
uniform vec3 eye;       // where the band's middle falls, and pixels per unit
varying vec2 on;
varying vec3 spot;
varying vec3 facing;
void main() {
  int i = int((at.x * 0.5 + 0.5) * ${CUTS}.0 + 0.5);
  vec3 p = path[i];
  vec3 d = along[i];
  vec3 up = normalize(vec3(0.0, 1.0, 0.0) - d * d.y);
  spot = turn * (p + up * tall * at.y);
  facing = turn * cross(d, up);
  float w = (${FAR}.0 - spot.z) / ${FAR}.0;
  vec2 px = eye.xy * w + vec2(spot.x, -spot.y) * eye.z;
  gl_Position = vec4(px.x / size.x * 2.0 - w, w - px.y / size.y * 2.0, 0.0, w);
  on = at;
}`;
const FRAGMENT = `
precision highp float;
uniform sampler2D sites;
uniform vec2 cell;      // the site's corner in the picture
uniform vec2 size;
uniform float scale;
uniform float there;    // 0 to 1 while it comes in
uniform vec3 lamp;      // the middle of the title, and half its height
uniform float wide;     // half the title's width
uniform float reach;    // how far over and under it the quiet goes
varying vec2 on;
varying vec3 spot;
varying vec3 facing;
void main() {
  // Rounded corners, on a site 1.6 wide for 1 tall.
  vec2 q = abs(on) * vec2(1.6, 1.0) - vec2(1.6, 1.0) + 0.13;
  float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.13;
  float px = max(fwidth(edge), 0.0005);
  float shape = 1.0 - smoothstep(-px, px * 0.4, edge);
  if (shape < 0.004) discard;

  vec3 eye = normalize(vec3(0.0, 0.0, ${FAR}.0) - spot);
  vec3 n = normalize(facing);
  float front = dot(n, eye);
  // The same site on both sides, the right way round from either.
  vec2 uv = vec2(front < 0.0 ? -on.x : on.x, -on.y) * 0.5 + 0.5;
  n *= sign(front);
  front = abs(front);
  float deep = clamp((spot.z + 2.6) / 5.2, 0.0, 1.0); // 0 at the back
  vec3 site = texture2D(sites, cell + (uv * 0.985 + 0.0075) * vec2(0.25, 0.15625), (1.0 - deep) * 1.6 - 0.5).rgb;
  site *= site * 0.35 + 0.65;

  // Two long lamps over the scene, seen in the glass.
  vec3 r = reflect(-eye, n);
  float a = r.x * 0.86 + r.y * 0.5;
  float gloss = exp(-pow((a - 0.46) / 0.07, 2.0)) * 0.55 + exp(-pow((a + 0.52) / 0.16, 2.0)) * 0.22;
  float rim = pow(1.0 - front, 3.0);
  float light = mix(0.40, 1.12, deep * deep) * (0.55 + 0.55 * front);
  vec3 color = site * light + vec3(0.92, 0.95, 1.0) * (gloss * (0.25 + 0.75 * deep) * (0.25 + 0.75 * rim + 0.2) + rim * 0.10 * deep);
  // The edge of the glass.
  color += vec3(0.85, 0.9, 1.0) * smoothstep(-0.045, -0.004, edge) * (0.10 + 0.55 * rim + gloss * 0.8) * (0.2 + 0.8 * deep);

  // Quiet behind the words, and gone before the cards.
  vec2 p = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  vec2 e = (p - lamp.xy - vec2(0.0, lamp.z * 0.45)) / vec2(wide * 1.12, lamp.z * reach);
  color *= mix(0.13, 1.0, smoothstep(0.4, 1.2, length(e)));
  color *= 1.0 - smoothstep(size.y * 0.66, size.y * 0.98, p.y);
  float alpha = shape * there;
  gl_FragColor = vec4(color * alpha, alpha);
}`;

// An infinity sign lying down, one strand passing over the other, measured so
// that every site gets the same length of it.
function band(A, B, C) {
  const at = (k) => { const a = (k / STEPS) * Math.PI * 2; return [A * Math.cos(a), C * Math.sin(a), B * Math.sin(2 * a)]; };
  const points = [], far = [0];
  for (let k = 0; k <= STEPS; k++) {
    points.push(at(k));
    if (k) far.push(far[k - 1] + Math.hypot(...points[k].map((v, i) => v - points[k - 1][i])));
  }
  const length = far[STEPS];
  let hint = 0;
  const place = (s) => {
    s = ((s % length) + length) % length;
    if (far[hint] > s) hint = 0;
    while (far[hint + 1] < s) hint++;
    const f = (s - far[hint]) / (far[hint + 1] - far[hint]);
    return points[hint].map((v, i) => v + (points[hint + 1][i] - v) * f);
  };
  return { length, place };
}

function scene(canvas, picture) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, depth: false, stencil: false, failIfMajorPerformanceCaveat: true, powerPreference: "low-power" });
  if (!gl || !gl.getExtension("OES_standard_derivatives")) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, `#extension GL_OES_standard_derivatives : enable\n${FRAGMENT}`]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); return null; }
  gl.useProgram(program);
  const strip = [];
  for (let i = 0; i <= CUTS; i++) strip.push(i / CUTS * 2 - 1, -1, i / CUTS * 2 - 1, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  const set = Object.fromEntries(["path", "along", "tall", "turn", "size", "scale", "eye", "cell", "there", "lamp", "wide", "reach"].map((name) => [name, gl.getUniformLocation(program, name)]));
  return { gl, set };
}

export default function SiteLoop() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const title = canvas.closest("h1, h2");
    // The words themselves, where the title holds the room for the band as well.
    const words = title.querySelector("[data-lamp]") || title;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const picture = new Image();
    let stage = null, loop = null, gone = false;
    let w = 0, h = 0, time = 0, last = 0, frame = 0, visible = true, phone = false;
    const lean = { x: 0, y: 0 }, goal = { x: 0, y: 0 };
    const path = new Float32Array((CUTS + 1) * 3), along = new Float32Array((CUTS + 1) * 3);

    const paint = () => {
      const { gl, set } = stage;
      // It arrives fast and settles into its pace.
      const shown = calm.matches ? 9 : time;
      const moved = loop.length * 0.32 * (1 - Math.exp(-shown * 1.5)) + shown * 0.16;
      const pitch = (phone ? 0.42 : 0.36) + lean.y * 0.10, roll = -0.13, yaw = lean.x * 0.16 + Math.sin(time * 0.17) * 0.05;
      const [cx, sx, cz, sz, cy, sy] = [Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll), Math.cos(yaw), Math.sin(yaw)];
      // roll · pitch · yaw, column by column
      const m = [cz * cy - sz * sx * sy, sz * cy + cz * sx * sy, -cx * sy, -sz * cx, cz * cx, sx, cz * sy + sz * sx * cy, sz * sy - cz * sx * cy, cx * cy];
      gl.uniformMatrix3fv(set.turn, false, m);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const sites = phone ? 16 : SITES, each = loop.length / sites, half = each * 0.47;
      gl.uniform1f(set.tall, half / 1.6);
      const order = [];
      for (let i = 0; i < sites; i++) {
        const s = i * each + moved, p = loop.place(s);
        order.push([m[2] * p[0] + m[5] * p[1] + m[8] * p[2], i, s]);
      }
      order.sort((a, b) => a[0] - b[0]);
      for (const [, i, s] of order) {
        const there = Math.min(1, Math.max(0, shown * 1.6 - (i * 7 % sites) / sites * 1.3));
        if (!there) continue;
        for (let k = 0; k <= CUTS; k++) {
          const at = s + (k / CUTS * 2 - 1) * half, p = loop.place(at), a = loop.place(at - 0.02), b = loop.place(at + 0.02);
          const d = b.map((v, j) => v - a[j]), l = Math.hypot(...d);
          const rise = (1 - there) * (1 - there) * 0.7;
          path.set([p[0], p[1] - rise, p[2]], k * 3);
          along.set(d.map((v) => v / l), k * 3);
        }
        gl.uniform3fv(set.path, path);
        gl.uniform3fv(set.along, along);
        gl.uniform2f(set.cell, i % 4 / 4, Math.floor(i / 4) * 0.15625);
        gl.uniform1f(set.there, there);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (CUTS + 1) * 2);
      }
      if (canvas.dataset.on === undefined) canvas.dataset.on = "";
    };
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      const elapsed = Math.min(64, now - last);
      if (elapsed < 12) return;
      last = now;
      time += elapsed / 1000;
      const ease = 1 - Math.exp(-elapsed / 420);
      lean.x += (goal.x - lean.x) * ease;
      lean.y += (goal.y - lean.y) * ease;
      paint();
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!stage || !visible || document.hidden || !w || !h) return;
      if (calm.matches) paint();
      else { last = performance.now(); frame = requestAnimationFrame(draw); }
    };
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!stage || !w || !h) return;
      const { gl, set } = stage;
      phone = w < 700;
      loop = band(...(phone ? [3.7, 1.75, 0.42] : [4.6, 2.1, 0.5]));
      const box = words.getBoundingClientRect();
      const lamp = box.top + box.height / 2 - canvas.getBoundingClientRect().top;
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3000000 / (w * h)));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(set.size, w, h);
      gl.uniform1f(set.scale, scale);
      gl.uniform3f(set.eye, w / 2, phone ? lamp - box.height / 2 - 84 : lamp, phone ? w / 7.6 : Math.min(w, 1700) / 10.4);
      gl.uniform3f(set.lamp, w / 2, lamp, box.height / 2);
      gl.uniform1f(set.wide, phone ? w * 0.8 : box.height * 2);
      gl.uniform1f(set.reach, phone ? 1.7 : 3.1);
      update();
    };
    const move = (event) => {
      if (event.pointerType !== "mouse") return;
      goal.x = event.clientX / window.innerWidth * 2 - 1;
      goal.y = event.clientY / window.innerHeight * 2 - 1;
    };
    const start = () => { if (!gone) { stage = scene(canvas, picture); resize(); } };
    const lost = (event) => { event.preventDefault(); cancelAnimationFrame(frame); stage = null; delete canvas.dataset.on; };

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    const ro = new ResizeObserver(resize);
    const controller = new AbortController();
    const options = { signal: controller.signal, passive: true };
    picture.onload = () => { start(); io.observe(canvas); ro.observe(canvas); ro.observe(words); };
    picture.src = "/pricing-loop.webp";
    window.addEventListener("pointermove", move, options);
    document.addEventListener("visibilitychange", update, options);
    calm.addEventListener("change", update, options);
    canvas.addEventListener("webglcontextlost", lost, { signal: controller.signal });
    canvas.addEventListener("webglcontextrestored", start, { signal: controller.signal });
    return () => {
      gone = true;
      controller.abort();
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  return <span aria-hidden="true" className="site-loop"><canvas ref={ref} /></span>;
}
