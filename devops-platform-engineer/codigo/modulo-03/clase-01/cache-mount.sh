#!/usr/bin/env bash
# Mide cuánto tarda la etapa deps cuando cambia package-lock.json, con y sin cache mount.
# Uso: PREFIJO=dv-m03 bash cache-mount.sh   (desde codigo/modulo-03/clase-01)
set -euo pipefail

PREFIJO="${PREFIJO:-taquilla}"
BUILDER="$PREFIJO-builder"
ORIGEN="$(cd ../taquilla && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cp "$ORIGEN/package.json" "$ORIGEN/package-lock.json" "$TMP/"

BASE='node:26-slim@sha256:e6bedef217677b276c591795e169840edd9096dbf13f29df8ef8d1856b8820bc'
cat >"$TMP/Dockerfile.con" <<DOCKER
# syntax=docker/dockerfile:1
FROM $BASE
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev
DOCKER
cat >"$TMP/Dockerfile.sin" <<DOCKER
# syntax=docker/dockerfile:1
FROM $BASE
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
DOCKER

# Cambia el lock sin cambiar las versiones: un salto de línea más invalida la capa COPY.
tiempo() {
  local fichero="$1" inicio fin
  printf '\n' >>"$TMP/package-lock.json"
  inicio=$(date +%s.%N)
  docker buildx build --builder "$BUILDER" --platform linux/arm64 \
    -f "$TMP/$fichero" --progress plain "$TMP" >"$TMP/log" 2>&1
  fin=$(date +%s.%N)
  printf '%.1f\n' "$(echo "$fin - $inicio" | bc)"
}

echo "calentando la caché de montaje (no se cuenta)"
tiempo Dockerfile.con >/dev/null
for fichero in Dockerfile.con Dockerfile.sin; do
  echo "$fichero:"
  for i in 1 2 3; do echo "  intento $i: $(tiempo "$fichero") s"; done
done
