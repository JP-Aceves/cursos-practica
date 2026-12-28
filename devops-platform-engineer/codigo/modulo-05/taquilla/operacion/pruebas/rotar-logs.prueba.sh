#!/usr/bin/env bash
# Pruebas de rotar-logs: códigos, recuento y que -n no toque nada.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
# shellcheck source=pruebas/ayuda.sh
source pruebas/ayuda.sh

d=$(mktemp -d)
trap 'rm -rf -- "${d:?}"' EXIT
touch -d '10 days ago' "$d/viejo.log" "$d/con espacio.log"
touch "$d/reciente.log"

./rotar-logs.sh >/dev/null 2>&1
comprobar "sin argumentos sale con 2" 2 $?
./rotar-logs.sh -x "$d" >/dev/null 2>&1
comprobar "opción desconocida sale con 2" 2 $?
./rotar-logs.sh -d abc "$d" >/dev/null 2>&1
comprobar "DIAS no entero sale con 2" 2 $?
./rotar-logs.sh /no/existe >/dev/null 2>&1
comprobar "directorio inexistente sale con 1" 1 $?

salida=$(./rotar-logs.sh -n "$d" 2>/dev/null)
comprobar "-n cuenta dos ficheros" 2 "$salida"
gz=$(find "$d" -name '*.gz' | wc -l)
comprobar "-n no comprime nada" 0 "$gz"

salida=$(./rotar-logs.sh "$d" 2>/dev/null)
comprobar "comprime dos ficheros" 2 "$salida"
comprobar "deja el reciente" 1 "$(find "$d" -name 'reciente.log' | wc -l)"
espacio=$(find "$d" -name 'con espacio.log.gz' | wc -l)
comprobar "aguanta el espacio en el nombre" 1 "$espacio"

terminar
