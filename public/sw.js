/*
 * Service worker de los avisos al equipo. Solo muestra notificaciones: no
 * guarda páginas ni intercepta peticiones, así que no puede dejar a nadie con
 * una versión vieja de la app.
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  // iPhone con iOS 18.4+: el mensaje es declarativo y el sistema lo muestra solo.
  if (event.notification) return;

  let notification = {};
  try {
    notification = event.data?.json()?.notification || {};
  } catch {
    // Con un mensaje ilegible igual hay que mostrar algo: un push que no
    // muestra nada puede costarle el permiso al celular.
  }

  event.waitUntil(
    self.registration.showNotification(notification.title || "Frostbyte", {
      body: notification.body || "Tienes un aviso nuevo",
      icon: "/icons/avisos-192.png",
      lang: "es-CO",
      tag: notification.tag || undefined,
      // Con la misma etiqueta reemplaza al aviso anterior.
      // Los silenciosos ("Ya va Laura") solo cambian el texto del que ya estaba.
      ...(notification.silent
        ? { silent: true }
        : {
            renotify: Boolean(notification.tag),
            requireInteraction: true,
            vibrate: [300, 150, 300, 150, 300],
          }),
      data: { url: notification.navigate || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  const url = event.notification.data?.url;
  if (!url) return;
  event.notification.close();

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((client) => client.url === url);
      if (open) return open.focus();
      return self.clients.openWindow(url);
    })(),
  );
});
