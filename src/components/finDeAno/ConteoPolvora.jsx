import React from "react";
import { NEW_YEAR, timeLeft, unitsToShow } from "./conteo";
import { Colon, Digits } from "./RelojDigital";
import { usePolvora } from "./usePolvora";
import "./fin-de-ano.css";

/**
 * Conteo para el 2027, antes del saludo: un reloj digital gigante sobre la
 * pólvora de la portada. Muestra solo las unidades que faltan, siempre
 * centradas, y en el teléfono va en dos filas para que salgan grandes. A la medianoche de Colombia el reloj marca 2027 y la
 * pólvora se acelera.
 *
 * Es un <aside> por lo mismo que SaludoNavidad: una <section> más les
 * correría el color a las que siguen.
 */
const NIGHT = ["#05060f", "#18214c", "#7d5716"];
const GOLD = ["#4a2a05", "#d99a26", "#ffd679"];
const two = (n) => String(n).padStart(2, "0");
const spoken = new Intl.ListFormat("es", { type: "conjunction" });

/**
 * La hora, renovada justo al cambiar cada segundo. El reloj compartido de
 * useCountdown late desde que se abre la página, así que el 2027 podía llegar
 * hasta un segundo tarde. Pasada la medianoche ya no hay nada que contar.
 */
function useExactSecond() {
  const [now, setNow] = React.useState(Date.now);
  React.useEffect(() => {
    let timer = 0;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current < NEW_YEAR) timer = setTimeout(tick, 1005 - (current % 1000));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);
  return now;
}

export default function ConteoPolvora() {
  const left = timeLeft(useExactSecond());
  const { done } = left;
  const units = unitsToShow(left);
  const { liquidCanvas, skyCanvas, stageRef, scene, flat } = usePolvora({ palette: NIGHT, colors: GOLD });

  React.useEffect(() => {
    if (!done) return;
    scene.current.sky?.setPace(0.45);
    scene.current.sky?.celebrate(GOLD);
  }, [done, scene]);

  const beat = left.seconds % 2 === 0;

  return (
    <aside id="conteo" className="fa-conteo" aria-labelledby="fa-conteo-titulo">
      <div className={`fa-conteo__fondo${flat ? " fa-conteo__fondo--plano" : ""}`} aria-hidden="true">
        <canvas ref={liquidCanvas} />
        <canvas ref={skyCanvas} />
      </div>
      <div ref={stageRef} className="fa-conteo__cielo" aria-hidden="true" />
      <div className="fa-conteo__caja">
        <h2 id="fa-conteo-titulo" className="fa-conteo__titulo">
          {done ? "¡Llegó el año nuevo!" : "Para el 2027 faltan"}
        </h2>
        {done ? (
          <>
            <p className="sr-only">2027</p>
            <div className="fa-digital fa-digital--ano" aria-hidden="true">
              <Digits text="2027" />
            </div>
          </>
        ) : (
          <>
            {/* Al lector de pantalla no se le cantan los segundos. */}
            <p role="timer" className="sr-only">
              {units.length > 1
                ? spoken.format(units.slice(0, -1).map(({ value, name }) => `${value} ${name}`))
                : "Menos de un minuto"}
            </p>
            <div className={`fa-digital fa-digital--${units.length}`} aria-hidden="true">
              {units.map(({ key, value, name }, i) => (
                <React.Fragment key={key}>
                  {i > 0 && <Colon lit={beat} />}
                  <div className="fa-digital__grupo">
                    <Digits text={two(value)} />
                    <span className="fa-digital__unidad">{name}</span>
                  </div>
                </React.Fragment>
              ))}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
