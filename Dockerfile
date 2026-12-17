# syntax=docker/dockerfile:1

# ---- build: install dependencies and produce static files in /app/dist ----
FROM node:22-alpine AS build
WORKDIR /app

# Copy only the manifests first: this layer (npm ci) is reused from cache
# as long as dependencies don't change.
COPY app/package.json app/package-lock.json ./
RUN npm ci

COPY app/ ./
RUN npm run build

# ---- runtime: only nginx and the built files, no Node.js or sources ----
FROM nginx:1.31-alpine AS runtime

# Lets the image's entrypoint fill ${NGINX_LOCAL_RESOLVERS} in the template.
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1

RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/healthz || exit 1
