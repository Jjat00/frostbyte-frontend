import { apiClient } from './api/client';

const BASE_URL = '/sanidad';

/**
 * Sanidad: los registros que pide la Secretaría de Salud (IDSN) en la visita.
 *
 * Todas las listas vienen sin paginar (arreglos planos). Las fechas son ISO y
 * los decimales llegan como string. Permisos (los decide la API):
 * - equipos, tareas, manipuladores, documentos, capacitaciones y registros de
 *   mantenimiento: el staff lee, el admin escribe.
 * - temperaturas y limpiezas: el staff anota (POST), el admin corrige o borra.
 * - mantenimientos: staff lee, admin edita (PATCH).
 */

const get = async (url, params) => (await apiClient.get(url, { params })).data;
const post = async (url, data) => (await apiClient.post(url, data)).data;
const patch = async (url, data) => (await apiClient.patch(url, data)).data;
const del = async (url) => (await apiClient.delete(url)).data;

const crud = (resource) => ({
  list: (params) => get(`${BASE_URL}/${resource}/`, params),
  get: (id) => get(`${BASE_URL}/${resource}/${id}/`),
  create: (data) => post(`${BASE_URL}/${resource}/`, data),
  update: (id, data) => patch(`${BASE_URL}/${resource}/${id}/`, data),
  remove: (id) => del(`${BASE_URL}/${resource}/${id}/`),
});

export const sanidadService = {
  /** Lo que falta hoy: temperaturas, limpieza, personal, mantenimientos... */
  getResumen: () => get(`${BASE_URL}/resumen/`),

  // Equipos de frío (neveras y congeladores)
  equipos: crud('equipos'),

  // Temperaturas: list({ mes: 'AAAA-MM', equipo })
  temperaturas: crud('temperaturas'),

  // Tareas de limpieza (el plan) y sus registros (lo hecho)
  tareas: crud('tareas'),
  limpiezas: crud('limpiezas'),

  // Personal manipulador y sus documentos
  manipuladores: crud('manipuladores'),
  documentos: crud('documentos'),

  // Capacitaciones: list({ ano: 2027 })
  capacitaciones: crud('capacitaciones'),

  // Mantenimientos (solo GET y PATCH) y sus registros
  mantenimientos: {
    list: () => get(`${BASE_URL}/mantenimientos/`),
    update: (id, data) => patch(`${BASE_URL}/mantenimientos/${id}/`, data),
  },
  registrosMantenimiento: crud('mantenimientos-registros'),

  /** Insumos recibidos en el mes con su revisión de recepción. */
  getPlanillaRecepcion: (mes) => get(`${BASE_URL}/planillas/recepcion/`, { mes }),

  /**
   * Anota la revisión de recepción de un ítem de orden de compra (solo admin).
   * Campos: lote, fecha_vencimiento, registro_invima, temperatura_recepcion,
   * empaque_ok, aceptado, recibido_por, observaciones_recepcion.
   */
  updateRecepcion: (ordenId, itemId, data) =>
    patch(`/inventory/purchase-orders/${ordenId}/items/${itemId}/recepcion/`, data),
};

export default sanidadService;
