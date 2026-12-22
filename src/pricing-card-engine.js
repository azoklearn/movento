// The table of the pricing card (src/PricingCard.jsx): an engraved metal card
// drawn in WebGL, and the prints it deals out. It plays once when an offer is
// picked, then stops drawing altogether until it is touched again.
//
// mountCard(options) returns { go(offer, direction), destroy() }.
//   stage     the element to fill; `logo` the SVG path engraved on the card
//   deck      [{ name, text, src }], the prints; `front` one of them, always on top
//   offers    { id: { label, metal, prints, from } }: metal 0 black, 1 steel,
//             2 orange; prints: how many are dealt, 0 for a heap; from: where the
//             engraved names start
//   names     the names engraved on the card
//   onSwipe   called with 1 or -1 when the card is swiped
const PI = Math.PI;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const jitter = (n) => (Math.random() - 0.5) * n;
const HEAP = 13;
const REST = 2600;

// x, y, width, angle of each print around the card, in a 390 x 362 frame. The
// last one is on top.
const LAYOUTS = {
  2: [[-46, -110, 238, -4], [50, 112, 238, 3]],
  3: [[-84, -116, 198, -6], [86, -108, 198, 4.5], [-4, 120, 226, -2]],
  5: [[-116, -104, 164, -7], [116, -106, 164, 6], [2, -126, 170, -1], [-84, 116, 184, 3.5], [88, 120, 184, -4]],
  10: [[-130, -132, 128, -5], [0, -142, 128, 2], [131, -130, 128, 5], [-74, -86, 128, 3], [76, -88, 128, -3.5], [-130, 130, 128, 4.5], [2, 140, 128, -2], [132, 134, 128, -5], [-72, 90, 128, -3.5], [74, 88, 128, 3]],
};

