/**
 * Sonido del Wrapped: una música de fondo original que se repite, y en las
 * historias de canciones, el fragmento oficial de esa canción (Apple Music).
 *
 * Los navegadores no dejan sonar nada hasta que la persona toca la pantalla:
 * por eso todo arranca en `despertar`, que se llama desde un gesto. Si un
 * fragmento no carga, se queda el fondo.
 */
const FONDO = "/audio/wrapped-fondo.mp3";
// 16 compases a 92 bpm. El archivo trae medio segundo de más: el bucle va por
// dentro para no oír el silencio que el mp3 agrega en las puntas.
const BUCLE = (16 * 4 * 60) / 92;
const ENTRADA = 0.2;
const CRUCE = 0.7; // segundos
const VOLUMEN_FONDO = 0.5;
const VOLUMEN_CANCION = 0.8;

export function crearSonido() {
  let ctx = null;
  let maestro;
  let fondo;
  let actual = null; // { url, fuente, ganancia }
  let deseada = null;
  let callado = false;
  let detenido = false;
  let vivo = true;
  const buffers = new Map();
  const saliendo = new Set(); // canciones a medio desvanecer

  const cargar = (url) => {
    if (!buffers.has(url)) {
      const carga = fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`audio ${r.status}`))))
        .then((datos) => new Promise((ok, mal) => { ctx.decodeAudioData(datos, ok, mal); }));
      carga.catch(() => buffers.delete(url)); // que se pueda reintentar
      buffers.set(url, carga);
    }
    return buffers.get(url);
  };

  const llevar = (ganancia, valor, segundos = CRUCE) => {
    const ahora = ctx.currentTime;
    ganancia.gain.cancelScheduledValues(ahora);
    ganancia.gain.setValueAtTime(ganancia.gain.value, ahora);
    ganancia.gain.linearRampToValueAtTime(valor, ahora + segundos);
  };

  const soltarCancion = () => {
    if (!actual) return;
    const vieja = actual;
    actual = null;
    saliendo.add(vieja);
    vieja.fuente.onended = () => saliendo.delete(vieja);
    llevar(vieja.ganancia, 0);
    vieja.fuente.stop(ctx.currentTime + CRUCE + 0.05);
  };

  const actualizar = async () => {
    if (!ctx || callado) return;
    const url = deseada;
    if (actual?.url === url) return;
    soltarCancion();
    llevar(fondo, VOLUMEN_FONDO);
    if (!url) return;
    try {
      const buffer = await cargar(url);
      // Mientras cargaba pudo cambiar de historia, silenciar o salir.
      if (!vivo || callado || deseada !== url || actual) return;
      const fuente = ctx.createBufferSource();
      const ganancia = ctx.createGain();
      fuente.buffer = buffer;
      ganancia.gain.value = 0;
      fuente.connect(ganancia).connect(maestro);
      const esta = { url, fuente, ganancia };
      fuente.onended = () => {
        if (actual !== esta) return;
        actual = null; // se acabó el fragmento y sigue en la historia
        llevar(fondo, VOLUMEN_FONDO);
      };
      fuente.start();
      actual = esta;
      llevar(ganancia, VOLUMEN_CANCION);
      llevar(fondo, 0);
    } catch {
      // Sin fragmento: ya está sonando el fondo.
    }
  };

  const ponerFondo = async () => {
    try {
      const buffer = await cargar(FONDO);
      if (!vivo) return;
      const fuente = ctx.createBufferSource();
      fuente.buffer = buffer;
      fuente.loop = true;
      fuente.loopStart = ENTRADA;
      fuente.loopEnd = ENTRADA + BUCLE;
      fuente.connect(fondo);
      fuente.start(0, ENTRADA);
    } catch {
      // Sin fondo el Wrapped se ve igual.
    }
  };

  const reanudar = () => {
    if (!ctx || ctx.state === "closed") return;
    if (detenido || callado) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  };

  return {
    /** Llamar desde un toque o una tecla. */
    despertar() {
      if (!vivo || callado) return;
      if (!ctx) {
        const Contexto = window.AudioContext || window.webkitAudioContext;
        if (!Contexto) return;
        ctx = new Contexto();
        maestro = ctx.createGain();
        maestro.connect(ctx.destination);
        fondo = ctx.createGain();
        fondo.gain.value = 0;
        fondo.connect(maestro);
        ponerFondo();
        actualizar();
      }
      if (ctx.state !== "running") reanudar();
    },
    /** `url` del fragmento de esta historia, o nada para el fondo. */
    poner(url, siguiente) {
      deseada = url || null;
      actualizar();
      if (ctx && !callado && siguiente) cargar(siguiente).catch(() => {});
    },
    detener(si) {
      detenido = si;
      reanudar();
    },
    silenciar(si) {
      callado = si;
      // Al volver, que no se asome la canción de una historia anterior.
      if (!si) {
        if (actual && actual.url !== deseada) {
          saliendo.add(actual);
          actual = null;
        }
        saliendo.forEach(({ ganancia, fuente }) => {
          ganancia.disconnect();
          fuente.stop();
        });
        saliendo.clear();
      }
      reanudar();
      if (!si) actualizar();
    },
    destruir() {
      vivo = false;
      ctx?.close().catch(() => {});
    },
  };
}
