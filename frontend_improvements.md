# Reporte de Mejoras: Proyecto Angels on Watch Frontend (AoW-front)

Este documento analiza el estado actual del proyecto frontend y propone mejoras estratégicas en arquitectura, herramientas y patrones de diseño.

## 1. Arquitectura y Tooling

### Migración de CRA a Vite (Prioridad Alta)
*   **Estado Actual:** El proyecto usa `react-scripts` (Create React App) con `react-app-rewired`. CRA está actualmente en modo de mantenimiento y se considera obsoleto para nuevos desarrollos.
*   **Problema:** Tiempos de inicio de servidor de desarrollo lentos, builds pesados y configuración difícil de personalizar.
*   **Propuesta:** Migrar a **Vite**.
    *   **Beneficios:** Inicio instantáneo (HMR), builds optimizados con Rollup, mejor manejo de variables de entorno y soporte nativo para TypeScript/JSX moderno.
    *   **Acción:** Reemplazar `react-scripts` por `vite` y mover `index.html` a la raíz.

### Adopción de TypeScript (Prioridad Media/Alta)
*   **Estado Actual:** El proyecto está escrito en JavaScript estándar (`.js`).
*   **Problema:** Falta de tipado estático, lo que aumenta la probabilidad de errores en tiempo de ejecución ("Cannot read property of undefined"), especialmente al manejar estructuras de datos complejas como `Patients` o `SmartWatches`.
*   **Propuesta:** Migrar progresivamente a **TypeScript**.
    *   **Beneficios:** Autocompletado inteligente, detección de errores en tiempo de desarrollo, y documentación implícita de las interfaces de datos (Props, API Responses).

## 2. Gestión de Datos y API

### Optimización de la Capa de Servicios (Interceptors)
*   **Estado Actual:** En `services/PatientServices.js` (y otros), se repite el patrón:
    ```javascript
    const response = await axios.get(...);
    const { token } = response.data.data;
    return decodeToken(token); // Desencriptado manual en cada servicio
    ```
*   **Problema:** Repetición de código (DRY) y acoplamiento de la lógica de desencriptación en cada servicio.
*   **Propuesta:** Centralizar la decodificación en el **Interceptor de Respuesta** de Axios (`src/setupAxios.js`).
    *   El interceptor debería detectar si la respuesta viene encapsulada en un token, decodificarla automáticamente y devolver los datos limpios al servicio.
    *   Esto simplificaría los servicios a: `return axios.get(...)`.

### React Query (TanStack Query) vs Redux para Estado de Servidor
*   **Estado Actual:** Parece usarse Redux para almacenar datos traídos del backend (Pacientes, Dispositivos).
*   **Problema:** Redux es excelente para estado *cliente* (UI), pero verboso para estado *servidor* (caching, loading, re-fetching, deduplicación).
*   **Propuesta:** Implementar **TanStack Query (React Query)**.
    *   **Beneficios:** Manejo automático de caché, reintentos en fallo, invalidación de datos obsoletos y eliminación de mucho "boilerplate" de Redux (Actions, Reducers, Thunks para fetching).

## 3. Componentes y UI

### Lazy Loading y Code Splitting
*   **Estado Actual:** Se implementa correctamente `React.lazy` y `Suspense` en `AppRoutes.js`. ¡Excelente trabajo!
*   **Mejora:** Asegurar que los componentes pesados dentro de las páginas (ej. Mapas, Editores de Texto enriquecido) también se carguen de forma perezosa si no son visibles inicialmente.

### Hardcoded URLs y Lógica de Entorno
*   **Estado Actual:** En `setupAxios.js` hay lógica compleja con RegEx para detectar si es `localhost` o IP privada (`192.168...`) para definir la `BASE_URL`.
*   **Problema:** Frágil y difícil de mantener. Mezcla configuración con código.
*   **Propuesta:** Usar estrictamente Variables de Entorno (`.env.development`, `.env.production`).
    *   En desarrollo local, usar Proxy de Vite/Webpack para redirigir `/api` al backend, evitando problemas de CORS y lógica de IPs en el código.

## 4. Estructura de Carpetas

Se sugiere una estructura basada en "Features" (funcionalidades) en lugar de "Tipos de archivo", para mejorar la escalabilidad:

```text
src/
  features/
    auth/
      components/
      services/
      hooks/
      AuthSlice.js
    patients/
      components/
        PatientCard.js
      services/
      hooks/
        usePatients.js
  components/       <-- Componentes UI genéricos/compartidos (Botones, Layouts)
  hooks/            <-- Hooks genéricos (useDebounce, useLocalStorage)
  routes/
  utils/
```

## Resumen del Plan de Acción

1.  **Refactor Axios:** Mover la lógica de `decodeToken` al interceptor global.
2.  **Migración Vite:** Cambiar el build system para mejorar la experiencia de desarrollo (DX).
3.  **React Query:** Empezar a usar React Query para nuevos módulos o refactorizar los más complejos (ej. Dashboard de monitoreo).
4.  **TypeScript:** Iniciar la migración en los archivos de utilidades y modelos de datos.