// The card is a flat quad put in perspective by the vertex shader, lit by three
// soft lamps. In the texture: red the relief, green the logo and the offer,
// blue the engraved names.
const VERTEX = `#version 300 es
in vec2 p;out vec2 v;uniform vec2 T;uniform vec2 M;
void main(){v=p;vec3 q=vec3((p-.5)*vec2(236.,148.6),0.);
float cy=cos(T.y),sy=sin(T.y),cx=cos(T.x),sx=sin(T.x);
q=vec3(q.x*cy,q.y,-q.x*sy);q=vec3(q.x,q.y*cx-q.z*sx,q.y*sx+q.z*cx);q*=M.x;
float w=(900.-q.z)/900.;gl_Position=vec4(q.x/200.,-(q.y+M.y*w)/165.,0.,w);}`;
const FRAGMENT = `#version 300 es
precision highp float;in vec2 v;uniform sampler2D h;uniform vec2 T,Z;uniform float m;out vec4 o;
float R(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float N1(float y){float i=floor(y),f=fract(y);return mix(R(vec2(i,3.1)),R(vec2(i+1.,3.1)),f*f*(3.-2.*f));}
float bd(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
float sd(vec2 q){q=abs(q)-vec2(118.,74.3)+10.5;return length(max(q,0.))+min(max(q.x,q.y),0.)-10.5;}
vec3 env(vec3 r,float s){float a=bd(r.x*.82+r.y*.5,.16,.17+s)+.55*bd(r.x*.9+r.y*.42,-.62,.11+s)+.3*bd(r.y-r.x*.15,.72,.2+s);return vec3(a)*vec3(1.,.985,.96)+.055+.09*smoothstep(-.6,.9,r.y);}
void main(){vec2 cq=(v-.5)*vec2(236.,148.6);float D=sd(cq),al=clamp(.5-D/max(fwidth(D),1e-4),0.,1.);if(al<=0.)discard;
vec2 px=1.4/vec2(972.,612.);vec4 t=texture(h,v);
float hx=texture(h,v+vec2(px.x,0.)).r-texture(h,v-vec2(px.x,0.)).r,hy=texture(h,v+vec2(0.,px.y)).r-texture(h,v-vec2(0.,px.y)).r;
vec2 P=(v-.5)*vec2(1.59,1.);vec3 n=normalize(vec3(hx*.4,-hy*.4,1.));
vec2 gz=floor(v*Z*.6);float g=R(gz);float Y=v.y*612.;float ln=N1(Y*.3)*.55+N1(Y*.11+v.x*2.)*.45;
if(m<.5)n.xy+=(vec2(g,R(gz+7.))-.5)*.034;else if(m<1.5)n.xy+=vec2((ln-.5)*.5,(g-.5)*.04);
float b=1.-smoothstep(0.,1.3,-D);
vec2 gd=vec2(sd(cq+vec2(.5,0.))-sd(cq-vec2(.5,0.)),sd(cq+vec2(0.,.5))-sd(cq-vec2(0.,.5)));
n.xy+=b*gd*vec2(.8,-.9);n=normalize(n);
float cx=cos(T.x),sx=sin(T.x),cy=cos(T.y),sy=sin(T.y);
n=vec3(n.x*cy+n.z*sy,n.y,-n.x*sy+n.z*cy);n=vec3(n.x,n.y*cx-n.z*sx,n.y*sx+n.z*cx);
vec3 V=normalize(vec3(-P*.62*vec2(1.,-1.),2.2));vec3 r=reflect(-V,n);vec3 c;float en=t.g,tx=t.b;
if(m<.5){vec3 l=env(r,.05);c=vec3(.03,.031,.035)+l*.27;c=mix(c,vec3(.6,.59,.57)+l*.5,en);c=mix(c,vec3(.36,.355,.345)+l*.85,tx*.92);}
else if(m<1.5){vec3 l=env(r,.2);c=vec3(.5,.505,.515)*(.66+.05*ln)+l*.42;c=mix(c,c*.2,en);c=mix(c,c*.42,tx);}
else{vec3 l=env(r,-.03);c=vec3(.98,.235,.06)*(.86+.18*smoothstep(-.7,.8,r.y));c+=l*.17+pow(l,vec3(3.))*.12;c=mix(c,vec3(1.,.965,.93)*(.93+l*.1),en);c=mix(c,vec3(1.,.86,.78)*(.86+l*.2),tx*.9);}
c+=(g-.5)*.012;o=vec4(pow(clamp(c,0.,1.),vec3(.93))*al,al);}`;
const FLAT = ["#18181a", "#b9babd", "#f2441b"];
const FONT = '"Geist Variable", system-ui, sans-serif';
const TW = 972;
const TH = 612;

