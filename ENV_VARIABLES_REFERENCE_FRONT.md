# Referencia de Variables de Entorno - Angels on Watch Frontend

Este documento detalla el propósito y uso de cada variable de entorno encontrada en el código fuente del proyecto `AoW-front`.

## 1. Conexión con Backend (API)
Estas variables configuran cómo el frontend se comunica con el servidor backend.

*   **`REACT_APP_API_ROUTE`**
    *   **Uso:** Define la URL base de la API REST del backend (ej. `https://api.angelsonwatch.com`).
    *   **Ubicación:** `src/setupAxios.js`.
    *   **Lógica:** Si no está definida, el código intenta inferir la URL basándose en si se está ejecutando en `localhost`, una IP privada (LAN) o un dominio de producción.

*   **`REACT_APP_WS_ROUTE`**
    *   **Uso:** Define la URL para la conexión WebSocket (Socket.io).
    *   **Ubicación:** `src/data/CONSTANTS.js`.
    *   **Lógica:** Si no se define, se deriva automáticamente de `REACT_APP_API_ROUTE` cambiando `http` por `ws`.

*   **`REACT_APP_API_BASE` / `REACT_APP_S3_BASE`**
    *   **Uso:** Variables legacy o auxiliares para rutas específicas de recursos (ej. almacenamiento S3), aunque su uso principal parece haber sido reemplazado por la ruta API unificada.

## 2. Servicios de Google Maps
Configuración necesaria para renderizar mapas interactivos y usar geocodificación.

*   **`REACT_APP_GOOGLE_MAPS_KEY`**
    *   **Uso:** Clave de API de Google Maps (requiere habilitar *Maps JavaScript API* y *Geocoding API*).
    *   **Ubicación:** Componentes de mapa como `LocationPatientProfile.js`, `FormGpsFenceData.js`.

*   **`REACT_APP_GOOGLE_MAP_ID`**
    *   **Uso:** Identificador de mapa (Map ID) de Google Cloud Console. Permite configurar estilos de mapa personalizados desde la nube sin cambiar código.

## 3. Seguridad y Cifrado
Estas variables **DEBEN** coincidir exactamente con las del backend (`AoW-back/.env`) para que la comunicación sea exitosa.

*   **`REACT_APP_JWT_SECRET`**
    *   **Uso:** Secreto para firmar/verificar tokens JWT en el lado del cliente (aunque el frontend usualmente solo los decodifica).
    *   **Ubicación:** `src/utils/TokenUtils.js`.

*   **`REACT_APP_PAYLOAD_SECRET`**
    *   **Uso:** Clave AES para encriptar/desencriptar los datos sensibles ("payload") que viajan dentro de los tokens o respuestas de la API.
    *   **Ubicación:** `src/utils/TokenUtils.js`.

## 4. Configuración de la Aplicación (Feature Flags)
Variables que modifican el comportamiento o habilitan funcionalidades específicas.

*   **`REACT_APP_ONLINE_THRESHOLD_MS`**
    *   **Uso:** Tiempo en milisegundos (por defecto 15 minutos = `900000`) tras el cual un paciente/dispositivo se marca visualmente como "Offline" o "Desconectado" si no se ha recibido señal.
    *   **Ubicación:** `src/components/patients/subcomponents/CardPatient.js`.

*   **`REACT_APP_FEATURE_GEOFENCE`**
    *   **Uso:** Interruptor (true/false) para mostrar u ocultar la funcionalidad de configuración de Geovallas (Geofence) en el formulario de pacientes.
    *   **Ubicación:** `src/components/patients/formCreatePatient/FormCreatePatient.js`.

*   **`REACT_APP_FORCE_WATCH`**
    *   **Uso:** Variable de depuración o modo forzado para simular monitoreo continuo o activar logs específicos de "WatchService".

*   **`REACT_APP_DISABLE_SW`**
    *   **Uso:** Si se establece en `1` o `true`, desactiva y des-registra el Service Worker (PWA). Útil en desarrollo para evitar problemas de caché agresivo.
    *   **Ubicación:** `src/index.js`, `copy-service-worker.js`.

## 5. Tooling y Build (Create React App / Webpack)
Variables reservadas que afectan el proceso de compilación.

*   **`NODE_ENV`**
    *   **Uso:** Estándar de Node.js (`development`, `production`, `test`). Define optimizaciones de React.
*   **`VERCEL_ENV`**
    *   **Uso:** Detecta si el despliegue es en Vercel (`production`, `preview`) para ajustar lógica de entorno en `copy-service-worker.js`.
*   **`DISABLE_ESLINT_PLUGIN`**
    *   **Uso:** Si es `true`, evita que los errores de ESLint rompan el build de producción.
    *   **Ubicación:** `config-overrides.js`.
*   **`GENERATE_SOURCEMAP`**
    *   **Uso:** Si es `false`, no genera archivos `.map` en el build final (ahorra espacio y oculta código fuente en producción).
    *   **Ubicación:** `config-overrides.js`.
