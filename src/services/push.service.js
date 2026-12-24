import { apiClient } from './api/client';
import { getSubscription, isPushSupported } from '@/lib/push';

const BASE_URL = '/push';

// Altas y bajas van en fila: un alta que se demoró no puede llegar después de la
// baja de cerrar sesión y dejar el celular a nombre de quien ya salió.
let queue = Promise.resolve();
// Desde que empieza el cierre de sesión hasta el siguiente ingreso no hay altas.
let signingOut = false;
const inOrder = (request) => {
  const result = queue.then(request);
  queue = result.catch(() => {});
  return result;
};

/** Avisos push al celular del equipo. */
export const pushService = {
  getConfig: async () => (await apiClient.get(`${BASE_URL}/config/`)).data,
  subscribe: (subscription) =>
    inOrder(() => {
      if (signingOut) throw new Error('Se está cerrando la sesión');
      return apiClient.post(`${BASE_URL}/subscription/`, subscription);
    }),
  unsubscribe: (endpoint) =>
    inOrder(() => apiClient.delete(`${BASE_URL}/subscription/`, { data: { endpoint } })),
  sendTest: async (endpoint, delayMinutes = 0) =>
    (await apiClient.post(`${BASE_URL}/test/`, { endpoint, delay_minutes: delayMinutes })).data,
};

const currentSubscription = async () => {
  if (!isPushSupported() || Notification.permission !== 'granted') return null;
  return getSubscription();
};

/** Registra este celular a nombre de quien tiene la sesión, si ya aceptó avisos. */
export async function syncSubscription() {
  const subscription = await currentSubscription();
  if (!subscription) return null;
  await pushService.subscribe(subscription.toJSON());
  return subscription;
}

/** Al cerrar sesión, este celular deja de recibir los avisos de esa persona. */
export async function releaseSubscription() {
  signingOut = true;
  const subscription = await currentSubscription();
  if (!subscription) return;
  try {
    await pushService.unsubscribe(subscription.endpoint);
  } catch {
    // Sin conexión o con la sesión vencida el servidor no se entera: se corta
    // desde el navegador, y al próximo envío el servidor lo borra solo.
    await subscription.unsubscribe();
  }
}

/** Al iniciar sesión se vuelven a admitir altas. */
export function allowSubscriptions() {
  signingOut = false;
}

export default pushService;