export function mountCard({ stage, logo, deck, front, offers, names, onSwipe }) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const root = document.createElement("div");
  root.className = "pcard-o";
  root.innerHTML = '<div class="pcard-pv"><div class="pcard-sh pcard-s2"></div><div class="pcard-sh pcard-s1"></div><canvas></canvas></div>';
  stage.append(root);
  const pv = root.firstChild;
  const [s2, s1, canvas] = pv.children;
  let U = 1; // the frame's scale on this screen
  let dead = false;
  let started = false;

  /* ---- the clock: runs while something moves, then stops ---- */
  let now = performance.now();
  let last = 0;
  let raf = 0;
  let queue = [];
  const loop = (time) => {
    draw(time);
    if (time - last > REST && !queue.length && !card.drag) { raf = 0; return; }
    raf = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (dead) return;
    if (!raf) { now = performance.now(); raf = requestAnimationFrame(loop); }
    last = now;
  };
  const at = (delay, run, offer = false) => { wake(); queue.push({ t: now + delay, run, offer }); };

  /* ---- the prints ---- */
  let prints = [];
  let top = 1;
  let next = 0;
  let open = null;
  let turn = 0;
  const tf = (x, y, r, s) => `translate3d(${x}px,${y}px,0) rotate(${r}deg) scale(${s})`;
  const pose = (p) => tf(p.x * U, p.y * U, p.r, (p.w * U) / 340);
  const deal = (site, x, y, w, r, delay = 0) => {
    const el = document.createElement("div");
    el.className = "pcard-pr";
    el.style.zIndex = top++;
    const inner = document.createElement("div");
    inner.className = "pcard-in";
    const img = new Image();
    img.alt = "";
    img.src = site.src;
    inner.append(img);
    el.append(inner);
    const p = { el, inner, site, x, y, w, r };
    el.style.transform = pose(p);
    root.insertBefore(el, pv);
    prints.push(p);
    if (!still) {
      const side = x > 0 ? 1 : -1;
      const s = (w * U) / 340;
      el.animate([
        { transform: tf(x * 0.12 * U, y * 0.1 * U, r + side * (16 + Math.random() * 14), s * 0.52) },
        { transform: tf(x * 1.035 * U, y * 1.035 * U, r - side * 1.6, s * 1.012), offset: 0.62, easing: "cubic-bezier(.4,0,.3,1)" },
        { transform: pose(p) },
      ], { duration: 880, delay, easing: "cubic-bezier(.13,.86,.25,1)", fill: "backwards" });
    }
    grab(p);
  };
  const site = () => deck[next++ % deck.length];
  const spread = (id) => {
    const n = offers[id].prints;
    if (!prints.length) top = 1;
    if (n) {
      LAYOUTS[n].forEach((g, j) => deal(front && j === n - 1 ? front : site(), g[0] + jitter(5), g[1] + jitter(5), g[2], g[3] + jitter(1.6), j * (n > 5 ? 34 : 64)));
      return;
    }
    for (let j = 0; j < HEAP; j += 1) {
      if (front && j === HEAP - 1) { deal(front, -58, 104, 196, -4, j * 42); break; }
      turn += 2.39996;
      const m = 0.8 + Math.random() * 0.28;
      deal(site(), Math.cos(turn) * 128 * m + jitter(20), Math.sin(turn) * 112 * m, 166 + jitter(18), Math.cos(turn) * Math.sin(turn) * 16 + jitter(20), j * 42);
    }
  };
  const gather = () => {
    shut();
    const gone = prints;
    prints = [];
    gone.sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y)).forEach((p, j) => {
      if (still) { p.el.remove(); return; }
      const a = p.el.animate([
        { transform: p.el.style.transform },
        { transform: tf(p.x * 0.05 * U, p.y * 0.05 * U, p.r * 0.3 + jitter(16), ((p.w * U) / 340) * 0.5) },
      ], { duration: 300, delay: j * 7, easing: "cubic-bezier(.55,0,.8,.35)", fill: "forwards" });
      a.onfinish = () => p.el.remove();
    });
  };
  // Moved with a finger; tapped, it comes forward and turns over.
  const grab = (p) => {
    const { el } = p;
    let g = null;
    el.onpointerdown = (e) => {
      if (open === p) { shut(); return; }
      g = { id: e.pointerId, x: e.clientX, y: e.clientY, px: p.x, py: p.y, lx: e.clientX, ly: e.clientY, vx: 0, vy: 0, moved: false };
    };
    el.onpointermove = (e) => {
      if (!g) return;
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (!g.moved) {
        if (Math.hypot(dx, dy) < 6) return;
        g.moved = true;
        try { el.setPointerCapture(g.id); } catch { /* already released */ }
        el.style.zIndex = top++;
        el.style.transition = "none";
      }
      g.vx = g.vx * 0.5 + (e.clientX - g.lx) * 0.5;
      g.vy = g.vy * 0.5 + (e.clientY - g.ly) * 0.5;
      g.lx = e.clientX;
      g.ly = e.clientY;
      p.x = g.px + dx / U;
      p.y = g.py + dy / U;
      el.style.transform = tf(p.x * U, p.y * U, p.r + clamp(g.vx * 0.5, -12, 12), ((p.w * U) / 340) * 1.06);
    };
    el.onpointerup = () => {
      if (!g) return;
      const q = g;
      g = null;
      if (!q.moved) { show(p); return; }
      p.x += (q.vx * 7) / U;
      p.y += (q.vy * 7) / U;
      p.r += clamp(q.vx * 0.3, -14, 14);
      el.style.transition = "transform .7s cubic-bezier(.16,1,.3,1)";
      el.style.transform = pose(p);
    };
    // The page took the gesture to scroll: back where it was.
    el.onpointercancel = () => {
      if (!g) return;
      p.x = g.px;
      p.y = g.py;
      g = null;
      el.style.transition = "transform .5s cubic-bezier(.16,1,.3,1)";
      el.style.transform = pose(p);
    };
  };
  const shut = () => {
    if (!open) return;
    const p = open;
    const { el, inner } = p;
    open = null;
    el.style.transition = "transform .6s cubic-bezier(.3,.9,.3,1)";
    el.style.transform = pose(p);
    inner.style.transition = "transform .55s cubic-bezier(.3,.9,.3,1)";
    inner.style.transform = "perspective(1100px) rotateY(0deg)";
    at(280, () => { el.style.zIndex = top++; });
    at(640, () => {
      if (open === p) return;
      el.classList.remove("op");
      el.querySelector(".pcard-bk")?.remove();
      inner.style.transform = "";
      inner.style.transition = "";
    });
  };
  const show = (p) => {
    if (open) { shut(); return; }
    open = p;
    const { el, inner } = p;
    el.classList.add("op");
    if (!el.querySelector(".pcard-bk")) {
      const back = document.createElement("div");
      back.className = "pcard-bk";
      const b = document.createElement("b");
      const text = document.createElement("p");
      b.textContent = p.site.name;
      text.textContent = p.site.text;
      back.append(b, text);
      inner.append(back);
    }
    el.style.zIndex = 100000;
    inner.style.transform = "perspective(1100px) rotateY(0deg)";
    el.getBoundingClientRect();
    el.style.transition = "transform .7s cubic-bezier(.2,.9,.25,1)";
    el.style.transform = tf(0, 0, 0, Math.min(1.2, (stage.clientWidth - 32) / 340));
    inner.style.transition = "transform .75s cubic-bezier(.35,.1,.2,1) .06s";
    inner.style.transform = "perspective(1100px) rotateY(-180deg)";
  };

  /* ---- the card ---- */
  let gl = null;
  let uniforms = {};
  let plates = {};
  let metal = 0;
  let shown = null;
  const layer = () => { const c = document.createElement("canvas"); c.width = TW; c.height = TH; return c.getContext("2d", { willReadFrequently: true }); };
  const engraving = (id) => {
    const o = offers[id];
    const y = layer();
    y.fillStyle = "#fff";
    y.save();
    y.translate(66, 64);
    y.scale(0.21, 0.21);
    y.translate(-57, -190);
    y.fill(new Path2D(logo), "evenodd");
    y.restore();
    y.font = `480 108px ${FONT}`;
    y.letterSpacing = "-5px";
    y.fillText(o.label, 60, 546);
    const q = layer();
    q.fillStyle = "#fff";
    q.font = `500 30px ${FONT}`;
    q.letterSpacing = "-.2px";
    let line = "";
    let row = 0;
    for (let i = 0; i < names.length && row < 5; i += 1) {
      const name = `${names[(o.from + i) % names.length]},  `;
      if (q.measureText(line + name).width > 850) { q.fillText(line.trim(), 66, 204 + row * 42); line = ""; row += 1; }
      line += name;
    }
    return [y, q];
  };
  const plate = (id) => {
    if (plates[id]) return;
    const [y, q] = engraving(id);
    const a = y.getImageData(0, 0, TW, TH).data;
    const b = q.getImageData(0, 0, TW, TH).data;
    const out = y.createImageData(TW, TH);
    for (let i = 0; i < a.length; i += 4) {
      const fade = clamp(((i >> 2) / TW - 190) / 230);
      out.data[i] = 255 - Math.max(a[i + 3], b[i + 3] * 0.5);
      out.data[i + 1] = a[i + 3];
      out.data[i + 2] = b[i + 3] * (1 - fade * 0.72);
      out.data[i + 3] = 255;
    }
    const tex = gl.createTexture();
    plates[id] = tex;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.generateMipmap(gl.TEXTURE_2D);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (shown) gl.bindTexture(gl.TEXTURE_2D, plates[shown]);
  };
  const face = (id) => {
    metal = offers[id].metal;
    shown = id;
    if (!gl) { flat(); return; }
    plate(id);
    gl.bindTexture(gl.TEXTURE_2D, plates[id]);
  };
  const fit = () => {
    const w = Math.round(400 * U * 1.13 * dpr);
    if (canvas.width === w) return;
    canvas.width = w;
    canvas.height = Math.round(330 * U * 1.13 * dpr);
  };
  // No WebGL 2 on this phone: the same card, flat.
  const flat = () => {
    const c = canvas.getContext("2d");
    if (!c || !shown) return;
    const k = canvas.width / 400;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, 400, 330);
    c.fillStyle = FLAT[metal];
    c.beginPath();
    if (c.roundRect) c.roundRect(82, 90.7, 236, 148.6, 10.5); else c.rect(82, 90.7, 236, 148.6);
    c.fill();
    const [y, q] = engraving(shown);
    [[y, 1], [q, 0.45]].forEach(([l, alpha]) => {
      if (metal === 1) { l.globalCompositeOperation = "source-in"; l.fillStyle = "#1c1c1e"; l.fillRect(0, 0, TW, TH); }
      c.globalAlpha = alpha;
      c.drawImage(l.canvas, 82, 90.7, 236, 148.6);
    });
    c.globalAlpha = 1;
  };
  const initGL = () => {
    plates = {};
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(program, s);
    });
    gl.linkProgram(program);
    gl.useProgram(program);
    uniforms = Object.fromEntries(["T", "Z", "m", "M"].map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  };
  // flip: the angle, from -> to; `up`: its height over the table.
  const card = { flip: 0, from: 0, to: 0, swapped: true, up: still ? 0 : 3.4, upTo: 0, upV: 0, rx: -0.5, ry: 0.7, drag: null };
  const draw = (time) => {
    const dt = clamp(time - now, 1, 50);
    now = time;
    const ease = (l) => 1 - Math.exp(-dt * l);
    const due = queue.filter((q) => q.t <= time);
    queue = queue.filter((q) => q.t > time);
    due.forEach((q) => q.run());
    const d = card.drag;
    let gx = still ? 0.12 : -0.13;
    let gy = still ? 0.05 : 0.045;
    if (d?.moved) { gx = clamp(d.dx * 0.0085, -1.25, 1.25); gy = clamp(-d.dy * 0.004, -0.3, 0.3); }
    card.ry += (gx - card.ry) * ease(d?.moved ? 0.02 : 0.0042);
    card.rx += (gy - card.rx) * ease(0.0045);
    card.flip += (card.to - card.flip) * (still ? 1 : ease(0.0062));
    // Past the edge, the other face: the metal of the offer just picked.
    if (!card.swapped && Math.abs(card.flip - card.from) >= PI / 2) { card.swapped = true; face(current); }
    const ry = card.ry + card.flip - (card.swapped ? card.to : card.from);
    card.upV += ((card.upTo - card.up) * 0.00021 - card.upV * 0.0225) * dt;
    card.up += card.upV * dt;
    if (still) card.up = 0;
    const up = Math.max(-0.06, card.up);
    const c = Math.max(0.06, Math.abs(Math.cos(ry)));
    s1.style.transform = `translateY(${up * 18}px) scale(${c},1)`;
    s1.style.opacity = clamp(1 - up * 0.75);
    s2.style.transform = `translate(${-ry * 6}px,${up * 20}px) scale(${c * 0.95},1)`;
    s2.style.opacity = clamp(0.35 + up * 0.7);
    if (!gl || gl.isContextLost()) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.T, -card.rx, ry);
    gl.uniform2f(uniforms.Z, 236 * U * dpr, 148.6 * U * dpr);
    gl.uniform2f(uniforms.M, 1 + up * 0.13, -up * 16);
    gl.uniform1f(uniforms.m, metal);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  /* ---- an offer picked ---- */
  let current = null;
  let wanted = null;
  const go = (id, dir = 1) => {
    if (!started) { wanted = id; return; }
    const first = current === null;
    if (id === current && !first && dir !== 0) return;
    current = id;
    queue = queue.filter((q) => !q.offer);
    // The card is there at once; its prints follow as soon as they are loaded.
    if (first) { face(id); photos.then(() => { if (!dead && current === id && !prints.length) at(330, () => spread(id), true); }); return; }
    gather();
    if (still) { face(id); spread(id); wake(); return; }
    if (card.swapped) { card.from = card.to; card.to += (dir || 1) * PI; card.swapped = false; }
    card.upTo = 1;
    at(430, () => { card.upTo = 0; }, true);
    at(520, () => spread(id), true);
  };
  pv.onpointerdown = (e) => {
    if (open) { shut(); return; }
    try { pv.setPointerCapture(e.pointerId); } catch { /* already released */ }
    card.drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, moved: false };
    wake();
  };
  pv.onpointermove = (e) => {
    const d = card.drag;
    if (!d) return;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    if (Math.hypot(d.dx, d.dy) > 6) d.moved = true;
  };
  pv.onpointerup = () => {
    const d = card.drag;
    card.drag = null;
    wake();
    if (!d || !started) return;
    if (!d.moved) { go(current, 0); return; } // tapped: a new hand of the same offer
    if (Math.abs(d.dx) <= 46) return;
    const s = Math.sign(d.dx);
    const angle = clamp(d.dx * 0.0085, -1.25, 1.25);
    card.flip += angle;
    card.ry -= angle;
    onSwipe?.(s);
  };
  pv.onpointercancel = () => { card.drag = null; wake(); };
  const outside = (e) => { if (open && !open.el.contains(e.target) && !pv.contains(e.target)) shut(); };
  stage.addEventListener("pointerdown", outside);

  const size = () => {
    const h = stage.clientHeight;
    const w = stage.clientWidth;
    if (!h || !w) return;
    U = clamp(Math.min(h / 390, w / 372), 0.5, 1.22);
    pv.style.transform = `scale(${U * 1.13})`;
    prints.forEach((p) => { if (p !== open) p.el.style.transform = pose(p); });
    fit();
    if (!gl && started) flat();
    if (started) wake();
  };
  const watch = new ResizeObserver(size);
  watch.observe(stage);
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => { initGL(); if (shown) face(shown); wake(); });
  // A tab brought back: the browser may have dropped the last picture.
  const back = () => { if (!document.hidden && started) wake(); };
  document.addEventListener("visibilitychange", back);

  const load = (s) => { const i = new Image(); i.src = s.src; return i.decode().catch(() => {}); };
  const within = (ms, work) => Promise.race([work, new Promise((ok) => setTimeout(ok, ms))]);
  const photos = within(4000, Promise.all((front ? [front] : []).concat(deck.slice(0, HEAP)).map(load)));
  within(1200, document.fonts.load(`500 20px ${FONT}`).catch(() => {})).then(() => {
    if (dead) return;
    size();
    initGL();
    started = true;
    go(wanted, 1);
    // The other plates, and the other prints, ready before they are asked for.
    Object.keys(offers).forEach((id, i) => at(1300 + i * 220, () => gl && plate(id)));
    at(1200, () => deck.slice(HEAP).forEach(load));
  });

  return {
    go,
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      watch.disconnect();
      stage.removeEventListener("pointerdown", outside);
      document.removeEventListener("visibilitychange", back);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      root.remove();
    },
  };
}
