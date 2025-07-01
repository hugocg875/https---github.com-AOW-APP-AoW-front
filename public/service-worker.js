/* eslint-disable no-restricted-globals */

// ✅ Carga de Workbox desde CDN
importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.5.4/workbox-sw.js');

if (workbox) {
  console.log('[AoW] Workbox cargado correctamente.');

  // ✅ Necesario para evitar error: "createHandlerBoundToURL was called, but that URL is not precached"
  workbox.precaching.precacheAndRoute([{ url: '/index.html', revision: null }]);

  workbox.core.clientsClaim();

  // Redirección para SPA
  workbox.routing.registerRoute(
    ({ request, url }) =>
      request.mode === 'navigate' &&
      !url.pathname.startsWith('/_') &&
      !url.pathname.match(/\/[^/?]+\.[^/]+$/),
    new workbox.strategies.NetworkFirst({ cacheName: 'html' })
  );

  // Caché para imágenes
  workbox.routing.registerRoute(
    ({ request }) => request.destination === 'image',
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: 'images',
      plugins: [
        new workbox.expiration.ExpirationPlugin({ maxEntries: 50 }),
      ],
    })
  );

  // Caché para fuentes de Google
  workbox.routing.registerRoute(
    ({ url }) =>
      url.origin.startsWith('https://fonts.googleapis.com') ||
      url.origin.startsWith('https://fonts.gstatic.com'),
    new workbox.strategies.CacheFirst({
      cacheName: 'google-fonts',
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 20,
          maxAgeSeconds: 60 * 60 * 24 * 365,
        }),
      ],
    })
  );
} else {
  console.error('[AoW] Falló la carga de Workbox.');
}
