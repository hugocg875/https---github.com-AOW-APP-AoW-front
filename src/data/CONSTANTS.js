const hostname = window.location.hostname;

// Dominios válidos de producción
const PROD_DOMAINS = ['aow-front.vercel.app', 'app.angelsonwatch.com'];
const DEV_DOMAINS  = ['aow-front-dev.vercel.app', 'dev.angelsonwatch.com'];

let route;
if (PROD_DOMAINS.includes(hostname)) {
  route = 'api.angelsonwatch.com';
} else if (DEV_DOMAINS.includes(hostname)) {
  route = 'api-dev.angelsonwatch.com';
} else {
  route = 'localhost:3333';
}

export const IS_PRODUCTION_API_ROUTE =
  !process.env.NODE_ENV || process.env.NODE_ENV === 'development'
    ? `http://${route}`
    : `https://${route}`;

export const IS_PRODUCTION_WS_ROUTE =
  !process.env.NODE_ENV || process.env.NODE_ENV === 'development'
    ? `ws://${route.replace(':3333', ':9001')}`
    : `wss://${route.replace(':3333', ':9001')}`;

export const API_ROUTE = IS_PRODUCTION_API_ROUTE;
export const WS_ROUTE  = IS_PRODUCTION_WS_ROUTE;

// ------------------------
// Otros valores constantes
// ------------------------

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
    { name: 'Domingo',    initial: 'Su' },
    { name: 'Lunes',      initial: 'Mo' },
    { name: 'Martes',     initial: 'Tu' },
    { name: 'Miércoles',  initial: 'We' },
    { name: 'Jueves',     initial: 'Th' },
    { name: 'Viernes',    initial: 'Fr' },
    { name: 'Sábado',     initial: 'Sa' }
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