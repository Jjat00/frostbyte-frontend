import React from "react";
import { mountLiquid } from "@/components/navidad/liquid";
import { isLowEnd, isTouch } from "@/components/navidad/device";
import { coverPalette } from "./coverPalette";
import { mixHex, mountFireworks } from "./fireworks";

/**
 * Sección de música en fin de año: la misma escena de la portada. Fondo
 * líquido y pólvora, la palabra gigante y, en el lugar del vaso, la carátula
 * de lo que suena en el local, que además pone el color. Sin música queda la
 * palabra sola, en oro, y los cohetes salen más espaciados.
 *
 * Va dentro de la <section>, como primer hijo. Un toque fuera de los
 * controles lanza un cohete. Se detiene fuera de pantalla, con la pestaña
 * oculta y con movimiento reducido (ahí no hay pólvora).
 */
const WAITING = ["#4a2a05", "#d99a26", "#ffd679"];
// Más vivo que en la portada: una carátula rara vez trae tanto color como un vaso.
const glow = ([dark, mid]) => ["#05060f", mixHex(dark, "#05060f", 0.2), mixHex(mid, "#05060f", 0.12)];
const CONTROLS = "a, button, input, label, [role='button'], .fb-card, .fb-inset";

export default function MusicaPolvora({ isPlaying = false, trackKey = "", cover = null }) {
  const liquidCanvas = React.useRef(null);
  const skyCanvas = React.useRef(null);
  const stageRef = React.useRef(null);
  const scene = React.useRef({ liquid: null, sky: null });
  const [flat, setFlat] = React.useState(false);

  React.useEffect(() => {
    const section = stageRef.current.closest("section");
    const low = isLowEnd();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const liquid = mountLiquid({
      canvas: liquidCanvas.current,
      area: section,
      palette: glow(WAITING),
      still: reduced || low,
      scale: low ? 0.33 : isTouch() ? 0.4 : 0.5,
      onLost: () => setFlat(true),
    });
    if (!liquid) setFlat(true);
    const sky = reduced
      ? null
      : mountFireworks({ canvas: skyCanvas.current, area: section, stage: stageRef.current, colors: WAITING, light: low });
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
    // Lo que se mira es la escena, no la sección: la cola puede ser larga.
    io.observe(liquidCanvas.current);
    document.addEventListener("visibilitychange", sync);

    const onClick = (event) => {
      if (!event.target.closest(CONTROLS)) sky?.launchAt(event.clientX, event.clientY);
    };
    section.addEventListener("click", onClick);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      section.removeEventListener("click", onClick);
      liquid?.destroy();
      sky?.destroy();
      scene.current = { liquid: null, sky: null };
    };
  }, []);

  const playing = isPlaying && Boolean(trackKey);
  const art = playing ? cover : null;
  React.useEffect(() => {
    let stale = false;
    coverPalette(art).then((tones) => {
      if (stale) return;
      const next = tones ?? WAITING;
      scene.current.liquid?.setPalette(glow(next));
      scene.current.sky?.setPace(playing ? 1 : 2.6);
      scene.current.sky?.celebrate(next);
    });
    return () => {
      stale = true;
    };
  }, [art, trackKey, playing]);

  return (
    <>
      <div className={`fa-musica__fondo${flat ? " fa-musica__fondo--plano" : ""}`} aria-hidden="true">
        <canvas ref={liquidCanvas} />
        <canvas ref={skyCanvas} />
      </div>
      <div ref={stageRef} className="fa-musica__escena" aria-hidden="true">
        <p className="fa-musica__palabra">{playing ? "Suena" : "Canta"}</p>
        {art && <img key={art} className="fa-musica__caratula" src={art} alt="" decoding="async" />}
      </div>
    </>
  );
}
