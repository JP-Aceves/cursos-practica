#!/usr/bin/env bash
# Qué pasa con un límite de descriptores de ficheros bajo en Redis y en PostgreSQL.
# Los mensajes de Redis y PostgreSQL salen sin su prefijo de hora y proceso.
set -uo pipefail
for n in 1024 65536; do
  echo "== Redis con nofile=$n y --maxclients 10000"
  docker run --rm --ulimit nofile=$n:$n redis:8 sh -c \
    'timeout 3 redis-server --maxclients 10000 2>&1 | grep -E "maxclients|Current maximum" | head -2 | grep . || echo "sin avisos"' \
    | sed 's/^.*# //'
done
echo "== PostgreSQL con nofile=20"
docker run --rm --ulimit nofile=20:20 -e POSTGRES_PASSWORD=x postgres:18 2>&1 \
  | grep -oE '(FATAL|DETAIL): .*' | head -2 || true
