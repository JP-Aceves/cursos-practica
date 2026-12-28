#!/usr/bin/env bash
# ¿Sobreviven los datos a «down» y a «down -v»? Cuenta los eventos de ejemplo tras cada paso.
# Desde la carpeta de Taquilla: experimentos/44-volumen.sh (borra los datos del proyecto Compose)
set -uo pipefail
cuenta() { docker compose exec -T db psql -U postgres -d taquilla -tA -c 'SELECT count(*) FROM eventos' 2>&1 | head -1; }
docker compose down -v > /dev/null 2>&1
docker compose up -d --wait db > /dev/null 2>&1
docker compose run --rm api node scripts/migrar.ts > /dev/null 2>&1
docker compose exec -T db psql -U postgres -d taquilla -q < scripts/semilla.sql
echo "con la base recién sembrada:   $(cuenta)"
docker compose down > /dev/null 2>&1
docker compose up -d --wait db > /dev/null 2>&1
echo "tras down y up:                $(cuenta)"
echo "volúmenes del proyecto:        $(docker volume ls --filter label=com.docker.compose.project=$COMPOSE_PROJECT_NAME --format '{{.Name}}' | sed "s/^${COMPOSE_PROJECT_NAME}_//" | tr '\n' ' ')"
docker compose down -v > /dev/null 2>&1
docker compose up -d --wait db > /dev/null 2>&1
echo "tras down -v y up:             $(cuenta)"
