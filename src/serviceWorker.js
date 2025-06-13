/* eslint-disable no-restricted-globals */

import { clientsClaim } from 'workbox-core';
import { precacheAndRoute, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';

clientsClaim();

// precacheAndRoute inyecta los assets generados en el build
precacheAndRoute(self.__WB_MANIFEST);

// Redirige navegación a index.html para que React controle el enrutamiento
registerRoute(
  ({ request, url }) =>
    request.mode === 'navigate' &&
    !url.pathname.startsWith('/_') &&
    !url.pathname.match(/\/[^/?]+\.[^/]+$/),
  createHandlerBoundToURL(process.env.PUBLIC_URL + '/index.html')
);

// Ejemplo: cacheo de recursos
registerRoute(
  ({ request }) => request.destination === 'image',
  new StaleWhileRevalidate({
    cacheName: 'images',
    plugins: [
      new ExpirationPlugin({ maxEntries: 50 }),
    ],
  })
);
