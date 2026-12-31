# Isolvie: Iris eau de parfum, a ray-traced glass bottle that turns between four scenes

Build **Isolvie**, a one-screen launch page for a fictional perfume, *Iris eau de parfum*. A square bottle of thick clear glass, filled with deep red liquid under a lacquered cap, stays on screen the whole time. The bottle is not a photo or a 3D file: it is ray-traced live in a WebGL2 shader. Each scroll gesture moves one scene, and the bottle makes one full turn on the way.

1. **Bottle.** The word "Iris" in huge Bodoni letters behind the tilted bottle, iris flowers entering from both sides, and an "Add bottle, $96" button that fills the cart count.
2. **Notes.** "Behind the bloom": the bottle stands straight on the right, next to a list of four notes that open one at a time.
3. **Wearing.** "The veil": the bottle comes closer, its cap lifts off and tips back, and the gold pump shows.
4. **Dawn & dark.** The bottle leans in front of a sun disc. The Daytime / Tonight switch takes the whole page from cream and pink to deep plum; it switches to Tonight by itself after a moment.

The visitor can turn the bottle by hand at any time (drag, left and right arrow keys, or "Turn it yourself"). Wheel, swipe, arrow keys and the menu change scene. Upright phones have their own layout, and reduced motion is respected.

Everything is in one file, `index.html`: plain HTML, CSS and JavaScript, no library and no build step. The only outside files are one flower image and two Google Fonts, Bodoni Moda and DM Sans.

