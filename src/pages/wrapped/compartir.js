/** Arma la imagen 1080 × 1920 de una historia y la comparte (o la descarga). */

const W = 1080;
const H = 1920;
const M = 96;
const FUENTE = '"Archivo Ancha", system-ui, sans-serif';

const cargar = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null); // sin foto, la tarjeta sale igual
    img.src = src;
  });

function lineas(ctx, texto, ancho) {
  const salida = [];
  let linea = "";
  for (const palabra of texto.split(" ")) {
    const prueba = linea ? `${linea} ${palabra}` : palabra;
    if (linea && ctx.measureText(prueba).width > ancho) {
      salida.push(linea);
      linea = palabra;
    } else linea = prueba;
  }
  return [...salida, linea];
}

/** El tamaño más grande con el que el texto cabe en `maxLineas`. */
function ajustar(ctx, texto, peso, desde, maxLineas) {
  for (let size = desde; size > 40; size -= 4) {
    ctx.font = `${peso} ${size}px ${FUENTE}`;
    const partes = lineas(ctx, texto, W - M * 2);
    if (partes.length <= maxLineas && partes.every((p) => ctx.measureText(p).width <= W - M * 2)) return { size, partes };
  }
  return { size: 40, partes: [texto] };
}

async function dibujar({ tarjeta, fondo, color }) {
  await Promise.all([500, 900].map((peso) => document.fonts.load(`${peso} 40px "Archivo Ancha"`))).catch(() => {});
  const foto = tarjeta.imagen ? await cargar(tarjeta.imagen) : null;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#080808";
  ctx.fillRect(0, 0, W, H);
  if (fondo) ctx.drawImage(fondo, 0, 0, W, H);

  // El texto siempre va abajo sobre negro: se lee con cualquier relieve.
  const velo = ctx.createLinearGradient(0, H * 0.34, 0, H * 0.62);
  velo.addColorStop(0, "rgba(8,8,8,0)");
  velo.addColorStop(1, "rgba(8,8,8,0.94)");
  ctx.fillStyle = velo;
  ctx.fillRect(0, H * 0.34, W, H);

  if (foto) {
    const alto = 760;
    const k = Math.min(alto / foto.height, 760 / foto.width);
    ctx.drawImage(foto, (W - foto.width * k) / 2, 230 + (alto - foto.height * k) / 2, foto.width * k, foto.height * k);
  }

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  // De abajo hacia arriba: así el bloque queda pegado al pie sin medirlo antes.
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 38px ${FUENTE}`;
  ctx.fillText("Frostbyte Wrapped 2026", M, H - 150);
  ctx.font = `500 32px ${FUENTE}`;
  ctx.fillText("frostbyte.com.co/wrapped", M, H - 100);

  let y = H - 290;
  if (tarjeta.lista) {
    ctx.font = `900 46px ${FUENTE}`;
    const desde = tarjeta.desde === undefined ? 1 : tarjeta.desde;
    [...tarjeta.lista].reverse().forEach((texto, i) => {
      const puesto = desde === null ? "" : `${desde + tarjeta.lista.length - 1 - i}  `;
      ctx.fillText(`${puesto}${texto}`, M, y, W - M * 2);
      y -= 70;
    });
    y -= 20;
  }
  if (tarjeta.detalle) {
    ctx.font = `500 44px ${FUENTE}`;
    lineas(ctx, tarjeta.detalle, W - M * 2).reverse().forEach((linea) => {
      ctx.fillText(linea, M, y);
      y -= 58;
    });
    y -= 22;
  }
  ctx.fillStyle = color;
  const grande = ajustar(ctx, tarjeta.grande, 900, 190, 2);
  ctx.font = `900 ${grande.size}px ${FUENTE}`;
  [...grande.partes].reverse().forEach((linea) => {
    ctx.fillText(linea, M, y);
    y -= grande.size * 0.98;
  });
  ctx.fillStyle = "#ffffff";
  ctx.font = `500 44px ${FUENTE}`;
  ctx.fillText(tarjeta.ojo, M, y - 6, W - M * 2);
  return canvas;
}

export async function compartir({ id, tarjeta, fondo, color }) {
  const canvas = await dibujar({ tarjeta, fondo, color });
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No se pudo armar la imagen");
  const file = new File([blob], `frostbyte-wrapped-2026-${id}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error.name === "AbortError") return; // cerró el menú
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
