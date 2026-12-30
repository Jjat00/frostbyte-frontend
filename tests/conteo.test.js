import test from "node:test";
import assert from "node:assert/strict";
import { NEW_YEAR, timeLeft } from "../src/components/finDeAno/conteo.js";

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
