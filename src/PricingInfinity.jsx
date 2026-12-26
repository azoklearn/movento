import { useEffect, useRef } from "react";

const TAU = Math.PI * 2;

// A sheet of glass twisted along a figure eight. All its edges share the same
// spine, including the displacement from the pointer.
function paint(ctx, w, h, time, pointer, tap) {
  const scale = h / 700;
  const span = w * 0.41;
  const radius = h * (w <= 700 ? 0.166 : 0.19);
  const reach = 215 * scale;
  const { x, y, strength } = pointer;
  // A tap sends a short wave through the glass and its reflections.
  const ripple = (px, py) => {
    if (!tap) return 0;
    const age = time - tap.time;
    const distance = Math.hypot(px - tap.x, py - tap.y);
    const d = (distance - age * w) / (reach * 0.44);
    return (1 - age) * Math.exp(-d * d);
  };
  const light = (px, py, size, color) => {
    const glow = ctx.createRadialGradient(px, py, 0, px, py, size);
    glow.addColorStop(0, color);
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(px - size, py - size, size * 2, size * 2);
  };
  ctx.clearRect(-w / 2, -h / 2, w, h);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 1;

  // Rounded tiles catch light as a lens moves across the surface.
  const cell = Math.max(38, Math.min(82, w / 9, 88 * scale));
  const grid = new Path2D();
  const columns = Math.ceil(w / 2 / cell);
  const rows = Math.ceil(h / 2 / cell);
  for (let i = -columns; i < columns; i++) {
    for (let j = -rows; j < rows; j++) {
      const px = (i + 0.5) * cell;
      const py = (j + 0.5) * cell;
      const dx = px - x, dy = py - y;
      const pull = strength * Math.exp(-(dx * dx + dy * dy) / (reach * reach));
      const size = cell * (0.985 - 0.19 * pull - 0.18 * ripple(px, py));
      const left = px - dx * pull * 0.16 - size / 2;
      const top = py - dy * pull * 0.16 - size / 2;
      if (grid.roundRect) grid.roundRect(left, top, size, size, cell * 0.12);
      else grid.rect(left, top, size, size);
    }
  }
  ctx.strokeStyle = "rgba(160,172,255,0.08)";
  ctx.lineWidth = 1;
  ctx.stroke(grid);
  if (strength > 0.01) {
    ctx.globalAlpha = strength;
    const lens = ctx.createRadialGradient(x, y, 0, x, y, reach * 1.4);
    lens.addColorStop(0, "#cbcaff");
    lens.addColorStop(0.35, "#766dfca6");
    lens.addColorStop(1, "transparent");
    ctx.strokeStyle = lens;
    ctx.stroke(grid);
    light(x, y, reach, "#5946e552");
    ctx.globalAlpha = 1;
  }

  const tilt = 0.4 + 0.15 * Math.sin(time * 0.48) + strength * 0.28 * x / span;
  const point = (a) => {
    const u = Math.sin(a);
    const twist = 3 * a + time * 0.7;
    const px = span * u * (1 + 0.03 * Math.sin(twist));
    const py = radius * (Math.sin(2 * a) - u * tilt + 0.12 * Math.cos(twist)) + 0.1 * y * strength;
    const pull = strength * Math.exp(-((px - x) ** 2 + (py - y) ** 2) / reach ** 2);
    const width = scale * (1.15 + 0.24 * strength + 0.5 * pull + 1.35 * ripple(px, py));
    return {
      x: px + (x - px) * pull * 0.48,
      y: py + (y - py) * pull * 0.48,
      dx: width * (30 * Math.cos(twist) + 10 * u),
      dy: width * (46 * Math.sin(twist + 0.7) + 18 * Math.cos(2 * a)),
    };
  };
  const samples = 192;
  const spine = Array.from({ length: samples }, (_, i) => point(i * TAU / samples));

  // Soft pools of reflected colour underneath the glass.
  for (let i = 0; i < samples; i += 12) {
    const p = spine[i];
    light(p.x, p.y, 240 * scale, p.x < 0 ? "#1c55f935" : "#f7298330");
  }

  // A cool reflection along one fold, a warm reflection along the other.
  const tint = ctx.createLinearGradient(-span, radius, span, -radius);
  ["#3165ff", "#81caff", "#5045ff", "#b166ff", "#fd509c", "#ff885b"].forEach((color, i) => tint.addColorStop(i / 5, color));
  ctx.strokeStyle = tint;
  ctx.fillStyle = tint;
  const edge = (offset, direction = 1) => {
    ctx.moveTo(spine[0].x + offset * spine[0].dx, spine[0].y + offset * spine[0].dy);
    for (let i = 1; i < samples; i++) {
      const p = spine[(samples + i * direction) % samples];
      ctx.lineTo(p.x + offset * p.dx, p.y + offset * p.dy);
    }
    ctx.closePath();
  };
  const stroke = (offset, size, alpha) => {
    ctx.beginPath();
    edge(offset);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = size * scale;
    ctx.stroke();
  };
  ctx.lineJoin = "round";
  const bands = [0.41, 0.2, 0.12, 0.066, 0.047, 0.06, 0.1, 0.15, 0.22, 0.37];
  bands.forEach((alpha, i) => {
    ctx.beginPath();
    edge(i / bands.length - 0.5);
    edge((i + 1) / bands.length - 0.5, -1);
    ctx.globalAlpha = alpha;
    ctx.fill();
  });
  for (const side of [-0.5, 0.5]) {
    stroke(side, 12, 0.08);
    stroke(side, 5, 0.18);
    stroke(side, 1.6, 1);
    stroke(side * 0.84, 0.8, 0.45);
    stroke(side * 1.35, 0.9, 0.45);
  }

  // Two travelling highlights, always on opposite sides of the title.
  for (const phase of [0, Math.PI]) {
    const p = point(time * 0.54 + 1.15 + phase);
    const px = p.x + 0.5 * p.dx, py = p.y + 0.5 * p.dy;
    ctx.globalAlpha = 1;
    light(px, py, 180 * scale, p.x < 0 ? "#334be775" : "#fc3b9155");
    light(px, py, 38 * scale, "#c7a6ffa6");
    light(px, py, 7 * scale, "#ffffff");
  }
}

