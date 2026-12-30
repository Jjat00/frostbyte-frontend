import React from "react";

/**
 * Cifras de reloj digital, de siete segmentos. Los apagados apenas se
 * insinúan: si se notan, cuesta leer la cifra. Solo dibuja: el texto para lectores de
 * pantalla lo pone quien lo usa.
 *
 *    a
 *  f   b
 *    g
 *  e   c
 *    d
 */
const HALF = 7;
const across = (y) => `7.7,${y} ${7.7 + HALF},${y - HALF} ${52.3 - HALF},${y - HALF} 52.3,${y} ${52.3 - HALF},${y + HALF} ${7.7 + HALF},${y + HALF}`;
const down = (x, y) => `${x},${y} ${x + HALF},${y + HALF} ${x + HALF},${y + 46.6 - HALF} ${x},${y + 46.6} ${x - HALF},${y + 46.6 - HALF} ${x - HALF},${y + HALF}`;
const SEGMENTS = {
  a: across(7),
  b: down(53, 7.7),
  c: down(53, 55.7),
  d: across(103),
  e: down(7, 55.7),
  f: down(7, 7.7),
  g: across(55),
};
const LIT = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];

// El 1 solo enciende el costado derecho: se corre al centro de su espacio, o
// un "14" se vería torcido. Va sin apagados, que ya no le coincidirían.
const ONE = [down(30, 7.7), down(30, 55.7)];

const Digit = React.memo(function Digit({ value }) {
  if (value === 1) {
    return (
      <svg className="fa-digital__cifra" viewBox="0 0 60 110" aria-hidden="true">
        {ONE.map((points) => (
          <polygon key={points} points={points} className="fa-digital__on" />
        ))}
      </svg>
    );
  }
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
export const Colon = ({ lit }) => (
  <svg className={`fa-digital__puntos${lit ? "" : " fa-digital__puntos--apagados"}`} viewBox="0 0 56 110" aria-hidden="true">
    <rect x="22" y="30" width="12" height="12" rx="1.5" className="fa-digital__on" />
    <rect x="22" y="68" width="12" height="12" rx="1.5" className="fa-digital__on" />
  </svg>
);
