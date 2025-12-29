# Etapa 1: Construcción
FROM node:18-alpine as builder

WORKDIR /app

# --- Argumentos de Build (Variables de entorno requeridas por React al compilar) ---
# Deben definirse en la sección "Build Args" de Dokploy o pasarse como --build-arg

# Entorno y Configuración de Build
ARG NODE_ENV=production
ARG VERCEL_ENV=production
ARG DISABLE_ESLINT_PLUGIN=true
ARG GENERATE_SOURCEMAP=false

# API y Backend
ARG REACT_APP_API_ROUTE
ARG REACT_APP_API_BASE
ARG REACT_APP_WS_ROUTE
ARG REACT_APP_S3_BASE

# Google Maps
ARG REACT_APP_GOOGLE_MAPS_KEY
ARG REACT_APP_GOOGLE_MAP_ID

# Seguridad
ARG REACT_APP_JWT_SECRET
ARG REACT_APP_PAYLOAD_SECRET

# Features y Configuración App
ARG REACT_APP_DISABLE_SW
ARG REACT_APP_FEATURE_GEOFENCE
ARG REACT_APP_FORCE_WATCH
ARG REACT_APP_ONLINE_THRESHOLD_MS

# --- Copia de dependencias e instalación ---
COPY package*.json ./
# Usamos --legacy-peer-deps para evitar conflictos de versiones en proyectos antiguos
RUN npm ci --legacy-peer-deps

# --- Copia del código fuente ---
COPY . .

# --- Build ---
# React (CRA) "imprime" estas variables en el bundle JS final.
# Es necesario pasarlas explícitamente en el comando de build.
RUN REACT_APP_API_ROUTE=$REACT_APP_API_ROUTE \
    REACT_APP_API_BASE=$REACT_APP_API_BASE \
    REACT_APP_WS_ROUTE=$REACT_APP_WS_ROUTE \
    REACT_APP_S3_BASE=$REACT_APP_S3_BASE \
    REACT_APP_GOOGLE_MAPS_KEY=$REACT_APP_GOOGLE_MAPS_KEY \
    REACT_APP_GOOGLE_MAP_ID=$REACT_APP_GOOGLE_MAP_ID \
    REACT_APP_JWT_SECRET=$REACT_APP_JWT_SECRET \
    REACT_APP_PAYLOAD_SECRET=$REACT_APP_PAYLOAD_SECRET \
    REACT_APP_DISABLE_SW=$REACT_APP_DISABLE_SW \
    REACT_APP_FEATURE_GEOFENCE=$REACT_APP_FEATURE_GEOFENCE \
    REACT_APP_FORCE_WATCH=$REACT_APP_FORCE_WATCH \
    REACT_APP_ONLINE_THRESHOLD_MS=$REACT_APP_ONLINE_THRESHOLD_MS \
    NODE_ENV=$NODE_ENV \
    VERCEL_ENV=$VERCEL_ENV \
    DISABLE_ESLINT_PLUGIN=$DISABLE_ESLINT_PLUGIN \
    GENERATE_SOURCEMAP=$GENERATE_SOURCEMAP \
    npm run build

# Etapa 2: Servidor Web (Nginx)
FROM nginx:alpine

# Copiar configuración personalizada de Nginx (SPA routing)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar los archivos estáticos construidos
COPY --from=builder /app/build /usr/share/nginx/html

# Exponer puerto 80
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
