// Utilidades de fechas y formatos del módulo Sanidad.
// Todo se muestra en hora de Colombia: el local está en Cumbal y la API
// calcula "hoy" con esa misma zona.

export const TZ = 'America/Bogota';

const dayFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Hoy en Colombia como 'AAAA-MM-DD'. */
export const todayISO = () => dayFmt.format(new Date());

/** Mes actual en Colombia como 'AAAA-MM'. */
export const currentMonth = () => todayISO().slice(0, 7);

/** Año actual en Colombia. */
export const currentYear = () => Number(todayISO().slice(0, 4));

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** '2026-12' -> 'diciembre 2026'. */
export const monthLabel = (mes) => {
  if (!mes) return '';
  const [y, m] = mes.split('-').map(Number);
  return `${MESES[m - 1]} ${y}`;
};

/** Suma n meses a 'AAAA-MM'. */
export const shiftMonth = (mes, n) => {
  const [y, m] = mes.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

/** Días que tiene el mes 'AAAA-MM'. */
export const daysInMonth = (mes) => {
  const [y, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};

// Una fecha sin hora ('2026-12-16') se lee como día local, no como UTC:
// `new Date('2026-12-16')` en Colombia caería el 15 a las 7 p. m.
const parseDay = (iso) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
};

/** '2026-12-16' -> '16 dic 2026'. */
export const formatDate = (iso) => {
  if (!iso) return '';
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
    .format(parseDay(iso))
    .replace('.', '');
};

/** '2026-12-16' -> '16/12/2026' (para planillas impresas). */
export const formatDateNum = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

/** Fecha de un datetime ISO en hora de Colombia: '16/12/2026'. */
export const dateOf = (isoDateTime) => {
  if (!isoDateTime) return '';
  const [y, m, d] = dayFmt.format(new Date(isoDateTime)).split('-');
  return `${d}/${m}/${y}`;
};

/** Hora de un datetime ISO en hora de Colombia: '7:42 a. m.'. */
export const timeOf = (isoDateTime) => {
  if (!isoDateTime) return '';
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: TZ,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(isoDateTime));
};

/** '16 dic, 7:42 a. m.' */
export const formatDateTime = (isoDateTime) => {
  if (!isoDateTime) return '';
  const d = new Date(isoDateTime);
  const day = new Intl.DateTimeFormat('es-CO', { timeZone: TZ, day: 'numeric', month: 'short' })
    .format(d)
    .replace('.', '');
  return `${day}, ${timeOf(isoDateTime)}`;
};

/** Días entre hoy (Colombia) y una fecha 'AAAA-MM-DD'. Negativo si ya pasó. */
export const daysUntil = (iso) => {
  if (!iso) return null;
  const diff = parseDay(iso) - parseDay(todayISO());
  return Math.round(diff / 86400000);
};

/** Decimal de la API (string) a número, o null. */
export const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** 4.5 -> '4,5 °C' */
export const formatTemp = (v) => {
  const n = num(v);
  if (n === null) return '';
  return `${n.toLocaleString('es-CO', { maximumFractionDigits: 1 })} °C`;
};

/** Horas: 1.5 -> '1,5' */
export const formatHours = (v) => {
  const n = num(v) ?? 0;
  return n.toLocaleString('es-CO', { maximumFractionDigits: 1 });
};

export const AVISO_DIAS = 30;

/**
 * Estado de un documento del personal según su vencimiento.
 * 'falta' si no hay documento, 'vencido', 'por_vencer' (30 días) o 'vigente'.
 */
export const docEstado = (doc) => {
  if (!doc) return 'falta';
  if (!doc.vence) return 'vigente';
  const d = daysUntil(doc.vence);
  if (d < 0) return 'vencido';
  if (d <= AVISO_DIAS) return 'por_vencer';
  return 'vigente';
};

export const ESTADO_DOC = {
  vigente: { label: 'Vigente', tone: 'ok' },
  por_vencer: { label: 'Por vencer', tone: 'warn' },
  vencido: { label: 'Vencido', tone: 'bad' },
  falta: { label: 'Falta', tone: 'bad' },
};

export const ESTADO_MANT = {
  al_dia: { label: 'Al día', tone: 'ok' },
  proximo: { label: 'Próximo', tone: 'warn' },
  vencido: { label: 'Vencido', tone: 'bad' },
  sin_registro: { label: 'Sin registro', tone: 'muted' },
};

export const TIPOS_DOC = [
  { value: 'certificado_medico', label: 'Certificado médico', short: 'Médico' },
  { value: 'curso_manipulacion', label: 'Curso de manipulación', short: 'Curso' },
  { value: 'dotacion', label: 'Entrega de dotación', short: 'Dotación' },
];

export const TIPOS_EQUIPO = [
  { value: 'nevera', label: 'Nevera' },
  { value: 'congelador', label: 'Congelador' },
];

// Los mismos rangos que pone la API si no se mandan (Res. 2674 de 2013).
export const RANGO_POR_TIPO = {
  nevera: { min: '2', max: '6' },
  congelador: { min: '-30', max: '-18' },
};

export const MOMENTOS = [
  { value: 'apertura', label: 'Al abrir' },
  { value: 'cierre', label: 'Al cerrar' },
  { value: 'otro', label: 'Otra hora' },
];

export const FRECUENCIAS = [
  { value: 'diaria', label: 'Diaria' },
  { value: 'semanal', label: 'Semanal' },
  { value: 'quincenal', label: 'Quincenal' },
  { value: 'mensual', label: 'Mensual' },
];

/** ¿La temperatura se sale del rango del equipo? null si no se puede saber. */
export const fueraDeRango = (equipo, temperatura) => {
  const t = num(temperatura);
  if (!equipo || t === null) return null;
  const min = num(equipo.temp_min);
  const max = num(equipo.temp_max);
  if (min === null || max === null) return null;
  return t < min || t > max;
};

export const rangoTexto = (equipo) => {
  if (!equipo) return '';
  return `${formatTemp(equipo.temp_min)} a ${formatTemp(equipo.temp_max)}`;
};

const FIELD_LABELS = {
  nombre: 'Nombre',
  temperatura: 'Temperatura',
  equipo: 'Equipo',
  temp_min: 'Mínima',
  temp_max: 'Máxima',
  fecha: 'Fecha',
  vence: 'Vence',
  tema: 'Tema',
  duracion_horas: 'Duración',
  area: 'Área',
  frecuencia_dias: 'Frecuencia',
  fecha_vencimiento: 'Vencimiento',
  temperatura_recepcion: 'Temperatura al recibir',
  mes: 'Mes',
};

/** Mensaje legible de un error de axios. Los 403 explican qué hacer. */
export const errorMessage = (error, fallback = 'Algo salió mal. Intenta de nuevo.') => {
  const status = error?.response?.status;
  if (status === 403) return 'No tienes permiso para esto. Pídeselo al admin.';
  if (!error?.response) return 'Sin conexión con el servidor. Revisa el internet e intenta de nuevo.';
  const data = error.response.data;
  if (typeof data === 'string' && data.length < 200) return data;
  if (data?.detail) return data.detail;
  if (data?.error) return data.error;
  if (data && typeof data === 'object') {
    const [field, value] = Object.entries(data)[0] || [];
    const text = Array.isArray(value) ? value[0] : value;
    if (text) {
      const label = FIELD_LABELS[field];
      return label ? `${label}: ${text}` : String(text);
    }
  }
  return fallback;
};

export const isForbidden = (error) => error?.response?.status === 403;
