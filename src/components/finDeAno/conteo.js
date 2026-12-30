/** Medianoche del 1 de enero de 2027 en Colombia, sin importar la zona del teléfono. */
export const NEW_YEAR = Date.parse("2027-01-01T00:00:00-05:00");

/**
 * Lo que falta para el 2027. Los segundos se redondean hacia arriba: el 2027
 * llega justo cuando el conteo toca cero, no un segundo después.
 */
export function timeLeft(now, target = NEW_YEAR) {
  const left = Math.max(0, Math.ceil((target - now) / 1000));
  return {
    days: Math.floor(left / 86400),
    hours: Math.floor(left / 3600) % 24,
    minutes: Math.floor(left / 60) % 60,
    seconds: left % 60,
    done: left === 0,
  };
}
