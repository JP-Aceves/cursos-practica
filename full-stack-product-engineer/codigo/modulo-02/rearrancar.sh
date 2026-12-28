#!/bin/sh
# Uso: rearrancar.sh  (desde codigo/modulo-02/buzon) — compila y arranca en el puerto 6102
docker rm -f fs-m02-buzon >/dev/null 2>&1
docker run --rm -v "$PWD":/app -w /app -e NEXT_TELEMETRY_DISABLED=1 node:26-slim sh -c 'npm run typecheck 2>&1 | grep -v notice; npm run build 2>&1 | grep -E "rror|✓ Compiled"'
docker run -d --name fs-m02-buzon -p 6102:3000 -e NEXT_TELEMETRY_DISABLED=1 -e BUZON_FALLOS="${FALLOS:-0}" -e BUZON_FALLOS_ESCRITURA="${FALLOS_ESC:-$FALLOS}" -e BUZON_RETARDO_MS="${RETARDO:-800}" -v "$PWD":/app -w /app node:26-slim npm run start >/dev/null
sleep 5; curl -s -o /dev/null -w "%{http_code}\n" localhost:6102/
