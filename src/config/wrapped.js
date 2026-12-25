/**
 * Interruptor de los avisos del Frostbyte Wrapped en la carta (la píldora del
 * hero y la sección). La página `/wrapped` funciona igual con esto apagado.
 *
 * Al cerrar el año: recalcular los datos con el año cerrado
 * (`scripts/wrapped-datos.py` y luego `scripts/wrapped-muestras.py`).
 * Con esto apagado se ven en: `/?wrapped=1`, también en `/mesa/...`. Se recuerda
 * en esa pestaña; `?wrapped=0` lo quita.
 */
const WRAPPED_LIVE = true;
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
