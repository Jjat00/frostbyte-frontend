/**
 * Los tres tonos (oscuro, medio, claro) de una carátula, para pintar la
 * sección de música con el color de lo que está sonando, igual que la portada
 * toma el del producto. Spotify y YouTube sirven sus carátulas con CORS.
 * Resuelve null si la imagen no carga, no se deja leer o es gris.
 */
const SIDE = 24;
const BINS = 18;

const toHex = (h, s, l) => {
  const a = s * Math.min(l, 1 - l);
  const channel = (n) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
};

/** Tonos a partir de los píxeles RGBA; exportada aparte para probarla. */
export function tonesFrom(data) {
  const bins = Array.from({ length: BINS }, () => ({ weight: 0, x: 0, y: 0, s: 0 }));
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
    const max = Math.max(r, g, b);
    const chroma = max - Math.min(r, g, b);
    if (chroma < 0.12) continue;
    let h = max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
    h /= 6;
    const bin = bins[Math.min(BINS - 1, Math.floor(h * BINS))];
    bin.weight += chroma;
    bin.x += Math.cos(h * Math.PI * 2) * chroma;
    bin.y += Math.sin(h * Math.PI * 2) * chroma;
    bin.s += (chroma / max) * chroma;
    total += chroma;
  }
  if (total < (data.length / 4) * 0.03) return null;
  const top = bins.reduce((best, bin) => (bin.weight > best.weight ? bin : best));
  const hue = (Math.atan2(top.y, top.x) / (Math.PI * 2) + 1) % 1;
  const sat = Math.min(0.88, Math.max(0.55, top.s / top.weight));
  return [toHex(hue, sat, 0.24), toHex(hue, sat, 0.47), toHex(hue, sat, 0.74)];
}

export function coverPalette(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onerror = () => resolve(null);
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = SIDE;
        canvas.height = SIDE;
        const g = canvas.getContext("2d", { willReadFrequently: true });
        g.drawImage(image, 0, 0, SIDE, SIDE);
        resolve(tonesFrom(g.getImageData(0, 0, SIDE, SIDE).data));
      } catch {
        resolve(null);
      }
    };
    image.src = src;
  });
}
