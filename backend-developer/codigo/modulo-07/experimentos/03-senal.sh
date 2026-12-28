#!/usr/bin/env bash
# Cuánto tarda «docker stop» y qué código de salida da según la forma del CMD.
# Uso: ./03-senal.sh <carpeta de taquilla>
set -euo pipefail
P=${PREFIJO:-taquilla}   # el prefijo de las imágenes y contenedores del experimento
origen=$(cd "$1" && pwd)
aqui=$(cd "$(dirname "$0")" && pwd)
ahora() { perl -MTime::HiRes=time -e 'printf "%.2f", time'; }
for v in exec shell npm npm-exec; do
  docker build -q -f "$aqui/Dockerfile.senal-$v" -t "${P}-senal:$v" "$origen" > /dev/null
  docker run -d --name "${P}-senal-$v" "${P}-senal:$v" > /dev/null
  sleep 2
  echo "== $v"
  docker top "${P}-senal-$v" -o pid,args | tail -n +2
  inicio=$(ahora)
  docker stop -t 10 "${P}-senal-$v" > /dev/null
  echo "docker stop: $(echo "$(ahora) - $inicio" | bc) s, código de salida $(docker inspect -f '{{.State.ExitCode}}' ${P}-senal-$v)"
  docker logs "${P}-senal-$v" 2>&1 | grep -E 'SIGTERM|pool|signal' || true
  docker rm "${P}-senal-$v" > /dev/null
done