**The complete code is below. Use it exactly as it is**: do not rewrite the shader, the timings, the sizes or the copy. In a framework project, put this file in the public folder and serve it as the page.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Isolvie · Iris eau de parfum</title>
<meta name="description" content="Iris eau de parfum by Isolvie: iris root, pink pepper, violet leaf and soft musk.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect x=%2711%27 y=%272%27 width=%2710%27 height=%277%27 rx=%271.500%27 fill=%27%235e0b26%27/%3E%3Crect x=%275%27 y=%2711%27 width=%2722%27 height=%2719%27 rx=%274%27 fill=%27%23b00a2e%27/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400..600&family=DM+Sans:opsz,wght@9..40,400..600&display=block">
<style>
:root{--ink:#5e0b26;--cream:#efe9dc;--rose:#eccfcf;--night:#35102b;--u:min(calc(100vw / 1440),calc(100vh / 900));--fg:var(--ink);
--flowers:url("https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261230_123555_d93a9b86-8c36-4c06-bda9-9ffa9b3b773b.png&w=2048&q=85")}
@supports(height:100svh){:root{--u:min(calc(100vw / 1440),calc(100svh / 900))}}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden;overscroll-behavior:none}
body{position:fixed;inset:0;background:#f1e4db;color:var(--ink);font:400 calc(20*var(--u))/1.5 "DM Sans",sans-serif;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none;touch-action:none}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:1.5px solid currentColor;outline-offset:5px;border-radius:4px}
i{font-style:normal}
h1,h2,.name,.acc button,.logo{font-family:"Bodoni Moda",serif;font-optical-sizing:none;font-variation-settings:"opsz" 11}
h1,h2{font-weight:430;letter-spacing:-.052em;line-height:1}
.stage,.stage i,main,.s,canvas{position:absolute;inset:0}
.stage{background:radial-gradient(ellipse 62% 74% at 50% 46%,#f0e9dc 0%,#f0e6da 45%,#f0dad4 82%,#edcfce 100%)}
.night{opacity:0;will-change:opacity;background:radial-gradient(ellipse 52% 72% at 66% 50%,#5c1a40 0%,#451331 48%,#35102b 100%)}
canvas{width:100%;height:100%;pointer-events:none}
.grab{cursor:grab}.grabbing,.grabbing *{cursor:grabbing!important}
.s{visibility:hidden}
.s.show{visibility:visible}
.f,.pic,.disc{opacity:0;will-change:opacity,transform}
.pic{position:absolute;display:block;aspect-ratio:1;background:var(--flowers) 0 0/200% 200% no-repeat;pointer-events:none}

/* hero */
.word{position:absolute;inset:0;font-size:calc(424*var(--u));font-weight:400;letter-spacing:-.02em}
.word span{position:absolute;top:calc(50% + 14*var(--u));line-height:0;white-space:nowrap}
.word .l{right:calc(50% + 184*var(--u))}
.word .r{left:calc(50% + 222*var(--u))}
.name{position:absolute;right:max(calc(104*var(--u)),20px);top:calc(50% - 292*var(--u));font-weight:430;font-size:calc(47*var(--u));line-height:1;letter-spacing:-.05em}
.buy{position:absolute;left:50%;margin-left:calc(-164*var(--u));width:calc(328*var(--u));bottom:max(calc(48*var(--u)),20px);height:max(calc(64*var(--u)),38px);border-radius:99px;background:var(--ink);color:#f6ead9;font-weight:500;font-size:max(calc(21*var(--u)),13px);display:flex;align-items:center;justify-content:center;gap:.75em;transition:background .25s}
.buy:hover{background:#7d1235}
.fl-a{width:calc(540*var(--u));left:calc(-226*var(--u));bottom:calc(120*var(--u))}
.fl-b{width:calc(500*var(--u));right:calc(-232*var(--u));top:calc(70*var(--u));background-position:100% 0}
.pt-a{width:calc(200*var(--u));left:calc(50% - 456*var(--u));top:calc(50% - 370*var(--u));background-position:0 100%}
.pt-b{width:calc(230*var(--u));left:calc(50% + 236*var(--u));top:calc(50% + 188*var(--u));background-position:100% 100%}

/* copy columns */
.col{position:absolute;left:calc(50% - 598*var(--u))}
h2{font-size:calc(122*var(--u))}
.s2 .col{top:50%;transform:translateY(-50%);margin-top:calc(-4*var(--u));width:calc(528*var(--u))}
.s2 h2{font-size:calc(84*var(--u));white-space:nowrap}
.acc{list-style:none;margin-top:calc(38*var(--u));border-bottom:1px solid rgba(94,11,38,.27)}
.acc li{border-top:1px solid rgba(94,11,38,.27)}
.acc button{display:flex;width:100%;align-items:center;justify-content:space-between;text-align:left;font-weight:430;font-size:calc(42*var(--u));line-height:1;letter-spacing:-.045em;padding:calc(20*var(--u)) 0 calc(22*var(--u));min-height:24px;transition:padding-left .25s}
.acc button:hover{padding-left:calc(8*var(--u))}
.acc i{position:relative;width:calc(18*var(--u));height:calc(18*var(--u));min-width:11px;min-height:11px;margin-right:2px}
.acc i:before,.acc i:after{content:"";position:absolute;left:0;right:0;top:calc(50% - .75px);height:1.5px;background:currentColor;transition:transform .12s}
.acc i:after{transform:rotate(90deg)}
.acc .on i:after{transform:none}
.acc div{display:grid;grid-template-rows:0fr;transition:grid-template-rows .14s ease-out}
.acc .on div{grid-template-rows:1fr}
.acc p{overflow:hidden;font-size:max(calc(20*var(--u)),12px);line-height:1.35;opacity:0;transition:opacity .1s}
.acc .on p{opacity:1;padding-bottom:calc(22*var(--u))}
.s3 .col{top:calc(50% - 128*var(--u))}
.s3 .col p,.when{margin-top:calc(34*var(--u));font-size:max(calc(28*var(--u)),13px);line-height:1.48}
.fl-c{width:calc(560*var(--u));right:calc(-216*var(--u));top:calc(50% - 368*var(--u));background-position:100% 0}

/* dawn & dark */
.disc{width:calc(656*var(--u));height:calc(656*var(--u));left:calc(50% + 294*var(--u));top:calc(50% + 14*var(--u));margin:calc(-328*var(--u)) 0 0 calc(-328*var(--u));position:absolute;border-radius:50%;background:linear-gradient(#f7e9cf,#f3dfc6 45%,#ecc2b8)}
.disc:after{content:"";will-change:opacity;position:absolute;inset:0;border-radius:50%;opacity:var(--n,0);box-shadow:0 0 calc(34*var(--u)) rgba(246,190,190,.62),0 0 calc(120*var(--u)) rgba(206,92,128,.55)}
.pt-c{width:calc(230*var(--u));left:calc(50% + 530*var(--u));top:calc(50% - 322*var(--u));background-position:100% 100%}
.s4 .col{top:calc(50% - 158*var(--u));width:calc(500*var(--u))}
.s4 h2{font-size:calc(92*var(--u));white-space:nowrap}
.pill{position:relative;display:inline-flex;margin-top:calc(34*var(--u));height:max(calc(74*var(--u)),36px);border:1px solid;border-radius:99px;padding:3px}
.pill button{position:relative;width:max(calc(196*var(--u)),92px);font-weight:500;font-size:max(calc(25*var(--u)),13px);border-radius:99px;color:var(--fg);transition:color .31s}
.pill i{position:absolute;top:3px;bottom:3px;left:3px;width:calc(50% - 3px);border-radius:99px;background:var(--ink);transition:transform .31s cubic-bezier(.45,.05,.25,1),background .31s}
.pill button[aria-pressed=true]{color:#f6ead9}
.pill.b i{transform:translateX(100%);background:#f6ead9}
.pill.b button[aria-pressed=true]{color:var(--ink)}
.when{position:relative;display:grid}
.when span{grid-area:1/1;opacity:0;transition:opacity .2s}
.when .on{opacity:1}
.s4 .col{color:var(--fg)}

/* frame */
.nav{position:absolute;left:0;right:0;top:0;height:max(calc(96*var(--u)),52px);padding:0 max(calc(52*var(--u)),18px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;color:var(--fg);font-weight:560;font-size:max(calc(17.500*var(--u)),12px)}
.nav nav,.right{display:flex;align-items:center;gap:max(calc(40*var(--u)),14px)}
.right{justify-content:flex-end}
.nav nav button,.right button{position:relative;padding:6px 0;white-space:nowrap}
.nav nav button:after,.right button:after{content:"";position:absolute;left:0;right:0;bottom:4px;height:1.5px;background:currentColor;transform:scaleX(0);transform-origin:0 50%;transition:transform .25s}
.nav .cur:after,.nav nav button:hover:after,.right button:hover:after{transform:none}
.logo{font-weight:430;font-size:max(calc(56*var(--u)),30px);line-height:1;letter-spacing:-.055em;padding-bottom:.08em}
.bag{display:flex;align-items:center;gap:.5em;white-space:nowrap}
.bag em{font-style:normal}.bag b{font-weight:500}
svg{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;display:block}
.bag svg{width:1.250em;height:1.250em}
.next,.spin{position:absolute;bottom:max(calc(40*var(--u)),14px);height:max(calc(64*var(--u)),36px);display:flex;align-items:center;gap:.8em;color:var(--fg);font-weight:500;font-size:max(calc(18.500*var(--u)),12px)}
.next{left:max(calc(52*var(--u)),18px)}
.spin{right:max(calc(52*var(--u)),18px)}
.next i{width:max(calc(62*var(--u)),36px);height:max(calc(62*var(--u)),36px);border:1px solid;border-radius:50%;display:grid;place-items:center;transition:background .25s,color .25s}
.next:hover i{background:rgba(94,11,38,.09)}
body.dark .next:hover i{background:rgba(246,234,217,.16)}
.next svg{width:42%;transition:transform .4s}
.next.up svg{transform:rotate(180deg)}
.spin svg{width:max(calc(27*var(--u)),17px);transition:transform .6s}
.spin:hover svg{transform:rotate(120deg)}
.wait canvas{opacity:0}
canvas,.nav,.next,.spin{transition:opacity .35s}

/* upright screens get their own layout */
@media (max-aspect-ratio:1/1){
:root{--u:min(calc(100vw / 390),calc(100vh / 800))}
@supports(height:100svh){:root{--u:min(calc(100vw / 390),calc(100svh / 800))}}
.nav{height:max(calc(58*var(--u)),50px);grid-template-columns:auto 1fr auto;gap:calc(12*var(--u));padding:0 max(calc(18*var(--u)),14px);font-size:max(calc(12*var(--u)),11px)}
.logo{order:-1;font-size:calc(26*var(--u))}
.nav nav{justify-content:flex-end}
.nav nav,.right{gap:calc(12*var(--u))}
.home{display:none}
.word{font-size:calc(150*var(--u))}
.word span{top:calc(50% + 4*var(--u))}
.word .l{right:calc(50% + 77*var(--u))}
.word .r{left:calc(50% + 93*var(--u))}
.name{left:calc(20*var(--u));right:auto;top:calc(50% - 292*var(--u));font-size:calc(31*var(--u))}
.buy{width:calc(232*var(--u));margin-left:calc(-116*var(--u));height:calc(50*var(--u));font-size:calc(16*var(--u));bottom:calc(104*var(--u))}
.fl-a{width:calc(262*var(--u));left:calc(-116*var(--u));bottom:calc(158*var(--u))}
.fl-b{width:calc(262*var(--u));right:calc(-118*var(--u));top:calc(50% - 330*var(--u))}
.pt-a{width:calc(94*var(--u));left:calc(50% - 146*var(--u));top:calc(50% - 226*var(--u))}
.pt-b{width:calc(112*var(--u));left:calc(50% + 62*var(--u));top:calc(50% + 158*var(--u))}
.col{left:max(calc(24*var(--u)),calc(50% - 171*var(--u)))}
h2,.s2 h2{font-size:calc(52*var(--u))}
.s2 .col{top:calc(50% - 326*var(--u));transform:none;margin:0;width:calc(342*var(--u))}
.s2 h2{font-size:calc(47*var(--u))}
.acc{margin-top:calc(16*var(--u))}
.acc button{font-size:calc(24*var(--u));padding:calc(10*var(--u)) 0 calc(11*var(--u))}
.acc i{width:calc(13*var(--u));height:calc(13*var(--u))}
.acc p{font-size:calc(14*var(--u))}
.acc .on p{padding-bottom:calc(11*var(--u))}
.s3 .col{top:calc(50% + 156*var(--u))}
.s3 .col p,.when{margin-top:calc(12*var(--u));font-size:calc(17*var(--u))}
.fl-c{width:calc(250*var(--u));right:calc(-128*var(--u));top:calc(50% - 300*var(--u))}
.disc{width:calc(330*var(--u));height:calc(330*var(--u));margin:calc(-165*var(--u)) 0 0 calc(-165*var(--u));left:50%;top:calc(50% - 128*var(--u))}
.pt-c{width:calc(110*var(--u));left:calc(50% + 96*var(--u));top:calc(50% - 318*var(--u))}
.s4 .col{top:calc(50% + 76*var(--u));width:calc(342*var(--u))}
.s4 h2{font-size:calc(52*var(--u))}
.pill{margin-top:calc(16*var(--u));height:calc(46*var(--u))}
.pill button{width:calc(112*var(--u));font-size:calc(15*var(--u))}
.next,.spin{bottom:max(calc(22*var(--u)),14px);height:calc(42*var(--u));font-size:max(calc(12.500*var(--u)),11px)}
.next{left:max(calc(18*var(--u)),14px)}.spin{right:max(calc(18*var(--u)),14px)}
.next i{width:calc(42*var(--u));height:calc(42*var(--u));min-width:0;min-height:0}
}
@media (max-width:360px){.bag em{display:none}}
.logo{min-height:28px}
@media (max-aspect-ratio:1/1){
.acc p{font-size:max(calc(14*var(--u)),11px)}
.pill button{font-size:max(calc(15*var(--u)),11px)}
.s3 .col p{margin-top:calc(16*var(--u))}
}
</style>
</head>
<body class="wait">
<div class="stage" aria-hidden="true"><i class="night"></i></div>

<main id="main">
  <section class="s s1" data-s="0" aria-label="Bottle">
    <h1 class="word" aria-label="Iris"><span class="f l">Ir</span><span class="f r">is</span></h1>
    <i class="pic fl-a" aria-hidden="true"></i><i class="pic fl-b" aria-hidden="true"></i>
    <i class="pic pt-a" aria-hidden="true"></i><i class="pic pt-b" aria-hidden="true"></i>
    <p class="name f">Iris eau de parfum</p>
    <button class="buy f" type="button"><span class="lb">Add bottle</span><span>—</span><span>$96</span></button>
  </section>

  <section class="s s2" data-s="1" aria-label="Notes">
    <div class="col">
      <h2 class="f">Behind the bloom</h2>
      <ul class="acc f">
        <li class="on"><button type="button" aria-expanded="true"><span>Iris root</span><i></i></button><div><p>Powdery and cool, aged for three years before use.</p></div></li>
        <li><button type="button" aria-expanded="false"><span>Pink pepper</span><i></i></button><div><p>A quick bright spark that opens the first minute.</p></div></li>
        <li><button type="button" aria-expanded="false"><span>Violet leaf</span><i></i></button><div><p>Green and watery, like stems cut early in the day.</p></div></li>
        <li><button type="button" aria-expanded="false"><span>Soft musk</span><i></i></button><div><p>Warm and close, the part that stays on your scarf.</p></div></li>
      </ul>
    </div>
  </section>

  <section class="s s3" data-s="2" aria-label="Wearing">
    <div class="col">
      <h2 class="f">The veil</h2>
      <p class="f">One spray in the air,<br>then walk slowly through it.</p>
    </div>
    <i class="pic fl-c" aria-hidden="true"></i>
  </section>

  <section class="s s4" data-s="3" aria-label="Dawn and dark">
    <i class="disc" aria-hidden="true"></i>
    <i class="pic pt-c" aria-hidden="true"></i>
    <div class="col">
      <h2 class="f">Dawn &amp; dark</h2>
      <div class="pill f" role="group" aria-label="When to wear it"><i></i><button type="button" aria-pressed="true">Daytime</button><button type="button" aria-pressed="false">Tonight</button></div>
      <p class="f when"><span class="on">One spray on each wrist, light enough for a long day.</span><span>Two sprays on the collarbone, just before you leave.</span></p>
    </div>
  </section>
</main>

<canvas id="bottle" aria-hidden="true"></canvas>

<header class="nav">
  <nav aria-label="Sections"><button type="button" data-go="1">Notes</button><button type="button" data-go="2">Wearing</button><button type="button" data-go="0" class="home">Bottle</button></nav>
  <button type="button" class="logo" data-go="0">Isolvie</button>
  <div class="right"><button type="button" data-go="3">Dawn &amp; dark</button><span class="bag" role="status"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6.2h12l.7 10.3a1.2 1.2 0 0 1-1.2 1.3h-11a1.2 1.2 0 0 1-1.2-1.3zM7 8.6V5a3 3 0 0 1 6 0v3.6"/></svg><span><em>Cart </em>(<b>0</b>)</span></span></div>
</header>

<button type="button" class="next"><i><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M5.5 11.5 10 16l4.5-4.5"/></svg></i><span>Notes</span></button>
<button type="button" class="spin"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.2A7.6 7.6 0 0 1 18.4 8M19 14.8A7.6 7.6 0 0 1 5.6 16M18.8 4v4.2h-4.2M5.200 20v-4.200h4.200"/></svg><span>Turn it yourself</span></button>

<script>
/* Ray-traced perfume bottle: thick clear glass, red liquid, lacquered cap, gold pump. WebGL2, no libraries. */
(function () {
  const VERT = `#version 300 es
  void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

  const FRAG = `#version 300 es
  precision highp float;
  out vec4 outC;
  uniform vec2 uCenter,uJit;uniform float uScale,uLift,uCapTilt,uCapPitch,uCapSide,uShadow;
  uniform mat3 uR;uniform vec3 uStage;uniform vec2 uShPos;uniform sampler2D uLabel;uniform int uZero;
  /* looped, not written out: keeps the first compile short */
  vec3 tet(int i){return .5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);}
  const float D=13.,YC=1.40;
  float rbox2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
  float ext(float d2,float y,float h,float r){vec2 q=vec2(d2+r,abs(y)-h+r);return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
  float cyl(vec3 p,float rad,float h,float r){return ext(length(p.xz)-rad,p.y,h,r);}
  float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
  float body(vec3 p){float y=p.y-.965;return smax(ext(rbox2(p.xz,vec2(1.,.55),.21),y,.965,y>0.?.19:.085),rbox2(vec2(p.x,p.y-.43),vec2(1.02,1.51),.43),.05);}
  float liquid(vec3 p){float y=p.y-1.075;return smax(ext(rbox2(p.xz,vec2(.925,.475),.15),y,.745,.16),rbox2(vec2(p.x,p.y-.42),vec2(.94,1.41),.36),.05);}
  float metal(vec3 p){
    float d=cyl(p-vec3(0,1.925,0),.33,.05,.01);
    d=min(d,cyl(p-vec3(0,1.985,0),.405,.052,.014));
    d=min(d,cyl(p-vec3(0,2.165,0),.285,.13,.014));
    d=min(d,cyl(p-vec3(0,2.435,0),.21,.145,.018));
    return d;}
  vec3 capSpace(vec3 p){p-=vec3(uCapSide,2.415+uLift,0.);float c=cos(uCapTilt),s=sin(uCapTilt);p.xy=mat2(c,s,-s,c)*p.xy;c=cos(uCapPitch);s=sin(uCapPitch);p.yz=mat2(c,s,-s,c)*p.yz;return p;}
  float cap(vec3 p){p=capSpace(p);float o=cyl(p,.525,.36,.035);float i=cyl(p+vec3(0,.07,0),.455,.37,.02);return max(o,-i);}
  vec3 nBody(vec3 p){vec3 n=vec3(0.);for(int i=uZero;i<4;i++){vec3 e=tet(i);n+=e*body(p+e*.0012);}return normalize(n);}
  vec3 nLiq(vec3 p){vec3 n=vec3(0.);for(int i=uZero;i<4;i++){vec3 e=tet(i);n+=e*liquid(p+e*.0012);}return normalize(n);}
  vec3 nMet(vec3 p){vec3 n=vec3(0.);for(int i=uZero;i<4;i++){vec3 e=tet(i);n+=e*metal(p+e*.0012);}return normalize(n);}
  vec3 nCap(vec3 p){vec3 n=vec3(0.);for(int i=uZero;i<4;i++){vec3 e=tet(i);n+=e*cap(p+e*.0012);}return normalize(n);}
  float band(float x,float a,float b,float s0,float s1){return smoothstep(a-s0,a+s0,x)*(1.-smoothstep(b-s1,b+s1,x));}
  /* studio around the bottle, in view space: z toward the camera, angle 0 = camera */
  vec3 studio(vec3 d,float soft){
    float az=degrees(atan(d.x,d.z)),el=d.y;
    float v=.16;
    v+=1.25*band(az,-60.,-21.,2.+soft,7.+soft)*band(el,-.75,.80,.08,.08);
    v+=.62*band(az,86.,132.,9.+soft,12.)*band(el,-.8,.85,.1,.1);
    v+=.34*band(az,-152.,-104.,10.,14.);
    v+=.95*smoothstep(.62,.97,el);
    v+=.10*smoothstep(-.2,-.9,el);
    float back=smoothstep(142.,164.,abs(az));
    vec3 c=vec3(1.,.965,.93)*v;
    return mix(c,uStage*1.02,back*(1.-smoothstep(.75,.95,abs(el))));}
  vec3 through(vec3 d){ /* what a ray leaving the back of the glass sees */
    float b=smoothstep(-.18,-.78,d.z);
    vec3 s=studio(d,6.);
    return mix(s*.55,uStage,b);}
  void main(){
    vec2 px=gl_FragCoord.xy+uJit;
    vec2 q=(px-uCenter)/uScale;
    vec3 roV=vec3(0,0,D),rdV=normalize(vec3(q,0.)-roV);
    mat3 iR=transpose(uR);
    vec3 ro=iR*roV+vec3(0,YC,0),rd=iR*rdV;
    vec3 bc=vec3(0.,1.8,0.),bh=vec3(1.25,2.05,1.25);
    vec3 inv=1./rd,t0=(bc-bh-ro)*inv,t1=(bc+bh-ro)*inv;vec3 mn=min(t0,t1),mx=max(t0,t1);
    float ta=max(max(mn.x,mn.y),mn.z),tb=min(min(mx.x,mx.y),mx.z);
    int id=0;float t=ta;vec3 p;
    if(ta<tb){for(int i=0;i<72;i++){p=ro+rd*t;float a=body(p),b=metal(p),c=cap(p),d=min(a,min(b,c));
      if(d<.0009){id=a<=d?1:(b<=d?2:3);break;}t+=d;if(t>tb)break;}}
    if(id==0){
      vec2 s=(q-uShPos)/vec2(1.10,.060);float a=uShadow*exp(-dot(s,s)*1.3);
      vec2 s2=(q-uShPos)/vec2(1.55,.15);a+=uShadow*.34*exp(-dot(s2,s2)*1.5);
      vec3 sc=vec3(.36,.10,.13);outC=vec4(sc*a,a);return;}
    vec3 col;
    if(id==3){
      vec3 n=uR*nCap(p),r=reflect(rdV,n);vec3 cp=capSpace(p);
      bool inner=length(cp.xz)<.47&&cp.y<.30;
      float nv=max(dot(n,-rdV),0.),F=.05+.95*pow(1.-nv,5.);
      vec3 base=vec3(.50,.0035,.030);
      vec3 e=studio(r,9.);
      col=base*(.05+.60*e+.10*e*e)+vec3(.95,.80,.95)*(e*e*.040+F*.06*e);
      col=mix(col,base*(.42+.22*e)+vec3(.035,.012,.018),smoothstep(.5,.9,n.y));
      if(inner)col=vec3(.10,.002,.010)*(.35+.9*smoothstep(-.4,.3,cp.y))+base*.10*e;
      float ao=smoothstep(-.37,-.30,cp.y);col*=mix(.45,1.,ao);
    }else if(id==2){
      vec3 n=uR*nMet(p),r=reflect(rdV,n);vec3 e=studio(r,4.);
      col=vec3(.64,.35,.12)*(.04+.86*e+.10*e*e)+vec3(1.,.88,.70)*e*e*.14;
      float under=smoothstep(.0,.35,uLift);
      float oc=mix(smoothstep(1.90,1.96,p.y),1.,.35);col*=oc;
      if(p.y>2.04)col*=mix(.25,1.,under);
      vec2 nz=vec2(p.x,p.y-2.46);float rr=length(nz);
      if(p.z>.12&&rr<.066){col=mix(vec3(.62,.60,.57),vec3(.10,.09,.08),smoothstep(.030,.022,rr)*.85);col*=.75+.35*smoothstep(.066,.05,rr);}
    }else{
      vec3 nb=nBody(p),n=uR*nb;float nv=max(dot(n,-rdV),0.),F=.042+.958*pow(1.-nv,5.);
      vec3 refl=studio(reflect(rdV,n),1.);
      vec3 rin=refract(rd,nb,1./1.5),x=p-nb*.006;vec3 T=vec3(1.);vec3 add=vec3(0.);
      float L=0.;bool wet=false;vec3 xl=x;
      vec3 bg=vec3(0.);
      for(int k=0;k<3;k++){
        bool hitL=false;
        for(int i=0;i<34;i++){float a=liquid(x),b=-body(x);float d=min(a,b);if(a<.0012){hitL=true;break;}if(b<.0010)break;x+=rin*max(d,.0012);}
        if(hitL){
          vec3 nl=nLiq(x);float g=1.-abs(dot(nl,rin));
          add+=T*(.16-.11*smoothstep(1.2,1.8,x.y))*pow(g,3.)*studio(uR*reflect(rin,nl),3.);
          if(!wet)xl=x;wet=true;x+=rin*.006;
          for(int i=0;i<26;i++){float d=-liquid(x);if(d<.0012)break;x+=rin*max(d,.003);L+=max(d,.003);}
          x+=rin*.006;
          for(int i=0;i<22;i++){float b=-body(x),a=liquid(x);if(b<.0010)break;if(a<.0008){a=.004;}x+=rin*min(max(a,.004),max(b,.0012));}
        }
        vec3 no=nBody(x);vec3 ro2=refract(rin,-no,1.5);
        if(dot(ro2,ro2)>.01){bg=through(uR*ro2);float ff=pow(1.-max(dot(ro2,no),0.),4.);bg*=1.-.75*ff;break;}
        rin=reflect(rin,no);x-=no*.006;T*=.93;
        bg=studio(uR*rin,8.)*.55;
      }
      if(!wet&&p.y>.46){wet=true;L=.45;}
      vec3 xv=uR*(xl-vec3(0,YC,0));
      /* light in the liquid: glow from the lower left, deeper at the top right */
      float lx=smoothstep(.55,-1.0,xv.x),ly=smoothstep(.35,-1.05,xv.y);
      float glow=.13+.40*lx*smoothstep(.75,-.35,xv.y)+.16*smoothstep(.5,-.5,xv.y)+.34*smoothstep(-.35,-1.10,xv.y);
      vec3 A=wet?exp(-vec3(.62,9.5,5.4)*(.25+L)):vec3(1.);
      vec3 tr=T*bg*A;
      if(wet){tr*=glow*.92;tr+=vec3(.080,.0005,.0085)*(glow+.10)+vec3(.075,.0005,.0070)*smoothstep(.95,.45,nv);}
      else tr*=mix(vec3(.80,.775,.76),vec3(1.),.35);
      vec3 tint=wet?vec3(1.,.10,.16):vec3(1.);col=tr+add*tint;
      /* the thick corners read as separate glass columns beside a framed face */
      vec2 fc=abs(nb.z)>abs(nb.x)?vec2(p.x,.80):vec2(p.z,.36);
      vec2 fq=abs(vec2(fc.x,p.y-.80))-vec2(fc.y,1.0)+.17;
      float fr=min(max(fq.x,fq.y),0.)+length(max(fq,0.))-.17;
      if(p.y<.6)fr=abs(fc.x)-fc.y;
      float out1=smoothstep(0.,.03,fr);
      /* the liquid ends in points where the columns meet the face */
      float edge=abs(fc.x)-fc.y,yb=.335+.17*exp(-pow(abs(edge-.012)/.040,1.25))+.07*smoothstep(-.16,-.02,edge)*(1.-out1)+.05*smoothstep(.10,.19,edge);
      float clr=wet?1.-smoothstep(yb-.004,yb+.010,p.y):0.;
      vec3 glassC=uStage*mix(vec3(.50,.36,.36),vec3(.88,.80,.79),smoothstep(.46,.18,p.y));
      if(wet){col*=mix(1.,.55+.75*smoothstep(1.15,.40,p.y)+.25*smoothstep(.09,.17,fr),out1);
        col+=out1*vec3(.30,.03,.05)*smoothstep(.95,.42,p.y)*smoothstep(.02,.09,fr);
        col*=1.-.45*smoothstep(-.10,-.012,fr)*(1.-out1);}
      else col*=mix(vec3(.66,.56,.56),vec3(1.02),smoothstep(.36,.12,p.y))*(1.-.24*out1);
      col=mix(col,glassC*(1.-.18*out1),clr);
      if(wet)col+=(vec3(.55,.30,.30)*smoothstep(.016,.004,abs(p.y-yb+.004))-col*.45*smoothstep(.035,.012,abs(p.y-yb-.022)))*(1.-.4*out1);
      if(!wet||clr>.5){col+=vec3(.16)*smoothstep(.022,.006,abs(p.y-.10));col*=1.-.30*smoothstep(.030,.010,abs(p.y-.055));}
      float sx=(uR*vec3(p.x,0.,p.z)).x;
      /* a soft bevel highlight: bright at the lit left edge, almost gone on the right, with a dark line inside it */
      float ln=smoothstep(.020,.0,abs(fr));ln*=ln;
      if(wet){col*=1.-.42*smoothstep(.045,.016,abs(fr+.034));col*=1.-.38*smoothstep(1.05,1.75,p.y)*(1.-out1);}
      col+=ln*(wet?vec3(.62,.26,.28):vec3(.42))*(.16+.84*smoothstep(.35,-.95,sx))*(wet?.55+.45*smoothstep(.5,1.7,p.y)*step(fc.x,9.):1.);
      col=mix(col,refl*mix(vec3(1.),tint,wet?.90:0.),F*(wet?mix(.50,.30,smoothstep(1.25,1.8,p.y)):1.))+refl*refl*.010;
      if(p.y<.10)col=mix(col,vec3(.30,.02,.035),.22*smoothstep(.04,.0,p.y));
      /* print on the front and back faces */
      if(abs(nb.z)>.97){
        vec2 uv=vec2(p.x*sign(nb.z)*.5+.5,(p.y-.40)/1.4);
        uv.x=uv.x*.5+(nb.z>0.?0.:.5);
        float m=textureLod(uLabel,uv,max(0.,log2(760./uScale)-.6)).r;
        col=mix(col,vec3(.90,.76,.62)*(.80+.25*lx),m*.96);}
      col*=1.-.55*smoothstep(1.86,1.94,p.y)*smoothstep(.62,.36,length(p.xz));
    }
    col.b+=max(0.,col.r-col.g*2.2)*.030;
    col=pow(max(col,0.),vec3(1./2.2));
    outC=vec4(min(col,1.),1.);
  }`;

  const COPY = `#version 300 es
  precision highp float;uniform sampler2D uT;out vec4 o;void main(){o=texelFetch(uT,ivec2(gl_FragCoord.xy),0);}`;

  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));

  class Bottle {
    constructor(canvas, opt = {}) {
      this.cv = canvas; this.dpr = 1; this.samples = 0; this.max = 24;
      const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
      if (!gl) throw new Error('WebGL2 unavailable');
      this.float = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
      this.par = gl.getExtension('KHR_parallel_shader_compile');
      this.pm = this.program(FRAG); this.pc = this.program(COPY);
    }
    /* compiles in the background, so the page stays responsive */
    async ready() {
      const gl = this.gl;
      if (this.par) while (!gl.getProgramParameter(this.pm, this.par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16));
      for (const p of [this.pm, this.pc]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
      this.u = {}; for (const n of ['uCenter', 'uJit', 'uScale', 'uLift', 'uCapTilt', 'uCapPitch', 'uCapSide', 'uShadow', 'uR', 'uStage', 'uShPos', 'uLabel']) this.u[n] = gl.getUniformLocation(this.pm, n);
      this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
      this.rt = gl.createTexture(); this.fb = gl.createFramebuffer(); this.label = gl.createTexture();
      this.pose = { x: 0, y: 0, s: 100, yaw: 0, roll: 0, pitch: .07, lift: 0, capTilt: 0, capPitch: 0, capSide: 0, shadow: .5, gap: .1, stage: lin('#EFE9DC') };
    }
    program(fs) {
      const gl = this.gl, p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s.trim()); gl.compileShader(h); gl.attachShader(p, h); }
      gl.linkProgram(p); return p;
    }
    print(front, back) {
      const c = document.createElement('canvas'); c.width = 2048; c.height = 1434; const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1434); x.fillStyle = '#fff'; x.textAlign = 'center';
      const put = (rows, cx) => rows.forEach(([t, font, y, ls, k = 1]) => { x.save(); x.translate(cx, y); x.scale(.5 * k, k); x.font = font; x.letterSpacing = (ls || 0) + 'px'; x.fillText(t, 0, 0); x.restore(); });
      put(front, 512); put(back, 1536);
      const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.label); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
      const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); this.samples = 0;
    }
    resize(w, h, dpr) {
      const gl = this.gl, W = Math.round(w * dpr), H = Math.round(h * dpr); this.w = w; this.h = h; this.dpr = dpr;
      if (this.cv.width !== W || this.cv.height !== H) {
        this.cv.width = W; this.cv.height = H; gl.bindTexture(gl.TEXTURE_2D, this.rt);
        if (this.float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.rt, 0);
      }
      this.samples = 0;
    }
    matrix() {
      const { yaw, roll, pitch } = this.pose, cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(-roll), sr = Math.sin(-roll), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const a = [cr * cy, -sr, cr * sy, sr * cy, cr, sr * sy, -sy, 0, cy];
      const m = [a[0], a[1], a[2], cp * a[3] - sp * a[6], cp * a[4] - sp * a[7], cp * a[5] - sp * a[8], sp * a[3] + cp * a[6], sp * a[4] + cp * a[7], sp * a[5] + cp * a[8]];
      return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
    }
    set(p) { Object.assign(this.pose, p); this.samples = 0; }
    /* add n jittered samples to the running average and show it; returns false once the picture is finished */
    render(n = 1) {
      if (this.samples >= this.max) return false;
      const gl = this.gl, p = this.pose, u = this.u, k = this.dpr, W = this.cv.width, H = this.cv.height;
      const cx = p.x * k, cy = H - p.y * k, s = p.s * k;
      const x0 = Math.max(0, Math.floor(cx - 2.6 * s)), x1 = Math.min(W, Math.ceil(cx + 2.6 * s)), y0 = Math.max(0, Math.floor(cy - 2.05 * s)), y1 = Math.min(H, Math.ceil(cy + (1.75 + p.lift) * s));
      gl.bindVertexArray(this.vao); gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (x1 <= x0 || y1 <= y0) { this.samples = this.max; return false; }
      gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0);
      gl.useProgram(this.pm); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.label); gl.uniform1i(u.uLabel, 0);
      gl.uniform2f(u.uCenter, cx, cy); gl.uniform1f(u.uScale, s); gl.uniform1f(u.uLift, p.lift); gl.uniform1f(u.uCapTilt, p.capTilt); gl.uniform1f(u.uCapSide, p.capSide); gl.uniform1f(u.uCapPitch, p.capPitch);
      gl.uniform1f(u.uShadow, p.shadow); gl.uniform3fv(u.uStage, p.stage); gl.uniformMatrix3fv(u.uR, false, this.matrix()); gl.uniform2f(u.uShPos, 0, -1.40 - p.gap);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      for (let i = 0; i < n && this.samples < this.max; i++) {
        const j = this.samples++; gl.blendColor(0, 0, 0, 1 / (j + 1)); gl.uniform2f(u.uJit, halton(j + 1, 2) - .5, halton(j + 1, 3) - .5); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.pc); gl.bindTexture(gl.TEXTURE_2D, this.rt); gl.drawArrays(gl.TRIANGLES, 0, 3);
      return this.samples < this.max;
    }
  }
  Bottle.lin = lin; window.Bottle = Bottle;
})();
</script>
<script>
(async function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body, secs = $$('.s'), night = $('.night'), disc = $('.disc'), next = $('.next'), pill = $('.pill');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const bezier = (a, b, c, d) => (t) => { if (t <= 0) return 0; if (t >= 1) return 1; let l = 0, h = 1, u = .5; for (let i = 0; i < 22; i++) { u = (l + h) / 2; (3 * a * u * (1 - u) ** 2 + 3 * c * u * u * (1 - u) + u ** 3) < t ? l = u : h = u; } return 3 * b * u * (1 - u) ** 2 + 3 * d * u * u * (1 - u) + u ** 3; };
  const move = bezier(.4, .04, .32, 1), soft = bezier(.3, .1, .4, 1), TAU = Math.PI * 2;

  /* timings, in seconds from the start of a move */
  const LEN = 1.5, OUT = .42, IN = .85, INLEN = .55, NAVAT = .65, LOCK = 1.65, REPEAT = 4;
  const names = ['Notes', 'Wearing', 'Dawn & dark', 'Bottle'];

  let W = 0, H = 0, u = 1, tall = false, P = [];
  const lay = () => {
    W = innerWidth; H = innerHeight; tall = W <= H; u = tall ? Math.min(W / 390, H / 800) : Math.min(W / 1440, H / 900);
    const at = (x, y, s, o) => ({ x: W / 2 + x * u, y: H / 2 + y * u, s: s * u, yaw: 0, roll: 0, lift: 0, capTilt: 0, capPitch: 0, capSide: 0, gap: .03, shadow: .42, ...o });
    const off = { lift: .80, capTilt: -.22, capPitch: .30, capSide: -.05 };
    P = tall
      ? [at(4, 0, 82, { roll: .13, yaw: .24, gap: .16 }), at(0, 178, 83), at(8, -20, 100, off), at(0, -126, 78, { roll: -.13, yaw: -.20, gap: .16 })]
      : [at(0, 18, 184, { roll: .13, yaw: .24, gap: .16 }), at(296, 24, 176), at(216, 104, 178, off), at(300, 24, 164, { roll: -.13, yaw: -.20, gap: .16 })];
  };

  let cur = 0, from = 0, dir = 1, t0 = -1, yaw = 0, yawFrom = 0, yawTo = TAU, spinV = 0, nightK = 0, nightFrom = 0, nightTo = 0, nightT = -1, evening = false, stay = 0, busy = false, last = 0, drag = null, turn = null;
  const parts = secs.map((s) => $$('.f,.pic,.disc', s)), lightC = Bottle.lin('#f0e8db'), discC = Bottle.lin('#f2dcc6'), darkC = Bottle.lin('#4b1536');

  let glass = null;
  try { glass = new Bottle($('#bottle')); } catch (e) { body.classList.add('nogl'); }
  const flowers = new Image(); flowers.src = getComputedStyle(document.documentElement).getPropertyValue('--flowers').replace(/^\s*url\("?|"?\)\s*$/g, '');
  await Promise.race([Promise.all([document.fonts.load('500 24px "Bodoni Moda"'), document.fonts.load('400 24px "DM Sans"'), document.fonts.load('500 24px "DM Sans"'), flowers.decode().catch(() => 0)]), new Promise((r) => setTimeout(r, 2500))]);
  if (glass) try { await glass.ready(); } catch (e) { glass = null; body.classList.add('nogl'); }
  if (glass) glass.print([['Isolvie', '500 26px "Bodoni Moda"', 625, -.6, 12], ['Iris', '400 30px "DM Sans"', 835, .2, 3.1]], []);

  const paint = (i, a, dy) => { secs[i].classList.toggle('show', a > .001); for (const e of parts[i]) { e.style.opacity = a; e.style.transform = `translate3d(0,${(dy * H).toFixed(2)}px,0)` + (e.dataset.r || ''); } };
  $$('.fl-a').forEach((e) => e.dataset.r = ' rotate(14deg)'); $$('.fl-b,.fl-c').forEach((e) => e.dataset.r = ' rotate(-4deg)');

  const mark = (i) => {
    $$('[data-go]').forEach((b) => { const on = +b.dataset.go === i; b.classList.toggle('cur', on && !b.classList.contains('logo') && i > 0); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
    $('span', next).textContent = names[i]; next.classList.toggle('up', i === 3);
  };
  const setNight = (v, now) => { nightFrom = nightK; nightTo = v ? 1 : 0; nightT = now; kick(); };
  const pick = (v, now) => { evening = v; pill.classList.toggle('b', v); $$('button', pill).forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === v))); $$('.when span').forEach((s, i) => s.classList.toggle('on', !!i === v)); setNight(v, now); };

  const go = (i) => {
    const now = performance.now();
    if (busy || i === cur || i < 0 || i > 3) return false;
    from = cur; cur = i; dir = i > from ? 1 : -1; busy = true; t0 = now; spinV = 0; drag = null; turn = null; stay = 0;
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); yawFrom = yaw; marked = false;
    /* one single spin back to the front; if it was left turned by hand, just the rest of the way */
    yawTo = yaw * dir < -.05 ? 0 : dir * TAU;
    if (from === 3) nightFrom = nightK; if (i === 3) { pick(false, -1); nightK = 0; }
    last = now; body.classList.remove('grab'); kick(); return true;
  };
  let marked = true;

  let raf = 0, slow = 0, n = 2, prev = 0;
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const draw = (a, b, e, tm) => {
    const p = {}; for (const k in b) p[k] = mix(a[k], b[k], e);
    /* the cap opens late in the turn and is shut again before the bottle lands */
    let c = null; if (b.lift && !a.lift) c = soft(clamp((tm / LEN - .14) / .80)); else if (a.lift && !b.lift) c = 1 - soft(clamp((tm / LEN - .03) / .60));
    if (c !== null) { const o = b.lift ? b : a; const up = clamp(c * 1.45), tip = clamp((c - .30) / .70); p.lift = o.lift * (up * (2 - up) * .75 + c * .25); p.capTilt = o.capTilt * tip; p.capPitch = o.capPitch * tip; p.capSide = o.capSide * tip; }
    return p;
  };

  function frame(now) {
    raf = 0; let again = false;
    if (nightT >= 0) { const k = clamp((now - nightT) / 310); nightK = mix(nightFrom, nightTo, k * k * (3 - 2 * k)); if (k < 1) again = true; else nightT = -1; }
    let pose = P[cur], discA = cur === 3 ? 1 : 0;
    if (busy) {
      const tm = calm.matches ? LEN : (now - t0) / 1000, e = move(clamp(tm / LEN)), first = from < 0;
      pose = first ? { ...P[0], s: P[0].s * mix(.94, 1, e) } : draw(P[from], P[cur], e, tm);
      yaw = mix(yawFrom, first ? 0 : yawTo, e);
      const o = 1 - clamp(tm / OUT), a = clamp((tm - IN) / INLEN), as = a * (2 - a);
      if (!first) paint(from, o * o * (3 - 2 * o), -.045 * (1 - o) * dir);
      paint(cur, as, .022 * (1 - as) * dir);
      if (!marked && tm >= NAVAT) { marked = true; mark(cur); }
      if (from === 3) { nightK = nightFrom * (1 - clamp((tm - .45) / .40)); discA = o; } else if (cur === 3) discA = as;
      if (tm >= LEN) { busy = false; yaw = 0; yawFrom = 0; if (!first) paint(from, 0, 0); paint(cur, 1, 0); if (cur === 3) { stay = now + 900; } } else again = true;
    } else {
      if (turn) { const k = clamp((now - turn.t) / 2200); yaw = turn.a + (turn.b - turn.a) * move(k); if (k < 1) again = true; else { turn = null; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); } }
      else if (!drag && Math.abs(spinV) > .0004) { const dt = Math.min(40, now - prev); yaw += spinV * dt; spinV *= Math.exp(-dt / 260); again = true; }
      if (cur === 3 && stay) { if (now > stay) { stay = 0; if (!evening) pick(true, now); } again = true; }
    }
    night.style.opacity = nightK; disc.style.setProperty('--n', nightK);
    const dk = nightK > .5; if (dk !== body.classList.contains('dark')) body.classList.toggle('dark', dk);
    document.documentElement.style.setProperty('--fg', `rgb(${[94, 11, 38].map((v, i) => Math.round(mix(v, [246, 234, 217][i], nightK)))})`);
    if (glass) {
      const bg = lightC.map((v, i) => mix(mix(v, darkC[i], nightK), discC[i], discA));
      const key = [pose.x, pose.y, pose.s, yaw, pose.roll, pose.lift, pose.capTilt, W, H, ...bg].join();
      if (key !== frame.key) { frame.key = key; glass.set({ ...pose, yaw: yaw + pose.yaw, pitch: .10, stage: bg }); }
      const moving = busy || drag || turn || Math.abs(spinV) > .0004;
      if (moving && prev && now - prev < 120) { slow = slow * .6 + (now - prev) * .4; if (slow > 21) n = 1; }
      if (glass.render(moving ? n : 3)) again = true;
    }
    prev = now; if (again) kick();
  }

  /* one gesture moves one section: the rest of the gesture is ignored until the new section has formed */
  let wT = 0, avg = 0, armed = true;
  addEventListener('wheel', (e) => {
    e.preventDefault(); if (e.ctrlKey) return;
    const now = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1), m = Math.abs(d); if (m < 2) return;
    const since = (now - last) / 1000, fresh = now - wT > (since < 3.2 ? 480 : 180); wT = now;
    if (fresh) { armed = true; avg = m; }
    const push = since > 2.2 && m > avg * 3.2 && m > 30; avg = avg * .75 + m * .25;
    if (since < LOCK) { armed = false; return; }
    if (armed || push || (since > REPEAT && m >= avg * .9 && m >= 8)) { if (go(cur + Math.sign(d))) armed = false; }
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
    const k = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (k) { e.preventDefault(); go(cur + k); } else if (e.key === 'Home') go(0); else if (e.key === 'End') go(3);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { turn = null; spinV = e.key === 'ArrowRight' ? .004 : -.004; kick(); }
  });
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(+b.dataset.go)));
  next.addEventListener('click', () => go(cur === 3 ? 0 : cur + 1));
  $('.spin').addEventListener('click', () => { if (busy || turn) return; spinV = 0; turn = { t: performance.now(), a: yaw, b: Math.round(yaw / TAU) * TAU + TAU }; kick(); });
  $$('button', pill).forEach((b, i) => b.addEventListener('click', () => { stay = 0; if (evening !== !!i && !busy) pick(!!i, performance.now()); }));
  $$('.acc button').forEach((b) => b.addEventListener('click', () => { const li = b.parentNode, on = li.classList.contains('on'); $$('.acc li').forEach((x) => { x.classList.remove('on'); $('button', x).setAttribute('aria-expanded', 'false'); }); if (!on) { li.classList.add('on'); b.setAttribute('aria-expanded', 'true'); } }));
  let count = 0, back = 0; const buy = $('.buy .lb');
  $('.buy').addEventListener('click', () => { $('.bag b').textContent = ++count; buy.textContent = 'Bottle set'; clearTimeout(back); back = setTimeout(() => { buy.textContent = 'Add bottle'; }, 1400); });

  /* drag the bottle to turn it; swipe up or down to change section */
  const over = (x, y) => { const p = P[cur]; return Math.abs(x - p.x) < p.s * 1.25 && y > p.y - p.s * (1.5 + p.lift) && y < p.y + p.s * 1.5; };
  let down = null;
  addEventListener('pointerdown', (e) => { const touch = e.pointerType !== 'mouse', btn = !!e.target.closest('button'); if (e.button || (btn && !touch)) return; down = { x: e.clientX, y: e.clientY, on: !btn && over(e.clientX, e.clientY), touch, id: e.pointerId, mode: '' }; });
  addEventListener('pointermove', (e) => {
    if (!down) { if (e.pointerType === 'mouse') body.classList.toggle('grab', !busy && over(e.clientX, e.clientY) && !e.target.closest('button')); return; }
    if (e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.mode && Math.hypot(dx, dy) > 6) {
      if (down.touch && Math.abs(dy) > Math.abs(dx)) down.mode = 'swipe';
      else if (down.on && !busy) { down.mode = 'turn'; turn = null; stay = 0; spinV = 0; drag = { x: e.clientX, t: performance.now() }; body.classList.add('grabbing'); }
      else down.mode = 'none';
    }
    if (down.mode === 'swipe' && Math.abs(dy) > 36) { go(cur - Math.sign(dy)); down.mode = 'none'; }
    if (down.mode === 'turn' && drag) { const now = performance.now(), d = (e.clientX - drag.x) / P[cur].s * 1.05, dt = Math.max(1, now - drag.t); yaw += d; spinV = spinV * .6 + d / dt * .4; drag = { x: e.clientX, t: now }; kick(); }
  });
  const up = () => { if (down && down.mode === 'turn' && drag) { if (performance.now() - drag.t > 80) spinV = 0; spinV = clamp(spinV, -.012, .012); drag = null; kick(); } down = null; body.classList.remove('grabbing'); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);

  const size = () => { lay(); if (glass) glass.resize(W, H, Math.min(devicePixelRatio || 1, 2)); frame.key = ''; kick(); };
  addEventListener('resize', size);
  $('#bottle').addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
  $('#bottle').addEventListener('webglcontextrestored', () => location.reload());
  lay(); if (glass) { glass.resize(W, H, Math.min(devicePixelRatio || 1, 2)); glass.set({ ...P[2], pitch: .10, stage: lightC }); glass.render(1); }
  night.style.opacity = .002; mark(0);
  requestAnimationFrame(() => requestAnimationFrame((now) => { body.classList.remove('wait'); from = -1; cur = 0; dir = 1; yawFrom = calm.matches ? 0 : -.7; busy = true; t0 = last = now; kick(); }));
})();
</script>
</body>
</html>
```
