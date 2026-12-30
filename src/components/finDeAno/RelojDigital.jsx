import React from "react";

/**
 * Cifras de reloj digital, de siete segmentos. Los apagados se alcanzan a ver,
 * como en una pantalla de verdad. Solo dibuja: el texto para lectores de
 * pantalla lo pone quien lo usa.
 *
 *    a
 *  f   b
 *    g
 *  e   c
 *    d
 */
const HALF = 6;
const across = (y) => `8.5,${y} ${8.5 + HALF},${y - HALF} ${51.5 - HALF},${y - HALF} 51.5,${y} ${51.5 - HALF},${y + HALF} ${8.5 + HALF},${y + HALF}`;
const down = (x, y) => `${x},${y} ${x + HALF},${y + HALF} ${x + HALF},${y + 45 - HALF} ${x},${y + 45} ${x - HALF},${y + 45 - HALF} ${x - HALF},${y + HALF}`;
const SEGMENTS = {
  a: across(7),
  b: down(53, 8.5),
  c: down(53, 56.5),
  d: across(103),
  e: down(7, 56.5),
  f: down(7, 8.5),
  g: across(55),
};
const LIT = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];

const Digit = React.memo(function Digit({ value }) {
  return (
    <svg className="fa-digital__cifra" viewBox="0 0 60 110" aria-hidden="true">
      {Object.entries(SEGMENTS).map(([key, points]) => (
        <polygon key={key} points={points} className={LIT[value].includes(key) ? "fa-digital__on" : "fa-digital__off"} />
      ))}
    </svg>
  );
});

/** Un número con tantas cifras como traiga `text`. */
export const Digits = ({ text }) => (
  <div className="fa-digital__numero">
    {[...text].map((digit, i) => (
      <Digit key={i} value={Number(digit)} />
    ))}
  </div>
);

/** Los dos puntos, que laten cada segundo. */
export const Colon = ({ lit, className = "" }) => (
  <svg className={`fa-digital__puntos${lit ? "" : " fa-digital__puntos--apagados"} ${className}`} viewBox="0 0 34 110" aria-hidden="true">
    <rect x="11" y="30" width="12" height="12" rx="1.5" className="fa-digital__on" />
    <rect x="11" y="68" width="12" height="12" rx="1.5" className="fa-digital__on" />
  </svg>
);
