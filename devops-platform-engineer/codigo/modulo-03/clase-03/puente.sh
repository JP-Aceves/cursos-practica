#!/usr/bin/env bash
# Taquilla desde la imagen publicada con la migración como init container; reconciliación en tres pasos.
# Uso: PUERTO=5001 bash puente.sh sha256:<digest>   (desde codigo/modulo-03/clase-03; Compose v5.3 o posterior)
set -euo pipefail
export COMPOSE_PROJECT_NAME="${PREFIJO:-taquilla}-puente"
export IMAGEN="localhost:${PUERTO:-5001}/taquilla@${1:?uso: puente.sh sha256:...}"
cd "$(dirname "$0")"
bash ../taquilla/scripts/generar-secretos.sh
trap 'docker compose down -v >/dev/null 2>&1' EXIT

echo "--- up: la migración corre antes que la API"
docker compose up -d --wait >/dev/null 2>&1
db="$COMPOSE_PROJECT_NAME-db-1"
echo "migraciones aplicadas: $(docker exec "$db" psql -U postgres -d taquilla -Atc 'select count(*) from migraciones_aplicadas')"
echo "nofile de la base: $(docker exec "$db" sh -c 'ulimit -n')"
curl -s localhost:3000/health; echo

echo "--- segundo up: no cambia nada"
docker compose up -d 2>&1 | grep -E 'Recreate |Running' | sort -u

echo "--- un cambio en la API: solo ella se recrea"
printf 'services:\n  api:\n    environment:\n      LOG_LEVEL: debug\n' >"$(dirname "$0")/.cambio.yaml"
docker compose -f compose.yaml -f .cambio.yaml up -d 2>&1 | grep -E 'Recreate |Running' | sort -u
rm -f .cambio.yaml
