/* eslint-disable no-restricted-globals */

// Importa Workbox desde CDN (versión estable)
importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.5.4/workbox-sw.js');

// Permite al SW tomar control de las páginas tan pronto se registre
workbox.core.clientsClaim();

// Precaching automático
workbox.precaching.precacheAndRoute(self.__WB_MANIFEST);

// Redirección para SPA
workbox.routing.registerRoute(
  ({ request, url }) =>
    request.mode === 'navigate' &&
    !url.pathname.startsWith('/_') &&
    !url.pathname.match(/\/[^/?]+\.[^/]+$/),
  workbox.precaching.createHandlerBoundToURL('/index.html')
);

// Cacheo de imágenes con estrategia StaleWhileRevalidate
workbox.routing.registerRoute(
  ({ request }) => request.destination === 'image',
  new workbox.strategies.StaleWhileRevalidate({
    cacheName: 'images',
    plugins: [
      new workbox.expiration.ExpirationPlugin({ maxEntries: 50 }),
    ],
  })
);
