// src/service-worker.js

import { clientsClaim } from 'workbox-core';
import { precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { StaleWhileRevalidate, CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

clientsClaim();

// Precaching de archivos generados por el build
precacheAndRoute(self.__WB_MANIFEST);

// Ruteo para SPA: redirige todas las rutas a index.html
registerRoute(
  ({ request, url }) => request.mode === 'navigate',
  createHandlerBoundToURL('/index.html')
);

// Caching para archivos .png desde el mismo origen
registerRoute(
  ({ url }) => url.origin === self.location.origin && url.pathname.endsWith('.png'),
  new StaleWhileRevalidate({
    cacheName: 'images',
    plugins: [
      new ExpirationPlugin({ maxEntries: 50 }),
    ],
  })
);

// Caching para fuentes de Google
registerRoute(
  ({ url }) => url.origin.startsWith('https://fonts.googleapis.com') ||
               url.origin.startsWith('https://fonts.gstatic.com'),
  new CacheFirst({
    cacheName: 'google-fonts',
    plugins: [
      new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }),
    ],
  })
);
