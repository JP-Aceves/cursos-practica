#!/usr/bin/env bash
# ¿Queda la clave en la imagen? Tres formas de pasarla al construir, y cómo comprobarlo.
set -euo pipefail
P=${PREFIJO:-taquilla}   # el prefijo de las imágenes del experimento
aqui=$(cd "$(dirname "$0")/secretos" && pwd)
export CLAVE=clave-de-prueba
docker build -q -f "$aqui/Dockerfile.env" -t "$P-sec:env" "$aqui" > /dev/null
docker build -q -f "$aqui/Dockerfile.arg" --build-arg CLAVE="$CLAVE" -t "$P-sec:arg" "$aqui" > /dev/null
docker build -q -f "$aqui/Dockerfile.mount" --secret id=clave,env=CLAVE -t "$P-sec:mount" "$aqui" > /dev/null
for v in env arg mount; do
  historia=$(docker history --no-trunc "$P-sec:$v" | grep -c "$CLAVE" || true)
  entorno=$(docker run --rm "$P-sec:$v" env | grep -c "$CLAVE" || true)
  echo "$v: docker history $historia línea(s) · docker run env $entorno línea(s)"
done
echo "--- las líneas de la historia del caso arg:"
docker history --no-trunc "$P-sec:arg" --format '{{.CreatedBy}}' | grep "$CLAVE" || true
