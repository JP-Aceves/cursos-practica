#!/usr/bin/env bash
# lab-subir: levanta, en contenedores que comparten red, los cuatro servicios que vigila salud.sh
# (la API de Taquilla, PostgreSQL y los dos Redis) y un contenedor de trabajo con curl y jq.
# Todos comparten el espacio de red del contenedor «lab»: ven los demás en 127.0.0.1,
# igual que en la VM del curso. Uso: PREFIJO=dv-m02 TAQUILLA=/ruta/taquilla ./lab-subir.sh
set -euo pipefail
readonly P="${PREFIJO:-taquilla}"
readonly TAQUILLA="${TAQUILLA:?uso: TAQUILLA=/ruta/a/taquilla $0 (con npm ci --omit=dev hecho)}"
readonly OPERACION="${OPERACION:-$(cd "$(dirname "$0")/../operacion" && pwd)}"

docker run -d --name "$P-lab" -v "$OPERACION":/w ubuntu:26.04 sleep infinity >/dev/null
docker exec "$P-lab" bash -c 'apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq curl jq util-linux >/dev/null'

docker run -d --name "$P-pg" --network "container:$P-lab" \
  -e POSTGRES_PASSWORD=lab -e POSTGRES_DB=taquilla postgres:18 >/dev/null
docker run -d --name "$P-redis-cache" --network "container:$P-lab" \
  redis:8 redis-server --port 6379 --save "" >/dev/null
docker run -d --name "$P-redis-datos" --network "container:$P-lab" \
  redis:8 redis-server --port 6380 --appendonly no >/dev/null
docker run -d --name "$P-api" --network "container:$P-lab" -v "$TAQUILLA":/app -w /app \
  -e DATABASE_URL=postgres://postgres:lab@127.0.0.1:5432/taquilla \
  -e REDIS_URL=redis://127.0.0.1:6379 -e REDIS_DATOS_URL=redis://127.0.0.1:6380 \
  node:26-slim node src/server.ts >/dev/null
