import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Play } from "lucide-react";
import { WRAPPED_ON } from "@/config/wrapped";
import "./wrapped-aviso.css";

/**
 * Avisos del Frostbyte Wrapped en la carta: la píldora del hero y la sección.
 * Se encienden juntos en `config/wrapped.js`. El relieve va como imagen fija:
 * el hero ya tiene su propio WebGL y dos a la vez pesan en el celular.
 */

/** En una mesa, el enlace la lleva para poder volver a ella (WrappedPage la quita de la dirección). */
const AlWrapped = ({ children, ...props }) => {
  const { pathname } = useLocation();
  const destino = pathname.startsWith("/mesa/") ? `/wrapped?desde=${encodeURIComponent(pathname)}` : "/wrapped";
  return <Link to={destino} {...props}>{children}</Link>;
};

export const WrappedPildora = ({ className = "" }) =>
  WRAPPED_ON ? (
    <AlWrapped className={`wra-pildora ${className}`}>
      <span className="wra-pildora__play" aria-hidden="true"><Play size={14} fill="currentColor" /></span>
      <span>Mira el Wrapped 2026</span>
      <ArrowRight size={16} aria-hidden="true" />
    </AlWrapped>
  ) : null;

// Preguntas, no respuestas: el resultado se descubre adentro.
const PREGUNTAS = [
  { imagen: "salchipapa", texto: "¿Cuál fue la salchipapa del año?" },
  { imagen: "cancion", texto: "¿Qué canción pedimos sin parar?" },
  { imagen: "hora", texto: "¿Cuál es la hora Frostbyte?" },
];

export const WrappedSeccion = () =>
  WRAPPED_ON ? (
    <section id="wrapped" className="wra" aria-labelledby="wra-titulo">
      <picture aria-hidden="true">
        <source media="(min-width: 768px)" srcSet="/images/wrapped/fondo.webp" />
        <img className="wra__fondo" src="/images/wrapped/fondo-sm.webp" alt="" loading="lazy" decoding="async" />
      </picture>
      <div className="wra__caja">
        <div className="wra__texto">
          <h2 id="wra-titulo">Frostbyte Wrapped 2026</h2>
          <p>Lo que Cumbal tomó, comió y cantó este año, contado en historias y con música.</p>
          <AlWrapped className="wra__boton"><Play size={18} fill="currentColor" aria-hidden="true" /> Ver el Wrapped</AlWrapped>
        </div>
        <ul className="wra__cartas">
          {PREGUNTAS.map(({ imagen, texto }) => (
            <li key={imagen} style={{ backgroundImage: `url(/images/wrapped/${imagen}.webp)` }}>{texto}</li>
          ))}
        </ul>
      </div>
    </section>
  ) : null;
