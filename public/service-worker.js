/* eslint-disable no-restricted-globals */

// Importa Workbox desde CDN
importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.5.4/workbox-sw.js');

workbox.core.clientsClaim();

// Redirección para SPA (Single Page Application)
workbox.routing.registerRoute(
  ({ request, url }) =>
    request.mode === 'navigate' &&
    !url.pathname.startsWith('/_') &&
    !url.pathname.match(/\/[^/?]+\.[^/]+$/),
  workbox.precaching.createHandlerBoundToURL('/index.html')
);

// Caché para imágenes con StaleWhileRevalidate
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
