/** ---------------------------------------
 * Rutas de API / WS según entorno
 * -------------------------------------- */
const hostname   = window.location.hostname;
const protocol   = window.location.protocol === 'https:' ? 'https' : 'http';
const wsProtocol = protocol === 'https' ? 'wss' : 'ws';

// Dominios válidos de producción (mantener)
const PROD_DOMAINS = ['aow-front.vercel.app', 'app.angelsonwatch.com'];
// Dominios válidos de desarrollo (mantener)
const DEV_DOMAINS  = ['aow-front-dev.vercel.app', 'dev.angelsonwatch.com'];

// Permite forzar la API desde el entorno sin tocar código (útil en previews o hotfix)
const FORCED_API = (process.env.REACT_APP_API_ROUTE || '').trim();

/**
 * Selección del host de API:
 * 1) Si hay FORCED_API → usarlo tal cual.
 * 2) Si hostname encaja con DEV_DOMAINS o patrones de dev → api-dev.
 * 3) Si hostname encaja con PROD_DOMAINS → api prod.
 * 4) Fallback local → localhost:3333
 */
let host;
if (FORCED_API) {
  // Normaliza quitando protocolo si viene incluido
  host = FORCED_API.replace(/^https?:\/\//i, '');
} else if (
  DEV_DOMAINS.includes(hostname) ||
  /^dev\.angelsonwatch\.com$/i.test(hostname) ||
  /^aow-front-dev.*\.vercel\.app$/i.test(hostname) ||   // previews tipo aow-front-dev-xxx.vercel.app
  /-dev\.vercel\.app$/i.test(hostname)                  // otros sufijos “-dev”
) {
  host = 'api-dev-developers.angelsonwatch.com';
} else if (
  PROD_DOMAINS.includes(hostname) ||
  /^app\.angelsonwatch\.com$/i.test(hostname)
) {
  host = 'api-developers.angelsonwatch.com';
} else {
  host = 'localhost:3333';
}

// Construye las rutas finales manteniendo los exports existentes
export const API_ROUTE = `${protocol}://${host}`;

// WS local usa :9001; en dominios usa el mismo host (443)
const wsHost = host.includes('localhost:') ? host.replace(':3333', ':9001') : host;
export const WS_ROUTE  = `${wsProtocol}://${wsHost}`;

// Backwards compatibility (mantener nombres antiguos)
export const IS_PRODUCTION_API_ROUTE = API_ROUTE;
export const IS_PRODUCTION_WS_ROUTE  = WS_ROUTE;

// Log discreto en no-producción para diagnosticar a qué endpoint apuntas
if (process.env.NODE_ENV !== 'production') {
  // eslint-disable-next-line no-console
  console.log('[AoW-CONSTANTS] host:', hostname, '| API_ROUTE:', API_ROUTE, '| WS_ROUTE:', WS_ROUTE);
}

/* ------------------------
 * Otros valores constantes
 * ------------------------ */

// Nombres de los días (en español)
export const weekdays = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

// Días de la semana con abreviaturas internacionales (ENGLISH STANDARD)
export const weekDays = [
  { name: 'Domingo',   initial: 'Su' },
  { name: 'Lunes',     initial: 'Mo' },
  { name: 'Martes',    initial: 'Tu' },
  { name: 'Miércoles', initial: 'We' },
  { name: 'Jueves',    initial: 'Th' },
  { name: 'Viernes',   initial: 'Fr' },
  { name: 'Sábado',    initial: 'Sa' }
];

// Array SOLO de las abreviaturas internacionales
export const weekdayInitials = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const scrollbar = {
  '&::-webkit-scrollbar': {
    width: '8px',
  },
  '&::-webkit-scrollbar-track': {
    background: '#f1f1f1',
  },
  '&::-webkit-scrollbar-thumb': {
    background: '#888',
  },
  '&::-webkit-scrollbar-thumb:hover': {
    background: '#555',
  },
};
