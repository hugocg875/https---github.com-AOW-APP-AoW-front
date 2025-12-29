# Guía de Despliegue en Dokploy: Angels on Watch Frontend

Esta guía detalla los pasos para desplegar el frontend de `AoW-front` en Dokploy.

## Prerrequisitos
1.  Repositorio Git conectado a Dokploy.
2.  El backend (`AoW-back`) ya debe estar desplegado y accesible (ej. `https://api.angelsonwatch.com`).
3.  **Archivos Clave:** He creado un `Dockerfile` y un `nginx.conf` en la raíz del proyecto. Asegúrate de subirlos a tu repositorio.

## Paso 1: Crear el Servicio en Dokploy
1.  Entra a tu proyecto `angels-on-watch`.
2.  Ve a la pestaña **Services** > **Create Service**.
3.  Selecciona **Application**.
4.  Configuración:
    *   **Name:** `aow-front`
    *   **Repository:** Selecciona el repo de `AoW-front`.
    *   **Branch:** `main` (o tu rama de producción).
    *   **Build Type:** `Docker`.
    *   **Docker Path:** `./Dockerfile`.

## Paso 2: Configurar Variables de Entorno (Environment)
Las aplicaciones React (Create React App) incrustan las variables de entorno en el código JavaScript **durante la construcción (Build Time)**.

En Dokploy, ve a la pestaña **Environment** de tu servicio `aow-front` y agrega las siguientes variables. Dokploy las pasará al Docker build automáticamente (o asegúrate de que se pasen como build args si usas una configuración personalizada).

### Obligatorias (Conexión y Seguridad)

```env
# URL de tu API Backend (IMPORTANTE: Sin barra al final)
REACT_APP_API_ROUTE=https://api.angelsonwatch.com

# Claves de Google Maps (Requeridas para visualizar mapas)
REACT_APP_GOOGLE_MAPS_KEY=tu_clave_de_google_maps_api
REACT_APP_GOOGLE_MAP_ID=tu_map_id_de_google

# Seguridad (Deben coincidir EXACTAMENTE con las del Backend AoW-back/.env)
REACT_APP_JWT_SECRET=mismo_secreto_que_backend
REACT_APP_PAYLOAD_SECRET=mismo_secreto_que_backend
```

### Configuración de Build y Entorno

```env
# Optimización de Build
NODE_ENV=production
VERCEL_ENV=production
DISABLE_ESLINT_PLUGIN=true
GENERATE_SOURCEMAP=false

# Configuración de Service Worker y PWA
REACT_APP_DISABLE_SW=0
```

### Funcionalidades (Feature Flags)

```env
# Habilitar Geofence
REACT_APP_FEATURE_GEOFENCE=true

# Forzar modo de observación
REACT_APP_FORCE_WATCH=false

# Umbral para considerar dispositivo Offline (ms) - 15 minutos
REACT_APP_ONLINE_THRESHOLD_MS=900000
```

### Variables Adicionales (Opcionales / Legacy)

```env
# Rutas base alternativas (usualmente vacías si se usa REACT_APP_API_ROUTE)
REACT_APP_API_BASE=
REACT_APP_WS_ROUTE=
REACT_APP_S3_BASE=
```

> **Nota Importante:** Si cambias alguna de estas variables en el futuro, **debes reconstruir (Re-deploy)** la aplicación para que los cambios surtan efecto. Reiniciar el contenedor no es suficiente.

## Paso 3: Configurar Dominio y Puertos
1.  Ve a la pestaña **General**.
2.  **Port:** Configura el puerto interno en `80` (es el puerto que expone Nginx en nuestro Dockerfile).
3.  **Domains:** Agrega tu dominio principal (ej. `app.angelsonwatch.com`). Dokploy generará el certificado SSL automáticamente.

## Paso 4: Desplegar
1.  Ve a la pestaña **Deployments**.
2.  Haz clic en **Deploy**.
3.  Observa los logs. Deberías ver:
    *   Instalación de dependencias (`npm ci`).
    *   Construcción de React (`npm run build`).
    *   Copia de archivos a Nginx.
    *   Inicio del servidor.

## Verificación
Accede a tu dominio (`https://app.angelsonwatch.com`).
*   Deberías ver la pantalla de Login.
*   Abre la consola del navegador (F12) -> Network. Intenta hacer login.
*   Verifica que las peticiones se envíen a la URL correcta (`https://api.angelsonwatch.com/...`).

## Solución de Problemas

### Error 404 al recargar la página
Si navegas a `/dashboard` y recargas la página, y obtienes un 404 de Nginx:
*   **Causa:** Nginx está intentando buscar un archivo llamado `dashboard` en lugar de servir `index.html`.
*   **Solución:** El archivo `nginx.conf` que creé ya incluye la regla `try_files $uri /index.html;` para solucionar esto. Verifica que este archivo se haya copiado correctamente (revisa el Dockerfile).

### Mapas en blanco o error "ApiNotActivatedMapError"
*   Verifica que `REACT_APP_GOOGLE_MAPS_KEY` sea válida y tenga habilitadas las APIs "Maps JavaScript API" y "Geocoding API" en la consola de Google Cloud.

### Error de Conexión (Network Error)
*   Verifica que `REACT_APP_API_ROUTE` no tenga una barra `/` al final.
*   Asegúrate de que el backend tenga configurado `CORS_ORIGINS` incluyendo el dominio de este frontend.
