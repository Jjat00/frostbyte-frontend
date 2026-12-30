import React from "react";
import { NEW_YEAR, timeLeft } from "./conteo";
import { Colon, Digits } from "./RelojDigital";
import { usePolvora } from "./usePolvora";
import "./fin-de-ano.css";

/**
 * Conteo para el 2027, antes del saludo: un reloj digital gigante sobre la
 * pólvora de la portada. En el teléfono va en dos filas para que las cifras
 * salgan grandes. A la medianoche de Colombia el reloj marca 2027 y la
 * pólvora se acelera.
 *
 * Es un <aside> por lo mismo que SaludoNavidad: una <section> más les
 * correría el color a las que siguen.
 */
const NIGHT = ["#05060f", "#18214c", "#7d5716"];
const GOLD = ["#4a2a05", "#d99a26", "#ffd679"];
const two = (n) => String(n).padStart(2, "0");
const amount = (n, one, many) => `${n} ${n === 1 ? one : many}`;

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
  const { days, hours, minutes, seconds, done } = timeLeft(useExactSecond());
  const { liquidCanvas, skyCanvas, stageRef, scene, flat } = usePolvora({ palette: NIGHT, colors: GOLD });

  React.useEffect(() => {
    if (!done) return;
    scene.current.sky?.setPace(0.45);
    scene.current.sky?.celebrate(GOLD);
  }, [done, scene]);

  const beat = seconds % 2 === 0;
  const group = (value, one, many) => (
    <div>
      <Digits text={two(value)} />
      <span className="fa-digital__unidad">{value === 1 ? one : many}</span>
    </div>
  );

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
              {days || hours || minutes
                ? `${amount(days, "día", "días")}, ${amount(hours, "hora", "horas")} y ${amount(minutes, "minuto", "minutos")}`
                : "Menos de un minuto"}
            </p>
            <div className="fa-digital" aria-hidden="true">
              {group(days, "día", "días")}
              <Colon lit={beat} />
              {group(hours, "hora", "horas")}
              <Colon lit={beat} className="fa-digital__puntos--medio" />
              {group(minutes, "minuto", "minutos")}
              <Colon lit={beat} />
              {group(seconds, "segundo", "segundos")}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
