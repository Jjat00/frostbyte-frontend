import React from "react";
import { mountLiquid } from "@/components/navidad/liquid";
import { isLowEnd, isTouch } from "@/components/navidad/device";
import { mountFireworks } from "./fireworks";

const CONTROLS = "a, button, input, label, [role='button'], .fb-card, .fb-inset";

/**
 * La escena de la portada (fondo líquido y pólvora) para otros bloques de la
 * carta: la música y el conteo. Un toque fuera de los controles lanza un
 * cohete. Se detiene fuera de pantalla, con la pestaña oculta y con
 * movimiento reducido (ahí no hay pólvora).
 *
 * `liquidCanvas` y `skyCanvas` van juntos en un contenedor de fondo;
 * `stageRef`, dentro del <section> o <aside> que recibe los toques. `palette`
 * y `colors` solo se leen al montar: después se cambian por `scene`. `flat`
 * avisa que no hay WebGL.
 */
export function usePolvora({ palette, colors }) {
  const liquidCanvas = React.useRef(null);
  const skyCanvas = React.useRef(null);
  const stageRef = React.useRef(null);
  const scene = React.useRef({ liquid: null, sky: null });
  const initial = React.useRef({ palette, colors });
  const [flat, setFlat] = React.useState(false);

  React.useEffect(() => {
    const area = stageRef.current.closest("section, aside");
    const low = isLowEnd();
    const liquid = mountLiquid({
      canvas: liquidCanvas.current,
      area,
      palette: initial.current.palette,
      still: low,
      scale: low ? 0.33 : isTouch() ? 0.4 : 0.5,
      onLost: () => setFlat(true),
    });
    if (!liquid) setFlat(true);
    const sky = mountFireworks({ canvas: skyCanvas.current, area, stage: stageRef.current, colors: initial.current.colors, light: low });
    scene.current = { liquid, sky };

    let visible = false;
    const sync = () => {
      const halt = !visible || document.hidden;
      liquid?.setPaused(halt);
      sky?.setPaused(halt);
    };
    sync();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    // Se mira el fondo, no el bloque (la cola de canciones puede ser larga) ni
    // el lienzo líquido, que sin WebGL queda oculto y no contaría como visible.
    io.observe(liquidCanvas.current.parentElement);
    document.addEventListener("visibilitychange", sync);

    const onClick = (event) => {
      if (!event.target.closest(CONTROLS)) sky?.launchAt(event.clientX, event.clientY);
    };
    area.addEventListener("click", onClick);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      area.removeEventListener("click", onClick);
      liquid?.destroy();
      sky?.destroy();
      scene.current = { liquid: null, sky: null };
    };
  }, []);

  return { liquidCanvas, skyCanvas, stageRef, scene, flat };
}
