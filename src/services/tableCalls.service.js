import { env } from '@/config/env';
import { apiClient } from './api/client';
import { authService } from './auth.service';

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

/**
 * Con el botón apagado, el equipo lo sigue viendo para practicar: si hay sesión
 * del equipo se manda. Si venció, se sigue como un cliente más.
 */
const staffOrPublic = async (path, body) => {
  if (authService.isAuthenticated()) {
    try {
      const response = body
        ? await apiClient.post(`${BASE_URL}${path}`, body)
        : await apiClient.get(`${BASE_URL}${path}`);
      return response.data;
    } catch (error) {
      if (authService.isAuthenticated()) {
        const failure = new Error(error.response?.data?.detail || 'No se pudo avisar al equipo.');
        failure.status = error.response?.status;
        throw failure;
      }
    }
  }
  return publicRequest(
    path,
    body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
};

/** "Pedir atención" desde la mesa. */
export const tableCallsService = {
  // Cliente
  isAvailable: async () => (await staffOrPublic('/availability/')).available,
  create: (tableNumber, floor) =>
    staffOrPublic('/', { table_number: tableNumber, floor }),
  get: (id) => publicRequest(`/${id}/`),
  cancel: (id, cancelKey) =>
    publicRequest(`/${id}/`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cancel_key: cancelKey }),
    }),

  // Equipo
  getTeam: async () => (await apiClient.get(`${BASE_URL}/team/`)).data,
  setOnDuty: (onDuty) =>
    onDuty ? apiClient.post(`${BASE_URL}/shift/`) : apiClient.delete(`${BASE_URL}/shift/`),
  take: async (id) => (await apiClient.post(`${BASE_URL}/${id}/take/`)).data,
};

export default tableCallsService;
