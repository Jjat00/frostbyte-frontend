import { useEffect, useState } from 'react';

/**
 * Alto que tapa el teclado del celular y alto que queda libre. El teclado no
 * encoge la página, así que sin esto taparía los botones de abajo.
 */
export const useTeclado = (open) => {
  const [teclado, setTeclado] = useState(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return undefined;
    const medir = () => {
      const tapado = document.documentElement.clientHeight - vv.height - vv.offsetTop;
      // Con zoom de pellizco el área visible también se encoge, pero no es el teclado
      setTeclado(vv.scale < 1.05 && tapado > 80 ? { tapado, libre: vv.height } : null);
    };
    medir();
    vv.addEventListener('resize', medir);
    vv.addEventListener('scroll', medir);
    return () => {
      vv.removeEventListener('resize', medir);
      vv.removeEventListener('scroll', medir);
      setTeclado(null);
    };
  }, [open]);
  return teclado;
};
