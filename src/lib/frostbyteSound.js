/**
 * El sonido propio de Frostbyte, para cuando la app está abierta.
 *
 * Con la app cerrada suena lo que decida el celular: la web no permite elegir
 * el sonido de una notificación.
 */
export const SOUND_URL = '/sonidos/frostbyte.mp3';

let context = null;
let bufferPromise = null;

function getContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!context && AudioContextClass) context = new AudioContextClass();
  return context;
}

/** El navegador solo deja sonar después de un toque: se prepara con el primero. */
export function unlockSoundOnTouch() {
  const unlock = () => {
    getContext()?.resume().catch(() => {});
  };
  window.addEventListener('pointerup', unlock);
  return () => window.removeEventListener('pointerup', unlock);
}

export async function playFrostbyteSound() {
  const audio = getContext();
  if (!audio) return;
  try {
    // Sin esperar: antes del primer toque esta promesa no termina nunca.
    audio.resume().catch(() => {});
    bufferPromise ??= fetch(SOUND_URL)
      .then((response) => response.arrayBuffer())
      .then((bytes) => audio.decodeAudioData(bytes));
    const buffer = await bufferPromise;
    if (audio.state !== 'running') return;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.start();
  } catch {
    bufferPromise = null; // Sin conexión: se vuelve a intentar la próxima vez.
  }
}
