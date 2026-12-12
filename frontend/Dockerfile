# Frontend React (Vite). Trois cibles :
#   dev   : serveur de développement Vite (docker compose, port 5173)
#   build : build de production (vérifie aussi le budget de taille)
#   prod  : fichiers statiques servis par Nginx, /api et /media transmis au backend

# ---------- Dépendances ----------
FROM node:24-alpine AS deps
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- Développement ----------
FROM deps AS dev
COPY --chown=node:node . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# ---------- Build de production ----------
FROM deps AS build
COPY --chown=node:node . .
ARG VITE_API_BASE_URL=/api/v1
ARG VITE_ADMIN_BASE_PATH=/espace-admin
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} VITE_ADMIN_BASE_PATH=${VITE_ADMIN_BASE_PATH}
RUN npm run build && npm run check:bundle
# Les cartes de source (code source lisible) ne vont pas dans l'image de production.
RUN find dist -name "*.map" -delete

# ---------- Production ----------
FROM nginx:1.30.9-alpine AS prod
# Adresse du backend (substituée au démarrage par l'image officielle Nginx).
ENV BACKEND_URL=http://backend:8000
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
