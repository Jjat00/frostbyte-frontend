import test from "node:test";
import assert from "node:assert/strict";
import { NEW_YEAR, timeLeft, unitsToShow } from "../src/components/finDeAno/conteo.js";

const at = (iso) => timeLeft(Date.parse(iso));

test("descompone lo que falta con la hora de Colombia", () => {
  const { days, hours, minutes, seconds, done } = at("2026-12-29T22:15:30-05:00");
  assert.deepEqual([days, hours, minutes, seconds, done], [2, 1, 44, 30, false]);
  // La misma hora escrita en otra zona da lo mismo.
  assert.deepEqual(at("2026-12-30T03:15:30Z"), at("2026-12-29T22:15:30-05:00"));
});

test("llega a cero en la medianoche exacta y ahí se queda", () => {
  assert.equal(timeLeft(NEW_YEAR - 1).seconds, 1);
  assert.equal(timeLeft(NEW_YEAR - 1).done, false);
  assert.equal(timeLeft(NEW_YEAR).done, true);
  assert.deepEqual(timeLeft(NEW_YEAR + 5000), timeLeft(NEW_YEAR));
});

test("solo muestra las unidades que faltan, sin ceros adelante", () => {
  const shown = (iso) => unitsToShow(at(iso)).map(({ value, name }) => `${value} ${name}`);
  assert.deepEqual(shown("2026-12-30T23:30:00-05:00"), ["1 día", "0 horas", "30 minutos", "0 segundos"]);
  assert.deepEqual(shown("2026-12-31T00:00:00-05:00"), ["1 día", "0 horas", "0 minutos", "0 segundos"]);
  assert.deepEqual(shown("2026-12-31T00:00:01-05:00"), ["23 horas", "59 minutos", "59 segundos"]);
  assert.deepEqual(shown("2026-12-31T23:00:01-05:00"), ["59 minutos", "59 segundos"]);
  assert.deepEqual(shown("2026-12-31T23:59:59-05:00"), ["1 segundo"]);
});
