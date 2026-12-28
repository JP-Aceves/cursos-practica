#!/usr/bin/env bash
# Tiempo del Dockerfile de Taquilla: desde cero y tras cambiar una línea de src/app.ts.
# Uso: ./05-real.sh <carpeta de taquilla>
set -euo pipefail
P=${PREFIJO:-taquilla}   # el prefijo de las imágenes del experimento
origen=$(cd "$1" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
rsync -a --exclude node_modules "$origen/" "$tmp/"
ahora() { perl -MTime::HiRes=time -e 'printf "%.2f", time'; }
for i in 1 2 3; do
  inicio=$(ahora)
  docker build -q --no-cache --target runner -t "$P-real" "$tmp" > /dev/null
  echo "desde cero $i: $(echo "$(ahora) - $inicio" | bc) s"
done
for i in 1 2 3; do
  echo "// cambio $i" >> "$tmp/src/app.ts"
  inicio=$(ahora)
  docker build -q --target runner -t "$P-real" "$tmp" > /dev/null
  echo "tras cambiar src $i: $(echo "$(ahora) - $inicio" | bc) s"
done
