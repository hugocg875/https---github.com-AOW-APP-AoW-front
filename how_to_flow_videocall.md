1. Visión general

- La videollamada se apoya en tres piezas :
  - El panel web (React) que inicia la llamada y abre la sala de vídeo.
  - El backend (Node/Express) que:
    - Verifica el dispositivo (reloj / botón SOS).
    - Envía comandos TCP al dispositivo para que se conecte a la sala.
  - El dispositivo (reloj/botón), que entiende comandos como PWEBVCALL y abre su cliente de vídeo (Justalk/SDK del fabricante) al room que le indique el backend.
- El backend no transporta el audio/vídeo ; solo “negocia” con el dispositivo a través de comandos TCP. El vídeo en el navegador lo gestiona la app legacy ( public/js/meeting.js ) conectada a un servicio de videoconferencia (Justalk).
2. Flujo completo para un reloj (SmartWatch)

1. El usuario del panel inicia la videollamada
- En el frontend, alguna pantalla (p.ej. detalle del reloj) llama a:
  
  - WatchService.requestVideoCall
  ```
  // simplificado
  requestVideoCall(watchImei) => POST /watch/socket/videocall/
  send-request/:watchImei
  ```
- Esta petición va autenticada con el JWT (interceptor global de Axios) si aplica.
2. El backend recibe la petición HTTP
- Ruta: SmartWatches.routes
  
  - POST /watch/socket/videocall/send-request/:imei → updateSendRequestVideoCall
  - POST /watch/socket/videocall/cancel-request/:imei → updateSendCancelRequestVideoCall
  - POST /watch/socket/videocall/refuse-request/:imei → updateSendRefuseRequestVideoCall
- Controlador: SmartWatches.controller
  
  - updateSendRequestVideoCall :
    - Normaliza el IMEI ( normalizeImeiInput ).
    - Comprueba que exista el reloj en BD ( getWatchByImei ).
    - Construye:
      - user = imei.toString()
      - room = user + '_AoW' → por ejemplo 1234567890_AoW
      - tag = '123456' (código fijo).
    - Llama a sendRequestWatchForVideoCall(imei, user, room, tag) .
3. El backend manda un comando TCP al reloj
- En sockets/send.js :
  
  ```
  const sendRequestWatchForVideoCall = (imei, user, room_num, tag) 
  => {
    const command = `PWEBVCALL,${user},${room_num},${tag}`;
    return sendCommand(imei, command);
  };
  ```
- sendCommand construye el mensaje en formato del fabricante y lo envía por el socket TCP al reloj conectado.
- El firmware del reloj, al recibir PWEBVCALL , sabe que debe:
  
  - Abrir el cliente de videollamada.
  - Conectarse a la sala room_num (p.ej. 1234567890_AoW ) en el servicio de vídeo (Justalk / nube del proveedor).
4. El navegador abre la sala de videollamada
- En el frontend hay una ruta /meeting descrita en el .md:
  
  - Meeting.js (React) es un puente :
    - Lee room , nick , tag , password , username , watchId , emergencyButtonId , type , prev de:
      - La querystring o
      - localStorage (flujo legacy).
    - Los normaliza y los guarda en localStorage con claves meetRoomId , meetNickName , etc.
    - Según el user-agent:
      - Si es móvil → redirige a /mobile/index.html .
      - Si es escritorio → redirige a /meeting/index.html .
    - Pasa también los datos por querystring.
- En esos HTML se carga public/js/meeting.js :
  
  - Lee de localStorage ( meetUsername , meetRoomId , meetTag , meetPassword , meetWatchId ).
  - Usa el APPKEY_config de Justalk y esos parámetros para unirse a la misma sala que el reloj.
  - El vídeo y audio se gestionan enteramente en este cliente JS + SDK de Justalk.
5. Colgar / cancelar la llamada
- Al pulsar el botón de colgar en el HTML legacy:
  
  - meeting.js :
    
    - Llama a discon() (cierra la conexión de vídeo).
    - Hace un fetch POST a:
      
      - https://api.angelsonwatch.com/watch/socket/videocall/cancel-request/:watchImei
    - El backend ejecuta updateSendCancelRequestVideoCall , que construye:
      
      ```
      PWEBVCALLCANCEL,<user>,<tag>
      ```
      y lo manda al reloj vía TCP.
    - El reloj recibe PWEBVCALLCANCEL y cierra su lado de la videollamada / aviso de llamada.
- Si el reloj o el botón rechazan, el firmware envía algo que se traduce en un POST a /videocall/refuse-request , y el backend usa sendRefuseRequestWatchForVideoCall → PWEBVCALLREFUSE,... , así ambos extremos se enteran del rechazo.
3. Flujo para botón SOS (EmergencyButton)

