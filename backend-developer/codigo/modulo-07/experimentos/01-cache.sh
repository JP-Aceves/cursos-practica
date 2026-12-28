#!/usr/bin/env bash
# Mide cuánto tarda reconstruir tras cambiar una línea de src/app.ts.
# Uso: ./01-cache.sh <carpeta de taquilla>   (PREFIJO cambia el prefijo de las imágenes)
set -euo pipefail
P=${PREFIJO:-taquilla}   # el prefijo de las imágenes y contenedores del experimento
origen=$(cd "$1" && pwd)
aqui=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
rsync -a --exclude node_modules "$origen/" "$tmp/"
cp "$aqui"/Dockerfile.antes "$aqui"/Dockerfile.despues "$tmp/"

ahora() { perl -MTime::HiRes=time -e 'printf "%.2f", time'; }

for variante in antes despues; do
  docker build -q -f "$tmp/Dockerfile.$variante" -t "${P}-cache:$variante" "$tmp" > /dev/null
  for i in 1 2 3; do
    echo "// cambio $variante $i" >> "$tmp/src/app.ts"
    inicio=$(ahora)
    docker build -q -f "$tmp/Dockerfile.$variante" -t "${P}-cache:$variante" "$tmp" > /dev/null
    echo "$variante $i $(echo "$(ahora) - $inicio" | bc) s"
  done
done
