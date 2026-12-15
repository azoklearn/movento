import { useEffect, useRef } from "react";

// The landing hero's backdrop: ribbons of iridescent glass drifting on black,
// drawn live by one WebGL shader (no image, no video). Each "sheet" is a set
// of warped diagonal lanes; a lane is a glass ribbon lit at its edges, with a
// glossy streak inside and the colour split slightly at the rims (dispersion).
// Rendered under the CSS size and scaled up, paused when off screen or in a
// hidden tab, and a single still frame under reduced motion. Without WebGL the
// panel keeps its plain CSS background.
const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uT;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.03+17.1; a*=.5; } return s; }
// light across a glass ribbon at cross-section d (-1..1)
float prof(float d, float f){
  float ad=abs(d);
  return exp(-pow((1.-ad)*26.,2.))*1.6            // hard edge
       + exp(-pow((.86-ad)*30.,2.))*.55           // second, inner edge line
       + exp(-pow((1.-ad)*5.,2.))*.22             // soft halo
       + exp(-pow((d+f)*9.,2.))*.75               // glossy streak
       + exp(-pow((d+f)*2.6,2.))*.12;             // broad sheen
}
vec3 sheet(vec2 p, float ang, float freq, float seed, float t){
  float c=cos(ang), s=sin(ang); p=mat2(c,-s,s,c)*p;
  vec2 q=p+.5*vec2(fbm(p*.5+seed+t*.04), fbm(p*.5+seed*1.7-t*.035))-.25;
  float bend=.6*sin(q.x*.8+seed+t*.07)+.22*sin(q.x*1.9-seed);
  float u=(q.y+bend)*freq;
  float id=floor(u), x=fract(u);
  float r=h(vec2(id,seed));
  float w=.32+.32*h(vec2(id,seed+3.));
  if(r<.48) return vec3(0);
  float d=(x-.5)/w*2.;
  if(abs(d)>1.06) return vec3(0);
  float along=smoothstep(.2,.68,fbm(vec2(q.x*.4+r*9.,id*.7+seed)+t*.03));
  float f=.45-.3*sin(q.x*1.4+r*6.+t*.05);
  float sp=.013*sign(d);                                   // dispersion: channels split at the edges
  vec3 col=vec3(prof(d-sp,f), prof(d,f), prof(d+sp*1.6,f));
  col*=vec3(.92,.95,1.08);
  // a whisper of thin-film tint that drifts along the ribbon
  vec3 film=.5+.5*cos(6.2832*(.12*q.x+r+d*.25+vec3(0.,.33,.67)));
  col=mix(col, col*film*1.7, .22); float lum=dot(col,vec3(.3,.5,.2)); col=mix(vec3(lum)*vec3(.9,.93,1.06), col, .62);
  return along*col;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y*.72;
  float t=uT; vec3 c=vec3(0);
  c+=sheet(p+vec2(.3,0.), .62, 1.25, 1.3, t);
  c+=.8*sheet(p*1.2-vec2(.2,.1), .75, 1.6, 7.9, t);
  c+=.4*sheet(p*.85, .52, 1.05, 13.4, t);
  // calmer behind the copy, in the middle of the panel
  c*=mix(.38,1.,smoothstep(.12,.62,length((uv-vec2(.5,.47))*vec2(1.25,1.6))));
  c=1.-exp(-c*1.05);
  c*=smoothstep(1.3,.25,length((uv-.5)*vec2(1.,1.25)));
  gl_FragColor=vec4(c,1.);
}`;
const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

export default function ChromeRibbons({ className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) return undefined;
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return undefined;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uT = gl.getUniformLocation(prog, "uT");

    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // Under the CSS size: the ribbons are soft, and the shader runs per pixel.
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.85;
    const t0 = performance.now() - 9000; // start a little into the drift
    let raf = 0;
    let visible = true;
    let w = 0;
    let h = 0;
    const draw = (now) => {
      // At most about 1.1 million pixels, whatever the screen.
      const k = Math.min(scale, Math.sqrt(1.1e6 / Math.max(1, canvas.clientWidth * canvas.clientHeight)));
      const cw = Math.max(1, Math.round(canvas.clientWidth * k));
      const ch = Math.max(1, Math.round(canvas.clientHeight * k));
      if (cw !== w || ch !== h) {
        w = cw;
        h = ch;
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(uRes, w, h);
      }
      gl.uniform1f(uT, ((still ? t0 + 9000 : now) - t0) / 1000 * 0.45);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.dataset.ready = "1";
    };
    const loop = (now) => {
      draw(now);
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!raf && !still && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    draw(performance.now());
    start();
    const io = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); })
      : null;
    io?.observe(canvas);
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    const ro = still && typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => draw(performance.now())) : null;
    ro?.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className={`mv-ribbons ${className}`} />;
}
