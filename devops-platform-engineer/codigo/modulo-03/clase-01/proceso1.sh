#!/usr/bin/env bash
# Qué proceso es el 1 de la imagen de Taquilla y cómo se comporta ESPERAR.
# Uso: IMAGEN=localhost:5001/taquilla:6.0.0 PREFIJO=taquilla bash proceso1.sh
set -uo pipefail
PREFIJO="${PREFIJO:-taquilla}"
IMAGEN="${IMAGEN:-localhost:5001/taquilla:6.0.0}"

docker run -d --name "$PREFIJO-e5" --network "$PREFIJO-red" "$IMAGEN" \
  node -e "setInterval(()=>{},1000)" >/dev/null
sleep 2
docker exec "$PREFIJO-e5" cat /proc/1/comm
docker top "$PREFIJO-e5"
docker rm -f "$PREFIJO-e5" >/dev/null

echo "--- ESPERAR a un puerto que responde"
docker run --rm --network "$PREFIJO-red" -e ESPERAR="$PREFIJO-registro:5000" -e ESPERAR_PLAZO=5 \
  "$IMAGEN" node -p '"arranca"'; echo "salida=$?"
echo "--- ESPERAR a uno que no existe"
docker run --rm --network "$PREFIJO-red" -e ESPERAR=nada:5000 -e ESPERAR_PLAZO=2 \
  "$IMAGEN" node -p '"arranca"'; echo "salida=$?"
