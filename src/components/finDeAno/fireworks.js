/**
 * Pólvora para el hero de fin de año (opción 2 del laboratorio
 * `/fin-de-ano-lab/`): cohetes que suben y estallan con los tonos del
 * producto que está en la portada.
 *
 * Un lienzo 2D del alto de la pantalla, detrás de la palabra y del vaso. Se
 * detiene con setPaused() igual que el fondo líquido. En gama baja no hay
 * lanzamientos solos, solo al cambiar de producto o al tocar, con la mitad de
 * chispas; y mientras no hay nada en el aire no se pinta. Con movimiento
 * reducido no sale ninguno, tampoco si lo activan con la carta abierta.
 */
const TAU = Math.PI * 2;
const GOLD = "#ffd679";
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Color `a` mezclado con `b` (hex de seis dígitos); `k` de 0 a 1. */
export const mixHex = (a, b, k) =>
  `#${[1, 3, 5]
    .map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0"))
    .join("")}`;

/** Los tonos del producto llevados a la noche, para el fondo líquido. */
export const nightPalette = ([dark, mid]) => ["#05060f", mixHex(dark, "#05060f", 0.45), mixHex(mid, "#05060f", 0.4)];

export function mountFireworks({ canvas, area, stage, colors, light = false }) {
  const g = canvas.getContext("2d");
  if (!g) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, light ? 1 : 1.5);
  let palette = colors;
  let W = 1;
  let H = 1;
  let box = { x: 0, y: 0, w: 1, h: 1 };
  let raf = 0;
  let last = 0;
  let next = 0.2;
  let paused = false;
  let pace = 1;
  let pending = false;
  // Tope de lo que hay en el aire, por si tocan muchas veces seguidas.
  const maxSparks = light ? 184 : 760;
  const maxRockets = light ? 3 : 10;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const rockets = [];
  const sparks = [];
  const flashes = [];

  const measure = () => {
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    const w = Math.round(W * dpr);
    const h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const a = area.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    box = { x: s.left - a.left, y: s.top - a.top, w: s.width, h: s.height };
  };

  const boom = (x, y) => {
    const tones = [palette[1], palette[2], "#fff6e2", GOLD];
    const main = pick(tones);
    const ring = Math.random() < 0.35;
    const speed = clamp(W * 0.85, 330, 620) * rand(0.8, 1.1);
    const n = light ? 46 : 104;
    flashes.push({ x, y, life: 1, r: speed * 0.62, c: main });
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU + rand(-0.05, 0.05);
      const v = speed * (ring ? rand(0.9, 1) : Math.sqrt(Math.random()) * 1.05);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: rand(0.36, 0.62), c: Math.random() < 0.7 ? main : pick(tones), w: rand(1.3, 3) });
    }
    if (sparks.length > maxSparks) sparks.splice(0, sparks.length - maxSparks);
  };

  const draw = (dt) => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    g.lineCap = "round";
    for (let i = rockets.length - 1; i >= 0; i -= 1) {
      const r = rockets[i];
      r.t += dt / r.d;
      const k = 1 - (1 - Math.min(1, r.t)) ** 2;
      const x = r.x + (r.tx - r.x) * k;
      const y = r.y + (r.ty - r.y) * k;
      g.strokeStyle = GOLD;
      g.globalAlpha = 0.85;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - (r.tx - r.x) * 0.05, y + 34 * (1 - k) + 5);
      g.stroke();
      if (r.t >= 1) {
        rockets.splice(i, 1);
        boom(r.tx, r.ty);
      }
    }
    for (let i = flashes.length - 1; i >= 0; i -= 1) {
      const f = flashes[i];
      f.life -= dt * 1.5;
      if (f.life <= 0) {
        flashes.splice(i, 1);
        continue;
      }
      const glow = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      glow.addColorStop(0, f.c);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = f.life * 0.6;
      g.fillStyle = glow;
      g.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    const drag = Math.exp(-1.7 * dt);
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.life -= dt * s.fade;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      s.vx *= drag;
      s.vy = s.vy * drag + 62 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      // Al final titilan antes de apagarse.
      g.globalAlpha = s.life > 0.35 ? 1 : (s.life / 0.35) * (Math.random() < 0.35 ? 0.35 : 1);
      g.strokeStyle = s.c;
      g.lineWidth = s.w;
      g.beginPath();
      g.moveTo(s.x - s.vx * 0.11, s.y - s.vy * 0.11);
      g.lineTo(s.x, s.y);
      g.stroke();
    }
    g.globalAlpha = 1;
  };

  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (!light) {
      next -= dt;
      if (next <= 0) {
        shot();
        next = rand(0.45, 1.05) * pace;
      }
    }
    draw(dt);
    if (!light || rockets.length || sparks.length || flashes.length) wake();
    else last = 0;
  };
  function wake() {
    if (!paused && !calm.matches && !raf) raf = requestAnimationFrame(frame);
  }
  function launch(x, y) {
    if (paused || calm.matches || rockets.length >= maxRockets) return;
    rockets.push({ x: x + rand(-30, 30), y: box.y + box.h, tx: x, ty: y, t: 0, d: rand(0.55, 0.8) });
    wake();
  }
  // Los que salen solos estallan a los lados, para no tapar el vaso.
  function shot() {
    const side = Math.random() < 0.5 ? rand(0.08, 0.34) : rand(0.66, 0.92);
    launch(box.x + box.w * side, box.y + box.h * rand(-0.06, 0.4));
  }

  const onCalm = () => {
    if (calm.matches) {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      rockets.length = 0;
      sparks.length = 0;
      flashes.length = 0;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
    } else wake();
  };
  calm.addEventListener?.("change", onCalm);

  function salvo() {
    for (let i = 0; i < (light ? 1 : 3); i += 1) shot();
  }

  const ro = new ResizeObserver(measure);
  ro.observe(area);
  measure();
  wake();

  return {
    /** Tonos del producto nuevo y una salva de tres. */
    celebrate(tones) {
      palette = tones;
      // Detenida, la salva espera a que la escena se vea.
      pending = paused;
      if (!paused) salvo();
    },
    /** Cuánto se espacian los que salen solos: 1 normal, más es más calma. */
    setPace(value) {
      pace = value;
    },
    /** Lanza uno hacia el punto tocado (coordenadas de la ventana). */
    launchAt(clientX, clientY) {
      const a = area.getBoundingClientRect();
      launch(clientX - a.left, clientY - a.top);
    },
    setPaused(value) {
      paused = value;
      last = 0;
      if (paused) {
        cancelAnimationFrame(raf);
        raf = 0;
        return;
      }
      if (pending) salvo();
      pending = false;
      wake();
    },
    destroy() {
      cancelAnimationFrame(raf);
      paused = true;
      ro.disconnect();
      calm.removeEventListener?.("change", onCalm);
    },
  };
}
