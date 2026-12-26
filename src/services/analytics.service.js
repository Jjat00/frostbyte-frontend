import { apiClient } from './api/client';

const BASE_URL = '/analytics/financial';

/**
 * Construye los params de negocio + mes ancla.
 * @param {string} [business] - Slug de negocio; vacio = consolidado
 * @param {{year:number, month:number}} [period] - Mes a consultar; vacio = mes actual
 */
const buildParams = (business, period) => ({
  ...(business ? { business } : {}),
  ...(period?.year && period?.month ? { year: period.year, month: period.month } : {}),
});

/**
 * Servicio para estadisticas financieras del dashboard ejecutivo
 */
export const analyticsService = {
  /**
   * Obtener KPIs principales: ingresos, gastos, ganancia neta, margen
   * @param {string} [business] - Slug de negocio; vacio = consolidado
   * @param {{year:number, month:number}} [period] - Mes a consultar; vacio = mes actual
   * @returns {Promise<Object>} Resumen financiero del mes ancla vs anterior vs ano pasado
   */
  async getSummary(business, period) {
    const response = await apiClient.get(`${BASE_URL}/summary/`, {
      params: buildParams(business, period),
    });
    return response.data;
  },

  /**
   * Obtener datos mensuales para grafica de lineas
   * @param {number} months - Cantidad de meses a consultar (default 12)
   * @param {string} [business] - Slug de negocio; vacio = consolidado
   * @returns {Promise<Object>} Datos mes a mes
   */
  async getMonthlyTrend(months = 12, business) {
    const response = await apiClient.get(`${BASE_URL}/monthly_trend/`, {
      params: { months, ...(business ? { business } : {}) },
    });
    return response.data;
  },

  /**
   * Obtener desglose de gastos por categoria para pie chart
   * @param {string} [business] - Slug de negocio; vacio = consolidado
   * @param {{year:number, month:number}} [period] - Mes a consultar; vacio = mes actual
   * @returns {Promise<Object>} Gastos agrupados por categoria
   */
  async getExpensesBreakdown(business, period) {
    const response = await apiClient.get(`${BASE_URL}/expenses_breakdown/`, {
      params: buildParams(business, period),
    });
    return response.data;
  },

  /**
   * Obtener datos diarios del mes ancla
   * @param {string} [business] - Slug de negocio; vacio = consolidado
   * @param {{year:number, month:number}} [period] - Mes a consultar; vacio = mes actual
   * @returns {Promise<Object>} Datos dia a dia
   */
  async getDailyTrend(business, period) {
    const response = await apiClient.get(`${BASE_URL}/daily_trend/`, {
      params: buildParams(business, period),
    });
    return response.data;
  },

  /**
   * Obtener comparacion del mes ancla vs el anterior y vs el ano pasado
   * @param {string} [business] - Slug de negocio; vacio = consolidado
   * @param {{year:number, month:number}} [period] - Mes a consultar; vacio = mes actual
   * @returns {Promise<Object>} Datos comparativos para bar chart
   */
  async getComparison(business, period) {
    const response = await apiClient.get(`${BASE_URL}/comparison/`, {
      params: buildParams(business, period),
    });
    return response.data;
  },

  /**
   * Total historico y acumulado mes a mes: pedidos, productos vendidos e
   * ingresos desde la primera venta registrada.
   * @param {string} [business] - Slug de negocio; vacio = consolidado
   * @returns {Promise<Object>} { since, totals, data }
   */
  async getTotals(business) {
    const response = await apiClient.get(`${BASE_URL}/totals/`, {
      params: buildParams(business),
    });
    return response.data;
  },

  /**
   * Desglose por negocio (Frostbyte vs Frostbyte Food) + consolidado.
   * @param {{year:number, month:number}} [period] - Mes a consultar; vacio = mes actual
   * @returns {Promise<Object>}
   */
  async getByBusiness(period) {
    const response = await apiClient.get(`${BASE_URL}/by_business/`, {
      params: buildParams(undefined, period),
    });
    return response.data;
  },
};

export default analyticsService;

const CHANNELS_URL = '/analytics/channels';

/**
 * Estadisticas de canales: domicilios, pedidos por WhatsApp y por la app,
 * y clientes que entraron con Google. Solo admin.
 */
export const channelAnalyticsService = {
  /**
   * Pedidos por canal, domicilios y registros con Google en una ventana.
   * @param {number} days - 7, 30, 90, 365 o 0 (todo el historico)
   */
  async getSummary(days = 30) {
    const response = await apiClient.get(`${CHANNELS_URL}/summary/`, { params: { days } });
    return response.data;
  },

  /** Pedidos por canal, domicilios y registros con Google, mes a mes. */
  async getMonthly(months = 12) {
    const response = await apiClient.get(`${CHANNELS_URL}/monthly/`, { params: { months } });
    return response.data;
  },

  /** Ultimos registros con Google y si llegaron a pedir por la app. */
  async getGoogleUsers(limit = 50) {
    const response = await apiClient.get(`${CHANNELS_URL}/google_users/`, { params: { limit } });
    return response.data;
  },
};

const SCHEDULE_URL = '/analytics/schedule';

/**
 * Horario real del local: a que hora se abre y se cierra cada jornada,
 * segun el historial de aperturas y cierres del panel. Solo admin.
 */
export const scheduleAnalyticsService = {
  /**
   * Apertura y cierre por jornada, lo normal (mediana) y por dia de la semana.
   * @param {number} days - 30, 90, 365 o 0 (todo el historico)
   */
  async getDaily(days = 30) {
    const response = await apiClient.get(`${SCHEDULE_URL}/daily/`, { params: { days } });
    return response.data;
  },
};
