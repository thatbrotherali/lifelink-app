/* Added to the generated service worker. Tapping a LifeLink notification opens (or focuses) the app
   at the in-app path stored in notification.data.path, for example "/messages". */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = (event.notification.data && event.notification.data.path) || '/';
  const target = new URL('./#' + path, self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      const open = windows.find((w) => w.url.startsWith(self.registration.scope));
      if (!open) return self.clients.openWindow(target);
      await open.focus();
      open.postMessage({ type: 'lifelink:navigate', path });
    }),
  );
});
