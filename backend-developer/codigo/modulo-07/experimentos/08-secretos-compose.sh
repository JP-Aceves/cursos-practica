#!/usr/bin/env bash
# Una clave como variable de entorno y como secreto de Compose: qué se ve desde fuera y desde dentro.
set -euo pipefail
aqui=$(cd "$(dirname "$0")/secretos" && pwd)
export COMPOSE_PROJECT_NAME=${PREFIJO:-taquilla}-secretos
cd "$aqui"
export CLAVE=$(openssl rand -hex 8)
printf '%s' "$CLAVE" > db_password
trap 'docker compose down -v > /dev/null 2>&1; rm -f db_password' EXIT
docker compose up -d > /dev/null 2>&1
sleep 4
for s in con-variable con-secreto; do
  id=$(docker compose ps -q $s)
  echo "== $s"
  echo -n "docker inspect (Config.Env): "
  docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$id" | grep POSTGRES_PASSWORD | sed "s/$CLAVE/<la clave>/"
  echo -n "docker compose exec env:     "
  docker compose exec -T $s env | grep POSTGRES_PASSWORD | sed "s/$CLAVE/<la clave>/"
done
echo "== en el fichero del secreto, dentro de con-secreto:"
docker compose exec -T con-secreto ls -l /run/secrets/db_password
docker compose exec -T con-secreto sh -c 'cat /run/secrets/db_password | wc -c'
