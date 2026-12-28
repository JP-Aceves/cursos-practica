# syntax=docker/dockerfile:1
# La base, por digest del índice multiplataforma (amd64 y arm64). Se renueva a mano o con un bot.
ARG BASE=node:26-slim@sha256:e6bedef217677b276c591795e169840edd9096dbf13f29df8ef8d1856b8820bc

FROM ${BASE} AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

FROM base AS comprobar
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npx tsc --noEmit

FROM base AS runner
ENV NODE_ENV=production
# Solo para el laboratorio de despliegues: la probabilidad de responder 503 (0 = nunca).
ARG FALLO_5XX=0
ENV FALLO_5XX=${FALLO_5XX}
# Sin --chown: el código es de root y solo se lee. El proceso (UID 1000) no puede reescribirlo.
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY scripts/migrar.ts scripts/salud.ts ./scripts/
COPY migraciones ./migraciones
COPY --chmod=0755 entrypoint.sh /usr/local/bin/entrypoint.sh
LABEL org.opencontainers.image.title="taquilla" \
      org.opencontainers.image.description="API y worker de Taquilla" \
      org.opencontainers.image.licenses="UNLICENSED"
USER 1000:1000
EXPOSE 3000
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["node", "--import", "./src/telemetria.ts", "src/server.ts"]
