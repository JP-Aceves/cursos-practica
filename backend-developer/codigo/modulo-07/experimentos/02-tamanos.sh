#!/usr/bin/env bash
# Tamaño de la misma API sobre tres variantes de la imagen oficial de Node.
# Uso: ./02-tamanos.sh <carpeta de taquilla>
set -euo pipefail
P=${PREFIJO:-taquilla}   # el prefijo de las imágenes y contenedores del experimento
origen=$(cd "$1" && pwd)
aqui=$(cd "$(dirname "$0")" && pwd)
for base in node:26 node:26-slim node:26-alpine; do
  etiqueta="${P}-tamano:${base#node:}"
  docker build -q -f "$aqui/Dockerfile.tamano" --build-arg BASE="$base" -t "$etiqueta" "$origen" > /dev/null
done
docker image ls --filter reference="${P}-tamano" --format 'table {{.Tag}}\t{{.Size}}'
docker image ls --filter reference='node' --format 'table {{.Repository}}:{{.Tag}}\t{{.Size}}'
