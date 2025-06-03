const hostname = window.location.hostname;

// Dominios principales
const PROD_ROUTE = 'app.angelsonwatch.com';        // Dominio real en producción
const DEV_ROUTE = 'dev.angelsonwatch.com';         // Dominio real en desarrollo
const VERCEL_ROUTE = 'aow-front.vercel.app';       // Dominio Vercel fallback

// Ruta API según dominio actual
let route;

if (hostname === PROD_ROUTE || hostname === VERCEL_ROUTE) {
	route = 'api.angelsonwatch.com';
} else if (hostname === DEV_ROUTE) {
	route = 'api-dev.angelsonwatch.com';
} else {
	route = 'localhost:3333';
}

// Detección precisa de entorno local
const isLocalhost =
	hostname === 'localhost' ||
	hostname === '127.0.0.1' ||
	hostname === '' ||
	hostname === '::1' ||
	hostname.startsWith('192.168.');

// Construcción de URLs API y WebSocket
export const API_ROUTE = isLocalhost
	? `http://${route}`
	: `https://${route}`;

export const WS_ROUTE = isLocalhost
	? `ws://${route}`
	: `wss://${route}`;

console.log('API_ROUTE:', API_ROUTE);
console.log('WS_ROUTE:', WS_ROUTE);

export const IS_PRODUCTION_API_ROUTE = process.env.NODE_ENV === 'production';

// ------------------------
// Otros valores constantes
// ------------------------

export const weekdays = [
	'Domingo',
	'Lunes',
	'Martes',
	'Miércoles',
	'Jueves',
	'Viernes',
	'Sábado',
];

export const weekDays = [
	{ name: 'Domingo', initial: 'D' },
	{ name: 'Lunes', initial: 'L' },
	{ name: 'Martes', initial: 'M' },
	{ name: 'Miércoles', initial: 'X' },
	{ name: 'Jueves', initial: 'J' },
	{ name: 'Viernes', initial: 'V' },
	{ name: 'Sábado', initial: 'S' },
];

export const weekdayInitials = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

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
