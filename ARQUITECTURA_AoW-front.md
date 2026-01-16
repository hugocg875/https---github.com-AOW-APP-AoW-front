# AoW-front – Arquitectura del frontend

Este documento resume cómo está organizado y cómo funciona el frontend de **Angels On Watch** (`AoW-front`). La idea es que puedas retomar el desarrollo rápidamente entendiendo los módulos clave y los flujos principales (login, navegación, pacientes, dispositivos, eventos, videollamadas, etc.).

---

## 1. Stack y entrada de la app

- **Stack principal**
  - React 18
  - Chakra UI (UI y sistema de diseño)
  - React Router DOM v6 (enrutado)
  - Redux Toolkit (estado global)
  - Axios (cliente HTTP, con interceptores)
  - i18next + react-i18next (traducciones)
  - Service Worker + Workbox (PWA/offline)

- **Punto de entrada**: [`src/index.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/index.js)
  - Monta la app en `#root`.
  - Envuelve con:
    - `<BrowserRouter>` (React Router).
    - `<Provider store={store}>` (Redux).
    - `<PwaInstallProvider>` (contexto para sugerir instalación PWA).
  - Importa `./setupAxios` para configurar Axios (baseURL, interceptores).
  - Registra el Service Worker con lógica especial:
    - En dominio `dev.angelsonwatch.com` o si `REACT_APP_DISABLE_SW=1`, desregistra cualquier SW, limpia caches y recarga una sola vez.
    - En otros casos, registra el SW y, si hay una nueva versión, hace `SKIP_WAITING` y recarga.

- **Componente raíz**: [`src/App.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/App.js)
  - Envuelve todo con `ChakraProvider` y el tema custom `aowTheme`.
  - Inicializa la autenticación disparando `bootstrapAuth()` al montar.
  - Mientras `auth.ready` es `false`, muestra una pantalla de carga global (spinner + texto traducido).
  - Cuando `ready` es `true`, renderiza el árbol de rutas (`<AppRoutes />`).

---

## 2. Configuración de Axios y baseURL

Archivo clave: [`src/setupAxios.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/setupAxios.js)

- Resuelve `BASE_URL` para Axios con esta prioridad:
  1. `REACT_APP_API_ROUTE` (env).
  2. `API_ROUTE` desde [`src/data/CONSTANTS.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/data/CONSTANTS.js).
  3. Si el host es IP privada/LAN (`10.x`, `192.168.x`, `172.16-31`) o `localhost`, fuerza `http://<host>:3333`.
- Configura:
  - `axios.defaults.baseURL = BASE_URL`.
  - `axios.defaults.withCredentials = true` (para cookies de sesión).
- Interceptor de **request**:
  - Añade `Authorization: Bearer <token>` desde `localStorage` si existe y no está ya presente.
- Interceptor de **response**:
  - Si la respuesta viene de `/auth/login` o `/update/selectedCenter/...` y trae `data.token`, lo guarda en `localStorage` y lo inyecta en `axios.defaults.headers.common.Authorization`.
  - En errores 401 limpia el token de `localStorage` y del header global.
- Exporta `getApiBase()` para que otros módulos puedan saber la base URL efectivamente usada.

Además, algunos servicios especializados usan instancias propias de Axios (por ejemplo, [`EmergencyButtonsServices`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/EmergencyButtonsServices.js)), pero la lógica general de token y cookies es coherente: siempre se intenta enviar el JWT en `Authorization` y mantener las cookies de sesión.

---

## 3. Estado global: Redux

### 3.1. Store

Archivo: [`src/redux/store/store.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/redux/store/store.js)

- Usa `configureStore` de Redux Toolkit.
- Reducers registrados:
  - `auth`: autenticación y usuario actual ([`AuthReducer`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/redux/reducers/AuthReducer.js)).
  - `selectedCenter`: centro seleccionado por el usuario ([`SelectCenterReducer`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/redux/reducers/SelectCenterReducer.js)).
  - `currentPage`: etiqueta simple de página actual ([`CurrentPage`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/redux/reducers/CurrentPage.js)).

### 3.2. Autenticación (`AuthReducer`)

Archivo: [`src/redux/reducers/AuthReducer.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/redux/reducers/AuthReducer.js)

- **Estado inicial**:
  - `ready`: indica si ya se ha decidido si hay sesión o no.
  - `isLoading`, `isSuccess`, `isError`, `message`.
  - `user`: objeto de usuario autenticado.
  - `token`: JWT o token cifrado.

- **Acciones** principales:
  - `AUTH_BOOT_START`: arranca el bootstrap.
  - `AUTH_BOOT_SUCCESS`: sesión válida, guarda usuario y token.
  - `AUTH_BOOT_DONE`: finaliza bootstrap sin usuario (no logueado).
  - `AUTH_LOGIN_OK`: login correcto, guarda usuario y token.
  - `AUTH_LOGOUT_OK`: limpia usuario/token.
  - `AUTH_ERROR`: error de autenticación.

- **Helpers clave**:
  - `computeBaseURL()`:
    - Reconcilia `REACT_APP_API_ROUTE`, `getApiBase()` y `API_ROUTE`.
    - Ajusta para IPs de LAN (fuerza `http://<IP>:3333`).
  - `pickUser(obj)`: extrae el objeto usuario de varias formas de payload (`{ user }`, `{ data: { user } }`, etc.).
  - `decodeToken(token)`: usa [`TokenUtils`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/utils/TokenUtils.js) para decodificar formatos mixtos (JWT con payload cifrado, AES puro, etc.).

- **Thunks**:
  - `bootstrapAuth()`:
    - Se ejecuta una sola vez (protección con `bootOnce`).
    - No se lanza en rutas públicas (`/`, `/login`, `/signin`, `/forgot`, `/reset`).
    - Hace `GET /auth/me`:
      - Si responde 2xx, intenta extraer usuario y token (inline o decodificando).
      - Si falla, dispara `logoutOk()` y deja el estado listo sin usuario.
  - `getMe(opts)`:
    - Hace `GET /auth/me` respetando rutas públicas y presencia de JWT, salvo que `force: true`.
    - Actualiza el estado con `loginOk()` si tiene éxito; si no, hace logout.
  - `loginUser({ email, password })`:
    - `POST /auth/login` con JSON `{ email, password }`.
    - Intenta:
      1. Guardar token de la respuesta (en varias formas) y luego llamar a `getMe({ force: true })`.
      2. Si el backend devuelve usuario directamente (`user` o `data.user`), lo usa.
      3. Si solo devuelve un token, lo decodifica con `decodeToken`.
      4. Si nada de lo anterior funciona, reintenta varias veces `getMe` para soportar flujos basados en cookies/sesiones.
    - Maneja errores de red de forma diferenciada, mostrando un mensaje específico si no se puede conectar con la API.
  - `logout()`:
    - `DELETE /auth/logout` (ignora errores/404).
    - Limpia token en `localStorage` y estado `auth`.
  - `reset()`:
    - Envía `logoutOk()` para limpiar flags y usuario (se usa, por ejemplo, al entrar en la pantalla de login).

### 3.3. Selección de centro (`SelectCenterReducer`)

Archivo: [`src/redux/reducers/SelectCenterReducer.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/redux/reducers/SelectCenterReducer.js)

- Guarda en Redux y en `localStorage` el centro seleccionado:
  - `selectCenter: { centerId, name, role }`.
  - Mantiene `isLoading`, `isError`, `isSuccess`, `message`.

- Thunk `getCenter({ centerId, userId })`:
  - Si `centerId` está vacío, no hace nada.
  - Hace en paralelo:
    - `PATCH /update/selectedCenter/:centerId` (actualiza centro en back).
    - `GET /user/centers/:userId` (obtiene lista de centros codificada en un token).
  - Decodifica el token, filtra el centro por `centerId` y guarda:
    - `centerId`, `name`, `role` del usuario en ese centro.
  - En `fulfilled`:
    - Actualiza estado y persiste el centro en `localStorage`.

### 3.4. Página actual (`CurrentPage`)

Archivo: [`src/redux/reducers/CurrentPage.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/redux/reducers/CurrentPage.js)

- Slice muy simple:
  - `currentPage`: string con el nombre de la página (por defecto `'Inicio'`).
  - Acción `setCurrentPage(payload)` para actualizarlo.
  - Suele usarse para encabezados de layout o breadcrumbs.

---

## 4. Rutas y protección de acceso

### 4.1. Rutas principales

Archivo: [`src/routes/AppRoutes.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/routes/AppRoutes.js)

- Usa `React.lazy` + `Suspense` para carga diferida de casi todas las páginas.
- Estructura:
  - Rutas **públicas**:
    - `/` → `Login` (pantalla de inicio de sesión).
    - `/logout` → página que gestiona el logout (limpia sesión).
  - Rutas **privadas** (bajo `<AuthGuard />` y `<LayoutMenu />`):
    - `/home` → panel principal de pacientes y eventos.
    - `/graphs` → gráficas históricas de constantes vitales.
    - `/patients` → gestión/listado de pacientes.
    - `/users` → gestión de usuarios.
    - `/centers` → gestión de centros.
    - `/smartwatches` → gestión de relojes/smartwatches.
    - `/cameras` → gestión de cámaras.
    - `/emergencybuttons` → gestión de botones de emergencia.
    - `/events` → selector de tipo de eventos.
    - `/events/smartwatch` → listado de eventos de smartwatch.
    - `/events/emergency-button` → listado eventos de botones SOS.
    - `/meeting` → página puente hacia la app de videollamada legacy.
  - Ruta catch-all:
    - `*` → `PageError` (página de error genérica).

- La envoltura `PrivateShell` combina:
  - `AuthGuard` (protege por autenticación).
  - `LayoutMenu` (layout con sidebar, topbar y footer).

### 4.2. Guard de autenticación

Archivo: [`src/routes/authGuard/auth.guards.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/routes/authGuard/auth.guards.js)

- `PrivateRoute`:
  - Lee `ready` y `user` de `state.auth`.
  - Si `ready` es `false`, dispara `bootstrapAuth()` y **no renderiza nada** (App.js enseña el loader global).
  - Si `ready` es `true` y `user` es `null`, redirige a `/` (`<Navigate />`) manteniendo `state.from`.
  - Si hay usuario, renderiza `<Outlet />` (las rutas hijas).

---

## 5. Layout y navegación

### 5.1. Layout principal

Archivo: [`src/components/general/LayoutMenu.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/components/general/LayoutMenu.js)

- Es un wrapper muy ligero que envuelve las páginas privadas con:
  - [`SidebarWithHeader`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/components/general/sidebarWithHeader/SidebarWithHeader.js)
    - Sidebar de navegación lateral.
    - Top navbar para móviles (`MobileNav`).
    - Footer.
    - Controla el drawer lateral en móvil con `useDisclosure()`.
    - Solo se muestra el menú si `auth.isSuccess` es `true` (usuario logueado).

- La estructura típica de una página privada es:
  - Layout general + sidebar.
  - Encabezado superior con nombre de la sección.
  - Contenido scrollable, pensado para tablas, tarjetas, formularios, etc.

### 5.2. Internacionalización

Archivo: [`src/i18n.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/i18n.js)

- Registra recursos de traducción para varios idiomas (`en`, `es`, `ar`, `de`, `fr`, `it`, `ru`, `pt`).
- Usa `i18next-browser-languagedetector` para detectar idioma del navegador.
- `fallbackLng: 'es'`.
- `escapeValue: false` (React ya escapa).

- En la pantalla de login, tras autenticarse:
  - Si `user.language` está definido, se hace `i18n.changeLanguage(user.language)` dinámicamente.

---

## 6. Servicios (comunicación con el backend)

Los servicios encapsulan las llamadas HTTP al backend. Muchos endpoints devuelven un `token` con los datos cifrados; para descodificar/encodificar se usa [`TokenUtils`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/utils/TokenUtils.js).

### 6.1. Utilidad de tokens

Archivo: [`src/utils/TokenUtils.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/utils/TokenUtils.js)

- Usa:
  - `jwt-encode` + `jwt-decode`.
  - `crypto-js` (AES) para cifrar/descifrar payloads.
- `encodePayload(obj)` / `decodePayload(data)`:
  - Cifran/descifran objetos usando `PAYLOAD_SECRET` del `.env`.
- `decodeToken(token)`:
  - Si parece un JWT:
    - Lo decodifica con `jwtDecode`.
    - Si el payload interno viene como string (`data` o `user`), intenta descifrarlo como AES.
  - Si no es JWT, lo trata directamente como AES.
- `encodeToken(data)`:
  - En producción (según `NODE_ENV`, dominio `*.angelsonwatch.com` o `VERCEL_ENV`):
    - Genera un JWT con claims `iat` y `exp` y payload cifrado.
  - En desarrollo:
    - Devuelve solo el AES (modo legacy).

### 6.2. Pacientes

Archivo: [`src/services/PatientServices.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/PatientServices.js)

- **Listado y detalle**:
  - `getAllPacients(opts)`:
    - `GET /patient/all`.
    - Opciones:
      - `signal`: AbortController para cancelar peticiones.
      - `silent`: si `false`, muestra toasts de error; si `true`, no.
      - `retry`: reintenta una vez si el backend devuelve `"Missing session params."`.
    - Devuelve un array de pacientes (decodificando el `token` o leyendo `data`).
  - `getAllPacientsToCenter(centerId, deviceType)`:
    - Devuelve pacientes no asignados a cierto tipo de dispositivo (smartwatch, cámara, botón SOS).
  - `getPatient(patientId)`:
    - `GET /patient/:patientId`, decodificando el token.

- **Creación/edición**:
  - `createPatient(data)`:
    - Crea paciente con un `FormData` que incluye:
      - Archivo `file` (foto), si se pasa.
      - `token` cifrado con el resto de campos.
  - `updatePatient(data, patientId)`:
    - Similar a `createPatient`, pero con `PATCH /patient/update/:id`.
    - Soporta actualizar solo parte de los datos y opcionalmente la foto.
  - `deletedPatient(patientId)` y `restorePatient(patientId)`:
    - Marcan como borrado/restauran un paciente.

- **Smartwatch / botón SOS asociados al paciente**:
  - `getDataSmartWatchPatient(imeiOrWatch)`:
    - `GET /watch/get/all/data/:imei` con IMEI normalizado.
  - `getDataEmergencyButtonPatient(imei, { silent })`:
    - `GET /emergencybutton/get/all/data/:imei`.
  - `getDataSmartWatchRefreshPatient(imei, payload, opts)`:
    - `POST /watch/socket/update/vitalsAndLocationData/:imei`.
    - Fuerza actualización de vitals y localización vía socket.
  - `getDataEmergencyButtonRefreshPatient(imei)`:
    - `POST /emergencybutton/socket/location/:imei`.

- **Constantes vitales históricas**:
  - `getAllPatientVitalsData(patientId, initiateDate, endDate, source?)`:
    - `POST /patient/get/all/vitalsData/:patientId`.
    - Payload: `{ initiateDate, endDate, source? }`.
    - Devuelve un token con arrays de vitals y temperaturas.
    - Se usa extensamente en la pantalla de gráficas.

- **Informes y ficheros**:
  - `uploadPatientReport(dni, file, { type, title, timestamp })`.
  - `getReports(dni)` y `getReportsRange(dni, from, to, opts)`.
  - `uploadCustomPatientFile(...)`: versión más flexible que permite título opcional.

- **Otros comandos**:
  - `sendFindMyWatchCommand(imei)`:
    - Envia un comando para que el reloj suene/vibre.
  - `resetPatientSteps(patientId)` y `resetStepsSmartwatch(imei)`:
    - Resetean contador de pasos.
  - `togglePauseSteps(patientId, paused)`:
    - Pausa o reanuda el conteo de pasos en el backend.

### 6.3. Relojes / Smartwatches

Archivo: [`src/services/WatchService.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/WatchService.js)

- **CRUD básico**:
  - `getAllWatches()`, `getWatchById(id)`, `getWatchByImei(imei)`.
  - `getAllWatchesToCenter(centerId)`.
  - `createWatch(data)`, `updateWatch(data)`, `deleteWatch(watchId)`.
  - `assingSmartWatch({ watchId, centerId, patientId })`: asigna reloj a paciente/centro.

- **Videollamada**:
  - `requestVideoCall(watchImei)`:
    - `POST /watch/socket/videocall/send-request/:watchImei`.

- **Detección de namespace y endpoints de localización**:
  - La API de reloj puede estar montada en `/watch` o `/smartwatches`.
  - Función `pickBase()`:
    - Prueba `/watch/all` y `/smartwatches/all` para ver cuál responde 2xx.
    - Cachea el resultado para toda la sesión.
  - `forceWatchLocation(imei, opts)`:
    - Fuerza al reloj a publicar ubicación (solo si:
      - El host es `*.angelsonwatch.com`.
      - `REACT_APP_FORCE_WATCH === 'true'`).
    - Usa endpoint `/<base>/socket/update/location/:imei`.
    - Si recibe 404/405, marca el endpoint como no soportado y no reintenta.
  - `getWatchLastLocation(imei, opts)`:
    - Detecta y memoriza el endpoint correcto para obtener la última ubicación.
    - Tipos que prueba:
      - `last` → `<base>/location/last/:imei`.
      - `path` → `<base>/location/:imei`.
      - `query` → `<base>/location?imei=...`.
      - `eb-last` → `/emergencybutton/get/last/location/:imei`.
      - `eb-all` → `/emergencybutton/get/all/data/:imei`.
    - Normaliza el payload a un objeto `{ lat, lon, accuracy, ts }`.
    - Cachea el tipo detectado en `sessionStorage` para no repetir pruebas.

### 6.4. Botones de emergencia

Archivo: [`src/services/EmergencyButtonsServices.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/EmergencyButtonsServices.js)

- Usa una instancia independiente de Axios (`http`) con:
  - `baseURL` derivada de `REACT_APP_API_BASE` o `REACT_APP_API_ROUTE` o el propio host del frontend.
  - `withCredentials: true`.
  - Interceptor de request que injecta `Authorization` si hay token en `localStorage`.

- **CRUD**:
  - `getAllEmergencyButtons()`, `getEmergencyButtonById(id)`, `getEmergencyButtonByImei(imei)`.
  - `getAllEmergencyButtonsToCenter(centerId)`.
  - `createEmergencyButton(data)`, `updateEmergencyButton(data)`, `deleteEmergencyButton(id)`.
  - `assignEmergencyButton({ emergencyButtonId, centerId, patientId })`.

- **Videollamada / configuración**:
  - `requestVideoCallEmergencyButton(imei)`:
    - Solicita videollamada desde un botón SOS.
  - `setSOSNumbersEmergencyButton(imei, phoneNumbers)`:
    - Configura números SOS del dispositivo.
  - `setCenterSmsNumberEmergencyButton(imei, phoneNumber)`:
    - Configura número SMS del centro para alertas.

- Además, el fichero incluye lógica avanzada para **forzar ubicación** de EB (detección de endpoint, memo, cooldown) de forma similar a los relojes, evitando saturar el backend con llamadas a endpoints no soportados.

### 6.5. Otros servicios

Existen servicios adicionales para:

- **Centros**: [`CenterServices.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/CenterServices.js)
- **Usuarios**: [`UserServices.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/UserServices.js)
- **Cámaras**: [`CameraServices.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/CameraServices.js)
- **Recordatorios y horarios**: [`ReminderServices.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/ReminderServices.js), [`ScheduleServices.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/ScheduleServices.js)
- **Eventos**: [`EventServices.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/services/EventServices.js)

Aunque no se detallan aquí uno a uno, siguen el mismo patrón:

- Deserializar datos desde tokens (`decodeToken`) cuando el backend los envía cifrados.
- Exponer funciones con nombres altos nivel (`getAllEventsNotRead`, `markAsReadEvent`, etc.) usadas por las páginas.
- Mostrar errores al usuario con toasts traducidos (`errorToast` + i18next).

---

## 7. Páginas clave

### 7.1. Login

Archivo: [`src/components/Login.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/components/Login.js)

- Formulario con email y password, construido con Chakra UI.
- Valida:
  - Campos requeridos.
  - Formato de email con `checkEmail`.
- En `submit`:
  - Despacha `loginUser({ email, password })`.
- Maneja `auth.isLoading`, `auth.isError`, `auth.message` para mostrar un spinner y toasts amigables.
- Si `user` existe tras login:
  - Cambia el idioma según `user.language` (si está definido).
  - Redirige a `/home`.

### 7.2. Home (panel de pacientes y eventos en tiempo casi real)

Archivo: [`src/pages/Home.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/pages/Home.js)

Funciona como un dashboard que combina:

- **Listado de pacientes**:
  - Usa `getAllPacients({ silent: true })` para traer todos los pacientes y luego filtra:
    - Excluye borrados (`deletedAt`).
    - Si el usuario no es admin ni corporación, filtra por `centerId` (centro seleccionado).
  - Los pacientes se mapean a tarjetas con:
    - Foto (desde S3, con querystring de versión cuando hay `photoUpdatedAt`).
    - Nombre y dispositivos asociados.
    - Estado de conexión del smartwatch y/o botón SOS.
    - Contacto (nombre, email, teléfono con enlace `tel:`).

- **Búsqueda y filtrado**:
  - Barra de búsqueda por nombre/apellidos con debounce.
  - Normalización de acentos para búsquedas más tolerantes.

- **Eventos no leídos**:
  - Usa `getAllEventsNotRead({ silent: true })` y agrupa por paciente.
  - Asigna una prioridad por tipo de evento (`FALLDOWN`, `SHOCK`, `GEO_FENCE`, etc.) para ordenar.
  - Permite expandir una tarjeta de paciente para ver eventos pendientes:
    - Cada evento muestra:
      - Título traducido.
      - Valor principal (`BPM`, `%`, presión `mmHg`, temperatura, metros fuera de geovalla, etc.).
      - Fecha/hora y el texto “hace X” calculado con utilidades de fecha.
    - Botón para marcar evento como leído (`markAsReadEvent(eventId)`).

- **Vitales actuales por paciente**:
  - En cada tarjeta se muestran:
    - Pulsaciones (heart rate).
    - Oxígeno (SpO2).
    - Presión arterial.
  - El color y animaciones de los iconos dependen del rango:
    - “Normal”, “Warning” o “Danger”.
  - Si hay histórico disponible, se puede hacer clic en cada métrica para abrir el modal de paciente en la pestaña de gráficas históricas (`ViewPatientModal` + evento `historical-focus`).

- **Batería del reloj**:
  - Muestra un icono de batería con color y tooltip contextual:
    - Desconectado, sin datos de batería o porcentaje actual.

- **Modales de detalle/edición**:
  - `ViewPatientModal`: ficha completa del paciente (perfil, vitals, geolocalización, etc.).
  - `FormModalPatient`: modal para editar datos del paciente existente.

En conjunto, `Home` concentra la información en tiempo casi real de pacientes, sus dispositivos y eventos relevantes, con polling configurable y optimizaciones para no saturar cuando la pestaña está en segundo plano.

### 7.3. Gráficas históricas

Archivo: [`src/pages/Graphs.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/pages/Graphs.js)

- Permite analizar la evolución de las constantes vitales por paciente en un rango de fechas.
- Usa:
  - `getAllPacients()` para obtener pacientes activos.
  - `getAllPatientVitalsData(patientId, startDate, endDate)` para traer:
    - `vitals`: series de heartRate, oxygen, blood pressure, pasos.
    - `temperatures`: serie de temperaturas.
  - `VitalChart` (basado en Recharts) para dibujar las gráficas.

Características principales:

- Selector de **rango de fechas** (`startDate` / `endDate`).
- Selector de **tipo de gráfica**:
  - “All graphs” (todas las métricas para un solo paciente).
  - O una métrica concreta (presión, pulsaciones, oxígeno, temperatura, pasos).
- Dos vistas:
  - Vista “single” (`selectedChart === 'all'`):
    - Muestra todas las gráficas para un solo paciente, con navegación anterior/siguiente y selector por menú.
  - Vista **grid/lista** por paciente (para un solo tipo de métrica):
    - Muestra tarjetas por paciente con su avatar y la gráfica elegida.
    - Permite reordenar las tarjetas vía drag & drop (dnd-kit).
    - El orden se guarda en `sessionStorage` para persistir durante la sesión.

- En todas las vistas:
  - Se muestran de forma consistente:
    - Avatar del paciente (con versión).
    - Ubicación dentro del centro (zona, planta, habitación, cama) cuando está disponible.
    - Icono de batería del reloj con porcentaje si el dispositivo está online.
  - Al hacer clic en el avatar o el nombre se abre `ViewPatientModal`.

### 7.4. Videollamadas

#### 7.4.1. Página puente React

Archivo: [`src/pages/Meeting.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/pages/Meeting.js)

- Esta pantalla no renderiza la videollamada en React directamente, sino que:
  - Lee parámetros de la URL (`room`, `nick`, `tag`, `password`, `username`, `watchId`, `emergencyButtonId`, `type`, `prev`).
  - Si no hay `room`, cae a valores almacenados en `localStorage` (flujo legacy).
  - Si aun así no hay `room`, redirige a la ruta previa (`aow_prev_path` o `/home`).
  - Normaliza y guarda todos esos datos en `localStorage`, porque la app legacy (HTML/JS) los lee desde ahí.
  - Decide el target:
    - En móvil: `/mobile/index.html`.
    - En escritorio: `/meeting/index.html`.
  - Construye un querystring con los mismos datos y hace `window.location.replace()` al HTML legacy correspondiente.

- Mientras hace todo esto, muestra una pantalla de carga (`Spinner` + texto “Conectando a la videollamada…”).

#### 7.4.2. HTML legacy (Justalk/WebRTC)

Archivo principal: [`public/meeting/index.html`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/public/meeting/index.html)

- Es una aplicación independiente (no React) que:
  - Carga jQuery, Bootstrap, Layui, y scripts `meeting.js`, `webrtc_n.js`, `webrtc.min.js`.
  - Usa un servidor de señalización Justalk en:
    - `https://ums.justalkcloud.com:18443` (tanto para `url` como para `ws`).
  - Tiene lógica para:
    - Leer parámetros de la querystring y/o `localStorage` (`ensureLocalStorageFromQuery`).
    - Pedir permisos de cámara y micrófono (`getUserMedia`) antes de inicializar la app legacy (`connect()`).
    - Manejar modos de layout de vídeo (pantalla grande, pequeños, etc.).

- Esto permite mantener la videollamada WebRTC existente sin reescribirla en React, simplemente redirigiendo desde la ruta `/meeting`.

### 7.5. Gestión de centros, usuarios, dispositivos y eventos

Aunque hay muchos componentes, todos siguen patrones similares:

- Listados:
  - `ViewAllCenters`, `ViewAllUsers`, `ViewAllDevices`, `ViewAllCameras`, `ViewAllEmergencyButtons`, etc.
  - Usan servicios específicos (`CenterServices`, `UserServices`, `WatchService`, `CameraServices`, `EmergencyButtonsServices`) para cargar datos.
  - Apoyan filtros, paginación y acciones (editar, eliminar, restaurar).

- Formularios:
  - `FormCreateCenter`, `FormCreateUser`, `FormCreateWatch`, `FormCreateEmergencyButton`, `FormCreatePatient`.
  - Suelen usar:
    - Chakra UI para inputs, selects, etc.
    - `TokenUtils.encodeToken` para empaquetar datos complejos en un token.
    - `FormData` para subir archivos (por ejemplo, fotos de pacientes).

- Modales:
  - Patrones como `FormModalCenters`, `FormModalUsers`, `FormModalCamera`, `FormModalEmergencyButton`, etc.
  - Reutilizan formularios y servicios y se abren desde listas/tarjetas con botones de acción.

- Eventos:
  - `EventSelect` y subcomponentes en `components/events`:
    - Permiten ver eventos de smartwatch y de botón SOS.
    - Filtros por centro, paciente, tipo de evento, estado de lectura, etc.

---

## 8. PWA e instalación

### 8.1. Contexto de instalación PWA

Archivo: [`src/hooks/PwaInstallContext.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/hooks/PwaInstallContext.js)

- Implementa un contexto `PwaInstallContext` con:
  - `isInstalled`: si se ejecuta en modo standalone (PWA instalada).
  - `isInstallable`: si hay un `beforeinstallprompt` pendiente.
  - `canSuggest`: si conviene sugerir instalación (respetando un cooldown de 1 semana).
  - `promptInstall()`: lanza el prompt nativo almacenado en `deferredPrompt`.
  - `resetInstallPrompt()`: limpia el estado local.

- Lógica principal:
  - Detecta display-mode `standalone` o `window.navigator.standalone` (iOS).
  - Escucha evento `appinstalled` para marcar como instalado.
  - Escucha `beforeinstallprompt`, lo intercepta (`preventDefault`) y guarda el evento para lanzarlo más adelante cuando la UI lo decida.
  - Usa `localStorage` (`pwa.lastPromptAt`) para no mostrar el prompt demasiado a menudo.

### 8.2. Service Worker

Archivo: [`src/serviceWorkerRegistration.js`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/src/serviceWorkerRegistration.js)

- Funciones:
  - `register(config)`:
    - Registra `service-worker.js` en producción o en host no-localhost.
    - En localhost, verifica si el SW existe y, si no, lo desregistra para evitar estados inconsistentes.
  - `unregister()`:
    - Desregistra el SW en caso necesario (se usa en el bootstrap condicional de `index.js`).

- El proyecto además define scripts y tooling Workbox en `package.json` para la generación/copia de SW (`copy-service-worker.js`, `workbox-webpack-plugin`, etc.).

---

## 9. Estilo de código y tooling

- El proyecto está basado en `create-react-app` pero usando `react-app-rewired` para personalizar la configuración.
- En [`package.json`](file:///home/jasael/projects/work/angels_on_watch/old-github/AoW-front/package.json) hay scripts útiles:
  - `start`: arranca el servidor de desarrollo.
  - `build` / `vercel-build`: builds de producción (con opciones para desactivar sourcemaps o ESLint en CI).
  - `test`: pruebas con `react-app-rewired test`.
  - `lint`: `eslint --fix . --ext .js,.jsx` (revisa y corrige estilo de código).
  - `format`: `prettier --write .`.
- ESLint está configurado con:
  - `react-app` + `react-app/jest`.
  - Reglas adicionales de `standard`, `import`, `promise`, `react`, etc.

---

## 10. Resumen de flujos importantes

### 10.1. Login y autenticación

1. Usuario abre `/` → se renderiza `Login`.
2. `App` lanza `bootstrapAuth()`:
   - Si la ruta es pública, marca `ready` sin consultar al backend.
   - Si la ruta es privada, intenta `GET /auth/me` y decide si hay sesión.
3. En login:
   - `loginUser()` hace `POST /auth/login`.
   - Guarda token en `localStorage` y en el header de Axios si procede.
   - Llama a `getMe()` para obtener el usuario actual.
   - Cambia idioma si `user.language` está definido.
   - Navega a `/home`.
4. `AuthGuard` protege todas las rutas privadas verificando `auth.ready` y `auth.user`.

### 10.2. Carga de pacientes, eventos y vitals

1. `Home` usa `getAllPacients()` para cargar pacientes activos.
2. Filtra por centro cuando corresponde.
3. Muestra tarjetas de pacientes con:
   - Dispositivos asignados (smartwatch, botón SOS).
   - Estado de conexión y batería.
   - Contacto.
4. Cada 30s (cuando la pestaña está visible), `Home` refresca la lista de pacientes/vitals.
5. Cada 5s, `Home` consulta eventos no leídos (`getAllEventsNotRead`) y los agrupa por paciente.
6. El usuario puede:
   - Abrir modales de detalle/edición.
   - Marcar eventos como leídos.
   - Ver gráficas históricas a través de `Graphs` o del modal de paciente.

### 10.3. Videollamadas

1. Desde la UI (por ejemplo, al gestionar un reloj o un botón SOS), se solicita una videollamada mediante los servicios (`requestVideoCall`, `requestVideoCallEmergencyButton`).
2. El backend prepara sala y parámetros, y la UI redirige a `/meeting` con los datos necesarios.
3. La página `Meeting`:
   - Lee parámetros de URL y/o `localStorage`.
   - Los normaliza, persiste y elige el HTML adecuado (`/meeting` o `/mobile`).
   - Redirige al HTML legacy pasándole los datos también por querystring.
4. El HTML legacy pide permisos de cámara/micrófono y ejecuta la lógica de conexión con Justalk/WebRTC (`connect()`).

---

Con este documento deberías tener una visión completa de cómo está organizado el frontend de **Angels On Watch**, cómo se autentica contra el backend, cómo carga y presenta datos de pacientes/dispositivos/eventos, y cómo integra la capa de videollamadas legacy y la funcionalidad PWA. Si quieres profundizar en algún módulo concreto (por ejemplo, sólo en eventos o sólo en mapas), se puede hacer un zoom adicional sobre esos componentes y servicios específicos.

