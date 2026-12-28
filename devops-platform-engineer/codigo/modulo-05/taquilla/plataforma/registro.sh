#!/usr/bin/env bash
# Arranca el registro local (registry:2) y un builder de buildx que lo ve por su nombre.
# PREFIJO cambia los nombres: con PREFIJO=taquilla (por defecto) salen taquilla-registro,
# taquilla-red y taquilla-builder.
set -euo pipefail

PREFIJO="${PREFIJO:-taquilla}"
PUERTO="${PUERTO:-5001}"     # en macOS el 5000 lo ocupa AirPlay

docker network inspect "$PREFIJO-red" >/dev/null 2>&1 || docker network create "$PREFIJO-red" >/dev/null

if ! docker container inspect "$PREFIJO-registro" >/dev/null 2>&1; then
  docker run -d --name "$PREFIJO-registro" --network "$PREFIJO-red" \
    -p "127.0.0.1:$PUERTO:5000" \
    registry:2 >/dev/null
fi

# El builder corre dentro de un contenedor: ve el registro por su nombre, en HTTP.
conf="$(mktemp)"
cat >"$conf" <<TOML
[registry."$PREFIJO-registro:5000"]
  http = true
  insecure = true
TOML
if ! docker buildx inspect "$PREFIJO-builder" >/dev/null 2>&1; then
  docker buildx create --name "$PREFIJO-builder" --driver docker-container \
    --driver-opt "network=$PREFIJO-red" --buildkitd-config "$conf" >/dev/null
fi
rm -f "$conf"
docker buildx inspect "$PREFIJO-builder" --bootstrap | sed -n '1,12p'
