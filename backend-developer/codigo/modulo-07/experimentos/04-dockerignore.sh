#!/usr/bin/env bash
# Qué entra en la imagen con y sin .dockerignore: tamaño del contexto y un .env de prueba.
# Uso: ./04-dockerignore.sh <carpeta de taquilla>
set -euo pipefail
P=${PREFIJO:-taquilla}   # el prefijo de las imágenes y contenedores del experimento
origen=$(cd "$1" && pwd)
aqui=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
rsync -a --exclude node_modules "$origen/" "$tmp/"
cp "$aqui/Dockerfile.ignore" "$tmp/"
echo 'POSTGRES_PASSWORD=clave-de-prueba' > "$tmp/.env"
docker run --rm -v "$tmp":/app -w /app node:26-slim npm ci --silent > /dev/null 2>&1

mv "$tmp/.dockerignore" "$tmp/.dockerignore.guardado"
echo "== sin .dockerignore"
docker build --progress=plain -f "$tmp/Dockerfile.ignore" -t ${P}-ignore:sin "$tmp" 2>&1 | grep 'transferring context' | tail -1
docker run --rm ${P}-ignore:sin sh -c 'cat .env; ls | tr "\n" " "; echo'

mv "$tmp/.dockerignore.guardado" "$tmp/.dockerignore"
echo "== con .dockerignore"
docker build --progress=plain -f "$tmp/Dockerfile.ignore" -t ${P}-ignore:con "$tmp" 2>&1 | grep 'transferring context' | tail -1
docker run --rm ${P}-ignore:con sh -c 'cat .env 2>&1; ls | tr "\n" " "; echo'
docker image ls --filter reference="${P}-ignore" --format 'table {{.Tag}}\t{{.Size}}'
