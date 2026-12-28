#!/usr/bin/env bash
# Tiempo de la etapa deps (npm ci) en la arquitectura nativa y emulada, sin caché de capas.
set -euo pipefail
PREFIJO="${PREFIJO:-taquilla}"
cd ../taquilla
for plataforma in linux/arm64 linux/amd64; do
  echo "$plataforma:"
  for i in 1 2 3; do
    inicio=$(date +%s.%N)
    docker buildx build --builder "$PREFIJO-builder" --platform "$plataforma" \
      --target deps --no-cache --progress plain . >/dev/null 2>&1
    fin=$(date +%s.%N)
    printf '  intento %s: %.1f s\n' "$i" "$(echo "$fin - $inicio" | bc)"
  done
done
