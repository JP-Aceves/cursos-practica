# syntax=docker/dockerfile:1
FROM node:26-slim AS base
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
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node scripts/migrar.ts scripts/salud.ts ./scripts/
COPY --chown=node:node migraciones ./migraciones
COPY --chown=node:node servicio-simulado ./servicio-simulado
USER node
EXPOSE 3000
CMD ["node", "--import", "./src/telemetria.ts", "src/server.ts"]
