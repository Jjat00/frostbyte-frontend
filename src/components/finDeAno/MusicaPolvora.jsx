import React from "react";
import { coverPalette } from "./coverPalette";
import { mixHex } from "./fireworks";
import { usePolvora } from "./usePolvora";

/**
 * Sección de música en fin de año: la misma escena de la portada. Fondo
 * líquido y pólvora, la palabra gigante y, en el lugar del vaso, la carátula
 * de lo que suena en el local, que además pone el color. Sin música queda la
 * palabra sola, en oro, y los cohetes salen más espaciados.
 *
 * Va dentro de la <section>, como primer hijo.
 */
const WAITING = ["#4a2a05", "#d99a26", "#ffd679"];
// Más vivo que en la portada: una carátula rara vez trae tanto color como un vaso.
const glow = ([dark, mid]) => ["#05060f", mixHex(dark, "#05060f", 0.2), mixHex(mid, "#05060f", 0.12)];

export default function MusicaPolvora({ isPlaying = false, trackKey = "", cover = null }) {
  const { liquidCanvas, skyCanvas, stageRef, scene, flat } = usePolvora({ palette: glow(WAITING), colors: WAITING });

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
  }, [art, trackKey, playing, scene]);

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
