const fs = require('fs');
const path = require('path');

const env = process.env.NODE_ENV;
const vercelEnv = process.env.VERCEL_ENV;
const hostname = process.env.HOSTNAME || 'localhost';

// 1. Asignar entorno real
let environment;
if (vercelEnv === 'production') {
	environment = 'production';
} else if (vercelEnv === 'preview') {
	environment = 'dev';
} else if (env === 'development' || hostname.includes('localhost')) {
	environment = 'localhost';
} else {
	console.warn('[WARN] No se detectó entorno explícito. Asumiendo dev como fallback.');
	environment = 'dev';
}

// 2. Asignar archivo según entorno
let sourceFile;
switch (environment) {
	case 'production':
		sourceFile = './public/serviceWorker.prod.js';
		break;
	case 'dev':
	case 'localhost':
	default:
		sourceFile = './public/serviceWorker.dev.js';
		break;
}

const destFile = './public/serviceWorker.js';

fs.copyFile(sourceFile, destFile, err => {
	if (err) {
		console.error(`[ERROR] No se pudo copiar ${sourceFile} → ${destFile}`);
		process.exit(1);
	} else {
		console.log(`[OK] Copiado ${sourceFile} → ${destFile}`);
		console.log(`[INFO] Entorno detectado: ${environment}`);
	}
});
