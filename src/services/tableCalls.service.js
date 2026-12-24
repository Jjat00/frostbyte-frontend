import { env } from '@/config/env';
import { apiClient } from './api/client';

const BASE_URL = '/table-calls';

// El cliente de la mesa no tiene sesión: va sin token, con fetch a secas.
const publicRequest = async (path, options) => {
  const response = await fetch(`${env.API_BASE_URL}${BASE_URL}${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.detail || 'No se pudo avisar al equipo.');
    error.status = response.status;
    throw error;
  }
  return data;
};

/** "Pedir atención" desde la mesa. */
export const tableCallsService = {
  // Cliente
  isAvailable: async () => (await publicRequest('/availability/')).available,
  create: (tableNumber, floor) =>
    publicRequest('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ table_number: tableNumber, floor }),
    }),
  get: (id) => publicRequest(`/${id}/`),
  cancel: (id) => publicRequest(`/${id}/`, { method: 'DELETE' }),

  // Equipo
  getTeam: async () => (await apiClient.get(`${BASE_URL}/team/`)).data,
  setOnDuty: (onDuty) =>
    onDuty ? apiClient.post(`${BASE_URL}/shift/`) : apiClient.delete(`${BASE_URL}/shift/`),
  take: async (id) => (await apiClient.post(`${BASE_URL}/${id}/take/`)).data,
};

export default tableCallsService;
