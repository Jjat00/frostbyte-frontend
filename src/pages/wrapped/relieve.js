/**
 * El fondo del Wrapped: curvas de nivel iridiscentes sobre negro, con grano.
 *
 * Un solo shader dibuja cinco relieves y pasa de uno a otro mezclándolos. Cada
 * relieve da una altura y una máscara; la altura se pinta por franjas, como un
 * mapa topográfico, con los cuatro tonos de la paleta de la historia.
 */

export const RELIEVES = { flujo: 0, disco: 1, eco: 2, bordes: 3, rayos: 4 };

/** De la franja más oscura a la más clara. El negro lo pone la máscara. */
export const PALETAS = {
  aurora: ["#3b0a5c", "#ff2fa8", "#8f7bff", "#6ff2ff"],
  hielo: ["#17245f", "#4d5dff", "#8fb4ff", "#dcfbff"],
  biche: ["#1f4a12", "#7fd12e", "#5fe0c0", "#fbffb0"],
  tusa: ["#4a0d1c", "#ff5a5f", "#a98bff", "#ffd9a0"],
};

const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

export const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime, uMix, uPulse;
uniform float uModeA, uModeB;
uniform vec3 uA0, uA1, uA2, uA3, uB0, uB1, uB2, uB3;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float soft(vec2 p){ return noise(p) * .68 + noise(p * 2.03 + 7.1) * .32; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// x: altura (franjas), y: máscara (cuánto se ve)
vec2 relief(float mode, vec2 p, float t){
  if (mode < .5) {
    vec2 q = rot(.62) * p * vec2(.62, 1.75);
    q += .55 * vec2(soft(q * .9 + t * .05), soft(q * .9 + 9. - t * .04));
    float h = soft(q * 1.15 + vec2(t * .045, -t * .03));
    return vec2(h * 2.7 + t * .03, smoothstep(.16, .42, h));
  }
  if (mode < 1.5) {
    vec2 q = rot(-.72) * p * vec2(1.55, .88);
    float d = length(q) + .2 * (soft(p * 2.1 + t * .09) - .5);
    return vec2(d * 2.5 - t * .11, smoothstep(1.12, .74, d) * smoothstep(.02, .26, d));
  }
  if (mode < 2.5) {
    vec2 q = p - vec2(0., 1.18);
    float r = length(q * vec2(.92, 1.)) + .07 * (soft(p * 2.6 - t * .1) - .5);
    float a = atan(q.x, -q.y);
    float w = smoothstep(.78, .12, abs(a) + .14 * soft(vec2(r * 5., t * .2)));
    return vec2(r * 3.1 - t * .16, w * smoothstep(.3, 1.1, r) * smoothstep(2.35, 1.7, r));
  }
  if (mode < 3.5) {
    vec2 q = p * vec2(.75, 1.25);
    q.y += .32 * soft(vec2(p.x * 1.1 + t * .06, t * .05)) * sign(p.y);
    float h = soft(q * 1.3 + vec2(t * .06, 0.));
    return vec2(h * 1.5 + abs(p.y) * 1.5 - t * .06, smoothstep(.5, 1.02, abs(p.y) + .22 * (h - .5)));
  }
  float r = length(p), a = atan(p.y, p.x);
  float n = noise(vec2(cos(a), sin(a)) * 7. + vec2(0., r * .5 - t * .5));
  float s = smoothstep(.46, .74, n);
  return vec2(r * .8 + n * .9 - t * .2, s * smoothstep(.22, 1.05, r));
}

vec3 paint(vec2 hm, vec3 c0, vec3 c1, vec3 c2, vec3 c3){
  // La máscara baja la altura del color: al apagarse cruza por los tonos
  // oscuros de la paleta, no por gris.
  float m = clamp(hm.y, 0., 1.);
  float k = (.5 - .5 * cos(hm.x * 6.2832)) * m;
  vec3 c = mix(vec3(.03), c0, smoothstep(.0, .26, k));
  c = mix(c, c1, smoothstep(.2, .52, k));
  c = mix(c, c2, smoothstep(.5, .78, k));
  return mix(c, c3, smoothstep(.8, 1., k));
}

void main(){
  vec2 p = (gl_FragCoord.xy * 2. - uRes) / uRes.y;
  // En el teléfono la mitad del ancho mide cerca de .46: se abre un poco.
  if (uRes.x < uRes.y) p *= 1.12;
  p *= 1. - uPulse * .05;
  float t = uTime;
  vec3 col;
  if (uMix <= 0.) col = paint(relief(uModeA, p, t), uA0, uA1, uA2, uA3);
  else if (uMix >= 1.) col = paint(relief(uModeB, p, t), uB0, uB1, uB2, uB3);
  else {
    vec2 a = relief(uModeA, p, t), b = relief(uModeB, p, t);
    float m = smoothstep(0., 1., uMix);
    vec2 h = vec2(mix(a.x, b.x, m), mix(a.y, b.y, m));
    col = paint(h, mix(uA0, uB0, m), mix(uA1, uB1, m), mix(uA2, uB2, m), mix(uA3, uB3, m));
  }
  col *= 1. + uPulse * .25;
  col += (hash(gl_FragCoord.xy + fract(t) * 61.) - .5) * .085;
  gl_FragColor = vec4(col, 1.);
}`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const NAMES = ["uRes", "uTime", "uMix", "uPulse", "uModeA", "uModeB", "uA0", "uA1", "uA2", "uA3", "uB0", "uB1", "uB2", "uB3"];
const MIX_SECONDS = 0.9;

/**
 * Monta el fondo en `canvas`. Devuelve null si no hay WebGL.
 * `still`: un solo fotograma por historia, sin animar.
 */
export function montarRelieve(canvas, { escena, still = false, scale = 0.6 }) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;

  const compile = (type, src) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const attr = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(NAMES.map((name) => [name, gl.getUniformLocation(program, name)]));

  let from = escena;
  let to = escena;
  let mix = 1;
  let pulse = 0;
  let time = 20;
  let last = 0;
  let frame = 0;
  let paused = false;
  let lost = false;

  const draw = (width = canvas.width, height = canvas.height) => {
    if (lost) return;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(u.uRes, width, height);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uMix, mix);
    gl.uniform1f(u.uPulse, pulse);
    gl.uniform1f(u.uModeA, RELIEVES[from.relieve]);
    gl.uniform1f(u.uModeB, RELIEVES[to.relieve]);
    PALETAS[from.paleta].forEach((hex, i) => gl.uniform3fv(u[`uA${i}`], rgb(hex)));
    PALETAS[to.paleta].forEach((hex, i) => gl.uniform3fv(u[`uB${i}`], rgb(hex)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt * (1 + pulse * 5);
    mix = Math.min(1, mix + dt / MIX_SECONDS);
    pulse = Math.max(0, pulse - dt * 1.6);
    draw();
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    if (still || paused || lost) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2) * scale;
    canvas.width = Math.max(2, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(2, Math.round(canvas.clientHeight * ratio));
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const onLost = (event) => {
    event.preventDefault();
    lost = true;
    sync();
    canvas.style.visibility = "hidden";
  };
  canvas.addEventListener("webglcontextlost", onLost);
  resize();
  sync();

  return {
    ir(next) {
      from = to;
      to = next;
      mix = still ? 1 : 0;
      pulse = still ? 0 : 1;
      if (still) draw();
    },
    pausar(value) {
      paused = value;
      sync();
    },
    /** El relieve de ahora en un lienzo aparte, para la imagen de compartir. */
    foto(width, height) {
      if (lost) return null;
      const copy = document.createElement("canvas");
      copy.width = width;
      copy.height = height;
      const before = [canvas.width, canvas.height];
      canvas.width = width;
      canvas.height = height;
      mix = 1;
      draw();
      // En el mismo turno: el búfer de WebGL se borra después.
      copy.getContext("2d").drawImage(canvas, 0, 0);
      [canvas.width, canvas.height] = before;
      draw();
      return copy;
    },
    destruir() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
    },
  };
}
