/** ---------------------------------------
 * Rutas de API / WS según entorno
 * -------------------------------------- */
const hostname   = window.location.hostname;
const protocol   = window.location.protocol === 'https:' ? 'https' : 'http';
const wsProtocol = protocol === 'https' ? 'wss' : 'ws';

const PROD_DOMAINS = ['aow-front.vercel.app', 'app.angelsonwatch.com'];
const DEV_DOMAINS  = ['aow-front-dev.vercel.app', 'dev.angelsonwatch.com'];

const IS_PRIVATE_HOST = /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)$/.test(
  hostname
);

const FORCED_API = (process.env.REACT_APP_API_ROUTE || '').trim();
const FORCED_WS  = (process.env.REACT_APP_WS_ROUTE  || '').trim();

let apiRoute;
let wsRoute;

if (FORCED_API) {
  // Si la env trae http(s):// lo usamos tal cual; si no, prefijamos con el protocolo actual
  apiRoute = /^https?:\/\//i.test(FORCED_API)
    ? FORCED_API.replace(/\/$/, '')
    : `${protocol}://${FORCED_API.replace(/\/$/, '')}`;
} else if (IS_PRIVATE_HOST) {
  apiRoute = `${protocol}://${hostname}:3333`;
} else if (
  DEV_DOMAINS.includes(hostname) ||
  /^dev\.angelsonwatch\.com$/i.test(hostname) ||
  /^aow-front-dev.*\.vercel\.app$/i.test(hostname) ||
  /-dev\.vercel\.app$/i.test(hostname) ||
  // ✅ cualquier preview de vercel que NO sea el dominio prod exacto
  (/\.vercel\.app$/i.test(hostname) && !/^aow-front\.vercel\.app$/i.test(hostname))
) {
  apiRoute = `${protocol}://api-dev-developers.angelsonwatch.com`;
} else if (PROD_DOMAINS.includes(hostname) || /^app\.angelsonwatch\.com$/i.test(hostname)) {
  apiRoute = `${protocol}://api-developers.angelsonwatch.com`;
} else {
  apiRoute = `${protocol}://localhost:3333`;
}

// WS: permitimos override explícito y si no, derivamos de la API o del protocolo actual
if (FORCED_WS) {
  wsRoute = /^wss?:\/\//i.test(FORCED_WS)
    ? FORCED_WS.replace(/\/$/, '')
    : `${wsProtocol}://${FORCED_WS.replace(/\/$/, '')}`;
} else {
  const apiUrl = new URL(apiRoute);
  wsRoute = `${apiUrl.protocol === 'https:' ? 'wss' : 'ws'}://${apiUrl.host}`;
}

export const API_ROUTE = apiRoute;
export const WS_ROUTE  = wsRoute;

if (process.env.NODE_ENV !== 'production') {
  // eslint-disable-next-line no-console
  console.log('[AoW-CONSTANTS] host:', hostname, '| API_ROUTE:', API_ROUTE, '| WS_ROUTE:', WS_ROUTE);
}

/* ------------------------
 * Otros valores constantes
 * ------------------------ */
export const weekdays = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

export const weekDays = [
  { name: 'Domingo',   initial: 'Su' },
  { name: 'Lunes',     initial: 'Mo' },
  { name: 'Martes',    initial: 'Tu' },
  { name: 'Miércoles', initial: 'We' },
  { name: 'Jueves',    initial: 'Th' },
  { name: 'Viernes',   initial: 'Fr' },
  { name: 'Sábado',    initial: 'Sa' }
];

export const weekdayInitials = ['Su','Mo','Tu','We','Th','Fr','Sa'];

export const scrollbar = {
  '&::-webkit-scrollbar': { width: '8px' },
  '&::-webkit-scrollbar-track': { background: '#f1f1f1' },
  '&::-webkit-scrollbar-thumb': { background: '#888' },
  '&::-webkit-scrollbar-thumb:hover': { background: '#555' },
};
