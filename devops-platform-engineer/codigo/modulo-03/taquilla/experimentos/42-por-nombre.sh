#!/usr/bin/env bash
# La misma conexión con «localhost» y con el nombre del servicio, desde un contenedor de Compose.
# Desde la carpeta de Taquilla, con Compose arriba: experimentos/42-por-nombre.sh
set -uo pipefail
clave=$(cat secretos/db_password)
for host in localhost db; do
  echo "== host: $host"
  docker compose run --rm -e DATABASE_URL_FILE= \
    -e DATABASE_URL="postgres://postgres:$clave@$host:5432/taquilla" \
    api node scripts/migrar.ts 2>&1 | grep -v -E '^ Container|Creating|Created|Waiting|Healthy' | sed "s/$clave/<la clave>/" | head -6
done