Es casi igual que para el reloj, pero con endpoints y servicios específicos.

1. El panel solicita videollamada SOS
- Servicio front: EmergencyButtonsServices.requestVideoCallEmergencyButton
  
  ```
  requestVideoCallEmergencyButton(imei) =>
    POST /emergencybutton/socket/videocall/send-request/:imei
  ```
- Este servicio usa una instancia http de Axios con:
  
  - baseURL que puede ser API externa ( REACT_APP_API_BASE o REACT_APP_API_ROUTE ).
  - Authorization: Bearer <token> inyectado en cada request.
2. Backend: rutas protegidas
- En EmergencyButtons.routes :
  
  - POST /emergencybutton/socket/videocall/set-contact/:imei
  - POST /emergencybutton/socket/videocall/delete-contact/:imei
  - POST /emergencybutton/socket/videocall/send-request/:imei
  - POST /emergencybutton/socket/videocall/cancel-request/:imei
  - POST /emergencybutton/socket/videocall/refuse-request/:imei
  - Todas pasan por verifyUser (requiere sesión/JWT válido).
3. Controladores
- En EmergencyButtons.controller :
  
  - updateSendRequestVideoCall :
    
    - Usa el imei como user .
    - room = imei + '_AoW' .
    - tag = '123456' .
    - Verifica el dispositivo con getEmergencyButtonByImeiService .
    - Envia PWEBVCALL,... con sendRequestWatchForVideoCall .
  - updateSendCancelRequestVideoCall :
    
    - Similar, pero manda PWEBVCALLCANCEL,... .
  - updateSendRefuseRequestVideoCall :
    
    - Recibe user y tag en el body y manda PWEBVCALLREFUSE,... .
4. Configuración de contactos
- Para ambos tipos de dispositivos hay rutas de contactos:
  
  - En relojes: set-contact / delete-contact → WEBCONTACT / WEBCONTACTDEL vía sendSetTheContacts y sendDeleteTheContacts .
  - En botones SOS: mismas ideas, pero en EmergencyButtons.controller .
- Eso configura en el dispositivo qué contactos de “web” pueden participar en la videollamada.
4. Qué hace exactamente el backend vs el frontend

- Backend :
  
  - Expone endpoints HTTP claros:
    - POST /watch|emergencybutton/socket/videocall/send-request/:imei
    - POST /watch|emergencybutton/socket/videocall/cancel-request/:imei
    - POST /watch|emergencybutton/socket/videocall/refuse-request/:imei
    - POST .../set-contact/:imei y .../delete-contact/:imei .
  - Valida:
    - IMEI normalizado.
    - Que el dispositivo exista en BD.
    - Que el usuario esté autenticado (en rutas de botones y, en general, en apps reales).
  - Traduce la acción a comandos TCP:
    - PWEBVCALL → iniciar videollamada web.
    - PWEBVCALLCANCEL → cancelar.
    - PWEBVCALLREFUSE → rechazar.
  - No gestiona codecs, ni WebRTC, ni layouts de vídeo.
- Frontend :
  
  - Proporciona los botones de UI y llama a los servicios requestVideoCall* .
  - Redirige a /meeting para abrir la experiencia de videollamada.
  - Meeting.js + meeting.js se encargan de levantar el cliente de Justalk:
    - Conectan a la sala ( room ).
    - Gestionan micro, cámara, compartir pantalla, layouts, etc.
  - Cuando cuelgas, además de cerrar la UI de vídeo, hace el POST de cancelación para que el dispositivo pare de intentar la llamada.
5. Resumen mental del flujo

Si lo quieres pensar “de memoria”, sería algo así:

- Panel → Frontend:
  
  - “Quiero videollamada con el reloj X” → requestVideoCall(X) .
- Frontend → Backend (HTTP):
  
  - POST /.../videocall/send-request/X .
- Backend → Dispositivo (TCP):
  
  - PWEBVCALL,<user=X>,<room=X_AoW>,<tag=123456> .
- Dispositivo:
  
  - Abre su app de vídeo y se conecta a room = X_AoW .
- Frontend:
  
  - Abre /meeting → redirige a HTML legacy → Justalk se conecta a room = X_AoW .
- Al colgar:
  
  - Frontend manda POST /.../videocall/cancel-request/X .
  - Backend manda PWEBVCALLCANCEL,... al dispositivo.
Con esto deberías tener una imagen clara de cómo encajan lo que ves en los dos .md (rutas y servicios) con la lógica real del código de videollamadas. Si quieres, el siguiente paso puede ser dibujar un diagrama rápido de secuencia o te puedo ayudar a documentarlo como “paso a paso” específicamente para onboarding de nuevos devs.