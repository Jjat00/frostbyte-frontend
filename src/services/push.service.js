import { apiClient } from './api/client';

const BASE_URL = '/push';

/** Avisos push al celular del equipo. */
export const pushService = {
  getConfig: async () => (await apiClient.get(`${BASE_URL}/config/`)).data,
  subscribe: (subscription) => apiClient.post(`${BASE_URL}/subscription/`, subscription),
  unsubscribe: (endpoint) =>
    apiClient.delete(`${BASE_URL}/subscription/`, { data: { endpoint } }),
  sendTest: async (endpoint, delayMinutes = 0) =>
    (await apiClient.post(`${BASE_URL}/test/`, { endpoint, delay_minutes: delayMinutes })).data,
};

export default pushService;
