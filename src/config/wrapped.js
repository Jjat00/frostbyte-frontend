/**
 * Interruptor de los avisos del Frostbyte Wrapped en la carta (la píldora del
 * hero y la sección). La página `/wrapped` funciona igual con esto apagado.
 *
 * Antes de encender: recalcular los datos con el año cerrado
 * (`scripts/wrapped-datos.py` y luego `scripts/wrapped-muestras.py`).
 * Para verlos sin encender: `/?wrapped=1`, también en `/mesa/...`. Se recuerda
 * en esa pestaña; `?wrapped=0` lo quita.
 */
const WRAPPED_LIVE = false;
const PREVIEW_KEY = "frostbyte_wrapped_preview";

function preview() {
  try {
    const asked = new URLSearchParams(window.location.search).get("wrapped");
    if (asked === "1") sessionStorage.setItem(PREVIEW_KEY, "1");
    else if (asked === "0") sessionStorage.removeItem(PREVIEW_KEY);
    return sessionStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

export const WRAPPED_ON = WRAPPED_LIVE || preview();
