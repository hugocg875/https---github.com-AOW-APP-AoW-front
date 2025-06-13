/* eslint-disable no-restricted-globals */

// ✅ Carga Workbox desde CDN
importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.5.4/workbox-sw.js');

// ✅ Activar control inmediato del SW
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

workbox.core.clientsClaim();

// ✅ Precarga recursos definidos en el manifest
workbox.precaching.precacheAndRoute(self.__WB_MANIFEST || []);

// ✅ Ruta principal: servir index.html para SPA
const fileExtensionRegexp = /\/[^\/?]+\.[^\/]+$/;
workbox.routing.registerRoute(
  ({ request, url }) => {
    if (request.mode !== 'navigate') return false;
    if (url.pathname.startsWith('/_')) return false;
    if (url.pathname.match(fileExtensionRegexp)) return false;
    return true;
  },
  workbox.precaching.createHandlerBoundToURL('/index.html')
);

// ✅ Estrategia para imágenes PNG: cachear mientras se revalida
workbox.routing.registerRoute(
  ({ url }) => url.origin === self.location.origin && url.pathname.endsWith('.png'),
  new workbox.strategies.StaleWhileRevalidate({
    cacheName: 'images',
    plugins: [
      new workbox.expiration.ExpirationPlugin({ maxEntries: 50 }),
    ],
  })
);
