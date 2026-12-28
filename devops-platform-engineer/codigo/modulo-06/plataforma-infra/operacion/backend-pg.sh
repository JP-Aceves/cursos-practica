#!/usr/bin/env bash
# backend-pg: PostgreSQL 18 en Docker como backend remoto de estado, solo para pruebas en tu máquina.
# Uso: backend-pg.sh [prefijo]    (por defecto taquilla)
# Si ya tienes un PostgreSQL en el 5432, elige otro puerto: PUERTO=5433 backend-pg.sh
# Después: export PG_CONN_STR="postgres://postgres:estado-local@127.0.0.1:5432/terraform?sslmode=disable"
set -euo pipefail

prefijo="${1:-taquilla}"
puerto="${PUERTO:-5432}"

docker network create "$prefijo-tfstate-red" > /dev/null
# Solo escucha en 127.0.0.1: el estado lleva secretos y no debe salir de tu máquina.
docker run -d --name "$prefijo-tfstate" --network "$prefijo-tfstate-red" \
  -e POSTGRES_PASSWORD=estado-local -e POSTGRES_DB=terraform \
  -v "$prefijo-tfstate-datos":/var/lib/postgresql \
  -p "127.0.0.1:$puerto:5432" postgres:18 > /dev/null

echo "esperando a PostgreSQL..."
until docker exec "$prefijo-tfstate" pg_isready -h 127.0.0.1 -U postgres > /dev/null 2>&1; do sleep 1; done
echo "listo: export PG_CONN_STR=\"postgres://postgres:estado-local@127.0.0.1:$puerto/terraform?sslmode=disable\""
