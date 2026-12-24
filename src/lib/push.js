/** Lo que el navegador sabe hacer con los avisos push, sin nada de React. */

export const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  // iPadOS se presenta como un Mac, pero con pantalla táctil.
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export const isPushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/**
 * Deja la página lista para "Añadir a pantalla de inicio". Se hace aquí y no en
 * index.html para que la carta de los clientes no se instale como app del equipo.
 */
export function addManifest() {
  if (document.querySelector('link[rel="manifest"]')) return () => {};
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = '/avisos.webmanifest';
  link.crossOrigin = 'use-credentials';
  document.head.appendChild(link);

  const icon = document.querySelector('link[rel="apple-touch-icon"]');
  const previousIcon = icon?.getAttribute('href');
  icon?.setAttribute('href', '/icons/avisos-180.png');

  return () => {
    link.remove();
    if (previousIcon) icon.setAttribute('href', previousIcon);
  };
}

const toBytes = (base64url) => {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
};

const sameKey = (buffer, bytes) => {
  if (!buffer) return true; // El navegador no la expone: no hay qué comparar.
  const current = new Uint8Array(buffer);
  return current.length === bytes.length && current.every((byte, i) => byte === bytes[i]);
};

export async function getSubscription() {
  const registration = await navigator.serviceWorker.register('/sw.js');
  return registration.pushManager.getSubscription();
}

/** Pide permiso y suscribe. Llamar directo desde un toque: iPhone lo exige. */
export async function subscribe(publicKey) {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return null;

  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  const key = toBytes(publicKey);
  const existing = await registration.pushManager.getSubscription();
  if (existing) {
    if (sameKey(existing.options?.applicationServerKey, key)) return existing;
    await existing.unsubscribe();
  }
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });
}

/** Quita de la pantalla del celular el aviso que ya se atendió. */
export async function closeNotification(tag) {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    const shown = (await registration?.getNotifications({ tag })) || [];
    shown.forEach((notification) => notification.close());
  } catch {
    // Solo es limpieza: si no se puede, el aviso se queda hasta que lo cierren.
  }
}
