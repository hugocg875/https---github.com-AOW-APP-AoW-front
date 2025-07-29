const isLocalhost = Boolean(
	window.location.hostname === 'localhost' ||
	window.location.hostname === '[::1]' ||
	window.location.hostname.match(
		/^127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}$/
	)
);

export function register(config) {
	if ('serviceWorker' in navigator) {
		window.addEventListener('load', () => {
			// 🔧 CAMBIO AQUÍ → elegimos manualmente el archivo según entorno
			const swUrl = '/service-worker.js';

			if (isLocalhost) {
                                checkValidServiceWorker(swUrl, config);
                                navigator.serviceWorker.ready.then(() => {
                                        if (process.env.NODE_ENV === 'development') {
                                                console.log(
                                                        '[AoW] SW activo en modo desarrollo (sin caché offline).'
                                                );
                                        }
                                });
			} else {
				registerValidSW(swUrl, config);
			}
		});
	}
}

function registerValidSW(swUrl, config) {
	navigator.serviceWorker
		.register(swUrl)
		.then(registration => {
			registration.onupdatefound = () => {
				const installingWorker = registration.installing;
				if (installingWorker == null) return;

				installingWorker.onstatechange = () => {
					if (installingWorker.state === 'installed') {
						if (navigator.serviceWorker.controller) {
                                                        if (process.env.NODE_ENV === 'development') {
                                                                console.log(
                                                                        'New content is available and will be used when all tabs for this page are closed.'
                                                                );
                                                        }
							if (config && config.onUpdate) {
								config.onUpdate(registration);
							}
						} else {
                                                        if (process.env.NODE_ENV === 'development') {
                                                                console.log('Content is cached for offline use.');
                                                        }
							if (config && config.onSuccess) {
								config.onSuccess(registration);
							}
						}
					}
				};
			};
		})
		.catch(error => {
			console.error('[AoW] Error durante el registro del SW:', error);
		});
}

function checkValidServiceWorker(swUrl, config) {
	fetch(swUrl, {
		headers: { 'Service-Worker': 'script' },
	})
		.then(response => {
			const contentType = response.headers.get('content-type');
			if (
				response.status === 404 ||
				(contentType != null && contentType.indexOf('javascript') === -1)
			) {
				navigator.serviceWorker.ready.then(registration => {
					registration.unregister().then(() => {
						window.location.reload();
					});
				});
			} else {
				registerValidSW(swUrl, config);
			}
		})
                .catch(() => {
                        if (process.env.NODE_ENV === 'development') {
                                console.log('[AoW] No hay conexión. Ejecutando en modo offline.');
                        }
                });
}

export function unregister() {
	if ('serviceWorker' in navigator) {
		navigator.serviceWorker.ready
			.then(registration => {
				registration.unregister();
			})
			.catch(error => {
				console.error(error.message);
			});
	}
}