export default function PricingInfinity() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0, y: 0, strength: 0 };
    const target = { ...pointer };
    let w, h, tap;
    let frame = 0, last = 0, time = 0, visible = true;

    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      const elapsed = Math.min(64, now - last);
      // Spend more frames on direct input, cap the ambient drift at ~30 fps.
      const moving = tap || Math.abs(target.x - pointer.x) + Math.abs(target.y - pointer.y) > 1;
      if (elapsed < (moving ? 15 : 32)) return;
      last = now;
      time += elapsed / 1000;
      if (tap && time - tap.time >= 1) tap = null;
      const ease = 1 - Math.exp(-elapsed / 95);
      pointer.x += (target.x - pointer.x) * ease;
      pointer.y += (target.y - pointer.y) * ease;
      pointer.strength += (target.strength - pointer.strength) * (target.strength ? ease : 1 - Math.exp(-elapsed / 320));
      paint(ctx, w, h, time, pointer, tap);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden || !w || !h) return;
      if (reduced.matches) paint(ctx, w, h, 0, { x: 0, y: 0, strength: 0 });
      else frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1400000 / (w * h)));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, canvas.width / 2, canvas.height / 2);
      update();
    };
    const leave = () => { target.strength = 0; };
    const move = (event) => {
      if (!visible || reduced.matches) return;
      const bounds = canvas.getBoundingClientRect();
      if (event.clientY < bounds.top || event.clientY > bounds.bottom ||
          event.clientX < bounds.left || event.clientX > bounds.right) return leave();
      target.x = event.clientX - bounds.left - w / 2;
      target.y = event.clientY - bounds.top - h / 2;
      if (pointer.strength < 0.01) {
        pointer.x = target.x;
        pointer.y = target.y;
      }
      target.strength = 1;
      if (event.type === "pointerdown") {
        tap = { x: target.x, y: target.y, time };
        pointer.strength = 1;
      }
    };
    const release = (event) => { if (event.pointerType !== "mouse") leave(); };
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    const ro = new ResizeObserver(resize);
    io.observe(canvas);
    ro.observe(canvas);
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
    reduced.addEventListener("change", update, options);
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  return <canvas aria-hidden="true" ref={ref} className="pricing-infinity" />;
}
