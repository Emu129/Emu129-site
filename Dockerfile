# Site Emu129 : construit par Node, servi par nginx, qui relaie aussi le client navigateur (voir docker/).
FROM node:22-alpine AS build
WORKDIR /site
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src src
COPY content content
COPY static static
ARG SITE_URL=https://dofus.rawz06.fr
ENV SITE_URL=$SITE_URL
RUN node src/build.mjs

FROM nginx:1.27-alpine
COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY docker/client_proxy.conf /etc/nginx/client_proxy.conf
COPY --from=build /site/dist /usr/share/nginx/html
# Seule ${CLIENT_URL} est remplacée : les variables de nginx ($host, $uri…) restent telles quelles.
ENV CLIENT_URL=http://emu129-client:8000 \
    NGINX_ENVSUBST_FILTER=^CLIENT_URL$
EXPOSE 8080
